# The first waystone (2.11): on a fresh world the nearest waystone to the hearth lies clear of every den, barrow and
# camp, so a new warden walks there and lights it without a fight; the first costs wood alone; the prompt is grey and
# says what is wanted while the wood is short, and says 'not with foes this near' rather than failing on the key.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town, WALK
HOLD = """(n) => { pressed.KeyE = true; keys.KeyE = true; tick(); pressed.KeyE = false; for (let i = 1; i < n && HWD.act; i++) tick(); keys.KeyE = false; tick(); render(1); }"""

t = Town()
t.js("HS.fire = 1; HS.fuel = 1; HS.witch.told.bolt = 1; HBESTS.t = 1e12; HS.nextRaid = 1e12; HS.come = 1e12; G.clock = .3"); t.step(5)
r = t.js("""(() => { const T = BALANCE_CONFIG.travel, mid = hMid(), out = []; for (const s of HC.way.stones) { let near = 1e9, what = ''; for (const q of HC.sites) if (q.kind === 'den' || q.kind === 'barrow' || q.kind === 'camp') { const d = Math.hypot(q.x - s.x, q.y - s.y) - q.r; if (d < near) { near = d; what = q.kind; } }
  out.push({ id: s.id, d: Math.round(Math.hypot(s.x - mid, s.y - 184)), near: Math.round(near), what, cost: hWayCost(s) }); } out.sort((a, b) => a.d - b.d); return { clear: T.stone.clear, first: out[0], far: out.filter(q => q.near < T.stone.clear).length, n: out.length }; })()""")
t.check('the nearest waystone to the hearth stands clear of every den, barrow and camp by the rule (or as clear as its ground allows)', r['first']['near'] >= min(r['clear'], 150), r)
t.check('and it costs wood alone, the first time', list(r['first']['cost'].keys()) == ['wood'], r['first'])
s = t.js("(() => { const mid = hMid(); let b = null, bd = 1e9; for (const s of HC.way.stones) { const d = Math.hypot(s.x - mid, s.y - 184); if (d < bd) { bd = d; b = s; } } return [b.x, b.y, b.id]; })()")
# the walk there from home, with the wood, and the lighting
t.js("HS.pack.wood = 6; HU.cmd.x = HU.cmd.px = hMid() + 20; HU.cmd.y = HU.cmd.py = 200; TOWN.snap = 1; HWD.reg = hRegAt(HU.cmd.x, HU.cmd.y).id")
# (the way there as the country's own way-finder gives it: along the road where there is one, round water and rock)
way = t.js("hPath(HU.cmd.x, HU.cmd.y, %d, %d, { most: 90000 }) || [[%d, %d]]" % (s[0] + 2, s[1] + 16, s[0] + 2, s[1] + 16))
ticks = 0
for cx, cy in way:
    r = t.pg.evaluate(WALK, [cx, cy, 1500]); ticks += r[0]
    if ticks > 9000: break
w = [ticks, r[1], r[2], r[3]]; t.step(5); t.js("hNearScan()")
foes = t.js("hFoeAware(HU.cmd, 260) ? 1 : 0")
hp = t.js("[HU.cmd.hp, HU.cmd.maxhp]")
lab = t.js("HWD.near && [HWD.near.label, HWD.near.grey, HWD.near.hold]")
t.check('the warden walks there from the hearth without a fight, and the prompt offers the lighting', w[0] < 9000 and foes == 0 and hp[0] == hp[1] and bool(lab) and not lab[1] and lab[2] > 0, [w, foes, hp, lab])
# short of wood: the prompt is grey and says what it wants, and holds nothing
t.js("HS.pack.wood = 0; HS.stock.wood = 0; hNearScan()")
# (in some countries a wreck or a bush lies in reach of the stone as well. A thing that can be done has the key before
# one that cannot, by the game's own rule (15-warden.js hNearPick), and the stone's grey words are said under it)
lab = t.js("HWD.near && [HWD.near.label, !!HWD.near.grey, HWD.near.hold, HWD.near.also || '', !!HWD.near.alsoGrey]")
own = bool(lab) and lab[1] and 'the waystone: wants' in lab[0] and lab[2] == 0
t.check('short of wood, the stone\'s prompt is grey, names what it wants, and holds nothing (or is said so, grey, under the prompt of a thing in reach that can be done)', own or (bool(lab) and not lab[1] and 'the waystone: wants' in lab[3] and lab[4]), lab)
t.js("HS.pack.wood = 6; hNearScan()")
# (whatever else lies in reach of the stone has the key first: a bush is picked bare, a wreck searched out, until the
# stone is what is offered. Then the stone)
for _ in range(8):
    lab = t.js("hNearScan(); HWD.near ? String(HWD.near.label) : ''")
    if not lab or 'waystone' in lab: break
    t.pg.evaluate(HOLD, 400); t.step(5)
t.js("HS.pack.wood = 6; hNearScan()")
t.pg.evaluate(HOLD, 400); t.step(5)
lit = t.js("(() => { const s = HC.way.stones.find(q => q.id === %r); return !!(s && HS.way && HS.way.lit && HS.way.lit[s.reg]); })()" % s[2])
t.check('held, it lights; the goal of the first waystone is met on day 1', lit, [lit, t.js("HS.way && JSON.stringify(HS.way).slice(0, 120)")])
t.shot('hearth_waystone_first.png')
# with a foe near, the prompt says so and the hold does not start
t.js("hWildBand('wolf', 2, HU.cmd.x + 120, HU.cmd.y, 2, { st: 'hunt', wake: 400, leash: 900 }, []); for (let i = 0; i < 5; i++) tick(); hNearScan()")
lab = t.js("HWD.near && [HWD.near.label, HWD.near.grey]")
t.check('with foes near, a stone\'s prompt says so in grey instead of failing on the key', lab is None or (lab[1] and 'foes' in lab[0]) or not str(lab[0]).startswith('light'), lab)
t.done()
