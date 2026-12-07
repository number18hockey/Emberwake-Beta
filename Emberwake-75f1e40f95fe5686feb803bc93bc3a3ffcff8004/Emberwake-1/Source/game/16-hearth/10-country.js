// ============================================================
//  THE HEARTH: the country.
//  The town stands in the middle of a country five regions across and three deep, all of it seen from above and
//  all of it made from the world's seed: woods, moors, fens, crags and the ashen land the dark has taken, two
//  rivers, the old road running east and west through the town, and the tracks that join one region to the next.
//    hCountryMake   makes it (once for each world)            hCountryTown   the town's own ground, again, as the light grows
//    HC.k           what each 16-pixel tile is (HK)            hKindAt / hCostAt / hFree   what is underfoot, and whether one can stand there
//    hPath          a way from here to there (A*)              hWalkLine      whether the straight line is as good
//    hChunk         the ground, painted a square at a time     hThings        what stands on it: trees, crags, reeds
//    HC.sites       the places of the country                  HC.nodes       what can be gathered, and where
//    HC.blocks      what cannot be walked through: buildings, walls, gates
//  x and y are the world's own pixels; lx and ly are the country's, measured from its top left corner (HC.x0, HC.y0).
// ============================================================
const HREG = { cols: 5, rows: 3, w: 1536, h: 1024 };
const HK = { grass: 0, road: 1, wood: 2, water: 3, rock: 4, marsh: 5, bridge: 6 };
const HK_COST = [1, .8, 2.2, 0, 0, 1.7, .85];   // how slow each is to cross (0: it cannot be crossed)
// what a region's kind of land does to the country's three fields, in spreads of each: [woods, rock, wet, ash, dry]
const HBIO = { vale: [-.1, -.6, -.5, 0, 0], wood: [.9, -.4, -.2, 0, 0], moor: [-.9, .1, -.3, 0, .85], fen: [-.2, -.8, 1.1, 0, .12], crag: [-.3, 1.1, -.6, 0, .55], ash: [-.5, .3, -.3, 1, .3] };
const HBIO_N = { vale: 'vale', wood: 'misty pinewood', moor: 'windswept moor', fen: 'cursed marsh', crag: 'ancient highlands', ash: 'ruined borderlands' };
const HWOOD = .2, HROCK = 1.5, HMARSH = 1.3, HPOOL = 2;
const HC = { key: null, x0: 0, y0: 0, W: HREG.cols * HREG.w, H: HREG.rows * HREG.h, tw: 0, th: 0, k: null, sol: null, gt: null, ok: null, fw: null, fh: null, fm: null, fa: null, fd: null, rd: null, wt: null, dw: 0, dh: 0, regs: [], sites: [], nodes: [], roads: [], rivers: [], blocks: [], gates: {}, bgrid: new Map(), chunks: new Map(), things: new Map(), map: null, mapKey: '', lit: -1, use: 0, painted: 0, rows: 0 };
const hSm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function hShuffle(a, R) { for (let i = a.length - 1; i > 0; i--) { const j = floor(R() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
const HREG_PRE = ['Alder', 'Crow', 'Harrow', 'Wend', 'Stag', 'Thorn', 'Mire', 'Hollow', 'Raven', 'Bracken', 'Elder', 'Fallow', 'Grey', 'Cold', 'Wither', 'Kettle', 'Marrow', 'Dun', 'Wolf', 'Sallow', 'Black', 'Rook', 'Hob', 'Long'];
const HREG_SUF = { vale: ['vale'], wood: ['wood', 'holt', 'shaw', 'weald'], moor: [' Moor', ' Heath', 'down', ' Fell'], fen: ['fen', 'mere', ' Marsh', 'water'], crag: [' Crag', 'stone', ' Tor', 'scar'], ash: [' Waste', 'ash', ' Barrows', 'blight'] };
let HF_w = 0, HF_h = 0, HF_m = 0, HF_a = 0, HF_d = 0;
// the three fields (and how ashen and how dry the land is) at a point, read off the lattice
function hFields(lx, ly) {
  const C = HC, tx = clamp(lx >> 4, 0, C.tw - 1), ty = clamp(ly >> 4, 0, C.th - 1), fx = clamp((lx - tx * 16) / 16, 0, 1), fy = clamp((ly - ty * 16) / 16, 0, 1), LW = C.tw + 1, o = ty * LW + tx;
  const a = (1 - fx) * (1 - fy), b = fx * (1 - fy), c = (1 - fx) * fy, d = fx * fy;
  HF_w = C.fw[o] * a + C.fw[o + 1] * b + C.fw[o + LW] * c + C.fw[o + LW + 1] * d; HF_h = C.fh[o] * a + C.fh[o + 1] * b + C.fh[o + LW] * c + C.fh[o + LW + 1] * d;
  HF_m = C.fm[o] * a + C.fm[o + 1] * b + C.fm[o + LW] * c + C.fm[o + LW + 1] * d; HF_a = (C.fa[o] * a + C.fa[o + 1] * b + C.fa[o + LW] * c + C.fa[o + LW + 1] * d) / 255; HF_d = (C.fd[o] * a + C.fd[o + 1] * b + C.fd[o + LW] * c + C.fd[o + LW + 1] * d) / 255;
}
// how far a point is from the nearest road (or river), read off its map: under 128 is on it, and each 5 more is a pixel further off
function hMapAt(map, lx, ly) {
  const C = HC, gx = clamp(lx / 4 - .5, 0, C.dw - 1.001), gy = clamp(ly / 4 - .5, 0, C.dh - 1.001), i = gx | 0, j = gy | 0, fx = gx - i, fy = gy - j, o = j * C.dw + i;
  return map[o] * (1 - fx) * (1 - fy) + map[o + 1] * fx * (1 - fy) + map[o + C.dw] * (1 - fx) * fy + map[o + C.dw + 1] * fx * fy;
}
function hStamp(map, x, y, hw) {
  const C = HC, r = hw + 24, i0 = max(0, (x - r) >> 2), i1 = min(C.dw - 1, (x + r) >> 2), j0 = max(0, (y - r) >> 2), j1 = min(C.dh - 1, (y + r) >> 2);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const v = clamp(round((hypot(i * 4 + 2 - x, j * 4 + 2 - y) - hw) * 5 + 128), 0, 255), o = j * C.dw + i; if (v < map[o]) map[o] = v; }
}
const hInTown = (dx, py) => abs(dx) < 800 && py > -40 && py < 360;
// what kind of ground a point of the country is. sites: the places whose clearings might take it in
function hKindPx(lx, ly, sites) {
  const C = HC, dx = lx - C.W / 2, py = ly + C.y0, rd = hMapAt(C.rd, lx, ly); hFields(lx, ly);
  if (HFREE.cut.size && HFREE.cut.has((ly >> 4) * C.tw + (lx >> 4))) return HK.grass;   // (wood the town has felled: 47-freeform.js)
  if (hInTown(dx, py)) { if (rd < 128) return HK.road; const e = hPlanEdge(dx, hTownHalf()); return hTownWood(py, e[0], e[1]) ? HK.wood : HK.grass; }
  // (a river is water a little past its banks, and a bridge is wider than its road: at the scale of tiles neither may have a gap)
  const water = hMapAt(C.wt, lx, ly) < 152 || HF_m > HPOOL;
  if (rd < (water ? 158 : 128)) return water ? HK.bridge : HK.road;
  if (water) return HK.water;
  for (const s of sites) if ((lx + C.x0 - s.x) * (lx + C.x0 - s.x) + (py - s.y) * (py - s.y) < s.r * s.r) return HK.grass;
  if (HF_h > HROCK && rd > 176) return HK.rock;
  if (HF_m > HMARSH) return HK.marsh;
  return HF_w > HWOOD ? HK.wood : HK.grass;
}
// by the town: the street's sides are clear, a belt of wood stands behind them, and past that the country is as it grew
// (HF_w must be current: hFields)
const hTownWood = (py, eN, eS) => py < eN - 6 ? (py > eN - 70 || HF_w > HWOOD) : py > eS + 6 ? (py < eS + 70 || HF_w > HWOOD) : false;
function hCountryMake() {
  const C = HC; if (C.key === SEED) return; C.key = SEED; const t0 = performance.now();
  const R = mulberry32((SEED ^ 0x434f554e) | 0), W = C.W, H = C.H, tw = C.tw = W >> 4, th = C.th = H >> 4, LW = tw + 1, mx = W / 2, my = H / 2 + .5;
  C.x0 = round(hMid() - W / 2); C.y0 = 184 - H / 2; C.chunks.clear(); C.things.clear(); C.map = null; C.lit = hTownHalf();
  // the regions, and the land each is
  const b1 = hShuffle(['wood', 'moor', 'fen', 'wood', 'crag', 'moor', 'wood', 'fen'], R), b2 = hShuffle(['ash', 'crag', 'moor', 'ash', 'wood', 'fen'], R), used = new Set(); let n1 = 0, n2 = 0; C.regs = [];
  for (let j = 0; j < HREG.rows; j++) for (let i = 0; i < HREG.cols; i++) {
    const home = i === 2 && j === 1, ring = max(abs(i - 2), abs(j - 1)), bio = home ? 'vale' : ring === 1 ? b1[n1++] : b2[n2++]; let name = 'Hearthvale';
    if (!home) do { const suf = HREG_SUF[bio]; name = HREG_PRE[floor(R() * HREG_PRE.length)] + suf[floor(R() * suf.length)]; } while (used.has(name)); used.add(name);
    C.regs.push({ i, j, id: j * HREG.cols + i, ring, bio, home, name, x: C.x0 + i * HREG.w, y: C.y0 + j * HREG.h, cx: home ? hMid() : round(C.x0 + (i + .5) * HREG.w + (R() - .5) * 420), cy: home ? 184.5 : round(C.y0 + (j + .5) * HREG.h + (R() - .5) * 300) });
  }
  // the three fields, on a lattice of tile corners: each measured in its own spreads, then leaned by the land around it
  const N = LW * (th + 1), fw = C.fw = new Float32Array(N), fh = C.fh = new Float32Array(N), fm = C.fm = new Float32Array(N), fa = C.fa = new Uint8Array(N), fd = C.fd = new Uint8Array(N), s = [0, 0, 0, 0, 0, 0].map(() => R() * 900);
  for (let j = 0; j <= th; j++) for (let i = 0; i <= tw; i++) { const o = j * LW + i, lx = i * 16, ly = j * 16; fw[o] = fbm(lx * .0042 + s[0], ly * .0042 + s[1], 3); fh[o] = fbm(lx * .0034 + s[2], ly * .0034 + s[3], 3); fm[o] = fbm(lx * .0046 + s[4], ly * .0046 + s[5], 2); }
  for (const f of [fw, fh, fm]) { let m = 0, v = 0; for (let i = 0; i < N; i++) m += f[i]; m /= N; for (let i = 0; i < N; i++) v += (f[i] - m) * (f[i] - m); const sd = sqrt(v / N) || 1; for (let i = 0; i < N; i++) f[i] = (f[i] - m) / sd; }
  const B = C.regs.map(r => HBIO[r.bio]), edge = t => { const q = clamp((t - .5) * 3 + .5, 0, 1); return q * q * (3 - 2 * q); };
  for (let j = 0; j <= th; j++) for (let i = 0; i <= tw; i++) {
    const o = j * LW + i, lx = i * 16, ly = j * 16, u = lx / HREG.w - .5, v = ly / HREG.h - .5, i0 = clamp(floor(u), 0, HREG.cols - 2), j0 = clamp(floor(v), 0, HREG.rows - 2), sx = edge(clamp(u - i0, 0, 1)), sy = edge(clamp(v - j0, 0, 1));
    const q = j0 * HREG.cols + i0, b00 = B[q], b10 = B[q + 1], b01 = B[q + HREG.cols], b11 = B[q + HREG.cols + 1], mix = k => lerp(lerp(b00[k], b10[k], sx), lerp(b01[k], b11[k], sx), sy);
    // (around the town the land is kind: no crag, no fen, and the wood stands close)
    const m = hSm(520, 1000, hypot(lx - mx, (ly - my) * 1.6));
    fw[o] += mix(0) + (1 - m) * .5; fh[o] = lerp(-1, fh[o] + mix(1), m); fm[o] = lerp(-1, fm[o] + mix(2), m); fa[o] = round(clamp(mix(3), 0, 1) * 255); fd[o] = round(clamp(mix(4), 0, 1) * 255);
  }
  // rivers, and the roads: each drawn into a map of how far off it is
  const dw = C.dw = W >> 2, dh = C.dh = H >> 2; C.wt = new Uint8Array(dw * dh).fill(255); C.rd = new Uint8Array(dw * dh).fill(255); C.rivers = []; C.roads = []; C.brT = null;
  const sg = R() < .5 ? 1 : -1;
  for (const [bx, amp] of [[mx + sg * (1260 + R() * 340), 150], [mx - sg * (2380 + R() * 480), 190]]) { const p1 = R() * 6, p2 = R() * 6, pts = []; for (let y = -24; y <= H + 24; y += 4) { const x = bx + sin(y * .0031 + p1) * amp + sin(y * .0083 + p2) * 55; if (((y + 24) / 4) % 8 === 0) pts.push([x + C.x0, y + C.y0]); hStamp(C.wt, x, y, 14 + sin(y * .011 + p1) * 3); } C.rivers.push(pts); }
  const road = (ax, ay, bx, by, hw, wob) => {
    const d = hypot(bx - ax, by - ay) || 1, n = ceil(d / 3), nx = -(by - ay) / d, ny = (bx - ax) / d, ph = R() * 90, pts = [];
    for (let k = 0; k <= n; k++) { const t = k / n, o = sin(t * PI) * wob * (fbm(t * 3.1 + ph, ph * 1.7, 2) - .5) * 2.6, x = lerp(ax, bx, t) + nx * o, y = lerp(ay, by, t) + ny * o; hStamp(C.rd, x, y, hw); if (k % 8 === 0 || k === n) pts.push([x + C.x0, y + C.y0]); }
    C.roads.push({ pts, hw });
  };
  const nd = (i, j) => { const r = C.regs[j * HREG.cols + i]; return [r.cx - C.x0, r.cy - C.y0]; };
  for (let j = 0; j < HREG.rows; j++) {
    const hw = j === 1 ? 10 : 6;
    for (let i = 0; i < HREG.cols - 1; i++) { let a = nd(i, j), b = nd(i + 1, j); if (j === 1 && i === 1) b = [mx - 800, my]; if (j === 1 && i === 2) a = [mx + 800, my]; road(a[0], a[1], b[0], b[1], hw, 110); }
    const a = nd(0, j), b = nd(HREG.cols - 1, j); road(-30, a[1] + (R() - .5) * 80, a[0], a[1], hw, 40); road(b[0], b[1], W + 30, b[1] + (R() - .5) * 80, hw, 40);
  }
  road(mx - 800, my, mx + 800, my, 10, 0);
  for (let i = 0; i < HREG.cols; i++) for (let j = 0; j < HREG.rows - 1; j++) { let a = nd(i, j), b = nd(i, j + 1); if (i === 2 && j === 0) b = [mx - 640, my]; if (i === 2 && j === 1) a = [mx + 640, my]; road(a[0], a[1], b[0], b[1], 6, 90); }
  // the places of the country: one at the heart of each region, by its crossroads, and others off in its corners
  C.sites = [];
  const wet = (x, y) => hMapAt(C.wt, x - C.x0, y - C.y0) < 200, site = (reg, kind, x, y, lv, main) => { const st = { id: C.sites.length, reg: reg.id, kind, x: round(x), y: round(y), r: HSITE_R[kind], lv, main: main ? 1 : 0, seed: (R() * 1e6) | 0 }; C.sites.push(st); return st; };
  const spot = (reg, far) => { for (let k = 0; k < 60; k++) { const x = reg.x + 170 + R() * (HREG.w - 340), y = reg.y + 150 + R() * (HREG.h - 300); if (wet(x, y) || hInTown(x - hMid(), y)) continue; if (hypot(x - hMid(), y - 184) < far) continue; if (C.sites.some(q => hypot(q.x - x, q.y - y) < 300)) continue; return [x, y]; } return null; };
  const holds = hShuffle(C.regs.filter(r => r.ring === 2 && r.bio !== 'ash'), R).slice(0, 2).map(r => r.id); holds.push(hShuffle(C.regs.filter(r => r.ring === 1), R)[0].id);
  for (const reg of C.regs) {
    if (reg.home) { for (const kind of ['den', 'ruin', 'barrow']) { const p = spot(reg, kind === 'ruin' ? 420 : 560); if (p) site(reg, kind, p[0], p[1], 1); } continue; }
    const ang = R() * 6.283, cx = reg.cx + cos(ang) * 96, cy = reg.cy + sin(ang) * 96, lv = reg.ring + (R() < .35 ? 1 : 0);
    const main = holds.includes(reg.id) ? 'hold' : reg.bio === 'ash' ? 'barrow' : reg.bio === 'crag' ? (R() < .6 ? 'mine' : 'den') : reg.bio === 'fen' ? (R() < .5 ? 'barrow' : 'den') : R() < .55 ? 'camp' : R() < .5 ? 'den' : 'barrow';
    site(reg, main, cx, cy, main === 'hold' ? (reg.ring === 1 ? 1 : 2) : reg.bio === 'ash' ? 3 : lv, 1);
    for (const kind of hShuffle(['den', 'ruin', 'barrow', 'grove', 'ruin', 'den'], R).slice(0, 2)) { const p = spot(reg, 0); if (p) site(reg, reg.bio === 'ash' && kind === 'den' ? 'barrow' : kind, p[0], p[1], reg.ring); }
  }
  // (a country with fewer than two outlaws' camps has nearly nobody on its roads to fear and little on the war table to
  // raid or burn: the den or barrow at the heart of a stretch of wood or moor, the nearest home first, is made one, and
  // only then one in fen or crag, until there are two; most countries have that already and are left just as they were)
  { const soft = s => C.regs[s.reg].bio === 'wood' || C.regs[s.reg].bio === 'moor' ? 0 : 1;
    const can = C.sites.filter(s => s.main && (s.kind === 'den' || s.kind === 'barrow') && C.regs[s.reg].bio !== 'ash').sort((a, b) => soft(a) - soft(b) || C.regs[a.reg].ring - C.regs[b.reg].ring || a.id - b.id);
    for (let k = 2 - C.sites.filter(s => s.kind === 'camp').length, i = 0; k > 0 && i < can.length; k--, i++) { can[i].kind = 'camp'; can[i].r = HSITE_R.camp; } }
  // a track leads to every place that is not on a road already
  for (const st of C.sites) { const reg = C.regs[st.reg]; if (st.main) continue; if (reg.home) road(st.x - C.x0, st.y - C.y0, mx + (st.x < hMid() ? -700 : 700), my, 4, 60); else road(st.x - C.x0, st.y - C.y0, reg.cx - C.x0, reg.cy - C.y0, 4, 60); }
  // what each tile is
  C.k = new Uint8Array(tw * th); C.sol = new Uint8Array(tw * th); C.gt = new Uint8Array(tw * th); C.ok = new Uint8Array(tw * th);
  for (let j = 0; j < th; j++) for (let i = 0; i < tw; i++) C.k[j * tw + i] = hKindPx(i * 16 + 8, j * 16 + 8, C.sites);
  // what can be reached on foot from the town (a pocket shut in by rock and water is no place to put anything)
  { const q = new Int32Array(tw * th); let a = 0, b = 0; const st = (my >> 4) * tw + (mx >> 4); q[b++] = st; C.ok[st] = 1; while (a < b) { const o = q[a++], x = o % tw, y = (o / tw) | 0; for (const [ex, ey] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + ex, Y = y + ey; if (X < 0 || Y < 0 || X >= tw || Y >= th) continue; const p = Y * tw + X; if (C.ok[p] || !HK_COST[C.k[p]]) continue; C.ok[p] = 1; q[b++] = p; } } }
  // what lies about to be gathered: more of it, and richer, the further from home
  C.nodes = [];
  const near = (i, j, k) => { for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const X = i + x, Y = j + y; if (X >= 0 && Y >= 0 && X < tw && Y < th && C.k[Y * tw + X] === k) return true; } return false; };
  const node = (reg, k, ok, x0, y0, x1, y1, rng = R) => {
    for (let t = 0; t < 70; t++) {
      const x = x0 + rng() * (x1 - x0), y = y0 + rng() * (y1 - y0), i = (x - C.x0) >> 4, j = (y - C.y0) >> 4, o = j * tw + i; if (i < 1 || j < 1 || i >= tw - 1 || j >= th - 1 || C.k[o] !== HK.grass || !C.ok[o]) continue;
      if (abs(x - hMid()) < 170 && y > 90 && y < 290) continue; if (ok && t < 50 && !ok(i, j)) continue; if (C.nodes.some(q => abs(q.x - x) + abs(q.y - y) < 40) || C.sites.some(q => hypot(q.x - x, q.y - y) < q.r + 12)) continue;
      C.nodes.push({ id: C.nodes.length, k, x: round(x), y: round(y), reg: reg.id, seed: (rng() * 997) | 0 }); return;
    }
  };
  for (const reg of C.regs) {
    const x0 = reg.x + 40, y0 = reg.y + 40, x1 = reg.x + HREG.w - 40, y1 = reg.y + HREG.h - 40, b = reg.bio, all = (k, n, ok) => { for (let q = 0; q < n; q++) node(reg, k, ok, x0, y0, x1, y1); };
    if (reg.home) { for (const sgn of [-1, 1]) { node(reg, 'log', null, hMid() + sgn * 250, 196, hMid() + sgn * 420, 224); node(reg, 'log', null, hMid() + sgn * 430, 150, hMid() + sgn * 640, 226); node(reg, 'stone', null, hMid() + sgn * 380, 150, hMid() + sgn * 700, 226); node(reg, 'wreck', null, hMid() + sgn * 520, 147, hMid() + sgn * 780, 168); node(reg, 'berry', null, hMid() + sgn * 300, 200, hMid() + sgn * 620, 230); } }
    all('log', b === 'vale' || b === 'wood' ? 6 : 2, (i, j) => near(i, j, HK.wood)); all('stone', b === 'crag' ? 6 : b === 'moor' ? 4 : 3, null); all('berry', b === 'fen' ? 2 : b === 'ash' ? 0 : 4, null);
    all('wreck', reg.home ? 1 : 2, (i, j) => near(i, j, HK.road)); all('ore', b === 'crag' ? 5 : b === 'moor' || b === 'ash' ? 2 : reg.ring ? 1 : 0, b === 'crag' ? (i, j) => near(i, j, HK.rock) : null); all('shard', b === 'ash' ? 5 : reg.ring === 2 ? 1 : 0, null);
  }
  // crystal, in the far crags and the ash: placed by a hand of its own, so that the rest of the country is as it always was
  { const R2 = mulberry32((SEED ^ 0x43525953) | 0); for (const reg of C.regs) { if (reg.home) continue; const b = reg.bio, n = b === 'crag' || b === 'ash' ? (reg.ring | 0) : reg.ring === 2 ? 1 : 0; for (let q = 0; q < n; q++) node(reg, 'crystal', b === 'crag' ? (i, j) => near(i, j, HK.rock) : null, reg.x + 40, reg.y + 40, reg.x + HREG.w - 40, reg.y + HREG.h - 40, R2); } }
  // the old places of the country (31-wild-places.js): last of all, by a hand of their own, so the rest is as it was
  C.wild = []; C.wildG = null; if (typeof hWildMake === 'function') hWildMake();
  // the strongholds (41-castles.js): last of all, on ground of their own, so the rest is as it was
  C.castles = null; if (typeof hCastlesMake === 'function') hCastlesMake();
  hBlocksBuild();
  C.ms = round(performance.now() - t0);
}
const HSITE_R = { den: 74, barrow: 84, ruin: 84, camp: 104, hold: 176, mine: 84, grove: 64 };
const hRegAt = (x, y) => HC.regs[clamp(floor((y - HC.y0) / HREG.h), 0, HREG.rows - 1) * HREG.cols + clamp(floor((x - HC.x0) / HREG.w), 0, HREG.cols - 1)];
const hTileOf = (x, y) => clamp((y - HC.y0) >> 4, 0, HC.th - 1) * HC.tw + clamp((x - HC.x0) >> 4, 0, HC.tw - 1);
const hKindAt = (x, y) => HC.k[hTileOf(x, y)];
const hInCountry = (x, y, m = 0) => x > HC.x0 + m && y > HC.y0 + m && x < HC.x0 + HC.W - m && y < HC.y0 + HC.H - m;
// the light has grown (or shrunk): the wood about the town stands somewhere else now
function hCountryTown() {
  const C = HC, lit = hTownHalf(); if (C.lit === lit || !C.k) return; C.lit = lit; C.map = null;
  const i0 = (C.W / 2 - 800) >> 4, i1 = (C.W / 2 + 800) >> 4, j0 = (-40 - C.y0) >> 4, j1 = (360 - C.y0) >> 4;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) C.k[j * C.tw + i] = hKindPx(i * 16 + 8, j * 16 + 8, C.sites);
  for (const m of [C.chunks, C.things]) for (const [key, v] of m) { if (v.x1 > C.W / 2 - 810 && v.x0 < C.W / 2 + 810 && v.y1 > -50 - C.y0 && v.y0 < 370 - C.y0) m.delete(key); }
}

// ---------------- what cannot be walked through ----------------
// a block is a box on the ground. g: a gate (1 west, 2 east): friends go through it, and so does anyone once it is down
function hBlock(x0, y0, x1, y1, o) { const b = Object.assign({ x0, y0, x1, y1, g: 0, thin: 0 }, o); HC.blocks.push(b); return b; }
function hBlocksBuild() {
  const C = HC; if (!C.k) return; C.blocks.length = 0; C.bgrid.clear(); C.sol.fill(0); C.gt.fill(0); C.gates = {};
  if (HS) hTownBlocks();
  if (typeof hSiteBlocks === 'function') hSiteBlocks();
  if (typeof hWildBlocks === 'function') hWildBlocks();
  HFREE.gen++;   // (what is walked round has changed: the town's people look for their ways again)
  for (const b of C.blocks) {
    for (let j = floor(b.y0 / 64); j <= floor(b.y1 / 64); j++) for (let i = floor(b.x0 / 64); i <= floor(b.x1 / 64); i++) { const key = j * 8192 + i; let a = C.bgrid.get(key); if (!a) C.bgrid.set(key, a = []); a.push(b); }
    const i0 = max(0, (b.x0 - C.x0) >> 4), i1 = min(C.tw - 1, (b.x1 - C.x0) >> 4), j0 = max(0, (b.y0 - C.y0) >> 4), j1 = min(C.th - 1, (b.y1 - C.y0) >> 4);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const cx = C.x0 + i * 16 + 8, cy = C.y0 + j * 16 + 8, o = j * C.tw + i; if (b.g) { C.gt[o] = b.g; C.gates[b.g] = b; } else if (b.thin || (cx > b.x0 - 4 && cx < b.x1 + 4 && cy > b.y0 - 4 && cy < b.y1 + 4)) C.sol[o] = 1; }
  }
}
// the town's own: the buildings of the far row, what stands in the near one, the hearth, and the walls and gates
// (a lot put down where you liked: its building, as wide as its picture and as deep as half its height, its foot on its
// line; a thing on a post, its post. Its whole ground is kept clear of trees and stones: hUnderSet)
function hTownBlocks() {
  const S = HS, mid = hMid(), under = [];
  for (const key in S.lots) {
    const L = S.lots[key]; if (L.x === undefined) continue; under.push(hApron(hLotBox(key))); if (L.k === 'farm' || L.k === 'range') continue;
    const s = hearthSprite(L.k, max(1, L.lv + (L.up ? 1 : 0)), L.seed), b = hLotBox(key), row = HB[L.k].row, w = max(4, min(b[2] - b[0] - 6, s.w - 4)), d = row === 'x' ? 5 : row === 's' ? min(b[3] - b[1] - 8, 14) : min(b[3] - b[1] - 6, max(12, round(s.h * .5)));
    hBlock(L.x - w / 2, L.y - d, L.x + w / 2, L.y - 1, { lot: key });
  }
  hUnderSet(under);
  for (const key in S.lots) { const L = S.lots[key], row = hKeyRow(key), [mx, by] = hLotAt(key); if (L.x !== undefined || L.k === 'farm' || L.k === 'range' || L.k === 'yard') continue; const s = hearthSprite(L.k, max(1, L.lv + (L.up ? 1 : 0)), L.seed), w = min(key === HKEEP ? 104 : 60, s.w - 6); if (row === 'n') hBlock(mx - w / 2, by - (key === HKEEP ? 18 : 11), mx + w / 2, by, { lot: key }); else hBlock(mx - min(w, 22) / 2, HPLAN.s - 9, mx + min(w, 22) / 2, HPLAN.s - 1, { lot: key }); }
  hBlock(mid - 13, HPLAN.fire - 9, mid + 13, HPLAN.fire - 1, { lot: '0p' });
  if (typeof hWallBlocks === 'function') hWallBlocks();
}
// whether a body of radius r can stand at a point: 0 if it can, 1 if the ground will not have it, or the block in its way
function hFree(x, y, r, team) {
  const C = HC; if (!hInCountry(x, y, 6)) return 1; if (!HK_COST[C.k[hTileOf(x, y)]]) return 1;
  const i0 = floor((x - r) / 64), i1 = floor((x + r) / 64), j0 = floor((y - r) / 64), j1 = floor((y + r) / 64);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const a = C.bgrid.get(j * 8192 + i); if (!a) continue; for (const b of a) { if (x + r <= b.x0 || x - r >= b.x1 || y + r <= b.y0 || y - r >= b.y1) continue; if (b.g && (b.open || team === (b.own | 0) && !b.shut)) continue; return b; } }
  return 0;
}
// how slow the ground is at a point (1: open ground), for one who is light on their feet or not
function hSlowAt(x, y, light) { const k = HC.k[hTileOf(x, y)]; return k === HK.wood ? (light ? 1.25 : 1.75) : k === HK.marsh ? (light ? 1.3 : 1.6) : k === HK.road || k === HK.bridge ? .88 : 1; }

// ---------------- finding the way ----------------
const HPF = { g: null, f: null, from: null, mark: null, heap: null, hk: null, run: 0, n: 0, calls: 0, longT: -1e9 };   // (longT: when the last long look for a band was taken)
function hTileCost(o, light, team) {
  const C = HC, k = C.k[o], c = HK_COST[k]; if (!c || C.sol[o]) return 0;
  if (C.gt[o]) { const g = C.gates[C.gt[o]]; if (g && !g.open && (g.own | 0) !== team) return c + 26; }
  return (light && k === HK.wood ? 1.25 : c) * (HFREE.ck ? HFREE.ck[o] : 1);   // (a worn path is the cheaper way: 47-freeform.js)
}
// A*, over the tiles. o.light: goes through woods easily. o.team: whose (anyone but yours must break a gate to pass it).
// Gives the corners of the way as [x, y] pairs ending at the goal (or as near it as the search got), or null.
function hPath(x0, y0, x1, y1, o) {
  const C = HC, tw = C.tw, th = C.th, n = tw * th, P = HPF, light = !!(o && o.light), team = (o && o.team) | 0, most = (o && o.most) || 9000; if (!C.k) return null;
  if (!P.g || P.g.length < n) { P.g = new Float32Array(n); P.f = new Float32Array(n); P.from = new Int32Array(n); P.mark = new Uint32Array(n); P.heap = new Int32Array(n); P.hk = new Float32Array(n); }
  const run = ++P.run, g = P.g, f = P.f, from = P.from, mark = P.mark; let heap = P.heap, hk = P.hk, hn = 0, key = 0; P.calls++;
  const sx = clamp((x0 - C.x0) >> 4, 0, tw - 1), sy = clamp((y0 - C.y0) >> 4, 0, th - 1); let gx = clamp((x1 - C.x0) >> 4, 0, tw - 1), gy = clamp((y1 - C.y0) >> 4, 0, th - 1);
  // (the goal is inside something: the nearest tile that can be stood on will do)
  if (!hTileCost(gy * tw + gx, light, team)) { let best = -1, bd = 1e9; for (let r = 1; r <= 7 && best < 0; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (max(abs(i), abs(j)) !== r) continue; const X = gx + i, Y = gy + j; if (X < 0 || Y < 0 || X >= tw || Y >= th || !hTileCost(Y * tw + X, light, team)) continue; const d = i * i + j * j; if (d < bd) { bd = d; best = Y * tw + X; } } if (best < 0) return null; gx = best % tw; gy = (best / tw) | 0; x1 = C.x0 + gx * 16 + 8; y1 = C.y0 + gy * 16 + 8; }
  const start = sy * tw + sx, goal = gy * tw + gx, hE = o => { const dx = abs(o % tw - gx), dy = abs(((o / tw) | 0) - gy); return (max(dx, dy) + .414 * min(dx, dy)) * 1.3; };
  // the open list: a heap of tiles, each with the f it was put in with. A tile put in again with a better f leaves the old
  // entry behind, which is passed over when it comes up (key > f); and the heap grows when that leaves it full
  const push = o => {
    if (hn >= heap.length) { const H = new Int32Array(heap.length * 2), K = new Float32Array(heap.length * 2); H.set(heap); K.set(hk); P.heap = heap = H; P.hk = hk = K; }
    const k = f[o]; let i = hn++; while (i > 0) { const p = (i - 1) >> 1; if (hk[p] <= k) break; heap[i] = heap[p]; hk[i] = hk[p]; i = p; } heap[i] = o; hk[i] = k;
  };
  const pop = () => { const top = heap[0], last = heap[--hn], lk = hk[hn]; key = hk[0]; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= hn) break; if (c + 1 < hn && hk[c + 1] < hk[c]) c++; if (hk[c] >= lk) break; heap[i] = heap[c]; hk[i] = hk[c]; i = c; } heap[i] = last; hk[i] = lk; return top; };
  mark[start] = run; g[start] = 0; f[start] = hE(start); from[start] = -1; push(start); let seen = 0, best = start, bestH = f[start], found = false;
  while (hn) {
    const cur = pop(); if (key > f[cur]) continue; if (cur === goal) { found = true; break; } if (++seen > most) break;   // (an old entry for a tile since found a better way to)
    const cx = cur % tw, cy = (cur / tw) | 0, hc = f[cur] - g[cur]; if (hc < bestH) { bestH = hc; best = cur; }
    for (let d = 0; d < 8; d++) {
      const ex = HPF_DX[d], ey = HPF_DY[d], X = cx + ex, Y = cy + ey; if (X < 0 || Y < 0 || X >= tw || Y >= th) continue; const nb = Y * tw + X, c = hTileCost(nb, light, team); if (!c) continue;
      if (ex && ey && (!hTileCost(cy * tw + X, light, team) || !hTileCost(Y * tw + cx, light, team))) continue;   // (no cutting a corner)
      const ng = g[cur] + c * (ex && ey ? 1.414 : 1); if (mark[nb] === run && ng >= g[nb]) continue;
      mark[nb] = run; g[nb] = ng; f[nb] = ng + hE(nb); from[nb] = cur; push(nb);
    }
  }
  if (!found && seen > most) { if (P.fullT !== G.time) { P.fullT = G.time; P.full = 0; } P.full++; }   // (a search that ran out: they are counted, so that one tick is not asked for many)
  const tiles = []; for (let o = found ? goal : best; o >= 0 && tiles.length <= n; o = from[o]) tiles.push(o); tiles.reverse(); if (tiles.length < 2 && !found) return null;
  // the corners of it: wherever the straight line to a later tile is as good, the tiles between are left out
  const pts = tiles.map(o => [C.x0 + (o % tw) * 16 + 8, C.y0 + ((o / tw) | 0) * 16 + 8]); if (found) pts[pts.length - 1] = [x1, y1]; pts[0] = [x0, y0];
  const out = []; let a = 0; while (a < pts.length - 1) { let b = min(pts.length - 1, a + 14); while (b > a + 1 && !hWalkLine(pts[a][0], pts[a][1], pts[b][0], pts[b][1], light, team)) b--; out.push(pts[b]); a = b; }
  if (!out.length) out.push(found ? [x1, y1] : pts[pts.length - 1]);   // (already standing on the goal's own tile)
  out.partial = !found; return out;
}
const HPF_DX = [1, -1, 0, 0, 1, 1, -1, -1], HPF_DY = [0, 0, 1, -1, 1, -1, 1, -1];
// whether nothing that cannot be crossed at all (water, rock, a wall) lies on the straight line between two points
function hOpenLine(ax, ay, bx, by, team) {
  const d = hypot(bx - ax, by - ay), n = ceil(d / 6); let last = -1;
  for (let i = 0; i <= n; i++) { const t = n ? i / n : 0, o = hTileOf(ax + (bx - ax) * t, ay + (by - ay) * t); if (o === last) continue; last = o; if (!hTileCost(o, true, team)) return false; }
  return true;
}
// whether the straight line between two points is open ground the whole way (no wood for the heavy, no gate for a foe)
function hWalkLine(ax, ay, bx, by, light, team) {
  const C = HC, d = hypot(bx - ax, by - ay), n = ceil(d / 6); let last = -1;
  for (let i = 0; i <= n; i++) { const t = n ? i / n : 0, o = hTileOf(ax + (bx - ax) * t, ay + (by - ay) * t); if (o === last) continue; last = o; const c = hTileCost(o, light, team); if (!c || c > 1.3) return false; }
  return true;
}

// ---------------- what stands on the ground: trees, crags, reeds, the bridges' posts ----------------
// the bridges: down each side of a road where it is over a river, a post every so far, and a lantern on a post at each
// end (as [y, x, 'bpost', 0 or 1, seed]; worked out once for each country, from its roads and its rivers)
function hBridgePosts() {
  const C = HC; if (C.brT) return C.brT; const out = C.brT = [];
  for (const r of C.roads) {
    const P = r.pts, sm = [], off = r.hw + 5;
    for (let i = 1; i < P.length; i++) { const [ax, ay] = P[i - 1], [bx, by] = P[i], d = hypot(bx - ax, by - ay) || 1, n = max(1, round(d / 4)); for (let k = 0; k < n; k++) sm.push([lerp(ax, bx, k / n), lerp(ay, by, k / n), (bx - ax) / d, (by - ay) / d]); }
    const post = (q, lv, s) => { const x = q[0] - q[3] * off * s, y = q[1] + q[2] * off * s; if (hInCountry(x, y, 16)) out.push([round(y), round(x), 'bpost', lv, out.length]); };
    for (let i = 0, a = -1; i <= sm.length; i++) {
      const wet = i < sm.length && hMapAt(C.wt, sm[i][0] - C.x0, sm[i][1] - C.y0) < 152;
      if (wet && a < 0) a = i;
      else if (!wet && a >= 0) { const b = i - 1; if (b - a >= 2) { for (let k = a + 1; k < b; k += 5) { post(sm[k], 0, 1); post(sm[k], 0, -1); } for (const e of [max(0, a - 1), min(sm.length - 1, b + 1)]) { post(sm[e], 1, 1); post(sm[e], 1, -1); } } a = -1; }
    }
  }
  return out;
}
// each: [y, x, kind, level, seed]. Made a square of the country at a time (256 pixels), and kept
function hThings(cx, cy) {
  const C = HC, key = cy * 64 + cx; let T = C.things.get(key); if (T) return T;
  const list = [], x0 = cx * 256, y0 = cy * 256, lit = hTownHalf(), sites = (C.wildG ? C.sites.concat(C.wildG) : C.sites).filter(s => s.x - C.x0 > x0 - s.r - 20 && s.x - C.x0 < x0 + 276 + s.r && s.y - C.y0 > y0 - s.r - 20 && s.y - C.y0 < y0 + 276 + s.r);
  for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
    const tx = (x0 >> 4) + i, ty = (y0 >> 4) + j; if (tx >= C.tw || ty >= C.th) continue; const k = C.k[ty * C.tw + tx], h1 = hh(tx, ty, 71), h2 = hh(tx, ty, 72), h3 = hh(tx, ty, 73), h4 = hh(tx, ty, 74);
    const lx = tx * 16 + h1 * 15, ly = ty * 16 + h2 * 15, X = lx + C.x0, Y = ly + C.y0, dx = X - hMid(), put = (kind, lv, ox = 0, oy = 0) => list.push([round(Y + oy), round(X + ox), kind, lv, (h4 * 997) | 0]);
    // (under a building nothing stands; where the town felled the wood, a stump, and here and there a bush: 47-freeform.js)
    if (HFREE.under.has(ty * C.tw + tx)) continue; if (HFREE.cut.has(ty * C.tw + tx)) { if (h3 < .34) put('tree', 3); else if (h3 < .42) put('tree', 2); continue; }
    if (sites.some(s => hypot(X - s.x, Y - s.y) < s.r * .86)) continue;
    if (k === HK.wood) {
      hFields(lx, ly); const ash = HF_a > .5, dry = HF_d > .5;
      if (hMapAt(C.rd, lx, ly) < 150) { if (h3 < .3) put('tree', 2); continue; }
      put('wild', ash ? (h3 < .7 ? 0 : 1) : dry ? (h3 < .62 ? 3 : h3 < .8 ? 2 : 4) : h3 < .46 ? 2 : h3 < .8 ? 3 : h3 < .9 ? 4 : 5);
      if (h4 > .42 && !ash) put('wild', h4 > .8 ? 3 : dry ? 3 : 2, (h3 - .5) * 14 + (h1 < .5 ? 8 : -8), (h4 - .5) * 12);
      if (h4 < .1) put('tree', 2, 6, 5);
    } else if (k === HK.grass) {
      if (hInTown(dx, Y)) {
        // (where the town has cut the wood back: stumps, and bushes at the new edge)
        const wasWood = Y < 144 || Y > 238, lots = abs(dx) < lit + 30 && Y > 92 && Y < 262; if (lots) { if (h3 > .97 && (Y < 100 || Y > 256)) put('tree', 2); continue; }
        if (wasWood && h3 < .2) put('tree', 3); else if (wasWood && h3 < .32) put('tree', 2); else if (h3 > .985) put('tree', 4); continue;
      }
      if (hMapAt(C.rd, lx, ly) < 150) continue; hFields(lx, ly);
      if (HF_a > .5) { if (h3 < .035) put('wild', 0); else if (h3 < .07) put('wild', 9); else if (h3 < .1) put('tree', 4); }
      else if (h3 < .012) put('wild', HF_d > .5 ? 3 : 2); else if (h3 < .05) put('tree', 2); else if (h3 < .075) put('tree', 4); else if (h3 < .11 && HF_d < .5) put('wild', 8); else if (h3 < .13 && HF_d > .5) put('wild', 10);
    } else if (k === HK.rock) { put('wild', 6, 0, 0); if (h4 > .5) put('wild', 7, h3 * 10 - 5, 6); }
    else if (k === HK.marsh) { if (h3 < .55) put('wild', 11); if (h3 > .93) put('wild', 1); }
  }
  for (const b of hBridgePosts()) { const bx = b[1] - C.x0, by = b[0] - C.y0; if (bx >= x0 && bx < x0 + 256 && by >= y0 && by < y0 + 256) list.push(b); }
  list.sort((a, b) => a[0] - b[0]); list.x0 = x0; list.y0 = y0; list.x1 = x0 + 256; list.y1 = y0 + 256; C.things.set(key, list); return list;
}

// ---------------- the ground itself, painted a square at a time ----------------
const HGROUND = {
  GR: ['#28502b', '#316030', '#3a6e35', '#467f3b', '#559044', '#67a04e'], HE: ['#3f4a2b', '#4b5631', '#5c6638', '#6e7541', '#81854b', '#969658'], AS: ['#29252f', '#342f3a', '#403a45', '#4e4752', '#5e5760', '#70686e'],
  MR: ['#1d3529', '#264232', '#2f4e38', '#3a5a3d', '#476742', '#2c4a55'], WA: ['#1a3350', '#214264', '#29547a', '#356b92', '#5690b2', '#a9d2de'], FL: ['#ffd35a', '#f4efe6', '#e88bd0']
};
// A square is painted a few rows at a time, so that walking never waits on the painter: now: all of it, at once.
function hChunk(cx, cy, now) {
  const C = HC, key = cy * 64 + cx; let ch = C.chunks.get(key);
  if (!ch) {
    const S = 256, m = mk(S, S), X0 = cx * S, Y0 = cy * S, NW = (S >> 2) + 1, N = new Float32Array(NW * NW), eN = new Float32Array(S), eS = new Float32Array(S), eC = new Float32Array(S), mid = C.W / 2, lit = hTownHalf();
    // slow noise, one value for each 4 by 4 block, so the grass lies in soft patches; and the town's own edge of the wood, for each column
    for (let j = 0; j < NW; j++) for (let i = 0; i < NW; i++) N[j * NW + i] = fbm(((X0 >> 2) + i) * .11, ((Y0 >> 2) + j) * .11 + 31.7, 2);
    for (let x = 0; x < S; x++) { const e = hPlanEdge(X0 + x - mid, lit); eN[x] = e[0]; eS[x] = e[1]; eC[x] = e[2]; }
    ch = { cv: m[0], g: m[1], img: m[1].createImageData(S, S), row: 0, N, eN, eS, eC, use: C.use, x0: X0, y0: Y0, x1: X0 + S, y1: Y0 + S, cx, cy, sites: (C.wildG ? C.sites.concat(C.wildG) : C.sites).filter(s => s.x - C.x0 > X0 - s.r && s.x - C.x0 < X0 + S + s.r && s.y - C.y0 > Y0 - s.r && s.y - C.y0 < Y0 + S + s.r) };
    C.chunks.set(key, ch);
    if (C.chunks.size > 120) { let old = null, ok = 0; for (const [k2, v] of C.chunks) if (v !== ch && (!old || v.use < old.use)) { old = v; ok = k2; } C.chunks.delete(ok); }
  }
  ch.use = C.use; if (ch.row >= 256) return ch;
  if (now) { if (C.painted >= 2 && now !== 2) return null; C.painted++; hChunkRows(ch, 256); return ch; }
  if (C.rows > 0) { const n = min(C.rows, 256 - ch.row); C.rows -= n; hChunkRows(ch, n); }
  return ch.row >= 256 ? ch : null;
}
let HGP = null;
function hChunkRows(ch, rows) {
  const C = HC, S = 256, a = ch.img.data, X0 = ch.x0, Y0 = ch.y0, mid = C.W / 2, N = ch.N, NW = (S >> 2) + 1, eN = ch.eN, eS = ch.eS, eC = ch.eC, sites = ch.sites, y1 = min(S, ch.row + rows);
  if (!HGP) { const P = HGROUND; HGP = { GR: P.GR.map(hRgb), HE: P.HE.map(hRgb), AS: P.AS.map(hRgb), MR: P.MR.map(hRgb), WA: P.WA.map(hRgb), FL: P.FL.map(hRgb), DR: HPAL.dirt.map(hRgb), ST: HPAL.stone.map(hRgb), WD: HPAL.wood.map(hRgb) }; }
  const { GR, HE, AS, MR, WA, FL, DR, ST, WD } = HGP;
  for (let y = ch.row; y < y1; y++) {
    const ly = Y0 + y, py = ly + C.y0;
    for (let x = 0; x < S; x++) {
      const lx = X0 + x, dx = lx - mid, n = N[(y >> 2) * NW + (x >> 2)], sp = hh(lx, ly, 17), o = (y * S + x) * 4, rdv = hMapAt(C.rd, lx, ly); let c; hFields(lx, ly);
      if (hInTown(dx, py)) {
        const rd = abs(py - 184.5) - (12.5 + (hh(lx >> 2, 9, SEED) - .5) * 3), pl = (dx / 82) * (dx / 82) + ((py - 174) / 46) * ((py - 174) / 46), hr = (dx / 21) * (dx / 21) + ((py - 155) / 9) * ((py - 155) / 9);
        if (hr < 1) c = DR[hr > .7 ? 2 : sp < .25 ? 2 : 1];
        else if (pl < .36 + (sp - .5) * .08) {   // the old square: worn setts, many of them gone
          const rowI = floor(py / 5), off = (rowI & 1) * 3 + ((rowI * 5) % 3), gx = ((lx + off) % 7 + 7) % 7, gy = ((py % 5) + 5) % 5, cell = hh(floor((lx + off) / 7), rowI, SEED);
          c = cell < .34 ? DR[sp < .3 ? 3 : 4] : gx === 0 || gy === 0 ? DR[3] : ST[cell > .78 ? 4 : cell > .5 ? 3 : 2]; if (cell >= .34 && gx !== 0 && gy === 1) c = ST[cell > .78 ? 5 : 4];
        } else if (rd < 0 || pl < 1) {   // the road and the packed earth around the square
          const mm = n + (sp - .5) * .5; c = DR[mm > .58 ? 4 : 3]; if (pl < 1 && rd >= 0) c = DR[mm > .5 ? 5 : 4];
          if (rd < 0 && (abs(py - 180) < 1 || abs(py - 190) < 1) && hh(lx >> 1, 3, SEED) > .28) c = DR[2];
          if (sp > .992) c = ST[4]; else if (sp < .03) c = DR[2];
        } else if (rd < 2.5 && sp < .55) c = DR[sp < .2 ? 2 : 3];
        else if (rdv < 128 + (sp - .5) * 14) c = DR[n + (sp - .5) * .5 > .56 ? 4 : 3];   // (the tracks that leave the road)
        else {
          const wood = hTownWood(py, eN[x], eS[x]), t = n + (sp - .5) * .24 - (wood ? .16 : 0);
          c = GR[t < .3 ? 1 : t < .44 ? 2 : t < .58 ? 3 : t < .74 ? 4 : 5]; if (sp < .014) c = GR[0]; else if (sp > .993 && !wood && eC[x] > .5) c = FL[(lx + ly) % 3];
          if (!wood && eC[x] > .5 && ((py > 118 && py < 170) || (py > 200 && py < 252)) && sp > .9) c = GR[5];
        }
      } else {
        const wtv = hMapAt(C.wt, lx, ly), pool = HF_m - HPOOL, water = wtv < 128 || pool > 0, road = rdv < 128 + (sp - .5) * 16;
        let st = null, sd = 9; for (const s of sites) { const d = hypot(lx + C.x0 - s.x, py - s.y) / s.r; if (d < sd) { sd = d; st = s; } }
        if ((wtv < 152 || pool > 0) && rdv < 158) { const pk = (lx + ly) & 3; c = rdv > 150 ? WD[sp < .5 ? 0 : 1] : WD[pk === 0 ? 1 : sp < .2 ? 2 : sp > .85 ? 4 : 3]; }   // a bridge: planks, and a rail down each side
        else if (water) {
          const depth = max(wtv < 128 ? (128 - wtv) / 5 : 0, pool > 0 ? pool * 26 : 0), rip = ((lx + (ly >> 1) * 3) % 17 === 0 || (lx * 3 + ly * 5) % 41 === 0) && sp > .35;
          c = depth < 1.6 ? (sp < .5 ? WA[5] : WA[4]) : WA[depth < 4 ? 3 : depth < 8 ? 2 : 1]; if (rip && depth >= 1.6) c = WA[depth < 6 ? 4 : 3]; if (depth > 9 && sp < .2) c = WA[0];
        }
        else if (road) { const mm = n + (sp - .5) * .5; c = DR[mm > .58 ? 4 : 3]; if (sp > .99) c = ST[4]; else if (sp < .04) c = DR[2]; }
        else if (rdv < 141 && sp < .5) c = DR[sp < .18 ? 2 : 3];
        else if (wtv < 150 + sp * 14 || pool > -.09 - sp * .05) c = sp < .3 ? DR[3] : sp < .55 ? DR[4] : MR[4];   // the bank
        else if (st && sd < .34 + n * .5 + (sp - .5) * .16) c = HF_a > .5 ? AS[sp < .5 ? 1 : 2] : DR[n + (sp - .5) * .5 > .55 ? 3 : 2];   // a place's trodden ground
        else if (HF_h > HROCK + (sp - .5) * .05 && rdv > 176 && !(st && sd < 1)) { const fx = hh(lx >> 3, (ly >> 3) + ((lx >> 3) & 1), 5), e = HF_h - HROCK; c = e < .07 ? ST[1] : ST[fx < .25 ? 2 : fx < .7 ? 3 : 4]; if (e >= .07 && sp > .96) c = ST[5]; if (e >= .07 && ((lx + ly * 2) % 11 === 0) && fx > .4) c = ST[2]; }
        else if (HF_m > HMARSH + (sp - .5) * .1 && !(st && sd < 1)) { const t = n + (sp - .5) * .3; c = MR[t < .34 ? 0 : t < .48 ? 1 : t < .6 ? 2 : t < .74 ? 3 : 4]; if (hh(lx >> 2, ly >> 2, 9) > .87) c = MR[5]; }
        else {
          const wood = HF_w > HWOOD && !(st && sd < 1), t = n + (sp - .5) * .24 - (wood ? .16 : 0), q = hh(lx >> 1, ly >> 1, 5), pal = q < HF_a ? AS : q < HF_d * .9 ? HE : GR;
          c = pal[t < .3 ? 1 : t < .44 ? 2 : t < .58 ? 3 : t < .74 ? 4 : 5]; if (sp < .014) c = pal[0]; else if (sp > .994 && !wood && pal === GR) c = FL[(lx + ly) % 3]; else if (sp > .99 && pal === AS) c = ST[4];
        }
      }
      a[o] = c[0]; a[o + 1] = c[1]; a[o + 2] = c[2]; a[o + 3] = 255;
    }
  }
  ch.row = y1; if (y1 < S) return;
  const g = ch.g; g.putImageData(ch.img, 0, 0); ch.img = null; ch.N = null;
  // the shade under whatever stands here
  g.fillStyle = 'rgba(10,7,20,.2)';
  for (const t of hThings(ch.cx, ch.cy)) { const big = t[2] === 'wild' && t[3] >= 2 && t[3] <= 5 || t[2] === 'tree' && t[3] < 2, w = big ? 9 : t[2] === 'wild' && t[3] === 6 ? 0 : t[2] === 'bpost' ? 2 : 4; if (!w) continue; const X = t[1] - C.x0 - X0, Y = t[0] - C.y0 - Y0; g.fillRect(X - w, Y - 1, w * 2, 3); g.fillRect(X - w + 2, Y - 2, w * 2 - 4, 5); }
}
// the ground under a view of the world
function hGroundDraw(c, left, top, vw, vh) {
  const C = HC; C.use++; C.painted = 0; C.rows = 72;
  const i0 = max(0, floor((left - C.x0) / 256)), i1 = min((C.W >> 8) - 1, floor((left + vw - C.x0) / 256)), j0 = max(0, floor((top - C.y0) / 256)), j1 = min((C.H >> 8) - 1, floor((top + vh - C.y0) / 256));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const ch = hChunk(i, j, 1); if (ch) c.drawImage(ch.cv, C.x0 + i * 256, C.y0 + j * 256); else { c.fillStyle = '#2c552d'; c.fillRect(C.x0 + i * 256, C.y0 + j * 256, 256, 256); } }
  // (and, a few rows a frame, the ring of squares just out of sight)
  for (let j = j0 - 1; j <= j1 + 1 && C.rows > 0; j++) for (let i = i0 - 1; i <= i1 + 1 && C.rows > 0; i++) if ((i < i0 || i > i1 || j < j0 || j > j1) && i >= 0 && j >= 0 && i < C.W >> 8 && j < C.H >> 8) hChunk(i, j, 0);
}
// the whole country as a small picture, a pixel for each tile: the war table's map, and the corner map
function hCountryMap() {
  const C = HC, key = SEED + ':' + C.lit; if (C.map && C.mapKey === key) return C.map; C.mapKey = key;
  const m = mk(C.tw, C.th), g = m[1], img = g.createImageData(C.tw, C.th), a = img.data, LW = C.tw + 1;
  const col = [[70, 127, 59], [147, 128, 94], [42, 84, 46], [41, 84, 122], [109, 108, 122], [47, 78, 56], [138, 102, 68]], ash = [78, 71, 82], ashW = [52, 47, 58], heath = [110, 117, 65];
  for (let j = 0; j < C.th; j++) for (let i = 0; i < C.tw; i++) {
    const o = j * C.tw + i, k = C.k[o], fa = C.fa[j * LW + i] / 255, fd = C.fd[j * LW + i] / 255, q = hh(i, j, 3); let c = col[k];
    if (k === HK.grass) c = q < fa ? ash : q < fd * .9 ? heath : c; else if (k === HK.wood && q < fa) c = ashW;
    const s = .92 + q * .14; a[o * 4] = c[0] * s; a[o * 4 + 1] = c[1] * s; a[o * 4 + 2] = c[2] * s; a[o * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0); C.map = m[0]; return C.map;
}
