// ============================================================
//  THE HEARTH: the wood behind the home page, seen from straight above.
//  Behind the title (and every menu off it) lies a living wood as a bird sees it: broad crowns in several greens, firs
//  and pines like dark stars, pale birches, now and then a tree in its autumn colours or a dead one, young trees in the
//  clearings. The light comes from the upper left, so every crown throws a soft shade on the lower ones beside it. Long
//  gusts of wind run over the wood: where one passes, the crowns lean one after another and show the pale side of their
//  leaves. The shade of clouds goes over it, a few loose leaves, now and then some birds, and the light moves slowly on
//  from morning to evening. It is another wood each time the game is opened.
//    the pictures  one kept canvas (HTF.cv) with thirty trees and four squares of ground on it, painted from this
//                  start's own seed a few milliseconds a frame, so nothing stalls; then the wood comes up
//    a crown       is three pictures laid on each other: all of it with its shade, its upper half, which leans further
//                  (so a crown bends, and does not slide), and its pale leaves, seen only while a gust is on it
//    smooth        one of the wood's own pixels is Z pixels of the screen wide, but everything moves by single pixels of
//                  the screen, and always stands on whole ones: so nothing jumps, and nothing shimmers either
//    cheap         every crown is copied out of the one canvas; nothing is painted in a frame once the wood is up. With
//                  EFFECTS: PLAIN or FPS MODE, or on a machine that cannot keep up, a crown is one picture, not three
//  hTitleForest is drawn instead of the old world whenever no world is being played (14-main/1-main.js render).
//  Its numbers: BALANCE_CONFIG.title.
// ============================================================
const HTF = { cv: null, g: null, cloud: null, sd: 0, S: [], by: [], fy: 0, todo: [], up: -1, t: 0, ft: 1 / 60, wc: 1, ws: 0, gx: 1, gy: 1, at: 0, fr: 0, per: 0, d0: 0, L: [], key: '', slow: 0, low: false, was: 0, sure: false, k: -1, n: 0 };
const HTF_SQ = 60, HTF_MID = 26, HTF_ROW = 4, HTF_TILE = 128;   // (the square a picture of a crown takes on the canvas, where the crown's middle is in it, how many trees to a row, and the side of a square of ground)
const HTF_C = {
  fresh: ['#16301c', '#204423', '#2d5b2a', '#3d7433', '#54903f', '#74b04e', '#9bcc68'], deep: ['#10261c', '#173625', '#20492d', '#2c5f36', '#3e7842', '#579352', '#7bb068'], lime: ['#26351a', '#374a1f', '#4c6427', '#668131', '#859e40', '#a8ba56', '#ccd67a'],
  fir: ['#0c1f1c', '#122d27', '#193d32', '#23513f', '#32674d', '#48805d', '#699b73'], pine: ['#11262a', '#183639', '#224a4a', '#2f605b', '#427a6d', '#5d9582', '#82b29c'], birch: ['#3b5426', '#4f6d2e', '#698b39', '#87a749', '#a7c15f', '#c6d87e', '#e3eba9'],
  gold: ['#4d2c12', '#724214', '#9a5c1a', '#c27c24', '#df9c36', '#f1bd58', '#fbdb8e'], rust: ['#42190f', '#632615', '#8a371b', '#af4f23', '#cc6c31', '#e18d4b', '#f1b477'], dead: ['#3a3335', '#554e50', '#746c6b', '#968c87', '#b7ada3'],
  floor: ['#18241a', '#1f2f1f', '#283b25', '#33492c', '#405a33', '#50703c'], earth: ['#2a2018', '#3b2e22', '#4f3e2d', '#66523b']
};
// the trees: their colours, how they are built, how far each one's crown reaches from its middle, how supple they are
const HTF_LOOK = [
  ['fresh', 'leaf', [22, 19, 16, 13], 2.4], ['deep', 'leaf', [23, 20, 17, 14], 2.3], ['lime', 'leaf', [19, 16, 12], 2.6],   // (0 to 2: the broad crowns)
  ['fir', 'star', [17, 15, 13, 11], 1.6], ['pine', 'star', [16, 14, 12], 1.7],   // (3 and 4)
  ['birch', 'airy', [12, 11, 9], 2.8], ['gold', 'leaf', [18, 14], 2.4], ['rust', 'leaf', [15, 12], 2.4], ['dead', 'bare', [15, 12], .5], ['fresh', 'leaf', [8, 7, 6], 1.6]   // (5 birch, 6 and 7 in autumn, 8 dead, 9 young)
];
// the light through the day: when, and its colour. Never dark
const HTF_DAY = [[0, 255, 240, 218], [.2, 255, 255, 255], [.55, 255, 251, 238], [.76, 255, 222, 178], [.88, 238, 204, 196], [1, 255, 240, 218]];

// smooth noise, 0 to 1. (per: after how many squares it comes round again. What lies on a round's edge goes by salt, what
// lies within it by own: so the four squares of ground each join all the others)
function hTfV(x, y, salt, own = salt, per = 1e6) {
  const i = floor(x), j = floor(y), u = smooth(x - i), v = smooth(y - j), h = (a, b) => { a %= per; b %= per; return hh(a, b, a && b ? own : salt); };
  return lerp(lerp(h(i, j), h(i + 1, j), u), lerp(h(i, j + 1), h(i + 1, j + 1), u), v);
}

// ---------------- the pictures ----------------
function hTfBegin() {
  const T = HTF; T.sd = (Math.random() * 1e6) | 0; const R = mulberry32(T.sd), a = (R() - .5) * 1.1 + (R() < .5 ? PI : 0);
  T.wc = cos(a); T.ws = sin(a); T.gx = R() < .5 ? 1 : -1; T.gy = R() < .5 ? 1 : -1; T.d0 = .05 + R() * .5;   // (the way the wind goes, the way the view drifts, and how far on the day is)
  T.S = []; T.by = HTF_LOOK.map(([pal, kind, rs, sup]) => rs.map(r => T.S.push({ pal, kind, r, sup }) - 1));
  T.fy = ceil(T.S.length / HTF_ROW) * HTF_SQ; const m = mk(HTF_ROW * 3 * HTF_SQ, T.fy + HTF_TILE); T.cv = m[0]; T.g = m[1];
  T.todo = [...T.S.map((s, i) => () => hTfLook(i)), ...[0, 1, 2, 3].map(k => () => hTfFloor(k)), hTfCloud];
}
// what a tree is made of, before it has a colour: for each pixel of its square how high it stands (0: nothing there) and
// how light it is, 0 to 1. Here a broad crown: clumps of leaves about its middle, each lit on its upper left. (airy: a
// birch, whose clumps are small and let the ground through)
function hTfCrown(s, R, salt) {
  const Q = HTF_SQ, M = HTF_MID, hi = new Float32Array(Q * Q), v = new Float32Array(Q * Q), r = s.r, airy = s.kind === 'airy', n = airy ? 11 : 8 + round(r * .4), b = r * .78, a0 = R() * TAU, leaf = (x, y) => hh((x + (y & 1)) >> 1, y, salt);
  for (let i = 0; i < n; i++) {
    const a = a0 + i * 2.4, d = r * .66 * sqrt((i + .3) / n), q = r * (airy ? .25 + R() * .1 : .3 + R() * .13), cx = cos(a) * d, cy = sin(a) * d, cz = r * .85 * sqrt(1 - d * d / (r * r));
    for (let y = ceil(cy - q); y <= cy + q; y++) for (let x = ceil(cx - q); x <= cx + q; x++) {
      const dx = x - cx, dy = y - cy, d2 = dx * dx + dy * dy, e = q - (leaf(x, y) < .3 ? 1.3 : 0); if (d2 >= e * e) continue;
      const up = sqrt(q * q - d2), h = cz + up * .7, o = (y + M) * Q + x + M; if (h > hi[o]) { hi[o] = h; v[o] = (up * .57 - dx * .54 - dy * .62) / q; }
    }
  }
  for (let y = -M; y < Q - M; y++) for (let x = -M; x < Q - M; x++) {
    const o = (y + M) * Q + x + M, l = leaf(x, y), d2 = x * x + y * y; if (!hi[o] && !airy && d2 < b * b) { hi[o] = sqrt(b * b - d2) * .5 + 1; v[o] = -.1; }   // (between the clumps, the dark inside of the crown)
    if (airy && l < .14) hi[o] = 0; if (hi[o]) v[o] = clamp(.1 + .56 * v[o] + .23 * hi[o] / r + (l - .5) * .24, 0, .999);
  }
  return [hi, v];
}
// a fir or a pine: rings of branches about the tip, the short ones on top, each branch a feather of needles
function hTfStar(s, R, salt) {
  const Q = HTF_SQ, M = HTF_MID, hi = new Float32Array(Q * Q), v = new Float32Array(Q * Q), r = s.r, W = [];
  for (let i = 0; i < 5; i++) W.push([r * (.28 + .72 * (i + 1) / 5), 6 + i, R() * TAU]);
  for (let y = -M; y < Q - M; y++) for (let x = -M; x < Q - M; x++) {
    const d = hypot(x, y); if (d > r + 1) continue; const an = atan2(y, x), o = (y + M) * Q + x + M;
    if (d < 1.5) { hi[o] = r * 1.2; v[o] = .97; continue; }
    for (let i = 0; i < 5; i++) {
      const [len, n, a0] = W[i], st = TAU / n, b = round((an - a0) / st), ba = a0 + b * st, da = an - ba, u = d * cos(da) / len, p = d * sin(da), nd = hh(round(u * len), ((b % n) + n) % n + i * 11, salt); if (u >= 1 || abs(p) > (1 - u) * r * .15 + .5 + (nd < .5 ? .8 : 0)) continue;
      const lit = -cos(ba) * .66 - sin(ba) * .75, side = (p > 0 ? 1 : -1) * (sin(ba) * .66 - cos(ba) * .75); hi[o] = r * (1.1 - i * .19) + 1; v[o] = clamp(.4 + lit * .2 + side * .12 - i * .05 + (abs(p) < .6 ? .12 : 0) + (nd - .5) * .2, 0, .999); break;
    }
  }
  return [hi, v];
}
// a dead tree: bare limbs, forking twice
function hTfBare(s, R) {
  const Q = HTF_SQ, M = HTF_MID, hi = new Float32Array(Q * Q), v = new Float32Array(Q * Q);
  const dot = (x, y, w) => { const o = (round(y) + M) * Q + round(x) + M; if (o >= 0 && o < Q * Q && w > v[o]) { v[o] = w; hi[o] = 6; } };
  const limb = (x, y, a, len, w, deep) => {
    for (let k = 0; k <= len; k++) { const px = x + cos(a) * k, py = y + sin(a) * k; dot(px, py, .78); if (w > 1) { dot(px + 1, py, .5); dot(px, py + 1, .42); dot(px + 1, py + 1, .2); } else dot(px + .8, py + .6, .22); }
    const ex = x + cos(a) * len, ey = y + sin(a) * len; if (deep) for (const sd of [-1, 1]) limb(ex, ey, a + sd * (.35 + R() * .4), len * (.55 + R() * .2), w - 1, deep - 1);
  };
  const n = 5 + ((R() * 3) | 0), a0 = R() * TAU; for (let i = 0; i < n; i++) limb(0, 0, a0 + (i + R() * .5) / n * TAU, s.r * (.4 + R() * .12), 2, 2);
  return [hi, v];
}
// one tree in its colours, as its three pictures: all of it, and round it the shade it throws to the lower right; its
// upper half; its pale leaves. Of each only the box that has something in it is kept in mind: [where, its size, and
// where it stands from the crown's middle]
function hTfLook(i) {
  const T = HTF, s = T.S[i], Q = HTF_SQ, M = HTF_MID, R = mulberry32(T.sd + i * 7919), salt = T.sd % 9973 + i * 31, [hi, v] = s.kind === 'star' ? hTfStar(s, R, salt) : s.kind === 'bare' ? hTfBare(s, R) : hTfCrown(s, R, salt);
  const pal = HTF_C[s.pal].map(hRgb), n = pal.length, img = T.g.createImageData(Q * 3, Q), A = img.data, half = max(...hi) * .56, deep = 2 + round(s.r * .3), box = [0, 1, 2].map(() => [Q, Q, -1, -1]);
  const on = (x, y) => x >= 0 && y >= 0 && x < Q && y < Q && hi[y * Q + x] > 0, put = (k, x, y, c, a) => { const o = (y * Q * 3 + k * Q + x) * 4, b = box[k]; A[o] = c[0]; A[o + 1] = c[1]; A[o + 2] = c[2]; A[o + 3] = a; b[0] = min(b[0], x); b[1] = min(b[1], y); b[2] = max(b[2], x); b[3] = max(b[3], y); }, SH = [9, 15, 14];
  for (let y = 0; y < Q; y++) for (let x = 0; x < Q; x++) {
    const o = y * Q + x;
    if (hi[o] > 0) {
      const c = pal[floor(v[o] * n)]; put(0, x, y, c, 255); if (s.kind === 'bare') continue;
      if (hi[o] > half) { put(1, x, y, c, 255); if (v[o] > .46 && hh(x, y, salt + 5) < .55) put(2, x, y, c.map((q, j) => lerp(q, [236, 240, 200][j], .6)), 255); }
      else if (x && y && hi[o - Q - 1] > half) put(1, x, y, SH, 80);
    } else {
      let a = 0; for (let k = 1; k <= deep && !a; k++) if (on(x - round(k * .8), y - k)) a = ceil((1 - k / (deep + 2)) * 5) / 5 * .5;
      if (!a && (on(x + 1, y) || on(x - 1, y) || on(x, y + 1) || on(x, y - 1))) a = .4;
      if (a) put(0, x, y, SH, round(a * 255));
    }
  }
  const ox = (i % HTF_ROW) * 3 * Q, oy = floor(i / HTF_ROW) * Q; T.g.putImageData(img, ox, oy);
  [s.a, s.b, s.c] = box.map((b, k) => b[2] < 0 ? null : [ox + k * Q + b[0], oy + b[1], b[2] - b[0] + 1, b[3] - b[1] + 1, b[0] - M, b[1] - M]);
}
// a square of the ground: moss, old leaves and bare earth, a few ferns; on one a stump, on another a fallen trunk
function hTfFloor(k) {
  const T = HTF, N = HTF_TILE, R = mulberry32(T.sd + 90 + k), img = T.g.createImageData(N, N), A = img.data, F = HTF_C.floor.map(hRgb), E = HTF_C.earth.map(hRgb), s = T.sd % 9973;
  const put = (x, y, c) => { x = round(x); y = round(y); if (x < 0 || y < 0 || x >= N || y >= N) return; const o = (y * N + x) * 4; A[o] = c[0]; A[o + 1] = c[1]; A[o + 2] = c[2]; A[o + 3] = 255; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const big = hTfV(x / N * 5, y / N * 5, s, s + k * 7 + 1, 5), fine = hTfV(x / N * 19, y / N * 19, s + 2, s + k * 7 + 3, 19), v = clamp(big * .4 + fine * .4 + (hh(x >> 1, y, s + k) - .5) * .3 + .08, 0, .999);
    put(x, y, big + fine * .3 < .42 ? E[floor(v * 4)] : F[floor(v * 6)]);
  }
  const spot = () => [18 + R() * (N - 36), 18 + R() * (N - 36)], G = HTF_C.fresh.map(hRgb), D = HTF_C.dead.map(hRgb), W = [[158, 122, 80], [126, 94, 60]], Y = [...HTF_C.gold, ...HTF_C.rust].map(hRgb);
  for (let q = 0; q < 40; q++) { const [x, y] = spot(); put(x, y, Y[1 + ((R() * 4) | 0) + (R() < .5 ? 7 : 0)]); }   // (leaves that have fallen)
  for (let q = 0; q < 7; q++) { const [x, y] = spot(), a0 = R() * TAU; for (let f = 0; f < 6; f++) { const a = a0 + f / 6 * TAU + R() * .4, L = 3 + R() * 3; for (let d = 1; d <= L; d++) { put(x + cos(a) * d + 1, y + sin(a) * d + 1, F[0]); put(x + cos(a) * d, y + sin(a) * d, G[d > L - 1 ? 5 : 3 + (d & 1)]); } } }
  if (k === 0) { const [x, y] = spot(); for (let b = -6; b <= 7; b++) for (let a = -6; a <= 7; a++) { const d = hypot(a, b); if (d < 5) put(x + a, y + b, d > 4 ? E[1] : W[floor(d) & 1]); else if (hypot(a - 2, b - 2) < 5) put(x + a, y + b, F[0]); } }
  if (k === 1) { const [x, y] = [N / 2, N / 2], a = R() * PI, ux = cos(a), uy = sin(a); for (let d = -15; d <= 15; d += .5) for (let w = -2; w <= 4; w += .5) { const px = x + ux * d - uy * w, py = y + uy * d + ux * w; put(px, py, w > 2 ? F[0] : hh(round(px), round(py), s) < .22 ? G[3] : D[clamp(3 - floor((w + 2) * .8), 0, 3)]); } }
  T.g.putImageData(img, k * N, T.fy);
}
// a cloud's shade: soft, with no edge to be seen
function hTfCloud() {
  const [cv, g] = mk(96, 64), R = mulberry32(HTF.sd + 77);
  for (let i = 0; i < 9; i++) { const x = 26 + R() * 44, y = 22 + R() * 20, r = 13 + R() * 8, q = g.createRadialGradient(x, y, 1, x, y, r); q.addColorStop(0, 'rgba(8,16,20,.1)'); q.addColorStop(1, 'rgba(8,16,20,0)'); g.fillStyle = q; g.fillRect(0, 0, 96, 64); }
  HTF.cloud = cv;
}

// ---------------- the wood ----------------
// the tree that stands at one place of the wood, or none: there are clearings, with birches at their edges and young
// trees in them, and stands of firs and pines among the broad crowns
function hTfTree(i, j) {
  const T = HTF, ap = BALANCE_CONFIG.title.apart, q = k => hh(i, j, T.sd + k), open = hTfV(i / 3.2, j / 3.2, T.sd + 1), stand = hTfV(i / 5, j / 5, T.sd + 3), r = q(2); let k;
  if (open > .86) { if (r > .3) return null; k = 9; } else if (open > .8 && r < .5) k = 5; else if (r > .982) k = 8; else if (r > .945) k = r > .964 ? 6 : 7;
  else if (stand > .6 && q(4) < .85) k = q(5) < .6 ? 3 : 4; else k = q(4) < .46 ? 0 : q(4) < .8 ? 1 : 2;
  const s = T.S[T.by[k][floor(q(6) * T.by[k].length)]];
  return { s, k, x: round((i + (j & 1) * .5 + (q(7) - .5) * .7) * ap), y: round((j + (q(8) - .5) * .7) * ap * .9), z: s.r + q(9) * 4, f: clamp(9 / (s.r + 6), .35, .8) * TAU, p: q(10) * TAU };
}
// those in view, the low ones first (looked for again only when another row of them comes in)
function hTfSee(x, y, w, h) {
  const T = HTF, a = BALANCE_CONFIG.title.apart, i0 = floor((x - 44) / a) - 1, i1 = floor((x + w + 44) / a) + 1, j0 = floor((y - 44) / a / .9), j1 = floor((y + h + 44) / a / .9) + 1, key = [i0, i1, j0, j1].join(); if (T.key === key) return T.L;
  T.key = key; T.L = []; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const q = hTfTree(i, j); if (q) T.L.push(q); }
  return T.L.sort((p, q) => p.z - q.z);
}
// how hard the wind blows at a spot of the wood at a moment, 0 to 1: gusts one behind another, each with a sharp bent
// front and a long tail, and quiet between them
function hTfGust(x, y, t) {
  const T = HTF, B = BALANCE_CONFIG.title.wind, s = x * T.wc + y * T.ws, q = y * T.wc - x * T.ws, u = (s - t * B.speed) / B.long + hTfV(q / B.wide, 5, T.sd), i = floor(u), f = u - i, a = hh(i, 3, T.sd); if (a < B.still) return 0;
  return smooth((1 - f) / .16) * smooth(f / .84) * (.4 + .6 * (a - B.still) / (1 - B.still)) * (.45 + .55 * hTfV(q / 60, i * 7, T.sd + 9));
}
// all of it, W x H pixels of the screen, Z of them to one of the wood's own. t: seconds
function hTfWood(c, W, H, Z, t) {
  const T = HTF, B = BALANCE_CONFIG.title, low = T.low || fxPlain(), calm = calmOn(), N = HTF_TILE * Z, m = 40 * Z, sw = (calm ? .5 : 1) * Z, want = 1 / (B.glide * Z * T.ft);
  if (abs(want - T.per) > .8) T.per = max(1, round(want)); if (!calm && ++T.fr >= T.per) { T.fr = 0; T.at++; }   // (the view drifts one pixel of the screen every so many frames: even steps, each the smallest there is)
  const X = T.gx * T.at, Y = T.gy * (T.at >> 1);
  const put = (p, x, y) => { c.drawImage(T.cv, p[0], p[1], p[2], p[3], x + p[4] * Z, y + p[5] * Z, p[2] * Z, p[3] * Z); T.n++; }; T.n = 0;
  for (let j = floor(Y / N); j * N < Y + H; j++) for (let i = floor(X / N); i * N < X + W; i++) c.drawImage(T.cv, floor(hh(i, j, T.sd) * 4) * HTF_TILE, T.fy, HTF_TILE, HTF_TILE, i * N - X, j * N - Y, N, N);
  for (const q of hTfSee(X / Z, Y / Z, W / Z, H / Z)) {
    const x = q.x * Z - X, y = q.y * Z - Y, s = q.s; if (x < -m || y < -m || x > W + m || y > H + m) continue;
    const g = hTfGust(q.x, q.y, t), g2 = hTfGust(q.x, q.y, t - .45), a = (.2 + g + sin(t * q.f + q.p) * (.2 + g2 * .45)) * s.sup * sw, b = sin(t * q.f * .81 + q.p * 1.9) * (.16 + g2 * .3) * s.sup * sw, dx = a * T.wc - b * T.ws, dy = a * T.ws + b * T.wc;   // (it leans with the gust, and swings along and across it, the harder the harder it blew a moment ago)
    if (low || !s.b) { put(s.a, x + round(dx * .7), y + round(dy * .7)); continue; }
    put(s.a, x + round(dx * .34), y + round(dy * .34)); put(s.b, x + round(dx), y + round(dy));
    const l = min(1, (g - .2) * 1.5) * B.wind.pale; if (l > .04 && s.c) { c.globalAlpha = l; put(s.c, x + round(dx), y + round(dy)); c.globalAlpha = 1; }
  }
  hTfLeaves(c, W, H, Z, t); T.k = T.k < 0 ? +!low : clamp(T.k + (low ? -1 : 1) / 60, 0, 1); if (!T.k) return;   // (how much there is of the clouds, the birds and the light of the hour: where the wood turns plainer they fade over a second, and do not go out at once)
  c.imageSmoothingEnabled = true; c.globalAlpha = T.k;
  for (let i = 0; i < B.clouds; i++) { const s = (2.6 + hh(i, 1, 71)) * Z, w = 96 * s, h = 64 * s, v = (9 + i * 2.5) * Z * t, P = W + w * 1.6, Q = H + h * 1.6, at = (a, p) => ((a % p) + p) % p; c.drawImage(T.cloud, at(hh(i, 2, T.sd) * P + v * T.wc - X, P) - w, at(hh(i, 3, T.sd) * Q + v * T.ws - Y, Q) - h, w, h); }
  c.imageSmoothingEnabled = false; hTfBirds(c, W, H, Z, t); c.globalAlpha = 1;
  const d = (T.d0 + t / B.day) % 1, i = max(1, HTF_DAY.findIndex(q => q[0] > d)), p = HTF_DAY[i - 1], q = HTF_DAY[i], u = (d - p[0]) / (q[0] - p[0]); c.globalCompositeOperation = 'multiply'; c.fillStyle = rgb([1, 2, 3].map(j => lerp(255, lerp(p[j], q[j], u), T.k))); c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over';
}
// loose leaves, going with the wind and swinging across it
function hTfLeaves(c, W, H, Z, t) {
  const T = HTF, C = [HTF_C.gold[4], HTF_C.lime[5], HTF_C.rust[4], HTF_C.fresh[6]];
  for (let m = 0; m < BALANCE_CONFIG.title.leaves; m++) {
    const per = 6 + hh(m, 1, 61) * 5, u = t / per + hh(m, 2, 61), k = floor(u), f = u - k, r = q => hh(m, k, 62 + q), s = (f - .5) * per * (26 + hh(m, 3, 61) * 22) * Z, side = sin(f * per * (1.6 + r(3)) + m) * 7 * Z;
    c.globalAlpha = min(1, f * 6, (1 - f) * 6); c.fillStyle = C[floor(r(4) * 4)]; c.fillRect(round(r(1) * W + s * T.wc - side * T.ws), round(r(2) * H + s * T.ws + side * T.wc), sin(t * 5 + m * 2) > 0 ? 2 * Z : Z, Z);
  }
  c.globalAlpha = 1;
}
// a few birds, high over it, their shadows running on the crowns (their pictures: 67-nature.js hBirdSpr)
function hTfBirds(c, W, H, Z, t) {
  const per = BALANCE_CONFIG.title.birds, k = floor(t / per), R = q => hh(k, q, HTF.sd + 40); if (!per || R(1) > .7) return;
  const d = floor(R(2) * 16), ux = cos(d / 16 * TAU), uy = sin(d / 16 * TAU), half = hypot(W, H) / 2 + 80 * Z, go = (t - k * per) * (56 + R(3) * 20) * Z - half, off = (R(4) - .5) * min(W, H) * .6; if (go > half) return;
  for (let m = 0, n = 2 + floor(R(6) * 5); m < n; m++) {
    const b = (m + 1) >> 1, sd = m & 1 ? 1 : -1, u = go - (b * 14 + hh(m, k, 41) * 6) * Z, v = off + (sd * b * 12 + sin(t * 1.1 + m * 2) * 3) * Z, x = round(W / 2 + ux * u - uy * v), y = round(H / 2 + uy * u + ux * v), w = sin(t * 10 + m * 1.7), f = sin(t * .9 + m * 2.1) > .35 || w > .45 ? 0 : w < -.45 ? 2 : 1, s = hBirdSpr(d, f, floor(R(5) * 8));
    c.globalAlpha = .3 * HTF.k; c.drawImage(hTint(s, '#08120c'), x - Z, y + 2 * Z, 23 * Z, 23 * Z); c.globalAlpha = HTF.k; c.drawImage(s, x - 11 * Z, y - 11 * Z, 23 * Z, 23 * Z);
  }
}

// ---------------- the frame ----------------
// the screens that are menus (the title, and those reached from it: 10-interface drawUI). Everything else (playing, a
// world's opening, a death) shows the world itself
function hTfMenu(st) { return st === 'title' || st === 'settings' || st === 'shop' || st === 'accounts' || st === 'howto' || st === 'worlds' || st === 'create' || st === 'ring' || st === 'brform' || st === 'bropen' || st === 'brlobby' || st === 'join' || st === 'wcopy' || st === 'wpaste' || st === 'loading'; }
// can this machine keep up? (dt: how long the last frame took, seconds.) Ninety slow frames more than quick ones, and the
// wood is drawn the plainer way. If that comes no quicker, it was not the wood that was slow (a browser may hold a page to
// 30 frames a second, to spare a battery): then it is the whole wood again. Either way that is settled for this visit
function hTfPace(dt) {
  const T = HTF; if (T.sure || dt >= .5 || fxPlain()) return;
  if (!T.was) { T.slow = dt > 1.6 / (hFpsCap() || 60) ? T.slow + 1 : max(0, T.slow - 1); if (T.slow > 90) { T.low = true; T.was = T.ft; T.slow = 0; } }
  else if (++T.slow > 120) { T.sure = true; T.low = T.ft < T.was * .8 || T.ft > .04; }
}
function hTitleForest() {
  const T = HTF, B = BALANCE_CONFIG.title, W = VS.W, H = VS.H, Z = max(2, round(min(W, H) / B.across)), t = lastT / 1000, dt = t - T.t, c = ctx; T.t = t;   // (lastT: when this frame was begun, 14-main/1-main.js: evenly spaced, which the clock is not)
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.imageSmoothingEnabled = false;
  if (!T.cv) hTfBegin();
  if (T.todo.length) { const t0 = performance.now(); while (T.todo.length && performance.now() - t0 < B.paint) T.todo.shift()(); if (!T.todo.length) T.up = t; }
  T.ft = lerp(T.ft, clamp(dt, .005, .05), .04);   // (how long a frame lasts here, about)
  if (T.up >= 0 && G.state !== 'loading') hTfPace(dt);
  if (T.up >= 0) hTfWood(c, W, H, Z, t);
  const veil = T.up < 0 ? 1 : 1 - smooth((t - T.up) / .8); if (veil > 0) { c.globalAlpha = veil; c.fillStyle = HTF_C.floor[1]; c.fillRect(0, 0, W, H); }   // (it comes up out of the dark of its own floor)
  c.globalAlpha = 1; c.setTransform(1, 0, 0, 1, 0, 0);
  menuUi(); c.setTransform(VS.ui, 0, 0, VS.ui, 0, 0); mouse.ux = mouse.x / VS.ui; mouse.uy = mouse.y / VS.ui;
  drawUI(c);
}
