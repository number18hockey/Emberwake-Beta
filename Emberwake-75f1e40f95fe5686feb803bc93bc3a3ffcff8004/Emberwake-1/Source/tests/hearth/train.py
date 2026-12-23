# Training from THE ARMY (K) and from the drill yard's card (brief 8.2), reached the way a player reaches them: the K key,
# a click on the yard, and presses on their own buttons; the town itself is set up by hand. Checked here:
#   - from K, with nobody idle, a bow is trained in at most 3 clicks and without a step of the warden's: TRAIN takes a
#     hand from the yard the town needs least (never the last hands at food or wood while anyone else can go), the feed
#     names who and from where, and a yard picked under the arms ("take one from") is the one the next comes from
#   - each arm shows its price, in pictures and numbers ("8  5 (3)"), red where short and with what the store has; and
#     on the card, desk and phone, each good of a price is on a line of its own, well clear of the next arm's
#   - the one taken walks to the yard from where they stood, and drills there; the warden does not move
#   - before a drill yard stands, K says in one line what to build; while it goes up, when it will train
#   - the drill yard's card never shows an empty class list: the row, or a reason: with nobody idle (take one from),
#     with someone idle, raised, burning, full, with nobody at all, and going up the first time
#   - the call to arms: once a drill yard stands one hand is kept free (a newcomer is not sent to a yard that wants one),
#     none with the army full, none without a yard, none while one drafted waits; MORE HANDS does not take that hand
#   - the last hands at food or wood are offered only when nobody else can go, and then said in red
#   - on a phone, the row's buttons answer a finger (WHICH? where they sit close), at the card and in the ledger
import os, sys, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

QUIET = """(() => { HBESTS.t = 1e12; HS.nextRaid = 1e12; HS.come = 1e12; HSITE.ambT = 1e15; HU.cmd.maxhp = HU.cmd.hp = 99999; G.played = 4000; G.clock = .3;
  window.hSitesTick = () => {}; window.hWayTick = () => {}; window.hWildTick = () => {}; TOWN.feed.length = 0; HUI.toasts.length = 0; G.banner = null; G.bannerQ.length = 0; G.says = []; G.sayCur = null; return 1; })()"""
HOME = "(() => { const u = HU.cmd; u.x = u.px = hMid() + 10; u.y = u.py = HPLAN.fire + 8; u.st = 'idle'; TOWN.snap = 1; hNearScan(); return 1; })()"
# (a town with a field, a bloomery, a woodcutters' camp and a stonecutters' yard: one farmer (the last bringing in food),
# two at each of the others. Nobody idle. The barracks of the grown town stands, with six of its eight places filled)
SET = """(() => { HS.fire = 5; HS.fuel = 1; Object.assign(HS.stock, { wood: 400, stone: 300, food: 300, iron: 3, ember: 30, ore: 0 });
  const L = (k, kind, lv) => { HS.lots[k] = { k: kind, lv, up: 0, b: 0, seed: 5, acc: 0 }; delete HS.ruins[k]; };
  L('3s', 'farm', 1); L('4n', 'forge', 1); L('-4n', 'lumber', 1); L('-5n', 'mason', 1);
  while (HS.folk.length < 7) hFolkCome(); while (HS.folk.length > 7) HS.folk.pop();
  const job = ['3s', '4n', '4n', '-4n', '-4n', '-5n', '-5n']; HS.folk.forEach((f, i) => { f.job = job[i]; f.post = null; f.st = 'start'; f.out = 0; f.in = 0; f.free = 0; f.draft = 0; f.was = null; f.met = 1; });
  HS.lots['3s'].w = 1; hAssign(); hDirty(); TOWN.feed.length = 0; G.says = []; G.sayCur = null; HUI.toasts.length = 0; return [hIdle(), HS.army.length, hArmyCap()]; })()"""
# (what the picture writes, drawn once more as it stands)
DRAWN = """(() => { if (!window.__dt) { window.__dt = drawText; window.__ts = textS; drawText = function (c, s, ...a) { if (window.__on) window.__got.push(String(s)); return window.__dt.call(this, c, s, ...a); }; textS = function (c, s, ...a) { if (window.__on) window.__got.push(String(s)); return window.__ts.call(this, c, s, ...a); }; }
  window.__got = []; window.__on = 1; try { render(1); } finally { window.__on = 0; } return window.__got; })()"""
# what is said under each arm's button, and in what colour: { 'BLADE': [['8', colour], ...], ... }
PRICES = """(() => { const d0 = drawText, b0 = hBtn, B = {}, W = []; window.__ys = {}; hBtn = function (c, x, y, w, h, lab, ...a) { const r = b0.call(this, c, x, y, w, h, lab, ...a); if (HCLS_K.some(k => HCLS[k].n === lab)) B[lab] = [x, y, w, h]; return r; };
  drawText = function (c, s, x, y, col, ...a) { if (!textHushed(String(s), col)) W.push([String(s), x, y, col]); return d0.call(this, c, s, x, y, col, ...a); }; try { render(1); } finally { drawText = d0; hBtn = b0; }
  const o = {}; for (const k in B) { const q = B[k], L = W.filter(w => w[1] >= q[0] - 2 && w[1] < q[0] + q[2] && w[2] > q[1] + q[3] && w[2] < q[1] + q[3] + 12); o[k] = L.map(w => [w[0], w[3]]); window.__ys[k] = L.map(w => w[2]); } return o; })()"""
# how the prices of the arms stand: [the gaps between one arm's and the next's, how many goods are on each line of each arm's]
GAPS = """(() => { const f0 = hTrainArms, r0 = hCostRow, I = Object.values(HICON), M = new Map(); let on = 0;
  hCostRow = function (c, cost, mid, ...a) { if (!on) return r0.call(this, c, cost, mid, ...a); const d0 = drawText, i0 = c.drawImage, P = [];
    drawText = function (c2, s, X, Y, col, ...b) { if (!textHushed(String(s), col)) P.push([X, X + textW(String(s)) - 1, 0]); return d0.call(this, c2, s, X, Y, col, ...b); };
    c.drawImage = function (im, X, ...b) { if (I.includes(im)) P.push([X, X + im.width - 1, 1]); return i0.call(this, im, X, ...b); };
    try { return r0.call(this, c, cost, mid, ...a); } finally { drawText = d0; delete c.drawImage; M.set(mid, [...(M.get(mid) || []), P]); } };
  hTrainArms = function (...a) { on = 1; M.clear(); try { return f0.apply(this, a); } finally { on = 0; } };
  try { render(1); } finally { hTrainArms = f0; hCostRow = r0; }
  const A = [...M.values()], E = A.map(L => [Math.min(...L.flat().map(q => q[0])), Math.max(...L.flat().map(q => q[1]))]);
  return [E.slice(1).map((e, i) => e[0] - E[i][1]), A.map(L => L.map(P => P.filter(q => q[2]).length))]; })()"""
# a squad's row, drawn at every height it can have: how far under the line that says what its drill means its button starts
LINES = """(() => { const b0 = hBtn, d0 = drawText, g = document.createElement('canvas').getContext('2d'), out = []; g.canvas.width = 400; g.canvas.height = 100; const T = TOWN.tip;
  for (let rh = 32; rh < 64; rh++) { let by = null, ly = null; const s = HDRILL[HS.sq[0].dl || 1].s; hBtn = function (c, x, y, w, h, lab, f, o) { if (o && o.tag === 'btn:drill I') by = y; return null; }; drawText = function (c, t, x, y, ...a) { if (String(t).slice(0, 8) === s.slice(0, 8)) ly = y; return d0.call(this, c, t, x, y, ...a); };
    try { hArmySquadRow(g, 4, 4, 300, rh, 0); } finally { hBtn = b0; drawText = d0; } if (ly !== null && by !== null) out.push([rh, by - ly]); } TOWN.tip = T; return out; })()"""
FEED = "TOWN.feed.map(f => f.text)"
NEWEST = "(() => { const a = HS.army[HS.army.length - 1]; return a && [a.n, a.c, !!a.wk, a.tr, a.id]; })()"
WHERE = "(n => { const f = HS.folk.find(q => q.n === n); return f ? f.job : null; })"
CLS = ['BLADE', 'PIKE', 'BOW', 'AXE', 'SCOUT', 'MEDIC']


def tags(t):
    t.look(); return t.tags()


def tag(t, name):
    at = [q for q in tags(t) if q[0] == name]
    return at[-1] if at else None


def press(t, name):
    q = tag(t, name)
    if q:
        t.pg.mouse.move(q[1], q[2]); t.click(q[1], q[2]); t.look()
    return bool(q)


def chips(t):
    return [q[0][len('btn:train from '):] for q in tags(t) if q[0].startswith('btn:train from ')]


t = Town()
t.grow(); t.step(30); t.js(QUIET)
r = t.js(SET); t.step(5)
t.check('the town is set: seven at four yards, one of them the last bringing in food; nobody idle; six soldiers of eight', r == [0, 6, 8] and t.js("hIdle()") == 0, r)
t.js(HOME); t.step(2); t.pg.mouse.move(3, 3)
u0 = t.js("[HU.cmd.x, HU.cmd.y]"); yard = t.js("hLotAt('2n')")
t.check('the warden stands by the fire, a way off the drill yard', math.hypot(u0[0] - yard[0], u0[1] - yard[1]) > 60, [u0, yard])

# ---------------- from K, with nobody idle: a bow in one click ----------------
t.key('KeyK'); t.step(2); t.js("HS.stock.iron = 3; 0"); t.pg.mouse.move(3, 3); t.look()   # (the bloomery smelts as time goes: the store is set again, as it stands when K opens)
ch = chips(t); words = t.js(DRAWN)
lit = [c for c in CLS if tag(t, 'btn:train ' + c.lower())]; t.shot('hearth_train_k_row.png')
t.check('K opens THE ARMY with a TRAIN row: the six arms, and with nobody idle, "take one from" the yards', t.js("[UI.open, HLED.tab]") == ['town', 'army'] and all(c in words for c in CLS) and 'take one from:' in words and len(ch) >= 3, [t.js("[UI.open, HLED.tab]"), ch, lit])
t.check('the field (the last hands bringing in food) is not offered while others can go', 'field' not in ch, ch)
P = t.js(PRICES); C = t.js("Object.fromEntries(HCLS_K.map(k => [HCLS[k].n, HCLS[k].c.filter(n => n).map(String)]))")
t.check('each arm shows its price under it, in numbers beside their pictures, and all of them on one line', all([w for w, col in P[c] if not w.startswith(' (')] == C[c] for c in CLS) and len({y for c in CLS for y in t.js("window.__ys['%s']" % c)}) == 1, [P, C])
t.check('BLADE wants 5 iron and the store has 3: said in red, with what there is, and BLADE is greyed', [w for w, col in P['BLADE'] if col == t.js("HUI.bad")] == ['5', ' (3)'] and 'BLADE' not in lit and 'BOW' in lit, [P['BLADE'], lit])
who = t.js("(() => { const p = hTrainPick(); return [p.f.n, p.from, hTrainWho(p)]; })()")
t.check('the row names who goes, and from where: "%s"' % who[2], who[2] in words and who[1] == ch[0], [who, ch])
clicks = 0
ok = press(t, 'btn:train bow'); clicks += 1
new = t.js(NEWEST); feed = t.js(FEED)
t.check('BOW (one click, %d in all): a bow is trained from %s, the hand the town needs least, and the feed says who and from where' % (clicks, who[1]), ok and clicks <= 3 and new[0] == who[0] and new[1] == 'bow' and t.js(WHERE + "(%r)" % who[0]) is None and any((who[0] + ' leaves the ' + who[1] + ' and takes up the bow') in s for s in feed), [ok, new, feed[:3]])
t.check('and nobody walked: the warden stands where they stood, %d away from the yard' % math.hypot(u0[0] - yard[0], u0[1] - yard[1]), t.js("[HU.cmd.x, HU.cmd.y]") == u0, [u0, t.js("[HU.cmd.x, HU.cmd.y]")])
walker = new

# ---------------- a yard picked: the next is taken from it ----------------
ch = chips(t); pick = "woodcutters' camp"
c0 = 0
ok1 = press(t, 'btn:train from ' + pick); c0 += 1
words = t.js(DRAWN); who2 = t.js("(() => { const p = hTrainPick(); return [p.f.n, p.from, hTrainWho(p)]; })()")
t.check('a press on "%s" picks it: it is lit, and the row names one of its hands' % pick, ok1 and who2[1] == pick and who2[2] in words, [ok1, who2, ch])
ok2 = press(t, 'btn:train bow'); c0 += 1
new2 = t.js(NEWEST); feed = t.js(FEED)
t.check('then BOW (%d clicks in all): the bow comes from the %s, and the feed says so' % (c0, pick), ok2 and c0 <= 3 and new2[0] == who2[0] and any((who2[0] + ' leaves the ' + pick) in s for s in feed), [ok2, new2, feed[:2]])
t.check('the warden has still not moved', t.js("[HU.cmd.x, HU.cmd.y]") == u0, t.js("[HU.cmd.x, HU.cmd.y]"))
t.shot('hearth_train_k.png')

# (the army full now: K says so in one line, with no arms to press)
t.look(); words = t.js(DRAWN)
full = [w for w in words if w.startswith('No room: the barracks')]
t.check('eight of eight: K has one line, "%s", and no TRAIN buttons' % (full[0] if full else ''), bool(full) and not [q for q in tags(t) if q[0].startswith('btn:train ')], [full, [q[0] for q in tags(t) if 'train' in q[0]]])
t.key('Escape'); t.step(2)

# ---------------- the one taken walks to the yard, and drills there ----------------
w = t.js("(id => { const a = HS.army.find(q => q.id === id); return a && [a.wk, a.tr]; })(%d)" % walker[4])
t.check('the first taken sets out from where they worked (%s), not from the yard' % (w and w[0]), bool(w) and w[0] and math.hypot(w[0][0] - yard[0], w[0][1] - yard[1]) > 24, w)
t.step(2)
FIG = "(id => { const f = HYARD.f[id], a = HS.army.find(q => q.id === id); if (!f || !a) return null; const s = hYardSpot(f.k); return [Math.round(Math.hypot(f.u.x - s[0], f.u.y - s[1])), !!a.wk, f.u.moving, a.tr, HYARD.hits]; })(%d)" % walker[4]
d = [t.js(FIG)]
for i in range(40):
    t.step(30); d.append(t.js(FIG))
    if d[-1] and not d[-1][1]:
        break
on_way = [q for q in d if q and q[1]]
t.check('they walk there, nearer each moment (%s)' % ' '.join(str(q[0]) for q in on_way[:8]), len(on_way) >= 3 and all(on_way[i][0] >= on_way[i + 1][0] for i in range(len(on_way) - 1)) and on_way[0][0] > on_way[-1][0] + 20 and on_way[1][2] == 1, d[:6])
t.check('and get there while still in training', bool(d[-1]) and not d[-1][1] and d[-1][0] <= 2 and d[-1][3] > 0, d[-1])
h0 = t.js("HYARD.hits"); t.step(400)
t.check('at the yard, they drill: the straw man is struck', t.js("HYARD.hits") > h0, [h0, t.js("HYARD.hits")])
t.check('the warden never moved', t.js("[HU.cmd.x, HU.cmd.y]") == u0, t.js("[HU.cmd.x, HU.cmd.y]"))

# ---------------- the drill yard's card: the row, or a reason, whatever the state ----------------
t.js("(() => { HS.lots['2n'].lv = 3; HS.stock.iron = 60; hDirty(); return 1; })()")   # (a garrison: room for four more; and iron for them)
t.js(HOME); t.step(2)
t.js("window.PAGE = (x, y) => { const r = cv.getBoundingClientRect(), k = r.width / cv.width; return [r.left + x * VS.ui * k, r.top + y * VS.ui * k]; }; window.SCR = (wx, wy) => [(wx - TOWN.vl) * TOWN.z / VS.ui, (wy - TOWN.vt) * TOWN.z / VS.ui]; 0")
p = t.js("(() => { const r = hLotRect('2n'), s = SCR(r[0] + r[2] / 2, r[1] + r[3] / 2); return PAGE(s[0], s[1]); })()")
t.pg.mouse.move(p[0], p[1]); t.js("render(1); render(1)"); t.pg.mouse.click(p[0], p[1]); t.step(2); t.pg.mouse.move(3, 3); t.look()
t.check('a click on the drill yard opens its card', t.js("TOWN.sel") == '2n', t.js("TOWN.sel"))


def card(name, want, extra=None):
    """The card as it stands: all six arms drawn (lit or greyed), or a reason; want: 'row', 'reason' or 'both'."""
    t.look(); words = t.js(DRAWN); tg = [q[0] for q in tags(t)]
    row = all(c in words for c in CLS)
    reason = [w for w in words if w in (want_reasons)]
    ok = (row if want == 'row' else bool(reason) if want == 'reason' else row and bool(reason)) and (extra is None or extra(words, tg))
    t.check("the card %s: %s" % (name, 'the row' if want == 'row' else 'a reason, "%s"' % (reason[0] if reason else '') + (' and the row, greyed' if want == 'both' else '')), t.js("TOWN.sel") == '2n' and ok, [t.js("TOWN.sel"), row, reason, [q for q in tg if 'train' in q]])
    return words, tg


want_reasons = t.js("[HTRN_NOBODY, 'no room: the garrison, raised, holds more', 'no room: the barracks, raised, holds more', 'soldiers are trained here once it stands']")
words, tg = card('with nobody idle offers "take one from" and its arms are lit', 'row', lambda w, g: 'take one from:' in w and any(q.startswith('btn:train from ') for q in g) and 'btn:train bow' in g)
ch = [q[len('btn:train from '):] for q in tg if q.startswith('btn:train from ')]
ok1 = press(t, 'btn:train from ' + ch[-1]); who3 = t.js("(() => { const p = hTrainPick(); return [p.f.n, p.from]; })()"); ok2 = press(t, 'btn:train pike')
new3 = t.js(NEWEST); feed = t.js(FEED)
t.check('on the card: "%s", then PIKE: the pike comes from there, and the feed says who' % ch[-1], ok1 and ok2 and who3[1] == ch[-1] and new3[0] == who3[0] and new3[1] == 'pike' and any((who3[0] + ' leaves the ' + ch[-1]) in s for s in feed), [ok1, ok2, who3, new3, feed[:2]])
t.shot('hearth_train_card.png')
g = t.js(LINES)
t.check('on SQUADS what a drill means stands clear of the button under it, however low the row', len(g) > 8 and min(q[1] for q in g) >= 10, g[:6])
g = t.js(GAPS)
t.check('on the card each good of a price is on a line of its own, and the next arm\'s well clear of it', len(g[0]) == 5 and min(g[0]) >= 8 and g[1] == [[1, 1]] * 6, g)
# (someone new, and nowhere wanting them: they stand idle, and the card names them)
t.js("(() => { hFolkCome(); const f = HS.folk[HS.folk.length - 1]; f.met = 1; hAssign(); return 1; })()"); t.step(2)
nm = t.js("(() => { const f = HS.folk.find(q => !q.job && !q.out); return f && f.n; })()")
card('with %s idle names them, and offers no yards' % nm, 'row', lambda w, g: bool(nm) and (nm + ', idle') in w and not any(q.startswith('btn:train from ') for q in g))
t.js("HS.lots['2n'].fire = 1; 0"); card('burning', 'row'); t.js("HS.lots['2n'].fire = 0; 0")
t.js("(() => { const L = HS.lots['2n']; L.up = 1; L.b = .3; hDirty(); return 1; })()")
card('raised (going up a level, it trains on)', 'row', lambda w, g: 'GOING UP' in w)
t.shot('hearth_train_card_up.png')
t.js("(() => { const L = HS.lots['2n']; L.up = 0; L.b = 0; for (let i = 0; HS.army.length < hArmyCap() && i < 9; i++) HS.army.push(Object.assign({}, HS.army[0], { id: 900 + i, u: null, wk: null, tr: 0 })); hDirty(); return HS.army.length; })()")
card('full', 'both')
t.js("(() => { HS.army = HS.army.filter(a => a.id < 900); window.__F = HS.folk; HS.folk = []; return 1; })()")
card('with nobody at all in the town to train', 'both')
t.js("(() => { HS.folk = window.__F; const L = HS.lots['2n']; L.lv = 0; L.up = 1; L.b = .2; hDirty(); return 1; })()")
card('going up the first time', 'reason', lambda w, g: not any(q.startswith('btn:train ') for q in g))
t.shot('hearth_train_card_new.png')
t.key('Escape'); t.step(2); t.js("TOWN.sel = null; 0"); t.step(2)
t.key('KeyK'); t.step(2); t.pg.mouse.move(3, 3); words = t.js(DRAWN)
t.check('and K, while it goes up the first time: one line, when it will train', any(w.startswith('The drill yard is going up') for w in words) and not [q for q in tags(t) if q[0].startswith('btn:train ')], [w for w in words if 'drill yard' in w.lower()][:3])
t.key('Escape'); t.step(2)
t.js("(() => { delete HS.lots['2n']; hDirty(); return 1; })()")
t.key('KeyK'); t.step(2); t.pg.mouse.move(3, 3); words = t.js(DRAWN)
t.check('with no drill yard at all, K says in one line what to build', any(w.startswith('Soldiers are trained at a DRILL YARD') for w in words) and not [q for q in tags(t) if q[0].startswith('btn:train ')], [w for w in words if 'DRILL YARD' in w][:3])
t.key('Escape'); t.step(2)

# ---------------- the call to arms ----------------
oc = [t.js("hOnCall()")]
t.js("(() => { HS.lots['2n'] = { k: 'barracks', lv: 3, up: 0, b: 0, seed: 5, acc: 0 }; hDirty(); return 1; })()")
oc.append(t.js("hOnCall()"))
t.js("(() => { HS.folk.forEach(f => { if (!f.job) { f.job = '3s'; f.st = 'start'; f.free = 0; } }); HS.lots['3s'].w = 3; hAssign(); return 1; })()")
b = t.js("[hIdle(), HS.folk.filter(f => f.job === '3s').length, HS.army.length, hArmyCap(), HS.folk.filter(f => f.job).length]")
t.js("(() => { hFolkCome(); HS.folk[HS.folk.length - 1].met = 1; hAssign(); return 1; })()"); t.step(2)
a = t.js("[hIdle(), HS.folk.filter(f => f.job === '3s').length, hOnCall(), !!hJobSpare()]")
t.check('with no drill yard nobody is kept on call; with one standing and room in it, one is (%s)' % oc, oc == [0, 1], oc)
t.check('a newcomer, with the field wanting a hand, is kept free for the yard, and MORE HANDS will not take them', b[0] == 0 and a[0] == 1 and a[1] == b[1] and a[2] == 1 and not a[3], [b, a])
t.js("(() => { const f = HS.folk.find(q => !q.job && !q.out); f.draft = 1; f.draftDay = hTownDay(); return 1; })()")
dr = t.js("[hOnCall(), (() => { HS.folk.find(q => q.draft).draft = 0; return hOnCall(); })()]")
t.check('one drafted, waiting at the yard, is the one on call', dr == [0, 1], dr)
t.js("(() => { for (let i = 0; HS.army.length < hArmyCap() && i < 9; i++) HS.army.push(Object.assign({}, HS.army[0], { id: 900 + i, u: null, wk: null, tr: 0 })); hAssign(); return 1; })()")
c = t.js("[hOnCall(), hIdle(), HS.folk.filter(f => f.job).length]")
t.check('with the army full, nobody is kept: the one on call is put to work, at a yard that wants a hand', c == [0, 0, b[4] + 1], [b, c])
t.js("HS.army = HS.army.filter(a => a.id < 900); 0")

# ---------------- the last hands at food or wood: only when nobody else can go ----------------
t.js("(() => { HS.folk = HS.folk.slice(0, 2); HS.folk[0].job = '3s'; HS.folk[1].job = '-4n'; for (const f of HS.folk) { f.out = 0; f.draft = 0; f.free = 0; } HS.lots['3s'].w = 1; HS.lots['-4n'].w = 1; HS.stock.iron = 60; hDirty(); return 1; })()")
t.key('KeyK'); t.step(2); t.pg.mouse.move(3, 3)
ch = chips(t); last = t.js("hTrainFroms().map(o => [o.n, o.last])")
t.check('with only the last farmer and the last woodcutter at work, they are offered, as the last of them: %s' % last, sorted(ch) == ['field', "woodcutters' camp"] and all(q[1] for q in last), [ch, last])
ok = press(t, 'btn:train scout'); feed = t.js("TOWN.feed.map(f => [f.text, f.col])")
t.check('taken, the feed says so in red: nobody brings it in now', ok and any('Nobody brings in' in s and c == '#ff9a8a' for s, c in feed[:2]), feed[:2])
t.key('Escape'); t.step(2)

# ---------------- on a phone: the row answers a finger ----------------
bad, errs = t.bad, t.errs[:]; t.b.close(); t.pw.stop()
p = Town(size=(844, 390), phone=True); p.bad += bad; p.errs[:0] = errs
p.grow(); p.step(30); p.js(QUIET)
r = p.js(SET); p.step(5)
at = p.js("hLotAt('2n')")
p.js("(() => { const u = HU.cmd; u.x = u.px = %d; u.y = u.py = %d; u.st = 'idle'; TOWN.snap = 1; hNearScan(); return 1; })()" % (at[0], at[1] + 6)); p.step(2); p.look()
b = p.pg.locator('#mobileUse').bounding_box()
if b:
    p.pg.touchscreen.tap(b['x'] + b['width'] / 2, b['y'] + b['height'] / 2)
p.step(3); p.look()
tg = [q[0] for q in p.tags()]
p.check('phone: by the yard, USE opens its card, with every arm and every yard to take from tagged for a finger', p.js("TOWN.sel") == '2n' and 'btn:train bow' in tg and any(q.startswith('btn:train from ') for q in tg), [p.js("TOWN.sel"), [q for q in tg if 'train' in q]])
who = p.js("(() => { const p = hTrainPick(); return [p.f.n, p.from]; })()")
ok = p.tap('train bow'); new = p.js(NEWEST); feed = p.js(FEED)
p.check('phone: a finger on BOW (asked WHICH? where it sits close) trains %s, from the %s' % tuple(who), ok and new and new[0] == who[0] and new[1] == 'bow' and any(who[0] + ' leaves the ' + who[1] in s for s in feed), [ok, new, feed[:2]])
p.shot('hearth_train_phone_card.png')
p.pg.set_viewport_size({'width': 390, 'height': 844}); p.step(4); p.js("TOWN.sel = '2n'; 0"); p.look(); g = p.js(GAPS)
p.check('phone held upright: the same, though the card is narrow', p.js("[VS.uw, TOWN.sel]") == [360, '2n'] and len(g[0]) == 5 and min(g[0]) >= 8 and g[1] == [[1, 1]] * 6, [p.js("[VS.uw, TOWN.sel]"), g])
p.shot('hearth_train_phone_up.png'); p.pg.set_viewport_size({'width': 844, 'height': 390}); p.step(4)
p.js("TOWN.sel = null; 0"); p.step(2)
p.tap('LEDGER'); p.look()
if p.js("HLED.tab") != 'army':
    p.tap('tab army')
p.look(); ch = [q[0][len('btn:train from '):] for q in p.tags() if q[0].startswith('btn:train from ')]
pick = ch[-1] if ch else ''
ok1 = p.tap('train from ' + pick) if pick else False
who = p.js("(() => { const p = hTrainPick(); return [p.f.n, p.from]; })()")
ok2 = p.tap('train scout'); new = p.js(NEWEST); feed = p.js(FEED)
p.check('phone: in the ledger\'s ARMY, a finger on "%s" then SCOUT trains one of its hands' % pick, ok1 and ok2 and who[1] == pick and new[0] == who[0] and new[1] == 'scout' and any(who[0] + ' leaves the ' + pick in s for s in feed), [ok1, ok2, who, new, feed[:2]])
p.shot('hearth_train_phone_k.png')
p.done()
