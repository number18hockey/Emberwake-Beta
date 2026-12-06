// ============================================================
//  THE HEARTH: the upgrade trees. What the council can learn (HTECH, 21-economy.js), drawn as three trees, one page
//  each under UPGRADES (35-ledger.js), read left to right:
//    SETTLEMENT & ECONOMY    tools, stores, streets, walls, the hands in every yard, the town's charter and its works
//    WARBAND & TACTICS       maps and roads, musters and drill, how a squad stands, its banners, siege craft, its captains
//    FORGING & WITCHCRAFT    the forge and its metals, the runes, the paths of the craft, what can be bound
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
  { id: 'craft', n: 'FORGING & WITCHCRAFT', s: 'FORGE & WITCH', ic: () => HUI_IC.anvil, col: '#b48cf2' }];
// where each of the old eighteen goes, and its face
const HTREE_AT = {
  axes: [0, 0, 'woodcutters +20%'], plough: [0, 1, 'fields +20%'], saws: [0, 2, 'sawmills +33%'], lamps: [0, 3, 'wanderers +33%'], packs: [0, 4, 'your pack +50%'],
  granary: [0, 1, 'stores +25%'], chisels: [0, 2, 'stoneworks +33%'], cobbles: [0, 3, 'folk +33% faster'], charter: [0, 1, '+2 beds a home'], tools: [0, 0, 'every yard +20%'], guilds: [0, 0, '+1 hand a yard'],
  maps: [1, 0, 'the country mapped'], roads: [1, 0, 'parties +33% pace'],
  steel: [2, 0, 'tempers steel'], seams: [2, 1, 'mines +25%, crystal'], relicl: [2, 2, 'twice the relics'], crystal: [2, 1, 'crystal, any tools'], sun: [2, 1, 'the last fire']
};
for (const id in HTREE_AT) { const T = hTechOf(id), A = HTREE_AT[id]; if (T) Object.assign(T, { tb: A[0], tr: A[1], ds: A[2] }); }
// the new ones (each one's effect: where it is named)
HTECH.push(
  // SETTLEMENT & ECONOMY
  { id: 'fairs', tb: 0, tier: 3, tr: 3, alt: 'tithe', n: 'MARKET FAIRS', d: 'wanderers come half again as often, and the market trades half again as fast', ds: 'market +50%', c: hC({ planks: 40, blocks: 20, steel: 6 }) },   // (21-economy.js: hComeK, hWorkK)
  { id: 'tithe', tb: 0, tier: 3, tr: 4, alt: 'fairs', n: 'TITHE BARNS', d: 'the town eats a fifth less, and every store holds a fifth more', ds: 'food -20%, room +20%', c: hC({ planks: 40, blocks: 30, steel: 6 }) },   // (36-buildings.js: hThrift; 1-hearth.js: hCap)
  { id: 'masons', tb: 0, tier: 3, tr: 2, req: 'chisels', n: 'MASTER MASONS', d: "the town's gates and walls take half again as much to break", ds: 'gates and walls +50%', c: hC({ blocks: 60, iron: 20, steel: 8 }) },   // (7-raids.js: hGateHurt)
  { id: 'works', tb: 0, tier: 4, tr: 2, req: 'masons', n: 'GREAT WORKS', d: 'every building goes up half again as fast', ds: 'building +50% pace', c: hC({ planks: 60, blocks: 60, steel: 20, relics: 2 }) },   // (1-hearth.js: hBuildK)
  // WARBAND & TACTICS
  { id: 'muster', tb: 1, tier: 1, tr: 1, n: 'MUSTER ROLLS', d: 'every barracks has room for two more', ds: '+2 under arms', c: hC({ wood: 40, food: 30, iron: 6 }) },   // (6-army.js: hArmyCap)
  { id: 'drill', tb: 1, tier: 1, tr: 2, n: 'DRILL SERGEANTS', d: 'a squad is drilled a third faster', ds: 'drill +33% faster', c: hC({ wood: 30, iron: 10 }) },   // (6-army.js: hDrillDays)
  { id: 'shield', tb: 1, tier: 2, tr: 2, req: 'drill', alt: 'skirm', n: 'SHIELD WALL', d: 'a squad standing in a line or a ring takes a fifth less from blows and arrows', ds: 'line, ring: -20% harm', c: hC({ planks: 20, iron: 20 }) },   // (12-units.js: hHit)
  { id: 'skirm', tb: 1, tier: 2, tr: 3, req: 'drill', alt: 'shield', n: 'SKIRMISHERS', d: 'a squad in loose order moves a fifth faster, and your bows reach a fifth further', ds: 'loose, bows +20%', c: hC({ planks: 20, iron: 20 }) },   // (12-units.js: hMove; 16-squads.js: hSquadMove; 6-army.js: hSoldierStats)
  { id: 'ram', tb: 1, tier: 2, tr: 1, won: 2, n: 'SIEGE CRAFT', d: "your people break a stronghold's gate twice as fast: you have seen how a fort's gate is made", ds: 'gates broken x2', c: hC({ planks: 40, blocks: 10, iron: 30 }) },   // (41-castles.js: hCastleGateHurt)
  { id: 'banners', tb: 1, tier: 3, tr: 0, n: 'WAR BANNERS', d: 'every squad marches under its own banner: its soldiers stand their ground longer, and steady again sooner when they are shaken', ds: 'steadier soldiers', c: hC({ planks: 30, food: 40, steel: 4 }) },   // (6-army.js: hSoldierStats)
  { id: 'mantlet', tb: 1, tier: 3, tr: 1, req: 'ram', n: 'MANTLETS', d: "the bows on a stronghold's towers and walls do a third less to your soldiers", ds: 'tower arrows -33%', c: hC({ planks: 50, iron: 20, steel: 6 }) },   // (12-units.js: hHit)
  { id: 'veteran', tb: 1, tier: 3, tr: 2, req: ['shield', 'skirm'], n: 'VETERAN CAPTAINS', d: 'a new soldier leaves the yard a soldier, not a recruit', ds: 'start a rank up', c: hC({ planks: 30, food: 60, steel: 8 }) },   // (6-army.js: hTrain)
  { id: 'ladders', tb: 1, tier: 4, tr: 1, req: 'mantlet', n: 'SCALING LADDERS', d: "your soldiers go up a stronghold's towers twice as fast: the bows on them are silenced sooner", ds: 'towers taken x2', c: hC({ planks: 60, iron: 30, steel: 12 }) },   // (41-castles.js: hCastleBows)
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
// what must be learned first: none, one, or any one of a few
const hTechReqs = T => !T.req ? [] : Array.isArray(T.req) ? T.req : [T.req];

// ---------------- what the new ones do (asked for where it is done) ----------------
const hTreeComeK = () => hTech('fairs') ? .67 : 1;
const hTreeCapK = () => hTech('tithe') ? 1.2 : 1;
const hTreeThrift = () => hTech('tithe') ? .2 : 0;
const hTreeGateK = () => hTech('masons') ? 1.5 : 1;
const hTreeBuildK = () => hTech('works') ? 1.5 : 1;
const hTreeArmy = n => hTech('muster') ? 2 * n : 0;   // (n: how many barracks)
const hTreeDrillK = () => hTech('drill') ? 1.33 : 1;
const hTreeGearK = () => (hTech('elite') ? 1 : 0) + (hTech('skirm') ? 2 : 0) + (hTech('banners') ? 4 : 0);   // (in a soldier's gear key: their stats are worked out again when it changes)
const hTreeEssK = () => hTech('herbal') ? 1.33 : 1;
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
    const cx = x + (k - 1) * (cw + gap), open = lv >= k + 1, T = HTIER[k + 1], s = HTECH_RN[k] + '  ' + T.n, over = inR(cx, top, cw, 11);
    c.fillStyle = open ? 'rgba(255,211,90,.07)' : 'rgba(0,0,0,.18)'; c.fillRect(cx, top, cw, 11); c.fillStyle = open ? B.col : HUI.ir[4]; c.fillRect(cx, top + 10, cw, 1);
    c.drawImage(open ? hTierIc(k + 1) : HUI_IC.lock, cx + 3, top + 2); drawText(c, touchFitLabel(s, cw - 16), cx + 14, top + 2, open ? HUI.gold : HUI.mute);
    if (!open) { c.fillStyle = 'rgba(13,10,20,.28)'; c.fillRect(cx, gy - 2, cw, rows * rh); }
    if (over) TOWN.tip = [[HTECH_RN[k] + ': WHAT A ' + T.n + ' CAN LEARN', open ? HUI.gold : HUI.dim, hTierIc(k + 1)], [open ? 'Hearthhold is one: all of it is open to the council' : 'the town must be a ' + T.n.toLowerCase() + ' first (' + hTierDone(k + 1) + ' of ' + T.need.length + ' done)', open ? HUI.good : HUI.bad], ...(open ? [] : [[(mobileDevice ? 'touch' : 'click') + ': what it wants, in QUESTS', HUI.mute]])];
    if (!open) hit(cx, top, cw, 11, () => hLedger('quests', 'tiers'), false, 'btn:tree tier ' + k);
  }
  // the lines from what must come first, behind the cards: lit once it is learned
  for (const T of list) for (const id of hTechReqs(T)) {
    const R = hTechOf(id); if (!R) continue; const [tx, ty] = at(T), lit = hTech(id), col = lit ? B.col : HUI.ir[5], dk = lit ? HUI.br[2] : HUI.ir[2], y1 = ty + (ch >> 1);
    if (R.tb !== b) {   // (from another tree: a tag at the card's left edge, named in its tip)
      c.fillStyle = dk; c.fillRect(tx - gap, y1 - 1, gap, 3); c.fillStyle = col; c.fillRect(tx - gap, y1, gap, 1); continue;
    }
    const [rx, ry] = at(R), x0 = rx + cw, y0 = ry + (ch >> 1), mx = x0 + (gap >> 1);
    c.fillStyle = dk; c.fillRect(x0, y0 - 1, mx - x0 + 1, 3); c.fillRect(mx - 1, min(y0, y1) - 1, 3, abs(y1 - y0) + 3); c.fillRect(mx, y1 - 1, tx - mx, 3);
    c.fillStyle = col; c.fillRect(x0, y0, mx - x0, 1); c.fillRect(mx, min(y0, y1), 1, abs(y1 - y0) + 1); c.fillRect(mx, y1, tx - mx, 1);
  }
  for (const T of list) hTreeCard(c, ...at(T), cw - (T.alt ? 4 : 0), ch, T, B);
  // a pair to choose between: a bracket down their right edges, and OR on it
  for (const T of list) {
    if (!T.alt || T.tr > hTechOf(T.alt).tr) continue; const [tx, ty] = at(T), [, ay] = at(hTechOf(T.alt)), bx = tx + cw - 2, y0 = ty + 4, y1 = ay + ch - 4, my = (ty + ch + ay) >> 1;
    c.fillStyle = HUI.br[2]; c.fillRect(bx, y0, 3, y1 - y0); c.fillStyle = '#c58cf2'; c.fillRect(bx + 1, y0, 1, y1 - y0);
    const ow = textW('OR') + 6; hPlate(c, bx - ow + 3, my - 5, ow, 10, 'inset'); drawText(c, 'OR', bx - ow + 6, my - 3, '#c58cf2');
  }
}
// the council's state, in a strip: what it is learning and how long it has to go, or that it sits idle, or has no hall
function hTreeCouncil(c, x, y, w) {
  const S = HS, hl = hHallLv(), R = S.res, T0 = R && hTechOf(R.id), teal = '#8ff5e6'; hPlate(c, x, y, w, 20, 'inset'); c.drawImage(HUI_IC.flask, x + 5, y + 6);
  if (T0) { textS(c, touchFitLabel('LEARNING: ' + T0.n, w * .5), x + 16, y + 3, teal); const left = (1 - R.p) * hResearchDays(T0), s = left < .05 ? 'nearly done' : left < 1 ? round(left * 24) + ' hours left' : r1(left) + ' days left'; drawText(c, s, x + w - 5 - textW(s), y + 3, HUI.dim); hBar(c, x + 16, y + 13, w - 22, 3, R.p, teal, { shine: 1, ticks: 10 }); }
  else if (!hl) { textS(c, 'THE COUNCIL HAS NOWHERE TO MEET', x + 16, y + 3, HUI.mute); drawText(c, touchFitLabel('raise a moot hall (a ' + HFIRE[3].n.toLowerCase() + ' first): then choose here what it learns', w - 22), x + 16, y + 12, HUI.dim); }
  else { textS(c, 'THE COUNCIL IS IDLE', x + 16, y + 3, HUI.gold); const n = HTECH.filter(T => !hResearchWhy(T)).length; drawText(c, touchFitLabel(HB.council.lv[hl - 1].n.toLowerCase() + ': ' + (n ? n + ' things it could learn now: choose one' : 'nothing it can learn now') + '. a bigger hall learns faster', w - 22), x + 16, y + 12, HUI.dim); }
}
// one card: its name and what it does, and its price, or how far along it is, or why not yet
function hTreeCard(c, x, y, w, h, T, B) {
  const S = HS, R = S.res, done = hTech(T.id), now = R && R.id === T.id, why = hResearchWhy(T), can = !why, hv = inR(x, y, w, h), A = T.alt && hTechOf(T.alt), other = A && hTech(A.id), shut = !done && !now && hTierLv() < T.tier + 1;
  if (shut) c.globalAlpha = .5;
  hPlate(c, x, y, w, h, 'inset');
  c.fillStyle = done ? 'rgba(255,211,90,.14)' : now ? 'rgba(143,245,230,.12)' : other ? 'rgba(197,140,242,.07)' : can && hv ? 'rgba(255,236,200,.1)' : 'rgba(0,0,0,0)'; c.fillRect(x + 1, y + 1, w - 2, h - 2);
  c.fillStyle = done ? HUI.gold : now ? '#8ff5e6' : can ? B.col : other ? '#c58cf2' : HUI.ir[4]; c.fillRect(x, y, 2, h);
  const nc = done ? HUI.gold : now ? '#8ff5e6' : shut || (why && why !== 'the council is busy' && !why.startsWith('not enough')) ? HUI.mute : HUI.text, room = w - 18, k = min(1, room / textW(T.n)), fit = k >= .72;
  let dy = 0;   // (a name too long for its card: on a tall card, two lines; on a short one, cut)
  if (fit) drawText(c, T.n, x + 5, y + 3 + (k < 1 ? 1 : 0), nc, k);
  else if (h >= 40) {
    const w0 = wrapText(T.n, room), ln = w0.length > 2 ? [w0[0], w0.slice(1).join(' ')] : w0;   // (what is left after the first line goes on the second, made smaller if it must be)
    ln.forEach((l, i) => { const kl = min(1, room / textW(l)); drawText(c, kl >= .72 ? l : touchFitLabel(l, room), x + 5, y + 3 + i * 9 + (kl < 1 && kl >= .72 ? 1 : 0), nc, kl >= .72 ? kl : 1); }); dy = (ln.length - 1) * 9;
  }
  else drawText(c, touchFitLabel(T.n, room), x + 5, y + 3, nc);
  if (done) c.drawImage(HUI_IC.tick, x + w - 9, y + 4); else if (now) c.drawImage(HUI_IC.flask, x + w - 11, y + 2); else if (shut || why.startsWith('learn ') || why.startsWith('needs')) c.drawImage(HUI_IC.lock, x + w - 9, y + 3);
  if (h >= 22) { const ds = T.ds || T.d, kd = min(1, (w - 8) / textW(ds)); drawText(c, kd >= .8 ? ds : touchFitLabel(ds, w - 8), x + 5, y + 12 + dy + (kd < 1 && kd >= .8 ? 1 : 0), done ? HUI.good : HUI.dim, kd >= .8 ? kd : 1); }
  if (h >= 30) {
    const ly = y + h - 10;
    if (now) hBar(c, x + 5, ly + 2, w - 10, 3, R.p, '#8ff5e6', { shine: 1 });
    else if (done) drawText(c, touchFitLabel(other === false && A ? 'chosen over ' + A.n.toLowerCase() : 'learned', w - 8), x + 5, ly, HUI.gold);
    else if (other) drawText(c, touchFitLabel('chose ' + A.n.toLowerCase() + ' instead', w - 8), x + 5, ly, '#c58cf2');
    else if (!shut && why && !why.startsWith('not enough') && why !== 'the council is busy') drawText(c, touchFitLabel(why, w - 8), x + 5, ly, HUI.bad);
    else if (!shut) hCostRow(c, T.c, x + 5, ly, false);
  }
  c.globalAlpha = 1;
  if (hv) {
    const rq = hTechReqs(T).map(id => hTechOf(id)).filter(Boolean), tip = [[T.n, done ? HUI.gold : '#8ff5e6', HUI_IC.flask], ...wrapText(T.d, 200).map(l => [l, HUI.paper])];
    if (rq.length) tip.push(['after ' + rq.map(q => q.n.toLowerCase() + (q.tb !== T.tb ? ' (' + HTREE[q.tb].s.toLowerCase() + ')' : '')).join(' or '), rq.some(q => hTech(q.id)) ? HUI.good : HUI.dim]);
    if (T.won) tip.push([(T.won >= 3 ? 'a castle' : T.won >= 2 ? 'a fort' : 'a stronghold') + ' taken first', hTrophyTop() >= T.won ? HUI.good : HUI.dim]);
    if (A) tip.push([other ? 'the town chose ' + A.n.toLowerCase() + ': learning this puts it aside' : 'a choice: this, or ' + A.n.toLowerCase() + ', not both', '#c58cf2']);
    tip.push([done ? 'learned' : now ? 'being learned now' : 'takes ' + r1(hResearchDays(T)) + ' days (tier ' + HTECH_RN[T.tier] + ')', HUI.dim]);
    if (why && !done && !now) tip.push([why, HUI.bad]); else if (can) tip.push([(mobileDevice ? 'touch' : 'click') + ': set the council to it', HUI.good]);
    TOWN.tip = tip;
  }
  if (can) hit(x, y, w, h, () => hResearch(T), false, 'btn:learn ' + T.id);
}
