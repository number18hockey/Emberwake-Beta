// ============================================================
//  THE TRAILS
//  Footpaths through the home vale. The road runs east and west through the town; from it two lanes leave, one north
//  and one south, and from the road, the lanes and each other the trails branch off: one to each place worth walking
//  to (the sanctuary's places, the old places, a glade, what can be gathered that lies off the road), each from the
//  nearest road or trail, so that they fork; and a few more close a loop, so that there are two ways round. Laid out
//  once for each country by a hand of its own, after everything else, so that the rest of it is as it always was (a
//  town kept before there were trails opens with the trails of its own country).
//  A trail is narrower than the road and sandier, with a trodden rim and a pale stone along it here and there; no tree
//  stands on it; feet are a little quicker on it than on grass, and those who find their own way take it. It is not a
//  road: the town may build on it (what is built covers it).
//  A waymark stands where each trail begins, and says where it leads.
//  And from each door of the town a path is trodden to the nearest road, trail or other path: worked out from what
//  stands, never kept, and laid again when something is built, moved or taken down.
//
//  HC.tr0   how far each point is from the nearest trail, as the roads' own map says it (10-country.js hMapAt)
//  HC.tr    the same with the door paths laid over it: what is painted, and what is walked
//  HC.tk0   for each tile: 2 where a trail runs through it, 1 where it lies beside one (the wood is opened there too);
//           HC.tk: the same with the door paths (2)
//  HC.trails  [{ pts, to, br }]: each stretch, where it leads ('' for one that closes a loop), and which branch it is of
//  HC.wmarks  the waymarks, as things that stand: [y, x, 'wmark', which way its board points, 0]; HC.wmarkTo: for each, the trails it names
// ============================================================
const HTRAIL_ROUND = 'the walk round the town';
const HTRAIL_NODE = { log: 'fallen timber', stone: 'loose stone', berry: 'a berry thicket', ore: 'an ore seam', wreck: 'an old wreck' };
// the ground kept for the square, the keep and the market place: no trail crosses it
const hTrailKept = (x, y) => { const dx = abs(x - hMid()); return (dx < 66 && y > 112 && y < 176) || (dx < 92 && y > 196 && y < 246); };

function hTrailsMake() {
  const C = HC, T = BALANCE_CONFIG.trails, mid = hMid(), cy = 184.5, R = mulberry32((SEED ^ 0x5452414c) | 0);
  C.tr0 = new Uint8Array(C.dw * C.dh).fill(255); C.tr = C.tr0; C.tk0 = new Uint8Array(C.tw * C.th); C.tk = C.tk0; C.trails = []; C.wmarks = []; C.wmarkTo = []; C.trailLoops = 0; C.trailRound = 0; C.doorSig = null; C.doorT = null; C.doorN = 0; C.trOpen = 128 + (T.clear - T.hw) * 5;   // (trOpen: nothing stands nearer a trail than this, as its map says it)
  if (!T.most) return;
  const home = C.regs.find(r => r.home), places = [...(C.sanct ? C.sanct.list : []), ...(C.wild || [])], net = [], roots = [], ends = []; let nb = 0;
  // where no trail goes: off the country, over the kept ground, into water, rock or fen, through a den, a barrow or a
  // ruin (each has its own track), or across another old place than the one it leads to (tg)
  const bad = (x, y, tg) => {
    if (!hInCountry(x, y, 24) || hTrailKept(x, y)) return true; const k = C.k[hTileOf(x, y)]; if (k === HK.water || k === HK.rock || k === HK.marsh || k === HK.bridge) return true;
    for (const s of C.sites) if (hypot(x - s.x, y - s.y) < s.r * .9) return true;
    for (const s of places) if (s !== tg && hypot(x - s.x, y - s.y) < s.r * .7) return true;
    return false;
  };
  // a stretch from a to b, wandering a little: its points, three pixels apart, or null if it would cross what it may not
  const line = (a, b, wob, ph, tg) => {
    const d = hypot(b[0] - a[0], b[1] - a[1]) || 1, n = ceil(d / 3), nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d, pts = [];
    for (let k = 0; k <= n; k++) { const t = k / n, o = sin(t * PI) * wob * (fbm(t * 3.1 + ph, ph * 1.7, 2) - .5) * 2.6, x = lerp(a[0], b[0], t) + nx * o, y = lerp(a[1], b[1], t) + ny * o; if (bad(x, y, tg)) return null; pts.push([x, y]); }
    return pts;
  };
  // (straight if it can be; else bent round whatever is in the way, to one side or the other)
  const route = (a, b, tg) => {
    const ph = R() * 90, d = hypot(b[0] - a[0], b[1] - a[1]) || 1, w = min(T.wob, d * .12);
    for (const off of [0, 60, -60, 120, -120]) {
      if (!off) { const p = line(a, b, w, ph, tg); if (p) return p; continue; }
      const m = [(a[0] + b[0]) / 2 - (b[1] - a[1]) / d * off, (a[1] + b[1]) / 2 + (b[0] - a[0]) / d * off], p1 = line(a, m, w * .5, ph, tg), p2 = p1 && line(m, b, w * .5, ph + 7, tg); if (p2) return p1.concat(p2.slice(1));
    }
    return null;
  };
  // a stretch laid: drawn into the trails' map, its tiles marked (and those either side: the wood is opened along it),
  // its points made places another trail may leave from; a waymark where it begins (mark)
  const lay = (pts, to, br, mark) => {
    const last = pts.length - 1;
    for (let k = 0; k <= last; k++) {
      const [x, y] = pts[k], q = pts[min(last, k + 1)], p = pts[max(0, k - 1)], d = hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / d, ny = (q[0] - p[0]) / d;
      hStamp(C.tr0, x - C.x0, y - C.y0, T.hw);
      for (const s of [-1, 0, 1]) { const X = x + nx * s * T.clear, Y = y + ny * s * T.clear; if (!hInCountry(X, Y, 8)) continue; const o = hTileOf(X, Y); C.tk0[o] = s ? max(C.tk0[o], 1) : 2; if (C.k[o] === HK.wood) C.k[o] = HK.grass; }
      if (k % 6 === 0 || k === last) net.push([x, y, br]);
    }
    C.trails.push({ pts: pts.filter((q, k) => k % 6 === 0 || k === last).map(q => [round(q[0]), round(q[1])]), to, br });
    if (mark && last > 8) {
      // (a little way along it, on the side that is not the kept ground: its board points the way the trail goes)
      const a = pts[0], b = pts[min(last, 5)], d = hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d, sd = hTrailKept(b[0] + nx * 9, b[1] + ny * 9) ? -1 : 1;
      const mx = round(b[0] + nx * (T.hw + 6) * sd), my = round(b[1] + ny * (T.hw + 6) * sd), near = C.wmarks.findIndex(m => hypot(m[1] - mx, m[0] - my) < T.marks);
      // (trails that begin together share the one post: it names them all)
      if (near >= 0) C.wmarkTo[near].push(C.trails.length - 1); else { C.wmarks.push([my, mx, 'wmark', pts[last][0] >= a[0] ? 0 : 1, 0]); C.wmarkTo.push([C.trails.length - 1]); }
    }
  };
  // where a trail may begin: the road through the town (but not across the square), and whatever road or track runs here already
  for (let x = -T.reach[0]; x <= T.reach[0]; x += 16) if (abs(x) > 70 && !bad(mid + x, cy)) net.push([mid + x, cy, 0]);
  for (const r of C.roads) for (const p of r.pts) if (abs(p[0] - mid) < T.reach[0] + 40 && abs(p[1] - cy) < T.reach[1] + 40 && abs(p[1] - cy) > 30 && !bad(p[0], p[1])) net.push([p[0], p[1], 0]);
  // the two lanes: one north and one south, on opposite sides of the hearth; and from the end of each the walk round the
  // town, which runs behind it to the far side of the hearth and comes back to the road there: so there is a way round
  // the town on either hand, as well as the road through it
  const sN = R() < .5 ? -1 : 1;
  for (const [sx, sy, name] of [[sN, -1, 'the north wood'], [-sN, 1, 'the south wood']]) {
    const a = [mid + sx * T.lane, cy + sy * 11], b = [mid + sx * T.lane + (R() - .5) * 60, cy + sy * T.laneLen], p = route(a, b, null);
    if (!p) continue; roots[++nb] = a; lay(p, name, nb, true); ends.push({ x: b[0], y: b[1], br: nb, src: null });
    const c = [mid - sx * (T.round[0] - 20 - R() * 30), cy + sy * (T.round[1] + (R() - .5) * 30)], d = [mid - sx * T.round[0], cy + sy * 11], p1 = route(b, c, null), p2 = p1 && route(d, c, null);
    if (p2) { lay(p1, HTRAIL_ROUND, nb, false); lay(p2, HTRAIL_ROUND, nb, true); C.trailLoops++; C.trailRound = (C.trailRound | 0) + 1; }
  }
  // the places a trail might lead to: the sanctuary's and the old places first, then a glade, then what can be gathered
  // (nothing by the road, and nothing hard by a place a trail already goes to)
  const poi = [], add = (x, y, r, name, src) => { if (abs(x - mid) > T.reach[0] || abs(y - cy) > T.reach[1] || abs(y - cy) < T.offRoad) return; if (poi.some(q => hypot(q.x - x, q.y - y) < T.apart)) return; poi.push({ x, y, r, name, src }); };
  if (C.sanct) for (const p of C.sanct.list) add(p.x, p.y, p.r * .7, HSANCT_N[p.k] || 'the overlook', p);
  for (const s of C.wild || []) add(s.x, s.y, s.r * .75, HWILD_N[s.k] || 'an old place', s);
  for (const g of C.glades || []) add(g.x, g.y, g.r * .4, 'a glade', null);
  for (const n of C.nodes) if (home && n.reg === home.id && HTRAIL_NODE[n.k]) add(n.x, n.y + 7, 9, HTRAIL_NODE[n.k], null);
  // each in turn, the nearest to a road or a trail first, from the nearest point of it: so the trails fork as they go out
  let laid = 0;
  while (poi.length && laid < T.most) {
    let b = null; for (const p of poi) for (const q of net) { const d = hypot(p.x - q[0], p.y - q[1]); if (!b || d < b.d) b = { p, q, d }; }
    if (!b) break; poi.splice(poi.indexOf(b.p), 1);
    if (b.d < b.p.r + 20 || b.d > T.link) continue;   // (on a road or a trail already; or too far off for a trail)
    const t = 1 - b.p.r / b.d, end = [lerp(b.q[0], b.p.x, t), lerp(b.q[1], b.p.y, t)], pts = route([b.q[0], b.q[1]], end, b.p.src); if (!pts) continue;
    let br = b.q[2]; if (!br) { br = ++nb; roots[br] = [b.q[0], b.q[1]]; }
    lay(pts, b.p.name, br, true); laid++; ends.push({ x: end[0], y: end[1], br, src: b.p.src });
  }
  // and a few more that close a loop: from where one trail ends to another branch's trail, or back to a road well along
  // from where its own branch left it (the nearest such first)
  const cand = [];
  for (const e of ends) for (const q of net) { const d = hypot(e.x - q[0], e.y - q[1]); if (d < T.loop[0] || d > T.loop[1] || q[2] === e.br) continue; if (!q[2] && hypot(q[0] - roots[e.br][0], q[1] - roots[e.br][1]) < 240) continue; cand.push({ e, q, d }); }
  cand.sort((a, b) => a.d - b.d); const used = new Set(); let more = 0;
  for (const c of cand) { if (more >= T.loops) break; if (used.has(c.e) || used.has(c.q[2] + ':' + c.e.br)) continue; const pts = route([c.e.x, c.e.y], [c.q[0], c.q[1]], c.e.src); if (!pts) continue; used.add(c.e); used.add(c.q[2] + ':' + c.e.br); used.add(c.e.br + ':' + c.q[2]); lay(pts, '', c.e.br, false); C.trailLoops++; more++; }
}

// the colour of a trail's pixel, or null off it. v: how far off its middle the point is, as its map says (under 128 is
// on it); sp: the pixel's own chance; n: the slow noise of the ground there. Paler than the road and narrow: a
// trodden rim, darker, with a pale stone set in it here and there
const HTRAIL_PAL = ['#8a7450', '#a8936a', '#bca97f'];   // a trail's own earth: its rim, its tread, and the tread where it is driest (sandier than the road's)
let HTRAIL_RGB = null;
function hTrailPx(v, sp, n, DR, ST) {
  if (v >= 128 + (sp - .5) * 6) return null; const P = HTRAIL_RGB || (HTRAIL_RGB = HTRAIL_PAL.map(hRgb));
  if (v > 120) return sp > .9 ? ST[5] : sp > .82 ? ST[4] : sp < .3 ? DR[3] : P[0];
  return sp < .03 ? P[0] : P[n + (sp - .5) * .4 > .5 ? 2 : 1];
}

// whether a trail (or a door's path) comes into a square of the ground, S pixels a side, with its corner at (X0, Y0)
function hTrailIn(X0, Y0, S) {
  const C = HC, m = C.tr; if (!m) return false; const i0 = max(0, (X0 >> 2) - 2), i1 = min(C.dw - 1, ((X0 + S) >> 2) + 2), j0 = max(0, (Y0 >> 2) - 2), j1 = min(C.dh - 1, ((Y0 + S) >> 2) + 2);
  for (let j = j0; j <= j1; j++) for (let i = i0, o = j * C.dw + i0; i <= i1; i++, o++) if (m[o] < 160) return true;
  return false;
}
// a waymark: a post with a board on it, pointing along its trail (lv 0: east, 1: west), a stone at its foot
HDRAW.wmark = function (K, lv, o) {
  const { rc, px } = K, Wd = HPAL.wood, S = HPAL.stone; K.begin(11, 14);
  rc(5, 2, 2, 11, Wd[3]); rc(5, 2, 1, 11, Wd[5]); rc(4, 12, 4, 2, S[2]); rc(4, 12, 3, 1, S[4]);
  if (lv) { rc(1, 3, 7, 3, Wd[4]); rc(1, 3, 7, 1, Wd[5]); px(0, 4, Wd[4]); rc(1, 5, 7, 1, Wd[2]); px(3, 4, Wd[1]); px(5, 4, Wd[1]); }
  else { rc(3, 3, 7, 3, Wd[4]); rc(3, 3, 7, 1, Wd[5]); px(10, 4, Wd[4]); rc(3, 5, 7, 1, Wd[2]); px(5, 4, Wd[1]); px(7, 4, Wd[1]); }
};
// the waymarks that stand in a square of ground (10-country.js hThings)
function hTrailMarks(list, x0, y0) { const C = HC; for (const b of C.wmarks || []) { const bx = b[1] - C.x0, by = b[0] - C.y0; if (bx >= x0 && bx < x0 + 256 && by >= y0 && by < y0 + 256) list.push(b); } }
// what a waymark under the mouse says: where its trail leads
function hTrailTipAt(mx, my) {
  const C = HC, n = BALANCE_CONFIG.trails.mark; if (!C.wmarks) return null;
  for (let i = 0; i < C.wmarks.length; i++) {
    const b = C.wmarks[i]; if (abs(b[1] - mx) >= n || my <= b[0] - 14 - n * .3 || my >= b[0] + n * .5) continue;
    const to = [...new Set(C.wmarkTo[i].map(k => C.trails[k].to))];
    return [[to.length > 1 ? 'TRAILS' : 'A TRAIL', '#fff1a8', HUI_IC.boots], ...to.map(s => ['to ' + s, HUI.dim]), ['quicker underfoot than grass', HUI.mute]];
  }
  return null;
}
// the first time the warden's feet find a trail, the fire says what it is
function hTrailTold() {
  const C = HC, u = HU.cmd; if (!C.tk || !u || HS.told.trail || u.dead || TOWN.t % 20) return;
  const o = hTileOf(u.x, u.y); if (C.tk0[o] !== 2 || C.k[o] === HK.road || hMapAt(C.tr0, u.x - C.x0, u.y - C.y0) > 134) return;
  HS.told.trail = 1; say('A trail. They leave the road here and there, and each has a waymark where it begins: one leads to timber, one to stone, one to something older.');
}

// ---------------- the paths to the town's doors ----------------
// From the door of each building of the town (not a fence, a wall, or what is set out to please the eye), the shortest way over open
// ground to a road, a trail, the square or a path already laid: round what stands, never through the wood. Laid afresh
// when what stands has changed (1-hearth.js, with the blocks); the ground is painted again only if a path has moved
function hDoorPaths() {
  const C = HC, S = HS, T = BALANCE_CONFIG.trails; if (!C.tr0 || !S || !C.k || !HFREE.wear) return;
  const tw = C.tw, i0 = HFREE.wi0, j0 = HFREE.wj0, ww = HFREE.ww, wh = HFREE.wh, n = ww * wh, mid = hMid(), blk = new Uint8Array(n), dn = new Uint8Array(n), paths = [];
  const O = q => (j0 + ((q / ww) | 0)) * tw + i0 + q % ww, cx = q => C.x0 + (i0 + q % ww) * 16 + 8, cyy = q => C.y0 + (j0 + ((q / ww) | 0)) * 16 + 8;
  // (what stands on ground of its own keeps a path off that ground: every lot put down freely, built or still going up)
  for (const key in S.lots) { const L = S.lots[key]; if (L.x === undefined) continue; const b = hLotBox(key); for (let q = 0; q < n; q++) { const x = cx(q), y = cyy(q); if (x > b[0] && x < b[2] && y > b[1] && y < b[3]) blk[q] = 1; } }
  const walk = q => { const o = O(q), k = C.k[o]; return !!HK_COST[k] && k !== HK.wood && !C.sol[o] && !blk[q]; };
  const isNet = q => { const o = O(q); if (C.k[o] === HK.road || C.tk0[o] === 2 || dn[q]) return true; const dx = (cx(q) - mid) / 82, dy = (cyy(q) - 174) / 46; return dx * dx + dy * dy < 1; };
  const dist = new Float32Array(n), prev = new Int32Array(n), keys = Object.keys(S.lots).filter(k => { const L = S.lots[k]; return L.x !== undefined && L.lv > 0 && HB[L.k] && !HB[L.k].run && !HB[L.k].decor; }).sort((a, b) => hLotNum(a) - hLotNum(b));
  for (const key of keys) {
    const L = S.lots[key];
    const si = ((L.x - C.x0) >> 4) - i0, sj = ((L.y + 6 - C.y0) >> 4) - j0; if (si < 0 || sj < 0 || si >= ww || sj >= wh) continue;
    // (it sets out from the first open tile before the door: the tile of the door itself may be the building's own)
    let st = -1; for (let d = 0; d < 3 && st < 0 && sj + d < wh; d++) { const q = (sj + d) * ww + si; if (!C.sol[O(q)] && !blk[q]) st = q; } if (st < 0 || isNet(st)) continue;
    // (the nearest of them, over the tiles: a step aslant only where both tiles beside it are open)
    dist.fill(1e9); dist[st] = 0; prev[st] = -1; const open = [st]; let goal = -1;
    while (open.length) {
      let bi = 0; for (let k = 1; k < open.length; k++) if (dist[open[k]] < dist[open[bi]]) bi = k; const q = open[bi]; open[bi] = open[open.length - 1]; open.pop();
      if (q !== st && isNet(q)) { goal = q; break; } if (dist[q] >= T.doorMost) continue; const x = q % ww, y = (q / ww) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue; const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= ww || Y >= wh) continue; const p = Y * ww + X; if (!walk(p)) continue;
        if (dx && dy && (!walk(y * ww + X) || !walk(Y * ww + x))) continue; const d = dist[q] + (dx && dy ? 1.42 : 1); if (d < dist[p]) { if (dist[p] > 9e8) open.push(p); dist[p] = d; prev[p] = q; }
      }
    }
    if (goal < 0) continue;
    let pts = []; for (let q = goal; q >= 0; q = prev[q]) { pts.push([cx(q), cyy(q)]); if (q !== goal) dn[q] = 1; } pts.reverse(); pts[0] = [L.x, L.y + 3];
    // (its corners rounded off, twice over, so that it does not run in squares)
    for (let r = 0; r < 2 && pts.length > 2; r++) { const sm = [pts[0]]; for (let k = 0; k < pts.length - 1; k++) { const a = pts[k], c = pts[k + 1]; sm.push([a[0] * .75 + c[0] * .25, a[1] * .75 + c[1] * .25], [a[0] * .25 + c[0] * .75, a[1] * .25 + c[1] * .75]); } sm.push(pts[pts.length - 1]); pts = sm; }
    paths.push(pts);
  }
  const sig = paths.map(p => p.map(q => round(q[0]) + ',' + round(q[1])).join(' ')).join('|'); C.doorN = paths.length; if (C.doorSig === sig) return; C.doorSig = sig;
  // the trails' map and tiles as the country made them, over the town's ground, and the paths laid on them
  if (C.tr === C.tr0) C.tr = new Uint8Array(C.tr0); if (C.tk === C.tk0) C.tk = new Uint8Array(C.tk0);
  const gx0 = max(0, (i0 * 16 - 32) >> 2), gx1 = min(C.dw, ((i0 + ww) * 16 + 32) >> 2), gy0 = max(0, (j0 * 16 - 32) >> 2), gy1 = min(C.dh, ((j0 + wh) * 16 + 32) >> 2);
  for (let y = gy0; y < gy1; y++) C.tr.set(C.tr0.subarray(y * C.dw + gx0, y * C.dw + gx1), y * C.dw + gx0);
  for (const p of paths) for (let k = 0; k < p.length - 1; k++) { const a = p[k], b = p[k + 1], d = hypot(b[0] - a[0], b[1] - a[1]), m = max(1, ceil(d / 2)); for (let s = 0; s <= m; s++) hStamp(C.tr, lerp(a[0], b[0], s / m) - C.x0, lerp(a[1], b[1], s / m) - C.y0, T.door); }
  const was = C.doorT && C.doorT.length === n ? C.doorT : null; C.doorT = dn;
  for (let q = 0; q < n; q++) { const o = O(q); C.tk[o] = dn[q] ? 2 : C.tk0[o]; if ((was ? was[q] : 0) !== dn[q]) hWearLvSet(q); }
  C.map = null; const X0 = i0 * 16 - 16, X1 = (i0 + ww) * 16 + 16, Y0 = j0 * 16 - 16, Y1 = (j0 + wh) * 16 + 16;
  for (const m of [C.chunks, C.things]) for (const [key, v] of m) if (v.x1 > X0 && v.x0 < X1 && v.y1 > Y0 && v.y0 < Y1) { if (m === C.chunks) hChunkRedo(key); else m.delete(key); }   // (the ground painted again, and what stands on it looked at again: no bush is left on a path)
}
