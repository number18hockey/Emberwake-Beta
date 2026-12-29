// ============================================================
//  THE HEARTH
//  A town on the old road, in the middle of a country (10-country.js) that is all seen from above: the same
//  ground for building, for walking out to gather, and for fighting. There is no other view to change to.
//  You are the warden: one figure on that ground (15-warden.js), with a town to raise and soldiers to lead.
//
//  HS is the town (saved with its world). TOWN is what is on screen now (never saved).
//    HS.fire    the hearth's level, 0 cold to 8: the town's level. Its light is the town's ground: it holds HS.fire lots
//               each way, up to seven
//    HS.fuel    0 to 1: the fire eats wood from the store by itself; unfed, it burns low and nobody new comes
//    HS.stock   what the town has, one count for each of HRES        HS.pack   what is on your own back
//               raw: wood, stone, food, ore. made: planks, blocks, iron, steel (21-economy.js). rare: ember, crystal, relics
//    HS.lots    what stands where: key = lot number + row ('-2n' far side of the street, '3s' near side, '0p' the hearth)
//               { k kind, lv level standing (0 while first built), up being built, b progress 0..1, seed, w workers wanted, acc made but not yet hauled,
//                 rx which of its works a workshop is set to (the forge: iron or steel) }
//    HS.tech, HS.res, HS.deeds, HS.renown    what the council has learned and is learning, the deeds done (21-economy.js)
//    HS.folk    the people: { n name, sk look, job (a lot key) or null, ... where they are and what they are doing }
//    HS.gear    what you carry: { w weapon, a armour, sh shield, salve, pots, lad ladders, e its edge, r a rare blade, ch old chests opened }     HS.land   what is known of each place (17-sites.js)
//  A lot is 72 pixels wide; lot i has its middle 14 + (|i| - 1) * 9 tiles from the fire.
//    hearthStep   one tick of a Hearth world (the old game's tick stands aside)      hearthTick   the town's part of it
// ============================================================
const TOWN = { camX: 0, camY: 0, zoomD: 0, sel: null, speed: 1, feed: [], pops: [], drag: null, ncv: null, nx: null, tip: null, t: 0, hoverKey: null, hoverFolk: null, hoverUnit: null, overUi: false, razeAsk: null, vl: 0, vt: 0, vw: 0, vh: 0, z: 2, mx: 0, my: 0, report: null, repq: [], cmdv: false, snap: 1, ask: null, bkey: '', bpage: 0, log: [], place: null, box: null, need: null, needN: null };
let HS = null;
const HRES = ['wood', 'stone', 'food', 'iron', 'ember', 'ore', 'planks', 'blocks', 'steel', 'crystal', 'relics'];
// a price is an array in this order. The first four are what the old prices were written in; hC writes one by name
const HCOST = ['wood', 'stone', 'iron', 'ember', 'planks', 'blocks', 'steel', 'crystal', 'relics', 'ore', 'food'];
const hC = o => HCOST.map(r => o[r] | 0);
// (6.5) a count of a thing, said right: '1 relic', '3 relics', '1 plank' (wood, iron and the rest have no one-of form)
const HRES_ONE = { planks: 'plank', blocks: 'block', relics: 'relic' };
const hResN = (n, r) => n + ' ' + (n === 1 && HRES_ONE[r] ? HRES_ONE[r] : r);
const HRES_COL = { wood: '#d9a066', stone: '#d6c7a8', food: '#9bcc68', iron: '#8fb4d8', ember: '#ff9a3d', ore: '#d0937a', planks: '#f2c57c', blocks: '#e6dcc4', steel: '#dfe9f7', crystal: '#c79bff', relics: '#72e6c8' };
// a Hearth world is always seen from above
function hearthOver() { return !!WORLD.hearth && G.state === 'play'; }
// how fast the day runs: at its own pace (it cannot be hurried: TOWN.speed is 1 in play, and only the tests set it, to let
// days go by); a quarter while you look down on the field to command; stopped over the war table, the road's board, the
// end of a life (63-calm.js), and any card that has to be answered before anything else happens (TOWN.ask.hold: 64-waking.js)
function hearthSpeed() { if (!hearthOver() || !HS) return 1; if (UI.open === 'wartable' || UI.open === 'travel' || UI.open === 'hdead' || (TOWN.ask && TOWN.ask.hold) || TPICK.list) return 0; if (hBookOpen()) return BALANCE_CONFIG.hold.book; if (hResting()) return hRestSpeed(); return UI.open || G.dialog ? 1 : TOWN.cmdv ? .25 : HWD.hot || HWD.fall || hRaidOn() ? min(1, TOWN.speed || 1) : TOWN.speed || 1; }   // (4.1: and while a raid is on the town. 6.10: HWD.hot, a foe that knows you are there, never a calm beast: 15-warden.js hDangerNear. 6.12: a book open, the ledger or the realm, holds it too: 83-holds.js)
// (6.10) the speed the day really runs at, when it is not the one chosen, and why: [the words on the button, the reason]. The
// top bar shows it in place of the three buttons (8-panels.js)
function hSpeedHeld() {
  const v = HS ? hearthSpeed() : 1; if (!HS || v === TOWN.speed || TPICK.list) return null;   // (7.2: while WHICH? asks, the top bar stands as it was when it asked: what it offers is still there to choose)
  if (TOWN.ask && TOWN.ask.hold && UI.open !== 'wartable' && UI.open !== 'travel') return ['PAUSED', 'the day waits while you choose'];
  if (UI.open === 'wartable' || UI.open === 'travel') return ['PAUSED', UI.open === 'travel' ? 'the day waits while you choose' : 'the day waits while you look'];
  if (hBookOpen()) return v ? ['SLOW: PAGE OPEN', 'the day goes slowly while you read'] : ['PAUSED', 'the day waits while you read'];   /* (6.12: 83-holds.js) */
  if (hResting()) return ['RESTING', 'the night goes by while you rest by the fire'];
  if (UI.open || G.dialog) return ['1x: PAGE OPEN', 'the day runs at 1x while a page is open'];
  if (TOWN.cmdv) return ['1/4x: FROM ABOVE', 'the day crawls while you look down on the field'];
  return HWD.fall ? ['1x: YOU ARE DOWN', 'never faster than 1x while you are down'] : hRaidOn() ? ['1x: RAID ON', 'never faster than 1x while a raid is on the town'] : ['1x: DANGER NEAR', 'never faster than 1x while a foe near you knows you are there'];
}
// the hearth, level by level: the town's level. Its name, what raising it to that level costs, and what else it needs:
// hall, the council hall of that level standing; tech, something the council has learned (21-economy.js)
const HFIRE = [{ n: 'COLD HEARTH' }, { n: 'SPARK', c: [6] }, { n: 'CAMPFIRE', c: [20, 10] }, { n: 'GREAT FIRE', c: [50, 40, 8] }, { n: 'BEACON', c: [60, 100, 30, 8] },
  { n: 'HIGH BEACON', c: hC({ wood: 80, stone: 180, iron: 60, ember: 25, planks: 30, blocks: 20 }), hall: 1 },
  { n: 'THE UNDYING FIRE', c: hC({ wood: 100, stone: 300, iron: 120, ember: 60, planks: 60, blocks: 60, steel: 10 }), hall: 2 },
  { n: 'CROWN OF EMBERS', c: hC({ wood: 150, blocks: 120, steel: 40, ember: 80, crystal: 6 }), hall: 3, tech: 'crystal' },
  { n: 'THE SUNHEARTH', c: hC({ planks: 150, blocks: 200, steel: 80, ember: 120, crystal: 12, relics: 6 }), hall: 4, tech: 'sun' }];
const hNeedFire = n => { const s = HFIRE[n].n; return 'needs ' + (s.startsWith('THE ') ? s : 'a ' + s); };   // ('needs a BEACON', 'needs THE UNDYING FIRE')
// what can be built. row: 'n' a building on the far side of the street, 's' a yard on the near side. fire: the hearth it needs
// (a level of its own may ask for a bigger one). c: cost. t: seconds to build. one: the town has one at most.
// res: what its workers bring in from outside (rate: per worker, per day of work). make: what its workers make of what is
// in the store, there at the yard: a list of works, each { out, in: what one of it takes, k: how fast against the yard's
// rate, lv: the yard's level it needs, tech: what the council must have learned first }
const HB = {
  house: { n: 'HOME', row: 'n', fire: 1, d: 'Beds under a roof. Wanderers stay where there is one.', lv: [{ n: 'HIDE TENT', c: [8], t: 14, beds: 2 }, { n: 'COTTAGE', c: [30, 12], t: 40, beds: 4 }, { n: 'TOWNHOUSE', c: [40, 60, 10], t: 80, beds: 6 },
    { n: 'STONE HOUSE', c: hC({ planks: 30, blocks: 30, iron: 10 }), t: 100, beds: 8, fire: 4 }, { n: 'MANOR', c: hC({ planks: 50, blocks: 60, steel: 10 }), t: 140, beds: 10, fire: 6 }] },
  store: { n: 'STORE', row: 'n', fire: 1, d: 'Room to keep what is brought home. What is on your back goes in as you pass its door.', lv: [{ n: 'STOCKPILE', c: [10], t: 14, cap: 150 }, { n: 'BARN', c: [50, 20], t: 50, cap: 400 }, { n: 'STOREHOUSE', c: [60, 120, 20], t: 100, cap: 1000 },
    { n: 'WAREHOUSE', c: hC({ planks: 60, blocks: 40, iron: 20 }), t: 120, cap: 1800, fire: 4 }, { n: 'VAULT', c: hC({ planks: 40, blocks: 100, steel: 20 }), t: 160, cap: 3000, fire: 6 }] },
  lumber: { n: "WOODCUTTER'S LODGE", row: 'n', fire: 1, res: 'wood', tool: 'flint_axe', d: 'Its folk go out to the trees and come home with wood.', lv: [{ n: "WOODCUTTERS' CAMP", c: [12], t: 18, slots: 2, rate: 40 }, { n: "WOODCUTTER'S LODGE", c: [45, 20], t: 50, slots: 4, rate: 52 },
    { n: 'LUMBER YARD', c: hC({ planks: 30, stone: 30, iron: 10 }), t: 80, slots: 5, rate: 60, fire: 3 }, { n: "FORESTERS' HALL", c: hC({ planks: 50, blocks: 30, steel: 6 }), t: 120, slots: 6, rate: 70, fire: 5 }] },
  mason: { n: 'STONE QUARRY', row: 'n', fire: 2, res: 'stone', tool: 'flint_pick', d: 'Its folk break stone at the quarry\'s face and carry it to the store.', lv: [{ n: "STONECUTTERS' YARD", c: [20], t: 22, slots: 2, rate: 30 }, { n: "MASONS' LODGE", c: [40, 40, 5], t: 55, slots: 4, rate: 42 },
    { n: 'STONE QUARRY', c: hC({ planks: 30, iron: 12, wood: 20 }), t: 80, slots: 5, rate: 50, fire: 3 }, { n: 'DEEP QUARRY', c: hC({ planks: 40, blocks: 30, steel: 6 }), t: 120, slots: 6, rate: 58, fire: 5 }] },
  farm: { n: 'FIELD', row: 's', fire: 1, res: 'food', tool: 'stone_shovel', d: 'Two pairs of hands and a little patience: food for the town.', lv: [{ n: 'FIELD', c: [10], t: 16, slots: 2, rate: 36 },
    { n: 'FENCED FIELD', c: hC({ wood: 20, planks: 8 }), t: 30, slots: 3, rate: 42, fire: 3 }, { n: 'WATERED FIELD', c: hC({ planks: 20, blocks: 12, iron: 6 }), t: 50, slots: 4, rate: 48, fire: 5 }] },
  well: { n: 'WELL', row: 's', fire: 2, one: 1, d: 'Water within reach: every field gives more.', lv: [{ n: 'WELL', c: [0, 20], t: 25, boost: .25 }, { n: 'PUMP HOUSE', c: hC({ planks: 20, blocks: 20, iron: 10 }), t: 60, boost: .4, fire: 4 }] },
  mine: { n: 'MINE', row: 's', fire: 2, res: 'ore', tool: 'flint_pick', d: 'Its folk dig ore out of the old seams under the hill: a pit at first, then a shaft they go down. A bloomery smelts it into iron.', lv: [{ n: 'PROSPECT PIT', c: [25, 10], t: 30, slots: 2, rate: 16 },
    { n: 'MINE HEAD', c: hC({ wood: 40, stone: 30, planks: 10 }), t: 60, slots: 3, rate: 20, fire: 3 }, { n: 'DEEP SHAFT', c: hC({ planks: 40, blocks: 30, iron: 20 }), t: 100, slots: 4, rate: 26, fire: 5 }, { n: 'GREAT MINE', c: hC({ planks: 60, blocks: 60, steel: 20 }), t: 140, slots: 5, rate: 32, fire: 7 }] },
  sawmill: { n: 'SAWMILL', row: 's', fire: 2, make: [{ n: 'SAW PLANKS', out: 'planks', in: BALANCE_CONFIG.econ.refine.planks }], d: 'Logs in, planks out: two loads of wood make one of planks. Its card\'s SIEGE face builds a ram and ladders, for a stronghold.', lv: [{ n: 'SAW PIT', c: [25, 5], t: 30, slots: 2, rate: 20 },
    { n: 'SAWMILL', c: hC({ wood: 40, stone: 20, iron: 6 }), t: 60, slots: 3, rate: 24, fire: 3 }, { n: 'WATER SAWMILL', c: hC({ planks: 30, blocks: 20, iron: 12 }), t: 100, slots: 4, rate: 30, fire: 5 }] },
  forge: { n: 'BLACKSMITH', row: 'n', fire: 2, make: [{ n: 'SMELT IRON', out: 'iron', in: BALANCE_CONFIG.econ.refine.iron }, { n: 'TEMPER STEEL', out: 'steel', in: BALANCE_CONFIG.econ.refine.steel, k: .5, lv: 3, tech: 'steel' }], d: 'Its smiths smelt ore into iron, and later temper iron into steel. Raised to a blacksmith\'s forge, and then to an armoury, it arms every soldier better.',
    lv: [{ n: 'BLOOMERY', c: [20, 30], t: 40, slots: 2, rate: 7 }, { n: "BLACKSMITH'S FORGE", c: [40, 60, 12], t: 70, slots: 3, rate: 9 }, { n: 'ARMOURY', c: [60, 120, 40, 6], t: 110, slots: 4, rate: 11 },
      { n: 'STEELWORKS', c: hC({ planks: 30, blocks: 40, iron: 40, ember: 10 }), t: 140, slots: 5, rate: 13, fire: 5 }, { n: 'EMBER FORGE', c: hC({ blocks: 60, steel: 30, crystal: 4, ember: 30 }), t: 180, slots: 6, rate: 15, fire: 7 }] },
  stoneworks: { n: 'STONEWORKS', row: 's', fire: 3, make: [{ n: 'DRESS STONE', out: 'blocks', in: BALANCE_CONFIG.econ.refine.blocks }], d: 'Rough stone squared into blocks: two loads of stone make one of blocks.', lv: [{ n: "MASONS' BENCH", c: hC({ wood: 30, stone: 30 }), t: 40, slots: 2, rate: 14 },
    { n: 'STONEWORKS', c: hC({ planks: 20, stone: 40, iron: 8 }), t: 70, slots: 3, rate: 18, fire: 4 }, { n: 'CUTTING YARD', c: hC({ planks: 40, blocks: 30, steel: 6 }), t: 110, slots: 4, rate: 24, fire: 6 }] },
  barracks: { n: 'BARRACKS', row: 'n', fire: 2, d: 'Where townsfolk with no trade are made into soldiers.', lv: [{ n: 'DRILL YARD', c: [30, 10], t: 40, troops: 4 }, { n: 'BARRACKS', c: [50, 60, 10], t: 80, troops: 8 }, { n: 'GARRISON', c: [80, 140, 40], t: 130, troops: 12 },
    { n: 'STONE BARRACKS', c: hC({ planks: 40, blocks: 60, iron: 30 }), t: 150, troops: 16, fire: 5 }, { n: 'WAR COLLEGE', c: hC({ blocks: 80, steel: 30, relics: 1 }), t: 200, troops: 20, fire: 7 }] },
  tower: { n: 'WATCHTOWER', row: 'n', fire: 2, d: 'An archer up high: a raid is seen sooner, and what comes near is shot at.', lv: [{ n: 'WATCH PLATFORM', c: [30], t: 35, range: 150, dmg: 8, up: 44 }, { n: 'WATCHTOWER', c: [40, 70, 8], t: 70, range: 185, dmg: 12, up: 58 }, { n: 'STONE TOWER', c: [40, 160, 30], t: 110, range: 215, dmg: 17, up: 76 },
    { n: 'BALLISTA TOWER', c: hC({ planks: 30, blocks: 60, steel: 10 }), t: 140, range: 245, dmg: 24, up: 76, fire: 5 }] },
  healer: { n: 'HEALER', row: 'n', fire: 3, one: 1, d: 'The hurt are mended here, and the wounded are up again in half the time.', lv: [{ n: "HEALER'S HUT", c: [40, 20, 0, 2], t: 50 },
    { n: 'INFIRMARY', c: hC({ wood: 20, planks: 30, blocks: 20 }), t: 80, fire: 4 }, { n: 'HOUSE OF MENDING', c: hC({ blocks: 50, steel: 6, crystal: 1 }), t: 120, fire: 6 }] },
  tavern: { n: 'TAVERN', row: 'n', fire: 3, one: 1, d: 'Word of a warm room travels: wanderers come twice as often, and soldiers keep their nerve.', lv: [{ n: 'TAVERN', c: [60, 30, 4], t: 60 },
    { n: 'INN', c: hC({ planks: 40, blocks: 20 }), t: 90, fire: 4 }, { n: 'FEAST HALL', c: hC({ planks: 60, blocks: 50, steel: 4 }), t: 130, fire: 6 }] },
  kennel: { n: 'BEAST PENS', row: 's', fire: 2, one: 1, d: 'Pens for a hound, a boar or a bear of your own, had here for food. A beast kept here can be trained and taken out to war.', lv: [{ n: 'KENNEL', c: [25, 5], t: 30, pens: 2 }, { n: 'BEAST YARD', c: [40, 40, 6], t: 60, pens: 4, fire: 3 }, { n: 'MENAGERIE', c: [60, 90, 20, 4], t: 100, pens: 6, fire: 4 },
    { n: "BEASTMASTERS' LODGE", c: hC({ planks: 40, blocks: 40, steel: 8 }), t: 130, pens: 8, fire: 6 }] },
  council: { n: 'COUNCIL HALL', row: 'n', fire: 3, one: 1, d: "Where the town's best minds meet. What they learn makes every trade better, and the fire cannot be raised past a beacon without them.",
    lv: [{ n: 'MOOT HALL', c: hC({ wood: 60, stone: 40, iron: 6 }), t: 60 }, { n: 'COUNCIL HALL', c: hC({ planks: 40, blocks: 30, iron: 15 }), t: 100, fire: 4 }, { n: 'GUILDHALL', c: hC({ planks: 60, blocks: 80, steel: 15 }), t: 150, fire: 6 }, { n: 'HIGH SEAT', c: hC({ blocks: 120, steel: 40, crystal: 6, relics: 2 }), t: 200, fire: 7 }] },
  // ---- (36-buildings.js: what the kinds below do, and the keep's ground behind the fire) ----
  // the keep stands on its own ground behind the fire (HKEEP), not on a lot of the street. beds and cap as a home's and a store's;
  // range and dmg: from a stone keep, a bowman on its roof, as on a tower
  keep: { n: 'KEEP', row: 'n', fire: 2, one: 1, d: "The town's own hall, behind the fire: beds, room in the stores, and once it is of stone a bowman on its roof.",
    lv: [{ n: 'LONGHOUSE', c: hC({ wood: 60, stone: 20 }), t: 50, beds: 3, cap: 100 }, { n: 'GREAT HALL', c: hC({ wood: 60, planks: 30, stone: 80, iron: 10 }), t: 90, beds: 5, cap: 300, fire: 3 },
      { n: 'STONE KEEP', c: hC({ planks: 40, blocks: 80, iron: 30 }), t: 140, beds: 7, cap: 600, range: 200, dmg: 14, fire: 5 }, { n: 'CASTLE KEEP', c: hC({ planks: 40, blocks: 160, steel: 30, relics: 1 }), t: 200, beds: 10, cap: 1000, range: 240, dmg: 22, fire: 7 }] },
  // boost: every field gives that much more (as a well does). thrift: the town eats that much less
  mill: { n: 'WINDMILL', row: 'n', fire: 3, one: 1, d: 'Sails over the roofs and a granary at its foot: the grain is ground and kept dry, so every field gives more and the town eats less.',
    lv: [{ n: 'POST MILL', c: hC({ wood: 60, stone: 20, planks: 10 }), t: 60, boost: .1, thrift: .1 }, { n: 'WINDMILL & GRANARY', c: hC({ planks: 40, stone: 60, iron: 10 }), t: 100, boost: .2, thrift: .2, fire: 4 },
      { n: 'GREAT MILL', c: hC({ planks: 60, blocks: 50, steel: 6 }), t: 140, boost: .3, thrift: .25, fire: 6 }] },
  // wit: only to be had once some of the craft is known. ess: essence beyond the most. spell: spells cost that much less, and come round that much sooner
  spire: { n: "WITCH'S TOWER", row: 'n', fire: 4, one: 1, wit: 1, d: 'A tower for the craft, its alchemist at the top of it: spells cost less essence and come round sooner, and there is more essence to draw on.',
    lv: [{ n: "ALCHEMIST'S TOWER", c: hC({ stone: 80, planks: 30, crystal: 1 }), t: 90, ess: 10, spell: .1 }, { n: "WITCH'S TOWER", c: hC({ blocks: 60, planks: 30, crystal: 3 }), t: 130, ess: 20, spell: .2, fire: 5 },
      { n: 'STAR TOWER', c: hC({ blocks: 100, steel: 10, crystal: 6, relics: 1 }), t: 180, ess: 30, spell: .3, fire: 7 }] },
  // a workshop whose works are trades: what the town has plenty of, sold for what it is short of
  market: { n: 'MARKET', row: 's', fire: 3, one: 1, make: [{ n: 'WOOD FOR STONE', out: 'stone', in: { wood: BALANCE_CONFIG.econ.refine.trade } }, { n: 'STONE FOR WOOD', out: 'wood', in: { stone: BALANCE_CONFIG.econ.refine.trade } }, { n: 'FOOD FOR ORE', out: 'ore', in: { food: 4 }, lv: 2 }, { n: 'PLANKS FOR IRON', out: 'iron', in: { planks: 3 }, lv: 3 }],
    d: 'Stalls where the carters and pedlars stop: its traders sell what the town has plenty of, for what it is short of.',
    lv: [{ n: 'MARKET STALLS', c: hC({ wood: 50, stone: 20 }), t: 45, slots: 2, rate: 18 }, { n: 'MARKET SQUARE', c: hC({ planks: 30, stone: 60, iron: 6 }), t: 80, slots: 3, rate: 22, fire: 4 },
      { n: 'MARKET HALL', c: hC({ planks: 50, blocks: 40, iron: 12 }), t: 120, slots: 4, rate: 26, fire: 6 }] },
  // bowk: archers (yours, and the bowmen on the towers, the keep and the gatehouses) hit that much harder, and reach half that much further
  range: { n: 'ARCHERY RANGE', row: 's', fire: 3, one: 1, d: 'Butts and a line to shoot from: your archers, and the bowmen on the towers and the walls, hit harder and reach further.',
    lv: [{ n: 'ARCHERY BUTTS', c: hC({ wood: 50, stone: 10 }), t: 40, bowk: .1 }, { n: 'ARCHERY RANGE', c: hC({ wood: 40, planks: 30, iron: 10 }), t: 80, bowk: .2, fire: 4 },
      { n: 'LONGBOW YARD', c: hC({ planks: 50, blocks: 20, steel: 6 }), t: 120, bowk: .3, fire: 6 }] },
  // salve: salves come cheaper (half the food), you carry that many more, each mends more; from the second level one is made for you each morning
  apothecary: { n: 'APOTHECARY', row: 's', fire: 3, one: 1, d: 'Herb beds and a stillroom: salves take half the food, mend more, and you can carry more of them.',
    lv: [{ n: 'HERB GARDEN', c: hC({ wood: 40, stone: 10, food: 20 }), t: 40, salve: 1 }, { n: 'APOTHECARY', c: hC({ planks: 30, stone: 40, crystal: 1 }), t: 80, salve: 2, fire: 4 },
      { n: 'STILLROOM', c: hC({ planks: 40, blocks: 30, crystal: 2 }), t: 120, salve: 3, fire: 6 }] },
  // rune: every rune cut into a blade or a coat bites that much deeper; essence fills twice as fast near it, as by the old stones
  shrine: { n: 'RUNIC SHRINE', row: 's', fire: 4, one: 1, wit: 1, d: 'Old stones raised in the town and cut with runes: essence fills fast near them, as by the stones in the wild, and every rune you have cut bites deeper.',
    lv: [{ n: 'RUNESTONE', c: hC({ stone: 80, ember: 6 }), t: 60, rune: .15 }, { n: 'RUNIC SHRINE', c: hC({ blocks: 50, ember: 12, crystal: 2 }), t: 100, rune: .3, fire: 5 },
      { n: 'CIRCLE OF RUNES', c: hC({ blocks: 90, ember: 20, crystal: 4, relics: 1 }), t: 150, rune: .45, fire: 7 }] },
  // ride: parties sent from the war table are that much quicker on the road, out and home
  stables: { n: 'STABLES', row: 's', fire: 3, one: 1, d: 'Horses, and a yard to break them in: parties sent from the war table ride out and home again faster.',
    lv: [{ n: 'PADDOCK', c: hC({ wood: 50, food: 30 }), t: 40, ride: .2 }, { n: 'STABLES', c: hC({ wood: 40, planks: 30, iron: 6 }), t: 80, ride: .35, fire: 4 },
      { n: 'HORSE YARD', c: hC({ planks: 50, blocks: 20, iron: 12 }), t: 120, ride: .5, fire: 6 }] },
  // ---- the land's own (47-freeform.js). row 'x': a thing on a post or in a ring of stones, not a building with a yard or a door.
  // A lantern lights the dark between the buildings; a border brazier claims a ring of ground past the walls while the hearth
  // burns (it may be set past the land, within reach of it); a wayfire is lit out in the country where you stand, and
  // whoever of yours rests by it mends ----
  lamp: { n: 'LANTERN', row: 'x', fire: 1, d: 'A lantern on an iron post: light between the buildings once the sun is down.', lv: [{ n: 'LANTERN', c: hC({ wood: 4, stone: 2 }), t: 6 }] },
  brazier: { n: 'BORDER BRAZIER', row: 'x', fire: 2, d: "An iron bowl of fire on a stone post. While the hearth burns it claims a ring of ground past the walls: build there as on the town's own land.", lv: [{ n: 'BORDER BRAZIER', c: hC({ wood: 25, stone: 30 }), t: 20 }] },
  campfire: { n: 'WAYFIRE', row: 'x', fire: 1, d: 'A ring of stones and a fire, lit out in the country near where you stand: light in the dark, and the wounds of whoever rests by it mend.', lv: [{ n: 'WAYFIRE', c: hC({ wood: 8, stone: 4 }), t: 8 }] }
};
const HLOTS = [-7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7];
const hLotX = i => SPAWN_X + (i ? sign(i) * (14 + (abs(i) - 1) * 9) : 0);   // a lot's middle, in tiles
const hLotPx = i => hLotX(i) * T + 4, hMid = () => SPAWN_X * T + 4, hGround = () => VIL_Y * T;
// the keep's ground: behind the fire, on a line of its own (HPLAN.keep), not on the street. Only the keep stands there
const HKEEP = '0n';
// what is said when each level of the keep is finished
const HKEEP_SAY = ['a hall of your own, behind the fire', 'stone below and timber above: a hall fit for a town', 'a keep of stone, and a bowman on its roof', 'four towers over the town, and the banners on them'];
// where a lot stands: the middle of it, and the line its building stands on
// (a lot put down where you liked keeps its own place: its middle, and the line its foot is on. 47-freeform.js)
const hLotAt = key => { const L = HS && HS.lots[key]; return L && L.x !== undefined ? [L.x, L.y] : key === HKEEP ? [hMid(), HPLAN.keep] : [hLotPx(hKeyI(key)), hKeyRow(key) === 'n' ? HPLAN.n : HPLAN.s]; };
// where someone stands to work at a lot, or to build it (i: which of them): in its yard, or at its door; the keep's are at
// either side of the fire, not through it
function hLotStand(key, i, door) {
  const [mx, by] = hLotAt(key), L = HS.lots[key];
  if (key === HKEEP) { const sd = i & 1 ? 1 : -1; return [mx + sd * (36 + (i * 7) % 18), by + 4 + (i * 3) % 5]; }
  if (hKeyRow(key) === 's') return [mx + ((i * 29) % 44) - 22, by - 12 + (i * 7) % 10];
  if (door && L) { const s = hearthSprite(L.k, max(1, L.lv), L.seed); return [mx - s.ax + s.door + (i % 5) - 2, by + 1]; }
  return [mx + ((i * 29) % 44) - 22, by + 2 + (i * 5) % 4];
}
const hReach = () => HS ? min(7, HS.fire) : 0;   // (the last level of the fire is not wider, only brighter: the roads come in past the seventh lot)
const hTownHalf = () => hClaim().rx;   // half the lit street, in pixels: the land's own half-width (47-freeform.js)
const hAtHome = x => hWallIn(x, 32);   // (within 40 pixels of the land's edge, or 32 of the wall where a side stands further out: 7-raids.js)
// (a lot put down where you liked: its kind says which it is, a building with a door ('n'), a yard ('s') or a thing on a post ('x'))
const hKeyI = key => parseInt(key, 10), hKeyRow = key => { const L = HS && HS.lots[key]; return L && L.x !== undefined ? HB[L.k].row : key[key.length - 1]; };
const hDef = L => HB[L.k].lv[max(0, L.lv - 1)], hNext = L => HB[L.k].lv[L.lv] || null;
const hKindOn = kind => { for (const k in HS.lots) if (HS.lots[k].k === kind && HS.lots[k].lv > 0) return k; return null; };
// (stores and the keep give room, homes and the keep beds: a lot that gives either says so at its level)
function hCap() { let c = 0; for (const k in HS.lots) { const L = HS.lots[k]; if (L.lv > 0) c += hDef(L).cap || 0; } return 40 + round(c * (hTech('granary') ? 1.25 : 1) * (hTierHas(3) ? 1.1 : 1) * hTreeCapK()); }
function hBeds() { let b = HS.fire > 0 ? 2 : 0; const more = hTech('charter') ? 2 : 0; for (const k in HS.lots) { const L = HS.lots[k], d = L.lv > 0 ? hDef(L) : null; if (d && d.beds) b += d.beds + (L.k === 'house' ? more : 0); } return b; }
// (6.6: the store is kept in fractions, as the yards bring it in, but a player is shown whole numbers: what is shown is what
// can be paid. hStockN is the number on the top bar, and every price is checked against it, never against the fraction)
const hStockN = r => floor(HS.stock[r] + 1e-6);
const hCan = c => !c || HCOST.every((r, k) => hStockN(r) >= (c[k] | 0));
const hLack = c => { if (c) for (let k = 0; k < HCOST.length; k++) if (hStockN(HCOST[k]) < (c[k] | 0)) return HCOST[k]; return ''; };
// (8.3, 8.4: a price, a part for each thing in it: what it asks, what you have of it (the satchel's count of a find, the
// store's as the top bar shows it), and its words. rg: finds out of the satchel (k times over), said first)
function hPriceParts(c, rg, k = 1) {
  const out = [], W = HS.witch; if (rg) for (const r in rg) { const n = rg[r] * k, h = (W && W.bag[r]) | 0; out.push({ r, n, h, ok: h >= n, f: 1, s: n + ' ' + HREAG[r].n.toLowerCase() }); }
  if (c) HCOST.forEach((r, j) => { const n = c[j] | 0; if (n) { const h = hStockN(r); out.push({ r, n, h, ok: h >= n, s: hResN(n, r) }); } });
  return out;
}
// (8.4: what a price is short of, as a rare work's row says it: 'needs 2 more blacksteel and 4 more iron'. '' when there is all of it)
const hPriceMore = (c, rg, k) => { const s = hPriceParts(c, rg, k).filter(p => !p.ok).map(p => (p.f ? (p.n - p.h) + ' ' + HREAG[p.r].n.toLowerCase() : hResN(p.n - p.h, p.r)).replace(/^(\d+) /, '$1 more ')); return s.length ? 'needs ' + hNameList(s) : ''; };
// what a price is short of, said with numbers, each short thing once: 'needs 5 iron, you have 1'. '' when there is all of it
const hPriceLack = (c, rg, k) => { const s = hPriceParts(c, rg, k).filter(p => !p.ok).map(p => p.s + ', you have ' + p.h); return s.length ? 'needs ' + s.join('; ') : ''; };
const hLackSay = c => hPriceLack(c);
// a price in words with what you have of each in brackets: '3 blacksteel (1), 10 iron (104)'
const hPriceWords = (c, rg) => hPriceParts(c, rg).map(p => p.s + ' (' + p.h + ')').join(', ');
function hPay(c, what) { hGoalSpent(c, what); const w = c ? c[HCOST.indexOf('wood')] | 0 : 0, short = w > 0 && HS.fire && w > hWoodSpare(); if (c) HCOST.forEach((r, k) => { HS.stock[r] = max(0, HS.stock[r] - (c[k] | 0)); }); G.dirty = true; if (short) hSay((what ? cap1(what) : 'That') + ' leaves ' + hStockN('wood') + ' wood: the fire needs ' + hFireNeed(hToMorning()) + ' by morning.', '#ff9a8a'); }   // (5.16: the price row said so before: 8-panels.js hCostRow)
function hAdd(res, n, wx) { const k = min(n, max(0, hCap() - HS.stock[res])); if (k > 0) { HS.stock[res] += k; hEver(res, k); G.dirty = true; if (wx !== undefined && k >= BALANCE_CONFIG.readable.popMin) hPop(wx, '+' + hNum(k), HRES_COL[res]); } return k; }   // (6.6: a crumb makes no pop: the top bar shows it once it adds up)
// (the news at the top left keeps the last three for a little while; the chronicle in QUESTS keeps them all)
// a line of news: into the chronicle, and into the news down the left. (6.1, one event, one message: a line that only
// repeats its banner is written with hChron instead, and one that has a toast too with hTold: 68-messages.js. 6.11: a
// line said again while it still stands there is not put up twice: it comes back to the top, its time begun again.
// o.long: a great hint, up log.long ticks, not log.life; the newest of them is the last line to give way to a newer one
// (only the newest: two at once would leave the rest of the news one line to share). o.imp: a death, a gate, a raid or a
// stronghold, for QUESTS > IMPORTANT as well: 35-ledger.js hLog)
function hSay(text, col, o) {
  hWhyHeard(text);   // (said of a press that was refused: it may be all the answer there is. 97-worn.js)
  const F = TOWN.feed, C = BALANCE_CONFIG.log, life = o && o.long ? C.long : C.life, i = F.findIndex(f => f.text === text); hLog(text, col, o && o.imp); hMsgSaid();
  if (i >= 0) { const f = F.splice(i, 1)[0]; f.t = 0; f.life = max(hFeedLife(f), life); F.unshift(f); return; }
  F.unshift({ text, col: col || '#d8d4e6', t: 0, life });
  while (F.length > 3) { const k = F.findIndex(f => hFeedLife(f) > C.life); F.splice(F.length - 1 === k ? k - 1 : F.length - 1, 1); }
}
const hFeedLife = f => f.life || BALANCE_CONFIG.log.life;
function hPop(wx, text, col) { if (TOWN.pops.length < 24) TOWN.pops.push({ x: wx, text, col, t: 0 }); }
function hDirty() { G.dirty = true; }
// the words that jump out of a fight (PERFECT, CLASH...) are for your own blows: a street full of soldiers stays readable
function hLoud(f) { return !WORLD.hearth || f === G.p; }
// The town's one calendar. The day is a number kept with the town (HS.day) that goes up by one at dawn, and nowhere
// else: the HUD, the pause menu, the war table, the realm, the chronicle's stamps and every "until day N" read it here.
// (It was counted from the hour the town was founded, so it turned over at that hour, and a fall moved the hour but not
// the day. A world saved before this keeps the day it had, and turns at dawn from then on.)
const hTownDay = () => (HS && HS.day) || 1;
// how far past dawn the clock stands (0 to 1)
const hDayPhase = () => (((G.clock - BALANCE_CONFIG.calendar.dawn) % 1) + 1) % 1;
// the clock has moved a tick: has dawn come? (a jump of the clock that lands past a dawn counts the same)
function hDayTick() { const S = HS; if (!S) return; const p = hDayPhase(), p0 = S.dayP; if (p0 !== undefined && p < p0 - .5) { S.day = hTownDay() + 1; G.dirty = true; } S.dayP = p; }
// the clock put on by a stretch of the day at once (the road: 49-wayside.js): the hours pass, and the dawns in them
function hClockAdd(dc) { const S = HS, p = hDayPhase(); G.clock = (G.clock + dc) % 1; tickYear(dc); if (S) { S.day = hTownDay() + floor(p + dc); S.dayP = hDayPhase(); } }
// the day and the hour, as the pause menu says them: the same as the bar at the top
const hYearLine = () => 'DAY ' + hTownDay() + ' ' + hHourWord() + ' - ' + SEASON().n + (HWX.amt > .3 && HWX.k !== 'clear' ? ' - ' + HWX.k.toUpperCase() : '');   // (9.1: the Hearth's own sky, 65-weather.js: it named the old game's unseen weather)
// what a season changes in the town, said when it turns (03-world/9-the-year.js asks: here a season is the length of the
// day and of the night, and the weather that comes with it; nothing else)
const hSeasonSub = k => k === 'highsun' ? 'the days run long now, and the nights short' : k === 'ashrest' ? 'the days run short now, and the nights long. snow comes' : k === 'kindling' ? 'the long nights are over: day and night run even again' : 'the long days are over: day and night run even again';

// ---------------- a new town, a town read from its save, a town written to it ----------------
function hearthNew() {
  const R = mulberry32((SEED ^ 0x48454152) | 0), ruins = {}, stock = {};
  for (const i of [...HLOTS.filter(i => abs(i) <= 6), -7, 7]) if (R() < .55) ruins[i + 'n'] = 1 + ((R() * 90) | 0);   // (the first twelve as they always were)
  for (const r of HRES) stock[r] = 0;
  return { v: 3, cv: BALANCE_CONFIG.world.now, deep: 1, fire: 0, fuel: 0, low: 0, stock, lots: {}, queue: [], ruins, cut: [], burnt: [], fell: [], wear: null, lid: 0, fellB: 0, folk: [], come: 0, eat: 0, hungry: 0, days: 0, day: 0, dayP: undefined, weary: 0, told: {},
    pack: hPackBlank(), gear: { w: 0, a: 0, sh: 0, salve: 1, pots: 0, t: 0, lad: 0, e: 1, r: 0, ch: {} }, ram: null, nodes: {}, land: {}, seen: {}, drop: null, cmd: null, ...hArmyBlank(), ...hRaidBlank(), ...hBeastBlank(), ...hMissionBlank(), ...hEconBlank(), ...hWorksBlank(), realm: null, witch: hWitchBlank(), sanct: hSanctBlank(), way: hWayBlank(), conq: hConqBlank(), ...hTierBlank(), life: hLifeBlank(), ...hExploreBlank(), ...hModesBlank(), ...hEndBlank(), ...hCraftBlank(), ...hHeartsBlank() };   // (hCraftBlank: the plans the town knows, 98-craft.js)
}
function hearthLoad(d) {
  hFeelReset();
  Object.assign(TOWN, { sel: null, feed: [], pops: [], report: null, repq: [], speed: 1, drag: null, razeAsk: null, hoverKey: null, hoverFolk: null, hoverUnit: null, cmdv: false, snap: 1, ask: null, bkey: '', tip: null, zoomD: 0, log: [], place: null, box: null, need: null, needN: null });
  hArmyLoad(null, null);
  if (d === undefined) { HS = null; return; }
  // (the country keeps the size it was begun at: a world saved before the country grew has no word of it, and is the old five by three)
  const S = hearthNew(); HS = S; if (!d || typeof d !== 'object') { hCountrySize(S.cv); hModeFresh(S); return; }   // (a new town: how it is to be played, and what a rekindled ember brings to it. 61-modes.js)
  S.cv = BALANCE_CONFIG.world.grids[d.cv | 0] ? d.cv | 0 : 1; hCountrySize(S.cv);
  S.fire = clamp(d.fire | 0, 0, HFIRE.length - 1); S.fuel = clamp(num(d.fuel, 0), 0, 1); S.come = num(d.come, 0); S.eat = num(d.eat, 0); S.hungry = max(0, d.hungry | 0); S.days = max(0, num(d.days, 0));
  for (const r of HRES) S.stock[r] = max(0, num(d.stock && d.stock[r], 0));
  if (d.ruins && typeof d.ruins === 'object') { S.ruins = {}; for (const k in d.ruins) if (/^-?[1-7]n$/.test(k)) S.ruins[k] = d.ruins[k] | 0; }
  if (d.lots && typeof d.lots === 'object') for (const k in d.lots) {
    // (a lot of the old street: its number and row, and only the keep on lot 0. A lot put down where you liked: 'b' and a
    // number, or the keep's own key, with where it stands)
    const q = d.lots[k], at = !!q && isFinite(q.x) && isFinite(q.y);
    if (!q || !HB[q.k] || !(at ? /^(b\d{1,6}|0n)$/.test(k) : /^(-?[1-7][nsp]|0n)$/.test(k) && HB[q.k].row === k[k.length - 1]) || (k === HKEEP) !== (q.k === 'keep')) continue;
    const L = { k: q.k, lv: clamp(q.lv | 0, 0, HB[q.k].lv.length), up: q.up ? 1 : 0, b: clamp(num(q.b, 0), 0, 1), seed: q.seed | 0, acc: max(0, num(q.acc, 0)) }; if (q.w !== undefined) L.w = max(0, q.w | 0);
    if (at) { L.x = round(+q.x); L.y = round(+q.y); }
    if (HB[q.k].make && q.rx) L.rx = clamp(q.rx | 0, 0, HB[q.k].make.length - 1);
    if (L.lv >= HB[q.k].lv.length) L.up = 0; if (!L.lv && !L.up) continue; S.lots[k] = L; if (L.up) S.queue.push(k); delete S.ruins[k];
  }
  // (the order it goes up in, as it was put: TOWN > GOING UP, 91-builders.js. An older save has none: the order laid out)
  if (Array.isArray(d.queue)) { const q = [...new Set(d.queue.filter(k => S.queue.includes(k)))]; S.queue = q.concat(S.queue.filter(k => !q.includes(k))); }
  // (each: their name, their look, their yard, and the post they keep: 54-trades.js)
  if (Array.isArray(d.folk)) for (const q of d.folk.slice(0, 80)) if (Array.isArray(q) && typeof q[0] === 'string') { const f = hFolkNew(q[0].slice(0, 12), q[1] | 0, typeof q[2] === 'string' && S.lots[q[2]] ? q[2] : null); if (!f.job && typeof q[3] === 'string' && S.lots[q[3]]) f.post = q[3]; S.folk.push(f); }
  if (d.told && typeof d.told === 'object') S.told = d.told;
  if (isFinite(d.born)) S.born = +d.born;
  if (d.day >= 1) { S.day = d.day | 0; if (isFinite(d.dayP)) S.dayP = clamp(+d.dayP, 0, 1); }   // (a world saved before the one calendar has no day: hearthBegin works it out the old way, once)
  S.weary = max(0, d.weary | 0);
  // the warden's own: the pack, what is carried and worn, where they stood
  if (d.pack && typeof d.pack === 'object') for (const r of HRES) S.pack[r] = max(0, d.pack[r] | 0);
  if (d.gear && typeof d.gear === 'object') S.gear = hGearLoad(d.gear);
  S.ram = hRamLoad(d.ram);   // (4.7: your ram, where it was left: 86-siege-tools.js. None in a town from before)
  // (the third mark kept too: a thing the town grew over was cleared for the store once, and a save read back must not pay it out again)
  if (d.nodes && typeof d.nodes === 'object') for (const k in d.nodes) if (Array.isArray(d.nodes[k])) S.nodes[k] = d.nodes[k][2] ? [d.nodes[k][0] | 0, num(d.nodes[k][1], 0), 1] : [d.nodes[k][0] | 0, num(d.nodes[k][1], 0)];
  if (d.seen && typeof d.seen === 'object') for (const k in d.seen) S.seen[k] = 1;
  if (d.drop && isFinite(d.drop.x) && isFinite(d.drop.y) && d.drop.pack) { S.drop = { x: +d.drop.x, y: +d.drop.y, k: 'bundle', seed: 0, pack: hPackBlank() }; for (const r of HRES) S.drop.pack[r] = max(0, d.drop.pack[r] | 0); }
  if (d.cmd && isFinite(d.cmd.x) && isFinite(d.cmd.y)) S.cmd = { x: +d.cmd.x, y: +d.cmd.y, hp: clamp(num(d.cmd.hp, 1), .1, 1) };
  hFreeLoad(S, d); hLandLoad(S, d.land); hArmyLoad(S, d); hRaidLoad(S, d); hBeastLoad(S, d); hMissionLoad(S, d); hEconLoad(S, d); hWorksLoad(S, d); hRealmLoad(S, d.realm); hWitchLoad(S, d.witch); hTierLoad(S, d); hSanctLoad(S, d.sanct); hWayLoad(S, d.way); hOrdersLoad(S, d.orders); hConqLoad(S, d.conq); hLifeLoad(S, d.life);
  hExploreLoad(S, d); hModesLoad(S, d); hEndLoad(S, d);   // (60-explore.js, 61-modes.js, 62-endgame.js)
  hJobsLoad(S, d);   // (who stands free, the yards' order, where newcomers go: 92-people.js)
  hCraftLoad(S, d);   // (the plans it knows; a town from before plans knows them all: 98-craft.js)
  hHeartsLoad(S, d);   // (how each of them is in themselves, who is hurt, and whether the town has risen: 96-hearts.js)
  hAssign();
}
function hearthSave() {
  const S = HS; if (!S) return null; const lots = {}, u = HU.cmd;
  for (const k in S.lots) { const L = S.lots[k]; lots[k] = { k: L.k, lv: L.lv, up: L.up, b: r2(L.b), seed: L.seed, acc: r1(L.acc || 0) }; if (L.w !== undefined) lots[k].w = L.w; if (L.fire) { lots[k].fire = 1; if (L.bucket) lots[k].bucket = 1; } if (L.rx) lots[k].rx = L.rx; if (L.x !== undefined) { lots[k].x = L.x; lots[k].y = L.y; } }
  const stock = {}; for (const r of HRES) stock[r] = r1(S.stock[r]);
  return Object.assign({ v: 3, cv: S.cv, fire: S.fire, fuel: r2(S.fuel), stock, lots, queue: S.queue.filter(k => S.lots[k] && S.lots[k].up), ruins: S.ruins, folk: S.folk.map(f => f.post ? [f.n, f.sk, f.job || 0, f.post] : [f.n, f.sk, f.job || 0]), come: S.come | 0, eat: r2(S.eat), hungry: S.hungry, days: r2(S.days), day: S.day | 0, dayP: S.dayP === undefined ? undefined : round(S.dayP * 1e4) / 1e4, weary: S.weary | 0, told: S.told, born: S.born,
    pack: S.pack, gear: S.gear, nodes: S.nodes, seen: S.seen, drop: S.drop ? { x: S.drop.x, y: S.drop.y, pack: S.drop.pack } : 0, cmd: u && u.st !== 'down' && !HWD.fall ? { x: round(u.x), y: round(u.y), hp: r2(u.hp / u.maxhp) } : 0, land: hLandSave(), ram: hRamSave() }, hFreeSave(), hArmySave(), hRaidSave(), hBeastSave(), hMissionSave(), hEconSave(), hWorksSave(), { realm: hRealmSave(), witch: hWitchSave(), sanct: hSanctSave(), way: hWaySave(), orders: hOrdersSave(), conq: hConqSave(), life: hLifeSave() }, hTierSave(), hExploreSave(), hModesSave(), hEndSave(), hJobsSave(), hCraftSave(), hHeartsSave());
}
// what of the town cannot be walked through, as one word: when it changes, the ground is read again
function hBlockKey() { const S = HS; let s = S.fire + ':' + S.gate.w.lv + S.gate.e.lv + ':' + hClaim().key; for (const k in S.lots) { const L = S.lots[k]; s += k + L.k + (L.lv + (L.up ? 1 : 0)) + (L.x !== undefined ? '@' + L.x + ',' + L.y : ''); } return s; }
// the world has just opened: the country is made (or is still there), and everyone takes their place in it
function hearthBegin(fresh) {
  const S = HS; G.found.add('village'); if (S.born === undefined) S.born = worldDays();
  if (!(S.day >= 1)) { S.day = 1 + max(0, floor(worldDays() - (S.born || 0))); S.dayP = undefined; }   // (an old world: the day it had by the old count)
  hCountryMake(); hFreeBegin(); HC.lit = -1; hCountryTown(); hBlocksBuild(); hDoorPaths(); TOWN.bkey = hBlockKey(); hBlazeAt(.86);   // (hDoorPaths: the paths trodden to the town's doors: 79-trails.js; hBlazeAt: how far it has come, for the fire that burns meanwhile: 99-blaze.js)
  hUnitsBegin();
  { const c = S.cmd, at = c && hInCountry(c.x, c.y, 30) && hFree(c.x, c.y, 4, 0) === 0 ? [c.x, c.y] : [hMid() + 18, HPLAN.fire + 16], u = hCmdMake(at[0], at[1]); if (c) u.hp = max(1, round(u.maxhp * c.hp)); HWD.reg = -1; HWD.fall = 0; HWD.fade = 0; HWD.act = null; HWD.near = null; HWD.danger = 0; HWD.hot = 0; hWakeBegin(); }
  hSitesBegin(); hArmyBegin(); hRaidBegin(); hBeastBegin(); hMissionBegin(); hRealmBegin(); hWitchBegin(); hVilReset(); hWayBegin(); hLifeBegin(); hSightBegin(); hSpellsBegin(); hKnowBegin();
  hBlazeAt(.92); Object.assign(TOWN, { snap: 1, cmdv: false, zoomD: 0, zoomW: null, sel: null });   // (zoomW: a step of the wheel out, waiting on its ground: 82-camera.js)
  G.banner = { text: 'HEARTHHOLD', sub: fresh ? 'a cold hearth on the old road. it is yours to light' : S.fire ? 'day ' + hTownDay() + '. the fire is ' + (S.low ? 'low' : 'lit') : 'the hearth is still cold', t: 0 };
  if (fresh) { hNarrate('A ring of cold stones, the stubs of old walls, and the road running out both ways into the trees.', () => !HS.fire); hNarrate('A fire needs wood. Some lies fallen along the road: walk out' + (mobileDevice ? ' with the stick' : ' (W A S D)') + ', stand by it and hold ' + hKeyE() + '.', () => !HS.fire); }   // (said only while still true: 68-messages.js)
}

// ---------------- building ----------------
function hWhyNot(key, kind) {
  const D = HB[kind], i = hKeyI(key); if (!D || D.row !== hKeyRow(key) || (key === HKEEP) !== (kind === 'keep')) return 'not here';
  if (abs(i) > hReach()) return 'the light does not reach this far';
  if (HS.lots[key]) return 'something stands here';
  if (HS.fire < D.fire) return hNeedFire(D.fire);
  const wit = hWitWhy(kind); if (wit) return wit;
  if (D.one && Object.values(HS.lots).some(L => L.k === kind)) return 'the town has one';
  const lack = hLack(D.lv[0].c); return lack ? 'not enough ' + lack : '';
}
function hBuild(key, kind) {
  if (!onlineCanBuild()) return;
  if (hWhyNot(key, kind)) { sfx('deny'); return false; }
  hPay(HB[kind].lv[0].c, 'building the ' + HB[kind].lv[0].n.toLowerCase()); HS.lots[key] = { k: kind, lv: 0, up: 1, b: 0, seed: (Math.random() * 97) | 0, acc: 0 }; HS.queue.push(key);
  if (HS.ruins[key]) { delete HS.ruins[key]; if (hAdd('stone', 6, hLotAt(key)[0])) hSay('Old stone, pulled out of the ruin. It will serve again.'); }
  sfx('place', 0); hDirty(); return true;
}
function hUpgradeWhy(key) { const L = HS.lots[key], N = L && hNext(L); if (!L || L.up) return 'being built'; if (L.fire) return 'it is burning'; if (!N) return 'as good as it gets'; if (N.fire && HS.fire < N.fire) return hNeedFire(N.fire); const grow = hGrowWhy(key); if (grow) return grow; return hLackSay(N.c); }
function hUpgrade(key) { if (hUpgradeWhy(key)) { sfx('deny'); return false; } const L = HS.lots[key]; hGrowWhy(key); const fell = HFREE.chk.fell.slice(); for (const r of HFREE.chk.ruin) delete HS.ruins[r]; hPay(hNext(L).c, 'raising the ' + hDef(L).n.toLowerCase()); L.up = 1; L.b = 0; HS.queue.push(key); if (fell.length) hFellAdd(fell, key); sfx('place', 0); hDirty(); return true; }
function hBuilt(key) {
  const L = HS.lots[key]; L.lv++; L.up = 0; L.b = 0; HS.queue = HS.queue.filter(k => k !== key); delete HWORK.told[key];
  hDirty(); hAssign(); hBuiltSeen(key);
  // (6.1, one event, one message: the keep is told by its banner, a building raised a level by its toast if one can come
  // now, and anything else by the line of news. The chronicle has the line each time)
  const fin = 'The ' + hDef(L).n.toLowerCase() + ' is finished.';
  if (L.k === 'keep') { G.banner = { keep: 1, text: hDef(L).n + ' STANDS', sub: HKEEP_SAY[L.lv - 1], t: 0 }; hChron(fin, '#ffd35a'); }   // (the keep is proclaimed, on the scroll)
  else if (L.lv > 1) hTold(fin, '#ffd35a', hDef(L).n, 'raised to level ' + L.lv + ' of ' + HB[L.k].lv.length, HUI.gold, HUI_IC.up);
  else hSay(fin, '#ffd35a');
}
// what is seen and heard of it (and in a friend's game, when the host's town has one more standing: 99-alive.js)
function hBuiltSeen(key) {
  const L = HS.lots[key]; if (L.lv < 2) TOWN.bkey = ''; sfx('craft', 0); hFeelBuilt(key); hConBuilt(key); if (L.k === 'keep') sfx('quest', 0);   // (it settles onto its footings: 59-construct.js. TOWN.bkey: the paths to the doors are laid only to what stands, and hBlockKey reads the same before and after)
  const [rx, ry] = hLotAt(key); hFx('ring', rx, ry - 6, { life: 26, r: 30, col: '#ffd35a' }); hVilCheer(rx);
  // (2.6: a moment of its own. dust off the footings, the hammer's last blow, a bounce, and what it gives floating up)
  for (let i = 0; i < 5; i++) hFx('dust', rx + frand(-14, 14), ry - frand(0, 6), { life: 22 + i * 2 }); sfx('thud', 0); L.bT = TOWN.t;
  { const d = hDef(L), gift = d.beds ? '+' + d.beds + ' beds' : d.cap ? '+' + d.cap + ' room' : hJob(HB[L.k]) ? 'hands wanted' : ''; if (gift) hPopAt(rx, ry - 30, gift, '#ffd35a'); }
}
// (taking a thing down gives back a share of what went into it, half unless the old masters' plans are made, and leaves
// rubble a while: 59-construct.js)
function hRaze(key) {
  const L = HS.lots[key]; if (!L) return; const D = HB[L.k], back = HCOST.map(() => 0), share = hConRefund();
  for (let l = 0; l < L.lv + (L.up ? 1 : 0) && l < D.lv.length; l++) D.lv[l].c.forEach((n, k) => { back[k] += n | 0; });
  HCOST.forEach((r, k) => { HS.stock[r] = min(max(hCap(), HS.stock[r]), HS.stock[r] + floor(back[k] * share)); });
  if (L.wf) L.wf.gone = true; hConRubble(key);
  delete HS.lots[key]; HS.queue = HS.queue.filter(k => k !== key); for (const f of HS.folk) if (f.job === key) hFolkFree(f);
  for (const e of HS.fell) if (e[1] === key) e[1] = 0; hFellWaitSet();   // (its trees stay marked, for nobody in particular)
  hSay('The ' + hDef(L).n.toLowerCase() + ' is taken down.'); sfx('brk', 0); hDirty(); hAssign();   // (5.7: what its card called it)
}
const hFeedCost = () => 2 + HS.fire;
// the wood the fire eats in a day (it is fed half a fuel at a time, hFeedCost a feed): the wood chip and the store say it
const hFireDay = () => HS.fire > 0 ? (1 + .5 * HS.fire) * hFeedCost() * hFuelK() : 0;
function hFireWhy() {
  const N = HFIRE[HS.fire + 1]; if (!N) return 'nothing burns brighter';
  if (N.hall && hHallLv() < N.hall) return 'needs a ' + HB.council.lv[N.hall - 1].n.toLowerCase() + ' in the town';
  if (N.tech && !hTech(N.tech)) return 'the council must learn ' + hTechOf(N.tech).n.toLowerCase() + ' first';
  const lack = hLack(N.c); return lack ? 'not enough ' + lack : '';
}
function hRaiseFire() {
  if (!HS.fire) hBank(true);   // (the first wood goes straight from your pack to the stones)
  if (hFireWhy()) { sfx('deny'); if (!HS.fire) hNarrate('The stones are cold. Six pieces of wood would be enough for a spark.', () => !HS.fire && (HS.pack.wood | 0) + (HS.stock.wood | 0) < 6); return false; }   /* (6.15: not once the six are in hand) */
  hPay(HFIRE[HS.fire + 1].c, 'raising the fire'); HS.fire++; HS.fuel = 1; HS.low = 0; hLandDeepen(); hDirty(); hVilFest();   // (hLandDeepen: and a town from before the land grew deep has its new land from now on. 47-land.js)
  if (HS.fire === BALANCE_CONFIG.vocation.fire) for (const a of HS.army) if (a.u) hSoldierStats(a, a.u);   // (a great fire: the town's soldiers strike the harder from now on, 61-modes.js)
  // the moment plays on a clear screen: the card shuts (so the pointer is not left over the next RAISE), then the surge,
  // the banner and the sound; a deed won now is written under the banner; what is new comes one thing at a time (68-messages.js)
  if (!HCO.as) { if (TOWN.sel === '0p') TOWN.sel = null; if (UI.open === 'town') closeUI(); }   // (raised by a friend: what the host has open stays open)
  hFireSurge();
  if (HS.fire === 1) { HS.come = 200; hNarrate('There. Now it can be seen from the road, and the road is not empty. Someone will come.', () => !HS.folk.length); /* (6.15: not once someone is on the way in) */ hNarrate('Open BUILD' + hKeyAfter('build') + ' and lay a tent out on the land by the fire, wherever you like: a wanderer stays where there is a bed.', () => !Object.keys(HS.lots).length && !TOWN.place && UI.open !== 'town'); }
  // (a deed the fire wins is paid as it is lit, not up to a second later: FIRST LIGHT's wood is in the store before the
  // store is next looked at, so the news never says the store is out of wood for a fire that was just lit. 21-economy.js)
  hDeedsTick();
  return true;
}
// the fire roars up a level: what is seen and heard of it, and its banner (in a friend's game too: 99-alive.js)
function hFireSurge() {
  G.flash = .5; G.flashCol = '255,170,80'; sfx('fire', 0); sfx('shrine', 0); G.shake = max(G.shake, 5); hFx('burst', hMid(), HPLAN.fire - 8, { life: 26 }); hFx('ring', hMid(), HPLAN.fire - 4, { life: 34, r: 60, col: '#ffb04a' });
  if (HS.fire >= 2) hFx('ring', hMid(), HPLAN.fire - 4, { life: 60, r: 40 + 30 * HS.fire, col: '#ffd35a' });   // (the land grows: a ring runs out to where it reaches)
  const opens = hFireOpens(HS.fire);
  G.banner = { keep: 1, text: HS.fire === 1 ? 'THE HEARTH IS LIT' : HFIRE[HS.fire].n, sub: HS.fire === 1 ? 'light is ground you hold. others will see it' : HS.fire > 7 ? 'the town is all it can be. the whole country sees it' : hFireLad().toLowerCase() + '. its light claims ' + hLandWords() + (opens ? '. opens ' + opens : ''), t: 0 };
}

// what a level of the fire lets the town build that it could not before, as words ('' if nothing new)
function hFireOpens(lv) {
  const L = []; for (const k in HB) { const D = HB[k]; if (D.fire === lv && D.lv && D.lv[0] && !D.decor && D.row !== 'x') L.push(D.lv[0].n.toLowerCase()); }
  if (!L.length) return ''; const s = L.slice(0, 4); return (s.length > 1 ? s.slice(0, -1).join(', ') + ' and ' + s[s.length - 1] : s[0]) + (L.length > 4 ? ' and more' : '');
}
// ---------------- who works where ----------------
// (food first: a town that is not fed works at half the pace. Then what is gathered, then what is made of it)
const hWorkOrder = L => HB[L.k].res === 'food' ? 0 : HB[L.k].res ? 1 : 2;
const hWorkKeys = () => Object.keys(HS.lots).filter(k => HS.lots[k].lv > 0 && hJob(HB[HS.lots[k].k])).sort((a, b) => hWorkOrder(HS.lots[a]) - hWorkOrder(HS.lots[b]));
const hWorkers = key => HS.folk.filter(f => f.job === key).length;
const hWant = L => min(hHands(L), L.w === undefined ? hHands(L) : L.w);
function hAssign() {
  const F = HS.folk, keep = hWorkKeep(); for (const f of F) { if (f.draft && hTownDay() > (f.draftDay | 0)) f.draft = 0; if (f.job && !(HS.lots[f.job] && HS.lots[f.job].lv > 0 && hJob(HB[HS.lots[f.job].k]))) { hFolkFree(f); hJobNew(f); } }   // (draft: waiting at the yard to be trained. 6-army.js. A yard gone: its hands go where newcomers go, 92-people.js)
  hJobMeet(F); hJobHome(keep);   // (5.21: someone new goes where the player sends newcomers; those the builders borrowed, or whose draft lapsed, go back to their own yard first: 92-people.js)
  for (const key of hJobOrder()) {   // (in the order the player keeps on the jobs board, TOWN > PEOPLE: 92-people.js)
    const L = HS.lots[key], want = hWant(L), have = F.filter(f => f.job === key);
    while (have.length > want) hJobLetGo(have.pop());   // (5.21: fewer hands asked for: they stand free, and stay free)
    while (have.length < want) { if (F.filter(q => !q.job && !q.out && !q.draft).length <= keep + hOnCall()) break; const f = F.find(q => !q.job && !q.out && !q.post && !q.draft && !q.free && !q.was) || F.find(q => !q.job && !q.out && !q.draft && !q.free && !q.was); if (!f) break; if (f.post) hPostFree(f); f.job = key; f.st = 'start'; f.t = 0; have.push(f); }   // (the yards before the posts: 54-trades.js. Never one the player keeps free, nor the call to arms: 6-army.js hOnCall)
  }
  hJobKeep(keep);   // (while something is going up, so many are kept from their trades to build it, from the bottom of the list: 92-people.js)
  hPostAssign();   // (and whoever is left keeps the posts there are)
}
const hIdle = () => HS.folk.filter(f => !f.job).length;
// how fast a thing goes up now: what the hands at it add up to (the town's people, by day, and the warden if they are by
// it: 52-works.js), the great works' half again on top (46-trees.js)
const hBuildK = () => hCrewK(HWORK.crew, HWORK.wd) * hTreeBuildK();

// ---------------- one tick of the town ----------------
function hearthTick() {
  const S = HS; if (!S) return; TOWN.t++; const day = G.dn > .3; hClaimFix();
  if (S.born === undefined) S.born = worldDays();
  // the fire eats wood out of the store; unfed it burns low
  if (S.fire > 0) {
    S.fuel -= (.5 + .25 * S.fire) * hFuelK() / 36000;   // (hFuelK: how the hearth is played, and an ember-heart hearthstone. 61-modes.js)
    if (S.doused > 0) S.doused--;   // (put out by raiders: it takes a while to coax back)
    else if (S.fuel < .45 && hStockN('wood') >= hFeedCost()) { hOvnNote('wood', -min(S.stock.wood, hFeedCost()), 'the fire'); S.stock.wood = max(0, S.stock.wood - hFeedCost()); S.fuel = min(1, S.fuel + .5); (HU.cmd && hAtHome(HU.cmd.x) ? hSay : hLog)('The fire takes ' + hFeedCost() + ' wood.', '#a89a8a'); }   // (said quietly, and only in the log while you are away: 5.16)
    if (S.fuel <= 0) { S.fuel = 0; if (!S.low) { S.low = 1; hSay('The fire burns low. It needs wood.', '#ff9a8a'); } } else if (S.low && S.fuel > .2) S.low = 0;
  }
  // the first few of the queue go up at once, each while hands are at it: the town's people by day (and by a lamp after
  // dark), the warden by any of it at any hour; not while its ground is being cleared (52-works.js, 91-builders.js)
  hWorkCount(); hBuildTick();
  hOrdersTick();   // (what the forge is making, what is being cut and brewed: 52-works.js)
  hConqTick();   // (a banner going up, the hearthfire surging, what was taken before: 53-conquest.js)
  // work by daylight: what is made waits at the yard until someone carries it in (a workshop takes what it works from the store)
  if (day && !hRaidOn()) for (const key in S.lots) { const L = S.lots[key]; if (L.lv < 1 || !hJob(HB[L.k])) continue; const n = hWorkers(key); if (n) hWorkTick(key, L, n); }
  // mouths (the first three find their own; a beast in the pens eats as it is fed: 19-beasts.js)
  S.eat += max(0, S.folk.length + S.army.length - 3) * 8 * (1 - hThrift()) * hModeK('eat') / 36000;   // (a mill grinds it further. The Last Hearth: hungrier. 61-modes.js)
  while (S.eat >= 1) { S.eat--; if (hStockN('food') >= 1) { hOvnNote('food', -1, 'meals'); S.stock.food = max(0, S.stock.food - 1); S.hungry = 0; } else if (++S.hungry === 7) hSay('There is nothing to eat. Hungry hands work at half the pace (the fields go on as they were).', '#ff9a8a'); }
  if (S.hungry > 40 && S.folk.length > 3) { const f = S.folk.filter(q => !q.out).pop(); if (f) { hFolkLeaves(f, 'hungry'); S.hungry = 12; } }   // (seen to walk out with a bundle: 96-hearts.js)
  // wanderers come to the light
  if (S.fire > 0 && --S.come <= 0) { S.come = round((2400 + ((Math.random() * 2400) | 0)) * hComeK()); if (!S.low && (S.stock.food >= 4 || S.folk.length < 3) && S.hungry < 7) { if (S.folk.length + S.army.length < hBeds()) { hFolkCome(); if (S.folk.length === 1) S.come = 500; } else hFolkTurned(); } }   // (8.11: one who would have come, turned away for want of a bed, is said: 5-folk.js)
  // everyone: the townsfolk, then whoever fights, then you, then what each side wants done
  hDefTick();   // (the bell: 43-defence.js)
  hThreatTick(); hSeenTick();   // (brief 5.19, 5.9: a lone beast, a calm one walked out; what an upgrade looks like. 94-threats.js, 96-seen.js)
  hOvnRun("the folk's work", () => hFolkTick(day && !hRaidOn()));   // (8.9: the night's count, by source: 87-morning.js)
  hSquadsTick(); hUnitsTick(); hWardenTick(); hArmyTick(); hSitesTick(); hOvnRun('the raid', hRaidTick); hOvnRun('squads sent out', hMissionTick); hBeastTick(); hWitchTick(); hEconTick(); hOvnRun("the folk's work", hWorksTick); hOvnRun('the realm', hRealmTick); hVilTick(); hFeelTick(); hOvnRun("the folk's work", hFreeTick); hLifeTick();
  hOvnRun('the outposts', hExploreTick); hModesTick(); hEndTick();   // (the mule, the outposts' carts: 60-explore.js; the camp and the cold: 61-modes.js; blood moons: 62-endgame.js)
  hWeatherTick(); hLandsTick(); hNatureTick();   // (rain, fog, storms, snow: 65-weather.js; swimming: 66-lands.js; the grass, the bushes, the birds: 67-nature.js)
  // something was built, raised or taken down: what can be walked through is read again
  if (TOWN.t % 6 === 0) { const k = hBlockKey(); if (k !== TOWN.bkey) { TOWN.bkey = k; hCountryTown(); hBlocksBuild(); hDoorPaths(); } }
  hTrailTold();   // (the first trail underfoot: 79-trails.js)
  for (let i = TOWN.feed.length - 1; i >= 0; i--) if (++TOWN.feed[i].t > hFeedLife(TOWN.feed[i])) TOWN.feed.splice(i, 1);   // (6.11: a great hint stands longer)
  for (let i = TOWN.pops.length - 1; i >= 0; i--) if (++TOWN.pops[i].t > 70) TOWN.pops.splice(i, 1);
  if (TOWN.report && ++TOWN.report.t > (TOWN.repq.length ? 700 : 1300)) TOWN.report = null;
  if (!TOWN.report && TOWN.repq.length) TOWN.report = TOWN.repq.shift();   // (the next telling, once the last is read)
  if (TOWN.ask) TOWN.ask.t++;
  if (TOWN.t % 600 === 0) { S.days = worldDays(); G.dirty = true; }
}
// one tick of a Hearth world. None of the old game's machinery runs here: the clock and the year, what is said, the town.
function hearthStep() {
  G.time++;
  if (!netGuest() && !(ONLINE.role === 'visitor')) { const dc = traitClock(G.clock) * seasonClock(G.clock) / 36000; G.clock = (G.clock + dc) % 1; G.played += 1 / 60; tickYear(dc); hDayTick(); }
  updateSun();
  tickParts();
  hMsgTick();   // (what is said, and when: 68-messages.js. It holds a banner back, speaks the fire's next words, ages the toasts)
  hFirstHourTick(); hOvnRun('the light', hNodeGrownSweep); hNodeGrownSay();   // (the dock's growth, the first night, rest, the hints, room to build: 69-first-hour.js. 8.9: what a fire raised in the night clears into the store, counted: 87-morning.js)
  if (G.banner) { if (++G.banner.t > 230) G.banner = null; }
  if (G.sayCur) { const s = G.sayCur; s.t++; if (s.t > s.text.length * 1.4 + 190) G.sayCur = null; }
  hOvnTick(); hOvnRun('the town', hearthTick); hCamTick();   // (6.2: the view follows on the game's clock, not the frames drawn: 82-camera.js. 8.9: the night's store counted by source, and the morning's card: 87-morning.js)
  if (G.slowT > 0) G.slowT--;
  if (G.savedNote && ++G.savedNote.t > 120) G.savedNote = null;
  if (WORLD.id && G.dirty && ++G.saveT > (ONLINE.token && WORLD.hearth ? 120 : 3600)) saveWorld(true);
  endTick();
}
// looking down on the field to command (TAB), and back to your own two feet
// (somebody to command: a squad, or the pack. hCmdNone: nobody, and it is said: TAB or Q in a young town, or with every
// soldier away. The view went up all the same, the keys moved it and not the warden, and nothing says which view it is)
const hCmdAny = () => HARMY.q.some((q, i) => q && q.n && hSqCan(i));   // (a squad of yours, or one anyone may order: 99-members.js)
function hCmdNone() { if (hCmdAny()) return false; sfx('deny'); const i = HARMY.q.findIndex(q => q && q.n); if (i >= 0) { hCoWord('The squads take their orders from ' + hSqLeadN(i) + '.', '#ff9a8a'); return true; } hSay(HS.army.length ? 'Nobody here to command: your soldiers are away, or abed.' : 'Nobody to command yet. The drill yard trains soldiers.', '#ff9a8a'); return true; }
function hCmdView(on) {
  if (!onlineCanBuild()) return;
  if (on && hCmdNone()) return;
  const u = HU.cmd; if (on && (!u || u.st === 'down' || HWD.fall)) { sfx('deny'); return; }
  TOWN.cmdv = !!on; TOWN.sel = null; TOWN.razeAsk = null; TOWN.drag = null; TOWN.place = null; TOWN.box = null; HARMY.wheel = null; if (on && u) { TOWN.camX = u.x; TOWN.camY = u.y - 12; } else TOWN.snap = 0; sfx('ui');
}
// the board (M): the map, and the war table one tab over (97-map.js). The day stands still while it is open, so nothing
// is waiting to be cleared when it shuts. M (the dock's MAP, a press on the corner map) opens it on the map; a phone's WAR
// TABLE or a trophy, on the war table (from the map, it turns to it). M again, or Esc, shuts it
function hBoardToggle(tab) {
  if (!onlineCanBuild()) return;
  if (UI.open === 'wartable') { if (tab === 'table' && HWT.tab !== 'table') hBoardTab('table'); else hBoardClose(); return; }
  if (HWD.fall || !HU.cmd) { sfx('deny'); return; }
  closeUI(); TOWN.cmdv = false; HARMY.wheel = null; UI.open = 'wartable'; UI.scroll = 0; hBoardTab(tab);
}
function hTableToggle() { hBoardToggle('table'); }
function hMapToggle() { hBoardToggle('map'); }
// the Hearth's own keys. Everything the warden does with a key is read in the tick (15-warden.js); these open and close things.
function hearthKey(k, e) {
  if (!HS || G.dialog) return false; const open = UI.open;
  if (open === 'hdead') { pressed[k] = false; keys[k] = false; return true; }   // (the end of a life waits for its own buttons: 63-calm.js)
  if (!onlineCanBuild() && (open === 'wartable' || open === 'travel')) { closeUI(); pressed[k] = false; return true; }
  if (!onlineCanBuild() && (HLED_KEY[k] || k === HKEY.map || k === HKEY.realm || k === HKEY.view)) { pressed[k] = false; keys[k] = false; return true; }
  const swap = !open || open === 'town' || open === 'realm';   // (from one book straight to another)
  if (k === HKEY.map && (swap || open === 'wartable')) { hMapToggle(); pressed[k] = false; return true; }
  // (on the board: TAB turns from the map to the war table and back; each page has its own keys)
  if (open === 'wartable') { if (k === 'Escape') { hBoardClose(); hEscShut(); } else if (k === HKEY.board) hBoardTab(HWT.tab === 'table' ? 'map' : 'table'); else if (HWT.tab === 'table') hTableKey(k); else hMapKey(k); pressed[k] = false; return true; }
  if (open === 'travel') { if (k === 'Escape') { hTravelClose(); hEscShut(); } else hTravelKey(k); pressed[k] = false; return true; }   // (the road's board: 49-wayside.js)
  // (the ledger's tabs: B T K F U J, and L for the town's people. A key opens its tab, or shuts it if it is the one open.
  // F is a tab's key on a keyboard; a phone's USE still sends it as the use key, and never comes this way)
  { const tab = HLED_KEY[k]; if (tab && swap) { if (k === HKEY.people) hLedger('town', open === 'town' && HLED.tab === 'town' && HLED.sec.town === 'people' ? undefined : 'people'); else hLedger(tab); pressed[k] = false; keys[k] = false; return true; } }
  if (k === HKEY.turn && !open && TOWN.place && hConTurn()) { pressed[k] = false; return true; }   // (a building in hand turns about: 59-construct.js)
  if (k === HKEY.realm && hRealmOn() && swap) { hRealmOpen(); pressed[k] = false; return true; }
  if (k === HKEY.view) { if (!open) hCmdView(!TOWN.cmdv); pressed[k] = false; return true; }
  // (a panel is open: Escape shuts it here, and that is all the press does (6.12: 83-holds.js); P shuts it the old way,
  // the sound key still works, and nothing else is anyone's)
  if (open) { if (k === 'Escape') { closeUI(); sfx('ui'); hEscShut(); pressed[k] = false; return true; } if (k === 'KeyP' || k === 'KeyO') return false; pressed[k] = false; return true; }
  if (k === 'Escape') {
    if (TOWN.ask && TOWN.ask.esc) { const f = TOWN.ask.esc; TOWN.ask = null; f(); hEscShut(); pressed[k] = false; return true; }   // (a question up answers first: a brazier asked about stays in hand, 8.6)
    if (TOWN.place) { TOWN.place = null; sfx('ui'); hEscShut(); pressed[k] = false; return true; }
    if (HARMY.wheel) { hWheelClose(true); hEscShut(); pressed[k] = false; return true; }
    if (TOWN.cmdv) { hCmdView(false); hEscShut(); pressed[k] = false; return true; }
    if (TOWN.sel) { TOWN.sel = null; TOWN.razeAsk = null; sfx('ui'); hEscShut(); pressed[k] = false; return true; }
    if (hEscStray()) { pressed[k] = false; return true; }   // (6.12: a second press just after something was shut is a stray: no pause menu)
    return false;
  }
  if (k === 'KeyP' && ONLINE.token && WORLD.hearth && ['owner', 'host'].includes(ONLINE.role)) {
    onlineHost(); pressed[k] = false; return true;
  }
  if (onlineCanBuild() && hArmyKey(k)) return true;
  if (k === 'KeyP' || k === 'KeyO') return false;
  return true;   // (W A S D, SPACE, E, H, G...: the tick reads them. None of the old game's keys mean anything here)
}
// the way to a place from the fire, in a word or two
function hWay(x, y) {
  const dx = x - hMid(), dy = y - 184, d = hypot(dx, dy), a = atan2(dy, dx), k = ((round(a / (PI / 4)) % 8) + 8) % 8;
  return (d < 700 ? 'a short way ' : d < 1500 ? '' : 'far ') + ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'][k];
}
// (what to do next, while the town is young: hGoal, 93-goals.js)
