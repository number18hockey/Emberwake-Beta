# The captain, and how hard the country is (brief 4, phase 3: 3.5 and 3.6).
# A careful warden with what a town can make by day 5 or 6 (a copper sword, leather, a shield, the fire at three) beats
# the fort's captain one to one, and one who stands and trades blows does not: each great blow leaves the captain spent
# a while (siege.captain.spent), and its marks are drawn again over the bodies in its way. A captain hurt and left keeps
# the hurt while the gate is down, through a save, and mends only once it is whole. While the warden is down nothing is
# said over the world (with QUEST POPUPS on, a banner waits), and the fall ends on its own screen, where WAKE UP stands
# them up again (63-calm.js). A rival's captain (or the rival in person) rides only once the town has a wall, or from
# day 5; whoever leads a raid has a boss bar (kept plain: the raid's own bar names nobody); one left for dead stays home a while and the men
# come alone, then comes again scarred, and it is said. The approach line says 'come back with iron' when you alone
# would be no match for the captain. DIFFICULTY is chosen when a town is forged (9.7: the title's NEW TOWN opens FORGE A
# NEW WORLD, and it is chosen there by clicking), kept with the town, shown and changed in the pause menu, and it changes
# the fight: the captain's health and harm, and how the careful warden comes out of it.
import os, sys, re, json
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(HERE, 'helpers'))
from hearth import Town, HEARTH_URL, ON_TITLE, IN_PLAY
from where import shot
BOT = open(os.path.join(HERE, 'helpers', 'fightbot.js')).read()
MAKE = re.search(r'MAKE = """(.*?)"""', open(os.path.join(HERE, 'hearth', 'castles.py')).read(), re.S).group(1)

t = Town(wake=False)   # (this test presses WAKE UP itself, on the fall's own screen: 63-calm.js)
C = t.js("BALANCE_CONFIG.siege.captain")
DF = t.js("BALANCE_CONFIG.difficulty")
t.check('the difficulties are in BALANCE_CONFIG, each with every multiplier, NORMAL all ones',
        all(all(k in DF[d] for k in ('foeHp', 'foeDm', 'raid', 'warn', 'wound', 'fall', 'capHp')) for d in ('easy', 'normal', 'hard')) and all(v == 1 for v in DF['normal'].values()), DF)
t.check("EASY is easier on every count, HARD harder", all(DF['easy'][k] < 1 < DF['hard'][k] for k in ('foeHp', 'foeDm', 'raid', 'wound', 'fall', 'capHp')) and DF['easy']['warn'] > 1 > DF['hard']['warn'], DF)
t.check("the captain's opening, its mending and when a rival's captain rides are in BALANCE_CONFIG", all(k in C['spent'] for k in ('cone', 'lane', 'ring')) and 0 < C['mend'] < 1 and C['raid']['day'] >= 1, [C['spent'], C['mend'], C['raid']])

# ---------------- DIFFICULTY, chosen on the forge by clicking, as a player would ----------------
pg = t.b.new_context(viewport={'width': 1280, 'height': 720}).new_page()
pg.on('pageerror', lambda e: t.errs.append('PAGEERROR ' + str(e)))
pg.goto(HEARTH_URL)
pg.wait_for_function(ON_TITLE, timeout=60000)
TAGS = "(() => { render(1); render(1); const r = cv.getBoundingClientRect(), k = r.width / cv.width; return HITS.filter(h => h.tag).map(h => [h.tag, Math.round(r.left + (h.x + h.w / 2) * VS.ui * k), Math.round(r.top + (h.y + h.h / 2) * VS.ui * k)]); })()"
def ptag(name, start=False):
    at = [q for q in pg.evaluate(TAGS) if (q[0].startswith(name) if start else q[0] == name)]
    return at[-1] if at else None
def pclick(name, start=False):
    q = ptag(name, start)
    if q:
        pg.mouse.click(q[1], q[2]); pg.evaluate("render(1); render(1)")
    return q
t.check('the title has no button for it now: one thing less there', ptag('btn:NEW TOWN') is not None and not any(ptag(n) for n in ('btn:EASY', 'btn:NORMAL', 'btn:HARD')), [x[0] for x in pg.evaluate(TAGS)])
pclick('btn:NEW TOWN')
t.check('NEW TOWN opens FORGE A NEW WORLD, where how hard the new town is to be is chosen: EASY, NORMAL, HARD, NORMAL at first', pg.evaluate("G.state") == 'create' and all(ptag(n) for n in ('btn:EASY', 'btn:NORMAL', 'btn:HARD')) and pg.evaluate("hDiffNext()") == 'normal', [pg.evaluate("G.state"), [x[0] for x in pg.evaluate(TAGS)]])
q = ptag('btn:HARD')
if q:
    pg.mouse.move(q[1], q[2]); tip = pg.evaluate("(() => { render(1); return KIT.hint; })()")
    t.check('over one, what it means is said', tip.startswith('A new town is HARD: ') and 'raids are bigger' in tip, tip)
pclick('btn:HARD')
t.check('clicked, HARD is chosen, and it is kept for next time', pg.evaluate("SETTINGS.hdiff") == 'hard' and 'hdiff' in pg.evaluate("localStorage.getItem('ew_settings')") and pg.evaluate("G.state") == 'create', pg.evaluate("[SETTINGS.hdiff, G.state]"))
pg.mouse.move(5, 5); pg.evaluate("render(1)"); pg.screenshot(path=shot('hearth_forge_difficulty.png'))
pclick('btn:FORGE WORLD')
pg.wait_for_function(IN_PLAY, timeout=60000)
pg.evaluate("G.manual = true")
r = pg.evaluate("(() => { const E = BALANCE_CONFIG.econ.rival, u = hRaider('brute', HU.cmd.x + 400, HU.cmd.y, 3, 0, 1, 0, {}), hp = Math.round(HRK.brute.hp * (1 + E.hp)), dm = HRK.brute.dm * (1 + E.dm); u.gone = true; return [HS.diff, u.maxhp, hp, +(u.dm / dm).toFixed(3), hRaidSizeK(), hDiffWound(14000)]; })()")
t.check('FORGE WORLD after it makes a HARD town: whatever is born there is tougher and hits harder, raids are bigger and wounds longer', r[0] == 'hard' and r[1] == round(r[2] * DF['hard']['foeHp']) and abs(r[3] - DF['hard']['foeDm']) < .002 and abs(r[4] - DF['hard']['raid']) < .01 and r[5] == round(14000 * DF['hard']['wound']), r)
pg.keyboard.press('Escape'); pg.evaluate("for (let i = 0; i < 3; i++) tick(); render(1); render(1)")
q = ptag('btn:DIFFICULTY', True)
t.check("the pause menu shows this town's DIFFICULTY", q is not None and q[0] == 'btn:DIFFICULTY: HARD', q)
pclick('btn:DIFFICULTY', True)
r = pg.evaluate("[HS.diff, SETTINGS.hdiff, TOWN.log.some(l => l.text.indexOf('The country is EASY') === 0), hearthSave().diff]")
t.check('clicked there, it changes this town (and says so), and it is saved with the town', r == ['easy', 'easy', True, 'easy'], r)
q = ptag('btn:DIFFICULTY', True)
t.check('the pause menu then says EASY', q is not None and q[0] == 'btn:DIFFICULTY: EASY', q)
r = pg.evaluate("(() => { const S = {}; hModesLoad(S, {}); const T = {}; hModesLoad(T, { diff: 'hard' }); const U = {}; hModesLoad(U, { diff: 'nonsense' }); return [S.diff, T.diff, U.diff]; })()")
t.check('a town saved before there was a choice loads NORMAL; a kept one loads its own; nonsense loads NORMAL', r == ['normal', 'hard', 'normal'], r)
pg.context.close()

# ---------------- the fort's captain, one to one ----------------
t.grow(); t.step(200)
t.js("HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; HS.witch.told.bolt = 1")
seed = 50; pick = t.js(MAKE + '(%d)' % seed)
while 'fort' not in pick and seed < 120:
    seed += 1; pick = t.js(MAKE + '(%d)' % seed)
fid = pick.get('fort')
t.check('a fort with a captain in the country', fid is not None, pick)
t.js(BOT)
t.js("""(([id]) => { const K = HC.castles[id], c = HU.cmd; c.x = c.px = K.gate.x; c.y = c.py = K.yS + 60; for (const a of HS.army) if (a.u) a.u.gone = true; TOWN.snap = 1; return 1; })([%d])""" % fid)
t.step(64)
# the place made afresh with nobody in it but its captain: its bows silent, its barracks burnt, its fires out, its gate down
SETUP = """(([id, w, a, sh, fire]) => { const s = HC.sites[id], K = HC.castles[id], c = HU.cmd; const L = hLandOf(s); if (HSITE.live[id]) hSiteDespawn(s); L.m = undefined; L.n = -1; L.c = 0; delete L.ch; hSiteSpawn(s); for (let i = 0; i < 3; i++) tick(); const V = HSITE.live[id], cap = V.units.find(u => u.capS);
  for (const u of V.units) if (u !== cap) u.gone = true; V.res.length = 0; if (!V.tw) { V.tw = K.towers.map(() => ({ down: 1 })); V.gw = K.gate.bows.map(() => ({ down: 1 })); } for (const T of V.tw.concat(V.gw)) T.down = 1; L.bf = 1; L.bd = 255; L.g = 0; if (K.inner) L.gi = 0;
  for (const u of HU.list) if (u.team !== 0 && u !== cap && u !== c) u.gone = true;
  cap.fast = 0; cap.hp = cap.maxhp; cap.st = 'idle'; cap.setp = 0; cap.calm = 0; cap.mor = 100;
  HS.weary = 0; HS.gear.w = w; HS.gear.e = 1; HS.gear.a = a; HS.gear.sh = sh; HS.fire = fire; HWD.gkey = ''; hCmdGear(); c.x = c.px = cap.x; c.y = c.py = cap.y + 60; c.hp = c.maxhp; c.stam = 100; c.st = 'idle'; c.inv = 0; HWD.fall = 0; TOWN.snap = 1; window.__cap = cap;
  for (let i = 0; i < 5; i++) tick(); return [c.maxhp, cap.maxhp, +cap.dm.toFixed(3)]; })"""
DAY5 = [1, 1, 1, 3]   # a copper sword, leather, a shield, the fire at three
# (each fight's dice are set from its number, the same for every difficulty: fight i on HARD starts as fight i on NORMAL
# did, so what differs between them is the difficulty and what it leads to, not the luck of the draw)
SEED = "(s => { let a = s >>> 0; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let q = a; q = Math.imul(q ^ (q >>> 15), q | 1); q ^= q + Math.imul(q ^ (q >>> 7), q | 61); return ((q ^ (q >>> 14)) >>> 0) / 4294967296; }; return 1; })"
def fights(diff, careless, n, first=0):
    t.js("HS.diff = %s" % json.dumps(diff))
    out = []
    for i in range(first, first + n):
        t.js("(%s)(%d)" % (SEED, 7001 + 97 * i))
        t.js("FB.react = 15; FB.rash = 0; FB.meet = 0; FB.read = .7; FB.careless = %d" % careless)
        s0 = t.js("(%s)(%s)" % (SETUP, json.dumps([fid] + DAY5)))
        r = t.js("FB.run('fight', 5400, null, () => !hAlive(__cap))")
        out.append({'won': not r['down'] and t.js("!hAlive(__cap)"), 'left': r['left'], 't': r['t'], 'cap': s0[1:], 'capLeft': t.js("Math.max(0, __cap.hp | 0)")})
    print('  %s%s: %s' % (diff, ' (careless)' if careless else '', [(1 if f['won'] else 0, f['left'], f['t'], f['capLeft']) for f in out]), flush=True)
    return out
# (the dice fall differently each time, for the land about the fort does as well. Where the first round is too close to
# call, a second is fought, and both are judged together)
N = fights('normal', 0, 10)
won = sum(1 for f in N if f['won'])
t.check('NORMAL: a careful warden with day-5 gear beats the fort captain, most times (at least half of 10 fights)', won >= 5, [won, [(f['won'], f['left']) for f in N]])
B = fights('normal', 1, 6)
mean = lambda L: sum(f['left'] for f in L) / len(L)
rate = lambda L: sum(1 for f in L if f['won']) / len(L)
worse = lambda: rate(B) <= rate(N) and mean(B) < mean(N) - .15
if not worse():
    N += fights('normal', 0, 10, 10)
    B += fights('normal', 1, 10, 6)
t.check('NORMAL: one who stands and trades blows, guarding the great ones, does worse: fewer won and less health left', worse(), [round(mean(B), 2), round(mean(N), 2), [f['won'] for f in B]])
E = fights('easy', 0, 5)
H = fights('hard', 0, 10)
if not (mean(H) < mean(N) and rate(H) <= rate(N)):
    H += fights('hard', 0, 10, 10)
    N += fights('normal', 0, 10, 10) if len(N) == 10 else []
cap0, capE, capH = N[0]['cap'], E[0]['cap'], H[0]['cap']
t.check("DIFFICULTY changes the captain: EASY less health and harm, HARD more, by the config's numbers",
        abs(capE[0] / cap0[0] - DF['easy']['foeHp'] * DF['easy']['capHp']) < .01 and abs(capH[0] / cap0[0] - DF['hard']['foeHp'] * DF['hard']['capHp']) < .01 and abs(capE[1] / cap0[1] - DF['easy']['foeDm']) < .01 and abs(capH[1] / cap0[1] - DF['hard']['foeDm']) < .01, [cap0, capE, capH])
t.check('and it changes the fight: on EASY the careful warden wins at least as often as on NORMAL (4 of 5 at least), with more health left',
        sum(1 for f in E if f['won']) >= 4 and rate(E) >= rate(N) - .1 and mean(E) > mean(N), [round(mean(E), 2), round(mean(N), 2), [f['won'] for f in E]])
t.check('on HARD it is worse than on NORMAL: less health left, or the fight lost', mean(H) < mean(N) and rate(H) <= rate(N), [round(mean(H), 2), round(mean(N), 2), [f['won'] for f in H]])
t.js("HS.diff = 'normal'")

# ---------------- what the approach line says of the captain ----------------
ODDS = """(([id, w, a, sh, fire]) => { (%s)([id, w, a, sh, fire]); const s = HC.sites[id]; return [hOddsTag(hCapOdds(s)), hCapWord(s)]; })""" % SETUP
r1 = t.js("(%s)(%s)" % (ODDS, json.dumps([fid, 0, 0, 0, 1])))
r2 = t.js("(%s)(%s)" % (ODDS, json.dumps([fid] + DAY5)))
t.js("HS.diff = 'hard'"); r3 = t.js("(%s)(%s)" % (ODDS, json.dumps([fid] + DAY5))); t.js("HS.diff = 'normal'")
t.check("with a club and no armour, the approach line says the captain alone is too much: 'come back with iron'", r1[0] == 'HOPELESS' and 'come back with iron' in r1[1], r1)
t.check('with day-5 gear on NORMAL, where the careful warden wins, it does not say so (a HARD fight, not a hopeless one)', r2[0] == 'HARD' and r2[1] == '', r2)
t.check('on HARD, where the careful warden with day-5 gear loses, it says to come back with iron', r3[0] == 'HOPELESS' and 'come back with iron' in r3[1], r3)

# ---------------- its great blows are drawn over the bodies in their way ----------------
r = t.js("""(() => { (%s)(%s); const cap = __cap, c = HU.cmd; c.x = c.px = cap.x; c.y = c.py = cap.y + 30; TOWN.camX = cap.x; TOWN.camY = cap.y; TOWN.snap = 1; render(1);
  const m = hMark({ k: 'cone', x: cap.x, y: cap.y, a: Math.PI / 2, r: 60, arc: 1.2, t: 40, by: cap, col: '#ff6b3a' }), seq = []; const _s = hTeleShape, _u = hUnitDraw;
  window.hTeleShape = function (c, k, x, y) { if (x === m.x && y === m.y) seq.push('mark'); return _s.apply(this, arguments); }; window.hUnitDraw = function (c, q) { if (q === HU.cmd) seq.push('body'); return _u.apply(this, arguments); };
  render(1); window.hTeleShape = _s; window.hUnitDraw = _u; HCOMBO.marks.splice(HCOMBO.marks.indexOf(m), 1); return seq; })()""" % (SETUP, json.dumps([fid] + DAY5)))
t.check("a captain's great blow is marked on the ground, and drawn again after the bodies standing in it", r.count('mark') >= 2 and 'body' in r and len(r) - 1 - r[::-1].index('mark') > len(r) - 1 - r[::-1].index('body'), r)

# ---------------- hurt and left, he keeps it while the gate is down ----------------
r = t.js("""(([id]) => { const s = HC.sites[id], L = hLandOf(s); let V = HSITE.live[id], cap = V.units.find(u => u.capS && hAlive(u)); cap.hp = Math.round(cap.maxhp * .4); L.g = 0; hSiteDespawn(s); const kept = L.ch;
  const was = HS.land, sv = JSON.parse(JSON.stringify(hLandSave())); hLandLoad(HS, sv); const loaded = HS.land[id] && HS.land[id].ch; HS.land = was;
  hSiteSpawn(s); for (let i = 0; i < 3; i++) tick(); V = HSITE.live[id]; cap = V.units.find(u => u.capS && hAlive(u)); const back = cap ? +(cap.hp / cap.maxhp).toFixed(2) : null;
  hSiteDespawn(s); L.g = 0; hCastleMend(); const downGate = L.ch; L.g = 1; hCastleMend(); const whole = L.ch; for (let i = 0; i < 4; i++) hCastleMend(); return [kept, loaded, back, downGate, whole, L.ch === undefined]; })([%d])""" % fid)
t.check('a captain hurt and left keeps the hurt, through a save, and stands up with it', r[0] == .4 and r[1] == .4 and r[2] is not None and abs(r[2] - .4) < .02, r)
t.check('while the gate is down he does not mend; once it is whole he mends a share each morning, to full', r[3] == .4 and abs(r[4] - (.4 + C['mend'])) < .01 and r[5], r)

# ---------------- down, alone (with QUEST POPUPS on, so that there is a banner to wait) ----------------
t.js("SETTINGS.hQuest = true")
t.js("(() => { const c = HU.cmd; c.x = c.px = hMid() + 120; c.y = c.py = HPLAN.fire + 60; HWD.reg = hRegAt(c.x, c.y).id; TOWN.camX = c.x; TOWN.camY = c.y; TOWN.snap = 1; c.hp = c.maxhp; c.st = 'idle'; return 1; })()"); t.step(5)
r = t.js("""(() => { G.banner = { text: 'A TEST BANNER', sub: 'nothing', t: 40 }; const c = HU.cmd; c.inv = 0; c.safeT = 0; hCmdFall(c, null); for (let i = 0; i < 4; i++) tick();
  hPopAt(c.x, c.y - 20, 'A TEST POP', '#fff'); const said = []; const _o = textO, _c = textC; window.textO = function (cx, s) { said.push(String(s)); return _o.apply(this, arguments); }; window.textC = function (cx, s) { said.push(String(s)); return _c.apply(this, arguments); };
  render(1); window.textO = _o; window.textC = _c; return [HWD.fall > 0 || c.st === 'down', G.banner ? G.banner.t : null, said.includes('YOU ARE DOWN'), said.includes('A TEST BANNER'), said.includes('A TEST POP'), hMsgRoomFor('say')]; })()""")
t.check('down: nothing is said over the world, a banner already up is taken down to wait, the pops wait, and nothing new is let in', r[0] and r[1] is not None and r[1] < 0 and not r[2] and not r[3] and not r[4] and r[5] is False, r)
t.until("UI.open === 'hdead'", 2000, 10)
woke = t.wake()   # (the fall ends on its own screen, 63-calm.js: WAKE UP, as a player presses it)
up = woke and t.until("!(HWD.fall > 0) && HU.cmd.st !== 'down' && !UI.open", 2000, 10)
t.until("G.banner && G.banner.text === 'A TEST BANNER' && G.banner.t > 0", 600, 5)
r = t.js("[G.banner ? G.banner.text : null, G.banner ? G.banner.t : null]")
t.check('the fall ends on its own screen; WAKE UP, and the banner comes back from its start', up and r[0] == 'A TEST BANNER' and 0 < r[1] < 120, [woke, up, r])
t.js("SETTINGS.hQuest = false; G.banner = null; G.bannerQ.length = 0; TOWN.pops.length = 0; HS.weary = 0; HU.cmd.hp = HU.cmd.maxhp")

# ---------------- a rival's captain ----------------
RAID = """((k, ri) => { const S = HS; S.raid = null; for (const r of S.rivals) { r.cd = 0; r.truce = 0; r.out = 0; r.cowed = 0; } for (let i = 3; i < 9; i++) delete HU.truce[i]; const R = hRaidStart(k, ri || 0); if (!R) return null;
  for (const g of R.groups) { g.wait = 0; g.x = hGateX(g.side) + g.side * 300; g.y = 184; g.pi = g.pts.length; } for (let i = 0; i < 40 && R.st !== 'on'; i++) tick(); return R; })"""
END = "(() => { const R = HS.raid; if (R) for (const u of R.units) if (hAlive(u)) { if (u.cap) { u.gone = true; continue; } u.hp = 0; hFell(u, null); } let n = 0; while (n < 3000 && HS.raid && HS.raid.st !== 'end') { tick(); n++; } HS.raid = null; TOWN.report = null; TOWN.repq = []; TOWN.ask = null; G.banner = null; G.bannerQ.length = 0; for (const r of HS.rivals) { r.cowed = 0; r.owe = null; } return n; })()"
PLAN = "((day, wall) => { HS.day = day; HS.gate.w.lv = wall; HS.gate.e.lv = 0; const rv = HS.rivals[0]; rv.str = Math.max(rv.str, 5); rv.down = 0; rv.capDown = 0; const P = hRaidPlan('assault', 0); return P ? [P.groups[0].comp.includes('captain'), P.n0] : null; })"
t.js("window.gateWas = [HS.gate.w.lv, HS.gate.e.lv, HS.day]")
r = [t.js(PLAN + "(%d, 0)" % (C['raid']['day'] - 2)), t.js(PLAN + "(%d, 0)" % C['raid']['day']), t.js(PLAN + "(%d, 1)" % (C['raid']['day'] - 2))]
t.check('no captain rides before the town has a wall or day %d; from that day, or once there is a wall, one does' % C['raid']['day'], r[0] and not r[0][0] and r[0][1] >= 5 and r[1] and r[1][0] and r[2] and r[2][0], r)
t.check("the rival's muster says a captain only once one would ride", t.js("(() => { HS.day = 2; HS.gate.w.lv = 0; const a = hRivalSize(HS.rivals[0])[2]; HS.day = %d; const b = hRivalSize(HS.rivals[0])[2]; return [a, b]; })()" % C['raid']['day']) == [False, True])
t.js("HS.day = %d; HS.gate.w.lv = 0" % C['raid']['day'])
r = t.js("(() => { const rv = HS.rivals[0]; rv.str = Math.max(rv.str, 5); rv.down = 0; rv.capDown = 0; return [5, 6].map(n => hRaidPlan('assault', 0, n).groups[0].comp.includes('captain')); })()")
t.check('five come with nobody at their head; six bring a captain', r == [False, True], r)
# what is said of a rival's strength is what comes: over armies and strengths, the fewest that are named are what sets out with no
# grudge, and the most what sets out with one
r = t.js("""(() => { const S = HS, rv = S.rivals[0], was = [S.army, rv.str, rv.grudge], bad = []; let n = 0; for (const str of [1, 4, 8, 13]) for (const k of [0, 2, 4, 7, 11]) { rv.str = str; S.army = Array.from({ length: k }, (_, i) => ({ id: 9000 + i, n: 'T' + i, sk: 1, c: 'blade', xp: 0, hp: 1, sq: 0, tr: 0, k: 0, w: 0, u: null, aw: 0, day: 1, raids: 0 }));
  rv.grudge = 2; const [lo, hi, cap] = hRivalSize(rv), H = hRaidPlan('assault', 0); rv.grudge = 0; const P = hRaidPlan('assault', 0); n++; if (P.n0 !== lo || H.n0 !== hi || H.groups[0].comp.includes('captain') !== cap) bad.push([str, k, lo, hi, cap, P.n0, H.n0]); } [S.army, rv.str, rv.grudge] = was; return [n, bad]; })()""")
t.check('what the war table says a rival comes with is what comes, and with a captain when it says so', r[0] == 20 and r[1] == [], r)
# the rival in person: a boss, with a bar of their own
r = t.js("""(() => { const R = (%s)('assault', 0); if (!R) return null; const rv = HS.rivals[0], cap = R.units.find(u => u.cap), c = HU.cmd; if (!cap) return 'no captain';
  c.x = c.px = cap.x + 60; c.y = c.py = cap.y; c.inv = 1e9; hBossLook(); const drawn = []; const _s = textS; window.textS = function (cx, s) { drawn.push(String(s)); return _s.apply(this, arguments); }; TOWN.snap = 1; render(1); window.textS = _s;
  return [cap.name, rv.n, !!cap.boss, HWITCH.boss === cap, drawn.find(s => s.indexOf(rv.n.toUpperCase()) === 0) || null]; })()""" % RAID)
t.check('a rival who leads their raid in person is a boss: a bar of their own when near (the raid bar writes nothing of it)', r and r[0] == r[1] and r[2] and r[3] and not (r[4] and 'IN PERSON' in r[4]), r)
# beaten: carried off; the captain rides in their place, by name
r = t.js("""(() => { const rv = HS.rivals[0], R = HS.raid, cap = R.units.find(u => u.cap); cap.hp = 0; hFell(cap, HU.cmd); return [rv.down, rv.scar, rv.lordBack]; })()""")
t.js(END)
t.check('the rival beaten is carried off for days, and remembers it', r[0] >= C['raid']['day'] + 1 and r[1] == 1 and r[2] == 1, r)
r = t.js("""(() => { const R = (%s)('assault', 0); if (!R) return null; const rv = HS.rivals[0], cap = R.units.find(u => u.cap), c = HU.cmd; if (!cap) return 'no captain'; c.x = c.px = cap.x + 60; c.y = c.py = cap.y; hBossLook(); const drawn = []; const _s = textS; window.textS = function (cx, s) { drawn.push(String(s)); return _s.apply(this, arguments); }; TOWN.snap = 1; render(1); window.textS = _s;
  return [cap.name, rv.n, hCapName(rv), !!cap.boss, HWITCH.boss === cap, drawn.find(s => s.indexOf('LED BY') >= 0) || null, cap.maxhp]; })()""" % RAID)
t.check("meanwhile their captain rides, by name ('Asger, Ketil's captain'), a boss with a bar (no words on the raid bar)", r and r[0] == r[2] + ', ' + r[1] + "'s captain" and r[3] and r[4] and not r[5], r)
cap1hp = r[6] if r else 0
r = t.js("""(() => { const rv = HS.rivals[0], cap = HS.raid.units.find(u => u.cap); cap.hp = 0; hFell(cap, HU.cmd); return [rv.capDown, rv.capScar, rv.capBack, TOWN.log.some(l => l.text.indexOf(hCapName(rv) + ' is dragged off the field alive') === 0)]; })()""")
t.js(END)
t.check('the captain beaten is dragged off alive, and the town is told the men will come alone a while', r[0] == C['raid']['day'] + C['raid']['down'] and r[1] == 1 and r[2] == 1 and r[3], r)
r = t.js("(() => { const R = (%s)('assault', 0); return R ? [R.units.some(u => u.cap), R.n0, hRivalRest(HS.rivals[0])[0]] : null; })()" % RAID)
t.js(END)
t.check('while both are laid up the men come alone, and the war table says so', r and not r[0] and r[1] >= 5 and "men, with no captain" in r[2], r)
r = t.js("""(() => { const rv = HS.rivals[0]; HS.day = rv.capDown; rv.down = HS.day + 3; const R = (%s)('assault', 0); if (!R) return null; const cap = R.units.find(u => u.cap), said = TOWN.log.filter(l => l.text.indexOf(hCapName(rv) + ', whom you left for dead, comes again') === 0).length;
  if (!cap) return 'no captain'; const ref = hRaider('captain', cap.x + 500, cap.y, cap.team, rv.col, rv.str, R.tier, {}); ref.gone = true; return [cap.name, +(cap.maxhp / ref.maxhp).toFixed(3), cap.scar, said, rv.capBack, hCapName(rv)]; })()""" % RAID)
t.js(END)
t.check("then the captain comes again, scarred and the tougher for it, and it is said once ('..., whom you left for dead, comes again')", r and isinstance(r, list) and r[0].startswith(r[5] + ',') and r[2] == 1 and abs(r[1] - (1 + C['raid']['scar'])) < .01 and r[3] == 1 and r[4] == 0, r)
r = t.js("""(() => { const rv = HS.rivals[0]; HS.day = rv.down; rv.capDown = 0; const R = (%s)('assault', 0); if (!R) return null; const cap = R.units.find(u => u.cap); return [cap ? cap.name : null, rv.n, TOWN.log.filter(l => l.text.indexOf(rv.n + ', whom you left for dead, comes again') === 0).length, cap ? cap.scar : 0]; })()""" % RAID)
t.js(END)
t.check('and the rival, once up, comes again in person, scarred, and that is said too', r and r[0] == r[1] and r[2] == 1 and r[3] == 1, r)
r = t.js("(() => { const S = hRaidSave(), rv = S.rivals[0]; return [rv.capN, rv.capScar, rv.scar, 'capDown' in rv, 'lordBack' in rv]; })()")
t.check("a rival's captain, scars and all, is kept with the town", r[0] and r[1] == 1 and r[2] == 1 and r[3] and r[4], r)
t.js("(() => { const [w, e, d] = window.gateWas; HS.gate.w.lv = w; HS.gate.e.lv = e; HS.day = d; for (const rv of HS.rivals) { rv.down = 0; rv.capDown = 0; } return 1; })()")
t.done()
