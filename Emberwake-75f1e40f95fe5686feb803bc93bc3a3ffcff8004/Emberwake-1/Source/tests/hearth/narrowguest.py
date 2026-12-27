"""A guest's own screen, in a thin window. tests/hearth/narrow.py, narrowlate.py and narrowfriends.py walk the screen of the
one whose town it is, with friends let in without a wire. This is the page of someone who has joined a friend's town:
a real second page on the hand-worked wire (helpers/wire.py), the host's town far along sent over to it, and two more
wardens in it whose names are as long as a name may be. As a new player finds the game: QUEST POPUPS off.

At each size:
  - the pages a guest can open (the book's, the realm's, the war table, the map, the road, a building's card) have nothing
    wrong on them. The orders wheel is not one of them: the squads are the host's, and a guest who asks is told so;
  - over an open page, what the host says stands whole on a plate of its own, under the page where the screen has room
    under it, else at the foot of the screen or a little higher, wherever within reach the least of the page's buttons is
    under it (narrowfriends.py's rule, asked of a guest's page and of the longest line there is);
  - on foot, at each thing that happens to a guest (told who is in the town, told whose a squad is, the others speak, a
    call, friends down, the card you give from, a building's card, the line typed in, made a spectator and a partner
    again), nothing lies on anything else and the newest thing said stands on the screen, or waits where a card has the room.

    python3 tests/hearth/narrowguest.py [desks] [phones] [640x900] ...   (the desk windows, the phones, or some sizes; with none named, all of it)"""
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'helpers')); sys.path.insert(0, HERE)
want = sys.argv[1:]; sys.argv = sys.argv[:1]   # (narrow.py takes the command line for its own when it is taken in)
from wire import Wire
import tidy as T            # (the town far along, the screens there are and the way to each)
import narrow as N          # (the sizes)
import narrowfriends as NF  # (the longest line, what is asked of a line said over a page, the box that is typed in)

SIZES = [p for p in want if 'x' in p]
# every page there is at the thinnest upright and the thinnest sideways window of each kind; one page of each kind at the rest
FULL = [(640, 900), (900, 520), (320, 568), (568, 320)]
bad, errs = 0, []

# ---------------- what is set up ----------------
# (everyone by the fire and on their feet, nothing open, nobody calling, nothing typed)
HOME = "(() => { const u = HU.cmd; u.x = u.px = hMid() + 30; u.y = u.py = HPLAN.fire + 40; u.st = 'idle'; u.hp = u.maxhp; u.inv = 1e6; HWD.fall = 0; if (UI.open) closeUI(); TOWN.sel = null; HCO.give = null; COOP.chatOpen = false; HCO.calls.length = 0; return 1; })()"
QUIET = "HCOV.L.length = 0; HCO.saidDown = {}; 0"
# (the lines said made fresh, the pointer off the screen, and a frame drawn)
FRESH = "(() => { for (const q of HCOV.L) q.t = 0; mouse.x = mouse.y = mouse.ux = mouse.uy = -99; syncMobileControls(); render(1); render(1); syncMobileControls(); return 1; })()"
LOOK = "(() => { mouse.x = mouse.y = mouse.ux = mouse.uy = -99; syncMobileControls(); render(1); render(1); syncMobileControls(); return 1; })()"
FALL = "(() => { const u = HU.cmd; u.inv = 0; u.hp = 0; hCmdFall(u); })()"
SAY = "s => { chatSend(s); }"
CALL = "(() => { const u = HU.cmd; u.x = u.px = hMid() - 2600; u.y = u.py = HPLAN.fire - 900; HCO.callT = -1e6; hCoCall(); })()"
NEWEST = "(() => { const q = HCOV.L[HCOV.L.length - 1]; return q ? q.s : null; })()"


def sizes_of(S, phone):
    part = 'phones' if phone else 'desks'
    return [s for s in S if (not SIZES and (part in want or not any(p in want for p in ('desks', 'phones')))) or '%dx%d' % s in SIZES]


def town(size, phone):
    """The host's town far along, a guest's page in it, and two more wardens with the longest names."""
    w = Wire(grown=True, guests=1, quests=False, phone=phone, size=size, setup=T.LATE); w.bad += bad; w.errs[:0] = errs
    h, g = w.host, w.guest
    h.evaluate("HS.nextRaid = 1e12; HS.come = 1e12; window.AUTOWAKE = 0; 0"); g.evaluate("window.AUTOWAKE = 0; 0")
    w.add('g2', 'WWWWWWWWWWWW'); w.add('g3', 'MMMMMMMMMMMM'); w.town(); w.run(60); g.evaluate(T.TIDY)
    o = g.evaluate("({ guest: hCoGuest(), perm: COOP.permission, wardens: hCoWardens().map(q => q.n), quests: hQuestOn(), fire: HS.fire, lots: Object.keys(HS.lots).length, said: HCOV.L.map(q => q.s) })")
    w.check("a guest%s in a friend's town far along, QUEST POPUPS off, three other wardens in it, and told as they came in whose town it is and what is their own" % (' on a phone' if phone else ''),
            o['guest'] and o['perm'] == 'partner' and len(o['wardens']) == 3 and not o['quests'] and o['fire'] >= 8 and o['lots'] > 30 and any(s.startswith("You stand in the town with HOSTA.") for s in o['said']), o)
    return w


def done(w):
    global bad, errs
    bad, errs = w.bad, w.errs[:]; w.close()


def resize(g, size):
    g.set_viewport_size({'width': size[0], 'height': size[1]})
    g.wait_for_function("([w, h]) => innerWidth === w && innerHeight === h && Math.abs(VS.W * VS.css - w) < 1 && Math.abs(VS.H * VS.css - h) < 2", arg=list(size))


def role(w, r):
    w.host.evaluate("([id, r]) => { COOP.peers.get(id).permission = r; sendTo(COOP.peers.get(id), { t: 'permission', permission: r }); }", ['g1', r]); w.pump(); w.run(12)


def reset(w):
    """Everyone home and on their feet, the guest a partner, nothing said."""
    if w.guest.evaluate("COOP.permission") != 'partner': role(w, 'partner')
    for p in [w.host] + [q for _, q in w.guests]: p.evaluate(HOME)
    w.run(20); w.guest.evaluate(QUIET)


def says(w, n=1):
    """The host says a line as long as a line may be; with n of 3, the two others say one too."""
    w.host.evaluate(SAY, NF.LINE)
    if n > 1:
        for _, q in w.guests[1:]: q.evaluate(SAY, NF.LINE[:70])
    w.pump(); w.run(4)


# ---------------- the pages ----------------
def pages(w, size, tag):
    g = w.guest; S = g.evaluate(T.SCREENS, False); full = size in FULL
    wheel = 'orders' in S   # (the orders wheel is a guest's as it is anyone's in the town: one of the screens looked over)
    kinds = [s for s in (next((q for q in S if q.startswith(head)), None) for head in ('book|', 'realm|', 'table|hold', 'map', 'travel')) if s]
    if not full: S = ['foot'] + kinds + [s for s in S if s.startswith('card|')][:1] + (['orders'] if wheel else [])
    found = {}
    for s in S:
        reset(w) if s == S[0] else (g.evaluate(HOME), g.evaluate(QUIET)); g.evaluate(T.GO, s)
        f = g.evaluate("__tidy()") + [['half a sentence'] + q for q in g.evaluate("__tidyBits()")] + [['a sentence cut off'] + q for q in g.evaluate("__tidyCut()")]
        if not g.evaluate(T.UP, s): f.append(['the screen asked for is not the one that is up', g.evaluate("[UI.open, TOWN.sel]")])
        if f: found[s] = f[:3]
    w.check('%s: a guest opens %d screens (%s) and nothing is wrong on any' % (tag, len(S), 'every page of the book and the realm, the war table, the map, the road and three cards' if full else 'one of each kind'),
            len(S) >= (30 if full else 6) and len(kinds) == 5 and not found, [sorted(found)] + list(found.values())[:2] if found else len(S))
    # the orders wheel comes up for a guest as for anyone in the town (a squad nobody else leads, or the pack, is theirs to
    # order; whose a squad is, is said when it is ordered: on foot, below)
    reset(w); g.evaluate("hWheelOpen(true); 0"); g.evaluate(FRESH); a = g.evaluate("[!!HARMY.wheel, %s]" % NEWEST); g.evaluate("HARMY.wheel = null; 0")
    w.check("%s: a guest who asks for the orders wheel gets it, as anyone in the town does, and is not told the squads are somebody else's" % tag,
            wheel and a[0] and a[1] != 'The squads take their orders from HOSTA.', a)
    # over each kind of page, what the host says
    found = {}
    for s in kinds:
        g.evaluate(HOME); g.evaluate(QUIET); g.evaluate(T.GO, s); says(w); g.evaluate(FRESH)
        why = [] if g.evaluate(T.UP, s) else [['the page asked for is not the one that is up', g.evaluate("UI.open")]]
        o = g.evaluate("__tidy()"); st = g.evaluate(NF.STRIP); w0 = NF.amiss(st)
        if o: why.append(o[:3])
        if w0: why.append(w0)
        if why: found[s] = why
    g.evaluate(HOME); g.evaluate(QUIET)
    w.check('%s: over %d kinds of page what the host says stands whole on a plate of its own (under the page where there is room, else at the foot of the screen or a little higher, wherever within reach the least of the buttons of the page is under it)' % (tag, len(kinds)),
            len(kinds) == 5 and not found, [sorted(found)] + list(found.values())[:2] if found else len(kinds))


# ---------------- on foot ----------------
# each moment: what happens (to the wire w), what is asked of the newest thing said ('said': it stands on the screen;
# 'wait': a card has the screen, and where that leaves it no room it waits and is said when the card is put away; None:
# nothing is said), and how the newest thing said begins
def moments(w):
    h, g = w.host, w.guest; others = [q for _, q in w.guests[1:]]
    return [
        ('told who is in the town with you', lambda: g.evaluate("hCoWord('You stand in the town with ' + hCoName('h') + '. The store is shared; your pack, your arms and your salves are your own.', '#7ddc6f', { long: 1 }); 0"), 'said', 'You stand in the town with HOSTA'),
        ("told whose a squad is", lambda: g.evaluate("(() => { const s = HARMY.sel; HARMY.sel = 1; hOrder('hold', 0, 0); HARMY.sel = s; return 0; })()"), 'said', 'Squad I takes its orders from HOSTA.'),
        ('the host says a line as long as a line may be', lambda: says(w), 'said', 'The east gate'),
        ('all three say something', lambda: says(w, 3), 'said', 'The east gate'),
        ('the host calls from far off', lambda: (h.evaluate(CALL), w.run(12)), 'said', 'HOSTA calls you'),
        ('the host is down', lambda: (h.evaluate(FALL), w.run(30)), 'said', 'HOSTA is down'),
        ('all three others are down', lambda: ([q.evaluate(FALL) for q in [h] + others], w.run(30)), 'said', ''),
        ('the card you give from, to the host', lambda: g.evaluate("HCO.give = { to: 'h' }; 0"), None, ''),
        ('the card you give from, and what was said', lambda: (says(w), g.evaluate("HCO.give = { to: hCoWardens()[2].id }; 0")), 'wait', 'The east gate'),
        ("what was said, and the hearth's card", lambda: (says(w), g.evaluate("TOWN.sel = '0p'; 0")), 'wait', 'The east gate'),
        ("what was said, and the barracks' card", lambda: (says(w), g.evaluate("TOWN.sel = Object.keys(HS.lots).find(k => HS.lots[k].k === 'barracks'); 0")), 'wait', 'The east gate'),
        ('typing, with three things said', lambda: (says(w, 3), g.evaluate("COOP.chatOpen = true; 0")), 'said', 'The east gate'),
        ('made a spectator', lambda: role(w, 'spectator'), 'said', 'You are a spectator'),
        ('a spectator tries to change the town', lambda: (role(w, 'spectator'), g.evaluate(QUIET), g.evaluate("hRaiseFire(); 0")), 'said', 'Only a partner can change the town.'),
        ('made a partner again', lambda: (role(w, 'spectator'), g.evaluate(QUIET), role(w, 'partner')), 'said', 'You are a partner'),
    ]


def foot(w, size, tag):
    g = w.guest; found, unsaid, lost, boxed, told, n, waited = {}, [], [], [], [], 0, 0
    for name, do, ask, begins in moments(w):
        n += 1; reset(w); do(); g.evaluate(FRESH)
        o = g.evaluate("__tidyOver()") + g.evaluate("__tidy()")
        if o: found[name] = o[:3]
        if 'down' in name:   # (a friend who is down has a red plate, and where the plates have the room a line more, said whole)
            d = g.evaluate("__T.T.filter(q => /^DOWN/.test(q.s)).map(q => q.s)"); r = g.evaluate(NF.RED); f = NF.form(g.evaluate(NF.PLATES))
            if not r[0] or r[0] != r[1] or len(d) != (r[0] if f == 'tall' else 0) or any(s.endswith('..') for s in d): found.setdefault(name, []).append(['a friend down: no red plate, or the line more not said, or cut short', d, r, f])
        if 'typing' in name:
            b = g.evaluate(NF.BOX)
            if b[1] or not b[2]: boxed.append([name, b[0]] + b[1][:3])
        if not ask: continue
        new = g.evaluate(NEWEST) or ''
        if not new.replace('HOSTA: ', '').startswith(begins): told.append([name, new[:70]])
        s = g.evaluate(NF.SAID)
        if s and s[0]: continue
        if ask == 'said': unsaid.append([name, s]); continue
        # (it waits: its time does not run meanwhile, and it is said when what has the screen is put away)
        waited += 1; w.run(20); g.evaluate(LOOK); a = g.evaluate(NF.SAID); g.evaluate(NF.AWAY); w.run(2); g.evaluate(LOOK); b = g.evaluate(NF.SAID)
        if not (s and a and b and a[1] == s[1] and b[0]): lost.append([name, s, a, b])
    reset(w)
    w.check("%s: at %d things that happen to a guest on foot nothing lies on anything else, and a friend who is down has a red plate, with what it says of them said whole" % (tag, n), n >= 15 and not found, [sorted(found)] + list(found.values())[:2] if found else n)
    w.check('%s: what a guest is told, and what the others say, is said as it is meant and stands on the screen (%d waited for a card, and were said when it was put away)' % (tag, waited), not told and not unsaid and not lost, [told[:3], unsaid[:3], lost[:2]])
    w.check('%s: the line a guest types in stands on the screen and on nothing' % tag, not boxed, boxed[:3])


def walk(S, phone):
    S = sizes_of(S, phone)
    if not S: return
    w = town(S[0], phone)
    for size in S:
        resize(w.guest, size); w.run(4); tag = '%dx%d%s' % (size + (' phone' if phone else '',))
        pages(w, size, tag); foot(w, size, tag)
    done(w)


if __name__ == '__main__':
    walk(N.DESKS, False)
    walk(N.PHONES, True)
    for e in errs[:10]: print('   ' + e[:400])
    print('errors on the page: %d   checks that failed: %d' % (len(errs), bad))
    sys.exit(1 if errs or bad else 0)
