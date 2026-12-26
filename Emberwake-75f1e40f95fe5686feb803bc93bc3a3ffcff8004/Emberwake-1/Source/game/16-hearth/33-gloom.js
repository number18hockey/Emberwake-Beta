// ============================================================
//  THE HEARTH: light and dark over the country.
//  Home is light. The further out you go the darker it grows, by day as well as by night, as water does the deeper you are
//  in it: a little more under thick trees, more in the fens, most of all out in the ash. The fire holds it off, and so do a
//  lit waystone, a place of yours, and a stronghold taken (over the whole of its region). With the hearth cold, or burning
//  low, it lies over the home vale too: lighting the fire drives it back.
//  It is how the land looks and sounds, and what lives there. Small birds and butterflies keep to the light. Mist, crows
//  and eyes that only watch are of the dark, and the wild's own walk there more often, in smaller bands (17-sites.js,
//  30-bestiary.js). It makes nothing stronger; and your own light reaches further where it is dark.
//    hGloom(x, y)   how dark a point of the country is, 0 to 1
//    HGLOOM         a number to each 64-pixel square, the fog's own squares (32-fog.js). base: the land's own; to: what it is
//                   to be now, with all that holds it off; v: what it is, on its way there; pale: where it lies on snow; cv:
//                   the picture of it. eye: how dark it is where the warden is, eased, as eyes grow used to it
//    hGloomTick     a tick of it (28-witch.js asks)          hGloomLay   the dark over the view, under its lights (3-overhead.js)
//    hGloomMap      the dark over a map (97-map.js, 18-wartable.js, 8-panels.js)      hHearthGlow   the fire's own warm light (14-view.js)
//    hLightWarm     the warm light of the lamps, the lanterns and your own (14-view.js)
//    hGloomOften    how much more often something turns up for its being dark      hGloomFew   and how many fewer come at a time
//    hWatchTick     the eyes that only watch, and hWatchDraw their picture (14-view.js, over the night)
//  None of it is saved: it is made of the land, and of what the town has lit and taken. The numbers: BALANCE_CONFIG.gloom
// ============================================================
const HGLOOM = { cell: 64, key: null, cw: 0, ch: 0, base: null, col: null, pale: null, to: null, v: null, cv: null, g: null, sig: '', eye: 0, going: 0, edge: null, tint: null };

// ---------------- how dark it is ----------------
// each square made the mean of itself and those round it, so that no edge shows (n numbers to a square)
function hGloomSoft(a, w, h, n) {
  const b = new Float32Array(a.length);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) for (let q = 0; q < n; q++) { let s = 0; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) s += a[(clamp(j + y, 0, h - 1) * w + clamp(i + x, 0, w - 1)) * n + q]; b[(j * w + i) * n + q] = s / 9; }
  return b;
}
// the land's own: by how many regions out it lies, by what the land is, by how thick the trees stand, and a little from
// place to place, so that there are darker hollows in it and lighter stretches. And the hue of it, by the land
function hGloomMake() {
  const D = HGLOOM, C = HC, B = BALANCE_CONFIG.gloom, s = D.cell, w = D.cw = ceil(C.W / s), h = D.ch = ceil(C.H / s), mid = hMid(), L = B.ring, a = new Float32Array(w * h), col = new Float32Array(w * h * 3), pale = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = C.x0 + (i + .5) * s, y = C.y0 + (j + .5) * s, o = j * w + i, R = hRegAt(x, y), r = min(L.length - 1.001, hypot((x - mid) / HREG.w, (y - 184) / HREG.h)), q = floor(r); let t = 0;
    for (let v = 0; v < 4; v++) for (let u = 0; u < 4; u++) if (C.k[min(C.th - 1, j * 4 + v) * C.tw + min(C.tw - 1, i * 4 + u)] === HK.wood) t++;
    a[o] = lerp(L[q], L[q + 1], r - q) + (B.land[R.bio] + B.trees * t / 16 + (fbm(x * .0012 + SEED % 97, y * .0012, 2) - .5) * 2 * B.patch) * min(1, r / 1.5);
    for (let k = 0; k < 3; k++) col[o * 3 + k] = B.hue[R.bio][k]; pale[o] = hColdAt(x, y);   // (66-lands.js)
  }
  D.base = hGloomSoft(hGloomSoft(a, w, h, 1), w, h, 1); D.col = hGloomSoft(hGloomSoft(col, w, h, 3), w, h, 3); D.pale = hGloomSoft(pale, w, h, 1);
  const m = mk(w, h); D.cv = m[0]; D.g = m[1]; D.key = C.key; D.v = null; D.sig = ''; D.eye = 0;
}
// what holds it off now, as a word: when it changes, the dark is looked at again
function hGloomSig() {
  const S = HS, lit = S.way && S.way.lit ? Object.keys(S.way.lit).filter(k => S.way.lit[k]) : [], own = Object.keys(S.land).filter(k => S.land[k] && S.land[k].own);
  return [S.fire ? S.low ? 'low' : 'lit' : 'cold', round(hTownHalf() / 40), lit, own, [...hConqRegs()]].join('|');
}
function hGloomAim() {
  const D = HGLOOM, C = HC, S = HS, B = BALANCE_CONFIG.gloom, s = D.cell, w = D.cw, h = D.ch, mid = hMid(), half = hTownHalf(), to = D.to = Float32Array.from(D.base);
  // (a region taken, softened at its edges)
  const Q = hConqRegs(); if (Q.size) { let f = new Float32Array(w * h).fill(1); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (Q.has(hRegAt(C.x0 + (i + .5) * s, C.y0 + (j + .5) * s).id)) f[j * w + i] = B.taken; f = hGloomSoft(hGloomSoft(f, w, h, 1), w, h, 1); for (let o = 0; o < to.length; o++) to[o] *= f[o]; }
  const lift = (x, y, [left, r0, r1]) => { for (let j = max(0, floor((y - r1 - C.y0) / s)); j <= min(h - 1, floor((y + r1 - C.y0) / s)); j++) for (let i = max(0, floor((x - r1 - C.x0) / s)); i <= min(w - 1, floor((x + r1 - C.x0) / s)); i++) to[j * w + i] *= lerp(left, 1, hSm(r0, r1, hypot(C.x0 + (i + .5) * s - x, C.y0 + (j + .5) * s - y))); };
  if (C.way && S.way) for (const p of C.way.stones) if (S.way.lit[p.reg]) lift(p.x, p.y, B.stone);
  for (const p of C.sites) if (S.land[p.id] && S.land[p.id].own) lift(p.x, p.y, B.own);
  // (home: none of it by the fire and along the street; with the fire low or out, some of it even there. d: how far off the street)
  const cold = S.fire ? S.low ? B.low : 0 : B.cold;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const o = j * w + i, d = hypot(max(0, abs(C.x0 + (i + .5) * s - mid) - half), C.y0 + (j + .5) * s - 184); if (d > 1800) continue;
    if (S.fire) to[o] *= hSm(80, B.clear, d); if (cold) to[o] = max(to[o], cold * (S.fire ? hSm(60, 300, d) : 1) * (1 - hSm(700, 1800, d)));
  }
  for (let o = 0; o < to.length; o++) to[o] = clamp(to[o], 0, 1);
}
// the picture of it, a pixel to a square: how dark, and the hue of the land it lies on. (The fog's is made again with it.)
// Snow is pale, and takes `snow` times as much of it to be as dark as the rest: so the picture is that much too thin, and
// is laid that much thicker (hGloomLay, hGloomMap)
function hGloomPaint() {
  const D = HGLOOM, img = D.g.createImageData(D.cw, D.ch), a = img.data, S = BALANCE_CONFIG.gloom.snow;
  for (let o = 0; o < D.v.length; o++) { for (let k = 0; k < 3; k++) a[o * 4 + k] = D.col[o * 3 + k]; a[o * 4 + 3] = round(D.v[o] * lerp(1, S, D.pale[o]) / S * 255); }
  D.g.putImageData(img, 0, 0); HFOG.dirty = true;
}
function hGloomTick() {
  const D = HGLOOM, u = HU.cmd; if (!HC.k || !HS || !HS.land || !u) return; const fresh = D.key !== HC.key; if (fresh) hGloomMake();
  if (fresh || HU.t % 30 === 0) {
    const sig = hGloomSig(); if (sig !== D.sig) { D.sig = sig; hGloomAim(); D.going = 1; }
    if (!D.v) { D.v = Float32Array.from(D.to); D.going = 0; hGloomPaint(); }   // (a country come to: it is as it is)
    else if (D.going) { let far = 0; for (let o = 0; o < D.v.length; o++) { const e = D.to[o] - D.v[o]; D.v[o] += e * BALANCE_CONFIG.gloom.ease; far = max(far, abs(e)); } if (far < .01) { D.v.set(D.to); D.going = 0; } hGloomPaint(); }   // (something lit, or lost: the dark goes back, or comes in, over some seconds)
  }
  const e = hGloom(u.x, u.y); D.eye = fresh || TOWN.snap ? e : D.eye + (e - D.eye) * .05; hWatchTick();
}
function hGloom(x, y) {
  const D = HGLOOM, C = HC, v = D.v; if (!v || D.key !== C.key) return 0; const fx = clamp((x - C.x0) / D.cell - .5, 0, D.cw - 1.001), fy = clamp((y - C.y0) / D.cell - .5, 0, D.ch - 1.001), i = floor(fx), j = floor(fy), o = j * D.cw + i;
  return lerp(lerp(v[o], v[o + 1], fx - i), lerp(v[o + D.cw], v[o + D.cw + 1], fx - i), fy - j);
}

// ---------------- what walks in it ----------------
// Where it is dark something turns up more often (`often` times as often, in the darkest), and as many times fewer come at
// a time: in an hour no more of it comes than in the light, and nothing stronger; only there is more often something out
// there. g: how dark it is there
const hGloomOften = g => lerp(1, BALANCE_CONFIG.gloom.often, hSm(.1, .85, g));
// how many come, out of what would have been a band of n: n / k of them on the whole, a whole number by chance (0: nothing, this time)
function hGloomFew(n, k) { const q = n / k, w = floor(q + 1e-9); return w + (Math.random() < q - w ? 1 : 0); }

// ---------------- what only watches ----------------
// Pale eyes, low among the trees and the rocks where it is dark. They come open, blink, follow you a little, and go out when
// anyone comes near. That is all they do, and there is nothing behind them. (A beast's own shine yellow, in its head:
// 71-danger.js hBeastEyes.) None with EFFECTS: PLAIN or FPS MODE; none of it told: a friend's game has its own
const HWATCH = { e: [] };
function hWatchNear(x, y, r) { for (const q of HU.list) if (q.team === 0 && !q.dead && !q.gone && abs(q.x - x) < r && abs(q.y - y) < r && hypot(q.x - x, q.y - y) < r) return true; return false; }
function hWatchAt(x, y) { const B = BALANCE_CONFIG.gloom.watch, k = hInCountry(x, y, 30) ? hKindAt(x, y) : -1; return (k === HK.wood || k === HK.rock) && hGloom(x, y) > lerp(B.dark[1], B.dark[0], clamp(G.dn, 0, 1)) && hFogSeen(x, y) && !hWatchNear(x, y, B.near * 1.35); }
function hWatchTick() {
  const W = HWATCH, B = BALANCE_CONFIG.gloom.watch; if (fxPlain() || !TOWN.vw) { W.e.length = 0; return; }
  if (HU.t % B.every === 0 && W.e.length < B.most) for (let i = 0; i < 4; i++) {
    const x = round(TOWN.vl + 16 + Math.random() * (TOWN.vw - 32)), y = round(TOWN.vt + 24 + Math.random() * (TOWN.vh - 36)); if (!hWatchAt(x, y)) continue;
    W.e.push({ x, y, t: 0, life: frand(B.life[0], B.life[1]), out: 0, ph: floor(frand(200)), w: 3 + floor(frand(2)) }); break;
  }
  W.e = W.e.filter(e => {
    e.t++; if (!e.out && (e.t > e.life || (e.t % 6 === 0 && hWatchNear(e.x, e.y, B.near)))) e.out = 9; if (e.out && --e.out <= 0) return false;
    return e.x > TOWN.vl - 60 && e.x < TOWN.vl + TOWN.vw + 60 && e.y > TOWN.vt - 60 && e.y < TOWN.vt + TOWN.vh + 60;
  });
}
function hWatchDraw(c) {
  const u = HU.cmd, dim = lerp(1, .7, clamp(G.dn, 0, 1));
  for (const e of HWATCH.e) {
    const s = (e.t + e.ph) % 210; if (s < 5 || (s > 11 && s < 15 && e.ph & 1)) continue;   // (a blink, and now and then two)
    const a = min(1, e.t / 50, e.out ? e.out / 9 : 1) * dim, x = e.x + (u && abs(u.x - e.x) > 30 ? sign(u.x - e.x) : 0);
    hGlowDot(c, x + e.w / 2 + .5, e.y + .5, 7, '176,206,190', .22 * a); c.globalAlpha = a * .92; c.fillStyle = '#dde8d2'; c.fillRect(x, e.y, 1, 1); c.fillRect(x + e.w, e.y, 1, 1);
  }
  c.globalAlpha = 1;
}

// ---------------- on the screen ----------------
// how much of it is laid over the view now, by the hour (0: there is none of it in sight, and nothing to lay)
function hGloomK(left, top, vw, vh) {
  const D = HGLOOM, B = BALANCE_CONFIG.gloom; if (!D.v || D.key !== HC.key) return 0; let m = D.eye;
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) m = max(m, hGloom(left + vw * i / 2, top + vh * j / 2)); return m < .03 ? 0 : lerp(B.night, B.day, clamp(G.dn, 0, 1));
}
// the nights at home are a little lighter than those out in the country
const hGloomNight = () => lerp(BALANCE_CONFIG.gloom.home, 1, hSm(0, .25, HGLOOM.eye));
// the dark over the view, on the night's own canvas before its lights are cut out of it: the land's, and closing in from
// the edges of the screen where the warden stands in deep of it
function hGloomLay(g, left, top, vw, vh, k) {
  const D = HGLOOM, C = HC, s = D.cell, i0 = max(0, floor((left - C.x0) / s) - 1), i1 = min(D.cw - 1, floor((left + vw - C.x0) / s) + 1), j0 = max(0, floor((top - C.y0) / s) - 1), j1 = min(D.ch - 1, floor((top + vh - C.y0) / s) + 1);
  g.imageSmoothingEnabled = true; g.globalAlpha = min(1, k * BALANCE_CONFIG.gloom.snow); g.drawImage(D.cv, i0, j0, i1 - i0 + 1, j1 - j0 + 1, C.x0 + i0 * s - left, C.y0 + j0 * s - top, (i1 - i0 + 1) * s, (j1 - j0 + 1) * s);
  const e = clamp((D.eye - .2) * BALANCE_CONFIG.gloom.edge, 0, .5); if (e > .01) { g.globalAlpha = e; g.drawImage(hGloomEdge(), 0, 0, vw + 1, vh + 1); }
  g.globalAlpha = 1;
}
function hGloomEdge() {
  if (HGLOOM.edge) return HGLOOM.edge; const [cv, g] = mk(64, 36); g.save(); g.scale(1, 36 / 64); const q = g.createRadialGradient(32, 32, 13, 32, 32, 40);
  q.addColorStop(0, 'rgba(8,11,24,0)'); q.addColorStop(.55, 'rgba(8,11,24,.45)'); q.addColorStop(1, 'rgba(8,11,24,1)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); g.restore(); return HGLOOM.edge = cv;
}
// over a map of the country whose tiles are drawn k pixels wide from (ox, oy): the dark parts of the land are dark on it too
// (less so on the small one in the corner, that it may be read at a glance)
function hGloomMap(c, ox, oy, k, small) {
  const D = HGLOOM; if (!D.v || D.key !== HC.key) return; const sm = c.imageSmoothingEnabled, q = D.cell / 16 * k;
  c.imageSmoothingEnabled = true; c.globalAlpha = min(1, BALANCE_CONFIG.gloom.map[small ? 1 : 0] * BALANCE_CONFIG.gloom.snow); c.drawImage(D.cv, ox, oy, round(D.cw * q), round(D.ch * q)); c.globalAlpha = 1; c.imageSmoothingEnabled = sm;
}
// The fire's own light on all that is about it, breathing as the flames do: by day a warm glow close in, after dark the
// whole of what the fire lights turned amber. (nk: how dark the night is)
const hHearthBreath = () => calmOn() ? 1 : 1 + .03 * sin(TOWN.t * .13) + .022 * sin(TOWN.t * .31 + 1.7);
function hHearthGlow(c, nk) {
  if (!HS.fire || fxPlain()) return; const B = BALANCE_CONFIG.gloom.fire, n = clamp(nk * 1.6, 0, 1), f = hFlameK(), b = hHearthBreath(), x = hMid(), y = HPLAN.fire - 6, r = hFireGlow() * b;
  if (n > .02) { c.save(); c.globalCompositeOperation = 'multiply'; c.imageSmoothingEnabled = true; c.globalAlpha = n; const R = r * 1.05; c.drawImage(hHearthTint(), x - R, y - R * .92, R * 2, R * 1.84); c.restore(); }
  hGlowDot(c, x, y, r * 1.15, '255,146,60', B.far * n * f * b); hGlowDot(c, x, y, r * .5, '255,186,104', lerp(B.day, B.near, n) * f * b);
}
// (amber in the middle, white at its rim: what it is laid on is turned to the colour of firelight, and never past its edge)
function hHearthTint() {
  if (HGLOOM.tint) return HGLOOM.tint; const [cv, g] = mk(64, 64), q = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  q.addColorStop(0, 'rgb(255,194,134)'); q.addColorStop(.55, 'rgb(255,204,150)'); q.addColorStop(.85, 'rgb(255,234,212)'); q.addColorStop(1, 'rgb(255,255,255)'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 64); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return HGLOOM.tint = cv;
}
// Every other fire of yours does the same to what it lights after dark: a lamp, a window, a lantern, and the light you carry,
// so that grass under a lamp is gold, and snow about you is not a white plate but the colour of a flame; and by day as well,
// where the land is dark, some of it. (The fifth number of a light, 14-view.js: how much; none of it for the strange lights
// of the wild)
function hLightWarm(c, lights, nk) {
  if (fxPlain()) return; const night = clamp(nk * 1.6, 0, 1), day = BALANCE_CONFIG.gloom.fire.dusky, s = hHearthTint(); c.save(); c.globalCompositeOperation = 'multiply'; c.imageSmoothingEnabled = true;
  for (const [x, y, r, , w] of lights) if (w > 0 && x + r > TOWN.vl && x - r < TOWN.vl + TOWN.vw && y + r > TOWN.vt && y - r < TOWN.vt + TOWN.vh) { const n = max(night, hGloom(x, y) * day); if (n < .05) continue; c.globalAlpha = w * n; c.drawImage(s, x - r, y - r, r * 2, r * 2); }
  c.restore();
}
