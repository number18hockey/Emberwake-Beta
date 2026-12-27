# PLAY TOGETHER that says when it can't connect (9.10), by clicks alone, with ?together=1 on the address (BALANCE_CONFIG
# .together.hearth keeps it put away otherwise).
# Part 1, a network where no message board answers (six boards on ports nothing listens on): within 15 s the panel says so
# in one line, "Can't reach any message board from this network: co-op won't work here.", with TRY AGAIN beside it; the
# code is grey and has no COPY; no two lines drawn on the panel overlap; the page holds no lock to stay awake. The boards
# are then dialed again only once in five minutes while the panel is open (the page's clock is moved on to see it), at
# once on TRY AGAIN, and not at all once the panel is shut: shut before any board answered, hosting stops.
# Part 2, a board that answers (tests/helpers/broker.py): Ready, the code gold with COPY, STOP HOSTING, the lock held.
# Shut the panel and the town stays open, the HUD saying OPEN TO FRIENDS under the map; a press on that opens PLAY
# TOGETHER, whose STOP HOSTING clears both; opened again, the same code; QUIT TO TITLE clears both too.
import json, os, sys, time
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(HERE, 'helpers'))
from hearth import Town, HEARTH_URL, ON_TITLE, IN_PLAY
from broker import Broker
from where import shot

Q = ('&' if '?' in HEARTH_URL else '?') + 'together=1'
DEAD = ['ws://127.0.0.1:%d/mqtt' % (18891 + i) for i in range(6)]   # (nothing listens there: each is refused at once)
PORT = 18847
CANT = "Can't reach any message board from this network: co-op won't work here."
READY = 'Ready. Anyone with this code can come in, up to 3 friends at a time.'
# before the page's own code: where its boards are, a count of every WebSocket it makes, and a clock the test can move on
# (performance.now, which the boards' waits are timed by)
WATCH = """(() => { window.EW_BROKERS = %s; const W = window.WebSocket; window.EW_WS = [];
  window.WebSocket = function (u, p) { window.EW_WS.push(String(u)); return new W(u, p); };
  window.WebSocket.prototype = W.prototype; for (const k of ['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED']) window.WebSocket[k] = W[k];
  const pn = performance.now.bind(performance); window.EW_SKEW = 0; performance.now = () => pn() + window.EW_SKEW; })();"""
TAGS = "(() => { render(1); render(1); const r = cv.getBoundingClientRect(), k = r.width / cv.width; return HITS.filter(h => h.tag).map(h => [h.tag, Math.round(r.left + (h.x + h.w / 2) * VS.ui * k), Math.round(r.top + (h.y + h.h / 2) * VS.ui * k)]); })()"
# every word drawn in a frame, [words, x, y, colour, scale, how, width], and PLAY TOGETHER's card where it stands
DRAWN = """(() => { const fs = { drawText, textS, textO }, P = pcard, out = { t: [], card: null };
  for (const k in fs) window[k] = function (c, s, x, y, col, sc) { out.t.push([String(s), x, y, col || '#fff', sc || 1, k]); return fs[k].apply(this, arguments); };
  window.pcard = function (c, id) { const K = P.apply(this, arguments); if (id === 'coop') out.card = [K.x, K.y, K.w, K.h]; return K; };
  try { render(1); } finally { for (const k in fs) window[k] = fs[k]; window.pcard = P; }
  out.t = out.t.map(q => q.concat([textW(q[0]) * q[4]])); return out; })()"""

t = Town()   # (the checks are counted here; each part is played in a browser of its own, below)
said_ws = []   # (what the console says of the boards: a refused WebSocket is said there)


def page(boards):
    ctx = t.b.new_context(viewport={'width': 1280, 'height': 720})
    ctx.add_init_script(WATCH % json.dumps(boards))
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: t.errs.append('PAGEERROR ' + str(e)))
    pg.on('console', lambda m: (said_ws.append(m.text) if 'WebSocket' in m.text else t.errs.append('CONSOLE ' + m.text)) if m.type == 'error' else None)
    pg.goto(HEARTH_URL + Q)
    pg.wait_for_function(ON_TITLE, timeout=60000)
    return pg


def tags(pg, name):
    return [q for q in pg.evaluate(TAGS) if q[0] == name]


def click(pg, name):
    at = tags(pg, name)
    if not at:
        return False
    pg.mouse.click(at[-1][1], at[-1][2]); pg.evaluate("render(1); render(1)")
    return True


def town(pg):
    steps = [click(pg, 'btn:NEW TOWN'), pg.evaluate("G.state") == 'create', click(pg, 'btn:FORGE WORLD')]
    pg.wait_for_function(IN_PLAY, timeout=60000)
    return all(steps)


def menu(pg):
    """Escape, for the pause menu. An Escape within hold.esc ms of the real clock after a page was shut (by Escape, or by
    a press on one of its buttons) opens no menu: the game takes it for a stray second press (83-holds.js). So the game
    draws first (it is a frame of its own that notices a page shut by a press), and the key waits until that time has
    passed by the game's own clock. A wait of .6 s by this test's clock was the same 600 ms, less whatever the page was
    late by: with three tests running at once the menu now and then never opened."""
    pg.evaluate("new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")
    pg.wait_for_function("!hEscStray()", timeout=10000)
    pg.keyboard.press('Escape'); pg.wait_for_function("UI.open === 'pause'", timeout=10000)


def together(pg):
    """The pause menu (Escape), and its PLAY TOGETHER."""
    menu(pg)
    return click(pg, 'btn:PLAY TOGETHER') and pg.evaluate("UI.open") == 'coop'


def words(d):
    return ' '.join(q[0] for q in d['t'])


def overlaps(d):
    """Pairs of words drawn on PLAY TOGETHER's card that lie across each other."""
    if not d['card']:
        return ['no card']
    x0, y0, w0, h0 = d['card']; seen = set(); L = []
    for q in d['t']:
        if not q[0].strip() or not (x0 <= q[1] < x0 + w0 and y0 <= q[2] < y0 + h0) or (q[0], q[1], q[2]) in seen:
            continue
        seen.add((q[0], q[1], q[2])); L.append(q)
    bad = []
    for i in range(len(L)):
        for j in range(i + 1, len(L)):
            a, b = L[i], L[j]
            if a[1] < b[1] + b[6] and b[1] < a[1] + a[6] and a[2] < b[2] + 7 * b[4] and b[2] < a[2] + 7 * a[4]:
                bad.append([a[0], b[0]])
    return bad


def wait_words(pg, s, most):
    t0 = time.time()
    while time.time() - t0 < most:
        d = pg.evaluate(DRAWN)
        if s in words(d):
            return time.time() - t0, d
        time.sleep(.4)
    return None, pg.evaluate(DRAWN)


n = lambda pg: pg.evaluate("EW_WS.length")

# ---------------- part 1: no message board answers ----------------
pg = page(DEAD)
ok = town(pg)
t.check('a town begun from the title by clicks; no message board is dialed before PLAY TOGETHER is opened', ok and n(pg) == 0, n(pg))
ok = together(pg)
el, d = wait_words(pg, CANT, 16)
code = pg.evaluate("COOP.gcode"); spaced = ' '.join(code)
t.check('PLAY TOGETHER opened from the pause menu: within 15 s one line says co-op can\'t connect from here, TRY AGAIN beside it',
        ok and el is not None and el <= 15 and bool(tags(pg, 'btn:TRY AGAIN')), [ok, el, words(d)[-400:]])
old = [s for s in ('Getting ready...', 'Message boards reached', 'Friends need this same version', "Can't reach the internet") if s in words(d)]
t.check('...and that is the only line of how it is going (the boards reached, the version wanted and Getting ready are not stacked under it)', not old, old)
t.check('no two lines drawn on the panel lie across each other', not overlaps(d), overlaps(d))
col = [q[3] for q in d['t'] if q[0] == spaced and q[5] == 'textO']
t.check('the code is grey, and has no COPY, while no board answers', len(code) == 10 and col and all(c == '#6a6485' for c in col) and not tags(pg, 'btn:COPY'), [code, col])
t.check('the page holds no lock to stay awake while nothing answers', pg.evaluate("AWAKE.on") is False)
pg.mouse.move(5, 5); pg.evaluate("render(1)"); pg.screenshot(path=shot('hearth_together_cant.png'))

n1 = n(pg)
pg.evaluate("EW_SKEW += 120000"); time.sleep(2.5); n2 = n(pg)
t.check('two minutes on (the page\'s clock moved on), the panel still open: no board is dialed again', n2 == n1, [n1, n2])
# (every board done with its last try first: a board still being tried, as a browser slows a refused one, is not dialed
# over it)
pg.wait_for_function("SIG.conns.length === 6 && SIG.conns.every(C => C.closed)", timeout=20000)
pg.evaluate("EW_SKEW += 185000"); time.sleep(2.5); n3 = n(pg); time.sleep(2); n3b = n(pg)
t.check('at five minutes the six are dialed once more, and then left again', n3 == n1 + 6 and n3b == n3, [n1, n3, n3b])
steps = [click(pg, 'btn:TRY AGAIN')]; n4 = n(pg); d = pg.evaluate(DRAWN)
pg.evaluate("EW_SKEW += 11000")
el, d2 = wait_words(pg, CANT, 4); n5 = n(pg)
t.check('TRY AGAIN dials all six at once (Getting ready... again); nothing answering, the line comes back and they are left', all(steps) and n4 == n3b + 6 and 'Getting ready...' in words(d) and el is not None and n5 == n4, [steps, n3b, n4, n5, el])
w0 = len(said_ws)
pg.keyboard.press('Escape'); time.sleep(.6)
st = pg.evaluate("[UI.open, SIG.code, COOP.gcode, AWAKE.on]")
d = pg.evaluate(DRAWN)
t.check('PLAY TOGETHER shut before any board answered: hosting stops (no code open), and no mark on the HUD', st == [None, '', '', False] and 'OPEN TO FRIENDS' not in words(d) and not tags(pg, 'btn:open to friends'), [st, w0])
pg.evaluate("EW_SKEW += 300000"); time.sleep(3); n6 = n(pg)
t.check('five minutes on: no board is dialed again, and the console says nothing more of them', n6 == n5 and len(said_ws) == w0, [n5, n6, w0, len(said_ws)])
pg.context.close()

# ---------------- part 2: a board that answers ----------------
Broker(PORT).start()
pg = page(['ws://127.0.0.1:%d/mqtt' % PORT])
ok = town(pg) and together(pg)
el, d = wait_words(pg, READY, 12)
code = pg.evaluate("COOP.gcode"); spaced = ' '.join(code)
col = [q[3] for q in d['t'] if q[0] == spaced and q[5] == 'textO']
t.check('with a board that answers: Ready, the code gold with COPY, and STOP HOSTING at the line\'s end',
        ok and el is not None and len(code) == 10 and col and all(c == '#ffd35a' for c in col) and bool(tags(pg, 'btn:COPY')) and bool(tags(pg, 'btn:STOP HOSTING')), [ok, el, code, col])
t.check('...one line of how it is going, nothing lying across another, and the lock held while the board answers', CANT not in words(d) and 'Getting ready...' not in words(d) and not overlaps(d) and pg.evaluate("AWAKE.on") is True, [overlaps(d), pg.evaluate("AWAKE.on")])
pg.mouse.move(5, 5); pg.evaluate("render(1)"); pg.screenshot(path=shot('hearth_together_ready.png'))
pg.keyboard.press('Escape'); time.sleep(.6)
d = pg.evaluate(DRAWN)
st = pg.evaluate("[UI.open, SIG.code, COOP.gcode]")
t.check('PLAY TOGETHER shut: the town stays open, and the HUD says OPEN TO FRIENDS under the map (the code itself is kept on the card)', st == [None, code, code] and 'OPEN TO FRIENDS' in words(d) and code not in words(d) and bool(tags(pg, 'btn:open to friends')), [st, [q[0] for q in d['t'] if 'OPEN' in q[0]]])
pg.mouse.move(5, 5); pg.evaluate("render(1)"); pg.screenshot(path=shot('hearth_open_to_friends.png'))
steps = [click(pg, 'btn:open to friends'), pg.evaluate("UI.open") == 'coop']
steps += [click(pg, 'btn:STOP HOSTING')]; time.sleep(.6)
st = pg.evaluate("[UI.open, SIG.code, COOP.gcode, AWAKE.on]"); d = pg.evaluate(DRAWN)
t.check('a press on the mark opens PLAY TOGETHER; STOP HOSTING there shuts it, puts the code away, takes the mark off the HUD and lets the lock go',
        all(steps) and st == [None, '', '', False] and 'OPEN TO FRIENDS' not in words(d) and not tags(pg, 'btn:open to friends'), [steps, st])
ok = together(pg)
el, d = wait_words(pg, READY, 12)
t.check('PLAY TOGETHER opened again: open again, with the same code (the town keeps it)', ok and el is not None and pg.evaluate("COOP.gcode") == code, [ok, el, pg.evaluate("COOP.gcode"), code])
pg.keyboard.press('Escape'); time.sleep(.6)
seen = 'OPEN TO FRIENDS' in words(pg.evaluate(DRAWN))
menu(pg)
steps = [seen, click(pg, 'btn:QUIT TO TITLE')]
pg.wait_for_function(ON_TITLE, timeout=60000); time.sleep(.6)
st = pg.evaluate("[SIG.code, COOP.gcode, AWAKE.on]")
t.check('shut again, the mark is back; QUIT TO TITLE clears both: no code open, and no lock', all(steps) and st == ['', '', False], [steps, st])
pg.context.close()
t.done()
