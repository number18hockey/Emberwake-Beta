// ============================================================
//  THE FAR WORLDS (v3, the other worlds): their generation, sky, drones, hazards, strays and the lights on the horizon.
//  You never read where a world is; you see it. A light on the horizon at night where a gate waits, a compass that
//  trembles near one, a creature from the wrong side. Inside, each world is quiet and lit by the rift and dark and heavy
//  far out: the guardian at one end, something strange at the other.
//  Tiles made here only in a world of version 1 (DV1(): WORLD.dimv, one digit per world); a world someone has already
//  walked keeps every tile it had. Light, sky, sound, spawns and hazards change in every version.
//  Dice: salts 8300-8399.
// ============================================================
const PALEROOT = 220, FALLENGLASS = 221, ROOTDOOR = 222, PRISMDOOR = 223, FROZENSUN = 224;
defT(PALEROOT, { name: 'Pale Root', climb: 1, hard: 4, light: [.18, .2, .16], dust: '#d8e8d0' });
defT(FALLENGLASS, { name: 'Fallen Glass', solid: true, full: true, hard: 40, hi: '#e0c8ff', dust: '#a58ae0', light: [.2, .16, .3] });
defT(ROOTDOOR, { name: 'Root Door', dyn: true, hard: Infinity, light: [.1, .4, .3], dust: '#6ff0c0' });
defT(PRISMDOOR, { name: 'Prism Door', dyn: true, hard: Infinity, light: [.4, .3, .6], dust: '#e0c8ff' });
defT(FROZENSUN, { name: 'Frozen Sun', solid: true, full: true, hard: 60, hi: '#fff1a8', dust: '#ffd35a', light: [.5, .45, .25] });
defM(PALEROOT, { hp: 2, k: 'wood', y: [['pale_root', 1]] }); defM(FALLENGLASS, { hp: 6, tier: 3, k: 'glass', y: [['fallen_glass', 1]] });
defM(FROZENSUN, { hp: 14, tier: 4, k: 'ore', y: [['sunstone', 1]] });
// a new world is made with every other world at version 1; an old save gets version 1 only for the worlds it never entered
function dimvOf(data) {
  if (!data) return '01111111';
  if (typeof data.dimv === 'string' && /^[01]{8}$/.test(data.dimv)) return data.dimv;
  const f = data.flags && typeof data.flags === 'object' ? data.flags : {}, dims = data.dims && typeof data.dims === 'object' ? data.dims : {}; let s = '0';
  for (let d = 1; d < 8; d++) s += !f['seen' + d] && !dims[d] && (data.dim | 0) !== d ? '1' : '0';
  return s;
}
// ---------------- each world's numbers ----------------
// the guardian's arena, further out (version 1); the light by the rift; the tints underground; the drone
const DIM_FAR = [0, 1500, 1700, 1600, 1800, 1900, 2000, 2400];
const DIM_DN = [0, .42, .30, .5, .45, .55, .36, .16];
DIMP[1].under = [[44, 18, 16], [26, 10, 10]]; DIMP[2].under = [[16, 30, 30], [8, 18, 20]]; DIMP[3].under = [[30, 22, 50], [16, 12, 30]];
for (let d = 1; d < DIMP.length; d++) DIMP[d].arenaFar = DIM_FAR[d];
// what walks where: tier 0 near the rift, 1 in the middle, 2 far out (a kind not listed is tier 1)
const DTIER = {
  1: [['slagling', 'cinderimp', 'cinderling', 'bat'], ['ashwraith', 'hollow', 'cindereel'], ['basaltbrute']],
  2: [['sporeling', 'lanternmoth', 'crawler'], ['gloamhound', 'rootlasher', 'lurker'], ['mirestalker']],
  3: [['shardling'], ['mirrorwisp', 'voidray'], ['glasssentinel']],
  4: [['rimewisp'], ['frostwolf', 'snowstalker'], ['icegolem']],
  5: [['clockmite'], ['brasssentry', 'rewinder'], ['pendulumknight']],
  6: [['sparkling', 'stormkite'], ['galeharpy'], ['voltgolem']],
  7: [['emberwraith'], ['hollowhound', 'shade'], ['ashcolossus']]
};
const DTIER_M = {}, DTIER0 = {};
for (const d in DTIER) { const m = DTIER_M[d] = {}; DTIER[d].forEach((L, t) => { for (const k of L) m[k] = t; }); DTIER0[d] = DTIER[d][0].map(k => [k, 1]); }
const dimTier = type => { const m = DTIER_M[DIM]; return m && m[type] !== undefined ? m[type] : 1; };
// the bands of distance from the rift: Near, Mid, Far, Deep
const dimBand = k => k < .12 ? 0 : k < .5 ? 1 : k < .85 ? 2 : 3;

// ---------------- where things are in a world of version 1 ----------------
// two of its own places, the way on (Cinderdeep and the Rootdark), and a far landmark at the end away from the guardian
const DANCH = { a: -1e5, b: -1e5, way: -1e5, far: -1e5 };
let ROOTFALL_X = -1e5, SKYHOLE_X = -1e5;
const FAR_W = [0, 20, 18, 0, 18, 22, 16, 22];
function dimAnchors() {
  const d = DIM, R = n => hh(d, 8300 + n, SEED), S = DSIDE;
  // (an anchor is never looked for in the quiet land by the rift, dimK under .15: a place's guard would stand where nothing else does)
  const pick = (x0, w) => {
    x0 = round(x0); if (d === 3) return x0; let best = x0, bs = 1e9;
    for (let j = 0; j <= 12; j++) for (const s of j ? [1, -1] : [1]) {
      const x = x0 + s * 37 * j; if (dimK(x) < .15) continue; let lo = 1e9, hi = -1e9; for (let q = x - w; q <= x + w; q += 2) { const h = dimFlat(q); if (h < lo) lo = h; if (h > hi) hi = h; }
      if (hi - lo <= 2) return x; if (hi - lo < bs) { bs = hi - lo; best = x; }
    }
    return best;
  };
  const put = (x, w) => {
    if (d !== 3) { let s = 0, n = 0; for (let q = x - w; q <= x + w; q += 2) { s += dimFlat(q); n++; } FLATS.push({ x, r: w, k: 8, h: round(s / n) }); }
    WINDOWS.push([x - w - 6, x + w + 6, 14]); return x;
  };
  // (in the Glass Expanse an own place stands on the middle of a wide island near its mark: a narrow one would be all tower)
  const isle = x => { x = round(x); if (d !== 3) return x; for (const o of [0, 1, -1, 2, -2, 3, -3, 4, -4]) { const J = gIsleC(floor(x / GCELL) + o); if (J && !J.flat && J.a >= 11 && dimK(J.cx) >= .15) return J.cx; } return x; };
  DANCH.a = put(isle(pick(X0 - S * (330 + 120 * R(1)), 13)), 13);
  DANCH.b = put(isle(pick(X0 + S * (900 + 200 * R(2)), 13)), 13);
  DANCH.way = d <= 2 ? put(pick(X0 - S * (1250 + 250 * R(3)), 10), 10) : -1e5;
  DANCH.far = put(pick(X0 - S * (2200 + 600 * R(4)), FAR_W[d] || 20), FAR_W[d] || 20);
  ROOTFALL_X = d === 1 ? DANCH.way : -1e5; SKYHOLE_X = d === 2 ? DANCH.way : -1e5;
}
function dimAnchorsOff() { DANCH.a = DANCH.b = DANCH.way = DANCH.far = -1e5; ROOTFALL_X = SKYHOLE_X = -1e5; }

// ---------------- building them (step two of a chunk, version 1) ----------------
function farFinish(x0, x1, here) {
  for (const k of ['a', 'b']) { const x = DANCH[k]; if (here(x)) withRng(hh(x, 8330, SEED) * 4294967296, () => ownPlaceAt(x)); }
  if (here(DANCH.way)) withRng(hh(DANCH.way, 8331, SEED) * 4294967296, () => (DIM === 1 ? buildRootfall : buildSkyhole)(DANCH.way));
  if (here(DANCH.far) && FAR_B[DIM]) withRng(hh(DANCH.far, 8332, SEED) * 4294967296, () => FAR_B[DIM](DANCH.far));
  // things of the next world, far out: pale roots in Cinderdeep's caves (see dimFinish), sky glass in the Rootdark's canopy
  if (DIM === 2) for (let k = floor(x0 / 40); k <= floor(x1 / 40); k++) {
    if (hh(k, 8320, SEED) >= .25) continue; const x = k * 40 + floor(hh(k, 8321, SEED) * 40); if (!here(x) || dimK(x) <= .5 || inWindow(x, 4)) continue;
    const gy = heights[x], t = tileAt(x, gy); if (t === ROOTWOOD || t === MYCEL || t === GLOAM) tiles[gy * WW + x] = FALLENGLASS;
  }
}
function ownPlaceAt(x) {
  const k = DIMP[DIM].dplace; if (!k || !DPLACE[k]) return;
  if (DIM === 3) { const I = gIsleC(floor(x / GCELL)); if (!I || I.cx !== x) return; }
  const gy = DIM === 3 ? glassTop(x) : heights[x]; if (gy < 20 || gy > WH - 20) return; DPLACE[k](x, gy);
}
// a dangling root, n long, wherever there is air
function paleStrand(x, y, n) { for (let j = 0; j < n; j++) { if (tileAt(x, y + j) !== AIR) return; tiles[(y + j) * WW + x] = PALEROOT; } }
// THE ROOTFALL: a shaft with a chain down one wall into a root cave; a door of roots on its floor
function buildRootfall(x) {
  const gy = heights[x];
  for (let y = gy - 4; y < gy + 26; y++) for (let dx = -4; dx <= 4; dx++) setT(x + dx, y, AIR, y >= gy + 1 ? W_SLAG : 0);
  oval(x, gy + 31, 22, 8, W_ROOT);
  for (let y = gy; y < gy + 26; y++) setT(x - 4, y, RUSTCHAIN, W_SLAG);
  for (let k = 0; k < 14; k++) { const tx = x - 20 + floor(hh(k, 8333, SEED + x) * 40), n = 2 + floor(hh(k, 8334, SEED + x) * 5); let y = gy + 23; while (y < gy + 40 && tileAt(tx, y) !== AIR) y++; if (TP[tileAt(tx, y - 1)].solid) paleStrand(tx, y, n); }
  // (its floor is made whole, whatever cave lies under it)
  const fy = gy + 40; for (let dx = -12; dx <= 12; dx++) for (let y = fy; y < fy + 3; y++) if (!solidAt(x + dx, y)) setT(x + dx, y, y === fy ? ROOTWOOD : SHADESTONE);
  // (and the chain goes on down through the cave until it lies on that floor, so the way down is a way back up)
  for (let y = gy; y < fy; y++) if (!solidAt(x - 4, y)) setT(x - 4, y, RUSTCHAIN);
  bp(x - 2, fy - 3, ['.RRR.', 'R...R', 'R.D.R', 'RRRRR'], { R: [ROOTWOOD, W_ROOT], '.': [AIR, W_ROOT], D: [ROOTDOOR, W_ROOT] });
  reserve(x - 6, x + 6, 2); mark('rootfall', 'THE ROOTFALL', 'roots, down here', x, gy + 26, 14);
}
// THE SKYHOLE: a break in the canopy, a pale light falling through it, glass from the sky in a ring round a door
function buildSkyhole(x) {
  const gy = heights[x];
  for (let dx = -8; dx <= 8; dx++) { for (let y = gy - 16; y < gy; y++) setT(x + dx, y, AIR, 0); setT(x + dx, gy, SHADESTONE); }
  bp(x - 2, gy - 3, ['.SSS.', 'S...S', 'S.D.S'], { S: SHARDGLASS, '.': AIR, D: PRISMDOOR });
  for (let k = 0; k < 9; k++) { const a = PI * (k / 8), tx = x + round(cos(a) * 8), ty = gy - round(sin(a) * 6) - 1; if (k === 4) continue; setT(tx, ty, FALLENGLASS); }
  setT(x - 7, gy, FALLENGLASS); setT(x + 7, gy, FALLENGLASS);
  reserve(x - 9, x + 9, 2); mark('skyhole', 'THE SKYHOLE', 'light from below', x, gy - 8, 14);
}
// ---------------- the far landmarks ----------------
const FAR_B = {
  // THE BELLOWS: two hollow brick lungs joined by a pipe that dives into the ground
  1(x) {
    const gy = heights[x], B = CINDERBRICK;
    for (let dx = -20; dx <= 20; dx++) for (let y = gy - 22; y < gy; y++) setT(x + dx, y, AIR, 0);
    for (const s of [-1, 1]) { const cx = x + s * 13, cy = gy - 4; for (let dy = -4; dy <= 4; dy++) for (let dx = -5; dx <= 5; dx++) { const q = (dx / 5) ** 2 + (dy / 4) ** 2; if (q <= 1 && cy + dy < gy) setT(cx + dx, cy + dy, q > .5 ? B : AIR, W_DBRICK); } }
    for (let u = 0; u <= 18; u++) { const tx = x - 9 + u, ty = gy - 9 - round(sin(u / 18 * PI) * 6); for (let h = 0; h < 2; h++) setT(tx, ty + h, B, W_DBRICK); }
    for (let y = gy - 14; y < gy + 10; y++) { setT(x, y, B, W_DBRICK); setT(x + 1, y, B, W_DBRICK); }
    for (const s of [-1, 1]) { chestAt(x + s * 13, gy - 1, s < 0 ? (LOOT_T.relic_bellows_hook ? 'relic_bellows_hook' : 'kilnruin_far') : 'kilnruin_far'); }
    lair('bellows', x, gy, [['basaltbrute', x - 7, gy], ['basaltbrute', x + 7, gy], ['cinderimp', x - 17, gy], ['cinderimp', x + 17, gy], ['cinderimp', x + 3, gy - 18]], { done: 'THE BELLOWS', sub: 'still' });
    reserve(x - 21, x + 21, 2); mark('far1', 'THE BELLOWS', 'still breathing', x, gy - 14, 20);
  },
  // THE DRINKING ROOT: one root from the top of the world down into black water
  2(x) {
    const gy = heights[x];
    for (let dx = -15; dx <= 15; dx++) { for (let y = gy - 30; y < gy; y++) setT(x + dx, y, AIR, 0); const d = 5 - round(abs(dx) / 15 * 2); for (let y = gy; y < gy + d; y++) setT(x + dx, y, abs(dx) === 15 || y === gy + d - 1 ? SHADESTONE : WATER); setT(x + dx, gy + d, SHADESTONE); }
    for (let y = 8; y < gy + 4; y++) for (let dx = -2; dx <= 2; dx++) if (!(y > gy - 2 && abs(dx) === 2 && hh(y, dx, 8335) < .5)) setT(x + dx, y, ROOTWOOD);
    for (let k = 0; k < 8; k++) { const tx = x + (k < 4 ? -3 - k : k - 1), y0 = 20 + floor(hh(k, 8336, SEED) * (gy - 40)); paleStrand(tx, y0, 3 + (k & 3)); }
    chestAt(x + 13, gy - 1, 'rootruin_far'); setT(x + 13, gy, SHADESTONE); setT(x + 12, gy, SHADESTONE); setT(x + 14, gy, SHADESTONE);
    drinkingCradle(x - 9, gy);
    lair('drinking', x, gy, [['mirestalker', x - 12, gy], ['mirestalker', x + 12, gy]], { done: 'THE DRINKING ROOT', sub: 'it drinks' });
    reserve(x - 16, x + 16, 2); mark('far2', 'THE DRINKING ROOT', 'it drinks', x, gy - 12, 18);
  },
  // THE LENS: eight little isles on a circle round one, and on that one a disc of glass
  3(x) {
    const D = DIMP[3], top = glassTop(x), cy = top < WH - 8 ? top : D.base, isle = (cx, ty) => { for (let dx = -3; dx <= 3; dx++) for (let dy = 0; dy < 3 - (abs(dx) === 3 ? 1 : 0); dy++) if (tileAt(cx + dx, ty + dy) === AIR) setT(cx + dx, ty + dy, dy === 0 ? STARMOSS : PALESTONE); };
    const L = []; for (let j = 0; j < 8; j++) { const a = j / 8 * TAU, ix = x + round(cos(a) * 34), iy = cy + round(sin(a) * 34); if (iy > 20 && iy < WH - 40) { isle(ix, iy); L.push([ix, iy]); } }
    isle(x, cy); for (let dy = -5; dy <= -1; dy++) for (let dx = -2; dx <= 2; dx++) if (dx * dx + (dy + 3) * (dy + 3) <= 5 && tileAt(x + dx, cy + dy) === AIR) setT(x + dx, cy + dy, SHARDGLASS);
    for (let dx = -3; dx <= 3; dx += 6) if (tileAt(x + dx, cy - 1) === AIR) setT(x + dx, cy - 1, CRYSTAL);
    chestAt(x + 2, cy - 1, LOOT_T.relic_lensfang ? 'relic_lensfang' : 'glassruin_far'); chestAt(x - 2, cy - 1, 'glassruin_far');
    GISLE.set('L', L); reserve(x - 38, x + 38, 1); mark('far3', 'THE LENS', 'hold still', x, cy - 7, 40);
  },
  // THE FROZEN MORNING: a dome of glacier ice, a sun inside it that never rose
  4(x) {
    const gy = heights[x];
    for (let dx = -18; dx <= 18; dx++) for (let y = gy - 18; y < gy; y++) setT(x + dx, y, AIR, 0);
    for (let dy = -16; dy <= 0; dy++) for (let dx = -16; dx <= 16; dx++) { if (dx * dx + dy * dy > 256) continue; const core = dx * dx + (dy + 4) * (dy + 4) <= 4; setT(x + dx, gy + dy - 1 + 1, core ? FROZENSUN : GLACIER); }
    setT(x, gy - 1, FROZENSUN); chestAt(x + 18, gy - 1, 'winterruin_far');
    lair('frozenmorning', x, gy, [['icegolem', x - 20, gy], ['frostwolf', x + 21, gy], ['frostwolf', x - 22, gy]], { done: 'THE FROZEN MORNING', sub: 'it never rose' });
    reserve(x - 19, x + 19, 2); mark('far4', 'THE FROZEN MORNING', 'it never rose', x, gy - 18, 20);
  },
  // THE UNWOUND SPRING: a brass spiral standing on flat ground; near it the great chime is silent
  5(x) {
    const gy = heights[x];
    for (let dx = -20; dx <= 20; dx++) { for (let y = gy - 24; y < gy; y++) setT(x + dx, y, AIR, 0); setT(x + dx, gy, BRASSPLATE); }
    // (it stands three rows off the ground, so you walk under it; its coils are broken through below the heart, and the
    // world's own chain hangs in the break, so the heart is climbed to, not dug to)
    const cy = gy - 13; for (let u = 0; u < 3 * TAU; u += .03) { const r = 1.5 + u / (3 * TAU) * 9.5, tx = x + round(cos(u) * r * 1.6), ty = cy + round(sin(u) * r); if (ty > cy && abs(tx - x) <= 1) continue; setT(tx, ty, BRASSPLATE, W_BRASS); }
    setT(x, cy, AIR, W_BRASS); setT(x + 1, cy, AIR, W_BRASS); chestAt(x, cy, 'hourruin_far'); if (!solidAt(x, cy + 1)) setT(x, cy + 1, BRASSPLATE, W_BRASS);
    for (let y = cy; y < gy; y++) setT(x + 1, y, RUSTCHAIN, y > cy + 11 ? 0 : W_BRASS);
    lair('unwound', x, gy, [['pendulumknight', x - 18, gy], ['pendulumknight', x + 18, gy]], { done: 'THE UNWOUND SPRING', sub: 'no ticking' });
    reserve(x - 21, x + 21, 2); mark('far5', 'THE UNWOUND SPRING', 'no ticking', x, gy - 24, 22);
  },
  // THE ANVIL CLOUD: an anvil of stormstone high over the bank, struck again and again
  6(x) {
    const gy = heights[x], y0 = gy - 40;
    const half = r => r < 4 ? 15 : r < 8 ? round(15 - (r - 3) * 2.5) : r < 12 ? 5 : r < 15 ? 5 + (r - 11) * 2 : 0;
    for (let r = 0; r < 15; r++) { const w = half(r); for (let dx = -w; dx <= w; dx++) if (tileAt(x + dx, y0 + r) === AIR) setT(x + dx, y0 + r, r === 0 ? CLOUD : STORMCLOUD); }
    for (let k = 1; k <= 8; k++) { const ly = gy - k * 5, lx = x + (k % 2 ? 17 : 24); for (let q = 0; q < 6; q++) if (tileAt(lx + q, ly) === AIR) setT(lx + q, ly, CLOUDPLAT); }
    dyn(x - 6, y0 - 1, LROD); chestAt(x + 4, y0 - 1, 'stormruin_far');
    reserve(x - 16, x + 30, 1); mark('far6', 'THE ANVIL CLOUD', 'struck forever', x, y0 - 3, 20);
  },
  // THE OTHER RING (the Outside): the ring of the old places' ringstone, upside down and sunk
  7(x) { otherRingAt(x, heights[x]); }
};
// THE OTHER RING: an upside-down half ring of RINGSTONE (the old places' tile), radius 18, sunk as an open bowl; its horns
// stand two rows over the land. At its bottom the ringbreaker and a far chest; an ash colossus and two shades keep it; one
// climbers' chain (the Outside's own aid) hangs down its west wall, the way out.
function otherRingAt(x, gy) {
  const cy = gy - 2, R = 18;
  for (let dx = -R - 2; dx <= R + 2; dx++) for (let y = cy; y <= cy + R + 2; y++) {
    const r = hypot(dx, y - cy);
    if (r < R - .5) { if (y >= gy - 6) setT(x + dx, y, AIR, y > gy ? W_VOID : 0); }
    else if (r <= R + 1.5) setT(x + dx, y, RINGSTONE, y > gy ? W_VOID : 0);
  }
  for (let dx = -R; dx <= R; dx++) for (let y = gy - 8; y < cy; y++) if (tileAt(x + dx, y) !== AIR) setT(x + dx, y, AIR, 0);
  // rivets along the inside of the bowl, as on the fallen arc at home
  for (const a of [20, 45, 70, 110, 135, 160]) { const an = a * PI / 180, tx = x + round((R - .2) * cos(an)), ty = cy + round((R - .2) * sin(an)); if (tileAt(tx, ty) === RINGSTONE) setT(tx, ty, RIVETSTONE); }
  // the east horn broke away: its top is gone, two pieces lie beside it
  for (let y = cy - 2; y <= cy + 2; y++) for (let dx = R - 1; dx <= R + 2; dx++) if (tileAt(x + dx, y) === RINGSTONE) setT(x + dx, y, AIR, 0);
  for (const dx of [R + 4, R + 6]) { const g = groundAt(x + dx); if (tileAt(x + dx, g - 1) === AIR) setT(x + dx, g - 1, RINGSTONE); }
  const fy = floorAt(x, cy + R - 4, cy + R + 3), by = fy > 0 ? fy - 1 : cy + R - 1;
  // the way out: a chain down the west wall from the lip to where the bowl flattens
  { const cx = x - 13; for (let y = gy - 2; y < cy + R; y++) { if (solidAt(cx, y + 1) && y > cy + 4) { if (tileAt(cx, y) === AIR) setT(cx, y, RUSTCHAIN, W_VOID); break; } if (tileAt(cx, y) === AIR) setT(cx, y, RUSTCHAIN, y > gy ? W_VOID : 0); } }
  chestAt(x + 2, floorAt(x + 2, cy + R - 4, cy + R + 3) - 1, LOOT_T.relic_ringbreaker ? 'relic_ringbreaker' : 'outsideruin_far');
  chestAt(x - 3, floorAt(x - 3, cy + R - 4, cy + R + 3) - 1, 'outsideruin_far');
  lair('otherring', x, by, [['ashcolossus', x + 7, floorAt(x + 7, cy + 8, cy + R + 3) - 1], ['shade', x - 8, by - 6], ['shade', x + 9, by - 8]], { done: 'THE OTHER RING', sub: 'under everything' });
  reserve(x - R - 3, x + R + 7, 2); mark('far7', 'THE OTHER RING', 'under everything', x, gy - 6, 22);
}
// THE DRINKING ROOT's cradle: a Waker's Cradle of the old places (part B's curio) in state 'below', on a cut-stone shelf in
// the black water at the root's foot, split, with the water showing through: something rose here, and went down.
function drinkingCradle(x, gy) {
  for (let dx = -4; dx <= 4; dx++) setT(x + dx, gy, CUTSTONE);
  setT(x, gy, WATER); curioPut(x, gy - 1, 'cradle', { st: 'below' });
  for (const dx of [-3, 3]) if (tileAt(x + dx, gy - 1) === AIR) setT(x + dx, gy - 1, BONES);
}

// ---------------- ruins of three shapes (version 1) ----------------
function ruinV1(k, x, gy, mat, wall, key) {
  if (gy < 14 || gy > WH - 14) return;
  // (no updraft rises through a ruin: one under a roof or a tower carries you up into it and holds you there)
  reserve(x - 8, x + 8, 2); const s = hh(k, 8310, SEED), kk = dimK(x), lit = kk < .5, chest = kk > .6 ? key + '_far' : key;
  if (s < .4) { ruinAt(x, gy, mat, wall, chest); if (!lit) { const i = (gy - 6) * WW + x - 1; if (tiles[i] === TORCH) { tileObjs.delete(i); tiles[i] = AIR; } } return; }
  if (s < .7) {
    // a fallen tower: 5 wide, 13 tall, its top broken
    for (let dx = -2; dx <= 2; dx++) { for (let y = gy - 13; y < gy; y++) { const top = y < gy - 9, edge = abs(dx) === 2 || y === gy - 13; setT(x + dx, y, edge && !(top && rand() < .5) && !(abs(dx) === 2 && y >= gy - 3) ? mat : AIR, wall); } setT(x + dx, gy, mat); }
    // (the ladder starts overhead: walking through, you pass under it)
    for (let y = gy - 12; y < gy - 4; y++) setT(x, y, LADDER, wall); chestAt(x + 1, gy - 1, chest); if (lit) dyn(x - 1, gy - 7, TORCH); reserve(x - 3, x + 3, 1); return;
  }
  // a sunk hall: 13 wide, 6 tall, all of it in the ground, its roof flush with the land, a trapdoor of boards in it
  const fl = gy + 6;
  for (let dx = -6; dx <= 6; dx++) { for (let y = fl - 6; y < fl; y++) { const edge = abs(dx) === 6 || y === fl - 6, hole = y === fl - 6 && abs(dx) < 2; setT(x + dx, y, hole ? PLATFORM : edge ? mat : AIR, wall); } setT(x + dx, fl, mat); }
  for (let y = fl - 5; y < fl; y++) setT(x, y, LADDER, wall); chestAt(x + 4, fl - 1, chest); if (lit) dyn(x - 4, fl - 4, TORCH); reserve(x - 7, x + 7, 1);
}
// ---------------- grid places (version 1): closer, more of them, blessings only near the rift ----------------
function dplaceOf1(k) {
  return pmemo('q' + DIM + ':' + k, () => {
    if (!DIM || hh(k, 1500 + DIM, SEED) > .75) return null;
    const W = 520, x = k * W + 90 + floor(hh(k, 1501 + DIM, SEED) * (W - 180)), dd = abs(x - SPAWN_X), bl = dd < 600 ? .3 : dd < 1500 ? .12 : 0;
    const kind = hh(k, 1502 + DIM, SEED) < bl ? 'dshrine' : DIMP[DIM].dplace || 'spire';
    if (dd < 90 || abs(x - DARENA_X) < DIMP[DIM].arenaR + 60 || nearEcho(x, 30) || inWindow(x, 24)) return null;
    if (DIM !== 3 && [x - 18, x, x + 18].some(q => dimLakeAt(q))) return null;
    for (let q = floor(x / 210) - 1; q <= floor(x / 210) + 1; q++) { const rx = q * 210 + 30 + floor(hh(q, 1401 + DIM, SEED) * 150); if (hh(q, 1402 + DIM, SEED) <= .55 - .25 * dimK(rx) && abs(rx - x) < 40) return null; }
    return { x, kind };
  });
}
function dimPlaces1(x0, x1, here) {
  for (let k = floor(x0 / 520) - 1; k <= floor(x1 / 520) + 1; k++) {
    const s = dplaceOf1(k); if (!s || !here(s.x)) continue; let x = s.x;
    if (DIM === 3) { const I = gIsleC(floor(x / GCELL)) || gIsleC(floor(x / GCELL) + 1); if (!I || I.a < 11 || !here(I.cx)) continue; x = I.cx; }
    else {
      let ok = false;
      for (const o of [0, 40, -40, 80, -80]) {
        const X = s.x + o; if (!here(X) || inWindow(X, 70)) continue; let lo = 1e9, hi = -1e9; for (let q = X - 10; q <= X + 10; q++) { lo = min(lo, heights[q]); hi = max(hi, heights[q]); }
        if (hi - lo <= 2) { x = X; ok = true; break; }
        if (hi - lo <= 6) { levelAt(X, 10); x = X; ok = true; break; }
      }
      if (!ok) continue;
    }
    const gy = DIM === 3 ? glassTop(x) : heights[x]; if (gy < 20 || gy > WH - 20) continue;
    withRng(hh(x, 1550 + DIM, SEED) * 4294967296, () => DPLACE[s.kind](x, gy));
  }
}
// level a stretch to the height of its middle: cut the high ground away, fill the low
function levelAt(x, r) {
  const gy = heights[x], fill = tileAt(x, gy) || DIMP[DIM].floor;
  for (let q = x - r; q <= x + r; q++) { const h = heights[q]; if (h < gy) for (let y = h; y < gy; y++) setT(q, y, AIR); else for (let y = gy; y < h; y++) setT(q, y, fill); heights[q] = gy; }
}
// ---------------- the arena and the arrival (version 1) ----------------
// pillars of the floor stone with a torch on top (and a rod where the guardian brings weather), a wall behind the middle
function arenaV1() {
  const D = DIMP[DIM], x = DARENA_X, R = D.arenaR, gy = DARENA_Y;
  for (let dx = -R; dx <= R; dx++) if (abs(dx) <= .6 * R) for (let y = gy - 12; y < gy; y++) walls[y * WW + x + dx] = D.wall;
  for (const s of [-1, 1]) {
    const c = x + s * (R - 2); for (let y = gy - 12; y < gy; y++) for (let dx = -1; dx <= 1; dx++) { const i = y * WW + c + dx; if (TP[tiles[i]].dyn) tileObjs.delete(i); tiles[i] = D.floor; }
    dyn(c, gy - 13, TORCH); if (DIM === 4 || DIM === 6) dyn(c + s, gy - 13, LROD);
  }
}
const arenaPillar = s => ({ x: DARENA_X + s * (DIMP[DIM].arenaR - 2), y: DARENA_Y - 13 });
// Cinderdeep's arrival: the Kiln Heart, a basalt arch over the rift with lava glowing either side
function riftFrameV1() {
  const x = SPAWN_X, gy = VIL_Y;
  if (DIM === 1) {
    bp(x - 4, gy - 8, ['..BBBBB..', '.BB...BB.', 'B.......B', 'B.......B', 'B.......B', 'w.......w', 'w.......w', 'w.......w'], { B: [BASALT, W_SLAG], '.': [null, W_SLAG], w: [null, W_SLAG] });
    for (const s of [-7, 7]) tiles[gy * WW + x + s] = MAGMAROCK;
  }
}

// ---------------- light ----------------
// the world's light dims away from the rift: the near land is lit and quiet, the far land dark
function farSun() {
  const p = G.p, k = p ? dimK(floor((p.x + 3) / T)) : 0, f = 1.08 - .5 * k;
  G.dn = DIM_DN[DIM] * (1 - .45 * k); G.sun[0] = min(1, G.sun[0] * f); G.sun[1] = min(1, G.sun[1] * f); G.sun[2] = min(1, G.sun[2] * f);
}
// a guardian's hazard takes some of your glow (the Hollow, a third at a time)
function hazLightK() {
  if (V3OFF() || DIM !== 7) return 1; const b = G.boss; if (!b || b.dead || b.type !== 'hollowking') return 1;
  const n = b.hazOut | 0; return n >= 2 ? .65 : n === 1 ? .8 : 1;
}
// lights of the far worlds: the Kiln Heart's lava, the Skyhole's shaft, the Outside's drifting pieces
const DRIFT_TINT = [[.14, .05, .03], [.06, .12, .06], [.08, .07, .12], [.06, .1, .12], [.1, .09, .04], [.06, .07, .13], [.08, .06, .12]];
function farLights(cx, cy) {
  const x0 = floor(cx / T) - 10, x1 = floor((cx + VS.vw) / T) + 10;
  if (DIM === 1 && DV1() && SPAWN_X > x0 - 10 && SPAWN_X < x1 + 10) for (const s of [-7, 7]) addLight((SPAWN_X + s) * T + 4, (VIL_Y - 1) * T, .6, .25, .1);
  if (DIM === 2 && SKYHOLE_X > x0 && SKYHOLE_X < x1) { const gy = heights[SKYHOLE_X]; for (let k = 0; k < 6; k++) addLight(SKYHOLE_X * T + 4, (gy - 4 - k * 6) * T, .3, .25, .45); }
  if (DIM === 7) for (let k = floor(x0 / 60); k <= floor(x1 / 60); k++) {
    const sx = k * 60 + 10 + floor(hh(k, 2201, SEED) * 40); if (hh(k, 2202, SEED) > .45 || inWindow(sx, 30) || sx < x0 || sx > x1) continue;
    const sy = heights[sx] - 18 - floor(hh(k, 2203, SEED) * 22), L = DRIFT_TINT[floor(hh(k, 2205, SEED) * 7)];
    addLight(sx * T + 4, sy * T + 4, .12 + L[0], .1 + L[1], .08 + L[2]);
  }
}

// ---------------- the sky of each world (every version; drawn, never built) ----------------
const FSKY = {};
function skyCache(key, W, H, fn) { let c = FSKY[key]; if (!c || c.w !== W || c.h !== H) { const [cv, x] = mk(W, H); fn(x, W, H); c = FSKY[key] = { cv, w: W, h: H }; } return c.cv; }
function farSky(c, cx) {
  const W = VS.W, H = VS.H, S = VS.s, t = G.time, rel = cx - SPAWN_X * T;   // (parallax from the rift, not from the world's edge)
  if (DIM === 1) {
    // a ceiling of rock over the top of the sky, cracked with fire, and one round hole: a red disc in it (your sky, from below)
    const sh = ((rel * .004 * S) % W + W) % W, hx = W * .3 - sh, hy = H * .07, hr = H * .055, dusk = G.clock > .52 && G.clock < .68 ? 1 : 0;
    for (const X of [hx, hx + W]) { c.globalAlpha = .75 + .25 * dusk; c.fillStyle = dusk ? '#ff4a2a' : '#c0301e'; c.beginPath(); c.arc(X, hy, hr * .85, 0, TAU); c.fill(); } c.globalAlpha = 1;
    const cv = skyCache('ceil', W, H, (x, w, h) => {
      const R = mulberry32(8340); x.fillStyle = '#2a1012'; x.beginPath(); x.moveTo(0, 0); x.lineTo(w, 0);
      for (let X = w; X >= 0; X -= w / 40) x.lineTo(X, h * (.1 + R() * .08)); x.closePath(); x.fill();
      x.strokeStyle = '#ff5a1a'; x.lineWidth = max(1, h / 360); x.globalAlpha = .5; for (let k = 0; k < 9; k++) { let X = R() * w, Y = 0; x.beginPath(); x.moveTo(X, Y); for (let j = 0; j < 6; j++) { X += (R() - .5) * w * .03; Y += h * .02; x.lineTo(X, Y); } x.stroke(); }
      x.globalAlpha = 1; x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(w * .3, h * .07, h * .055, 0, TAU); x.fill(); x.globalCompositeOperation = 'source-over';
    });
    c.drawImage(cv, round(-sh), 0); c.drawImage(cv, round(W - sh), 0);
  } else if (DIM === 2) {
    // great roots hang from the top of the sky, their tips alight
    const R = mulberry32(8341); c.fillStyle = '#06100f';
    for (let k = 0; k < 7; k++) {
      const bx = (((R() * 1.2 - .1) * W - rel * .03 * S) % (W * 1.2) + W * 2.4) % (W * 1.2) - W * .1, len = H * (.3 + R() * .3), w0 = W * (.025 + R() * .02), sw = sin(t * .004 + k) * W * .012;
      c.beginPath(); c.moveTo(bx - w0, 0); c.lineTo(bx + w0, 0); c.lineTo(bx + w0 * .3 + sw, len * .7); c.lineTo(bx + sw * 1.4, len); c.lineTo(bx - w0 * .3 + sw, len * .7); c.closePath(); c.fill();
      c.globalAlpha = .7 + .3 * sin(t * .03 + k); c.fillStyle = '#6ff0c0'; c.fillRect(round(bx + sw * 1.4 - S), round(len - S * 2), S * 2, S * 2); c.globalAlpha = 1; c.fillStyle = '#06100f';
    }
  } else if (DIM === 4) {
    // a pale sun on the horizon that never rises
    const sx = W * .22 - rel * .004 * S, sy = H * .6, r = H * .13, g = c.createRadialGradient(sx, sy, r * .5, sx, sy, r * 2.4);
    g.addColorStop(0, 'rgba(255,240,210,.3)'); g.addColorStop(1, 'rgba(255,240,210,0)'); c.fillStyle = g; c.fillRect(sx - r * 2.4, sy - r * 2.4, r * 4.8, r * 2.4);
    c.globalAlpha = .55; c.fillStyle = '#fff4dc'; c.beginPath(); c.arc(sx, sy, r, PI, TAU); c.fill(); c.globalAlpha = 1;
  } else if (DIM === 5) {
    // a vast faint clockface; its hand jumps at each great chime
    const X = W * .5 - rel * .006 * S, Y = H * .42, Rr = H * .4, every = G.dev && G.dev.id === 'stoppedhour' ? 480 : 1800, n = floor(G.time / every);
    c.globalAlpha = .12; c.strokeStyle = '#ffd35a'; c.lineWidth = S * 1.5; c.beginPath(); c.arc(X, Y, Rr, 0, TAU); c.stroke();
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; c.beginPath(); c.moveTo(X + cos(a) * Rr * .88, Y + sin(a) * Rr * .88); c.lineTo(X + cos(a) * Rr * .97, Y + sin(a) * Rr * .97); c.stroke(); }
    const a = -PI / 2 + n * TAU / 12; c.lineWidth = S * 3; c.beginPath(); c.moveTo(X, Y); c.lineTo(X + cos(a) * Rr * .8, Y + sin(a) * Rr * .8); c.stroke(); c.globalAlpha = 1;
  } else if (DIM === 7 && !G.flags.dawnLit) {
    // the broken ring, overhead now and cold, its gap where the Ringstair's ring has one
    const X = W * .5 - rel * .003 * S, Y = H * 1.3, Rr = H * .9;
    c.globalAlpha = .55; c.strokeStyle = '#3a3450'; c.lineWidth = H * .05; c.beginPath(); c.arc(X, Y, Rr, PI * 1.05, PI * 1.62); c.stroke(); c.beginPath(); c.arc(X, Y, Rr, PI * 1.72, PI * 1.98); c.stroke();
    c.globalAlpha = .25 + .05 * sin(t * .01); c.strokeStyle = '#ffd35a'; c.lineWidth = max(1, S * .6); c.beginPath(); c.arc(X, Y, Rr - H * .025, PI * 1.05, PI * 1.62); c.stroke(); c.beginPath(); c.arc(X, Y, Rr - H * .025, PI * 1.72, PI * 1.98); c.stroke(); c.globalAlpha = 1;
  }
  // the Skyhole's shaft of pale light
  if (DIM === 2 && SKYHOLE_X > 0) { const sx = (SKYHOLE_X * T + 4 - cx) * S; if (sx > -60 * S && sx < W + 60 * S) { c.globalAlpha = .12; c.fillStyle = '#d8d0ff'; c.fillRect(round(sx - 5 * S), 0, round(10 * S), H); c.globalAlpha = .06; c.fillRect(round(sx - 12 * S), 0, round(24 * S), H); c.globalAlpha = 1; } }
}
// near the Lens the stars burn twice as bright
const lensNear = () => DIM === 3 && DANCH.far > 0 && G.p && abs((G.p.x + 3) / T - DANCH.far) < 200;

// ---------------- the drone of each world ----------------
// [low, high, wave, gain] (01-core droneSet holds the one pair of oscillators)
const DRONES = [null, [55, 82.4, 'triangle', 1], [49, 73.4, 'sine', 1], [220, 330, 'sine', .5], [65.4, 98, 'sine', 1], [110, 165, 'square', .3], [41.2, 61.7, 'sawtooth', 1], [36.7, 36.75, 'sine', 1]];
let DRONE_D = -1, DRONE_T0 = 0, DRONE_NEXT = 0;
function farDrone() {
  if (!AC) return;
  if (DRONE_D !== DIM) { if (DRONE_D > 0 && !DIM) droneSet(55, 82, 'sine', 0); DRONE_D = DIM; DRONE_T0 = G.time; DRONE_NEXT = G.time + 200; }
  if (!DIM || G.time % 30) { if (DIM) farDroneBits(); return; }
  const p = G.p, k = p ? dimK(floor((p.x + 3) / T)) : 0, Q = DRONES[DIM], pit = 1 - .06 * k, fade = clamp((G.time - DRONE_T0 - 120) / 360, 0, 1);
  let g = (.012 + .02 * k) * Q[3] * fade, f1 = Q[0] * pit, f2 = Q[1] * pit;
  if (DIM === 1) g *= 1 + .3 * sin(G.time / 60 * TAU * .2);
  if (DIM === 7) { const dk = p && p.dark ? p.dark / 100 : 0; f1 *= 1 - .15 * dk; f2 = f1 * 1.002; }
  droneSet(f1, f2, Q[2], G.state === 'play' ? g : 0);
}
// leaving the story for the title or an arena: the drone fades out, and is asked again on the next arrival
function farDroneOff() { droneSet(55, 82, 'sine', 0); DRONE_D = -1; }
// the small sounds over the drone: drips, glass, wind, a clock's tick, thunder far off
function farDroneBits() {
  if (muted || sfxHush || G.state !== 'play' || G.time - DRONE_T0 < 120) return;
  if (DIM === 5) { const every = G.dev && G.dev.id === 'stoppedhour' ? 480 : 1800, m = G.time % every; if (G.time % 30 === 0 && m < every - 120 && !unwoundNear()) farClick(); }
  if (G.time < DRONE_NEXT) return; const k = G.p ? dimK(floor((G.p.x + 3) / T)) : 0, v = .5 + k;
  if (DIM === 2) { noise(.06, .03 * v, 2200, 900, 8); DRONE_NEXT = G.time + 90 + Math.random() * 110; }
  else if (DIM === 3) { farGlass(v); DRONE_NEXT = G.time + 150 + Math.random() * 200; }
  else if (DIM === 4) { noise(2.2, .025 * v, 500, 260, .6, 'lowpass'); DRONE_NEXT = G.time + 240 + Math.random() * 200; }
  else if (DIM === 6) { noise(1.4, .05 * v, 140, 50, .7, 'lowpass'); DRONE_NEXT = G.time + 300 + Math.random() * 300; }
  else DRONE_NEXT = G.time + 600;
}
// a clock's tick: a click, and the wood about it; and glass struck by the wind (01-core/1-core.js strikeRing). No notes
function farClick() { noise(.012, .06, 3000, 2600, 4); noise(.006, .03, 6000, 5000, 1, 'highpass'); }
function farGlass(v) { const f = 1800 + Math.random() * 900; noise(.01, .005 * v, 6000, 5000, 1, 'highpass'); strikeRing(f, [[1, .007, .5], [1.003, .005, .45], [2.756, .003, .28], [5.404, .0012, .14]], v); }
const unwoundNear = () => DIM === 5 && DV1() && DANCH.far > 0 && G.p && abs((G.p.x + 3) / T - DANCH.far) < 60;

// ---------------- the guardians' hazards (every version) ----------------
// each warns 45-60 ticks with a mark on the floor: the Matriarch's falling shards, the Stag's whiteout, the Stormwright's
// strikes, and the Hollow putting out the arena's torches one third at a time. With friends the players near the guardian take
// turns being aimed at, and each sees the marks: the host sends the shards' marks and a guest's own whiteout ('hz'), and a
// guest puts the Hollow's torches out itself when its ghost of the Hollow says a third has gone
const HZQ = [];
function hazTarget(b) {
  const ps = netPlayers(); if (ps.length < 2) return G.p.dead ? null : G.p;
  const bx = b.x + b.w / 2, L = []; for (const f of ps) if (!f.dead && !f.noHit && abs(f.x + 3 - bx) < 90 * T) L.push(f);
  if (!L.length) return null; b.hazN = ((b.hazN | 0) + 1) % L.length; return L[b.hazN];
}
const hazPeer = f => { for (const P of COOP.peers.values()) if (P.f === f) return P; return null; };
// the Hollow's pillar torch for a third (1: the left pillar, 2: the right), put out without saving it in the world
function hollowOut(third) {
  const P0 = arenaPillar(third === 1 ? -1 : 1), i = P0.y * WW + P0.x;
  if (tiles[i] !== TORCH) return; tileObjs.delete(i); tiles[i] = AIR; G.dirty = true; const c = chunks.get(floor(P0.y / CH) * 8192 + floor(P0.x / CH)); if (c) c.dirty = true;
  burst(P0.x * T + 4, P0.y * T + 4, 16, ['#3a3450', '#8a84a0', '#1a1626'], 1.6, 40); sfx('crack', 0);
}
// a guest: the host's word of a shard's mark or of a whiteout coming for this player
function onHazFar(m) {
  if (!G.p || !DIM || V3OFF()) return; const x = num(m.x), y = num(m.y), d = clamp(m.d | 0, 1, 120); if (abs(x - G.p.x) > 90 * T) return;
  G.trails.push({ kind: 'warn', x, y, life: d, max: d }); if (m.k === 'gust') { HZQ.push({ k: 'gust', d }); sfx('shrine', 0); }
}
function bossHazTick() {
  const b = G.boss, p = G.p;
  if (netGuest()) {
    if (V3OFF() || !DIM) { HZQ.length = 0; return; }
    for (let i = HZQ.length - 1; i >= 0; i--) { const z = HZQ[i]; if (--z.d > 0) continue; HZQ.splice(i, 1); if (z.k === 'gust') hazGust(); }
    if (b && b.type === 'hollowking' && !b.dead) { const n = min(2, b.hazOut | 0); while ((b.hazSeen | 0) < n) hollowOut(b.hazSeen = (b.hazSeen | 0) + 1); }
    return;
  }
  if (V3OFF() || !DIM || !b || b.dead || b.hp <= 0 || b.state === 'dying' || !p) { HZQ.length = 0; return; }
  const dk = (DIFF().foeDmg || 1), t = (b.hazT = (b.hazT | 0) + 1), net = netHost() && COOP.peers.size > 0;
  for (let i = HZQ.length - 1; i >= 0; i--) { const z = HZQ[i]; if (--z.d > 0) continue; HZQ.splice(i, 1); if (z.k === 'shard') spawnProj({ type: 'shard', x: z.x, y: z.top - 10, vx: 0, vy: 4.2, g: .06, r: 3, dmg: round(12 * dk), life: 200 }); else if (z.k === 'gust') hazGust(); }
  const aim = b.type === 'matriarch' ? t % 360 === 0 : b.type === 'winterstag' ? t % 600 === 0 : b.type === 'stormwright' ? t % 170 === 0 : false;
  const f = aim ? hazTarget(b) : null; if (aim && !f) return;
  const px = f ? f.x + 3 : 0, gy = f ? groundAt(floor(px / T)) * T : 0;
  if (b.type === 'matriarch' && f) {
    // (the shards fall from as high above their target as the top of the host's own view is above the host)
    const top = f === p ? G.cam.y : f.y + (G.cam.y - p.y);
    for (let k = -1; k <= 1; k++) { const x = px + k * 26 + frand(-6, 6), y = groundAt(floor(x / T)) * T; G.trails.push({ kind: 'warn', x, y, life: 50, max: 50 }); HZQ.push({ k: 'shard', x, top, d: 50 }); if (net) sendAll({ t: 'hz', k: 'shard', x: round(x), y: round(y), d: 50 }); }
  } else if (b.type === 'winterstag' && f) {
    G.trails.push({ kind: 'warn', x: px, y: gy, life: 55, max: 55 });
    if (f === p) { HZQ.push({ k: 'gust', d: 55 }); sfx('shrine', 0); } else { const P = hazPeer(f); if (P) sendTo(P, { t: 'hz', k: 'gust', x: round(px), y: round(gy), d: 55 }); }
  } else if (b.type === 'stormwright' && f) {
    const ptx = floor(px / T), pty = floor((f.y + 10) / T); let rod = null; for (const o of tileObjs.values()) if (o.id === LROD && abs(o.x - ptx) <= 6 && abs(o.y - pty) <= 14) { rod = o; break; }
    if (rod) strikeAt(rod.x * T + 4, (rod.y + 1) * T, false, { rod: 1, warn: 50 }); else strikeAt(px, gy, true, { warn: 50, dmg: round(26 * dk) });
  } else if (b.type === 'hollowking') {
    const third = b.hp <= b.maxhp / 3 ? 2 : b.hp <= b.maxhp * 2 / 3 ? 1 : 0;
    while ((b.hazOut | 0) < third) hollowOut(b.hazOut = (b.hazOut | 0) + 1);
  }
}
function hazGust() {
  const p = G.p; if (!p || p.dead || DIM !== 4) return; const ptx = floor((p.x + 3) / T), pty = floor((p.y + 10) / T);
  for (const o of tileObjs.values()) if (o.id === TORCH && abs(o.x - ptx) <= 5 && abs(o.y - pty) <= 5) return;
  p.chill = min(100, (p.chill || 0) + 30); G.flash = max(G.flash, .45); G.flashCol = '232,244,248'; addShake(2);
}

// ---------------- strays: creatures from the far side wander out near a gate at night ----------------
const STRAY = { frost: ['rimewisp', 'frost_pelt'], clock: ['clockmite', 'ancient_gear'], storm: ['sparkling', 'storm_glass'], ring: ['shade', 'last_ember'] };
const STRAY_K = ['frost', 'clock', 'storm', 'ring'];
// whether a gate burns on the horizon: the Furnace Gate once it has an ember; the others once the world before is seen
function gateLit(k) {
  const F = G.flags, hg = hostGate(); if (hg) return hg[2].charCodeAt(HZ_K.indexOf(k)) === 49; if (forkLand()) return false;
  if (k === 'gate') return embers() >= 1 && !F.gateOpen;
  const d = GATE_INFO[k].d; return !!F['seen' + (d - 1)] && !F['dim' + d];
}
const gateXOf = k => k === 'gate' ? GATE_X : gateX(k);
// a guest sees its host's gates, not its own: the host sends [open, embers, lit gates, Vesper's ember, opened gates] with its welcome
// and its world state (the fourth and fifth are new; a guest from before them reads only the first three, and one after them reads a
// missing fourth as 0 and a missing fifth as none opened). The fifth is in HZ_K's order: the Furnace Gate, then dim4..7 opened.
function gateState() { return [G.flags.gateOpen ? 1 : 0, embers(), HZ_K.map(k => gateLit(k) ? 1 : 0).join(''), G.flags.vesperDone ? 1 : 0, HZ_K.map((k, j) => (j ? G.flags['dim' + (j + 3)] : G.flags.gateOpen) ? 1 : 0).join('')]; }
const gateBits = v => (String(v || '').replace(/[^01]/g, '') + '00000').slice(0, 5);
function cleanGateState(a) { return Array.isArray(a) ? [a[0] ? 1 : 0, clamp(a[1] | 0, 0, 3), gateBits(a[2]), a[3] ? 1 : 0, gateBits(a[4])] : null; }
function hostGate() { return COOP.hg && netGuest() ? COOP.hg : null; }
const gateOpenNow = () => { const hg = hostGate(); return hg ? hg[0] === 1 : !!G.flags.gateOpen; };
const gateEmbers = () => { const hg = hostGate(); return hg ? hg[1] : embers(); };
const gateVesper = () => { const hg = hostGate(); return hg ? hg[3] === 1 : !!G.flags.vesperDone; };
function strayTick() {
  if (DIM || V3OFF() || netGuest() || !G.p || G.state !== 'play') return; const p = G.p;
  if (G.time % 1800 || G.dn >= .4 || G.time < 600) return;
  const ptx = floor((p.x + 3) / T), pty = floor((p.y + 10) / T); if (realmAt(ptx, pty) !== 'surface') return;
  for (const e of G.enemies) if (e.stray && !e.dead) return;
  let k0 = null, best = 321; for (const k of STRAY_K) { if (!gateLit(k)) continue; const d = abs(gateX(k) - ptx); if (d < best) { best = d; k0 = k; } }
  if (!k0 || Math.random() >= .35) return; if (k0 === 'storm' && !(G.ev && G.ev.id === 'thunder')) return;
  const n0 = G.enemies.length, n = k0 === 'storm' ? 3 : 1;
  for (let q = 0; q < n; q++) placeMob(STRAY[k0][0], ptx, pty, false);
  for (let i = n0; i < G.enemies.length; i++) { G.enemies[i].stray = 1; G.enemies[i].strayK = k0; }
}
// the Furnace Gate's lit sockets spit a spark now and then (from farTick, on every player's own screen, as the host's gate is)
function gateSparks() { const n = gateEmbers(); for (let j = 0; j < n; j++) P(GATE_X * T + 4 + (j - 1) * 7, (GATE_Y - 1) * T - 26, frand(-.2, .2), frand(-.7, -.3), 60, fpick(['#ff8a3d', '#fff1a8']), { g: -.004, glow: 1 }); }

// ---------------- lights on the horizon (DIM 0, at night, drawn only) ----------------
// A soft, tall column of the gate's own light with a glow at its foot, standing on the far range. The nearest burns brightest;
// it is fainter from home than up close, creeps toward the middle as you close in, and never leaves ±.42 of the width.
// The Furnace Gate's light stands from the start, faint, and strengthens with each ember (gateLit, for the compass and the
// strays, still waits for the first ember). Pass 1 (after the near hills) adds only a low haze, so the light still shows
// over the nearer silhouettes and behind the roofs.
const HZ_K = ['gate', 'frost', 'clock', 'storm', 'ring'], HZ_C = ['#ff8a3d', '#c9fff6', '#ffd35a', '#9ab0ff', '#ff9a3d'], HZ_IMG = [], HZ_NOW = [0, 0, 0, 0, 0];
let HZ_NEAR = -1;
function hzImg(i) {   // [column, foot glow], made once per colour
  if (HZ_IMG[i]) return HZ_IMG[i]; const col = HZ_C[i], r = parseInt(col.slice(1, 3), 16), g = parseInt(col.slice(3, 5), 16), b = parseInt(col.slice(5, 7), 16);
  const [c, x] = mk(48, 160), d = x.createImageData(48, 160), q = d.data;
  for (let y = 0; y < 160; y++) {
    const v = y / 159, ramp = (.3 + .7 * pow(v, 1.4)) * smooth(v / .3) * (1 - .2 * smooth((v - .92) / .08));
    for (let X = 0; X < 48; X++) {
      const u = (X - 23.5) / 24, core = Math.exp(-u * u / .004), glow = Math.exp(-u * u / .025) * .55 + Math.exp(-u * u / .3) * .3, k = min(1, (core + glow) * ramp), j = (y * 48 + X) * 4, wh = core * .3;
      q[j] = min(255, r + (255 - r) * wh); q[j + 1] = min(255, g + (255 - g) * wh); q[j + 2] = min(255, b + (255 - b) * wh); q[j + 3] = round(255 * k);
    }
  }
  x.putImageData(d, 0, 0);
  const [f, y] = mk(64, 64), gr = y.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, col + 'cc'); gr.addColorStop(.35, col + '55'); gr.addColorStop(1, col + '00');
  y.fillStyle = gr; y.fillRect(0, 0, 64, 64);
  return HZ_IMG[i] = [c, f];
}
const hzOn = key => key === 'gate' ? !forkLand() && !gateOpenNow() : key === 'storm' ? gateLit(key) && (wxA('rain') > .2 || !!(G.ev && G.ev.id === 'thunder')) : gateLit(key);   // (the Stormspire's only in rain or thunder)
// where a gate's light stands on screen: the middle when you are at it, ±.42 of the width when it is far off, and on the right
// never under the map in the corner (on a phone that corner reaches further in)
function hzX(gx, cx) { const u = Math.tanh((gx - (cx + VS.vw / 2) / T) / 900), W = VS.W; return W / 2 + u * (u < 0 ? W * .42 : clamp((VS.uw - 112) * VS.ui - 20 * VS.s - W / 2, W * .2, W * .42)); }
function horizonLights(c, cx, foot, pass) {
  if (DIM || WORLD.arena || !G.p || G.dn >= .45 || (G.underK || 0) >= .3) return;
  const W = VS.W, H = VS.H, S = VS.s, ptx = (G.p.x + 3) / T, t = G.time, fade = clamp((.45 - G.dn) / .1, 0, 1) * (1 - (G.underK || 0) / .3);
  const yb = clamp(foot === undefined ? H * .64 : foot - 34 * S, H * .45, H * .8);
  if (pass) {   // the haze over the near hills, the nearest light's only, from what pass 0 worked out
    const k = HZ_NEAR, a = k < 0 ? 0 : HZ_NOW[k]; if (a <= 0) return; const X = hzX(gateXOf(HZ_K[k]), cx), [col, ft] = hzImg(k), w = 20 * S;
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = a * .25; c.drawImage(col, round(X - w), round(yb - H * .3), round(2 * w), round(H * .3 + 24 * S));
    c.globalAlpha = a * .3; c.drawImage(ft, round(X - 36 * S), round(yb - 12 * S), round(72 * S), round(28 * S));
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; return;
  }
  let near = -1, nd = 2600; for (let k = 0; k < 5; k++) { HZ_NOW[k] = 0; if (!hzOn(HZ_K[k])) continue; const d = abs(gateXOf(HZ_K[k]) - ptx); if (d > 120 && d < nd) { nd = d; near = k; } } HZ_NEAR = near; c.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 5; k++) {
    const key = HZ_K[k]; if (!hzOn(key)) continue; const gx = gateXOf(key), d = abs(gx - ptx); if (d <= 120 || d >= 2600) continue;
    let a = (.6 + .4 * (1 - d / 2600)) * smooth((d - 120) / 80) * (.88 + .12 * sin(t * .07 + k)) * fade * (k === near ? 1 : .5);
    if (key === 'gate') a *= .6 + .4 * min(3, gateEmbers()) / 3;
    if (key === 'clock' && t % 300 < 6) continue;
    if (key === 'storm') a = min(1, a * 1.5);
    HZ_NOW[k] = a;
    const X = hzX(gx, cx), y0 = H * .1, h = yb - y0, [col, ft] = hzImg(k), w = 30 * S;
    c.globalAlpha = a * .95; c.drawImage(col, round(X - w), round(y0), round(2 * w), round(h));
    if (k === near) { c.globalAlpha = a * .6; c.drawImage(ft, round(X - 34 * S), round(yb - 16 * S), round(68 * S), round(30 * S)); }
    c.fillStyle = HZ_C[k];
    if (key === 'gate') for (let j = 0; j < 4; j++) { c.globalAlpha = a; const yy = yb - ((t * .5 * S + j * 53 * S) % h); c.fillRect(round(X - S * .5 + sin(t * .05 + j) * S * 1.5), round(yy), max(1, round(S * .8)), max(1, round(S * .8))); }
    else if (key === 'frost') { c.globalAlpha = a * .5; c.fillRect(round(X - 10 * S), round(y0 + 4 * S), round(20 * S), round(2 * S)); c.globalAlpha = a * .25; c.fillRect(round(X - 16 * S), round(y0 + 6 * S), round(32 * S), round(S)); }
    else if (key === 'ring') { c.globalAlpha = a * .45; c.strokeStyle = HZ_C[k]; c.lineWidth = max(1, S * .5); c.beginPath(); c.arc(X, y0 + 12 * S, 10 * S, 0, TAU); c.stroke(); }
  }
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
}
// the nearest lit, unopened gate within 320 tiles (home), or this world's way on (another world): [x, colour] or null
function waverTarget(ptx) {
  if (DIM) { const x = DIM === 1 ? ROOTFALL_X : DIM === 2 ? SKYHOLE_X : -1e5; return x > 0 && !G.flags['dim' + (DIM + 1)] && abs(x - ptx) < 320 ? [x, DIMP[DIM + 1].col] : null; }
  let best = null, bd = 320; for (let k = 0; k < 5; k++) { const key = HZ_K[k]; if (!gateLit(key)) continue; const d = abs(gateXOf(key) - ptx); if (d < bd) { bd = d; best = key; } }
  return best ? [gateXOf(best), DIMP[best === 'gate' ? 1 : GATE_INFO[best].d].col] : null;
}

// ---------------- the Furnace Gate, a door you can see (every land; drawn only) ----------------
// an iron double door in a brick arch, three round sockets in the lintel that light one ember at a time; open, a red disc
let GATE_SPR = null;
function gateSpr() {
  if (GATE_SPR) return GATE_SPR;
  const frame = (x, n) => {
    x.fillStyle = '#2a1a1c'; x.fillRect(2, 6, 28, 38); x.beginPath(); x.arc(16, 12, 14, PI, TAU); x.fill();
    for (let y = 0; y < 44; y++) for (let X = 0; X < 32; X++) {
      const dx = X - 15.5, inArch = y >= 12 ? X >= 1 && X <= 30 : dx * dx + (y - 12) * (y - 12) <= 15.5 * 15.5; if (!inArch) continue;
      const inner = y >= 14 ? X >= 6 && X <= 25 : false; if (inner) continue;
      const row = y >> 2, off = row & 1 ? 2 : 0, mortar = y % 4 === 3 || (X + off) % 5 === 0; x.fillStyle = mortar ? '#2a1e22' : hh(X >> 1, row, 8350) > .7 ? '#7a5a52' : '#5e463f'; x.fillRect(X, y, 1, 1);
    }
    x.fillStyle = '#3a2e30'; x.fillRect(5, 6, 22, 7); x.fillStyle = '#1a1214'; x.fillRect(5, 12, 22, 1);
    for (let j = 0; j < 3; j++) { const sx = 9 + j * 7, lit = j < n; x.fillStyle = '#1a1214'; x.beginPath(); x.arc(sx, 9, 3, 0, TAU); x.fill(); x.fillStyle = lit ? '#ff8a3d' : '#4a4452'; x.beginPath(); x.arc(sx, 9, 2.2, 0, TAU); x.fill(); if (lit) { x.fillStyle = '#fff1a8'; x.fillRect(sx - 1, 8, 2, 2); } }
  };
  const door = x => {
    for (let y = 14; y < 44; y++) for (let X = 6; X <= 25; X++) { const seam = X === 15 || X === 16, band = y % 8 === 2, rivet = band && (X - 6) % 4 === 1; x.fillStyle = seam ? '#16141a' : rivet ? '#8a8a98' : band ? '#4a4a56' : (X + y) % 7 === 0 ? '#34343e' : '#2c2c36'; x.fillRect(X, y, 1, 1); }
    x.fillStyle = '#8a6a3a'; x.fillRect(13, 30, 2, 2); x.fillRect(17, 30, 2, 2);
  };
  const open = (x, f) => {
    x.fillStyle = '#120608'; x.fillRect(6, 14, 20, 30);
    for (let y = 14; y < 44; y++) for (let X = 6; X <= 25; X++) { const dx = X - 15.5, dy = y - 29, r = hypot(dx, dy); if (r > 9.5) continue; const a = atan2(dy, dx) + r * .45 + f * PI / 3; x.fillStyle = r < 2 ? '#fff1a8' : sin(a * 2) > .2 ? '#ffd35a' : r > 8 ? '#a8201a' : '#ff5a1a'; x.fillRect(X, y, 1, 1); }
  };
  const make = (n, f) => { const [c, x] = mk(32, 44); if (f < 0) door(x); else open(x, f); frame(x, n); return c; };
  GATE_SPR = { s: [0, 1, 2, 3].map(n => make(n, -1)), open: [make(3, 0), make(3, 1)] };
  return GATE_SPR;
}
function drawGate(w, o) { const S0 = gateSpr(), img = gateOpenNow() ? S0.open[(G.time / 10 | 0) % 2] : S0.s[min(3, gateEmbers())]; w.drawImage(img, o.x * T - 12, o.y * T - 36); }
function gateLights(o) {
  const px = o.x * T + 4, py = o.y * T; addLight(px, py - 4, .6 + (gateVesper() ? .25 : 0), .2, .08);
  if (gateOpenNow()) { addLight(px, py - 14, .9, .35, .12); return; } for (let j = 0, n = gateEmbers(); j < n; j++) addLight(o.x * T - 12 + 9 + j * 7, py - 27, .5, .2, .08);
}
function gateGlow(f, o) {
  const px = o.x * T, py = o.y * T, k = .45 + .25 * sin(G.time * .05);
  if (gateOpenNow()) { f.globalAlpha = k; f.fillStyle = '#e2542b'; f.fillRect(px - 6, py - 20, 20, 22); f.globalAlpha = 1; return; }
  for (let j = 0, n = gateEmbers(); j < n; j++) { f.globalAlpha = k; f.fillStyle = '#ff7a2a'; f.fillRect(px - 6 + j * 7, py - 30, 5, 5); } f.globalAlpha = 1;
}
// ---------------- tile art of the far worlds (made once, the first time a far world forms) ----------------
let FAR_ART = false;
function farArt() {
  if (FAR_ART) return; FAR_ART = true; NATURAL.add(FALLENGLASS); NATURAL.add(FROZENSUN);
  TEX[PALEROOT] = genTex((px, py, v) => (px === 3 || px === 4 || (px === 2 && py % 3 === 1)) && hh(px, py, 8351 + v) > .15 ? (py % 3 ? '#d8e8d0' : '#a8bca0') : null);
  TEX[FALLENGLASS] = genTex((px, py, v) => { const d = abs(px - 3.5) + abs(py - 3.5); if (d < 2) return '#ffffff'; if (d < 3.5) return (px + py + v) & 1 ? '#e0c8ff' : '#c58cf2'; return hh(px, py, 8352 + v) > .5 ? '#34404c' : '#28323c'; });
  TEX[FROZENSUN] = genTex((px, py, v) => { const d = hypot(px - 3.5, py - 3.5); if (d < 1.6) return '#fff8e0'; if (d < 3) return hh(px, py, 8353 + v) > .3 ? '#ffd35a' : '#fff1a8'; return (px + py * 2 + v) % 7 === 0 ? '#ffffff' : '#c9fff6'; });
  TEX[ROOTDOOR] = TEX[PRISMDOOR] = TEX[DIRT];
  STN_SPR[ROOTDOOR] = { img: spr(['..aaaa..', '.abbbba.', 'abcddcba', 'abcddcba', 'abcddcba', 'abcddcba', 'abbbbbba', 'aaaaaaaa'], { a: '#3e2c24', b: '#6a4a3a', c: '#1e6a64', d: '#6ff0c0' }), ox: 0, oy: 0 };
  STN_SPR[PRISMDOOR] = { img: spr(['..aaaa..', '.abbbba.', 'abcddcba', 'abcddcba', 'abcddcba', 'abcddcba', 'abbbbbba', 'aaaaaaaa'], { a: '#6a5a9a', b: '#c9b4f0', c: '#7a4ad0', d: '#e0d2ff' }), ox: 0, oy: 0 };
}
// the compass trembles near a gate (or this world's way on); a second needle in that world's colour points at it
function compassWaver(c, x, y, a) {
  const p = G.p, ptx = (p.x + 3) / T, q = waverTarget(ptx); if (!q) return a; const d = abs(q[0] - ptx), w = 1 - d / 320;
  if (w > .3) { const b = d < 40 ? G.time * .02 : q[0] > ptx ? 0 : PI; c.fillStyle = q[1]; for (let k = 1; k <= 4; k++) c.fillRect(round(x + 8 + cos(b) * k), round(y + 8 + sin(b) * k), 1, 1); }
  return a + sin(G.time * .31) * .55 * w;
}
// the Cold Coal (one of the old places' finds) halves how fast the Outside's dark builds
const coldCoal = () => boonHas('coldcoal');
// per tick, at home: the Furnace Gate's sparks (drawn only, so a guest makes its own from its host's gate);
// in a far world: the Anvil Cloud is struck again and again while you are up on it
function farTick() {
  if (V3OFF() || !G.p) return; const p = G.p;
  if (!DIM) { if (G.time % 20 === 0 && G.state === 'play' && gateEmbers() >= 1 && !gateOpenNow() && abs(p.x / T - GATE_X) < 60) gateSparks(); return; }
  if (netGuest() || p.dead) return;
  if (DIM === 6 && DV1() && DANCH.far > 0 && G.time % 60 === 0 && abs((p.x + 3) / T - DANCH.far) < 40) { const y0 = heights[DANCH.far] - 40; if (p.y / T < y0 + 4) strikeAt(DANCH.far * T + 4 + frand(-110, 110), y0 * T, true, { warn: 45 }); }
}
