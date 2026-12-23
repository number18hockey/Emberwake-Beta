// ============================================================
//  THE STORE'S FLOW (brief 5.5, 5.6, 5.16, 5.17). What comes into the store each day and what goes out of it, and from
//  where; a word before wood or food runs out, and before a spend leaves the fire short for the night; the near wood
//  that is always there; the realm market's staples; a hound that runs down game; the world's own traits, where they
//  matter here; and, home again, what came in while you were out.
//  Numbers: BALANCE_CONFIG.flow (and gather.back and gather.home: the near wood that grows back)
// ============================================================

// one yard in the flow is called what its card calls it
const hFlowName = L => hDef(L).n.toLowerCase();
// ---------------- the clock's day ----------------
// The clock runs at the world's pace and the season's (traitClock, seasonClock: a long night is slow to pass), so a day
// by the clock is not always 36,000 ticks, nor its light 21,600: the flow is told in the clock's days, what the store
// truly does between one dawn and the next. The light at a time of day (14-main/1-main.js updateSun); the yards work
// while it is over .3 (1-hearth.js), a gate is mended while it is not under .3 (7-raids.js hGateTick)
const hDnAt = c => c < .06 ? .5 + c / .12 : c < .54 ? 1 : c < .66 ? 1 - (c - .54) / .12 : c < .94 ? 0 : (c - .94) / .12;
const hPace = c => traitClock(c) * seasonClock(c);
// the ticks from the clock's c0 (now) over t of the clock's days: all of them, and those the yards work in
function hSpan(t, c0) {
  if (c0 === undefined) c0 = ((G.clock % 1) + 1) % 1; let all = 0, lit = 0; if (!(t > 0)) return { all, lit }; const n = max(1, ceil(t / .005)), dc = t / n;
  for (let i = 0; i < n; i++) { const c = (c0 + (i + .5) * dc) % 1, dt = 36000 * dc / max(.05, hPace(c)); all += dt; if (hDnAt(c) > .3) lit += dt; }
  return { all, lit };
}
// a whole day of the clock, worked out again only when the pace changes (a season, or the world)
// a yard's work in a day of the clock, as its card tells it
const hLotDay = (L, n) => hLotRate(L, n) * hDayTicks().lit / 21600;
// the fire's wood over this world's own day (its clock runs at its own pace): one figure wherever it is shown
const hFireDayHere = () => hFireDay() * hDayTicks().all / 36000;
function hDayTicks() { const key = hPace(.3) + ',' + hPace(.8); if (HEC.dayK !== key) { HEC.dayK = key; HEC.dayT = hSpan(1, 0); } return HEC.dayT; }
// a gate being mended takes a piece of wood for every twenty it mends, by day and by night (7-raids.js hGateTick: one
// every 12 ticks; by day only with BALANCE_CONFIG.gate.mendNight 0): at most this much in the day to come, never more
// than what is left to mend, and none of the wood the fire is kept (hKeep: the mending stops short of it)
function hGateWoodDay() {
  const S = HS; let w = 0; for (const s of ['w', 'e']) { const g = S.gate && S.gate[s]; if (!g || !g.lv) continue; const most = HGATE[g.lv].hp; if (g.hp < most) w += min((most - g.hp) / 20, hDayTicks()[BALANCE_CONFIG.gate.mendNight ? 'all' : 'lit'] / 12 / 20); }
  return min(w, max(0, S.stock.wood - 1 - hKeep('wood')));
}
// the wood the gates took in the last day, piece by piece (HEC.gw: the tick of each, for this world). A gate struck every
// night takes its wood every morning and stands whole between: what eats the store is what it has been eating, and the
// flow counts the gate at the more of the two, what it took in the last day and what it has to mend now
function hGateWoodNote() { let L = HEC.gw; if (!L || L.w !== WORLD.id) L = HEC.gw = { w: WORLD.id, a: [] }; L.a.push(HU.t); if (L.a.length > 400) L.a.splice(0, L.a.length - 400); }
function hGateWoodWas() {
  const L = HEC.gw; if (!L || L.w !== WORLD.id) return 0; const A = L.a, t0 = HU.t - hDayTicks().all;
  if (A.length && A[A.length - 1] > HU.t) A.length = 0;   // (the clock went back: a load)
  while (A.length && A[0] < t0) A.shift(); return A.length;
}
// what a day brings into the store and takes out of it, as things stand: { parts: [[what, a day, by day only]], net,
// lit, all }. Every yard and workshop, the mouths, the fire and a gate being mended: what the store does by itself, so
// that the net is what it will truly do (the warden's own hands, raids, trade and spending aside). lit: what comes and
// goes only while the yards work (in the light), all: what goes day and night. hRate is its net (21-economy.js)
function hFlow(res) {
  const S = HS, by = new Map(), add = (n, v, d) => { if (v) { const q = by.get(n) || [0, d]; q[0] += v; by.set(n, q); } }, T = hDayTicks(), lit = T.lit / 21600, all = T.all / 36000;   // (a yard's rate is for 21,600 ticks of light; a mouth's and the fire's for 36,000)
  for (const k in S.lots) { const L = S.lots[k], D = HB[L.k]; if (L.lv < 1 || !hJob(D)) continue; const n = hWorkers(k); if (!n) continue; const d = hLotRate(L, n) * lit, m = hRecipe(L); if (hLotRes(L) === res) add(hFlowName(L), d, 1); if (m && m.in[res]) add(hFlowName(L), -d * m.in[res], 1); }
  if (res === 'food') { const n = S.folk.length + S.army.length; add(n + (n === 1 ? ' mouth' : ' mouths'), -max(0, n - 3) * 8 * (1 - hThrift()) * hModeK('eat') * all, 0); }   // (the first three find their own: 1-hearth.js)
  if (res === 'wood') { if (S.fire && !(S.doused > 0)) add('the fire', -hFireDayHere(), 0); add('the gate', -max(hGateWoodDay(), min(hGateWoodWas(), max(0, S.stock.wood - 1 - hKeep('wood')))), BALANCE_CONFIG.gate.mendNight ? 0 : 1); }   // (a gate is mended by day, and by night too with gate.mendNight: 7-raids.js hGateTick)
  let net = 0, sl = 0, sa = 0; for (const q of by.values()) { net += q[0]; if (q[1]) sl += q[0]; else sa += q[0]; }
  return { parts: [...by].map(([n, q]) => [n, q[0], q[1]]).filter(p => abs(p[1]) >= .5).sort((a, b) => b[1] - a[1]), net, lit: sl, all: sa };
}
// the parts as words: '+120 woodcutters' camp, -18 the fire, -12 the gate' (the largest first, of each sign)
const hFlowWords = (f, most = 4) => f.parts.slice().sort((a, b) => abs(b[1]) - abs(a[1])).slice(0, most).map(p => (p[1] > 0 ? '+' : '-') + round(abs(p[1])) + ' ' + p[0]).join(', ');
// what eats it: 'the fire takes 18 a day, the gate 12', '9 mouths take 47 a day'
const hFlowEats = f => f.parts.filter(p => p[1] < 0).sort((a, b) => a[1] - b[1]).slice(0, 3).map((p, i) => (/^(the |\d)/.test(p[0]) ? '' : 'the ') + p[0] + (i ? ' ' : / mouths$/.test(p[0]) ? ' take ' : ' takes ') + round(-p[1]) + (i ? '' : ' a day')).join(', ');
// how long what is in the store lasts, in the clock's days, walking the clock on from now: what the yards and workshops
// bring and take comes in the light only, what the mouths and the fire take goes on day and night, so a store that
// lasts the day can still run dry in the night. Infinity if it lasts past most days. (It is out under hLow: one, or for
// the wood while the fire burns, a feed: the fire takes nothing smaller)
const hLow = res => res === 'wood' && HS.fire ? hFeedCost() : 1;
function hLasts(res, most = BALANCE_CONFIG.flow.warn.days, f = hFlow(res)) {
  const T = hDayTicks(), dc = .005, c0 = ((G.clock % 1) + 1) % 1, lo = hLow(res); let s = HS.stock[res]; if (s < lo) return 0; if (f.lit >= 0 && f.all >= 0) return Infinity;
  for (let d = 0; d < most; d += dc) { const c = (c0 + d + dc / 2) % 1, k = 36000 * dc / max(.05, hPace(c)); s += f.all * k / max(1, T.all) + (hDnAt(c) > .3 ? f.lit * k / max(1, T.lit) : 0); if (s < lo) return d + dc; }
  return Infinity;
}
// when that is, said as the day says it: before dusk, tonight, before dawn, tomorrow, tomorrow night, in 3 days. (A day
// is ten minutes: the game says a span within it by the time of day, never in hours. 5.10)
function hWhenWord(d) {
  const c0 = ((G.clock % 1) + 1) % 1, at = c0 + max(0, d), day = floor(at), c = at - day;
  if (day === 0) return c < .66 ? 'before dusk' : c < .94 ? 'tonight' : 'before dawn';
  if (day === 1) return c < .06 ? 'before dawn' : c < .4 ? 'tomorrow morning' : c < .66 ? 'tomorrow' : c < .94 ? 'tomorrow night' : 'before the next dawn';
  return 'in ' + max(2, round(d)) + ' days';
}
// the time from now to morning, in days (morning: the clock's 0.06, when the yards go back to work)
const hToMorning = () => { const c = ((G.clock % 1) + 1) % 1; return c < .06 ? .06 - c : 1.06 - c; };
// the wood the fire takes in the next t days: it burns its fuel at its pace and is fed half a fuel at a time (hFeedCost
// a feed) whenever it falls under .45 (1-hearth.js hearthTick)
function hFireNeed(t) {
  const S = HS; if (!S.fire || S.doused > 0) return 0; const b = (.5 + .25 * S.fire) * hFuelK() / 36000; if (b <= 0) return 0;   // (fuel a tick)
  const k = hSpan(t).all, first = max(0, S.fuel - .45) / b; return k <= first ? 0 : ceil((k - first) / (.5 / b)) * hFeedCost();
}
// what of the store's wood could go on something now without the fire going short before morning: the wood in store
// and what the yards bring in before dusk, less what the workshops and a gate take before then and the fire till morning
function hWoodSpare() {
  const S = HS, c = ((G.clock % 1) + 1) % 1, f = hFlow('wood'), T = hDayTicks(), left = c < .624 && T.lit > 0 ? hSpan(.624 - c).lit / T.lit : 0; let by = 0;   // (.624: the light falls to .3, and the yards stop)
  for (const [n, v] of f.parts) if (n !== 'the fire') by += v;
  return S.stock.wood + by * left - hFireNeed(hToMorning());
}

// ---------------- the warnings ----------------
// what a running-low warning says, and what would mend it: { when, eats, fix }, or null while there is no need
function hRunsOut(res) {
  const S = HS; if (res === 'wood' && !S.fire) return null; const f = hFlow(res); if (!f.parts.some(p => p[1] < 0)) return null;   // (nothing eats it: nothing runs out)
  const d = hLasts(res, BALANCE_CONFIG.flow.warn.days, f); if (d >= BALANCE_CONFIG.flow.warn.days) return null;
  return { when: hWhenWord(d), eats: hFlowEats(f), fix: hRunsFix(res), d, out: S.stock[res] < hLow(res) };
}
// 'Wood runs out tonight', or once it has: 'The store is out of food', 'The store has too little wood' (what the fire takes
// of it, or how many mouths there are, comes after)
const hRunsWords = (res, R) => R.out ? (res === 'wood' ? 'The store has too little wood' : 'The store is out of ' + res) : cap1(res) + ' runs out ' + R.when;
function hRunsFix(res) {
  const S = HS, realm = hRealmOn() ? ', or buy ' + res + ' in the realm (' + hKey('realm') + ')' : '';
  if (res === 'food') return (hHas('farm') ? 'another FIELD (10 wood)' : 'a FIELD (10 wood)') + (S.beasts.some(b => b.k === 'hound' && b.role === 'heel') ? ', hunting with your hound' : '') + realm;
  const key = Object.keys(S.lots).find(k => S.lots[k].k === 'lumber' && S.lots[k].lv > 0 && hWorkers(k) < hHands(S.lots[k]));
  return (key ? 'more hands at the ' + hFlowName(S.lots[key]) : hHas('lumber') ? 'a second woodcutters\' camp' : 'a WOODCUTTERS\' CAMP') + (!hTech('axes') && hHallLv() ? ', IRON AXES from the council' : '') + realm;
}
// the fire's night: at dusk, can the store feed it till morning (the yards bring nothing in the dark)?
function hFireNight() { const S = HS; if (!S.fire || S.doused > 0) return null; const need = hFireNeed(hToMorning()); return hStockN('wood') < need ? { need, have: hStockN('wood') } : null; }
// looked at every so often: a line in the feed when wood or food will run out within flow.warn.days (never twice in
// flow.warn.again, nor the same words again within twice that: the line is said again when it changes), or is out; and
// at dusk when the store cannot feed the fire till morning. HEC.warn holds what stands, for the stock chips and WORTH
// DOING NOW
function hStoreWatch() {
  const S = HS, W = BALANCE_CONFIG.flow.warn; if (!S || TOWN.t % W.look) return; const w = HEC.warn || (HEC.warn = {}), said = HEC.said || (HEC.said = {}), sw = HEC.saidW || (HEC.saidW = {});
  for (const res of ['wood', 'food']) {
    const R = hRunsOut(res), at = said[res] === undefined ? -1e9 : said[res], words = R ? hRunsWords(res, R) : ''; w[res] = R; if (!R || HU.t - at < W.again || (sw[res] === words && HU.t - at < 2 * W.again)) continue;
    said[res] = HU.t; sw[res] = words; hSay(words + ': ' + R.eats + '.', '#ff9a8a'); hSay('What would help: ' + R.fix + '.', '#ffc27a');   // (the fix on a line of its own: a feed line is cut to its width)
  }
  const c = ((G.clock % 1) + 1) % 1, eve = c >= W.eve && c < W.eve + .1;
  if (eve && HEC.eveDay !== hTownDay()) { HEC.eveDay = hTownDay(); const N = hFireNight(); w.fire = N; if (N) { said.fire = HU.t; hSay('The store can\'t feed the fire tonight: ' + N.have + ' wood, and it wants ' + N.need + ' before dawn.', '#ff9a8a'); } }
  else if (w.fire && hStockN('wood') >= w.fire.need) w.fire = null;
}

// ---------------- the near wood ----------------
// (5.16) a few logs and a stone always lie within flow.near.r of the town's edge, out past the walls: when there are
// fewer with something left in them, a tree comes down (or a stone shows through) on clear grass there. They are kept
// in the save (S.xn) and laid again on the country when it is built
function hNearWood() {
  const S = HS, N = BALANCE_CONFIG.flow.near; if (!S || !HC.nodes) return;
  if (HEC.xnKey !== HC.nodes) { HEC.xnKey = HC.nodes; for (const q of S.xn) if (!HC.nodes.some(n => n.id === q[0])) HC.nodes.push({ id: q[0], k: q[1], x: q[2], y: q[3], reg: q[4], seed: q[5], xn: 1 }); }
  if (TOWN.t % N.every || !S.fire || G.dn <= .3) return;
  const mid = hMid(), h = hTownHalf() + 24, near = n => { const dx = abs(n.x - mid) - h; return dx > 0 && dx < N.r && n.y > 120 && n.y < 250; };
  for (const k of ['log', 'stone']) {
    let have = HC.nodes.filter(n => n.k === k && near(n) && !n.cz && hNodeLeft(n) > 0).length; if (have >= N[k]) continue;
    const R = mulberry32((SEED ^ (S.xn.length + 1) * 7919 ^ hTownDay() * 131) | 0), C = HC;
    for (let t = 0; t < 60; t++) {
      const sg = R() < .5 ? -1 : 1, x = round(mid + sg * (h + 40 + R() * (N.r - 70))), y = round(140 + R() * 96), i = (x - C.x0) >> 4, j = (y - C.y0) >> 4, o = j * C.tw + i;
      if (i < 1 || j < 1 || i >= C.tw - 1 || j >= C.th - 1 || C.k[o] !== HK.grass || !C.ok[o]) continue;
      if (C.nodes.some(q => abs(q.x - x) + abs(q.y - y) < 40) || C.sites.some(q => hypot(q.x - x, q.y - y) < q.r + 12) || hRoadNear(x, y)) continue;
      const reg = (C.regs.find(r => r.home) || C.regs[0]).id, q = ['x' + S.xn.length, k, x, y, reg, (R() * 997) | 0]; S.xn.push(q); C.nodes.push({ id: q[0], k, x, y, reg, seed: q[5], xn: 1 }); if (++have >= N[k]) break;
    }
  }
}
// (a road keeps its own way clear)
function hRoadNear(x, y) { const C = HC, i = (x - C.x0) >> 4, j = (y - C.y0) >> 4; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const o = (j + b) * C.tw + i + a; if (C.k[o] === HK.road) return true; } return false; }

// ---------------- the realm market's staples ----------------
// (5.16) wood, food and stone are always on the market in a small lot at the realm's price, from a warden's cart: one
// of each a day, laid at the realm's day's turn (yesterday's, taken or not, give way to today's, at today's price), and
// standing till the next turn. What else is on offer is as random as it was, on top of these. M.sd: the day they were
// laid; M.sg: what was laid that day (so that one taken is not laid again the same day, the page shut and opened or not)
function hMarketStaples() {
  const R = HS.realm, M = R && R.mk, P = BALANCE_CONFIG.flow.staples; if (!M) return; const live = hRealmLive(); if (!live.length) return; const day = floor(R.t);
  if (M.sd !== day || !Array.isArray(M.sg)) { M.sd = day; M.sg = []; M.l = M.l.filter(q => !q.st); }
  for (const g of P.g) if (!M.sg.includes(g)) { M.sg.push(g); M.l.push({ id: ++M.id, w: fpick(live), k: 's', g, n: P.n, p: max(1, round(hRealmPrice(g))), e: day + 1.02, st: 1 }); }
}

// ---------------- the hound's hunt ----------------
// (5.17) a hound at heel runs down game the warden comes near, at a run, and what it kills is food (on your back if you
// are by, else straight home: 17-sites.js hWildDie). Asked by its brain when there is nothing to fight (6-army.js)
function hHuntBrain(u, c) {
  const H = BALANCE_CONFIG.flow.hunt, b = u.b; if (!(b ? b.k === 'hound' : u.kChase) || HWD.danger || hRaidOn()) { u.hunt = null; return false; }   // (and an emberkin that has learned THE CHASE from one: 19-emberkin.js)
  let p = u.hunt && hAlive(u.hunt) && hDist(c, u.hunt) < H.leash && HU.t - (u.huntT | 0) < H.t ? u.hunt : null;
  if (!p && (HU.t + u.id) % 15 === 0) { let bd = H.r; hNear(c.x, c.y, H.r, o => { if (o.prey && hAlive(o) && !o.fly) { const d = hDist(c, o); if (d < bd) { bd = d; p = o; } } }); if (p) u.huntT = HU.t; }
  u.hunt = p; if (!p) return false;
  if (hDist(u, p) > u.r + p.r + 10) hWalkTo(u, p.x, p.y, H.pace); else { p.lame = max(p.lame | 0, HU.t + H.grip); if (u.kin) hKinFight(u, p); hFight(u, p, false); }   // (at its heels: it has the beast by the leg, and it can no longer run as it did)
  return true;
}

// ---------------- the world's own traits, here ----------------
// (5.17) the three traits of this world, by name, and what each that matters to the town does; said at the start and
// on the hearth's card. BALANCE_CONFIG.flow.trait
const HTRAIT_HERE = {
  // the land
  crags: 'good stone, wherever you break it', lowland: 'easy ground, where fields do well', hollow: 'barrows and old mines go deep, and hold more', rich: 'the ore lies thick',
  drowned: 'it rains often', frozen: 'what falls here falls as snow', scorched: 'it hardly ever rains', skytorn: 'clear air, little fog, and a long view',
  // what lives on it
  oldgrowth: 'the woods are old and thick', barren: 'little grows here: fields matter', feral: 'wolves run in bigger packs', quiet: 'little stirs by day, and more by night',
  shields: 'outlaws here carry shields', elder: 'beasts grow old, big and heavy with meat', bounty: 'bushes fruit well',
  // its sky
  longnight: 'the night lasts half again as long', longday: 'the sun lingers, and nights are short', storms: 'storms come twice as often', starlit: 'bright nights, and stars in still water',
  twomoons: 'the night is never quite dark', embersky: 'red dawns and red dusks', mist: 'mist lies on the land at dawn'
};
// what a trait does to what is gathered, in words, from its numbers: 'berries give half', 'a log gives 1 more'
function hTraitDoes(k) {
  const T = BALANCE_CONFIG.flow.trait[k], out = []; if (!T) return ''; for (const [q, s] of [['log', 'a log gives '], ['stone', 'a stone gives '], ['ore', 'ore gives '], ['meat', 'a beast gives ']]) if (T[q]) out.push(s + T[q] + ' more');
  for (const [q, s] of [['field', 'fields give '], ['deep', 'they hold ']]) if (T[q]) out.push(s + round((T[q] - 1) * 100) + '% more');
  if (T.berry !== undefined) out.push('berries give ' + (T.berry === .5 ? 'half' : T.berry === 1.5 ? 'half again' : round(T.berry * 100) + '%')); return out.join(', ');
}
// what this land's traits make of something, from k0: some add to it, the others are times
const HTRAIT_ADD = { log: 1, stone: 1, ore: 1, pack: 1, meat: 1 };
const hTraitK = (what, k0 = 1) => { let k = k0; if (typeof WT_ON === 'undefined' || !WT_ON) return k; for (const t of WT_KEYS) { const T = BALANCE_CONFIG.flow.trait[t]; if (T && T[what] !== undefined) k = HTRAIT_ADD[what] ? k + T[what] : k * T[what]; } return k; };
function hTraitLines() {
  if (typeof WT_ON === 'undefined' || !WT_ON || !WT_KEYS.length) return null;
  // (here: what each does, the one that takes something away first, for only the first is said at the start)
  return { names: WT_KEYS.map(k => TRAITS[k].n).join(', '), here: WT_KEYS.filter(k => HTRAIT_HERE[k]).sort((a, b) => (b === 'barren') - (a === 'barren')).map(k => TRAITS[k].n + ': ' + HTRAIT_HERE[k]) };
}

// ---------------- while you were out ----------------
// (5.5) what each yard's hands bring into the store while the warden is off the town's land, said once they are home
// again (after flow.away.t, if at least flow.away.min came in)
function hAwayGot(L, res, k) { const A = HEC.away; if (!A || !L || !(k > 0)) return; const n = hFlowName(L), g = A.got[n] || (A.got[n] = {}); g[res] = (g[res] || 0) + k; }
function hAwayTick() {
  const u = HU.cmd, S = HS, P = BALANCE_CONFIG.flow.away; if (!u || !S.fire || TOWN.t % 30) return; const home = hAtHome(u.x) && abs(u.y - 184) < 200 && !HWD.in;
  if (!home) { if (!HEC.away) HEC.away = { t: HU.t, got: {} }; return; }
  const A = HEC.away; HEC.away = null; if (!A || HU.t - A.t < P.t) return;
  const L = []; let all = 0; for (const n in A.got) for (const r in A.got[n]) { L.push([n, r, A.got[n][r]]); all += A.got[n][r]; } if (all < P.min) return;
  L.sort((a, b) => b[2] - a[2]); hSay('While you were out: ' + L.slice(0, 3).map(q => 'the ' + q[0] + ' brought in ' + round(q[2]) + ' ' + q[1]).join(', ') + '.', '#7ddc6f');
}

// ---------------- the store's room ----------------
// (5.6) where the next room for the stores would come from: the cheapest store to raise, or a new one
function hCapNext() {
  const S = HS, D = HB.store; let best = null;
  for (const k in S.lots) { const L = S.lots[k]; if (L.k !== 'store' || L.lv < 1 || L.up || L.lv >= D.lv.length) continue; const N = D.lv[L.lv]; if ((N.fire || 0) > S.fire) continue; const more = N.cap - D.lv[L.lv - 1].cap; if (!best || more > best.more) best = { s: 'raise the ' + D.lv[L.lv - 1].n.toLowerCase() + ' to a ' + N.n.toLowerCase() + ' (+' + more + ')', more }; }
  return best ? best.s : 'build ' + (hHas('store') ? 'another ' : 'a ') + D.lv[0].n.toLowerCase() + ' (+' + D.lv[0].cap + ')';
}

// what is said and watched of the store is this world's: a new world, or another loaded, starts with none of it (21-economy.js hEconBlank)
function hFlowForget() { for (const k of ['warn', 'said', 'saidW', 'eveDay', 'away', 'fullT', 'spareT', 'spare', 'xnKey', 'dayK', 'dayT']) delete HEC[k]; }
// the tick of all of it (21-economy.js hEconTick)
function hFlowTick() {
  const S = HS; if (!S) return; hStoreWatch(); hNearWood(); hAwayTick();
  if (!S.trSaid && S.fire && TOWN.t > 900) { S.trSaid = 1; S.trCard = 1; S.trBy = TOWN.t + BALANCE_CONFIG.hold.worldBy; const T = hTraitLines(); if (T) hSay('This land is ' + T.names + (T.here.length ? '. ' + T.here[0] : '') + '.', '#8ff5e6'); }   // (at the start: once the fire is lit and the first words have been said. And THIS WORLD on a card: 83-holds.js)
  hWorldTick();
}

// ---------------- what the stores say ----------------
// a stock's tooltip (the top bar and the stores page): how much of how much, each part of the day's flow, the net, when
// it runs out and what would mend it, where it comes from, and where more room comes from when the store is full. Of all
// that one line is shown (20-ui.js hTipDraw): its name and how much of how much; or, while its number on the bar is red, why
function hStockTip(r, n, cap, RO) {
  const F = hFlow(r), d = round(F.net), mob = mobileDevice, L = [[r.toUpperCase() + '  ' + n + ' of ' + cap, HRES_COL[r], HICON[r]]];
  if (F.parts.length) { for (const p of F.parts.slice().sort((a, b) => abs(b[1]) - abs(a[1])).slice(0, 5)) L.push([(p[1] > 0 ? '+' : '-') + round(abs(p[1])) + '  ' + p[0], p[1] > 0 ? HUI.good : HUI.bad]); L.push(['net ' + (d > 0 ? '+' : '') + d + ' a day, as things stand', d < 0 ? HUI.bad : HUI.dim]); }
  else L.push(['nothing comes in by itself yet', HUI.dim]);
  if (RO) L.push([hRunsWords(r, RO) + ': ' + RO.fix.split(', ')[0] + ' would help', HUI.bad, null, 1]);
  L.push(['from: ' + HRES_INFO[r].from, HUI.paper]); L.push(n >= cap ? ['the store is full: ' + hCapNext(), HUI.bad, null, 1] : ['for: ' + HRES_INFO[r].use, HUI.mute]);
  L.push([(mob ? 'touch' : 'click, or ' + hKeyLetter('town')) + ': the stores', HUI.mute]); return L;
}
// the fire's tooltip, on the world: its three traits, and what any of them does here. on: the one whose name is pointed
// at, whose line is then the one that is shown
function hTraitTip(on) { const T = hTraitLines(); if (!T) return []; return [['this land: ' + T.names.toLowerCase(), '#8ff5e6'], ...WT_KEYS.filter(k => HTRAIT_HERE[k]).map(k => [TRAITS[k].n.toLowerCase() + ': ' + HTRAIT_HERE[k] + (hTraitDoes(k) ? ' (' + hTraitDoes(k) + ')' : ''), k === on ? '#8ff5e6' : HUI.dim, null, k === on ? 1 : 0])]; }
// the three names on as many lines as they take, none broken over two: for each line its words, and where each name begins
function hTraitRows(w) {
  const L = []; WT_KEYS.forEach((k, i) => { const s = TRAITS[k].n.toLowerCase() + (i < WT_KEYS.length - 1 ? ',' : ''), q = L[L.length - 1], t = q ? q.s + ' ' + s : s; if (q && textW(t) <= w) { q.at.push([k, textW(q.s + ' '), textW(s)]); q.s = t; } else L.push({ s, at: [[k, 0, textW(s)]] }); }); return L;
}
// (a price row is drawn many times a picture: what is spare is worked out once a tick)
function hWoodSpareNow() { if (HEC.spareT !== TOWN.t) { HEC.spareT = TOWN.t; HEC.spare = hWoodSpare(); } return HEC.spare; }
