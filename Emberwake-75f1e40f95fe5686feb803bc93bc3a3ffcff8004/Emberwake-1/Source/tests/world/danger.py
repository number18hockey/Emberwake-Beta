# The dark (v3): the farther from home, the fiercer. DESIGN_danger §10's seven checks, and that the arenas, the Wilds and
# Free Forge feel none of it.
#   1. the scale: dangerZ at 0/200/900/2500/6000/12000 tiles out is 0/0/1/2/3/4; 150 tiles under the fire at least 1.2
#   2. by the fire (+100): 2000 seeded spawn tries by day make only creatures that do not hunt; at night only motes, husks and
#      bats, never more than two at once (the land's animals, PREY, come beside them in their own room)
#   3. at +6000 at night (dz 3, dangerS 3.3): the cap is 7; ashen wolves and stalkers come; a husk born there has 114 +-2 health
#      (48 x 2.38) while mkEnemy('husk') still has 48
#   4. guardians' health on normal / easy / hard is BT.hp x 1 / .8 / 1.25 (with SPEC 4.7's numbers: the Warden 1950 / 1560 / 2438,
#      the Tyrant 9000 / 7200 / 11250; BT holds the tuned ones)
#   5. the seal holds you in the Warden's ground; dying opens it
#   6. the cairn: dying at +3000 on normal with 10 iron ore leaves none in the pack and 10 in the cairn; it survives a save and a
#      reload; [F] there gives them back; dying at +100, or on easy, leaves none
#   7. the night sun at +6000 is at most .55 of the one at +60, and the one at +60 is as it was
#   8. V3OFF: in an arena, in the Wilds and in Free Forge every hook is neutral
#   9. the fixes of the v3 review: the cairn stays in its own world and keeps the pieces of a way on; a captain is scaled once;
#      dying to an other world's guardian leaves its altar ready again; nobody outside the ground is sealed in, nor any guest;
#      the weather hunts nobody at the hearth; stone stops the Furnace Breath; the dark starts at the Edge (the Near looks
#      like home); far out what stands in the dark shows no name and no bar (a torch shows it 11 tiles each way, not 22); THE DARK never lowers a HARD player
#  10. the guardians reward reading their tells: the Warden's body does not hurt while it lies open (tired) or is down low,
#      only where you jump into it; each of its blows (a fist's slam, the slam's waves, a sweep, the stamp's waves, a rock, a
#      bolt) does nothing to a player in a dodge's window; one blow of Vesper's takes at most 30% of your health, none lands
#      again until you have had 12 frames on your feet, and one you dodge breaks her chain; the Furnace Breath's flames stop at
#      stone too; every blow of hers and her echoes' winds up for at least the tell floor + BT.vesper.tellX frames and is lit
#      pale while it does (Free Forge's Vesper is untouched); Free Forge's Warden still hurts with its body as before; her poise (a
#      light blow in her tell or while she stands ready neither stops nor moves her, a heavy on the bright glint does, and any
#      blow after a read), and a clash with her is a read (only a blow begun late in her tell, by a hand that had stopped)
#  11. what the dark costs a frame: far out by day the vignette and its narrowing are one full-screen pass; on the Lamp Road
#      at night (+1500) at most two (the vignette and the dark mask) and the mist no bands; far out at night one; walking out
#      from +1300 to +2700 at night the sky's colours (the keys of the backdrop's tinted layers) move only in sixteenths; at dawn
#      the mist still lies in bands out past the Edge (the far night's dark haze does not take their place)
#  12. with a friend 4000 tiles from the host: what the host spawns for the friend stays (and the friend sees it); a creature
#      after the friend reads the friend's place in the dark; a stalker flees the friend's torch, not the host's; an ambush for
#      the friend waits for the friend's turn and its cue plays on the friend's game; a guardian's rage shows on the friend's
#      screen too
import asyncio, os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from harness import H
from where import GAME_URL, CHROME

FAILS = []
PREY = {'ashhare', 'willowhen', 'mossdeer', 'wildpig'}   # the land's animals (main's PREY): they have room of their own
def check(name, ok, got):
    print(('PASS ' if ok else 'FAILED ') + name + ': ' + str(got))
    if not ok: FAILS.append(name)

GOTO = """window.goto0 = (tx, ty) => { const p = G.p; streamTo(tx * T, true); if (ty === undefined) ty = heights[tx] - 3; p.x = p.px = tx * T + 1; p.y = p.py = ty * T; let n = 0; while (boxHits(p.x, p.y, p.w, p.h) && n++ < 80) { p.y -= T; p.py = p.y; } p.vx = p.vy = 0; snapCam(); G.cam.px = G.cam.x; G.cam.py = G.cam.y; };
window.seeded = s => { let a = s >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
window.RND0 = Math.random; 1"""

PUT = "((tx) => { streamTo(tx * T, true); const p = G.p; p.x = p.px = tx * T + 1; p.y = p.py = (groundAt(tx) - 4) * T; let n = 0; while (boxHits(p.x, p.y, p.w, p.h) && n++ < 80) p.y = p.py = p.y - T; p.vx = p.vy = 0; p.inv = 999999; G.cine = null; snapCam(); return 1; })"
async def with_a_friend(h):
    # 12. with a friend far from the host: the host's spawns for the friend stay; a stalker reads the torch in the hand of the
    #     one it hunts; an ambush waits for the turn of the one it is for, and its cue is heard on that one's own game only;
    #     a guardian that rages on the host rages on the guest's screen too
    ARGS = ['--no-sandbox', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows']
    bs, errs = [], []
    async def page(name):
        b = await h.pw.chromium.launch(headless=True, args=ARGS, **CHROME); bs.append(b)
        ctx = await b.new_context(viewport={'width': 960, 'height': 540}); await ctx.add_init_script("window.EW_BROKERS = ['ws://127.0.0.1:1/mqtt'];")
        pg = await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(name + ' PAGEERROR: ' + str(e)))
        await pg.goto(GAME_URL); await pg.wait_for_timeout(700); return pg
    async def wait(pg, js, ms=15000):
        for i in range(ms // 100):
            if await pg.evaluate(js): return True
            await pg.wait_for_timeout(100)
        return False
    try:
        A = await page('HOST'); B = await page('GUEST')
        await A.evaluate("ACCOUNT.active = { id: 'h', name: 'H', skin: 0, hat: 0 }; SAVE.list = readLocalIndex(); Object.assign(WORLD, { id: 'dg', name: 'Dark Friends', seed: 4242, size: 1, shape: 0, mode: 0, arena: false }); G.skin = 0; FORM.nick = 'ALPHA'; startWorld(null); 1")
        await wait(A, "G.state === 'intro' || G.state === 'play'")
        await A.evaluate("if (G.state === 'intro') beginPlay(true); G.says.length = 0; G.sayCur = null; G.cine = null; G.time = 700; G.spawnT = 1e9; G.p.inv = 999999; SETTINGS.diff = 'normal'; 1")
        await B.evaluate("ACCOUNT.active = { id: 'g', name: 'G', skin: 0, hat: 0 }; 1")
        await A.evaluate("coopInvite()"); await wait(A, "!!COOP.code"); code = await A.evaluate("COOP.code")
        await B.evaluate("FORM.nick = 'BRAVO'; G.state = 'join'; 1"); await B.evaluate("coopAnswer(%r)" % code); await wait(B, "!!COOP.reply || !!COOP.err")
        await A.evaluate("coopConnect(%r)" % await B.evaluate("COOP.reply"))
        joined = await wait(B, "G.state === 'play' && COOP.joined", 20000)
        check('12 a friend joins', joined, joined)
        if not joined: return
        await B.evaluate("G.cine = null; G.says.length = 0; G.sayCur = null; G.p.inv = 999999; 1")
        await A.evaluate("G.clock = .85; " + PUT + "(SPAWN_X + 30)"); await B.evaluate(PUT + "(SPAWN_X + 4000)")
        await wait(A, "(() => { const f = [...COOP.peers.values()][0].f; return f && abs(f.x - (SPAWN_X + 4000) * T) < 40 * T; })()", 8000)
        # the host's spawns where the friend is
        r = await A.evaluate("""(() => { const f = [...COOP.peers.values()][0].f; G.enemies = G.enemies.filter(e => e.type === 'dummy'); G.amb = null; G.ambT = 1e9; let made = 0;
            for (let i = 0; i < 300; i++) { G.clock = .85; G.spawnT = 0; spawnTick(); }
            return { zone: +dangerZ(floor((f.x + 3) / T)).toFixed(2), byFriend: G.enemies.filter(e => !e.dead && abs(e.x - f.x) < 110 * T).length }; })()""")
        check('12 the host\'s spawns for a friend far out stay in the world', r['zone'] > 2 and r['byFriend'] > 0, r)
        seen = await wait(B, "G.enemies.some(e => e.ghost && !e.dead)", 4000)
        check('12 the friend sees them', seen, seen)
        # the creatures after the friend read the friend's own place in the dark
        r = await A.evaluate("""(() => { const f = [...COOP.peers.values()][0].f, keep = G.p, out = {}; const e = G.enemies.find(q => !q.dead && abs(q.x - f.x) < 110 * T);
            const tk = tickEnemy; let got = null; tickEnemy = function (q) { if (q === e) got = [G.p === f, +G.dz.toFixed(2)]; return tk.apply(this, arguments); };
            try { e.tgtF = f; tickEnemies(); } finally { tickEnemy = tk; } return { got, host: +G.dz.toFixed(2) }; })()""")
        check('12 a creature after the friend reads the friend\'s place in the dark, not the host\'s', r['got'] and r['got'][0] and r['got'][1] > 2 and r['host'] < 1, r)
        # a stalker and the torch
        r = await A.evaluate("""(() => { const f = [...COOP.peers.values()][0].f, keep = G.p, tx = floor((f.x + 3) / T) - 8, e = spawnMob('stalker', tx, groundAt(tx)), s0 = inv[G.sel], w0 = f.wid;
            const lit = (hostTorch, friendTorch) => { inv[G.sel] = hostTorch ? { id: 'torch', n: 5 } : null; f.wid = friendTorch ? 'torch' : ''; G.p = f; try { return stalkLit(e, f, 60); } finally { G.p = keep; } };
            const out = { friendTorch: lit(false, true), hostTorch: lit(true, false), none: lit(false, false) }; inv[G.sel] = s0; f.wid = w0; e.dead = true; return out; })()""")
        check('12 a stalker flees the torch in the hand of the friend it hunts, not the host\'s far away', r == {'friendTorch': True, 'hostTorch': False, 'none': False}, r)
        # an ambush for the friend waits for the friend's turn; its cue is heard on the friend's game only
        await B.evaluate("window.HOWL = 0; const os = sfx; sfx = function (k) { if (k === 'howl') HOWL++; return os.apply(this, arguments); }; 1")
        r = await A.evaluate("""(() => { window.HOWL = 0; const os = sfx; sfx = function (k) { if (k === 'howl') HOWL++; return os.apply(this, arguments); };
            const f = [...COOP.peers.values()][0].f, keep = G.p, R = Math.random; G.enemies = G.enemies.filter(e => e.type === 'dummy'); G.amb = null; G.ambT = 0;
            Math.random = () => 0; G.p = f; let tried; try { tried = ambushTry(f, floor((f.x + 3) / T), floor((f.y + 10) / T), 3, true, false); } finally { G.p = keep; Math.random = R; } G.amb.wolves = true; G.amb.t = G.time;
            ambushTick(); const kept = !!G.amb;   // (the host's own turn: it waits)
            G.p = f; try { ambushTick(); } finally { G.p = keep; }
            const wolves = G.enemies.filter(e => e.type === 'ashwolf' && !e.dead && abs(e.x - f.x) < 110 * T).length; sfx = os; return { tried, kept, wolves, howlHost: HOWL, left: !!G.amb }; })()""")
        heard = await wait(B, "HOWL > 0", 3000)
        check('12 an ambush for the friend waits for the friend\'s turn and comes; the cue is the friend\'s, not the host\'s', r['tried'] and r['kept'] and r['wolves'] > 0 and r['howlHost'] == 0 and not r['left'] and heard, [r, heard])
        # a guardian's rage on the friend's screen
        r = await B.evaluate("""(() => { G.banner = null; const x = G.p.x + 60, y = G.p.y; onFoes({ e: [[987654, { type: 'matriarch', boss: true, name: 'THE TEST MATRIARCH', rage: false, x, y, hp: 900, maxhp: 1000 }, 1]] }); const b0 = G.banner;
            onFoes({ e: [[987654, { rage: true, hp: 200 }, 0]] }); const b1 = G.banner && G.banner.text; onFoes({ x: [987654] }); G.boss = null; return [b0, b1]; })()""")
        check('12 a guardian that rages on the host rages on the friend\'s screen too', r[0] is None and r[1] == 'THE TEST MATRIARCH RAGES', r)
        check('12 no page threw', not errs, errs[:4])
    finally:
        for b in bs: await b.close()

async def main():
    h = await H().start(seed=4242, size=1)
    await h.ev("SETTINGS.diff = 'normal'; if (typeof tickWeatherWays === 'function') tickWeatherWays = () => { }; G.ev = null; G.devT = 1e9; 1")
    await h.ev(GOTO)
    # 1. the scale
    r = await h.ev("[0, 200, 900, 2500, 6000, 12000].map(d => +dangerZ(SPAWN_X + d).toFixed(3))")
    check('1 dangerZ along the road', r == [0, 0, 1, 2, 3, 4], r)
    r = await h.ev("(() => { streamTo(SPAWN_X * T, true); const y = heights[SPAWN_X] + 150; return [realmAt(SPAWN_X, y), +dangerZ(SPAWN_X, y).toFixed(2)]; })()")
    check('1 150 tiles under the fire', r[1] >= 1.2, r)
    # 2. by the fire
    SPAWNS = """((d, clock, n, seed) => { goto0(SPAWN_X + d); G.clock = clock; updateSun(); G.enemies.length = 0; G.fighters = G.fighters.filter(f => f === G.p); G.ev = null;
      const types = {}; let most = 0; Math.random = seeded(seed);
      try { for (let i = 0; i < n; i++) { G.spawnT = 1; G.time = 1000 + i; G.ev = null; G.amb = null; spawnTick0(); let a = 0; for (const e of G.enemies) if (!e.dead) { if (!PREY.has(e.type)) a++; types[e.type] = 1; } for (const f of G.fighters) if (f.hollow && !f.dead) { a++; types.hollowborn = 1; } most = max(most, a); if (d > 1000 && i % 3 === 2) { G.enemies.length = 0; G.fighters = G.fighters.filter(f => f === G.p); } } }
      finally { Math.random = RND0; }
      return { types: Object.keys(types).sort(), most, dn: G.dn, passive: Object.keys(types).every(isPassive) }; })"""
    day = await h.ev(SPAWNS + "(100, .3, 2000, 7)")
    check('2 by the fire by day: only what does not hunt', day['passive'] and len(day['types']) > 0, day)
    night = await h.ev(SPAWNS + "(100, .8, 2000, 11)")
    check('2 by the fire at night: motes, husks, bats, at most two (and the land\'s animals, in their own room)', set(night['types']) <= {'mote', 'husk', 'bat'} | PREY and night['most'] <= 2 and len(set(night['types']) - PREY) > 0, night)
    # 3. far out at night
    r = await h.ev("(() => { goto0(SPAWN_X + 6000); G.clock = .8; updateSun(); tickDanger(); const x = SPAWN_X + 6000, y = floor((G.p.y + 10) / T); return { dz: +G.dz.toFixed(2), s: +dangerS(x, y).toFixed(2), zcap: zvi('capN', G.dz), cap: dzCap('surface', false, true, G.dz, false), want: traitCap(7, true, false) + seasonCap(true) }; })()")
    check('3 the cap at +6000 at night is 7', r['zcap'] == 7 and r['cap'] == r['want'] and abs(r['s'] - 3.3) < .01, r)
    far = await h.ev(SPAWNS + "(6000, .8, 3000, 5)")
    check('3 ashen wolves and stalkers come at +6000 at night', 'ashwolf' in far['types'] and 'stalker' in far['types'], far['types'])
    r = await h.ev("(() => { const x = SPAWN_X + 6000, out = []; for (let i = 0; i < 12; i++) { const e = spawnMob('husk', x + 20, heights[x + 20]); out.push(e.warded ? round(e.maxhp / 1.15) : e.maxhp); e.dead = true; } return { hp: out, base: mkEnemy('husk', 0, 0).hp }; })()")
    check('3 a husk born at +6000 at night', all(abs(v - 114) <= 2 for v in r['hp']) and r['base'] == 48, r)
    r = await h.ev("[100, 6000].map(d => { const x = SPAWN_X + d, e = mkEnemy('husk', x * T, (heights[x] - 3) * T); e.zw = 1; return +wardZ(e).toFixed(2); })")
    check('3 a ward is likelier far out (x2 at +6000), and none by the fire', r == [0, 2], r)
    # 4. the guardians' health
    r = await h.ev("""(() => { const out = {}; for (const d of ['normal', 'easy', 'hard']) { SETTINGS.diff = d; goto0(SHRINE_X - 14); spawnBoss(); const w = G.boss.maxhp; despawnBoss();
        const t = bossTune(Object.assign(mkEnemy('slagtyrant', 0, 0), { boss: true })).maxhp; out[d] = [w, t]; } SETTINGS.diff = 'normal'; G.flags.try_boss = 0; G.flags.try_slagtyrant = 0; return out; })()""")
    w, t = await h.ev("[BT.boss.hp, BT.slagtyrant.hp]"); want = {'normal': [w, t], 'easy': [round(w * .8), round(t * .8)], 'hard': [round(w * 1.25 + 1e-9), round(t * 1.25 + 1e-9)]}
    check('4 Warden and Tyrant on normal / easy / hard', r == want, [r, want])
    # 5. the seal
    await h.ev("(() => { G.enemies.length = 0; goto0(SHRINE_X - 14); spawnBoss(); })()")
    await h.step(170, "G.p.inv = 99999; G.p.hp = G.p.maxhp; G.cine = null;")
    r = await h.ev("(() => { const S = G.seal; if (!S) return null; G.p.x = G.p.px = (SHRINE_X + 25) * T; G.p.vx = 4; return [S.x0, S.x1]; })()")
    await h.step(60, "G.p.inv = 99999; G.p.hp = G.p.maxhp; keys.KeyD = true;")
    r2 = await h.ev("(() => { keys.KeyD = false; return [G.p.x + G.p.w, G.seal && G.seal.x1, !!G.boss]; })()")
    check('5 the seal holds you in the Warden\'s ground', r is not None and r2[1] is not None and r2[0] <= r2[1] + .01, [r, r2])
    r = await h.ev("(() => { G.p.inv = 0; G.p.iDodge = 0; killFighter(G.p, null); const s = G.seal; respawnPlayer(); return [s, G.seal, !!G.boss]; })()")
    check('5 dying opens it', r[0] is None, r)
    # 6. the cairn
    DIE = """((d, diff) => { SETTINGS.diff = diff; const p = G.p; if (p.dead) reviveFighter(p, p.x, p.y); goto0(SPAWN_X + d); tickDanger(); inv.fill(null); addItem('iron_ore', 10); addItem('sword', 1); G.cairn = null;
      p.inv = 0; p.iDodge = 0; killFighter(p, null); const c = G.cairn; reviveFighter(p, p.x, p.y); return { dz: +G.dz.toFixed(2), bag: countItem('iron_ore'), sword: countItem('sword'), cairn: c ? c.items : null }; })"""
    r = await h.ev(DIE + "(3000, 'normal')")
    check('6 dying at +3000 on normal leaves the ore in the cairn', r['bag'] == 0 and r['cairn'] == [['iron_ore', 10]] and r['sword'] == 1, r)
    r = await h.ev("""(async () => { saveWorld(true); const id = WORLD.id, meta = SAVE.list.find(m => m.id === id); quitToTitle(); await new Promise(r => setTimeout(r, 200));
        await openWorld(meta); await new Promise(r => setTimeout(r, 500)); if (G.state === 'intro') beginPlay(false); G.spawnT = 1e9; G.manual = true; return [G.state, G.cairn && G.cairn.items, !!G.deathAt]; })()""")
    check('6 the cairn survives a save and a reload', r[1] == [['iron_ore', 10]] and r[2], r)
    await h.ev(GOTO)
    r = await h.ev("""(() => { const c = G.cairn; inv.fill(null); G.p.x = G.p.px = c.x - 3; G.p.y = G.p.py = c.y - 20; streamTo(c.x, true); const L = interactables().filter(o => o.act === cairnTake);
        if (!L.length) return 'no cairn to take'; L[0].act(); return [countItem('iron_ore'), G.cairn]; })()""")
    check('6 [F] at the cairn gives them back', r == [10, None], r)
    r = await h.ev(DIE + "(100, 'normal')")
    check('6 dying by the fire leaves no cairn', r['cairn'] is None and r['bag'] == 10, r)
    r = await h.ev(DIE + "(3000, 'easy')")
    check('6 dying on easy leaves no cairn', r['cairn'] is None and r['bag'] == 10, r)
    await h.ev("SETTINGS.diff = 'normal'")
    # 7. the night sun
    r = await h.ev("""(() => { const at = d => { goto0(SPAWN_X + d); G.clock = .8; tickDanger(); updateSun(); return G.sun.slice(); };
        const s60 = at(60), fk60 = G.fk; G.fk = 0; updateSun(); const raw60 = G.sun.slice(); const s6k = at(6000);
        const m = a => (a[0] + a[1] + a[2]) / 3; return { s60, raw60, s6k, fk60, k: +(m(s6k) / m(s60)).toFixed(3) }; })()""")
    check('7 the night at +6000 is at most .55 of the one by home, and home is unchanged', r['k'] <= .55 and r['s60'] == r['raw60'], r)
    # 8. no dark in the arenas, the Wilds or Free Forge
    OFF = """((set, unset) => { set(); try { const x = SPAWN_X + 6000, e = mkEnemy('husk', 0, 0), hp = e.maxhp; e.zw = 1; e.x = x * T; e.y = (heights[x] - 3) * T; dangerScale(e, x, heights[x] - 2); tickDanger();
        const b = bossTune(Object.assign(mkEnemy('slagtyrant', 0, 0), { boss: true }));
        return { off: V3OFF(), z: dangerZ(x), s: dangerS(x), fk: farK(x), gfk: G.fk, light: dangerLightK(), hp: e.maxhp === hp, k: e.dmgK === undefined, ward: wardZ(e), tyrant: b.maxhp, seal: G.seal }; } finally { unset(); tickDanger(); } })"""
    for name, s, u in [('an arena', "() => { WORLD.arena = true; }", "() => { WORLD.arena = false; }"),
                       ('the Wilds', "() => { WORLD.royale = true; BR.wild = true; }", "() => { WORLD.royale = false; BR.wild = false; }"),
                       ('Free Forge', "() => { WORLD.mode = 1; }", "() => { WORLD.mode = 0; }")]:
        r = await h.ev(OFF + "(%s, %s)" % (s, u))
        check('8 no dark in ' + name, r['off'] and r['z'] == 0 and r['s'] == 0 and r['fk'] == 0 and r['gfk'] == 0 and r['light'] == 1 and r['hp'] and r['k'] and r['ward'] == 1 and r['tyrant'] == 2600 and r['seal'] is None, r)
    # 9. the review's fixes
    await h.ev("window.__oops = []; window.oops = (w, e) => { window.__oops.push(w + ': ' + (e && e.message)); }; G.ev = null; 1")
    r = await h.ev("""(() => { SETTINGS.diff = 'normal'; const p = G.p; if (p.dead) reviveFighter(p, p.x, p.y); goto0(SPAWN_X + 3000); tickDanger(); inv.fill(null); G.cairn = null;
        for (const id of ['frag_ash', 'warden_sigil', 'cradle_ash', 'pale_root']) addItem(id, 1); addItem('iron_ore', 4); p.inv = 0; p.iDodge = 0; killFighter(p, null); const c = G.cairn; reviveFighter(p, p.x, p.y);
        const kept = ['frag_ash', 'warden_sigil', 'cradle_ash', 'pale_root'].map(countItem), here = cairnHere(); WORLD.guest = true; const asGuest = cairnHere(); WORLD.guest = false;
        const id = WORLD.id; WORLD.id = 'friendworld'; const other = cairnHere(), offered = interactables().some(o => o.act === cairnTake); WORLD.id = id; G.cairn = null;
        return { items: c && c.items, kept, here, asGuest, other, offered }; })()""")
    check('9 the cairn keeps to its own world and never takes a way on', r['items'] == [['iron_ore', 4]] and r['kept'] == [1, 1, 1, 1] and r['here'] and not r['asGuest'] and not r['other'] and not r['offered'], r)
    r = await h.ev("(() => { const x = SPAWN_X + 7000; goto0(x); G.clock = .5; updateSun(); const y = heights[x] - 1, a = lairHollow('captain', x + 3, y), b = hollowCaptain(x + 6, y); const out = [a.maxhp, b.maxhp, +a.dmgMul.toFixed(3), +b.dmgMul.toFixed(3)]; a.dead = b.dead = true; G.fighters = G.fighters.filter(f => !f.dead || f === G.p); return out; })()")
    check('9 a HOLLOW CAPTAIN is scaled once (as a lair makes one)', r[0] == r[1] and r[2] == r[3], r)
    r = await h.ev("""(() => { G.flags.dim1 = true; enterDim(1, true); G.state = 'play'; G.cine = null; G.spawnT = 1e9; G.devT = 1e9; goto0(DARENA_X - 10); for (let i = 0; i < 3; i++) safeTick();
        addItem(DIM_OFFER[DIMP[DIM].boss], 2); altarAct(); for (let i = 0; i < 200; i++) { G.p.hp = G.p.maxhp; G.cine = null; G.dialog = null; safeTick(); } const woke = G.boss && G.boss.type;
        G.p.hp = 1; G.p.inv = 0; G.p.iDodge = 0; hitP({ x: G.p.x, y: G.p.y, w: 1, h: 1, dmg: 999 }, 999, { env: 1 }); for (let i = 0; i < 300; i++) safeTick();
        const after = { boss: !!G.boss, seal: !!G.seal, oops: window.__oops.slice(0, 2) }; goto0(DARENA_X - 10); altarAct(); for (let i = 0; i < 5; i++) { G.p.hp = G.p.maxhp; safeTick(); }
        return { woke, after, again: G.boss && !G.boss.dead && G.boss.type }; })()""")
    check('9 dying to the Tyrant: the respawn runs clean and the altar wakes it again', r['woke'] == 'slagtyrant' and not r['after']['boss'] and not r['after']['seal'] and not r['after']['oops'] and r['again'] == 'slagtyrant', r)
    r = await h.ev("""(() => { const b = G.boss; b.phase = 2; b.dir = 1; b.state = 'idle'; const p = G.p, gy = floor((b.y + b.h) / T), bx = floor((b.x + b.w / 2) / T);
        const run = wall => { if (wall) for (let x = bx + 3; x < bx + 7; x++) for (let y = gy - 12; y < gy; y++) setTile(x, y, 5); for (const k in p.st) p.st[k] = 0; let hits = 0; b.state = 'breath'; b.t = 0; b.aim = 0; b.brCd = 0;
          G.parts.length = 0; let past = 0;
          for (let i = 0; i < 90; i++) { p.x = p.px = (bx + 8) * T; p.y = p.py = (gy - 3) * T; p.vx = p.vy = 0; p.inv = 0; p.iDodge = 0; const hp = p.hp; tick(); if (p.hp < hp) hits++; p.hp = p.maxhp; b.vx = 0; b.x = b.px = bx * T - b.w / 2;
            for (const q of G.parts) if (q.glow && q.g === -.01 && q.x >= (bx + 7) * T && q.x < (bx + 8) * T - 1 && q.y > (gy - 12) * T) past++; } return [hits, past]; };
        const open = run(false), walled = run(true); for (let x = bx + 3; x < bx + 7; x++) for (let y = gy - 12; y < gy; y++) setTile(x, y, 0); return [open, walled]; })()""")
    check('9 stone between you and the Tyrant stops its Furnace Breath (its blow, and its flames: none come out past the stone)', r[0][0] > 3 and r[1][0] == 0 and r[0][1] > 20 and r[1][1] == 0, r)
    r = await h.ev("""(() => { bossGone(G.boss); const b0 = { ghost: true, boss: true, type: 'slagtyrant', state: 'idle', x: DARENA_X * T, y: 0, w: 26, h: 36, hp: 1, maxhp: 1, dead: false, t: 0 };
        goto0(DARENA_X + 55); G.boss = b0; for (let i = 0; i < 4; i++) safeTick(); const ghost = [G.seal, round(G.p.x / T - DARENA_X)]; G.boss = null;
        const real = Object.assign(mkEnemy('slagtyrant', DARENA_X * T, 0), { boss: true, state: 'idle' }); G.boss = real; goto0(DARENA_X + 55); tickDanger(); const outside = [G.seal, round(G.p.x / T - DARENA_X)];
        goto0(DARENA_X + 10); tickDanger(); const inside = !!G.seal; G.boss = null; G.seal = null; enterDim(0, true); G.state = 'play'; return { ghost, outside, inside }; })()""")
    check('9 neither a guest nor one outside the ground is sealed in (one inside is)', r['ghost'][0] is None and r['ghost'][1] == 55 and r['outside'][0] is None and r['outside'][1] == 55 and r['inside'], r)
    r = await h.ev("(() => { G.clock = .5; G.time = 2000; goto0(SPAWN_X + 110); updateSun(); G.boss = null; G.duel = null; G.cine = null; G.dialog = null; let n = 0; for (let k = 0; k < 12; k++) { G.enemies = G.enemies.filter(e => !WXMOB.has(e.type)); wxMob(k % 2 ? 'storm' : 'rain'); n += G.enemies.filter(e => WXMOB.has(e.type) && !e.dead).length; } return [atHearth(SPAWN_X + 110, false), n]; })()")
    check('9 the weather sends nothing to hunt at the hearth', r == [True, 0], r)
    r = await h.ev("""(() => { const at = (d, clock) => { goto0(SPAWN_X + d); G.clock = clock; updateSun(); tickDanger(); return [+G.fk.toFixed(2), +G.fv.toFixed(2), +dangerLightK().toFixed(2)]; };
        return { near: at(600, .8), edge: at(1700, .8), far: at(4000, .8) }; })()""")
    check('9 the dark starts at the Edge: the Near looks like home, the Far is whole', r['near'][1] == 0 and r['near'][2] == 1 and 0 < r['edge'][1] < 1 and r['far'][1] == 1 and r['far'][2] == .65, r)
    r = await h.ev("""(() => { const see = torch => { goto0(SPAWN_X + 6000); inv.fill(null); if (torch) { inv[0] = { id: 'torch', n: 1 }; G.sel = 0; } G.clock = .8; G.enemies.length = 0; G.fighters = G.fighters.filter(f => f === G.p);
          const x = floor((G.p.x + 3) / T), a = spawnHollow((x + 2) * T, (heights[x + 2] - 4) * T), e = spawnMob('husk', x - 9, heights[x - 9]);
          for (let i = 0; i < 20; i++) { G.p.inv = 999; G.p.hp = G.p.maxhp; G.clock = .8; G.spawnT = 1e9; a.x = a.px; e.x = e.px; tick(); } render(1);
          const out = [hidByDark(a.x + 3, a.y + 10), hidByDark(e.x + e.w / 2, e.y + e.h / 2)]; a.dead = true; G.fighters = G.fighters.filter(f => f === G.p); G.enemies.length = 0; return out; };
        const dark = see(0), torch = see(1); goto0(SPAWN_X + 600); G.clock = .8; tickDanger(); render(1); const near = hidByDark(G.p.x + 60, G.p.y + 10); G.clock = .3; return { dark, torch, near }; })()""")
    check('9 far out at night: in your light it shows its name, in the dark nothing; a torch reaches it; by home all shows', r['dark'] == [False, True] and r['torch'] == [False, False] and r['near'] is False, r)
    r = await h.ev("""(() => { goto0(SPAWN_X + 6000); inv.fill(null); inv[0] = { id: 'torch', n: 1 }; G.sel = 0; G.clock = .8; G.wx = null; G.ev = null; G.enemies.length = 0;
          for (let i = 0; i < 20; i++) { G.p.inv = 999; G.p.hp = G.p.maxhp; G.clock = .8; G.spawnT = 1e9; G.enemies.length = 0; tick(); } render(1);
          const at = d => { const x = G.p.x + 3 + d * T, tx = floor(x / T); return hidByDark(x, (heights[tx] - 1) * T); };
          const out = { in11: [at(-11), at(11)], out22: [at(-22), at(22)] }; inv.fill(null); G.clock = .3; return out; })()""")
    check('9 a torch far out shows what stands on the ground 11 tiles each way, and not 22', r == {'in11': [False, False], 'out22': [True, True]}, r)
    # (the form for a new world no longer asks THE DARK: a town never reads it. What the earlier game's own form starts it at)
    r = await h.ev("(() => { const out = {}; const keep = SETTINGS.diff; for (const d of ['easy', 'normal', 'hard']) { SETTINGS.diff = d; out[d] = DARK_N[darkPre()]; } SETTINGS.diff = keep; return out; })()")
    check('9 THE DARK starts at TRUE, or at CRUEL for a HARD player', r == {'easy': 'TRUE', 'normal': 'TRUE', 'hard': 'CRUEL'}, r)
    # 10. reading pays
    r = await h.ev("""(() => { G.boss = null; G.seal = null; goto0(SHRINE_X - 6); G.enemies.length = 0; spawnBoss(); const b = G.boss, p = G.p, gy = b.gy; b.invuln = false; b.cd = 1e9; b.rockT = 1e9;
        for (const f of b.fists) { f.state = 'rest'; f.t = 0; }
        const stand = (st, y, n) => { let hits = 0; for (let i = 0; i < n; i++) { b.state = st; b.t = 1; b.y = b.py = y; b.x = b.px = p.x + 3 - b.w / 2; p.y = p.py = (st === 'idle' ? b.y + 4 : gy - p.h); p.vx = p.vy = 0; p.inv = 0; p.iDodge = 0; p.hurtT = 0; const hp = p.hp; tick(); if (p.hp < hp) hits++; p.hp = p.maxhp; } return hits; };
        const tired = stand('tired', gy - b.h - 5, 30), low = stand('descend', gy - b.h, 30), jump = stand('idle', gy - 80, 10);
        // every blow, onto a player in a dodge's window
        const dodged = kind => { let lost = 0; G.projs.length = 0; const f = b.fists[0]; b.fists[1].state = 'rest'; f.state = 'rest'; b.state = 'idle'; b.y = b.py = gy - 80; b.x = b.px = p.x + 3 - b.w / 2 - 120;
          for (let i = 0; i < 24; i++) { p.y = p.py = gy - p.h; p.vx = p.vy = 0; p.inv = 0; p.iDodge = 10; p.hurtT = 0; const cx = p.x + 3;
            if (i === 0) { if (kind === 'slam') { f.state = 'slam'; f.t = 0; f.vy = 4; f.x = cx - f.w / 2; f.y = gy - 50; }
              else if (kind === 'sweep') { f.state = 'sweep'; f.t = 0; f.x = cx + 30; f.y = gy - f.h - 1; }
              else if (kind === 'wave') spawnProj({ type: 'shock', x: cx + 30, y: gy - 4, vx: -3, vy: 0, r: 5, dmg: 13, life: 48, pierce: true });
              else if (kind === 'rock') spawnProj({ type: 'rock', x: cx, y: gy - 60, vx: 0, vy: 2, g: .11, r: 4, dmg: 12, life: 220 });
              else if (kind === 'bolt') spawnProj({ type: 'bolt', x: cx + 40, y: p.y + 10, vx: -2.3, vy: 0, r: 3, dmg: 10, life: 170, reflect: true }); }
            const hp = p.hp; tick(); lost += hp - p.hp; p.hp = p.maxhp; if (kind === 'sweep') f.y = gy - f.h - 1; }
          f.state = 'rest'; return lost; };
        const out = { tired, low, jump }; for (const k of ['slam', 'sweep', 'wave', 'rock', 'bolt']) out[k] = dodged(k);
        // and the same slam onto a player who stands there
        out.slamStood = (() => { const f = b.fists[0]; let lost = 0; for (let i = 0; i < 24; i++) { p.y = p.py = gy - p.h; p.vx = p.vy = 0; p.iDodge = 0; if (i === 0) { p.inv = 0; f.state = 'slam'; f.t = 0; f.vy = 4; f.x = p.x + 3 - f.w / 2; f.y = gy - 50; } const hp = p.hp; tick(); lost += hp - p.hp; p.hp = p.maxhp; } return lost; })();
        despawnBoss(); G.projs.length = 0;
        // in Free Forge the dark tunes no Warden: its body hurts as it always did, tired or not
        WORLD.mode = 1; try { spawnBoss(); const b2 = G.boss; b2.invuln = false; b2.cd = 1e9; b2.rockT = 1e9; for (const f of b2.fists) { f.state = 'rest'; f.t = 0; }
          let hits = 0; for (let i = 0; i < 30; i++) { b2.state = 'tired'; b2.t = 1; b2.y = b2.py = b2.gy - b2.h - 5; b2.x = b2.px = p.x + 3 - b2.w / 2; p.y = p.py = b2.gy - p.h; p.vx = p.vy = 0; p.inv = 0; p.iDodge = 0; p.hurtT = 0; const hp = p.hp; tick(); if (p.hp < hp) hits++; p.hp = p.maxhp; }
          out.ffTired = [hits, !!b2.bt]; despawnBoss(); } finally { WORLD.mode = 0; }
        G.projs.length = 0; return out; })()""")
    check('10 in Free Forge the Warden is untuned and its body hurts as before, tired or not', r['ffTired'][0] > 0 and not r['ffTired'][1], r['ffTired'])
    check('10 the Warden: no body blow while it lies open or low, one where you jump into it; a dodge takes every blow', r['tired'] == 0 and r['low'] == 0 and r['jump'] > 0 and all(r[k] == 0 for k in ('slam', 'sweep', 'wave', 'rock', 'bolt')) and r['slamStood'] > 0, r)
    r = await h.ev("""(() => { goto0(SHRINE2_X - 6); startDuel(); const v = G.duel, p = G.p; p.maxhp = 100; const one = (by, d) => { p.hp = p.maxhp; p.inv = 0; p.iDodge = 0; p.hurtT = 0; p.taken = 0; p.atk = null; p.state = 'normal'; hurtFighter(p, d, v.x, { by, pvp: !!by }); return p.maxhp - p.hp; };
        const out = { vesper: one(v, 90), small: one(v, 8), other: one(null, 90) };
        one(v, 8); out.after = [p.inv, p.hurtT];   // (no blow of hers lands again until you have been on your feet a while)
        v.ai.chainN = 3; v.ai.atkCd = 0; p.hp = p.maxhp; p.inv = 0; p.iDodge = 10; p.state = 'dodge'; p.perfected = false; out.dodged = hurtFighter(p, 20, v.x, { by: v, pvp: true }); out.chain = [v.ai.chainN, v.ai.atkCd];
        p.iDodge = 0; p.state = 'normal'; endDuel(false); G.says.length = 0; p.hp = p.maxhp; return out; })()""")
    check('10 one blow of Vesper takes at most 30% of you (a small one is as it was; others are not capped)', r['vesper'] <= 30 and r['small'] < 20 and r['other'] > 30, r)
    check('10 after a blow of Vesper\'s you are on your feet a while before the next can land; a blow of hers you dodge breaks her chain', r['after'][0] >= r['after'][1] + 12 and r['dodged'] is False and r['chain'][0] == 0 and r['chain'][1] >= 30, r)
    # every blow of Vesper's (and of her echoes) winds up at least the tell floor and more (BT.vesper.tellX), lit pale while it does
    r = await h.ev("""(() => { goto0(SHRINE2_X - 6); startDuel(); const v = G.duel, p = G.p; vesperEcho(v, 1); const L = [], seen = new Set(); let tint = 0;
        const dF = drawEnt; drawEnt = function (n, w, hh, fn, x, y, o) { if (o && o.tint === TELL_TINT) tint++; return dF.apply(this, arguments); };
        try { for (let i = 0; i < 60 * 25; i++) { p.hp = p.maxhp; p.inv = 99; p.dead = false; G.cine = null; G.dialog = null; tick(); for (const f of G.fighters) { const a = f.atk; if ((f === v || f.echo) && a) { if (!seen.has(a)) { seen.add(a); a._w = 0; L.push(a); } if (a.phase === 0) a._w++; else a._on = 1; } } if (tint < 3 && v.atk && v.atk.phase === 0 && v.atk.pt > 2) render(1); } }
        finally { drawEnt = dF; }
        const want = TELLF() + BT.vesper.tellX, ws = L.filter(a => a._on).map(a => a._w);   // (the blows that came: one she broke off in its wind-up never struck)
        endDuel(false); G.says.length = 0; p.hp = p.maxhp; p.inv = 0;
        WORLD.mode = 1; let ff; try { startDuel(); ff = [G.duel.tellW, G.duel.dmgMul]; endDuel(false); } finally { WORLD.mode = 0; } G.says.length = 0;
        return { n: ws.length, min: ws.length ? Math.min(...ws) : 0, want, tint, ff }; })()""")
    check('10 every blow of Vesper\'s and her echoes\' winds up at least the tell floor and more (and shows it pale); Free Forge\'s Vesper is as she was', r['n'] >= 8 and r['min'] >= r['want'] - 1 and r['tint'] > 0 and r['ff'][0] is None and r['ff'][1] == .62, r)
    # her poise: a light blow in her wind-up or while she stands ready neither stops nor moves her; a heavy on the bright glint
    # does, and so does any blow while she reels or just after you dodged one of hers; Free Forge's Vesper flinches as before.
    # A clash is a read: only a blow begun in the second half of her tell, by a hand that had stopped, turns hers aside
    r = await h.ev("""(() => { goto0(SHRINE2_X - 6); startDuel(); const v = G.duel, p = G.p; let n = 0; G.p.x = v.x - 14;
        while (!(v.atk && v.atk.phase === 0 && v.atk.pt >= 3) && n++ < 600) { p.hp = p.maxhp; p.inv = 99; p.dead = false; G.cine = null; G.dialog = null; tick(); }
        const hit = (atk) => { const h0 = v.hp; p.atk = atk; v.inv = 0; v.iDodge = 0; hurtFighter(v, 10, p.x + 3, { by: p, pvp: true }); p.atk = null; return h0 - v.hp; };
        const a0 = v.atk, out = { found: !!a0 }; out.light = [hit(null), v.atk === a0 && !!a0, v.hurtT | 0];
        out.heavy = [hit({ btn: 'H', beat: 2, phase: 1, pt: 1, m: {}, hits: new Map() }), v.atk === null, v.hurtT > 0];
        v.hurtT = 0; v.state = 'normal'; v.atk = null; v.openT = 0; out.ready = [hit(null), v.hurtT | 0];
        v.hurtT = 0; blowRead(v); out.afterRead = [hit(null), v.hurtT > 0];
        const T0 = 1000, g = { tellW: 20, atk: { phase: 0, t0: T0 } };
        out.read = [rigRead(g, { t0: T0 + 5, free: T0 + 4 }), rigRead(g, { t0: T0 + 12, free: T0 + 6 }), rigRead(g, { t0: T0 + 12, free: T0 - 3 })];
        endDuel(false); G.says.length = 0; p.hp = p.maxhp; p.inv = 0;
        WORLD.mode = 1; try { startDuel(); const w = G.duel; w.atk = { phase: 0, pt: 3, m: {}, hits: new Map(), W: {} }; w.state = 'attack'; const h0 = w.hp; hurtFighter(w, 10, p.x + 3, { by: p, pvp: true }); out.ff = [h0 - w.hp, w.atk === null]; endDuel(false); } finally { WORLD.mode = 0; } G.says.length = 0;
        return out; })()""")
    check('10 Vesper\'s poise: a light blow in her tell hurts but does not stop her; a heavy on the bright glint does; standing ready she does not flinch, after a read she does; Free Forge\'s Vesper flinches as before',
          r['found'] and r['light'][0] > 0 and r['light'][1] and r['light'][2] == 0 and r['heavy'][0] > 0 and r['heavy'][1] and r['heavy'][2] and r['ready'][0] > 0 and r['ready'][1] == 0 and r['afterRead'][0] > 0 and r['afterRead'][1] and r['ff'][0] > 0 and r['ff'][1], r)
    check('10 a clash with Vesper is a read: not a blow begun early in her tell, nor one swung on from before it; one begun late by a hand that had stopped', r['read'] == [False, True, False], r['read'])
    # 11. the cost of the dark
    r = await h.ev("""(() => { const rec = () => { const q = { n: 0, big: 0, img: 0, globalAlpha: 1, fillStyle: '', globalCompositeOperation: 'source-over', imageSmoothingEnabled: true,
          drawImage(im, x, y, w, hh) { q.n++; q.img++; if ((w === undefined ? im.width : w) * (hh === undefined ? im.height : hh) >= VS.W * VS.H * .5) q.big++; }, fillRect(x, y, w, hh) { q.n++; if (w * hh >= VS.W * VS.H * .5) q.big++; } }; return q; };
        const at = (d, clock) => { goto0(SPAWN_X + d); G.enemies.length = 0; G.fighters = G.fighters.filter(f => f === G.p); inv.fill(null); for (let i = 0; i < 400; i++) { G.clock = clock; G.spawnT = 1e9; G.p.inv = 99; tick(); }
          render(1); const v = rec(), g = rec(); drawVig(v, VS.W, VS.H); gradePass(g, VS.W, VS.H, G.cam.x, G.cam.y); return { fv: +G.fv.toFixed(2), vig: v.big, mistBands: g.img, grade: g.big }; };
        const out = { day6k: at(6000, .3), lamps: at(1500, .82), night6k: at(6000, .82), home: at(6, .82) };
        // the morning's mist keeps its bands out past the Edge (the far night's haze does not take their place)
        const wt0 = WT.mist, on0 = WT_ON; WT.mist = 1; WT_ON = true; try { out.dawn = [at(2300, .02), at(1360, .98), at(6000, .0)]; } finally { WT.mist = wt0; WT_ON = on0; }
        // walking out at night: how often the backdrop's layers are tinted again
        const B0 = bgLayer; let built = 0; const seen = new Set(); window.bgLayer = function (k, col, hiA) { const t = BGT[k], key0 = t && t.key; const c = B0.apply(this, arguments); if (BGT[k].key !== key0) built++; seen.add(k); return c; };
        try { goto0(SPAWN_X + 1300); G.clock = .82; for (let i = 0; i < 30; i++) tick(); render(1); built = 0; let f0 = G.fv, steps = 0;
          const tones = new Set(); for (let d = 1300; d <= 2700; d += 4) { goto0(SPAWN_X + d); G.clock = .82; updateSun(); tickDanger(); render(1); if (round(G.fv * 16) !== round(f0 * 16)) { steps++; f0 = G.fv; }
            const top = [40, 30, 90], bot = [70, 60, 120]; skyTone(top, bot, 0); tones.add(top.concat(bot).map(v => v.toFixed(3)).join()); }
          out.walk = { built, steps, layers: seen.size, tones: tones.size }; }
        finally { window.bgLayer = B0; }
        return out; })()""")
    check('11 the dark costs few full-screen passes: one far out by day, at most two on the Lamp Road at night and no mist bands, one far out at night, one at home',
          r['day6k']['vig'] == 1 and r['lamps']['vig'] <= 2 and r['lamps']['mistBands'] == 0 and r['night6k']['vig'] <= 1 and r['home']['vig'] == 1, r)
    check('11 at dawn the mist lies in bands past the Edge too (+2300, +1360 and +6000 in a misty world), not only a dark haze', all(d['mistBands'] > 0 for d in r['dawn']), r['dawn'])
    w = r['walk']
    check('11 walking out at night the sky\'s colours (the backdrop\'s tint keys) move in sixteenths, so its layers are tinted again only when the far-ness crosses one', w['tones'] <= 17 and w['built'] <= (w['steps'] + 1) * w['layers'], w)
    await with_a_friend(h)
    r = await h.ev("window.__oops")
    check('9 nothing went wrong in a tick', not r, r[:3])
    errs = [e for e in h.errs if 'favicon' not in e]
    check('the page threw nothing', not errs, errs[:5])
    await h.stop()
    print('ALL PASS' if not FAILS else 'FAILED: ' + ', '.join(FAILS))
    if FAILS: sys.exit(1)
asyncio.run(main())
