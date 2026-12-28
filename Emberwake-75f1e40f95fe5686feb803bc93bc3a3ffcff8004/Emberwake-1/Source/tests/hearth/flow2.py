# The store's flow, part two (brief 5.5, 5.6, 5.16 and 5.17: game/16-hearth/90-flow.js, its numbers in
# BALANCE_CONFIG.flow; flow.py has the day's parts, the net against what the store truly does, and the eight days at the
# BEACON). Checked here: a woodcutter's bundle about every quarter of a minute, each with a pop naming who brought it and from
# where (8.9); the food's rate and its mouths on the top bar and the stores page; the hound that runs down game; the
# near wood that is always there, grows back near home and is kept in the save; what came in while you were out; the
# full store's word, once in a while, naming where more room comes from; the world's traits at the start, on the fire's
# tooltip and on the hearth's card; a price that would leave the fire short, said on the price and again when it is
# paid; the realm market's staples on five worlds, every day, and wood bought from its page by clicks; and on a BARREN
# world, two runs that follow the goals as a player would (homes as the beds fill, a salve a day): the town is told a
# day before its food runs out, and, heeding it, food never stays at nothing for half a day; nor does the fire go hungry
# without a word the evening before.
import os, sys, json, re, math
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(HERE, 'helpers'))
import hearth
from hearth import Town, WALK, OWN_LAND

# (no raid, no visitor, no beast or band from the country: what moves the store here is only what the test makes)
QUIET = "HBESTS.t = 1e12; HS.nextRaid = 1e12; HS.come = 1e12; HS.life.next = 1e9; HSITE.ambT = 1e15; window.hRaidStart = () => null; window.hSitesTick = () => {}; window.hWayTick = () => {}; window.hWildTick = () => {}; 0"
# every line said: [tick, words, the clock's day (whole days counted by the test) and time, food, wood]
SAID = """(() => { const _s = hSay; window.__said = []; window.ABS = 0; window.hSay = function (text, col) { __said.push([HU.t, String(text), +(ABS + G.clock).toFixed(4), Math.floor(HS.stock.food), Math.floor(HS.stock.wood)]); return _s(text, col); }; return 1; })()"""
# a woodcutters' camp on a lot of its own, its hands at work
CAMP = """((key) => { HS.lots[key] = { k: 'lumber', lv: 1, up: 0, b: 0, seed: 5, acc: 0 }; delete HS.ruins[key]; hAssign(); return [key, hFlowName(HS.lots[key]), hWorkers(key)]; })"""
# open grass well out past the town, with no place of the country near it: [x, y]
OPEN = """(() => { const m = hMid(), h = hTownHalf(); for (const [ax, ay, sr] of [[60, 30, 160], [40, 20, 100], [24, 14, 60]]) for (let dx = h + 200; dx < h + 1500; dx += 30) for (const sg of [1, -1]) for (let y = 110; y <= 320; y += 15) { const x = m + sg * dx; let ok = true;
  for (let a = -ax; a <= ax && ok; a += 8) for (let b = -ay; b <= ay && ok; b += 8) if (hKindAt(x + a, y + b) !== HK.grass) ok = false;
  if (ok && !HC.sites.some(s => Math.hypot(s.x - x, s.y - y) < s.r + sr)) return [x, y]; } return null; })()"""
# where a canvas point lies on the page
PAGE = "([x, y]) => { const r = cv.getBoundingClientRect(), k = r.width / cv.width; return [Math.round(r.left + x * VS.ui * k), Math.round(r.top + y * VS.ui * k)]; }"
# everything drawn as words in one picture: [text, x, y, colour]
DRAWN = """(() => { const _d = drawText, out = []; window.drawText = function (c, s, x, y, col) { out.push([String(s), Math.round(x), Math.round(y), col]); return _d.apply(this, arguments); }; try { render(1); } finally { window.drawText = _d; } return out; })()"""
HOLD = """(n) => { if (!HWD.near) return 0; const ref = HWD.near.ref; pressed.KeyE = true; keys.KeyE = true; tick(); pressed.KeyE = false;
  let i = 1; for (; i < n && HWD.act && HWD.act.n === ref; i++) tick(); keys.KeyE = false; tick(); render(1); return i; }"""


def said_since(t, i0, pat):
    return [q for q in t.js("__said")[i0:] if re.search(pat, q[1])]


t = Town()
t.grow()
t.js(QUIET); t.js("G.clock = .12"); t.step(5)
t.js(SAID)

# ---------------- a bundle about every quarter of a minute, each with a pop (5.5) ----------------
camp = t.js(CAMP + "('1s')")
t.check('a woodcutters\' camp is worked by two hands', camp[2] == 2, camp)
# (8.9: the pop over a bundle put down names who brought it and from where, over them: hPopAt, "Rosa +6 wood from the
# woodcutters' camp", where it was a bare "+6" by hAdd's own pop)
# (counted over 13,680 ticks, a morning of the plain clock from .12 to noon, whatever pace this world's day runs at: a new
# world begins in a season dealt to it, and in the one with short days noon came after 11,400 ticks and nine bundles)
r = t.js("""(() => { const add = hAdd, pop = hPop, popAt = hPopAt, got = [], pops = []; window.hPop = function (x, s, col) { pops.push([HU.t, String(s)]); return pop.apply(this, arguments); };
  window.hPopAt = function (x, y, s, col) { pops.push([HU.t, String(s)]); return popAt.apply(this, arguments); };
  window.hAdd = function (res, n, x) { const k = add.apply(this, arguments); if (res === 'wood' && /hFolkTick/.test(new Error().stack)) got.push([HU.t, k]); return k; };
  try { for (let n = 0; n < 13680; n++) tick(); } finally { window.hAdd = add; window.hPop = pop; window.hPopAt = popAt; }
  const named = pops.filter(p => /^\\S.* \\+\\d+ wood from the /.test(p[1]));
  const gaps = got.slice(1).map((q, i) => q[0] - got[i][0]); return { got, gaps, mean: gaps.length ? gaps.reduce((a, b) => a + b, 0) / gaps.length : 0, pops: named.length, said: named.slice(0, 2).map(p => p[1]), most: BALANCE_CONFIG.flow.haul.most }; })()""")
print('bundles', json.dumps(r)[:400], flush=True)
t.check('from a camp of two, a bundle comes into the store about every quarter of a minute (900 ticks): every %.0f ticks over %d bundles' % (r['mean'], len(r['got'])), len(r['got']) >= 10 and 300 <= r['mean'] <= 1150, r['gaps'])   # (the walk to the trees and back is most of it, and the town was laid out roomier since: 780 to 920 over a handful of worlds. The bundle grows with the time it took, so nothing is lost by it)
t.check('...each of at most %d wood, and each with a pop where it is put down, naming who brought it and from where (8.9)' % r['most'], all(0 < q[1] <= r['most'] for q in r['got']) and r['pops'] >= len(r['got']), [r['pops'], len(r['got']), r['said']])

# ---------------- the food's rate and its mouths, on the top bar and the stores page (5.17) ----------------
t.js("render(1); render(1)")   # (the picture as it stands now: the loop above ran the clock without drawing, and the bar may have taken a row since)
tg = [q for q in t.tags() if q[0] == 'btn:stock food']
t.check('the top bar has the food', len(tg) == 1, tg)
t.pg.mouse.move(tg[0][1], tg[0][2]); t.step(2)
tip = t.js("(() => { render(1); return (TOWN.tip || []).map(l => l[0]); })()")
mouths = t.js("HS.folk.length + HS.army.length")
print('food tip', json.dumps(tip), flush=True)
t.check('the food\'s tooltip counts the mouths (%d) and gives the net a day' % mouths, any(('%d mouths' % mouths) in l for l in tip) and any(l.startswith('net ') for l in tip), tip)
t.click(tg[0][1], tg[0][2]); t.step(1)
d = t.js(DRAWN)
row = [q for q in d if q[0] == 'FOOD']
rate = [q for q in d if row and abs(q[2] - row[0][2]) <= 1 and re.match(r'^[+-]?\d+(/day)?$', q[0]) and q[1] > row[0][1] + 90]
t.check('a click on it opens the stores, where the food\'s row has its rate a day', t.js("UI.open") == 'town' and bool(row) and bool(rate), [t.js("UI.open"), row[:1], rate[:2]])
t.shot('flow2_stores.png')
t.js("closeUI()"); t.pg.mouse.move(640, 400); t.step(1)

# ---------------- the hound runs down game (5.17) ----------------
spot = t.js(OPEN)
t.check('open grass out past the town, for a hunt', bool(spot), spot)
t.js("""(([x, y]) => { HS.beasts.length = 0; for (const u of HU.list) if (u.b || u.prey) u.gone = true; HS.beasts.push({ id: ++HS.bid, n: 'Rook', k: 'hound', xp: 8, hp: 1, role: 'heel', tr: 0, w: 0, kl: 0, u: null, aw: 0 });
  const u = HU.cmd; u.x = u.px = x; u.y = u.py = y; u.path = null; G.clock = .2; return 1; })(%s)""" % json.dumps(spot))
t.step(180)
h = t.js("(() => { const b = HS.beasts[0]; return [!!(b.u && hAlive(b.u)), b.u ? Math.round(hDist(b.u, HU.cmd)) : -1]; })()")
t.check('a hound at heel walks with you', h[0] and h[1] < 80, h)
i0 = len(t.js("__said"))
r = t.js("""(([x, y]) => { const f0 = HS.stock.food + HS.pack.food; window.__stag = hBeastUnit('stag', x + 110, y + 10, 1, { calm: 1, brain: hPreyBrain, onDie: hWildDie }); let n = 0;
  let dz = 0, raid = 0, near = null; while (n < 3000 && hAlive(__stag)) { tick(); n++; if (HWD.danger) { dz++; if (!near) { const c = HU.cmd; let bd = 1e9; for (const o of HU.list) if (o !== c && o.team && hAlive(o) && !o.calm) { const d = hDist(c, o); if (d < bd) { bd = d; near = [String(o.kit || o.k || o.n), Math.round(d), o.team]; } } } } if (hRaidOn()) raid++; }
  const b = HS.beasts[0], meat = __stag.meat | 0; if (!hAlive(__stag)) hCarcTake(__stag); return { dead: !hAlive(__stag), n, meat, food: HS.stock.food + HS.pack.food - f0, heel: b.u ? Math.round(hDist(b.u, HU.cmd)) : -1, danger: dz, raid, near }; })(%s)""" % json.dumps(spot))
print('hunt', json.dumps(r), flush=True)
s = said_since(t, i0, r'runs down a stag')
t.check('a stag near you: the hound runs it down (%d ticks), and says so' % r['n'], r['dead'] and bool(s), [r, s[:1]])
# (the meat of a kill made with the warden by lies on it until it is taken: 68-wildlife.js. It is taken, and counted;
# one run down far from the warden goes to the store by itself, as it always did)
t.check('...and what it killed is food, in your pack or the store (+%d)' % r['food'], r['food'] >= 4, r)
h = t.js("(() => { let n = 0, b; for (; n < 900; n++) { tick(); b = HS.beasts[0]; if (b && b.u && hAlive(b.u) && hDist(b.u, HU.cmd) < 60 && !b.u.hunt) break; } return [b && b.u && hAlive(b.u) ? Math.floor(hDist(b.u, HU.cmd)) : -1, !!(b && b.u && b.u.hunt), n]; })()")
t.check('...then it comes back to heel (in %d ticks)' % h[2], 0 <= h[0] < 60 and not h[1], h)

# ---------------- the near wood: always there, growing back near home, kept in the save (5.16) ----------------
NEAR = """(() => { const N = BALANCE_CONFIG.flow.near, mid = hMid(), h = hTownHalf() + 24; const near = n => { const dx = Math.abs(n.x - mid) - h; return dx > 0 && dx < N.r && n.y > 120 && n.y < 250; };
  const L = HC.nodes.filter(n => (n.k === 'log' || n.k === 'stone') && near(n) && !n.cz && hNodeLeft(n) > 0); return { log: L.filter(n => n.k === 'log').length, stone: L.filter(n => n.k === 'stone').length, ids: L.map(n => n.id), xn: HS.xn.length, N }; })()"""
t.js("(() => { const u = HU.cmd; u.x = u.px = hMid(); u.y = u.py = 200; G.clock = .2; return 1; })()")
EVERY = t.js("BALANCE_CONFIG.flow.near.every")
t.step(EVERY + 10)
a = t.js(NEAR)
t.check('a few logs (%d) and a stone (%d) lie within %d of the town\'s edge' % (a['N']['log'], a['N']['stone'], a['N']['r']), a['log'] >= a['N']['log'] and a['stone'] >= a['N']['stone'], a)
# (all of them taken, down to the last piece: by day, more come down or show through on clear grass there)
t.js("(() => { for (const n of HC.nodes) if ((n.k === 'log' || n.k === 'stone') && hNodeLeft(n) > 0) { const D = HNODE[n.k], mid = hMid(), dx = Math.abs(n.x - mid) - hTownHalf() - 24; if (dx > 0 && dx < BALANCE_CONFIG.flow.near.r) HS.nodes[n.id] = [D.of, worldDays() + 99]; } return 1; })()")
b = t.js(NEAR)
t.check('...taken to the last piece, there are none', b['log'] == 0 and b['stone'] == 0, b)
t.step(EVERY + 10)
c = t.js(NEAR)
t.check('by day, within %d ticks, logs and a stone lie there again' % EVERY, c['log'] >= c['N']['log'] and c['stone'] >= c['N']['stone'] and c['xn'] > a['xn'], c)
# (fallen wood near home lies there again the sooner)
r = t.js("""(() => { const n = HC.nodes.find(q => q.k === 'log' && q.id[0] !== 'x' && Math.hypot(q.x - hMid(), q.y - 184) < BALANCE_CONFIG.gather.home && hNodeLeft(q) > 0) || HC.nodes.find(q => q.k === 'log' && Math.hypot(q.x - hMid(), q.y - 184) < BALANCE_CONFIG.gather.home);
  if (!n) return null; HS.nodes[n.id] = [HNODE.log.of - 1, 0]; HS.pack.wood = 0; hNodeTake(n); const q = HS.nodes[n.id]; return [+(q[1] - worldDays()).toFixed(2), BALANCE_CONFIG.gather.back, HNODE.log.back]; })()""")
t.check('a log taken near home lies there again in %s days (the far woods: %s)' % (r and r[1], r and r[2]), bool(r) and abs(r[0] - min(r[1], r[2])) < .05, r)
keep = t.js("HS.xn.map(q => q[0])")
t.js("(() => { G.dirty = true; saveWorld(true); return 1; })()")
t.reload()
t.js(QUIET); t.step(5)
r = t.js("((ids) => [HS.xn.length, ids.filter(id => HC.nodes.some(n => n.id === id)).length])(%s)" % json.dumps(keep))
t.check('...kept in the save: after a reload all %d lie where they were laid' % len(keep), r[0] == len(keep) and r[1] == len(keep), [r, keep])
t.js(SAID)

# ---------------- while you were out (5.5) ----------------
camp = t.js(CAMP + "('1s')")
spot = t.js(OPEN)
r = t.js("""(([x, y]) => { const u = HU.cmd; G.clock = .12; HEC.away = null; u.x = u.px = x; u.y = u.py = y; u.path = null; const add = hAdd; let got = 0;
  window.__got = 0; window.__add = add;
  window.hAdd = function (res, n, wx) { const k = add.apply(this, arguments); if (HEC.away && res === 'wood' && /hFolkTick/.test(new Error().stack)) __got += k; return k; };
  for (let n = 0; n < BALANCE_CONFIG.flow.away.t + 900; n++) tick(); return [__got, hAtHome(u.x)]; })(%s)""" % json.dumps(spot))
i0 = len(t.js("__said"))
t.js("(() => { const u = HU.cmd; u.x = u.px = hMid() + 20; u.y = u.py = 200; u.path = null; return 1; })()")
t.step(90)
# (counted while the town kept its tally, HEC.away: from the first look after the warden left until the look that finds
# them home again, so a load brought in on the way back is in both)
r[0] = t.js("(() => { window.hAdd = window.__add; return __got; })()")
s = said_since(t, i0, r'^While you were out')
print('away', r, s, flush=True)
t.check('out past the land for a while: home again, the feed says what came in meanwhile', bool(s) and r[0] > 0 and not r[1], [r, s])
m = re.search(r"woodcutters' camp brought in (\d+) wood", s[0][1]) if s else None
t.check('...the woodcutters\' camp, and how much: %s (%d came in)' % (m and m.group(1), r[0]), bool(m) and abs(int(m.group(1)) - r[0]) <= 1, s[:1])

# ---------------- the full store: once in a while, and where more room comes from (5.6) ----------------
i0 = len(t.js("__said"))
r = t.js("""(() => { const S = HS, cap = hCap(); for (const k of HRES) S.stock[k] = cap; S.pack.wood = 8; const u = HU.cmd, d = hStoreDoor(u.x); u.x = u.px = d[0]; u.y = u.py = d[1]; u.path = null; HEC.fullT = undefined; HWD.bankT = -1e9; return [cap, hCapNext()]; })()""")
t.step(200)
s1 = said_since(t, i0, r'^The store is full')
t.step(1200)
s2 = said_since(t, i0, r'^The store is full')
full = t.js("BALANCE_CONFIG.flow.full")
t.js("HWD.bankT = -1e9"); t.step(full + 200)
s3 = said_since(t, i0, r'^The store is full')
print('full', r, s3, flush=True)
t.check('home with a pack and the store full: it says so, and where more room comes from ("%s")' % r[1], len(s1) == 1 and r[1] in s1[0][1] and ('of each' in s1[0][1]), s1)
t.check('...not again at every pass of the store (still once after 1200 more ticks)', len(s2) == 1, len(s2))
t.check('...but again after %d ticks, if it still is' % full, len(s3) == 2, len(s3))
t.js("(() => { const cap = hCap(); for (const k of HRES) HS.stock[k] = Math.round(cap * .5); HS.pack.wood = 0; return 1; })()")

# ---------------- the world's traits: at the start, on the fire's tooltip, on the hearth's card (5.17) ----------------
t.js(OWN_LAND); T = t.js("hTraitLines()")
t.check('this world has its three traits', bool(T) and len(T['names'].split(', ')) == 3, T)
i0 = len(t.js("__said"))
t.js("HS.trSaid = 0"); t.step(60)
s = said_since(t, i0, r'^This land is ')
t.check('they are said at the start, once the fire is lit: "%s"' % (s[0][1] if s else ''), bool(s) and T['names'] in s[0][1], s)
t.step(60)
t.check('...once', len(said_since(t, i0, r'^This land is ')) == 1)
fx = t.pg.evaluate(PAGE, [12, 8])   # (on the fire's medallion: what stands beside it, the town's seal or the fire's name, depends on how wide the bar is)
t.pg.mouse.move(fx[0], fx[1]); t.step(1)
tip = t.js("(() => { render(1); return (TOWN.tip || []).map(l => l[0]); })()")
t.check('the fire\'s tooltip in the top bar names them', any(l.startswith('this land: ') and T['names'].lower() in l for l in tip), tip)
t.pg.mouse.move(640, 400)
mid = t.js("hMid()")
t.pg.evaluate(WALK, [mid + 10, 176, 1500]); t.js("hNearScan()"); t.pg.evaluate(HOLD, 3); t.js("render(1); render(1)")
t.check('E at the hearth opens its card', t.js("TOWN.sel") == '0p', t.js("TOWN.sel"))
d = t.js(DRAWN)
land = [q for q in d if q[0] == 'LAND' or T['names'].lower()[:12] in q[0].lower()]
# (the card itself says nothing of the land any more: plainer.py. The fire's tooltip, above, and THIS WORLD in the menu do)
t.check('the hearth\'s card has no LAND row (the plain card)', not land, land)
t.shot('flow2_hearth_card.png')
t.pg.mouse.move(640, 400); t.key('Escape')
t.step(2)

# ---------------- a price that would leave the fire short (5.16) ----------------
# (after dusk, when the yards bring in no more: the store holds what the fire needs by morning and five more)
r = t.js("""(() => { const S = HS; G.clock = .64; S.fuel = .5; for (const k in S.lots) { const L = S.lots[k]; if (L.k === 'lumber') L.w = 0; } hAssign(); const need = hFireNeed(hToMorning()); S.stock.wood = need + 5; return [need, Math.round(hWoodSpare()), HB.farm.lv[0].c[HCOST.indexOf('wood')]]; })()""")
t.check('at dusk the store has %d wood, %d spare: a field at %d wood would leave the fire short' % (r[0] + 5, r[1], r[2]), r[0] > 0 and r[1] < r[2] <= r[0] + 5, r)
t.open_build()   # (BUILD by its key, B: there is no dock. 63-calm.js)
rows = t.js("""(() => { const _c = hCostRow, out = []; window.hCostRow = function (c, cost, x, y) { out.push([cost ? cost.slice() : null, Math.round(x), Math.round(y)]); return _c.apply(this, arguments); }; try { render(1); } finally { window.hCostRow = _c; } return out; })()""")
fc = t.js("HB.farm.lv[0].c")
fr = [q for q in t.tags() if q[0] == 'btn:build farm']
pr = [q for q in rows if fr and q[0] and q[0][:len(fc)] == fc]
for q in pr:
    q.append(abs(t.pg.evaluate(PAGE, [q[1], q[2]])[1] - fr[0][2]))
pr.sort(key=lambda q: q[3])
t.check('BUILD shows the field with its price', bool(pr) and pr[0][3] < 30, [fr, pr[:3]])
if pr:
    p = t.pg.evaluate(PAGE, [pr[0][1] + 4, pr[0][2] + 3]); t.pg.mouse.move(p[0], p[1]); t.step(1)
    tip = t.js("(() => { render(1); return (TOWN.tip || []).map(l => l[0]); })()"); one = t.js("(() => { const L = (TOWN.tip || []).filter(Boolean), w = L.find(l => l[3]); return (w || L[0] || [''])[0]; })()")   # (the one line that is shown)
    t.check('over its wood, in one line: "leaves %d wood: the fire needs %d by morning"' % (r[0] + 5 - r[2], r[0]), bool(tip) and one == 'leaves %d wood: the fire needs %d by morning' % (r[0] + 5 - r[2], r[0]), [one, tip])
t.shot('flow2_price_short.png')
row = [q for q in t.tags() if q[0] == 'btn:build farm']
i0 = len(t.js("__said"))
if row:
    t.click(row[0][1], row[0][2]); t.js("render(1)")
    spot = t.pg.evaluate("(k) => { const R = hKindRoom(k, 1); if (!R.n) return null; const m = hMid(); R.spots.sort((a, b) => Math.hypot(a[0] - m, a[1] - 184) - Math.hypot(b[0] - m, b[1] - 184)); return R.spots[0]; }", 'farm')
    AT = "([wx, wy]) => { render(1); const r = cv.getBoundingClientRect(), k = r.width / cv.width; return [r.left + (wx - TOWN.vl) * TOWN.z * k, r.top + (wy - TOWN.vt) * TOWN.z * k]; }"
    if spot:
        p = t.pg.evaluate(AT, spot); t.click(p[0], p[1]); t.js("render(1)")
        if t.js("!!TOWN.place"): t.click(p[0], p[1]); t.js("render(1)")
s = said_since(t, i0, r'leaves \d+ wood: the fire needs')
t.check('put down all the same: the feed says it, "%s"' % (s[0][1] if s else ''), bool(s) and s[0][1].startswith('Building the field leaves %d wood' % (r[0] + 5 - r[2])), s)
t.js("closeUI()"); t.step(1)

# ---------------- the realm market's staples (5.16) ----------------
# (bought from its page, by clicks: R, MARKET, OFFERS, and BUY on the wood)
t.js("(() => { const R = HS.realm; R.ag = 500; G.clock = .2; HS.stock.wood = 100; return 1; })()")
t.step(5)
t.key('r'); t.js("render(1); render(1)")
at = [q for q in t.tags() if q[0] == 'btn:realm market']
if at: t.click(at[0][1], at[0][2])
at = [q for q in t.tags() if q[0] == 'btn:realm mk 0']
if at: t.click(at[0][1], at[0][2])
st = t.js("HS.realm.mk.l.filter(q => q.st).map(q => [q.id, q.g, q.n, q.p, q.k])")
wood = [q for q in st if q[1] == 'wood']
t.check('the market has its staples: wood, food and stone, a lot of each', sorted(q[1] for q in st) == ['food', 'stone', 'wood'], st)
i0 = len(t.js("__said"))
btn = [q for q in t.tags() if wood and q[0] == 'btn:realm take %d' % wood[0][0]]
t.check('the wood is on the page, with its BUY', bool(btn), [q[0] for q in t.tags() if q[0].startswith('btn:realm take')])
t.shot('flow2_market.png')
if btn:
    t.click(btn[0][1], btn[0][2])
s = said_since(t, i0, r'^Bought \d+ wood')
t.check('BUY: "%s"' % (s[0][1] if s else ''), bool(s), s)
w0 = t.js("HS.stock.wood")
t.js("closeUI()")
t.js("(() => { const R = HS.realm; for (const q of R.cart) q[2] = R.t + 2 / 36000; return R.cart.length; })()")
t.step(620)
t.check('...and the cart brings it in', t.js("HS.stock.wood") >= w0 + (wood[0][2] if wood else 1) - .01, [w0, t.js("HS.stock.wood")])

# (five worlds, eight days each: wood is on offer every day, morning and evening, at the realm's price)
for seed in (3, 7, 11, 14, 21):
    t.js("createWorld({ name: 'Flow', seed: '%d', size: 1, shape: 0, mode: 0, skin: 0, hearth: 1 })" % seed)
    t.pg.wait_for_function(hearth.IN_PLAY, timeout=60000); t.js("G.manual = true"); t.js(QUIET)
    t.js("HS.fire = 2; HS.fuel = 1"); t.step(5)
    days = t.js("""(() => { const R = HS.realm, out = []; if (!R.on) return null;
      const look = () => { const q = R.mk.l.find(o => o.st && o.g === 'wood' && o.k === 's'); return q ? [q.n, q.p, Math.max(1, Math.round(hRealmPrice('wood')))] : null; };
      for (let d = 0; d < 8; d++) { const m = look(); R.t = Math.floor(R.t) + .8; tick(); const e = look(); out.push([Math.floor(R.t), m, e]); R.t = Math.floor(R.t) + 1 - 3 / 36000; for (let i = 0; i < 6; i++) tick(); }
      return out; })()""")
    ok = bool(days) and all(d[1] and d[2] for d in days)
    t.check('world %d: wood on the market every day of eight, morning and evening (a lot of %s)' % (seed, days and days[0][1] and days[0][1][0]), ok, days)

# ---------------- a BARREN world: hunger seen coming, and not staying (5.17) ----------------
barren = t.js("(() => { for (let i = 1; i < 500; i++) if (traitsOf(i).includes('barren')) return i; return -1; })()")
PLAYER = r"""((heed) => { window.PL = { heed, homes: 10, hd: {}, day: -1, bud: {}, said: [], zero: null, zeros: [], most0: 0, lows: [], salve: -1, fields: 0, abs: 0, done: [] };
  const _s = window.__hSay0 || (window.__hSay0 = hSay); window.hSay = function (text, col) { PL.said.push([+(PL.abs + G.clock).toFixed(3), String(text), Math.floor(HS.stock.food), Math.floor(HS.stock.wood)]); return _s(text, col); };
  // (the warden's own hands: each day, what the goal in hand still lacks, up to what a player brings home in a day)
  window.PLgather = c => { if (!c) return; HCOST.forEach((r, k) => { const need = (c[k] | 0) - HS.stock[r]; if (need > 0 && PL.bud[r] > 0) { const g = Math.min(need, PL.bud[r]); PL.bud[r] -= g; HS.stock[r] += g; } }); };
  window.PLbuild = kind => { const c = HB[kind].lv[0].c; PLgather(c); if (!hCan(c)) return false; const R = hKindRoom(kind, true); if (!R || !R.spots.length) return false; const m = hMid();
    const sp = R.spots.slice().sort((a, b) => Math.hypot(a[0] - m, a[1] - 184) - Math.hypot(b[0] - m, b[1] - 184))[0]; const k = hBuildAt(kind, sp[0], sp[1]); if (k) PL.done.push([+(PL.abs + G.clock).toFixed(2), kind]); return !!k; };
  window.PLstep = () => { const S = HS, d = hTownDay(); if (PL.day !== d) { PL.day = d; PL.bud = { wood: 60, stone: 30, iron: 6 }; }
    if (!S.fire) { S.pack.wood = Math.max(S.pack.wood, 6); hRaiseFire(); return; }
    // (every bed taken: raise a home, as WORTH DOING NOW asks: two a day at most)
    if (S.folk.length + S.army.length >= hBeds() && !Object.values(S.lots).some(L => L.k === 'house' && L.up) && Object.values(S.lots).filter(L => L.k === 'house').length < PL.homes && (PL.hd[d] | 0) < 2) { if (PLbuild('house')) PL.hd[d] = (PL.hd[d] | 0) + 1; }
    // (a salve a day, as playtest 4 made them)
    if (PL.salve !== d && G.clock > .5 && !hSalveWhy()) { hMakeSalve(); PL.salve = d; }
    const g = hGoal(); if (!g) return; PL.goal = g.t;
    if (g.build && !g.up && !g.key) { PLbuild(g.build); return; }
    if (g.fire) { PLgather(HFIRE[S.fire + 1].c); if (!hFireWhy()) hRaiseFire(); return; }
    if (/BRAZIER/.test(g.t)) { const p = hSanctAt('oldfire'); PLgather([BALANCE_CONFIG.sanctuary.brazier.wood]); if (p) hSanctKindle(p); return; }
    if (/PALISADE/.test(g.t) || g.t === 'COME HOME') { S.sanct.scout = 1; S.told.scoutHome = 1; return; }
    if (g.t === 'TRAIN A SOLDIER') { PLgather(HCLS.blade.c); if (!hTrainWhy('blade')) hTrain('blade'); return; }
    if (g.t === 'SCOUT THE COUNTRY') { S.told.scouted = 1; return; }
  };
  // (heeding the food's warning: what its Help says, a field)
  window.PLheed = () => { const w = PL.said.filter(q => /^Food runs out|^The store is out of food/.test(q[1])), last = w[w.length - 1]; if (!PL.heed || !last || last[0] <= (PL.heededAt || -1)) return; if (PLbuild('farm')) { PL.heededAt = last[0]; PL.fields++; } };
  window.PLday = () => { const end = PL.abs + 1; let n = 0; while (PL.abs < end) { const c = G.clock, l0 = HS.low; tick(); n++; if (G.clock < c) PL.abs++;
      const t = +(PL.abs + G.clock).toFixed(3), f = HS.stock.food;
      if (f < 1 && HS.folk.length + HS.army.length > 3) { if (PL.zero === null) PL.zero = t; } else if (PL.zero !== null) { PL.zeros.push([PL.zero, t]); PL.most0 = Math.max(PL.most0, t - PL.zero); PL.zero = null; }
      if (HS.low && !l0 && !(HS.doused > 0)) PL.lows.push(t);   // (hungry for wood: a fire the dark put out, a sack or the blood moon's wraith, is told by its own banner, 9.5)
      if (n % 300 === 0) { PLstep(); PLheed(); } }
    return { abs: PL.abs, food: Math.floor(HS.stock.food), wood: Math.floor(HS.stock.wood), folk: HS.folk.length, army: HS.army.length, beds: hBeds(), goal: PL.goal, net: +hFlow('food').net.toFixed(1), zeros: PL.zeros, zero: PL.zero, lows: PL.lows, fields: PL.fields }; };
  return 1; })"""
runs = {}
for heed in (0, 1):
    t.js("createWorld({ name: 'Barren', seed: '%d', size: 1, shape: 0, mode: 0, skin: 0, hearth: 1 })" % barren)
    t.pg.wait_for_function(hearth.IN_PLAY, timeout=60000); t.js("G.manual = true"); t.js(QUIET)
    tr = t.js("WT_KEYS")
    t.js(PLAYER + "(%d)" % heed)
    for d in range(9):
        r = t.js("PLday()")
        print('barren %s day %d: %s' % ('heed' if heed else 'ignore', d + 1, json.dumps(r)), flush=True)
    said = t.js("PL.said")
    end = t.js("PL.zero")
    if end is not None:
        r['zeros'].append([end, r['abs'] + 1])
    runs[heed] = (r, said, tr)
    for q in said:
        if re.search(r'^Food|^The store is out|^There is nothing|has left to find|^What would help: (a|another) FIELD|^This land|^Wood runs|can.t feed|burns low', q[1]):
            print('   said', json.dumps(q), flush=True)
r, said, tr = runs[0]
t.check('world %d is BARREN' % barren, 'barren' in tr, tr)
t.check('at the start, the land is said: "BARREN: little grows here: fields matter"', any(q[1].startswith('This land is ') and 'BARREN: little grows here: fields matter' in q[1] for q in said), [q[1] for q in said if q[1].startswith('This land')])
FW = lambda q: q[1].startswith('Food runs out') or q[1].startswith('The store is out of food')
w = [q for q in said if FW(q)]
t.check('following the goals and filling the beds, not heeding: the food runs out (so the next check is worth something)', len(r['zeros']) > 0, r)
# (the forecast is good to a few food. In five runs of 28, on two builds, the store came to the end of the night on its
# last handful and stood empty for some minutes before dawn already, not only the next day: the first word was then .71 to
# .76 of a day before, else 1.2 to 1.5, and it had been said twice more by then)
for z in r['zeros'][:3]:
    ok = [q for q in w if z[0] - 1.6 <= q[0] <= z[0] - .65]
    t.check('food ran out on day %.2f: "Food runs out" was said a day before (between day %.2f and %.2f)' % (z[0] + 1, z[0] + 1 - 1.6, z[0] + 1 - .65), bool(ok), [z, [[q[0], q[1], q[2]] for q in w if q[0] <= z[0]][-4:]])
f = [q for q in said if q[1].startswith('What would help: ') and 'FIELD' in q[1]]
t.check('...each time with its help: a FIELD (10 wood), or food from the realm', bool(f) and all('FIELD (' in q[1] for q in f), f[:2])
t.check('the fire never went hungry without a word the evening before (%d times hungry)' % len(r['lows']), all(any(re.search(r"^Wood runs out|can.t feed the fire|too little wood", q[1]) and l - 1.5 <= q[0] <= l for q in said) for l in r['lows']), r['lows'])
r, said, tr = runs[1]
w = [q for q in said if FW(q)]
t.check('heeding it (a field when it is said), it was said, and heeded', bool(w) and r['fields'] >= 1, [r['fields'], [q[1] for q in w][:3]])
most = max([z[1] - z[0] for z in r['zeros']] or [0])
t.check('...and the food never stays at nothing for half a day (longest: %.2f of a day)' % most, most < .5, r['zeros'])
t.check('...nor the fire goes hungry without a word the evening before (%d times hungry)' % len(r['lows']), all(any(re.search(r"^Wood runs out|can.t feed the fire|too little wood", q[1]) and l - 1.5 <= q[0] <= l for q in said) for l in r['lows']), r['lows'])
t.done()
