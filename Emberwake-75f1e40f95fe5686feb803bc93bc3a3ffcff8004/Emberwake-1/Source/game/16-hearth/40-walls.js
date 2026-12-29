// ============================================================
//  THE HEARTH: the ring wall and its gates as they stand (7-raids.js has what they are: HGATE and its levels, what hacks
//  at a gate, what cannot be walked through, the bowmen on a gatehouse).
//    I    the palisade      sharpened stakes, a watch post of logs at each corner, posts of logs at the roads, timber doors
//    II   the stone wall    coursed stone and battlements; square towers at the corners and either side of each road;
//                           torches along the walls while the fire burns
//    III  the gatehouse     dressed stone and taller, slits in the merlons and banners down it; round towers under slate
//                           cones at the corners; at each road a tall tower and a bastion, and a portcullis between them
//  The walls across the screen are painted once for each size of town, as one long wall (hWallPaint), and each run of the
//  line they stand on (47-land.js hWallLine) shows its own piece of it. Those that run up the screen are a row of slabs, so
//  that whoever walks beside them stands in front of them or behind, as they should. Over water: 40-arches.js.
//  The ring and its corners follow the stronger gate (hWallLv); each road's towers and doors follow its own gate.
//  HDRAW.ctower, .gtower and .gbast: a corner, the tower on the far side of a road and the bastion on the near side, a
//  picture for each level. HDRAW.gate's third level: the gatehouse, as the ledger's list and the gate's card show it.
// ============================================================
const HWCV = { key: '', cv: null, torch: [] };
const HWALL_TORCH = 112;   // (a torch on the stone walls every so far)
// the walls across the screen, W wide, at a level of the ring: [the picture, where its torches burn on it]
function hWallPaint(W, lv) {
  const o = { win: [], smoke: [], glow: [], flag: [], fire: [], sail: [], door: 0 }, K = hearthKit(mulberry32(W * 31 + lv), o), { rc } = K, S = HPAL.stone;
  if (lv < 2) {   // stakes, sharpened, and a rail along them
    K.begin(W, 18); const A = HPAL.wood;
    for (let x = 2; x < W - 2; x += 4) { const hg = 12 + ((x >> 2) & 1) + (hh(x, 3, W) < .2 ? 1 : 0); rc(x - 1, 16 - hg, 5, hg + 2, INK); rc(x, 17 - hg, 4, hg, A[2]); rc(x, 17 - hg, 1, hg, A[4]); rc(x + 3, 17 - hg, 1, hg, A[1]); rc(x + 1, 16 - hg, 2, 1, A[5]); }
    rc(2, 9, W - 4, 1, A[1]); return [K.cv, []];
  }
  const tall = lv > 2, H = tall ? 27 : 21, by = H - 1, body = tall ? 17 : 13, top = by - body, torch = [];
  K.begin(W, H);
  if (tall) hHiAshlar(K, 0, top, W, body + 1, S, 0); else K.stone(0, top, W, body + 1, S, true);
  if (tall) { rc(0, top + 9, W, 1, S[4]); rc(0, top + 10, W, 1, S[1]); }   // (a string course)
  // the merlons along the top (in the taller wall, a slit in every third), the coping in front of the walk
  rc(0, top - 2, W, 1, INK); const step = 7, mw = 4, n = floor((W - mw) / step) + 1, x0 = (W - ((n - 1) * step + mw)) >> 1;
  for (let i = 0; i < n; i++) { const xx = x0 + i * step; rc(xx - 1, top - 7, mw + 2, 6, INK); rc(xx, top - 6, mw, 5, S[3]); rc(xx, top - 6, mw, 1, S[5]); rc(xx + mw - 1, top - 5, 1, 4, S[1]); if (tall && i % 3 === 1) rc(xx + 1, top - 4, 2, 3, '#120d16'); }
  rc(0, top - 1, W, 2, S[4]); rc(0, top - 1, W, 1, S[5]); rc(0, top + 1, W, 1, S[1]);
  if (tall) {   // pilasters, and a banner hung between every other pair
    for (let x = 48; x < W - 12; x += 96) { rc(x, top + 2, 5, body - 2, S[3]); rc(x, top + 2, 1, body - 2, S[4]); rc(x + 4, top + 2, 1, body - 2, S[1]); }
    for (let x = 142; x < W - 20; x += 192) hHiBanner(K, x, top + 3, 11);
  } else for (let x = K.ri(4, 20); x < W - 10; x += K.ri(18, 46)) K.ivy(x, by - 7, K.ri(3, 9), 7);   // (moss and ivy at its foot)
  // iron brackets for the torches
  for (let x = 56; x < W - 20; x += HWALL_TORCH) { rc(x, by - 8, 1, 4, HPAL.iron[2]); rc(x - 1, by - 9, 3, 1, HPAL.iron[4]); torch.push([x, by - 9]); }
  K.atop(() => { K.sh(0, by - 1, W, 2, .25); K.li(0, top + 2, W, 1, .05); });
  return [K.cv, torch];
}
// one slab of a wall that runs up the screen, seen end on: the stone ones with merlons on either side of the walk (m)
function hWallSlab(c, x, y, lv, hg, m) {
  if (lv < 2) { const A = HPAL.wood; c.fillStyle = INK; c.fillRect(x - 3, y - hg - 1, 6, hg + 2); c.fillStyle = A[2]; c.fillRect(x - 2, y - hg, 4, hg); c.fillStyle = A[4]; c.fillRect(x - 2, y - hg, 1, hg); c.fillStyle = A[5]; c.fillRect(x - 1, y - hg - 1, 2, 1); return; }
  const A = HPAL.stone, w = lv > 2 ? 9 : 7, l = x - (w >> 1);
  c.fillStyle = INK; c.fillRect(l - 1, y - hg - 1, w + 2, hg + 2);
  c.fillStyle = A[2]; c.fillRect(l, y - hg, w, hg); c.fillStyle = A[4]; c.fillRect(l, y - hg, w, 2); c.fillStyle = A[1]; c.fillRect(l, y - hg + 6, w, 1); c.fillRect(l + ((y >> 2) & 1 ? 2 : 4), y - hg + 2, 1, 4);
  if (lv > 2) { c.fillStyle = A[3]; c.fillRect(l, y - hg + 9, w, 1); }
  if (m) for (const mx of [l, l + w - 2]) { c.fillStyle = INK; c.fillRect(mx - 1, y - hg - 5, 4, 5); c.fillStyle = A[3]; c.fillRect(mx, y - hg - 4, 2, 4); c.fillStyle = A[5]; c.fillRect(mx, y - hg - 4, 2, 1); }
}
// a tower of the ring where it stands (by: its foot), its banner and its torches
function hTowerDraw(c, s, x, by, lit, fk) {
  const tx = x - s.ax, ty = by - s.h; c.drawImage(s.cv, tx, ty); hLive(c, s, tx, ty);
  if (lit) for (const q of s.fire) hFlame(c, tx + q[0], ty + q[1], q[2], fk);
}
// a door of the gate, a hand's breadth of it at a time (y: its foot), and a portcullis the same way
function hGateSlab(c, x, y, lv, hit) {
  if (lv > 2) {
    const I = HPAL.iron; c.fillStyle = INK; c.fillRect(x - 3, y - 12, 6, 13); c.fillStyle = hit ? '#8b8fa5' : I[1]; c.fillRect(x - 2, y - 11, 4, 11);
    c.fillStyle = I[3]; c.fillRect(x - 2, y - 11, 1, 11); c.fillRect(x + 1, y - 11, 1, 11); c.fillStyle = I[4]; c.fillRect(x - 2, y - 8, 4, 1); c.fillRect(x - 2, y - 4, 4, 1);
    c.fillStyle = I[5]; c.fillRect(x - 2, y, 1, 1); c.fillRect(x + 1, y, 1, 1); return;
  }
  const Wd = HPAL.wood; c.fillStyle = INK; c.fillRect(x - 3, y - 10, 6, 11); c.fillStyle = hit ? '#c9a06a' : Wd[2]; c.fillRect(x - 2, y - 9, 4, 9);
  c.fillStyle = Wd[4]; c.fillRect(x - 2, y - 9, 1, 9); c.fillStyle = HPAL.iron[2]; c.fillRect(x - 2, y - 7, 4, 1); c.fillRect(x - 2, y - 3, 4, 1);
}
// (8.7) a postern in the north or the south run (by: its foot): a doorway your own walk through, its door shut while a
// raid is on
function hPosternDraw(c, x, by, lv, shut) {
  const h = lv > 1 ? 13 : 11, A = lv > 1 ? HPAL.stone : HPAL.wood, Wd = HPAL.wood;
  c.fillStyle = INK; c.fillRect(x - 6, by - h - 2, 12, h + 2); c.fillStyle = A[3]; c.fillRect(x - 5, by - h - 1, 2, h + 1); c.fillRect(x + 3, by - h - 1, 2, h + 1); c.fillRect(x - 5, by - h - 1, 10, 2); c.fillStyle = A[5]; c.fillRect(x - 5, by - h - 1, 10, 1);
  if (!shut) { c.fillStyle = '#120d16'; c.fillRect(x - 3, by - h + 1, 6, h - 1); c.fillStyle = 'rgba(255,211,90,.25)'; c.fillRect(x - 3, by - 1, 6, 1); return; }
  c.fillStyle = Wd[2]; c.fillRect(x - 3, by - h + 1, 6, h - 1); c.fillStyle = Wd[4]; c.fillRect(x - 3, by - h + 1, 1, h - 1); c.fillRect(x, by - h + 1, 1, h - 1); c.fillStyle = HPAL.iron[2]; c.fillRect(x - 3, by - h + 3, 6, 1); c.fillRect(x - 3, by - 3, 6, 1);
}
// (8.7) a gate going up where none stood yet: its two posts either side of the road, rising with it, and the timber
// still to go up at their feet
function hGateFrames(list, x0, x1) {
  const A = HPAL.wood; for (const sg of [-1, 1]) {
    const g = hGateOf(sg), x = round(hGateX(sg)); if (!g.up || g.lv || x < x0 - 40 || x > x1 + 40) continue; const h = 4 + round(g.b * 20), n = max(1, 3 - floor(g.b * 3)), px = x - sg * 15;
    for (const by of [167, 203]) list.push([by, 2, () => { ctx.fillStyle = INK; ctx.fillRect(x - 4, by - h - 1, 8, h + 2); for (let i = 0; i < 2; i++) { ctx.fillStyle = A[2]; ctx.fillRect(x - 3 + i * 3, by - h + i, 3, h - i); ctx.fillStyle = A[4]; ctx.fillRect(x - 3 + i * 3, by - h + i, 1, h - i); } }]);
    list.push([190, 2, () => { for (let i = 0; i < n; i++) { const yy = 182 + i * 4; ctx.fillStyle = INK; ctx.fillRect(px - 7, yy - 1, 14, 4); ctx.fillStyle = A[3]; ctx.fillRect(px - 6, yy, 12, 2); ctx.fillStyle = A[5]; ctx.fillRect(px - 6, yy, 1, 2); } }]);
  }
}
// the ring and its gates, as things that stand (the renderer asks, with the rest of the town)
function hWallList(list, lights, x0, x1) {
  const S = HS, lv = hWallLv(); hGateFrames(list, x0, x1); if (!lv) return; const L = hWallLine(), xw = round(L.g[0].x), xe = round(L.g[1].x), W = xe - xw + 8, key = W + ':' + lv, quiet = !hRaidOn() && G.dn > .3, lit = S.fire > 0 && !S.low, fk = hFlameK(), y0 = TOWN.vt - 40, y1 = TOWN.vt + TOWN.vh + 76;
  if (HWCV.key !== key) { HWCV.key = key; [HWCV.cv, HWCV.torch] = hWallPaint(W, lv); }
  // the runs across the screen, each its own piece of the one long wall, on its arches where it stands in water
  const cv = HWCV.cv, wx = xw - 4;
  for (const r of L.h) {
    const y = r.y, top = y + 3 - cv.height, l = round(r.x0 - 4 - wx), w = round(r.x1 + 4 - wx) - l, T = lit ? HWCV.torch.filter(q => q[0] > l + 8 && q[0] < l + w - 8) : []; if (y < y0 || y > y1 || r.x1 < x0 || r.x0 > x1) continue;
    list.push([y + 2, 2, () => { hArchDraw(ctx, r, lv, x0, x1); ctx.drawImage(cv, l, 0, w, cv.height, wx + l, top, w, cv.height); for (const b of HWALL.posts) if (b.y0 + 2 === y && b.px > max(r.x0, x0 - 20) && b.px < min(r.x1, x1 + 20)) hPosternDraw(ctx, b.px, y + 2, lv, b.shut); for (const q of T) { const tx = wx + q[0]; if (tx > x0 && tx < x1) hFlame(ctx, tx, top + q[1], 1.2, fk); } }]);
    for (const q of T) { const tx = wx + q[0]; if (tx > x0 - 40 && tx < x1 + 40) lights.push([tx, top + q[1] - 3, 30]); }
  }
  hSentryList(list, x0, x1, lv, cv, wx);   // (the sentries on the north wall: 43-defence.js)
  // a tower on every corner that stands out
  const ct = hearthSprite('ctower', lv, 0);
  for (const [x, y] of L.c) { if (x < x0 - 40 || x > x1 + 40 || y < y0 || y > y1) continue; list.push([y + 3, 2, () => { hArchFoot(ctx, x, y); hTowerDraw(ctx, ct, x, y + 4, lit, fk); }]); if (lit) for (const q of ct.fire) lights.push([x - ct.ax + q[0], y + 4 - ct.h + q[1] - 3, 32]); }
  // a run up the screen: a slab every four, merlons on every other pair (gap: none where the road goes through)
  const hg = lv > 2 ? 16 : lv > 1 ? 13 : 0;
  const up = (r, gap) => { const x = r.x, b = r.y1; if (x < x0 - 40 || x > x1 + 40) return; for (let y = r.y0 + 8; y < b - 4; y += 16) { const ya = y; if (ya + 12 < y0 || ya > y1) continue; list.push([min(b - 6, ya + 12), 2, () => { for (let k = 0; k < 4; k++) { const yy = ya + k * 4; if (gap && yy > 160 && yy < 207 || yy >= b - 4) continue; if (hWetAt(r, yy)) hArchEdge(ctx, x, yy, lv); hWallSlab(ctx, x, yy, lv, hg || 11 + ((yy >> 2) & 1), lv > 1 && (yy >> 3) & 1); } }]); } };
  for (const v of L.v) up(v);
  for (const sg of [-1, 1]) {
    const x = sg < 0 ? xw : xe, g = hGateOf(sg); if (x < x0 - 40 || x > x1 + 40) continue;
    up(L.g[sg < 0 ? 0 : 1], 1);
    if (!g.lv) continue;
    // the gate: a tower on the far side of the road and a bastion on the near (posts of logs, at first), the doors between
    const gt = hearthSprite('gtower', g.lv, 0), gb = hearthSprite('gbast', g.lv, 0);
    list.push([167, 2, () => hTowerDraw(ctx, gt, x, 167, lit, fk)]); list.push([203, 2, () => { hTowerDraw(ctx, gb, x, 203, lit, fk); if (gb.man && !g.down && HGATE[g.lv].bow) hManOn(ctx, gb, x - gb.ax, 203 - gb.h, g.wu); }]);   // (its bowman: 43-defence.js)
    if (lit) for (const [s, b] of [[gt, 167], [gb, 203]]) for (const q of s.fire) lights.push([x - s.ax + q[0], b - s.h + q[1] - 3, 36]);
    // (open by day in peace, and for any friend who comes up to it)
    const open = g.down || quiet || hCount(x, 184, 30, 0, false) > 0 || S.folk.some(f => !f.out && !f.in && abs(f.x - x) < 24);
    for (let y = 172; y <= 196; y += 4) {
      const yy = y;
      if (g.down) { if ((yy * 7) % 5 < 2) list.push([yy, 2, () => { ctx.fillStyle = INK; ctx.fillRect(x - 3, yy - 4, 6, 5); ctx.fillStyle = g.lv > 2 ? HPAL.iron[2] : HPAL.wood[1]; ctx.fillRect(x - 2, yy - 3, 4, 3); }]); continue; }
      if (!open) list.push([yy, 2, () => hGateSlab(ctx, x, yy, g.lv, g.flash > 0)]);
    }
    if (g.flash > 0) g.flash--;
    if (!g.down && g.hp < HGATE[g.lv].hp) list.push([203, 2, () => { ctx.fillStyle = INK; ctx.fillRect(x - 11, 142, 22, 3); ctx.fillStyle = '#ffd35a'; ctx.fillRect(x - 10, 143, max(1, round(20 * g.hp / HGATE[g.lv].hp)), 1); }]);
  }
}

// ---------------- the towers' pictures ----------------
// a round tower's top: corbels, the walk on them, a slate cone over it and a banner on a pole (cx: its middle; y: the
// top of its wall). The cone is r rows high
function hRingCone(K, o, cx, y, w, r) {
  const { rc, px } = K, S = HPAL.stone, P = HPAL.slate;
  for (let x = cx - (w >> 1) - 1; x < cx + (w >> 1) + 1; x += 3) { rc(x, y - 3, 2, 3, S[3]); px(x, y - 3, S[5]); }
  rc(cx - (w >> 1) - 2, y - 5, w + 4, 2, S[4]); rc(cx - (w >> 1) - 2, y - 5, w + 4, 1, S[5]);
  for (let k = 0; k < r; k++) { const hw = max(1, round((k + 1) * (w / 2 + 1) / r)); rc(cx - hw, y - 5 - r + k, hw * 2, 1, P[k === r - 1 ? 1 : k < 2 ? 5 : 3 + ((k >> 1) & 1)]); px(cx - hw, y - 5 - r + k, P[4]); px(cx + hw - 1, y - 5 - r + k, P[1]); }
  rc(cx, y - 13 - r, 1, 8, HPAL.wood[4]); px(cx, y - 14 - r, '#ffd35a'); o.flag.push([cx, y - 13 - r]);
}
// a square tower's top: the coping and its merlons
function hRingCren(K, x, y, w) { const S = HPAL.stone; K.rc(x - 1, y - 1, w + 2, 2, S[4]); K.rc(x - 1, y - 1, w + 2, 1, S[5]); hHiCren(K, x - 1, y - 6, w + 2, S, 5, 3); }
// a round body: dressed stone, lit on its left and shaded round to its right
function hRingRound(K, x, y, w, h) { hHiAshlar(K, x, y, w, h, HPAL.stone, 0); K.atop(() => { K.li(x, y, 3, h, .12); K.sh(x + w - 5, y, 5, h, .24); K.sh(x + w - 2, y, 2, h, .2); }); }
const hRingSlit = (K, x, y, h) => { K.rc(x, y, 2, h, '#120d16'); K.rc(x - 1, y + h, 4, 1, HPAL.stone[4]); };
// logs stood on end and bound, sharpened at the top (n of them, side by side)
function hRingLogs(K, x, by, n, h) { const { rc, px } = K, Wd = HPAL.wood; for (let i = 0; i < n; i++) { const lx = x + i * 3, top = h + ((i * 2) % 3); rc(lx, by - top, 3, top + 1, Wd[2]); rc(lx, by - top, 1, top + 1, Wd[4]); rc(lx + 2, by - top, 1, top + 1, Wd[0]); px(lx + 1, by - top - 1, Wd[5]); } }
Object.assign(HDRAW, {
  // ---- a corner of the ring: a watch post of logs; a square tower, battlemented; a round tower under a slate cone ----
  ctower(K, lv, o) {
    const { rc } = K, Wd = HPAL.wood;
    if (lv < 2) {
      K.begin(16, 40); const by = 39; hRingLogs(K, 1, by, 5, 27);
      rc(0, by - 22, 16, 3, Wd[3]); rc(0, by - 22, 16, 1, Wd[5]); rc(0, by - 19, 16, 1, Wd[0]); K.line(1, by - 19, 3, by - 15, Wd[1]); K.line(14, by - 19, 12, by - 15, Wd[1]);   // (a walk round the top, on brackets)
      rc(1, by - 9, 14, 1, HPAL.cloth[1]); rc(1, by - 8, 14, 1, HPAL.cloth[3]); rc(8, by - 38, 1, 10, Wd[4]); o.flag.push([8, by - 38]); return;
    }
    if (lv === 2) {
      K.begin(18, 42); const by = 41, x0 = 2, w = 14, wy = by - 29;
      K.stone(x0, wy, w, 30, HPAL.stone, true); K.lit(x0, wy, w, 29); hRingCren(K, x0, wy, w); hRingSlit(K, x0 + 6, wy + 8, 5); hRingSlit(K, x0 + 6, wy + 18, 4);
      rc(x0 - 1, by - 3, w + 2, 4, HPAL.stone[2]); rc(x0 - 1, by - 3, w + 2, 1, HPAL.stone[4]); rc(x0 + 2, wy + 5, 1, 3, HPAL.iron[3]); o.fire.push([x0 + 2, wy + 5, 1]); return;
    }
    K.begin(22, 66); const by = 65, x0 = 3, w = 16, wy = by - 34, cx = x0 + (w >> 1);
    hRingRound(K, x0, wy, w, 35); hRingCone(K, o, cx, wy, w, 16); hRingSlit(K, cx - 1, wy + 9, 6); hRingSlit(K, cx - 1, wy + 22, 5);
    rc(x0 - 1, by - 3, w + 2, 4, HPAL.stone[3]); rc(x0 - 1, by - 3, w + 2, 1, HPAL.stone[5]); rc(x0 + 2, wy + 5, 1, 3, HPAL.iron[3]); o.fire.push([x0 + 2, wy + 5, 1]);
  },
  // ---- the far side of a road through the ring: a post of logs with its cresset; a square tower; a round tower, coned ----
  gtower(K, lv, o) {
    const { rc } = K, I = HPAL.iron;
    if (lv < 2) { K.begin(10, 30); const by = 29; hRingLogs(K, 1, by, 3, 23); rc(0, by - 13, 10, 1, HPAL.cloth[1]); rc(3, by - 26, 4, 2, I[3]); rc(3, by - 26, 4, 1, I[4]); o.fire.push([5, by - 26, 1.4]); return; }
    if (lv === 2) { K.begin(16, 40); const by = 39, x0 = 2, w = 12, wy = by - 29; K.stone(x0, wy, w, 30, HPAL.stone, true); K.lit(x0, wy, w, 29); hRingCren(K, x0, wy, w); hRingSlit(K, x0 + 5, wy + 8, 5); rc(x0 + 2, wy + 13, 1, 3, I[3]); o.fire.push([x0 + 2, wy + 13, 1.1]); return; }
    K.begin(22, 72); const by = 71, x0 = 3, w = 16, wy = by - 40, cx = x0 + (w >> 1);
    hRingRound(K, x0, wy, w, 41); hRingCone(K, o, cx, wy, w, 16); hRingSlit(K, cx - 1, wy + 7, 6); hHiBanner(K, cx - 2, wy + 17, 12); rc(x0 + 1, wy + 33, 1, 3, I[3]); o.fire.push([x0 + 1, wy + 33, 1.1]);
  },
  // ---- the near side of the road: a shorter post; a squat tower; a round bastion, battlemented ----
  gbast(K, lv, o) {
    const { rc } = K, I = HPAL.iron;
    if (lv < 2) { K.begin(10, 24); const by = 23; hRingLogs(K, 1, by, 3, 18); rc(0, by - 9, 10, 1, HPAL.cloth[1]); rc(3, by - 21, 4, 2, I[3]); rc(3, by - 21, 4, 1, I[4]); o.fire.push([5, by - 21, 1.4]); return; }
    if (lv === 2) { K.begin(16, 30); const by = 29, x0 = 2, w = 12, wy = by - 19; K.stone(x0, wy, w, 20, HPAL.stone, true); K.lit(x0, wy, w, 19); hRingCren(K, x0, wy, w); rc(x0 + 9, wy + 5, 1, 3, I[3]); o.fire.push([x0 + 9, wy + 5, 1.1]); return; }
    K.begin(22, 34); const by = 33, x0 = 3, w = 16, wy = by - 22; hRingRound(K, x0, wy, w, 23); hRingCren(K, x0, wy, w); hRingSlit(K, x0 + 7, wy + 7, 5); rc(x0 + 13, wy + 5, 1, 3, I[3]); o.fire.push([x0 + 13, wy + 5, 1.1]); o.man = [x0 + 8, wy + 1, wy - 6, wy + 1];
  }
});
// the gatehouse, face on, for the ledger's list and the gate's card (the lower levels keep the first pictures, 2-art.js)
const hGateLowArt = HDRAW.gate;
HDRAW.gate = function (K, lv, o) {
  if (lv < 3) return hGateLowArt.call(this, K, lv, o);
  const { rc, px } = K, S = HPAL.stone, I = HPAL.iron; K.begin(62, 82); const by = 81, cx = 31;
  hHiAshlar(K, 13, by - 38, 36, 39, S); K.lit(13, by - 38, 36, 38); hRingCren(K, 13, by - 38, 36);
  hHiArch(K, cx - 8, by - 25, 16, 25, S); for (let x = cx - 7; x <= cx + 7; x += 3) rc(x, by - 23, 1, 15, I[3]); for (let y = by - 21; y < by - 8; y += 4) rc(cx - 7, y, 15, 1, I[3]); for (let x = cx - 7; x <= cx + 7; x += 3) px(x, by - 8, I[5]);
  hHiBanner(K, cx - 2, by - 36, 8); rc(cx - 10, by, 20, 1, S[4]);
  for (const tx of [1, 45]) { const wy = by - 46, mx = tx + 8; hRingRound(K, tx, wy, 16, 47); hRingCone(K, o, mx, wy, 16, 14); hRingSlit(K, mx - 1, wy + 10, 6); hRingSlit(K, mx - 1, wy + 26, 5); }
  K.lantern(cx - 13, by - 20); K.lantern(cx + 11, by - 20); o.door = cx; return true;
};

// ---------------- the bridges' posts (10-country.js puts them down each side of a road over a river) ----------------
// A road crosses on a bridge of stone: 0 a pier of its parapet, 1 a lantern pillar at each end of it. A track crosses on
// a footbridge of timber: 2 a post of its rail, 3 a lantern hung on a post
HDRAW.bpost = function (K, lv, o) {
  const { rc, px } = K, Wd = HPAL.wood, I = HPAL.iron, S = HPAL.stone;
  if (lv === 0) { K.begin(6, 11); rc(1, 3, 4, 8, S[3]); rc(1, 3, 1, 8, S[4]); rc(4, 3, 1, 8, S[2]); rc(1, 7, 4, 1, S[2]); rc(0, 1, 6, 2, S[4]); rc(0, 1, 6, 1, S[5]); px(5, 2, S[2]); return; }
  if (lv === 1) {
    K.begin(9, 27); rc(2, 9, 5, 18, S[3]); rc(2, 9, 1, 18, S[4]); rc(6, 9, 1, 18, S[2]); for (let y = 13; y < 25; y += 4) rc(2, y, 5, 1, S[2]);
    rc(1, 7, 7, 2, S[4]); rc(1, 7, 7, 1, S[5]); rc(1, 25, 7, 2, S[2]); rc(1, 25, 7, 1, S[4]); K.lantern(3, 2); rc(4, 6, 1, 1, I[3]); return;
  }
  if (lv === 2) { K.begin(4, 10); rc(1, 2, 2, 8, Wd[3]); rc(1, 2, 1, 8, Wd[5]); rc(0, 1, 4, 2, Wd[2]); rc(0, 1, 4, 1, Wd[4]); rc(0, 5, 4, 1, HPAL.cloth[2]); return; }
  // a lantern on a post, hung from an arm over the road
  K.begin(9, 24); rc(1, 4, 2, 20, Wd[3]); rc(1, 4, 1, 20, Wd[5]); rc(0, 22, 4, 2, Wd[2]); rc(1, 4, 7, 1, Wd[4]); px(2, 5, Wd[2]); px(3, 6, Wd[2]);
  rc(6, 5, 1, 2, I[3]); K.lantern(5, 7); px(6, 3, I[4]);
};
