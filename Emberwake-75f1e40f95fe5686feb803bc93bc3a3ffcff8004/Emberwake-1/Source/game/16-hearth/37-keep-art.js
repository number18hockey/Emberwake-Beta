// ============================================================
//  THE HEARTH: the pictures of the keep and of the stables (2-art.js has the kit; 26-high-art.js the dressed stone,
//  the arches, the merlons and the banners these borrow).
//    the keep      a longhouse of staves under deep thatch, its gables horned; a great hall, stone below and timber
//                  above, its bay gabled to the fire; a stone keep between two wings; the castle keep, four turrets
//                  capped in slate and gilt, a gatehouse at its foot, the town's red and gold hung down its face
//    the stables   a fenced paddock; a stable block with its half doors; a horse yard of stone and timber, a hayloft
//  The keep stands on its own ground behind the fire, and the fire climbs onto a dais as it grows: the dais hides the
//  middle of the keep's lowest rows, so its doors stand up out of that on steps, and nothing that matters is below them.
// ============================================================
HDRAW.keep = function (K, lv, o) {
  const { rc, px } = K, S = HPAL.stone, Wd = HPAL.wood, B = HPAL.beam, I = HPAL.iron, TH = HPAL.thatch, SL = HPAL.slate;
  const gold = '#c9a03a', GOLD = '#ffd35a', RED = ['#4c1712', '#8c2f22', '#a93a2a', '#d9534f'];
  // a torch in an iron cup on a bracket from the wall: it burns day and night
  const torch = (x, y) => { rc(x - 1, y, 3, 2, I[1]); rc(x - 1, y, 3, 1, I[3]); px(x, y, '#ff7a2a'); rc(x, y + 2, 1, 4, Wd[2]); px(x, y + 2, I[3]); rc(x - 1, y + 5, 3, 1, I[3]); o.fire.push([x, y, 2]); o.glow.push([x, y - 2, 16, 'lamp']); };
  // a pole with a gilt knob at its top, and the banner flying from it
  const pole = (x, y, h) => { rc(x, y, 1, h, Wd[4]); px(x, y - 1, GOLD); o.flag.push([x, y]); };
  // the town's arms: a red shield with the gold flame of the hearth on it
  const arms = (x, y) => {
    rc(x, y, 7, 6, RED[2]); rc(x + 1, y + 6, 5, 1, RED[2]); rc(x + 2, y + 7, 3, 1, RED[1]); px(x + 3, y + 8, RED[1]);
    rc(x, y, 1, 6, RED[3]); rc(x + 6, y + 1, 1, 5, RED[1]); rc(x, y, 7, 1, gold);
    px(x + 3, y + 2, GOLD); rc(x + 2, y + 3, 3, 2, GOLD); px(x + 3, y + 3, '#fff1a8'); px(x + 3, y + 5, gold);
  };
  // two boards crossed over the point of a gable, their tips carved into beasts' heads
  const horns = (ex, ey) => { for (const k of [-1, 1]) { K.line(ex - k * 2, ey + 2, ex + k * 4, ey - 5, Wd[k < 0 ? 4 : 3]); K.line(ex - k * 2 + 1, ey + 2, ex + k * 4 + 1, ey - 5, Wd[1]); px(ex + k * 4, ey - 6, Wd[5]); px(ex + k * 5 + (k > 0 ? 1 : 0), ey - 6, gold); } };
  // the cross-shaped slit a bowman looks out of
  const slit = (x, y, h = 7) => { rc(x, y, 1, h, '#120d16'); rc(x - 1, y + 2, 3, 1, '#120d16'); rc(x - 1, y - 1, 3, 1, S[5]); px(x, y + h, S[4]); };
  // a round-headed window in stone, its panes leaded, lit at night
  const rwin = (x, y, w, h) => { hHiArch(K, x, y, w, h, S, '#1b2231'); rc(x + (w >> 1), y + 2, 1, h - 2, B[2]); for (let yy = y + 4; yy < y + h - 1; yy += 3) rc(x, yy, w, 1, B[2]); px(x + 1, y + 2, '#627896'); rc(x - 1, y + h, w + 2, 1, S[5]); o.win.push([x, y + 1, w, h - 1]); };
  // quoins up both corners of a wall: long and short blocks of paler, dressed stone
  const quoins = (x, y, w, h) => { for (let r = 0, yy = y; yy < y + h; yy += 3, r++) { const q = r & 1 ? 3 : 5, bh = min(2, y + h - yy); rc(x, yy, q, bh, S[4]); rc(x, yy, q, 1, S[5]); rc(x + w - q, yy, q, bh, S[3]); rc(x + w - q, yy, q, 1, S[4]); } };
  // two broad steps up to a door: cx their middle, y the ground, w the upper one's width
  const steps = (cx, y, w) => { for (let k = 0; k < 2; k++) { const ww = w + k * 6, x = cx - (ww >> 1); rc(x, y - 3 + k * 2, ww, 1, S[5]); rc(x, y - 2 + k * 2, ww, 1, S[2]); px(x, y - 2 + k * 2, S[3]); } };
  // a parapet out on corbels, the gaps between them dark, its merlons on top: x, w the wall it crowns, y its top
  const parapet = (x, w, y) => {
    K.stone(x - 2, y - 6, w + 4, 6, S, true); rc(x - 2, y - 6, w + 4, 1, S[5]); rc(x - 2, y - 1, w + 4, 1, S[1]);
    for (let xx = x; xx < x + w - 1; xx += 4) { rc(xx, y, 2, 2, S[4]); px(xx + 1, y + 1, S[2]); rc(xx + 2, y, 2, 2, '#120d16'); }
    hHiCren(K, x - 2, y - 11, w + 4, S, 6, 4); K.lit(x - 2, y - 11, w + 4, 11);
  };

  if (lv <= 1) {
    // ---- the longhouse: walls of staves between a sill and a plate, on a footing of field stones; a deep roof of
    //      thatch, hipped at its ends, its ridge sagging a little like a boat turned over, boards crossed at each end
    //      of it; the louvre for the smoke of the long fire inside; a porch over the double door, its gable horned too ----
    K.begin(96, 50); const by = 49, x0 = 6, w = 84, cx = 48, wy = by - 16, ry = by - 39, rH = 25, rx = x0 - 5, rw = w + 10, hip = 9;
    K.plank(x0, wy, w, 13, Wd); for (let x = x0; x <= x0 + w - 2; x += 14) { rc(x, wy, 2, 13, B[2]); rc(x, wy, 1, 13, B[3]); }
    rc(x0, by - 4, w, 2, B[1]); rc(x0, by - 4, w, 1, B[3]); K.stone(x0 - 1, by - 2, w + 2, 3, S);
    K.lit(x0, wy, w, 16);
    for (const wx of [x0 + 9, x0 + 22, x0 + w - 25, x0 + w - 12]) K.win(wx, wy + 5, 3, 4, { shut: Wd[4] });
    // the louvre, sitting in the dip of the ridge, smoke coming out between its boards
    const top = xx => ry + round(3.6 * (1 - min(1, ((xx - cx + .5) / (rw / 2 - hip)) ** 2))), ly = top(cx);
    rc(cx - 5, ly - 5, 10, 6, B[1]); rc(cx - 4, ly - 4, 8, 1, Wd[3]); rc(cx - 4, ly - 2, 8, 1, Wd[3]); rc(cx - 5, ly - 5, 1, 6, Wd[4]);
    for (let r = 0; r < 4; r++) rc(cx - 3 - r, ly - 9 + r, 6 + r * 2, 1, TH[r === 0 ? 5 : r === 3 ? 1 : 4 - (r & 1)]); o.smoke.push([cx, ly - 10]);
    // the roof, row by row: the ridge bound with a cut edge, the thatch in its courses
    for (let r = 0; r < rH; r++) {
      const ins = round(hip * (1 - r / (rH - 1))), a = rx + ins, b = rx + rw - ins, yy = ry + r;
      for (let xx = a; xx < b; xx++) { const d = yy - top(xx); if (d >= 0) px(xx, yy, TH[d === 0 ? 5 : d === 1 ? 4 : d === 2 ? ((xx >> 1) & 1 ? 4 : 1) : r % 6 === 5 ? 1 : 2 + ((hh(xx, r >> 1, 77) * 2.6) | 0)]); }
      if (yy >= top(a)) px(a, yy, TH[4]); if (yy >= top(b - 1)) px(b - 1, yy, TH[0]);
    }
    for (let xx = rx; xx < rx + rw; xx++) { if (K.R() < .6) px(xx, ry + rH, TH[1]); if (K.R() < .25) px(xx, ry + rH + 1, TH[0]); }
    K.lit(rx, ry, rw, rH); K.atop(() => { K.sh(rx + 2, ry + rH + 1, rw - 4, 2, .34); K.sh(rx + 2, ry + rH + 3, rw - 4, 1, .15); });
    horns(rx + hip, ry); horns(rx + rw - hip - 1, ry);
    // the porch: two posts, a tie beam, a little gable of boards with a painted shield in it, horned
    const pw = 24;
    K.gable(cx, by - 27, pw, 10, (x, y, ww, r) => rc(x, y, ww, 1, Wd[r % 3 === 2 ? 1 : 3 + (r & 1)]), 'wood'); horns(cx, by - 29);
    hHiDisc(K, cx, by - 21, 2.6, B[1]); hHiDisc(K, cx, by - 21, 1.9, RED[2]); rc(cx, by - 23, 1, 5, GOLD); rc(cx - 2, by - 21, 5, 1, GOLD); px(cx, by - 21, I[4]);
    rc(cx - 12, by - 17, pw, 2, B[2]); rc(cx - 12, by - 17, pw, 1, B[4]);
    K.door(cx - 6, by - 13, 12, 12, { two: true });
    K.post(cx - 11, by - 1, 15, Wd, 2); K.post(cx + 9, by - 1, 15, Wd, 2); for (const p of [cx - 11, cx + 9]) { px(p, by - 12, Wd[5]); px(p, by - 8, Wd[5]); }
    torch(cx + 13, by - 13);
    // the woodpile at one end, barrels at the other, a block with the axe in it
    K.logpile(x0 - 5, by, 3, 3); K.barrel(x0 + w - 4, by); K.barrel(x0 + w + 1, by); K.barrel(x0 + w - 2, by - 7);
    rc(x0 + 1, by - 3, 6, 3, Wd[3]); rc(x0 + 1, by - 3, 6, 1, Wd[5]); px(x0 + 3, by - 3, Wd[4]); K.line(x0 + 4, by - 4, x0 + 6, by - 7, Wd[4]); rc(x0 + 5, by - 8, 3, 2, I[4]); px(x0 + 5, by - 8, I[5]);
    K.tuft(0, by); K.tuft(93, by); o.door = cx; return;
  }

  if (lv === 2) {
    // ---- the great hall: a storey of stone, a jettied floor of plaster and dark beams, a steep roof of shingles,
    //      a chimney of stone at each end; the bay in the middle stands forward, gabled to the fire, the banner
    //      at its point and the town's arms over the great doors ----
    K.begin(104, 76); const by = 75, x0 = 6, w = 92, cx = 52, gy = by - 22, uy = gy - 15, ry = uy - 21, bw = 36, bx = cx - (bw >> 1);
    K.chim(x0 + 9, ry - 10, 7, 22); K.chim(x0 + w - 16, ry - 10, 7, 22);
    K.stone(x0, gy, w, by - gy + 1, S, true); K.lit(x0, gy, w, by - gy);
    K.daub(x0 - 2, uy, w + 4, 15); const xs = K.frame(x0 - 2, uy, w + 4, 15, 8); K.lit(x0 - 2, uy, w + 4, 15);
    K.atop(() => K.sh(x0, gy, w, 2, .35)); for (let x = x0 + 1; x < x0 + w; x += 6) rc(x, gy - 1, 2, 2, B[1]);
    K.roof(x0 - 5, ry, w + 10, 22, 'wood', 7);
    for (const i of [0, 1, 6, 7]) K.win(xs[i] + 4, uy + 4, 4, 6, { shut: HPAL.tile[1] });
    // tall windows in the stone, a lintel over each
    for (const wx of [x0 + 6, x0 + 18, x0 + w - 22, x0 + w - 10]) { rc(wx - 1, gy + 3, 6, 1, S[5]); K.win(wx, gy + 5, 4, 10); }
    // the bay: stone, then a jettied floor of plaster and beams, then the gable with its king post and collar
    K.stone(bx, gy, bw, by - gy + 1, S, true); K.lit(bx, gy, bw, by - gy);
    K.daub(bx - 2, uy, bw + 4, 15); const bs = K.frame(bx - 2, uy, bw + 4, 15, 3); K.lit(bx - 2, uy, bw + 4, 15);
    K.atop(() => { K.sh(bx, gy, bw, 2, .35); K.li(bx, gy + 2, 1, by - gy - 2, .22); K.sh(bx + bw, gy, 3, by - gy - 1, .32); K.sh(bx + bw + 2, uy + 2, 2, 13, .3); });
    for (let x = bx; x < bx + bw; x += 6) rc(x, gy - 1, 2, 2, B[1]);
    K.gable(cx, uy - 22, bw + 6, 22, (x, y, ww) => { for (let i = 0; i < ww; i++) px(x + i, y, HPAL.plaster[hh(x + i, y, 9) < .12 ? 2 : 3]); }, 'wood');
    rc(cx - 1, uy - 21, 2, 12, B[2]); rc(cx - 13, uy - 10, 26, 2, B[2]); rc(cx - 13, uy - 10, 26, 1, B[3]); K.line(cx - 2, uy - 18, cx - 10, uy - 11, B[2]); K.line(cx + 1, uy - 18, cx + 9, uy - 11, B[2]);
    rc(cx - 19, uy - 2, 38, 2, B[2]); rc(cx - 19, uy - 2, 38, 1, B[4]);
    K.win(cx - 9, uy - 7, 4, 4); K.win(cx + 5, uy - 7, 4, 4);
    K.win(bs[0] + 4, uy + 4, 4, 6, { shut: HPAL.tile[1] }); K.win(bs[2] + 4, uy + 4, 4, 6, { shut: HPAL.tile[1] }); arms(cx - 3, uy + 3);
    pole(cx, 1, 13);
    // the great doors under their carved lintel, a lantern each side, steps up to them
    K.door(cx - 7, by - 17, 14, 15, { two: true }); rc(cx - 10, by - 21, 20, 3, B[2]); rc(cx - 10, by - 21, 20, 1, B[4]); rc(cx - 10, by - 19, 20, 1, B[1]);
    for (let i = 0; i < 9; i++) px(cx - 9 + i * 2, by - 20, i & 1 ? B[0] : gold); px(cx - 11, by - 20, B[3]); px(cx + 10, by - 20, B[3]);
    rc(cx - 11, by - 1, 22, 1, S[5]); rc(cx - 13, by, 26, 1, S[3]);
    K.lantern(cx - 13, by - 15); K.lantern(cx + 11, by - 15);
    K.barrel(x0 - 3, by); K.crate(x0 + 3, by, 6); K.barrel(x0 + w - 3, by); K.ivy(x0, gy - 2, 7, 20); K.tuft(100, by); o.door = cx; return;
  }

  if (lv === 3) {
    // ---- the stone keep: a square tower of coursed stone, its corners dressed, its top crenellated on corbels;
    //      a lower wing of stone either side under slate; slits for bows, banners, an arched door between torches ----
    K.begin(110, 96); const by = 95, cx = 55, tw = 46, tx = cx - 23, ty = 26, wy = by - 30;
    // the wings (the tower stands over their inner ends)
    K.chim(10, wy - 22, 5, 12);
    for (const [wx, ww] of [[3, 33], [74, 33]]) {
      K.stone(wx, wy, ww, by - wy + 1, S, true); K.lit(wx, wy, ww, by - wy); K.roof(wx - 3, wy - 14, ww + 6, 15, 'slate', 5);
      rc(wx, wy + 13, ww, 1, S[5]);
    }
    for (const wx of [9, 20, 85, 96]) { rc(wx - 1, wy + 3, 6, 1, S[5]); K.win(wx, wy + 5, 4, 6); }
    for (const sx of [11, 23, 87, 99]) slit(sx, wy + 18, 6);
    // the tower
    pole(cx, 2, 16);
    K.stone(tx, ty, tw, by - ty + 1, S, true); K.lit(tx, ty, tw, by - ty); quoins(tx, ty, tw, by - ty);
    // its foot battered out, a course of stone round it at each floor
    for (let r = 0; r < 6; r++) { const ins = (5 - r) >> 1; rc(tx - 2 + ins, by - 5 + r, tw + 4 - ins * 2, 1, S[r === 0 ? 5 : 3 - (r & 1)]); }
    for (const yy of [ty + 24, ty + 46]) { rc(tx - 1, yy, tw + 2, 1, S[5]); rc(tx - 1, yy + 1, tw + 2, 1, S[1]); }
    parapet(tx, tw, ty);
    // windows high up, slits at the corners, banners down its face
    rwin(cx - 7, ty + 7, 5, 10); rwin(cx + 2, ty + 7, 5, 10);
    for (const sx of [tx + 8, tx + tw - 9]) { slit(sx, ty + 9); slit(sx, ty + 30); }
    hHiBanner(K, tx + 5, ty + 29, 14, RED[1], RED[2], GOLD); hHiBanner(K, tx + tw - 10, ty + 29, 14, RED[1], RED[2], GOLD);
    rwin(cx - 3, ty + 29, 6, 11);
    // the arched door, iron-bound, steps up to it, a torch each side
    const db = by - 4;   // (the door's sill: two steps up from the ground)
    hHiArch(K, cx - 7, db - 20, 14, 21, S, Wd[2]); for (let x = cx - 5; x < cx + 6; x += 3) rc(x, db - 14, 1, 15, Wd[1]); rc(cx, db - 20, 1, 21, B[0]);
    for (const yy of [db - 12, db - 4]) { rc(cx - 7, yy, 14, 1, I[2]); for (let x = cx - 6; x < cx + 7; x += 3) px(x, yy, I[4]); } px(cx - 2, db - 8, I[5]); px(cx + 2, db - 8, I[5]);
    steps(cx, by, 20);
    torch(cx - 13, db - 15); torch(cx + 13, db - 15);
    K.ivy(3, wy + 2, 8, 26); K.barrel(98, by); K.crate(92, by, 6); K.tuft(0, by); o.door = cx; o.man = [cx + 12, ty - 3, ty - 11, ty - 1]; return;
  }

  // ---- the castle keep: a great tower of dressed stone under a steep roof, a round turret at each corner capped in
  //      slate with a gilt finial, banners over the near two; crenellated wings either side; a gatehouse at its foot,
  //      the arms over its arch; the town's red and gold hung down its face; every window warm ----
  K.begin(118, 112); const by = 111, cx = 59, kw = 56, kx = cx - 28, ky = 42, wy = by - 36;
  const cone = (c, y, hw0, h, fin) => {   // a cone of slate: c its middle, y its eave, hw0 its half width there
    for (let r = 0; r < h; r++) { const hw = max(0, round((r + 1) * hw0 / h)), yy = y - h + r; for (let xx = -hw; xx <= hw; xx++) { const d = xx / (hw + .5); px(c + xx, yy, SL[r === h - 1 ? 1 : r % 3 === 2 ? 2 : d < -.5 ? 5 : d < 0 ? 4 : d < .5 ? 3 : 2]); } }
    rc(c - hw0 - 1, y, hw0 * 2 + 3, 1, SL[0]); px(c, y - h - 1, gold); px(c, y - h - 2, GOLD); if (fin) { px(c - 1, y - h - 2, gold); px(c + 1, y - h - 2, gold); px(c, y - h - 3, GOLD); }
  };
  const turret = (x, y, w, h) => {   // a round turret: its courses, its roundness in the light, a band at its top
    K.stone(x, y, w, h, S, true); K.atop(() => { K.li(x, y, 2, h, .18); K.li(x + 2, y, 2, h, .07); K.sh(x + w - 4, y, 2, h, .16); K.sh(x + w - 2, y, 2, h, .34); });
    rc(x - 1, y, w + 2, 2, S[4]); rc(x - 1, y, w + 2, 1, S[5]);
  };
  // the far turrets, at the keep's back corners, over its roof
  for (const s of [-1, 1]) { const c = cx + s * 15; turret(c - 4, ky - 27, 9, 20); cone(c, ky - 27, 6, 12, false); slit(c, ky - 22, 4); }
  // the keep's roof, steep slate behind the parapet, the great banner on its ridge
  pole(cx, 3, 20); K.roof(kx + 4, ky - 21, kw - 8, 16, 'slate', 11);
  // the wings, their walks crenellated
  for (const [wx, ww] of [[2, 32], [84, 32]]) {
    hHiAshlar(K, wx, wy, ww, by - wy + 1); K.lit(wx, wy, ww, by - wy);
    rc(wx - 1, wy - 2, ww + 2, 3, S[3]); rc(wx - 1, wy - 2, ww + 2, 1, S[5]); hHiCren(K, wx - 1, wy - 7, ww + 2, S, 6, 4);
    rc(wx, wy + 14, ww, 1, S[5]);
  }
  for (const wx of [8, 19, 95, 106]) { K.win(wx - 1, wy + 4, 5, 7); rc(wx - 2, wy + 2, 7, 1, S[5]); }
  for (const sx of [10, 21, 97, 108]) slit(sx, wy + 19, 6);
  // the keep
  hHiAshlar(K, kx, ky, kw, by - ky + 1); K.lit(kx, ky, kw, by - ky);
  for (const yy of [ky + 26, ky + 48]) { rc(kx - 1, yy, kw + 2, 1, S[5]); rc(kx - 1, yy + 1, kw + 2, 1, S[1]); }
  parapet(kx, kw, ky);
  // its windows: tall ones in pairs, high up; the hangings of red and gold down its face
  for (const wx of [cx - 8, cx + 3]) hHiLancet(K, wx, ky + 6, 5, 13, o);
  hHiBanner(K, kx + 11, ky + 3, 16, RED[1], RED[2], GOLD); hHiBanner(K, kx + kw - 16, ky + 3, 16, RED[1], RED[2], GOLD);
  // the near turrets, at its front corners, taller than the keep
  for (const s of [-1, 1]) { const c = s < 0 ? kx + 1 : kx + kw - 2; turret(c - 6, ky - 12, 13, by - ky + 13); cone(c, ky - 12, 8, 18, true); pole(c, 2, ky - 35); slit(c, ky - 4, 6); slit(c, ky + 20, 6); K.win(c - 1, ky + 42, 3, 5); }
  // the gatehouse: a block before the door, its own merlons, the arch with its gate and the portcullis raised
  const gx = cx - 15, gw = 30, gt = by - 41, db = by - 3;
  hHiAshlar(K, gx, gt, gw, by - gt + 1); K.lit(gx, gt, gw, by - gt); K.atop(() => { K.li(gx, gt, 1, by - gt, .2); K.sh(gx + gw, gt - 4, 3, by - gt + 4, .3); });
  rc(gx - 1, gt - 2, gw + 2, 3, S[3]); rc(gx - 1, gt - 2, gw + 2, 1, S[5]); hHiCren(K, gx - 1, gt - 7, gw + 2, S, 6, 4);
  hHiArch(K, cx - 8, db - 24, 16, 25, S, Wd[2]); for (let x = cx - 6; x < cx + 7; x += 3) rc(x, db - 17, 1, 18, Wd[1]); rc(cx, db - 21, 1, 22, B[0]);
  for (let x = cx - 7; x <= cx + 7; x += 2) rc(x, db - 23, 1, 5, I[3]); rc(cx - 7, db - 20, 15, 1, I[3]); for (let x = cx - 7; x <= cx + 7; x += 2) px(x, db - 18, I[5]);
  for (const yy of [db - 12, db - 5]) { rc(cx - 8, yy, 16, 1, I[2]); for (let x = cx - 7; x < cx + 8; x += 3) px(x, yy, I[4]); }
  arms(cx - 3, gt + 3); for (const s of [-1, 1]) slit(cx + s * 10, gt + 5, 6);
  steps(cx, by, 22);
  torch(cx - 12, db - 20); torch(cx + 12, db - 20);
  K.ivy(2, wy + 4, 8, 28); K.tuft(0, by); K.tuft(114, by); o.door = cx; o.man = [cx + 13, ky - 2, ky - 6, ky - 1];
};

HDRAW.stables = function (K, lv, o) {
  const { rc, px, ri } = K, Wd = HPAL.wood, B = HPAL.beam, I = HPAL.iron, S = HPAL.stone, HY = HPAL.hay, D = HPAL.dirt;
  // a horse, side-on: a map of its coat, drawn with a dark line round it so it stands clear of the rails behind it.
  // '.' is air, ',' air that the line leaves alone (between the legs); x its left, y the ground under its hooves
  const BAY = { w: '#e8e3d2', l: '#a8733f', b: '#8a5530', n: '#8f5a33', h: '#8a5530', s: '#6b3f22', f: '#4a2c18', p: '#2b1d16', d: '#15101a', m: '#21150f', k: '#15101a', e: '#6b3f22', E: '#3b2416', o: '#1d1418' };
  const GREY = { w: '#ecebf0', l: '#ecebf0', b: '#c9c8d0', n: '#cfced6', h: '#c9c8d0', s: '#a09fab', f: '#7a7985', p: '#8c8b97', d: '#3a3945', m: '#5e5d69', k: '#262530', e: '#a09fab', E: '#7a7985', o: '#25222c' };
  const HORSE = [
    '...........eE..',
    '..........mlw..',
    '.........mnhkw.',
    '........mnnhhhw',
    '.......mnnn..hd',
    '.lllllmnnnn....',
    'mbbbbbbbbbbb...',
    'mbbbbbbbbbbb...',
    'm.sbbbbbbbs....',
    'm.s,f,,,f,s....',
    'm.p,f,,,f,p....',
    '..p,f,,,f,p....',
    '..d,d,,,d,d....'];
  const HEAD = ['.eE...', 'mlhw..', 'mnhkw.', 'mnhhhw', 'mnn.hd', 'mnn...'];
  const fig = (M, x, y, flip, C) => {
    const h = M.length, W = M[0].length, at = (i, r) => r >= 0 && r < h && i >= 0 && i < W && M[r][i] !== '.' && M[r][i] !== ',', X = i => flip ? x + W - 1 - i : x + i;
    for (let r = -1; r <= h; r++) for (let i = -1; i <= W; i++) if (!at(i, r) && !(r >= 0 && r < h && i >= 0 && i < W && M[r][i] === ',') && (at(i - 1, r) || at(i + 1, r) || at(i, r - 1) || at(i, r + 1))) px(X(i), y - h + 1 + r, C.o);
    for (let r = 0; r < h; r++) for (let i = 0; i < W; i++) if (at(i, r)) px(X(i), y - h + 1 + r, C[M[r][i]]);
  };
  const horse = (x, y, flip, C) => fig(HORSE, x, y, flip, C);
  // a horse's head over a half door, turned to look down the street: x its left, y the row its neck goes down behind
  const head = (x, y, C) => fig(HEAD, x, y, false, C);
  // a post-and-rail fence from x0 to x1, its posts standing on y, h tall
  const fence = (x0, x1, y, h, step = 7) => {
    for (const ry of [y - h + 3, y - (h >> 1) + 1]) { rc(x0, ry, x1 - x0 + 1, 1, Wd[4]); rc(x0, ry + 1, x1 - x0 + 1, 1, Wd[2]); }
    for (let x = x0; x <= x1; x += step) { rc(x, y - h + 1, 2, h, Wd[2]); rc(x, y - h + 1, 1, h, Wd[4]); px(x, y - h, Wd[5]); px(x + 1, y, Wd[1]); }
  };
  // a fence coming forward from a back post (xb on yb) to a front one (xf on yf)
  const side = (xb, yb, xf, yf, h) => { for (const k of [h - 3, (h >> 1) - 1]) { K.line(xb, yb - k, xf, yf - k, Wd[4]); K.line(xb, yb - k + 1, xf, yf - k + 1, Wd[2]); } K.post(xf, yf, h, Wd, 2); px(xf, yf - h, Wd[5]); };
  const bale = (x, y) => { rc(x, y - 4, 8, 5, HY[2]); rc(x, y - 4, 8, 1, HY[4]); rc(x, y - 4, 1, 5, HY[3]); rc(x + 7, y - 3, 1, 4, HY[0]); rc(x + 2, y - 4, 1, 5, HY[0]); rc(x + 5, y - 4, 1, 5, HY[0]); px(x + 3, y - 2, HY[3]); px(x + 6, y - 1, HY[1]); };
  const strew = (x0, x1, y0, y1) => { for (let i = 0; i < (x1 - x0) * (y1 - y0 + 1) * .12; i++) px(x0 + ri(0, x1 - x0), ri(y0, y1), D[ri(1, 4)]); for (let i = 0; i < (x1 - x0) * .3; i++) px(x0 + ri(0, x1 - x0), ri(y0, y1), HY[ri(1, 3)]); };
  // a saddle over a rail: the seat, its red cloth under it, a stirrup hanging
  const saddle = (x, y) => {   // x its back end, y the rail it rides on
    const T = HPAL.tile; rc(x - 1, y + 1, 12, 4, T[2]); rc(x - 1, y + 1, 12, 1, T[3]); rc(x - 1, y + 4, 12, 1, T[1]); for (let i = 0; i < 12; i += 2) px(x - 1 + i, y + 5, T[1]);
    rc(x + 1, y - 1, 8, 2, Wd[3]); rc(x + 2, y - 1, 6, 1, Wd[4]); rc(x - 1, y - 3, 2, 4, Wd[2]); px(x - 1, y - 3, Wd[4]); rc(x + 8, y - 2, 2, 3, Wd[2]); px(x + 8, y - 2, Wd[5]);
    rc(x + 2, y + 1, 5, 4, Wd[2]); rc(x + 2, y + 1, 5, 1, Wd[4]); rc(x + 6, y + 1, 1, 4, Wd[1]); rc(x + 4, y + 5, 1, 2, Wd[1]); rc(x + 3, y + 7, 3, 1, I[4]); px(x + 3, y + 6, I[3]); px(x + 5, y + 6, I[3]);
  };
  // the hay rack: a crib of slats, wider at the top, on its legs, the hay heaped in it
  const rack = (x, y) => {
    K.post(x, y, 11, Wd, 1); K.post(x + 11, y, 11, Wd, 1); rc(x, y - 3, 12, 1, Wd[2]);
    for (let r = 0; r < 6; r++) { const ins = r >> 1; rc(x + ins, y - 10 + r, 12 - ins * 2, 1, r === 0 ? Wd[4] : r === 5 ? Wd[1] : '#2b2012'); }
    for (let i = 0; i < 5; i++) rc(x + 1 + i * 2 + (i > 2 ? 1 : 0), y - 9, 1, 5, Wd[3]);
    for (let i = 0; i < 12; i++) { px(x + i, y - 11, HY[2 + (i % 3 === 1 ? 1 : 0)]); if (i > 1 && i < 10) px(x + i, y - 12, HY[i & 1 ? 3 : 2]); } px(x + 4, y - 13, HY[4]); px(x + 7, y - 13, HY[3]); px(x - 1, y - 10, HY[2]); px(x + 12, y - 9, HY[1]);
  };

  if (lv <= 1) {
    // ---- the paddock: trodden ground fenced with posts and rails, its sides coming forward to the corners; a horse
    //      at the hay rack, a water trough ----
    K.begin(60, 30); const by = 29, bk = by - 8;
    for (let y = bk - 1; y <= by; y++) { const ins = round((by - y) * .4); rc(2 + ins, y, 56 - ins * 2, 1, D[y > by - 2 ? 3 : 2]); }
    strew(4, 55, bk - 1, by);
    fence(5, 54, bk, 11, 7); side(5, bk, 1, by, 11); side(54, bk, 57, by, 11);
    rack(40, bk + 2);
    horse(21, by - 2, false, BAY);
    hHiTrough(K, 6, by, 10); rc(18, by - 3, 3, 3, Wd[3]); rc(18, by - 3, 3, 1, I[3]);
    K.tuft(0, by); K.tuft(57, by - 1); o.door = 30; return;
  }

  if (lv === 2) {
    // ---- the stables: a block of boards on a stone footing under shingles, two stalls with their half doors and
    //      a head looking out of one, a horseshoe over each; the paddock rail beside it, a saddle over it; hay bales ----
    K.begin(64, 40); const by = 39, x0 = 2, w = 38, wy = by - 19, fx = x0 + w;
    for (let y = by - 5; y <= by; y++) rc(fx - 1, y, 64 - fx, 1, D[y > by - 2 ? 3 : 2]); strew(fx, 62, by - 5, by);
    fence(fx, 61, by - 5, 12, 7); side(61, by - 5, 62, by, 12);
    K.plank(x0, wy, w, 17, Wd); K.stone(x0, by - 2, w, 3, S); for (const x of [x0, x0 + 18, x0 + w - 2]) { rc(x, wy, 2, 17, B[2]); rc(x, wy, 1, 17, B[3]); } K.lit(x0, wy, w, 19);
    K.roof(x0 - 3, wy - 13, w + 6, 14, 'wood', 4);
    // the stalls: the top of each door open on the dark, the bottom shut and braced
    for (const dx of [x0 + 5, x0 + 23]) {
      rc(dx - 1, by - 16, 11, 2, B[2]); rc(dx - 1, by - 16, 11, 1, B[4]); rc(dx - 1, by - 14, 1, 13, B[2]); rc(dx + 9, by - 14, 1, 13, B[1]);
      rc(dx, by - 14, 9, 6, '#120d16'); rc(dx, by - 14, 9, 1, '#1d1622'); K.board(dx, by - 8, 9, 6, Wd); K.line(dx, by - 3, dx + 8, by - 7, B[1]); rc(dx, by - 8, 9, 1, Wd[5]); px(dx + 7, by - 5, I[4]);
      rc(dx + 3, by - 18, 3, 1, I[4]); px(dx + 3, by - 17, I[4]); px(dx + 5, by - 17, I[4]);
    }
    head(x0 + 7, by - 9, BAY);
    rc(x0 + 16, by - 12, 3, 1, I[3]); rc(x0 + 17, by - 11, 1, 4, Wd[1]); px(x0 + 16, by - 8, Wd[1]);
    saddle(fx + 4, by - 14);
    bale(fx + 3, by); bale(fx + 13, by); bale(fx + 13, by - 5);
    K.tuft(62, by); o.door = x0 + 9; return;
  }

  // ---- the horse yard: a stable range, stone below and boards above, a hayloft door in a gablet with the beam that
  //      hoists the hay to it; a weathervane on the ridge; a grey tied at the wall, a bay out in the yard; a lantern ----
  K.begin(66, 44); const by = 43, x0 = 2, w = 44, gy = by - 13, uy = gy - 9, fx = x0 + w;
  for (let y = by - 6; y <= by; y++) rc(fx - 1, y, 66 - fx, 1, D[y > by - 2 ? 3 : 2]); strew(fx, 64, by - 6, by);
  fence(fx, 64, by - 6, 12, 6);
  K.stone(x0, gy, w, by - gy + 1, S, true); K.lit(x0, gy, w, by - gy);
  K.plank(x0, uy, w, 9, Wd); rc(x0, gy - 1, w, 2, B[2]); rc(x0, gy - 1, w, 1, B[4]); for (const x of [x0, x0 + w - 2]) { rc(x, uy, 2, 9, B[2]); rc(x, uy, 1, 9, B[3]); } K.lit(x0, uy, w, 9);
  K.roof(x0 - 3, uy - 12, w + 6, 13, 'slate', 4);
  // the weathervane: an iron rod, the arrow, a horse cut in gilt tin over it
  const vx = x0 + 9; rc(vx, uy - 20, 1, 9, I[3]); rc(vx - 3, uy - 15, 7, 1, I[4]); px(vx + 4, uy - 16, I[4]); px(vx + 4, uy - 14, I[4]); px(vx - 4, uy - 16, I[3]); px(vx - 4, uy - 14, I[3]);
  rc(vx - 2, uy - 19, 5, 2, '#c9a03a'); rc(vx - 2, uy - 19, 5, 1, '#ffd35a'); px(vx + 3, uy - 20, '#ffd35a'); px(vx + 2, uy - 21, '#c9a03a'); px(vx - 2, uy - 17, '#8a6a1e'); px(vx + 2, uy - 17, '#8a6a1e'); px(vx - 3, uy - 19, '#8a6a1e');
  // the gablet over the loft door, the door open on the hay, the hoist beam out over the yard with its rope
  const lx = x0 + 26, lg = uy - 4;
  rc(lx - 1, lg, 11, uy - lg + 9, B[1]); K.plank(lx, lg + 1, 9, uy - lg + 7, Wd); rc(lx + 1, lg + 3, 7, 8, '#120d16'); for (let i = 0; i < 7; i++) px(lx + 1 + i, lg + 8 + (i & 1), HY[1 + (i % 3)]); px(lx + 3, lg + 7, HY[3]);
  for (let r = 0; r < 7; r++) rc(lx + 4 - r - 1, lg - 7 + r, r * 2 + 3, 1, HPAL.slate[r === 0 ? 5 : r === 6 ? 0 : 3 + (r & 1)]);
  rc(lx + 4, lg - 2, 9, 2, B[2]); rc(lx + 4, lg - 2, 9, 1, B[4]); rc(lx + 12, lg, 1, 7, HPAL.cloth[3]); px(lx + 12, lg - 1, I[4]); px(lx + 11, lg + 7, I[4]); px(lx + 12, lg + 8, I[4]);
  // the stalls: arched in the stone, their half doors; a lantern between them
  for (const dx of [x0 + 4, x0 + 31]) { hHiArch(K, dx, by - 12, 8, 12, S, '#120d16'); K.board(dx, by - 6, 8, 6, Wd); rc(dx, by - 6, 8, 1, Wd[5]); K.line(dx, by - 1, dx + 7, by - 5, B[1]); }
  K.lantern(x0 + 26, gy + 1);
  // the grey tied to a ring in the wall, the bay out in the yard
  px(x0 + 16, gy + 4, I[4]); K.line(x0 + 15, gy + 5, x0 + 13, gy + 7, HPAL.cloth[2]);
  horse(x0 + 12, by - 1, true, GREY); horse(fx + 2, by - 2, false, BAY);
  bale(x0 - 1, by); K.tuft(30, by); o.door = x0 + 8;
};
