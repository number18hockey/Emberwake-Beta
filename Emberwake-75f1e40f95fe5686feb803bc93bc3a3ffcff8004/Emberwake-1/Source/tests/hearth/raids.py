# Who comes against the town, and what stands in their way: the two rival wardens, gates, the horn and the warning,
# posts at the alarm, a first probe fought off, an assault held at a gate, fire, thieves, a raid while you are away,
# the hearth sacked, a rival's camp broken and taken, and all of it still there after a reload.
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

# a raid asked for by name, with the wait before it cut short
RAID = "(() => { hRaidTick(); const R = HS.raid = hRaidPlan('%s', %d); if (!R) return null; hRaidHorn(R); R.warn = %d; return [R.k, R.side, R.n0]; })()"
BANNERS = "[G.banner, ...G.bannerQ].filter(Boolean).map(b => b.text)"   # (a banner waits its turn behind the one showing)
QUIET = "(() => { HS.doused = 0; G.bannerQ.length = 0; for (const f of G.fighters) if (f.raider) f.gone = true; HS.raid = null; TOWN.report = null; G.banner = null; for (const a of HS.army) { a.dn = null; a.w = 0; if (a.f && !a.f.dead) a.f.hp = a.f.maxhp; } HS.nextRaid = 1e9; G.says = []; G.sayCur = null; })()"

t = Town()
t.grow(); t.js("(() => { for (const a of HS.army) a.tr = 1; HS.nextRaid = 1e9; })()"); t.step(30)
r = t.js("HS.rivals.map(q => [q.side, q.trait in HRT, q.str >= 1, q.out])")
t.check('two other wardens hold the road, one each way', len(r) == 2 and sorted(q[0] for q in r) == [-1, 1] and all(q[1] and q[2] and not q[3] for q in r), r)

# gates
r = t.js("(() => { const w0 = HS.stock.wood, why = hGateWhy(1), ok = hGateRaise(1), g = hGateOf(1); return [why, ok, g.lv, g.hp, w0 - HS.stock.wood, hGateBars(hGateX(1) + 20), hGateBars(hGateX(1) - 20), hGateBars(hGateX(-1) - 20)]; })()")
t.check('a palisade gate closes the east road for forty wood', r == ['', True, 1, 480, 40, True, False, False], r)

# the horn, the warning, the posts
t.js("HS.nextRaid = 1"); t.step(3)
r = t.js("(() => { const R = HS.raid; return R ? [R.k, R.st, R.warn, R.n0 >= 3] : null; })()")
t.check('the first to come is a probe, seen far off from the watchtower', r == ['probe', 'warn', 2700, True] and 'A PROBE' in t.js(BANNERS), [r, t.js(BANNERS)])
side = t.js("HS.raid.side")
r = t.js("HS.army.map(a => Math.sign(hPostX(a) - hMid()))")
t.check('at the horn every post is on the road it sounded from', all(q == side for q in r), [side, r])
t.shot('hearth_raid_horn.png')
t.key('Tab'); t.step(20)
t.js("(() => { HS.raid.warn = HS.raid.t + 20; G.p.x = hMid() - HS.raid.side * 30; G.p.px = G.p.x; snapCam(); })()"); t.step(140)
r = t.js("[HS.raid.st, G.fighters.filter(f => f.raider && f.team === 'r').length]")
t.check('then they are on the road', r[0] == 'on' and r[1] >= 3, r)
ok = t.until("!HS.raid", 9000)
r = t.js("[HS.raids, HS.won, TOWN.report && TOWN.report.title, TOWN.report && TOWN.report.lines.length, HS.army.length + HS.fallen.length]")
t.check('six soldiers and two towers see off a probe', ok and r[0] == 1 and r[1] == 1 and r[2] == 'THE RAID IS BROKEN', r)
t.check('and what happened is told afterwards, with nobody unaccounted for', (r[3] or 0) >= 3 and r[4] == 6, r)
t.step(200); t.shot('hearth_raid_report.png')
t.check('a rival beaten grows stronger for the next time', t.js("HS.rivals.some(q => q.beat === 1 && q.str > 1.5)"), t.js("HS.rivals.map(q => [q.beat, q.str])"))

# an assault held at the gate
t.js(QUIET)
t.js("(() => { G.p.x = hMid() + 120; G.p.px = G.p.x; snapCam(); HS.rivals.find(q => q.side === 1).str = 4; })()")
r = t.js(RAID % ('assault', 1, 20))
t.check('an assault comes behind a captain', r is not None and r[0] == 'assault' and r[2] >= 5 and t.js("HS.raid.wave.some(w => w[0] === 'captain')"), r)
t.until("HS.raid && HS.raid.st === 'on' && !HS.raid.wave.length", 900, 10); t.step(420)
g = t.js("(() => { const gx = hGateX(1), out = G.fighters.filter(f => f.raider && !f.dead && !f.gone); return [Math.round(HS.gate.e.hp), out.length, out.filter(f => f.x + 3 < gx).length, HS.army.filter(a => a.f && !a.f.dead && a.f.x + 3 > gx + 12).length]; })()")
t.check('a standing gate holds them outside, and they hack at it', 0 < g[0] < 480 and g[1] >= 3 and g[2] == 0, g)
t.check('nobody of yours walks out through it to be cut down', g[3] == 0, g)
t.shot('hearth_raid_gate.png')
t.js("(() => { hGateHurt(1, 1e4); })()"); t.step(200)
g = t.js("(() => { const gx = hGateX(1); return [HS.gate.e.hp, G.fighters.filter(f => f.raider && !f.dead && f.x + 3 < gx).length, HS.raid && HS.raid.log.gate]; })()")
t.check('the gate broken, they are in the street', g[0] == 0 and g[1] >= 1 and g[2] == ['east'], g)
t.js(QUIET); t.step(30)
t.check('by day a broken gate is mended out of the wood store', t.js("(() => { while (G.dn < .5) tick(); const h0 = HS.gate.e.hp; for (let i = 0; i < 600; i++) hGateTick(), G.time++; return HS.gate.e.hp > h0; })()"))

# fire
r = t.js("(() => { hSetFire('-1n'); const a = HS.lots['-1n'].fire; hPutOut('-1n', 'You'); return [a, HS.lots['-1n'].fire]; })()")
t.check('a building can be set alight, and beaten out', r == [1, 0], r)
r = t.js("(() => { hSetFire('-1n'); const L = HS.lots['-1n'], lv0 = L.lv; HS.raid = hRaidPlan('probe', -1); HS.raid.st = 'on'; for (let i = 0; i < 1705; i++) hFireTick(); const lv1 = HS.lots['-1n'] ? HS.lots['-1n'].lv : 0, log = HS.raid.log.burned.length; HS.raid = null; return [lv0, lv1, log, L.fire]; })()")
t.check('left to burn through a raid, a cottage is gutted to a tent', r == [2, 1, 1, 0], r)
r = t.js("(() => { hSetFire('-2n'); HS.raid = hRaidPlan('probe', -1); HS.raid.st = 'on'; HS.lots['-2n'].bucket = 1; for (let i = 0; i < 430; i++) hFireTick(); HS.raid = null; return [HS.lots['-2n'].fire, HS.lots['-2n'].lv]; })()")
t.check('a bucket line ordered in time puts it out', r == [0, 2], r)
r = t.js("(() => { hSetFire('1n'); for (let i = 0; i < 430; i++) hFireTick(); return [HS.lots['1n'].fire, HS.lots['1n'].lv]; })()")
t.check('with no raid on, the town puts a fire out by itself', r == [0, 2], r)

# thieves: nobody home to stop them
t.js(QUIET)
t.js("(() => { HS.keep = HS.army; HS.army = []; for (const f of G.fighters) if (f.soldier || f.watch) f.gone = true; HS.tw = [HS.lots['-3n'], HS.lots['3n']]; delete HS.lots['-3n']; delete HS.lots['3n']; hGateHurt(1, 1e4); G.p.x = hMid() + 260; G.p.px = G.p.x; snapCam(); HS.stock.wood = 200; })()"); t.step(5)
s0 = t.js("HRES.reduce((n, r) => n + HS.stock[r], 0)")
r = t.js(RAID % ('thieves', -1, 20))
t.until("HS.raid.st === 'on' && !HS.raid.wave.length", 600, 10); t.js("(() => { for (const f of G.fighters) if (f.raider && !f.rk.thief) f.gone = true; })()")   # (only the thieves: nobody to sit at the hearth)
ok = t.until("!HS.raid", 9000)
r2 = t.js("[HRES.reduce((n, r) => n + HS.stock[r], 0), TOWN.report && TOWN.report.title, TOWN.report && TOWN.report.lines.map(l => l[0]).join(' | '), TOWN.feed.map(f => f.text)]")
t.check('thieves get into the store and out again with what they can carry', r is not None and r[0] == 'thieves' and ok and s0 - r2[0] >= 10 and r2[1] == 'THEY ARE GONE' and 'taken' in (r2[2] or ''), [r, s0, r2])

# the hearth taken and held
t.js(QUIET)
t.js("(() => { G.p.x = hMid() + 270; G.p.px = G.p.x; snapCam(); Object.assign(HS.stock, { wood: 300, stone: 300, food: 150, iron: 90, ember: 9 }); HS.fuel = 1; HS.low = 0; })()")
r = t.js(RAID % ('probe', -1, 20))
ok = t.until("(HS.raid && HS.raid.sacked) || !HS.raid", 9000)
t.step(30)
r2 = t.js("[HS.raid ? HS.raid.sacked : -1, Math.round(HS.stock.stone), HS.low, hKinWhy()]")
t.check('raiders left alone at the hearth sack it: a third of the store, and the fire put out', ok and r2[0] == 1 and r2[1] == 198 and r2[2] == 1 and 'low' in r2[3], r2)
t.until("!HS.raid", 4000)
t.check('and that is told too', t.js("TOWN.report && TOWN.report.title") == 'THE HEARTH WAS SACKED', t.js("TOWN.report"))
t.js("(() => { HS.army = HS.keep; HS.lots['-3n'] = HS.tw[0]; HS.lots['3n'] = HS.tw[1]; HS.stock.wood = 250; HS.fuel = 1; HS.low = 0; })()")
t.js(QUIET)

# away when they come: the garrison answers for itself
n = t.js("HS.raids")
t.js("(() => { G.p.x = hMid() + 1100; G.p.px = G.p.x; streamTo(G.p.x, true); G.p.y = G.p.py = (groundAt(Math.floor(G.p.x / T)) - 3) * T; snapCam(); })()"); t.step(30)
r = t.js(RAID % ('assault', -1, 20)); t.step(60)
r2 = t.js("[HS.raid, HS.raids, TOWN.report && TOWN.report.title, %s]" % BANNERS)
t.check('a raid that comes while you are out on the road is settled by those you left', r2[0] is None and r2[1] == n + 1 and r2[2] in ('HEARTHHOLD HELD', 'HEARTHHOLD WAS RAIDED') and r2[2] in r2[3], r2)

# a rival's camp
t.js(QUIET)
r = t.js("(() => { const q = HS.rivals.find(q => q.side === 1 && !q.out), tx = hCampTx(q); G.p.x = tx * T - 300; G.p.px = G.p.x; streamTo(G.p.x, true); streamTo(tx * T, true); G.p.y = G.p.py = (groundAt(Math.floor(G.p.x / T)) - 3) * T; snapCam(); return [q.n, tx - SPAWN_X]; })()")
ok = t.until("HS.rivals.some(q => q.up && q.men && q.men.list.length >= 3)", 600, 10)
t.check('their camp lies out along the road, and it is held', ok and r[1] >= 180, r)
t.step(30); t.shot('hearth_raid_camp.png')
t.js("(() => { const q = HS.rivals.find(q => q.up); for (const f of q.men.list) killFighter(f, G.p); })()")
ok = t.until("HS.rivals.some(q => q.open && !q.out)", 400, 10)
t.check('with its garrison down, the camp is broken', ok, t.js("HS.rivals.map(q => [q.up, q.open, q.out])"))
r = t.js("(() => { const q = HS.rivals.find(q => q.open && !q.out), e0 = HS.stock.ember, i0 = HS.stock.iron, n0 = HS.rivals.length; G.p.x = hCampTx(q) * T; G.p.px = G.p.x; G.p.y = G.p.py = (groundAt(hCampTx(q)) - 3) * T; const o = interactables().find(o => /put out their fire/.test(o.label)); if (o) o.act(); return [!!o, q.out, HS.stock.ember - e0, HS.stock.iron - i0, HS.rivals.length - n0, hLand(), HS.rivals[HS.rivals.length - 1].far, HS.rivals[HS.rivals.length - 1].cd > 0]; })()")
t.check('put out their fire and light your own: the camp is yours, and someone new settles further out', r == [True, 1, 8, 14, 1, 1, 1, True], r)
r = t.js("(() => { HS.stock.wood = 100; HS.born -= 3; HS.dayN = hTownDay() - 1; hRaidTick(); return [HS.stock.wood, TOWN.feed.some(f => /Carts in/.test(f.text))]; })()")
t.check('carts come in from it each morning', r == [108, True], r)

# kept
t.js("(() => { G.p.x = hMid() - 20; G.p.px = G.p.x; streamTo(G.p.x, true); G.p.y = G.p.py = hGround() - 21; snapCam(); hSetFire('2n'); })()"); t.step(20)
before = t.js("(() => { saveWorld(1); return {rivals: HS.rivals.map(q => [q.n, q.side, q.trait, q.out, q.far, q.beat].join(':')).join(), gate: [HS.gate.e.lv, HS.gate.w.lv], raids: [HS.raids, HS.won], fire: !!HS.lots['2n'].fire}; })()")
t.pg.wait_for_timeout(1500); t.reload(); t.step(3)
after = t.js("({rivals: HS.rivals.map(q => [q.n, q.side, q.trait, q.out, q.far, q.beat].join(':')).join(), gate: [HS.gate.e.lv, HS.gate.w.lv], raids: [HS.raids, HS.won], fire: !!HS.lots['2n'].fire})")
t.check('the wardens, the gates, the count of raids and a house still burning are all there after a reload', before == after, [before, after])
t.done()
