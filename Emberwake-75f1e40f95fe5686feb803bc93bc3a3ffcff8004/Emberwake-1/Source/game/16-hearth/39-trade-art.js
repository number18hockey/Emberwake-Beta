// ============================================================
//  THE HEARTH: pictures for the trades that keep yards on the near side of the street (2-art.js has the kit).
//    the market      stalls under striped awnings; a cobbled square about its cross; a market hall on open arches
//    the range       straw butts and a rack of bows; a row of butts and a shooting shed; the longbow yard and its fletcher
//    the apothecary  herb beds and a potting shed; a timber shop with its sign; a stone stillroom with its copper still
//  They stand between the street and the eye, so they keep low: the street must still be seen over them.
// ============================================================
// ---- the market ----
HDRAW.market = function (K, lv, o) {
  const { rc, px, ri } = K, Wd = HPAL.wood, S = HPAL.stone, I = HPAL.iron, C = HPAL.cloth, L = HPAL.leaf, T = HPAL.tile, B = HPAL.beam;
  const RED = ['#a93a2a', '#d9534f'], CRM = ['#c9b998', '#e0d4b8'], BLU = ['#35435c', '#4f6fa8'], GRN = [L[2], L[3]], OCH = ['#a08430', '#dcc47c'];
  const APL = ['#a93a2a', '#d9534f', '#f08a6a'], ONI = ['#8a6a24', '#c9aa5c', '#e8d08a'], CAR = ['#a8521f', '#e07a2a', '#f0a050'];
  lv = max(1, min(3, lv | 0));
  // a heap of round things (apples, onions), three rows narrowing upwards, each fruit lit on its top
  const heap = (x, y, w, P) => { for (let k = 0; k < 3 && w - k * 2 > 0; k++) for (let j = 0; j < w - k * 2; j++) px(x + k + j, y - k, P[(j + k) % 2 ? 1 : (k === 2 || j % 4 === 0) ? 2 : 1]); for (let j = 1; j < w; j += 2) px(x + j, y, P[0]); };
  const cabbage = (x, y) => { rc(x, y - 2, 4, 3, L[3]); rc(x + 1, y - 3, 2, 1, L[3]); px(x + 1, y - 3, L[5]); px(x, y - 2, L[4]); px(x + 1, y - 1, L[5]); px(x + 3, y, L[1]); px(x + 3, y - 1, L[2]); px(x + 2, y - 2, L[2]); };
  const carrots = (x, y) => { for (let i = 0; i < 4; i++) { px(x + i, y, CAR[1 + (i & 1)]); px(x + i + 1, y - 1, CAR[1]); } px(x, y - 1, L[4]); px(x, y - 2, L[3]); px(x + 1, y - 2, L[4]); px(x - 1, y - 2, L[3]); };
  const basket = (x, y, w, fill) => { rc(x, y - 1, w, 2, Wd[3]); for (let i = 0; i < w; i += 2) px(x + i, y - ((i >> 1) & 1), Wd[4]); rc(x, y - 2, w, 1, Wd[5]); px(x + w - 1, y, Wd[1]); px(x + w - 1, y - 1, Wd[2]); if (fill) fill(x, y - 3, w); };
  const bolt = (x, y, c, h = 6) => { rc(x, y - h + 1, 3, h, c); rc(x, y - h + 1, 1, h, 'rgba(255,255,255,.25)'); rc(x + 2, y - h + 1, 1, h, 'rgba(10,7,20,.28)'); px(x + 1, y - h + 1, 'rgba(255,255,255,.4)'); };
  const folded = (x, y, w, cs) => cs.forEach((c, r) => { rc(x, y - r * 2 - 1, w, 2, c); rc(x, y - r * 2 - 1, w, 1, 'rgba(255,255,255,.28)'); px(x + w - 1, y - r * 2, 'rgba(10,7,20,.3)'); });
  const jug = (x, y, P = T) => { rc(x, y - 3, 4, 4, P[3]); rc(x + 1, y - 5, 2, 2, P[3]); px(x + 1, y - 5, P[5] || P[4]); px(x, y - 3, P[4]); px(x, y - 2, P[4]); rc(x + 3, y - 2, 1, 3, P[2]); px(x + 4, y - 3, P[2]); px(x + 4, y - 2, P[2]); rc(x + 1, y, 3, 1, P[1]); };
  const bowl = (x, y, P = T) => { rc(x, y - 1, 5, 2, P[3]); rc(x + 1, y - 1, 3, 1, P[1]); px(x, y - 1, P[4]); px(x + 4, y - 1, P[4]); px(x + 4, y, P[2]); };
  // what hangs from the rail under a canopy: braids of onions, hams; lengths of cloth
  const braids = (x, y, w) => { for (let i = 0; i + 2 < w; i += 5) { px(x + i + 1, y, C[3]); for (let k = 0; k < 3; k++) { const bx = x + i + (k & 1); rc(bx, y + 1 + k * 2, 2, 2, ONI[1]); px(bx, y + 1 + k * 2, ONI[2]); px(bx + 1, y + 2 + k * 2, ONI[0]); } } };
  const hams = (x, y, w) => { for (let i = 0; i + 3 < w; i += 6) { px(x + i + 1, y, C[2]); rc(x + i, y + 1, 3, 4, '#a8521f'); rc(x + i, y + 1, 1, 4, '#c46c45'); px(x + i + 1, y + 5, '#e0d4b8'); px(x + i + 2, y + 4, '#7a3d1a'); } };
  const lengths = (x, y, w) => { const cs = ['#8c3c27', '#4f6fa8', '#4f8c3c', '#c9aa5c', '#e0d4b8']; for (let i = 0; i + 1 < w; i += 3) { const c = cs[(i / 3 + ri(0, 1)) % 5], h = 4 + ((i * 7) % 3); rc(x + i, y, 2, h, c); px(x + i, y, 'rgba(255,255,255,.3)'); px(x + i + 1, y + h - 1, 'rgba(10,7,20,.3)'); } };
  // a stall: two posts at the back with a cloth hung between them, two in front, a counter of planks, and over it all a
  // canopy striped back to front, its near edge hemmed in points that hang down. goods(x, y, w) lays out the counter
  const stall = (x, by, w, h, A, Z, goods, hang) => {
    const top = by - h, d = 5, hem = top + d, ct = by - 9;
    rc(x + 2, hem, w - 4, ct - hem, B[2]); for (let xx = x + 4; xx < x + w - 3; xx += 4) rc(xx, hem + 2, 1, ct - hem - 2, B[1]);
    K.post(x + 2, ct, ct - hem + 1, Wd, 1); K.post(x + w - 3, ct, ct - hem + 1, Wd, 1); rc(x + 2, hem + 2, w - 4, 1, Wd[3]);
    if (hang) hang(x + 3, hem + 3, w - 6);
    K.atop(() => K.sh(x + 2, hem, w - 4, 2, .4));
    K.post(x, by, by - hem + 1, Wd, 2); K.post(x + w - 2, by, by - hem + 1, Wd, 2);
    for (let r = 0; r < d; r++) { const ins = r < 1 ? 1 : 0; for (let i = ins; i < w - ins; i++) px(x + i, top + r, ((i / 3) | 0) & 1 ? A[1] : Z[1]); }
    K.li(x + 1, top, w - 2, 1, .3); K.li(x, top + 1, w, 1, .12); K.sh(x, top + d - 1, w, 1, .12); K.sh(x + w - 3, top, 3, d, .1);
    for (let i = 0; i < w; i++) { const c = ((i / 3) | 0) & 1 ? A[0] : Z[0]; px(x + i, hem, c); if (i % 3 !== 2) px(x + i, hem + 1, c); }
    K.plank(x + 2, ct + 2, w - 4, by - ct - 1, Wd); rc(x + 1, ct, w - 2, 1, Wd[5]); rc(x + 1, ct + 1, w - 2, 1, Wd[3]); px(x + 1, ct + 1, Wd[4]);
    if (goods) goods(x + 2, ct - 1, w - 4);
  };
  // what stalls sell: greens and fruit in baskets; cloth in bolts and folded; pots and jugs
  const greens = (x, y, w) => { basket(x, y, 6, (bx, b) => heap(bx, b + 1, 6, APL)); cabbage(x + 7, y); carrots(x + 12, y); if (w > 19) basket(x + w - 5, y, 5, (bx, b) => heap(bx, b + 1, 5, ONI)); };
  const cloths = (x, y, w) => { const cs = ['#8c3c27', '#4f6fa8', '#c9b998', '#4f8c3c']; for (let i = 0; i < 3; i++) bolt(x + i * 3, y, cs[i], 6 - (i & 1)); folded(x + 10, y, 5, ['#c9aa5c', '#4f8c3c', '#8c3c27']); jug(x + 15, y); };
  // a sign hung from an iron arm by two chains: a board painted cream, and on it a red apple with its leaf
  const appleSign = (x, y) => {
    px(x, y, I[3]); px(x + 6, y, I[3]); px(x, y + 1, I[2]); px(x + 6, y + 1, I[2]); rc(x - 1, y + 2, 9, 8, Wd[1]); rc(x - 1, y + 2, 9, 1, Wd[3]); rc(x, y + 3, 7, 6, '#e0d4b8'); rc(x, y + 8, 7, 1, '#c9b998');
    rc(x + 1, y + 5, 5, 3, APL[1]); rc(x + 2, y + 4, 3, 5, APL[1]); px(x + 2, y + 5, APL[2]); px(x + 5, y + 7, APL[0]); px(x + 4, y + 8, APL[0]); px(x + 3, y + 3, Wd[2]); px(x + 4, y + 3, L[3]); px(x + 5, y + 3, L[4]); };

  if (lv === 1) {
    // ---- two stalls, a greengrocer's and a draper's, their sign on an arm, crates and a barrel and baskets about them ----
    K.begin(60, 34); const by = 33;
    stall(7, by, 24, 27, RED, CRM, greens, braids);
    stall(35, by, 24, 26, BLU, CRM, cloths, lengths);
    rc(1, by - 23, 8, 1, I[3]); K.line(4, by - 23, 7, by - 20, I[2]); px(0, by - 23, I[4]); appleSign(1, by - 22);
    K.barrel(29, by); K.crate(30, by - 8, 5); K.sack(0, by, HPAL.hay); basket(1, by - 6, 5); basket(2, by, 5, (bx, b) => heap(bx, b + 1, 5, APL));
    bowl(38, by, HPAL.stone); jug(44, by, T); jug(49, by, HPAL.brick);
    o.door = 33; return;
  }

  // the setts of a square: in rows, each lit on its top, the joints dark; rounded at its back corners, kerbed along its back
  const cobbles = (x0, y0, w, h) => {
    for (let y = y0; y < y0 + h; y++) { const r = y - y0, row = (r / 3) | 0, off = (row & 1) * 2, cut = max(0, 3 - r);
      for (let x = x0 + cut; x < x0 + w - cut; x++) { const j = (x + off) % 4 === 3 || r % 3 === 2, t = hh((x + off) >> 2, row, 23); px(x, y, j ? S[1] : r % 3 === 0 ? S[t < .3 ? 5 : 4] : S[t < .25 ? 2 : 3]); } }
    rc(x0 + 3, y0, w - 6, 1, S[4]); K.lit(x0, y0, w, h);
  };
  // the market cross: three steps, a socket stone, a slender shaft and its head
  const cross = (cx, b) => {
    for (const [w, y, h] of [[17, b - 2, 3], [11, b - 5, 3], [5, b - 8, 3]]) { const x = cx - (w >> 1); rc(x, y, w, h, S[3]); rc(x, y, w, 1, S[5]); rc(x, y + 1, 1, h - 1, S[4]); rc(x + w - 1, y + 1, 1, h - 1, S[1]); rc(x + 1, y + h - 1, w - 1, 1, S[2]); }
    rc(cx - 1, b - 22, 3, 14, S[4]); rc(cx - 1, b - 22, 1, 14, S[5]); rc(cx + 1, b - 22, 1, 14, S[2]);
    rc(cx - 3, b - 20, 7, 2, S[4]); rc(cx - 3, b - 20, 7, 1, S[5]); rc(cx + 3, b - 19, 1, 1, S[2]); rc(cx - 1, b - 24, 3, 2, S[4]); px(cx - 1, b - 24, S[5]); px(cx + 1, b - 23, S[2]);
    rc(cx - 1, b - 9, 3, 1, S[2]);
  };
  // a hand cart, side on: a bed of boards on one wheel, its handles down to the ground, sacks and cabbages in it
  const cart = (x, b) => {
    K.line(x + 1, b - 5, x - 4, b - 1, Wd[3]); px(x - 4, b, Wd[2]); cabbage(x + 2, b - 6); cabbage(x + 5, b - 6); heap(x + 9, b - 6, 5, APL);
    rc(x + 1, b - 6, 14, 2, Wd[3]); rc(x + 1, b - 6, 14, 1, Wd[5]); rc(x + 1, b - 4, 14, 1, Wd[1]); rc(x + 1, b - 8, 1, 2, Wd[4]); rc(x + 14, b - 8, 1, 2, Wd[2]); rc(x + 13, b - 3, 1, 4, Wd[1]);
    const wx = x + 7, wy = b - 3; for (let a = 0; a < 16; a++) { const an = a / 16 * TAU; px(round(wx + cos(an) * 2.6), round(wy + sin(an) * 2.6), a < 8 ? Wd[1] : Wd[2]); } K.line(wx - 1, wy, wx + 1, wy, Wd[3]); K.line(wx, wy - 1, wx, wy + 1, Wd[3]); px(wx, wy, I[4]);
  };

  if (lv === 2) {
    // ---- the market square: setts laid, a stone cross raised in the middle, stalls about it, a hand cart ----
    K.begin(64, 40); const by = 39, cx = 32;
    cobbles(0, by - 10, 64, 11);
    stall(0, by - 9, 22, 24, RED, CRM, (x, y) => { basket(x, y, 5, (bx, b) => heap(bx, b + 1, 5, APL)); cabbage(x + 6, y); carrots(x + 12, y); }, braids);
    stall(42, by - 9, 22, 24, BLU, CRM, (x, y) => { bolt(x, y, '#8c3c27'); bolt(x + 3, y, '#c9aa5c', 5); jug(x + 7, y); bowl(x + 12, y, HPAL.stone); }, lengths);
    cross(cx, by - 3);
    // a lamp on an iron arm off each stall's post, for trade after dark
    rc(22, by - 28, 3, 1, I[3]); K.lantern(22, by - 26); rc(39, by - 28, 3, 1, I[3]); K.lantern(39, by - 26);
    basket(4, by, 6, (bx, b) => heap(bx, b + 1, 6, ONI)); basket(11, by - 1, 5, (bx, b) => { for (let i = 0; i < 5; i++) px(bx + i, b + 1, i & 1 ? '#e0d4b8' : '#c9b998'); px(bx + 2, b, '#e0d4b8'); });
    K.barrel(21, by - 2); K.sack(17, by, HPAL.hay); cart(45, by); K.crate(38, by, 5); K.crate(39, by - 5, 4);
    o.door = cx; return;
  }

  // ---- the market hall: a floor of timber on open arches of dressed stone, stalls under the arches, a bell turret ----
  K.begin(66, 44); const by = 43, x0 = 3, w = 60, cx = 33, gy = by - 15, uy = gy - 10;
  hHiAshlar(K, x0, gy, w, 16); K.lit(x0, gy, w, 15);
  const arches = [x0 + 4, x0 + 18, x0 + 32, x0 + 46];
  arches.forEach((ax, i) => {
    hHiArch(K, ax, gy + 2, 10, 14, S, '#1d1622');
    if (i === 1 || i === 2) { rc(ax + 2, gy + 7, 6, 8, '#2a2433'); rc(ax, by - 1, 10, 2, S[2]); for (let x = ax; x < ax + 10; x += 3) px(x, by - 1, S[3]); return; }   // (the middle two are the way through)
    rc(ax, by - 4, 10, 1, Wd[5]); rc(ax, by - 3, 10, 4, Wd[2]); rc(ax, by - 3, 10, 1, Wd[3]); for (let x = ax + 2; x < ax + 10; x += 3) rc(x, by - 2, 1, 3, Wd[1]);
    if (i === 0) { heap(ax + 1, by - 5, 4, APL); cabbage(ax + 5, by - 5); } else { jug(ax + 1, by - 5); bolt(ax + 6, by - 5, '#4f6fa8', 5); }
    const [A, Z] = i === 0 ? [RED, CRM] : [BLU, CRM]; for (let k = -1; k < 11; k++) { const c = (((k + 1) / 3) | 0) & 1 ? A : Z; rc(ax + k, gy + 2, 1, 3, c[1]); px(ax + k, gy + 2, 'rgba(255,255,255,.3)'); px(ax + k, gy + 5, c[0]); if ((k + 1) % 3 !== 2) px(ax + k, gy + 6, c[0]); }
  });
  for (const ax of [x0 + 15, x0 + 43]) K.lantern(ax, gy + 6);
  // the floor above, jettied out over the arches: its timbers, its windows, the town's arms in the middle
  K.daub(x0 - 1, uy, w + 2, 10); const xs = K.frame(x0 - 1, uy, w + 2, 10, 6); K.lit(x0 - 1, uy, w + 2, 10);
  for (const i of [0, 1, 4, 5]) K.win(xs[i] + 3, uy + 3, 5, 4);
  K.shield(cx - 3, uy + 2, '#8c3c27', '#ffd35a');
  K.atop(() => K.sh(x0, gy, w, 2, .35)); for (let i = 0; i < 8; i++) rc(x0 + 1 + i * 8, gy - 1, 2, 2, B[1]);
  // a tiled roof, and on its ridge the bell turret: louvred, a bell in it, a little spire and a gilt ball
  K.roof(x0 - 3, uy - 9, w + 6, 10, 'tile', 6);
  { const tx = cx - 4, ty = uy - 14; rc(tx, ty, 9, 8, B[2]); rc(tx, ty, 1, 8, B[4]); rc(tx + 8, ty, 1, 8, B[1]); rc(tx + 2, ty + 1, 5, 5, '#120d16'); rc(tx + 3, ty + 2, 3, 2, '#c9a03a'); px(tx + 3, ty + 2, '#ffd35a'); rc(tx + 2, ty + 4, 5, 1, '#8a6a1e'); px(tx + 4, ty + 5, '#c9a03a');
    rc(tx - 1, ty + 7, 11, 1, B[1]); K.atop(() => K.sh(tx + 6, ty, 3, 7, .2)); for (let r = 0; r < 4; r++) rc(cx - r - 2, ty - 4 + r, r * 2 + 5, 1, T[r === 3 ? 1 : r === 0 ? 5 : 3 + (r & 1)]); px(cx, ty - 5, '#ffd35a'); px(cx - 1, ty - 4, '#c9a03a'); }
  rc(x0 - 1, uy - 13, 1, 13, Wd[4]); px(x0 - 1, uy - 14, '#ffd35a'); o.flag.push([x0 - 1, uy - 13]);
  o.door = cx;
};
// ---- the archery range ----
HDRAW.range = function (K, lv, o) {
  const { rc, px, ri } = K, Wd = HPAL.wood, S = HPAL.stone, I = HPAL.iron, C = HPAL.cloth, H = HPAL.hay, L = HPAL.leaf, B = HPAL.beam, D = HPAL.dirt;
  const RING = ['#ffd35a', '#d9534f', '#e0d4b8', '#35435c'], YEW = ['#6e4228', '#a8683a', '#c9935a', '#ecd2a0'], FTH = ['#e0d4b8', '#d9534f'];
  lv = max(1, min(3, lv | 0));
  // a painted face of rings, gold at its heart (r: its reach)
  const face = (cx, cy, r) => { for (let y = floor(cy - r) - 1; y <= ceil(cy + r); y++) for (let x = floor(cx - r) - 1; x <= ceil(cx + r); x++) { const d = hypot(x + .5 - cx, y + .5 - cy); if (d > r) continue; const f = d / r; px(x, y, f < .3 ? RING[0] : f < .55 ? RING[1] : f < .8 ? RING[2] : RING[3]); } };
  // a butt: a round boss of coiled straw, bound with cord, on two legs and a prop, its face painted in rings
  const butt = (cx, cy, r, b) => {
    K.line(cx + 1, cy, cx + 2, b, Wd[1]); K.line(cx - 2, cy + r - 2, cx - r + 1, b, Wd[3]); K.line(cx + 2, cy + r - 2, cx + r - 1, b, Wd[2]); rc(cx - r + 3, b - 3, 2 * r - 5, 1, Wd[2]);
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = sqrt(x * x + y * y); if (d > r + .35) continue; const k = (x + y) / r, a = round((atan2(y, x) + PI) / TAU * 16);
      px(cx + x, cy + y, a % 4 === 0 && d > r - 1.6 ? H[0] : H[min(4, max(0, 2 + (k < -.5 ? 1 : 0) - (k > .55 ? 1 : 0) - (d > r - .6 ? 1 : 0) + (k < -1 ? 1 : 0)))]); }
    face(cx + .5, cy + .5, r - 1.6);
  };
  // an arrow struck home: its shaft standing out towards the shooters, its feathers at the end
  const hit = (x, y) => { K.line(x - 1, y - 1, x - 3, y - 2, YEW[3]); px(x - 4, y - 3, FTH[0]); px(x - 4, y - 2, FTH[1]); px(x, y, '#2b1d16'); };
  // a bow standing on its foot: the stave bent like a D, two pixels thick and lit on its inner edge, its grip bound, the
  // string straight between its tips
  const bow = (x, b, h, bend = 4) => { for (let t = 0; t < h; t++) { const dx = round(sin(t / (h - 1) * PI) * bend); rc(x + dx, b - t, 2, 1, YEW[1]); px(x + dx, b - t, YEW[3]); } rc(x, b - h + 3, 1, h - 5, C[3]); rc(x + bend, b - (h >> 1), 2, 2, Wd[0]); px(x + bend, b - (h >> 1), Wd[2]); };
  // a quiver of leather on its strap, arrows in it
  const quiver = (x, b) => { for (let i = 0; i < 3; i++) { px(x + i, b - 9 - (i & 1), FTH[i & 1]); px(x + i, b - 8, YEW[3]); } rc(x, b - 7, 3, 8, Wd[3]); rc(x, b - 7, 1, 8, Wd[4]); rc(x + 2, b - 7, 1, 8, Wd[1]); rc(x, b - 7, 3, 1, Wd[1]); rc(x, b - 3, 3, 1, Wd[1]); K.line(x + 3, b - 7, x + 4, b - 2, C[1]); };
  // a sheaf of arrows: a bundle tied about its middle, its feathers fanned at the top, its heads at the foot
  const sheaf = (x, b) => { for (let i = 0; i < 5; i++) { rc(x + i, b - 9, 1, 9, YEW[2 + (i & 1)]); px(x + i, b, I[3]); px(x + i, b - 10 - (i & 1 ? 0 : 1), FTH[(i + 1) & 1]); px(x + i, b - 10 + (i & 1 ? 0 : 0), FTH[0]); } rc(x, b - 5, 5, 1, C[1]); px(x + 4, b - 5, Wd[0]); };
  // a bow stave, not yet strung: long, straight, pale on its belly and brown on its back
  const stave = (x, b, h, lean) => { K.line(x, b, x + lean, b - h + 1, YEW[3]); K.line(x + 1, b, x + lean + 1, b - h + 1, YEW[1]); };
  // the mark to shoot from: a stake with a rag tied to it, stones laid along the line
  const mark = (x, b) => { rc(x, b - 7, 1, 8, Wd[3]); px(x, b - 8, Wd[4]); rc(x + 1, b - 7, 3, 2, '#d9534f'); px(x + 3, b - 5, '#a93a2a'); for (let i = 0; i < 4; i++) px(x - 4 + i * 2, b - i + (i > 1 ? 1 : 0), '#e0d4b8'); };
  const tufts = (xs, b) => { for (const x of xs) K.tuft(x, b); };

  if (lv === 1) {
    // ---- two butts of straw on their stands, the mark to shoot from, a rack of bows and a quiver ----
    K.begin(58, 24); const by = 23;
    K.post(2, by, 12, Wd, 1); K.post(17, by, 12, Wd, 1); rc(1, by - 11, 18, 1, Wd[4]); rc(1, by - 10, 18, 1, Wd[1]); rc(2, by - 3, 16, 1, Wd[2]);
    bow(3, by, 16); bow(10, by, 15);
    quiver(18, by); mark(26, by);
    butt(38, by - 11, 6, by); butt(51, by - 11, 6, by);
    tufts([31, 45, 56], by); o.door = 24; return;
  }
  if (lv === 2) {
    // ---- the range: an open shed of posts and shingles to shoot from, three butts with arrows in them, a straw man ----
    K.begin(64, 28); const by = 27;
    // the shed: a floor of boards, a low boarded back with bows leant on it, a tub of arrows, a lamp on the tie beam;
    // open above the boards and at the sides
    K.board(0, by - 2, 22, 3);
    K.plank(2, by - 10, 18, 8); K.atop(() => K.sh(2, by - 10, 18, 8, .3)); rc(2, by - 11, 18, 1, Wd[4]); rc(2, by - 3, 18, 1, Wd[1]);
    bow(4, by - 3, 14, 3); bow(9, by - 3, 13, 3);
    K.barrel(13, by - 2); for (let i = 0; i < 3; i++) { px(14 + i * 2, by - 12, FTH[i & 1]); rc(14 + i * 2, by - 11, 1, 2, YEW[3]); }
    K.post(1, by - 1, 18, Wd, 2); K.post(19, by - 1, 18, Wd, 2); rc(1, by - 18, 20, 1, Wd[1]); K.line(3, by - 16, 5, by - 18, Wd[2]); K.line(18, by - 16, 16, by - 18, Wd[2]);
    K.roof(-1, by - 26, 24, 8, 'wood', 2); K.lantern(15, by - 17);
    // a straw man on his post, a ring painted on his chest, an arrow in it
    { const x = 26; rc(x, by - 20, 1, 21, Wd[3]); rc(x - 4, by - 14, 9, 1, Wd[3]); rc(x - 2, by - 15, 5, 9, H[2]); rc(x - 2, by - 15, 1, 9, H[3]); rc(x + 2, by - 15, 1, 9, H[1]); rc(x - 2, by - 10, 5, 1, C[1]);
      rc(x - 5, by - 15, 3, 2, H[2]); rc(x + 3, by - 15, 3, 2, H[1]); px(x - 5, by - 13, H[1]); px(x + 5, by - 13, H[0]);
      rc(x - 1, by - 19, 3, 4, C[4]); rc(x - 1, by - 19, 3, 1, C[5]); px(x - 1, by - 17, I[1]); px(x + 1, by - 17, I[1]); px(x, by - 15, C[2]);
      px(x, by - 12, '#d9534f'); px(x - 1, by - 12, '#e0d4b8'); px(x + 1, by - 12, '#e0d4b8'); px(x, by - 13, '#e0d4b8'); px(x, by - 11, '#e0d4b8'); hit(x, by - 12); }
    butt(37, by - 10, 5, by); butt(48, by - 10, 5, by); butt(58, by - 10, 5, by);
    hit(37, by - 11); hit(36, by - 8); hit(49, by - 9); hit(58, by - 12); hit(60, by - 9);
    tufts([31, 53], by); o.door = 10; return;
  }
  // ---- the longbow yard: the fletcher's hut of stone and slate, a sheaf of arrows and a bow stave at its door, a rack of
  // longbows, four marks on a turf bank, pennants over them ----
  K.begin(66, 36); const by = 35;
  // the hut: rubble walls, a slate roof, its chimney; a bow stave leant by the door, a sheaf of arrows under the window
  { const x0 = 2, w = 14;
    K.chim(x0 + 9, by - 27, 3, 8);
    K.stone(x0, by - 13, w, 14, S, true); K.lit(x0, by - 13, w, 14);
    K.door(x0 + 2, by - 11, 5, 11); K.win(x0 + 9, by - 10, 3, 4);
    K.roof(x0 - 2, by - 21, w + 4, 9, 'slate', 2); }
  stave(0, by, 16, 2); sheaf(14, by);
  // the rack of longbows
  K.post(18, by, 14, Wd, 1); K.post(29, by, 14, Wd, 1); rc(17, by - 13, 14, 1, Wd[4]); rc(17, by - 12, 14, 1, Wd[1]); rc(18, by - 3, 12, 1, Wd[2]); bow(19, by, 19, 3); bow(24, by, 18, 3);
  // the bank: turf on its top, earth in its face, the four marks pinned to it; pennants on poles over it
  rc(47, by - 32, 1, 22, Wd[4]); px(47, by - 33, '#ffd35a'); o.flag.push([47, by - 32]);
  for (let y = 0; y < 13; y++) { const ins = max(0, 3 - y); rc(31 + ins, by - 12 + y, 35 - ins, 1, y < 2 ? L[3] : D[y < 4 ? 3 : 2]); } for (let x = 32; x < 66; x += 2) px(x, by - 13, L[4]); K.lit(31, by - 12, 35, 13); for (let k = 0; k < 14; k++) px(32 + ri(0, 32), by - ri(0, 8), D[ri(1, 4)]);
  for (const fx of [34, 43, 52, 61]) face(fx, by - 6, 4);
  hit(34, by - 7); hit(44, by - 5); hit(52, by - 8); hit(61, by - 6);
  rc(31, by - 32, 1, 32, Wd[4]); px(31, by - 33, '#ffd35a'); o.flag.push([31, by - 32]);
  tufts([0, 64], by); o.door = 6;
};
// ---- the apothecary ----
HDRAW.apothecary = function (K, lv, o) {
  const { rc, px, ri } = K, Wd = HPAL.wood, S = HPAL.stone, I = HPAL.iron, C = HPAL.cloth, L = HPAL.leaf, D = HPAL.dirt, T = HPAL.tile, B = HPAL.beam, H = HPAL.hay;
  const LAV = ['#5a3e86', '#8a6ac0', '#b79be0'], SAGE = ['#4d6346', '#7f9a6e', '#a3b58c'], YEL = '#ffd35a', ORG = '#e8a23c', PNK = '#e88bd0', WHT = '#eee7cf', BLU = '#7a9ae0';
  const JAR = [['#2f5a2a', '#4f8c3c', '#9bcc68'], ['#8a4a14', '#e8a23c', '#ffd35a'], ['#6b1f1a', '#a93a2a', '#e8796f'], ['#283a66', '#4f6fa8', '#9bb8e8']];
  lv = max(1, min(3, lv | 0));
  // one herb, its root at (x, y): sage, lavender, mint, marigold, rosemary, chamomile, foxglove, borage
  const herb = (x, y, k) => {
    switch (k % 8) {
      case 0: rc(x, y - 1, 4, 2, SAGE[1]); rc(x + 1, y - 2, 2, 1, SAGE[1]); px(x, y - 1, SAGE[2]); px(x + 1, y - 2, SAGE[2]); px(x + 3, y, SAGE[0]); break;
      case 1: for (let i = 0; i < 3; i++) { rc(x + i, y - 2, 1, 3, SAGE[1]); rc(x + i, y - 4 - (i & 1), 1, 2, LAV[1 + (i === 1 ? 1 : 0)]); } break;
      case 2: rc(x, y - 2, 3, 3, L[4]); px(x + 1, y - 3, L[4]); px(x, y - 2, L[5]); px(x + 2, y, L[2]); break;
      case 3: rc(x, y - 1, 3, 2, L[2]); px(x + 1, y - 2, L[3]); px(x, y - 2, ORG); px(x + 2, y - 3, YEL); px(x + 1, y - 3, ORG); break;
      case 4: for (let i = 0; i < 3; i++) rc(x + i, y - 3 - (i & 1), 1, 4 + (i & 1), L[1 + (i & 1)]); px(x + 1, y - 5, L[3]); break;
      case 5: rc(x, y - 1, 3, 2, L[3]); px(x, y - 2, WHT); px(x + 2, y - 2, WHT); px(x + 1, y - 3, YEL); break;
      case 6: rc(x + 1, y - 5, 1, 6, L[2]); px(x, y - 3, PNK); px(x + 2, y - 4, PNK); px(x, y - 5, PNK); px(x + 1, y - 6, L[3]); rc(x, y - 1, 3, 2, L[2]); break;
      default: rc(x, y - 2, 3, 3, L[2]); px(x + 1, y - 3, L[3]); px(x, y - 3, BLU); px(x + 2, y - 2, BLU);
    }
  };
  // a raised bed: a box of planks with earth in it, herbs set in a row along it (ks: which)
  const bed = (x, y, w, ks) => {
    rc(x, y - 5, w, 1, Wd[2]); rc(x, y - 4, w, 2, D[2]); for (let i = 0; i < w; i += 2) px(x + ri(0, w - 1), y - 4 + ri(0, 1), D[3]);
    ks.forEach((k, i) => herb(x + 1 + i * 4, y - 3, k));
    rc(x, y - 2, w, 3, Wd[3]); rc(x, y - 2, w, 1, Wd[4]); rc(x, y, w, 1, Wd[1]); px(x, y - 2, Wd[5]); rc(x + w - 1, y - 1, 1, 2, Wd[1]); for (let i = 5; i < w - 1; i += 6) px(x + i, y - 1, Wd[2]);
  };
  // a bunch of herbs hung head down to dry: its string, the tie, the leaves spreading below, flowers at the tips
  const bunch = (x, y, k, n = 4) => { const c = [[L[2], L[3], L[4]], [SAGE[0], SAGE[1], LAV[1]], [L[1], L[2], YEL], [L[2], L[3], WHT]][k % 4]; px(x + 1, y, C[2]); px(x + 1, y + 1, C[4]); rc(x, y + 2, 3, n - 1, c[1]); px(x + 2, y + 2, c[0]); px(x, y + 2, c[1]); px(x + 1, y + n + 1, c[2]); px(x, y + n, c[2]); px(x + 2, y + n, c[2]); };
  // a bee skep on its stand: a dome of coiled straw, its little door
  const skep = (x, b) => { rc(x, b - 2, 9, 1, Wd[4]); rc(x + 1, b - 1, 1, 2, Wd[2]); rc(x + 7, b - 1, 1, 2, Wd[2]); for (let r = 0; r < 6; r++) { const hw = [1, 2, 3, 3, 4, 4][r]; rc(x + 4 - hw, b - 9 + r, hw * 2 + 1, 1, H[r % 2 ? 1 : 2]); px(x + 4 - hw, b - 9 + r, H[3]); px(x + 4 + hw, b - 9 + r, H[0]); } rc(x + 3, b - 4, 2, 1, '#1d1622'); };
  // a watering can of pewter: its body, a hoop of a handle over it, the long spout with the rose at its end
  const can = (x, b) => { rc(x, b - 3, 5, 4, I[3]); rc(x, b - 3, 1, 4, I[4]); rc(x + 4, b - 3, 1, 4, I[2]); rc(x, b - 3, 5, 1, I[5]); rc(x, b, 5, 1, I[1]);
    px(x + 1, b - 4, I[4]); px(x + 1, b - 5, I[4]); rc(x + 2, b - 6, 2, 1, I[4]); px(x + 4, b - 5, I[3]); K.line(x + 5, b - 1, x + 7, b - 4, I[3]); rc(x + 7, b - 5, 2, 2, I[4]); px(x + 8, b - 5, I[5]); };
  const pot = (x, b, P = T) => { rc(x, b - 2, 4, 3, P[3]); rc(x, b - 3, 4, 1, P[4]); px(x + 3, b - 2, P[2]); px(x + 3, b - 1, P[1]); px(x, b - 2, P[4]); };
  const jar = (x, b, c, h = 3) => { rc(x, b - h + 1, 2, h, c[1]); px(x, b - h + 1, c[2]); px(x + 1, b, c[0]); px(x, b - h, '#c9b998'); };
  const tufts = (xs, b) => { for (const x of xs) K.tuft(x, b); };

  if (lv === 1) {
    // ---- the herb garden: beds of planks in rows, a potting shed, a rack of bunches drying, a watering can ----
    K.begin(56, 30); const by = 29;
    K.plank(1, by - 13, 15, 13); K.lit(1, by - 13, 15, 13); K.door(3, by - 10, 6, 10); K.win(12, by - 9, 2, 3); K.roof(-1, by - 21, 19, 9, 'thatch', 2);
    K.line(11, by - 1, 14, by - 8, Wd[4]); rc(10, by - 1, 3, 2, I[3]);
    pot(15, by); pot(15, by - 3); pot(14, by - 6, HPAL.brick);
    // the drying rack: a pole on crossed legs at each end, bunches hung head down from it, the can set under it
    for (const rx of [20, 34]) { K.line(rx - 2, by, rx, by - 14, Wd[4]); K.line(rx + 2, by, rx, by - 14, Wd[2]); }
    rc(18, by - 15, 19, 1, Wd[4]); px(36, by - 15, Wd[2]);
    for (let i = 0; i < 3; i++) bunch(22 + i * 4, by - 14, i, 4 + (i & 1));
    can(24, by);
    bed(38, by - 8, 18, [1, 0, 3, 4]); bed(37, by, 19, [5, 2, 6, 0, 7]);
    tufts([0, 19, 31], by); o.door = 6; return;
  }
  if (lv === 2) {
    // ---- the apothecary's shop: timber and plaster on a stone footing, its window of bottles with the counter let down
    // below it, herbs drying under the eaves, the sign of the green bottle; beds of herbs beside it ----
    K.begin(60, 42); const by = 41, x0 = 2, w = 33, wy = by - 21;
    K.chim(x0 + w - 9, 1, 5, 12);
    K.stone(x0, by - 3, w, 4); K.daub(x0, wy, w, 18); K.lit(x0, wy, w, 21);
    rc(x0, wy, w, 2, B[2]); rc(x0, wy, w, 1, B[4]); rc(x0, by - 5, w, 2, B[1]); rc(x0, by - 5, w, 1, B[3]);
    for (const bx of [x0, x0 + 11, x0 + w - 2]) { rc(bx, wy, 2, 18, B[2]); rc(bx, wy, 1, 18, B[3]); }
    K.line(x0 + 2, wy + 7, x0 + 10, wy + 2, B[2]); K.line(x0 + w - 3, wy + 7, x0 + w - 11, wy + 2, B[2]);
    K.door(x0 + 3, by - 16, 7, 12);
    { const sx = x0 + 15, sy = wy + 8, sw = 12; K.win(sx, sy, sw, 6); rc(sx, sy, sw, 6, '#1b2231'); rc(sx, sy + 2, sw, 1, B[3]); rc(sx, sy + 5, sw, 1, B[3]); rc(sx + 6, sy, 1, 6, B[1]);
      for (let i = 0; i < 6; i++) { jar(sx + i * 2, sy + 1, JAR[(i + ri(0, 1)) % 4], 2); jar(sx + i * 2, sy + 4, JAR[(i + 2) % 4], 2 + (i & 1)); }
      rc(sx - 1, sy + 7, sw + 2, 2, Wd[4]); rc(sx - 1, sy + 7, sw + 2, 1, Wd[5]); px(sx, sy + 9, Wd[1]); px(sx + sw - 1, sy + 9, Wd[1]); pot(sx + 1, sy + 6); jar(sx + 7, sy + 6, JAR[0], 3); jar(sx + 10, sy + 6, JAR[1], 2); }
    K.roof(x0 - 3, wy - 12, w + 6, 13, 'tile', 4);
    for (let i = 0; i < 8; i++) bunch(x0 + 3 + i * 3 + (i > 2 ? 4 : 0), wy + 1, i, 3 + (i & 1));
    K.lantern(x0 + 11, by - 14);
    // the sign: an iron arm off the corner post, a board on two chains, and on it a green bottle
    rc(x0 + w - 1, wy + 2, 10, 1, I[3]); K.line(x0 + w - 1, wy + 5, x0 + w + 2, wy + 2, I[2]); px(x0 + w + 9, wy + 1, I[4]);
    { const gx = x0 + w + 1, gy = wy + 3; px(gx, gy, I[3]); px(gx + 6, gy, I[3]); rc(gx - 1, gy + 1, 9, 9, Wd[1]); rc(gx - 1, gy + 1, 9, 1, Wd[3]); rc(gx, gy + 2, 7, 7, '#e0d4b8');
      px(gx + 3, gy + 2, Wd[3]); px(gx + 3, gy + 3, '#2f5a2a'); rc(gx + 2, gy + 4, 3, 1, '#4f8c3c'); rc(gx + 1, gy + 5, 5, 3, '#4f8c3c'); px(gx + 2, gy + 5, '#9bcc68'); px(gx + 2, gy + 6, '#74b04e'); rc(gx + 2, gy + 8, 3, 1, '#2f5a2a'); px(gx + 5, gy + 7, '#2f5a2a'); }
    bed(x0 + w + 11, by - 8, 13, [6, 1, 3]); bed(x0 + w + 4, by, 21, [0, 5, 2, 4, 7]);
    tufts([0, 58], by); o.door = x0 + 6; return;
  }
  // ---- the stillroom: dressed stone and slate, a chimney; in the lean-to beside it the copper still over its furnace and
  // shelves of jars; the herb garden in front with a path through it to the door, a lantern ----
  K.begin(64, 46); const by = 45, x0 = 2, w = 32, fb = by - 5, wy = fb - 17;
  K.chim(x0 + 5, 1, 6, 14, HPAL.brick, true);
  hHiAshlar(K, x0, wy, w, 18); K.lit(x0, wy, w, 17);
  K.door(x0 + 13, fb - 12, 7, 12); hHiArch(K, x0 + 13, fb - 14, 7, 3, S, B[2]); rc(x0 + 13, fb - 13, 7, 1, B[3]);
  for (const wx of [x0 + 4, x0 + w - 9]) { K.win(wx, wy + 4, 5, 6); rc(wx, wy + 4, 5, 6, '#1b2231'); rc(wx, wy + 7, 5, 1, B[3]); for (let i = 0; i < 2; i++) { jar(wx + i * 3, wy + 6, JAR[(i + (wx & 1)) % 4], 2); jar(wx + i * 3 + 1, wy + 9, JAR[(i + 2) % 4], 2); } rc(wx - 1, wy + 2, 7, 1, S[5]); }
  K.roof(x0 - 3, wy - 14, w + 6, 15, 'slate', 5);
  K.lantern(x0 + 22, fb - 12);
  // the lean-to: its back wall, shelves of jars, the furnace, the copper pot and its head, the pipe down to the glass
  { const lx = x0 + w, lw = 64 - lx - 1, ly = fb - 16;
    K.stone(lx, ly, lw, 17); K.atop(() => K.sh(lx, ly, lw, 17, .35));
    for (const sy of [ly + 5, ly + 10]) { rc(lx + 15, sy, lw - 17, 1, Wd[4]); rc(lx + 15, sy + 1, lw - 17, 1, Wd[1]); for (let i = 0; i < 5; i++) jar(lx + 15 + i * 2, sy - 1, JAR[(i + sy) % 4], 2 + ((i + sy) & 1)); }
    K.brick(lx + 2, fb - 6, 10, 7); rc(lx + 1, fb - 7, 12, 1, HPAL.brick[4]); rc(lx + 5, fb - 4, 4, 3, '#1a0f0c'); rc(lx + 5, fb - 2, 4, 1, '#ff7a2a'); px(lx + 6, fb - 3, '#ffd35a'); o.glow.push([lx + 7, fb - 2, 12, 'coal']);
    const cx = lx + 7;
    for (let y = 0; y < 5; y++) { const hw = [2, 3, 3, 3, 2][y]; rc(cx - hw, fb - 12 + y, hw * 2 + 1, 1, T[3]); px(cx - hw, fb - 12 + y, T[5]); px(cx + hw, fb - 12 + y, T[1]); } rc(cx - 3, fb - 10, 7, 1, T[2]); px(cx - 1, fb - 11, T[5]);
    rc(cx - 1, fb - 14, 3, 2, T[3]); px(cx - 1, fb - 14, T[5]); px(cx, fb - 15, T[2]);
    K.line(cx + 2, fb - 14, cx + 8, fb - 9, T[2]); K.line(cx + 2, fb - 15, cx + 8, fb - 10, T[4]);
    rc(cx + 7, fb - 8, 4, 4, '#4f8c3c'); px(cx + 7, fb - 8, '#9bcc68'); px(cx + 10, fb - 5, '#2f5a2a'); rc(cx + 6, fb - 4, 6, 1, Wd[4]); rc(cx + 7, fb - 3, 1, 3, Wd[1]); rc(cx + 10, fb - 3, 1, 3, Wd[1]);
    K.roof(lx - 1, ly - 7, lw + 2, 8, 'slate', 0); K.post(lx + lw - 2, fb, 16, Wd, 2); }
  // the garden before it all: beds either side of the path to the door
  rc(x0 + 11, fb + 1, 11, 4, S[3]); for (let x = x0 + 11; x < x0 + 22; x += 3) { px(x, fb + 2, S[1]); px(x + 1, fb + 4, S[1]); } rc(x0 + 11, fb + 1, 11, 1, S[4]);
  bed(0, by, 13, [1, 3, 6]); bed(x0 + 21, by, 14, [0, 5, 1]); bed(x0 + 37, by, 12, [2, 5, 3]); skep(53, by);
  o.door = x0 + 16;
};
