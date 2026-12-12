#!/usr/bin/env python3
"""Small same-origin social service for Emberwake."""
import hashlib
import hmac
import json
import math
import os
import re
import secrets
import smtplib
import sqlite3
import threading
import time
from contextlib import contextmanager
from email.message import EmailMessage
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import parse_qs, urlsplit


SOURCE = Path(__file__).resolve().parent
STATIC_ROOT = SOURCE.parent
DB_PATH = Path(os.environ.get(
    "EMBERWAKE_SOCIAL_DB",
    Path.home() / ".emberwake-social" / "social.sqlite3",
))
HOST = os.environ.get("EMBERWAKE_SOCIAL_HOST", "127.0.0.1")
PORT = int(os.environ.get("EMBERWAKE_SOCIAL_PORT", "8765"))
STARTER_COINS = max(0, min(100_000, int(os.environ.get("EMBERWAKE_STARTER_COINS", "100"))))
SESSION_SECONDS = 30 * 24 * 60 * 60
TOWN_SESSION_SECONDS = 60
TOWN_SNAPSHOT_BYTES = 8 * 1024 * 1024
WORLD_SNAPSHOT_BYTES = 8 * 1024 * 1024
DAILY_REWARD_COINS = 25
TOWN_PERMISSIONS = {"spectator", "visitor", "partner", "adventure"}
USERNAME_RE = re.compile(r"^[A-Za-z0-9_-]{3,18}$")
EMAIL_RE = re.compile(r"^[^@\s]{1,64}@[^@\s]{1,253}\.[^@\s]{2,}$")
REQUEST_KEY_RE = re.compile(r"^[A-Za-z0-9_-]{8,80}$")
INVITE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
TOWN_RESOURCES = {
    "wood", "stone", "food", "iron", "ember", "ore", "planks", "blocks",
    "steel", "crystal", "relics",
}
COSMETICS = [
    {"id": "skin-0", "kind": "skin", "index": 0, "name": "Cinder", "price": 0},
    {"id": "skin-1", "kind": "skin", "index": 1, "name": "Rose", "price": 0},
    {"id": "skin-2", "kind": "skin", "index": 2, "name": "Aether", "price": 100},
    {"id": "skin-3", "kind": "skin", "index": 3, "name": "Moss", "price": 150},
    {"id": "skin-4", "kind": "skin", "index": 4, "name": "Glass", "price": 200},
    {"id": "skin-5", "kind": "skin", "index": 5, "name": "Dune", "price": 250},
    {"id": "hat-0", "kind": "hat", "index": 0, "name": "No hat", "price": 0},
    {"id": "hat-1", "kind": "hat", "index": 1, "name": "Ember", "price": 75},
    {"id": "hat-2", "kind": "hat", "index": 2, "name": "Crown", "price": 100},
    {"id": "hat-3", "kind": "hat", "index": 3, "name": "Frost", "price": 125},
]
COSMETICS_BY_ID = {item["id"]: item for item in COSMETICS}
RATE_LOCK = threading.Lock()
RATE_BUCKETS = {}


def connect_db(path):
    db = sqlite3.connect(path, timeout=10)
    db.row_factory = sqlite3.Row
    db.execute("PRAGMA foreign_keys = ON")
    return db


@contextmanager
def database(path):
    db = connect_db(path)
    try:
        with db:
            yield db
    finally:
        db.close()


def init_db(path):
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    with database(path) as db:
        db.executescript("""
            PRAGMA journal_mode = WAL;
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY,
                username TEXT NOT NULL,
                username_key TEXT NOT NULL UNIQUE,
                email TEXT,
                email_key TEXT,
                salt BLOB NOT NULL,
                password_hash BLOB NOT NULL,
                created_at INTEGER NOT NULL
            );
            CREATE TABLE IF NOT EXISTS sessions (
                token_hash BLOB PRIMARY KEY,
                user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                expires_at INTEGER NOT NULL
            );
            CREATE TABLE IF NOT EXISTS friend_requests (
                sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                receiver_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                created_at INTEGER NOT NULL,
                PRIMARY KEY (sender_id, receiver_id)
            );
            CREATE TABLE IF NOT EXISTS friendships (
                user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                friend_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                created_at INTEGER NOT NULL,
                PRIMARY KEY (user_id, friend_id),
                CHECK (user_id != friend_id)
            );
            CREATE TABLE IF NOT EXISTS presence (
                user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
                activity TEXT NOT NULL DEFAULT '',
                updated_at INTEGER NOT NULL
            );
            CREATE TABLE IF NOT EXISTS wallets (
                user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
                coins INTEGER NOT NULL DEFAULT 0 CHECK (coins >= 0)
            );
            CREATE TABLE IF NOT EXISTS player_profiles (
                user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
                display_name TEXT NOT NULL,
                bio TEXT NOT NULL DEFAULT '',
                skin INTEGER NOT NULL DEFAULT 0,
                hat INTEGER NOT NULL DEFAULT 0,
                updated_at INTEGER NOT NULL
            );
            CREATE TABLE IF NOT EXISTS user_cosmetics (
                user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                cosmetic_id TEXT NOT NULL,
                PRIMARY KEY(user_id, cosmetic_id)
            );
            CREATE TABLE IF NOT EXISTS daily_reward_claims (
                user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                reward_day TEXT NOT NULL,
                coins INTEGER NOT NULL,
                claimed_at INTEGER NOT NULL,
                PRIMARY KEY(user_id, reward_day)
            );
            CREATE TABLE IF NOT EXISTS world_saves (
                user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                world_id TEXT NOT NULL,
                metadata TEXT NOT NULL,
                snapshot TEXT NOT NULL,
                revision INTEGER NOT NULL DEFAULT 1,
                is_public INTEGER NOT NULL DEFAULT 0 CHECK (is_public IN (0, 1)),
                updated_at INTEGER NOT NULL,
                PRIMARY KEY(user_id, world_id)
            );
            CREATE INDEX IF NOT EXISTS world_saves_gallery_idx
                ON world_saves(is_public, updated_at DESC);
            CREATE TABLE IF NOT EXISTS messages (
                id INTEGER PRIMARY KEY,
                sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                receiver_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                body TEXT NOT NULL,
                client_key TEXT,
                created_at INTEGER NOT NULL
            );
            CREATE INDEX IF NOT EXISTS messages_pair_idx
                ON messages(sender_id, receiver_id, id);
            CREATE TABLE IF NOT EXISTS coin_transfers (
                id INTEGER PRIMARY KEY,
                sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                receiver_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                request_key TEXT NOT NULL,
                amount INTEGER NOT NULL CHECK (amount > 0),
                created_at INTEGER NOT NULL,
                UNIQUE(sender_id, request_key)
            );
            CREATE TABLE IF NOT EXISTS private_towns (
                owner_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
                snapshot TEXT NOT NULL DEFAULT '{}',
                revision INTEGER NOT NULL DEFAULT 0,
                updated_at INTEGER NOT NULL
            );
            CREATE TABLE IF NOT EXISTS town_sessions (
                code TEXT PRIMARY KEY,
                owner_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
                created_at INTEGER NOT NULL,
                heartbeat_at INTEGER NOT NULL,
                default_permission TEXT NOT NULL DEFAULT 'visitor'
            );
            CREATE TABLE IF NOT EXISTS town_visitors (
                code TEXT NOT NULL REFERENCES town_sessions(code) ON DELETE CASCADE,
                user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                joined_at INTEGER NOT NULL,
                heartbeat_at INTEGER NOT NULL,
                permission TEXT,
                PRIMARY KEY(code, user_id)
            );
            CREATE TABLE IF NOT EXISTS town_players (
                code TEXT NOT NULL REFERENCES town_sessions(code) ON DELETE CASCADE,
                user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                x REAL NOT NULL,
                y REAL NOT NULL,
                skin INTEGER NOT NULL DEFAULT 0,
                hat INTEGER NOT NULL DEFAULT 0,
                updated_at INTEGER NOT NULL,
                PRIMARY KEY(code, user_id)
            );
            CREATE TABLE IF NOT EXISTS market_listings (
                id INTEGER PRIMARY KEY,
                seller_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                item_id TEXT NOT NULL,
                item_name TEXT NOT NULL,
                stock INTEGER NOT NULL CHECK(stock >= 0),
                unit_price INTEGER NOT NULL CHECK(unit_price > 0),
                created_at INTEGER NOT NULL
            );
            CREATE INDEX IF NOT EXISTS market_listings_stock_idx
                ON market_listings(stock, id);
            CREATE TABLE IF NOT EXISTS market_purchases (
                buyer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                request_key TEXT NOT NULL,
                listing_id INTEGER NOT NULL REFERENCES market_listings(id),
                quantity INTEGER NOT NULL,
                unit_price INTEGER NOT NULL,
                created_at INTEGER NOT NULL,
                PRIMARY KEY(buyer_id, request_key)
            );
            CREATE TABLE IF NOT EXISTS password_resets (
                user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
                token_hash BLOB NOT NULL UNIQUE,
                expires_at INTEGER NOT NULL
            );
        """)
        user_columns = {row["name"] for row in db.execute("PRAGMA table_info(users)")}
        if "email" not in user_columns:
            db.execute("ALTER TABLE users ADD COLUMN email TEXT")
        if "email_key" not in user_columns:
            db.execute("ALTER TABLE users ADD COLUMN email_key TEXT")
        session_columns = {row["name"] for row in db.execute("PRAGMA table_info(town_sessions)")}
        if "default_permission" not in session_columns:
            db.execute("ALTER TABLE town_sessions ADD COLUMN default_permission TEXT NOT NULL DEFAULT 'visitor'")
        visitor_columns = {row["name"] for row in db.execute("PRAGMA table_info(town_visitors)")}
        if "permission" not in visitor_columns:
            db.execute("ALTER TABLE town_visitors ADD COLUMN permission TEXT")
        db.execute(
            "UPDATE town_visitors SET permission=CASE permission "
            "WHEN 'view' THEN 'spectator' WHEN 'explore' THEN 'visitor' "
            "WHEN 'build' THEN 'partner' WHEN 'coop' THEN 'partner' ELSE permission END "
            "WHERE permission IN ('view','explore','build','coop')"
        )
        db.execute(
            "CREATE UNIQUE INDEX IF NOT EXISTS users_email_key_idx "
            "ON users(email_key) WHERE email_key IS NOT NULL"
        )
        message_columns = {row["name"] for row in db.execute("PRAGMA table_info(messages)")}
        if "client_key" not in message_columns:
            db.execute("ALTER TABLE messages ADD COLUMN client_key TEXT")
        db.execute(
            "CREATE UNIQUE INDEX IF NOT EXISTS messages_client_key_idx "
            "ON messages(sender_id, client_key) WHERE client_key IS NOT NULL"
        )
        db.execute(
            "INSERT OR IGNORE INTO private_towns(owner_id, snapshot, revision, updated_at) "
            "SELECT id, '{}', 0, ? FROM users",
            (int(time.time()),),
        )
        db.execute("DELETE FROM sessions WHERE expires_at<=?", (int(time.time()),))


def hash_token(token):
    return hashlib.sha256(token.encode("ascii")).digest()


def hash_password(password, salt):
    return hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, 310_000)


def public_user(row):
    return {"username": row["username"]}


def ensure_player_profile(db, user):
    db.execute(
        "INSERT OR IGNORE INTO player_profiles(user_id,display_name,updated_at) VALUES(?,?,?)",
        (user["id"], user["username"], int(time.time())),
    )
    db.executemany(
        "INSERT OR IGNORE INTO user_cosmetics(user_id,cosmetic_id) VALUES(?,?)",
        ((user["id"], cosmetic_id) for cosmetic_id in ("skin-0", "hat-0")),
    )


def public_profile(db, user):
    ensure_player_profile(db, user)
    profile = db.execute(
        "SELECT display_name,bio,skin,hat FROM player_profiles WHERE user_id=?",
        (user["id"],),
    ).fetchone()
    owned = db.execute(
        "SELECT cosmetic_id FROM user_cosmetics WHERE user_id=? ORDER BY cosmetic_id",
        (user["id"],),
    ).fetchall()
    wallet = db.execute(
        "SELECT coins FROM wallets WHERE user_id=?", (user["id"],)
    ).fetchone()
    return {
        "username": user["username"],
        "displayName": profile["display_name"],
        "bio": profile["bio"],
        "equipped": {"skin": profile["skin"], "hat": profile["hat"]},
        "ownedCosmetics": [row["cosmetic_id"] for row in owned],
        "coins": wallet["coins"],
    }


class SocialHandler(SimpleHTTPRequestHandler):
    server_version = "EmberwakeSocial/1"

    def log_message(self, fmt, *args):
        if os.environ.get("EMBERWAKE_SOCIAL_ACCESS_LOG") == "1":
            super().log_message(fmt, *args)

    @property
    def db_path(self):
        return getattr(self.server, "social_db", DB_PATH)

    def send_json(self, status, value):
        body = json.dumps(value, separators=(",", ":")).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        origin = self.headers.get("Origin", "")
        allowed = {
            entry.strip().rstrip("/")
            for entry in os.environ.get("EMBERWAKE_ALLOWED_ORIGINS", "").split(",")
            if entry.strip()
        }
        if origin and origin.rstrip("/") in allowed:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
        self.end_headers()
        self.wfile.write(body)

    def read_json(self, max_bytes=16_384):
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            raise ValueError("Invalid request body.")
        if length < 1 or length > max_bytes:
            raise ValueError(f"Request body must be between 1 and {max_bytes} bytes.")
        try:
            value = json.loads(self.rfile.read(length))
        except (json.JSONDecodeError, UnicodeDecodeError):
            raise ValueError("Request body must be valid JSON.")
        if not isinstance(value, dict):
            raise ValueError("Request body must be a JSON object.")
        return value

    def rate_limit(self, key, limit, seconds):
        now = time.time()
        bucket_key = (self.client_address[0], key)
        with RATE_LOCK:
            marks = [t for t in RATE_BUCKETS.get(bucket_key, []) if now - t < seconds]
            if len(marks) >= limit:
                RATE_BUCKETS[bucket_key] = marks
                return False
            marks.append(now)
            RATE_BUCKETS[bucket_key] = marks
            if len(RATE_BUCKETS) > 10_000:
                for old_key in list(RATE_BUCKETS):
                    if not RATE_BUCKETS[old_key] or now - RATE_BUCKETS[old_key][-1] > 3600:
                        RATE_BUCKETS.pop(old_key, None)
            return True

    def require_auth(self, db):
        auth = self.headers.get("Authorization", "")
        if not auth.startswith("Bearer ") or len(auth) > 180:
            raise PermissionError("Sign in to use the social board.")
        token = auth[7:]
        if not re.fullmatch(r"[A-Za-z0-9_-]{20,128}", token):
            raise PermissionError("Sign in to use the social board.")
        row = db.execute(
            "SELECT u.id, u.username FROM sessions s JOIN users u ON u.id=s.user_id "
            "WHERE s.token_hash=? AND s.expires_at>?",
            (hash_token(token), int(time.time())),
        ).fetchone()
        if not row:
            raise PermissionError("Your online session expired. Sign in again.")
        return row

    def route(self):
        path = urlsplit(self.path)
        if not path.path.startswith("/api/"):
            return False
        method, route = self.command, path.path
        try:
            with database(self.db_path) as db:
                if method == "POST" and route == "/api/guest":
                    return self.guest_route(db)
                if method == "POST" and route in ("/api/register", "/api/login"):
                    return self.auth_route(db, route)
                if method == "POST" and route == "/api/password/forgot":
                    return self.password_forgot(db)
                if method == "POST" and route == "/api/password/reset":
                    return self.password_reset(db)
                if method == "GET" and route == "/api/announcements":
                    return self.announcements_route()
                if method == "GET" and route == "/api/worlds/gallery":
                    return self.world_gallery(db)
                gallery_match = re.fullmatch(r"/api/worlds/gallery/([A-Za-z0-9_-]{1,64})", route)
                if method == "GET" and gallery_match:
                    return self.world_gallery_item(db, gallery_match.group(1))
                if method == "GET" and route == "/api/me":
                    return self.send_json(200, {"user": public_user(self.require_auth(db))})
                user = self.require_auth(db)
                uid = user["id"]
                if method == "POST" and route == "/api/logout":
                    db.execute("DELETE FROM sessions WHERE token_hash=?", (hash_token(self.headers["Authorization"][7:]),))
                    db.execute("DELETE FROM presence WHERE user_id=?", (uid,))
                    db.commit()
                    return self.send_json(200, {"ok": True})
                if method == "GET" and route == "/api/profile":
                    return self.send_json(200, {"profile": public_profile(db, user)})
                if method == "POST" and route == "/api/profile":
                    return self.profile_update(db, user)
                if method == "GET" and route == "/api/cosmetics":
                    return self.cosmetics_state(db, user)
                if method == "POST" and route == "/api/cosmetics/buy":
                    return self.cosmetics_buy(db, user)
                if method == "POST" and route == "/api/cosmetics/equip":
                    return self.cosmetics_equip(db, user)
                if method == "GET" and route == "/api/daily-reward":
                    return self.daily_reward_state(db, user)
                if method == "POST" and route == "/api/daily-reward/claim":
                    return self.daily_reward_claim(db, user)
                if method == "GET" and route == "/api/worlds":
                    return self.world_list(db, user)
                if method == "GET" and re.fullmatch(r"/api/worlds/[A-Za-z0-9_-]{1,64}", route):
                    return self.world_get(db, user, route.rsplit("/", 1)[1])
                if method == "POST" and route == "/api/worlds/save":
                    return self.world_save(db, user)
                if method == "POST" and route == "/api/worlds/delete":
                    return self.world_delete(db, user)
                if method == "POST" and route == "/api/worlds/publish":
                    return self.world_publish(db, user)
                if method == "GET" and route == "/api/social":
                    return self.social_state(db, user)
                if method == "POST" and route == "/api/friends/request":
                    return self.friend_request(db, user)
                if method == "POST" and route == "/api/friends/respond":
                    return self.friend_respond(db, user)
                if method == "POST" and route == "/api/friends/remove":
                    return self.friend_remove(db, user)
                if method == "POST" and route == "/api/messages":
                    return self.message_send(db, user)
                if method == "GET" and route == "/api/messages":
                    return self.message_list(db, user, path.query)
                if method == "POST" and route == "/api/presence":
                    return self.presence_update(db, user)
                if method == "POST" and route == "/api/coins/send":
                    return self.coins_send(db, user)
                if method == "GET" and route == "/api/town":
                    return self.town_get(db, user)
                if method == "POST" and route == "/api/town/save":
                    return self.town_save(db, user)
                if method == "POST" and route == "/api/town/host":
                    return self.town_host(db, user)
                if method == "POST" and route == "/api/town/host/close":
                    return self.town_close(db, user)
                if method == "POST" and route == "/api/town/join":
                    return self.town_join(db, user)
                if method == "POST" and route == "/api/town/permission":
                    return self.town_permission(db, user)
                if method == "GET" and route == "/api/town/session":
                    return self.town_session(db, user)
                if method == "GET" and route == "/api/town/players":
                    return self.town_players_route(db, user)
                if method == "POST" and route == "/api/town/leave":
                    return self.town_leave(db, user)
                if method == "POST" and route == "/api/town/session/save":
                    return self.town_session_save(db, user)
                if method == "POST" and route == "/api/town/player":
                    return self.town_player(db, user)
                if method == "GET" and route == "/api/market":
                    return self.market_list(db)
                if method == "POST" and route == "/api/market/list":
                    return self.market_create(db, user)
                if method == "POST" and route == "/api/market/buy":
                    return self.market_buy(db, user)
            self.send_json(404, {"error": "That social feature was not found."})
        except PermissionError as exc:
            self.send_json(401, {"error": str(exc)})
        except ValueError as exc:
            self.send_json(400, {"error": str(exc)})
        except sqlite3.IntegrityError:
            self.send_json(409, {"error": "That action conflicts with the current social state."})
        return True

    def announcements_route(self):
        raw = os.environ.get("EMBERWAKE_ANNOUNCEMENTS", "[]")
        try:
            entries = json.loads(raw)
        except json.JSONDecodeError:
            raise ValueError("Announcements are misconfigured on this service.")
        if not isinstance(entries, list) or len(entries) > 20:
            raise ValueError("Announcements must be a list of at most 20 entries.")
        result = []
        for entry in entries:
            if not isinstance(entry, dict):
                raise ValueError("Each announcement must be an object.")
            title, message = entry.get("title"), entry.get("message")
            if not isinstance(title, str) or not title.strip() or len(title) > 100:
                raise ValueError("Each announcement needs a title of 1-100 characters.")
            if not isinstance(message, str) or not message.strip() or len(message) > 1000:
                raise ValueError("Each announcement needs a message of 1-1000 characters.")
            date = entry.get("date", "")
            if not isinstance(date, str) or len(date) > 32:
                raise ValueError("Announcement dates must be text of 32 characters or fewer.")
            result.append({
                "title": title.strip(),
                "message": message.strip(),
                "date": date,
            })
        return self.send_json(200, {"announcements": result})

    def profile_update(self, db, user):
        data = self.read_json()
        profile = public_profile(db, user)
        display_name = data.get("displayName", profile["displayName"])
        bio = data.get("bio", profile["bio"])
        if not isinstance(display_name, str) or not 1 <= len(display_name.strip()) <= 24:
            raise ValueError("Display name must be 1-24 characters.")
        if not isinstance(bio, str) or len(bio) > 160:
            raise ValueError("Profile bio must be 160 characters or fewer.")
        display_name = re.sub(r"[\x00-\x1f\x7f]", "", display_name).strip()
        bio = re.sub(r"[\x00-\x1f\x7f]", "", bio).strip()
        if not display_name:
            raise ValueError("Display name must contain a visible character.")
        skin = data.get("skin", profile["equipped"]["skin"])
        hat = data.get("hat", profile["equipped"]["hat"])
        for kind, index in (("skin", skin), ("hat", hat)):
            if isinstance(index, bool) or not isinstance(index, int):
                raise ValueError("Equipped cosmetic values must be whole numbers.")
            cosmetic_id = f"{kind}-{index}"
            if cosmetic_id not in COSMETICS_BY_ID or not db.execute(
                "SELECT 1 FROM user_cosmetics WHERE user_id=? AND cosmetic_id=?",
                (user["id"], cosmetic_id),
            ).fetchone():
                raise ValueError("You do not own that cosmetic.")
        db.execute(
            "UPDATE player_profiles SET display_name=?,bio=?,skin=?,hat=?,updated_at=? WHERE user_id=?",
            (display_name, bio, skin, hat, int(time.time()), user["id"]),
        )
        return self.send_json(200, {"profile": public_profile(db, user)})

    def cosmetics_state(self, db, user):
        profile = public_profile(db, user)
        return self.send_json(200, {
            "catalog": COSMETICS,
            "owned": profile["ownedCosmetics"],
            "equipped": profile["equipped"],
            "coins": profile["coins"],
        })

    def cosmetics_buy(self, db, user):
        data = self.read_json()
        cosmetic_id = data.get("cosmeticId")
        item = COSMETICS_BY_ID.get(cosmetic_id) if isinstance(cosmetic_id, str) else None
        if not item:
            raise ValueError("Choose a cosmetic from the catalog.")
        with db:
            if db.execute(
                "SELECT 1 FROM user_cosmetics WHERE user_id=? AND cosmetic_id=?",
                (user["id"], cosmetic_id),
            ).fetchone():
                return self.send_json(409, {"error": "You already own that cosmetic."})
            debit = db.execute(
                "UPDATE wallets SET coins=coins-? WHERE user_id=? AND coins>=?",
                (item["price"], user["id"], item["price"]),
            )
            if debit.rowcount != 1:
                return self.send_json(409, {"error": "You do not have enough Ember coins."})
            db.execute(
                "INSERT INTO user_cosmetics(user_id,cosmetic_id) VALUES(?,?)",
                (user["id"], cosmetic_id),
            )
        profile = public_profile(db, user)
        return self.send_json(200, {
            "ok": True,
            "owned": profile["ownedCosmetics"],
            "coins": profile["coins"],
        })

    def cosmetics_equip(self, db, user):
        data = self.read_json()
        cosmetic_id = data.get("cosmeticId")
        item = COSMETICS_BY_ID.get(cosmetic_id) if isinstance(cosmetic_id, str) else None
        if not item:
            raise ValueError("Choose a cosmetic from the catalog.")
        if not db.execute(
            "SELECT 1 FROM user_cosmetics WHERE user_id=? AND cosmetic_id=?",
            (user["id"], cosmetic_id),
        ).fetchone():
            return self.send_json(403, {"error": "You do not own that cosmetic."})
        db.execute(
            f"UPDATE player_profiles SET {item['kind']}=?,updated_at=? WHERE user_id=?",
            (item["index"], int(time.time()), user["id"]),
        )
        return self.send_json(200, {"profile": public_profile(db, user)})

    @staticmethod
    def reward_day():
        return time.strftime("%Y-%m-%d", time.gmtime())

    def daily_reward_state(self, db, user):
        row = db.execute(
            "SELECT coins,claimed_at FROM daily_reward_claims WHERE user_id=? AND reward_day=?",
            (user["id"], self.reward_day()),
        ).fetchone()
        balance = db.execute(
            "SELECT coins FROM wallets WHERE user_id=?", (user["id"],)
        ).fetchone()["coins"]
        return self.send_json(200, {
            "coins": balance,
            "reward": DAILY_REWARD_COINS,
            "claimed": bool(row),
            "claimedAt": row["claimed_at"] if row else None,
            "day": self.reward_day(),
        })

    def daily_reward_claim(self, db, user):
        if user["username"].startswith("Guest_"):
            return self.send_json(403, {"error": "Create a full account to claim daily Ember coins."})
        day, now = self.reward_day(), int(time.time())
        with db:
            prior = db.execute(
                "SELECT 1 FROM daily_reward_claims WHERE user_id=? AND reward_day=?",
                (user["id"], day),
            ).fetchone()
            if prior:
                return self.send_json(409, {"error": "Today's reward has already been claimed."})
            db.execute(
                "INSERT INTO daily_reward_claims(user_id,reward_day,coins,claimed_at) VALUES(?,?,?,?)",
                (user["id"], day, DAILY_REWARD_COINS, now),
            )
            db.execute(
                "UPDATE wallets SET coins=coins+? WHERE user_id=?",
                (DAILY_REWARD_COINS, user["id"]),
            )
        return self.daily_reward_state(db, user)

    @staticmethod
    def world_metadata(snapshot):
        world_id = snapshot.get("id")
        if not isinstance(world_id, str) or not re.fullmatch(r"[A-Za-z0-9_-]{1,64}", world_id):
            raise ValueError("World id is invalid.")
        name = snapshot.get("name", "Untitled world")
        if not isinstance(name, str) or not 1 <= len(name.strip()) <= 60:
            raise ValueError("World name must be 1-60 characters.")
        metadata = {
            "id": world_id,
            "name": re.sub(r"[\x00-\x1f\x7f]", "", name).strip(),
            "seed": snapshot.get("seed", 0),
            "size": snapshot.get("size", 0),
            "shape": snapshot.get("shape", 0),
            "mode": snapshot.get("mode", 0),
            "played": snapshot.get("played", 0),
            "savedAt": snapshot.get("savedAt", int(time.time() * 1000)),
        }
        if not metadata["name"]:
            raise ValueError("World name must contain a visible character.")
        return metadata

    def world_list(self, db, user):
        rows = db.execute(
            "SELECT metadata,revision,is_public,updated_at FROM world_saves "
            "WHERE user_id=? ORDER BY updated_at DESC",
            (user["id"],),
        ).fetchall()
        return self.send_json(200, {"worlds": [
            dict(json.loads(row["metadata"]), revision=row["revision"],
                 isPublic=bool(row["is_public"]), updatedAt=row["updated_at"])
            for row in rows
        ]})

    def world_get(self, db, user, world_id):
        row = db.execute(
            "SELECT snapshot,revision,is_public,updated_at FROM world_saves "
            "WHERE user_id=? AND world_id=?",
            (user["id"], world_id),
        ).fetchone()
        if not row:
            return self.send_json(404, {"error": "That saved world was not found."})
        return self.send_json(200, {
            "snapshot": json.loads(row["snapshot"]),
            "revision": row["revision"],
            "isPublic": bool(row["is_public"]),
            "updatedAt": row["updated_at"],
        })

    def world_save(self, db, user):
        data = self.read_json(WORLD_SNAPSHOT_BYTES + 32_768)
        snapshot = data.get("snapshot")
        revision = data.get("revision", 0)
        if not isinstance(snapshot, dict):
            raise ValueError("World snapshot must be an object.")
        if isinstance(revision, bool) or not isinstance(revision, int) or revision < 0:
            raise ValueError("World revision must be a non-negative whole number.")
        metadata = self.world_metadata(snapshot)
        try:
            encoded = json.dumps(snapshot, separators=(",", ":"), allow_nan=False)
            metadata_json = json.dumps(metadata, separators=(",", ":"), allow_nan=False)
        except (TypeError, ValueError):
            raise ValueError("World snapshot must contain valid JSON values.")
        if len(encoded.encode("utf-8")) > WORLD_SNAPSHOT_BYTES:
            raise ValueError("World snapshot is too large to save.")
        now = int(time.time())
        with db:
            changed = db.execute(
                "INSERT INTO world_saves(user_id,world_id,metadata,snapshot,revision,updated_at) "
                "VALUES(?,?,?,?,1,?) ON CONFLICT(user_id,world_id) DO UPDATE SET "
                "metadata=excluded.metadata,snapshot=excluded.snapshot,"
                "revision=world_saves.revision+1,updated_at=excluded.updated_at "
                "WHERE world_saves.revision=?",
                (user["id"], metadata["id"], metadata_json, encoded, now, revision),
            )
            if changed.rowcount != 1:
                current = db.execute(
                    "SELECT revision FROM world_saves WHERE user_id=? AND world_id=?",
                    (user["id"], metadata["id"]),
                ).fetchone()
                return self.send_json(409, {
                    "error": "This world changed on another device. Reopen it before saving.",
                    "revision": current["revision"] if current else 0,
                })
        return self.send_json(200, {
            "ok": True,
            "worldId": metadata["id"],
            "revision": revision + 1,
            "updatedAt": now,
        })

    def world_delete(self, db, user):
        data = self.read_json()
        world_id = data.get("worldId")
        if not isinstance(world_id, str) or not re.fullmatch(r"[A-Za-z0-9_-]{1,64}", world_id):
            raise ValueError("World id is invalid.")
        deleted = db.execute(
            "DELETE FROM world_saves WHERE user_id=? AND world_id=?",
            (user["id"], world_id),
        )
        if deleted.rowcount != 1:
            return self.send_json(404, {"error": "That saved world was not found."})
        return self.send_json(200, {"ok": True})

    def world_publish(self, db, user):
        data = self.read_json()
        world_id, is_public = data.get("worldId"), data.get("isPublic")
        if not isinstance(world_id, str) or not re.fullmatch(r"[A-Za-z0-9_-]{1,64}", world_id):
            raise ValueError("World id is invalid.")
        if not isinstance(is_public, bool):
            raise ValueError("Choose whether the world should be public.")
        changed = db.execute(
            "UPDATE world_saves SET is_public=?,updated_at=? WHERE user_id=? AND world_id=?",
            (int(is_public), int(time.time()), user["id"], world_id),
        )
        if changed.rowcount != 1:
            return self.send_json(404, {"error": "That saved world was not found."})
        return self.send_json(200, {"ok": True, "isPublic": is_public})

    def world_gallery(self, db):
        rows = db.execute(
            "SELECT w.metadata,w.updated_at,u.username,p.display_name "
            "FROM world_saves w JOIN users u ON u.id=w.user_id "
            "LEFT JOIN player_profiles p ON p.user_id=u.id "
            "WHERE w.is_public=1 ORDER BY w.updated_at DESC LIMIT 100"
        ).fetchall()
        return self.send_json(200, {"worlds": [
            dict(json.loads(row["metadata"]), owner=row["display_name"] or row["username"],
                 updatedAt=row["updated_at"])
            for row in rows
        ]})

    def world_gallery_item(self, db, world_id):
        row = db.execute(
            "SELECT w.metadata,w.snapshot,w.updated_at,u.username,p.display_name "
            "FROM world_saves w JOIN users u ON u.id=w.user_id "
            "LEFT JOIN player_profiles p ON p.user_id=u.id "
            "WHERE w.is_public=1 AND w.world_id=? ORDER BY w.updated_at DESC LIMIT 1",
            (world_id,),
        ).fetchone()
        if not row:
            return self.send_json(404, {"error": "That public world was not found."})
        snapshot = json.loads(row["snapshot"])
        snapshot.pop("gcode", None)
        return self.send_json(200, {
            "metadata": json.loads(row["metadata"]),
            "snapshot": snapshot,
            "owner": row["display_name"] or row["username"],
            "updatedAt": row["updated_at"],
        })

    def auth_route(self, db, route):
        if not self.rate_limit("auth", 12, 300):
            return self.send_json(429, {"error": "Too many sign-in attempts. Try again in a few minutes."})
        data = self.read_json()
        identity = data.get("username")
        password = data.get("password")
        if not isinstance(identity, str):
            raise ValueError("Enter your username or email.")
        if not isinstance(password, str) or not 8 <= len(password) <= 128:
            raise ValueError("Password must be 8-128 characters.")
        if route == "/api/register":
            username = identity
            email = data.get("email")
            if not USERNAME_RE.fullmatch(username):
                raise ValueError("Username must be 3-18 letters, numbers, underscores, or hyphens.")
            if not isinstance(email, str) or not EMAIL_RE.fullmatch(email.strip()):
                raise ValueError("Enter a valid email address for password recovery.")
            email = email.strip()
            salt = secrets.token_bytes(16)
            try:
                with db:
                    cur = db.execute(
                        "INSERT INTO users(username,username_key,email,email_key,salt,password_hash,created_at) "
                        "VALUES(?,?,?,?,?,?,?)",
                        (username, username.casefold(), email, email.casefold(), salt, hash_password(password, salt), int(time.time())),
                    )
                    uid = cur.lastrowid
                    db.execute("INSERT INTO wallets(user_id,coins) VALUES(?,?)", (uid, STARTER_COINS))
                    db.execute(
                        "INSERT INTO private_towns(owner_id, snapshot, revision, updated_at) VALUES(?, '{}', 0, ?)",
                        (uid, int(time.time())),
                    )
            except sqlite3.IntegrityError:
                return self.send_json(409, {"error": "That username or email is already registered."})
            row = db.execute("SELECT id,username FROM users WHERE id=?", (uid,)).fetchone()
            ensure_player_profile(db, row)
        else:
            row = db.execute(
                "SELECT id,username,salt,password_hash FROM users "
                "WHERE username_key=? OR email_key=?",
                (identity.casefold(), identity.casefold()),
            ).fetchone()
            candidate = hash_password(password, row["salt"] if row else bytes(16))
            if not row or not hmac.compare_digest(candidate, row["password_hash"]):
                return self.send_json(401, {"error": "That username or password is not correct."})
            uid = row["id"]
        token = secrets.token_urlsafe(32)
        expires = int(time.time()) + SESSION_SECONDS
        db.execute(
            "INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)",
            (hash_token(token), uid, expires),
        )
        db.commit()
        return self.send_json(200, {
            "token": token,
            "user": public_user(row),
            "expiresAt": expires,
        })

    def guest_route(self, db):
        if not self.rate_limit("guest-session", 30, 300):
            return self.send_json(429, {"error": "Too many guest profiles were created from this network. Try again later."})
        uid = None
        now = int(time.time())
        for _ in range(8):
            username = "Guest_" + secrets.token_urlsafe(9)
            salt = secrets.token_bytes(16)
            password_hash = hash_password(secrets.token_urlsafe(32), salt)
            try:
                with db:
                    cur = db.execute(
                        "INSERT INTO users(username,username_key,email,email_key,salt,password_hash,created_at) "
                        "VALUES(?,?,NULL,NULL,?,?,?)",
                        (username, username.casefold(), salt, password_hash, now),
                    )
                    uid = cur.lastrowid
                    db.execute("INSERT INTO wallets(user_id,coins) VALUES(?,0)", (uid,))
                    db.execute(
                        "INSERT INTO private_towns(owner_id,snapshot,revision,updated_at) VALUES(?,'{}',0,?)",
                        (uid, now),
                    )
                break
            except sqlite3.IntegrityError:
                uid = None
        if uid is None:
            return self.send_json(503, {"error": "Could not create a guest profile. Please try again."})
        row = db.execute("SELECT id,username FROM users WHERE id=?", (uid,)).fetchone()
        ensure_player_profile(db, row)
        token = secrets.token_urlsafe(32)
        expires = now + SESSION_SECONDS
        db.execute(
            "INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)",
            (hash_token(token), uid, expires),
        )
        db.commit()
        return self.send_json(200, {
            "token": token,
            "user": public_user(row),
            "expiresAt": expires,
            "guest": True,
        })

    def password_forgot(self, db):
        if not self.rate_limit("password-reset", 6, 3600):
            return self.send_json(429, {"error": "Too many recovery requests. Try again later."})
        data = self.read_json()
        email = data.get("email")
        if not isinstance(email, str) or not EMAIL_RE.fullmatch(email.strip()):
            raise ValueError("Enter the email address used for this account.")
        host = os.environ.get("EMBERWAKE_SMTP_HOST", "")
        sender = os.environ.get("EMBERWAKE_SMTP_FROM", "")
        public_url = os.environ.get("EMBERWAKE_PUBLIC_URL", "")
        if not host or not sender or not public_url:
            return self.send_json(503, {"error": "Password recovery email is not configured on this game server."})
        row = db.execute(
            "SELECT id,email FROM users WHERE email_key=?", (email.strip().casefold(),)
        ).fetchone()
        if row:
            token = secrets.token_urlsafe(32)
            expires = int(time.time()) + 3600
            with db:
                db.execute(
                    "INSERT INTO password_resets(user_id,token_hash,expires_at) VALUES(?,?,?) "
                    "ON CONFLICT(user_id) DO UPDATE SET token_hash=excluded.token_hash,expires_at=excluded.expires_at",
                    (row["id"], hash_token(token), expires),
                )
            link = public_url.rstrip("/") + "/Emberwake.html?reset=" + token
            message = EmailMessage()
            message["Subject"] = "Reset your Emberwake password"
            message["From"] = sender
            message["To"] = row["email"]
            message.set_content(
                "Use this one-time link to reset your Emberwake password. "
                "It expires in one hour.\n\n" + link
            )
            try:
                with smtplib.SMTP(host, int(os.environ.get("EMBERWAKE_SMTP_PORT", "587")), timeout=10) as smtp:
                    smtp.starttls()
                    smtp_user = os.environ.get("EMBERWAKE_SMTP_USER", "")
                    if smtp_user:
                        smtp.login(smtp_user, os.environ.get("EMBERWAKE_SMTP_PASSWORD", ""))
                    smtp.send_message(message)
            except (OSError, smtplib.SMTPException, ValueError):
                with db:
                    db.execute("DELETE FROM password_resets WHERE user_id=?", (row["id"],))
                return self.send_json(503, {"error": "Could not send the recovery email. Try again later."})
        return self.send_json(200, {"message": "If an account matches, a reset link has been sent."})

    def password_reset(self, db):
        data = self.read_json()
        token, password = data.get("token"), data.get("password")
        if not isinstance(token, str) or not 30 <= len(token) <= 128:
            raise ValueError("That reset link is invalid or expired.")
        if not isinstance(password, str) or not 8 <= len(password) <= 128:
            raise ValueError("Password must be 8-128 characters.")
        salt = secrets.token_bytes(16)
        digest = hash_password(password, salt)
        with db:
            reset = db.execute(
                "SELECT user_id FROM password_resets WHERE token_hash=? AND expires_at>?",
                (hash_token(token), int(time.time())),
            ).fetchone()
            if not reset:
                return self.send_json(400, {"error": "That reset link is invalid or expired."})
            db.execute(
                "UPDATE users SET salt=?,password_hash=? WHERE id=?",
                (salt, digest, reset["user_id"]),
            )
            db.execute("DELETE FROM password_resets WHERE user_id=?", (reset["user_id"],))
            db.execute("DELETE FROM sessions WHERE user_id=?", (reset["user_id"],))
        return self.send_json(200, {"ok": True})

    def town_get(self, db, user):
        row = db.execute(
            "SELECT snapshot,revision,updated_at FROM private_towns WHERE owner_id=?",
            (user["id"],),
        ).fetchone()
        if not row:
            raise RuntimeError("The account's private town is missing.")
        return self.send_json(200, {
            "snapshot": json.loads(row["snapshot"]),
            "revision": row["revision"],
            "updatedAt": row["updated_at"],
        })

    def town_save(self, db, user):
        data = self.read_json(TOWN_SNAPSHOT_BYTES + 16_384)
        snapshot = data.get("snapshot")
        revision = data.get("revision")
        if not isinstance(snapshot, dict):
            raise ValueError("Town snapshot must be an object.")
        if isinstance(revision, bool) or not isinstance(revision, int) or revision < 0:
            raise ValueError("Town revision must be a non-negative whole number.")
        try:
            encoded = json.dumps(snapshot, separators=(",", ":"), allow_nan=False)
        except (TypeError, ValueError):
            raise ValueError("Town snapshot must contain valid JSON values.")
        if len(encoded.encode("utf-8")) > TOWN_SNAPSHOT_BYTES:
            raise ValueError("Town snapshot is too large to save.")
        now = int(time.time())
        with db:
            changed = db.execute(
                "UPDATE private_towns SET snapshot=?,revision=revision+1,updated_at=? "
                "WHERE owner_id=? AND revision=?",
                (encoded, now, user["id"], revision),
            )
        if changed.rowcount != 1:
            current = db.execute(
                "SELECT revision FROM private_towns WHERE owner_id=?", (user["id"],)
            ).fetchone()
            if not current:
                raise RuntimeError("The account's private town is missing.")
            return self.send_json(409, {
                "error": "The town changed since it was loaded. Reload it before saving.",
                "revision": current["revision"],
            })
        return self.send_json(200, {"ok": True, "revision": revision + 1, "updatedAt": now})

    def town_host(self, db, user):
        if not self.rate_limit("town-host", 10, 3600):
            return self.send_json(429, {"error": "Too many hosting sessions. Try again later."})
        now = int(time.time())
        data = self.read_json()
        default_permission = data.get("permission", data.get("defaultPermission", "visitor"))
        if default_permission == "adventure":
            default_permission = "visitor"
        if default_permission not in TOWN_PERMISSIONS:
            default_permission = "visitor"
        with db:
            db.execute("DELETE FROM town_sessions WHERE owner_id=?", (user["id"],))
            code = None
            for _ in range(5):
                candidate = "".join(secrets.choice(INVITE_ALPHABET) for _ in range(12))
                try:
                    db.execute(
                        "INSERT INTO town_sessions(code,owner_id,created_at,heartbeat_at,default_permission) VALUES(?,?,?,?,?)",
                        (candidate, user["id"], now, now, default_permission),
                    )
                    code = candidate
                    break
                except sqlite3.IntegrityError:
                    continue
            if code is None:
                raise RuntimeError("Could not allocate a unique town invitation code.")
        return self.send_json(200, {"code": code, "expiresIn": TOWN_SESSION_SECONDS})

    def town_close(self, db, user):
        with db:
            db.execute("DELETE FROM town_sessions WHERE owner_id=?", (user["id"],))
        return self.send_json(200, {"ok": True})

    def town_join(self, db, user):
        if not self.rate_limit("town-join", 30, 3600):
            return self.send_json(429, {"error": "Too many invitation attempts. Try again later."})
        data = self.read_json()
        code = data.get("code")
        if not isinstance(code, str) or not re.fullmatch(r"[A-Z2-9]{12}", code.upper()):
            raise ValueError("Enter a valid 12-character town invitation code.")
        code = code.upper()
        now = int(time.time())
        with db:
            session = db.execute(
                "SELECT owner_id,heartbeat_at,default_permission FROM town_sessions WHERE code=?", (code,)
            ).fetchone()
            if not session or now - session["heartbeat_at"] > TOWN_SESSION_SECONDS:
                db.execute("DELETE FROM town_sessions WHERE code=?", (code,))
                return self.send_json(404, {"error": "That town session is unavailable."})
            if session["owner_id"] == user["id"]:
                raise ValueError("You are already the owner of this town.")
            db.execute("DELETE FROM town_visitors WHERE user_id=?", (user["id"],))
            db.execute(
                "DELETE FROM town_players WHERE user_id=?",
                (user["id"],),
            )
            db.execute(
                "INSERT INTO town_visitors(code,user_id,joined_at,heartbeat_at,permission) "
                "VALUES(?,?,?,?,?)",
                (code, user["id"], now, now, "visitor" if session["default_permission"] in (None, "adventure") else session["default_permission"]),
            )
        return self.send_json(200, {"ok": True, "code": code})

    def town_permission(self, db, user):
        data = self.read_json()
        visitor_id = data.get("userId")
        permission = data.get("permission")
        default_permission = data.get("defaultPermission")
        now = int(time.time())
        with db:
            host = db.execute(
                "SELECT code,heartbeat_at FROM town_sessions WHERE owner_id=?",
                (user["id"],),
            ).fetchone()
            if not host or now - host["heartbeat_at"] > TOWN_SESSION_SECONDS:
                raise ValueError("Open your town session before changing permissions.")
            if default_permission is not None:
                if default_permission not in TOWN_PERMISSIONS:
                    raise ValueError("Choose spectator, visitor, or partner as the default.")
                if default_permission == "adventure":
                    default_permission = "visitor"
                db.execute(
                    "UPDATE town_sessions SET default_permission=?,heartbeat_at=? WHERE code=?",
                    (default_permission, now, host["code"]),
                )
        if default_permission is not None and visitor_id is None:
            return self.send_json(200, {"ok": True, "defaultPermission": default_permission})
        if isinstance(visitor_id, bool) or not isinstance(visitor_id, int) or visitor_id <= 0:
            raise ValueError("Choose a valid visitor.")
        if not isinstance(permission, str) or (permission != "deny" and permission not in TOWN_PERMISSIONS):
            raise ValueError("Choose spectator, visitor, partner, or deny.")
        if permission != "deny" and permission == "adventure":
            permission = "visitor"
        now = int(time.time())
        with db:
            host = db.execute(
                    "SELECT code,heartbeat_at,default_permission FROM town_sessions WHERE owner_id=?",
                (user["id"],),
            ).fetchone()
            if not host or now - host["heartbeat_at"] > TOWN_SESSION_SECONDS:
                raise ValueError("Open your town session before changing visitor permissions.")
            visitor = db.execute(
                "SELECT permission FROM town_visitors WHERE code=? AND user_id=?",
                (host["code"], visitor_id),
            ).fetchone()
            if not visitor:
                raise ValueError("That visitor is no longer waiting in your town.")
            if permission == "deny":
                db.execute(
                    "DELETE FROM town_players WHERE code=? AND user_id=?",
                    (host["code"], visitor_id),
                )
                db.execute(
                    "DELETE FROM town_visitors WHERE code=? AND user_id=?",
                    (host["code"], visitor_id),
                )
            else:
                db.execute(
                    "UPDATE town_visitors SET permission=?,heartbeat_at=? "
                    "WHERE code=? AND user_id=?",
                    (permission, now, host["code"], visitor_id),
                )
        return self.send_json(200, {"ok": True, "permission": None if permission == "deny" else permission})

    def town_session(self, db, user):
        now = int(time.time())
        owner_session = db.execute(
            "SELECT code,owner_id,heartbeat_at FROM town_sessions WHERE owner_id=?",
            (user["id"],),
        ).fetchone()
        if owner_session:
            with db:
                if now - owner_session["heartbeat_at"] > TOWN_SESSION_SECONDS:
                    db.execute("DELETE FROM town_sessions WHERE code=?", (owner_session["code"],))
                    return self.send_json(404, {"error": "Your town session has expired."})
                db.execute(
                    "UPDATE town_sessions SET heartbeat_at=? WHERE code=?",
                    (now, owner_session["code"]),
                )
            row = db.execute(
                "SELECT snapshot,revision FROM private_towns WHERE owner_id=?",
                (user["id"],),
            ).fetchone()
            if not row:
                raise RuntimeError("The account's private town is missing.")
            visitors = db.execute(
                "SELECT u.id,u.username,v.permission FROM town_visitors v "
                "JOIN users u ON u.id=v.user_id "
                "WHERE v.code=? AND v.heartbeat_at>=? ORDER BY u.username_key",
                (owner_session["code"], now - TOWN_SESSION_SECONDS),
            ).fetchall()
            players = self.town_players(db, owner_session["code"], user["id"], now)
            return self.send_json(200, {
                "role": "host",
                "code": owner_session["code"],
                "snapshot": json.loads(row["snapshot"]),
                "revision": row["revision"],
                "visitors": [
                    {"id": v["id"], "username": v["username"], "permission": v["permission"]}
                    for v in visitors
                ],
                "players": players,
            })
        visitor = db.execute(
            "SELECT s.code,s.owner_id,s.heartbeat_at,v.heartbeat_at AS visitor_heartbeat_at,"
            "v.permission "
            "FROM town_visitors v "
            "JOIN town_sessions s ON s.code=v.code "
            "WHERE v.user_id=?",
            (user["id"],),
        ).fetchone()
        if not visitor:
            raise ValueError("You are not connected to an available town session.")
        if now - visitor["heartbeat_at"] > TOWN_SESSION_SECONDS:
            with db:
                db.execute("DELETE FROM town_sessions WHERE code=?", (visitor["code"],))
            raise ValueError("The town host is no longer connected.")
        if now - visitor["visitor_heartbeat_at"] > TOWN_SESSION_SECONDS:
            with db:
                db.execute("DELETE FROM town_visitors WHERE user_id=?", (user["id"],))
            raise ValueError("Your town session has expired.")
        with db:
            db.execute(
                "UPDATE town_visitors SET heartbeat_at=? WHERE code=? AND user_id=?",
                (now, visitor["code"], user["id"]),
            )
        permission = "visitor" if visitor["permission"] in (None, "adventure") else visitor["permission"]
        row = db.execute(
            "SELECT snapshot,revision FROM private_towns WHERE owner_id=?",
            (visitor["owner_id"],),
        ).fetchone()
        if not row:
            raise RuntimeError("The town owner's private town is missing.")
        return self.send_json(200, {
            "role": "visitor",
            "status": "approved",
            "host": visitor["owner_id"],
            "code": visitor["code"],
            "permission": permission,
            "snapshot": json.loads(row["snapshot"]),
            "revision": row["revision"],
            "players": self.town_players(db, visitor["code"], user["id"], now),
        })

    def town_players_route(self, db, user):
        now = int(time.time())
        host = db.execute(
            "SELECT code,heartbeat_at FROM town_sessions WHERE owner_id=?", (user["id"],)
        ).fetchone()
        if host:
            if now - host["heartbeat_at"] > TOWN_SESSION_SECONDS:
                with db:
                    db.execute("DELETE FROM town_sessions WHERE code=?", (host["code"],))
                raise ValueError("Your town session has expired.")
            with db:
                db.execute(
                    "UPDATE town_sessions SET heartbeat_at=? WHERE code=?", (now, host["code"])
                )
            code = host["code"]
        else:
            visitor = db.execute(
                "SELECT s.code,s.heartbeat_at,v.heartbeat_at AS visitor_heartbeat_at,"
                "v.permission "
                "FROM town_visitors v JOIN town_sessions s ON s.code=v.code WHERE v.user_id=?",
                (user["id"],),
            ).fetchone()
            if not visitor:
                raise ValueError("You are not connected to an available town session.")
            if now - visitor["heartbeat_at"] > TOWN_SESSION_SECONDS:
                with db:
                    db.execute("DELETE FROM town_sessions WHERE code=?", (visitor["code"],))
                raise ValueError("The town host is no longer connected.")
            if now - visitor["visitor_heartbeat_at"] > TOWN_SESSION_SECONDS:
                with db:
                    db.execute("DELETE FROM town_visitors WHERE user_id=?", (user["id"],))
                raise ValueError("Your town session has expired.")
            if visitor["permission"] is None:
                raise ValueError("The town owner has not approved your request yet.")
            with db:
                db.execute(
                    "UPDATE town_visitors SET heartbeat_at=? WHERE code=? AND user_id=?",
                    (now, visitor["code"], user["id"]),
                )
            code = visitor["code"]
        return self.send_json(200, {
            "players": self.town_players(db, code, user["id"], now),
        })

    @staticmethod
    def town_players(db, code, exclude_user_id, now):
        rows = db.execute(
            "SELECT p.user_id,u.username,p.x,p.y,p.skin,p.hat,s.owner_id,v.permission FROM town_players p "
            "JOIN users u ON u.id=p.user_id "
            "JOIN town_sessions s ON s.code=p.code "
            "LEFT JOIN town_visitors v ON v.code=p.code AND v.user_id=p.user_id "
            "WHERE p.code=? AND p.user_id!=? AND p.updated_at>=? "
            "AND (p.user_id=s.owner_id OR v.permission IS NOT NULL) "
            "ORDER BY p.user_id",
            (code, exclude_user_id, now - 15),
        ).fetchall()
        return [{
            "id": row["user_id"], "username": row["username"],
            "x": row["x"], "y": row["y"], "skin": row["skin"], "hat": row["hat"],
            "permission": "partner" if row["user_id"] == row["owner_id"] else ("visitor" if row["permission"] in (None, "adventure") else row["permission"]),
        } for row in rows]

    def town_player(self, db, user):
        data = self.read_json()
        code = data.get("code")
        x, y = data.get("x"), data.get("y")
        skin, hat = data.get("skin", 0), data.get("hat", 0)
        if not isinstance(code, str) or not re.fullmatch(r"[A-HJ-NP-Z2-9]{12}", code):
            raise ValueError("Your town session is invalid.")
        if any(isinstance(v, bool) or not isinstance(v, (int, float)) or not math.isfinite(v) for v in (x, y)):
            raise ValueError("Player position must be finite numbers.")
        if abs(x) > 100_000 or abs(y) > 100_000:
            raise ValueError("Player position is outside the town.")
        if any(isinstance(v, bool) or not isinstance(v, int) for v in (skin, hat)) or not 0 <= skin <= 2 or not 0 <= hat <= 3:
            raise ValueError("Player appearance is invalid.")
        now = int(time.time())
        with db:
            session = db.execute(
                "SELECT owner_id,heartbeat_at FROM town_sessions WHERE code=?", (code,)
            ).fetchone()
            if not session or now - session["heartbeat_at"] > TOWN_SESSION_SECONDS:
                db.execute("DELETE FROM town_sessions WHERE code=?", (code,))
                return self.send_json(404, {"error": "That town session is unavailable."})
            if session["owner_id"] != user["id"]:
                member = db.execute(
                    "SELECT heartbeat_at,permission FROM town_visitors WHERE code=? AND user_id=?",
                    (code, user["id"]),
                ).fetchone()
                if not member or now - member["heartbeat_at"] > TOWN_SESSION_SECONDS:
                    raise ValueError("You are not connected to that town.")
                if member["permission"] is None:
                    raise ValueError("The town owner has not approved your request yet.")
            db.execute(
                "INSERT INTO town_players(code,user_id,x,y,skin,hat,updated_at) VALUES(?,?,?,?,?,?,?) "
                "ON CONFLICT(code,user_id) DO UPDATE SET x=excluded.x,y=excluded.y,"
                "skin=excluded.skin,hat=excluded.hat,updated_at=excluded.updated_at",
                (code, user["id"], x, y, skin, hat, now),
            )
        return self.send_json(200, {"ok": True})

    def town_leave(self, db, user):
        with db:
            db.execute(
                "DELETE FROM town_players WHERE user_id=?",
                (user["id"],),
            )
            db.execute("DELETE FROM town_visitors WHERE user_id=?", (user["id"],))
        return self.send_json(200, {"ok": True})

    def town_session_save(self, db, user):
        data = self.read_json(TOWN_SNAPSHOT_BYTES + 16_384)
        code = data.get("code")
        revision = data.get("revision")
        snapshot = data.get("snapshot")
        if not isinstance(code, str) or not re.fullmatch(r"[A-HJ-NP-Z2-9]{12}", code):
            raise ValueError("Your town session is invalid.")
        if isinstance(revision, bool) or not isinstance(revision, int) or revision < 0:
            raise ValueError("Town revision must be a non-negative whole number.")
        if not isinstance(snapshot, dict) or not isinstance(snapshot.get("town"), dict):
            raise ValueError("A valid town snapshot is required.")
        try:
            json.dumps(snapshot["town"], allow_nan=False)
            town_json = json.dumps(snapshot["town"], separators=(",", ":"), allow_nan=False)
        except (TypeError, ValueError):
            raise ValueError("Town snapshot must contain valid JSON values.")
        if len(town_json.encode("utf-8")) > TOWN_SNAPSHOT_BYTES:
            raise ValueError("Town snapshot is too large to save.")
        now = int(time.time())
        with db:
            db.execute("BEGIN IMMEDIATE")
            membership = db.execute(
                "SELECT s.owner_id,s.heartbeat_at,v.heartbeat_at AS visitor_heartbeat_at,"
                "v.permission "
                "FROM town_visitors v JOIN town_sessions s ON s.code=v.code "
                "WHERE v.code=? AND v.user_id=?",
                (code, user["id"]),
            ).fetchone()
            if not membership:
                raise ValueError("You are not a visitor in that town session.")
            if now - membership["heartbeat_at"] > TOWN_SESSION_SECONDS:
                db.execute("DELETE FROM town_sessions WHERE code=?", (code,))
                raise ValueError("The town host is no longer connected.")
            if now - membership["visitor_heartbeat_at"] > TOWN_SESSION_SECONDS:
                db.execute("DELETE FROM town_visitors WHERE code=? AND user_id=?", (code, user["id"]))
                raise ValueError("Your town session has expired.")
            if membership["permission"] not in ("visitor", "adventure", "partner"):
                raise ValueError("Your town role does not allow saving changes.")
            saved = db.execute(
                "SELECT snapshot,revision FROM private_towns WHERE owner_id=?",
                (membership["owner_id"],),
            ).fetchone()
            if not saved:
                raise RuntimeError("The town owner's private town is missing.")
            if saved["revision"] != revision:
                return self.send_json(409, {
                    "error": "The town changed since it was loaded. Reload it before saving.",
                    "revision": saved["revision"],
                })
            world = json.loads(saved["snapshot"])
            previous_town = world.get("town")
            if membership["permission"] in ("visitor", "adventure"):
                merged_town = dict(previous_town) if isinstance(previous_town, dict) else {}
                visitor_town = snapshot["town"]
                for key in ("nodes", "seen"):
                    value = visitor_town.get(key)
                    if value is not None:
                        if not isinstance(value, dict):
                            raise ValueError("Exploration data must be an object.")
                        merged_town[key] = value
                visitor_stock = visitor_town.get("stock")
                if visitor_stock is not None:
                    if not isinstance(visitor_stock, dict):
                        raise ValueError("Town stock must be an object.")
                    previous_stock = merged_town.get("stock", {})
                    if not isinstance(previous_stock, dict):
                        raise ValueError("Saved town stock is invalid.")
                    stock = dict(previous_stock)
                    for resource, value in visitor_stock.items():
                        if resource not in TOWN_RESOURCES:
                            continue
                        if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value) or value < 0:
                            raise ValueError("Town stock contains an invalid amount.")
                        current = stock.get(resource, 0)
                        if isinstance(current, bool) or not isinstance(current, (int, float)) or not math.isfinite(current) or current < 0:
                            raise ValueError("Saved town stock contains an invalid amount.")
                        stock[resource] = max(current, value)
                    merged_town["stock"] = stock
                world["town"] = merged_town
            else:
                if isinstance(previous_town, dict) and "cmd" in previous_town:
                    snapshot["town"]["cmd"] = previous_town["cmd"]
                world["town"] = snapshot["town"]
            encoded = json.dumps(world, separators=(",", ":"), allow_nan=False)
            if len(encoded.encode("utf-8")) > TOWN_SNAPSHOT_BYTES:
                raise ValueError("Town snapshot is too large to save.")
            db.execute(
                "UPDATE private_towns SET snapshot=?,revision=revision+1,updated_at=? "
                "WHERE owner_id=? AND revision=?",
                (encoded, now, membership["owner_id"], revision),
            )
            db.execute(
                "UPDATE town_visitors SET heartbeat_at=? WHERE code=? AND user_id=?",
                (now, code, user["id"]),
            )
        return self.send_json(200, {"ok": True, "revision": revision + 1, "updatedAt": now})

    def market_list(self, db):
        rows = db.execute(
            "SELECT l.id,l.item_id,l.item_name,l.stock,l.unit_price,u.username AS seller "
            "FROM market_listings l JOIN users u ON u.id=l.seller_id "
            "WHERE l.stock>0 ORDER BY l.id DESC LIMIT 500"
        ).fetchall()
        return self.send_json(200, {"listings": [dict(row) for row in rows]})

    def market_create(self, db, user):
        data = self.read_json()
        item_id, item_name = data.get("itemId"), data.get("itemName")
        stock, price, revision = data.get("stock"), data.get("unitPrice"), data.get("revision")
        if not isinstance(item_id, str) or item_id not in TOWN_RESOURCES:
            raise ValueError("Choose a resource stored in your private town.")
        if not isinstance(item_name, str) or not item_name.strip() or len(item_name.strip()) > 60:
            raise ValueError("Item name must be 1-60 characters.")
        if isinstance(stock, bool) or not isinstance(stock, int) or not 1 <= stock <= 100_000:
            raise ValueError("Market stock must be a whole number from 1 to 100000.")
        if isinstance(price, bool) or not isinstance(price, int) or not 1 <= price <= 1_000_000:
            raise ValueError("Unit price must be a whole number from 1 to 1000000.")
        if isinstance(revision, bool) or not isinstance(revision, int) or revision < 0:
            raise ValueError("Reload your town before listing resources.")
        now = int(time.time())
        with db:
            db.execute("BEGIN IMMEDIATE")
            town_row = db.execute(
                "SELECT snapshot,revision FROM private_towns WHERE owner_id=?",
                (user["id"],),
            ).fetchone()
            if not town_row or town_row["revision"] != revision:
                return self.send_json(409, {"error": "Your town changed. Reload it before listing resources."})
            world = json.loads(town_row["snapshot"])
            town = world.get("town")
            if not isinstance(town, dict) or not isinstance(town.get("stock"), dict):
                return self.send_json(409, {"error": "Open your private town before listing resources."})
            available = town["stock"].get(item_id, 0)
            if isinstance(available, bool) or not isinstance(available, (int, float)) or available < stock:
                return self.send_json(409, {"error": "Your town does not have enough of that resource."})
            town["stock"][item_id] = available - stock
            encoded = json.dumps(world, separators=(",", ":"), allow_nan=False)
            db.execute(
                "UPDATE private_towns SET snapshot=?,revision=revision+1,updated_at=? "
                "WHERE owner_id=? AND revision=?",
                (encoded, now, user["id"], revision),
            )
            cur = db.execute(
                "INSERT INTO market_listings(seller_id,item_id,item_name,stock,unit_price,created_at) "
                "VALUES(?,?,?,?,?,?)",
                (user["id"], item_id, item_name.strip(), stock, price, now),
            )
        return self.send_json(200, {"ok": True, "listingId": cur.lastrowid, "townRevision": revision + 1})

    def market_buy(self, db, user):
        data = self.read_json()
        listing_id, quantity, request_key = data.get("listingId"), data.get("quantity"), data.get("requestKey")
        if isinstance(listing_id, bool) or not isinstance(listing_id, int) or listing_id < 1:
            raise ValueError("Choose a valid market listing.")
        if isinstance(quantity, bool) or not isinstance(quantity, int) or not 1 <= quantity <= 10_000:
            raise ValueError("Choose a whole number from 1 to 10000.")
        if not isinstance(request_key, str) or not REQUEST_KEY_RE.fullmatch(request_key):
            raise ValueError("Refresh the market and try the purchase again.")
        with db:
            db.execute("BEGIN IMMEDIATE")
            prior = db.execute(
                "SELECT listing_id,quantity,unit_price FROM market_purchases "
                "WHERE buyer_id=? AND request_key=?",
                (user["id"], request_key),
            ).fetchone()
            if prior:
                if prior["listing_id"] != listing_id or prior["quantity"] != quantity:
                    return self.send_json(409, {"error": "That purchase key was already used."})
                balance = db.execute(
                    "SELECT coins FROM wallets WHERE user_id=?", (user["id"],)
                ).fetchone()["coins"]
                revision = db.execute(
                    "SELECT revision FROM private_towns WHERE owner_id=?", (user["id"],)
                ).fetchone()["revision"]
                return self.send_json(200, {
                    "ok": True,
                    "listingId": listing_id,
                    "quantity": quantity,
                    "unitPrice": prior["unit_price"],
                    "coins": balance,
                    "townRevision": revision,
                })
            listing = db.execute(
                "SELECT seller_id,item_id,stock,unit_price FROM market_listings WHERE id=?",
                (listing_id,),
            ).fetchone()
            if not listing:
                return self.send_json(404, {"error": "That market listing is no longer available."})
            if listing["seller_id"] == user["id"]:
                raise ValueError("You cannot buy your own listing.")
            total = quantity * listing["unit_price"]
            if listing["stock"] < quantity:
                return self.send_json(409, {"error": "There is not enough stock in that listing."})
            balance = db.execute(
                "SELECT coins FROM wallets WHERE user_id=?", (user["id"],)
            ).fetchone()["coins"]
            if balance < total:
                return self.send_json(409, {"error": "You do not have enough online Ember coins."})
            town_row = db.execute(
                "SELECT snapshot,revision FROM private_towns WHERE owner_id=?",
                (user["id"],),
            ).fetchone()
            if not town_row:
                return self.send_json(409, {"error": "Open your private town before buying resources."})
            world = json.loads(town_row["snapshot"])
            town = world.get("town")
            if not isinstance(town, dict) or not isinstance(town.get("stock"), dict):
                return self.send_json(409, {"error": "Open your private town before buying resources."})
            town["stock"][listing["item_id"]] = town["stock"].get(listing["item_id"], 0) + quantity
            encoded = json.dumps(world, separators=(",", ":"), allow_nan=False)
            stock_update = db.execute(
                "UPDATE market_listings SET stock=stock-? WHERE id=? AND stock>=?",
                (quantity, listing_id, quantity),
            )
            if stock_update.rowcount != 1:
                return self.send_json(409, {"error": "There is not enough stock in that listing."})
            debit = db.execute(
                "UPDATE wallets SET coins=coins-? WHERE user_id=? AND coins>=?",
                (total, user["id"], total),
            )
            if debit.rowcount != 1:
                db.execute(
                    "UPDATE market_listings SET stock=stock+? WHERE id=?",
                    (quantity, listing_id),
                )
                return self.send_json(409, {"error": "You do not have enough online Ember coins."})
            db.execute(
                "UPDATE wallets SET coins=coins+? WHERE user_id=?",
                (total, listing["seller_id"]),
            )
            db.execute(
                "UPDATE private_towns SET snapshot=?,revision=revision+1,updated_at=? "
                "WHERE owner_id=? AND revision=?",
                (encoded, int(time.time()), user["id"], town_row["revision"]),
            )
            db.execute(
                "INSERT INTO market_purchases(buyer_id,request_key,listing_id,quantity,unit_price,created_at) "
                "VALUES(?,?,?,?,?,?)",
                (user["id"], request_key, listing_id, quantity, listing["unit_price"], int(time.time())),
            )
        balance = db.execute(
            "SELECT coins FROM wallets WHERE user_id=?", (user["id"],)
        ).fetchone()["coins"]
        return self.send_json(200, {
            "ok": True,
            "listingId": listing_id,
            "quantity": quantity,
            "unitPrice": listing["unit_price"],
            "coins": balance,
            "townRevision": town_row["revision"] + 1,
        })

    def social_state(self, db, user):
        uid = user["id"]
        friends = db.execute(
            "SELECT u.username, COALESCE(p.activity,'') activity, COALESCE(p.updated_at,0) updated_at "
            "FROM friendships f JOIN users u ON u.id=f.friend_id "
            "LEFT JOIN presence p ON p.user_id=u.id "
            "WHERE f.user_id=? ORDER BY u.username_key",
            (uid,),
        ).fetchall()
        requests = db.execute(
            "SELECT u.username FROM friend_requests r JOIN users u ON u.id=r.sender_id "
            "WHERE r.receiver_id=? ORDER BY r.created_at",
            (uid,),
        ).fetchall()
        outgoing = db.execute(
            "SELECT u.username FROM friend_requests r JOIN users u ON u.id=r.receiver_id "
            "WHERE r.sender_id=? ORDER BY r.created_at",
            (uid,),
        ).fetchall()
        wallet = db.execute("SELECT coins FROM wallets WHERE user_id=?", (uid,)).fetchone()
        now = int(time.time())
        return self.send_json(200, {
            "user": public_user(user),
            "coins": wallet["coins"],
            "friends": [{
                "username": r["username"],
                "online": now - r["updated_at"] <= 90,
                "activity": r["activity"] if now - r["updated_at"] <= 90 else "",
            } for r in friends],
            "incoming": [r["username"] for r in requests],
            "outgoing": [r["username"] for r in outgoing],
        })

    @staticmethod
    def username_field(data, key="username"):
        value = data.get(key)
        if not isinstance(value, str) or not USERNAME_RE.fullmatch(value):
            raise ValueError("Enter a valid online username.")
        return value.casefold()

    def friend_request(self, db, user):
        if not self.rate_limit("friend-request", 20, 3600):
            return self.send_json(429, {"error": "Too many friend requests. Try again later."})
        target_key = self.username_field(self.read_json())
        target = db.execute("SELECT id FROM users WHERE username_key=?", (target_key,)).fetchone()
        if not target:
            raise ValueError("No online account has that username.")
        if target["id"] == user["id"]:
            raise ValueError("You cannot add yourself.")
        if db.execute("SELECT 1 FROM friendships WHERE user_id=? AND friend_id=?", (user["id"], target["id"])).fetchone():
            return self.send_json(409, {"error": "You are already friends."})
        accepted = False
        with db:
            inbound = db.execute(
                "SELECT 1 FROM friend_requests WHERE sender_id=? AND receiver_id=?",
                (target["id"], user["id"]),
            ).fetchone()
            if inbound:
                now = int(time.time())
                db.execute(
                    "DELETE FROM friend_requests WHERE (sender_id=? AND receiver_id=?) OR (sender_id=? AND receiver_id=?)",
                    (user["id"], target["id"], target["id"], user["id"]),
                )
                db.execute(
                    "INSERT INTO friendships(user_id,friend_id,created_at) VALUES(?,?,?)",
                    (user["id"], target["id"], now),
                )
                db.execute(
                    "INSERT INTO friendships(user_id,friend_id,created_at) VALUES(?,?,?)",
                    (target["id"], user["id"], now),
                )
                accepted = True
            else:
                existing = db.execute(
                    "SELECT 1 FROM friend_requests WHERE sender_id=? AND receiver_id=?",
                    (user["id"], target["id"]),
                ).fetchone()
                if not existing:
                    db.execute(
                        "INSERT INTO friend_requests(sender_id,receiver_id,created_at) VALUES(?,?,?)",
                        (user["id"], target["id"], int(time.time())),
                    )
        db.commit()
        return self.send_json(200, {"ok": True, "accepted": True} if accepted else {"ok": True, "pending": True})

    def friend_respond(self, db, user):
        data = self.read_json()
        target_key = self.username_field(data)
        accept = data.get("accept")
        if not isinstance(accept, bool):
            raise ValueError("Choose whether to accept the request.")
        target = db.execute("SELECT id FROM users WHERE username_key=?", (target_key,)).fetchone()
        if not target or not db.execute(
            "SELECT 1 FROM friend_requests WHERE sender_id=? AND receiver_id=?",
            (target["id"], user["id"]),
        ).fetchone():
            raise ValueError("That friend request is no longer waiting.")
        with db:
            db.execute("DELETE FROM friend_requests WHERE sender_id=? AND receiver_id=?", (target["id"], user["id"]))
            if accept:
                now = int(time.time())
                db.execute("INSERT INTO friendships(user_id,friend_id,created_at) VALUES(?,?,?)", (user["id"], target["id"], now))
                db.execute("INSERT INTO friendships(user_id,friend_id,created_at) VALUES(?,?,?)", (target["id"], user["id"], now))
        db.commit()
        return self.send_json(200, {"ok": True})

    def friend_remove(self, db, user):
        target_key = self.username_field(self.read_json())
        target = db.execute("SELECT id FROM users WHERE username_key=?", (target_key,)).fetchone()
        if not target:
            raise ValueError("That friend was not found.")
        if not db.execute("SELECT 1 FROM friendships WHERE user_id=? AND friend_id=?", (user["id"], target["id"])).fetchone():
            raise ValueError("That user is not in your friends list.")
        with db:
            db.execute("DELETE FROM friendships WHERE (user_id=? AND friend_id=?) OR (user_id=? AND friend_id=?)",
                       (user["id"], target["id"], target["id"], user["id"]))
        db.commit()
        return self.send_json(200, {"ok": True})

    def message_send(self, db, user):
        if not self.rate_limit("message", 60, 60):
            return self.send_json(429, {"error": "You are sending messages too quickly."})
        data = self.read_json()
        target_key = self.username_field(data, "to")
        body = data.get("text")
        if not isinstance(body, str):
            raise ValueError("Message text is required.")
        body = body.strip()
        if not body or len(body) > 500:
            raise ValueError("Messages must be 1-500 characters.")
        client_key = data.get("clientKey")
        if not isinstance(client_key, str) or not REQUEST_KEY_RE.fullmatch(client_key):
            raise ValueError("Refresh the board and try sending the message again.")
        target = db.execute("SELECT id FROM users WHERE username_key=?", (target_key,)).fetchone()
        if not target or not db.execute(
            "SELECT 1 FROM friendships WHERE user_id=? AND friend_id=?",
            (user["id"], target["id"]),
        ).fetchone():
            raise ValueError("You can only message an accepted friend.")
        if not self.rate_limit("message-target-" + str(target["id"]), 20, 60):
            return self.send_json(429, {"error": "Too many messages to that friend. Try again shortly."})
        with db:
            prior = db.execute(
                "SELECT id,receiver_id,body FROM messages WHERE sender_id=? AND client_key=?",
                (user["id"], client_key),
            ).fetchone()
            if prior:
                if prior["receiver_id"] != target["id"] or prior["body"] != body:
                    return self.send_json(409, {"error": "That message key was already used."})
                return self.send_json(200, {"id": prior["id"]})
            cur = db.execute(
                "INSERT INTO messages(sender_id,receiver_id,body,client_key,created_at) VALUES(?,?,?,?,?)",
                (user["id"], target["id"], body, client_key, int(time.time())),
            )
        db.commit()
        return self.send_json(200, {"id": cur.lastrowid})

    def message_list(self, db, user, query):
        args = parse_qs(query)
        target_key = args.get("with", [""])[0]
        if not USERNAME_RE.fullmatch(target_key):
            raise ValueError("Choose a valid friend to open the chat.")
        try:
            after = max(0, int(args.get("after", ["0"])[0]))
        except ValueError:
            raise ValueError("Invalid message cursor.")
        target = db.execute("SELECT id,username FROM users WHERE username_key=?", (target_key.casefold(),)).fetchone()
        if not target or not db.execute(
            "SELECT 1 FROM friendships WHERE user_id=? AND friend_id=?",
            (user["id"], target["id"]),
        ).fetchone():
            raise ValueError("You can only open a chat with an accepted friend.")
        ordering = "DESC" if after == 0 else "ASC"
        rows = db.execute(
            "SELECT m.id,m.sender_id,s.username sender,m.body,m.created_at FROM messages m "
            "JOIN users s ON s.id=m.sender_id WHERE m.id>? AND "
            "((m.sender_id=? AND m.receiver_id=?) OR (m.sender_id=? AND m.receiver_id=?)) "
            f"ORDER BY m.id {ordering} LIMIT 100",
            (after, user["id"], target["id"], target["id"], user["id"]),
        ).fetchall()
        if after == 0:
            rows = list(reversed(rows))
        return self.send_json(200, {"messages": [{
            "id": r["id"], "from": r["sender"], "text": r["body"], "time": r["created_at"],
        } for r in rows]})

    def presence_update(self, db, user):
        if not self.rate_limit("presence", 6, 60):
            return self.send_json(429, {"error": "Presence updates are arriving too quickly."})
        data = self.read_json()
        activity = data.get("activity", "")
        if not isinstance(activity, str):
            raise ValueError("Activity must be text.")
        activity = re.sub(r"[\x00-\x1f\x7f]", "", activity).strip()[:80]
        db.execute(
            "INSERT INTO presence(user_id,activity,updated_at) VALUES(?,?,?) "
            "ON CONFLICT(user_id) DO UPDATE SET activity=excluded.activity,updated_at=excluded.updated_at",
            (user["id"], activity, int(time.time())),
        )
        db.commit()
        return self.send_json(200, {"ok": True})

    def coins_send(self, db, user):
        if not self.rate_limit("coins", 30, 3600):
            return self.send_json(429, {"error": "Too many coin transfers. Try again later."})
        data = self.read_json()
        target_key = self.username_field(data, "to")
        amount = data.get("amount")
        request_key = data.get("requestKey")
        if isinstance(amount, bool) or not isinstance(amount, int) or not 1 <= amount <= 10_000:
            raise ValueError("Choose a whole number from 1 to 10000 coins.")
        if not isinstance(request_key, str) or not REQUEST_KEY_RE.fullmatch(request_key):
            raise ValueError("Refresh the board and try the transfer again.")
        target = db.execute("SELECT id FROM users WHERE username_key=?", (target_key,)).fetchone()
        if not target or not db.execute(
            "SELECT 1 FROM friendships WHERE user_id=? AND friend_id=?",
            (user["id"], target["id"]),
        ).fetchone():
            raise ValueError("You can only send coins to an accepted friend.")
        if target["id"] == user["id"]:
            raise ValueError("You cannot send coins to yourself.")
        with db:
            prior = db.execute(
                "SELECT receiver_id,amount FROM coin_transfers WHERE sender_id=? AND request_key=?",
                (user["id"], request_key),
            ).fetchone()
            if prior:
                if prior["receiver_id"] != target["id"] or prior["amount"] != amount:
                    return self.send_json(409, {"error": "That coin transfer key was already used."})
                return self.send_json(200, {"ok": True, "coins": db.execute(
                    "SELECT coins FROM wallets WHERE user_id=?", (user["id"],)
                ).fetchone()["coins"]})
            debit = db.execute(
                "UPDATE wallets SET coins=coins-? WHERE user_id=? AND coins>=?",
                (amount, user["id"], amount),
            )
            if debit.rowcount != 1:
                return self.send_json(409, {"error": "You do not have enough online Ember coins."})
            db.execute("UPDATE wallets SET coins=coins+? WHERE user_id=?", (amount, target["id"]))
            db.execute(
                "INSERT INTO coin_transfers(sender_id,receiver_id,request_key,amount,created_at) VALUES(?,?,?,?,?)",
                (user["id"], target["id"], request_key, amount, int(time.time())),
            )
            db.execute(
                "INSERT INTO messages(sender_id,receiver_id,body,created_at) VALUES(?,?,?,?)",
                (user["id"], target["id"], f"Sent {amount} Ember coin{'s' if amount != 1 else ''}.", int(time.time())),
            )
        db.commit()
        balance = db.execute("SELECT coins FROM wallets WHERE user_id=?", (user["id"],)).fetchone()["coins"]
        return self.send_json(200, {"ok": True, "coins": balance})

    def do_GET(self):
        if self.route() is False:
            super().do_GET()

    def do_POST(self):
        if self.route() is False:
            self.send_json(404, {"error": "That page was not found."})

    def do_OPTIONS(self):
        if not urlsplit(self.path).path.startswith("/api/"):
            self.send_json(404, {"error": "That page was not found."})
            return
        origin = self.headers.get("Origin", "")
        allowed = {
            entry.strip().rstrip("/")
            for entry in os.environ.get("EMBERWAKE_ALLOWED_ORIGINS", "").split(",")
            if entry.strip()
        }
        if not origin or origin.rstrip("/") not in allowed:
            self.send_json(403, {"error": "This website is not allowed to use the account service."})
            return
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", origin)
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Authorization, Content-Type")
        self.send_header("Access-Control-Max-Age", "600")
        self.send_header("Vary", "Origin")
        self.send_header("Content-Length", "0")
        self.end_headers()


def main():
    init_db(DB_PATH)
    handler = partial(SocialHandler, directory=str(STATIC_ROOT))
    server = ThreadingHTTPServer((HOST, PORT), handler)
    server.social_db = DB_PATH
    print(f"Emberwake social service listening at http://{HOST}:{PORT}")
    if HOST not in ("127.0.0.1", "localhost", "::1"):
        print("Public deployments must terminate HTTPS at a trusted reverse proxy.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
