# Together, the town after dark and the bell (16-hearth/44-windows.js, 44-tools.js, 43-defence.js): a friend's page counts
# the same people under each roof as the host's does, from where they stand, and lights the same homes; a friend can
# pull the bell's rope, and it is the town's bell that rings: everyone takes cover on both pages, and a second pull is the
# all clear; and someone at the hoe on the host's page is at the hoe, with a hoe, on the friend's.
# Two pages joined by a wire worked by hand (helpers/wire.py).
#
# In parts, all of them by default: python3 tests/hearth/together8.py night bell tools
import sys, json
import os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from wire import Wire

ALL = ['night', 'bell', 'tools']
PARTS = [a for a in sys.argv[1:] if a in ALL] or ALL
bad = errs = 0


def over(w):
    global bad, errs
    for e in w.errs[:12]:
        print('   ' + e[:600])
    bad += w.bad
    errs += len(w.errs)
    w.close()


# nothing hostile about, nobody new on the road, no tree down of itself
CALM = "for (const u of HU.list) if (u.team !== 0) u.gone = true; HSITE.ambT = HU.t + 1e6; HBESTS.t = HU.t + 1e6; HWAY.beat = HU.t; HBOLE.airT = HBOLE.wildT = 1e15; if (HS) { HS.nextRaid = 1e12; HS.come = 1e12; } 0"
# the host's town before anyone comes in: two more homes and a field, a dozen of the town, six living at each of the new
# homes (the two cottages are nobody's), and no festival
SETUP = """(() => { const L = (k, kind, lv) => { HS.lots[k] = { k: kind, lv, up: 0, b: 0, seed: 5, acc: 0 }; delete HS.ruins[k]; };
  HS.fire = 5; L('-4n', 'house', 3); L('4n', 'house', 4); L('1s', 'farm', 2); Object.assign(HS.stock, { wood: 400, stone: 400, food: 600 });
  while (HS.folk.length < 12) hFolkCome(); hAssign(); HVIL.fest = 0; for (const f of HS.folk) if (f.st === 'come') { f.x = f.px = f.tx; f.y = f.py = f.ty; }
  HS.folk.forEach((f, i) => { f.home = i % 2 ? '-4n' : '4n'; }); HS.come = 1e12; hDirty(); return HS.folk.length; })()"""
GOING = "HS.folk.some(f => !f.in && !f.out && (f.st === 'back' || f.st === 'haul' || f.st === 'home' && f.hk && !f.late && !f.pub))"
HOUSES = ['-1n', '-2n', '-4n', '4n']


def put(page, x, y):
    page.evaluate("([x, y]) => { UI.open = null; const u = HU.cmd; u.x = u.px = x; u.y = u.py = y; u.mx = null; u.path = null; TOWN.snap = 1; hNearScan(); }", [x, y])


# E held down for so many ticks, on that page, while the world goes on for everyone; then let go
def hold(w, page, n, after=30):
    page.evaluate("() => { keys[HKEY.use] = true; pressed[HKEY.use] = true; }")
    w.run(n)
    page.evaluate("() => { keys[HKEY.use] = false; pressed[HKEY.use] = false; }")
    w.run(after)


# the hour held at c on both pages while n ticks go by
def hour(w, c, n):
    for _ in range(max(1, n // 10)):
        for p in (w.host, w.guest):
            p.evaluate("c => { G.clock = c; updateSun(); HVIL.fest = 0; }", c)
        w.run(10)


# night, and everyone who goes home is there
def abed(w, c=.66):
    hour(w, c, 200)
    for _ in range(40):
        if not w.host.evaluate("() => " + GOING): break
        hour(w, c, 50)
    hour(w, c, 150)


SEEN = "(keys => { const K = {}; for (const k of keys) K[k] = Math.round(hWinK(k) * 100) / 100; HWIN.t = -1e9; return { n: Object.assign({}, hIndoors()), K, on: HDEF.on, folk: HS.folk.length, inn: HS.folk.filter(f => f.in).length }; })"

if 'night' in PARTS:
    w = Wire(setup=SETUP); h, g = w.host, w.guest
    h.evaluate(CALM); g.evaluate(CALM); w.town()
    abed(w)
    a, b = h.evaluate(SEEN, HOUSES), g.evaluate(SEEN, HOUSES)
    print('    the host:', json.dumps(a), '\n    a friend:', json.dumps(b), flush=True)
    w.check('after dark most of the town is under a roof, in the host\'s game', sum(a['n'].values()) >= 5 and set(a['n'].keys()) <= {'-4n', '4n'}, a)
    w.check('a friend counts the same people under the same roofs, from where they stand', b['n'] == a['n'] and b['folk'] == a['folk'] and b['inn'] == a['inn'], [a['n'], b['n']])
    w.check('and the same homes are lit for both: those with someone in them, and not the empty cottages', b['K'] == a['K'] and all(a['K'][k] == (1 if a['n'].get(k) else 0) for k in HOUSES), [a['K'], b['K']])
    # (the figures on what is chosen are this count on either page: the mark asks hInsideN)
    r = [p.evaluate("k => hInsideN(k)", '-4n') for p in (h, g)]
    w.check('what a chosen home says of who is inside is the same number on both', r[0] == r[1] == a['n'].get('-4n', 0), r)
    w.shot(g, 'together8_night_friend.png')
    # (morning: out of doors again, on both)
    hour(w, .3, 300)
    a, b = h.evaluate(SEEN, HOUSES), g.evaluate(SEEN, HOUSES)
    w.check('by day nobody is counted indoors, on either page', a['n'] == {} and b['n'] == {}, [a['n'], b['n']])
    over(w)

if 'bell' in PARTS:
    w = Wire(setup=SETUP); h, g = w.host, w.guest
    h.evaluate(CALM); g.evaluate(CALM); w.town()
    hour(w, .3, 100)
    bx, by = h.evaluate("hBellAt()")
    put(g, bx - 4, by + 3); w.run(20)
    lab = g.evaluate("(() => { hNearScan(); return [HWD.near && String(HWD.near.label), HDEF.on, !!hBelfry()]; })()")
    w.check("at the belfry a friend is offered the rope as anyone is: 'ring the bell'", lab[0] == 'ring the bell' and lab[1] == 0 and lab[2], lab)
    hold(w, g, 70)
    ok = w.until(h, "HDEF.on === 1", 200) and w.until(g, "HDEF.on === 1", 200)
    r = [h.evaluate("[HDEF.on, HDEF.raid, HDEF.hand > TOWN.t, HDEF.ringer === null]"), g.evaluate("[HDEF.on, HDEF.raid]")]
    w.check("held by a friend, it is the town's bell that rings: the alarm in the host's game, and the friend's is told", ok and r[0] == [1, 0, True, True] and r[1][0] == 1, r)
    w.until(h, "HS.folk.every(f => f.st === 'come' || f.shel && (f.in || f.act === 'cower'))", 1500); w.run(60)
    a, b = h.evaluate(SEEN, HOUSES), g.evaluate(SEEN, HOUSES)
    hs = h.evaluate("[HS.folk.filter(f => f.shel).length, HS.folk.length]")
    print('    the host:', json.dumps(a), '\n    a friend:', json.dumps(b), flush=True)
    w.check('everyone in the town takes cover', hs[0] == hs[1] and sum(a['n'].values()) >= hs[1] - 1, [hs, a['n']])
    w.check('and a friend sees the same people under the same roofs', b['n'] == a['n'] and sum(b['n'].values()) >= 6, [a['n'], b['n']])
    put(g, bx - 4, by + 3); w.run(10)
    lab = g.evaluate("(() => { hNearScan(); return HWD.near && String(HWD.near.label); })()")
    hold(w, g, 70)
    ok = w.until(h, "HDEF.on === 0", 200) and w.until(g, "HDEF.on === 0", 200)
    w.until(h, "!HS.folk.some(f => f.shel)", 300); w.run(40)
    r = [h.evaluate("[HDEF.on, HS.folk.filter(f => f.shel).length]"), g.evaluate("[HDEF.on, HS.folk.filter(f => f.in).length]")]
    w.check("pulled again by the friend ('ring the all clear'): the all clear for everyone, and the town comes out", lab == 'ring the all clear' and ok and r[0] == [0, 0] and r[1] == [0, 0], [lab, r])
    over(w)

if 'tools' in PARTS:
    w = Wire(setup=SETUP); h, g = w.host, w.guest
    h.evaluate(CALM); g.evaluate(CALM); w.town()
    hour(w, .3, 60)
    # (what is in the hand of everyone drawn on the friend's page, by what they are at)
    g.evaluate("""() => { window.__held = {}; window.__who = null; const nm = w => !w ? '' : Object.keys(HHELD).find(k => HHELD[k] === w) || Object.keys(IT).find(k => IT[k] === w) || '?';
      const d0 = drawRig; drawRig = function (c, P, S, wp) { const f = window.__who; if (f && f.act && !f.carry) { const m = window.__held[f.act] = window.__held[f.act] || {}; m[nm(wp)] = 1; } return d0.apply(this, arguments); };
      const f0 = hFolkDraw; hFolkDraw = function (f) { window.__who = f; try { return f0.apply(this, arguments); } finally { window.__who = null; } }; }""")
    fx, fy = h.evaluate("hLotAt('1s')")
    put(g, fx, fy + 40); put(h, fx + 60, fy + 40)
    same = seen = 0
    for _ in range(60):
        hour(w, .3, 20)
        a = h.evaluate("HS.folk.map(f => f.job === '1s' && f.st === 'field' && !f.carry ? f.act : '')")
        b = g.evaluate("(() => { render(1); return HS.folk.map(f => f.act || ''); })()")
        hoe = [i for i, x in enumerate(a) if x == 'hoe']
        if hoe:
            seen += 1
            same += 1 if all(b[i] == 'hoe' for i in hoe) else 0
        if seen >= 6: break
    held = g.evaluate("(() => { const o = {}; for (const a in __held) o[a] = Object.keys(__held[a]).sort(); return o; })()")
    print('    in the hands on a friend\'s page:', json.dumps(held), flush=True)
    w.check('farmers at the hoe in the host\'s game are at the hoe in the friend\'s', seen >= 3 and same >= seen - 1, [seen, same])
    w.check('and what the friend sees in their hands is a hoe', held.get('hoe') == ['hoe'], held)
    w.shot(g, 'together8_hoe_friend.png')
    over(w)

print('errors on the page: %d   checks that failed: %d' % (errs, bad))
sys.exit(1 if errs or bad else 0)
