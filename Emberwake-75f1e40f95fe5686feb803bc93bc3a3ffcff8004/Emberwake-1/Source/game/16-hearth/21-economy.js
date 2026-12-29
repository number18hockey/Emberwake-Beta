// ============================================================
//  THE HEARTH: what the town makes, what it learns, and what it is remembered for.
//    The chains    raw things are gathered, by you and by the yards' folk: wood, stone, food, ore. Workshops make better
//                  things of them, taking what they work from the store: wood -> planks (a sawmill), stone -> blocks (a
//                  stoneworks), ore and wood -> iron, iron and ember -> steel (a forge). Ember, crystal and relics are
//                  found, never made: shards in the wild, deep shafts and far seams, barrows, ruins and other wardens' halls.
//    The council   a council hall's people learn one thing at a time (HTECH): better trades, bigger stores, more beds,
//                  the whole map... and the two last fires cannot be lit without what they know. HS.tech, HS.res
//    Deeds         what the town has done (HDEED). Each is told once, and pays: renown (HS.renown) and goods
//    Tools         your own (HTOOL, HS.gear.t): each better set takes more from what you gather, and takes it quicker
//    The town book (T) shows all three: the stores and their chains, the council's work, the deeds.
// ============================================================
const HRES_INFO = {
  wood: { g: 0, from: 'fallen wood and standing trees: you, and woodcutters', use: 'nearly everything. the fire eats it too' },
  stone: { g: 0, from: 'stone in the hills: you, and stonecutters', use: 'walls, towers, and blocks at a masons\' bench' },
  food: { g: 0, from: 'fields, berries, and what you hunt', use: 'every mouth past the first three; salves; beasts' },
  ore: { g: 0, from: 'seams in the hills: you, a prospect pit, and mines you hold', use: 'a bloomery smelts it into iron' },
  planks: { g: 1, from: 'a saw pit: two wood make one', use: 'better homes, workshops and halls' },
  blocks: { g: 1, from: 'a masons\' bench: two stone make one', use: 'stone buildings, and the high fires' },
  iron: { g: 1, from: 'a bloomery: two ore and a wood make one. old wrecks hold scrap', use: 'soldiers, arms, tools' },
  steel: { g: 1, from: 'an armoury: two iron and an ember make one', use: 'the best of everything' },
  ember: { g: 2, from: 'glowing shards in the wild; raiders carry it', use: 'the fire, steel, the emberkin' },
  crystal: { g: 2, from: 'deep shafts, and crystal seams in the far country', use: 'the crown of embers; crystal tools' },
  relics: { g: 2, from: 'barrows, ruins, and the halls of other wardens', use: 'the last works of the town' }
};
const HRES_GRP = ['RAW', 'MADE', 'RARE'];
// the chains, as the town book draws them: what goes in, where, and what comes out
const HCHAIN = [{ a: ['wood', 'wood'], by: 'sawmill', to: 'planks' }, { a: ['stone', 'stone'], by: 'stoneworks', to: 'blocks' }, { a: ['ore', 'ore', 'wood'], by: 'forge', to: 'iron' }, { a: ['iron', 'iron', 'ember'], by: 'forge', lv: 3, to: 'steel', tech: 'steel' }];
function hEconBlank() { if (typeof hFlowForget === 'function') hFlowForget(); return { tech: {}, res: null, deeds: {}, renown: 0, ever: {}, made: {}, xn: [], trSaid: 0 }; }   // (xn: the near wood laid since, trSaid: the world's traits said. 90-flow.js)
function hEconLoad(S, d) {
  if (d.tech && typeof d.tech === 'object') for (const k in d.tech) if (hTechOf(k)) S.tech[k] = 1;
  if (d.res && hTechOf(d.res.id) && !S.tech[d.res.id]) S.res = { id: d.res.id, p: clamp(num(d.res.p, 0), 0, 1) };
  if (d.deeds && typeof d.deeds === 'object') for (const k in d.deeds) if (HDEED.some(q => q.id === k)) S.deeds[k] = max(1, d.deeds[k] | 0);
  S.renown = max(0, d.renown | 0);
  for (const key of ['ever', 'made']) if (d[key] && typeof d[key] === 'object') for (const r of HRES) if (d[key][r] > 0) S[key][r] = r1(+d[key][r]);
  for (const r of HRES) if (S.stock[r] > 0 && !S.ever[r]) S.ever[r] = r1(S.stock[r]);
  // (a town from before there were deeds: what it has already done is counted, quietly, and pays in renown only)
  if ((d.v | 0) < 3) { HEC.quiet = 1; }
  if (Array.isArray(d.xn)) S.xn = d.xn.filter(q => Array.isArray(q) && typeof q[0] === 'string' && (q[1] === 'log' || q[1] === 'stone') && isFinite(q[2]) && isFinite(q[3])).slice(0, 80).map(q => [q[0], q[1], q[2] | 0, q[3] | 0, q[4] | 0, q[5] | 0]);
  S.trSaid = d.trSaid ? 1 : 0;
}
function hEconSave() { const S = HS; return { tech: S.tech, res: S.res ? { id: S.res.id, p: r2(S.res.p) } : null, deeds: S.deeds, renown: S.renown, ever: S.ever, made: S.made, xn: S.xn, trSaid: S.trSaid | 0 }; }
const HEC = { quiet: 0 };
// whatever came into the store, counted for the deeds and for what the stock row shows
function hEver(r, k) { if (k > 0 && HS) HS.ever[r] = r1((HS.ever[r] || 0) + k); }
const hKnown = r => r === 'wood' || r === 'stone' || r === 'food' || (HS.ever[r] || 0) > 0 || HS.stock[r] >= 1 || HS.pack[r] > 0 || ((r === 'iron' || r === 'ember') && HS.fire >= 2) || (r === 'ore' && HS.fire >= 2);
const hHas = kind => Object.values(HS.lots).some(L => L.k === kind && L.lv > 0);

// ---------------- the workshops ----------------
const hJob = D => !!(D.res || D.make);
const hRecipeOk = (L, m) => !m.lv || (L.lv >= m.lv && (!m.tech || hTech(m.tech)));
function hRecipe(L) { const D = HB[L.k]; if (!D.make) return null; const m = D.make[L.rx | 0]; return m && hRecipeOk(L, m) ? m : D.make[0]; }
const hLotRes = L => HB[L.k].res || hRecipe(L).out;
const hHands = L => hDef(L).slots + (hTech('guilds') ? 1 : 0);
// more than one of a kind: what each yard or workshop of a kind makes, against what one alone would (BALANCE_CONFIG.econ
// .many). Every further one that stands adds a little to them all, one on top of the other. Not a kind the town has only
// one of; and one still going up does not count. (How many of each kind stand is counted once a tick: every yard asks)
function hManyK(kind) {
  if (!HB[kind] || HB[kind].one) return 1; const S = HS, E = HEC, M = BALANCE_CONFIG.econ.many;
  if (E.manyT !== TOWN.t || E.manyOf !== S.lots) { E.manyT = TOWN.t; E.manyOf = S.lots; E.many = {}; for (const k in S.lots) { const L = S.lots[k]; if (L.lv > 0) E.many[L.k] = (E.many[L.k] || 0) + 1; } }
  return (1 + M.each) ** max(0, min(E.many[kind] || 0, M.most) - 1);
}
// how hard a yard works against its plain rate: full bellies, water and the mill, what the council has learned
function hWorkK(L) {
  const D = HB[L.k], hun = HS.hungry > 6 && D.res !== 'food' ? BALANCE_CONFIG.flow.hungry : 1; let k = hun;   // (hungry hands work slower, but not at the fields: 5.17)
  if (D.res === 'food') k *= 1 + hFieldK() + (hTech('plough') ? .2 : 0);   // (the well's water, the mill's grinding: 36-buildings.js)
  if (L.k === 'lumber' && hTech('axes')) k *= 1.2;
  if (L.k === 'sawmill' && hTech('saws')) k *= 1.33;
  if (L.k === 'stoneworks' && hTech('chisels')) k *= 1.33;
  if (L.k === 'mine' && hTech('seams')) k *= 1.25;
  if (L.k === 'forge' && hTech('bellows')) k *= 1.33;   // (the upgrade trees: 46-trees.js)
  if (L.k === 'market' && hTech('fairs')) k *= 1.5;
  if (hTech('tools')) k *= 1.2;
  k *= L.vk || 1;   // (how content its hands are at home, and their turns of mind: 55-homes.js)
  k = min(k, hun * BALANCE_CONFIG.econ.yieldMost);   // (all the arts and tools together, at most: BALANCE_CONFIG.econ)
  k *= hManyK(L.k);   // (and the more of a kind stand, the better each of them does: BALANCE_CONFIG.econ.many)
  if (L.k === 'farm') k *= hTraitK('field');   // (and the land itself: 90-flow.js)
  const m = hRecipe(L); if (m && m.k) k *= m.k;
  return k;
}
// what a yard makes in a day of work with n pairs of hands
const hLotRate = (L, n) => hDef(L).rate * n * hWorkK(L) * (BALANCE_CONFIG.flow.yard[L.k] || 1);   // (flow.yard: the woodcutters' half again, 5.5)
// what a workshop leaves in the store for others: enough wood to keep the fire fed for a while
const hKeep = r => r === 'wood' && HS.fire ? hFeedCost() * 3 : 0;
// a tick of one yard's work. A workshop takes what it needs from the store as it goes, and stands idle when there is none
function hWorkTick(key, L, n) {
  let k = hLotRate(L, n) / 21600; const m = hRecipe(L);
  if (m) { for (const r in m.in) k = min(k, max(0, HS.stock[r] - hKeep(r)) / m.in[r]); L.short = k <= 1e-9 ? 1 : 0; if (L.short) return; for (const r in m.in) HS.stock[r] -= k * m.in[r]; HS.made[m.out] = (HS.made[m.out] || 0) + k; }
  L.acc = min(60, (L.acc || 0) + k);
  // (a deep shaft, once the council knows the seams, turns up a crystal now and then)
  if (L.k === 'mine' && L.lv >= 3 && hTech('seams')) { L.cr = (L.cr || 0) + k * .03; if (L.cr >= 1) { L.cr--; if (hAdd('crystal', 1, hLotAt(key)[0])) hSay('Something glitters in the spoil from the deep shaft: crystal.', '#c79bff'); } }
}
// set a workshop to another of its works. What it had made of the last is carried in first
function hRecipeSet(key, i) {
  const L = HS.lots[key], D = L && HB[L.k]; if (!D || !D.make || !D.make[i] || !hRecipeOk(L, D.make[i]) || (L.rx | 0) === i) return;
  const was = hRecipe(L).out, n = floor(L.acc || 0); if (n > 0) hAdd(was, n, hLotAt(key)[0]); L.acc = 0; L.rx = i; sfx('ui'); hDirty();
  hSay('The ' + hDef(L).n.toLowerCase() + ' turns to ' + D.make[i].n.toLowerCase() + '.', '#ffd35a');
}
// what a day brings in and takes out of one kind of stock, as things stand
// (the yards and workshops, the mouths, the fire and a gate being mended, part by part: 90-flow.js hFlow)
function hRate(res) { return hFlow(res).net; }
// how long a wanderer takes to come, against the plain wait: a tavern (more at each level), lamplighters
const hComeK = () => { const t = hKindOn('tavern'); return (t ? [1, .5, .42, .35][HS.lots[t].lv] || .5 : 1) * (hTech('lamps') ? .67 : 1) * (hTierHas(2) ? .83 : 1) * hTreeComeK() * hInnK() * hModeK('come'); };   // (the Realm Builder: word gets about the faster, 61-modes.js)   // (a hamlet: word of it gets about. An innkeeper at the door: 54-trades.js)

// ---------------- the council ----------------
// br: 0 the trades, 1 the town, 2 the road (the old lists: hBookCouncil). tier: its column in the upgrade trees, opened by
// the town's tier (46-trees.js, 45-tiers.js); a hall of that level or better learns it at the plain pace. req: what must be
// learned first (or a list: any one of them). The trees' own fields (tb, tr, alt, won, ds) and the new ones: 46-trees.js
const HTECH = [
  { id: 'axes', br: 0, tier: 1, n: 'IRON AXES', d: 'woodcutters bring in a fifth more', c: hC({ wood: 30, iron: 10 }) },
  { id: 'plough', br: 0, tier: 1, n: 'THE IRON PLOUGH', d: 'every field gives a fifth more', c: hC({ wood: 30, iron: 12 }) },
  { id: 'saws', br: 0, tier: 1, n: 'SAW PITS', d: 'saw pits cut a third more planks', c: hC({ wood: 40, iron: 8 }) },
  { id: 'chisels', br: 0, tier: 2, n: 'STONE DRESSING', d: "masons' benches square a third more blocks", c: hC({ planks: 20, iron: 15 }), req: 'saws' },
  { id: 'seams', br: 0, tier: 2, n: 'DEEP SEAMS', d: 'prospect pits and the shafts below them bring up a quarter more ore, and a deep shaft turns up crystal', c: hC({ planks: 30, blocks: 20, iron: 20 }) },
  { id: 'steel', br: 0, tier: 2, n: 'STEELMAKING', d: "an armoury (the bloomery raised twice) can temper steel", c: hC({ blocks: 20, iron: 30, ember: 6 }) },
  { id: 'tools', br: 0, tier: 3, n: 'STEEL TOOLS', d: 'every yard and workshop works a fifth faster', c: hC({ planks: 30, steel: 20 }), req: 'steel' },
  { id: 'guilds', br: 0, tier: 4, n: 'MASTER GUILDS', d: 'every yard and workshop takes one more pair of hands', c: hC({ steel: 20, crystal: 4, relics: 2 }), req: 'tools' },
  { id: 'lamps', br: 1, tier: 1, n: 'LAMPLIGHTERS', d: 'wanderers come a third more often', c: hC({ wood: 40, iron: 4 }) },
  { id: 'granary', br: 1, tier: 2, n: 'GRANARY KEEPING', d: 'every store holds a quarter more', c: hC({ planks: 25, blocks: 15 }) },
  { id: 'cobbles', br: 1, tier: 2, n: 'COBBLED STREETS', d: 'townsfolk go about their work a third faster', c: hC({ stone: 40, blocks: 30 }) },
  { id: 'charter', br: 1, tier: 3, n: 'TOWN CHARTER', d: 'every home has two beds more', c: hC({ planks: 40, blocks: 40, steel: 6 }), req: 'granary' },
  { id: 'sun', br: 1, tier: 4, n: 'THE SUNHEARTH RITE', d: 'what the last fire needs: without it the hearth goes no higher than a crown', c: hC({ steel: 20, crystal: 6, relics: 4 }), req: 'crystal' },
  { id: 'packs', br: 2, tier: 1, n: 'PACK FRAMES', d: 'your pack holds half as much again', c: hC({ wood: 30, iron: 6 }) },
  { id: 'maps', br: 2, tier: 1, n: 'CARTOGRAPHY', d: 'every place in the country is marked on your maps', c: hC({ wood: 20, iron: 8, food: 20 }) },
  { id: 'roads', br: 2, tier: 2, n: 'PATHFINDERS', d: 'parties sent from the war table go and come back a third faster', c: hC({ planks: 20, food: 40 }) },
  { id: 'relicl', br: 2, tier: 3, n: 'RELIC LORE', d: 'barrows, ruins and halls give up twice the relics', c: hC({ blocks: 20, steel: 8, relics: 1 }) },
  { id: 'crystal', br: 2, tier: 3, n: 'CRYSTAL LORE', d: 'crystal can be cut with any tools, and the crown of embers can be lit', c: hC({ blocks: 30, steel: 12, ember: 15 }), req: 'seams' }
];
const HTECH_BR = ['THE TRADES', 'THE TOWN', 'THE ROAD'], HTECH_DAYS = [0, .35, .7, 1.2, 1.8], HTECH_RN = ['', 'I', 'II', 'III', 'IV'];
const hTech = id => !!(HS && HS.tech && HS.tech[id]);
const hTechOf = id => HTECH.find(q => q.id === id);
const hHallLv = () => { const k = hKindOn('council'); return k ? HS.lots[k].lv : 0; };
function hResearchWhy(T) {
  if (hTech(T.id)) return 'learned'; if (HS.res) return HS.res.id === T.id ? 'being learned now' : 'the council is busy';
  const hl = hHallLv(), early = hEarlyOk(T); if (!hl && !early) return hEarlyWhy(T) || 'needs a moot hall';   // (5.9: two cheap things the elders learn round the fire, before a hall: 96-seen.js)
  if (hTierLv() < T.tier + 1 && !early) return 'needs a ' + HTIER[T.tier + 1].n.toLowerCase();   // (its column opens with the town's tier: 45-tiers.js)
  if (T.won && hTrophyTop() < T.won) return T.won >= 3 ? 'needs a castle taken' : T.won >= 2 ? 'needs a fort taken' : 'needs a stronghold taken';
  const rq = hTechReqs(T); if (rq.length && !rq.some(id => hTech(id))) return 'learn ' + rq.map(id => hTechOf(id).n.toLowerCase()).join(' or ') + ' first';
  const lack = hLack(T.c); return lack ? 'not enough ' + lack : '';
}
function hResearch(T) {
  if (hResearchWhy(T)) { sfx('deny'); return false; }
  hPay(T.c, 'learning ' + T.n.toLowerCase()); HS.res = { id: T.id, p: 0 }; sfx('quest', 0); hSay('The council sets to work: ' + T.n.toLowerCase() + '.', '#8ff5e6'); hDirty(); return true;
}
// days the council needs for a thing, as it is housed now
// (a bigger hall than the thing needs: a quarter faster for each level more; a smaller: a quarter slower, but never past
// twice as slow. a village: more heads round the table)
const hResearchDays = T => HTECH_DAYS[T.tier] / max(.5, 1 + .25 * (hHallLv() - T.tier)) / (hTierHas(3) ? 1.2 : 1) / hScribeK();   // (the scribes at the hall's door: 54-trades.js)
function hResearchTick() {
  const R = HS.res; if (!R || hRevolt()) return; const T = hTechOf(R.id); if (!T || hTech(T.id)) { HS.res = null; return; } if (hHallLv() < 1 && !hEarlyOk(T)) return;   // (no hall: the work waits, but for what the elders can learn at the fire: 96-seen.js. In a town that has risen it waits too)
  R.p += 1 / (hResearchDays(T) * 36000);
  if (R.p >= 1) {
    HS.res = null; HS.tech[T.id] = 1; hDirty(); sfx('shrine', 0);
    if (T.alt && HS.tech[T.alt]) { delete HS.tech[T.alt]; hSay('The town puts ' + hTechOf(T.alt).n.toLowerCase() + ' aside for ' + T.n.toLowerCase() + '.', '#c58cf2'); }   // (a choice: one of the pair at a time)
    hTold('The council has learned ' + T.n.toLowerCase() + ': ' + T.d + '.', '#8ff5e6', T.n, 'the council has learned it: ' + T.d, '#8ff5e6', HUI_IC.flask, { first: 1, now: 1 });   // (5.10: the toast as the change comes, or not at all: 68-messages.js)
    if (T.id === 'maps') for (const Rg of HC.regs) HS.seen[Rg.id] = 1;
    hAssign();
  }
}

// ---------------- deeds ----------------
// ok: done yet. n / of: how far along (for those that count). rn: renown. g: the goods that come with it
const hSouls = S => S.folk.length + S.army.length;
const hTopped = S => Object.values(S.lots).some(L => L.lv > 1 && L.lv >= HB[L.k].lv.length);
const HDEED = [
  { id: 'light', n: 'FIRST LIGHT', d: 'strike the spark', ok: S => S.fire >= 1, rn: 5, g: { wood: 10 } },
  { id: 'roof', n: 'A ROOF OVERHEAD', d: 'raise a home', ok: () => hHas('house'), rn: 5, g: { food: 10 } },
  { id: 'five', n: 'FIVE SOULS', d: 'five people in the town', ok: S => hSouls(S) >= 5, at: hSouls, of: 5, rn: 10, g: { wood: 20, stone: 10 } },
  { id: 'camp', n: 'A CAMPFIRE', d: 'raise the hearth to a campfire', ok: S => S.fire >= 2, rn: 10, g: { stone: 20, iron: BALANCE_CONFIG.goals.camp.iron } },   // (5.14: the first iron)
  { id: 'arms', n: 'UNDER ARMS', d: 'train a soldier', ok: S => S.army.length >= 1, rn: 10, g: { iron: 4 } },
  { id: 'den', n: 'THE DEN CLEARED', d: 'clear a den of what lives in it', ok: () => HC.sites.some(s => s.kind === 'den' && hLandOf(s).c), rn: 15, g: { food: 20 } },
  { id: 'ore', n: 'INTO THE HILLS', d: 'bring ore home', ok: S => (S.ever.ore || 0) >= 1, rn: 10, g: { ore: 10 } },
  { id: 'bloom', n: 'THE FIRST BLOOM', d: 'smelt iron at a bloomery', ok: S => (S.made.iron || 0) >= 1, rn: 15, g: { wood: 20, ore: 10 } },
  { id: 'planks', n: 'SAWN TIMBER', d: 'saw planks at a saw pit', ok: S => (S.made.planks || 0) >= 1, rn: 15, g: { planks: 10 } },
  { id: 'great', n: 'A GREAT FIRE', d: 'the fire at 3 of 8', ok: S => S.fire >= 3, rn: 20, g: { iron: 10 } },
  { id: 'gate', n: 'THE GATE HELD', d: 'break a raid', ok: S => (S.won | 0) >= 1, rn: 20, g: { stone: 30, iron: 6 } },
  { id: 'ten', n: 'TEN SOULS', d: 'ten people in the town', ok: S => hSouls(S) >= 10, at: hSouls, of: 10, rn: 20, g: { food: 30, planks: 10 } },
  { id: 'moot', n: 'THE COUNCIL MEETS', d: 'raise a moot hall', ok: () => hHallLv() >= 1, rn: 20, g: { planks: 10, iron: 6 } },
  { id: 'learn', n: 'LEARNING', d: 'the council learns something', ok: S => Object.keys(S.tech).length >= 1, rn: 15, g: { iron: 10 } },
  { id: 'blocks', n: 'SQUARED STONE', d: 'dress stone into blocks', ok: S => (S.made.blocks || 0) >= 1, rn: 15, g: { blocks: 10 } },
  { id: 'beacon', n: 'A BEACON', d: 'the fire at 4 of 8', ok: S => S.fire >= 4, rn: 25, g: { ember: 6 } },
  { id: 'steel', n: 'TEMPERED', d: 'temper steel at an armoury', ok: S => (S.made.steel || 0) >= 1, rn: 25, g: { steel: 4 } },
  { id: 'twenty', n: 'TWENTY SOULS', d: 'twenty people in the town', ok: S => hSouls(S) >= 20, at: hSouls, of: 20, rn: 30, g: { blocks: 20, planks: 20 } },
  { id: 'hold', n: 'A HOLD TAKEN', d: "take another warden's hall", ok: S => S.rivals.some(r => r.out), rn: 40, g: { relics: 2 } },
  { id: 'crystal', n: 'STARLIGHT IN STONE', d: 'find crystal', ok: S => (S.ever.crystal || 0) >= 1, rn: 30, g: { ember: 10 } },
  { id: 'high', n: 'A HIGH BEACON', d: 'the fire at 5 of 8', ok: S => S.fire >= 5, rn: 30, g: { steel: 6 } },
  { id: 'best', n: 'MASTERWORK', d: 'raise a building as high as it goes', ok: hTopped, rn: 30, g: { relics: 1 } },
  { id: 'undying', n: 'THE UNDYING FIRE', d: 'the fire at 6 of 8', ok: S => S.fire >= 6, rn: 40, g: { crystal: 2 } },
  { id: 'wise', n: 'A LEARNED TOWN', d: 'the council learns ten things', ok: S => Object.keys(S.tech).length >= 10, at: S => Object.keys(S.tech).length, of: 10, rn: 40, g: { relics: 1 } },
  { id: 'crown', n: 'THE CROWN OF EMBERS', d: 'the fire at 7 of 8', ok: S => S.fire >= 7, rn: 60, g: { relics: 2 } },
  { id: 'sun', n: 'THE SUNHEARTH', d: 'the fire at 8 of 8: the last fire', ok: S => S.fire >= 8, rn: 100, g: {} }
];
const hGoods = g => Object.keys(g).filter(r => g[r] > 0).map(r => hResN(g[r], r)).join(', ');
function hDeedsTick() {
  const S = HS, quiet = HEC.quiet; HEC.quiet = 0;
  for (const D of HDEED) {
    if (S.deeds[D.id] || !D.ok(S)) continue;
    S.deeds[D.id] = hTownDay(); S.renown += round(D.rn * (hCreed('fire') ? 1.2 : 1) * hRenownK()); hDirty();
    if (quiet) continue;   // (counted on the first look at a town from before deeds: renown, and nothing said)
    for (const r in D.g) hOvnNote(r, hAdd(r, D.g[r]), D.n.toLowerCase());   // (8.9: the night's count has it by the deed's name: 87-morning.js)
    hToast('DEED: ' + D.n, D.d + '.  +' + D.rn + ' renown' + (hGoods(D.g) ? ', ' + hGoods(D.g) : ''), HUI.gold, HUI_IC.star, { deed: D.n, rn: D.rn }); sfx('quest', 0);   // (under a young banner, or with another deed just won: 68-messages.js)
    hLog('A deed: ' + D.n.toLowerCase() + '. +' + D.rn + ' renown' + (hGoods(D.g) ? '; ' + hGoods(D.g) + ' to the store' : '') + '.', '#ffd35a');
    break;   // (one at a time: the next is told a moment later)
  }
}
const hNextDeed = () => HDEED.find(D => !HS.deeds[D.id]);
function hEconTick() { hFlowTick(); hResearchTick(); if (TOWN.t % 60 === 7) hDeedsTick(); if (TOWN.t % 60 === 37) hTierTick(); }   // (the town's tiers: 45-tiers.js)

// ---------------- your tools ----------------
// more: what each take from a place in the wild brings beyond the plain load. k: how long a load takes, against the plain time
const HTOOL = [{ n: 'FLINT TOOLS', more: 0, k: 1, d: 'what you set out with' }, { n: 'IRON TOOLS', c: hC({ iron: 8, planks: 4 }), forge: 1, more: 1, k: .85, d: 'one more from every load you gather, and quicker at it' },
  { n: 'STEEL TOOLS', c: hC({ steel: 6, planks: 6 }), forge: 3, more: 2, k: .7, d: 'two more from every load, quicker still; they cut crystal' }, { n: 'CRYSTAL-EDGED TOOLS', c: hC({ steel: 6, crystal: 3 }), forge: 4, more: 3, k: .55, d: 'three more from every load, in half the time' }];
const hToolOf = () => HTOOL[(HS && HS.gear.t) | 0] || HTOOL[0];

// ---------------- the pages of the ledger (35-ledger.js) that live here: the stores, the council and the deeds ----------------
// what the town has, kind by kind, and how each better thing is made
function hBookStores(c, x, y, w, h) {
  const S = HS, cap = hCap(), lw = min(236, floor(w * .55)), narrow = lw < 226, rate = r => { const d = round(hRate(r)); return (d > 0 ? '+' : '') + d + (narrow ? '' : '/day'); }; let ly = y;   // (narrow: a held-up phone. a shorter bar, and the rate without its '/day')
  const bw = clamp(lw - 118 - max(...HRES.filter(r => hKnown(r)).map(r => textW(rate(r))), 0), 12, narrow ? 30 : 46);   // (shorter still where a long rate would run into the next column)
  let hid = 0;   // (U.6: a kind of goods not yet found has no row; one line under the rest says how many there are)
  for (let g = 0; g < 3; g++) {
    const mine = HRES.filter(r => HRES_INFO[r].g === g), seen = mine.filter(r => hKnown(r)); hid += mine.length - seen.length; if (!seen.length) continue;
    hHead(c, x, ly, lw - 6, HRES_GRP[g], HUI.gold, g === 0 ? 'store holds ' + cap + ' of each' : ''); ly += 11;
    for (const r of seen) {
      const kn = true, n = floor(S.stock[r]), d = round(hRate(r)), ry = ly, hv = inR(x, ry - 1, lw - 6, 11);
      if (hv) { c.fillStyle = 'rgba(255,236,200,.06)'; c.fillRect(x, ry - 1, lw - 6, 11); }
      c.globalAlpha = kn ? 1 : .4; c.drawImage(HICON[r], x + 2, ry); drawText(c, kn ? r.toUpperCase() : '???', x + 13, ry + 1, kn ? HRES_COL[r] : HUI.mute);
      if (kn) { textS(c, String(n), x + 82, ry + 1, n >= cap ? HUI.bad : HUI.text); hBar(c, x + 108, ry + 3, bw, 3, n / cap, HRES_COL[r]); drawText(c, rate(r), x + 114 + bw, ry + 1, d < 0 ? HUI.bad : d > 0 ? HUI.good : HUI.mute); }   // (always, food too: 5.17)
      c.globalAlpha = 1;
      if (hv) TOWN.tip = kn ? hStockTip(r, n, cap, HEC.warn && HEC.warn[r]) : [['NOT YET FOUND', HUI.mute], ['from: ' + HRES_INFO[r].from, HUI.dim]];   // (each part of the flow: 90-flow.js)
      ly += 11;
    }
    ly += 3;
  }
  if (hid) { drawText(c, hid + (hid > 1 ? ' more kinds of goods lie' : ' more kind of goods lies') + ' out there, not yet found', x + 2, ly + 1, HUI.mute); hit(x, ly - 1, lw - 6, 11, () => { }, false, 'row:goods unfound ' + hid); ly += 12; }
  hJobStoreLines(c, x, ly, lw - 6, y + h);   // (5.4: 'stone: no one at the stonecutters' yard', for goods nobody makes: 92-people.js)
  // the chains (U.6: one is named once what it makes has been held, its workshop stands, or its plan is known and the fire allows the workshop)
  const chains = HCHAIN.filter(C => hKnown(C.to) || (C.lv ? !!hKindOn(C.by) && S.lots[hKindOn(C.by)].lv >= C.lv - 1 : !!hKindOn(C.by) || (hCraftKnown(C.by) && HB[C.by].fire <= S.fire))); if (!chains.length) return;
  const cx = x + lw + 4, cw = w - lw - 4; hHead(c, cx, y, cw, textW('HOW BETTER THINGS ARE MADE') < cw ? 'HOW BETTER THINGS ARE MADE' : 'HOW THEY ARE MADE'); let cy = y + 13; const rh = min(30, floor((h - 16) / HCHAIN.length));
  for (const C of chains) {
    const D = HB[C.by], have = hKindOn(C.by), lvOk = !C.lv || (have && S.lots[have].lv >= C.lv), techOk = !C.tech || hTech(C.tech), live = have && lvOk && techOk;
    hPlate(c, cx, cy, cw, rh - 3, 'row'); const tw = cw < 150 ? 24 : 34, ty = cy + max(2, round((rh - 3) / 2) - 9);
    // the workshop on the left; what goes in and what comes out over what stands in the way (or how much it has made)
    { const sp = hearthSprite(C.by, max(1, C.lv || 1), 3); c.globalAlpha = live ? 1 : .35; hThumb(c, sp, cx + 3, cy + 2, tw, rh - 7); c.globalAlpha = 1; }
    let px = cx + tw + 8; const parts = {}; for (const r of C.a) parts[r] = (parts[r] || 0) + 1;
    for (const r in parts) { const s = String(parts[r]); drawText(c, s, px, ty + 1, HUI.text); px += textW(s) + 1; c.drawImage(HICON[r], px, ty); px += 12; }
    c.drawImage(HUI_IC.arrow, px, ty + 1); px += 9; drawText(c, '1', px, ty + 1, HUI.text); px += textW('1') + 1; c.drawImage(HICON[C.to], px, ty); drawText(c, C.to, px + 11, ty + 1, HRES_COL[C.to]);
    const why = !have ? 'build ' + hNmA(hNm(C.by)).toLowerCase() : !lvOk ? 'needs ' + hNmStep(C.by, C.lv).toLowerCase() : !techOk ? 'the council must learn ' + hTechOf(C.tech).n.toLowerCase() : '', made = round(S.made[C.to] || 0);
    { const s = why || (made ? made + ' made so far' : 'ready: give it hands'), col = why ? HUI.mute : made ? HUI.dim : HUI.good, lw = cw - tw - 10; hTextFit(c, s, cx + tw + 8, ty + 11, lw, col); }
    if (inR(cx, cy, cw, rh - 3)) TOWN.tip = [[hNm(C.by, C.lv) + ': ' + C.to.toUpperCase(), HRES_COL[C.to], HICON[C.to]], [C.a.length + ' loads in, one out: ' + HRES_INFO[C.to].from, HUI.paper], [why || 'its hands: TOWN > PEOPLE, or its card', why ? HUI.bad : HUI.dim]];
    cy += rh;
  }
}
// what the council knows, is learning, and could learn
function hBookCouncil(c, x, y, w, h) {
  const S = HS, hl = hHallLv(), R = S.res, T0 = R && hTechOf(R.id);
  hPlate(c, x, y, w, 26, 'inset');
  if (T0) { c.drawImage(HUI_IC.flask, x + 5, y + 4); textS(c, 'LEARNING: ' + T0.n, x + 16, y + 4, '#8ff5e6'); const s = hDoneWord((1 - R.p) * hResearchDays(T0)); drawText(c, s, x + w - 5 - textW(s), y + 4, HUI.dim); hBar(c, x + 6, y + 16, w - 12, 4, R.p, '#8ff5e6', { shine: 1, ticks: 10 }); }
  else if (!hl) { textS(c, 'THE COUNCIL HAS NOWHERE TO MEET', x + 6, y + 4, HUI.mute); drawText(c, 'raise a moot hall (a ' + HFIRE[3].n.toLowerCase() + ' first): then choose here what it learns', x + 6, y + 15, HUI.dim); }
  else { textS(c, 'THE COUNCIL SITS IDLE', x + 6, y + 4, HUI.gold); const [say, col] = hCouncilIdle(); drawText(c, fitText(say, w - 12), x + 6, y + 15, col); }   // (5.10: the same words on every page: 92-people.js)
  const cw = floor((w - 8) / 3), ty = y + 32;
  for (let b = 0; b < 3; b++) {
    const bx = x + b * (cw + 4), list = HTECH.filter(T => T.br === b); hHead(c, bx, ty, cw, HTECH_BR[b]);
    const rh = min(24, floor((h - 46) / 6));
    list.forEach((T, i) => {
      const ry = ty + 12 + i * rh, done = hTech(T.id), now = R && R.id === T.id, why = hResearchWhy(T), can = !why, hv = inR(bx, ry, cw, rh - 3), locked = !done && !now && (hl < T.tier || (T.req && !hTech(T.req)));
      hPlate(c, bx, ry, cw, rh - 3, 'row');
      c.fillStyle = done ? 'rgba(255,211,90,.14)' : now ? 'rgba(143,245,230,.12)' : can && hv ? 'rgba(255,236,200,.08)' : 'rgba(0,0,0,0)'; c.fillRect(bx + 1, ry + 1, cw - 2, rh - 5);
      c.fillStyle = done ? HUI.gold : now ? '#8ff5e6' : can ? HUI.br[4] : HUI.ir[4]; c.fillRect(bx, ry, 2, rh - 3);
      const room = cw - 26, k = min(1, room / textW(T.n)), fit = k >= hShrinkCard();   // (a long name is drawn a little smaller before it is ever cut)
      drawText(c, fit ? T.n : touchFitLabel(T.n, room), bx + 6, ry + 3 + (k < 1 && fit ? 1 : 0), done ? HUI.gold : now ? '#8ff5e6' : locked ? HUI.mute : HUI.text, fit ? k : 1);
      if (done) c.drawImage(HUI_IC.tick, bx + cw - 18, ry + rh - 11); else if (locked) c.drawImage(HUI_IC.lock, bx + cw - 18, ry + rh - 11);
      if (rh >= 20) { if (now) hBar(c, bx + 6, ry + rh - 9, cw - 28, 2, R.p, '#8ff5e6'); else if (!done) hCostRow(c, T.c, bx + 6, ry + 12, false); }
      if (hv) TOWN.tip = [[T.n, done ? HUI.gold : '#8ff5e6', HUI_IC.flask], ...wrapText(T.d, 190).map(l => [l, HUI.paper]), [done ? 'learned' : now ? 'being learned now' : 'takes ' + r1(hResearchDays(T)) + ' days (' + hColWord(T.tier) + ')', HUI.dim], ...(why && !done && !now ? [[why, HUI.bad]] : can ? [['click: set the council to it', HUI.good]] : [])];
      if (can) hit(bx, ry, cw, rh - 3, () => hResearch(T), false, 'btn:learn ' + T.id, 'LEARN ' + T.n);
    });
  }
}
// what the town has done, and what is still ahead of it
function hBookDeeds(c, x, y, w, h) {
  const S = HS, done = HDEED.filter(D => S.deeds[D.id]).length; hHead(c, x, y, w, 'DEEDS', HUI.gold, done + ' of ' + HDEED.length + ' done' + (w < 400 ? ', renown ' + S.renown : ''));
  const rh = 16, cols = w > 360 ? 2 : 1, all = floor((h - 14) / rh) * cols >= HDEED.length, rows = max(1, floor((h - (all ? 14 : 24)) / rh)),   // (room kept under them for 'n to m of 26' when they do not all fit)
    per = rows * cols, top = clamp(UI.scroll | 0, 0, max(0, HDEED.length - per)), cw = floor((w - (cols - 1) * 4) / cols); UI.scroll = top;
  HDEED.slice(top, top + per).forEach((D, i) => {
    const col = floor(i / rows), row = i % rows, dx = x + col * (cw + 4), dy = y + 13 + row * rh, ok = !!S.deeds[D.id], next = !ok && D === hNextDeed();
    hPlate(c, dx, dy, cw, rh - 2, 'row'); if (ok) { c.fillStyle = 'rgba(255,211,90,.1)'; c.fillRect(dx + 1, dy + 1, cw - 2, rh - 4); }
    c.drawImage(ok ? HUI_IC.star : HUI_IC.starOff, dx + 3, dy + 3);
    hTextFit(c, D.n, dx + 14, dy + 4, cw - 70, ok ? HUI.gold : next ? HUI.text : HUI.dim);
    const rs = '+' + D.rn; drawText(c, rs, dx + cw - 4 - textW(rs), dy + 4, ok ? HUI.gold : HUI.mute); c.drawImage(HUI_IC.crown, dx + cw - 14 - textW(rs), dy + 5);
    if (!ok && D.of) { const k = min(1, D.at(S) / D.of); hBar(c, dx + cw - 52 - textW(rs), dy + 6, 30, 2, k, HUI.gold); }
    if (inR(dx, dy, cw, rh - 2)) TOWN.tip = [[D.n, ok ? HUI.gold : HUI.dim, ok ? HUI_IC.star : HUI_IC.starOff], [D.d, HUI.paper], ['+' + D.rn + ' renown' + (hGoods(D.g) ? ', ' + hGoods(D.g) : ''), HUI.gold], [ok ? 'done on day ' + S.deeds[D.id] : D.of ? min(D.of, D.at(S)) + ' of ' + D.of : 'not yet', ok ? HUI.good : HUI.mute]];
  });
  if (HDEED.length > per) drawText(c, (top + 1) + ' to ' + min(HDEED.length, top + per) + ' of ' + HDEED.length + '  (' + pwheel() + ')', x, y + h - 8, HUI.mute);
}
