# Envoys, rivals and borders (brief 4.10). Checked here: a rider comes ahead of a band while it is still on the road
# (never once it is at your gate, never in the middle of a raid), with a card that waits for an answer and says what
# each answer does (REFUSE: "grudge +2: their next band is bigger", and it is), the counter-offers when the store
# cannot meet it (part now and part later, iron instead, or time), and the riders that come later to collect; a raid
# crushed at your gate, and their rider pays YOU; a raid broken, and the rider ahead of their next band asks for peace;
# an offer that no longer holds is taken back; a line for each rival (where their hall lies and whether it is on your
# war table yet, how strong, and why they feel as they do), on the cards and on the raid's own; the borders (a word as
# you leave your land, a ring round a rival's hall, a banner as you cross it); and in R > HEARTHS, by real clicks, the
# rivals with SEND AN ENVOY and SUE FOR PEACE, the card your envoy brings home (what was said, what changed), the
# Houses that ride with the rivals, a hearth's odds with the number, and "their food" said once.
import os, re, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

# (every string a frame draws, by drawText or by textS, the titles' hand: each is wrapped once, and two frames drawn)
DRAWN = """(() => { if (!window.__dt) { window.__dt = drawText; window.__ts = textS; drawText = function (c, s, ...a) { if (window.__on) window.__got.push(String(s)); return window.__dt.call(this, c, s, ...a); }; textS = function (c, s, ...a) { if (window.__on) window.__got.push(String(s)); return window.__ts.call(this, c, s, ...a); }; } window.__got = []; window.__on = 1; render(1); render(1); window.__on = 0; return window.__got; })()"""
# (CALM: no raid, no card, nobody at peace or cowed or owed anything. BAND: a band from rival ri on the road, as the
# director sends one, a little way into its march. UNTIL: ticks until a card is up (a banner standing holds it back).
# ASK: the card that is up, in words. FEED: what the town was told
# since the last MARK, from the log, which keeps more than the three lines on screen)
SETUP = """(() => {
  window.LUCK = (v, f) => { const r = Math.random; Math.random = () => v; try { return f(); } finally { Math.random = r; } };
  window.UNTIL = most => { let n = 0; while (!TOWN.ask && n < (most || 400)) { tick(); n++; } return n; };
  window.MARK = () => { window.__m = TOWN.log[0] || null; };
  window.CLEAR = () => { MARK(); G.bannerQ.length = 0; G.banner = null; const S = HS; if (S.raid) { for (const u of HU.list) if (u.team >= 3) u.gone = true; S.raid = null; } S.nextRaid = 1e9; TOWN.ask = null; TOWN.report = null; TOWN.repq = []; };
  window.CALM = () => { CLEAR(); HS.rivals.forEach((r, i) => { r.truce = 0; delete HU.truce[3 + i]; r.cd = 0; r.cowed = 0; r.owe = null; r.asked = 0; r.termsT = 0; r.out = 0; }); const T = hTies(); T.meek = []; T.debt = []; T.owed = {}; T.sack = {}; };
  window.BAND = (ri, keep) => { if (!keep) CALM(); else CLEAR(); const S = HS; S.raids = Math.max(1, S.raids); const rv = S.rivals[ri]; rv.str = Math.max(3, rv.str); const R = hRaidStart(undefined, ri); if (!R) return null; R.free = 1; R.t = BALANCE_CONFIG.envoy.tribute.after; S.nextRaid = 1e9; return R; };
  window.ASK = () => { const A = TOWN.ask; return A && { title: A.title, lines: A.lines.map(l => Array.isArray(l) ? l[0] : l), opts: A.opts.map(o => [o[0], !!o[2], o[4] || 'btn:' + o[0]]), hold: !!A.hold, speed: hearthSpeed() }; };
  window.FEED = () => { const o = []; for (const f of TOWN.log) { if (f === window.__m) break; o.push(f.text); } return o; };
  return 1; })()"""

t = Town()
t.grow(); t.step(300)
t.js("for (const a of HS.army) a.tr = 0; HS.nextRaid = 1e9; G.says = []; G.sayCur = null; closeUI()")
t.js(SETUP)
t.pg.mouse.move(1180, 620)   # (the pointer off the bar at the top, whose card it would open over the pictures)


def click(name):
    t.js("render(1); render(1)")
    at = [q for q in t.tags() if q[0] == name]
    if at:
        t.click(at[-1][1], at[-1][2])
    return bool(at)


# ---------------- a demand, ahead of their band: REFUSE ----------------
a = t.js("""(() => { const R = BAND(0), rv = HS.rivals[0]; if (!R) return null; Object.assign(HS.stock, { food: 0, wood: 0, iron: 90 }); rv.grudge = 0; hTies().why = [];
  const g0 = rv.grudge, size0 = hBandAt(rv, g0), more = hBandAt(rv, g0 + 2) - size0; LUCK(.01, () => hTributeTick()); const rider = R.rider; tick();
  return { rider, ask: ASK(), g0, size0, more, line: hRivalLine(rv), n0: R.n0, st: R.st, march: R.groups.every(g => g.st === 'march'), hold: rv.hold }; })()""")
q = a and a['ask']
t.check('a band on the road: a rider comes ahead of it while it still marches, and the game waits for an answer', bool(q) and a['rider'] == 'tribute' and a['march'] and q['title'] == 'A RIDER FROM ' + a['hold'].upper() and q['hold'] and q['speed'] == 0, a)
t.check('the card says how many are on the road, and what each answer does: REFUSE is grudge +2, and their next band bigger by so many', bool(q) and ('Their band is on the road, %d strong' % a['n0']) in q['lines'][0] and ('Refuse: grudge +2, this band comes on, and their next band is bigger, by about %d.' % a['more']) in q['lines'][1] and a['more'] >= 1, q)
t.check('and it carries the rival\'s own line: where their hall lies, how strong, how they feel', bool(q) and a['line'] in q['lines'] and (' lies ' in a['line']) and ('strength ' in a['line']), [a and a['line'], q and q['lines']])
t.check('the store cannot meet it: the counter-offers are on the card (part now, iron instead, time), and PAY waits', bool(q) and any(l.startswith('The store cannot meet it. Part now (') for l in q['lines']) and [o[0].split(':')[0] for o in q['opts']] == ['PAY', 'PART NOW', 'IN IRON', 'ASK FOR TIME', 'REFUSE'] and q['opts'][0][1] and q['opts'][4][0] == 'REFUSE: GRUDGE +2', q and q['opts'])
t.shot('hearth_envoys_tribute.png')
ok = click('btn:REFUSE')
r = t.js("""(() => { const rv = HS.rivals[0]; return { ask: !!TOWN.ask, g: rv.grudge, why: hRelWhyOf(rv), line: hRivalLine(rv), feed: FEED(), march: HS.raid && HS.raid.groups.some(g => g.st === 'march') }; })()""")
t.check('REFUSE, clicked: grudge +2, the reason kept, and their rival line says why', ok and not r['ask'] and r['g'] == a['g0'] + 2 and r['why'] == 'you sent their rider home with nothing' and 'angry because you sent their rider home with nothing' in r['line'] and any('the band comes on' in f for f in r['feed']), r)
# (a straight assault is the band whole: a probe, thieves or a pincer cut it or split it, so their count is not its size)
n = t.js("(() => { CLEAR(); const R = hRaidStart('assault', 0); const n0 = R && R.n0; CLEAR(); return [n0, hBandAt(HS.rivals[0], HS.rivals[0].grudge)]; })()")
t.check('and their next band is that much bigger: %d, from %d' % (n[0] or 0, a['size0']), n[0] == a['size0'] + a['more'] == n[1], [n, a['size0'], a['more']])

# ---------------- a card never stands under a banner, nor a banner over a card ----------------
# (the band's horn taken as heard: a near band, a probe, would sound it within the wait and stand its own banner in front
# of both, which is not what is checked here. Whether a banner stands with the card is read a tick after the card comes
# up: a banner of the town's own that falls due on that very tick, a lesson or a place made quiet, is held on the next)
bw = t.js("""(() => { const R = BAND(0); R.seen = 1; Object.assign(HS.stock, { food: 0, wood: 0 }); G.banner = { text: 'THE WORDS OF A BANNER', sub: 'standing', t: 0 }; LUCK(.01, () => hTributeTick()); tick(); const under = !!TOWN.ask; let n = 0; while (!TOWN.ask && n < 400) { tick(); n++; }
  const up = !!TOWN.ask; tick(); const was = hMsgBannerUp() && !!TOWN.ask; G.banner = { text: 'A BANNER THAT COMES AFTER', t: 0 }; tick(); tick(); const held = !hMsgBannerUp() && [G.banner, ...G.bannerQ].some(b => b && b.text === 'A BANNER THAT COMES AFTER'); CALM(); return [under, up, n, was, held]; })()""")
t.check('a rider\'s card waits out the banner standing, and a banner that comes while it is up waits for it', bw[0] is False and bw[1] is True and bw[2] > 100 and bw[3] is False and bw[4] is True, bw)

# ---------------- PART NOW, and the rest when it comes due ----------------
p = t.js("""(() => { const R = BAND(1), rv = HS.rivals[1]; if (!R) return null; const p = hTributePrice(rv); Object.assign(HS.stock, { food: Math.ceil(p.food * .5), wood: Math.ceil(p.wood * .5), iron: 0 }); LUCK(.01, () => hTributeTick()); tick(); window.P1 = p; return { p, ask: ASK() }; })()""")
t.check('with half the price in the store: PART NOW can be paid, IN IRON cannot', bool(p) and bool(p['ask']) and p['ask']['opts'][1][0].startswith('PART NOW') and not p['ask']['opts'][1][1] and p['ask']['opts'][2][1], p)
s0 = t.js("[HS.stock.food, HS.stock.wood]")
ok = click('btn:PART NOW')
d = t.js("""(() => { const rv = HS.rivals[1], T = hTies(); return { ask: !!TOWN.ask, truce: rv.truce, day: hTownDay(), debt: T.debt.map(D => [D.ri, D.k, D.d, D.p]), called: !!(HS.raid && HS.raid.called), store: [HS.stock.food, HS.stock.wood], half: [Math.ceil(P1.food * .5), Math.ceil(P1.wood * .5)], feed: FEED() }; })()""")
t.check('PART NOW, clicked: half is paid, the band turns back, and the rest is owed by a day named', ok and not d['ask'] and d['truce'] > d['day'] and d['called'] and [s0[0] - d['store'][0], s0[1] - d['store'][1]] == d['half'] and len(d['debt']) == 1 and d['debt'][0][:3] == [1, 'part', d['day'] + t.js("BALANCE_CONFIG.envoy.part.due")] and any('your word for the rest by day' in f for f in d['feed']), d)
e = t.js("""(() => { CLEAR(); HS.nextRaid = 1e9; const T = hTies(); T.debt[0].d = hTownDay(); Object.assign(HS.stock, { food: 150, wood: 250 }); UNTIL(); return ASK(); })()""")
t.check('the day comes: their rider comes for the rest (the peace still holds), and the card waits', bool(e) and ('sends for the rest of what you owe') in e['lines'][0] and e['speed'] == 0, e)
f0 = t.js("[HS.stock.food, HS.stock.wood]")
ok = click('btn:PAY')
f1 = t.js("[HS.stock.food, HS.stock.wood, hTies().debt.length, FEED()]")
t.check('PAY THE REST, clicked: paid, and nothing more is owed', ok and f0[0] - f1[0] == t.js("P1.food - Math.ceil(P1.food * .5)") and f0[1] - f1[1] == t.js("P1.wood - Math.ceil(P1.wood * .5)") and f1[2] == 0 and any('The rest is paid' in s for s in f1[3]), [f0, f1])

# ---------------- IN IRON ----------------
i = t.js("""(() => { const R = BAND(2), rv = HS.rivals[2]; if (!R) return null; const p = hTributePrice(rv), iron = Math.ceil((p.food + p.wood) / BALANCE_CONFIG.envoy.iron) + p.iron; Object.assign(HS.stock, { food: 0, wood: 0, iron: iron + 5 }); LUCK(.01, () => hTributeTick()); tick(); return { iron, ask: ASK() }; })()""")
ok = click('btn:PAY IN IRON')
j = t.js("[HS.stock.iron, HS.rivals[2].truce > hTownDay(), !!(HS.raid && HS.raid.called), !!TOWN.ask]")
t.check('IN IRON, clicked: %s iron instead, and the band turns back' % (i and i['iron']), bool(i) and ok and j[0] == 5 and j[1] and j[2] and not j[3], [i, j])

# ---------------- ASK FOR TIME, and the rider again, asking more ----------------
m = t.js("""(() => { const R = BAND(0), rv = HS.rivals[0]; if (!R) return null; Object.assign(HS.stock, { food: 0, wood: 0, iron: 0 }); LUCK(.01, () => hTributeTick()); tick(); window.P0 = hTributePrice(rv); return ASK(); })()""")
ok = click('btn:ASK FOR TIME')
k = t.js("""(() => { const rv = HS.rivals[0], T = hTies(); return { truce: rv.truce - hTownDay(), debt: T.debt.map(D => [D.ri, D.k, D.d - hTownDay(), D.p]), called: !!(HS.raid && HS.raid.called) }; })()""")
t.check('ASK FOR TIME, clicked: a day, the band turns back, and the price will come again a quarter more', ok and k['truce'] >= 1 and k['called'] and len(k['debt']) == 1 and k['debt'][0][1] == 'time' and k['debt'][0][3]['food'] >= t.js("P0.food * 1.25") - 1, k)
e = t.js("""(() => { CLEAR(); HS.nextRaid = 1e9; hTies().debt[0].d = hTownDay(); UNTIL(); return ASK(); })()""")
t.check('the time is up: their rider asks the more, and this time it is pay or refuse', bool(e) and 'You asked for time, and it has run out.' in e['lines'][0] and [o[0].split(':')[0] for o in e['opts']] == ['PAY', 'REFUSE'], e)
click('btn:REFUSE')

# ---------------- a raid crushed at your gate: they pay YOU ----------------
c = t.js("""(() => { const R = BAND(1), rv = HS.rivals[1]; if (!R) return null; for (const g of R.groups) g.st = 'out'; R.st = 'on'; R.dead = R.n0; for (const u of HU.list) if (u.team >= 3) u.gone = true; TOWN.report = null; TOWN.repq = [];
  hRaidEnd(R); const Rp = TOWN.report; return { title: Rp && Rp.title, l1: Rp && Rp.lines[1] && Rp.lines[1][0], line: hRivalLine(rv), owe: rv.owe, cowed: rv.cowed - hTownDay() }; })()""")
t.check('a raid crushed at your gate: its card carries their line, under the first', bool(c) and c['title'] == 'THE RAID IS BROKEN' and c['l1'] == c['line'] and 'cowed' in c['line'], c)
w = t.js("(() => { for (let i = 0; i < 5; i++) tick(); return !!TOWN.ask; })()")
t.js("TOWN.report = null; TOWN.repq = []")
g = t.js("(() => { UNTIL(); window.S0 = [HS.stock.iron, HS.stock.food, HS.stock.wood]; return ASK(); })()")
t.check('no rider while the raid\'s card is up; then theirs comes, and pays you: iron, food and wood, and days of peace', not w and bool(g) and 'and pays you to keep off theirs: ' in g['lines'][0] and g['opts'][0][0].startswith('TAKE IT: ') and g['speed'] == 0, [w, g])
ok = click('btn:TAKE IT')
h = t.js("(() => { const E = BALANCE_CONFIG.envoy.cowed, rv = HS.rivals[1]; return [HS.stock.iron - S0[0], HS.stock.food - S0[1], HS.stock.wood - S0[2], E.iron[0] + Math.round(E.iron[1] * rv.str), rv.truce - hTownDay(), !!TOWN.ask]; })()")
t.check('TAKE IT, clicked: their gift is in the store, and there is peace', ok and h[0] == h[3] and h[1] > 0 and h[2] > 0 and h[4] >= 1 and not h[5], h)

# ---------------- a raid broken: the rider ahead of their next band asks for peace ----------------
b = t.js("""(() => { const R = BAND(2), rv = HS.rivals[2]; if (!R) return null; rv.beat = 0; for (const g of R.groups) g.st = 'out'; R.st = 'on'; R.dead = Math.ceil(R.n0 * .5); for (const u of HU.list) if (u.team >= 3) u.gone = true;
  hRaidEnd(R); const meek = hTies().meek.includes(2); TOWN.report = null; TOWN.repq = []; const R2 = BAND(2, 1); R2.t = BALANCE_CONFIG.envoy.tribute.after; tick(); return { meek, owe: rv.owe, cowed: rv.cowed > hTownDay(), ask: ASK(), n0: R2.n0 }; })()""")
t.check('their last band broken (not crushed): the rider ahead of their next one comes asking for peace, with iron', bool(b) and b['meek'] and not b['cowed'] and bool(b['ask']) and ('Their band is on the road again, %d strong' % b['n0']) in b['ask']['lines'][0] and 'would sooner have peace' in b['ask']['lines'][0] and b['ask']['opts'][0][0] == 'TAKE THE PEACE', b)
ok = click('btn:TAKE THE PEACE')
z = t.js("[HS.rivals[2].truce > hTownDay(), !!(HS.raid && HS.raid.called), hTies().meek.includes(2), !!TOWN.ask]")
t.check('TAKE THE PEACE, clicked: peace, and their band turns back', ok and z == [True, True, False, False], z)

# ---------------- never in the middle of a raid; never once it no longer holds ----------------
v = t.js("""(() => { const R = BAND(0), rv = HS.rivals[0]; R.ask = 1; rv.owe = 'cowed'; rv.cowed = hTownDay() + 1; for (let i = 0; i < 30; i++) tick(); const mid = [!!TOWN.ask, HS.raid === R, rv.owe];
  CLEAR(); UNTIL(); const after = ASK(); TOWN.ask = null; return [mid, after && after.lines[0]]; })()""")
t.check('a rider owed comes after the raid is over, never in the middle of it', v[0] == [False, True, 'cowed'] and bool(v[1]) and 'pays you' in v[1], v)
s = t.js("""(() => { const R = BAND(0), rv = HS.rivals[0]; Object.assign(HS.stock, { food: 0, wood: 0 }); LUCK(.01, () => hTributeTick()); tick(); const up = !!TOWN.ask;
  for (const g of R.groups) g.st = 'out'; R.st = 'on'; tick(); return [up, !!TOWN.ask, FEED()]; })()""")
t.check('their band reaches your gate while the rider\'s card is up: the offer is taken back, and you are told', s[0] and not s[1] and any("Too late for their rider" in f and "band is at your gate" in f for f in s[2]), s)
o = t.js("""(() => { CALM(); const rv = HS.rivals[1], T = hTies(), d = hTownDay(); rv.owe = 'peace'; T.owed[1] = d; T.sack[1] = d; for (let i = 0; i < 5; i++) tick(); const a = [!!TOWN.ask, rv.owe];
  rv.owe = 'cowed'; rv.cowed = d; for (let i = 0; i < 5; i++) tick(); return [...a, !!TOWN.ask, rv.owe]; })()""")
t.check('a peace offer from those who have sacked you since, or a gift from the no-longer-cowed, never comes', o == [False, None, False, None], o)

# ---------------- each rival in a line ----------------
l = t.js("""(() => { const rv = HS.rivals[2], s = HC.sites[rv.site], was = HS.seen[s.reg]; HS.seen[s.reg] = 1; const F = HFOG.bits.slice(); hFogReveal(s.x, s.y, 200); const a = hRivalLine(rv); delete HS.seen[s.reg]; HFOG.bits.fill(0); const b = hRivalLine(rv); HFOG.bits.set(F); if (was) HS.seen[s.reg] = 1; return [a, b, rv.hold, r1(rv.str)]; })()""")
# (a hall's name may begin with a small "the" (the Narrows, the Black Mile): the line begins with a capital all the same)
t.check('a rival\'s line: "%s"' % l[0], l[0].startswith(l[2][:1].upper() + l[2][1:] + ' lies ') and '(war table)' in l[0] and ('strength %s' % (l[3] if l[3] % 1 else int(l[3]))) in l[0] and '(not on your war table yet)' in l[1], l)

# ---------------- borders ----------------
bd = t.js("""(() => { CALM(); const u = HU.cmd, S = HS; u.inv = 1e6; const go = (x, y) => { u.x = u.px = x; u.y = u.py = y; for (let i = 0; i < 16; i++) tick(); };
  go(hMid(), 186); const home = HTW.land; TOWN.pops.length = 0; MARK();
  const hall = new Set(S.rivals.map(r => HC.sites[r.site] && HC.sites[r.site].reg)), R = HC.regs.find(R => !hOwnLand(R) && !hall.has(R.id) && Math.abs(R.cx - hMid()) < 2500); go(R.cx, R.cy);
  const out = [HTW.land, TOWN.pops.map(p => p.text), FEED()]; TOWN.pops.length = 0; go(hMid(), 186); return { home, out, back: TOWN.pops.map(p => p.text) }; })()""")
t.check('walking out of your land: "LEAVING YOUR LAND", and what ground it is; back in: "YOUR LAND"', bd['home'] == 1 and bd['out'][0] == 0 and 'LEAVING YOUR LAND' in bd['out'][1] and any(f.startswith('You are leaving your land: ') for f in bd['out'][2]) and 'YOUR LAND' in bd['back'], bd)
hw = t.js("""(() => { const S = HS, u = HU.cmd, rv = S.rivals[0], s = HC.sites[rv.site], [cx, cy, rr] = hHallRing(s); G.bannerQ.length = 0; G.banner = null; HTW.ring = {};
  u.x = u.px = cx + rr + 60; u.y = u.py = cy; for (let i = 0; i < 16; i++) tick(); const outside = [G.banner].concat(G.bannerQ).filter(Boolean).map(b => b.text);
  u.x = u.px = cx + rr - 30; for (let i = 0; i < 16; i++) tick(); const B = [G.banner].concat(G.bannerQ).find(b => b && b.text.endsWith("'S HALL")); render(1); return { outside, text: B && B.text, sub: B && B.sub, want: rv.hold.toUpperCase() + ': ' + rv.n.toUpperCase() + "'S HALL", feed: FEED(), r: rr }; })()""")
t.check('nearing a rival\'s hall: past the ring round it, a banner says whose ground it is, and who holds it', not any(x.endswith("'S HALL") for x in hw['outside']) and hw['text'] == hw['want'] and (hw['sub'] or '').startswith('their ground.') and any(f.startswith('You are on ') for f in hw['feed']), hw)
t.step(30); t.shot('hearth_envoys_hall.png')
t.js("(() => { const u = HU.cmd; u.x = u.px = hMid(); u.y = u.py = 186; u.inv = 0; CALM(); })()"); t.step(20)

# ---------------- R > HEARTHS: the rivals, an envoy, peace ----------------
t.js("""(() => { CALM(); const R = HS.realm; R.ag = Math.max(R.ag, 60); const rv = HS.rivals[0], s = HC.sites[rv.site]; delete HS.seen[s.reg]; window.REG0 = s.reg; G.says = []; G.sayCur = null; MARK(); })()""")
t.key('r'); t.js("render(1); render(1)")
ok = click('btn:realm hearths')
tags = [q[0] for q in t.tags()]
t.check('R > HEARTHS lists your three rivals first', ok and t.js("UI.open") == 'realm' and all(('btn:realm rival %d' % i) in tags for i in range(3)), [x for x in tags if 'realm rival' in x or 'realm hearth' in x][:6])
ok = click('btn:realm rival 0')
got = t.js(DRAWN)
rv = t.js("(() => { const r = HS.rivals[0], h = hRivalHouse(0); return { hold: r.hold, n: r.n, house: h >= 0 ? HHOUSE[h].n : '', line: hRivalLine(r) }; })()")
tags = [q[0] for q in t.tags()]
txt = ' '.join(got)
t.check('a rival\'s card: their name, their House riding with them, their line, and SEND AN ENVOY and SUE FOR PEACE', ok and t.js("HRUI.rv") == 0 and rv['hold'].upper() in got and (rv['house'] + ' rides with ' + rv['n'] + '.') in txt and rv['line'] in txt and 'btn:rival envoy 0' in tags and 'btn:rival peace 0' in tags, [rv, [s for s in got if 'rides' in s or ' lies ' in s or s == rv['hold'].upper()]])
t.shot('hearth_envoys_rival_card.png')
ag = t.js("HS.realm.ag")
ok = click('btn:rival envoy 0')
ev = t.js("[HS.realm.ag, hTies().env.map(e => e.ri), FEED()]")
t.check('SEND AN ENVOY, clicked: it costs its silver, and your envoy rides', ok and ev[0] == ag - t.js("BALANCE_CONFIG.envoy.rival.cost") and ev[1] == [0] and any(f.startswith('Your envoy rides for ' + rv['hold']) for f in ev[2]), ev)
ok = click('btn:rival peace 0')
pa = t.js("[UI.open, ASK()]")
t.check('SUE FOR PEACE, clicked: the book closes, and their terms are put to you; the game waits', ok and pa[0] is None and bool(pa[1]) and pa[1]['title'] == 'TERMS WITH ' + rv['hold'].upper() and pa[1]['speed'] == 0 and rv['line'] in pa[1]['lines'], pa)
click('btn:NOT NOW')
eb = t.js("""(() => { TOWN.report = null; TOWN.repq = []; hTies().env[0].left = 1; tick(); const Rp = TOWN.report; return { title: Rp && Rp.title, lines: Rp ? Rp.lines.map(l => l[0]) : [], seen: !!HS.seen[REG0] }; })()""")
t.check('your envoy home: a short card of what they said, and what changed', eb['title'] == 'YOUR ENVOY IS BACK FROM ' + rv['hold'].upper() and eb['lines'][0].startswith('They said: "') and eb['lines'][1].startswith('What changed: ') and 'on your war table now' in eb['lines'][1] and eb['seen'], eb)
log = t.js("TOWN.log.slice(0, 6).map(e => e.text)"); said = (eb['lines'] or [''])[0][len('They said: "'):-1]
t.check('and the chronicle keeps it, for whoever has no cards come up: what they said, and what changed', any(l.startswith('Your envoy is back from ' + rv['hold'] + '. ') and said in l and 'on your war table now' in l for l in log), log[:3])
t.step(40); t.shot('hearth_envoys_back.png')

# ---------------- the Houses take sides ----------------
t.js("TOWN.report = null; TOWN.repq = []; closeUI()")
t.key('r'); t.js("render(1); render(1)")
ok = click('btn:realm houses')
got = t.js(DRAWN)
hs = t.js("(() => { const h = [0, 1, 2].map(hRivalHouse); return [h, new Set(h).size]; })()")
t.check('the Houses take sides: each rival has a House riding with them (never the same one twice), and its card says so', ok and hs[1] == 3 and all(x >= 0 for x in hs[0]) and any(s.startswith('Rides with ') for s in got), [hs, [s for s in got if 'rides' in s][:4]])
t.shot('hearth_envoys_houses.png')

# ---------------- a hearth of the realm: its odds in a number, "their food", and the envoy's card ----------------
ok = click('btn:realm hearths')
hi = t.js("(() => { const R = HS.realm, i = hRealmOrder().find(i => R.w[i].h !== R.me.h); R.w[i].sp = 'food'; R.w[i].vis = 0; window.HI = i; return i; })()")
ok2 = click('btn:realm hearth %d' % hi)
click('btn:realm sq 0')
got = t.js(DRAWN)
txt = ' '.join(got)
t.check('a hearth that makes food: "their food", said once', ok and ok2 and 'their food, and ' in txt and 'food and food' not in txt, [s for s in got if 'If it goes well' in s or 'their' in s][:3])
txt = ' '.join(got)
t.check('and its odds with the number: "Theirs N, yours M: word (NN%)"', bool(re.search(r'Theirs \d+, yours \d+: [a-z ,]+ \(\d+%\)\.', txt)), [s for s in got if s.startswith('Theirs')])
t.shot('hearth_envoys_hearth.png')
ok = click('btn:realm envoy %d' % hi)
re_ = t.js("""(() => { const R = HS.realm, e = R.env.find(e => e.w === HI); if (!e) return null; TOWN.report = null; TOWN.repq = []; closeUI(); R.t = e.t + .001; hRealmRoads(); const Rp = TOWN.report; return Rp && { title: Rp.title, lines: Rp.lines.map(l => l[0]) }; })()""")
t.check('an envoy to a hearth of the realm comes home with the same short card', ok and bool(re_) and re_['lines'][0].startswith('They said: "') and re_['lines'][1].startswith('What changed: ') and 'their food is yours to buy' in re_['lines'][1], re_)

# ---------------- nobody in training is ever offered ----------------
tr = t.js("(() => { const a = HS.army[0]; a.tr = 50; const out = [hMissionWho(1 << a.sq)[0].includes(a), hSquadFitN(a.sq), HS.army.filter(b => b.sq === a.sq && hFit(b)).length]; a.tr = 0; return out; })()")
t.check('a soldier still in training is never offered to go', tr[0] is False and tr[1] == tr[2], tr)
t.done()
