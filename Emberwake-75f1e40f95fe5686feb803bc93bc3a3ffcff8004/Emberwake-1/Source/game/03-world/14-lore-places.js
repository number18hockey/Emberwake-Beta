// ============================================================
//  OLD PLACES ON THE ROAD (v3 "Further Out", structures and lore; land 7 home ground only)
//  Nine kinds of place, each a question and not an answer. Near Hearthhold they are tended: the lamps are lit, the
//  cradles empty, the statues whole. Further out the lamps go cold and then lean broken, the cradles still hold their
//  ash and the paint flakes; past 6000 there are barrows, a cold forge and a hole that breathes.
//  Everything is a pure function of the seed (salts 8200-8299). Priority, so no check ever loops: the anchors, then the
//  broken doors, then the grid places, then the lamps, then the curios and trees. loreNear goes into reservedAt; the lamps
//  only into the tree test; lore never reads curios (but the lamps keep off them).
//  The objects are curios (tile 94, CURIO_AT, state in G.curios); guards are lairs; nothing new goes into the save.
//  loreAnchors() runs from initEndless, right after wondersInit; loreFinish() from finishChunk, after the vaults.
// ============================================================
const RINGSTONE = 97, RIVETSTONE = 98, SEALSTONE = 99;
defT(RINGSTONE, { name: 'Ringstone', solid: true, full: true, hard: 60, light: [.22, .15, .06], hi: '#ffd35a', dust: '#c98a2b' });
defT(RIVETSTONE, { name: 'Riveted Ringstone', solid: true, full: true, hard: 40, light: [.3, .2, .08], hi: '#fff1a8', dust: '#c98a2b' });
defT(SEALSTONE, { name: 'Sealed Stone', solid: true, full: true, hard: Infinity, hi: '#8a84a0', dust: '#4a4458' });
defM(RINGSTONE, { hp: 16, tier: 4, k: 'stone', y: [['shard', .5]] });
defM(RIVETSTONE, { hp: 10, tier: 3, k: 'stone', y: [['ring_rivet', 1]] });
// (SEALSTONE has no material: mining and blasts pass it by as they pass the voidstone)

// ---------------- the bands ----------------
// 0 Near (to 900), 1 Edge (to 2500), 2 Far (to 6000), 3 Old: the shared zones of 01-core/2-reach.js, with the Hearth in Near
const lband = x => max(0, zoneOf(x) - 1);
const loreAge = x => clamp((reachD(x) - 900) / 5100, 0, 1);
const loreOn = () => LAND7() && !DIM && !WORLD.arena;
// how wide each kind is for the fit (its half width), and how far its stones really reach
const LWD = { lamp: 1, cradle: 5, kneel: 4, mural: 7, door: 6, arc: 18, barrow: 22, forge: 26, pit: 9 };
const LFOOT = { lamp: 2, cradle: 6, kneel: 5, mural: 8, door: 9, arc: 25, barrow: 25, forge: 27, pit: 11 };
const LKI = { lamp: 0, cradle: 1, kneel: 2, mural: 3, door: 4, arc: 5, barrow: 6, forge: 7, pit: 8 };
const LGRID = [[['cradle', 50], ['kneel', 50]], [['cradle', 35], ['kneel', 30], ['mural', 35]], [['cradle', 30], ['kneel', 15], ['mural', 30], ['arc', 15], ['barrow', 10]], [['cradle', 25], ['mural', 25], ['arc', 20], ['barrow', 12], ['forge', 10], ['pit', 8]]];
const LKEEP = [.6, .5, .34, .22], LOFF = [0, 37, -37, 74, -74, 111, -111], LCELL = 360;
const wpickL = (L, r) => { let s = 0; for (const e of L) s += e[1]; r *= s; for (const e of L) { if (r < e[1]) return e[0]; r -= e[1]; } return L[L.length - 1][0]; };
// the anchors (placed once per world), the broken doors (from the gates), the lamps (worked out the first time they are asked for)
let LORE_A = [], LORE_D = [], LORE_L = null, LK_CELL = null;
let LORE_HF;   // (the column of the one Cold Forge whose vault holds the First Hammer: hammerForgeX)
const LAMPI = new Map(), LK_PITS = [];

// ---------------- does a place fit here (pure) ----------------
function loreFits(x, w, deep) {
  if (x < 300 || x > EW - 300 || inWindow(x, w + 30) || nearEcho(x, w + 8) || reachD(x) < VIL_W + 90) return false;
  let lo = 1e9, hi = -1e9; for (let o = -w; o <= w; o += 3) { if (lakeAt(x + o)) return false; const s = surf(x + o); if (s < lo) lo = s; if (s > hi) hi = s; }
  if (hi - lo > (w <= 6 ? 2 : w <= 14 ? 5 : 8)) return false;
  for (let q = floor((x - w) / 150) - 1; q <= floor((x + w) / 150) + 1; q++) { const s = structOf(q); if (s && s.x + 16 > x - w - 4 && s.x - 13 < x + w + 4) return false; }
  if (bigNear(x, w + 12)) return false;
  for (let q = floor(x / DEEPW) - 1; q <= floor(x / DEEPW) + 1; q++) { const d = deepOf(q); if (d && abs(d.x - x) < (deep ? max(50, w + 14) : w + 14)) return false; }
  for (let q = floor(x / 1100) - 1; q <= floor(x / 1100) + 1; q++) { const c = craterOf(q); if (c && abs(c.x - x) < w + 30) return false; }
  for (let q = floor(x / 900) - 1; q <= floor(x / 900) + 1; q++) { const s = shrineOf(q); if (s && abs(s.x - x) < w + 12) return false; }
  if (deep) { if (surfaceTubes(x)) return false; for (let q = floor(x / CAMPW) - 1; q <= floor(x / CAMPW) + 1; q++) { const c = campOf(q); if (c && abs(c.x - x) < 50) return false; } }
  return true;
}
// a higher-priority place (an anchor or a door) too close
function loreClash(x, w) { for (const e of LORE_A) if (abs(e.x - x) < w + LWD[e.kind] + 40) return true; for (const e of LORE_D) if (abs(e.x - x) < w + LWD.door + 40) return true; return false; }

// ---------------- the anchors and the doors: once per world ----------------
function loreAnchors() {
  LORE_A = []; LORE_D = []; LORE_L = null; LK_CELL = null; LK_PITS.length = 0; LAMPI.clear(); LORE_HF = undefined;
  if (!loreOn()) return;
  const sA = hh(1, 8221, SEED) < .5 ? 1 : -1, R = n => hh(n, 8221, SEED);
  const put = (kind, side, d, o, away) => {
    for (let j = 0; j <= 12; j++) {
      const x = X0 + side * (round(d) + 37 * j); if (x < 400 || x > EW - 400) return null;
      if (away && abs(x - away.x) < 250) continue;
      if (loreFits(x, LWD[kind], kind === 'pit') && !loreClash(x, LWD[kind])) { const a = Object.assign({ x, kind, a: 1 }, o); LORE_A.push(a); return a; }
    }
    return null;
  };
  const b1 = put('barrow', sA, 2900 + 900 * R(2), { lord: 1 });
  put('barrow', -sA, 4100 + 900 * R(3), { lord: b1 ? 0 : 1 });
  put('arc', sA, 3300 + 1100 * R(4), null, b1);
  put('forge', -sA, 6400 + 1600 * R(5));
  put('pit', sA, 8500 + 2500 * R(6));
  // a broken door on home ground for each surface way into another world, read from where the gates stand
  const G5 = [['furnace', GATE_X, [.5]], ['frost', FROST_X, [.4, .7]], ['clock', CLOCK_X, [.4, .7]], ['storm', STORMG_X, [.4, .7]], ['ring', RING_X, [.4, .7]]];
  G5.forEach(([g, gx, fs], gi) => {
    if (!(gx > 400 && gx < EW - 400)) return; const s = gx > X0 ? 1 : -1, D = abs(gx - X0), at = fs.map(f => X0 + s * round(f * D));
    if (gi) at.push(gx + s * (320 + floor(hh(gi, 8231, SEED) * 200)));
    for (const b of at) for (let j = 0; j <= 10; j++) {
      let done = false;
      for (const sg of j ? [1, -1] : [1]) { const x = b + sg * 23 * j; if (loreFits(x, LWD.door) && !loreClash(x, LWD.door)) { LORE_D.push({ x, kind: 'door', g }); done = true; break; } }
      if (done) break;
    }
  });
}

// ---------------- the grid: one cell per 360 columns ----------------
function loreOf(k) { return pmemo('L' + k, () => loreOf0(k)); }
function loreOf0(k) {
  if (!loreOn()) return null;
  const c0 = k * LCELL, x0 = c0 + 40 + floor(hh(k, 8201, SEED) * 280); if (reachD(x0) < 136) return null;
  const b = lband(x0); if (hh(k, 8202, SEED) >= LKEEP[b]) return null;
  const kind = wpickL(LGRID[b], hh(k, 8203, SEED)), w = LWD[kind];
  for (const o of LOFF) {
    const x = x0 + o; if (x < c0 + w + 25 || x > c0 + LCELL - w - 25 || reachD(x) < 136) continue;
    let near = false; for (const a of LORE_A) if (abs(a.x - x) < 400) near = true; for (const d of LORE_D) if (abs(d.x - x) < 60) near = true; if (near) continue;
    if (loreFits(x, w, kind === 'pit')) return { x, kind, k };
  }
  return null;
}
// the First Hammer is in one forge a world: the anchor's, or, where the anchor found no room, the grid forge nearest home
// (every other forge's vault is 'forgevault2', the same table without it). Pure: placement only, so a friend's world agrees
function hammerForgeX() {
  if (LORE_HF !== undefined) return LORE_HF; LORE_HF = null; if (!loreOn()) return null;
  const a = LORE_A.find(q => q.kind === 'forge'); if (a) return (LORE_HF = a.x);
  const k0 = floor(X0 / LCELL);
  for (let r = 0; r <= 84; r++) { let best = null; for (const k of r ? [k0 - r, k0 + r] : [k0]) { const s = loreOf(k); if (s && s.kind === 'forge' && (!best || abs(s.x - X0) < abs(best.x - X0))) best = s; } if (best) return (LORE_HF = best.x); }
  return null;
}
// is this column taken by an old place (an anchor, a door or a grid place), with pad columns round it
function loreNear(x, pad = 0) {
  if (!loreOn()) return false;
  for (const a of LORE_A) if (abs(a.x - x) <= LFOOT[a.kind] + pad) return true;
  for (const d of LORE_D) if (abs(d.x - x) <= LFOOT.door + pad) return true;
  const k = floor(x / LCELL); for (let q = k - 1; q <= k + 1; q++) { const s = loreOf(q); if (s && abs(s.x - x) <= LFOOT[s.kind] + pad) return true; }
  return false;
}

// ---------------- the Lamp Road ----------------
function lampFits(x) {
  if (inWindow(x, 3) || lakeAt(x) || lakeAt(x - 2) || lakeAt(x + 2)) return false;
  const h = surf(x); for (let o = -2; o <= 2; o++) if (abs(surf(x + o) - h) > 1) return false;
  if (bigNear(x, 6) || nearEcho(x, 6) || loreNear(x, 8)) return false;
  for (let q = floor(x / 150) - 1; q <= floor(x / 150) + 1; q++) { const s = structOf(q); if (s && x > s.x - 15 && x < s.x + 18) return false; }
  if (WT_ON) for (let q = floor(x / CURIO_W) - 1; q <= floor(x / CURIO_W) + 1; q++) { const c = curioOf(q); if (c && abs(c.x - x) < 9) return false; }
  for (let q = floor(x / DEEPW) - 1; q <= floor(x / DEEPW) + 1; q++) { const d = deepOf(q); if (d && abs(d.x - x) < 8) return false; }
  for (let q = floor(x / 1100) - 1; q <= floor(x / 1100) + 1; q++) { const c = craterOf(q); if (c && abs(c.x - x) < c.r + 5) return false; }
  for (let q = floor(x / 900) - 1; q <= floor(x / 900) + 1; q++) { const s = shrineOf(q); if (s && abs(s.x - x) < 7) return false; }
  return true;
}
const LAMP_OFF = [0, 7, 14, 21, -7, -14, -21];
// every post on both sides, sorted by x: { x, st } with st 0 lit (under 1000), 1 cold (under 2000), 2 broken (to 3400)
function lampList() {
  if (LORE_L) return LORE_L; LORE_L = []; if (!loreOn()) return LORE_L;
  for (const s of [-1, 1]) for (let n = 0; n < 60; n++) {
    const q = 2 * n + (s > 0 ? 1 : 0), d = VIL_W + 40 + 96 * n + floor((hh(q, 8211, SEED) - .5) * 24); if (d > 3400) break;
    if (hh(q, 8212, SEED) >= (d < 1000 ? 1 : d < 2000 ? .85 : .6)) continue;
    for (const o of LAMP_OFF) { const x = X0 + s * (d + o); if (lampFits(x)) { const e = reachD(x); LORE_L.push({ x, st: e < 1000 ? 0 : e < 2000 ? 1 : 2 }); break; } }
  }
  LORE_L.sort((a, b) => a.x - b.x); return LORE_L;
}
// no stalk grows against a post
function lampNear(x) { if (abs(x - X0) > 3460) return false; for (const l of lampList()) if (abs(l.x - x) < 3) return true; return false; }
const lampLitI = i => i !== undefined && !!G.curios && G.curios[i] !== undefined;
// whether a lit lamp post stands within 12 columns (nothing hunts there)
function lampSafe(tx) {
  if (!loreOn() || abs(tx - X0) > 3420) return false;
  for (const l of lampList()) if (abs(l.x - tx) <= 12 && (l.st === 0 || lampLitI(LAMPI.get(l.x)))) return true;
  return false;
}

// ---------------- making them, a chunk at a time ----------------
function loreFinish(cx, x0, x1, here) {
  if (!loreOn()) return;
  for (const a of LORE_A) if (here(a.x)) loreBuild(a);
  for (const d of LORE_D) if (here(d.x)) loreBuild(d);
  for (let k = floor(x0 / LCELL) - 1; k <= floor(x1 / LCELL) + 1; k++) { const s = loreOf(k); if (s && here(s.x)) loreBuild(s); }
  if (x1 > X0 - 3460 && x0 < X0 + 3460) for (const l of lampList()) if (here(l.x)) withRng(hh(l.x, 8250, SEED) * 4294967296, () => LORE_B.lamp(l.x, l));
}
function loreBuild(s) {
  const np = PROPS.length, ki = LKI[s.kind], fn = s.kind === 'door' ? DOOR_B[s.g] : LORE_B[s.kind]; if (!fn) return;
  const gy = withRng(hh(s.x, 8250 + ki, SEED) * 4294967296, () => fn(s.x, s));
  if (gy) { agePass(s.x - LFOOT[s.kind] - 2, s.x + LFOOT[s.kind] + 2, gy, loreAge(s.x), np, false); }
}

// ---------------- older and darker: the existing places too ----------------
const AGE_T = new Set([PLANK, BRICK, CUTSTONE, COBBLE, LOGWALL, WATTLE, THATCH, WINDOW, MUDBRICK, BEAM, BEAMH, ICEBRICK]);
const ageKeep = i => { const u = tiles[i - WW]; return TP[u].dyn || u === LADDER || u === DOORC || u === DOORO || u === SEALSTONE; };
// x0..x1, everything above the floor row fy; np: the props made since the build began; arms: give each chest one roll of the arms tables
function agePass(x0, x1, fy, age, np, arms) {
  if (!LAND7()) return;
  withRng(hh(x0, 8290, SEED) * 4294967296, () => {
    if (age > 0) {
      for (let tx = x0; tx <= x1; tx++) for (let y = max(3, fy - 40); y < fy; y++) {
        if (!inW(tx, y)) continue; const i = y * WW + tx, t = tiles[i];
        if (AGE_T.has(t) && !ageKeep(i)) { const r = rand(); if (r < .3 * age) tiles[i] = AIR; else if (r < .45 * age) { if (t === BRICK || t === CUTSTONE) tiles[i] = COBBLE; else if (t === PLANK) tiles[i] = AIR; } }
        else if (t === TORCH && rand() < .9 * age) { tileObjs.delete(i); tiles[i] = AIR; }
        if (walls[i] && hh(floor(tx / 3), y >> 1, SEED + 8291) < .4 * age) walls[i] = 0;   // (back walls come away in patches, not grains)
      }
      if (age > .4) for (let tx = x0; tx <= x1; tx++) for (let y = max(3, fy - 40); y < fy; y++) { if (!inW(tx, y)) continue; const i = y * WW + tx; if (tiles[i] === AIR && TP[tiles[i - WW]].solid && !TP[tiles[i - WW]].dyn && rand() < .25 * age) tiles[i] = COBWEB; }
      for (let q = PROPS.length - 1; q >= np; q--) { const p = PROPS[q]; if (p.light && p.x + p.img.width > x0 * T && p.x < (x1 + 1) * T && rand() < .85 * age) PROPS.splice(q, 1); }
    }
    if (arms) { const b = lband((x0 + x1) >> 1); if (b >= 1) for (let tx = x0; tx <= x1; tx++) for (let y = max(3, fy - 40); y < min(WH - 3, fy + 16); y++) { const i = y * WW + tx, k = LOOT.get(i); if (k && k.indexOf('+') < 0) LOOT.set(i, k + (b === 1 ? '+arms_mid' : '+arms_far')); } }
  });
}

// ---------------- the nine kinds ----------------
const CRADLE_ST = ['empty', 'sleep', 'crack', 'below'], CRADLE_SUB = { empty: 'someone rose here', sleep: 'not yet', crack: 'too long', below: 'something rose here' };
const MURAL_ROWS = ['..BB.BBB.B...', '.BBBBBBBBBBB.', '.B,,,,,,,,,B.', '.B,,,,,,,,,B.', '.,,,,,,,,,,,,', '.,,,,,,,,,,,,', 'ccccccccccccc'];   // (its sides fell away below: the road runs under the picture)
const MURAL_SETS = [[0, 1, 2, 5, 7], [0, 1, 2, 5, 7], [0, 1, 2, 3, 4, 5, 6, 7], [1, 3, 4, 6]];
const muralProp = (m, worn, tx, ty) => { const img = MURAL_IMG[m * 2 + (worn ? 1 : 0)]; if (img) prop(img, tx * T, ty * T, { mural: m }); };
const LORE_B = {
  lamp(x, s) {
    const gy = flatten(x - 1, x + 1); clearUp(x - 1, x + 1, gy, 7); curioPut(x, gy - 1, 'lamp', { st: s.st }); LAMPI.set(x, (gy - 1) * WW + x);
    if (s.st === 2 && tileAt(x + 1, gy - 1) === AIR) tiles[(gy - 1) * WW + x + 1] = PEBBLE;
    return gy;
  },
  cradle(x) {
    const st = CRADLE_ST[lband(x)], gy = flatten(x - 5, x + 5); clearUp(x - 5, x + 5, gy, 6);
    for (let dx = -4; dx <= 4; dx++) setT(x + dx, gy, CUTSTONE);
    curioPut(x, gy - 1, 'cradle', { st });
    if (st === 'empty' || st === 'sleep') dyn(x + 4, gy - 1, FIRE); else if (st === 'crack') setT(x + 4, gy - 1, BONES);
    if (st === 'below') {
      for (let y = gy; y <= gy + 12; y++) setT(x, y, AIR, W_DIRT); oval(x, gy + 15, 5, 3, W_DIRT);
      { const f = floorAt(x + 3, gy + 13, gy + 22); if (f > 0) chestAt(x + 3, f - 1, 'cradle_old'); }
      { const f = floorAt(x, gy + 13, gy + 22), e = f > 0 ? f - 2 : gy + 12; for (let y = gy; y <= e; y++) if (tileAt(x, y) === AIR) setT(x, y, CREEPER); }   // (ivy up the hole: what fell in climbs out)
      for (const dx of [-4, -2, 1]) { const f = floorAt(x + dx, gy + 13, gy + 22); if (f > 0 && tileAt(x + dx, f - 1) === AIR) setT(x + dx, f - 1, BONES); }
    }
    mark('Lc' + x, "A WAKER'S CRADLE", CRADLE_SUB[st], x, gy - 3, 8); small(); return gy;
  },
  kneel(x) {
    const gy = flatten(x - 4, x + 4); clearUp(x - 4, x + 4, gy, 6);
    bp(x - 3, gy - 1, ['.ccccc.', 'CCCCCCC'], { c: COBBLE, C: CUTSTONE });
    const fallen = lband(x) >= 2; curioPut(x, gy - 2, 'kneel', { st: fallen ? 1 : 0 });
    mark('Lk' + x, 'A KNEELING WARDEN', fallen ? 'it fell watching' : 'still keeping watch', x, gy - 5, 8); small(); return gy;
  },
  mural(x) {
    const gy = flatten(x - 7, x + 7); clearUp(x - 7, x + 7, gy, 8);
    bp(x - 6, gy - 6, MURAL_ROWS, { B: BRICK, ',': [AIR, W_BRICK], c: COBBLE });
    const b = lband(x), L = MURAL_SETS[b]; muralProp(L[floor(hh(x, 8271, SEED) * L.length)], b >= 2, x - 4, gy - 4);
    mark('Lm' + x, 'A PAINTED WALL', 'older than the wall', x, gy - 7, 9); small(); return gy;
  },
  arc(x) {
    const gy = heights[x], cy = gy + 10, gnd = []; for (let dx = 13; dx <= 21; dx++) gnd[dx] = groundAt(x + dx);   // (the ground as it was, under the broken end)
    for (let dx = -21; dx <= 21; dx++) for (let y = gy - 11; y <= gy + 6; y++) { const r = round(hypot(dx, y - cy)); if (r >= 17 && r <= 20) setT(x + dx, y, RINGSTONE, 0); }
    for (const a of [-150, -120, -90, -60, -30]) { const an = a * PI / 180; setT(x + round(17 * cos(an)), cy + round(17 * sin(an)), RIVETSTONE); }
    // the hinge end: a post, and a chain hanging from the arc; the other end broke away
    for (let y = gy - 3; y < gy; y++) setT(x - 16, y, BEAM);
    for (let y = gy - 4; y < gy; y++) if (tileAt(x - 8, y) === AIR) setT(x - 8, y, RUSTCHAIN);
    // (the broken end: half its stones gone, but only above the ground; under it the earth has closed over them, so no crack leads down)
    for (let dx = 13; dx <= 21; dx++) for (let y = gy - 11; y <= gy + 6; y++) if (tileAt(x + dx, y) === RINGSTONE && rand() < .5) { if (y < gnd[dx]) setT(x + dx, y, AIR); else setT(x + dx, y, DIRT, W_DIRT); }
    for (let tx = x + 18; tx <= x + 24; tx++) if (rand() < .65) { const g = groundAt(tx); if (tileAt(tx, g - 1) === AIR) setT(tx, g - 1, rand() < .5 ? RINGSTONE : COBBLE); }
    for (let dx = -22; dx <= 22; dx++) { const g = groundAt(x + dx), t = tileAt(x + dx, g); if (NATURAL.has(t)) setT(x + dx, g, SCORCH); }
    for (let tx = x + 18; tx <= x + 20; tx++) for (let y = gy + 4; y <= gy + 5; y++) setT(tx, y, AIR, W_DIRT);
    chestAt(x + 19, gy + 5, 'arc'); propC(CURIO_SPR.cross, x + 19, groundAt(x + 19), { lit: 1 });
    if (loreAge(x) >= .6) lair('arc', x, gy, [['husk', x - 8, heights[x - 8]], ['husk', x, heights[x]], ['husk', x + 8, heights[x + 8]]]);   // (under the arc, not on top of it)
    mark('La' + x, 'A FALLEN ARC', 'it came down whole', x, gy - 11, 22); small(); return gy;
  },
  barrow(x, a) {
    const s = x < SPAWN_X ? 1 : -1, gy = flatten(x - 22, x + 22), t0 = tileAt(x - 24, heights[x - 24]), top = TP[t0].solid && !TP[t0].dyn ? t0 : GRASS;
    for (let dx = -20; dx <= 20; dx++) { const h = round(9 * (1 - (dx / 21) ** 2)); for (let y = gy - h; y < gy; y++) setT(x + dx, y, y === gy - h ? top : DIRT, W_DIRT); }
    // the door, open to the side that faces home: the outer jamb keeps only its top stone, and a way is cut through the mound to it
    for (let y = gy - 4; y < gy; y++) { setT(x + 13 * s, y, CUTSTONE); setT(x + 15 * s, y, y === gy - 4 ? CUTSTONE : AIR, W_CUT); setT(x + 14 * s, y, AIR, W_COBBLE); }
    for (const d of [13, 14, 15]) setT(x + d * s, gy - 5, CUTSTONE);
    for (let d = 16; d <= 19; d++) for (let y = gy - 3; y < gy; y++) setT(x + d * s, y, AIR, d < 19 ? W_DIRT : 0);
    for (let tx = x - 17; tx <= x + 17; tx++) for (let y = gy + 5; y <= gy + 13; y++) setT(tx, y, tx === x - 17 || tx === x + 17 || y === gy + 5 || y === gy + 13 ? CUTSTONE : AIR, W_CUT);
    // (the passage steps down a row a column and is four rows tall, so a body walks it both ways)
    for (let k = 0; k <= 12; k++) { const tx = x + s * (14 - k); for (let y = gy + k - 3; y <= gy + k; y++) setT(tx, y, AIR, W_COBBLE); }
    for (let y = gy + 2; y <= gy + 11; y++) setT(x + 9 * s, y, CREEPER, y < gy + 6 ? W_COBBLE : W_CUT);   // (where the passage breaks through the ceiling, ivy has come down it: what goes in climbs out)
    // they lie in niches in the floor, ash under the bones; one niche is empty, and the ash walks out of it
    for (const n of [-14, -9, -4, 4, 9, 14]) { setT(x + n, gy + 13, ASH); setT(x + n, gy + 12, BONES); }
    { const e = x + 12 * s; setT(e, gy + 13, AIR, W_CUT); setT(e, gy + 14, CUTSTONE); prop(LORE_SPR.ash, e * T + 1, (gy + 14) * T - 2);
      for (let tx = e - 2 * s; s > 0 ? tx >= x + 2 : tx <= x - 2; tx -= 2 * s) prop(LORE_SPR.ash, tx * T + 2, (gy + 13) * T - 2);
      for (let k = 12; k >= 0; k -= 2) prop(LORE_SPR.ash, (x + s * (14 - k)) * T + 2, (gy + k + 1) * T - 2); }
    for (const d of [15, 14, 13]) setT(x - d * s, gy + 12, COBBLE);
    muralProp(5, true, x - 8 * s - 4, gy + 7);
    chestAt(x - 4 * s, gy + 12, 'barrow'); chestAt(x + 6 * s, gy + 12, 'barrow'); chestAt(x - 16 * s, gy + 12, a && a.lord ? 'barrowlord' : 'barrowlord2');
    lair('barrow', x, gy + 10, [['hollow', x - 12, gy + 13], ['hollow', x - 4, gy + 13], ['hollow', x + 4, gy + 13], ['hollow', x + 12, gy + 13], ['barrowlord', x - 14 * s, gy + 12]], { done: 'THE BARROW IS STILL', sub: 'it kneels for good' });
    mark('Lb' + x, 'A BARROW', 'they buried it kneeling', x, gy - 10, 26); return gy;
  },
  forge(x) {
    const gy = flatten(x - 26, x + 26, STONE);
    for (let tx = x - 24; tx <= x + 24; tx++) setT(tx, gy, CUTSTONE);
    for (let tx = x - 23; tx <= x + 23; tx++) for (let y = gy - 9; y < gy; y++) walls[y * WW + tx] = tx < x + 4 || y > gy - 6 ? W_CUT : 0;
    for (let y = gy - 9; y < gy - 3; y++) setT(x - 24, y, CUTSTONE); for (let y = gy - 2; y < gy; y++) setT(x + 24, y, CUTSTONE);   // (a doorway in the west wall; the east wall is a stub)
    for (let tx = x - 24; tx <= x - 8; tx++) setT(tx, gy - 10, BEAMH);
    for (const tx of [x + 10, x + 11, x + 15]) setT(tx, gy - 1, BEAMH);
    dyn(x - 6, gy - 1, ANVIL2); curioPut(x - 6, gy - 2, 'heat');
    // the mould in the floor: a key, not a ring
    for (let tx = x - 2; tx <= x + 8; tx++) { setT(tx, gy, RINGSTONE); setT(tx, gy + 1, RINGSTONE); }
    for (let tx = x - 1; tx <= x + 5; tx++) setT(tx, gy, AIR, W_STONE);
    for (const [tx, ty] of [[x, gy + 1], [x + 2, gy + 1], [x + 6, gy], [x + 8, gy], [x + 6, gy + 1], [x + 7, gy + 1], [x + 8, gy + 1]]) setT(tx, ty, AIR, W_STONE);
    muralProp(2, true, x + 6, gy - 5);
    // the vault under it, and its sealed hatch
    for (let tx = x - 16; tx <= x - 8; tx++) for (let y = gy + 2; y <= gy + 8; y++) setT(tx, y, tx === x - 16 || tx === x - 8 || y === gy + 2 || y === gy + 8 ? SEALSTONE : AIR, W_CUT);
    for (let tx = x - 13; tx <= x - 11; tx++) setT(tx, gy + 1, SEALSTONE); setT(x - 12, gy, SEALSTONE);
    for (let y = gy + 1; y <= gy + 7; y++) setT(x - 12, y, LADDER, W_CUT);
    curioPut(x - 12, gy - 1, 'seal'); chestAt(x - 10, gy + 7, x === hammerForgeX() ? 'forgevault' : 'forgevault2'); chestAt(x + 20, gy - 1, 'coldforge');
    lair('forge', x, gy, [['husk', x - 18, gy], ['husk', x + 18, gy], ['golem', x + 4, gy]], { done: 'THE FORGE IS QUIET', sub: 'only the anvil keeps its heat' });
    mark('Lf' + x, 'A COLD FORGE', 'the anvil is still warm', x, gy - 8, 28); return gy;
  },
  pit(x, s) {
    const gy = flatten(x - 9, x + 9, STONE), B = DEEP_Y - 16;
    for (const [dx, h] of [[-8, 2], [-5, 3], [5, 3], [8, 2]]) for (let y = gy - h; y < gy; y++) setT(x + dx, y, COBBLE);
    for (let y = gy; y <= B; y++) { for (let dx = -2; dx <= 2; dx++) setT(x + dx, y, AIR, W_STONE); setT(x - 3, y, CUTSTONE); setT(x + 3, y, CUTSTONE); }
    for (let y = gy + 12, k = 0; y < B; y += 12, k++) setT(k & 1 ? x + 2 : x - 2, y, CUTSTONE, W_STONE);
    oval(x, B + 6, 11, 5, W_STONE);
    const fl = floorAt(x, B + 6, B + 14), f = fl > 0 ? fl : B + 11;
    curioPut(x, f - 1, 'coldfire');
    for (let y = gy; y <= f - 2; y++) if (tileAt(x, y) === AIR) setT(x, y, CREEPER);   // (no ladder: ivy has found its way up the middle, so who falls in climbs out)
    for (const dx of [-9, -7, -5, -3, 3, 5, 7, 9]) { const q = floorAt(x + dx, B + 4, B + 14); if (q > 0 && tileAt(x + dx, q - 1) === AIR) setT(x + dx, q - 1, ASH); }
    { const q = floorAt(x - 10, B + 4, B + 14); if (q > 0) { setT(x - 10, q - 1, AIR); chestAt(x - 10, q - 1, 'pit'); } }
    const g = []; for (const dx of [-9, -6, -3, 3, 6, 9]) { const q = floorAt(x + dx, B + 2, B + 14); if (q > 0) g.push(['hollow', x + dx, q]); }
    lair('pit', x, B + 6, g);
    s.gy = gy; s.B = B;
    mark('Lp' + x, 'A HOLE THAT BREATHES', 'cold air, rising', x, gy - 3, 10); small();
    mark('Lq' + x, 'THE COLD CIRCLE', 'they sat close', x, B + 6, 12); small(); return gy;
  }
};
// ---------------- broken doors: another world on home ground ----------------
const DOOR_CHIM = ['.B.B.', '.B,B.', '.B,B.', '.B,B.', '.B,B.', '.B,B.', '.B,B.', '.B,B.', '.B,B.', '.BmB.', 'BBLBB'];
const DOOR_ARCH = ['.III...', 'II.I...', 'I......', 'I......', 'w.....w', 'w.....w', 'w..k.ww', 'fffffff'];   // (the feet are worn through to the back: you walk under it)
// (the stair rises to x + 6 and its rubble runs out to x + 9)
const DOOR_B = {
  furnace(x, s) {
    const gy = flatten(x - 5, x + 5); clearUp(x - 5, x + 5, gy, 12);
    bp(x - 2, gy - 10, DOOR_CHIM, { B: BRICK, ',': [AIR, W_BRICK], m: (tx, ty) => { setT(tx, ty, AIR, W_BRICK); curioPut(tx, ty, 'flue', { g: s.g }); }, L: [LADDER, W_BRICK] });
    for (let tx = x - 4; tx <= x + 4; tx++) for (let y = gy + 13; y <= gy + 18; y++) setT(tx, y, tx === x - 4 || tx === x + 4 || y === gy + 13 || y === gy + 18 ? BRICK : AIR, W_BRICK);
    for (let y = gy + 1; y <= gy + 17; y++) setT(x, y, LADDER, W_BRICK);
    chestAt(x + 2, gy + 17, 'flue'); setT(x - 2, gy + 17, POT); if (reachD(x) < 2500) dyn(x - 3, gy + 15, TORCH);
    mark('Ld' + x, 'A WARM CHIMNEY', 'nothing burns below it', x, gy - 11, 8); small(); return gy;
  },
  frost(x, s) {
    const gy = flatten(x - 4, x + 4); clearUp(x - 4, x + 4, gy, 9);
    bp(x - 3, gy - 7, DOOR_ARCH, { I: ICEBRICK, w: [AIR, W_FROST], f: FROSTSNOW, k: (tx, ty) => curioPut(tx, ty, 'frost', { g: s.g }) });
    mark('Ld' + x, 'A FROZEN ARCH', 'cold in any weather', x, gy - 9, 8); small(); return gy;
  },
  clock(x, s) {
    const gy = flatten(x - 6, x + 6); clearUp(x - 6, x + 6, gy, 6);
    bp(x - 5, gy, ['cCCCCCCCCCc'], { c: COBBLE, C: CUTSTONE }); curioPut(x, gy - 1, 'dial', { g: s.g });
    mark('Ld' + x, 'A STOPPED SUNDIAL', 'the shadow never moves', x, gy - 3, 8); small(); return gy;
  },
  storm(x, s) {
    const gy = flatten(x - 5, x + 5); clearUp(x - 5, x + 5, gy, 8);
    for (let y = gy - 3; y < gy; y++) setT(x, y, COBBLE); for (let dx = -4; dx <= 4; dx++) setT(x + dx, gy, SCORCH); for (let dx = -2; dx <= 2; dx++) setT(x + dx, gy + 1, SCORCH);
    curioPut(x, gy - 4, 'rod', { g: s.g });
    mark('Ld' + x, 'A BURNT ROD', 'struck, and struck again', x, gy - 6, 8); small(); return gy;
  },
  ring(x, s) {
    const gy = flatten(x - 8, x + 8); clearUp(x - 8, x + 8, gy, 10);
    for (let j = 0; j <= 6; j++) for (const tx of [x - 7 + 2 * j, x - 6 + 2 * j]) for (let y = gy - 1 - j; y < gy; y++) setT(tx, y, CUTSTONE);
    setT(x + 6, gy - 7, COBBLE); curioPut(x + 5, gy - 8, 'stair', { g: s.g });
    for (const [dx, h] of [[7, 5], [8, 3], [9, 1]]) for (let y = gy - h; y < gy; y++) setT(x + dx, y, COBBLE);   // (what fell from it, behind)
    mark('Ld' + x, 'A STAIR TO NOTHING', 'it climbs toward the sky', x, gy - 9, 9); small(); return gy;
  }
};
const DOOR_KIND = { flue: 1, frost: 1, dial: 1, rod: 1, stair: 1 };
const DOOR_COL = { furnace: ['#ff7a2a', '#ffd35a', '#e2542b'], frost: ['#c9fff6', '#ffffff', '#8fd0d8'], clock: ['#f0b060', '#ffe0a0', '#c98a2b'], storm: ['#c9a0ff', '#ffffff', '#8ff5e6'], ring: ['#ffd35a', '#fff1a8', '#ffb347'] };
const doorGateX = g => g === 'furnace' ? GATE_X : g === 'frost' ? FROST_X : g === 'clock' ? CLOCK_X : g === 'storm' ? STORMG_X : RING_X;
// (whether a door's gate stands open: with friends, the host's gate; the Furnace Gate's way, the host's embers; a key, your own)
const DOOR_DIM = { frost: 4, clock: 5, storm: 6, ring: 7 }, DOOR_KEY = { frost: 'frost_key', clock: 'hour_key', storm: 'storm_key', ring: 'dawnring' };
const doorOpen = g => { if (g === 'furnace') return gateOpenNow(); const d = DOOR_DIM[g] | 0, hg = hostGate(); return hg ? hg[4].charCodeAt(d - 3) === 49 : !!(G.flags && G.flags['dim' + d]); };
const doorWay = g => g === 'furnace' ? gateEmbers() >= 3 : hasItem(DOOR_KEY[g]);

// ---------------- the objects: one line each in drawCurio, curioGlow, curioLights and curioInteract ----------------
const LORE_K = { lamp: 1, cradle: 1, kneel: 1, dial: 1, rod: 1, stair: 1, flue: 1, frost: 1, seal: 1, coldfire: 1, heat: 1 };
const LORE_SPR = {};
let MURAL_IMG = [];
// whom the kneeling Wardens watch: the next guardian you have not beaten, then outward
function kneelFace(x) {
  const F = G.flags || {}, t = !F.wardenDead ? SHRINE_X : !F.vesperDone ? SHRINE2_X : !F.keeperDead ? FORGE_X : !F.gateOpen ? GATE_X : x + (x < SPAWN_X ? -1 : 1);
  return t < x ? -1 : 1;
}
function loreDraw(w, o, q) {
  const i = o.y * WW + o.x, px = o.x * T, py = o.y * T, k = q.k;
  if (k === 'lamp') { const s = q.st === 2 ? LORE_SPR.lampB : q.st === 0 || lampLitI(i) ? LORE_SPR.lampL : LORE_SPR.lampC; w.drawImage(s, px + (q.st === 2 ? -3 : 0), py - 24); }
  else if (k === 'cradle') { const st = curioUsed(i) && q.st !== 'below' ? 'empty' : q.st; w.drawImage(LORE_SPR['cr_' + st] || LORE_SPR.cr_empty, px - 16, py - 2); }
  else if (k === 'kneel') {
    const f = q.st ? (o.x < SPAWN_X ? 1 : -1) : kneelFace(o.x), s = q.st ? LORE_SPR.kneelF : LORE_SPR.kneel, hw = s.width >> 1;
    if (f > 0) w.drawImage(s, px + 4 - hw, (o.y + 2) * T - 8 - s.height); else { w.save(); w.translate(px + 4, 0); w.scale(-1, 1); w.drawImage(s, -hw, (o.y + 2) * T - 8 - s.height); w.restore(); }
  }
  else if (k === 'dial') { w.drawImage(LORE_SPR.dial, px, py - 8); const d = CLOCK_X < o.x ? -1 : 1; w.globalAlpha = .5; w.fillStyle = '#120d1f'; w.fillRect(d > 0 ? px + 5 : px + 3 - 28, py + 6, 28, 2); w.globalAlpha = 1; }
  else if (k === 'rod') w.drawImage(LORE_SPR.rod, px, py - 16);
  else if (k === 'stair') w.drawImage(LORE_SPR.stair, px, py);
  else if (k === 'flue') w.drawImage(LORE_SPR.flue, px, py);
  else if (k === 'frost') w.drawImage(LORE_SPR.frost, px - 1, py);
  else if (k === 'seal') { if (tileAt(o.x, o.y + 1) === SEALSTONE) w.drawImage(LORE_SPR.seal, px - 2, py + 4); }
  else if (k === 'coldfire') w.drawImage(LORE_SPR.coldfire, px - 3, py + 2);
}
function loreGlow(f, o, q, px, py) {
  const k = q.k, night = G.dn < .5;
  if (k === 'lamp') { if (q.st === 0 || lampLitI(o.y * WW + o.x)) { f.globalAlpha = .45 + .08 * sin(G.time * .2 + o.x); f.fillStyle = '#ffb347'; f.fillRect(px, py - 23, 8, 8); f.globalAlpha = 1; f.fillStyle = '#fff1a8'; f.fillRect(px + 3, py - 20, 2, 2); } return; }
  if (k === 'heat') { if (G.time % 7 === 0) P(px + 2 + frand(4), py + 4, frand(-.1, .1), -.35, 34, fpick(['#ff9a3d', '#ffd35a']), { g: -.002, fr: 1, glow: 1 }); f.globalAlpha = .14 + .06 * sin(G.time * .09); f.fillStyle = '#ff7a2a'; f.fillRect(px - 2, py + 3, 12, 6); f.globalAlpha = 1; return; }
  if (!DOOR_KIND[k]) return;
  const g = q.g, d = doorGateX(g) < o.x ? -1 : 1, C = DOOR_COL[g] || DOOR_COL.ring;
  if (k === 'flue') { f.globalAlpha = .16 + .05 * sin(G.time * .07); f.fillStyle = '#ff7a2a'; f.fillRect(px + 1, py + 2, 6, 5); f.globalAlpha = 1; if (q.feedT > G.time && G.time % 3 === 0) P(px + 4, py, d * frand(.8, 1.6), frand(-1.6, -.8), 90, fpick(C), { g: -.004, fr: .995, glow: 1 }); }
  else if (k === 'rod' && (G.ev && G.ev.id === 'thunder') && G.time % 90 < 5) { f.globalAlpha = .85; f.fillStyle = '#e8e0ff'; let X = px + 4, Y = py - 15; for (let s = 0; s < 9; s++) { const nx = X + d * (4 + (hh(s, G.time / 90 | 0, 7) * 4 | 0)), ny = Y + (hh(s, 3, G.time / 90 | 0) * 7 | 0) - 3; for (let u = 0; u < 4; u++) f.fillRect(round(lerp(X, nx, u / 4)), round(lerp(Y, ny, u / 4)), 1, 1); X = nx; Y = ny; } f.globalAlpha = 1; }
  else if (k === 'stair' && q.arcT > G.time) { const a = min(1, (q.arcT - G.time) / 60) * .55; f.globalAlpha = a; f.strokeStyle = '#ffd35a'; f.lineWidth = 1; f.beginPath(); f.arc(px + d * 150, py - 40, 150, d > 0 ? PI * 1.05 : PI * 1.6, d > 0 ? PI * 1.4 : PI * 1.95); f.stroke(); f.globalAlpha = 1; }
  else if (k === 'frost' && G.time % 23 === 0) P(px + frand(8), py + frand(6), 0, -.15, 50, '#ffffff', { g: -.001, fr: 1, glow: 1 });
  if (night && doorOpen(g)) { f.globalAlpha = .22 + .08 * sin(G.time * .05 + o.x); f.fillStyle = C[0]; f.fillRect(px - 3, py - 3, 14, 12); f.globalAlpha = 1; }
}
function loreLight(o, q) {
  const k = q.k, x = o.x * T + 4, y = o.y * T;
  if (k === 'lamp') { if (q.st === 0 || lampLitI(o.y * WW + o.x)) addLight(x, y - 18, .9, .62, .3); }
  else if (k === 'heat') addLight(x, y + 6, .34, .17, .06);
  else if (k === 'flue') addLight(x, y + 4, .22, .1, .03);
  else if (DOOR_KIND[k] && G.dn < .5 && doorOpen(q.g)) { const c = q.g === 'frost' ? [.2, .32, .36] : q.g === 'clock' ? [.32, .24, .12] : q.g === 'storm' ? [.26, .2, .38] : [.36, .22, .08]; addLight(x, y, c[0], c[1], c[2]); }
}
function loreAct(L, o, q, i, at) {
  const k = q.k;
  if (k === 'lamp') { if (q.st === 1 && !lampLitI(i)) L.push(Object.assign(at, { label: 'light the lamp', act: () => lampAct(i, o) })); }
  else if (k === 'cradle') { if (!curioUsed(i) && q.st !== 'below') L.push(Object.assign(at, { label: q.st === 'empty' ? 'sift the ash' : 'kindle it', act: () => cradleAct(i, o, q) })); }
  else if (k === 'seal') { if (tileAt(o.x, o.y + 1) === SEALSTONE) L.push(Object.assign(at, { label: 'touch it', act: () => sealAct(o) })); }
  else if (DOOR_KIND[k]) L.push(Object.assign(at, { label: k === 'flue' && hasItem('coal') ? 'feed it coal' : 'touch it', act: () => doorAct(o, q) }));
}
// The lamps and the cradles belong to the world, not to whoever touched them: a lit lamp keeps the host's spawns off, so with
// friends the host keeps them. A guest asks ('cu'); the host checks, marks G.curios and tells everyone; the guest who asked pays
// (the torch) or is paid (the ash) when the answer comes. The marks are -1 (the other curios keep a day, never below 0), so the
// host can hand an arriving guest every lamp and cradle in its world (loreCuList, in the welcome).
const LORE_CU = new Map();   // (a guest's asks still waiting: index -> tick asked)
function loreAsk(i, a) {
  const t = LORE_CU.get(i); if (t !== undefined && G.time >= t && G.time - t < 120) return;
  LORE_CU.set(i, G.time); sendAll({ t: 'cu', i, a });
}
function loreMark(i, a, by) {
  if (!G.curios) G.curios = {}; G.curios[i] = -1; G.dirty = true; LORE_CU.delete(i);
  const o = { x: i % WW, y: (i / WW) | 0 }, x = o.x * T + 4, y = o.y * T + 4, mine = by === undefined || by === COOP.me, seen = mine || (G.p && abs(o.x - (G.p.x + 3) / T) < 60);
  if (a === 'lamp') { if (mine && by !== undefined) removeItem('torch', 1); if (seen) { sfx('fire'); burst(x, o.y * T - 19, 16, ['#ffd35a', '#ffb347', '#fff1a8'], 1.6, 40, { glow: 1, g: -.02 }); } }
  else if (a === 'sift') { if (mine) { const l = addItem('cradle_ash', 1); if (l) spawnDrop('cradle_ash', l, x, y - 4); sfx('ui'); } if (seen) burst(x, y, 12, ['#b8b2c0', '#8d8794', '#e6e0f0'], 1, 40, { g: .02 }); }
}
// the host, when a guest asks, or when it did it itself (then it only tells)
function loreCuMsg(P, m, H) {
  const i = m.i, a = m.a; if (!Number.isInteger(i) || (a !== 'lamp' && a !== 'sift' && a !== 'kindle')) return;
  if (!H) { if (!(G.curios && G.curios[i] !== undefined) || m.by === COOP.me) loreMark(i, a === 'kindle' ? '' : a, m.by); return; }
  const q = CURIO_AT.get(i); if (!loreOn() || !q || curioUsed(i)) return;
  if (!(a === 'lamp' ? q.k === 'lamp' && q.st === 1 : a === 'sift' && q.k === 'cradle' && q.st === 'empty')) return;
  loreMark(i, a, P.id); sendAll({ t: 'cu', i, a, by: P.id });
}
function loreTell(i, a) { if (netHost()) sendAll({ t: 'cu', i, a, by: 'h' }); }
// what the host hands an arriving guest, and what the guest does with it
function loreCuList() { const L = []; if (G.curios) for (const k in G.curios) if (G.curios[k] === -1) L.push(+k); return L; }
function loreCuIn(L) { if (!Array.isArray(L)) return; if (!G.curios) G.curios = {}; for (const i of L.slice(0, 4000)) if (Number.isInteger(i)) G.curios[i] = -1; LORE_CU.clear(); }
function lampAct(i, o) {
  if (!hasItem('torch')) { sfx('deny'); return; }
  if (netGuest()) { loreAsk(i, 'lamp'); return; }
  removeItem('torch', 1); loreMark(i, 'lamp'); loreTell(i, 'lamp');
}
function cradleAct(i, o, q) {
  const x = o.x * T + 4, y = o.y * T + 4, give = (id, n) => { const l = addItem(id, n); if (l) spawnDrop(id, l, x, y - 4); };
  if (q.st === 'empty') { if (netGuest()) loreAsk(i, 'sift'); else { loreMark(i, 'sift'); loreTell(i, 'sift'); } return; }
  if (netGuest() || !hasItem('torch')) { sfx('deny'); return; }
  removeItem('torch', 1); if (!G.curios) G.curios = {}; G.curios[i] = -1; G.dirty = true; loreTell(i, 'kindle'); sfx('fire');
  if (q.st === 'sleep' && hh(i, 8261, SEED) < .5) { burst(x, y - 2, 34, ['#ffd35a', '#fff1a8', '#ffb347'], 2.2, 60, { glow: 1, g: -.02 }); give('cradle_ash', 3); give('scroll', 1); sfx('quest', 0); return; }
  burst(x, y, 24, ['#3a2f4a', '#c58cf2', '#8d8794'], 1.8, 40, { g: -.01 });
  for (let n = 0, m = q.st === 'crack' ? 2 : 1; n < m; n++) spawnHollow((o.x + (n ? 3 : -2)) * T + 1, (o.y + 1) * T - 21);
}
function sealAct(o) {
  if (netGuest()) return;
  if (!hasItem('warden_seal')) { sfx('thud'); addShake(2); return; }
  removeItem('warden_seal', 1); setTile(o.x, o.y + 1, LADDER); G.dirty = true; sfx('crack');
  burst(o.x * T + 4, (o.y + 1) * T, 22, ['#8a84a0', '#ffd35a', '#3f3a4c'], 1.8, 40, { g: .05 });
}
function doorAct(o, q) {
  const g = q.g, gx = doorGateX(g), d = gx < o.x ? -1 : 1, way = doorWay(g), C = DOOR_COL[g] || DOOR_COL.ring, n = way ? 80 : 40;
  if (q.k === 'flue' && hasItem('coal')) { removeItem('coal', 1); q.feedT = G.time + 1800; sfx('fire'); }
  if (q.k === 'stair') q.arcT = G.time + 180;
  for (let j = 0; j < n; j++) P(o.x * T + 4 + frand(-8, 8), o.y * T + frand(-14, 6), d * (way ? 1.2 : .6) * frand(.7, 1.3), frand(-.12, .04), 180, fpick(C), { g: 0, fr: 1, glow: 1 });
  if (way) G.way = { x: gx, n: '', k: 'door', t: G.time };
  sfx('chime');
}
// a hollowborn's name shows only once nothing solid stands between it and you: sealed in a barrow, or in the rock, it has none yet.
// (looked at every 8 ticks along a coarse line from head to head; once seen, or once hurt, it keeps its name)
function tagSeen(f) {
  if (!f.hollow || f.tagSeen || !G.p || V3OFF()) return true;
  if (f.hp < f.maxhp) return (f.tagSeen = true);
  if (f.tagT !== undefined && G.time >= f.tagT && G.time - f.tagT < 8) return false;
  f.tagT = G.time;
  const ax = floor((G.p.x + 3) / T), ay = floor((G.p.y + 4) / T), bx = floor((f.x + 3) / T), by = floor((f.y + 4) / T), n = max(abs(bx - ax), abs(by - ay));
  let hit = 0; for (let i = 1; i < n && hit < 2; i++) { const t = tileAt(round(ax + (bx - ax) * i / n), round(ay + (by - ay) * i / n)); if (TP[t].solid && !TP[t].dyn) hit++; }
  return hit < 2 ? (f.tagSeen = true) : false;
}
// the hole that breathes: are you in its shaft or its chamber
function lorePitAt(tx, ty) {
  if (!loreOn()) return false;
  const c = floor(tx / LCELL);
  if (c !== LK_CELL) { LK_CELL = c; LK_PITS.length = 0; for (const a of LORE_A) if (a.kind === 'pit') LK_PITS.push(a); for (let q = c - 1; q <= c + 1; q++) { const s = loreOf(q); if (s && s.kind === 'pit') LK_PITS.push(s); } }
  for (const s of LK_PITS) if (s.gy !== undefined && abs(tx - s.x) <= 11 && ty >= s.gy && ty <= s.B + 12) return s;
  return false;
}
// how much of your own glow you keep here (the hole that breathes halves it)
function loreLightK() { if (!LAND7() || DIM || !G.p || V3OFF()) return 1; return lorePitAt(floor((G.p.x + 3) / T), floor((G.p.y + 10) / T)) ? .5 : 1; }
// once a frame from curioGlow: cold motes rising past you in the pit
function loreFrame() {
  if (!LAND7() || DIM || !G.p || G.time % 5) return; const p = G.p, s = lorePitAt(floor((p.x + 3) / T), floor((p.y + 10) / T)); if (!s) return;
  P((s.x + frand(-2, 3)) * T, p.y + frand(40, 90), frand(-.05, .05), -.55, 140, fpick(['#c9fff6', '#8fd0d8', '#e8f4f8']), { g: -.001, fr: 1, glow: 1 });
}
// once a tick (from tickLairs): the Arc Compass finds the nearest old place you have not found
const LORE_BIG = { arc: 'La', barrow: 'Lb', forge: 'Lf', pit: 'Lp' };
function loreTick() {
  if (G.time % 120 || !G.p || !loreOn() || V3OFF() || !hasItem('arc_compass')) return;
  const ptx = floor((G.p.x + 3) / T); let best = null, bd = 8001; const see = s => { const p = LORE_BIG[s.kind]; if (p && !G.found.has(p + s.x) && abs(s.x - ptx) < bd) { bd = abs(s.x - ptx); best = s; } };
  for (const a of LORE_A) see(a);
  let fresh = 0; for (let k = floor((ptx - 8000) / LCELL); k <= floor((ptx + 8000) / LCELL); k++) { if (!PLC.has('L' + k)) { if (fresh++ > 3) continue; } const s = loreOf(k); if (s) see(s); }
  if (best) G.way = { x: best.x, n: '', k: 'lore', t: G.time }; else if (G.way && G.way.k === 'lore') G.way = null;
}

// ---------------- what they look like (once, at boot, from buildCurioArt) ----------------
function buildLoreArt() {
  const sh = (px, py, v, base, n) => base[(hh(px, py, n + v) * base.length) | 0];
  TEX[RINGSTONE] = genTex((px, py, v) => { if (py % 4 === 3 || px === ((py >> 2) & 1 ? 2 : 6)) return '#2a1c10'; if (py % 4 === 1 && hh(px, v, 8281) > .35) return hh(px, py, 8282 + v) > .5 ? '#ffb347' : '#e2542b'; return sh(px, py, v, ['#6a4a1e', '#7a5624', '#5a3e1a', '#86602a'], 8283); });
  TEX[RIVETSTONE] = genTex((px, py, v) => { const dx = px - 3.5, dy = py - 3.5, r = dx * dx + dy * dy; if (r < 3) return r < 1 ? '#fff1a8' : '#ffd35a'; if (r < 5) return '#3a2a14'; if (py === 7 || px === 0) return '#2a1c10'; return sh(px, py, v, ['#6a4a1e', '#7a5624', '#86602a'], 8284); });
  TEX[SEALSTONE] = genTex((px, py, v) => { const r = hypot(px - 3.5, py - 3.5); if (abs(r - 2.6) < .5 && !(px === 3 && py > 4)) return '#8a84a0'; if (py === 7 || px === 7) return '#24202e'; return sh(px, py, v, ['#3f3a4c', '#4a4458', '#35303f'], 8285); });
  const cv = (w, h, fn) => { const [c, x] = mk(w, h); fn(x, (X, Y, W, H, col) => { x.fillStyle = col; x.fillRect(X, Y, W, H); }); return c; };
  // the lamp posts: lit, cold, and leaning with the lantern gone
  const post = (x, r, glass) => { r(3, 7, 2, 23, '#3a3450'); r(3, 7, 1, 23, '#5f5a69'); r(2, 29, 4, 1, '#3a3450'); r(1, 30, 6, 2, '#2a2636'); r(2, 30, 4, 1, '#5f5a69'); if (glass) { r(1, 0, 6, 1, '#2a2636'); r(0, 1, 8, 1, '#3a3450'); r(1, 2, 6, 5, '#2a2636'); r(2, 3, 4, 3, glass); r(2, 3, 1, 1, '#ffffff'); r(3, 6, 2, 1, '#3a3450'); } };
  LORE_SPR.lampL = cv(8, 32, (x, r) => post(x, r, '#ffd35a'));
  LORE_SPR.lampC = cv(8, 32, (x, r) => post(x, r, '#34384e'));
  { const src = cv(8, 32, (x, r) => { post(x, r, null); r(3, 6, 2, 2, '#2a2636'); r(4, 8, 1, 2, '#5f5a69'); }); LORE_SPR.lampB = cv(14, 32, x => { x.translate(7, 31); x.rotate(-.2); x.drawImage(src, -4, -31); }); }
  // a Waker's cradle: a stone slab with a figure's shape in it
  // the figure lies on its back, head toward the fire: F its shape, the rest plain slab
  const FIG = ['..........FFFFFFFFFFFF..................', '...FFF..FFFFFFFFFFFFFFFFFFFFFFFFFFFF....', '..FFFFFFFFFFFFFFFFFFFFFFFF..............', '...FFF..FFFFFFFFFFFFFFFFFFFFFFFFFFFF....', '..........FFFFFFFFFFFF..................'];
  const slab = (fig, mode) => cv(40, 10, (x, r) => {
    r(0, 2, 40, 8, '#2a2636'); r(1, 2, 38, 7, '#6a6480'); r(1, 2, 38, 1, '#a19baa'); r(1, 8, 38, 1, '#4a4458');
    const F = (X, Y) => Y >= 0 && Y < 5 && X >= 0 && X < 40 && FIG[Y][X] === 'F';
    for (let Y = -1; Y < 6; Y++) for (let X = 0; X < 40; X++) if (!F(X, Y) && (F(X - 1, Y) || F(X + 1, Y) || F(X, Y - 1) || F(X, Y + 1)) && Y + 3 > 2) r(X, 3 + Y, 1, 1, '#3a3450');
    for (let Y = 0; Y < 5; Y++) for (let X = 0; X < 40; X++) if (F(X, Y)) r(X, 3 + Y, 1, 1, fig(X, Y));
    if (mode === 'crack') { for (const [X, Y] of [[12, 2], [13, 3], [13, 4], [14, 5], [14, 6], [15, 7], [15, 8], [27, 3], [28, 4], [27, 5], [28, 6]]) r(X, Y, 1, 1, '#2a2636'); }
    if (mode === 'below') { for (let Y = 2; Y < 10; Y++) x.clearRect(18 + ((Y * 7) % 3) - 1, Y, 5, 1); r(16, 9, 2, 1, '#5f5a69'); r(23, 9, 2, 1, '#5f5a69'); }
  });
  LORE_SPR.cr_empty = slab((X, Y) => Y === 0 || X === 2 ? '#1a1626' : '#2a2636', 'empty');
  LORE_SPR.cr_sleep = slab((X, Y) => Y === 0 ? '#f4f0fa' : (X + Y) % 4 ? '#d6d0dc' : '#b8b2c0', 'sleep');
  LORE_SPR.cr_crack = slab((X, Y) => Y === 0 ? '#d6d0dc' : (X + Y) % 3 ? '#b8b2c0' : '#8d8794', 'crack');
  LORE_SPR.cr_below = slab((X, Y) => Y === 0 || X === 2 ? '#120d1f' : '#2a2636', 'below');
  // a kneeling Warden, sword planted, an empty socket in its chest (and fallen, far out)
  const KP = { a: '#2a2636', b: '#9a94a8', B: '#6a6480', h: '#d6d0dc', o: '#120d1f', s: '#cfd6e0', g: '#c9a44a', G: '#ffd35a', c: '#c9a44a' };
  LORE_SPR.kneel = outlined(spr([
    '........aaa.........', '.......abbba........', '.......abhbba.......', '.......abbbba.......', '........abba........', '......aabbbaa...c...', '.....abhbbbbbaaaca..',
    '....abbbbbbbbbbbca..', '....abbooobbbbbaca..', '....abbooobbbba.ca..', '....abbbobbbba.gGGg.', '....aBbbbbbbba..s...', '....aBbbbbbbba..s...', '....aBbbbbbbbbaas...',
    '....aBbbbbbbbbbbsa..', '....aBbbbbbbbbbbsba.', '....aBbbbba..abbsba.', '....aBbbbba..abbsba.', '....aBbbbba..abbsba.', '....aBbbbba..abbsa..', '...aBbbbbba..abbs...',
    '...aBbbbbba..abbs...', '..aBbbbbbba..abbs...', '.aaBbbbbbba..abbs...', 'abbbbbbbbba..abbs...', 'abbbbbbbbba..abbsa..', 'abbbbbbbbba.abbbsba.', 'aaaaaaaaaaa.aaaaaaa.'], KP));
  LORE_SPR.kneelF = outlined(spr([
    '........................aaa.....', '....................aaaabbbaa...', '..ii..aaaaaaaaaaaaabbbbbbbbba...', '.iiiiabbbbbbbbbbbbbbbbbbhbbbba..', 'iiiiiabbbBbbbbaoobbbbbbbbbbbba..',
    '.iiiiabbbbbbbbbaabbbbbbbbbbbba..', '..ii..abbbbbbbbbbbbbbba.abbba...', '.......aaaaaaaaaaaaaaaa..aaa....', '..iiiiiiiiiiiiiiiiiiiiiii.......'], { a: '#2a2636', b: '#8a8498', B: '#6a6480', h: '#c0bac8', o: '#120d1f', i: '#a8b0bc' }));
  // the doors' pieces
  LORE_SPR.dial = outlined(spr(['......aa', '.....aba', '....abba', '...abbba', '..abbcba', '.abbbbba', 'abbbcbba', 'aaaaaaaa'].concat(['...aa...', '..abba..', '..abba..', '..abba..', '..abba..', '..abba..', '.abbbba.', 'aaaaaaaa']), { a: '#5a4030', b: '#c98a2b', c: '#ffd35a' }));
  LORE_SPR.rod = outlined(spr(['..a.....', '..aa....', '...a....', '...ab...', '...ab...', '..aab...', '...ab...', '...ab..a', '...abaa.', '...ab...', '...ab...', '...ab...', '..aabb..', '...ab...', '...ab...', '...ab...', '...ab...', '...ab...', '..aabb..', '...ab...', '...ab...', '...ab...', '..aabba.', '.aaaaaaa'], { a: '#1e1826', b: '#5a4030' }));
  LORE_SPR.stair = outlined(spr(['........', '.....a..', '....ab..', '....ab..', '...aab..', '...abb..', '..abbba.', 'aaaaaaaa'], { a: '#57516a', b: '#8a8496' }));
  LORE_SPR.flue = spr(['aaaaaaaa', 'a.b.b.ba', 'abbbbbba', 'a.b.b.ba', 'abbbbbba', 'a.b.b.ba', 'aaaaaaaa', '........'], { a: '#2a2636', b: '#4a3a3a' });
  LORE_SPR.frost = outlined(spr(['..........', '.aaaaaaaa.', 'abbbbbbbba', 'abbo.obbba', 'abbbooobba', '.abbbobba.', '..abbbba..', '...aaaa...'], { a: '#62a9bc', b: '#c9fff6', o: '#24405a' }));
  LORE_SPR.seal = spr(['..aaaaaaaa..', '.abbcccbbba.', '.abcb.bcbba.', '..aaaaaaaa..'], { a: '#24202e', b: '#4a4458', c: '#c9a44a' });
  LORE_SPR.coldfire = outlined(spr(['..............', '...a....a.....', '..aba..aba.a..', 'aabbbaabbbaba.', 'abbbbbbbbbbbba', 'cccccccccccccc'], { a: '#2a2636', b: '#120d1f', c: '#8d8794' }));
  LORE_SPR.ash = spr(['.a.aa.', 'aaa.aa'], { a: '#9a94a4' });
  // the painted walls: ochre, rust and ash on old plaster; each fresh and worn
  MURAL_IMG = [];
  for (let m = 0; m < 8; m++) for (const worn of [0, 1]) {
    const [c, x] = mk(72, 32), R = mulberry32(8270 + m), r = (X, Y, W, H, col) => { x.fillStyle = col; x.fillRect(X, Y, W, H); };
    for (let Y = 0; Y < 32; Y++) for (let X = 0; X < 72; X++) { const e = min(X, 71 - X, Y, 31 - Y); if (e < 1 && R() < .5) continue; r(X, Y, 1, 1, R() < .16 ? '#4a3a40' : R() < .5 ? '#3f3038' : '#45353c'); }
    muralPaint(m, r);
    if (worn) { const W = mulberry32(8290 + m); for (let Y = 0; Y < 32; Y += 4) for (let X = 0; X < 72; X += 4) if (W() < .4) x.clearRect(X, Y, 4, 4); }
    MURAL_IMG.push(c);
  }
}
// the eight pictures (each can be read more than one way)
function muralPaint(m, r) {
  const O = '#c9963a', U = '#a3482e', A = '#b8b2c0', K = '#120d1f', L = '#ffd35a';
  const ring = (cx, cy, rx, ry, col, a0 = 0, a1 = TAU, th = 1.2) => { for (let a = a0; a < a1; a += .03) for (let t = 0; t < th; t += .6) r(round(cx + cos(a) * (rx - t)), round(cy + sin(a) * (ry - t)), 1, 1, col); };
  const man = (x, y, col, dir = 1) => { r(x, y, 2, 2, col); r(x - 1, y + 2, 4, 6, col); r(x - 1, y + 8, 1, 5, col); r(x + 2, y + 8, 1, 5, col); r(x + (dir > 0 ? 3 : -2), y + 3, 1, 3, col); };
  if (m === 0) { ring(14, 15, 9, 9, O, 0, TAU, 2); for (const [k, X] of [[0, 34], [1, 46], [2, 58]]) { man(X, 10 + (k & 1), A); r(X + 3, 12 + (k & 1), 2, 2, L); } }
  else if (m === 1) { ring(34, 16, 11, 12, O, PI / 2, PI * 1.5, 2); ring(37, 16, 5, 12, U, -PI / 2, PI / 2, 2); r(40, 9, 5, 3, A); r(44, 7, 1, 3, A); r(42, 7, 1, 2, A); r(41, 12, 3, 2, A); }
  else if (m === 2) { r(42, 20, 14, 3, K); r(46, 23, 5, 6, K); r(30, 3, 4, 4, O); r(28, 7, 8, 9, O); r(35, 4, 2, 7, O); r(33, 1, 7, 3, U); for (let Y = 16; Y < 30; Y++) for (let X = 27; X < 37; X++) if (hh(X, Y, 8277) < .55 - (Y - 16) * .03) r(X, Y, 1, 1, A); }
  else if (m === 3) { for (let a = 0; a < TAU; a += .2) for (let rr = 0; rr < 7; rr += .7) r(round(36 + cos(a) * rr), round(16 + sin(a) * rr), 1, 1, K); for (let k = 0; k < 7; k++) { const a = k * TAU / 7 - PI / 2, X = round(36 + cos(a) * 24) - 2, Y = round(16 + sin(a) * 11) - 3; r(X, Y, 5, 7, O); r(X + 1, Y + 1, 3, 6, k === 3 ? K : U); } }
  else if (m === 4) { r(25, 6, 6, 3, U); r(23, 9, 10, 18, U); r(27, 8, 2, 3, K); r(22, 26, 12, 2, U); for (let X = 42; X < 54; X++) { const h = 10 - abs(X - 48) * 1.4 + (hh(X, 1, 8278) * 3 | 0); r(X, 27 - h, 1, h, K); } r(41, 27, 14, 1, A); }
  else if (m === 5) { r(28, 6, 4, 4, A); r(26, 10, 8, 9, A); r(24, 19, 6, 2, A); r(22, 21, 10, 3, A); r(33, 19, 3, 8, A); r(37, 4, 1, 22, A); r(35, 8, 5, 1, A); r(31, 12, 2, 2, K); for (const [X, Y, s] of [[36, 11, 2], [41, 8, 2], [46, 6, 1], [51, 4, 1], [56, 3, 1]]) r(X, Y, s, s, L); }
  else if (m === 6) { ring(36, 9, 7, 6, O, -PI * .35, PI * 1.35, 2); ring(36, 23, 7, 6, U, PI * .65, PI * 2.35, 2); r(18, 16, 36, 1, A); }
  else { // a stag, a clock, a cloud and a root, each holding a light
    r(8, 14, 8, 5, O); r(15, 10, 3, 5, O); r(15, 6, 1, 4, O); r(17, 6, 1, 4, O); r(13, 5, 3, 1, O); r(18, 5, 3, 1, O); r(9, 19, 1, 6, O); r(14, 19, 1, 6, O); r(19, 9, 2, 2, L);
    ring(30, 15, 6, 6, U, 0, TAU, 1.5); r(30, 11, 1, 4, U); r(30, 15, 3, 1, U); r(37, 14, 2, 2, L);
    r(44, 12, 10, 5, A); r(46, 10, 5, 3, A); r(50, 11, 4, 3, A); r(48, 18, 2, 2, L);
    r(64, 4, 2, 10, U); r(62, 13, 2, 8, U); r(66, 13, 1, 9, U); r(60, 20, 2, 6, U); r(68, 21, 1, 6, U); r(64, 1, 2, 2, L);
  }
}
