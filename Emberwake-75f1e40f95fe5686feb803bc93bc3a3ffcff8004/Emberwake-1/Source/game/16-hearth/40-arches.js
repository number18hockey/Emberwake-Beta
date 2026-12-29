// ============================================================
//  THE HEARTH: where the town's wall runs over water it stands on a bridge of stone.
//  A pond or a lake may lie half in the town and half out of it: the wall goes straight on over it, whatever it is made of
//  (a palisade, a stone wall, the battlements), on a row of round arches whose piers stand in the water. The water is seen
//  through them, and moves. An iron grating hangs in every arch: nobody walks or swims in under the wall, and nobody out.
//  Seen from the south both walls show their arches. Of a wall that runs up the country only the bridge's edges show, on
//  either side of it, and the noses of its piers.
//  Nothing of it is kept: it is worked out from the line the walls stand on now (47-land.js hWallLine), so once the town has
//  grown past the water, and all of it lies inside, the wall stands on dry ground and the bridge is gone.
// ============================================================
const HARCH = { cv: new Map() };
// the stretches of a run of the wall that stand in water: [[from, to]], along it. r: a run of hWallLine: across the screen
// ({ x0, x1, y }) or down it ({ x, y0, y1 }). (Where a road goes over the water on a bridge of its own there is no water: hDepthAt)
function hWallWet(r) {
  if (r.wet) return r.wet; const A = BALANCE_CONFIG.build.arch, across = r.y !== undefined, a = across ? r.x0 : r.y0, b = across ? r.x1 : r.y1, out = r.wet = [];
  const wet = q => across ? hDepthAt(q, r.y + 7) > 0 : hDepthAt(r.x - 5, q) > 0 || hDepthAt(r.x + 5, q) > 0;   // (across it, where its foot is: with the water only behind it, it stands on the bank)
  for (let q = a; q <= b; q += 4) if (wet(q)) { const l = out[out.length - 1]; if (l && q - l[1] <= A.join) l[1] = q; else out.push([q, q]); }
  for (const s of out) { s[0] -= A.bank; s[1] += A.bank; const d = A.span + A.pier * 2 - (s[1] - s[0]); if (d > 0) { s[0] -= d >> 1; s[1] += (d + 1) >> 1; } s[0] = max(s[0], a - 4); s[1] = min(s[1], b + 4); }
  return out;
}
// the front of a bridge w wide under a wall of that level: { cv, at: [[an arch's left edge, its width]] }. Painted once
function hArchPaint(w, lv) {
  const key = w + ':' + lv; let P = HARCH.cv.get(key); if (P) return P; if (HARCH.cv.size > 24) HARCH.cv.clear();
  const A = BALANCE_CONFIG.build.arch, K = hearthKit(mulberry32(w * 31 + lv), { win: [], smoke: [], glow: [], flag: [], fire: [], sail: [], door: 0 }), { rc } = K, S = HPAL.stone, I = HPAL.iron, H = A.high, n = max(1, round((w - A.pier) / (A.span + A.pier))), at = [];
  K.begin(w, H + 6); if (lv > 2) hHiAshlar(K, 0, 3, w, H - 3, S, 0); else K.stone(0, 3, w, H - 3, S, true);
  K.atop(() => { K.sh(0, 3, w, 2, .3); K.sh(0, H - 4, w, 4, .22); });
  for (let i = 0; i < n; i++) {
    const x0 = round(A.pier + i * (w - A.pier) / n), sw = round((i + 1) * (w - A.pier) / n) - x0, R = sw / 2, rise = min(R, H - 8), head = x => 6 + round(rise * (1 - Math.sqrt(max(0, 1 - ((x + .5 - R) / R) ** 2)))); at.push([x0, sw]);
    // (the ring of cut stones round its head, light and dark by turns; then the opening itself: the water behind it, in the shade of the wall, and the bars)
    for (let x = -2; x < sw + 2; x++) { const q = clamp(x, 0, sw - 1), t = head(q) - (x < 0 || x >= sw ? 0 : 2), c = S[(x + 40) % 5 === 0 ? 1 : (((x + 40) / 5) | 0) & 1 ? 4 : 3]; if (x < 0 || x >= sw) rc(x0 + x, H - 6, 1, 6, S[3]); else rc(x0 + x, t, 1, 2, c); }
    for (let x = 0; x < sw; x++) { const t = head(x); K.g.clearRect(x0 + x, t, 1, H + 6 - t); for (let y = t; y < H; y++) rc(x0 + x, y, 1, 1, 'rgba(9,17,32,' + (y - t < 2 ? .72 : y < H - 5 ? .56 : .4) + ')'); }
    for (let x = 3; x < sw - 2; x += 4) { const t = head(x); rc(x0 + x, t, 1, H - t, I[3]); } rc(x0 + 1, H - 6, sw - 2, 1, I[2]);
  }
  // (the noses of the piers, that part the water, and a wet line along their feet)
  for (let i = 0; i <= n; i++) { const c = i < n ? at[i][0] - (A.pier >> 1) : w - (A.pier >> 1); if (i && i < n) { rc(c - 2, H - 9, 4, 10, S[3]); rc(c - 2, H - 9, 1, 10, S[5]); rc(c + 1, H - 9, 1, 10, S[1]); rc(c - 1, H - 10, 2, 1, S[5]); } rc(c - 4, H - 1, 8, 1, S[1]); }
  // (the course the wall stands on)
  rc(0, 0, w, 1, S[5]); rc(0, 1, w, 1, S[4]); rc(0, 2, w, 1, INK);
  P = { cv: K.cv, at }; HARCH.cv.set(key, P); return P;
}
// the arches under a run across the screen, where any of it stands in water; what of the piers the water gives back; and the
// light on the water, moving, in each arch and at their feet (40-walls.js hWallList draws the wall over their top)
function hArchDraw(c, r, lv, x0, x1) {
  for (const [a, b] of hWallWet(r)) {
    if (b < x0 || a > x1) continue; const A = BALANCE_CONFIG.build.arch, W = round(b - a), P = hArchPaint(W, lv), X = round(a), Y = r.y + 3, H = A.high, t = TOWN.t; c.drawImage(P.cv, X, Y);
    for (const l of P.at.map(q => q[0]).concat(W)) { const x = X + l - (A.pier >> 1); if (hDepthAt(x, Y + H + 3) < 3) continue; c.fillStyle = 'rgba(9,17,32,.34)'; c.fillRect(x - 3, Y + H, 7, 3); c.fillStyle = 'rgba(9,17,32,.2)'; c.fillRect(x - 2, Y + H + 3, 5, 1); }
    P.at.forEach(([l, w], i) => {
      const k = (t * .05 + hh(X, i, 7) * 90) % (w + 10), m = (t * .035 + hh(X, i, 8) * 90) % (w + 14); c.fillStyle = 'rgba(169,210,222,.5)';
      for (const [q, y, n] of [[k, H - 3, 5], [m, H + 2, 6]]) { const s = max(0, q - n), e = min(w, q); if (e > s && hDepthAt(X + l + s, Y + y) > 2 && hDepthAt(X + l + e, Y + y) > 2) c.fillRect(X + l + round(s), Y + y, round(e) - round(s), 1); }
      if ((t >> 5) + i & 1 && hDepthAt(X + l, Y + H) > 2) { c.fillStyle = 'rgba(198,226,234,.55)'; c.fillRect(X + l - 1, Y + H, 3, 1); }
    });
  }
}
// where a run down the country stands in water: under one of its slabs (its foot at y: 40-walls.js hWallSlab) the edge of the
// bridge on either side of the wall, and every so far the nose of a pier. Drawn before the slab
function hArchEdge(c, x, y, lv) {
  const S = HPAL.stone, at = q => ((y % q) + q) % q, k = at(24), n = k < 4 ? 2 : k < 8 ? 4 : k < 12 ? 2 : 0, h = (lv > 2 ? 8 : lv > 1 ? 7 : 5) + n, l = x - h, w = h * 2, s = at(16) < 8 ? 3 : 1;
  c.fillStyle = 'rgba(9,17,32,.34)'; c.fillRect(l + w + 1, y - 2, 3, 4); c.fillStyle = INK; c.fillRect(l - 1, y - 3, w + 2, 5); c.fillStyle = S[3]; c.fillRect(l, y - 3, w, 4);
  c.fillStyle = S[1]; if (at(8) < 4) c.fillRect(l, y - 3, w, 1); c.fillRect(l + s, y - 3, 1, 4); c.fillRect(l + w - 2 - s, y - 3, 1, 4); c.fillRect(l + w - 1, y - 3, 1, 4); c.fillStyle = S[5]; c.fillRect(l, y - 3, 1, 4);
}
// and under a corner tower that stands in water, a pier of its own as wide as its foot (y: the wall's line there). Painted once
function hArchFoot(c, x, y) {
  if (!(hDepthAt(x, y + 7) > 0)) return; let P = HARCH.cv.get('foot'); const H = BALANCE_CONFIG.build.arch.high;
  if (!P) {
    const K = hearthKit(mulberry32(7), { win: [], smoke: [], glow: [], flag: [], fire: [], sail: [], door: 0 }), { rc } = K, S = HPAL.stone; K.begin(30, H + 6); K.stone(2, 3, 26, H - 3, S, true);
    K.atop(() => { K.li(2, 3, 5, H, .1); K.sh(19, 3, 4, H, .16); K.sh(23, 3, 5, H, .34); K.sh(0, 3, 30, 2, .3); K.sh(0, H - 3, 30, 3, .2); }); for (const x of [2, 27]) for (let y = H - 4; y < H; y++) if (y > H - 4 + (x > 2 ? 0 : 1)) K.g.clearRect(x, y, 1, 1);
    rc(0, 0, 30, 1, S[5]); rc(0, 1, 30, 1, S[4]); rc(0, 2, 30, 1, INK); rc(3, H - 1, 24, 1, S[1]); rc(3, H, 24, 4, 'rgba(9,17,32,.34)'); rc(5, H + 4, 20, 1, 'rgba(9,17,32,.2)'); HARCH.cv.set('foot', P = { cv: K.cv });
  }
  c.drawImage(P.cv, x - 15, y + 3);
}
const hWetAt = (r, q) => hWallWet(r).some(s => q > s[0] && q < s[1]);
