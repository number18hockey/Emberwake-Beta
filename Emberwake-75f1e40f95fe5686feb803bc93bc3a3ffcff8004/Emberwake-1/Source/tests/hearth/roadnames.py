# Every place on THE ROAD by a name no other has (brief 8.12: game/16-hearth/49-wayside.js hTravelAll, hTravelNames,
# hTravelWhat, hTravelFit). The whole country seen, every waystone lit and every place but the holds and groves taken and
# quiet, so that the road goes to a hundred places and more, many of one kind and several of a kind in one region. THE
# ROAD is opened the player's way (E at the hearth, then TAKE THE ROAD on its card, the real mouse). Checked: every name
# differs from every other, and so does every name with what is there after it; places of a kind are told apart by their
# region ("the barrow in Sallow Fell (husks)"), the old road, or the side of the region; each has how long the road
# takes; walking the list with the real arrow keys, the card's title is a different one at every place, never cut short;
# no row of the list is cut short either; and a place is called the same from a waystone far off as from the hearth.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town, WALK

t = Town()
t.step(60)
t.js("""(() => { window.hSitesTick = () => {}; window.hWayTick = () => {}; window.hWildTick = () => {}; HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e12;
  HS.fire = 2; HS.fuel = 1; Object.assign(HS.stock, { wood: 40, food: 40, stone: 20 }); for (const u of HU.list) if (u.team !== 0) u.gone = true;
  G.clock = .3; G.banner = null; G.bannerQ.length = 0; HUI.toasts.length = 0; TOWN.report = null; TOWN.repq = []; window.hGoal = () => null; return 1; })()""")
# (the country known, every waystone lit; every place but the holds and groves taken, and nobody left in it)
n = t.js("""(() => { const C = HC, S = HS; for (const R of C.regs) S.seen[R.id] = 1; for (const s of C.way.stones) S.way.lit[s.reg] = 1; hWayKeptFix(); let n = 0;
  for (const s of C.sites) { if (s.kind === 'hold' || s.kind === 'grove') continue; const L = hLandOf(s); L.c = worldDays(); L.n = 0; L.left = null; delete HSITE.live[s.id]; n++; } return n; })()""")
t.step(10)
t.until("!hFoeAware(HU.cmd, 260)", 400, 10)   # (a blow taken in the last 3 s counts as foes near: the waking leaves one)
HEARTH = t.js("[hMid(), HPLAN.fire + 14]")
t.pg.evaluate(WALK, [HEARTH[0], HEARTH[1], 900]); t.step(8)
t.pg.keyboard.down('KeyE'); t.step(3); t.pg.keyboard.up('KeyE'); t.step(3)
road = [q for q in t.tags() if q[0] == 'btn:road']
if road:
    t.click(road[0][1], road[0][2]); t.step(2)
o = t.js("[UI.open || '', (HWAY.dests || []).length]")
t.check('E at the hearth opens its card, and TAKE THE ROAD on it opens THE ROAD (%d places taken)' % n, road and o[0] == 'travel' and o[1] > 60, [bool(road), o])

D = t.js("HWAY.dests.map(d => ({ k: d.k, id: d.id, n: d.n, show: hTravelShow(d), w: d.w || '', dc: d.dc, hrs: hTravelHours(d.dc), b: d.b || '' }))")
names, shows = [d['n'] for d in D], [d['show'] for d in D]
dup = sorted({x for x in names if names.count(x) > 1})
t.check('every place on THE ROAD has a name no other has (%d places)' % len(D), not dup and len(set(shows)) == len(shows), dup[:6])
# (places of a kind told apart: by region, by the old road, by the side of the region; a number only should all else fail)
kinds = {}
for d in D:
    if d['b']: kinds.setdefault(d['b'], []).append(d['n'])
reg = [x for x in names if ' in ' in x and ' of ' not in x and 'old road' not in x and not x.startswith('the waystone')]
side = [x for x in names if any((' in the %s of ' % s) in x for s in ('north', 'south', 'east', 'west', 'north-east', 'north-west', 'south-east', 'south-west'))]
num = [x for x in names if x.endswith(')') and x[-2].isdigit()]
t.check('places of one kind are told apart by their region, and two or more of a kind in one region by the old road or the side of it they lie in', len(kinds) >= 3 and reg and side, [len(kinds), reg[:3], side[:3], [x for x in names if 'old road' in x][:2], num])
what = [d['show'] for d in D if d['w']]
t.check('what is there is said after the name, where the name does not say it: "the barrow in ... (husks)"', what and any(s.endswith('(husks)') for s in what) and all(d['w'] == '' for d in D if d['k'] != 'site'), what[:4])
t.check('and each says how long the road takes', all(d['dc'] > 0 and (d['hrs'].startswith('about ') or d['hrs'] == 'under an hour') for d in D), [d['hrs'] for d in D[:5]])

# (the list walked with the real arrow keys: the card's title at every place, as drawn; no row cut short)
SPY = """(() => { if (!window.__ts0) { window.__ts0 = textS; window.__dt0 = drawText; textS = function (c, s, x, y, col, ...a) { if (window.__on) __got.push(['t', String(s), col]); return __ts0.call(this, c, s, x, y, col, ...a); };
  drawText = function (c, s, ...a) { if (window.__on) __got.push(['d', String(s)]); return __dt0.call(this, c, s, ...a); }; } window.__got = []; window.__on = 1; render(1); window.__on = 0; return __got; })()"""
t.pg.mouse.move(5, 700)
titles, cut, GOLD = [], set(), t.js("HUI.gold")
for i in range(len(D)):
    got = t.js(SPY)
    ti = [g[1] for g in got if g[0] == 't' and g[2] == GOLD and g[1] not in ('THE ROAD', 'WHERE TO')]
    titles.append([t.js("HWAY.sel"), ti])
    cut |= {g[1] for g in got if g[1].endswith('..')}
    t.key('ArrowDown'); t.step(1)
sel = [q[0] for q in titles]
tt = [q[1][0] if q[1] else None for q in titles]
t.check('down the list with the real arrow keys: the card\'s title is a different name at every place, none cut short', sel == list(range(len(D))) and None not in tt and len(set(tt)) == len(D) and not any(x.endswith('..') for x in tt), [sel[:4], tt[:4], len(set(tt))])
t.check('nothing on THE ROAD is cut short with ".." (its rows, the region under a long name instead)', not cut, sorted(cut)[:6])
# (two of a kind in the same side of one region are told apart by a number at the name's end. Where such a name has not
# the room, the region goes under it like any other's, and the number stays: cut off, the two rows read the same. The
# country is another on every run and seldom has such a pair, so one is made here: a real place, named so)
r = t.js("""(() => { const d0 = HWAY.dests.find(d => d.k === 'site'), R = HC.regs[HC.sites[d0.id].reg], d = { k: 'site', id: d0.id, n: 'the barrow in the east of ' + R.name + ' (2)', w: 'husks' };
  const a = hTravelFit(d, textW('the barrow in the east (2) (husks)') + 2, false, true), b = hTravelFit(d, textW('THE BARROW IN THE EAST (2)') + 2, true, true); return [a, b, R.name]; })()""")
t.check('a long name that ends in a number keeps its number, the region under it: "the barrow in the east (2) (husks)", and in capitals without what is there', r[0] == ['the barrow in the east (2) (husks)', r[2]] and r[1] == ['THE BARROW IN THE EAST (2)', r[2]], r)
# (and on a narrow screen, where a row is one line and has no line under it for the region: the name is cut, the number kept)
r = t.js("""(() => { const d0 = HWAY.dests.find(d => d.k === 'site'), R = HC.regs[HC.sites[d0.id].reg], d = { k: 'site', id: d0.id, n: 'the barrow in the east of ' + R.name + ' (2)', w: 'husks' }, w = textW('the barrow in the east (2)');
  const a = hTravelFit(d, w), b = hTravelFit({ ...d, n: d.n.slice(0, -4) }, w); return [a, textW(a[0]) <= w, b]; })()""")
t.check('with no line under it, such a name is cut short before its number, which stays (one without a number is cut as it was)', r[0][0].endswith('.. (2)') and r[0][0].startswith('the barrow in') and r[1] and r[2][0].endswith('..') and '(' not in r[2][0], r)
t.shot('hearth_roadnames.png')

# (from a waystone far off, the same place by the same name)
far = t.js("""(() => { const u = HU.cmd, s = HC.way.stones.filter(s => HS.way.lit[s.reg]).sort((a, b) => Math.hypot(b.x - u.x, b.y - u.y) - Math.hypot(a.x - u.x, a.y - u.y))[0];
  const F = { k: 'stone', id: s.reg, x: s.x, y: s.y + 26 }, A = new Map(hTravelAll().map(d => [d.k + d.id, d.n])), D = hTravelDests(F);
  return [D.length, D.filter(d => A.get(d.k + d.id) !== d.n).map(d => [d.n, A.get(d.k + d.id)]).slice(0, 4), D.filter(d => d.k === 'site').slice(0, 3).map(d => hTravelFromName({ k: 'site', id: d.id }) === d.n)]; })()""")
t.check('from a waystone far off: the same places by the same names, and a place taken from is called by its own', far[0] > 60 and not far[1] and all(far[2]), far)
t.key('Escape'); t.step(3)
t.check('Escape puts THE ROAD away', not t.js("UI.open"), t.js("UI.open"))
t.done()
