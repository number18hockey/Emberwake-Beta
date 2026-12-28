// ================================================================
//  THE HOME SCREEN'S BACKDROP (2.1): the hearth's country seen from above, as the game is played, in place of the old
//  game's side view. Painted once to a canvas the size of the window (and again when the window changes), drifting
//  slowly; the fire in the middle of it burns live. The boards stand over it (10-interface/1-menus-and-hud.js).
// ================================================================
const HTITLE = { cv: null, w: 0, h: 0 };
function hTitlePaint(w, h) {
  const W = w + 120, [cv, c] = mk(W, h); c.imageSmoothingEnabled = true;   // (9.1: a kept picture as any other: 01-core/1-core.js mk)
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1a2518'); g.addColorStop(.55, '#22301d'); g.addColorStop(1, '#1b2316'); c.fillStyle = g; c.fillRect(0, 0, W, h);
  // the ground's grain
  for (let k = 0; k < W * h / 90; k++) { const x = hh(k, 1, 5) * W, y = hh(k, 2, 7) * h; c.fillStyle = hh(k, 3, 9) < .5 ? 'rgba(60,90,45,.35)' : 'rgba(20,30,15,.35)'; c.fillRect(round(x), round(y), 1 + (k % 3 === 0 ? 1 : 0), 1); }
  // the road, west to east, wandering a little
  const ry = y0 => h * .58 + sin(y0 / 140) * 10; c.fillStyle = '#4a3a26'; for (let x = 0; x < W; x++) { const y = ry(x); c.fillRect(x, round(y - 7), 1, 15); } c.fillStyle = '#5a4a32'; for (let x = 0; x < W; x += 2) { const y = ry(x); if (hh(x, 4, 1) < .35) c.fillRect(x, round(y - 2 + hh(x, 5, 1) * 5), 1, 1); }
  // trees, thick at the edges and thin by the road and the clearing in the middle
  const trees = []; for (let k = 0; k < W * h / 1400; k++) { const x = hh(k, 6, 11) * W, y = hh(k, 7, 13) * h, dx = (x - W / 2) / (w * .22), dy = (y - h * .5) / (h * .3); if (dx * dx + dy * dy < 1) continue; if (abs(y - ry(x)) < 16) continue; trees.push([x, y, hh(k, 8, 17) < .22 ? 2 : 1, k]); }
  trees.sort((a, b) => a[1] - b[1]);
  for (const [x, y, lv, k] of trees) { const s = hearthSprite('tree', lv, k & 255); if (!s || !s.cv) continue; c.globalAlpha = .55 + .45 * min(1, abs(x - W / 2) / (w * .4)); c.drawImage(s.cv, round(x - s.ax), round(y - s.h)); } c.globalAlpha = 1;
  // the ring of stones about the fire
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, x = W / 2 + cos(a) * 15, y = h * .5 + 8 + sin(a) * 9; c.fillStyle = '#6a6485'; c.fillRect(round(x) - 1, round(y) - 1, 3, 3); c.fillStyle = '#8b8fa3'; c.fillRect(round(x) - 1, round(y) - 1, 2, 1); }
  return cv;
}
function hTitleBack(c, uw, uh, now) {
  if (hTfMenu(G.state)) return;   // (a wood seen from straight above lies behind the title and its menus now, drawn under them: 64-title.js hTitleForest)
  if (!HTITLE.cv || HTITLE.w !== uw || HTITLE.h !== uh) { HTITLE.cv = hTitlePaint(uw, uh); HTITLE.w = uw; HTITLE.h = uh; }
  const dx = round(60 + sin(now / 23000) * 56); c.drawImage(HTITLE.cv, dx, 0, uw, uh, 0, 0, uw, uh);
  // the fire itself, burning
  const fx = uw / 2 - dx + 60, fy = uh * .5, f = (now / 110) | 0; { const r = c.createRadialGradient(fx, fy + 6, 2, fx, fy + 6, 90); r.addColorStop(0, 'rgba(255,160,70,.42)'); r.addColorStop(.5, 'rgba(255,120,50,.14)'); r.addColorStop(1, 'rgba(255,120,50,0)'); c.fillStyle = r; c.fillRect(fx - 100, fy - 100, 200, 200); }
  c.fillStyle = '#5a3a22'; c.fillRect(round(fx) - 6, round(fy) + 6, 12, 2); c.fillRect(round(fx) - 4, round(fy) + 4, 8, 2);
  c.fillStyle = '#e2542b'; c.fillRect(round(fx) - 3, round(fy) - 2 + (f & 1), 6, 7 - (f & 1)); c.fillStyle = '#ffd35a'; c.fillRect(round(fx) - 2, round(fy) + (f % 3 === 0 ? 1 : 0), 4, 4); c.fillStyle = '#fff1a8'; c.fillRect(round(fx) - 1, round(fy) + 2, 2, 2); c.fillStyle = '#ff8a3d'; c.fillRect(round(fx) - 1 + (f % 3) - 1, round(fy) - 5 + (f & 1), 1, 2);
}
