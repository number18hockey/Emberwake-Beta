# A town grows: buildings chosen with the mouse, yards and the people who work them, what they bring in, better buildings,
# taking one down, a kennel, the ledger (L), night, and the whole of it written down and read back.
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

t = Town()
g = t.grow(); t.step(60)
# (the wardens of the country kept at peace the while: raids are raids.py's, and a soldier lost in one would be missed when the town is read back)
t.js("for (const r of HS.rivals) hTruce(r, 60)")
t.check('a town some way along: three at work, six under arms', g == [3, 6], g)
t.check('a plot that is taken cannot be built on again, and one beyond the light cannot be built on yet', t.js("hWhyNot('1n', 'house')") != '' and t.js("hWhyNot('9n', 'house')") != '', t.js("[hWhyNot('1n', 'house'), hWhyNot('9n', 'house')]"))

# open ground is not a plot: a click on it chooses nothing (BUILD lays a building out on it). A building is chosen with
# the mouse: its card stands open with what it is and what the next level would be
p = t.js("(() => { const x = hLotPx(1), y = 236; return [(x - TOWN.vl) * TOWN.z, (y - TOWN.vt) * TOWN.z, hPlanAt(x, y)]; })()")
t.pg.mouse.move(p[0], p[1]); t.step(3); t.js("render(1); render(1)")
t.click(p[0], p[1]); t.step(2); t.js("render(1); render(1)")
t.check('a click on open ground chooses nothing, and opens no card', p[2] is None and t.js("TOWN.sel") is None, [p, t.js("TOWN.sel")])
p = t.js("(() => { const r = hLotRect('1n'); return [(r[0] + r[2] / 2 - TOWN.vl) * TOWN.z, (r[1] + r[3] / 2 - TOWN.vt) * TOWN.z]; })()")
t.pg.mouse.move(p[0], p[1]); t.step(3); t.js("render(1); render(1)")
t.click(p[0], p[1]); t.step(2); t.js("render(1); render(1)")
tags = [q[0] for q in t.tags()]
t.check('a click on a building opens its card, with its next level', t.js("TOWN.sel") == '1n' and 'btn:raise' in tags, [t.js("TOWN.sel"), tags[:20]])
t.shot('hearth_town_card.png'); t.js("TOWN.sel = null")

# yards, and the people who work them (the fire is fed higher first: its light is the ground you can build on)
t.check('a bigger fire reaches further along the road', t.js("(() => { const r0 = hReach(); HS.fire = 4; return hReach() > r0 && hWhyNot('4n', 'forge') === ''; })()"), t.js("[hReach(), hWhyNot('4n', 'forge')]"))
r = t.js("[hBuild('1s', 'farm'), hBuild('-4n', 'lumber'), hBuild('2s', 'kennel'), hBuild('4n', 'forge')]")
t.check('a farm, a woodcutters\' camp, a kennel and a forge are marked out', r == [True, True, True, True], [r, t.js("[hReach(), hWhyNot('-4n', 'lumber'), hWhyNot('4n', 'forge')]")])
t.js("TOWN.speed = 3")
t.check('they are raised by the people of the town', t.until("['1s', '-4n', '2s', '4n'].every(k => HS.lots[k] && HS.lots[k].lv >= 1)", 30000, 100), t.js("JSON.stringify(HS.lots)"))
t.js("hAssign()"); t.step(200)
w = t.js("({farm: hWorkers('1s'), lumber: hWorkers('-4n'), forge: hWorkers('4n'), idle: hIdle(), pens: hPens()})")
t.check('the yards have hands, and the kennel has pens', w['farm'] + w['lumber'] + w['forge'] >= 2 and w['pens'] >= 2, w)
s0 = t.js("(() => { HS.stock.wood = 60; HS.stock.food = 60; HS.stock.iron = 20; G.clock = .3; return JSON.stringify(HS.stock); })()")
t.step(9000)
s1 = t.js("({wood: HS.stock.wood, food: HS.stock.food, iron: HS.stock.iron, fed: HS.fuel > 0, cap: hCap()})")
t.check('through a working morning the yards bring wood, food and iron into the store', s1['wood'] > 60 or s1['food'] > 60 or s1['iron'] > 20, [s0, s1])
t.js("TOWN.speed = 1"); t.step(30); t.shot('hearth_town_yards.png')

# better buildings, and one taken down
t.js("Object.assign(HS.stock, { wood: 250, stone: 250, food: 150, iron: 90, ember: 20 })")
why = t.js("hUpgradeWhy('2s')")
t.check('the kennel can be made a beast yard', why == '' and t.js("hUpgrade('2s')") is True, why)
t.js("TOWN.speed = 3")
t.check('the work is done in time, and there are more pens', t.until("HS.lots['2s'].lv >= 2 && !HS.lots['2s'].up", 30000, 100) and t.js("hPens()") >= 4, t.js("[JSON.stringify(HS.lots['2s']), hPens()]"))
t.js("TOWN.speed = 1")
n0 = t.js("Object.keys(HS.lots).length"); t.js("hRaze('1s')"); t.step(30)
t.check('a building can be taken down, and its plot is free again', t.js("!HS.lots['1s']") and t.js("Object.keys(HS.lots).length") == n0 - 1, t.js("JSON.stringify(HS.lots['1s'] || null)"))

# the ledger
t.key('KeyL'); t.step(3)
t.check('L opens the ledger at everyone in the town', t.js("[UI.open, HLED.tab, HLED.sec.town]") == ['town', 'town', 'people'], t.js("[UI.open, HLED.tab, HLED.sec.town]"))
for sec in ['soldiers', 'beasts', 'fallen', 'squads']:
    t.js("hLedger('army', '%s'); render(1); render(1)" % sec)
t.js("hLedger('town', 'people'); render(1); render(1)"); t.shot('hearth_town_ledger.png')
t.key('Escape'); t.step(3)
t.check('Escape puts it away', t.js("UI.open") in (None, ''), t.js("UI.open"))

# night
t.js("G.clock = .82"); t.step(400)
t.check('night comes: the light goes, and the lamps and windows are lit', t.js("G.dn") < .3, t.js("[G.clock, G.dn]"))
t.shot('hearth_town_night.png')

# written down, and read back
b = t.js("(() => { HS.fuel = 1; const d = JSON.parse(JSON.stringify(hearthSave())), q = () => ({lots: Object.keys(HS.lots).sort().map(k => k + ':' + HS.lots[k].k + HS.lots[k].lv).join(), folk: HS.folk.length, army: HS.army.map(a => a.n + a.c).join(), fire: HS.fire, wood: Math.round(HS.stock.wood)}), a = q(); hearthLoad(d); hearthBegin(false); for (let i = 0; i < 60; i++) tick(); return [a, q(), HU.list.filter(u => u.team === 0 && !u.dead && !u.gone).length]; })()")
# (the wood is let run a little: in the sixty ticks after it is read back the fire burns some and the yards bring some. The
# fire is fed up before: it takes an armful of six when it has burnt half down, and now and then that fell due just then)
same = all(b[0][k] == b[1][k] for k in b[0] if k != 'wood') and abs(b[0]['wood'] - b[1]['wood']) <= 3
diff = {k: [b[0][k], b[1][k]] for k in b[0] if b[0][k] != b[1][k]}   # (only what differs, so a failure shows it whole)
t.check('the town written down and read back is the same town, with its people on their feet', same and b[2] >= 6, [diff, b[2]])
t.done()
