// ============================================================
//  THE HEARTH: the small life of the country.
//    the grass   tall grass grows in fields across the meadows, flowers among it, ferns and fallen leaves under the
//                trees, reeds in the marshes. It sways as hard as the wind blows; walked through, it shakes, bends
//                aside with a rustle and lies flat, and stands up again three to seven minutes later, by degrees, and
//                swaying as it comes. The flowers are of a dozen colours, small and great, a tuft of one or of many
//    the bushes  a berry bush shows what is left on it: fewer berries once picked, none when it is picked bare, until
//                they grow back (15-warden.js HNODE.berry)
//    the sound   the wind (as hard as the weather blows), the rain, birdsong by day and crickets at night
//    the birds   now and then a flock crosses the sky, its shadows running over the ground below: one bird, a few,
//                or a swarm of two dozen, of eight kinds, and it flies on until it is out of sight
//  (The small birds that come down and go up again, the butterflies, the fish: 97-small.js)
//  None of it is saved, and none of it is anything but seen and heard.
// ============================================================
const HNAT = { s: null, key: '', bk: '', t: 0, ch: new Map(), flat: new Map(), bits: [], spr: new Map(), birds: new Map(), rT: 0, au: null, gust: 0, songT: 0, crikT: 0, snapT: 0, flockT: 5400, flock: null };
// (the four kinds of tuft: tall grass with drying tips, grass in flower, fern, reeds)
const HNAT_P = [
  ['#2c5228', '#3a6a31', '#4d8239', '#659944', '#86ad52', '#aabf64'], ['#2c5228', '#3a6a31', '#4d8239', '#659944', '#7aa54c', '#94b85a'],
  ['#1b3a20', '#24502a', '#33682f', '#4a843a', '#5f9a44', '#74ad4f'], ['#34432a', '#4a5732', '#5f6a3c', '#767c47', '#8d8f55', '#a5a164']
];
const HNAT_FL = ['#ffd35a', '#f4efe6', '#e88bd0', '#d9534f', '#9bb8ff', '#ff9a3c', '#b98cf0', '#5f7de8', '#e0407a', '#fff2a8', '#7fd4e8', '#f06a4a'], HNAT_LV = ['#8a6644', '#a8603a', '#c9853f', '#6e4d33'];

// ---------------- the grass ----------------
// (everything is made again when the country or what is built on it changes, and forgotten with the world)
function hNatFresh() {
  const N = HNAT; if (N.s === HS && N.key === HC.key && N.bk === TOWN.bkey) return;
  if (N.s !== HS || N.key !== HC.key) { N.flat.clear(); N.bits.length = 0; N.flock = null; }
  N.s = HS; N.key = HC.key; N.bk = TOWN.bkey; N.ch.clear();
}
// where the meadows grow tall: a slow swell across the country
function hNatField(lx, ly) {
  const fx = lx / 150, fy = ly / 150, i = floor(fx), j = floor(fy), u = fx - i, v = fy - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return lerp(lerp(hh(i, j, 64), hh(i + 1, j, 64), a), lerp(hh(i, j + 1, 64), hh(i + 1, j + 1, 64), a), b);
}
// the tufts in a square of the country, by where their roots are: [y, x, kind, look, id]. Nothing grows in the town, in
// the clearing of a place, on a road, in the snow or where something is built
function hNatChunk(cx, cy) {
  const C = HC, key = cy * 64 + cx; let L = HNAT.ch.get(key); if (L) return L; L = [];
  const x0 = cx * 256, y0 = cy * 256, gw = mobileDevice ? 30 : 24, gh = mobileDevice ? 20 : 16;
  for (let gy = 0, r0 = 0; gy < 256; gy += gh, r0++) for (let gx = 0, c0 = 0; gx < 256; gx += gw, c0++) {
    const lx = x0 + gx + ((hh(x0 + gx, y0 + gy, 61) * gw * .6) | 0), ly = y0 + gy + ((hh(x0 + gx, y0 + gy, 62) * gh * .6) | 0); if (lx >= C.W || ly >= C.H) continue;
    const t = C.k[(ly >> 4) * C.tw + (lx >> 4)], r = hh(lx, ly, 63); let kind = -1;
    if (t === HK.grass) { const f = hNatField(lx, ly); if (f > .56 && r < .88) kind = r < .2 ? 1 : 0; else if (r < .06) kind = 1; }
    else if (t === HK.wood) { if (r < .3) kind = 2; } else if (t === HK.marsh) { if (r < .55) kind = 3; }
    if (kind < 0) continue; const X = lx + C.x0, Y = ly + C.y0;
    if (hOnTown(X, Y) || hMapAt(C.rd, lx, ly) < 150 || hColdPx(lx, ly) > .55 || hAshAt(X, Y) || C.sites.some(s => (s.x - X) * (s.x - X) + (s.y - Y) * (s.y - Y) < (s.r + 12) * (s.r + 12)) || hFree(X, Y, 3, 0)) continue;
    L.push([Y, X, kind, ((r * 1e4) | 0) & (kind === 1 ? 15 : 3), key * 512 + r0 * 16 + c0]);   // (sixteen looks of the grass in flower, four of the rest)
  }
  L.sort((a, b) => a[0] - b[0]); HNAT.ch.set(key, L); return L;
}
function hNatList(list, x0, x1, y0, y1) {
  const C = HC; if (!C.k) return; hNatFresh();
  const i0 = max(0, floor((x0 - C.x0) / 256)), i1 = min((C.W >> 8) - 1, floor((x1 - C.x0) / 256)), j0 = max(0, floor((y0 - C.y0) / 256)), j1 = min((C.H >> 8) - 1, floor((y1 - C.y0) / 256));
  const BH = BALANCE_CONFIG.perf.strip.h, Y0 = C.y0;   // (a tuft is drawn just before the band of ground BH deep that its root is on: after all that stands behind that band, before all that stands on it, so a quiet band of trees is still one picture: 98-strips.js)
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) for (const t of hNatChunk(i, j)) if (t[1] > x0 && t[1] < x1 && t[0] > y0 && t[0] < y1) list.push([Y0 + floor((t[0] - Y0) / BH) * BH - 1e-6, 6, t]);   // (6: a tuft. 4 and 5 are the strips' own)
}
// a tuft, as it stands now (14-view.js asks, among everything else): swaying; shaken and going down; flat; getting up
// (getting up, the last sixth of its time down: a third of its height, two thirds, most of it, and swaying all the while,
// the more the taller it stands)
function hNatDraw(c, t) {
  const N = HNAT, f = N.flat.get(t[4]), w = HWX.wind, sw = sin(N.t * (.03 + w * .05) + t[1] * .05 + t[0] * .013) * (.6 + w * 1.4) + w * 1.1; let fr;
  if (f) {
    const a = N.t - f[0], k = a / f[2], s = f[1] > 0 ? 1 : 0;
    if (a < 10) fr = (a >> 1) & 1 ? 2 - f[1] * 2 : 5 + s; else if (k < .84) fr = 7 + s;
    else { const up = k < .89 ? 0 : k < .945 ? 1 : 2; fr = 18 + up * 5 + clamp(round(sw * [.5, .7, .88][up]), -2, 2); }
  } else fr = 2 + clamp(round(sw), -2, 2);
  const s = hNatSpr(t[2], t[3], fr); c.drawImage(s, t[1] - (s.width >> 1), t[0] - s.height + 1);
}
// a flower at the top of a blade: of one colour to a tuft or (the last six looks) of several; small, as they were, or great
function hNatFlower(px, x, y, v, b) {
  const F = HNAT_FL, mixed = v >= 10, col = F[(mixed ? v * 5 + b * 7 : v) % F.length], size = mixed ? (v + b) % 3 : v % 3, eye = col === '#ffd35a' || col === '#fff2a8' ? '#c9853f' : '#e8c440';
  if (size === 0) { px(x, y - 1, col); px(x, y - 2, col); }
  else if (size === 1) { px(x, y - 1, col); px(x + 1, y - 1, col); px(x, y - 2, col); px(x + 1, y, eye); }
  else { px(x - 1, y - 2, col); px(x + 1, y - 2, col); px(x, y - 1, col); px(x, y - 3, col); px(x, y - 2, eye); }
}
// its picture. fr: 0 to 4 leaning from left to right, 5 and 6 half up (to the left, to the right), 7 and 8 flat; and
// getting up again, 16 to 30: a third, two thirds and most of its height, each leaning the same five ways
function hNatSpr(kind, v, fr) {
  const key = (kind * 16 + v) * 64 + fr, N = HNAT; let s = N.spr.get(key); if (s) return s;
  const R = mulberry32(kind * 977 + v * 131 + 7), P = HNAT_P[kind], W = 40, H = 19, m = mk(W, H), g = m[1], cx = W >> 1, by = H - 1, px = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
  const up = fr >= 16 ? floor((fr - 16) / 5) : -1, lean = up >= 0 ? (fr - 16) % 5 - 2 : fr < 5 ? fr - 2 : 0, dir = fr === 5 || fr === 7 ? -1 : fr === 6 || fr === 8 ? 1 : 0, hm = up >= 0 ? [.45, .64, .82][up] : fr >= 7 ? .3 : fr >= 5 ? .62 : 1, n = [11, 8, 6, 7][kind], spread = kind === 2 ? 11 : 15;
  for (let b = 0; b < n; b++) {
    const bx = cx - (spread >> 1) + round((b + R() * .8) / n * spread), h = kind === 0 ? 7 + R() * 6 : kind === 1 ? 5 + R() * 4 : kind === 2 ? 4 + R() * 3 : 9 + R() * 5, curl = (R() - .5) * 2.2, q = R();
    const L = dir ? dir * h * (fr >= 7 ? .9 : .5) : (lean * (.6 + q * .5) + curl * .5) * (up >= 0 ? hm : 1), top = h * hm; let ex = bx, ey = by;
    for (let i = 0; i <= top; i++) { const t = top ? i / top : 0, x = round(bx + L * t * t + (kind === 2 ? curl * t : 0)), y = round(by - i); px(x, y, P[min(5, floor(t * 5.99))]); ex = x; ey = y; }
    // (and what is at the top of it: a seed head, a flower, a bulrush)
    if (kind === 0 && b % 4 === 0) px(ex, ey - 1, '#c9c27a');
    if (kind === 1 && b % 3 === 1) hNatFlower(px, ex, ey, v, b);
    if (kind === 3 && b % 3 === 0 && (fr < 7 || fr >= 21)) { px(ex, ey - 1, '#4a2f1f'); px(ex, ey - 2, '#5c3b26'); px(ex, ey - 3, '#4a2f1f'); }
  }
  if (kind === 2) for (let k = 0; k < 4; k++) px(cx - 8 + ((R() * 16) | 0), by - ((R() * 2) | 0), HNAT_LV[(R() * 4) | 0]);   // (leaves fallen about it)
  N.spr.set(key, m[0]); return m[0];
}
// someone walking through: what is under their feet bends away from them and goes down (the warden's with a rustle,
// and a few bits of it thrown up)
function hNatTread(u, me) {
  const C = HC, N = HNAT, lx = u.x - C.x0, ly = u.y - C.y0, ci = floor(lx / 256), cj = floor(ly / 256), ex = lx - ci * 256, ey = ly - cj * 256; let hit = 0;
  for (let j = cj - (ey < 16 ? 1 : 0); j <= cj + (ey > 240 ? 1 : 0); j++) for (let i = ci - (ex < 16 ? 1 : 0); i <= ci + (ex > 240 ? 1 : 0); i++) {
    if (i < 0 || j < 0 || i >= C.W >> 8 || j >= C.H >> 8) continue;
    for (const t of hNatChunk(i, j)) {
      const dy = t[0] - u.y; if (dy < -4) continue; if (dy > 6) break; const dx = t[1] - u.x; if (abs(dx) > 10) continue;
      const f = N.flat.get(t[4]); if (f && N.t - f[0] < f[2] * .84) continue;
      N.flat.set(t[4], [N.t, dx >= 0 ? 1 : -1, 10800 + ((hh(t[4], N.t & 1023, 65) * 14400) | 0)]); hit++;
      if (me && N.bits.length < 40) for (let k = 0; k < 2; k++) N.bits.push([t[1] + (Math.random() - .5) * 8, t[0] - 2, (Math.random() - .5) * .6, (Math.random() - .5) * .3, 3 + Math.random() * 4, .5 + Math.random() * .6, t[2], 40]);
    }
  }
  if (hit && me && N.t >= N.rT) { N.rT = N.t + 16; sfx('rustle', 150); }
}
function hNatureTick() {
  const N = HNAT, u = HU.cmd; hNatFresh(); N.t++;
  if (u && !u.dead && !HSWIM.in && u.moving > .2) hNatTread(u, true);
  if (N.t % 3 === 0) for (const q of HU.list) if (q !== u && q.onScreen && !q.dead && !q.fly && q.moving > .3) hNatTread(q, false);
  if (N.t % 120 === 0) for (const [id, f] of N.flat) if (N.t - f[0] > f[2]) N.flat.delete(id);
  for (let i = N.bits.length - 1; i >= 0; i--) { const b = N.bits[i]; b[0] += b[2]; b[1] += b[3]; b[4] += b[5]; b[5] -= .07; if (b[4] < 0) { b[4] = 0; b[5] = 0; b[2] *= .5; b[3] *= .5; } if (--b[7] <= 0) N.bits.splice(i, 1); }
  hSwayTick(); hFlockTick(); hTinyTick();   // (the wind in the leaves: 67-sway.js; and the small life that minds you: 97-small.js)
}

// ---------------- the bushes ----------------
// (whether the town stands where it lies: beside the road between the gates, or under a building anywhere. What it held is
// in the store then: 15-warden.js hNodeLeft, hNodeGrownSweep)
const hNodeTown = n => abs(n.x - hMid()) < hTownHalf() + 24 && n.y > 96 && n.y < 262 || HFREE.under.has(hTileOf(n.x, n.y));
// how a thing to be gathered is drawn: a berry bush as full as it is
function hNodeLook(n) { const lv = HNODE_LV[n.k]; if (n.k !== 'berry') return lv; const left = hNodeLeft(n); return left >= HNODE.berry.of ? lv : left > 0 ? 20 : 21; }
{
  const node2 = HDRAW.node; HDRAW.node = function (K, lv, o) {
    if (lv !== 20 && lv !== 21) { node2(K, lv, o); return; }
    const { px, ri, R } = K, L = HPAL.leaf, P = ['', L[1], L[2], L[3], L[4]]; K.begin(16, 11); hBlob(K, 5, 6, 5, P, 1.5); hBlob(K, 11, 6, 4, P, 1.4); hBlob(K, 8, 4, 4, P, 1.3);
    for (let k = 0; k < 9; k++) { const X = ri(1, 14), Y = ri(2, 8), on = lv === 20 && k % 3 === 0, r = R(); K.atop(() => { if (on) { px(X, Y, '#d9534f'); if (r < .5) px(X, Y - 1, '#ff9a8a'); } else if (lv === 21 && k < 4) px(X, Y, L[1]); }); }   // (picked: three left. Bare: only leaves, and the gaps where the fruit was)
  };
}

// ---------------- the birds ----------------
// a bird seen from above, wings out (f: 0 spread, 1 half, 2 down and in), facing one of sixteen ways; of eight kinds:
// dark (crows, starlings), pale (doves), brown (sparrows, thrushes), slate (pigeons), russet (kites), gold (finches),
// green (woodpeckers) and white (gulls). (pale: which of them: a number, or as it was, true for the pale and false for the dark)
// (small: one lower and nearer to hand, a crow over the roofs: 97-small.js)
const HBIRD_C = [['#1d171e', '#352c34', '#5a4e58', '#120e14'], ['#bdb6ac', '#e4e0d8', '#f6f4ee', '#6e6862'], ['#3a2a1c', '#6b4a2f', '#9a7450', '#241810'], ['#2a3a52', '#4a6488', '#7f9cc0', '#1a2434'],
  ['#5a2a16', '#9a4a24', '#c9783f', '#3a1a0e'], ['#6a5a1a', '#b89a2a', '#e8cf5a', '#3a3210'], ['#1f4a3a', '#2f7a5a', '#5aa884', '#12302a'], ['#aab4bc', '#e8eef2', '#ffffff', '#7a848c']];
function hBirdSpr(d, f, pale, small) {
  const kd = +pale | 0, key = (small ? 1000 : 0) + kd * 100 + d * 4 + f, N = HNAT; let s = N.birds.get(key); if (s) return s;
  const P = HBIRD_C[kd] || HBIRD_C[0], m = mk(23, 23), g = m[1], a = d / 16 * TAU, hx = cos(a), hy = sin(a), sp = (small ? [7, 6, 4] : [9, 7, 4])[f], bl = small ? 2 : 3, sw = (small ? [.38, .6, .95] : [.12, .35, .7])[f], px = (x, y, col) => { g.fillStyle = col; g.fillRect(round(11 + x), round(11 + y), 1, 1); };
  for (let k = 1; k <= sp; k++) {   // (the wings, the inner half of each two feathers deep)
    const b = -k * sw, tip = k >= sp - 1;
    for (const sd of [-1, 1]) { const x = -hy * k * sd + hx * b, y = hx * k * sd + hy * b; px(x, y, tip ? P[3] : P[1]); if (k < sp * .65) px(x - hx, y - hy, P[0]); if (!tip && k < sp - 2) px(x + hx * .6, y + hy * .6, P[2]); }
  }
  for (let k = -bl; k <= bl; k++) { px(hx * k, hy * k, P[0]); if (!small || abs(k) < 2) px(hx * k - hy * .7, hy * k + hx * .7, P[0]); }   // (the body)
  { const q = bl + 1; px(hx * q, hy * q, P[3]); px(-hx * q - hy, -hy * q + hx, P[1]); px(-hx * q + hy, -hy * q - hx, P[1]); }   // (the head; the tail spread)
  N.birds.set(key, m[0]); return m[0];
}
// now and then (every two minutes or so, and only by day under a clear sky or light rain) a flock comes over: most often
// a loose swarm, sometimes a few in a line. It flies on until the last of it is out of sight: followed, it is there still
// (it was gone after so long, in full view of whoever kept up with it)
function hFlockTick() {
  const N = HNAT, u = HU.cmd;
  if (N.flock) {
    const F = N.flock; F.t++; F.x += F.vx; F.y += F.vy;
    if (F.t > 120 && F.t % 12 === 0) { const m = F.r + 160, x = F.x, y = F.y - 95; if (x < TOWN.vl - m || x > TOWN.vl + (TOWN.vw || 480) + m || y < TOWN.vt - m || y > TOWN.vt + (TOWN.vh || 270) + m) N.flock = null; }
    return;
  }
  if (!u || --N.flockT > 0) return; N.flockT = 2400 + ((Math.random() * 3600) | 0);
  if (G.dn < .35 || HWX.k === 'storm' || HWX.k === 'snow' || HWX.k === 'hail' || HWX.k === 'sleet' || ((HWX.k === 'fog' || HWX.k === 'gale') && HWX.amt > .3) || Math.random() > .6) return;
  const vw = TOWN.vw || 480, vh = TOWN.vh || 270, a = Math.random() * TAU, D = hypot(vw, vh) / 2 + 110, sp = 1.9 + Math.random() * .6, cx = TOWN.camX || u.x, cy = TOWN.camY || u.y;
  // (one alone; a few; a flight; a great swarm of two dozen. Of one kind, or now and then of two together)
  const r0 = Math.random(), n = r0 < .1 ? 1 : r0 < .35 ? 2 + ((Math.random() * 3) | 0) : r0 < .65 ? 5 + ((Math.random() * 5) | 0) : r0 < .9 ? 10 + ((Math.random() * 7) | 0) : 17 + ((Math.random() * 8) | 0);
  const swarm = Math.random() < (n > 4 ? .75 : .4), sc = max(1, sqrt(n / 12)), c0 = (Math.random() * HBIRD_C.length) | 0, c1 = Math.random() < .15 ? (Math.random() * HBIRD_C.length) | 0 : c0, b = [], far = swarm ? 36 * sc : n * 5;
  for (let i = 0; i < n; i++) {
    let ox, oy; if (swarm) { const r = sqrt(Math.random()), q = Math.random() * TAU; ox = cos(q) * r * 34 * sc; oy = sin(q) * r * 20 * sc; } else { const k = (i + 1) >> 1; ox = -k * 8; oy = (i & 1 ? 1 : -1) * k * 6; }
    b.push({ ox, oy, ph: Math.random() * TAU, fl: .35 + Math.random() * .2, alt: 80 + Math.random() * 30, w: Math.random() * TAU, c: i % 3 === 2 ? c1 : c0 });
  }
  N.flock = { x: cx - cos(a) * (D + far), y: cy - sin(a) * (D + far) + 90, vx: cos(a) * sp, vy: sin(a) * sp, a, t: 0, b, sw: swarm, r: far };
  if (!muted && AC) { for (let k = 0; k < 4; k++) noise(.2, .02, 1100, 600, .7, 'bandpass', .3 + k * .14); }
}
// the bits of grass thrown up, and the flock with its shadows (in the world's pixels: 65-weather.js asks, before the weather)
function hNatSkyDraw(c) {
  const N = HNAT;
  for (const b of N.bits) { c.globalAlpha = min(1, b[7] / 12); c.fillStyle = b[6] === 2 ? HNAT_LV[(b[0] | 0) & 3] : HNAT_P[b[6]][3 + ((b[1] | 0) & 1)]; c.fillRect(round(b[0]), round(b[1] - b[4]), 1, 1); }
  c.globalAlpha = 1; hTinySky(c); const F = N.flock; if (!F) return;   // (the small birds on the wing: 97-small.js)
  const ca = cos(F.a), sa = sin(F.a), d = ((round(F.a / TAU * 16) % 16) + 16) % 16, P = [];
  for (const b of F.b) { const wob = F.sw ? 3 : 1, x = F.x + b.ox * ca - b.oy * sa + sin(F.t * .03 + b.w) * wob, y = F.y + b.ox * sa + b.oy * ca + cos(F.t * .026 + b.w) * wob; P.push([x, y, b]); }
  c.fillStyle = 'rgba(10,8,16,.22)'; for (const p of P) { c.fillRect(round(p[0] + 14), round(p[1]), 7, 2); c.fillRect(round(p[0] + 16), round(p[1]) - 1, 3, 4); }
  for (const p of P) { const b = p[2], glide = sin(F.t * .021 + b.ph) > .35, f = glide ? 1 : sin(F.t * b.fl + b.ph), s = hBirdSpr(d, glide ? 0 : f > .45 ? 0 : f < -.45 ? 2 : 1, b.c); c.drawImage(s, round(p[0]) - 11, round(p[1] - b.alt) - 11); }   // (now and then they glide, wings out)
}

// ---------------- the sound of it ----------------
// the wind and the rain, always going and only as loud as the weather (among trees, the wind in their leaves: 67-sway.js);
// birdsong by day, in every land, and crickets at
// night; by the hearth its fire is heard, burning. Quiet in the menus, on the title only a breeze and a bird now and then;
// and not a sound of it from a page that is put behind another (14-main/1-main.js asks once more as it goes)
function hNatSound() {
  if (!AC || !master || !noiseBuf) return; const N = HNAT, play = G.state === 'play' && hearthOver() && !!HS, title = G.state === 'title', on = (play || title) && !muted && !document.hidden;
  if (!N.au) {
    if (!on) return;
    try {
      const mkLoop = (type, f, q, buf) => { const s = AC.createBufferSource(), fl = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = buf || noiseBuf; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(master); s.start(); return { s, f: fl, g, l: -1 }; };
      // (9.1: rain is heard drop by drop. drip: a light rain's patter; pour: a heavy rain's, many drops at once; rain: the
      // rush under a downpour, and only then. It was a hiss alone, the same from the first drop to the last)
      N.au = { wind: mkLoop('bandpass', 360, .5), rain: mkLoop('bandpass', 2300, .4), drip: mkLoop('lowpass', 9000, .3, hRainBuf(2.9, 15, 11)), pour: mkLoop('lowpass', 8000, .3, hRainBuf(3.7, 90, 23)), fire: mkLoop('lowpass', 230, .5), hail: mkLoop('highpass', 1400, .4, hRainBuf(3.1, 70, 37, 1)), leaf: mkLoop('highpass', 2600, .5) };   // (hail: stones, each a hard tick or a knock)
    } catch (e) { N.au = null; return; }
  }
  const A = N.au, now = AC.currentTime, u = HU.cmd, cold = play && u ? hColdAt(u.x, u.y) > .5 : false, rain = play ? HWX.rain : 0, storm = play && HWX.k === 'storm' ? HWX.amt : 0, hail = play ? HWX.hail : 0;
  N.gust += (Math.random() - .5) * .04; N.gust = clamp(N.gust * .995, -1, 1);
  const hd = play && u && HS.fire ? hypot(u.x - hMid(), u.y - HPLAN.fire) : 1e9, fire = on ? Math.pow(clamp(1 - (hd - 30) / 250, 0, 1), 2) * (HS && HS.low ? .5 : 1) : 0;   // (fire: how loud the hearth is, from where you stand)
  // (9.1: a light rain is its patter; as it comes on harder the pour joins it, and under a downpour or a storm the rush)
  const wind = on ? (play ? .014 + HWX.wind * .1 + (cold ? .012 : 0) : .012) * (1 + N.gust * .35) : 0, rv = on ? clamp((rain - .6) / .4, 0, 1) * .014 + storm * .03 : 0, dv = on ? clamp(rain / .25, 0, 1) * (.1 + rain * .05) : 0, pv = on ? clamp((rain - .3) / .6, 0, 1) * (.1 + storm * .05) : 0;
  const set = (L, v) => { if (L && abs(v - L.l) > .0015) { L.l = v; try { L.g.gain.setTargetAtTime(v, now, .6); } catch (e) { } } };
  set(A.wind, wind); set(A.rain, rv); set(A.drip, dv); set(A.pour, pv); set(A.fire, fire * .05); set(A.hail, on ? clamp(hail / .3, 0, 1) * (.05 + hail * .08) : 0); set(A.leaf, on && play ? HSWAY.wood * (.003 + hWindAmt() * .014 + HWX.wind * .04) * (1 + N.gust * .6) : 0);   // (hail: a clatter, louder the heavier it falls)
  try { A.wind.f.frequency.setTargetAtTime(300 + N.gust * 120 + (play ? HWX.wind * 260 : 0), now, .8); } catch (e) { }
  if (!on) return; const t = performance.now(), day = play ? G.dn : .8, quiet = rain > .25 || storm > .1 || hail > .3 || (play && (HWX.k === 'fog' || HWX.k === 'gale') && HWX.amt > .5);
  // birdsong: a few kinds of call, now one, now another; as many far out as at home, a few more in the woods and the vale
  if (day > .4 && !quiet && !cold && t > N.songT) {
    const b = play && u ? hRegAt(u.x, u.y).bio : 'wood', often = b === 'wood' || b === 'vale' ? 1.3 : 1;
    N.songT = t + (2600 + Math.random() * 7000) / often; hBirdCall(Math.random(), 2400 + Math.random() * 1500, .012 + Math.random() * .01);
  }
  // crickets after dark, in the warm
  if (play && day < .25 && !quiet && !cold && t > N.crikT) { N.crikT = t + 700 + Math.random() * 1600; hCricket(4300 + Math.random() * 500, 3 + ((Math.random() * 2) | 0)); }
  if (fire > .03 && t > N.snapT) { N.snapT = t + 90 + Math.random() * Math.random() * 1500; hFireSnap(fire); }
}
// (9.1) rain, drop by drop: a few seconds of drops landing, made once and played round and round (two of them, of
// different lengths, never come round together). Each drop is a tap: a moment of noise dying away at once, with the ring
// of what it lands on in it (a leaf, a roof, a stone: higher or lower, drop by drop), and now and then the lower plop of
// one into a puddle. perSec: how many land in a second. A drop that lands near the end of it dies away at its start, so
// that the round has no seam. (hard: hail, not rain: each stone a short hard tick, and a good many the knock of one on wood)
function hRainBuf(secs, perSec, seed, hard) {
  const sr = AC.sampleRate, n = (secs * sr) | 0, buf = AC.createBuffer(1, n, sr), d = buf.getChannelData(0), R = mulberry32(seed), count = round(secs * perSec); let top = 0;
  for (let k = 0; k < count; k++) {
    const at = (R() * n) | 0, low = R() < (hard ? .3 : .12), f = hard ? (low ? 500 + R() * 700 : 2400 * Math.pow(2.6, R())) : low ? 420 + R() * 500 : 1300 * Math.pow(5, R()), tau = (hard ? (low ? .005 + R() * .007 : .0012 + R() * .0028) : low ? .012 + R() * .014 : .003 + R() * .007) * sr, a = (.2 + R() * R() * .8) * (low ? .8 : 1), w = TAU * f / sr, ph = R() * TAU, len = min(n, (tau * 5) | 0);
    for (let i = 0; i < len; i++) d[(at + i) % n] += a * Math.exp(-i / tau) * (hard ? .15 * sin(w * i + ph) + .85 * (R() * 2 - 1) : .4 * sin(w * i + ph) + .6 * (R() * 2 - 1));
  }
  for (let i = 0; i < n; i++) top = max(top, abs(d[i])); if (top > 0) for (let i = 0; i < n; i++) d[i] /= top;
  return buf;
}
// wood burning near by: a snap or two, and now and then a knot that bursts or a log settling into the embers (v: how loud)
function hFireSnap(v) {
  for (let i = 0, n = 1 + ((Math.random() * 3) | 0); i < n; i++) noise(.01 + Math.random() * .022, v * (.03 + Math.random() * .05), 2300 + Math.random() * 2600, 1300, 2.2, 'bandpass', i * (.03 + Math.random() * .08));
  if (Math.random() < .14) noise(.11, v * .09, 430, 170, 1, 'lowpass', .05);
}
// a bird's note is sung, never struck or beeped: it swells in and fades away, its pitch going from f0 to f1, with a quick
// warble on it if asked (wr times a second, wd of its pitch either way)
function hChirp(f0, f1, dur, vol, delay = 0, wr = 0, wd = 0) {
  const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  if (wd > 0) { const w = AC.createOscillator(), wg = AC.createGain(); w.frequency.value = wr; wg.gain.value = f0 * wd; w.connect(wg); wg.connect(o.frequency); w.start(t); w.stop(t + dur + .02); }
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * .3); g.gain.linearRampToValueAtTime(0, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .02);
}
// a bird's call, k choosing which: a run of chirps, two whistles falling, or a trill; about base Hz, this loud
function hBirdCall(k, base, v) {
  if (k < .4) { const n = 3 + ((Math.random() * 4) | 0); for (let i = 0; i < n; i++) { const f = base * (1 + (Math.random() - .5) * .25); hChirp(f, f * (1.08 + Math.random() * .1), .07, v, i * .1, 45, .03); } }
  else if (k < .7) { hChirp(base * 1.2, base, .16, v * 1.1, 0, 7, .012); hChirp(base * .95, base * .8, .2, v, .24, 7, .012); }
  else { for (let i = 0; i < 8; i++) hChirp(base * 1.5, base * 1.42, .026, v * .6, i * .036); }
}
// a cricket: n quick pulses, each swelling and fading (it rubs its wings; nothing is struck)
function hCricket(f, n) { for (let i = 0; i < n; i++) hChirp(f, f * .99, .025, .006, i * .04); }
