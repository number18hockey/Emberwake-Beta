// ============================================================
//  BALANCE_CONFIG: the numbers the game is tuned by, kept in one place, first of everything, so that how big, how far
//  and how fast are changed here and nowhere else. Plain numbers only: nothing here calls anything.
//  Each section says which part of the game reads it. A number lives here once something reads it, and each part of
//  the game brings its own numbers under this roof as it is reworked.
// ============================================================
const BALANCE_CONFIG = {
  // ---- the country about the town (16-hearth/10-country.js, 31-wild-places.js, 41-castles.js) ----
  world: {
    // how many regions across and deep the country is, by its version: a world keeps the version it was begun with (1,
    // five by three, for every world begun before the country grew; 2, seven by five, for every world begun since). The
    // town stands in the middle region; each ring of regions about it is wilder than the one inside it
    grids: { 1: [5, 3], 2: [7, 5] },
    now: 2,
    // the lands of each ring (in the order they are shuffled from): ring 1, ring 2 and, in a country with one, ring 3,
    // the far borderlands. The first worlds' are kept exactly, so that they are made as they always were
    lands: {
      1: [['wood', 'moor', 'fen', 'wood', 'crag', 'moor', 'wood', 'fen'], ['ash', 'crag', 'moor', 'ash', 'wood', 'fen']],
      2: [['wood', 'moor', 'fen', 'wood', 'crag', 'moor', 'wood', 'fen'],
          ['ash', 'crag', 'moor', 'wood', 'fen', 'crag', 'moor', 'wood', 'fen', 'wood', 'moor', 'crag', 'ash', 'fen', 'wood', 'moor'],
          ['ash', 'ash', 'crag', 'crag', 'fen', 'fen', 'moor', 'ash', 'crag', 'wood']]
    },
    // in a country of the second kind: a third river; ridges of rock along the high ground (how many in each region of
    // crag, and of moor or ash past the first ring; how high its spine stands, rock being 1.5, and how wide), and glades in the woods
    // (how many in each region of wood, how wide, and one in so many with a pool in it)
    rivers: 3,
    ridges: { crag: 2, moor: 1, ash: 1, rise: 2.4, wide: [50, 76], legs: [4, 6], leg: [150, 260] },
    glades: { n: 2, r: [64, 112], pool: 3 },
    // the halls of the other wardens: in which rings they stand (one in each), and how far a band out of one may look
    // for its way to the town (the way-finder's budget, in squares of ground)
    halls: [3, 2, 1],
    // the wild places of a country of the second kind, how many of each (the first kind keeps its old few: four
    // obelisks and caches, two towers and camps, one of the rest). The three lairs stand in its far ring
    wild: { obelisk: 6, hut: 2, crypt: 2, tower: 3, camp: 4, clearing: 3, cross: 2, shrine: 2, cache: 7 },
    raidSearch: { 1: 60000, 2: 160000 }
  },
  // ---- the sanctuary about the cold hearth (16-hearth/48-sanctuary.js) ----
  sanctuary: {
    // where each is looked for, out from the hearth: across (toward the nearest outlaws' camp, or away from it where it
    // is less than 0) and down the screen (the road runs at 184)
    at: { sign: 900, oldfire: 372, watch: 1080, watchY: 40, smithy: -960, smithyY: 290, runes: 140, runesY: 560 },
    brazier: { wood: 4, fire: 2 },                          // relighting the cold brazier: the wood, and the hearth's level it waits for
    watch: { wood: 14, stone: 8, see: 1300, spot: 1700 },   // repairing the watchtower; how far it shows the country, and sees a raid
    smithy: { wood: 10, stone: 12 },                        // repairing the forge
    smelt: { ore: 2, wood: 1, iron: 1, hold: 50 },          // one smelting at it: what it takes and gives, and how long it is held
    runes: { ess: 20, bless: 30 },                          // essence with the first rune, and with each day's blessing (which also mends)
    timber: 8,                                              // the stacked timber at the woodsman's block
    grove: { r: 190, logs: 4 },                             // the old timber: how wide, and how many fallen logs lie at its edge
    ore: 3,                                                 // ore lying at the outcrop's foot
    sign: 520,                                              // how much of the country about the camp the signpost shows
    scout: 420                                              // how near the palisade you must come to have scouted it
  },
  // ---- out on the roads: something met every little while, and the waystones (16-hearth/49-wayside.js) ----
  // A walk along a road is about 100 pixels a second (a run, 130; through thick wood, 50)
  travel: {
    // the rule: out in the country, something worth stopping for comes along at least every gap[0]..gap[1] seconds
    gap: [15, 20],
    // what stands by the roads, laid out with the country: one every every[0]..every[1] pixels of road, off[0]..off[1]
    // pixels out from the road's edge (on either side), never nearer to another than apart, with r of open ground about
    // it, and none within home of the hearth (the town and its sanctuary are there)
    way: { every: [900, 1250], off: [24, 52], apart: 520, r: 40, home: 1000 },
    see: 190,     // how near the warden must come to one to have found it
    renew: 3,     // days until one by the road that has been used holds something again (and something else)
    // which kinds each ring's roads hold, by weight
    kinds: {
      0: { wagon: 3, herbs: 3, vein: 1, rune: 1, traveler: 2 },
      1: { wagon: 3, herbs: 2, vein: 2, rune: 2, shrine: 1, ambush: 2, traveler: 2, patrol: 2 },
      2: { wagon: 2, herbs: 2, vein: 2, rune: 2, shrine: 2, ambush: 2, traveler: 2, patrol: 2 },
      3: { wagon: 2, herbs: 1, vein: 3, rune: 2, shrine: 3, ambush: 2, traveler: 1, patrol: 2 }
    },
    // and how the land changes those weights: herbs grow thick in wood, fen and vale and thin in ash and crag; ore shows in
    // crag, ash and moor and hardly at all in fen and vale
    bio: { herbs: { wood: 1.8, fen: 1.8, vale: 1.8, ash: .3, crag: .3 }, vein: { crag: 1.8, ash: 1.8, moor: 1.8, fen: .4, vale: .4 } },
    // the road's luck: wherever the warden goes and nothing has been met for most of a gap, something is put down ahead,
    // just out of sight (pad pixels past the edge of the view, never nearer than near or further than far), timed so that
    // it is reached inside the gap. Not while the warden stands about (less than move pixels in two seconds), nor within
    // home of the hearth. Going along a road (heading within along, as a cosine, of the road's way) it is put down along
    // the road (its bends followed); crossing a road, or off one, straight on. It aims to be
    // met aim[0]..aim[1] seconds after the last thing (sooner when the warden is slow), so that if the warden goes another
    // way and misses it (it stops being waited for late ticks after it was due, once the warden is away pixels further
    // from it than they came, or once they have gone by it)
    // there is still time for another inside the gap; one missed and long gone (most ticks past due, and far off) is
    // taken back. Never more than cap of them about at once.
    // The kinds it puts down, by ring (no shrine: a shrine is built, it is not happened on)
    luck: {
      pad: 60, near: 220, far: 560, move: 50, home: 900, along: .5, aim: [12, 16], late: 30, away: 70, most: 600, cap: 8,
      fan: [[0, 1], [.45, 1], [-.45, 1], [0, .8], [.9, .9], [-.9, .9]],   // where else to look when straight on is blocked: [turn (radians), share of the distance]
      wide: [[0, 1.25], [.3, .75], [-.3, .75], [.3, 1.25], [-.3, 1.25], [.65, .8], [-.65, .8], [.65, 1.2], [-.65, 1.2], [1, .9], [-1, .9]],   // and failing those
      spare: 150,   // ticks kept in hand: one is timed so that, missed, another put down then still comes inside the gap
      retry: 15,   // ticks before trying again when nothing could be put down
      kinds: {
        0: { wagon: 3, herbs: 3, vein: 1, rune: 2, traveler: 2 },
        1: { wagon: 2, herbs: 2, vein: 2, rune: 2, ambush: 2, traveler: 2, patrol: 2 },
        2: { wagon: 2, herbs: 1, vein: 2, rune: 2, ambush: 3, traveler: 1, patrol: 3 },
        3: { wagon: 1, herbs: 1, vein: 2, rune: 2, ambush: 3, traveler: 1, patrol: 3 }
      }
    },
    // what each gives. [a, b]: from a to b. iron, ore and the like grow by ring (each ring adds ringK of the first number)
    wagon: { wood: [3, 5], food: [2, 4], iron: [1, 2], ember: .3, relics: .15, hold: 50 },
    herbs: { food: [2, 3], root: 1, more: .3, mend: .12, hold: 36 },
    vein: { ore: [4, 6], crystal: .35, ember: [1, 2], hold: 70 },
    rune: { ess: 15, swift: 2400, sight: 900, hold: 40 },
    shrine: { ess: 20, ember: 2, relics: 1, hold: 60, wake: 160 },       // wake: how near it rouses its shades by itself, at night
    ambush: { spring: 120, iron: 2, food: 3, ember: 1, relics: .25, hold: 40 },
    traveler: { food: 3, iron: 2, wolves: .4, come: 240, hold: 60 },  // come: ticks until a freed traveler walks in at your fire
    patrol: { wake: 640, walk: 560, iron: 2, food: 2, gone: 1300, hold: 40 },  // they set out once you are within wake; walk: how far up the road they go; gone: how far off they give it up
    ringK: .5,
    // the waystones: one at the crossroads of each region but the home vale. Lit (its cost from your pack or the store,
    // held hold ticks), a waystone keeps the dark off: no beast, husk or outlaw comes up out of the country within safe
    // pixels of it. Whoever of yours rests within rest pixels mends heal a second; a warden who falls within wake pixels
    // of one wakes by it; its region's roads are quicker underfoot (road times) and lamps are hung along them every lamp
    // pixels; and see pixels of the country about it go on your map
    stone: { cost: { wood: 4, ember: 1 }, hold: 60, safe: 700, rest: 110, heal: 3, wake: 3200, road: 1.25, see: 800, lamp: 240 },
    // travel between them: from a lit waystone, the hearth or a place of yours (within near pixels of it), to another.
    // On the way the day goes on as the road would take it at k times a walk (pace pixels a second), at most most of a day
    fast: { pace: 99, k: 1.5, most: .25, near: 60 }
  },
  // ---- blows you can read, and what works together (16-hearth/50-combat.js) ----
  combat: {
    // a foe's blow is marked on the ground while it winds up, if the wind-up is at least min ticks (a knife's or a bite's
    // is too quick to read). A heavy blow (an axe, a maul) winds up heavy times as long as it would. alpha: how strongly
    // the mark is shaded; col and heavyCol: a cut or a thrust, and a heavy blow or a charge
    tele: { heavy: 1.2, min: 11, alpha: .42, col: '#ffb070', heavyCol: '#ff5a3d' },
    // a shield in the warden's hand: the guard costs guard of the breath it would; an arrow from in front is taken on it
    // (not guarding) arrow of the time
    shield: { guard: .6, arrow: .5 },
    // ignition: a foe cursed or soaked in pitch, set alight, goes up. dmg, and pct of its full health, at once; burn
    // ticks of fire on it and on all of the other side within r pixels; not again on the same one for again ticks
    ignite: { dmg: 14, pct: .12, r: 44, burn: 150, again: 120 },
    // shatter: a chilled foe struck by a heavy blow (an axe, a maul, the last of your string) takes mul times the harm,
    // and reels stun ticks (big ones, big ticks)
    shatter: { mul: 1.8, stun: 40, big: 18 },
    // pitch: how long what WITCH-FIRE OIL leaves on a foe lasts, in ticks
    pitch: 240
  },
  // ---- a siege: a stronghold taken a piece at a time (16-hearth/51-siege.js) ----
  siege: {
    // what each gate takes to break (an axe's blow is its harm, a sword's a fifth of it on stone); inner: a fortress's
    // inner gate. grand: a fortress on the grand plan
    gate: { stockade: 660, fort: 900, castle: 1750, fortress: 2200, grand: 3000, inner: 900 },
    // a tower is stormed after storm ticks of yours at its foot (half that with scaling ladders); while the horn is up
    // its bow waits alarm times as long between shots
    tower: { storm: 240, alarm: .7 },
    // waves out of the barracks (an outlaws' camp: out of its tents) while the horn is up: the first `first` ticks after it,
    // then every `every`; n at a time, at most `most` waves (by the plan), of these kinds in turn. E held hold ticks at
    // the door, with none of theirs within watch pixels, sets them alight
    wave: { first: 480, every: 780, n: { stockade: 2, fort: 2, castle: 3, fortress: 3, grand: 4 }, most: { stockade: 2, fort: 3, castle: 3, fortress: 4, grand: 5 }, kinds: ['shield', 'spear', 'brute', 'archer', 'spear'], hold: 80, watch: 50 },
    // braziers in the yard (how many, by the plan). Lit for them, the bows on the towers see range times as far (all of
    // them lit), and at night with all of them out, dark times; whoever is within r pixels of a lit one mends heal a
    // second and takes nerve heart every half second. E held hold ticks, with none of theirs within watch pixels, puts
    // one out, or lights it again for you
    brazier: { n: { stockade: 2, fort: 2, castle: 4, fortress: 4, grand: 4 }, range: 1.2, dark: .7, r: 70, heal: 2, nerve: 4, hold: 40, watch: 40 },
    // the captain: hp times as hard to kill (by the kind of place), its stages (at these parts of its health), how it
    // rages in the last, and its great blows: how often (ticks), the wind-up, the reach, the harm and the rest
    captain: {
      hp: { fort: 1.8, castle: 2.8, fortress: 3.4 },
      stages: [.66, .33],
      rage: { fast: .8, dm: 1.2, spd: 1.1, often: .6 },
      cleave: { every: 240, wind: 44, r: 44, arc: 1, dmg: 24, kb: 4 },
      charge: { every: 420, wind: 40, len: 150, w: 20, dmg: 26, kb: 3, stun: 26, spd: 5 },
      cry: { every: 600, wind: 52, r: 76, stun: 36, mor: 25, dmg: 10, rally: 360 }
    }
  },
  // ---- the progression curve: how the town's power grows, and the country's against it (16-hearth/7-raids.js, 6-army.js,
  // 15-warden.js, 21-economy.js, 41-castles.js, 1-hearth.js) ----
  // Before these were gathered here, some of them compounded: a raid grew with your own army and with every raid you had
  // won, without end; each stronghold held sent its carts home in full, so every one paid for the next
  econ: {
    // a raid's size: base, and str for each point of the rival's strength, fire for each level of your fire, army for
    // each of your soldiers (up to armyMost of them), won for each raid you have beaten off (up to wonMost), grudge for
    // each of its grudge; never fewer than min or more than most
    raid: { base: 2, str: .7, fire: .4, army: .3, armyMost: 12, won: .15, wonMost: 10, grudge: .5, min: 3, most: 16 },
    // a rival grows day by day (day a day), by beaten when you beat its raid off and by won when its raid gets through,
    // up to most; each of its raiders has hp of its health and dm of its harm more for each point of strength
    rival: { day: .2, beaten: .3, won: 1, most: 12, hp: .06, dm: .04 },
    // the warden: dmFire more harm and hpFire more health for each level of the fire (besides what they carry)
    warden: { dmFire: .04, hpFire: 8 },
    // a soldier: dmRank more harm and hpRank more health for each rank
    soldier: { dmRank: .08, hpRank: .15 },
    // what the council's arts and the town's tools add to a yard's work, all together, at most (for a field the well and
    // the mill count among them)
    yieldMost: 1.6,
    // refining: what goes into one of each at the sawmill, the stoneworks and the forge; at the market, trade of one
    // thing for one of another
    refine: { planks: { wood: 2 }, blocks: { stone: 2 }, iron: { ore: 2, wood: 1 }, steel: { iron: 2, ember: 1 }, trade: 3 },
    // what a stronghold you hold sends home each morning: a camp of the outlaws, base wood and food, and per more for each
    // rank of the place, and iron (its rank of it) from the rank of iron up; a rival's hold, hold. Each held beyond the
    // first sends fall times as much as the one before it (the roads are longer, and less comes in)
    cart: { base: 3, per: 2, iron: 2 },
    hold: { wood: 8, stone: 5, food: 4, iron: 2 },
    fall: .85
  },
  // ---- work that takes its time: what the forge makes, what is brewed and cut (16-hearth/52-works.js) ----
  // An order is paid for when it is given, and worked at its place, one at a time at each (the rest wait in line): the
  // forge (with no forge in the town, the hearth) for arms, armour, tools, fire pots, masterworks and the army's arms,
  // where its smiths work it by day (crew: what each adds, the first to the third) and the warden standing at it
  // (within near pixels) adds warden; a rune is cut at the forge and a brew stirred at a cauldron by the warden's own
  // hand, only while they stand by it. Seconds each takes with all its hands at it (the forge: three smiths): gear by the
  // tier it is raised to (a second blade, a third, ...), tools likewise, the army's by its tier. spark: ticks between
  // knocks of the hammer (sparks fly at each). Given back in full if it is stopped
  work: {
    near: 40, crew: [1, .7, .5], warden: 1, spark: 24,
    secs: { gear: [14, 20, 28, 38, 50, 60], shield: 12, pot: 8, tool: [12, 18, 26, 34, 40], master: 60, army: [30, 45, 60, 80, 100, 120], rune: 20, runeArmy: 45, brew: 12, ink: 30 }
  },
  // ---- a stronghold taken changes the country (16-hearth/53-conquest.js) ----
  // calm: of the wild's hunting parties and the road's ambushes, the share that still come in a region you have taken;
  // ring: what still comes there is so many rings gentler; night: how dark the night falls over it (1: as anywhere).
  // flank: the least rank (1 stockade, 2 fort, 3 castle, 4 fortress) of a camp of yours that holds the road on its side
  // of the country (a warden's hall taken, a castle or a fortress, always does; an outlaws' camp is a stockade or a fort,
  // so at 3 only the halls hold the roads). metal: from rank up, its smiths teach your forge one metal past
  // its own, no more than most in all. spells and ore, by rank: spells learned out of one school, and what its forge
  // held, carried home. raise: ticks your banner takes to climb its pole
  conquest: {
    calm: .25, ring: 1, night: .72, flank: 3,
    metal: { rank: 2, most: 2 },
    spells: [0, 0, 0, 1, 2],
    ore: [null, null, { iron: 12 }, { iron: 10, steel: 8 }, { steel: 14, crystal: 2 }],
    raise: 150
  },
  // ---- building the town where you like (16-hearth/47-freeform.js) ----
  build: {
    cell: 24,   // one square of the building grid, in world pixels (the ground's own tiles are 16)
    // the old road through the town, from..to down the screen: the grid runs out from its two edges, so whatever is put
    // down beside the road stands flush with it on either side
    street: [168, 200],
    // the land the town may build on: a rounded square about the old road (cy, the road's line), stretched along it. Its
    // half-width (rx) and half-depth (ry) at each level of the fire, cold (0) to the last (8); what each settlement tier past
    // a camp adds to them; how square it is (2: an oval; the higher, the fuller its corners); and the deepest it goes (the
    // town's own ground ends not far past that). The walls and their gates stand just outside it. At each level there is
    // room for what that level lets the town build: two deep beside the road from a spark (a tent, a stockpile, a
    // woodcutters' camp and a field, round the green and the market place), four deep from a campfire (a great hall or a
    // beast pen past the green, or past the market place over the road)
    land: { cy: 184, rx: [80, 200, 300, 350, 400, 460, 520, 580, 580], ry: [56, 84, 124, 130, 136, 144, 152, 160, 160], tier: [20, 6], round: 4, deepest: 160 },
    // a border brazier, once lit, claims a ring of ground about it (r) past the walls. It must be set within reach of land
    // already claimed, and the town keeps no more of them than most[the fire's level]
    brazier: { r: 104, reach: 80, most: [0, 0, 1, 2, 2, 3, 3, 4, 4] },
    // a wayfire may be lit anywhere the warden can see from where they stand (near), and the town keeps most of them
    wayfire: { near: 200, most: 4, heal: 1.5 },
    // how many squares of the grid each kind covers, across and deep. A building whose picture grows wider than that as
    // it is raised takes the squares it needs, and there must be room beside it to grow
    footprint: {
      lamp: [1, 1], brazier: [1, 1], campfire: [1, 1],
      house: [2, 2], store: [2, 2], tower: [2, 2], well: [2, 2], shrine: [2, 2],
      farm: [3, 2], lumber: [3, 2], range: [3, 2], market: [3, 2], apothecary: [3, 2],
      keep: [4, 4], kennel: [4, 4],
      flowers: [1, 1], seat: [1, 1], paling: [1, 1], drywall: [1, 1], waypost: [1, 1], banner: [1, 1], firebowl: [1, 1],   // (the village's own: 58-decor.js)
      other: [3, 3]
    },
    // the works that may stand outside the land
    frontier: ['brazier', 'campfire'],
    // ground about the hearth that nothing is ever built on, each [from, to] across from the fire's middle, and from..to
    // down the screen: the hearth's own square; the green beside it (its benches and the belfry); and the market place
    // over the road (the stalls, the cookfire, the notice board and the fountain)
    kept: { square: [-46, 124, 46, 174], green: [-64, 120, 90, 168], market: [-88, 200, 88, 230] },
    // felling the trees off a square of ground (a 16-pixel tile): the wood it gives, how long one pair of hands takes
    // (in ticks), how many hands go to it at once, and how much may be marked at a time
    clear: { wood: 2, ticks: 150, hands: 3, most: 240 },
    // trees that would stand in front of a building (further down the screen, so drawn over it) are felled with its own:
    // this far below its front edge, and this far either side
    apron: { front: 18, side: 4 },
    // stone pulled out of an old ruin a new building goes over
    ruin: { stone: 6 },
    // raising a building (16-hearth/52-works.js): it goes up only while hands are at it, the town's people by day (they
    // walk out to it from wherever they are, and off to the store for more now and then), the warden at any hour.
    // How long one level takes with a full crew at it: base seconds for what the building table measures at ref (a hide
    // tent), and more for a bigger work along the curve (a first keep about 21 s, a sawmill 15, the last level of the
    // greatest about 60), never less than min. crew: what each of the town's people at it adds, the first to the fourth
    // (the more of them, the more they are in each other's way); the four together are a full crew. The warden standing
    // within near pixels of its ground adds warden. hands: while something is going up, so many of the town's people are
    // kept from their trades to build it (the last trades in the order give theirs up first: food is kept to the end)
    work: { base: 8, ref: 14, curve: .76, min: 4, crew: [1, .8, .65, .55], warden: 1.5, near: 34, hands: 2 }
  },
  // ---- the paths the town's people wear into the ground (47-freeform.js) ----
  // A square of ground a body walks over gains one (a whole crossing of it); every fadeEvery ticks all of it is kept
  // at fade of what it was. At faint it shows as a track, at worn as a path. cost: how dear the way-finder holds a
  // square of plain ground, a track and a path; speed: how much quicker a body goes along them. most: the most a square holds
  paths: { fade: .985, fadeEvery: 600, faint: 6, worn: 18, most: 60, cost: [1, .88, .74], speed: [1, 1.04, 1.1] },
  // ---- finding the way about the town (5-folk.js, 25-village.js, 47-freeform.js) ----
  // perTick: how many walkers may look for a way round in one tick (the rest walk straight a moment longer)
  route: { perTick: 5, most: 2400 },
  // ---- the village's own life: trades and posts, homes, supper, beasts, who comes up the road, decorations ----
  // (16-hearth/54-trades.js, 55-homes.js, 56-livestock.js, 57-visitors.js, 58-decor.js)
  village: {
    // the posts that those with no yard of their own keep, in the order they are filled; how many hands each wants at
    // each of its levels; spare: so many with no trade are never posted (to fell and to build), and so many more while
    // something is going up (build.work.hands). What one standing at their post does:
    //   herb    the herbalist: the morning salve comes from the herb garden's first level, and some mornings (root, of 1)
    //           a mandrake root is put by for you
    //   inn     the innkeeper: wanderers come so much sooner, on top of what the tavern itself does
    //   scribe  each scribe at the council hall's door: its learning goes so much faster
    //   watch   the watchman at a tower's foot: its bow reaches so much further
    //   keeper  the beastkeeper at the pens: training takes so much less food, and so much less time
    posts: {
      order: ['tavern', 'apothecary', 'tower', 'kennel', 'council'], spare: 1,
      staff: { tavern: [1, 1, 2], apothecary: [1, 1, 2], tower: [1, 1, 1, 1], kennel: [1, 1, 2, 2], council: [1, 1, 2, 2] },
      herb: { root: .35 }, inn: { come: .15 }, scribe: { k: .25 }, watch: { range: .25 }, keeper: { food: .25, time: .25 }
    },
    // each of the town's people has a turn of mind (worked out from their name, so it is never saved). work: they work
    // so much harder (at the kinds of yard listed, or at any); walk: so much quicker on their feet; home: what they add to
    // the comfort of whoever shares their roof; watch: a tower they keep reaches so much further again; keep: training
    // costs so much less again, at the pens they keep
    traits: {
      diligent: { work: .1 }, hardy: { work: .2, at: ['lumber', 'mason', 'mine', 'farm'] }, steady: { work: .2, at: ['sawmill', 'stoneworks', 'forge', 'market'] },
      nimble: { walk: .2 }, cheerful: { home: 1 }, sharp: { watch: .1 }, gentle: { keep: .15 }, grumbling: { work: .1, home: -.5 }
    },
    // how content each is at home, in points: well, tavern and hearth for each within r pixels of their door; path for a
    // track or a path worn to it (paved for paving); level for each level of the home past the first; noise less for each
    // noisy yard within noiseR (noiseMost at most); what the decorations about it give (decorMost at most); rough with no
    // bed of their own; fest for festDays after a festival; hungry while the store is bare. Their mood: glum below mood[0],
    // settled, content from mood[1], happy from mood[2]. Each point is work more at their trade, never below workMin or past
    // workMost (and everything together never past econ.yieldMost)
    comfort: {
      r: 130, well: 1, tavern: .75, hearth: .5, path: [0, .5, .75], paved: 1, level: .25, noise: .5, noiseR: 90, noiseMost: 1.5,
      noisy: ['forge', 'mine', 'sawmill', 'mason', 'stoneworks'], decorMost: 2, rough: -1, fest: 1, festDays: 3, hungry: -1.5,
      mood: [0, 1.5, 3], work: .04, workMin: .9, workMost: 1.15
    },
    // supper: from this time of day (the clock, 0 to 1) until dark, while there is food in the store, the town eats
    // together round the hearth, or at the tavern's door if that is nearer home (tavern: so many places there).
    // A lantern is carried by whoever is about once the daylight is below dark; r: how far it lights
    supper: { from: .52, tavern: 8 },
    lantern: { dark: .42, r: 30 },
    // the beasts about the town, by the level of the yard: hens, pigs and sheep at each field, horses at the stables; a
    // dog for every dogPer homes, dogs at most. A dog barks at whatever of theirs comes within bark pixels of it
    beasts: { hens: [2, 3, 4], pigs: [0, 1, 2], sheep: [0, 0, 2], horses: [2, 3, 4], dogPer: 2, dogs: 3, bark: 200 },
    // who comes up the road: nobody before day first (and never before a campfire), then one every gap[0]..gap[1] days,
    // by weight among those who can be met (the stranger once a spell is known; a festival once the stores can pay for it
    // and there are three to dance). What each asks, and gives
    events: {
      first: 3, gap: [2, 3], weight: { peddler: 3, refugees: 2, festival: 2, stranger: 2 },
      // the peddler: three of these each visit, each once (give: what the town pays; get: what it has for it; reag: a
      // reagent for the satchel)
      peddler: [{ give: { food: 12 }, get: { iron: 4 } }, { give: { wood: 20 }, get: { planks: 8 } }, { give: { stone: 20 }, get: { blocks: 6 } }, { give: { iron: 10 }, get: { steel: 2 } },
        { give: { food: 8, wood: 8 }, get: { ember: 3 } }, { give: { food: 10 }, get: {}, reag: 'root' }, { give: { planks: 12 }, get: { crystal: 1 } }],
      // refugees: how many (from..to); bread for each on their way, and the renown it is worth
      refugees: { n: [2, 4], bread: 3, renown: 2 },
      // a festival: what it costs, and the renown it is worth
      festival: { cost: { food: 20, wood: 10 }, renown: 3 },
      // the hooded stranger at dusk: a spell not yet known, of those in teach (the first of them you lack); essence beyond
      // the first sixty (ess more, max at most); two reagents
      stranger: { spell: { relics: 1, ember: 6 }, teach: ['hex', 'leech', 'frost', 'storm', 'familiar'], well: { relics: 1, ess: 5, max: 60 }, reag: { food: 8, ember: 2, n: 2 } }
    },
    // decorations (58-decor.js), put down anywhere on the land as a building is: what each costs, and what it gives the
    // comfort of the homes within comfort.r of it
    decor: {
      flowers: { cost: { wood: 2, stone: 1 }, give: .5 }, seat: { cost: { wood: 6 }, give: .5 }, paling: { cost: { wood: 2 }, give: .15 },
      drywall: { cost: { stone: 3 }, give: .15 }, waypost: { cost: { wood: 4 }, give: .25 }, banner: { cost: { wood: 5 }, give: .5 },
      firebowl: { cost: { stone: 4, wood: 2 }, give: .5 }
    },
    // paving: what a square of it (a tile of the ground) takes from the store, and gives back when it is lifted; most: the
    // most squares the town may lay
    pave: { stone: 1, back: 1, most: 2000 }
  }
};
