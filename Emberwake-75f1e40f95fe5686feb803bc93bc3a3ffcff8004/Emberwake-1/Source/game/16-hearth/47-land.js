// ============================================================
//  THE HEARTH: the town grows up and down the map as well as along its road.
//  From the second level of the fire on, the land it claims (47-freeform.js hClaim) is a row of bays side by side, each a
//  few squares of the building grid wide, and each runs its own way north and south from the road: furthest about the
//  fire, less far toward the gates, and a little otherwise in each quarter of each country, so that no two towns have the
//  same outline. It comes no nearer than land.deep.clear to a place of the wild (a den, a barrow, a ruin, the shrine, a
//  waystone) and takes in no rock: there it stands back, and goes on past it on either side.
//  All of it is worked out from the country, the level of the fire and the town's tier, so none of it is kept, and every
//  game that shares a town works out the same. Only whether the town has grown so yet is kept (HS.deep): a town from before
//  has its old narrow land until it next grows, or until its next dawn (land.deep.old), and then its walls move out at once.
//    hLandPlan(f, t)   the land at a level of the fire and a tier       hLandRoom   how far each bay may go
//    hWallLine()       the line the walls stand on, round that land     hInRing     whether a point is inside it
//                      and past any building in its way (hWallFix)      hWallOn     what of it runs through a box
//    hOpenSet()        the wood of the country thinned on that land     hTownSpan   the ground the worn paths are kept for
//    hHomePonds()      a pond or two by a new town, where it will grow over them
//  What stands on this line, and what of it cannot be walked through: 40-walls.js and 7-raids.js. Where it runs over water
//  it stands on arches: 40-arches.js.
// ============================================================
const HBAY = { key: '', room: null, at: [], hand: null, plan: new Map() };

// ---------------- the shape of it ----------------
// where bay k begins and ends along the road, in pixels from the hearth's middle (0: the middle one; minus: to the west).
// Every edge is one of the building grid's own
function hBayX(k) {
  const D = BALANCE_CONFIG.build.land.deep, c = BALANCE_CONFIG.build.cell, m = D.mid * c / 2, w = D.bay * c; if (!k) return [-m, m];
  const a = m + (abs(k) - 1) * w; return k > 0 ? [a, a + w] : [-a - w, -a];
}
// how many rows of squares a depth from the road's middle holds (always an even number: a step is two rows at the least),
// and how deep so many rows are
const hBayRows = d => floor((d - 16) / BALANCE_CONFIG.build.cell / 2) * 2, hBayDeep = r => 16 + r * BALANCE_CONFIG.build.cell;
// how far each bay may go, [north, south] in rows: up to the nearest place of the wild there, less the ground kept clear
// about it, and never over rock. The places are where the country was made with them, whatever has become of them since
function hLandRoom() {
  const C = HC, D = BALANCE_CONFIG.build.land.deep, B = HBAY; if (B.key === C.key && B.room) return B.room; B.key = C.key; B.plan.clear();
  const mid = hMid(), most = max(...D.rows), at = B.at = [], room = B.room = new Map(), R = mulberry32((parseInt(C.key, 10) ^ 0x4c414e44) | 0), some = q => q[0] + R() * (q[1] - q[0]);
  for (const s of C.sites) { const K = C.castles && C.castles[s.id]; at.push(K ? [K.x, (K.yN + K.yS) / 2, hypot(K.H, (K.yS - K.yN) / 2)] : [s.x, s.y, s.r]); }
  for (const p of (C.wild || []).concat(C.sanct ? C.sanct.list.filter(p => !p.town) : [], C.way ? C.way.stones.concat(C.way.spots || []) : [])) at.push([p.x, p.y, p.r || 16]);
  for (let k = -12; k <= 12; k++) {
    const [a, b] = hBayX(k), r = [most, most];
    for (const [px, py, pr] of at) { const dy = py - 184, i = dy < 0 ? 0 : 1, q = pr + D.clear, dx = max(0, a - 8 - (px - mid), px - mid - b - 8); if (dx < q) r[i] = min(r[i], hBayRows(abs(dy) - sqrt(q * q - dx * dx) - 10)); }
    for (let i = 0; i < 2; i++) for (let d = 168, end = hBayDeep(r[i]) + 24, hit = 0; d < end && !hit; d += 16) for (let x = a - 8; x <= b + 8 && !hit; x += 8) { const X = mid + x, Y = 184 + (i ? d : -d); if (!hInCountry(X, Y, 24) || C.k[hTileOf(X, Y)] === HK.rock) { hit = 1; r[i] = min(r[i], hBayRows(d - 24)); } }
    room.set(k, [max(D.least, r[0]), max(D.least, r[1])]);
  }
  // (each quarter's own hand: as far as what share of the way to the gate the land is at its deepest there, and as far as
  // what share it is still middling deep; and how deep the middling ground and the ground past it are)
  B.hand = [0, 1, 2, 3].map(() => { const u = some(D.full), v = u + some(D.next); return [u, v, some(D.share), some(D.ends)]; });
  return room;
}
// the land at a level of the fire (f) and a tier past the first (t): { rx, ry: half its width, and the furthest it goes
// from the road; bays: [{ x0, x1, n, s }] from west to east, in pixels from the hearth's middle and from the road's;
// deep: 1 where it is stepped, 0 for the rounded square it is about a spark, and in a town from before; key }.
// It only ever grows: whatever a bay had with a smaller fire or a lower tier it has still, so nothing built is ever left outside
function hLandPlan(f, t) {
  const L = BALANCE_CONFIG.build.land, D = L.deep, rx = L.rx[f] + t * L.tier[0], old = min(L.deepest, L.ry[f] + t * L.tier[1]);
  if (!HS || !HS.deep || !D.rows[f] || HC.lay || !HC.k) return { rx, ry: old, deep: 0, bays: [{ x0: -rx, x1: rx, n: old, s: old }], key: rx + ':' + old };
  return hLandShape(f, t);
}
// (the stepped land itself, for a level that has it)
function hLandShape(f, t) {
  const L = BALANCE_CONFIG.build.land, D = L.deep, rx = L.rx[f] + t * L.tier[0], room = hLandRoom(), id = f + ':' + t; let P = HBAY.plan.get(id); if (P) return P;
  const bays = [], was = []; if (D.rows[f - 1]) was.push(hLandShape(f - 1, t)); if (t) was.push(hLandShape(f, t - 1)); let n = 0; while (hBayX(n + 1)[0] < rx) n++;
  // how deep bay k is, north (i 0) or south (1): by its share of the way to the gate, and its quarter's own hand; and never
  // less than it was. The last one is cut off at the gate: where it is under three squares wide it runs on as its neighbour does
  const deep = (k, i) => {
    const [a, b] = hBayX(k), H = HBAY.hand[(k < 0 ? 0 : 1) + i * 2], u = abs(a + b) / 2 / rx, r = room.get(k)[i];
    if (k && abs(k) === n && rx - min(abs(a), abs(b)) < BALANCE_CONFIG.build.cell * 3) return min(hBayDeep(r), deep(k > 0 ? k - 1 : k + 1, i));
    let d = hBayDeep(min(r, D.least + round((D.rows[f] - D.least) * (!k || u <= H[0] ? 1 : u <= H[1] ? H[2] : H[3]) / 2) * 2)); for (const p of was) { const q = p.bays[k + (p.bays.length - 1) / 2]; if (q) d = max(d, i ? q.s : q.n); } return d;
  };
  for (let k = -n; k <= n; k++) { const [a, b] = hBayX(k); bays.push({ x0: max(a, -rx), x1: min(b, rx), n: deep(k, 0), s: deep(k, 1) }); }
  P = { rx, ry: max(...bays.map(b => max(b.n, b.s))), deep: 1, bays, key: rx + ':' + bays.map(b => b.n + '/' + b.s).join(',') }; HBAY.plan.set(id, P); return P;
}
// whether a point lies on the land A itself (not a brazier's ring), or within m of it
function hLandHas(A, x, y, m) {
  const dx = x - A.cx, dy = y - A.cy; if (!A.deep) return (abs(dx) / (A.rx + m)) ** A.n + (abs(dy) / (A.ry + m)) ** A.n <= 1;
  if (abs(dx) > A.rx + m || abs(dy) > A.ry + m) return false; for (const b of A.bays) if (dx >= b.x0 - m && dx <= b.x1 + m && dy >= -b.n - m && dy <= b.s + m) return true; return false;
}
// how far a point lies past it (0 on it)
function hLandGap(A, x, y) {
  const dx = x - A.cx, dy = y - A.cy; if (!A.deep) { const q = (abs(dx / A.rx) ** A.n + abs(dy / A.ry) ** A.n) ** (1 / A.n); return q <= 1 ? 0 : hypot(dx, dy) * (1 - 1 / q); }
  let g = 1e9; for (const b of A.bays) g = min(g, hypot(max(0, b.x0 - dx, dx - b.x1), max(0, -b.n - dy, dy - b.s))); return g;
}
// whether a step of the land's edge cuts into a box whose corners are all on it (a wide building laid across a narrow bay)
function hLandCut(box) {
  if (!hClaim().deep) return false; const c = BALANCE_CONFIG.build.cell;
  for (let y = box[1] + 2; ; y = min(y + c, box[3] - 2)) { for (let x = box[0] + 2; ; x = min(x + c, box[2] - 2)) { if (!hOnClaim(x, y)) return true; if (x >= box[2] - 2) break; } if (y >= box[3] - 2) return false; }
}
// how much ground it is, in square pixels (the braziers' rings not counted); and how large it is said to be: so many
// squares of the building grid across, and so many deep at the fire
const hLandArea = A => A.bays.reduce((s, b) => s + (b.x1 - b.x0) * (b.n + b.s), 0);
function hLandWords() { const A = hClaim(), b = A.bays.find(b => b.x0 < 0 && b.x1 > 0), c = BALANCE_CONFIG.build.cell; return 'the land ' + round(2 * A.rx / c) + ' squares across' + (A.deep ? ' and ' + round((b.n + b.s) / c) + ' deep' : ''); }

// ---------------- a town from before ----------------
// It has the land it had, and its walls where they stood, until it next grows (1-hearth.js hRaiseFire, 45-tiers.js) or,
// where land.deep.old says so, until its next dawn with no raid on: a town that is all it can be would never grow again.
// The new land holds all of the old, so nothing that stands is left outside it. The worn ground is kept for more of the
// country from then on, and what was worn stays (47-freeform.js hWearInit)
function hLandDeepen() {
  const S = HS; if (!S || S.deep) return; const W = HFREE.wear && HFREE.lhs === S ? hWearSave() : null; S.deep = 1; if (W) { S.wear = W; hWearInit(); }
}
function hLandDawn() {
  const S = HS, D = BALANCE_CONFIG.build.land.deep; if (S.deep || !D.old || !D.rows[S.fire] || hRaidOn()) return; hLandDeepen(); hDirty();
  hSay('The light reaches further up and down the country now: ' + hLandWords() + '.', '#ffd35a', { imp: 1 });
}

// ---------------- the walls' line ----------------
// The walls stand land.deep.out outside the land: so far to its sides, and so far north and south of it. But no building
// stands in a wall: where the line would run through one, or hard by it (it was put down in a brazier's ring before the land
// came out so far, or before there was a wall, or it has been raised wider since), that stretch of it stands further out,
// past it: the wall of a whole bay, or a whole side with the gate in it. When the building is gone, or the land has grown
// past it, it stands where it always would. (The rounded square is one bay, so of a town that has it still a whole side gives
// way.) Nothing of this is kept with the town: it is worked out from the lots and the land whenever either changes
// (47-freeform.js hClaimFix, 7-raids.js hWallBlocks, hLandWord), and so alike in every game that shares the town.
// hWallTrace: the line round some land (B: columns of it side by side, [x0, x1, how far north, how far south]), its two sides
// E further out than the land would have them [west, east]. { mid, cy; E; h: the runs across the screen, [{ sg: -1 north or
// 1 south, x0, x1, y, i, j: the first and the last column it runs along }] from west to east; v: the short runs down it where
// the land steps, [{ sg, x, y0, y1, i: the column on the outer side of it }]; g: the two long ones with the gates in them,
// west and east, [{ x, y0, y1 }]; c: the corners a tower stands on, [x, y] }
function hWallTrace(A, B, E) {
  const [ox, oy] = BALANCE_CONFIG.build.land.deep.out, xw = A.cx - A.rx - ox - E[0], xe = A.cx + A.rx + ox + E[1], L = { mid: A.cx, cy: A.cy, E, h: [], v: [], g: [{ x: xw }, { x: xe }], c: [] };
  for (const sg of [-1, 1]) {
    const k = sg < 0 ? 2 : 3, z = sg < 0 ? 'y0' : 'y1', at = d => round(A.cy + sg * (d + oy)), Q = []; B.forEach((b, i) => { const q = Q[Q.length - 1]; if (q && q.d === b[k]) { q.x1 = b[1]; q.j = i; } else Q.push({ d: b[k], x0: b[0], x1: b[1], i, j: i }); });
    Q.forEach((q, n) => {
      const l = Q[n - 1], r = Q[n + 1], y = at(q.d), x0 = l ? A.cx + q.x0 + (l.d > q.d ? ox : -ox) : xw, x1 = r ? A.cx + q.x1 + (r.d > q.d ? -ox : ox) : xe; L.h.push({ sg, x0, x1, y, i: q.i, j: q.j });
      if (r) { const o = at(r.d), out = r.d > q.d; L.v.push({ sg, x: x1, y0: min(y, o), y1: max(y, o), i: out ? q.j : r.i }); L.c.push([x1, out ? o : y]); }
      if (!l) { L.g[0][z] = y; L.c.push([xw, y]); } if (!r) { L.g[1][z] = y; L.c.push([xe, y]); }
    });
  }
  return L;
}
// the pieces of the line L that run through a box, or nearer to it than m ([across the screen, up or down it])
function hWallOn(b, m, L = hWallLine()) {
  const x0 = b[0] - m[0], y0 = b[1] - m[1], x1 = b[2] + m[0], y1 = b[3] + m[1], out = []; for (const r of L.h) if (r.y > y0 && r.y < y1 && r.x1 > x0 && r.x0 < x1) out.push(r);
  for (const Q of [L.v, L.g]) for (const v of Q) if (v.x > x0 && v.x < x1 && v.y1 > y0 && v.y0 < y1) out.push(v); return out;
}
// the line past every building (also: and past this box), and B, the land it stands round: [[x0, x1, how far north, how far
// south]]. Past one building there may be the next, so it is looked at again until nothing stands in it; it makes no
// difference which lot is asked first. The old street's plots lie inside every wall there can be and are not asked, and a
// fence or a dry-stone wall runs up to the town's wall and on. A wall goes no further out than build.wall.far. A whole bay
// of it gives way where that takes in nothing of the ground of a place of the wild; else only the part at the building does
// (the building stands there already). A side with a gate in it goes over such ground, but never near the middle of it
function hWallLay(also) {
  const A = hClaim(), S = HS, W = BALANCE_CONFIG.build.wall, [ox, oy] = BALANCE_CONFIG.build.land.deep.out, c = BALANCE_CONFIG.build.cell, o = hBayX(0)[1] % c, E = [0, 0], N = A.bays.length - 1, B = [], P = also ? [also] : []; if (HC.k) hLandRoom();
  for (const k in S.lots) { const q = S.lots[k], K = HB[q.k]; if (q.x !== undefined && K && !K.run) P.push(hLotBox(k)); }
  { const o = S.sanct && !S.sanct.lit && hSanctAt('oldfire'); if (o) P.push([o.x - c / 2, o.y - c, o.x + c / 2, o.y]); }   // (the sanctuary's old brazier, cold still, on the ground it will have when it burns: 48-sanctuary.js)
  // (the land in columns one square of the building grid wide, a little more at the gates: [x0, x1, north, south, whose bay, and how deep that is by itself, north, south]. A bay cut narrow at a gate counts with the one beside it)
  A.bays.forEach((b, i) => { const g = N && b.x1 - b.x0 < c * 3 ? (i ? i - 1 : 1) : i; for (let x = b.x0, e = 0; x < b.x1; x = e) { e = (floor((x - o) / c + .001) + 1) * c + o; if (e - x < c) e += c; if (b.x1 - e < c) e = b.x1; B.push([x, e, b.n, b.s, g, b.n, b.s]); } });
  const free = (x0, y0, x1, y1, r) => hInCountry(x0, y0, 8) && hInCountry(x1, y1, 8) && !HBAY.at.some(p => hypot(max(x0 - p[0], 0, p[0] - x1), max(y0 - p[1], 0, p[1] - y1)) < p[2] * r), last = B.length - 1; let L = hWallTrace(A, B, E);
  for (let n = 0, more = 1; more && n < 60; n++) {
    more = 0; const up = [];   // (what is to give way in this round: [the column, 2 its north or 3 its south, how deep], or [-1, 0 the west side or 1 the east, how much further out])
    for (const b of P) for (const q of hWallOn(b, b[2] - b[0] > c ? W.wide : W.small, L)) {
      const m = (b[2] - b[0] > c ? W.wide : W.small)[0], g = L.g.indexOf(q); if (g >= 0) { up.push([-1, g, (g ? b[2] - A.cx : A.cx - b[0]) + W.near[0] - A.rx - ox]); continue; }
      const k = q.sg < 0 ? 2 : 3, d = (q.sg < 0 ? A.cy - b[1] : b[3] - A.cy) + W.near[1] - oy, l = b[0] - m - A.cx + ox, r = b[2] + m - A.cx - ox; if (q.j === undefined) { up.push([q.i, k, d]); continue; }
      for (let i = q.i; i <= q.j; i++) if ((!i || B[i][0] < r) && (i === last || B[i][1] > l)) up.push([i, k, d]);
    }
    for (const [i, k, d] of up) {
      if (i < 0) { const x = A.rx + ox, q = L.g[k]; if (d > E[k] && x + d <= W.far[0] && (k ? free(A.cx + x, q.y0, A.cx + x + d, q.y1, .25) : free(A.cx - x - d, q.y0, A.cx - x, q.y1, .25))) { E[k] = d; more = 1; } continue; }
      const b = B[i], own = b[k + 3]; if (d <= own || d > A.ry + W.far[1]) continue; const Q = B.filter(q => q[4] === b[4]), x0 = A.cx + Q[0][0] - ox, x1 = A.cx + Q[Q.length - 1][1] + ox;
      for (const q of (k > 2 ? free(x0, A.cy + own + oy, x1, A.cy + d + oy, 1.15) : free(x0, A.cy - d - oy, x1, A.cy - own - oy, 1.15)) ? Q : [b]) if (d > q[k]) { q[k] = d; more = 1; }
    }
    if (more) L = hWallTrace(A, B, E);
  }
  const M = L.B = []; for (const q of B) { const l = M[M.length - 1]; if (l && l[2] === q[2] && l[3] === q[3]) l[1] = q[1]; else M.push(q.slice(0, 4)); }
  L.key = A.key + '|' + E + '|' + M.join(';'); L.id = HC.key + '|' + A.cx + '|' + L.key; return L;
}
// the line as it stands now: HWALL.line; HWALL.n and .s the furthest north and the furthest south of it, HWALL.w and .e how
// much further out its two sides stand than the land alone would have them (7-raids.js)
function hWallFix() { const L = hWallLay(); if (!HWALL.line || HWALL.line.id !== L.id) HWALL.line = L; const Y = L.h.map(r => r.y); HWALL.w = L.E[0]; HWALL.e = L.E[1]; HWALL.n = min(...Y); HWALL.s = max(...Y); }
const hWallLine = () => { if (!HWALL.line) hWallFix(); return HWALL.line; };
// whether a point lies inside the walls' line, and m inside it (8 at the most; minus: or no more than that outside)
function hInRing(x, y, m = 0) {
  const L = hWallLine(), [ox, oy] = BALANCE_CONFIG.build.land.deep.out, dx = x - L.mid, dy = y - L.cy, N = L.B.length - 1; if (x <= L.g[0].x + m || x >= L.g[1].x - m) return false;
  for (let i = 0; i <= N; i++) { const b = L.B[i]; if ((!i || dx > b[0] - ox + m) && (i === N || dx < b[1] + ox - m) && dy > -b[2] - oy + m && dy < b[3] + oy - m) return true; } return false;
}

// ---------------- the outline, as it is drawn ----------------
// the land (m past its edge) as upright strips side by side: [[x0, x1, north, south]], from the hearth's middle and the road
function hLandStrips(A, m) {
  const X = [...new Set(A.bays.flatMap(b => [b.x0 - m, b.x1 + m]))].sort((a, b) => a - b), out = [];
  for (let i = 0; i + 1 < X.length; i++) { const x = (X[i] + X[i + 1]) / 2; let n = 0, s = 0; for (const b of A.bays) if (x > b.x0 - m && x < b.x1 + m) { n = max(n, b.n + m); s = max(s, b.s + m); } out.push([X[i], X[i + 1], n, s]); }
  return out;
}
// the corners of that outline, in order round it: [[x, y]] in the country
function hLandRim(A, m) {
  const S = hLandStrips(A, m), P = []; for (const q of S) P.push([A.cx + q[0], A.cy - q[2]], [A.cx + q[1], A.cy - q[2]]); for (const q of S.reverse()) P.push([A.cx + q[1], A.cy + q[3]], [A.cx + q[0], A.cy + q[3]]); return P;
}
// pegs along it, every so many pixels: [x, y, x, y ...] (47-freeform.js hClaimDraw)
function hLandPegs(A, m, step) {
  const P = hLandRim(A, m), Q = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], d = hypot(b[0] - a[0], b[1] - a[1]), n = round(d / step); for (let j = 0; j < n; j++) Q.push(round(lerp(a[0], b[0], j / n)), round(lerp(a[1], b[1], j / n))); } return Q;
}
// the walls on a map (18-wartable.js, 97-map.js), w thick, in the colour that is set. P: the map's way from the country to its pixels
function hRingMap(c, P, w = 1) {
  const L = hWallLine(), bar = (x0, y0, x1, y1) => { const a = P(x0, y0), b = P(x1, y1); c.fillRect(a[0], a[1], max(w, b[0] - a[0] + w), max(w, b[1] - a[1] + w)); };
  for (const r of L.h) bar(r.x0, r.y, r.x1, r.y); for (const v of L.v) bar(v.x, v.y0, v.x, v.y1); for (const v of L.g) bar(v.x, v.y0, v.x, v.y1);
}

// ---------------- the ground it takes in ----------------
// the ground the town's worn paths and the paths to its doors are kept for, from where to where down the country: the
// band along the road (HPLAN), or, in a town that grows deep, all that it may come to hold
function hTownSpan() {
  if (!HS || !HS.deep) return [HPLAN.top, HPLAN.bot]; const d = hBayDeep(max(...BALANCE_CONFIG.build.land.deep.rows)) + 32, up = v => max(0, ceil(v / 16) * 16);
  return [HPLAN.top - up(d - 184 + HPLAN.top), HPLAN.bot + up(d - HPLAN.bot + 184)];
}
// whether a point is on the town's own ground: the band along its road, or its land
const hOnTown = (x, y) => hInTown(x - hMid(), y) || hOnClaim(x, y, 20);
// whether someone is at home: about the road between the gates (within r of it), or anywhere on the town's land
const hHomeAt = (x, y, r) => hAtHome(x) && abs(y - 184) < r || hOnClaim(x, y, 24);
// The wood where the land is: the light has opened it, all but the thickest of it, which stays as groves; and the walls
// stand on open ground, so none is left just outside the land. How much of it is taken off at a point of the country (its
// own pixels): 0 none, 1 where it is opened, 9 all of it (a little way out of the land's edge and in from it: land.deep.bare).
// B: the land within the walls' line as boxes of the country (HC.op)
function hOpenK(B, x, y) {
  const D = BALANCE_CONFIG.build.land.deep, M = D.edge; let g = 1e9, k = 0;
  for (let i = 0; i < B.length; i++) { const b = B[i], l = x - b[0], r = b[2] - x, t = y - b[1], u = b[3] - y; g = min(g, max(-l, -r, -t, -u)); k = max(k, min(l + M[0], r + M[0], t + M[1], u + M[2])); }
  if (g > 0) return g < D.bare[0] ? 9 : k > 20 ? 1 : k / 20;
  const m = D.bare[1]; if (g > -m) for (const [i, j] of [[-m, -m], [m, -m], [-m, m], [m, m]]) if (!B.some(b => x + i > b[0] && x + i < b[2] && y + j > b[1] && y + j < b[3])) return 9;   // (g: how far in from the edge of one bay. Where two meet there is no edge)
  return k > 20 ? 1 : k / 20;
}
// how thick the wood is there (HF_w, just read by hFields), as it is under the town's light
function hOpenWood(lx, ly) { if (HC.op && !HC.lay) HF_w -= BALANCE_CONFIG.build.land.deep.open * hOpenK(HC.op, lx, ly); }
// the country's wood put back as it grew (another town opened in the same country, or this one's land laid out afresh)
function hOpenBack() { const C = HC; if (C.opT) for (const o of C.opT) if (C.k[o] === HK.grass && !HFREE.cut.has(o)) C.k[o] = HK.wood; C.op = C.opT = null; }
// and opened for the land as it is now, off the band along the road (that is read afresh whole: 10-country.js hCountryTown,
// which asks). Gives the box all of it lies in, what was open before too, or null: the ground there is painted again
function hOpenSet() {
  const C = HC, A = hClaim(), was = C.op, M = BALANCE_CONFIG.build.land.deep.edge, L = hWallLine(), N = L.B.length - 1; hOpenBack();
  if (A.deep) {
    C.op = L.B.map((b, i) => [C.W / 2 + b[0] - (i ? 0 : L.E[0]), A.cy - b[2] - C.y0, C.W / 2 + b[1] + (i < N ? 0 : L.E[1]), A.cy + b[3] - C.y0]); const T = new Set();
    for (const b of C.op) for (let j = max(0, (b[1] - M[1]) >> 4); j <= min(C.th - 1, (b[3] + M[2]) >> 4); j++) for (let i = max(0, (b[0] - M[0]) >> 4); i <= min(C.tw - 1, (b[2] + M[0]) >> 4); i++) {
      const o = j * C.tw + i, lx = i * 16 + 8, ly = j * 16 + 8; if (C.k[o] !== HK.wood || hInTown(lx - C.W / 2, ly + C.y0) || hSanctGrove(lx + C.x0, ly + C.y0)) continue; hFields(lx, ly); hOpenWood(lx, ly); if (HF_w <= HWOOD) { C.k[o] = HK.grass; T.add(o); }
    }
    C.opT = T;
  }
  const B = (was || []).concat(C.op || []); return B.length ? [min(...B.map(b => b[0])) - M[0], min(...B.map(b => b[1])) - M[1], max(...B.map(b => b[2])) + M[0], max(...B.map(b => b[3])) + M[2]] : null;
}
// ---------------- a pond by the town ----------------
// (in the countries from the fourth kind on: 10-country.js hCountryMake asks, last of all, so that nothing else in the
// country moves for them. By a hand of their own.) A pond or two of the home vale, each where the town will come to it: at
// some level of the fire the walls run across it, on their arches (40-arches.js), and by the last all of it lies inside.
// (Where the town's ground is so full that none has been found in 400 tries, a smaller one is looked for)
function hHomePonds() {
  const C = HC, Q = BALANCE_CONFIG.world.ponds, R = mulberry32((SEED ^ 0x504f4e44) | 0), mid = hMid(), LW = C.tw + 1, fm = C.fm, end = hLandShape(8, 0), some = q => q[0] + R() * (q[1] - q[0]), n = R() < Q.two ? 2 : 1; C.ponds = [];
  const has = (P, x, y, m) => P.bays.some(b => x - mid > b.x0 - m && x - mid < b.x1 + m && y - 184 > -b.n - m && y - 184 < b.s + m);
  const places = C.sites.concat(C.wild || [], C.sanct ? C.sanct.list : [], C.way ? C.way.stones.concat(C.way.spots || []) : []);
  for (let t = 0; t < 1600 && C.ponds.length < (t < 400 ? n : 1); t++) {
    const r = some(Q.r) * (t < 400 ? 1 : .7), sq = some(Q.flat), sg = R() < .5 ? -1 : 1, x = round(mid + (R() < .5 ? -1 : 1) * some(Q.side)), y = round(184 + sg * (Q.from + r * sq + R() * Q.out)), ph = R() * TAU; if (C.ponds.some(p => hypot(p.x - x, p.y - y) < 260)) continue;
    if (places.some(s => hypot(s.x - x, s.y - y) < (s.r || 16) + r + 24) || C.nodes.some(q => !q.cz && hypot(q.x - x, q.y - y) < r + 6)) continue;
    // (dry ground all about it that can be walked to, off every road and trail; all of it on the last of the town's land; and the walls over the middle of it at some level before that)
    let ok = true; for (let q = 0; q < 24 && ok; q++) { const k = q % 3 === 0 ? .6 : q % 3 === 1 ? 1 : 1.35, X = x + cos(q / 24 * TAU) * r * k, Y = y + sin(q / 24 * TAU) * r * sq * k, o = hTileOf(X, Y); ok = (C.k[o] === HK.grass || C.k[o] === HK.wood) && !!C.ok[o] && (k > 1 || !hInTown(X - mid, Y) && has(end, X, Y, 0)) && hMapAt(C.rd, X - C.x0, Y - C.y0) > 170 && hMapAt(C.tr0, X - C.x0, Y - C.y0) > 170; }
    for (let q = 0; q < 32 && ok; q++) ok = has(end, x + cos(q / 32 * TAU) * (r * 1.1 + 6), y + sin(q / 32 * TAU) * (r * sq * 1.1 + 6), 0);   // (and its brim with it, all the way round: no corner of the last wall stands in it)
    if (!ok || ![3, 4, 5, 6, 7].some(f => { const b = hLandShape(f, 0).bays.find(b => x - mid >= b.x0 && x - mid < b.x1); return b && abs((sg < 0 ? b.n : b.s) + 10 - abs(y - 184)) < r * sq * .45; })) continue;
    // the ground made wet, as a lake's is (66-lands.js hLakesMake), and the tiles there read again
    const i0 = floor((x - C.x0 - r * 1.6) / 16), i1 = ceil((x - C.x0 + r * 1.6) / 16), j0 = floor((y - C.y0 - r * 1.6) / 16), j1 = ceil((y - C.y0 + r * 1.6) / 16);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = i * 16 + C.x0 - x, dy = (j * 16 + C.y0 - y) / sq, d = hypot(dx, dy) / (1 + .14 * sin(atan2(dy, dx) * 3 + ph)), o = j * LW + i; fm[o] = max(fm[o], lerp(HPOOL + 1.4, fm[o], hSm(r * .62, r * 1.2, d))); }
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const o = j * C.tw + i, k = hKindPx(i * 16 + 8, j * 16 + 8, C.sites); if (k !== HK.water && k !== HK.marsh) continue; C.k[o] = k; if (k === HK.water) C.ok[o] = 0; }
    C.ponds.push({ x, y, r: round(r) });
  }
}
// what the wood by the town is laid out for, as one word (10-country.js hCountryTown: when it changes, so does the wood)
function hLandWord() { const A = hClaim(); if (!A.deep) return A.rx; hWallFix(); return HWALL.line.key; }
