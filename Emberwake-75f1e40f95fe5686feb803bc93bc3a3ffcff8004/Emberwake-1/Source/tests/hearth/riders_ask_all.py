# A rider from another warden asks the whole town (16-hearth/99-questions.js). In a shared town the card stands in every
# game, each as soon as its own screen is free for one, and whoever answers first answers for the town: with three pages
# joined by a wire worked by hand (helpers/wire.py), and every answer given by the mouse on its button.
#
#   come in since   a card put up in a town played alone is put to a friend who comes in while it stands, and theirs counts
#   while busy      the host reads in a panel: the rider comes all the same, nothing open is shut, and a friend answers
#   at once         two answers on the wire together: the first counts, the other comes to nothing
#   the host's      answered where the town runs, it goes from the others' screens. One whose screen was busy gets it later
#   what it costs   a price the store cannot meet is grey in every game, and open again with it; pressed after the store was
#                   emptied, nothing is paid, and it is put again as it stands. Taken back at the gate, in every game
#   popups off      a friend without QUEST POPUPS is not shown an offer; a debt come due is put to them as to everyone. Off
#                   where the town runs, a rider still comes for a friend who has them on, and goes home once nobody has
#   peace, made     a peace made meanwhile takes the offer back; one who may not answer any more has it taken off their screen
#   two columns     a lord who has lost heart: a friend takes the tribute
#   their own       a friend's own question goes first, and the rider's comes back after it
#   alone again     the friends gone while it stands, it holds the day, and is answered as in a town played alone
#   the last ember  a Last Hearth gone cold with friends in it: each is told once, and plays on; rekindled once alone
# Picture: hearth_riders_ask.png (the card on a friend's page).
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from wire import Wire

# (CARD: the card that is up, in words. CLEAN: nothing else on the screen. SAID: how often the chronicle has a line with
# those words. WHERE: the middle of the button of that name, on the page)
EACH = """(() => {
  window.CARD = () => { const A = TOWN.ask; return A ? { title: A.title, lines: A.lines.map(l => Array.isArray(l) ? l[0] : l), opts: A.opts.map(o => [o[0], o[2] ? 1 : 0]), cols: (A.cols || []).map(q => [q.title, q.text, q.btn]) } : null; };
  window.CLEAN = () => { G.bannerQ.length = 0; G.banner = null; TOWN.report = null; TOWN.repq = []; HUI.toasts.length = 0; closeUI(); return 1; };
  window.SAID = s => TOWN.log.filter(e => e.text.includes(s)).reduce((n, e) => n + (e.n || 1), 0);
  window.WHERE = tag => { render(1); render(1); const r = cv.getBoundingClientRect(), k = r.width / cv.width, q = HITS.filter(h => h.tag === tag).pop(); return q ? [Math.round(r.left + (q.x + q.w / 2) * VS.ui * k), Math.round(r.top + (q.y + q.h / 2) * VS.ui * k)] : null; };
  return CLEAN(); })()"""
# (CALM: no raid, no card, nobody at peace or cowed or owed anything. OWE: that rival's next rider, of that kind. BAND: a
# band from that rival on the road, a little way into its march, with a rider ahead of it who asks for tribute. CARTS: how
# often so much iron has been put in the store since: a deed done meanwhile brings some as well)
HOST = """(() => {
  HS.lit = 1; HS.come = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; window.hSitesTick = () => {}; window.hWayTick = () => {}; window.hWildTick = () => {};
  window.__put = []; { const f0 = hAdd; hAdd = function (k, n) { __put.push([k, n]); return f0.apply(this, arguments); }; } window.CARTS = n => __put.filter(q => q[0] === 'iron' && q[1] === n).length;
  window.CALM = () => { __put.length = 0; for (const u of HU.list) if (u.team >= 3) u.gone = true; HS.raid = null; HS.nextRaid = 1e12; TOWN.ask = null; if (typeof hTqOff === 'function') hTqOff(); TOWN.log.length = 0;
    HS.rivals.forEach((r, i) => { delete HU.truce[3 + i]; Object.assign(r, { truce: 0, cd: 0, cowed: 0, owe: null, asked: 0, termsT: 0, out: 0, grudge: 0, down: 0 }); }); Object.assign(hTies(), { meek: [], debt: [], owed: {}, sack: {}, heart: {} }); for (const k of ['food', 'wood', 'iron']) HS.stock[k] = 200; return CLEAN(); };
  window.OWE = (i, kind) => { CALM(); if (kind === 'debt') hTies().debt.push({ ri: i, k: 'part', p: { food: 7, wood: 5, iron: 0 }, d: hTownDay() }); HS.rivals[i].owe = kind; return HS.rivals[i].hold; };
  window.BAND = i => { CALM(); HS.raids = Math.max(1, HS.raids); const rv = HS.rivals[i]; rv.str = Math.max(3, rv.str); const R = hRaidStart(undefined, i); R.free = 1; R.seen = 1; R.t = BALANCE_CONFIG.envoy.tribute.after; HS.nextRaid = 1e12; const r0 = Math.random; Math.random = () => .01; try { hTributeTick(); } finally { Math.random = r0; } CLEAN(); return R.rider; };
  return CALM(); })()"""
TRUCE = "HS.rivals.map(r => r.truce > hTownDay() ? 1 : 0)"
TITLE = "TOWN.ask ? TOWN.ask.title : null"


def press(p, tag):
    """The mouse on the button of that name, as a player clicks it. Says whether there was one."""
    at = p.evaluate("t => WHERE(t)", tag)
    if at:
        p.mouse.click(at[0], at[1])
        p.evaluate("render(1); render(1)")
    return bool(at)


def clean():
    for p in pages:
        p.evaluate("CLEAN(); TOWN.log.length = 0; 0")


w = Wire(guests=0, quests=True)
h = w.host
h.evaluate("COOP.role = ''; COOP.me = ''; 0")   # (nobody has been asked in yet: a town played alone)
h.evaluate(EACH); h.evaluate(HOST)

# ---------------- a friend has come in since ----------------
hold = h.evaluate("OWE(0, 'peace')")
a = h.evaluate("(() => { for (let i = 0; i < 4; i++) tick(); return [CARD(), hearthSpeed(), hCoOn()]; })()")
w.check('in a town played alone a rider\'s card holds the day, as it always did', bool(a[0]) and a[0]['title'] == 'A RIDER FROM ' + hold.upper() and a[1:] == [0, False], a)
b = w.add('g1', 'GUESTB'); b.evaluate(EACH)
c = w.add('g2', 'GUESTC'); c.evaluate(EACH)
pages = [h, b, c]
w.run(20)
q = [p.evaluate("CARD()") for p in pages]
w.check('friends who come in while it stands have it before them too, with the same words and the same answers', q[1] == q[0] and q[2] == q[0] and q[0] == a[0], q)
w.shot(b, 'hearth_riders_ask.png')
more = h.evaluate("BALANCE_CONFIG.envoy.peace.iron"); CARTS = 'CARTS(%d)' % more
ok = press(b, 'btn:TAKE THE PEACE'); w.pump(); w.run(20); iron = [round(p.evaluate("HS.stock.iron")) for p in pages]
r = {'ask': [p.evaluate(TITLE) for p in pages], 'truce': [p.evaluate(TRUCE)[0] for p in pages], 'carts': h.evaluate(CARTS), 'said': [p.evaluate("SAID('Their cart of iron is in the store')") for p in pages]}
w.check('a friend takes the peace: it holds in every game, their iron is in the store, the card is gone, and all are told once', ok and r == {'ask': [None] * 3, 'truce': [1] * 3, 'carts': 1, 'said': [1] * 3} and iron == [iron[0]] * 3 and iron[0] >= 200 + more, [r, iron])

# ---------------- the host reads in a panel; and two answers at once ----------------
h.evaluate("OWE(1, 'peace')"); clean(); ui = h.evaluate("(() => { hLedger('quests', 'log'); return UI.open; })()"); w.run(20)
q = [h.evaluate("[UI.open, " + TITLE + ", !!HTQ.A]"), b.evaluate(TITLE), c.evaluate(TITLE)]
w.check('the host reads in a panel, and the rider comes all the same: nothing of theirs is shut, and the friends have the card', bool(ui) and q[0] == [ui, None, True] and q[1] == q[2] and str(q[1]).startswith('A RIDER FROM'), q)
ok = [press(b, 'btn:TAKE THE PEACE'), press(c, 'btn:SEND BACK')]; w.pump(); w.run(20); h.evaluate("closeUI()"); w.run(20)
r = {'ask': [p.evaluate(TITLE) for p in pages], 'truce': [p.evaluate(TRUCE)[1] for p in pages], 'carts': h.evaluate(CARTS), 'grudge': h.evaluate("HS.rivals[1].grudge"), 'said': [p.evaluate("[SAID('Their cart of iron is in the store'), SAID('with nothing')]") for p in pages]}
w.check('two answers on the wire at once: the first counts, once, the other comes to nothing, and the host is not asked again', ok == [True, True] and r == {'ask': [None] * 3, 'truce': [1] * 3, 'carts': 1, 'grudge': 0, 'said': [[1, 0]] * 3}, r)

# ---------------- answered where the town runs ----------------
h.evaluate("OWE(0, 'peace')"); clean(); b.evaluate("hLedger('quests', 'log'); 0"); w.run(20)
q = [p.evaluate(TITLE) for p in pages]; b.evaluate("closeUI()"); w.run(20); late = b.evaluate(TITLE)
w.check('a friend who reads in a panel is asked once it is shut', q[1] is None and q[0] == q[2] == late and str(late).startswith('A RIDER FROM'), [q, late])
ok = press(h, 'btn:SEND BACK'); w.run(20)
r = {'ask': [p.evaluate(TITLE) for p in pages], 'grudge': h.evaluate("HS.rivals[0].grudge"), 'said': [p.evaluate("SAID('goes back to ')") for p in pages]}
w.check('the host sends the rider back: the card goes from every screen, and all are told once', ok and r == {'ask': [None] * 3, 'grudge': 1, 'said': [1] * 3}, r)

# ---------------- what it costs, and the band at the gate ----------------
rider = h.evaluate("BAND(0)"); clean(); h.evaluate("HS.stock.food = HS.stock.wood = 0; 0"); w.run(20)
PAY = "TOWN.ask ? TOWN.ask.opts[0][2] ? 1 : 0 : null"
g0 = [p.evaluate(PAY) for p in pages]; h.evaluate("HS.stock.food = HS.stock.wood = 400; 0"); w.run(20); g1 = [p.evaluate(PAY) for p in pages]
w.check('a demand ahead of a band: what the store cannot pay is grey in every game, and open again once it can', rider == 'tribute' and g0 == [1] * 3 and g1 == [0] * 3, [rider, g0, g1])
h.evaluate("HS.stock.food = HS.stock.wood = 0; 0"); ok = press(b, 'btn:PAY'); w.pump(); w.run(20)
r = [[p.evaluate(PAY) for p in pages], h.evaluate("HS.rivals[0].truce"), h.evaluate("[Math.round(HS.stock.food), Math.round(HS.stock.wood)]")]
w.check('pressed on a friend\'s page when the store has been emptied since: nothing is paid, no peace, and it is put to them again as it stands', ok and r[0] == [1] * 3 and r[1] == 0 and max(r[2]) < 5, r)
h.evaluate("for (const g of HS.raid.groups) g.st = 'out'; HS.raid.st = 'on'; 0"); w.run(20)
r = [[p.evaluate(TITLE) for p in pages], [p.evaluate("SAID('Too late for their rider')") for p in pages]]
w.check('their band is at the gate: the card is taken back in every game, and all are told once', r == [[None] * 3, [1] * 3], r)

# ---------------- QUEST POPUPS off in a friend's game ----------------
c.evaluate("SETTINGS.hQuest = false; 0"); h.evaluate("OWE(0, 'peace')"); clean(); w.run(20); q = [p.evaluate(TITLE) for p in pages]
w.check('a friend with QUEST POPUPS off is not shown an offer; the others are', bool(q[0]) and q[1] == q[0] and q[2] is None, q)
h.evaluate("OWE(0, 'debt')"); clean(); w.run(20); q = [p.evaluate("CARD()") for p in pages]; food = h.evaluate("HS.stock.food")
ok = press(c, 'btn:PAY'); w.pump(); w.run(20); r = [[p.evaluate(TITLE) for p in pages], round(food - h.evaluate("HS.stock.food")), [p.evaluate("SAID('The rest is paid')") for p in pages]]
w.check('a debt come due is put to them all the same, and they may pay it for the town', bool(q[0]) and q[1] == q[0] and q[2] == q[0] and q[0]['opts'][0][0].startswith('PAY THE REST') and ok and r[0] == [None] * 3 and 6 <= r[1] <= 9 and r[2] == [1] * 3, [q[2], r])
c.evaluate("SETTINGS.hQuest = true; 0")
h.evaluate("SETTINGS.hQuest = false; 0"); c.evaluate("SETTINGS.hQuest = false; 0"); w.run(10); h.evaluate("OWE(1, 'peace')"); clean(); w.run(20); q = [p.evaluate(TITLE) for p in pages]; on = h.evaluate("SETTINGS.hQuest")
ok = press(b, 'btn:TAKE THE PEACE'); w.pump(); w.run(20); r = [h.evaluate(TRUCE)[1], [p.evaluate("SAID('Their cart of iron is in the store')") for p in pages]]
w.check('off where the town runs: a rider comes all the same for the friend who has them on, and only to them', q[0] is None and str(q[1]).startswith('A RIDER FROM') and q[2] is None and on is False and ok and r == [1, [1] * 3], [q, on, r])
h.evaluate("OWE(0, 'peace')"); clean(); w.run(20); q = [b.evaluate(TITLE), h.evaluate("!!HTQ.A")]; b.evaluate("SETTINGS.hQuest = false; 0"); w.run(20); r = [b.evaluate(TITLE), h.evaluate("!!HTQ.A")]
h.evaluate("OWE(1, 'peace')"); clean(); w.run(20); s = [[p.evaluate(TITLE) for p in pages], h.evaluate("!!HTQ.A")]
w.check('... and once nobody in the town has them on the rider goes home, and no other comes to ask', str(q[0]).startswith('A RIDER FROM') and q[1] and r == [None, False] and s == [[None] * 3, False], [q, r, s])
for p in pages:
    p.evaluate("SETTINGS.hQuest = true; 0")
w.run(10)

# ---------------- a peace made meanwhile; and one who may no longer answer ----------------
h.evaluate("OWE(0, 'peace')"); clean(); w.run(20); q = [p.evaluate(TITLE) for p in pages]; h.evaluate("HS.rivals[0].truce = Math.ceil(hTownDay()) + 4; 0"); w.run(20)
r = [[p.evaluate(TITLE) for p in pages], [p.evaluate("SAID('has gone home')") for p in pages]]
w.check('a peace made with them meanwhile: the offer is taken back from every screen, and all are told once', bool(q[0]) and q == [q[0]] * 3 and r == [[None] * 3, [1] * 3], [q, r])
h.evaluate("OWE(0, 'peace')"); clean(); w.run(20); q = [p.evaluate(TITLE) for p in pages]; h.evaluate("COOP.peers.get('g1').permission = 'spectator'; 0"); w.run(20); r = [p.evaluate(TITLE) for p in pages]; h.evaluate("COOP.peers.get('g1').permission = 'partner'; 0"); w.run(20); s = [p.evaluate(TITLE) for p in pages]
w.check('one who may not answer for the town any more has it taken off their screen, and back once they may', q == [q[0]] * 3 and bool(q[0]) and r == [q[0], None, q[0]] and s == q, [q, r, s])

# ---------------- two columns; a friend's own question first ----------------
h.evaluate("OWE(1, 'peace'); hTies().heart[1] = 1; 0"); clean()
own = b.evaluate("(() => { hTermsAsk(HS.rivals[0]); return TOWN.ask && TOWN.ask.title; })()"); w.run(20); q = [p.evaluate("CARD()") for p in pages]; s0 = h.evaluate("['food', 'wood', 'iron'].map(k => HS.stock[k])")
w.check('a lord who has lost heart: the two offers stand side by side on a friend\'s page as on the host\'s', bool(q[0]) and [k[0] for k in q[0]['cols']] == ['A LONG PEACE', 'TRIBUTE'] and q[2] == q[0], q)
w.check('a friend with a question of their own up is not disturbed', str(own).startswith('TERMS WITH') and q[1]['title'] == own, [own, q[1] and q[1]['title']])
n = b.evaluate("(() => { const A = TOWN.ask, o = A.opts[A.opts.length - 1]; TOWN.ask = null; o[1](); return o[0]; })()"); w.run(10); back = b.evaluate(TITLE)
w.check('... and has the rider\'s before them once their own is answered', n == 'NOT NOW' and back == q[0]['title'], [n, back])
ok = press(c, 'btn:heart tribute'); w.pump(); w.run(20); s1 = h.evaluate("['food', 'wood', 'iron'].map(k => HS.stock[k])")
r = [[p.evaluate(TITLE) for p in pages], [p.evaluate(TRUCE)[1] for p in pages], [p.evaluate("SAID('pays tribute')") for p in pages], min(y - x for x, y in zip(s0, s1)) > 0]
w.check('a friend takes the tribute: it is in the store, there is peace, and all are told once', ok and r == [[None] * 3, [1] * 3, [1] * 3, True], [r, s0, s1])

# ---------------- the end of a Last Hearth, with friends in it ----------------
h.evaluate("CALM(); HS.mode = 'last'; HS.cold = 99999; HS.ended = 1; G.dirty = true; hCoTellAll(); 0"); clean(); cold = 'THE LAST HEARTH IS COLD'
ok = [w.until(p, "TOWN.ask && TOWN.ask.title === '%s'" % cold, 600) for p in pages]; q = [p.evaluate("CARD()") for p in pages]
w.check('a Last Hearth gone cold with friends in it: every one of them is told, and may stay', ok == [True] * 3 and all(x and [o[0] for o in x['opts']] == ['STAY HERE FOR NOW'] and 'open it by yourself' in x['lines'][2] for x in q), q)
w.shot(c, 'hearth_last_all.png')
ok = [press(p, 'btn:STAY HERE') for p in pages]; w.run(400); r = [[p.evaluate(TITLE) for p in pages], h.evaluate("HS.ended")]
w.check('... once: it does not come back while they are in it together', ok == [True] * 3 and r == [[None] * 3, 1], [ok, r])
h.evaluate("HS.mode = 'classic'; HS.cold = 0; HS.ended = 0; G.dirty = true; hCoTellAll(); 0"); w.run(40)

# ---------------- alone again ----------------
h.evaluate("OWE(0, 'peace')"); clean(); w.run(20); q = [p.evaluate(TITLE) for p in pages]
w.cut('g1'); w.cut('g2'); a = h.evaluate("(() => { for (let i = 0; i < 4; i++) tick(); return [" + TITLE + ", hCoOn(), hearthSpeed()]; })()"); left = [p.evaluate(TITLE) for p in (b, c)]
w.check('the friends gone while it stands: it is on their screens no more, and holds the day in the town that is played alone again', bool(q[0]) and q == [q[0]] * 3 and a == [q[0], False, 0] and left == [None, None], [q, a, left])
ok = press(h, 'btn:TAKE THE PEACE'); a = h.evaluate("(() => { for (let i = 0; i < 4; i++) tick(); return [" + TITLE + ", " + TRUCE + "[0], SAID('Their cart of iron is in the store')]; })()")
w.check('and is answered as it always was', ok and a == [None, 1, 1], a)
a = h.evaluate("(() => { CALM(); HS.mode = 'last'; HS.cold = 99999; HS.ended = 1; for (let i = 0; i < 100; i++) tick(); const A = CARD(); TOWN.ask = null; HS.mode = 'classic'; HS.cold = 0; HS.ended = 0; return A; })()")
w.check('the same Last Hearth, played alone: the ember is there to be carried on', bool(a) and a['title'] == cold and [o[0] for o in a['opts']] == ['REKINDLE THE EMBER'], a)
w.done()
