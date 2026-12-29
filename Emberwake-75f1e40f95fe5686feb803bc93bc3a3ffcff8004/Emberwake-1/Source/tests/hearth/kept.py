# The town is kept by every member who came in with its code (16-hearth/99-members.js), and nobody's game is the one it
# must run on. Two games, each with its own frame loop and its own saves, joined by the town's code through a message
# board on this machine (tests/helpers/broker.py), played through in one go:
#   a friend comes in by the code, and from then on the town is one its members keep;
#   the game the town ran on leaves: the friend stands in the town at once, in their own copy, open under the same code;
#   whoever left comes back in by the code, into the friend's game now, with their own pack and salves;
#   with nobody in the town, the code typed into JOIN A FRIEND opens your own copy of it;
#   two games with the town open at once: the one less far on gives way, and comes into the other;
#   someone let into a town less far on than their own copy opens theirs instead, and the other comes over;
#   with three in the town, the game it ran on leaves: the first of the others stands in it at once and the third comes
#   in there by itself; and when that game's page is simply shut, the two who are left find each other in one game.
# (The same rules one by one, on a wire worked by hand: tests/hearth/members.py copy.)
import os, sys, time
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(HERE, 'helpers'))
from playwright.sync_api import sync_playwright
from where import HEARTH_URL, CHROME
from hearth import open_town, CLEAR_SKIES, NO_FOX
from broker import Broker

PORT = 18849
IN_TOWN = "COOP.joined && WORLD.hearth === 1 && G.state === 'play' && HCO.in === 1"
IN_OWN = "G.state === 'play' && WORLD.hearth === 1 && !WORLD.guest && !netGuest() && !!HS && !!HU.cmd"
OPEN = "SIG.role === 'host' && SIG.mode === 'world' && sigReady()"
MINE = "SAVE.list.find(m => m.hearth)"
bad = 0
errs = []


def check(label, ok, detail=''):
    global bad
    print(('ok      ' if ok else 'FAILED  ') + label + ((' :: ' + str(detail)[:500]) if detail != '' else ''), flush=True)
    if not ok:
        bad += 1


def wait(p, expr, most=30000):
    try:
        p.wait_for_function(expr, timeout=most)
        return True
    except Exception:
        return False


Broker(PORT).start()
pw = sync_playwright().start()
b = pw.chromium.launch(**CHROME)


def page(who):
    ctx = b.new_context(viewport={'width': 1280, 'height': 720})
    ctx.add_init_script("window.EW_BROKERS = ['ws://127.0.0.1:%d/mqtt'];" % PORT)
    p = ctx.new_page()
    p.on('pageerror', lambda e: errs.append(who + ' PAGEERROR ' + str(e)))
    p.on('console', lambda m: errs.append(who + ' CONSOLE ' + m.type + ' ' + m.text) if 'favicon' not in m.text and (m.type == 'error' or (m.type == 'warning' and m.text.startswith(('coop', 'relay', 'members', 'sig')))) else None)
    p.goto(HEARTH_URL)
    p.wait_for_function("typeof G !== 'undefined' && typeof ONLINE !== 'undefined' && ['title', 'accounts', 'play'].includes(G.state)", timeout=60000)
    p.evaluate("n => { FORM.nick = n; G.nick = n; }", who)
    return p


def join(p, code):
    """The code, as JOIN A FRIEND takes it."""
    p.evaluate("c => { G.state = 'join'; sigJoin(c); }", code)


def calm(p):
    # (and nobody's load goes into the store, in this town or the next: they stand by the fire, and the packs are looked at)
    p.evaluate("(() => { HS.nextRaid = 1e9; HS.told.night1 = 2; hBank = () => false; return 1; })()")
    p.evaluate(CLEAR_SKIES); p.evaluate(NO_FOX)


# ---------------- a town, opened to friends; a friend comes in by its code ----------------
A = page('ANNA')
open_town(A)
calm(A)
wid = A.evaluate("WORLD.id")
A.evaluate("UI.open = 'coop'; sigHost('world'); 0")
ok = wait(A, OPEN, 20000)
code = A.evaluate("SIG.code")
A.evaluate("UI.open = null; 0")
check('a town opened to friends has a code of ten; it is not yet a town its members keep', ok and len(code) == 10 and A.evaluate("WORLD.sh | 0") == 0, [ok, code])
B = page('BEN')
join(B, code)
ok = wait(B, IN_TOWN, 60000) and wait(B, "HMEM.mb.length === 2 && !!HMEM.hk", 20000) and wait(A, "WORLD.sh === 1", 10000)
mids = [A.evaluate("coopMid()"), B.evaluate("coopMid()")]
a = [A.evaluate("hMemList().map(q => q[0])"), B.evaluate("[HMEM.hk, HMEM.mk, hMemKeeps()]")]
check('a friend comes in by the code: each is a member by their own browser\'s key, the town is from now on one its members keep, and the friend\'s game is to keep it',
      ok and a == [mids, [mids[0], mids[1], True]], [ok, a, mids])
A.evaluate("(() => { HS.stock.stone = 77; for (const r of HRES) HS.pack[r] = 0; HS.pack.food = 5; HS.gear.salve = 6; hDirty(); return 1; })()")
B.evaluate("(() => { for (const r of HRES) HS.pack[r] = 0; HS.pack.wood = 7; hBank = () => false; return 1; })()")
ok = wait(B, "HS.stock.stone === 77", 15000)

# ---------------- the game the town ran on leaves ----------------
t0 = time.time()
A.evaluate("quitToTitle(); 0")
ok = ok and wait(B, IN_OWN, 60000)
dt = time.time() - t0
ok2 = wait(B, OPEN + " && SIG.code === '%s'" % code, 20000)
a = B.evaluate("[WORLD.id, WORLD.sh, WORLD.gcode, HS.stock.stone, HS.pack.wood | 0, COOP.err]")
check('the game the town ran on leaves: the friend stands in the town at once, in their own copy of it (its store as it was, their pack their own)',
      ok and a == [wid, 1, code, 77, 7, ''] and dt < 15, [ok, a, round(dt, 1)])
check('... and it is open under the same code, by itself', ok2, B.evaluate("[SIG.role, SIG.code, sigReady()]"))
calm(B)

# ---------------- whoever left comes back in by the code ----------------
join(A, code)
ok = wait(A, IN_TOWN, 60000) and wait(A, "HMEM.mb.length === 2 && !!HMEM.hk", 20000)
wait(A, "HS.stock.stone === %d" % B.evaluate("HS.stock.stone"), 10000)
a = A.evaluate("[WORLD.id, netGuest(), HMEM.hk, HS.pack.food | 0, HS.gear.salve, HS.stock.stone]")
check('whoever left comes back in by the code, into the friend\'s game now, a member as before, with their own pack and salves as they left them',
      ok and a == [wid, True, mids[1], 5, 6, B.evaluate("HS.stock.stone")] and B.evaluate("hCoPeers().length") == 1, [ok, a])
A.evaluate("guestSave(); 0")
a = A.evaluate("(() => { const m = %s, d = JSON.parse(LS.get(profileKey('w.' + m.id))); return [SAVE.list.filter(q => q.hearth).length, m.id, m.sh, m.gcode, d.town.pack.food | 0, d.town.stock.stone]; })()" % MINE)
check('... and their own save of the town is now the town as it stands there, with what is theirs in it', a == [1, wid, 1, code, 5, B.evaluate("HS.stock.stone")], a)

# ---------------- nobody in the town: the code opens your own copy ----------------
A.evaluate("quitToTitle(); 0")
wait(B, "!hCoPeers().length", 15000)
B.evaluate("quitToTitle(); 0")
time.sleep(1)
t0 = time.time()
join(A, code)
ok = wait(A, IN_OWN, 60000)
dt = time.time() - t0
ok2 = wait(A, OPEN + " && SIG.code === '%s'" % code, 20000)
a = A.evaluate("[WORLD.id, WORLD.sh, HS.pack.food | 0, COOP.err]")
check('with nobody in the town, its code typed into JOIN A FRIEND opens your own copy of it, open under the code again', ok and ok2 and a == [wid, 1, 5, ''] and dt < 30, [ok, ok2, a, round(dt, 1)])
calm(A)

# ---------------- two games with the town open: the one less far on gives way ----------------
A.evaluate("HS.day += 1; G.dirty = true; 0")   # (played alone for a day)
B.evaluate("hearthOpen(%s); 0" % MINE)          # (CONTINUE, on the other computer: its own copy, a day behind)
t0 = time.time()
ok = wait(B, IN_TOWN, 90000)
dt = time.time() - t0
a = [B.evaluate("[netGuest(), HS.day, TOWN.feed.concat(TOWN.log || []).filter(f => String(f.text || f).includes('A friend has this town open')).length > 0]"), A.evaluate("[netGuest(), HS.day, hCoPeers().length]")]
check('two games with the town open at once: the one a day behind closes and comes into the other, and is told so in a line',
      ok and a[0][0] is True and a[1][0] is False and a[0][1] == a[1][1] and a[0][2] is True and a[1][2] == 1, [ok, a, round(dt, 1)])

# ---------------- let into a town less far on than your own copy ----------------
B.evaluate("quitToTitle(); 0")
wait(A, "!hCoPeers().length", 15000)
A.evaluate("quitToTitle(); 0")
time.sleep(1)
B.evaluate("hearthOpen(%s); 0" % MINE)
ok = wait(B, IN_OWN, 60000)
B.evaluate("HS.day += 2; G.dirty = true; 0")   # (two days alone)
B.evaluate("quitToTitle(); 0")
time.sleep(1)
A.evaluate("hearthOpen(%s); 0" % MINE)
ok = ok and wait(A, IN_OWN, 60000) and wait(A, OPEN + " && SIG.code === '%s'" % code, 20000)
t0 = time.time()
join(B, code)
ok2 = wait(B, IN_OWN, 90000) and wait(A, IN_TOWN, 90000)
dt = time.time() - t0
a = [B.evaluate("[netGuest(), HS.day, hCoPeers().length]"), A.evaluate("[netGuest(), HS.day]")]
check('someone let into a town less far on than their own copy opens theirs instead, and the other game comes over to it',
      ok and ok2 and a[0][0] is False and a[1][0] is True and a[0][1] == a[1][1] and a[0][2] == 1, [ok, ok2, a, round(dt, 1)])

# ---------------- three in the town: the others gather in one game when the one it ran on goes ----------------
# (B's game runs the town now, with A in it. A third comes in by the code)
C = page('CARA')
join(C, code)
ok = wait(C, IN_TOWN, 60000) and wait(C, "HMEM.mb.length === 3", 20000) and wait(A, "HMEM.mb.length === 3", 20000)
first, other = (A, C) if A.evaluate("HMEM.mk") < C.evaluate("HMEM.mk") else (C, A)   # (the first of those left: the lesser key)
t0 = time.time()
B.evaluate("quitToTitle(); 0")
ok2 = wait(first, IN_OWN + " && hCoPeers().length === 1", 90000) and wait(other, IN_TOWN, 60000)
dt = time.time() - t0
a = [first.evaluate("[netGuest(), hCoPeers().length, WORLD.id, coopMid()]"), other.evaluate("[netGuest(), HMEM.hk, COOP.err]")]
check('three in the town, and the game it ran on leaves: the first of the others stands in it at once, and the third comes in there by itself',
      ok and ok2 and a[0][:3] == [False, 1, wid] and a[1] == [True, a[0][3], ''], [ok, ok2, a, round(dt, 1)])

# (whoever left comes back in; then the page of the game the town runs on is simply shut, with no goodbye)
join(B, code)
ok = wait(B, IN_TOWN, 60000) and wait(B, "HMEM.mb.length === 3", 20000) and wait(other, "HMEM.mb.length === 3", 20000)
n0 = len(errs)
t0 = time.time()
first.context.close()


def gathered(p, q):
    """p's game runs the town and q stands in it."""
    try:
        return p.evaluate(IN_OWN + " && hCoPeers().length === 1") and q.evaluate(IN_TOWN) and q.evaluate("HMEM.hk") == p.evaluate("coopMid()")
    except Exception:
        return False


ok2 = False
while time.time() - t0 < 150 and not ok2:
    time.sleep(1)
    ok2 = gathered(B, other) or gathered(other, B)
dt = time.time() - t0
a = [B.evaluate("[G.state, netGuest(), WORLD.id, COOP.err]"), other.evaluate("[G.state, netGuest(), WORLD.id, COOP.err]")]
check('... and when its page is simply shut, with no goodbye: the two who are left find each other again in one game, by themselves',
      ok and ok2 and a[0][2] == wid and a[1][2] == wid, [ok, ok2, a, round(dt, 1)])
# (what a browser's console says of a line that died under the page is not a fault of the game: it is shown, not counted)
for e in [e for e in errs[n0:] if 'PAGEERROR' not in e][:4]:
    print('   (said after the page was shut) ' + e[:300])
errs[n0:] = [e for e in errs[n0:] if 'PAGEERROR' in e]

for e in errs[:12]:
    print('   ' + e[:600])
print('errors on the page: %d   checks that failed: %d' % (len(errs), bad))
b.close()
pw.stop()
sys.exit(1 if errs or bad else 0)
