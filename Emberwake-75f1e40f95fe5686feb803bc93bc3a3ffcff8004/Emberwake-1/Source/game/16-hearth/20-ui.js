// ============================================================
//  THE HEARTH: the look of everything written over the world.
//  One family for every box, button and bar of the town. The world is the picture and what stands over it in play a
//  quiet frame: plain plates of dark iron glass ('hud'), the bar across the top and the dock along the bottom of dark
//  oak. The books and the great moments keep the ornament: iron plates in a bronze rim set with brass rivets, their
//  names cast on plaques; what is proclaimed on parchment, and sealed in wax. One accent at a time: gold is yours to
//  press or your goal, ember the fire and the one thing to do on a card, red danger only; a plain number is white, what
//  matters less grey. All sizes are in ui px (640x360 on a 1280x720 screen); every stroke lands on a whole pixel.
//    hPlate    a box. 'hud' whatever stands over the world in play (dark iron glass, square, a hairline of bronze along
//              its top, no rim and no rivets), 'panel' a window of its own (double rim, iron corners), 'card' a smaller
//              box of a book (one rim, rivets), 'inset' a well let into another (a picture, a page of words), 'row' a
//              row of a page (no box: a hairline under it), 'tip' a 'hud' plate nothing shows through, 'glass' a line
//              said over a thing in the world, 'wood' oak boards, 'parch' a sheet of parchment (write on it in
//              HUI.inkP). acc: a coloured edge along the top
//    hRow      a row of a page, lit under the pointer or chosen               hTray    a dark channel let into the oak
//    hPlaque   a name cast in brass, centred on a frame's top edge          hHead    a heading and its rule
//    hSeal     a seal of wax, a picture pressed into it                      hScroll  a scroll held open, unrolling
//    hBtn      a button. main: the one thing to do here (ember); on: chosen; off: not now (o.why says why, on hover);
//              flat: a tab, or a button of the bar and the dock (no rim: lit under the pointer, an ember line under the one chosen)
//    hChip     a picture and a number in a slot                              hBar     a bar that fills (ticks, a shine)
//    hPips     filled and empty marks (levels, workers)                      hTipDraw what is under the pointer
//    hToast    word of something done, slid down under the task at hand      HUI_IC   the interface's small pictures
//    hTipPlace where a tip stands: clear of what is being read (6.4)       hNumTidy no raw number on the screen (6.6)
// ============================================================
const HUI = {
  ink: '#0d0a14', gold: '#ffd35a', ember: '#ff8a3d', paper: '#e9dcc0', text: '#efe8f6', dim: '#aaa5be', mute: '#6f6888', bad: '#ff8f80', good: '#8fe07c', sky: '#8fd0ff', want: '#ffb04a',   // (want: what waits for somebody to see to it)
  br: ['#22170f', '#3d2a1a', '#5e4126', '#835d36', '#ad8550', '#dcb57a'],   // bronze, dark to light
  ir: ['#100d16', '#19151f', '#221d2b', '#2c2637', '#3a3247', '#51475f'],   // iron, dark to light
  wd: ['#130c08', '#1d140d', '#281b12', '#332318', '#402d1f', '#53392a', '#6a4a35'],   // oak, stained dark: dark to light
  pa: ['#4b3522', '#76593a', '#a08158', '#c2a676', '#d8c193', '#e6d4ab', '#f1e4c4'],   // parchment: the scorched edge to the clean middle
  inkP: '#3a2414', inkR: '#a3301c', wax: '#9b2226',   // ink on parchment, its red for a first letter; the wax of a seal
  cache: new Map(), toasts: []
};
const HUI_IC = {};
const HUD_M = 6;       // (what stands over the world keeps this far in from the screen's edge)
const HUD_GAP = 4;     // (and this far from the next thing in its column)
const HUD_COLW = 164;  // (the stack at the bottom left, every piece of it this wide: a hint, COMMAND, the squads, the spells, yourself)
const HUD_GLASS = .84; // (how solid the dark iron glass of a 'hud' plate is)
const hUiCache = (k, make) => { let v = HUI.cache.get(k); if (!v) { if (HUI.cache.size > 180) HUI.cache.clear(); v = make(); HUI.cache.set(k, v); } return v; };

// ---------------- frames ----------------
function hPlate(c, x, y, w, h, style = 'card', acc) {
  x = round(x); y = round(y); w = round(w); h = round(h); if (w < 4 || h < 4) return;
  if (style === 'row') { hRow(c, x, y, w, h); return; }
  c.drawImage(hUiCache('f|' + style + '|' + w + 'x' + h + '|' + (acc || ''), () => hPlateImg(style, w, h, acc)), x - 1, y - 1);
}
function hPlateImg(style, w, h, acc) {
  if (style === 'wood') return hWoodImg(w, h, acc); if (style === 'parch') return hParchImg(w, h, acc); if (style === 'hud' || style === 'tip') return hHudImg(w, h, acc, style === 'tip');
  const [cv, x] = mk(w + 2, h + 2), B = HUI.br, I = HUI.ir, r = (a, b, ww, hh2, col) => { if (ww > 0 && hh2 > 0) { x.fillStyle = col; x.fillRect(a, b, ww, hh2); } };
  const glass = style === 'glass', inset = style === 'inset', panel = style === 'panel';
  r(0, 0, w + 2, h + 2, glass ? 'rgba(13,10,20,.55)' : HUI.ink);
  const g = x.createLinearGradient(0, 1, 0, h + 1);
  if (glass) { g.addColorStop(0, 'rgba(24,18,32,.8)'); g.addColorStop(1, 'rgba(14,10,20,.7)'); }
  else if (inset) { g.addColorStop(0, '#0f0c14'); g.addColorStop(1, '#16121d'); }
  else { g.addColorStop(0, panel ? '#2a2333' : '#272030'); g.addColorStop(.5, '#1e1927'); g.addColorStop(1, '#16121c'); }
  x.fillStyle = g; x.fillRect(1, 1, w, h);
  if (inset) { r(1, 1, w, 1, 'rgba(0,0,0,.55)'); r(1, 1, 1, h, 'rgba(0,0,0,.35)'); r(1, h, w, 1, 'rgba(255,236,200,.07)'); r(w, 1, 1, h, 'rgba(255,236,200,.05)'); return cv; }
  if (glass) { r(1, 1, w, 1, 'rgba(255,236,200,.06)'); return cv; }
  // the plate is flecked: old iron, worked by hand
  for (let k = 0, n = (w * h / 46) | 0; k < n; k++) { const px = 3 + ((hh(k, w, 3) * (w - 4)) | 0), py = 3 + ((hh(k, h, 7) * (h - 4)) | 0); r(px, py, 1, 1, hh(k, 5, 9) < .5 ? 'rgba(255,236,200,.035)' : 'rgba(0,0,0,.22)'); }
  // the bronze rim: lit along the top and the left, in shade along the bottom and the right
  r(1, 1, w, 1, B[4]); r(1, 1, 1, h, B[3]); r(1, h, w, 1, B[1]); r(w, 1, 1, h, B[2]);
  if (panel) { r(2, 2, w - 2, 1, B[2]); r(2, 2, 1, h - 2, B[2]); r(2, h - 1, w - 2, 1, B[1]); r(w - 1, 2, 1, h - 2, B[1]); r(3, 3, w - 4, 1, HUI.ink); r(3, 3, 1, h - 4, HUI.ink); r(3, h - 2, w - 4, 1, 'rgba(255,236,200,.05)'); }
  const t = panel ? 3 : 2;
  r(t + 1, t + 1, w - t * 2, 1, 'rgba(255,236,200,.07)');
  if (acc) { r(t + 1, t + 1, w - t * 2, 1, acc); for (let i = 0; i < 7; i++) r(t + 1, t + 2 + i, w - t * 2, 1, rgbaHex(acc, .15 * (1 - i / 7))); }
  // iron at the corners, a brass rivet in each
  for (const [cx, cy, sx, sy] of [[1, 1, 1, 1], [w, 1, -1, 1], [1, h, 1, -1], [w, h, -1, -1]]) {
    if (panel) { for (let i = 0; i < 7; i++) { r(cx + sx * i, cy, 1, 1, I[5]); r(cx, cy + sy * i, 1, 1, I[5]); r(cx + sx * i, cy + sy, 1, 1, I[3]); r(cx + sx, cy + sy * i, 1, 1, I[3]); } }
    const rx = cx + sx * (panel ? 2 : 1) - (sx < 0 ? 1 : 0), ry = cy + sy * (panel ? 2 : 1) - (sy < 0 ? 1 : 0);
    r(rx, ry, 2, 2, B[5]); r(rx + 1, ry + 1, 1, 1, B[2]); r(rx, ry, 1, 1, '#fff1c8');
  }
  return cv;
}
// what stands over the world in play: dark iron glass, square, an ink outline, and one hairline of bronze along its top
// (acc: of that colour instead: red for danger, ember for the fire's own words). No rim, no rivets, no bevel. (solid:
// a tip's, which may stand over the words of a page: nothing shows through it)
function hHudImg(w, h, acc, solid) {
  const [cv, x] = mk(w + 2, h + 2);
  x.fillStyle = 'rgba(13,10,20,.92)'; x.fillRect(0, 0, w + 2, h + 2); x.clearRect(1, 1, w, h);
  x.fillStyle = solid ? '#17131e' : 'rgba(13,10,20,' + HUD_GLASS + ')'; x.fillRect(1, 1, w, h);
  x.clearRect(1, 1, w, 1); x.fillStyle = acc || HUI.br[3]; x.fillRect(1, 1, w, 1);
  return cv;
}
// a row of a page: no box, a hairline under it. st: 1 under the pointer (a pale wash, a pale edge down its left),
// 2 chosen, or your goal (washed gold, a gold edge), 3 both
function hRow(c, x, y, w, h, st = 0) {
  x = round(x); y = round(y); w = round(w); h = round(h);
  if (st) { c.fillStyle = st === 3 ? 'rgba(255,211,90,.2)' : st === 2 ? 'rgba(255,211,90,.12)' : 'rgba(255,236,200,.1)'; c.fillRect(x, y, w, h); c.fillStyle = st === 1 ? HUI.paper : HUI.gold; c.fillRect(x, y, 2, h); }
  c.fillStyle = 'rgba(233,220,192,.1)'; c.fillRect(x, y + h, w, 1);
}
// a dark channel let into the oak of the bar or the dock, for what is written there to stand on
function hTray(c, x, y, w, h) {
  c.fillStyle = HUI.ink; c.fillRect(x - 1, y - 1, w + 2, h + 2); c.fillStyle = '#17121b'; c.fillRect(x, y, w, h);
  c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(x, y, w, 1); c.fillStyle = 'rgba(255,236,200,.06)'; c.fillRect(x, y + h - 1, w, 1);
}
// ---------------- oak, parchment and wax ----------------
// boards of oak laid along the strip (X, Y, w, h) of g: each its own shade, the grain in long streaks, a knot here and
// there, and where one board ends along its length and the next begins, a joint (no nails: the oak is a quiet ground)
function hWoodPaint(g, X, Y, w, h, seed = 0) {
  const D = HUI.wd, n = max(1, round(h / 8)), r = (a, b, ww, hh2, col) => { if (ww > 0 && hh2 > 0) { g.fillStyle = col; g.fillRect(a, b, ww, hh2); } };
  for (let i = 0; i < n; i++) {
    const y0 = Y + round(i * h / n), bh = Y + round((i + 1) * h / n) - y0, q = i + seed * 7, s = hh(q, 3, 5) < .5 ? 2 : 3;
    r(X, y0, w, bh, D[s]);
    for (let k = 0, m = (w * bh / 22) | 0; k < m; k++) { const gx = X + ((hh(k, q, 13) * w) | 0); r(gx, y0 + 1 + ((hh(k, q, 11) * (bh - 1)) | 0), min(3 + ((hh(k, q, 17) * 28) | 0), X + w - gx), 1, hh(k, q, 19) < .72 ? D[s - 1] : D[s + 1]); }
    if (bh > 5) for (let k = 0; k < w / 150; k++) if (hh(k, q, 23) < .6) { const kx = X + 8 + ((hh(k, q, 29) * (w - 16)) | 0), ky = y0 + 2 + ((hh(k, q, 31) * (bh - 4)) | 0); r(kx - 2, ky - 1, 6, 3, D[s - 1]); r(kx - 1, ky, 4, 1, D[0]); r(kx, ky - 1, 2, 1, D[s + 1]); }
    r(X, y0, w, 1, i ? D[0] : D[s + 2]); if (bh > 3) r(X, y0 + 1, w, 1, D[s + 1]);   // (the seam with the board above, and under it the board's edge in the light; the top board's own edge, lit)
    for (let jx = X + 24 + ((hh(q, w, 37) * 80) | 0); jx < X + w - 16; jx += 70 + ((hh(jx, q, 41) * 90) | 0)) { r(jx, y0 + 1, 1, bh - 1, D[0]); r(jx + 1, y0 + 1, 1, bh - 1, D[s + 1]); }
  }
}
function hWoodImg(w, h, acc) {
  const [cv, x] = mk(w + 2, h + 2), r = (a, b, ww, hh2, col) => { if (ww > 0 && hh2 > 0) { x.fillStyle = col; x.fillRect(a, b, ww, hh2); } };
  r(0, 0, w + 2, h + 2, HUI.ink); hWoodPaint(x, 1, 1, w, h, w + h); r(1, h, w, 1, HUI.wd[0]);
  if (acc) { r(1, 1, w, 1, acc); for (let i = 0; i < 5; i++) r(1, 2 + i, w, 1, rgbaHex(acc, .13 * (1 - i / 5))); }
  return cv;
}
// a sheet of parchment w by h: clean in the middle and browned for edge px in from its edges, mottled, a fibre here and there
function hParchCv(w, h, edge = 3) {
  const [cv, x] = mk(w, h), im = x.createImageData(w, h), d = im.data, P = HUI.pa.map(hexRGB);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const e = min(i, w - 1 - i, j, h - 1 - j), n = hh(i, j, 3), m = hh(i >> 3, j >> 2, 5) * .6 + hh(i >> 4, j >> 3, 7) * .5;
    const v = 6.3 - m - (e < edge ? (edge - e) * 1.2 : 0) + (n - .5) * .8 - (n < .04 ? 1 : 0) - (hh(i >> 3, j, 9) < .035 ? .8 : 0);
    const p = P[clamp(round(v), 0, 6)], o = (j * w + i) * 4; d[o] = p[0]; d[o + 1] = p[1]; d[o + 2] = p[2]; d[o + 3] = 255;
  }
  x.putImageData(im, 0, 0); return cv;
}
function hParchImg(w, h, acc) {
  const [cv, x] = mk(w + 2, h + 2); x.fillStyle = HUI.ink; x.fillRect(0, 0, w + 2, h + 2); x.drawImage(hParchCv(w, h, 3), 1, 1);
  if (acc) { x.fillStyle = acc; x.fillRect(1, 1, w, 1); }
  return cv;
}
// a picture in one colour, its shape kept (kept for each picture and colour)
const HTINT = new WeakMap();
function hTint(im, col) {
  let m = HTINT.get(im); if (!m) HTINT.set(im, m = new Map()); let v = m.get(col);
  if (!v) { const [cv, g] = mk(im.width, im.height); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, im.width, im.height); m.set(col, v = cv); }
  return v;
}
// the wax a bright colour of the interface leans to: its hue, deep and strong (gold gives amber wax, sky blue a deep blue)
function hWax(col) {
  if (!col || col[0] !== '#' || col.length !== 7) return HUI.wax;
  return hUiCache('wax|' + col, () => {
    const [R, G2, B] = hexRGB(col).map(v => v / 255), hi = max(R, G2, B), dl = hi - min(R, G2, B); if (dl < .08) return HUI.wax;
    const hu = hi === R ? ((G2 - B) / dl + 6) % 6 : hi === G2 ? (B - R) / dl + 2 : (R - G2) / dl + 4, C = .68 * .62, X = C * (1 - abs(hu % 2 - 1)), m = .34 - C / 2;
    const q = hu < 1 ? [C, X, 0] : hu < 2 ? [X, C, 0] : hu < 3 ? [0, C, X] : hu < 4 ? [0, X, C] : hu < 5 ? [X, 0, C] : [C, 0, X];
    return '#' + q.map(v => clamp(round((v + m) * 255), 0, 255).toString(16).padStart(2, '0')).join('');
  });
}
// a seal of wax, centred at cx, cy: a round of it squeezed out unevenly at its edge and lit from above on the left, a ring
// pressed into it, and the picture ic stamped in the middle (the town's flame if none). r: its radius; col: its wax
function hSeal(c, cx, cy, r = 6, ic, col = HUI.wax) {
  const o = r + 2; c.drawImage(hUiCache('seal|' + r + '|' + col, () => hSealImg(r, col)), round(cx) - o, round(cy) - o);
  const mark = ic || HUI_IC.fire; if (!mark) return; const x = round(cx - mark.width / 2), y = round(cy - mark.height / 2);
  c.drawImage(hTint(mark, mix(col, '#000000', .6)), x + 1, y + 1); c.drawImage(hTint(mark, mix(col, '#ffffff', .55)), x, y);
}
function hSealImg(r, col) {
  const o = r + 2, S = o * 2 + 1, [cv, g] = mk(S, S), L2 = mix(col, '#ffffff', .45), L1 = mix(col, '#ffffff', .2), D1 = mix(col, '#000000', .3), D2 = mix(col, '#000000', .55), ring = r * .72, ph = r * 1.7;
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const dx = i - o, dy = j - o, d = hypot(dx, dy), a = Math.atan2(dy, dx), R = r + .35 * sin(a * 3 + ph) + .25 * sin(a * 5 + ph * 2); if (d > R + 1) continue;
    const lit = -(dx + dy) / (r * 1.45);   // (1 at the top left, -1 at the bottom right)
    g.fillStyle = d > R ? HUI.ink : abs(d - ring) < .5 ? (dx + dy < 0 ? D2 : L1) : d > ring ? (lit > .42 ? L1 : lit < -.38 ? D1 : col) : mix(col, '#000000', .16);
    g.fillRect(i, j, 1, 1);
  }
  g.fillStyle = L2; g.fillRect(o - round(r * .55), o - round(r * .62), 2, 1);   // (a glint where the light catches it)
  return cv;
}
// a scroll held open between its two rolls: w by h of sheet, k (0..1) of it unrolled from the middle out. Returns where the
// sheet is now, [x, y, w, h], to write on
function hScroll(c, cx, y, w, h, k = 1) {
  const sw = round(w * clamp(k, 0, 1)), x = round(cx - sw / 2), roll = hUiCache('roll|' + h, () => hRollImg(h));
  c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(x - 6, y + 3, sw + 12, h + 1);
  c.fillStyle = HUI.ink; c.fillRect(x - 1, y - 1, sw + 2, h + 2);
  if (sw > 0) c.drawImage(hUiCache('scroll|' + w + 'x' + h, () => hParchCv(w, h, 2)), round((w - sw) / 2), 0, sw, h, x, y, sw, h);
  c.drawImage(roll, x - 8, y - 6); c.drawImage(roll, x + sw - 1, y - 6);
  return [x, y, sw, h];
}
// one end of a scroll, rolled up: the sheet wound round a rod, standing upright, a wooden knob at either end of the rod
function hRollImg(h) {
  const RH = h + 12, [cv, g] = mk(9, RH), P = HUI.pa, D = HUI.wd, r = (a, b, ww, hh2, col) => { g.fillStyle = col; g.fillRect(a, b, ww, hh2); };
  for (const ky of [0, RH - 4]) { r(2, ky, 5, 4, HUI.ink); r(3, ky + 1, 3, 2, D[4]); r(3, ky + 1, 1, 1, D[6]); r(5, ky + 2, 1, 1, D[2]); }
  r(0, 3, 9, RH - 6, HUI.ink); [P[1], P[3], P[5], P[6], P[5], P[3], P[2]].forEach((col, i) => r(1 + i, 4, 1, RH - 8, col));
  r(1, 4, 7, 1, P[4]); r(3, 4, 3, 1, P[1]); r(4, 4, 1, 1, P[0]);   // (its top: the turns of the sheet round the rod)
  r(1, RH - 5, 7, 1, P[1]);   // (in shade along its foot)
  return cv;
}
// a name cast in brass: a plaque with two tails, centred at cx, its top at y. Returns its width
// where a great panel stands (the book, the realm): in the middle, dy lower, all of it under the top bar with room for its
// name, and on a phone clear of CLOSE in the corner
function hPanelAt(w, h, dy = 0) {
  const uw = VS.uw, uh = VS.uh, top = (TOWN.barH | 0) + 7; h = min(h, uh - top - 4);
  const y = max(top, round((uh - h) / 2) + dy), x = round((uw - w) / 2); return [max(4, min(x, floor(touchCloseLeft(y - 5, y + 24)) - 5 - w)), y, w, h];
}
function hPlaque(c, cx, y, text, o = {}) {
  const B = HUI.br, tw = textW(text), w = tw + 16, x = round(cx - w / 2), col = o.col || '#ffe7a6';
  c.fillStyle = HUI.ink; c.fillRect(x - 1, y - 1, w + 2, 12); c.fillRect(x - 5, y + 2, 5, 7); c.fillRect(x + w, y + 2, 5, 7);
  c.fillStyle = B[2]; c.fillRect(x - 4, y + 3, 4, 5); c.fillRect(x + w, y + 3, 4, 5); c.fillStyle = B[0]; c.fillRect(x - 4, y + 7, 4, 1); c.fillRect(x + w, y + 7, 4, 1); c.fillStyle = HUI.ink; c.fillRect(x - 4, y + 5, 1, 1); c.fillRect(x + w + 3, y + 5, 1, 1);
  c.drawImage(hUiCache('plq|' + w, () => { const [cv, g] = mk(w, 10), gr = g.createLinearGradient(0, 0, 0, 10); gr.addColorStop(0, B[4]); gr.addColorStop(.45, B[3]); gr.addColorStop(1, B[1]); g.fillStyle = gr; g.fillRect(0, 0, w, 10); g.fillStyle = B[5]; g.fillRect(0, 0, w, 1); g.fillStyle = B[0]; g.fillRect(0, 9, w, 1); g.fillStyle = B[5]; g.fillRect(2, 4, 2, 2); g.fillRect(w - 4, 4, 2, 2); g.fillStyle = B[1]; g.fillRect(3, 5, 1, 1); g.fillRect(w - 3, 5, 1, 1); return cv; }), x, y);
  textS(c, text, x + 8, y + 1, col, 1, '#1d1008');
  return w;
}
// a heading: the words, quiet, and one thin rule out to the edge. (gold is kept for what is yours to press: a heading
// asked for in gold is written in grey; one with a colour of its own, the grimoire's, a warning's, keeps it)
function hHead(c, x, y, w, text, col = HUI.gold, right) {
  const tw = textS(c, text, x + 1, y, col === HUI.gold ? HUI.dim : col), rw = right ? textW(right) + 6 : 0;
  if (right) drawText(c, right, x + w - textW(right), y, HUI.mute);
  const lx = x + 6 + tw, lw = w - (lx - x) - rw; if (lw > 2) { c.fillStyle = 'rgba(233,220,192,.14)'; c.fillRect(lx, y + 4, lw, 1); }
}
// (the smallest a line is drawn on an upgrade's card: 46-trees.js, 46-kin-page.js, 21-economy.js)
const hShrinkCard = () => BALANCE_CONFIG.readable.shrinkCard;
// ---------------- controls ----------------
function hBtn(c, x, y, w, h, label, fn, o = {}) {
  x = round(x); y = round(y); w = round(w); h = round(h);
  const off = !!o.off, over = inR(x, y, w, h), hv = !off && over, on = !!o.on, main = !!o.main && !off, danger = !!o.danger && !off, I = HUI.ir, B = HUI.br;
  const rim = off ? '#2d2838' : hv ? HUI.gold : on ? '#e0b050' : main ? '#e8803a' : danger ? '#a5463c' : B[3];
  const t0 = off ? I[1] : main ? (hv ? '#a3431a' : '#843414') : on ? '#4d3e22' : danger ? (hv ? '#5a2424' : '#431c1e') : hv ? I[5] : I[4];
  const t1 = off ? I[1] : main ? (hv ? '#722d11' : '#5c240e') : on ? '#352a19' : danger ? (hv ? '#3e1819' : '#2f1416') : hv ? I[3] : I[2];
  // (flat: no rim and no bevel. A dark ground; lit under the pointer; the one chosen warm, an ember line along its foot)
  if (o.flat) { c.fillStyle = off ? 'rgba(13,10,20,.3)' : on ? '#3a2416' : hv ? '#3b3348' : 'rgba(13,10,20,.45)'; c.fillRect(x, y, w, h); if (on) { c.fillStyle = HUI.ember; c.fillRect(x, y + h - 2, w, 2); } else if (hv) { c.fillStyle = HUI.gold; c.fillRect(x, y + h - 1, w, 1); } }
  else {
    c.fillStyle = HUI.ink; c.fillRect(x - 1, y - 1, w + 2, h + 2); c.fillStyle = rim; c.fillRect(x, y, w, h);
    const half = (h - 2) >> 1; c.fillStyle = t0; c.fillRect(x + 1, y + 1, w - 2, half); c.fillStyle = t1; c.fillRect(x + 1, y + 1 + half, w - 2, h - 2 - half);
    if (!off) { c.fillStyle = 'rgba(255,240,214,.18)'; c.fillRect(x + 1, y + 1, w - 2, 1); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(x + 1, y + h - 2, w - 2, 1); }
  }
  if (main && !hv) { const k = .5 + .5 * sin(performance.now() / 380); c.fillStyle = 'rgba(255,190,110,' + (.06 + .08 * k).toFixed(3) + ')'; c.fillRect(x + 1, y + 1, w - 2, h - 2); }
  let ix = 0, kw = 0;   // (a picture that would leave its name cut, or on a phone smaller than .8 of its size, gives way to it: it is the name that is read)
  if (o.icon && (!label || w - 11 - o.icon.width >= textW(label) * (mobileDevice ? .8 : 1))) { const im = o.icon; c.globalAlpha = off ? .45 : 1; c.drawImage(im, x + 4, y + round((h - im.height) / 2)); c.globalAlpha = 1; ix = im.width + 3; }
  if (o.key && !mobileDevice && w > textW(label) + ix + textW(o.key) + 22) { kw = textW(o.key) + 5; const kx = x + w - kw - 3, ky = y + round((h - 9) / 2); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(kx, ky, kw, 9); c.fillStyle = 'rgba(255,236,200,.12)'; c.fillRect(kx, ky, kw, 1); drawText(c, o.key, kx + 3, ky + 1, off ? HUI.mute : HUI.dim); kw += 3; }
  // (on a phone a label is drawn smaller to keep its button's margins. Where that would take it under the smallest letters
  // that are read (readable.shrink), the margins give way instead, and it is drawn as large as the button's face holds: III
  // on a soldier's row was drawn at six tenths of its size, in a button it fits whole)
  const room = w - 8 - ix - kw, tw = max(1, textW(label)), face = (w - 3 - ix - kw) / tw, lo = BALANCE_CONFIG.readable.shrink, tight = mobileDevice && room / tw < lo && face >= lo;
  const sc = tight ? min(1, face) : o.fit && !mobileDevice ? clamp(room / tw, o.fit, 1) : touchFit(label, room), s = tight || textW(label) * sc <= room + .5 ? label : touchFitLabel(label, room);
  const col = off ? HUI.mute : main || (o.flat && on) ? '#fff1c8' : hv || on ? HUI.gold : danger ? '#ffb0a6' : (o.col || HUI.text);
  if (o.left) drawText(c, s, x + 4 + ix, y + round((h - 8 * sc) / 2), col, sc); else textC(c, s, x + (w + ix - kw) / 2, y + round((h - 8 * sc) / 2), col, sc, drawText);
  if (!off) hit(x, y, w, h, fn, false, o.tag || 'btn:' + label, o.say || (o.tag && label.includes(' ') ? label : '')); else hTipOff(x, y, w, h, o.why);   // (6.4: nothing comes of a press on a greyed button, but a tip must still not lie over it, and the press is its own: hOffAt)
  if (over && (o.tip || (off && o.why))) TOWN.tip = !off || !o.why ? o.tip : [...(o.tip || [[label, HUI.mute]]).filter(l => l && l[0] !== o.why), [o.why, HUI.bad, HUI_IC.lock, 1]];   // (6.4: the reason once, not again where the tip already gives it. The 1: it is the line that is shown, hTipDraw)
  if (over && o.cost) hNeedOn(o.cost);   // (cost: its price, marked along the top bar while the pointer is on it)
  return hv;
}
// a picture and a number in a slot. warn: red, the slot is full. Returns its width
function hChip(c, x, y, ic, s, col, o = {}) {
  s = hNumTidy(String(s)); const iw = ic ? ic.width + 2 : 0, w = iw + textW(s) + 6, h = o.h || 11;
  if (!o.bare) { c.fillStyle = HUI.ink; c.fillRect(x - 1, y - 1, w + 2, h + 2); c.fillStyle = o.warn ? '#3b171b' : o.lit ? '#2f2616' : '#14101a'; c.fillRect(x, y, w, h); c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(x, y, w, 1); c.fillStyle = 'rgba(255,236,200,.06)'; c.fillRect(x, y + h - 1, w, 1); }
  else if (o.warn) { c.fillStyle = '#4a1a1e'; c.fillRect(x, y, w, h); }   // (bare, on a tray: only what warns is marked)
  if (ic) c.drawImage(ic, x + 2, y + round((h - ic.height) / 2));
  textS(c, s, x + 3 + iw, y + round((h - 8) / 2) + 1, o.warn ? HUI.bad : col || HUI.text);
  return w;
}
// a bar that fills. o: ticks (marks across it), shine (a glint running along it), dark (its lower edge), bg
function hBar(c, x, y, w, h, k, col, o = {}) {
  x = round(x); y = round(y); k = clamp(k || 0, 0, 1); c.fillStyle = HUI.ink; c.fillRect(x - 1, y - 1, w + 2, h + 2); c.fillStyle = o.bg || '#15111b'; c.fillRect(x, y, w, h);
  c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(x, y, w, 1);
  const fw = round(w * k);
  if (fw > 0) {
    c.fillStyle = col; c.fillRect(x, y, fw, h); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(x, y, fw, 1); if (h > 2) { c.fillStyle = o.dark || 'rgba(0,0,0,.32)'; c.fillRect(x, y + h - 1, fw, 1); }
    if (o.shine && fw > 6) { const p = (performance.now() / 9) % (w + 40) - 20, sx = max(x, round(x + p)), ex = min(x + fw, round(x + p + 6)); if (ex > sx) { c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(sx, y, ex - sx, h); } }
    if (fw < w && h > 2) { c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x + fw - 1, y, 1, h); }
  }
  if (o.ticks) { c.fillStyle = 'rgba(0,0,0,.38)'; for (let i = 1; i < o.ticks; i++) c.fillRect(x + round(w * i / o.ticks), y, 1, h); }
}
// n marks, the first 'lit' of them filled: a level, workers at a yard. Returns the width
function hPips(c, x, y, n, lit, col = HUI.gold, o = {}) {
  const s = o.s || 4, gap = o.gap || 2;
  for (let i = 0; i < n; i++) { const px = x + i * (s + gap); c.fillStyle = HUI.ink; c.fillRect(px - 1, y - 1, s + 2, s + 2); c.fillStyle = i < lit ? col : '#2a2433'; c.fillRect(px, y, s, s); if (i < lit) { c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(px, y, s, 1); } else if (o.next && i === lit) { c.fillStyle = rgbaHex(col, .35 + .25 * sin(performance.now() / 200)); c.fillRect(px, y, s, s); } }
  return n * (s + gap) - gap;
}
// ---------------- what is under the pointer ----------------
// lines: [text, colour, picture?, first?]. Only one is shown: the first, the name, since what a thing is for is left to be
// found out (63-calm.js); or, where the name can be read already (on the button, on the row, in hand), the one marked with
// a 1: why it cannot be done now, why a number is red or a price amber, what a building is for or an upgrade does, what one of the
// land's names means here, what a soldier's rank has taught them, what was said on the road, or how a party out on it fares
// (on a touch screen, only while a finger is down: a lifted finger leaves the pointer where it was. 6.4: nothing once the
// pointer has left the page, and no line twice. 6.6: no raw number. A line wider than the tip may be goes onto two: in a
// panel no wider than the thing pointed at (or tipMinW), so that it can stand in that thing's own column)
function hTipDraw(c, lines) {
  if (!lines || !lines.length || mouse.out || (mobileDevice && !mouse.held)) return; lines = lines.filter(Boolean); const why = lines.find(l => l[3]); lines = why ? [why] : lines.slice(0, 1); if (!lines.length) return; const U = hTipUnder(), T = BALANCE_CONFIG.readable;
  const B = TOWN.tipBox, inB = B && mouse.ux >= B.x && mouse.ux < B.x + B.w && mouse.uy >= B.y && mouse.uy < B.y + B.h, mw = min(VS.uw - 24, inB && U.E ? max(U.E.w, T.tipMinW) - 12 : 1e9);
  // (a tip's one line is not broken, but for one longer than the window is wide: in a window dragged thin, or on a phone
  // held upright, a word of advice sixty letters long ran off the page's edge. That one goes on two lines, as a reason does)
  let split = 0;
  lines = lines.filter((l, i) => l && (!l[0] || lines.findIndex(m => m && m[0] === l[0]) === i)).flatMap((l, i) => { const s = hNumTidy(String(l[0])), lw = why ? min(mw, T.tipWhyW) : mw, room = VS.uw - 24 - (l[2] ? l[2].width + 3 : 0);
    if ((i || why) && textW(s) > lw) return wrapText(s, lw).map((q, j) => [q, l[1], j ? null : l[2]]);
    if (textW(s) > room) { split = 1; return wrapText(s, room).map((q, j) => [q, l[1], j ? null : l[2]]); } return [[s, l[1], l[2]]]; });
  let w = 0; for (const l of lines) w = max(w, textW(l[0]) + (l[2] ? l[2].width + 3 : 0)); w += 12;
  const two = lines.length > 1 && !why && !split, h = lines.length * 9 + 9 + (two ? 4 : 0), [x, y] = hTipPlace(w, h, U); TOWN.tipAt = [x, y, w, h];
  hPlate(c, x, y, w, h, 'tip');
  lines.forEach((l, i) => { const ty = y + 5 + i * 9 + (i && two ? 4 : 0); let tx = x + 6; if (l[2]) { c.drawImage(l[2], tx, ty); tx += l[2].width + 3; } (i && !split ? drawText : textS)(c, l[0], tx, ty, l[1] || HUI.text); });
  if (two) { c.fillStyle = 'rgba(233,220,192,.14)'; c.fillRect(x + 5, y + 15, w - 10, 1); }
}
// (6.4: where a tip goes. Each place it could stand is scored by what it covers of every button and row drawn this frame
// (pressable or greyed: hTipOff): the share it covers of each, counted many times over for one in another column (the next
// column is being read too) and for the row under the thing pointed at (read next); a little for lying inside its panel at all
// (a card's tip had rather stand over the world). It never goes over the thing pointed at or under the pointer. The first
// place tried is the old one, beside the pointer, so a tip over open ground stays where it always was; then the pointer's
// other corners, the foot, top and sides of the panel it belongs to (TOWN.tipBox: the ledger, a card) in the thing's own
// column, and round the thing itself. TOWN.tipFix: where a tip must stand (a building in hand: 35-ledger.js hPlaceHint))
const HTIP = { f: null, off: [], say: null };
function hTipOff(x, y, w, h, why) { if (HTIP.f !== HITS_NEXT) { HTIP.f = HITS_NEXT; HTIP.off = []; } HTIP.off.push({ x, y, w, h, why: typeof why === 'string' ? why : '', n: HITS_NEXT.length }); }
// the greyed button a press is on, if nothing drawn since lies over it. The press is that button's, and nothing comes of
// it: never the next button's along, however near a finger is to that. A pointer reads the reason as it rests on it; a
// finger covers what it is on and is gone again, so for a finger the reason stands by the button a moment longer
const hOffAt = (x, y) => { const on = q => x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h; return HTIP.f === HITS && HTIP.off.find(q => on(q) && !HITS.some((h, j) => j >= q.n && on(h))) || null; };
function hOffPress(q) { sfx('deny'); HTIP.say = mobileDevice && q.why ? { why: q.why, x: q.x + q.w / 2, y: q.y, h: q.h, at: performance.now(), on: hOffOn() } : null; }
const hOffOn = () => G.state + '|' + (UI.open || '') + '|' + (TOWN.sel || '');
function hOffDraw(c) {
  const q = HTIP.say; if (!q) return; if (performance.now() - q.at > BALANCE_CONFIG.touch.why || q.on !== hOffOn() || TPICK.list) { HTIP.say = null; return; }
  const L = wrapText(q.why, min(VS.uw - 24, BALANCE_CONFIG.readable.tipWhyW)), w = max(...L.map(l => textW(l))) + 12, h = L.length * 9 + 8, x = round(clamp(q.x - w / 2, 4, VS.uw - w - 4)), y = round(q.y - h - 3 >= 4 ? q.y - h - 3 : min(q.y + q.h + 3, VS.uh - h - 4));
  hPlate(c, x, y, w, h, 'tip'); L.forEach((l, i) => drawText(c, l, x + 6, y + 5 + i * 9, HUI.bad));
}
// the thing pointed at (the smallest press-box under the pointer, E), and every other box drawn this frame (R)
function hTipUnder() {
  const mx = mouse.ux, my = mouse.uy, big = VS.uw * VS.uh * BALANCE_CONFIG.readable.tipBig, R = []; let E = null;
  for (const q of HTIP.f === HITS_NEXT ? HITS_NEXT.concat(HTIP.off) : HITS_NEXT) { const a = q.w * q.h; if (a <= 0 || a >= big) continue; if (mx >= q.x && mx < q.x + q.w && my >= q.y && my < q.y + q.h) { if (!E || a < E.w * E.h) E = q; } else R.push(q); }
  return { E, R };
}
// (the row read after the thing pointed at: under it in its own column, within a row's height and a gap)
const hTipNextRow = (E, q) => q.y >= E.y + E.h - 2 && q.y < E.y + E.h + max(E.h, 16) + BALANCE_CONFIG.readable.tipGap;
function hTipPlace(w, h, U) {
  const T = BALANCE_CONFIG.readable, uw = VS.uw, uh = VS.uh, mx = mouse.ux, my = mouse.uy, g = T.tipGap, B0 = TOWN.tipBox, B = B0 && mx >= B0.x && mx < B0.x + B0.w && my >= B0.y && my < B0.y + B0.h ? B0 : null, { E, R } = U || hTipUnder();   // (the panel counts only for a tip of something in it)
  const at = (x, y) => [clamp(round(x), 2, round(uw - w - 3)), clamp(round(y), 2, round(uh - h - 3))]; if (TOWN.tipFix) { const p = at(TOWN.tipFix[0] - w / 2, TOWN.tipFix[1]), q = hHudSpot(p[0], p[1], w, h) || hHudSpot(p[0], p[1], w, h, 1); return q ? at(q[0], q[1]) : p; }   // (the words under a building in hand: in a narrow window they would run on over the map, and stand under it instead. 8-panels.js. Where there is no room under it either, with friends' plates down that side: beside it)
  const P = [at(mx + 12, my + 12), at(mx - 12 - w, my + 12), at(mx + 12, my - 12 - h), at(mx - 12 - w, my - 12 - h)];
  if (B) { const ax = E ? E.x : mx - w / 2; P.push(at(ax, B.y + B.h - h - 4), at(ax, B.y + B.h + g), at(ax, B.y - h - g), at(B.x - w - g, my - h / 2), at(B.x + B.w + g, my - h / 2)); }
  if (E) P.push(at(E.x, E.y + E.h + g), at(E.x, E.y - h - g), at(E.x + E.w + g, E.y), at(E.x - w - g, E.y));
  let best = P[0], bs = 1e9;
  for (const p of P) { const [x, y] = p; let s = mx >= x && mx < x + w && my >= y && my < y + h ? T.tipOnIt : 0;
    if (E && x < E.x + E.w && x + w > E.x && y < E.y + E.h && y + h > E.y) s += T.tipOnIt;
    if (B) { const ox = min(x + w, B.x + B.w) - max(x, B.x), oy = min(y + h, B.y + B.h) - max(y, B.y); if (ox > 0 && oy > 0) s += T.tipIn * ox * oy / (w * h); }
    for (const q of R) { const ox = min(x + w, q.x + q.w) - max(x, q.x), oy = min(y + h, q.y + q.h) - max(y, q.y); if (ox <= 0 || oy <= 0) continue;
      const col = !E || (q.x < E.x + E.w && q.x + q.w > E.x), nb = E && col && hTipNextRow(E, q); s += ox * oy / (q.w * q.h) * (nb ? T.tipNext : col ? 1 : T.tipCol); }
    if (s < bs - 1e-6) { bs = s; best = p; } }
  return best;
}
// (6.3: words to be read whole. hWrapIn: lines, the first no wider than w1 (beside something), the rest w2 (the first may be
// empty, when not even a word fits beside it). hTextWhole: one line, drawn a little smaller where it must be (down to
// BALANCE_CONFIG.readable.shrink), else on two lines; it never cuts. Returns the lines it took, 0 if it could not be drawn whole)
function hWrapIn(s, w1, w2) { const W = String(s).split(' '); let a = ''; while (W.length && textW(a ? a + ' ' + W[0] : W[0]) <= w1) a = a ? a + ' ' + W.shift() : W.shift(); return W.length ? [a, ...wrapText(W.join(' '), w2)] : [a]; }
function hTextWhole(c, s, x, y, w, col, two) { s = String(s); const k = min(1, w / max(1, textW(s))); if (k >= BALANCE_CONFIG.readable.shrink) { drawText(c, s, x, y + (k < 1 ? 1 : 0), col, k); return 1; }
  if (!two) return 0; const L = wrapText(s, w); if (L.length > 2) return 0; L.forEach((l, j) => drawText(c, l, x, y + j * 9, col)); return L.length; }
// a quiet line, wrapped to w, and the room it takes: h a line of it, or none where the plain style leaves it unsaid
// (63-calm.js): what stands under it closes up, and no half of it is left behind (a wrapped line of capitals or numbers
// only would be said without the rest of its sentence)
function hQuiet(c, s, x, y, w, col, h = 9) { if (textHushed(String(s), col)) return 0; const L = wrapText(s, w); L.forEach((l, i) => drawText(c, l, x, y + i * 9, col)); return h + (L.length - 1) * 9; }
// a few words over as many lines as they want, w across, and none of them broken in the middle (as wrapText must, where a
// word is wider than its room): one too wide has a line of its own, to be drawn a little smaller there (hTextFit). One with
// a hyphen may turn at it
function hWordWrap(s, w) {
  const out = []; let line = '';
  for (const q of String(s).split(' ')) (textW(q) > w && q.includes('-') ? q.split('-').map((p, i, L) => i < L.length - 1 ? p + '-' : p) : [q]).forEach((p, i) => { const t = line ? line + (i ? '' : ' ') + p : p; if (line && textW(t) > w) { out.push(line); line = p; } else line = t; });
  out.push(line); return out;
}
// a line of notes put as sentences: its first letter large, and the first after each full stop
const hSentence = s => String(s).replace(/(^|[.!?] +)([a-z])/g, (q, a, b) => a + b.toUpperCase());
const hStop = s => s && !/[.!?:)]$/.test(s) ? s + '.' : s;   // (and the last of them ended)
// a name or a line in a column: whole, a little smaller if it must be; only where not even that will do is it cut
const hTextFit = (c, s, x, y, w, col) => { if (!hTextWhole(c, s, x, y, w, col)) drawText(c, fitText(s, w), x, y, col); };
// (6.6: a raw number never reaches the screen: one written with this many places after the point or more is rounded, to a
// whole one from 10 up and to a tenth under it. Words that pass through here: the news, the chronicle, toasts, pops, tips)
const hNum = v => (v = +v || 0) === round(v) ? String(v) : String(abs(v) >= 10 ? round(v) : round(v * 10) / 10);
function hNumTidy(s) { const d = BALANCE_CONFIG.readable.rawDp; return typeof s !== 'string' || !/\d\.\d/.test(s) ? s : s.replace(new RegExp('\\d+\\.\\d{' + d + ',}', 'g'), hNum); }
// (6.6: a pop of a gain under popMin, '+0.06 wood', is not shown: the top bar shows it once it adds up to a whole one)
const hPopSmall = s => { const m = /^\+\s*(\d*\.?\d+)/.exec(String(s)); return !!m && +m[1] < BALANCE_CONFIG.readable.popMin; };
// ---------------- word of something done ----------------
// (hToast and hToastDraw: the message director, 68-messages.js. A toast stands down the left, under the task at hand)
// ---------------- the interface's own small pictures ----------------
function hUiIcons() {
  const Y = { y: '#ff7a2a', Y: '#ffb04a', o: '#ffd35a', O: '#fff1a8', d: '#6b4a2a' };
  HUI_IC.fire = spr(['...y....', '..yY....', '..yYy...', '.yYoYy..', '.yoOoy..', 'yYoOOoy.', '.yoOoy..', '..ddd...'], Y);
  HUI_IC.fireOut = spr(['........', '........', '...a....', '..aAa...', '.aAAAa..', '.aAAAa..', '..aaa...', '..ddd...'], { a: '#3d3549', A: '#51475f', d: '#3b2a1e' });
  HUI_IC.bed = spr(['........', 'w.......', 'wpp.....', 'wppsssss', 'wbbbbbbw', 'w......w'], { w: '#a8845c', p: '#e9dcc0', s: '#8fb4d8', b: '#6e4d33' });
  HUI_IC.sword = spr(['......s.', '.....sS.', '....sS..', '.h.sS...', '..hS....', '..gh....', '.g..h...', 'g.......'], { s: '#e8ecf5', S: '#9aa3b8', h: '#c9a44a', g: '#8a6644' });
  HUI_IC.sun = spr(['...y....', '.y.Y.y..', '..YOY...', 'yYOOOYy.', '..YOY...', '.y.Y.y..', '...y....'], { y: '#ffb04a', Y: '#ffd35a', O: '#fff1a8' });
  HUI_IC.moon = spr(['..mmm...', '.mMm....', 'mMm.....', 'mMm...s.', 'mMm.....', '.mMm....', '..mmm...'], { m: '#8fb4d8', M: '#d8e6ff', s: '#fff1a8' });
  HUI_IC.moonRed = spr(['..mmm...', '.mMMMm..', 'mMMoMMm.', 'mMMMMMm.', 'mMoMMMm.', '.mMMMm..', '..mmm...'], { m: '#8f2f36', M: '#e2483b', o: '#a83440' });   // (full, and red: a blood moon is near. The top bar's day: 8-panels.js)
  HUI_IC.book = spr(['.bbbbbb.', 'bBppppBb', 'bBpllpBb', 'bBppppBb', 'bBpllpBb', 'bBppppBb', '.bbrbbb.'], { b: '#5c2c24', B: '#8c3c27', p: '#e9dcc0', l: '#8b7d62', r: '#ffd35a' });
  HUI_IC.map = spr(['mMm.mMm.', 'mpmMmpm.', 'mppmpxm.', 'mPpmppm.', 'mppmpmm.', 'mmmMmmm.'], { m: '#6e604b', M: '#ad9b7c', p: '#c9b998', P: '#74b04e', x: '#d9534f' });
  HUI_IC.eye = spr(['..eeee..', '.eWWWWe.', 'eWWiiWWe', 'eWiIIiWe', '.eWiiWe.', '..eeee..'], { e: '#8b8fa3', W: '#e9dcc0', i: '#4f8fc0', I: '#120d1f' });
  HUI_IC.boots = spr(['.bb.....', '.bb.....', '.bb.bb..', '.bbbbb..', 'bbbbbb..', 'dddddd..'], { b: '#8a6644', d: '#3d2a1e' });
  HUI_IC.crown = spr(['y..y..y.', 'yy.y.yy.', 'yYyYyYy.', 'yYYrYYy.', 'dddddd..'], { y: '#ffd35a', Y: '#ffb04a', r: '#d9534f', d: '#8a6a2a' });
  HUI_IC.flask = spr(['..gg....', '..gg....', '.g..g...', 'g.cc.g..', 'gcCCcg..', '.gggg...'], { g: '#c3c7d8', c: '#7ddc6f', C: '#c8f5a0' });
  HUI_IC.star = spr(['...y....', '...Y....', 'yYYOYYy.', '.yYOYy..', '..yYy...', '.yy.yy..', '.y...y..'], { y: '#ffb04a', Y: '#ffd35a', O: '#fff1a8' });
  HUI_IC.starOff = spr(['...y....', '...y....', 'yyy.yyy.', '.y...y..', '..y.y...', '.yy.yy..', '.y...y..'], { y: '#4a4460' });
  HUI_IC.hammer = spr(['iiiii...', 'iIIIi...', '..w.....', '..w.....', '..w.....', '..w.....'], { i: '#8b8fa5', I: '#bfc3d6', w: '#a8845c' });
  HUI_IC.up = spr(['...g....', '..gGg...', '.gGGGg..', '...G....', '...G....'], { g: '#5a9a48', G: '#9be07c' });
  HUI_IC.heart = spr(['.rr.rr..', 'rRWrRRr.', 'rRRRRRr.', '.rRRRr..', '..rRr...', '...r....'], { r: '#8f2f36', R: '#e2483b', W: '#ffb0a6' });
  HUI_IC.bolt = spr(['...y.', '..y..', '.yyy.', '..y..', '.y...'], { y: '#ffd35a' });
  HUI_IC.pack = spr(['..bbb...', '.b...b..', 'bBBBBBb.', 'bBbybBb.', 'bBBBBBb.', '.bbbbb..'], { b: '#553a27', B: '#8a6644', y: '#c9a44a' });
  HUI_IC.clock = spr(['.cccc..', 'cWWWWc.', 'cWWkWc.', 'cWkkWc.', 'cWWWWc.', '.cccc..'], { c: '#8b8fa5', W: '#e9dcc0', k: '#3d2a1e' });
  HUI_IC.shield = spr(['iiiiiii.', 'iRRyRRi.', 'iRRyRRi.', 'iyyyyyi.', '.iRyRi..', '..iyi...', '...i....'], { i: '#8b8fa5', R: '#a8432e', y: '#ffd35a' });
  HUI_IC.anvil = spr(['......o.', 'IIIIII.O', 'iIIIIii.', '..iii...', '.iiiii..', 'dddddd..'], { i: '#8b8fa5', I: '#c9cddd', d: '#3d2a1e', o: '#ffb04a', O: '#ffd35a' });
  HUI_IC.pick = spr(['.iiii...', 'i..w.i..', '...w....', '...w....', '...w....'], { i: '#bfc3d6', w: '#a8845c' });
  HUI_IC.lock = spr(['.ggg.', 'g...g', 'ggggg', 'gGkGg', 'ggggg'], { g: '#6f6888', G: '#8b8fa3', k: '#1d1a29' });
  HUI_IC.tick = spr(['.....g', '....g.', 'g..g..', '.gg...'], { g: '#8fe07c' });
  HUI_IC.arrow = spr(['..a..', '...a.', 'aaaaa', '...a.', '..a..'], { a: '#ad8550' });
  HUI_IC.coin = spr(['.yyy.', 'yYOYy', 'yOYYy', 'yYYYy', '.ddd.'], { y: '#c9a44a', Y: '#ffd35a', O: '#fff1a8', d: '#8a6a2a' });
  HUI_IC.speed = spr(['y...y...', 'yy..yy..', 'yyy.yyy.', 'yy..yy..', 'y...y...'], { y: '#b9bdd0' });
  HUI_IC.skull = spr(['.www.', 'wkwkw', 'wwwww', '.w.w.'], { w: '#e9dcc0', k: '#120d1f' });
}
