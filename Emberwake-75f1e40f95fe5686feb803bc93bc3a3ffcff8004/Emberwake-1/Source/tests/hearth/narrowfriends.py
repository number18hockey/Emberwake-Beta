"""Friends on the screen, in a thin window. tests/hearth/narrow.py and narrowlate.py walk the screen on foot with friends in
the town, but with QUEST POPUPS on, where what a friend says goes into the news: so what the others say was never on the
screen in any walk, nor the card you give from, a friend who is down, a call, friends far off, or the line that is typed
in. This is that walk, as a new player finds the game (QUEST POPUPS off), in a town with the most of everything and three
friends whose names are as long as a name may be.

On foot, at each size: what the others say lies on nothing (not on a building's card, the work that is ordered, a
question, the code, a friend's plate, a thumb's button), and it is not left out either: the newest thing said stands
on the screen, or, where a card or a question has all the room, it waits with its time not running and is said the moment
that is put away. The card you give from is a card like a building's: one card at a time, where a card stands, its
buttons where a finger reaches them. A friend who is down is said whole. The arrows toward friends far off keep clear of
the plates at the top. The line that is typed in stands on nothing.

Over an open page (the book, the realm, the war table, the map, the road): the newest thing said stands on a plate of its
own that nothing shows through, under the page where the screen has room under it, and a press on it puts it away and is
not a press on the button under it.

    python3 tests/hearth/narrowfriends.py [desks] [phones] [foot] [give] [pages] [640x900] ...   (the desk windows, the phones, or some sizes; the walk on foot, the card you give from, the pages; with none named, all of it)"""
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'helpers')); sys.path.insert(0, HERE)
want = sys.argv[1:]; sys.argv = sys.argv[:1]   # (narrow.py takes the command line for its own when it is taken in)
from hearth import Town, GROWN
import tidy as T          # (the town far along, the screens there are and the way to each)
import narrow as N        # (the sizes, friends let in without a wire, everything put away again)
import narrowlate as NL   # (the most of everything, and the three longest names)

PARTS = [p for p in want if p in ('foot', 'give', 'pages')]
SIZES = [p for p in want if 'x' in p]
bad, errs = 0, []

# ---------------- what is set up ----------------
# (friends by the warden, on their feet, nothing said, no card to give from, nobody calling, nothing typed)
NEAR = "(() => { const c = HU.cmd; hCoWardens().forEach((w, i) => { const u = w.u; u.x = u.px = c.x + 30 + i * 14; u.y = u.py = c.y + 20; u.st = 'idle'; u.hp = u.maxhp; }); HCO.calls.length = 0; HCO.give = null; HCOV.L.length = 0; COOP.chatOpen = false; HCO.saidDown = {}; return 1; })()"
# what the game says as each of three friends comes; a call from far off; and the longest thing a friend can say: a name of
# twelve letters and a line of 120, which is where the box that is typed in stops
JOIN3 = "(() => { for (const w of hCoWardens()) hCoWord(w.n + ' has come to stand with you. The store is shared between you.', '#7ddc6f', { long: 1 }); return HCOV.L.length; })()"
CALL = "(() => { const c = HU.cmd; hCoPingIn({ x: c.x - 2600, y: c.y - 900, n: hCoWardens()[1].n }); return HCO.calls.length; })()"
LINE = ('The east gate is down and they are through into the market street, nine of them with a captain. '
        'I hold the well, come round by the mill and take them from behind')[:120]
CHAT = "(() => { const n = hCoWardens()[0].n; hCoWord(n + ': ' + %s, '#fff1a8', { n }); return HCOV.L.length; })()" % json.dumps(LINE)
DOWN1 = "(() => { const w = hCoWardens()[0]; w.u.st = 'down'; hCoDownSaid(w.u); return 1; })()"
DOWN3 = "(() => { for (const w of hCoWardens()) { w.u.st = 'down'; hCoDownSaid(w.u); } return 1; })()"
FAR = "(() => { const c = HU.cmd; hCoWardens().forEach((w, i) => { w.u.x = w.u.px = c.x + [-3000, 2800, 200][i]; w.u.y = w.u.py = c.y + [-200, 900, -1800][i]; }); return 1; })()"
GIVE = lambda i: "HCO.give = { to: hCoWardens()[%d].id }; 0" % i
HEARTH = "TOWN.sel = '0p'; 0"
BARR = "TOWN.sel = Object.keys(HS.lots).find(k => HS.lots[k].k === 'barracks'); 0"   # (the tallest card there is)
MARK = "TOWN.sel = Object.keys(HS.lots).find(k => HS.lots[k].k === 'market'); 0"
ASK = N.MOMENTS['a question'][0]; RAID = N.MOMENTS['a raid and a boss'][0]
VIEW = "hCmdView(true); 0"; HAND = "hPlaceStart('house'); 0"; WEARY = "HS.weary = hTownDay(); 0"; TYPE = "COOP.chatOpen = true; 0"
# each moment: what is set up, and what is asked of the newest thing said. 'said': it stands on the screen. 'wait': a card,
# a question, a building in hand or the view from above has the screen, and where that leaves it no room it waits, its
# time not running, and is said when that is put away. None: nothing was said
MOMENTS = {
    'what three friends said as they came': ([JOIN3], 'said'),
    'five things said, one as long as a line may be': ([JOIN3, CALL, CHAT], 'said'),
    "what was said, and the hearth's card": ([JOIN3, HEARTH], 'wait'),
    "what was said, and the barracks' card": ([JOIN3, BARR], 'wait'),
    "five things said, and the market's card": ([JOIN3, CALL, CHAT, MARK], 'wait'),
    'what was said, a raid and a boss': ([RAID, JOIN3], 'said'),
    'what was said, in the view from above': ([VIEW, JOIN3], 'wait'),
    'what was said, a building in hand': ([HAND, JOIN3], 'wait'),
    'what was said, and a question': ([ASK, JOIN3], 'wait'),
    'the card you give from, to the first friend': ([GIVE(0)], None),
    'the card you give from, to the last friend, and what was said': ([JOIN3, GIVE(2)], 'wait'),
    'a friend down': ([DOWN1], 'said'),
    'all three down, weary, a raid and a boss': ([WEARY, RAID, DOWN3], 'said'),
    'all three down, and the card you give from': ([DOWN3, GIVE(2)], 'wait'),
    'friends far off, one calling': ([FAR, CALL], 'said'),
    'friends far off, all down': ([FAR, DOWN3], 'said'),
    'typing, with five things said': ([JOIN3, CALL, CHAT, TYPE], 'said'),
    "typing, with the hearth's card": ([JOIN3, HEARTH, TYPE], 'wait'),
    'typing, all three down, a raid and a boss': ([RAID, DOWN3, TYPE], 'wait'),
}
# the newest thing said: [is every line of it on the screen now, how long it has been up, how many lines]. (Its lines as
# they were last laid, against the words of a frame drawn for this)
SAID = "(() => { const q = HCOV.L[HCOV.L.length - 1]; if (!q) return null; const L = (q.L || []).filter(l => l); return [L.length > 0 && __tidySaid(L) === L.length, q.t, L.length]; })()"
# (whatever has the screen put away, and what was said kept)
AWAY = "(() => { TOWN.sel = null; TOWN.ask = null; TOWN.place = null; if (TOWN.cmdv) hCmdView(false); HCO.give = null; COOP.chatOpen = false; return 1; })()"
# the box that is typed in is the page's own, laid over the picture: what it lies on, in the frame last looked at
BOX = "(() => { const a = hCoChatAt(); return [[a[0], a[1], a[2], 13], __tidyBox(a[0], a[1], a[2], 13), a[0] >= 0 && a[1] >= 0 && a[0] + a[2] <= VS.uw + .5 && a[1] + 13 <= VS.uh]; })()"


def town(size, phone):
    """A town with the most of everything, as a new player finds the game, and three friends in it."""
    t = Town(size=size, phone=phone, plans=False, quests=False); t.bad += bad; t.errs[:0] = errs
    t.js(GROWN); t.wake(); t.js(T.LATE); o = t.js(NL.LATE); t.js("HU.cmd.x = HU.cmd.px = hMid(); HU.cmd.y = HU.cmd.py = HPLAN.fire + 40; 0"); t.step(40); t.js(T.TIDY); t.js(N.QUIET)
    t.js("HEC.quiet = 1; hDeedsTick(); HUI.toasts.length = 0; HMSG.toastOn = 0; 0"); t.js(NL.NAMES); t.js(N.CLEAR); n = t.pg.evaluate(N.HOST, 3); q = t.js("[hQuestOn(), HCOK().words, HCOK().give]")
    t.check('a town with the most of everything%s, QUEST POPUPS off, and three friends let in whose names are as long as a name may be' % (' on a phone' if phone else ''), n == 3 and not q[0] and o['known'] == o['of'] and o['army'][0] == o['army'][1], [n, q, o])
    t.hands = [o['salves'], o['pots']]
    return t


def done(t):
    global bad, errs
    bad, errs = t.bad, t.errs[:]; t.b.close(); t.pw.stop()


def press(t, name, i=-1):
    """As a player presses the button of that name: the mouse at a desk, a finger on a phone. (i: which of several.)"""
    t.look(); at = [q for q in t.tags() if q[0] == 'btn:' + name]
    if not at: return False
    q = at[i]
    if t.phone: t.finger(q[1], q[2], q[0])
    else: t.click(q[1], q[2])
    t.look(); return True


def moment(t, js):
    """One moment set up, the lines said made fresh, and what lies on what at it."""
    t.js(N.CLEAR); t.js(NEAR)
    for q in js: t.js(q)
    t.step(2)
    for q in js:
        if q.startswith('TOWN.sel') or q.startswith('HCO.give') or q in (DOWN1, DOWN3, FAR): t.js(q)
    t.js("for (const q of HCOV.L) q.t = 0; mouse.x = mouse.y = mouse.ux = mouse.uy = -99; 0"); t.look()
    return t.js("__tidyOver()") + t.js("__tidy()")


def sizes_of(S, phone):
    part = 'phones' if phone else 'desks'
    return [s for s in S if (not SIZES and (part in want or not any(p in want for p in ('desks', 'phones')))) or '%dx%d' % s in SIZES]


def foot(t, size, tag):
    """On foot: every moment, what lies on what, and whether the newest thing said is on the screen."""
    found, unsaid, lost, boxed, n, waited = {}, [], [], [], 0, 0
    for name, (js, ask) in MOMENTS.items():
        if name == 'what was said, in the view from above' and not t.js("!!hCmdAny()"): continue
        n += 1; o = moment(t, js)
        if o: found[name] = o[:3]
        if 'down' in name and 'far off' not in name:   # (a friend who is down is said whole on their plate)
            d = t.js("__T.T.filter(q => /^DOWN/.test(q.s)).map(q => q.s)")
            if any(s.endswith('..') for s in d): found.setdefault(name, []).append(['a friend down, cut short', d])
        if TYPE in js:
            b = t.js(BOX)
            if b[1] or not b[2]: boxed.append([name, b[0]] + b[1][:3])
        if not ask: continue
        s = t.js(SAID)
        if s and s[0]: continue
        if ask == 'said': unsaid.append([name, s]); continue
        # (it waits: its time does not run meanwhile, and it is said when what has the screen is put away)
        waited += 1; t.step(20); a = t.js(SAID); t.js(AWAY); t.step(2); t.look(); b = t.js(SAID)
        if not (a and b and a[1] == s[1] and b[0]): lost.append([name, s, a, b])
    t.js(N.CLEAR); t.js(NEAR)
    t.check('%s: at %d moments on foot with three friends nothing lies on anything else, and a friend who is down is said whole' % (tag, n), n > 15 and not found, [sorted(found)] + list(found.values())[:2] if found else n)
    t.check('%s: the newest thing a friend said stands on the screen at every moment that leaves it a place' % tag, not unsaid, unsaid[:4])
    t.check('%s: where a card, a question, a building in hand or the view from above leaves it none, it waits with its time not running, and is said when that is put away (%d waited)' % (tag, waited), not lost, lost[:3])
    t.check('%s: the line that is typed in stands on the screen and on nothing' % tag, not boxed, boxed[:3])
    if t.phone:   # (a phone lays the box in the very touch that opens the line, before a frame is drawn with it open: where it will stand is known before)
        t.js(N.CLEAR); t.js(NEAR); t.look(); pre = t.js("hCoChatAt()"); t.js(TYPE); t.look(); post = t.js("hCoChatAt()"); b = t.js(BOX); t.js(N.CLEAR); t.js(NEAR)
        t.check('%s: the line that is typed in is laid, in the touch that opens it, where it stands from then on' % tag, pre == post and not b[1] and b[2], [pre, post, b])


# what the warden carries: as the town far along was set up, each time the card is asked for (at home what you carry goes
# into the store as the store has room for it, and what is handed over is gone: over a walk the hands would empty); and nothing
HANDS = "(() => { const pc = hPackCap(); for (const r of HRES) HS.pack[r] = 0; ['wood', 'stone', 'food', 'iron', 'ember', 'ore'].forEach(r => { HS.pack[r] = Math.floor(pc / 6); }); HS.gear.salve = %d; HS.gear.pots = %d; return hCoGiveRows().length; })()"
EMPTY = "(() => { for (const r of HRES) HS.pack[r] = 0; HS.gear.salve = 0; HS.gear.pots = 0; return hCoGiveRows().length; })()"


def give(t, size, tag):
    """The card you give from, opened as a player opens it: one card at a time, where a card stands, and its buttons work."""
    t.js(N.CLEAR); t.js(NEAR); rows = t.js(HANDS % tuple(t.hands)); t.step(2); ids = t.js("hCoWardens().map(w => w.id)")
    ok = press(t, 'GIVE', 0); g = t.js("[HCO.give && HCO.give.to, TOWN.sel]"); o = t.js("__tidyOver()") + t.js("__tidy()")
    t.check("%s: GIVE on a friend's plate opens the card you give from, for that friend, with the %d kinds of thing you carry on it, and it lies on nothing" % (tag, rows), ok and g[0] in ids and g[1] is None and rows == 8 and not o, [ok, g, rows] + o[:3])
    # its buttons are where a hand reaches them: ALL of the last thing carried goes to the friend
    a = t.js("HCO.gifts.size"); ok = press(t, 'ALL'); b = t.js("HCO.gifts.size")
    t.check('%s: ALL on the card hands the friend all of it' % tag, ok and b == a + 1, [ok, a, b])
    # one card at a time: a building chosen puts it away ...
    t.js("hHearthCard(); 0"); t.step(1); t.look(); g = t.js("[HCO.give && HCO.give.to, TOWN.sel]"); o = t.js("__tidyOver()") + t.js("__tidy()")
    t.check("%s: with the card you give from open, the hearth's card is asked for: that one is put away, and the hearth's is up, on nothing" % tag, g == [None, '0p'] and not o, [g] + o[:3])
    # ... and it puts a building's card away. (At a desk by its key, which works whatever the card covers; on a phone by the
    # button, where a friend's plate is on the screen beside the card)
    if t.phone: ok = press(t, 'GIVE', 0)
    else: t.key('KeyN'); t.look(); ok = True
    g = t.js("[HCO.give && HCO.give.to, TOWN.sel]"); o = t.js("__tidyOver()") + t.js("__tidy()") if ok else []
    if ok: t.check("%s: with the hearth's card open, GIVE is asked for: the hearth's card is put away, and the card you give from is up, on nothing" % tag, g[0] in ids and g[1] is None and not o, [g] + o[:3])
    # at a desk, where your wounds wait for it they do not wait through a fight: a blow shuts it, as it shuts a building's card
    if not t.phone and ok:
        WOUNDS = "(__tidyOver(), __T.P.filter(p => p.st === 'hud' && p.q[0] < 10 && Math.abs(p.q[1] - (VS.uh - HUD_M - 43)) < 2).length)"
        t.step(2); t.look(); w = t.js(WOUNDS); t.js("HU.cmd.inv = 0; hWound(HU.cmd, 3, null, 'edge'); 0"); t.look(); t.step(1); t.look(); c = t.js("[!!HCO.give, %s]" % WOUNDS)
        t.check('%s: you are struck with the card you give from open: %s' % (tag, 'your wounds stood beside it, and it stays open' if w else 'your wounds waited for it, so it shuts, and they are back'), c == [bool(w), 1], [w, c])
        # (for three seconds after a blow you are in a fight, and the road is barred: 'Not with foes this near'. They pass)
        t.js(N.CLEAR); t.step(200); bar = t.js("hTravelBar({ k: 'home' })")
        t.check('%s: three seconds after the blow nothing bars the road' % tag, bar == '', bar)
    # with nothing carried the card says so, whole and inside itself
    t.js(N.CLEAR); t.js(NEAR); n = t.js(EMPTY); t.step(1); ok = press(t, 'GIVE', 0); o = t.js("__tidyOver()") + t.js("__tidy()"); said = t.js("[!!HCO.give, __T.T.filter(t => /^You[r]? /.test(t.s) && __T.P.some(p => p.st === 'card' && t.q[1] > p.q[1] && t.q[1] < p.q[1] + p.q[3])).map(t => t.s)]")
    t.check('%s: with nothing carried the card you give from says so, whole and inside the card' % tag, ok and n == 0 and said[0] and len(said[1]) == 1 and not o, [ok, n, said] + o[:3])
    t.js(HANDS % tuple(t.hands)); t.js(N.CLEAR); t.js(NEAR)


# what is said over an open page: where the page's own panel stands and where the line said stands, the plate under it, and
# whether it can be pressed away. (The page's panel: the largest 'panel' of the frame.)
STRIP = """(() => { __tidySaid([]); const q = HCOV.L[HCOV.L.length - 1], L = q && (q.L || []).filter(l => l) || [], W = __T.T.filter(t => L.includes(t.s)), P = __T.P.filter(p => p.st === 'panel').sort((a, b) => b.q[2] * b.q[3] - a.q[2] * a.q[3])[0];
  if (!W.length || !P) return { said: false, page: !!P };
  const x0 = Math.min(...W.map(t => t.q[0])), y0 = Math.min(...W.map(t => t.q[1])), x1 = Math.max(...W.map(t => t.q[0] + t.q[2])), y1 = Math.max(...W.map(t => t.q[1] + t.q[3]));
  const plate = __T.P.find(p => p.st === 'tip' && p.n < W[0].n && p.q[0] <= x0 && p.q[1] <= y0 && p.q[0] + p.q[2] >= x1 && p.q[1] + p.q[3] >= y1), foot = P.q[1] + P.q[3], h = y1 - y0 + 5;
  // (how much of the page's buttons and tabs the plate has under it: where it stands, at the places the game tries along
  // its row (the middle and the two ends), along the foot of the screen, and in the rows a little higher, as far up as a
  // bar of buttons along a page's foot goes: coop.lift. best: the least of them under it at any of those places, and how
  // far up from the foot that is. Each button it touches counts whole: with four dots of the line on TAKE THE ROAD the
  // top of that button's words was cut, which is the button spoiled, and by the part under the line alone that counted
  // for less than the foot of a list's last row. The plate as it is drawn: a dot wider all round than its words' box)
  const B = HITS.filter(r => r.fn && /^(btn|tab):/.test(r.tag || '') && r.tag !== 'btn:what was said'), pq = plate ? plate.q : [x0, y0, x1 - x0, y1 - y0], at = (a, b) => B.reduce((s, r) => s + (a < r.x + r.w && a + pq[2] > r.x && b < r.y + r.h && b + pq[3] > r.y ? r.w * r.h : 0), 0), on = a => at(a, pq[1]);
  const E = [HUD_M - 1, VS.uw - pq[2] - HUD_M + 1], X = [Math.round((VS.uw - pq[2] + 2) / 2) - 1, ...E], here = on(pq[0]), ends = E.map(on), btns = B.filter(r => pq[0] < r.x + r.w && pq[0] + pq[2] > r.x && pq[1] < r.y + r.h && pq[1] + pq[3] > r.y).map(r => r.tag);
  const lift = HCOK().lift | 0, row0 = VS.uh - 3 - pq[3], up = Math.round(row0 - pq[1]), footOn = Math.min(...X.map(a => at(a, row0))); let best = footOn, bestUp = 0; for (let k = 1; k <= lift; k++) { const s = Math.min(...X.map(a => at(a, row0 - k))); if (s < best) { best = s; bestUp = k; } }
  return { said: W.length === L.length, plate: !!plate, on: x0 >= 0 && y0 >= 0 && x1 <= VS.uw + .5 && y1 <= VS.uh + .5, room: VS.uh - foot >= h + 2, under: y0 >= foot - .5, low: y1 >= VS.uh - 10, btns, here: Math.round(here), up, lift, footOn: Math.round(footOn), best: Math.round(best), bestUp, freer: Math.min(...ends) < here - 4, thumbs: touchRects().some(r => r[1] + r[3] > VS.uh - h - 8 && r[0] < x1 + 4 && r[0] + r[2] > x0 - 4), box: [x0, y0, x1 - x0, y1 - y0].map(Math.round), foot: Math.round(foot) }; })()"""
# (every other thing that takes a press counts if it is pressed; the line said has its own name)
COUNT = "(() => { window.__pressed = 0; for (const h of HITS) if (h.tag !== 'btn:what was said' && h.fn) { const f = h.fn; h.fn = function () { window.__pressed++; return f.apply(this, arguments); }; } return HITS.length; })()"


def amiss(st):
    """What is wrong with where the newest thing said stands over a page (STRIP's answer), or None."""
    if not (st.get('said') and st.get('plate') and st.get('on')): return ['not said whole on a plate of its own', st]
    if st['room']: return None if st['under'] else ['there is room under the page, and it stands on the page', st]
    # (no room under the page: at the foot of the screen, over the page's foot, where the least of the page is under it.
    # It stood up under a phone's CLOSE button, across the page's tabs. Higher only where a thumb's button has the foot,
    # or, a little higher, where the foot of the screen is a bar of the page's buttons and less of them is under it there)
    if not st['low'] and not st['thumbs'] and not (0 < st['up'] <= st['lift'] and st['here'] < st['footOn']): return ['there is no room under the page, and it stands up on the page and not at the foot of the screen', st]
    # (along the foot: in the middle, or at the end of it where less of the page's buttons is under it)
    if st['freer']: return ['it lies on a button of the page, and at an end of the foot it would lie on less of one', st['btns'], st['box']]
    # (a bar of buttons along the page's foot: TAKE THE ROAD on the road's board, which a long line hid whole. Of the rows
    # within reach of the foot it stands where the least of the page's buttons is under it: for a line of three rows that
    # is just over the button, on the last of the list)
    if not st['thumbs'] and st['here'] > st['best'] + 4: return ['it lies on the buttons of the page, and %d dots up from the foot of the screen it would lie on less of them' % st['bestUp'], st['btns'], st['box'], [st['here'], st['best']]]
    return None


def pages(t, size, tag):
    """Over each kind of page: the newest thing said on a plate of its own, under the page or over its foot, pressed away."""
    S = t.pg.evaluate(T.SCREENS, True); pick = []
    for head in ('book|', 'realm|', 'table|hold', 'map', 'travel'):
        s = next((q for q in S if q.startswith(head)), None)
        if s: pick.append(s)
    found, n = {}, 0
    for s in pick:
        t.js(N.CLEAR); t.js(NEAR); t.pg.evaluate(T.GO, s); o0 = t.js("__tidy()")   # (what the page has wrong by itself is narrowpages.py's to say)
        t.js(JOIN3); t.js(CALL); t.step(2); t.js("for (const q of HCOV.L) q.t = 0; mouse.x = mouse.y = mouse.ux = mouse.uy = -99; 0"); t.look()
        o = [q for q in t.js("__tidy()") if q not in o0]; st = t.js(STRIP); n += 1; why = [['the page asked for is not the one that is up', t.js("UI.open")]] if T.up(t, s) else []
        if o: why.append(o[:3])
        w0 = amiss(st)
        if w0: why.append(w0)
        else:
            page = t.js("UI.open"); t.js(COUNT); ok = press(t, 'what was said'); a = t.js("[UI.open, window.__pressed]"); st2 = t.js(STRIP)
            if not (ok and a == [page, 0] and not st2.get('said')): why.append(['a press on it does not put it away, or is a press on the page', ok, a, st2])
            else:
                t.js(CHAT); t.step(1); t.look(); st3 = t.js(STRIP)
                if not st3.get('said'): why.append(['the next thing said is not said', st3])
        if why: found[s] = why
    t.js(N.CLEAR); t.js(NEAR)
    t.check('%s: over %d kinds of page the newest thing a friend said stands whole on a plate of its own (under the page where there is room, else at the foot of the screen or a little higher, wherever within reach the least of the buttons of the page is under it), a press puts it away and is not a press on the page, and the next thing said is said' % (tag, n), n >= 4 and not found, [sorted(found)] + list(found.values())[:2] if found else n)


def walk(S, phone):
    S = sizes_of(S, phone)
    if not S: return
    t = town(S[0], phone)
    for size in S:
        t.resize(*size); t.step(3); tag = '%dx%d%s' % (size + (' phone' if phone else '',))
        if not PARTS or 'foot' in PARTS: foot(t, size, tag)
        if not PARTS or 'give' in PARTS: give(t, size, tag)
        if not PARTS or 'pages' in PARTS: pages(t, size, tag)
    if not PARTS or 'foot' in PARTS:
        # what is said goes again when its time is up: nine seconds, and the screen is as it was
        t.js(N.CLEAR); t.js(NEAR); t.js(JOIN3); t.step(2); t.look(); a = t.js(SAID); life = t.js("HCOK().words[1]"); t.step(life + 5); t.look(); b = t.js("[HCOV.box, %s]" % SAID)
        t.check('%dx%d%s: what was said stands for its nine seconds and is then gone' % (S[-1] + (' phone' if phone else '',)), a and a[0] and b[0] is None and not b[1][0], [a, life, b])
    done(t)


if __name__ == '__main__':
    assert len(LINE) == 120, len(LINE)
    walk(N.DESKS, False)
    walk(N.PHONES, True)
    for e in errs[:10]: print(e[:400])
    print('errors on the page: %d   checks that failed: %d' % (len(errs), bad))
