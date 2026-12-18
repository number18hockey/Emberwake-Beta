# The gate built by hand (brief 8.7: game/16-hearth/7-raids.js hGateLay, hGateDone; 91-builders.js hGateRaiseTick,
# hGateNear, hGateMendDraw; 42-townlife.js hRaise; 93-goals.js hGoalGate; 8-panels.js and 7-raids.js hRoadOpenLine;
# 97-map.js hMapWallsMini, hGateAsk; 18-wartable.js hTableWalls; 40-walls.js hGateFrames, hPosternDraw; its numbers in
# BALANCE_CONFIG.gate). Checked here, with real clicks and keys where a player would use them:
#  - while the first gate is wanted, the corner minimap and the war table (opened with its key) show both gateways, and
#    the war table names one under the pointer;
#  - BUILD, the gate's row, and a click on the west gateway lay it out: paid for, but no wall stands yet; the task counts
#    it (built N%), and GOING UP N% stands over it;
#  - the warden by it with E held ('lend a hand: the west gate'), and the town's free hands at it: it takes at least 20
#    seconds all the same, and only then does the palisade stand, with its posterns;
#  - then the task is CLOSE THE EAST ROAD, with its price; and while another task is on top, the HUD says "the east road
#    is open" (its tip under the pointer);
#  - the east gate laid out the same way is kept half built with the town, and an older save without it opens; the
#    warden alone builds it at night in about 40 seconds; then the road line and the task are gone. Drawn without a fault.
import os, sys, json, re
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town, WALK

t = Town()
t.grow(); t.step(100)
GC = t.js("BALANCE_CONFIG.gate")
t.check("the gate's build numbers are in the config", GC.get('build', [0, 0])[1] > 0 and GC.get('least', 0) >= 20 and GC.get('hands', 0) > 0 and GC.get('bump', 0) <= 60 and 'postern' in GC, GC)
t.js("""window.hSitesTick = () => {}; window.hWayTick = () => {}; window.hWildTick = () => {};
  window.QUIET = () => { for (const u of HU.list) if (u.team !== 0) u.gone = true; HS.nextRaid = 1e9; };
  HS.told.night1 = 2; HS.nextRaid = 1e9; HS.raids = 1; HS.told.gf = 'table'; HVIL.fest = 0; HS.fell = []; hFellWaitSet(); G.clock = .3; QUIET();
  window._txt = null; for (const nm of ['textC', 'drawText']) { const f = window[nm]; window[nm] = function (c, s) { if (window._txt && typeof s === 'string') window._txt.push(s); return f.apply(this, arguments); }; }
  window.SEEN = () => { window._txt = []; render(1); const o = window._txt; window._txt = null; return o; };
  window.GOAL = () => { const g = hGoal(); return g ? { t: g.t, id: g.id, bars: (g.bars || []).map(b => [b.l, b.n, b.of, !!b.pct]), cost: (g.cost || []).map(q => [q.r, q.need]), wait: g.wait || '' } : null; };
  0""")
t.step(5)
AT = "([wx, wy]) => { render(1); const r = cv.getBoundingClientRect(), k = r.width / cv.width; return [r.left + (wx - TOWN.vl) * TOWN.z * k, r.top + (wy - TOWN.vt) * TOWN.z * k]; }"
g = t.js("GOAL()")
t.check('the first gate is the task: RAISE A PALISADE AND GATE, built 0 of 1, its price under it', g and g['t'] == 'RAISE A PALISADE AND GATE' and g['bars'] == [['built', 0, 1, False]] and g['cost'] == [['wood', 40]], g)

# ---------------- the gateways on the corner minimap and the war table, before any gate ----------------
MINI = """(() => { const f = window.hMapWallsMini, out = []; window.hMapWallsMini = function (c, P) { const q = [P(hGateX(-1), 184), P(hGateX(1), 184)], fr = c.fillRect;
  c.fillRect = function (x, y, w, h) { if (w === 1 && h === 3 && q.some(p => p[0] === x && p[1] - 1 === y)) out.push(c.fillStyle); return fr.apply(this, arguments); };
  try { return f.apply(this, arguments); } finally { c.fillRect = fr; } }; render(1); window.hMapWallsMini = f; return out; })()"""
r = t.js(MINI)
t.check('the corner minimap marks both gateways while the first gate is wanted (gold)', len(r) == 2 and all(c in ('#ffd35a', '#fff1a8') for c in r), r)
t.js("render(1)")
t.key('KeyM'); t.js("render(1); render(1)"); t.key('Tab'); t.js("render(1); render(1)")
TABLE = """(() => { const f = window.hTableWalls, out = { at: [], col: [] }; window.hTableWalls = function (c, P, bx) { out.at = [P(hGateX(-1), 184), P(hGateX(1), 184)]; return f.apply(this, arguments); };
  render(1); window.hTableWalls = f; const r = cv.getBoundingClientRect(), k = r.width / cv.width * VS.ui; out.page = out.at.map(p => [r.left + (p[0] + .5) * k, r.top + (p[1] + .5) * k]); out.open = UI.open; return out; })()"""
r = t.js(TABLE)
t.check('the war table, opened with its keys (the map, then the next page), draws both gateways', r['open'] and t.js("HWT.tab || (typeof HMAP !== 'undefined' && HMAP.tab)") == 'table' and len(r['at']) == 2, [r['open'], r['at']])
tip = None
if r['page']:
    t.pg.mouse.move(r['page'][0][0], r['page'][0][1]); t.js("render(1); render(1)")
    tip = t.js("TOWN.tip ? TOWN.tip.map(l => l[0]) : null")
t.check('and names the west one under the pointer: no gate, the road runs straight in', bool(tip) and tip[0] == 'WEST GATEWAY' and 'no gate' in tip[1], tip)
t.shot('hearth_gate_table.png')
t.key('Escape'); t.js("render(1); render(1)"); t.pg.wait_for_timeout(700)
t.check('the war table shut again', not t.js("UI.open"), t.js("UI.open"))

# ---------------- laid out by real clicks ----------------
gx = t.js("Math.round(hGateX(-1))")
t.js("(() => { const u = HU.cmd; u.x = u.px = hGateX(-1) + 22; u.y = u.py = 186; u.path = null; u.mx = null; })(); 0"); t.step(30)
t.js("for (let i = 0; i < 60; i++) render(1)")
wood0 = t.js("HS.stock.wood")
dock = [q for q in t.tags() if q[0] == 'btn:dock build']
if dock: t.click(dock[0][1], dock[0][2]); t.js("render(1); render(1)")
row = [q for q in t.tags() if q[0] == 'btn:build gate']
for grp in [q for q in t.tags() if q[0].startswith('btn:group ')]:
    if row: break
    t.click(grp[1], grp[2]); t.js("render(1); render(1)"); row = [q for q in t.tags() if q[0] == 'btn:build gate']
t.check("BUILD from the dock, and the gate's row there", bool(dock) and bool(row), [q[0] for q in t.tags() if q[0].startswith('btn:')][:30])
if row: t.click(row[0][1], row[0][2]); t.js("render(1); render(1)")
t.check('the gate in hand', t.js("TOWN.place && TOWN.place.k") == 'gate', t.js("TOWN.place && TOWN.place.k"))
r = t.js(MINI)
t.check('in hand, the minimap still marks both gateways', len(r) == 2, r)
p = t.pg.evaluate(AT, [gx, 184]); t.pg.mouse.move(p[0], p[1]); t.js("render(1); render(1)")
t.click(p[0], p[1]); t.js("render(1)")
if t.js("!!TOWN.place && TOWN.place.k === 'gate'"): t.click(p[0], p[1]); t.js("render(1)")
r = t.js("[HS.gate.w.up, HS.gate.w.b, HS.gate.w.lv, hWallLv(), HWALL.posts.length, HS.stock.wood, !!TOWN.place]")
t0 = t.js("HU.t")
t.check('a click on the west gateway lays it out: paid for (40 wood), going up, and no wall stands yet', r[0] == 1 and r[1] == 0 and r[2] == 0 and r[3] == 0 and r[4] == 0 and wood0 - r[5] == 40 and not r[6], [wood0, r])
t.step(7)   # (what is in reach is looked at every few ticks: 15-warden.js)
g = t.js("GOAL()")
t.check('the task counts it now: built 0%', g and g['t'] == 'RAISE A PALISADE AND GATE' and g['bars'] == [['built', 0, 100, True]], g)

# ---------------- built by hand: the warden with E held, and the town's free hands ----------------
r = t.js("[HWD.near && HWD.near.label, HWD.near && HWD.near.hold]")
t.check("by it, the warden's prompt: 'lend a hand: the west gate', held", r[0] == 'lend a hand: the west gate' and r[1] > 0, r)
t.pg.keyboard.down('KeyE')
t.step(3)
r = t.js("[HWD.act && HWD.act.hand, hGateRaiseHand('w')]")
t.check('E held at it: the warden is at work on it', r == ['raise:w', True], r)
folk, pcts, drawn, cards = 0, [], [], []
for i in range(30):
    if t.js("HS.gate.w.lv > 0"): break
    t.js("QUIET(); for (let i = 0; i < 60; i++) tick(); 0")
    folk = max(folk, t.js("HGB.at.w"))
    if t.js("HS.gate.w.lv > 0"): break
    pcts.append(t.js("Math.floor(HS.gate.w.b * 100)"))
    if i in (4, 9):
        seen = t.js("SEEN()")
        drawn += [s for s in seen if s.startswith('GOING UP')]
        g = t.js("GOAL()"); cards.append(g and g['bars'])
        if i == 9: t.js("G.banner = null; G.bannerQ.length = 0; render(1); 0"); t.shot('hearth_gate_going_up.png')   # (a banner of the town's growing, laid over it, cleared for the picture)
done_ok = t.until("HS.gate.w.lv > 0", most=1200, by=1)
t1 = t.js("HU.t")
t.pg.keyboard.up('KeyE'); t.step(8)   # (what stands in the way is looked at again every few ticks: 1-hearth.js)
secs = (t1 - t0) / 60.0
t.check('GOING UP N% stands over it as it goes up, and the task counts the same', any(re.match(r'GOING UP \d+%$', s) for s in drawn) and all(c and c[0][0] == 'built' and c[0][3] for c in cards), [drawn[:3], cards])
t.check('the town\'s free hands came to raise it (%d at it)' % folk, folk >= 1, folk)
t.check('it went up steadily, never past 100: %s' % pcts[::5], pcts == sorted(pcts) and max(pcts) <= 100, pcts)
t.check('with the warden helping, it took at least 20 seconds (%.1f s)' % secs, done_ok and secs >= 20, [done_ok, round(secs, 1)])
r = t.js("[HS.gate.w.lv, HS.gate.w.hp, HGATE[1].hp, HS.gate.w.up, hWallLv(), HWALL.posts.length, TOWN.feed.map(f => f.text).filter(s => /palisade goes up/.test(s))]")
t.check('only then does the palisade stand, whole, with its posterns, and the news says so', r[0] == 1 and r[1] == r[2] and r[3] == 0 and r[4] == 1 and r[5] >= 2 and r[6] and 'gate on the west road' in r[6][-1], r)

# ---------------- then the east road: the task, and the HUD line while another task is on top ----------------
t.step(5)
g = t.js("GOAL()")
t.check('the task now: CLOSE THE EAST ROAD, built 0 of 1, with its price', g and g['t'] == 'CLOSE THE EAST ROAD' and g['bars'] == [['built', 0, 1, False]] and g['cost'] == [['wood', 40]], g)
seen = t.js("SEEN()")
t.check('while the task says it, the HUD does not say it twice', not any(s == 'the east road is open' for s in seen) and t.js("hRoadOpenLine()") is None, [s for s in seen if 'road' in s])
t.js("(() => { HS.told.night1 = 0; G.clock = .6; const u = HU.cmd; u.x = u.px = hMid() + 300; u.y = u.py = 420; u.path = null; u.mx = null; QUIET(); })(); 0"); t.step(10)
t.js("for (let i = 0; i < 40; i++) render(1)")
g = t.js("GOAL()")
seen = t.js("SEEN()")
t.check('with another task on top (%s), the HUD says "the east road is open"' % (g and g['t']), g and g['id'].split(':')[0] != 'gate' and 'the east road is open' in seen, [g and g['t'], [s for s in seen if 'road' in s]])
HUDAT = """(() => { const f = window.drawText; let at = null; window.drawText = function (c, s, x, y) { if (s === 'the east road is open') at = [x, y]; return f.apply(this, arguments); }; render(1); window.drawText = f;
  if (!at) return null; const r = cv.getBoundingClientRect(), k = r.width / cv.width * VS.ui; return [r.left + (at[0] + 12) * k, r.top + (at[1] + 3) * k]; })()"""
p = t.js(HUDAT); tip = None
if p:
    t.pg.mouse.move(p[0], p[1]); t.js("render(1); render(1)"); tip = t.js("TOWN.tip ? TOWN.tip.map(l => l[0]) : null")
t.check('its tip under the pointer says what it means and what to do', bool(tip) and tip[0] == 'THE EAST ROAD IS OPEN' and any('BUILD a gate' in s for s in tip), tip)
t.shot('hearth_gate_road_open.png')
t.js("HS.told.night1 = 2; G.clock = .3; 0"); t.step(4)

# ---------------- the east gate: laid out, kept with the town, and built by the warden alone at night ----------------
ex = t.js("Math.round(hGateX(1))")
t.js("(() => { const u = HU.cmd; u.x = u.px = hGateX(1) - 22; u.y = u.py = 186; u.path = null; u.mx = null; })(); QUIET(); 0"); t.step(30)
t.js("for (let i = 0; i < 60; i++) render(1)")
dock = [q for q in t.tags() if q[0] == 'btn:dock build']
if dock: t.click(dock[0][1], dock[0][2]); t.js("render(1); render(1)")
row = [q for q in t.tags() if q[0] == 'btn:build gate']
for grp in [q for q in t.tags() if q[0].startswith('btn:group ')]:
    if row: break
    t.click(grp[1], grp[2]); t.js("render(1); render(1)"); row = [q for q in t.tags() if q[0] == 'btn:build gate']
if row: t.click(row[0][1], row[0][2]); t.js("render(1); render(1)")
p = t.pg.evaluate(AT, [ex, 184]); t.pg.mouse.move(p[0], p[1]); t.js("render(1); render(1)")
t.click(p[0], p[1]); t.js("render(1)")
if t.js("!!TOWN.place && TOWN.place.k === 'gate'"): t.click(p[0], p[1]); t.js("render(1)")
t.check('the east gate laid out the same way', t.js("HS.gate.e.up") == 1 and t.js("HS.gate.e.lv") == 0, t.js("HS.gate.e"))
t.step(2)
g = t.js("GOAL()")
t.check('the task counts it: CLOSE THE EAST ROAD, built 0%', g and g['t'] == 'CLOSE THE EAST ROAD' and g['bars'] == [['built', 0, 100, True]], g)
r = t.js("""(() => { HS.gate.e.b = .4; const d = JSON.parse(JSON.stringify(hearthSave())); hearthLoad(d); hearthBegin(false); const a = [HS.gate.e.up, HS.gate.e.b, HS.gate.e.lv, hWallLv()];
  const d2 = JSON.parse(JSON.stringify(hearthSave())); delete d2.gate.e.up; delete d2.gate.e.b; hearthLoad(d2); hearthBegin(false); const b = [HS.gate.e.up, HS.gate.e.lv];
  hearthLoad(d); hearthBegin(false); QUIET(); return [a, b, [HS.gate.e.up, HS.gate.e.b]]; })()""")
t.check('a gate going up is kept with the town, as far as it got; an older save without it opens with the road open', r[0] == [1, 0.4, 0, 1] and r[1] == [0, 0] and r[2] == [1, 0.4], r)
t.js("(() => { HS.gate.e.b = 0; G.clock = .8; HS.told.night1 = 2; QUIET(); const u = HU.cmd; u.x = u.px = hGateX(1) - 20; u.y = u.py = 186; u.path = null; u.mx = null; })(); 0"); t.step(40)
t.js("HS.gate.e.b = 0; QUIET(); 0")
t.check("by it at night: 'lend a hand: the east gate'", t.js("HWD.near && HWD.near.label") == 'lend a hand: the east gate', t.js("HWD.near && HWD.near.label"))
t.pg.keyboard.down('KeyE')
a0 = t.js("HU.t")
ok = t.until("HS.gate.e.lv > 0 || (QUIET(), false)", most=3600, by=1)
a1 = t.js("HU.t")
t.pg.keyboard.up('KeyE'); t.step(1)
r = t.js("[G.dn, HGB.at.e, HS.folk.filter(f => f.chore === 'r1').length]")
secs = (a1 - a0) / 60.0
t.check('the warden alone, by night, with E held: about 40 seconds (%.1f s), nobody else at it' % secs, ok and 36 <= secs <= 44 and r[1] == 0 and r[2] == 0, [ok, round(secs, 1), r])
t.step(5)
g = t.js("GOAL()")
seen = t.js("SEEN()")
t.check('both roads shut: no gate task, no road line', (not g or g['id'].split(':')[0] != 'gate') and t.js("hRoadOpenLine()") is None and not any('road is open' in s for s in seen), [g and g['t'], [s for s in seen if 'road' in s]])
r = t.js(MINI)
t.check('the minimap marks both gateways with their gates', len(r) == 2 and all(c in ('#d9a066', '#fff1a8') for c in r), r)
t.check('drawn, laid out, going up and standing, without a fault', not t.errs, t.errs[:2])
t.done()
