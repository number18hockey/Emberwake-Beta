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
    ruin: { stone: 6 }
  },
  // ---- the paths the town's people wear into the ground (47-freeform.js) ----
  // A square of ground a body walks over gains one (a whole crossing of it); every fadeEvery ticks all of it is kept
  // at fade of what it was. At faint it shows as a track, at worn as a path. cost: how dear the way-finder holds a
  // square of plain ground, a track and a path; speed: how much quicker a body goes along them. most: the most a square holds
  paths: { fade: .985, fadeEvery: 600, faint: 6, worn: 18, most: 60, cost: [1, .88, .74], speed: [1, 1.04, 1.1] },
  // ---- finding the way about the town (5-folk.js, 25-village.js, 47-freeform.js) ----
  // perTick: how many walkers may look for a way round in one tick (the rest walk straight a moment longer)
  route: { perTick: 5, most: 2400 }
};
