// ============================================================
//  THE HEARTH: the fog over the country.
//  What nobody of yours has seen lies under it. It draws back from you as you walk (further with the night-eye
//  draught in you, or a hawk at your shoulder), from your soldiers, from the top of a watchtower, and from a region
//  your scouts have put on the map; and once drawn back it stays back. The home vale is known from the first.
//    HFOG.bits    one byte to each 64-pixel square of the country: 1, seen        hFogReveal  draw it back from a circle
//    hFogSave     the squares, packed a bit to each into letters (HS.witch.fog)   hFogDraw    the fog over the view
//    hInkDraw     black ink over it on every map (thinned, once the council       hFogRegion  a whole region, seen
//                 knows cartography: the land shows through, though its ground    hPlaceKnown whether a place may be marked
//                 is not seen)                                                                on the maps
// ============================================================
const HFOG = { cell: 64, cw: 0, ch: 0, bits: null, cv: null, g: null, dirty: true, key: null, col: '', n: 0, v: 0 };   // (v: goes up by one whenever what has been seen changes. The maps' ink goes by it)
const hFogOn = () => !!(HFOG.bits && HFOG.key === HC.key);
function hFogInit() {
  const F = HFOG, C = HC; F.cw = ceil(C.W / F.cell); F.ch = ceil(C.H / F.cell); F.bits = new Uint8Array(F.cw * F.ch);
  const m = mk(F.cw, F.ch); F.cv = m[0]; F.g = m[1]; F.dirty = true; F.key = C.key; F.n = 0; F.col = ''; F.v++;
}
// a world has opened (28-witch.js asks): the fog as it was left, or (a world from before there was fog, or a new one)
// all the land already walked or scouted known, and the rest under it
function hFogBegin() {
  const C = HC, S = HS, W = S && S.witch; if (!C.k || !W) return; hFogInit();
  // (a world from before the maps were inked, W.told.ink not set: a region seen whole ended in straight lines, and is run
  // out unevenly, once; and a place taken or cleared there keeps its mark, for its ground is seen)
  const ok = hFogLoad(W.fog), old = !W.told.ink, L = C.regs.filter(R => R.home || (ok ? old && hFogWhole(R) : S.seen[R.id])); W.told.ink = 1; for (const R of L) hFogRegion(R);
  if (old) for (const s of C.sites) { const l = S.land[s.id]; if (l && (l.own || l.c) && S.seen[s.reg]) hFogReveal(...hSiteMid(s), 260); }
  // (and all the ground the street may come to stand on: at its longest it runs out past the sides of its own region)
  const F = HFOG, s = F.cell, at = (v, a, n) => clamp(floor((v - a) / s), 0, n - 1);
  hFogBlot(at(hMid() - HPLAN.half - 60, C.x0, F.cw), at(HPLAN.top, C.y0, F.ch), at(hMid() + HPLAN.half + 60, C.x0, F.cw) + 1, at(HPLAN.bot, C.y0, F.ch) + 1);
}
function hFogLoad(s) {
  const F = HFOG, n = F.cw * F.ch, nb = ceil(n / 8); if (typeof s !== 'string' || !s || !/^[A-Za-z0-9+/]+=*$/.test(s)) return false;
  let b; try { b = atob(s); } catch (e) { return false; } if (b.length !== nb) return false;
  for (let i = 0; i < n; i++) F.bits[i] |= (b.charCodeAt(i >> 3) >> (i & 7)) & 1;   // (laid over what is seen already: a friend's own ground, over the town's. 98-together.js)
  F.dirty = true; F.v++; return true;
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
  if (n) { F.dirty = true; F.v++; F.n += n; G.dirty = true; } return n;
}
// a whole region seen at once: the home vale, or one your scouts have mapped (18-wartable.js asks). It is opened a little
// way past its sides too, further here and nearer there, or it would lie on the map as a square with ruled sides
function hFogRegion(R) { if (!hFogOn() || !R) return; hFogBlot(...hFogBox(R)); G.dirty = true; }
// a region's squares: from, and up to but not with
const hFogBox = R => { const C = HC, s = HFOG.cell; return [floor((R.x - C.x0) / s), floor((R.y - C.y0) / s), ceil((R.x + HREG.w - C.x0) / s), ceil((R.y + HREG.h - C.y0) / s)]; };
function hFogWhole(R) { const F = HFOG, [i0, j0, i1, j1] = hFogBox(R); for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) if (!F.bits[j * F.cw + i]) return false; return true; }
// the squares i0 to i1 - 1, j0 to j1 - 1 seen, and an uneven rim of what lies round them. By the world's own seed, so it is
// the same rim each time, and in everybody's game. Where something the maps would mark stands on the rim (N: a place, a
// waystone, a thing by the road: the square of the box nearest to it, and how far out from that it is), the rim stops short
// of it, a square to each side: what is out there is for whoever goes to look. (It is a bay in the edge like any other: that
// one square alone left black was a round hole in the seen ground, and as good as a mark)
function hFogBlot(i0, j0, i1, j1) {
  const F = HFOG, C = HC, s = F.cell, [a, b] = BALANCE_CONFIG.cam.fog.past, m = ceil(b), N = [], X = i => clamp(i, i0, i1 - 1), Y = j => clamp(j, j0, j1 - 1);
  const put = (x, y) => { const i = floor((x - C.x0) / s), j = floor((y - C.y0) / s), d = hypot(i - X(i), j - Y(j)); if (d && d < m + 1) N.push([X(i), Y(j), d]); };
  for (const q of C.sites) { put(q.x, q.y); put(...hSiteMid(q)); }
  for (const L of [C.way && C.way.stones, C.way && C.way.spots, C.sanct && C.sanct.list]) for (const p of L || []) put(p.x, p.y);
  for (let j = max(0, j0 - m); j < min(F.ch, j1 + m); j++) for (let i = max(0, i0 - m); i < min(F.cw, i1 + m); i++) {
    const d = hypot(i - X(i), j - Y(j));
    if (!d || (d < lerp(a, b, clamp((vnoise(i * .27 + 40, j * .27 + 40) * .65 + vnoise(i * .61 + 90, j * .61 + 90) * .35 - .25) / .5, 0, 1)) && !N.some(q => d > q[2] - .5 && hypot(X(i) - q[0], Y(j) - q[1]) < 1.6))) F.bits[j * F.cw + i] = 1;
  }
  F.dirty = true; F.v++;
}
// whether a point of the world has been seen
function hFogSeen(x, y) { const F = HFOG, C = HC; if (!hFogOn()) return true; const i = floor((x - C.x0) / F.cell), j = floor((y - C.y0) / F.cell); return i < 0 || j < 0 || i >= F.cw || j >= F.ch || !!F.bits[j * F.cw + i]; }
// a tick of it (28-witch.js asks): around you, every quarter of a second; around your soldiers, every second
function hFogTick() {
  const F = HFOG, c = HU.cmd; if (!hFogOn()) { if (HC.k && HS && HS.witch) hFogBegin(); return; } if (!c || HU.t % 15) return;
  hFogReveal(c.x, c.y, max(HWITCH.night > HU.t ? 440 : 300, HWD.perk.see ? 520 : 0) * hTraitK('see'));   // (a hawk at heel sees further than you)
  if (HU.t % 60 === 0) for (const u of HU.list) if (u.team === 0 && u !== c && !u.dead && !u.gone && u.a) hFogReveal(u.x, u.y, 170);
  if (HU.t % 60 === 0 && hCoGuest()) for (const q of HARMY.q.slice(0, 3)) if (q.n) hFogReveal(q.cx, q.cy, 200);   // (a friend's game: its soldiers are pictures, and only those near it are told at all; but where each squad's middle is it always knows: 99-alive.js hCoLifeIn)
}
// the fog's picture: a pixel for each square, softened at its edges, and laid over the world smoothed out
function hFogPaint(col) {
  const F = HFOG, w = F.cw, h = F.ch, img = F.g.createImageData(w, h), a = img.data, B = F.bits;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let s = 0, n = 0;
    for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const X = i + x, Y = j + y, k = (x ? 1 : 2) * (y ? 1 : 2); n += k; if (X < 0 || Y < 0 || X >= w || Y >= h || !B[Y * w + X]) s += k; }
    const f = s / n, v = f * f * (3 - 2 * f), o = (j * w + i) * 4; a[o] = col[0]; a[o + 1] = col[1]; a[o + 2] = col[2]; a[o + 3] = round(v * 228);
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

// ---------------- the maps ----------------
// may a place of the country, or a waystone, be marked on the maps? Once its own ground has been seen (to have set foot in
// its land is neither enough nor needed), or it is yours, or the council knows cartography. What the game has told you of is
// marked whether this says so or not: a lit waystone, the word on the road, a raid
function hPlaceKnown(s) { const L = s.stone ? null : HS.land[s.id]; return !!(hTech('maps') || (L && L.own) || (hFogOn() && (hFogSeen(s.x, s.y) || hFogSeen(...hSiteMid(s))))); }   // (s.stone: a waystone, whose number is counted apart from the places')
// the middle of what stands at a place: of its stronghold, which may have been built some way from the point the place is
// marked at, where there was dry ground for it (41-castles.js hCastleSpot); else that point itself
function hSiteMid(s) { const K = s.stone ? null : hCastleOf(s); return K ? [K.x, K.y] : [s.x, s.y]; }
// the ink: one picture of the whole country, a pixel to a tile as hCountryMap is, black where nobody of yours has seen and
// clear where they have, its edge soft and uneven as a blot's. Every map lays it over the land and under its marks.
//   HINK   v: the count of HFOG it was painted for. was: the squares seen when it was. grain: how unevenly the ink runs
const HINK = { key: '', v: -1, cv: null, g: null, was: null, grain: null };
// (128 by 128, from 0 to 1, and it comes round again at its edges)
function hInkGrain() {
  if (HINK.grain) return HINK.grain; const N = 128, A = new Float32Array(N * N); let lo = 9, hi = -9;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let s = 0; for (const [c, k] of [[16, .3], [8, .4], [4, .3]]) { const n = N / c, fx = x / c, fy = y / c, i = floor(fx), j = floor(fy), u = smooth(fx - i), v = smooth(fy - j), q = (a, b) => hh(a % n, b % n, 600 + c); s += k * lerp(lerp(q(i, j), q(i + 1, j), u), lerp(q(i, j + 1), q(i + 1, j + 1), u), v); }
    A[y * N + x] = s; lo = min(lo, s); hi = max(hi, s);
  }
  for (let o = 0; o < N * N; o++) A[o] = (A[o] - lo) / (hi - lo); return HINK.grain = A;
}
// the squares i0 to i1, j0 to j1 painted, both ends with them. A square that has been seen is worth how much of what lies
// round it has been (two squares each way, the near ones counting most: 1, if all of it); one that has not is worth .1, so
// little that no part of it is ever thinned by its neighbours. That runs on smoothly from square to square, and the ink is
// whole where it falls to .6, or sooner, by the grain: its edge wanders half a square to one and a half in over what has
// been seen, and so never lies along the squares
function hInkPaint(i0, i1, j0, j1) {
  const F = HFOG, B = F.bits, cw = F.cw, ch = F.ch, I = BALANCE_CONFIG.map.ink, K = [1, 4, 6, 4, 1], N = hInkGrain(), nw = i1 - i0 + 3, V = new Float32Array(nw * (j1 - j0 + 3)), at = (i, j) => B[clamp(j, 0, ch - 1) * cw + clamp(i, 0, cw - 1)];
  for (let j = j0 - 1, o = 0; j <= j1 + 1; j++) for (let i = i0 - 1; i <= i1 + 1; i++, o++) {
    if (!at(i, j)) { V[o] = .1; continue; }
    let s = 0; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (at(i + x, j + y)) s += K[x + 2] * K[y + 2]; V[o] = s / 256;
  }
  const w = (i1 - i0 + 1) * 4, h = (j1 - j0 + 1) * 4, img = HINK.g.createImageData(w, h), d = img.data, [r, g, b] = I.col;
  for (let y = 0, o = 0; y < h; y++) {
    const fy = (y + .5) / 4 + .5, j = floor(fy), v = fy - j, gy = ((j0 * 4 + y) & 127) * 128;
    for (let x = 0; x < w; x++, o += 4) {
      const fx = (x + .5) / 4 + .5, i = floor(fx), u = fx - i, q = j * nw + i, s = lerp(lerp(V[q], V[q + 1], u), lerp(V[q + nw], V[q + nw + 1], u), v);
      d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = round(255 * (1 - smooth((s - .6 - I.creep * N[gy + ((i0 * 4 + x) & 127)]) / I.soft)));
    }
  }
  HINK.g.putImageData(img, i0 * 4, j0 * 4);
}
// the picture made up to date: black all over for a new country, and from then on painted only about the squares that have
// been seen since the last look, a small box to each patch of them (one box about them all would be nearly the whole country
// whenever two people far apart each saw something new)
function hInkFresh() {
  const F = HFOG, I = HINK, B = F.bits, cw = F.cw, ch = F.ch; if (I.v === F.v) return; I.v = F.v;
  if (!I.cv || I.key !== F.key || I.cv.width !== cw * 4 || I.cv.height !== ch * 4) { const m = mk(cw * 4, ch * 4); I.cv = m[0]; I.g = m[1]; I.key = F.key; I.was = new Uint8Array(cw * ch); I.g.fillStyle = rgb(BALANCE_CONFIG.map.ink.col); I.g.fillRect(0, 0, cw * 4, ch * 4); }
  const W = I.was, L = [];
  for (let o = 0, n = cw * ch; o < n; o++) if (B[o] !== W[o]) { const i = o % cw, j = (o - i) / cw, q = L.find(q => i >= q[0] - 8 && i <= q[1] + 8 && j <= q[3] + 8); if (q) { q[0] = min(q[0], i); q[1] = max(q[1], i); q[3] = j; } else L.push([i, i, j, j]); }
  W.set(B); for (const q of L) hInkPaint(max(0, q[0] - 3), min(cw - 1, q[1] + 3), max(0, q[2] - 3), min(ch - 1, q[3] + 3));   // (3: as far as a square's being seen reaches in the painting)
}
// the ink over a map: the box of the screen the map fills, and, in tiles, the part of the country it shows (all of it, if
// that is not said)
function hInkDraw(c, x, y, w, h, sx = 0, sy = 0, sw = HC.tw, sh = HC.th) {
  if (!hFogOn()) { c.fillStyle = rgb(BALANCE_CONFIG.map.ink.col); c.fillRect(x, y, w, h); return; }
  hInkFresh(); const a = c.globalAlpha, sm = c.imageSmoothingEnabled;
  c.globalAlpha = hTech('maps') ? BALANCE_CONFIG.map.ink.thin : 1; c.imageSmoothingEnabled = w !== sw; c.drawImage(HINK.cv, sx, sy, sw, sh, x, y, w, h); c.globalAlpha = a; c.imageSmoothingEnabled = sm;
}
