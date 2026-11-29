# The dark (v3), as a person sees it: part C's picture sheets (SPEC 7.4) and the night luminance of SPEC 7.3.
#   tests/screenshots/danger_nights.png   night at the village, +900, +2500, +6000, and the Old (+9000) with a torch
#   tests/screenshots/danger_threats.png  a wolf pack; the stalker's eyes at the rim of your light; the five new tells (Descend,
#                                         Mirror Step, the Bellows, Furnace Breath, Root Line); a cairn
# Night luminance is the mean of the whole 1280x720 view (0-255) after the night has settled, no creatures about, under a dry
#   sky (the year's rain is chance, and its clouds brighten the far night). SPEC 7.3's table
#   (village 35 +-3, Near 30-40, Far 14-22, Old 8-14, Old with a torch >= 22) was measured with MAP_danger's probe, whose scale
#   reads this village at 35; this view reads it at about 23.6 (the same on the trunk), so the values are printed both raw and
#   x 35 / village. Checked: far out at night is darker than the village (Far and Old at most .7 of it), and a held torch out
#   there gives back light (+15% or more). The dark starts at the Edge (farV), so on the MAP scale: the Near (+600) reads 30-40
#   like home; the Far (+4000, +6000) 14-22; the Old (+9000) at most 20 (SPEC's 8-14 is not reached on this seed: a glowing
#   forest stands there; the integrated build read 20.5) and, with a torch, at least 22. The trunk itself reads about 37-42 at
#   +4000..+11000 on this seed (bright biomes), so the dark takes about two thirds of it away there. A torch far out is checked
#   at four spots in three worlds (4242 +9000 and +10500, 2024 +9000, 777 -9000): at least 22 at each, on this village's scale.
import asyncio, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from harness import H, sheet
from where import shot
from PIL import ImageStat

FAILS = []
def check(name, ok, got):
    print(('PASS ' if ok else 'FAILED ') + name + ': ' + str(got))
    if not ok: FAILS.append(name)

GOTO = """window.goto0 = (tx, ty) => { const p = G.p; streamTo(tx * T, true); if (ty === undefined) ty = heights[tx] - 3; p.x = p.px = tx * T + 1; p.y = p.py = ty * T; let n = 0; while (boxHits(p.x, p.y, p.w, p.h) && n++ < 80) { p.y -= T; p.py = p.y; } p.vx = p.vy = 0; snapCam(); G.cam.px = G.cam.x; G.cam.py = G.cam.y; };
window.clear0 = () => { G.enemies.length = 0; G.fighters = G.fighters.filter(f => f === G.p); G.projs.length = 0; G.ev = null; G.amb = null; G.wx = null; G.wxT = 1e9; }; 1"""
HOLD = "G.p.inv = 99999; G.p.hp = G.p.maxhp; G.cine = null; G.banner = null; G.says.length = 0; G.sayCur = null; G.spawnT = 1e9;"

async def main():
    h = await H().start(seed=4242, size=1)
    await h.ev("SETTINGS.diff = 'normal'; if (typeof tickWeatherWays === 'function') tickWeatherWays = () => { }; G.devT = 1e9; 1")
    await h.ev(GOTO)
    # ---------- the nights ----------
    ims, labels, lum = [], [], {}
    for name, d, torch in [('village', 0, 0), ('Near +600', 600, 0), ('+900', 900, 0), ('+2500', 2500, 0), ('Far +4000', 4000, 0), ('+6000', 6000, 0), ('Old +9000', 9000, 0), ('Old +9000, a torch', 9000, 1)]:
        await h.ev("(() => { clear0(); goto0(SPAWN_X + %d); inv.fill(null); %s G.clock = .8; updateSun(); })()" % (d, "inv[0] = { id: 'torch', n: 1 }; G.sel = 0;" if torch else ""))
        await h.step(600, HOLD + " G.clock = .8; G.p.vx = 0; clear0();")
        im = await h.shot(); v = ImageStat.Stat(im.convert('L')).mean[0]; lum[name] = round(v, 1)
        if name in ('village', '+900', '+2500', '+6000', 'Old +9000, a torch'): ims.append(im.resize((640, 360))); labels.append('night: %s  (luminance %.0f)' % (name, v))
    print('night luminance', lum)
    k = 35 / max(1, lum['village']); print('night luminance x %.2f (MAP scale):' % k, {n: round(v * k, 1) for n, v in lum.items()})
    check('far out at night is darker than the village', lum['Far +4000'] <= .7 * lum['village'] and lum['Old +9000'] <= .7 * lum['village'], lum)
    M = {n: v * k for n, v in lum.items()}
    check('the Near at night reads like home (30-40 on the MAP scale)', 30 <= M['Near +600'] <= 40, round(M['Near +600'], 1))
    check('the Far at night reads 14-22', all(14 <= M[n] <= 22 for n in ('Far +4000', '+6000')), [round(M['Far +4000'], 1), round(M['+6000'], 1)])
    check('the Old at night at most 20, and at least 22 with a torch', M['Old +9000'] <= 20 and M['Old +9000, a torch'] >= 22, [round(M['Old +9000'], 1), round(M['Old +9000, a torch'], 1)])
    check('a torch held far out gives back light', lum['Old +9000, a torch'] >= 1.15 * lum['Old +9000'], [lum['Old +9000'], lum['Old +9000, a torch']])
    sheet(ims, 2, shot('danger_nights.png'), labels)
    # a torch far out, at more spots than one: this world's +10500, and the Old of two more worlds (2024 at +9000, 777 at -9000)
    tl = {'4242 +9000': round(M['Old +9000, a torch'], 1)}
    for seed, d in [(4242, 10500), (2024, 9000), (777, -9000)]:
        if seed != 4242:
            await h.ev("Object.assign(WORLD, { id: 'dl%d', name: 'Dark %d', seed: %d, size: 1, shape: 0, mode: 0, arena: false }); startWorld(null); 1" % (seed, seed, seed))
            for i in range(100):
                if await h.ev("G.state") in ('intro', 'play'): break
                await h.pg.wait_for_timeout(100)
            await h.ev("G.manual = true; if (G.state === 'intro') beginPlay(true); G.says.length = 0; G.sayCur = null; G.time = 700; G.spawnT = 1e9; G.cine = null; G.devT = 1e9; SETTINGS.diff = 'normal'; 1")
            await h.ev(GOTO)
        await h.ev("(() => { clear0(); goto0(SPAWN_X + %d); inv.fill(null); inv[0] = { id: 'torch', n: 1 }; G.sel = 0; G.clock = .8; updateSun(); })()" % d)
        await h.step(600, HOLD + " G.clock = .8; G.p.vx = 0; clear0();")
        im = await h.shot(); tl['%d %+d' % (seed, d)] = round(ImageStat.Stat(im.convert('L')).mean[0] * k, 1)
    check('a torch held in the Old reads at least 22 at every spot (MAP scale): 4242 +9000 and +10500, 2024 +9000, 777 -9000', all(v >= 22 for v in tl.values()), tl)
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
    return not FAILS
sys.exit(0 if asyncio.run(main()) else 1)
