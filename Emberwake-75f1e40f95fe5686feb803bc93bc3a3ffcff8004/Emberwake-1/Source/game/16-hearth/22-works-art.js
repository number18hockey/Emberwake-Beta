// ============================================================
//  THE HEARTH: pictures for the works (2-art.js has the kit and the older buildings).
//    the mine        a prospect pit, an adit in the hill, a deep shaft under its wheel, a great mine with its engine house
//    the sawmill     a saw pit on trestles, an open shed with its sash saw, a mill with a water wheel
//    the stoneworks  a mason's bench, a lodge with an open bay, a cutting yard with a treadwheel crane
//    the council     a moot hall, a council hall with its bell, a guildhall with a spire, the high seat with its crystal
//    the fire        past a beacon: a great bowl on a dais, braziers, a crown of gilt iron, and last a sun behind it
//  A building raised past the last of its own pictures keeps its look and shows its rank (hGrow): a pennant at its
//  peak, lamps at its door, a gilded ridge. And the little pictures of the new goods, for the bar and the arms.
// ============================================================
// the level of the last picture each kind has of its own: past it, hGrow shows the rest
const HTOP = { house: 3, store: 3, lumber: 2, mason: 2, forge: 3, barracks: 3, tower: 3, healer: 1, tavern: 1, kennel: 3, mine: 4, sawmill: 3, stoneworks: 3, council: 4 };
function hGrow(K, o, n) {
  const w0 = K.W, h0 = K.H, old = K.cv, pad = 5, top = 15, d = K.g.getImageData(0, 0, w0, h0).data, tops = [];
  for (let x = 0; x < w0; x++) { let y = 0; while (y < h0 && d[(y * w0 + x) * 4 + 3] <= 40) y++; tops.push(y); }
  // the peak: the highest point, the nearest the middle of all that are as high
  let pk = w0 >> 1; for (let x = 0; x < w0; x++) if (tops[x] < tops[pk] || (tops[x] === tops[pk] && abs(x - (w0 >> 1)) < abs(pk - (w0 >> 1)))) pk = x;
  K.begin(w0 + pad * 2, h0 + top); K.g.drawImage(old, pad, top);
  for (const k of ['win', 'glow', 'smoke', 'flag', 'fire']) for (const p of o[k]) { p[0] += pad; p[1] += top; }
  o.door = (o.door || (w0 >> 1)) + pad;
  const by = K.H - 1, X = pk + pad, Y = tops[pk] + top;
  if (Y > top && Y < K.H) { K.rc(X, Y - 12, 1, 12, HPAL.wood[4]); K.px(X, Y - 13, '#ffd35a'); o.flag.push([X, Y - 12]); }
  if (n >= 2) for (const lx of [1, K.W - 3]) { K.rc(lx + 1, by - 12, 1, 12, HPAL.iron[3]); K.rc(lx, by, 3, 1, HPAL.stone[3]); K.lantern(lx, by - 16); }
  if (n >= 1) for (let x = round(w0 * .18); x < round(w0 * .82); x++) if (tops[x] < h0 - 6 && abs(tops[x] - tops[pk]) < 10) { K.px(x + pad, tops[x] + top, n >= 2 ? '#ffd35a' : '#c9a03a'); if (n >= 3) K.px(x + pad, tops[x] + top + 1, '#8a6a1e'); }
}
Object.assign(HDRAW, {
  // ---- the mine ----
  mine(K, lv, o) {
    const { rc, px, ri } = K, S = HPAL.stone, Wd = HPAL.wood, I = HPAL.iron, ORE = ['#4e3328', '#8a5a44', '#b07a5e', '#d0937a', '#e6b48a'];
    const heap = (x, y, w, h) => { for (let r = 0; r < h; r++) { const hw = max(1, round((w / 2) * (r + 1) / h)); for (let xx = -hw; xx <= hw; xx++) px(x + xx, y - h + 1 + r, hh(x + xx, r, 13) < .22 ? ORE[3] : xx < -hw * .3 ? S[4] : xx > hw * .4 ? S[1] : S[2 + (hh(xx, r, 7) < .4 ? 1 : 0)]); } for (let k = 0; k < w; k++) px(x - (w >> 1) + ri(1, w - 2), y - ri(0, max(0, h - 2)), ORE[ri(2, 4)]); };
    const cart = (x, y) => { rc(x, y - 6, 10, 4, I[2]); rc(x, y - 6, 10, 1, I[4]); rc(x + 1, y - 4, 8, 1, I[1]); for (const wx of [x + 1, x + 7]) { rc(wx, y - 2, 2, 2, I[1]); px(wx, y - 2, I[4]); } for (let i = 0; i < 4; i++) px(x + 1 + i * 2 + (i & 1), y - 7, ORE[2 + (i & 1)]); px(x + 4, y - 8, ORE[4]); px(x + 5, y - 7, ORE[3]); };
    const rails = (x0, x1, y) => { for (let x = x0; x < x1; x += 3) rc(x, y, 2, 1, Wd[2]); rc(x0, y - 1, x1 - x0, 1, I[3]); };
    if (lv <= 1) {
      // a pit and the windlass over it, the spoil heaped beside, a pick left standing in the heap
      K.begin(54, 30); const by = 29;
      rc(5, by - 5, 24, 5, HPAL.dirt[2]); rc(7, by - 4, 20, 3, '#120d10'); rc(7, by - 4, 20, 1, HPAL.dirt[1]); for (let i = 0; i < 9; i++) px(6 + ri(0, 22), by - 5, HPAL.dirt[ri(3, 5)]);
      K.post(8, by - 3, 14, Wd, 2); K.post(25, by - 3, 14, Wd, 2); rc(8, by - 17, 19, 2, Wd[3]); rc(8, by - 17, 19, 1, Wd[5]); rc(17, by - 15, 1, 11, HPAL.cloth[3]); rc(15, by - 6, 5, 3, Wd[2]); rc(15, by - 6, 5, 1, I[3]);
      K.line(27, by - 16, 30, by - 19, Wd[4]); px(30, by - 20, Wd[5]);
      heap(42, by, 20, 9); K.line(35, by - 1, 39, by - 13, Wd[4]); rc(37, by - 14, 5, 2, I[4]); px(37, by - 14, I[5]); px(41, by - 13, I[3]);
      K.tuft(0, by); K.tuft(51, by); o.door = 17; return;
    }
    const W = lv >= 4 ? 64 : 58, H = lv >= 3 ? 48 : 40; K.begin(W, H); const by = H - 1, mx = lv >= 4 ? 30 : 20, ht = 22;
    if (lv >= 4) {   // the engine house: dressed stone, a tall chimney, the boiler's glow at its door
      const ex = 1, ew = 15, ey = by - 18; K.stone(ex, ey, ew, 19, S, true); K.lit(ex, ey, ew, 18); K.roof(ex - 1, ey - 7, ew + 2, 8, 'slate', 3); K.chim(ex + 2, ey - 22, 4, 16, HPAL.brick, true);
      rc(ex + 5, by - 8, 6, 8, '#140c0c'); rc(ex + 6, by - 3, 4, 2, '#ff7a2a'); px(ex + 7, by - 4, '#ffd35a'); o.glow.push([ex + 8, by - 3, 14, 'coal']); K.win(ex + 9, ey + 4, 3, 4);
    }
    // the hill: rock heaped against the sky, grass on its back, the adit cut into it
    for (let r = 0; r < ht; r++) { const y = by - ht + 1 + r, half = round(19 * min(1, .3 + .7 * sin((r + 1) / ht * PI / 2))); for (let xx = -half; xx <= half; xx++) { const t = hh(mx + xx, y >> 1, 41); px(mx + xx, y, xx < -half * .45 ? S[t < .5 ? 4 : 3] : xx > half * .5 ? S[t < .5 ? 1 : 2] : S[t < .2 ? 4 : t < .7 ? 3 : 2]); } }
    for (let i = 0; i < 10; i++) K.tuft(mx - 14 + ri(0, 26), by - ht + 2 + ri(0, 3));
    K.atop(() => { for (let k = 0; k < 18; k++) { const x = mx - 16 + ri(0, 32), y = by - ri(2, ht - 3); px(x, y, ORE[ri(2, 4)]); } });
    rc(mx - 5, by - 13, 11, 14, '#0e0b14'); rc(mx - 4, by - 12, 9, 2, '#1d1622');
    K.post(mx - 6, by, 14, Wd, 2); K.post(mx + 5, by, 14, Wd, 2); rc(mx - 7, by - 15, 15, 3, Wd[3]); rc(mx - 7, by - 15, 15, 1, Wd[5]); rc(mx - 7, by - 13, 15, 1, Wd[1]);
    K.lantern(mx + 8, by - 13);
    rails(mx - 3, W - 2, by); cart(mx + 9, by - 1);
    if (lv >= 3) {   // the shaft: a timber headframe, the wheel at its top, the rope down into the dark
      const fx = W - 13; K.line(fx - 8, by, fx - 2, by - 34, Wd[3], 2); K.line(fx + 8, by, fx + 2, by - 34, Wd[2], 2); rc(fx - 6, by - 18, 13, 2, Wd[3]); rc(fx - 6, by - 18, 13, 1, Wd[5]); rc(fx - 4, by - 30, 9, 1, Wd[4]);
      for (let a = 0; a < 28; a++) { const an = a / 28 * TAU; px(round(fx + cos(an) * 5), round(by - 39 + sin(an) * 5), a < 14 ? I[3] : I[4]); }
      K.line(fx - 4, by - 39, fx + 4, by - 39, I[2]); K.line(fx, by - 43, fx, by - 35, I[2]); px(fx, by - 39, I[5]); rc(fx + 5, by - 38, 1, 34, HPAL.cloth[3]);
      rc(fx + 1, by - 3, 9, 3, '#0e0b14'); rc(fx, by - 4, 11, 1, S[4]); rc(fx + 4, by - 6, 3, 3, Wd[2]); rc(fx + 4, by - 6, 3, 1, I[3]);
      heap(fx - 2, by, 12, 6);
    } else heap(W - 10, by, 16, 8);
    if (lv >= 4) cart(mx + 21, by - 1);
    K.tuft(mx - 18, by); o.door = mx;
  },
  // ---- the sawmill ----
  sawmill(K, lv, o) {
    const { rc, px, ri } = K, Wd = HPAL.wood, I = HPAL.iron, PL = ['#8a6644', '#b98a55', '#d9a066', '#f2c57c'];
    const planks = (x, y, w, n) => { for (let i = 0; i < n; i++) { const yy = y - i * 2, ins = i & 1 ? 1 : 0; rc(x + ins, yy - 1, w - ins, 2, PL[1 + (i & 1)]); rc(x + ins, yy - 1, w - ins, 1, PL[3]); px(x + ins, yy, PL[0]); } };
    const dust = (x, w, y) => { for (let k = 0; k < w; k++) px(x + ri(0, w - 1), y - ri(0, 1), PL[ri(1, 3)]); };
    const log = (x, y, w) => { rc(x, y - 3, w, 4, Wd[2]); rc(x, y - 3, w, 1, Wd[4]); rc(x, y - 2, w, 1, Wd[3]); rc(x, y, w, 1, Wd[0]); for (const ex of [x, x + w - 2]) { rc(ex, y - 3, 2, 4, PL[2]); px(ex + (ex === x ? 1 : 0), y - 2, Wd[3]); } };
    if (lv <= 1) {
      // a log on two trestles, the long saw standing in the cut, planks stacked, sawdust under it all
      K.begin(54, 30); const by = 29;
      for (const tx of [10, 30]) { K.line(tx - 3, by, tx + 3, by - 9, Wd[2]); K.line(tx + 3, by, tx - 3, by - 9, Wd[3]); }
      log(3, by - 9, 36); dust(12, 20, by);
      rc(20, by - 24, 1, 17, I[4]); for (let y = by - 23; y < by - 7; y += 2) px(21, y, I[3]); rc(18, by - 25, 6, 1, Wd[4]); rc(18, by - 7, 6, 1, Wd[4]); px(20, by - 24, I[5]);
      planks(41, by, 12, 4); K.tuft(0, by); o.door = 21; return;
    }
    if (lv === 2) {
      // the shed: posts and a shingled roof over the sash saw and its carriage
      K.begin(58, 42); const by = 41;
      K.plank(5, by - 15, 46, 14); K.lit(5, by - 15, 46, 14); K.post(4, by, 25, Wd, 2); K.post(27, by, 27, Wd, 2); K.post(50, by, 25, Wd, 2); K.roof(0, by - 39, 56, 13, 'wood', 3);
      rc(21, by - 25, 2, 23, Wd[3]); rc(21, by - 25, 1, 23, Wd[4]); rc(31, by - 25, 2, 23, Wd[3]); rc(21, by - 26, 12, 2, Wd[4]); rc(26, by - 24, 1, 15, I[4]); rc(27, by - 24, 1, 15, I[2]);
      rc(7, by - 6, 40, 2, Wd[3]); rc(7, by - 6, 40, 1, Wd[5]); for (const lx of [8, 45]) rc(lx, by - 4, 1, 4, Wd[1]); log(9, by - 7, 34);
      planks(44, by, 13, 5); K.logpile(0, by, 2, 2); dust(14, 26, by); K.lantern(30, by - 22); o.door = 26; return;
    }
    // the water mill: plank walls, a wheel on its race, the planks stacked under the eave
    K.begin(64, 50); const by = 49, x0 = 18, w = 40, wallH = 20, wy = by - wallH;
    // the race and the wheel
    rc(0, by - 3, 18, 4, '#2c4b66'); for (let i = 0; i < 9; i++) px(ri(0, 17), by - ri(0, 3), ['#5f8fb0', '#b9d8ee'][ri(0, 1)]);
    { const cx = 10, cy = by - 14, R = 11; for (let a = 0; a < 64; a++) { const an = a / 64 * TAU; px(round(cx + cos(an) * R), round(cy + sin(an) * R), Wd[a < 32 ? 2 : 3]); px(round(cx + cos(an) * (R - 1)), round(cy + sin(an) * (R - 1)), Wd[1]); }
      for (let s = 0; s < 8; s++) { const an = s / 8 * TAU; K.line(cx, cy, round(cx + cos(an) * (R - 1)), round(cy + sin(an) * (R - 1)), Wd[3]); rc(round(cx + cos(an) * R) - 1, round(cy + sin(an) * R) - 1, 3, 3, Wd[4]); }
      rc(cx - 1, cy - 1, 3, 3, I[3]); px(cx, cy, I[5]); for (let k = 0; k < 6; k++) px(cx - 6 + ri(0, 12), by - 3 - ri(0, 2), '#dff1fb'); }
    K.stone(x0, by - 4, w, 5); K.plank(x0, wy, w, wallH - 3); K.lit(x0, wy, w, wallH);
    K.gable(x0 + (w >> 1), wy - 18, w + 2, 18, (x, y, ww) => { for (let i = 0; i < ww; i++) px(x + i, y, Wd[(x + i) % 4 === 0 ? 1 : 2 + ((x + i) % 3 === 1 ? 1 : 0)]); }, 'wood');
    rc(x0 + 14, by - 15, 13, 15, '#1d1622'); rc(x0 + 13, by - 16, 15, 2, Wd[4]); rc(x0 + 15, by - 9, 11, 2, Wd[3]); rc(x0 + 20, by - 15, 1, 6, I[4]);
    K.win(x0 + 4, wy + 5, 4, 5); K.win(x0 + w - 8, wy + 5, 4, 5); rc(x0 + (w >> 1) - 3, wy - 10, 6, 6, Wd[1]); rc(x0 + (w >> 1) - 2, wy - 9, 4, 5, '#15101a');
    planks(x0 + w - 13, by, 13, 4); K.lantern(x0 + 11, by - 14); K.tuft(62, by); o.door = x0 + 20;
  },
  // ---- the stoneworks ----
  stoneworks(K, lv, o) {
    const { rc, px, ri } = K, S = HPAL.stone, Wd = HPAL.wood, I = HPAL.iron, B = ['#6f6650', '#9a8f78', '#c9bfa6', '#e6dcc4', '#f4ecd8', '#fff8e6'];
    const blk = (x, y, w, h) => { rc(x, y - h + 1, w, h, B[3]); rc(x, y - h + 1, w, 1, B[5]); rc(x, y - h + 1, 1, h, B[4]); rc(x + w - 1, y - h + 2, 1, h - 1, B[1]); rc(x + 1, y, w - 1, 1, B[1]); };
    const stack = (x, y, n) => { for (let r = 0; r < n; r++) for (let i = 0; i < n - r; i++) blk(x + i * 6 + r * 3, y - r * 5, 6, 5); };
    const bench = (x, y) => { K.stone(x, y - 6, 12, 7, S); rc(x - 1, y - 7, 14, 2, S[4]); rc(x - 1, y - 7, 14, 1, S[5]); blk(x + 2, y - 8, 8, 5); rc(x + 11, y - 10, 1, 3, Wd[4]); rc(x + 10, y - 12, 3, 2, Wd[3]); px(x + 1, y - 9, I[4]); px(x + 1, y - 10, I[4]); };
    const dust = (x, w, y) => { for (let k = 0; k < w; k++) px(x + ri(0, w - 1), y - ri(0, 1), B[ri(2, 5)]); };
    if (lv <= 1) {
      K.begin(52, 28); const by = 27; K.post(3, by, 20); K.post(24, by, 18); K.awning(1, by - 22, 26, 4, '#6d6c7a', '#8c8b97');
      bench(6, by); stack(30, by, 3); blk(44, by, 6, 4); dust(4, 22, by); rc(28, by - 18, 9, 7, Wd[3]); rc(29, by - 17, 7, 5, Wd[4]); K.line(29, by - 13, 35, by - 17, Wd[1]);
      K.tuft(0, by); o.door = 12; return;
    }
    const W = lv >= 3 ? 64 : 58, H = lv >= 3 ? 48 : 42; K.begin(W, H); const by = H - 1, x0 = 3, w = 32, wallH = 18, wy = by - wallH;
    // the lodge: its own squared stone, a deep open bay, a slate roof
    for (let y = wy; y <= by; y++) for (let x = x0; x < x0 + w; x++) { const row = ((y - wy) / 4) | 0, off = row & 1 ? 3 : 0; px(x, y, (y - wy) % 4 === 3 || (x - x0 + off) % 7 === 6 ? B[1] : (y - wy) % 4 === 0 ? B[4] : B[3 - (hh((x + off) / 7 | 0, row, 3) < .25 ? 1 : 0)]); }
    K.lit(x0, wy, w, wallH); rc(x0 + 6, by - 12, 18, 12, '#1d1622'); rc(x0 + 5, by - 13, 20, 1, B[5]); rc(x0 + 5, by - 12, 1, 12, B[4]); rc(x0 + 24, by - 12, 1, 12, B[1]);
    bench(x0 + 9, by); K.roof(x0 - 3, wy - 13, w + 6, 14, 'slate', 4); K.chim(x0 + w - 7, wy - 19, 4, 9);
    stack(x0 + w + 3, by, 3); dust(x0 + 4, 30, by); K.lantern(x0 + 2, by - 15);
    if (lv >= 3) {   // the cutting yard: a treadwheel crane lifting a column drum, a half-made figure on its plinth
      const cx = W - 9; for (let a = 0; a < 40; a++) { const an = a / 40 * TAU; px(round(cx + cos(an) * 6), round(by - 8 + sin(an) * 6), Wd[a < 20 ? 3 : 2]); } K.line(cx - 6, by - 8, cx + 6, by - 8, Wd[2]); K.line(cx, by - 14, cx, by - 2, Wd[2]);
      K.line(cx - 4, by - 2, cx - 8, by - 40, Wd[3], 2); rc(cx - 22, by - 42, 16, 2, Wd[4]); rc(cx - 21, by - 40, 1, 14, HPAL.cloth[3]);
      { const dx = cx - 25; rc(dx, by - 26, 9, 6, B[3]); rc(dx, by - 26, 9, 1, B[5]); rc(dx, by - 21, 9, 1, B[1]); for (let i = 1; i < 9; i += 2) rc(dx + i, by - 25, 1, 4, B[2]); }
      { const fx = x0 + w + 10; K.stone(fx, by - 4, 8, 5, S); rc(fx + 2, by - 14, 4, 10, B[3]); rc(fx + 2, by - 14, 1, 10, B[4]); rc(fx + 3, by - 17, 2, 3, B[4]); px(fx + 1, by - 11, B[2]); px(fx + 6, by - 11, B[2]); }
    }
    K.tuft(W - 3, by); o.door = x0 + 15;
  },
  // ---- the council ----
  council(K, lv, o) {
    const { rc, px } = K, S = HPAL.stone, Wd = HPAL.wood, B = HPAL.beam, gold = '#c9a03a', GOLD = '#ffd35a', red = '#8c3c27';
    const banner = (x, y, h, col) => { rc(x, y, 5, h, col); rc(x, y, 5, 1, gold); rc(x + 1, y + 1, 1, h - 1, 'rgba(255,255,255,.18)'); rc(x + 2, y + 3, 1, 3, gold); px(x + 1, y + 4, gold); px(x + 3, y + 4, gold); px(x, y + h, col); px(x + 4, y + h, col); px(x + 2, y + h + 1, col); };
    const seal = (sx, sy, r) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = x * x + y * y; if (d <= r * r) px(sx + x, sy + y, d > (r - 1) * (r - 1) ? gold : '#e9dcc0'); } px(sx, sy, B[1]); px(sx, sy - 1, B[1]); px(sx + 1, sy, B[1]); };
    if (lv <= 1) {
      // the moot hall: a long house of logs, its gable to the street, carved posts at the door, the town's banners
      K.begin(64, 62); const by = 61, x0 = 6, w = 52, wallH = 18, wy = by - wallH, cx = x0 + (w >> 1);
      K.stone(x0, by - 3, w, 4); K.logs(x0, wy, w, wallH - 3); K.lit(x0, wy, w, wallH);
      K.gable(cx, wy - 24, w + 2, 24, (x, y, ww) => { for (let i = 0; i < ww; i++) px(x + i, y, Wd[(x + i) % 5 === 0 ? 1 : 2 + ((x + i) % 3 === 1 ? 1 : 0)]); }, 'wood');
      K.line(cx - 5, wy - 32, cx + 2, wy - 25, Wd[4]); K.line(cx + 5, wy - 32, cx - 2, wy - 25, Wd[4]); px(cx - 5, wy - 33, gold); px(cx + 5, wy - 33, gold);
      seal(cx, wy - 10, 3);
      K.door(cx - 6, by - 15, 12, 15, { two: true });
      for (const s of [-1, 1]) { const p0 = cx + s * 10 - (s > 0 ? 1 : 0); K.post(p0, by, 20, Wd, 2); for (let y = by - 18; y < by - 2; y += 4) px(p0, y, Wd[5]); px(p0 + 1, by - 19, gold); }
      rc(cx - 12, by - 21, 24, 3, Wd[3]); rc(cx - 12, by - 21, 24, 1, Wd[5]); for (let i = 0; i < 6; i++) px(cx - 10 + i * 4, by - 20, gold);
      banner(x0 + 4, wy + 3, 9, red); banner(x0 + w - 9, wy + 3, 9, red);
      K.lantern(cx - 15, by - 13); K.lantern(cx + 13, by - 13);
      rc(cx, wy - 44, 1, 12, Wd[4]); o.flag.push([cx, wy - 44]); K.tuft(0, by); K.tuft(60, by); o.door = cx; return;
    }
    if (lv === 2) {
      // the council hall: a stone ground floor, a timber floor above it with the town's seal, a bell at the ridge
      K.begin(66, 84); const by = 83, x0 = 5, w = 56, gH = 20, uH = 15, gy = by - gH, uy = gy - uH, cx = x0 + (w >> 1);
      K.stone(x0, gy, w, gH + 1, S, true); K.lit(x0, gy, w, gH);
      K.door(cx - 6, by - 16, 12, 16, { two: true }); rc(cx - 8, by - 18, 16, 2, S[5]); rc(cx - 1, by - 20, 3, 3, S[5]); px(cx, by - 19, gold);
      for (const s of [-1, 1]) for (const k of [14, 23]) K.win(cx + s * k - 2, gy + 6, 4, 7);
      K.daub(x0 - 1, uy, w + 2, uH); const xs = K.frame(x0 - 1, uy, w + 2, uH, 6); for (const i of [0, 1, 4, 5]) K.win(xs[i] + 3, uy + 4, 4, 6, { shut: '#35435c' });
      seal(cx, uy + 7, 4); K.lit(x0 - 1, uy, w + 2, uH); K.atop(() => K.sh(x0, gy, w, 2, .35));
      K.roof(x0 - 4, uy - 18, w + 8, 19, 'slate', 6);
      { const bx = cx - 4, bt = uy - 30; K.stone(bx, bt, 9, 13, S); rc(bx + 2, bt + 3, 5, 6, '#120d1f'); rc(bx + 3, bt + 4, 3, 3, gold); px(bx + 4, bt + 7, '#8a6a1e'); for (let r = 0; r < 4; r++) rc(bx - 1 + r, bt - 1 - r, 11 - r * 2, 1, HPAL.slate[r === 0 ? 2 : 3]); rc(cx, bt - 16, 1, 12, Wd[4]); o.flag.push([cx, bt - 16]); }
      banner(x0 + 2, gy + 3, 9, red); banner(x0 + w - 7, gy + 3, 9, red); K.lantern(cx - 10, by - 13); K.lantern(cx + 8, by - 13);
      K.barrel(x0 + w - 3, by); K.tuft(0, by); o.door = cx; return;
    }
    // the guildhall: stone, buttressed, tall arched windows, a rose in its gable, a tower with a spire. The high seat
    // gilds it all and sets a crystal burning at the top of the spire
    const hi = lv >= 4; K.begin(70, 100); const by = 99, x0 = 4, w = 50, wallH = 34, wy = by - wallH, cx = x0 + (w >> 1);
    K.stone(x0, wy, w, wallH + 1, S, true); K.lit(x0, wy, w, wallH);
    K.gable(cx, wy - 26, w + 2, 26, (x, y, ww) => { for (let i = 0; i < ww; i++) { const X = x + i, cy = y >> 2, off = cy & 1 ? 3 : 0; px(X, y, y % 4 === 3 || (X + off) % 6 === 5 ? S[1] : y % 4 === 0 ? S[4] : S[2 + (hh((X + off) / 6 | 0, cy, 5) < .3 ? 1 : 0)]); } }, 'slate');
    { const sx = cx, sy = wy - 11; for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = x * x + y * y; if (d <= 16) px(sx + x, sy + y, d > 9 ? (hi ? GOLD : gold) : '#1b2231'); } rc(sx - 3, sy, 7, 1, B[2]); rc(sx, sy - 3, 1, 7, B[2]); px(sx - 2, sy - 2, '#627896'); o.win.push([sx - 3, sy - 3, 7, 7]); }
    for (const bx of [x0 - 1, x0 + w - 4]) { K.stone(bx, wy + 6, 5, wallH - 5, S, true); rc(bx, wy + 6, 5, 1, S[5]); }
    for (let r = 0; r < 4; r++) rc(cx - 7 + r, by - 18 - r, 14 - r * 2, 1, S[5]); K.door(cx - 6, by - 17, 12, 17, { two: true });
    for (const s of [-1, 1]) for (const k of [11, 19]) { const wx = cx + s * k - 2; K.win(wx, wy + 9, 4, 13); rc(wx, wy + 8, 4, 1, B[1]); rc(wx + 1, wy + 7, 2, 1, B[1]); }
    banner(cx - 4 - 12, by - 30, 11, hi ? '#35435c' : red); banner(cx + 12, by - 30, 11, hi ? '#35435c' : red);
    { const tx = x0 + w + 1, tw = 13, ty = by - 64; K.stone(tx, ty, tw, by - ty + 1, S, true); K.lit(tx, ty, tw, by - ty);
      K.win(tx + 5, ty + 30, 3, 7); K.win(tx + 5, ty + 44, 3, 7); rc(tx + 3, ty + 6, 7, 9, '#120d1f'); rc(tx + 5, ty + 9, 3, 4, gold); px(tx + 6, ty + 13, '#8a6a1e'); rc(tx - 1, ty + 3, tw + 2, 1, S[5]);
      for (let r = 0; r < 22; r++) { const hw = round((r + 1) * 7.5 / 22); rc(tx + 6 - hw, ty - 22 + r, hw * 2 + 1, 1, HPAL.slate[r % 3 === 2 ? 2 : 3]); px(tx + 6 - hw, ty - 22 + r, hi ? GOLD : HPAL.slate[4]); if (hi) px(tx + 6 + hw, ty - 22 + r, gold); }
      if (hi) { rc(tx + 5, ty - 27, 3, 5, '#9a6be0'); px(tx + 6, ty - 28, '#f3e8ff'); px(tx + 5, ty - 26, '#c79bff'); o.glow.push([tx + 6, ty - 25, 22, 'lamp']); rc(tx + 6, ty - 22, 1, 1, GOLD); }
      else { rc(tx + 6, ty - 32, 1, 11, Wd[4]); o.flag.push([tx + 6, ty - 32]); } }
    K.lantern(cx - 10, by - 14); K.lantern(cx + 8, by - 14); K.ivy(x0, by - 22, 8, 22); K.tuft(0, by); o.door = cx;
    if (hi) { rc(cx, wy - 42, 1, 12, Wd[4]); o.flag.push([cx, wy - 42]); for (let i = 0; i < 5; i++) px(cx - 8 + i * 4, by - 19, GOLD); }
  }
});
// ---- the fields fenced, then watered; the well under a slate roof with a pump ----
{
  const farm0 = HDRAW.farm; HDRAW.farm = function (K, lv, o) {
    farm0(K, lv, o); if (lv < 4) return; const { rc, px } = K, Wd = HPAL.wood, by = K.H - 1;
    K.g.globalCompositeOperation = 'destination-over'; try { for (let x = 0; x < K.W; x += 6) { rc(x, by - 12, 1, 9, Wd[3]); px(x, by - 13, Wd[4]); } rc(0, by - 11, K.W, 1, Wd[4]); rc(0, by - 7, K.W, 1, Wd[2]); } finally { K.g.globalCompositeOperation = 'source-over'; }
    if (lv >= 5) for (let x = 0; x < K.W; x++) px(x, by, x % 5 === 1 ? '#b9d8ee' : '#5f8fb0');
  };
  const well0 = HDRAW.well; HDRAW.well = function (K, lv, o) {
    if (lv < 2) { well0(K, lv, o); return; } const { rc, px } = K, I = HPAL.iron; K.begin(38, 34); const by = 33;
    K.stone(4, by - 9, 18, 10, HPAL.stone, true); rc(3, by - 10, 20, 2, HPAL.stone[4]); rc(3, by - 10, 20, 1, HPAL.stone[5]); K.post(5, by - 10, 15, HPAL.wood, 2); K.post(19, by - 10, 15, HPAL.wood, 2);
    K.roof(1, by - 33, 24, 9, 'slate', 5); rc(6, by - 21, 14, 1, HPAL.wood[4]); rc(12, by - 20, 1, 6, HPAL.cloth[2]); rc(10, by - 14, 5, 3, HPAL.wood[3]); rc(10, by - 14, 5, 1, I[3]);
    rc(28, by - 15, 3, 15, I[2]); rc(28, by - 15, 1, 15, I[4]); rc(27, by - 16, 5, 2, I[3]); K.line(31, by - 15, 35, by - 19, I[3]); px(35, by - 20, I[4]); rc(26, by - 12, 2, 1, I[3]);
    rc(22, by - 4, 15, 4, HPAL.stone[3]); rc(22, by - 4, 15, 1, HPAL.stone[5]); rc(23, by - 4, 13, 1, '#5f8fb0'); px(25, by - 4, '#b9d8ee'); px(31, by - 4, '#b9d8ee');
    K.tuft(0, by); o.door = 13;
  };
}
// ---- the fire past a beacon: a great bowl on a stepped dais; braziers; a crown of gilt iron; the sun behind it ----
{
  const fire0 = HDRAW.hearth; HDRAW.hearth = function (K, lv, o) {
    if (lv < 5) { fire0(K, lv, o); return; }
    const { rc, px } = K, S = HPAL.stone, I = HPAL.iron, H = lv >= 8 ? 58 : lv >= 7 ? 46 : 40; K.begin(62, H); const by = H - 1, cx = 31, gold = lv >= 7;
    K.stone(cx - 27, by - 5, 54, 6, S, true); rc(cx - 27, by - 5, 54, 1, S[5]); K.stone(cx - 21, by - 10, 42, 6, S, true); rc(cx - 21, by - 10, 42, 1, S[5]); K.stone(cx - 15, by - 14, 30, 5, S, true); rc(cx - 15, by - 14, 30, 1, S[5]);
    if (lv >= 8) { for (let a = 0; a < 90; a++) { const an = a / 90 * TAU; for (const rr of [15, 16]) px(round(cx + cos(an) * rr), round(by - 38 + sin(an) * rr * .9), rr === 15 ? '#ffd35a' : '#c9a03a'); }
      for (let s = 0; s < 12; s++) { const an = s / 12 * TAU, r0 = 18, r1 = s % 2 ? 21 : 24; K.line(round(cx + cos(an) * r0), round(by - 38 + sin(an) * r0 * .9), round(cx + cos(an) * r1), round(by - 38 + sin(an) * r1 * .9), s % 2 ? '#c9a03a' : '#ffd35a'); } }
    const band = gold ? ['#8a6a1e', '#c9a03a', '#ffd35a'] : [I[2], I[3], I[4]];
    rc(cx - 3, by - 17, 7, 3, I[2]); rc(cx - 12, by - 24, 24, 8, I[1]); rc(cx - 13, by - 25, 26, 2, band[1]); rc(cx - 13, by - 25, 26, 1, band[2]); for (let i = 0; i < 6; i++) rc(cx - 11 + i * 4, by - 23, 1, 7, band[0]); rc(cx - 10, by - 23, 20, 5, '#2a1410'); rc(cx - 9, by - 23, 18, 1, '#7a2a14');
    if (lv >= 6) for (const s of [-1, 1]) { const bx = cx + s * 23; rc(bx - 1, by - 17, 3, 12, I[2]); rc(bx - 1, by - 17, 1, 12, I[4]); rc(bx - 3, by - 19, 7, 3, band[1]); rc(bx - 3, by - 19, 7, 1, band[2]); o.fire.push([bx, by - 19, 3]); o.glow.push([bx, by - 21, 20, 'lamp']); }
    if (gold) for (let i = 0; i < 7; i++) { const sx = cx - 12 + i * 4, tall = i % 2 ? 0 : 2; rc(sx, by - 28 - tall, 1, 3 + tall, '#ffd35a'); px(sx, by - 29 - tall, '#fff1a8'); }
    o.fire.push([cx, by - 25, lv >= 8 ? 19 : lv >= 7 ? 17 : lv >= 6 ? 15 : 14]); o.glow.push([cx, by - 28, lv >= 8 ? 96 : lv >= 7 ? 82 : 72, 'fire']); o.door = cx;
  };
}
// ---- the little pictures of the new goods: in the bar, in the store, and in the arms of whoever carries them ----
function hWorksIcons() {
  HICON.ore = spr(['........', '..oOOo..', '.oOsOOd.', 'oOOOsOdd', 'oOsOOOdd', '.dddddd.', '........'], { o: '#d0937a', O: '#a86f55', s: '#f0c49a', d: '#5e3a2c' });
  HICON.planks = spr(['........', '.pPPPPPd', '.dddddd.', 'pPPPPPd.', 'dddddd..', '.pPPPPPd', '.ddddddd'], { p: '#f2c57c', P: '#d9a066', d: '#8a6644' });
  HICON.blocks = spr(['..tttt..', '.tttttt.', 'bBBBBBBd', 'bBBBBBBd', 'bBBBBBBd', 'bBBBBBBd', '.dddddd.'], { t: '#fff8e6', b: '#f4ecd8', B: '#e0d4b8', d: '#9a8f78' });
  HICON.steel = spr(['........', '..WWWWW.', '.WSSSSSd', 'sSSSSSdd', 'sssssdd.', '........', '........'], { W: '#ffffff', S: '#dfe9f7', s: '#a8b8d0', d: '#5c6a84' });
  HICON.crystal = spr(['....c...', '...cCc..', '.c.cWc..', 'cCccCcc.', 'cWCcCCc.', '.dccCd..', '..ddd...'], { c: '#c79bff', C: '#9a6be0', W: '#f3e8ff', d: '#5c3c8c' });
  HICON.relics = spr(['...gg...', '..g..g..', '.rRRRRr.', 'rRWRRRRd', 'rRRRtRRd', '.rRRRRd.', '..dddd..'], { g: '#ffd35a', r: '#72e6c8', R: '#3fa88e', W: '#d8fff3', t: '#1f5c50', d: '#1f5c50' });
  HCARRY.ore = { icon: spr(['........', '..oOs...', '.oOOOo..', '.bbbbbb.', 'bBbBbBbb', 'bbBbBbbd', '.bBbBbd.', '..bbbd..'], { o: '#d0937a', O: '#a86f55', s: '#f0c49a', b: '#8a6644', B: '#6e4d33', d: '#3d2a1e' }) };
  HCARRY.planks = { icon: spr(['........', 'pPPPPPPd', 'dddddddd', 'pPPPPPPd', 'dddddddd', 'pPPPPPPd', 'dddddddd', '........'], { p: '#f2c57c', P: '#d9a066', d: '#8a6644' }) };
  HCARRY.blocks = { icon: spr(['........', '.tttttt.', 'bBBBBBBd', 'bBBBBBBd', 'bBBBBBBd', '.dddddd.', '........', '........'], { t: '#fff8e6', b: '#f4ecd8', B: '#e0d4b8', d: '#9a8f78' }) };
  for (const r of ['iron', 'ember', 'steel', 'crystal', 'relics']) HCARRY[r] = { icon: HICON[r] };
}
// ---- a crystal seam in the far country: violet spars out of grey rock, a little light of their own ----
{
  const node0 = HDRAW.node; HDRAW.node = function (K, lv, o) {
    if (lv !== 7) { node0(K, lv, o); return; } const { px } = K, C = ['#5c3c8c', '#9a6be0', '#c79bff', '#f3e8ff'];
    K.begin(22, 19); hRock(K, 0, 18, 12, 7); hRock(K, 9, 18, 13, 9);
    for (const [cx, h, w] of [[8, 12, 2], [12, 15, 2], [16, 9, 1], [4, 8, 1]]) for (let y = 0; y < h; y++) { const hw = y < 2 ? 0 : min(w, (y - 1) >> 1); for (let x = -hw; x <= hw; x++) px(cx + x, 17 - h + y, C[x < 0 ? 3 : x === 0 ? 2 : 1]); px(cx + hw, 17 - h + y, C[0]); }
    o.glow.push([11, 8, 20, 1]);
  };
}
