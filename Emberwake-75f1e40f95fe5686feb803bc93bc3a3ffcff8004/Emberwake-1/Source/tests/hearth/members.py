# Everyone in a shared town is a member of it, with the same say (16-hearth/99-members.js). What was the host's alone to
# decide is asked of the town by anyone, done where it runs, and told back; a squad takes its orders from whoever
# recruited it; GIVE reaches only someone standing beside you; the members stand under one heading, and nobody is marked
# as the host; what a member's warden does is heard by whoever stands near enough, fainter with the distance, and not
# at all with OTHERS' SOUNDS off; and the town is kept by every member who came in with its code: as a town of their own,
# which the code opens with nobody else in it, which gives way to a copy further on, and which goes on when the game it
# ran on leaves (the same over real message boards: tests/hearth/kept.py). Pages joined by a wire worked by hand
# (helpers/wire.py).
#
# In parts, all of them by default: python3 tests/hearth/members.py asks squads give panel hear copy
import re, sys, time
import os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from wire import Wire

PARTS = sys.argv[1:] or ['asks', 'squads', 'give', 'panel', 'hear', 'copy']
bad = errs = 0


def over(w):
    global bad, errs
    for e in w.errs[:12]:
        print('   ' + e[:600])
    bad += w.bad
    errs += len(w.errs)
    w.close()


# nothing hostile about, and nothing that comes by itself
CALM = "for (const u of HU.list) if (u.team !== 0) u.gone = true; HSITE.ambT = HU.t + 1e6; HBESTS.t = HU.t + 1e6; HWAY.beat = HU.t; 0"
FEED = "TOWN.feed.map(f => f.text)"
# every word drawn on the screen now
WORDS = """(() => { const fs = { drawText, textS, textO }, L = []; for (const k in fs) window[k] = function (c, s) { L.push(String(s)); return fs[k].apply(this, arguments); };
  try { render(1); render(1); } finally { for (const k in fs) window[k] = fs[k]; } return L; })()"""
# the word 'host' (the name HOSTA is not it)
HOST = re.compile(r'host(?!a)', re.I)
# whose each squad is, as this page has it: [may I order it, its leader's name ('' with none)]
LEAD = "[0, 1, 2].map(i => [hSqCan(i), HS.sq[i].ld ? hSqLeadN(i) : ''])"


def order(page, bits, o, x=0, y=0):
    """An order given on that page to the squads chosen (bits), as the wheel gives it; the choice is put back."""
    return page.evaluate("([bits, o, x, y]) => { const s = HARMY.sel; HARMY.sel = bits; const r = hOrder(o, x, y); HARMY.sel = s; return r; }", [bits, o, x, y])


if 'asks' in PARTS:
    # a moot hall, a store half full, silver, and a day's offers on the realm's market
    w = Wire(setup="""for (const k of ['council']) { const key = '4' + HB[k].row; HS.lots[key] = { k, lv: 2, up: 0, b: 0, seed: 3, acc: 0 }; delete HS.ruins[key]; }
      for (const r of HRES) HS.stock[r] = round(hCap() * .5); HS.realm.ag = 900; hRealmMarketDay([]); hDirty(); 0""")
    h, g = w.host, w.guest
    for p in (h, g):
        p.evaluate(CALM)
    w.run(60, 20)
    w.town()
    miss = [p.evaluate("Object.keys(HMEM_ASK).filter(n => typeof HCO.f0[n] !== 'function' || typeof globalThis[n] !== 'function')") for p in (h, g)]
    w.check('everything a member may ask of the town is something the game knows how to do', miss == [[], []], miss)
    who = [h.evaluate("hCoPeers().map(P => [P.permission, hMemKeyOk(P.mk) === P.mk && !!P.mk])"), g.evaluate("[COOP.permission, !!HMEM.mk, HMEM.mb.length, HMEM.mb.map(q => q[1])]")]
    w.check('a friend who comes in is a member like any other: a partner, with a key of their own, and told who else is here', who == [[['partner', True]], ['partner', True, 2, ['HOSTA', 'GUESTB']]], who)

    # ---- the council
    t = g.evaluate("(() => { const T = HTECH.find(T => !hResearchWhy(T)); return T ? T.id : null; })()")
    r = g.evaluate("id => id ? [hResearch(hTechOf(id)), HS.res ? HS.res.id : null] : null", t)
    w.pump(); w.run(30)
    a = [p.evaluate("HS.res ? HS.res.id : null") for p in (h, g)]
    w.check('a friend sets the council to work: it is asked of the town, nothing of it is done in their own game first, and it is done where the town runs and told back', bool(t) and r == [True, None] and a == [t, t], [t, r, a])
    said = [p.evaluate(FEED) for p in (h, g)]
    w.check('... and what the council begins is said to both, with no word of a host who decides', all(any(q.startswith('The council sets to work: ') for q in L) for L in said) and not any(HOST.search(q) for L in said for q in L), said)

    # ---- the realm's market
    lot = g.evaluate("(() => { const q = HS.realm.mk.l.find(q => q.k === 's' && !hRealmBuyWhy(q)); return q ? [q.id, q.g, q.n, hRealmCost(q.n, q.p)] : null; })()")
    ag0 = h.evaluate("HS.realm.ag")
    r = g.evaluate("id => { const q = HS.realm.mk.l.find(q => q.id === id); return [hRealmBuy(q), HS.realm.ag, HS.realm.mk.l.includes(q)]; }", lot[0]) if lot else None
    w.pump(); w.run(40)
    a = [p.evaluate("id => [HS.realm.ag, HS.realm.mk.l.some(q => q.id === id), HS.realm.cart.length]", lot[0]) for p in (h, g)] if lot else None
    w.check("a friend buys at the realm's market: the town's silver pays for it, the cart sets out, and both have it so",
            bool(lot) and r == [True, ag0, True] and abs(a[0][0] - (ag0 - lot[3])) < .11 and a[0][1] is False and a[0][2] >= 1 and a[1][1] is False and abs(a[1][0] - a[0][0]) < .11 and a[1][2] == a[0][2], [lot, ag0, r, a])

    # ---- whoever comes up the road
    h.evaluate("(() => { const ev = hEvStart('peddler'); ev.deals = [0, 1, 5]; ev.done = [0, 0, 0]; hDirty(); return 1; })()")
    w.town()
    j = g.evaluate("(() => { const ev = HS.life && HS.life.ev, E = BALANCE_CONFIG.village.events.peddler; return ev && ev.k === 'peddler' ? ev.deals.findIndex(i => !hLack(hC(E[i].give))) : -2; })()")
    r = g.evaluate("j => [hEvDeal(j), HS.life.ev.done[j]]", j) if j >= 0 else None
    w.pump(); w.run(40)
    a = [p.evaluate("j => HS.life && HS.life.ev ? HS.life.ev.done[j] : null", j) for p in (h, g)] if j >= 0 else None
    w.check('a friend strikes a bargain with a peddler who came to the town: for the town, where it runs, and both have it struck', j >= 0 and r == [True, 0] and a == [1, 1] and any(q.startswith('A bargain with the peddler: ') for q in g.evaluate(FEED)), [j, r, a, g.evaluate(FEED)[:4]])
    r = g.evaluate("hEvSend()")
    w.pump(); w.run(40)
    a = [p.evaluate("!!(HS.life && HS.life.ev)") for p in (h, g)]
    w.check('... and sends them on their way, for everyone', r is True and a == [False, False], [r, a])

    # ---- the warden's own voice
    at = h.evaluate("(() => { const q = HARMY.q[0]; return [Math.round(q.cx) + 20, Math.round(q.cy) + 10]; })()")
    g.evaluate("([x, y]) => { const u = HU.cmd; u.x = u.px = x; u.y = u.py = y; return 1; }", at)
    w.run(40)
    r = g.evaluate("hRally()")
    w.pump(); w.run(10)
    a = h.evaluate("[HARMY.q[0].rally > HU.t, HARMY.rally > 0]")
    w.check('a friend rallies the squads about them: it is their warden the squads hear, where the town runs', r is True and a == [True, True], [at, r, a])

    # ---- what nobody could do is not done, whoever asks
    n0 = h.evaluate("[HS.res && HS.res.id, HS.realm.ag, HS.realm.mk.l.length]")
    g.evaluate("""() => { const P = hCoHP(); let q = 9000; for (const [f, a] of [['hResearch', ['no such thing']], ['hResearch', [null]], ['hRealmBuy', [1e9, 'wood', 1, 1, 's']], ['hRealmPost', ['s', 'wood', 1e9, 1]], ['hRealmPost', ['x', 'wood', 5, 1]],
      ['hRealmEnvoy', [99]], ['hSwear', [-1]], ['hOrder', ['dance', 0, 0, 0, 7]], ['hEvDeal', [0]], ['hConMoveTo', ['nowhere', 0, 0, 0]], ['hDismiss', ['Nobody']]]) sendTo(P, { t: 'Hrpc', q: ++q, f, a }); return 1; }""")
    w.pump(); w.run(30)
    n1 = h.evaluate("[HS.res && HS.res.id, HS.realm.ag, HS.realm.mk.l.length]")
    w.check('a message asking for what the game does not know, or the town cannot do, changes nothing', n1 == n0, [n0, n1])
    over(w)

if 'squads' in PARTS:
    # (helpers/hearth.py GROWN, before anyone came: the host recruited Squads I and II; III is made up of soldiers moved there, and nobody leads it)
    w = Wire(guests=2)
    h = w.host; g = w.guests[0][1]; g2 = w.guests[1][1]
    for p in (h, g, g2):
        p.evaluate(CALM)
    w.run(260, 20)
    w.town()   # (they have all finished their training, and the friends' pages know it)
    a = [p.evaluate(LEAD) for p in (h, g, g2)]
    w.check('a squad takes its orders from whoever recruited it, and one nobody leads from anyone: so each page has it', a == [[[True, 'HOSTA'], [True, 'HOSTA'], [True, '']], [[False, 'HOSTA'], [False, 'HOSTA'], [True, '']], [[False, 'HOSTA'], [False, 'HOSTA'], [True, '']]], a)
    kb = h.evaluate("hCoPeers().map(P => P.mk)")

    # ---- whoever recruits a soldier leads them
    n0 = h.evaluate("HS.army.length")
    r = g.evaluate("hTrain('blade')")
    w.pump(); w.run(30); w.town()
    a = h.evaluate("[HS.army.length, HS.army[HS.army.length - 1].sq, HS.sq.map(Q => Q.ld)]")
    w.check("a friend recruits a soldier: the recruit joins a squad nobody led, and it is that friend's from then on (not the host's)", r is True and a[0] == n0 + 1 and a[1] == 2 and a[2][2] == kb[0] and a[2][0] == a[2][1] != kb[0], [r, n0, a, kb])
    a = [p.evaluate(LEAD) for p in (h, g, g2)]
    w.check('... and every page knows whose it is', a == [[[True, 'HOSTA'], [True, 'HOSTA'], [False, 'GUESTB']], [[False, 'HOSTA'], [False, 'HOSTA'], [True, 'GUESTB']], [[False, 'HOSTA'], [False, 'HOSTA'], [False, 'GUESTB']]], a)

    # ---- its leader orders it; nobody else does
    for p in (h, g2):
        p.evaluate("TOWN.feed.length = 0; 0")
    r = [order(h, 4, 'hold', 0, 0), order(g2, 4, 'hold', 0, 0)]
    w.pump(); w.run(10)
    said = [p.evaluate(FEED) for p in (h, g2)]
    w.check("the others' orders are not taken, where the town runs or in a friend's game, and each is told whose the squad is", r == [False, False] and all('Squad III takes its orders from GUESTB.' in L for L in said), [r, said])
    o0 = h.evaluate("[HS.sq[2].o, HS.sq[2].x, HS.sq[2].y]")
    g2.evaluate("sendTo(hCoHP(), { t: 'Hrpc', q: 9100, f: 'hOrder', a: ['hold', 0, 0, 0, 4] }); 0")   # (a game that asks all the same)
    w.pump(); w.run(10)
    o1 = h.evaluate("[HS.sq[2].o, HS.sq[2].x, HS.sq[2].y]")
    w.check('... nor when a game asks the town for it all the same: who may order is looked at where the town runs', o1 == o0, [o0, o1])
    at = h.evaluate("[hMid() + 260, HPLAN.fire + 60]")
    g.evaluate("([x, y]) => { const u = HU.cmd; u.x = u.px = x; u.y = u.py = y; return 1; }", at)
    w.run(40)
    r = order(g, 4, 'follow')
    w.pump(); w.run(10)
    a = h.evaluate("[HS.sq[2].o, HS.sq[2].fw, hSqFollows(HARMY.q[2]) === hCoPeers()[0].cu, hSqFollows(HARMY.q[0]) === HU.cmd]")
    w.check('FOLLOW ME from its leader: the squad follows them, not whoever runs the town', r is True and a == ['follow', kb[0], True, True], [r, a, kb])
    d0 = h.evaluate("(() => { const q = HARMY.q[2], c = hCoPeers()[0].cu; return Math.round(Math.hypot(q.cx - c.x, q.cy - c.y)); })()")
    w.run(600, 20)
    d1 = h.evaluate("(() => { const q = HARMY.q[2], c = hCoPeers()[0].cu, m = HU.cmd; return [Math.round(Math.hypot(q.cx - c.x, q.cy - c.y)), Math.round(Math.hypot(q.cx - m.x, q.cy - m.y))]; })()")
    w.check('... and walks to where they stand, across the town from the host', d1[0] < 110 and d1[0] < d0 and d1[1] > 120, [d0, d1])
    w.check("... and a friend's game says whom it goes with", g2.evaluate("hSqWithN(2)") == 'GUESTB' and g.evaluate("hSqWithN(2)") == '' and h.evaluate("hSqWithN(2)") == 'GUESTB', [p.evaluate("hSqWithN(2)") for p in (h, g, g2)])

    # ---- the muster: between squads, and out of arms, only whoever may order them
    nm = h.evaluate("HS.army.find(a => a.sq === 2).n")
    r = [p.evaluate("n => { const a = HS.army.find(a => a.n === n); return [hArmyTo(a, 0), a.sq]; }", nm) for p in (g2, h)]
    w.pump(); w.run(10)
    w.check('a soldier is moved between squads only by whoever may order both', r == [[False, 2], [False, 2]] and h.evaluate("n => HS.army.find(a => a.n === n).sq", nm) == 2, r)

    # ---- their leader goes: the squad holds where it stands, and takes anyone's orders
    w.cut('g1')
    w.run(30)
    a = h.evaluate("[HS.sq[2].o, HS.sq[2].fw, HS.sq[2].ld === '%s', hSqCan(2)]" % kb[0])
    w.check('the leader leaves the town: the squad that followed them holds where it stands, and is still theirs', a == ['hold', '', True, True], a)
    r = order(g2, 4, 'post')
    w.pump(); w.run(10)
    w.check('... and while they are away it takes its orders from anyone', g2.evaluate("hSqCan(2)") is True and r is True and h.evaluate("HS.sq[2].o") == 'post', [r, h.evaluate("HS.sq[2].o")])
    over(w)

if 'give' in PARTS:
    w = Wire()
    h, g = w.host, w.guest
    for p in (h, g):
        p.evaluate(CALM)
        p.evaluate("HWD.bankT = HU.t + 1e9; 0")   # (what is carried stays in the hands: nothing goes into the store by itself)
    R = h.evaluate("BALANCE_CONFIG.coop.giveR")
    w.check('GIVE reaches a circle one longhouse wide about you (four building cells of 24 across: 48 from its middle)', R == 48, R)
    h.evaluate("(() => { for (const r of HRES) HS.pack[r] = 0; HS.pack.wood = 9; return 1; })()")
    # (the friend a long way off)
    g.evaluate("(() => { const u = HU.cmd; u.x = u.px = hMid() - 120; u.y = u.py = HPLAN.fire + 40; return 1; })()")
    w.run(40)
    pid = h.evaluate("hCoPeers()[0].id")
    r = h.evaluate("id => { hCoGive(id, 'wood', 5); return [HS.pack.wood, HCO.gifts.size, hCoGiveNear(id), !!hCoGiveNearest()]; }", pid)
    w.pump(); w.run(20)
    w.check('from across the square nothing is handed over, and N (GIVE) finds nobody to give to', r == [9, 0, False, False] and g.evaluate("(HS.pack.wood | 0)") == 0, [r, g.evaluate("HS.pack.wood | 0")])
    h.evaluate("id => { HCO.give = { to: id }; return 1; }", pid)
    w.run(4); h.evaluate("render(1); render(1); 0")
    w.check('... and a card to give from is put down again when they are not beside you', h.evaluate("!HCO.give"), h.evaluate("HCO.give"))
    # (just outside the circle, then just inside)
    for d, near in ((R + 6, False), (R - 6, True)):
        g.evaluate("d => { const u = HU.cmd, c = hCoWardens()[0].u; u.x = u.px = c.x - d; u.y = u.py = c.y; return 1; }", d)
        w.run(40)
        a = h.evaluate("id => { const c = hCoPeers()[0].cu; return [Math.round(Math.hypot(c.x - HU.cmd.x, c.y - HU.cmd.y)), hCoGiveNear(id)]; }", pid)
        w.check('%d steps apart: %s' % (d, 'near enough to give' if near else 'not near enough'), abs(a[0] - d) <= 3 and a[1] is near, a)
    r = h.evaluate("id => { hCoGive(id, 'wood', 5); return HS.pack.wood; }", pid)
    w.pump(); w.run(30)
    w.check('beside them, what is given is handed over', r == 4 and g.evaluate("HS.pack.wood | 0") == 5, [r, g.evaluate("HS.pack.wood | 0")])
    # (a game that says it gave from far off: whether they stand together is looked at where the town runs)
    g.evaluate("(() => { const u = HU.cmd; u.x = u.px = hMid() - 200; u.y = u.py = HPLAN.fire + 60; return 1; })()")
    w.run(40)
    w0 = h.evaluate("HS.pack.wood | 0")
    g.evaluate("(() => { const k0 = HCOK().giveR; BALANCE_CONFIG.coop.giveR = 1e6; hCoGive('h', 'wood', 3); BALANCE_CONFIG.coop.giveR = k0; return 1; })()")
    w.pump(); w.run(40)
    a = [h.evaluate("HS.pack.wood | 0"), g.evaluate("HS.pack.wood | 0")]
    w.check('... and a gift sent from far off is not taken: the giver has it back', a == [w0, 5], [w0, a])
    over(w)

if 'panel' in PARTS:
    w = Wire(guests=2)
    h = w.host; g = w.guests[0][1]; g2 = w.guests[1][1]
    for p in (h, g, g2):
        p.evaluate(CALM)
        p.evaluate("SETTINGS.hFold = {}; 0")
    said = [p.evaluate("HCOV.L.map(q => q.s).filter(s => s.startsWith('You stand in the town'))") for p in (g, g2)]
    w.check('coming in, each is told who they stand in the town with: everyone there, named alike, and nobody as its host',
            said == [['You stand in the town with HOSTA. The store is shared; your pack, your arms and your salves are your own.'], ['You stand in the town with HOSTA and GUESTB. The store is shared; your pack, your arms and your salves are your own.']], said)
    w.beside()
    for p, n, names in ((h, 3, ['GUESTB', 'GUESTC']), (g, 3, ['HOSTA', 'GUESTC']), (g2, 3, ['HOSTA', 'GUESTB'])):
        L = p.evaluate(WORDS)
        tags = p.evaluate("HITS.map(q => q.tag || '').filter(Boolean)")
        w.check('the members stand under one heading on %s page, MEMBERS %d, each with their name, GIVE and CALL' % ("the running game's" if p is h else "a friend's", n),
                ('MEMBERS %d' % n) in L and all(any(q == nm for q in L) for nm in names) and 'btn:members fold' in tags and 'btn:GIVE' in tags, [q for q in L if 'MEMBER' in q or 'HOST' in q or 'GUEST' in q][:12])
        w.check('... and nothing on it says who is the host', not any(HOST.search(q) for q in L), [q for q in L if HOST.search(q)])
    # ---- folded: the heading alone
    for p in (h, g):
        ok = p.evaluate("(() => { const b = HITS.find(q => q.tag === 'btn:members fold'); if (!b) return 0; b.fn(); return 1; })()")
        L = p.evaluate(WORDS)
        tags = p.evaluate("HITS.map(q => q.tag || '').filter(Boolean)")
        w.check('folded, the heading alone stands: no plates, no GIVE', ok == 1 and 'MEMBERS 3' in L and 'btn:GIVE' not in tags and 'btn:members fold' in tags and not any(q in ('GUESTB', 'GUESTC') for q in L), [ok, [q for q in L if 'MEMBER' in q or 'GUEST' in q], tags[:12]])
        p.evaluate("(() => { const b = HITS.find(q => q.tag === 'btn:members fold'); b.fn(); return 1; })()")
        L = p.evaluate(WORDS)
        w.check('... and unfolded they are back', any(q == 'GUESTC' for q in L), [q for q in L if 'GUEST' in q])
    # ---- the PLAY TOGETHER card: the same for everyone
    for p in (h, g):
        p.evaluate("(() => { UI.open = 'coop'; return 1; })()")
        L = p.evaluate(WORDS); s = ' '.join(L)
        tags = p.evaluate("HITS.map(q => q.tag || '').filter(Boolean)")
        p.evaluate("closeUI(); 0")
        w.check("PLAY TOGETHER on %s page: who is in the town, no (host), no roles to hand out, nobody to remove" % ("the running game's" if p is h else "a friend's"),
                'IN THIS TOWN: ' in s and not HOST.search(s) and 'NEW JOIN DEFAULT' not in s and not any('REMOVE' in q or q in ('btn:PARTNER', 'btn:SPECTATOR', 'btn:VISITOR') for q in tags), [s[:260], tags])
    over(w)

if 'hear' in PARTS:
    w = Wire(guests=2)
    h = w.host; g = w.guests[0][1]; g2 = w.guests[1][1]
    P3 = (h, g, g2)
    # (no sound is made in a test's browser: what each page would have played from another's warden, and how loud, is kept)
    for p in P3:
        p.evaluate(CALM)
        p.evaluate("(() => { window.__heard = []; const f0 = sfxFar; sfxFar = function (n, k) { __heard.push([n, Math.round(k * 100) / 100]); return f0.apply(this, arguments); }; SETTINGS.hHear = true; return 1; })()")
    PUT = "([dx, dy]) => { const u = HU.cmd; u.x = u.px = hMid() + 30 + dx; u.y = u.py = HPLAN.fire + 34 + dy; return 1; }"
    FRESH = "(() => { HEAR.last = {}; for (const P of COOP.peers.values()) P.sndT = 0; window.__heard.length = 0; return 1; })()"
    ROLL = "(() => { const u = HU.cmd; u.stam = 100; HWD.rbuf = HU.t; return 1; })()"
    SENT = "(window.__out || []).filter(s => String(s).includes('Hsnd')).length"

    def stand(*spots):
        """Each warden where it is put (steps from one spot in the square), any roll over, and every page told of it."""
        w.run(24)
        for p, at in zip(P3, spots):
            p.evaluate(PUT, list(at))
        w.run(40)
        for p in P3:
            p.evaluate(FRESH)

    def roll(p):
        """That page's warden rolls, asked for as the key asks for it. What each page heard of it: [the sound, how loud]."""
        p.evaluate(ROLL)
        w.run(3, 1); w.pump()
        return [[q for q in x.evaluate("window.__heard.splice(0)") if q[0] == 'dodge'] for x in P3]

    stand((0, 0), (0, 0), (0, 0))
    a = roll(g)
    w.check('a friend rolls beside the others: both hear it, whole, and the one who rolled is not played it a second time', a == [[['dodge', 1]], [], [['dodge', 1]]], a)
    stand((0, 0), (0, 0), (-180, 0))
    a = roll(g)
    k = a[2][0][1] if len(a[2]) == 1 else None
    w.check('from 180 steps off it comes fainter (a quarter as loud, about), and from beside as loud as ever', a[0] == [['dodge', 1]] and k is not None and .1 < k < .4, a)
    stand((0, 0), (0, 0), (-500, 0))
    a = roll(g)
    w.check('out of earshot nothing of it is heard', a[0] == [['dodge', 1]] and a[1] == [] and a[2] == [], a)
    # (their steps, as they walk about: each foot as it comes down, by whoever is in earshot)
    # (the host's warden a little to one side: walked into, they are pushed a step themselves, and that is heard too)
    stand((20, -30), (0, 0), (-500, 0))
    g.evaluate("keys.KeyD = true; 0")
    for _ in range(8): w.run(8, 4); time.sleep(.04)
    g.evaluate("keys.KeyD = false; 0"); w.run(6)
    a = [[q for q in p.evaluate("window.__heard.splice(0)") if q[0].startswith('foot')] for p in P3]
    w.check("a friend's steps are heard as they walk beside you, and not from out of earshot; they are not played to the one who walks a second time", len(a[0]) >= 1 and all(k > .3 for _, k in a[0]) and a[1] == [] and a[2] == [], [a[0][:4], a[1][:2], a[2][:2]])
    stand((600, 0), (0, 0), (-500, 0))
    g.evaluate(ROLL); g.evaluate("tick(); tick(); tick(); 0")
    n = [g.evaluate("HU.cmd.st"), g.evaluate(SENT)]
    w.pump()
    w.check('with nobody in earshot a game says nothing of its sounds to the others', n[0] == 'roll' and n[1] == 0, n)
    stand((0, 0), (0, 0), (0, 0))
    g.evaluate("sfx('pickup', 0); sfx('heal', 0); sfx('dodge', 0); 0")
    n = g.evaluate(SENT)
    w.pump()
    w.check("a sound of the game that is not the warden's own doing (a press on a card, the town's news) is told to nobody", n == 0, n)
    # ---- nothing of it is lost: a runner's every step (a foot comes down each 130 thousandths of a second), a roll begun as a
    # foot comes down, and the steps of two who walk in time with one another
    n = g.evaluate("(() => { const f0 = sendTo, p0 = Object.getOwnPropertyDescriptor(performance, 'now'); let T = 1e6, n = 0; performance.now = () => T; sendTo = (P, m) => { if (m.t === 'Hsnd') n++; }; HEAR.last = {}; try { for (let i = 0; i < 10; i++) { T += 130; hHearTell('footgrass'); } } finally { sendTo = f0; if (p0) Object.defineProperty(performance, 'now', p0); else delete performance.now; } return n; })()")
    w.check("each step of a friend who runs is told, not every other one", n == 10, n)
    n = h.evaluate("(() => { const P = [...COOP.peers.values()].find(q => q.cu); P.sndT = 0; window.__heard.length = 0; for (const s of ['footgrass', 'dodge', 'guard', 'footgrass']) hHearIn(P, { n: s }, true); return window.__heard.splice(0).map(q => q[0]); })()")
    w.pump()
    w.check('a roll or a guard as their foot comes down is heard with the step; the same sound at once is heard once', n == ['footgrass', 'dodge', 'guard'], n)
    n = h.evaluate("(() => { const L = hCoPeers().map(P => P.cu), was = [AC, master, SFX.footgrass, muted, sfxHush]; let n = 0; for (const k of Object.keys(sfxLast)) if (k.startsWith('footgrass')) delete sfxLast[k]; AC = { createGain: () => ({ gain: { value: 0 }, connect() {} }) }; master = {}; muted = sfxHush = false; SFX.footgrass = () => { n++; }; try { for (const u of L) { u.x = HU.cmd.x + 20; u.y = HU.cmd.y; hHeard('footgrass', u); } const two = n; hHeard('footgrass', L[0]); return [L.length, two, n]; } finally { [AC, master, SFX.footgrass, muted, sfxHush] = was; } })()")
    w.check("one friend's step does not silence another's that comes down with it", n == [2, 2, 2], n)
    for p in P3: p.evaluate(FRESH)
    # ---- the setting: each game's own
    rows = h.evaluate("hCalmRows().map(r => [r[0], r[1]])")
    off = h.evaluate("""(() => { const row = () => hCalmRows().find(r => r[0] === "OTHERS' SOUNDS"); row()[2](); return [hHearOn(), row()[1]]; })()""")
    a = roll(g)
    w.check("OTHERS' SOUNDS stands in the settings, ON to begin with. Put OFF, that game hears nothing of the others; the others still hear one another",
            ["OTHERS' SOUNDS", 'ON'] in rows and off == [False, 'OFF'] and a == [[], [], [['dodge', 1]]], [rows, off, a])
    h.evaluate("SETTINGS.hHear = true; 0")
    fit =h.evaluate("[200, 320, 720].map(uh => { const L = hCalmRows(), rh = clamp(floor((uh - 42) / L.length), 16, 19); return 24 + L.length * rh + 6 <= uh; })")
    w.check('the settings card, a row longer, still stands whole on a screen 200 high', fit == [True, True, True], fit)
    # ---- whoever's game runs the town is heard like anyone else
    stand((0, 0), (0, 0), (-180, 0))
    a = roll(h)
    w.check('the member whose game runs the town is heard like anyone else: whole beside them, fainter from 180 steps', a[0] == [] and a[1] == [['dodge', 1]] and len(a[2]) == 1 and .1 < a[2][0][1] < .4, a)
    # ---- what a game sends is looked at where it is heard
    stand((0, 0), (0, 0), (0, 0))
    g.evaluate("(() => { const P = hCoHP(); for (const n of ['horn', 'drum', 'deny', 7, null, 'x'.repeat(4000)]) sendTo(P, { t: 'Hsnd', n }); for (let i = 0; i < 40; i++) sendTo(P, { t: 'Hsnd', n: 'heal' }); return 1; })()")
    w.pump()
    a = [x.evaluate("window.__heard.splice(0)") for x in P3]
    w.check("a sound that is not a warden's own to make (a horn, a drum) is neither played nor passed on, and forty at once are heard as one", a == [[['heal', 1]], [], [['heal', 1]]], a)
    over(w)

if 'copy' in PARTS:
    class MidWire(Wire):
        """A wire whose friends say which browser they are, as a real game's hello does (a member's key: 99-members.js)."""
        MIDS = {'g1': 'AAAAAAAA', 'g2': 'BBBBBBBB'}

        def hello(self, gid, name):
            dict(self.guests)[gid].evaluate("m => { SETTINGS.mid = m; return 1; }", self.MIDS[gid])
            self.host.evaluate("([id, name, mid]) => { const P = COOP.peers.get(id); onRaw(P, JSON.stringify({ t: 'hello', v: NETV, n: name, sk: 0, ht: 0, tr: 0, mid })); return P.ok; }", [gid, name, self.MIDS[gid]])

    w = MidWire(guests=2, setup="SETTINGS.mid = 'HHHHHHHH'; 0")
    h = w.host; g = w.guests[0][1]; g2 = w.guests[1][1]
    # (nothing here goes out to a message board: what a page would look for by a code, and open under one, is written down)
    for p in (h, g, g2):
        p.evaluate(CALM)
        p.evaluate("(() => { window.__joins = []; window.__hosts = []; sigJoin = function (c) { __joins.push(c); }; sigHost = function (m) { __hosts.push(m); }; HWD.bankT = HU.t + 1e9; return 1; })()")
    # (the friends came in with the town's code, as far as their games know)
    code = h.evaluate("WORLD.gcode")
    for p in (g, g2):
        p.evaluate("COOP.lastCode = WORLD.gcode; 0")
    h.evaluate("HS.stock.wood = 123; HS.pack.stone = 55; hDirty(); 0")
    g.evaluate("(() => { for (const r of HRES) HS.pack[r] = 0; HS.pack.wood = 7; HS.gear.salve = 4; return 1; })()")
    g2.evaluate("(() => { for (const r of HRES) HS.pack[r] = 0; HS.pack.food = 3; return 1; })()")
    w.town()
    IN_OWN = "G.state === 'play' && WORLD.hearth === 1 && !WORLD.guest && !netGuest() && !!HS && !!HU.cmd"
    hh = h.evaluate("({ lots: Object.keys(HS.lots).length, folk: HS.folk.length, rk: (HS.day | 0) + (HS.dayP || 0), id: WORLD.id })")
    a = g.evaluate("[WORLD.gcode, HMEM.hk, HMEM.mk, hMemKeeps(), SAVE.list.length]")
    w.check("a friend's game knows the town's code and which browser the town runs in, and that it is to keep the town; nothing is kept yet",
            a == [code, 'HHHHHHHH', 'AAAAAAAA', True, 0], a)
    # ---- the town is kept
    g.evaluate("guestSave(); 0")
    KEPT = """(() => { const d = JSON.parse(LS.get(profileKey('w.' + WORLD.id)) || 'null'), m = SAVE.list.filter(q => q.id === WORLD.id), t = d && d.town, c = HU.cmd; if (!t || !m.length) return null;
      return { n: m.length, sh: [m[0].sh, d.sh], code: [m[0].gcode, d.gcode], hearth: [m[0].hearth, d.hearth], rk: m[0].rk, friend: d.friend === undefined, wood: t.stock.wood, pack: [t.pack.wood | 0, t.pack.stone | 0], salve: t.gear.salve,
        lots: Object.keys(t.lots).length, folk: t.folk.length, at: t.cmd ? [Math.abs(t.cmd.x - c.x) < 3, Math.abs(t.cmd.y - c.y) < 3] : null }; })()"""
    a = g.evaluate(KEPT)
    w.check('as they leave, or the line goes, the town is kept on their computer: a town of theirs, with its code, marked as one its members keep, as far on as it is where it runs',
            a is not None and a['n'] == 1 and a['sh'] == [1, 1] and a['code'] == [code, code] and a['hearth'] == [1, 1] and abs(a['rk'] - hh['rk']) < .02 and a['friend'], [a, hh])
    w.check('... the whole town (its store, its buildings, its people), with what is theirs in it as their own: their pack and salves, not those of whoever ran it, and their warden where it stood',
            a is not None and a['wood'] == 123 and a['pack'] == [7, 0] and a['salve'] == 4 and a['lots'] == hh['lots'] and a['folk'] == hh['folk'] and a['at'] == [True, True], [a, hh])
    g.evaluate("(() => { LS.del(profileKey('w.' + WORLD.id)); SAVE.list = SAVE.list.filter(q => q.id !== WORLD.id); TOWN.t = 1799; return 1; })()")
    w.run(1)
    a = g.evaluate("[TOWN.t, !!LS.get(profileKey('w.' + WORLD.id)), SAVE.list.filter(q => q.id === WORLD.id).length]")
    w.check('... and once a minute by itself', a == [1800, True, 1], a)
    a = g.evaluate("""(() => { const key = profileKey('w.' + WORLD.id), wipe = () => { LS.del(key); SAVE.list = SAVE.list.filter(q => q.id !== WORLD.id); }, kept = () => !!LS.get(key) || SAVE.list.some(q => q.id === WORLD.id);
      const code = COOP.lastCode, hk = HMEM.hk, out = []; wipe(); COOP.lastCode = ''; guestSave(); out.push(kept()); COOP.lastCode = code; HMEM.hk = coopMid(); guestSave(); out.push(kept()); HMEM.hk = hk; guestSave(); out.push(kept()); return out; })()""")
    w.check("it is not kept by a friend who did not come in with the code, nor beside the save of the game it runs on (a second window of the same browser)", a == [False, False, True], a)
    a = h.evaluate("[WORLD.sh | 0, window.__hosts.length]")
    w.check('where it runs, a town nobody has come into with its code is not one its members keep, and is not opened under its code by itself', a == [0, 0], a)
    # ---- whose kit comes in: the later of the kit kept at the last visit and what was yours in your own copy
    a = g.evaluate("""(() => { const key = profileKey('w.' + WORLD.id), kit = JSON.parse(LS.get(hCoKitKey())), d = JSON.parse(LS.get(key)), out = [typeof kit.at === 'number'];
      const put = (dt, wood) => { const e = JSON.parse(JSON.stringify(d)); e.savedAt = kit.at + dt; e.town.pack.wood = wood; LS.set(key, JSON.stringify(e)); };
      put(-1000, 99); out.push(hMemKitPick(kit) === kit);
      put(1000, 99); { const k = hMemKitPick(kit); out.push([k !== kit, k.pack.wood, k.gear.salve, k.at === kit.at + 1000]); }
      const hk = HMEM.hk; HMEM.hk = coopMid(); out.push(hMemKitPick(kit) === kit); HMEM.hk = hk; LS.set(key, JSON.stringify(d)); return out; })()""")
    w.check("coming in, your things are those of your last visit, or what was yours in your own copy of the town where that was played since (never the save of the browser the town runs in)",
            a == [True, True, [True, 99, 4, True], True], a)
    # ---- on the boards: how far on the town is, and who gives way
    a = h.evaluate("(() => { const o = { t: 'host', mode: 'world' }, b = { t: 'host', mode: 'br' }; sigSend(o); sigSend(b); SIG.sayT = 5; sigHostMsg({ t: 'who' }); return [o.q, b.q === undefined, SIG.sayT]; })()")
    w.check("the town's hello says how many are in it, how far on it is, and which browser and world it is; asked who has the town open, a game says so at once",
            a[0][0] == 2 and abs(a[0][1] - hh['rk']) < .02 and a[0][2:] == ['HHHHHHHH', hh['id']] and a[1] is True and a[2] == 0, a)
    RIVAL = """([n, dr, mid, o]) => { o = o || {}; const me = hMemRank(), md = SIG.mode, st = HMEM.stayT; SIG.mode = 'world'; if (o.stay) HMEM.stayT = performance.now() + 1e6; if (o.coming) SIG.guests.set('x', { ok: false, connT: performance.now() });
      hMemRival({ t: 'host', mode: 'world', v: o.v === undefined ? NETV : o.v, full: o.full ? 1 : 0, q: [n, me[1] + dr, mid, o.id || WORLD.id] });
      const y = HMEM.next === hMemYield; HMEM.next = null; SIG.mode = md; HMEM.stayT = st; SIG.guests.delete('x'); return y; }"""
    TABLE = [('a day further on, with nobody in it', [0, 1, 'ZZZZZZZZ', None], True), ('a day less far on, with three in it', [3, -1, '22222222', None], False),
             ('as far on, with more in it', [3, .01, 'ZZZZZZZZ', None], True), ('as far on, with fewer in it', [1, .01, '22222222', None], False),
             ('as far on with as many, and the lesser key', [2, -.01, '22222222', None], True), ('as far on with as many, and the greater key', [2, .01, 'ZZZZZZZZ', None], False),
             ('further on, in this very browser', [3, 1, 'HHHHHHHH', None], False), ('further on, another world', [3, 1, '22222222', {'id': 'other'}], False),
             ('further on, and full', [3, 1, '22222222', {'full': 1}], False), ('further on, of another version', [3, 1, '22222222', {'v': 1}], False),
             ('further on, after a way into it came to nothing', [3, 1, '22222222', {'stay': 1}], False), ('further on, while someone is on their way in here', [3, 1, '22222222', {'coming': 1}], False)]
    a = [h.evaluate(RIVAL, q[1]) for q in TABLE]
    w.check('another game with the town open: this one (two friends in it) gives way to one further on, or as far on with more in it or the lesser key, and to no other',
            a == [q[2] for q in TABLE], [[q[0], r] for q, r in zip(TABLE, a) if r != q[2]])
    AHEAD = """([dd, o]) => { o = o || {}; const c = hMemCopy(WORLD.id), code = COOP.lastCode, r0 = c.rk + dd; if (o.code) COOP.lastCode = o.code;
      const r = hMemAhead({ world: { id: o.id || WORLD.id, gc: WORLD.gcode, hm: o.hm || 'HHHHHHHH', hearth: 1 }, town: { day: Math.floor(r0), dayP: r0 - Math.floor(r0) } }); COOP.lastCode = code; return r ? r.id === WORLD.id : null; }"""
    TABLE = [('a day behind your own copy', [-1, None], True), ('a twentieth of a day behind it', [-.05, None], True), ('a hair behind it', [-.01, None], None), ('a hair ahead of it', [.01, None], None), ('a day ahead of it', [1, None], None),
             ('behind it, in this very browser', [-1, {'hm': 'AAAAAAAA'}], None), ('behind it, come into by another code', [-1, {'code': 'ZZZZZZZZZZ'}], None), ('behind it, another world', [-1, {'id': 'other'}], None)]
    a = [g.evaluate(AHEAD, q[1]) for q in TABLE]
    w.check('let into a town less far on than your own copy of it, you open yours instead (and theirs comes over); into any other you go',
            a == [q[2] for q in TABLE], [[q[0], r] for q, r in zip(TABLE, a) if r != q[2]])
    # ---- the town goes on
    a = [p.evaluate("(() => { const q = hMemLeaving(); return [q.code === WORLD.gcode, q.id === WORLD.id, q.mine, q.first]; })()") for p in (g, g2)]
    w.check('should the town be lost, each friend has the code to look for it by and their own copy, and the one with the least key is first', a == [[True, True, True, True], [True, True, True, False]], a)
    # (the line to the second friend goes: not the first of those left, they look for the town by its code, a little later)
    w.cut('g2')
    a = g2.evaluate("[G.state, !!HMEM.back, COOP.retry && COOP.retry.town, COOP.retry && HMEM.back && COOP.retry.code === HMEM.back.code, COOP.err, joinStatus().text]")
    g2.wait_for_function("window.__joins.length >= 1", timeout=20000)
    j = g2.evaluate("window.__joins.slice()")
    w.check("the line to the town is lost: the JOIN screen says so, naming nobody, and the town is looked for by its code",
            a[:5] == ['join', True, 1, True, ''] and 'the town' in a[5] and 'HOSTA' not in a[5] and not HOST.search(a[5]) and j == [code], [a, j])
    g2.evaluate("sigGuestFail('No game is open with that code. Check it with your friend, who needs PLAY TOGETHER open.'); 0")
    g2.wait_for_function(IN_OWN, timeout=60000)
    g2.wait_for_function("window.__hosts.length >= 1", timeout=20000)
    a = g2.evaluate("[WORLD.id, WORLD.sh, WORLD.gcode, HS.stock.wood, Object.keys(HS.lots).length, HS.folk.length, HS.pack.food | 0, HMEM.stayT > performance.now(), window.__hosts[0], COOP.err]")
    w.check('nobody answers: their own copy of the town opens, the town as it was with their pack as it was, and asks to be open under its code by itself',
            a == [hh['id'], 1, code, 123, hh['lots'], hh['folk'], 3, False, 'world', ''], a)
    a = g2.evaluate("(() => { window.__hosts.length = 0; HMEM.shut = WORLD.id; HMEM.openAt = -1e9; return 1; })()")
    g2.wait_for_timeout(400)
    a = [g2.evaluate("window.__hosts.length")]
    g2.evaluate("HMEM.shut = ''; HMEM.openAt = -1e9; 0")
    g2.wait_for_function("window.__hosts.length >= 1", timeout=20000)
    w.check('... but not after STOP HOSTING, until PLAY TOGETHER is opened again', a == [0], a)
    # (the game the town ran on says goodbye: the first of those left opens their copy at once, with no look for the town first)
    w.run(40)
    w.town()
    # (the store is told once more first, so that both are read as of the same tick: it is told every coop.light ticks, and
    # whatever came into it between the last telling and the reading would be the host's alone, and no fault of anyone's)
    h.evaluate("(() => { for (const P of hCoPeers()) hCoSendLight(P); return 1; })()"); w.h2g()
    a = g.evaluate("[hMemLeaving().first, HS.stock.wood]") + [h.evaluate("HS.stock.wood")]   # (the store as this game last heard of it, and as it is where the town runs)
    h.evaluate("sendAll({ t: 'bye' }); 0"); w.h2g()
    g.wait_for_function(IN_OWN, timeout=60000)
    b = g.evaluate("[WORLD.id, WORLD.sh, WORLD.gcode, HS.stock.wood, Object.keys(HS.lots).length, HS.pack.wood | 0, HS.gear.salve, window.__joins.length]")
    w.check('the game the town ran on leaves: the first of those left stands in the town at once, in their own copy of it', a[0] is True and abs(a[1] - a[2]) <= 5 and b == [hh['id'], 1, code, a[1], hh['lots'], 7, 4, 0], [a, b])
    # (the first of those left, where the line was only lost: a look for the town first, which may be where it was)
    a = g2.evaluate("(() => { const code = WORLD.gcode, id = WORLD.id; quitToTitle(); G.state = 'join'; window.__joins.length = 0; hMemCarryOn({ code, id, mine: true, first: true }, 0); return [!!HMEM.back, COOP.retry]; })()")
    g2.wait_for_function("window.__joins.length >= 1", timeout=20000)
    j = g2.evaluate("window.__joins.slice()")
    g2.evaluate("sigGuestFail('That game is full.'); 0")
    g2.wait_for_function(IN_OWN, timeout=60000)
    b = g2.evaluate("[WORLD.id, HMEM.stayT > performance.now(), COOP.err]")
    w.check('the first of those left, with the line only lost, looks for the town once; turned away where it is, they are back in their own copy, and do not give way to that game for a while',
            a == [True, None] and j == [code] and b == [hh['id'], True, ''], [a, j, b])
    # (a code typed into JOIN A FRIEND that nobody answers)
    a = g2.evaluate("""(() => { const code = WORLD.gcode; quitToTitle(); G.state = 'join'; const out = [];
      SIG.code = 'ZZZZZZZZZZ'; sigGuestFail('No game is open with that code.'); out.push([!!HMEM.back, COOP.err]);
      SIG.code = code; sigGuestFail('That game is full.'); out.push([!!HMEM.back, COOP.err]);
      SIG.code = code; sigGuestFail('No game is open with that code.'); out.push([!!HMEM.back]); return out; })()""")
    g2.wait_for_function(IN_OWN, timeout=60000)
    b = g2.evaluate("[WORLD.id, COOP.err]")
    w.check("a code typed in that nobody answers: the town this computer keeps under that code is opened; a code it keeps no town for, or a game that is there and full, is said as it was",
            a == [[False, 'No game is open with that code.'], [False, 'That game is full.'], [True]] and b == [hh['id'], ''], [a, b])
    over(w)

print('errors on the page: %d   checks that failed: %d' % (errs, bad))
sys.exit(1 if errs or bad else 0)
