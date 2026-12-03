# The lands of every world made before land 7 hold: tile for tile and chest for chest.
# For seeds 4242, 777 and 2024 in each of lands 1 to 6, a world is forged as the game forges a new one (startWorld's fresh path,
# with its land set by hand), the land 3000 columns either side of the fire is formed (all rows, every chunk made ready, outward
# from home as you would walk it), and hashed: the tiles, the back walls, the tree crowns, and what every chest there holds.
# The hashes were taken at c414048, before v3, and are kept in land_hashes.json beside this file.
# And the recipes a save points at by number: RECIPES 0 to 581 keep their 'out' (an FNV hash of RECIPES.slice(0, 582).map(r => r.out)),
# and the v3 recipes 582-585 are torch, arc_compass, rootkey, prismkey.
#   python3 old_lands_hold.py            rebuild the hashes on this build and compare (fails if any differs)
#   python3 old_lands_hold.py --write    write land_hashes.json from this build (only ever from c414048)
import asyncio, json, os, sys, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from playwright.async_api import async_playwright
from where import GAME_URL, CHROME

HERE = os.path.dirname(os.path.abspath(__file__))
GOLD = os.path.join(HERE, 'land_hashes.json')
SEEDS = [4242, 777, 2024]
LANDS = [1, 2, 3, 4, 5, 6]
SPAN = 3000

# a fresh world of this seed and land, made as startWorld(null) makes one (minus the save, the player and the intro), then formed
FORM = """((seed, land, span) => {
  const t0 = performance.now();
  Object.assign(WORLD, { id: 'olh', name: 'Old Lands', seed, size: 1, shape: 0, mode: 0, arena: false });
  WORLD.fork = 0; WORLD.land = land; WORLD.legacy = {}; WORLD.gates = null; WORLD.known = null;
  netLeave(); WORLD.guest = false; SEED = WORLD.seed; initEndless(); fixLeadTexts(); freshSession(); for (const k in DSTASH) delete DSTASH[k];
  WORLD.legacy = {}; PLC.clear();
  streamTo(SPAWN_X * T, true);
  const c0 = floor((SPAWN_X - span) / CW), c1 = floor((SPAWN_X + span) / CW), pc = floor(SPAWN_X / CW);
  for (let r = 0; r <= max(pc - c0, c1 - pc); r++) for (const k of [pc - r, pc + r]) if (k >= c0 && k <= c1) readyChunk(k);
  const f = (h, v) => Math.imul(h ^ (v | 0), 16777619) >>> 0, fs = (h, s) => { for (let i = 0; i < s.length; i++) h = f(h, s.charCodeAt(i)); return h; };
  const x0 = SPAWN_X - span, x1 = SPAWN_X + span; let ht = 2166136261, hw = 2166136261, hr = 2166136261, hc = 2166136261, nc = 0, nt = 0;
  for (let x = x0; x <= x1; x++) for (let y = 0; y < WH; y++) { const i = y * WW + x; ht = f(ht, tiles[i]); hw = f(hw, walls[i]); }
  for (const x of [...treeTops.keys()].sort((a, b) => a - b)) if (x >= x0 && x <= x1) { const t = treeTops.get(x); hr = f(f(f(f(hr, x), t.y), t.kind), t.v); nt++; }
  for (const i of [...LOOT.keys()].sort((a, b) => a - b)) { const x = i % WW; if (x < x0 || x > x1) continue; nc++;
    hc = fs(f(hc, i), LOOT.get(i)); for (const s of fillLoot(i, LOOT.get(i))) hc = s ? f(fs(hc, s.id), s.n) : f(hc, 0); }
  let ready = 0; for (let k = c0; k <= c1; k++) if (CST[k] >= 3) ready++;
  return { tiles: ht, walls: hw, trees: hr, chests: hc, nchests: nc, ntrees: nt, chunks: c1 - c0 + 1, ready, ms: round(performance.now() - t0) };
})"""
RECIPES = """(() => { let h = 2166136261 >>> 0; const s = JSON.stringify(RECIPES.slice(0, 582).map(r => r.out));
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return { n: RECIPES.length, fp: h, v3: RECIPES.slice(582, 586).map(r => r.out) }; })()"""
V3_TAIL = ['torch', 'arc_compass', 'rootkey', 'prismkey']   # (the v3 recipes, 582-585; later ones only come after them)
KEYS = ('tiles', 'walls', 'trees', 'chests', 'nchests')


async def page(b):
    ctx = await b.new_context(viewport={'width': 640, 'height': 360})
    await ctx.add_init_script("window.EW_BROKERS = ['ws://127.0.0.1:1/mqtt'];")
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append('PAGEERROR: ' + str(e)))
    await pg.goto(GAME_URL); await pg.wait_for_timeout(500)
    return ctx, pg, errs


async def run(write):
    t0 = time.time(); got = {}; errs = []
    async with async_playwright() as pw:
        b = await pw.chromium.launch(headless=True, args=['--no-sandbox'], **CHROME)
        ctx, pg, e = await page(b); rec = await pg.evaluate(RECIPES); errs += e; await ctx.close()
        for seed in SEEDS:
            for land in LANDS:
                # (a fresh page for every world, so nothing one world left behind can reach the next)
                ctx, pg, e = await page(b)
                r = await pg.evaluate(FORM + '(%d, %d, %d)' % (seed, land, SPAN)); errs += e; await ctx.close()
                got['%d:%d' % (seed, land)] = r
                print('  seed %-5d land %d  tiles %10d walls %10d trees %10d (%4d) chests %10d (%3d)  %d of %d chunks ready, %d ms'
                      % (seed, land, r['tiles'], r['walls'], r['trees'], r['ntrees'], r['chests'], r['nchests'], r['ready'], r['chunks'], r['ms']))
        await b.close()
    print('  RECIPES.length %d, fingerprint of 0-581 %d   (%.0f s)' % (rec['n'], rec['fp'], time.time() - t0))
    for x in errs[:5]: print('  ', x[:300])
    if write:
        out = {'made_from': 'c414048', 'span': SPAN, 'seeds': SEEDS, 'lands': LANDS, 'recipes': {'n': rec['n'], 'fp582': rec['fp']},
               'worlds': {k: {q: v[q] for q in KEYS + ('ntrees',)} for k, v in got.items()}}
        with open(GOLD, 'w') as fh: json.dump(out, fh, indent=1, sort_keys=True)
        print('  wrote', GOLD); ok = not errs and all(v['ready'] == v['chunks'] for v in got.values())
        print('ALL PASS' if ok else 'FAILED: could not form every world cleanly'); return ok
    gold = json.load(open(GOLD)); bad = []
    for k, g in sorted(gold['worlds'].items()):
        r = got.get(k)
        diff = [q for q in KEYS if not r or r[q] != g[q]]
        seed, land = k.split(':')
        print(('  ok   ' if not diff else '  FAIL ') + 'seed %-5s land %s %s' % (seed, land, 'holds' if not diff else 'CHANGED: ' + ', '.join('%s %s (was %s)' % (q, r[q] if r else '-', g[q]) for q in diff)))
        if diff: bad.append(k)
    ready = all(v['ready'] == v['chunks'] for v in got.values())
    if not ready: print('  FAIL not every chunk in the span was made ready')
    rk = rec['n'] >= gold['recipes']['n'] and rec['fp'] == gold['recipes']['fp582']
    print(('  ok   ' if rk else '  FAIL ') + 'RECIPES 0-581 keep their out (fingerprint %d, was %d; %d recipes, at least %d)' % (rec['fp'], gold['recipes']['fp582'], rec['n'], gold['recipes']['n']))
    rv = rec['v3'] == V3_TAIL
    print(('  ok   ' if rv else '  FAIL ') + 'RECIPES 582-585 are %s' % ', '.join(rec['v3']))
    ok = not bad and ready and rk and rv and not errs
    print('ALL PASS' if ok else 'FAILED: %d' % (len(bad) + (not ready) + (not rk) + (not rv) + len(errs)))
    return ok

if __name__ == '__main__':
    sys.exit(0 if asyncio.run(run('--write' in sys.argv)) else 1)
