// ============================================================
//  THE HEARTH: the weather.
//  Every few minutes the sky changes, by the land you stand in. Each weather comes on slowly and goes slowly: nothing
//  arrives out of nowhere. And each comes light or heavy: how heavy this one may get is drawn when it begins (HWX.most),
//  and all of it, what is seen, what is heard, what it does, goes by how heavy it is now (HWX.amt, 0 to 1).
//    rain     a few thin streaks, up to a shower that veils the land. The drops are seen to land, on the ground and on
//             the leaves of the trees
//    fog      a thin mist, up to a fog that closes in about you: a few steps are seen, and nobody beyond them. Thicker
//             in the marshes, and the world blurred behind it. It is made of banks, like low clouds, that go by on the wind
//             with clear air between them; where each is at a moment is a matter of the world's clock (hMistAt), so that
//             everyone in a shared town sees the same ones over the same ground
//    storm    heavy rain, a dark sky, lightning; everyone goes slower in it. A strike is seen coming (the ground glows
//             where it will land for a second). Dead under it hardly anyone lives; a step or two off it burns, less with
//             every step; and what it comes down on is alight: a tree burns, and stands withered ever after; a roof has
//             to be put out. Hardly any is meant for you. From the third day a heavy storm may raise a tornado, which
//             outlasts it (65-whirlwind.js)
//    snow     flakes drifting down, where the land is cold (66-lands.js hColdAt); rain there falls as snow. At its
//             heaviest it is driven, and hides the land a little way off
//    hail     ice out of the sky: small stones that only rattle, up to big ones that hurt whoever stands out in the open
//             (the bigger they are seen to be, the more). Under the trees, and in the town, nobody is hit
//    sleet    rain and wet snow together: grey, and slow going
//    gale     wind with nothing in it but leaves and dust: slow going into it, a little quicker with it at your back
//  HWX is the weather of the moment (never saved: a world opens under a clear sky). hWeatherTick: a tick of it (1-hearth.js);
//  hWeatherDraw: over the world and under the HUD (14-view.js). The blur can be turned off (UI SETTINGS, 63-calm.js).
//  Its numbers: BALANCE_CONFIG.weather. And the light of the day itself, going and coming slowly: hDarkK, at the end
// ============================================================
const HWX = { s: null, k: 'clear', nk: '', amt: 0, t: 0, end: 0, flash: 0, hits: [], fires: [], scorch: [], spl: [], said: 0, tor: null, torAsk: false, boltT: 0, rumble: 0, drops: [], flakes: [], stones: [], bits: [], lt: 0, cx: 0, cy: 0, small: null, veil: null, clouds: null, mist: null, banks: null, mt: 0, mg: 0, wind: 0, rain: 0, hail: 0, pace: 1, most: 1, clock: 1 };   // (most: how heavy this one may get; clock: the hour at the last tick; pace: how much of their speed the weather leaves everyone)
// how likely each weather is, by the land. In the cold what would be rain falls as snow, and there is no thunder
const HWX_W = {
  vale: { clear: 6, rain: 3, storm: .5, fog: 2, hail: .4, sleet: .2, gale: .8 }, wood: { clear: 5, rain: 3, storm: .5, fog: 3, hail: .3, sleet: .2, gale: .5 }, moor: { clear: 4, rain: 2, storm: 1, fog: 3, hail: .5, sleet: .4, gale: 1.2 },
  fen: { clear: 3, rain: 2, storm: .5, fog: 5, hail: .3, sleet: .3, gale: .5 }, crag: { clear: 5, rain: 1, storm: 1, fog: 2, hail: .6, sleet: .4, gale: 1.4 }, ash: { clear: 5, rain: 1, storm: 1, fog: 2, hail: .3, sleet: .1, gale: 1.4 },
  cold: { clear: 4, snow: 5, fog: 2, hail: .2, sleet: .8, gale: 1 }
};
// how long each lasts, in ticks (60 a second)
const HWX_LONG = { clear: [10800, 21600], rain: [7200, 14400], storm: [5400, 10800], fog: [7200, 14400], snow: [7200, 18000], hail: [1500, 3600], sleet: [4800, 10800], gale: [5400, 12600] };
// the trees lightning comes down on, and that burn (11-wild-art.js, 2-art.js: by kind and look)
const HWX_TREES = { wild: { 2: 1, 3: 1, 4: 1, 5: 1, 12: 1, 13: 1, 14: 1 }, tree: { 0: 1, 1: 1 } };
// (whom the weather may hurt in this game: in your own country everyone but a friend's warden, in a friend's nobody but your
// own. So each of those who share a town is hurt in their own game, and once; who only looks on is not touched)
const hWxHarm = o => onlineCanBuild() && (netGuest() ? o === HU.cmd : !o.partner);
// the wind: which way it blows (an angle) and how hard (0 to 1). It turns, rises and falls slowly by the world's own
// clock, so that everyone in a shared town has the same wind: a light air even under a clear sky, and the weather's own
// on top of it (HWX.wind, below)
const hWindN = (t, s) => { const i = floor(t), f = t - i, e = f * f * (3 - 2 * f); return hh(i, s, 91) * (1 - e) + hh(i + 1, s, 91) * e; };
const hWindAng = (d = worldDays()) => hWindN(d * 2.3, 3) * TAU * 2;
const hWindAmt = () => clamp(.06 + .2 * hWindN(worldDays() * 6.1, 5) + HWX.wind, 0, 1);
// the last of the steps of a table that v has reached ([[from, what], ...]; 0 before the first)
const hWxStep = (T, v) => { let r = 0; for (const [at, x] of T) if (v >= at) r = x; return r; };

// whether what falls about here falls as snow: in the cold north, and all over a land of LONG WINTER (90-flow.js)
const hWxSnows = (x, y) => wt('frozen') || hColdAt(x, y) > .5;
function hWxPick() {
  const W = HWX, u = HU.cmd; if (W.k !== 'clear') return 'clear';
  const x = u ? u.x : hMid(), y = u ? u.y : 184, cold = hWxSnows(x, y), w = Object.assign({}, cold ? HWX_W.cold : HWX_W[hRegAt(x, y).bio] || HWX_W.vale);
  if (w.rain) w.rain *= hTraitK('rain'); if (w.storm) w.storm *= hTraitK('storm'); w.fog *= hTraitK('fog');   // (and as the land is: BALANCE_CONFIG.flow.trait)
  if (hTownDay() < 2) w.storm = 0;   // (no storm on the first day)
  let r = Math.random() * Object.values(w).reduce((a, b) => a + b, 0);
  for (const k in w) if ((r -= w[k]) < 0) return k; return 'clear';
}
// how heavy a spell of weather may get: light, middling or heavy, by chance (a thunderstorm is never a light one)
function hWxSev(k) {
  const B = BALANCE_CONFIG.weather; if (k === 'clear') return 1; let r = Math.random(), v = 1;
  for (const [p, a, b] of B.sev) if ((r -= p) < 0) { v = a + Math.random() * (b - a); break; }
  return k === 'storm' ? max(B.stormLeast, v) : v;
}
// a land that is MISTBOUND: at first light, under a clear sky, a thin mist comes up; the morning burns it off
function hWxMist() {
  const W = HWX, at = BALANCE_CONFIG.calendar.dawn, c0 = W.clock, c = W.clock = G.clock; if (!wt('mist') || !(c0 < at && c >= at) || W.k !== 'clear' || W.nk) return;
  const M = BALANCE_CONFIG.flow.trait.mist; W.k = 'fog'; W.amt = 0; W.most = M.mist; W.t = 0; W.end = M.t;
}

// ---------------- what stands where lightning lands ----------------
// the tile on whose own point a thing of the country stands (10-country.js hThings; -1: it stands a little off it, as a
// second tree on a tile does). A tree that burns is kept by its tile, and stands withered on that tile's point
function hWxTileOf(t) {
  const C = HC, i = (t[1] - C.x0) >> 4, j = (t[0] - C.y0) >> 4; if (i < 0 || j < 0 || i >= C.tw || j >= C.th) return -1;
  return round(i * 16 + hh(i, j, 71) * 15 + C.x0) === t[1] && round(j * 16 + hh(i, j, 72) * 15 + C.y0) === t[0] ? j * C.tw + i : -1;
}
// the nearest tree to a point, within r of it: where its foot is, its tile, and the thing itself (null: none)
function hWxTallAt(x, y, r) {
  const C = HC; if (!C.k) return null; let best = null, bd = r;
  for (let cy = floor((y - r - C.y0) / 256); cy <= floor((y + r - C.y0) / 256); cy++) for (let cx = floor((x - r - C.x0) / 256); cx <= floor((x + r - C.x0) / 256); cx++) {
    if (cx < 0 || cy < 0 || cx >= (C.W >> 8) || cy >= (C.H >> 8)) continue;
    for (const t of hThings(cx, cy)) { const K = HWX_TREES[t[2]]; if (!K || !K[t[3]]) continue; const d = hypot(t[1] - x, t[0] - y); if (d >= bd) continue; const o = hWxTileOf(t); if (o < 0 || HFREE.burnt.has(o)) continue; bd = d; best = { x: t[1], y: t[0], o, t }; }
  }
  return best;
}
// the nearest building of the town to a point, within r of the middle of its foot: [x, y of that, its key, how high its
// roof is]. Never the keep, and none that is alight already
function hWxRoofAt(x, y, r) {
  const S = HS; let best = null, bd = r;
  for (const key in S.lots) { const L = S.lots[key]; if (L.lv < 1 || L.fire || key === HKEEP) continue; const q = hLotRect(key), X = q[0] + q[2] / 2, Y = q[1] + q[3] - 3, d = hypot(X - x, Y - y); if (d < bd) { bd = d; best = [round(X), round(Y), key, round(q[3] * .8)]; } }
  return best;
}
// whether a building of the town is alight (lightning sets no second one alight while one burns)
function hWxAlight() { for (const key in HS.lots) if (HS.lots[key].fire) return true; return false; }
// whether someone stands within a step of a tree's foot: they push past it (12-units.js), and it keeps the hail off them
function hWxTreeBy(u) {
  const C = HC; if (!C.k) return false; const X = u.x - C.x0, Y = u.y - C.y0, ex = min(floor((X + 7) / 256), (C.W >> 8) - 1), ey = min(floor((Y + 7) / 256), (C.H >> 8) - 1);
  for (let cy = max(0, floor((Y - 2) / 256)); cy <= ey; cy++) for (let cx = max(0, floor((X - 7) / 256)); cx <= ex; cx++)   // (the square they stand in, nearly always; on its edge, the next as well: the tree may stand in that one)
    for (const t of hThings(cx, cy)) { const dy = t[0] - u.y; if (dy < -2) continue; if (dy > 7) break; if (abs(t[1] - u.x) >= 7) continue; const K = HWX_TREES[t[2]]; if (K && K[t[3]] || t[2] === 'wild' && t[3] === 0) return true; }
  return false;
}
// under cover: in a wood, by a tree, or among the town's roofs
const hWxRoofed = o => hKindAt(o.x, o.y) === HK.wood || hInWalls(o, 20) || hWxTreeBy(o);
// whether a point is within d of this game's own warden (what is only seen or heard is not made far from them)
const hWxNearMe = (x, y, d) => { const u = HU.cmd; return !!u && abs(u.x - x) < d && abs(u.y - y) < d; };

// ---------------- lightning ----------------
// lightning on its way down at (x, y): the ground glows for a second, and then it lands. What stands there is known
// from the first: a tree it will set alight (its tile, and how high up it the bolt ends), or a roof of the town
function hWxBolt(x, y) {
  const W = HWX; if (W.hits.length >= 12) return; const h = { x, y, t: 0, at: 66, pts: null };
  const roof = HS && hOnTown(x, y) ? hWxRoofAt(x, y, 4) : null, tr = roof ? null : hWxTallAt(x, y, 4);
  if (roof) { h.lot = roof[2]; h.top = roof[3]; } else if (tr) { const s = hearthSprite(tr.t[2], tr.t[3], tr.t[4]); h.tree = tr.o; h.top = round(s.h * .85); h.th = s.h; h.tw = s.cv.width; h.tk = [tr.t[2], tr.t[3], tr.t[4]]; h.x = tr.x; h.y = tr.y; }
  W.hits.push(h);
}
// this game's own warden was under it: their chronicle says what it was and how the next is seen coming, once a storm
function hWxStruck() { if (HWX.said) return; HWX.said = 1; hCoMum(() => hLog('Lightning finds you. The ground glows where it means to land: step off it.', '#c9cdd8')); }
// it lands. The light and the thunder; whoever is near burns, most of all dead under it; and what it struck is alight
function hWxStrike(h) {
  const W = HWX, u = HU.cmd, L = BALANCE_CONFIG.weather.bolt, top = h.top | 0;
  if (!u || hypot(h.x - u.x, h.y - u.y) < 600) { W.flash = 1; sfx('thunder', 0); G.shake = max(G.shake, 3); } else { W.flash = max(W.flash, .35); W.rumble = 50; }   // (about a friend a long way off: a light in the sky, and the thunder after it)
  const p = [[h.x + (Math.random() - .5) * 30, h.y - 340]]; for (let k = 1; k < 12; k++) p.push([lerp(p[0][0], h.x, k / 12) + (Math.random() - .5) * 14, lerp(p[0][1], h.y - top, k / 12)]); p.push([h.x, h.y - top]); h.pts = p;
  for (let k = 0; k < 8; k++) hFx('spark', h.x + (Math.random() - .5) * 16, h.y - top - Math.random() * 10, { life: 12 });
  hNear(h.x, h.y, L.r + 12, o => {
    if (!hWxHarm(o) || !hAlive(o) || o.fly) return; const d = hypot(o.x - h.x, o.y - h.y); if (d >= L.r) return;
    hWound(o, d <= L.dead ? L.dmg : L.dmg * (1 - d / L.r) * (1 - d / L.r), null, 'storm'); if (o === u) hWxStruck();
    if (d < L.r * .6 && o.st !== 'down' && !o.dead) { o.st = 'stun'; o.stT = 20; hStatus(o, 'burn', L.burn, null, { bd: 2 }); }   // (near enough, it throws them and sets them alight)
  });
  // what it came down on: the tree (here and in a friend's game alike: how long it burns is the tree's own, so that it is
  // the same in both), a roof (the town's own doing: 7-raids.js), or the grass, where it is dry land and not the town's
  const kd = hKindAt(h.x, h.y);
  if (h.tree !== undefined) hWxFire(h.x, h.y, 'tree', L.tree, { o: h.tree, h: h.th, w: h.tw, tk: h.tk, life: round(L.tree[0] + hh(h.tree % HC.tw, (h.tree / HC.tw) | 0, 77) * (L.tree[1] - L.tree[0])) });
  else if (h.lot) { if (!netGuest() && HS.lots[h.lot]) hSetFire(h.lot); }
  else if ((kd === HK.grass || kd === HK.wood) && !(hDepthAt(h.x, h.y) > 0) && !hWxSnows(h.x, h.y) && !hInWalls(h, 10)) hWxFire(h.x, h.y, 'ground', L.ground);
}
// something is alight where it stands (k: 'tree' or 'ground'), for a while (span: [least, most] ticks)
function hWxFire(x, y, k, span, o) {
  const W = HWX; if (W.fires.length >= 14 || W.fires.some(f => abs(f.x - x) < 6 && abs(f.y - y) < 6)) return null;
  const f = Object.assign({ x, y, k, t: 0, life: round(span[0] + Math.random() * (span[1] - span[0])), sd: (Math.random() * 1e4) | 0 }, o); W.fires.push(f); if (hWxNearMe(x, y, 420)) sfx('fire', 0); return f;
}
// a tree that has burned stands withered from now on, bare and grey, where it grew: kept with the town (47-freeform.js),
// and in a friend's game seen at once (the town, when it is next told, says the same)
function hWxWither(o) {
  const S = HS; if (HFREE.burnt.has(o) || HFREE.cut.has(o)) return; HFREE.burnt.add(o);
  if (!netGuest()) { const L = S.burnt || (S.burnt = []); if (L.length < 6000) L.push(hTref(o)); G.dirty = true; }
  hTileRedo(o);
}
function hWxFiresTick() {
  const W = HWX;
  for (let i = W.fires.length - 1; i >= 0; i--) {
    const f = W.fires[i]; f.t++;
    if (f.t % 20 === 0) hNear(f.x, f.y, 14, o => { if (hWxHarm(o) && hAlive(o) && !o.fly && hypot(o.x - f.x, o.y - f.y) < (f.k === 'tree' ? 9 : 7)) hStatus(o, 'burn', 90, null, { bd: 2 }); });   // (whoever stands in it burns)
    if (f.t % 12 === 0 && hWxNearMe(f.x, f.y, 380)) hEmber(f.x + frand(-5, 5), f.y - (f.k === 'tree' ? frand(8, f.h || 24) : frand(2, 8)), 34);
    if (f.k === 'tree' && !f.wd && f.t >= f.life * .6) { f.wd = 1; hWxWither(f.o); }   // (most of the way through, what is left of it is the bare tree: its burnt leaves are seen to go from it, below)
    if (f.t < f.life) continue; W.fires.splice(i, 1);
    if (f.k !== 'tree' && W.scorch.length < 24) W.scorch.push({ x: f.x, y: f.y, t: 0 });
  }
  for (let i = W.scorch.length - 1; i >= 0; i--) if (++W.scorch[i].t > 3600) W.scorch.splice(i, 1);   // (the black it leaves on the grass grows over in a minute)
}

// (mine: the sky is this game's to change. In a friend's town it is as the host tells it: 99-alive.js hCoSky)
function hWeatherTick() {
  const S = HS, W = HWX, u = HU.cmd, mine = !netGuest(), B = BALANCE_CONFIG.weather; if (!S) return;
  if (W.s !== S) { W.s = S; W.k = 'clear'; W.nk = ''; W.amt = 0; W.most = 1; W.clock = 1; W.t = 0; W.end = 7200 + ((Math.random() * 7200) | 0); W.hits.length = 0; W.fires.length = 0; W.scorch.length = 0; W.spl.length = 0; W.tor = null; W.flash = 0; W.rumble = 0; }
  W.t++; if (mine) hWxMist();
  if (mine && !W.nk && W.t >= W.end) W.nk = hWxPick();
  if (!mine) hCoSky();
  else if (W.nk) { W.amt = max(0, W.amt - 1 / 900); if (W.amt <= 0 || W.k === 'clear') { W.k = W.nk; W.nk = ''; W.t = 0; W.most = hWxSev(W.k); const L = HWX_LONG[W.k]; W.end = L[0] + ((Math.random() * (L[1] - L[0])) | 0); W.torAsk = W.k === 'storm' && hTownDay() >= 3 && Math.random() < B.tor.storms; if (W.torAsk) W.most = max(W.most, B.tor.heavy); W.boltT = 600; } }   // (a storm that is to raise a tornado is one of the heavy ones)
  else if (W.k !== 'clear') W.amt = min(W.most || 1, W.amt + 1 / 900);
  const a = W.amt, k = W.k, storm = k === 'storm' ? a : 0, cold = !!u && hWxSnows(u.x, u.y), hv = clamp((a - .6) / .4, 0, 1), P = B.pace; if (!storm) W.said = 0;
  W.rain = cold ? 0 : k === 'rain' || k === 'storm' || k === 'snow' ? a : k === 'sleet' ? a * .6 : 0;   // (what is heard of it: rain wherever it falls as rain, and nothing where it falls as snow)
  W.hail = k === 'hail' ? a : 0;
  // (how much of their speed it leaves everyone: a storm, sleet and hail by how heavy they are; rain and snow only at their heaviest)
  W.pace = 1 / (1 + (storm ? P.storm * a : k === 'rain' ? P.rain * hv : k === 'snow' ? (cold ? P.snow : P.rain) * hv : k === 'sleet' ? P.sleet * a : k === 'hail' ? P.hail * a : 0));
  // lightning: far off now and then, the sky lit and the thunder after it; and near, where it is seen coming
  if (storm > .6) {
    if (Math.random() < 1 / 420) { W.flash = max(W.flash, .35 + Math.random() * .3); W.rumble = 30 + ((Math.random() * 90) | 0); }
    if (mine && u && --W.boltT <= 0) {   // (about any of the wardens who are out in it: hardly ever where one stands, and on a tree or a roof where there is one)
      const L = B.bolt, v = hCoAny(); W.boltT = round((L.every[0] + Math.random() * (L.every[1] - L.every[0])) * (2 - storm)); let x = v.x, y = v.y;
      if (Math.random() >= L.aim) {
        const q = Math.random() * TAU, d = L.off[0] + Math.random() * (L.off[1] - L.off[0]); x += cos(q) * d; y += sin(q) * d * .7;
        const roof = hInWalls({ x, y }, 30) && Math.random() < L.roof && !hWxAlight() ? hWxRoofAt(x, y, 70) : null, tr = roof ? null : hWxTallAt(x, y, L.tall);
        if (roof && hypot(roof[0] - v.x, roof[1] - v.y) > L.r) { x = roof[0]; y = roof[1]; } else if (tr && hypot(tr.x - v.x, tr.y - v.y) > L.r) { x = tr.x; y = tr.y; }
      }
      if (hInCountry(x, y, 20)) hWxBolt(x, y);
    }
  }
  if (W.rumble > 0 && --W.rumble === 0) sfx('thunderFar', 0);
  for (let i = W.hits.length - 1; i >= 0; i--) { const h = W.hits[i]; h.t++; if (h.t === h.at) hWxStrike(h); if (h.t > h.at + 14) W.hits.splice(i, 1); }
  if (W.fires.length || W.scorch.length) hWxFiresTick();
  // hail: whoever stands out in the open is hit now and then, and the bigger the stones, the more it hurts
  if (W.hail > .3 && W.t % 10 === 0) {
    const H = B.hail, dmg = hWxStep(H.dmg, W.hail), p = 10 * H.hit * W.hail;
    if (dmg > 0) for (const o of HU.list) {
      if (Math.random() >= p || !hWxHarm(o) || !hAlive(o) || o.fly || o.hid || o.prey || hWxRoofed(o)) continue;   // (the small game has gone to ground)
      hWound(o, dmg + (Math.random() < .3 ? 1 : 0), null, 'hail'); if (o.onScreen) { hFx('hit', o.x, o.y - 12, { life: 8, a: -PI / 2, col: '#eef4fc' }); if (o === u) sfx('hailhit', 90); }
    }
  }
  hWxTornadoTick(mine, storm);
  // how hard the wind blows where you are (the sound of it: 67-nature.js)
  const T = W.tor, td = T && u ? hypot(T.x - u.x, T.y - u.y) : 1e9;
  W.wind = clamp((k === 'storm' ? .55 : k === 'gale' ? .8 : k === 'snow' ? (a > .75 ? .6 : .3) : k === 'sleet' ? .28 : k === 'hail' ? .25 : k === 'rain' ? .18 : 0) * a + (T ? T.s * clamp(1 - (td - 60) / (360 + 80 * (T.p || 2)), 0, 1) : 0), 0, 1);
}
// how much of their speed the weather leaves someone (1: all of it). In a gale it is by the way they go: slower into
// the wind, a little quicker with it at their back
function hWxPaceOf(u) {
  const W = HWX; if (W.k !== 'gale' || W.amt < .05 || u.mx === null) return W.pace;
  const P = BALANCE_CONFIG.weather.pace.gale, q = hWindAng(), dx = u.mx - u.x, dy = u.my - u.y, d = hypot(dx, dy) || 1, c = (dx * cos(q) + dy * sin(q)) / d;
  return 1 + W.amt * c * (c < 0 ? P[0] : P[1]);
}
// how slow the ground is under someone (10-country.js hSlowAt); and a warden pushing past a tree, on whatever ground,
// goes no quicker than BALANCE_CONFIG.weather.tree allows
function hSlowOf(u) { const s = hSlowAt(u.x, u.y, u.light), K = BALANCE_CONFIG.weather.tree; return u === HU.cmd && s < K && hWxTreeBy(u) ? K : s; }

// ---------------- on the screen ----------------
// the screen, softened: drawn small and back again over itself (k: how much; down: how small)
function hWxBlur(c, k, down) {
  if (!hBlurOn() || k <= .01) return; const cv = c.canvas, w = max(1, round(cv.width / down)), h = max(1, round(cv.height / down));
  let s = HWX.small; if (!s || s[0].width !== w || s[0].height !== h) s = HWX.small = mk(w, h, LIVE);
  const x = s[1]; x.imageSmoothingEnabled = true; x.globalCompositeOperation = 'copy'; x.drawImage(cv, 0, 0, w, h); x.globalCompositeOperation = 'source-over';
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = true; c.globalAlpha = k; c.drawImage(s[0], 0, 0, cv.width, cv.height); c.restore();
}
// what the weather hides: a colour over the screen (col, as much as a), all but a round about you (at ux, uy; r pixels
// of the screen out, soft at its edge). Made small and drawn large: nothing in it is sharp
function hWxVeil(c, col, a, r, ux, uy) {
  const SW = VS.W, SH = VS.H, w = max(1, ceil(SW / 4)), h = max(1, ceil(SH / 4)); let v = HWX.veil; if (!v || v[0].width !== w || v[0].height !== h) v = HWX.veil = mk(w, h, LIVE);
  const g = v[1], X = ux / 4, Y = uy / 4, R = max(4, r / 4); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); g.fillStyle = `rgba(${col},${a.toFixed(3)})`; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'destination-out'; const gr = g.createRadialGradient(X, Y, R * .3, X, Y, R); gr.addColorStop(0, 'rgba(0,0,0,.94)'); gr.addColorStop(.55, 'rgba(0,0,0,.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(X - R, Y - R, R * 2, R * 2);
  g.globalCompositeOperation = 'source-over'; c.save(); c.imageSmoothingEnabled = true; c.drawImage(v[0], 0, 0, SW, SH); c.restore();
}
// ---- the banks of mist a fog is made of (BALANCE_CONFIG.weather.mist) ----
// six clouds, each painted once: a row of great puffs, small ones round their edge, melted into one another; white above and
// a little blue below, and nothing at all of them at the picture's own edges
function hMistClouds() {
  if (HWX.clouds) return HWX.clouds; const W = 144, H = 80, out = [];
  for (let n = 0; n < 6; n++) {
    const R = mulberry32(9100 + n * 37), D = new Float32Array(W * H).fill(1), m = mk(W, H), img = m[1].createImageData(W, H), a = img.data;
    for (let i = 0; i < 16; i++) {
      const big = i < 5; let r, x, y;
      if (big) { r = 13 + 12 * (1 - abs(i - 2) / 2) + R() * 6; x = W * (.24 + .13 * i) + (R() - .5) * 8; y = H * .56 + (R() - .5) * 10; }
      else { r = 6 + R() * 9; const t = PI + (R() < .7 ? 1 : -1) * R() * PI; x = W * .5 + cos(t) * W * (.24 + .13 * R()); y = H * .56 + sin(t) * H * (.18 + .14 * R()); }
      x = clamp(x, r + 1, W - r - 1); y = clamp(y, r * .9 + 1, H - r * .9 - 1);
      for (let j = max(0, floor(y - r)); j <= min(H - 1, ceil(y + r)); j++) for (let q = max(0, floor(x - r)); q <= min(W - 1, ceil(x + r)); q++) { const dx = q - x, dy = (j - y) / .9, e = 1 - (dx * dx + dy * dy) / (r * r); if (e > 0) D[j * W + q] *= 1 - (big ? .8 : .62) * e; }
    }
    for (let o = 0; o < W * H; o++) { const v = floor(o / W) / H; a[o * 4] = round(lerp(250, 206, v)); a[o * 4 + 1] = round(lerp(252, 213, v)); a[o * 4 + 2] = round(lerp(254, 223, v)); a[o * 4 + 3] = round(255 * smooth((1 - D[o] - .06) / .86)); }
    m[1].putImageData(img, 0, 0); out.push(m[0]);
  }
  return HWX.clouds = out;
}
// the moment the mist is drawn for, in ticks of the world's own clock. A friend's game is told that clock now and then, in
// steps: it runs on by itself in between, at the pace the clock goes at just now (90-flow.js hPace: a long day is a slow
// one), and is drawn gently to what it is told, so that the banks glide there too
function hMistNow() {
  const W = HWX, t = worldDays() * HDAY; if (!netGuest() && ONLINE.role !== 'visitor') return W.mt = t;
  const d = clamp(G.time - W.mg, 0, 30) * hPace(G.clock); W.mg = G.time; W.mt = abs(t - W.mt) > 300 ? t : W.mt + d + (t - W.mt) * min(1, d * .02); return W.mt;
}
// every bank that is about at moment t and comes near a stretch of the country in its life. It goes by the moment and the
// place alone, and nothing is kept: whoever asks is told the same. Each stretch of mist.cell has two places in it a bank can
// rise from, half a life apart; each time one rises there it is another: elsewhere, of another size, with the wind of its
// own hour. few: how thick the fog must be before it is there at all
function hMistAt(t, x0, y0, x1, y1) {
  const M = BALANCE_CONFIG.weather.mist, [cw, ch] = M.cell, T = M.life * 60, far = M.speed[1] * .6 * M.life, big = M.size[2][1] * .75, out = [];
  for (let j = floor((y0 - far - big) / ch) - 1; j <= floor((y1 + far + big) / ch); j++) for (let i = floor((x0 - far - big) / cw) - 1; i <= floor((x1 + far + big) / cw); i++) for (let g = 0; g < 2; g++) {
    const c = hh(i, j, 501) + g / 2, n = floor(t / T + c), r = k => hh(i + (n * 2 + g) * 7919, j, k), z = M.size[r(503) < .4 ? 0 : r(503) < .78 ? 1 : 2], w = lerp(z[0], z[1], r(504)), x = (i + r(505)) * cw, y = (j + r(506)) * ch, R = far + w * .75;
    if (x + R < x0 || x - R > x1 || y + R < y0 || y - R > y1) continue;
    const at = (n - c) * T, d = (at + T / 2) / HDAY, A = hWindAng(d), go = lerp(M.speed[0], M.speed[1], hWindN(d * 6.1, 5)) * lerp(.8, 1.2, r(507)) * M.life, k = floor(r(510) * 6);
    out.push({ id: i + ',' + j + ',' + (n * 2 + g), at, x, y, vx: cos(A) * go, vy: sin(A) * go * .8, w, h: lerp(.46, .58, r(508)), few: r(502), most: lerp(.6, 1, r(509)), k, k2: (k + 1 + floor(r(511) * 5)) % 6 });
  }
  return out;
}
// one of them at moment t, in a fog as heavy as a: [x, y, how wide, how high, how much of it there is, how far its two
// clouds have slid apart], or null: it is not there
function hMistBank(b, t, a) {
  const M = BALANCE_CONFIG.weather.mist, e = (t - b.at) / (M.life * 60), on = clamp((lerp(M.many[0], M.many[1], a) - b.few) * 4, 0, 1) * smooth(min(e, 1 - e) * 3.5) * b.most; if (!(on > .01)) return null;
  const w = b.w * lerp(.88, 1.12, e); return [b.x + b.vx * (e - .5), b.y + b.vy * (e - .5), w, w * b.h, on, (e - .5) * w * .3];
}
// those about the view: looked for once a second, or when the view has gone past what was looked at
function hMistNear(t, left, top, vw, vh) {
  let K = HWX.banks; if (!K || abs(t - K.t) > 60 || left < K.x0 || top < K.y0 || left + vw > K.x1 || top + vh > K.y1) { const p = 160; K = HWX.banks = { t, x0: left - p, y0: top - p, x1: left + vw + p, y1: top + vh + p }; K.L = hMistAt(t, K.x0, K.y0, K.x1, K.y1); } return K.L;
}
// the banks over the view, drawn small and laid on large, as what a fog hides is. a: how heavy the fog is; op: how solid
// they are; lit: 1 by day, 0 by night; and a round about the warden left open in them as in the veil under them (at ux, uy,
// r pixels of the screen out; gap: how open)
function hMistDraw(c, left, top, vw, vh, a, op, lit, ux, uy, r, gap) {
  const SW = VS.W, SH = VS.H, w = max(1, ceil(SW / 4)), h = max(1, ceil(SH / 4)), k = (TOWN.z || 2) / 4, t = hMistNow(); let v = HWX.mist; if (!v || v[0].width !== w || v[0].height !== h) v = HWX.mist = mk(w, h, LIVE);
  const g = v[1], C = hMistClouds(), put = (n, x, y, W, H, al) => { g.globalAlpha = al; g.drawImage(C[n], x - W / 2, y - H / 2, W, H); };
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.imageSmoothingEnabled = true; g.clearRect(0, 0, w, h);
  for (const q of hMistNear(t, left, top, vw, vh)) {
    const b = hMistBank(q, t, a); if (!b) continue; const x = (b[0] - left) * k, y = (b[1] - top) * k, W = b[2] * k, H = b[3] * k, s = b[5] * k; if (x + W * .75 < 0 || x - W * .75 > w || y + H < 0 || y - H > h) continue;
    put(q.k, x - s, y, W, H, b[4] * .72); if (W > 40) put(q.k2, x + s, y + H * .1, W * .8, H * .8, b[4] * .6);   // (a small one seen from far up is one cloud, not two: nobody could tell, and there are many)
  }
  g.globalAlpha = 1; if (lit < 1) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(70,78,100,${(.85 * (1 - lit)).toFixed(3)})`; g.fillRect(0, 0, w, h); }
  if (gap > .01) { const X = ux / 4, Y = uy / 4, R = max(4, r / 4), gr = g.createRadialGradient(X, Y, R * .3, X, Y, R); gr.addColorStop(0, `rgba(0,0,0,${gap.toFixed(3)})`); gr.addColorStop(.55, `rgba(0,0,0,${(gap * .7).toFixed(3)})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = gr; g.fillRect(X - R, Y - R, R * 2, R * 2); }
  g.globalCompositeOperation = 'source-over'; c.save(); c.imageSmoothingEnabled = true; c.globalAlpha = op; c.drawImage(v[0], 0, 0, SW, SH); c.restore();
}
// where lightning is about to land, and the bolt when it does (in the world's own pixels)
function hWxWorldDraw(c, now) {
  const W = HWX;
  for (const h of W.hits) {
    if (h.t < h.at) { const k = h.t / h.at, r = 5 + k * 11, fl = ((h.t >> 2) & 1) ? 1 : .7; c.fillStyle = `rgba(200,225,255,${(.12 + k * .4) * fl})`; c.beginPath(); c.ellipse(h.x, h.y, r, r * .45, 0, 0, TAU); c.fill(); c.fillStyle = `rgba(255,255,255,${k * .5 * fl})`; c.beginPath(); c.ellipse(h.x, h.y, r * .4, r * .18, 0, 0, TAU); c.fill(); }
    else if (h.pts) { const k = 1 - (h.t - h.at) / 14; c.strokeStyle = `rgba(235,242,255,${k})`; c.lineWidth = 2; c.beginPath(); c.moveTo(h.pts[0][0], h.pts[0][1]); for (const p of h.pts) c.lineTo(p[0], p[1]); c.stroke(); c.fillStyle = `rgba(30,26,34,${.5 * k})`; c.beginPath(); c.ellipse(h.x, h.y, 9, 4, 0, 0, TAU); c.fill(); }
  }
}
// what burns after a strike, drawn where it stands among everything else (14-view.js asks, with the things of the
// country): a tree alight in its crown and down its trunk, going grey and bare as it burns; the grass, a few low flames.
// Each lights the night about it
function hWxFiresList(list, lights, x0, x1, y0, y1) {
  for (const f of HWX.fires) { if (f.x < x0 || f.x > x1 || f.y < y0 || f.y > y1 + 60) continue; list.push([f.y + .5, 2, () => hWxFireDraw(ctx, f)]); lights.push([f.x, f.y - (f.k === 'tree' ? (f.h || 24) * .5 : 4), f.k === 'tree' ? 64 : 36, BALANCE_CONFIG.firelight.lamp]); }
}
function hWxFireDraw(c, f) {
  const k = clamp(min(f.t / 40, (f.life - f.t) / 60), 0, 1), fl = .75 + .25 * sin(G.time * .3 + f.sd);   // (it takes, and at the last it dies down)
  if (f.k !== 'tree') { c.fillStyle = 'rgba(24,18,16,.4)'; c.beginPath(); c.ellipse(f.x, f.y, 8, 3.5, 0, 0, TAU); c.fill(); for (let j = 0; j < 3; j++) hFlame(c, f.x - 5 + j * 5 + ((f.sd >> j) & 1), f.y - (j & 1), 2 + (j & 1), k * fl); return; }
  // (the tree's own picture, burnt black, laid over it: darker and darker as it burns; and once the bare tree is all that
  // stands there (hWxFiresTick), going from it, as its leaves do)
  const h = f.h || 24, w = f.w || 14, q = f.t / f.life, a = q < .6 ? q / .6 * .8 : .8 * (1 - (q - .6) / .4);
  if (f.tk && a > .02) {
    const s = hearthSprite(f.tk[0], f.tk[1], f.tk[2]);
    if (!f.ch) { const m = mk(s.cv.width, s.cv.height), g = m[1]; g.drawImage(s.cv, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#17110f'; g.fillRect(0, 0, s.cv.width, s.cv.height); f.ch = m[0]; f.ax = s.ax; f.sh = s.h; }
    c.globalAlpha = a; c.drawImage(f.ch, f.x - f.ax, f.y - f.sh); c.globalAlpha = 1;
  }
  for (let j = 0; j < 5; j++) hFlame(c, round(f.x + (hh(f.sd, j, 5) - .5) * w * .7), round(f.y - h * (.25 + .6 * hh(f.sd, j, 6))), 3 + (j % 3), k * fl);
  hFlame(c, f.x, f.y - 2, 2, k * fl);
}
// the black a fire leaves on the grass (on the ground, under all that stands)
function hWxGroundDraw(c) {
  for (const m of HWX.scorch) { const a = .42 * (1 - m.t / 3600); if (a <= .01) continue; c.fillStyle = `rgba(22,17,15,${a.toFixed(3)})`; c.beginPath(); c.ellipse(m.x, m.y, 9, 4, 0, 0, TAU); c.fill(); c.fillStyle = `rgba(12,10,9,${a.toFixed(3)})`; c.beginPath(); c.ellipse(m.x - 1, m.y, 5, 2, 0, 0, TAU); c.fill(); }
}
// what the rain and the hail do where they land, in the world's own pixels (over the ground and all that stands, under
// the night): a drop is seen to burst on the ground, or on the leaves of a tree; a hailstone to bounce, lie a moment
// and melt. Seen, and nothing else: left out by EFFECTS: PLAIN and FPS MODE
function hWxLandDraw(c) {
  const W = HWX, L = W.spl, u = HU.cmd, vl = TOWN.vl, vt = TOWN.vt, vw = TOWN.vw, vh = TOWN.vh, now = performance.now(); if (!u || !vw || !HC.k) return;
  if (fxPlain()) { L.length = 0; return; }
  const k = W.k, a = W.amt, cold = hWxSnows(u.x, u.y), rain = cold ? 0 : k === 'rain' || k === 'storm' || k === 'snow' ? a : k === 'sleet' ? a * .5 : 0, hail = k === 'hail' ? a : 0;
  if (rain > .05) for (let e = rain * vw * vh / 22000; e > 0 && L.length < 200; e--) {
    if (e < 1 && Math.random() > e) break; const x = vl + Math.random() * vw, y = vt + Math.random() * vh;
    if (Math.random() < .35) {   // (on a tree: on its leaves, somewhere in its crown)
      const T = hThings(clamp(floor((x - HC.x0) / 256), 0, (HC.W >> 8) - 1), clamp(floor((y - HC.y0) / 256), 0, (HC.H >> 8) - 1)), t = T.length ? T[(Math.random() * T.length) | 0] : null, K = t && HWX_TREES[t[2]];
      if (K && K[t[3]]) { const s = hearthSprite(t[2], t[3], t[4]); L.push({ x: t[1] + (Math.random() - .5) * s.cv.width * .6, y: t[0] - s.h * (.45 + .5 * Math.random()), t0: now, life: 170 + Math.random() * 70, k: 1 }); continue; }
    }
    if (!(hDepthAt(x, y) > 0) && hKindAt(x, y) !== HK.water) L.push({ x, y, t0: now, life: 150 + Math.random() * 70, k: 0 });
  }
  if (hail > .05) { const big = hWxStep(BALANCE_CONFIG.weather.hail.size, hail); for (let e = hail * vw * vh / 40000; e > 0 && L.length < 260; e--) { if (e < 1 && Math.random() > e) break; L.push({ x: vl + Math.random() * vw, y: vt + Math.random() * vh, t0: now, life: 480 + Math.random() * 160, k: 2, sz: 1 + ((Math.random() * big) | 0), vx: (Math.random() - .5) * 5 }); } }
  if (!L.length) return;
  c.fillStyle = 'rgba(205,220,240,.6)';
  for (let i = L.length - 1; i >= 0; i--) {
    const s = L[i], q = (now - s.t0) / s.life; if (q >= 1 || q < 0) { L[i] = L[L.length - 1]; L.pop(); continue; } if (s.k === 2) continue;
    const d = 1 + q * 2.2, up = round(sin(q * PI) * 2.4), X = round(s.x), Y = round(s.y); c.fillRect(round(s.x - d), Y - up, 1, 1); c.fillRect(round(s.x + d), Y - up, 1, 1); if (q < .35) c.fillRect(X, Y - 1, 1, 1);
  }
  for (const s of L) {
    if (s.k !== 2) continue; const q = (now - s.t0) / s.life, b = q < .4 ? sin(q / .4 * PI) * (2 + s.sz * 1.5) : 0, X = round(s.x + s.vx * min(q, .4) / .4), Y = round(s.y - b);
    c.fillStyle = q > .7 ? `rgba(238,244,252,${(.95 * (1 - (q - .7) / .3)).toFixed(2)})` : 'rgba(238,244,252,.95)';
    if (s.sz >= 3) { c.fillRect(X, Y - 2, 1, 3); c.fillRect(X - 1, Y - 1, 3, 1); } else c.fillRect(X, Y - s.sz + 1, s.sz, s.sz);
  }
}
// what flies in a gale: leaves, and dust
const HWX_BITS = ['#6f8f3c', '#a8a04a', '#8a6a3c', '#c9bfa4', '#d8d2c0'];
function hWeatherDraw(c, left, top, vw, vh, al) {
  const W = HWX, Z = TOWN.z || 2, SW = VS.W, SH = VS.H, now = performance.now(), dt = clamp((now - (W.lt || now)) / 16.67, 0, 3), B = BALANCE_CONFIG.weather; W.lt = now;
  hNatSkyDraw(c); hWxWorldDraw(c, now);   // (bits of grass in the air, a flock going over: 67-nature.js)
  c.setTransform(1, 0, 0, 1, 0, 0);
  // (how far the view has moved since the last frame: what drifts in the air keeps its place in the world)
  let mx = (left - W.cx) * Z, my = (top - W.cy) * Z; W.cx = left; W.cy = top; if (abs(mx) > SW / 2 || abs(my) > SH / 2) mx = my = 0;
  if (W.flash > .01) W.flash *= Math.pow(.84, dt);
  if (W.amt <= .01 && W.flash <= .01 && !W.tor && !HTOR.deb.length) { W.drops.length = 0; W.flakes.length = 0; W.stones.length = 0; W.bits.length = 0; return; }
  const u = HU.cmd, cold = u ? hWxSnows(u.x, u.y) : false, a = W.amt, k = W.k, day = clamp(G.dn, 0, 1), storm = k === 'storm' ? a : 0, mob = mobileDevice ? .6 : 1, wet = k === 'rain' || k === 'storm' || k === 'snow';
  // (what falls where you stand: rain, or in the cold snow; sleet is some of each; hail is hail anywhere)
  const sleet = k === 'sleet' ? a : 0, rains = cold ? 0 : wet ? a : sleet * .6, snows = cold ? (wet || sleet ? a : 0) : sleet * .5, hail = k === 'hail' ? a : 0, gale = k === 'gale' ? a : 0;
  const fogA = k === 'fog' ? a * (u && hRegAt(u.x, u.y).bio === 'fen' ? 1 : .78) : storm * .12;
  // the world softened behind the weather
  if (fogA > .01) hWxBlur(c, min(.8, fogA * .9), 4); else if (rains > .01) hWxBlur(c, .2 * rains, 2);
  if (storm > .01) { c.fillStyle = `rgba(14,16,30,${(.4 * storm).toFixed(3)})`; c.fillRect(0, 0, SW, SH); }
  else if (hail > .01 || sleet > .01 || gale > .01) { c.fillStyle = `rgba(30,34,48,${(.2 * max(hail, sleet, gale * .5)).toFixed(3)})`; c.fillRect(0, 0, SW, SH); }   // (the sky is over: the light goes grey)
  // fog: an even grey over everything, thin under the banks of a mist (they come after what a fog hides, below), and a
  // little of it in a storm. Its colour goes slowly from the day's to the night's
  const lit = smooth((day - .2) / .4), fogC = [[44, 205], [48, 209], [62, 216]].map(q => round(lerp(q[0], q[1], lit))).join();
  if (fogA > .01) { c.fillStyle = `rgba(${fogC},${(fogA * (k === 'fog' ? B.mist.grey : .44)).toFixed(3)})`; c.fillRect(0, 0, SW, SH); }
  // what it hides: a thick fog closes in about you, to a few steps at its thickest; driven snow and a heavy shower hide
  // the land further off
  let gap = 0, gapR = 0;   // (how open the banks are about you, and how far out)
  if (u) {
    let va = 0, vr = 0, col = '';
    if (k === 'fog' && a > B.fog.from) { const q = Math.pow((a - B.fog.from) / (1 - B.fog.from), .7); va = B.fog.hide * q; vr = lerp(B.fog.far, B.fog.near, q); col = fogC; gap = q * .92; gapR = vr * 1.15; }
    else if (snows > B.snow.from) { const q = (snows - B.snow.from) / (1 - B.snow.from); va = B.snow.hide * q; vr = lerp(B.snow.far, B.snow.near, q); col = day > .4 ? '232,236,244' : '70,76,96'; }
    else if (rains > B.rain.from) { const q = (rains - B.rain.from) / (1 - B.rain.from); va = B.rain.hide * q; vr = lerp(B.rain.far, B.rain.near, q); col = day > .4 ? '128,140,158' : '40,46,62'; }
    if (va > .01) hWxVeil(c, col, va, vr * Z, (u.x - left) * Z, (u.y - 10 - top) * Z);
  }
  // the banks of mist, going by over it
  if (k === 'fog' && fogA > .01) hMistDraw(c, left, top, vw, vh, a, min(1, a * 4) * lerp(B.mist.thick[0], B.mist.thick[1], a) * (fogA / a) * lerp(.6, 1, lit), lit, u ? (u.x - left) * Z : 0, u ? (u.y - 10 - top) * Z : 0, gapR * Z, gap);
  if (W.tor || HTOR.deb.length) { c.setTransform(Z, 0, 0, Z, -left * Z, -top * Z); hWxTornadoDraw(c, now); c.setTransform(1, 0, 0, 1, 0, 0); }   // (and what it has flung up, still coming down: 65-whirlwind.js)
  // rain: streaks, leaning with the wind. A light rain is a few of them, thin; a shower many, and longer; a storm's lean most
  if (rains > .01) {
    const n = round(SW * SH / 7000 * rains * (.55 + 1.15 * rains) * (storm ? 1.15 : 1) * mob), D = W.drops, sl = storm ? 2 + 1.6 * rains : 1 + 1.2 * rains, L = Z * (3.5 + 2.5 * rains);
    while (D.length < n) D.push([Math.random() * SW, Math.random() * SH, 9 + Math.random() * 7, .6 + Math.random() * .8]); if (D.length > n) D.length = n;
    c.beginPath();
    for (const d of D) {
      d[0] += sl * dt - mx; d[1] += d[2] * dt * (Z / 2) - my;
      if (d[1] > SH) { d[1] -= SH + L; d[0] = Math.random() * SW; } else if (d[1] < -L) d[1] += SH + L; if (d[0] < 0) d[0] += SW; else if (d[0] > SW) d[0] -= SW;
      const l = L * d[3]; c.moveTo(d[0], d[1]); c.lineTo(d[0] - sl * l / d[2], d[1] - l);
    }
    c.strokeStyle = `rgba(${day > .4 ? '185,200,222' : '110,125,155'},${(.2 + .3 * rains).toFixed(2)})`; c.lineWidth = max(1, round(Z / 2)); c.stroke();
  } else W.drops.length = 0;
  // snow: flakes, drifting as they fall; driven sideways when it is heavy
  if (snows > .01) {
    const hard = storm || snows > .75, n = round(SW * SH / 5200 * snows * (hard ? 1.7 : 1) * mob), F = W.flakes, sz = max(1, round(Z / 2));
    while (F.length < n) F.push([Math.random() * SW, Math.random() * SH, .5 + Math.random() * 1.1, Math.random() * TAU, Math.random() < .3 ? 2 : 1]); if (F.length > n) F.length = n;
    c.fillStyle = 'rgba(242,246,255,.9)';
    for (const f of F) {
      f[3] += .03 * dt; f[0] += (sin(f[3]) * .5 + (hard ? 2.4 : .35)) * dt - mx; f[1] += f[2] * (sleet ? 2.2 : 1) * dt * (Z / 2) - my;
      if (f[1] > SH) { f[1] -= SH + 4; f[0] = Math.random() * SW; } else if (f[1] < -4) f[1] += SH + 4; if (f[0] < 0) f[0] += SW; else if (f[0] > SW) f[0] -= SW;
      c.fillRect(round(f[0]), round(f[1]), sz * f[4], sz * f[4]);
    }
    c.fillStyle = `rgba(235,240,250,${(.07 * snows).toFixed(3)})`; c.fillRect(0, 0, SW, SH);
  } else W.flakes.length = 0;
  // hail: stones coming straight down, fast. Small ones in a light fall; in a heavy one some are big, and seen to be
  if (hail > .01) {
    const big = hWxStep(B.hail.size, hail), n = round(SW * SH / 9000 * hail * (.6 + .8 * hail) * mob), D = W.stones;
    while (D.length < n) D.push([Math.random() * SW, Math.random() * SH, 13 + Math.random() * 8, 1 + ((Math.random() * big) | 0)]); if (D.length > n) D.length = n;
    c.fillStyle = 'rgba(238,244,252,.95)';
    for (const d of D) {
      d[0] += 1.2 * dt - mx; d[1] += d[2] * dt * (Z / 2) - my;
      if (d[1] > SH) { d[1] -= SH + 12; d[0] = Math.random() * SW; d[3] = 1 + ((Math.random() * big) | 0); } else if (d[1] < -12) d[1] += SH + 12; if (d[0] < 0) d[0] += SW; else if (d[0] > SW) d[0] -= SW;
      const s = max(1, round(d[3] * Z)), X = round(d[0]), Y = round(d[1]); if (s >= 4) { c.fillRect(X + 1, Y, s - 2, s); c.fillRect(X, Y + 1, s, s - 2); } else c.fillRect(X, Y, s, s);   // (a big one is round)
    }
  } else W.stones.length = 0;
  // a gale: leaves and dust going by on the wind, and the wind itself seen in the lines they draw
  if (gale > .01) {
    const n = round(SW * SH / 26000 * gale * mob) + 2, D = W.bits, q = hWindAng(), wx = cos(q), wy = sin(q), U = max(1, round(Z / 2));
    while (D.length < n) D.push([Math.random() * SW, Math.random() * SH, 5 + Math.random() * 6, Math.random() * TAU, (Math.random() * HWX_BITS.length) | 0]); if (D.length > n) D.length = n;
    c.lineWidth = U; c.strokeStyle = `rgba(226,230,236,${(.1 + .12 * gale).toFixed(2)})`; c.beginPath();
    for (const d of D) {
      d[3] += .12 * dt; const sp = d[2] * (.5 + gale) * (Z / 2) * dt; d[0] += wx * sp - mx; d[1] += wy * sp + sin(d[3]) * .8 * dt - my;
      if (d[0] < -12) d[0] += SW + 24; else if (d[0] > SW + 12) d[0] -= SW + 24; if (d[1] < -12) d[1] += SH + 24; else if (d[1] > SH + 12) d[1] -= SH + 24;
      const l = d[2] * (2 + 3 * gale) * U; c.moveTo(d[0], d[1]); c.lineTo(d[0] - wx * l, d[1] - wy * l);
    }
    c.stroke();
    for (const d of D) { c.fillStyle = HWX_BITS[d[4]]; c.fillRect(round(d[0]), round(d[1]), d[4] < 3 ? 2 * U : U, U); }
  } else W.bits.length = 0;
  if (W.flash > .01) { c.fillStyle = `rgba(235,240,255,${min(.7, W.flash * .7).toFixed(3)})`; c.fillRect(0, 0, SW, SH); }
}
Object.assign(SFX, {
  thunderFar() { noise(2.6, .6, 220, 40, .6, 'lowpass', 0, .5); noise(1.8, .42, 160, 35, .8, 'lowpass', 1, .4); },   // (thunder far off: a rumble rolling in, and on)
  hailhit() { noise(.03, .16, 3600, 2200, 2.2, 'bandpass'); noise(.05, .1, 700, 300, 1, 'lowpass', .01); }   // (a stone off your own head: a hard tick, and the knock of it)
});
// what burns after a strike stands among the things of the country; what lands is drawn with the sparks and the puffs;
// and the black a fire leaves lies on the ground with the rings on the water (14-view.js)
{ const f0 = hThingsList; hThingsList = function (list, lights, x0, x1, y0, y1) { f0(list, lights, x0, x1, y0, y1); if (HWX.fires.length) hWxFiresList(list, lights, x0, x1, y0, y1); }; }
{ const f0 = hFxDraw; hFxDraw = function (c, al) { f0(c, al); hWxLandDraw(c); }; }
{ const f0 = hTinyGround; hTinyGround = function (c) { if (HWX.scorch.length) hWxGroundDraw(c); f0(c); }; }

// ---------------- the light of the day ----------------
// how dark it is, 0 (day) to 1 (night), by the clock alone. The evening takes a fifth of the day to come down and the
// morning a sixth to come up, each slowly at its start and slowly at its end: there is no moment at which it is suddenly
// dark, or suddenly light. (What people do by night and by day goes by the sun as it always did: 14-main/1-main.js G.dn)
function hDarkK() {
  const B = BALANCE_CONFIG.weather, t = ((G.clock % 1) + 1) % 1, e = v => v * v * (3 - 2 * v), a = B.dusk[0], b = B.dusk[1], c = B.dawn[0], d = B.dawn[1];
  return t >= c ? 1 - e((t - c) / (d - c)) : t >= b ? 1 : t >= a ? e((t - a) / (b - a)) : t < d - 1 ? 1 - e((t + 1 - c) / (d - c)) : 0;
}
// the colour the dark is laid over the land in: the blue of the night; and while the light is going or coming, some of
// the red of a low sun in it, the more the lighter it still is
function hDarkCol(nk) {
  const w = (1 - hDarkK()) * (1 - hDarkK()), D = BALANCE_CONFIG.weather.low;
  return 'rgba(' + round(lerp(9, D[0], w)) + ',' + round(lerp(11, D[1], w)) + ',' + round(lerp(32, D[2], w)) + ',' + nk.toFixed(3) + ')';
}
