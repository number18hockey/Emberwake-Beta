# The page opens straight on your town, seen from above: a cold hearth, an empty pack, and a road out into the trees.
# Walk out for wood, light the fire, raise the first roofs, see someone come in, and find it all still there after closing the page.
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town, WALK

t = Town(plans=True)   # (the plans as a player meets them: 98-craft.js)
s = t.js("({state: G.state, hearth: WORLD.hearth, fire: HS.fire, stock: HRES.map(r => HS.stock[r]), pack: hPackN(), folk: HS.folk.length, army: HS.army.length, goal: hGoal().t, you: !!HU.cmd, regs: HC.regs.length, sites: HC.sites.length, rivals: HS.rivals.length})")
t.check('the page opens on the town, and you stand in it', s['state'] == 'play' and s['hearth'] == 1 and s['you'], s)
t.check('you start with nothing: a cold hearth, an empty store, an empty pack, nobody', s['fire'] == 0 and sum(s['stock']) == 0 and s['pack'] == 0 and s['folk'] == 0 and s['army'] == 0, s)
t.check('the first thing asked of you is wood', 'WOOD' in s['goal'], s['goal'])
t.check('a country lies round it: forty-nine stretches of ground, seven by seven, places in them, and three other wardens', s['regs'] == 49 and s['sites'] >= 70 and s['rivals'] == 3, s)
r = t.js("[HS.cv, HC.cv, Math.max(...HC.regs.map(R => R.ring)), HC.regs.filter(R => R.ring === 3).length, HC.W, HC.H, HC.sanct && HC.sanct.list.length, SEED, HC.sanct && HC.sanct.list.map(p => p.k)]")
t.check('a world begun now lies in a square country, with a third ring of borderlands all about the second, and the sanctuary about the hearth', r[:2] == [4, 4] and r[2] == 3 and r[3] == 24 and r[4] == r[5] and r[6] == 8, r)
x0 = t.js('HU.cmd.x')
t.pg.keyboard.down('d'); t.step(30); t.pg.keyboard.up('d')
x1 = t.js('HU.cmd.x')
t.check('holding D moves the warden through the keyboard controls', x1 > x0 + 10, [x0, x1])
t.step(5); t.shot('hearth_opening.png')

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

# a world begun before the country grew (saved with no version of the country) keeps the country it was begun with, and
# keeps it when saved again; it has the sanctuary all the same
r = t.js("""(() => { const d = JSON.parse(JSON.stringify(hearthSave())); delete d.cv; delete d.sanct; hearthLoad(d); hearthBegin(false); const a = [HS.cv, HC.regs.length, Math.max(...HC.regs.map(R => R.ring)), HC.W, HC.sanct.list.length, HS.rivals.length];
  const e = JSON.parse(JSON.stringify(hearthSave())); hearthLoad(e); hearthBegin(false); return a.concat([e.cv, HC.regs.length]); })()""")
t.check('a world from before the wider country keeps its fifteen stretches, and the sanctuary is laid out in it too', r == [1, 15, 2, 7680, 8, 3, 1, 15], r)
r = t.js("""(() => { const d = JSON.parse(JSON.stringify(hearthSave())); d.cv = 2; hearthLoad(d); hearthBegin(false); const a = [HS.cv, HC.regs.length, HC.W > HC.H * 1.3];
  const e = JSON.parse(JSON.stringify(hearthSave())); hearthLoad(e); hearthBegin(false); return a.concat([e.cv, HC.regs.length]); })()""")
t.check('and one from before the country was made a square keeps the thirty-five it was begun with', r == [2, 35, True, 2, 35], r)
t.done()
