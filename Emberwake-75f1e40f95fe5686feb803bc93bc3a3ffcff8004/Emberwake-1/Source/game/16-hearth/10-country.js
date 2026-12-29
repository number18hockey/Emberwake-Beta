// ============================================================
//  THE HEARTH: the country.
//  The town stands in the middle of a square country, seven regions across and seven deep (a world begun before keeps the
//  five by three or the seven by five it was made with: BALANCE_CONFIG.world), all of it seen from above and all of it made
//  from the world's seed: woods, moors, fens, crags and the ashen land the dark has taken, rivers, ridges of rock,
//  glades in the woods, the old road running east and west through the town, and the roads that wander from it to every
//  region (10-roads.js; in a world begun before they did, straight ones join the middle of each region to the next). Each
//  ring of regions about the town is wilder than the one inside it: the third, the far borderlands.
//    hCountrySize   how big it is, by the world's version      hCountryMake   makes it (once for each world)
//    hCountryTown   the town's own ground, again, as the light grows
//    HC.k           what each 16-pixel tile is (HK)            hKindAt / hCostAt / hFree   what is underfoot, and whether one can stand there
//    hPath          a way from here to there (A*)              hWalkLine      whether the straight line is as good
//    hChunk         the ground, painted a square at a time (hChunkNew, hChunkPaint)     hThings        what stands on it: trees, crags, reeds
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
const HC = { key: null, cv: 1, glades: [], sanct: null, x0: 0, y0: 0, W: HREG.cols * HREG.w, H: HREG.rows * HREG.h, tw: 0, th: 0, k: null, sol: null, gt: null, ok: null, fw: null, fh: null, fm: null, fa: null, fd: null, rd: null, wt: null, dw: 0, dh: 0, regs: [], sites: [], nodes: [], roads: [], rivers: [], blocks: [], gates: {}, bgrid: new Map(), chunks: new Map(), things: new Map(), map: null, mapKey: '', lit: -1, use: 0, painted: 0, rows: 0 };
// how big the country of a world is, by the version it was begun with (BALANCE_CONFIG.world.grids): set before the world's
// town is read, since some of what is kept with it is measured in regions
function hCountrySize(cv) {
  const G2 = BALANCE_CONFIG.world.grids, v = G2[cv] ? cv : 1, q = G2[v]; HC.cv = v; HREG.cols = q[0]; HREG.rows = q[1]; HREG.w = q[2] || 1536; HREG.h = q[3] || 1024; HC.W = HREG.cols * HREG.w; HC.H = HREG.rows * HREG.h;
}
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
// the height of the land alone (the painter asks it often, about the cliffs)
function hFh(lx, ly) {
  const C = HC, tx = clamp(lx >> 4, 0, C.tw - 1), ty = clamp(ly >> 4, 0, C.th - 1), fx = clamp((lx - tx * 16) / 16, 0, 1), fy = clamp((ly - ty * 16) / 16, 0, 1), LW = C.tw + 1, o = ty * LW + tx, f = C.fh;
  return (f[o] * (1 - fx) + f[o + 1] * fx) * (1 - fy) + (f[o + LW] * (1 - fx) + f[o + LW + 1] * fx) * fy;
}
// how wet the land is at a point, alone (hDepthAt asks it of everyone who stands near water)
function hFm(lx, ly) {
  const C = HC, tx = clamp(lx >> 4, 0, C.tw - 1), ty = clamp(ly >> 4, 0, C.th - 1), fx = clamp((lx - tx * 16) / 16, 0, 1), fy = clamp((ly - ty * 16) / 16, 0, 1), LW = C.tw + 1, o = ty * LW + tx, f = C.fm;
  return (f[o] * (1 - fx) + f[o + 1] * fx) * (1 - fy) + (f[o + LW] * (1 - fx) + f[o + LW + 1] * fx) * fy;
}
// how deep the water is at a point of the world, in pixels in from its edge, exactly as the painter has it below: 0 on
// dry ground, on a bridge and in the town. A tile is water or it is not (HC.k), but the water's edge runs through the
// tiles: who stands on the bank in one stands on dry ground, and who stands in the wet corner of another is in the water
// (HPOOLD: how many pixels of depth a pool's wetness over HPOOL is worth. A lake's bed falls about a pixel for each
// pixel in from its shore, as a river's does, to 17 or so in its middle; a pool in a marsh is seldom deep enough to swim)
const HPOOLD = 12;
function hDepthAt(x, y) {
  const C = HC; if (!C.k) return 0; const lx = x - C.x0, ly = y - C.y0; if (!(lx >= 0 && ly >= 0 && lx < C.W && ly < C.H) || hInTown(lx - C.W / 2, y)) return 0;
  const wtv = hMapAt(C.wt, lx, ly), pool = hFm(lx, ly) - HPOOL; if (wtv >= 128 && pool <= 0) return 0;
  if (hMapAt(C.rd, lx, ly) < 158) return 0;   // (a bridge over it)
  return max(wtv < 128 ? (128 - wtv) / 5 : 0, pool > 0 ? pool * HPOOLD : 0);
}
// whether a point is bare rock, as the painter has it: high ground, off the roads, out of the water, outside every place
// (off the bottom of the country it is as well)
function hRockPx(lx, ly, sites) {
  const C = HC; if (ly >= C.H) return true; if (hFh(lx, ly) <= HROCK || hMapAt(C.rd, lx, ly) <= 176 || hMapAt(C.wt, lx, ly) < 150) return false;
  for (const s of sites) { const dx = lx + C.x0 - s.x, dy = ly + C.y0 - s.y; if (dx * dx + dy * dy < s.r * s.r) return false; } return true;
}
// how far a point is from the nearest road (or river), read off its map: under 128 is on it, and each 5 more is a pixel further off
function hMapAt(map, lx, ly) {
  const C = HC, gx = clamp(lx / 4 - .5, 0, C.dw - 1.001), gy = clamp(ly / 4 - .5, 0, C.dh - 1.001), i = gx | 0, j = gy | 0, fx = gx - i, fy = gy - j, o = j * C.dw + i;
  return map[o] * (1 - fx) * (1 - fy) + map[o + 1] * fx * (1 - fy) + map[o + C.dw] * (1 - fx) * fy + map[o + C.dw + 1] * fx * fy;
}
function hStamp(map, x, y, hw) {
  const C = HC, r = hw + 24, i0 = max(0, (x - r) >> 2), i1 = min(C.dw - 1, (x + r) >> 2), j0 = max(0, (y - r) >> 2), j1 = min(C.dh - 1, (y + r) >> 2);
  for (let j = j0; j <= j1; j++) { const dy = j * 4 + 2 - y, d2 = dy * dy; for (let i = i0, o = j * C.dw + i0; i <= i1; i++, o++) { const dx = i * 4 + 2 - x, v = round((Math.sqrt(dx * dx + d2) - hw) * 5 + 128); if (v < map[o]) map[o] = max(0, v); } }
}
const hInTown = (dx, py) => abs(dx) < 800 && py > -40 && py < 360;
// what kind of ground a point of the country is. sites: the places whose clearings might take it in
function hKindPx(lx, ly, sites) {
  const C = HC, dx = lx - C.W / 2, py = ly + C.y0, rd = hMapAt(C.rd, lx, ly), trl = !C.lay && C.tk0 && C.tk0[(ly >> 4) * C.tw + (lx >> 4)]; hFields(lx, ly); hOpenWood(lx, ly);   // (hOpenWood: the wood thinned where the town's land is, 47-land.js. trl: a trail runs here, and no wood stands on it: 79-trails.js)
  if (!C.lay && HFREE.cut.size && HFREE.cut.has((ly >> 4) * C.tw + (lx >> 4))) return HK.grass;   // (wood the town has felled: 47-freeform.js)
  if (hInTown(dx, py)) { if (rd < 128) return HK.road; if (!C.lay && hSanctClear(lx + C.x0, py)) return HK.grass; const e = hPlanEdge(dx, C.lay || hTownHalf()); return hTownWood(py, e[0], e[1], e[3]) && !trl ? HK.wood : HK.grass; }
  // (a river is water a little past its banks, and a bridge is wider than its road: at the scale of tiles neither may have a gap)
  const water = hMapAt(C.wt, lx, ly) < 152 || HF_m > HPOOL;
  if (rd < (water ? 158 : 128)) return water ? HK.bridge : HK.road;
  if (water) return HK.water;
  for (const s of sites) if ((lx + C.x0 - s.x) * (lx + C.x0 - s.x) + (py - s.y) * (py - s.y) < s.r * s.r) return HK.grass;
  if (HF_h > HROCK && rd > 176) return HK.rock;
  if (HF_m > HMARSH) return HK.marsh;
  return HF_w > HWOOD && !trl ? HK.wood : HK.grass;
}
// by the town: the street's sides are clear, a belt of wood stands behind them, and past that the country is as it grew
// (HF_w must be current: hFields)
// (d: how deep the belt of trees along the wood's edge is there, hPlanEdge: none within the gates of a town whose land grows
// north and south, 47-land.js. Where that edge has drawn back, BALANCE_CONFIG.space.edge, the belt reaches no further out
// than it did: ground that was open stays open, so only wood turns to grass. HF_w far under nothing: the ground the walls
// stand on, which hOpenK clears whole, 47-land.js)
const hTownWood = (py, eN, eS, d) => { if (HF_w < -5) return false; return py < eN - 6 ? (py > eN - d || HF_w > HWOOD) : py > eS + 6 ? (py < eS + d || HF_w > HWOOD) : false; };
// and how deep in the wood a spot of the town's ground is, 0..1, for the painter alone: the same edges, but soft
function hTownWoodK(py, eN, eS, d, n) {
  const into = py < (eN + eS) / 2 ? eN - 6 - py : py - eS - 6; if (into <= 0) return 0;
  return min(1, into / 22) * max(d > 0 ? clamp((d - into) / 24 + .5, 0, 1) : 0, hWoodSoft(n));
}
const hWoodSoft = n => clamp((HF_w - HWOOD + (n - .5) * .4) / .4 + .5, 0, 1);   // (the country's: hFields first; n: the patch noise, which its edge wanders with)
function hCountryMake() {
  const C = HC, lakes = !!(HS && HS.v27), key = SEED + ':' + C.cv + (lakes ? ':L' : ''); if (C.key === key) return; C.key = key; const t0 = performance.now(), V2 = C.cv > 1, WB = BALANCE_CONFIG.world, hi = (HREG.cols - 1) >> 1, hj = (HREG.rows - 1) >> 1;   // (lakes: a town begun with them, 66-lands.js)
  const R = mulberry32((SEED ^ 0x434f554e) | 0), W = C.W, H = C.H, tw = C.tw = W >> 4, th = C.th = H >> 4, LW = tw + 1, mx = W / 2, my = H / 2 + .5;
  C.x0 = round(hMid() - W / 2); C.y0 = 184 - H / 2; C.chunks.clear(); C.things.clear(); C.map = null; C.tr = C.tr0 = C.tk = C.tk0 = C.op = C.opT = null; C.trails = []; C.wmarks = [];
  // (laid out as the country was before the town grew or felled anything, and before the sanctuary cleared its ground
  // (it clears its own as it is laid out), so that every place in it stands where it stood the first time, whatever
  // world was open before and however big the town now is: 1-hearth.js puts the town as it is now on it straight after)
  C.lay = BALANCE_CONFIG.build.land.rx[0]; C.lit = C.lay; C.dry = 0;
  // the regions, and the land each is
  // (each ring's lands, shuffled in turn: the first worlds' two lists are shuffled exactly as they always were)
  const lands = WB.lands[C.cv].map(l => hShuffle(l.slice(), R)), nl = [0, 0, 0, 0], used = new Set(), J = WB.wander[C.cv], SQ = C.cv > 2; C.regs = []; C.glades = []; C.homeR = null;   // (SQ: the square country)
  for (let j = 0; j < HREG.rows; j++) for (let i = 0; i < HREG.cols; i++) {
    const home = i === hi && j === hj, ring = max(abs(i - hi), abs(j - hj)), bio = home ? 'vale' : lands[ring - 1][nl[ring]++]; let name = 'Hearthvale';
    if (!home) do { const suf = HREG_SUF[bio]; name = HREG_PRE[floor(R() * HREG_PRE.length)] + suf[floor(R() * suf.length)]; } while (used.has(name)); used.add(name);
    C.regs.push({ i, j, id: j * HREG.cols + i, ring, bio, home, name, x: C.x0 + i * HREG.w, y: C.y0 + j * HREG.h, cx: home ? hMid() : round(C.x0 + (i + .5) * HREG.w + (SQ && ring === 1 && j === hj ? (i - hi) * R() : R() - .5) * J[0]), cy: home ? 184.5 : round(C.y0 + (j + .5) * HREG.h + (R() - .5) * J[1]) });
  }
  if (SQ) C.homeR = C.regs[hj * HREG.cols + hi];   // (the street runs a little past its narrower home region: hRegAt)
  // the three fields, on a lattice of tile corners: each measured in its own spreads, then leaned by the land around it
  const N = LW * (th + 1), fw = C.fw = new Float32Array(N), fh = C.fh = new Float32Array(N), fm = C.fm = new Float32Array(N), fa = C.fa = new Uint8Array(N), fd = C.fd = new Uint8Array(N), s = [0, 0, 0, 0, 0, 0].map(() => R() * 900);
  for (let j = 0; j <= th; j++) for (let i = 0; i <= tw; i++) { const o = j * LW + i, lx = i * 16, ly = j * 16; fw[o] = fbm(lx * .0042 + s[0], ly * .0042 + s[1], 3); fh[o] = fbm(lx * .0034 + s[2], ly * .0034 + s[3], 3); fm[o] = fbm(lx * .0046 + s[4], ly * .0046 + s[5], 2); }
  for (const f of [fw, fh, fm]) { let m = 0, v = 0; for (let i = 0; i < N; i++) m += f[i]; m /= N; for (let i = 0; i < N; i++) v += (f[i] - m) * (f[i] - m); const sd = sqrt(v / N) || 1; for (let i = 0; i < N; i++) f[i] = (f[i] - m) / sd; }
  hBlazeAt(.34);   // (how far it has come, for the fire that burns meanwhile, here and below: 99-blaze.js)
  const B = C.regs.map(r => HBIO[r.bio]), edge = t => { const q = clamp((t - .5) * 3 + .5, 0, 1); return q * q * (3 - 2 * q); }, lie = C.cv > 3 ? hLandsLie(B) : null;   // (lie: the lands of a country whose roads wander keep to no squares, 10-roads.js)
  for (let j = 0; j <= th; j++) for (let i = 0; i <= tw; i++) {
    const o = j * LW + i, lx = i * 16, ly = j * 16, u = lx / HREG.w - .5, v = ly / HREG.h - .5, i0 = clamp(floor(u), 0, HREG.cols - 2), j0 = clamp(floor(v), 0, HREG.rows - 2), sx = edge(clamp(u - i0, 0, 1)), sy = edge(clamp(v - j0, 0, 1));
    const q = j0 * HREG.cols + i0, b00 = B[q], b10 = B[q + 1], b01 = B[q + HREG.cols], b11 = B[q + HREG.cols + 1], own = lie && lie(lx, ly), mix = k => own ? own[k] : lerp(lerp(b00[k], b10[k], sx), lerp(b01[k], b11[k], sx), sy);
    // (around the town the land is kind: no crag, no fen, and the wood stands close)
    const m = hSm(520, 1000, hypot(lx - mx, (ly - my) * 1.6));
    fw[o] += mix(0) + (1 - m) * .5; fh[o] = lerp(-1, fh[o] + mix(1), m); fm[o] = lerp(-1, fm[o] + mix(2), m); fa[o] = round(clamp(mix(3), 0, 1) * 255); fd[o] = round(clamp(mix(4), 0, 1) * 255);
  }
  if (V2) hCountryShape(LW, th); hBlazeAt(.42);
  // rivers, and the roads: each drawn into a map of how far off it is
  const dw = C.dw = W >> 2, dh = C.dh = H >> 2; C.wt = new Uint8Array(dw * dh).fill(255); C.rd = new Uint8Array(dw * dh).fill(255); C.rivers = []; C.roads = []; C.brT = null;
  const sg = R() < .5 ? 1 : -1, RV = (WB.riverAt[C.cv] || WB.riverAt[2]).slice(0, V2 ? WB.rivers : 2).map(([at, more, amp], i) => [mx + (i & 1 ? -sg : sg) * (at + R() * more), amp]);
  for (const [bx, amp] of RV) { const p1 = R() * 6, p2 = R() * 6, pts = []; for (let y = -24; y <= H + 24; y += 4) { const x = bx + sin(y * .0031 + p1) * amp + sin(y * .0083 + p2) * 55; if (((y + 24) / 4) % 8 === 0) pts.push([x + C.x0, y + C.y0]); hStamp(C.wt, x, y, 14 + sin(y * .011 + p1) * 3); } C.rivers.push(pts); }
  C.masses = []; if (C.cv > 3) hMassesMake(LW);   // (where the mountains of a new country lie: clear of the rivers, and before the roads, which go round them. 66-mountains.js)
  const road = (ax, ay, bx, by, hw, wob) => {
    const d = hypot(bx - ax, by - ay) || 1, n = ceil(d / 3), nx = -(by - ay) / d, ny = (bx - ax) / d, ph = R() * 90, pts = [];
    for (let k = 0; k <= n; k++) { const t = k / n, o = sin(t * PI) * wob * (fbm(t * 3.1 + ph, ph * 1.7, 2) - .5) * 2.6, x = lerp(ax, bx, t) + nx * o, y = lerp(ay, by, t) + ny * o; hStamp(C.rd, x, y, hw); if (k % 8 === 0 || k === n) pts.push([x + C.x0, y + C.y0]); }
    C.roads.push({ pts, hw });
  };
  const nd = (i, j) => { const r = C.regs[j * HREG.cols + i]; return [r.cx - C.x0, r.cy - C.y0]; }, ROAM = C.cv > 3; let net = null;   // (ROAM: a country whose roads wander, laid once its main places are known, below; net: what hRoadsMake gives back, 10-roads.js)
  if (!ROAM) for (let j = 0; j < HREG.rows; j++) {
    const hw = j === hj ? 10 : 6;
    for (let i = 0; i < HREG.cols - 1; i++) { let a = nd(i, j), b = nd(i + 1, j); if (j === hj && i === hi - 1) b = [mx - 800, my]; if (j === hj && i === hi) a = [mx + 800, my]; road(a[0], a[1], b[0], b[1], hw, 110); }
    const a = nd(0, j), b = nd(HREG.cols - 1, j); road(-30, a[1] + (R() - .5) * 80, a[0], a[1], hw, 40); road(b[0], b[1], W + 30, b[1] + (R() - .5) * 80, hw, 40);
  }
  road(mx - 800, my, mx + 800, my, 10, 0); hBlazeAt(.5);
  if (!ROAM) for (let i = 0; i < HREG.cols; i++) for (let j = 0; j < HREG.rows - 1; j++) { let a = nd(i, j), b = nd(i, j + 1); if (i === hi && j === hj - 1) b = [mx - 640, my]; if (i === hi && j === hj) a = [mx + 640, my]; road(a[0], a[1], b[0], b[1], 6, 90); }
  // the places of the country: one at the heart of each region, by its crossroads, and others off in its corners
  C.sites = [];
  const wet = (x, y) => hMapAt(C.wt, x - C.x0, y - C.y0) < 200, site = (reg, kind, x, y, lv, main) => { const st = { id: C.sites.length, reg: reg.id, kind, x: round(x), y: round(y), r: HSITE_R[kind], lv, main: main ? 1 : 0, seed: (R() * 1e6) | 0 }; C.sites.push(st); return st; };
  // (in the square country's home vale the room past the town is in its corners: looked for nearer its edges, and longer)
  const spot = (reg, far) => { const h = SQ && reg.home, ex = h ? 100 : 170, ey = h ? 100 : 150; for (let k = 0; k < (net ? 400 : h ? 160 : 60); k++) { const x = reg.x + ex + R() * (HREG.w - ex * 2), y = reg.y + ey + R() * (HREG.h - ey * 2); if (wet(x, y) || hInTown(x - hMid(), y)) continue; if (hypot(x - hMid(), y - 184) < far) continue; if (C.sites.some(q => hypot(q.x - x, q.y - y) < (net && k > 200 ? 215 : 300))) continue; if (net && !net.room(x, y, k < 100)) continue; return [x, y]; } return null; };
  const holds = V2 ? WB.halls.map(rg => hShuffle(C.regs.filter(r => r.ring === rg && r.bio !== 'ash'), R)[0].id)
    : hShuffle(C.regs.filter(r => r.ring === 2 && r.bio !== 'ash'), R).slice(0, 2).map(r => r.id); if (!V2) holds.push(hShuffle(C.regs.filter(r => r.ring === 1), R)[0].id);
  // (the main place of a region, by its heart)
  const first = reg => {
    const ang = R() * 6.283, cx = reg.cx + cos(ang) * 96, cy = reg.cy + sin(ang) * 96, lv = reg.ring + (R() < .35 ? 1 : 0);
    const main = holds.includes(reg.id) ? 'hold' : reg.bio === 'ash' ? 'barrow' : reg.bio === 'crag' ? (R() < .6 ? 'mine' : 'den') : reg.bio === 'fen' ? (R() < .5 ? 'barrow' : 'den') : R() < .55 ? 'camp' : R() < .5 ? 'den' : 'barrow';
    site(reg, main, cx, cy, main === 'hold' ? min(3, reg.ring) : reg.bio === 'ash' ? 3 + (reg.ring > 2 ? 1 : 0) : lv, 1);
  };
  // (a country with fewer than two outlaws' camps has nearly nobody on its roads to fear and little on the war table to
  // raid or burn: the den or barrow at the heart of a stretch of wood or moor, the nearest home first, is made one, and
  // only then one in fen or crag, until there are two; most countries have that already and are left just as they were)
  const camps = () => {
    const soft = s => C.regs[s.reg].bio === 'wood' || C.regs[s.reg].bio === 'moor' ? 0 : 1;
    const can = C.sites.filter(s => s.main && (s.kind === 'den' || s.kind === 'barrow') && C.regs[s.reg].bio !== 'ash').sort((a, b) => soft(a) - soft(b) || C.regs[a.reg].ring - C.regs[b.reg].ring || a.id - b.id);
    for (let k = 2 - C.sites.filter(s => s.kind === 'camp').length, i = 0; k > 0 && i < can.length; k--, i++) { can[i].kind = 'camp'; can[i].r = HSITE_R.camp; }
  };
  // (where the roads wander, the main places come first: the roads are laid to them and round them, and the rest beside the roads)
  if (ROAM) { for (const reg of C.regs) if (!reg.home) first(reg); camps(); net = hRoadsMake(); }
  for (const reg of C.regs) {
    if (reg.home) { for (const kind of ['den', 'ruin', 'barrow']) { const p = spot(reg, kind === 'ruin' ? 420 : 560); if (p) site(reg, kind, p[0], p[1], 1); } continue; }
    if (!ROAM) first(reg);
    for (const kind of hShuffle(['den', 'ruin', 'barrow', 'grove', 'ruin', 'den'], R).slice(0, 2)) { const p = spot(reg, 0); if (p) site(reg, reg.bio === 'ash' && kind === 'den' ? 'barrow' : kind, p[0], p[1], reg.ring); }
  }
  if (!ROAM) camps();
  // a track leads to every place that is not on a road already
  if (net) net.tracks(); else for (const st of C.sites) { const reg = C.regs[st.reg]; if (st.main) continue; if (reg.home) road(st.x - C.x0, st.y - C.y0, mx + (st.x < hMid() ? -700 : 700), my, 4, 60); else road(st.x - C.x0, st.y - C.y0, reg.cx - C.x0, reg.cy - C.y0, 4, 60); }
  if (lakes) hLakesMake(LW, th); hBlazeAt(.56);   // (a new town's lakes: 66-lands.js)
  // what each tile is
  C.k = new Uint8Array(tw * th); C.sol = new Uint8Array(tw * th); C.gt = new Uint8Array(tw * th); C.ok = new Uint8Array(tw * th);
  const by = new Uint8Array(tw * th), none = [];   // (by: the tiles a place's clearing may take in; the rest need not be asked about every place)
  for (const s of C.sites) { const lx = s.x - C.x0, ly = s.y - C.y0; for (let j = max(0, floor((ly - s.r) / 16)); j <= min(th - 1, floor((ly + s.r) / 16)); j++) for (let i = max(0, floor((lx - s.r) / 16)); i <= min(tw - 1, floor((lx + s.r) / 16)); i++) by[j * tw + i] = 1; }
  for (let j = 0; j < th; j++) for (let i = 0; i < tw; i++) { const o = j * tw + i; C.k[o] = hKindPx(i * 16 + 8, j * 16 + 8, by[o] ? C.sites : none); }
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
    if (reg.home) { for (const sgn of [-1, 1]) { node(reg, 'log', null, hMid() + sgn * 250, 196, hMid() + sgn * 420, 224); node(reg, 'log', null, hMid() + sgn * 430, 150, hMid() + sgn * 640, 226); node(reg, 'stone', null, hMid() + sgn * 380, 150, hMid() + sgn * 700, 226); node(reg, 'wreck', null, hMid() + sgn * 520, 147, hMid() + sgn * 780, 168); if (sgn > 0) { const Wk = BALANCE_CONFIG.gather.wreck; node(reg, 'wreck', null, hMid() - Wk, 150, hMid() + Wk, 166); } node(reg, 'berry', null, hMid() + sgn * 300, 200, hMid() + sgn * 620, 230); } }
    all('log', b === 'vale' || b === 'wood' ? 6 : 2, (i, j) => near(i, j, HK.wood)); all('stone', b === 'crag' ? 6 : b === 'moor' ? 4 : 3, null); all('berry', b === 'fen' ? 2 : b === 'ash' ? 0 : 4, null);
    all('wreck', reg.home ? 1 : 2, (i, j) => near(i, j, HK.road)); all('ore', b === 'crag' ? 5 : b === 'moor' || b === 'ash' ? 2 : reg.ring ? 1 : 0, b === 'crag' ? (i, j) => near(i, j, HK.rock) : null); all('shard', b === 'ash' ? 5 : reg.ring >= 2 ? 1 : 0, null);
  }
  // crystal, in the far crags and the ash: placed by a hand of its own, so that the rest of the country is as it always was
  { const R2 = mulberry32((SEED ^ 0x43525953) | 0); for (const reg of C.regs) { if (reg.home) continue; const b = reg.bio, n = b === 'crag' || b === 'ash' ? (reg.ring | 0) : reg.ring >= 2 ? 1 : 0; for (let q = 0; q < n; q++) node(reg, 'crystal', b === 'crag' ? (i, j) => near(i, j, HK.rock) : null, reg.x + 40, reg.y + 40, reg.x + HREG.w - 40, reg.y + HREG.h - 40, R2); } }
  // the old places of the country (31-wild-places.js): last of all, by a hand of their own, so the rest is as it was
  C.wild = []; C.wildG = null; if (typeof hWildMake === 'function') hWildMake(); hBlazeAt(.64);
  // the strongholds (41-castles.js): last of all, on ground of their own, so the rest is as it was
  C.castles = null; if (typeof hCastlesMake === 'function') hCastlesMake();
  // the sanctuary about the hearth (48-sanctuary.js): after the strongholds, on ground of its own
  C.sanct = null; if (typeof hSanctMake === 'function') hSanctMake();
  // what is met along the roads, and the waystones (49-wayside.js): after the sanctuary, on ground of its own
  C.way = null; if (typeof hWayMake === 'function') hWayMake(); hBlazeAt(.72);
  // the rare things of each region (60-explore.js): last of all, by a hand of their own, their ids after every other's
  hMatNodes();
  // the first iron near the fire, where none lies there (5.14, 93-goals.js): after all of it, its id after every other's
  hIronMake();
  // the trails of the home vale (79-trails.js): after everything, by a hand of their own, so that nothing else has moved
  hTrailsMake();
  // ground under every place that came to lie in a pool, and a way to every place. Last of all, so that nothing moves for it
  hDryPlaces(); hTracksJoin();
  // and a pond or two by the town, which its walls will come to stand in on their arches (47-land.js)
  C.ponds = []; if (C.cv > 3) hHomePonds();
  C.lay = 0;
  hBlocksBuild();
  C.ms = round(performance.now() - t0); hBlazeAt(.8);
}
// Every place of the country has ground of its own to stand on. Places are set with an eye to the rivers alone, so one in
// twenty or so came to lie in a pool of the fens, its stones and its keepers on open water, where none of your people could
// follow; and a stronghold that found no dry ground near by left out whatever of it would have stood in the water
// (41-castles.js). Here the land comes up out of the water: a shore runs round the place, and the track to it comes ashore.
// It is done last, when everything else has been set, so that in an older town nothing stands elsewhere than it did
function hDryPlaces() {
  const C = HC, tw = C.tw, th = C.th, LW = tw + 1, fm = C.fm, wt = C.wt, dw = C.dw, dh = C.dh, wet = o => C.k[o] === HK.water || C.k[o] === HK.bridge, isles = [], redo = new Set();
  for (const s of C.sites) {
    const K = C.castles && C.castles[s.id], P = K ? null : hSiteParts(s), x = (K ? K.x : s.x) - C.x0, y = (K ? (K.yN + K.yS) / 2 : s.y) - C.y0, hx = K ? K.H : 0, hy = K ? (K.yS - K.yN) / 2 : 0;
    const a = K ? 34 : s.r * .95, b = K ? 84 : s.r * 1.45, off = (px, py) => hypot(max(0, abs(px - x) - hx), max(0, abs(py - y) - hy));   // (a: all of it land, so far out; b: from there on as it was)
    const i0 = max(0, floor((x - hx - b) / 16)), i1 = min(tw - 1, ceil((x + hx + b) / 16)), j0 = max(0, floor((y - hy - b) / 16)), j1 = min(th - 1, ceil((y + hy + b) / 16)); let n = 0, w = 0, r = 0;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const lx = i * 16 + 8, ly = j * 16 + 8; if (off(lx, ly) > a * .9) continue; n++; if (C.k[j * tw + i] === HK.water) { w++; if (hMapAt(wt, lx, ly) < 152) r++; } }
    const heart = K ? [[K.gate.x, K.yS + 30]] : [P.post, P.spot, [s.x, s.y - 8]], sunk = heart.some(p => C.k[hTileOf(p[0], p[1])] === HK.water); if (!sunk && w <= n * .12 && !(K && K.wet && w)) continue;
    for (let j = j0; j <= j1 + 1; j++) for (let i = i0; i <= i1 + 1; i++) { const o = j * LW + i, d = off(i * 16, j * 16); if (d < b) fm[o] = min(fm[o], lerp(HPOOL - .55, fm[o], hSm(a, b, d))); }
    // (a river is pushed back only where it runs through the middle of the place)
    if (r > n / 3 || heart.some(p => { const o = hTileOf(p[0], p[1]); return C.k[o] === HK.water && hMapAt(wt, (o % tw) * 16 + 8, ((o / tw) | 0) * 16 + 8) < 152; })) for (let j = j0 * 4; j < min(dh, j1 * 4 + 4); j++) for (let i = i0 * 4; i < min(dw, i1 * 4 + 4); i++) { const o = j * dw + i, d = off(i * 4 + 2, j * 4 + 2); if (d < b) wt[o] = max(wt[o], lerp(196, wt[o], hSm(a * .7, b * .85, d))); }
    for (let j = max(0, j0 - 1); j <= min(th - 1, j1 + 1); j++) for (let i = max(0, i0 - 1); i <= min(tw - 1, i1 + 1); i++) redo.add(j * tw + i);
    if (K) isles.push([s, K]);
  }
  HSITE.parts.clear(); C.dry = 1; C.brT = null; const land = [];   // (dry: what stands about a place is laid out afresh, none of it in a stream that runs by: 17-sites.js)
  for (const o of redo) if (wet(o)) { C.k[o] = hKindPx((o % tw) * 16 + 8, ((o / tw) | 0) * 16 + 8, C.sites); if (HK_COST[C.k[o]]) land.push(o); }
  // (a stronghold there has its walls and all that belongs in them after all, on open ground, and a track to its gate)
  for (const [s, K] of isles) { for (const o of redo) { const x = C.x0 + (o % tw) * 16 + 8, y = C.y0 + ((o / tw) | 0) * 16 + 8, k = C.k[o]; if ((k === HK.wood || k === HK.marsh || k === HK.rock) && x > K.x0 - 20 && x < K.x1 + 20 && y > K.yN - 24 && y < K.yS + 44) C.k[o] = HK.grass; } if (K.wet) { Object.assign(K, hCastlePlan(s, K.tier, K.lay, K.x, K.y, 0)); if (!C.roads.some(q => q.hw === 4 && q.pts[0][0] === round(K.gate.x) && q.pts[0][1] === round(K.yS + 4))) hCastleTrack(K); } }
  // (and a bridge is one to walk on: where a stronghold's track was drawn over a pool, the ground under it had stayed deep water)
  for (let o = 0; o < C.k.length; o++) if (C.k[o] === HK.water) { const lx = (o % tw) * 16 + 8, ly = ((o / tw) | 0) * 16 + 8; if (hMapAt(C.rd, lx, ly) < 158 && hKindPx(lx, ly, C.sites) === HK.bridge) { C.k[o] = HK.bridge; land.push(o); } }
  hLandJoin(land);
}
// what can be come to on foot: new ground (its tiles), wherever it joins the old
function hLandJoin(land) {
  const C = HC, tw = C.tw;
  while (land.length) { const o = land.pop(), x = o % tw; if (C.ok[o] || !HK_COST[C.k[o]]) continue; const by = [x < tw - 1 ? o + 1 : -1, x ? o - 1 : -1, o + tw, o - tw].filter(p => p >= 0 && p < C.k.length); if (!by.some(p => C.ok[p])) continue; C.ok[o] = 1; for (const p of by) if (!C.ok[p] && HK_COST[C.k[p]]) land.push(p); }
}
// Every place can be walked to. Its track is a narrow one, and where it went over rock or a pool on a slant, its squares
// could touch at their corners alone, which nobody can walk through: about one place in two thousand was shut in so.
// The track of such a place is made a little wider, all the way to the road it comes from
function hTracksJoin() {
  const C = HC, tw = C.tw, th = C.th, land = [];
  const shut = C.sites.filter(s => { const o = hTileOf(s.x, s.y); for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (C.ok[o + j * tw + i]) return false; return true; });
  for (const s of shut) for (const r of C.roads) {
    if (r.hw !== 4 || r.pts[0][0] !== s.x || r.pts[0][1] !== s.y) continue; const at = [];
    for (let i = 1; i < r.pts.length; i++) { const [ax, ay] = r.pts[i - 1], [bx, by] = r.pts[i], n = ceil(hypot(bx - ax, by - ay) / 4) || 1; for (let k = 0; k <= n; k++) { const x = lerp(ax, bx, k / n) - C.x0, y = lerp(ay, by, k / n) - C.y0; hStamp(C.rd, x, y, 7); at.push([x >> 4, y >> 4]); } }
    for (const [i, j] of at) for (let y = max(0, j - 1); y <= min(th - 1, j + 1); y++) for (let x = max(0, i - 1); x <= min(tw - 1, i + 1); x++) { const o = y * tw + x; if (HK_COST[C.k[o]]) { land.push(o); continue; } C.k[o] = hKindPx(x * 16 + 8, y * 16 + 8, C.sites); if (HK_COST[C.k[o]]) land.push(o); }
    C.brT = null;
  }
  hLandJoin(land);
}
// the land of a country of the second kind, shaped further before its tiles are read (by a hand of its own): ridges of
// rock along the high ground, which a road or a river cuts through (a pass, a gorge), and glades in the woods, a few of
// them with a pool. LW, th: the lattice's width and the tiles down
function hCountryShape(LW, th) {
  const C = HC, R = mulberry32((SEED ^ 0x52494447) | 0), Q = BALANCE_CONFIG.world, RG = Q.ridges, GL = Q.glades, fh = C.fh, fw = C.fw, fm = C.fm, mx = C.W / 2, my = C.H / 2;
  const bump = (cx, cy, r, f) => { const i0 = max(0, floor((cx - r) / 16)), i1 = min(LW - 1, ceil((cx + r) / 16)), j0 = max(0, floor((cy - r) / 16)), j1 = min(th, ceil((cy + r) / 16)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f(j * LW + i, hypot(i * 16 - cx, j * 16 - cy)); };
  for (const reg of C.regs) {
    if (reg.home) continue; const x0 = reg.x - C.x0, y0 = reg.y - C.y0, n = C.cv > 3 ? 0 : reg.bio === 'crag' ? RG.crag : reg.ring >= 2 ? RG[reg.bio] | 0 : 0;   // (none in a country of the fourth kind: 66-mountains.js hMassesMake)
    // a ridge: a few legs, turning a little at each, highest along its middle and tapering to its two ends, its width
    // swelling and narrowing as it goes. Its spine stands at rise however low the land about it lies (so that it is one
    // unbroken wall of rock, with a cliff along its foot), and lifts the ground about it a little as well
    for (let k = 0; k < n; k++) {
      const legs = RG.legs[0] + floor(R() * (RG.legs[1] - RG.legs[0] + 1)), w = RG.wide[0] + R() * (RG.wide[1] - RG.wide[0]), P = [[x0 + 220 + R() * (HREG.w - 440), y0 + 200 + R() * (HREG.h - 400)]]; let a = R() * TAU;
      const ph = R() * TAU; for (let l = 0; l < legs; l++) { a += (R() - .5) * 1.2; const d = RG.leg[0] + R() * (RG.leg[1] - RG.leg[0]), p = P[P.length - 1]; P.push([clamp(p[0] + cos(a) * d, 40, C.W - 40), clamp(p[1] + sin(a) * d * .7, 40, C.H - 40)]); }
      let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9; for (const p of P) { bx0 = min(bx0, p[0]); by0 = min(by0, p[1]); bx1 = max(bx1, p[0]); by1 = max(by1, p[1]); }
      const m = w * 3, i0 = max(0, floor((bx0 - m) / 16)), i1 = min(LW - 1, ceil((bx1 + m) / 16)), j0 = max(0, floor((by0 - m) / 16)), j1 = min(th, ceil((by1 + m) / 16));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const px = i * 16, py = j * 16; let best = 1e9, bt = 0;
        for (let s = 1; s < P.length; s++) { const [ax, ay] = P[s - 1], [bx, by] = P[s], vx = bx - ax, vy = by - ay, L2 = vx * vx + vy * vy || 1, t = clamp(((px - ax) * vx + (py - ay) * vy) / L2, 0, 1), d = hypot(px - ax - vx * t, py - ay - vy * t); if (d < best) { best = d; bt = (s - 1 + t) / (P.length - 1); } }
        if (best < m) { const wl = w * (.82 + .3 * sin(bt * 11 + ph)), g = Math.sqrt(sin(PI * (.06 + .88 * bt))) * Math.exp(-(best * best) / (2 * wl * wl)), o = j * LW + i; fh[o] = max(fh[o] + RG.rise * .35 * g, RG.rise * g); }
      }
    }
    // glades: the wood thinned to nothing in a ring, a pool in one of them now and then
    if (reg.bio === 'wood') for (let k = 0; k < GL.n; k++) {
      const r = GL.r[0] + R() * (GL.r[1] - GL.r[0]), cx = x0 + 200 + R() * (HREG.w - 400), cy = y0 + 180 + R() * (HREG.h - 360), pool = R() * GL.pool < 1;
      bump(cx, cy, r * 1.4, (o, d) => { const t = 1 - hSm(r * .7, r * 1.4, d); fw[o] -= 2.6 * t; if (pool) fm[o] += 2.7 * (1 - hSm(r * .12, r * .42, d)); });
      C.glades.push({ x: round(cx + C.x0), y: round(cy + C.y0), r: round(r) });
    }
  }
}
const HSITE_R = { den: 74, barrow: 84, ruin: 84, camp: 104, hold: 176, mine: 84, grove: 64 };
// the region a point is in (in the square country the whole of the town's own ground is the home vale's: C.homeR)
const hRegAt = (x, y) => HC.homeR && hInTown(x - hMid(), y) ? HC.homeR : HC.regs[clamp(floor((y - HC.y0) / HREG.h), 0, HREG.rows - 1) * HREG.cols + clamp(floor((x - HC.x0) / HREG.w), 0, HREG.cols - 1)];
const hTileOf = (x, y) => clamp((y - HC.y0) >> 4, 0, HC.th - 1) * HC.tw + clamp((x - HC.x0) >> 4, 0, HC.tw - 1);
const hKindAt = (x, y) => HC.k[hTileOf(x, y)];
const hInCountry = (x, y, m = 0) => x > HC.x0 + m && y > HC.y0 + m && x < HC.x0 + HC.W - m && y < HC.y0 + HC.H - m;
// the light has grown (or shrunk): the wood about the town stands somewhere else now. (hOpenSet: and is thinned on the
// land the town has north and south of its road, or stands there again: 47-land.js)
function hCountryTown() {
  const C = HC, lit = hLandWord(); if (C.lit === lit || !C.k) return; C.lit = lit; C.map = null; const O = hOpenSet() || [1e9, 1e9, -1e9, -1e9], q = [min(C.W / 2 - 810, O[0] - 40), min(-50 - C.y0, O[1] - 40), max(C.W / 2 + 810, O[2] + 40), max(370 - C.y0, O[3] + 40)];
  const i0 = (C.W / 2 - 800) >> 4, i1 = (C.W / 2 + 800) >> 4, j0 = (-40 - C.y0) >> 4, j1 = (360 - C.y0) >> 4;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) C.k[j * C.tw + i] = hKindPx(i * 16 + 8, j * 16 + 8, C.sites);
  if (typeof hSanctReopen === 'function') hSanctReopen();   // (the open ground of the sanctuary's places and the waystones, kept open: 48-sanctuary.js)
  // (a tree marked for felling where the wood has drawn back is no longer there to fell: BALANCE_CONFIG.space.edge)
  if (HS && HS.fell && HFREE.fell) for (const e of HS.fell.slice()) { const o = hTo(e[0]); if (o >= 0 && C.k[o] !== HK.wood) hFellDrop(e); }
  for (const m of [C.chunks, C.things]) for (const [key, v] of m) { if (v.x1 > q[0] && v.x0 < q[2] && v.y1 > q[1] && v.y0 < q[3]) { if (m === C.chunks) hChunkRedo(key); else m.delete(key); } }
}
// (6.9) a square of ground to be painted again: a whole one keeps its old picture until the new one is (hChunk)
function hChunkRedo(key) { const ch = HC.chunks.get(key); if (ch && ch.row >= 256) { ch.stale = 1; ch.next = null; } else HC.chunks.delete(key); }

// ---------------- what cannot be walked through ----------------
// a block is a box on the ground. g: a gate (1 west, 2 east): friends go through it, and so does anyone once it is down.
// post: a postern in the palisade (7-raids.js): friends go through it while it is not shut, and nobody's way is found by it
function hBlock(x0, y0, x1, y1, o) { const b = Object.assign({ x0, y0, x1, y1, g: 0, thin: 0 }, o); HC.blocks.push(b); return b; }
function hBlocksBuild() {
  const C = HC; if (!C.k) return; C.blocks.length = 0; C.bgrid.clear(); C.sol.fill(0); C.gt.fill(0); C.gates = {};
  if (HS) hTownBlocks();
  if (typeof hSiteBlocks === 'function') hSiteBlocks();
  if (typeof hWildBlocks === 'function') hWildBlocks();
  if (typeof hSanctBlocks === 'function') hSanctBlocks();
  if (typeof hWayBlocks === 'function') hWayBlocks();
  hPostBlocks();   // (the outposts: 60-explore.js)
  HFREE.gen++;   // (what is walked round has changed: the town's people look for their ways again)
  for (const b of C.blocks) {
    for (let j = floor(b.y0 / 64); j <= floor(b.y1 / 64); j++) for (let i = floor(b.x0 / 64); i <= floor(b.x1 / 64); i++) { const key = j * 8192 + i; let a = C.bgrid.get(key); if (!a) C.bgrid.set(key, a = []); a.push(b); }
    const i0 = max(0, (b.x0 - C.x0) >> 4), i1 = min(C.tw - 1, (b.x1 - C.x0) >> 4), j0 = max(0, (b.y0 - C.y0) >> 4), j1 = min(C.th - 1, (b.y1 - C.y0) >> 4);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const cx = C.x0 + i * 16 + 8, cy = C.y0 + j * 16 + 8, o = j * C.tw + i; if (b.g) { C.gt[o] = b.g; C.gates[b.g] = b; } else if (b.thin || (cx > b.x0 - 4 && cx < b.x1 + 4 && cy > b.y0 - 4 && cy < b.y1 + 4)) C.sol[o] = 1; }
  }
  hCartWaysFix();   // (the ways the outposts' carts go by, those that something now stands in: 60-explore.js)
}
// the town's own: the buildings of the far row, what stands in the near one, the hearth, and the walls and gates
// (a lot put down where you liked: its building, as wide as its picture and as deep as half its height, its foot on its
// line; a thing on a post, its post. Its whole ground is kept clear of trees and stones: hUnderSet)
function hTownBlocks() {
  const S = HS, mid = hMid(), under = [];
  for (const key in S.lots) {
    const L = S.lots[key]; if (L.x === undefined) continue; under.push(hApron(hLotBox(key))); if (L.k === 'farm' || L.k === 'range') continue;
    // (a length of fence or wall takes its whole width, so that lengths side by side make one run: 58-decor.js)
    const s = hearthSprite(L.k, max(1, L.lv + (L.up ? 1 : 0)), L.seed), b = hLotBox(key), row = HB[L.k].row, w = HB[L.k].run ? b[2] - b[0] : max(4, min(b[2] - b[0] - 6, s.w - 4)), d = row === 'x' ? 5 : row === 's' ? min(b[3] - b[1] - 8, 14) : min(b[3] - b[1] - 6, max(12, round(s.h * .5)));
    if (HB[L.k].run && L.seed >= HFLIP) hBlock(L.x - 3, b[1] + 2, L.x + 3, L.y - 1, { lot: key });   // (a length turned to run north and south: its whole depth, and narrow: 59-construct.js)
    else hBlock(L.x - w / 2, L.y - d, L.x + w / 2, L.y - 1, { lot: key });
  }
  hUnderSet(under);
  for (const key in S.lots) { const L = S.lots[key], row = hKeyRow(key), [mx, by] = hLotAt(key); if (L.x !== undefined || L.k === 'farm' || L.k === 'range' || L.k === 'yard') continue; const s = hearthSprite(L.k, max(1, L.lv + (L.up ? 1 : 0)), L.seed), w = min(key === HKEEP ? 104 : 60, s.w - 6); if (row === 'n') hBlock(mx - w / 2, by - (key === HKEEP ? 18 : 11), mx + w / 2, by, { lot: key }); else hBlock(mx - min(w, 22) / 2, HPLAN.s - 9, mx + min(w, 22) / 2, HPLAN.s - 1, { lot: key }); }
  hBlock(mid - 13, HPLAN.fire - 9, mid + 13, HPLAN.fire - 1, { lot: '0p' });
  if (typeof hWallBlocks === 'function') hWallBlocks();
}
// whether a body of radius r can stand at a point: 0 if it can, 1 if the ground will not have it, or the block in its way
function hFree(x, y, r, team) {
  const C = HC; if (!hInCountry(x, y, 6)) return 1; { const k = C.k[hTileOf(x, y)]; if (!HK_COST[k] && !(HSWIM.me && k === HK.water)) return 1; }   // (deep water holds back all but the warden, who swims: 66-lands.js)
  const i0 = floor((x - r) / 64), i1 = floor((x + r) / 64), j0 = floor((y - r) / 64), j1 = floor((y + r) / 64);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const a = C.bgrid.get(j * 8192 + i); if (!a) continue; for (const b of a) { if (x + r <= b.x0 || x - r >= b.x1 || y + r <= b.y0 || y - r >= b.y1) continue; if ((b.g || b.post) && (b.open || team === (b.own | 0) && !b.shut)) continue; return b; } }
  return 0;
}
// how slow the ground is at a point (1: open ground), for one who is light on their feet or not
// (water slows by its depth, as far as swimming, on whatever tile it lies: its edge runs through the tiles. 66-lands.js)
function hSlowAt(x, y, light) {
  const C = HC, o = hTileOf(x, y), k = C.k[o];
  if (k === HK.water || hShoreT(o)) { const d = hDepthAt(x, y), W = BALANCE_CONFIG.water; if (d > 0) return 1 + (W.slow - 1) * min(1, d / W.deep); if (k === HK.water) return 1; }
  return k === HK.wood ? (light ? 1.25 : 1.75) : k === HK.marsh ? (light ? 1.3 : 1.6) : k === HK.road || k === HK.bridge ? .88 : C.tk && C.tk[o] && hMapAt(C.tr, x - C.x0, y - C.y0) < 134 ? BALANCE_CONFIG.trails.speed : 1;   // (a trail is a little quicker than grass: 79-trails.js)
}
// (whether one of the tiles about a tile is water: there may be water on it too)
function hShoreT(o) { const k = HC.k, w = HC.tw, W = HK.water; return k[o - 1] === W || k[o + 1] === W || k[o - w] === W || k[o + w] === W || k[o - w - 1] === W || k[o - w + 1] === W || k[o + w - 1] === W || k[o + w + 1] === W; }

// ---------------- finding the way ----------------
const HPF = { g: null, f: null, from: null, mark: null, heap: null, hk: null, run: 0, n: 0, calls: 0, longT: -1e9 };   // (longT: when the last long look for a band was taken)
function hTileCost(o, light, team) {
  const C = HC, k = C.k[o], c = HK_COST[k]; if (!c || C.sol[o]) return 0;
  if (C.gt[o]) { const g = C.gates[C.gt[o]]; if (g && !g.open && (g.own | 0) !== team) return c + 26; }
  return (light && k === HK.wood ? 1.25 : c) * (HFREE.ck ? HFREE.ck[o] : 1) * (k === HK.grass && C.tk && C.tk[o] === 2 ? BALANCE_CONFIG.trails.cost : 1);   // (a worn path is the cheaper way: 47-freeform.js; and so is a trail: 79-trails.js)
}
// A*, over the tiles. o.light: goes through woods easily. o.team: whose (anyone but yours must break a gate to pass it).
// o.out: a rounded square {cx, cy, rx, ry, n} the way keeps off altogether, unless it starts or ends in it (a raid's road
// goes round the town, not through it: 7-raids.js hRaidKeepOff); or whatever its at(x, y) says is part of it.
// Gives the corners of the way as [x, y] pairs ending at the goal (or as near it as the search got), or null.
function hPath(x0, y0, x1, y1, o) {
  const C = HC, tw = C.tw, th = C.th, n = tw * th, P = HPF, light = !!(o && o.light), team = (o && o.team) | 0, most = (o && o.most) || 9000; if (!C.k) return null;
  const K = o && o.out, inK = K ? K.at || ((x, y) => (abs(x - K.cx) / K.rx) ** K.n + (abs(y - K.cy) / K.ry) ** K.n <= 1) : null, ko = inK && !inK(x0, y0) && !inK(x1, y1) ? inK : null;
  let dz = team === 0 && !(o && o.bold) ? hWayDanger() : null; const dzk = BALANCE_CONFIG.travel.quiet.path;   // (the ground that would wake a den, barrow or camp: dearer, so that yours go round it. o.bold: straight at it. 49-wayside.js)
  if (!P.g || P.g.length < n) { P.g = new Float32Array(n); P.f = new Float32Array(n); P.from = new Int32Array(n); P.mark = new Uint32Array(n); P.heap = new Int32Array(n); P.hk = new Float32Array(n); }
  const run = ++P.run, g = P.g, f = P.f, from = P.from, mark = P.mark; let heap = P.heap, hk = P.hk, hn = 0, key = 0; P.calls++;
  const sx = clamp((x0 - C.x0) >> 4, 0, tw - 1), sy = clamp((y0 - C.y0) >> 4, 0, th - 1); let gx = clamp((x1 - C.x0) >> 4, 0, tw - 1), gy = clamp((y1 - C.y0) >> 4, 0, th - 1);
  // (the goal is inside something: the nearest tile that can be stood on will do)
  if (!hTileCost(gy * tw + gx, light, team)) { let best = -1, bd = 1e9; for (let r = 1; r <= 7 && best < 0; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (max(abs(i), abs(j)) !== r) continue; const X = gx + i, Y = gy + j; if (X < 0 || Y < 0 || X >= tw || Y >= th || !hTileCost(Y * tw + X, light, team)) continue; const d = i * i + j * j; if (d < bd) { bd = d; best = Y * tw + X; } } if (best < 0) return null; gx = best % tw; gy = (best / tw) | 0; x1 = C.x0 + gx * 16 + 8; y1 = C.y0 + gy * 16 + 8; }
  const start = sy * tw + sx, goal = gy * tw + gx; if (dz && dz[goal]) dz = null;   // (one going into such a place means to: no way round it)
  const hE = o => { const dx = abs(o % tw - gx), dy = abs(((o / tw) | 0) - gy); return (max(dx, dy) + .414 * min(dx, dy)) * 1.3; };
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
    const cx = cur % tw, cy = (cur / tw) | 0, hc = f[cur] - g[cur]; if (hc < bestH) { bestH = hc; best = cur; } f[cur] = -1;   // (looked at, and once is enough: a slightly cheaper way to it that turns up later is let go. Opened again for every such gain, the tiles of a long way round were looked at twenty times and more each, and a search gave up with the way in reach; the ways are a hundredth dearer for it)
    for (let d = 0; d < 8; d++) {
      const ex = HPF_DX[d], ey = HPF_DY[d], X = cx + ex, Y = cy + ey; if (X < 0 || Y < 0 || X >= tw || Y >= th) continue; const nb = Y * tw + X, c0 = hTileCost(nb, light, team); if (!c0 || (ko && ko(C.x0 + X * 16 + 8, C.y0 + Y * 16 + 8))) continue; const c = dz && dz[nb] ? c0 * dzk : c0;
      if (ex && ey && (!hTileCost(cy * tw + X, light, team) || !hTileCost(Y * tw + cx, light, team))) continue;   // (no cutting a corner)
      const ng = g[cur] + c * (ex && ey ? 1.414 : 1); if (mark[nb] === run && (f[nb] < 0 || ng > g[nb] - .001)) continue;   // (g is kept in 32 bits: a sum that is less only by that rounding is no better way)
      mark[nb] = run; g[nb] = ng; f[nb] = ng + hE(nb); from[nb] = cur; push(nb);
    }
  }
  if (!found && seen > most) { if (P.fullT !== G.time) { P.fullT = G.time; P.full = 0; } P.full++; }   // (a search that ran out: they are counted, so that one tick is not asked for many)
  const tiles = []; for (let o = found ? goal : best; o >= 0 && tiles.length <= n; o = from[o]) tiles.push(o); tiles.reverse(); if (tiles.length < 2 && !found) return null;
  // the corners of it: wherever the straight line to a later tile is as good, the tiles between are left out
  const pts = tiles.map(o => [C.x0 + (o % tw) * 16 + 8, C.y0 + ((o / tw) | 0) * 16 + 8]); if (found) pts[pts.length - 1] = [x1, y1]; pts[0] = [x0, y0];
  const out = []; let a = 0; while (a < pts.length - 1) { let b = min(pts.length - 1, a + 14); while (b > a + 1 && (!hWalkLine(pts[a][0], pts[a][1], pts[b][0], pts[b][1], light, team) || (ko && !hLineOff(ko, pts[a], pts[b])))) b--; out.push(pts[b]); a = b; }
  if (!out.length) out.push(found ? [x1, y1] : pts[pts.length - 1]);   // (already standing on the goal's own tile)
  out.partial = !found; return out;
}
const HPF_DX = [1, -1, 0, 0, 1, 1, -1, -1], HPF_DY = [0, 0, 1, -1, 1, -1, 1, -1];
// whether the straight line between two points keeps off the ground that inK says is in (hPath's o.out)
function hLineOff(inK, p, q) { const n = ceil(hypot(q[0] - p[0], q[1] - p[1]) / 12); for (let i = 1; i < n; i++) if (inK(p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n)) return false; return true; }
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
// the bridges: down each side of a road where it is over a river, a post every so far, and a lantern at each end (as
// [y, x, 'bpost', level, seed]; worked out once for each country, from its roads and its rivers). A road crosses on a
// bridge of stone (its parapet's piers 0, its lantern pillars 1); a track on a footbridge of timber (2 and 3), and out.tb
// keeps where each of those stands, so the painter lays planks there and setts everywhere else
function hBridgePosts() {
  const C = HC; if (C.brT) return C.brT; const out = C.brT = []; out.tb = [];
  for (const r of C.roads) {
    const P = r.pts, sm = [], off = r.hw + 5, tim = r.hw <= 4 ? 2 : 0;
    for (let i = 1; i < P.length; i++) { const [ax, ay] = P[i - 1], [bx, by] = P[i], d = hypot(bx - ax, by - ay) || 1, n = max(1, round(d / 4)); for (let k = 0; k < n; k++) sm.push([lerp(ax, bx, k / n), lerp(ay, by, k / n), (bx - ax) / d, (by - ay) / d]); }
    const post = (q, lv, s) => { const x = q[0] - q[3] * off * s, y = q[1] + q[2] * off * s; if (hInCountry(x, y, 16)) out.push([round(y), round(x), 'bpost', lv + tim, out.length]); };
    for (let i = 0, a = -1; i <= sm.length; i++) {
      const wet = i < sm.length && hMapAt(C.wt, sm[i][0] - C.x0, sm[i][1] - C.y0) < 152;
      if (wet && a < 0) a = i;
      else if (!wet && a >= 0) {
        const b = i - 1;
        if (tim) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let k = max(0, a - 2); k <= min(sm.length - 1, b + 2); k++) { x0 = min(x0, sm[k][0]); y0 = min(y0, sm[k][1]); x1 = max(x1, sm[k][0]); y1 = max(y1, sm[k][1]); } out.tb.push([x0 - off - 6, y0 - off - 6, x1 + off + 6, y1 + off + 6]); }
        if (b - a >= 2) { for (let k = a + 1; k < b; k += 5) { post(sm[k], 0, 1); post(sm[k], 0, -1); } for (const e of [max(0, a - 1), min(sm.length - 1, b + 1)]) { post(sm[e], 1, 1); post(sm[e], 1, -1); } } a = -1; }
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
    const lx = tx * 16 + h1 * 15, ly = ty * 16 + h2 * 15, X = lx + C.x0, Y = ly + C.y0, dx = X - hMid(), SP = BALANCE_CONFIG.space, hu = hh(tx, ty, 75), burnt = HFREE.burnt.has(ty * C.tw + tx), life = burnt ? null : HBOLE.m.get(ty * C.tw + tx), put = (kind, lv, ox = 0, oy = 0, sd = (h4 * 997) | 0) => { if ((ox || oy) && C.tr && hMapAt(C.tr, lx + ox, ly + oy) < C.trOpen) return; if (burnt) { const K = HWX_TREES[kind]; if (!K || !K[lv]) return; kind = 'wild'; lv = 0; sd = (h4 * 997) | 0; } if (life && !ox && !oy && hBoleIs(kind, lv)) { hBolePut(list, life, ty * C.tw + tx, round(X), round(Y), kind, lv, sd); return; } list.push([round(Y + oy), round(X + ox), kind, lv, sd]); };   // (what is set a little off its tile's own point is not set down on a trail either: 79-trails.js)
    // (burnt: lightning has burned the trees of this tile. They stand withered where they grew, and what grew under them is gone: 65-weather.js)
    // (under a building nothing stands; where the town felled the wood, a stump, and here and there a bush: 47-freeform.js)
    if (HFREE.under.has(ty * C.tw + tx)) continue; if (C.tr && hMapAt(C.tr, lx, ly) < C.trOpen) continue;   // (and nothing stands on a trail, or leans over it: 79-trails.js)
    // (a tile's tree with a life of its own: come down, a stump, growing again; or one that grew from a seed where the country had none. 68-treelife.js)
    if (life && life[5]) { hBoleSown(list, life, ty * C.tw + tx, round(X), round(Y), (h4 * 997) | 0); continue; }
    if (HFREE.cut.has(ty * C.tw + tx)) { if (h3 < .34) put('tree', 3); else if (h3 < .42) put('tree', 2); continue; }
    if (sites.some(s => hypot(X - s.x, Y - s.y) < (s.sanct ? s.r + 16 : s.r * .86))) continue;   // (a sanctuary's place is open to its edge, and nothing leans in over it)
    if (k === HK.wood) {
      hFields(lx, ly); hOpenWood(lx, ly); const ash = HF_a > .5, dry = HF_d > .5, deep = HF_w - HWOOD, ox = (h3 - .5) * 14 + (h1 < .5 ? 8 : -8), oy = (h4 - .5) * 12;
      if (hMapAt(C.rd, lx, ly) < 150) { if (h3 < .3 * SP.cut) put('tree', 2); continue; }
      if (ash) { put('wild', h3 < .7 ? 0 : 1); if (h4 < .1) put('tree', 2, 6, 5); continue; }
      // (the sanctuary's grove of old timber: the giants stand close, with fern and saplings between: 48-sanctuary.js)
      if (hSanctGrove(X, Y)) { if (h3 < .42) { put('wild', dry ? 12 : 13, 0, 0, ((h4 * 997) | 0) % 37); if (h4 < .45) put('wild', 16, ox, oy + 4); } else if (h3 < .6) put('wild', 15, ox, oy); else if (h3 > .94) put('wild', 17, -ox, 5); else if (h4 < .5) put('wild', 16, ox * .5, oy); continue; }
      // (in the heart of a wood the giants stand, a tall fir where the land is dry, else a great broadleaf, turning where
      // the year has turned in that stretch of it; and under them, fern)
      if (deep > .75 && h3 < .3) { put('wild', dry ? 12 : fbm(tx * .031, ty * .031 + 9.1, 1) > .6 ? 14 : 13, 0, 0, ((h4 * 997) | 0) % 37); if (h4 < .5 && hu < SP.under) put('wild', 16, ox, oy + 4); continue; }
      // (at its edge the wood is young: birch, saplings, a broadleaf here and there, fern and bushes along it)
      // (room to breathe: at its edge the wood is open, a tree on some tiles and nothing on others; the undergrowth is thin)
      if (deep < .2) { if (hu > .3 + SP.second) continue; put('wild', h3 < .3 ? 4 : h3 < .55 ? 2 : h3 < .72 ? 15 : dry ? 3 : 2); if (h4 > .6 && hu < SP.under * .5) put('wild', h4 > .85 ? 16 : 15, ox, oy); else if (h4 < .14 && hu < SP.under * .5) put('tree', 2, 6, 5); continue; }
      put('wild', dry ? (h3 < .62 ? 3 : h3 < .8 ? 2 : 4) : h3 < .46 ? 2 : h3 < .8 ? 3 : h3 < .9 ? 4 : 5);
      if (h4 > 1 - SP.second) put('wild', h4 > .8 ? 3 : dry ? 3 : 2, ox, oy);   // (a second tree beside the first: on fewer tiles)
      if (hu < SP.under) { if (h4 < .1) put('tree', 2, 6, 5); else if (h3 > .955) put('wild', 17, -ox, 5); else if (h1 > .88) put('wild', 16, -ox * .6, 6); }
    } else if (k === HK.grass) {
      // (at the foot of a cliff, the stone that has come down off it)
      if (ty > 0 && C.k[(ty - 1) * C.tw + tx] === HK.rock) { if (h3 < .3) put('wild', 7, 0, -3); else if (h3 < .38) put('wild', 6, 0, -2); continue; }
      if (hInTown(dx, Y)) {
        // (where the town has cut the wood back: stumps, and bushes at the new edge)
        const wasWood = Y < 144 || Y > 238, lots = abs(dx) < lit + 30 && Y > 92 && Y < 262; if (lots) { if (h3 > .97 && (Y < 100 || Y > 256)) put('tree', 2); continue; }
        if (wasWood && h3 < .08 * SP.cut && abs(dx) > 120) put('tree', 3); else if (wasWood && h3 < .32 * SP.cut) put('tree', 2); else if (h3 > 1 - .015 * SP.cut) put('tree', 4); continue;   // (2.5: few stumps, none by the hearth: they looked like the wood you need)
      }
      if (hMapAt(C.rd, lx, ly) < 150) continue; hFields(lx, ly);
      const g3 = h3 / SP.things;   // (room to breathe: less of everything on open grass, in the same shares)
      if (HF_a > .5) { if (g3 < .035) put('wild', 0); else if (g3 < .07) put('wild', 9); else if (g3 < .1) put('tree', 4); }
      else if (g3 < .012) put('wild', HF_d > .5 ? 3 : 2); else if (g3 < .05) put('tree', 2); else if (g3 < .075) put('tree', 4); else if (g3 < .11 && HF_d < .5) put('wild', 8); else if (g3 < .13 && HF_d > .5) put('wild', 10);
    }   // (nothing of its own stands on rock: the mountains do, 66-mountains.js)
    else if (k === HK.marsh) { if (h3 < .55) put('wild', 11); if (h3 > .93) put('wild', 1); }
  }
  for (const b of hBridgePosts()) { const bx = b[1] - C.x0, by = b[0] - C.y0; if (bx >= x0 && bx < x0 + 256 && by >= y0 && by < y0 + 256) list.push(b); }
  hTrailMarks(list, x0, y0);   // (and the waymarks where the trails begin: 79-trails.js)
  if (y0 < HREG.h + 400) hThingsCold(list);   // (in the cold north: pines and firs, under snow. 66-lands.js)
  list.sort((a, b) => a[0] - b[0]); list.x0 = x0; list.y0 = y0; list.x1 = x0 + 256; list.y1 = y0 + 256; C.things.set(key, list); return list;
}

// ---------------- the ground itself, painted a square at a time ----------------
// the colour of water so deep (pixels in from its edge): pale in the shallows and darker with every step in, each shade
// run into the next as a pond's are, with nothing ruled between them; its ripples a little lighter. WA: the six blues,
// darkest first. What comes back is used at once
const HWATC = { o: [0, 0, 0], at: [0, 1.2, 3.5, 7, 11, 16] };   // (at: how deep each of the six blues lies, palest first. The third is where swimming begins)
function hWaterCol(WA, depth, sp, n, rip) {
  const o = HWATC.o, A = HWATC.at, d = max(0, depth + (n - .5) * 1.6 + (sp - .5) * .6); let i = 0; while (i < 4 && d > A[i + 1]) i++;
  const a = WA[5 - i], b = WA[4 - i], t = clamp((d - A[i]) / (A[i + 1] - A[i]), 0, 1), k = rip && depth >= 1.6 ? (depth < 6 ? .34 : .2) : 0, R = WA[4];
  for (let j = 0; j < 3; j++) { const v = a[j] + (b[j] - a[j]) * t; o[j] = v + (R[j] - v) * k; } return o;
}
const HGROUND = {
  GR: ['#28502b', '#316030', '#3a6e35', '#467f3b', '#559044', '#67a04e'], HE: ['#3f4a2b', '#4b5631', '#5c6638', '#6e7541', '#81854b', '#969658'], AS: ['#29252f', '#342f3a', '#403a45', '#4e4752', '#5e5760', '#70686e'],
  MR: ['#1d3529', '#264232', '#2f4e38', '#3a5a3d', '#476742', '#2c4a55'], WA: ['#1a3350', '#214264', '#29547a', '#356b92', '#5690b2', '#a9d2de'], FL: ['#ffd35a', '#f4efe6', '#e88bd0']
};
// A square is painted a few rows at a time, so that walking never waits on the painter: now: all of it, at once (2:
// whatever else has been painted this frame). A square to be painted again (stale: the fire's light grew, hCountryTown)
// is shown as it was until its new picture (next) is whole, and then the new one takes its place (6.9: a bare square of
// flat green was seen for a frame or more, near the town, as the light changed)
function hChunk(cx, cy, now) {
  const C = HC, key = cy * 64 + cx; let ch = C.chunks.get(key);
  if (!ch) {
    ch = hChunkNew(cx, cy); C.chunks.set(key, ch);
    if (C.chunks.size > max(C.need | 0, mobileDevice ? BALANCE_CONFIG.perf.ground.phone : BALANCE_CONFIG.perf.ground.keep)) { let old = null, ok = 0; for (const [k2, v] of C.chunks) if (v !== ch && (!old || v.use < old.use)) { old = v; ok = k2; } C.chunks.delete(ok); }
  }
  ch.use = C.use;
  if (ch.stale) { const nx = ch.next || (ch.next = hChunkNew(cx, cy)); if (!hChunkPaint(nx, now)) return ch; nx.use = C.use; C.chunks.set(key, nx); return nx; }
  return hChunkPaint(ch, now) ? ch : null;
}
// paint some of a square (now: all of it, if this frame still may): whether it is whole
function hChunkPaint(ch, now) {
  const C = HC; if (ch.row >= 256) return true;
  if (now) { if (C.painted >= 2 && now !== 2) return false; C.painted++; hChunkRows(ch, 256); return true; }
  if (C.rows > 0) { const n = min(C.rows, 256 - ch.row); C.rows -= n; hChunkRows(ch, n); }
  return ch.row >= 256;
}
// a square of ground, not painted yet
function hChunkNew(cx, cy) {
  const C = HC, S = 256, m = mk(S, S), X0 = cx * S, Y0 = cy * S, NW = (S >> 2) + 1, N = new Float32Array(NW * NW), eN = new Float32Array(S), eS = new Float32Array(S), eC = new Float32Array(S), eD = new Float32Array(S), mid = C.W / 2, lit = hTownHalf(), op = C.op ? C.op.filter(b => b[2] > X0 - 90 && b[0] < X0 + S + 90 && b[3] > Y0 - 90 && b[1] < Y0 + S + 90) : [];   // (op: the town's land near here, where the wood is thinned. 47-land.js)
  // slow noise, one value for each 4 by 4 block, so the grass lies in soft patches; and the town's own edge of the wood, for each column
  for (let j = 0; j < NW; j++) for (let i = 0; i < NW; i++) N[j * NW + i] = fbm(((X0 >> 2) + i) * .11, ((Y0 >> 2) + j) * .11 + 31.7, 2);
  for (let x = 0; x < S; x++) { const e = hPlanEdge(X0 + x - mid, lit); eN[x] = e[0]; eS[x] = e[1]; eC[x] = e[2]; eD[x] = e[3]; }
  const ch = { cv: m[0], g: m[1], img: m[1].createImageData(S, S), row: 0, N, eN, eS, eC, eD, op, use: C.use, x0: X0, y0: Y0, x1: X0 + S, y1: Y0 + S, cx, cy, sites: (C.wildG ? C.sites.concat(C.wildG) : C.sites).filter(s => s.x - C.x0 > X0 - s.r && s.x - C.x0 < X0 + S + s.r && s.y - C.y0 > Y0 - s.r && s.y - C.y0 < Y0 + S + s.r),
    tb: hBridgePosts().tb.filter(b => b[2] > X0 + C.x0 && b[0] < X0 + S + C.x0 && b[3] > Y0 + C.y0 && b[1] < Y0 + S + C.y0),   // (tb: the footbridges of timber here)
    // and, for each column, whether each of the six rows above was rock (a bit each, the last row lowest)
    up: new Uint8Array(S) };
  ch.rim = ch.sites.filter(s => !hInTown(s.x - hMid(), s.y));   // (those that lie outside the town's ground, and may reach over its edge)
  for (let x = 0; x < S; x++) for (let d = 6; d >= 1; d--) ch.up[x] = (ch.up[x] << 1) | (Y0 - d >= 0 && hRockPx(X0 + x, Y0 - d, ch.sites) ? 1 : 0);
  ch.trl = hTrailIn(X0, Y0, S);
  return ch;
}
let HGP = null;
// round a place (sd: how far off its middle, in its own radius): whether the ground is trodden bare there, and how much of
// the wood's shade is left on the grass past that
const hBareAt = (sd, n, sp) => sd < .34 + n * .5 + (sp - .5) * .16, hShadeAt = (sd, n, sp) => clamp((sd + (n - .5) * .34 + (sp - .5) * .1 - .9) / .22, 0, 1);
const HSEAM = 120;   // (how far in from the edge of the town's ground its grass begins to turn into the country's, in pixels)
// the ground's patch noise at a pixel of its chunk, eased between the points it is kept at (every 4 pixels): with the
// grass's grain calmed (BALANCE_CONFIG.space.jitter) a step every 4 pixels would show as blocks
function hNoiseAt(N, NW, x, y) { const i = x >> 2, j = y >> 2, fx = (x & 3) / 4, fy = (y & 3) / 4, o = j * NW + i, a = N[o], b = N[o + 1], c = N[o + NW], d = N[o + NW + 1]; return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; }
function hChunkRows(ch, rows) {
  const C = HC, S = 256, a = ch.img.data, X0 = ch.x0, Y0 = ch.y0, mid = C.W / 2, N = ch.N, NW = (S >> 2) + 1, eN = ch.eN, eS = ch.eS, eC = ch.eC, eD = ch.eD, op = ch.op.length ? ch.op : null, OP = BALANCE_CONFIG.build.land.deep.open, sites = ch.sites, y1 = min(S, ch.row + rows), up = ch.up;
  // (room to breathe: the grass in calm patches, with few specks, flowers and tufts on it: BALANCE_CONFIG.space)
  const SPC = BALANCE_CONFIG.space, JIT = SPC.jitter, SPK = SPC.speck, FLW = 1 - SPC.flower, TUF = 1 - SPC.tuft;
  if (!HGP) { const P = HGROUND; HGP = { GR: P.GR.map(hRgb), HE: P.HE.map(hRgb), AS: P.AS.map(hRgb), MR: P.MR.map(hRgb), WA: P.WA.map(hRgb), FL: P.FL.map(hRgb), DR: HPAL.dirt.map(hRgb), ST: HPAL.stone.map(hRgb), WD: HPAL.wood.map(hRgb) }; }
  const { GR, HE, AS, MR, WA, FL, DR, ST, WD } = HGP, TR = ch.trl ? C.tr : null;   // (TR: the trails' map, where a trail crosses this square: 79-trails.js)
  for (let y = ch.row; y < y1; y++) {
    const ly = Y0 + y, py = ly + C.y0;
    for (let x = 0; x < S; x++) {
      const lx = X0 + x, dx = lx - mid, n = hNoiseAt(N, NW, x, y), sp = hh(lx, ly, 17), o = (y * S + x) * 4, rdv = hMapAt(C.rd, lx, ly), tc = TR ? hTrailPx(hMapAt(TR, lx, ly), sp, n, DR, ST) : null; let c, dk = 1, rk = false; hFields(lx, ly); if (op) HF_w -= OP * hOpenK(op, lx + (n - .5) * 40, ly + (n - .5) * 30);
      if (hInTown(dx, py)) {
        let sd = 9; for (const s of ch.rim) sd = min(sd, hypot(lx + C.x0 - s.x, py - s.y) / s.r);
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
        else if (tc) c = tc;   // (a trail, or the path to a door: 79-trails.js)
        else if (hBareAt(sd, n, sp)) c = DR[n + (sp - .5) * .5 > .55 ? 3 : 2];   // (the trodden ground of a place outside, over the edge)
        else {
          // (the last of it before the country's: more and more as the country has it, so that no line is ruled between them)
          const ed = min(HPLAN.half - abs(dx), py - HPLAN.top, HPLAN.bot - py), k = ed < HSEAM ? 1 - ed / HSEAM : 0, wob = (n - .5) * 46 + (sp - .5) * 12, wk0 = hSanctClear(lx + C.x0, py) || HF_w < -5 ? 0 : hTownWoodK(py + wob, eN[x], eS[x], eD[x], n);
          const wk = (k ? lerp(wk0, hWoodSoft(n), k) : wk0) * hShadeAt(sd, n, sp), wood = wk > .5, t = n + (sp - .5) * JIT - wk * .16, q = k ? hh(lx >> 1, ly >> 1, 5) : 1, pal = q < HF_a * k ? AS : q < HF_d * .9 * k ? HE : GR;
          c = pal[t < .3 ? 1 : t < .44 ? 2 : t < .58 ? 3 : t < .74 ? 4 : 5]; if (sp < SPK) c = pal[0]; else if (sp > FLW && !wood && eC[x] > .5) c = FL[(lx + ly) % 3];
          else if (!wood && eC[x] > .5 && ((py > 118 && py < 170) || (py > 200 && py < 252)) && sp > TUF - (1 - FLW)) c = GR[5];
        }
      } else {
        const wtv = hMapAt(C.wt, lx, ly), pool = HF_m - HPOOL, water = wtv < 128 || pool > 0, road = rdv < 128 + (sp - .5) * 16;
        let st = null, sd = 9; for (const s of sites) { const d = hypot(lx + C.x0 - s.x, py - s.y) / s.r; if (d < sd) { sd = d; st = s; } }
        if ((wtv < 152 || pool > 0) && rdv < 158) {
          let tim = false; for (const b of ch.tb) if (lx + C.x0 > b[0] && lx + C.x0 < b[2] && py > b[1] && py < b[3]) { tim = true; break; }
          if (tim) { const pk = (lx + ly) & 3; c = rdv > 150 ? WD[sp < .5 ? 0 : 1] : WD[pk === 0 ? 1 : sp < .2 ? 2 : sp > .85 ? 4 : 3]; }   // a footbridge: planks, and a rail down each side
          else if (rdv > 140) c = rdv > 152 ? ST[1] : rdv > 146 ? ST[3] : ST[sp < .2 ? 4 : 5];   // a bridge of stone: its parapets, coped
          else { const rowI = ly >> 2, off = (rowI & 1) * 3, gx = (lx + off) % 6, gy = ly & 3, cell = hh(((lx + off) / 6) | 0, rowI, 61); c = gx === 0 || gy === 0 ? ST[1] : gy === 1 ? ST[cell > .7 ? 5 : 4] : ST[cell > .8 ? 4 : cell > .4 ? 3 : 2]; }   // and its deck, laid in setts
        }
        else if (water) {
          const depth = max(wtv < 128 ? (128 - wtv) / 5 : 0, pool > 0 ? pool * HPOOLD : 0), rip = ((lx + (ly >> 1) * 3) % 17 === 0 || (lx * 3 + ly * 5) % 41 === 0) && sp > .35;
          c = hWaterCol(WA, depth, sp, n, rip);   // (pale at its edge and darker with every step in, each shade run into the next)
          if (rdv < 172) c = WA[depth < 1.6 ? 3 : 0];   // (a bridge's shadow on the water, either side of it)
        }
        else if (road) { const mm = n + (sp - .5) * .5; c = DR[mm > .58 ? 4 : 3]; if (sp > .99) c = ST[4]; else if (sp < .04) c = DR[2]; }
        else if (rdv < 141 && sp < .5) c = DR[sp < .18 ? 2 : 3];
        else if (tc) c = tc;   // (a trail: 79-trails.js)
        else if (wtv < 150 + sp * 14 || pool > -.09 - sp * .05) c = sp < .3 ? DR[3] : sp < .55 ? DR[4] : MR[4];   // the bank
        else if (hBareAt(sd, n, sp)) c = HF_a > .5 ? AS[sp < .5 ? 1 : 2] : DR[n + (sp - .5) * .5 > .55 ? 3 : 2];   // a place's trodden ground
        else if (HF_h > HROCK + (sp - .5) * .05 && rdv > 176 && !(st && sd < 1)) {
          // bare rock: broken stone, and little of it is seen, for a mountain stands on it (66-mountains.js): a rim along its
          // foot, and what shows of it while the mountain thins out about the warden
          const t = n + (sp - .5) * .3 + (hh(lx >> 2, (ly >> 2) + ((lx >> 2) & 1), 5) - .5) * .22; rk = true; c = ST[t < .4 ? 1 : t < .66 ? 2 : 3]; if (sp > .97) c = ST[4]; else if (sp < .04) c = ST[0];
        }
        else if (HF_m > HMARSH + (sp - .5) * .1 && !(st && sd < .82 + n * .36 + (sp - .5) * .16)) { const t = n + (sp - .5) * .3; c = MR[t < .34 ? 0 : t < .48 ? 1 : t < .6 ? 2 : t < .74 ? 3 : 4]; if (hh(lx >> 2, ly >> 2, 9) > .87) c = MR[5]; }
        else {
          const wk = hWoodSoft(n) * hShadeAt(sd, n, sp), wood = wk > .5, t = n + (sp - .5) * JIT - wk * .16, q = hh(lx >> 1, ly >> 1, 5), pal = q < HF_a ? AS : q < HF_d * .9 ? HE : GR;
          c = pal[t < .3 ? 1 : t < .44 ? 2 : t < .58 ? 3 : t < .74 ? 4 : 5]; if (sp < SPK) c = pal[0]; else if (sp > FLW && !wood && pal === GR) c = FL[(lx + ly) % 3]; else if (sp > 1 - SPK * 2 && pal === AS) c = ST[4];
        }
        if (ly < HREG.h + 220) { const ck = hColdPx(lx, ly); if (ck > 0) c = hSnowCol(c, ck, water, rk, road, sp, n); }   // (the cold north, under snow: 66-lands.js)
        // (at the foot of a cliff, its shadow)
        if (!rk && !water && (up[x] & 37)) dk = up[x] & 1 ? .56 : up[x] & 4 ? .7 : .85;
      }
      up[x] = ((up[x] << 1) | (rk ? 1 : 0)) & 63;
      a[o] = c[0] * dk; a[o + 1] = c[1] * dk; a[o + 2] = c[2] * dk; a[o + 3] = 255;
    }
  }
  ch.row = y1; if (y1 < S) return;
  const g = ch.g; g.putImageData(ch.img, 0, 0); ch.img = null; ch.N = null;
  // the shade under whatever stands here
  g.fillStyle = 'rgba(10,7,20,.2)';
  for (const t of hThings(ch.cx, ch.cy)) { const w = hShadeW(t[2], t[3]); if (!w) continue; const X = t[1] - C.x0 - X0, Y = t[0] - C.y0 - Y0; g.fillRect(X - w, Y - 1, w * 2, 3); g.fillRect(X - w + 2, Y - 2, w * 2 - 4, 5); }
}
// how wide the shade under a thing that stands is (0: none, it has its own)
function hShadeW(k, v) { if (k === 'bpost') return v === 1 ? 4 : 2; if (k === 'wmark') return 2; if (k === 'tree') return v < 2 ? 9 : 4; if (k !== 'wild') return 4; return v >= 12 && v <= 14 ? 14 : v >= 2 && v <= 5 ? 9 : v === 6 || v >= 16 ? 0 : v === 15 ? 3 : 4; }
// the ground under a view of the world
function hGroundDraw(c, left, top, vw, vh) {
  const C = HC, GK = BALANCE_CONFIG.perf.ground; C.use++; C.painted = 0; C.rows = 0;
  const i0 = max(0, floor((left - C.x0) / 256)), i1 = min((C.W >> 8) - 1, floor((left + vw - C.x0) / 256)), j0 = max(0, floor((top - C.y0) / 256)), j1 = min((C.H >> 8) - 1, floor((top + vh - C.y0) / 256));
  C.need = (i1 - i0 + 3) * (j1 - j0 + 3);   // (9.2: never fewer kept than a view and the ring about it take: a wide FIELD OF VIEW takes more than the balance sheet's number)
  // (9.2, sx, sy: at a zoom that is neither whole nor a half, a FIELD OF VIEW other than 90, the squares are moved, all
  // by the same part of a pixel, so that each begins on a whole pixel of the screen: a square is a whole number of them
  // across there, cam.zoom.grain, and two that met part of the way through a pixel showed a thin line between them)
  const Z = TOWN.z || 1, off = (Z * 2) % 1 !== 0, sx = off ? round((C.x0 - left) * Z) / Z - (C.x0 - left) : 0, sy = off ? round((C.y0 - top) * Z) / Z - (C.y0 - top) : 0;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const ch = hChunk(i, j, 1), X = C.x0 + i * 256 + sx, Y = C.y0 + j * 256 + sy; if (ch) c.drawImage(ch.cv, X, Y); else { c.fillStyle = '#2c552d'; c.fillRect(X, Y, 256, 256); C.flat = (C.flat || 0) + 1; } }   // (C.flat: the bare squares ever drawn, which the camera's test counts)
  // (and, a few rows a frame, the ring of squares just out of sight. 9.1: a slice of rows at a time, and no more once the
  // painting has had its share of the frame: 72 rows every frame was a fifth of a frame and more on a slow machine, and
  // the walk stuttered each time a new row of squares came near. The tests, which step the game themselves, paint by
  // the count alone, so that what they see does not turn on how fast the machine is)
  let more = GK.rows; const t0 = G.manual ? 0 : performance.now();
  ring: for (let j = j0 - 1; j <= j1 + 1; j++) for (let i = i0 - 1; i <= i1 + 1; i++) if ((i < i0 || i > i1 || j < j0 || j > j1) && i >= 0 && j >= 0 && i < C.W >> 8 && j < C.H >> 8) {
    for (;;) { const n = min(GK.slice, more); C.rows = n; hChunk(i, j, 0); const used = n - C.rows; more -= used; if (more <= 0 || (t0 && performance.now() - t0 > GK.ms)) break ring; if (used < n) break; }
  }
  C.rows = 0;
}
// the whole country as a small picture, a pixel for each tile: the war table's map, and the corner map
function hCountryMap() {
  const C = HC, key = C.key + ':' + C.lit; if (C.map && C.mapKey === key) return C.map; C.mapKey = key;
  const m = mk(C.tw, C.th), g = m[1], img = g.createImageData(C.tw, C.th), a = img.data, LW = C.tw + 1;
  const col = [[70, 127, 59], [147, 128, 94], [42, 84, 46], [41, 84, 122], [109, 108, 122], [47, 78, 56], [138, 102, 68]], ash = [78, 71, 82], ashW = [52, 47, 58], heath = [110, 117, 65], trail = [176, 158, 118];
  for (let j = 0; j < C.th; j++) for (let i = 0; i < C.tw; i++) {
    const o = j * C.tw + i, k = C.k[o], fa = C.fa[j * LW + i] / 255, fd = C.fd[j * LW + i] / 255, q = hh(i, j, 3); let c = col[k];
    if (k === HK.grass) c = C.tk && C.tk[o] === 2 ? trail : q < fa ? ash : q < fd * .9 ? heath : c; else if (k === HK.wood && q < fa) c = ashW;   // (a trail shows on the map, paler than the road: 79-trails.js)
    const s = .92 + q * .14; a[o * 4] = c[0] * s; a[o * 4 + 1] = c[1] * s; a[o * 4 + 2] = c[2] * s; a[o * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0); C.map = m[0]; return C.map;
}
