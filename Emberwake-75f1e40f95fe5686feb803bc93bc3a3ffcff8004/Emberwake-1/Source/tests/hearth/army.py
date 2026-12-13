# Soldiers: three squads and their arms, orders (the wheel under a held Q, the view from above under TAB), following you,
# a march to a place by a click on the ground, how they stand, a fight at the wolf den won with them, and training another.
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town, WALK

t = Town()
t.grow(); t.step(200)
a = t.js("({army: HS.army.map(a => a.c + a.sq).join(' '), up: HS.army.filter(a => a.u && hAlive(a.u)).length, sq: HARMY.q.map(q => q.n), ord: HARMY.q.map(q => q.ord).join()})")
t.check('six soldiers stand in three squads, each at a post in the town', a['up'] == 6 and a['sq'][:3] == [2, 2, 2], a)
t.shot('hearth_army_posts.png')

# with me
t.js("HARMY.sel = 7; hOrder('follow')"); t.step(60)
mid = t.js("hMid()")
w = t.pg.evaluate(WALK, [mid + 260, 186, 1500]); t.step(240)
d = t.js("HARMY.q.slice(0, 3).map(q => [q.ord, Math.round(Math.hypot(q.cx - HU.cmd.x, q.cy - HU.cmd.y))])")
t.check('told to follow, every squad comes along the road with you', all(q[0] == 'follow' and q[1] < 130 for q in d), [w, d])

# the wheel, under a real key
t.pg.keyboard.down('KeyQ'); t.step(12)
on = t.js("!!HARMY.wheel"); t.js("render(1); render(1)"); t.shot('hearth_army_wheel.png')
t.pg.keyboard.up('KeyQ'); t.step(6)
t.check('holding Q opens the wheel of orders, and letting go puts it away', on and not t.js("!!HARMY.wheel"), [on, t.js("!!HARMY.wheel")])

# the view from above: one squad chosen, and sent somewhere with a click on the ground
t.key('Tab'); t.step(20)
v = t.js("[TOWN.cmdv, hearthSpeed()]")
t.check('TAB looks down on the field, and the day slows while you do', v[0] is True and v[1] < 1, v)
t.key('Digit1'); t.step(2)
t.js("for (let i = 0; i < 60; i++) render(1)")   # (the view draws back over a few frames: let it settle before pointing)
gx = mid + 60
p = t.js("(() => { const x = %d, y = 186; return [(x - TOWN.vl) * TOWN.z, (y - TOWN.vt) * TOWN.z, TOWN.z, HARMY.sel]; })()" % gx)
t.pg.mouse.move(p[0], p[1]); t.js("render(1); render(1)")
t.click(p[0], p[1]); t.step(4); t.js("render(1); render(1)"); t.shot('hearth_army_above.png')
t.key('Tab'); t.step(5)
ok = t.until("Math.hypot(HARMY.q[0].ax - %d, HARMY.q[0].ay - 186) < 30 && Math.hypot(HARMY.q[0].cx - %d, HARMY.q[0].cy - 186) < 70" % (gx, gx), 3000, 20)
o = t.js("HARMY.q.slice(0, 3).map(q => [q.ord, Math.round(q.cx - hMid()), Math.round(q.cy)])")
t.check('the chosen squad marches to where you pointed; the others stay with you', ok and o[0][0] != 'follow' and o[1][0] == 'follow' and o[2][0] == 'follow', o)

# how they stand
t.js("HARMY.sel = 7; hOrder('form', 'wedge')"); t.step(5)
t.check('a squad can be told how to stand', t.js("HS.sq.slice(0, 3).map(q => q.form).join()") == 'wedge,wedge,wedge', t.js("HS.sq.map(q => q.form).join()"))

# a fight: everyone with you, out to the wolf den
t.js("HARMY.sel = 7; hOrder('form', 'line'); hOrder('follow')"); t.step(200)
den = t.js("(() => { const s = HC.sites.find(q => q.kind === 'den' && HC.regs[q.reg].home); return [s.x, s.y, s.r, s.id, hDenKind(s), hSiteHeld(s).length]; })()")
t.check('a den lies in your own vale, with something living in it', den[5] >= 1, den)
t.pg.evaluate(WALK, [den[0], den[1] + den[2] + 60, 6000])
# (at the den's edge the warden waits for the squads to come up, as anyone leading them would: through the trees they
# fall a way behind, and a warden who walks in alone, and does not strike, is down before they are there)
caught = t.until("HARMY.q.slice(0, 3).every(q => Math.hypot(q.cx - HU.cmd.x, q.cy - HU.cmd.y) < 100)", 1500, 20)
t.pg.evaluate(WALK, [den[0], den[1] + 34, 700])
t.step(60); t.js("render(1); render(1)"); t.shot('hearth_army_den.png')
won = t.until("(HS.land[%d] || {}).c > 0 || HU.cmd.st === 'down' || HWD.fall > 0" % den[3], 6000, 30)
r = t.js("({cleared: (HS.land[%d] || {}).c > 0, you: Math.round(HU.cmd.hp), kills: HS.army.reduce((n, a) => n + a.k, 0), up: HS.army.filter(a => a.u && hAlive(a.u)).length, down: HS.army.filter(a => a.dn).length, goal: hGoal().t})" % den[3])
t.check('your soldiers fight beside you, and the den is cleared', won and r['cleared'] and r['you'] > 0, [r, caught])
t.check('the kills are counted to those who made them', r['kills'] >= 1, r)
t.shot('hearth_army_won.png')

# another under arms
t.pg.evaluate(WALK, [mid + 10, 186, 6000]); t.step(30)
t.js("(() => { Object.assign(HS.stock, { wood: 250, stone: 250, food: 150, iron: 90, ember: 20 }); G.clock = .3; })()")
why = t.js("hTrainWhy('axe')")
n0 = t.js("HS.army.length")
t.check('an axe can be put to training at the barracks', why == '' and t.js("hTrain('axe')") and t.js("HS.army.length") == n0 + 1 and t.js("HS.army[HS.army.length - 1].tr") > 0, [why, t.js("hArmyCap()")])
t.js("TOWN.speed = 3")
t.check('and in time stands in a squad with the rest', t.until("(() => { const a = HS.army[HS.army.length - 1]; return a.tr <= 0 && !!a.u; })()", 40000, 100), t.js("JSON.stringify(HS.army.map(a => [a.c, a.tr, a.sq]))"))
t.js("TOWN.speed = 1")
t.check('a soldier can be sent back to the town', t.js("(() => { const n = HS.army.length; hDismiss(HS.army[n - 1]); return HS.army.length === n - 1; })()"))
t.done()
