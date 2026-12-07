# Emberwake: the source

Everything needed to change the game. Building it needs only Python 3.

## Building

From this folder:

```
python3 build.py           # the game, the guide and the Mac app
python3 build.py --game    # only the game (quickest while working on it)
python3 build.py --no-app  # the game and the guide
```

It writes three things next to this folder: **Emberwake.html** (the game), **Emberwake Guide.html** and **Emberwake.app**.

## Accounts, private towns, and the shared market

Online accounts, password recovery, saved private towns, invitation sessions, and the shared market need the included Python service; a static-only deployment cannot provide cross-device accounts or persistence. The game no longer presents the old friends/chat/social board.

From this folder, run:

```
python3 social_server.py
```

Then open `http://127.0.0.1:8765/Emberwake.html`. The default service binds to localhost and stores its SQLite database at `~/.emberwake-social/social.sqlite3` (override with `EMBERWAKE_SOCIAL_DB`). Account passwords are stored as salted hashes. Remembered sign-in tokens are revocable and expire after 30 days. New accounts receive 100 online Ember coins by default; set `EMBERWAKE_STARTER_COINS` before starting the service to change that. These coins do not use or change arena balances.

For internet use, deploy the game and service on the same origin behind HTTPS, and keep the database on persistent storage. Do not expose the development server directly to the public internet. The service uses standard-library Python only; `EMBERWAKE_SOCIAL_HOST` and `EMBERWAKE_SOCIAL_PORT` configure its bind address and port. Password recovery email requires `EMBERWAKE_SMTP_HOST`, `EMBERWAKE_SMTP_FROM`, and `EMBERWAKE_PUBLIC_URL`; SMTP port, username, and password are configured with `EMBERWAKE_SMTP_PORT`, `EMBERWAKE_SMTP_USER`, and `EMBERWAKE_SMTP_PASSWORD`.

The game connects its account flow and Hearth to authenticated town storage (`GET /api/town`, `POST /api/town/save`), invitation sessions (`POST /api/town/host`, `/api/town/join`, `POST /api/town/permission`, `GET /api/town/session`, and close/leave routes), player presence (`POST /api/town/player`), and the shared market (`GET /api/market`, `POST /api/market/list`, `/api/market/buy`). Every visitor starts pending and receives no town snapshot until the host assigns a role: **Spectator** can wander as a ghost but cannot act; **Adventure** can fight animals and gather resources but cannot change town structures or settings; **Partner** has full permissions. Spectator saves are rejected. Adventure saves can update exploration and resource-node progress and add stored resources, while the service preserves the rest of the town. Town saves use revision checks; host sessions expire after 60 seconds without a heartbeat. Market purchases atomically update shared stock, town resources, and online Ember-coin wallets, and accept an idempotency key. Town snapshots are polled and revision-checked, and visiting avatars and positions are shared; this is not authoritative real-time simulation of combat or every gameplay action. A conflicting simultaneous save is rejected rather than silently overwriting newer town data.

`build.py` refuses to build if two files define the same name, because in one big script the second would silently replace the first. If Node.js is installed, it also checks the code for syntax errors.

## What the page opens on

The page opens on the regular local-account screen, without an online sign-in overlay. After choosing a local profile, the title screen offers **ENTER THE HEARTH**, **JOIN A WORLD**, and **HOST A WORLD**; the old side-view world and P2P join routes are no longer exposed as playable choices. Shared-world actions create a password-free guest profile automatically. A host opens **PRIVATE WORLD**, then presses **P** in the Hearth to share an invitation code and assign visitor roles. A visitor enters that code and waits for the host to assign **Spectator**, **Adventure**, or **Partner** access before the town loads. Guest profiles are saved on that browser; clearing its site data loses access to that profile and its private town.

GitHub Pages is static and does not host the required API. The world-code flow therefore needs the Python service above deployed on the same HTTPS origin before it can work across devices; without it, the game reports the API error instead of silently treating the request as successful.

The three rival wardens are made afresh for each town from its seed (names, halls, tempers) and played by the game: they grow, quarrel, send riders and raid. The Hearth still saves in the browser; it does not yet use the service's town APIs for cross-device persistence or multiplayer.

## What's where

| Folder | What is in it |
| --- | --- |
| `game/` | the game's code, in the order it loads (folders and files are numbered) |
| `guide/` | the guide's chapters (Markdown) and its pictures |
| `mac/` | the Mac app's parts: the launcher, the window script, `Info.plist`, the icon |
| `tests/` | automated checks (see `tests/README.md`) |
| `tools/` | helpers for looking after the project (`guide_pictures.py` retakes the guide's pictures from the game, `hearth_pictures.py` the Hearth chapter's) |

## The game's code

The game is plain JavaScript in one page, with no libraries and no image files: every sprite is drawn by code. `build.py` joins every file in `game/` into one script, folders in number order and files in number order inside each. All files share one scope, so anything one file defines, every other file can use.

| Folder | What it does |
| --- | --- |
| `00-balance` | `1-balance.js` is **`BALANCE_CONFIG`**: the numbers the game is tuned by, kept in one place and loaded before everything else (plain numbers only; nothing in it calls anything). So far: the land the fire claims at each level and tier, the squares each building takes, felling, border braziers and wayfires, the paths feet wear, and finding the way about the town. Each part of the game brings its numbers here as it is reworked |
| `01-core` | constants, math, noise, input, sound, the pixel font |
| `02-art` | sprites and textures (all drawn by code), and the kinds of tiles; `4-wilds.js` is the tree crowns (the oaks of the Mosswood, the willows of the Willowmere); `5-wild-plants.js` is the wild plants of land 6 (potato, onion, frostmint, emberleaf, nettle, nightshade, cactus) |
| `03-world` | world generation, structures, the endless land, the other worlds, places to find, the surface's wonders and gates, and the four worlds past the floors; `8-traits-and-moods.js` (the three traits a seed gives a world, and the moods of its lands), `9-the-year.js` (seasons and weather), `10-curios.js` (small things on the road), `11-weather-ways.js` (what the weather does to whoever is out in it: slow going, slick ground, breath, how far creatures see, shelter), `12-weather-you-feel.js` (hail that hurts, rain on the screen, the cold of the snow) and `13-varied-lands.js` (what land 6 does: warmth in stretches, green turf, each land's fourth face, the story's places laid out by the seed, sky islands) |
| `04-items` | items and recipes, weapons (and the kinds taken out: `WTYPE_GONE`, `liveId`), the later tiers, the benches (and which bench makes what), trinkets and meals, the brews (in `5-trinkets-and-meals.js`), and `7-plants-and-food.js`: the wild plants' food, the new dishes and bad food |
| `05-physics` | game state, physics bodies, particles, drops, projectiles; mining and building (and eating, which takes a moment, and picking the ferns, tufts and mushrooms drawn in front of the ground: `fgPick`, `fgLoose`); craters; armour; furniture and what it does |
| `06-combat` | movesets and hits, links (chains and sidearms), weapon styles, learned forms, follow-ups, counters and arts, the new worlds' weapon effects, and `6-tempo.js`: the beat (the glint, rushed blows, tempo, clean hits, clashes, guards, sunder, the answer, warded foes); `7-fire.js` is fire that burns where a flask breaks, and its flames |
| `07-fighters` | the player and the other fighters (echoes, duelists), and the run a fighter keeps through a blow or a dodge; `2-nav.js` is the pathfinder the echoes, duelists and rivals walk by |
| `08-creatures` | creatures and spawning, the guardians, world events, the offerings that wake the guardians; `7-weather-creatures.js` is the six creatures that only the weather brings out; `8-wild-game.js` is wild pigs, the venomous ash adder, and sickness (the sway of the screen) |
| `09-story` | people, leads (the lead box at the top right: `nextLead`), lore and echo stones (the journal is gone; its pages are still kept with a world) |
| `10-interface` | menus (the accounts board among them), the HUD, the pack, crafting stations, the map, the recipe book and trinket slots; `8-settings.js` is the SETTINGS page and every switch (`settingRows`, shared with the pause menu) |
| `11-arena-and-royale` | the ten-mode FFA Arcade (`8-ffa.js`) and its private game-code play, the Ashfall Trials (island, ashfall, loot, echoes, online play, screens; `5-the-trials.js` holds teams, hunger, favor, nights, drops, the feast and rekindling; `6-perks-amps-relics.js` the Trials' own kit; `7-parties.js` parties and the board of open matches); and the Wilds, the third arena, in `19-wilds-art.js` to `25-wilds-games.js` (its names start with `w` or `W` so they do not clash with the Trials') |
| `12-playing-together` | co-op (sharing a world), game codes, the relay |
| `13-saving` | accounts (a name and a password kept in this browser, each with its own worlds) and worlds: create, list, load, save |
| `14-main` | the sky, drawing, the game loop (a frame that goes wrong is caught and the game carries on), input, start-up; `2-atmosphere.js` is the look of the air (glow, grading, mist, each world's stars, the ember wake, timed trails); `3-touch.js` is the touch controls of a phone or tablet (their buttons are in the page in `build.py`) |
| `15-social` | account registration/sign-in, private-town and invitation menus, and the shared market (the folder name is retained for build ordering) |
| `16-hearth` | **the Hearth, the game the page now opens on**: a town in a country, all of it seen from above, that you build up from a cold ring of stones. The town: `1-hearth.js` (the fire, the store, lots, building, the day's work, saving), `2-art.js` every building's picture, `3-overhead.js` the town's own ground and the plan of its lots, `4-street.js` the pictures the town is made of as they stand on the ground, `5-folk.js` its people. The country: `10-country.js` (five regions across and three deep, made from the seed: the land, the places in it, what blocks the way, finding a path), `11-wild-art.js` its pictures, `17-sites.js` the places of the country and what lives in them (dens, barrows, ruins, camps, mines, springs, the other wardens' halls). Everyone who walks it: `12-units.js` (a unit, how it moves, how blows land, morale), `13-figures.js` how each is drawn, `14-view.js` the world on the screen (the camera, the ground, what stands on it, light and dark), `15-warden.js` you on foot (keys, mouse, what you can use, your pack and arms), `16-squads.js` squads, formations, how a squad thinks at each drill (a rabble's charge to a war-wise squad's shield wall, volleys and set pikes) and the war-band brain, `6-army.js` your soldiers (their six arms, ranks and the arts each rank teaches, the medic, each squad's drill, the armoury and the army's pages of the ledger), their orders, the wheel and the command view, and the emberkin, `19-beasts.js` beasts tamed and trained. The others: `7-raids.js` the rival wardens, their raids, riders and truces, gates, towers and fire, `18-wartable.js` the war table and parties sent out without you. What the town makes: `21-economy.js` (the chains from raw things to steel, the workshops, the council and what it learns, the deeds, tools, and the ledger's pages of the stores, the council and the deeds), `22-works-art.js` the works' pictures. The realm beyond the hills: `23-realm.js` (twenty-two other hearths, every one of them played by the game for this town alone: their talk, the roll and its seasons, the four houses and their wars, the market and the auction block, envoys, wares and raids, and the days that pass while the page is shut), `24-realm-ui.js` its book. The village: `25-village.js` (the paving and paths, the lamps, benches, stalls, fences and the rest of what stands about, and the people who are nobody's workers: children, the lamplighter, the watch, stallkeepers and carters; none of it saved), `26-high-art.js` the pictures of every building's upper levels. `27-feel.js` is how the town answers you: the view leading the way you go, chips, dust and embers, the moment's stop of a heavy blow, numbers that rise and keep apart, the stores lit as they change, the life bar's wound, the breath bar's no and the red edge of a bad wound (none of it saved). Witchcraft and the wild (`WITCHCRAFT.md` says how it is built): `28-witch.js` essence, the twelve spells, marks on the ground and what they leave on a body, and the hook every blow passes through; `29-runes.js` reagents, runes, the cauldron and the masterworks; `30-bestiary.js` the country's stranger things, its three great ones and binding a familiar; `31-wild-places.js` the old places and their lore; `32-fog.js` the fog of war; `33-witch-air.js` mist, fireflies, wisps, ash and the lanterns carried after dark; `34-grimoire.js` the grimoire's pages, the spell strip and a great foe's bar. The keep and the newer buildings: `36-buildings.js` (the keep, and what the windmill, the market, the archery range, the apothecary, the witch's tower, the runic shrine and the stables change in the town's rules), `37-keep-art.js`, `38-craft-art.js` and `39-trade-art.js` their pictures, `40-walls.js` the ring of walls and its gates as they stand (palisade, stone wall, gatehouse; the towers at its corners and the torches along it). `47-freeform.js` is building where you like: the land the fire claims (and the rings of the border braziers), the grid and the squares each kind takes, why a building will not go somewhere, the trees felled under it and **CLEAR TREES**, the border brazier and the wayfire, finding a way round the buildings, and the paths that feet wear into the ground (its numbers are in `BALANCE_CONFIG`). `20-ui.js` is the kit every box, button and bar of the town is drawn with (iron, bronze, oak, parchment and wax), `8-panels.js` is what is written over it all, `35-ledger.js` the ledger (one window of six tabs: build, the town, the army, forge and magic, upgrades, quests), the dock along the foot of the screen that opens it, laying a building out, the prices marked on the top bar and the chronicle, and `99-boot.js` the start (keep it last in the folder) |

**Old worlds must not change.** The land is worked out from the seed, so any change to how it is made would move every hill in every saved world. Each world remembers which version of the land it was made with (`WORLD.land`); new rules apply only from the next version up (traits, moods and curios are land 4; the Mosswood and the Willowmere are land 5; the wild plants, green turf, warmth in stretches, each land's fourth face, the story's places laid out by the seed and the new sky islands are land 6: `LAND6()`). `LAND_NEW` in `03-world/3-endless.js` is the version a world made today gets: it is 6 now. To change how land is made, raise `LAND_NEW` and make the new rule apply only from that number up. `tests/world/world_character.py` checks that older lands still come out tile for tile, `tests/world/fork_worlds.py` checks the other branch's worlds against numbers taken from its own build, and `tests/world/new_lands.py` checks the two new lands.

A new file goes after anything it uses while loading (for example, a `const` built from another file's values). Code inside functions can use anything, wherever it lives.

## Publishing on claude.ai

The game also runs as a claude.ai artifact page: publish `Emberwake.html` as its `index.html`. There the page can't reach the account service, so account-based private towns and the shared market require a separately hosted service; arena online play and game codes go through the page's own live room instead.
