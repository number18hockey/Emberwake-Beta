// ============================================================
//  THE HEARTH: wet ground. Here and there in the grass lies a patch of bare earth, and what it is goes by the weather.
//    in the rain   it darkens a little at a time, from pale earth through damp to mud; and in a long rain puddles stand
//                  in it, and the drops ring them
//    after it      it dries as slowly: mud, damp earth, pale dry earth; and after a day or two with no rain it cracks
//  Mud is slow going, the wetter the slower (dry, it is as the grass is); and it is heard underfoot, and splashes.
//  How wet the land is (HS.mud, 0 to 1) and how long it has been dry (HS.dry, in days) belong to the town: kept with it
//  (47-freeform.js) and told to friends (99-alive.js). Where the patches lie is the country's own, worked out from the
//  land and the same for everyone (hMudCell); nothing of them is saved. There are none in the cold or on the ash, none in
//  the town, on a road or a trail, or at any place of the country's own.
//  Its numbers: BALANCE_CONFIG.weather.mud
// ============================================================
const HMUD = { k: null, cells: new Map(), stepT: 0 };
// whether a patch may lie there: plain grass under all of it, and nothing of the country's or the town's on it. (All of
// it: a patch reaches r to either side and half of that up and down. It is looked at every few pixels, so that no tile
// of anything else and no edge of a pond lies between two looks)
function hMudFits(x, y, r) {
  const C = HC; if (!hInCountry(x, y, r + 24) || hInTown(x - hMid(), y) || hColdAt(x, y) > .35 || hRegAt(x, y).bio === 'ash') return false;
  const nx = ceil(r / 6), ny = ceil(r / 12);
  for (let b = -ny; b <= ny; b++) for (let a = -nx; a <= nx; a++) { const X = x + a / nx * (r + 2), Y = y + b / ny * (r * .5 + 2), o = hTileOf(X, Y); if (C.k[o] !== HK.grass || (C.tk && C.tk[o]) || hDepthAt(X, Y) > 0) return false; }
  if (C.sites.some(s => hypot(s.x - x, s.y - y) < s.r + r + 30) || (C.wild || []).some(s => hypot(s.x - x, s.y - y) < (s.r || 60) + r + 30)) return false;
  return !hFree(x, y, 5, 0);
}
// the patch in one square of the land's grid of them, or null: at most one a square, and wholly within it, so that what
// lies under a point is found by looking in one square. A patch is a few flat rounds laid over one another
function hMudCell(i, j) {
  const C = HC, M = BALANCE_CONFIG.weather.mud, key = j * 4096 + i; if (HMUD.k !== C.k) { HMUD.k = C.k; HMUD.cells.clear(); }
  let P = HMUD.cells.get(key); if (P !== undefined) return P; P = null;
  if (i >= 0 && j >= 0 && hh(i, j, 411) < M.share) {
    const r = M.r[0] + hh(i, j, 412) * (M.r[1] - M.r[0]), x = round(C.x0 + i * M.cell + r + 4 + hh(i, j, 413) * (M.cell - 2 * r - 8)), y = round(C.y0 + j * M.cell + r * .55 + 4 + hh(i, j, 414) * (M.cell - r * 1.1 - 8));
    if (hMudFits(x, y, r)) {
      const n = 3 + ((hh(i, j, 415) * 3) | 0), B = [[0, 0, r * .7, r * .35]];
      for (let k = 1; k < n; k++) { const a = hh(i, j, 420 + k) * TAU, d = r * (.2 + .25 * hh(i, j, 430 + k)), rr = r * (.4 + .15 * hh(i, j, 440 + k)); B.push([cos(a) * d, sin(a) * d * .5, rr, rr * .5]); }
      P = { x, y, r, B, sd: (hh(i, j, 416) * 1e5) | 0 };
    }
  }
  HMUD.cells.set(key, P); return P;
}
// the patch a point lies in, or null
function hMudAt(x, y) {
  const C = HC, M = BALANCE_CONFIG.weather.mud; if (!C.k) return null; const P = hMudCell(floor((x - C.x0) / M.cell), floor((y - C.y0) / M.cell)); if (!P) return null;
  const dx = x - P.x, dy = y - P.y; for (const b of P.B) { const ex = (dx - b[0]) / b[2], ey = (dy - b[1]) / b[3]; if (ex * ex + ey * ey < 1) return P; }
  return null;
}
// how wet the land is, a tick at a time (in the game whose sky it is; a friend's is told): up while anything wet falls,
// by how heavily; down when nothing does, a little quicker by day and in a wind. And how long it has been dry, in days:
// a little rain soon closes the cracks
function hMudTick() {
  const S = HS, W = HWX, M = BALANCE_CONFIG.weather.mud; if (!S || netGuest()) return;
  const k = W.k, a = W.amt, wet = k === 'rain' || k === 'snow' ? a : k === 'storm' ? a * 1.3 : k === 'sleet' ? a * .6 : k === 'hail' ? a * .25 : 0; let m = S.mud || 0, d = S.dry || 0;
  if (wet > .05) { m = min(1, m + wet / M.wet); d = max(0, d - 20 * wet / HDAY); }
  else { m = max(0, m - (1 + (k === 'gale' ? a : 0) + (hDarkK() < .5 ? .4 : 0)) / M.dry); d = min(9, d + 1 / HDAY); }
  S.mud = m; S.dry = d;
}
// how much slower mud is than the grass about it (1: no slower), for one who is light on their feet or not
function hMudSlow(light) { const M = BALANCE_CONFIG.weather.mud, m = HS ? HS.mud || 0 : 0; return m > M.from ? 1 + ((light ? M.slow[0] : M.slow[1]) - 1) * clamp((m - M.from) / (M.puddle - M.from), 0, 1) : 1; }
// this game's own warden, walking in it: it is heard, and it flies up from their feet
function hMudStep() {
  const u = HU.cmd, S = HS, M = BALANCE_CONFIG.weather.mud; if (!u || !S || !(S.mud > M.from) || !u.moving || u.fly || u.dead || HU.t < HMUD.stepT || !hMudAt(u.x, u.y)) return;
  HMUD.stepT = HU.t + 17; sfx(S.mud > M.puddle ? 'puddle' : 'squelch', 0);
  if (!fxPlain()) for (let i = 0; i < 3; i++) hFx('chip', u.x + frand(-3, 3), u.y - 1, { vx: frand(-.5, .5), vy: frand(-1.3, -.6), fl: u.y + frand(0, 2), col: S.mud > M.puddle ? '#8fa3b8' : '#4a3826', c2: '#3a2c1e', sz: 1, life: 20 });
}
// on the ground, under the worn paths and all that stands (14-view.js draws the ground, then these): each patch that is in
// the view, in the colour its wetness gives it, with what the wet or the drought has put on it
function hMudDraw(c) {
  const S = HS, C = HC, M = BALANCE_CONFIG.weather.mud; if (!S || !C.k || !TOWN.vw || wt('frozen')) return;
  const m = S.mud || 0, dry = S.dry || 0, k = clamp(m / M.puddle, 0, 1), now = performance.now();
  const col = [round(lerp(150, 74, k)), round(lerp(126, 56, k)), round(lerp(94, 40, k))], body = 'rgb(' + col + ')', rim = 'rgba(' + col + ',.4)', dark = 'rgba(' + round(col[0] * .78) + ',' + round(col[1] * .78) + ',' + round(col[2] * .78) + ',.8)', lite = 'rgba(' + min(255, round(col[0] * 1.14)) + ',' + min(255, round(col[1] * 1.14)) + ',' + min(255, round(col[2] * 1.14)) + ',.7)';
  const crack = clamp((dry - M.crack[0]) / (M.crack[1] - M.crack[0]), 0, 1) * clamp(1 - m / .2, 0, 1), pud = clamp((m - M.puddle) / (1 - M.puddle), 0, 1), rain = HWX.rain > .1 && !fxPlain();
  const i0 = floor((TOWN.vl - C.x0) / M.cell), i1 = floor((TOWN.vl + TOWN.vw - C.x0) / M.cell), j0 = floor((TOWN.vt - C.y0) / M.cell), j1 = floor((TOWN.vt + TOWN.vh - C.y0) / M.cell);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const P = hMudCell(i, j); if (!P) continue; const x = P.x, y = P.y, sd = P.sd;
    c.fillStyle = rim; for (const b of P.B) { c.beginPath(); c.ellipse(x + b[0], y + b[1], b[2] + 2, b[3] + 1.5, 0, 0, TAU); c.fill(); }
    c.fillStyle = body; for (const b of P.B) { c.beginPath(); c.ellipse(x + b[0], y + b[1], b[2], b[3], 0, 0, TAU); c.fill(); }
    // (stones and clods in it: a few dark and a few light specks, where they always are)
    for (let q = 0; q < 10; q++) { const a = hh(sd, q, 1) * TAU, d = Math.sqrt(hh(sd, q, 2)) * .62, px = round(x + cos(a) * d * P.r), py = round(y + sin(a) * d * P.r * .5); c.fillStyle = q & 1 ? dark : lite; c.fillRect(px, py, q % 3 === 0 ? 2 : 1, 1); }
    // (wet, it shines a little)
    if (k > .5) { c.fillStyle = 'rgba(196,204,214,' + ((k - .5) * .34).toFixed(3) + ')'; for (let q = 0; q < 5; q++) { const a = hh(sd, q, 3) * TAU, d = Math.sqrt(hh(sd, q, 4)) * .55; c.fillRect(round(x + cos(a) * d * P.r), round(y + sin(a) * d * P.r * .5), 2 + (q & 1), 1); } }
    // (a long rain: puddles stand in it, growing; and the rain rings them)
    if (pud > .02) for (let q = 0; q < 2; q++) {
      const b = P.B[q % P.B.length], rx = b[2] * (.3 + .4 * pud) * (q ? .7 : 1), ry = rx * .46, px = x + b[0] + (hh(sd, q, 5) - .5) * b[2] * .5, py = y + b[1] + (hh(sd, q, 6) - .5) * b[3] * .4;
      c.fillStyle = 'rgba(98,122,150,' + (.5 + .3 * pud).toFixed(3) + ')'; c.beginPath(); c.ellipse(px, py, rx, ry, 0, 0, TAU); c.fill();
      c.fillStyle = 'rgba(196,214,232,' + (.45 * pud).toFixed(3) + ')'; c.fillRect(round(px - rx * .5), round(py - ry * .45), max(2, round(rx * .6)), 1);
      if (rain) { c.strokeStyle = 'rgba(214,226,240,.55)'; c.lineWidth = .6; for (let e = 0; e < 2; e++) { const t = (now / 520 + hh(sd, q, 7 + e)) % 1, n = floor(now / 520 + hh(sd, q, 7 + e)), ex = px + (hh(sd + n, q, 9 + e) - .5) * rx * 1.1, ey = py + (hh(sd + n, q, 11 + e) - .5) * ry * 1.1; c.globalAlpha = 1 - t; c.beginPath(); c.ellipse(ex, ey, 1 + t * 3, .5 + t * 1.4, 0, 0, TAU); c.stroke(); } c.globalAlpha = 1; }
    }
    // (a day or two without rain: it cracks, the cracks running from where they always run)
    if (crack > .02) {
      c.strokeStyle = 'rgba(64,48,34,' + (.7 * crack).toFixed(3) + ')'; c.lineWidth = .7; c.beginPath();
      for (let q = 0; q < 7; q++) {
        let a = hh(sd, q, 13) * TAU, d = Math.sqrt(hh(sd, q, 14)) * .5, px = x + cos(a) * d * P.r, py = y + sin(a) * d * P.r * .5, dir = hh(sd, q, 15) * TAU; c.moveTo(px, py);
        for (let e = 0; e < 3; e++) { const len = (2.5 + 4 * hh(sd, q, 16 + e)) * (.4 + .6 * crack); dir += (hh(sd, q, 20 + e) - .5) * 1.6; px += cos(dir) * len; py += sin(dir) * len * .5; c.lineTo(px, py); }
      }
      c.stroke();
    }
  }
}
Object.assign(SFX, {
  squelch() { noise(.1, .1, 380, 140, 1.4, 'lowpass'); noise(.05, .05, 900, 420, 2, 'bandpass', .04); },   // (a foot pulled out of mud: a low suck, and the wet of it)
  puddle() { noise(.09, .1, 1500, 600, 1.1, 'bandpass'); noise(.14, .05, 2600, 900, .8, 'highpass', .03); }   // (a foot in a puddle: a slap of water, and the drops after it)
});
// the wetness goes with the weather's tick; mud slows whoever walks on it, on open ground; and it lies under the worn paths
{ const f0 = hWeatherTick; hWeatherTick = function () { f0(); hMudTick(); hMudStep(); }; }
{ const f0 = hSlowAt; hSlowAt = function (x, y, light) { const s = f0(x, y, light); return s === 1 && HS && HS.mud > BALANCE_CONFIG.weather.mud.from && hMudAt(x, y) ? hMudSlow(light) : s; }; }
{ const f0 = hWearDraw; hWearDraw = function (c) { hMudDraw(c); f0(c); }; }
