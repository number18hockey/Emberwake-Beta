# The HUD tells the truth (brief 6.10), kept plain (63-calm.js). Checked here: there is no speed button on the top bar
# and nothing written there says what holds the day: on foot the day runs at 1x whatever is near (calm deer, hares and
# a forest spirit at your elbow, game running from you, a wolf risen against you, a raid far off or on the town), and
# from above it crawls at 1/4x; a foe near changes nothing on the bar, the stores stay where they were. The siege plate
# shows only once a siege has begun, not at a scout's approach. A squad following you is known to be WITH YOU only when
# it is (far behind, FOLLOWING, so many BACK), and the strip writes neither. A goal's price counts only
# what the store holds: all of it found but some still on your back, the building is not counted begun, its number under
# the bar is in the ember's colour (not the ink of a price met), and the hint says to bring it home. A trickle of food
# eaten as it comes does not jump the stores to and
# fro (kept plain, the chip says 0, and the stores never move for it); and the folk count says it counts the soldiers too.
# health with a salve says NOT HURT. By night a line under the task at hand says what the town is doing, and it is true.
# And no raw float reaches the screen.
import os, sys, json, re
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

# everything written on the screen in one picture (drawText, textS, textO: what every word goes through)
CAP = """(() => { if (!window.__cap) { const D = window.drawText, T = window.textS, O = window.textO; window.__said = [];
  window.drawText = function (c, s, ...a) { if (__said.length < 4000) __said.push(String(s)); return D(c, s, ...a); };
  window.textS = function (c, s, ...a) { if (__said.length < 4000) __said.push(String(s)); return T(c, s, ...a); };
  window.textO = function (c, s, ...a) { if (__said.length < 4000) __said.push(String(s)); return O(c, s, ...a); }; window.__cap = 1; }
  __said.length = 0; render(1); render(1); return __said.slice(); })()"""
FLOAT = re.compile(r'(?<![\d.:])\d+\.\d{2,}(?![\d.])')
floats = []
def said():
    s = t.js(CAP)
    floats.extend(q for q in s if FLOAT.search(q))
    return s

# any button on the top bar that says a speed, or what holds the day (kept plain: there is none)
def speed_btns():
    t.js("render(1); render(1)")
    return [q[0] for q in t.tags() if re.match(r'btn:(\d+x|1/4x|RESTING|PAUSED|SLOW)', q[0])]
WORD = {3: '3x', 2: '2x', 1: '1x', 0.25: '1/4x', 0: 'PAUSED'}
def truth(what, want):
    sp = t.js("hearthSpeed()"); b = speed_btns()
    t.check('no speed button on the top bar, and the day runs at %s: %s' % (WORD.get(want, want), what), not b and sp == want, [sp, b])
    return sp

t = Town()
t.step(60); t.grow()
QUIET = "window.__orig = window.__orig || { sites: hSitesTick }; window.hSitesTick = () => {}; window.hWayTick = () => {}; window.hWildTick = () => {}; HS.nextRaid = 1e9; G.clock = .3; HUI.toasts.length = 0; G.banner = null; G.bannerQ.length = 0; TOWN.report = null; TOWN.repq = []; for (const u of HU.list) if (u.team !== 0) u.gone = true; 0"
t.js(QUIET); t.step(30); t.pg.mouse.move(640, 300)

# ---------------- no speed buttons, and calm animals ----------------
truth('with nothing near', 1)
r = t.js("""(() => { const u = HU.cmd, L = [hBeastUnit('doe', u.x + 34, u.y + 8, 1, { calm: 1, brain: hPreyBrain, onDie: hWildDie }), hBeastUnit('stag', u.x - 40, u.y + 14, 1, { calm: 1, brain: hPreyBrain, onDie: hWildDie }),
  hBeastUnit('hare', u.x + 20, u.y - 26, 1, { calm: 1, brain: hPreyBrain, onDie: hWildDie })]; hSpirits(u.x - 50, u.y - 40, 1, L); window.__calm = L; return L.length; })()""")
worst = t.js("""(() => { let lo = 9, hot = 0, run = 0; for (let i = 0; i < 240; i++) { tick(); lo = Math.min(lo, hearthSpeed()); hot = Math.max(hot, HWD.hot); run = Math.max(run, __calm.filter(u => u.prey && !u.calm && !u.dead).length); } return [lo, hot, run, __calm.filter(u => !u.dead && !u.gone && Math.hypot(u.x - HU.cmd.x, u.y - HU.cmd.y) < BALANCE_CONFIG.hud.danger.r).length]; })()""")
t.check('a doe, a stag, a hare and a forest spirit at your elbow, and game running from you: the day stays at 1x throughout, and none is a danger', r == 4 and worst[0] == 1 and worst[1] == 0, [r, worst])
truth('with calm beasts and game about you', 1)
t.js("(() => { for (const u of __calm) u.gone = true; const u = HU.cmd; window.__wolf = []; hWildBand('wolf', 1, u.x + 110, u.y + 20, 1, {}, __wolf); for (const w of __wolf) w.calm = 0; return 1; })()")
ok = t.until("HWD.hot > 0", 200, 5)
truth('a wolf risen against you', 1)
t.check('a wolf that has risen against you is a danger near, and nothing on the screen says so in words', ok and not any('DANGER' in q for q in said()), ok)
t.js("(() => { for (const w of __wolf) w.gone = true; return 1; })()"); t.step(10)
truth('the wolf gone', 1)
# (a raid set out, still far off on the road: it holds nothing. On the town, it holds the day, and says so)
t.js("(() => { for (const r of HS.rivals) { r.truce = 0; r.cd = 0; r.out = 0; } HU.truce = {}; HS.nextRaid = 1e9; return !!hRaidStart(); })()"); t.step(5)
far = t.js("(() => { const R = HS.raid; let near = 1e9; for (const g of R.groups) near = Math.min(near, Math.hypot(g.x - HU.cmd.x, g.y - HU.cmd.y)); return [R.st, R.seen | 0, Math.round(near), hearthSpeed(), TOWN.speed]; })()")
t.check('a raid set out, still far down the road: the day runs at 1x', far[0] == 'march' and far[3] == 1, far)
truth('a raid far off on the road', 1)
t.until("HS.raid && HS.raid.seen", 20000, 20)
truth('the horn blown, while they march', 1)
ok = t.until("!HS.raid || HS.raid.st === 'on'", 20000, 10)
truth('a raid on the town', 1)
t.check('a raid on the town: nothing on the bar says so in words', ok and t.js("!!HS.raid") and not any(q.startswith('1x') or 'RAID ON' in q for q in said()), ok)
t.shot('hearth_hudtruth_raid.png')
t.js("(() => { const R = HS.raid; if (R) { for (const u of R.units) u.gone = true; for (const g of R.groups) g.st = 'out'; } return 1; })()")
t.until("!HS.raid", 3000, 10); t.js(QUIET); t.js("HU.cmd.hp = HU.cmd.maxhp; HWD.fall = 0; 0"); t.step(30)
t.key('Tab'); t.step(3)
truth('from above (TAB), where it crawls', .25)
t.key('Tab'); t.step(3)
truth('back on foot', 1)

# ---------------- a foe near changes nothing on the bar ----------------
# (kept plain: there is no held button to grow it. Before each look the stores are put at 200, the renown and the silver
# as they were and the hour at midday, so that no number or word grows the bar meanwhile; the wolf is not to be killed)
t.js("window.__pin = { rn: HS.renown, ag: hRealmOn() ? HS.realm.ag : null }; 0")
PIN = "(() => { for (const r of HRES) if (hKnown(r)) HS.stock[r] = 200; HS.renown = __pin.rn; if (__pin.ag !== null) HS.realm.ag = __pin.ag; G.clock = Math.floor(G.clock) + .3; return 1; })()"
def food_y():
    t.js(PIN); t.js("render(1); render(1)")
    f = [q for q in t.tags() if q[0] == 'btn:stock food']
    return f[0][2] if f else 999
y0 = food_y()
t.js("(() => { const u = HU.cmd; window.__wolf = []; hWildBand('wolf', 1, u.x + 110, u.y + 20, 1, {}, __wolf); for (const w of __wolf) { w.calm = 0; w.hp = w.maxhp = 1e6; } return 1; })()")
ok = t.until("HWD.hot > 0", 200, 5); y = food_y(); s = said()
t.check('a wolf risen against you: the bar says nothing of it, and the stores stay where they were', ok and y0 < 999 and y == y0 and not any('DANGER' in q for q in s) and not speed_btns(), [ok, y0, y, [q for q in s if 'DANGER' in q]])
t.shot('hearth_hudtruth_room.png')
t.js("(() => { for (const w of __wolf) w.gone = true; return 1; })()"); t.step(10)

# ---------------- the siege plate ----------------
K = t.js("""(() => { const L = Object.values(HC.castles).filter(K => !K.wet && !hLandOf(HC.sites[K.id]).own); L.sort((a, b) => Math.hypot(a.x - hMid(), a.y - 184) - Math.hypot(b.x - hMid(), b.y - 184)); const K = L[0]; return K ? { id: K.id, gx: K.gate.x, yS: K.yS } : null; })()""")
if K:
    t.js("(([x, y]) => { const c = HU.cmd; c.x = c.px = x; c.y = c.py = y; c.path = null; c.mx = null; c.inv = 1e9; TOWN.snap = 1; window.hSitesTick = __orig.sites; return 1; })(%s)" % json.dumps([K['gx'], K['yS'] + 150]))
    t.until("!!(HSITE.live[%d] && HSITE.live[%d].k)" % (K['id'], K['id']), 400, 10)
    t.js("window.hSitesTick = () => {}; 0")
    plate = "(() => { const c = document.createElement('canvas').getContext('2d'); return hSiegeHud(c, 60) | 0; })()"
    a = t.js("(id => { const s = HC.sites[id], V = HSITE.live[id]; if (!V || !V.k) return null; hCastleAlarm(s, HU.cmd); return [V.alarm | 0, V.sg | 0, !!hSiegeNow()]; })(%d)" % K['id'])
    b = t.js(plate)
    t.check("the horn blown at your approach, outside the walls: no siege plate yet", a is not None and a[0] > 0 and a[1] == 0 and not a[2] and b == 0, [a, b])
    c = t.js("(id => { const s = HC.sites[id], V = HSITE.live[id]; hCastleAlarm(s, HU.cmd, 1); return [V.sg | 0, !!hSiegeNow()]; })(%d)" % K['id'])
    d = t.js(plate)
    t.check('its gate struck, the siege begun: the plate shows', c == [1, True] and d > 0, [c, d])
else:
    t.check('a stronghold in this country for the siege plate', False, K)
t.js("(() => { const c = HU.cmd; c.x = c.px = hMid() + 40; c.y = c.py = 190; c.path = null; c.mx = null; TOWN.snap = 1; HSITE.live = {}; for (const u of HU.list) if (u.team !== 0) u.gone = true; return 1; })()"); t.step(30)

# ---------------- WITH YOU, or FOLLOWING so far BACK ----------------
t.js("HARMY.sel = 1; hOrder('follow'); 0"); t.step(10)
t.js("(() => { const q = HARMY.q[0], c = HU.cmd; for (const u of q.units) { u.x = u.px = c.x - 20; u.y = u.py = c.y + 12; } return 1; })()"); t.step(20)
near = said(); nw = t.js("hOrderWord(0)")
t.check('a squad following at your heels is known to be WITH YOU (and where), and the strip does not write it', nw[0] == 'WITH YOU' and nw[1].startswith('with you: ') and 'WITH YOU' not in near, nw)
t.js("(() => { const q = HARMY.q[0], c = HU.cmd; for (const u of q.units) { u.x = u.px = c.x - 330; u.y = u.py = c.y + 20; u.path = null; } q.cx = c.x - 330; q.cy = c.y + 20; return 1; })()"); t.step(2)
farw = said(); fw = t.js("hOrderWord(0)")
t.check('the same squad 330 px behind: FOLLOWING, so many BACK, not WITH YOU, and the strip writes neither', fw[0].startswith('FOLLOWING, ') and fw[0].endswith(' BACK') and not any(s.startswith('FOLLOWING, ') for s in farw) and 'WITH YOU' not in farw, [fw, [s for s in farw if 'FOLLOW' in s or 'WITH' in s]])
t.js("HARMY.sel = 7; hOrder('hold'); 0"); t.step(5)

# ---------------- the stores: NO FOOD, and who the folk count counts ----------------
# (the chip after the food's, where it stands on the bar: the other stores at 200 each time, so none grows meanwhile)
def after_food(food):
    t.js("(f => { for (const r of HRES) if (hKnown(r)) HS.stock[r] = r === 'food' ? f : 200; HEC.warn = null; return 1; })(%d)" % food); s = said()
    L = sorted([q for q in t.tags() if q[0].startswith('btn:stock ')], key=lambda q: (q[2], q[1])); i = [q[0] for q in L].index('btn:stock food')
    return s, (L[i + 1][1] if i + 1 < len(L) and L[i + 1][2] == L[i][2] else None)
s, nx0 = after_food(0)
t.check('no food in the store, the fire lit: the chip says 0, and no words (kept plain)', 'NO FOOD' not in s and '0' in s, [q for q in s if 'FOOD' in q or q == '0'][:8])
s, nx1 = after_food(5)
t.check('a trickle in, eaten as it comes: the food says what there is, and the stores after it stay where they were', 'NO FOOD' not in s and nx0 is not None and nx1 == nx0, [nx0, nx1])
t.js("HS.stock.food = 120; 0"); t.step(t.js("BALANCE_CONFIG.hud.noFood") + 30); s, nx2 = after_food(5)
t.check('...nor once the food has lasted a while: the stores after it never moved', nx2 is not None and nx2 == nx0, [nx0, nx2])
t.js("HS.stock.food = 120; 0")
fa = t.js("[HS.folk.length, HS.army.length, hBeds()]"); s = said(); want = '%d+%d/%d' % (fa[0], fa[1], fa[2])
t.check('the folk count says the soldiers are counted apart: ' + want, want in s, [fa, [q for q in s if '/' in q][:8]])

# ---------------- H with nothing to do ----------------
t.js("HS.gear.salve = 0; HU.cmd.hp = Math.round(HU.cmd.maxhp / 2); TOWN.pops.length = 0; TOWN.feed.length = 0; HWD.salveT = -1e9; 0")
t.key('KeyH'); t.step(2)
r = t.js("[TOWN.pops.map(p => p.text), TOWN.feed.map(f => f.text)]")
t.check('H hurt with no salve left: NO SALVE LEFT over you, and the news says where one is made', 'NO SALVE LEFT' in r[0] and any(f.startswith('No salve left. The hearth boils one') for f in r[1]), r)
t.js("HS.gear.salve = 1; HU.cmd.hp = HU.cmd.maxhp; TOWN.pops.length = 0; HWD.salveT = -1e9; 0")
t.key('KeyH'); t.step(2)
r = t.js("[TOWN.pops.map(p => p.text), HS.gear.salve]")
t.check('H at full health with a salve: NOT HURT, and the salve kept', 'NOT HURT' in r[0] and r[1] == 1, r)
t.js("HS.gear.salve = 2; 0")

# ---------------- a goal's bar, full only with what the store holds ----------------
# (8.5: a building's goal counts the building, built 0/1, with its price as a line under the bar; a goal with no
# building, the fire's, still has a bar for each thing it asks for)
r = t.js("""(() => { const g = hGoal(); if (!g || !g.bars) return null; const C = (g.cost || [])[0], B = C ? null : (g.bars || []).find(b => !b.pct && HRES.includes(b.l)); if (!C && !B) return { t: g.t, bars: g.bars };
  const r = C ? C.r : B.l, need = C ? C.need : B.of; HS.stock[r] = 0; HS.pack[r] = need + 2; const h = hGoal();
  return { t: h.t, r, need, bar: C ? null : h.bars.find(q => q.l === r), cost: C ? h.cost.find(q => q.r === r) : null, built: C ? h.bars.find(q => q.l === 'built') : null, hint: h.hint, at: h.at }; })()""")
inks = t.js("""(n => { const D = window.drawText, out = []; window.drawText = function (c, s, x, y, col, ...a) { if (String(s) === n) out.push(col); return D(c, s, x, y, col, ...a); }; try { render(1); render(1); } finally { window.drawText = D; } return [out, HUI.ember]; })(%s)""" % json.dumps(str(r['need']) if r and r.get('need') else '-')) if r and r.get('cost') else None
if r and r.get('cost'):
    ok = r['cost']['have'] >= r['cost']['need'] and r['cost']['store'] < r['cost']['need'] and r['built'] and r['built']['n'] == 0 and inks and inks[1] in inks[0] and r['hint'] == 'all of it found: bring it home to the store'
else:
    ok = r and r.get('bar') and r['bar']['have'] >= r['bar']['of'] and r['bar'].get('pk') == 1 and r['hint'] == 'all of it found: bring it home to the store'
t.check("all of a goal's wood found but still on your back: the building is not counted begun, its price says it is on your back, and the hint says bring it home", bool(ok), [r, inks])
if r and r.get('r'):
    t.js("(r => { HS.pack[r] = 0; return 1; })(%s)" % json.dumps(r['r']))

# ---------------- the town by night ----------------
s = said()
t.check('by day, no night line', not any(q.startswith('NIGHT: ') for q in s), [q for q in s if 'NIGHT' in q])
lit = t.js("""(() => { for (const k of HCOST) HS.stock[k] = 999; const m = hMid(); for (let dx = 40; dx <= 140; dx += 20) for (const s of [1, -1]) for (const y of [150, 140, 130, 230, 250]) { const k = hBuildAt('house', m + s * dx, y, 3); if (!k) continue; if (hBldLit(k)) return k; hRaze(k); } return null; })()""")
t.js("G.clock = .75; 0"); t.step(4); t.until("G.dn <= .3", 4000, 10); t.step(100)
s = said(); night = [q for q in s if q.startswith('NIGHT: ')]
t.check('by night, a house going up in the lamplight: NIGHT: builders work by lamplight', bool(lit) and bool(night) and 'builders work by lamplight' in night[0] and 'rest until dawn' not in night[0], [lit, night])
t.shot('hearth_hudtruth_night.png')
if lit:
    t.js("(k => { hRaze(k); HWORK.nwT = -1e9; return 1; })(%s)" % json.dumps(lit))
t.js("(() => { HS.army.forEach(a => { a.tr = 0; }); HS.res = null; HS.orders = []; HWORK.nwT = -1e9; return 1; })()"); t.step(100)
s = said(); night = [q for q in s if q.startswith('NIGHT: ')]
t.check('nothing going up, nobody drilling: NIGHT: the town sleeps', set(night) == {'NIGHT: the town sleeps'}, night)

t.check('no raw float on the screen in any of it', not floats, floats[:6])
t.done()
