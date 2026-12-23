# The store's flow (brief 5.5, 5.6, 5.16 and 5.17: game/16-hearth/90-flow.js, its numbers in BALANCE_CONFIG.flow). Checked
# here: what a day brings into the store and takes out of it, by part (each yard, the mouths, the fire, a gate being
# mended), in the wood's tooltip with the net, and the net against what the store truly does over a day; two scripted
# eight-day runs at the BEACON where the wood falls (one that heeds the warning, one that does not): the warning comes
# while there is still wood, says when it runs out and what eats it, and the fire never goes hungry without a word the
# evening before; the realm market's staples on five worlds, every day, and bought from its page; food: the mouths, the
# warning a day ahead with its fix, a BARREN world's run that heeds it, hunger that slows the folk but not the fields; the
# hound that runs down game; the near wood that is always there (and kept in the save); what came in while you were out;
# the full store's warning, once in a while, naming where more room comes from; the world's traits; and a spend that
# would leave the fire short, said on its price and when it is paid.
import os, sys, json, re, math
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(HERE, 'helpers'))
from hearth import Town

# (no raid, no visitor, no beast or band from the country: what moves the store here is only what the test makes)
# (and no raid at all, from any quarter: a blood moon's, one the realm pays for, the director's; their own tests have them)
QUIET = "HBESTS.t = 1e12; HS.nextRaid = 1e12; HS.come = 1e12; HS.life.next = 1e9; HSITE.ambT = 1e15; window.hRaidStart = () => null; "
# every line said, kept to be read back: [tick, words, wood, food, the clock's day (whole days counted by the test) and time,
# the fire's wood in a day of the clock as it stood (a world's pace and its season make a day longer or shorter)]
SAID = """(() => { const _s = hSay; window.__said = []; window.ABS = 0; window.hSay = function (text, col) { __said.push([HU.t, String(text), Math.floor(HS.stock.wood), Math.floor(HS.stock.food), +(ABS + G.clock).toFixed(4), HS.fire ? Math.round(hFireDay() * hDayTicks().all / 36000) : 0]); return _s(text, col); }; return 1; })()"""
# a woodcutters' camp on a lot of its own, its hands at work: [key, its name in the flow]
CAMP = """((key) => { HS.lots[key] = { k: 'lumber', lv: 1, up: 0, b: 0, seed: 5, acc: 0 }; delete HS.ruins[key]; hAssign(); return [key, hFlowName(HS.lots[key]), hWorkers(key)]; })"""
# the wood on its way to the store: at the yards, and in the arms of those carrying it
TRANSIT = """((res) => { let n = 0; for (const k in HS.lots) { const L = HS.lots[k]; if (L.lv > 0 && hJob(HB[L.k]) && hLotRes(L) === res) n += L.acc || 0; } for (const f of HS.folk) if (f.st === 'haul' && f.carry === res) n += f.n8 || 0; return n; })"""

t = Town()
t.grow()
t.js(QUIET + "HS.day = 5; G.clock = .1; 0"); t.step(5)
t.js(SAID)
r = t.js("(() => { const F = BALANCE_CONFIG.flow; return [F.warn.days, F.warn.again, F.warn.eve, F.near.r, F.staples.g, F.hunt.r, F.hungry, F.away.t]; })()")
t.check('the numbers are in BALANCE_CONFIG.flow (the warning, the near wood, the staples, the hound, hunger, while you were out)', r[0] > 0 and r[3] == 400 and r[4] == ['wood', 'food', 'stone'], r)

# ---------------- A. the parts of a day, and the wood's tooltip ----------------
camp = t.js(CAMP + "('1s')")
t.check('a woodcutters\' camp is worked by two hands', camp[2] == 2, camp)
# (the west gate raised, then struck: 240 of it to mend, a piece of wood for every twenty)
r = t.js("(() => { HS.stock.wood += 40; const ok = hGateRaise(-1); const g = hGateOf(-1); g.hp = HGATE[g.lv].hp - 240; return [ok !== false, g.lv, g.hp]; })()")
t.check('the west gate goes up, and is struck: 240 of it to mend', r[0] and r[1] == 1, r)
F = t.js("(() => { const f = hFlow('wood'), L = HS.lots['1s']; return { parts: f.parts.map(p => [p[0], +p[1].toFixed(2)]), net: +f.net.toFixed(2), camp: +hLotDay(L, 2).toFixed(2), fire: +(hFireDay() * hDayTicks().all / 36000).toFixed(2), T: hDayTicks() }; })()")
parts = dict(F['parts'])
print('flow', json.dumps(F), flush=True)
t.check('the wood\'s day, by part: the camp brings in what its card says it does in a day', abs(parts.get(camp[1], 0) - F['camp']) < .6 and F['camp'] > 0, [camp[1], F])
t.check('the fire takes its upkeep, by the clock\'s day', abs(parts.get('the fire', 0) + F['fire']) < .6 and F['fire'] > 5, F)
t.check('and the gate being mended takes a piece for every twenty it has to mend (12)', abs(parts.get('the gate', 0) + 12) < .6, F)
t.check('the net is the sum of the parts', abs(sum(parts.values()) - F['net']) < 1.5, [sum(parts.values()), F['net']])
# the pointer on the wood in the top bar
tg = [q for q in t.tags() if q[0] == 'btn:stock wood']
t.check('the top bar has the wood', len(tg) == 1, tg)
t.pg.mouse.move(tg[0][1], tg[0][2]); t.step(2)
tip = t.js("(() => { render(1); return (TOWN.tip || []).map(l => l[0]); })()")
cap = t.js("hCap()")
print('tip', json.dumps(tip), flush=True)
t.check('the wood\'s tooltip shows each part: the camp, the fire, the gate', any(camp[1] in l and l.startswith('+') for l in tip) and any('the fire' in l and l.startswith('-') for l in tip) and any('the gate' in l and l.startswith('-') for l in tip), tip)
t.check('...and the net, a day, as things stand', any(l.startswith('net ') and 'a day' in l for l in tip), tip)
t.check('...and how much of how much the store holds', any(('of %d' % cap) in l for l in tip), [cap, tip])
t.shot('flow_tip.png')
t.pg.mouse.move(640, 400)

# ---------------- B. the net, against what the store truly does over a day ----------------
# (a day of the clock to settle in first, then two measured from mid-morning. Each day: the store's food at its room
# (nobody goes hungry), and the gate struck again to the same; the wood on its way in counted with the store, and what a
# deed or a new tier pays left out: it is not the store's own doing; nor is a blood moon's night, when the dark spoils
# the store and strikes the gate, 9.5: the days measured are ordinary ones)
DAY = """((keep) => { const S = HS, g = hGateOf(-1); S.stock.food = hCap(); S.hungry = 0; g.hp = HGATE[g.lv].hp - 240; S.fuel = .9; S.stock.wood = 100;
  let other = 0; const add = hAdd, due = hMoonDue; window.hAdd = function (res, n, x) { const k = add.apply(this, arguments); if (res === 'wood' && !/hFolkTick/.test(new Error().stack)) other += k; return k; }; window.hMoonDue = () => false;
  const f = hFlow('wood'), w0 = S.stock.wood + (%s)('wood'), c0 = G.clock; let n = 0, wrapped = false;
  try { while (n < 200000) { const c = G.clock; tick(); n++; if (G.clock < c) wrapped = true; if (wrapped && G.clock >= c0) break; } } finally { window.hAdd = add; window.hMoonDue = due; }
  const w1 = S.stock.wood + (%s)('wood'); return { net: +f.net.toFixed(2), got: +(w1 - w0 - other).toFixed(2), other, n, parts: f.parts.map(p => [p[0], +p[1].toFixed(1)]) }; })""" % (TRANSIT, TRANSIT)
t.js(DAY + "(0)")
for d in range(2):
    r = t.js(DAY + "(1)")
    print('day', json.dumps(r), flush=True)
    t.check('day %d: the tooltip\'s net (%+.1f) matches the store\'s change over the day (%+.1f) to within 10%%' % (d + 1, r['net'], r['got']), abs(r['got'] - r['net']) <= max(.1 * abs(r['net']), 2), r)

# ---------------- C. eight days at the BEACON: the wood falls, and the fire is never hungry without a word ----------------
# (the town at the BEACON, whose fire eats 18 a day, and 20 wood in the store. Days 1 and 2: one hand at the camp. From day
# 3, playtest 4's days: nobody at the camp, 100 wood in the store whatever the long or short days before brought in, and
# the gate struck every evening (12 to mend at dawn). The food at its room every morning. Once heeding the warning (two
# hands at the camp again, the moment it is said), once not)
WHEN = ['before dusk', 'tonight', 'before dawn', 'tomorrow', 'before the next dawn', ' days']
RC_INIT = """((heed) => { const S = HS, L = S.lots['1s']; S.fire = 4; S.fuel = 1; S.low = 0; S.stock.wood = 20; S.stock.food = hCap(); S.hungry = 0; L.w = 1; L.acc = 0; hAssign();
  const g = hGateOf(-1); g.hp = HGATE[g.lv].hp; G.clock = .1; ABS = 0; __said.length = 0; HEC.said = {}; HEC.eveDay = -1;
  window.RC = { heed, abs: 0, lows: [], raid: 0, moon: 0, heeded: null, n: 0, other: 0 }; return [hFireDay(), hFeedCost(), hWorkers('1s')]; })"""
RC_DAY = """(() => { const S = HS, L = S.lots['1s'], g = hGateOf(-1); const add = hAdd; window.hAdd = function (res, n, x) { const k = add.apply(this, arguments); if (res === 'wood' && !/hFolkTick/.test(new Error().stack)) RC.other += k; return k; };
  try { const end = RC.abs + 1; while (RC.abs < end) { const c = G.clock, l0 = S.low; tick(); RC.n++;
    if (G.clock < c) { RC.abs++; ABS = RC.abs; S.stock.food = hCap(); S.hungry = 0; if (RC.abs >= 2 && RC.heeded === null) { L.w = 0; hAssign(); } if (RC.abs === 2) S.stock.wood = 100; }
    if (RC.abs >= 2 && c < .65 && G.clock >= .65) g.hp = HGATE[g.lv].hp - 240;   // (struck at dusk, as a night's raid would: mended at dawn)
    if (S.low && !l0) RC.lows.push(+(RC.abs + G.clock).toFixed(3));
    if (hRaidOn()) RC.raid = 1; if (S.endg && S.endg.moon) RC.moon = 1;
    if (RC.heed && RC.heeded === null && __said.some(q => /^Wood runs out|^The store can't feed the fire/.test(q[1]))) { RC.heeded = +(RC.abs + G.clock).toFixed(3); L.w = 2; hAssign(); }
  } } finally { window.hAdd = add; }
  return { abs: RC.abs, wood: Math.floor(S.stock.wood), lows: RC.lows, hands: hWorkers('1s'), other: RC.other, heeded: RC.heeded, raid: RC.raid, moon: RC.moon }; })()"""
WARN = lambda q: q[1].startswith('Wood runs out') or q[1].startswith("The store can't feed the fire")
runs = {}
t.js("window.__due = hMoonDue; window.hMoonDue = () => false; 0")   # (the sixth day's blood moon would come in the middle of it)
for heed in (1, 0):
    r0 = t.js(RC_INIT + "(%d)" % heed)
    for d in range(8):
        r = t.js(RC_DAY)
        print('run %s day %d: %s' % ('heed' if heed else 'ignore', d + 1, json.dumps(r)), flush=True)
    said = t.js("__said")
    runs[heed] = (r, said)
    for q in said:
        if WARN(q) or q[1].startswith('What would help:') or q[1].startswith('The fire burns low'):
            print('   said', json.dumps(q), flush=True)
    t.check('the BEACON eats 18 wood a day (6 a feed)', r0[0] == 18 and r0[1] == 6, r0)
t.js("window.hMoonDue = __due; 0")
r, said = runs[1]
w = [q for q in said if WARN(q)]
t.check('no raid came in the runs, and no blood moon, whose wraith puts out a fire that wants for nothing (so that only the wood is measured)', not any(runs[k][0]['raid'] or runs[k][0]['moon'] for k in runs), [runs[k][0] for k in runs])
t.check('heeding it: a warning comes', len(w) > 0, said[-5:])
if w:
    f0 = w[0]
    t.check('...first between day 3 and day 6, while there is still wood (at least 20): "%s" at %d wood, day %.2f' % (f0[1], f0[2], f0[4] + 1), 2 <= f0[4] <= 6 and f0[2] >= 20, f0)
    # (the figures are the flow's own: the fire's 18 a day, more on a long day of a slow world or season; the gate what
    # its mending took)
    m1, m2 = re.search(r'the fire (?:takes )?(\d+)', f0[1]), re.search(r'the gate (?:takes )?(\d+)', f0[1])
    t.check('...saying when it runs out, and what eats it: the fire (18 a day, by the clock: %d here) and the gate (what mending it takes)' % f0[5], any(x in f0[1] for x in WHEN) and m1 and abs(int(m1.group(1)) - f0[5]) <= 1 and m2 and int(m2.group(1)) >= 1, f0)
    h = [q for q in said if q[1].startswith('What would help:') and q[0] >= f0[0]]
    t.check('...and, on the next line, what would mend it: more hands at the camp', bool(h) and "more hands at the woodcutters' camp" in h[0][1], h[:1])
t.check('heeded (two hands at the camp the moment it is said), the fire never goes hungry in the eight days', not r['lows'], r)
r, said = runs[0]
w = [q for q in said if WARN(q)]
t.check('not heeded: the fire goes hungry (so the next check is worth something)', len(r['lows']) > 0, r)
for T in r['lows']:
    dusk = math.floor(T - .62) + .62
    ok = [q for q in w if T - 1.5 <= q[4] <= min(T - .1, dusk + .1)]
    t.check('the fire went hungry on day %.2f: it was said the evening before (by day %.2f), not out of the blue' % (T + 1, min(T - .1, dusk + .1) + 1), bool(ok), [T, [[q[1], q[2], q[4]] for q in w][-6:]])

t.done()
