// ============================================================
//  THE HEARTH: the goals, and the names they use (brief 5.7, 5.8, 5.14, 5.15, 5.18).
//  - One name for each thing: a building is called what the BUILD list and its card call it, the name of its level
//    (HB[kind].lv), never the heading of its whole line (HB[kind].n). hNm and hNmStep are the one table everything
//    asks: 'needs the bloomery raised to a BLACKSMITH'S FORGE', not 'needs a FORGE' beside a bloomery.
//  - Two ladders, each named: FIRE (the hearth's eight levels, CAMPFIRE 2/8) and TOWN (its five steps, HAMLET 2/5).
//  - The goal chain (hGoal): a list of steps, each with a name of its own. The furthest step reached is kept
//    (HS.told.gf) and the chain never goes back past it: a step behind it that comes undone (a den that refills, a
//    building pulled down) is not asked again. Only the urgent ones come back (the store won back after a sack, the
//    first night, a soldier when none is left, a watch platform and a gate once raids come): they go on top, the card
//    says what waits, and when they are done the goal they pushed aside comes back on top, with a line saying so.
//  - What a goal shows never goes down (HS.told.gp: the highest each of its counters has shown). One bar to a thing it
//    counts, pack and store together; where what is in hand has fallen under what was shown, a line says why ('10
//    stone went on making a shield'), and when the town brings in what is short faster than your hands would, it says so.
//  - The first iron (5.14): a wrecked cart within goals.wreck.near of the hearth in every country (hIronMake), the
//    campfire's deed pays iron, a goal points at the wreck, and wherever iron is short the goal says where it is.
//  Numbers: BALANCE_CONFIG.goals
// ============================================================
const HGL = { out: [], sayT: -1e9 };
const HGLC = () => BALANCE_CONFIG.goals;

// ---------------- one name for each thing (5.7) ----------------
// a kind of building at a level (1 the first), as the BUILD list and its card call it
const hNm = (kind, lv) => { const D = HB[kind]; return D ? D.lv[clamp((lv || 1) - 1, 0, D.lv.length - 1)].n : ''; };
// 'a' or 'an' before a name, in the case the name is in
const hNmA = s => (/^[aeiou]/i.test(s) ? 'an ' : 'a ') + s;
// the highest level of a kind standing in the town (0: none)
const hNmLv = kind => { let l = 0; if (HS) for (const k in HS.lots) { const L = HS.lots[k]; if (L.k === kind && L.lv > l) l = L.lv; } return l; };
// a building of a kind at a level, as something waited on: 'a BLOOMERY' (none stands), "the bloomery raised to a
// BLACKSMITH'S FORGE" (a lesser one stands), 'a BLOOMERY raised to a ...' (none stands, and it must be raised too)
function hNmStep(kind, lv) {
  const now = hNmLv(kind), N = hNm(kind, lv); if (now >= lv) return N; if (lv <= 1) return hNmA(N);
  return (now ? 'the ' + hNm(kind, now).toLowerCase() : hNmA(hNm(kind, 1))) + ' raised to ' + hNmA(N);
}
// (8.3: and what the next step of it costs, as its card's RAISE or the BUILD list asks it: ' (RAISE: 40 wood, 60 stone,
// 12 iron)'; with more steps after it, how many; a fire it must wait for, too. '' once it stands, and while it goes up, so)
function hNmPrice(kind, lv) {
  const D = HB[kind]; if (!D || !HS) return ''; let now = 0, soon = 0; for (const k in HS.lots) { const L = HS.lots[k]; if (L.k === kind) { now = max(now, L.lv); soon = max(soon, L.lv + (L.up ? 1 : 0)); } }
  if (now >= lv) return ''; if (soon >= lv) return ' (going up now)';
  const N = D.lv[min(soon, D.lv.length - 1)], more = lv - soon - 1, fire = max(N.fire || 0, soon ? 0 : D.fire || 0), verb = soon ? 'RAISE' : 'BUILD';
  return ' (' + (soon > now ? 'going up, then ' : '') + verb + ': ' + hCostWords(N.c) + (fire > HS.fire ? ', once the fire is ' + (HFIRE[fire].n.startsWith('THE ') ? HFIRE[fire].n : 'a ' + HFIRE[fire].n) : '') + (more ? ', then ' + (more > 1 ? more + (soon ? ' more' : '') + ' RAISES' : soon ? 'one more RAISE' : 'a RAISE') : '') + ')';
}
const hNmNeed = (kind, lv) => 'needs ' + hNmStep(kind, lv) + hNmPrice(kind, lv);
// the town's own hall, by what it is now: 'the longhouse', 'the great hall', 'the stone keep'
const hKeepNm = () => 'the ' + hNm('keep', max(1, hTierKeep())).toLowerCase();

// ---------------- two ladders, each named (5.8) ----------------
// FIRE: the hearth's level, CAMPFIRE 2/8. TOWN: what the town is, HAMLET 2/5
const hFireLad = n => { n = n === undefined ? HS.fire : n; return 'FIRE: ' + HFIRE[n].n + ' ' + n + '/' + (HFIRE.length - 1); };
const hTownLad = t => { t = t === undefined ? hTierLv() : t; return 'TOWN: ' + (t ? HTIER[t].n : 'NOT YET') + ' ' + t + '/' + (HTIER.length - 1); };
// a column of the upgrades, named by the step of the town that opens it: 'from a hamlet on'
const hColWord = k => 'from ' + hNmA(HTIER[k + 1].n.toLowerCase()) + ' on';
// the gates standing (not broken, not never built) of at least a level: what a step of the town counts (45-tiers.js)
const hWallUp = n => ['w', 'e'].filter(k => HS.gate[k].lv >= n && !HS.gate[k].down).length;
// a step of the town's walls, as a need: the gate, and why none counts where one is broken
function hWallWord(n) {
  const S = HS, s = hNmA(HGATE[n].n).toLowerCase() + ' standing', br = ['w', 'e'].filter(k => S.gate[k].lv >= n && S.gate[k].down).map(k => (k === 'w' ? 'west' : 'east'));
  return br.length && !hWallUp(n) ? s + ' (the ' + br.join(' and ') + ' gate is broken)' : s;
}
// the keep at a level, as a need: what to raise, and the fire it waits for first ('the longhouse raised to a great hall
// (first the fire at a great fire)'); where none stands and the land has no room for one, that, and the way to room
function hTierKeepWord(n) {
  const lk = HB.keep.lv.slice(hTierKeep(), n).find(q => q.fire && HS.fire < q.fire), R = !hNmLv('keep') && !lk && hKindRoom('keep'), N = HFIRE[HS.fire + 1];
  const room = R && !R.n && R.tried ? ' (no room for it yet: ' + (N ? 'raise the fire to ' + hNmA(N.n).toLowerCase() + ' first' : 'take something down') + ')' : '';
  return hNmStep('keep', n).toLowerCase() + (lk ? ' (first the fire at ' + hFireStep(lk.fire).toLowerCase() + ')' : room);
}
// a ladder's needs, flowing along a line and on: a tick or a lock, and have/need, each. Returns the y under them
function hLadNeeds(c, x, y, w, rows) {
  // (6.3: a need wider than the column goes onto as many lines as it takes, and the next starts a line of its own)
  let rx = x, ly = y; for (const [s, ok] of rows) { const sw = textW(s) + 14; if (rx > x && rx + sw > x + w) { rx = x; ly += 10; } c.drawImage(ok ? HUI_IC.tick : HUI_IC.lock, rx, ly + 1);
    if (textW(s) > w - 10) { const L = wrapText(s, w - 10); L.forEach((l, j) => drawText(c, l, rx + 8, ly + j * 10, ok ? HUI.good : HUI.bad)); ly += (L.length - 1) * 10; rx = x + w; } else { drawText(c, s, rx + 8, ly, ok ? HUI.good : HUI.bad); rx += sw; } }
  return rows.length ? ly + 11 : ly;
}
// the fire at a level, as a need: 'a GREAT FIRE (fire 3/8)'
const hFireStep = n => (HFIRE[n].n.startsWith('THE ') ? HFIRE[n].n : hNmA(HFIRE[n].n)) + ' (fire ' + n + '/' + (HFIRE.length - 1) + ')';
// where a resource comes from, in a few words (the first part of what the store's tip says of it)
const hFromWord = r => r === 'iron' ? hIronWay() : HRES_INFO[r] ? HRES_INFO[r].from.split(':')[0] : '';
// what the next fire wants, a line a thing, each with what you have of it and what it wants, and where it comes from
// while it is short: [text, met]. (the RAISE button's tip, greyed or not, and the hearth card's)
function hFireNeedLines() {
  const S = HS, N = HFIRE[S.fire + 1], out = []; if (!N) return out;
  for (const [r, have, need] of hGoalCost(N.c)) out.push([r + ' ' + have + '/' + need + (have < need ? ': ' + hFromWord(r) : ''), have >= need]);
  if (N.hall) out.push([hNmStep('council', N.hall) + ' ' + min(hHallLv(), N.hall) + '/' + N.hall, hHallLv() >= N.hall]);
  if (N.tech) out.push([hTechOf(N.tech).n.toLowerCase() + ' learned ' + (hTech(N.tech) ? 1 : 0) + '/1', !!hTech(N.tech)]);
  return out;
}
const hFireNeedTip = () => hFireNeedLines().map(q => [q[0], q[1] ? HUI.good : HUI.bad]);

// ---------------- the first iron (5.14) ----------------
// a wrecked cart near enough to the hearth to be the first iron, in every country: where none lies within
// goals.wreck.near of the fire, one is laid on the verge, east or west, by a hand of its own (numbers of its own, and
// an id after every other's, so the rest of the country is as it was, and an old town's things keep theirs).
// (10-country.js calls it, last of all)
function hIronMake() {
  const C = HC, W = HGLC().wreck, mid = hMid(), fy = HPLAN.fire; if (!C || !C.nodes || !C.k) return;
  if (C.nodes.some(n => n.k === 'wreck' && hypot(n.x - mid, n.y - fy) <= W.near)) return;
  const R = mulberry32((SEED ^ 0x49524f4e) | 0), home = C.regs.find(r => r.home) || C.regs[0];
  for (let t = 0; t < 400; t++) {
    const sgn = t & 1 ? -1 : 1, x = round(mid + sgn * (W.from + R() * (W.near - W.from))), y = round(W.y[0] + R() * (W.y[1] - W.y[0])), i = (x - C.x0) >> 4, j = (y - C.y0) >> 4, o = j * C.tw + i;
    if (hypot(x - mid, y - fy) > W.near || i < 1 || j < 1 || C.k[o] !== HK.grass || !C.ok[o]) continue;
    if (C.nodes.some(q => abs(q.x - x) + abs(q.y - y) < 30) || C.sites.some(q => hypot(q.x - x, q.y - y) < q.r + 12)) continue;
    C.nodes.push({ id: C.nodes.length, k: 'wreck', x, y, reg: home.id, seed: (R() * 997) | 0, near: 1 }); return;
  }
}
// the wreck with iron left in it nearest the hearth (within a long walk), or null
function hIronWreck() {
  const mid = hMid(), fy = HPLAN.fire; let b = null, bd = HGLC().wreck.far;
  for (const n of HC.nodes) { if (n.k !== 'wreck' || hNodeLeft(n) <= 0) continue; const d = hypot(n.x - mid, n.y - fy); if (d < bd) { bd = d; b = n; } }
  return b;
}
// where iron comes from now, in a few words: the near wreck, the bloomery and its ore, or the country
function hIronWay() {
  const w = hIronWreck(); if (w) return 'search the wreck ' + hWay(w.x, w.y);
  const f = hKindOn('forge'), o = hNodeNearest('ore');
  if (!f) return hNmA(hNm('forge')).toLowerCase() + ' smelts ore into iron';
  if (hHave('ore') >= 2 || o) return 'the ' + hNm('forge', hNmLv('forge')).toLowerCase() + ' smelts ore' + (o ? ': dig it ' + hWay(o.x, o.y) : '');
  return 'raiders carry it, and the old places of the country hold some';
}
// the same after a word of the task, while there is less than n of it to hand; nothing once there is enough
const hIronFor = (n, pre) => hHave('iron') < n ? pre + hIronWay() : '';

// ---------------- room, and the way out when the land is full (5.14) ----------------
// what to say when a kind of building fits nowhere on the land: the fire raised (the land grows), a border brazier just
// past the land (its price), or something taken down
function hRoomWay(kind) {
  const S = HS, N = HFIRE[S.fire + 1], ways = [], bw = hKindWhy('brazier', false), bc = hGoalCost(HB.brazier.lv[0].c).map(p => p[2] + ' ' + p[0]).join(', ');
  if (N && !(N.hall && hHallLv() < N.hall) && !(N.tech && !hTech(N.tech))) ways.push('raise the fire to ' + hNmA(N.n) + ' (the land grows)');
  if (S.fire >= HB.brazier.fire && (!bw || bw.startsWith('not enough'))) ways.push('light ' + hNmA(HB.brazier.lv[0].n) + ' just past the land (' + bc + ')');
  ways.push('take something down');
  return 'no room for ' + hNmA(hNm(kind).toLowerCase()) + ' on the land: ' + ways.slice(0, -1).join(', ') + (ways.length > 1 ? ', or ' : '') + ways[ways.length - 1];
}
// a building goal (hGoalBuild, 69-first-hour.js), named from the one table, with the way out where there is no room.
// Its room is known before it is shown (8.5): where the fire must grow first, the fire's goal says so
function hGoB(kind, verb, s, o) {
  const g = hGoalBuild(kind, verb + ' ' + hNmA(hNm(kind)).toUpperCase(), s, o); if (!g) return null;
  if (!g.fire && g.noroom) { g.room = hRoomWay(kind); g.hint = g.room; }
  return g;
}
// the fire as a goal (hGoalFire), with where its iron is while iron is short
function hGoF(t, s) {
  const g = hGoalFire(t, s); if (!g) return null; const ir = g.parts && g.parts.find(p => p[0] === 'iron' && p[1] < p[2]);
  if (ir && !g.lock) g.why = 'iron: ' + hIronWay();
  return g;
}

// ---------------- what was spent, and where it went (5.18) ----------------
// (1-hearth.js hPay: every price paid is noted here first, with what it was for)
function hGoalSpent(c, what) { if (!c) return; HCOST.forEach((r, k) => { const n = c[k] | 0; if (n > 0) HGL.out.unshift([r, n, (what || '').replace(/\bthe (a|an) /, '$1 '), TOWN.t]); }); if (HGL.out.length > HGLC().spent) HGL.out.length = HGLC().spent; }
// why there is less of a thing in hand than a goal once showed: the last price paid in it since, a sack, or the town
function hGoalWhere(r, lost, since) {
  const q = HGL.out.find(e => e[0] === r && e[3] >= since && e[2]);
  if (q) return hResN(lost, r) + ' went on ' + q[2];
  if (HS.raid || HS.rebuild) return 'raiders carried off ' + hResN(lost, r);
  return hResN(lost, r) + (r === 'food' ? ' was eaten' : r === 'wood' ? ' went on the fire and the town' : ' went on the town\'s own work');
}
// (17-sites.js hSiteCleared, 18-wartable.js: a place cleared by you or yours is yours to tell of: no rival claims it)
function hGoalMine(s) { const T = HS.told, a = T.clr || (T.clr = []); if (s && !a.includes(s.id)) a.push(s.id); }
const hGoalIsMine = s => !!(HS.told.clr && HS.told.clr.includes(s.id));
// (5-folk.js hFolkTalk: the first word with one of the town's own)
function hGoalMet(f) { if (HS && !HS.told.met) { HS.told.met = 1; G.dirty = true; } }

// ---------------- what a goal shows, and that it never goes down (5.18) ----------------
// the high marks of a goal: { [counter]: the most it has shown, ['@' + counter]: when, lo: the fewest a den held }
function hGoalMem(id) {
  const T = HS.told, P = T.gp || (T.gp = {}), O = T.gpo || (T.gpo = []);
  if (!P[id]) { P[id] = {}; O.push(id); while (O.length > HGLC().keep) delete P[O.shift()]; }
  return P[id];
}
// a goal's bars: one to each thing it counts, never under what it has shown; the note under them says why what is in
// hand is less, where the den has filled again, or where the town brings in what is short faster than your hands would
function hGoalShow(g, id) {
  const M = hGoalMem(id), bars = [], notes = [], up = (k, v) => { if (!(v <= (M[k] | 0))) { M[k] = v; M['@' + k] = TOWN.t; } return M[k] | 0; };
  g.id = id;
  // (8.5: a building's goal counts the building, built 0 of 1 and then its own percentage. Its price is no bar: it is
  // the cost under it, with a tick once the store holds it all and red where the store is short)
  const bld = !!(g.build && !g.up && !g.fire && g.parts), parts = bld ? null : g.forge && g.parts ? g.parts.map(p => [p[0], p[2], p[2]]) : g.parts;
  if (parts) for (const [r, have, need] of parts) {
    const n = min(need, up(r, min(have, need))); bars.push({ l: r, n, of: need, have: min(have, need), pk: !g.forge && (HS.stock[r] | 0) < min(have, need) ? 1 : 0 });   // (pk: part of it is still on your back)
    if (have < n && !g.forge) notes.push(hGoalWhere(r, n - have, M['@' + r] | 0));
  }
  if (bld) { bars.push({ l: 'built', n: 0, of: 1, have: 0 }); g.cost = g.parts.map(([r, have, need]) => ({ r, need, have: min(have, need), store: min(need, HS.stock[r] | 0) })); }
  else if (g.of > 0 && isFinite(g.n) && (!g.parts || g.up || g.forge)) {
    const k = g.cl || (g.up ? 'built' : g.forge ? 'forged' : 'done'), real = max(0, min(g.of, round(g.n))), n = min(g.of, up(k, real)); bars.push({ l: k, n, of: g.of, have: real, pct: g.up || g.forge || g.of === 100 });   // (never over its target: a high mark from when the target was bigger is held to it)
    if (g.den) { M.lo = M.lo === undefined ? g.den[0] : min(M.lo, g.den[0]); if (g.den[0] > M.lo) notes.push('the den has filled again: ' + g.den[0] + ' of ' + g.den[1] + ' are back'); }
    else if (real < n) notes.push(g.lost || 'down to ' + real + ' of ' + g.of + ' now');
  }
  if (!notes.length && (parts || bld) && !g.forge) { const H = hGoalHands(g.parts); if (H) notes.push(H); }
  g.bars = bars; g.note = [g.room && g.hint !== g.room ? g.room : '', g.why || '', ...notes].filter(Boolean).join('. ');
  if ((parts || bld) && !g.forge && g.hint === hGoalParts(g.parts)) { g.hint = bars.map(b => b.l + ' ' + b.n + '/' + b.of).join(' · '); g.hintB = 1; }
  // (6.10) a bar is green only with what the store holds: BUILD and RAISE pay out of the store. All of it found but some
  // still on your back, the hint says to bring it home, and the goal's mark points at the hearth
  const found = bld ? g.cost.every(q => q.have >= q.need) && g.cost.some(q => q.store < q.need) : bars.length && bars.every(b => b.have >= b.of) && bars.some(b => b.pk);
  if (found) { g.hint = 'all of it found: bring it home to the store'; g.hintB = 0; if (g.at) g.at = [hMid(), HPLAN.fire + 2]; }
  return g;
}
// (5.15) when the town's own hands bring in what a goal still wants within goals.hands of a day, the warden's are
// better spent elsewhere: the busiest yard and what it brings in a day
function hGoalHands(parts) {
  const lack = parts.filter(p => p[1] < p[2]); if (!lack.length) return '';
  for (const [r, have, need] of lack) { const f = hFlow(r), top = f.parts[0]; if (!(f.net > 0) || !top || top[1] <= 0 || need - have > f.net * HGLC().hands) return ''; }
  const r = lack[0][0], top = hFlow(r).parts[0];
  return 'the ' + top[0] + ' brings in ' + round(top[1]) + ' ' + r + ' a day now: your hands are better spent scouting';
}

// ---------------- the chain (5.15, 5.18) ----------------
// each step: [its name, what it asks (a goal, or null when done or not for now), urgent]. An urgent step behind the
// furthest one reached still comes back, on top; any other is passed for good
const hYoung = () => !HS.army.length && !hNmLv('barracks') && HS.fire < 3;   // (the new early goals: a town already past them is not sent back to them)
const HGOAL = [
  ['rebuild', () => hRebuildGoal(), 1],   // (4.12: after a sack, the way back first: 7-raids.js)
  ['night', () => hGoalNight(), 1],
  ['soldier', () => HS.army.length || !hKindOn('barracks') || !HS.told.trained ? null : hGoalTrain('the last of your soldiers is gone. '), 1],
  ['wood0', () => {
    const S = HS, E = hKeyE(); if (S.fire) return null; const w = floor(hHave('wood')); if (w >= 6) return null; const n = hNodeNearest('log');
    return { t: 'FIND WOOD FOR THE FIRE', s: 'fallen logs lie by the road, both ways. stand by one and hold ' + E, parts: [['wood', min(6, w), 6]], n: min(6, w), of: 6, at: n ? [n.x, n.y] : null, hint: n ? 'the nearest log lies ' + hWay(n.x, n.y) + ' of the stones: hold ' + E + ' by it' : 'wood: hold ' + E + ' at a fallen log' }; }],
  ['spark', () => HS.fire ? null : { t: 'STRIKE THE SPARK', s: 'go to the ring of cold stones and press ' + hKeyE(), at: [hMid(), HPLAN.fire + 2], hint: 'press ' + hKeyE() + ' at the stones' }],
  ['house', () => hGoB('house', 'RAISE', 'open BUILD' + hKeyAfter('build') + ' and put one down on the land by the fire')],
  ['store', () => hGoB('store', 'BUILD', 'the pile by the fire holds only 40 of each')],
  ['lumber', () => { const gr = HC.sanct && HC.sanct.grove; return hGoB('lumber', 'BUILD', gr ? 'its folk fell the old timber of the grove ' + hWay(gr.x, gr.y) + ', and bring wood in while you are away' : 'its folk bring wood in while you are away'); }],
  ['farm', () => hGoalBuild('farm', 'PLANT A FIELD', 'on open land by the fire. more than three mouths need feeding')],
  ['camp', () => HS.fire < 2 ? hGoF('RAISE THE HEARTH TO A ' + HFIRE[2].n, 'the light takes in more ground. ' + (mobileDevice ? 'tap' : 'click') + ' the hearth, or press ' + hKeyE() + ' at it') : null],
  ['brazier', () => {
    const p = hSanctAt('oldfire'), B = BALANCE_CONFIG.sanctuary.brazier, E = hKeyE(); if (!p || hSanctLitGoal()) return null; const parts = [['wood', min(B.wood, floor(hHave('wood'))), B.wood]];
    return { t: 'REKINDLE THE BORDER BRAZIER', s: 'the cold brazier stands ' + hWay(p.x, p.y) + ' of the fire, just off the street. hold ' + E + ' by it: its light claims ground of its own', parts, n: parts[0][1], of: B.wood, at: [p.x, p.y], hint: hGoalReady(parts) ? 'ready: hold ' + E + ' by the brazier' : hGoalParts(parts) }; }],
  ['mason', () => hGoB('mason', 'BUILD', 'stone for cottages, barns and walls')],
  ['palisade', () => {
    const cm = hSanctCamp(), E = hKeyE(); if (!cm || hSanctScoutGoal()) return null; const o = hSanctAt('overlook');
    return { t: 'SCOUT THE BANDIT PALISADE', s: 'outlaws hold a palisade ' + hWay(cm.x, cm.y) + (hSanctAt('sign') ? ': the signpost on that road points the way' : '') + '. ' + (o ? 'count them from the cairn on the ridge before it: hold ' + E + ' there' : 'go near enough to count the stakes') + ". don't go in", at: o ? [o.x, o.y] : [cm.x, cm.y], hint: "don't go in: count them from the ridge, then come home" }; }],
  ['home', () => {
    const S = HS, u = HU.cmd, cm = hSanctCamp(); if (!cm || !S.sanct || !S.sanct.scout || S.told.scoutHome) return null;
    if (u && hAtHome(u.x) && abs(u.y - 184) < 160) { S.told.scoutHome = 1; G.dirty = true; return null; }
    return { t: 'COME HOME', s: 'you have seen what holds the palisade. come back to the fire: a drill yard is next', at: [hMid(), HPLAN.fire + 2], hint: 'the fire lies ' + (u ? hWay(hMid() - u.x + hMid(), 184 - u.y + 184) : 'home') + ' of you' }; }],
  ['wreck', () => hYoung() ? hGoalWreck() : null],
  ['meet', () => hYoung() ? hGoalMeet() : null],
  ['salve', () => hYoung() ? hGoalSalve() : null],
  ['shrine', () => hYoung() ? hGoalShrine() : null],
  ['drill', () => hGoB('barracks', 'MARK OUT', 'the road is not safe, and a light draws more than wanderers')],
  ['train', () => HS.army.length ? null : hGoalTrain('')],
  ['great', () => HS.fire < 3 ? hGoF('RAISE A ' + HFIRE[3].n, 'the land grows, and the light reaches further') : null],
  ['scout', () => { const g = hScoutGoal(); if (g) g.cl = 'seen'; return g; }],   // (4.11: an early look at the country: 18-wartable.js)
  ['forge', () => hGoB('forge', 'BUILD', 'it smelts ore into iron, and makes you a sword: the club is out-reached by every spear')],
  ['sword', () => hGoalSword()],
  ['den', () => hGoalDen()],
  ['tower', () => { const g = HS.raids ? hGoB('tower', 'RAISE', 'someone up high sees a raid sooner, tells you what is in it, and shoots') : null; return g && !g.fire && !g.noroom ? g : null; }, 1],   // (an urgent one that fits nowhere waits: it never puts the raise of the fire on top)
  ['gate', () => HS.raids || hWallLv() || hGateGoing() ? hGoalGate() : null, 1],   // (8.7: and once a gate stands or goes up, until both roads are shut)
  ['kennel', () => HS.told.kennel ? null : hGoB('kennel', 'BUILD', 'what lived in a den you have cleared can be brought home and tamed', { opt: 1 })],
  ['young', () => hHas('kennel') && !HS.beasts.length && !HS.told.beast ? { t: 'BRING A YOUNG ONE HOME', s: 'a den you have cleared has one left alone in it, for a few days. it wants meat from your pack: hunt on the way' } : null],
  ['mine', () => hGoB('mine', 'DIG', 'its folk bring ore in from the hills. you can dig it yourself too')],
  ['table', () => HS.told.table ? null : { t: 'LOOK AT THE WAR TABLE', s: hTableWay() + ': the whole country, who holds what, and where a squad could be sent without you', hint: mobileDevice ? 'WAR TABLE opens it' : hKeyLetter('map') + ' opens the map; ' + hKeyLetter('board') + ', the war table' }],   // (6.8: one tab over the map: 97-map.js. 6.5: the letters from the key table)
  ['sawmill', () => hGoB('sawmill', 'BUILD', 'two wood make a plank. the better buildings all want planks')],
  ['council', () => hGoB('council', 'RAISE', 'the council learns what makes every trade better. the high fires need it')],
  ['tier2', () => !HS.res && !Object.keys(HS.tech).length && hTierLv() < 2 ? hGoalTier() : null],   // (the council learns nothing for a camp: 45-tiers.js)
  ['study', () => !HS.res && !Object.keys(HS.tech).length ? { t: 'SET THE COUNCIL TO WORK', s: hBook() + ': the upgrade trees. choose what the council learns first', hint: hBook() + ': choose a first study' } : null],
  ['beacon', () => HS.fire < 4 ? hGoF('RAISE A ' + HFIRE[4].n, 'ember glows in shards out in the wild') : null],
  ['stoneworks', () => hGoB('stoneworks', 'BUILD', 'two stone make a dressed block. stone houses and the high fires want blocks')],
  ['tier3', () => !hTech('steel') && !HS.res && hTierLv() < 3 ? hGoalTier() : null],   // (what is in the second column wants a village)
  ['steel', () => hTech('steel') ? null : { t: 'LEARN STEELMAKING', s: hBook() + ': in the tree of the forge. the council can learn it in a village', n: HS.res && HS.res.id === 'steel' ? round(HS.res.p * 100) : 0, of: 100, cl: 'learned' }],
  ['temper', () => (HS.made.steel || 0) >= 1 ? null : { t: 'TEMPER STEEL', s: 'have ' + hNmStep('forge', 3) + ', give it hands, and set it to TEMPER STEEL' }],
  ['high', () => HS.fire < 5 ? hGoF('RAISE A ' + HFIRE[5].n, hFireLad(5).toLowerCase() + ': wants planks and blocks, and ' + hNmA(hNm('council')).toLowerCase() + ' in the town') : null],
  ['tier', () => hGoalTier()],   // (from here on, the next step of the town; then the deeds)
  ['deed', () => { const D = hNextDeed(); return D ? { t: D.n, s: D.d + '. a deed: +' + D.rn + ' renown', n: D.at ? min(D.of, D.at(HS)) : undefined, of: D.of, sub: D.id } : null; }]
];
const hBook = () => hKey('upgrades');   // (the upgrade trees, in the ledger: 46-trees.js)

// what to do next, while the town is young: the first step not done, never one passed (bar the urgent ones)
function hGoal() {
  if (!HS || !HS.told) return null; const T = HS.told; if (HS.army.length && !T.trained) T.trained = 1; let far = T.gf ? HGOAL.findIndex(q => q[0] === T.gf) : -1, g = null, at = -1;
  for (let i = 0; i < HGOAL.length; i++) {
    const q = HGOAL[i]; if (i < far && !q[2]) continue;
    const r = q[1](); if (!r) continue; g = r; at = i; break;
  }
  if (!g) return null;
  const id = HGOAL[at][0] + (g.sub ? ':' + g.sub : g.fire ? ':' + g.fire : g.build ? ':' + g.build : ''), early = at < far;
  if (at > far) { T.gf = HGOAL[at][0]; far = at; }
  // (an urgent one, behind the furthest: what it pushed aside is named on the card, and comes back after it)
  if (early && far >= 0) { const F = T.gft; if (F && F !== g.t) g.wait = F; if (T.gint !== id) { T.gint = id; G.dirty = true; } }
  else { if (T.gint && T.gint !== id && TOWN.t - HGL.sayT > 60) { HGL.sayT = TOWN.t; hSay('Back to what was in hand: ' + g.t.toLowerCase() + '.', '#ffd35a'); } T.gint = 0; if (T.gft !== g.t) T.gft = g.t; }
  // (the re-playtest: at the first dusk the card sent a warden who stood at home out to the shrine, and once they were
  // out of the town called them home again. While the first night is coming, a goal out past the town waits for the
  // morning, and the card names it)
  if (hGoalDusk() && g.at && !hGoalInTown(g.at[0], g.at[1])) return hGoalShow({ t: 'NIGHT IS COMING', s: 'stay in the light, by the fire, until the night has passed', hint: 'by the fire until morning', wait: g.t }, 'night:dusk');
  return hGoalShow(g, id);
}

// ---------------- the goals of their own ----------------
// (the first evenings, while the first night is still to come: from goals.dusk on the clock until deep night)
function hGoalDusk() { const S = HS, c = ((G.clock % 1) + 1) % 1; return !!S.fire && !S.told.night1 && hTownDay() <= BALANCE_CONFIG.night.first.byDay && c > HGLC().dusk && c < .66; }
const hGoalInTown = (x, y) => hAtHome(x) && abs(y - 184) < 160;
// (defend) the first night: wolves at the edge of the light (69-first-hour.js hNightOneTick sends them). Before it,
// while the first dusk comes and you are out of the town, home by dark
function hGoalNight() {
  const S = HS, u = HU.cmd; if (!u || !S.fire) return null;
  if (S.told.night1 === 1 && HFH.n1) {
    const all = HFH.n1, gone = all.filter(w => w.dead || w.gone || (w.sq && w.sq.wb && (w.sq.wb.st === 'flee' || w.sq.wb.st === 'gone'))).length, near = all.filter(w => !w.dead && !w.gone).sort((a, b) => hypot(a.x - u.x, a.y - u.y) - hypot(b.x - u.x, b.y - u.y))[0];
    return { t: 'HOLD THE LIGHT', s: 'wolves at the edge of the light. they will not come into it: strike one and they run, or keep by the fire until dawn', n: gone, of: all.length, cl: 'driven off', at: near ? [near.x, near.y] : null, hint: (all.length - gone) + (all.length - gone === 1 ? ' wolf' : ' wolves') + ' still at the edge of the light' };
  }
  if (hGoalDusk() && !hGoalInTown(u.x, u.y)) return { t: 'BE HOME BY DARK', s: 'night is coming, and a light draws more than wanderers. be by the fire when it falls', at: [hMid(), HPLAN.fire + 2], hint: 'the fire lies ' + hWay(hMid() - u.x + hMid(), 184 - u.y + 184) + ' of you' };
  return null;
}
// (make) a soldier: from THE ARMY or the drill yard's card, someone with no trade (or a hand from a yard) and a little iron
function hGoalTrain(pre) {
  const k = hKindOn('barracks'), p = hTrainPick(), c = HCLS.bow.c;   // (8.2: who TRAIN takes, and from where: 6-army.js)
  return { t: 'TRAIN A SOLDIER', s: pre + 'open THE ARMY' + hKeyAfter('army') + ' or the ' + hNm('barracks', hNmLv('barracks')).toLowerCase() + "'s card and choose an arm. it takes someone with no trade, or a hand from a yard, and a little iron (a bowman " + (c[2] | 0) + ')' + hIronFor(c[2] | 0, ': '), n: 0, of: 1, cl: 'trained', at: k ? hLotAt(k) : null, hint: p ? hTrainWho(p) + ': ready to train' : HTRN_NOBODY };
}
// (explore) the first iron: the wreck nearest the fire
function hGoalWreck() {
  const need = HGLC().wreck.iron, have = floor(hHave('iron')), w = hIronWreck(); if (have >= need || !w) return null; const parts = [['iron', have, need]];
  return { t: 'SEARCH THE WRECK', s: 'a wrecked cart lies ' + hWay(w.x, w.y) + ' of the fire, on the road. stand by it and hold ' + hKeyE() + ': soldiers and swords want iron, and so does a great fire', parts, n: have, of: need, at: [w.x, w.y], hint: 'iron: search the wreck ' + hWay(w.x, w.y) };
}
// (meet) a word with one of the town's own
function hGoalMeet() {
  const S = HS; if (S.told.met) return null; const f = S.folk.find(q => !q.out && !q.in) || S.folk[0]; if (!f) return null;
  return { t: 'MEET ' + f.n.toUpperCase(), s: f.n + ' has come to stay by your fire. walk up and press ' + hKeyE() + ': everyone here has something to say, and a trade to tell of', at: [f.x, f.y], hint: 'press ' + hKeyE() + ' by ' + f.n };
}
// (make) a salve, boiled down at the hearth: food and a little wood
function hGoalSalve() {
  const S = HS; if (S.told.salve1 || S.gear.salve >= hSalveMax()) return null;   // (8-panels.js hMakeSalve marks it made; one who carries all they can has no use for it)
  const c = HGEAR_SALVE.c.slice(); while (c.length < HCOST.length) c.push(0); c[HCOST.indexOf('food')] = hSalveFood(); const parts = hGoalCost(c);
  return { t: 'BOIL A SALVE', s: 'at the hearth: press ' + hKeyE() + ' at it, then SALVE. ' + hSalveFood() + ' food and ' + HGEAR_SALVE.c[0] + ' wood, boiled down: it heals you where you stand', parts, n: 0, of: 1, at: hGoalReady(parts) ? [hMid(), HPLAN.fire + 2] : null, hint: hGoalReady(parts) ? 'ready: SALVE, on the hearth\'s card' : hGoalParts(parts) };
}
// (explore) the runic shrine
function hGoalShrine() {
  const p = hSanctAt('runes'); if (!p || HS.sanct.runes) return null;
  return { t: 'KNEEL AT THE RUNIC SHRINE', s: 'old stones stand ' + hWay(p.x, p.y) + ' of the fire, cut with runes. kneel there: hold ' + hKeyE() + '. ' + (HSPELL_ON ? 'what is cut in them is worth knowing' : 'they close your wounds, once a day'), at: [p.x, p.y], hint: 'the shrine lies ' + hWay(p.x, p.y) + ' of the fire' };
}
// (make) the first weapon
function hGoalSword() {
  const S = HS, E = hKeyE(); if (S.gear.w >= 1) return null; const W = HGEAR_W[1], parts = hGoalCost(W.c), k = hKindOn('forge'), o = hOrders().find(q => q.k === 'gear' && q.ref === W.n), fn = hNm('forge', hNmLv('forge')).toLowerCase();
  const g = { t: 'MAKE A COPPER SWORD', s: o ? 'it is on the anvil at the ' + fn + '. stand by it: your hands count' : 'at the ' + fn + (mobileDevice ? '' : ' (press ' + E + ' at it, or FORGE, ARMS)') + ': ' + (W.c[2] | 0) + ' iron' + hIronFor(W.c[2] | 0, '. ') + '. then stand at the anvil', parts, at: k ? hLotAt(k) : null, hint: o ? 'forging: ' + hOrderWords(o) : hGoalReady(parts) ? 'ready: FORGE it at the ' + fn : hGoalParts(parts) };
  if (o) { g.forge = 1; g.n = round(o.b * 100); g.of = 100; }
  return g;
}
// the den the young town is sent to: the home vale's; where the vale had no room for one (about one world in a hundred),
// the nearest there is, whatever lives in it
function hDenFirst() {
  let den = null, far = 1e12; for (const q of HC.sites || []) if (q.kind === 'den') { const d = HC.regs[q.reg].home ? 0 : hypot(q.x - hMid(), q.y - 184); if (d < far) { far = d; den = q; } }
  return den;
}
// (fight) the wolf den of the vale: how many it has lost, never fewer; when it fills again, the card says so
function hGoalDen() {
  const S = HS, den = hDenFirst(); if (!den || hLandOf(den).c || S.army.length >= 9) return null;
  const left = hSiteCount(den), of = max(left, hSiteComp(den).length), who = hDenKind(den); if (!left) return null;
  return { t: 'CLEAR ' + hSiteName(den).toUpperCase(), s: 'it lies ' + hWay(den.x, den.y) + ' of the fire. take your soldiers: ' + (mobileDevice ? "touch a squad's row, then FOLLOW ME" : 'hold ' + hKeyLetter('orders') + ', then FOLLOW ME') + (HSPELL_ON ? '. your sword and the bolt do the rest' : '. your sword does the rest'), n: of - left, of, cl: 'cleared', den: [left, of], at: [den.x, den.y], hint: left + ' ' + (left === 1 ? who : who === 'wolf' ? 'wolves' : who + 's') + ' left in it' + hWornWord(den) + ' · soldiers with you: ' + S.army.length };   // (4.14: a hunt thrown back from it shows here: 18-wartable.js)
}
// (defend) a road shut: the palisade and gate
// (8.7) laid out, a gate goes up by hand and the card counts it (built, then its %); once one stands, the road still
// open is the goal, with its price, until a gate stands across it too
function hGoalGate() {
  const lv = hWallLv(), open = [-1, 1].filter(sd => !hGateOf(sd).lv); if (!open.length) return null; const N = HGATE[1], E = hKeyE(), going = open.find(sd => hGateOf(sd).up);
  if (going) { const g = hGateOf(going), w = hSideW(going); return { t: lv ? 'CLOSE THE ' + w.toUpperCase() + ' ROAD' : 'RAISE ' + hNmA(N.n).toUpperCase(), s: 'its gate is going up at the ' + w + ' lamp: whoever has no trade builds it by day. stand by it and hold ' + E + ' to help', n: round(g.b * 100), of: 100, up: 1, build: 'gate', sub: lv ? w : 'first', at: [hGateX(going), 184], hint: 'hold ' + E + ' at it: your hands count' }; }
  if (!lv && !hCraftKnown('gate')) return hCraftGoal('gate');   // (U.5: 98-craft.js)
  const parts = hGoalCost(N.c);
  if (lv) { const sd = open[0], w = hSideW(sd); return { t: 'CLOSE THE ' + w.toUpperCase() + ' ROAD', s: 'the palisade stands, but the ' + w + ' road runs straight into the street. BUILD a gate across it, at its lamp', parts, build: 'gate', sub: w, at: [hGateX(sd), 184], hint: hGoalReady(parts) ? 'ready: BUILD, ' + N.n + ', at the ' + w + ' lamp' : hGoalParts(parts) }; }
  const u = HU.cmd, sd = u && u.x > hMid() ? 1 : -1;   // (6.8: the gateway on your side of the fire is the goal's place: the arrow, the map and the light on it find it)
  return { t: 'RAISE ' + hNmA(N.n).toUpperCase(), s: (mobileDevice ? 'tap' : 'click') + ' the road at either lamp, and BUILD the ' + N.n.toLowerCase() + '. they must break it before they are in the street', parts, build: 'gate', sub: 'first', at: [hGateX(sd), 184], hint: hGoalReady(parts) ? 'ready: BUILD, ' + N.n : hGoalParts(parts) };
}
// the next step of the town (45-tiers.js hTierGoal), with what is lost said where a need it had is wanted again
function hGoalTier() { const g = hTierGoal(); if (!g) return null; g.sub = 't' + (hTierLv() + 1); g.cl = 'done'; g.lost = 'not all of it stands now: ' + g.s.split('. ')[0]; return g; }

// the line under a goal's name: none where it only says again what its bars count
const hGoalHint = g => g.hintB ? '' : g.hint || '';
// ---------------- the bars, drawn (35-ledger.js: the task at hand, and QUESTS) ----------------
// how tall a goal's bars and its note are, at a width
// (6.3: nothing here is cut. The counters in full, the bars the same length and as short as the longest counter needs, down
// to barMin; a counter wider still stands on lines of its own over a bar the whole width. The note and the wait, wrapped)
const hGoalSay = B => B.l + ' ' + (B.pct ? B.n + '%' : B.n + '/' + B.of);
const hGoalBarsCw = (g, w) => min(max(w >> 1, w - BALANCE_CONFIG.readable.barMin - 4), max(0, ...(g.bars || []).map(B => textW(hGoalSay(B)))) + 2);
const hGoalBarsH = (g, w) => { const cw = hGoalBarsCw(g, w); return (g.bars || []).reduce((a, B) => a + 9 + (textW(hGoalSay(B)) > cw ? wrapText(hGoalSay(B), w).length * 9 : 0), 0) + (g.cost ? 10 : 0) + (g.note ? wrapText(g.note, w).length * 9 : 0) + (g.wait ? wrapText('waiting: ' + g.wait.toLowerCase(), w).length * 9 : 0); };
// (8.5) a building goal's price, under its bar: a tick before it once the store holds it all; each thing's number red
// where the store is short of it, and in the ember's colour where the rest of it is on your back
function hGoalCostDraw(c, x, y, g, ink, bad) {
  let cx = x; if (g.cost.every(q => q.store >= q.need)) { c.drawImage(HUI_IC.tick, cx, y + 1); cx += 10; }
  for (const q of g.cost) { const s = String(q.need); c.drawImage(HICON[q.r], cx, y); drawText(c, s, cx + 10, y + 1, q.store >= q.need ? ink : q.have >= q.need ? HUI.ember : bad); cx += 15 + textW(s); }
}
// one bar to a thing it counts, its counter beside it; what has gone from it since it was shown, in red over its end;
// the note, and what waits behind an urgent goal. Returns the y under them
function hGoalBarsDraw(c, x, y, w, g, ink, bg) {
  const cw = hGoalBarsCw(g, w); let ly = y;
  for (const B of g.bars || []) {
    const s = hGoalSay(B), own = textW(s) > cw, bw = own ? w : w - cw - 4, k = clamp(B.n / B.of, 0, 1), kh = clamp(B.have / B.of, 0, 1);
    if (own) for (const l of wrapText(s, w)) { drawText(c, l, x, ly + 1, ink); ly += 9; }
    hBar(c, x, ly + 3, bw, 3, k, B.n >= B.of && !B.pk ? HUI.good : HUI.ember, { ticks: B.pct ? 0 : min(10, B.of), shine: 1, bg });
    if (kh < k) { c.fillStyle = 'rgba(143,47,54,.75)'; c.fillRect(x + round(bw * kh), ly + 3, max(1, round(bw * (k - kh))), 3); }
    if (!own) drawText(c, s, x + w - textW(s), ly + 1, ink); ly += 9;
  }
  if (g.cost) { hGoalCostDraw(c, x, ly, g, ink, bg ? '#8f2f36' : HUI.bad); ly += 10; }
  if (g.note) for (const l of wrapText(g.note, w)) { drawText(c, l, x, ly, '#8f2f36'); ly += 9; }
  if (g.wait) for (const l of wrapText('waiting: ' + g.wait.toLowerCase(), w)) { drawText(c, l, x, ly, ink); ly += 9; }
  return ly;
}
