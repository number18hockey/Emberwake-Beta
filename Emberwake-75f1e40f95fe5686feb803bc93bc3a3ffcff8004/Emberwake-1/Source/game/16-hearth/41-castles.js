// ============================================================
//  THE HEARTH: strongholds. Every outlaws' camp and every other warden's hall stands behind a wall of its own, laid out
//  when the country is made (hCastlesMake) and the same for as long as that country lasts:
//    stockade   stakes all round, two watch platforms, a timber way in; tents round a fire          an outlaws' camp
//    fort       stakes, a watch post of logs at each corner, a gate of logs; the chief's longhouse   a camp of II and up
//    castle     coursed stone, a square tower at each corner, a gatehouse; a stone keep             the near warden's hall
//    fortress   dressed stone, round towers under slate, a great gatehouse; an inner wall, and       the far wardens' halls
//               behind it the keep, the armoury and the storehouse
//  A stronghold stands on the nearest dry ground to where its place was put, and the wood is cut back from it; nothing
//  else in the country moves for it. Its wall is a line nobody walks through but at the gate, and the gate is shut to
//  anyone not of the garrison until it is broken (axes do it; swords hardly), the place falls, or there is peace.
//  Who keeps it (17-sites.js asks hCastleRoles): a guard on the gate, men in the yard, a patrol going round inside, a
//  reserve asleep in the barracks that turns out when the horn goes, and in front of the keep its captain: the warden
//  of the hall themself, or the outlaws' chief. Up on the towers are bows (not men you can reach: storm the tower's
//  foot, inside the wall, and its bow is silenced). What is kept there (the armoury, the stores, the strongroom) can be
//  broken open and carried off once nobody stands over it. A camp whose stakes you hold can fly your banner, and sends
//  a cart home each morning; a warden's hall is taken as it always was, by its fire (7-raids.js: hHoldTake).
//  Kept with the town, in HS.land[id] (17-sites.js): g, how much of the gate still stands (1 whole, 0 broken); m, which
//  of the garrison are dead (a bit for each, in hSiteComp's order); lt, which stores have been broken open.
// ============================================================

// ---------------- the four kinds ----------------
// H, N, S: the walls' lines (half the width; the north and the south, from the middle). wall: the wall's level, as the
// town's (40-walls.js). pass: how wide the way through the gate is (whole squares of the ground). ghp: what the gate
// takes to break. bow: the bows on its towers. men: how many more than 17-sites.js's camp or hall it keeps
const HCT = {
  stockade: { n: 'stockade', H: 72, N: -56, S: 50, wall: 1, pass: 16, ghp: 320, timber: 1, bow: { dmg: 6, range: 150, cd: 100 } },
  fort: { n: 'fort', H: 80, N: -62, S: 56, wall: 1, pass: 16, ghp: 640, timber: 1, bow: { dmg: 7, range: 160, cd: 94 } },
  castle: { n: 'castle', H: 116, N: -92, S: 86, wall: 2, pass: 32, ghp: 1800, bow: { dmg: 8, range: 175, cd: 88 } },
  fortress: { n: 'fortress', H: 136, N: -104, S: 96, wall: 3, pass: 32, ghp: 3600, bow: { dmg: 9, range: 185, cd: 84 }, inner: -16 }
};
const HCT_IN = 900;   // what the inner gate of a fortress takes to break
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
    let T = HCT[tier], lay = tier, at = hCastleSpot(s, T), wet = 0;
    if (!at && tier === 'fortress') { lay = 'castle'; at = hCastleSpot(s, HCT.castle); }   // (no room for a fortress: the castle's plan, in the fortress's stone)
    if (!at) { at = [s.x, s.y]; wet = 1; }   // (no dry ground anywhere near: it is built where it is, and the water is its wall where there is water)
    const K = hCastlePlan(s, tier, lay, at[0], at[1], wet); C.castles[s.id] = K; ground.push({ x: K.x, y: round(K.y + (K.yS - K.yN) / 2 + K.yN - K.y), r: round(hypot(K.H, (K.yS - K.yN) / 2) + 26), castle: s.id });
    // (open ground under it, and a little round it)
    const x0 = K.x - K.H - 20, x1 = K.x + K.H + 20, y0 = K.yN - 24, y1 = K.yS + 44;
    for (let j = floor((y0 - C.y0) / 16); j <= floor((y1 - C.y0) / 16); j++) for (let i = floor((x0 - C.x0) / 16); i <= floor((x1 - C.x0) / 16); i++) { if (i < 0 || j < 0 || i >= C.tw || j >= C.th) continue; const o = j * C.tw + i, k = C.k[o]; if (k === HK.wood || k === HK.marsh || k === HK.rock) C.k[o] = HK.grass; }
    for (const n of C.nodes) if (n.x > x0 && n.x < x1 && n.y > y0 && n.y < y1) n.cz = 1;
  }
  C.wildG = (C.wildG || []).concat(ground);
}
// the nearest spot (out to 240) where its walls, and the ground in front of its gate, are dry and clear of every other place
function hCastleSpot(s, T) {
  const C = HC, others = C.sites.concat(C.wild || []);
  const ok = (cx, cy) => {
    const x0 = cx - T.H - 16, x1 = cx + T.H + 16, y0 = cy + T.N - 16, y1 = cy + T.S + 44; if (!hInCountry(x0, y0, 40) || !hInCountry(x1, y1, 40)) return false;
    for (const q of others) { if (q === s) continue; const nx = clamp(q.x, x0, x1), ny = clamp(q.y, y0, y1); if (hypot(q.x - nx, q.y - ny) < (q.r || 40) + 24) return false; }
    for (const id in C.castles) { const K = C.castles[id]; if (x0 < K.x + K.H + 40 && x1 > K.x - K.H - 40 && y0 < K.yS + 64 && y1 > K.yN - 40) return false; }
    for (let y = y0; y <= y1; y += 8) for (let x = x0; x <= x1; x += 8) { const k = C.k[hTileOf(x, y)]; if (k === HK.water || k === HK.bridge) return false; }
    return true;
  };
  for (let d = 0; d <= 240; d += 8) { const n = max(1, round(d * TAU / 16)); for (let i = 0; i < n; i++) { const a = i / n * TAU, cx = round(s.x + cos(a) * d), cy = round(s.y + sin(a) * d); if (ok(cx, cy)) return [cx, cy]; } }
  return null;
}
// the plan, in the country's own measure: where the walls and the gate are, what stands where, where each of the
// garrison keeps to, and what can be carried off
function hCastlePlan(s, tier, lay, cx, cy, wet) {
  const C = HC, T = HCT[tier], G = HCT[lay], L = hCastleLayout(lay), art = T.wall, at = p => p ? [cx + p[0], cy + p[1]] : null;
  // (the way through the gate is whole squares of the ground, so that the way is found through it as it is walked)
  const gx0 = C.x0 + round((cx - G.pass / 2 - C.x0) / 16) * 16, gx1 = gx0 + G.pass, gx = (gx0 + gx1) / 2;
  const K = { id: s.id, tier, lay, art, wet, x: cx, y: cy, H: G.H, x0: cx - G.H, x1: cx + G.H, yN: cy + G.N, yS: cy + G.S, ghp: tier === lay ? T.ghp : round(T.ghp * .8),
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
    const sp = pic(t.k, t.lv, K.seed), T = V && V.tw ? V.tw[K.towers.indexOf(t)] : null, man = !own && t.bow && (V ? T && !T.down : lit);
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
      const r = sp.gate || [((sp.w - 22) >> 1), sp.h - 22, 22, 21], hp = hCastleGateHp(s, K, inner), st = hp <= 0 ? 'broken' : b && b.open ? 'open' : 'shut';
      hCastleDoor(ctx, tx + r[0], ty + r[1], r[2], r[3], gl, st, b && b.flash > 0); if (b && b.flash > 0) b.flash--;
      if (!inner) for (const [bx, by] of G.bows) { const T = V && V.gw ? V.gw[G.bows.findIndex(q => q[0] === bx)] : null; if (!own && (V ? T && !T.down : lit) && art < 3) hBowman(ctx, bx, by, ci, T ? T.dir : 1, T && HU.t - T.shotT < 8); }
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

// ---------------- its gate ----------------
// the horn: somebody is hacking at the gate, is over the wall, or has struck one of theirs (when it went up is kept with
// the garrison while it is there)
function hCastleAlarm(s, u) { const V = HSITE.live[s.id]; if (V && !V.alarm) V.alarm = HU.t; }
// how much of a gate still stands (1 whole, 0 broken through), kept with the place
function hCastleGateHp(s, K, inner) { const L = hLandOf(s), v = inner ? L.gi : L.g; return v === undefined ? 1 : v; }
// what hacks at a castle's gate, and how much of the blow it feels: axes break one; fire eats timber; a sword does little
function hCastleGateHurt(b, dmg, u) {
  const s = HC.sites[b.cz], K = s && hCastleOf(s); if (!K) return; const L = hLandOf(s), inner = !!b.inner, kit = u ? u.kit : 'fist', wood = HCT[K.tier].timber;
  const k = kit === 'axe' || kit === 'maul' ? (wood ? 1 : .7) : kit === 'club' || kit === 'gore' ? (wood ? .7 : .45) : kit === 'torch' ? (wood ? 2 : .15) : wood ? .45 : .2;
  const full = inner ? HCT_IN : K.ghp, was = hCastleGateHp(s, K, inner); if (was <= 0) return; const now = max(0, was - dmg * k / full);
  if (inner) L.gi = now; else L.g = now; b.flash = 5; b.hitT = HU.t; G.dirty = true; hCastleAlarm(s, u);
  if (now <= 0) { b.open = true; sfx('brk', 0); G.shake = max(G.shake, 4); hFx('burst', (b.x0 + b.x1) / 2, b.y0, { life: 22 }); hSay((inner ? 'The inner gate of ' : 'The gate of ') + hSiteName(s) + ' is broken through!', '#ffd35a'); }
}
