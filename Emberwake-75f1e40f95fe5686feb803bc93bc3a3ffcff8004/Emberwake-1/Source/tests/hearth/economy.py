# The town's makings: raw stuff worked up into better (planks, blocks, iron, steel), the council and what it learns, the
# deeds that make a name, the tools of your own hands, crystal that only good tools can cut, and all of it written down
# and read back. Their screens too: the stores along the top bar, the town book (T), and the forge's two faces.
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

t = Town()
t.grow(); t.step(30)
t.js("""(() => { HS.fire = 5; Object.assign(HS.stock, { wood: 300, stone: 300, food: 200, iron: 60, ember: 30, ore: 0, planks: 0, blocks: 0, steel: 0 });
  const L = (k, kind, lv) => { HS.lots[k] = { k: kind, lv, up: 0, b: 0, seed: 5, acc: 0 }; delete HS.ruins[k]; };
  L('2s', 'sawmill', 1); L('3s', 'stoneworks', 1); L('4n', 'forge', 1); L('-4n', 'council', 1); hDirty(); })()""")

# a saw pit: two loads of wood make one of planks, and the store pays for it as the work goes
r = t.js("(() => { const L = HS.lots['2s'], w0 = HS.stock.wood; for (let i = 0; i < 4000; i++) hWorkTick('2s', L, 2); return { used: w0 - HS.stock.wood, acc: L.acc, made: HS.made.planks || 0, short: L.short }; })()")
t.check('a saw pit turns wood into planks, two loads for one', r['made'] > 1 and abs(r['used'] - 2 * r['made']) < .01 and abs(r['acc'] - r['made']) < .01 and not r['short'], r)
r = t.js("(() => { const L = HS.lots['2s'], a0 = L.acc; HS.stock.wood = hKeep('wood'); for (let i = 0; i < 600; i++) hWorkTick('2s', L, 2); return { short: L.short, same: L.acc === a0, wood: HS.stock.wood, keep: hKeep('wood') }; })()")
t.check('with no wood beyond what the fire needs, it stands idle and says so', r['short'] == 1 and r['same'] and abs(r['wood'] - r['keep']) < .01, r)
t.js("HS.stock.wood = 300")

# the forge: ore and wood into iron; steel waits for an armoury and for the council
r = t.js("""(() => { const L = HS.lots['4n'], D = HB.forge; HS.stock.ore = 40; const o0 = HS.stock.ore; for (let i = 0; i < 3000; i++) hWorkTick('4n', L, 2);
  const iron = { out: hRecipe(L).out, ore: o0 - HS.stock.ore, made: HS.made.iron || 0 };
  hRecipeSet('4n', 1); const early = L.rx | 0; L.lv = 3; const noTech = hRecipeOk(L, D.make[1]); HS.tech.steel = 1; const ok = hRecipeOk(L, D.make[1]); hRecipeSet('4n', 1);
  return { iron, early, noTech, ok, now: hRecipe(L).out }; })()""")
t.check('a bloomery smelts ore (and a little wood) into iron', r['iron']['out'] == 'iron' and r['iron']['made'] > 0 and abs(r['iron']['ore'] - 2 * r['iron']['made']) < .01, r)
t.check('it cannot temper steel until it is an armoury and the council knows steelmaking; then it can be set to it', r['early'] == 0 and r['noTech'] is False and r['ok'] is True and r['now'] == 'steel', r)
t.js("HS.tech = {}; HS.lots['4n'].lv = 1; HS.lots['4n'].rx = 0")

# the council: a thing to learn is paid for, takes days, and is then known for good
r = t.js("""(() => { const T = hTechOf('saws'), w0 = HS.stock.wood, why = hResearchWhy(T), ok = hResearch(T), busy = hResearchWhy(hTechOf('axes')), deep = (HS.res = null, hResearchWhy(hTechOf('chisels'))); HS.res = { id: 'saws', p: 0 };
  let n = 0; while (HS.res && n < 200000) { hResearchTick(); n++; } return { why, ok, paid: w0 - HS.stock.wood, busy, deep, learned: hTech('saws'), ticks: n, days: hResearchDays(T) }; })()""")
t.check('the moot hall can set itself to learn saw pits, and it is paid for', r['why'] == '' and r['ok'] is True and r['paid'] > 0, r)
t.check('one thing at a time, and a deeper thing wants a bigger town (a village: its tiers, 45-tiers.js)', r['busy'] == 'the council is busy' and r['deep'] == 'needs a village', r)
t.check('in the days it takes, it is learned', r['learned'] is True and abs(r['ticks'] - r['days'] * 36000) < 50, r)
r = t.js("(() => { const L = HS.lots['2s']; return [hLotRate(L, 2), hDef(L).rate * 2]; })()")
t.check('and what is learned is felt: the saw pits work faster', r[0] > r[1], r)

# deeds: each is told once, and pays in renown and goods
r = t.js("""(() => { const p0 = HS.stock.planks, had = !!HS.deeds.planks; for (let i = 0; i < 40; i++) hDeedsTick(); const rn = HS.renown;
  return { light: !!HS.deeds.light, roof: !!HS.deeds.roof, had, planks: !!HS.deeds.planks, got: HS.stock.planks - p0, again: (hDeedsTick(), hDeedsTick(), HS.renown - rn), stock: HS.stock.planks, more: (hDeedsTick(), HS.stock.planks) }; })()""")
t.check('a lit fire and a roof are deeds already done', r['light'] and r['roof'], r)
t.check('sawn timber is a deed: ten planks with the renown, and it is not paid twice', not r['had'] and r['planks'] and r['got'] >= 10 and r['again'] == 0 and r['more'] == r['stock'], r)

# your own tools, from the forge's second face; crystal wants good ones
t.js("HS.stock.iron = 60; HS.stock.planks = 40; TOWN.sel = '4n'; HCARD.ftab = 0; render(1); render(1)")
tags = [q[0] for q in t.tags()]
t.check('the forge card has two faces: its work, and arms for your own hands', 'btn:forge WORK' in tags and 'btn:forge ARMS' in tags, tags[-20:])
t.js("HCARD.ftab = 1; render(1); render(1)")
at = [q for q in t.tags() if q[0] == 'btn:make IRON TOOLS']
c0 = t.js("[HS.gear.t | 0, hCrystalOk(), hToolOf().more]")
if at:
    t.pg.mouse.move(at[-1][1], at[-1][2]); t.js("render(1); render(1)"); t.click(at[-1][1], at[-1][2])
    # (paid at once, and made at the forge for a while: works.py times it; here it is finished at once)
    t.js("(() => { const o = HS.orders.find(o => o.n === 'IRON TOOLS'); if (o) hOrderDone(o); return !!o; })()")
c1 = t.js("[HS.gear.t | 0, hCrystalOk(), hToolOf().more, HS.stock.iron, HS.stock.planks]")
t.check('iron tools are made at the forge: one more from every load', bool(at) and c0[0] == 0 and c1[0] == 1 and c1[2] == 1 and c1[3] == 52 and c1[4] == 36, [bool(at), c0, c1])
t.check('crystal cannot be cut with iron tools, but can with steel', c0[1] is False and c1[1] is False and t.js("(HS.gear.t = 2, hCrystalOk())") is True)
t.js("HS.gear.t = 1; TOWN.sel = null; HCARD.ftab = 0")

# the council hall's card says what is being learned, and leads to the council's page
t.js("HS.res = { id: 'plough', p: .5 }; TOWN.sel = '-4n'; render(1); render(1)")
at = [q for q in t.tags() if q[0] == 'btn:council']
if at:
    t.pg.mouse.move(at[-1][1], at[-1][2]); t.js("render(1); render(1)"); t.click(at[-1][1], at[-1][2])
t.check("the council hall's card has the way to the council's page: UPGRADES in the ledger", bool(at) and t.js("[UI.open, HLED.tab]") == ['town', 'upgrades'], [bool(at), t.js("[UI.open, HLED.tab]")])
t.key('KeyU'); t.step(2); t.js("HS.res = null; HS.tech = {}")
t.check('and U, its key, puts it away', t.js("UI.open") in (None, ''), t.js("UI.open"))

# ground the fire does not reach: a short card, saying which level lights it, with the way to the hearth
r = t.js("(() => { const far = HLOTS.find(i => Math.abs(i) > hReach()); return far === undefined ? null : [far, hReach()]; })()")
if r:
    t.js("TOWN.sel = '%dn'; render(1); render(1)" % r[0])
    at = [q for q in t.tags() if q[0] == 'btn:to hearth']
    if at:
        t.pg.mouse.move(at[-1][1], at[-1][2]); t.js("render(1); render(1)"); t.click(at[-1][1], at[-1][2])
    t.check('a plot beyond the light has a short card, and a way to the hearth from it', bool(at) and t.js("TOWN.sel") == '0p', [r, bool(at), t.js("TOWN.sel")])
t.js("TOWN.sel = null")

# the top bar and the town book
t.js("render(1); render(1)")
tags = [q[0] for q in t.tags()]
t.check('the stores along the top bar each take a click: to the stores in the ledger', all(('btn:stock ' + r) in tags for r in ('wood', 'stone', 'food', 'iron', 'planks', 'people')), [q for q in tags if q.startswith('btn:stock')])
t.key('KeyT'); t.step(2)
t.check('T opens the ledger at the town', t.js("[UI.open, HLED.tab]") == ['town', 'town'], t.js("[UI.open, HLED.tab]"))
t.key('KeyU'); t.step(2); t.js("HS.res = null; render(1); render(1)")
t.check('U turns it to the upgrades', t.js("[UI.open, HLED.tab]") == ['town', 'upgrades'], t.js("[UI.open, HLED.tab]"))
at = [q for q in t.tags() if q[0] == 'btn:learn axes']
if at:
    t.pg.mouse.move(at[-1][1], at[-1][2]); t.js("render(1); render(1)"); t.click(at[-1][1], at[-1][2])
t.check('its council page sets the council to work with a click', bool(at) and t.js("HS.res && HS.res.id") == 'axes', [bool(at), t.js("JSON.stringify(HS.res)")])
for i, tab in enumerate(['upgrades', 'quests', 'town']):
    t.js("HLED.tab = '%s'; UI.open = 'town'; render(1); render(1)" % tab); t.shot('hearth_book_%d.png' % i)
t.key('KeyT'); t.step(2)
t.check('and T, on the town\'s own tab, puts it away', t.js("UI.open") in (None, ''), t.js("UI.open"))

# written down, and read back (compared at once: a town read back can earn a deed in its first moments, crystal in the store being one)
b = t.js("""(() => { HS.stock.ore = 7; HS.stock.steel = 3; HS.stock.crystal = 2; HS.stock.relics = 1; const q = () => JSON.stringify({ tech: HS.tech, res: HS.res && HS.res.id, deeds: Object.keys(HS.deeds).sort(), renown: HS.renown, made: Object.keys(HS.made).sort(), t: HS.gear.t | 0,
  stock: ['ore', 'planks', 'steel', 'crystal', 'relics'].map(r => Math.floor(HS.stock[r])), rx: HS.lots['4n'].rx | 0 }), a = q(), d = JSON.parse(JSON.stringify(hearthSave())); hearthLoad(d); hearthBegin(false); const A = JSON.parse(a), B = JSON.parse(q()); return Object.keys(A).filter(k => JSON.stringify(A[k]) !== JSON.stringify(B[k])).map(k => [k, A[k], B[k]]); })()""")
t.check('the council, the deeds, renown, tools and the new stores are written down and read back', b == [], b)
t.done()
