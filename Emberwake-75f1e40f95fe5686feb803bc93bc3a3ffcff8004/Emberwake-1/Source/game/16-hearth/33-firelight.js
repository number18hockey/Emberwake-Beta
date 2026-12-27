// ============================================================
//  THE HEARTH: the fire's own light.
//  After dark the hearth turns all it lights to amber, breathing as its flames do; so do the lamps, the windows, the
//  lanterns and the light you carry. By day there is a warm glow close in. That is all the light there is to tell one place
//  from another: the land is as light far out as at home, and the night falls as dark in one place as in the next.
//    hHearthGlow   the hearth's light on what is about it          hLightWarm   that of every other fire of yours
//  Both are drawn by 14-view.js, over the night. Their numbers: BALANCE_CONFIG.firelight
// ============================================================
const HFIRELIGHT = { cv: null };   // (the tint, once made)
// how far the light reaches from one moment to the next, times what it does (none of it moves with SCREEN MOTION: CALM)
const hHearthBreath = () => calmOn() ? 1 : 1 + .03 * sin(TOWN.t * .13) + .022 * sin(TOWN.t * .31 + 1.7);
// by day a warm glow close in, after dark the whole of what the fire lights turned amber (nk: how dark the night is)
function hHearthGlow(c, nk) {
  if (!HS.fire || fxPlain()) return; const B = BALANCE_CONFIG.firelight, n = clamp(nk * 1.6, 0, 1), f = hFlameK(), b = hHearthBreath(), x = hMid(), y = HPLAN.fire - 6, r = hFireGlow() * b;
  if (n > .02) { c.save(); c.globalCompositeOperation = 'multiply'; c.imageSmoothingEnabled = true; c.globalAlpha = n; const R = r * 1.05; c.drawImage(hHearthTint(), x - R, y - R * .92, R * 2, R * 1.84); c.restore(); }
  hGlowDot(c, x, y, r * 1.15, '255,146,60', B.far * n * f * b); hGlowDot(c, x, y, r * .5, '255,186,104', lerp(B.day, B.near, n) * f * b);
}
// (amber in the middle, white at its rim: what it is laid on is turned to the colour of firelight, and never past its edge)
function hHearthTint() {
  if (HFIRELIGHT.cv) return HFIRELIGHT.cv; const [cv, g] = mk(64, 64), q = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  q.addColorStop(0, 'rgb(255,194,134)'); q.addColorStop(.55, 'rgb(255,204,150)'); q.addColorStop(.85, 'rgb(255,234,212)'); q.addColorStop(1, 'rgb(255,255,255)'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 64); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return HFIRELIGHT.cv = cv;
}
// Every other fire of yours does the same to what it lights after dark: a lamp, a window, a lantern, and the light you carry,
// so that grass under a lamp is gold, and snow about you is not a white plate but the colour of a flame. (The fourth number
// of a light, 14-view.js: how much; none of it for the strange lights of the wild)
function hLightWarm(c, lights, nk) {
  const n = clamp(nk * 1.6, 0, 1); if (fxPlain() || n < .05) return; const s = hHearthTint(); c.save(); c.globalCompositeOperation = 'multiply'; c.imageSmoothingEnabled = true;
  for (const [x, y, r, w] of lights) if (w > 0 && x + r > TOWN.vl && x - r < TOWN.vl + TOWN.vw && y + r > TOWN.vt && y - r < TOWN.vt + TOWN.vh) { c.globalAlpha = w * n; c.drawImage(s, x - r, y - r, r * 2, r * 2); }
  c.restore();
}
