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
// one pixel of the world is Z pixels of the screen: about 350 pixels of country from top to bottom; a step further out in the command view
function hPlanZoom() { const base = max(2, round(VS.H / 350)), z = clamp(base + TOWN.zoomD, 2, base + 2); return TOWN.cmdv ? max(1, z - 1) : z; }
function hPlanWheel(d) { TOWN.zoomD = clamp(TOWN.zoomD - sign(d), -1, 2); }
// how far from the road the forest stands, north and south, at x: pushed back where the fire's light holds the ground
function hPlanEdge(x, lit) { const d = abs(x) - lit, c = d < -30 ? 1 : d > 30 ? 0 : (30 - d) / 60; return [lerp(150, 104, c), lerp(232, 274, c), c]; }
// which lot (or the hearth: '0p') lies under a point of the plan
function hPlanAt(x, y) {
  if (abs(x - hMid()) < 46 && y > 126 && y < 172) return '0p';
  if (HS.lots[HKEEP] || HS.fire >= HB.keep.fire) { const r = hLotRect(HKEEP); if (x >= r[0] && x < r[0] + r[2] && y >= r[1] && y <= HPLAN.keep + 3) return HKEEP; }
  if (HS.fire) for (const sg of [-1, 1]) if (abs(x - hGateX(sg)) < 9 && y > HPLAN.r0 - 22 && y < HPLAN.r1 + 11) return sg < 0 ? 'gw' : 'ge';
  for (const i of HLOTS) { const mx = hLotPx(i); if (abs(x - mx) > 35) continue; if (y > 96 && y <= 171) return i + 'n'; if (y >= 200 && y <= 254) return i + 's'; }
  return null;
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
  if (key === HKEEP) { const w = s ? s.w + 4 : 70; return [round(mx - w / 2), by + 3 - h, w, h]; }   // (as wide as it stands: it is not held to a lot's width)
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
