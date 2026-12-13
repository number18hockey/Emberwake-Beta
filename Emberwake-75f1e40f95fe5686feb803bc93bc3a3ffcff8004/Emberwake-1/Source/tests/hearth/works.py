# Work that takes its time (game/16-hearth/52-works.js; its hooks in 1-hearth.js, 42-townlife.js, 14-view.js, 8-panels.js,
# 35-ledger.js, 6-army.js, 29-runes.js and 34-grimoire.js; its numbers in BALANCE_CONFIG.build.work, .work and .econ).
# Checked here: how long a level takes with a full crew is the config's curve, never under its least; what each pair of
# hands adds (and the warden's) is the config's, and no more hands count than it has places for. A building laid out
# goes up only while hands are at it: at night, with the warden away, it waits; the warden alone raises it at the
# warden's rate, to the tick; by day the town's people walk out to it (a few kept from their trades while it is queued,
# given back once it is up) and it takes seconds, not a moment. The forge's work: paid at once, made by its smiths over
# the config's seconds, stopped and given back in full; a rune cut only while the warden stands at the forge; the army's
# arms made over their seconds before any soldier has them; an order half made is kept with the town. The rebalance:
# a raid's size is the config's sum, held to its least and most; refining and the market read the config; a warden's
# hall taken sends the config's cart, each beyond the first less. Drawn (the plan, the bars, the hands, the forge's bar)
# without a fault.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

t = Town()
t.grow(); t.step(200)
W = t.js("BALANCE_CONFIG.build.work")
WK = t.js("BALANCE_CONFIG.work")
E = t.js("BALANCE_CONFIG.econ")

# ---------------- the numbers ----------------
r = t.js("[[1, 14, 40, 120].map(hWorkSecs), hCrewFull(), hCrewK(0, false), hCrewK(1, false), hCrewK(2, true), hCrewK(9, false), hCrewK(9, true)]")
exp = [max(W['min'], W['base'] * (max(1, x) / W['ref']) ** W['curve']) for x in (1, 14, 40, 120)]
t.check('a level takes the config\'s seconds with a full crew, never under its least', all(abs(a - b) < 1e-6 for a, b in zip(r[0], exp)) and r[0][0] == W['min'], [r[0], exp])
full = sum(W['crew'])
t.check('each pair of hands adds the config\'s share, the warden theirs, and no more hands count than there are places',
        abs(r[1] - full) < 1e-9 and r[2] == 0 and r[3] == W['crew'][0] and abs(r[4] - (W['crew'][0] + W['crew'][1] + W['warden'])) < 1e-9 and abs(r[5] - full) < 1e-9 and abs(r[6] - full - W['warden']) < 1e-9, r)

# ---------------- a building laid out ----------------
PLACE = """(kind => { for (const k of HCOST) HS.stock[k] = 999; const m = hMid(), spots = [];
  for (let dx = 60; dx <= 400; dx += 24) for (const s of [-1, 1]) for (const y of [150, 250, 120, 280, 100, 300]) spots.push([m + s * dx, y]);
  for (const [x, y] of spots) { if (hBuildAt(kind, x, y, 3)) return HS.queue[HS.queue.length - 1]; } return null; })"""
AWAY = "(() => { const u = HU.cmd; u.x = u.px = hMid() + 900; u.y = u.py = 700; u.path = null; u.mx = null; return 1; })()"
AT = """(k => { const r = hLotRect(k), u = HU.cmd; u.x = u.px = r[0] - 10; u.y = u.py = r[1] + r[3] - 4; u.path = null; u.mx = null; u.st = 'idle'; return 1; })"""
t.js("G.dn = .1; 0"); t.js(AWAY)
key = t.js(PLACE + "('house')")
t.check('a house is laid out where there is room', bool(key), key)
K = json.dumps(key)
t.step(10)
r = t.js("(k => [hWorkKeep(), HS.folk.filter(f => !f.job).length, HS.lots[k].b])(%s)" % K)
t.check('while it is queued, the config\'s hands are kept from their trades for it', r[0] == min(W['hands'], t.js("HS.folk.length")) and r[1] >= r[0], r)
t.js("G.dn = .1; 0"); t.step(600)
r = t.js("(k => [HS.lots[k].b, HWORK.crew, HWORK.wd])(%s)" % K)
t.check('at night, with the warden away, nothing of it goes up', r[0] == 0 and not r[2], r)
r = t.js("""(k => { const L = HS.lots[k], N = hNext(L), b0 = L.b; HWORK.crew = 0; HWORK.crewN = 0; for (let i = 0; i < 300; i++) { HWORK.crew = 0; HWORK.crewN = 0; hWorkStep(k, L); }
  return [b0, L.b, 300 * BALANCE_CONFIG.build.work.warden * hTreeBuildK() / (hCrewFull() * hWorkSecs(N.t) * 60), HWORK.wd]; })(%s)""" % K)
t.check('nobody at it, it waits', r[0] == 0 and r[1] == 0, r)
t.js(AT + "(%s)" % K)
r = t.js("""(k => { const L = HS.lots[k], N = hNext(L), b0 = L.b; for (let i = 0; i < 300; i++) { HWORK.crew = 0; HWORK.crewN = 0; hWorkStep(k, L); }
  return [b0, L.b, 300 * BALANCE_CONFIG.build.work.warden * hTreeBuildK() / (hCrewFull() * hWorkSecs(N.t) * 60), HWORK.wd]; })(%s)""" % K)
t.check('the warden standing at it alone raises it at the warden\'s rate, to the tick', r[3] and abs((r[1] - r[0]) - r[2]) < 1e-9, r)
r = t.js("""(k => { const L = HS.lots[k], N = hNext(L), b0 = L.b; for (let i = 0; i < 120; i++) { HWORK.crew = 2; hWorkStep(k, L); }
  return [r2(L.b - b0), 120 * hCrewK(2, true) * hTreeBuildK() / (hCrewFull() * hWorkSecs(N.t) * 60)]; })(%s)""" % K)
t.check('two of the town\'s people with the warden add their shares', abs(r[0] - round(r[1], 2)) < .011, r)
t.js(AWAY)

# by day: they walk out to it and raise it, in seconds
key2 = t.js(PLACE + "('tent')") or t.js(PLACE + "('house')")
K2 = json.dumps(key2)
t.js("G.dn = .7; 0")
r = t.js("(k => { const L = HS.lots[k], N = hNext(L); return [hWorkSecs(N.t), HS.queue.indexOf(k)]; })(%s)" % K2)
secs = r[0]
t.js("(k => { HS.queue = [k].concat(HS.queue.filter(q => q !== k)); return 1; })(%s)" % K2)
t.step(120)
early = t.js("(k => HS.lots[k].lv)(%s)" % K2)
ok = t.until("(k => { const L = HS.lots[k]; return L && L.lv >= 1 && !L.up; })(%s)" % K2, most=6000, by=30)
gone = t.js("G.time")
r = t.js("(k => [HS.lots[k].lv, HWORK.crew, HS.folk.filter(f => f.act === 'build').length])(%s)" % K2)
t.check('by day the town\'s people walk out to it and raise it: in seconds, not in a moment', early == 0 and ok, [secs, early, ok, r])
t.js("(k => { HS.queue = HS.queue.filter(q => q !== k && HS.lots[q] && HS.lots[q].up); for (const q of HS.queue) { HS.lots[q].up = 0; if (!HS.lots[q].lv) delete HS.lots[q]; } HS.queue = []; return 1; })(%s)" % K2)
t.step(60)
t.check('once nothing is going up, the hands go back to their trades', t.js("hWorkKeep()") == 0 and not t.js("HWORK.busy"))

# ---------------- the forge's work ----------------
LOT = "((k, kind, lv) => { HS.lots[k] = { k: kind, lv, up: 0, b: 0, seed: 5, acc: 0 }; delete HS.ruins[k]; hDirty(); hAssign(); return 1; })"
t.js(LOT + "('-4n', 'forge', 2)"); t.js("for (const k of HCOST) HS.stock[k] = 999; G.dn = .7; HS.orders = []; 0"); t.js(AWAY); t.step(30)
r = t.js("""(() => { const o = hArmsList()[0], w0 = HS.gear.w, iron = HS.stock.iron; hOrderGear(o); return [o.n, o.secs, w0, iron - HS.stock.iron, HS.orders.length, HS.gear.w]; })()""")
t.check('a blade ordered is paid for at once, and not yet in your hand', r[3] > 0 and r[4] == 1 and r[5] == r[2] and r[1] == WK['secs']['gear'][r[2]], r)
w0 = r[2]; gs = r[1]
t.step(int(gs * 60 * .5))
mid = t.js("[HS.gear.w, r2(HS.orders.length ? HS.orders[0].b : 1), HS.orders.length ? hOrderSmiths(HS.orders[0]) : -1]")
ok = t.until("HS.gear.w > %d" % w0, most=int(gs * 60 * 4), by=30)
t.check('the forge\'s smiths make it over its seconds: half made halfway, done after', mid[0] == w0 and 0 < mid[1] < 1 and ok, [gs, mid, ok])
r = t.js("""(() => { const before = { ...HS.stock }, o = hArmsList()[0]; hOrderGear(o); const paid = HCOST.filter(k => HS.stock[k] < before[k]).length, n = HS.orders.length; hOrderGear(hArmsList()[0]);
  return [paid, n, HS.orders.length, HCOST.every(k => Math.abs(HS.stock[k] - before[k]) < 1e-9)]; })()""")
t.check('pressed again it is stopped, and given back in full', r[0] > 0 and r[1] == 1 and r[2] == 0 and r[3], r)
r = t.js("""(() => { const a0 = HS.arms.w | 0, before = HS.orders.length; hArmsUp('w'); const q = HS.orders[HS.orders.length - 1]; return [a0, HS.orders.length - before, q && q.secs, HS.arms.w | 0]; })()""")
t.check('the army\'s arms are made over their seconds before any soldier has them', r[1] == 1 and r[3] == r[0] and r[2] == WK['secs']['army'][r[0]], r)
r = t.js("""(() => { for (let i = 0; i < 200; i++) tick(); const b = HS.orders[0].b, d = JSON.parse(JSON.stringify(hearthSave())); hearthLoad(d); hearthBegin(false); return [b, HS.orders.length, HS.orders[0] && HS.orders[0].b, HS.orders[0] && HS.orders[0].n]; })()""")
t.check('an order half made is kept with the town', r[1] >= 1 and abs(r[0] - r[2]) < .011 and r[0] > 0, r)
t.js("(() => { while (hOrders().length) hOrderBack(hOrders()[0], true); return 1; })()")

# a rune: only while the warden stands at the forge
r = t.js("""(() => { const W = HS.witch; hRuneLearn('kaun', 'test'); for (const k in HREAG) W.bag[k] = 20; W.rune.w = ''; const u = HU.cmd; u.x = u.px = hMid() + 900; u.y = u.py = 700; const away = hRuneWhy('kaun', false);
  const rr = hLotRect('-4n'); u.x = u.px = rr[0] + rr[2] / 2; u.y = u.py = rr[1] + rr[3] + 6; u.path = null; u.mx = null;
  const why = hRuneWhy('kaun', false); hRuneCut('kaun', false); return [away, why, hOrders().map(o => o.n)]; })()""")
t.check('a rune is begun only at the forge, at home', bool(r[0]) and not r[1] and len(r[2]) == 1, r)
t.step(120)
t.js(AWAY)
b1 = t.js("r2(hOrders().length ? hOrders()[0].b : -1)")
t.step(600)
r1 = t.js("[HS.witch.rune.w, r2(hOrders().length ? hOrders()[0].b : -1), %s]" % 'null')
r1[2] = b1
t.js("(() => { const rr = hLotRect('-4n'), u = HU.cmd; u.x = u.px = rr[0] + rr[2] / 2; u.y = u.py = rr[1] + rr[3] + 6; u.path = null; u.mx = null; return 1; })()")
ok = t.until("HS.witch.rune.w === 'kaun'", most=int(WK['secs']['rune'] * 60 * 2), by=30)
t.check('cut only while the warden stands at the forge: nothing more done while away, done by it in its seconds', r1[0] != 'kaun' and 0 < r1[2] == r1[1] < 1 and ok, [r1, ok])

# ---------------- the rebalance ----------------
r = t.js("""(() => { SEED = 50; HC.key = null; hCountryMake(); HS.rivals = []; hRaidBegin(); HS.conq = hConqBlank(); HCONQ.regs = null; const E = BALANCE_CONFIG.econ.raid, out = [];
  for (let i = 0; i < HS.rivals.length; i++) { const rv = HS.rivals[i]; rv.out = 0; rv.truce = 0; rv.cd = 0; for (const str of [1, 4, 9]) { rv.str = str; rv.grudge = 0; const R = hRaidPlan('assault', i);
    const fit = hFitN(), want0 = Math.max(E.min, Math.min(E.most, Math.round(E.base + str * E.str + HS.fire * E.fire + Math.min(E.armyMost, fit) * E.army + Math.min(E.wonMost, HS.won) * E.won))),
      most = Math.max(E.min, Math.round(fit * E.cap.per + E.cap.warden + hWallLv() * E.cap.wall)), want = Math.max(E.min, Math.round(Math.min(want0, most) * hRaidSizeK()));   // (and no more than the town can field: brief 4.3, 7-raids.js hRaidPlan)
    out.push([str, R ? R.n0 : null, want]); } } return out; })()""")
t.check('a raid is the config\'s sum of its warden\'s strength, the town\'s fire and army and what it has won, held to its least and most, and to what the town can field', all(q[1] == q[2] for q in r), r)
r = t.js("[HB.sawmill.make[0].in, HB.forge.make[0].in, HB.forge.make[1].in, HB.stoneworks.make[0].in, HB.market.make[0].in.wood]")
t.check('refining and the market read the config', r == [E['refine']['planks'], E['refine']['iron'], E['refine']['steel'], E['refine']['blocks'], E['refine']['trade']], r)
r = t.js("""(() => { for (const k of HCOST) HS.stock[k] = 0; HS.rivals.forEach((rv, i) => rv.out = i < 2 ? 1 : 0); const H = BALANCE_CONFIG.econ.hold, f = BALANCE_CONFIG.econ.fall, want = {};
  for (const k in H) want[k] = Math.max(1, Math.round(H[k])) + Math.max(1, Math.round(H[k] * f)); const before = {}; for (const k in H) before[k] = HS.stock[k];
  HS.land = {}; hNewDay(hTownDay()); const got = {}; for (const k in H) got[k] = Math.round(HS.stock[k] - before[k]); return [want, got]; })()""")
t.check('two wardens\' halls taken send the config\'s carts each morning, the second less', r[0] == r[1], r)

# ---------------- drawn ----------------
t.js("G.dn = .7; 0"); key3 = t.js(PLACE + "('house')"); t.js(AT + "(%s)" % json.dumps(key3)); t.js("(() => { hOrderGear(hArmsList()[0]); TOWN.snap = 1; return 1; })()")
t.step(90); t.js("render(1); render(1)")
t.check('the plan, its bar and the hands at it, and the forge\'s bar, drawn without a fault', not t.errs, t.errs[:2])
t.done()
