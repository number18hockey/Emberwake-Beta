// ============================================================
//  THE HEARTH: strongholds. Every outlaws' camp and every other warden's hall stands behind a wall of its own, laid out
//  when the country is made (hCastlesMake) and the same for as long as that country lasts:
//    stockade   stakes all round, two watch platforms, a timber way in; tents round a fire          an outlaws' camp
//    fort       stakes, a watch post of logs at each corner, a gate of logs; the chief's longhouse   a camp of II and up
//    castle     coursed stone, a square tower at each corner, a gatehouse; a stone keep             the near warden's hall
//    fortress   dressed stone, round towers under slate, a great gatehouse; an inner wall, and       the far wardens' halls
//               behind it the keep, the armoury and the storehouse
//               (out in the borderlands of a wider country, the third ring: a great fortress, laid    the farthest hall
//               out on the grand plan. Half as wide again, a tower more on each long wall, the keep
//               between two towers of its own in an inner ward with a chapel, and two barracks, kennels
//               and a drill yard in the outer)
//  A stronghold stands on the nearest dry ground to where its place was put, and the wood is cut back from it; nothing
//  else in the country moves for it. Its wall is a line nobody walks through but at the gate, and the gate is shut to
//  anyone not of the garrison until it is broken (axes do it; swords hardly), the place falls, or there is peace.
//  Who keeps it (17-sites.js asks hCastleRoles): a guard on the gate, men in the yard, a patrol going round inside, a
//  reserve asleep in the barracks that turns out when the horn goes, and in front of the keep its captain: the warden
//  of the hall themself, or the outlaws' chief. Up on the towers are bows (not men you can reach: storm the tower's
//  foot, inside the wall, and its bow is silenced). What is kept there (the stores, the armoury, the strongroom) can be
//  broken open and carried off once nobody stands over it. A fallen camp can fly your banner: then it is not lived in
//  again, its gate and its bows are yours, and it sends a cart home each morning; a warden's hall is taken as it always
//  was, by its fire (7-raids.js: hHoldTake), and its gate and bows are yours too.
//  Kept with the town, in HS.land[id] (17-sites.js): g, how much of the gate still stands (1 whole, 0 broken; gi, the
//  inner gate's); m, which of the garrison are dead (a bit for each, in hSiteComp's order); lt, which stores have been
//  broken open.
// ============================================================

// ---------------- the four kinds ----------------
// H, N, S: the walls' lines (half the width; the north and the south, from the middle). wall: the wall's level, as the
// town's (40-walls.js). pass: how wide the way through the gate is (whole squares of the ground). ghp: what the gate
// takes to break. bow: the bows on its towers (and over its gate). timber: its gate is of logs
const HCT = {
  stockade: { n: 'stockade', H: 72, N: -56, S: 50, wall: 1, pass: 16, ghp: BALANCE_CONFIG.siege.gate.stockade, timber: 1, bow: { dmg: 5, range: 150, cd: 110 } },
  fort: { n: 'fort', H: 80, N: -62, S: 56, wall: 1, pass: 16, ghp: BALANCE_CONFIG.siege.gate.fort, timber: 1, bow: { dmg: 5, range: 160, cd: 104 } },
  castle: { n: 'castle', H: 116, N: -92, S: 86, wall: 2, pass: 32, ghp: BALANCE_CONFIG.siege.gate.castle, bow: { dmg: 6, range: 175, cd: 96 } },
  fortress: { n: 'fortress', H: 136, N: -104, S: 96, wall: 3, pass: 32, ghp: BALANCE_CONFIG.siege.gate.fortress, bow: { dmg: 7, range: 185, cd: 92 }, inner: -16 },
  // (the grand plan: not a kind of its own but the way a fortress in the far ring is laid out; its kind stays a fortress)
  grand: { n: 'fortress', H: 196, N: -156, S: 124, wall: 3, pass: 32, ghp: BALANCE_CONFIG.siege.gate.grand, bow: { dmg: 7, range: 185, cd: 92 }, inner: -34 }
};
const HCT_IN = BALANCE_CONFIG.siege.gate.inner;   // what the inner gate of a fortress takes to break
const hCastleTier = s => s.kind === 'camp' ? (s.lv >= 2 ? 'fort' : 'stockade') : s.kind === 'hold' ? (HC.regs[s.reg].ring >= 2 ? 'fortress' : 'castle') : '';
const hCastleOf = s => s && HC.castles ? HC.castles[s.id] || null : null;
// whose colours it flies (HRCOL): a warden's own, or the outlaws'
function hCastleCol(s) { const rv = s.kind === 'hold' ? hRivalOf(s) : null; return rv ? rv.col : 3; }
function hCastleTeam(s) { const rv = s.kind === 'hold' ? hRivalOf(s) : null; return rv ? 3 + HS.rivals.indexOf(rv) : 9; }

// ---------------- what stands inside each ----------------
// [kind, level (c: in the owner's colours, as 'place' takes them), x, y, block half-width, block depth, role, o]
// roles: keep, barracks, armory, store (and anything else is only to look at). The towers are [kind, level, x, y, where
// the bow stands on it (from its foot), name]; the corners are put in by the walls' level
function hCastleLayout(tier) {
  if (tier === 'stockade') return {
    gate: ['place', 'c15', 56], towers: [['place', 'c13', -54, 30, [0, -29], 'west platform'], ['place', 'c13', 54, 30, [0, -29], 'east platform']],
    blds: [['place', 8, 0, 0, 6, 4, '', { fire: 62 }], ['place', 'c14', -34, -22, 11, 7], ['place', 'c14', 32, -28, 11, 7], ['place', 12, -42, 18, 10, 5, 'store'], ['place', 'c14', 40, 6, 11, 7]],
    posts: { yard: [4, 22], gate: [0, 26], res: null, keep: null, patrol: null }, loot: { store: [-42, 26] }
  };
  if (tier === 'fort') return {
    gate: ['gate', 1, 40, [0, -41]],
    blds: [['keep', 1, 0, -20, 44, 14, 'keep'], ['place', 'c14', -58, 6, 11, 7], ['place', 'c14', 58, 2, 11, 7], ['place', 8, 0, 24, 6, 4, '', { fire: 62 }], ['store', 1, -50, 40, 22, 8, 'store'], ['forge', 1, 52, 40, 24, 8, 'armory']],
    posts: { yard: [0, 38], gate: [0, 26], res: [0, -14], keep: [0, -4], patrol: [[-30, 38], [30, 38], [30, 12], [-30, 12]] }, loot: { keep: [0, -8], store: [-50, 48], armory: [52, 48] }
  };
  if (tier === 'castle') return {
    gate: ['cgate', 2, 64, [0, -48]],
    blds: [['keep', 3, 0, -40, 50, 16, 'keep'], ['barracks', 3, -74, 48, 30, 14, 'barracks'], ['forge', 3, 78, 48, 27, 12, 'armory'], ['store', 1, 86, -52, 22, 8, 'store'], ['well', 1, -86, -54, 8, 5], ['place', 8, -30, 14, 6, 4, '', { fire: 72 }]],
    posts: { yard: [16, 26], gate: [0, 28], res: [-74, 56], keep: [0, -22], patrol: [[-40, 66], [40, 66], [40, -8], [-40, -8]] }, loot: { keep: [0, -28], armory: [78, 56], store: [86, -44] }
  };
  if (tier === 'grand') return {   // a fortress on the grand plan
    gate: ['cgate', 3, 72, [0, -58]], gbow: 2, inner: ['cgate', 0, 52], mid: [-104, 34],
    towers: [['ctower', 3, -76, -80, [0, -31], 'west keep tower'], ['ctower', 3, 76, -80, [0, -31], 'east keep tower']],
    blds: [['keep', 4, 0, -92, 54, 16, 'keep'], ['forge', 3, -142, -52, 27, 12, 'armory'], ['store', 3, 142, -52, 28, 12, 'store'], ['shrine', 3, -140, -118, 28, 8], ['well', 1, 148, -116, 8, 5],
      ['barracks', 4, -132, 78, 30, 14, 'barracks'], ['barracks', 4, 134, 58, 30, 14], ['yard', 1, -128, 114, 26, 6], ['kennel', 2, 134, 114, 30, 8],
      ['place', 'c14', -86, 104, 11, 7], ['place', 'c14', 88, 106, 11, 7], ['well', 1, 54, 20, 8, 5], ['place', 8, -52, 28, 6, 4, '', { fire: 76 }]],
    posts: { yard: [0, 62], gate: [0, 30], res: [-132, 86], keep: [0, -70], patrol: [[-64, 98], [64, 98], [64, 2], [-64, 2]] }, loot: { keep: [0, -80], armory: [-142, -44], store: [142, -44] }
  };
  return {   // the fortress
    gate: ['cgate', 3, 72, [0, -58]], gbow: 2, inner: ['cgate', 0, 52], mid: [-40],
    blds: [['keep', 4, 0, -50, 54, 16, 'keep'], ['forge', 3, -100, -38, 27, 12, 'armory'], ['store', 3, 100, -38, 28, 12, 'store'], ['barracks', 4, -86, 60, 30, 14, 'barracks'], ['yard', 1, 86, 66, 26, 6], ['place', 'c14', 98, 20, 11, 7], ['well', 1, -30, 18, 8, 5], ['place', 8, 34, 26, 6, 4, '', { fire: 72 }]],
    posts: { yard: [0, 44], gate: [0, 30], res: [-86, 68], keep: [0, -30], patrol: [[-44, 78], [44, 78], [44, 8], [-44, 8]] }, loot: { keep: [0, -36], armory: [-100, -30], store: [100, -30] }
  };
}

// ---------------- laid out with the country ----------------
// (10-country.js calls this once the country and its old places are made: each camp and hall gets its stronghold, on
// the nearest dry ground clear of every other place; the wood, rock and marsh under it is made open ground, the trees
// are kept off it, and whatever could be gathered there is put out of reach)
function hCastlesMake() {
  const C = HC; C.castles = {}; const ground = [];
  for (const s of C.sites) {
    const tier = hCastleTier(s); if (!tier) continue;
    let T = HCT[tier], lay = tier === 'fortress' && HC.regs[s.reg].ring >= 3 ? 'grand' : tier, at = hCastleSpot(s, HCT[lay], lay === 'grand' ? 400 : 240), wet = 0;
    if (!at && lay === 'grand') { lay = 'fortress'; at = hCastleSpot(s, T); }   // (no room for the grand plan: a fortress's own)
    if (!at && tier === 'fortress') { lay = 'castle'; at = hCastleSpot(s, HCT.castle); }   // (no room for a fortress: the castle's plan, in the fortress's stone)
    if (!at) { at = [s.x, s.y]; wet = 1; }   // (no dry ground anywhere near: it is built where it is, and the water is its wall where there is water)
    const K = hCastlePlan(s, tier, lay, at[0], at[1], wet); C.castles[s.id] = K; ground.push({ x: K.x, y: round(K.y + (K.yS - K.yN) / 2 + K.yN - K.y), r: round(hypot(K.H, (K.yS - K.yN) / 2) + 26), castle: s.id });
    // (open ground under it, and a little round it)
    const x0 = K.x - K.H - 20, x1 = K.x + K.H + 20, y0 = K.yN - 24, y1 = K.yS + 44;
    for (let j = floor((y0 - C.y0) / 16); j <= floor((y1 - C.y0) / 16); j++) for (let i = floor((x0 - C.x0) / 16); i <= floor((x1 - C.x0) / 16); i++) { if (i < 0 || j < 0 || i >= C.tw || j >= C.th) continue; const o = j * C.tw + i, k = C.k[o]; if (k === HK.wood || k === HK.marsh || k === HK.rock) C.k[o] = HK.grass; }
    for (const n of C.nodes) if (n.x > x0 && n.x < x1 && n.y > y0 && n.y < y1) n.cz = 1;
  }
  C.wildG = (C.wildG || []).concat(ground);
  for (const id in C.castles) hCastleTrack(C.castles[id]);
}
// a track from its gate out to the nearest road in front of it, so that the way you come is the way in (none where water,
// the country's edge or another stronghold is in the way). Drawn into the roads' own map, so trees keep off it, and the
// tiles under it made road; nothing else of the country is touched
function hCastleTrack(K) {
  const C = HC, ax = K.gate.x, ay = K.yS + 4, mx = ax, my = K.yS + 48, s = K.id % 2 ? 1 : -1; let best = null, bd = 600;
  for (const r of C.roads) for (const p of r.pts) { if (p[1] < K.yS + 24) continue; const d = hypot(p[0] - mx, p[1] - my); if (d < bd) { bd = d; best = p; } }
  if (!best || bd < 12) return;
  const d = bd, nx = -(best[1] - my) / d, ny = (best[0] - mx) / d, at = (leg, t) => leg ? [lerp(mx, best[0], t) + nx * sin(t * PI) * 12 * s, lerp(my, best[1], t) + ny * sin(t * PI) * 12 * s] : [ax, lerp(ay, my, t)];
  const legs = [[0, ceil((my - ay) / 3)], [1, ceil(d / 3)]];
  for (const [leg, n] of legs) for (let k = 0; k <= n; k++) {
    const [x, y] = at(leg, k / n); if (!hInCountry(x, y, 8) || hMapAt(C.wt, x - C.x0, y - C.y0) < 160) return;
    for (const id in C.castles) { const Q = C.castles[id]; if (Q !== K && x > Q.x0 - 12 && x < Q.x1 + 12 && y > Q.yN - 12 && y < Q.yS + 12) return; }
  }
  const pts = [], tiles = new Set();
  for (const [leg, n] of legs) for (let k = 0; k <= n; k++) {
    const [x, y] = at(leg, k / n); hStamp(C.rd, x - C.x0, y - C.y0, 4); if (leg && (k % 8 === 0 || k === n)) pts.push([round(x), round(y)]); else if (!leg && !k) pts.push([round(x), round(y)]);
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const ti = floor((x - C.x0) / 16) + i, tj = floor((y - C.y0) / 16) + j; if (ti >= 0 && tj >= 0 && ti < C.tw && tj < C.th) tiles.add(tj * C.tw + ti); }
  }
  C.roads.push({ pts, hw: 4 });
  for (const o of tiles) { if (C.k[o] === HK.water || C.k[o] === HK.bridge) continue; if (hKindPx((o % C.tw) * 16 + 8, ((o / C.tw) | 0) * 16 + 8, C.sites) === HK.road) C.k[o] = HK.road; }
}
// the nearest spot (out to 240, or as far as reach) where its walls, and the ground in front of its gate, are dry and clear of every other place
function hCastleSpot(s, T, reach) {
  const C = HC, others = C.sites.concat(C.wild || []);
  const ok = (cx, cy) => {
    const x0 = cx - T.H - 16, x1 = cx + T.H + 16, y0 = cy + T.N - 16, y1 = cy + T.S + 44; if (!hInCountry(x0, y0, 40) || !hInCountry(x1, y1, 40)) return false;
    for (const q of others) { if (q === s) continue; const nx = clamp(q.x, x0, x1), ny = clamp(q.y, y0, y1); if (hypot(q.x - nx, q.y - ny) < (q.r || 40) + 24) return false; }
    for (const id in C.castles) { const K = C.castles[id]; if (x0 < K.x + K.H + 40 && x1 > K.x - K.H - 40 && y0 < K.yS + 64 && y1 > K.yN - 40) return false; }
    for (let y = y0; y <= y1; y += 8) for (let x = x0; x <= x1; x += 8) { const k = C.k[hTileOf(x, y)]; if (k === HK.water || k === HK.bridge || (C.cv > 3 && hMapAt(C.rd, x - C.x0, y - C.y0) < 150)) return false; }   // (nor over a road or a track, where the roads wander)
    return true;
  };
  for (let d = 0; d <= (reach || 240); d += 8) { const n = max(1, round(d * TAU / 16)); for (let i = 0; i < n; i++) { const a = i / n * TAU, cx = round(s.x + cos(a) * d), cy = round(s.y + sin(a) * d); if (ok(cx, cy)) return [cx, cy]; } }
  return null;
}
// the plan, in the country's own measure: where the walls and the gate are, what stands where, where each of the
// garrison keeps to, and what can be carried off
function hCastlePlan(s, tier, lay, cx, cy, wet) {
  const C = HC, T = HCT[tier], G = HCT[lay], L = hCastleLayout(lay), art = T.wall, at = p => p ? [cx + p[0], cy + p[1]] : null;
  // (the way through the gate is whole squares of the ground, so that the way is found through it as it is walked)
  const gx0 = C.x0 + round((cx - G.pass / 2 - C.x0) / 16) * 16, gx1 = gx0 + G.pass, gx = (gx0 + gx1) / 2;
  const K = { id: s.id, tier, lay, art, wet, x: cx, y: cy, H: G.H, x0: cx - G.H, x1: cx + G.H, yN: cy + G.N, yS: cy + G.S, ghp: tier === lay || lay === 'grand' ? G.ghp : round(T.ghp * .8),
    gate: { x: gx, x0: gx0, x1: gx1, y: cy + G.S, art: L.gate, w: L.gate[2], bows: L.gbow === 2 ? [[gx - 26, cy + G.S - 50], [gx + 26, cy + G.S - 50]] : L.gate[3] ? [[gx + L.gate[3][0], cy + G.S + L.gate[3][1]]] : [] },
    inner: null, towers: [], blds: [], loot: [], posts: {}, seed: s.seed };
  if (G.inner) { const iy = cy + G.inner, ix0 = C.x0 + round((cx - 16 - C.x0) / 16) * 16; K.inner = { x: ix0 + 16, x0: ix0, x1: ix0 + 32, y: iy, art: L.inner, w: L.inner[2] }; }
  // the towers: one at each corner (from the fort up), the fortress's on the long walls, and whatever the layout has
  const top = [0, -23, -31, -26][art] || -26;
  if (lay !== 'stockade') for (const [x, y, nm] of [[K.x0, K.yN, 'north-west'], [K.x1, K.yN, 'north-east'], [K.x0, K.yS, 'south-west'], [K.x1, K.yS, 'south-east']]) K.towers.push({ k: 'ctower', lv: art, x, y: y + 4, top: [0, top], nm: nm + ' tower', corner: 1, bow: 1 });
  for (const my of L.mid || []) for (const [x, nm] of [[K.x0, 'west'], [K.x1, 'east']]) K.towers.push({ k: 'ctower', lv: art, x, y: cy + my + 4, top: [0, top], nm: nm + ' wall tower', bow: 1 });
  for (const t of L.towers || []) K.towers.push({ k: t[0], lv: t[1], x: cx + t[2], y: cy + t[3], top: t[4], nm: t[5], bow: 1 });
  // (a fort's back towers stand empty until it is a big one)
  if (lay === 'fort' && s.lv < 3) for (const t of K.towers) if (t.nm.indexOf('north') === 0) t.bow = 0;
  for (const b of L.blds) K.blds.push({ k: b[0], lv: b[1], x: cx + b[2], y: cy + b[3], b: [b[4], b[5]], role: b[6] || '', o: b[7] || null, seed: (s.seed + K.blds.length * 7) % 97 });
  for (const r in L.loot) K.loot.push({ role: r, x: cx + L.loot[r][0], y: cy + L.loot[r][1], i: K.loot.length });
  const P = L.posts; K.posts = { yard: at(P.yard), gate: [gx, K.yS + P.gate[1]], res: at(P.res), keep: at(P.keep), patrol: P.patrol ? P.patrol.map(at) : null };
  K.yard = [K.x0 + 4, K.yN + 4, K.x1 - 4, K.yS - 2];
  // (built where the water is: whatever would stand in it is left out)
  if (wet) { K.blds = K.blds.filter(b => hCastleDry(b.x - b.b[0], b.y - b.b[1] - 6, b.x + b.b[0], b.y + 2)); K.towers = K.towers.filter(t => hCastleDry(t.x - 6, t.y - 6, t.x + 6, t.y)); K.loot = K.loot.filter(q => hCastleDry(q.x - 4, q.y - 4, q.x + 4, q.y + 4)); }
  // (where its fire is: a hall's is put out there, and a fallen camp's banner goes up beside it)
  const fb = K.blds.find(b => b.o && b.o.fire); K.fire = fb ? [fb.x, fb.y + 10] : [K.posts.yard[0], K.posts.yard[1]];
  return K;
}
function hCastleDry(x0, y0, x1, y1) { for (let y = y0; y <= y1; y += 4) for (let x = x0; x <= x1; x += 4) { const k = HC.k[hTileOf(x, y)]; if (k === HK.water || k === HK.bridge) return false; } return true; }
// the runs of a wall that stand on dry ground (all of it, unless it was built where the water is): [[from, to], ...]
function hCastleRuns(K, a0, a1, at) {
  if (!K.wet) return [[a0, a1]]; const out = []; let st = null;
  for (let a = a0; a <= a1; a += 4) { const [x, y] = at(a), dry = hCastleDry(x - 2, y - 2, x + 2, y + 2); if (dry && st === null) st = a; if (!dry && st !== null) { if (a - 4 > st) out.push([st, a - 4]); st = null; } }
  if (st !== null && a1 > st) out.push([st, a1]); return out;
}
// whether a point is inside a stronghold's walls (m: or that near them)
function hInCastle(x, y, m) { const A = HC.castles; if (!A) return null; m = m || 0; for (const id in A) { const K = A[id]; if (x > K.x0 - m && x < K.x1 + m && y > K.yN - m && y < K.yS + m) return K; } return null; }
// where those who keep a place come out of it (and where a band sent from it sets off): in front of its gate
function hSiteDoor(s) { const K = hCastleOf(s); return K ? [K.gate.x, K.yS + 34] : [s.x, s.y + s.r + 14]; }

// ---------------- what cannot be walked through (17-sites.js asks, with the rest of each place) ----------------
const hCastleG = (K, inner) => 3 + K.id * 2 + (inner ? 1 : 0);
function hCastleBlocks(s, K) {
  const team = hCastleTeam(s), thin = { thin: 1, wall: 1, cz: K.id };
  const hrun = (y, a0, a1) => { for (const [a, b] of hCastleRuns(K, a0, a1, v => [v, y])) hBlock(a, y - 2, b, y + 2, thin); };
  const vrun = (x, a0, a1) => { for (const [a, b] of hCastleRuns(K, a0, a1, v => [x, v])) hBlock(x - 3, a, x + 3, b, thin); };
  hrun(K.yN, K.x0 - 3, K.x1 + 3); hrun(K.yS, K.x0 - 3, K.gate.x0 - .5); hrun(K.yS, K.gate.x1 + .5, K.x1 + 3); vrun(K.x0, K.yN - 2, K.yS + 2); vrun(K.x1, K.yN - 2, K.yS + 2);
  K.gb = hBlock(K.gate.x0, K.yS - 2, K.gate.x1 - .5, K.yS + 2, { g: hCastleG(K), own: team, open: false, hurt: hCastleGateHurt, cz: K.id, side: 0 });
  // (the gatehouse's own feet either side of the way through, and each tower's)
  const gw = (K.gate.w >> 1) - 2; if (gw > 18) { hBlock(K.gate.x - gw, K.yS - 9, K.gate.x0 - .5, K.yS + 2, { cz: K.id }); hBlock(K.gate.x1 + .5, K.yS - 9, K.gate.x + gw, K.yS + 2, { cz: K.id }); }
  for (const t of K.towers) if (t.corner || t.k === 'ctower') hBlock(t.x - 7, t.y - 12, t.x + 7, t.y - 1, { cz: K.id }); else hBlock(t.x - 9, t.y - 6, t.x + 9, t.y, { cz: K.id });
  if (K.inner) { const I = K.inner; hrun(I.y, K.x0 - 3, I.x0 - .5); hrun(I.y, I.x1 + .5, K.x1 + 3); K.ib = hBlock(I.x0, I.y - 2, I.x1 - .5, I.y + 2, { g: hCastleG(K, 1), own: team, open: false, hurt: hCastleGateHurt, cz: K.id, inner: 1 }); }
  for (const b of K.blds) if (b.b[0]) hBlock(b.x - b.b[0], b.y - b.b[1], b.x + b.b[0], b.y, { cz: K.id });
  // (its gates made afresh stand as they stood: broken, open, or yours. Not shut to all for the moment until the next look at them)
  if (HS && HS.land) hCastleGates(s, K, HSITE.live[s.id] || { alarm: 0 }, hLandOf(s), s.kind === 'hold' ? hRivalOf(s) : null);
}

// ---------------- how a stronghold looks ----------------
// a picture with the town's red put into somebody else's colours (HRCOL), made once for each set and kept with it. A red
// counts only where it is one of the banners' own, or that red in shadow: a brick or a roof tile is left as it is
const HTINT_RED = [['#4c1712', 0], ['#5c1a10', 0], ['#6b1f1a', 0], ['#8c2f22', 1], ['#a93a2a', 2], ['#b0442c', 2], ['#c9452c', 3], ['#d9534f', 3], ['#d9532f', 3], ['#e8796f', 4]].map(([h, k]) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), k]);
const hRGB = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
function hTintSp(sp, ci) {
  const T = sp.tint || (sp.tint = {}); if (T[ci]) return T[ci];
  const lt = hRGB(HRCOL[ci][0]), dk = hRGB(HRCOL[ci][1]), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), P = [mix(dk, [0, 0, 0], .35), dk, mix(dk, lt, .5), lt, mix(lt, [255, 255, 255], .3)];
  const [cv, g] = mk(sp.w, sp.h, { willReadFrequently: true }); g.drawImage(sp.cv, 0, 0); const d = g.getImageData(0, 0, sp.w, sp.h), a = d.data;
  for (let i = 0; i < a.length; i += 4) {
    if (a[i + 3] < 8) continue; const r = a[i], gg = a[i + 1], b = a[i + 2]; if (r < 60 || r < gg * 1.5) continue;
    for (const m of HTINT_RED) { const k = (r + gg + b) / (m[0] + m[1] + m[2]); if (k < .55 || k > 1.12 || abs(r - m[0] * k) > 7 || abs(gg - m[1] * k) > 7 || abs(b - m[2] * k) > 7) continue; const c = P[m[3]]; a[i] = min(255, round(c[0] * k)); a[i + 1] = min(255, round(c[1] * k)); a[i + 2] = min(255, round(c[2] * k)); break; }
  }
  g.putImageData(d, 0, 0); return (T[ci] = Object.assign({}, sp, { cv, tint: null }));
}
// a banner's colours, for the cloth that flies live: [dark, light, device]
const hCastleFlag = ci => [HRCOL[ci][1], HRCOL[ci][0], ci === 3 ? '#2a2230' : '#e8e3d2'];
// one of its pictures where it stands (x: its middle; y: its foot), with what flies, smokes and burns on it
function hCastleSp(c, sp, x, y, fl, lit) {
  const tx = x - sp.ax, ty = y - sp.h; c.drawImage(sp.cv, tx, ty);
  for (const q of sp.flag) hFlag(c, tx + q[0], ty + q[1], q[2] && fl === null ? q[2] : fl);
  if (lit) { for (const q of sp.smoke) hSmoke(c, tx + q[0], ty + q[1]); for (const q of sp.fire) hFlame(c, tx + q[0], ty + q[1], q[2], .9); }
}
const hCastleLv = (lv, ci) => typeof lv === 'string' ? +lv.slice(1) + 20 * ci : lv;
function hCastlePic(k, lv, seed, ci) { const sp = hearthSprite(k, hCastleLv(lv, ci), k === 'place' ? seed : 0); return k === 'place' ? sp : hTintSp(sp, ci); }
// a man with a bow up on a tower (x, y: where his feet are), turned to whatever he last shot at
function hBowman(c, x, y, ci, dir, hot) {
  const C = HRCOL[ci]; x = round(x); y = round(y); c.fillStyle = INK; c.fillRect(x - 2, y - 7, 5, 7);
  c.fillStyle = C[0]; c.fillRect(x - 1, y - 4, 3, 3); c.fillStyle = C[1]; c.fillRect(x - 1, y - 2, 3, 1);
  c.fillStyle = '#c98a64'; c.fillRect(x - 1, y - 6, 3, 2); c.fillStyle = HPAL.iron[4]; c.fillRect(x - 1, y - 7, 3, 1);
  c.fillStyle = HPAL.wood[4]; const bx = x + (dir < 0 ? -2 : 2); c.fillRect(bx, y - 6, 1, 5); c.fillRect(bx + (dir < 0 ? -1 : 1), y - 7, 1, 1); c.fillRect(bx + (dir < 0 ? -1 : 1), y - 1, 1, 1);
  if (hot) { c.fillStyle = '#fff1a8'; c.fillRect(bx + (dir < 0 ? -1 : 1), y - 4, 1, 1); }
}
// what is kept, where it is kept (x, y: its foot): the stores a crate and a sack, the armoury a chest bound with iron
// under a rack of spears, the strongroom an iron-bound box with a brass lock. Broken open: the lid thrown back and the
// inside dark, a crate stove in, the rack bare
function hCastleChest(c, x, y, role, open) {
  const Wd = HPAL.wood, I = HPAL.iron, Cl = HPAL.cloth; x = round(x); y = round(y);
  c.fillStyle = 'rgba(10,8,14,.3)'; c.fillRect(x - 8, y - 1, 16, 2);
  if (role === 'store') {
    c.fillStyle = INK; c.fillRect(x - 7, y - 9, 10, 9); c.fillStyle = Wd[open ? 2 : 3]; c.fillRect(x - 6, y - 8, 8, 7); c.fillStyle = Wd[1]; c.fillRect(x - 6, y - 5, 8, 1); c.fillRect(x - 3, y - 8, 1, 7); c.fillStyle = Wd[5]; c.fillRect(x - 6, y - 8, 8, 1);
    if (open) { c.fillStyle = INK; c.fillRect(x - 5, y - 8, 4, 4); c.fillStyle = Wd[2]; c.fillRect(x - 9, y - 1, 4, 1); c.fillRect(x + 4, y, 3, 1); }
    else { c.fillStyle = INK; c.fillRect(x + 2, y - 7, 6, 7); c.fillStyle = Cl[3]; c.fillRect(x + 3, y - 6, 4, 5); c.fillStyle = Cl[5]; c.fillRect(x + 3, y - 6, 2, 1); c.fillStyle = Cl[1]; c.fillRect(x + 4, y - 7, 2, 1); }
    return;
  }
  if (role === 'armory') {   // (the rack behind, then the chest)
    c.fillStyle = Wd[1]; c.fillRect(x - 7, y - 16, 14, 1); c.fillRect(x - 7, y - 16, 1, 9); c.fillRect(x + 6, y - 16, 1, 9);
    if (!open) { for (let k = -4; k <= 4; k += 3) { c.fillStyle = Wd[4]; c.fillRect(x + k, y - 17, 1, 10); c.fillStyle = I[5]; c.fillRect(x + k, y - 19, 1, 2); } }
  }
  const gold = role === 'keep';
  c.fillStyle = INK; c.fillRect(x - 6, y - 8, 12, 8); c.fillStyle = gold ? I[2] : Wd[2]; c.fillRect(x - 5, y - 7, 10, 6); c.fillStyle = gold ? I[3] : Wd[3]; c.fillRect(x - 5, y - 7, 10, 2);
  c.fillStyle = gold ? I[4] : I[3]; c.fillRect(x - 4, y - 7, 1, 6); c.fillRect(x + 3, y - 7, 1, 6);
  if (open) { c.fillStyle = INK; c.fillRect(x - 6, y - 12, 12, 4); c.fillStyle = gold ? I[3] : Wd[3]; c.fillRect(x - 5, y - 11, 10, 2); c.fillStyle = '#120d0b'; c.fillRect(x - 5, y - 7, 10, 2); }
  else { c.fillStyle = gold ? '#e0b44a' : I[4]; c.fillRect(x - 1, y - 6, 2, 2); if (gold) { c.fillStyle = '#fff1a8'; c.fillRect(x - 1, y - 6, 1, 1); } }
}
// the yard inside the walls: the trodden earth of the bailey, a cobbled way from the gate up to the keep, a step of
// cobbles before each door that matters, and (in a fortress) the inner ward paved from wall to wall. Grass comes up along
// the foot of the walls. A camp's yard is only the ground worn bare round its fire, ragged at its edges
function hCastleYard(K) {
  if (K.yardCv) return K.yardCv;
  const X0 = K.x0 + 3, Y0 = K.yN + 2, w = K.x1 - K.x0 - 6, h = K.yS - K.yN - 4, [cv, g] = mk(w, h), img = g.createImageData(w, h), a = img.data, sd = K.id * 13 + 5;
  const mix = (p, q, k) => p.map((v, i) => round(v + (q[i] - v) * k)), D = HPAL.dirt.map(hRGB), S = HPAL.stone.map(hRGB), Lf = HPAL.leaf.map(hRGB), St = hRGB(HPAL.thatch[3]);
  const J = mix(D[2], S[1], .35), SS = [mix(S[1], S[2], .5), S[2], mix(S[2], D[4], .4), mix(S[2], S[3], .5), mix(S[3], D[5], .3), S[3]];
  const ER = [mix(D[2], D[3], .4), D[3], mix(D[3], D[4], .4), mix(D[3], D[4], .7)];
  const put = (i, q) => { a[i] = q[0]; a[i + 1] = q[1]; a[i + 2] = q[2]; a[i + 3] = 255; };
  // (setts in courses, each course set off from the last, earth in the joints; wear: how many are gone)
  const sett = (x, y, cw, ch, wear) => {
    const r = floor(y / ch), off = (r & 1) * (cw >> 1) + ((r * 5) % 3), gx = (x + off) % cw, gy = y % ch, cell = hh(floor((x + off) / cw), r, sd);
    if (wear > 0 && hh(floor((x + off) / cw), r, sd + 50) < wear) return null;
    if (gx === 0 || gy === 0) return cell < .1 ? D[3] : J;
    const t = cell > .88 ? 4 : cell > .66 ? 3 : cell > .42 ? 2 : cell > .14 ? 1 : 0; return gy === 1 && gx < cw - 1 ? SS[t + 1] : SS[t];
  };
  const keep = K.blds.find(b => b.role === 'keep'), gx = K.gate.x - X0, kx = keep ? keep.x - X0 : gx, ky = keep ? keep.y - Y0 + 4 : 0, lane = K.art >= 3 ? 13 : 11;
  const aprons = K.blds.filter(b => b.role && b.role !== 'keep').map(b => { const sp = hearthSprite(b.k, hCastleLv(b.lv, 0), 0), dx = b.x - sp.ax + (sp.door || sp.ax) - X0; return [dx, b.y - Y0]; });
  const ward = K.inner ? K.inner.y - Y0 : -1, camp = K.art < 2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, e = min(x, w - 1 - x, y, h - 1 - y), n = hh(x >> 1, y >> 1, sd + 3), n2 = hh(x, y, sd + 4);
    if (camp) {   // (a camp: bare earth, thinning to grass)
      const dx = (x - w / 2) / (w * .46), dy = (y - h * .55) / (h * .52), r = dx * dx + dy * dy + (hh(x >> 2, y >> 2, sd + 6) - .5) * .5;
      if (r > 1 || e < 3) continue; put(i, n2 < .05 ? St : r > .75 && n < .5 ? Lf[2] : ER[(n * 3.2) | 0]); continue;
    }
    // the way from the gate to the keep: straight up the middle, a little wider where it meets each
    const t = clamp((h - y) / max(1, h - ky), 0, 1), cxl = gx + (kx - gx) * t, wv = lane + (t < .12 || t > .9 ? 3 : 0) + (hh(y >> 2, 3, sd) - .5) * 2;
    let q = null;
    if (y >= ky - 6 && abs(x - cxl) < wv) q = sett(x, y, 6, 4, abs(x - cxl) > wv - 2 ? .3 : .03);
    if (!q && ward > 0 && y < ward - 2) q = sett(x, y, 7, 5, e < 4 ? .5 : .02 + max(0, 8 - e) * .03);   // (the inner ward, paved)
    if (!q) for (const [ax, ay] of aprons) { const ex = abs(x - ax), ey = y - ay; if (ey > -2 && ey < 9 && ex < 13 - ey * .4) { q = sett(x, y, 6, 4, ex > 9 ? .35 : .05); break; } }
    if (q) { put(i, q); continue; }
    // the trodden earth, with straw and pebbles in it, and grass at the foot of the walls
    const gr = e < 7 ? (7 - e) / 7 : 0;
    if (hh(x >> 1, y >> 1, sd + 7) < gr * .8) { put(i, n2 < .3 ? Lf[1] : n2 < .8 ? Lf[2] : Lf[3]); continue; }
    put(i, n2 < .025 ? St : n2 > .985 ? S[3] : n2 > .97 ? S[1] : ER[(n * 3.6) | 0]);
  }
  g.putImageData(img, 0, 0); return (K.yardCv = cv);
}
// the wall across the screen, as the town's (40-walls.js), for one of the strongholds' widths
const HCWALL = new Map();
function hCastleWallCv(W, lv) { const key = W + ':' + lv; let v = HCWALL.get(key); if (!v) { v = hWallPaint(W, lv); HCWALL.set(key, v); } return v; }
// a door in the way through, a hand at a time: shut, open, or broken through. r: the way through, from the picture
function hCastleDoor(c, x, y, w, h, lv, st, hit) {
  const Wd = HPAL.wood, I = HPAL.iron;
  if (st === 'open') { if (lv >= 3) { c.fillStyle = I[2]; for (let gx = x + 1; gx < x + w; gx += 3) c.fillRect(gx, y, 1, 3); c.fillStyle = I[4]; c.fillRect(x, y + 3, w, 1); } else { c.fillStyle = INK; c.fillRect(x, y, 3, h); c.fillRect(x + w - 3, y, 3, h); c.fillStyle = Wd[1]; c.fillRect(x + 1, y + 1, 1, h - 1); c.fillRect(x + w - 2, y + 1, 1, h - 1); } return; }
  if (st === 'broken') { c.fillStyle = Wd[1]; c.fillRect(x, y + 4, 2, h - 4); c.fillRect(x + w - 2, y + 7, 2, h - 7); c.fillStyle = Wd[3]; c.fillRect(x + 2, y + h - 2, 5, 2); c.fillRect(x + w - 9, y + h - 1, 6, 1); c.fillRect(x + (w >> 1) - 3, y + h - 1, 4, 1); if (lv >= 3) { c.fillStyle = I[2]; c.fillRect(x, y, w, 1); c.fillRect(x + 3, y + 1, 1, 3); c.fillRect(x + w - 5, y + 1, 1, 5); } return; }
  // shut: planks bound with iron (and in front of them, on a gatehouse, the portcullis)
  c.fillStyle = INK; c.fillRect(x, y, w, h); c.fillStyle = hit ? '#c9a06a' : Wd[2]; c.fillRect(x + 1, y + 1, w - 2, h - 1);
  c.fillStyle = Wd[1]; for (let px = x + 3; px < x + w - 1; px += 3) c.fillRect(px, y + 1, 1, h - 1); c.fillStyle = Wd[4]; c.fillRect(x + 1, y + 1, w - 2, 1);
  c.fillStyle = INK; c.fillRect(x + (w >> 1), y + 1, 1, h - 1); c.fillStyle = I[lv >= 2 ? 3 : 2]; for (const f of [.28, .7]) c.fillRect(x + 1, y + round(h * f), w - 2, 1);
  if (lv >= 2) { c.fillStyle = I[5]; for (let px = x + 3; px < x + w - 2; px += 5) { c.fillRect(px, y + round(h * .28), 1, 1); c.fillRect(px, y + round(h * .7), 1, 1); } }
  if (lv >= 3) { c.fillStyle = hit ? '#8b8fa5' : I[1]; for (let gx = x + 1; gx < x + w; gx += 4) c.fillRect(gx, y, 1, h); for (let gy = y + 3; gy < y + h; gy += 4) c.fillRect(x, gy, w, 1); c.fillStyle = I[4]; for (let gx = x + 1; gx < x + w; gx += 4) c.fillRect(gx, y + h - 1, 1, 1); }
}
// whether its fires are kept: while anyone holds it (its own people, or yours)
function hCastleLit(s) { const L = hLandOf(s); return !!L.own || s.kind === 'hold' || !L.c; }
// what of it is in view (17-sites.js asks, with each place's own things)
function hCastleList(s, K, list, lights, shine, x0, x1, y0, y1) {
  if (K.x1 + 60 < x0 || K.x0 - 60 > x1 || K.yS + 60 < y0 || K.yN - 180 > y1) return;
  const L = hLandOf(s), ci = L.own ? 0 : hCastleCol(s), own = !!L.own, fl = own ? null : hCastleFlag(ci), lit = hCastleLit(s), V = HSITE.live[s.id], art = K.art;
  const pic = (k, lv, seed) => own && k !== 'place' ? hearthSprite(k, lv, 0) : hCastlePic(k, lv, seed, ci);
  // the yard: the bailey's trodden earth and cobbles, or the bare ground of a camp
  list.push([K.yN - 2, 2, () => ctx.drawImage(hCastleYard(K), K.x0 + 3, K.yN + 2)]);
  // (what is marked on the ground, drawn again over the yard, which is laid over the ground: 50-combat.js)
  list.push([K.yN - 1.5, 2, () => hMarksOver(ctx, K.x0 + 3, K.yN + 2, K.x1 - 3, K.yS)]);
  // the walls across the screen: the north, the south either side of the gate, and the inner wall of a fortress
  const [wcv, torch] = hCastleWallCv(K.H * 2 + 8, art), wx = K.x0 - 4, R = K.runs || (K.runs = {
    n: hCastleRuns(K, K.x0 - 4, K.x1 + 4, v => [v, K.yN]), s: hCastleRuns(K, K.x0 - 4, K.gate.x0, v => [v, K.yS]).concat(hCastleRuns(K, K.gate.x1, K.x1 + 4, v => [v, K.yS])),
    i: K.inner ? hCastleRuns(K, K.x0 - 4, K.inner.x0, v => [v, K.inner.y]).concat(hCastleRuns(K, K.inner.x1, K.x1 + 4, v => [v, K.inner.y])) : [],
    w: hCastleRuns(K, K.yN, K.yS, v => [K.x0, v]), e: hCastleRuns(K, K.yN, K.yS, v => [K.x1, v]) });
  const across = (cv, tq, y, runs) => { const top = y + 3 - cv.height; list.push([y + 2, 2, () => { for (const [a, b] of runs) { const sx = max(0, a - wx), sw = min(cv.width, b - wx) - sx; if (sw > 0) ctx.drawImage(cv, sx, 0, sw, cv.height, wx + sx, top, sw, cv.height); } if (lit) for (const q of tq) { const tx = wx + q[0]; if (runs.some(r => tx > r[0] && tx < r[1])) hFlame(ctx, tx, top + q[1], 1.2, .9); } }]);
    if (lit) for (const q of tq) { const tx = wx + q[0]; if (runs.some(r => tx > r[0] && tx < r[1])) lights.push([tx, top + q[1] - 3, 30]); } };
  across(wcv, torch, K.yN, R.n); across(wcv, torch, K.yS, R.s);
  if (K.inner) { const [icv, itq] = hCastleWallCv(K.H * 2 + 8, 2); across(icv, itq, K.inner.y, R.i); }
  // the walls that run up the screen: a slab every four, merlons on every other pair (a gap wherever there is water)
  const hg = art > 2 ? 16 : art > 1 ? 13 : 0;
  for (const [x, runs] of [[K.x0, R.w], [K.x1, R.e]]) for (let y = K.yN + 8; y < K.yS - 4; y += 16) { const ya = y; list.push([min(K.yS - 6, ya + 12), 2, () => { for (let k = 0; k < 4; k++) { const yy = ya + k * 4; if (yy >= K.yS - 4 || !runs.some(r => yy >= r[0] && yy <= r[1])) continue; hWallSlab(ctx, x, yy, art, hg || 11 + ((yy >> 2) & 1), art > 1 && (yy >> 3) & 1); } }]); }
  // the towers, and the bows up them
  for (const t of K.towers) {
    const sp = pic(t.k, t.lv, K.seed), T = V && V.tw ? V.tw[K.towers.indexOf(t)] : null, man = t.bow && (V ? T && !T.down : lit);   // (yours, once it is yours)
    list.push([t.y - 1, 2, () => { hCastleSp(ctx, sp, t.x, t.y, fl, lit); if (man && art < 3) hBowman(ctx, t.x + t.top[0], t.y + t.top[1], ci, T ? T.dir : 1, T && HU.t - T.shotT < 8); else if (man && T && HU.t - T.shotT < 8) { ctx.fillStyle = '#fff1a8'; ctx.fillRect(t.x, t.y + t.top[1] - 2, 1, 2); } }]);
    if (lit) for (const q of sp.fire) lights.push([t.x - sp.ax + q[0], t.y - sp.h + q[1] - 3, 32]);
  }
  // the gate (and a fortress's inner gate): its picture, then its doors as they stand
  for (const G of K.inner ? [K.gate, K.inner] : [K.gate]) {
    const inner = G === K.inner, sp = pic(G.art[0], G.art[1], K.seed), b = inner ? K.ib : K.gb, gy = inner ? G.y : K.yS, gl = G.art[0] === 'place' ? 1 : G.art[1] || 2;
    list.push([gy + 3, 2, () => {
      const tx = G.x - sp.ax, ty = gy + 1 - sp.h; let fade = false;
      if (V) for (const u of V.units) if (hAlive(u) && abs(u.x - G.x) < sp.ax + 4 && u.y < gy && u.y > gy - sp.h + 8) { fade = true; break; }
      if (!fade && HU.cmd && abs(HU.cmd.x - G.x) < sp.ax + 4 && HU.cmd.y < gy && HU.cmd.y > gy - sp.h + 8) fade = true;
      if (fade) ctx.globalAlpha = .6; hCastleSp(ctx, sp, G.x, gy + 1, fl, lit); ctx.globalAlpha = 1;
      const r = sp.gate || [((sp.w - 22) >> 1), sp.h - 22, 22, 21], hp = hCastleGateHp(s, K, inner), st = hp <= 0 ? 'broken' : b && (b.open || b.pass) ? 'open' : 'shut';
      hCastleDoor(ctx, tx + r[0], ty + r[1], r[2], r[3], gl, st, b && b.flash > 0); if (b && b.flash > 0) b.flash--;
      if (!inner) for (const [bx, by] of G.bows) { const T = V && V.gw ? V.gw[G.bows.findIndex(q => q[0] === bx)] : null; if ((V ? T && !T.down : lit) && art < 3) hBowman(ctx, bx, by, ci, T ? T.dir : 1, T && HU.t - T.shotT < 8); }
      if (hp > 0 && hp < 1 && V) { ctx.fillStyle = INK; ctx.fillRect(G.x - 11, ty - 5, 22, 3); ctx.fillStyle = '#ffd35a'; ctx.fillRect(G.x - 10, ty - 4, max(1, round(20 * hp)), 1); }
    }]);
    if (lit) { lights.push([G.x - 14, gy - 18, 30]); lights.push([G.x + 14, gy - 18, 30]); }
  }
  // what stands inside
  for (const B of K.blds) {
    if (B.x + 70 < x0 || B.x - 70 > x1) continue; const sp = pic(B.k, B.lv, B.seed);
    if (B.o && B.o.fire) { list.push([B.y, 2, () => ctx.drawImage(sp.cv, B.x - sp.ax, B.y - sp.h)]); if (lit) { lights.push([B.x, B.y - 8, B.o.fire]); list.push([B.y + .5, 2, () => hFlame(ctx, B.x, B.y - 6, 5, .9)]); } continue; }
    list.push([B.y, 2, () => hCastleSp(ctx, sp, B.x, B.y, fl, lit)]);
    shine.push([sp, B.x - sp.ax, B.y - sp.h, 0, lit ? 1 : 0]); if (lit) { if (sp.win.length) lights.push([B.x - sp.ax + sp.door, B.y - 10, 30]); for (const q of sp.glow) lights.push([B.x - sp.ax + q[0], B.y - sp.h + q[1], q[2] * 1.2]); }
  }
  hSiegeList(s, K, list, lights);   // (its braziers, and its barracks burning: 51-siege.js)
  // what is kept there, whole or broken open
  for (const p of K.loot) list.push([p.y - .5, 2, () => hCastleChest(ctx, p.x, p.y, p.role, hCastleOpened(L, p))]);
  // your own colours over a stronghold you hold
  if (own) list.push([K.yS + 4, 2, () => hBannerDraw(ctx, K.gate.x + (K.gate.w >> 1) + 6, K.yS + 6, 2)]);
}

// ---------------- the gatehouses' pictures ----------------
// an arch over the way through (x, y: the top of it; w its width, h its height down to the ground): the vault under its
// head in shadow, and below the springing the way left open, so that what is behind it shows. Its doors are drawn live
// in that open part (hCastleDoor), which it gives back as [x, y, w, h]
function hArchWay(K, x, y, w, h) {
  const r = w >> 1, cx = x + r - .5, sy = y + r, S = HPAL.stone;
  for (let yy = y - 2; yy < y + h; yy++) for (let xx = x - 2; xx < x + w + 2; xx++) {
    const dx = xx - cx, dy = yy < sy ? sy - yy : 0, d = sqrt(dx * dx + dy * dy);
    if (d < r) { if (yy < sy) K.px(xx, yy, '#120d16'); else K.g.clearRect(xx, yy, 1, 1); }
    else if (d < r + 2 && (yy < sy || abs(dx) < r + 2)) K.px(xx, yy, yy < sy ? S[((atan2(dy, dx) * 2.6) | 0) & 1 ? 4 : 5] : S[dx < 0 ? 5 : 2]);
  }
  return [x, sy, w, h - r];
}
HDRAW.cgate = function (K, lv, o) {
  const { rc } = K, S = HPAL.stone, I = HPAL.iron;
  if (lv === 0) {   // a fortress's inner gate: two piers and an arch in the inner wall
    K.begin(52, 44); const by = 43;
    for (const x of [0, 40]) { K.stone(x, by - 38, 12, 39, S, true); K.lit(x, by - 38, 12, 38); hRingCren(K, x, by - 38, 12); }
    K.stone(12, by - 34, 28, 35, S, true); K.lit(12, by - 34, 28, 34); hHiCren(K, 12, by - 39, 28, S, 6, 4); o.gate = hArchWay(K, 15, by - 26, 22, 26);
    K.lantern(5, by - 20); K.lantern(44, by - 20); o.door = 26; return;
  }
  if (lv <= 2) {   // a castle's gatehouse: two square towers of coursed stone, battlemented, and the wall over the arch between
    K.begin(64, 68); const by = 67, wy = by - 48;
    K.stone(16, by - 40, 32, 41, S, true); K.lit(16, by - 40, 32, 40); hRingCren(K, 16, by - 40, 32); o.gate = hArchWay(K, 20, by - 30, 24, 30);
    rc(20, by - 32, 24, 1, I[2]); for (let x = 22; x < 43; x += 4) rc(x, by - 32, 1, 2, I[3]);   // (the slot the portcullis drops from)
    for (const x of [0, 48]) { K.stone(x, wy, 16, 49, S, true); K.lit(x, wy, 16, 48); hRingCren(K, x, wy, 16); hRingSlit(K, x + 7, wy + 9, 6); hRingSlit(K, x + 7, wy + 25, 5); rc(x - 1, by - 3, 18, 4, S[2]); rc(x - 1, by - 3, 18, 1, S[4]); }
    hHiBanner(K, 5, wy + 3, 11); hHiBanner(K, 54, wy + 3, 11); rc(8, wy - 17, 1, 10, HPAL.wood[4]); o.flag.push([8, wy - 17]);
    K.lantern(14, by - 22); K.lantern(46, by - 22); o.door = 32; return;
  }
  // a fortress's great gatehouse: round towers under slate cones, and between them the gate block, banner hung over the arch
  K.begin(72, 94); const by = 93, wy = by - 54;
  hHiAshlar(K, 20, by - 46, 32, 47, S, 0); K.lit(20, by - 46, 32, 46); hRingCren(K, 20, by - 46, 32); o.gate = hArchWay(K, 23, by - 34, 26, 34);
  rc(23, by - 36, 26, 1, I[2]); for (let x = 25; x < 48; x += 4) rc(x, by - 36, 1, 2, I[3]); hHiBanner(K, 33, by - 44, 7);
  for (const x of [0, 52]) { hRingRound(K, x, wy, 20, 55); hRingCone(K, o, x + 10, wy, 20, 15); hRingSlit(K, x + 9, wy + 10, 6); hRingSlit(K, x + 9, wy + 29, 5); rc(x - 1, by - 3, 22, 4, S[3]); rc(x - 1, by - 3, 22, 1, S[5]); }
  K.lantern(18, by - 26); K.lantern(51, by - 26); o.door = 36;
};

// ---------------- who keeps it ----------------
// The garrison is the camp's or the hall's own (17-sites.js: hSiteComp asks hCastleComp), in this order: its captain, the
// reserve asleep in the barracks, and the rest. Each has a post (hCastleRoles):
//   gate     a few paces out in front of the gate: whoever comes up the road meets them first
//   keep     before the keep's door, with the captain: the last to give ground (a fortress's lord is a hard one)
//   patrol   round the yard, at a walk
//   yard     at the muster in the yard; when the horn goes, behind the gate
//   res      in the barracks until the horn goes: then out, one at a time, to stand behind the gate
// Those inside fight only whoever is inside (or in the gateway, once the gate is open or broken), and the gate's men only
// whoever comes up to it: what stands off and shoots is for the bows on the towers. Which of them are dead is kept with
// the place (L.m: a bit for each, in this order), so that a garrison you have thinned stays thinned
const HCASTLE_RES = { stockade: [], fort: ['spear', 'archer'], castle: ['shield', 'spear', 'archer', 'brute'], fortress: ['shield', 'shield', 'spear', 'archer', 'archer', 'brute'],
  grand: ['shield', 'shield', 'spear', 'spear', 'archer', 'archer', 'brute', 'brute'] };   // (a fortress on the grand plan keeps two barracks)
const hCastleRes = K => HCASTLE_RES[K.lay === 'grand' ? 'grand' : K.tier];
const HCHIEF = ['Osric Blackhand', 'Wulfgar the Lame', 'Red Hild', 'Grimbald Crowfoot', 'Ragna One-Eye', 'Hereward the Wolf', 'Ealdric Scar', 'Mother Ysolde', 'Cuthred Ashbeard', 'Sigrun the Grey'];
function hCastleComp(s, K) {
  const lv = s.lv, out = [], add = (k, n) => { for (let i = 0; i < n; i++) out.push(k); }; let cap = 0;
  if (s.kind === 'camp') { add('shield', 1 + lv); add('brute', 1 + lv); add('archer', lv); add('spear', max(0, lv - 1)); cap = lv >= 2 ? 1 : 0; }
  else { const rv = hRivalOf(s), n = rv ? clamp(round(5 + 2 * lv + rv.str * .6), 6, 15) : 8; for (let i = 0; i < n; i++) out.push(i % 4 === 3 ? 'archer' : i % 4 === 1 ? 'spear' : i % 4 === 2 ? 'brute' : 'shield'); cap = 1; }
  return (cap ? ['captain'] : []).concat(hCastleRes(K), out);
}
function hCastleRoles(K, comp) {
  const P = K.posts, cap = comp[0] === 'captain' ? 1 : 0, nr = hCastleRes(K).length, out = comp.map((k, i) => i < cap ? 'keep' : i < cap + nr ? 'res' : 'yard');
  const pick = (role, n, kinds) => { for (const k of kinds) for (let i = cap + nr; i < comp.length && n > 0; i++) if (out[i] === 'yard' && comp[i] === k) { out[i] = role; n--; } };
  pick('gate', 1, ['shield', 'brute']); pick('gate', 1, ['spear', 'brute', 'shield']); if (K.tier === 'fortress') pick('gate', 1, ['brute', 'shield', 'spear']);   // (no bow at the gate: a bow stands behind the line, and that is in the gateway)
  if (P.keep) pick('keep', K.tier === 'fort' ? 1 : 2, ['shield', 'spear']);
  if (P.patrol) pick('patrol', K.lay === 'grand' ? 4 : K.tier === 'fortress' ? 3 : 2, ['spear', 'brute', 'shield']);
  return out;
}
// which of them are dead (a bit for each): those the place knows by name (L.m), and then, where it knows only how many are
// left (L.n: a place kept before strongholds, or a party from the war table that thinned them), more of them: the reserve
// first, then the yard, the patrol, the gate and the keep, and the captain last
function hCastleDead(L, comp, roles) {
  const n = comp.length, full = n >= 31 ? 0x7fffffff : (1 << n) - 1; let dead = L.m !== undefined ? L.m & full : 0, alive = 0;
  for (let i = 0; i < n; i++) if (!(dead & (1 << i))) alive++; if (!(L.n >= 0) || alive <= L.n) return dead;
  for (const r of ['res', 'yard', 'patrol', 'gate', 'keep']) for (let i = n - 1; i >= 0 && alive > L.n; i--) if (roles[i] === r && comp[i] !== 'captain' && !(dead & (1 << i))) { dead |= 1 << i; alive--; }
  if (alive > L.n && comp[0] === 'captain' && !(dead & 1)) dead |= 1; return dead;
}
const hCastleIn = (K, x, y) => x > K.x0 && x < K.x1 && y > K.yN && y < K.yS;
// whom each post fights
function hCastleField(K, role, o) {
  if (o.onlineRemote) return false; const dx = abs(o.x - K.gate.x), open = !!(K.gb && K.gb.open);
  if (role === 'gate') return dx < 150 && o.y > K.yS - (open ? 50 : 3) && o.y < K.yS + 165;
  if (role === 'keep' && K.inner) return hCastleIn(K, o.x, o.y) && o.y < K.inner.y + (K.ib && K.ib.open ? 40 : 0);
  return hCastleIn(K, o.x, o.y) || open && dx < 40 && o.y > K.yS - 3 && o.y < K.yS + 56;
}
function hCastleMan(s, K, cls, i, x, y, rv, sd) {
  const lord = cls === 'captain' && K.tier === 'fortress';
  const u = hRaider(cls, x, y, sd.team, sd.col, sd.str, sd.tier, { pk: cls, site: s.id, ci: i, onDie: hWildDie, onHurt: hCastleHurt, drop: cls === 'captain' ? ['iron', lord ? 10 : 6, 1] : ['iron', 1, .4], ang: PI / 2,
    name: cls === 'captain' ? (rv ? (lord ? rv.n + ', lord of ' + rv.hold : rv.n) : HCHIEF[s.seed % HCHIEF.length] + ', the outlaw chief') : rv ? rv.n + "'s " + cls : 'an outlaw' });
  if (lord) { u.maxhp = u.hp = round(u.hp * 1.45); u.dm *= 1.15; u.arm = max(u.arm, .2); u.lord = 1; }
  if (cls === 'captain') hCapMake(u, K);   // (a fight in three stages: 51-siege.js)
  return u;
}
// one of theirs struck: a peace is over (a warden's own people), and the horn goes up
function hCastleHurt(v, a) { const s = HC.sites[v.site]; if (!s) return; if (s.kind === 'hold') hHoldHurt(v, a); if (a && a.team === 0 && !a.onlineRemote && !HU.truce[v.team]) hCastleAlarm(s, a); }
function hCastleSquad(s, K, role, rv, sd) {
  const P = K.posts, at = (role === 'gate' ? P.gate : role === 'keep' ? P.keep : role === 'patrol' ? P.patrol && P.patrol[0] : role === 'res' ? [K.gate.x - 12, K.yS - 32] : null) || P.yard, post = [at[0], at[1], PI / 2], a = atan2(s.y - 184, s.x - hMid());
  return hSquad({ team: sd.team, dl: 1 + sd.tier, brain: hCastleBand, ax: post[0], ay: post[1], dir: PI / 2, col: HRCOL[sd.col][0], form: role === 'patrol' ? 'column' : 'line', pace: role === 'patrol' ? .55 : .92,
    home: rv ? [K.x, K.y] : [s.x + cos(a) * 540, s.y + sin(a) * 540], onHome: rv ? null : hScatter, field: o => hCastleField(K, role, o), cz: K.id,
    wb: { trait: rv ? rv.trait : ['bold', 'wary', 'sly', 'wary'][s.seed % 4], st: 'idle', post, leash: role === 'gate' ? 170 : role === 'keep' ? 150 : 320, see: 230, noRun: rv || role === 'keep' ? 1 : 0, split: 1, form: role === 'patrol' ? 'column' : 'line', patrol: role === 'patrol' ? P.patrol : null, role } });
}
// a band at its post: a warband's mind (16-squads.js), and between fights the patrol walks its round
function hCastleBand(q) {
  const W = q.wb; hWarband(q);
  if (W.patrol && W.st === 'guard' && !q.fn && !q.goal) { W.pi = ((W.pi | 0) + 1) % W.patrol.length; const p = W.patrol[W.pi]; hSquadGo(q, p[0], p[1]); }
}
// 17-sites.js asks, when you come near enough for them to be about: everyone at their posts, the reserve abed
function hCastleSpawn(s, K, V, L, rv) {
  const comp = hSiteComp(s), roles = hCastleRoles(K, comp), dead = hCastleDead(L, comp, roles), Q = {};
  const sd = { team: hCastleTeam(s), col: hCastleCol(s), str: rv ? rv.str : 1 + s.lv * 1.3, tier: rv ? hTier(rv) : clamp(s.lv - 1, 0, 2) };
  Object.assign(V, { k: K, comp, Q, res: [], sd, alarm: 0, sg: 0, resT: 0 });
  comp.forEach((cls, i) => {
    if (dead & (1 << i)) return; const r = roles[i]; if (r === 'res') { V.res.push(i); return; }
    const q = Q[r] || (Q[r] = hCastleSquad(s, K, r, rv, sd)), p = q.wb.post, k = q.units.length, u = hCastleMan(s, K, cls, i, p[0] + ((k * 37) % 46) - 23, p[1] + ((k * 53) % 22) - 11, rv, sd);
    if (u.cap) q.cap = u; if (u.capS && L.ch > 0 && L.ch < 1) u.hp = max(1, round(u.maxhp * L.ch)); hJoin(q, u); V.units.push(u);   // (as hurt as he was left, until his gate is whole and the mornings mend him: 3.5)
  });
  for (const r in Q) { Q[r].cx = Q[r].ax; Q[r].cy = Q[r].ay; V.sq.push(Q[r]); }
  V.n0 = max(1, V.units.length + V.res.length);
}
// going out of reach: which of them are still alive (the reserve still abed, too)
function hCastleKeep(V, L) {
  const cap = V.units.find(u => u.capS && hAlive(u)); if (cap && cap.hp < cap.maxhp) L.ch = r2(max(.05, cap.hp / cap.maxhp)); else delete L.ch;   // (his wounds go with him: 3.5)
  const n = V.comp.length; let m = n >= 31 ? 0x7fffffff : (1 << n) - 1;
  for (const u of V.units) if (!u.dead && !u.gone && !u.desert && u.ci !== undefined) m &= ~(1 << u.ci);   // (one who ran from its broken gate is lost to it: 4.7)
  for (const i of V.res) m &= ~(1 << i); L.m = m;
}
// the barracks turn out, one at a time, to the gate
function hCastleTurnOut(s, K, V, rv) {
  const i = V.res.shift(), P = K.posts.res || K.posts.keep || K.posts.yard; V.resT = HU.t + 24;
  let q = V.Q.res; if (!q || q.gone) { q = V.Q.res = hCastleSquad(s, K, 'res', rv, V.sd); V.sq.push(q); }
  const u = hCastleMan(s, K, V.comp[i], i, P[0] + ((i * 29) % 18) - 9, P[1] + 4, rv, V.sd); hJoin(q, u); V.units.push(u);
}
// the horn: somebody of yours is hacking at the gate, is over the wall, or has struck one of theirs. The yard and the
// patrol go to stand behind the gate, and the reserve turns out
// (6.10) sg: the siege itself has begun (its gate struck, a tower taken, its fires or tents or walls set upon), or someone of
// yours is in over its walls: only from then does the plate under the boss bar show (51-siege.js hSiegeNow). A horn at a
// skirmish outside, or at a scout's approach, is not a siege
function hCastleAlarm(s, u, sg) {
  const V = HSITE.live[s.id], K = hCastleOf(s); if (V && K && (u ? u.team === 0 && (sg || hCastleIn(K, u.x, u.y)) : sg)) V.sg = 1;
  if (!V || !K || !V.k || V.alarm || hLandOf(s).own) return; if (u && (u.team !== 0 || u.onlineRemote)) return;
  V.alarm = HU.t; V.resT = HU.t + 30; hConqWatch(s);   // (who of yours was there when the horn went: told afterwards, 53-conquest.js)
  for (const r of ['yard', 'patrol']) { const q = V.Q[r]; if (!q || q.gone) continue; const W = q.wb; W.post = [K.gate.x + (r === 'yard' ? 14 : -20), K.yS - (r === 'yard' ? 28 : 44), PI / 2]; W.patrol = null; W.form = 'line'; q.pace = .92; if (!q.fn && W.st === 'guard') W.st = 'idle'; }
  const c = HU.cmd; if (c && hypot(c.x - K.x, c.y - K.y) < 560) { sfx('horn', 0); hSay('A horn at ' + hSiteName(s) + (V.res.length ? ': its barracks are turning out.' : ': they know you are here.'), '#ff9a8a'); }
}

// ---------------- its gate ----------------
// how much of a gate still stands (1 whole, 0 broken through), kept with the place
function hCastleGateHp(s, K, inner) { const L = hLandOf(s), v = inner ? L.gi : L.g; return v === undefined ? 1 : v; }
// what hacks at a castle's gate, and how much of the blow it feels: axes break one; fire eats timber; a sword does little;
// a ram (4.7: 86-siege-tools.js) all of its blow on logs, most of it on stone
const hGateK = (u, wood) => { const kit = u ? u.kit : 'fist'; return u && u.ram ? (wood ? 1 : BALANCE_CONFIG.siege.ram.stone) : kit === 'axe' || kit === 'maul' ? (wood ? 1 : .7) : kit === 'club' || kit === 'gore' ? (wood ? .7 : .45) : kit === 'torch' ? (wood ? 2 : .15) : wood ? .45 : .2; };
function hCastleGateHurt(b, dmg, u) {
  const s = HC.sites[b.cz], K = s && hCastleOf(s); if (!K) return; const L = hLandOf(s), inner = !!b.inner, wood = HCT[K.tier].timber, k = hGateK(u, wood);
  const full = inner ? HCT_IN : K.ghp * hHamGateK(s), was = hCastleGateHp(s, K, inner); if (was <= 0) return; const now = max(0, was - dmg * k * hTreeRamK(u) / full);   // (siege craft: 46-trees.js)
  if (inner) L.gi = now; else L.g = now; L.gd = hTownDay(); b.flash = 5; b.hitT = HU.t; G.dirty = true; hCastleAlarm(s, u, 1);   // (gd: the day it was last struck. Let be a while after: hCastleMend)
  if (u === HU.cmd && !HS.told.cgate) { HS.told.cgate = 1; hNarrate(wood ? 'A gate of logs: an axe goes through it fastest, and a torch burns it. Your soldiers hack at a shut gate of their own accord.' : 'Stone, and oak bound with iron: a sword hardly marks it. Axes and mauls break a gate; your soldiers hack at it of their own accord, under the bows on its towers.', () => hCastleGateHp(s, K, inner) > 0); }   /* (6.15: only while that gate still stands) */
  if (now <= 0) { b.open = true; sfx('brk', 0); G.shake = max(G.shake, 4); hFx('burst', (b.x0 + b.x1) / 2, b.y0, { life: 22 }); hSay((inner ? 'The inner gate of ' : 'The gate of ') + hSiteName(s) + ' is broken through!', '#ffd35a', { imp: 1 }); hGateFall(s, K, inner); }   // (4.7: their captain shouts, and the yard comes out: 86-siege-tools.js)
}
// how each gate stands: broken; open to all where nobody holds the place any more, or in a peace; shut to all but the
// garrison otherwise (and to all but yours once it is yours). Its doors stand open while one of its own goes through
function hCastleGates(s, K, V, L, rv) {
  const own = !!L.own, peace = !!rv && (rv.truce || rv.out) && !V.alarm, quiet = !!L.c;
  for (const b of [K.gb, K.ib]) {
    if (!b) continue; const broken = hCastleGateHp(s, K, b === K.ib) <= 0;
    b.open = broken || !own && (quiet || peace); b.own = own ? 0 : hCastleTeam(s);
    let pass = false; if (!b.open) hNear((b.x0 + b.x1) / 2, b.y0, 28, o => { if (!pass && hAlive(o) && o.team === b.own && !o.onlineRemote && abs(o.y - b.y0) < 18 && o.x > b.x0 - 8 && o.x < b.x1 + 8) pass = true; }); b.pass = pass;
  }
}
// each morning, wherever somebody holds the place: (4.7) a gate hurt is let be `wait` mornings after it was last struck,
// and not touched at all while you are at it; then each morning mends `part` of it, and the work costs the place men of
// its garrison, while it has men to spare (one of yours is mended for nothing). The captain mends only behind a whole
// gate (3.5), and their braziers are lit again (51-siege.js)
function hCastleMend() {
  const M = BALANCE_CONFIG.siege.mend, day = hTownDay();
  for (const s of HC.sites) {
    const L = HS.land[s.id], K = L && hCastleOf(s); if (!K || (L.c && !L.own)) continue;
    if (L.ch !== undefined && (L.g === undefined || L.g >= 1)) { L.ch = r2(L.ch + BALANCE_CONFIG.siege.captain.mend); if (L.ch >= 1) delete L.ch; }
    if ((L.g < 1 || L.gi < 1) && !HSITE.live[s.id] && (L.own || (day - (L.gd | 0) >= M.wait && hCastleSpend(s, K, L, M.men)))) { if (L.g < 1) L.g = min(1, r2(L.g + M.part)); if (L.gi < 1) L.gi = min(1, r2(L.gi + M.part)); }
    if (!L.c && !L.own) L.bd = L.by = 0;
  }
}
// (4.7) men of a garrison spent on mending its gate, the reserve first, then the yard and the patrol: false (and none
// spent) when it has no more than a handful left, who keep to the walls
function hCastleSpend(s, K, L, n) {
  const comp = hSiteComp(s), roles = hCastleRoles(K, comp); let dead = hCastleDead(L, comp, roles), alive = 0; for (let i = 0; i < comp.length; i++) if (!(dead & (1 << i))) alive++;
  if (alive <= n + 3) return false;
  for (const r of ['res', 'yard', 'patrol']) for (let i = comp.length - 1; i >= 0 && n > 0; i--) if (roles[i] === r && comp[i] !== 'captain' && !(dead & (1 << i))) { dead |= 1 << i; n--; }
  if (n > 0) return false; L.m = dead; G.dirty = true; return true;
}

// ---------------- the bows on its towers ----------------
// A bowman on each tower and over the gate, shooting at whoever is not theirs and comes within reach (and, once the place
// is yours, at your enemies). Not a man you can reach: get inside the walls and stand at the tower's foot with none of
// theirs by, and he is silenced. Arrows shot across a wall from below mostly end in it (hCastleCross); his do not
function hCastleBows(s, K, V, L, rv) {
  const own = !!L.own; if (L.c && !own) return;   // (nobody up there)
  if (!V.tw) { V.tw = K.towers.map(() => ({ down: 0, dir: 1, shotT: -99, cdT: HU.t + 40, storm: 0 })); V.gw = K.gate.bows.map(() => ({ down: 0, dir: 1, shotT: -99, cdT: HU.t + 40, storm: 0 })); }
  const B = HCT[K.tier].bow, team = own ? 0 : hCastleTeam(s), dmg = B.dmg * (own ? 1 + .1 * hForgeLv() : rv ? 1 + .04 * rv.str : 1 + .1 * s.lv), sight = hSiegeSight(K, L);   // (by its braziers: 51-siege.js)
  const one = (T, x, y, fx, fy, nm, k) => {
    if (!T || T.down) return;
    if (!own) {   // (stormed: one of yours at its foot inside the walls, or (4.7) at the foot of a ladder set against it, and none of theirs by: up a ladder, none of theirs right at the tower's foot)
      let foe = 0, mine = 0, close = 0; const ld = T.lad, LR = BALANCE_CONFIG.siege.ladder;
      hNear(fx, fy, 64, o => { if (!hAlive(o) || o.calm || o.onlineRemote || o.ram) return; const d = hypot(o.x - fx, o.y - fy); if (o.team === team) { if (d < 64) mine = 1; if (d < LR.guard) close = 1; } else if (o.team === 0) { if (ld && hypot(o.x - ld[0], o.y - ld[1]) < LR.reach) foe = 2; else if (d < 36 && hCastleIn(K, o.x, o.y)) foe = max(foe, 1); } });
      T.storm = foe && !(foe === 2 ? close : mine) ? T.storm + hTreeStorm() * (foe === 2 ? LR.k : 1) : max(0, T.storm - 3);   // (scaling ladders: 46-trees.js; a ladder of yours on top)
      if (T.storm >= BALANCE_CONFIG.siege.tower.storm) { T.down = 1; hSay('The ' + nm + ' is taken: its bow is silent.', '#ffd35a'); if (abs(fx - TOWN.camX) < 420) sfx('brk', 0); hCastleAlarm(s, null, 1); return; }
    }
    if (T.cdT > HU.t) return;
    // (the bowman shoots as the town's towers do: from where he stands, and he is not one anyone can turn on, so dead to hAlive)
    const W = T.W || (T.W = { id: 9300 + K.id * 16 + k, dm: 1, skill: .7, calm: 0, dead: true, tower: 1, name: 'a bowman on the ' + nm, x, y, px: x, py: y }); W.team = team; W.onScreen = abs(x - TOWN.camX) < 400 && abs(y - TOWN.camY) < 260;
    const tg = hFoeNear(W, B.range * sight, (o, d) => o.onlineRemote ? 1e9 : d + (o.sh > 0 ? 24 : 0)); if (!tg) { T.cdT = HU.t + 20; return; }
    T.cdT = HU.t + round(B.cd * (V.alarm ? BALANCE_CONFIG.siege.tower.alarm : 1)) + ((Math.random() * 24) | 0); T.dir = tg.x < x ? -1 : 1; T.shotT = HU.t; hShoot(W, tg, { shot: 5, dmg: dmg * hRamRoof(tg), snd: 'bolt' });   // (the horn up: they shoot quicker. 51-siege.js. (4.7) Under your ram's roof, less: 86-siege-tools.js)
  };
  K.towers.forEach((t, i) => { if (t.bow) one(V.tw[i], t.x + t.top[0], t.y + t.top[1], t.x, t.y + 2, t.nm, i); });
  K.gate.bows.forEach((g, i) => one(V.gw[i], g[0], g[1], K.gate.x, K.yS - 10, 'gatehouse', 12 + i));
}
// an arrow from one side of a wall to the other (not from up on its towers, and not through its open gate): where it
// meets the wall, or null
function hCastleCross(ax, ay, bx, by) {
  const A = HC.castles; if (!A) return null;
  for (const id in A) {
    const K = A[id]; if (max(ax, bx) < K.x0 - 4 || min(ax, bx) > K.x1 + 4 || max(ay, by) < K.yN - 4 || min(ay, by) > K.yS + 4) continue;
    const a = hCastleIn(K, ax, ay); if (a === hCastleIn(K, bx, by)) continue; const n = ceil(hypot(bx - ax, by - ay) / 4);
    for (let i = 1; i <= n; i++) { const t = i / n, x = ax + (bx - ax) * t, y = ay + (by - ay) * t; if (hCastleIn(K, x, y) !== a) return abs(y - K.yS) < 8 && x > K.gate.x0 && x < K.gate.x1 && K.gb && K.gb.open ? null : [x, y]; }
  }
  return null;
}

// ---------------- what is kept there, and taking it ----------------
// By its kind: the stores (food and timber), the armoury (iron; steel behind stone), and from the fort up the strongroom
// in the keep (ember; relics in a warden's hall). Each can be broken open once none of theirs stands over it, fallen or
// not (it sounds the horn): what will not go on your back waits with the place (L.left) until you come back for it, and
// L.lt keeps which have been broken open. Once the place is lived in again they are full again
const HCLOOT = { store: 'the stores', armory: 'the armoury', keep: 'the strongroom' };
const HCT_RANK = { stockade: 1, fort: 2, castle: 3, fortress: 4 };
function hCastleHoard(s, K, role) {
  const t = HCT_RANK[K.tier], q = hPackBlank();
  if (role === 'store') { q.food = 8 + 6 * t + 2 * s.lv; q.wood = 6 + 4 * t; if (t >= 2) q.planks = 3 * t; if (t >= 3) q.stone = 4 * t; }
  else if (role === 'armory') { q.iron = 4 + 4 * t + s.lv; if (t >= 2) q.ore = 2 * t; if (t >= 3) q.steel = 2 * t - 4; }
  else { q.ember = 1 + 2 * t; q.iron = 2 * t; if (s.kind === 'hold') q.relics = (t >= 4 ? 2 : 1) * (hTech('relicl') ? 2 : 1); if (t >= 4) q.crystal = 1; }
  return q;
}
const hCastleLtAll = K => (1 << K.loot.length) - 1;
const hCastleOpened = (L, p) => ((L.lt | 0) >> p.i & 1) === 1;
// all that is still in it, kept and left (17-sites.js: hSiteLoot: what a party from the war table carries off, the lot)
function hCastleSpoils(s, K) {
  const L = hLandOf(s), q = hPackBlank();
  for (const p of K.loot) if (!hCastleOpened(L, p)) { const h = hCastleHoard(s, K, p.role); for (const r of HRES) q[r] += h[r]; }
  if (L.left) for (const r of HRES) q[r] += L.left[r] | 0;
  return q;
}
// whether one of theirs stands over it
function hCastleWatched(s, p) { const V = HSITE.live[s.id]; if (!V || !V.sd) return false; let w = false; hNear(p.x, p.y, 80, o => { if (!w && hAlive(o) && o.team === V.sd.team && hypot(o.x - p.x, o.y - p.y) < 80) w = true; }); return w; }
// broken open: onto the pile of what is to be carried off, and as much of it as you can carry onto your back
function hCastleBreak(s, K, p) {
  const L = hLandOf(s); if (hCastleOpened(L, p)) return false; const h = hCastleHoard(s, K, p.role); L.lt = (L.lt | 0) | 1 << p.i; L.left = L.left || hPackBlank();
  for (const r of HRES) L.left[r] = (L.left[r] | 0) + h[r];
  sfx('brk', 0); hFx('burst', p.x, p.y - 8, { life: 18 }); hPopAt(p.x, p.y - 24, HCLOOT[p.role].slice(4).toUpperCase() + ' BROKEN OPEN', '#ffd35a'); G.dirty = true;
  if (!L.c) hCastleAlarm(s, HU.cmd); return hSiteTake(s);
}
// what the warden can do here (17-sites.js: hSiteNear asks): break open what is kept, carry off the rest, raise a banner
function hCastleNear(s, K, L, put) {
  const rv = s.kind === 'hold' ? hRivalOf(s) : null; if (rv && rv.truce && !L.c) return;   // (in a peace, what is theirs stays theirs)
  let rest = 0; if (L.left) for (const r of HRES) rest += L.left[r] | 0;
  // (only from inside its walls, not through them; and in a fortress, only from the same side of its inner wall)
  const c = HU.cmd; if (!c || !hCastleIn(K, c.x, c.y)) return; const ward = !!K.inner && c.y < K.inner.y;
  for (const p of K.loot) {
    if (K.inner && (p.y < K.inner.y) !== ward) continue;
    if (!hCastleOpened(L, p)) { if (!hCastleWatched(s, p)) put(p.x, p.y, 24, { label: 'break open ' + HCLOOT[p.role], ref: 'cl' + s.id + ':' + p.i, hold: 70, h: 22, act: () => hCastleBreak(s, K, p) }); }
    else if (rest) { const full = hPackN() >= hPackCap(); put(p.x, p.y, 24, full ? { label: 'the rest of the spoils: your pack is full', why: 1, grey: 1, ref: 'cr' + s.id, h: 22, act: () => sfx('deny') } : { label: 'carry off the rest of the spoils', ref: 'cr' + s.id, hold: 40, h: 22, act: () => hSiteTake(s) }); }   // (6.7: a full pack greys it, and the road home from here shows over it)
  }
  if (s.kind === 'camp' && L.c && !L.own) put(K.fire[0], K.fire[1], 28, { label: 'raise the banner of Hearthhold on its wall', ref: 'cb' + s.id, hold: 90, h: 24, act: () => hCastleRaise(s, K) });
  hSiegeNear(s, K, L, put);   // (its braziers, and its barracks set alight: 51-siege.js)
}
// your banner over a camp that has fallen: it is not lived in again, its gate and its bows are yours, and each morning
// it sends a cart home (hCastleCarts)
function hCastleRaise(s, K) {
  const L = hLandOf(s); if (L.own) return false; L.own = 1; G.dirty = true; sfx('quest', 0); sfx('horn', 0); hFx('ring', K.fire[0], K.fire[1] - 6, { life: 30, r: 34, col: '#ffd35a' });
  G.banner = { keep: 1, text: 'THE ' + K.tier.toUpperCase() + ' IS YOURS', sub: 'your banner is on its wall and your bows are on its towers. a cart will come home from it each morning', t: 0 };
  hChron('Your banner goes up over the ' + K.tier + '. It is Hearthhold\'s now.', '#ffd35a'); hNews("An outlaws' " + K.tier + ' in ' + HC.regs[s.reg].name + ' flies the banner of Hearthhold now.', '#ffd35a');
  hConquer(s, K, K.fire[0] + 14, K.fire[1] + 4);   // (the land about it, its road, what it opens, and the banner climbing: 53-conquest.js)
  return false;
}
// each morning, from every camp that flies your banner (17-sites.js: hLandDay). Returns how many sent one
function hCastleCarts() { const q = hCartSum(); for (const r in q) if (q[r]) hAdd(r, q[r]); return hCartRanks().length; }
// the ranks of the camps that fly your banner, the richest first (but: one not to count)
function hCartRanks(but) { const R = []; for (const s of HC.sites) { if (s.id === but) continue; const L = HS.land[s.id], K = s.kind === 'camp' && L && L.own ? hCastleOf(s) : null; if (K) R.push(HCT_RANK[K.tier]); } return R.sort((a, b) => b - a); }
// what their carts bring in a morning: each beyond the first sends less than the one before it (BALANCE_CONFIG.econ.fall)
// (4.8: the card of what a stronghold opened says what one more brings, from this)
function hCartSum(but) {
  const E = BALANCE_CONFIG.econ, q = { wood: 0, food: 0, iron: 0 };
  hCartRanks(but).forEach((t, n) => { const f = Math.pow(E.fall, n), w = round((E.cart.base + E.cart.per * t) * f); q.wood += w; q.food += w; if (t >= E.cart.iron) q.iron += max(1, round(t * E.cart.ik * f)); });
  return q;
}

// ---------------- a tick of each stronghold with its people about ----------------
function hCastlesTick() {
  hRamTick();   // (your ram, wherever it is: 86-siege-tools.js)
  if (!HC.castles) return; const t = HU.t, c = HU.cmd;
  for (const id in HSITE.live) {
    const V = HSITE.live[id], s = HC.sites[id], K = hCastleOf(s); if (!K) continue; const L = hLandOf(s), rv = s.kind === 'hold' ? hRivalOf(s) : null;
    if (t % 10 === 0) hCastleGates(s, K, V, L, rv);
    if (t % 6 === 3) hCastleBows(s, K, V, L, rv);
    if (!V.k || L.own || L.c) continue;
    // somebody of yours over the wall, or in at the gate: the horn
    if (!V.alarm && t % 10 === 5 && !HU.truce[V.sd.team]) hNear(K.x, (K.yN + K.yS) / 2, K.H + 100, o => { if (!V.alarm && o.team === 0 && hAlive(o) && !o.onlineRemote && hCastleIn(K, o.x, o.y)) hCastleAlarm(s, o); });
    if (V.res.length) { if (V.alarm) { if (t >= V.resT) hCastleTurnOut(s, K, V, rv); } else if (t % 30 === 0 && !V.units.some(hAlive)) hCastleAlarm(s, null); }
    hSiegeTick(s, K, V, L, rv);   // (waves out of the barracks, and the braziers: 51-siege.js)
  }
  // the warden at a shut gate that is not theirs: what they swing at is the gate
  if (c && t % 5 === 0) { let b = null; if (hAlive(c)) for (const id in HC.castles) { const K = HC.castles[id]; for (const g of [K.gb, K.ib]) if (g && !g.open && (g.own | 0) !== 0 && hBlockNear(c, g, 22)) b = g; } if (b) c.hack = b; else if (c.hack && c.hack.cz !== undefined) c.hack = null; }
}
