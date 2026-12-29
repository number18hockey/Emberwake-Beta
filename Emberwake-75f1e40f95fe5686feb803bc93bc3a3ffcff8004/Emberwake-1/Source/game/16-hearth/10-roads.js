// ============================================================
//  THE HEARTH: roads that wander.
//  In the older countries the middle of each region is joined to the next by a road, across and down, and from above the
//  roads are a net drawn with a ruler. From the fourth kind of country on (HC.cv 4) they are laid the way roads come to
//  be: first the old road, out of the two ends of the street, by a heart in each column of regions and off over the
//  country's edge; then from every other heart, the nearest first, the easiest way over the ground to whatever road is
//  there already. So they fork, lean toward home, go round high ground and standing water, come together at the bridges,
//  and end at the places they were made for. Then a few more are trodden where the way round was long, and a few go off
//  over the edge. Where the easy ground lies is each world's own, and so is how much there is of each.
//    hRoadsMake   seats the hearts of the regions and the main place by each, lays the roads, and gives back what is
//                 needed for the other places: { room, tracks }   (10-country.js hCountryMake asks, once the land and
//                 the rivers are there)
//  What holds because of the way it is done:
//    every heart is on a road and every road comes to the street, for each is led to one that is there already;
//    a way is always found: ground that should be left alone is dear, and nothing is shut but the country's rim;
//    a river is crossed at a bridge, square to the stream and straight, and nowhere else;
//    the same seed gives the same roads in everybody's game: what a cell costs is a whole number, so that the last bit of
//    somebody's sine cannot send a road another way.
//  x and y in here are the country's own pixels, measured from its top left corner.
// ============================================================
function hRoadsMake() {
  const C = HC, B = BALANCE_CONFIG.world.roads, R = mulberry32((SEED ^ 0x524f4144) | 0), W = C.W, H = C.H, X0 = C.x0, Y0 = C.y0, mx = W / 2, my = H / 2 + .5, hi = (HREG.cols - 1) >> 1, hj = (HREG.rows - 1) >> 1, some = q => q[0] + R() * (q[1] - q[0]);
  // the rivers: how far across each runs at a height, how it leans there, and how far a point is from the nearest one's middle
  const RV = C.rivers.map(P => y => { const k = clamp((y + 24) / 32, 0, P.length - 1.001), i = k | 0; return lerp(P[i][0], P[i + 1][0], k - i) - X0; }), lean = (f, y) => (f(y + 24) - f(y - 24)) / 48;
  const river = (x, y) => { let d = 1e9; for (const f of RV) { const e = abs(x - f(y)); if (e > 260) continue; const s = lean(f, y); d = min(d, e / sqrt(1 + s * s)); } return d; };

  // ---- the heart of each region, and its main place beside it ----
  // on dry, level ground, clear of the rivers and of one another. A walled place lies to the north of its heart, a little to
  // one side, so that its gate looks down on the road; any other lies on whichever side it fell. The best of some tries,
  // the first good one if there is one
  const bad = (x, y) => { const w = hFm(x, y); return max(0, w - HPOOL + .25) * 8 + max(0, w - 1.1) * .3 + max(0, hFh(x, y) - 1.2) * 2; }, seats = [];   // (water worst, marsh hardly)
  for (const s of C.sites) {
    const reg = C.regs[s.reg], t = hCastleTier(s), T = t ? HCT[t === 'fortress' && reg.ring >= 3 ? 'grand' : t] : null, x0 = reg.x - X0, y0 = reg.y - Y0, m = B.inset, sd = reg.ring === 1 && reg.j === hj ? reg.i - hi : 0; let best = null, bv = 1e9;
    for (let k = 0; k < (T ? 240 : 120) && bv > 0; k++) {
      const x = sd ? x0 + HREG.w / 2 + sd * R() * (HREG.w / 2 - m) : x0 + m + R() * (HREG.w - m * 2), y = y0 + m + R() * (HREG.h - m * 2), a = R() * TAU, d = s.r + some(B.main);   // (sd: the two on the town's own road lie only further out, as they always did)
      const px = T ? x + (R() - .5) * T.H : x + cos(a) * d, py = T ? y - T.S - 48 - some(B.gate) : y + sin(a) * d, b = T ? [px - T.H - 54, py + T.N - 54, px + T.H + 54, py + T.S + 44] : [px - s.r, py - s.r, px + s.r, py + s.r];
      let v = bad(x, y) * 3 + (max(0, 140 - river(x, y)) + max(0, B.home - hypot(x - mx, y - my)) + max(0, B.home - 60 - hypot(px - mx, py - my)) + max(0, 40 - b[0], 40 - b[1], b[2] - W + 40, b[3] - H + 40)) / 9;
      for (let q = 0; q < 25 && v < bv; q++) { const qx = lerp(b[0], b[2], (q % 5) / 4), qy = lerp(b[1], b[3], floor(q / 5) / 4); v += bad(qx, qy) + max(0, 80 - river(qx, qy)) / 9; }
      for (const q of seats) v += max(0, B.apart - hypot(q.x - x, q.y - y)) / 90 + (b[0] < q.b[2] + 40 && b[2] > q.b[0] - 40 && b[1] < q.b[3] + 40 && b[3] > q.b[1] - 40 ? 3 : 0);
      if (v < bv) { bv = v; best = { x, y, px, py, b, r: T ? 0 : s.r, T }; }
    }
    seats.push(best); reg.cx = round(best.x + X0); reg.cy = round(best.y + Y0); s.x = round(best.px + X0); s.y = round(best.py + Y0);
  }
  C.walls = seats.filter(q => q.T).map(q => [q.px + X0 - q.T.H - 16, q.py + Y0 + q.T.N - 16, q.px + X0 + q.T.H + 16, q.py + Y0 + q.T.S + 44]);   // (the ground 41-castles.js hCastleSpot wants for each: hWallsNear)

  // ---- the lattice: its cells, and what each costs to lay a road over (10: the best there is; 0: shut) ----
  // (each cell's middle lies a little way off from where a ruler would put it, so that the straightest way over them bends)
  const g = B.cell, gw = ceil(W / g), gh = ceil(H / g), N = gw * gh, c = new Uint16Array(N), CX = new Float64Array(N), CY = new Float64Array(N), side = new Uint8Array(N), n0 = [0, 0, 0, 0, 0, 0, 0, 0].map(() => R() * 900), big = some(B.big);
  const rim = (x, y) => min(x, y, W - x, H - y);
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const o = j * gw + i, x = (i + .5) * g, y = (j + .5) * g, a = B.bend[0] * min(1, rim(x, y) / 200), z = B.bend[1]; CX[o] = x + (vnoise(x * z + n0[4], y * z + n0[5]) - .5) * a; CY[o] = y + (vnoise(x * z + n0[6], y * z + n0[7]) - .5) * a; }
  // (the nearest cell to a point, on the point's own side of the rivers; any: a place's ground will do)
  const cell = (x, y, any) => { const i = floor(x / g), j = floor(y / g); let q = 0, b = -1, bd = 1e9; for (const f of RV) if (x > f(y)) q++; for (let v = clamp(j - 2, 1, gh - 2); v <= clamp(j + 2, 1, gh - 2); v++) for (let u = clamp(i - 2, 1, gw - 2); u <= clamp(i + 2, 1, gw - 2); u++) { const o = v * gw + u, dx = CX[o] - x, dy = CY[o] - y, d = dx * dx + dy * dy; if (d < bd && side[o] === q && (any || c[o] < B.shut)) { bd = d; b = o; } } return b < 0 && !any ? cell(x, y, 1) : b; };
  for (let j = 1; j < gh - 1; j++) for (let i = 1; i < gw - 1; i++) {
    const o = j * gw + i, x = CX[o], y = CY[o], h = hFh(x, y), w = hFm(x, y), d = river(x, y), vale = (f, k, m) => min(1, abs(fbm(x * f + n0[k], y * f + n0[k + 1], 2) - .5) * m);   // (vale: 0 along lines that wind over the country, as a valley does, more the further off them)
    let v = 10 + B.wander * (vale(big, 0, 6) + .6 * vale(B.small, 2, 5));
    v += (h > HROCK ? B.rock : max(0, h - .9) * B.rock * .4) + (w > HPOOL - .3 ? B.pool : w > HMARSH ? B.bank : 0) + (d < 100 ? B.bank : 0) + max(0, 1 - rim(x, y) / 200) * B.rock;
    if (abs(x - mx) < B.town[0] && y - my > B.town[1] && y - my < B.town[2]) v += B.shut;
    c[o] = round(v); if (d < 46) side[o] = 9; else for (const f of RV) if (x > f(y)) side[o]++;   // (side: how many rivers lie to the west of it; 9: it lies in one)
  }
  // (the ground of a place, which no road runs over: a ring of it, or the box its walls stand in)
  const shut = q => { for (let j = max(1, floor(q.b[1] / g) - 2); j <= min(gh - 2, floor(q.b[3] / g) + 2); j++) for (let i = max(1, floor(q.b[0] / g) - 2); i <= min(gw - 2, floor(q.b[2] / g) + 2); i++) { const o = j * gw + i, x = CX[o], y = CY[o]; if (q.r ? hypot(x - q.px, y - q.py) < q.r + 24 : x > q.b[0] && x < q.b[2] && y > q.b[1] && y < q.b[3]) c[o] = max(c[o], B.shut); } };
  for (const q of seats) shut(q);
  // where the rivers can be crossed: every so often along each, where it runs straightest and most nearly north and the banks are good
  const jump = new Map();
  for (const f of RV) for (let y = 120 + R() * B.bridge[0]; y < H - 120; y += some(B.bridge)) {
    let J = null, bv = 1e9; for (let k = -5; k <= 5; k++) { const Y = y + k * 22, s = lean(f, Y), u = sqrt(1 + s * s), X = f(Y), nx = 1 / u, ny = -s / u, a = cell(X - nx * 84, Y - ny * 84), b = cell(X + nx * 84, Y + ny * 84), v = round(abs(s) * 60 + abs(lean(f, Y + 40) - lean(f, Y - 40)) * 200) + c[a] + c[b]; if (v < bv) { bv = v; J = { x: X, y: Y, nx, ny, a, b, on: 0 }; } }
    if (J && J.a !== J.b && bv < B.shut && !jump.has(J.a) && !jump.has(J.b)) { jump.set(J.a, J); jump.set(J.b, J); }
  }
  const over = (p, o) => { const J = jump.get(o); return J && (J.a === o ? J.b : J.a) === p ? J : null; };   // (the bridge between two cells, if there is one)

  // ---- the easiest ways: a search outward over the cells, the cheapest to come to first ----
  // net: the cells a road runs through; NX, NY: the point of it nearest the middle of each; far: how far that is from the fire
  const net = new Uint8Array(N), far = new Int32Array(N), near = new Float64Array(N), NX = new Float64Array(N), NY = new Float64Array(N), D = new Int32Array(N), from = new Int32Array(N), run = new Int32Array(N), q = [], qk = []; let turn = 0, key = 0;
  const put = (o, v, p) => { if (run[o] === turn && v >= D[o]) return; run[o] = turn; D[o] = v; from[o] = p; let i = q.length; q.push(o); qk.push(v); while (i) { const u = (i - 1) >> 1; if (qk[u] <= v) break; q[i] = q[u]; qk[i] = qk[u]; i = u; } q[i] = o; qk[i] = v; };
  const get = () => { const top = q[0], o = q.pop(), k = qk.pop(), n = q.length; if (!n) { key = k; return o; } key = qk[0]; let i = 0; for (;;) { let u = i * 2 + 1; if (u >= n) break; if (u + 1 < n && qk[u + 1] < qk[u]) u++; if (qk[u] >= k) break; q[i] = q[u]; qk[i] = qk[u]; i = u; } q[i] = o; qk[i] = k; return top; };
  const from0 = () => { turn++; q.length = qk.length = 0; }, trail = o => { const P = [o]; while (from[o] >= 0) P.push(o = from[o]); return P; };
  // from one cell to another (to: -1, to the nearest road there is). sd: outward from the town, and never back toward it if
  // that can be helped (the old road). go: along the roads there are where they serve, and never far aside (lim: the cells it keeps to)
  const way = (at, to, sd, go) => {
    from0(); put(at, 0, -1); const lim = go ? [min(at % gw, to % gw) - 14, min(floor(at / gw), floor(to / gw)) - 14, max(at % gw, to % gw) + 14, max(floor(at / gw), floor(to / gw)) + 14] : null;
    while (q.length) {
      const o = get(); if (key > D[o]) continue; if (o === to || (to < 0 && net[o] && o !== at)) return trail(o).reverse();
      const J = jump.get(o), k0 = go && net[o] ? B.old : c[o], i = o % gw, j = (o - i) / gw, v = key;
      for (let d = 0; d < 8; d++) { const x = HPF_DX[d], y = HPF_DY[d], p = o + x + y * gw; if (!c[p] || (lim && (i + x < lim[0] || i + x > lim[2] || j + y < lim[1] || j + y > lim[3]))) continue; put(p, v + (k0 + (go && net[p] ? B.old : c[p])) * (d < 4 ? 5 : 7) * (x * sd < 0 ? 4 : 1) + (side[p] === side[o] ? 0 : B.river), o); }
      if (J) put(J.a === o ? J.b : J.a, v + (go && J.on ? B.old * 40 : B.cross), o);
    }
    return null;
  };

  // ---- a way made a line: points three pixels apart, from p to q exactly ----
  // its corners worn round, then bent a little this way and that; over a river it is straight, and square to the stream
  const worn = (Q, w) => { const n = Q.length, sx = [0], sy = [0]; for (let k = 0; k < n; k++) { sx.push(sx[k] + Q[k][0]); sy.push(sy[k] + Q[k][1]); } return Q.map((z, k) => { const r = min(w, k, n - 1 - k), m = 2 * r + 1; return [(sx[k + r + 1] - sx[k - r]) / m, (sy[k + r + 1] - sy[k - r]) / m]; }); };
  const dots = L => { const Q = [L[0]]; for (let k = 1; k < L.length; k++) { const a = L[k - 1], b = L[k], n = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / 3)); for (let i = 1; i <= n; i++) Q.push([lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)]); } return Q; };
  const line = (P, p, e, wob) => {
    const legs = [[p]]; let L = legs[0], out = [];
    for (let k = 1; k < P.length; k++) {
      const J = over(P[k - 1], P[k]), s = J && J.b === P[k] ? 1 : -1, z = t => [J.x + J.nx * s * t, J.y + J.ny * s * t], last = k === P.length - 1;
      if (J) { J.on = 1; if (L.length > 1) { L.pop(); L.push(z(-112)); } L.push(z(-56)); legs.push(L = [z(56)]); if (!last) L.push(z(112)); } else if (!last) L.push([CX[P[k]], CY[P[k]]]);
    }
    L.push(e);
    for (const l of legs) {
      const S = worn(worn(dots(l), 13), 9), n = S.length, ph = R() * 900;
      const Q = S.map((a, k) => { const u = S[max(0, k - 3)], v = S[min(n - 1, k + 3)], d = hypot(v[0] - u[0], v[1] - u[1]) || 1, o = (fbm(k * 3 * B.fine + ph, ph * 1.7, 2) - .5) * 2.6 * wob * min(1, k / 24, (n - 1 - k) / 24); return [a[0] - (v[1] - u[1]) / d * o, a[1] + (v[0] - u[0]) / d * o]; });
      out = out.length ? out.concat(dots([out[out.length - 1], Q[0]]).slice(1, -1), Q) : Q;
    }
    return out;
  };
  // a line laid: drawn into the roads' map, and its cells made the network's (f, e: how far from the fire it begins and ends).
  // Gives the cells that are new. (Not on a bridge: nothing joins a road there)
  const mark = (x, y, f, add) => { if (river(x, y) < 46) return; const o = cell(x, y, 1); if (o < 0) return; const d = hypot(x - CX[o], y - CY[o]); if (net[o] && d >= near[o]) return; if (!net[o] && add) add.push(o); net[o] = 1; near[o] = d; NX[o] = x; NY[o] = y; far[o] = round(f); };
  const lay = (Q, hw, f, e) => { const pts = [], n = Q.length - 1, add = []; Q.forEach(([x, y], k) => { hStamp(C.rd, x, y, hw); if (k % 8 === 0 || k === n) pts.push([x + X0, y + Y0]); if (k % 3 === 0 || k === n) mark(x, y, lerp(f, e, k / n), add); }); C.roads.push({ pts, hw }); return add; };

  // (the road there is close by a cell, on its side of the rivers: the cell of it, or -1)
  const beside = o => { if (net[o]) return o; let b = -1, bd = B.near; for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const p = o + u + v * gw; if (!net[p] || side[p] !== side[o]) continue; const d = hypot(NX[p] - CX[o], NY[p] - CY[o]); if (d < bd) { bd = d; b = p; } } return b; };
  // (a way from where it leaves the roads there are for good: for as long as it would run close beside one, that one serves)
  const off = P => { let s = P[0], n = 1; P.forEach((p, k) => { const z = beside(p); if (z >= 0) { s = z; n = z === p ? k + 1 : k; } }); return [s].concat(P.slice(n)); };
  const ford = P => P.some((o, i) => i && side[o] !== side[P[i - 1]] && !over(P[i - 1], o));   // (whether it steps into a river away from its bridges)
  // (where roads meet: C.forks, in the world's pixels. A shrine stands by one, 31-wild-places.js. The second road at a heart
  // only leads on from it: with the third they meet there)
  const heart = new Map(), met = new Set(), fork = o => { if (heart.has(o) && !met.has(o)) met.add(o); else C.forks.push([round(NX[o] + X0), round(NY[o] + Y0)]); }; C.forks = [];

  // ---- the old road ----
  // (the street is there already, 10-country.js: others may meet it at its two ends, past the town's ground)
  for (let x = B.town[0]; x <= 800; x += 4) for (const sd of [-1, 1]) mark(mx + sd * x, my, x);
  const old = new Set(), c1 = c.slice();
  for (const sd of R() < .5 ? [-1, 1] : [1, -1]) {
    let j = hj, P = [cell(mx + sd * 800, my), cell(mx + sd * 900, my)], last = null; const by = [], S = [];
    // (a piece of it, on to a cell. The ground beside what there is of it is dear from then on, so that it leads on from a heart, and not back the way it came)
    const on = e => { const A = way(P[P.length - 1], e, sd, 0).slice(1); P = P.concat(A); for (const p of A.slice(0, -3)) for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const z = p + u + v * gw; if (c[z]) c[z] = c1[z] + B.twice; } };
    for (let i = hi + sd; i >= 0 && i < HREG.cols; i += sd) { if (last) j = clamp(j + floor(R() * 3) - 1, 0, HREG.rows - 1); last = C.regs[j * HREG.cols + i]; on(cell(last.cx - X0, last.cy - Y0)); by.push(last); old.add(last.id); }
    const y = clamp(last.cy - Y0 + (R() - .5) * 700, 300, H - 300), e = cell(sd < 0 ? 0 : W, y); on(e);
    for (const p of P.concat(e)) if (S.length > 1 && S[S.length - 2] === p) S.pop(); else S.push(p);   // (up to a heart and back by the same way: it goes straight on)
    const Q = line(S, [mx + sd * 800, my], [sd < 0 ? -30 : W + 30, y], B.wob); lay(Q, 10, 800, 800 + Q.length * 3);
    // (a heart it passes close by goes to where the road is; one that it leaves further to one side is joined to it below, as every other is)
    for (const reg of by) { let b = Q[0], bd = 1e9; for (const z of Q) { const d = hypot(z[0] + X0 - reg.cx, z[1] + Y0 - reg.cy); if (d < bd) { bd = d; b = z; } } if (bd > B.near) { old.delete(reg.id); continue; } reg.cx = round(b[0] + X0); reg.cy = round(b[1] + Y0); const o = cell(b[0], b[1]); heart.set(o, reg); met.add(o); }
  }
  c.set(c1);
  // ---- from every other heart to the roads there are ----
  // One search outward from all of them at once: the heart it comes to first is joined, by the way it came; that road is
  // then one more to set out from, and so on. A road that sets out from a heart is cheaper than one that forks off between
  // two (B.fork), and one near home than one far out (B.lean)
  const want = new Map(); for (const reg of C.regs) if (!reg.home && !old.has(reg.id)) want.set(cell(reg.cx - X0, reg.cy - Y0), reg);
  const out0 = o => { run[o] = 0; put(o, round(far[o] * B.lean) + (heart.has(o) ? 0 : B.fork), -1); };
  from0(); for (let o = 0; o < N; o++) if (net[o]) out0(o);
  while (want.size && q.length) {
    const o = get(); if (key > D[o]) continue; const reg = want.get(o), v = key;
    if (reg) {
      let b = beside(o); want.delete(o);
      if (b >= 0) { reg.cx = round(NX[b] + X0); reg.cy = round(NY[b] + Y0); met.add(b); }   // (a road runs by it: it is on that)
      else { const S = off(trail(o).reverse()), s = S[0], Q = line(S, [NX[s], NY[s]], [reg.cx - X0, reg.cy - Y0], B.wob); fork(s); for (const a of lay(Q, 6, far[s], far[s] + Q.length * 3)) out0(a); b = o; }
      heart.set(b, reg); out0(b); continue;
    }
    for (let d = 0; d < 8; d++) { const p = o + HPF_DX[d] + HPF_DY[d] * gw; if (c[p] && !net[p]) put(p, v + (c[o] + c[p]) * (d < 4 ? 5 : 7) + (side[p] === side[o] ? 0 : B.river), o); }
    const J = jump.get(o); if (J) { const p = J.a === o ? J.b : J.a; if (!net[p]) put(p, v + B.cross, o); }
  }
  // ---- a few more, where the way round was long: between two neighbours, those parts of the way that are not a road already ----
  const pairs = []; for (const a of C.regs) for (const [ex, ey] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) { const b = C.regs.find(z => z.i === a.i + ex && z.j === a.j + ey); if (b && !a.home && !b.home) pairs.push([a, b]); }
  let more = round(some(B.loops));
  for (const [a, b] of hShuffle(pairs, R)) {
    if (more <= 0) break; const P = way(cell(a.cx - X0, a.cy - Y0), cell(b.cx - X0, b.cy - Y0), 0, 1), cut = []; if (!P || ford(P)) continue;
    let n = 0; for (let k = 1, s = 0; k < P.length; k++) if (beside(P[k]) < 0) { if (!s) s = k; n++; } else { if (s && k - s > 2) cut.push(P.slice(s - 1, k + 1)); s = 0; }
    if (!cut.length || n < B.least || n > B.most) continue; more--;
    for (const S of cut) { const u = beside(S[0]), v = beside(S[S.length - 1]); if (u === v) continue; if (u !== S[0]) S.unshift(u); if (v !== S[S.length - 1]) S.push(v); lay(line(S, [NX[u], NY[u]], [NX[v], NY[v]], B.wob), 6, far[u], far[v]); fork(u); fork(v); }
  }
  // ---- and a few that go off over the country's edge, besides the old road ----
  for (const reg of hShuffle(C.regs.filter(z => z.ring === hi && !old.has(z.id)), R).slice(0, round(some(B.out)))) {
    const x = reg.cx - X0, y = reg.cy - Y0, k = (R() - .5) * 600, [ex, ey] = reg.j === 0 ? [clamp(x + k, 60, W - 60), -30] : reg.j === HREG.rows - 1 ? [clamp(x + k, 60, W - 60), H + 30] : [reg.i ? W + 30 : -30, clamp(y + k, 60, H - 60)];
    const e = cell(ex, ey), P = way(cell(x, y), e, 0, 1); if (!P || ford(P)) continue; const S = off(P), u = S[0]; if (S.length < 4) continue; const Q = line(S.concat(e), [NX[u], NY[u]], [ex, ey], B.wob); lay(Q, 6, far[u], far[u] + Q.length * 3); fork(u);
  }
  // ---- the other places: whether there is room for one (no road runs over its ground; nice: nor does it lie high, or in standing water) ----
  const room = (x, y, nice) => {
    if (hWallsNear(x, y, HSITE_R.barrow + 30)) return false; x -= X0; y -= Y0; if (nice && (hFh(x, y) > HROCK - .2 || hFm(x, y) > HPOOL - .4 || river(x, y) < 110)) return false; if (hMapAt(C.rd, x, y) < 240) return false;
    for (const d of [42, 84]) for (let k = 0; k < 12; k++) if (hMapAt(C.rd, x + cos(k * PI / 6) * d, y + sin(k * PI / 6) * d) < 240) return false; return true;
  };
  // and a track to each from the nearest road, or track. (Not to a stronghold: its own comes from its gate, 41-castles.js)
  const tracks = () => {
    for (const s of C.sites) if (!s.main) { const px = s.x - X0, py = s.y - Y0; shut({ px, py, r: s.r, b: [px - s.r, py - s.r, px + s.r, py + s.r] }); }
    for (const s of C.sites) {
      if (hCastleTier(s)) continue; const p = [s.x - X0, s.y - Y0], a = cell(p[0], p[1], 1), P = net[a] ? [a, a] : way(a, -1, 0, 0), e = P[P.length - 1], Q = line(P, p, [NX[e], NY[e]], B.wob * .7); if (Q.length > 3) lay(Q, 4, far[e] + Q.length * 3, far[e]);
    }
  };
  return { room, tracks };
}
// whether a point of the world lies within m of the ground of a walled place, as it was planned (HC.walls): the lakes, the
// old places and the lesser places of such a country keep off it, so that the walls can stand where they were meant to
const hWallsNear = (x, y, m) => HC.cv > 3 && HC.walls.some(b => hypot(max(b[0] - x, 0, x - b[2]), max(b[1] - y, 0, y - b[3])) < m);
// how the lands of such a country lie (10-country.js hCountryMake asks). In the older countries each fills its region's square.
// Here each lies about a middle of its own, some way off its region's, and reaches as far as that is nearer than any other
// (one reaches further than the next), along borders that waver; and where two are about as near they run into one another,
// as they always did. Worked out every 64 pixels, and read between. B: what each region's land does to the fields (HBIO).
// Gives what to ask of a point: its five numbers
function hLandsLie(B) {
  const C = HC, Q = BALANCE_CONFIG.world.lie, R = mulberry32((SEED ^ 0x4c494533) | 0), n = [0, 0, 0, 0].map(() => R() * 900), w = ceil(C.W / 64) + 1, h = ceil(C.H / 64) + 1, F = new Float32Array(w * h * 5), D = B.map(() => 0), out = [0, 0, 0, 0, 0], a = Q.wave[0], f = Q.wave[1];
  const P = C.regs.map(r => { const k = r.home ? 0 : 1, any = m => (R() - .5) * 2 * m * k; return [r.x - C.x0 + HREG.w / 2 + any(Q.off), r.y - C.y0 + HREG.h / 2 + any(Q.off), any(Q.more)]; });
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = i * 64, y = j * 64, X = x + (fbm(x * f + n[0], y * f + n[1], 2) - .5) * a, Y = y + (fbm(x * f + n[2], y * f + n[3], 2) - .5) * a; let m = 1e9, s = 0;
    for (let k = 0; k < P.length; k++) { const p = P[k], dx = X - p[0], dy = Y - p[1], d = D[k] = sqrt(dx * dx + dy * dy) - p[2]; if (d < m) m = d; }
    out.fill(0); for (let k = 0; k < P.length; k++) { const t = 1 - (D[k] - m) / Q.blend, u = t * t * (3 - 2 * t); if (t > 0) { s += u; for (let q = 0; q < 5; q++) out[q] += B[k][q] * u; } }
    for (let q = 0; q < 5; q++) F[(j * w + i) * 5 + q] = out[q] / s;
  }
  return (x, y) => { const i = min(w - 2, floor(x / 64)), j = min(h - 2, floor(y / 64)), u = x / 64 - i, v = y / 64 - j; for (let q = 0, o = (j * w + i) * 5; q < 5; q++, o++) out[q] = lerp(lerp(F[o], F[o + 5], u), lerp(F[o + w * 5], F[o + w * 5 + 5], u), v); return out; };
}
// whether a point of the world is ashen ground: in the older countries all of a region of ash, here wherever the ash lies
const hAshAt = (x, y) => HC.cv < 4 ? hRegAt(x, y).bio === 'ash' : HC.fa[clamp(round((y - HC.y0) / 16), 0, HC.th) * (HC.tw + 1) + clamp(round((x - HC.x0) / 16), 0, HC.tw)] > 127;
