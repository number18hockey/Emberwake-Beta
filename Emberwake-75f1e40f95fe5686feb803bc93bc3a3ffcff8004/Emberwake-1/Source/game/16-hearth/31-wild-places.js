// ============================================================
//  THE HEARTH: the old places of the country.
//  Off the roads, away from the camps and the dens, older things stand: a ring of standing stones in the home vale,
//  obelisks with runes cut in them, a hedge-witch's empty hut, a sealed crypt, ruined watchtowers, burned camps, the
//  Ash Choir's ritual clearings, a shrine where the tracks meet, a reliquary that black knights still guard, caches
//  that somebody buried, and the lairs of the three who rule the far country (30-bestiary.js). Each keeps something:
//  a spell, a rune, a page of what happened here.
//    hWildMake    where they stand: made once for each world, after everything else, so the rest is as it always was
//    hWildParts   what each one looks like, made from its seed          HWILD_DO   what can be done at each
//    hWildTick    found as you come near; their keepers come out of the ground (or the dark) when you are close
//  HS.witch.wild[id]: 1 found, 2 its secret is yours. wday[id]: the day its keepers were beaten. lore: the pages found
// ============================================================
const HWILD = { live: {}, parts: new Map(), key: null };
const HWILD_R = { stones: 66, obelisk: 34, hut: 60, crypt: 62, tower: 44, camp: 56, clearing: 70, cross: 40, shrine: 60, cache: 20, lair: 92 };
const HWILD_KEEP = { crypt: 1, clearing: 1, shrine: 1, lair: 1 };   // (kept by somebody, who must be beaten first)
const HWILD_RUNES = ['kaun', 'isa', 'algiz', 'berkana'];           // (the obelisks teach these, in the order they are read)
const HWILD_N = { stones: 'the standing stones', obelisk: 'a rune obelisk', hut: "a hedge-witch's hut", crypt: 'a sealed crypt', tower: 'a ruined watchtower', camp: 'a burned camp', clearing: 'a ritual clearing', cross: 'the crossroads shrine', shrine: 'a reliquary', cache: 'a hidden cache', baron: 'the Hollow Hall', gristle: "Mother Gristle's hut", king: "the Barrow King's crypt" };
const HWILD_THE = { crypt: 'the crypt', clearing: 'the clearing', shrine: 'the reliquary' };
const HWILD_SAY = {
  stones: 'A ring of standing stones. They hum, faintly, as the light goes.', obelisk: 'An obelisk, black, with a rune cut deep into it.',
  hut: "A hedge-witch's hut, and a cauldron by the door. Nobody is home.", crypt: 'A sealed crypt. Something inside it has heard you.',
  tower: 'A ruined watchtower. The stair still holds.', camp: 'A burned camp. Whoever was here is gone.', clearing: 'A ritual clearing, and hooded figures in it.',
  cross: 'A shrine where the tracks meet, with an empty dish in it.', shrine: 'A reliquary behind a broken wall, and knights in black plate before it.', cache: 'Something is buried here, with a wisp to mark it.'
};
const HWILD_SUB = { baron: 'the Hollow Baron keeps it, and rides his bounds after dark', gristle: 'Mother Gristle is at home', king: 'the Barrow King sleeps under it, lightly' };
const hWildName = p => HWILD_N[p.k === 'lair' ? p.boss : p.k];
// the pages of the grimoire's LORE: what the country says about itself, a place at a time
const HLORE = {
  stones: { t: 'THE RING OF EIGHT', d: 'Eight stones stand, and a ninth lies where it fell. The first wardens came here on the longest nights, and something in the stones answered them.' },
  rune1: { t: 'A CUT STONE', d: 'The rune is cut deep and filled with something darker than soot. Whoever cut it meant it to outlast them. It has.' },
  rune2: { t: 'THE SECOND STONE', d: 'Another rune, by the same hand. Under it, smaller: the stones keep what the fire forgets.' },
  rune3: { t: 'THE THIRD STONE', d: 'Names, worn nearly smooth, and runes in a line like a list. Wardens, perhaps. The last name has been cut out.' },
  rune4: { t: 'THE LAST STONE', d: 'The last rune, and under it a drawing: a fire, a ring of stones about it, and the dark held outside the ring.' },
  hut: { t: 'THE HEDGE-WITCH', d: 'Dried roots hang from the rafters. On the table a book lies open at a page on calling things that fly. Its owner has not been home in years.' },
  crypt: { t: 'THE SEALED CRYPT', d: "The names on the door are chiselled out, all but one: a warden's. Under it, in a later hand: he would not stay down." },
  tower: { t: 'THE WATCHTOWER', d: 'A beacon-cup at the top, black with old fire. The wardens watched the borders from here, and lit it when the dark came over them.' },
  tower2: { t: 'THE OTHER TOWER', d: "From the top you can see where the first tower's beacon stands. Fire answered fire across the country once, faster than any rider." },
  camp: { t: 'A BURNED CAMP', d: 'The tents are burned down to their poles, and there are no bodies. The ash has been raked into a ring, and something drawn in it with a stick.' },
  camp2: { t: 'ANOTHER BURNED CAMP', d: 'The same ring raked in the ash, the same mark drawn in it. Whoever does this is not done.' },
  clearing: { t: 'THE ASH CHOIR', d: 'Stakes in a ring, cords between them, a flat stone stained dark. The Ash Choir sings the dark in here, and the singing carries.' },
  cross: { t: 'THE CROSSROADS', d: 'Where the tracks meet, a post with a hollow in it, and a dish in the hollow. Folk say what you leave there is taken by morning, and something given back.' },
  shrine: { t: 'THE RELIQUARY', d: 'A shrine built to keep something holy. The knights who guard it no longer remember why, only that nobody may pass.' },
  cache: { t: 'A HIDDEN CACHE', d: 'Somebody buried this and marked it with nothing but a wisp. They never came back for it.' },
  baron: { t: 'THE HOLLOW HALL', d: 'A burnt hall over a vault. On the wall, the arms of the borderland lords, scratched through. The Baron did not burn with his hall.' },
  gristle: { t: 'THE HUT ON STILTS', d: 'Bones hang in strings from the eaves and knock together in the wind. The door is open. Something inside is humming.' },
  king: { t: "THE BARROW KING'S CRYPT", d: 'Older than every road in the country. The dead in the hills were all laid with their faces turned toward it.' }
};
const HLORE_K = Object.keys(HLORE);
// a page found: into the grimoire, and its first line into the feed. With no grimoire to read it in (28-witch.js HSPELL_ON)
// the whole of it goes to the chronicle, and nothing says so: the small card, with quest popups on, has its first line
function hLoreGive(key) {
  const W = HS && HS.witch, L = HLORE[key]; if (!W || !L || W.lore.includes(key)) return false; W.lore.push(key); G.dirty = true;
  const s = L.d.match(/^[^.!?]*[.!?]/); if (!HSPELL_ON) { hLog(L.d, '#d8c8a0'); if (hMsgToastSoon(HUI.toasts.length)) hToast(L.t, s ? s[0] : L.d, '#e0c890', HWIC.lore); return true; }
  hTold(s ? s[0] : L.d, '#d8c8a0', 'LORE: ' + L.t, 'a page for the grimoire (' + hGrimKey() + ')', '#e0c890', typeof HWIC !== 'undefined' ? HWIC.lore : null); return true;   // (6.1: the page's toast, or its first line as news: one of them)
}

// ---------------- where they stand ----------------
// (10-country.js asks, once the country is made and before what cannot be walked through is worked out. Its own hand
// of chance, so the places, the nodes and the land outside these few clearings are exactly what they were before)
function hWildMake() {
  const C = HC, R = mulberry32((SEED ^ 0x57494c44) | 0), P = C.wild = [], mid = hMid();
  const ok = (x, y, r, road) => {
    if (!hInCountry(x, y, r + 40) || hInTown(x - mid, y) || (abs(x - mid) < 860 && y > -110 - r && y < 430 + r)) return false;
    const o = hTileOf(x, y), lx = x - C.x0, ly = y - C.y0; if (!C.ok[o] || !HK_COST[C.k[o]] || C.k[o] === HK.road || C.k[o] === HK.bridge) return false;
    const rd = hMapAt(C.rd, lx, ly); if (road ? rd < 140 || rd > 215 : rd < 200) return false;   // (by the road, for a shrine at the crossroads; well off it for the rest)
    if (hMapAt(C.wt, lx, ly) < 230) return false;
    for (let i = 0; i < 8; i++) { const a = i * PI / 4, X = x + cos(a) * r * .8, Y = y + sin(a) * r * .6, k = hInCountry(X, Y, 8) ? C.k[hTileOf(X, Y)] : HK.water; if (k === HK.water || k === HK.bridge || (!road && k === HK.road)) return false; }
    for (const s of C.sites) if (hypot(s.x - x, s.y - y) < s.r + r + 50) return false; if (hWallsNear(x, y, r + 30)) return false;
    for (const q of P) if (hypot(q.x - x, q.y - y) < q.r + r + 120) return false;
    for (const n of C.nodes) if (abs(n.x - x) + abs(n.y - y) < r + 16) return false;
    return true;
  };
  const spot = (reg, r, o) => {
    for (let k = 0; k < 160; k++) {
      let x, y; if (o) { const a = R() * TAU, d = o.d0 + R() * (o.d1 - o.d0); x = o.near[0] + cos(a) * d; y = o.near[1] + sin(a) * d * .8; }
      else { x = reg.x + r + 80 + R() * (HREG.w - 2 * r - 160); y = reg.y + r + 70 + R() * (HREG.h - 2 * r - 140); }
      x = round(x); y = round(y); if (hRegAt(x, y) === reg && ok(x, y, r, o && o.road)) return [x, y];   // (the spot as it will be kept is the one looked at: rounded after, it could land on the road beside it)
    }
    return null;
  };
  // (where the roads of a region meet: at its crossroads, or, in a country whose roads wander, where one leaves another)
  const meet = reg => C.cv > 3 ? C.forks.find(f => hRegAt(f[0], f[1]) === reg) : [reg.cx, reg.cy];
  const put = (k, regs, o) => {
    const r = HWILD_R[k];
    for (const reg of regs) { const s = spot(reg, r, o && o.cross ? { near: meet(reg) || [reg.cx, reg.cy], d0: 90, d1: 300, road: 1 } : null); if (!s) continue; const p = Object.assign({ id: P.length, k, reg: reg.id, x: s[0], y: s[1], r, seed: (R() * 1e6) | 0 }, o && o.p); P.push(p); return p; }
    return null;
  };
  const regs = f => hShuffle(C.regs.filter(f), R), home = C.regs.filter(r => r.home), r1 = r => r.ring === 1, r2 = r => r.ring === 2;
  if (C.cv > 1) {
    // a country with a third ring: more of each across the wider land, and the three old lairs out in the far
    // borderlands, the ring past the second (the numbers: BALANCE_CONFIG.world.wild)
    const N = BALANCE_CONFIG.world.wild[C.cv], mid2 = r => r.ring === 1 || r.ring === 2, r3 = r => r.ring >= 3;
    const many = (k, n, f, o) => { const rs = regs(f); for (const reg of rs.slice(0, n)) put(k, [reg].concat(rs), o); };
    put('stones', home.concat(regs(r => r1(r) && (r.bio === 'moor' || r.bio === 'wood'))));
    many('obelisk', N.obelisk, r => !r.home && r.bio !== 'fen');
    many('hut', N.hut, r => mid2(r) && (r.bio === 'fen' || r.bio === 'wood'));
    many('crypt', N.crypt, r => mid2(r) && r.bio !== 'fen');
    many('tower', N.tower, r => mid2(r) && r.bio !== 'fen');
    many('camp', N.camp, r => !r.home && r.bio !== 'ash');
    many('clearing', N.clearing, r => !r.home && (r.bio === 'wood' || r.bio === 'moor'));
    many('cross', N.cross, C.regs.filter(r => r1(r) && meet(r)).length >= N.cross ? r => r1(r) && meet(r) : r1, { cross: 1 });
    { const rs = regs(r => r.ring >= 2 && r.bio !== 'fen').concat(regs(r1)); for (const reg of rs.slice(0, N.shrine)) put('shrine', [reg].concat(rs)); }
    many('cache', N.cache, r => !r.home);
    put('lair', regs(r => r3(r) && r.bio === 'ash').concat(regs(r3)), { p: { boss: 'baron' } });
    put('lair', regs(r => r3(r) && r.bio === 'fen').concat(regs(r3)), { p: { boss: 'gristle' } });
    put('lair', regs(r => r3(r) && r.bio === 'crag').concat(regs(r3)), { p: { boss: 'king' } });
  } else {   // (the first worlds' places, made exactly as they always were)
    put('stones', home.concat(regs(r => r1(r) && (r.bio === 'moor' || r.bio === 'wood'))));
    { const rs = regs(r => !r.home && r.bio !== 'fen'); for (const reg of rs.slice(0, 4)) put('obelisk', [reg].concat(rs)); }
    put('hut', regs(r => r1(r) && (r.bio === 'fen' || r.bio === 'wood')));
    put('crypt', regs(r => r1(r) && r.bio !== 'fen'));
    { const rs = regs(r => r1(r) && r.bio !== 'fen'); for (const reg of rs.slice(0, 2)) put('tower', [reg].concat(rs)); }
    { const rs = regs(r => !r.home && r.bio !== 'ash'); for (const reg of rs.slice(0, 2)) put('camp', [reg].concat(rs)); }
    put('clearing', regs(r => !r.home && (r.bio === 'wood' || r.bio === 'moor')));
    put('cross', regs(r1), { cross: 1 });
    put('shrine', regs(r => r2(r) && r.bio !== 'fen').concat(regs(r1)));
    { const rs = regs(r => !r.home); for (const reg of rs.slice(0, 4)) put('cache', [reg].concat(rs)); }
    put('lair', regs(r => r2(r) && r.bio === 'ash').concat(regs(r2)), { p: { boss: 'baron' } });
    put('lair', regs(r => r2(r) && r.bio === 'fen').concat(regs(r2)), { p: { boss: 'gristle' } });
    put('lair', regs(r => r2(r) && r.bio === 'crag').concat(regs(r2)), { p: { boss: 'king' } });
  }
  // each (but a cache, which is hidden) is a clearing: the wood, the marsh and the rock inside it are open ground
  C.wildG = P.filter(p => p.k !== 'cache');
  for (const p of C.wildG) for (let j = floor((p.y - p.r - C.y0) / 16); j <= floor((p.y + p.r - C.y0) / 16); j++) for (let i = floor((p.x - p.r - C.x0) / 16); i <= floor((p.x + p.r - C.x0) / 16); i++) {
    if (i < 0 || j < 0 || i >= C.tw || j >= C.th) continue; const o = j * C.tw + i, k = C.k[o];
    if ((k === HK.wood || k === HK.marsh || k === HK.rock) && hypot(C.x0 + i * 16 + 8 - p.x, C.y0 + j * 16 + 8 - p.y) < p.r) C.k[o] = HK.grass;
  }
}

// ---------------- what each looks like ----------------
// { list: [{ k, lv, x, y, seed, b: [half width, depth] of what cannot be walked through, flat }], spot: where it is used }
function hWildParts(p) {
  if (HWILD.key !== HC.key) { HWILD.key = HC.key; HWILD.parts.clear(); }
  let Q = HWILD.parts.get(p.id); if (Q) return Q;
  const R = mulberry32((p.seed * 29 + 11) | 0), ri = (a, b) => a + floor(R() * (b - a + 1)), x = p.x, y = p.y, out = [];
  const put = (k, t, ox, oy, o) => { const q = Object.assign({ k, lv: t, x: round(x + ox), y: round(y + oy), seed: ri(0, 96) }, o); out.push(q); return q; };
  const poi = (t, ox, oy, o) => put('poi', t, ox, oy, o), pl = (t, ox, oy, o) => put('place', t, ox, oy, o), wild = (t, ox, oy) => put('wild', t, ox, oy);
  Q = { list: out, spot: [x, y + 8] };
  if (p.k === 'stones') { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU - PI / 2, ox = cos(a) * 46, oy = sin(a) * 31; if (i === 6) poi(1, ox, oy + 3); else pl(4, ox, oy, { b: [4, 3], stone: 1 }); } poi(0, 0, 2, { b: [11, 4] }); Q.spot = [x, y + 12]; }
  else if (p.k === 'obelisk') { poi(2, 0, 0, { b: [5, 3] }); pl(4, -22, 10, { b: [4, 3] }); wild(9, 16, 14); Q.spot = [x, y + 10]; }
  else if (p.k === 'hut') { poi(3, 0, -6, { b: [15, 8] }); poi(4, 26, 12, { b: [5, 3] }); wild(0, -36, -12); wild(10, -26, 18); wild(9, 8, 24); wild(11, 38, -14); Q.spot = [x - 4, y + 6]; Q.pot = [x + 26, y + 16]; }
  else if (p.k === 'crypt') { poi(5, 0, -8, { b: [20, 10] }); pl(4, -32, 4, { b: [4, 3] }); pl(4, 32, 2, { b: [4, 3] }); wild(0, -46, -18); wild(0, 44, -22); poi(17, 16, 20); Q.spot = [x, y + 2]; }
  else if (p.k === 'tower') { poi(6, 0, -2, { b: [10, 6] }); pl(5, 30, 16, { b: [17, 5] }); wild(6, -32, 14); Q.spot = [x, y + 8]; }
  else if (p.k === 'camp') { poi(8, 0, 0, { flat: 1 }); for (let i = 0; i < 3; i++) { const a = PI * (1.15 + .35 * i) + R() * .2; poi(7, cos(a) * 40, sin(a) * 26 - 2); } wild(9, -12, 18); wild(1, 32, 18); Q.spot = [x, y + 4]; }
  else if (p.k === 'clearing') { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .2; poi(9, cos(a) * 46, sin(a) * 31); } poi(10, 0, 0, { b: [10, 3] }); wild(0, -62, -10); wild(0, 60, 14); Q.spot = [x, y + 8]; }
  else if (p.k === 'cross') { poi(11, 0, 0, { b: [3, 2] }); wild(8, -14, 6); wild(8, 12, 9); Q.spot = [x, y + 6]; }
  else if (p.k === 'shrine') { poi(12, 0, -8, { b: [13, 8] }); pl(5, -42, 10, { b: [17, 5] }); pl(4, 32, 14, { b: [4, 3] }); pl(4, -16, 24, { b: [4, 3] }); Q.spot = [x, y + 2]; }
  else if (p.k === 'cache') { poi(13, 0, 0); Q.spot = [x, y + 4]; }
  else if (p.boss === 'baron') { poi(14, 0, -10, { b: [31, 12] }); wild(0, -54, 8); wild(0, 52, -6); wild(1, -22, 28); poi(17, 28, 24); Q.spot = [x, y + 10]; }
  else if (p.boss === 'gristle') { poi(15, 0, -6, { b: [16, 6] }); for (let i = 0; i < 6; i++) wild(11, (i - 2.5) * 22 + ri(-4, 4), 30 + ri(0, 14)); wild(0, -42, -14); wild(0, 46, -8); poi(17, -22, 18); poi(17, 26, 22); Q.spot = [x, y + 8]; }
  else { poi(16, 0, -10, { b: [33, 12] }); for (const s of [-1, 1]) { pl(4, s * 50, 6, { b: [4, 3] }); pl(4, s * 30, 26, { b: [4, 3] }); } wild(0, -70, -12); poi(17, 18, 22); Q.spot = [x, y + 8]; }
  HWILD.parts.set(p.id, Q); return Q;
}
// what cannot be walked through (10-country.js asks, with the town's own and the sites')
function hWildBlocks() { for (const p of HC.wild || []) for (const q of hWildParts(p).list) if (q.b) hBlock(q.x - q.b[0], q.y - q.b[1], q.x + q.b[0], q.y); }
// what stands, for the frame being drawn (14-view.js asks). A cache is not drawn until it is found
function hWildList(list, lights, shine, x0, x1, y0, y1) {
  const W = HS.witch;
  for (const p of HC.wild || []) {
    if (p.x + p.r + 90 < x0 || p.x - p.r - 90 > x1 || p.y + p.r + 60 < y0 || p.y - p.r - 100 > y1) continue;
    if (p.k === 'cache' && !(W && W.wild[p.id])) continue;
    for (const q of hWildParts(p).list) {
      if (q.x < x0 || q.x > x1 || q.y < y0 - 10 || q.y > y1 + 60) continue; const sp = hearthSprite(q.k, q.lv, q.seed);
      if (q.flat) list.push([q.y - 30, 2, () => ctx.drawImage(sp.cv, q.x - sp.ax, q.y - sp.h)]); else list.push([q.y, 0, [q.y, q.x, q.k, q.lv, q.seed]]);
      if (sp.glow.length || sp.fire.length || sp.win.length) shine.push([sp, q.x - sp.ax, q.y - sp.h, 0, 1]);
    }
  }
}
// what gives light after dark (28-witch.js asks, for the night)
function hWildLights(lights, x0, x1, y0, y1) {
  const W = HS.witch; if (!W) return;
  for (const p of HC.wild || []) {
    if (p.x < x0 - 120 || p.x > x1 + 120 || p.y < y0 - 120 || p.y > y1 + 140) continue; const st = W.wild[p.id] | 0;
    if (p.k === 'obelisk') lights.push([p.x, p.y - 20, st >= 2 ? 22 : 34]);
    else if (p.k === 'stones') lights.push([p.x, p.y, st >= 2 ? 44 : 60]);
    else if (p.k === 'hut') { lights.push([p.x + 10, p.y - 12, 40, BALANCE_CONFIG.firelight.lamp]); lights.push([p.x + 26, p.y + 10, 30, BALANCE_CONFIG.firelight.lamp]); }
    else if (p.k === 'tower' && st >= 2) lights.push([p.x, p.y - 52, 74, BALANCE_CONFIG.firelight.lamp]);
    else if (p.k === 'shrine') lights.push([p.x, p.y - 18, 30]);
    else if (p.k === 'clearing') lights.push([p.x, p.y, 34]);
    else if (p.k === 'cache' && st < 2) lights.push([p.x, p.y - 12, 18]);
    else if (p.k === 'lair') lights.push([p.x, p.y - 16, p.boss === 'gristle' ? 44 : 34]);
  }
}
// what shines in its own colour, over the dark (33-witch-air.js asks): a rune on an obelisk, the stones awake at night, a
// lit beacon, the wisp over a cache nobody has dug (and only when you are near enough to see it)
function hWildGlow(c, al) {
  const W = HS.witch; if (!W) return; const t = HU.t, nk = hNightK(), u = HU.cmd, L = TOWN.vl, T = TOWN.vt, Rt = L + TOWN.vw, B = T + TOWN.vh;
  for (const p of HC.wild || []) {
    if (p.x < L - 80 || p.x > Rt + 80 || p.y < T - 80 || p.y > B + 100) continue; const st = W.wild[p.id] | 0;
    if (p.k === 'obelisk') hGlowDot(c, p.x, p.y - 22, 11, '197,140,242', ((st >= 2 ? .25 : .5) + .2 * sin(t * .05 + p.id)) * (.35 + nk));
    else if (p.k === 'stones') { if (nk > .2) for (const q of hWildParts(p).list) if (q.stone) hGlowDot(c, q.x, q.y - 13, 7, '143,216,255', (st >= 2 ? .2 : .45 + .25 * sin(t * .04 + q.x)) * nk); }
    else if (p.k === 'tower' && st >= 2) { hFlame(c, p.x, p.y - 51, 3, .9); hGlowDot(c, p.x, p.y - 54, 16, '255,170,80', .3 + .4 * nk); }
    else if (p.k === 'cache' && st < 2 && nk > .25 && u && hypot(u.x - p.x, u.y - p.y) < 340) { const wx = p.x + sin(t * .021 + p.id) * 5, wy = p.y - 15 + sin(t * .067) * 3; hGlowDot(c, wx, wy, 9, '143,245,200', .55 * nk); c.fillStyle = '#d8fff0'; c.fillRect(round(wx), round(wy), 1, 1); }
    else if (p.k === 'lair' && p.boss === 'king' && st < 2) hGlowDot(c, p.x, p.y - 22, 14, '255,211,90', .3 * (.4 + nk));
  }
}

// ---------------- what can be done at each ----------------
const hWildDone = p => { HS.witch.wild[p.id] = 2; G.dirty = true; };
// what is found there: into your pack, and what it cannot hold straight home
function hWildLoot(p, o) { let i = 0; for (const r in o) { let k = hPackAdd(r, o[r]); if (k < o[r]) k += hAdd(r, o[r] - k); if (k) hPopAt(p.x, p.y - 30 - 9 * i++, '+' + hResN(k, r), HRES_COL[r]); } }
const HWILD_DO = {
  stones: (p, night) => night ? { label: 'wake the stones', hold: 90, act: () => hStonesRite(p) } : { label: 'the stones sleep by day', act: () => hSay('By day they are only stones. Come back after dark.', '#8fd8ff') },
  obelisk: p => ({ label: 'read the rune cut in it', hold: 50, act: () => hObeliskRead(p) }),
  hut: p => ({ label: "take the hedge-witch's grimoire", hold: 45, act: () => { hWildDone(p); hReagAdd('root', 2, p.x, p.y - 30); hLearn('familiar', "out of a hedge-witch's grimoire"); return false; } }),
  crypt: p => ({ label: 'open the sarcophagus', hold: 70, act: () => { hWildDone(p); hWildLoot(p, { relics: 1, ember: 3 }); sfx('rite', 0); hLearn('leech', 'out of a grimoire in the coffin'); return false; } }),
  tower: p => ({ label: 'climb the watchtower', hold: 60, act: () => hTowerClimb(p) }),
  camp: p => ({ label: 'search the ashes', hold: 40, act: () => { hWildDone(p); hWildLoot(p, { iron: 3, food: 4 }); hReagAdd('root', 1, p.x, p.y - 50); hReagAdd('ash', 1, p.x, p.y - 58); sfx('pickup', 0); return false; } }),
  clearing: p => ({ label: "take the Ash Choir's grimoire", hold: 50, act: () => { hWildDone(p); hReagAdd('sigil', 2, p.x, p.y - 30); if (!HSPELL_ON) hWildLoot(p, { iron: 3, ember: 2 }); hLearn('ward', "out of the Ash Choir's grimoire"); return false; } }),
  cross: (p, night) => night ? { label: 'leave three ember in the dish', hold: 60, act: () => hBargain(p) } : { label: 'an empty dish', act: () => hSay('Whatever answers at the crossroads answers after dark, and it will want something left in the dish.', '#c58cf2') },
  shrine: p => ({ label: 'open the reliquary', hold: 70, act: () => { hWildDone(p); hWildLoot(p, { relics: 2, crystal: 1 }); hRuneLearn('sowilo', 'on a plate in the reliquary, bright as the sun'); return false; } }),
  cache: p => ({ label: 'dig up the cache', hold: 50, act: () => hCacheDig(p) })
};
// beaten, or never kept: whether what a place keeps can be had now
const hWildOpen = p => !HWILD_KEEP[p.k] || !!HS.witch.wday[p.id];
// (15-warden.js asks: what the warden could do here)
function hWildNear(put) {
  const c = HU.cmd, W = HS.witch, night = G.dn <= .3; if (!W || !HC.wild) return;
  for (const p of HC.wild) {
    if (abs(p.x - c.x) > p.r + 30 || abs(p.y - c.y) > p.r + 30) continue; const Q = hWildParts(p), st = W.wild[p.id] | 0;
    if (p.k === 'hut' && st && HSPELL_ON) put(Q.pot[0], Q.pot[1], 24, { label: 'brew at the cauldron', ref: 'pot' + p.id, h: 18, act: () => { if (typeof hGrimOpen === 'function') hGrimOpen('brews'); } }, 4);   // (no brewing while the witch's ways are off: 28-witch.js)
    if (!st || st >= 2 || !hWildOpen(p) || !HWILD_DO[p.k]) continue; if (!HSPELL_ON && p.k === 'cross') continue;   // (the crossroads' bargain gave a curse and a rune, which nothing uses now: the dish asks nothing)
    const A = HWILD_DO[p.k](p, night); put(Q.spot[0], Q.spot[1], 30, { label: A.label, ref: 'wild' + p.id + (A.hold ? '' : 'n'), hold: A.hold || 0, h: 26, act: A.act }, -6);
  }
}
// a cauldron in the country: a hedge-witch's, once you have found the hut (29-runes.js asks)
function hWildCauldron(u) { const W = HS.witch; for (const p of HC.wild || []) if (p.k === 'hut' && W.wild[p.id] && hypot(p.x + 26 - u.x, p.y + 14 - u.y) < 60) return true; return false; }
function hStonesRite(p) {
  const W = HS.witch; hWildDone(p); W.max = min(60, W.max + 10); W.ess = hEssMax(); sfx('rite', 0); sfx('shrine', 0); G.flash = max(G.flash, .35); G.flashCol = '143,216,255';
  for (let i = 0; i < 3; i++) hFx('ring', p.x, p.y + 4, { life: 30 + i * 12, r: 40 + i * 24, col: '#8fd8ff' });
  if (!HSPELL_ON) hWildLoot(p, { crystal: 1, ember: 2 });   // (with no spells to give, the stones give up what was left on them)
  if (!hLearn('frost', 'the stones answered')) G.banner = { text: 'THE STONES ANSWER', sub: HSPELL_ON ? 'your essence runs ten deeper' : 'and what was left on them is yours', t: 0 };
  hChron('The stones hum under your hands' + (HSPELL_ON ? '. Your essence runs deeper than it did.' : ', and go quiet. Whoever left these on them is not coming back.'), '#8fd8ff'); return false;   // (6.1: news of its own when a spell's banner came instead: the spell's line was written between)
}
function hObeliskRead(p) {
  const W = HS.witch, k = HWILD_RUNES.find(r => !W.runes.includes(r)); hWildDone(p); W.ess = min(hEssMax(), W.ess + 20); sfx('rite', 0); hFx('ring', p.x, p.y - 4, { life: 26, r: 26, col: '#c58cf2' });
  if (!HSPELL_ON) hWildLoot(p, { ember: 2 });   // (a rune is no use now: what was left at its foot is)
  if (k) hRuneLearn(k, 'read off an old stone'); else hSay('You know every rune these stones teach. The essence in this one is yours.', '#c58cf2'); return false;
}
function hTowerClimb(p) {
  const W = HS.witch, first = !HC.wild.some(q => q.k === 'tower' && q !== p && (W.wild[q.id] | 0) >= 2); hWildDone(p); sfx('fire', 0);
  if (typeof hFogReveal === 'function') hFogReveal(p.x, p.y, 1100);
  for (const R of HC.regs) if (!HS.seen[R.id] && hypot(R.cx - p.x, R.cy - p.y) < 1100) HS.seen[R.id] = 1;   // (and the land you can see from up here goes on your map)
  if (first) hLearn('storm', 'the beacon stones remember the lightning'); else G.banner = { text: 'THE COUNTRY FROM ABOVE', sub: 'the beacon is lit, and the land about it is on your map', t: 0 };
  hChron('From the top you can see a long way. The beacon catches, and burns.', '#ffd35a'); return false;
}
// the bargain: three ember, from your pack or your store, and the crossroads gives back a curse and a rune
function hBargain(p) {
  const S = HS, have = (S.pack.ember | 0) + hStockN('ember'); if (have < 3) { sfx('deny'); hSay('You have not got three ember to leave, in your pack or in your store.', '#ff9a8a'); return false; }
  let n = 3; const a = min(n, S.pack.ember | 0); S.pack.ember -= a; n -= a; S.stock.ember = max(0, S.stock.ember - n); hWildDone(p);
  sfx('hexed', 0); sfx('rite', 0); G.flash = max(G.flash, .3); G.flashCol = '197,140,242'; hFx('ring', p.x, p.y - 2, { life: 30, r: 30, col: '#c58cf2' });
  hLearn('hex', 'a bargain struck at the crossroads'); HBESTS.later.push([HU.t + 220, () => hRuneLearn('thurs', 'the dish is full again, of something cut with a rune')]);
  hSay('The ember is gone from the dish before you have stepped back from it.', '#c58cf2'); return false;
}
function hCacheDig(p) {
  const R = mulberry32(p.seed | 0); hWildDone(p); sfx('pickup', 0); hFx('dust', p.x, p.y - 2, { life: 16 });
  hWildLoot(p, [{ iron: 6, ember: 2 }, { ember: 4, relics: 1 }, { food: 8, iron: 3 }, { crystal: 1, ember: 2 }][floor(R() * 4)]); hReagAdd(HREAG_K[floor(R() * HREAG_K.length)], 2, p.x, p.y - 50);
  hSay('Somebody buried this a long time ago, and never came back for it.', '#8ff5c8'); return false;
}

// ---------------- a tick of them ----------------
function hWildBegin() { HWILD.live = {}; }
// what a place done was to give a moment after (a great one's spell and rune, the bargain's rune) is still owed if the
// world was shut before it came: it comes a little after the world opens again (28-witch.js asks, once the bestiary's
// queue is empty; nothing known already is given twice)
function hWildOwed() {
  const W = HS.witch, L = HBESTS.later; if (!W || !HC.wild) return; let t = HU.t + 90;
  for (const p of HC.wild) {
    if ((W.wild[p.id] | 0) < 2) continue;
    if (p.k === 'lair') { const B = HBOSS[p.boss], n = HCRE[p.boss].n; if (!W.known.includes(B.spell)) L.push([t += 60, () => hLearn(B.spell, 'taken from ' + n)]); if (!W.runes.includes(B.rune)) L.push([t += 120, () => hRuneLearn(B.rune, 'cut into what ' + n + ' wore')]); }
    else if (p.k === 'cross' && !W.runes.includes('thurs')) L.push([t += 120, () => hRuneLearn('thurs', 'the dish is full again, of something cut with a rune')]);
  }
}
function hWildTick() {
  const c = HU.cmd, W = HS.witch, C = HC; if (!c || !C.wild || !W || HU.t % 15 || hCoGuest()) return;   // (a friend's game puts nobody out and finds nothing by itself: the host's does, round every warden. 99-abroad.js)
  let near = 0;
  for (const p of C.wild) if ((p.k === 'stones' || p.k === 'obelisk') && hypot(p.x - c.x, p.y - c.y) < p.r + 70) near = 1;   // (essence fills twice as fast by the old stones)
  hCoEach(w => { if (w.st !== 'down') for (const p of C.wild) if (!W.wild[p.id] && hypot(p.x - w.x, p.y - w.y) < (p.k === 'cache' ? 40 : p.r + 110)) hWildFound(p); });
  HWITCH.near = near || hShrineNear(c); if (HU.t % 30) return;   // (and by the town's runic shrine: 36-buildings.js)
  // the keepers: out when you come near, put away again when you are far off (and never again, once they are beaten)
  for (const p of C.wild) {
    if (!HWILD_KEEP[p.k]) continue; const V = HWILD.live[p.id]; let d = hCoLeast(p.x, p.y);
    if (!V) { if (d < 720 && (W.wild[p.id] | 0) < 2 && !W.wday[p.id]) hWildSpawn(p); continue; }
    let left = 0; for (const u of V.units) if (!u.dead && !u.gone) { left++; d = min(d, hCoLeast(u.x, u.y)); }
    // (beaten first, far off second: the last of them may fall to your soldiers while you wake at home. 17-sites.js hSitesTick)
    if (!left && V.n0) { delete HWILD.live[p.id]; if (p.k !== 'lair' && V.units.some(u => u.dead)) hCoBy(p.x, p.y, () => hWildCleared(p)); continue; }
    if (d > 1250) hWildDespawn(p);
  }
}
function hWildFound(p) {
  const W = HS.witch; W.wild[p.id] = 1; G.dirty = true;
  const n = k => W.lore.filter(q => q.indexOf(k) === 0).length, key = p.k === 'obelisk' ? 'rune' + min(4, n('rune') + 1) : p.k === 'tower' ? (n('tower') ? 'tower2' : 'tower') : p.k === 'camp' ? (n('camp') ? 'camp2' : 'camp') : p.k === 'lair' ? p.boss : p.k;
  if (p.k === 'lair') { G.banner = { text: hWildName(p).toUpperCase(), sub: HWILD_SUB[p.boss], t: 0 }; sfx('roar', 0); } else { hSay(HWILD_SAY[p.k], '#d8c8a0'); sfx('chime', 0); }
  hLoreGive(key);
}
function hWildSpawn(p) {
  const V = HWILD.live[p.id] = { units: [], n0: 0 }, ring = HC.regs[p.reg].ring | 0, sp = hWildParts(p).spot;
  if (p.k === 'crypt') {
    const q = hSquad({ team: 2, brain: hMobMind, ax: sp[0], ay: sp[1] + 22, dir: PI / 2, form: 'loose', see: 240, pace: .8, wb: { post: [sp[0], sp[1] + 22, PI / 2], wake: 130 } });
    for (let i = 0; i < 3 + ring; i++) { const u = hHusk(sp[0] + ((i * 37) % 64) - 32, sp[1] + 18 + ((i * 53) % 24), ring + 1, false); hJoin(q, u); V.units.push(u); }
    if (ring > 1) { const w = hHusk(sp[0], sp[1] + 30, 3, true); q.cap = w; hJoin(q, w); V.units.push(w); } q.cx = sp[0]; q.cy = sp[1] + 22;
  }
  else if (p.k === 'clearing') hCultBand(sp[0], sp[1] + 26, 2 + ring, ring, V.units);
  else if (p.k === 'shrine') hKnights(sp[0], sp[1] + 36, 1 + ring, ring, V.units);
  else if (p.k === 'lair') V.units.push(hBossSpawn(p.boss, sp[0], sp[1] + 28, p.id));
  V.n0 = V.units.length;
}
function hWildDespawn(p) { const V = HWILD.live[p.id]; if (!V) return; for (const u of V.units) if (!u.dead) u.gone = true; delete HWILD.live[p.id]; }
function hWildCleared(p) { HS.witch.wday[p.id] = hTownDay(); G.dirty = true; sfx('quest', 0); G.banner = { text: (HWILD_THE[p.k] || hWildName(p)).toUpperCase() + ' IS QUIET', sub: 'what its keepers kept is yours to take', t: 0 }; }
// the corner map: what you have found, in the colours of what is left there to do (8-panels.js asks)
function hWildMini(dot, P) { const W = HS.witch; if (!W) return; for (const p of HC.wild || []) { const st = W.wild[p.id] | 0; if (st) dot(P(p.x, p.y), st >= 2 ? '#8b8fa3' : p.k === 'lair' ? '#e2483b' : '#c58cf2', p.k === 'lair' ? 3 : 2); } }

// ---------------- the pictures ----------------
// 0 an altar  1 a fallen stone  2 an obelisk  3 a hedge-witch's hut  4 a cauldron  5 a crypt  6 a watchtower  7 a burned
// tent  8 a ring raked in ash  9 a stake  10 a stained altar  11 a wayside shrine  12 a reliquary  13 a cache  14 the
// Hollow Hall  15 a hut on stilts  16 the King's barrow  17 bones
HDRAW.poi = function (K, lv, o) {
  const { rc, px, ri, R } = K, S = HPAL.stone, Wd = HPAL.wood, L = HPAL.leaf, D = HPAL.dirt, A = HPAL.ash, I = HPAL.iron, DK = '#0e0b14';
  const glyph = (gx, gy, col, rows) => { const G = HGLYPH[ri(0, 7)]; for (let j = 0; j < (rows || 5); j++) for (let i = 0; i < 3; i++) if (G[j + (rows ? 1 : 0)][i] === 'x') px(gx + i, gy + j, col); };
  if (lv === 0) { K.begin(24, 13); K.stone(3, 7, 5, 6, S, true); K.stone(16, 7, 5, 6, S, true); K.stone(0, 3, 24, 5, S, true); rc(0, 3, 24, 1, S[5]); K.atop(() => K.sh(0, 7, 24, 1, .3)); for (const gx of [4, 10, 16]) glyph(gx, 4, '#8fd8ff', 3); return; }
  if (lv === 1) { K.begin(24, 9); rc(1, 3, 21, 6, S[3]); rc(2, 2, 19, 1, S[4]); rc(1, 3, 21, 1, S[5]); rc(1, 8, 21, 1, S[1]); rc(21, 4, 2, 4, S[2]); K.atop(() => { for (let k = 0; k < 12; k++) px(ri(2, 20), ri(2, 5), L[ri(2, 4)]); }); K.tuft(0, 8); K.tuft(19, 8); return; }
  if (lv === 2) {
    const h = 36, O = ['#16121c', '#231c2e', '#3a3048', '#5a4a6a']; K.begin(11, h + 2); rc(2, 6, 7, h - 6, O[1]); rc(3, 3, 5, 3, O[1]); rc(4, 1, 3, 2, O[2]); px(5, 0, O[3]); rc(2, 6, 2, h - 6, O[3]); px(3, 3, O[3]); rc(7, 6, 2, h - 6, O[0]); rc(0, h - 1, 11, 3, O[0]); rc(1, h - 1, 9, 1, O[2]);
    glyph(4, 11, '#c58cf2'); for (let k = 0; k < 2; k++) glyph(4, 19 + k * 6, O[0]); K.tuft(0, h + 1); K.tuft(8, h + 1); return;
  }
  if (lv === 3) {
    K.begin(42, 40); K.plank(6, 19, 30, 21, Wd); K.lit(6, 19, 30, 21); K.roof(1, 6, 40, 14, 'thatch', 6); K.stone(28, 0, 5, 9, S); rc(27, 0, 7, 1, S[4]);
    K.door(15, 27, 7, 12, { dark: 1 }); rc(26, 25, 6, 5, HPAL.beam[1]); rc(27, 26, 4, 3, '#1b2a1a'); px(28, 27, '#9bf08a'); o.win.push([27, 26, 4, 3]);
    for (const hx of [8, 11, 35]) { rc(hx, 20, 1, 3, '#6b8f3a'); px(hx, 23, '#c8f07c'); } rc(9, 28, 3, 3, '#e8e3d2'); px(9, 29, DK); px(11, 29, DK); K.atop(() => K.ivy(6, 30, 8, 10)); return;
  }
  if (lv === 4) { K.begin(16, 14); K.line(2, 13, 4, 8, I[2]); K.line(13, 13, 11, 8, I[2]); rc(3, 4, 10, 7, I[1]); rc(2, 5, 12, 5, I[1]); rc(3, 4, 10, 1, I[3]); rc(4, 3, 8, 2, '#3f9a48'); rc(5, 3, 4, 1, '#9bf08a'); px(10, 2, '#9bf08a'); px(7, 1, '#c8f07c'); rc(2, 5, 1, 4, I[3]); rc(4, 11, 8, 2, A[2]); px(7, 12, '#ff8a3d'); px(9, 12, '#ffd35a'); o.fire.push([8, 13, 1]); return; }
  if (lv === 5) {
    K.begin(46, 32); hBlob(K, 23, 27, 22, ['', L[0], L[1], L[2], L[3]], 2.6); K.atop(() => { for (let k = 0; k < 30; k++) px(ri(3, 42), ri(14, 30), L[R() < .5 ? 1 : 3]); });
    K.stone(13, 12, 20, 20, S, true); rc(11, 9, 24, 4, S[4]); rc(11, 9, 24, 1, S[5]); rc(17, 16, 12, 16, S[1]); rc(17, 16, 1, 16, S[2]); rc(28, 16, 1, 16, S[0]); K.line(17, 24, 28, 24, S[0]);
    glyph(13, 17, S[0]); glyph(30, 17, S[0]); K.atop(() => { K.li(13, 12, 2, 20, .1); K.sh(31, 12, 2, 20, .2); }); return;
  }
  if (lv === 6) {
    K.begin(26, 58); K.stone(4, 22, 18, 36, S, true); K.lit(4, 22, 18, 36); let top = 0; for (let x = 4; x < 22; x++) { if (x % 2) top = clamp(top + ri(-2, 2), 0, 5); K.g.clearRect(x, 22, 1, top); }
    rc(1, 15, 24, 3, Wd[3]); rc(1, 15, 24, 1, Wd[5]); rc(1, 17, 24, 1, Wd[1]); K.post(2, 15, 9, Wd, 2); K.post(22, 15, 9, Wd, 2); rc(2, 7, 23, 1, Wd[2]); for (const sx of [2, 23]) rc(sx, 18, 1, 5, Wd[1]);
    rc(9, 9, 8, 6, I[2]); rc(9, 9, 8, 1, I[4]); rc(10, 8, 6, 1, A[1]); rc(12, 15, 2, 7, I[1]); rc(10, 44, 6, 14, DK); rc(11, 42, 4, 2, DK); rc(12, 30, 2, 5, DK); K.atop(() => K.ivy(4, 34, 8, 22)); hRock(K, 0, 57, 7, 4); return;
  }
  if (lv === 7) { K.begin(26, 20); K.line(4, 19, 13, 1, A[1], 2); K.line(22, 19, 13, 1, A[2], 2); K.line(13, 1, 13, 19, A[0]); rc(5, 12, 6, 7, '#2a2018'); rc(15, 9, 5, 4, '#4e4435'); px(16, 12, '#2a2018'); rc(3, 18, 20, 2, A[1]); for (let k = 0; k < 8; k++) px(ri(3, 22), ri(15, 19), A[ri(2, 4)]); px(9, 17, '#ff6a2a'); return; }
  if (lv === 8) {
    K.begin(32, 14); for (let y = 0; y < 14; y++) for (let x = 0; x < 32; x++) { const d = ((x - 15.5) / 15.5) ** 2 + ((y - 6.5) / 6.5) ** 2; if (d < 1 && d > .7) px(x, y, A[R() < .5 ? 2 : 3]); else if (d <= .7 && R() < .5) px(x, y, A[1]); }
    for (let a = 0; a < TAU; a += .3) px(round(16 + cos(a) * 5), round(7 + sin(a) * 2.4), '#8a3a2a'); K.line(9, 7, 23, 7, '#8a3a2a'); px(16, 4, '#8a3a2a'); px(16, 10, '#8a3a2a'); return;
  }
  if (lv === 9) { K.begin(8, 20); rc(3, 3, 2, 17, Wd[2]); rc(3, 3, 1, 17, Wd[4]); px(3, 2, Wd[3]); px(4, 1, Wd[4]); K.line(0, 6, 3, 7, '#c9b998'); K.line(5, 7, 7, 6, '#c9b998'); rc(4, 9, 3, 3, '#e8e3d2'); px(5, 10, DK); px(5, 12, '#c9b998'); return; }
  if (lv === 10) { K.begin(22, 11); K.stone(1, 4, 20, 7, S, true); rc(1, 4, 20, 1, S[5]); rc(6, 4, 8, 1, '#5c1f22'); rc(8, 5, 5, 2, '#5c1f22'); px(14, 6, '#4a1418'); for (const cx of [2, 19]) { rc(cx, 1, 1, 3, '#e8e3d2'); px(cx, 0, '#ffd35a'); o.glow.push([cx + 1, 1, 4, 'lamp']); } return; }
  if (lv === 11) { K.begin(18, 30); K.post(8, 29, 26, Wd, 3); rc(4, 2, 11, 2, Wd[3]); rc(3, 1, 13, 1, Wd[4]); rc(6, 5, 7, 7, DK); rc(7, 10, 5, 2, I[3]); px(9, 9, '#ffd35a'); K.line(10, 16, 17, 14, Wd[2], 2); rc(14, 13, 3, 3, Wd[4]); for (let k = 0; k < 4; k++) px(ri(0, 17), ri(25, 29), L[3]); return; }
  if (lv === 12) { K.begin(30, 36); K.stone(3, 14, 24, 22, S, true); K.lit(3, 14, 24, 22); K.roof(0, 6, 30, 9, 'slate', 4); rc(14, 0, 2, 7, S[4]); rc(12, 2, 6, 2, S[4]); rc(10, 22, 10, 14, '#b8860b'); rc(11, 23, 8, 13, '#ffd35a'); rc(14, 23, 2, 13, '#b8860b'); px(12, 29, I[1]); px(17, 29, I[1]); o.glow.push([15, 28, 12, 'lamp']); K.atop(() => K.ivy(3, 18, 6, 14)); return; }
  if (lv === 13) { K.begin(12, 7); hBlob(K, 6, 5, 5, ['', D[1], D[2], D[3], D[4]], 2.2); rc(8, 0, 2, 5, S[3]); px(8, 0, S[5]); K.tuft(0, 6); return; }
  if (lv === 14) {
    K.begin(66, 46); K.stone(2, 16, 62, 30, S, true); let top = ri(0, 4); for (let x = 2; x < 64; x++) { if (x % 3 === 0) top = clamp(top + ri(-4, 4), 0, 14); K.g.clearRect(x, 16, 1, top); }
    K.atop(() => { for (let k = 0; k < 60; k++) px(ri(2, 63), ri(16, 45), A[ri(0, 2)]); K.sh(2, 16, 62, 30, .15); });
    K.line(8, 44, 22, 4, A[0], 2); K.line(58, 44, 46, 8, A[1], 2); K.line(30, 6, 44, 2, A[0], 2);
    rc(24, 30, 18, 16, DK); rc(25, 31, 16, 14, I[1]); rc(25, 31, 16, 1, I[3]); K.line(33, 31, 33, 45, I[0]); px(32, 38, '#ff6a2a'); px(34, 38, '#ff6a2a'); o.glow.push([33, 38, 10, 'coal']);
    rc(48, 22, 7, 8, '#5c2c24'); rc(49, 23, 5, 6, '#7a3d30'); K.line(47, 21, 56, 31, '#c9b998'); return;
  }
  if (lv === 15) {
    K.begin(42, 52); for (const sx of [7, 17, 25, 34]) { rc(sx, 30, 2, 22, Wd[1]); rc(sx, 30, 1, 22, Wd[3]); } K.line(8, 50, 26, 34, Wd[1]); K.line(34, 50, 18, 34, Wd[0]);
    K.plank(4, 16, 34, 15, ['#1b1410', '#2a1e18', '#3b2b21', '#4d392b', '#5f4836', '#6e5640']); K.roof(0, 3, 42, 14, 'thatch', 7);
    K.door(17, 20, 7, 11, { dark: 1, keep: 1 }); rc(28, 20, 5, 4, '#16121c'); rc(29, 21, 3, 2, '#c8f07c'); o.win.push([29, 21, 3, 2]);
    for (const bx of [3, 9, 32, 38]) { for (let y = 17; y < 26; y += 3) px(bx, y, '#e8e3d2'); px(bx, 26, '#c9c3b0'); }
    rc(19, 32, 1, 20, Wd[3]); rc(23, 32, 1, 20, Wd[3]); for (let y = 34; y < 52; y += 4) rc(19, y, 5, 1, Wd[4]); o.glow.push([30, 22, 10, 'lamp']); return;
  }
  if (lv === 16) {
    K.begin(72, 38); hBlob(K, 36, 33, 34, ['', '#2a3a26', '#34482e', '#3f5636', '#4f6a42'], 2.4); K.atop(() => { for (let k = 0; k < 50; k++) px(ri(4, 67), ri(14, 37), R() < .5 ? '#2a3a26' : '#5a7a4a'); });
    K.stone(24, 14, 24, 24, S, true); rc(22, 11, 28, 4, S[4]); rc(22, 11, 28, 1, S[5]); rc(29, 19, 14, 19, '#3d2a10'); rc(30, 20, 12, 18, '#8a6420'); rc(30, 20, 12, 1, '#c9a040'); K.line(36, 20, 36, 37, '#5c4010'); px(34, 28, '#ffd35a'); px(38, 28, '#ffd35a');
    rc(31, 5, 10, 3, '#b8860b'); px(31, 3, '#ffd35a'); px(31, 4, '#b8860b'); px(36, 2, '#ffd35a'); rc(36, 3, 1, 2, '#b8860b'); px(40, 3, '#ffd35a'); px(40, 4, '#b8860b'); o.glow.push([36, 28, 12, 'lamp']); return;
  }
  K.begin(14, 7); const B = ['#8d8778', '#c9c3b0', '#e8e3d2']; rc(1, 4, 12, 3, B[0]); K.line(2, 4, 11, 2, B[1]); K.line(3, 2, 10, 5, B[1]); rc(5, 0, 4, 3, B[2]); px(6, 1, DK); px(8, 1, DK); px(12, 3, B[2]); px(1, 3, B[2]);
};
