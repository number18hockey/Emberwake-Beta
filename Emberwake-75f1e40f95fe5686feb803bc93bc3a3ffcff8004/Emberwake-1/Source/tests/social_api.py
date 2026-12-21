import json
import os
import tempfile
import threading
import unittest
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
import sys
from urllib.error import HTTPError
from urllib.request import Request, urlopen

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import social_server


class SocialApiTests(unittest.TestCase):
    def setUp(self):
        with social_server.RATE_LOCK:
            social_server.RATE_BUCKETS.clear()
        self.temp = tempfile.TemporaryDirectory()
        self.db_path = Path(self.temp.name) / "social.sqlite3"
        social_server.init_db(self.db_path)
        handler = partial(social_server.SocialHandler, directory=str(social_server.STATIC_ROOT))
        self.server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
        self.server.social_db = self.db_path
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()
        self.base = f"http://127.0.0.1:{self.server.server_port}"
        self.alice = self.call("POST", "/api/register", {"username": "Alice", "email": "alice@example.test", "password": "password-one"})
        self.bob = self.call("POST", "/api/register", {"username": "Bob", "email": "bob@example.test", "password": "password-two"})
        self.eve = self.call("POST", "/api/register", {"username": "Eve", "email": "eve@example.test", "password": "password-three"})

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        self.thread.join(timeout=2)
        self.temp.cleanup()

    def call(self, method, path, body=None, token=None, expected=200):
        data = None if body is None else json.dumps(body).encode()
        headers = {"Content-Type": "application/json"}
        if token:
            headers["Authorization"] = "Bearer " + token
        request = Request(self.base + path, data=data, headers=headers, method=method)
        try:
            with urlopen(request, timeout=3) as response:
                status, raw = response.status, response.read()
        except HTTPError as error:
            status, raw = error.code, error.read()
            error.close()
        self.assertEqual(status, expected, raw.decode())
        return json.loads(raw)

    def add_friends(self):
        self.call("POST", "/api/friends/request", {"username": "Bob"}, self.alice["token"])
        self.call("POST", "/api/friends/respond", {"username": "Alice", "accept": True}, self.bob["token"])

    def test_accounts_have_hashed_credentials_and_separate_wallets(self):
        self.assertEqual(self.call("GET", "/api/social", token=self.alice["token"])["coins"], social_server.STARTER_COINS)
        with social_server.database(self.db_path) as db:
            row = db.execute("SELECT salt,password_hash FROM users WHERE username_key='alice'").fetchone()
            self.assertNotEqual(row["password_hash"], b"password-one")
            self.assertEqual(len(row["salt"]), 16)
        self.call("POST", "/api/register", {"username": "aLiCe", "email": "alice2@example.test", "password": "password-four"}, expected=409)
        self.call("POST", "/api/register", {"username": "Other", "email": "alice@example.test", "password": "password-four"}, expected=409)
        email_login = self.call("POST", "/api/login", {"username": "alice@example.test", "password": "password-one"})
        self.assertEqual(email_login["user"]["username"], "Alice")

    def test_daily_reward_is_server_limited_to_once_per_utc_day(self):
        state = self.call("GET", "/api/daily-reward", token=self.alice["token"])
        self.assertFalse(state["claimed"])
        claimed = self.call("POST", "/api/daily-reward/claim", {}, self.alice["token"])
        self.assertTrue(claimed["claimed"])
        self.assertEqual(claimed["coins"], social_server.STARTER_COINS + social_server.DAILY_REWARD_COINS)
        self.call("POST", "/api/daily-reward/claim", {}, self.alice["token"], expected=409)
        guest = self.call("POST", "/api/guest", {})
        self.call("POST", "/api/daily-reward/claim", {}, guest["token"], expected=403)

    def test_cosmetic_purchase_and_equipping_are_owned_and_server_authoritative(self):
        catalog = self.call("GET", "/api/cosmetics", token=self.alice["token"])
        self.assertIn("skin-2", [item["id"] for item in catalog["catalog"]])
        purchase = self.call(
            "POST", "/api/cosmetics/buy", {"cosmeticId": "skin-2"}, self.alice["token"]
        )
        self.assertEqual(purchase["coins"], social_server.STARTER_COINS - 100)
        profile = self.call(
            "POST", "/api/cosmetics/equip", {"cosmeticId": "skin-2"}, self.alice["token"]
        )["profile"]
        self.assertEqual(profile["equipped"]["skin"], 2)
        self.call(
            "POST", "/api/cosmetics/buy", {"cosmeticId": "skin-2"}, self.alice["token"],
            expected=409,
        )
        self.call(
            "POST", "/api/cosmetics/equip", {"cosmeticId": "hat-3"}, self.alice["token"],
            expected=403,
        )

    def test_profile_and_cross_device_world_saves_are_account_scoped(self):
        profile = self.call(
            "POST", "/api/profile",
            {"displayName": "Ash Walker", "bio": "A world builder."},
            self.alice["token"],
        )["profile"]
        self.assertEqual(profile["displayName"], "Ash Walker")
        snapshot = {
            "id": "world-abc",
            "name": "The First Hearth",
            "seed": 71,
            "size": 1,
            "shape": 2,
            "mode": 0,
            "savedAt": 1234,
            "mods": "saved world data",
        }
        saved = self.call(
            "POST", "/api/worlds/save",
            {"snapshot": snapshot, "revision": 0},
            self.alice["token"],
        )
        self.assertEqual(saved["revision"], 1)
        self.assertEqual(
            self.call("GET", "/api/worlds/world-abc", token=self.alice["token"])["snapshot"],
            snapshot,
        )
        self.call("GET", "/api/worlds/world-abc", token=self.bob["token"], expected=404)
        self.call(
            "POST", "/api/worlds/save",
            {"snapshot": snapshot, "revision": 0},
            self.alice["token"], expected=409,
        )
        self.call(
            "POST", "/api/worlds/publish",
            {"worldId": "world-abc", "isPublic": True},
            self.alice["token"],
        )
        gallery = self.call("GET", "/api/worlds/gallery")
        self.assertEqual(gallery["worlds"][0]["owner"], "Ash Walker")
        self.assertEqual(
            self.call("GET", "/api/worlds/gallery/world-abc")["snapshot"],
            snapshot,
        )
        self.call(
            "POST", "/api/worlds/delete", {"worldId": "world-abc"}, self.alice["token"]
        )
        self.assertFalse(self.call("GET", "/api/worlds/gallery")["worlds"])

    def test_announcements_are_configured_and_returned_as_text_data(self):
        old = os.environ.get("EMBERWAKE_ANNOUNCEMENTS")
        try:
            os.environ["EMBERWAKE_ANNOUNCEMENTS"] = json.dumps([
                {"title": "New world", "message": "A new season begins.", "date": "2026-12-12"}
            ])
            result = self.call("GET", "/api/announcements")
            self.assertEqual(result["announcements"][0]["title"], "New world")
            os.environ["EMBERWAKE_ANNOUNCEMENTS"] = "{"
            self.call("GET", "/api/announcements", expected=400)
        finally:
            if old is None:
                os.environ.pop("EMBERWAKE_ANNOUNCEMENTS", None)
            else:
                os.environ["EMBERWAKE_ANNOUNCEMENTS"] = old

    def test_cross_origin_api_requires_an_explicit_allowed_origin(self):
        old = os.environ.get("EMBERWAKE_ALLOWED_ORIGINS")
        try:
            os.environ["EMBERWAKE_ALLOWED_ORIGINS"] = "https://number18hockey.github.io"
            request = Request(
                self.base + "/api/profile",
                headers={"Origin": "https://number18hockey.github.io"},
                method="OPTIONS",
            )
            with urlopen(request, timeout=3) as response:
                self.assertEqual(response.status, 204)
                self.assertEqual(
                    response.headers["Access-Control-Allow-Origin"],
                    "https://number18hockey.github.io",
                )
            request = Request(
                self.base + "/api/profile",
                headers={"Origin": "https://example.invalid"},
                method="OPTIONS",
            )
            with self.assertRaises(HTTPError) as error:
                urlopen(request, timeout=3)
            self.assertEqual(error.exception.code, 403)
        finally:
            if old is None:
                os.environ.pop("EMBERWAKE_ALLOWED_ORIGINS", None)
            else:
                os.environ["EMBERWAKE_ALLOWED_ORIGINS"] = old

    def test_guest_profiles_can_host_and_join_without_passwords(self):
        host = self.call("POST", "/api/guest", {})
        visitor = self.call("POST", "/api/guest", {})
        self.assertRegex(host["user"]["username"], r"^Guest_[A-Za-z0-9_-]{12}$")
        self.assertTrue(host["guest"])
        self.assertNotEqual(host["token"], visitor["token"])
        self.assertEqual(self.call("GET", "/api/me", token=host["token"])["user"], host["user"])
        with social_server.database(self.db_path) as db:
            row = db.execute(
                "SELECT email,password_hash FROM users WHERE username_key=?",
                (host["user"]["username"].casefold(),),
            ).fetchone()
            self.assertIsNone(row["email"])
            self.assertNotEqual(row["password_hash"], b"")
            self.assertIsNotNone(db.execute(
                "SELECT 1 FROM private_towns WHERE owner_id=(SELECT id FROM users WHERE username_key=?)",
                (host["user"]["username"].casefold(),),
            ).fetchone())
        hosted = self.call("POST", "/api/town/host", {}, host["token"])
        self.call("POST", "/api/town/join", {"code": hosted["code"]}, visitor["token"])
        request = self.call("GET", "/api/town/session", token=visitor["token"])
        self.assertEqual(request["status"], "approved")
        self.assertEqual(request["permission"], "visitor")
        owner = self.call("GET", "/api/town/session", token=host["token"])
        self.call(
            "POST", "/api/town/permission",
            {"userId": owner["visitors"][0]["id"], "permission": "partner"},
            host["token"],
        )
        approved = self.call("GET", "/api/town/session", token=visitor["token"])
        self.assertEqual(approved["permission"], "partner")
        self.assertEqual(approved["status"], "approved")

    def test_service_serves_game_with_social_entrypoint(self):
        with urlopen(self.base + "/Emberwake.html", timeout=5) as response:
            page = response.read().decode("utf-8")
        self.assertIn("accountApi('guest'", page)
        self.assertIn("PRIVATE WORLD", page)
        self.assertIn("JOIN WORLD", page)
        self.assertIn("Shared worlds are unavailable right now", page)
        self.assertNotIn("EMBERWAKE SOCIAL", page)

    def test_friend_requests_gate_private_messages(self):
        self.call("POST", "/api/messages", {"to": "Bob", "text": "hello"}, self.alice["token"], expected=400)
        self.add_friends()
        sent = self.call("POST", "/api/messages", {"to": "Bob", "text": "hello", "clientKey": "message-key-01"}, self.alice["token"])
        self.assertGreater(sent["id"], 0)
        messages = self.call("GET", "/api/messages?with=alice&after=0", token=self.bob["token"])
        self.assertEqual(messages["messages"][0]["text"], "hello")
        self.call("GET", "/api/messages?with=alice&after=0", token=self.eve["token"], expected=400)

    def test_message_retries_are_idempotent(self):
        self.add_friends()
        body = {"to": "Bob", "text": "kept after reconnect", "clientKey": "retry-key-0001"}
        first = self.call("POST", "/api/messages", body, self.alice["token"])
        retry = self.call("POST", "/api/messages", body, self.alice["token"])
        self.assertEqual(first["id"], retry["id"])
        rows = self.call("GET", "/api/messages?with=alice&after=0", token=self.bob["token"])["messages"]
        self.assertEqual([row["text"] for row in rows], ["kept after reconnect"])
        self.call("POST", "/api/messages", dict(body, text="different text"), self.alice["token"], expected=409)

    def test_duplicate_and_mutual_friend_requests_are_consistent(self):
        first = self.call("POST", "/api/friends/request", {"username": "Bob"}, self.alice["token"])
        again = self.call("POST", "/api/friends/request", {"username": "Bob"}, self.alice["token"])
        self.assertTrue(first["pending"])
        self.assertTrue(again["pending"])
        accepted = self.call("POST", "/api/friends/request", {"username": "Alice"}, self.bob["token"])
        self.assertTrue(accepted["accepted"])
        self.assertEqual(self.call("GET", "/api/social", token=self.alice["token"])["friends"][0]["username"], "Bob")
        self.assertEqual(self.call("GET", "/api/social", token=self.bob["token"])["friends"][0]["username"], "Alice")

    def test_activity_is_only_returned_to_accepted_friends(self):
        self.call("POST", "/api/presence", {"activity": "Exploring <the woods>"}, self.alice["token"])
        self.assertFalse(self.call("GET", "/api/social", token=self.bob["token"])["friends"])
        self.add_friends()
        friend = self.call("GET", "/api/social", token=self.bob["token"])["friends"][0]
        self.assertTrue(friend["online"])
        self.assertEqual(friend["activity"], "Exploring <the woods>")
        self.call("POST", "/api/logout", {}, self.alice["token"])
        friend = self.call("GET", "/api/social", token=self.bob["token"])["friends"][0]
        self.assertFalse(friend["online"])

    def test_coin_transfer_is_atomic_idempotent_and_friend_only(self):
        self.add_friends()
        transfer = {"to": "Bob", "amount": 25, "requestKey": "request-0001"}
        result = self.call("POST", "/api/coins/send", transfer, self.alice["token"])
        again = self.call("POST", "/api/coins/send", transfer, self.alice["token"])
        self.assertEqual(result["coins"], again["coins"])
        self.assertEqual(result["coins"], max(0, social_server.STARTER_COINS - 25))
        bob = self.call("GET", "/api/social", token=self.bob["token"])
        self.assertEqual(bob["coins"], social_server.STARTER_COINS + 25)
        messages = self.call("GET", "/api/messages?with=alice&after=0", token=self.bob["token"])["messages"]
        self.assertIn("Sent 25 Ember coins.", [message["text"] for message in messages])
        conflict = dict(transfer, amount=20)
        self.call("POST", "/api/coins/send", conflict, self.alice["token"], expected=409)
        self.call("POST", "/api/coins/send", {"to": "Eve", "amount": 1, "requestKey": "request-0002"}, self.alice["token"], expected=400)

    def test_authentication_required_and_message_size_bounded(self):
        self.call("GET", "/api/social", expected=401)
        self.call("GET", "/api/me", expected=401)
        self.assertEqual(self.call("GET", "/api/me", token=self.alice["token"])["user"]["username"], "Alice")
        self.add_friends()
        self.call("POST", "/api/messages", {"to": "Bob", "text": "x" * 501, "clientKey": "message-key-02"}, self.alice["token"], expected=400)

    def test_private_towns_are_account_scoped_and_revision_checked(self):
        alice_town = self.call("GET", "/api/town", token=self.alice["token"])
        bob_town = self.call("GET", "/api/town", token=self.bob["token"])
        self.assertEqual(alice_town["snapshot"], {})
        self.assertEqual(bob_town["snapshot"], {})
        saved = self.call(
            "POST", "/api/town/save",
            {"snapshot": {"name": "Alice's town", "stock": {"wood": 12}}, "revision": 0},
            self.alice["token"],
        )
        self.assertEqual(saved["revision"], 1)
        self.assertEqual(
            self.call("GET", "/api/town", token=self.alice["token"])["snapshot"]["name"],
            "Alice's town",
        )
        self.assertEqual(self.call("GET", "/api/town", token=self.bob["token"])["snapshot"], {})
        self.call(
            "POST", "/api/town/save",
            {"snapshot": {"name": "stale overwrite"}, "revision": 0},
            self.alice["token"], expected=409,
        )
        self.call(
            "POST", "/api/town/save",
            {"snapshot": [], "revision": 1},
            self.alice["token"], expected=400,
        )

    def test_town_invites_are_private_expiring_and_closeable(self):
        self.call(
            "POST", "/api/town/save",
            {"snapshot": {"town": {"stock": {"wood": 1}, "cmd": {"x": 5, "y": 6}}}, "revision": 0},
            self.alice["token"],
        )
        hosted = self.call("POST", "/api/town/host", {}, self.alice["token"])
        self.assertRegex(hosted["code"], r"^[A-HJ-NP-Z2-9]{12}$")
        self.call("POST", "/api/town/join", {"code": hosted["code"]}, self.alice["token"], expected=400)
        self.call("POST", "/api/town/join", {"code": hosted["code"]}, self.bob["token"])
        visitor = self.call("GET", "/api/town/session", token=self.bob["token"])
        self.assertEqual(visitor["role"], "visitor")
        self.assertEqual(visitor["status"], "approved")
        self.assertEqual(visitor["permission"], "visitor")
        self.assertIn("snapshot", visitor)
        owner = self.call("GET", "/api/town/session", token=self.alice["token"])
        self.assertEqual(owner["role"], "host")
        self.assertEqual(owner["visitors"][0]["username"], "Bob")
        self.call(
            "POST", "/api/town/permission",
            {"userId": owner["visitors"][0]["id"], "permission": "partner"},
            self.alice["token"],
        )
        visitor = self.call("GET", "/api/town/session", token=self.bob["token"])
        self.assertEqual(visitor["status"], "approved")
        self.assertEqual(visitor["permission"], "partner")
        self.assertEqual(visitor["snapshot"]["town"]["stock"]["wood"], 1)
        self.call(
            "POST", "/api/town/session/save",
            {
                "code": hosted["code"], "revision": visitor["revision"],
                "snapshot": {"town": {"stock": {"wood": 9}, "cmd": {"x": 100, "y": 200}}},
            },
            self.bob["token"],
        )
        shared = self.call("GET", "/api/town/session", token=self.alice["token"])
        self.assertEqual(shared["snapshot"]["town"]["stock"]["wood"], 9)
        self.assertEqual(shared["snapshot"]["town"]["cmd"], {"x": 5, "y": 6})
        self.assertEqual(self.call("GET", "/api/town", token=self.bob["token"])["snapshot"], {})
        self.call(
            "POST", "/api/town/session/save",
            {
                "code": hosted["code"], "revision": visitor["revision"],
                "snapshot": {"town": {"stock": {"wood": 12}}},
            },
            self.bob["token"], expected=409,
        )
        self.call("POST", "/api/town/host/close", {}, self.alice["token"])
        self.call("GET", "/api/town/session", token=self.bob["token"], expected=400)
        self.call("POST", "/api/town/join", {"code": "INVALID"}, self.eve["token"], expected=400)

    def test_town_permissions_require_owner_approval_and_gate_saves(self):
        self.call(
            "POST", "/api/town/save",
            {"snapshot": {"town": {"stock": {"wood": 1}, "pack": {"wood": 0}, "fire": 0, "lots": {}, "land": {}}}, "revision": 0},
            self.alice["token"],
        )
        hosted = self.call("POST", "/api/town/host", {}, self.alice["token"])
        self.call("POST", "/api/town/join", {"code": hosted["code"]}, self.bob["token"])
        visitor_id = self.call("GET", "/api/town/session", token=self.alice["token"])["visitors"][0]["id"]
        pending = self.call("GET", "/api/town/session", token=self.bob["token"])
        self.assertEqual(pending["status"], "approved")
        self.assertEqual(pending["permission"], "visitor")
        self.call("GET", "/api/town/players", token=self.bob["token"])
        self.call(
            "POST", "/api/town/player",
            {"code": hosted["code"], "x": 4, "y": 5, "skin": 0, "hat": 0},
            self.bob["token"],
        )
        self.call(
            "POST", "/api/town/permission",
            {"userId": visitor_id, "permission": "spectator"},
            self.eve["token"], expected=400,
        )
        self.call(
            "POST", "/api/town/permission",
            {"userId": visitor_id, "permission": "owner"},
            self.alice["token"], expected=400,
        )

        self.call(
            "POST", "/api/town/permission",
            {"userId": visitor_id, "permission": "spectator"},
            self.alice["token"],
        )
        visitor = self.call("GET", "/api/town/session", token=self.bob["token"])
        self.assertEqual(visitor["permission"], "spectator")
        self.call(
            "POST", "/api/town/session/save",
            {
                "code": hosted["code"], "revision": visitor["revision"],
                "snapshot": {"town": {"stock": {"wood": 99}}},
            },
            self.bob["token"], expected=400,
        )

        self.call(
            "POST", "/api/town/permission",
            {"userId": visitor_id, "permission": "visitor"},
            self.alice["token"],
        )
        visitor = self.call("GET", "/api/town/session", token=self.bob["token"])
        self.assertEqual(visitor["permission"], "visitor")
        self.call(
            "POST", "/api/town/session/save",
            {
                "code": hosted["code"], "revision": visitor["revision"],
                "snapshot": {"town": {
                    "stock": {"wood": 99}, "nodes": {"gathered": 1},
                    "seen": {"region": 1}, "land": {"cleared": 1},
                    "pack": {"wood": 999}, "fire": 99, "lots": {"new": {"k": "house"}},
                }},
            },
            self.bob["token"],
        )
        adventure_view = self.call("GET", "/api/town/session", token=self.alice["token"])
        shared_town = adventure_view["snapshot"]["town"]
        self.assertEqual(shared_town["stock"]["wood"], 99)
        self.assertEqual(shared_town["nodes"], {"gathered": 1})
        self.assertEqual(shared_town["seen"], {"region": 1})
        self.assertEqual(shared_town["land"], {})
        self.assertEqual(shared_town["pack"], {"wood": 0})
        self.assertEqual(shared_town["fire"], 0)
        self.assertNotIn("new", shared_town["lots"])

        revision = visitor["revision"] + 1
        self.call(
            "POST", "/api/town/permission",
            {"userId": visitor_id, "permission": "partner"},
            self.alice["token"],
        )
        visitor = self.call("GET", "/api/town/session", token=self.bob["token"])
        self.assertEqual(visitor["permission"], "partner")
        saved = self.call(
            "POST", "/api/town/session/save",
            {
                "code": hosted["code"], "revision": revision,
                "snapshot": {"town": {"stock": {"wood": 100}, "fire": 3, "lots": {"house": {"k": "house"}}}},
            },
            self.bob["token"],
        )
        self.assertEqual(saved["revision"], revision + 1)

    def test_existing_town_roles_are_migrated(self):
        hosted = self.call("POST", "/api/town/host", {}, self.alice["token"])
        self.call("POST", "/api/town/join", {"code": hosted["code"]}, self.bob["token"])
        visitor_id = self.call("GET", "/api/town/session", token=self.alice["token"])["visitors"][0]["id"]
        for old_role, new_role in (("view", "spectator"), ("explore", "visitor"), ("build", "partner"), ("coop", "partner")):
            with social_server.database(self.db_path) as db:
                db.execute("UPDATE town_visitors SET permission=? WHERE user_id=?", (old_role, visitor_id))
            social_server.init_db(self.db_path)
            visitor = self.call("GET", "/api/town/session", token=self.bob["token"])
            self.assertEqual(visitor["permission"], new_role)

    def test_town_player_presence_is_limited_to_session_members(self):
        self.call(
            "POST", "/api/town/save",
            {"snapshot": {"town": {"cmd": {"x": 20, "y": 30}}}, "revision": 0},
            self.alice["token"],
        )
        hosted = self.call("POST", "/api/town/host", {}, self.alice["token"])
        self.call("POST", "/api/town/join", {"code": hosted["code"]}, self.bob["token"])
        visitor_id = self.call("GET", "/api/town/session", token=self.alice["token"])["visitors"][0]["id"]
        self.call(
            "POST", "/api/town/permission",
            {"userId": visitor_id, "permission": "visitor"},
            self.alice["token"],
        )
        self.call(
            "POST", "/api/town/player",
            {"code": hosted["code"], "x": 45.5, "y": 62, "skin": 1, "hat": 2},
            self.bob["token"],
        )
        self.call(
            "POST", "/api/town/player",
            {"code": hosted["code"], "x": 20, "y": 30, "skin": 0, "hat": 0},
            self.alice["token"],
        )
        bob_view = self.call("GET", "/api/town/session", token=self.bob["token"])
        self.assertEqual(bob_view["players"][0]["username"], "Alice")
        bob_players = self.call("GET", "/api/town/players", token=self.bob["token"])
        self.assertEqual(bob_players["players"][0]["username"], "Alice")
        alice_view = self.call("GET", "/api/town/session", token=self.alice["token"])
        self.assertEqual(alice_view["players"][0]["username"], "Bob")
        self.assertEqual((alice_view["players"][0]["x"], alice_view["players"][0]["y"]), (45.5, 62))
        self.call(
            "POST", "/api/town/player",
            {"code": hosted["code"], "x": 100001, "y": 62, "skin": 1, "hat": 2},
            self.bob["token"], expected=400,
        )
        self.call("GET", "/api/town/players", token=self.eve["token"], expected=400)
        self.call(
            "POST", "/api/town/player",
            {"code": hosted["code"], "x": 0, "y": 0, "skin": 0, "hat": 0},
            self.eve["token"], expected=400,
        )

    def test_global_market_purchases_are_shared_atomic_and_idempotent(self):
        self.call(
            "POST", "/api/town/save",
            {"snapshot": {"town": {"stock": {"wood": 3}}}, "revision": 0},
            self.alice["token"],
        )
        self.call(
            "POST", "/api/town/save",
            {"snapshot": {"town": {"stock": {"wood": 0}}}, "revision": 0},
            self.bob["token"],
        )
        listing = self.call(
            "POST", "/api/market/list",
            {"itemId": "wood", "itemName": "Wood", "stock": 3, "unitPrice": 20, "revision": 1},
            self.alice["token"],
        )["listingId"]
        self.assertEqual(self.call("GET", "/api/market", token=self.bob["token"])["listings"][0]["stock"], 3)
        purchase = {"listingId": listing, "quantity": 2, "requestKey": "market-purchase-0001"}
        first = self.call("POST", "/api/market/buy", purchase, self.bob["token"])
        retry = self.call("POST", "/api/market/buy", purchase, self.bob["token"])
        self.assertEqual(first, retry)
        self.assertEqual(first["coins"], social_server.STARTER_COINS - 40)
        self.assertEqual(first["townRevision"], 2)
        self.assertEqual(
            self.call("GET", "/api/town", token=self.bob["token"])["snapshot"]["town"]["stock"]["wood"],
            2,
        )
        self.assertEqual(self.call("GET", "/api/market", token=self.eve["token"])["listings"][0]["stock"], 1)
        self.assertEqual(self.call("GET", "/api/social", token=self.alice["token"])["coins"], social_server.STARTER_COINS + 40)
        self.call(
            "POST", "/api/market/buy",
            {"listingId": listing, "quantity": 2, "requestKey": "market-purchase-0002"},
            self.eve["token"], expected=409,
        )
        self.call(
            "POST", "/api/market/buy",
            {"listingId": listing, "quantity": 1, "requestKey": purchase["requestKey"]},
            self.bob["token"], expected=409,
        )


if __name__ == "__main__":
    unittest.main()
