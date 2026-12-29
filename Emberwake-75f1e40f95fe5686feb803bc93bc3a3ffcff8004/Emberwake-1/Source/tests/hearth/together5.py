# Together, person to person (16-hearth/98-together.js, 98-voices.js): what is handed over is never lost, a role holds and
# is said, what the others say can be read with QUEST POPUPS off, the fallen are raised, names are told apart, the menus of
# a friend's game say what is so, and a message of nonsense changes nothing. Pages joined by a wire worked by hand
# (helpers/wire.py).
#
# In parts, all of them by default: python3 tests/hearth/together5.py gifts roles words raise names menus junk welcome
# asks terms books people realm cards story phone
import sys
import os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from wire import Wire
from hearth import TIP

PARTS = sys.argv[1:] or ['gifts', 'roles', 'words', 'raise', 'names', 'menus', 'junk', 'welcome', 'asks', 'terms', 'books', 'people', 'realm', 'cards', 'story', 'phone']
bad = errs = 0


def over(w):
    global bad, errs
    for e in w.errs[:12]:
        print('   ' + e[:600])
    bad += w.bad
    errs += len(w.errs)
    w.close()


# nobody in the town who brings in goods or eats them, and nothing hostile about: the store moves only by what is tried
STILL = "HS.folk.length = 0; HS.come = 1e9; HS.army.length = 0; HS.queue = []; hDirty(); 0"
CALM = "for (const u of HU.list) if (u.team !== 0) u.gone = true; HSITE.ambT = HU.t + 1e6; HBESTS.t = HU.t + 1e6; HWAY.beat = HU.t; 0"
PACK = "Object.fromEntries(HRES.filter(r => HS.pack[r]).map(r => [r, HS.pack[r]]))"
STOCK = "Object.fromEntries(HRES.map(r => [r, r1(HS.stock[r])]))"
# what is kept on this computer for the next visit
KIT = "(() => { const k = Object.keys(localStorage).filter(k => /hguest\\./.test(k)); if (k.length !== 1) return { keys: k }; const v = JSON.parse(localStorage.getItem(k[0])); return { key: k[0], pack: Object.fromEntries(Object.entries(v.pack).filter(q => q[1])), salve: v.gear.salve | 0 }; })()"
# the lines the others' words stand in, and what is drawn of them now
SAID = "(typeof HCOV === 'undefined' ? [] : HCOV.L.map(q => (q.n ? q.n + ': ' : '') + q.s))"


def stand(w, page, x, y, n=30):
    page.evaluate("([x, y]) => { UI.open = null; const u = HU.cmd; u.x = u.px = x; u.y = u.py = y; u.mx = null; u.path = null; TOWN.snap = 1; hNearScan(); return 1; }", [x, y])
    w.run(n)
    return page.evaluate("() => { hNearScan(); const N = HWD.near; return N ? N.label : ''; }")


def keydown(page, on=True):
    page.evaluate("on => { keys[HKEY.use] = on; pressed[HKEY.use] = on; }", on)


def said(page, what):
    return any(what in s for s in page.evaluate(SAID))


def role(w, gid, r):
    w.host.evaluate("([id, r]) => { COOP.peers.get(id).permission = r; sendTo(COOP.peers.get(id), { t: 'permission', permission: r }); }", [gid, r])
    w.pump()
    w.run(12)


if 'gifts' in PARTS:
    w = Wire(setup=STILL)
    h, g = w.host, w.guest
    h.evaluate(CALM)
    w.beside()   # (GIVE reaches only someone beside you)
    # ---- a gift on its way when the line drops
    g.evaluate("(() => { for (const r of HRES) HS.pack[r] = 0; HS.pack.wood = 9; HS.gear.salve = 2; hCoGive('h', 'wood', 5); hCoGive('h', 'salve', 1); })()")
    w.cut('g1')
    k = g.evaluate(KIT)
    w.check('a gift still on its way when the line drops is yours again, in what is kept for the next visit', k.get('pack') == {'wood': 9} and k.get('salve') == 2, k)
    over(w)

    w = Wire(setup=STILL)
    h, g = w.host, w.guest
    h.evaluate(CALM)
    w.beside()
    key = g.evaluate("(() => { guestSave(); const k = Object.keys(localStorage).filter(k => /hguest\\./.test(k)); return [k, 'ew2.p.' + accountId() + '.hguest.' + WORLD.id]; })()")
    w.check('what you carry in a town of a friend is kept for each account on this computer by itself', key[0] == [key[1]], key)
    # ---- what was banked, and had not reached the host
    g.evaluate("(() => { for (const r of HRES) HS.pack[r] = 0; HS.pack.wood = 8; const u = HU.cmd; u.x = u.px = hMid(); u.y = u.py = HPLAN.fire + 20; hBank(true); hCoLedgerOut(); })()")
    p1 = g.evaluate(PACK)
    s0 = h.evaluate(STOCK)
    h.evaluate("(() => { HS.pack.stone = 6; hCoGive('g1', 'stone', 6); })()")
    p2 = h.evaluate(PACK)
    w.cut('g1')
    k = g.evaluate(KIT)
    w.check('what a friend had just put in the store, and the host never heard of, is theirs again too', p1 == {} and k.get('pack') == {'wood': 8} and h.evaluate(STOCK) == s0, [p1, k])
    p3 = h.evaluate(PACK)
    w.check('a gift of the host\'s to one who is gone is back in the host\'s pack, and it is said', 'stone' not in p2 and p3.get('stone') == 6 and said(h, 'had not reached GUESTB'), [p2, p3, h.evaluate(SAID)])
    over(w)

    # ---- three of them: a gift passes through the host, and an answer comes back the same way
    w = Wire(setup=STILL, guests=2)
    h, g, g2 = w.host, w.guests[0][1], w.guests[1][1]
    h.evaluate(CALM)
    w.beside()
    for p in (h, g, g2):
        p.evaluate("for (const r of HRES) HS.pack[r] = 0; 0")
    g.evaluate("(() => { HS.pack.food = 9; hCoGive('g2', 'food', 4); })()")
    w.pump()
    a = [p.evaluate(PACK) for p in (h, g, g2)]
    w.check('from one friend to another, through the host: it arrives once', a == [{}, {'food': 5}, {'food': 4}], a)
    g2.evaluate("(() => { HS.pack.stone = hPackCap() - hPackN() - 1; })()")
    g.evaluate("hCoGive('g2', 'food', 3)")
    w.pump()
    a = [g.evaluate("HS.pack.food"), g2.evaluate("HS.pack.food")]
    w.check('... and what there was no room for comes back to the giver, and they are told', a == [4, 5] and said(g, 'had no room for 2 food'), [a, g.evaluate(SAID)])
    g2.evaluate("HS.pack.stone = 0; 0")
    g.evaluate("hCoGive('g2', 'food', 4)")
    w.g2h()   # (as far as the host)
    before = g.evaluate("HS.pack.food")
    w.cut('g2')
    w.pump()
    w.check('... and if they are gone before it reaches them, it is back too', before == 0 and g.evaluate("HS.pack.food") == 4, [before, g.evaluate(PACK)])
    # ---- answers to gifts nobody made, and gifts from one who may only look on
    g.evaluate("sendTo(hCoHP(), { t: 'Hgot', id: 77, to: 'h', k: 'wood', n: 0, back: 20 })")
    w.pump()
    w.check('an answer to a gift the host never made gives the host nothing', h.evaluate(PACK) == {}, h.evaluate(PACK))
    h.evaluate("COOP.peers.get('g1').permission = 'spectator'; 0")
    g.evaluate("hCoGive('h', 'food', 2)")
    w.pump()
    a = [h.evaluate(PACK), g.evaluate(PACK)]
    w.check('one who may only look on gives nothing, and keeps it', a == [{}, {'food': 4}], a)
    h.evaluate("COOP.peers.get('g1').permission = 'partner'; 0")
    # ---- a gift that did arrive is not given back, and leaving by choice sends the last of the banking on
    g.evaluate("hCoGive('h', 'food', 1)")
    w.pump()
    g.evaluate("(() => { HS.pack.wood = 5; hBank(true); })()")
    s0 = h.evaluate(STOCK)
    g.evaluate("(() => { const P = COOP.peers.get('h'); coopLeave(); })()")
    L = g.evaluate("window.__out.splice(0)")
    h.evaluate("L => { const P = COOP.peers.get('g1'); for (const s of L) onRaw(P, s); }", L)
    k, s1 = g.evaluate(KIT), h.evaluate(STOCK)
    w.check('a gift that arrived is given; and one who leaves by choice leaves what they banked in the store, not in their kit', h.evaluate("HS.pack.food") == 1 and 'food' not in (k.get('pack') or {}) and s1['wood'] - s0['wood'] == 5 and s1['food'] - s0['food'] == 3 and k.get('pack') == {}, [k, s0, s1])
    over(w)

if 'roles' in PARTS:
    w = Wire(setup=STILL)
    h, g = w.host, w.guest
    h.evaluate(CALM)
    role(w, 'g1', 'spectator')
    w.check('a role changed is said, in words that stand on the screen', said(g, 'You are a spectator'), g.evaluate(SAID))
    n = h.evaluate("""(() => { const m = hMid(); let b = null, bd = 1e9; for (const n of HC.nodes) { if (n.k !== 'log' || n.cz || hNodeLeft(n) <= 0) continue; const d = hypot(n.x - m, n.y - HPLAN.fire); if (d < bd) { bd = d; b = n; } } return { id: b.id, x: b.x, y: b.y }; })()""")
    g.evaluate("for (const r of HRES) HS.pack[r] = 0; 0")
    lab = stand(w, g, n['x'], n['y'] + 8)
    keydown(g)
    w.run(160)
    keydown(g, False)
    w.run(20)
    got = [g.evaluate(PACK), g.evaluate("id => HS.nodes[id] || null", n['id']), h.evaluate("id => HS.nodes[id] || null", n['id'])]
    w.check('who only looks on gathers nothing, however long E is held, and is told why', got == [{}, None, None] and said(g, 'you can only look on'), [lab, got, g.evaluate(SAID)])
    g.evaluate("(() => { HS.pack.wood = 5; HWD.bankT = -9999; const u = HU.cmd; u.x = u.px = hMid(); u.y = u.py = HPLAN.fire + 20; })()")
    w.run(120)
    w.check('... and what they carry stays theirs by the hearth: it is not taken into the store and lost', g.evaluate("HS.pack.wood") == 5 and not said(g, 'brought home'), [g.evaluate(PACK), g.evaluate(SAID)])
    at = h.evaluate("(() => { const m = hMid(); return [m, HPLAN.fire + 420]; })()")
    stand(w, g, at[0], at[1])
    h.evaluate("([x, y]) => { HU.cmd.x = HU.cmd.px = x + 600; const u = hBeastUnit('wolf', x + 40, y, 1, {}); u.awake = 1; if (!HU.list.includes(u)) HU.list.push(u); window.__w = u; return 1; }", at)
    hp0 = g.evaluate("HU.cmd.hp")
    w.run(300)
    r = h.evaluate("(() => { const P = COOP.peers.get('g1'), f = HU.list.find(u => u.team > 0 && !u.dead && !u.gone); return [f ? hHostile(f, P.cu) : null, P.cu.calm | 0, P.cu.ghost | 0]; })()")
    w.check('... and nothing hunts them', g.evaluate("HU.cmd.hp") == hp0 and r[0] in (None, False) and r[1:] == [1, 1], [hp0, g.evaluate("HU.cmd.hp"), r])
    k0 = h.evaluate("hRaidSizeK()")
    role(w, 'g1', 'visitor')
    k1 = h.evaluate("hRaidSizeK()")
    w.check('... and a raid is no larger for them, as it is for one who fights', k1 > k0 * 1.3, [k0, k1])
    w.check('made a visitor, they are told what that is', said(g, 'You are a visitor'), g.evaluate(SAID))
    g.evaluate("closeUI(); hearthKey(HLED_KEY.KeyB ? 'KeyB' : Object.keys(HLED_KEY)[0], {}); 0")
    w.check('a visitor still opens the books', g.evaluate("!!UI.open"), g.evaluate("UI.open"))
    g.evaluate("closeUI(); hOrderArmy('w'); 0")
    w.check('... and is told, where they can read it, that only a partner changes the town', said(g, 'Only a partner can change the town'), g.evaluate(SAID))
    role(w, 'g1', 'partner')
    w.check('made a partner again, they are told so', said(g, 'You are a partner'), g.evaluate(SAID))
    over(w)

if 'words' in PARTS:
    w = Wire(setup=STILL)
    h, g = w.host, w.guest
    h.evaluate(CALM)
    n = [s for s in h.evaluate(SAID) if 'GUESTB' in s]
    w.check('who has come is said once, not twice', len(n) == 1, h.evaluate(SAID))
    g.evaluate("chatSend('over here, by the old mill')")
    w.pump()
    w.run(10)
    DRAWN = "(() => { syncMobileControls(); render(1); const b = typeof HCOV === 'undefined' ? null : HCOV.box; if (!b) return null; const R = (TOWN.hudR || []).filter(r => b[0] < r[0] + r[2] && b[0] + b[2] > r[0] && b[1] < r[1] + r[3] && b[1] + b[3] > r[1]); return { b, on: b[0] >= 0 && b[1] >= 0 && b[0] + b[2] <= VS.uw && b[1] + b[3] <= VS.uh, hits: R }; })()"
    d = h.evaluate(DRAWN)
    w.check('what a friend says is on the screen with QUEST POPUPS off, clear of every plate', said(h, 'GUESTB: over here, by the old mill') and bool(d) and d['on'] and d['hits'] == [], [h.evaluate(SAID), d])
    w.shot(h, 'together5_words.png')
    g.evaluate("chatSend('привет! ça va? 日本語でも')")
    w.pump()
    w.run(10)
    d = h.evaluate("(() => { render(1); if (typeof HCOV === 'undefined') return null; const q = HCOV.L[HCOV.L.length - 1]; return [q.s, q.own, q.L]; })()")
    w.check('a line in letters the game has no type for is drawn in the browser\'s own, not as question marks', bool(d) and d[1] is False and ''.join(d[2]).replace(' ', '') == d[0].replace(' ', ''), d)
    # ---- the box that is typed in
    r = h.evaluate("""(() => { hearthKey('Enter', {}); render(1); const e = DOMX.els.get('chat'), b = e.getBoundingClientRect(), q = cv.getBoundingClientRect(), k = cv.width / q.width / VS.ui; const B = [(b.left - q.left) * k, (b.top - q.top) * k, b.width * k, b.height * k];
      const R = TOWN.hudR.filter(r => B[0] < r[0] + r[2] - .5 && B[0] + B[2] > r[0] + .5 && B[1] < r[1] + r[3] - .5 && B[1] + B[3] > r[1] + .5); return { open: COOP.chatOpen, B, R, most: e.maxLength, box: typeof HCOV === 'undefined' ? null : HCOV.box }; })()""")
    w.check('the box to type in stands clear of your life and your squads', r['open'] and r['R'] == [], r)
    w.check('... holds no more letters than are sent, and has the last of what was said over it', r['most'] == 120 and bool(r['box']) and r['box'][1] + r['box'][3] <= r['B'][1], r)
    w.shot(h, 'together5_chat.png')
    h.evaluate("COOP.chatOpen = false; const e = DOMX.els.get('chat'); if (e) e.blur(); 0")
    # ---- an open book, and the lines' own time
    h.evaluate("hearthKey('KeyB', {}); 0")
    g.evaluate("hCoCall(); 0")
    w.pump()
    w.run(6)
    d = h.evaluate("(() => { render(1); return [!!UI.open, typeof HCOV === 'undefined' ? null : HCOV.L[HCOV.L.length - 1].s]; })()")
    w.check('a call that comes while a book is open is shown over it', d[0] and bool(d[1]) and 'calls you' in d[1], d)
    w.shot(h, 'together5_book.png')
    h.evaluate("closeUI(); 0")
    w.run(700, 20)
    w.check('after some seconds the lines are gone from the screen', h.evaluate(DRAWN) is None)
    w.cut('g1')
    w.run(10)
    d = h.evaluate(DRAWN)
    w.check('that the last of them has left is still told', said(h, 'GUESTB left') and bool(d), [h.evaluate(SAID), d])
    h.evaluate("SETTINGS.hQuest = true; hCoWord('GUESTB: with popups on', '#fff', {}); render(1); 0") if h.evaluate("typeof hCoWord === 'function'") else None
    w.check('with QUEST POPUPS on the news tells it, and nothing is said twice', h.evaluate("(() => { render(1); return typeof HCOV !== 'undefined' && !HCOV.box && TOWN.feed.some(f => /with popups on/.test(f.text)); })()"))
    over(w)

if 'raise' in PARTS:
    w = Wire(setup=STILL)
    h, g = w.host, w.guest
    h.evaluate(CALM)
    h.evaluate("window.AUTOWAKE = 0; 0")
    g.evaluate("window.AUTOWAKE = 0; 0")
    at = h.evaluate("[hMid() + 60, HPLAN.fire + 60]")
    stand(w, g, at[0], at[1])
    stand(w, h, at[0] + 200, at[1])
    g.evaluate("(() => { const u = HU.cmd; u.inv = 0; u.hp = 0; hCmdFall(u); })()")
    w.run(60)
    w.check('one who falls with a friend near is told they can be raised', g.evaluate("HU.cmd.st") == 'down' and said(g, 'can raise you where you lie'), [g.evaluate("HU.cmd.st"), g.evaluate(SAID)])
    f0 = g.evaluate("HWD.fade")
    w.check('... and the dark does not close over it while someone may come', f0 < .6, f0)
    # they come late: the count is all but out when their hands are on the fallen one
    g.evaluate("HWD.fall = BALANCE_CONFIG.fall.down - 3; 0")
    lab = stand(w, h, at[0] + 14, at[1] + 4, 6)
    keydown(h)
    w.run(130)
    r = [g.evaluate("HU.cmd.st"), g.evaluate("UI.open"), g.evaluate("HWD.fall")]
    w.check('the count of the fall waits while a friend has hold of them', r[0] == 'down' and r[1] is None, [lab, r])
    w.check('... and they are told whose hands they are', said(g, 'HOSTA has hold of you'), g.evaluate(SAID))
    ok = w.until(g, "HU.cmd.st !== 'down'", 120)
    keydown(h, False)
    w.run(20)
    w.check('... and they get up where they lay', ok and g.evaluate("hypot(HU.cmd.x - %f, HU.cmd.y - %f) < 40 && HU.cmd.hp > 0" % (at[0], at[1])), g.evaluate("[HU.cmd.st, HU.cmd.x, HU.cmd.y, HU.cmd.hp]"))
    # the screen of the dead already up
    w.run(200, 20)
    g.evaluate("(() => { const u = HU.cmd; u.inv = 0; u.hp = 0; hCmdFall(u); HWD.fall = 9999; })()")
    w.until(g, "UI.open === 'hdead'", 60)
    o = g.evaluate("UI.open")
    stand(w, h, at[0] + 14, at[1] + 4, 6)
    keydown(h)
    ok = w.until(g, "HU.cmd.st !== 'down'", 240)
    keydown(h, False)
    w.check('one who lies under YOU DIED, and has pressed nothing yet, can still be raised', o == 'hdead' and ok and g.evaluate("UI.open") is None, [o, g.evaluate("[UI.open, HU.cmd.st]")])
    # the other way about
    w.run(200, 20)
    h.evaluate("(() => { const u = HU.cmd; u.inv = 0; u.hp = 0; hCmdFall(u); })()")
    w.run(20)
    h.evaluate("HWD.fall = BALANCE_CONFIG.fall.down - 3; 0")
    p = h.evaluate("[HU.cmd.x, HU.cmd.y]")
    lab = stand(w, g, p[0] + 14, p[1] + 4, 6)
    keydown(g)
    w.run(120)
    mid = [h.evaluate("HU.cmd.st"), h.evaluate("UI.open")]
    ok = w.until(h, "HU.cmd.st !== 'down'", 160)
    keydown(g, False)
    w.check('and a friend raises the host the same way', mid == ['down', None] and ok, [lab, mid, h.evaluate("[HU.cmd.st, UI.open, HWD.fall]")])
    w.check('... who is told whose hands they are', said(h, 'GUESTB has hold of you'), h.evaluate(SAID))
    # nobody near enough to come: nothing is promised
    w.run(200, 20)
    stand(w, h, at[0] + 1600, at[1])
    g.evaluate("if (typeof HCOV !== 'undefined') HCOV.L.length = 0; (() => { const u = HU.cmd; u.inv = 0; u.hp = 0; hCmdFall(u); })()")
    w.run(10)
    w.check('with nobody near enough to come, nothing is promised', not said(g, 'can raise you'), g.evaluate(SAID))
    # one life, and it is over
    # (a town its members keep, each the whole of it, is nobody's to lose, 99-members.js: WORLD.sh, set once somebody has come in by its code. Whoever falls there wakes)
    g.evaluate("HCOV.L.length = 0; 0")
    r = h.evaluate("(() => { const id = WORLD.id; HS.hard = 1; WORLD.sh = 1; const on = hHardOn(); hCalmDeath(); render(1); render(1); const r = [on, HCALM.dead.hard, WORLD.id === id, HITS.some(q => q.tag === 'btn:wake up')]; closeUI(); HCALM.dead = null; WORLD.sh = 0; return r; })()")
    w.pump()
    w.check('in a town its members keep nobody falls for good, though it was begun with one life: it is still there, the fallen can wake, and nobody is told otherwise', r == [False, False, True, True] and not said(g, 'one life'), [r, g.evaluate(SAID)])
    h.evaluate("(() => { HS.hard = 1; hCalmDeath(); })()")
    w.pump()
    w.check('when the host of a town with one life falls for good, their friends are told what that means', said(g, 'this town had one life'), g.evaluate(SAID))
    over(w)

if 'names' in PARTS:
    w = Wire(setup=STILL + "; FORM.nick = 'WAKER'; G.nick = 'WAKER'; 0", guests=0)
    h = w.host
    a = w.add('g1', 'WAKER')
    b = w.add('g2', 'WAKER')
    w.run(140, 20)
    NAMES = "hCoWardens().map(q => q.n).sort()"
    r = [p.evaluate(NAMES) for p in (h, a, b)]
    w.check('three of one name are told apart, the same way in every game', r[0] == ['WAKER 2', 'WAKER 3'] and r[1] == ['WAKER', 'WAKER 3'] and r[2] == ['WAKER', 'WAKER 2'], r)
    h.evaluate("FORM.nick = 'ASHLING'; G.nick = 'ASHLING'; 0")
    a.evaluate("FORM.nick = 'BRAMBLE'; G.nick = 'BRAMBLE'; 0")
    w.run(300, 20)
    r = [p.evaluate(NAMES) for p in (h, a, b)]
    w.check('a new name is heard in every game', r[0][0] == 'BRAMBLE' and 'ASHLING' in r[1] and 'ASHLING' in r[2] and 'BRAMBLE' in r[2], r)
    # two of them far off the same way, and then one of them another way
    at = h.evaluate("[hMid(), HPLAN.fire + 60]")
    stand(w, a, at[0] + 900, at[1] + 10, 4)
    stand(w, b, at[0] + 1100, at[1] + 20, 4)
    stand(w, h, at[0], at[1], 12)
    SIGNS = "(() => { render(1); render(1); const L = (HCO.signs || []).map(q => q.lab).filter(Boolean), hit = (p, q) => p[0] < q[0] + q[2] && p[0] + p[2] > q[0] && p[1] < q[1] + q[3] && p[1] + p[3] > q[1]; let n = 0; for (let i = 0; i < L.length; i++) { for (let j = i + 1; j < L.length; j++) if (hit(L[i], L[j])) n++; for (const r of TOWN.hudR) if (hit(L[i], r)) n++; } return { signs: HCO.signs || [], n }; })()"
    r = h.evaluate(SIGNS)
    w.check('friends far off are no arrows on the screen: where they are is said on their plates', r['signs'] == [], r)
    CALL = "HCO.callT = -1e9; hCoCall(); 0"
    a.evaluate(CALL); b.evaluate(CALL); w.pump(); w.run(4, 4)
    r = h.evaluate(SIGNS)
    w.check('two who call from the same way are one arrow with both their names, clear of every plate', [sorted(q['s']) for q in r['signs']] == [['BRAMBLE calls', 'WAKER calls']] and r['n'] == 0 and all(q['lab'] for q in r['signs']), r)
    w.shot(h, 'together5_names.png')
    h.evaluate("(() => { render(1); const r = TOWN.hudR.find(r => r[1] >= HCO.hudY && r[3] === 31 && r[0] > VS.uw / 2); mouse.out = false; mouse.ux = r[0] + 6; mouse.uy = r[1] + 5; mouse.x = mouse.ux * VS.ui; mouse.y = mouse.uy * VS.ui; return 0; })()")
    r = ' '.join(h.evaluate(TIP))
    w.check('the pointer on a friend\'s plate says where they are (their name stands on it already)', r in ('east', 'near, east', 'far east'), r)
    h.evaluate("mouse.out = true; mouse.ux = mouse.uy = mouse.x = mouse.y = -999; 0")
    h.evaluate("(() => { HCO.give = { to: 'g1' }; for (const r of HRES) HS.pack[r] = 0; HS.pack.wood = 7; HS.pack.food = 3; HS.gear.salve = 1; })()")
    r = h.evaluate("(() => { render(1); const P = TOWN.hudR.filter(r => r[1] >= HCO.hudY && r[0] > VS.uw / 2); return [P.map(r => r[3]), HITS.filter(q => q.tag === 'btn:GIVE' || q.tag === 'btn:CALL').length]; })()")
    w.check('a friend\'s plate is their name, their life, GIVE and CALL, with no empty row in it', 31 in r[0] and 42 not in r[0], r)
    w.shot(h, 'together5_give.png')
    h.evaluate("HCO.give = null; 0")
    stand(w, b, at[0] - 1100, at[1] + 20, 12)
    h.evaluate("HCO.calls.length = 0; 0"); a.evaluate(CALL); b.evaluate(CALL); w.pump(); w.run(4, 4)
    r = h.evaluate(SIGNS)
    w.check('... and one each when they are not, each with its own name', sorted(q['s'][0] for q in r['signs']) == ['BRAMBLE calls', 'WAKER calls'] and len(r['signs']) == 2 and r['n'] == 0, r)
    h.evaluate("HCO.calls.length = 0; 0"); b.evaluate("(() => { const u = HU.cmd; u.inv = 0; u.hp = 0; hCmdFall(u); })()"); w.run(12, 4)
    r = [s for q in h.evaluate(SIGNS)['signs'] for s in q['s']]
    w.check('one who is down has an arrow too, and says so; the other, who is well and calls nobody, has none', r == ['WAKER is down'], r)
    h.evaluate("HCO.give = { to: 'g1' }; 0")
    # a book open over the card: Esc shuts the book, and the card is still there after
    r = h.evaluate("(() => { hearthKey('KeyB', {}); const was = UI.open; hearthKey('Escape', {}); return [was, UI.open, !!HCO.give]; })()")
    w.check('Esc with a book open over the GIVE card shuts the book first', bool(r[0]) and r[2], r)
    over(w)

if 'menus' in PARTS:
    w = Wire(setup=STILL)
    h, g = w.host, w.guest
    r = g.evaluate("[pauseActs(null).map(q => q.l), settingRows(null).map(q => q.l.split(':')[0]), HS.diff | 0]")
    w.check("a friend's pause menu: no SAVE (nothing of the town is kept there), and the way out is named for what it is", 'SAVE' not in r[0] and 'LEAVE THE TOWN' in r[0] and 'QUIT TO TITLE' not in r[0], r[0])
    w.check('... and no DIFFICULTY: the town is as hard as its host has it', 'DIFFICULTY' not in r[1] and 'SOUND' in r[1], r[1])
    r2 = h.evaluate("[pauseActs(null).map(q => q.l), settingRows(null).map(q => q.l.split(':')[0])]")
    w.check('the host keeps SAVE, QUIT TO TITLE and DIFFICULTY', 'SAVE' in r2[0] and 'QUIT TO TITLE' in r2[0] and 'DIFFICULTY' in r2[1], r2)
    d0 = g.evaluate("[HS.diff, SETTINGS.hDiff]")
    g.evaluate("hDiffSet('hard'); 0")
    w.check('... and what is set by no button there is not set by any other road', g.evaluate("[HS.diff, SETTINGS.hDiff]") == d0, [d0, g.evaluate("[HS.diff, SETTINGS.hDiff]")])
    WORDS = "(() => { const L = [], d0 = drawText; let k = 0; UI.open = 'coop'; const seen = []; const f0 = drawText; drawText = function (c, s, ...a) { seen.push(String(s)); return f0(c, s, ...a); }; try { render(1); render(1); } finally { drawText = f0; } return seen; })()"
    s = ' '.join(g.evaluate(WORDS))
    tags = g.evaluate("HITS.map(q => q.tag || '').filter(Boolean)")
    w.check("PLAY TOGETHER in a town you came into: everyone has the same say, who is here (nobody marked as the host), and one way out", 'Everyone here has the same say in this town.' in s and 'IN THIS TOWN: GUESTB, HOSTA' in s and '(host)' not in s and "HOSTA's" not in s and 'You are a' not in s, s[:300])
    w.check('... and no GO TO, which belongs to the old game', not any('GO TO' in q for q in tags) and any('LEAVE THE TOWN' in q for q in tags), tags)
    s2 = ' '.join(h.evaluate(WORDS)); tags2 = h.evaluate("HITS.map(q => q.tag || '').filter(Boolean)"); h.evaluate("closeUI(); 0")
    w.check('... and where the town runs it reads the same: the same names, no (host), no roles to hand out and nobody to remove', 'IN THIS TOWN: HOSTA, GUESTB' in s2 and '(host)' not in s2 and 'NEW JOIN DEFAULT' not in s2 and "THE TOWN'S CODE" in s2 and not any('REMOVE' in q or 'PARTNER' in q for q in tags2), [s2[:300], tags2])
    w.shot(g, 'together5_panel.png')
    g.evaluate("closeUI(); 0")
    h.evaluate("UI.open = 'coop'; render(1); 0")
    r = h.evaluate("(() => { const e = DOMX.els.get('hname'); if (!e) return null; e.focus(); e.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); return [UI.open, document.activeElement === e]; })()")
    w.check('Esc shuts PLAY TOGETHER with the cursor in the name too', r == [None, False], r)
    over(w)

if 'junk' in PARTS:
    w = Wire(setup=STILL)
    h, g = w.host, w.guest
    h.evaluate(CALM)
    TELL = "m => { const P = COOP.peers.get('g1'); onRaw(P, m); }"
    s0 = h.evaluate(STOCK)
    keys0 = h.evaluate("Object.keys(HS.stock).length")
    h.evaluate("HS.stock.wood = 10; 0")
    for m in ['{"t":"Hstk","q":1,"d":{"wood":1e12,"nope":5,"__proto__":{"x":1},"iron":"NaN","stone":null}}', '{"t":"Hstk","q":2,"d":"wood"}', '{"t":"Hstk"}', '{"t":"Hstk","q":3,"d":[1,2],"g":{"__proto__":4,"zz":3}}']:
        h.evaluate(TELL, m)
    s1 = h.evaluate(STOCK)
    w.check('a nonsense count of goods puts nothing in the store that has no place there, and no more than the store holds', s1['wood'] <= h.evaluate("hCap()") and s1['iron'] == s0['iron'] and s1['stone'] == s0['stone'] and h.evaluate("Object.keys(HS.stock).length") == keys0, [s1, keys0])
    n = h.evaluate("(() => { const n = HC.nodes.find(n => n.k === 'log' && !n.cz && !HS.nodes[n.id]), q = HC.nodes.find(q => q.k === 'log' && !q.cz && q !== n && !HS.nodes[q.id]); HS.nodes[q.id] = [3, r2(worldDays() + 3)]; return [n.id, q.id, Object.keys(HS.nodes).length]; })()")
    for m in ['{"t":"Hn","n":{"nowhere:9":[3,99],"__proto__":[1,2],"x":7}}', '{"t":"Hn","n":[1,2]}', '{"t":"Hn"}', '{"t":"Hn","n":{"%s":[1e9,1e9]}}' % n[0], '{"t":"Hn","n":{"%s":null}}' % n[1]]:
        h.evaluate(TELL, m)
    r = h.evaluate("([a, b]) => [Object.keys(HS.nodes).filter(k => !HC.nodes.some(n => String(n.id) === k)), HS.nodes[a], HS.nodes[b], worldDays()]", n[:2])
    w.check('word of a thing gathered that is not in the land is not written down, and a far day is brought near', r[0] == [] and r[1][0] <= 99 and r[1][1] <= r[3] + 61, r)
    w.check('... and one that has not grown again here is not given back on a friend\'s word', r[2] and r[2][0] == 3, r)
    w.pump()
    w.check('... and they are told how it stands', g.evaluate("id => !!HS.nodes[id] && HS.nodes[id][0] === 3", n[1]), g.evaluate("id => HS.nodes[id] || null", n[1]))
    for m in ['{"t":"Hme"}', '{"t":"Hme","h":[1,"x",null,"y"],"n":"__proto__","l":["m","a","__proto__",1,"__proto__"],"r":7,"k":"__proto__"}', '{"t":"Hgive"}', '{"t":"Hgive","to":"h","k":"__proto__","n":5}', '{"t":"Hgive","to":"g9","k":"wood","n":5}', '{"t":"Hgot"}', '{"t":"Hrpc","f":"hBuildAt","a":[{"__proto__":1},null]}', '{"t":"Hrpc","f":"__proto__"}', '{"t":"Hdo"}', '{"t":"Hdeed","d":7}', '{"t":"Hrev"}', '{"t":"Hping"}', '{"t":"Hgate"}', '{"t":"Hproj","l":7}', '{"t":"Hraw","h":[7,null,["a"]]}']:
        h.evaluate(TELL, m)
    for m in ['{"t":"Hheld"}', '{"t":"Hword"}', '{"t":"Hgive"}', '{"t":"Hgot","id":4}', '{"t":"Hs"}', '{"t":"Hn","n":{"q":null}}', '{"t":"Hu","h":[1,null]}', '{"t":"Hsay","l":[1,[]]}', '{"t":"Hword","s":"x","c":"url(javascript:1)"}']:
        g.evaluate("m => { onRaw(COOP.peers.get('h'), m); }", m)
    # (and of the sky, the street and the folk: 16-hearth/99-alive.js)
    h.evaluate("hFolkCome(); 0"); w.town()
    for m in ['{"t":"Hbolt"}', '{"t":"Hbolt","x":1e300,"y":1e300}', '{"t":"Hbolt","x":"a","y":[]}', '{"t":"Hcart"}', '{"t":"Hcart","g":"__proto__","s":"x"}', '{"t":"Hf","n":1e9,"f":[[0,1,2,255,"x",1,2,7,"__proto__","__proto__"]]}', '{"t":"Hf","f":[[0,1,2,255,"x",1,2,7,"__proto__","__proto__"],[1e9],[-1],7]}']:
        g.evaluate("m => { onRaw(COOP.peers.get('h'), m); }", m)
    g.evaluate("() => { const S = HS, P = COOP.peers.get('h'), m = { t: 'Hs', c: G.clock, d: S.day, p: S.dayP, s: S.stock, fu: S.fuel, hu: HU.t }; for (const l of [7, [], { w: 7, t: 7, f: 'x', b: 7, q: 7 }, { w: ['__proto__', '__proto__', 'x'], t: [1e300, -1e300, 9], f: -1e300, b: 'x', q: [7, null, ['x', null, 1e300, -1e300]] }]) onRaw(P, JSON.stringify(Object.assign({}, m, { l }))); hWeatherTick(); }")
    r = g.evaluate("[HWX.k, HWX.hits.length, HWX.tor ? hInCountry(HWX.tor.x, HWX.tor.y, -1) && HWX.tor.s <= 1 : true, HVIL.fest, HARMY.q.every(q => q.n >= 0 && isFinite(q.mor) && hInCountry(q.cx || HC.x0 + 1, q.cy || HC.y0 + 1, -1)), HS.folk[0].home, HS.folk[0].markN, HVIL.ppl.filter(e => e.k === 'cart').length <= 2]")
    w.check('nonsense told of the sky, the street, the squads and the folk is not taken for truth', r == ['clear', 0, True, 0, True, None, None, True], r)
    w.run(40)
    w.check('messages of nonsense stop neither game', h.evaluate("G.state") == 'play' and g.evaluate("G.state") == 'play' and h.evaluate("COOP.peers.get('g1').cu.x === COOP.peers.get('g1').cu.x"), w.errs[:3])
    over(w)

if 'welcome' in PARTS:
    # the host goes while the town is still being laid out on the friend's screen: before its first moment, and in its second
    for how, code in (('at once', "L => { const P = COOP.peers.get('h'); for (const s of L) onRaw(P, s); coopLost(P); }"),
                      ('a moment later', "L => { const s0 = startWorld; startWorld = function (d) { s0(d); startWorld = s0; coopLost(COOP.peers.get('h')); }; const P = COOP.peers.get('h'); for (const s of L) onRaw(P, s); }")):
        w = Wire(guests=0, setup=STILL)
        g = w.add('g1', 'GUESTB', enter=False)
        L = w.host.evaluate("(window.__outs.g1 || []).splice(0)")
        g.evaluate(code, L)
        g.wait_for_timeout(1200)
        r = g.evaluate("[G.state, COOP.role, COOP.joined, WORLD.guest]")
        w.check('the host gone %s, in the middle of the welcome: no copy of their town is left standing to play in' % how, r[0] != 'play' and not r[1] and not r[2], r)
        over(w)

# Every button of every book, card and tab is pressed once on the friend's page. What a press changes there of the town
# itself (not the friend's own things) has to be so in the host's town a moment later: otherwise it is taken back again
# without a word, and what it cost is gone. (Two parts, so that they can go side by side: the books, the buildings' cards)
RICH = """for (const [n, k] of [['4', 'forge'], ['5', 'sawmill'], ['-4', 'kennel'], ['-5', 'farm']]) { const key = n + HB[k].row; HS.lots[key] = { k, lv: 2, up: 0, b: 0, seed: 3, acc: 0 }; delete HS.ruins[key]; }
  for (const r of HRES) HS.stock[r] = round(hCap() * .8);
  for (const [n, k, role] of [['Bramble', 'hound', 'heel'], ['Thorn', 'boar', 'pen']]) HS.beasts.push({ id: ++HS.bid, n, k, xp: 0, hp: 1, role, tr: 0, w: 0, kl: 0, u: null, aw: 0 });
  HS.realm.ag = 900; hDirty(); 0"""
# (every single value of the town as it would be saved, by its place in it: what a press changed is told apart from what
# goes on by itself, a soldier's rest or a field's growth. realm.at is only the time of the saving)
TOWNS = """(() => { const S = hearthSave(), o = {}, go = (p, v) => { if (v && typeof v === 'object') { let n = 0; for (const k in v) { go(p + '.' + k, v[k]); n++; } if (!n) o[p] = '{}'; } else o[p] = v; }; for (const k in S) if (!HCO_OWN.has(k) && !HCO_LIGHT.has(k)) go(k, S[k]); delete o['realm.at']; return o; })()"""
# (pressing goes on in the page until a press changes something of the town, or the store: that press is given back)
ACTS = """books => { const SKIP = new Set(['btn:X', 'btn:CLOSE', 'btn:minimap', 'btn:exit', 'btn:LEAVE THE TOWN', 'btn:members fold', 'btn:settings', 'btn:manual', 'btn:give', 'btn:call']);
  const open = (b, n) => { if (UI.open) closeUI(); const [k, a, s, t] = b.split('|'); Object.assign(TOWN, { ask: null, place: null, sel: null, cmdv: false }); G.dialog = null; HJOB.pick = null; HARMY.wheel = null;
    if (k === 'book') { hLedger(a, s || undefined); if (UI.open !== 'town') hLedger(a, s || undefined); HJOB.pick = t || null; }
    else if (k === 'card') { TOWN.sel = a; HCARD.ftab = HCARD.stab = +s | 0; }
    else if (k === 'realm') { UI.open = 'realm'; HRUI.tab = +a; HRUI.sel = +s | 0; HRUI.mk = +t | 0; }
    else if (k === 'table') { UI.open = 'wartable'; HWT.tab = 'table'; HWT.sel = a ? { site: +a, reg: HC.sites[+a].reg } : null; HWT.sq = s ? 1 : 0; HWT.k = t || ''; }
    else { UI.open = k; HWT.tab = 'map'; }
    for (let i = 0; i < n; i++) render(1); return HITS; };
  const town = () => """ + TOWNS + """, store = () => HRES.map(r => HS.stock[r]).join();
  const A = window.__acts = { n: 0, i: 0, L: null, done: new Set() };
  A.next = () => { let t0 = town(), s0 = store();
    for (; A.i < books.length; A.i++, A.L = null) {
      const b = books[A.i], at = b.split('|').slice(0, 3).join('|'); A.L = A.L || open(b, 2).map(q => q.tag).filter(Boolean);
      while (A.L.length) {
        const tag = A.L.shift(); if (SKIP.has(tag) || A.done.has(at + tag)) continue; A.done.add(at + tag); const q = open(b, 1).find(q => q.tag === tag); if (!q) continue;
        mouse.x = (q.x + q.w / 2) * VS.ui; mouse.y = (q.y + q.h / 2) * VS.ui; q.fn(); A.n++;
        const t1 = town(), ch = [...new Set([...Object.keys(t0), ...Object.keys(t1)])].filter(k => t1[k] !== t0[k]).map(k => [k, t0[k] === undefined ? null : t0[k]]), paid = store() !== s0; if (ch.length || paid) return [b, tag, ch, paid]; t0 = t1;
      }
    }
    return null; }; return 1; }"""


def press_all(books, what):
    w = Wire(setup=RICH)
    h, g = w.host, w.guest
    w.run(200, 20)
    w.town()
    lost = []
    g.evaluate(ACTS, g.evaluate(books))
    while True:
        h0 = h.evaluate(TOWNS)
        r = g.evaluate("window.__acts.next()")
        if not r:
            break
        w.pump()
        w.run(10)
        h1 = h.evaluate(TOWNS)
        # (lost: of all the values it changed on the friend's page, the host's town has every one as it was before)
        if r[2] and all(h1.get(k) == old for k, old in r[2]) or r[3] and h1 == h0 and not r[1].startswith('btn:arms'):
            lost.append(r[:2] + [[k for k, _ in r[2]][:4] or 'paid, and nothing came of it'])
        w.town()   # (the next press begins with both games alike)
    n = g.evaluate("window.__acts.n")
    w.check('%d buttons of %s pressed on a friend\'s page: nothing done there to the town is lost again' % (n, what), n > 40 and not lost, lost[:12])
    w.run(60, 10)   # (a deed's reward goes into the store some ticks after it is done: the friend is told of it at the next telling)
    for _ in range(4):   # (...and one that lands in this very tick is told a moment later: looked at again then)
        st = [h.evaluate(STOCK), g.evaluate(STOCK)]
        if all(abs(st[0][r] - st[1][r]) <= 3 for r in ('wood', 'stone', 'food', 'iron')):
            break
        w.run(10)
    w.check('... and both see the same store after it', all(abs(st[0][r] - st[1][r]) <= 3 for r in ('wood', 'stone', 'food', 'iron')), st)
    over(w)


if 'asks' in PARTS:
    # what a partner asks for from the war table, and from the card of a building on fire, is done in the host's town: a
    # party sent out and called home again, and a line of buckets
    w = Wire(setup=RICH)
    h, g = w.host, w.guest
    for p in (h, g):
        p.evaluate(CALM)
    w.run(200, 20)
    w.town()   # (they have all finished their training, and the friend's page knows it)
    SEND = """([k, bits]) => { const s = HC.sites.filter(q => q.kind === 'camp' && !hRegAt(q.x, q.y).home)[k]; UI.open = 'wartable'; HWT.tab = 'table'; HWT.sel = { site: s.id, reg: s.reg }; HWT.sq = bits; HWT.k = 'raid'; render(1); render(1);
      const b = HITS.find(q => q.tag === 'btn:SEND THEM'); if (!b) return null; const k0 = HWT.k; b.fn(); return [s.id, k0]; }"""
    PARTY = "HS.missions.map(M => [M.site, M.k, M.st, M.who.length > 0])"
    # (Squads I and II are led by whoever recruited them, the host: 99-members.js. Squad III was made up of soldiers moved
    # there (helpers/hearth.py GROWN), has no leader, and takes anyone's orders)
    lead = [p.evaluate("[0, 1, 2].map(i => [hSqCan(i), HS.sq[i].ld ? hSqLeadN(i) : ''])") for p in (h, g)]
    why = g.evaluate("(() => { const s = HC.sites.filter(q => q.kind === 'camp' && !hRegAt(q.x, q.y).home)[0]; return hMissionWhy('raid', s, HC.regs[s.reg], 1); })()")
    g.evaluate(SEND, [0, 1]); w.pump(); w.run(20)
    a = [h.evaluate(PARTY), g.evaluate(PARTY)]
    w.check("a squad takes its orders from whoever recruited it: a friend cannot send the host's squad out, and the war table says whose it is", lead == [[[True, 'HOSTA'], [True, 'HOSTA'], [True, '']], [[False, 'HOSTA'], [False, 'HOSTA'], [True, '']]] and why == 'Squad I takes its orders from HOSTA' and a == [[], []], [lead, why, a])
    sent = g.evaluate(SEND, [0, 4]); w.pump(); w.run(20)
    a = [h.evaluate(PARTY), g.evaluate(PARTY)]
    w.check("a partner sends a squad nobody leads out from the war table: it goes out of the host's town, and both have it on the road", bool(sent) and a[0] == a[1] == [[sent[0], sent[1], 'out', True]], [sent, a])
    said_h = h.evaluate("TOWN.log.slice(0, 6).map(q => q.text)")
    w.check("... and the host's chronicle says who went, and where", any('Squad III goes out: ' in q for q in said_h), said_h)
    ok = g.evaluate("(() => { render(1); render(1); const b = HITS.find(q => q.tag === 'btn:RECALL'); if (!b) return 0; b.fn(); return 1; })()"); w.pump(); w.run(20)
    a = [h.evaluate(PARTY), g.evaluate(PARTY)]
    w.check('... and calls them home again', ok and a[0] == a[1] == [[sent[0], sent[1], 'back', True]], a)
    junk = h.evaluate("['x', 0, null].map(k => hCoArgs(hCoPeers()[0], 'hPartySend', [k, 1e9, 1e9, 1])).concat([hCoArgs(hCoPeers()[0], 'hPartySend', ['scout', NaN, 0, 1]), hCoArgs(hCoPeers()[0], 'hPartyHome', ['x']), hPartyHome(9999)])")
    w.check('... and a party nobody could send, or call home, is not', junk == [None, None, None, None, None, False], junk)
    key = h.evaluate("(() => { const k = Object.keys(HS.lots).find(k => HS.lots[k].k === 'house'); for (const f of HS.folk.filter(f => f.job).slice(0, 2)) hJobFreeOne(f); hSetFire(k); hDirty(); return k; })()"); w.town(); w.run(12)
    ok = g.evaluate("k => { UI.open = null; TOWN.sel = k; render(1); render(1); const b = HITS.find(q => q.tag === 'btn:BUCKET LINE'); if (!b) return HITS.map(q => q.tag).filter(Boolean); b.fn(); return 1; }", key); w.pump(); w.run(12)
    a = [p.evaluate("k => [HS.lots[k].fire > 0, HS.lots[k].bucket]", key) for p in (h, g)]
    w.check('a partner calls for a bucket line at a burning house: the hands go, in both games', ok == 1 and a == [[True, 1], [True, 1]], [ok, a])
    over(w)

if 'terms' in PARTS:
    # terms asked of a rival by a friend, in a town with friends in it. The answer is settled where the town runs, as it
    # comes: a yes is paid from the store there and then, and both games are told in the same words. No card is put before
    # anybody (it stood before whoever's game runs the town, though another had asked)
    w = Wire(setup=STILL)
    h, g = w.host, w.guest
    for p in (h, g): p.evaluate(CALM)
    w.run(200, 20); w.town()
    FRESH = "(food => { const r = HS.rivals[0]; r.out = r.truce = r.grudge = r.termsT = 0; r.owe = null; delete HU.truce[3]; for (const q of HRES) HS.stock[q] = 200; HS.stock.food = food; HS.nextRaid = 1e12; G.banner = null; G.bannerQ.length = 0; TOWN.ask = TOWN.report = null; TOWN.repq = []; HCOV.L.length = 0; return [r.n, r.hold]; })"
    # (the rider is back, and the die they throw falls as v says; until the answer is given)
    ANSWER = "(v => { const r = HS.rivals[0], r0 = Math.random; let n = 0; r.termsT = HU.t; Math.random = () => v; try { while (n < 600 && (r.termsT || r.owe)) { G.banner = null; G.bannerQ.length = 0; tick(); n++; } } finally { Math.random = r0; } return [n, TOWN.ask ? TOWN.ask.title : null, r.truce, hTownDay()]; })"
    PAY = "(() => { const p = HS.rivals[0].termsP; return [p.food, p.wood, p.iron]; })()"
    HAS = "['food', 'wood', 'iron'].map(k => Math.round(HS.stock[k]))"
    out = []
    for v, food in ((0, 200), (0, 200), (.999, 200)):
        k = len(out); who = h.evaluate(FRESH + "(%d)" % food); w.town(); g.evaluate("HCOV.L.length = 0; 0")
        g.evaluate("hTermsSend(0); 0"); w.pump(); w.run(6)
        sent = h.evaluate("HS.rivals[0].termsT > HU.t"); pay = h.evaluate(PAY)
        if k == 1: h.evaluate("HS.stock.food = 0; 0")   # (spent, while the rider was on the road)
        s0 = h.evaluate(HAS); a = h.evaluate(ANSWER + "(%r)" % v); s1 = h.evaluate(HAS); w.pump(); w.run(20); w.town()
        out.append({'sent': sent, 'ask': [a[1], g.evaluate("TOWN.ask ? TOWN.ask.title : null")], 'truce': [a[2] - a[3] if a[2] else 0, g.evaluate("HS.rivals[0].truce ? HS.rivals[0].truce - hTownDay() : 0")], 'paid': [x - y for x, y in zip(s0, s1)], 'pay': pay, 'said': [p.evaluate(SAID) for p in (h, g)]})
    DAYS = h.evaluate("HTERMS().days")
    q = out[0]
    w.check('a friend asks a rival for terms, and the rider brings a yes: paid from the store at once, and there is peace, in both games', q['sent'] and q['ask'] == [None, None] and q['truce'][0] >= DAYS and q['truce'][1] == q['truce'][0] and q['paid'] == q['pay'], q)
    w.check('... and both are told so, in the same words', all(any('takes your terms: ' in s and 'from the store' in s for s in L) for L in q['said']), q['said'])
    # (three answers have come by now, two of them of the same words on the same day only if they were the same answer)
    n = [p.evaluate("['takes your terms', 'had not enough left', 'sends your rider back'].map(s => TOWN.log.filter(e => e.text.includes(s)).map(e => e.n || 1))") for p in (h, g)]
    w.check('... and each answer stands once in the chronicle of either game', n == [[[1], [1], [1]]] * 2, n)
    q = out[1]
    w.check('a yes the store can no longer pay buys nothing, takes nothing, and is told in both games', q['sent'] and q['ask'] == [None, None] and q['truce'] == [0, 0] and q['paid'] == [0, 0, 0] and all(any('had not enough left' in s for s in L) for L in q['said']), q)
    q = out[2]
    w.check('... and so is a no', q['sent'] and q['ask'] == [None, None] and q['truce'] == [0, 0] and q['paid'] == [0, 0, 0] and all(any('sends your rider back' in s for s in L) for L in q['said']), q)
    # (asked for alone, with the word that nothing is paid until it is sealed: a friend who has come in since changes nothing)
    h.evaluate(FRESH + "(200)"); h.evaluate("hTermsSend(0); 0"); co = h.evaluate("(() => { const p = HS.rivals[0].termsP, c = p.co; p.co = 0; return c; })()"); pay = h.evaluate(PAY); s0 = h.evaluate(HAS); a = h.evaluate(ANSWER + "(0)"); s1 = h.evaluate(HAS)
    seal = h.evaluate("(() => { const A = TOWN.ask; if (!A) return null; const o = A.opts[0]; TOWN.ask = null; o[1](); return [o[0], HS.rivals[0].truce > 0]; })()"); s2 = h.evaluate(HAS)
    w.check('terms asked for alone are sealed by hand, as was said, though a friend has come in by then: nothing is paid before', co == 1 and str(a[1]).startswith('A RIDER FROM') and a[2] == 0 and s1 == s0 and bool(seal) and seal[0].startswith('SEAL IT') and seal[1] and [x - y for x, y in zip(s1, s2)] == pay, [co, a, pay, s0, s1, seal, s2])
    # (the day goes on behind that card while a friend is in the town. The friend sues for the same peace meanwhile: it is
    # paid for once, and the card is taken back. And a price the store can no longer pay goes grey, and comes back with it)
    h.evaluate(FRESH + "(200)"); h.evaluate("hTermsSend(0); HS.rivals[0].termsP.co = 0; 0"); a = h.evaluate(ANSWER + "(0)"); grey = []
    for food in (0, 200): h.evaluate("HS.stock.food = %d; for (let i = 0; i < 2; i++) tick(); 0" % food); grey.append(h.evaluate("TOWN.ask ? !!TOWN.ask.opts[0][2] : null"))
    w.town(); s0 = h.evaluate(HAS); full = h.evaluate("(() => { const p = hTermsPrice(HS.rivals[0]); return [p.food, p.wood, p.iron]; })()"); h.evaluate("hTies().held.push([0, 'Wat', 21]); 0"); g.evaluate("hTermsSue(0); 0"); w.pump(); w.run(30); s1 = h.evaluate(HAS); left = h.evaluate("[TOWN.ask ? TOWN.ask.title : null, HS.rivals[0].truce > 0, HS.rivals[0].grudge]")
    w.check('their answer stands before the host; a friend sues for the same peace meanwhile: it is paid for once, and the card is taken back', str(a[1]).startswith('A RIDER FROM') and [x - y for x, y in zip(s0, s1)] == full and left == [None, True, 0], [a, s0, s1, full, left])
    w.check('... and while the store cannot pay, its button is grey', grey == [True, False], grey)
    n = [p.evaluate("TOWN.log.filter(e => /^Wat comes home from .* with the peace\\.$/.test(e.text)).length") for p in (h, g)]
    w.check('... and whoever comes home with that peace is told of once in both chronicles, whoever made it', n == [1, 1] and h.evaluate("HS.folk.some(f => f.n === 'Wat')"), n)
    # (paid for at night: the morning's count has it by its own name, and not as a raid's doing)
    o = h.evaluate("(() => { const O = HOVN, was = [O.on, O.by, O.noted, O.s0], r = HS.rivals[0]; r.truce = 0; for (const q of HRES) HS.stock[q] = 200; O.on = 1; O.by = {}; O.noted = {}; O.s0 = {}; for (const q of HRES) { O.by[q] = {}; O.noted[q] = 0; O.s0[q] = HS.stock[q]; } const p = hTermsPrice(r, 1); p.co = 1; r.termsP = p; r.owe = null; const r0 = Math.random; Math.random = () => 0; try { hOvnRun('the raid', () => hTermsAnswer(r)); } finally { Math.random = r0; } const by = O.by; [O.on, O.by, O.noted, O.s0] = was; return [Object.keys(by.food), by.food['peace with ' + r.n], -p.food, r.n]; })()")
    w.check('paid for at night, the morning has it as the price of the peace', o[0] == ['peace with ' + o[3]] and o[1] == o[2], o)
    over(w)

if 'story' in PARTS:
    # the town has one chronicle: a friend who comes in finds in theirs what was written before, and from then on what is
    # written into the host's, said aloud or not (a raid's end, a party home, what a blood moon gave); each line once
    w = Wire(guests=0, setup="TOWN.log = [['the mill was raised', 3, 'dusk'], ['the first stone was laid', 1, 'morning']].map(q => ({ text: q[0], col: '#ffd35a', d: q[1], h: q[2], at: -1e9 })); TOWN.feed.length = 0; hSay('the night was a quiet one'); 0")
    h = w.host
    h.evaluate(CALM)
    STORY = "TOWN.log.map(q => [q.text, q.d, q.h, q.n || 1])"
    w.add('g1', 'GUESTB')
    g = w.guest
    w.run(30)
    a = [h.evaluate(STORY), g.evaluate(STORY)]
    w.check('a friend who comes in reads in the chronicle what happened before, with its day and hour', ['the mill was raised', 3, 'dusk', 1] in a[1] and ['the first stone was laid', 1, 'morning', 1] in a[1], a)
    f = g.evaluate("TOWN.feed.map(q => q.text)")
    w.check('... and what was said before they came is not said to them as news, nor told twice', 'the night was a quiet one' not in f and [q[3] for q in a[1] if q[0] == 'the night was a quiet one'] == [1], [f, a[1][:6]])
    # (the town has grown: the banner tells of it, and a line that is only written)
    h.evaluate("(() => { HS.tier = Math.max(1, hTierNow() - 1); HTIER_RT.quiet = 0; TOWN.feed.length = 0; return HS.tier; })()")
    w.run(60, 4)
    a = [h.evaluate(STORY), g.evaluate(STORY), g.evaluate("TOWN.feed.map(q => q.text)")]
    grown = [q for q in a[0] if q[0].startswith('Hearthhold is a ')]
    w.check('a line the host\'s town only writes down, and does not say, is in the friend\'s chronicle as well', len(grown) == 1 and [q for q in a[1] if q[0] == grown[0][0]] == grown, [grown, a[1][:5]])
    w.check('... written there and not said', bool(grown) and grown[0][0] not in a[2], a[2])
    # (a hint about a key is for the one who has the key under their hand: not in the friend's; and what the host's own hands
    # did for the whole town, told there by a banner, is said to the friend, who has no banner)
    h.evaluate("(() => { HCO.tickOn = 1; HFH.hint = null; HFH.hintT = -1e9; hHint('forTest', 'a hint for the host'); HCO.own++; G.banner = null; G.bannerQ.length = 0; G.banner = { text: 'A PLACE IS QUIET', sub: '', t: 0 }; hChron('a place is cleared by the host'); HCO.own--; HCO.tickOn = 0; return 1; })()")
    w.run(20)
    a = [p.evaluate("['a hint for the host', 'a place is cleared by the host'].map(s => [TOWN.log.some(q => q.text === s), TOWN.feed.some(q => q.text === s)])") for p in (h, g)]
    w.check('the host\'s own hint stays theirs; what their hands did for the town is told to the friend, whom no banner tells', a == [[[True, False], [True, False]], [[False, False], [True, True]]], a)
    # (much at once, as on the morning after a bad night: none of it is lost)
    h.evaluate("(() => { HCO.tickOn = 1; for (let i = 0; i < 9; i++) (i % 2 ? hLog : hSay)('much at once: ' + i); HCO.tickOn = 0; return 1; })()")
    w.run(20)
    a = [[q[0] for q in p.evaluate(STORY) if q[0].startswith('much at once')] for p in (h, g)]
    w.check('nine lines in one moment: all nine are in both chronicles, in the same order', len(a[0]) == 9 and a[0] == a[1], a)
    # (a friend who comes later has all of it too)
    w.add('g2', 'GUESTC')
    g2 = w.guests[1][1]
    w.run(30)
    a = [h.evaluate(STORY), g2.evaluate(STORY)]
    lack = [q[0] for q in a[0] if q[0] not in [r[0] for r in a[1]] and 'GUEST' not in q[0]]
    w.check('one who comes later finds the whole of it, each line once', not lack and all(q[3] == 1 for q in a[1]), [lack, [q for q in a[1] if q[3] != 1]])
    over(w)

if 'books' in PARTS:
    press_all("""(() => { const L = []; for (const T of hLedTabs()) { if (T.secs) { for (const s of T.secs) if (!s[3] || s[3]()) L.push('book|' + T.id + '|' + s[0]); } else L.push('book|' + T.id); } return L; })()""", 'the books')

if 'people' in PARTS:
    press_all("HS.folk.map(f => 'book|town|people|' + f.n)", 'the people, each of them chosen')

if 'realm' in PARTS:
    press_all("(() => { const L = []; for (let i = 0; i < 5; i++) L.push('realm|' + i); L.push('realm|3||1', 'realm|3||2', 'realm|4|' + HS.rivals.length, 'wartable', 'table'); for (const k of ['hold', 'camp', 'den', 'grove']) { const s = HC.sites.find(q => q.kind === k); if (s) { HS.seen[s.reg] = 1; L.push('table|' + s.id, 'table|' + s.id + '|1|scout'); } } return L; })()", 'the realm and the war table')

if 'cards' in PARTS:
    press_all("(() => { const L = []; for (const k of ['0p', 'gw', 'ge', ...Object.keys(HS.lots)]) { L.push('card|' + k); if (HS.lots[k] && ['forge', 'sawmill'].includes(HS.lots[k].k)) L.push('card|' + k + '|1'); } return L; })()", "the buildings' cards")

if 'phone' in PARTS:
    # a friend on a phone: somebody far off calls. Whichever way they are, the arrow toward them stands on none of the
    # touch screen's own buttons (a thumb would lie on it), and is drawn all the same
    w = Wire(phone=True); h, g = w.host, w.guest
    h.evaluate(CALM); g.evaluate(CALM); w.run(30)
    UNDER = """() => { syncMobileControls(); render(1); render(1); const r = cv.getBoundingClientRect(), k = cv.width / r.width / VS.ui, S = HCO.signs || [];
      const B = [...document.querySelectorAll('#movePad, .touchButton, .touchPill')].map(e => [e.id, e.getBoundingClientRect()]).filter(q => q[1].width && q[1].height).map(([n, b]) => [n, (b.left - r.left) * k, (b.top - r.top) * k, b.width * k, b.height * k]);
      return { n: S.length, on: S.flatMap(s => B.filter(b => s.tip[0] > b[1] - 4 && s.tip[0] < b[1] + b[3] + 4 && s.tip[1] > b[2] - 4 && s.tip[1] < b[2] + b[4] + 4).map(b => b[0])), of: B.length }; }"""
    seen = []
    for d in range(12):
        h.evaluate("d => { const u = HU.cmd, v = d / 6 * Math.PI, m = hMid(); u.x = u.px = m + Math.cos(v) * 900; u.y = u.py = HPLAN.fire + 40 + Math.sin(v) * 900; u.mx = null; u.path = null; HCO.callT = -1e6; hCoCall(); }", d)
        w.run(12); seen.append([d * 30] + list(g.evaluate(UNDER).values()))
    w.shot(g, 'hearth_together_phone.png')
    w.check("a call from any side: its arrow is drawn, and stands on none of the phone's own buttons", all(q[1] >= 1 and not q[2] and q[3] >= 6 for q in seen), seen)
    w.check("...and one arrow for one friend: who calls again from elsewhere is where they called last", all(q[1] == 1 for q in seen) and g.evaluate("HCO.calls.filter(q => q.n).length") == 1, [[q[1] for q in seen], g.evaluate("HCO.calls.length")])
    over(w)

print('errors on the page: %d   checks that failed: %d' % (errs, bad))
sys.exit(1 if errs or bad else 0)
