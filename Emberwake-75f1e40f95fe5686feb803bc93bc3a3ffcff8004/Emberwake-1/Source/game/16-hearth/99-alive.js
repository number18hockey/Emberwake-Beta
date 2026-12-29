// ============================================================================
// THE LIVING WORLD, TOGETHER: what goes on about you in a friend's town, as it goes on in the host's
// (98-together.js has the rest of playing together, 99-abroad.js what is done out in the country)
// ============================================================================
// The sky, the street, the bell and the folk at their work are the host's game's own. A friend's game is told only what it
// could not work out for itself, and shows the rest from what stands there: the lamps by the hour, the hens from the
// farms, the chips off a blow from who is swinging.
//
//   told with the light ('Hs', l: hCoLifeOut)    the weather and how strong, a tornado, where and how great, how wet the ground is; a festival; whether the
//                       bell has been called for, and whether the street is cleared; how many of each squad are fit, their
//                       heart, and where they stand
//   told as it happens  lightning on its way down ('Hbolt'), a building a tornado tears ('Htorn'), a cart up the road from another hearth ('Hcart')
//   told with the folk  ('Hf') what each is said to be at, the mark over them, and their home
//   worked out here     children, stallkeepers, lamplighter and watch, visitors once they are in the town's own record; hens
//                       and dogs; grass and birds; who is swimming; two who talk; the sounds of work; paths wearing
//
// Nothing here changes the town. Of what the sky does, each game hurts its own warden and nobody else's (65-weather.js hWxHarm).

Object.assign(HCO, { sky: null, shy: 0, lifeN: 0, fq: [], fqN: -1 });

// ---------------- the host tells ----------------
function hCoLifeOut() {
  const W = HWX, T = W.tor, D = HDEF;
  return { w: [W.k, W.nk, r2(W.amt)], t: T ? [round(T.x), round(T.y), r2(T.s), T.p | 0] : 0, m: [round((HS.mud || 0) * 1000) / 1000, r2(HS.dry || 0)], f: max(0, HVIL.fest | 0), b: [D.on ? 1 : 0, D.raid ? 1 : 0, hVilAlarm() ? 1 : 0], q: HARMY.q.slice(0, 4).map(q => [q.n | 0, round(q.mor || 0), round(q.cx || 0), round(q.cy || 0)]), g: hGoneOut(), c: hCourtOut() };   // (g: whoever is walking away from the town, 96-hearts.js. c: a king and his guards, 96-throne.js)
}
const hWxBolt0 = hWxBolt;
hWxBolt = function (x, y) { hWxBolt0(x, y); if (hCoHost()) sendAll({ t: 'Hbolt', x: r1(x), y: r1(y) }); };
const hVilCart0 = hVilCart;
hVilCart = function (good, sd = Math.random() < .5 ? -1 : 1) { hVilCart0(good, sd); if (hCoHost()) sendAll({ t: 'Hcart', g: good, s: sd }); };

// ---------------- a friend's game is told ----------------
const hCoLand = (v, a, d) => clamp(num(v, a + d / 2), a, a + d);   // (somewhere in the country, whatever was said)
function hCoLifeIn(l) {
  if (!l || typeof l !== 'object') return; const arr = v => Array.isArray(v) ? v : [], w = arr(l.w), b = arr(l.b), at = arr(l.t), C = HC, D = HDEF;
  HCO.sky = { k: hCoOwn(HWX_LONG, w[0]) ? w[0] : 'clear', nk: hCoOwn(HWX_LONG, w[1]) ? w[1] : '', amt: clamp(num(w[2], 0), 0, 1), t: at.length ? [hCoLand(at[0], C.x0, C.W), hCoLand(at[1], C.y0, C.H), clamp(num(at[2], 0), 0, 1), clamp(num(at[3], 2) | 0, 1, 5)] : null };
  { const m = arr(l.m); if (m.length) { HS.mud = clamp(num(m[0], 0), 0, 1); HS.dry = clamp(num(m[1], 0), 0, 9); } }   // (how wet the ground is: 65-wet-ground.js)
  HVIL.fest = clamp(num(l.f, 0) | 0, 0, 1e5); HCO.shy = b[2] ? 1 : 0;
  // the bell: rung here when it is called for there. (Whoever comes in while it hangs quiet after a call finds it so)
  const on = b[0] ? 1 : 0; if (!HCO.lifeN++) { D.on = on; D.raid = b[1] ? 1 : 0; } else if (on !== D.on) hBellCall(on, b[1]);
  // the squads: how many can stand, their heart, and where they are; and at what the town's record says they were told to do
  arr(l.q).slice(0, 4).forEach((t, i) => {
    const q = HARMY.q[i], Q = HS.sq[i]; if (!q || !Q || !Array.isArray(t)) return; q.n = clamp(num(t[0], 0) | 0, 0, 99); q.mor = clamp(num(t[1], 60), 0, 100); q.cx = hCoLand(t[2], C.x0, C.W); q.cy = hCoLand(t[3], C.y0, C.H);
    q.ord = Q.o === 'follow' ? 'follow' : 'hold'; q.goal = null; if (Q.o === 'hold') { q.ax = Q.x; q.ay = Q.y; }
  });
  hGoneIn(l.g);   // (whoever is walking away from the town, or lies where they fell: 96-hearts.js)
  hCourtIn(l.c);   // (where a king and his guards are: 96-throne.js)
}
function hCoBoltIn(m) { const x = num(m.x, NaN), y = num(m.y, NaN); if (hInCountry(x, y)) hWxBolt0(x, y); }
// the sky, as it was last told (65-weather.js hWeatherTick asks): what comes and goes does so a little at a time
function hCoSky() {
  const W = HWX, K = HCO.sky; if (!K) return; if (W.k !== K.k) { W.k = K.k; W.amt = K.amt; } else W.amt += clamp(K.amt - W.amt, -.01, .01); W.nk = K.nk;
  if (!K.t) { W.tor = null; return; } const [x, y, s, p] = K.t, T = W.tor || (W.tor = { x, y, s, t: 0, life: 1e9, a: 0, p }); T.t++; T.p = p;
  if (hypot(x - T.x, y - T.y) > 120) { T.x = x; T.y = y; } else { T.x += (x - T.x) * .12; T.y += (y - T.y) * .12; } T.s += (s - T.s) * .1;
}
// more of one of the folk than where they are and what is in their hands (98-together.js hCoFolkPut): b the marks told with
// their place; and, when these have changed, what they are said to be at, the sign over them, and where they live
function hCoFolkMore(f, b, q) {
  f.shel = b & 32 ? 1 : 0; f.eatN = b & 64 ? 1 : 0; if (b & 128) f.st = 'post'; else if (f.st === 'post') f.st = f.job ? 'start' : 'idle'; if (q.length < 10) return;
  f.nowN = String(q[7] || '').slice(0, 80); f.markN = typeof q[8] === 'string' && hCoOwn(HMARK_ART, q[8]) ? q[8] : null; f.home = typeof q[9] === 'string' && /^(-?\d[a-z]|b\d{1,9})$/.test(q[9]) ? q[9] : null;
}

// ---------------- each tick of a friend's game ----------------
// the folk, seen at what they do: two who talk have their word, the warden going by is waved at, a path wears under whoever
// walks it, and what flies off a blow and is heard of it is as it is in the host's game (42-townlife.js hWorkBeat)
function hCoFolkAlive() {
  const F = HS.folk, u = HU.cmd, calm = !hVilAlarm(), D = HDEF, T = F.filter(f => f.act === 'chat' && !f.out && !f.in); D.ringer = null;
  for (const f of F) {
    f.t++; if (f.cheer > 0) f.cheer--; hFolkWave(f, u, calm); f.chat = null; if (f.markN === 'bell') D.ringer = f; if (f.out || f.in) continue;
    if (f.act === 'chat') f.chat = T.find(g => g !== f && abs(g.x - f.x) < 34 && abs(g.y - f.y) < 16) || null;
    if (f.mv) { const o = hTileOf(f.x, f.y); if (o !== f.wo) { f.wo = o; hWearAdd(o); } } else if (f.act) hWorkBeat(f);
  }
}
// (98-together.js hCoGuestTick)
function hCoAliveTick() { hCoFolkAlive(); hVilTick(); hLifeTick(); hBellTick(); hWearFade(); hWeatherTick(); hLandsTick(); hNatureTick(); hCartsOn(); }
// the town has been read in afresh (S for S0: 98-together.js hCoTownApply): the sky, the grass and what was settling go on
// as they were; and what stands there now and did not is seen, and heard, to be finished
function hCoAliveSame(S0, S) {
  for (const o of [HWX, HNAT, HTOR]) if (o.s === S0) o.s = S; if (HCON.hs === S0) HCON.hs = S;
  for (const k in S.lots) {
    const L = S.lots[k], o = S0.lots[k], a = o && o.k === L.k ? o : null, t = a && HCON.settle.get(a); if (t !== undefined && t !== null) HCON.settle.set(L, t); if (a && a.bT) L.bT = a.bT;
    if (L.lv > (a ? a.lv : 0)) hBuiltSeen(k);
  }
  if (S.fire > S0.fire) hFireSurge();
}
{ const f0 = hCoGuestBegin; hCoGuestBegin = function () { f0(); Object.assign(HCO, { sky: null, shy: 0, lifeN: 0, fq: [], fqN: -1 }); Object.assign(HDEF, { w: null, on: 0, raid: 0, toll: 0, clear: 0, swing: 0, ringer: null, beat: [] }); }; }
