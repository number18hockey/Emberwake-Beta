// ============================================================
//  THE HEARTH: the town's own ground.
//  The town lies in the middle of the country (10-country.js) along the old road: buildings stand on the far side
//  of the street, fields and yards on the near side, the hearth in the middle. x is the world's own x; y is HPLAN's.
//    hPlanZoom          how many screen pixels one pixel of the world is
//    hPlanAt / hPlanPick   which lot is under a point, and choosing it
//    hLotRect           the box of a lot (for frames, fires and doors)
//    hPlanNight         the dark over what is seen, with a hole for every light
// ============================================================
// n: the line the far row stands on. s: the near row's. r0..r1: the road. fire: the hearth. keep: the keep's, behind the fire.
// top..bot, half: the plan's edges
const HPLAN = { n: 168, s: 244, r0: 172, r1: 197, top: -40, bot: 360, half: 800, fire: 160, walk: 187, keep: 126 };
const hRgb = s => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
// one pixel of the world is Z pixels of the screen: about cam.zoom.px pixels of country from top to bottom; the wheel
// out to one on foot (6.9: it stopped at 2), and a step further out in the command view (the wheel: 82-camera.js)
// (9.2: the FIELD OF VIEW stands it nearer or further by its own share on top of the wheel (TOWN.fovK: the share in
// effect, which follows the setting, 63-calm.js hFovK, as the wheel's step does: 82-camera.js hCamZoom): out to
// cam.zoom.least, though never so far that the screen shows more of the world than cam.zoom.far, and kept to a grain so
// that the squares of the ground are a whole number of pixels across. At 90 it is the wheel's own whole step, as it always was)
function hPlanZoom() {
  const Z = BALANCE_CONFIG.cam.zoom, base = hPlanBase(), k = TOWN.fovK || hFovK(), w = clamp(base + TOWN.zoomD, Z.min, base + Z.up); if (k === 1) return TOWN.cmdv ? max(1, w - 1) : w;
  const g = Z.grain, lo = min(Z.min, ceil(max(Z.least, VS.W / Z.far[0], VS.H / Z.far[1]) * g - 1e-6) / g), z = max(lo, round(w * k * g) / g);
  return TOWN.cmdv ? max(min(1, z), z - 1) : z;
}
// how far from the road the forest stands, north and south, at x: pushed back where the fire's light holds the ground
// (room to breathe: once the country is laid out the wood stands further back still, BALANCE_CONFIG.space.edge. While
// it is being laid out, HC.lay, the old lines hold, so that no place of the country moves. The last of the four: how deep
// the belt of trees along that edge is, which a town whose land grows north and south has none of within its gates: 47-land.js)
function hPlanEdge(x, lit) { const d = abs(x) - lit, c = d < -30 ? 1 : d > 30 ? 0 : (30 - d) / 60, b = hEdgeBack(c); return [lerp(150, 104, c) - b, lerp(232, 274, c) + b, c, max(0, 70 * (!HC.lay && hClaim().deep ? clamp(1 - c / .36, 0, 1) : 1) - b)]; }
// how much further back than its old line the wood stands, where the fire's light holds the ground this much (c, 0..1)
function hEdgeBack(c) { if (HC.lay) return 0; const E = BALANCE_CONFIG.space.edge; return lerp(E[0], E[1], c || 0); }
// what lies under a point of the plan: the hearth ('0p'), a road's gate, or whatever stands there (of two, the nearer
// the front). There are no empty plots to choose: ground is built on from BUILD (47-freeform.js)
function hPlanAt(x, y) {
  if (abs(x - hMid()) < 46 && y > 126 && y < 172) return '0p';
  if (HS.fire) for (const sg of [-1, 1]) if (abs(x - hGateX(sg)) < 9 && y > HPLAN.r0 - 22 && y < HPLAN.r1 + 11) return sg < 0 ? 'gw' : 'ge';
  let best = null, by = -1e9; for (const key in HS.lots) { const r = hLotRect(key); if (x >= r[0] && x < r[0] + r[2] && y >= r[1] && y <= r[1] + r[3]) { const b = hLotAt(key)[1]; if (b > by) { by = b; best = key; } } }
  return best;
}
function hPlanPick() { const k = TOWN.hoverKey; if (k !== TOWN.sel) sfx('ui'); TOWN.sel = k; TOWN.razeAsk = null; }
// corner pegs of an empty plot, and the frame around what is under the mouse or chosen
function hPlotMarks(c, mx, by, row) {
  const y0 = by - (row === 'n' ? 40 : 38), y1 = by + 2, x0 = mx - 33, x1 = mx + 32;
  c.fillStyle = 'rgba(233,220,192,.3)'; for (let x = x0 + 4; x < x1 - 1; x += 4) { c.fillRect(x, y0 + 4, 2, 1); c.fillRect(x, y1 - 1, 2, 1); } for (let y = y0 + 7; y < y1 - 2; y += 4) { c.fillRect(x0 + 1, y, 1, 2); c.fillRect(x1, y, 1, 2); }
  for (const x of [x0, x1 - 1]) for (const y of [y0, y1 - 5]) { c.fillStyle = HPAL.wood[0]; c.fillRect(x, y + 5, 3, 1); c.fillStyle = HPAL.wood[3]; c.fillRect(x, y, 3, 5); c.fillStyle = HPAL.wood[5]; c.fillRect(x, y, 3, 1); c.fillRect(x, y + 1, 1, 3); }
}
function hFrame(c, x, y, w, h, col, n) { c.fillStyle = col; for (const [fx, fy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) { c.fillRect(sx > 0 ? fx : fx - n, sy > 0 ? fy : fy - 1, n, 1); c.fillRect(sx > 0 ? fx : fx - 1, sy > 0 ? fy : fy - n, 1, n); } }
function hLotRect(key) {
  if (key === 'gw' || key === 'ge') return [hGateX(key === 'gw' ? -1 : 1) - 9, HPLAN.r0 - 22, 18, HPLAN.r1 - HPLAN.r0 + 34];
  const row = hKeyRow(key), L = HS.lots[key]; if (key === '0p') { const s = hHearthSpr(); return [hMid() - max(22, s.ax + 4), HPLAN.fire - s.h - 4, max(44, s.w + 8), s.h + 8]; }
  const [mx, by] = hLotAt(key), s = L ? hearthSprite(L.k, max(1, L.lv + (L.up ? 1 : 0)), L.seed) : null, h = s ? max(row === 'n' ? 40 : 30, s.h + 4) : row === 'n' ? 42 : 40;
  if (L && L.x !== undefined) { const b = hLotBox(key), w = max(b[2] - b[0], s.w + 4), d = max(by - b[1] + 3, s.h + 4); return [round(mx - w / 2), by + 3 - d, round(w), d]; }   // (as wide as its ground or its picture, whichever is more)
  if (key === HKEEP) { const w = s ? s.w + 4 : 70; return [round(mx - w / 2), by + 3 - h, w, h]; }   // (as wide as it stands: it is not held to a lot's width)
  return [mx - 35, by + 3 - h, 70, h];
}
// how a light falls off from its middle to its edge: most of it held a third of the way out, and gone by the edge with no
// rim to be seen (it ran in two straight steps, and on snow each light was a hard white plate)
const HLIGHT_FALL = [[0, 'rgba(0,0,0,.97)'], [.32, 'rgba(0,0,0,.86)'], [.55, 'rgba(0,0,0,.56)'], [.75, 'rgba(0,0,0,.25)'], [.9, 'rgba(0,0,0,.06)'], [1, 'rgba(0,0,0,0)']];
// darkness over the plan, with a hole for every light. Each light is [x, y, how far it reaches, how much of what it lights is
// turned to the colour of fire (33-firelight.js; none of it, if not said)]
function hPlanNight(left, top, vw, vh, lights, nk) {
  // (9.2, s: a view further out than one pixel of the screen to one of the world, a wide FIELD OF VIEW, has its dark made
  // as big as the screen and no bigger: at a pixel to each of the world it was four times the screen, filled every frame)
  const s = min(1, TOWN.z || 1), w = ceil(vw * s) + 1, h = ceil(vh * s) + 1; if (!TOWN.ncv || TOWN.ncv.width !== w || TOWN.ncv.height !== h) [TOWN.ncv, TOWN.nx] = mk(w, h, LIVE);   // (9.1: drawn afresh each frame: in graphics memory, 01-core/1-core.js mk)
  const g = TOWN.nx; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); g.fillStyle = hDarkCol(nk); g.fillRect(0, 0, w, h);   // (the night's blue, with the red of a low sun in it at dusk and at dawn: 65-weather.js)
  g.globalCompositeOperation = 'destination-out';
  // (7.7: a great town by night, an army with torches: no more than perf.lights of them are cut out, the nearest the middle first)
  const most = BALANCE_CONFIG.perf.lights; if (lights.length > most) { const mx = left + vw / 2, my = top + vh / 2; lights.sort((p, q) => (abs(p[0] - mx) + abs(p[1] - my) - p[2]) - (abs(q[0] - mx) + abs(q[1] - my) - q[2])); lights.length = most; }
  for (const [x, y, r0] of lights) { const X = (x - left) * s, Y = (y - top) * s, r = r0 * s; if (X < -r || Y < -r || X > w + r || Y > h + r) continue; const gr = g.createRadialGradient(X, Y, r * .12, X, Y, r); for (const [d, a] of HLIGHT_FALL) gr.addColorStop(d, a); g.fillStyle = gr; g.fillRect(X - r, Y - r, r * 2, r * 2); }
  g.globalCompositeOperation = 'source-over'; if (s < 1) ctx.drawImage(TOWN.ncv, left, top, w / s, h / s); else ctx.drawImage(TOWN.ncv, left, top);
}
