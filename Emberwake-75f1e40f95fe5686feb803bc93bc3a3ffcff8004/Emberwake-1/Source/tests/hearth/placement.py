# Room to build (2.7): the land about the fire has room for the early chain: after a tent, a stockpile and a woodcutters'
# camp there are still ten places for a field; at the great fire a kennel has places with no felling; the placement
# grid sampled at each early stage holds its minimum of free spots; on two seeds every building of the chain through
# day 3 has five places when its turn comes; on five seeds at each fire level every kind in BUILD has three places,
# or its row says why not; and a mandatory goal whose building has no room turns into raising the fire.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

# a building put down on the nearest free spot for its kind (as the ghost would), and stood up at once: the test is
# about the room, not the building of it
PUT = """(kind) => { for (const r of HCOST) HS.stock[r] = 999; const R = hKindRoom(kind, 1); if (!R.n) return null; const m = hMid(); R.spots.sort((a, b) => Math.hypot(a[0] - m, a[1] - 184) - Math.hypot(b[0] - m, b[1] - 184)); const [x, y] = R.spots[0];
  TOWN.place = { k: kind, drag: 0, x0: 0, y0: 0, moved: 0, seed: 3, g: null, pin: null, paint: 0 }; TOWN.mx = x; TOWN.my = y; const g = hPlaceGhost(); if (!g || g.why) { TOWN.place = null; window._putWhy = g && g.why; return null; }
  const before = new Set(Object.keys(HS.lots)); hPlacePut(); TOWN.place = null; const key = Object.keys(HS.lots).find(k => !before.has(k)); if (!key) return ['nokey'];
  const L = HS.lots[key]; L.up = 0; L.lv = Math.max(1, L.lv); L.b = 0; HS.queue = HS.queue.filter(q => q !== key); HS.fell = HS.fell.filter(e => e[1] !== key); hFellWaitSet(); TOWN.bkey = hBlockKey(); hBlocksBuild(); return [key, x, y]; }   // (the blocks and their key at once, as the tick would in six ticks: the room is asked afresh)"""
ROOM = "(kind) => hKindRoom(kind, 1).n"
KINDS = "Object.keys(HB).filter(k => !HB[k].decor && k !== 'gate' && !HB[k].row && HB[k].lv && HB[k].lv.length)"

t = Town()
t.js("HS.fire = 1; HS.fuel = 1; HBESTS.t = 1e12; HS.nextRaid = 1e12; HS.come = 1e12; G.clock = .35"); t.step(5)
stage = []
for kind in ['house', 'store', 'lumber']:
    r = t.pg.evaluate(PUT, kind); stage.append([kind, r, t.pg.evaluate(ROOM, 'farm')])
t.check('a tent, a stockpile and a woodcutters\' camp go down on the first fire\'s land', all(s[1] and s[1][0] != 'nokey' for s in stage), [stage, t.js('window._putWhy')])
t.check('and after them the field still has ten or more places', stage[-1][2] >= 10, stage)
# the grid at each early stage: the least room for each kind of the early chain
mins = {'house': 6, 'store': 4, 'farm': 8, 'lumber': 3, 'mason': 2, 'barracks': 2, 'forge': 2}
r = t.pg.evaluate("(M) => Object.keys(M).map(k => HB[k] ? [k, hKindRoom(k, 1).n, M[k], hKindRoom(k, 1).fix] : [k, -1, M[k], 'no such kind'])", mins)
t.check('at the first fire, with the first three down, each early kind has its least room (or says why)', all(x[1] >= x[2] or x[3] for x in r), r)
t.pg.evaluate(PUT, 'farm')
t.js("HS.fire = 3; HS.fuel = 1"); t.step(3)
k = t.pg.evaluate(ROOM, 'kennel')
t.check('at the great fire a kennel has places without a tree felled', k >= 1, [k, t.js("hKindRoom('kennel', 1).fix")])

# ---------------- two seeds: the chain through day 3, five places each when its turn comes ----------------
CHAIN = ['house', 'store', 'lumber', 'farm', 'mason', 'barracks', 'forge', 'house', 'tower']
out = []
for seed in [7, 31]:
    t.js("SEED = %d; HC.key = null; hearthBegin(false); HS.lots = {}; HS.queue = []; HS.fell = []; HS.cut = []; hFellWaitSet(); hBlockKey(); HS.fire = 1; HS.fuel = 1" % seed); t.step(3)
    for i, kind in enumerate(CHAIN):
        if kind == 'barracks' and t.js("HS.fire") < 2: t.js("HS.fire = 2"); t.step(2)   # (the yard wants the campfire: day 2 or 3 in play)
        n = t.pg.evaluate(ROOM, kind); r = t.pg.evaluate(PUT, kind); out.append([seed, kind, n, r and r[0]])
t.check('on two seeds every building of the chain through day 3 has five places when its turn comes', all(x[2] >= 5 for x in out), [x for x in out if x[2] < 5] or out[:3])
t.shot('hearth_placement_chain.png')

# ---------------- five seeds, every fire: three places for every kind, or the row says why ----------------
bad = []
for seed in [3, 11, 19, 23, 29]:
    for fire in [1, 2, 3, 4, 5]:
        t.js("SEED = %d; HC.key = null; hearthBegin(false); HS.lots = {}; HS.queue = []; HS.fell = []; HS.cut = []; hFellWaitSet(); hBlockKey(); HS.fire = %d; HS.fuel = 1" % (seed, fire)); t.step(2)
        r = t.pg.evaluate("() => (%s).map(k => [k, hKindRoom(k, 1).n, hKindRoom(k, 1).fix])" % KINDS)
        for k, n, fix in r:
            if n < 3 and not fix: bad.append([seed, fire, k, n])
t.check('on five seeds at every fire level each kind has three places, or BUILD says why on its row', bad == [], bad[:12])

# ---------------- a goal with no room turns into the fire ----------------
t.js("SEED = 5; HC.key = null; hearthBegin(false); HS.lots = {}; HS.queue = []; HS.fell = []; HS.cut = []; hFellWaitSet(); hBlockKey(); HS.fire = 1; HS.fuel = 1; HS.stock.wood = 400; HS.stock.stone = 200"); t.step(2)
n0 = t.pg.evaluate(ROOM, 'house')
for i in range(40):
    if not t.pg.evaluate(PUT, 'house'): break
t.js("hGoalBuild('store', 'RAISE A STOCKPILE', 'x')"); t.step(10)   # (asked once, the room of a kind is worked out a tick later: 69-first-hour.js hKindRoomTick)
g = t.js("(() => { const g = hGoalBuild('store', 'RAISE A STOCKPILE', 'x'); return g && [g.t, g.noroom, g.hint]; })()")
t.check('with the land filled, a mandatory building goal becomes raising the fire (or says there is no room and how to fix it)', g is None or 'RAISE THE HEARTH' in g[0] or g[1], [n0, g, t.pg.evaluate(ROOM, 'store')])
t.done()
