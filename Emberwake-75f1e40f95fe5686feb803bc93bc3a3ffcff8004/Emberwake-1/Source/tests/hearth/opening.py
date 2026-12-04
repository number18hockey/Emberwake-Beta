# The page opens straight on your town, seen from above: a cold hearth, an empty pack, and a road out into the trees.
# Walk out for wood, light the fire, raise the first roofs, see someone come in, and find it all still there after closing the page.
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town, WALK

t = Town()
s = t.js("({state: G.state, hearth: WORLD.hearth, fire: HS.fire, stock: HRES.map(r => HS.stock[r]), pack: hPackN(), folk: HS.folk.length, army: HS.army.length, goal: hGoal().t, you: !!HU.cmd, regs: HC.regs.length, sites: HC.sites.length, rivals: HS.rivals.length})")
t.check('the page opens on the town, and you stand in it', s['state'] == 'play' and s['hearth'] == 1 and s['you'], s)
t.check('you start with nothing: a cold hearth, an empty store, an empty pack, nobody', s['fire'] == 0 and sum(s['stock']) == 0 and s['pack'] == 0 and s['folk'] == 0 and s['army'] == 0, s)
t.check('the first thing asked of you is wood', 'WOOD' in s['goal'], s['goal'])
t.check('a country lies round it: fifteen stretches of ground, places in them, and three other wardens', s['regs'] == 15 and s['sites'] >= 30 and s['rivals'] == 3, s)
t.step(5); t.shot('hearth_opening.png')

# the old game is still in the build, behind ?classic
c = t.other('?classic')
c.wait_for_function("typeof G !== 'undefined' && G.state !== 'loading' && G.state !== 'boot'", timeout=60000)
cs = c.evaluate("({state: G.state, hs: !!HS})")
t.check('?classic opens the original sign-in board, with no town', cs['state'] == 'accounts' and not cs['hs'], cs)
c.close()

# out along the road with W A S D to the nearest fallen wood, and E held to gather it
log = t.js("(() => { const u = HU.cmd; let b = null, bd = 1e9; for (const n of HC.nodes) if (n.k === 'log') { const d = Math.hypot(n.x - u.x, n.y - u.y); if (d < bd) { bd = d; b = n; } } return [b.x, b.y, Math.round(bd)]; })()")
w = t.pg.evaluate(WALK, [log[0], log[1] + 6, 1500]); t.step(8)
lab = t.js("HWD.near && HWD.near.label")
t.check('the keys walk you every way, and fallen wood can be gathered', w[0] < 1500 and bool(lab), [log, w, lab])
got = t.pg.evaluate("() => { keys.KeyE = true; pressed.KeyE = true; let n = 0; while (n < 900 && HS.pack.wood < 6) { tick(); n++; } keys.KeyE = false; render(1); return [n, HS.pack.wood]; }")
t.check('holding E fills your pack with wood', got[1] >= 6, got)
for k in range(3):   # (a second and a third armful, for the first roofs)
    n = t.js("(() => { const u = HU.cmd; let b = null, bd = 1e9; for (const n of HC.nodes) if (n.k === 'log' && hNodeLeft(n) > 0) { const d = Math.hypot(n.x - u.x, n.y - u.y); if (d < bd) { bd = d; b = n; } } return b && [b.x, b.y]; })()")
    if not n: break
    t.pg.evaluate(WALK, [n[0], n[1] + 6, 1800]); t.step(8)
    t.pg.evaluate("() => { keys.KeyE = true; pressed.KeyE = true; let n = 0; while (n < 700 && HWD.near && HWD.near.hold && hPackN() < hPackCap()) { tick(); n++; } keys.KeyE = false; render(1); }")
t.shot('hearth_opening_wood.png')

# home, and the spark
w = t.pg.evaluate(WALK, [t.js("hMid()") + 10, 176, 4000]); t.step(10)
lab = t.js("HWD.near && HWD.near.label")
t.check('at the cold stones E offers to light the fire', bool(lab) and ('fire' in lab or 'light' in lab or 'spark' in lab), [w, lab])
t.pg.evaluate("() => { keys.KeyE = true; pressed.KeyE = true; for (let i = 0; i < 140 && !HS.fire; i++) tick(); keys.KeyE = false; for (let i = 0; i < 30; i++) tick(); render(1); }")
r = t.js("({fire: HS.fire, pack: hPackN(), wood: HS.stock.wood, goal: hGoal().t})")
t.check('wood from your pack lights the hearth', r['fire'] == 1, r)
t.shot('hearth_opening_fire.png')

# the first roofs, and the first to come in from the road
t.js("(() => { HS.stock.wood = 40; G.says = []; G.sayCur = null; })()")
t.check('a house and a store are marked out on the plots beside the fire', t.js("[hBuild('-1n', 'house'), hBuild('1n', 'store')]") == [True, True], t.js("JSON.stringify(HS.lots)"))
t.check('they go up by themselves', t.until("HS.lots['-1n'].lv === 1 && HS.lots['1n'].lv === 1", 9000), t.js("JSON.stringify(HS.lots)"))
t.check('someone sees the light and walks in', t.until("HS.folk.length >= 1", 12000), t.js("HS.come"))
t.step(30); t.shot('hearth_opening_first_roof.png')

# closing the page loses nothing
before = t.js("(() => { saveWorld(1); return {fire: HS.fire, lots: Object.keys(HS.lots).sort().join(), folk: HS.folk.map(f => f.n).sort().join(), wood: Math.round(HS.stock.wood), rivals: HS.rivals.map(r => r.n + ' of ' + r.hold).join(), sites: HC.sites.map(s => s.kind + s.reg).join()}; })()")
t.pg.wait_for_timeout(1500); t.reload(); t.step(3)
after = t.js("({fire: HS.fire, lots: Object.keys(HS.lots).sort().join(), folk: HS.folk.map(f => f.n).sort().join(), wood: Math.round(HS.stock.wood), rivals: HS.rivals.map(r => r.n + ' of ' + r.hold).join(), sites: HC.sites.map(s => s.kind + s.reg).join()})")
t.check('the town, the country and the other wardens are the same when the page is opened again', all(after[k] == before[k] for k in before), [before, after])
t.done()
