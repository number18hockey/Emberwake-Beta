// ============================================================
//  THE HEARTH: pictures for the crafts the town takes up late (2-art.js has the kit; 26-high-art.js the helpers borrowed here).
//    the windmill   a post mill on its trestle; a tower mill of rubble with its granary up on staddle stones; the great mill
//                   of brick, a stage round it and a fantail behind its cap, a tiled granary and a cart at its foot. The sails
//                   are not in the picture: they are drawn live, turning about the hub (o.sail)
//    the spire      the alchemist's crooked tower and the still in its lean-to; the witch's tower, a cauldron on its balcony,
//                   a moon on its hat, ivy; the star tower, open at the top, a star-glass and an armillary up there, a crystal over all
//    the shrine     a runestone and its candles; a trilithon on a paved dais between two lesser stones; a circle of stones about
//                   an altar and its crystal. The runes glow after dark
// ============================================================
HDRAW.mill = function (K, lv, o) {
  const { rc, px, ri } = K, Wd = HPAL.wood, B = HPAL.beam, S = HPAL.stone, I = HPAL.iron, P = HPAL.plaster, Cl = HPAL.cloth, WL = [Wd[1], Wd[2], Wd[3], Wd[4], Wd[5]];
  // a round tower narrowing as it rises (hw(y): its half width at a row): laid square by fill, pared to its batter, rounded by light
  const tower = (cx, top, bot, hT, hB, fill) => {
    const hw = y => round(hT + (hB - hT) * (y - top) / max(1, bot - top));
    fill(cx - hB, top, hB * 2, bot - top + 1);
    for (let y = top; y <= bot; y++) { const w = hw(y); K.g.clearRect(cx - hB, y, hB - w, 1); K.g.clearRect(cx + w, y, hB - w, 1); }
    K.atop(() => { for (let y = top; y <= bot; y++) { const w = hw(y), x = cx - w, n = w * 2, a = round(n * .14), b = round(n * .32), c = round(n * .62), d = round(n * .82); K.li(x, y, a, 1, .16); K.li(x + a, y, b - a, 1, .06); K.sh(x + c, y, d - c, 1, .14); K.sh(x + d, y, n - d, 1, .32); } });
    return hw;
  };
  // the cap: boat-shaped, its keel along the top, so from the front it swells up to a ridge; thatched, or slated. The curb it
  // turns on beneath it
  const cap = (cx, y, w, h, thatch) => {
    const T = HPAL.thatch, SL = HPAL.slate;
    for (let r = 0; r < h; r++) {
      const hw = max(1, round(w / 2 * (1 - pow(1 - (r + 1) / h, thatch ? 2 : 1.7))));
      for (let x = -hw; x < hw; x++) {
        const u = (x + hw + .5) / (hw * 2), sd = u < .22 ? 1 : u > .72 ? -1 : 0, off = (r >> 1) & 1 ? 1 : 0;
        px(cx + x, y + r, thatch ? T[clamp((r % 4 === 3 ? 1 : 2 + ((hh(cx + x, r >> 1, 77) * 2.6) | 0)) + sd, 0, 5)] : r % 2 === 1 ? SL[sd > 0 ? 3 : 1] : SL[clamp(3 + sd - ((x + off) % 3 === 0 ? 1 : 0), 0, 5)]);
      }
    }
    if (thatch) for (let x = -(w >> 1); x < (w >> 1); x++) if (hh(x, 1, 5) < .6) px(cx + x, y + h, T[1]);
    rc(cx - (w >> 1) - 1, y + h, w + 2, 2, B[2]); rc(cx - (w >> 1) - 1, y + h, w + 2, 1, thatch ? B[4] : P[3]); px(cx - 1, y, thatch ? T[5] : SL[5]); px(cx, y, thatch ? T[3] : SL[4]);
  };
  // the windshaft's end, where the sails are made fast: an iron-bound block (the hub itself is drawn with the sails)
  const poll = (x, y) => { rc(x - 2, y - 3, 4, 6, B[1]); rc(x - 3, y - 2, 6, 4, B[1]); rc(x - 2, y - 2, 4, 4, I[2]); px(x - 2, y - 2, I[4]); };
  // a staddle stone: a tapering foot (h tall) under a round cap, so that no rat climbs to the grain
  const staddle = (x, y, h = 7) => {
    for (let r = 0; r < h; r++) { const hw = r < h * .45 ? 2 : 1; rc(x - hw, y - r, hw * 2 + 1, 1, S[3]); px(x - hw, y - r, S[4]); px(x + hw, y - r, S[1]); }
    rc(x - 3, y - h - 2, 7, 1, S[5]); rc(x - 4, y - h - 1, 9, 1, S[3]); px(x - 4, y - h - 1, S[4]); px(x + 4, y - h - 1, S[1]); rc(x - 3, y - h, 7, 1, S[1]);
  };
  // a loose stair of three treads up to a granary's door (it is pulled away at night)
  const steps = (x, y, w) => { for (let s = 0; s < 3; s++) { const sy = y - 2 - s * 3; rc(x, sy, w, 3, Wd[3]); rc(x, sy, w, 1, Wd[5]); rc(x, sy + 2, w, 1, Wd[1]); rc(x + w - 1, sy, 1, 3, Wd[1]); } };
  // a slatted vent, to keep the grain dry and cool
  const vent = (x, y, w, h) => { rc(x - 1, y - 1, w + 2, h + 2, B[1]); for (let r = 0; r < h; r++) rc(x, y + r, w, 1, r & 1 ? '#120d16' : Wd[3]); };
  // a round-headed door in a stone wall
  const adoor = (x, y, w, h) => { hHiArch(K, x, y, w, h, S, Wd[2]); for (let i = 1; i < w; i += 2) rc(x + i, y + (w >> 1), 1, h - (w >> 1), Wd[1]); rc(x, y + h - 4, w, 1, I[2]); rc(x, y + (w >> 1) + 1, w, 1, I[2]); px(x + w - 2, y + h - 7, I[5]); rc(x - 2, y + h, w + 4, 1, S[4]); o.door = x + (w >> 1); };
  const flour = (x, w, y) => { for (let i = 0; i < w >> 1; i++) px(x + ri(0, w - 1), y - ri(0, 1), P[ri(3, 4)]); };
  if (lv <= 1) {
    // ---- the post mill: a boarded body on one great post, the trestle under it, steps up to its door, a tail pole to turn it by ----
    K.begin(40, 70); const by = 69, x0 = 13, w = 14, cx = 20, wy = 27, sy = 47;   // the body: x0.., from wy down to sy - 1
    // the trestle, of old dark oak: brick piers, the crosstree on them, the post, the quarterbars braced up to it
    for (const p of [6, 28]) { K.brick(p, by - 4, 6, 5); rc(p, by - 4, 6, 1, HPAL.brick[4]); }
    rc(4, by - 7, 32, 3, B[3]); rc(4, by - 7, 32, 1, B[4]); rc(4, by - 5, 32, 1, B[1]); for (const ex of [4, 34]) { rc(ex, by - 7, 2, 3, Wd[4]); px(ex + (ex === 4 ? 1 : 0), by - 6, Wd[2]); }
    K.post(cx - 2, by - 8, by - 9 - sy - 1, B, 4); K.line(7, by - 8, cx - 3, by - 18, B[3], 2); K.line(32, by - 8, cx + 1, by - 18, B[2], 2);
    // the tail pole, from under the body down to the wheel it is pushed round on
    K.line(x0 + 1, sy + 2, 5, by - 4, B[3], 2); hHiRing(K, 5, by - 3, 3, Wd[4]); px(3, by - 5, Wd[5]); K.line(3, by - 3, 7, by - 3, Wd[2]); K.line(5, by - 5, 5, by - 1, Wd[2]); px(5, by - 3, I[4]);
    // the body: weatherboard under a boarded gable, the crown tree it turns on beneath it
    K.board(x0, wy, w, sy - wy, WL); rc(x0, wy, 1, sy - wy, Wd[5]); rc(x0 + w - 1, wy, 1, sy - wy, B[2]); K.lit(x0, wy, w, sy - wy);
    for (let r = 0; r < 8; r++) { const hw = round((r + 1) * (w / 2 + 1) / 8), y = wy - 8 + r, k = (r + 1) % 3; rc(cx - hw, y, hw * 2, 1, WL[k === 0 ? 4 : k === 2 ? 1 : 3]); px(cx - hw - 1, y, B[4]); px(cx - hw - 2, y + 1, B[3]); px(cx + hw, y, B[2]); px(cx + hw + 1, y + 1, B[1]); }
    rc(cx - 1, wy - 11, 2, 3, B[3]); px(cx - 1, wy - 11, B[4]); K.atop(() => K.sh(x0, wy, w, 2, .3));
    K.win(x0 + 2, wy + 10, 3, 4); K.door(x0 + 8, sy - 10, 5, 10, { keep: 1 });
    rc(x0 - 1, sy, w + 2, 2, B[2]); rc(x0 - 1, sy, w + 2, 1, B[3]); rc(x0 + 6, sy - 1, 8, 1, Wd[4]);
    poll(cx, wy - 2); o.sail.push([cx, wy - 2, 20]);
    // the steps from its door down to the ground, a hand rail beside them
    for (let y = sy + 2; y <= by; y++) { const xl = round(x0 + 7 + (y - sy - 2) * 10 / (by - sy - 2)); px(xl, y, Wd[4]); px(xl + 6, y, Wd[2]); if ((by - y) % 3 === 0) rc(xl + 1, y, 5, 1, Wd[5]); else if ((by - y) % 3 === 2) rc(xl + 1, y, 5, 1, Wd[1]); }
    K.line(x0 + 14, sy - 5, x0 + 24, by - 8, Wd[3]); rc(x0 + 24, by - 8, 1, 8, Wd[3]);
    K.sack(33, by, P); flour(10, 28, by); K.tuft(0, by); o.door = 31; return;
  }
  if (lv === 2) {
    // ---- the tower mill: rubble stone narrowing as it rises, a boat-shaped cap of thatch; its granary up on staddle stones ----
    K.begin(62, 84); const by = 83, tx = 24, cy = 22, ch = 12, top = cy + ch + 2, gx = 40, gw = 21, gf = by - 11, gh = 13, gy = gf - gh;
    // the granary: boards on a sill on the staddles, a thatched roof, a slatted vent, its door and the loose stair to it
    for (const sx of [43, 50, 57]) staddle(sx, by);
    K.board(gx, gy, gw, gh); for (const x of [gx, gx + 10, gx + gw - 2]) { rc(x, gy, 2, gh, B[2]); rc(x, gy, 1, gh, B[3]); } K.lit(gx, gy, gw, gh);
    K.door(gx + 13, gy + 3, 5, gh - 3, { keep: 1 }); vent(gx + 4, gy + 4, 4, 5);
    rc(gx - 1, gf, gw + 2, 2, B[2]); rc(gx - 1, gf, gw + 2, 1, B[4]);
    K.roof(gx - 3, gy - 12, gw + 6, 12, 'thatch', 3);
    steps(gx + 12, by, 7); K.sack(gx + 4, by, Cl);
    // the tower, its door and little windows, the cap on its curb
    const hw = tower(tx, top, by, 6, 11, (x, y, w, h) => K.stone(x, y, w, h, S, true));
    adoor(tx - 4, by - 12, 8, 12); K.win(tx - 5, by - 31, 3, 4); K.win(tx + 2, by - 44, 3, 4);
    cap(tx, cy, 22, ch, 1); poll(tx, cy + ch - 5); o.sail.push([tx, cy + ch - 5, 23]);
    K.lantern(tx + 6, by - 15); K.sack(tx - 11, by, P); K.sack(tx - 7, by, Cl); flour(tx - 10, 22, by); K.tuft(1, by); return;
  }
  // ---- the great mill: a tall tower of brick, a stage round it, a bigger cap turned to the wind by its fantail; a granary under
  //      tiles; a cart at its foot ----
  K.begin(64, 96); const by = 95, tx = 27, cy = 19, ch = 14, top = cy + ch + 2, gx = 41, gw = 20, gh = 19, gf = by - 11, gy = gf - gh;
  // the granary: two floors of boards on staddles, a loft door and its hoist, tiles, the loose stair
  for (const sx of [44, 51, 58]) staddle(sx, by);
  K.board(gx, gy, gw, gh); for (const x of [gx, gx + gw - 2]) { rc(x, gy, 2, gh, B[2]); rc(x, gy, 1, gh, B[3]); } rc(gx, gy + 9, gw, 1, B[2]); K.lit(gx, gy, gw, gh);
  K.door(gx + 12, gy + 10, 5, gh - 10, { keep: 1 }); vent(gx + 4, gy + 11, 4, 5); vent(gx + 4, gy + 2, 4, 4);
  rc(gx + 11, gy + 1, 7, 8, B[1]); rc(gx + 12, gy + 2, 5, 7, '#120d16'); rc(gx + 12, gy + 2, 2, 7, Wd[3]); rc(gx + 12, gy + 2, 1, 7, Wd[5]);
  rc(gx - 1, gf, gw + 2, 2, B[2]); rc(gx - 1, gf, gw + 2, 1, B[4]);
  K.roof(gx - 3, gy - 13, gw + 6, 13, 'tile', 4);
  rc(gx + 14, gy - 3, 8, 2, B[2]); rc(gx + 14, gy - 3, 8, 1, B[4]); rc(gx + 20, gy - 1, 1, 9, Cl[3]); K.sack(gx + 18, gy + 12, P);
  rc(gx + 10, gy - 26, 1, 14, Wd[4]); px(gx + 10, gy - 27, '#ffd35a'); o.flag.push([gx + 10, gy - 26]);
  steps(gx + 11, by, 7); K.sack(gx + 2, by, Cl); K.sack(gx + 18, by, P);
  // the tower: brick on a plinth of stone, its windows dressed with stone, its door
  const hw = tower(tx, top, by - 6, 8, 12, (x, y, w, h) => K.brick(x, y, w, h));
  K.stone(tx - 13, by - 5, 26, 6, S, true); rc(tx - 13, by - 6, 26, 1, S[5]); K.lit(tx - 13, by - 5, 26, 6);
  adoor(tx - 4, by - 15, 9, 15);
  for (const [wx, wy] of [[tx - 7, by - 34], [tx + 3, by - 47], [tx - 2, top + 4]]) { rc(wx - 1, wy - 2, 5, 1, S[5]); K.win(wx, wy, 3, 5); }
  // the stage round it, braced from below, the door out onto it
  const sg = 58, hs = hw(sg) + 6;
  for (const s of [-1, 1]) K.line(tx + s * (hs - 2), sg + 2, tx + s * (hw(sg + 10) - 1), sg + 10, B[2]);
  rc(tx - 2, sg - 9, 5, 9, '#120d16'); rc(tx - 3, sg - 10, 7, 1, S[5]);
  rc(tx - hs, sg, hs * 2, 2, Wd[3]); rc(tx - hs, sg, hs * 2, 1, Wd[5]); rc(tx - hs, sg + 2, hs * 2, 1, B[1]);
  for (let x = tx - hs; x < tx + hs; x += 3) rc(x, sg - 5, 1, 5, Wd[2]); rc(tx - hs, sg - 5, hs * 2, 1, Wd[4]); rc(tx - hs, sg - 3, hs * 2, 1, Wd[2]);
  // the fantail on its frame behind the cap: it turns the cap into the wind by itself
  { const fx = tx, fy = cy - 6, rx = 3.6, ry = 6.4; K.line(tx - 4, cy + 3, fx - 1, fy + 2, B[2]); K.line(tx + 4, cy + 3, fx + 1, fy + 2, B[1]);
    for (let y = -7; y <= 7; y++) for (let x = -4; x <= 4; x++) { const u = x / rx, v = y / ry, d = sqrt(u * u + v * v), a = (atan2(v, u) + TAU + .3) % (TAU / 6); if (d > 1 || d < .3 || a > TAU / 6 * .62) continue; px(fx + x, fy + y, u + v < -.4 ? P[4] : u + v > .5 ? P[1] : P[3]); }
    rc(fx, fy, 1, 1, I[4]); px(fx - 1, fy, B[1]); }
  cap(tx, cy, 26, ch); poll(tx, cy + ch - 6); o.sail.push([tx, cy + ch - 6, 26]);
  // a cart at its foot, its shafts down on the ground, sacks in it
  { const x = 0, y = by; K.line(x + 3, y - 7, x, y, Wd[2]); K.sack(x + 4, y - 9, Cl); K.sack(x + 9, y - 9, Cl); K.sack(x + 6, y - 12, P);
    rc(x + 2, y - 8, 13, 3, Wd[3]); rc(x + 2, y - 8, 13, 1, Wd[5]); rc(x + 2, y - 6, 13, 1, Wd[1]); for (const sx of [x + 2, x + 8, x + 14]) rc(sx, y - 10, 1, 5, Wd[2]);
    hHiRing(K, x + 9, y - 4, 4, Wd[1]); hHiRing(K, x + 9, y - 4, 3, Wd[4]); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + .3; K.line(x + 9, y - 4, round(x + 9 + cos(a) * 3), round(y - 4 + sin(a) * 3), Wd[2]); } rc(x + 8, y - 5, 2, 2, I[3]); }
  K.lantern(tx + 7, by - 17); flour(tx - 8, 20, by); K.tuft(38, by);
};

HDRAW.spire = function (K, lv, o) {
  const { rc, px } = K, S = HPAL.stone, Wd = HPAL.wood, B = HPAL.beam, I = HPAL.iron, SL = HPAL.slate, L = HPAL.leaf, CU = HPAL.tile;
  const PU = ['#2e1d44', '#5c3c8c', '#9a6be0', '#c58cf2', '#f3e8ff'], GR = ['#1b2a1a', '#3f9a48', '#8fe07c', '#c8f07c'], GD = ['#5a4316', '#8a6a1e', '#c9a03a', '#ffd35a', '#fff1a8'];
  // a light of its own colour: it opens the dark about it, but a glow of the kind 'fire' puts no lamp's yellow on it
  const shine = (x, y, r) => o.glow.push([x, y, r, 'fire']);
  // a steep cone of slate, the witch's hat: laid in courses, light on its left, flaring to its eaves (fl), its tip bent over
  // (bend: how far). Says where its tip is
  const cone = (cx, y, w, h, bend, fl = 1) => {
    let tip = cx;
    for (let r = 0; r < h; r++) {
      const t = (r + 1) / h, hw = w / 2 * pow(t, fl) + (r >= h - 2 ? 1 : 0), dx = bend * (1 - t) * (1 - t), x0 = round(cx - hw + dx), x1 = max(x0 + 1, round(cx + hw + dx)), off = ((r / 3) | 0) & 1 ? 2 : 0;
      if (!r) tip = x0;
      for (let x = x0; x < x1; x++) { const u = (x - x0 + .5) / (x1 - x0); px(x, y + r, SL[r === h - 1 ? 0 : r % 3 === 2 ? 1 : x === x0 ? 5 : (x + off) % 4 === 0 ? 2 : u < .3 ? 4 : u > .72 ? 2 : 3]); }
    }
    K.atop(() => { K.sh(round(cx - w / 2), y + h, w, 2, .34); K.sh(round(cx - w / 2), y + h + 2, w, 1, .14); });
    return tip;
  };
  // a round tower: hw(y) its half width at a row; laid square by fill, pared to its round, rounded by light on its left
  const shaft = (cx, top, bot, hw, fill) => {
    let m = 0; for (let y = top; y <= bot; y++) m = max(m, hw(y));
    fill(cx - m, top, m * 2, bot - top + 1);
    for (let y = top; y <= bot; y++) { const w = hw(y); K.g.clearRect(cx - m, y, m - w, 1); K.g.clearRect(cx + w, y, m - w, 1); }
    K.atop(() => { for (let y = top; y <= bot; y++) { const w = hw(y), x = cx - w, n = w * 2, a = round(n * .14), b = round(n * .32), c = round(n * .62), d = round(n * .82); K.li(x, y, a, 1, .16); K.li(x + a, y, b - a, 1, .06); K.sh(x + c, y, d - c, 1, .14); K.sh(x + d, y, n - d, 1, .32); } });
  };
  // a round-headed door of planks in a stone wall, iron-strapped, its step
  const arch = (x, y, w, h) => { hHiArch(K, x, y, w, h, S, Wd[2]); for (let i = 1; i < w; i += 2) rc(x + i, y + (w >> 1), 1, h - (w >> 1), Wd[1]); rc(x, y + (w >> 1) + 1, w, 1, I[2]); rc(x, y + h - 4, w, 1, I[2]); px(x + w - 2, y + h - 7, I[5]); rc(x - 2, y + h, w + 4, 1, S[4]); o.door = x + (w >> 1); };
  // ivy climbing from (x, y), h rows up: a wandering stem and its leaves, thinning as it climbs
  const ivy = (x, y, h, k) => { let xx = x; for (let r = 0; r < h; r++) { if (hh(k, r, 41) < .3) xx += hh(k, r, 42) < .5 ? -1 : 1; px(xx, y - r, L[1]); if (hh(k, r, 43) < .75 - .45 * r / h) { const s = hh(k, r, 44) < .5 ? 1 : -1; px(xx + s, y - r, L[3]); px(xx + s, y - r - 1, L[4]); px(xx + s * 2, y - r, L[2]); } } };
  // little bottles of glass in a row on a sill: a cork, a neck, a belly with a glint
  const bottles = (x, y, n, cols) => { for (let i = 0; i < n; i++) { const bx = x + i * 3, c = cols[i % cols.length], t = i % 3 === 1 ? 1 : 0; rc(bx, y - 2 - t, 2, 3 + t, c[1]); px(bx, y - 2 - t, c[2]); px(bx + 1, y, c[0]); px(bx, y - 3 - t, c[1]); px(bx, y - 4 - t, Wd[4]); } };
  // a bunch of herbs hung head down by a string, a flower or two at its tip
  const herb = (x, y, c) => { px(x + 1, y, HPAL.cloth[3]); rc(x, y + 1, 3, 1, Wd[3]); rc(x, y + 2, 3, 2, L[2]); px(x, y + 2, L[4]); px(x + 1, y + 4, L[3]); px(x, y + 4, c); px(x + 2, y + 4, c); px(x + 1, y + 5, c); };
  if (lv <= 1) {
    // ---- the alchemist's tower: a foot of rubble, two floors of timber leaning as they climb, a steep hat of slate with the
    //      sign of gold on its tip; the still in its lean-to ----
    K.begin(40, 76); const by = 75, roofY = x => 51 + round((x - 22) * 6 / 17);
    // the lean-to: a back wall of old boards in its shade, the flue, the furnace and the still, the roof, the post at its corner
    K.board(22, 50, 17, 26, B); for (let x = 22; x < 39; x++) K.g.clearRect(x, 50, 1, roofY(x) - 50); K.atop(() => { K.sh(22, 50, 17, 26, .28); for (let x = 22; x < 39; x++) K.sh(x, roofY(x) + 3, 1, 2, .3); });
    rc(31, 43, 2, 22, I[2]); rc(31, 43, 1, 22, I[3]); rc(30, 42, 4, 1, I[4]); rc(30, 41, 4, 1, I[2]); o.smoke.push([32, 40]);
    { const fx = 23, fy = by - 7;   // the furnace of brick, its mouth and the coals in it
      K.brick(fx, fy, 9, 8); rc(fx - 1, fy - 1, 11, 1, HPAL.brick[4]); rc(fx - 1, fy, 11, 1, HPAL.brick[1]);
      rc(fx + 2, fy + 3, 5, 4, '#1a0f0c'); px(fx + 2, fy + 3, HPAL.brick[1]); px(fx + 6, fy + 3, HPAL.brick[1]); rc(fx + 2, fy + 6, 5, 1, '#ff7a2a'); px(fx + 3, fy + 5, '#ffd35a'); px(fx + 5, fy + 6, '#ffd35a'); o.glow.push([fx + 4, fy + 5, 10, 'coal']); }
    { const cx = 27, py = 62;   // the still: a copper pot on the fire, the helm on its neck, the beak down to the receiver, green in the glass
      [2, 3, 4, 4, 3].forEach((h, r) => { for (let x = -h; x <= h; x++) { const u = (x + h + .5) / (h * 2 + 1); px(cx + x, py + r, CU[u < .2 ? 5 : u < .42 ? 4 : u < .72 ? 3 : u < .88 ? 2 : 1]); } });
      px(cx - 2, py + 1, GD[4]); px(cx - 3, py + 2, CU[5]);
      for (const y of [py - 2, py - 1]) { px(cx - 1, y, CU[4]); px(cx, y, CU[2]); px(cx + 1, y, CU[1]); }
      rc(cx - 1, py - 5, 3, 1, CU[4]); rc(cx - 2, py - 4, 5, 1, CU[3]); px(cx - 2, py - 4, CU[5]); px(cx + 2, py - 4, CU[1]); rc(cx - 2, py - 3, 5, 1, CU[1]);
      K.line(cx + 3, py - 4, cx + 7, py, CU[4]); K.line(cx + 3, py - 3, cx + 7, py + 1, CU[1]);
      const fx = cx + 7, fy = py + 5; rc(fx, py + 1, 1, 2, GR[1]); hHiDisc(K, fx, fy, 2.6, GR[1]); rc(fx - 2, fy, 5, 2, GR[2]); rc(fx - 1, fy + 2, 3, 1, GR[2]); px(fx - 1, fy - 1, GR[3]); px(fx + 1, fy + 1, GR[3]); px(fx + 2, fy + 1, GR[1]);
      rc(fx - 4, fy + 3, 8, 1, Wd[4]); rc(fx - 3, fy + 4, 1, by - fy - 3, Wd[2]); rc(fx + 2, fy + 4, 1, by - fy - 3, Wd[2]); shine(fx, fy, 12); }
    for (let x = 22; x < 40; x++) { const y = roofY(x); rc(x, y, 1, 3, Wd[(x - 22) % 3 ? 3 : 2]); px(x, y, Wd[5]); px(x, y + 3, B[0]); }
    K.post(37, by, by - roofY(37) - 2, Wd, 2);
    // the foot of rubble: its door, a window with a shelf of bottles under it, a lantern
    K.stone(4, 52, 18, 24, S, true); K.lit(4, 52, 18, 24);
    arch(11, 63, 6, 12);
    K.win(6, 55, 4, 4); rc(4, 61, 9, 1, Wd[4]); rc(4, 62, 9, 1, Wd[1]); px(5, 63, Wd[1]); px(11, 63, Wd[1]); bottles(5, 60, 3, [GR, PU, GR]);
    K.lantern(6, 65);
    // the first floor of timber, jettied out over the foot on its joists
    K.daub(2, 41, 22, 11); K.frame(2, 41, 22, 11, 3); K.lit(2, 41, 22, 11); K.win(5, 44, 3, 4); K.win(18, 44, 3, 4); o.glow.push([6, 46, 9, 'lamp']);
    K.atop(() => K.sh(4, 52, 18, 2, .38)); for (const jx of [4, 9, 14, 19]) rc(jx, 52, 2, 1, B[1]);
    // the second floor, leaning: each row of it a little further to the right than the one below
    { const y0 = 30, h = 11, w = 22, at = y => 3 + round((y0 + h - 1 - y) * 2 / (h - 1));
      K.daub(3, y0, w + 2, h); for (let y = y0; y < y0 + h; y++) { const a = at(y); K.g.clearRect(3, y, a - 3, 1); K.g.clearRect(a + w, y, 5 - a, 1); }
      for (let y = y0; y < y0 + h; y++) { const a = at(y), r = y - y0; if (r < 2) rc(a, y, w, 1, B[r ? 2 : 4]); if (r >= h - 2) rc(a, y, w, 1, B[r === h - 1 ? 1 : 3]); for (let i = 0; i < 4; i++) { const bx = a + round((w - 2) * i / 3); rc(bx, y, 2, 1, B[2]); px(bx, y, B[3]); } }
      K.lit(3, y0, w + 2, h); K.atop(() => K.sh(2, 41, 22, 2, .38));
      K.win(13, 33, 4, 5, { shut: '#47714a' }); }
    // the hat: a dormer in it lit green, and on its bent tip the sign of gold, a ring about a point
    const tip = cone(16, 6, 28, 25, 5, 1.15);
    { const dx = 18, dy = 20; for (let r = 0; r < 3; r++) rc(dx - r - 1, dy - 3 + r, r * 2 + 3, 1, SL[r === 2 ? 1 : 5 - r]); rc(dx - 2, dy, 5, 4, B[1]); rc(dx - 1, dy + 1, 3, 3, GR[0]); px(dx - 1, dy + 1, GR[2]); px(dx, dy + 2, GR[1]); px(dx + 1, dy + 3, GR[1]); px(dx - 1, dy + 3, GR[1]); shine(dx, dy + 2, 9); }
    px(tip, 5, I[3]); for (const [dx, dy, c] of [[-1, 0, 4], [0, 0, 3], [1, 0, 3], [-2, 1, 3], [2, 1, 2], [-2, 2, 3], [0, 2, 4], [2, 2, 2], [-2, 3, 2], [2, 3, 1], [-1, 4, 2], [0, 4, 2], [1, 4, 1]]) px(tip + dx, dy, GD[c]);
    K.tuft(0, by); K.tuft(36, by); px(1, by - 2, '#e88bd0'); return;
  }
  if (lv === 2) {
    // ---- the witch's tower: round, of rubble, a moon on its hat; a cauldron bubbling green on its balcony, a round window lit purple ----
    K.begin(46, 92); const by = 91, tx = 19, top = 38;
    shaft(tx, top, by, y => y > by - 8 ? 11 : 10, (x, y, w, h) => K.stone(x, y, w, h, S, true));
    const tip = cone(tx, 5, 34, 34, 4, 1.3);
    // the moon on its point
    for (const [dx, dy, c] of [[0, 0, 3], [1, 0, 4], [2, 0, 3], [-1, 1, 3], [0, 1, 2], [-1, 2, 3], [-1, 3, 3], [0, 3, 2], [0, 4, 3], [1, 4, 3], [2, 4, 2]]) px(tip + dx, dy, GD[c]);
    // the round window under the eaves, purple glass in a ring of stones
    { const wx = tx, wy = 48; hHiDisc(K, wx, wy, 5.2, S[5]); hHiDisc(K, wx, wy, 4.2, S[4]); hHiDisc(K, wx, wy, 3.3, B[1]); hHiDisc(K, wx, wy, 2.6, PU[2]); px(wx - 1, wy - 1, PU[4]); px(wx - 2, wy, PU[3]); px(wx, wy - 2, PU[3]); px(wx + 1, wy + 1, PU[1]); rc(wx - 3, wy, 7, 1, B[1]); rc(wx, wy - 3, 1, 7, B[1]); shine(wx, wy, 16); }
    // the door out to the balcony; the balcony on its brackets; on it the cauldron and its green, and the cat on the end post
    hHiArch(K, 22, 57, 5, 10, S);
    K.line(29, 78, 40, 69, B[2], 2); K.line(29, 73, 33, 69, B[1]);
    { const cx = 35, cy = 60; rc(cx - 5, cy, 11, 1, I[3]); px(cx - 5, cy, I[4]); px(cx + 5, cy, I[2]);
      for (let r = 1; r <= 5; r++) { const hw = r < 4 ? 5 : r === 4 ? 4 : 3; rc(cx - hw, cy + r, hw * 2 + 1, 1, I[1]); px(cx - hw, cy + r, I[3]); px(cx - hw + 1, cy + r, I[2]); px(cx + hw, cy + r, I[0]); }
      px(cx - 4, cy + 6, I[1]); px(cx + 4, cy + 6, I[1]); px(cx - 5, cy + 1, GR[1]); px(cx - 5, cy + 2, GR[1]);
      rc(cx - 4, cy - 1, 9, 1, GR[2]); px(cx - 2, cy - 1, GR[3]); px(cx + 2, cy - 1, GR[3]); px(cx + 4, cy - 1, GR[1]);
      px(cx - 1, cy - 2, GR[3]); px(cx + 2, cy - 3, GR[2]); px(cx, cy - 4, GR[2]); px(cx + 1, cy - 6, GR[1]); px(cx - 1, cy - 8, GR[1]); px(cx, cy - 10, GR[1]);
      shine(cx, cy - 2, 18); }
    rc(27, 67, 19, 2, Wd[3]); rc(27, 67, 19, 1, Wd[5]); rc(27, 69, 19, 1, B[1]);
    K.post(44, 66, 6, Wd, 2); rc(43, 60, 3, 1, Wd[4]);
    { const kx = 43; rc(kx, 56, 3, 4, '#15101a'); px(kx, 55, '#15101a'); px(kx + 2, 55, '#15101a'); px(kx, 57, GD[3]); px(kx + 2, 57, GD[3]); px(kx - 1, 59, '#15101a'); px(kx - 1, 58, '#15101a'); }
    for (const [hx, c] of [[30, PU[3]], [34, GD[3]], [38, PU[3]]]) herb(hx, 70, c);
    // the door at its foot, a lantern, a broom; a window lit; ivy up its side; the witch's herbs and her toadstools
    arch(tx - 4, by - 13, 8, 13); K.lantern(tx - 8, by - 15);
    K.line(tx + 8, by - 15, tx + 7, by - 3, Wd[4]); rc(tx + 6, by - 3, 3, 3, HPAL.hay[1]); px(tx + 6, by - 1, HPAL.hay[0]); px(tx + 8, by - 2, HPAL.hay[2]);
    K.win(tx - 2, 68, 3, 5); o.glow.push([tx - 1, 70, 10, 'lamp']);
    ivy(tx - 8, by - 1, 40, 3); ivy(tx - 5, by - 14, 22, 5); ivy(tx + 9, by - 1, 12, 8);
    rc(0, by - 3, 8, 4, Wd[2]); rc(0, by - 3, 8, 1, Wd[4]); for (let i = 0; i < 4; i++) { px(1 + i * 2, by - 4, L[3]); px(1 + i * 2, by - 5, i & 1 ? PU[3] : L[4]); }
    for (const [mx, my] of [[32, by], [35, by - 1]]) { rc(mx - 1, my - 2, 3, 1, '#d9534f'); px(mx, my - 2, '#eee7cf'); px(mx, my - 1, HPAL.plaster[3]); }
    K.tuft(41, by); return;
  }
  // ---- the star tower: tall, of dressed stone, open at the top; a star-glass and an armillary up there, and over all a crystal ----
  K.begin(54, 104); const by = 103, x0 = 15, w = 27, tx = 28, top = 38;
  // the stair turret at its side, round, with its own little hat
  shaft(8, 58, by, () => 5, (x, y, ww, h) => hHiAshlar(K, x, y, ww, h, S, 0));
  for (const sy of [66, 80, 94]) { rc(8, sy, 1, 5, '#120d16'); px(8, sy - 1, S[5]); }
  { const t = cone(8, 44, 14, 15, 1); px(t, 42, GD[3]); px(t, 43, GD[2]); }
  // the shaft: dressed stone over a battered foot, a string course
  hHiAshlar(K, x0, top, w, by - top + 1); K.lit(x0, top, w, by - top);
  K.stone(x0 - 3, by - 9, w + 6, 10, S, true); for (let r = 0; r < 10; r++) { const ins = round((9 - r) / 3); if (ins) { K.g.clearRect(x0 - 3, by - 9 + r, ins, 1); K.g.clearRect(x0 + w + 3 - ins, by - 9 + r, ins, 1); } } rc(x0 - 1, by - 10, w + 2, 1, S[5]); K.lit(x0 - 3, by - 9, w + 6, 10);
  rc(x0 - 1, 60, w + 2, 2, S[4]); rc(x0 - 1, 60, w + 2, 1, S[5]);
  // two banners of purple with stars of gold; between them the star window, lit purple
  for (const bx of [x0 + 1, x0 + w - 8]) {
    rc(bx - 1, top, 9, 1, Wd[4]); px(bx - 1, top - 1, GD[3]); px(bx + 7, top - 1, GD[3]);
    rc(bx, top + 1, 7, 16, PU[1]); rc(bx + 1, top + 1, 5, 16, PU[2]); rc(bx + 1, top + 1, 1, 16, PU[3]); rc(bx, top + 3, 7, 1, GD[2]);
    for (let r = 0; r < 4; r++) rc(bx + r, top + 17 + r, 7 - r * 2, 1, r ? PU[1] : PU[2]); px(bx + 3, top + 21, GD[3]);
    for (const [dx, dy] of [[1, 6], [3, 6], [5, 6], [2, 7], [3, 7], [4, 7], [1, 8], [2, 8], [4, 8], [5, 8], [2, 9], [3, 9], [4, 9], [1, 10], [3, 10], [5, 10]]) px(bx + dx, top + dy, GD[3]); px(bx + 3, top + 8, GD[4]);
  }
  { const wx = tx, wy = top + 7; hHiDisc(K, wx, wy, 4.8, S[5]); hHiDisc(K, wx, wy, 3.8, B[1]); hHiDisc(K, wx, wy, 3.1, PU[1]); hHiDisc(K, wx, wy, 2, PU[2]);
    for (const [dx, dy] of [[0, -3], [0, 3], [-3, 0], [3, 0], [0, -2], [0, 2], [-2, 0], [2, 0]]) px(wx + dx, wy + dy, PU[3]); for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) px(wx + dx, wy + dy, PU[3]); px(wx, wy, PU[4]); shine(wx, wy, 18); }
  // a tall window below, lit warm; the door under its arch, a lantern either side
  hHiLancet(K, tx - 2, 66, 5, 12, o); o.glow.push([tx, 73, 10, 'lamp']);
  hHiArch(K, tx - 5, by - 16, 11, 16, S, Wd[2]); for (let x = tx - 4; x < tx + 6; x += 3) rc(x, by - 11, 1, 11, Wd[1]); rc(tx, by - 15, 1, 15, B[0]); rc(tx - 5, by - 7, 11, 1, I[2]); rc(tx - 5, by - 12, 11, 1, I[2]); px(tx - 2, by - 6, I[5]); px(tx + 2, by - 6, I[5]); rc(tx - 7, by, 15, 1, S[4]);
  K.lantern(tx - 10, by - 18); K.lantern(tx + 8, by - 18);
  // the top: corbels under an open gallery; on it the instruments behind a balustrade, and the crystal on its pinnacle
  { const g0 = x0 - 5, gw = w + 10, gy = top - 4;
    for (let i = 0; i < 9; i++) { const kx = x0 - 3 + i * 4; rc(kx, top - 2, 2, 3, S[3]); rc(kx, top - 2, 2, 1, S[5]); px(kx + 1, top, S[1]); }
    rc(g0, gy, gw, 2, S[3]); rc(g0, gy, gw, 1, S[5]); rc(g0, gy + 2, gw, 1, S[1]);
    // the pinnacle, its cradle of gold, the crystal in it
    rc(tx - 2, 19, 5, gy - 19, S[3]); rc(tx - 2, 19, 1, gy - 19, S[5]); rc(tx + 2, 19, 1, gy - 19, S[1]); rc(tx - 3, 18, 7, 2, S[4]); rc(tx - 3, 18, 7, 1, S[5]);
    for (const s of [-1, 1]) { px(tx + s * 3, 17, GD[2]); px(tx + s * 3, 16, GD[3]); px(tx + s * 2, 15, GD[3]); } rc(tx - 2, 17, 5, 1, GD[2]); px(tx, 16, GD[1]);
    for (let r = 0; r < 14; r++) { const hw = r < 3 ? r : r > 11 ? 13 - r : 2; for (let x = -hw; x <= hw; x++) px(tx + x, 2 + r, x < 0 ? (r < 5 ? PU[4] : PU[3]) : x === 0 ? PU[3] : x < hw ? PU[2] : PU[1]); }
    px(tx - 1, 4, '#ffffff'); px(tx, 1, PU[4]); px(tx - 6, 6, PU[4]); px(tx + 6, 10, PU[4]);
    shine(tx, 8, 28);
    // the armillary: rings of brass about a little globe, on a stand
    { const ax = g0 + 7, ay = gy - 12; hHiRing(K, ax, ay, 4.5, GD[2]); for (let x = -4; x <= 4; x++) px(ax + x, ay + round(x * .45), GD[3]); for (let y = -4; y <= 4; y++) px(ax + round(sqrt(max(0, 16 - y * y)) * .4), ay + y, GD[1]); hHiDisc(K, ax, ay, 1.2, '#3d6a8a'); px(ax - 1, ay - 1, '#8fc3e0'); rc(ax, ay + 5, 1, gy - ay - 6, GD[1]); rc(ax - 2, gy - 1, 5, 1, GD[1]); px(ax, ay - 5, GD[4]); }
    // the star-glass on its three legs, pointed up into the night
    { const sx = tx + 9, sy = gy - 9; K.line(sx, sy + 1, sx - 3, gy - 1, Wd[3]); K.line(sx, sy + 1, sx + 3, gy - 1, Wd[2]); K.line(sx, sy + 1, sx, gy - 1, Wd[3]); K.line(sx - 5, sy + 4, sx + 5, sy - 8, GD[2], 2); K.line(sx - 5, sy + 3, sx + 5, sy - 9, GD[3]); rc(sx + 5, sy - 10, 2, 3, GD[1]); px(sx + 6, sy - 10, GD[4]); rc(sx - 6, sy + 4, 2, 2, B[1]); rc(sx - 1, sy - 2, 2, 1, GD[1]); }
    // the balustrade before it all; a flag at either end
    rc(g0, gy - 6, gw, 2, S[4]); rc(g0, gy - 6, gw, 1, S[5]); for (let x = g0 + 1; x < g0 + gw - 1; x += 2) rc(x, gy - 4, 1, 4, S[x % 4 === 1 ? 4 : 3]); rc(g0, gy - 4, 1, 4, S[4]); rc(g0 + gw - 1, gy - 4, 1, 4, S[2]);
    for (const fx of [g0, g0 + gw - 1]) { rc(fx, gy - 22, 1, 16, Wd[4]); px(fx, gy - 23, GD[3]); o.flag.push([fx, gy - 22, [PU[1], PU[2], GD[3]]]); } }   // (the star tower's own purple, not the town's red)
  ivy(x0 - 2, by - 1, 22, 11); ivy(x0 + w + 1, by - 1, 12, 12); K.tuft(50, by); K.tuft(0, by); o.door = tx;
};

HDRAW.shrine = function (K, lv, o) {
  const { rc, px, ri, R } = K, S = HPAL.stone, I = HPAL.iron, L = HPAL.leaf, D = HPAL.dirt, P = HPAL.plaster;
  const GD = ['#5a4316', '#8a6a1e', '#c9a03a', '#ffd35a', '#fff1a8'], TE = ['#1f5c50', '#4fd8c8', '#8ff5e6', '#c9fff6'];
  // a light that keeps its colour: it opens the dark about the runes, but puts no lamp's yellow on them (the kind 'fire')
  const shine = (x, y, r) => o.glow.push([x, y, r, 'fire']);
  // a rune cut into a stone (one of HGLYPH, the runes the craft knows): the cut's shadow under each stroke, the stroke lit by its glow
  const rune = (x, y, k, c) => { const G = HGLYPH[((k % 8) + 8) % 8]; for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (G[j][i] === 'x' && !(G[j + 1] && G[j + 1][i] === 'x')) px(x + i, y + j + 1, S[1]); for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (G[j][i] === 'x') px(x + i, y + j, c); };
  // a standing stone: cx its middle, sy the row it stands on, w by h; its top slopes down to the right by tilt; rough-sided and
  // round-shouldered, lit on its left, lichen on it and moss at its foot
  const stand = (cx, sy, w, h, k, tilt = 0) => {
    const y0 = sy - h + 1, half = y => w / 2 * (.8 + .2 * (y - y0) / max(1, h - 1)), ed = y => [round(cx - half(y)) + (hh(k, y >> 1, 7) < .25 ? 1 : 0), round(cx + half(y)) - (hh(k, y >> 1, 9) < .25 ? 1 : 0)];
    const [l0, r0] = ed(y0), top = x => y0 + round(tilt * (x - l0) / max(1, r0 - 1 - l0)) + (x <= l0 || x >= r0 - 1 ? 2 : x === l0 + 1 || x === r0 - 2 ? 1 : 0);
    for (let y = y0; y <= sy; y++) { const [a, b] = ed(y); for (let x = a; x < b; x++) { const yt = top(clamp(x, l0, r0 - 1)); if (y < yt) continue; const u = (x - a + .5) / (b - a), n = hh(x, y + k * 31, 5); px(x, y, S[y === yt ? 5 : x === a ? 4 : x === b - 1 ? 1 : u < .3 ? (n < .3 ? 5 : 4) : u > .7 ? (n < .3 ? 1 : 2) : n < .12 ? 2 : n > .88 ? 4 : 3]); } }
    K.atop(() => { for (let i = 0; i < max(1, (w * h) >> 6); i++) px(round(cx - w / 2) + 1 + ri(0, max(0, w - 3)), y0 + 3 + ri(0, max(0, h - 6)), R() < .5 ? HPAL.hay[1] : L[4]); for (let x = round(cx - w / 2); x < cx + w / 2; x++) if (hh(x, k, 13) < .6) px(x, sy - ri(0, 1), L[ri(2, 3)]); });
    return { y0, ed, top, l0, r0 };
  };
  // a candle on a flat stone; an iron brazier on three legs; a stone dish of offerings
  const candle = (x, y) => { rc(x - 1, y - 1, 3, 2, S[3]); rc(x - 1, y - 1, 3, 1, S[5]); rc(x, y - 4, 1, 3, P[4]); px(x, y - 4, P[3]); px(x, y - 5, I[1]); o.fire.push([x, y - 4, 0]); o.glow.push([x, y - 6, 8, 'lamp']); };
  const brazier = (x, y) => { K.line(x - 3, y, x - 1, y - 5, I[2]); K.line(x + 3, y, x + 1, y - 5, I[1]); rc(x, y - 5, 1, 4, I[2]); rc(x - 3, y - 8, 7, 3, I[2]); rc(x - 3, y - 8, 7, 1, I[4]); rc(x - 2, y - 6, 5, 1, I[1]); rc(x - 2, y - 9, 5, 1, '#ff7a2a'); px(x, y - 9, '#ffd35a'); o.fire.push([x, y - 9, 2]); o.glow.push([x, y - 11, 14, 'lamp']); };
  const bowl = (x, y) => { rc(x, y - 3, 9, 2, S[4]); rc(x, y - 3, 9, 1, S[5]); rc(x + 1, y - 1, 7, 1, S[2]); rc(x + 3, y, 3, 1, S[1]); px(x + 2, y - 4, '#d9534f'); px(x + 3, y - 4, '#a93a2a'); rc(x + 4, y - 5, 3, 2, HPAL.hay[2]); px(x + 4, y - 5, HPAL.hay[4]); px(x + 7, y - 4, GD[3]); px(x + 1, y - 4, '#e88bd0'); };
  const flowers = (x0, x1, y, n) => { for (let i = 0; i < n; i++) px(ri(x0, x1), y - ri(0, 1), ['#e88bd0', '#ffd35a', '#eee7cf'][ri(0, 2)]); };
  if (lv <= 1) {
    // ---- the runestone: one grey stone cut with runes, a dish of offerings at its foot, a candle either side ----
    K.begin(34, 30); const by = 29, cx = 17;
    for (let i = 0; i < 16; i++) px(5 + ri(0, 24), by - ri(0, 1), D[ri(2, 4)]);
    // the stone, and cut in it a band that runs up one side, over the top and down the other, the runes within it
    const st = stand(cx, by - 1, 13, 25, 3, 3);
    const band = (x, y) => px(x, y, (x + y) % 3 ? GD[1] : GD[3]);
    for (let y = st.y0; y < by - 3; y++) { const [a, b] = st.ed(y); if (y >= st.top(a + 2) + 2) band(a + 2, y); if (y >= st.top(b - 3) + 2) band(b - 3, y); }
    for (let x = st.l0 + 2; x <= st.r0 - 3; x++) band(x, st.top(x) + 2);
    for (let i = 0; i < 3; i++) rune(cx - 1, 9 + i * 6, [3, 6, 1][i], i === 1 ? GD[3] : GD[4]);
    shine(cx, 14, 12);
    bowl(cx - 4, by); candle(cx - 9, by); candle(cx + 9, by);
    K.tuft(1, by); K.tuft(29, by); K.tuft(cx + 6, by - 1); flowers(2, 31, by, 4); o.door = cx; return;
  }
  // a dais of flags laid in rings, seen from above and before: its top an oval, its riser showing in front
  const dais = (cx, cy, rx, ry, rise) => {
    for (let x = -rx; x <= rx; x++) { const e = round(cy + ry * sqrt(max(0, 1 - (x / rx) ** 2))); for (let y = e; y <= e + rise; y++) px(cx + x, y, (x + 40) % 5 === 0 ? S[1] : y === e + rise ? S[1] : x < -rx * .5 ? S[3] : x > rx * .5 ? S[2] : S[3]); }
    for (let y = -ry; y <= ry; y++) { const hw = round(rx * sqrt(max(0, 1 - (y / ry) ** 2))); for (let x = -hw; x <= hw; x++) { const d = sqrt((x / rx) ** 2 + (y / ry) ** 2), a = atan2(y / ry, x / rx), ring = d < .38 ? 0 : d < .72 ? 1 : 2, n = [5, 10, 16][ring], j = (a / TAU * n + ring * .5 + 10) % 1; px(cx + x, cy + y, abs(d - .38) < .06 || abs(d - .72) < .05 || j < .1 ? S[2] : y < -ry * .4 ? S[4] : hh(round(a * 9), ring, 3) < .3 ? S[5] : S[4]); } }
    for (let x = -rx + 1; x < rx; x++) px(cx + x, round(cy + ry * sqrt(max(0, 1 - (x / rx) ** 2))), S[5]);
  };
  if (lv === 2) {
    // ---- the runic shrine: a trilithon on a dais of two steps, a lesser stone either side, braziers burning before it ----
    K.begin(56, 36); const by = 35, cx = 28;
    dais(cx, 29, 26, 4, 2); dais(cx, 25, 16, 3, 2);
    // the lesser stones at each hand, a rune of teal on each
    for (const [sx, k, t] of [[5, 4, -2], [51, 5, 2]]) { stand(sx, 29, 7, 15, k + 20, t); rune(sx - 1, 19, k, TE[2]); shine(sx, 21, 10); }
    // the low altar, set between the uprights; the trilithon: two uprights, the lintel laid across them, runes on all three
    rc(cx - 6, 20, 13, 4, S[3]); rc(cx - 6, 20, 13, 1, S[5]); rc(cx - 6, 23, 13, 1, S[1]);
    stand(cx - 9, 25, 8, 17, 11, 0); stand(cx + 9, 25, 8, 17, 12, 0);
    K.stone(cx - 14, 2, 29, 7, S, true); rc(cx - 14, 2, 29, 1, S[5]); rc(cx - 14, 8, 29, 1, S[1]); K.lit(cx - 14, 2, 29, 7); K.atop(() => { K.sh(cx - 13, 9, 7, 2, .3); K.sh(cx + 5, 9, 7, 2, .3); });
    for (let i = 0; i < 3; i++) rune(cx - 9 + i * 8, 3, [0, 5, 3][i], GD[3]);
    for (let i = 0; i < 2; i++) { rune(cx - 10, 12 + i * 6, 2 + i * 4, GD[3]); rune(cx + 8, 12 + i * 6, 7 - i * 3, GD[3]); }
    shine(cx - 9, 17, 12); shine(cx + 9, 17, 12); shine(cx, 5, 12);
    bowl(cx - 4, 20); brazier(11, 32); brazier(45, 32);
    K.tuft(0, by); K.tuft(53, by); flowers(1, 54, by, 5); o.door = cx; return;
  }
  // ---- the circle of runes: a ring of stones, the far ones small, the near ones great; an altar in it with its crystal burning ----
  K.begin(64, 40); const by = 39, cx = 32, cy = 26, rx = 26, ry = 9;
  // the trodden ground within the ring, grass at its edge, a ring of flags about the altar
  for (let y = -ry - 2; y <= ry + 2; y++) { const hw = round((rx + 3) * sqrt(max(0, 1 - (y / (ry + 2.5)) ** 2))); for (let x = -hw; x <= hw; x++) { const d = sqrt((x / (rx + 3)) ** 2 + (y / (ry + 2.5)) ** 2); px(cx + x, cy + y, d > .88 ? L[hh(x, y, 23) < .5 ? 2 : 3] : hh(x >> 1, y, 21) < .1 ? L[2] : hh(x, y, 22) < .5 ? D[3] : D[4]); } }
  for (let a = 0; a < TAU; a += TAU / 20) { const fx = round(cx + cos(a) * 12), fy = round(cy + 1 + sin(a) * 4.5); rc(fx - 1, fy, 3, 1, S[3]); px(fx - 1, fy, S[5]); px(fx + 1, fy, S[2]); }
  // the stones: one at the back, two to either side of it, one at each hand, and the two great ones before, either side of the way in
  const ring = [[0, -1, 4, 11], [-12, -1, 5, 13], [12, -1, 5, 13], [-25, 1, 6, 15], [25, 1, 6, 15], [-15, 1, 7, 18], [15, 1, 7, 18]].map(([dx, s, w, h], i) => [cx + dx, round(cy + s * ry * sqrt(max(0, 1 - (dx / rx) ** 2))), w, h + round(hh(i, 2, 7) * 2), i, s]);
  const draw = q => { const [x, y, w, h, i, s] = q; stand(x, y, w, h, 40 + i, (i & 1 ? 1 : -1) * (1 + (i % 3))); rune(x - 1, y - h + 5, i, s < 0 ? GD[2] : GD[3]); if (h > 16) rune(x - 1, y - h + 11, i + 3, GD[3]); if (s > 0) shine(x, y - h + 8, 10); };
  for (const q of ring) if (q[5] < 0) draw(q);
  // the altar: a step, the block, its slab, and on it the crystals; a brazier either side
  { const ay = cy + 1; rc(cx - 7, ay - 1, 15, 3, S[2]); rc(cx - 7, ay - 1, 15, 1, S[4]); rc(cx - 7, ay + 1, 15, 1, S[1]);
    K.stone(cx - 5, ay - 6, 11, 5, S, true); K.lit(cx - 5, ay - 6, 11, 5); rc(cx - 6, ay - 8, 13, 2, S[4]); rc(cx - 6, ay - 8, 13, 1, S[5]); rc(cx + 5, ay - 7, 1, 1, S[2]);
    for (let r = 0; r < 10; r++) { const hw = r < 2 ? r : r > 7 ? 9 - r : 2; for (let x = -hw; x <= hw; x++) px(cx + x, ay - 18 + r, x < 0 ? TE[3] : x === 0 ? TE[2] : x < hw ? TE[1] : TE[0]); }
    for (const [dx, h] of [[-3, 5], [3, 4], [-5, 3]]) for (let r = 0; r < h; r++) { px(cx + dx, ay - 8 - h + r, r === 0 ? TE[3] : TE[2]); px(cx + dx + (dx < 0 ? -1 : 1), ay - 8 - h + r + 1, TE[1]); }
    px(cx - 1, ay - 16, '#ffffff'); shine(cx, ay - 13, 22); }
  brazier(cx - 11, cy + 2); brazier(cx + 11, cy + 2);
  for (const q of ring.filter(q => q[5] > 0).sort((a, b) => a[1] - b[1])) draw(q);
  K.tuft(0, by); K.tuft(60, by); flowers(1, 62, by, 5); o.door = cx;
};
