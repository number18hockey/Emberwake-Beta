# A town grows: the store's room, yards and the people who work them, the fire's reach, better buildings, taking one
# down, night, the plan under the mouse, and a small window.
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

t = Town()
t.js("(() => { HS.stock.wood = 6; hRaiseFire(); G.says = []; G.sayCur = null; })()")
r = t.js("(() => { HS.stock.wood = 30; const k = hAdd('wood', 100); return [hCap(), k, HS.stock.wood]; })()")
t.check('the pile by the fire holds only forty of each', r == [40, 10, 40], r)

# the first buildings, and hands for them
t.js("Object.assign(HS.stock, {wood: 40, stone: 40, food: 30})")
b = t.js("(() => { const r = []; for (const [k, kind] of [['-1n', 'house'], ['1n', 'store'], ['1s', 'farm']]) { HS.stock.wood = 40; r.push(hBuild(k, kind)); } return r; })()")
t.check('a tent, a stockpile and a field are marked out on lit ground', b == [True, True, True], b)
t.check('a field cannot go on the far side of the street, nor a house on the near', t.js("[hWhyNot('-1s', 'house'), hWhyNot('-1n', 'farm')]") == ['not here', 'not here'])
t.check('they are built in turn', t.until("['-1n', '1n', '1s'].every(k => HS.lots[k].lv === 1)", 9000), t.js("HS.lots"))
t.check('a stockpile makes room: 190 of each now', t.js("hCap()") == 190)
t.js("(() => { for (let i = 0; i < 4; i++) hFolkCome(); G.says = []; G.sayCur = null; })()")
w = t.js("[hWorkers('1s'), HS.folk.filter(f => !f.job).length]")
t.check('newcomers take the work there is: two to the field, the rest idle', w[0] == 2 and w[1] >= 2, w)
f0 = t.js("HS.stock.food")
t.check('what the field grows is carried to the store', t.until("HS.stock.food > %f + 2" % f0, 30000, 100), t.js("[HS.stock.food, HS.lots['1s'].acc, G.dn]"))
t.js("(() => { HS.lots['1s'].w = 0; hAssign(); })()")
t.check('a yard can be told to work with fewer hands', t.js("hWorkers('1s')") == 0)
t.js("(() => { HS.lots['1s'].w = 2; hAssign(); })()")

# the fire's reach
t.js("Object.assign(HS.stock, {wood: 120, stone: 120, food: 60, iron: 20})")
t.check('a lot two out is beyond a spark', 'light' in t.js("hWhyNot('2n', 'lumber')"))
t.check('raised to a campfire, the light takes in another lot each way', t.js("[hRaiseFire(), HS.fire, hReach(), hWhyNot('2n', 'lumber')]") == [True, 2, 2, ''])
t.check('a cottage in place of the tent', t.js("hUpgrade('-1n')") is True and t.until("HS.lots['-1n'].lv === 2", 6000) and t.js("hBeds()") == 6, t.js("[HS.lots['-1n'], hBeds()]"))

# taking a thing down gives half back
r = t.js("(() => { HS.stock.wood = 100; hBuild('2n', 'lumber'); const a = HS.stock.wood; hRaze('2n'); return [a, HS.stock.wood, !!HS.lots['2n']]; })()")
t.check('a thing taken down gives back half of what went into it', r == [88, 94, False], r)

# from above: the hearth under the mouse, and a plot
t.step(5); t.click(640, 345); t.step(2)
t.check('clicking the hearth on the plan chooses it', t.js("TOWN.sel") == '0p', t.js("TOWN.sel"))
t.shot('hearth_town_plan.png')
t.key('Escape'); t.step(2)
t.check('Escape lets go of it', t.js("TOWN.sel") is None)
t.key('KeyL'); t.step(3)
t.check('L opens the ledger of the people', t.js("UI.open") == 'hearth')
t.shot('hearth_town_ledger.png'); t.key('KeyL'); t.step(2)

# night: everyone indoors, and the fire eats
n = t.js("(() => { let n = 0; while (G.dn > .05 && n < 60000) { tick(); n++; } for (let i = 0; i < 900; i++) tick(); render(1); return n; })()")
s = t.js("({dn: G.dn, st: HS.folk.map(f => f.st), in: HS.folk.filter(f => f.in).length, fuel: HS.fuel})")
t.check('at night the people go home', all(x == 'home' for x in s['st']) and s['in'] >= 1, s)
t.shot('hearth_town_night.png')

# a small window
# a small window, and a narrow one (the page takes a moment to take in its new size)
t.pg.set_viewport_size({'width': 760, 'height': 430}); t.pg.wait_for_timeout(300); t.step(5); t.shot('hearth_town_small.png')
t.check('a small window still shows the whole top bar', t.js("VS.uw") == 380, t.js("[VS.uw, VS.uh]"))
t.pg.set_viewport_size({'width': 520, 'height': 900}); t.pg.wait_for_timeout(300); t.step(5); t.shot('hearth_town_narrow.png')
t.pg.set_viewport_size({'width': 760, 'height': 430}); t.pg.wait_for_timeout(300)
t.key('Tab'); t.step(20); t.shot('hearth_town_small_street.png')
t.check('nothing breaks in a small window', len(t.errs) == 0, t.errs[:2])
t.done()
