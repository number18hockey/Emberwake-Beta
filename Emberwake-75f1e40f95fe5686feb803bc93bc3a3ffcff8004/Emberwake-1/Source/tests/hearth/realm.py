# The realm beyond the hills (game/16-hearth/23-realm.js and 24-realm-ui.js): twenty-two hearths played by the game, four
# houses, a talk, a roll and its seasons, a market with an auction block, envoys and raids. Checked here: that it opens
# with a campfire and says what it is, what is said in it, buying and selling and offers of your own, the block, swearing
# to a house and rising in it, envoys and wares, a raid sent from its page and what the realm does about it, the days of
# the realm and its seasons, the time the page was shut, the book and its buttons (on a computer and a phone), and all of
# it written down and read back.
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

# (luck, held still for a moment: Math.random gives v while f runs)
LUCK = "((v, f) => { const r = Math.random; Math.random = () => v; try { return f(); } finally { Math.random = r; } })"
t = Town()

# ---------------- before, and the opening ----------------
b = t.js("[!!HS.realm, hRealmOn(), HS.fire]")
t.js("closeUI()"); t.key('r'); t.step(1)
t.check('a new town has a realm made, but closed: R does nothing, and there is no silver along the top', b[0] and not b[1] and t.js("UI.open") is None and not [q for q in t.tags() if q[0] in ('btn:REALM', 'btn:dock realm', 'btn:stock silver')], [b, t.js("UI.open")])
t.grow(); t.js("HUI.toasts.length = 0"); t.step(60)
o = t.js("(() => { const R = HS.realm, T = HUI.toasts.find(q => q.title === 'THE REALM'); return [R.on, R.w.length, new Set(R.w.map(W => W.n)).size, new Set(R.w.map(W => W.hn)).size, [0, 1, 2, 3].map(h => R.w.filter(W => W.h === h).length), T && T.sub, R.w.some(W => HNAMES.includes(W.n.split(' ')[0])), R.ag]; })()")
t.check('with a fire to be seen from the hills, the realm opens: 22 hearths, each name its own, all four houses with sworn hearths', o[0] == 1 and o[1] == 22 and o[2] == 22 and o[3] == 22 and min(o[4]) >= 3 and not o[6] and o[7] == 60, o)
t.check('and it says what it is: the wardens of the realm are played by the game', o[5] and 'played by the game' in o[5] and 'played by the game' in t.js("drawRealmBook.toString() + hWardenTip.toString()"), o[5])

# ---------------- the talk ----------------
n0 = t.js("HS.realm.talk.length"); t.js("HRUI.n = 1"); t.step(3)
t.check('somebody in the realm says something now and then', t.js("HS.realm.talk.length") > n0, [n0, t.js("HS.realm.talk.length")])
t0 = t.js("HS.realm.t")
ok = t.js("hRealmCall('hail')")
w = t.js("hRealmCallWhy()")
MINE = "(() => { const T = HS.realm.talk, i = T.map(q => q[1]).lastIndexOf(-1); return i < 0 ? [] : T.slice(i).map(q => [q[1], q[3]]); })()"
t.until(MINE + ".slice(1).some(q => q[0] >= 0)", 2400, 60)
h = t.js(MINE)
t.check('call out a greeting: it is said as yours, a moment must pass before the next, and somebody answers', ok and w != '' and h[0][0] == -1 and any(q[0] >= 0 for q in h), [ok, w, h[:4]])
q = t.js(LUCK + "(.3, () => { HRUI.g = 'planks'; HS.realm.me.cd = 0; const n = HS.realm.mk.l.length; hRealmCall('sell'); const q = HS.realm.mk.l[HS.realm.mk.l.length - 1]; return [HS.realm.mk.l.length - n, q.k, q.g]; })")
t.check('call out that you are selling planks: somebody wants them, and their offer is at the market', q == [1, 'b', 'planks'], q)

# ---------------- the market ----------------
m = t.js("""(() => { const R = HS.realm, M = R.mk; R.ag = 500; let q = M.l.find(q => q.k === 's' && q.g === 'stone'); if (!q) { q = hRealmList(0); q.k = 's'; q.g = 'stone'; q.n = 20; q.p = 1; }
  const W = R.w[q.w], ag = R.ag, wa = W.ag, s0 = HS.stock.stone, cost = hRealmCost(q.n, q.p), ok = hRealmBuy(q), c = R.cart[R.cart.length - 1];
  const now = [R.ag === ag - cost, W.ag === wa + cost, HS.stock.stone === s0, !M.l.includes(q), c[0] === 'stone' && c[1] === q.n];
  R.t = c[2] + .001; hRealmRoads(); return [ok, ...now, HS.stock.stone - s0 === q.n]; })()""")
t.check('buying a warden\'s offer: silver paid now, the goods on the road by cart, and in the store when the carts come in', all(m), m)
m = t.js("""(() => { const R = HS.realm, M = R.mk, q = hRealmList(1); q.k = 'b'; q.g = 'food'; q.n = 30; q.p = 2; HS.stock.food = 100;
  const ag = R.ag, ok = hRealmSell(q); return [ok, HS.stock.food, R.ag - ag, hRealmGet(30, 2)]; })()""")
t.check('selling into a warden\'s call: out of the store now, silver now', m[0] and m[1] == 70 and m[2] == m[3] == 60, m)
m = t.js("""(() => { const R = HS.realm, M = R.mk; M.my = []; HS.stock.wood = 100;
  const a = hRealmPost('s', 'wood', 20, 1), w1 = HS.stock.wood, o = M.my[0]; hRealmTakeBack(o);
  const b = [hRealmPost('s', 'wood', 10, 1), hRealmPost('s', 'wood', 10, 1), hRealmPost('b', 'stone', 10, 1)], why = hRealmPostWhy('s', 'wood', 10, 1);
  return [a, w1, HS.stock.wood, M.my.length, b, why]; })()""")
t.check('an offer of your own: the goods leave the store till taken (or taken back); three can stand at once', m[0] and m[1] == 80 and m[2] == 80 and m[3] == 3 and all(m[4]) and m[5] == 'three offers of yours stand already', m)
f = t.js(LUCK + "(.001, () => { const R = HS.realm, M = R.mk; HUI.toasts.length = 0; const ag = R.ag, c = R.cart.length; hRealmFill(null); return [M.my.length, R.ag - ag, R.cart.length - c, HUI.toasts.map(q => q.title).join('|')]; })")
t.check('somebody takes them: silver for what you sold, carts for what you bought, and you are told', f[0] == 0 and f[1] > 0 and f[2] == 1 and 'SOLD' in f[3] and 'BOUGHT' in f[3], f)
p = t.js("[hFillP(1.25), hFillP(1), hFillP(.8), (() => { const R = HS.realm; R.mk.m.iron = 1; return hRealmPrice('iron'); })()]")
t.check('a fair offer is taken in hours; a cheap one sooner, a greedy one seldom', p[0] > p[1] > p[2] and p[3] == 5, p)

# ---------------- the auction block ----------------
a = t.js("""(() => { const R = HS.realm, M = R.mk; R.ag = 400; HS.stock.relics = 0; R.w[0].ag = R.w[0].ag + 2000;
  M.a = [{ id: 901, k: 'relics', cur: 100, by: -9, end: R.t + .5, mine: 0, bid: [[0, 900]] }]; const A = M.a[0];
  const ok = hRealmBid(A), paid = 400 - R.ag, mine = A.by === -1; HUI.toasts.length = 0; return [ok, paid, mine, A.cur]; })()""")
t.check('a bid on the block is paid now, and the top bid is yours', a == [True, 100, True, 100], a)
a = t.js(LUCK + "(.01, () => { const R = HS.realm, A = R.mk.a[0]; hRealmAucTick(); return [A.by, R.ag, A.cur, HUI.toasts.map(q => q.title).join('|')]; })")
t.check('a warden bids over you: your silver comes back, and you are told', a[0] == 0 and a[1] == 400 and a[2] > 100 and 'OUTBID' in a[3], a)
a = t.js("""(() => { const R = HS.realm, A = R.mk.a[0]; A.bid = []; const ok = hRealmBid(A), cur = A.cur; A.end = R.t; HUI.toasts.length = 0; TOWN.feed.length = 0; hRealmAucTick();
  return [ok, cur, R.ag, HS.stock.relics, R.mk.a.includes(A), HUI.toasts.map(q => q.title).concat(TOWN.feed.map(f => f.text)).join('|')]; })()""")
# (6.1, one event, one message: told once, by a toast if one can come up now, else by a line of news)
t.check('bid again and hold it till the block closes: the chest of relics is yours, and you are told once', a[0] and a[2] == 400 - a[1] and a[3] == 3 and not a[4] and (('WON: ' in a[5]) != ('The block is yours' in a[5])), a)

# ---------------- the houses ----------------
h = t.js("""(() => { const R = HS.realm; R.ag = 200; const f = HS.fire; HS.fire = 2; const w0 = hSwearWhy(1); HS.fire = f;
  const c0 = hRealmCost(10, 10), ok = hSwear(1), c1 = hRealmCost(10, 10), g1 = hRealmGet(10, 10); return [w0, ok, R.me.h, c0, c1, g1, hSwearWhy(2)]; })()""")
t.check('swearing to a house needs a great fire; sworn to the Compact, you buy a tenth cheaper and sell a tenth dearer', h[0] == 'needs a GREAT FIRE' and h[1] and h[2] == 1 and h[3] == 100 and h[4] == 90 and h[5] == 110 and h[6] == 'you are sworn to the Compact', h)
h = t.js("""(() => { const R = HS.realm; HUI.toasts.length = 0; TOWN.feed.length = 0; const r0 = HS.stock.relics, a = hTithe('ag'), st = R.me.st; hRealmStanding(60);
  return [a, st, R.ag, hHouseRank(), HS.stock.relics - r0, HUI.toasts.map(q => q.title).concat(TOWN.feed.map(f => f.text)).join('|')]; })()""")
t.check('giving to the chest raises your standing; at sixty you are a banner-bearer, and the house gives silver and a relic (told once)', h[0] and h[1] == 12 and h[2] == 175 + 40 and h[3] == 1 and h[4] == 1 and (('BANNER-BEARER' in h[5]) != ('you are banner-bearer now' in h[5])), h)
h = t.js("""(() => { const R = HS.realm; hLeaveHouse(); const out = [R.me.h, hSwearWhy(2), hCreed('trade')]; R.me.left = 0; hSwear(0); out.push(hCreed('war'), hRealmNerve()); R.me.banner = 1; out.push(hRealmNerve()); R.me.banner = 0;
  hLeaveHouse(); R.me.left = 0; const d0 = hDrillDays(2); hSwear(3); out.push(hDrillDays(2) < d0); return out; })()""")
t.check('leave a house and no house takes you for a while; the Crown makes soldiers hold longer (and the old banner more); the Moot drills faster', h[0] == -1 and h[1] == 'not so soon after leaving a house' and not h[2] and h[3] and h[4] == 4 and h[5] == 9 and h[6], h)

# ---------------- envoys and wares ----------------
e = t.js("""(() => { const R = HS.realm, i = hRealmOrder().find(i => R.w[i].h !== R.me.h); const W = R.w[i]; W.vis = 0; W.op = 0; R.ag = 200; R.env = [];
  const w0 = hWaresWhy(i), ok = hRealmEnvoy(i), ag = R.ag, two = hRealmEnvoyWhy(i); TOWN.report = null; TOWN.repq = []; R.t = R.env[0].t + .001; hRealmRoads();
  window.EI = i; return [w0, ok, ag, two, W.vis, W.op, TOWN.report && TOWN.report.title]; })()""")
log = t.js("TOWN.log.slice(0, 6).map(e => e.text)")
t.check('and the chronicle keeps what the hearth said, and what changed', any(l.startswith('Your envoy is back from ') and any(q in l for q in t.js("Object.values(HENVOY_SAID)")) and 'to buy' in l for l in log), log[:3])
t.check('an envoy costs ten silver and rides out; back, they tell what they saw, and the hearth thinks better of you', e[0] == 'send an envoy first' and e[1] and e[2] == 190 and e[3] == 'an envoy is on the road to them' and e[4] == 1 and e[5] >= 12 and 'ENVOY IS BACK' in (e[6] or ''), e)
w = t.js("""(() => { const R = HS.realm, i = EI, W = R.w[i]; W.wq = 0; HS.stock[W.sp] = 0; const n = hWaresN(i), ag = R.ag, ok = hWares(i), cost = ag - R.ag; W.wq = 3; const w3 = hWaresWhy(i); W.op = -20; W.wq = 0; const wo = hWaresWhy(i); W.op = 10;
  return [ok, n, cost, hRealmCost(n, hWaresP(i)), R.cart[R.cart.length - 1][0] === W.sp, hWaresP(i) <= hRealmPrice(W.sp), w3, wo]; })()""")
t.check('then their wares can be bought, under the realm\'s price, three loads a day, and not from those cold to you', w[0] and w[2] == w[3] and w[4] and w[5] and w[6] == 'nothing more today' and w[7] == 'they will not trade with you', w)

# ---------------- a raid ----------------
r = t.js("""(() => { const S = HS, R = S.realm, i = hRealmOrder().find(i => R.w[i].h !== R.me.h && i !== EI); const W = R.w[i]; W.mt = 1; W.ag = 200; W.op = 0; window.RI = i;
  const w0 = hRealmRaidWhy(i, 0), ok = hRealmRaid(i, 1), M = S.missions.find(M => M.rw === i); return [w0, ok, !!M, M && M.k, M && M.who.length, S.army.filter(a => a.aw).length, hRealmRaidWhy(i, 2), hMissionAt(M)]; })()""")
t.check('a raid is sent from the hearth\'s page like a war table party: squad I rides, and it is on the road', r[0] == 'choose who goes' and r[1] and r[2] and r[3] == 'raid' and r[4] >= 1 and r[5] == r[4] and r[6] == 'your people are on the road to them' and 'in the realm' in r[7], r)
r = t.js(LUCK + """(.5, () => { const S = HS, R = S.realm, M = S.missions.find(M => M.rw === RI), W = R.w[RI], rn = S.renown, op = W.op; W.mt = .2; M.t = M.t0 + M.tw - 1; tick(); tick();
  return [M.st, !!(M.res && M.res.win), S.renown - rn, W.op < op, R.talk.some(q => q[3].includes('sacked ' + W.hn)), M.res.ag]; })""")
t.check('at the gate the fight is weighed: they win, and the realm talks of it (renown, and a warden who will not forget)', r[0] == 'back' and r[1] and r[2] >= 8 and r[3] and r[4] and r[5] > 0, r)
r = t.js("""(() => { const S = HS, R = S.realm, M = S.missions.find(M => M.rw === RI), ag = R.ag, got = M.res.ag; M.t = M.t0 + M.tw + M.tb - 1; tick(); tick();
  return [S.missions.some(M => M.rw === RI), R.ag - ag, got, R.me.won, S.army.filter(a => a.aw).length]; })()""")
t.check('home again with the silver they carried off', not r[0] and r[1] == r[2] and r[3] == 1 and r[4] == 0, r)
r = t.js("""(() => { const S = HS, R = S.realm; S.raid = null; for (const rv of S.rivals) { rv.cd = 0; rv.out = 0; rv.truce = 0; } TOWN.feed = []; R.hire = [{ w: RI, at: R.t, h: -1 }]; hRealmRoads();
  return [!!S.raid, R.hire.length, TOWN.feed.map(f => f.text).join(' | ')]; })()""")
t.check('a warden who was robbed pays a band of the country to ride against you', r[0] and r[1] == 0 and 'paying for it' in r[2], r)
t.js("(() => { if (HS.raid) { for (const u of HU.list) if (u.team === 2) u.gone = true; HS.raid = null; } })()"); t.step(5)

# ---------------- the days of the realm, and its seasons ----------------
d = t.js("""(() => { const R = HS.realm, rn = R.w.map(W => W.rn), nm = R.w.map(W => W.n), m = JSON.stringify(R.mk.m), n = R.talk.length; R.t = Math.floor(R.t) + .99; for (let i = 0; i < 400; i++) tick();
  return [R.w.every((W, i) => W.rn > rn[i] || W.n !== nm[i]), JSON.stringify(R.mk.m) !== m, R.talk.length > n, R.mk.l.length >= 10]; })()""")
t.check('a day of the realm: every hearth grows (or went cold, and another was lit in its place), prices move, there is news, and the market fills again', all(d), d)
s = t.js("""(() => { const R = HS.realm, S = HS; R.me.r0 = 0; S.renown = 9000; R.se = R.t; HUI.toasts.length = 0; TOWN.feed.length = 0; const r0 = S.stock.relics, ag = R.ag, sn = R.sn; hRealmDay(null);
  return [R.sn - sn, S.stock.relics - r0, R.ag - ag, HUI.toasts.map(q => q.title).concat(TOWN.feed.map(f => f.text)).join('|'), R.me.r0, R.se - Math.floor(R.t)]; })()""")
t.check('the season ends: the realm names its best three, and first is paid three relics and 150 silver (told once); the next season begins', s[0] == 1 and s[1] == 3 and s[2] >= 150 and (('FIRST IN THE REALM' in s[3]) != ('first of the season' in s[3])) and s[4] == 9000 and s[5] == 7, s)

# ---------------- the book ----------------
t.js("closeUI(); HS.realm.un = 3; TOWN.sel = null; G.says = []; G.sayCur = null; render(1); render(1)")
tags = [q[0] for q in t.tags()]
t.check('the town\'s screen shows the realm: silver along the top (there is no dock: the R key opens it)', 'btn:stock silver' in tags and 'btn:dock realm' not in tags, [q for q in tags if 'realm' in q.lower() or 'silver' in q])
t.key('r'); t.js("render(1); render(1)")
o = t.js("[UI.open, HRUI.tab, HS.realm.un]")
tags = [q[0] for q in t.tags()]
t.check('R opens the realm\'s book at the talk (and what was unread is read)', o[0] == 'realm' and o[2] == 0 and all('btn:realm ' + n in tags for n in ('talk', 'roll', 'houses', 'market', 'hearths', 'call hail')), [o, [q for q in tags if q.startswith('btn:realm')][:12]])
t.shot('hearth_realm_talk.png')
# (what is unread is the talk: its count stands on TALK, whatever tab comes first)
b = t.js("(() => { HRUI.tab = 3; HS.realm.un = 2; let at = null; const f = hRealmBadge; window.hRealmBadge = function (c, x, y, w) { at = [x, w]; return f.apply(this, arguments); }; try { render(1); } finally { window.hRealmBadge = f; } const h = HITS.find(q => q.tag === 'btn:realm talk'); const r = [at && Math.round(at[0]), h && Math.round(h.x)]; HRUI.tab = 0; HS.realm.un = 0; render(1); return r; })()")
t.check('with another page open, the count of what is unread stands on TALK', b[0] is not None and b[0] == b[1], b)
for name, tab in (('roll', 1), ('houses', 2), ('market', 3), ('hearths', 4)):
    at = [q for q in t.tags() if q[0] == 'btn:realm ' + name]
    if at:
        t.click(at[-1][1], at[-1][2])
    t.check('its ' + name + ' page opens from its tab', bool(at) and t.js("HRUI.tab") == tab and t.js("UI.open") == 'realm', [bool(at), t.js("HRUI.tab")])
    t.shot('hearth_realm_' + name + '.png')
tags = [q[0] for q in t.tags()]
t.check('the hearths page has an envoy, wares and a raid for the chosen hearth', any(q.startswith('btn:realm envoy') for q in tags) and any(q.startswith('btn:realm hearth') for q in tags) and t.js("HRUI.sel >= 0"), [q for q in tags if q.startswith('btn:realm')][:8])
t.key('r'); t.step(1)
t.check('and R shuts it again', t.js("UI.open") is None, t.js("UI.open"))

# ---------------- the time the page was shut; written down and read back ----------------
c = t.js("""(() => { const R = HS.realm, d = JSON.parse(JSON.stringify(hearthSave())); d.realm.at = Date.now() - 9 * 3.6e6; const t0 = Math.floor(d.realm.t); HUI.toasts.length = 0;
  hearthLoad(d); hearthBegin(false); const R2 = HS.realm; return [Math.floor(R2.t) - t0, R2.away && R2.away.n, HUI.toasts.map(q => q.title).join('|')]; })()""")
t.check('away nine hours: two days of the realm went by, and you are told so', c[0] == 2 and c[1] == 2 and 'THE REALM MOVED ON' in c[2], c)
b = t.js("""(() => { const q = () => { const R = HS.realm; return JSON.stringify({ w: R.w.map(W => [W.n, W.hn, W.h, W.tr, W.lv, W.rn, W.vis, W.op, W.sp]), me: [R.me.h, R.me.st, R.me.won, R.me.got], ag: R.ag, sn: R.sn, my: R.mk.my.map(o => [o.k, o.g, o.n, o.p]), a: R.mk.a.map(a => [a.k, a.cur, a.by]), talk: R.talk.length, war: R.war.length }); };
  HS.realm.mk.my = [{ id: 77, k: 's', g: 'wood', n: 20, p: 2, e: HS.realm.t + 2 }]; while (HS.realm.mk.a.length < 2 && hRealmAucNew()); const a = q(), d = JSON.parse(JSON.stringify(hearthSave())); hearthLoad(d); hearthBegin(false); const B = q(); return a === B ? [] : [a, B]; })()""")
t.check('the realm is written down with the town and read back as it was', b == [], b)
o = t.js("""(() => { const d = JSON.parse(JSON.stringify(hearthSave())); delete d.realm; hearthLoad(d); hearthBegin(false); const a = [!!HS.realm, HS.realm.on]; for (let i = 0; i < 3; i++) tick(); return [...a, HS.realm.on]; })()""")
t.check('a town from before the realm gets one, and with its fire it opens', o == [True, 0, 1], o)
t.done()

# ---------------- on a phone held upright ----------------
p = Town(size=(390, 844), phone=True)
p.grow(); p.step(60)
ok = p.tap('REALM')
o = p.js("[UI.open, HRUI.tab]")
ok2 = p.tap('realm hearths')
o2 = p.js("[UI.open, HRUI.tab]")
p.check('on a phone the REALM button opens the book, and a finger turns its pages', ok and o[0] == 'realm' and ok2 and o2 == ['realm', 4], [ok, o, ok2, o2])
p.shot('hearth_realm_phone.png')
p.done()
