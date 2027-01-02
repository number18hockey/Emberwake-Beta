# A champion calls out the whole town (16-hearth/78-twists.js, 99-questions.js). In a shared town the challenge stands before
# every player, each with their own chance on it, and whoever takes it up is the one who meets him: with three pages joined
# by a wire worked by hand (helpers/wire.py).
#
#   the card        the same challenge on every screen; the odds are the reader's own, and one too hurt cannot take it up
#   a friend meets  they take it up with the mouse on their own card: it goes from the others', and all are told who went.
#                   Nobody else's blows count on him, the host's neither. He fights them, and they can beat him
#   a blow          a friend who strikes him while he waits for an answer has given it. Beaten, the town pays, and all are told
#   nobody          he waits his time, and comes on with the band; a friend may send him back as well
#   gone            whoever took it up leaves the town in the middle of it: they have walked away
#   alone           in a town played alone it is as it was: the day waits, and the words are 'you'
# Picture: hearth_duel_all.png (the card on a friend's page).
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from wire import Wire

# (CARD: the card that is up, in words. CLEAN: nothing else on the screen. SAID: how often the chronicle has a line with
# those words. WHERE: the middle of the button of that name, on the page. AT: the warden there. HURT: down to that share)
EACH = """(() => {
  window.CARD = () => { const A = TOWN.ask; return A ? { title: A.title, lines: A.lines.map(l => Array.isArray(l) ? l[0] : l), opts: A.opts.map(o => [o[0], o[2] ? 1 : 0]) } : null; };
  window.CLEAN = () => { G.bannerQ.length = 0; G.banner = null; TOWN.report = null; TOWN.repq = []; HUI.toasts.length = 0; closeUI(); return 1; };
  window.SAID = s => TOWN.log.filter(e => e.text.includes(s)).reduce((n, e) => n + (e.n || 1), 0);
  window.WHERE = tag => { render(1); render(1); const r = cv.getBoundingClientRect(), k = r.width / cv.width, q = HITS.filter(h => h.tag === tag).pop(); return q ? [Math.round(r.left + (q.x + q.w / 2) * VS.ui * k), Math.round(r.top + (q.y + q.h / 2) * VS.ui * k)] : null; };
  window.AT = (x, y) => { const u = HU.cmd; u.x = u.px = x; u.y = u.py = y; u.kx = u.ky = 0; TOWN.snap = 1; return 1; };
  window.HURT = k => { const u = HU.cmd; u.hp = Math.max(1, Math.floor(u.maxhp * k)); return u.hp; };
  return CLEAN(); })()"""
# (CALL: a raid from that rival with a champion who calls somebody out, its band well down the road and he at his place
# before the gate. The band's own march is begun anew each time, and nothing of the last one is left)
HOST = """(() => {
  HS.lit = 1; HS.come = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; window.hSitesTick = () => {}; window.hWayTick = () => {}; window.hWildTick = () => {}; for (const a of HS.army) a.tr = 0;
  HS.gate.w = { lv: 1, hp: HGATE[1].hp, down: 0 }; HS.gate.e = { lv: 1, hp: HGATE[1].hp, down: 0 }; hBlocksBuild();
  window.CALM = () => { for (const u of HU.list) if (u.team >= 3) u.gone = true; HS.raid = null; HTW.site = null; HTW.ram = null; HS.nextRaid = 1e12; TOWN.ask = null; hTqOff(); TOWN.log.length = 0;
    HS.rivals.forEach((r, i) => { delete HU.truce[3 + i]; Object.assign(r, { truce: 0, cd: 0, cowed: 0, owe: null, asked: 0, termsT: 0, out: 0, grudge: 0, down: 0, capDown: 0 }); }); for (const k of ['food', 'wood', 'iron']) HS.stock[k] = 120; return CLEAN(); };
  window.CALL = i => { CALM(); const rv = HS.rivals[i]; rv.str = Math.max(6, rv.str); HS.raids = Math.max(2, HS.raids); HTW.force = 'duel'; const R = window.RD = hRaidStart('assault', i); HTW.force = ''; if (!R || !R.tw) return 0; R.seen = 1;
    const g = R.groups[0]; g.x = hGateX(g.side) + g.side * 600; g.y = 184; g.pi = g.pts.length - 1; g.wait = 0; const T = R.tw; hDuelTick(R, T); if (T.u) { T.u.x = T.u.px = T.sx; T.u.y = T.u.py = T.sy; } CLEAN(); return T.st; };
  window.IS = () => { const R = RD, T = R.tw, u = T.u; return { st: T.st, who: T.who, id: u && u.id, x: u && u.x, y: u && u.y, side: T.side, hp: u && u.hp / u.maxhp, by: T.by ? hMemName(T.by) : '', nm: T.nm || '', how: T.how || '', gate: hGateName(T.side), leaving: R.leaving | 0, food: Math.round(HS.stock.food), wood: Math.round(HS.stock.wood) }; };
  return CALM(); })()"""
TITLE = "TOWN.ask ? TOWN.ask.title : null"


def press(p, tag):
    """The mouse on the button of that name, as a player clicks it. Says whether there was one."""
    at = p.evaluate("t => WHERE(t)", tag)
    if at:
        p.mouse.click(at[0], at[1])
        p.evaluate("render(1); render(1)")
    return bool(at)


def each(js):
    return [p.evaluate(js) for p in pages]


w = Wire(guests=2, quests=True)
h, (b, c) = w.host, [g for _, g in w.guests]
pages = [h, b, c]
for p in pages:
    p.evaluate(EACH)
h.evaluate(HOST)
w.run(20)
MID = h.evaluate("hMid()")
for i, p in enumerate(pages):
    p.evaluate("x => AT(x, 190)", MID - 30 + 30 * i)

# ---------------- the card ----------------
st = h.evaluate("CALL(1)"); b.evaluate("HURT(.5)"); c.evaluate("HURT(.2)"); w.run(40)
q, s = each("CARD()"), h.evaluate("IS()")
line = [(x or {}).get('lines', ['', ''])[1] for x in q]
w.check('a champion calls the town out: the challenge stands before every player', st == 'call' and all(q) and q[0]['title'].startswith('A CHALLENGE') and len({x['title'] for x in q}) == 1 and all([o[0] for o in x['opts']] == ['MEET ' + s['who'].upper(), 'REFUSE: THEY COME ON'] for x in q) and 'calls one of you out' in q[1]['lines'][0], [st, q])
pct = [int(x.split('(')[1].split('%')[0]) if '(' in x else -1 for x in line]
w.check('the chance on it is the reader\'s own: one at half their health has less of it than one who is whole', pct[0] > pct[1] >= 0 and line[1].startswith('You against ' + s['who']), line)
w.check('and one who is hurt to the point of yielding is told so, and cannot take it up', line[2] == 'You are too hurt to meet anyone now.' and q[2]['opts'][0][1] == 1 and q[2]['opts'][1][1] == 0 and q[0]['opts'][0][1] == q[1]['opts'][0][1] == 0, [line[2], q[2] and q[2]['opts']])
w.shot(b, 'hearth_duel_all.png')

# ---------------- a friend takes it up ----------------
b.evaluate("HURT(1)"); c.evaluate("HURT(1)"); w.run(20)
ok = press(b, 'btn:MEET'); w.pump(); w.run(20)
r = {'ask': each(TITLE), 'said': each("SAID('GUESTB goes out to ')"), 'st': h.evaluate("(() => { const s = IS(); return [s.st, s.by, s.nm]; })()")}
w.check('a friend takes it up on their own screen: the card goes from the others\', and all are told once who went', ok and r == {'ask': [None] * 3, 'said': [1] * 3, 'st': ['meet', 'GUESTB', 'GUESTB']}, r)
s = h.evaluate("IS()"); hx = s['x'] - s['side'] * 40
h.evaluate("x => AT(x, 184)", hx); c.evaluate("x => AT(x, 190)", hx); w.run(30)
one = h.evaluate("(() => { const u = RD.tw.u, a = u.hp; hHit(HU.cmd, u, 20, { kit: HKIT.sword }); return [a, u.hp]; })()")
c.evaluate("id => { const u = HCO.pups.get(id); hHit(HU.cmd, u, 20, { kit: HKIT.sword }); return 1; }", s['id']); w.pump(); w.run(20)
two = h.evaluate("IS()")
w.check('nobody else\'s blows count on him, the host\'s no more than another friend\'s, and it is still the one who went that he waits for', one[0] == one[1] and two['hp'] == 1 and two['st'] == 'meet', [one, two])
h.evaluate("x => AT(x, 190)", MID); c.evaluate("x => AT(x, 190)", MID + 30)
b.evaluate("x => AT(x, 184)", s['x'] - s['side'] * 90); w.run(30)
r = [h.evaluate("IS()"), each("SAID('Nobody else fights.')")]
w.check('face to face it begins, and only the one who fights is told how it goes', r[0]['st'] == 'fight' and r[1] == [0, 1, 0], r)
hp0 = b.evaluate("HU.cmd.hp"); hurt = w.until(b, "HU.cmd.hp < %s - 1" % hp0, 1500)
w.check('he goes for them, and his blows land in their own game', hurt and h.evaluate("IS().st") in ('fight', 'lost'), [hp0, b.evaluate("HU.cmd.hp"), h.evaluate("IS()")])
b.evaluate("HURT(1)"); w.run(10)
n = 0
while h.evaluate("IS().st") == 'fight' and n < 40:
    b.evaluate("""id => { const u = HCO.pups.get(id); HURT(1); if (!u) return 0; AT(u.x - 14, u.y); hHit(HU.cmd, u, 24, { kit: HKIT.sword }); return 1; }""", s['id'])
    w.pump(); w.run(10); n += 1
r = [h.evaluate("IS()"), each("SAID('GUESTB beat %s')" % s['who'])]
w.check('they have the better of him: he yields, the band turns for home, and all are told once who beat him', r[0]['st'] == 'won' and r[0]['leaving'] == 1 and r[1] == [1] * 3, [n, r])
card = h.evaluate("(() => { const R = RD; for (const g of R.groups) g.st = 'out'; R.st = 'on'; for (const u of R.units) if (!u.dead) u.gone = true; TOWN.report = null; TOWN.repq = []; hRaidEnd(R); return TOWN.report && TOWN.report.lines.map(l => Array.isArray(l) ? l[0] : l); })()")
w.check('and the raid\'s card names them', any(('GUESTB beat ' + s['who']) in x for x in card or []), card)

# ---------------- a blow is an answer; and what losing costs ----------------
st = h.evaluate("CALL(2)"); w.run(20); q = each(TITLE); s = h.evaluate("IS()")
c.evaluate("x => AT(x, 184)", s['x'] - s['side'] * 30); w.run(20)
c.evaluate("id => { const u = HCO.pups.get(id); hHit(HU.cmd, u, 12, { kit: HKIT.sword }); return 1; }", s['id']); w.pump(); w.run(20)
r = [each(TITLE), h.evaluate("IS()"), each("SAID('GUESTC goes out to ')")]
w.check('a friend strikes him while he waits for an answer: they have given it', st == 'call' and all(q) and r[0] == [None] * 3 and r[1]['st'] == 'fight' and r[1]['by'] == 'GUESTC' and r[1]['hp'] < 1 and r[2] == [1] * 3, [q, r])
cost = [int(120 * h.evaluate("BALANCE_CONFIG.twists.duel.take"))] * 2
c.evaluate("HURT(.2)"); w.run(20)
r = [h.evaluate("IS()"), each("SAID('had the better of GUESTC. The band takes %d food and %d wood')" % tuple(cost)), h.evaluate("(() => { const P = hCoPeers().find(P => P.name === 'GUESTC'); return [P.cu.inv > 0, P.cu.safeT > HU.t]; })()"), h.evaluate("[RD.paid.food, RD.paid.wood]")]
w.run(120); wood = each("Math.round(HS.stock.wood)")   # (what is in the store is told the others every so often)
w.check('down to a quarter they yield: the band takes its part of the store and goes, all are told once, and nobody touches them for a moment', r[0]['st'] == 'lost' and r[0]['leaving'] == 1 and r[1] == [1] * 3 and r[2] == [True, True] and r[3] == cost and max(wood) - min(wood) < 3, [cost, r, wood])

# ---------------- nobody, and a friend's no ----------------
for p in pages:
    p.evaluate("HURT(1); 0")
b.evaluate("x => AT(x, 190)", MID); c.evaluate("x => AT(x, 190)", MID + 30); st = h.evaluate("CALL(0)"); w.run(20); q = each(TITLE); wait = h.evaluate("BALANCE_CONFIG.twists.duel.wait")
w.run(wait - 60, 30); mid = [each(TITLE), h.evaluate("IS().st")]; w.run(120)
r = [each(TITLE), h.evaluate("IS().st"), each("SAID('has waited long enough')")]
w.check('nobody answers: he waits his time, and then the band comes on; the card is taken back everywhere, and all are told once', st == 'call' and all(q) and all(mid[0]) and mid[1] == 'call' and r == [[None] * 3, 'late', [1] * 3], [st, q, mid, r])
st = h.evaluate("CALL(1)"); w.run(20); ok = press(c, 'btn:REFUSE'); w.pump(); w.run(20)
r = [each(TITLE), h.evaluate("IS().st"), each("SAID('Nobody will meet ')")]
w.check('a friend sends him back for the town: the band comes on with him, and all are told once', st == 'call' and ok and r == [[None] * 3, 'refused', [1] * 3], [st, ok, r])

# ---------------- the one who took it up is gone; and alone again ----------------
st = h.evaluate("CALL(2)"); w.run(20); ok = press(b, 'btn:MEET'); w.pump(); w.run(10); s = h.evaluate("IS()"); b.evaluate("x => AT(x, 184)", s['x'] - s['side'] * 90); w.run(30); s = h.evaluate("IS()")
w.cut('g1'); pages.remove(b); w.run(30); r = [h.evaluate("IS()"), each("SAID('had the better of GUESTB')")]
w.check('whoever took it up leaves the town in the middle of it: they have walked away from him', ok and s['st'] == 'fight' and r[0]['st'] == 'lost' and r[0]['how'] == 'walked' and r[1] == [1] * 2, [st, s, r])
w.cut('g2'); pages.remove(c)
h.evaluate("COOP.role = ''; COOP.me = ''; 0"); st = h.evaluate("CALL(1)")
r = h.evaluate("(() => { for (let i = 0; i < 6; i++) tick(); return [CARD(), hearthSpeed(), hCoOn()]; })()")
w.check('in a town played alone the day waits for the answer, and the card says you', st == 'call' and bool(r[0]) and 'calls you out: you and ' in r[0]['lines'][0] and r[1:] == [0, False], r)
ok = press(h, 'btn:MEET'); r = h.evaluate("(() => { tick(); const s = IS(); return [s.st, s.by, s.nm, SAID('Go out to ')]; })()")
w.check('and it is yours to meet, as it always was', ok and r == ['meet', '', '', 1], r)
w.done()
