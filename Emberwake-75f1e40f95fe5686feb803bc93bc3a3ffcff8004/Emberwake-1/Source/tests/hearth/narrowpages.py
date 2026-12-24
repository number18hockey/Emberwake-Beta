"""Nothing lies on anything else on any page, in a narrow window. tests/hearth/tidy.py walks every screen of a town far along
at the sizes people hold most (four phones, 1280x720, 1120x630), and tests/hearth/narrow.py looks at the screen on foot in a
desk window dragged thin or low. This is the rest: every screen (each page of the book, the realm, the war table, the map,
the road, a card of each kind of building, the orders) in those thin and low desk windows, and on the two phones tidy.py does
not hold. At a desk the page is half the window's size in the game's own pixels, so 640x900 is as narrow as the smallest
phone, and 800x600 is narrow and low at once, which no phone is.

On each screen: no line of words across another, none cut short with dots, none over the foot of its page or behind a
button (not by a hair), no button on another or under a thumb's button, and no page that says half a sentence or stops in
the middle of one. First a town far along, which has the most to say; then one half way (squads part drilled, a hand to
train, things still to learn), in the two narrowest windows; then three younger towns (a cold hearth, a spark, a hamlet
with nobody yet in its squads and no forge), which say other things: what is wanted first, and why a thing cannot be had.

    python3 tests/hearth/narrowpages.py [desks] [phones] [midway] [young] [640x900] ...   (the desk windows, the phones, the town half way, the younger towns, or some sizes; with none named, all of it)"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'helpers')); sys.path.insert(0, HERE)
from hearth import Town, GROWN
import tidy as T   # (its screens, the way to each, and its towns: nothing of it runs when it is taken in like this)

DESKS = [(640, 900), (728, 959), (800, 600), (900, 520), (1024, 560)]
PHONES = [(360, 640), (568, 320)]
MID = [(640, 900), (800, 600)]
want = [a for a in sys.argv[1:] if 'x' in a or a in ('desks', 'phones', 'midway', 'young')]
bad, errs = 0, []


def walk(t):
    """Every screen there is, opened one after another: what lies on what on each, and what is half said."""
    S = t.pg.evaluate(T.SCREENS, True); found = []
    for s in S:
        k = t.pg.evaluate(T.GO, s)
        for o in t.js("__tidy()") + [['half a sentence'] + q for q in t.js("__tidyBits()")] + [['a sentence cut off'] + q for q in t.js("__tidyCut()")] + [['words behind a button'] + q for q in t.js("__tidyEdge()")]:
            found.append([s + (' ' + k if k else '')] + o)
    return S, found


def far(sizes, phone, part):
    """A town far along, at each of the sizes: one town, the window dragged from one size to the next."""
    global bad, errs
    sizes = [s for s in sizes if not want or '%dx%d' % s in want or part in want]
    if not sizes: return
    t = Town(size=sizes[0], phone=phone, plans=False, quests=False); t.bad += bad; t.errs[:0] = errs
    t.js(GROWN); t.wake(); t.js(T.LATE); t.js("HU.cmd.x = HU.cmd.px = hMid(); HU.cmd.y = HU.cmd.py = HPLAN.fire + 40; 0"); t.step(40); t.js(T.TIDY)
    t.js("HS.nextRaid = 1e12; HS.come = 1e12; 0")
    for size in sizes:
        t.resize(*size); t.step(3); S, found = walk(t)
        t.check('%dx%d%s: on %d screens of a town far along nothing lies on anything else, not by a hair, and nothing is cut short or half said' % (size + (' phone' if phone else '', len(S))), len(S) > 25 and not found, [len(found)] + found[:8])
    bad, errs = t.bad, t.errs[:]; t.b.close(); t.pw.stop()


def midway(sizes):
    """A town half way, in the two narrowest desk windows: with plenty in the stores, and with next to nothing (what is short is said in red)."""
    global bad, errs
    sizes = [s for s in sizes if not want or '%dx%d' % s in want or 'midway' in want]
    if not sizes: return
    t = Town(size=sizes[0], phone=False, plans=False, quests=False); t.bad += bad; t.errs[:0] = errs
    t.js(GROWN); t.wake(); t.step(30); m = t.js(T.MIDWAY); t.step(10); t.js(T.TIDY)
    t.check('a town half way: a hand to train, three squads part drilled', m[0] == '' and m[1] == '' and m[2] > 4, m)
    for size in sizes:
        t.resize(*size); t.step(3); out = []
        for r in ('plenty', 'short'):
            t.js("for (const r in HS.stock) HS.stock[r] = %d; 0" % (300 if r == 'plenty' else 4))
            S, found = walk(t); out += [[r] + f for f in found]
        t.check('%dx%d: on the %d screens of a town half way nothing lies on anything else, not by a hair, and nothing is cut short or half said' % (size + (len(S),)), len(S) > 25 and not out, [len(out)] + out[:8])
    bad, errs = t.bad, t.errs[:]; t.b.close(); t.pw.stop()


def young(sizes, phone):
    """The three younger towns of tidy.py, each in every thin window: one town, the window dragged from one size to the next."""
    global bad, errs
    sizes = [s for s in sizes if not want or '%dx%d' % s in want or 'young' in want]
    if not sizes: return
    for name, js in T.YOUNG.items():
        t = Town(size=sizes[0], phone=phone, plans=True, quests=False); t.bad += bad; t.errs[:0] = errs
        t.js(js); t.js("HBESTS.t = 1e12; HS.nextRaid = 1e12; HS.come = 1e12; HSITE.ambT = 1e15; 0"); t.step(80); t.js(T.TIDY)
        for size in sizes:
            t.resize(*size); t.step(3); S, found = walk(t)
            t.check('%dx%d%s: %s, its %d screens: nothing lies on anything else, not by a hair, and nothing is cut short or half said' % (size + (' phone' if phone else '', name, len(S))), len(S) > 20 and not found, [len(found)] + found[:8])
        bad, errs = t.bad, t.errs[:]; t.b.close(); t.pw.stop()


far(DESKS, False, 'desks')
far(PHONES, True, 'phones')
midway(MID)
young(DESKS, False)
young(PHONES, True)
for e in errs[:10]: print(e[:400])
print('errors on the page: %d   checks that failed: %d' % (len(errs), bad))
