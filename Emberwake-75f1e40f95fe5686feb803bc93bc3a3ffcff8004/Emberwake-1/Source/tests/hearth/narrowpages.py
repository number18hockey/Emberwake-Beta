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

Last, the war table's board on a touch screen, with every land of the country seen (six phones and a tablet held both
ways): the board is clear of the screen's own buttons, so every land has its name on it and every place on it can be
chosen with a finger. (A phone's CLOSE stands in the top right corner of the screen, and on an upright phone the board is
as wide as the screen: CLOSE lay on the board's corner. The land under it had no name, for a name is never written under
CLOSE; a land half under it had none either; and a finger on a place there shut the page. A town's walk met this only
when the world's deal had put the first hall, camp or den of the country in that corner.) And where the screen has room
for the board alone, the one line at its foot ('touch a place, or open ground') stands under the board, not across the
names of its last lands. It is CLOSE the board minds, the one button that stands while a page is open, and not the thumbs'
buttons of the play screen: the game puts those away before it draws a page, but a page put up by hand (as a test does)
is drawn once with them still standing, and the board must not be moved down the screen for them.

    python3 tests/hearth/narrowpages.py [desks] [phones] [midway] [young] [board] [640x900] ...   (the desk windows, the phones, the town half way, the younger towns, the board under a finger, or some sizes; with none named, all of it)"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'helpers')); sys.path.insert(0, HERE)
from hearth import Town, GROWN
import tidy as T   # (its screens, the way to each, and its towns: nothing of it runs when it is taken in like this)
import narrowlate as NL   # (a town with the most of everything: every store full, the army at its full number, every emberkin kindled)

DESKS = [(640, 900), (728, 959), (800, 600), (900, 520), (1024, 560)]
PHONES = [(360, 640), (568, 320)]
MID = [(640, 900), (800, 600)]
TOUCH = [(320, 568), (360, 640), (390, 844), (568, 320), (667, 375), (844, 390), (768, 1024), (1024, 768)]   # (six phones, and a tablet held both ways)
want = [a for a in sys.argv[1:] if 'x' in a or a in ('desks', 'phones', 'midway', 'young', 'board')]
bad, errs = 0, []


NOROOM = "(() => { const key = hRoomKey(); for (const k in HB) HFH.room[k] = { key, t: TOWN.t, n: 0, spots: [], fix: 'the land is full: raise the fire, or light a border brazier, or take something down', why: { close: 9 }, tried: 9 }; return Object.keys(HFH.room).length; })()"

# the war table's map, unless its squares are under 31 wide: a land whose name can be read in its square (whole; or its two words one over the other; or one long
# word broken at its join, 'Bracken-' over 'mere', or 'Bracken' over 'mere' where the mark is what will not fit) is named on it. (Names too long for their squares were squeezed to six
# tenths of their size; the squeeze now stops where letters can still be read, and this asks that the names did not just go.
# And outlined letters drawn smaller soon run together: a name that can stand at its full size on two lines is not drawn
# smaller than readable.mapName of its size, on one line or on two)
NAMES = """(() => { const h = HITS.find(q => q.tag === 'btn:board'); if (!h) return []; const said = new Map(); for (const t of __T.T) said.set(t.s, (said.get(t.s) || []).concat(t.q[3] / 7)); const rf = HS.endg && HS.endg.rift, lo = BALANCE_CONFIG.readable.shrink, rw = h.w / HREG.cols, rh = h.h / HREG.rows, out = [];
  for (const R of HC.regs) { if (!HS.seen[R.id] && !(rf && rf.reg === R.id)) continue; const x = Math.round(h.x + R.i * rw), y = Math.round(h.y + R.j * rh), w = Math.round(h.x + (R.i + 1) * rw) - x, hh = Math.round(h.y + (R.j + 1) * rh) - y;
    const i = R.name.lastIndexOf(' '), J = typeof hRegSplit === 'function' ? hRegSplit(R.name) : null, F = [[R.name]].concat(i > 0 ? [[R.name.slice(0, i), R.name.slice(i + 1)]] : [], J ? [J, [J[0].slice(0, -1), J[1]]] : []);
    const at = L => Math.max(0, ...(said.get(L[0]) || []).filter(a => L.every(l => (said.get(l) || []).some(b => Math.abs(a - b) < .002)))), on = F.find(L => at(L) > 0), k = on ? at(on) : 1;   // (the form that is on the map, and how large: its lines are drawn at one size. Lines of two sizes are two other lands': Hob- of Hobfen and down of Crowdown are not Hobdown)
    if (rw >= 31 && F.some(L => (L.length < 2 || hh >= 24) && (w - 2) / Math.max(...L.map(l => textW(l))) >= lo) && !on) out.push(['a land with no name on the map', R.name, 'its square is ' + w + ' by ' + hh]);
    if (on && hh >= 24 && k < BALANCE_CONFIG.readable.mapName - .005 && F.some(L => L.length > 1 && Math.max(...L.map(l => textW(l))) <= w - 2)) out.push(["a land's name drawn smaller, that could stand whole on two lines", on.join(' / '), String(Math.round(k * 100) / 100)]); }
  return out; })()"""


# the war table's board, and the screen's own buttons (a phone's CLOSE, with a page open): how many of them lie on the
# board, which places' marks lie under one (a mark is 7 across), and the place nearest the board's top right corner, with
# where a finger finds it on the page
BOARD = """(() => { const h = HITS.find(q => q.tag === 'btn:board'); if (!h) return null; const k = h.w / HC.tw, R = touchRects(), r = cv.getBoundingClientRect(), px = r.width / cv.width * VS.ui;
  const at = HC.sites.map(s => ({ id: s.id, kind: s.kind, x: h.x + (s.x - HC.x0) / 16 * k, y: h.y + (s.y - HC.y0) / 16 * k }));
  const near = at.slice().sort((a, b) => Math.hypot(a.x - h.x - h.w, a.y - h.y) - Math.hypot(b.x - h.x - h.w, b.y - h.y))[0];
  return { board: [h.x, h.y, h.w, h.h].map(Math.round), screen: [VS.uw, VS.uh], buttons: R.map(q => q.map(Math.round)),
    behind: R.filter(q => q[0] < h.x + h.w && q[0] + q[2] > h.x && q[1] < h.y + h.h && q[1] + q[3] > h.y).length,
    under: at.filter(s => R.some(q => s.x > q[0] - 3 && s.x < q[0] + q[2] + 3 && s.y > q[1] - 3 && s.y < q[1] + q[3] + 3)).map(s => [s.kind, Math.round(s.x), Math.round(s.y)]),
    foot: __T.T.filter(t => /^(touch|click) a place/.test(t.s) && t.q[0] < h.x + h.w + 1 && t.q[0] + t.q[2] > h.x - 1 && t.q[1] < h.y + h.h + 1 && t.q[1] + t.q[3] > h.y - 1).map(t => [t.s, t.q.map(Math.round)]),
    near: [near.id, near.kind, Math.round(r.left + near.x * px), Math.round(r.top + near.y * px)] }; })()"""
# the board as a page put up by hand draws it before the phone's buttons are looked to (the thumbs' buttons of the play
# screen still stand), and as it is drawn once they are: [the first, the second, how many buttons stood on the play screen]
EARLY = """(() => { const at = () => { const h = HITS.find(q => q.tag === 'btn:board'); return h ? [h.x, h.y, h.w, h.h].map(Math.round) : null; };
  closeUI(); syncMobileControls(); render(1); const thumbs = touchRects().length;
  UI.open = 'wartable'; HWT.tab = 'table'; HWT.sel = null; render(1); render(1); const a = at();
  syncMobileControls(); render(1); render(1); return [a, at(), thumbs]; })()"""


def walk(t):
    """Every screen there is, opened one after another: what lies on what on each, and what is half said."""
    S = t.pg.evaluate(T.SCREENS, True); found = []
    for s in S:
        k = t.pg.evaluate(T.GO, s)
        for o in t.js("__tidy()") + [['half a sentence'] + q for q in t.js("__tidyBits()")] + [['a sentence cut off'] + q for q in t.js("__tidyCut()")] + [['words behind a button'] + q for q in t.js("__tidyEdge()")]:
            found.append([s + (' ' + k if k else '')] + o)
        found += T.up(t, s)
        if s.startswith('table') and t.js("UI.open === 'wartable'"): found += [[s] + o for o in t.js(NAMES)]
        if s == 'travel' and t.js("UI.open === 'travel'"):   # (every road chosen in turn: each one's card, and each row at the head of the list, where a phone's CLOSE comes down)
            seen = set()
            for i in range(t.js("HWAY.dests.length")):
                t.js("HWAY.sel = %d; 0" % i)
                for o in t.js("__tidy()") + [['a sentence cut off'] + q for q in t.js("__tidyCut()")]:
                    if (o[0], o[1]) not in seen: seen.add((o[0], o[1])); found.append([s + ', road %d chosen' % (i + 1)] + o)
        if s.startswith('book|build'):   # (a land with no room left for a kind: its row says so. The room search's own answer is written by hand, the longest it gives; the town's own land has room for all of them)
            t.js(NOROOM); t.pg.evaluate(T.GO, s)
            for o in t.js("__tidy()"): found.append([s + ', with no room on the land'] + o)
            if not t.js("(() => { const n = __T.T.filter(t => /^no room/.test(t.s)).length; HFH.room = {}; HFH.roomQ.length = 0; return n || HS.fire < 1; })()"): found.append([s, 'no row says that there is no room'])   # (with a cold hearth nothing can be laid out at all, and no row says more than that)
    return S, found


def far(sizes, phone, part):
    """A town far along, at each of the sizes: one town, the window dragged from one size to the next."""
    global bad, errs
    sizes = [s for s in sizes if not want or '%dx%d' % s in want or part in want]
    if not sizes: return
    t = Town(size=sizes[0], phone=phone, plans=False, quests=False); t.bad += bad; t.errs[:0] = errs
    # (and the most of everything in it: narrowlate.py's numbers. The emberkin's page was walked with the two that the town
    # far along has, and with all five that a fire keeps their names were cut to dots in a narrow page: 'Cind..', 'Smou..')
    t.js(GROWN); t.wake(); t.js(T.LATE); o = t.js(NL.LATE); t.js("HU.cmd.x = HU.cmd.px = hMid(); HU.cmd.y = HU.cmd.py = HPLAN.fire + 40; 0"); t.step(40); t.js(T.TIDY)
    t.js("HS.nextRaid = 1e12; HS.come = 1e12; 0"); k = t.js("[HS.kin.length, hKinCap()]")
    t.check('a town far along%s has the most of everything: every kind of store known and full, the army at its full number, and as many emberkin as its fire keeps' % (' on a phone' if phone else ''), o['known'] == o['of'] and o['army'][0] == o['army'][1] and k[0] == k[1] >= 4, [o, k])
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
            t.check('%dx%d%s: %s, its %d screens: nothing lies on anything else, not by a hair, and nothing is cut short or half said' % (size + (' phone' if phone else '', name, len(S))), len(S) >= 20 and not found, [len(found)] + found[:8])
        bad, errs = t.bad, t.errs[:]; t.b.close(); t.pw.stop()


def board(sizes):
    """The war table's board on a touch screen, with every land seen: one town, the screen turned from one size to the next."""
    global bad, errs
    sizes = [s for s in sizes if not want or '%dx%d' % s in want or 'board' in want]
    if not sizes: return
    t = Town(size=sizes[0], phone=True, plans=False, quests=False); t.bad += bad; t.errs[:0] = errs
    t.step(20); t.js(T.TIDY); t.js("for (const R of HC.regs) HS.seen[R.id] = 1; HS.nextRaid = 1e12; HS.come = 1e12; 0")   # (every land seen, as scouts make it in time: set by hand)
    for size in sizes:
        t.resize(*size); t.step(3); t.pg.evaluate(T.GO, 'table'); t.look(); found = t.js("__tidy()"); names = t.js(NAMES); b = t.js(BOARD) or {'behind': 9, 'under': [], 'foot': [], 'board': [0, 0, 0, 0], 'screen': [0, 0], 'near': [-1, '', 0, 0]}
        q, sc = b['board'], b['screen']
        t.check("%dx%d touch: with every land seen, no button of the screen lies on the war table's board: every land has its name on it, no place is under a button, and the board is all on the screen" % size, not b['behind'] and not b['under'] and not names and q[2] > 100 and q[0] >= 0 and q[1] >= 0 and q[0] + q[2] <= sc[0] and q[1] + q[3] <= sc[1], [names[:4], b])
        t.check('%dx%d touch: the line at the foot of the screen is not written on the board, and nothing lies on anything else' % size, not b['foot'] and not found, [b['foot'], q, found[:4]])
        t.finger(b['near'][2], b['near'][3]); t.look(); got = t.js("[UI.open, HWT.sel && HWT.sel.site]")
        t.check('%dx%d touch: a finger on the place nearest the top right corner of the board chooses that place' % size, got == ['wartable', b['near'][0]], [b['near'], got])
        e = t.js(EARLY)
        t.check("%dx%d touch: a frame drawn before the phone has put its thumbs' buttons away does not move the board down for them" % size, bool(e[0] and e[1]) and e[2] > 1 and e[0][1] <= e[1][1] and e[0][3] >= e[1][3], e)
    bad, errs = t.bad, t.errs[:]; t.b.close(); t.pw.stop()


far(DESKS, False, 'desks')
far(PHONES, True, 'phones')
midway(MID)
young(DESKS, False)
young(PHONES, True)
board(TOUCH)
for e in errs[:10]: print(e[:400])
print('errors on the page: %d   checks that failed: %d' % (len(errs), bad))
