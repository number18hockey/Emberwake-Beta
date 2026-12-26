// ============================================================
//  THE HEARTH: the fog over the country.
//  What nobody of yours has seen lies under it. It draws back from you as you walk (further with the night-eye
//  draught in you, or a hawk at your shoulder), from your soldiers, from the top of a watchtower, and from a region
//  your scouts have put on the map; and once drawn back it stays back. The home vale is known from the first.
//    HFOG.bits    one byte to each 64-pixel square of the country: 1, seen        hFogReveal  draw it back from a circle
//    hFogSave     the squares, packed a bit to each into letters (HS.witch.fog)   hFogDraw    the fog over the view
//    hFogMini     the same over the corner map (gone, once the council knows      hFogRegion  a whole region, seen
//                 cartography: the map is drawn, though the ground is not seen)
// ============================================================
const HFOG = { cell: 64, cw: 0, ch: 0, bits: null, cv: null, g: null, dirty: true, key: null, col: '', n: 0 };
const hFogOn = () => !!(HFOG.bits && HFOG.key === HC.key);
function hFogInit() {
  const F = HFOG, C = HC; F.cw = ceil(C.W / F.cell); F.ch = ceil(C.H / F.cell); F.bits = new Uint8Array(F.cw * F.ch);
  const m = mk(F.cw, F.ch); F.cv = m[0]; F.g = m[1]; F.dirty = true; F.key = C.key; F.n = 0; F.col = '';
}
// a world has opened (28-witch.js asks): the fog as it was left, or (a world from before there was fog, or a new one)
// all the land already walked or scouted known, and the rest under it
function hFogBegin() {
  const C = HC, W = HS && HS.witch; if (!C.k || !W) return; hFogInit();
  const ok = hFogLoad(W.fog); for (const R of C.regs) if (R.home || (!ok && HS.seen[R.id])) hFogRegion(R);
  // (and all the ground the street may come to stand on: at its longest it runs out past the sides of its own region)
  const F = HFOG, s = F.cell, at = (v, a, n) => clamp(floor((v - a) / s), 0, n - 1);
  for (let j = at(HPLAN.top, C.y0, F.ch); j <= at(HPLAN.bot, C.y0, F.ch); j++) for (let i = at(hMid() - HPLAN.half - 60, C.x0, F.cw); i <= at(hMid() + HPLAN.half + 60, C.x0, F.cw); i++) F.bits[j * F.cw + i] = 1;
}
function hFogLoad(s) {
  const F = HFOG, n = F.cw * F.ch, nb = ceil(n / 8); if (typeof s !== 'string' || !s || !/^[A-Za-z0-9+/]+=*$/.test(s)) return false;
  let b; try { b = atob(s); } catch (e) { return false; } if (b.length !== nb) return false;
  for (let i = 0; i < n; i++) F.bits[i] = (b.charCodeAt(i >> 3) >> (i & 7)) & 1;
  F.dirty = true; return true;
}
function hFogSave() {
  const F = HFOG, W = HS && HS.witch; if (!hFogOn()) return W ? W.fog : ''; const n = F.cw * F.ch, a = new Uint8Array(ceil(n / 8));
  for (let i = 0; i < n; i++) if (F.bits[i]) a[i >> 3] |= 1 << (i & 7);
  let s = ''; for (let i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s);
}
// draw the fog back from a circle (a little flattened, as the land is seen from above and to the south). Returns how
// many squares were new
function hFogReveal(x, y, R) {
  const F = HFOG, C = HC; if (!hFogOn()) return 0; const s = F.cell, i0 = max(0, floor((x - R - C.x0) / s)), i1 = min(F.cw - 1, floor((x + R - C.x0) / s)), j0 = max(0, floor((y - R - C.y0) / s)), j1 = min(F.ch - 1, floor((y + R - C.y0) / s));
  let n = 0;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const o = j * F.cw + i; if (F.bits[o]) continue; const dx = C.x0 + (i + .5) * s - x, dy = (C.y0 + (j + .5) * s - y) * 1.2; if (dx * dx + dy * dy < R * R) { F.bits[o] = 1; n++; } }
  if (n) { F.dirty = true; F.n += n; G.dirty = true; } return n;
}
// a whole region seen at once: the home vale, or one your scouts have mapped (18-wartable.js asks)
function hFogRegion(R) {
  const F = HFOG, C = HC; if (!hFogOn() || !R) return; const s = F.cell;
  for (let j = floor((R.y - C.y0) / s); j < ceil((R.y + HREG.h - C.y0) / s); j++) for (let i = floor((R.x - C.x0) / s); i < ceil((R.x + HREG.w - C.x0) / s); i++) if (i >= 0 && j >= 0 && i < F.cw && j < F.ch) F.bits[j * F.cw + i] = 1;
  F.dirty = true; G.dirty = true;
}
// whether a point of the world has been seen
function hFogSeen(x, y) { const F = HFOG, C = HC; if (!hFogOn()) return true; const i = floor((x - C.x0) / F.cell), j = floor((y - C.y0) / F.cell); return i < 0 || j < 0 || i >= F.cw || j >= F.ch || !!F.bits[j * F.cw + i]; }
// a tick of it (28-witch.js asks): around you, every quarter of a second; around your soldiers, every second
function hFogTick() {
  const F = HFOG, c = HU.cmd; if (!hFogOn()) { if (HC.k && HS && HS.witch) hFogBegin(); return; } if (!c || HU.t % 15) return;
  hFogReveal(c.x, c.y, max(HWITCH.night > HU.t ? 440 : 300, HWD.perk.see ? 520 : 0) * hTraitK('see'));   // (a hawk at heel sees further than you)
  if (HU.t % 60 === 0) for (const u of HU.list) if (u.team === 0 && u !== c && !u.dead && !u.gone && u.a) hFogReveal(u.x, u.y, 170);
}
// the fog's picture: a pixel for each square, softened at its edges, and laid over the world smoothed out
function hFogPaint(col) {
  const F = HFOG, w = F.cw, h = F.ch, img = F.g.createImageData(w, h), a = img.data, B = F.bits, D = HGLOOM.key === HC.key && HGLOOM.v, dk = BALANCE_CONFIG.gloom.fog;   // (over dark land the mist of the day is darker too: 33-gloom.js, the same squares)
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let s = 0, n = 0;
    for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const X = i + x, Y = j + y, k = (x ? 1 : 2) * (y ? 1 : 2); n += k; if (X < 0 || Y < 0 || X >= w || Y >= h || !B[Y * w + X]) s += k; }
    const f = s / n, v = f * f * (3 - 2 * f), o = (j * w + i) * 4, q = D ? 1 - D[j * w + i] * dk : 1; a[o] = col[0] * q; a[o + 1] = col[1] * q; a[o + 2] = col[2] * q; a[o + 3] = round(v * 228);
  }
  F.g.putImageData(img, 0, 0); F.dirty = false;
}
// the picture made again if the fog has moved or the light has changed: by day a grey mist, by night nearly the dark
// itself. Returns its colour, as 'r,g,b'
function hFogFresh() {
  const F = HFOG, D = BALANCE_CONFIG.cam.fog.dayCol, q = round(hNightK() * 8) / 8, col = [round(lerp(D[0], 12, q)), round(lerp(D[1], 9, q)), round(lerp(D[2], 18, q))], key = col.join();   // (6.9: a pale mist by day, BALANCE_CONFIG.cam.fog)
  if (F.dirty || F.col !== key) { F.col = key; hFogPaint(col); } return key;
}
// (14-view.js asks, after everything else in the world is drawn)
function hFogDraw(c, left, top, vw, vh) {
  const F = HFOG, C = HC, u = HU.cmd; if (!hFogOn()) return;
  if (u && !hFogSeen(u.x, u.y)) hFogReveal(u.x, u.y, 300);   // (come a long way at once: the fog is not waited on)
  const s = F.cell, i0 = max(0, floor((left - C.x0) / s) - 1), i1 = min(F.cw - 1, floor((left + vw - C.x0) / s) + 1), j0 = max(0, floor((top - C.y0) / s) - 1), j1 = min(F.ch - 1, floor((top + vh - C.y0) / s) + 1);
  let any = false; for (let j = j0; j <= j1 && !any; j++) for (let i = i0; i <= i1; i++) if (!F.bits[j * F.cw + i]) { any = true; break; }
  if (!any) return;
  const nk = hNightK(), key = hFogFresh();
  const sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = true; c.globalAlpha = lerp(BALANCE_CONFIG.cam.fog.day, 1, nk);   // (6.9: thinner by day: from above at ten in the morning the land looked like night)
  c.drawImage(F.cv, i0, j0, i1 - i0 + 1, j1 - j0 + 1, C.x0 + i0 * s, C.y0 + j0 * s, (i1 - i0 + 1) * s, (j1 - j0 + 1) * s);
  c.imageSmoothingEnabled = sm;
  // the edge of it moves a little, as mist does
  const t = HU.t * .012; c.globalAlpha = .1 + .05 * nk; c.fillStyle = 'rgb(' + key + ')';
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const o = j * F.cw + i; if (F.bits[o]) continue; const e = (i > 0 && F.bits[o - 1]) || (i < F.cw - 1 && F.bits[o + 1]) || (j > 0 && F.bits[o - F.cw]) || (j < F.ch - 1 && F.bits[o + F.cw]); if (!e) continue;
    const X = C.x0 + (i + .5) * s, Y = C.y0 + (j + .5) * s;
    for (let k = 0; k < 3; k++) { const ph = hh(i, j, k) * 6.3, r = 18 + hh(j, i, k + 3) * 16; c.beginPath(); c.ellipse(X + sin(t + ph) * 22, Y + cos(t * .8 + ph) * 12, r, r * .6, 0, 0, TAU); c.fill(); }
  }
  c.globalAlpha = 1;
}
// the corner map (8-panels.js asks): what has been seen of a region known, and what has not
function hFogMini(c, x, y, w, h, sx, sy) {
  const F = HFOG; if (!hFogOn() || hTech('maps')) return; hFogFresh();
  const sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false; c.globalAlpha = .62; c.drawImage(F.cv, sx / 4, sy / 4, w / 4, h / 4, x, y, w, h); c.globalAlpha = 1; c.imageSmoothingEnabled = sm;
}
