# What's new

Newest first.

## The first hour: a title that says what the game is, a task that points, a dock that grows, and a quiet first road

- **The title.** A fire by a road in a wood, drawn live, under the name and four lines that say what the game is (*a fire by the road. a town grows around it. hold it through the nights. the country waits beyond*). With a town saved, **CONTINUE: DAY n** is the first thing on it, with the town's name and tier under the card; **NEW TOWN**, **YOUR TOWNS** and **HOW TO PLAY** beside it. The tab has a flame for its icon.
- **The task points.** The task at the top left has a marker in the world and on the small map: the log to cut, the ground to build on, the blueprint to help at, the hearth to raise. Short of something, it points at the nearest place that gives it. A building's task is done when the building stands, not when it is put down; while it goes up the task says how far along it is (and that the trees come down first, where there are trees). Every building's row in **BUILD** shows its price, and where there is no room for a thing anywhere, the task says so and turns to raising the fire instead.
- **The dock grows.** Only **QUESTS** before the fire is lit; **BUILD** and **FORGE** at the spark; **TOWN** with the first building; **ARMY** with a drill yard; **UPGRADES** with a hall; **MAP** from day 2; **REALM** at the campfire. A new tab is marked until it is opened.
- **The first wood.** A glint marks every log, stone and bush with anything left in it, with the key to hold beside it; the pack banks at the fire with a ring to say so; the first wood is within ten seconds of the road. No stump stands in the hearth's own ground to be mistaken for wood. Where the light grows over a log or a wreck, what lay in it comes into the store with a word.
- **Hints, each once at its moment:** salves when you are hurt without one, the emberkin and **EMBER BOLT** when they would help, a second field when food runs short, the Houses when the realm opens; a card of its own, never a third layer of words.
- **The hearth's card** shows the land the next fire would claim over the country, says why the fire cannot be raised (and what a doused fire wants), has **TAKE THE ROAD** once there is a road to take, a row of what each thing on it is for, and the salve's price beside its button. **FORGE & MAGIC** says what each arm changes (*a blow 8 → 12; a swing 32 → 26 ticks*) and what forge it wants.
- **Lend a hand.** At a blueprint, **E** held is your own hands on the work, at half again a builder's pace, by day or night; the bar over it says *+you*. A smith's order says how long it takes at your own pace too.
- **The yard.** With nobody free, the drill yard offers **DRAFT**: the hand whose work matters least is freed for a day, and **TRAIN** lights. The yard's prompt at its door says what it is for.
- **Walking.** Held against a thing, you slide along it toward its nearer end; met at a corner, you step clear; held too long, a nudge frees you. The warden never snags on anything in the town.
- **Night one.** On the first dark, wolves come to the edge of the light and hover there: the banner says so at once, and a strike sends them off, or the dawn does. *THE LIGHT HELD*. At the hearth at night, **E** held rests you until dawn: the night goes by in seconds with everything moving, and a step or a foe at the light ends it.
- **The first waystone.** The stone nearest the hearth stands clear of every den, barrow and camp (the stone finds the quietest verge), costs wood alone the first time, and the country between it and the hearth is quiet until it is lit (and for the town's first two days at most): no ambush or scouts' bivouac along its roads, and nothing of the wild or the outlaws there takes you for an enemy unless you walk into its place or strike it first. A raid on the town and the wolves of the first night are not held back by it. Whoever of yours walks the country goes round the reach of a den, barrow or camp where the land allows. A stone's prompt is grey, with its reason, when it cannot work.
- **The sanctuary's overlook:** a cairn this side of the outlaws' palisade, from which the stakes are counted (**SCOUT THE BANDIT PALISADE** ends there, with no fight); and no tree leans in over any of the sanctuary's places, even as the light grows over them.
- Every number of these is in `BALANCE_CONFIG` (`night`, `gather`, `move`, `msg`, `build.step`, `build.kept`, `build.place`, `build.work.hand`, `travel.stone.clear`, `travel.stone.first`, `travel.quiet`, `sanctuary.overlook`, `sanctuary.brazier`).

## Never trapped: waking, orders that end, the odds, the fallen, a raid director, and terms

- **Falling, and waking.** You wake by your fire, at a lit waystone or on quiet ground, never among the ones who put you down, with a few breaths of grace. The clock does not jump, and a day turns at dawn. A fall costs the rest of the day (slower breath, heavier legs). A second fall in a day asks what you want and waits: the fight, the keep (pay them to go, wait them out, or go back out) or home. **RETURN TO THE HEARTH** from any raid alert far out, from the raid strip and from the pause menu: a short road home for a little food.
- **Orders that end.** A fighting order ends when its fight does, and the squad comes back to you or to its post. A HOLD at your own gate holds until a fight comes. FOLLOW has a leash past the lamps: asked once (**WITH ME**, **THEY GO HOME**, **ALWAYS WITH ME**), and the game waits. A tap of Q is no order; CHARGE and STRIKE need an enemy; FORMATION only changes how they stand. The strip says where a far squad is. A soldier out of bed waits in the town while their squad is away.
- **The odds, everywhere a fight can start.** The war table gives the chance in a hundred beside the word, for the squads chosen and for your whole army, and says what taking a place gives and does not. A hostile band near you carries a tag (*3 WOLVES: GOOD for you and 2*). A stronghold's approach line ends with how it would go. The raid banner says how many against you and yours. The scouting count counts the tents. Their hall is called answerable only when the odds there are fair.
- **The fallen.** A soldier's death is a card of its own (days under arms, deeds, where they fell), a marker in the burial ground by the healer, a blow to their squad's heart, and a red line under the raid banner. Companions count in every summary; nobody says everyone stands while someone lies abed; newcomers never take a recent dead name; a rank earned in a raid is told after the raid.
- **A raid director that never punishes winning.** Three quarters of a day between raids at the least, a day after a sack; no raid on a beaten army; wardens take turns; a beaten raid costs its warden, a crushing one cows them for a day; a sack gains them at most half a point, and it fades; a lord carried off your field sits out two days; one raid a night; a quiet eve before the moon; a breather from the wild after a raid; the first raid announced, never switched on by the yard. The HUD says *raids: quiet for now*, and the war table says each warden's muster and rest in words.
- **Terms you can ask for.** Riders come once nothing else is up, and the game waits while their card stands. **TERMS** on the war table for every warden: **SUE FOR PEACE** at their price, or **ASK FOR TERMS** at half, with the odds of a yes, answered within the day. A cruel warden with a grudge names a counter-offer. **BURN** is a small night party against the watch. After a second sack your House sends help.
- Every number of these is in `BALANCE_CONFIG` (`calendar`, `fall`, `orders`, `death`, `siege.odds`, `raid.pace`, `raid.terms`).

## Building you can watch, the far country, four ways to play, and the long game

- **Building in stages.** A new building goes up where you can see it: its ground pegged out with logs and stone piled beside it, then the footings, then a timber frame with the walls rising inside it. When it is done, it settles onto its footings in a puff of dust.
- **Turning, moving and taking down.** With a building in hand, **R** turns it about (a fence or wall run turned goes north and south). A finished building has **MOVE** on its card: put it down somewhere else for a fee of 15% of what went into it, leaving rubble behind. Taking a building down gives back half of what it cost.
- **The regions' rare things.** Heartwood and silverleaf in the misty woods, bog iron and nightshade in the cursed marshes, runestone shards in the crags and the ash. Dire wolves leave pelts, ruins give up grimoires and lost blueprints, and a stronghold's vaults hold blacksteel and ember-heart crystals. **THE TOWN**, **FINDS** (**T**) shows them.
- **The rare works.** Eleven things made once each from the finds: heartwood beams (faster building), a dire-pelt cloak (more health), bog-iron tools (quicker gathering), wisp lanterns (lighter nights), runestone wards (stronger gates and walls), grimoire studies (more essence), the old masters' plans (moving is free, taking down gives back three quarters), blacksteel arms, an ember-heart hearthstone and more.
- **The pack mule.** With stables, a pack mule follows you and carries 30 more. **E** by it out in the country sends it home with your load.
- **Outposts.** Beside a lit waystone, raise an outpost (30 wood, 20 stone, 6 iron). Every morning it sends a cart down the road with what its part of the country gives, and sometimes one of its finds. Six at most.
- **Four ways to play.** **FORGE A NEW WORLD** has **PLAY**: **HEARTHKEEPER** (the hearth as it was), **REALM BUILDER** (no raids, faster building, a cheaper fire), **NOMAD COVEN** (a wagon and a portable brazier, camp pitched where you like, more from every load) and **LAST HEARTH** (survival: harder raids, a hungrier fire, and a day cold is the end).
- **The two paths.** From a great fire, the town chooses who keeps it at **THE TOWN**, **LEGACY**, for good: the **FEUDAL COMMANDER** (harder soldiers, richer spoils, dearer spells) or the **HIGH WITCH** (cheaper spells, more essence and faster, softer soldiers).
- **Blood moons.** From the sixth day, every seventh night (every fourth in the last hearth, never for a realm builder), the dark comes down both roads for the hearth with a big raid behind it. See it out with the fire burning for relics, ember and an ember-heart crystal.
- **Shadow rifts.** From a beacon, or once you take a stronghold, a rift tears open far out in the country: a ring of broken stone with mutators (frenzy, iron, swarm, gloom, blight). Clear its three waves and seal its heart for ember, relics and blacksteel; the next opens deeper.
- **Rekindle the ember.** At the undying fire (or with every warden's hall taken, or a last hearth gone cold), carry the town's ember into a new realm. Its worth is banked to buy heirlooms that every realm after keeps (stores to begin with, a bigger pack, harder blows, a thriftier fire), and each New Realm+ makes the dark 10% stronger. The old world stays in your list.
- **THE TOWN**, **LEGACY** shows how the town is played, its path, the blood moons and rifts, and the ember.
- **BALANCE_CONFIG** has new parts: `construct`, `explore`, `modes`, `vocation`, `moon`, `rift` and `rekindle`.

## A village that lives

- **Trades you can see.** Woodcutters, quarrymen, blacksmiths, herbalists, innkeepers, scribes, watchmen and beastkeepers (and the farmers, miners, sawyers, masons and traders) each wear the coat and hat of their trade: the smith bare-armed in a leather apron, the scribe in a long robe with a quill in the hat, the watchman in a red tabard over mail. Each of the town has a **turn of mind** as well (diligent, hardy, steady, nimble, cheerful, sharp, gentle or grumbling), and the tip over them says what it does.
- **Posts.** Those the yards can spare keep the tavern door (wanderers come sooner), the herb beds (a salve every morning, and now and then a mandrake root), a tower's foot through the night (its bow reaches further), the beast pens (training is cheaper and quicker) and the council's books (it learns faster). The last posts are given up first when hands run short.
- **Home and mood.** Everyone has a bed of their own. A home is the more comfortable for a well, the tavern or the hearth near it, a path or paving to its door, a better roof, decorations and good company; the less for a noisy yard next door, a grumbler or an empty store. Comfort makes each one glum, settled, content or happy, and they work up to 15% harder for it.
- **Supper and lanterns.** Late in the day the town stops and eats together round the hearth or at the tavern door, and after dark whoever is about carries a lantern.
- **Beasts about the town.** Hens, pigs and sheep before the fields, horses at the stables, and a dog for every two homes that barks at the wild and takes a pat. The forge throws sparks while it works.
- **Who comes up the road.** Every few days: a peddler with three bargains, refugees to take in or send on with bread, the crier asking for a Hearth Festival, and at dusk a hooded stranger who sells a spell, a deeper well of essence and reagents. Each waits in the street for you to speak with them, and goes when the fighting starts.
- **Decorations and paving.** **THE VILLAGE** in **BUILD**: flowerbeds, benches, fences, dry-stone walls, signposts, banners and fire bowls, a square each, standing shoulder to shoulder (fence and wall lengths join into a run), every one making the homes near it more comfortable. **PAVE THE GROUND** lays setts square by square with a press and a drag, a stone a square; the right button lifts them again.
- Dialog buttons that do not fit on one line go onto a second.
- **BALANCE_CONFIG** has a new part, `village`: the posts and who keeps them, the turns of mind, comfort and mood, supper and lanterns, the beasts, who comes up the road and what they ask, the decorations and paving.

## Work that takes its time, and conquest that changes the country

- **Buildings raised by hand.** Nothing goes up at once any more. By day two of the town's people are kept from their trades while something is going up; they walk out to the plan and build it, and you can lend a hand at any hour by standing beside it. With all hands at it a level takes from four seconds to forty or so; at night, with you away, it waits. Over it: a faint plan of what it will be, the cord and stakes, a bar, and a mark for each pair of hands.
- **The forge takes its time.** Blades, armour, shields, fire pots, tools, the masterworks and the armoury's arms are paid for at once and made by the forge's smiths over seconds (fourteen for a first sword, half a minute and more for the army's), with a bar, sparks at every knock and a burst when it is done. Runes are cut, and brews and inks stirred, only while you stand at the forge or the cauldron. **STOP** gives all of it back.
- **A steadier climb.** Raids grow with their warden, your fire, your army and what you have won, but never past sixteen; a warden grows only so strong; your own harm with the fire's level, and soldiers' with rank, grow a little slower; the carts from many places taken send less each beyond the first; and however many boons stack up, the town's trades work no more than 1.6 times as fast.
- **A stronghold taken changes the country.** The dark pulls back from its stretch of country (the wild hunts there a quarter as often, gentler, and the night falls lighter), its waystone is lit for you, and a warden's hall taken holds the road on its side: no raid comes down it again, and with both roads held none sets out. A fort or a hall teaches your forge one metal past its own (two from a second), its forge sends iron, steel or crystal home, and a castle's or a fortress's warlock teaches you one or two spells out of one school.
- **The payoff, seen and heard.** Your banner climbs a pole when a place is yours and catches the wind at the top, to a horn and cheering. A card tells each siege won (how many of them were put down, who of yours fell, who earned a rank, what waits in its stores) and what a conquest opened. Soldiers who take a place now hear it when they earn a rank for it. When the town grows a tier, the hearthfire leaps up in a column of flame and the town makes a feast of it.
- **BALANCE_CONFIG** has four new parts: `build.work` (how long a level takes and what each pair of hands adds), `work` (the forge's, the runes' and the brews' seconds), `econ` (raid sizes, how strong the wardens grow, harm by fire and rank, refining, carts) and `conquest` (the land, the roads, the craft, the spoils, the banner).

## Fights you can read, and sieges that take a while

- **Every blow marked.** A foe's blow is now marked on the ground as it winds up: a cone for a cut, a lane for a thrust, a lane from the one charging to the one it is coming for. It fills as the blow comes and flickers just before it lands. Heavy weapons wind up a fifth longer and are marked red. Inside a stronghold's walls the marks show over its yard.
- **What works together.** A foe cursed or soaked in pitch, set alight, **goes up**: a burst of harm, fire on those about it, the curse or pitch burnt off. A foe chilled and caught by a heavy blow of yours **shatters**: nearly twice the harm, and it reels. **WITCH-FIRE OIL** now leaves pitch with every blade of yours, and a heavy blow sets it alight. A shield takes about half the arrows from in front, and your guard costs less breath behind it.
- **Gates that take breaking.** Every stronghold's gate takes more: a stockade's 660, a fort's 900, a castle's 1750, a fortress's 2200, a great fortress's 3000, an inner gate 900. Tower bows shoot quicker once the horn is up, and a tower takes four seconds to storm.
- **Braziers in the yard.** Two to four iron bowls of fire stand inside every stronghold's gate and before its keep. Lit for them, the bows see further and their men are healed and steadied; put out (**E**, or **RIME NOVA**), the bows see less, at night less still; lit for your own (**E** again), they heal yours. Lit again for them each morning.
- **Waves out of the barracks.** Once the horn is up and the reserve is out, the barracks (an outlaws' camp: its tents) send out a wave every thirteen seconds or so until they are burnt: **E** at their door, a fire pot, or the **WALL OF FLAME**.
- **The captain in three stages.** A cleave; then at two thirds it rallies (the reserve turns out), charges and lets out a war cry that throws your people down; at a third it is enraged and the barracks send what they have left. Each great blow is marked first and broken off if the captain is stunned in its wind-up. A captain now takes 1.8 times the putting down it did (a fort's) to 3.4 times (a fortress's).
- **The siege plate** under the boss bar: the gate, the bows, the waves, the braziers and the captain's stage. Taking one is no longer the work of a moment: with a good band, a stockade takes about a minute, and the places further out several. The plate and the bar over it keep clear of the quest card and the corner map, and the plate takes two lines where it needs them.
- **BALANCE_CONFIG** has two new parts: `combat` (the wind-ups and marks, the shield, ignition, shatter, pitch) and `siege` (the gates, the towers, the waves, the braziers and the captain).

## Out on the roads

- **Never a long walk with nothing in it.** Out in the country, something worth stopping for now comes along at least every twenty seconds, and mostly sooner. Places stand by every road past the home vale, one every so often. Where a stretch has nothing left to show you, the road turns something up ahead of you, just out of sight (along the road and round its bends, if you are going along one), timed to be reached in time.
- **Eight kinds of them.** An abandoned **supply wagon** (wood, food, iron), **rare herbs** (food, mandrake, and a leaf for your wounds), a **vein of ore** (ore, ember, sometimes crystal), a flickering **runestone** (essence, and quick feet, far sight or your wounds closed), a **cursed shrine** whose shades come up when you cleanse it (and by themselves after dark), an **ambush clearing** with outlaws in the brush on both sides and their stash after, a **trapped traveler** who makes for your fire if there is a bed for them, and a **scouts' bivouac** whose scouts walk the road and carry a map. What has been used holds something again a few days later.
- **The waystones.** At the crossroads of every stretch of country but the home vale stands a cold waystone. Four wood and an ember light it. Lit, it keeps the dark off its ground (nothing comes up out of the country near it), mends whoever rests by it, is where you wake if you fall near it, hangs lamps along its roads and makes them a quarter quicker underfoot, and puts the country about it on your map.
- **Taking the road.** From a lit waystone, the hearth, or a place you hold, hold **E** to take the road to any other of them: the day goes on as the road would take it, and you are there with whoever follows you. Not with foes at hand, nor while a raid is on the town.
- **BALANCE_CONFIG** now holds all of it in one place, as `travel`: the twenty-second rule, how often things stand by the roads, which kinds each ring and land holds, what each gives, and the waystones' price, reach and road speed.

## A wider country, and a sanctuary at the start

- **A country more than twice the size.** A world begun now lies in **thirty-five** stretches of country, seven across and five deep, in three rings about the home vale. Past the second ring are **the far borderlands**, deadly ground of ash, crag and marsh, where the three great ones keep their lairs and the farthest warden keeps their hall. There are more of the old places in it: six rune obelisks, three ruined watchtowers, four burned camps, seven hidden caches, three ritual clearings, and two of the hut, the crypt, the crossroads shrine and the reliquary. A world begun before keeps the country it was begun with, as it was.
- **Grander land.** A third river, with stone bridges where the roads cross the water. **Ridges** of rock along the crags (and the moors and the ash further out): a high spine with a cliff down each side. And **glades** in the woods, open grass ringed by the trees, some with a pool in them.
- **The great fortress.** The warden out in the far borderlands holds a fortress on the grand plan: half as wide again, ten towers, a gate that takes a third more breaking, an inner ward where the keep stands between two towers of its own beside a chapel, two barracks and a drill yard in the outer ward, and more than twenty to hold it.
- **The sanctuary.** The town no longer starts in an empty wood. About the cold hearth are a **signpost** on the road toward the nearest outlaws (read, it puts their camp on your map), a **cold border brazier** on the street's verge, a **ruined watchtower** and a **fallen forge** to make good (the tower then watches the road as a watch platform does, and from the forge two ore and a wood smelt an iron, as often as you like), an **iron outcrop** with ore at its foot, a **grove** of old timber with a woodsman's block, logs and a stack of cut timber, and a **runic shrine** that teaches a rune and then blesses you once a day. Every world has it, a world from before too.
- **Three goals to start.** The task at the top left now begins with **BUILD A WOODCUTTER'S LODGE** (for the grove), **REKINDLE THE BORDER BRAZIER** (from a campfire, four wood: it becomes one of the town's border braziers, claiming its ring of ground, over and above the ones the fire keeps), and **SCOUT THE BANDIT PALISADE** (go near enough to the outlaws' camp to count its stakes).
- **The fire's tip** says how wide the land it claims is, in squares of the building grid, where it still spoke of lots.
- **BALANCE_CONFIG** now holds the country's numbers (its size, lands, rivers, ridges, glades, halls and old places) and the sanctuary's.

## Build where you like

- **The plots are gone.** The fire's light now claims **the land**, a broad, rounded stretch of ground about the hearth and the road, and anything can be built anywhere on it, on either side of the road. While a building is in hand its edge is a ring of gold pegs. It grows with every level of the fire, with every tier of the town past a camp, and round every border brazier.
- **Squares and a ghost.** Each kind takes its own squares of a grid: a lantern one; a home, a store or a watchtower two by two; a field or a woodcutters' camp three by two; the keep and the kennel four by four; most others three by three. Under the pointer the squares show green where it will go and red where it will not, with a ghost of it over them, and the tip says why not: rock, water or bog, the road, outside the land, too close to another building. A building that grows wider as it is raised needs the room to grow.
- **Felling.** Building on wooded ground marks the trees under it, and they come down before the walls go up, quicker with the town's idle hands at them; every tile felled is wood for the store. **CLEAR TREES** marks trees ahead of time: drag over them, and the right button takes the marks off.
- **THE LAND**, a new group in **BUILD**: **CLEAR TREES**; the **LANTERN**, wherever you like; the **BORDER BRAZIER**, set just past the land, which claims a ring of ground round it to build on while the hearth burns (one at a campfire, up to four in time); and the **WAYFIRE**, lit near where you stand, out in the country too, where whoever rests mends.
- **Ways round, and worn paths.** The town's people find their way round buildings instead of through them, and their feet wear the ground they cross most into tracks and then paths, quicker underfoot. Grass grows back over a way nobody walks.
- **Kept clear.** The hearth's square, the green beside it and the market place over the road are never built on. A street lamp, a garden tree, a fence or a signpost makes way for a building put down over it.
- **A town from before** keeps its buildings where they stood on the old plots, each with the room it will grow into, and goes on from there.
- **On a phone**: touch a building in **BUILD**, touch the land to see where it would go, and touch the same spot again to put it there.

## Tiers, trophies and the upgrade trees

- **The town's tiers.** Hearthhold is a **camp** once its fire is lit, then a **hamlet**, a **village**, a **walled town** and at the last a **citadel**. Each tier wants several things at once (the fire, the keep, homes, people, an inn or a market, walls, strongholds taken). Each is proclaimed when it comes, pays renown and goods, makes something better for good (wanderers, the stores, the council's pace, room under arms, fewer raids, renown, the town's bows), and opens a column of the upgrade trees. The town rises one tier at a time. A town from before tiers comes up to its own quietly, with nothing paid twice.
- **Where to see it.** A seal on the top bar beside the fire: point at it for the tier and what the next wants, click it for **QUESTS**, **TIERS**, with the five seals in a row, a checklist for the next tier (each line a click from where it is done), what it brings and all the town has been granted. The task at the top left points at the next tier once the first steps are done. In the town, a **standard** by the hearth grows with it, from a rag on a stake to a gonfalon on a stone plinth between two braziers; the far lamps carry banners from a village, and bunting is strung from a walled town.
- **Trophies.** Every stronghold taken is a trophy, told once, with renown by its walls: **AN OUTLAW'S STANDARD** (a stockade), **A CHIEF'S WAR-AXE** (a fort), **THE KEYS OF** a castle and **THE IRON CROWN OF** a fortress. They stand at the foot of **TIERS**. A walled town wants one, and a citadel a castle or better.
- **The upgrade trees.** **UPGRADES** (**U**) is now three trees, **SETTLEMENT & ECONOMY**, **WARBAND & TACTICS** and **FORGING & WITCHCRAFT**, each in four columns, one for each tier past a camp. Lines join a card to what must come first, and what comes first from another tree stands in a dotted card that goes there; two cards bracketed **OR** are a choice, and learning the other puts the first aside. A card says what it does, its price, how far along it is, or why not yet, and a strip along the top says what the council is at.
- **Twenty-one new things to learn**: market fairs or tithe barns, master masons and great works; muster rolls, drill sergeants, a shield wall or skirmishers, siege craft, war banners, mantlets, veteran captains, scaling ladders and housecarls; great bellows, hedge witchery, runecarving, ember-forging, blood and bone or star and storm, and binding circles.
- **What a thing needs** is now the town's tier, and what must be learned before it. Any council hall can learn anything in an open column; a bigger hall is quicker, and a small one learning something deep is slower. The eighteen things the council knew before do just what they did.

## A town that runs itself

- **The town at work, where you can see it.** Woodcutters walk out of the nearer gate to the trees past it, fell them and carry the logs home; quarrymen break stone at the face; miners dig the pit and, once there is a shaft, go down it and come up with the ore. The anvil rings and the bellows breathe at the forge, sawdust and stone chips fly at the sawmill and the stoneworks, and traders haggle at the market. Builders go to the store between blows for what the building is made of. What is made, and how fast, is as it was.
- **Chores.** Those with no trade mend a gate that was hacked at, and run water to a fire; every bucket thrown puts it out sooner. The tavern has an innkeeper, and after dark some of the town stand drinking there.
- **The bell.** A belfry on the green beside the keep. When raiders reach the town, or a beast gets inside the walls, one of the town runs to its rope and rings it, and everyone else makes for the keep (or indoors, while there is no keep). When it is over the all clear rings, and they go back to what they were doing.
- **The watch.** A bowman of the town stands on every watchtower, on a stone keep's roof and on each gatehouse, turned to whatever he last shot at; on a stone wall, with a barracks, two sentries walk the north wall behind the merlons.
- **Squads on their beat.** On a quiet day the squads at their posts walk a beat: the gate squads in toward the square and back, the third the length of the street. Out of a raid, a gate squad goes out to meet what comes up its road, and back to its post after.
- **Signs over heads.** A small sign says what each of your people is about: a hammer at work, a sack carrying, a moon at rest, a question with nothing to do, a red badge running for cover, a bell for the one ringing it, and a shield over a squad on its beat and over the night watch. The lamplighter, the innkeeper, the stallkeepers and the carters have them too. **TOWN MARKS** in the settings shows them for those near you (and everyone while you look over the whole field), for everyone, or for nobody; the tip over someone has the same sign beside what they are doing.

## Strongholds: stockades, forts, castles and fortresses

- **Every camp and hall stands behind walls now**, and the further from home the harder it is. An outlaws' camp near home is a **stockade** (stakes, a way in of logs, a bow on a platform at each end); further out, a **fort** (log watch posts at its corners, a gate with a bow over it, the chief's longhouse). The warden nearest home holds a **castle** (stone, square corner towers, a gatehouse, a keep and a barracks); the two far out hold **fortresses** (six round towers, a great gatehouse, and an inner wall round the keep, the armoury and the stores). Each has one gate, on its south side, and most a track up to it from the road.
- **A garrison at its posts.** A guard out in front of the gate, men in the yard, a patrol going round, a reserve asleep in the barracks, the captain in front of the keep (in a fortress, the warden as its lord), and bows up on the towers.
- **Storming one.** Axes and mauls break a gate, and fire burns one of logs; a bar over it shows how much still stands. Strike it, or get inside, and the horn goes up: the yard makes a line behind the gate and the barracks turn out. Arrows shot up across a wall mostly end in it; stand at a tower's foot inside the walls and its bow is silenced. A fortress's inner gate must be broken too. Who of theirs is dead stays dead when you come back. The harder the place, the more your soldiers learn for taking it.
- **What they keep.** The stores, the armoury and the strongroom of the keep, each a chest you hold **E** at to break open from inside the walls (in a fortress, inside the inner wall too), once nobody of theirs stands over it: food, timber, planks and stone; iron, ore and steel; ember, relics and crystal. What will not go in your pack waits there for you.
- **Taking one.** Raise the banner of Hearthhold by a fallen camp's fire and it is yours: its gate and its bows are yours, and a cart comes home from it every morning. A hall is taken by its fire, as before, and its gate and bows are yours too. From the war table a party can take a fallen camp, fights as against walls when sent to burn or take a fort, a castle or a fortress, and carries off all that was kept in a place it empties.

## A medieval town: the keep, seven new buildings, and walls of stone

- **The keep.** A hall of your own, on its own ground behind the fire, and the heart of the town: a thatched **longhouse**, then a **great hall** of stone and timber, a **stone keep** between two wings, and at the last a **castle keep** of four turrets capped in slate. Each gives beds and room in the stores, the stone keep and the castle a bowman on the roof, and each level is proclaimed when it is finished.
- **Seven more buildings**, one of each to a town, each with three levels and a picture for every one:
  - the **windmill** (post mill, windmill & granary, great mill): every field gives more, and the town eats less;
  - the **market** (stalls, square, hall): its traders sell what you have plenty of for what you are short of;
  - the **archery range** (butts, range, longbow yard): your archers, and the bowmen on towers, the keep and the gatehouses, hit harder and reach further;
  - the **apothecary** (herb garden, apothecary, stillroom): salves for half the food that mend more, more of them carried, and one made for you each morning;
  - the **stables** (paddock, stables, horse yard): parties from the war table are quicker on the road;
  - the **witch's tower** (alchemist's tower, witch's tower, star tower), once you know some witchcraft: spells cost less, come round sooner, and there is more essence to draw on;
  - the **runic shrine** (runestone, runic shrine, circle of runes), once you know some witchcraft: every rune bites deeper, and essence fills fast near it.
- **Walls that grow with the town.** The palisade has log watch posts at its corners. The stone wall has merlons and square corner towers. And from a high beacon a third level, the **gatehouse**: round towers capped in slate over a portcullis, battlements of dressed stone hung with banners and lit with torches, and a bowman on each gatehouse.
- **Bridges.** Where the roads cross water there are bridges now, with posts along the rails and a lantern at each corner.
- **The build list** is in six groups: the keep and homes, food and materials, craft and trade, defence and military, town life, and mysticism.
- **Oak, parchment and wax.** The bar along the top and the dock are dark oak bound in iron. The task at hand is a note of parchment under a wax seal; word of something done comes sealed in wax of its own colour; and great news is proclaimed on a scroll that unrolls across the screen.
- **Finding the way.** The long search for a road across the country (a band sent far off, raiders making for your gate) let its list of places to try fall out of order. It gave up long before it should have, and once in a great while it froze the game. Now it keeps its order, finds the whole way, and is quick about it.

## One ledger, and a cleaner screen

- **The ledger.** Everything the town is now lives in one window with six tabs, each with its own key: **BUILD** (**B**), **THE TOWN** (**T**: the stores and your people, **L** for the people), **THE ARMY** (**K**: squads, soldiers, beasts and the fallen), **FORGE & MAGIC** (**F**: the forge's arms, and the grimoire's five parts once you know any witchcraft), **UPGRADES** (**U**: the council) and **QUESTS** (**J**: what to do next, the deeds, the chronicle and the keys). A tab's key shuts it again, another tab's key turns to that tab, and **M** and **R** go straight on to the war table and the realm. **Z X C V** stay the spells, and on a computer **E** alone is the use key.
- **The dock.** A row of buttons along the foot of the screen, one for each tab, the war table and the realm, with its key over its corner. A small gold mark on a tab or a button means there is something you could do there now.
- **Building where you point.** Choose a building in **BUILD** and the ledger shuts with it in hand: every plot it could stand on glows, a press on one puts it down there, and pointing at one that will not do says why. Drag a building out of the ledger and let it go over a plot to the same end. Off screen, arrows at the edges point the way to the nearest plots. **Esc** puts it away.
- **Prices you can see.** Point at anything that costs, and what it would take is marked on the stores along the top, red where you are short.
- **The task at hand** at the top left, with how far along it is; a press opens **QUESTS**. Under it the news is three short lines, and everything said is kept in the **CHRONICLE**, day by day. Deeds come as notices and no longer crowd the news.
- **COMMAND** sits over the squads at the bottom left. From above, drag a box round squads to choose them, then click the ground to send them.
- The realm's talk no longer runs in the corner of the screen: the realm is on the dock (**R**), with a count of what you have not read. The old town book, the people's roll, the grimoire's own window and the goals card are all folded into the ledger.

## Witchcraft and the wild

- **The warden is a hedge-witch.** Twelve spells in three paths (hexes and curses, arcane and elements, witchcraft and rituals), paid for in **essence**, which fills by itself and faster after dark. The first, the **ember bolt**, comes when the hearth is lit; the rest are found in the country, kept by its great ones, or brewed. Four are to hand on **Z X C V** and on the new spell strip over your wounds (on a phone, touch a slot). What a spell calls down on the ground is marked there first and lands after a breath.
- **The grimoire**, in the ledger's **FORGE & MAGIC** (**F**): your spells and which four are to hand, the runes, the cauldron and your draughts, the pages of lore found in the old places, and a bestiary of everything you have met, how many you have killed, and how each is beaten.
- **Reagents, runes and brews.** The stranger things of the country leave fangs, ash, wisps, heartwood, sigils, eyes, cinders and marrow. Eight runes are cut at the forge into your own blade and coat, or into every soldier's: fire, ice, a curse, the sun against the dark, blows that mend you, blows turned aside, blows sent back, wounds that close. The hearth and a hedge-witch's hut are cauldrons, for draughts and for two inks that each teach a spell. The forge can make two masterworks out of what the wild gives.
- **New things in the country**, each with a shape of its own, a way of fighting, a weakness and something it leaves: dire wolves that lie unseen in the pines and howl in more, bog wraiths, forest spirits, cultists of the Ash Choir who curse from a distance and blow a horn for help, coven witches who blight the ground and blink away, corrupted knights in a line behind shields, and bone golems whose slam you can see coming. Three great ones rule the far country and ride their bounds after dark: the Hollow Baron, Mother Gristle and the Barrow King. A great foe near puts its name and wounds across the top.
- **A familiar.** With the right rite known, a dire wolf, a forest spirit or a bog wraith beaten nearly to death yields, and can be bound (hold **E**). A spell calls it to your side.
- **The old places**: standing stones that wake after dark, rune obelisks, a hedge-witch's hut, a sealed crypt, ruined watchtowers with a beacon to light, burned camps, a ritual clearing, a crossroads shrine that answers a gift of ember, a reliquary behind black knights, caches buried under a wisp, and the great ones' lairs. Each is found as you come near, goes on the corner map, and gives a page of lore.
- **The fog of war.** The country lies under a fog until you, your soldiers, your scouts, a watchtower or a hawk at your shoulder have seen it, on the field and on the corner map; and it is kept with the town.
- **Squads that read the fight.** Your soldiers step out of a strike that is marked on the ground (the better drilled, the surer), and a drilled squad goes first for whoever is cursed, stunned or casting, and peels whoever is at your archers, your medics or you. After dark one in each squad carries a lantern, and the enemy's archers aim at it.
- **The night is darker and stranger**: mist on the marshes, fireflies in the pinewoods, ash over the borderlands, a glow in the old stones, and the regions have new names: misty pinewoods, windswept moors, cursed marshes, ancient highlands, the ruined borderlands.
- A town from before all this keeps everything it had, and wakes with the old places in its country and the fog drawn back from wherever it had already been.

## How it answers you

- **Blows you can feel.** Numbers jump off whoever is struck and drift away, kept clear of each other so that two blows read as two. The heavy third blow, one from behind and the last stop everything for a heartbeat and come up big, and someone who falls leaves a puff of dust.
- **A press a moment early still counts.** A blow clicked while the last is still going comes the moment it can, and a roll pressed in the middle of a blow comes the moment the blow lands.
- **The view runs ahead** of the way you go, and eases back when you stop.
- **Things fly.** Chips off a log or a rock at every stroke of a tool, dust behind a run or a roll, knocks and dust round a building going up and a cloud when it is done, and embers off the hearth, glowing over the night.
- **Bars that tell you things.** A store along the top lights up green or red for a moment when it changes, with by how much. The life bar holds what a blow took, pale, before it drains away, and flashes green for a salve. The breath bar flashes red when you ask for more than you have, the pack row when your pack is full, and badly hurt, the edges of the screen redden. Holding **E**, the line under what you are doing fills as the work goes.
- **CALM** screen motion leaves out the stops and keeps the red edge still.
- **Fixed on small and narrow windows**: the bar of orders in the command view takes as many rows as it needs to stand clear of your own bars, with its help over it; word of a deed keeps clear of the news; a window half a big screen across draws its panels at a size that fits; the war table, under 1200 across, lays out in two columns under the board, so that the other wardens and the news are not lost; the realm's list of hearths gives up rows so that the hearth chosen from it fits; and a label too long for its room is cut at a whole word and ends *..*.
- **Fixed on phones**: the day's speed buttons step aside for **CLOSE** while a panel is open, and with the phone held upright the stores along the top wrap short of it.
- **Fixed elsewhere**: the people roll's columns no longer run together; the realm's call-out buttons fit their words; the same shout from three squads at once is heard once; the war table says *click* on a computer, and no name on it is hidden under the mark of a place; a band sent far across the country that finds water or rock across its way no longer stops where it is, half way there: it looks for the long way round; and a country is never made without outlaws in it (one in a hundred had no camp at all, and so nothing to raid or burn and nobody on the roads): there are always at least two camps.

## A living village

- **A street that grows.** The square is relaid at a great fire and widened at a high beacon, a market is paved beside it, and the cobbles run out along the street as the fire grows (all of it once the council knows *cobbled streets*). Paths are worn to the yards, with stones in them as the yards are raised, and every door has its step.
- **Lamps, and someone to light them.** Lamps along both sides of the street. At dusk the lamplighter lights them one by one, and in the morning they go out a few at a time.
- **Things that stand about**: benches, a cookfire, signposts, trees, fences that turn to stone, two market stalls, a fountain, a notice board once the realm is open, and bunting for a festival.
- **People who are nobody's workers.** Children at play in the street (more as the homes are raised), stallkeepers, a night watch once there is a tower or a wall, and carters bringing the realm's goods up to the store. **E** talks to any of them. The notice board opens the realm's talk, and a stall its market.
- **Your own people at their ease.** They stop to talk, look over the stalls, wave as you go by, sit by the fire in the evening, cheer what is built, and dance round the fire when it is raised.
- **A picture for every level.** The upper levels of every building are drawn anew: the stone house and the manor, the warehouse and the vault, the timber lodge and the foresters' hall, the quarry and the deep quarry, the steelworks and the ember forge, the stone barracks and the war college, the ballista tower, the infirmary and the house of mending, the inn and the feast hall, and the beastmasters' lodge. Fenced fields have their fence, and watered fields their ditch.
- None of it is saved: it is worked out from the town whenever it is wanted.

## The realm beyond the hills

- **The realm.** Once the fire is a campfire, the rest of the realm opens beyond the hills: twenty-two other hearths, each with a warden and a temper of its own. **All of them are played by the game, for your town alone**: there are no other players and no server, and the realm says so wherever it is shown. **R** opens its book (**REALM** at the side, and on a phone).
- **Its talk**: trade calls, boasts, news of wars, and what the wardens make of you, in the book and, on a computer, at the foot of the screen. Call out yourself, and somebody answers.
- **The roll** of every hearth, and a season every seven days whose best three are named and paid.
- **Four great houses**, each with a creed of its own (raids, trade, renown, drill). Swear to one from a great fire, give to its chest and rise in it. Houses go to war, and a war is won by raids.
- **The market**: prices that move, the wardens' offers, three offers of your own, and an auction block for relics, crystal, steel, a sellsword and an old war banner. It is paid for in **silver**, new along the top of the screen.
- **The hearths**: send an envoy, buy a hearth's wares, or send squads to raid it (the fight is weighed, as at the war table). A warden you rob may pay a warden of your own country to ride against you.
- While the page is shut, the realm works out a day of its own for every four hours (at most a week of them), and tells you what came of them.

## Soldiers who learn

- **Drill, from a rabble to war-wise.** Each squad has a drill, I to IV, learned at the barracks one squad at a time while it keeps the town. A rabble charges whoever is nearest. A drilled squad chooses its foes, sets its pikes against a charge and puts its shields up under arrows. A disciplined one keeps its line (and a line blocks better), its bows step back from a blade and shoot as they go, its hurt step back to mend, and it falls back in order instead of running. A war-wise squad fights as one: a shield wall against arrows, volleys at one mark, pikes set together, two to stand over anyone who falls, and the enemy's captain marked.
- **The bands that come against you are drilled too**, and the stronger the band, the better it fights.
- **The armoury.** Iron, steel and ember-forged arms, and mail, plate and ember plate, for every soldier at once. They are drawn in what they wear.
- **The arts of rank.** At veteran and at champion each arm learns something of its own: the blade's riposte, the pike's long reach, the bow's two arrows, the axe's whirlwind, the scout's slipperiness, the medic's quick hands. Veterans and champions wear their marks over their heads in a fight.
- **The medic**, a sixth kind of soldier, for a town with a healer: binds the worst hurt, and gets the fallen back on their feet before their time runs out.
- **The army's page** in the town book (**T**, or **THE ARMY** on the barracks card): every squad's drill and the next, the armoury, and what each rank teaches.
- Shields now really do go up when arrows fall on a squad (they were meant to, and did not).
- The warden's steel sword and plate are made of steel now. A greyed button that waits on the undying fire no longer says "needs a THE UNDYING FIRE".

## A deeper town, and a new face on it

- **New things to keep, and chains to make them.** Raw ore, worked-up **planks**, **blocks**, iron and **steel**, and the rare **ember**, **crystal** and **relics**. A sawmill saws wood into planks, a stoneworks dresses stone into blocks, a forge smelts ore into iron, and an armoury tempers iron into steel. Workshops take what they need from the store by themselves, never the fire's wood, and say so when they stand idle.
- **Eight town levels.** The fire goes past the undying fire to the **CROWN OF EMBERS** and **THE SUNHEARTH**. From the high beacon up, each wants better stuff, a bigger council hall, and at the top things only the council can learn.
- **Every building goes higher.** Homes to manors, stores to vaults, forges to an ember forge, barracks to a war college, and the rest. The new ones: a **mine**, a **sawmill**, a **stoneworks** and the **council hall**.
- **The council.** Eighteen things to learn in three branches (the trades, the town, the road), one at a time: better yards and workshops, bigger stores, more beds, faster roads, the whole map, steel, crystal, and the rite for the last fire.
- **Deeds and renown.** Twenty-six deeds, from the first light to the Sunhearth. Each is told once and pays in renown and goods.
- **Your own tools.** Flint, iron, steel and crystal-edged: each set brings more home from every place, quicker. Steel tools cut the crystal that grows far out in the crags and the ash.
- **The town book (T).** Every store and its chain, the council's page, and the deeds.
- **A new face.** Every screen of the town is redrawn in bronze and iron: a top bar with the fire, every store and the day; framed cards with level pips, what the next level would do, and costs in red where you are short; a tip for anything you point at, saying why a greyed button cannot be pressed; notices for deeds and learning; the forge's **ARMS** face; a short card for ground the fire does not reach, with the level that lights it. It is laid out afresh for a phone held either way.
- Foraging in the crags now brings home ore, and a mine you hold sends ore: the forge makes iron of it.

## The Hearth, from above

- **Everything is seen from above now.** The town, the country and every fight are one continuous place that you walk with **W A S D**: no more going from a plan down into a side-on street. *The Hearth* is rewritten for it.
- **A country, not a road.** Fifteen stretches of land round your vale, different for every town: woods, moors, fens, crags and ash lands, with wolf dens, boar wallows, bears' caves, barrows, ruins, outlaw camps, old mines and springs in them. What you have not seen lies dark on the map.
- **Your own hands.** Strike in threes (the third blow is the heavy one), guard, roll, run. Salves from the hearth, fire pots and better arms from the forge. Fall, and you wake by the fire with your pack lying where you dropped it.
- **Five kinds of soldier.** Blades, pikes and bows, and now **axes** (through shields, gates and anything big) and **scouts** (quick, far-sighted, unseen in a wood).
- **Formations and tactics.** Line, wedge, ring and loose order. The order wheel (hold **Q**) has follow, hold, charge, **flank**, fall back, strike that one, rally. **Tab** is a command view from above that slows the day: choose squads, click where they go.
- **Enemies that think.** War bands form a line when they see you, skirmish with their bows, send their quick ones round your side, and fall back in order when it costs too much. Wolves circle and dart in from behind. Boars and bears leave you alone until you crowd them. Husks have no fear and no plan.
- **The war table (M).** The whole country on one board. Send a squad, or the pack, without you: to scout, forage, hunt, raid, burn or take. Each arm is worth more at what it is good at, and the card tells you the odds before you send anyone.
- **Three other wardens**, made afresh for every town, each with a name, a hall and a temper (bold, wary, sly or cruel). They grow, raid each other, clear places, send riders with terms, hold grudges, and come for you in five different ways. Take all three halls and the country is yours.
- **Beasts.** Clear a den yourself and a young one can be carried home to a **kennel**: hounds, boars, bears, and hawks called down at a spring. Keep one at your heel, run others as a pack that takes orders like a squad, train them, and each learns a trick of its own.
- **Places that live.** A cleared den, camp or ruin is lived in again after some days. A claimed mine sends iron home each morning, and a taken hall sends carts.
- **Better pictures.** New ground, trees, water and crags; new buildings for the places of the country; every soldier, raider and beast drawn from above with their own arms.
- **On a phone or tablet** it is all there: a stick, **STRIKE**, **GUARD**, **ROLL**, **RUN** and **USE**; touch a squad's row for its orders; **COMMAND** and **WAR TABLE** under the map.

## The Hearth, as it first was

*(This is how the Hearth began. It was side-on in the street then, and has since been remade from above: see the entry before this one.)*


- **The page opens on a town, not a home page.** A ring of cold stones beside the old road, and nothing else. Scavenge what the dark left along the road, strike the spark, and build: homes, stores, woodcutters, fields, stonecutters, a forge, a barracks, watchtowers, a healer, a tavern. *The Hearth* is its chapter.
- **From above, and from the street.** **Tab** goes between the plan of the town and the street itself. It is one town at one moment: nothing stops while you change.
- **The fire is the town.** Six fires, from a spark to the undying fire. Each takes in one more plot on each side of the road.
- **People.** Wanderers come to a fire with a free bed. Workplaces take the hands they need. The rest build with you, carry water, go out along the road in a party, or take up arms.
- **An army you command.** Blades, pikes and bows in three squads. Hold **Z** for the order wheel: follow me, hold here, charge, fall back, strike that one, rally. From above, each squad has a card of its own.
- **Soldiers who can fight.** They hold a line, put shields up against arrows, answer whoever shoots at them, step back to mend, and come for whoever is on you. They earn ranks. A squad's heart can break, and be rallied.
- **Down is not dead.** A soldier who falls lies there while the fight goes on. Hold that ground, or carry them out (**F**), and they live. Bind a hurt soldier's wounds between fights.
- **Emberkin.** Companions kindled out of the hearth itself, for ember. They go where you go.
- **Raids.** Two other wardens hold fires out along the road (the game plays them). Probes, assaults behind a captain, both roads at once, thieves, fire-raisers, by day or by night. A horn sounds first, and a watchtower tells you what is coming.
- **Gates, towers, buckets.** Close a road with a gate, put an archer up high, beat a fire out yourself or send a bucket line.
- **The telling of it.** After a raid a card says who came, who of yours was carried home, who died, who earned a rank, and what it cost.
- **Their camps.** Break a warden's raids and you can march on their camp, put out their fire and light your own. Carts come in from it every morning.
- **On a phone or tablet.** From above there is only the plan: tap a plot, slide along the road, **+** and **-** to come closer. In the street an **ORDERS** button opens the orders under your finger.
- **Fixed:** in endless worlds, anything that finds its own way (the bots, the echoes, and now soldiers) could not plan a path through the eastern half of the world. It can now.

## Further out

- **Home is safe; the road is not.** Round Hearthhold nothing hunts by day, and little comes by night. Every step further out the nights grow darker, your own light smaller and what lives there older: packs of **ash wolves** that come from both sides, something that only moves while your back is turned, elders with names, ambushes. A torch lights the ground round you, and no further.
- **The lamps.** Lit lamps line the road near home, and nothing is born within a dozen paces of one. Further out the posts stand cold (a torch relights one), then broken, then there are none.
- **THE DARK.** Forging a world asks how dark it is: **GENTLE**, **TRUE** or **CRUEL**, the same setting as the difficulty.
- **The ash you leave.** On TRUE and CRUEL, die out past the lamps (or in a guardian's fight, or in another world) and what you carried to build with waits in a heap of ash where you fell. Go back for it.
- **Weapons are earned.** Each metal now forges three weapons, from three different families, for about twice the bars. Some rows of the anvil bear a guardian's mark until that guardian has fallen. Every other weapon is found: on the elders far out, in the chests of old places, deeper in the other worlds. A few exist only once in a world.
- **Each weapon its own.** Every metal has its own shape, colours and trail, and every kind of weapon does one thing the others do not (hover over it, or hold your finger on it, to see what). A bow loosed on the glint strikes harder.
- **Old places.** In worlds forged from now on, things stand along the road and far past it that someone left there. What they mean is yours to work out.
- **The guardians are real fights.** More health, a temper when they are hurt, sealed ground, company, and new moves. Every blow shows itself first: read it, stop swinging, and step out of it. Vesper no longer flinches from light blows once hers has begun.
- **The other worlds are easier to find.** At night, look to the horizon. Near a way through, the compass trembles, and things from the other side wander out. The Furnace Gate's sockets light one by one. Inside, each world is quiet by its rift and darker the further you go, and something waits at each end.
- **Old worlds** keep every hill where it was. The old places and the new gates come only in worlds forged from now on, and the other worlds' new places only in the ones you have not yet entered. The weapons, the dark and the guardians are the same everywhere.
- Old and new versions cannot play together.

## Greener, wilder worlds

- **Settings** at the top right of the home page hold every switch: sound (now remembered), attack names, controls, difficulty, crafting, effects, screen motion and FPS mode. The menu's SETTINGS tab has the same ones.
- **Less text.** The lines that only said what a button does are gone, from the home page to the pack. The game no longer prints HASTY, RUSHED, CRISP or JAMMED over your blows, and **ATTACK NAMES: OFF** hides the name of every attack you land. A line under a button now only says why it is off.
- **The journal is gone.** The lead at the top right says what to try next; click it for the next lead.
- **Doors hold.** A closed door is a wall: walking into it no longer opens it. Right-click it within a few paces, or press **F** near it, from either side.
- **Sleep only at night.** It heals more the more you are hurt, 40 at most, and only once a night (the village fire is the same). By day a bed only marks where you wake.
- **Weight steadies you.** The more you carry and wear, the less a blow throws you.
- **Fewer weapon kinds.** Claws, sai, glaives, chain whips and longswords are gone; one you had becomes daggers, a spear, nunchaku or a sword of the same metal.
- **Weapons do what they say.** A weapon that bleeds now bleeds on every blow, and poison, frost and fire take hold every time, from arrows and thrown weapons too. Poison bubbles green and bleeding drips red, and their numbers are those colours. Weapons that say they stagger, do.
- **The trident is thrown.** Hold the right button with a spear, trident or halberd and the weapon itself flies, then comes back to your hand.
- **Plants.** Dig the ground out from under a plant and it comes loose with what it gives. New worlds grow wild potatoes, wild onions, frostmint and emberleaf; **stinging nettles** and **cactus** hurt to brush past; **nightshade** looks like supper and is poison.
- **The ferns, tufts and mushrooms in front of the ground are plants too**, in every world. Click one with empty hands, or swing a tool at it, to pick it (it is outlined when it is in reach): a fern gives **fiddleheads**, a tuft fibre, a mushroom a morel, glass shards stillglass (and the plants of the other worlds give ash, cinders, spores or prism dust). Dig or blow out the ground under one and it comes loose with the same. A picked plant leaves a little hollow in the turf, and stays picked. A block set on top of one hides it until the block goes.
- **Cooking.** Baked potatoes, roast pork and fowl, fried eggs, fried fiddleheads, herb roast, frostmint tea, nettle soup, potato soup, hen stew, ember skewers, cactus stew, a wild salad, pork pie and potato bake. Nightshade makes a venom coat.
- **Wild game.** Wild pigs graze the green lands (and root about by night too), and willow hens roam the moor and the Mosswood too. Hares no longer have the green lands to themselves.
- **The land's creatures come and go.** Its animals have room of their own beside its foes, so a husk or two about no longer keeps the pigs, hens, deer and hares away (nor they the husks). They come out just past the edge of what you can see, and what has been about a while goes on its way once it is out of sight, so you meet more creatures, and more kinds, even staying in one place. Elders stay.
- **The ash adder** lies in long grass, thorn and sand. Its bite poisons you for a long while and turns your stomach: the screen sways and goes green at the edges. Frostmint tea, nettle soup or an antidote settle it (**SCREEN MOTION: CALM** keeps the screen still).
- **Weather you feel.** **Hail** hurts out in the open. Rain gathers and runs down the screen. In snow the cold builds until it hurts, with frost at the screen's edges.
- **New worlds** (made from now on; your old worlds keep every hill where it was):
  - **Mostly green.** The moor, the Mosswood and the Willowmere grow green turf and grass. The cold glass of the Reach and the hot lands come round less often, each as wide as before.
  - **A fourth face for every land:** THE GREENWOOD, THE DEEPWOOD, THE WILLOW TANGLE and THE BLACKTHORN THICKET (trees shoulder to shoulder), THE FROST FOREST (a forest in the glass), THE DROWNED WOOD, THE CACTUS FLATS (cactus and not one tree), THE RUST GROVE and THE CINDER WOOD.
  - **The story's places move.** The Warden's crater, the mirror, the mine and the gate, the old watch with the Waker's Blade, the broken spire and the sky altar are laid out by the seed: which side, and how far, change from world to world.
  - **Sky islands** hold a sky shrine, a nest, a cache of sky-glass weapons, a glider left behind, a garden of glass, or nothing but wind.

## Faster fights

- **The quickening.** Blows struck on the glint now **quicken**: each crisp one after a hit makes the next come sooner, up to five steps (a thin bar under your embers). Five start **DRUMFIRE**, about a second when timing lets go and quick presses **stoke** every blow; end it with a heavy **CRASH**. One press too soon is only **HASTY** (out of time, a step slower); hammering is still **RUSHED**. Press while a blow throws you to **shake it off** sooner. Computer fighters play the same way, as far as their skill allows. Between people a blow that did not bite now lands soft, as it does on an echo, and a friend's blows on a hollow hit as hard as the host's. Letting go of the left button no longer drops a heavy blow you are charging with the right. Old and new versions cannot play together.

## Two versions made into one

This version joins two that had grown apart. One had the Trials, the four worlds past the floors and fighting by the beat. The other had accounts, touch controls and weather you can feel. Now they are one game.

**Kept as it was, from the entry below:** the home screen, the look, fighting by the beat, the Ashfall Trials with their perks, amps and relics, parties, traits, moods, seasons, curios and the worlds past the floors.

**Brought in from the other side:**

- **Accounts and hats.** The game opens on a sign-in board. Make an account (a name and a password, kept in this browser) and your worlds are yours alone. Worlds from before go to the first account. Pick a look and a **hat**, and change them later with **CHANGE LOOK**. See *Start here: Signing in*.
- **Phones and tablets.** Touch controls appear by themselves: a stick, **JUMP**, **DASH** (the dodge), **USE**, **LIGHT** and **HEAVY**, with buttons for the pack, the map, a quick heal, the menu and chat. The beat is the same under a thumb. See *Controls: On a phone or tablet*.
- **You keep your run.** Hold a direction through a blow or a dodge and you keep most of your pace instead of stopping dead. Hands off, you glide to a stop. A blow thrown from standing is exactly as it was.
- **Weather is felt.** Rain and snow slow you in the open and make the ground slick, snow and ash steal your breath, and creatures see less far in rain and fog. A roof, a ledge or a cave shelters you from all of it.
- **A thunderstorm has a wind.** It blows the way the rain leans: arrows and thrown things drift on it, and a run with it is quicker than one against it. Lightning likes a tall tree, and a struck tree often comes down.
- **Six creatures of the weather:** the puddling, the stormcaller, the galewisp, the mistwraith, the rimefang and the dustmaw. Each comes out only in its own weather and goes when it does.
- **Fire clings:** a flask broken against a wall or under a roof also burns there, in small moving flames, and one that bursts high in the air rains burning drops. Rain puts these small flames out sooner, and a bolt of lightning can start one. A flask's strip of burning ground is just as it was.
- **Eating takes a moment**, and a blow interrupts it (you keep the food).
- **Brews.** Quickstep at a cauldron, Emberheart at a **Brewer's Stand**, and at a **Moon Cauldron** the Doublesoul Draught, which calls a mirror of you to fight at your side. And a new meal, the Willow Omelet. See *How to play: Eating and brews*.
- **Two new lands** in worlds you forge from now on: the **Mosswood** (deep green, oaks, moss deer) and the **Willowmere** (reeds, still water, willows, willow hens). Worlds made before keep their land exactly as it was.
- **Worlds you already have keep their land.** A world made in the earlier version of this game (the one with accounts and hats) opens on exactly the land it was made with, its Mosswood and Willowmere included, so everything you built, dug and placed is where you left it. Such a world does not have the gates past the floors, the observatory or the other surface wonders: a world forged now has them all.
- **A third arena for the Ashfall: THE WILDS.** Thirty-two fall from the sky with nothing, over an island 3,500 paces wide with caves beneath it. Dig, gather, make your weapons, make pacts. It pays **souls** and **coins** for the **soul wheel** and the **shop**, where skins and hats are won and worn. See *The Ashfall Trials: A third arena*.
- **Armour at the Workbench.** Every piece of armour is now made at the Workbench, for fewer materials and with no anvil of its rank close by. An Armourer's Stand in an old world stays where it is.
- **FPS MODE** in the menu (**Esc**): no particles and a barer HUD, with an aiming cross, for a cleaner and smoother view. The game stays side-on. See *Controls: The menu*.
- **Ropes, ladders and vines** no longer snag your shoulder or catch you again when you leap off, in every world.
- **Dead bushes** give a little fibre as well as sticks, in every world.
- A frame that goes wrong no longer stops the game.
- **This version can't play with older ones, so send your friends the new files.**

**And new in this one: the echoes think.** They find a real way to where they are going (over walls, across gaps, up to a chest above the ground, round what they cannot climb, never into slag), run to somewhere safe instead of just away, pick the fights they can win, and keep the beat as well as their skill allows. The echoes of the Wilds find their way too, and dig one where there is none. See *The Ashfall Trials: The echoes*.

## Worlds with a character of their own, the Trials' own kit, parties, a new look

- **No two worlds alike.** Every world you forge now has **three traits** from its seed (one for its land, one for its life, one for its sky: *cragged, feral, twin moons*; *drowned, quiet days, long nights*...). The forge screen shows them, with a **ROLL** button for another seed. See *How to play: No two worlds alike*.
- **Lands have moods.** A moor may be burnt black or open meadow lit by glowcaps; the Reach has its Glass Spires and its White Quiet. Each mood has its own ground, plants, creatures and name.
- **A year of four seasons** (three days each: Kindling, Highsun, Emberfall, Ashrest), with **rain and snow**, stalks that turn with the season, and different rules in each.
- **Curios on the road:** milestones that point the way, a Waker's Rest that teaches a weapon, ember springs, the Singing Stones (a little puzzle in rhythm), buried caches, a hermit's notes, the Ribs.
- **Fighting goes further.** A heavy blow on a broken guard is a **SUNDER**. The blow after a clash is your **ANSWER**. Let a charged blow go on the flash for a **PERFECT RELEASE**. **Warded** foes carry shields that turn plain blows from the front. **Elder** creatures in some worlds. Mashing now costs stamina too. Each kind of weapon keeps the beat its own way.
- **Damage was rebalanced.** Kinds of weapon now sit in one band (the slowest hit hardest, the longest least, and none is twice another). **Tools no longer out-hit swords** in the late worlds: a tapped tool does half what a sword of its metal does, at every tier.
- **The Ashfall Trials have their own kit:** fourteen **perks** (choose one on the plinth and one each dawn), ten **amps** to fit to your weapons, six **relic** weapons, a second arena (**Ember Peak**, where slag rises instead of ash closing), match titles and a career record.
- **Parties.** Make a party with friends, then take the whole party into someone else's open match, or open yours to others. Friends land on one team. See *The Ashfall Trials: Parties*.
- **A new look.** Fires, pods, embers and blades **glow**. Each land, mood, season and kind of weather tints the air. **Mist** in the morning. Every world has **its own stars and constellations**, stars fall, the low sun throws rays, some worlds have a second moon. Your Waker trails **embers at a run**, brighter in tempo; a blow in time leaves a gold trail, a crisp one a white one, a rushed one a dull one; the view jolts with a hit. **FX: PLAIN** in the menu turns the costly parts off.
- Worlds made before this keep their land exactly as it was (no traits, moods or curios), and get the seasons, the weather and the new look. **This version can't play with older ones, so send your friends the new files.**

## Fighting by the beat, the Ashfall Trials, four new worlds, a new home screen

- **Fighting was rebuilt around timing.** Your weapon glints after each blow: strike on the glint and the chain goes on; strike before it and the blow is RUSHED (weak, slow, open). Blows in time build **tempo** (five embers), which a heavy blow spends, up to a CRESCENDO. Clean hits (the sweet spot of each weapon), CLASHES (your swing meeting theirs), guards that BREAK, and being CAUGHT in your wind-up all matter now. Mashing the button loses to a steady hand, and holding it down no longer attacks. Echoes and rivals fight by the same rules. See *How to play: Fighting*.
- **The battle royale is now the Ashfall Trials:** a survival match of up to fourteen minutes. Plinths round the Hearth and a horn; hunger and berries; scrap and camp anvils; the crowd's favor and sponsor gifts; three nights with Hollow Ones and the roll of the fallen; two supply drops; a feast; and the ashfall closing on the Hearth. Play **solo, duos or trios**, and rekindle a fallen teammate.
- **Four new worlds past the three floors:** the Long Winter, the Stopped Hour, the Stormhead and the Outside, each with three lands, its own danger, a better forge, its own steel and weapons, new arts, and a guardian. Every guardian's fragments forge the **Dawnring**, which calls the last guardian of all. The story now has an ending.
- **The surface matters:** sunstone by day, skyiron from craters, sunbloom and moonpetal, skyfeathers, sun shrines, observatories, thunderstorms, lightning rods and storm glass. The four gates are all above ground.
- **Guardians are harder to wake and harder to beat:** each offering needs things from several worlds and from the surface; guardians have more health, a guard, and a rage. Lands are wider, and forts and castles are rarer.
- **A new home screen:** three boards (ALONE, WITH FRIENDS, THE ARENAS), a CONTINUE button for your last world, sound, difficulty and controls on the front page, and HOW TO PLAY.
- **The FFA Arcade has ten combat modes**, each with its own arena, weapon kit and saved stats. Quick play starts with three echo bots; private matches use a join code. Crystal PvP resets its arena every ten minutes.
- **Playing together is steadier:** when two players change the same spot at the same moment the host now settles it for everyone (this was the cause of worlds drifting apart); friends see a guardian's lightning and fire pillars. This version can't play with older ones, so send your friends the new files.

## Benches, trinkets, guardians and a bigger world

- **Ten benches, each with one job:** the Workbench, a new **Carpenter's Table**, the Anvil, a new **Armourer's Stand**, a new **Tinker's Table**, a new **Jeweller's Bench**, a new **Hearth Oven**, the Cauldron, a new **Offering Altar** and the Mason's Bench, plus the workshops for materials. Crafting by hand from your pack is still there.
- **The recipe book (B):** every bench, what it is for, how to build it and everything it makes. Every item says where it is made, and long bench lists have **SHOW** and **CAN MAKE** buttons.
- **About 90 new things to make:** trinkets, meals, furniture, storage, traps, lamps, gadgets and building blocks.
- **Trinkets** you wear in trinket slots (two to start, up to six), and **meals** that give a boon for a few minutes.
- **Things to place that do something:** beds that rest you (cosy with a table, a chair and a light), planters, beehives, fountains, braziers, crates, barrels and strongboxes, signposts on your map, a weapon rack, spike traps, snares, the ember ballista and a warning bell.
- **The guardians need offerings.** No guardian wakes by chance any more: each needs an offering made at the Offering Altar from things you gather and a sigil or relic from the guardian before it. The Iron Anvil needs a Warden's Sigil. Each guardian leaves a trophy trinket, and the first four open trinket slots. The Pale Shepherd only walks an Ember Moon you called.
- **Fighting styles you learn.** Each weapon family starts with its basics and teaches you more forms as you use it (FOOTWORK, FLOW, MASTERY). Attacks set each other up: sweeps knock down for a CRUSH, launches for a JUGGLE and a SPIKE, lunges open a foe for a BREAK, thrusts SKEWER a held foe, and light blows build RHYTHM. A perfect dodge opens four different counters, and the better weapons hide **arts** that you unlock by using them (hold the right mouse button).
- **A bigger world:** a wider view so your Waker is smaller on screen, a steadier walking pace, lands about twice as wide with taller hills, and creatures that come from beyond the edge of the screen. Worlds made before keep their old lands.
- **Playing together:** friends start with nothing on their first visit; hosting from Emberwake.html in a browser works as well as from the app (the game keeps the connection alive in a background tab, and catches up if the browser slows it); the title screen shows the version, and the game says clearly when two versions meet. This version can't play with older ones, so send your friends the new file.

## A tidy folder

- Everything is in one folder: the app, the HTML file, this guide, and **Source** with the game's code in clearly named parts.
- This guide, with pictures, replaces the long README.
- One command builds everything from the source (see **Source/README.md**), and the tests now run on any computer.

## Playing together, anywhere

- Works on any internet connection: more message boards (three on the web's own port), and the **relay** when a network won't allow a direct line. It switches over by itself if a line breaks, and back again when a direct line comes up.
- A friend whose internet drops out gets back in by themselves.
- A world keeps its game code from one time to the next, and the join screen remembers the last code.
- **GO TO** a friend, friends on the map and minimap, and arrows at the screen edge pointing to friends out of sight.
- **PLAY TOGETHER** shows how each friend is connected and how quick the line is.
- The world keeps running when someone switches to another window, and their Waker rests safely meanwhile (the Mac app keeps running when hidden too).
- Fixes: doors no longer shut on a friend standing in them; explosions hurt everyone nearby and hit creatures once; a newly placed campfire or kiln is the same for everyone; chests and fires are used one person at a time, so nothing is doubled or lost; a friend joining while others moved no longer sees a frozen, nameless Waker; closing the window tells friends at once.

## Game codes, easier packs and crafting

- **Game codes:** six letters and numbers instead of long codes to copy back and forth (the long codes are still there as a backup).
- Taking things out of your pack works properly: drag stacks, drag one out to drop it, shift-click between the hotbar and the pack, **G** to drop; chests have **TAKE ALL** and **STORE ALL**.
- **Crafting: SIMPLE**: click what you want and it's made, with each ingredient shown as what you have against what it needs. The station games are still there as **HANDS-ON**.
- A calmer pace: fewer and quieter messages, softer screen shake, plainer chests near the start, and slower mastery.

## The Ashfall

- A battle royale on its own island: leap from the Ember Barge, loot chests, outlast the closing ashfall. Play with echoes, with friends by game code, or online on claude.ai.

## Before that

- The other worlds (Cinderdeep, the Rootdark, the Glass Expanse) with their guardians, weathers and keys.
- Places to find: hamlets, forts, castles, pyramids, temples, the Sunken Halls and more.
- Playing together with friends (first with long invite codes).
- The Mac app.
- Simple controls and the difficulty settings.
