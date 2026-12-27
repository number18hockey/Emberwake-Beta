// ============================================================
//  THE HEARTH: pictures for the upper levels of the older buildings (2-art.js has the kit and the lower ones).
//  A building raised past its last picture used to keep it, with a pennant and lamps to show its rank (hGrow). Now
//  each level has a face of its own, so a street can be read at a glance:
//    homes         a stone house of two floors and dormers; a manor, two wings about a gabled hall
//    the store     a warehouse with its hoist and loading dock; a vault, buttressed, barred and domed
//    woodcutters   a log lodge and its drying shed; the foresters' hall, its gable horned, saplings in rows
//    stonecutters  a quarry face under its derrick; a deep quarry in steps, with a treadwheel crane
//    the forge     steelworks of brick, a stack and a water wheel; the ember forge, black stone and live coals
//    the barracks  stone barracks, battlemented, turrets at the corners; the war college, its bell and its towers
//    the tower     a ballista on a corbelled top
//    the healer    an infirmary and its herb garden; the house of mending, its bell, its tall window, its cloister
//    the tavern    an inn and its stable; the feast hall, long and high, every window lit
//    the kennel    the beastmasters' lodge: a carved head over the door, a hawk on its perch, a cage
//  HHIGH[kind](K, lv, o) draws the picture and says true, or says false and leaves it to HDRAW (and to hGrow).
// ============================================================
// dressed stone: squared blocks in even courses, long and short quoins at the corners
function hHiAshlar(K, x, y, w, h, P = HPAL.stone, q = 1) {
  const { rc, R } = K, n = P.length - 1; rc(x, y, w, h, P[1]);
  for (let r = 0, yy = y; yy < y + h; yy += 3, r++) {
    const bh = min(2, y + h - yy);
    for (let xx = x - (r & 1 ? 4 : 0); xx < x + w; xx += 8) {
      const x0 = max(x, xx), x1 = min(x + w, xx + 7); if (x1 <= x0) continue;
      const t = 3 + (R() < .22 ? 1 : 0) - (R() < .2 ? 1 : 0); rc(x0, yy, x1 - x0, bh, P[min(n, t)]); rc(x0, yy, x1 - x0, 1, P[min(n, t + 1)]);
    }
    if (q) { const qw = r & 1 ? 3 : 5; rc(x, yy, qw, bh, P[min(n, 4)]); rc(x, yy, qw, 1, P[min(n, 5)]); rc(x + w - qw, yy, qw, bh, P[3]); rc(x + w - qw, yy, qw, 1, P[min(n, 4)]); }
  }
}
// the same courses, one row at a time, to fill a gable (K.gable's fill)
const hHiCourse = (K, P = HPAL.stone) => (x, y, ww, r) => { for (let i = 0; i < ww; i++) { const xx = x + i, c = r % 3 === 2 || (xx + (((r / 3) | 0) & 1) * 4) % 8 === 7 ? 1 : r % 3 === 0 ? 4 : 3; K.px(xx, y, P[c]); } };
// a round-headed opening: dark within, voussoirs about its head, jambs down its sides
function hHiArch(K, x, y, w, h, P = HPAL.stone, fill = '#120d16') {
  const r = w / 2, cx = x + r - .5, sy = y + r;
  for (let yy = y - 2; yy < y + h; yy++) for (let xx = x - 2; xx < x + w + 2; xx++) {
    const dx = xx - cx, dy = yy < sy ? sy - yy : 0, d = sqrt(dx * dx + dy * dy);
    if (d < r) K.px(xx, yy, fill); else if (d < r + 2) K.px(xx, yy, yy < sy ? P[((atan2(dy, dx) * 2.6) | 0) & 1 ? 4 : 5] : P[dx < 0 ? 5 : 3]);
  }
}
// a disc and a ring: wheels, round windows, domes, bushes
const hHiDisc = (K, cx, cy, r, c) => { const n = ceil(r); for (let y = -n; y <= n; y++) for (let x = -n; x <= n; x++) if (x * x + y * y <= r * r + .5) K.px(round(cx + x), round(cy + y), c); };
const hHiRing = (K, cx, cy, r, c) => { const m = max(12, round(r * 7)); for (let a = 0; a < m; a++) { const an = a / m * TAU; K.px(round(cx + cos(an) * r), round(cy + sin(an) * r), c); } };
// the merlons of a parapet, spread evenly over its length, each lit on top and shaded on its right
function hHiCren(K, x, y, w, P = HPAL.stone, step = 6, mw = 4) {
  const n = floor((w - mw) / step) + 1, x0 = x + ((w - ((n - 1) * step + mw)) >> 1);
  for (let i = 0; i < n; i++) { const xx = x0 + i * step; K.rc(xx, y, mw, 5, P[3]); K.rc(xx, y, mw, 1, P[5]); K.rc(xx + mw - 1, y + 1, 1, 4, P[1]); }
}
// a tall window with a pointed head, leaded in small panes
function hHiLancet(K, x, y, w, h, o) {
  const B = HPAL.beam, cx = x + (w - 1) / 2, head = ceil(w * .8);
  for (let r = 0; r < h; r++) {
    const half = r >= head ? w / 2 : (w / 2) * sqrt((r + 1) / (head + 1)), a = round(cx - half + .5), b = round(cx + half - .5);
    K.rc(a - 1, y + r, b - a + 3, 1, B[1]); if (b >= a) K.rc(a, y + r, b - a + 1, 1, '#1b2231');
  }
  K.px(round(cx), y - 1, B[1]); K.rc(round(cx), y + head, 1, h - head, B[2]); for (let yy = y + head + 3; yy < y + h - 1; yy += 4) K.rc(x, yy, w, 1, B[2]);
  K.px(x + 1, y + head, '#627896'); K.px(x + 1, y + head + 1, '#3f4f69'); K.rc(x - 1, y + h, w + 2, 1, HPAL.stone[5]);
  o.win.push([x, y + head, w, h - head], [round(cx) - 1, y + 2, 2 + (w & 1 ? 1 : 0), head - 2]);
}
// a bell of bronze, a long banner hung down a wall, a hawk
function hHiBell(K, x, y) { const c = ['#5a4316', '#8a6a1e', '#c9a03a', '#ffd35a']; K.rc(x + 1, y, 3, 1, c[2]); K.rc(x, y + 1, 5, 3, c[1]); K.rc(x, y + 1, 1, 3, c[2]); K.px(x + 1, y + 1, c[3]); K.rc(x - 1, y + 4, 7, 1, c[2]); K.px(x + 4, y + 2, c[0]); K.px(x + 2, y + 5, c[0]); }
const HHI_DEV = { flame: [[2, 3], [2, 4], [3, 4], [1, 5], [2, 5], [3, 5], [1, 6], [3, 6], [2, 7]], fir: [[2, 2], [1, 3], [2, 3], [3, 3], [2, 4], [1, 5], [2, 5], [3, 5], [1, 6], [2, 6], [3, 6], [2, 7]] };
function hHiBanner(K, x, y, h, c1 = '#8c2f22', c2 = '#c9452c', dev = '#ffd35a', kind = 'flame') {
  K.rc(x - 1, y - 1, 7, 1, HPAL.wood[4]); K.px(x - 1, y - 2, HPAL.wood[5]); K.px(x + 5, y - 2, HPAL.wood[5]);
  K.rc(x, y, 5, h, c2); K.rc(x, y, 1, h, c1); K.rc(x + 4, y, 1, h, c1); K.rc(x + 1, y, 3, 1, 'rgba(255,255,255,.18)');
  for (const [dx, dy] of HHI_DEV[kind]) K.px(x + dx, y + dy, dev); if (kind === 'flame') K.px(x + 2, y + 6, '#fff1a8');
  K.px(x, y + h, c2); K.px(x + 1, y + h, c1); K.px(x + 3, y + h, c1); K.px(x + 4, y + h, c2);
}
function hHiHawk(K, x, y) { const b = ['#2b1d16', '#5a3d26', '#86603c', '#c9aa5c']; K.rc(x, y + 2, 3, 5, b[1]); K.rc(x, y + 3, 1, 3, b[3]); K.rc(x + 1, y, 2, 2, b[2]); K.px(x + 2, y, '#15101a'); K.px(x + 3, y + 1, '#e0c865'); K.rc(x + 2, y + 2, 1, 4, b[0]); K.px(x + 1, y + 7, b[0]); K.px(x, y + 7, '#e0c865'); K.px(x + 2, y + 7, '#e0c865'); }
// an anvil on its block, a stack of bars, a quench trough
function hHiAnvil(K, x, y) { const I = HPAL.iron; K.rc(x + 1, y - 3, 4, 3, HPAL.wood[2]); K.rc(x, y - 6, 7, 2, I[3]); K.rc(x, y - 6, 7, 1, I[5]); K.rc(x + 2, y - 4, 3, 1, I[2]); K.px(x - 1, y - 6, I[4]); }
function hHiBars(K, x, y, n, C) { for (let r = 0; r < n; r++) for (let i = 0; i < n - r; i++) { const bx = x + i * 5 + r * 2, b = y - 1 - r * 2; K.rc(bx, b, 4, 2, C[1]); K.rc(bx, b, 4, 1, C[2]); K.px(bx + 3, b + 1, C[0]); } }
function hHiTrough(K, x, y, w) { const Wd = HPAL.wood; K.rc(x, y - 3, w, 4, Wd[2]); K.rc(x, y - 3, w, 1, Wd[4]); K.rc(x + 1, y - 3, w - 2, 1, '#3d6a8a'); K.px(x + 2, y - 3, '#8fc3e0'); K.rc(x, y - 1, w, 1, HPAL.iron[2]); }

const HHIGH = {
  // ---- homes: 4 the stone house, 5 the manor ----
  house(K, lv, o) {
    if (lv < 4) return false;
    const { rc, px, R } = K, S = HPAL.stone, L = HPAL.leaf, FL = ['#d9534f', '#ffd35a', '#e88bd0', '#e0d4b8'];
    const flowers = (x0, x1, y) => { for (let x = x0; x < x1; x++) { px(x, y, L[2 + (x & 1)]); if (R() < .55) px(x, y - 1, (x % 3) ? L[3] : FL[K.ri(0, 3)]); } };
    if (lv === 4) {
      K.begin(60, 74); const by = 73, x0 = 7, w = 46, gH = 21, uH = 18, gy = by - gH, uy = gy - uH, cx = x0 + (w >> 1), sh = R() < .5 ? '#47714a' : '#35435c';
      K.chim(x0 + 2, uy - 31, 7, 18); K.chim(x0 + w - 9, uy - 28, 7, 15);
      hHiAshlar(K, x0, uy, w, gH + uH + 1); K.lit(x0, uy, w, gH + uH);
      rc(x0 - 1, gy - 1, w + 2, 2, S[4]); rc(x0 - 1, gy - 1, w + 2, 1, S[5]); K.atop(() => K.sh(x0, gy + 1, w, 1, .3)); rc(x0 - 1, by - 2, w + 2, 3, S[2]); rc(x0 - 1, by - 2, w + 2, 1, S[4]);
      K.roof(x0 - 4, uy - 19, w + 8, 20, 'slate', 6);
      // two dormers in the roof, stone cheeks and a little slate cap
      for (const dx of [x0 + 7, x0 + w - 16]) { const dy = uy - 13; rc(dx, dy + 3, 9, 9, S[3]); rc(dx, dy + 3, 1, 9, S[4]); rc(dx + 8, dy + 3, 1, 9, S[1]); K.win(dx + 2, dy + 5, 5, 5); for (let r = 0; r < 5; r++) rc(dx + 4 - r, dy + r - 1, r * 2 + 1, 1, HPAL.slate[r === 4 ? 1 : r === 0 ? 5 : 4 - (r & 1)]); }
      // tall windows below, shuttered ones above with their boxes of flowers, a stone lintel over each
      for (const wx of [x0 + 6, x0 + w - 11]) { rc(wx - 1, gy + 3, 7, 1, S[5]); K.win(wx, gy + 5, 5, 9); }
      for (const wx of [x0 + 6, cx - 2, x0 + w - 11]) { rc(wx - 1, uy + 3, 7, 1, S[5]); K.win(wx, uy + 5, 5, 7, { shut: sh, box: true }); }
      // the door under its porch, steps down to the street, a lamp
      const dx = cx - 4; K.door(dx, by - 16, 8, 14, { two: true }); rc(dx - 3, by - 1, 14, 1, S[4]); rc(dx - 4, by, 16, 1, S[3]);
      K.post(dx - 3, by - 2, 15, HPAL.wood, 2); K.post(dx + 9, by - 2, 15, HPAL.wood, 2); rc(dx - 4, by - 18, 16, 2, HPAL.beam[2]); rc(dx - 4, by - 18, 16, 1, HPAL.beam[4]);
      for (let r = 0; r < 6; r++) { const hw = 2 + round(r * 1.5); rc(cx - hw, by - 24 + r, hw * 2, 1, HPAL.slate[r === 0 ? 5 : r === 5 ? 1 : 3 + (r & 1)]); }
      K.lantern(dx - 7, by - 14); K.ivy(x0, gy - 8, 8, 27); flowers(x0, dx - 4, by - 3); flowers(dx + 13, x0 + w, by - 3);
      rc(x0 + w + 1, by - 3, 5, 4, HPAL.tile[2]); rc(x0 + w + 1, by - 3, 5, 1, HPAL.tile[4]); hHiDisc(K, x0 + w + 3, by - 7, 2.6, L[2]); px(x0 + w + 2, by - 9, L[4]); px(x0 + w + 3, by - 8, L[3]);
      K.tuft(1, by); return true;
    }
    K.begin(68, 86); const by = 85, cx = 34, wy = by - 32, cy0 = by - 41;
    K.chim(8, wy - 25, 5, 15, HPAL.brick, true); K.chim(55, wy - 25, 5, 15, HPAL.brick, true);
    // the wings, two floors of dressed stone under hipped tile
    for (const x of [2, 46]) { hHiAshlar(K, x, wy, 20, 33); K.lit(x, wy, 20, 32); rc(x - 1, wy + 15, 22, 2, S[4]); rc(x - 1, wy + 15, 22, 1, S[5]); }
    K.roof(0, wy - 13, 24, 14, 'tile', 6); K.roof(44, wy - 13, 24, 14, 'tile', 6);
    for (const x of [2, 46]) for (const i of [0, 1]) { const wx = x + 4 + i * 8; rc(wx - 1, wy + 2, 6, 1, S[5]); K.win(wx, wy + 4, 4, 7, { box: true }); rc(wx - 1, wy + 19, 6, 1, S[5]); K.win(wx, wy + 21, 4, 8); }
    // the hall between them, its gable to the street and a round window in it
    hHiAshlar(K, 20, cy0, 28, 42); K.lit(20, cy0, 28, 41); rc(19, wy + 15, 30, 2, S[4]); rc(19, wy + 15, 30, 1, S[5]);
    K.gable(cx, cy0 - 18, 30, 18, (x, y, ww, r) => { for (let i = 0; i < ww; i++) px(x + i, y, HPAL.plaster[(x + i) % 6 === 0 || r % 5 === 4 ? 2 : 3]); }, 'tile');
    hHiDisc(K, cx, cy0 - 7, 3.5, HPAL.beam[1]); hHiDisc(K, cx, cy0 - 7, 2.4, '#1b2231'); rc(cx - 2, cy0 - 7, 5, 1, HPAL.beam[2]); rc(cx, cy0 - 9, 1, 5, HPAL.beam[2]); px(cx - 1, cy0 - 8, '#627896'); o.win.push([cx - 2, cy0 - 9, 5, 5]);
    rc(cx, cy0 - 34, 1, 13, HPAL.wood[4]); px(cx, cy0 - 35, '#ffd35a'); o.flag.push([cx, cy0 - 34]);
    // its windows, the middle one onto a balcony over the door
    for (const wx of [cx - 10, cx + 7]) { rc(wx - 1, cy0 + 4, 6, 1, S[5]); K.win(wx, cy0 + 6, 4, 9); }
    rc(cx - 4, cy0 + 4, 9, 1, S[5]); K.win(cx - 2, cy0 + 6, 5, 10); rc(cx - 6, cy0 + 12, 13, 1, HPAL.iron[4]); for (let i = 0; i < 7; i++) rc(cx - 6 + i * 2, cy0 + 13, 1, 3, HPAL.iron[3]); rc(cx - 6, cy0 + 16, 13, 1, S[5]); rc(cx - 6, cy0 + 17, 13, 1, S[2]);
    // the door: pillars, a fanlight, three steps, a lamp each side
    K.door(cx - 5, by - 16, 10, 14, { two: true });
    for (let yy = by - 25; yy <= by - 18; yy++) for (let xx = cx - 8; xx <= cx + 7; xx++) { const dx = xx - cx + .5, dy = by - 18 - yy, d = sqrt(dx * dx + dy * dy); if (d < 5) px(xx, yy, abs(dx) < .6 || abs(dx - dy) < .7 || abs(dx + dy) < .7 ? HPAL.beam[2] : '#1b2231'); else if (d < 7) px(xx, yy, S[((atan2(dy, dx) * 2.6) | 0) & 1 ? 4 : 5]); }
    o.win.push([cx - 4, by - 22, 8, 4]);
    for (const p of [cx - 10, cx + 8]) { rc(p, by - 25, 2, 23, S[5]); rc(p + 1, by - 25, 1, 23, S[3]); rc(p - 1, by - 26, 4, 1, S[5]); rc(p - 1, by - 3, 4, 1, S[4]); }
    rc(cx - 12, by - 27, 24, 1, S[5]); rc(cx - 12, by - 26, 24, 1, S[2]); rc(cx - 8, by - 1, 16, 1, S[4]); rc(cx - 10, by, 20, 1, S[3]);
    K.lantern(cx - 15, by - 15); K.lantern(cx + 12, by - 15);
    for (const tx of [cx - 19, cx + 15]) { rc(tx, by - 3, 5, 4, HPAL.tile[2]); rc(tx, by - 3, 5, 1, HPAL.tile[4]); hHiDisc(K, tx + 2, by - 8, 2.8, L[2]); px(tx + 1, by - 10, L[4]); px(tx + 2, by - 9, L[3]); px(tx + 3, by - 7, L[1]); }
    for (const hx of [2, 46]) { rc(hx, by - 3, 18, 3, L[1]); for (let x = hx; x < hx + 18; x++) { px(x, by - 3, L[(x + hx) % 3 ? 3 : 2]); if (R() < .3) px(x, by - 4, L[3]); if (R() < .15) px(x, by - 2, FL[K.ri(0, 3)]); } }
    K.ivy(2, wy + 1, 7, 30); o.door = cx; return true;
  },
  // ---- the store: 4 the warehouse, 5 the vault ----
  store(K, lv, o) {
    if (lv < 4) return false;
    const { rc, px } = K, S = HPAL.stone, Wd = HPAL.wood, I = HPAL.iron, B = HPAL.beam;
    if (lv === 4) {
      K.begin(66, 68); const by = 67, x0 = 3, w = 46, gH = 19, uH = 15, gy = by - gH, uy = gy - uH, cx = x0 + (w >> 1);
      // brick below, weatherboard above, a slate roof
      K.brick(x0, gy, w, gH + 1); K.stone(x0, by - 3, w, 4); K.board(x0, uy, w, uH); rc(x0, gy - 2, w, 2, B[2]); rc(x0, gy - 2, w, 1, B[4]); for (const x of [x0, x0 + w - 2]) { rc(x, uy, 2, uH, B[2]); rc(x, uy, 1, uH, B[3]); }
      K.lit(x0, uy, w, gH + uH); K.roof(x0 - 3, uy - 16, w + 6, 17, 'slate', 5);
      // the lucam: a hoist house standing up out of the roof over the doors, its own little roof, its door open
      const lx = cx - 6, lw = 12, ly = uy - 23;
      K.board(lx, ly, lw, 24); rc(lx, ly, 1, 24, Wd[4]); rc(lx + lw - 1, ly, 1, 24, Wd[1]); K.lit(lx, ly, lw, 24); K.atop(() => K.sh(lx + lw, uy - 16, 3, 16, .3));
      for (let r = 0; r < 7; r++) { const hw = 1 + r; rc(cx - hw, ly - 7 + r, hw * 2, 1, HPAL.slate[r === 0 ? 5 : r === 6 ? 1 : 3 + (r & 1)]); }
      rc(lx + 2, ly + 6, lw - 4, 10, '#120d16'); rc(lx + 2, ly + 6, 3, 10, Wd[3]); rc(lx + 2, ly + 6, 1, 10, Wd[5]); rc(lx + 1, ly + 16, lw - 2, 1, Wd[4]);
      rc(cx - 4, uy + 2, 8, 11, '#120d16'); rc(cx - 4, uy + 2, 3, 11, Wd[2]); rc(cx - 4, uy + 2, 1, 11, Wd[4]); rc(cx - 5, uy + 13, 10, 1, Wd[4]);
      // the jib over them, its rope, a crate on its way up
      K.line(cx + 5, ly + 2, cx + 14, ly + 1, B[2], 2); px(cx + 14, ly + 3, I[4]); rc(cx + 14, ly + 4, 1, 20, HPAL.cloth[3]); K.crate(cx + 11, ly + 30, 7); K.line(cx + 12, ly + 23, cx + 14, ly + 22, HPAL.cloth[2]); K.line(cx + 16, ly + 23, cx + 14, ly + 22, HPAL.cloth[2]);
      // the cart doors, windows each side of them
      K.door(cx - 8, by - 16, 16, 15, { two: true }); rc(cx - 9, by - 18, 18, 2, S[4]); K.line(cx - 7, by - 15, cx - 1, by - 3, B[1]); K.line(cx + 6, by - 15, cx + 1, by - 3, B[1]);
      for (const wx of [x0 + 5, x0 + w - 10]) { K.win(wx, gy + 4, 5, 6); rc(wx - 1, gy + 2, 7, 1, S[4]); }
      for (const wx of [x0 + 5, x0 + w - 10]) K.win(wx, uy + 4, 5, 5);
      // the dock: a lean-to over a floor of boards, what came in stacked on it
      const dx = x0 + w;
      K.post(dx + 2, by - 3, 19, Wd, 2); K.post(64, by - 3, 15, Wd, 2); for (let i = 0; i < 18; i++) { const yy = gy - 7 + round(i * .3); rc(dx + i, yy, 1, 4, Wd[i % 3 ? 3 : 2]); px(dx + i, yy, Wd[5]); px(dx + i, yy + 4, B[0]); }
      K.board(dx, by - 3, 17, 4); K.crate(dx + 1, by - 4, 6); K.crate(dx + 7, by - 4, 5); K.crate(dx + 3, by - 10, 5); K.barrel(dx + 11, by - 4); K.sack(dx + 8, by - 9);
      K.sack(x0 - 1, by); K.barrel(x0 + 7, by); K.tuft(0, by); o.door = cx; return true;
    }
    K.begin(64, 70); const by = 69, x0 = 6, w = 52, wH = 32, wy = by - wH, cx = 32;
    // the dome over the strongroom, leaded, a cupola and a gilt finial on it
    for (let yy = -11; yy <= 0; yy++) for (let xx = -13; xx <= 13; xx++) { const d = sqrt((xx / 13) ** 2 + (yy / 11) ** 2); if (d <= 1) px(cx + xx, wy - 8 + yy, I[xx < -5 ? 4 : xx > 5 ? 2 : 3 + ((xx + 20) % 5 === 0 ? -1 : 0)]); }
    for (const k of [-8, 0, 8]) for (let yy = -10; yy <= 0; yy++) px(cx + round(k * sqrt(1 - (yy / 11) ** 2)), wy - 8 + yy, I[k < 0 ? 5 : k > 0 ? 1 : 4]);
    rc(cx - 3, wy - 25, 6, 6, S[3]); rc(cx - 3, wy - 25, 1, 6, S[4]); rc(cx - 1, wy - 24, 2, 3, '#1b2231'); rc(cx - 4, wy - 26, 8, 1, I[4]); rc(cx - 3, wy - 27, 6, 1, I[3]); rc(cx - 1, wy - 29, 2, 2, '#c9a03a'); px(cx - 1, wy - 30, '#ffd35a'); o.win.push([cx - 1, wy - 24, 2, 3]);
    hHiAshlar(K, x0, wy, w, wH + 1); K.lit(x0, wy, w, wH);
    // a cornice on corbels, a parapet, its coping
    rc(x0 - 2, wy - 1, w + 4, 2, S[4]); rc(x0 - 2, wy - 1, w + 4, 1, S[5]); for (let x = x0; x < x0 + w; x += 4) { rc(x, wy + 1, 2, 2, S[4]); px(x + 1, wy + 2, S[2]); }
    hHiAshlar(K, x0 - 1, wy - 7, w + 2, 6, S, 0); rc(x0 - 2, wy - 8, w + 4, 1, S[5]); rc(x0 - 2, wy - 7, w + 4, 1, S[3]);
    // buttresses at the corners, stepped
    for (const bx of [x0 - 3, x0 + w - 3]) { K.stone(bx, wy + 12, 6, wH - 11, S, true); K.stone(bx + 1, wy + 2, 4, 11, S, true); rc(bx, wy + 11, 6, 1, S[5]); rc(bx + 1, wy + 1, 4, 1, S[5]); K.atop(() => K.sh(bx + 4, wy + 2, 2, wH - 1, .3)); }
    // high windows, barred, and grates at the foot of the wall
    for (const wx of [x0 + 7, x0 + w - 13]) { rc(wx - 1, wy + 6, 8, 1, S[5]); rc(wx, wy + 7, 6, 9, '#120d16'); for (let i = 0; i < 3; i++) rc(wx + 1 + i * 2, wy + 7, 1, 9, I[3]); rc(wx, wy + 10, 6, 1, I[3]); rc(wx, wy + 13, 6, 1, I[3]); rc(wx - 1, wy + 16, 8, 1, S[4]); rc(wx + 1, by - 6, 4, 3, '#120d16'); rc(wx + 2, by - 6, 1, 3, I[3]); rc(wx + 1, by - 5, 4, 1, I[3]); }
    // the door: a deep arch, an iron door of two leaves, banded and studded, a gilt crest over it
    hHiArch(K, cx - 8, by - 23, 16, 23, S, I[2]); for (const yy of [by - 14, by - 9, by - 4]) { rc(cx - 7, yy, 14, 1, I[1]); for (let x = cx - 6; x < cx + 7; x += 3) px(x, yy, I[5]); } rc(cx, by - 18, 1, 18, I[1]); px(cx - 2, by - 8, '#c9a03a'); px(cx + 2, by - 8, '#c9a03a');
    rc(cx - 10, by - 1, 20, 2, S[4]); rc(cx - 10, by - 1, 20, 1, S[5]);
    hHiDisc(K, cx, wy + 5, 3.2, '#8a6a1e'); hHiDisc(K, cx, wy + 5, 2.2, '#c9a03a'); px(cx - 1, wy + 4, '#ffd35a'); rc(cx, wy + 5, 1, 3, '#5a4316'); px(cx + 1, wy + 7, '#5a4316');
    K.lantern(cx - 14, by - 16); K.lantern(cx + 12, by - 16); K.ivy(x0 - 3, by - 14, 6, 14); K.tuft(0, by); K.tuft(60, by); o.door = cx; return true;
  },
  // ---- the woodcutters: 3 the timber lodge, 4 the foresters' hall ----
  lumber(K, lv, o) {
    if (lv < 3) return false;
    const { rc, px, ri } = K, Wd = HPAL.wood, I = HPAL.iron, L = HPAL.leaf, PL = ['#7a5a32', '#a8845c', '#c9a46a', '#e3b978'];
    const stump = (x, y) => { rc(x, y - 3, 7, 4, Wd[2]); rc(x, y - 3, 7, 1, Wd[5]); px(x + 3, y - 3, Wd[3]); rc(x + 1, y - 2, 1, 3, Wd[1]); K.line(x + 4, y - 4, x + 8, y - 9, Wd[4]); rc(x + 2, y - 5, 3, 2, I[4]); px(x + 2, y - 5, I[5]); };
    const sapling = (x, y, h) => { rc(x, y - h, 1, h, Wd[3]); hHiDisc(K, x, y - h - 1, 1.6, L[3]); px(x - 1, y - h - 2, L[5]); px(x + 1, y - h, L[2]); };
    if (lv === 3) {
      K.begin(62, 52); const by = 51, x0 = 3, w = 32, wH = 18, wy = by - wH;
      K.chim(x0 + w - 9, wy - 23, 6, 14);
      K.logs(x0, wy, w, wH - 2); K.stone(x0, by - 3, w, 4); K.lit(x0, wy, w, wH);
      K.door(x0 + 15, by - 15, 7, 12); K.win(x0 + 5, wy + 4, 5, 5, { shut: Wd[2] }); K.roof(x0 - 3, wy - 15, w + 6, 16, 'wood', 4);
      rc(x0 + 24, wy + 4, 9, 1, I[5]); rc(x0 + 24, wy + 5, 9, 1, I[3]); for (let x = x0 + 24; x < x0 + 33; x += 2) px(x, wy + 6, I[3]); rc(x0 + 23, wy + 3, 1, 4, Wd[4]); rc(x0 + 33, wy + 3, 1, 4, Wd[4]); px(x0 + 28, wy + 3, Wd[1]);
      // the drying shed: a lean-to on posts, sawn boards stacked under it with sticks between
      const sx = x0 + w + 1; K.post(sx + 2, by, 23, Wd, 2); K.post(60, by, 19, Wd, 2);
      for (let i = 0; i < 27; i++) { const yy = wy - 6 + round(i * .22); rc(sx + i, yy, 1, 3, Wd[i % 4 === 0 ? 2 : 3]); px(sx + i, yy, Wd[5]); }
      for (let r = 0; r < 5; r++) { rc(sx + 6, by - 2 - r * 3, 18, 2, PL[1 + (r & 1)]); rc(sx + 6, by - 2 - r * 3, 18, 1, PL[3]); for (const kx of [sx + 7, sx + 15, sx + 22]) px(kx, by - r * 3, Wd[1]); }
      K.logpile(x0, by, 3, 2); stump(x0 + 23, by); K.logpile(sx + 26 - 12, by, 3, 1);
      for (let i = 0; i < 7; i++) px(x0 + 12 + i * 2, by, PL[2]); K.tuft(0, by); o.door = x0 + 18; return true;
    }
    K.begin(66, 64); const by = 63, x0 = 6, w = 54, wH = 22, wy = by - wH, cx = x0 + (w >> 1);
    K.chim(x0 + 5, wy - 27, 6, 14);
    K.logs(x0, wy, w, wH - 2); K.stone(x0, by - 3, w, 4); K.lit(x0, wy, w, wH); K.roof(x0 - 4, wy - 20, w + 8, 21, 'wood', 6);
    // the porch gable in the middle, its barge boards crossed above the point like a stag's horns
    K.gable(cx, wy - 15, 26, 15, (x, y, ww, r) => rc(x, y, ww, 1, Wd[r % 3 === 2 ? 1 : 3 + (r & 1)]), 'wood');
    for (const s of [-1, 1]) { K.line(cx - s, wy - 17, cx + s * 6, wy - 25, Wd[4], 2); px(cx + s * 4, wy - 25, Wd[5]); px(cx + s * 7, wy - 22, Wd[5]); }
    // antlers over the door, and the door
    const ax = cx, ay = wy - 6; rc(ax - 1, ay, 3, 2, '#e8e3d2'); for (const s of [-1, 1]) { K.line(ax + s, ay, ax + s * 6, ay - 4, '#e8e3d2'); px(ax + s * 3, ay - 3, '#e8e3d2'); px(ax + s * 5, ay - 5, '#e8e3d2'); px(ax + s * 7, ay - 3, '#c9c3b0'); }
    K.door(cx - 5, by - 16, 10, 15, { two: true }); rc(cx - 7, by - 18, 14, 2, Wd[4]); rc(cx - 7, by - 17, 14, 1, Wd[1]);
    for (const wx of [x0 + 6, x0 + w - 11]) K.win(wx, wy + 5, 5, 6, { shut: L[1] });
    // green banners each side of the door
    hHiBanner(K, cx - 14, wy + 2, 12, L[1], L[2], '#e0c865', 'fir'); hHiBanner(K, cx + 10, wy + 2, 12, L[1], L[2], '#e0c865', 'fir');
    // squared timber stacked at one end, saplings in rows at the other
    for (let r = 0; r < 3; r++) for (let i = 0; i < 3 - r; i++) { const bx = x0 + w - 13 + i * 5 + r * 2, b = by - 2 - r * 4; rc(bx, b - 2, 5, 4, PL[2]); rc(bx, b - 2, 5, 1, PL[3]); rc(bx + 4, b - 1, 1, 3, PL[0]); px(bx + 1, b, Wd[2]); }
    rc(x0 - 4, by - 1, 18, 2, HPAL.dirt[2]); for (let i = 0; i < 6; i++) sapling(x0 - 3 + i * 3, by - 1, 3 + ((i * 7) % 3)); for (let i = 0; i < 9; i++) px(x0 - 4 + ri(0, 17), by, HPAL.dirt[ri(3, 4)]);
    K.tuft(62, by); o.door = cx; return true;
  },
  // ---- the stonecutters: 3 the quarry, 4 the deep quarry ----
  mason(K, lv, o) {
    if (lv < 3) return false;
    const { rc, px, ri } = K, S = HPAL.stone, Wd = HPAL.wood, L = HPAL.leaf, D = HPAL.dirt;
    const block = (x, y, w, h) => { rc(x, y - h + 1, w, h, S[3]); rc(x, y - h + 1, w, 1, S[5]); rc(x, y - h + 1, 1, h, S[4]); rc(x + w - 1, y - h + 2, 1, h - 1, S[1]); rc(x + 1, y, w - 1, 1, S[1]); };
    // a face of cut rock between x0 and x1, from its ragged top down to y1: strata, drill marks, turf along the top
    const face = (x0, x1, top, y1, k) => {
      for (let x = x0; x < x1; x++) {
        const t = top + round(sin(x * .31 + k) * 1.6 + hh(x, k, 3) * 2), e = x < x0 + 3 || x > x1 - 4 ? 2 : 0;
        for (let y = t + e; y <= y1; y++) { const r = y - t, s = r % 5 === 4 ? 1 : (x + (((r / 5) | 0) * 3)) % 9 === 0 ? 2 : r % 5 === 0 ? 4 : 3; px(x, y, S[s - (x > x1 - 8 ? 1 : 0)]); }
        px(x, t + e, L[2 + (x & 1)]); if (hh(x, k, 9) < .5) px(x, t + e - 1, L[3]); px(x, t + e + 1, D[2]);
        if (x % 7 === 3) for (let y = t + 4; y < min(y1, t + 12); y += 2) px(x, y, S[1]);
      }
      rc(x0, y1, x1 - x0, 1, S[5]); rc(x0, y1 + 1, x1 - x0, 1, S[0]);
    };
    const beam = (x0, y0, x1, y1, c) => { K.line(x0 + 1, y0, x1 + 1, y1, HPAL.beam[0], 2); K.line(x0, y0, x1, y1, c, 2); };
    const hut = (x, y, w, h, kind) => { K.plank(x, y - h + 1, w, h); K.lit(x, y - h + 1, w, h); rc(x + 3, y - 8, 5, 8, '#120d16'); K.roof(x - 2, y - h - 6, w + 4, 7, kind, 2); };
    if (lv === 3) {
      K.begin(62, 52); const by = 51;
      face(10, 61, by - 41, by - 22, 1); face(22, 61, by - 22, by - 9, 4); rc(22, by - 8, 39, 9, D[2]); for (let i = 0; i < 24; i++) px(22 + ri(0, 38), by - ri(0, 7), S[ri(2, 4)]);
      // the derrick: a mast and its guys, a boom off its foot, a block on the rope
      beam(36, by, 36, by - 38, Wd[4]); K.line(37, by - 37, 52, by - 26, HPAL.cloth[3]); beam(37, by - 2, 52, by - 27, Wd[3]); K.line(36, by - 37, 26, by, HPAL.cloth[2]); K.line(37, by - 37, 61, by - 4, HPAL.cloth[2]);
      rc(52, by - 25, 1, 9, HPAL.cloth[4]); block(48, by - 10, 9, 6); rc(33, by - 6, 7, 3, Wd[2]); rc(33, by - 6, 7, 1, Wd[4]); px(32, by - 5, HPAL.iron[4]);
      hut(1, by, 15, 14, 'wood'); o.door = 6; K.logpile(17, by, 2, 1);
      block(18, by, 9, 6); block(24, by - 6, 8, 5); block(44, by, 10, 6); block(54, by, 7, 5); block(22, by, 9, 5);
      for (let i = 0; i < 6; i++) px(40 + ri(0, 20), by, S[ri(3, 5)]); K.tuft(0, by); return true;
    }
    K.begin(66, 58); const by = 57;
    face(4, 66, by - 47, by - 34, 2); face(14, 66, by - 34, by - 21, 5); face(26, 66, by - 21, by - 9, 7); rc(26, by - 8, 40, 9, D[2]); for (let i = 0; i < 30; i++) px(26 + ri(0, 39), by - ri(0, 7), S[ri(2, 4)]);
    // ladders between the steps
    for (const [lx, y0, y1] of [[20, by - 33, by - 21], [33, by - 20, by - 8]]) { rc(lx, y0, 1, y1 - y0, Wd[4]); rc(lx + 4, y0, 1, y1 - y0, Wd[2]); for (let y = y0 + 2; y < y1; y += 3) rc(lx, y, 5, 1, Wd[3]); }
    // the treadwheel crane: the wheel on its frame, a jib above it, a block coming up
    const wx = 50, wyy = by - 12, r = 10;
    beam(wx - 8, by, wx, by - 25, Wd[3]); beam(wx + 8, by, wx, by - 25, Wd[4]);
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + .2; K.line(wx, wyy, round(wx + cos(a) * (r - 1)), round(wyy + sin(a) * (r - 1)), Wd[2]); }
    hHiRing(K, wx, wyy, r, Wd[4]); hHiRing(K, wx, wyy, r - 1, Wd[2]); for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; px(round(wx + cos(a) * (r - .5)), round(wyy + sin(a) * (r - .5)), Wd[1]); }
    rc(wx - 1, wyy - 1, 3, 3, HPAL.iron[3]); px(wx - 1, wyy - 1, HPAL.iron[5]);
    beam(wx, by - 25, wx - 17, by - 36, Wd[4]); K.line(wx, by - 26, wx - 16, by - 37, HPAL.cloth[3]); rc(wx - 17, by - 35, 1, 12, HPAL.cloth[4]); block(wx - 21, by - 22, 9, 6);
    // the lodge of the masons, of their own stone
    K.stone(1, by - 17, 22, 18, S, true); K.lit(1, by - 17, 22, 17); K.door(5, by - 12, 7, 12); K.win(15, by - 13, 4, 5); K.roof(-1, by - 27, 26, 11, 'slate', 3); K.chim(17, by - 32, 4, 10);
    block(24, by, 9, 6); block(29, by - 6, 7, 5); block(58, by, 8, 6); for (let i = 0; i < 8; i++) px(36 + ri(0, 28), by, S[ri(3, 5)]); K.tuft(0, by); o.door = 8; return true;
  },
  // ---- the forge: 4 the steelworks, 5 the ember forge ----
  forge(K, lv, o) {
    if (lv < 4) return false;
    const { rc, px } = K, S = HPAL.stone, I = HPAL.iron, Wd = HPAL.wood, ST = ['#4e5a6e', '#8fb4d8', '#dfe9f7'];
    if (lv === 4) {
      K.begin(66, 74); const by = 73, x0 = 4, w = 40, wH = 26, wy = by - wH;
      // the stack: tall, of brick, banded with iron
      K.chim(x0 + 2, by - 71, 9, 50, HPAL.brick, true); for (const yy of [by - 62, by - 50, by - 38]) { rc(x0 + 1, yy, 11, 1, I[3]); px(x0 + 1, yy, I[5]); }
      K.brick(x0, wy, w, wH + 1); K.stone(x0, by - 4, w, 5); K.lit(x0, wy, w, wH); K.roof(x0 - 3, wy - 13, w + 6, 14, 'slate', 4);
      // a louvre on the ridge, the heat showing between its slats
      rc(x0 + 21, wy - 19, 11, 7, HPAL.beam[1]); for (let i = 0; i < 3; i++) { rc(x0 + 22, wy - 18 + i * 2, 9, 1, Wd[3]); rc(x0 + 22, wy - 17 + i * 2, 9, 1, '#ff7a2a'); } for (let r = 0; r < 4; r++) rc(x0 + 26 - r - 1, wy - 23 + r, r * 2 + 3, 1, HPAL.slate[r === 3 ? 1 : 3]); o.smoke.push([x0 + 26, wy - 24]); o.glow.push([x0 + 26, wy - 16, 10, 'coal']);
      // the wide door with the hearth glowing in it; ingots and a trough by it
      rc(x0 + 14, by - 19, 17, 19, '#140c0c'); rc(x0 + 13, by - 20, 19, 2, S[4]); rc(x0 + 13, by - 18, 1, 18, S[4]); rc(x0 + 31, by - 18, 1, 18, S[2]);
      K.stone(x0 + 17, by - 8, 11, 8); rc(x0 + 18, by - 10, 9, 3, '#ff7a2a'); rc(x0 + 20, by - 11, 5, 2, '#ffd35a'); o.glow.push([x0 + 22, by - 9, 24, 'coal']); o.door = x0 + 22;
      for (const wx of [x0 + 5, x0 + 34]) { K.win(wx, wy + 6, 3, 6); } K.win(x0 + 17, wy + 3, 11, 3);
      hHiBars(K, x0 + 1, by, 2, ST); hHiTrough(K, x0 + 33, by, 8);
      // the water wheel: a flume over its top, its shaft into the wall to the trip hammer inside
      const cx = 54, cy = by - 13, r = 10;
      for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; K.line(cx, cy, round(cx + cos(a) * (r - 1)), round(cy + sin(a) * (r - 1)), Wd[2]); }
      hHiRing(K, cx, cy, r, Wd[3]); hHiRing(K, cx, cy, r - 1, Wd[2]); for (let k = 0; k < 14; k++) { const a = k / 14 * TAU, x1 = round(cx + cos(a) * (r + 1)), y1 = round(cy + sin(a) * (r + 1)); px(x1, y1, Wd[4]); }
      rc(x0 + w, cy - 1, cx - x0 - w, 2, I[2]); rc(cx - 1, cy - 1, 3, 3, I[3]); px(cx - 1, cy - 1, I[5]);
      rc(cx - 3, by - 27, 17, 3, Wd[2]); rc(cx - 3, by - 27, 17, 1, Wd[4]); rc(cx - 2, by - 26, 15, 1, '#5f8fb0'); K.post(63, by, 25, Wd, 2);
      for (let y = by - 24; y < by - 2; y += 2) px(cx - 1 - (y & 2 ? 1 : 0), y, '#8fc3e0'); rc(cx - 12, by - 1, 24, 2, '#3d6a8a'); for (let x = cx - 11; x < cx + 12; x += 4) px(x, by - 1, '#8fc3e0');
      return true;
    }
    K.begin(66, 78); const by = 77, x0 = 6, w = 50, wH = 28, wy = by - wH, cx = x0 + 25, A = HPAL.ash, E = ['#5c1a10', '#a93a2a', '#ff7a2a', '#ffb347', '#ffd35a'];
    // the great chimney of black stone, flame at its mouth
    K.chim(cx - 6, by - 74, 12, 50, A); for (let y = by - 70; y < wy - 6; y += 7) { rc(cx - 3, y, 1, 3, E[1]); px(cx - 3, y + 1, E[2]); rc(cx + 3, y + 3, 1, 2, E[1]); } o.fire.push([cx, by - 75, 4]); o.glow.push([cx, by - 74, 20, 'coal']);
    K.stone(x0, wy, w, wH + 1, A, true); K.lit(x0, wy, w, wH); K.roof(x0 - 3, wy - 14, w + 6, 15, 'iron', 5);
    // ember vents in the walls, the fire showing through
    for (const vx of [x0 + 3, x0 + w - 5]) { rc(vx - 1, wy + 5, 4, 12, A[0]); rc(vx, wy + 6, 2, 10, E[0]); rc(vx, wy + 8, 2, 7, E[2]); rc(vx, wy + 10, 2, 3, E[4]); o.glow.push([vx + 1, wy + 11, 10, 'coal']); }
    // the great arch with the molten heart of it inside, an anvil before it
    hHiArch(K, cx - 9, by - 25, 18, 25, A, '#1a0a08'); rc(cx - 7, by - 9, 14, 4, E[1]); rc(cx - 6, by - 10, 12, 3, E[2]); rc(cx - 4, by - 12, 8, 3, E[3]); rc(cx - 2, by - 13, 4, 2, E[4]); rc(cx - 1, by - 14, 2, 1, '#fff1a8'); o.glow.push([cx, by - 10, 32, 'coal']); o.door = cx;
    hHiAnvil(K, cx - 3, by);
    // braziers each side of the door, a crate of ember stones, dark banners
    for (const bx of [x0 - 4, x0 + w - 1]) { rc(bx, by - 9, 6, 2, I[3]); rc(bx, by - 9, 6, 1, I[4]); rc(bx + 1, by - 7, 4, 1, I[2]); rc(bx + 2, by - 6, 2, 6, I[2]); rc(bx, by, 6, 1, I[1]); o.fire.push([bx + 3, by - 9, 2]); o.glow.push([bx + 3, by - 10, 14, 'coal']); }
    K.crate(x0 + 4, by, 7); for (let i = 0; i < 4; i++) { const ex = x0 + 5 + i * 2; rc(ex, by - 9 - (i & 1), 1, 3, E[3]); px(ex, by - 10 - (i & 1), E[4]); }
    hHiBanner(K, cx - 16, wy + 3, 14, '#15101a', '#2a1f2e', E[3]); hHiBanner(K, cx + 12, wy + 3, 14, '#15101a', '#2a1f2e', E[3]);
    return true;
  },
  // ---- the barracks: 4 the stone barracks, 5 the war college ----
  barracks(K, lv, o) {
    if (lv < 4) return false;
    const { rc, px } = K, S = HPAL.stone, Wd = HPAL.wood, I = HPAL.iron, cols = [['#8c3c27', '#e0d4b8'], ['#35435c', '#c9aa5c'], ['#34682f', '#e0d4b8'], ['#5c2c24', '#c9aa5c']];
    const slit = (x, y) => { rc(x, y, 1, 8, '#120d16'); rc(x - 1, y + 3, 3, 1, '#120d16'); rc(x - 1, y - 1, 3, 1, S[5]); };
    const rack = (x, y) => { K.post(x, y, 13, Wd, 1); K.post(x + 12, y, 13, Wd, 1); rc(x, y - 11, 13, 1, Wd[4]); rc(x, y - 4, 13, 1, Wd[2]); for (let i = 0; i < 4; i++) K.spear(x + 2 + i * 3, y - 1, 17 + (i & 1)); };
    const dummy = (x, y) => { rc(x, y - 16, 1, 16, Wd[3]); rc(x - 4, y - 12, 9, 1, Wd[3]); rc(x - 2, y - 13, 5, 8, HPAL.hay[1]); rc(x - 2, y - 13, 1, 8, HPAL.hay[3]); rc(x - 1, y - 17, 3, 3, HPAL.hay[2]); px(x, y - 16, HPAL.hay[0]); K.line(x - 2, y - 10, x + 2, y - 8, '#8c3c27'); };
    if (lv === 4) {
      K.begin(68, 74); const by = 73, x0 = 7, w = 54, wH = 36, wy = by - wH, cx = x0 + (w >> 1);
      hHiAshlar(K, x0, wy, w, wH + 1); K.lit(x0, wy, w, wH); rc(x0 - 1, wy + 17, w + 2, 2, S[4]); rc(x0 - 1, wy + 17, w + 2, 1, S[5]);
      // the walk along the top, on corbels, with its merlons
      rc(x0 - 1, wy - 2, w + 2, 3, S[3]); rc(x0 - 1, wy - 2, w + 2, 1, S[5]); for (let x = x0; x < x0 + w; x += 3) px(x, wy + 1, S[1]); hHiCren(K, x0 - 1, wy - 7, w + 2);
      // turrets at the corners, corbelled out, capped with slate, a banner on each
      for (const tx of [x0 - 5, x0 + w - 5]) {
        K.stone(tx, wy - 12, 10, 20, S, true); K.lit(tx, wy - 12, 10, 20); K.atop(() => { K.li(tx, wy - 12, 2, 20, .1); K.sh(tx + 7, wy - 12, 3, 20, .22); });
        for (let r = 0; r < 4; r++) rc(tx + 1 + r, wy + 8 + r, 8 - r * 2, 1, S[3 - (r >> 1)]);
        for (let r = 0; r < 12; r++) { const hw = round((r + 1) * .5); rc(tx + 5 - hw, wy - 24 + r, hw * 2, 1, HPAL.slate[r === 11 ? 1 : r < 2 ? 5 : 3]); px(tx + 5 - hw, wy - 24 + r, HPAL.slate[4]); }
        rc(tx + 4, wy - 7, 2, 5, '#120d16'); rc(tx + 5, wy - 35, 1, 11, Wd[4]); o.flag.push([tx + 5, wy - 35]);
      }
      for (const sx of [x0 + 7, x0 + 14, x0 + w - 15, x0 + w - 8]) { slit(sx, wy + 5); slit(sx, wy + 22); }
      // shields hung between the floors
      for (let i = 0; i < 3; i++) { const c = cols[i]; K.shield(x0 + 17 + i * 7, wy + 8, c[0], c[1]); }
      // the gate, its portcullis half up
      hHiArch(K, cx - 7, by - 21, 14, 21, S); for (let x = cx - 6; x <= cx + 6; x += 2) rc(x, by - 20, 1, 11, I[3]); for (let y = by - 19; y < by - 9; y += 3) rc(cx - 6, y, 13, 1, I[3]); for (let x = cx - 6; x <= cx + 6; x += 2) px(x, by - 9, I[5]);
      rc(cx - 9, by, 18, 1, S[4]); o.door = cx; K.lantern(cx - 11, by - 17); K.lantern(cx + 9, by - 17);
      rack(x0 + 1, by); dummy(x0 + w - 4, by); K.tuft(0, by); return true;
    }
    K.begin(68, 90); const by = 89, cx = 34, hx = 15, hw = 38, hy = by - 34;
    // the hall between two towers, its gable to the street, a bell in a cote at its point
    hHiAshlar(K, hx, hy, hw, 35); K.lit(hx, hy, hw, 34);
    K.gable(cx, hy - 20, hw + 2, 20, hHiCourse(K), 'slate');
    rc(cx - 4, hy - 31, 9, 9, S[3]); rc(cx - 4, hy - 31, 1, 9, S[5]); rc(cx + 4, hy - 31, 1, 9, S[1]); rc(cx - 2, hy - 29, 5, 6, '#120d16'); hHiBell(K, cx - 2, hy - 29); for (let r = 0; r < 4; r++) rc(cx - 1 - r, hy - 35 + r, 3 + r * 2, 1, HPAL.slate[r === 3 ? 1 : 4]); px(cx, hy - 36, '#ffd35a');
    hHiLancet(K, cx - 3, hy - 12, 7, 14, o);
    // the towers, square and taller, their roofs pointed, banners down their faces
    for (const tx of [1, 53]) {
      const ty = by - 54; hHiAshlar(K, tx, ty, 14, 55); K.lit(tx, ty, 14, 54); rc(tx - 1, ty, 16, 2, S[5]); rc(tx - 1, ty + 2, 16, 1, S[1]);
      for (let r = 0; r < 13; r++) { const h2 = round((r + 1) * .62); rc(tx + 7 - h2, ty - 13 + r, h2 * 2, 1, HPAL.slate[r === 12 ? 1 : r < 2 ? 5 : 3 + ((r + tx) & 1)]); }
      rc(tx + 7, ty - 25, 1, 12, Wd[4]); px(tx + 7, ty - 26, '#ffd35a'); o.flag.push([tx + 7, ty - 25]);
      slit(tx + 7, ty + 6); hHiBanner(K, tx + 5, ty + 18, 20); K.win(tx + 5, by - 14, 4, 6);
    }
    // the great door, windows either side, a pell to strike at and a butt to shoot at
    hHiArch(K, cx - 7, by - 22, 14, 22, S, HPAL.wood[2]); for (let x = cx - 6; x < cx + 7; x += 3) rc(x, by - 18, 1, 18, HPAL.wood[1]); rc(cx, by - 22, 1, 22, HPAL.beam[0]); for (const yy of [by - 15, by - 6]) rc(cx - 7, yy, 14, 1, I[2]); px(cx - 2, by - 10, I[5]); px(cx + 2, by - 10, I[5]); rc(cx - 9, by, 18, 1, S[4]); o.door = cx;
    for (const wx of [hx + 5, hx + hw - 10]) hHiLancet(K, wx, hy + 6, 5, 13, o);
    K.lantern(cx - 11, by - 18); K.lantern(cx + 9, by - 18); dummy(hx + 4, by);
    { const bx = hx + hw - 8; rc(bx, by - 10, 9, 9, HPAL.hay[1]); rc(bx, by - 10, 9, 1, HPAL.hay[3]); rc(bx + 1, by - 9, 7, 7, '#e0d4b8'); rc(bx + 2, by - 8, 5, 5, '#8c3c27'); rc(bx + 3, by - 7, 3, 3, '#e0d4b8'); px(bx + 4, by - 6, '#8c3c27'); rc(bx, by - 1, 1, 2, Wd[3]); rc(bx + 8, by - 1, 1, 2, Wd[3]); }
    return true;
  },
  // ---- the watchtower: 4 the ballista tower ----
  tower(K, lv, o) {
    if (lv < 4) return false;
    const { rc, px } = K, S = HPAL.stone, Wd = HPAL.wood, I = HPAL.iron;
    K.begin(42, 106); const by = 105, cx = 21, x0 = 10, w = 22, top = by - 72;
    // the battered foot, the shaft
    K.stone(x0 - 4, by - 11, w + 8, 12, S, true); for (let r = 0; r < 12; r++) { const ins = round((11 - r) / 3); if (ins) { K.g.clearRect(x0 - 4, by - 11 + r, ins, 1); K.g.clearRect(x0 + w + 4 - ins, by - 11 + r, ins, 1); } px(x0 - 4 + ins, by - 11 + r, S[5]); } rc(x0 - 1, by - 12, w + 2, 1, S[5]);
    K.stone(x0, top, w, by - top - 11, S, true); K.lit(x0 - 4, top, w + 8, by - top);
    // the fighting top: wider, on corbels with gaps between them, its merlons
    const py = top - 9, pw = w + 12, p0 = x0 - 6;
    K.stone(p0, py, pw, 9, S, true); K.lit(p0, py, pw, 9); rc(p0, py + 8, pw, 1, S[1]);
    for (let i = 0; i < 7; i++) { const kx = p0 + 1 + i * 5; rc(kx, top, 3, 4, S[3]); rc(kx, top, 3, 1, S[4]); px(kx + 1, top + 3, S[2]); if (i < 6) rc(kx + 3, top, 2, 2, '#120d16'); }
    hHiCren(K, p0, py - 5, pw);
    // the ballista: a stock on its post, its bow bent, a bolt laid in it, pointing out over the road
    const bx = cx + 1, bY = py - 9;
    rc(bx - 1, bY + 2, 2, 5, Wd[2]); rc(bx - 9, bY, 17, 2, Wd[3]); rc(bx - 9, bY, 17, 1, Wd[5]);
    for (let t = -7; t <= 7; t++) px(bx + 7 - round(abs(t) * abs(t) * .07), bY + 1 + t, t < 0 ? Wd[4] : Wd[2]);
    K.line(bx + 6, bY - 6, bx - 6, bY, HPAL.cloth[4]); K.line(bx + 6, bY + 8, bx - 6, bY + 1, HPAL.cloth[3]);
    rc(bx - 7, bY - 1, 17, 1, Wd[4]); px(bx + 11, bY - 1, I[5]); px(bx + 10, bY - 2, I[4]); px(bx + 10, bY, I[4]); px(bx - 7, bY - 2, '#e0d4b8'); px(bx - 6, bY - 2, '#d9532f');
    // a brazier to light the bolts, a banner, slits, the door
    rc(p0 + 2, py - 10, 5, 3, I[2]); rc(p0 + 3, py - 7, 3, 2, I[1]); o.fire.push([p0 + 4, py - 10, 2]); o.glow.push([p0 + 4, py - 11, 16, 'lamp']);
    rc(p0 + pw - 2, py - 24, 1, 19, Wd[4]); px(p0 + pw - 2, py - 25, '#ffd35a'); o.flag.push([p0 + pw - 2, py - 24]);
    for (const sy of [top + 8, top + 26, top + 44]) { rc(cx, sy, 1, 8, '#120d16'); rc(cx - 1, sy + 3, 3, 1, '#120d16'); rc(cx - 1, sy - 1, 3, 1, S[5]); }
    K.win(x0 + 3, top + 16, 3, 5); K.win(x0 + w - 6, top + 34, 3, 5);
    K.door(cx - 4, by - 13, 8, 12); rc(cx - 5, by - 15, 10, 2, S[5]); K.ivy(x0 - 4, by - 30, 8, 30); o.door = cx; o.man = [bx - 10, py + 2, py - 5, py + 3]; return true;
  },
  // ---- the healer: 2 the infirmary, 3 the house of mending ----
  healer(K, lv, o) {
    if (lv < 2) return false;
    const { rc, px, ri } = K, S = HPAL.stone, Wd = HPAL.wood, L = HPAL.leaf, FL = ['#e88bd0', '#ffd35a', '#e0d4b8', '#9bb8ff'], WH = ['#c9c3b0', '#e8e3d2', '#f6f2e4'];
    const herbs = (x0, x1, by) => { for (let x = x0; x < x1; x += 2) { const h = ri(2, 4); rc(x, by - h, 1, h, L[2 + (x & 1)]); px(x, by - h - 1, L[4]); px(x + 1, by - 1, L[2]); if (K.R() < .45) px(x + (K.R() < .5 ? 1 : 0), by - h, FL[ri(0, 3)]); } };
    const wattle = (x0, x1, y) => { for (let x = x0; x <= x1; x += 3) rc(x, y - 6, 1, 7, Wd[3]); for (const yy of [y - 5, y - 3]) for (let x = x0; x <= x1; x++) px(x, yy, Wd[(x + yy) % 3 === 0 ? 2 : 4]); };
    const leaf = (x, y) => { rc(x, y, 7, 8, WH[1]); rc(x, y, 1, 8, WH[2]); rc(x + 6, y, 1, 8, WH[0]); px(x + 3, y + 2, L[4]); rc(x + 2, y + 3, 3, 2, L[3]); px(x + 3, y + 5, L[2]); px(x, y + 8, WH[1]); px(x + 6, y + 8, WH[1]); px(x + 3, y + 8, WH[0]); };
    if (lv === 2) {
      K.begin(64, 50); const by = 49, x0 = 3, w = 42, wH = 17, wy = by - wH;
      K.chim(x0 + w - 11, wy - 23, 5, 13);
      K.daub(x0, wy, w, wH - 2); K.stone(x0, by - 3, w, 4); const xs = K.frame(x0, wy, w, wH - 2, 5); K.lit(x0, wy, w, wH);
      K.door(xs[1] + 2, by - 14, 7, 12); for (const i of [2, 3, 4]) K.win(xs[i] + 3, wy + 4, 4, 6, { shut: '#47714a', box: i === 3 });
      K.roof(x0 - 3, wy - 17, w + 6, 18, 'thatch', 4);
      rc(xs[1] - 4, wy + 1, 4, 1, HPAL.iron[3]); leaf(xs[1] - 7, wy + 2);
      // the herb garden: wattle round beds of herbs and flowers; white cloths drying on a line
      const gx = x0 + w + 1; rc(gx, by - 2, 63 - gx, 3, HPAL.dirt[2]); herbs(gx + 1, 63, by - 1); wattle(gx, 62, by);
      K.post(gx + 1, by, 18, Wd, 1); K.post(62, by, 18, Wd, 1); rc(gx + 1, by - 17, 62 - gx, 1, HPAL.cloth[2]); for (const [lx, lw] of [[gx + 3, 5], [gx + 10, 6]]) { rc(lx, by - 16, lw, 6, WH[1]); rc(lx, by - 16, lw, 1, WH[2]); rc(lx + lw - 1, by - 15, 1, 5, WH[0]); }
      for (let i = 0; i < 4; i++) K.tuft(ri(0, 3), by); o.door = xs[1] + 5; return true;
    }
    K.begin(64, 74); const by = 73, x0 = 4, w = 30, wH = 30, wy = by - wH, cx = x0 + 15;
    // the hall of mending: stone, its steep gable to the street, a bell at its point
    hHiAshlar(K, x0, wy, w, wH + 1); K.lit(x0, wy, w, wH);
    K.gable(cx, wy - 24, w + 2, 24, hHiCourse(K), 'slate');
    rc(cx - 4, wy - 35, 9, 9, S[3]); rc(cx - 4, wy - 35, 1, 9, S[5]); rc(cx + 4, wy - 35, 1, 9, S[1]); rc(cx - 2, wy - 33, 5, 6, '#120d16'); hHiBell(K, cx - 2, wy - 33); for (let r = 0; r < 4; r++) rc(cx - 1 - r, wy - 39 + r, 3 + r * 2, 1, HPAL.slate[r === 3 ? 1 : 4]); rc(cx, wy - 41, 1, 2, '#c9a03a'); px(cx, wy - 42, '#ffd35a');
    hHiLancet(K, cx - 3, wy - 14, 7, 18, o);
    K.door(cx - 4, by - 14, 8, 13, { two: true }); for (let r = 0; r < 4; r++) { rc(cx - 4 + r, by - 18 + r, 1, 1, S[5]); rc(cx + 3 - r, by - 18 + r, 1, 1, S[4]); } rc(cx - 1, by - 19, 2, 1, S[5]);
    for (const wx of [x0 + 4, x0 + w - 8]) hHiLancet(K, wx, wy + 13, 4, 10, o);
    // a white banner with the green leaf, on a bracket
    rc(x0 - 3, wy + 3, 5, 1, HPAL.iron[3]); leaf(x0 - 3, wy + 4);
    // the cloister: a walk of arches under a lean-to, the herb garth before it
    const ax = x0 + w, aw = 63 - ax;
    K.roof(ax - 1, by - 23, aw + 1, 8, 'slate', 0); hHiAshlar(K, ax, by - 16, aw, 17, S, 0); K.lit(ax, by - 16, aw, 16);
    for (let i = 0; i < 3; i++) hHiArch(K, ax + 3 + i * 9, by - 13, 6, 13, S, '#1d1a26');
    rc(ax, by - 3, aw, 4, HPAL.dirt[2]); herbs(ax + 1, 63, by); for (let x = ax; x < 63; x += 4) px(x, by, S[4]);
    K.ivy(x0 + w - 6, wy + 2, 6, 20); o.door = cx; return true;
  },
  // ---- the tavern: 2 the inn, 3 the feast hall ----
  tavern(K, lv, o) {
    if (lv < 2) return false;
    const { rc, px } = K, S = HPAL.stone, Wd = HPAL.wood, B = HPAL.beam;
    const mug = [[1, 1, '#e0d4b8'], [2, 1, '#e0d4b8'], [3, 1, '#e0d4b8'], [1, 2, '#c9aa5c'], [2, 2, '#c9aa5c'], [3, 2, '#c9aa5c'], [1, 3, '#c9aa5c'], [2, 3, '#c9aa5c'], [3, 3, '#c9aa5c'], [4, 2, '#e0d4b8'], [5, 2, '#e0d4b8'], [4, 3, '#e0d4b8']];
    if (lv === 2) {
      K.begin(68, 64); const by = 63, x0 = 3, w = 42, gH = 18, uH = 14, gy = by - gH, uy = gy - uH;
      // the stable wing first, lower, to the right: boards, a half door, the loft and its hay, a trough
      const sx = x0 + w + 1, sw = 67 - sx;
      K.plank(sx, by - 19, sw, 20); K.stone(sx, by - 2, sw, 3); K.lit(sx, by - 19, sw, 19); K.roof(sx - 2, by - 28, sw + 2, 10, 'wood', 0);
      rc(sx + 3, by - 14, 9, 13, '#120d16'); K.board(sx + 3, by - 7, 9, 6); rc(sx + 2, by - 15, 11, 1, B[3]); rc(sx + 2, by - 14, 1, 14, B[2]); rc(sx + 12, by - 14, 1, 14, B[2]); rc(sx + 4, by - 13, 3, 1, '#5a3d26'); px(sx + 5, by - 12, '#5a3d26');
      rc(sx + 14, by - 17, 5, 5, '#120d16'); rc(sx + 13, by - 18, 7, 1, B[3]); for (let i = 0; i < 6; i++) px(sx + 14 + (i % 5), by - 13 - (i & 1), HPAL.hay[1 + (i % 3)]); rc(sx + 13, by - 21, 7, 1, B[2]); px(sx + 16, by - 20, HPAL.iron[4]);
      hHiTrough(K, sx + 12, by, 8); for (let i = 0; i < 3; i++) { rc(sx + 13 + i * 2, by - 7, 2, 3, HPAL.hay[2 + (i & 1)]); }
      // the inn: stone below, a jettied timber floor above, tiles, the sign on its bracket
      K.stone(x0, gy, w, gH + 1, S, true); K.lit(x0, gy, w, gH);
      K.door(x0 + 19, by - 15, 9, 14, { two: true }); K.win(x0 + 3, gy + 5, 5, 6); K.win(x0 + 32, gy + 5, 5, 6, { box: true });
      K.daub(x0 - 2, uy, w + 4, uH); const us = K.frame(x0 - 2, uy, w + 4, uH, 5); for (const i of [0, 1, 3, 4]) K.win(us[i] + 3, uy + 4, 4, 5, { shut: '#8c3c27' });
      K.lit(x0 - 2, uy, w + 4, uH); K.atop(() => K.sh(x0, gy, w, 2, .3)); for (let i = 0; i < 6; i++) rc(x0 + i * 8, gy - 1, 2, 2, B[1]);
      K.chim(x0 + 6, uy - 25, 6, 15, HPAL.brick, true); K.roof(x0 - 5, uy - 17, w + 10, 18, 'tile', 5);
      { const dx = x0 + 26, dy = uy - 12; rc(dx - 1, dy + 3, 9, 7, HPAL.plaster[2]); K.win(dx + 1, dy + 4, 5, 5); for (let r = 0; r < 4; r++) rc(dx + 3 - r - 1, dy + r, r * 2 + 3, 1, HPAL.tile[r === 3 ? 1 : 3]); }
      rc(x0 + 9, gy + 1, 8, 1, HPAL.iron[3]); px(x0 + 9, gy + 2, HPAL.iron[3]); K.sign(x0 + 10, gy + 1, mug); K.lantern(x0 + 29, by - 13);
      K.barrel(x0 + 1, by); K.barrel(x0 + 7, by); return true;
    }
    K.begin(68, 74); const by = 73, x0 = 3, w = 62, wH = 25, wy = by - wH, cx = 34;
    // the long, high hall: a stone footing, plaster between great posts, a steep roof with a louvre for the smoke of its fire
    K.stone(x0, by - 7, w, 8, S, true); K.daub(x0, wy, w, wH - 7); const xs = K.frame(x0, wy, w, wH - 6, 7); K.lit(x0, wy, w, wH);
    K.chim(x0 + w - 10, wy - 30, 6, 16, HPAL.brick, true); K.roof(x0 - 3, wy - 26, w + 6, 27, 'tile', 9);
    rc(cx - 6, wy - 32, 12, 7, B[1]); for (let i = 0; i < 3; i++) { rc(cx - 5, wy - 31 + i * 2, 10, 1, Wd[3]); rc(cx - 5, wy - 30 + i * 2, 10, 1, '#120d16'); } for (let r = 0; r < 4; r++) rc(cx - 2 - r, wy - 36 + r, 4 + r * 2, 1, HPAL.tile[r === 3 ? 1 : 3 + (r & 1)]); o.smoke.push([cx, wy - 37]);
    // tall windows, every one lit at night, banners hung beside the porch
    for (const i of [0, 1, 5, 6]) K.win(xs[i] + 3, wy + 3, 4, 12);
    for (const i of [2, 5]) hHiBanner(K, xs[i] - 2 - (i === 5 ? 1 : 0), wy + 2, 12);
    // the great doors under a gabled porch, its barge boards crossed above it; barrels, a bench, lanterns
    K.gable(cx, by - 31, 22, 12, (x, y, ww, r) => rc(x, y, ww, 1, Wd[r % 3 === 2 ? 1 : 3 + (r & 1)]), 'tile');
    for (const s of [-1, 1]) { K.line(cx - s, by - 33, cx + s * 5, by - 39, Wd[4], 2); px(cx + s * 6, by - 39, Wd[5]); }
    K.post(cx - 11, by - 1, 20, Wd, 2); K.post(cx + 9, by - 1, 20, Wd, 2); K.door(cx - 6, by - 17, 12, 16, { two: true }); rc(cx - 8, by, 16, 1, S[4]);
    rc(cx - 3, by - 23, 6, 1, HPAL.iron[3]); K.sign(cx - 3, by - 23, mug);
    K.lantern(cx - 14, by - 15); K.lantern(cx + 12, by - 15);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 3 - r; i++) K.barrel(x0 + 1 + i * 6 + r * 3, by - r * 7);
    rc(x0 + w - 18, by - 4, 14, 1, Wd[4]); rc(x0 + w - 17, by - 3, 1, 3, Wd[2]); rc(x0 + w - 6, by - 3, 1, 3, Wd[2]); K.barrel(x0 + w - 4, by);
    o.door = cx; return true;
  },
  // ---- the kennel: 4 the beastmasters' lodge ----
  kennel(K, lv, o) {
    if (lv < 4) return false;
    const { rc, px, ri } = K, Wd = HPAL.wood, I = HPAL.iron, St = HPAL.stone; K.begin(66, 58); const by = 57, fh = 16;
    // the yard and its pens: stone footings, iron bars
    rc(1, by - 2, 64, 3, HPAL.dirt[2]); for (let i = 0; i < 46; i++) px(1 + ri(0, 63), by - ri(0, 2), HPAL.dirt[ri(1, 4)]); for (let i = 0; i < 22; i++) px(2 + ri(0, 61), by - ri(0, 2), HPAL.hay[ri(1, 3)]);
    for (const [x0, x1] of [[1, 18], [47, 64]]) { K.stone(x0, by - 5, x1 - x0 + 1, 4); for (let x = x0 + 1; x < x1; x += 2) rc(x, by - fh, 1, fh - 5, I[3]); rc(x0, by - fh, x1 - x0 + 1, 1, I[4]); rc(x0, by - fh + 5, x1 - x0 + 1, 1, I[2]); for (let x = x0; x <= x1; x += 6) { rc(x, by - fh - 1, 2, fh - 2, St[3]); rc(x, by - fh - 1, 1, fh - 2, St[5]); px(x, by - fh - 2, St[4]); } }
    // the lodge: two floors of stone, slate, a carved head over its door
    const hx = 19, hw = 28, wy = by - 27;
    hHiAshlar(K, hx, wy, hw, 28); K.lit(hx, wy, hw, 27); rc(hx - 1, wy + 12, hw + 2, 1, St[5]);
    K.chim(hx + hw - 7, wy - 19, 5, 11); K.roof(hx - 3, wy - 14, hw + 6, 15, 'slate', 5);
    K.door(30, by - 11, 7, 11, { dark: true }); K.win(hx + 3, wy + 15, 4, 5); K.win(hx + hw - 7, wy + 15, 4, 5); K.win(hx + 4, wy + 4, 4, 5); K.win(hx + hw - 8, wy + 4, 4, 5);
    { const h = 33, y = wy + 3, F = ['#3d3844', '#6f6878', '#9a93a3']; rc(h - 3, y, 7, 5, F[1]); rc(h - 2, y + 5, 5, 2, F[1]); rc(h - 1, y + 7, 3, 1, F[0]); px(h - 3, y - 1, F[2]); px(h - 4, y - 2, F[2]); px(h + 3, y - 1, F[2]); px(h + 4, y - 2, F[2]); px(h - 2, y + 2, F[0]); px(h + 2, y + 2, F[0]); rc(h - 1, y + 4, 3, 1, F[2]); px(h, y + 6, '#e8e3d2'); rc(h - 3, y, 7, 1, F[2]); }
    // a cage in the near pen, with hay on its floor; a hawk on its perch by the far one; the trough, a bone
    rc(4, by - 14, 11, 10, '#120d16'); for (let x = 4; x < 15; x += 2) rc(x, by - 14, 1, 10, I[4]); rc(3, by - 15, 13, 1, I[3]); rc(3, by - 4, 13, 1, I[2]); for (let x = 5; x < 14; x += 2) { px(x, by - 5, HPAL.hay[2]); px(x, by - 6, HPAL.hay[x % 4 === 1 ? 3 : 1]); }
    K.post(58, by - 3, 22, Wd, 1); rc(54, by - 24, 9, 1, Wd[4]); rc(54, by - 23, 9, 1, Wd[1]); hHiHawk(K, 55, by - 32);
    hHiTrough(K, 48, by, 8); rc(40, by - 1, 5, 1, '#e8e3d2'); px(39, by - 2, '#e8e3d2'); px(45, by - 2, '#e8e3d2');
    K.post(hx - 1, by - 2, 24, Wd, 1); o.flag.push([hx - 1, by - 25]); K.lantern(hx + 6, by - 12); K.lantern(hx + hw - 9, by - 12);
    K.tuft(0, by); K.tuft(62, by); o.door = 33; return true;
  }
};
