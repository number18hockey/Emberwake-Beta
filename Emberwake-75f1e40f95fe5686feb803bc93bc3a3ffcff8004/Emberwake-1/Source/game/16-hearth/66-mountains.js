// ============================================================
//  THE HEARTH: the mountains.
//  Where the country is bare rock, mountains stand. Every stretch of rock that hangs together is one mountain, or a few
//  great ones growing out of one another: the further in from its edge the rock lies, the higher it stands. A small crag is
//  a small crag; a wide one goes up past the top of the screen, and what is behind it cannot be seen. No rock lies flat.
//    how high     hMtnMake, once for a country: how far in from the rock's edge each tile lies (d); the summits, the
//                 greatest first, where it lies furthest in, each with lower ones at its shoulders; and how high the rock
//                 may stand at all (cap), so that it never rises over a road, a place, a stronghold and its village or the
//                 town to the north of it: there it is lower, a pass
//    its shape    hMtnAt, the height of a point: that of the highest summit near it, each a steep hill of ridges and
//                 gullies, and between the summits a broken slope. Its edge is the edge the ground is painted with
//    its picture  hMtnPaint, once: a picture sixteen pixels wide for each run of rock from north to south (a column of
//                 tiles). Each column of pixels is gone up from the foot, northward: what rises over all that has been
//                 painted is seen, the rest is hidden behind it. Then the dark lines, the light on the crests, the snow
//    drawn        hMtnList, hMtnDraw: each picture where its foot is (the rock's southern edge), among everything else that
//                 stands (14-view.js). Nobody stands on rock, so all to the north is behind it, all to the south before it
//    behind it    what of a mountain stands over the land behind it thins out about the warden for as long as they are there
//                 (its body, over rock, stays whole), and whoever fights there is seen through it, faintly, as through
//                 leaves (74-sight.js). A deer or a farmer there is not
//  All of that is how rock is shown in any world, an old one too, and moves nothing in it.
//    where it is  hMassesMake: in a country of the fourth kind, a new world's, rock lies in a few ranges of great masses
//  The numbers: BALANCE_CONFIG.mountains, and for where it lies BALANCE_CONFIG.world.masses
// ============================================================
// k: the tiles it was worked out for. d, cap, on, cut: a number for each tile (on: 1, rock; cut: 1, rock that was cleared
// away for a stronghold). S: the places. col: for each column of tiles its runs of rock, { i: the column; m: the mountain it
// is of; n, y: its northern and its southern edge, t: the highest it may reach; cv, top: its picture and where that begins;
// use: the frame it was last drawn }, all in the country's own pixels. own, oth: how many pixels each tile of rock is from
// land that its own mountain can stand over, and from land that any can. all, px: the runs with a picture, and how many
// pixels that is. f: the frame. eye: whom the rock thins out about (the warden; the pointer), and how far (k); ot: when that was
// last worked out. h, e: what hMtnAt found (the height; how far inside the rock's edge, under 0 outside it)
const HMTN = { k: null, d: null, cap: null, on: null, cut: null, own: null, oth: null, S: [], col: [], all: [], px: 0, f: 0, eye: [{ x: 0, y: 0, k: 0 }, { x: 0, y: 0, k: 0 }], ot: 0, sx: 0, sy: 0, h: 0, e: 0, H: null, E: null, tn: null, gy: null };
const HMTN_RK = ['#211e29', '#322e3a', '#474350', '#5a5663', '#6f6b77', '#86828c', '#9f9aa2', '#b8b3b7'].map(hRgb), HMTN_SN = ['#8595ad', '#a9b7cc', '#c9d4e3', '#e4eaf3', '#fafcfe'].map(hRgb);
const hMtnK = () => BALANCE_CONFIG.mountains;
// how high rock would stand so far in from its edge: steeper the further in, so that a top is sharp
const hMtnTall = d => { const L = hMtnK().lean; return d * (L[0] + L[1] * d); };
// a number of the tiles, read between their middles
function hMtnTile(F, x, y) { const tw = HC.tw, u = clamp(x / 16 - .5, 0, tw - 1.001), v = clamp(y / 16 - .5, 0, HC.th - 1.001), i = u | 0, j = v | 0, fx = u - i, o = j * tw + i; return (F[o] * (1 - fx) + F[o + 1] * fx) * (1 - v + j) + (F[o + tw] * (1 - fx) + F[o + tw + 1] * fx) * (v - j); }
// how many pixels inside bare rock a point lies (under 0: outside it), as the ground is painted (10-country.js hRockPx).
// S: the places that might be near
function hMtnIn(x, y, S) {
  const C = HC, f = C.fh, LW = C.tw + 1, i = clamp(x >> 4, 0, C.tw - 1), j = clamp(y >> 4, 0, C.th - 1), u = clamp(x / 16 - i, 0, 1), v = clamp(y / 16 - j, 0, 1), o = j * LW + i, a = f[o], b = f[o + 1], c = f[o + LW], d = f[o + LW + 1];
  const h = (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v, gx = (b - a) * (1 - v) + (d - c) * v, gy = (c - a) * (1 - u) + (d - b) * u;
  let e = min((h - HROCK) * 16 / max(.03, sqrt(gx * gx + gy * gy)), (hMapAt(C.rd, x, y) - 178) / 5, (hMapAt(C.wt, x, y) - 156) / 5, (HPOOL - .1 - hFm(x, y)) * 60);
  for (const s of S) e = min(e, hypot(x + C.x0 - s.x, y + C.y0 - s.y) - s.r); return e;
}

// ---------------- how high ----------------
// a country's mountains worked out, the first time any of it is drawn
function hMtnMake() {
  const C = HC, T = HMTN, M = hMtnK(); if (T.k === C.k) return; T.k = C.k; for (const r of T.all) r.cv = null; T.all.length = 0; T.px = 0;
  const tw = C.tw, th = C.th, n = tw * th, d = T.d = new Float32Array(n), cap = T.cap = new Float32Array(n), on = T.on = new Uint8Array(n), cut = T.cut = new Uint8Array(n), K = new Uint8Array(n), by = new Uint8Array(n), mid = hMid(), S = T.S = C.wildG ? C.sites.concat(C.wildG) : C.sites, R = [];
  const box = (A, x0, y0, x1, y1, t) => { for (let j = max(0, floor((y0 - C.y0) / 16)); j <= min(th - 1, floor((y1 - C.y0) / 16)); j++) for (let i = max(0, floor((x0 - C.x0) / 16)); i <= min(tw - 1, floor((x1 - C.x0) / 16)); i++) if (!t || t(C.x0 + i * 16 + 8, C.y0 + j * 16 + 8)) A[j * tw + i] = 1; };
  const ring = (A, L, m) => { for (const s of L || []) { const r = (s.r || 30) + m; box(A, s.x - r, s.y - r, s.x + r, s.y + r, (x, y) => (x - s.x) * (x - s.x) + (y - s.y) * (y - s.y) < r * r); } };
  // K: the land no mountain may hide: roads, bridges and trails, every place, the strongholds and the villages beside
  // them (whether or not any of a village stands yet: 96-hamlets.js), and the town. (Not the rock that lies among all that)
  ring(by, S, 26); ring(K, S, 14); ring(K, C.wild, 8); ring(K, C.sanct && C.sanct.list, 8); ring(K, C.way && C.way.stones, 8); ring(K, C.way && C.way.spots, 8); box(K, mid - 900, HPLAN.top, mid + 900, HPLAN.bot); box(K, mid - 760, 184 - 490, mid + 760, 184 + 490);   // (the last: all that the town may come to hold north and south of its road, 47-land.js)
  for (const id in C.castles || {}) { const Q = C.castles[id], b = hHamPlan(C.sites[id], Q).box; box(K, Q.x0 - 24, Q.yN - 40, Q.x1 + 24, Q.yS + 60); if (b[2] > b[0]) box(K, b[0], b[1], b[2], b[3]); }
  for (let o = 0, j = 0; j < th; j++) for (let i = 0; i < tw; i++, o++) {
    const k = C.k[o], x = i * 16 + 8, y = j * 16 + 8; if (k === HK.road || k === HK.bridge || (C.tk0 && C.tk0[o]) || hMapAt(C.rd, x, y) < 168) K[o] = 1;
    if (k === HK.rock) { on[o] = 1; R.push(o); } else if (k === HK.grass && hFh(x, y) > HROCK && hMtnIn(x, y, by[o] ? S : []) > 0) cut[o] = 1;
  }
  // (each tile of rock made no more than a neighbour of rock and the step between the two: there and back across the country)
  const relax = (F, a) => {
    const b = a * 1.414, at = (o, p, s) => { if (on[p] && F[p] + s < F[o]) F[o] = F[p] + s; };
    for (const o of R) { const i = o % tw; if (i) at(o, o - 1, a); if (o >= tw) { at(o, o - tw, a); if (i) at(o, o - tw - 1, b); if (i < tw - 1) at(o, o - tw + 1, b); } }
    for (let q = R.length - 1; q >= 0; q--) { const o = R[q], i = o % tw; if (i < tw - 1) at(o, o + 1, a); if (o < n - tw) { at(o, o + tw, a); if (i < tw - 1) at(o, o + tw + 1, b); if (i) at(o, o + tw - 1, b); } }
  };
  // how far in: rock goes on past the country's edge, but for its southern one, where a mountain has to have a foot
  const out = o => o >= 0 && o < n && !on[o];
  for (const o of R) { const i = o % tw; d[o] = o >= n - tw ? 8 : (i && out(o - 1)) || (i < tw - 1 && out(o + 1)) || out(o - tw) || out(o + tw) ? clamp(hMtnIn(i * 16 + 8, floor(o / tw) * 16 + 8, by[o] ? S : []), 1, 16) : 1e5; } relax(d, 16);
  // how high it may stand: a point so far south of ground that is to be seen, and less high than that, does not hide it.
  // Beside such ground the skyline comes down to it as steeply as side
  for (let i = 0; i < tw; i++) { let l = -1e5; for (let j = 0, o = i; j < th; j++, o += tw) if (on[o]) cap[o] = max(0, (j - l) * 16 - 8 - M.off) * M.back; else if (K[o]) l = j; } relax(cap, M.side * 16);
  // the mountains: rock that hangs together. g: how much higher one stands for being wide as well as deep
  const lab = new Uint16Array(n), A = [], st = [], V = new Float32Array(n), top = [], arm = [];
  for (const o of R) {
    if (lab[o]) continue; const m = { n: 0, d: 0, g: 1, H: 0, S: [] }; A.push(m); st.push(o); lab[o] = A.length;
    while (st.length) { const p = st.pop(), x = p % tw; m.n++; if (d[p] > m.d) m.d = d[p]; for (const q of [x ? p - 1 : -1, x < tw - 1 ? p + 1 : -1, p - tw, p + tw]) if (q >= 0 && q < n && on[q] && !lab[q]) { lab[q] = A.length; st.push(q); } }
    m.g = clamp((1.25 * m.d + .95 * sqrt(m.n * 256 / PI)) / hMtnTall(m.d), 1, M.more);
  }
  // the summits: wherever the rock would stand higher than all about it, the highest first, none within spread of one
  // that is there already, and none (but a mountain's first) where a road or a place holds it down. Then, where rock lies
  // deep but far from all of those, in the long arm of a mass, one there as well
  const free = o => min(M.top, hMtnTall(d[o]) * A[lab[o] - 1].g); for (const o of R) V[o] = min(free(o), cap[o]) + d[o] * .001;   // (and where two stand the same, the one further in)
  for (const o of R) { const v = V[o], i = o % tw, j = floor(o / tw); if (v < 26) continue; let ok = true; for (let y = max(0, j - 1); ok && y <= min(th - 1, j + 1); y++) for (let x = max(0, i - 1); x <= min(tw - 1, i + 1); x++) if (V[y * tw + x] > v) { ok = false; break; } if (ok) top.push(o); else if (d[o] >= M.shoulder) arm.push(o); }
  const high = (a, b) => V[b] - V[a] || a - b; top.sort(high); arm.sort(high);
  for (const o of top.concat(arm)) {
    const m = A[lab[o] - 1], x = (o % tw) * 16 + 8, y = floor(o / tw) * 16 + 8, one = !m.S.length; if (!one && (V[o] < free(o) * .6 || m.S.some(s => !s.of && hypot(s.x - x, s.y - y) < M.spread * max(s.w, d[o], 40)))) continue;
    const h = V[o] * (one ? 1 : .8 + .2 * hh(x, y, 71)), w = max(20, min(d[o], h / 1.5)); m.S.push({ x, y, h, w, r: w * M.reach, tb: null, of: 0 }); m.H = max(m.H, h);
    // (its shoulders: one to the south-west, one to the south-east, one behind it, where there is rock for them)
    if (w >= M.shoulder && V[o] > free(o) * .75) for (let q = 0; q < 3; q++) {
      const a = [2.45, .65, -1.6][q] + (hh(x, y, 80 + q) - .5) * .9, e = w * (.5 + .3 * hh(x, y, 84 + q)), X = round(x + cos(a) * e), Y = round(y + sin(a) * e), p = (Y >> 4) * tw + (X >> 4); if (X < 0 || Y < 0 || X >= C.W || Y >= C.H || lab[p] !== lab[o]) continue;
      const hs = min(h * (.58 + .24 * hh(x, y, 88 + q)), cap[p], d[p] * M.steep * .95), ws = w * (.42 + .2 * hh(x, y, 92 + q)); if (hs >= h * .4) m.S.push({ x: X, y: Y, h: hs, w: ws, r: ws * M.reach, tb: null, of: 1 });
    }
  }
  T.col = []; for (let i = 0; i < tw; i++) { const L = []; T.col.push(L); for (let j = 0; j < th; j++) { let o = j * tw + i, t = 1e9; if (!on[o]) continue; const j0 = j, m = A[lab[o] - 1]; for (; j < th && on[o]; j++, o += tw) t = min(t, j * 16 - min(M.top, d[o] * M.steep, cap[o])); L.push({ i, m, n: j0 * 16, y: j * 16, t: floor(t) - 40, cv: null, top: 0, use: 0 }); } }
  // where one thins out about whoever is behind it (hMtnDraw): over land, and over the rock beside that land less and less.
  // over: which mountain, the nearest to the south of it, can stand over each tile
  const over = new Uint16Array(n), own = T.own = new Uint8Array(n).fill(200), oth = T.oth = new Uint8Array(n).fill(200);
  for (const L of T.col) for (const r of L) for (let j = max(0, (r.t + 32) >> 4), o = j * tw + r.i, q = lab[r.n / 16 * tw + r.i]; j < r.n >> 4; j++, o += tw) if (!over[o]) over[o] = q;   // (32: t leaves the painter some room)
  for (const o of R) { const i = o % tw; for (const p of [i ? o - 1 : -1, i < tw - 1 ? o + 1 : -1, o - tw, o + tw]) if (p >= 0 && p < n && !on[p] && over[p]) { oth[o] = 8; if (over[p] === lab[o]) own[o] = 8; } } relax(own, 16); relax(oth, 16);
  for (let o = 0; o < n; o++) if (over[o] && !on[o]) own[o] = 0;   // (and the land that lies behind one is told from the land before it)
}
// the ridges that run down from a summit, one of them toward you: how deep between two of them each of 64 ways off it is
function hMtnSpurs(s) {
  const n = 4 + floor(hh(s.x, s.y, 72) * 2), tb = s.tb = new Float32Array(65), an = [];
  for (let q = 0; q < n; q++) an.push(((PI / 2 + (hh(s.x, s.y, 73) - .5) + (q + (q ? (hh(s.x, s.y, 74 + q) - .5) * .5 : 0)) * TAU / n) % TAU + TAU) % TAU); an.sort((a, b) => a - b);
  for (let q = 0; q <= 64; q++) { let t = q / 64 * TAU, e = n - 1; if (t < an[0]) t += TAU; while (e > 0 && an[e] > t) e--; const a = an[e], b = e < n - 1 ? an[e + 1] : an[0] + TAU, u = (t - a) / (b - a); tb[q] = min(u, 1 - u) * 2 * min(1.2, (b - a) * n / TAU); }
  return tb;
}
const hMtnCrest = v => 1 - abs(v * 2 - 1);   // (soft noise made sharp: 1 along winding lines, a crest, less to either side)
// the height of a point (x, y in the country's pixels) of mountain m, L the summits and S the places near it: into T.h, T.e
function hMtnAt(x, y, m, L, S) {
  const C = HC, T = HMTN, M = hMtnK(), w1 = vnoise(x / 58, y / 58) - .5, w2 = vnoise(x / 19 + 90, y / 19) - .5, X = x + w2 * 14, Y = y + (vnoise(x / 23, y / 37 + 300) - .5) * 16, d = hMtnTile(T.d, X, Y);   // (X, Y: read a little to one side or the other, so that nothing runs as straight as the tiles do)
  T.h = 0; T.e = hMtnTile(T.d, x, y) > 24 ? 9 : min(hMtnIn(x, y, S), (.5 - hMtnTile(T.cut, x, y)) * 16) - 1 - vnoise(x / 9 + 700, y / 9) * 3; if (T.e < -8) return;
  const cap = hMtnTile(T.cap, x, y); let h = min(hMtnTall(d) * m.g * M.skirt * (.65 + .6 * hMtnCrest(vnoise(X / 92 + 77, Y / 120)) + w2 * .12), min(cap, hMtnTile(T.cap, X, Y)) * (.34 + .42 * hMtnCrest(vnoise(X / 96 + 400, Y / 300))));
  for (const s of L) {
    const dx = x - s.x, dy = y - s.y, r = sqrt(dx * dx + dy * dy), t = r / s.r; if (t >= 1) continue;
    const a = (((atan2(dy, dx) + (w1 * .8 + w2 * .3) * min(1, r / 60)) / TAU) % 1 + 1) % 1 * 64, k = a | 0, tb = s.tb || hMtnSpurs(s), u = t * (1 + M.spur * (tb[k] + (tb[k + 1] - tb[k]) * (a - k))), v = u < 1 ? s.h * (1 - u) * (1 - .3 * u) - w2 * 10 : 0; if (v > h) h = v;
  }
  T.h = max(0, min(h, d * M.steep, cap));
}

// ---------------- its picture ----------------
// a run of rock painted, and the pixels it is kept in counted. Its heights are worked out every four pixels and read
// between; tn: for each pixel which way the rock faces there (2: away from the light, to 5: into it) and, times eight, how
// many crests have been passed on the way up to it; gy: how far down the country the point seen there lies
function hMtnPaint(r) {
  const C = HC, T = HMTN, M = hMtnK(), m = r.m, x0 = r.i * 16, yS = min(r.y + 12, C.H), yN = max(0, r.n - 12), ST = 4, nx = 7, ny = ceil((yS - yN) / ST) + 3, top = r.t, hgt = yS - top, W = 18, L = m.S.filter(s => abs(s.x - x0 - 8) < s.r + 14), S = T.S.filter(s => abs(s.x - C.x0 - x0 - 8) < s.r + 30 && s.y - C.y0 > yN - s.r - 30 && s.y - C.y0 < yS + s.r + 30);
  if (!T.H || T.H.length < nx * ny) { T.H = new Float32Array(nx * ny + 1400); T.E = new Float32Array(nx * ny + 1400); } if (!T.tn || T.tn.length < W * hgt) { T.tn = new Uint8Array(W * hgt + 9000); T.gy = new Int32Array(W * hgt + 9000); }
  const hb = T.H, eb = T.E, tn = T.tn, gy = T.gy; tn.fill(0, 0, W * hgt); gy.fill(-1e5, 0, W * hgt); let hi = yS;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { hMtnAt(x0 + (i - 1) * ST, yS - (j - 1) * ST, m, L, S); hb[j * nx + i] = T.h; eb[j * nx + i] = T.e; }
  // up each column of pixels from the foot (and up one to either side, so that the lines run on into the next picture)
  for (let c = 0; c < W; c++) {
    const u = (c - 1) / ST + 1, i = u | 0, fx = u - i, q = 1 - fx; let up = 1e9, lay = 0, hid = 0, n = yN;
    const inside = y => { const v = (yS - y) / ST + 1, j = v | 0, fy = v - j, o = j * nx + i, p = o + nx; return (eb[o] * q + eb[o + 1] * fx) * (1 - fy) + (eb[p] * q + eb[p + 1] * fx) * fy >= 0; }; while (n < yS && !inside(n)) n++;   // (n: the rock's northern edge in this column)
    for (let y = yS - 1; y >= n; y--) {
      if (!inside(y)) continue; const v = (yS - y) / ST + 1, j = v | 0, fy = v - j, z = 1 - fy, o = j * nx + i, p = o + nx;
      const a = hb[o], b = hb[o + 1], d = hb[p], e = hb[p + 1], h = (a * q + b * fx) * z + (d * q + e * fx) * fy + min(M.foot, (y - n) * .8 + 2), row = max(top, floor(y - h)); if (up > 1e8) up = y + 1;
      if (row >= up) { if (row - up > hid) hid = row - up; continue; } if (hid > 1) lay += 8; hid = 0;   // (behind what is painted already; and up again from behind it, a crest passed)
      const sx = ((b - a) * z + (e - d) * fy) / ST, sy = ((d - a) * q + (e - b) * fx) / ST, br = sx / (sqrt(sx * sx + sy * sy) + .35), t = (br > .42 ? 5 : br > .06 ? 4 : br > -.36 ? 3 : 2) + (lay & 248);   // (the light comes from the west)
      for (let w = (up - 1 - top) * W + c, w1 = (row - top) * W + c; w >= w1; w -= W) { tn[w] = t; gy[w] = y; } up = row;
    }
    if (up < hi) hi = up;
  }
  // the finish: a dark line where one height ends against what is behind it or against the land; light along the crests and
  // dark down the gullies; darker, unevenly, toward the foot; and snow, in tongues, on the heights of a high one
  const H = max(1, yS - hi), p = mk(16, H), img = p[1].createImageData(16, H), a = img.data, warm = m.H > M.snow[0] ? m.H * M.snow[1] : 1e9, cold = m.H * M.snow[2], frost = yN < HREG.h + 210, far = (v, Y, l) => gy[v] < -9e4 || (Y - gy[v] > 7 && tn[v] >> 3 > l);   // (frost: it may reach into the cold, 66-lands.js hColdPx)
  for (let q = hi - top, o = 0; q < hgt; q++) for (let c = 1; c <= 16; c++, o += 4) {
    const w = q * W + c, tv = tn[w]; if (!tv) continue; const Y = gy[w], l = tv >> 3, y = q + top, x = x0 + c - 1, h = Y - y, n = hh(x, y, 23); let t = tv & 7, k = HMTN_RK[0];
    if (!(q === 0 || far(w - 1, Y, l) || far(w + 1, Y, l) || far(w - W, Y, l))) {
      const ck = frost ? hColdPx(x, Y) : 0, line = ck > 0 ? lerp(min(warm, m.H * .9), cold, ck) : warm;
      if (h > line - 55 && h > line + (vnoise(x / 11 + 50, Y / 9) - .5) * 84 + (vnoise(x / 4, Y / 7 + 80) - .5) * 26 + (t < 3 ? 16 : 0)) k = HMTN_SN[min(4, (t > 4 ? 4 : t - 1) + (n > .97 ? 1 : 0))];
      else {
        const rt = tn[w + 1] & 7; if (t > 3 && rt && rt < 4) t++; else if (t < 4 && rt > 3) t--; if (t > 3 && q > 1 && far(w - 2 * W, Y, l)) t++;
        if (n > .985) t++; else if (n < .02) t--; if (h < 34 && hh(x, y, 24) < (34 - h) / 46) t--; k = HMTN_RK[h < 3 ? 1 : clamp(t, 1, 7)];
      }
    }
    a[o] = k[0]; a[o + 1] = k[1]; a[o + 2] = k[2]; a[o + 3] = 255;
  }
  p[1].putImageData(img, 0, 0); r.cv = p[0]; r.top = hi; r.use = T.f; T.all.push(r); T.px += 16 * H;
}

// ---------------- among everything that stands ----------------
// whether rock stands in front of a point of the world, and over it
function hMtnHides(x, y) { const C = HC, lx = x - C.x0, ly = y - C.y0; for (const e of [-5, 5]) for (const r of HMTN.col[clamp((lx + e) >> 4, 0, C.tw - 1)]) if (r.cv && r.n > ly - 6 && r.top < ly - 5) return true; return false; }
// whom the rock thins out about, this frame, and how far: the warden, and, in the view from above or with a building in
// hand, the pointer. Toward open while it hides the spot, back when it no longer does
function hMtnEyes() {
  const T = HMTN, u = HU.cmd, dt = clamp(HU.t - T.ot, 0, 6) / hMtnK().ease; T.ot = HU.t;
  const see = (e, x, y, on) => { if (on) { e.x = x; e.y = y; } e.k = clamp(e.k + (on && hMtnHides(x, y) ? dt : -dt), 0, 1); };
  see(T.eye[0], u ? u.x : 0, u ? u.y : 0, u && !u.hid && !u.dead); see(T.eye[1], TOWN.mx, TOWN.my, TOWN.cmdv || TOWN.place);
}
// the pictures in view, each by where its foot is (14-view.js). One is put just before the band of ground its foot is on,
// so that a quiet band of trees before it is still one picture (98-strips.js; the tufts of grass do the same, 67-nature.js).
// One not painted yet is painted now; then, for as long as the frame can spare, those just out of sight
function hMtnList(list, x0, x1, y0, y1) {
  const C = HC, T = HMTN, M = hMtnK(), most = (mobileDevice ? M.phone : M.keep) * 1e6; if (!C.k) return; hMtnMake(); T.f++; hMtnEyes();
  // (no more kept than keep asks for, the longest undrawn let go first; never one the last frame drew)
  if (T.px > most) { T.all.sort((p, q) => q.use - p.use); while (T.px > most * .8 && T.all[T.all.length - 1].use < T.f - 1) { const z = T.all.pop(); T.px -= 16 * z.cv.height; z.cv = null; } }
  // (at a zoom that is neither whole nor a half they are moved with the ground, so that each begins on a whole pixel of the
  // screen, and is a whole number of them across: 10-country.js hGroundDraw)
  const Z = TOWN.z || 1, off = (Z * 2) % 1 !== 0; T.sx = off ? round((C.x0 - TOWN.vl) * Z) / Z - (C.x0 - TOWN.vl) : 0; T.sy = off ? round((C.y0 - TOWN.vt) * Z) / Z - (C.y0 - TOWN.vt) : 0;
  const BH = BALANCE_CONFIG.perf.strip.h, i0 = floor((x0 - C.x0) / 16), i1 = floor((x1 - C.x0) / 16), t0 = G.manual ? 0 : performance.now(); let n = 0, seen = 0;
  // (a column's, in view, or m pixels above and below it as well and only painted. false: no more time for painting)
  const each = (i, m) => {
    if (i < 0 || i >= C.tw) return true;
    for (const r of T.col[i]) {
      if (C.y0 + r.y <= y0 - m || C.y0 + (r.cv ? r.top : r.t) >= y1 + m) continue;
      if (!r.cv) { if (t0 ? performance.now() - t0 > (m ? M.ms : M.most) : m && n >= M.count) { if (m) return false; continue; } n++; hMtnPaint(r); }   // (no time left for one in view: it waits, but those of its column that are painted already are drawn)
      if (!m) { r.use = T.f; seen += 16 * r.cv.height; list.push([C.y0 + floor((r.y - 1) / BH) * BH - 2e-6, 7, r]); }
    } return true;
  };
  for (let i = i0; i <= i1; i++) each(i, 0); if (T.px > most || seen > most * .6) return;   // (a view so wide that those out of sight would not be kept with it: they would be painted, let go and painted again without end)
  for (let i = i0; i <= i1; i++) if (!each(i, M.early)) return; for (let e = 1; e <= M.ahead; e++) if (!each(i0 - e, M.early) || !each(i1 + e, M.early)) return;
}
function hMtnDraw(c, r) {
  const C = HC, T = HMTN, M = hMtnK(), X = C.x0 + r.i * 16, Y = C.y0 + r.top, f = C.y0 + r.y, y0 = max(r.top, floor((TOWN.vt - C.y0) / 16) * 16), y1 = min(r.top + r.cv.height, ceil(TOWN.vt + TOWN.vh - C.y0));   // (y0, y1: its rows in view)
  const lot = HSIGHT.lots.length && hCanopyLot(X - 8, X + 24, Y, f) ? M.thin : 1;   // (nor does it hide a building of yours that has come to stand behind it)
  const thin = x => { let a = lot; for (const e of T.eye) if (e.k > 0 && f > e.y) a = min(a, 1 - (1 - M.thin) * e.k * (1 - hSm(M.near, M.far, abs(x - e.x))) * (1 - hSm(M.under[0], M.under[1], Y - e.y))); return a; }, a = thin(X + 8);
  HSIGHT.tall.push([X, Y, 16, f - Y, f, a, 0, 1]);   // (the last, 1: rock, not leaves. 74-sight.js hSightCover)
  if (a > .995) { c.drawImage(r.cv, X + T.sx, Y + T.sy); return; }
  // (what of it stands over the land behind it thins out. Over rock, its own or another's, where nobody can be, it is whole
  // again within three tiles of that land, whichever way: half a tile at a time, across as well as down, each easing into
  // the next; or a tile at a zoom that is neither whole nor a half, so that there too each part begins on a whole pixel of
  // the screen)
  const st = (TOWN.z * 2) % 1 ? 16 : 8, by = (i, j) => { const o = clamp(j, 0, r.y / 16 - 1) * C.tw + clamp(i, 0, C.tw - 1); return T.on[o] ? min(1, (j * 16 < r.n ? T.oth : T.own)[o] / 48) : j * 16 >= r.n && T.own[o] ? 1 : 0; };   // (the last: land beside its rock that lies before it, not behind)
  for (let s = 0; s < 16; s += st) {
    const al = st > 8 ? a : thin(X + s + 4), i = r.i + (s ? 1 : -1), row = st > 8 ? j => by(r.i, j) : j => by(r.i, j) * .75 + by(i, j) * .25; let q = y0, was = 0;
    const part = to => { if (to > q) { c.globalAlpha = was; c.drawImage(r.cv, s, q - r.top, st, to - q, X + s + T.sx, C.y0 + q + T.sy, st, to - q); q = to; } };
    for (let y = floor(y0 / st) * st; y < y1; y += st) { const j = floor(y / 16), k = lerp(al, 1, st > 8 ? row(j) : row(j) * .75 + row(y & 8 ? j + 1 : j - 1) * .25); if (k !== was) { part(y); was = k; } } part(y1);
  }
  c.globalAlpha = 1;
}
// the pictures a view would take in, painted ahead of it with its ground (82-camera.js hCamWarm): `most` squares of ground
// at once at most, and a few of these to each. Whether all are ready
{ const f0 = hCamWarm; hCamWarm = function (x, y, vw, vh, most) {
  const ok = f0.apply(this, arguments), C = HC, T = HMTN; if (!C.k) return ok; hMtnMake(); let left = most * hMtnK().warm, all = true; const x0 = x - vw / 2 - C.x0, x1 = x0 + vw, y0 = y - vh / 2 - C.y0, y1 = y0 + vh;
  for (let i = max(0, floor(x0 / 16)); i <= min(C.tw - 1, floor(x1 / 16)); i++) for (const r of T.col[i]) { if (r.y <= y0 || (r.cv ? r.top : r.t) >= y1) continue; if (!r.cv) { if (left <= 0) { all = false; continue; } left--; hMtnPaint(r); } r.use = T.f; }
  return ok && all;
}; }

// ---------------- where it lies ----------------
// The rock of a country of the fourth kind (HC.cv 4: a world begun from then on; the older ones keep the rock they have,
// thin ridges and all: 10-country.js hCountryShape). It lies in a few ranges, each of one to four great masses grown into
// one another on any side, and each of those a broad middle with its shoulders, its edge running out in spurs and back in
// bays: one range in every region of crag, a smaller one here and there on the moors and in the ash past the first ring, and
// no other rock anywhere. None lies across a river, and none near the town. The roads and the places are laid out after
// them, and go round, or through by a pass. (10-country.js hCountryMake asks, once the rivers are there and before the
// roads. A hand of its own, so that nothing else has moved. LW: the lattice's width)
// C.masses: { x, y: its middle, in the country's own pixels, r: how far it reaches to either side of that, c: how far its
// middle part does }
function hMassesMake(LW) {
  const C = HC, Q = BALANCE_CONFIG.world.masses, R = mulberry32((SEED ^ 0x4d415353) | 0), fh = C.fh, fm = C.fm, mx = C.W / 2, my = C.H / 2, some = q => q[0] + R() * (q[1] - q[0]), sd = [0, 0, 0, 0].map(() => R() * 900), W = (Q.wave[0] + Q.wave[1]) / 2, PX = new Float32Array(fh.length).fill(1e9), PY = new Float32Array(fh.length); C.masses = [];   // (PX, PY: how far the edge is pushed about at each corner of a tile, worked out where it is asked for)
  for (let o = 0; o < fh.length; o++) if (fh[o] > .8) fh[o] = .8 + (fh[o] - .8) * .1;   // (the high ground the land has already is let down to under where rock begins)
  const wet = (x, y, r) => C.rivers.some(P => P.some(p => { const dx = p[0] - C.x0 - x, dy = (p[1] - C.y0 - y) * Q.flat; return dx * dx + dy * dy < r * r; }));
  const wob = (i, j, k) => (fbm(i * .045 + sd[k], j * .045, 2) - .5) * Q.wave[0] + (fbm(i * .13, j * .13 + sd[k + 1], 2) - .5) * Q.wave[1];   // (never more than W)
  for (const reg of C.regs) {
    const crag = reg.bio === 'crag', L = []; if (reg.home || !Q.many[reg.bio] || !(crag || (reg.ring > 1 && R() < Q.some[reg.bio]))) continue;   // (L: the masses of this range)
    for (let left = 1 + floor(R() * Q.many[reg.bio]); left > 0; left--) {
      // (its middle: the first of a range in one of the region's quarters, so that the rest of the region is open; the next
      // on some side of one that is there already, and grown into it. Where a river or another range leaves no room for one so
      // great, a smaller one, or none)
      const r0 = some(crag ? Q.r : Q.small); let at = null;
      for (let k = 0; k < 60 && !at; k++) {
        const r = r0 * (1 - k / 110), b = L.length ? L[floor(R() * L.length)] : null, a = R() * TAU, d = b ? (b.c + r) * some(Q.join) : 0;
        const x = b ? b.x + cos(a) * d : reg.x - C.x0 + HREG.w * (R() < .5 ? some(Q.at) : 1 - some(Q.at)), y = b ? b.y + sin(a) * d / Q.flat : reg.y - C.y0 + HREG.h * (R() < .5 ? some(Q.at) : 1 - some(Q.at));
        if (x < 0 || y < 0 || x > C.W || y > C.H || hypot(x - mx, y - my) <= Q.home + r || wet(x, y, r + Q.bank)) continue;
        if (!C.masses.some(m => { const e = hypot(m.x - x, (m.y - y) * Q.flat); return L.includes(m) ? e < (m.c + r) * Q.join[0] : e < m.r + r * 1.8 + Q.way; })) at = [x, y, r];
      }
      if (!at) break;
      // (each a soft ball, half as wide again as its own reach; the balls add up where they meet, and it is rock wherever they
      // come to more than one alone does at its reach, .309)
      const [x, y, r] = at, B = [at], side = R() < .5 ? 0 : PI, n = 2 + floor(R() * (Q.arms - 1)); let far = r;   // (the first two shoulders one to either side, the rest wherever)
      for (let q = 0; q < n; q++) { const a = q < 2 ? side + q * PI + (R() - .5) * 1.7 : R() * TAU, d = r * some(Q.out), s = r * some(Q.arm), X = x + cos(a) * d, Y = y + sin(a) * d * .7; if (wet(X, Y, s + Q.bank)) continue; B.push([X, Y, s]); far = max(far, d + s); }
      // (l: how far the mountain will stand over a spot behind it. That ground is made a little high, not so high as rock: the
      // roads and the places keep off high ground, so few come to lie where they would hold the mountain down)
      const w = far * 1.5 + W;
      for (let i = max(0, floor((x - w) / 16)); i <= min(LW - 1, ceil((x + w) / 16)); i++) for (let j = min(C.th, ceil((y + w) / 16)), l = 0; j >= max(0, floor((y - w - 400) / 16)); j--) {
        const o = j * LW + i, px = i * 16, py = j * 16; let p = 0;
        if (B.some(b => abs(px - b[0]) < b[2] * 1.5 + W && abs(py - b[1]) < b[2] * 1.5 / Q.flat + W)) { if (PX[o] > 1e8) { PX[o] = wob(i, j, 0); PY[o] = wob(i, j, 2); } const X = px + PX[o], Y = py + PY[o]; for (const b of B) { const dx = X - b[0], dy = (Y - b[1]) * Q.flat, t = (dx * dx + dy * dy) / (b[2] * b[2] * 2.25); if (t < 1) p += (1 - t) * (1 - t); } }
        l = max(l - 16, min(560, (p - .309) * 800)); if (l > 0) fh[o] = max(fh[o], Q.behind); if (p > 0) fh[o] = max(fh[o], HROCK + (p - .309) * 3); if (p > .2) fm[o] = min(fm[o], .5);   // (and no pool or bog on it)
      }
      const m = { x: round(x), y: round(y), r: round(far), c: round(r) }; C.masses.push(m); L.push(m);
    }
  }
}
