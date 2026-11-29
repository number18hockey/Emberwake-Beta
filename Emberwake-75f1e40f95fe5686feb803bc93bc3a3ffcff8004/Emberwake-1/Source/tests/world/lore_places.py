# The old places on the road (v3, land 7 home ground): where they go, what they leave alone, and what stays done.
#   1. placement is pure: the same lists twice in one page, and again in a fresh page
#   2. a land-6 world has no lore, its structOf and bigOf are the old ones, and its land still matches land_hashes.json
#   3. streaming +-3500 on seeds 4242 and 777: no page errors, the right kinds in each band, every lamp and place in the span
#      built, and chunk finish within +15% of the same seed's land 6
#   4. a relit lamp and an opened seal survive a save and reload; a lit lamp makes the 12 columns round it safe
#   5. RECIPES 0-575 keep their out, and the two appended recipes are the torch and the Arc Compass
#   6. neither relic is in brPool() (checked once the weapons part has defined them)
#   7. a lit lamp keeps creatures off: spawnTick0 makes nothing within 12 columns of one (a cold lamp does not, until a torch
#      relights it), and an Ashstalker by a lit lamp flees
#   9. Sealed Stone stands through a pick and blast charges, and a plant on it stays; a plant on ring stone comes loose when it is dug
#   8. one First Hammer and one Warden's Oath a world: only the hammer's forge (hammerForgeX: the anchor's, else the grid forge
#      nearest home) has 'forgevault', only the lord's barrow 'barrowlord'; 120 seeds all have one of each
#   and: about 37 places, 13 doors and 60 lamps a world (+-30%); one barrowlord a world; the garrisons moved out; the finds
#  10. on seeds 4242 and 777: each anchor barrow is walked into from the side facing home and climbed out of again; the Fallen
#      Arc's broken end leaves no open crack under the ground; a barrow's hollowborn have no name through the ground and have one
#      face to face; with friends the host keeps the lamps (a guest's ask spends and lights nothing until the host answers, the
#      host lights it for everyone, and an arriving guest is handed it; a guest's broken doors glow from the host's open
#      gates, not its own flags); the Buried Warden's blows on a geared player past 6000
#      stay near a third of their health
import asyncio, json, os, sys, time
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(HERE), 'helpers')); sys.path.insert(0, HERE)
from playwright.async_api import async_playwright
from where import GAME_URL, CHROME
import old_lands_hold as OLH

INIT = "window.EW_BROKERS = ['ws://127.0.0.1:1/mqtt'];"
SPAN = 3500
FAILS = []
def check(ok, what):
    print(('  ok   ' if ok else '  FAIL ') + what)
    if not ok: FAILS.append(what)

async def page(b):
    ctx = await b.new_context(viewport={'width': 640, 'height': 360}); await ctx.add_init_script(INIT)
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append('PAGEERROR: ' + str(e)))
    await pg.goto(GAME_URL); await pg.wait_for_timeout(500)
    return ctx, pg, errs

# a world as startWorld(null) makes one (land given), formed nowhere yet
MAKE = """((seed, land) => {
  ACCOUNT.active = { id: 'test', name: 'TEST', skin: 0, hat: 0 }; SAVE.list = readLocalIndex();
  Object.assign(WORLD, { id: 'lore' + seed + '_' + land, name: 'Lore', seed, size: 1, shape: 0, mode: 0, arena: false });
  WORLD.fork = 0; WORLD.land = land; WORLD.legacy = {}; WORLD.gates = null; WORLD.known = null;
  netLeave(); WORLD.guest = false; SEED = WORLD.seed; initEndless(); fixLeadTexts(); freshSession(); WORLD.legacy = {}; PLC.clear(); return WORLD.land; })"""
# everything placement says, as plain data
LISTS = """(() => { const g = []; for (let k = floor((X0 - 30000) / 360); k <= floor((X0 + 30000) / 360); k++) { const s = loreOf(k); if (s) { const x0 = k * 360 + 40 + floor(hh(k, 8201, SEED) * 280); g.push([s.kind, s.x, lband(x0)]); } }
  return { anchors: LORE_A.map(a => [a.kind, a.x, a.lord || 0]), doors: LORE_D.map(d => [d.g, d.x]), grid: g, lamps: lampList().map(l => [l.x, l.st]) }; })()"""
# form +-span outward from home, timing every chunk's finish (in all, and each chunk's own in per)
STREAM = """((span) => { PLC.clear(); const f0 = finishChunk, per = {}; let ms = 0, n = 0; finishChunk = cx => { if (CST[cx] >= 2) return; const t = performance.now(); f0(cx); const d = performance.now() - t; ms += d; per[cx] = d; n++; };
  try { streamTo(SPAWN_X * T, true); const c0 = floor((SPAWN_X - span) / CW), c1 = floor((SPAWN_X + span) / CW), pc = floor(SPAWN_X / CW);
    for (let r = 0; r <= max(pc - c0, c1 - pc); r++) for (const k of [pc - r, pc + r]) if (k >= c0 && k <= c1) readyChunk(k); } finally { finishChunk = f0; }
  const kinds = {}; for (const [i, q] of CURIO_AT) if (LORE_K[q.k]) { const x = i % WW; if (abs(x - SPAWN_X) <= span) { const key = q.k + (q.st !== undefined ? ':' + q.st : ''); kinds[key] = (kinds[key] || 0) + 1; } }
  return { ms, n, per, kinds, marks: LANDMARKS.filter(l => /^L/.test(l.id)).length }; })"""
SEAL = """(async () => { localStorage.clear(); ACCOUNT.active = { id: 'test', name: 'TEST', skin: 0, hat: 0 }; SAVE.list = readLocalIndex();
  Object.assign(WORLD, { id: 'seal', name: 'S', seed: 4242, size: 1, shape: 0, mode: 0, arena: false }); G.skin = 0; startWorld(null);
  for (let i = 0; i < 60 && G.state !== 'intro' && G.state !== 'play'; i++) await new Promise(r => setTimeout(r, 100)); if (G.state === 'intro') beginPlay(true);
  const fg = LORE_A.find(a => a.kind === 'forge'), x = fg.x; streamTo(x * T, true); const p = G.p; p.x = p.px = x * T; p.y = p.py = (heights[x] - 4) * T; snapCam();
  let sx = -1, sy = -1, rx = -1, ry = -1; for (let dx = -20; dx <= 20 && sx < 0; dx++) for (let y = heights[x] - 6; y < heights[x] + 12; y++) if (tileAt(x + dx, y) === SEALSTONE && tileAt(x + dx, y - 1) !== SEALSTONE) { sx = x + dx; sy = y; break; }
  for (let dx = -20; dx <= 20 && rx < 0; dx++) for (let y = heights[x] - 6; y < heights[x] + 12; y++) if (tileAt(x + dx, y) === RINGSTONE && !solidAt(x + dx, y - 1)) { rx = x + dx; ry = y; break; }
  const out = { seal: [sx, sy], ring: [rx, ry], errs: [] };
  const pick = { kind: 'pick', tier: 6, power: 30, eff: 1, cd: 10, name: 'pick' };
  try { const o = { n: 0, broke: 0, hard: 0, wrong: 0, mat: 0, direct: sy * WW + sx, by: p }; crater(sx * T + 4, sy * T + 4, 0, 1, pick, 3, o); out.sealPick = tileAt(sx, sy) === SEALSTONE; } catch (e) { out.errs.push('pick ' + e); }
  try { for (let k = 0; k < 4; k++) blast(sx * T + 4, sy * T - 4, 13); out.sealBlast = tileAt(sx, sy) === SEALSTONE; } catch (e) { out.errs.push('blast ' + e); }
  // a fern on the ring stone of the mould, and the stone dug from under it
  const img = plantPic(mk(8, 8)[0], [['fiber', 1, 1]], '#6fae7a');
  out.hasPic = !!img;
  if (img && rx > 0) { const q = fgOn(img, rx, ry - 0 , {}); const n0 = G.drops ? G.drops.length : 0; out.rootedBefore = fgRooted(q);
    try { breakAt(rx, ry, { tool: pick, by: p }); } catch (e) { out.errs.push('break ' + e); }
    out.ringGone = tileAt(rx, ry) !== RINGSTONE; out.fernLoose = !!q.gone; }
  // a fern on sealstone stays put after blasts
  if (img && sx > 0) { const q = fgOn(img, sx, sy, {}); try { blast(sx * T + 4, sy * T - 4, 13); } catch (e) { out.errs.push('blast2 ' + e); } out.sealFernStays = !q.gone && fgRooted(q); }
  return out; })()"""
LAMPS = """(async () => {
  localStorage.clear(); ACCOUNT.active = { id: 'test', name: 'TEST', skin: 0, hat: 0 }; SAVE.list = readLocalIndex();
  Object.assign(WORLD, { id: 'lorelamp', name: 'Lore', seed: 4242, size: 1, shape: 0, mode: 0, arena: false }); G.skin = 0; startWorld(null);
  for (let i = 0; i < 60 && G.state !== 'intro' && G.state !== 'play'; i++) await new Promise(r => setTimeout(r, 100)); if (G.state === 'intro') beginPlay(true);
  G.manual = true; G.cine = null; G.dialog = null; SETTINGS.diff = 'normal'; G.devT = 1e9;
  const go = x => { streamTo(x * T, true); const p = G.p; p.x = p.px = x * T + 1; p.y = p.py = (heights[x] - 3) * T; while (boxHits(p.x, p.y, p.w, p.h)) { p.y -= T; p.py = p.y; } p.vx = p.vy = 0; snapCam(); };
  const night = () => { G.clock = .8; updateSun(); G.time = max(G.time, 5000); };
  const edge = ceil(VS.vw / T / 2) + 4, L = lampList();
  // the player stands edge+11 columns beside the lamp, so every spot on that side the spawner can pick lies within 11 of it
  const births = (lx, N) => { const ptx = lx + edge + 11; go(ptx); night(); const near = [], all = [];
    for (let i = 0; i < N; i++) {
      G.enemies.length = 0; G.fighters = G.fighters.filter(f => f === G.p); G.amb = null; G.ambT = 1e12; G.spawnT = 0; G.spawnK = G.time; G.boss = null; G.duel = null; G.dialog = null; G.cine = null;
      spawnTick0();
      for (const e of G.enemies) { const x = floor((e.x + e.w / 2) / T); all.push(x); if (abs(x - lx) <= 12) near.push(e.type + '@' + (x - lx)); }
      for (const f of G.fighters) if (f !== G.p) { const x = floor((f.x + 3) / T); all.push(x); if (abs(x - lx) <= 12) near.push('hollow@' + (x - lx)); }
    }
    G.enemies.length = 0; G.fighters = G.fighters.filter(f => f === G.p); return { near: near.length, nearOf: near.slice(0, 4), born: all.length, lampSide: all.filter(x => x < ptx).length }; };
  const lit = L.find(l => l.st === 0 && l.x > SPAWN_X && reachD(l.x) > 320 && reachD(l.x) < 900 - edge - 12);
  const cold = L.find(l => l.st === 1 && l.x > SPAWN_X && reachD(l.x) < 1800);
  const out = { edge, lit: lit && reachD(lit.x), cold: cold && reachD(cold.x) };
  out.atLit = births(lit.x, 300);
  out.atCold = births(cold.x, 300);
  go(cold.x); const li = LAMPI.get(cold.x); addItem('torch', 1); lampAct(li, { x: li % WW, y: (li / WW) | 0 }); out.relit = lampSafe(cold.x);
  out.atRelit = births(cold.x, 300);
  // the stalker: it creeps up on you while your back is turned, and flees a lit lamp
  const stalk = (lx, side) => { const p = G.p, sx = lx + 2; go(sx + side * 20); night(); G.enemies.length = 0; G.fighters = G.fighters.filter(f => f === p); G.spawnT = 1e9; G.amb = null; G.ambT = 1e12;
    inv.fill(null); G.sel = 0; p.face = side; p.hp = p.maxhp; const e = spawnMob('stalker', sx, heights[sx]); const st = [];
    for (let i = 0; i < 40; i++) { p.face = side; tick(); st.push(e.state); }
    G.enemies.length = 0; return { flee: st.filter(s => s === 'flee').length, last: st[st.length - 1], first: st.slice(0, 3) }; };
  const dark = L.find(l => l.st === 2 && l.x > SPAWN_X);
  out.stalkLit = stalk(lit.x, 1); out.stalkRelit = stalk(cold.x, 1); out.stalkDark = stalk(dark.x + 40, 1);
  return out; })()"""
FIXES = """(async (seed) => {
  localStorage.clear(); ACCOUNT.active = { id: 'test', name: 'TEST', skin: 0, hat: 0 }; SAVE.list = readLocalIndex();
  Object.assign(WORLD, { id: 'lorefix' + seed, name: 'Lore', seed, size: 1, shape: 0, mode: 0, arena: false }); G.skin = 0; startWorld(null);
  for (let i = 0; i < 60 && G.state !== 'intro' && G.state !== 'play'; i++) await new Promise(r => setTimeout(r, 100)); if (G.state === 'intro') beginPlay(true);
  G.manual = true; G.cine = null; G.dialog = null; SETTINGS.diff = 'normal'; G.devT = 1e9; G.clock = .45;
  const p = G.p, out = { seed, barrows: [] }, ARCSTONES = new Set([RINGSTONE, RIVETSTONE, COBBLE, BEAM, RUSTCHAIN]), KS = ['KeyA', 'KeyD', 'KeyW', 'Space'];
  const calm = () => { for (const L of LAIRS.values()) G.lairs.add(L.id); G.enemies.length = 0; G.fighters = G.fighters.filter(f => f === p); G.spawnT = 1e9; G.says.length = 0; G.sayCur = null; G.cine = null; G.dialog = null; p.hp = p.maxhp; };
  const put = (tx, feet) => { streamTo(tx * T, true); p.x = p.px = tx * T + 1; p.y = p.py = feet * T - p.h - .01; p.vx = p.vy = 0; while (boxHits(p.x, p.y, p.w, p.h)) { p.y -= T; p.py = p.y; } snapCam(); };
  // hold keys for up to n ticks until done(); a stuck walker jumps
  const walk = (n, ks, done) => { let last = p.x, still = 0, jt = 0; for (let t = 0; t < n; t++) { for (const k of KS) keys[k] = false; for (const k of ks()) keys[k] = true;
      if (abs(p.x - last) < .05 && p.onGround) { if (++still > 10) { pressed.KeyW = true; jt = 20; still = 0; } } else still = 0; if (jt > 0) { jt--; keys.KeyW = true; }
      last = p.x; calm(); tick(); if (done()) { for (const k of KS) keys[k] = false; return t; } }
    for (const k of KS) keys[k] = false; return -1; };
  const fx = () => floor((p.x + 3) / T), feet = () => (p.y + p.h) / T;
  // 1. the barrows can be walked into from the side facing home, and climbed out of again
  for (const a of LORE_A.filter(a => a.kind === 'barrow')) {
    const X = a.x, s = X < SPAWN_X ? 1 : -1, toward = s > 0 ? 'KeyA' : 'KeyD', away = s > 0 ? 'KeyD' : 'KeyA'; streamTo(X * T, true); const gy = heights[X + 22 * s];
    put(X + 26 * s, gy); const tin = walk(1500, () => [toward], () => feet() > gy + 6.5 && abs(fx() - X) <= 17);
    put(X, gy + 13); const t1 = walk(600, () => [away], () => fx() === X + 9 * s);
    const t2 = walk(600, () => ['KeyW'], () => feet() < gy + 5);
    const t3 = walk(900, () => [away, 'KeyW'], () => (fx() - X) * s >= 21 && feet() <= gy + .5);
    out.barrows.push({ x: X - X0, in: tin, out: [t1, t2, t3] });
  }
  // 2. the Fallen Arc's broken end leaves no open crack under the ground (the chest pocket is shut in earth)
  out.arcs = []; const arcs = LORE_A.filter(a => a.kind === 'arc').map(a => a.x);
  for (let k = floor((X0 - 12000) / LCELL); k <= floor((X0 + 12000) / LCELL); k++) { const s = loreOf(k); if (s && s.kind === 'arc') arcs.push(s.x); }
  // (every stone of the ring's broken end under the ground's top is earth again, if it is not still ring stone; only the chest's pocket is open)
  for (const X of arcs.slice(0, 5)) { streamTo(X * T, true); const gy = heights[X], cy = gy + 10; let holes = 0;
    for (let dx = 13; dx <= 21; dx++) { let g = max(3, heights[X + dx] - 26); while (g < gy + 6 && (!solidAt(X + dx, g) || ARCSTONES.has(tileAt(X + dx, g)))) g++; for (let y = g; y <= gy + 6; y++) { const r = round(hypot(dx, y - cy)); if (r >= 17 && r <= 20 && !(dx >= 18 && dx <= 20 && y >= gy + 4 && y <= gy + 5) && !solidAt(X + dx, y)) holes++; } }
    out.arcs.push([X - X0, holes]); }
  // 3. a barrow's hollowborn have no name over them through the ground, and have one face to face
  { const a = LORE_A.find(a => a.kind === 'barrow' && a.lord), X = a.x, s = X < SPAWN_X ? 1 : -1; streamTo(X * T, true); const gy = heights[X + 22 * s];
    G.lairs.clear(); for (const L of LAIRS.values()) { L.act = false; L.list = []; } G.enemies.length = 0; G.fighters = [p];
    put(X - 30 * s, heights[X - 30 * s]); for (let t = 0; t < 60; t++) { G.spawnT = 1e9; tick(); }
    const H = G.fighters.filter(f => f !== p && f.lair); out.tagsAbove = [H.length, H.filter(f => tagSeen(f)).length];
    put(X, gy + 13); G.time += 8; out.tagsInside = [H.length, H.filter(f => tagSeen(f)).length];
    G.fighters = [p]; G.lairs.clear(); for (const L of LAIRS.values()) { L.act = false; L.list = []; } }
  // 4. with friends the host keeps the lamps and cradles: a guest's ask spends and lights nothing until the host answers
  { const cold = lampList().find(l => l.st === 1); put(cold.x + 2, heights[cold.x + 2]); const li = LAMPI.get(cold.x), o = { x: li % WW, y: (li / WW) | 0 };
    try {
      COOP.role = 'guest'; COOP.me = 'g1'; addItem('torch', 2); const n0 = countItem('torch');
      lampAct(li, o); out.guestAsk = [countItem('torch') === n0, lampLitI(li)];
      loreCuMsg({ id: 'h' }, { t: 'cu', i: li, a: 'lamp', by: 'g1' }, false); out.guestAnswered = [countItem('torch') === n0 - 1, lampLitI(li), lampSafe(cold.x)];
      delete G.curios[li]; COOP.role = 'host'; COOP.me = ''; const n1 = countItem('torch');
      loreCuMsg({ id: 'g2' }, { t: 'cu', i: li, a: 'lamp' }, true); out.hostLights = [lampLitI(li), lampSafe(cold.x), countItem('torch') === n1, loreCuList().includes(li)];
      loreCuMsg({ id: 'g2' }, { t: 'cu', i: li - WW, a: 'lamp' }, true); out.hostRefuses = !lampLitI(li - WW);
      const list = loreCuList(); G.curios = {}; COOP.role = 'guest'; COOP.me = 'g3'; loreCuIn(list); out.arrives = [lampLitI(li), lampSafe(cold.x)];
    } finally { COOP.role = null; COOP.me = ''; } }
  // 4b. with friends a broken door glows from the host's gates, not the guest's own: the gate state carries which gates are open
  { const GK = ['furnace', 'frost', 'clock', 'storm', 'ring'], FK = ['gateOpen', 'dim4', 'dim5', 'dim6', 'dim7', 'dbl', 'e2', 'e3'], keep = FK.map(k => G.flags[k]);
    const doors = () => GK.map(g => doorOpen(g) ? 1 : 0).join('') + (doorWay('furnace') ? 'w' : '-');
    try {
      for (const k of FK) delete G.flags[k]; Object.assign(G.flags, { gateOpen: 1, dim4: 1, dim6: 1, dbl: 1, e2: 1, e3: 1 });
      const hs = JSON.parse(JSON.stringify(gateState())); out.doorsHost = doors();
      for (const k of FK) delete G.flags[k]; G.flags.dim7 = 1; COOP.role = 'guest'; COOP.hg = cleanGateState(hs); out.doorsGuest = doors();
      COOP.hg = cleanGateState(hs.slice(0, 4)); out.doorsOldHost = doors();
    } finally { COOP.role = null; COOP.hg = null; FK.forEach((k, j) => { if (keep[j] === undefined) delete G.flags[k]; else G.flags[k] = keep[j]; }); } }
  // 5. the Buried Warden out past 6000: its maul's base is .36 against a hollowborn's .5, and its blows on a geared player stay near a third
  { const x = X0 + 7000; streamTo(x * T, true); calm(); G.fighters = [p];
    for (const sl of GEAR_SLOTS) { const id = Object.keys(IT).find(k => IT[k].type === 'armor' && IT[k].mat === 'steel' && IT[k].slot === sl); G.gear[sl] = id ? { id, n: 1 } : null; } GEAR_C = null;
    G.flags.tyrantDead = true; p.maxhp = 100 + bonusHP(); put(x, heights[x]);
    const hz = lairHollow('hollow', x + 3, heights[x + 3]), w = lairHollow('barrowlord', x + 3, heights[x + 3]); out.wardenK = +(w.dmgMul / hz.dmgMul).toFixed(3); hz.gone = true; hz.dead = true; G.fighters = G.fighters.filter(f => !f.gone); w.lair = 0;
    const blows = []; let last = p.maxhp; p.hp = last;
    for (let t = 0; t < 2400 && !w.dead; t++) { G.spawnT = 1e9; p.dodgeCd = 999; if (G.hitstop > 0) { G.hitstop--; tickParts(); } else tick();
      if (p.dead) { blows.push(last); p.dead = false; p.state = 'normal'; } else if (p.hp < last) blows.push(last - p.hp);
      p.hp = last = p.maxhp; p.x = p.px = x * T + 1; p.vx = 0; }
    blows.sort((a, b) => b - a); out.wardenBlows = [blows.length, +(blows[0] / p.maxhp).toFixed(3), blows[blows.length >> 1] || 0];
    w.gone = true; w.dead = true; G.fighters = [p]; for (const sl of GEAR_SLOTS) G.gear[sl] = null; GEAR_C = null; }
  return out; })"""
RELICS = """(() => { ACCOUNT.active = { id: 'test', name: 'TEST', skin: 0, hat: 0 }; SAVE.list = readLocalIndex(); const out = {};
  for (const seed of [4242, 777, 86]) {
    Object.assign(WORLD, { id: 'r' + seed, name: 'R', seed, size: 1, shape: 0, mode: 0, arena: false }); WORLD.fork = 0; WORLD.land = 7; WORLD.legacy = {}; WORLD.gates = null; WORLD.known = null;
    netLeave(); WORLD.guest = false; SEED = seed; initEndless(); freshSession(); PLC.clear();
    const span = 14000, at = [hammerForgeX()].filter(x => x); for (const a of LORE_A) if ((a.kind === 'forge' || a.kind === 'barrow') && abs(a.x - X0) <= span) at.push(a.x);
    for (let k = floor((X0 - span) / 360); k <= floor((X0 + span) / 360); k++) { const s = loreOf(k); if (s && (s.kind === 'forge' || s.kind === 'barrow')) at.push(s.x); }
    streamTo(SPAWN_X * T, true); for (const x of at) for (let c = floor((x - 40) / CW); c <= floor((x + 40) / CW); c++) readyChunk(c);
    const r = { places: at.length, hf: hammerForgeX(), anchorForge: (LORE_A.find(a => a.kind === 'forge') || {}).x || null, vault: 0, vault2: 0, lord: 0, lord2: 0, hammers: 0, oaths: 0, oathAt: null, lordAnchor: null };
    const sA = LORE_A.find(a => a.kind === 'barrow' && a.lord); r.lordAnchor = sA ? sA.x : null;
    for (const [i, key] of LOOT) { const b = key.split('+')[0], x = i % WW; if (b === 'forgevault') r.vault++; if (b === 'forgevault2') r.vault2++; if (b === 'barrowlord') r.lord++; if (b === 'barrowlord2') r.lord2++;
      const it = fillLoot(i, key).filter(Boolean); if (it.some(q => q.id === 'first_hammer')) r.hammers++; if (it.some(q => q.id === 'warden_oath')) { r.oaths++; r.oathAt = x; } }
    out[seed] = r; }
  return out; })()"""
SEEDS = """(() => { ACCOUNT.active = { id: 'test', name: 'TEST', skin: 0, hat: 0 }; SAVE.list = readLocalIndex(); const r = { noHammer: [], lords: {} };
  for (let seed = 1; seed <= 120; seed++) {
    Object.assign(WORLD, { id: 'p' + seed, name: 'P', seed, size: 1, shape: 0, mode: 0, arena: false }); WORLD.fork = 0; WORLD.land = 7; WORLD.legacy = {}; WORLD.gates = null; WORLD.known = null;
    netLeave(); WORLD.guest = false; SEED = seed; initEndless(); PLC.clear(); loreAnchors();
    if (!hammerForgeX()) r.noHammer.push(seed); const l = LORE_A.filter(a => a.kind === 'barrow' && a.lord).length; r.lords[l] = (r.lords[l] || 0) + 1; }
  return r; })()"""
LGRID = [['cradle', 'kneel'], ['cradle', 'kneel', 'mural'], ['cradle', 'kneel', 'mural', 'arc', 'barrow'], ['cradle', 'mural', 'arc', 'barrow', 'forge', 'pit']]

async def world_checks(b, seed):
    print('seed %d' % seed)
    ctx, pg, errs = await page(b)
    land = await pg.evaluate(MAKE + '(%d, 7)' % seed); check(land == 7, 'a world made as today is land 7')
    A = await pg.evaluate(LISTS)
    await pg.evaluate("PLC.clear(); loreAnchors();"); B = await pg.evaluate(LISTS)
    check(A == B, 'placement worked out twice in one page is the same')
    ctx2, pg2, errs2 = await page(b); await pg2.evaluate(MAKE + '(%d, 7)' % seed); C = await pg2.evaluate(LISTS); await ctx2.close()
    check(A == C, 'and the same in a fresh page')
    nplaces = len(A['grid']) + len(A['anchors'])
    print('       %d anchors %s, %d doors, %d grid places, %d lamps' % (len(A['anchors']), [a[0] for a in A['anchors']], len(A['doors']), len(A['grid']), len(A['lamps'])))
    check(26 <= nplaces <= 48, 'about 37 places in +-30000 (got %d)' % nplaces)
    check(9 <= len(A['doors']) <= 17, 'about 13 broken doors (got %d)' % len(A['doors']))
    check(42 <= len(A['lamps']) <= 78, 'about 60 lamps (got %d)' % len(A['lamps']))
    check(sum(1 for a in A['anchors'] if a[0] == 'barrow' and a[2]) == 1, 'one barrowlord a world')
    bad = [g for g in A['grid'] if g[0] not in LGRID[g[2]]]
    check(not bad, 'every grid place is a kind its band allows %s' % (bad[:3] or ''))
    lamps_ok = all((st == 0) == (abs(x - 32768) < 1000) and (st == 2) == (abs(x - 32768) >= 2000) and abs(x - 32768) <= 3421 for x, st in A['lamps'])
    check(lamps_ok, 'lamps lit under 1000, cold under 2000, broken to 3400, none past')
    xs = sorted([a[1] for a in A['anchors']] + [d[1] for d in A['doors']] + [g[1] for g in A['grid']])
    check(all(xs[i + 1] - xs[i] > 30 for i in range(len(xs) - 1)), 'no two old places overlap')
    G = await pg.evaluate("""(() => { const r = { near: [], deep: 999999, nest: 999999, hamFar: 0, castles: 0, forts: 0, nearest: 999999 };
      for (let k = floor((X0 - 30000) / bigW()); k <= floor((X0 + 30000) / bigW()); k++) { const s = bigOf(k); if (!s) continue; const d = abs(s.x - X0);
        if (d < 1500 && ['fort', 'castle', 'pyramid', 'temple'].includes(s.kind)) r.near.push(s.kind); if (d >= 4000 && s.kind === 'hamlet') r.hamFar++;
        if (['fort', 'castle', 'pyramid', 'temple'].includes(s.kind)) { r.nearest = min(r.nearest, d); if (s.kind === 'castle') r.castles++; if (s.kind === 'fort') r.forts++; } }
      for (let k = floor((X0 - 30000) / DEEPW); k <= floor((X0 + 30000) / DEEPW); k++) { const s = deepOf(k); if (s) r.deep = min(r.deep, abs(s.x - X0)); }
      for (let k = floor((X0 - 30000) / CAMPW); k <= floor((X0 + 30000) / CAMPW); k++) { const s = campOf(k); if (s && s.kind === 'nest') r.nest = min(r.nest, abs(s.x - X0)); }
      return r; })()""")
    print('       strongholds: %d forts, %d castles, nearest %d; nearest Halls %d, nest %d' % (G['forts'], G['castles'], G['nearest'], G['deep'], G['nest']))
    check(not G['near'] and G['hamFar'] == 0 and G['deep'] >= 700 and G['nest'] >= 600, 'garrisons stand far out: none under 1500, no empty hamlet past 4000, Halls past 700, nests past 600')
    # streaming: land 7, then the same seed as land 6 in a fresh page
    S7 = await pg.evaluate(STREAM + '(%d)' % SPAN)
    print('       land 7 formed +-%d: %d chunks finished in %.0f ms; built %s' % (SPAN, S7['n'], S7['ms'], json.dumps(S7['kinds'], sort_keys=True)))
    inspan = lambda x: abs(x - 32768) <= SPAN - 40
    want = sum(1 for x, st in A['lamps'] if inspan(x)); got = sum(v for k, v in S7['kinds'].items() if k.startswith('lamp'))
    check(got >= want, 'every lamp in the span is built (%d of %d)' % (got, want))
    wantp = sum(1 for g in A['grid'] if inspan(g[1]) and g[0] in ('cradle', 'kneel')) ; gotp = sum(v for k, v in S7['kinds'].items() if k.startswith('cradle') or k.startswith('kneel'))
    check(gotp >= wantp, 'every cradle and Warden in the span is built (%d of %d)' % (gotp, wantp))
    wantd = sum(1 for d in A['doors'] if inspan(d[1])); gotd = sum(v for k, v in S7['kinds'].items() if k.split(':')[0] in ('flue', 'frost', 'dial', 'rod', 'stair'))
    check(gotd >= wantd, 'every broken door in the span is built (%d of %d)' % (gotd, wantd))
    ctx6, pg6, errs6 = await page(b); await pg6.evaluate(MAKE + '(%d, 6)' % seed)
    L6 = await pg6.evaluate(LISTS)
    check(not L6['anchors'] and not L6['doors'] and not L6['grid'] and not L6['lamps'], 'a land-6 world has no old places, doors or lamps')
    O6 = await pg6.evaluate("""(() => { let bad = 0; for (let k = floor((X0 - 30000) / bigW()); k <= floor((X0 + 30000) / bigW()); k++) { const s = bigOf(k); if (!s) continue; const kinds = BKINDS3[biomeE(s.x)]; if (s.kind !== kinds[floor(hh(k, 1102, SEED) * kinds.length)]) bad++; }
      for (let k = floor((X0 - 30000) / 150); k <= floor((X0 + 30000) / 150); k++) { const s = structOf(k); if (s && hh(k, 801, SEED) > .74) bad++; if (s && s.kind === 'camp' && SKINDS2[biomeE(s.x)][floor(hh(k, 803, SEED) * SKINDS2[biomeE(s.x)].length)] === 'den') bad++; }
      for (let k = floor((X0 - 30000) / DEEPW); k <= floor((X0 + 30000) / DEEPW); k++) { const s = deepOf(k); if (s && abs(s.x - X0) < 700) return { bad, oldNear: 1 }; } return { bad, oldNear: 0 }; })()""")
    check(O6['bad'] == 0, 'land 6 keeps its old structOf and bigOf choices')
    S6 = await pg6.evaluate(STREAM + '(%d)' % SPAN)
    check(not S6['kinds'] and S6['marks'] == 0, 'nothing of it is built in land 6')
    print('       land 6 formed +-%d: %d chunks finished in %.0f ms' % (SPAN, S6['n'], S6['ms']))
    # the time: five rounds, land 7 and land 6 by turns in a fresh page; each chunk's least time over the five (the one other work
    # on the machine disturbed least), and the mean of those. (The least of the five rounds' means was taken before: one burst of
    # other work in each round of a land moved it by 30%, and it failed 4 runs in 15 on a busy machine with the lands equal.)
    # A measure over +15% is taken once more, in a new page, and the lower of the two counts: a land 7 that is truly slower is
    # slower both times, while a long spell of other work on the machine (once 17%, against 0.90-1.03 in 29 other measures)
    # seldom falls on both.
    errsT = []
    async def timed():
        ctxT, pgT, eT = await page(b); least = {7: {}, 6: {}}
        for r in range(5):
            for land in ((7, 6) if r % 2 == 0 else (6, 7)):
                await pgT.evaluate(MAKE + '(%d, %d)' % (seed, land)); S = await pgT.evaluate(STREAM + '(%d)' % SPAN)
                for cx, d in S['per'].items(): least[land][cx] = min(least[land].get(cx, d), d)
        await ctxT.close(); errsT.extend(eT); med = lambda L: sum(L.values()) / max(1, len(L))
        k = med(least[7]) / med(least[6])
        print('       a chunk finishes in %.2f ms (land 7) and %.2f ms (land 6), each chunk at its least of 5: land 7 / land 6 = %.2f' % (med(least[7]), med(least[6]), k))
        return k
    k = await timed()
    if k > 1.15: k = min(k, await timed())
    check(k <= 1.15, 'chunk finish in land 7 within +15%% of land 6 (%.0f%%)' % ((k - 1) * 100))
    check(not errs and not errs6 and not errsT, 'no page errors %s' % (errs + errs6 + errsT)[:3])
    await ctx6.close(); await ctx.close()

async def main():
    t0 = time.time()
    async with async_playwright() as pw:
        b = await pw.chromium.launch(headless=True, args=['--no-sandbox'], **CHROME)
        for seed in (4242, 777): await world_checks(b, seed)
        print('save and reload')
        ctx, pg, errs = await page(b)
        r = await pg.evaluate("""(async () => {
          localStorage.clear(); ACCOUNT.active = { id: 'test', name: 'TEST', skin: 0, hat: 0 }; SAVE.list = readLocalIndex();
          Object.assign(WORLD, { id: 'lorereload', name: 'Lore', seed: 4242, size: 1, shape: 0, mode: 0, arena: false }); G.skin = 0; startWorld(null);
          for (let i = 0; i < 60 && G.state !== 'intro' && G.state !== 'play'; i++) await new Promise(r => setTimeout(r, 100)); if (G.state === 'intro') beginPlay(true);
          const go = x => { streamTo(x * T, true); const p = G.p; p.x = p.px = x * T + 1; p.y = p.py = (heights[x] - 3) * T; snapCam(); };
          const find = (k, f) => { for (const [i, q] of CURIO_AT) if (q.k === k && f(i % WW, q)) return [i, q]; return null; };
          const out = { land: WORLD.land };
          const L = lampList(), cold = L.find(l => l.st === 1), lit = L.find(l => l.st === 0);
          out.litSafe = [lampSafe(lit.x + 12), lampSafe(lit.x - 12), lampSafe(lit.x + 40)];
          go(cold.x); const [li] = find('lamp', x => x === cold.x); out.coldBefore = lampSafe(cold.x + 5);
          addItem('torch', 1); lampAct(li, { x: li % WW, y: (li / WW) | 0 }); out.coldAfter = [lampSafe(cold.x + 5), lampSafe(cold.x - 12), lampSafe(cold.x + 30)];
          out.lightSafe = typeof lightSafe === 'function' ? lightSafe(cold.x + 5) : 'not on this branch';
          const fg = LORE_A.find(a => a.kind === 'forge'); go(fg.x); const sl = find('seal', x => abs(x - fg.x) < 20); const so = { x: sl[0] % WW, y: (sl[0] / WW) | 0 };
          out.sealBefore = tileAt(so.x, so.y + 1) === SEALSTONE; sealAct(so); out.sealNoKey = tileAt(so.x, so.y + 1) === SEALSTONE;
          addItem('warden_seal', 1); sealAct(so); out.sealOpen = tileAt(so.x, so.y + 1) === LADDER;
          saveWorld(true); const id = WORLD.id, meta = JSON.parse(localStorage.getItem(profileKey('index'))).find(m => m.id === id);
          quitToTitle(); await new Promise(r => setTimeout(r, 200)); await openWorld(meta); await new Promise(r => setTimeout(r, 400)); if (G.state === 'intro') beginPlay(false);
          out.landAfter = WORLD.land; go(cold.x); out.reloadLamp = [lampSafe(cold.x + 5), lampLitI(LAMPI.get(cold.x))];
          go(fg.x); out.reloadSeal = tileAt(so.x, so.y + 1) === LADDER;
          // the Arc Compass points at the nearest old place not yet found; the Unmade Key is worn
          addItem('arc_compass', 1); G.time = 1200; G.way = null; loreTick(); out.way = G.way && G.way.k;
          trinkFit(); G.trink[0] = 'unmade_key'; BOON_C = null; out.unmade = boonHas('unmade'); G.trink[0] = 'cold_coal'; BOON_C = null; out.coldcoal = boonHas('coldcoal');
          return out; })()""")
        print('      ', json.dumps(r))
        check(r['litSafe'] == [True, True, False], 'a lit lamp makes 12 columns either side safe, and no further')
        check(r['coldBefore'] is False and r['coldAfter'] == [True, True, False], 'a cold lamp is not safe until a torch relights it')
        check(r['sealBefore'] and r['sealNoKey'] and r['sealOpen'], "the forge's hatch holds without a Warden's Seal and opens with one")
        check(r['landAfter'] == 7 and r['reloadLamp'] == [True, True] and r['reloadSeal'], 'the relit lamp and the opened seal survive a reload')
        check(r['way'] == 'lore', 'the Arc Compass points at an old place')
        check(r['unmade'] and r['coldcoal'], 'the Unmade Key and Cold Coal are worn with their marks')
        check(not errs, 'no page errors %s' % errs[:3])
        await ctx.close()
        print('recipes, finds and relics')
        ctx, pg, errs = await page(b)
        rec = await pg.evaluate(OLH.RECIPES)
        gold = json.load(open(OLH.GOLD))['recipes']
        check(rec['fp'] == gold['fp576'] and rec['n'] >= 578, 'RECIPES 0-575 keep their out (%d recipes)' % rec['n'])
        F = await pg.evaluate("""(() => { const at = out => RECIPES.findIndex((r, i) => i >= 576 && r.out === out), t = at('torch'), c = at('arc_compass');
          return { t, c, tn: t >= 0 && JSON.stringify(RECIPES[t].need), cn: c >= 0 && JSON.stringify(RECIPES[c].need), ts: t >= 0 && RECIPES[t].st, cs: c >= 0 && RECIPES[c].st,
            items: ['cradle_ash', 'ring_rivet', 'warden_seal', 'arc_compass', 'unmade_key', 'cold_coal'].filter(id => !IT[id]),
            loot: ['cradle_old', 'flue', 'arc', 'barrow', 'barrowlord', 'barrowlord2', 'coldforge', 'forgevault', 'forgevault2', 'pit'].filter(k => !LOOT_T[k]),
            lootIds: Object.values(LOOT_T).flat().filter(e => e && !IT[e[0]]).map(e => e[0]).filter((v, i, a) => a.indexOf(v) === i),
            relics: ['warden_oath', 'first_hammer'].filter(id => IT[id]), inPool: (() => { try { return brPool().flat().filter(w => /warden_oath|first_hammer/.test(typeof w === 'string' ? w : w && w.id)); } catch (e) { return ['ERR ' + e]; } })() }; })()""")
        print('      ', json.dumps(F))
        check(F['t'] == 576 and F['tn'] == '{"stick":2,"cradle_ash":1}' and F['ts'] == 'hand', 'recipe 576 is six torches from two sticks and a cradle ash, by hand')
        check(F['c'] == 577 and F['cn'] == '{"ring_rivet":3,"sunstone":1,"compass":1}' and F['cs'] == 'jewel', 'recipe 577 is the Arc Compass')
        check(not F['items'] and not F['loot'], 'the six finds and ten loot tables exist')
        if F['relics']: check(not F['inPool'], 'neither relic is in brPool()')
        else: print('  --   the relics (warden_oath, first_hammer) are the weapons part\'s; not on this branch, brPool check waits for the merge')
        check(not errs, 'no page errors %s' % errs[:3])
        await ctx.close()
        print('lamps keep creatures off')
        ctx, pg, errs = await page(b)
        r = await pg.evaluate(LAMPS); print('      ', json.dumps(r))
        check(r['atLit']['born'] > 50 and r['atLit']['near'] == 0, 'nothing is born within 12 columns of a lit lamp (%d born about, %d by it)' % (r['atLit']['born'], r['atLit']['near']))
        check(r['atCold']['near'] > 10, 'by a cold lamp they are (%d)' % r['atCold']['near'])
        check(r['relit'] and r['atRelit']['born'] > 50 and r['atRelit']['near'] == 0, 'and not once a torch has relit it (%d)' % r['atRelit']['near'])
        check(r['stalkLit']['flee'] >= 30 and r['stalkRelit']['flee'] >= 30 and r['stalkDark']['flee'] == 0, 'an Ashstalker by a lit lamp flees; away from one it creeps')
        check(not errs, 'no page errors %s' % errs[:3])
        await ctx.close()
        print('doors, cracks, names, friends and the Buried Warden')
        ctx, pg, errs = await page(b)
        for seed in (4242, 777):
            r = await pg.evaluate(FIXES + '(%d)' % seed); print('      ', json.dumps(r))
            for q in r['barrows']:
                check(q['in'] >= 0 and q['out'][0] >= 0 and q['out'][2] >= 0, 'seed %d: the barrow at %d is walked into from the side facing home, and climbed out of by the ivy' % (seed, q['x']))
            check(r['arcs'] and all(a[1] == 0 for a in r['arcs']), 'seed %d: no Fallen Arc leaves an open crack under the ground (%s)' % (seed, r['arcs']))
            check(r['tagsAbove'][0] >= 5 and r['tagsAbove'][1] == 0 and r['tagsInside'] == [r['tagsAbove'][0]] * 2, "seed %d: a barrow's guards have no name through the ground, and have one inside (%s %s)" % (seed, r['tagsAbove'], r['tagsInside']))
            check(r['guestAsk'] == [True, False] and r['guestAnswered'] == [True, True, True], "seed %d: a guest's torch is spent and its lamp lit only when the host answers" % seed)
            check(r['hostLights'] == [True, True, True, True] and r['hostRefuses'] and r['arrives'] == [True, True], 'seed %d: the host lights it for everyone, refuses what is not a cold lamp, and hands it to a guest who arrives' % seed)
            check(r['doorsHost'] == '11010w' and r['doorsGuest'] == '11010w' and r['doorsOldHost'] == '10000w',
                  "seed %d: with friends the broken doors glow from the host's open gates, not the guest's own (host %s, guest %s, a host from before %s)" % (seed, r['doorsHost'], r['doorsGuest'], r['doorsOldHost']))
            check(r['wardenK'] <= .75 and r['wardenBlows'][0] >= 20 and r['wardenBlows'][1] <= .5 and r['wardenBlows'][2] <= 12,
                  'seed %d: the Buried Warden past 6000 hits a geared player for about a third at most (base x%.2f of a hollowborn; %d blows, worst %.2f of max hp, median %d)' % (seed, r['wardenK'], r['wardenBlows'][0], r['wardenBlows'][1], r['wardenBlows'][2]))
        check(not errs, 'no page errors %s' % errs[:3])
        await ctx.close()
        print('one First Hammer and one Warden\'s Oath a world')
        ctx, pg, errs = await page(b)
        r = await pg.evaluate(RELICS); print('      ', json.dumps(r))
        for sd, q in sorted(r.items()):
            check(q['hf'] and (q['anchorForge'] is None or q['hf'] == q['anchorForge']), 'seed %s: the hammer is in the anchor forge, or with none, a grid forge (%s)' % (sd, q['hf']))
            check(q['vault'] == 1 and q['hammers'] == 1, 'seed %s: one forgevault and one First Hammer among %d forges and barrows built (%d other vaults)' % (sd, q['places'], q['vault2']))
            check(q['lord'] == 1 and q['oaths'] == 1 and abs(q['oathAt'] - q['lordAnchor']) < 30, "seed %s: one barrowlord, at the lord's barrow, holds the only Warden's Oath (%d other barrows)" % (sd, q['lord2']))
        r = await pg.evaluate(SEEDS); print('      ', json.dumps(r))
        check(not r['noHammer'] and r['lords'] == {'1': 120}, '120 seeds: each has a hammer forge and one lord barrow')
        check(not errs, 'no page errors %s' % errs[:3])
        await ctx.close()
        print('sealed stone and ring stone')
        ctx, pg, errs = await page(b)
        r = await pg.evaluate(SEAL); print('      ', json.dumps(r))
        check(r['sealPick'] and r['sealBlast'] and not r['errs'], 'Sealed Stone stands through a pick and four blast charges')
        check(r['sealFernStays'], 'a plant on Sealed Stone stays rooted through a blast')
        check(r['rootedBefore'] and r['ringGone'] and r['fernLoose'], 'a plant on Ringstone comes loose, with its drops, when the stone is dug')
        check(not errs, 'no page errors %s' % errs[:3])
        await ctx.close()
        print('land 6 still holds (seed 4242, against land_hashes.json)')
        ctx, pg, errs = await page(b)
        h = await pg.evaluate(OLH.FORM + '(4242, 6, %d)' % OLH.SPAN); await ctx.close()
        g = json.load(open(OLH.GOLD))['worlds']['4242:6']
        check(all(h[q] == g[q] for q in OLH.KEYS), 'seed 4242 land 6: tiles, walls, trees and chests as at c414048')
        await b.close()
    print('%.0f s' % (time.time() - t0))
    print('ALL PASS' if not FAILS else 'FAILED: %d' % len(FAILS))
    return not FAILS

if __name__ == '__main__':
    sys.exit(0 if asyncio.run(main()) else 1)
