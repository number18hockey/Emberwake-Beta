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
    // five by three, for every world begun before the country grew; 2, seven by five, for those begun before it was made
    // square; 3, seven by seven, for those begun before its roads wandered; 4, as big, but its roads, its lands and its
    // strongholds laid out by 16-hearth/10-roads.js, for every world begun since). Then how big one region is, across and
    // down, where it is not 1536 by 1024. The town stands in the middle region; each ring of regions about it is wilder
    // than the one inside it
    grids: { 1: [5, 3], 2: [7, 5], 3: [7, 7, 1280, 1280], 4: [7, 7, 1280, 1280] },
    now: 4,
    // how far about its middle a region's crossroads may lie, across and down (in a country of the fourth kind only until
    // its roads are laid: roads, below, says where they come to lie). (In the square country the two regions on
    // the town's own road have theirs only further out, so that nobody's gate stands nearer the fire than it used to)
    wander: { 1: [420, 300], 2: [420, 300], 3: [320, 320], 4: [320, 320] },
    // the lands of each ring (in the order they are shuffled from): ring 1, ring 2 and, in a country with one, ring 3,
    // the far borderlands. The first worlds' are kept exactly, so that they are made as they always were
    lands: {
      1: [['wood', 'moor', 'fen', 'wood', 'crag', 'moor', 'wood', 'fen'], ['ash', 'crag', 'moor', 'ash', 'wood', 'fen']],
      2: [['wood', 'moor', 'fen', 'wood', 'crag', 'moor', 'wood', 'fen'],
          ['ash', 'crag', 'moor', 'wood', 'fen', 'crag', 'moor', 'wood', 'fen', 'wood', 'moor', 'crag', 'ash', 'fen', 'wood', 'moor'],
          ['ash', 'ash', 'crag', 'crag', 'fen', 'fen', 'moor', 'ash', 'crag', 'wood']],
      3: [['wood', 'moor', 'fen', 'wood', 'crag', 'moor', 'wood', 'fen'],
          ['ash', 'crag', 'moor', 'wood', 'fen', 'crag', 'moor', 'wood', 'fen', 'wood', 'moor', 'crag', 'ash', 'fen', 'wood', 'moor'],
          ['ash', 'ash', 'crag', 'crag', 'fen', 'fen', 'moor', 'ash', 'crag', 'wood', 'ash', 'crag', 'fen', 'wood', 'ash', 'crag', 'fen', 'moor', 'ash', 'wood', 'crag', 'ash', 'fen', 'crag']],
      4: [['wood', 'moor', 'fen', 'wood', 'crag', 'moor', 'wood', 'fen'],
          ['ash', 'crag', 'moor', 'wood', 'fen', 'crag', 'moor', 'wood', 'fen', 'wood', 'moor', 'crag', 'ash', 'fen', 'wood', 'moor'],
          ['ash', 'ash', 'crag', 'crag', 'fen', 'fen', 'moor', 'ash', 'crag', 'wood', 'ash', 'crag', 'fen', 'wood', 'ash', 'crag', 'fen', 'moor', 'ash', 'wood', 'crag', 'ash', 'fen', 'crag']]
    },
    // in a country of the second kind: a third river; ridges of rock along the high ground (how many in each region of
    // crag, and of moor or ash past the first ring; how high its spine stands, rock being 1.5, and how wide), and glades in the woods
    // (how many in each region of wood, how wide, and one in so many with a pool in it)
    rivers: 3,
    // where the rivers run, on one side of the town and the other in turn: how far out at least, how much further at most,
    // and how wide each swings
    riverAt: { 2: [[1260, 340, 150], [2380, 480, 190], [3900, 500, 210]], 3: [[1260, 340, 150], [2480, 420, 190], [3560, 420, 200]], 4: [[1260, 340, 150], [2480, 420, 190], [3560, 420, 200]] },
    ridges: { crag: 2, moor: 1, ash: 1, rise: 2.4, wide: [50, 76], legs: [4, 6], leg: [150, 260] },
    // in a country of the fourth kind (a new world's) the rock lies in great masses instead of ridges (16-hearth/66-mountains.js
    // hMassesMake): in every region of crag, and here and there in one of moor or ash past the first ring
    masses: { many: { crag: 4, moor: 2, ash: 2 }, some: { moor: .15, ash: .15 },   // so many masses at most grown together into one range; and in a region of moor or ash there is a range at all by this chance
      r: [250, 380], small: [200, 300],   // how far the middle part of each reaches to either side, in pixels: in the crags, and elsewhere...
      flat: 1.5,          // ...and how much less than that to the north and the south
      arms: 5, arm: [.4, .75], out: [.7, 1.1],   // the shoulders grown into it: two to so many, how far each reaches and how far out it stands, as shares of that
      at: [.2, .4],       // where a range's first mass has its middle: so far in from two of its region's edges, as a share of the region...
      join: [.65, .95],   // ...and how near to one of them the next has its own, as a share of how far the two reach
      wave: [300, 170],   // how far the edge wanders, in pixels: in broad bays and spurs, and in small ones
      bank: 150, way: 60, home: 1500,   // how far it keeps from a river, from the next range, and from the middle of the town
      behind: 1.4 },      // how high the ground is that it will hide (rock begins at 1.5): roads and places keep off high ground
    glades: { n: 2, r: [64, 112], pool: 3 },
    // a pond or two by the town, in the countries from the fourth kind on (16-hearth/47-land.js hHomePonds): half how wide
    // each is, reeds and all, and how flat; how far to either side of the fire its middle lies; how far from the road its near
    // edge lies at least, and how much further at most; and how often there are two
    ponds: { r: [44, 62], flat: [.7, .95], side: [0, 330], from: 240, out: 110, two: .5 },
    // the halls of the other wardens: in which rings they stand (one in each), and how far a band out of one may look
    // for its way to the town (the way-finder's budget, in squares of ground)
    halls: [3, 2, 1],
    // the wild places of a country, how many of each, by its version (the first kind keeps its old few: four
    // obelisks and caches, two towers and camps, one of the rest). The three lairs stand in its far ring
    wild: { 2: { obelisk: 6, hut: 2, crypt: 2, tower: 3, camp: 4, clearing: 3, cross: 2, shrine: 2, cache: 7 },
      3: { obelisk: 8, hut: 3, crypt: 3, tower: 4, camp: 6, clearing: 4, cross: 3, shrine: 3, cache: 10 },
      4: { obelisk: 8, hut: 3, crypt: 3, tower: 4, camp: 6, clearing: 4, cross: 3, shrine: 3, cache: 10 } },
    raidSearch: { 1: 60000, 2: 160000, 3: 240000, 4: 240000 },
    // the roads of a country of the fourth kind (16-hearth/10-roads.js), laid by the easiest way over a lattice of cells
    roads: {
      cell: 40,                 // how wide a cell is, in pixels
      inset: 240,               // how far in from its region's edge a region's heart lies at least (where its road comes to, and its main place stands)
      home: 1060, apart: 620,   // how far from the fire a heart lies at least, and two hearts from each other
      main: [34, 70],           // how far the ground of a region's main place lies from its heart
      gate: [14, 56],           // and a walled place's, over the open ground before its gate
      wander: 240,              // how much dearer poor ground is than the best (which is 10): the more, the more the roads wind after the good
      big: [.0015, .0026], small: .008,   // how close together good and poor ground lie: the broad lie of it (each world has its own, between these), and the small one in it
      bend: [130, .0026],       // how far the whole lattice is pushed about, in pixels, and how quickly that changes: long bends where the ground asks for none
      rock: 500, bank: 60, pool: 900,     // what high rock costs a road (and the last ground before the country's edge), soft ground (a marsh, a river's bank), and standing water
      shut: 5000, river: 400000,  // and ground that is taken (a place's, the town's), and stepping into a river away from its bridges: only ever done where there is no other way at all
      town: [760, -490, 490],   // the town's ground, all that its land and its walls may ever come to (build.land.deep): half its width, and from where to where down the screen, from the street
      bridge: [520, 980],       // how far apart the spots are where a river can be crossed
      cross: 4000,              // what a bridge costs (a cell of ordinary good ground costs some 500)
      lean: 5,                  // how much a road would sooner join one near home: what each pixel from there to the fire counts for
      fork: 3000,               // how much it would sooner set out from a heart than fork off between two
      near: 90,                 // how close by a road is as good as on it: nothing new is laid beside it, and a heart there is moved onto it
      twice: 400,               // how much dearer the ground beside the old road is to the old road itself, so that it does not come back the way it went
      old: 25,                  // what a road that is there already costs, when a way round is looked for
      loops: [8, 16],           // how many ways round there are besides: each world has its own number
      least: 6, most: 40,       // the shortest and the longest of them, in new cells
      out: [2, 4],              // how many roads go off over the country's edge, besides the old road at its two ends
      wob: 11, fine: .011       // how far a road strays from its line in small bends, in pixels, and how close together they come
    },
    // and how its lands lie, no longer square by square (10-roads.js hLandsLie): how far the middle of each may lie off its
    // region's, how much further than the next one may reach, how wide the ground is where two run into one another, and how
    // far their borders waver and how quickly
    lie: { off: 400, more: 160, blend: 400, wave: [760, .0022] }
  },
  // ---- the mountains (16-hearth/66-mountains.js): how rock stands. All of it is only seen: no tile of rock moves for it ----
  mountains: {
    lean: [1.45, .0052],   // how high rock stands d pixels in from its edge: d * (lean[0] + lean[1] * d). 60 in, 106; 100 in, 197; 200 in, 498
    more: 1.45,         // and up to so many times that, for a mountain that is wide as well as deep
    top: 640,           // the highest any stands, in pixels of the world (the usual view is some 300 to 360 of them high)
    steep: 3.3,         // no side of one is steeper than this, close to its edge
    skirt: .42,         // how high the rock between the summits stands, as a share of what it could
    spread: 1.9,        // how far from one summit to the next, as a share of how deep in the higher one stands
    reach: 1.6,         // how wide a summit's own hill is about it, the same way
    shoulder: 70,       // a summit standing this deep in has lower ones at its shoulders
    spur: .75,          // how deep the gullies between its ridges are cut
    foot: 8,            // how high the rock stands at its very edge
    back: .88,          // south of a road or a place it rises no more than this for each pixel further off, so that it hides neither...
    off: 12,            // ...beginning this far from it...
    side: 1.8,          // ...and beside one its skyline comes down as steeply as this
    snow: [170, .56, .2],   // a mountain higher than the first has snow above this share of its height; in the cold north, above this one
    thin: .28,          // how much is left of the rock in front of the warden while they are behind it...
    near: 110, far: 210,   // ...this near them to either side, back to all of it this far off...
    under: [20, 90],    // ...and only where it stands up to them: all of that where its top is no more than the first below their feet, none past the second...
    ease: 18,           // ...in so many ticks
    most: 12, ms: 3,    // the most of a frame spent on painting those in view, and those just out of it, in milliseconds
    count: 6,           // the second as a number of pictures, where the game is stepped by hand (the tests)
    ahead: 10, early: 90,   // how far out of sight they are painted ahead of a walk: so many tiles to either side, so many pixels above and below
    warm: 6,            // so many pictures go with each square of ground painted ahead of a wider view (cam.warm)
    keep: 6, phone: 3   // how much of them is kept, in millions of pixels, four bytes each (a phone: less)
  },
  // ---- the sanctuary about the cold hearth (16-hearth/48-sanctuary.js) ----
  sanctuary: {
    // where each is looked for, out from the hearth: across (toward the nearest outlaws' camp, or away from it where it
    // is less than 0) and down the screen (the road runs at 184)
    at: { sign: 900, oldfire: 372, watch: 1080, watchY: 40, smithy: -960, smithyY: 290, runes: 140, runesY: 560 },
    brazier: { wood: 4, fire: 2, reach: 52 },               // relighting the cold brazier: the wood, the hearth's level it waits for, and how near you must stand (it sits off the road: the prompt reaches up to the street)
    watch: { wood: 14, stone: 8, see: 1300, spot: 1700 },   // repairing the watchtower; how far it shows the country, and sees a raid
    smithy: { wood: 10, stone: 12 },                        // repairing the forge
    smelt: { ore: 2, wood: 1, iron: 1, hold: 50 },          // one smelting at it: what it takes and gives, and how long it is held
    runes: { ess: 20, bless: 30 },                          // essence with the first rune, and with each day's blessing (which also mends)
    timber: 8,                                              // the stacked timber at the woodsman's block
    grove: { r: 190, logs: 4 },                             // the old timber: how wide, and how many fallen logs lie at its edge
    ore: 3,                                                 // ore lying at the outcrop's foot
    sign: 520,                                              // how much of the country about the camp the signpost shows
    scout: 420,                                             // how near the palisade you must come to have scouted it (walking in: the overlook is the safe way)
    ring: 1200,                                             // (5.12) the first ring: this far from the fire, nothing of the dark, the outlaws or a lord's men comes at one of yours on sight (16-hearth/94-threats.js)
    ground: 60,                                             // (5.12) a place's own ground reaches this far past its edge: walk onto it and its holders wake, first ring or not
    wall: 160,                                              // (5.12) and a stronghold's this far past its stakes (as far as its bowmen reach)
    overlook: { at: 300, r: 30, clear: 200, wall: 240 }     // a cairn on the ridge this far before the palisade, on the hearth's side: counting them from it scouts it without a fight; it stands 'wall' px or more outside the stakes (so the men at the gate are 200 px off), and other bands' ground is kept 'clear' px further off it (halved, then none, where the country is crowded)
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
    // the waystones: one by the road in each region but the home vale. Lit (its cost from your pack or the store,
    // held hold ticks), a waystone keeps the dark off: no beast, husk or outlaw comes up out of the country within safe
    // pixels of it. Whoever of yours rests within rest pixels mends heal a second; a warden who falls inside its safe
    // ground, nearer to it than to the hearth, wakes by it (never at one with a hostile place still held close by:
    // fall.stoneNear); its region's roads are quicker underfoot (road times) and lamps are hung along them every lamp
    // pixels; and see pixels of the country about it go on your map
    // (wake: no longer read. A fall once woke the warden at any lit stone within this far of it, however far from home)
    stone: { cost: { wood: 4, ember: 1 }, hold: 60, safe: 700, rest: 110, heal: 3, wake: 3200, road: 1.25, see: 800, lamp: 240,
      clear: 250,   // no den, barrow or camp is laid within this of a waystone (the place moves, not the stone), and no beast's leash reaches into it
      first: 1 },   // the stone nearest the hearth is lit for its wood alone (1: yes): the road home is open from day 1
    // the quiet road (2.11): until the stone nearest the hearth is lit, and for the first days days of the town, the
    // hearth's own stretch of country and the stone's are quiet: no ambush or scouts' bivouac among what is met along
    // their roads (kinds), and no den's pack, barrow's husks or camp's outlaws come at whoever of yours walks there,
    // unless they walk into the place itself (poke: how far past its edge counts as walking into it)
    // provoked: ticks a band struck by one of yours stays roused to the quiet ground's walkers; path: what the way-finder
    // pays for a tile within a hostile place's reach (its edge + poke + skirt), so that yours walk round it where they can
    quiet: { days: 2, kinds: ['ambush', 'patrol'], poke: 24, provoked: 900, path: 4, skirt: 20 },
    // night roads (3.4, 16-hearth/71-danger.js): after dark, a hunting band comes about once every `every` pixels the
    // warden walks in the country (not on a lit stretch: a burning waystone's safe ground, or the roads of its region, where
    // nothing comes at all). It is heard first, warn ticks before it comes (a howl, a moan, off in the dark to one side),
    // and it comes out of the dark near[0]..near[1] pixels off on that side; home: none within this far of the town;
    // more: so many more in such a band than the dark sent at a time before (fewer bands, and worse ones)
    night: { every: 2000, warn: 150, near: [420, 500], home: 300, more: 1 },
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
    // (not guarding) arrow of the time; a heavy blow taken on it never leaves less breath than heavy, if there was more (3.2: the first never empties the bar)
    shield: { guard: .6, arrow: .5, heavy: 12 },
    // the warden's breath (16-hearth/72-breath.js). It comes back wait ticks after it was last spent: back a tick in a fight,
    // calm a tick with no foe near (out of a fight it is soon whole). With none left the guard still goes up, but weak:
    // weak of a blow gets through it and it parries nothing; nothing stuns you for being out of breath (3.2).
    // flash: ticks the vitals card says 'no salves left' when a fight starts with none (3.3)
    breath: { wait: 28, back: .55, calm: 1.5, weak: .5, flash: 150 },
    // a stone, always to hand (key 5; STONE on a phone): one every cd ticks, at the foe nearest where you look (within pick
    // pixels of it), else the nearest in front, at most range pixels off. It does dmg, knocks back kb, flies shot pixels a
    // tick, holds you rec ticks, and a foe winding up (a bow drawn) flinches flinch ticks (3.2: a way to reach archers)
    stone: { cd: 80, range: 230, pick: 70, dmg: 7, kb: 1.4, shot: 6, rec: 12, flinch: 16 },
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
    // -- the odds (16-hearth/66-odds.js): a strength check wherever a fight can be started, from the numbers the fight uses --
    odds: {
      sure: .85, good: .68, even: .55, fair: .45, hard: .3,   // the war table's words: at least this chance of winning for each
      near: 400,   // how far round you yours count, in the field (the tag over a band, the approach line)
      home: 480,   // how far round the street yours count against a raid (the town, near enough)
      tagR: 400,   // how near a hostile band shows its tag over it
      tower: .9,   // one tower level's weight against a raid, in a plain soldier's worth
      you: 1.5,   // the warden's hand on the keys: your own fighting worth, times this
      read: 1.3,   // (3.5) a stronghold's captain marks each great blow and is spent after it: worth this much less than his numbers (tests/hearth/captain.py)
      unit: 26   // what a plain soldier's worth comes out near 1 by (sqrt of harm times toughness, over this)
    },
    // what each gate takes to break (an axe's blow is its harm, a sword's a fifth of it on stone); inner: a fortress's
    // inner gate. grand: a fortress on the grand plan
    gate: { stockade: 660, fort: 900, castle: 1750, fortress: 2200, grand: 3000, inner: 900 },
    // a tower is stormed after storm ticks of yours at its foot (half that with scaling ladders); while the horn is up
    // its bow waits alarm times as long between shots
    tower: { storm: 240, alarm: .7 },
    // waves out of the barracks (an outlaws' camp: out of its tents) while the horn is up: the first `first` ticks after it,
    // then every `every`; n at a time, at most `most` waves (by the plan), of these kinds in turn. E held hold ticks at
    // the door, with none of theirs within watch pixels, sets them alight. (4.7: they refill the place more slowly than
    // they did, 480 and 780: a siege is won by what you do, not lost to the clock)
    wave: { first: 720, every: 1260, n: { stockade: 2, fort: 2, castle: 3, fortress: 3, grand: 4 }, most: { stockade: 2, fort: 3, castle: 3, fortress: 4, grand: 5 }, kinds: ['shield', 'spear', 'brute', 'archer', 'spear'], hold: 80, watch: 50 },
    // braziers in the yard (how many, by the plan). Lit for them, the bows on the towers see range times as far (all of
    // them lit), and at night with all of them out, dark times; whoever is within r pixels of a lit one mends heal a
    // second and takes nerve heart every half second. E held hold ticks, with none of theirs within watch pixels, puts
    // one out, or lights it again for you
    brazier: { n: { stockade: 2, fort: 2, castle: 4, fortress: 4, grand: 4 }, range: 1.2, dark: .7, r: 70, heal: 2, nerve: 4, hold: 40, watch: 40 },
    // the captain: hp times as hard to kill (by the kind of place), its stages (at these parts of its health), how it
    // rages in the last, and its great blows: how often (ticks), the wind-up, the reach, the harm and the rest
    captain: {
      hp: { fort: 1.65, castle: 2.6, fortress: 3.15 },   // (a twelfth less than it was: by the time they meet, the warden's blade has lost some of its edge)
      stages: [.66, .33],
      rage: { fast: .8, dm: 1.2, spd: 1.1, often: .6 },
      cleave: { every: 240, wind: 44, r: 44, arc: 1, dmg: 24, kb: 4 },
      charge: { every: 420, wind: 40, len: 150, w: 20, dmg: 26, kb: 3, stun: 26, spd: 5 },
      cry: { every: 600, wind: 52, r: 76, stun: 36, mor: 25, dmg: 10, rally: 360 },
      // spent (3.5): ticks the captain stands spent after each great blow has landed, by its mark: the opening a warden
      // who got out of its way is given (it was 18 for each: a careful warden with day-5 gear lost 4 of 4; now wins 6 of 6
      // with a third of their health left, and one who stands and trades blows still loses: tests/hearth/captain.py)
      spent: { cone: 30, lane: 45, ring: 24 },
      // mend (3.5): the part of his health a captain hurt and left gets back each morning, and only once his gate is whole
      // again (he no longer stands up whole the moment you are out of sight)
      mend: .25,
      // raid (3.5): a rival's own captain (or the rival themselves) rides with a raid only once the town has a wall, or from
      // this day on. One left for dead stays home `down` days and the men come alone, then comes again scarred: so
      // much more health for each scar, up to scarMost of them
      raid: { day: 5, down: 2, scar: .08, scarMost: 2 }
    },
    // ---- the siege toolkit (4.7, 16-hearth/86-siege-tools.js): tools you build and bring, the trees' upgrades on top ----
    // the ram: built at the saw pit for c (wood, stone, iron, ember, planks); hp, arm and pace (the warden walks 1.1). It
    // swings every `every` ticks while one of yours stands within crew pixels of it, for dmg (a gate of logs feels all of
    // it, stone `stone` of it; SIEGE CRAFT doubles it). That is about 47 a second, where a copper sword does about 13 to a
    // log gate (measured: tests/hearth/siegetools.py): a fort's gate in 20 seconds, not 70. Its roof turns
    // arrows: they do `arrow` of their harm, and so do the towers' bolts to those of yours within roof pixels of it. Taken
    // along, it rolls after you to within near pixels, and is brought on by the road when you are farther off than far;
    // it goes at a shut gate of theirs within reach pixels of it
    ram: { c: [30, 0, 4, 0, 10], hp: 240, arm: .2, spd: .8, every: 90, dmg: 70, stone: .8, crew: 64, arrow: .2, roof: 24, near: 34, far: 900, reach: 60 },
    // ladders: made at the saw pit for c, most carried at once. E held hold ticks within reach pixels of a tower's foot,
    // outside its wall, sets one: whoever of yours stands at its foot storms the tower k times as fast as from inside
    // (SCALING LADDERS on top), held back only by theirs within guard pixels of the tower (from inside: 64); E held
    // climb ticks there goes over the wall, or back. (most 3: a fort's south wall has three bows, the gatehouse's one)
    ladder: { c: [8, 0, 0, 0, 2], most: 3, hold: 40, k: 2, climb: 50, reach: 22, guard: 30 },
    // the sally (4.7): when a gate is broken through, the men of its yard come out at whoever broke it, to out pixels
    // in front of the gate, minding whoever is within r pixels of it; run of the outlaws behind it (not the captain and
    // his guard) break and run at once, the hurt first; and every other one but the captain loses mor nerve (of 100):
    // outnumbered where they stand, they break and run. An outlaw who runs from then on is gone once he is far pixels
    // from the place. The captain and his guard wait at the keep, minding only who comes within keep pixels of it
    sally: { out: 30, r: 150, mor: 30, run: .34, far: 380, keep: 80 },
    // mending (4.7): a gate hurt is let be for wait mornings after it was last struck (the playtest saw half of it back
    // each morning); from then each morning mends part of it, and the work costs the place men of its garrison
    mend: { wait: 2, part: .25, men: 1 },
    // the forge level that makes fire pots: 1, the bloomery (it was 2, a blacksmith's forge, and the game never said so)
    pot: { forge: 1 }
  },
  // ---- the progression curve: how the town's power grows, and the country's against it (16-hearth/7-raids.js, 6-army.js,
  // 15-warden.js, 21-economy.js, 41-castles.js, 1-hearth.js) ----
  // Before these were gathered here, some of them compounded: a raid grew with your own army and with every raid you had
  // won, without end; each stronghold held sent its carts home in full, so every one paid for the next
  econ: {
    // a raid's size: base, and str for each point of the rival's strength, fire for each level of your fire, army for
    // each of your soldiers (up to armyMost of them), won for each raid you have beaten off (up to wonMost), grudge for
    // each of its grudge; never fewer than min or more than most
    raid: { base: 2.5, str: .75, fire: .4, army: .35, armyMost: 16, won: .2, wonMost: 20, grudge: .5, min: 4, most: 22,
      // (4.3) army counts only soldiers who are fit (not abed, not in training); and a raid is never bigger than
      // what the town can field: cap.per for each fit soldier, cap.warden for the warden, cap.wall for each level of wall
      cap: { per: 1.4, warden: 2, wall: 1.5 } },
    // a rival grows day by day (day a day), by beaten when you beat its raid off and by won when its raid gets through,
    // up to most; each of its raiders has hp of its health and dm of its harm more for each point of strength
    // day: a rival's strength grows by this each day; beaten: what a raid you break costs them (never a gain: brief 1.7);
    // crush: more, when crushAt of theirs or more die; cap: and what a captain left for dead costs them. (All of it well under
    // what three of them grow in a day, so that raids do grow harder as the days go by, however many you beat off: it was a point and
    // more, and they never did.) won: what a sack gains them, at most, and it fades by fadeDay a day;
    // floor/most: where strength stops; hp/dm: a raider's health and harm, per point of strength
    rival: { day: .34, beaten: -.2, crush: .2, cap: -.3, crushAt: .67, won: .5, fadeDay: .15, floor: 1, most: 12, hp: .06, dm: .04 },
    // the warden: dmFire more harm and hpFire more health for each level of the fire (besides what they carry)
    warden: { dmFire: .04, hpFire: 8 },
    // a soldier: dmRank more harm and hpRank more health for each rank
    soldier: { dmRank: .08, hpRank: .15 },
    // what the council's arts and the town's tools add to a yard's work, all together, at most (for a field the well and
    // the mill count among them)
    yieldMost: 1.6,
    // more than one of a kind (16-hearth/21-economy.js hManyK): with every further building of a kind that stands, each one
    // of that kind makes this much more (each), one on top of the other, over and above yieldMost. Counted up to so many
    // of them (most: with ten, a quarter more. One alone makes what it always made)
    many: { each: .025, most: 10 },
    // refining: what goes into one of each at the sawmill, the stoneworks and the forge; at the market, trade of one
    // thing for one of another
    refine: { planks: { wood: 2 }, blocks: { stone: 2 }, iron: { ore: 2, wood: 1 }, steel: { iron: 2, ember: 1 }, trade: 3 },
    // what a stronghold you hold sends home each morning: a camp of the outlaws, base wood and food, and per more for each
    // rank of the place, and iron (its rank of it) from the rank of iron up; a rival's hold, hold. Each held beyond the
    // first sends fall times as much as the one before it (the roads are longer, and less comes in)
    // (4.8: bigger, as the trade for a fort was poor: it was base 3, per 2, and iron one for each rank). ik: the iron for
    // each rank of the place
    cart: { base: 6, per: 4, iron: 2, ik: 2 },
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
    secs: { gear: [14, 20, 28, 38, 50, 60], shield: 12, pot: 8, tool: [12, 18, 26, 34, 40], master: 60, army: [30, 45, 60, 80, 100, 120], rune: 20, runeArmy: 45, brew: 12, ink: 30 },
    // (6.2) a time shown for work the dark slows (16-hearth/52-works.js hReadyWords): walked forward by the clock in steps of
    // `step` ticks, `steps` of them at most (two days and a half); words: the time of day it is said by, to each point of the clock
    ready: { step: 120, steps: 750, words: [[.06, 'dawn'], [.13, 'early morning'], [.2, 'mid-morning'], [.3, 'late morning'], [.4, 'midday'], [.47, 'early afternoon'], [.54, 'late afternoon'], [.66, 'dusk'], [.8, 'nightfall'], [.94, 'the dead of night'], [1, 'first light']] },
    // (5.1) the builders (16-hearth/91-builders.js). Each list is by the builders' lodge's level: none, a carpenter's hut,
    // a builders' lodge, a master builders' hall
    builders: {
      sites: [2, 3, 3, 3],   // so many of the queue go up at once (the first of it: TOWN > GOING UP reorders it)
      keep: [0, 1, 2, 4],   // builders kept from their trades while anything is going up, on top of build.work.hands
      pace: [1, 1, 1.15, 1.3],   // what each pair of the town's hands at a building counts for (the lodge's tools and know-how)
      crew: 4,   // the most of the town's people at one building (build.work.crew has a share for each of them)
      ring: 60,   // the helping ring shows while the warden is within this much further than build.work.near of a blueprint
      // the lodge itself: its levels' prices, seconds to raise and the hearth each needs
      lodge: { c: [{ wood: 40, stone: 10 }, { wood: 30, planks: 25, stone: 40 }, { planks: 50, blocks: 40, iron: 12 }], t: [30, 60, 100], fire: [2, 3, 5] }
    },
    // (5.2) the night's work (91-builders.js). The smiths work the forge's orders, the council learns, and the warden's
    // own hands count at any hour as they always did; these are what the dark slows
    night: {
      build: .5,   // the town's builders work on at a building lit by a lamp at this pace (a building in the dark waits for daylight)
      train: .5,   // recruits and beasts in training drill by torchlight at this pace while the hearth burns
      lamp: 56,   // a lit street lamp, a lantern, a border brazier or a wayfire lights a building's ground within this many pixels
      hearth: .9   // the hearth lights the ground within this share of its light's reach (84 pixels, and 24 more a level)
    }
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
    // (4.8: bigger; it was a fort 12 iron, a castle 10 iron and 8 steel, a fortress 14 steel and 2 crystal)
    ore: [null, null, { iron: 30 }, { iron: 24, steel: 14 }, { steel: 24, crystal: 4 }],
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
    // (the re-playtest: a spark's land was 240 by 100, and took the first tent at 23% of the screen's points against a
    // target of 30%; at 280 by 116 it is about a third bigger, and still well inside a campfire's 320 by 136)
    // (room to breathe, brief 5: a building of three squares or more keeps a square's gap to its neighbours,
    // BALANCE_CONFIG.space.gap, so the land is a little wider and deeper from a spark on to give the same room: it was
    // rx [80, 280, 320, 350, 400, 460, 520, 580, 580] and ry [56, 116, 136, 150, 160, ...]. A cold hearth's is as it was:
    // the country is laid out about it, and must not move)
    land: { cy: 184, rx: [80, 304, 348, 380, 432, 496, 560, 624, 624], ry: [56, 122, 144, 160, 160, 160, 160, 160, 160], tier: [20, 6], round: 4, deepest: 160,   // (2.7: room for the first five goals from a spark, and for the 4-by-4s from a great fire)
      // From a campfire on the land grows north and south of the road as well (16-hearth/47-land.js): it is bays side by
      // side, each a few squares wide, and each goes as far from the road as its place lets it. ry and deepest are then only
      // what the land about a spark keeps to, and a town from before until it next grows
      deep: {
        rows: [0, 0, 8, 10, 12, 14, 16, 16, 18],   // how many rows of squares the land goes on either side of the road, at its deepest, about the fire, at each level of the fire (0: the rounded land above)
        least: 6,             // and no bay goes less far than this many rows
        mid: 5, bay: 4,       // how many squares wide the middle bay is, and each of the others
        // the outline is a little otherwise in each quarter of each country, each of these between [least, most]
        full: [.36, .56],     // as far out as this share of the way from the fire to the gate, the land is at its deepest
        next: [.22, .34],     // and so far past that it is middling deep
        share: [.5, .7],      // how deep the middling ground is: this share of what the deepest has more than the least
        ends: [.15, .35],     // and the ground past it, out to the gates
        out: [8, 10],         // the walls stand this far outside the land: to its sides, and north and south of it (pixels)
        clear: 60,            // the walls come no nearer than this to the edge of a place of the wild (pixels: a place's own ground, BALANCE_CONFIG.sanctuary.ground, so that nobody in the town wakes what lives there)
        open: 1.2,            // how much the light thins the wood on the land (what is still wood with this much taken off stays, as groves)
        edge: [26, 34, 56],   // and as far past the land as this it is thinned too: to the sides, north, and south
        bare: [26, 9],        // the ground this far outside the land, and this far in from its edge, has no trees at all: the walls stand on it (pixels)
        old: 1                // a town from before grows into its new land at its next dawn with no raid on (0: only when its fire or its standing next rises)
      } },
    // where the town's wall runs over water it stands on a bridge of stone (16-hearth/40-arches.js), in pixels: how high the
    // bridge is, how wide an arch and a pier, how far it goes on past the water on either bank, and how much dry ground
    // between two waters it goes on over
    arch: { high: 17, span: 18, pier: 8, bank: 7, join: 16 },
    // a border brazier, once lit, claims a ring of ground about it (r) past the walls. It must be set within reach of land
    // already claimed, and the town keeps no more of them than most[the fire's level]
    brazier: { r: 150, reach: 80, most: [0, 0, 1, 2, 2, 3, 3, 4, 4], least: 1 },   // (r 150: its ring holds a building of the largest size the town can raise, 2.7. least: one adding fewer squares of land than this asks before it is lit, 8.6)
    // a wayfire may be lit anywhere the warden can see from where they stand (near), and the town keeps most of them
    wayfire: { near: 200, most: 4, heal: 1.5 },
    // how many squares of the grid each kind covers, across and deep. A building whose picture grows wider than that as
    // it is raised takes the squares it needs, and there must be room beside it to grow
    footprint: {
      lamp: [1, 1], brazier: [1, 1], campfire: [1, 1],
      house: [2, 2], store: [2, 2], tower: [2, 2], well: [2, 2], shrine: [2, 2],
      farm: [3, 2], lumber: [3, 2], range: [3, 2], market: [3, 2], apothecary: [3, 2],
      keep: [4, 4], kennel: [4, 4], lodge: [3, 2],
      flowers: [1, 1], seat: [1, 1], paling: [1, 1], drywall: [1, 1], waypost: [1, 1], banner: [1, 1], firebowl: [1, 1],   // (the village's own: 58-decor.js)
      other: [3, 3]
    },
    // the works that may stand outside the land
    frontier: ['brazier', 'campfire'],
    // ground about the hearth that nothing is built on, each [from, to] across from the fire's middle, and from..to down
    // the screen: the hearth's own square (its benches stand in it); and the market place over the road
    // (the stalls, the cookfire, the notice board and the fountain), kept only from the fire that brings the stalls
    kept: { square: [-56, 120, 56, 174], market: [-60, 200, 60, 240] },
    keptFrom: { market: 3 },   // the fire's level from which each kept ground is kept (none named: always)
    // the step before a building's door, kept clear of the next building: for a small kind (2 by 2 or less) and a big one
    step: { small: 2, big: 8, upTo: 2 },   // (upTo: a kind whose foot is this many squares or fewer each way is small)
    // no building stands in a wall (16-hearth/47-land.js hWallFix): where the edge of the land, just outside which the
    // walls stand, runs through one, that stretch of the wall stands further out, past it. near: how far off a building
    // such a wall stands, [across the screen, up or down it], and how near to a wall a new building may come (as near as the
    // land itself lets it, so nothing on the land is refused for it); small: the same for a new thing one square wide, and
    // how near a wall may be to what stands there already before it gives way (a picture is up to 3 pixels a side wider
    // than its ground); wide: how near it may be to anything wider than a square before it does (more, for a gate's tower
    // is up to 11 pixels to a side of its wall); far: a wall goes no further out than this: so many pixels west and east of
    // the fire (the old road runs straight no further), and so many further north or south than the land goes at its deepest
    // (no ring of a border brazier reaches past that)
    wall: { near: [8, 10], small: [3, 0], wide: [5, 0], far: [820, 230] },
    // while a building is in hand: the ghost snaps to the nearest good spot within snap cells; the land is read for good
    // spots again when the town has changed, and every every ticks (shown as soft plots), and the camera's lean toward the
    // pointer is held still
    place: { snap: 2, every: 120, camStill: 1 },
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
    work: { base: 8, ref: 14, curve: .76, min: 4, crew: [1, .8, .65, .55], warden: 1.5, near: 34, hands: 2, hand: 1.5 }   // (hand: holding E at the blueprint, your work counts this many times more. 52-works.js)
  },
  // ---- the paths the town's people wear into the ground (47-freeform.js) ----
  // A square of ground a body walks over gains one (a whole crossing of it); every fadeEvery ticks all of it is kept
  // at fade of what it was. At faint it shows as a track, at worn as a path. cost: how dear the way-finder holds a
  // square of plain ground, a track and a path; speed: how much quicker a body goes along them. most: the most a square holds
  paths: { fade: .985, fadeEvery: 600, faint: 6, worn: 18, most: 60, cost: [1, .88, .74], speed: [1, 1.04, 1.1] },
  // ---- finding the way about the town (5-folk.js, 25-village.js, 47-freeform.js) ----
  // perTick: how many walkers may look for a way round in one tick (the rest walk straight a moment longer)
  route: { perTick: 5, most: 2400 },
  // ---- the trails of the home vale, and the paths to the town's doors (16-hearth/79-trails.js) ----
  trails: {
    hw: 5,   // half a trail's width, in pixels (the road through the town is 12 either side of its middle)
    door: 3,   // half the width of the path trodden from a door to the nearest road or trail
    reach: [760, 560],   // how far east or west, and how far north or south, of the hearth a trail may lead
    lane: 142,   // how far east or west of the hearth the two lanes leave the road, one north and one south
    laneLen: 150,   // how far each lane runs before it gives out into the trails
    round: [236, 132],   // the walk round the town: how far past the hearth, on the far side from its lane, it comes back to the road, and how far north or south of the road it runs
    link: 430,   // the longest one stretch of trail, from a road or a trail to the place it leads to
    most: 16,   // how many places trails are led to, at most
    apart: 96,   // a place nearer than this to one a trail already leads to gets no trail of its own
    offRoad: 56,   // nothing this near the road through the town needs a trail: it is on the road
    loops: 3,   // how many stretches are laid to close a loop (two ways round), at most
    loop: [130, 420],   // a loop is closed between two trails' ends, or an end and the road, this far apart
    wob: 22,   // how far a trail wanders off the straight line, at most
    clear: 16,   // the ground is opened this far either side of a trail's middle (no tree stands on it, or leans over it)
    marks: 44,   // trails that begin within this of each other share one waymark, which names them all
    speed: .93,   // how slow open ground is on a trail (1: open grass; the road is .88, so a trail is quicker than grass)
    cost: .85,   // what a trail's tile costs one finding their way (grass 1, the road .8): they take the trail
    doorMost: 14,   // the longest door path, in tiles: a door further than this from every road and trail has none
    mark: 9   // how near the mouse must be to a waymark for it to say where its trail leads
  },
  // ---------------- room to breathe (brief 5, part 3: a village that is less crowded) ----------------
  // Less on the ground, and more of it between things. The grass is painted in calm patches, not grain; less stands on
  // it; the wood stands further back from the road and is thinner; a new building keeps a gap to its neighbours.
  // Nothing here moves a place of the country or a building already standing (10-country.js, 3-overhead.js, 47-freeform.js)
  space: {
    jitter: .09,        // how much one pixel of grass differs in shade from the next (it was .24: the grain that made the ground busy)
    speck: .002,        // the share of grass pixels painted as a dark speck (it was .014)
    flower: .0012,      // the share painted as a flower, on open grass (it was .007 in the town and .006 in the wild)
    tuft: .006,         // the share of the town's own grass painted as a pale tuft (it was .1, in the two bands by the street)
    things: .45,        // the share kept of what stands on open grass in the wild: lone trees, bushes, boulders, flowers, gorse
    cut: .3,            // the share kept of the bushes and stumps where the town has cut the wood back
    second: .3,         // how many woodland tiles keep a second tree beside the first (it was .58)
    under: .4,          // the share kept of a wood's undergrowth: fern, saplings, the odd bush
    edge: [20, 26],     // how much further back from the road the wood stands: [out past the fire's light, in its light], world pixels
    gap: 8,             // the least gap, in world pixels, beside and behind a new building of three squares or more and its neighbours (on the 24-pixel grid: one empty square beside it, where there was none; before and behind, the step kept at each door already left a row. Decorations, fences and two small buildings keep none)
    lampEvery: 2,       // a lamp post at every so many gaps along the far side of the street (it was every one), the lamps past the gates as they were
    treeEvery: 2        // a garden tree behind every so many gaps of the far row (it was every one), set between the lamps
  },
  // ---- a friend in the town: two wardens, one hearth (16-hearth/98-together.js) ----
  coop: {
    raid: .5,           // how much larger a raid is for each friend in the town: with one friend, half as many again
    hands: 1,           // a friend's hands at a building going up count for this many of the warden's own
    near: 760,          // how far round a friend the host tells them of who is about, world pixels: a screen and a half
    hot: 4,             // every so many ticks the host says where everyone stands (15 times a second)
    cold: 12,           // every so many ticks it says what else about them has changed (5 times a second)
    folk: 6,            // every so many ticks it says where the townsfolk are (10 times a second)
    light: 15,          // every so many ticks it says what is in the store, how the fire burns and what hour it is (4 times a second)
    town: 30,           // every so many ticks it looks whether the town itself has changed (twice a second), and says so if it has
    noisy: 300,         // a part of the town that changes all the time is said this many ticks apart at most (every 5 seconds)
    me: 3,              // every so many ticks a friend says where their own warden stands (20 times a second)
    ease: .35,          // how much of the way to where they were last said to be a figure moves each tick
    hitMost: 400,       // the most one blow from a friend's game is believed to do, whatever it says
    revive: 150,        // ticks of the key held over a friend who is down to get them on their feet (2.5 seconds)
    reviveHp: .4,       // the share of their life they get up with
    reviveR: 28,        // how near the friend must stand to do it, world pixels (22 until the word said 'right beside you' and E did nothing)
    held: 45,           // ticks the fallen one's own count stands still after a friend's hands were last on them (told every 15)
    words: [5, 540],    // what the people you play with say, with QUEST POPUPS off: how many lines stand at once, and for how many ticks (9 seconds)
    plateOpen: 480,     // a friend's short plate (a name and a life, where their whole plate has no room under the map: a small phone, a low window), opened with a press to GIVE and CALL, shuts by itself after this many ticks: eight seconds
    lift: 32,           // over a page that fills the screen, what is said goes up from the foot by this many dots at most, to where the least of the page's buttons is under it (a bar of them along its foot: TAKE THE ROAD)
    lying: 420,         // a warden who has gone down counts as so much further off (world pixels) when what a foe leaves is handed to whoever is nearest
    downK: 6,           // a fall lasts this many times as long while a friend is on their feet and near enough to come (15 seconds, not 2.5)
    callLife: 360,      // ticks a friend's call stays marked on the ground (6 seconds)
    callGap: 120,       // ticks before the same warden can call again (2 seconds)
    give: [1, 5],       // the two counts the GIVE card offers beside ALL
    giveR: 48,          // GIVE reaches only someone this near you: a circle one longhouse wide (four cells of 24) about you
    askWait: 240        // ticks a friend's game waits for the host's word on something done out in the country before it offers it again (4 seconds)
  },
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
  },
  // ---- raising a building stage by stage; turning it, moving it and taking it down (16-hearth/59-construct.js) ----
  // stages: how far along (0 to 1) a new building is when its footings go in, and when its frame goes up (before the first
  // its ground is pegged out and what it is made of is piled beside it; after the second its walls rise inside the frame).
  // settle: ticks a finished building takes to settle onto its footings. move: what moving one costs, as a share (fee) of
  // all that went into it, each good rounded up. refund: what taking one down gives back of all that went into it. With
  // the old masters' plans made (a rare work: 60-explore.js) a move costs plans.fee and taking down gives back plans.refund
  construct: { stages: [.18, .5], settle: 28, move: { fee: .15 }, refund: .5, plans: { refund: .75, fee: 0 }, rubble: 2400 },
  // ---- what each part of the country gives, the pack mule, and the outposts at the waystones (16-hearth/60-explore.js) ----
  explore: {
    // the rarer things that grow out in the country, by the kind of region: [node, how many in a region of that kind, how many
    // more in each ring past the first]. Each node: the find it gives (into the satchel), how many a load, how many loads,
    // ticks of work for a load, days until it grows back
    nodes: { wood: [['heartoak', 1, 1], ['silverleaf', 2, 1]], fen: [['bogiron', 2, 1], ['nightshade', 2, 1]], crag: [['runeshard', 2, 1]], moor: [['silverleaf', 1, 0]], ash: [['runeshard', 1, 1]] },
    node: { heartoak: { reag: 'heart', per: 1, of: 2, t: 80, back: 6 }, silverleaf: { reag: 'silverleaf', per: 2, of: 2, t: 40, back: 3 }, bogiron: { reag: 'bogiron', per: 2, of: 2, t: 70, back: 5 },
      nightshade: { reag: 'nightshade', per: 2, of: 2, t: 40, back: 3 }, runeshard: { reag: 'runeshard', per: 1, of: 2, t: 90, back: 8 } },
    // what the dark's things leave besides what they always did: [kind, find, how many, how often]
    drops: [['dire', 'pelt', 1, .6]],
    // a ruin, a barrow or an old mine made quiet: the chance of a grimoire, and of a lost plan (in the highlands, more of both)
    ruin: { grimoire: .4, blueprint: .3, crag: 1.5 },
    // a stronghold taken, by its rank (stockade, fort, castle, fortress): blacksteel out of its forge, ember-hearts out of its keep
    spoils: { blacksteel: [0, 1, 2, 3, 4], emberheart: [0, 0, 0, 1, 2] },
    // the pack mule (with stables in the town): how much more it carries, how fast it walks, how close it keeps
    mule: { carry: 30, speed: 1.3, follow: 20 },
    // an outpost at a lit waystone: its price; what its cart brings home each morning, by the kind of region; the chance of
    // one of the region's finds with it; how fast the cart goes
    outpost: { cost: { wood: 30, stone: 20, iron: 6 }, most: 6, speed: .9, find: .5,
      cart: { wood: { wood: 10, food: 4 }, fen: { food: 6, ore: 4 }, crag: { stone: 10, ore: 4 }, moor: { food: 6, stone: 6 }, ash: { ember: 2, stone: 6 }, vale: { wood: 6, food: 6 } },
      finds: { wood: ['heart', 'silverleaf', 'pelt'], fen: ['bogiron', 'nightshade', 'wisp'], crag: ['runeshard', 'grimoire'], moor: ['silverleaf'], ash: ['runeshard', 'blacksteel'], vale: ['silverleaf'] } },
    // the rare works (made once each, at home): what each wants of the finds (and of the store), and what it does
    works: {
      beams: { rg: { heart: 3, silverleaf: 2 }, c: { planks: 10 }, build: 1.2 },
      poultice: { rg: { silverleaf: 3, nightshade: 1 }, c: { food: 10 }, salve: 1.5 },
      cloak: { rg: { pelt: 3, heart: 1 }, c: { food: 6 }, hp: 20 },
      tools: { rg: { bogiron: 4 }, c: { iron: 6 }, gather: .75 },
      edge: { rg: { nightshade: 3, wisp: 1 }, c: { iron: 4 }, dm: .12 },
      lanterns: { rg: { wisp: 2, runeshard: 1 }, c: { iron: 4 }, night: .78 },
      wards: { rg: { runeshard: 4, grimoire: 1 }, c: { stone: 20 }, gate: 1.33 },
      studies: { rg: { grimoire: 2 }, c: { ember: 4 }, ess: 20 },
      plans: { rg: { blueprint: 2 }, c: { planks: 10 } },
      blacksteel: { rg: { blacksteel: 3, emberheart: 1 }, c: { iron: 10 }, dm: .15, arm: .05 },
      hearthstone: { rg: { emberheart: 2 }, c: { relics: 2 }, fuel: .7 },
      lining: { rg: { hide: 4 }, c: { food: 4 }, arm: .05 },   // (5.11) hides out of the dens, made into leather under what you wear
      charms: { rg: { bonecharm: 2 }, c: { food: 2 }, night: .9 }   // (5.11) bone charms out of the dens, hung over the doors
    }
  },
  // ---- the satchel: a use for every find, by the fire it is found at (9.11: 16-hearth/88-satchel.js) ----
  satchel: {
    // four more rare works, made once each at home as the rest are (they join explore.works); each wants one of its find,
    // so the first one found has a use. at: what must stand in the town for it to be made (a building of that kind, any level)
    works: {
      collars: { rg: { fang: 1 }, c: { iron: 2 }, bite: 1.25, at: 'kennel' },   // fang collars: the kennel's beasts bite this much harder
      furs: { rg: { pelt: 1 }, c: { food: 4 }, warm: 1.5, at: 'forge' },   // fur cloaks: after dark the builders and recruits keep this much more of their pace (work.night), never past full
      salves: { rg: { root: 1 }, c: { food: 6 }, salve: 1.3 },   // mandrake salves: every salve mends this much more
      heads: { rg: { blacksteel: 1 }, c: { iron: 6 }, sdm: 1.1, at: 'forge' }   // blacksteel heads: your soldiers strike this much harder
    },
    // a spell the essence will not pay for burns a find instead: so many of it (take), the first of its path's list (by) carried
    // (a bone charm last: a den gives one at most, and the charms over the doors want two)
    spell: { take: 1, by: { hex: ['sigil', 'ash', 'bonecharm'], arc: ['ash', 'sigil', 'bonecharm'], rite: ['ash', 'sigil', 'bonecharm'] } },
    // a grimoire read (FORGE & MAGIC, LORE): so many of them (take); the kinds of old place one may tell of (the nearest
    // not yet found, whose page is not yet in the grimoire first)
    read: { take: 1, kinds: ['stones', 'obelisk', 'hut', 'crypt', 'tower', 'camp', 'clearing', 'cross', 'shrine', 'lair'] }
  },
  // ---- THE TOWN, FINDS (8.4: 16-hearth/60-explore.js hLedFinds) ----
  finds: {
    lines: 2   // a find's row says where it comes from in at most this many lines, and what uses it in as many (the rest: 'and 3 more', all of it in its tip)
  },
  // ---- the ways a town can be played, chosen when its world is forged (16-hearth/61-modes.js) ----
  // raids: how often they come (1 as always; 0 never), size: how many come, fuel: how fast the fire eats its wood, eat: how
  // much the town eats, build: how fast it goes up, come: how soon wanderers come (less is sooner), gather: how much more a
  // load gives, start: what the store starts with, moon: the Blood Moon every so many days (0 never), wagon: the coven's
  // wagon carries so much (the coven's own mule: no stables needed), out: days the Last Hearth may be cold before it is lost
  modes: {
    classic: { raids: 1, size: 1, fuel: 1, eat: 1, build: 1, come: 1, gather: 0, moon: 7, start: {} },
    realm: { raids: 0, size: 1, fuel: .5, eat: 1, build: 1.5, come: .7, gather: 0, moon: 0, start: { wood: 80, stone: 60, food: 40 } },
    nomad: { raids: .5, size: 1, fuel: 1, eat: 1, build: 1, come: 1, gather: 1, moon: 7, start: { food: 20 }, wagon: 40, safe: 220, heal: 1.5 },
    last: { raids: 1.4, size: 1.3, fuel: 1.6, eat: 1.25, build: 1, come: 1, gather: 0, moon: 4, start: {}, out: 1 }
  },
  // ---- how hard the country is (3.6; 16-hearth/73-difficulty.js): EASY, NORMAL or HARD, chosen on the title beside NEW
  // TOWN, kept with the town and changed from the pause menu. Each is a multiplier, 1 as the country was made:
  difficulty: {
    // foeHp, foeDm: the health and the harm of everything not yours that is born from now on (the wild, the dark, rivals and
    // outlaws); raid: how many come to a raid; warn: how far off the horn is heard (more is earlier); wound: how long the hurt
    // lie abed; fall: what going down costs (the food the road home takes, and how much breath and pace the weary lose);
    // capHp: a captain's health, on top of foeHp
    easy: { foeHp: .8, foeDm: .75, raid: .75, warn: 1.5, wound: .6, fall: .5, capHp: .9 },
    normal: { foeHp: 1, foeDm: 1, raid: 1, warn: 1, wound: 1, fall: 1, capHp: 1 },
    hard: { foeHp: 1.2, foeDm: 1.2, raid: 1.25, warn: .75, wound: 1.4, fall: 1.5, capHp: 1.1 }
  },
  // ---- fights you can see (3.8; 16-hearth/74-sight.js) ----
  view: {
    crowd: { gap: 6, near: 40, foe: 3 },   // (3.8) two of one side, each within near px of its foe, keep r + r + gap apart (else 1.5), so neither hides the other in a press; two foes at grips keep r + r + foe (no one stands inside the one it strikes; not a captain, a leader or a lord, whose fights are tuned close)
    hush: { r: 48 },   // (3.8) while a foe closer than this goes for the warden, the prompt of what could be done here waits (its words would lie across the fight)
    // canopy: a tall thing of the country (a tree top, a great stone) within r pixels of the warden, of anyone in a fight
    // (struck or striking within fight ticks, or winding up a blow), or of whoever is under the pointer fades to alpha,
    // easing there (and back) over ease ticks. Before this, only a tree the warden stood right behind faded, to .4.
    // foe: and about any foe within this many pixels of the warden that is not lying unseen, so that it is seen whole, in
    // its own colours (nobody is outlined: kept plain. As near as a pack growls: beasts.growl)
    canopy: { r: 110, alpha: .25, ease: 18, fight: 180, foe: 210 },
    // (8.8) lots: a tall thing standing in front of a building (its foot lower on the ground than the building's foot)
    // whose picture comes within pad pixels of the building's fades as above, whoever is near or not: leaves never hide
    // a building. land: the pointer finds a building while the warden stands on the town's land or within this many
    // pixels of it (a building out by a border brazier too); with a foe near, a click on one says why not, once
    lots: { pad: 4, land: 40 },
    // through: how faint whoever is under the leaves (or behind a wall) is drawn through them, in their own colours. No
    // outline by side and no ring underfoot: a foe is not marked out in red (kept plain, 74-sight.js)
    through: .55,
    // night: how far the warden's own warm light reaches (it was 62), and the torch every raider carries once the dark
    // is deeper than dark (fire-raisers carry their own). deep: how dark the night falls, the same all over the country
    night: { me: 78, raider: 30, dark: .25, deep: .6 },
    // pops: damage numbers. At most `most` at once (the oldest goes); the same number on the same one within merge ticks
    // is one number, counted ('12 x3'); each new one takes the next place of ring about the one struck (x, y from its
    // head); the warden's own wounds stand side pixels to its left, in their own colour
    pops: { most: 8, merge: 40, side: 14, ring: [[10, -4], [-10, -7], [13, 4], [-13, 2], [3, -13], [-4, 7]] },
    // edge: a blow on the warden from a foe outside the inner `inner` of the screen flashes a marker at the edge of the
    // screen, pointing at who struck, for t ticks; a fight of yours out of view (a blow on or from one of yours within
    // fight ticks) pulses on the corner map and has an arrow at the edge
    edge: { inner: .7, t: 120, fight: 150 }
  },
  // ---- a camera you can trust (6.9, and the camera's half of 6.2; 16-hearth/82-camera.js) ----
  cam: {
    // zoom: base is the zoom that shows about px pixels of the world from the top of the screen to the bottom (never less
    // than 2). On foot the wheel goes out to min (it stopped at 2: at 1280x720 it could only go in) and in to base + up,
    // in whole steps so the pixels stay crisp. The command view keeps its own rule: a step further out than on foot
    // (7.1) across: the least of the world, in its own pixels, that the screen's width shows at the base zoom: a phone held
    // upright is narrow, and by its height alone it showed 180 across. fine: the step of the zoom on a phone, whose picture
    // is drawn for a bigger window and shown smaller (so no pixel of it is a whole one either way); a computer keeps whole steps
    // pinch: how far two fingers must spread or close, as a share of where they began, for the next step of the zoom
    // (9.2) FIELD OF VIEW is any number of degrees, and stands the view nearer or further out as an eye's would
    // (16-hearth/63-calm.js hFovK), wherever the wheel is. least: the furthest out it may stand, in pixels of the
    // screen to one of the world; far: but never so far that more of the world than this is seen across and down (its
    // ground is painted and kept: 10-country.js); grain: the zoom is a whole number of these to one, so that the
    // squares of ground meet on whole pixels of the screen
    zoom: { px: 350, min: 1, up: 2, across: 440, fine: .5, pinch: .18, least: .45, far: [2816, 1664], grain: 16 },
    // ease: the share of the way to where it wants to be that the view closes each tick of the game (it was each frame
    // drawn: twice as fast at 120 Hz as at 60, half as fast on a phone at 30). still: the share while the warden stands
    // (slower than stillV px a tick); settle: within this many pixels of the screen it is there, and stops dead
    ease: .14, still: .3, stillV: .15, settle: .5,
    // lead: the view runs ahead of the way you go, eased in at `in` a tick and back at `out` once you stop (it was .045
    // both ways, a frame: the view drifted on for a second after you stopped, and a click landed on something else);
    // under `rest` pixels of the world once you stop, it is none at all (the view stops dead, not a hair a tick)
    lead: { in: .045, out: .25, rest: .1 },
    // threat: a known threat near (a great foe whose bar is up; a stronghold whose horn has gone, with you at its walls)
    // draws the view k of the way toward it, aimed to stand it in the middle of what the bars across the top leave of the
    // screen (top: what they cover, in the interface's pixels). The warden is kept no nearer the sides than `side` of the
    // width, its feet no lower than `low` of the height from the bottom, its head `pad` under the bars
    threat: { k: .6, side: .25, low: .2, top: 85, pad: 20 },
    warm: 3, wait: 30, pad: 64,   // the wheel out: the wider view waits until the ground it takes in (and `pad` pixels of the world round it, for the lean and the lead) is painted, `warm` squares a frame, `wait` frames at most (a bare square was seen for a frame)
    panMost: 6,   // from above (TAB) the keys move the view 13 pixels of the screen each 60th of a second, whatever the frames: after a stall of the page, no more than this many 60ths at once
    // fog: by day what nobody of yours has seen lies under a light mist (alpha `day`, colour dayCol), not the near-dark
    // it is by night (it was .9 of a dark grey at noon too: from above, at 10 in the morning, the land looked like night)
    // past: a stretch known at one stroke (the home vale, or one your scouts have mapped) is opened unevenly past its straight
    // sides, so that it does not end in ruled lines: so many squares of 64 world pixels further, at the least and at the most
    fog: { day: .5, dayCol: [96, 98, 116], past: [.6, 4.6] }
  },
  // ---- menus and pausing (6.12; 16-hearth/83-holds.js) ----
  hold: {
    book: 0,   // how fast the day runs while the ledger (B T K F U J L) or the realm (R) is open: 0, it waits, as over the war table and THE ROAD (it ran on at 1x: on a phone, morning to afternoon)
    esc: 600,   // an Escape within this many ms of the real clock after a panel, a question or a card was shut (by Escape, or by a press) opens no pause menu: a stray second press
    world: 600,   // ticks THIS WORLD's card stands at the start of a new world (10 s at 1x); it gives way at once to a banner, a card or a toast
    worldMin: 240,   // put away before it had stood this many ticks (4 s), it comes again at the next quiet moment
    worldAgain: 3,   // ...but no more often than this: then the pause menu's THIS WORLD keeps it
    worldBy: 2400,   // ticks after the line that names the traits (40 s at 1x) within which the card must come, or it does not: it is for the start, never in between later things
    press: 250,   // ms: a panel, a question or a card gone within this long of a press of a key, a button or a finger was shut by it (a click on its x), as by Escape
    deny: 40   // ticks: a number across the top pressed with foes near says 'not now' over the warden, and not again until that word is this old
  },
  // ---- spells explained (3.7; 16-hearth/75-spells.js) ----
  spell: {
    // say: a word over the warden for a cast that did not go (NEEDS 8 ESSENCE, READY IN 0.5s, TOO FAR) is not said
    // again within say ticks; slack: how far past a spell's reach the pointer may be and the spell still be thrown (at
    // its reach); out: on a phone (or a press on a slot), a foe within reach + out and none nearer is TOO FAR
    say: 40, slack: 12, out: 160,
    // fly: a bolt thrown at a foe flies on past where it was aimed, out to its reach and fly pixels more (it used to end
    // at the aimed point, and a bolt the foe stepped out of fizzled there without a word: now it says MISS)
    fly: 30,
    // ring: how long the ring of a spell's reach (and the line to the pointer) stays on the ground after a cast, or a
    // cast that did not go, when the key is not held
    ring: 45,
    // guard: a shield struck by n bolts within `within` ticks staggers (stagger ticks) and is open (blocks nothing) for
    // open ticks: GUARD BROKEN. Each bolt it takes before that says BLOCKED
    guard: { n: 3, within: 360, stagger: 40, open: 180 }
  },
  answer: {
    // (3.10) a raider struck by `bolts` of the warden's spells within `within` ticks answers the caster: he turns on
    // them, or (a captain, or a bow, who shoots the caster anyway) sends the nearest of his men with a blade, for hold
    // ticks, while the caster is within reach px of him. At most `most` of a raid answer a caster at once
    bolts: 2, within: 240, hold: 420, reach: 420, most: 3,
    // cast: the warden counts as casting this long after a cast; a raid's bow with a caster in its reach scores them
    // pref better (and 30 more once it is shooting them: it keeps on)
    cast: 300, pref: 80,
    // torch: a fire-raiser struck turns on whoever struck it for this long; nobody striking it, it goes back to its fire
    torch: 180,
    // once a raid is in the town: a raider after the warden more than `out` px beyond the walls turns back to the
    // town, and does not take the warden up again for `back` ticks; while the warden stands more than `gate` px beyond
    // the walls, at most `chase` of the raid go after them (the bands as bodies stay on the town). Within `near` px the
    // warden is fought wherever they stand
    out: 350, back: 300, gate: 60, chase: 2, near: 50
  },
  know: {
    // (3.9) the plate over a foe: its name, its health and how it would go for you alone against it (●○○ to ●●●).
    // lock: how long after you last struck a foe (or it struck you) its plate stays over it; first: how long the plate
    // stays over the first of a kind you see; most: plates at once (the pointer's, the lock's, then the first seen)
    lock: 180, first: 180, most: 3,
    // edge: a kind is seen (its bestiary page written, its word said) only once its feet stand this far inside the
    // screen's edges, not when it is a step beyond them (where the view draws it, out of sight)
    edge: 8,
    // rabble: a soldier of a raw squad running after a foe who flees, still this far behind them, in a raid: RABBLE is
    // explained, once (the army panel's own words, where it matters: a drilled squad lets the beaten go)
    rabble: 30
  },
  // ---- what a great fire brings: from this fire on, every town has the lord of the field's calling (61-modes.js) ----
  // army: how hard the soldiers strike; spoils: what a raid beaten leaves. (The witch's calling was all spells, and
  // there are none now, so no calling is chosen)
  vocation: { fire: 3, lord: { army: 1.15, spoils: 1.5 } },
  // ---- the Blood Moon (16-hearth/62-endgame.js; the night itself, its warnings and its words: 85-moon.js) ----
  moon: {
    first: 6,   // the first day it may rise
    from: .65,   // the hour of the clock it rises on its day: dusk (the HUD's word for that hour says when it comes)
    until: .94,   // the hour it sets: dawn, when the calendar turns the day (it lasts until then, whatever the day does; 'until dawn' is said only while this is dawn)
    warn: [.54, .2],   // told from this hour of the evening before ('Tomorrow night the moon rises red', feed and HUD); and on its day, from this hour, the HUD says when
    size: 1.6,   // the warden's raid it brings is so much bigger
    waves: 3,   // howls through the night, each bigger than the last; the last brings a champion
    at: [0, .3, .6],   // how far through the night each howl comes (sooner if the field has stood empty for lull ticks)
    share: [.25, .33, .42],   // each howl's part of the horde
    horde: [6, 2, 30],   // the dark's own, down both roads: [so many, so many more for each level of the fire, at most]
    kinds: ['dire', 'wraith', 'cultist'],   // what the dark sends down the roads under it
    knight: 5,   // and from this level of the fire, corrupted knights among them
    def: { soldier: .5, tower: 1, wall: .5 },   // and so many more for each soldier fit to fight, each tower and each level of the wall: a town that can hold more draws more
    split: [.45, .3, .25],   // of each howl, the shares that go for the hearth, for the houses and for the store
    douse: .006,   // what each of them at the hearth tears from its fire, every 30 ticks
    douser: { out: 600, dark: 12000, cry: .25 },   // each howl's bog wraith makes straight for the fire: out, ticks at it before the fire goes out; dark, ticks it then stays out unless lit again (past dawn); cry, the share of out it has stood there unstopped when every squad posted in the town turns for it
    hit: 45,   // ticks between blows at a house or at the store
    wear: 21,   // blows at a house that tear it down a level
    rally: .3,   // the share of those blows a house has taken when every squad posted in the town turns for the one at it
    spoil: 12,   // goods each of them at the store spoils, one a blow (food or wood, whichever there is more of), before it turns for the hearth
    lull: 1500,   // ticks of a field with nothing of the moon's on it before the next howl comes early; after the last, stragglers
    straggle: 2,   // how many stragglers come at a time, after the last howl
    champ: { hp: 2.4, dm: 1, k: 1.2, seek: 700 },   // the hollow warden, the last howl's champion, against a corrupted knight: hp, its health; dm, its harm; k, its height; seek, how near the warden must be for it to come for them (past the soldiers)
    reward: { relics: 2, ember: 10 },   // what the town has for seeing it out with its fire burning
    heart: 1,   // and ember-hearts into the satchel
    bonus: { fire: .25, relics: 1, ember: 5, heart: 1 }   // more for how well it went: relics if the dark took less than fire of the fuel and never put it out; ember if no roof was lost; ember-hearts if the champion fell
  },
  // ---- Rekindle the Ember (62-endgame.js) ----
  // fire: the town level from which the ember may be rekindled (9.8: a HIGH BEACON. Or every warden's hall taken, or a Last Hearth gone cold).
  // hold (9.8, the owner's choice): days the fire must have stood at `fire` before that road opens (scripted good runs reached V on
  // days 7-9, before the brief's "about day 12-16"); at wait.fire (VI, the old road) it opens at once.
  // or (9.8): the other road to it: a second blood moon (moons) weathered with the fire at moonFire or higher.
  // wait (9.8): rekindled with the fire at this level or higher, the ember is worth k times as much (LEGACY: "at VI: worth 30").
  // legacy: what each thing done is worth, in embers of legacy; nr: each New Realm past the first, the dark is so much stronger
  // and the legacy so much richer. heir: the heirlooms bought with banked embers, kept from one realm to the next: cost, by
  // level; stock: wood, stone and food each new town begins with (and at once, when bought); carry: more in the pack;
  // dm: harder blows; fuel: the hearth eats so much of what it did
  rekindle: { fire: 5, hold: 3, or: { moons: 2, moonFire: 4 }, wait: { fire: 6, k: 1.5 }, legacy: { fire: 2, tier: 2, taken: 2, moon: 1, days: .1 }, nr: .1, nrLegacy: .25,
    heir: { stores: { cost: [3, 6, 10], stock: 40 }, pack: { cost: [3, 6, 10], carry: 8 }, blade: { cost: [4, 8, 12], dm: .1 }, hearth: { cost: [4, 8], fuel: .85 } } },
  // ==== never trap the player: the calendar, a fall and the waking after it, raids that end, orders that end ====
  //
  // ---- the hearth's one calendar (16-hearth/1-hearth.js) ----
  // dawn: the hour of the clock (0 to 1) at which the town's day turns: for the HUD, the pause menu, the war table, the
  // realm, the chronicle's stamps and every "until day N"
  calendar: { dawn: .94 },
  //
  // ---- a fall, and the waking after it (16-hearth/15-warden.js, 64-waking.js) ----
  // down: ticks on the ground before the waking
  // grace: ticks after waking in which nothing can harm the warden and no foe may choose them (it ends early when they
  // strike). 600: ten seconds, so a woken warden is never felled again within 10 s of waking (was 300); safeR: the warden never wakes with a foe nearer than this
  // clearR: whatever is still nearer than this to where they wake is moved off first; and at home, every wild thing in
  // the town is driven off before they wake
  // stoneNear: a place still held by something hostile this near a lit waystone, and nobody wakes at that stone
  // out: the ticks of grace on stepping out of the keep, and on coming in off the road
  // weary: what a fall costs. Until the next dawn the warden's breath comes back at `breath` of its pace and they run at
  // `run` of theirs. A second fall the same day adds nothing
  // home: RETURN TO THE HEARTH. t: ticks on the road; food: what it costs the store (what there is, if there is less;
  // nothing at all from nearer the fire than `free`); far: past this far from the fire, a raid's alert offers it; offer:
  // ticks the offer stands after waking away from home
  fall: { down: 150, grace: 600, safeR: 250, clearR: 200, stoneNear: 300, out: 180, weary: { breath: .6, run: .92 }, home: { t: 120, food: 6, free: 320, far: 800, offer: 1500 } },
  //
  // ---- a raid (16-hearth/7-raids.js, 63-director.js) ----
  raid: {
    // giveUp: a raid that has gone nowhere for this many ticks gives it up (it was 15000: four minutes and more)
    giveUp: 7200,
    // standOff (3.2): a raider who only stands off (a bowman with nobody of his band left standing to close for him, or
    // the last of his band with no foe within near px of him) gives it up after t ticks of it, and runs for home, marked
    standOff: { t: 600, near: 90 },
    // leash: once they are in the town, raiders do not follow the warden further than this past the land's edge
    leash: 200,
    // sack: what a sacked hearth loses. share: of everything in the store; burn: buildings harmed (one of two levels or
    // more loses a level; with none such, one is set alight); taken: the chance someone is carried off (never from a town
    // of four or fewer); hold: ticks they must stand at the hearth with nobody to stop them; yield: once the warden hides
    // and lets them, they have it within this many ticks whatever stands in the way; out: ticks after a sack, a payment or
    // a rout by which the last of them is gone from the field
    sack: { share: .34, burn: 1, taken: .25, hold: 900, yield: 1500, out: 1500,
      keep: 1,   // (4.12) a sack never leaves less wood than this many days of the fire's upkeep
      doused: 2400,   // ticks a doused fire takes to catch again by itself (it was a bare 2400 in the code)
      relight: 6,   // wood it takes to relight a doused fire early, holding E (USE) at the hearth
      relightT: 75,   // ticks the warden holds E to relight it
      goal: .5,   // the rebuild goal asks back this share of what was taken (no raid comes meanwhile: pace.sackRest, a day)
      goalDay: .8 },   // and never more than this share of a day's income of it, so that it can be met within the day
    // (4.12) the hold meter's alerts: a horn and a line, wherever the warden is, when the hold passes each share of it
    alert: { at: [.5, .8], ring: 74 },   // ring: the ring drawn about the fire, in pixels
    // (4.1) the horn: at least s seconds before the first band is at the walls (a band whose road is shorter waits at its
    // start until it is that far off); a watchtower adds tower[level] seconds and says who and how many; the bell rings
    // bell seconds before they come, wherever the warden is; on EASY the s is longer (difficulty.warn), never shorter
    warn: { s: 30, tower: [0, 15, 25, 35], bell: 30 },
    // (4.2) a band never stands about: no step of step pixels nearer what it came for, nobody of it striking or struck,
    // for still ticks, and it commits (at whoever is within see pixels, or at the gate that keeps it out, or home);
    // a band that stands off and shoots does so for no longer than skirmish ticks; tries: commits before it gives it up
    commit: { still: 420, step: 24, skirmish: 360, see: 320, tries: 3, hyst: 60, bowHack: .5 },
    // (4.3) a probe: early raiders on day day or before, else at least n, or share of the raid's size
    probe: { day: 2, early: 2, n: 3, share: .5 },
    // (4.15) a raid that breaks runs: every raider of it walks off by the nearest road at pace and fights nobody, and is
    // gone once edge pixels past the land's edge and out of sight (or past it by far at any rate); t: ticks by which the
    // last of them must be gone; rally: only with a captain standing, or a band still to come
    rout: { pace: 1.2, edge: 140, far: 520, t: 1200 },
    road: { off: 40, round: 60 },   // (4.1/4.15) a raid's road keeps this far off the town's own land, and goes round it: a band for the far gate never comes out inside the walls; round: how far past that a road found by no search rounds the town's corners
    // payoff: what they can be paid to go home for, after a second fall in one raid: base, and per for each of them still
    // standing, in food and again in wood
    payoff: { base: 8, per: 3 },
    //
    // -- the raid director: how often they come, who comes, and what a raid leaves behind it (63-director.js) --
    //
    pace: {
      gap: [27000, 36000],   // ticks from one raid's end to the next's start, town-wide: three quarters of a day to a day (a day is 36,000)
      first: [5400, 10800],   // ticks from 'their scouts have seen your light' to the first raid
      firstDay: 3,   // raids begin on this day, or once the first trained soldier stands (never because of the drill yard alone)
      sackRest: 36000,   // after a sack, no raid for this long: the winner is home with your stores
      rivalCd: { bold: 1, wary: 1.4, sly: 1.1, cruel: .8 },   // days a rival waits after a raid you break, by trait (half that after one that only went home)
      sackCd: 1.5,   // days the rival who sacked you waits
      soloStretch: 2,   // the gap times this when only one rival could raid at all: peace with two means fewer raids, not the same from one
      cowed: 1,   // days a rival sends no raid and no tribute ask after a crushing defeat; their next rider asks for peace instead
      fitHalf: .5,   // no raid starts while fewer than this share of your trained soldiers are fit: a sighting, or a probe of probeN, instead
      probeN: 2,
      lordDown: 2,   // days a lord carried off your field leads no raid: a captain rides for them
      nightCap: 1,   // raids a night, town-wide (a pincer is one), until the fire is level nightFire
      nightFire: 5,
      moonQuiet: 1,   // the day before a blood moon is quiet; on the moon night the moon's own raid is the only one
      breather: 3600   // ticks after a raid with no roaming pack and no ambush inside the lamps
    },
    //
    // -- terms: riders, peace asked for and peace bought (63-director.js) --
    //
    terms: {
      days: 4,   // days of peace a payment buys
      base: { food: 6, wood: 10 },   // the price of peace: this, plus perStr for each point of the rival's strength
      perStr: { food: 2, wood: 3 },
      iron5: 4,   // and iron, from strength 5
      cruelK: 1.6,   // a cruel rival asks this much more
      refuseGrudge: 2,   // a cruel rival with this much grudge sells no peace: a counter-offer instead (double the iron)
      yes: { bold: .45, wary: .75, sly: .6, cruel: .3 },   // the chance a rival takes half-price terms, by trait (halved while they hold a grudge)
      answer: .3,   // ASK FOR TERMS is answered after this much of a day (always within the day)
      burn: { watch: 2.5, perStr: .35, night: .7, few: 1.3, many: .7 },   // BURN is a small party against the watch, not the garrison: the watch is worth watch plus perStr for each point of the rival's strength (by night, times night); a party of three or fewer counts few times, of six or more many times
      help: { n: 2, food: 20, wood: 30, iron: 6 }   // after a second sack a House you are sworn to sends n soldiers, or this cart
    }
  },
  //
  // ---- the riders, the rivals and their borders (brief 4.10: 63-director.js, 7-raids.js hEnvoy, 24-realm-ui.js) ----
  //
  envoy: {
    // a rider asks for tribute ahead of a raid on its way to you (never the first raid, never from the cowed or those at
    // peace): from strength `str`, with this chance by trait, at most once every `gap` days, `after` ticks into their
    // march. The price: wood and food, each base plus so much a point of strength, and iron from strength 5; paying
    // turns the band back and buys `days` days of peace
    tribute: { str: 2.5, p: { bold: .5, wary: .35, sly: .45, cruel: .6 }, gap: 2, after: 150, wood: [10, 3], food: [6, 2], iron5: 4, days: 3 },
    part: { now: .5, due: 2 },   // PART NOW: this share of the price now, the rest due in `due` days (unpaid then, the peace is broken)
    iron: 4,   // PAY IN IRON: one iron for this much of the wood and food asked (from the iron store only)
    time: { days: 1, more: .25 },   // ASK FOR TIME: the band turns back, and the rider comes again in `days` days asking this much more
    cowed: { iron: [8, 1], food: [6, 2], wood: [10, 2], days: 4 },   // after a crushing defeat they pay YOU: base plus so much a point of strength, and ask for this many days of peace
    peace: { days: 4, iron: 10 },   // peace offered by a rival you have beaten (twice, after the raid; or once, ahead of their next band): its days, and the cart of iron that seals it
    peaceFor: 2,   // a rider owed with an offer of peace is dropped once this many days have gone by without it (the moment has passed)
    rival: { cost: 10, road: 2.2, ease: 1 },   // an envoy to a rival (R > HEARTHS): its silver; out and home in this many times the road's length; how much of their grudge it talks away
    house: .75,   // sworn to the House that rides with a rival, their peace costs this much of the price: the House speaks for you
    border: { r: 320, again: 1800 },   // the ring drawn round a rival's hall this far past its walls; inside it, a warning (again only after this many ticks outside it)
    why: 8,   // reasons for a grudge kept with the town (the context line names the latest)
    // (9.6: 89-peace.js) peace that lasts, and lords that fall
    again: 2,   // after a truce ends (or since their last offer of peace), a rival beaten this many more times sends a rider offering peace again
    eve: .6,   // the evening before a truce ends, how far past dawn the day is when it is said ("Ilse's peace ends at dawn"): .6 is dusk
    lord: { str: 1, band: .75 },   // a lord carried off the field: their hall's strength falls this much at once, and their next band (not a probe or thieves) comes this much of its size
    heart: { downs: 3, days: 8, gift: 2 },   // a lord carried off this many times loses heart: their next rider offers a long peace (days, and the peace's cart of iron) or tribute (the cowed rider's gift, times gift, and peace.days)
    yield: { str: 1.5, beat: 2 }   // a rival whose lord lies abed yields their hall, if you will have it, while their strength is this or less (a hall manned by its strength: 17-sites.js hSiteComp), and once they have been beaten at your gate `beat` times (the owner's choice: one beating made it a day-7 windfall in a third of the scripted runs)
  },
  //
  // ---- the war table's parties (brief 4.11, 4.14: 18-wartable.js) ----
  //
  war: {
    showPct: 1,   // the chance in a hundred beside the word wherever a party's odds are told: as they go, on the road, and in the telling
    folk: { work: 1.5, seen: 1.5 },   // one of your folk sent to SCOUT: so much longer at the looking; and so much likelier to be seen (they run for it: never cut down, but fewer places are named)
    scoutGoal: 5,   // the early goal SCOUT THE COUNTRY: this many regions on the war table (or one scouting party home)
    wear: { k: .45, most: .6, gate: .3, str: .3 }   // a party thrown back still wears the place down: at least one of those holding it (k times the odds' ratio of them, at most `most`); a stronghold's gate loses this share; a rival this much strength
  },
  //
  // ---- far out (16-hearth/17-sites.js hFarOut) ----
  //
  // How far out in the wild each part of the country counts as, and how often something is met there. The land itself is as
  // light there as at home, by day and by night
  farout: {
    ring: [0, .15, .48, .82, .95],   // so many regions out from the fire: none, one, two, three, four (0 to 1)
    land: { vale: 0, wood: .05, moor: -.08, fen: .1, crag: .02, ash: .14 },   // so much more, or less, by the land (all of it from a region and a half out)
    clear: 460,   // world pixels off the town's street within which it is less, while the hearth burns
    stone: [.2, 130, 600],   // about a lit waystone: the share of it left, out to the first many world pixels; all of it past the second
    own: [.25, 170, 640],   // the same about a place of yours
    taken: .45,   // the share of it left over a region you have taken
    // what turns up in the wild: up to so many times as often, furthest out, and so many times fewer at a time, so that no
    // more of it, and nothing stronger, comes in an hour than near home
    often: 2.2
  },
  //
  // ---- the fire's own light (16-hearth/33-firelight.js) ----
  //
  // How strong the hearth's warm light is after dark over all it lights, close in, and close in by day; and how far after
  // dark what a lamp or a lantern lights is turned to the colour of fire, and what the warden's own light does (0 to 1)
  firelight: { far: .3, near: .34, day: .2, lamp: .75, own: .6 },
  //
  // ---- the fire while a world is made or opened (16-hearth/99-blaze.js) ----
  //
  // What is on the screen from the press of PLAY until you stand in the world: a fire that comes to life in the dark. It
  // grows no faster than this however quick the computer is, and no further than the work has come
  blaze: {
    grow: 3.3,   // seconds from the first spark to its full height
    open: .7,   // seconds in which the view opens when it goes up (twice as long with SCREEN MOTION: CALM)
    // the ways it comes to life (WAY, in hBlazeEngine, says what each is), and how often each beside the others; 0: never
    ways: { run: 1, three: 1, smoulder: 1, spire: 1, ring: 1, gust: 1, wake: 1, twins: 1, leaves: 1, climb: 1, hollow: 1, gather: 1 },
    rest: 5,   // a way comes again only after so many fires of other kinds
    wait: [.1, .8],   // the work that holds the page still begins so many seconds after the fire is up; and so many after it was lit at the latest
    settle: 1.2,   // the first looks at the town are taken behind the fire until they come quickly, and after so many seconds they are waited for no longer (two are taken in any case)
    hurry: 3,   // after a key, a click or a touch, or where you only come back into the same town, it grows so many times as fast once the town is ready
    late: 1.7,   // and so many times as fast to make good the time it had to wait for the work
    grace: 60,   // a friend who comes into a town that goes on is safe behind the fire, and for so many ticks (60 a second) after the view opens
    loud: 1   // how loud it crackles and goes up (0: not at all)
  },
  //
  // ---- the fireside (16-hearth/56-fireside.js) ----
  //
  // What makes the fire home: people sit about it, sleep by it and wave you in, a dog lives there, and you sit down too if
  // you stay. It changes nothing but how home feels
  fireside: {
    sit: 270,   // ticks the warden stands still by the fire before they sit down
    near: [64, 14, 40],   // how near it that is: world pixels to either side, behind it, and before it
    seat: .3,   // by day: how often someone idle goes and sits by it, out of the times they look for something to do
    up: .705,   // until this time of night (the clock, 0 to 1) people sit up by the fire: all those with no bed of their own
    late: 4,   // and so many of the rest
    rolls: 6,   // at most so many bedrolls beside it, for those with no bed
    out: 430,   // you have been away: so many world pixels from the fire
    meet: 270,   // and you are met so near it
    met: [1500, 5400],   // ticks before the dog makes as much of it again, and before the people do
    dog: {
      after: 420, from: 470,   // it comes so many ticks after the first fire is lit, from so many world pixels along the road
      walk: .55, trot: 1.15, run: 2.05,   // world pixels a tick
      lie: [900, 2600],   // by day, ticks before it gets up for a stroll
      joy: 110, heel: 420, walkOut: 900,   // ticks it dances about you, then keeps at your side; and at most, when it sees you off
      leash: 30, see: 260,   // so far past the end of the street it goes with you, and then sits so many ticks looking after you
      bark: 200, hear: 430   // how far off it barks at a foe, and at night hears one
    }
  },
  //
  // ---- the map on M, the war table one tab over (brief 6.8, 6.13: 16-hearth/97-map.js) ----
  //
  map: {
    zoom: [.5, 1, 2, 3],   // the map's scales, in screen pixels for each tile of the country (16 world pixels): the wheel and the + / - buttons step through them
    at: 2,   // the scale the map opens at, the first time (an index into zoom): near enough to see the town's roads
    rumours: 3,   // pins for the nearest places folk tell of (a spell or rune found there, from the SPELLS and RUNES pages), at most this many
    walls: 1800,   // ticks the minimap's walls blink, with "the walls are wider" under it, after the walls move out
    news: 6,   // pins on the war table for places WORD ON THE ROAD named that are still in fog, at most this many
    here: 120,   // world pixels: a place nearer you than this is "here" on the map's side column, not "a short way" off
    look: 30,   // ticks between looks at how wide the walls stand: "the walls are wider" comes at most this late after they move
    bright: .16,   // how much the war table lifts the land you have seen (0: as dark as the map)
    // the black ink over what nobody of yours has seen, on every map (32-fog.js hInkPaint). creep and soft together no more
    // than .4, or ground that has been seen is never quite clear of it
    ink: {
      col: [7, 6, 10],   // its colour
      creep: .26,        // how far it runs in over the edge of what has been seen, more here and less there (0: evenly)
      soft: .14          // how soft its edge is (never 0: the smaller, the sharper)
    }
  },
  //
  // ---- raids with a decision in them (brief 4.9: 78-twists.js) ----
  //
  twists: {
    from: 2, p: .55,   // once the town has stood this many raids, and has a wall, this share of the raids the director sends bring a twist (never the same twice running)
    ram: { speed: .4, every: 180, share: .08, burn: 110, crew: 2, reach: 34 },   // a ram: its pace; a blow at the gate every so many ticks, each this share of the gate's whole; ticks of E at it to set it alight; the men who push it; how near you must stand to set it alight
    grab: { n: 2, far: 900, short: 40, pace: .62, folk: 5, reach: 12, at: 900, most: 1500, out: 16 },   // snatchers: how many; how far down the road past the gate they must get with someone (or as near it as the ground lets them); how far short of that their way out stops, wherever the nearest ground lies; the carrier's pace (laden: the warden runs about 1.9, so a chase is a fair one); only from a town of more than `folk` people; how near they must get to take someone; they slip in at the far gate once the band is this near its own; ticks they look before they give it up; within this of their way out they are out (two bodies do not share a spot)
    site: { n: 3, hold: 1800, r: 150, see: 1500, near: 420 },   // a band sent at a holding outside the walls: how many; ticks they must stand at it with none of yours near to take it; how near counts; how near the watch has word of them; how near the warden must come to meet them on the road
    duel: { at: 640, yield: .25, stand: 230, take: .33, far: 900, meet: 160, ask: 600, wait: 1800 }   // a champion's challenge: the band halts this far from the gate; a fighter yields at this share of their health; where the champion waits (past the gate); what losing costs (this share of the food and wood); a warden further than this from the champion, once met, has walked away from it; how near to him the fight begins; ticks the challenge waits for a free moment to be asked; ticks he waits for you before the band comes on
  },
  //
  // ---- orders that end (16-hearth/6-army.js, 16-squads.js) ----
  // quietR, quietT: an order ends when no foe has been within quietR of the squad for quietT ticks; farR, farT: or when the
  // warden has been further than farR from it for farT ticks
  orders: {
    quietR: 250, quietT: 1200,   // an order ends when no foe has been within quietR pixels of the squad for quietT ticks (20 s)
    farR: 500, farT: 600,   // ...or the warden has been further than farR from it for farT ticks (10 s); nearer than farR it falls back to you, else to its posts
    leash: 600,   // past this many pixels beyond the land, a squad on FOLLOW asks once whether to come (or goes home)
    waitR: 150,   // a soldier out of bed waits in the town while the squad's anchor is further than this past the land
    guardR: 200,   // struck, you are defended by every soldier within this of you, whatever their order
    // a place on the war table is "watched", and no party is sent to it (you are to lead them), while it is awake and the
    // warden is within its edge + warden, or one of yours is within its edge + ours: at the place, not at a post in the
    // town a way off (was 260, which kept the war table from ever hunting a den near the town's edge)
    watch: { warden: 440, ours: 120 }
  },
  //
  // ---- the army: wounds, the medic, recruits and squads (16-hearth/6-army.js, 80-wounds.js, 81-muster.js) ----
  //
  army: {
    wound: {
      won: 6000,   // ticks abed for a soldier who comes home wounded from an errand of the war table that went well (100 s at 1x: WOUNDED 1:40 on the strip)
      lost: 14400,   // ...and from one that did not (4 min)
      spread: .15,   // each wound runs this much longer or shorter, at random, so a squad does not stand up all on one tick
      healer: .5,   // with a healer's hut in the town a wound lasts this much of that
      hp: .6,   // up again, they stand at this much of their health and mend the rest on their feet
      raid: 1,   // 1: while a raid is on nobody gets out of bed by themselves (the clock stands still), unless the wounded are called to arms
      call: { hp: .45 }   // called to arms: they stand at this much of their health
    },
    // whoever falls is dead: what a medic does is done before that. see: how far off they see someone hurt; at: the share of
    // their health under which they go to them; bind, every: the share of a life one binding gives back and the ticks before
    // the next, as a medic, from veteran, from champion; run: how much faster they go to someone out of reach
    medic: { see: 160, reach: 15, run: 1.55, at: .62, bind: [.18, .25, .34], every: [240, 170, 120] },
    // who leads a squad (96-leaders.js). see: how far about them a leader weighs what comes against what stands with them; out:
    // at so many times its strength they go out to it, or else hold the gate; stay: and once out, turn back below this share of
    // that; lost, worse: with this share of the squad gone and less than this much of its strength, back to the fire; worst: inside
    // the town, the same with nobody lost; help: another squad with less than this against it is run to; calm: ticks with nothing
    // near before a fight is over; bows: how far off a bowman who shoots at them is gone for; deep: how far further in they draw
    // out of arrows they cannot answer; round: how far down the road the round of a quiet day goes. gap: ticks a squad has nobody at its
    // head once its leader is gone; loss: the heart that costs each of them; errand: what a party with a leader is worth on the war table
    lead: { see: 360, out: 1.15, stay: .7, lost: .5, worse: .8, worst: .4, help: .9, calm: 300, bows: 210, deep: 60, round: 150, gap: 240, loss: 10, errand: 1.1 },
    squad: { room: 4 },   // a recruit with no squad chosen joins the first squad with anyone in it and fewer than this (or a third of the barracks' room, if more)
    follow: { far: 80, pace: 1.6 },   // a soldier on FOLLOW more than far pixels from their place in the march hurries at pace (times their speed) to catch up
    post: { r: 250, leash: 360 },   // a squad at its post goes after any foe within r of the post, outside the walls or in, and goes back after (out on the road it stays with them, and turns back from leash away)
    drill: { every: 70, spread: 50 },   // a recruit drilling at the yard strikes the straw man every so many ticks, give or take half of spread
    onCall: 1,   // call to arms (8.2): once a drill yard stands, the town keeps this many hands free for TRAIN while the army has room
    toYard: { pace: .55, most: 2400 }   // one trained from wherever they stood walks to the yard at pace (pixels a tick, as the town walks), and drills when there; one still on the way after most ticks is there
  },
  //
  // ---- what is said on the screen, and when (16-hearth/68-messages.js) ----
  //
  // ---- the nights (16-hearth/69-first-hour.js) ----
  night: {
    // the first dark with the fire lit: so many wolves come, up to this day of the town (byDay). They set out from so far
    // past the land (edge), and go up and down so far from the fire (stand: just past its light, where every screen shows
    // them; they never come into the light itself), or so far outside a gate that stands in their way (gate)
    first: { wolves: 2, edge: 110, stand: 188, gate: 44, byDay: 2 },
    rest: { k: 40, most: 40 },   // rest until dawn: the game runs this many ticks a frame (the night goes by in seconds), everything moving with the clock
    warm: { every: 10, hp: 1.5, away: .35, whole: .17 }   // with no foe near and no blow for a while you mend: this much every so many ticks by a lit fire at home (the warmth mark on your health), and away, below half health, this much, and above half whole (3.3: on to full, about 1 a second. 15-warden.js)
  },
  //
  // ---- told plainly: the night's changes to the store, a visitor's wares, the names of the roads (8.9, 8.12:
  // 16-hearth/87-morning.js, 57-visitors.js, 49-wayside.js) ----
  told: {
    // morning: from dusk (the light down to dusk, as the town's work stops) to dawn each change to the store is counted
    // by where it came from. At dawn, or at the first look after it (nothing open, not resting, nothing at the warden),
    // a MORNING card tells the night, one line a kind of goods, its parts adding up to the change: only when more than
    // the usual came (a deed, the town's new standing, a raid); the fire's wood, the folk's work, what they ate and what
    // you did yourself are the usual. wait: ticks the card waits after that first look (behind any banner or card)
    morning: { dusk: .3, wait: 60 },
    // visit: the mark over whoever has come up the road, while they are in the town: it bobs bob pixels, once every
    // period ticks
    visit: { bob: 2, period: 48 },
    // road: a place within near pixels of a road is told apart by it on THE ROAD ('the barrow by the old road')
    road: { near: 72 },
    // travel: the war table's TRAVEL HERE (to a lit waystone, or a place THE ROAD goes) is offered while the warden
    // stands where the road can be taken: on the town's ground, within stone pixels of a lit waystone, or within site
    // pixels of the edge of a place of theirs
    travel: { stone: 80, site: 40 }
  },
  //
  // ---- THE REALM's talk, led by what touches you (16-hearth/24-realm-ui.js hRealmLead. Brief 6.14) ----
  realmLead: {
    hit: 1   // a hearth whose gate broke within this many of the realm's days leads the talk (it is weaker while it mends)
  },
  msg: {
    early: 600,   // a town's first so many seconds of play: in them no more than `layers` layers of words stand at once
    layers: 2,   // the layers of words that may stand at once in those minutes (the banner, the fire's words, a toast, the news)
    stale: 600,   // a toast older than this many ticks (10 s) when its turn comes is dropped: the chronicle keeps it
    now: 300,   // (5.10) a toast of something as it happens (the council has learned a thing) goes ahead of the others, and is dropped if it cannot start within this many ticks (5 s): never told late. The feed has it at once
    toast: 300,   // how long a toast stands, in ticks of the game's clock (not in frames drawn)
    gap: 40,   // the pause between one banner and the next, in ticks
    bannerMin: 120,   // (4.8) a banner stands at least this long (2 s) before a card waiting behind it takes its place
    stay: 600,   // (4.8) a card that stays until it is closed (a siege won, what a stronghold opened) has its clock held here
    regGo: 25,   // (4.8) a region's name up fewer ticks than this (still fading in) when a banner of something done comes is let go
    deedFold: 120,   // a deed won within this many ticks of a banner is written under the banner instead of on a toast of its own
    deedMerge: 90,   // two deeds within this many ticks of each other share one toast
    sayStale: 1800,   // the fire's words wait at most this long (30 s) for their turn before they are dropped
    spellWait: 2700,   // the first spell's lesson waits for the first building to be laid out, or this long (45 s) at most
    dockNames: 10800,   // after the dock gains a button, it keeps every button's name this long (3 min) even where they are cramped
    hint: 2,   // a hint about a tool the warden has (salves, the emberkin, the bolt, a second field, the Houses) is given this often per town at most
    bannerStale: 600,   // (8.14) a banner waiting its turn longer than this many ticks (10 s of the game's clock) is let go when its turn comes: the moment has moved on, and the chronicle has it
    cardWait: 40   // (8.14) a raid's card comes up this many ticks after its end (it once waited behind a banner of the same words for 150)
  },
  //
  // ---- what E is for, when more than one thing is in reach (6.7: 15-warden.js hNearPick) ----
  //
  prompt: {
    goal: 24,   // a thing within this many pixels of where the task at hand points comes first: the goal's own action beats the road
    close: 20,   // a second thing in reach is named under the prompt (tap: it, or hold: it) when it counts no more than this many pixels further than the first
    banked: 120   // after your pack goes into the store, E at the hearth opens its card for this long (2 s), never the night's rest: a press meant to put the pack down does one thing. (8.12: E at the hearth never takes the road at all: THE ROAD is on the hearth's card, and the war table's TRAVEL HERE)
  },
  //
  // ---- the HUD telling the truth (6.10: 8-panels.js, 15-warden.js, 91-builders.js) ----
  //
  hud: {
    danger: { r: 170, near: 70, hurt: 180 },   // the day is held at 1x only by a foe within r that knows you are there: one coming at you, one within near, a band that has seen you, or a blow from a foe within hurt ticks. Calm beasts and game never
    trail: 160,   // a squad following you more than this many pixels back says FOLLOWING, so far BACK on its strip instead of WITH YOU
    salve: 240,   // H with no salve left says so over you, at most once in this many ticks
    night: 90,   // the line saying what the town does by night is read again every so many ticks
    noFood: 1200   // once the food has run out, the stores on the top bar keep NO FOOD's room this many ticks (20 s) after, so they do not jump to and fro as a trickle comes in and is eaten
  },
  //
  // ---- the chronicle and the news (6.11: 35-ledger.js hLog, 1-hearth.js hSay, 18-wartable.js hNews) ----
  //
  log: {
    merge: 12,   // a line said again on the same day while it is among the chronicle's newest so many lines is folded into it ("(×16)") and comes back to the top
    most: 120,   // the chronicle keeps this many lines; past it the oldest go
    gap: 600,   // a line said again on the same day within this many ticks (10 s) of the last time is folded into it wherever it stands: a warning said over and over is one line
    life: 330,   // how long a line stands in the news at the top left, in ticks (said again while it stands, it comes back to the top instead of standing twice)
    long: 900,   // the great hints (the tents to burn, a hall that could be answered now) stand this long there (15 s), the newest of them the last line to give way
    keep: 60,   // QUESTS, IMPORTANT keeps this many lines (deaths, gates, raids, strongholds), saved with the town
    saved: 60,   // and this many of the chronicle's newest lines are saved too: a town opened again tells what happened last
    news: 12   // the war table's WORD ON THE ROAD keeps this many lines (it kept 8: a busy day pushed a raid off it)
  },
  //
  // ---- gathering out in the country (16-hearth/15-warden.js, 10-country.js) ----
  //
  gather: {
    reach: 36,   // how near a log, a stone or a bush the warden must stand to take from it, in pixels
    mark: 60,   // within this of the warden a thing that can be gathered shows its glint and its key
    back: 1.5,   // days before fallen wood within home of the hearth lies there again: the near forest keeps giving
    home: 700,   // how far from the hearth counts as near home
    wreck: 420,   // one wrecked cart is laid along the start road within this of the hearth, for early iron
    drop: 44,   // the ring about the fire where the pack empties itself (shown while the pack holds anything)
    door: 30   // and about a store's door
  },
  //
  // ---- what the store takes in and gives out, and the words before it runs short (16-hearth/90-flow.js: brief 5.5, 5.6, 5.16, 5.17) ----
  //
  flow: {
    // a line in the feed when wood or food would run out within days at the day's rate (a day and a half: at the BEACON,
    // whose fire eats 18 a day, the first word comes with 20-odd wood left; never twice in again ticks: a quarter of a
    // day); eve: the clock at which the fire's night is reckoned (dusk); look: ticks between looks
    warn: { days: 1.5, again: 9000, eve: .62, look: 300 },
    full: 7200,   // 'the store is full' is said at most once in this many ticks (two minutes): it was said at every pass of the store
    haul: { most: 12, out: [300, 240], fell: [200, 200] },   // a yard's hand carries at most this much at a time (as it was: the walk is most of a trip, so a smaller load only carries less home), and is out at the trees for out[0] and up to out[1] more ticks (was 420 and 420): from a camp of two, a bundle every ten seconds or so, and fells a tree for fell[0] and up to fell[1] more (was 420 and 420)
    yard: { lumber: 1.5 },   // a yard's work against what its level says: woodcutters bring in half again (two hands at a camp: 120 wood a day, the fire at its third level takes 13)
    away: { t: 3000, min: 3 },   // 'while you were out': said when the warden comes home after this many ticks off the land, if at least min came in
    near: { r: 400, log: 2, stone: 1, every: 1200 },   // the near wood: at least log logs and stone stones with something left in them lie within r of the town's edge, looked at every so many ticks by day
    staples: { g: ['wood', 'food', 'stone'], n: 20 },   // the realm's market always has a lot of n of each of these for sale at the realm's price
    hunt: { r: 240, leash: 360, pace: 1.8, t: 720, grip: 90 },   // (r was 150, leash 320, pace 1.45: a stag bolts from the warden at 112 and runs 90, so the hound never saw it, nor caught it before the leash) a hound at heel runs down game within r of the warden, never further than leash from them, at pace times its walk, giving up after t ticks, and once at its heels it has it by the leg: grip ticks at half its pace
    hungry: .5,   // hungry hands work at this pace: every yard but the fields, so that hunger cannot feed on itself
    // what each of a land's own traits does in the hearth's country (90-flow.js: HTRAIT_HERE has the words, hTraitK the
    // sum of them). All of it small. (the two that change the clock, LONG NIGHTS and LONG DAYS: 03-world/8-traits-and-moods.js)
    trait: {
      crags: { stone: 1 },   // stone, more a load broken by your own hand
      lowland: { field: 1.1 },   // what the fields give (times)
      hollow: { deep: 1.25 },   // the ember, iron, ore and stone in a barrow or an old mine (times)
      rich: { ore: 1 },   // ore, more a load dug by your own hand
      drowned: { rain: 2 },   // how likely rain is, when the weather turns (times)
      frozen: { snow: 1 },   // 1: what falls, falls as snow, all over the land
      scorched: { rain: .3 },   // how likely rain is (times)
      skytorn: { fog: .3, see: 1.2 },   // how likely fog is, and how far the map opens about you (times)
      oldgrowth: { berry: 1.5, log: 1 },   // berries a pick (times); wood, more a load
      barren: { berry: .5 },   // berries a pick (times)
      feral: { pack: 1 },   // wolves, more in a pack, past the home vale
      quiet: { day: .5, walk: .75 },   // by day, how often what would hurt you turns up; by night, how far you walk before something has your scent (times)
      shields: { club: 0 },   // 0: an outlaw who would carry a club carries a shield instead, past the home vale
      elder: { meat: 1, big: 1.12 },   // meat, more from every beast; how big the wild ones are to look at (times)
      bounty: { berry: 1.5 },   // berries a pick (times)
      storms: { storm: 2 },   // how likely a storm is (times; none on the first day)
      starlit: { night: .85, stars: 90 },   // how dark the night is (times); the stars over a view, seen where there is still water for them
      twomoons: { night: .72 },   // how dark the night is (times)
      embersky: { red: .17 },   // how deep the red lies on the land at dusk and at dawn, at its deepest (0..1)
      mist: { mist: .4, t: 3600 }   // how thick the mist of a morning is (1: a fog), and how many ticks it stays from first light
    }
  },
  //
  // ---- walking into things (16-hearth/12-units.js) ----
  //
  move: {
    unstick: 18,   // ticks of no headway with a direction held before the warden is nudged free (about 0.3 s)
    nudge: 2.5   // how far the nudge moves them, in pixels, along the thing they are held by
  },
  //
  // ---- beasts you can read and beat (16-hearth/17-sites.js, 16-squads.js, 71-danger.js) ----
  //
  beasts: {
    bite: { wind: 14, rec: 16, wolf: 1.25 },   // a bite's wind-up and recovery, in ticks (14 is long enough to see and guard: it gets its mark on the ground); wolf: a grey wolf's bite, times a bite's harm
    chase: 480,   // a pack that is not at its own den gives up once you are this far from where it rose: backing off works
    guard: .3,   // of a bite taken on the guard (not parried), this much still gets through: jaws bruise through a guard, a blade is turned
    dart: {
      every: 32,   // ticks from one wolf being sent in to the next. One crouches at a time; it waits, crouched, until the one before has bitten
      crouch: 18,   // ticks a wolf crouches, still and facing you, before it darts: the tell
      run: 85,   // ticks a dart lasts once it is off, at most: in, one bite, and back to the ring
      hop: [2.2, 8],   // after its bite the wolf hops back this fast (pixels a tick) for this many ticks: punish it by meeting it, or by a parry
      ring: 50,   // how far round you the pack circles while it waits its turn
      den: .5   // standing in their own den, the next is sent this much sooner (they come quicker, still one at a time)
    },
    commit: 1,   // 1: a wolf on its dart is committed to its bite: a light blow does not stop it (a parry, or a heavy blow, does). Meeting one trades blows
    charge: { low: .3, after: 1500 },   // all of them at once only when bold, once you are under low of your health, or after this long (at their own den they come quicker instead: dart.den)
    limp: { at: .25, pace: .72 },   // a wild beast under at of its health limps at pace times its speed (a wolf then runs slower than you walk)
    growl: 210,   // how near you come to a calm pack before it growls a warning (it only wakes nearer, at its own wake distance)
    tag: 320   // how near a calm band shows its tag over it ('3 WOLVES: HARD for you'), before it has seen you
  },
  //
  // ---- a soldier's death (16-hearth/67-fallen.js) ----
  //
  // ---- the bell, rung for what is a real threat (16-hearth/94-threats.js; 43-defence.js rings it. Brief 5.19) ----
  //
  bell: {
    min: 3,   // beasts of the wild, roused and inside the walls at once, before the bell is rung for them (fewer: the watch deals with them)
    again: 3600,   // ticks (60 s) before anything the bell was rung for can start it again
    clear: 600,   // ticks with nothing left to ring for before the all clear
    every: 20,   // ticks between looks along the street
    calm: 240,   // ticks a calm beast may stand inside the walls before the watch walks it out
    out: 420,   // how far past the gate it is walked, in pixels
    turn: .25,   // the chance it turns on whoever walks it out instead, and is fought
    escort: 200,   // how near a squad at its post must be to go with it to the gate
    hand: 3600   // ticks (60 s) the alarm stands when a warden rings the bell by hand, unless it is rung again for the all clear
  },
  //
  // ---- taking cover when the bell rings (16-hearth/43-defence.js) ----
  //
  // the keep and every house take in per times their beds and more besides; a house up to near pixels on the raiders'
  // side of the fire still counts as away from them
  shelter: { per: 2, more: 1, near: 40 },
  //
  // ---- windows after dark (16-hearth/44-windows.js) ----
  //
  windows: {
    rgb: '255,176,92',        // the colour of the light a window throws
    halo: [1.9, 4, .26],      // the glow on the wall about a window: its reach for each pixel of the window's size, and besides; how strong it is
    pool: [1.5, 4, .16, 26],  // the light on the ground under a low window: half its width for each pixel of the window's, half its depth, how strong; how high above the ground the window may be
    ease: .012,               // how fast a home's windows come up and go down, each tick (about a second and a half from dark to lit)
    bed: [.70, .09],          // the hour a home's candles are put out, and how much later by the home: the hearth's own glow is left in the room
    rise: [.905, .05],        // the hour they are lit again before dawn, and how much later by the home
    low: .4                   // how bright a home is in between
  },
  //
  // ---- the people's hearts: who is hurt, how they are in themselves, and what comes of it (16-hearth/96-hearts.js) ----
  //
  hearts: {
    dice: 1,                  // every chance below is multiplied by this (0: nothing here comes by chance. The tests of other things set it so)
    // how they are in themselves: 0 to 100, never shown
    mor: {
      start: 60,              // someone new
      base: [42, 55, 70, 85], // where it settles, by how they live: glum, settled, content, happy (55-homes.js)
      pull: .4,               // how far toward that it moves each morning
      stale: [5, 4, 30],      // nothing new in the town for more than so many days: so much off for each day more, and at most this
      hungry: 15,             // off, while there is nothing to eat
      hit: 25, saw: 6, sawR: 80,   // struck by a warden; everyone who saw it, and within how many pixels that is
      death: 8,               // one of the town dead: everyone
      soldier: 3, soldiers: 15,   // a soldier dead in a raid: everyone, and at most for one raid
      hurt: 10, mates: 2,     // hurt: the one, and those of the same yard
      won: 6, sacked: 15, hid: 12, lost: 6, paid: 4,   // a raid beaten (up); the hearth sacked, let through from hiding, gone with what they came for, paid to go (down)
      built: 4, fest: 10,     // something finished; a festival
      after: 20               // when a rising is over
    },
    hurt: {
      every: 600,             // how often work is asked whether it has hurt someone, in ticks
      day: 21600,             // the ticks of work in a day (the chances below are for a whole day at it)
      work: { mine: .04, lumber: .035, mason: .03, stoneworks: .03, sawmill: .03, forge: .03, build: .025, farm: .012 },   // by the yard they work at
      other: .006,            // any other work
      rough: 1.6,             // times this for each of: the dusk, a storm (or a gale, or hail), an empty store
      days: 3,                // how long they are hurt, left alone
      herbs: .25,             // times this while the town has its herb beds
      pace: .55,              // how fast they walk, hurt
      yard: .5,               // how much of their work they do
      hut: 1500,              // ticks under the healer's roof to be well
      medic: 2400, medicR: 14, medicAt: [180, 260],   // ticks beside one of the army's medics, and how near that is; how far outside the walls a medic may stand and still be gone to (a squad's post is at a gate, and its leader's round goes lead.round further down the road), and how far once someone is on their way to them
      reel: 26,               // ticks someone stands reeling from a warden's blow
      again: 600,             // a second blow from a warden within this hurts them
      gap: 120,               // an enemy's blows on one of them count once in so many ticks
      die: .5                 // hurt in a fight and struck again (or hurt again at rough work): how likely they die of it
    },
    revolt: {
      folk: 5,                // none in a town of fewer
      low: 38, lowK: .02,     // the town's mean morale under this: so much chance a morning for each point under
      stale: [6, .04, .4],    // nothing new for more than so many days: so much chance a morning for each day more, and at most this
      most: .6,               // at most, all told
      days: 1.5,              // how long it lasts if nothing ends it
      rest: 3                 // days after one before another can come
    },
    leave: {
      folk: 5,                // nobody leaves a town of fewer
      p: .04, half: 4,        // a newcomer's chance each morning; halved for every so many days they have stayed
      mood: [2, 1, .6, .3],   // times this by how they live (glum to happy)
      pace: .5,               // how fast they walk away
      far: 260, seen: 520,    // this far past the land they are gone once among trees, or once no warden is within so many pixels
      fade: 40,               // ticks to go from sight
      lie: 420                // ticks one who has died lies where they fell
    },
    evil: {
      folk: 4,                // nobody turns in a town of fewer
      p: .0014, asks: 4,      // the chance for each of the town, and how many times a day it is asked (one at a time)
      deed: [9000, 23000],    // ticks between one deed and the next
      take: 480,              // ticks a deed takes
      w: { steal: 5, wreck: 2, torch: 2 },   // how often each is chosen
      steal: [.08, 3, 30],    // what is taken of one kind of goods: the share of it, at least, at most
      wreck: .25,             // how much of a building going up is undone
      crop: 3,                // how much of a field's crop is lost
      seen: { warden: 120, army: 80, folk: 64 }   // how near each must be to see it
    }
  },
  //
  // ---- the people's souls: the sense they have, and what makes each of them someone (16-hearth/96-souls.js) ----
  //
  souls: {
    on: 1,                    // 0: none of it (the tests of other things set it so)
    // an enemy near someone out of doors
    flee: {
      r: 60,                  // this near, and they run from it
      clear: 95,              // until it is this far behind them
      far: 120,               // and within this they will not walk toward it: bound for where it stands, they wait
      pace: .8,               // how fast they run (the hurt at their own share of it)
      look: 5                 // ticks between one look about them and the next
    },
    // how they are in themselves (96-hearts.js), seen in the street
    gait: { low: 35, high: 78 },   // below: they trudge, and stand about with folded arms; from: they step out
    // the one each likes best
    friend: {
      seek: .3,               // how often an idle stroll is to where that one stands
      talk: 1,                // what a talk with them gives, once a day
      lost: 6,                // what losing them costs, over what everyone feels
      grieve: 1,              // for so many days they go and stand where it happened
      stand: [240, 420]       // ticks they stand there, each time
    },
    talk: { cheerful: 1, grumbling: -1 },   // what a talk with one of that turn of mind gives, once a day
    // a turn of mind seen in an idle moment
    habit: { p: .4, t: [200, 420] },   // how often an idle stroll ends in it, and for how many ticks
    hardy: .5,                // the hardy are hurt at their work this much as often
    nimble: .5,               // an enemy's blow lands on the nimble this often
    sharp: 1.5,               // the sharp see harm done from this much further
    steady: .5                // the steady leave this much as readily
  },
  //
  // ---- a king (16-hearth/96-throne.js. Wish list of 2026-12-27, batch G) ----
  // A town every warden has left for long enough crowns the one who has been in it longest. From then on it rules itself.
  //
  king: {
    on: 1,                    // 0: no town ever crowns one (the tests of other things set it so)
    mins: 2,                  // minutes the town must be left, for each of its people (the soldiers counted)
    people: 5,                // a town of fewer has no king
    near: 160,                // a warden this near the edge of the land is at home (px)
    warn: .5,                 // at this share of the time the town says it wonders
    // how the king goes about his town
    walk: {
      pace: .34,              // his pace (px a tick)
      keep: 1.3,              // his guards', against his, to keep up with him
      run: 2.4,               // and everyone's when the street is cleared, or a guard has fallen far behind
      stand: [240, 520],      // ticks he stands at each place he walks to
      fire: .25,              // how often the next place is the fire and not a building
      most: 3600              // a place he has not reached in so many ticks is given up
    },
    // what he decides, one thing each morning
    rule: {
      from: .1, to: .5,       // the hours of the morning he decides in (the day's clock)
      sites: 1,               // nothing new while this many things are going up
      beds: 1,                // beds kept free for whoever comes next: a home is raised, or a tent put up, when fewer are
      // what a town should have one of, in this order (whatever cannot be built yet is passed over; the keep is the town's own hall, and the king's house once it stands; gate: a gate across each road, with the walls that come with the first)
      want: ['store', 'lumber', 'farm', 'mason', 'barracks', 'keep', 'gate', 'well', 'tower', 'healer', 'tavern', 'mine', 'market', 'mill', 'sawmill', 'stoneworks', 'forge', 'council', 'range', 'apothecary', 'shrine', 'stables', 'kennel'],
      per: { farm: 4, lumber: 8 },   // and a yard of these for every so many mouths
      army: .34,              // soldiers, as a share of all the town's people
      arms: ['blade', 'pike', 'bow'],   // what they are trained to, the first that can be
      outer: ['lumber', 'farm', 'mason', 'mine', 'mill', 'tower'],   // these are put some way out from the fire, all else as near it as there is room
      out: .55,               // how far out: a share of the way to the edge of the land
      fell: 30                // a tile of trees in the way of a new building counts as this many pixels further off
    }
  },
  //
  // ---- what a cleared den holds (16-hearth/95-dens.js, 17-sites.js hSiteLoot. Brief 5.11) ----
  //
  dens: {
    food: { wolf: [8, 3], boar: [10, 4], bear: [14, 5] },   // food: [at a den of level 0, more for each level]
    hide: { wolf: [2, 1], boar: [2, 1], bear: [3, 2] },   // hides, for a hide lining (explore.works.lining): the same way
    charm: .6,   // the chance of a bone charm among the bones
    trinket: .3,   // the chance of something a traveller carried in, and did not carry out
    trinkets: ['blueprint', 'grimoire', 'runeshard', 'silverleaf'],   // what it may be (finds with their own use in THE TOWN, FINDS)
    near: 20,   // the search reaches the whole clearing; anything else to do nearer than this to you comes first
    hint: 90,   // ticks between two 'hold' reminders, when E is only tapped at a thing that has to be held
    tap: 24   // let go within so many ticks of the press, it was a tap, and gets the reminder; a longer hold cut short gets none
  },
  //
  // ---- the emberkin's tree: what the fire's kin learn from the beasts of the country (16-hearth/19-emberkin.js) ----
  //
  kin: {
    step: [5, 10, 16],   // ember for the first, second and third step of a line: the same down every line
    crown: 24,   // ember for KIN OF THE WILD, at the crown of the tree
    pace: 1.2,   // WOLF'S PACE: how much faster an emberkin goes (times)
    chase: 1.5,   // THE CHASE: how much harder it strikes whoever has broken and runs (times); it also runs down game, as a hound at heel does
    leap: 10,   // and how many pixels further its blow reaches at one who runs, or at game it has by the heels: a knife is short, and what runs is out from under it by the time it lands
    lame: 180,   // HAMSTRING: ticks its mark cannot run for (a hound's own is 240)
    hide: .2,   // BOAR'S HIDE: the share of every blow that does not get through
    rush: [44, 170],   // THE RUSH: closing with its mark from between so many pixels it charges (the blow lands half again as hard and staggers, as any charge does)
    tramp: 2,   // TRAMPLE: how many one blow goes through
    reach: 6,   // and how many pixels further that blow reaches, so that it finds the one who stands beside its mark (a knife of flame alone is too short for it)
    bulk: 1.33,   // BEAR'S BULK: how much more life (times)
    big: 1.16,   // and how much bigger it is drawn (times)
    sleep: .5,   // WINTER SLEEP: put out, it wakes at the next dawn with this share of its life
    roar: { every: 900, r: 100, near: 56, mor: 20, own: 8 },   // ROAR: one roar among them every so many ticks, when one closes to within near of its mark; the heart those within r lose (mor), and yours gain (own)
    eye: 1.5,   // HAWK'S EYE: how much further it sees a foe and throws its light (times)
    wing: .2,   // ON THE WING: the share of blows that pass through it
    blind: 110,   // BLIND: ticks its mark cannot strike for (a hawk's own is 150)
    wild: { cap: 1, r: 120, mend: 3 },   // KIN OF THE WILD: how many more the fire keeps; a beast of yours within r of an emberkin mends mend a time, as in its pen (1 elsewhere)
    seen: 60,   // ticks between two looks at what the fire has seen of the beasts (the pens, the dens made quiet)
    hawk: 260   // pixels from a spring within which the warden has seen the hawk that circles over it
  },
  //
  // ---- what the forge's tree teaches of salves and fire pots (16-hearth/46-trees.js HTREE_PLAIN) ----
  //
  herbs: {
    salve: 1.33,   // HERB LORE: how much more a salve mends (times)
    wide: 1.33,    // PITCH AND RESIN: how much further from it a fire pot catches (times)
    long: 1.5,     // and how much longer what it catches goes on burning (times)
    hard: 1.5,     // SHARDS IN THE CLAY: how much harder a fire pot strikes (times)
    two: 2         // TWO TO A FIRING: how many fire pots are made at a time, and how many times as many are carried
  },
  //
  // ---- upgrades you can see (16-hearth/96-seen.js, 21-economy.js, 46-trees.js. Brief 5.9) ----
  //
  seen: {
    early: { lamps: { wood: 30, stone: 10 }, packs: { wood: 25, food: 15 } },   // learned at the fire before there is a moot hall, at these prices (no iron yet)
    fire: 2,   // the hearth's level the elders need to sit round it for that
    lamps: 2,   // LAMPLIGHTERS: lamps along the road past each end of the street, lit at dusk with the rest
    gap: 64   // and how far apart they stand
  },
  death: {
    squad: 12,   // morale lost by everyone in the dead soldier's squad
    town: 4,   // and by every other soldier
    card: 60,   // how long the death card waits before it can be closed, in ticks
    recent: 12   // a newcomer never takes the name of one of this many of the most recent dead
  },
  //
  // ---- (5.20) a gate mended (16-hearth/7-raids.js, 91-builders.js) ----
  //
  gate: {
    quiet: 600,   // a gate mends by itself (a piece of wood for every 20) once nothing has struck it for this many ticks
    mendNight: 1,   // 1: it mends at night too, while no foe is within foeR of it (0: by day only, as it was)
    foeR: 300,   // the foe that near a gate keeps it from mending in the dark
    handMend: .012,   // the warden holding E at a gate mends this share of the whole gate a second (hung again, a quarter, in about 20 s)
    handR: 44,   // how near the gate the warden must stand to mend it by hand
    build: [0, 30, 60, 90],   // seconds a gate of that level takes to raise with a full crew of folk at it (8.7: laid out, then built by hand)
    least: 20,   // a gate never goes up faster than this many seconds, however many hands are at it (8.7)
    hands: 2,   // folk who go to raise a gate laid out, by day and with no raid on (8.7)
    bump: 45,   // ticks the warden pushes into the palisade before a small mark says where the way through is (8.7)
    postern: { every: 200, w: 14, in: 40, apart: 100 }   // a small door in the north and south palisade every this many pixels from the middle, this wide: shut while a raid is on (8.7). And one wherever a road or a trail of the country meets the wall. in: none this near a corner; apart: nor this near another
  },
  //
  // ---- the jobs board: who works where is the player's to say (16-hearth/92-people.js: brief 5.3, 5.4, 5.13, 5.21) ----
  //
  hands: {
    to: 'need',   // where a newcomer goes in a new town, or one saved before the board: 'need' (to the first yard on the list with an open place, as it always was: a town that runs itself) or 'free' (they stand free until moved)
    feed: ['food', 'wood'],   // the trades that feed the town, food and the fire's wood: a red line on the board when nobody works one, and their last hands are never taken unasked (2.13)
    follow: { ease: .14, stop: 24 },   // the eye that follows one of the town: the share of the way it closes each tick of the game (as the view on the warden: 6.2, it was each frame), and how far the warden walks, in pixels, before it lets go
    pick: 4,   // a press this many pixels outside a building's edge still opens its card (5.13: a field is a thin row of crops)
    self: 14,   // but within this many pixels of the warden it is a blow: one stood on the drill yard's ground in front can still strike
    front: { barracks: 24 },   // the ground in front of a building that a press takes for it: the drill yard's straw men stand there (81-muster.js hYardSpot)
    lean: 1   // 1: while the pointer is on a building the view stops leaning after it, so the building holds still under it to be pressed (5.13)
  },
  //
  // ---- the goals, and the names they use (16-hearth/93-goals.js) ----
  //
  goals: {
    camp: { iron: 4 },   // the campfire's deed pays this much iron besides its stone: the first iron, with nothing to fight for (5.14)
    wreck: { near: 300, from: 200, y: [140, 236], iron: 4, far: 1600 },   // a wrecked cart is laid within near of the hearth (no nearer than from, between these heights) where a country has none there; iron: what SEARCH THE WRECK asks for; far: how far off a wreck is still pointed at for iron
    hands: .5,   // a goal says the warden's hands are better spent elsewhere once the town brings in all it still wants within this much of a day (5.15)
    keep: 16,   // how many goals' high marks are kept (what each has shown, so that it never goes back: 5.18)
    spent: 12,   // how many of the last prices paid are kept, to say where a goal's things went
    dusk: .48   // the first evenings, from this time of the clock (dusk falls at .54), a warden out of the town is told to be home by dark
  },
  //
  // ---- words, tips and numbers a player can read (6.3, 6.4, 6.6: 16-hearth/20-ui.js, 8-panels.js, 35-ledger.js) ----
  //
  readable: {
    tipGap: 3,   // a tip moved off the pointer stands this many pixels clear of its panel, or of the thing pointed at
    tipBig: .25,   // a press-box over this share of the screen is a backdrop (a panel's body, the world): a tip may lie over it
    tipOnIt: 50,   // what it costs a place for a tip to lie over the thing pointed at, or under the pointer: only where nothing else will do
    tipCol: 8,   // a button or row in another column than the thing pointed at counts this many times over, for a tip that would cover it
    tipNext: 8,   // the row under the thing pointed at, in its own column, counts this many times over: it is read next (those above are read)
    tipIn: .3,   // what lying wholly inside its own panel costs a tip (a card's tip had rather stand over the world, clear of the card's words)
    tipMinW: 212,   // in a panel a tip's lines wrap to the width of the thing pointed at, or this many pixels if that is narrower (the 200 its lines are written to, and its margins: a line is never broken twice)
    tipWhyW: 200,   // the widest a line of the reason is set in the tip over something that can't be done now
    rawDp: 3,   // a number written with this many places after the point is a raw one, and is rounded before it is shown (hNumTidy)
    popMin: 1,   // a gain smaller than this makes no pop over the world (the store still takes it; the top bar shows it when it adds up)
    newsMost: 6,   // the most lines one line of news may take in the column; a longer one waits in the chronicle (never cut)
    newsWide: 280,   // a line of news that will not fit the column whole is tried this wide before it is left to the chronicle
    arrowW: 150,   // the arrow at the screen's edge toward the goal: its words (the goal's whole name, and how far) wrap at this width
    shrink: .74,   // a line that would not fit is drawn smaller, down to this share of its size, before it is wrapped (and it is never cut)
    mapName: 1,   // on the war table's map a land's one-word name is drawn smaller only down to this share of its size, and under it is broken at its join, Bracken- over mere (1: broken as soon as it does not fit. Outlined letters drawn even a hair smaller run together: at .95 Rookdown read 'Rcokdcwn')
    shrinkCard: .72,   // on an upgrade's card (the trees', the emberkin's) a line is drawn down to this share of its size before it is broken in two or cut: a hair under shrink, for such a card has no room for one more line
    barMin: 30,   // a goal's bar is never shorter than this beside its counter: a counter that would leave it less stands on a line of its own
    alsoMost: 2   // the goal card's "also:" line (what comes after the task at hand) shows only when it fits whole in this many lines
  },
  //
  // ---- plans: a town builds only what it has learned how to build (phase U: 16-hearth/98-craft.js) ----
  //
  craft: {
    // how much of a deed teaches the plan that comes of it
    deed: {
      stone: 12,   // stone broken with your own hands: the stonecutters' yard
      ore: 9,   // ore dug with your own hands: the prospect pit
      iron: 8,   // iron in the store and on your back at once: the bloomery (the wreck on the road and the campfire's deed give 8 between them)
      foe: 3,   // foes felled by your own hand: the drill yard, where no bandit palisade stands to be scouted
      scout: 1,   // the bandit palisade scouted: the drill yard, and the palisade and gate
      raid: 1,   // a raid seen off: the watch platform (and the palisade and gate)
      den: 1,   // a den of beasts made quiet: the kennel
      rekindle: 1,   // the old border brazier rekindled: border braziers of your own
      fire3: 1,   // or a great fire, where no old brazier stands
      folk: 5,   // people in the town, soldiers counted: the longhouse
      fields: 2,   // fields standing: the well
      salve: 2,   // salves boiled at the hearth: the healer's hut
      builds: 6,   // buildings standing (lanterns, fires and trimmings not counted): the carpenter's hut
      hamlet: 1,   // the town a hamlet: paving, fences, benches and flowers
      spells: 3,   // spells known: the alchemist's tower
      runes: 1   // a rune learned: the runestone
    },
    days: [1, 1, 1, 1.5, 2, 2, 2, 2, 2],   // days for the town to work a plan out by the fire with no blueprint, by the fire level its building asks
    show: 3,   // how many plans not yet known BUILD names at once (the goal's, and the one being worked out, always)
    showNarrow: 2,   // the same on a phone held upright, where BUILD is one column: day 1 stays one page
    ahead: 1,   // a plan is named only when its building asks a fire at most this many levels above the town's
    first: 1,   // the first ruin, barrow or old mine made quiet always holds this many lost blueprints (after it, explore.ruin.blueprint's chance)
    hold: 1   // a stronghold taken: this many lost blueprints out of its vault
  },
  // ---- the settings (7.4; 10-interface/8-settings.js) ----
  settings: {
    master: .45,   // how loud the game is at VOLUME 100% (it was .45, written into audioInit)
    volStep: .05,   // the step of the VOLUME slider
    vol: .75,   // (9.2) how loud a game is that has never been told: three quarters of the way up the bar, not at its loudest
    // TEXT AND UI SIZE: the picture is drawn as for a window this many times the real one, and shown at the real size
    // (so SMALL fits more on the screen, LARGE makes every word and button bigger). A phone already draws for a bigger
    // window than it has: there the setting scales what it aims for
    ui: { small: 1.2, normal: 1, large: .85 },
    least: [330, 300]   // LARGE stops here: the least the menus are drawn across and down, in their own pixels (a phone held upright has 360 across at NORMAL)
  },
  // ---- the home page: the wood seen from above (16-hearth/64-title.js) ----
  title: {
    across: 250,   // how many of the wood's own pixels go across the shorter side of the screen, near enough (fewer: bigger trees, coarser)
    apart: 21,   // how far apart its trees stand, in its own pixels (the biggest crowns are 46 across, so they close over the ground: hardly any of it shows but in the clearings)
    glide: 6,   // how fast the view drifts over it, in its own pixels a second (SCREEN MOTION: CALM keeps it still)
    paint: 7,   // its pictures are painted at the start, this many ms of each frame, so that nothing stalls
    wind: {
      speed: 70,   // how fast a gust runs over the wood, in its own pixels a second
      long: 230,   // how long a gust is, from its front to the end of its tail
      wide: 120,   // how far apart the bends in its front are
      still: .42,   // how much of the time no gust comes
      pale: .8   // how plainly the leaves show their pale side where a gust passes (0: not at all)
    },
    day: 320,   // seconds for the light to go from morning to evening and round to morning again (it is never night)
    leaves: 16,   // loose leaves on the wind at once (0: none)
    birds: 24,   // every so many seconds a few birds may cross (0: never)
    clouds: 2   // shades of clouds going over it (each is in view about half the time)
  },
  // ---- two wardens in one town (7.6; 10-interface/8-settings.js togetherOn) ----
  together: {
    // hearth: whether the hearth game shows PLAY TOGETHER (the title's board and the pause menu's row). It was put away
    // while a guest was only sent the town's books; a town is now truly shared (16-hearth/98-together.js: one store, one
    // day, each other's wardens, the same foes), so it is offered. ?together=0 on the page's address puts it away again
    hearth: true,
    // (9.10; 12-playing-together/2-game-codes.js sigDark) PLAY TOGETHER, after this many ms with no message board answering,
    // says co-op can't connect from this network, and stops dialing the boards
    giveUp: 10000,
    retry: 300000,  // ...which are then tried again only on TRY AGAIN, or once in this many ms (five minutes)
    // JOIN A FRIEND: a host says so every 2 seconds. No word of one for this many ms on any board that answers, and nobody
    // is there (it was 16 seconds, whatever answered); a board that has not answered in `slow` ms is not waited for
    quiet: 5000,
    slow: 9000,
    // a town its members each keep (16-hearth/99-members.js). Played, it is opened under its code by itself: boards that
    // never answer are tried again after `reopen` ms, then twice as long each time, up to `retry`. Two copies of the town
    // open at once: the one less far on by more than `ahead` of a day gives way (12 seconds: nearer than that they count
    // as equally far on). A way into the other copy that came to nothing: no giving way again for `stay` ms (ten minutes)
    reopen: 20000,
    ahead: .02,
    stay: 600000
  },
  // ---- under a finger (7.2; 10-interface/1-menus-and-hud.js hit, 14-main/3-touch.js) ----
  touch: {
    min: 44,   // the least a thing a finger must hit measures each way, in CSS pixels of the phone's screen
    most: 6,   // WHICH? offers no more than this many things at once (the nearest the finger)
    doubt: 5,   // a finger on a button that spends, or that cannot be taken back, with another button this near it (CSS pixels), is asked WHICH? before anything is done
    why: 2400,   // a finger on a greyed button: its reason stands by it this long after the finger has gone (ms)
    thumbDead: 14,   // the ORDERS button: a thumb slid less than this far (in the menus' pixels) has chosen no order yet
    thumbTap: 20,   // ...and let go within this many ticks with no order chosen, it was a tap: the orders open to be touched
    bannerLow: .4   // (7.3) on a phone the big words stand under the cards, but no lower than this part of the way down the screen
  },
  // ---- a frame in time (7.7; 16-hearth/98-strips.js, 01-core/1-core.js drawText) ----
  perf: {
    // strip: the country's standing things kept as pictures, a band of ground at a time. h: how deep a band is, in world
    // pixels (it must divide 256: a band lies in one row of the country's squares). pad: how far past the view each side a
    // strip is painted, so that a walk does not paint it again at every step. make: how many strips may be painted in one
    // frame. least: a band with fewer things than this is drawn one by one (a strip would cost more than it saves).
    // keep: frames a strip not drawn is kept. on: false draws everything one by one, as before.
    // unit: how far each side of where it stands a figure is taken to reach (and twice its own radius more); big: a figure
    // of a greater radius than this has its whole band drawn one by one. most: a stretch to be drawn one by one that is
    // wider than this share of the view has the whole band drawn so
    // sway: how many strips the wind has moved on from may be painted again in one frame (a phone: one), the longest
    // waiting first; step: ticks between one lean of a band's trees and its next (16-hearth/67-sway.js)
    strip: { on: true, h: 32, pad: 192, make: 3, least: 4, keep: 600, unit: 48, big: 12, most: .7, sway: 2, step: 12 },
    // p95: the most a frame's drawing may take, in milliseconds, for 19 frames in 20 at 1280x720 (the suite measures it)
    p95: 20,
    lights: 72,   // the most lights cut out of the night in one frame: past it, those furthest from the middle of the view wait
    // (9.1) art: the country's own pictures (a tree, a rock, a bush: a thousand looks of each kind). most: how many are kept
    // before the ones longest unseen are let go; keep: how many are left then (a phone keeps half of each).
    // ground: the squares of painted ground. keep: how many are kept (phone: on a phone). rows: the most rows of the ring
    // just out of sight painted in one frame, slice at a time, and no more once ms milliseconds of the frame have gone to it.
    // kept: everyone's picture, kept between frames. fast, slow: how many ticks one is held while they move, and while they
    // stand; stride: the pictures in a walk; most: how many pictures are held before the ones longest unused are let go,
    // and keep: how many are left then (a phone holds half of each)
    art: { most: 6000, keep: 4500 },
    ground: { keep: 120, phone: 72, rows: 72, slice: 12, ms: 2.5 },
    kept: { fast: 4, slow: 16, stride: 12, most: 1800, keep: 1300 },
    fx: 160   // the most sparks, puffs and flashes alive at once (it was 160, written into hFx)
  },
  // ---- more of the wild (16-hearth/68-wildlife.js) ----
  wildlife: {
    // a kill's meat lies on it for keep ticks; E held for hold ticks takes it, from within reach; a kill with no warden
    // within far of it goes straight to the store, as it always did
    meat: { keep: 7200, hold: 24, reach: 22, far: 320 },
    // the fox at the hen-yard: looked for every so many ticks while a warden is at home, with this chance (night: so many
    // times as likely after dark: on about four nights in five that a warden is at home), and it comes to a field that nobody is at; not again
    // for rest days; from when it is at it, it runs if anyone comes within scare; its pace coming, and at a run; how many
    // times it goes through the crop; a hen is missed for back ticks; the crop lies flat for marks ticks; food lost to it
    fox: { every: 300, chance: .015, night: 2.5, rest: 1, scare: 46, pace: [.85, 1.3], passes: 3, back: 36000, marks: 30000, food: 2 }
  },
  // ---- the trees' lives (16-hearth/68-treelife.js) ----
  treelife: {
    // how long each stage lasts, in days: the trunk lying (the woodcutters cut it up sooner), the stump, the sprout, the
    // sapling, the young tree; then it is the tree it was
    days: { down: .5, stump: .6, sprout: .6, sapling: .9, young: 1.1 },
    // a tree comes down of itself: tried every so many ticks, with this chance in still air (about one in three minutes),
    // wind times as often again in the hardest blow; within r across and down of a warden, never nearer than near; and
    // the fall takes ticks
    fall: { every: 300, chance: .028, wind: 5, r: [300, 170], near: 26, ticks: 50 },
    most: 240,   // tiles with a life kept at most
    // a leaf or a seed is let fall in view every so many ticks (oftener in a wind), at most air of them at once; this
    // share of them are seeds; the chance a seed on open grass takes; trees from seed at most
    seed: { every: 22, air: 60, share: .25, take: .06, most: 60 },
    chop: { loads: 8 }   // loads of wood in a felled trunk: the woodcutters cut that many out of it before they fell another
  },
  // ---- the edge on the warden's blade, and the weight of all they have on them (16-hearth/96-arms.js) ----
  arms: {
    edge: {
      blows: [0, 240, 320, 420],   // landed blows until a sharp blade is blunt: a club (none to lose), copper, iron, steel
      wall: 2,      // a blow on a gate or a wall takes as much off it as this many
      blunt: .6,    // blunt, it does this much of the harm it did sharp; half-way there, still nine tenths (little is lost at first, more and more toward the end)
      hold: 90      // ticks E is held at a forge's door to whet it
    },
    load: {         // what things weigh. A piece of each good of the pack:
      res: { wood: 1, stone: 1.4, food: .6, iron: 1.6, ember: .5, ore: 1.6, planks: 1, blocks: 1.6, steel: 1.8, crystal: .8, relics: 2 },
      w: [3, 4, 5, 6], a: [0, 5, 12, 18], sh: 5, t: [1, 2, 2, 2],   // the weapon and the armour, by which of them it is; a shield; the tools
      salve: .3, pot: 1, lad: 3,   // each salve, fire pot and ladder
      free: 8,      // so much is not felt at all (a club, flint tools, a few salves)
      slow: .004,   // and each one past that takes this much off the warden's pace (a pack of 30 wood: some 10 in a hundred)...
      least: .55    // ...which is never less than this much of what it is with empty hands
    }
  },
  // ---- the old chests, and the rare blades in them (16-hearth/95-loot.js) ----
  loot: {
    hold: 60,     // ticks E is held to open one
    at: { den: [14, 8], barrow: [-16, 10], ruin: [14, 8], hold: [0, 16] },   // where a chest stands, in world pixels from the heart of its place (a stronghold's: from before its fire)
    blade: { den: .2, barrow: .4, ruin: .3, hold: 1 },   // the chance that a chest holds the next rare blade, by its place, until all four are found (the first chest of all always does; but where it is 0, never)
    metal: { iron: [5, 4], ember: [1, 1], steel: [0, 1] },   // else it holds these: [in a place of level 1, more for each level past it]
    // the four, each by what it has other than the forge's sword (HKIT.sword in 12-units.js: reach 15, arc .95, wind 11, rec 15, dmg 10, kb 1.6). k: how much harder a blow than the forge's own in the same metal
    blades: {
      skyglass: { k: 1.05, wind: 9, rec: 13, dmg: 9 },   // SKYGLASS SABRE: quick. Blow after blow it does 15% more harm than the forge's sword in the same metal
      bonecleaver: { k: 1.2, arc: 1.3, wind: 12, kb: 1.8, cleave: 1 },   // BONE CLEAVER: a wide sweep that takes in three at once with every blow (the sword: two, and three with its third). 15% more to each
      cinder: { k: 1.15, reach: 21, arc: 1.05, wind: 14, rec: 17, dmg: 13, kb: 2.4, snd: 'heavy' },   // CINDER GREATSWORD: long, and a little slower. 25% more
      kindled: { k: 1.2, reach: 16, arc: 1, wind: 10, rec: 14, kb: 1.8 }   // KINDLED BLADE: the best of them. 31% more
    }
  },
  // ---- the beasts of the kennel (16-hearth/19-beasts.js) ----
  kennel: {
    bring: { hound: 12, boar: 18, bear: 30 },   // food from the store for one at the kennel (a bear wants a beast yard)
    hawk: 5,      // food from your pack for a wild hawk called down at a spring (it wants a beast yard too)
    again: 5      // days until another hawk circles over that spring
  },
  // ---- the villages outside the outlaws' camps and the other wardens' halls (16-hearth/96-hamlets.js) ----
  hamlet: {
    first: { camp: 1.6, hold: 1 },   // the day each one's first step is begun (some a little later), by what it stands beside
    every: { camp: 1, hold: .9 },    // and how many days there are from one step to the next (a camp's has twelve, a hall's fifteen)
    from: .03, to: .55,   // of its day, when a step is begun and when it stands: a morning and an afternoon of work
    near: 1500,     // a warden within this of a stronghold: its village is laid out, and stands...
    alive: 700,     // ...and within this of its fire, its people are about
    reach: 420,     // how far from the stronghold's walls it may spread...
    wall: 44,       // ...kept this far from them, for whoever comes with ladders...
    back: 104,      // ...and this far behind them, where the towers would hide it
    way: 110, front: 240,   // the way up to the gate is left open: this wide to each side of it, and this far out
    sleep: [0, 1, 2, 3], most: 8,   // how many live in a tent, a cottage, a townhouse; and in one village at most
    parts: 14,      // a day's work falls into so many parts, and each person is at something else in the next
    pace: .5, run: .95,   // how fast they walk about their work, and run in
    scare: 100, sneak: 45,   // somebody of yours this near one of them, and no peace between you: they run in. A scout of yours, this near
    hide: 600,      // and how many ticks it must be quiet again before they come out
    wave: 60,       // at peace, or under your banner: this near them, they wave
    hoard: .08,     // how much more there is in the stronghold's stores for each step of its village that is done...
    gate: .025,     // ...and how much more its outer gate stands
    // the men of its yard between fights: how far from their fire they sit or stand, how many ticks each stays in one place,
    // and how many of them sit
    yard: { r: [15, 36], stay: [700, 2400], sit: .6 }
  },
  // ---- a foot caught on a rock (16-hearth/67-sway.js) ----
  trip: {
    ticks: 30,      // how long a stumble lasts (half a second), slowed all the while
    again: 100,     // ticks before the next one can happen
    aim: .55,       // how straight on to the rock they must be going (1: dead on; 0: any way that is not away from it)
    dmg: [4, 16],   // what it costs: carrying nothing, and laden with all they can wear and carry (never the last of them)
    full: 64,       // ...the weight past what is not felt (arms.load) from which they are as laden as that
    lurch: 1.2,     // pixels a tick they are thrown forward, for the first of it
    breath: 6,      // breath it knocks out of them
    tilt: .42       // how far over they pitch, in radians
  },
  // ---- water: wading and swimming (16-hearth/66-lands.js; how deep it is: 10-country.js hDepthAt) ----
  water: {
    deep: 7,      // world pixels in from the water's edge: from here on it is swum. Nearer the edge it is waded, lower with every step in
    out: .8,      // a swimmer is on their feet again where it is this much of that deep (so that nobody is in and out of it along the line)
    wet: .15,     // ...and someone walking in is heard to once they are this far in, of the way to swimming
    waist: .6,    // how far down those who cannot swim are seen to stand in it, of the way to swimming (the deep holds them back)
    slow: 2.1,    // how many times slower swimming is than walking on open ground (wading: in between, by the depth)
    swim: .07,    // breath a tick of swimming costs (a tick of running costs .34: 15-warden.js)
    tread: .1,    // ...and a tick of treading water (SPACE held), which keeps a swimmer afloat where they are
    tired: .6,    // with no breath left a swimmer goes at this much of their speed, and cannot tread water
    sink: 170     // ticks a swimmer who neither swims nor treads water takes to go under
  },
  // ---- the weather: how heavy it is, what it hides, what it does (16-hearth/65-weather.js) ----
  weather: {
    sev: [[.4, .25, .45], [.4, .45, .75], [.2, .75, 1]],   // how heavy a spell of weather may get, by chance: [the chance, from, to] for a light one, a middling one, a heavy one
    stormLeast: .65,     // ...and a thunderstorm is never lighter than this
    pace: {              // how much slower everyone goes in it (so many times 1 + this, at its heaviest)
      storm: .22,        // a thunderstorm, by how heavy it is
      rain: .08,         // rain, only in the heaviest of it (from .6 up)
      snow: .22,         // snow where the land is cold, only when it is driven (from .6 up)
      sleet: .14, hail: .1,
      gale: [.25, .1]    // a gale: so much slower straight into the wind, so much quicker with it at your back
    },
    tree: 1.45,          // a warden pushing past a tree goes this many times slower than on open ground (if the ground there is not slower still)
    bolt: {
      every: [300, 900], // ticks from one bolt near a warden to the next, in the heaviest storm (in a lighter one, up to a third longer)
      aim: .015,         // the share of them that are meant for where a warden stands (seen coming all the same)
      off: [70, 260],    // world pixels: how far off the others land...
      tall: 44,          // ...on the nearest tree within this of that point, if there is one
      roof: .35,         // ...or, where that point is in the town, this often on the nearest roof (never while one burns)
      dmg: 300,          // what it does to whoever it lands on...
      dead: 6,           // ...which is anyone within this many pixels of its middle
      r: 46,             // further off it does less, down to nothing at this distance (by the square of the way there)
      burn: 240,         // ticks whoever stood within six tenths of that is alight afterwards
      tree: [600, 960],  // ticks a tree it lands on burns (by six tenths of that it stands withered)
      ground: [200, 360] // ticks the grass it lands on burns
    },
    hail: {
      hit: .005,                           // the chance, each tick, that a stone finds someone who stands in the open, in the heaviest hail
      dmg: [[.45, 1], [.7, 2], [.9, 3]],   // what a stone does: [from how heavy a fall, how much] (a lighter fall only rattles)
      size: [[0, 1], [.5, 2], [.8, 3]]     // how big the biggest stones are, and are seen to be: [from how heavy a fall, the size]
    },
    // what hides the land: fog thicker than `from` closes in about you. At its thickest `hide` of everything further off
    // than `near` world pixels is hidden; just past `from`, a little of what is further off than `far`
    fog: { from: .55, hide: .93, far: 260, near: 52 },
    // the banks of mist a fog is made of: low clouds, going by on the wind (16-hearth/65-weather.js hMistAt)
    mist: {
      cell: [200, 125],   // world pixels: up to two banks rise from each stretch of the country this wide and this high
      size: [[90, 140], [160, 240], [280, 420]],   // how wide a small one is, a middling one and a great one: the least and the most (each is about half as high)
      life: 60,           // seconds from a bank's first wisp to its last
      speed: [3, 9],      // world pixels a second it goes with the wind: in still air, and in a brisk one
      many: [.3, 1.15],   // how many of those that could rise do: in the thinnest fog, and in the thickest (over 1: every one; from 1.25 on, every one at its full strength)
      thick: [.3, .9],    // how much a bank hides, likewise
      grey: .16           // the even grey over everything, under the banks
    },
    snow: { from: .7, hide: .8, far: 300, near: 110 },   // driven snow, likewise
    rain: { from: .6, hide: .45, far: 380, near: 190 },  // ...and a heavy shower
    dusk: [.48, .65],    // the hours of the day (0 to 1) over which the light goes...
    dawn: [.93, 1.09],   // ...and over which it comes again (past 1: into the next day). In between it is night
    low: [58, 30, 36],   // the colour of the dark while the sun is low: it turns to the night's own blue as it deepens
    // a tornado (16-hearth/65-whirlwind.js). Each has a power, 1 to 5; where a pair is given it is [at power 0, more for each power]
    tor: {
      storms: .6,                    // the share of the thunderstorms that raise one, from the town's third day on
      heavy: .92, at: .85,           // such a storm grows at least this heavy; and it comes once the storm is this heavy
      off: 120,                      // how far past the town's land it comes up, at the least
      p: [40, 28, 18, 10, 4],        // how often each power comes, 1 to 5 (of a hundred)
      cap: [[0, 3], [6, 4], [12, 5]],   // ...and none stronger than this: [from which day of the town, the most]
      grow: 600, still: 480, fade: 600,   // ticks: it grows, stands that long before it sets off, and at the last dies away
      life: [18000, 72000],          // ticks it lasts: five minutes to twenty, the longer the stronger
      spd: [.42, .06],               // pixels a tick it travels
      h: [150, 45], w: [6, 7],       // how tall the pillar stands, and how wide at its foot, in world pixels
      reach: [60, 36],               // how far off it takes hold of someone
      pull: [.5, .4],                // pixels a tick it draws them in at its very middle (a warden walks 1.45)
      core: [5, 5],                  // how far from its middle it tears at whoever it holds...
      dmg: [.25, .45],               // ...and what that does, a tick
      gale: .5,                      // how hard the wind blows on once the storm that raised it is over
      near: 300,                     // the bell is rung while one is within this of the town's walls
      tear: 3, raze: 4,              // the least power that takes a level off a building; and that takes its last
      tearT: 240, again: 1800,       // ticks before it tears another building; and before the same one again
      folk: 30, least: 3,            // ticks one of the folk stands in its core before they are taken; and it takes nobody while so few are left
      run: 1.15, shy: 30,            // how fast the folk run from one (they walk at about half that); and how far beyond its reach they keep
      deb: [14, 26], debDmg: 2       // pieces flung off a torn building, a small one and a great one; and what a piece does where it lands
    },
    // wet ground (16-hearth/65-wet-ground.js)
    mud: {
      cell: 96, share: .34,          // a patch lies in this share of the squares of a grid this wide (where the land allows one)
      r: [14, 32],                   // how big a patch is, in world pixels
      wet: 10800,                    // ticks of the heaviest rain that turn dry earth to mud with puddles in it
      dry: 30000,                    // ticks without rain that dry it again (a little quicker by day, and in a wind)
      crack: [1, 2],                 // days without rain: from the first it begins to crack, by the second it is cracked through
      from: .12, puddle: .7,         // how wet (0 to 1) before it slows anyone; and before puddles stand in it
      slow: [1.3, 1.45]              // how many times slower it is at its wettest, for the light of foot and for the rest
    }
  },
  // ---- the small life that minds you, and the small sounds (16-hearth/97-small.js) ----
  // Seen and heard, and nothing else: it gives nothing, takes nothing, and is left out by EFFECTS: PLAIN and FPS MODE.
  tiny: {
    birds: 7,           // the most small birds about at once, in sight, in any land (crows before a raid are not counted)
    flock: [1, 3],      // how many come down together
    every: 210,         // ticks between a few coming down and the next few, while there is room for more
    room: 90,           // world pixels: they come down only where nobody stands nearer than this
    scare: 46,          // ...and go up when somebody walks this near (someone running, half as far again)
    stay: [700, 1600],  // ticks one stays down, if nobody puts it up
    again: .55,         // the share of those put up that come down again a little further on
    crows: [4, 6],      // how many go up on the side a raid is coming from, as its horn sounds
    flies: 3,           // the most butterflies in sight at once, in any land
    rings: 4,           // the most rings on still water in sight at once...
    rain: 12,           // ...and while it rains
    fish: {             // the fish, in water deep enough for them: shadows under it, and now and then one leaps
      most: 6,          // the most in sight at once
      every: 45,        // ticks between one coming into sight and the next, while there is room for more
      leap: .0002,      // the chance, each tick, that one leaps, in water of middling depth...
      deep: [12, 2.6],  // ...where it is this deep or deeper (pixels in from the edge), so many times as often...
      shy: [6, .25],    // ...and where it is shallower than this, so many times
      near: 280,        // world pixels: how far off a splash is heard
      // by size: how long its shadow is, the least depth it keeps to, how fast it swims, how high and how far it leaps, and what it costs a swimmer it comes down on
      kinds: [{ len: 4, deep: 3.5, sp: .32, up: 7, far: 12, dmg: 2 }, { len: 6, deep: 8, sp: .27, up: 10, far: 16, dmg: 4 }, { len: 9, deep: 13, sp: .22, up: 13, far: 21, dmg: 6 }]
    },
    shine: {            // silver on the water, on some days (there is no moon in it)
      days: .45,        // the share of the days that have it, and the nights after them, under a clear enough sky
      least: .55,       // how strong the faintest of them is (the strongest: 1)
      light: .6,        // ...and how much of that there is by daylight (the whole of it once it is dark)
      patches: 9,       // the most patches of it in sight at once, at its strongest
      r: [14, 70],      // world pixels: how far a patch reaches from its middle (no further than the water there has room for)
      life: [500, 1100],   // ticks a patch lasts
      deep: 5,          // how deep the water at its middle has to be
      rate: .0007,      // glints a tick, for each square pixel of a patch's reach
      all: .5,          // ...and the chance, each tick, of one somewhere else on the water in sight
      glints: 220       // the most glints alive at once
    },
    ripples: [5, 46],   // the strokes the wind draws on the water in sight: in a light air, and in a gale
    hens: 22,           // world pixels: how near someone running has to come before a hen runs
    cock: 520           // world pixels: how far from the hens a cock is heard at dawn
  },
  // ---- worn words: what the old things of the country still say (16-hearth/97-worn.js) ----
  // Never told: no banner, no toast, no line of news, nothing kept. A warden who stands by an old thing with nothing
  // else going on sees a few faint words come up over it, and go again.
  worn: {
    dwell: 72,    // ticks the warden stands nearly still by an old thing before its words come up (1.2 s)
    still: 2,     // world pixels moved in six ticks that still count as standing still
    stay: 420,    // ticks the words stand (7 s) before they go by themselves; they come again only after the warden has walked away
    fade: 36,     // ticks the words take to come up, and to go
    gap: 180,     // ticks between one thing's words and the next thing's (3 s): never two in a breath
    say: 270,     // ticks the words of somebody you have spoken to stand over their head (4.5 s), with QUEST POPUPS off
    hear: 90,     // world pixels from them past which their words go sooner
    reach: 26,    // world pixels from an old thing within which its words can come up (a bigger thing reaches a little further)
    wrap: 200,    // the widest a line of them is set, in pixels of the font
    zoom: 1.5,    // the view's zoom below which they are set larger over the ground, so that they can still be read from that far up
    mile: 640,    // world pixels of the old road between one milestone and the next, counted out from the hearth both ways
    verge: 6,     // world pixels a milestone stands off the road's edge
    scratch: 3,   // one milestone in so many has something scratched under its number
    talk: 3,      // one talk in so many with someone at rest (by the fire at night, at supper, with no trade yet) is something they remember of the old road
    why: 170,     // ticks the words of a press that came to nothing stand over the thing it was for (2.8 s)
    whyFade: 10,  // ticks those words take to come up, and to go: an answer to a press comes at once
    whyAway: 60,  // world pixels from the thing past which they go before their time
    whyLen: 26    // letters a reason has at least before it is cut at the end of a sentence ('No fire pots.' alone says too little)
  }
};
