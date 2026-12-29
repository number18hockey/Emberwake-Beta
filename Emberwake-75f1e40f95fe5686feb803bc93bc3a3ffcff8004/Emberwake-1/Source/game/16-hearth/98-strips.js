// ============================================================
//  (7.7) THE STANDING COUNTRY, A STRIP AT A TIME
//  The trees, stones and brush of the country (hThings: 10-country.js) were drawn one by one, back to front, every
//  frame: some nine hundred copies at 1280x720 in a wood. Here they are kept as strips: all that stands on a band of
//  ground perf.strip.h pixels deep, across the view and a little more, painted once in the order it would be drawn in.
//  Where nothing else stands on a band and no treetop of it is cut away or growing back (74-sight.js), the strip is
//  drawn in place of its things: the picture is what drawing them one by one gives (to a rounding of the soft shadows).
//  Where someone does stand on it, or a tree is fading, only that stretch of the band, from side to side, is drawn one
//  by one (clipped to the stretch, in their order with whoever stands there) and the strip is drawn either side of it.
//  A band holding something whose reach is not known (a building, a ram) is drawn one by one, all of it, as before.
//  A strip is painted with every tree and plant on it leaning as the wind has its band (67-sway.js), and painted again
//  when the wind has moved on: a few of them a frame, the longest waiting first. What is drawn one by one beside a
//  strip leans as that strip was painted, so the two always meet.
//    hStripsMark   the frame's sorted list: each band's plan (14-view.js)
//    hStripDraw    a whole strip onto the view        hStripOpen, hStripShut   a band drawn in part
//  The numbers: BALANCE_CONFIG.perf.strip
// ============================================================
// m: the strips, by band. f: the frame. left: how many more may be painted this frame. on, part, one: how many bands this
// frame were drawn as whole strips, in part, and one by one (for the tests). vx0, vx1: the view's own span across.
// plans: the bands drawn in part this frame, in order: { i, j: their entries in the list; S; a, b: the stretch }
// stale: the strips drawn this frame that the wind has moved on from
const HSTRIP = { m: new Map(), f: 0, left: 0, on: 0, part: 0, one: 0, vx0: 0, vx1: 0, plans: [], stale: [] };
// all that stands on band b, across x0..x1 and perf.strip.pad beyond: painted back to front as the view would
function hStripMake(b, x0, x1, old) {
  const C = HC, K = BALANCE_CONFIG.perf.strip, BH = K.h, by0 = C.y0 + b * BH, by1 = by0 + BH, X0 = floor(x0 - K.pad), W = ceil(x1 - x0 + K.pad * 2), cj = floor(b * BH / 256);
  const i0 = max(0, floor((X0 - C.x0) / 256) - 1), i1 = min((C.W >> 8) - 1, floor((X0 + W - C.x0) / 256) + 1), src = [], L = [];
  // (a thing may stand a few pixels over the edge of its own square of the country: the rows above and below are read too)
  for (let j = max(0, cj - 1); j <= min((C.H >> 8) - 1, cj + 1); j++) for (let i = i0; i <= i1; i++) { const A = hThings(i, j); src.push([j * 64 + i, A]); for (const t of A) if (t[0] >= by0 && t[0] < by1 && t[1] > X0 && t[1] < X0 + W) L.push(t); }
  L.sort((p, q) => p[0] - q[0]);
  let top = 0; const sp = L.map(t => { const s = hearthSprite(t[2], t[3], t[4]); top = max(top, s.h); return s; });
  // (L, sp: its things and their pictures, back to front; pl: those of them the wind moves. sw: the wind it was painted
  // in, and sg what that made of them; sf: the frame since which it has waited to be painted again. 67-sway.js)
  const S = { b, x0: X0, w: W, y0: by0 - top, h: BH + top, src, tall: [], cv: null, used: HSTRIP.f, L, sp, pl: L.filter(t => hSwayK(t)), sw: null, sg: 0, sf: 0 };
  if (!L.length) return S;
  S.cv = old && old.cv && old.cv.width === W && old.cv.height === S.h ? old.cv : mk(W, S.h)[0];
  // (a tall thing's entry is hSightTall's own, and after it the key its fading is kept under: 74-sight.js hCanopyA)
  L.forEach((t, i) => { const s = sp[i]; if (s.h > 18) S.tall.push([t[1] - s.ax, t[0] - s.h, s.cv.width, s.h, t[0], 1, (round(t[1]) + 32768) * 65536 + round(t[0]) + 32768]); });
  hStripPaint(S); return S;
}
// a strip painted, or painted again: each thing on it leaning as the wind has its band now
function hStripPaint(S) {
  const P = hSwayOf(S.b), x = S.cv.getContext('2d'), L = S.L, sp = S.sp, X0 = S.x0, Y0 = S.y0; let sg = 0; x.clearRect(0, 0, S.w, S.h);
  for (let i = 0; i < L.length; i++) { const t = L[i], s = sp[i], k = P ? hSwayK(t) : 0, n = k ? hSwayLean(P, t[1], t[0], k) : 0; if (k) sg = (sg * 31 + n + 5) | 0; hSwayPut(x, s.cv, t[1] - s.ax - X0, t[0] - s.h - Y0, n); }
  S.sw = P; S.sg = sg; S.sf = 0;
}
// the wind has moved on since a strip was painted: unless nothing on it leans otherwise than it did, it waits its turn
// to be painted again (hStripsMark), and is drawn as it is until then
function hStripStale(S) {
  const P = hSwayOf(S.b), Q = S.sw; if (P === Q || P && Q && P[0] === Q[0] && P[1] === Q[1] && P[2] === Q[2]) return;
  let sg = 0; if (P) for (const t of S.pl) sg = (sg * 31 + hSwayLean(P, t[1], t[0], hSwayK(t)) + 5) | 0;
  if (sg === S.sg) { S.sw = P; return; }
  if (!S.sf) S.sf = HSTRIP.f; HSTRIP.stale.push(S);
}
// the strip of band b, good for a view from x0 to x1: null while it may not be painted yet (no more than perf.strip.make
// a frame, so a turn of the view never paints them all at once). Painted again when what stands there has changed
function hStripOf(b, x0, x1) {
  const T = HSTRIP, C = HC; let S = T.m.get(b), old = null;
  if (S && (S.x0 > x0 || S.x0 + S.w < x1 || S.src.some(q => C.things.get(q[0]) !== q[1]))) { old = S; S = null; }
  if (!S) { if (T.left <= 0) return null; T.left--; S = hStripMake(b, x0, x1, old); T.m.set(b, S); }
  else if (S.cv) hStripStale(S);   // (the wind: 67-sway.js)
  S.used = T.f; return S;
}
// the plan of one band (its entries i..j-1 of the list): the stretch across that must be drawn one by one, if any.
// That is wherever anyone else stands on the band (a figure, something to gather, a thing of an old place), and every
// tall thing of the band that is fading: over someone the leaves are cut away about (hCanopyA's own test), or part
// faded still. No stretch: the strip whole. A stretch wider than perf.strip.most of the view: all one by one
function hStripPlan(list, i, j, S) {
  const T = HSTRIP, K = BALANCE_CONFIG.perf.strip, F = HSIGHT.focus, r = BALANCE_CONFIG.view.canopy.r, r2 = r * r, M = HSIGHT.alpha; let a = Infinity, b = -Infinity, first = -1;
  for (let k = i; k < j; k++) {
    const e = list[k], kd = e[1];
    if (kd === 0 && e[3]) { if (first < 0) first = k; continue; }
    let p, q;
    if (kd === 1) { const u = e[2], w = K.unit + (u.r || 0) * 2; p = min(u.x, u.px) - w; q = max(u.x, u.px) + w; }
    else if (kd === 3) { const nd = e[2], s = hearthSprite('node', HNODE_LV[nd.k], nd.seed | 0); p = nd.x - s.ax - 5; q = nd.x - s.ax + s.cv.width + 5; }   // (5: a bush leans a little past its own picture, 67-sway.js)
    else if (kd === 6 || kd === 7) continue;   // (a tuft of grass, a mountain: never in a plan, they are the last of a band and drawn after it. 67-nature.js, 66-mountains.js)
    else { const t = e[2], s = hearthSprite(t[2], t[3], t[4]); p = t[1] - s.ax - 5; q = t[1] - s.ax + s.cv.width + 5; }
    if (p < a) a = p; if (q > b) b = q;
  }
  for (const t of S.tall) {
    let fade = M.size > 0 && M.has(t[6]);
    if (!fade) { const x0 = t[0], x1 = x0 + t[2], y0 = t[1], y1 = t[4]; for (let f = 0; f < F.length; f += 2) { const fx = F[f], fy = F[f + 1]; if (fy > y1 + 6) continue; const dx = fx < x0 ? x0 - fx : fx > x1 ? fx - x1 : 0, dy = fy < y0 ? y0 - fy : 0; if (dx * dx + dy * dy < r2) { fade = true; break; } } if (!fade && HSIGHT.lots.length) fade = hCanopyLot(x0, x1, y0, y1); }   // (8.8: or in front of a building: 74-sight.js)
    if (fade) { if (t[0] - 4 < a) a = t[0] - 4; if (t[0] + t[2] + 4 > b) b = t[0] + t[2] + 4; }   // (4: as far as its top may lean, 67-sway.js)
  }
  // (and whatever on this band has just been pushed through, and shakes: 67-sway.js)
  if (HSWAY.shake.size) for (const q of HSWAY.shake.values()) if (q[2] === S.b && HSWAY.t - q[0] < 26) { if (q[3] < a) a = q[3]; if (q[4] > b) b = q[4]; }
  if (a > b) { list[first] = [list[first][0], 4, S]; for (let k = first + 1; k < j; k++) if (list[k][1] === 0) list[k][1] = 5; T.on++; return; }
  // (whole even pixels of the world: at a phone's zoom of one and a half they are whole pixels of the screen too, so the
  // clip's edge is a clean one)
  a = floor(a / 2) * 2 - 2; b = ceil(b / 2) * 2 + 2;
  { const Z = TOWN.z || 1; if ((Z * 2) % 1) { a = floor(a * Z) / Z; b = ceil(b * Z) / Z; } }   // (9.2: at any other zoom, a FIELD OF VIEW that is not 90, out to the next whole pixel of the screen either way)
  if (b - a > (T.vx1 - T.vx0) * K.most) { T.one++; return; }
  for (let k = i; k < j; k++) { const e = list[k]; if (e[1] !== 0 || !e[3]) continue; const t = e[2], s = hearthSprite(t[2], t[3], t[4]), X = t[1] - s.ax; if (X - 4 >= b || X + s.cv.width + 4 <= a) e[1] = 5; }   // (within 4 of the stretch, its leaning top may reach into it)
  T.plans.push({ i, j, S, a, b }); T.part++;
}
// the frame's list, sorted: band by band. A band of the country's standing things alone, all of it listed, gets a plan
// (a whole strip: its first entry becomes [y, 4, strip] and the rest are passed over, [.., 5, ..]; or a strip in part).
// x0..x1, y0..y1: what was listed
function hStripsMark(list, x0, x1, y0, y1) {
  const T = HSTRIP, C = HC, K = BALANCE_CONFIG.perf.strip, BH = K.h, n = list.length; T.f++; T.left = K.make; T.on = T.part = T.one = 0; T.vx0 = x0; T.vx1 = x1; T.plans.length = 0; T.stale.length = 0;
  if (!K.on || !C.k) return;
  let i = 0;
  while (i < n) {
    const b = floor((list[i][0] - C.y0) / BH), by0 = C.y0 + b * BH, by1 = by0 + BH; let j = i, m = 0, hard = false, t6 = -1;
    for (; j < n && list[j][0] < by1; j++) { const e = list[j], kd = e[1]; if (kd === 0 && e[3]) m++; else if (kd === 6 || kd === 7) { if (t6 < 0) t6 = j; } else if (kd === 1) { if ((e[2].r || 0) > K.big || e[2].fly) hard = true; } else if (kd !== 3 && kd !== 0) hard = true; }   // (6, 7: the tufts of grass of the band below, and the mountains whose foot is on it, the last of this one: 67-nature.js, 66-mountains.js)
    // (a band at the edge of what was listed holds only some of its things: one by one. So is one with a building or
    // a ram on it, whose reach across is not known here, or with something great or on the wing. The tufts at its end
    // are left out of its plan: drawn after it, and after the clip of a band drawn in part is lifted)
    if (m >= K.least && !hard && by0 > y0 && by1 < y1) { const S = hStripOf(b, x0, x1); if (S && S.cv) hStripPlan(list, i, t6 > i ? t6 : j, S); else T.one++; }
    else if (m) T.one++;
    i = j;
  }
  // (the wind: of the strips it has moved on from, the longest waiting are painted again, so many a frame. 67-sway.js)
  if (T.stale.length) { const m = min(T.stale.length, mobileDevice ? 1 : K.sway); if (T.stale.length > m) T.stale.sort((p, q) => p.sf - q.sf); for (let k = 0; k < m; k++) hStripPaint(T.stale[k]); T.stale.length = 0; }
  // (strips not drawn for a while are let go: a long walk would keep every band it ever crossed)
  if (T.f % 120 === 0) for (const [b, S] of T.m) if (T.f - S.used > K.keep) T.m.delete(b);
}
// a whole strip onto the view: the part of it the view takes in, and its tall things noted as if each had been drawn
// (who stands behind them is still seen through them, faintly: 74-sight.js)
function hStripDraw(c, S) {
  const T = HSTRIP, sx = max(0, floor(T.vx0 - S.x0)), sw = min(S.w - sx, ceil(T.vx1 - T.vx0) + 1);
  c.drawImage(S.cv, sx, 0, sw, S.h, S.x0 + sx, S.y0, sw, S.h);
  for (const q of S.tall) HSIGHT.tall.push(q);
}
// a band drawn in part: the strip either side of the stretch a..b, then the view clipped to the stretch while the
// band's own entries are drawn (hStripShut lifts the clip after the last of them)
function hStripOpen(c, P) {
  const T = HSTRIP, S = P.S, l0 = max(0, floor(T.vx0 - S.x0)), l1 = P.a - S.x0, r0 = P.b - S.x0, r1 = min(S.w, ceil(T.vx1 - S.x0) + 1);
  if (l1 > l0) c.drawImage(S.cv, l0, 0, l1 - l0, S.h, S.x0 + l0, S.y0, l1 - l0, S.h);
  if (r1 > r0) c.drawImage(S.cv, r0, 0, r1 - r0, S.h, S.x0 + r0, S.y0, r1 - r0, S.h);
  for (const q of S.tall) if (q[0] - 4 >= P.b || q[0] + q[2] + 4 <= P.a) HSIGHT.tall.push(q);
  c.save(); c.beginPath(); c.rect(P.a, S.y0 - 2000, P.b - P.a, 4000 + S.h); c.clip();
}
function hStripShut(c) { c.restore(); }
