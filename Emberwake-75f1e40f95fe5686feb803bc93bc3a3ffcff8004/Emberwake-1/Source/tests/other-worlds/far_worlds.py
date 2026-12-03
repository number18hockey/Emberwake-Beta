# The far worlds (v3): findable from home, and each with two ends.
#  1. a new world is made with dimv '01111111'; an old save gets '1' only for worlds it never entered; a world of version 0
#     is the world c414048 made, tile for tile and chest for chest, 1500 columns either side of the rift (dim_hashes.json)
#  2. land 7: over 3000 seeds every surface gate is 150 clear of the story's places and of the other gates, and the Furnace
#     Gate stands (its GATE object exists) in the seeds that once lost it; land 6 keeps its gates exactly
#  3. every world of version 1 forms 3000 columns either side of the rift with no page error: the guardian at its far
#     distance, its far landmark (the Other Ring of ringstone, the Drinking Root's cradle), its two own places, and (Cinderdeep, the Rootdark) the door on; chunks finish within +15%
#  4. the Root Door with a Rootward Key opens the Rootdark and steps through; without one nothing happens
#  5. recipes 0-581 keep their out; the two new keys are 584-585 and are made at an Offering Altar
#  6. a hundred columns from the rift only the quietest kinds come, never more than two; two thousand out the heavy ones walk
#  7. a fresh rift panel in Cinderdeep lists two worlds
#  8. at dusk by the open Furnace Gate the Ember Moon rises, marked as the gate's
#  9. (the v3 review) each ruin shape is one ruin with one chest; the Rootfall's chain reaches its floor; the Unwound Spring's
#     chest is climbed to; the drone stops at the title and in arenas; a guest sees its host's Furnace Gate and lit gates,
#     its sparks and its Vesper glow
# 10. at night the Furnace Gate's light is a soft column plain from the village with no embers held, inside ±.42 of the width and
#     clear of the map, stronger with the embers and from +900; the Frost Gate's once the Glass Expanse is seen (1280x720, 844x390)
# 11. (the third review) with a friend the guardians' hazards take turns aiming at each player: the Matriarch's shards and their
#     marks, the Stag's whiteout (sent to the guest it aims at, which marks it and feels it), the Stormwright's strikes; a guest
#     puts out the Hollow's pillar torches as its ghost of the Hollow says; no world's own places stand in the quiet land by the
#     rift (dimK under .15), on three seeds that once put one there
#   python3 far_worlds.py                   run the checks
#   python3 far_worlds.py --write BASE.html write dim_hashes.json from c414048's build (only ever from c414048)
import asyncio, json, os, sys, time, pathlib
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from harness import H
from where import GAME_URL

HERE = os.path.dirname(os.path.abspath(__file__))
GOLD = os.path.join(HERE, 'dim_hashes.json')
SEED, SPAN = 4242, 1500
res = []
def check(name, ok, info=''):
    res.append(ok); print(('  ok   ' if ok else '  FAIL ') + name + ('   ' + str(info) if info != '' else ''))

# enter world d as it stands and hash the land SPAN columns either side of the rift: tiles, walls, chest keys and contents
HASH = """((d, span) => {
  for (let k = 1; k <= 7; k++) G.flags['dim' + k] = true; G.flags.gateOpen = true; WORLD.land = 6; enterDim(d, true); G.cine = null;
  const t0 = performance.now(), c0 = floor((SPAWN_X - span) / CW), c1 = floor((SPAWN_X + span) / CW), pc = floor(SPAWN_X / CW);
  for (let r = 0; r <= max(pc - c0, c1 - pc); r++) for (const k of [pc - r, pc + r]) if (k >= c0 && k <= c1) readyChunk(k);
  const f = (h, v) => Math.imul(h ^ (v | 0), 16777619) >>> 0, fs = (h, s) => { for (let i = 0; i < s.length; i++) h = f(h, s.charCodeAt(i)); return h; };
  const x0 = SPAWN_X - span, x1 = SPAWN_X + span; let ht = 2166136261, hw = 2166136261, hc = 2166136261, nc = 0;
  for (let x = x0; x <= x1; x++) for (let y = 0; y < WH; y++) { const i = y * WW + x; ht = f(ht, tiles[i]); hw = f(hw, walls[i]); }
  for (const i of [...LOOT.keys()].sort((a, b) => a - b)) { const x = i % WW; if (x < x0 || x > x1) continue; nc++;
    hc = fs(f(hc, i), LOOT.get(i)); for (const s of fillLoot(i, LOOT.get(i))) hc = s ? f(fs(hc, s.id), s.n) : f(hc, 0); }
  return { tiles: ht, walls: hw, chests: hc, nchests: nc, ms: round(performance.now() - t0) };
})"""

async def write_gold(base):
    h = await H().start(seed=SEED)
    await h.pg.goto(pathlib.Path(base).resolve().as_uri() + '?classic'); await h.pg.wait_for_timeout(700)
    await h.ev("ACCOUNT.active = { id: 'test', name: 'TEST', skin: 0, hat: 0 }; SAVE.list = readLocalIndex(); Object.assign(WORLD,{id:'t',name:'T',seed:%d,size:1,shape:0,mode:0,arena:false}); G.skin=0; startWorld(null);" % SEED)
    for i in range(100):
        if await h.ev("G.state") in ('intro', 'play'): break
        await h.pg.wait_for_timeout(100)
    await h.ev("G.manual=true; if(G.state==='intro') beginPlay(true); G.time=700; G.spawnT=1e9; G.cine=null;")
    out = {'made_from': 'c414048', 'seed': SEED, 'span': SPAN, 'dims': {}}
    for d in range(1, 8):
        r = await h.ev(HASH + '(%d, %d)' % (d, SPAN)); out['dims'][str(d)] = {k: r[k] for k in ('tiles', 'walls', 'chests', 'nchests')}; print('  dim', d, r)
    json.dump(out, open(GOLD, 'w'), indent=1, sort_keys=True); print('  wrote', GOLD, h.errs[:3]); await h.stop()

async def main():
    t0 = time.time()
    # ---------- 1. versions ----------
    h = await H().start(seed=SEED)
    check('a new world is made with every other world at version 1', await h.ev("WORLD.dimv") == '01111111', await h.ev("WORLD.dimv"))
    v = await h.ev("""[dimvOf({ flags: { seen1: true }, dims: { 1: { mods: '' } }, dim: 0 }), dimvOf({ flags: {}, dim: 3 }), dimvOf({ flags: { seen4: 1, seen7: 1 } }), dimvOf({ dimv: '00101111' }), dimvOf({})]""")
    check('an old save gets version 1 only for worlds it never entered', v == ['00111111', '01101111', '01110110', '00101111', '01111111'], v)
    snap = await h.ev("snapshotWorld().dimv")
    check('the save carries dimv', snap == '01111111', snap)
    gold = json.load(open(GOLD))
    await h.ev("WORLD.dimv = '00111111'")
    r = await h.ev(HASH + '(1, %d)' % SPAN); g = gold['dims']['1']
    check('Cinderdeep of version 0 (an old save that entered it) is c414048\'s, tile for tile and chest for chest', all(r[k] == g[k] for k in g), (r, g))
    await h.ev("WORLD.dimv = '00000000'")
    same = []
    for d in range(2, 8):
        r = await h.ev(HASH + '(%d, %d)' % (d, SPAN)); g = gold['dims'][str(d)]; same.append(all(r[k] == g[k] for k in g))
    check('every other world of version 0 is c414048\'s too', all(same), same)
    errs = [e for e in h.errs if 'PAGEERROR' in e]; check('no page errors (versions)', not errs, errs[:3]); await h.stop()

    # ---------- 2. gates ----------
    h = await H().start(seed=SEED)
    r = await h.ev("""(() => { const bad = [], keep = []; let worst = 1e9; const fixW = WORLD.gates;
      for (let s = 1; s <= 3000; s++) {
        SEED = WORLD.seed = s; WORLD.gates = null; WORLD.known = null; WORLD.land = 7; initEndless();
        const P = [SHRINE_X, SHRINE2_X, MINE_X, FORGE_X, GATE_X, BLADE_X, SPIRE_X, SKY_X], Gs = [OBS_X, FROST_X, CLOCK_X, STORMG_X, RING_X];
        for (let i = 0; i < 5; i++) { const others = P.concat(Gs.filter((q, j) => j !== i)); const m = min(...others.map(q => abs(q - Gs[i]))); worst = min(worst, m); if (m < 150) bad.push([s, i, m]); }
      }
      for (let s = 1; s <= 300; s++) {
        SEED = WORLD.seed = s; WORLD.gates = null; WORLD.land = 6; initEndless(); const sd = hh(1, 2, SEED) < .5 ? 1 : -1;
        if (FROST_X !== X0 - sd * 1500 || CLOCK_X !== X0 + sd * 1750 || STORMG_X !== X0 - sd * 2150 || RING_X !== X0 + sd * 2500 || OBS_X !== X0 - sd * 820) keep.push(s);
      }
      return { bad: bad.slice(0, 6), nbad: bad.length, worst, keep: keep.length }; })()""")
    check('land 7: every gate is 150 clear of the story places and the other gates (3000 seeds)', r['nbad'] == 0, r)
    check('land 6 keeps its gates where they were (300 seeds)', r['keep'] == 0, r['keep'])
    stand = []
    for s in [4242, 2, 3, 77, 777, 1234]:
        stand.append(await h.ev("""((s) => { SEED = WORLD.seed = s; WORLD.gates = null; WORLD.land = 7; initEndless(); fixLeadTexts(); streamTo(GATE_X * T, true);
          let g = 0; for (const o of tileObjs.values()) if (o.id === GATE) g++; let fr = 0; for (const o of tileObjs.values()) if (o.id === FROSTGATE) fr++; return [s, g, abs(GATE_X - FROST_X)]; })(%d)""" % s))
    check('the Furnace Gate stands in land 7 (seed 4242 once lost it to the Frost Gate)', all(q[1] == 1 for q in stand), stand)
    errs = [e for e in h.errs if 'PAGEERROR' in e]; check('no page errors (gates)', not errs, errs[:3]); await h.stop()

    # ---------- 3. each world of version 1 ----------
    h = await H().start(seed=SEED)
    ms0, ms1, rows = 0, 0, []
    for d in range(1, 8):
        r = await h.ev("""((d) => {
          for (let k = 1; k <= 7; k++) G.flags['dim' + k] = true; G.flags.gateOpen = true;
          const form = v => { WORLD.dimv = v; if (DIM) enterDim(0, true); delete DSTASH[d]; enterDim(d, true); G.cine = null; const t0 = performance.now();
            for (let k = 0; k <= 8; k++) for (const s of k ? [1, -1] : [1]) streamTo((SPAWN_X + s * k * 375) * T, true); return performance.now() - t0; };
          let a = 0, b = 0; for (let n = 0; n < 2; n++) { a += form('00000000'); b += form('01111111'); }
          const lm = LANDMARKS.map(l => l.name), own = LANDMARKS.filter(l => abs(l.x / T - DANCH.a) < 20 || abs(l.x / T - DANCH.b) < 20).length;
          let door = 0; for (const o of tileObjs.values()) if (o.id === ROOTDOOR || o.id === PRISMDOOR) door++;
          // the far landmarks built on the old places' things: the Other Ring's ringstone and relic, the Drinking Root's cradle
          let ring = 0, cradle = 0; const fx = DANCH.far;
          if (d === 7) { for (let x = fx - 22; x <= fx + 22; x++) for (let y = 0; y < WH; y++) if (tiles[y * WW + x] === RINGSTONE) ring++; for (const [i, k] of LOOT) if (abs(i %% WW - fx) < 20 && k === 'relic_ringbreaker') ring += 1000; }
          if (d === 2) for (const [i, q] of CURIO_AT) if (q.k === 'cradle' && q.st === 'below' && abs(i %% WW - fx) < 20 && tileObjs.has(i)) { cradle++; const L = []; curioInteract(L); const c = document.createElement('canvas').getContext('2d'); drawCurio(c, tileObjs.get(i)); }
          return { d, v1: DV1(), arena: abs(DARENA_X - SPAWN_X), far: DIMP[d].arenaFar, landmark: lm.some(n => /^THE (BELLOWS|DRINKING ROOT|LENS|FROZEN MORNING|UNWOUND SPRING|ANVIL CLOUD|OTHER RING)$/.test(n)), own, door, ring, cradle, v0: round(a), v1ms: round(b) }; })(%d)""" % d)
        rows.append(r); ms0 += r['v0']; ms1 += r['v1ms']
        print('     ', r)
    check('each version-1 world puts its guardian at its far distance', all(r['arena'] == r['far'] for r in rows), [r['arena'] for r in rows])
    check('each has its far landmark', all(r['landmark'] for r in rows), [r['landmark'] for r in rows])
    check('the Other Ring is a bowl of ringstone with the ringbreaker\'s chest; the Drinking Root has a cradle of the old places, below', rows[6]['ring'] > 1050 and rows[1]['cradle'] == 1, (rows[6]['ring'], rows[1]['cradle']))
    check('each has its two own places by the anchors', all(r['own'] >= 2 for r in rows), [r['own'] for r in rows])
    check('Cinderdeep and the Rootdark have their door on', [r['door'] for r in rows][:2] == [1, 1], [r['door'] for r in rows])
    check('chunks finish within +15%% of version 0 (%d ms vs %d ms)' % (ms1, ms0), ms1 <= ms0 * 1.15 + 60, round(ms1 / max(1, ms0), 3))
    errs = [e for e in h.errs if 'PAGEERROR' in e]; check('no page errors over -3000..+3000 in all seven worlds', not errs, errs[:3])

    # ---------- 4. the Root Door ----------
    r = await h.ev("""(() => { for (let k = 1; k <= 7; k++) G.flags['dim' + k] = false; G.flags.dim1 = true; G.flags.gateOpen = true; WORLD.dimv = '01111111'; if (DIM) enterDim(0, true); delete DSTASH[1];
      enterDim(1, true); G.cine = null; streamTo(ROOTFALL_X * T, true); let door = null; for (const o of tileObjs.values()) if (o.id === ROOTDOOR) door = o;
      if (!door) return null; const p = G.p; p.x = p.px = door.x * T; p.y = p.py = (door.y - 2) * T; inv.fill(null);
      const L = []; dimInteract(L); const it = L.find(q => /roots|Rootward|step/.test(q.label)); if (!it) return ['no interaction']; it.act();
      const without = [DIM, !!G.flags.dim2]; addItem('rootkey', 1); const L2 = []; dimInteract(L2); L2.find(q => /Rootward/.test(q.label)).act();
      return [without, !!G.flags.dim2, hasItem('rootkey')]; })()""")
    await h.step(2); await h.pg.wait_for_timeout(200); dnow = await h.ev("DIM")
    check('without a key the Root Door does nothing', r and r[0] == [1, False], r)
    check('with the Rootward Key it opens the Rootdark and you step through', r and r[1] is True and r[2] is False and dnow == 2, (r, dnow))

    # ---------- 5. recipes ----------
    r = await h.ev("""(() => { const n = RECIPES.length, tail = RECIPES.slice(582).map(q => q.out), a = RECIPES[584], b = RECIPES[585];
      const old = RECIPES.filter(q => (q.out === 'rootkey' && q.need.moon_wax) || (q.out === 'prismkey' && q.need.starshard)).map(q => !!q.hide);
      DIM && enterDim(0, true); G.cine = null; const p = G.p, tx = floor((p.x + 3) / T), ty = floor((p.y + p.h - 1) / T); setTile(tx + 2, ty, OFFERING);
      const list = stnList('altar', OFFERING).map(e => e.r); inv.fill(null);
      for (const [k, q] of Object.entries(a.need)) addItem(k, q); const ca = canCraft(a); craft(a); const ka = hasItem('rootkey');
      for (const [k, q] of Object.entries(b.need)) addItem(k, q); const cb = canCraft(b); craft(b); const kb = hasItem('prismkey'); setTile(tx + 2, ty, AIR);
      return { n, tail, outs: [a.out, b.out], st: [a.st, b.st], old, listed: [list.includes(a), list.includes(b)], made: [ca, ka, cb, kb], needA: a.need, needB: b.need }; })()""")
    tail_ok = r['tail'][:4] == ['torch', 'arc_compass', 'rootkey', 'prismkey'] and r['outs'] == ['rootkey', 'prismkey']
    check('the two new keys are recipes 584-585 (582-585 torch, arc_compass, rootkey, prismkey; anything later comes after)', tail_ok, r['tail'])
    check('they are made at the Offering Altar, of pale roots and fallen glass', r['st'] == ['altar', 'altar'] and r['needA'].get('pale_root') == 3 and r['needB'].get('fallen_glass') == 4 and all(r['listed']), (r['st'], r['listed']))
    check('both craft', r['made'] == [True, True, True, True], r['made'])
    check('the old key recipes are hidden where they stand', r['old'] == [True, True], r['old'])
    fp = await h.ev("""(() => { let h = 2166136261 >>> 0; const s = JSON.stringify(RECIPES.slice(0, 582).map(r => r.out)); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return h; })()""")
    lg = json.load(open(os.path.join(os.path.dirname(HERE), 'world', 'land_hashes.json')))
    check('recipes 0-581 keep their out', fp == lg['recipes']['fp582'], fp)

    # ---------- 6. spawns by distance ----------
    r = await h.ev("""(() => { G.flags.dim1 = true; if (DIM) enterDim(0, true); delete DSTASH[1]; enterDim(1, true); G.cine = null; G.boss = null;
      const at = (dx, n) => { const x = SPAWN_X - DSIDE * dx; streamTo(x * T, true); const p = G.p; p.x = p.px = x * T; p.y = p.py = (heights[x] - 3) * T; let q = 0; while (boxHits(p.x, p.y, p.w, p.h) && q++ < 60) { p.y -= T; p.py = p.y; }
        // (a hollowborn is a fighter, not an enemy, and counts against the cap: clear them with the rest, or the ones born at one
        // spot fill the cap at the next and leave it nothing to sample)
        const kinds = {}, clear = () => { G.enemies.length = 0; G.fighters = G.fighters.filter(f => !f.hollow); }; let most = 0; clear();
        for (let i = 0; i < n; i++) { if (i % 40 === 0) clear(); dimSpawn(); let a = 0; for (const e of G.enemies) if (!e.dead) { a++; kinds[e.type] = (kinds[e.type] || 0) + 1; } for (const f of G.fighters) if (f.hollow && !f.dead) { a++; kinds.hollow = (kinds.hollow || 0) + 1; } most = max(most, a); }
        clear(); return { kinds: Object.keys(kinds), tiers: [...new Set(Object.keys(kinds).map(dimTier))], most }; };
      const near = at(100, 400), far = { kinds: [], tiers: [], most: 0 }; for (const dx of [1800, 2000, 2200, 2400, 2600, 2800]) { const r = at(dx, 200); for (const k of r.kinds) if (!far.kinds.includes(k)) far.kinds.push(k); for (const t of r.tiers) if (!far.tiers.includes(t)) far.tiers.push(t); far.most = max(far.most, r.most); }
      return { near, far }; })()""")
    check('a hundred out only tier-0 kinds come, never more than two', r['near']['tiers'] in ([0], []) and r['near']['most'] <= 2 and r['near']['kinds'], r['near'])
    check('two thousand out (1800-2800) the tier-2 kinds walk', 2 in r['far']['tiers'], r['far'])

    # ---------- 7. the rift panel ----------
    r = await h.ev("""(() => { for (let k = 1; k <= 7; k++) { G.flags['dim' + k] = false; G.flags['seen' + k] = false; } G.flags.gateOpen = true; G.flags.dim1 = true; G.flags.seen1 = true;
      const p = G.p; p.x = p.px = (SPAWN_X + 2) * T; p.y = p.py = (VIL_Y - 3) * T; openRift(SPAWN_X, VIL_Y - 1); render(1); const n = UI.riftRows; closeUI(); return n; })()""")
    check('a fresh rift panel in Cinderdeep lists two worlds', r == 2, r)

    # ---------- 8. the Ember Moon at the open gate ----------
    r = await h.ev("""(() => { enterDim(0, true); G.cine = null; G.ev = null; G.flags.gateOpen = true; delete G.flags.emoonGateD;
      streamTo(GATE_X * T, true); const p = G.p; p.x = p.px = (GATE_X + 30) * T; p.y = p.py = (heights[GATE_X + 30] - 3) * T;
      const R = Math.random; Math.random = () => .1; try { G.evClock = .57; G.clock = .585; G.time = max(G.time, 5000); tickEvents(); } finally { Math.random = R; }
      return G.ev ? [G.ev.id, G.ev.gate, G.ev.called] : null; })()""")
    check('dusk by the open Furnace Gate raises the Ember Moon, the gate\'s', r == ['emoon', 1, True], r)

    # ---------- 9. what the v3 review found ----------
    # a ruin of each of the three shapes (version 1) is one ruin with one chest; the fallen tower has its own torch near the rift
    r = await h.ev("""(() => { for (let k = 1; k <= 7; k++) G.flags['dim' + k] = true; G.flags.gateOpen = true; WORLD.dimv = '01111111'; if (DIM) enterDim(0, true); delete DSTASH[1]; enterDim(1, true); G.cine = null;
      const pick = (a, b) => { let k = 0; while (true) { const s = hh(k, 8310, SEED); if (s >= a && s < b) return k; k++; } };
      return [[0, .4], [.4, .7], [.7, 1]].map(([a, b], j) => { const k = pick(a, b), x = SPAWN_X + 300 + j * 40; streamTo(x * T, true); const gy = heights[x], L0 = new Set(LOOT.keys());
        ruinV1(k, x, gy, CINDERBRICK, W_DBRICK, 'kilnruin'); let chests = 0; for (const i of LOOT.keys()) if (!L0.has(i)) chests++;
        let boards = 0; for (let dx = -6; dx <= 6; dx++) if (tileAt(x + dx, gy) === PLATFORM) boards++;
        return { chests, boards, towerTorch: tileAt(x - 1, gy - 7) === TORCH }; }); })()""")
    check('a box, a fallen tower and a sunk hall are one ruin each, one chest each', [q['chests'] for q in r] == [1, 1, 1] and r[1]['boards'] == 0 and r[2]['boards'] > 0, r)
    check('the fallen tower near the rift has its own torch', r[1]['towerTorch'], r[1])

    # the Rootfall's chain reaches its floor, so you climb back up; the Unwound Spring's heart is climbed to, not dug to
    r = await h.ev("""(() => { for (let k = 1; k <= 7; k++) G.flags['dim' + k] = true; G.flags.gateOpen = true; WORLD.dimv = '01111111'; G.flags.dbl = false;
      const climb = (cx, feetRow, n) => { const p = G.p; p.x = p.px = cx * T + 1; p.y = p.py = feetRow * T - p.h; p.vx = p.vy = 0; G.enemies = []; G.spawnT = 1e9;
        for (let t = 0; t < 20; t++) { for (const k in keys) keys[k] = false; tick(); }
        let best = 1e9; for (let t = 0; t < n; t++) { for (const k in keys) keys[k] = false; keys.KeyW = true; if (t % 30 === 0) pressed.KeyW = true; p.hp = p.maxhp || 100; G.enemies = []; tick(); best = min(best, (p.y + p.h) / T); }
        for (const k in keys) keys[k] = false; return best; };
      if (DIM) enterDim(0, true); delete DSTASH[1]; enterDim(1, true); G.cine = null; G.state = 'play'; let x = ROOTFALL_X; streamTo(x * T, true); let gy = heights[x];
      let fl = -1; for (let y = gy + 30; y < gy + 45; y++) if (solidAt(x - 4, y)) { fl = y; break; }
      const rootfall = [fl - gy, tileAt(x - 4, fl - 1) === RUSTCHAIN, round(climb(x - 4, fl, 900) - gy)];
      enterDim(0, true); delete DSTASH[5]; enterDim(5, true); G.cine = null; G.state = 'play'; x = DANCH.far; streamTo(x * T, true);
      let cy = -1; for (const [i, k] of LOOT) if (abs(i % WW - x) < 3 && k === 'hourruin_far') cy = floor(i / WW);
      const fy = floorAt(x + 1, cy + 1, cy + 20); climb(x + 1, fy, 600); const o = nearestInteract();
      G.state = 'play'; return { rootfall, spring: [cy - fy, o && o.label] }; })()""")
    check('the Rootfall\'s chain lies on the root cave\'s floor, and climbs back to the top', r['rootfall'][1] and r['rootfall'][2] <= 0, r['rootfall'])
    check('the Unwound Spring\'s chest is reached by climbing from the ground', r['spring'][0] < -8 and r['spring'][1] == 'use the chest', r['spring'])

    # (kept last: it leaves for the title) a far world's drone fades out when you quit to the title, and stays out in an arena
    r = await h.ev("""(async () => { audioInit(); try { await AC.resume(); } catch (e) {}
      for (let k = 1; k <= 7; k++) G.flags['dim' + k] = true; G.flags.gateOpen = true; WORLD.dimv = '01111111'; if (DIM) enterDim(0, true); delete DSTASH[6]; enterDim(6, true); G.cine = null; G.state = 'play';
      const p = G.p, x = SPAWN_X + 900; streamTo(x * T, true); p.x = p.px = x * T; p.y = p.py = (heights[x] - 3) * T; while (boxHits(p.x, p.y, p.w, p.h)) p.y = p.py = p.y - T;
      for (let t = 0; t < 900; t++) { p.hp = p.maxhp || 100; tick(); } await new Promise(r => setTimeout(r, 1500));
      const there = DRONE ? DRONE.gn.gain.value : 0; quitToTitle(); await new Promise(r => setTimeout(r, 5000));
      const title = DRONE ? DRONE.gn.gain.value : 0; enterArena('TESTER', 0, 'open'); G.manual = true; for (let t = 0; t < 120; t++) tick(); await new Promise(r => setTimeout(r, 1000));
      return [AC.state, there, title, DRONE ? DRONE.gn.gain.value : 0]; })()""")
    check('the Thunderhead hums, and the hum fades out at the title and stays out in an arena', r[0] == 'running' and r[1] > .008 and r[2] < .004 and r[3] < .004, r)
    errs = [e for e in h.errs if 'PAGEERROR' in e]; check('no page errors', not errs, errs[:3]); await h.stop()

    # a guest sees its host's Furnace Gate and lit gates, not its own (same tab: the host's welcome, then a first-time guest)
    h = await H().start(seed=SEED)
    await h.ev("""(() => { G.manual = true; G.spawnT = 1e9; Object.assign(G.flags, { dbl: true, e2: true, e3: true, gateOpen: true, dim1: true, seen1: true, seen2: true, seen3: true });
      let cap = null; const st = sendTo, sa = sendAll; sendTo = (P, m) => { if (m.t === 'welcome') cap = m; }; sendAll = () => {}; COOP.role = 'host';
      try { hostWelcome({ id: 'g1', name: 'G', skin: 0, hat: 0 }); } finally { sendTo = st; sendAll = sa; }
      COOP.peers.clear(); window.__msg = JSON.parse(JSON.stringify(cap)); window.__ws = JSON.parse(JSON.stringify(worldState())); localStorage.removeItem('ew2.guest.' + WORLD.id); COOP.role = 'guest'; guestEnter(window.__msg); })()""")
    await h.pg.wait_for_timeout(1500)
    VIEW = """(() => { let img = null; drawGate({ drawImage: (i) => { img = i; } }, { x: GATE_X, y: GATE_Y }); const S0 = gateSpr();
      return [!!WORLD.guest, embers(), S0.open.includes(img) ? 'open' : 'shut ' + S0.s.indexOf(img), HZ_K.map(k => gateLit(k) ? 1 : 0).join('')]; })()"""
    r = await h.ev(VIEW); await h.ev("const m = window.__ws; m.hg = [1, 3, '01100']; onWorld(m);"); r2 = await h.ev(VIEW)
    check('a first-time guest sees the gate its host opened, and the host\'s lit gates', r == [True, 0, 'open', '01000'] and r2[3] == '01100', (r, r2))
    # (the second review) the gate's sparks and its Vesper glow are the host's too: a shut gate with two embers, Vesper's done
    r = await h.ev("""(() => { const m = window.__ws; m.hg = [0, 2, '10000', 1]; onWorld(m); G.flags.vesperDone = false; G.state = 'play';
      const p = G.p; streamTo(GATE_X * T, true); p.x = p.px = (GATE_X + 10) * T; p.y = p.py = (heights[GATE_X + 10] - 3) * T; G.parts.length = 0;
      for (let t = 0; t < 40; t++) { G.time++; farTick(); } const sparks = G.parts.filter(q => abs(q.x - GATE_X * T) < 40 && q.glow).length;
      const L = [], al = addLight; addLight = (x, y, r) => { L.push(r); }; try { gateLights({ x: GATE_X, y: GATE_Y }); } finally { addLight = al; }
      return [embers(), sparks, round(L[0] * 100) / 100, L.length]; })()""")
    check('a guest\'s Furnace Gate sparks from its host\'s two embers and glows for its host\'s Vesper', r == [0, 4, .85, 3], r)
    errs = [e for e in h.errs if 'PAGEERROR' in e]; check('no page errors (guest)', not errs, errs[:3]); await h.stop()

    # ---------- 11. the guardians' hazards with a friend, and the places kept out of the quiet land (the third review) ----------
    h = await H().start(seed=SEED)
    r = await h.ev("""(() => {
      for (let k = 1; k <= 7; k++) G.flags['dim' + k] = true; G.flags.gateOpen = true; G.manual = true;
      const sent = [], st = sendTo, sa = sendAll, P = { f: null, ok: true, open: true }, out = {};
      sendTo = (Q, m) => { sent.push(['to', m.t, m.k, Q === P]); }; sendAll = m => { sent.push(['all', m.t, m.k]); };
      const stand = (f, x) => { f.x = f.px = x * T + 1; f.y = f.py = (groundAt(x) - 3) * T; };
      try {
        for (const [d, kind, per] of [[3, 'matriarch', 360], [4, 'winterstag', 600], [6, 'stormwright', 170]]) {
          COOP.role = null; COOP.peers.clear(); if (DIM) enterDim(0, true); enterDim(d, true); G.cine = null; G.state = 'play'; G.enemies.length = 0; G.spawnT = 1e9;
          const p = G.p, hx = DARENA_X - 12, gx = DARENA_X + 8; streamTo(hx * T, true); stand(p, hx); p.inv = 1e9; P.f = { w: 6, h: 20, dead: false }; stand(P.f, gx);
          COOP.role = 'host'; COOP.peers.set('g', P);
          const b = bossSpawn(kind, DARENA_X * T, (DARENA_Y - 30) * T), at = [];
          for (let n = 0; n < 4; n++) {
            sent.length = 0; G.trails.length = 0; G.dhaz.length = 0; HZQ.length = 0; b.hazT = per - 1; bossHazTick();
            const xs = G.trails.filter(t => t.kind === 'warn').map(t => t.x / T); const mx = xs.reduce((a, x) => a + x, 0) / max(1, xs.length);
            at.push([abs(mx - gx) < abs(mx - hx) ? 'g' : 'h', xs.length, sent.filter(q => q[1] === 'hz').map(q => q[0] + ':' + q[2] + (q[3] ? '>g' : '')).join(' ')]);
          }
          HZQ.length = 0; G.dhaz.length = 0; bossGone(b); out[kind] = at;
        }
        // a guest: a whiteout the host aims at it is marked and felt; a shard's mark is only a mark
        COOP.role = null; COOP.peers.clear(); enterDim(0, true); enterDim(4, true); G.cine = null; G.state = 'play'; G.enemies.length = 0; G.boss = null;
        const p = G.p; streamTo((DARENA_X - 12) * T, true); stand(p, DARENA_X - 12); p.chill = 0; COOP.role = 'guest'; G.trails.length = 0; HZQ.length = 0;
        onHaz({ t: 'hz', k: 'shard', x: p.x, y: p.y + 20, d: 50 }); const shard = [G.trails.length, HZQ.length];
        onHaz({ t: 'hz', k: 'gust', x: p.x, y: p.y + 20, d: 55 }); const marks = G.trails.length; for (let t = 0; t < 56; t++) bossHazTick();
        out.guest = [shard, marks, round(p.chill || 0)];
        // a guest's Hollow: its ghost says two thirds are out, and both pillar torches go dark here too
        COOP.role = null; enterDim(0, true); enterDim(7, true); G.cine = null; G.state = 'play'; streamTo(DARENA_X * T, true); COOP.role = 'guest';
        const lit = () => [-1, 1].map(s => { const A = arenaPillar(s); return tiles[A.y * WW + A.x] === TORCH; });
        const before = lit(); G.boss = { ghost: true, boss: true, type: 'hollowking', x: DARENA_X * T, y: DARENA_Y * T, w: 20, h: 30, hp: 100, maxhp: 300, hazOut: 1, dead: false };
        bossHazTick(); const one = lit(); G.boss.hazOut = 2; bossHazTick(); out.hollow = [before, one, lit()]; G.boss = null;
      } finally { sendTo = st; sendAll = sa; COOP.role = null; COOP.peers.clear(); }
      return out; })()""")
    print('     ', r)
    for kind in ('matriarch', 'winterstag', 'stormwright'):
        check('with a friend the %s\'s hazard aims at the guest and the host by turns' % kind, set(a[0] for a in r[kind]) == {'g', 'h'}, r[kind])
    check('each volley of shards is marked for everyone (three marks, three \'hz\' shards)', all(a[1] == 3 and a[2] == 'all:shard all:shard all:shard' for a in r['matriarch']), r['matriarch'])
    check('the Stag\'s whiteout aimed at the guest is sent to that guest only, and one aimed at the host is sent to no one', all((a[2] == 'to:gust>g') == (a[0] == 'g') and a[1] == 1 for a in r['winterstag']), r['winterstag'])
    check('a guest marks a shard (no whiteout queued), and marks and feels a whiteout sent to it', r['guest'][0] == [1, 0] and r['guest'][1] == 2 and r['guest'][2] >= 30, r['guest'])
    check('a guest puts out the Hollow\'s pillar torches as its ghost of the Hollow says', r['hollow'] == [[True, True], [False, True], [False, False]], r['hollow'])
    errs = [e for e in h.errs if 'PAGEERROR' in e]; check('no page errors (hazards with a friend)', not errs, errs[:3]); await h.stop()
    low = []
    for seed, d in ((4242, 1), (123, 6), (31337, 5)):
        h = await H().start(seed=seed)
        k = await h.ev("""((d) => { for (let k = 1; k <= 7; k++) G.flags['dim' + k] = true; G.flags.gateOpen = true; WORLD.dimv = '01111111'; if (DIM) enterDim(0, true); enterDim(d, true); G.cine = null;
          return [d].concat(['a', 'b', 'way', 'far'].filter(k => DANCH[k] > -1e4).map(k => +dimK(DANCH[k]).toFixed(3))); })(%d)""" % d)
        low.append([seed] + k); await h.stop()
    check('no own place, door or landmark is put in the quiet land by the rift (dimK .15 or more)', all(min(q[2:]) >= .15 for q in low), low)

    # ---------- 10. the gates' lights are plain from home at night (the second review) ----------
    # the same frame drawn with and without horizonLights, nothing ticked between: the light's column is where the two differ
    for (w, hh) in ((1280, 720), (844, 390)):
        h = await H().start(w=w, h=hh, seed=SEED)
        lit = {}
        for name, fl, off in (('home, no embers', '', 0), ('home, three embers', 'G.flags.dbl = G.flags.e2 = G.flags.e3 = true;', 0), ('+900, three embers', 'G.flags.dbl = G.flags.e2 = G.flags.e3 = true;', 900),
                              ('-900, the Frost Gate (the Glass Expanse seen)', 'G.flags.gateOpen = true; G.flags.seen3 = true;', -900)):
            await h.ev("""(() => { G.flags = { metWick: true }; %s G.enemies.length = 0; G.wx = null; const x = SPAWN_X + %d; streamTo(x * T, true); const p = G.p; p.x = p.px = x * T + 1; p.y = p.py = (heights[x] - 3) * T;
              let n = 0; while (boxHits(p.x, p.y, p.w, p.h) && n++ < 80) { p.y -= T; p.py = p.y; } p.vx = p.vy = 0; p.inv = 1e9; snapCam(); G.cam.px = G.cam.x; G.cam.py = G.cam.y;
              for (let t = 0; t < 30; t++) { G.spawnT = 1e9; G.clock = .8; G.says.length = 0; G.sayCur = null; G.banner = null; G.note = null; G.biomeT = 0; tick(); } window.__hz = window.__hz || horizonLights; })()""" % (fl, off))
            ims = []
            for on in (False, True):
                await h.ev("horizonLights = %s; G.time = 6000; render(1);" % ('window.__hz' if on else '() => {}')); ims.append(await h.shot())
            mmL, a = await h.ev("[(VS.uw - 112) * VS.ui, typeof HZ_NOW === 'undefined' ? -1 : round(HZ_NOW[0] * 1000) / 1000]")
            y0, y1 = int(hh * .12), int(hh * .38)
            cols = [sum(abs(ims[1].getpixel((x, y))[0] - ims[0].getpixel((x, y))[0]) + abs(ims[1].getpixel((x, y))[2] - ims[0].getpixel((x, y))[2]) for y in range(y0, y1, 2)) / ((y1 - y0) / 2) for x in range(w)]
            X = max(range(w), key=lambda x: cols[x]); wide = sum(1 for x in range(max(0, X - 40), min(w, X + 40)) if cols[x] > 6)
            lit[name] = (X, round(cols[X], 1), wide, a)
            check('%dx%d %s: a soft column (peak %.0f, %d px wide) at x %d, inside ±.42 of the width and left of the map' % (w, hh, name, cols[X], wide, X),
                  cols[X] >= 25 and wide >= 6 and abs(X - w / 2) <= w * .42 + 1 and X + 6 < mmL, lit[name])
        check('%dx%d the Furnace Gate\'s light strengthens with the embers (on screen too), and burns stronger from +900 than from home' % (w, hh),
              lit['home, three embers'][1] > lit['home, no embers'][1] and lit['home, three embers'][3] > lit['home, no embers'][3] > 0 and lit['+900, three embers'][3] > lit['home, three embers'][3], lit)
        errs = [e for e in h.errs if 'PAGEERROR' in e]; check('no page errors (lights %dx%d)' % (w, hh), not errs, errs[:3]); await h.stop()
    print('  (%.0f s)' % (time.time() - t0))
    print('ALL PASS' if all(res) else 'FAILED: %d' % res.count(False))
    return all(res)

if __name__ == '__main__':
    if '--write' in sys.argv: asyncio.run(write_gold(sys.argv[sys.argv.index('--write') + 1])); sys.exit(0)
    sys.exit(0 if asyncio.run(main()) else 1)
