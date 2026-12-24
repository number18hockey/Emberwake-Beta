// ============================================================
//  THE HEARTH: the upgrade trees. What the council can learn (HTECH, 21-economy.js), drawn as three trees, one page
//  each under UPGRADES (35-ledger.js), read left to right:
//    SETTLEMENT & ECONOMY    tools, stores, streets, walls, the hands in every yard, the town's charter and its works
//    WARBAND & TACTICS       maps and roads, musters and drill, how a squad stands, its banners, siege craft, its captains
//    FORGING & CRAFT         the forge and its metals, salves and fire pots, the beasts of the kennel (with spells on, 28-witch.js
//                            HSPELL_ON, FORGING & WITCHCRAFT: the runes, the paths of the craft, what can be bound)
//  Four columns in each, one for each tier of the town past a camp (45-tiers.js): what is in the first can be learned
//  once the town is a hamlet, in the fourth once it is a citadel. A line joins a thing to what must be learned before
//  it (a forked line: either will do). Two things in a pair marked OR are a choice: the town can hold to one of them
//  only, and learning the other puts the first aside (it is paid for and learned again, as anything else is). A few
//  want a stronghold of a kind taken first (won: its rank, 41-castles.js), and say so.
//  Every tech keeps its own id, and what each does is asked for where it is done (hTech('...')): the old eighteen where
//  they always were; the new ones here (hTree*), and at the places listed beside each.
//  tb: which tree. tr: its row (0 to 4) in its column, the column being its tier. alt: the other half of its pair.
//  ds: what it does, short, for the face of its card. hBookCouncil (21-economy.js) still draws the old eighteen in
//  three lists, and is kept.
// ============================================================
const HTREE = [{ id: 'town', n: 'SETTLEMENT & ECONOMY', s: 'SETTLEMENT', ic: () => HUI_IC.hammer, col: '#e0b860' },
  { id: 'war', n: 'WARBAND & TACTICS', s: 'WARBAND', ic: () => HUI_IC.sword, col: '#d9734f' },
  { id: 'craft', n: HSPELL_ON ? 'FORGING & WITCHCRAFT' : 'FORGING & CRAFT', s: HSPELL_ON ? 'FORGE & WITCH' : 'FORGE & CRAFT', ic: () => HUI_IC.anvil, col: '#b48cf2' }];
// where each of the old eighteen goes, and its face
const HTREE_AT = {
  axes: [0, 0, 'woodcutters +20%'], plough: [0, 1, 'fields +20%'], saws: [0, 2, 'planks +33%'], lamps: [0, 3, 'wanderers +33%'], packs: [0, 4, 'your pack +50%'],
  granary: [0, 1, 'stores +25%'], chisels: [0, 2, 'blocks +33%'], cobbles: [0, 3, 'folk +33% faster'], charter: [0, 1, '+2 beds a home'], tools: [0, 0, 'every yard +20%'], guilds: [0, 0, '+1 hand a yard'],
  maps: [1, 0, 'the country mapped'], roads: [1, 0, 'parties +33% pace'],
  steel: [2, 0, 'tempers steel'], seams: [2, 1, 'ore +25%, crystal'], relicl: [2, 2, 'twice the relics'], crystal: [2, 1, 'crystal, any tools'], sun: [2, 1, 'the last fire']
};
for (const id in HTREE_AT) { const T = hTechOf(id), A = HTREE_AT[id]; if (T) Object.assign(T, { tb: A[0], tr: A[1], ds: A[2] }); }
// the new ones (each one's effect: where it is named)
HTECH.push(
  // SETTLEMENT & ECONOMY
  { id: 'fairs', tb: 0, tier: 3, tr: 3, alt: 'tithe', n: 'MARKET FAIRS', d: 'wanderers come half again as often, and the market trades half again as fast', ds: 'market +50%', c: hC({ planks: 40, blocks: 20, steel: 6 }) },   // (21-economy.js: hComeK, hWorkK)
  { id: 'tithe', tb: 0, tier: 3, tr: 4, alt: 'fairs', n: 'TITHE BARNS', d: 'the town eats a fifth less, and every store holds a fifth more', ds: 'food -20%, room +20%', c: hC({ planks: 40, blocks: 30, steel: 6 }) },   // (36-buildings.js: hThrift; 1-hearth.js: hCap)
  { id: 'masons', tb: 0, tier: 3, tr: 2, req: 'chisels', n: 'MASTER MASONS', d: "the town's gates and walls take half again as much to break", ds: 'gates, walls +50%', c: hC({ blocks: 60, iron: 20, steel: 8 }) },   // (7-raids.js: hGateHurt)
  { id: 'works', tb: 0, tier: 4, tr: 2, req: 'masons', n: 'GREAT WORKS', d: 'every building goes up half again as fast', ds: 'building +50% pace', c: hC({ planks: 60, blocks: 60, steel: 20, relics: 2 }) },   // (1-hearth.js: hBuildK)
  // WARBAND & TACTICS
  { id: 'muster', tb: 1, tier: 1, tr: 1, n: 'MUSTER ROLLS', d: 'every barracks has room for two more', ds: '+2 under arms', c: hC({ wood: 40, food: 30, iron: 6 }) },   // (6-army.js: hArmyCap)
  { id: 'drill', tb: 1, tier: 1, tr: 2, n: 'DRILL SERGEANTS', d: 'a squad is drilled a third faster', ds: 'drill +33% faster', c: hC({ wood: 30, iron: 10 }) },   // (6-army.js: hDrillDays)
  { id: 'shield', tb: 1, tier: 2, tr: 2, req: 'drill', alt: 'skirm', n: 'SHIELD WALL', d: 'a squad standing in a line or a ring takes a fifth less from blows and arrows', ds: 'line, ring -20% harm', c: hC({ planks: 20, iron: 20 }) },   // (12-units.js: hHit)
  { id: 'skirm', tb: 1, tier: 2, tr: 3, req: 'drill', alt: 'shield', n: 'SKIRMISHERS', d: 'a squad in loose order moves a fifth faster, and your bows reach a fifth further', ds: 'loose, bows +20%', c: hC({ planks: 20, iron: 20 }) },   // (12-units.js: hMove; 16-squads.js: hSquadMove; 6-army.js: hSoldierStats)
  { id: 'ram', tb: 1, tier: 2, tr: 1, won: 2, n: 'SIEGE CRAFT', d: "your people break a stronghold's gate twice as fast, and so does a ram from the saw pit: you have seen how a fort's gate is made", ds: 'breaks gates x2', c: hC({ planks: 40, blocks: 10, iron: 30 }) },   // (41-castles.js: hCastleGateHurt)
  { id: 'banners', tb: 1, tier: 3, tr: 0, n: 'WAR BANNERS', d: 'every squad marches under its own banner: its soldiers stand their ground longer, and steady again sooner when they are shaken', ds: 'steadier soldiers', c: hC({ planks: 30, food: 40, steel: 4 }) },   // (6-army.js: hSoldierStats)
  { id: 'mantlet', tb: 1, tier: 3, tr: 1, req: 'ram', n: 'MANTLETS', d: "the bows on a stronghold's towers and walls do a third less to your soldiers", ds: 'tower arrows -33%', c: hC({ planks: 50, iron: 20, steel: 6 }) },   // (12-units.js: hHit)
  { id: 'veteran', tb: 1, tier: 3, tr: 2, req: ['shield', 'skirm'], n: 'VETERAN CAPTAINS', d: 'a new soldier leaves the yard a soldier, not a recruit', ds: 'start a rank up', c: hC({ planks: 30, food: 60, steel: 8 }) },   // (6-army.js: hTrain)
  { id: 'ladders', tb: 1, tier: 4, tr: 1, req: 'mantlet', n: 'SCALING LADDERS', d: "your soldiers go up a stronghold's towers twice as fast, from inside its walls or up a ladder from the saw pit: the bows on them are silenced sooner", ds: 'towers taken x2', c: hC({ planks: 60, iron: 30, steel: 12 }) },   // (41-castles.js: hCastleBows)
  { id: 'elite', tb: 1, tier: 4, tr: 2, req: 'veteran', n: 'HOUSECARLS', d: 'every soldier is chosen, fed and armed as a lord\'s own: a fifth more life', ds: 'soldiers +20% life', c: hC({ steel: 30, food: 80, relics: 2 }) },   // (6-army.js: hSoldierStats)
  // FORGING & WITCHCRAFT
  { id: 'bellows', tb: 2, tier: 1, tr: 0, n: 'GREAT BELLOWS', d: 'the forge works a third faster', ds: 'the forge +33%', c: hC({ wood: 30, stone: 20, iron: 8 }) },   // (21-economy.js: hWorkK)
  { id: 'herbal', tb: 2, tier: 1, tr: 2, n: 'HEDGE WITCHERY', d: 'essence fills a third faster', ds: 'essence +33%', c: hC({ wood: 20, food: 30, ember: 4 }) },   // (28-witch.js: the essence's tick)
  { id: 'runes', tb: 2, tier: 2, tr: 2, req: 'herbal', n: 'RUNECARVING', d: "runes cut on your arms and on your soldiers' are a third stronger", ds: 'runes +33%', c: hC({ blocks: 20, iron: 10, ember: 12 }) },   // (36-buildings.js: hRuneK)
  { id: 'ember', tb: 2, tier: 3, tr: 0, req: 'steel', n: 'EMBER-FORGING', d: 'ember arms and ember plate can be forged from a high beacon on, not only at the undying fire', ds: 'ember arms sooner', c: hC({ blocks: 20, steel: 15, ember: 30 }) },   // (6-army.js: hArmsWhy)
  { id: 'hexes', tb: 2, tier: 3, tr: 3, req: 'runes', alt: 'stars', n: 'BLOOD AND BONE', d: 'hexes and curses cost a third less, and come round a third sooner', ds: 'hexes -33%', c: hC({ blocks: 20, steel: 6, ember: 25 }) },   // (28-witch.js: hSpellCost, hSpellCd)
  { id: 'stars', tb: 2, tier: 3, tr: 4, req: 'runes', alt: 'hexes', n: 'STAR AND STORM', d: 'arcane and elemental spells cost a third less, and come round a third sooner', ds: 'arcane -33%', c: hC({ blocks: 20, steel: 6, ember: 25 }) },
  { id: 'bind', tb: 2, tier: 4, tr: 3, req: ['hexes', 'stars'], n: 'BINDING CIRCLES', d: 'your familiar and your tamed beasts are a quarter stronger', ds: 'bound beasts +25%', c: hC({ ember: 40, crystal: 4, relics: 2 }) }   // (30-bestiary.js, 19-beasts.js)
);
// (no spells, runes or familiars now: 28-witch.js HSPELL_ON. What the council learned for them it learns for what a warden
// does carry and keep, salves, fire pots and tamed beasts, in the same places and at the same prices: BALANCE_CONFIG.herbs.
// A town that has learned one of them keeps it)
const HTREE_PLAIN = {
  herbal: ['HERB LORE', 'a salve mends a third more', 'salves +33%'],   // (36-buildings.js: hSalveMend)
  runes: ['PITCH AND RESIN', 'a fire pot catches whoever stands a third further off, and they burn half again as long', 'fire pots +33% wide'],   // (12-units.js: hFireBurst)
  hexes: ['SHARDS IN THE CLAY', 'a fire pot strikes half again as hard', 'fire pots +50%'],
  stars: ['TWO TO A FIRING', 'fire pots are made two at a time for the price of one, and you carry twice as many', 'twice the fire pots'],   // (8-panels.js: hPotMax, hArmsList)
  bind: ['THE BEAST-BOND', 'your tamed beasts are a quarter stronger', 'beasts +25%']   // (19-beasts.js)
};
if (!HSPELL_ON) for (const id in HTREE_PLAIN) { const [n, d, ds] = HTREE_PLAIN[id]; Object.assign(hTechOf(id), { n, d, ds }); }
// what must be learned first: none, one, or any one of a few
const hTechReqs = T => !T.req ? [] : Array.isArray(T.req) ? T.req : [T.req];

// ---------------- what the new ones do (asked for where it is done) ----------------
const hTreeComeK = () => hTech('fairs') ? .67 : 1;
const hTreeCapK = () => hTech('tithe') ? 1.2 : 1;
const hTreeThrift = () => hTech('tithe') ? .2 : 0;
const hTreeGateK = () => (hTech('masons') ? 1.5 : 1) * hRareK('gate');   // (runestone wards: 60-explore.js)
const hTreeBuildK = () => (hTech('works') ? 1.5 : 1) * hRareK('build') * hModeK('build');   // (heartwood beams: 60-explore.js; the Realm Builder: 61-modes.js)
const hTreeArmy = n => hTech('muster') ? 2 * n : 0;   // (n: how many barracks)
const hTreeDrillK = () => hTech('drill') ? 1.33 : 1;
const hTreeGearK = () => (hTech('elite') ? 1 : 0) + (hTech('skirm') ? 2 : 0) + (hTech('banners') ? 4 : 0);   // (in a soldier's gear key: their stats are worked out again when it changes)
const hTreeEssK = () => hTech('herbal') ? 1.33 : 1;
const hTreeSalveK = () => !HSPELL_ON && hTech('herbal') ? BALANCE_CONFIG.herbs.salve : 1;
// a fire pot of yours (a: whose): how much wider it catches, longer it burns and harder it strikes
const hTreePot = (a, id, k) => !HSPELL_ON && !!a && a.team === 0 && hTech(id) ? BALANCE_CONFIG.herbs[k] : 1;
const hTreePotN = () => !HSPELL_ON && hTech('stars') ? BALANCE_CONFIG.herbs.two : 1;
const hTreeBindK = () => hTech('bind') ? 1.25 : 1;   // (a beast's stats are worked out again when it changes: 19-beasts.js)
// how high the fire must be for ember arms and plate: the undying fire, or a high beacon once ember-forging is known
const hTreeArmsFire = T => T.fire && T.fire >= 6 && hTech('ember') ? 5 : T.fire;
// a blow or an arrow on one of yours: in a shield wall, or under a stronghold's bows with mantlets up
function hTreeHitK(a, v) {
  if (v.team !== 0) return 1; let k = 1;
  if (hTech('shield') && v.sq && v.sq.team === 0 && (v.sq.form === 'line' || v.sq.form === 'ring')) k *= .8;
  if (a && a.tower === 1 && hTech('mantlet')) k *= .67;
  return k;
}
const hTreePaceK = u => u.sq && u.sq.team === 0 && u.sq.form === 'loose' && hTech('skirm') ? 1.2 : 1;
const hTreeSqPaceK = q => q.team === 0 && q.form === 'loose' && hTech('skirm') ? 1.2 : 1;
const hTreeRamK = u => u && u.team === 0 && hTech('ram') ? 2 : 1;
const hTreeStorm = () => hTech('ladders') ? 12 : 6;   // (how fast a tower of a stronghold is stormed, a step at a time: 84 takes it)
const hTreeSpellK = D => (D.p === 'hex' && hTech('hexes')) || (D.p === 'arc' && hTech('stars')) ? .67 : 1;

// ---------------- the pages ----------------
// the three trees as the parts of UPGRADES: their whole names where the window has room for them, and short ones where not
function hTreeSecs() {
  const room = min(VS.uw - 10, 500) - 16, full = HTREE.reduce((a, B) => a + textW(B.n) + 15, 0) <= room;
  return HTREE.map(B => [B.id, full ? B.n : B.s, B.ic()]);
}
// UPGRADES: the council at the top; under it the tree of the part chosen, its four columns under the tiers that open them
function hLedTrees(c, x, y, w, h, sec) {
  const b = max(0, HTREE.findIndex(q => q.id === sec)), B = HTREE[b], list = HTECH.filter(T => T.tb === b), lv = hTierLv();
  hTreeCouncil(c, x, y, w); const top = y + 24, gap = w < 400 ? 4 : 8, cw = floor((w - 3 * gap) / 4), rows = 5, rh = floor((h - 38) / rows), ch = rh - 7, gy = top + 14;
  const at = T => [x + (T.tier - 1) * (cw + gap), gy + T.tr * rh];
  // the columns' heads: the tier that opens each
  for (let k = 1; k <= 4; k++) {
    const cx = x + (k - 1) * (cw + gap), open = lv >= k + 1, T = HTIER[k + 1], s = T.n, over = inR(cx, top, cw, 11);
    c.fillStyle = open ? 'rgba(255,211,90,.07)' : 'rgba(0,0,0,.18)'; c.fillRect(cx, top, cw, 11); c.fillStyle = open ? B.col : HUI.ir[4]; c.fillRect(cx, top + 10, cw, 1);
    c.drawImage(open ? hTierIc(k + 1) : HUI_IC.lock, cx + 3, top + 2); hTextFit(c, s, cx + 14, top + 2, cw - 16, open ? HUI.gold : HUI.mute);
    if (!open) { c.fillStyle = 'rgba(13,10,20,.28)'; c.fillRect(cx, gy - 2, cw, rows * rh); }
    if (over) TOWN.tip = [['WHAT ' + hNmA(T.n) + ' CAN LEARN', open ? HUI.gold : HUI.dim, hTierIc(k + 1)], [open ? 'Hearthhold is one: all of it is open to the council' : 'the town must be a ' + T.n.toLowerCase() + ' first (' + hTierDone(k + 1) + ' of ' + T.need.length + ' done)', open ? HUI.good : HUI.bad], ...(open ? [] : [[(mobileDevice ? 'touch' : 'click') + ': what it wants, in QUESTS', HUI.mute]])];
    if (!open) hit(cx, top, cw, 11, () => hLedger('quests', 'tiers'), false, 'btn:tree tier ' + k);
  }
  // the lines from what must come first, behind the cards: lit once it is learned
  const links = [], used = new Set();
  for (const T of list) for (const id of hTechReqs(T)) {
    const R = hTechOf(id); if (!R) continue; const [tx, ty] = at(T), lit = hTech(id), col = lit ? B.col : HUI.ir[5], dk = lit ? HUI.br[2] : HUI.ir[2], y1 = ty + (ch >> 1);
    if (R.tb !== b) {   // (from another tree: a sign of it in its own column on this row, where that is free (hTreeLink), and a line from it; where not, a tag at the card's left edge. Either way named in the card's tip)
      const slot = R.tier + ':' + T.tr, free = R.tier < T.tier && !used.has(slot) && !list.some(Q => Q.tr === T.tr && Q.tier >= R.tier && Q.tier < T.tier), x0 = free ? x + (R.tier - 1) * (cw + gap) + cw : tx - gap;
      if (free) { used.add(slot); links.push([x0 - cw, ty, R, T]); }
      c.fillStyle = dk; c.fillRect(x0, y1 - 1, tx - x0, 3); c.fillStyle = col; c.fillRect(x0, y1, tx - x0, 1); continue;
    }
    const [rx, ry] = at(R), x0 = rx + cw, y0 = ry + (ch >> 1), mx = x0 + (gap >> 1);
    c.fillStyle = dk; c.fillRect(x0, y0 - 1, mx - x0 + 1, 3); c.fillRect(mx - 1, min(y0, y1) - 1, 3, abs(y1 - y0) + 3); c.fillRect(mx, y1 - 1, tx - mx, 3);
    c.fillStyle = col; c.fillRect(x0, y0, mx - x0, 1); c.fillRect(mx, min(y0, y1), 1, abs(y1 - y0) + 1); c.fillRect(mx, y1, tx - mx, 1);
  }
  for (const T of list) hTreeCard(c, ...at(T), cw - (T.alt ? 4 : 0), ch, T, B);
  for (const [lx, ly, R, T] of links) hTreeLink(c, lx, ly, cw, ch, R, T);
  // a pair to choose between: a bracket down their right edges, and OR on it
  for (const T of list) {
    if (!T.alt || T.tr > hTechOf(T.alt).tr) continue; const [tx, ty] = at(T), [, ay] = at(hTechOf(T.alt)), bx = tx + cw - 2, y0 = ty + 4, y1 = ay + ch - 4, my = (ty + ch + ay) >> 1;
    c.fillStyle = HUI.br[2]; c.fillRect(bx, y0, 3, y1 - y0); c.fillStyle = '#c58cf2'; c.fillRect(bx + 1, y0, 1, y1 - y0);
    const ow = textW('OR') + 6; hPlate(c, bx - ow + 3, my - 5, ow, 10, 'inset'); drawText(c, 'OR', bx - ow + 6, my - 3, '#c58cf2');
  }
}
// a sign in one tree of what one of its things wants learned first in another (STEEL TOOLS, after STEELMAKING): not a
// card of this tree, so in a dotted frame, with the other tree's mark, the thing's name and whether it is learned. A
// touch or a click goes to that tree
function hTreeLink(c, x, y, w, h, R, T) {
  const O = HTREE[R.tb], lit = hTech(R.id), shut = !lit && hTierLv() < R.tier + 1, hv = inR(x, y, w, h), col = lit ? O.col : HUI.ir[5];
  if (shut) c.globalAlpha = .5;
  c.fillStyle = hv ? 'rgba(255,236,200,.06)' : 'rgba(13,10,20,.3)'; c.fillRect(x, y, w, h);
  c.fillStyle = col; for (let i = 0; i < w; i += 3) { c.fillRect(x + i, y, 1, 1); c.fillRect(x + i, y + h - 1, 1, 1); } for (let i = 0; i < h; i += 3) { c.fillRect(x, y + i, 1, 1); c.fillRect(x + w - 1, y + i, 1, 1); }
  c.drawImage(O.ic(), x + 4, y + 3); hTreeText(c, R.n, x + 14, y + 3, w - 18, lit ? HUI.gold : HUI.mute, false);
  // (where it is: the tree's whole name on two lines on a tall card, or its short one where one line must do)
  const spare = h >= 39, where = 'in ' + O.n.toLowerCase(), wd = spare || textW(where) <= w - 8 ? where : 'in ' + O.s.toLowerCase();
  if (h >= 22) hTreeText(c, wd, x + 5, y + 12, w - 8, HUI.dim, spare && hTreeTwo(wd, w - 8));
  if (h >= 30) hTreeText(c, lit ? 'learned' : (mobileDevice ? 'touch' : 'click') + ': go to it', x + 5, y + h - 10, w - 8, lit ? HUI.good : HUI.mute, false);
  c.globalAlpha = 1;
  if (hv) TOWN.tip = [[R.n, lit ? HUI.gold : O.col, O.ic()], ['in the tree of ' + O.n.toLowerCase() + ': ' + T.n.toLowerCase() + ' wants it learned first', HUI.paper], [lit ? 'learned' : 'not learned yet', lit ? HUI.good : HUI.dim], [(mobileDevice ? 'touch' : 'click') + ': go to that tree', HUI.mute]];
  hit(x, y, w, h, () => hLedger('upgrades', O.id), false, 'btn:tree link ' + R.id);
}
// the council's state, in a strip: what it is learning and how long it has to go, or that it sits idle, or has no hall
function hTreeCouncil(c, x, y, w) {
  const S = HS, hl = hHallLv(), R = S.res, T0 = R && hTechOf(R.id), teal = '#8ff5e6'; hPlate(c, x, y, w, 20, 'inset'); c.drawImage(HUI_IC.flask, x + 5, y + 6);
  if (T0) { textS(c, touchFitLabel('LEARNING: ' + T0.n, w * .5), x + 16, y + 3, teal); const s = hDoneWord((1 - R.p) * hResearchDays(T0)); drawText(c, s, x + w - 5 - textW(s), y + 3, HUI.dim); hBar(c, x + 16, y + 13, w - 22, 3, R.p, teal, { shine: 1, ticks: 10 }); }
  else if (!hl && hEarlyCouncil(c, x, y, w)) { }   // (5.9: the elders at the fire, while they have something to learn: 96-seen.js)
  else if (!hl) { textS(c, 'THE COUNCIL HAS NOWHERE TO MEET', x + 16, y + 3, HUI.mute); hTextFit(c, 'Raise a moot hall (a ' + HFIRE[3].n.toLowerCase() + ' first): then choose here what it learns.', x + 16, y + 12, w - 22, HUI.paper); }
  else {
    textS(c, 'THE COUNCIL SITS IDLE', x + 16, y + 3, HUI.gold); const [say, col] = hCouncilIdle(); hTextFit(c, say, x + 16, y + 12, w - 22, col);   // (5.10: the same words as its card, with the true reason: 92-people.js)
    if (textW(say) > w - 22 && inR(x, y, w, 20)) TOWN.tip = [['THE COUNCIL SITS IDLE', HUI.gold, HUI_IC.flask], ...wrapText(say, 200).map(l => [l, col])];   // (on a narrow screen the whole of it, under the pointer)
  }
}
// a line of a card's text, w across: as it is, or a little smaller; or, where the card has room (two), on two lines, each
// made smaller or cut if it must be; else cut. hTreeTwo: whether it wants two lines
const hTreeTwo = (s, w) => w / textW(s) < .8 && hWordWrap(s, w).length > 1;
function hTreeText(c, s, x, y, w, col, two) {
  if (textHushed(String(s), col)) return;   // (the whole of it, or none: '+20%' is nothing without what it is of)
  const fit = (l, ly, lo) => { const k = min(1, w / textW(l)); drawText(c, k >= lo ? l : touchFitLabel(l, w), x, ly + (k < 1 && k >= lo ? 1 : 0), col, k >= lo ? k : 1); };
  if (!two) { fit(s, y, .8); return; }
  hTreeRows(s, w).forEach((l, i) => fit(l, y + i * 9, hShrinkCard()));
}
// (its two lines, and whether they, or one, hold the whole of it)
const hTreeRows = (s, w) => { const L = hWordWrap(s, w); return L.length > 2 ? [L[0], L.slice(1).join(' ').replace(/- /g, '-')] : L; };
const hTreeHolds = (s, w, two) => w / textW(s) >= .8 || two && hTreeRows(s, w).every(l => w / textW(l) >= hShrinkCard());
// a price in words, for a tip: '30 wood, 10 stone'
const hTreeCostWords = c => HCOST.map((r, k) => { const n = (c && c[k]) | 0; return n ? n + ' ' + r : ''; }).filter(Boolean).join(', ') || 'nothing';
// why not yet, as short as the face of a card wants it: what must come first, after 'after' (the lines show which, and
// the tip says it all); anything else as it is
function hTreeWhyFace(T, why) {
  if (!why.startsWith('learn ')) return why;
  const rq = hTechReqs(T).filter(id => !hTech(id) && hTechOf(id)); return !rq.length ? why : rq.length > 1 ? 'after either one' : 'after ' + hTechOf(rq[0]).n.toLowerCase();
}
// one card: its name and what it does, and its price, or how far along it is, or why not yet
function hTreeCard(c, x, y, w, h, T, B) {
  const S = HS, R = S.res, done = hTech(T.id), now = R && R.id === T.id, why = hResearchWhy(T), can = !why, hv = inR(x, y, w, h), A = T.alt && hTechOf(T.alt), other = A && hTech(A.id), shut = !done && !now && hTierLv() < T.tier + 1 && !hEarlyOk(T);   // (5.9: what the elders learn at the fire is open before its tier: 96-seen.js)
  if (shut) c.globalAlpha = .75;   // (paler than one that is open, and its name can still be read: tests/hearth/plain.py)
  hPlate(c, x, y, w, h, 'inset');
  c.fillStyle = done ? 'rgba(255,211,90,.14)' : now ? 'rgba(143,245,230,.12)' : other ? 'rgba(197,140,242,.07)' : can && hv ? 'rgba(255,236,200,.1)' : 'rgba(0,0,0,0)'; c.fillRect(x + 1, y + 1, w - 2, h - 2);
  c.fillStyle = done ? HUI.gold : now ? '#8ff5e6' : can ? B.col : other ? '#c58cf2' : HUI.ir[4]; c.fillRect(x, y, 2, h);
  const nc = done ? HUI.gold : now ? '#8ff5e6' : shut || (why && why !== 'the council is busy' && !why.startsWith('not enough')) ? HUI.dim : HUI.text, room = w - 18, k = min(1, room / textW(T.n)), fit = k >= hShrinkCard();
  // (a name too long for its card: on a tall card, two lines. On a short one that has a second line, two as well, where
  // they hold it, in place of what it does: the name is what is read, and the tip has the rest. Else cut)
  let dy = 0, nm2 = false;
  const two2 = L => { let best = null; for (let i = 1; i < L.length; i++) { const P = [L.slice(0, i), L.slice(i)].map(q => q.join(' ').replace(/- /g, '-')), m = max(textW(P[0]), textW(P[1])); if (!best || m < best[1]) best = [P, m]; } return best ? best[0] : L; };   // (on two lines: split where the longer of the two is shortest)
  // (three words that each want a line: on two where the two hold them, or the card has no fifth line; else, and on a very tall card, on three)
  const w0 = fit ? [] : hWordWrap(T.n, room), t2 = w0.length > 2 ? two2(w0) : w0, ln = w0.length > 2 && (h < 48 || (h < 58 && t2.every(l => room / textW(l) >= hShrinkCard()))) ? t2 : w0;
  if (fit) drawText(c, T.n, x + 5, y + 3 + (k < 1 ? 1 : 0), nc, k);
  else if (h >= 40 || (h >= 22 && ln.length === 2 && ln.every(l => room / textW(l) >= hShrinkCard()))) {
    ln.forEach((l, i) => { const kl = min(1, room / textW(l)); drawText(c, kl >= hShrinkCard() ? l : touchFitLabel(l, room), x + 5, y + 3 + i * 9 + (kl < 1 && kl >= hShrinkCard() ? 1 : 0), nc, kl >= hShrinkCard() ? kl : 1); }); dy = (ln.length - 1) * 9; nm2 = h < 40;
  }
  else hTextFit(c, T.n, x + 5, y + 3, room, nc);
  if (done) c.drawImage(HUI_IC.tick, x + w - 9, y + 4); else if (now) c.drawImage(HUI_IC.flask, x + w - 11, y + 2); else if (shut || why.startsWith('learn ') || why.startsWith('needs')) c.drawImage(HUI_IC.lock, x + w - 9, y + 3);
  // (a tall card has lines to spare: one for what it does, if that will not go on one line, and one for the line at its
  // foot, which then starts a line higher)
  let spare = floor((h - 3) / 9) - 3 - dy / 9;
  if (h >= 22 && !nm2) { const ds = T.ds || T.d, two = spare > 0 && hTreeTwo(ds, w - 8); if (hTreeHolds(ds, w - 8, two)) { hTreeText(c, ds, x + 5, y + 12 + dy, w - 8, done ? HUI.good : HUI.dim, two); if (two) spare--; } }   // (what it does: the whole of it or none, and then the tip has it. Never cut short)
  if (h >= 30) {
    // (shorter: what it says where the whole of it would be cut, each in its turn, as a pair's own bracket shows what the other is)
    const ly = y + h - 10, foot = (s, col, ...shorter) => { for (const t of shorter) { if (hTreeHolds(s, w - 8, spare > 0)) break; if (t) s = t; } const two = spare > 0 && hTreeTwo(s, w - 8); hTreeText(c, s, x + 5, two ? ly - 9 : ly, w - 8, col, two); };
    if (now) hBar(c, x + 5, ly + 2, w - 10, 3, R.p, '#8ff5e6', { shine: 1 });
    else if (done) foot(other === false && A ? 'chosen over ' + A.n.toLowerCase() : 'learned', HUI.gold, other === false && A ? 'chosen' : null);
    else if (other) foot('chose ' + A.n.toLowerCase() + ' instead', '#c58cf2', 'chose the other', 'not chosen');
    else if (!shut && why && !why.startsWith('not enough') && why !== 'the council is busy') { const f = hTreeWhyFace(T, why); foot(f, HUI.bad, f.replace(/^needs /, ''), 'not yet'); }   // (by the lock, in red: what is missing, without 'needs'; the tip says it whole)
    else if (!shut) hCostRow(c, T.c, x + 5, ly, false);
  }
  c.globalAlpha = 1;
  if (hv) {
    const rq = hTechReqs(T).map(id => hTechOf(id)).filter(Boolean), tip = [[T.n, done ? HUI.gold : '#8ff5e6', HUI_IC.flask], [(fit ? '' : T.n + ': ') + T.d, HUI.paper, null, 1], ...hSeenTip(T)];   // (the one line that is shown: what it does, since the card has its name; that too where the card had no room for it. 5.9: what it does here, and what you will see: 96-seen.js)
    if (rq.length) tip.push(['after ' + rq.map(q => q.n.toLowerCase() + (q.tb !== T.tb ? ' (' + HTREE[q.tb].s.toLowerCase() + ')' : '')).join(' or '), rq.some(q => hTech(q.id)) ? HUI.good : HUI.dim]);
    if (T.won) tip.push([(T.won >= 3 ? 'a castle' : T.won >= 2 ? 'a fort' : 'a stronghold') + ' taken first', hTrophyTop() >= T.won ? HUI.good : HUI.dim]);
    if (A) tip.push([other ? 'the town chose ' + A.n.toLowerCase() + ': learning this puts it aside' : 'a choice: this, or ' + A.n.toLowerCase() + ', not both', '#c58cf2']);
    tip.push([done ? 'learned' : now ? 'being learned now' : 'takes ' + r1(hResearchDays(T)) + ' days (' + hColWord(T.tier) + ')', HUI.dim]);
    if (!done && !now) tip.push(...wrapText('costs ' + hTreeCostWords(T.c), 200).map(l => [l, HUI.dim]));   // (in words: a card too short for its row of prices still has them here)
    if (why && !done && !now) tip.push([why, HUI.bad]); else if (can) tip.push([(mobileDevice ? 'touch' : 'click') + ': set the council to it', HUI.good]);
    TOWN.tip = tip;
  }
  if (can) hit(x, y, w, h, () => hResearch(T), false, 'btn:learn ' + T.id, 'LEARN ' + T.n);
}
