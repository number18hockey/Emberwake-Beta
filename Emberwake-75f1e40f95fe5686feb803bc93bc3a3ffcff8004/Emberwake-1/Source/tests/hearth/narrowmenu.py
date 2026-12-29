"""The pages no thin-window walk had opened. In the town: the menu and each of its tabs, the settings and the manual by the
corner map, and the end of a life (with lives to spare, and in a hardcore world). On the home page: the page itself, the
forge of a new town, the towns kept, and the settings. tests/hearth/narrow.py, narrowlate.py, narrowpages.py,
narrowfriends.py and narrowguest.py walk the town on foot and its own pages (the book, the realm, the war table, the map,
the road, the cards); these pages they never open, and each was only ever looked at in the ordinary window.

At six desk windows and six phones, and in the ordinary window, for each page: it is the page that is up; every word,
plate and button of it is on the screen; nothing lies on anything; no sentence stops short; and no heading is cut to dots.
(The menu's heading was: it read 'THE WORLD HELD..', in a low window and on a phone held sideways because the day beside it
kept room for words it did not say, and in a wide one whenever the day with its season just fitted the room kept for it.)
The menu's head is looked at by day and by night in each of the four seasons, dry and in rain: the heading is whole,
and the day is there, with as much after it as there is room for and nothing cut. (It names no hour: the light does.)

On the home page's settings, what the line under the card says of each setting is said whole, under the card and on the
screen. (It was one line cut to the screen's width: what TOWN MARKS does was cut to dots in every window, and on a phone
held upright six of the eight were.) And a town's row among the towns kept says its day and how far it has come, and when
it was last played, each whole. (A town far along had 'last..' for the last of them, in every window.)

And on a phone the end of a life is shut by its own buttons alone, as at a desk, where no key and no press outside it
shuts it: the phone's own CLOSE is not there. (It was, and a press on it put the page away for one moment and no more.)

    python3 tests/hearth/narrowmenu.py [desks] [phones] [640x900] ...   (the desk windows, the phones, or some sizes; with none named, all of them)"""
import sys, os, json, re
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'helpers')); sys.path.insert(0, HERE)
want = sys.argv[1:]; sys.argv = sys.argv[:1]   # (narrow.py takes the command line for its own when it is taken in)
from hearth import Town, GROWN
import tidy as T          # (the town far along, and the checker)
import narrow as N        # (the sizes)

SIZES = [p for p in want if 'x' in p]
bad, errs = 0, []

# ---------------- the pages, and the way to each ----------------
# in the town. (The end of a life as the game leaves it: the day it came on, and whether the world went with it. The page
# is put up as it stands, with nothing fallen: a fall for real is the phone's part below)
def MENU(tab):
    """The menu, at one of its tabs: opened if it is not open (and then waited for: its cards come up over a fifth of a
    second, faint at first, and the checker does not read faint words), and the tab turned to."""
    def go(t):
        was = t.js("(() => { const was = UI.open === 'pause'; if (!was) { if (UI.open) closeUI(); toggleUI('pause'); } PANEL.tab = %s; return was; })()" % json.dumps(tab))
        return t.js("UI.open === 'pause' && pauseTabs(WORLD.arena).includes(%s)" % json.dumps(tab))
    return go


TOWN_PAGES = [
    ('the menu, SETTINGS', MENU('SETTINGS'), "UI.open === 'pause' && PANEL.tab === 'SETTINGS'"),
    ('the menu, TOUCH', MENU('TOUCH'), "UI.open === 'pause' && PANEL.tab === 'TOUCH'"),
    ('the menu, THIS WORLD', MENU('THIS WORLD'), "UI.open === 'pause' && PANEL.tab === 'THIS WORLD'"),
    ('the settings by the map', "hCalmShow('hset'); 1", "UI.open === 'hset'"),
    ('the manual', "hCalmShow('hman'); 1", "UI.open === 'hman'"),
    ('the end of a life', "closeUI(); HCALM.dead = { day: hTownDay(), hard: false }; UI.open = 'hdead'; 1", "UI.open === 'hdead'"),
    ('the end of a life, hardcore', "closeUI(); HCALM.dead = { day: hTownDay(), hard: true }; UI.open = 'hdead'; 1", "UI.open === 'hdead'"),
]
AWAY = "closeUI(); HCALM.dead = null; 0"
# (rain, so that the day beside the menu's heading says all it ever says: 'DAY 1 - EMBERFALL - RAIN'; and clear skies)
RAIN, CLEAR = "HWX.k = 'rain'; HWX.amt = 1; 0", "HWX.k = 'clear'; HWX.amt = 0; 0"   # (9.1: the Hearth's own sky, 65-weather.js; it was the old game's unseen weather)
# the menu's head: what its cards' headings say, and the day written on the menu (not the one in the bar over the town)
HEAD = """(() => { const C = __K.cards.filter(k => k.id === 'pause'), on = t => C.some(k => t.q[0] >= k.q[0] && t.q[0] + t.q[2] <= k.q[0] + k.q[2] && t.q[1] >= k.q[1] && t.q[1] + t.q[3] <= k.q[1] + k.q[3]);
  return { heads: [...new Set(C.flatMap(k => k.fit))], day: [...new Set(__T.T.filter(t => on(t) && /^DAY \\d/.test(t.s)).map(t => t.s))], yl: hYearLine() }; })()"""


HOURS = [(.1, 'MORNING'), (.8, 'NIGHT')]   # (the clock, and its word, 16-hearth/8-panels.js hHourWord: the menu names no hour)


def seasons(t):
    """The menu's head in each season of the year, by day and by night, dry and in rain: gives what is wrong, and how many
    times it was looked at."""
    was = t.js("[G.days, G.clock]"); found, n = [], 0; MENU('SETTINGS')(t); stand(t)
    for k in range(4):
        for clock, word in HOURS:
            for wet in (RAIN, CLEAR):
                t.js("G.days = %d * SEASON_DAYS + .2; G.clock = %s; 0" % (k, clock)); t.js(wet); t.js("__K.cards.length = 0; 0"); t.js("__tidy()"); h = t.js(HEAD); n += 1
                if word in h['yl'] or not re.match(r'DAY \d+ - [A-Z]', h['yl']) or h['yl'].endswith(' - RAIN') != (wet == RAIN): found.append(['the day as the test set it', h['yl']])
                if not any(s.endswith('THE WORLD HELD STILL') for s in h['heads']) or any(s.endswith('..') for s in h['heads'] + h['day']) or len(h['day']) != 1 or not h['yl'].startswith(h['day'][0]): found.append([h['yl'], h['heads'], h['day']])
    t.js("G.days = %s; G.clock = %s; 0" % (json.dumps(was[0]), json.dumps(was[1]))); t.js(RAIN)
    return found, n
DESKS = N.DESKS + [(1280, 720)]   # (and the ordinary window: what was cut in a town's row and under the settings was cut there too)
# on the home page: the button that leads to each, and the state it is
HOME_PAGES = [('the home page', None, 'title'), ('the forge of a new town', 'NEW TOWN', 'create'), ('the towns kept', 'YOUR TOWNS', 'worlds'), ('the settings', 'SETTINGS', 'settings')]

# the cards of the menu kit (10-interface/4-menu-kit.js kcard): a card's heading is drawn once, into a picture that is kept,
# so the checker, which reads what is written on the screen itself, never sees it. Here each card of a frame is kept: where
# it stands, and every line that was fitted to its room while it was drawn (its heading, and what stands at the right of it)
CARDS = """(() => { if (window.__K) return 0; const K = window.__K = { cards: [], cur: null, n: 0 }, k0 = window.kcard, f0 = window.fitText;
  window.kcard = function (...a) { const card = { id: a[5], q: [a[1], a[2], a[3], a[4]], fit: [] }; K.cards.push(card); K.cur = card; K.n++; try { return k0.apply(this, a); } finally { K.n--; } };
  window.fitText = function (...a) { const s = f0.apply(this, a); if (K.n && K.cur) K.cur.fit.push(String(s)); return s; }; return 1; })()"""
# what is wrong with the page that is up, by the frame the checker last drew: words, plates and buttons not wholly on the
# screen (a button may stand a dot over its edge: the top bar's do), words cut to dots, and a card's heading cut to dots
OFF = """(() => { const uw = VS.uw, uh = VS.uh, out = (q, m) => q[0] < -m || q[1] < -m || q[0] + q[2] > uw + m || q[1] + q[3] > uh + m, L = [], seen = new Set();
  for (const t of __T.T) { if (out(t.q, .5)) L.push(['words off the screen', t.s.slice(0, 50), t.q.map(Math.round)]); if (/\\.\\.$/.test(t.s)) L.push(['words cut to dots', t.s.slice(0, 50)]); }
  for (const p of __T.P) if (out(p.q, .5)) L.push(['a plate off the screen', p.st, p.q.map(Math.round)]);
  for (const h of HITS) if (h.tag && out([h.x, h.y, h.w, h.h], 1.5)) L.push(['a button off the screen', h.tag, [h.x, h.y, h.w, h.h].map(Math.round)]);
  for (const k of __K.cards) { if (out(k.q, .5) && !seen.has('q' + k.q)) { seen.add('q' + k.q); L.push(['a card off the screen', k.id, k.q.map(Math.round)]); } for (const s of k.fit) if (/\\.\\.$/.test(s) && !seen.has(s)) { seen.add(s); L.push(['a heading cut to dots', k.id, s]); } }
  return L; })()"""
# the line under the card of a home page: what the kit means to say, the lowest card's foot, and the words written under it
SAID = """(() => { const low = Math.max(0, ...__K.cards.map(k => k.q[1] + k.q[3])), uw = VS.uw, uh = VS.uh;
  const L = __T.T.filter(t => t.q[1] >= low - .5).sort((a, b) => a.q[1] - b.q[1]);
  return { want: kitSaid(), got: L.map(t => t.s).join(' '), n: L.length, low: Math.round(low), off: L.filter(t => t.q[0] < -.5 || t.q[0] + t.q[2] > uw + .5 || t.q[1] + t.q[3] > uh + .5).map(t => [t.s.slice(0, 30), t.q.map(Math.round)]) }; })()"""


def stand(t):
    """Wait until the cards of the page that is up stand: a card of the menu kit comes up over a fifth of a second, counted
    from the first frame that draws it, faint at first and a little low; and the checker does not read faint words."""
    for i in range(8):
        t.look()
        if t.js("performance.now() - KIT.enter.t0") > 320: return True
        t.pg.wait_for_timeout(110)
    return False


def look(t):
    """The page that is up, looked at once its cards stand: what lies on what, what stops short, and what is off the
    screen or cut to dots."""
    if not stand(t): return [['the cards of the page never stood']]
    t.js("__K.cards.length = 0; 0")
    return t.js("__tidy()") + [['half a sentence'] + q for q in t.js("__tidyBits()")] + [['a sentence cut off'] + q for q in t.js("__tidyCut()")] + t.js(OFF)


def said(t, phone):
    """On the home page's settings: the pointer in each setting in turn (a finger leaves it where it pressed; here it is
    put there without the press, which would change the setting), and what the line under the card says of it: whole, under
    the card, on the screen, and on nothing. Gives what is wrong, and how many settings were asked."""
    found, n = [], 0
    for name, x, y in [q for q in t.tags() if q[0].startswith('btn:') and q[0] != 'btn:BACK']:
        t.pg.mouse.move(x, y); stand(t); t.js("__K.cards.length = 0; 0"); o = t.js("__tidy()"); s = t.js(SAID); n += 1
        if not s['want']:
            if not name.startswith(('btn:SOUND', 'btn:VOLUME', 'btn:TEXT AND UI SIZE')): found.append([name, 'nothing to say of it'])   # (those three show what they do as they are pressed)
            continue
        if s['got'] != s['want'] or s['off'] or o: found.append([name, 'said: ' + s['got'][-60:], 'for: ' + s['want'][-40:], s['off'][:1], o[:1]])
    t.pg.mouse.move(2, 2)
    return found, n


def sizes_of(S, phone):
    part = 'phones' if phone else 'desks'
    return [s for s in S if (not SIZES and (part in want or not any(p in want for p in ('desks', 'phones')))) or '%dx%d' % s in SIZES]


def fall(t, tag):
    """On a phone, a fall for real: the page of it has its own buttons and no CLOSE of the phone's, and a finger where
    that button stands on any other page does not put it away."""
    PILL = "(() => { const el = document.getElementById('mobileClose'), b = el.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, b.width, getComputedStyle(el).display]; })()"
    t.js("hCalmShow('hset'); 0"); t.look(); at = t.js(PILL); t.js(AWAY); t.look()   # (where the phone's CLOSE stands with a page open)
    t.js("window.AUTOWAKE = 0; (() => { const u = HU.cmd; u.inv = 0; u.hp = 0; hCmdFall(u); })(); 0"); t.until("UI.open === 'hdead'", 900, 10); t.look()
    tg = [q[0] for q in t.tags()]; pill = t.js(PILL)
    t.pg.touchscreen.tap(at[0], at[1]); t.pg.evaluate("render(1); render(1)"); after = t.js("UI.open")
    t.check("%s: you fall, and the page of it is up with WAKE UP and EXIT; the phone's own CLOSE, which stands by every other page, is not there, and a finger where it stands does not put the page away" % tag,
            at[2] > 0 and at[3] != 'none' and 'btn:wake up' in tg and 'btn:exit' in tg and (pill[2] == 0 or pill[3] == 'none') and after == 'hdead', [at, tg, pill, after])
    ok = t.tap('wake up'); t.step(2); t.look(); st = t.js("[UI.open, HU.cmd.hp > 0]")
    t.check('%s: WAKE UP puts it away, and you are on your feet' % tag, ok and st == [None, True], [ok, st])


def walk(S, phone):
    global bad, errs
    S = sizes_of(S, phone)
    if not S: return
    t = Town(size=S[0], phone=phone, plans=False, quests=False); t.bad += bad; t.errs[:0] = errs
    t.js(GROWN); t.wake(); t.js(T.LATE); t.js("HU.cmd.x = HU.cmd.px = hMid(); HU.cmd.y = HU.cmd.py = HPLAN.fire + 40; 0"); t.step(40); t.js(T.TIDY); t.js(CARDS)
    t.js("HS.nextRaid = 1e12; HS.come = 1e12; 0"); tabs = t.js("pauseTabs(WORLD.arena)")
    t.check('a town far along%s, and its menu has the tabs SETTINGS and THIS WORLD%s' % (' on a phone' if phone else '', ', and TOUCH' if phone else ''), 'SETTINGS' in tabs and 'THIS WORLD' in tabs and ('TOUCH' in tabs) == bool(phone), tabs)
    for size in S:
        t.resize(*size); t.step(3); tag = '%dx%d%s' % (size + (' phone' if phone else '',)); found, n = [], 0
        t.js(RAIN); yl = t.js("hYearLine()")
        if not yl.endswith(' - RAIN'): found.append(['the day in rain', yl])
        for name, go, up in TOWN_PAGES:
            if 'TOUCH' in name and not phone: continue
            n += 1; ok = go(t) if callable(go) else t.js(go); o = look(t)
            if not ok or not t.js(up): found.append([name, 'the page asked for is not the one that is up'])
            found += [[name] + q for q in o]
        sn = seasons(t)
        t.js(AWAY); t.js(CLEAR); t.look()
        t.check('%s: the menu and each of its tabs, the settings by the map, the manual and the end of a life (%d pages): every word and button on the screen, nothing on anything else, no sentence short and no heading cut to dots' % (tag, n), n >= 6 and not found, found[:4])
        t.check("%s: in every season, by day and by night, dry and in rain (%d looks), the menu's heading is whole, and the day stands by it with nothing cut and no hour named" % (tag, sn[1]), sn[1] == 16 and not sn[0], [len(sn[0])] + sn[0][:2])
    if phone: t.resize(*S[0]); t.step(3); fall(t, '%dx%d phone' % S[0])
    # the home page, with a town kept: the page, and each page it leads to
    t.js("G.dirty = true; saveWorld(true)"); t.pg.wait_for_timeout(600); t.js("quitToTitle()"); t.pg.wait_for_function("G.state === 'title'", timeout=20000); t.look()
    for size in S:
        t.resize(*size); t.pg.wait_for_timeout(150); tag = '%dx%d%s' % (size + (' phone' if phone else '',)); found, n, row, sd = [], 0, None, ([], 0)
        for name, btn, st in HOME_PAGES:
            n += 1; t.js("G.state = 'title'; HCALM.ask = ''; HCALM.ctl = 0; HCALM.man = 0; SAVE.list.forEach(m => { m.savedAt = Date.now(); }); 0"); t.look()   # (the town as saved a moment ago: 'last played just now')
            if btn and not (t.tap(btn) if phone else t.press(btn)): found.append([name, 'no button %s on the home page' % btn]); continue
            t.pg.mouse.move(2, 2); o = look(t)   # (the pointer away from where it pressed, so that nothing is said yet)
            if t.js("G.state") != st: found.append([name, 'the page asked for is not the one that is up', t.js("G.state")])
            found += [[name] + q for q in o]
            if st == 'worlds': row = t.js("[menuMode() === 'narrow', __T.T.map(t => t.s).filter(s => /^day \\d|last played|HEARTHKEEPER/.test(s))]")
            if st == 'settings': sd = said(t, phone)
        t.js("G.state = 'title'; 0"); t.look()
        t.check('%s: the home page, the forge of a new town, the towns kept and the settings: every word and button on the screen, nothing on anything else, and nothing cut to dots' % tag, n == 4 and not found, found[:4])
        # (a thin window's row has the way of play and the day, and no more: so it was, and is. A wide one's has all of it)
        w = ' | '.join(row[1]) if row else ''
        t.check("%s: the town's row among the towns kept says its day%s" % (tag, '' if row and row[0] else ', how far it has come and its fire, and when it was last played, each whole'),
                bool(row) and '..' not in w and 'day ' in w and (row[0] or ('citadel' in w and 'fire: ' in w and 'last played just now' in w)), row)
        t.check('%s: in the settings, what the line under the card says of each setting (%d of them) is said whole, under the card and on the screen' % (tag, sd[1]), sd[1] >= 7 and not sd[0], sd[0][:3])
    bad, errs = t.bad, t.errs[:]; t.b.close(); t.pw.stop()


if __name__ == '__main__':
    walk(DESKS, False)
    walk(N.PHONES, True)
    for e in errs[:10]: print(e[:400])
    print('errors on the page: %d   checks that failed: %d' % (len(errs), bad))
    sys.exit(1 if errs or bad else 0)
