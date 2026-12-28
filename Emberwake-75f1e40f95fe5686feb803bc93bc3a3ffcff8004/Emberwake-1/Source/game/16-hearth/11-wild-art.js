// ============================================================
//  THE HEARTH: the country's pictures.
//  What grows and lies out in the country (HDRAW.wild), what can be gathered (HDRAW.node), and what was built out
//  there by other hands (HDRAW.den, barrow, tent, palis...). Drawn once each, by code, like the town's own (2-art).
//    wild   0 dead tree  1 snag  2 broadleaf  3 pine  4 birch  5 great oak  6 crag  7 stones  8 flowers  9 bones  10 gorse  11 reeds
//           and the deep wood's own: 12 tall fir  13 great broadleaf  14 the same, turning  15 sapling  16 fern  17 a fallen trunk
//    node   0 fallen log  1 loose stone  2 berry bush  3 a wrecked cart  4 ore  5 ember shard  6 a bundle someone dropped
// ============================================================
function hBlob(K, cx, cy, r, P, sq = 1.25) { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { if (x * x + y * y * sq > r * r) continue; const d = (x + y) / r; K.px(round(cx + x), round(cy + y), P[d < -.75 ? 4 : d < -.2 ? 3 : d > .7 ? 1 : 2]); } }
// a rock: a heap of faces, lit from the upper left
function hRock(K, x0, by, w, h, P = HPAL.stone) {
  const pk = [[.3 + K.R() * .15, 1], [.72 + K.R() * .1, .62 + K.R() * .2]];
  for (let x = 0; x < w; x++) {
    const u = x / (w - 1 || 1); let t = 0; for (const [c, a] of pk) t = max(t, a * (1 - min(1, abs(u - c) / (c < .5 ? .42 : .34)) ** 1.6)); const ch = max(2, round(h * t)), top = by - ch + 1;
    for (let y = top; y <= by; y++) { const v = (y - top) / ch, face = u < pk[0][0] ? 4 : u < .62 ? 3 : 2; K.px(x0 + x, y, P[y === top ? 5 : v > .86 ? 1 : face - (v > .55 ? 1 : 0)]); }
  }
  for (let k = 0; k < w / 5; k++) { const x = x0 + K.ri(2, w - 3), y = by - K.ri(1, max(2, h - 4)); K.atop(() => { K.px(x, y, P[1]); K.px(x + 1, y + 1, P[1]); }); }
}
HDRAW.wild = function (K, lv, o) {
  const { rc, px, ri, R } = K, L = HPAL.leaf, Wd = HPAL.wood, S = HPAL.stone;
  if (lv === 0) {
    const h = 27 + ri(0, 6), cx = 9, G = HPAL.ash; K.begin(19, h);
    rc(cx - 1, 6, 3, h - 6, G[2]); rc(cx - 1, 6, 1, h - 6, G[3]); px(cx - 2, h - 1, G[2]); px(cx + 2, h - 1, G[1]);
    K.line(cx, 13, cx - 6, 6, G[2]); K.line(cx - 4, 9, cx - 8, 10, G[2]); K.line(cx + 1, 16, cx + 7, 9, G[2]); K.line(cx + 4, 12, cx + 8, 13, G[1]); K.line(cx, 7, cx + 3, 1, G[2]); K.line(cx, 6, cx - 2, 2, G[3]); return;
  }
  if (lv === 1) { const G = HPAL.ash; K.begin(12, 9); K.line(5, 8, 2, 2, G[2]); K.line(6, 8, 6, 1, G[3]); K.line(6, 8, 10, 3, G[2]); K.line(4, 5, 1, 5, G[2]); K.line(8, 5, 11, 6, G[1]); return; }
  if (lv === 2) { HDRAW.tree(K, 0, o); const t = ri(0, 3); if (t) K.atop(() => rc(0, 0, K.W, K.H - 10, ['', 'rgba(255,214,90,.13)', 'rgba(20,40,70,.16)', 'rgba(190,90,40,.1)'][t])); return; }
  if (lv === 3) { HDRAW.tree(K, 1, o); if (R() < .4) K.atop(() => rc(0, 0, K.W, 27, 'rgba(16,30,60,.16)')); return; }
  if (lv === 4) {
    const h = 31 + ri(0, 4), cx = 8, B = ['#8f9aa0', '#c9d2d4', '#eef2ee']; K.begin(17, h);
    rc(cx - 1, 9, 2, h - 9, B[1]); rc(cx - 1, 9, 1, h - 9, B[2]); for (let y = 12; y < h - 1; y += ri(3, 5)) px(cx - (y & 1), y, '#2a2630'); px(cx + 1, h - 1, B[0]);
    const P = ['', '#4f8c3c', '#74b04e', '#9bcc68', '#c2e08a']; hBlob(K, cx, 7, 6, P, 1.1); hBlob(K, cx - 3, 11, 4, P); hBlob(K, cx + 4, 12, 4, P); for (let k = 0; k < 9; k++) { const X = ri(2, 14), Y = ri(2, 14); K.atop(() => px(X, Y, P[R() < .5 ? 1 : 4])); } return;
  }
  if (lv === 5) {
    const w = 40 + ri(0, 5), h = 46 + ri(0, 4), cx = w >> 1, cr = (w >> 1) - 2; K.begin(w, h);
    rc(cx - 3, h - 15, 6, 15, Wd[2]); rc(cx - 3, h - 15, 2, 15, Wd[4]); rc(cx + 2, h - 15, 1, 15, Wd[0]); px(cx - 4, h - 1, Wd[2]); px(cx - 5, h - 1, Wd[1]); px(cx + 3, h - 1, Wd[1]); K.line(cx, h - 14, cx - 7, h - 21, Wd[2], 2); K.line(cx, h - 14, cx + 7, h - 20, Wd[1], 2);
    for (const [ox, oy, r] of [[0, 0, cr * .78], [-cr * .5, cr * .28, cr * .62], [cr * .52, cr * .22, cr * .6], [-cr * .2, -cr * .34, cr * .62], [cr * .3, -cr * .3, cr * .56], [0, cr * .42, cr * .58]]) hBlob(K, cx + ox, cr * .9 + 2 + oy, round(r), L);
    for (let k = 0; k < w * 2; k++) { const X = ri(2, w - 3), Y = ri(2, cr * 2 - 2); K.atop(() => px(X, Y, L[R() < .55 ? 1 : 3])); } K.atop(() => K.sh(0, cr * 2 - 3, w, 4, .25)); return;
  }
  if (lv === 6) {   // a crag: a tor of split stone, a long low boulder, a tumble of three, or a slab stood on end; some with lichen or moss
    const v = ri(0, 3), Li = ['#9a9a5a', '#b8a24a', '#7a8c5a'][ri(0, 2)];
    if (v === 0) { const w = 20 + ri(0, 9), h = 15 + ri(0, 9); K.begin(w, h + 1); hRock(K, 0, h, w, h); }
    else if (v === 1) { const w = 22 + ri(0, 8), h = 9 + ri(0, 3); K.begin(w, h + 1); hRock(K, 0, h, w, h); K.atop(() => rc(0, 0, w, 2, S[4])); }
    else if (v === 2) { K.begin(26, 15); hRock(K, 0, 14, 12, 10); hRock(K, 8, 14, 11, 13); hRock(K, 17, 14, 9, 7); }
    else { const w = 10 + ri(0, 3), h = 19 + ri(0, 6); K.begin(w + 6, h + 1); hRock(K, 3, h, w, h); hRock(K, 0, h, 6, 5); hRock(K, w + 1, h, 5, 4); }
    const n = ri(0, 2); if (n) K.atop(() => { for (let k = 0; k < 4 + n * 3; k++) px(ri(1, K.W - 2), ri(1, max(2, K.H >> 1)), n === 1 ? Li : L[2]); }); return;
  }
  if (lv === 7) { HDRAW.tree(K, 4, o); return; }
  if (lv === 8) {   // flowers: a few thin stems in bloom, as they always were; a clump of great blooms; one tall spike of bells; or a low mat of them. Of a dozen colours, some clumps of two
    const FL = ['#ffd35a', '#f4efe6', '#e88bd0', '#8fc0ff', '#ff9a3c', '#b98cf0', '#5f7de8', '#e0407a', '#fff2a8', '#f06a4a', '#7fd4e8', '#d9534f'], F = FL[ri(0, 11)], F2 = R() < .3 ? FL[ri(0, 11)] : F, v = ri(0, 9);
    if (v < 4) { K.begin(9, 7); for (let x = 0; x < 9; x += 1 + (R() < .5 ? 1 : 0)) { const h = ri(2, 5); rc(x, 7 - h, 1, h, L[R() < .5 ? 3 : 4]); if (R() < .45) px(x, 6 - h, R() < .5 ? F : F2); } }
    else if (v < 7) { K.begin(13, 10); for (let k = 0; k < 4; k++) { const x = k * 3 + ri(0, 1), h = ri(3, 6), col = k & 1 ? F2 : F; rc(x + 1, 10 - h, 1, h, L[3]); if (R() < .5) px(x + (R() < .5 ? 0 : 2), 10 - ri(1, max(1, h - 2)), L[4]); px(x, 9 - h, col); px(x + 2, 9 - h, col); px(x + 1, 8 - h, col); px(x + 1, 10 - h, col); px(x + 1, 9 - h, col === '#ffd35a' || col === '#fff2a8' ? '#c9853f' : '#e8c440'); } }
    else if (v < 9) { const h = 11 + ri(0, 3); K.begin(5, h); rc(2, 3, 1, h - 3, L[3]); px(1, h - 2, L[4]); px(3, h - 4, L[4]); for (let y = 1; y < h - 5; y += 2) { px(y & 2 ? 1 : 3, y + 1, F); px(2, y, F2); px(y & 2 ? 3 : 1, y, F); } px(2, 0, F); }
    else { K.begin(13, 4); for (let x = 0; x < 13; x++) { if (R() < .75) px(x, 3, L[R() < .5 ? 2 : 3]); if (R() < .5) px(x, 2, R() < .6 ? F : F2); if (R() < .2) px(x, 1, F2); } }
    return;
  }
  if (lv === 9) { K.begin(11, 5); const B = ['#8d8778', '#c9c3b0', '#e8e3d2']; K.line(1, 3, 8, 2, B[1]); px(0, 2, B[2]); px(0, 4, B[2]); px(9, 1, B[2]); px(9, 3, B[2]); rc(3, 0, 3, 2, B[1]); px(4, 1, '#2a2630'); px(6, 4, B[0]); px(2, 4, B[0]); return; }
  if (lv === 10) { const w = 12 + ri(0, 3), P = R() < .5 ? ['', '#3d5a2c', '#587a36', '#7a9a48', '#9ab85e'] : ['', '#4a3a5c', '#6a4c7c', '#8a629a', '#a880b4'], F = P[1] === '#3d5a2c' ? '#ffd35a' : '#d9a8e8'; K.begin(w, 9); hBlob(K, 4, 5, 4, P, 1.5); hBlob(K, w - 5, 5, 4, P, 1.5); hBlob(K, w >> 1, 4, 4, P, 1.3); for (let k = 0; k < 6; k++) { const X = ri(1, w - 2), Y = ri(1, 5); K.atop(() => px(X, Y, F)); } return; }
  // ---- the deep wood's own (10-country.js sets them out by how far into a wood a tile lies: the young at its edge, the
  //      giants in its heart, and fern and old fallen trunks on its floor) ----
  if (lv === 12) {   // a tall fir: tier on tier, its top well over the rest of the wood
    const w = 21 + ri(0, 5), h = 50 + ri(0, 8), cx = w >> 1, bot = h - 8, n = 6, F = ['#0d221e', '#14352a', '#1c4932', '#27603f', '#387a4f', '#549566'];
    K.begin(w, h); rc(cx - 1, bot - 2, 3, h - bot + 2, Wd[1]); rc(cx - 1, bot - 2, 1, h - bot + 2, Wd[3]); px(cx - 2, h - 1, Wd[1]); px(cx + 2, h - 1, Wd[0]);
    for (let t = 0; t < n; t++) {
      const y0 = round(1 + (bot - 1) * t / n * .9), y1 = min(bot, round(1 + (bot - 1) * (t + 1.4) / n * .9)), hw1 = round(1.5 + (cx - 1.5) * (t + 1) / n);
      for (let y = y0; y <= y1; y++) { const f = (y - y0) / max(1, y1 - y0), hw = max(1, round(hw1 * (.3 + .7 * f))); for (let x = -hw; x <= hw; x++) { const u = x / hw; px(cx + x, y, F[y === y1 ? 1 : u < -.45 ? 4 : u < .15 ? 3 : u < .6 ? 2 : 1]); } }
      for (let x = -hw1; x <= hw1; x += 2 + ri(0, 1)) px(cx + x, y1 + 1, F[1]);
    }
    for (let k = 0; k < w; k++) { const X = ri(2, w - 3), Y = ri(4, bot - 2); K.atop(() => px(X, Y, F[R() < .4 ? 5 : 0])); }
    px(cx, 0, F[4]); return;
  }
  if (lv === 13 || lv === 14) {   // a great broadleaf, the roof of the deep wood: green (a few nearly black), or turning gold, copper or russet
    const w = 44 + ri(0, 8), cx = w >> 1, cr = (w >> 1) - 2, h = cr * 2 + 12 + ri(0, 3), tb = h - 17;
    const P = lv === 13 ? (R() < .3 ? ['', '#1b3a22', '#285a2c', '#3c7834', '#5a9a44'] : L) : [['', '#5a3214', '#8a4c1c', '#c27a2a', '#e8a844'], ['', '#4a2018', '#7a3422', '#a8502c', '#d07a40'], ['', '#4e4a16', '#7a7422', '#a8a032', '#d4c95a']][ri(0, 2)];
    K.begin(w, h); rc(cx - 3, tb, 7, h - tb, Wd[2]); rc(cx - 3, tb, 2, h - tb, Wd[4]); rc(cx + 3, tb, 1, h - tb, Wd[0]); rc(cx - 5, h - 2, 11, 1, Wd[1]);
    for (const [dx, c] of [[-6, Wd[1]], [-5, Wd[2]], [5, Wd[1]], [6, Wd[0]]]) px(cx + dx, h - 1, c);
    K.line(cx, tb + 2, cx - 9, tb - 6, Wd[2], 2); K.line(cx + 1, tb + 2, cx + 9, tb - 5, Wd[1], 2); K.line(cx, tb, cx - 2, tb - 12, Wd[2], 2);
    for (const [ox, oy, r] of [[0, 0, .8], [-.55, .25, .6], [.55, .22, .6], [-.25, -.36, .62], [.32, -.3, .58], [0, .42, .56], [-.62, -.05, .42], [.62, -.04, .42]]) hBlob(K, cx + ox * cr, cr + 1 + oy * cr, round(r * cr), P);
    for (let k = 0; k < w * 2.4; k++) { const X = ri(2, w - 3), Y = ri(2, round(cr * 1.9)); K.atop(() => px(X, Y, P[R() < .55 ? 1 : 3])); }
    for (let k = 0; k < 6; k++) { const X = ri(4, w - 5), Y = ri(3, round(cr * .9)); K.atop(() => { px(X, Y, P[4]); px(X + 1, Y, P[4]); }); }
    K.atop(() => K.sh(0, round(cr * 1.8), w, 6, .28)); return;
  }
  if (lv === 15) {   // a sapling, where the wood is coming on
    const h = 15 + ri(0, 5), cx = 5, P = ['', L[2], L[3], L[4], L[5]]; K.begin(11, h);
    rc(cx, 6, 1, h - 6, Wd[3]); px(cx - 1, h - 1, Wd[2]); px(cx + 1, h - 1, Wd[1]); hBlob(K, cx, 5, 4, P, 1.3); hBlob(K, cx - 2, 8, 3, P, 1.4); hBlob(K, cx + 2, 9, 2, P, 1.4); return;
  }
  if (lv === 16) {   // fern and bracken, on the wood's floor (a few of them gone brown)
    const w = 13 + ri(0, 4), cx = w >> 1, P = R() < .25 ? ['#5a4a22', '#8a6a2c', '#b08c3c'] : [L[2], L[3], L[4]]; K.begin(w, 9);
    for (let f = 0; f < 5; f++) { const a = -2.6 + f * .55 + (R() - .5) * .3, n = 4 + ri(0, 3); for (let s = 0; s <= n; s++) { const X = round(cx + cos(a) * s * 1.3), Y = round(8 + sin(a) * s * .9); px(X, Y, P[s > n - 2 ? 2 : 1]); if (s & 1) px(X, Y - 1, P[0]); } }
    return;
  }
  if (lv === 17) {   // an old trunk come down long ago: moss along it, a bracket of fungus at its end
    const w = 30 + ri(0, 8); K.begin(w, 10); rc(2, 3, w - 6, 6, Wd[1]); rc(2, 3, w - 6, 2, Wd[3]); rc(2, 8, w - 6, 1, Wd[0]); for (let x = 4; x < w - 6; x += ri(3, 6)) px(x, 5 + ri(0, 2), Wd[0]);
    rc(w - 5, 2, 3, 8, Wd[3]); rc(w - 4, 3, 2, 6, Wd[4]); px(w - 4, 5, Wd[2]);
    for (let x = 3; x < w - 6; x++) if (R() < .6) px(x, 3, L[R() < .5 ? 3 : 4]); for (let k = 0; k < 4; k++) px(ri(3, w - 8), 4, L[2]);
    px(1, 7, '#d9c9a0'); px(0, 8, '#e8dcc0'); if (R() < .5) { px(8, 2, '#d9534f'); px(9, 2, '#d9534f'); } return;
  }
  K.begin(10, 14); for (let x = 0; x < 10; x += 1 + (R() < .6 ? 1 : 0)) { const h = ri(6, 12); rc(x, 14 - h, 1, h, ['#4a6c44', '#5d8050', '#7a9a5a'][ri(0, 2)]); if (R() < .4) rc(x, 13 - h, 1, 3, '#6b4a2f'); }
};
HDRAW.node = function (K, lv, o) {
  const { rc, px, ri, R } = K, Wd = HPAL.wood, S = HPAL.stone, L = HPAL.leaf;
  if (lv === 0) {   // a fallen trunk, and what was cut from it
    K.begin(26, 11); rc(2, 4, 20, 6, Wd[2]); rc(2, 4, 20, 2, Wd[4]); rc(2, 5, 20, 1, Wd[3]); rc(2, 9, 20, 1, Wd[0]); for (let x = 5; x < 20; x += ri(3, 5)) px(x, 6 + ri(0, 2), Wd[1]);
    rc(21, 3, 3, 8, Wd[4]); rc(22, 4, 2, 6, Wd[5]); px(22, 6, Wd[3]); px(23, 7, Wd[3]); rc(0, 5, 2, 5, Wd[1]); K.line(8, 4, 5, 0, Wd[2]); K.line(14, 4, 16, 1, Wd[3]); px(4, 0, L[3]); px(6, 1, L[2]); K.tuft(0, 10); K.tuft(22, 10); return;
  }
  if (lv === 1) { K.begin(24, 13); hRock(K, 0, 12, 12, 9); hRock(K, 9, 12, 10, 12); hRock(K, 17, 12, 7, 6); px(5, 12, S[1]); return; }
  if (lv === 2) { const P = ['', L[1], L[2], L[3], L[4]]; K.begin(16, 11); hBlob(K, 5, 6, 5, P, 1.5); hBlob(K, 11, 6, 4, P, 1.4); hBlob(K, 8, 4, 4, P, 1.3); for (let k = 0; k < 9; k++) { const X = ri(1, 14), Y = ri(2, 8); K.atop(() => { px(X, Y, '#d9534f'); if (R() < .5) px(X, Y - 1, '#ff9a8a'); }); } return; }
  if (lv === 3) {   // a cart, a wheel off, its load half in the grass
    K.begin(30, 16); const I = HPAL.iron; K.plank(4, 6, 18, 5, Wd); rc(4, 5, 18, 1, Wd[5]); rc(4, 11, 18, 1, Wd[0]); K.line(22, 8, 29, 13, Wd[3]); K.line(22, 10, 28, 15, Wd[2]);
    for (let a = 0; a < 16; a++) { const an = a / 16 * 6.283; px(round(8 + cos(an) * 4), round(12 + sin(an) * 3.4), Wd[1]); } px(8, 12, I[4]); K.line(5, 12, 11, 12, Wd[2]); K.line(8, 9, 8, 15, Wd[2]);
    K.crate(13, 0, 6); K.sack(19, 2); rc(1, 13, 5, 2, I[3]); rc(1, 13, 5, 1, I[5]); px(24, 14, I[4]); px(26, 12, I[5]); K.tuft(0, 15); K.tuft(25, 15); return;
  }
  if (lv === 4) { K.begin(22, 14); hRock(K, 0, 13, 14, 11); hRock(K, 11, 13, 11, 8); K.atop(() => { for (let k = 0; k < 9; k++) { const X = ri(2, 19), Y = ri(4, 11); px(X, Y, '#8fb4d8'); px(X + 1, Y, '#c9e2f4'); if (R() < .4) px(X, Y + 1, '#a8603a'); } }); return; }
  if (lv === 5) {
    K.begin(14, 16); const E = ['#7a2d16', '#c2491d', '#ff8a3d', '#ffd35a', '#fff1a8'];
    for (const [cx, top, w] of [[7, 1, 4], [3, 7, 3], [11, 6, 3]]) for (let y = top; y < 15; y++) { const hw = min(w, 1 + ((y - top) >> 1)) >> 0; for (let x = -hw; x <= hw; x++) px(cx + x, y, E[x < 0 ? 3 : x === 0 ? 4 : y > 11 ? 1 : 2]); }
    rc(1, 14, 12, 2, HPAL.ash[1]); px(2, 13, HPAL.ash[2]); px(11, 13, HPAL.ash[2]); o.glow.push([7, 8, 20, 1]); return;
  }
  K.begin(14, 10); K.sack(1, 2); K.sack(7, 3, HPAL.cloth); K.line(2, 2, 11, 2, Wd[3]); px(6, 1, '#d9532f');
};
