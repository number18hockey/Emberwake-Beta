// ============================================================
//  THE HEARTH, FROM ABOVE: the town plan.
//  The same town, seen from over the near rooftops: the road runs left to right through the middle, buildings
//  stand along its far side, fields and yards lie on the near side, and the forest closes in wherever the fire's
//  light does not reach. x is the street's own x (world pixels); y is the plan's (HPLAN).
//    hearthRenderOver   draws it (in place of the world), then the interface over it
//    hPlanGround        the ground and its trees, painted once for each reach of the light
//    hPlanAt / hPlanPick / hPlanClick   what is under the mouse, choosing it, and dragging the view
// ============================================================
// n: the line the far row stands on. s: the near row's. r0..r1: the road. fire: the hearth. top..bot, half: the plan's edges
const HPLAN = { n: 168, s: 244, r0: 172, r1: 197, top: -40, bot: 360, half: 800, fire: 160, walk: 187 };
const hRgb = s => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
// (a screen taller than it is wide, a phone held upright, would show two doors of the street if the plan had to fill it:
// there the plan lies as a band across the middle, and the dark above and below it is where the cards are)
function hPlanZoom() {
  const tall = VS.H > VS.W * 1.15, zw = VS.W / (HPLAN.half * 2), zh = VS.H / (HPLAN.bot - HPLAN.top), zmin = max(1, ceil(tall ? zw : max(zw, zh)));
  return clamp(max(zmin, tall ? round(VS.W / 340) : floor(VS.H / 300)) + TOWN.zoomD, zmin, zmin + 3);
}
function hPlanWheel(d) { const z0 = hPlanZoom(); TOWN.zoomD = clamp(TOWN.zoomD - d, 0, 3); if (hPlanZoom() === z0) TOWN.zoomD = clamp(TOWN.zoomD + d, 0, 3); }
// how far from the road the forest stands, north and south, at x: pushed back where the fire's light holds the ground
function hPlanEdge(x, lit) { const d = abs(x) - lit, c = d < -30 ? 1 : d > 30 ? 0 : (30 - d) / 60; return [lerp(150, 104, c), lerp(232, 274, c), c]; }
function hPlanGround() {
  const key = SEED + ':' + hReach(); if (TOWN.gkey === key && TOWN.gcv) return TOWN.gcv; TOWN.gkey = key;
  const W = HPLAN.half * 2, H = HPLAN.bot - HPLAN.top; if (!TOWN.gcv) [TOWN.gcv, TOWN.gx] = mk(W, H);
  const g = TOWN.gx, img = g.createImageData(W, H), a = img.data, mid = HPLAN.half, lit = hTownHalf(), R = mulberry32((SEED ^ 0x504c414e) | 0);
  const GR = ['#28502b', '#316030', '#3a6e35', '#467f3b', '#559044', '#67a04e'].map(hRgb), DR = HPAL.dirt.map(hRgb), ST = HPAL.stone.map(hRgb), FL = ['#ffd35a', '#f4efe6', '#e88bd0'].map(hRgb);
  // slow noise, one value for each 4 by 4 block, so the grass lies in soft patches
  const NW = (W >> 2) + 2, NH = (H >> 2) + 2, N = new Float32Array(NW * NH); for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) N[j * NW + i] = fbm(i * .11, j * .11 + 31.7, 2);
  for (let y = 0; y < H; y++) {
    const py = y + HPLAN.top;
    for (let x = 0; x < W; x++) {
      const dx = x - mid, n = N[(y >> 2) * NW + (x >> 2)], sp = hh(x, y, 17), o = (y * W + x) * 4; let c;
      const rd = abs(py - 184.5) - (12.5 + (hh(x >> 2, 9, SEED) - .5) * 3), pl = (dx / 82) * (dx / 82) + ((py - 174) / 46) * ((py - 174) / 46);
      const hr = (dx / 21) * (dx / 21) + ((py - 155) / 9) * ((py - 155) / 9);   // the bare earth the hearth sits on
      if (hr < 1) c = DR[hr > .7 ? 2 : sp < .25 ? 2 : 1];
      else if (pl < .36 + (sp - .5) * .08) {   // the old square: worn setts, many of them gone
        const rowI = floor(py / 5), off = (rowI & 1) * 3 + ((rowI * 5) % 3), gx = ((x + off) % 7 + 7) % 7, gy = ((py % 5) + 5) % 5, cell = hh(floor((x + off) / 7), rowI, SEED);
        c = cell < .34 ? DR[sp < .3 ? 3 : 4] : gx === 0 || gy === 0 ? DR[3] : ST[cell > .78 ? 4 : cell > .5 ? 3 : 2]; if (cell >= .34 && gx !== 0 && gy === 1) c = ST[cell > .78 ? 5 : 4];
      } else if (rd < 0 || pl < 1) {   // the road and the packed earth around the square
        const m = n + (sp - .5) * .5; c = DR[m > .58 ? 4 : 3]; if (pl < 1 && rd >= 0) c = DR[m > .5 ? 5 : 4];
        if (rd < 0 && (abs(py - 180) < 1 || abs(py - 190) < 1) && hh(x >> 1, 3, SEED) > .28) c = DR[2];
        if (sp > .992) c = ST[4]; else if (sp < .03) c = DR[2];
      } else if (rd < 2.5 && sp < .55) c = DR[sp < .2 ? 2 : 3];   // the road's ragged edge
      else {
        const e = hPlanEdge(dx, lit), wood = py < e[0] - 6 || py > e[1] + 6, t = n + (sp - .5) * .24 - (wood ? .16 : 0);
        c = GR[t < .3 ? 1 : t < .44 ? 2 : t < .58 ? 3 : t < .74 ? 4 : 5]; if (sp < .014) c = GR[0]; else if (sp > .993 && !wood && e[2] > .5) c = FL[(x + y) % 3];
        if (!wood && e[2] > .5 && ((py > 118 && py < 170) || (py > 200 && py < 252)) && sp > .9) c = GR[5];
      }
      a[o] = c[0]; a[o + 1] = c[1]; a[o + 2] = c[2]; a[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  // what grows: the forest on both sides, bushes at its edge, and stumps where the town has cut it back
  const things = [], put = (lv, x, py) => things.push([py, lv, x, (R() * 5) | 0]);
  for (let k = 0; k < 1500; k++) {
    const x = R() * W, north = R() < .52, u = R(), e = hPlanEdge(x - mid, lit), r = R();
    const py = north ? e[0] - u * (e[0] - HPLAN.top + 8) : e[1] + u * (HPLAN.bot - e[1] + 26);
    put(u < .08 && r < .5 ? 2 : r < (north ? .5 : .68) ? 0 : r < .93 ? 1 : 2, x, py);
  }
  for (let k = 0; k < 90; k++) { const x = R() * W, e = hPlanEdge(x - mid, lit), north = R() < .5, r = R(); if (e[2] < .5) { R(); continue; } const py = north ? lerp(106, 124, R()) : lerp(258, 274, R()); if (abs(x - mid) < 90) continue; put(r < .55 ? 3 : r < .8 ? 2 : 4, x, py); }
  for (let k = 0; k < 40; k++) { const x = R() * W, north = R() < .5, e = hPlanEdge(x - mid, lit); put(4, x, north ? e[0] - 4 - R() * 30 : e[1] + 6 + R() * 30); }
  things.sort((p, q) => p[0] - q[0]);
  for (const [py, lv, x, sd] of things) { const s = hearthSprite('tree', lv, sd); g.drawImage(s.cv, round(x - s.ax), round(py - HPLAN.top - s.h)); }
  // past the light the land is only half seen: the fire's pool of light is an oval, and its edge is stippled, not smooth
  { const im = g.getImageData(0, 0, W, H), d = im.data, ry = min(165, lit * .8 + 60), B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let y = 0; y < H; y++) { const vy = (y + HPLAN.top - 176) / ry, vy2 = vy * vy; for (let x = 0; x < W; x++) {
      const vx = (x - mid) / lit, q = sqrt(vx * vx + vy2), t = clamp((q - .86) / .34, 0, 1) * 4; if (t <= 0) continue;
      const lvl = min(4, floor(t) + ((t % 1) * 16 > B4[(y & 3) * 4 + (x & 3)] ? 1 : 0)); if (!lvl) continue; const f = 1 - .13 * lvl, o = (y * W + x) * 4;
      d[o] = d[o] * f * (1 - .03 * lvl); d[o + 1] = d[o + 1] * f; d[o + 2] = min(255, d[o + 2] * f + 3 * lvl); } }
    g.putImageData(im, 0, 0); }
  return TOWN.gcv;
}
// which lot (or the hearth: '0p') lies under a point of the plan
function hPlanAt(x, y) {
  if (abs(x - hMid()) < 46 && y > 126 && y < 172) return '0p';
  if (HS.fire) for (const sg of [-1, 1]) if (abs(x - hGateX(sg)) < 9 && y > HPLAN.r0 - 22 && y < HPLAN.r1 + 11) return sg < 0 ? 'gw' : 'ge';
  for (const i of HLOTS) { const mx = hLotPx(i); if (abs(x - mx) > 35) continue; if (y > 96 && y <= 171) return i + 'n'; if (y >= 200 && y <= 254) return i + 's'; }
  return null;
}
function hPlanPick() { if (hPlacePick(TOWN.mx)) return; const k = TOWN.hoverKey; if (k) HARMY.psel = -1; if (k !== TOWN.sel) sfx('ui'); TOWN.sel = k; TOWN.razeAsk = null; }
// a press on the plan itself (the interface has had its turn first): the left button drags the view, or chooses on release
function hPlanClick(btn) { if (btn === 0) TOWN.drag = { x: mouse.x, y: mouse.y, cx: TOWN.camX, cy: TOWN.camY, moved: 0 }; else { TOWN.sel = null; TOWN.razeAsk = null; } }
// corner pegs of an empty plot, and the frame around what is under the mouse or chosen
function hPlotMarks(c, mx, by, row) { const y0 = by - (row === 'n' ? 40 : 38), y1 = by + 2; c.fillStyle = HPAL.wood[4]; for (const x of [mx - 33, mx + 31]) for (const y of [y0, y1 - 3]) { c.fillRect(x, y, 2, 3); } c.fillStyle = HPAL.wood[1]; for (const x of [mx - 33, mx + 31]) for (const y of [y0, y1 - 3]) c.fillRect(x, y + 3, 2, 1); }
function hFrame(c, x, y, w, h, col, n) { c.fillStyle = col; for (const [fx, fy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) { c.fillRect(sx > 0 ? fx : fx - n, sy > 0 ? fy : fy - 1, n, 1); c.fillRect(sx > 0 ? fx : fx - 1, sy > 0 ? fy : fy - n, 1, n); } }
function hLotRect(key) {
  if (key === 'gw' || key === 'ge') return [hGateX(key === 'gw' ? -1 : 1) - 9, HPLAN.r0 - 22, 18, HPLAN.r1 - HPLAN.r0 + 34];
  const i = hKeyI(key), row = hKeyRow(key), L = HS.lots[key]; if (key === '0p') { const s = hHearthSpr(); return [hMid() - max(22, s.ax + 4), HPLAN.fire - s.h - 4, max(44, s.w + 8), s.h + 8]; }
  const mx = hLotPx(i), by = row === 'n' ? HPLAN.n : HPLAN.s, s = L ? hearthSprite(L.k, max(1, L.lv + (L.up ? 1 : 0)), L.seed) : null, h = s ? max(row === 'n' ? 40 : 30, s.h + 4) : row === 'n' ? 42 : 40;
  return [mx - 35, by + 3 - h, 70, h];
}
// darkness over the plan, with a hole for every light
function hPlanNight(left, top, vw, vh, lights, nk) {
  const w = ceil(vw) + 1, h = ceil(vh) + 1; if (!TOWN.ncv || TOWN.ncv.width !== w || TOWN.ncv.height !== h) [TOWN.ncv, TOWN.nx] = mk(w, h);
  const g = TOWN.nx; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(9,11,32,' + nk.toFixed(3) + ')'; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'destination-out';
  for (const [x, y, r] of lights) { const X = x - left, Y = y - top; if (X < -r || Y < -r || X > w + r || Y > h + r) continue; const gr = g.createRadialGradient(X, Y, r * .12, X, Y, r); gr.addColorStop(0, 'rgba(0,0,0,.96)'); gr.addColorStop(.6, 'rgba(0,0,0,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(X - r, Y - r, r * 2, r * 2); }
  g.globalCompositeOperation = 'source-over'; ctx.drawImage(TOWN.ncv, left, top);
}
function hearthRenderOver(al) {
  const S = HS, p = G.p, Z = hPlanZoom(), W = VS.W, H = VS.H, vw = W / Z, vh = H / Z, mid = hMid(), free = !UI.open && !G.dialog;
  // the view: keys push it, the mouse drags it
  if (free) { const kx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), ky = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0); TOWN.camX += kx * 10 / Z; TOWN.camY += ky * 10 / Z; }
  const D = TOWN.drag; let pick = false; if (D) { if (mouse.held && free) { const dx = (mouse.x - D.x) / Z, dy = (mouse.y - D.y) / Z; if (abs(dx) + abs(dy) > 4) D.moved = 1; if (D.moved) { TOWN.camX = D.cx - dx; TOWN.camY = D.cy - dy; } } else { pick = !D.moved && free; TOWN.drag = null; } }
  TOWN.camX = clamp(TOWN.camX, mid - HPLAN.half + vw / 2, mid + HPLAN.half - vw / 2); TOWN.camY = vh >= HPLAN.bot - HPLAN.top ? (HPLAN.top + HPLAN.bot) / 2 : clamp(TOWN.camY, HPLAN.top + vh / 2, HPLAN.bot - vh / 2);
  const left = round((TOWN.camX - vw / 2) * Z) / Z, top = round((TOWN.camY - vh / 2) * Z) / Z, reach = hReach(), nk = clamp(1.2 - G.dn * 1.35, 0, .66);
  TOWN.vl = left; TOWN.vt = top; TOWN.z = Z; TOWN.mx = left + mouse.x / Z; TOWN.my = top + mouse.y / Z;
  // (a press that was let go without dragging chooses what is under it: worked out now, so a tap with no mouse before it counts)
  TOWN.hoverKey = free && (pick || !TOWN.overUi) && !(D && D.moved) ? hPlanAt(TOWN.mx, TOWN.my) : null; TOWN.hoverFolk = null; if (pick) hPlanPick();
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.imageSmoothingEnabled = false; ctx.fillStyle = '#0e0b14'; ctx.fillRect(0, 0, W, H);
  ctx.setTransform(Z, 0, 0, Z, -left * Z, -top * Z);
  ctx.drawImage(hPlanGround(), mid - HPLAN.half, HPLAN.top);
  // everything that stands, back to front
  const list = [], lights = [], x0 = left - 70, x1 = left + vw + 70, shine = [];
  for (const i of HLOTS) for (const row of ['n', 's']) {
    const key = i + row, L = S.lots[key], mx = hLotPx(i), by = row === 'n' ? HPLAN.n : HPLAN.s, lot = abs(i) <= reach; if (mx < x0 || mx > x1) continue;
    if (lot && !L) hPlotMarks(ctx, mx, by, row);
    if (L) {
      list.push([by, () => { const s = hLotDraw(ctx, L, mx, by); if (s && L.lv > 0) hLive(ctx, s, mx - s.ax, by - s.h); }]);
      if (L.lv > 0) { const s = hearthSprite(L.k, L.lv, L.seed); shine.push([s, mx - s.ax, by - s.h, L.fire]); if (L.fire) lights.push([mx, by - 18, 54]); if (S.fire && !S.low) { if (s.win.length) lights.push([mx - s.ax + s.door, by - 10, 30]); for (const q of s.glow) lights.push([mx - s.ax + q[0], by - s.h + q[1], q[2] * 1.2]); } }
    } else if (row === 'n' && S.ruins[key]) list.push([by, () => { const s = hearthSprite('ruin', 0, S.ruins[key] % 7); if (!lot) ctx.globalAlpha = .62; ctx.drawImage(s.cv, mx - s.ax, by - s.h); ctx.globalAlpha = 1; }]);
  }
  { const s = hHearthSpr(); list.push([HPLAN.fire, () => { ctx.drawImage(s.cv, mid - s.ax, HPLAN.fire - s.h); if (S.fire && !S.low) hSmoke(ctx, mid, HPLAN.fire - s.h - 3, 3); }]); if (S.fire) lights.push([mid, HPLAN.fire - 6, S.low ? 50 : 84 + 24 * S.fire]); }
  if (S.fire) {
    list.push([HPLAN.fire + 5, () => { const s = hearthSprite('pile', hPileLv(), 0); ctx.drawImage(s.cv, mid - 30 - s.ax, HPLAN.fire + 5 - s.h); }]);
    for (const sg of [-1, 1]) { const lx = round(mid + sg * hTownHalf()), s = hearthSprite('lamp', S.low ? 0 : 1, 0); list.push([HPLAN.n + 2, () => ctx.drawImage(s.cv, lx - s.ax, HPLAN.n + 2 - s.h)]); if (!S.low) { lights.push([lx, HPLAN.n - 30, 40]); shine.push([s, lx - s.ax, HPLAN.n + 2 - s.h]); } }
    for (const sg of [-1, 1]) if (hGateOf(sg).lv) list.push([HPLAN.r0 - 9, () => hGateDraw(ctx, sg, 0, true)]);
  }
  for (const k of ['a', 'b']) { const s = hSite(k); if (!s) continue; const X = s.tx * T + 4; if (X < x0 || X > x1) continue; const sp = hearthSprite('site', HSITE[s.kind].lv, s.tx % 4), dim = hSiteLeft(s) <= 0; list.push([HPLAN.n, () => { ctx.globalAlpha = dim ? .35 : .8; ctx.drawImage(sp.cv, X - sp.ax, HPLAN.n - sp.h); ctx.globalAlpha = 1; }]); }
  for (const f of S.folk) {
    if (f.out || f.in || f.x < x0 || f.x > x1) continue; const fx = lerp(f.px, f.x, al), fy = lerp(f.py, f.y, al); list.push([f.y, () => hFolkDraw(f, fx, fy, true)]);
    if (abs(TOWN.mx - fx) < 6 && TOWN.my > fy - 22 && TOWN.my < fy + 2 && !TOWN.overUi) TOWN.hoverFolk = f;
  }
  if (p && !p.dead) {
    const pxx = lerp(p.px === undefined ? p.x : p.px, p.x, al) + 3; lights.push([pxx, HPLAN.walk - 8, 24]);
    list.push([HPLAN.walk, () => {
      drawEnt(48, 24, 40, c => { const P = basePose(); P.bob = sin(G.time * .05) * .5; c.save(); c.scale(p.face || 1, 1); drawRig(c, P, SK[p.skin] || SK[0], null, null, null); c.restore(); }, pxx, HPLAN.walk, { unlit: 1 });
      const b = round(sin(performance.now() / 260) * 1.5); ctx.fillStyle = '#120d1f'; ctx.fillRect(pxx - 3, HPLAN.walk - 31 + b, 7, 3); ctx.fillRect(pxx - 2, HPLAN.walk - 28 + b, 5, 1); ctx.fillRect(pxx - 1, HPLAN.walk - 27 + b, 3, 1);
      ctx.fillStyle = '#ff8a3d'; ctx.fillRect(pxx - 2, HPLAN.walk - 30 + b, 5, 1); ctx.fillRect(pxx - 1, HPLAN.walk - 29 + b, 3, 1); ctx.fillRect(pxx, HPLAN.walk - 28 + b, 1, 1);
    }]);
  }
  hArmyPlan(list, lights, x0, x1, al);
  list.sort((a, b) => a[0] - b[0]); for (const q of list) q[1]();
  // night, the town's lights, and everything that burns
  if (nk > .02) hPlanNight(left, top, vw, vh, lights, nk);
  if (S.fire) { const s = hHearthSpr(), k = hFlameK(); for (const q of s.fire) hFlame(ctx, mid - s.ax + q[0], HPLAN.fire - s.h + q[1], q[2], k); }
  { const wk = S.fire && !S.low ? clamp(nk * 1.5, 0, 1) : 0; for (const q of shine) { hGlowOf(ctx, q[0], q[1], q[2], wk); if (q[3]) { ctx.globalAlpha = 1; hBurnDraw(ctx, q[0], q[1], q[2]); } } ctx.globalAlpha = 1; }
  // the frame around what is under the mouse, and what is chosen
  if (TOWN.hoverKey && TOWN.hoverKey !== TOWN.sel) { const r = hLotRect(TOWN.hoverKey); hFrame(ctx, r[0], r[1], r[2], r[3], 'rgba(255,241,168,.75)', 5); }
  if (TOWN.sel) { const r = hLotRect(TOWN.sel), b = (performance.now() / 300 | 0) & 1; hFrame(ctx, r[0] - b, r[1] - b, r[2] + b * 2, r[3] + b * 2, '#ffd35a', 7); }
  // (the plan as a band: the trees at its edges go off into the dark)
  if (vh > HPLAN.bot - HPLAN.top) for (const [y0, y1] of [[HPLAN.top, HPLAN.top + 56], [HPLAN.bot, HPLAN.bot - 56]]) { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#0e0b14'); g.addColorStop(1, 'rgba(14,11,20,0)'); ctx.fillStyle = g; ctx.fillRect(left, min(y0, y1), vw, 56); }
  // the interface
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (G.flash > .01) { ctx.fillStyle = `rgba(${G.flashCol},${min(.4, G.flash * .65)})`; ctx.fillRect(0, 0, W, H); }
  menuUi(); ctx.setTransform(VS.ui, 0, 0, VS.ui, 0, 0); mouse.ux = mouse.x / VS.ui; mouse.uy = mouse.y / VS.ui;
  drawUI(ctx);
}
