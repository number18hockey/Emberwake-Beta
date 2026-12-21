# Tests

Automated checks used while building the game. Each one opens the game in a hidden Chrome window (or several), plays it from code, and prints what it sees. Many also save pictures to `screenshots/`.

## Setting up (once)

```
pip install playwright pillow
python3 -m playwright install chromium
```

Build the game first: `python3 build.py` in `Source`.

## Running

```
python3 tests/run.py                      # everything (about half an hour)
python3 tests/run.py together             # one group
python3 tests/run.py together/relay.py    # one test
python3 tests/social_api.py                # online social service API
python3 tests/together/relay.py           # or run a test by itself
```

The runner flags a test that crashes or whose game page reports an error; read each test's lines to judge the rest.

`helpers/harness.py` drives one window for the single-player tests, `helpers/hearth.py` drives the town for the tests in `hearth`, and `helpers/where.py` finds the game and the screenshots folder from wherever the project is. The old side-view test groups are archived and are not run; the current game opens directly on the Hearth.

## The tests

### hearth

The Hearth: the town the page opens on (`game/16-hearth`). These open the page as a new visitor does.

- `opening.py` The first minutes: the page opens on a cold hearth seen from above with nothing owned; the country is there (fifteen regions, its places, three other wardens); the warden walks out with the keys, cuts wood (E held), strikes the spark, a tent and a stockpile go up, someone comes, and the town, the country and the wardens are the same after a reload.

The shared-world API and role permissions are covered by `python3 -m unittest social_api` from this directory.
- `town.py` A town grows: what can be built where and why not, a plot's card under the mouse, the fire's reach, yards and the people who work them, a morning's yield, a kennel raised a level, taking a building down, the ledger (L), night, and the town written down and read back.
- `army.py` Soldiers: squads at their posts, following, the order wheel (held Q, with real keys), the command view (TAB) and a squad sent by a click on the ground, formations, a fight at the den near home won with the kills counted, an axe trained, a soldier dismissed.
- `raids.py` The others: three wardens with names, halls and tempers (different for another visitor), a raid that comes up the road, is fought and ends, the telling of it and the word on the road, a rider with terms, a peace and the breaking of it, a peace that calls home a raid already at the gate, a raid that would never end being ended, their growing and quarrels, a hall taken and its morning carts, and the country won.
- `drill.py` Soldiers, deeper: a new town's squads a rabble, a rabble's bow shooting the nearest and a drilled one's the archer behind the shield, a squad drilling at the barracks (paid for, taking time, told when learned) and the barracks each drill wants, shields up under arrows and a war-wise squad's shield wall (an arrow does a third of its harm behind it), the armoury's iron arms (a forge first, every soldier a sixth harder, carrying iron) and plate (drawn as plate, lighter on the bows), the medic (a healer first; binds the worst hurt, gets a fallen friend up), the arts of rank and the marks over their heads, the army's page opened from the barracks card, the warden's steel gear made of steel, and all of it written down and read back (and a town from before drills counted as drilled, its soldiers keeping what its forge gave them).
- `realm.py` The realm: closed until a campfire (R does nothing, no silver along the top), then open with twenty-two hearths, each name its own, saying that the game plays them; the talk (a greeting called out, said as yours, answered; a call to sell bringing an offer); the market (a warden's goods bought and coming by cart, selling into a call, offers of your own and their limit, an offer taken, fair and greedy prices); the auction block (a bid paid, outbid and refunded, won); the houses (swearing wants a great fire, the Compact's prices, the chest and the banner-bearer's gift, leaving, the Crown's nerve, the Moot's drill); an envoy and a hearth's wares; a raid sent from a hearth's page, weighed at the gate, home with silver, and the robbed warden paying a band to ride against you; a day and a season of the realm; the book opened with R and each of its pages from its tab, the silver along the top, the REALM button and the talk at the foot; nine hours away; the realm written down and read back, and a town from before the realm given one; and on a phone, the book opened and its pages turned with a finger.
- `village.py` The living village: what stands at each fire (lamps, benches and the cookfire, stalls, the fountain gilded at the last fire, signposts, trees, fences turning to stone, the notice board only while the realm is open); the paving at each fire (none at a campfire, the square and the market at a great fire, the street from a beacon, the far ends later), a path to a yard and a step at a door; the lamplighter's round at dusk, the lamps out by ones in the morning, all lit at once for a town first seen at night, none while the fire burns low; the watch, out at night with a tower and home by day; children (as many as the homes want, each named once) at play, home in a raid and at dusk; the stalls open in the morning and shut in the afternoon; carts from the realm's roads unloading at the store; the idle dancing for a raised fire, cheering a building, by the fire in the evening, talking in pairs and shopping; what E does beside each; and every level of every building with a picture of its own that fits its plot.
- `village_life.py` The village's own life: the eight trades named for the town's work, each in a coat and a hat of its own, and a turn of mind for each (the same for a name, said in the tip); the posts kept by those the yards can spare, in their order, the last going without first, and what each gives (wanderers sooner, the council quicker, a tower's reach, training at the pens, the morning salve), each at it by day or through the night as the post goes; a bed each, comfort and mood and how much harder they work for it (never past the most); supper together and lanterns after dark; the beasts before the fields and the stables, a dog for every two homes, its bark and a pat; who comes up the road (a peddler's bargains, refugees taken in or given bread, a Hearth Festival, and never the hooded stranger, with no spells to sell, each once; gone when the fighting starts; one on their own once it is time); the decorations paid for and put down shoulder to shoulder, a fence run joined, the homes about them the happier; paving laid and lifted (not on trees, past the land or under a building) and from BUILD with a press and a drag; and all of it kept with the town, a visitor still in the street.
- `construct.py` Building in stages: more of a new building drawn at each stage (piles, footings, a frame with the walls rising), its settling when done; R turning what is in hand (mirrored, and back), a fence run turned narrow and deep with its block to match; a finished building moved for the movers' fee, not onto where it stands, leaving rubble; half of what it cost back when taken down, three quarters (and moving free) with the old masters' plans; and a turned fence kept with the town.
- `explore.py` The far country's rare things: their nodes in the regions of their kinds, after every node there was before; gathered into the satchel; dire pelts, a ruin's grimoire and blueprint, a stronghold's blacksteel and ember-hearts; THE TOWN, FINDS and its MAKE buttons; four rare works each doing what it says, and only once; the pack mule with the stables, carrying more at heel and sent home with the load to the store; an outpost raised by a lit waystone, standing in the way, and its morning cart with that country's goods; and all of it kept with the town.
- `modes.py` The ways to play: PLAY on the forge, a Realm Builder's town beginning with its wood and stone (and the next town the hearth as it was); the Realm Builder never raided, faster and thriftier, with no blood moon; the Nomad Coven's wagon with no stables, carrying more, a load more gathered, and its camp (not in the town; woken at, kept clear of the wild, mended by); the Last Hearth over when cold a day, asking for the ember; and all of it kept with the town.
- `endgame.py` The long game: a blood moon rising on its day with the dark down both roads and a bigger raid, and setting at dawn with its reward; a shadow rift opened far out with a mutator and its ring of stones in the way, woken, its waves one after another, sealed for ember and blacksteel, the next deeper; walking away putting it back to sleep; the ember's worth as the config reckons it, and when it may be rekindled; heirlooms bought with banked embers, refused without; a New Realm+ making the dark stronger; THE TOWN, LEGACY with its buttons; and a rekindled world carrying the embers, the heirlooms and the way of play, the old one marked as passed on.
- `calm.py` The game kept plain: no odds or instructions over foes, and the day not to be hurried; the buttons by the map (the map put away and brought back, SETTINGS, the MANUAL); each setting (field of view, point of view, quest popups off by default); the weather (lightning seen on the ground before it lands and hurting after, a tornado forming far off and growing before it moves); deer, hares and foxes slower and softer, and a polar bear in the cold north; tall grass laid flat and standing again; a berry bush emptying; ore that wants a pickaxe; lakes, swimming and drowning; the screen at a death (WAKE UP in a normal world); and from the home page, CONTROLS, a new world's HARDCORE or NORMAL, and a hardcore world gone at its warden's death.
- `growl.py` Beasts and the dead that sound like voices: the growl, the snarl, the roar, the howl, the moan, the groan and the wail each played into a quiet room, none struck (each swells in), none a clean note (each spread across the pitches like breath, far more than the two buzzing notes it took the place of; a howl one long cry with no gap in it), and a body's fall a thud with no note in it, where the dying sweep was; a calm pack walked up to, growling as you come near and snarling as it wakes, with no howl; and the dead at a sealed crypt, moaning as they come for you, with no roar.
- `strike.py` Fights that sound like fights, each sound played into a quiet room as the game asks for it: a blow that lands, a heavy one swung, a dull one, an axe in wood, a fire pot bursting and ice breaking, each with no note in it (nothing plays one, and no peak stands out as the old sliding notes did); steel on steel and a hammer on an anvil ringing as steel does, at pitches no one note has, with nothing buzzing (the old clang was one note); our horn and the dead's blown, swelling in and holding, never struck; a dog barking twice, breathy; the war drum two beats with no note; and one of yours going down, a body's fall with no tune.
- `feel.py` How the town answers you: the view on the warden (and, set to look ahead, running ahead of the way you go and easing back); a blow clicked early coming as soon as it can, a roll pressed in a long wind-up coming the moment the blow lands, a roll with no breath refused and the breath bar saying so; embers off a burning hearth and none off a cold one; a store along the top lit for 25 wood and not for the one the fire eats; the life bar's wound held and drained; three numbers off one place kept apart; chips at every stroke of the axe; a full pack lit; a building finished in dust; two plain blows with no stop, the heavy third and the last with one (and big numbers), a puff where someone falls, and no stops in the calm setting; one shout from three squads; and the screen's edge reddening when badly hurt.
- `wartable.py` The war table (M): what is known of the country, the day stopped, an errand chosen by a click, a squad and the pack sent, parties kept through a reload, their coming home and the telling of it, the odds and who is worth most at what, a recall, and a mine taken by a squad (it sends ore).
- `economy.py` The town's makings: a saw pit turning two loads of wood into one of planks and standing idle when the fire's wood is all that is left, a bloomery smelting ore, steel that waits for an armoury and the council, the council learning a thing (paid for, one at a time, deeper things wanting a bigger town) and the work going faster for it, deeds told once with their renown and goods, iron tools made from the forge's ARMS face and crystal that wants steel ones, the council hall's card leading to the council's page, the short card for ground beyond the light with its way to the hearth, the stores along the top bar, the town book (T) and a thing learned with a click from its council page, and all of it written down and read back.
- `beasts.py` Companions: a young one in a den you cleared, brought home for meat to a kennel (E held), at heel, in the pack and in its pen, training, the four kinds and what each lends you, a fight of the pack's own, a beast cut down, the hawk's sight, a hawk at a spring, and all of it kept.
- `ground.py` Getting about: a walker sent straight through a trunk, a stone or the rim of a pool goes round it, and a war band falling back past a spring gets home. A place nobody can get to (four walls and no door) is not asked the way to on every tick; with your back to your own wall, nobody's place behind you is on the far side of it; and a band sent further through the woods than one asking finds the way goes on from where the first part ended, and gets there.
- `witchcraft.py` No witchcraft: a cold hearth and a lit one teach no spell, and none can be learned; no spell strip, and Z casts nothing; FORGE & MAGIC (F) without spells or brews; the witch's tower and the runic shrine not offered to build; spells kept in an older town let go when it is opened.
- `wild.py` The old places: every kind of them in the country, the lairs in the far ring, none in the town, on a road, in the water or on top of another place; the fog over all but the home vale, drawn back further with the night-eye draught and further still with a hawk at heel, and a region the scouts mapped seen whole; each place found as you come near and what it gives (the stones asleep by day and woken after dark, an obelisk's rune, the hut's grimoire with nothing to brew at its cauldron, the crypt, clearing and reliquary kept until their keepers are beaten and never kept again, a watchtower's beacon, a burned camp, the crossroads' dish asking nothing, a cache, and the three great ones killed for their hoard), and no spell learned anywhere; what was still owed by a place done when the world was shut, given when it opens; the found places on the corner map and their pages of lore; the places and the fog to the square kept through a save, and a town from before the fog; and after dark, the mist on the marsh, the ash and the fireflies.
- `ledger.py` The ledger: each tab's key opens it and shuts it again, and another tab's key turns to it; M from the ledger to the war table; no dock along the foot, and the task at hand (a press away from QUESTS) only with quest popups on; the price under the pointer marked on the top bar; a building laid out by a press on a lit plot (not on ground it cannot go on), put away with Esc, and dragged out of the ledger; the news keeping three lines and the chronicle all of them; from above, a box round a squad chooses it and a press on the ground sends it.
- `touch.py` The Hearth on a phone, on its side and upright: the stick and the buttons with their Hearth names, the pot pill only with a pot to throw, the squads' rows clear of the controls, walking with the stick, a tap on a squad's row for its orders, WAR TABLE and CLOSE, COMMAND and ON FOOT; and upright, everything on the screen and the war table stacked under its board.
- `medieval.py` The keep and the newer buildings: the keep only on its own ground behind the fire and nothing else there (beds and room in the stores; a bowman on a stone keep's roof that shoots; its card), the windmill (fields give more, the town eats less), the market selling wood for stone, the archery range (archers harder and further, and the towers' bowmen reaching a raider beyond their old reach), the apothecary (a salve more, half the food, each mending more, one made each morning and only one), the witch's tower and the shrine locked (there is no witchcraft to know), the stables' quicker roads, the gatehouse at a high beacon and its bowman, the bridges' posts and lanterns, the keep and the gatehouse kept and read back (and a keep anywhere else not believed), a picture for every level, and the scroll, the seals, the oak and the parchment drawn
- `castles.py` The strongholds out in the country, on one country with one of each: an outlaws' stockade and fort and a warden's castle and fortress, each harder than the one before and placed by how far out it stands; a track from its gate to the road; its garrison at their posts, its gate guard and its bows; the horn at an axe on the gate and the barracks turning out; a gate broken through; a tower stormed from its foot; who of theirs is dead staying dead; the spoils broken open from inside; a fallen camp taken under the banner, with its cart home each morning; and the war table's view of them.
- `townlife.py` The town keeping itself: its people at work where they can be seen and the loads carried home; the chores (a hacked gate mended, a fire put out); the bell on the green, the shelter in the keep and the all clear; the watch on the towers, the keep, the gatehouse and the walls; the squads walking their beat and going out to meet what comes up their road; and no words over anyone pointed at.
- `tiers.py` The town's tiers and the upgrade trees: a cold hearth no town and a spark a camp; a hamlet, a village, a walled town and a citadel each wanting what it says, one step at a time, proclaimed and paid once, with its gift (wanderers, the stores, the council's pace, room under arms, fewer raids, renown and the town's bows); the seal on the top bar and the standard by the hearth; strongholds taken as trophies with their renown, and the tiers that want them; an old town coming up to its tier in silence; the three trees under UPGRADES (their parts, the columns each tier opens, what must come first, either of two, the choice of a pair, the council's pace by its hall, a card's click); what each new thing does where it is done; and all of it written down and read back.
- `title.py` The first hour (brief 4, phase 2): the title (the flame icon, the kept town's CONTINUE: DAY n with its name and tier, a new visitor's NEW TOWN, the four lines that say what the game is, the fire by the road behind it, on a phone too), CONTINUE opening the town, and every tab of the dock reached by a click, each opening its own page.
- `first_hour.py` A fresh player following only what the screen says: the first wood within ten seconds with no press of E on nothing, the spark, BUILD in the dock at that moment, the tent, stockpile, woodcutters and field each from its row by a click and put down by a click, each done only when it stands (a hand lent at the blueprint), the campfire from the hearth's card with what was gathered; never more than two layers of words; the hints at their moments (salve, a second field), none more than twice; and the yard's DRAFT and TRAIN.
- `placement.py` Room to build (2.7): a tent, stockpile and woodcutters' camp on the first fire's land with ten field places left; the least room of each early kind at each early stage (or why on its row); a kennel at the great fire without a tree felled; on two seeds every building of the chain through day 3 has five places when its turn comes; on five seeds at every fire level each kind has three places or BUILD says why; a goal with no room turns into raising the fire.
- `night.py` The first night: the wolves at the edge of the light on the first dark and the banner at once, the light held at dawn with the word, and the rest at the hearth (many ticks a frame, the clock turning, ended at dawn, by a step or by a foe at the light).
- `walking.py` Walking in town never snags (2.14): the warden walked into every solid thing in the town from eight directions keeps six tenths of walking speed and never stops dead.
- `waystone_first.py` The first waystone (2.11): the nearest stone stands clear of every den, barrow and camp, costs wood alone, is walked to along the country's own way from the hearth without a fight and lit on day 1; its prompt is grey with its reason short of wood or with foes near.
- `waking.py` Never trapped (brief 4, phase 1): the calendar turning at dawn and no clock jump on a fall; waking by the fire, at a lit waystone or on quiet ground, never among the enemy, with grace; the keep's door shut to raiders and the choices from inside (pay, wait, go out); the weary day after a fall; the second-fall card that waits; a raid that gives up; RETURN TO THE HEARTH from the alert, the strip and the pause menu.
- `orders.py` Orders that end: a fighting order over when its fight is (quiet, far, the target dead, broken), back to FOLLOW near you and to the posts far off; a HOLD at the gate kept; a healed soldier waiting in the town; the leash card for every following squad (and ALWAYS WITH ME remembered); the far squad's strip words; a struck warden defended; the FORMATION slice safe to save; a tap of Q no order.
- `odds.py` The odds: a fighter's worth from blow and toughness; the war table's word with the chance in a hundred, for the chosen and for the whole army, and what taking a place gives; a rival's numbers (how many they come with); the tag over a hostile band; a stronghold's approach line; the raid banner's line; the scouting count that counts the tents; the hall invitation only when the odds are fair.
- `fallen.py` The fallen: a soldier's death card (deeds, days, where), the blow to the squad's and the town's heart, the markers in the burial ground, the roll; the red line under the raid banner; companions and the abed in the summary; a newcomer never taking a recent dead name; a promotion in a raid told after the report; the record kept through a save.
- `director.py` The raid director: the gap and the stretched gap, rotation, no raid on a beaten army, a sack's rest and bounded fading gain, a crushing win cowing the rival, five beatings weakening them, the rest in days by trait, the breather, staggered truces that never end in a raid, a downed lord sitting out, one raid a night, the quiet moon eve, the first raid announced; a day and a half left to itself; the memory saved.
- `terms.py` Terms: BURN by stealth (two scouts fair where TAKE is folly); the TERMS button on the war table (by its key) and its card (SUE FOR PEACE, ASK FOR TERMS with the odds, the game waiting), the rider's answer within the day, the cruel rival's counter-offer, the envoy queue delivering an earned peace once a raid is over, the sack's rest on the HUD, the House's help after a second sack.

### playing

Story, screens, controls, the pack and crafting.

- `benches_and_trinkets.py` The benches (each opens and lists its own work), trinkets made, worn and felt, a meal's boon, storage of three sizes kept through a save, planters, the bed, the ballista and traps, and the guardians' offerings.
- `brews_and_eating.py` Food takes a moment to eat and a blow interrupts it; the Quickstep and Emberheart brews start and fade; the Doublesoul Draught's mirror comes, fights and goes home; the Brewer's Stand and the Moon Cauldron keep their own tile numbers through a save; the new recipes come after all the old ones.
- `building_blocks.py` Every inventory block and wall can be placed with valid support in both survival and free-build modes.
- `controls_and_settings.py` Simple controls (fists, chains), difficulty, FPS mode, ATTACK NAMES, digging by hand, knapping, and the menu settings.
- `crafting.py` Crafting with the real mouse: a hand recipe, armour made directly at the workbench, a plank at the workbench (one click, no mini-game).
- `inventory.py` Moving things in and out of the pack with the real mouse: drag between slots, drag out to drop.
- `screens.py` Screens: echo stones, the lead box at the top right (it took the journal's place) and other panels.
- `story.py` The story: discovery scenes, the people of Hearthhold, and leads.
- `new_ways.py` The SETTINGS page, doors that hold and open from a few paces on either side, sleep only at night (healing up to 40, more the more you are hurt), weight against knockback, the thrown trident, weapons that really bleed and poison, the weapon kinds taken out, plants that come loose when dug under, the ferns, tufts and mushrooms drawn in front of the ground (picked with a swing for what they are, loose when their ground is dug or blown out, hidden under a block, and kept through a save), the land's animals (room of their own beside its foes, more pigs and hens than hares in the green lands, and they go on their way once out of sight a while), the new food, nightshade and frostmint tea, the venomous adder, hail, and a world of land 6 (its places laid out by its seed, green turf).
- `accounts.py` Password-required accounts, signing out on restart, guest-save migration and separate profile saves.
- `atmosphere.py` The look of the air: glow, the colour of each land and season, mist, each world's own sky, the ember wake, timed trails and the jolt of a hit. Checks that none of it throws anywhere (other worlds, the title, the arenas, a resized window).
- `phone.py` A phone held both ways: typing a world's name, the stick, the buttons, a finger on the world and the panels, crafting, and a match of the Ashfall Trials. And a computer, where none of that shows or gets in the way.
- `mobile_controls.py` Touch controls fit narrow screens without overlapping; DASH is the desktop dodge input; a tap on the hotbar picks a slot.
- `phone_in_the_wilds.py` A phone in a match of the Wilds: its four screens fit the glass, the stick steers the glider, a finger gathers and digs, and PACK, MAP, PACT and MENU answer.

### world

The land, digging, places, events and saving.

- `digging.py` Digging: each tool in each material, the craters it leaves and what it yields.
- `endless_land.py` The endless land: walking and travelling far, the world forms ahead without stalls.
- `events_and_saving.py` World events (fog, ash, the ember moon...) and saving during them.
- `long_walks.py` Walking 1500 paces east and west on several seeds without getting stuck.
- `places.py` Every kind of place (hamlets, forts, castles, pyramids, halls...) is built and looks right.
- `saving.py` Saving and loading a world keeps the land, the pack and the stations.
- `using_places.py` Using places: blessing stones, guards that wake, places that stay cleared.
- `surface_wonders.py` The surface's places: the four gates, the old observatory, a fallen star, a sun shrine, sunstone.
- `world_character.py` What makes a world its own: the three traits and what each does to the land and to play, the moods of the lands, the curios (each one used), the seasons and the weather. **Also checks that worlds made before traits still come out tile for tile as they did** (it holds the hashes of five old lands).
- `weather.py` What the weather does: rain, snow, a thunderstorm, fog and ashfall slow you, make the ground slick, take your breath or hide you; a roof keeps it off; rain puts fire out and lightning starts one; and the rare creatures each kind brings come and go with it. **Also checks that a clear sky, an arena, another world and the title change nothing.**
- `new_lands.py` The Mosswood and the Willowmere: in every world made since land 5 (and lands 6 and 7; 7 is today's) some of each lies a walk from home, with its own ground, plants, oaks and willows, places, moss deer and willow hens (by day only, and what they leave; wild pigs by night too). Worlds made as land 1 to 4 have neither, a saved world keeps its land, and a Waker walks across both without getting stuck.
- `fork_worlds.py` A world made in the game's other branch (the one that first had accounts and hats; its saves name a hat and no land) opens on exactly the land that branch made (a chest's weapon of a kind since taken out counts as the kind it became): tile hashes taken from that branch's own build for nine worlds on the surface and three through the rift, which saves count as such a world and which do not, that it stays one after saving here, that it has no gates and no lead to one, and that a friend who joins stands on the same land. Starts the local message board: run it by itself.
- `old_lands_hold.py` Every world made before land 7 (today's) holds, tile for tile and chest for chest: seeds 4242, 777 and 2024 in lands 1 to 6, 3000 columns either side of home, against the hashes taken before v3 (`land_hashes.json`); and recipes 0 to 575 keep what they make.

### other-worlds

Cinderdeep, the Rootdark and the Glass Expanse.

- `entering.py` Going through the rifts into Cinderdeep, the Rootdark and the Glass Expanse.
- `lairs.py` Waking and clearing a lair in each other world.
- `long_walks.py` Walking far in each other world without getting stuck or falling into nothing.
- `looks.py` Pictures of each other world and its places.
- `maps.py` How fast each other world forms, and a map picture of each.
- `places.py` The places of the other worlds: slag bastions, glowcap hollows, prism spires.
- `spots.py` Special spots: lava lakes, glowcap groves, bridges, the upper isles.
- `new_worlds_look.py` The four worlds past the floors: each one entered, walked and photographed.
- `last_guardians.py` The three later guardians and the Hollow: called, fought through their phases, put down, and what they leave.

### fighting

Links, armour, weapon styles, creatures and guardians.

- `armour.py` Armour: walking, jumping and damage taken with each set.
- `bosses.py` Each guardian: summoned, every attack, the second phase, and its reward.
- `creatures.py` Every creature of every world moves, fights, dies and drops things.
- `mastery_and_flow.py` Learned forms (BASICS to MASTERY), follow-ups (CRUSH, BREAK, JUGGLE, SPIKE, RHYTHM), the four counters after a perfect dodge, and arts learned by use.
- `links.py` Links: a thrown star pins a post to the wall, and every link on the practice post.
- `weapon_styles.py` Weapon styles: locked until learned, learning them, the codex and the HUD.
- `tempo.py` The beat: mashing must lose to timing; rushed blows, tempo, clean hits, clashes, guards, being caught; a rival that fights in time.
- `quickening.py` The quickening: blows on the glint quicken the cadence, five start DRUMFIRE (stokes, the CRASH), one press too soon is HASTY and hammering is RUSHED, pressing while hit shakes it off. Then RUNS, ten seconds of scripted players on a husk that cannot die (on the glint, with noise, mashers, DRUMFIRE and a CRASH; every kind of weapon), and BOTS, a hundred seeded duels each against computer fighters of four skills. Its bounds are the targets the cadence was tuned to.
- `balance.py` Balance: metal tiers climb steadily, kinds of weapon stay in one band when used well, tools hit half as hard as a sword of their metal; and the newer rules: sunder, perfect release, the answer, stamina for mashing, warded foes.
- `ring_with_friends.py` A private FFA match with friends by game code, from the plain HTML file.
- `carried_momentum.py` A blow or a dash never stops you dead: held keys keep you running through a swing, a dash flows into a run, and hands off the keys you glide to a stop.
- `bots_find_their_way.py` Fighters the computer runs find a real way: over walls, across pits, up and down rope bridges, round what is too tall, never into a pool with no way out, never through fire; and what the searching costs with twelve at once.

### together

Playing together: codes, the relay, sharing the world, finding friends, rejoining.

- `consistency.py` Co-op consistency: doors, explosions, new stations, one-at-a-time chests, and a host who switches away.
- `finding_friends.py` Finding each other: friends on the map and minimap, pointers at the screen edge, and GO TO.
- `game_codes.py` Playing together with a short game code: the host opens PLAY TOGETHER, the friend types the code.
- `game_codes_on_claude.py` Game codes on claude.ai: the notes travel through the page's live room instead of the internet message boards.
- `hidden_host.py` A friend joins a host whose window is in the background, and the host's world keeps running at speed.
- `long_invite_codes.py` Two players with the long invite codes: building, digging, a chest, a creature, chat, a shared drop, a rift, and leaving.
- `rejoining.py` A world keeps its game code between sessions, and a friend who loses the line gets back in by themselves.
- `relay.py` Playing together where direct links are impossible: the relay.
- `relay_more.py` More relay cases: the claude.ai room, starting on the relay then switching to a direct line, and a host with no direct links.
- `shared_creatures.py` The host's creatures as a friend sees them: every overworld creature, travel through a rift, and a guardian fought together.
- `three_friends.py` Three friends with one host: everyone sees everyone, building, mining, a hollow, an event, a door, chat, and the host leaving.
- `new_worlds_together.py` Two friends past the floors: the guest follows the host into the later worlds and both see a guardian's lightning.
- `same_land.py` A friend who arrives somewhere from a different direction finds the same land.
- `same_world_character.py` Two friends in a world with traits: the guest works out the same traits, moods and curios, and shares the host's day, season and weather.
- `soak.py` Two friends play for a while and the two worlds are compared.
- `soak_lag.py` The same over a slow, bumpy line.

### battle-royale

The Ashfall: alone, with friends, online, over the relay.

- `leader_asleep.py` The Ashfall online while the leader's game sleeps: the other player takes over, and the leader steps aside on return.
- `online_on_claude.py` The Ashfall online on claude.ai: two players meet in the room, share the island and the echoes, and hand the echoes over.
- `over_the_relay.py` The Ashfall over the relay: the friend's window has no WebRTC at all.
- `solo.py` The Ashfall alone with the echoes: the barge, the leap, the storm, the fights.
- `with_friends.py` The Ashfall with friends by game code: the host opens a lobby, a friend joins, and the match starts for both.
- `teams.py` The Trials as a team: two friends in DUOS share a team, cannot hurt each other, rekindle each other and win together.
- `kit.py` The Trials' own kit: perks (picked on the plinth and at dawn), amps fitted to weapons, relics, the match title and the career record.
- `smarter_echoes.py` The echoes of the Trials think: a real route to chests above the ground, out of the ashfall in time, healing out of reach, weighing a fight, helping a teammate, and keeping the beat as well as their skill allows.
- `parties.py` Parties: two friends make a party, find a lobby another player opened on the public board, walk in together, and are put on one team.
- `wilds_way_in.py` The way in to the Wilds (the third arena) and out again: the WILDS button on the Trials' form, its own form, BACK, the home page; a Trials match after a Wilds match; the souls and coins a Trials match pays.
- `wilds_rules.py` The rules of the Wilds: the fall from the sky, empty hands, gathering and crafting, digging, the lava, sparse chests, a border that answers to the fallen, pacts, doors, beasts.
- `wilds_solo.py` The Wilds alone with the echoes: the fall, gathering and crafting by echoes, the border, the fights, to the end.
- `wilds_rewards.py` What a match in the Wilds pays: a soul for every kill, coins for a win, looks from the wheel and the shop; nothing owned is carried into a match.
- `cosmetic_shop.py` The account cosmetic shop: rarity-priced skins, trails and hats; Souls and Coins purchases; equipping, unequipping, account persistence and multiplayer appearance fields.
- `wilds_balance.py` The Wilds: weapons of a kind against each other, by evenly matched echoes (slow; give it a number of rounds).
- `wilds_echoes_find_their_way.py` The echoes of the Wilds find a real way: up to a thing above them, down to one below, and through earth when digging is the only way; never into the hot rock or the lava; and what the searching costs with 31 echoes.
- `wilds_with_friends.py` The Wilds with friends by game code: the host opens a lobby, a friend joins, and the match starts for both.
- `wilds_over_the_relay.py` The Wilds over the relay: the friend's window has no WebRTC at all.
- `wilds_online_on_claude.py` The Wilds online on claude.ai: two players meet in the room, share the island and the echoes, and hand the echoes over.
- `wilds_leader_asleep.py` The Wilds online while the leader's game sleeps: the other player takes over, and the leader steps aside on return.
