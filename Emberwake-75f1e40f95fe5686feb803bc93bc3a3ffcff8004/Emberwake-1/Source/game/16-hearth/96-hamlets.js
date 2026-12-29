// ============================================================================
//  HAMLETS: the villages outside the outlaws' camps and the other wardens' halls. Nobody lives behind a wall for ever: from
//  the first days of a world people settle by each stronghold, and what they have there grows from one morning to the next as
//  a town does. A fire and a hide tent, a field, a stockpile, a well; then cottages where the tents were, a barn, a stall;
//  and by a warden's hall, a townhouse.
//    when    a village is a matter of time alone (hHamNow): nothing of it is kept in a save, an old world has its villages the
//            day it is opened, and everyone who plays in a world sees the same ones. A step is begun in the morning and stands
//            by the evening, its people at work on it. A place that falls stays as it was that day, its people gone and its
//            fires out, till somebody lives there again; under your banner it goes on
//    where   worked out from the country alone (hHamPlan), the first time a warden comes near: on open ground by the walls,
//            clear of the way to the gate, of roads and water and of every other place; things set about a fire as they come,
//            in no order, and none in front of another; the wood cut back round them, the ground trodden bare between
//    who     they are no fighters, and nothing can hurt them. What each is at is a matter of the village, the person and the
//            hour (hHamWork): the field, the woodpile, the well, whatever is being built, the pot, a word with a neighbour;
//            of an evening they are round their fire, and at night indoors. When someone of yours comes near in anger, or the
//            horn is up behind the wall, they run in and stay in; at peace, or under your banner, they wave. Each game walks
//            them for itself, to the same places
//    what    the stronghold is the better for it: a little more in its stores and a little more gate for each step done
//            (hamlet.hoard, hamlet.gate)
//  Its garrison is made of people too: between fights the men of the yard sit about their fire or stand by it, one of them
//  keeping the watch, and all are at their posts the moment somebody is seen or the horn goes (hHamYard).
//  Numbers: BALANCE_CONFIG.hamlet.
// ============================================================================
const HHMK = () => BALANCE_CONFIG.hamlet;
// V: the villages met so far, each by the id of its stronghold. sig: what stands of them all (the town's own look at what has
// been built reads it: hBlockKey). now, nowT: the day as last read, and when. key, k: the country they stand in
const HHAM = { key: '', k: null, V: {}, sig: '', now: 0, nowT: 0 };

// ---------------- what comes, step by step ----------------
// each step: the thing, and which picture of it (its level). The fire comes with the first tent
const HHAM_STEPS = {
  camp: ['o1 a1', 'f1', 'b1', 's1', 'w1', 'a2', 'g1', 'c1', 'b2', 's2', 'm1', 'c2'],
  hold: ['o1 a1', 'f1', 'b1', 'w1', 's1', 'a2', 'g1', 'b2', 'c1', 's2', 'm1', 'c2', 'a3', 'f3', 'd2']
};
// each thing: its kind, how far from the fire it may stand (least, most), how deep its ground is behind its foot
const HHAM_T = {
  o: ['cookfire', 0, 0, 6], a: ['house', 54, 104, 20], b: ['house', 54, 122, 20], c: ['house', 64, 180, 20], d: ['house', 70, 168, 20], f: ['farm', 84, 176, 20], g: ['farm', 84, 196, 20],
  s: ['store', 66, 170, 16], w: ['well', 46, 100, 9], m: ['stall', 52, 170, 6]
};
// how wide and how high each picture is, level by level (2-art.js, 25-village.js: tests/hearth/hamlets.py holds them to it)
const HHAM_Z = { cookfire: [[22, 19]], house: [[38, 26], [50, 46], [54, 66]], farm: [[64, 20], [64, 20], [64, 23]], store: [[48, 26], [60, 52]], well: [[24, 30]], stall: [[36, 32]] };
const hHamKind = s => s.kind === 'hold' ? 'hold' : 'camp';
const hHamList0 = kind => HHAM_STEPS[kind].map(t => t.split(' ').map(q => [q[0], +q[1]]));

// ---------------- the time ----------------
// the day, and how far through it. Never a step back: at dawn a friend's clock can turn a moment before their day does
function hHamClock() {
  const H = HHAM, now = hTownDay() + hDayPhase(); if (now < H.now && now > H.now - 1.2 && abs(TOWN.t - H.nowT) < 900) return H.now;
  H.now = now; H.nowT = TOWN.t; return now;
}
// whether it lies empty: from the day the place fell until somebody lives there again, its days counted as hSiteHeld counts
// them (17-sites.js: the place itself is only filled again when somebody comes near)
function hHamDead(s) { const L = HS.land[s.id]; return !!L && L.c > 0 && !L.own && worldDays() < L.c + HSITE_BACK[s.kind]; }
// the same as a village has it: it stopped on the day the place fell
function hHamNow(s) { const L = HS.land[s.id], now = hHamClock(); return hHamDead(s) ? now - max(0, worldDays() - L.c + (L.bu ? HSITE_BACK[s.kind] : 0)) : now; }   // (bu: burned from the war table, which counts its days from later on: 18-wartable.js)
const hHamFirst = s => HHMK().first[hHamKind(s)] + hh(s.id, s.seed & 4095, 5) * HHMK().every[hHamKind(s)];
const hHamDay = (s, j) => floor(hHamFirst(s) + j * HHMK().every[hHamKind(s)]);   // (the day its j-th step is begun)
const hHamStep = (s, j, now) => { const M = HHMK(); return clamp((now - hHamDay(s, j) - M.from) / (M.to - M.from), 0, 1); };   // (how far it has got: 0 not begun, 1 it stands)
// a thing as it is then: [the level that stands (0: none), the one going up (0: none), how far that has got]
function hHamAt(s, T, now) { let lv = 0; for (const [j, l] of T.L) { const b = hHamStep(s, j, now); if (b <= 0) break; if (b < 1) return [lv, l, b]; lv = l; } return [lv, 0, 0]; }
// how many of its steps are done, by the time alone, whether or not anybody has seen the village; and what that is worth
function hHamDone(s) { const now = hHamNow(s); let n = 0; for (let j = 0; j < HHAM_STEPS[hHamKind(s)].length; j++) if (hHamStep(s, j, now) >= 1) n++; return n; }
const hHamGateK = s => 1 + HHMK().gate * hHamDone(s);
{ const f0 = hCastleHoard; hCastleHoard = function (s) { const q = f0.apply(this, arguments), k = 1 + HHMK().hoard * hHamDone(s); for (const r in q) if (q[r] > 0) q[r] = round(q[r] * k); return q; }; }

// ---------------- where it stands ----------------
// another country, or the same one made afresh: nobody has been met yet
function hHamFresh() { const H = HHAM, C = HC; if (H.k === C.k && H.key === C.key) return; H.key = C.key; H.k = C.k; H.V = {}; H.sig = ''; H.now = 0; }
// the villages met so far, each with a stronghold in this country (a picture may be drawn of one just opened, before its first tick)
function hHamMet() { hHamFresh(); const K = HC.castles || {}, out = []; for (const id in HHAM.V) if (K[id]) out.push(HHAM.V[id]); return out; }
// the ground round a stronghold by squares of 8, read from the country alone and never from what changes in play, so that a
// village comes out the same in every game. As a function: how much of a box may be built on (1: all of it)
function hHamGround(s, K) {
  const C = HC, M = HHMK(), c = 8, tw = C.tw, i0 = max(3, floor((K.x0 - M.reach - C.x0) / 16)), i1 = min(tw - 3, ceil((K.x1 + M.reach - C.x0) / 16)), j0 = max(3, floor((K.yN - M.reach - C.y0) / 16)), j1 = min(C.th - 3, ceil((K.yS + M.reach - C.y0) / 16));
  const x0 = C.x0 + i0 * 16, y0 = C.y0 + j0 * 16, w = (i1 - i0) * 2, h = (j1 - j0) * 2, W = w + 1, F = new Uint8Array(w * h), A = new Int32Array(W * (h + 1));
  const shut = (ax, ay, bx, by, t) => { for (let j = max(0, floor((ay - y0) / c)); j < min(h, ceil((by - y0) / c)); j++) for (let i = max(0, floor((ax - x0) / c)); i < min(w, ceil((bx - x0) / c)); i++) if (!t || t(x0 + i * c + 4, y0 + j * c + 4)) F[j * w + i] = 0; };
  const ring = (L, m, r) => { for (const q of L || []) { const R = (r || q.r || 30) + m; if (q !== s && q.x > x0 - R && q.x < x0 + w * c + R && q.y > y0 - R && q.y < y0 + h * c + R) shut(q.x - R, q.y - R, q.x + R, q.y + R, (x, y) => (x - q.x) * (x - q.x) + (y - q.y) * (y - q.y) < R * R); } };
  for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
    const o = j * tw + i, k = C.k[o]; if (k !== HK.grass && k !== HK.wood || !C.ok[o]) continue; let crag = 0; for (let q = 1; q < 5; q++) if (C.k[min(o + q * tw, C.k.length - 1)] === HK.rock) crag = 1; if (crag) continue;   // (a crag in front of it would hide it)
    const g = ((j - j0) * w + (i - i0)) * 2, n = c / 2; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const lx = i * 16 + a * c + n, ly = j * 16 + b * c + n; if (hMapAt(C.rd, lx, ly) >= 156 && hMapAt(C.wt, lx, ly) >= 170 && !(C.tr0 && hMapAt(C.tr0, lx, ly) < 150)) F[g + b * w + a] = 1; }
  }
  shut(K.x0 - M.wall, K.yN - M.back, K.x1 + M.wall, K.yS + M.wall); shut(K.gate.x - M.way, K.yS, K.gate.x + M.way, K.yS + M.front);   // (the walls, with the ground their towers would hide; the way up to the gate)
  ring(C.sites, 30); ring(C.wild, 24); ring(C.sanct && C.sanct.list, 24); ring(C.way && C.way.stones, 40); ring(C.way && C.way.spots, 40); ring(C.nodes.filter(n => !n.cz && !n.xn), 0, 24);   // (xn: laid in play, 90-flow.js hNearWood)
  for (const Q of Object.values(C.castles)) if (Q !== K) shut(Q.x0 - 60, Q.yN - 120, Q.x1 + 60, Q.yS + 130);
  for (let j = 0; j < h; j++) for (let i = 0, run = 0; i < w; i++) { run += F[j * w + i]; A[(j + 1) * W + i + 1] = A[j * W + i + 1] + run; }
  return (ax, ay, bx, by) => { const a = floor((ax - x0) / c), b = floor((ay - y0) / c), d = ceil((bx - x0) / c), e = ceil((by - y0) / c); return a < 0 || b < 0 || d > w || e > h ? 0 : (A[e * W + d] - A[b * W + d] - A[e * W + a] + A[b * W + a]) / ((d - a) * (e - b)); };
}
// a village laid out: its fire where there is most room beside the walls, then each thing as it will come, further and further
// out until a spot is found for it: its own ground good, the ring round the fire left open, and no picture in front of
// another (where two are one behind the other, the nearer one's top is below the further one's foot). What finds no room is
// left out, and its step with it
function hHamPlan(s, K) {
  const kind = hHamKind(s), M = HHMK(), V = { id: s.id, kind, seed: ((s.seed | 0) * 31 + s.id * 977) & 0xfffff, x: 0, y: 0, T: [], S: [], sig: '', box: [0, 0, 0, 0], who: {}, work: null, n: -1, scare: 0, on: 0, gone: 0, cv: null };
  const R = mulberry32((SEED ^ 0x48414d4c ^ (s.id * 7919)) | 0), G = hHamGround(s, K), cy = (K.yN + K.yS) / 2, hy = (K.yS - K.yN) / 2, steps = hHamList0(kind); let best = null, bs = .3;
  for (let a = 0; a < 24; a++) for (const f of [0, 40, 90, 150]) {
    const an = (a + R() * .8) / 24 * TAU, more = R() * .1 - (sin(an) < -.5 ? .15 : 0) - f / 600, x = round(K.x + cos(an) * (K.H + M.wall + 90 + f)), y = round(cy + sin(an) * (hy + M.wall + 72 + f)); if (G(x - 44, y - 28, x + 44, y + 34) < 1) continue;
    const q = G(x - 144, y - 112, x + 144, y + 112) + more; if (q > bs) { bs = q; best = [x, y]; }
  }
  // (where the roads wander, a stronghold may have rock, a road or the country's edge most of the way along that ring: then
  // wherever within reach there is most room, and of two such spots the one nearer the walls)
  if (HC.cv > 3 && bs < .5) {
    bs = -9; for (let y = K.yN - M.reach; y <= K.yS + M.reach; y += 16) for (let x = K.x0 - M.reach; x <= K.x1 + M.reach; x += 16) {
      if (G(x - 44, y - 28, x + 44, y + 34) < 1) continue; let q = -hypot(max(0, K.x0 - x, x - K.x1), max(0, K.yN - y, y - K.yS)) / 500; for (const a of [-144, 0]) for (const b of [-112, 0]) q += G(x + a, y + b, x + a + 144, y + b + 112); if (q > bs) { bs = q; best = [round(x), round(y)]; }
    }
  }
  if (!best) return V; const [gx, gy] = best; V.x = gx; V.y = gy;
  const fits = (x, y, w, h, d) => {
    if (G(x - w / 2 - 5, y - d - 4, x + w / 2 + 5, y + 10) < 1 || x - w / 2 < gx + 38 && x + w / 2 > gx - 38 && y - h < gy + 26 && y > gy - 20) return false;
    for (const q of V.T) { if (q.n === 'o' || abs(x - q.x) >= (w + q.w) / 2 + 10) continue; if ((y > q.y ? y - h : q.y - q.h) < min(y, q.y) + 8) return false; } return true;
  };
  const top = new Map(); for (const st of steps) for (const [n, lv] of st) top.set(n, max(top.get(n) | 0, lv));
  for (const [n, lv] of top) {
    const [k, r0, r1, d] = HHAM_T[n], Z = HHAM_Z[k].slice(0, lv), w = max(...Z.map(q => q[0])), h = max(...Z.map(q => q[1])); let at = n === 'o' ? best : null;
    for (let t = 0; t < 110 && !at; t++) { const an = R() * TAU, r = r0 + (r1 - r0) * (t / 110 * .75 + R() * .25), x = round(gx + cos(an) * r), y = round(gy + sin(an) * r * .8 + h * .3); if (fits(x, y, w, h, d)) at = [x, y]; }
    if (at) V.T.push({ i: V.T.length, n, k, x: at[0], y: at[1], w, h, d, seed: 1 + ((R() * 4) | 0), L: [], no: 0, cut: 0 });
  }
  let j = 0; for (const st of steps) { let any = 0; for (const [n, lv] of st) { const T = V.T.find(q => q.n === n); if (T) { T.L.push([j, lv]); any = 1; } } j += any; }
  const B = V.box = [min(gx - 60, K.gate.x - 24), min(gy - 40, K.yS + 10), max(gx + 60, K.gate.x + 24), max(gy + 40, K.yS + 60)]; for (const T of V.T) { B[0] = min(B[0], T.x - T.w / 2 - 20); B[1] = min(B[1], T.y - T.h - 6); B[2] = max(B[2], T.x + T.w / 2 + 20); B[3] = max(B[3], T.y + 20); } V.box = B.map(round);
  return V;
}
const hHamUp = (V, T) => { const q = V.S[T.i]; return !!q && !T.no && (q[0] > 0 || q[1] > 0); };   // (whether anything of it is there)
// what of yours stands by it: whatever was put down where you liked (a wayfire, and what is built about a border brazier),
// and a nomad's camp
function hHamYours(V) { const B = V.box, out = []; for (const k in HS.lots) { const L = HS.lots[k]; if (L.x !== undefined && L.x > B[0] - 40 && L.x < B[2] + 40 && L.y > B[1] - 40 && L.y < B[3] + 40) out.push(hLotBox(k)); } const p = hCampAt(); if (p) out.push([p.x - 20, p.y - 10, p.x + 20, p.y + 6]); return out; }
// what stands of a village now. A thing whose spot has come to lie on your own land, or under something of yours, is not raised
function hHamLook(V) {
  const s = HC.sites[V.id], now = hHamNow(s), mine = hHamYours(V); let sig = ''; V.gone = hHamDead(s) ? 1 : 0;
  for (const T of V.T) { T.no = hOnClaim(T.x, T.y, 24) || T.k !== 'farm' && mine.some(b => hBoxHit(b, [T.x - T.w / 2 + 4, T.y - T.d, T.x + T.w / 2 - 4, T.y - 1])) ? 1 : 0; V.S[T.i] = T.no ? [0, 0, 0] : hHamAt(s, T, now); const up = hHamUp(V, T); sig += up ? 1 : 0; if (up && !T.cut) { T.cut = 1; hHamClear(T); hHamAway(T); } }
  if (sig !== V.sig) { V.sig = sig; V.cv = null; }
}
// the ground a thing keeps clear: its own (the tile its foot is on at the least: a stall is thin), and a strip before it, so
// that no tree hides its door
const hHamYardOf = T => [T.x - T.w / 2 - 9, T.y - max(T.d, 9) - 4, T.x + T.w / 2 + 9, T.y + (T.k === 'farm' ? 6 : 30)];
// the wood cut back where it comes to stand
function hHamClear(T) {
  const C = HC, b = hHamYardOf(T), i0 = max(0, (floor(b[0]) - C.x0) >> 4), i1 = min(C.tw - 1, (ceil(b[2]) - C.x0) >> 4), j0 = max(0, (floor(b[1]) - C.y0) >> 4), j1 = min(C.th - 1, (ceil(b[3]) - C.y0) >> 4);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const o = j * C.tw + i; if (C.k[o] === HK.wood) { C.k[o] = HK.grass; hTileRedo(o); } }
}
// (whoever stood on the spot steps out in front of it)
function hHamAway(T) { if (T.k === 'farm') return; for (const u of HU.list) if (!u.dead && !u.pup && abs(u.x - T.x) < T.w / 2 + 2 && u.y > T.y - T.d - 6 && u.y < T.y + 5) { u.y = u.py = T.y + 8; u.path = null; } }
{ const f0 = hBlockKey; hBlockKey = function () { hHamFresh(); return f0.apply(this, arguments) + HHAM.sig; }; }
{ const f0 = hSiteBlocks; hSiteBlocks = function () { f0.apply(this, arguments); hHamFresh(); for (const id in HHAM.V) { const V = HHAM.V[id]; for (const T of V.T) if (T.k !== 'farm' && hHamUp(V, T)) hBlock(T.x - T.w / 2 + 4, T.y - T.d, T.x + T.w / 2 - 4, T.y - 1, { ham: 1 }); } }; }
{ const f0 = hUnderSet; hUnderSet = function (boxes) { const L = boxes.slice(); for (const id in HHAM.V) { const V = HHAM.V[id]; for (const T of V.T) if (hHamUp(V, T)) L.push(T.n === 'o' ? [V.x - 46, V.y - 28, V.x + 46, V.y + 34] : hHamYardOf(T)); } return f0.call(this, L); }; }   // (nothing grows there)

// ---------------- who lives there ----------------
// (their coats, by who they are: 54-trades.js)
const HHAM_TR = ['farmer', 'woodcutter', 'innkeeper', 'farmer', 'quarryman', 'herbalist', 'sawyer', 'farmer', 'miner', 'mason'];
{ const f0 = hTradeOf; hTradeOf = function (f) { return f.ham ? f.tr : f0.apply(this, arguments); }; }
function hHamWho(V, id, T) {
  const a = V.who[id]; if (a) { a.T = T; return a; } const K = HC.castles[V.id], x = T ? T.x : K.gate.x, y = T ? T.y + 4 : K.yS + 12, sd = V.seed + id * 37;
  return V.who[id] = { ham: 1, id, n: '', sk: 20 + sd % 8, seed: 600000 + V.id * 1024 + id, tr: HHAM_TR[(V.id + id * 3) % HHAM_TR.length], T, x, y, px: x, py: y, tx: x, ty: y, face: 1, ph: 0, mv: 0, mvN: 0, t: sd % 900, act: '', carry: null, tool: null, job: null, out: 0, in: 1, wt: 0, wave: 0, wv: 0, paw: 1, lag: hh(V.id, id, 3) };
}
const hHamDoor = (V, f) => { const T = f.T; if (!T) { const K = HC.castles[V.id]; return [K.gate.x + (f.id & 1 ? 9 : -9), K.yS + 12]; } const sp = hearthSprite(T.k, max(1, V.S[T.i] ? V.S[T.i][0] : 1), T.seed); return [T.x - sp.ax + sp.door, T.y + 4]; };
// what each is at in the n-th part of the time, in three turns: [x, y, what they do there, which way they face, what they
// carry to it]. A matter of the village and the hour alone, so that every game sees the same person at the same work. Who
// lives there is as it was at dawn (a tent sleeps one, a cottage two, a townhouse three); before there is a roof at all,
// two come out of the gate each morning to raise the first. Whoever is building builds; the rest share out what there is
function hHamWork(V, n) {
  const s = HC.sites[V.id], M = HHMK(), t0 = n / M.parts, at = t => V.T.map(T => T.no ? [0, 0, 0] : hHamAt(s, T, t)), S = at(t0), S0 = at(floor(t0) + .001), P = [];
  for (const T of V.T) if (T.k === 'house') for (let q = 0; q < M.sleep[S0[T.i][0]] && P.length < M.most; q++) P.push(hHamWho(V, T.i * 4 + q, T));
  if (!P.length && S.some(q => q[1] > 0)) for (const q of [0, 1]) P.push(hHamWho(V, 900 + q, null));
  const L = P.map(() => null), J = [], R = mulberry32((V.seed * 131 + n * 7919) | 0), of = k => V.T.filter(T => T.k === k && S[T.i][0] > 0), same = q => [q, q, q], add = (w, legs) => J.push([w, legs, 0]);
  const T = V.T.find(q => S[q.i][1] > 0);
  if (T) {
    const pile = of('store')[0], fx = pile ? pile.x + 6 : V.x + 16, fy = pile ? pile.y + 5 : V.y + 12;
    for (const i of [0, 1]) { if (!P[i]) continue; const sd = i ? 1 : -1, q = T.k === 'farm' ? [T.x + sd * 16, T.y - 2, 'hoe', -sd] : [T.x + sd * (T.w / 2 - 6), T.y + 3, 'build', -sd]; L[i] = (n + i) % 3 ? same(q) : [q, [fx + i * 11, fy, '', -1], q.concat('wood')]; }
  }
  for (const q of of('farm')) for (const sd of [-1, 1]) add(4, () => [[q.x + sd * 23, q.y - 4, 'hoe', -sd], [q.x + sd * 14, q.y - 8, 'tend', -sd], [q.x + sd * 6, q.y - 3, 'hoe', sd]]);
  for (const q of of('store')) { const p = [q.x - (S[q.i][0] > 1 ? 38 : 32), q.y + 1, 'chop', 1]; add(3, d => [p, p, [d[0] + 8, d[1] + 2, '', -1, 'wood']]); }
  for (const q of of('well')) add(3, d => [[q.x + 15, q.y + 1, 'fill', -1], [d[0] + 9, d[1] + 2, 'sweep', -1, 'water'], [d[0] + 9, d[1] + 2, 'sweep', -1]]);
  for (const q of of('stall')) { add(6, () => same([q.x + 4, q.y - 8, 'trade', -1])); add(2, d => [[q.x - 7, q.y + 6, 'shop', 1], [q.x - 7, q.y + 6, 'shop', 1], [d[0] + 8, d[1] + 2, '', -1, 'bundle']]); }
  if (of('cookfire').length) { add(3, () => same([V.x - 12, V.y + 2, 'stir', 1])); add(1, () => same([V.x + 28, V.y + 8.5, 'sit', -1])); add(1, () => same([V.x - 28, V.y + 8.5, 'whittle', 1])); }
  add(2.5, null); add(1, d => same([d[0] + 10, d[1] + 3, 'gaze', 1])); if (of('house').some(q => S[q.i][0] > 1)) { const q = of('house').find(z => S[z.i][0] > 1); add(1.5, () => same([q.x + HHAM_Z.house[S[q.i][0] - 1][0] / 2 - 5, q.y + 2, 'mend', -1])); }
  P.forEach((f, i) => {
    if (L[i]) return; const F = J.filter(j => !j[2]), d = hHamDoor(V, f); let r = R() * F.reduce((a, j) => a + j[0], 0), j = F[F.length - 1]; for (const q of F) { r -= q[0]; if (r <= 0) { j = q; break; } }
    if (!j) { L[i] = same([d[0] - 9, d[1] + 3, 'gaze', -1]); return; } j[2] = 1; if (j[1]) { L[i] = j[1](d); return; }
    const m = P.findIndex((g, k) => k > i && !L[k]); if (m < 0) { L[i] = same([d[0] - 9, d[1] + 3, 'stretch', 1]); return; }   // (a word with a neighbour: it takes two)
    L[i] = same([d[0] + 9, d[1] + 5, 'chat', 1]); L[m] = same([d[0] + 22, d[1] + 6, 'chat', -1]);
  });
  return { P, L };
}
// round the fire of an evening: a place for each (the logs first), and another the next day
const HHAM_EVE = [[-28, 8.5, 'sit'], [28, 8.5, 'sit'], [-18, -3, 'warm'], [18, -3, 'warm'], [0, 21, 'tell'], [-15, 17, 'rest'], [44, 2, 'drink'], [-44, 1, 'chat']];
// where someone should be now
function hHamTo(V, i, now) {
  const f = V.work.P[i], M = HHMK(); if (hVilEve()) { const q = HHAM_EVE[(i + floor(now)) % min(V.work.P.length, HHAM_EVE.length)]; return [V.x + q[0], V.y + q[1], q[2], q[0] < 0 ? 1 : -1]; }
  return V.work.L[i][clamp(floor((now * M.parts - V.n) * 3 - f.lag * .5), 0, 2)];
}
function hHamPeace(s) { const L = HS.land[s.id]; return !!(L && L.own) || !!HU.truce[hCastleTeam(s)]; }
// whether to be afraid: somebody of yours near one of them (a scout, much nearer), and no peace; or the horn up behind the
// wall. Once they are, they stay in for as long as anyone of yours is about the village at all, and a while longer
function hHamScan(V, by) {
  const s = HC.sites[V.id], M = HHMK(), S = HSITE.live[V.id]; if (V.scare > 0) V.scare -= by; if (hHamPeace(s)) { V.scare = 0; return; }
  if (S && S.alarm) { V.scare = M.hide; return; }
  for (const u of HU.list) {
    if (u.team !== 0 || !hAlive(u) || u.hid || u.x < V.box[0] - M.scare || u.x > V.box[2] + M.scare || u.y < V.box[1] - M.scare || u.y > V.box[3] + M.scare) continue; const r = u.sneak ? M.sneak : M.scare;
    if (V.scare > 0 || V.work.P.some(f => !f.in && hypot(f.x - u.x, f.y - u.y) < r)) { V.scare = M.hide; return; }
  }
}
// one tick of them
function hHamFolk(V, now) {
  const M = HHMK(), n = floor(now * M.parts), night = G.dn <= .3, c = HU.cmd; if (V.gone) { V.work = null; V.n = -1; V.on = 0; return; }
  if (V.n !== n || !V.work) { V.work = hHamWork(V, n); V.n = n; } const P = V.work.P, wake = !V.on; V.on = 1; if (wake) V.scare = 0;
  if (TOWN.t % 12 === 0) hHamScan(V, 12); const hide = night || V.scare > 0, calm = !V.scare && c && hHamPeace(HC.sites[V.id]);
  for (let i = 0; i < P.length; i++) {
    const f = P[i]; f.px = f.x; f.py = f.y; f.t++; f.mv = 0; f.act = ''; if (f.wave > 0) f.wave--;
    if (wake) { f.rt = null; f.carry = null; f.wt = 0; const d = hHamDoor(V, f), q = night ? d : hHamTo(V, i, now); f.in = night ? 1 : 0; f.x = f.px = q[0]; f.y = f.py = q[1]; }   // (come upon: at what they would be at)
    if (hide) { f.wt = 30 + round(f.lag * 260); if (f.in) continue; const d = hHamDoor(V, f); f.carry = null; hGo(f, d[0], d[1]); if (hRoute(f, V.scare > 0 ? M.run : M.pace) !== false) f.in = 1; else if (V.scare > 0) f.act = 'flee'; continue; }
    if (f.in) { if (f.wt > 0) { f.wt--; continue; } const d = hHamDoor(V, f); f.in = 0; f.x = f.px = d[0]; f.y = f.py = d[1]; f.rt = null; }
    if (calm && f.wave <= 0 && f.wv < TOWN.t && hypot(c.x - f.x, c.y - f.y) < M.wave) { f.wave = 60; f.wv = TOWN.t + 1800 + round(f.lag * 1800); f.face = c.x >= f.x ? 1 : -1; }
    if (f.wave > 0) continue;
    const q = hHamTo(V, i, now); hGo(f, q[0], q[1]); f.carry = q[4] && hypot(f.x - q[0], f.y - q[1]) > 3 ? q[4] : null;
    if (hRoute(f, M.pace) !== false) { f.carry = null; f.act = q[2]; f.face = q[3]; hWorkBeat(f); }
  }
}
// each tick (67-nature.js hNatureTick: in every game, a friend's too): the ones near are laid out, looked at, and lived in
function hHamTick() {
  const H = HHAM, C = HC, M = HHMK(); if (!HS || !C.k || !C.castles || !HFREE.ck) return; hHamFresh(); if (hCoGuest()) HFREE.rt = max(HFREE.rt | 0, BALANCE_CONFIG.route.perTick);   // (the ways looked for in a tick: the town's own look at its land, which fills it again, is the host's)
  const now = hHamClock();
  if (TOWN.t % 10 === 0) {
    let made = 0, sig = ''; for (const id in C.castles) { const K = C.castles[id]; if (!H.V[id] && !made && hCoLeast(K.x, K.y) < M.near) { H.V[id] = hHamPlan(C.sites[id], K); hHamLook(H.V[id]); made = 1; } }
    if (TOWN.t % 60 === 0) for (const id in H.V) hHamLook(H.V[id]);
    if (!made) { for (const id in H.V) if (H.V[id].sig.includes('1')) sig += '|' + id + ':' + H.V[id].sig; H.sig = sig; }   // (all those near met before the ground is read again for them)
  }
  for (const V of hHamMet()) { if (!V.T.length) continue; if (hCoLeast(V.x, V.y) < M.alive) hHamFolk(V, now); else if (V.on) V.on = 0; }
}
{ const f0 = hNatureTick; hNatureTick = function () { f0.apply(this, arguments); hHamTick(); }; }

// ---------------- how it looks ----------------
// the ground trodden bare: about the fire, before each door, the ways between, and one round to the gate; ragged at its
// edges, with grass coming up through it. One picture, made again when something more stands
function hHamEarth(V) {
  if (V.cv) return V.cv; const C = HC, K = C.castles[V.id], [bx, by, ex, ey] = V.box, w = ex - bx, h = ey - by, [cv, g] = mk(w, h), img = g.createImageData(w, h), a = img.data, sd = V.seed & 2047, D = HPAL.dirt.map(hRGB), Lf = hRGB(HPAL.leaf[2]), St = hRGB(HPAL.thatch[3]);
  const mix = (p, q, k) => p.map((v, i) => round(v + (q[i] - v) * k)), ER = [mix(D[2], D[3], .5), D[3], mix(D[3], D[4], .4), mix(D[3], D[4], .8)];
  const dry = (x, y) => { const k = hKindAt(x, y), lx = x - C.x0, ly = y - C.y0; return (k === HK.grass || k === HK.wood) && hMapAt(C.wt, lx, ly) > 155 && hMapAt(C.rd, lx, ly) > 128; };
  const spot = (cx, cy, rx, ry, rag) => {
    for (let y = max(0, floor(cy - ry - by)); y < min(h, cy + ry - by); y++) for (let x = max(0, floor(cx - rx - bx)); x < min(w, cx + rx - bx); x++) {
      const X = x + bx, Y = y + by, dx = (X + .5 - cx) / rx, dy = (Y + .5 - cy) / ry, r = dx * dx + dy * dy + (hh(X >> 2, Y >> 2, sd) - .5) * rag; if (r > 1) continue;
      const n = hh(X >> 1, Y >> 1, sd + 3), m = hh(X, Y, sd + 4); if (r > .68 && n < .5) continue; const c = m < .02 ? St : r > .78 && m < .4 ? Lf : ER[(n * 3.9) | 0], o = (y * w + x) * 4; a[o] = c[0]; a[o + 1] = c[1]; a[o + 2] = c[2]; a[o + 3] = 255;
    }
  };
  const way = P => { for (let i = 1; i < P.length; i++) { const [px, py] = P[i - 1], [qx, qy] = P[i], d = hypot(qx - px, qy - py) || 1, n = ceil(d / 3), b = (hh(round(px + qx), round(py + qy), sd + 9) - .5) * min(36, d * .34); for (let k = 0; k <= n; k++) { const t = k / n, z = sin(t * PI) * b, x = lerp(px, qx, t) - (qy - py) / d * z, y = lerp(py, qy, t) + (qx - px) / d * z; if (dry(x, y)) spot(x, y, 5, 3.4, .9); } } };
  const o = [V.x, V.y + 6], sx = V.x < K.x ? K.x0 - 24 : K.x1 + 24, P = [o]; if (V.y < K.yN) P.push([sx, K.yN - 10]); if (V.y < K.yS + 24 && abs(V.x - K.x) < K.H + 24 || V.y < K.yS + 24) P.push([sx, K.yS + 30]); P.push([K.gate.x, K.yS + 40]); way(P);
  for (const T of V.T) { if (T.n === 'o' || !hHamUp(V, T)) continue; const q = T.k === 'house' ? hHamDoor(V, { T }) : [T.x, T.y + 4]; way([o, q]); if (T.k !== 'farm') spot(q[0], q[1] + 1, T.k === 'house' ? 13 : T.w / 2 + 2, 6, .6); }
  spot(V.x, V.y + 4, 42, 24, .45); g.putImageData(img, 0, 0); return V.cv = cv;
}
{ const f0 = hConGround; hConGround = function (c) {
  f0.apply(this, arguments); const l = TOWN.vl, t = TOWN.vt, r = l + TOWN.vw, b = t + TOWN.vh;
  for (const V of hHamMet()) if (V.sig.includes('1') && V.box[0] < r && V.box[2] > l && V.box[1] < b && V.box[3] > t) c.drawImage(hHamEarth(V), V.box[0], V.box[1]);
}; }
// what of them is in view, among everything else that stands (14-view.js)
function hHamList(list, lights, shine, x0, x1, y0, y1) {
  for (const V of hHamMet()) {
    if (!V.sig.includes('1') || V.box[2] < x0 || V.box[0] > x1 || V.box[3] < y0 || V.box[1] - 20 > y1) continue; const s = HC.sites[V.id], now = hHamNow(s), live = !V.gone, home = {}, P = V.on && V.work ? V.work.P : [];
    for (const f of P) if (f.in && f.T) home[f.T.i] = 1;
    // (a building is seen whole, whoever is near it; one of the fighters behind it faintly through it, as through a wall: 74-sight.js)
    const put = (y, x, s) => list.push([y, 2, () => { ctx.drawImage(s.cv, x - s.ax, y - s.h); HSIGHT.tall.push([x - s.ax, y - s.h, s.cv.width, s.h, y, 1]); }]);
    const seen = T => T.x + T.w / 2 > x0 && T.x - T.w / 2 < x1 && T.y > y0 && T.y - T.h < y1, tend = live && P.some(f => !f.in && f.act === 'trade');
    for (const T of V.T) {
      if (!hHamUp(V, T) || !seen(T)) continue; const [lv, up, b] = hHamAt(s, T, now);
      if (up) { list.push([T.y, 2, () => hHamRaise(ctx, T, lv, up, b)]); if (!lv) continue; } else if (!lv) continue;
      const pl = T.k === 'cookfire' ? (live ? 1 : 0) : T.k === 'stall' ? (T.seed & 3) * 2 + (tend ? 1 : 0) : lv, sp = hearthSprite(T.k, pl, T.seed); if (!up) put(T.y, T.x, sp);
      if (T.n === 'o') { for (const sd of [-1, 1]) list.push([V.y + 8, 0, [V.y + 8, V.x + sd * 28, 'logseat', sd > 0 && live ? 1 : 0, 0]]); if (live) { list.push([T.y + .5, 2, () => { for (const q of sp.fire) hFlame(ctx, T.x - sp.ax + q[0], T.y - sp.h + q[1], q[2], .9); }]); lights.push([T.x, T.y - 5, 58]); } continue; }
      if (T.k !== 'house' || !live) continue;
      if (lv > 1 && sp.smoke.length) list.push([T.y + .1, 2, () => { for (const q of sp.smoke) hSmoke(ctx, T.x - sp.ax + q[0], T.y - sp.h + q[1]); }]);
      if (home[T.i]) { const X = T.x - sp.ax, Y = T.y - sp.h; shine.push([sp, X, Y, 0, 1]); lights.push([X + sp.door, T.y - 8, sp.win.length ? 32 : 24]); for (const q of sp.glow) lights.push([X + q[0], Y + q[1], q[2] * 1.2]); }   // (somebody is in: 44-windows.js lights the town's the same way)
    }
    for (const f of P) { if (f.in || f.x < x0 || f.x > x1 || f.y < y0 || f.y > y1) continue; const fx = lerp(f.px, f.x, TOWN.al), fy = lerp(f.py, f.y, TOWN.al); list.push([f.y, 2, () => hFolkDraw(f, fx, fy, true)]); if (hLanternOn(f)) lights.push([fx + f.face * 4, fy - 12, BALANCE_CONFIG.village.lantern.r, BALANCE_CONFIG.firelight.lamp]); }
  }
}
{ const f0 = hSitesList; hSitesList = function (list, lights, shine, x0, x1, y0, y1) { f0.apply(this, arguments); hHamList(list, lights, shine, x0, x1, y0, y1); }; }
// a thing going up: a field dug from one end to the other; a building on its footings and in its frame, as the town's are
// (59-construct.js); one being raised, the old one behind its scaffold
function hHamRaise(c, T, lv, up, b) {
  const old = lv ? hearthSprite(T.k, lv, T.seed) : null, sp = hearthSprite(T.k, up, T.seed); if (old) c.drawImage(old.cv, T.x - old.ax, T.y - old.h);
  if (T.k === 'farm') { const w = max(4, round(sp.w * b)); c.drawImage(sp.cv, 0, 0, w, sp.h, T.x - sp.ax, T.y - sp.h, w, sp.h); return; }
  if (T.k === 'cookfire') { if (b > .2) c.drawImage(sp.cv, T.x - sp.ax, T.y - sp.h); return; }
  if (old) hScaffold(c, T.x - old.ax, T.y, old.w, old.h, b); else hConStageDraw(c, { k: 'house', lv: 0, b, seed: T.seed }, sp, T.x, T.y);
}

// ---------------- the garrison between fights ----------------
// the men of the yard with nobody to fight: the first of them keeps the watch at their post; the others go and sit about
// their fire, or stand by it, now and then getting up for another place. (u.hy: the place each has; u.sat: down on the
// ground there, told to a friend's game)
function hHamSeat(q, K, u) {
  const M = HHMK().yard, took = q.units.filter(o => o !== u && o.hy).map(o => o.hy), stay = M.stay[0] + round(Math.random() * (M.stay[1] - M.stay[0]));
  for (let t = 0; t < 16; t++) {
    const a = Math.random() * TAU, r = M.r[0] + Math.random() * (M.r[1] - M.r[0]), x = K.fire[0] + cos(a) * r, y = K.fire[1] + 3 + sin(a) * r * .62;
    if (!hCastleIn(K, x, y) || hFree(x, y, 5, q.team) || took.some(o => hypot(o.x - x, o.y - y) < 14) || !hOpenLine(u.x, u.y, x, y, q.team) || !hOpenLine(q.ax, q.ay, x, y, q.team)) continue; return { x, y, sit: Math.random() < M.sit ? 1 : 0, t: stay };
  }
  return { x: u.sx, y: u.sy, sit: 0, t: 200 };
}
function hHamYard(q) {
  const W = q.wb, V = HSITE.live[q.cz], K = HC.castles && HC.castles[q.cz]; if (!V || !K || !K.fire) return; const rest = W.st === 'guard' && !q.fn && !q.goal && !V.alarm;
  q.units.forEach((u, i) => {
    if (!rest || !i || u.flee > 0 || u.tgt || u.st !== 'idle') { if (u.sat) u.sat = 0; if (!rest) u.hy = null; return; }
    let Y = u.hy; if (!Y || --Y.t <= 0) Y = u.hy = hHamSeat(q, K, u); const d = hypot(Y.x - u.x, Y.y - u.y), at = d < 5, k = at ? 1 : min(1, 12 / d), sat = at && Y.sit ? 1 : 0;
    u.sx = u.x + (Y.x - u.x) * k; u.sy = u.y + (Y.y - u.y) * k; u.sa = atan2(K.fire[1] - Y.y, K.fire[0] - Y.x); if ((u.sat | 0) !== sat) u.sat = sat;   // (a slot a step ahead of them: they stroll to it)
  });
}
{ const f0 = hSlots; hSlots = function (q) { f0.apply(this, arguments); if (q.cz !== undefined && q.wb && q.wb.role === 'yard') hHamYard(q); }; }
{ const f0 = hFrameOf; hFrameOf = function (u) { const p = f0.apply(this, arguments); return u.sat && p[0] === 'i' && u.look && u.look.man ? ['q', ((HU.t + u.id * 7) >> 6) & 1] : p; }; }   // (13-figures.js: the pose of a warden who has sat down by the fire)
