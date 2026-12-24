"""Nothing lies on anything else: every screen of a town far along, at the sizes people hold. No line of words across another,
none past the edge of its plate or off the screen, no button on another or under a thumb's button; and on foot the plates of
the top middle (a raid's count, a boss, a siege, a rift, the work on order) beside your wounds, the map and the dock, never on
them. (A town far along has the most to say, so it is the one that is looked at, at every size.) No line stands over the foot
of its page, no word is broken in the middle or too small to read, and no page says half a sentence or stops in the middle
of one: a line the plain style leaves unsaid is left out whole. Then three towns still
young (a cold hearth, a spark, a hamlet), as a player gets them, on a phone held upright and on a desk; and one half way,
its squads part drilled, one at its drill and somebody idle to train (so its army's page has the most on it), in the low
windows, where there is the least room for it.

    python3 tests/hearth/tidy.py [390x844] [667x375] ... [young] [midway]   (some of the sizes, or the young towns, or the one half way; with none named, all of it)"""
import sys, os, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'helpers'))
from hearth import Town, GROWN
H = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'helpers')
LATE = open(os.path.join(H, 'latetown.js')).read().strip().rstrip(';'); TIDY = open(os.path.join(H, 'tidy.js')).read()
# every screen there is: on foot, each page of the book, the realm, the war table, the map, the road, a card of each kind of
# building, the orders. (all: every kind's card; else the two that have the most on them.) A page is listed only where the
# game can open it: the realm once it is known, the road once it has somewhere to go, the orders once there is a squad
SCREENS = """all => { const L = ['foot']; for (const T of hLedTabs()) { if (T.secs) { for (const s of T.secs) if (!s[3] || s[3]()) L.push('book|' + T.id + '|' + s[0]); } else L.push('book|' + T.id); }
  if (hRealmOn()) for (let i = 0; i < HR_TABS.length; i++) L.push('realm|' + i); L.push('table', 'table|hold', 'table|camp', 'table|den', 'map'); if (HS.fire > 0 && HC.way && hTravelDests({ k: 'home', x: hMid() + 16, y: HPLAN.fire + 30 }).length) L.push('travel'); const seen = {}; for (const k of ['0p', 'gw', ...Object.keys(HS.lots)]) { const q = HS.lots[k] ? HS.lots[k].k : k; if (!seen[q] && (all || q === 'market' || q === 'barracks' || q === '0p')) { seen[q] = 1; L.push('card|' + k); } } if (HARMY.q.some(q => q.n)) L.push('orders'); return L; }"""
GO = """s => { const P = s.split('|'), o = P[0]; if (UI.open) closeUI(); TOWN.sel = null; HARMY.wheel = null; TPICK.list = null; TOWN.ask = null; mouse.x = mouse.y = mouse.ux = mouse.uy = -99;
  if (o === 'book') { hLedger(P[1], P[2]); if (UI.open !== 'town') hLedger(P[1], P[2]); } else if (o === 'realm') { UI.open = 'realm'; HRUI.tab = +P[1]; } else if (o === 'table') { UI.open = 'wartable'; HWT.tab = 'table'; const s = P[1] ? HC.sites.find(q => q.kind === P[1] && hSiteHeld(q).length && !(HS.land[q.id] || {}).own) || HC.sites.find(q => q.kind === P[1]) : null; if (s) HS.seen[s.reg] = 1; HWT.sel = s ? { site: s.id, reg: s.reg } : null; HWT.sq = s ? 1 : 0; HWT.k = ''; } else if (o === 'travel') hTravelOpen({ k: 'home', x: hMid() + 16, y: HPLAN.fire + 30 }); else if (o === 'map') { HWT.tab = 'table'; hMapToggle(); } else if (o === 'card') TOWN.sel = P[1]; else if (o === 'orders') hWheelOpen(1);
  syncMobileControls(); render(1); render(1); syncMobileControls(); return HS.lots[P[1]] ? HS.lots[P[1]].k : ''; }"""
# is the screen asked for the one that is up, once it has been looked at? (A page that cannot be opened here, or that shuts
# itself for want of something, leaves the town on foot: the look was then at the town on foot, and nothing said so)
UP = """s => { const P = s.split('|'), o = P[0]; return o === 'foot' ? !UI.open && !TOWN.sel : o === 'book' ? UI.open === 'town' && HLED.tab === hLedTab(P[1]).id && (!P[2] || HLED.sec[HLED.tab] === P[2])
  : o === 'realm' ? UI.open === 'realm' && HRUI.tab === +P[1] : o === 'table' ? UI.open === 'wartable' && HWT.tab === 'table' : o === 'map' ? UI.open === 'wartable' && HWT.tab === 'map'
  : o === 'travel' ? UI.open === 'travel' : o === 'card' ? TOWN.sel === P[1] && !UI.open : o === 'orders' ? !!HARMY.wheel : false; }"""


def up(t, s):
    return [] if t.pg.evaluate(UP, s) else [[s, 'the screen asked for is not the one that is up']]


SIZES = [((390, 844), True, True), ((844, 390), True, False), ((667, 375), True, False), ((320, 568), True, False), ((1280, 720), False, True), ((1120, 630), False, False)]
want = [a for a in sys.argv[1:] if 'x' in a or a in ('young', 'midway')]
bad, errs = 0, []

# what may stand along the top of the screen on foot, one after another and together. (nothing here but the words of it: a raid
# on its road, a boss near, a rift woken, three things on order at the forge)
PLATES = {
    'nothing': "0",
    'three things on order at the forge': "(() => { const L = hArmsList().map(q => q.n).sort((a, b) => b.length - a.length); for (const n of L.slice(0, 3)) hOrderGive({ k: 'gear', ref: n, n, secs: 400 }); return hOrders().length; })()",
    'a raid on its road, and the bar of a boss': "(() => { HS.jobs = []; hRaidStart(); if (HS.raid) HS.raid.seen = 1; HWITCH.boss = { name: 'the matriarch of the long wood', hp: 60, maxhp: 100, id: 5 }; return !!HS.raid; })()",
    'raiders in the town with a hold at the fire': "(() => { HWITCH.boss = null; if (HS.raid) { HS.raid.st = 'on'; HS.raid.hold = BALANCE_CONFIG.raid.sack.hold * .6; } return !!HS.raid; })()",
    'a rift between two waves': "(() => { HS.raid = null; HS.endg.rift = { st: 'on', held: 2, wave: 2, mut: [], depth: 3, reg: 0, x: HU.cmd.x + 4000, y: HU.cmd.y }; HEND.wave = []; HEND.pause = 600; return 1; })()",
}


def look(size, phone, full):
    global bad, errs
    P = '%dx%d: ' % size
    t = Town(size=size, phone=phone, plans=False, quests=False); t.bad += bad; t.errs[:0] = errs
    t.js(GROWN); t.wake(); t.js(LATE); t.js("HU.cmd.x = HU.cmd.px = hMid(); HU.cmd.y = HU.cmd.py = HPLAN.fire + 40; 0"); t.step(40); t.js(TIDY)
    t.js("HS.nextRaid = 1e12; HS.come = 1e12; 0")
    S = t.pg.evaluate(SCREENS, full); found = []
    for s in S:
        k = t.pg.evaluate(GO, s)
        for o in t.js("__tidy()") + [['half a sentence'] + q for q in t.js("__tidyBits()")] + [['a sentence cut off'] + q for q in t.js("__tidyCut()")]: found.append([s + (' ' + k if k else '')] + o)
        found += up(t, s)
    t.check(P + 'on %d screens of a town far along nothing lies on anything else' % len(S), len(S) > 25 and not found, [len(found)] + found[:6])
    t.pg.evaluate(GO, 'foot'); t.js("window.hearthStep0 = window.hearthStep; 0"); out = {}
    for name, js in PLATES.items():
        ok = t.js(js); t.look(); r = t.js("__tidyPlates()"); w = t.js("__tidy()")
        if r['out'] or w: out[name] = [r['out'][:3], w[:3]]
        if name.startswith('three'): t.shot('hearth_tidy_%dx%d.png' % size)
    t.check(P + 'on foot, whatever stands along the top (%s) keeps clear of your wounds, the map, the dock and the thumbs' % ', '.join(list(PLATES)[1:]), not out, out)
    t.js("HS.endg.rift = null; HEND.pause = 0; 0")
    bad, errs = t.bad, t.errs[:]; t.b.close(); t.pw.stop()


# three younger towns, each a step on: nothing lit yet; a spark; and a hamlet with a few houses, four folk and one under arms
YOUNG = {
    'a cold hearth': "0",
    'a spark': "HS.fire = 1; HS.fuel = 1; HS.stock.wood = 20; HS.stock.stone = 6; hDirty(); 0",
    'a hamlet': """(() => { HS.fire = 2; HS.fuel = 1; for (const k of ['house', 'store', 'farm', 'lumber', 'barracks', 'mason']) if (HCRAFT[k]) HS.craft.known[k] = 1; const L = (k, kind) => { HS.lots[k] = { k: kind, lv: 1, up: 0, b: 0, seed: 5, acc: 0 }; delete HS.ruins[k]; };
      L('-1n', 'house'); L('-2n', 'house'); L('1n', 'store'); L('2n', 'barracks'); L('3p', 'farm'); L('-3n', 'lumber'); Object.assign(HS.stock, { wood: 60, stone: 30, food: 40 }); for (let i = 0; i < 4; i++) hFolkCome(); hAssign(); hTrain('blade'); hDirty(); return 0; })()""",
}


def young(size, phone):
    global bad, errs
    for name, js in YOUNG.items():
        t = Town(size=size, phone=phone, plans=True, quests=False); t.bad += bad; t.errs[:0] = errs
        t.js(js); t.js("HBESTS.t = 1e12; HS.nextRaid = 1e12; HS.come = 1e12; HSITE.ambT = 1e15; 0"); t.step(80); t.js(TIDY); S = t.pg.evaluate(SCREENS, True); found = []
        for s in S:
            t.pg.evaluate(GO, s)
            for o in t.js("__tidy()") + [['half a sentence'] + q for q in t.js("__tidyBits()")] + [['a sentence cut off'] + q for q in t.js("__tidyCut()")]: found.append([s] + o)
            found += up(t, s)
        t.check('%dx%d: %s, its %d screens: nothing lies on anything else, and nothing is half said' % (size + (name, len(S))), len(S) >= 20 and not found, [len(found)] + found[:6])
        bad, errs = t.bad, t.errs[:]; t.b.close(); t.pw.stop()


# a town half way: the squads at three steps of their drill, the second at the next of it, one of the town idle
MIDWAY = """(() => { const S = HS; HBESTS.t = 1e12; S.nextRaid = 1e12; S.come = 1e12; HSITE.ambT = 1e15; while (S.folk.length < 9) { const n = S.folk.length; hFolkCome(); if (S.folk.length === n) break; }
  hAssign(); const f = S.folk[0]; f.job = ''; f.draft = 0; Object.assign(S.sq[0], { dl: 3 }); Object.assign(S.sq[1], { dl: 2, dt: 3, dp: .7 }); Object.assign(S.sq[2], { dl: 2 }); return [hTrainShut(), hTrainPick().from, S.army.length]; })()"""


def midway(size, phone):
    global bad, errs
    t = Town(size=size, phone=phone, plans=False, quests=False); t.bad += bad; t.errs[:0] = errs
    t.js(GROWN); t.wake(); t.step(30); m = t.js(MIDWAY); t.step(10); t.js(TIDY); S = t.pg.evaluate(SCREENS, True); found = []
    t.check('%dx%d: a town half way: a hand to train, three squads part drilled' % size, m[0] == '' and m[1] == '' and m[2] > 4, m)
    for r in ('plenty', 'short'):   # (with enough for the next drill, and without: what is short is said in red)
        t.js("for (const r in HS.stock) HS.stock[r] = %d; 0" % (300 if r == 'plenty' else 4))
        for s in S if r == 'plenty' else ['book|army|squads', 'book|army|soldiers']:
            t.pg.evaluate(GO, s)
            for o in t.js("__tidy()") + [['half a sentence'] + q for q in t.js("__tidyBits()")] + [['a sentence cut off'] + q for q in t.js("__tidyCut()")] + [['words behind a button'] + q for q in t.js("__tidyEdge()")]: found.append([r, s] + o)
            found += up(t, s)
    t.check('%dx%d: its %d screens: nothing lies on anything else, not by a hair, and nothing is half said' % (size + (len(S),)), len(S) > 25 and not found, [len(found)] + found[:6])
    bad, errs = t.bad, t.errs[:]; t.b.close(); t.pw.stop()


if __name__ == '__main__':   # (tests/hearth/narrowpages.py takes the screens, the way to each and the towns from here: nothing runs then)
    for size, phone, full in SIZES:
        if not want or '%dx%d' % size in want: look(size, phone, full)
    if not want or 'young' in want: young((390, 844), True); young((1280, 720), False)
    if not want or 'midway' in want: midway((1120, 630), False); midway((1366, 620), False); midway((667, 375), True)
    for e in errs[:10]: print(e[:400])
    print('errors on the page: %d   checks that failed: %d' % (len(errs), bad))
