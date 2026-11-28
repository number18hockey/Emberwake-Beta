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
import asyncio, os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from harness import H

FAILS = []
PREY = {'ashhare', 'willowhen', 'mossdeer', 'wildpig'}   # the land's animals (main's PREY): they have room of their own
def check(name, ok, got):
    print(('PASS ' if ok else 'FAILED ') + name + ': ' + str(got))
    if not ok: FAILS.append(name)

GOTO = """window.goto0 = (tx, ty) => { const p = G.p; streamTo(tx * T, true); if (ty === undefined) ty = heights[tx] - 3; p.x = p.px = tx * T + 1; p.y = p.py = ty * T; let n = 0; while (boxHits(p.x, p.y, p.w, p.h) && n++ < 80) { p.y -= T; p.py = p.y; } p.vx = p.vy = 0; snapCam(); G.cam.px = G.cam.x; G.cam.py = G.cam.y; };
window.seeded = s => { let a = s >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
window.RND0 = Math.random; 1"""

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
    errs = [e for e in h.errs if 'favicon' not in e]
    check('the page threw nothing', not errs, errs[:5])
    await h.stop()
    print('ALL PASS' if not FAILS else 'FAILED: ' + ', '.join(FAILS))
asyncio.run(main())
