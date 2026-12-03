# The dark (v3), as a person sees it: part C's picture sheets (SPEC 7.4) and the night luminance of SPEC 7.3.
#   tests/screenshots/danger_nights.png   night at the village, +900, +2500, +6000, and the Old (+9000) with a torch
#   tests/screenshots/danger_threats.png  a wolf pack; the stalker's eyes at the rim of your light; the five new tells (Descend,
#                                         Mirror Step, the Bellows, Furnace Breath, Root Line); a cairn
# Night luminance is the mean of the whole 1280x720 view (0-255) after the night has settled, no creatures about, under a dry
#   sky (the year's rain is chance, and its clouds brighten the far night). SPEC 7.3's table
#   (village 35 +-3, Near 30-40, Far 14-22, Old 8-14, Old with a torch >= 22) was measured with MAP_danger's probe, whose scale
#   reads this village at 35; this view reads it at about 23.6 (the same on the trunk), so the values are printed both raw and
#   x 35 / village. Checked: far out at night is darker than the village (Far and Old at most .7 of it). The dark starts at the
#   Edge (farV), so on the MAP scale: the Near (+600) reads 30-40 like home; the Far (+4000, +6000) 14-22; the Old (+9000) at most
#   20 (SPEC's 8-14 is not reached on this seed: a glowing forest stands there). The trunk itself reads about 37-42 at
#   +4000..+11000 on this seed (bright biomes), so the dark takes about two thirds of it away there.
# A torch far out (the owner's call after round two, over SPEC 7.3's whole-view ">= 22"): it lights the ground and what stands on
#   it about a dozen tiles each way and leaves the sky and the far hills dark. So at +6000 and +9000 here, and at +6000 in two more
#   worlds (2024, 777), each with and without a torch, in the same dry night: the ground near you (+-180 px round the feet, from
#   10 px over them to 90 under) reads at least 1.6x and 6 more than without one; the sky band (rows 40-260) at most 3 more; and
#   the ground past 300 px each side at most 3 more (the dark closes in beyond the torch).
# The weather is pinned dry for every night here (rain brightens the far night and makes it flaky); the test exits 1 if any
#   check fails.
import asyncio, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from harness import H, sheet
from where import shot
from PIL import ImageStat

def mean(im, box): return ImageStat.Stat(im.convert('L').crop(tuple(int(v) for v in box))).mean[0]
# a night's three readings: the ground near the player, the sky band, the ground past 300 px each side
async def bands(h, im):
    x, y = await h.ev("[(G.p.x + 3 - G.rcx) * VS.s, (G.p.y + 20 - G.rcy) * VS.s]")
    return {'near': round(mean(im, (x - 180, y - 10, x + 180, y + 90)), 1), 'sky': round(mean(im, (0, 40, 1280, 260)), 1),
            'far': round((mean(im, (0, y - 10, max(1, x - 300), y + 90)) + mean(im, (min(1279, x + 300), y - 10, 1280, y + 90))) / 2, 1)}

FAILS = []
def check(name, ok, got):
    print(('PASS ' if ok else 'FAILED ') + name + ': ' + str(got))
    if not ok: FAILS.append(name)

GOTO = """window.goto0 = (tx, ty) => { const p = G.p; streamTo(tx * T, true); if (ty === undefined) ty = heights[tx] - 3; p.x = p.px = tx * T + 1; p.y = p.py = ty * T; let n = 0; while (boxHits(p.x, p.y, p.w, p.h) && n++ < 80) { p.y -= T; p.py = p.y; } p.vx = p.vy = 0; snapCam(); G.cam.px = G.cam.x; G.cam.py = G.cam.y; };
window.clear0 = () => { G.enemies.length = 0; G.fighters = G.fighters.filter(f => f === G.p); G.projs.length = 0; G.ev = null; G.amb = null; G.wx = null; G.wxT = 1e9; }; 1"""
HOLD = "G.p.inv = 99999; G.p.hp = G.p.maxhp; G.cine = null; G.banner = null; G.says.length = 0; G.sayCur = null; G.spawnT = 1e9; G.wx = null; G.wxT = 1e9;"

async def main():
    h = await H().start(seed=4242, size=1)
    await h.ev("SETTINGS.diff = 'normal'; if (typeof tickWeatherWays === 'function') tickWeatherWays = () => { }; G.devT = 1e9; 1")
    await h.ev(GOTO)
    # ---------- the nights ----------
    ims, labels, lum, bd = [], [], {}, {}
    for name, d, torch in [('village', 0, 0), ('Near +600', 600, 0), ('+900', 900, 0), ('+2500', 2500, 0), ('Far +4000', 4000, 0), ('+6000', 6000, 0), ('+6000, a torch', 6000, 1), ('Old +9000', 9000, 0), ('Old +9000, a torch', 9000, 1)]:
        await h.ev("(() => { clear0(); goto0(SPAWN_X + %d); inv.fill(null); %s G.clock = .8; updateSun(); })()" % (d, "inv[0] = { id: 'torch', n: 1 }; G.sel = 0;" if torch else ""))
        await h.step(600, HOLD + " G.clock = .8; G.p.vx = 0; clear0();")
        im = await h.shot(); v = ImageStat.Stat(im.convert('L')).mean[0]; lum[name] = round(v, 1); bd[name] = await bands(h, im)
        if name in ('village', '+900', '+2500', '+6000', '+6000, a torch', 'Old +9000, a torch'): ims.append(im.resize((640, 360))); labels.append('night: %s  (luminance %.0f)' % (name, v))
    print('night luminance', lum)
    k = 35 / max(1, lum['village']); print('night luminance x %.2f (MAP scale):' % k, {n: round(v * k, 1) for n, v in lum.items()})
    check('far out at night is darker than the village', lum['Far +4000'] <= .7 * lum['village'] and lum['Old +9000'] <= .7 * lum['village'], lum)
    M = {n: v * k for n, v in lum.items()}
    check('the Near at night reads like home (30-40 on the MAP scale)', 30 <= M['Near +600'] <= 40, round(M['Near +600'], 1))
    check('the Far at night reads 14-22', all(14 <= M[n] <= 22 for n in ('Far +4000', '+6000')), [round(M['Far +4000'], 1), round(M['+6000'], 1)])
    check('the Old at night at most 20', M['Old +9000'] <= 20, round(M['Old +9000'], 1))
    sheet(ims, 2, shot('danger_nights.png'), labels)
    # a torch far out lights the ground near you, not the sky, and the dark closes in beyond it: here at +6000 and +9000, and at
    # +6000 in two more worlds
    tp = {'4242 +6000': (bd['+6000'], bd['+6000, a torch']), '4242 +9000': (bd['Old +9000'], bd['Old +9000, a torch'])}
    for seed, d in [(2024, 6000), (777, -6000)]:
        await h.ev("Object.assign(WORLD, { id: 'dl%d', name: 'Dark %d', seed: %d, size: 1, shape: 0, mode: 0, arena: false }); startWorld(null); 1" % (seed, seed, seed))
        for i in range(100):
            if await h.ev("G.state") in ('intro', 'play'): break
            await h.pg.wait_for_timeout(100)
        await h.ev("G.manual = true; if (G.state === 'intro') beginPlay(true); G.says.length = 0; G.sayCur = null; G.time = 700; G.spawnT = 1e9; G.cine = null; G.devT = 1e9; SETTINGS.diff = 'normal'; 1")
        await h.ev(GOTO)
        pair = []
        for torch in (0, 1):
            await h.ev("(() => { clear0(); goto0(SPAWN_X + %d); inv.fill(null); %s G.clock = .8; updateSun(); })()" % (d, "inv[0] = { id: 'torch', n: 1 }; G.sel = 0;" if torch else ""))
            await h.step(600, HOLD + " G.clock = .8; G.p.vx = 0; clear0();")
            pair.append(await bands(h, await h.shot()))
        tp['%d %+d' % (seed, d)] = tuple(pair)
    print('a torch far out, without / with (raw):', tp)
    check('a torch far out lights the ground near you (at least 1.6x and +6 over none) at every spot', all(t['near'] >= 1.6 * n['near'] and t['near'] >= n['near'] + 6 for n, t in tp.values()), {k: (n['near'], t['near']) for k, (n, t) in tp.items()})
    check('a torch far out leaves the sky dark (the sky band at most 3 over none) at every spot', all(t['sky'] <= n['sky'] + 3 for n, t in tp.values()), {k: (n['sky'], t['sky']) for k, (n, t) in tp.items()})
    check('beyond a torch the dark closes in (the ground past 300 px at most 3 over none) at every spot', all(t['far'] <= n['far'] + 3 for n, t in tp.values()), {k: (n['far'], t['far']) for k, (n, t) in tp.items()})
    await h.ev("Object.assign(WORLD, { id: 'test', name: 'Test', seed: 4242, size: 1, shape: 0, mode: 0, arena: false }); startWorld(null); 1")
    for i in range(100):
        if await h.ev("G.state") in ('intro', 'play'): break
        await h.pg.wait_for_timeout(100)
    await h.ev("G.manual = true; if (G.state === 'intro') beginPlay(true); G.says.length = 0; G.sayCur = null; G.time = 700; G.spawnT = 1e9; G.cine = null; G.devT = 1e9; SETTINGS.diff = 'normal'; 1")
    await h.ev(GOTO)
    # ---------- the threats ----------
    ims, labels = [], []
    # a wolf pack at +3000 at night: half from each side
    await h.ev("(() => { clear0(); goto0(SPAWN_X + 3000); inv.fill(null); G.clock = .8; updateSun(); const x = floor((G.p.x + 3) / T), y = floor((G.p.y + 10) / T); spawnPack(4, x + 16, groundSpot(x + 16, y, false), x, y, false); })()")
    await h.step(50, HOLD + " G.clock = .8;")
    ims.append((await h.pcrop(320, 180)).resize((640, 360))); labels.append('an ashen wolf pack, +3000, night: half from each side')
    # the stalker at the rim of your light, behind you
    await h.ev("(() => { clear0(); goto0(SPAWN_X + 6000); G.clock = .8; updateSun(); G.p.face = 1; const x = floor((G.p.x + 3) / T) - 13; const e = spawnMob('stalker', x, groundAt(x)); e.state = 'shadow'; })()")
    await h.step(40, HOLD + " G.clock = .8; G.p.face = 1; for (const e of G.enemies) if (e.type === 'stalker') { e.state = 'shadow'; e.t = 1; }")
    ims.append((await h.pcrop(320, 180)).resize((640, 360))); labels.append('+6000 night: the stalker behind you, its eyes at the rim of your light')
    # Descend
    await h.ev("(() => { clear0(); goto0(SHRINE_X - 14); G.clock = .3; updateSun(); spawnBoss(); })()")
    await h.step(160, HOLD)
    await h.ev("(() => { const b = G.boss; b.hp = round(b.maxhp * .7); b.state = 'descendTele'; b.t = 0; for (const f of b.fists) f.state = 'rest'; })()")
    await h.step(22, HOLD)
    ims.append((await h.pcrop(240, 135)).resize((640, 360))); labels.append('the Warden: DESCEND (tell: it sinks, jaw open, dust)')
    await h.ev("despawnBoss(); clear0()")
    # Mirror Step
    await h.ev("(() => { goto0(SHRINE2_X - 6); startDuel(); })()")
    await h.step(60, HOLD)
    await h.ev("(() => { const v = G.duel; v.phase = 2; v.hp = round(v.maxhp * .5); v.echo1 = true; v.echoed = true; G.p.face = 1; v.mir = { x: G.p.x + 3 - 40, y: G.p.y + 10, t: 0 }; })()")
    await h.step(12, HOLD + " G.p.face = 1;")
    ims.append((await h.pcrop(240, 135)).resize((640, 360))); labels.append('Vesper: MIRROR STEP (tell: glass shimmer behind you)')
    await h.ev("endDuel(false); clear0()")
    # the Bellows
    await h.ev("(() => { streamTo(SPOTS.keeper.x * T, true); goto0(SPOTS.keeper.x - 16, SPOTS.keeper.y - 3); spawnKeeper(); })()")
    await h.step(130, HOLD)
    await h.ev("(() => { const k = G.boss; k.hp = round(k.maxhp * .2); k.state = 'bellowsPrep'; k.t = 0; k.rage = true; })()")
    await h.step(28, HOLD)
    ims.append((await h.crop('(G.boss.x + 6)', '(G.boss.y + 10)', 240, 135)).resize((640, 360))); labels.append('the Keeper: THE BELLOWS (tell: rising roar, embers drawn in)')
    await h.ev("(() => { G.boss.dead = true; G.boss = null; G.seal = null; clear0(); })()")
    # Furnace Breath and Root Line, in their worlds
    for d, label in [(1, 'the Tyrant: FURNACE BREATH (tell: mouth glows, then the cone)'), (2, 'the Rootmother: ROOT LINE (tell: the marks on the ground)')]:
        await h.ev("G.flags.dim%d = true; enterDim(%d, true); G.state = 'play'; G.cine = null; G.spawnT = 1e9; G.devT = 1e9;" % (d, d))
        await h.ev("goto0(DARENA_X - 12)"); await h.step(3)
        await h.ev("(() => { addItem(DIM_OFFER[DIMP[DIM].boss], 1); altarAct(); })()")
        await h.step(160, HOLD)
        if d == 1:
            await h.ev("(() => { const b = G.boss; b.phase = 2; b.state = 'breathPrep'; b.t = 0; G.p.x = G.p.px = b.x - 90; })()"); await h.step(22, HOLD)
            mid, my = "((G.p.x + G.boss.x + G.boss.w / 2) / 2)", "(G.p.y)"
            ims.append((await h.crop(mid, my, 240, 135)).resize((640, 360))); labels.append(label)
            await h.step(30, HOLD); ims.append((await h.crop(mid, my, 240, 135)).resize((640, 360))); labels.append('the Tyrant: FURNACE BREATH (the cone, turning after you)')
        else:
            await h.ev("(() => { const b = G.boss; b.phase = 2; b.state = 'rootline'; b.t = 0; })()"); await h.step(14, HOLD)
            ims.append((await h.pcrop(240, 135)).resize((640, 360))); labels.append(label)
            await h.step(40, HOLD); ims.append((await h.pcrop(240, 135)).resize((640, 360))); labels.append('the Rootmother: ROOT LINE (rising, one after another)')
        await h.ev("(() => { if (G.boss) bossGone(G.boss); clear0(); enterDim(0, true); G.state = 'play'; })()")
    # a cairn, at dusk
    await h.ev("(() => { clear0(); goto0(SPAWN_X + 3000); G.clock = .62; updateSun(); G.cairn = { x: round(G.p.x + 3 + 40), y: round(groundAt(floor((G.p.x + 43) / T)) * T), dim: 0, items: [['iron_ore', 10]] }; })()")
    await h.step(40, HOLD + " G.clock = .62;")
    ims.append((await h.pcrop(200, 112)).resize((640, 360))); labels.append('a cairn: the ash you left (+3000, dusk)')
    sheet(ims, 3, shot('danger_threats.png'), labels)
    errs = [e for e in h.errs if 'favicon' not in e]
    check('the page threw nothing', not errs, errs[:5])
    await h.stop()
    print('ALL PASS' if not FAILS else 'FAILED: ' + ', '.join(FAILS))
    if FAILS: sys.exit(1)
asyncio.run(main())
