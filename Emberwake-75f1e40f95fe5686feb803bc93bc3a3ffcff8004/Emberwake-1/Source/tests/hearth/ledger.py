# The ledger and the dock (game/16-hearth/35-ledger.js): one window for all that the town is, in six tabs.
# Checked here: each tab's key opens it and the same key shuts it; the dock along the foot has a button for each tab and
# the war table, and REALM once there is a realm, each with its key over its corner, and a press on one opens its tab;
# a building chosen in BUILD is in hand with its ghost on the ground, and a press puts it down where the ghost is green (not
# where it is red, and the tip says why), Escape puts it away, and one dragged out of the ledger stands where it is let go; the price under the pointer is marked along the
# top bar; the task at hand is a press away from QUESTS; the news down the left keeps three lines and the chronicle keeps
# them all, a deed's word with them; and from above, a box drawn round a squad chooses it, and a press on the ground that
# stays put sends the chosen there.
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

t = Town()
t.step(60); t.grow(); t.js("HS.nextRaid = 1e9; G.clock = .3; HS.fire = 5; HUI.toasts.length = 0; Object.assign(HS.stock, { wood: 300, stone: 300 })"); t.step(120)
t.pg.mouse.move(640, 250); t.js("render(1); render(1)")

# ---------------- the tabs and their keys ----------------
seen = []
for k, tab in [('KeyB', 'build'), ('KeyT', 'town'), ('KeyK', 'army'), ('KeyF', 'forge'), ('KeyU', 'upgrades'), ('KeyJ', 'quests')]:
    t.key(k); t.step(2); a = t.js("[UI.open, HLED.tab]")
    t.key(k); t.step(2); b = t.js("UI.open")
    seen.append([k, a, b])
TABS = dict(KeyB='build', KeyT='town', KeyK='army', KeyF='forge', KeyU='upgrades', KeyJ='quests')
t.check('each tab of the ledger has its key: it opens it, and shuts it again', all(q[1] == ['town', TABS[q[0]]] and q[2] in (None, '') for q in seen), seen)
t.key('KeyB'); t.step(2); t.key('KeyK'); t.step(2)
t.check('a tab\'s key while another is open turns to it', t.js("[UI.open, HLED.tab]") == ['town', 'army'], t.js("[UI.open, HLED.tab]"))
t.key('KeyM'); t.step(2)
t.check('M goes straight from the ledger to the board, on its map (6.8: the war table is one tab over)', t.js("UI.open") == 'wartable' and t.js("HWT.tab") in ('map', 0), [t.js("UI.open"), t.js("HWT.tab")])
t.key('KeyM'); t.step(2)

# ---------------- the dock ----------------
t.js("render(1); render(1)")
dock = [q for q in t.tags() if q[0].startswith('btn:dock ')]
t.check('the dock has a button for each tab, the war table and the realm', sorted(q[0][9:] for q in dock) == sorted(['build', 'town', 'army', 'forge', 'upgrades', 'quests', 'map', 'realm']), [q[0] for q in dock])
w, h = t.js("[innerWidth, innerHeight]")
t.check('all of it along the foot of the screen, clear of your wounds at the left', all(q[2] > h * .85 and q[1] > 172 * 2 and q[1] < w for q in dock), dock)
at = [q for q in dock if q[0] == 'btn:dock forge']
t.pg.mouse.move(at[0][1], at[0][2]); t.click(at[0][1], at[0][2])
t.check('a press on one opens its tab', t.js("[UI.open, HLED.tab]") == ['town', 'forge'], t.js("[UI.open, HLED.tab]"))
t.js("closeUI(); render(1); render(1)")
at = [q for q in t.tags() if q[0] == 'btn:quest']
if at:
    t.pg.mouse.move(at[0][1], at[0][2]); t.click(at[0][1], at[0][2])
t.check('the task at hand, at the top left, is a press away from QUESTS', bool(at) and t.js("[UI.open, HLED.tab, HLED.sec.quests]") == ['town', 'quests', 'now'], [bool(at), t.js("[UI.open, HLED.tab]")])
t.shot('hearth_ledger_quests.png')
t.js("closeUI()")

# ---------------- laying a building out ----------------
# (home, east of the fire: open land on both sides of the road)
t.js("HU.cmd.x = hMid() + 300; HU.cmd.y = 186; TOWN.snap = 1; for (let i = 0; i < 40; i++) tick(); render(1); render(1)")
# a point of the world on the page; and the middle of the nearest ground to the warden that the thing in hand would take
# (its ghost green there; with no trees to fell first)
scr = "(([x, y]) => [Math.round((x - TOWN.vl) * TOWN.z), Math.round((y - TOWN.vt) * TOWN.z)])"
spot = """(kind => { const seed = TOWN.place ? TOWN.place.seed : 5, u = HU.cmd, c = BALANCE_CONFIG.build.cell, fd = hFoot(kind, 1, seed)[1], out = [];
  for (let y = TOWN.vt + 40; y < TOWN.vt + TOWN.vh - 60; y += 6) for (let x = TOWN.vl + 40; x < TOWN.vl + TOWN.vw - 40; x += 6) {
    const g = hGridAt(kind, x, y, seed); if (hFreeWhy(kind, g[0], g[1], { seed }) || HFREE.chk.fell.length) continue; out.push([Math.hypot(g[0] - u.x, g[1] - u.y), g[0], g[1] - fd * c / 2]); }
  out.sort((a, b) => a[0] - b[0]); const q = out[0]; return q ? [Math.round((q[1] - TOWN.vl) * TOWN.z), Math.round((q[2] - TOWN.vt) * TOWN.z)] : null; })"""
t.key('KeyB'); t.step(2); t.js("render(1); render(1)")
at = [q for q in t.tags() if q[0] == 'btn:build house']
w0 = t.js("HS.stock.wood")
t.pg.mouse.move(at[0][1], at[0][2]); t.js("render(1); render(1)")
need = t.js("TOWN.need && TOWN.need[0]")
t.check('the price of what is under the pointer is marked along the top bar', need == t.js("HB.house.lv[0].c[0]"), need)
t.click(at[0][1], at[0][2])
r = t.js("[UI.open, TOWN.place && TOWN.place.k, !!hPlaceGhost(), hPlaceKeys('house')]")
t.check('a press on a building in BUILD shuts the ledger with it in hand, its ghost on the ground under the pointer (and no plots: it goes anywhere on the land)', r[0] in (None, '') and r[1] == 'house' and r[2] and r[3] == [], r)
n0 = t.js("Object.keys(HS.lots).length")
# (the ghost snaps to the nearest good spot within two cells (2.7): over the hearth's square it steps off it, to the nearest ground that takes it)
xy = t.js(scr + "([hMid(), 160])")
t.pg.mouse.move(xy[0], xy[1]); t.js("render(1); render(1)")
o = t.js("(() => { const g = hPlaceGhost(), q = BALANCE_CONFIG.build.kept.square, m = hMid(), b = g && g.chk.box, gr = hGridAt('house', m, 160, 5); return [g && g.why, !!b && !hBoxHit(b, [m + q[0], q[1], m + q[2], q[3]]), TOWN.tip && TOWN.tip[0][0], hFreeWhy('house', gr[0], gr[1], { seed: 5 })]; })()")
t.check("over the hearth's square (kept clear) the ghost steps off it to the nearest ground that takes it, and the tip says it may go there", o[0] == '' and o[1] and o[2] == 'PUT IT HERE' and 'square' in o[3], o)
# (where nothing takes it, whichever way the ghost steps (here: short of wood), it is red, the tip says why, a press builds nothing, and it stays in hand)
# (no ticks here: the town's haulers would bring wood in; the ghost is read afresh instead)
wd = t.js("(() => { const w = HS.stock.wood; HS.stock.wood = 0; TOWN.place.g = null; render(1); render(1); const g = TOWN.place && TOWN.place.g; return [w, HS.stock.wood, g && g.why, g && g.at, TOWN.place && TOWN.place.k, TOWN.t]; })()")
tip = t.js("TOWN.tip && TOWN.tip.map(l => l[0])")
t.click(xy[0], xy[1])
r = t.js("[Object.keys(HS.lots).length, TOWN.place && TOWN.place.k]")
t.check('over ground it cannot go on the tip says why; a press there builds nothing, and it stays in hand', bool(tip) and tip[0] == 'NOT HERE' and 'wood' in tip[1] and r == [n0, 'house'], [tip, r, n0, wd, t.js("HS.stock.wood")])
t.js("HS.stock.wood = %d; TOWN.place.g = null; render(1); render(1)" % wd[0])
xy = t.js(spot + "('house')")
t.pg.mouse.move(xy[0], xy[1]); t.js("render(1); render(1)"); t.shot('hearth_ledger_place.png')
tip = t.js("TOWN.tip && TOWN.tip[0][0]")
g = t.js("(() => { const g = hPlaceGhost(); return g && [g.x, g.y, g.why]; })()")
t.click(xy[0], xy[1])
r = t.js("(([x, y]) => { const k = Object.keys(HS.lots).find(k => HS.lots[k].x === x && HS.lots[k].y === y) || null; return [k, k && HS.lots[k].k, !!TOWN.place, HS.stock.wood, HS.queue.includes(k)]; })(%s)" % [g[0], g[1]])
t.check('over open land the ghost is green and the tip says so; a press puts it down just there, paid for, and it is out of hand', tip == 'PUT IT HERE' and g[2] == '' and r[1] == 'house' and r[0][0] == 'b' and not r[2] and r[3] == w0 - t.js("HB.house.lv[0].c[0]") and r[4], [tip, g, r, w0])
t.js("hPlaceStart('farm', false)"); t.key('Escape'); t.step(2)
t.check('Escape puts a building in hand away', t.js("TOWN.place") is None, t.js("JSON.stringify(TOWN.place)"))
# a field, carried out of the ledger and let go over open land
t.key('KeyB'); t.step(2); t.js("render(1); render(1)")
at = [q for q in t.tags() if q[0] == 'btn:build farm']
t.pg.mouse.move(at[0][1], at[0][2]); t.pg.mouse.down(); t.js("render(1); render(1)")
xy = t.js(spot + "('farm')")
for i in range(1, 9):
    t.pg.mouse.move(at[0][1] + (xy[0] - at[0][1]) * i / 8, at[0][2] + (xy[1] - at[0][2]) * i / 8); t.js("render(1)")
t.js("render(1)"); held = t.js("[UI.open, TOWN.place && TOWN.place.drag]")
g = t.js("(() => { const g = hPlaceGhost(); return g && [g.x, g.y, g.why]; })()")
t.pg.mouse.up(); t.js("render(1); render(1)")
r = t.js("(([x, y]) => { const k = Object.keys(HS.lots).find(k => HS.lots[k].x === x && HS.lots[k].y === y) || null; return [k, k && HS.lots[k].k]; })(%s)" % [g[0], g[1]])
t.check('a field dragged out of the ledger stands where it is let go', held[0] in (None, '') and held[1] == 1 and g[2] == '' and r[1] == 'farm' and t.js("TOWN.place") is None, [held, g, r])

# ---------------- the news and the chronicle ----------------
t.js("for (let i = 0; i < 6; i++) hSay('word number ' + i); HEC.quiet = 0; HS.deeds = {}; HUI.toasts.length = 0; hDeedsTick(); render(1); render(1)")
r = t.js("[TOWN.feed.length, TOWN.feed.map(f => f.text).join('|'), TOWN.log.slice(0, 9).map(e => e.text).join('|'), HUI.toasts.map(q => q.title).join('|')]")
t.check('the news down the left keeps the three newest', r[0] == 3 and 'word number 5' in r[1] and 'word number 2' not in r[1], r[:2])
t.check('the chronicle keeps them all, and a deed\'s word, which goes to the toast and not the news', all(('word number %d' % i) in r[2] for i in range(6)) and 'A deed: ' in r[2] and 'DEED' not in r[1] and 'DEED: ' in r[3], r)
t.js("hLedger('quests', 'log'); render(1); render(1)"); t.shot('hearth_ledger_chronicle.png'); t.js("closeUI()")

# ---------------- from above ----------------
t.js("HU.cmd.x = hMid(); HU.cmd.y = 186; for (let i = 0; i < 60; i++) tick(); render(1)")
t.key('Tab'); t.step(20); t.js("for (let i = 0; i < 60; i++) render(1)")
# (squad II stands a little east of the middle of the view, everyone else well to the west of it)
b = t.js("""(() => { const cx = Math.round(TOWN.camX), cy = Math.round(TOWN.camY) + 10; HARMY.q.forEach((q, i) => q && q.units.filter(hAlive).forEach((u, k) => { u.x = u.px = i === 1 ? cx + 60 + k * 12 : cx - 160 - i * 30 - k * 10; u.y = u.py = cy; }));
  render(1); render(1); const s = (x, y) => [Math.round((x - TOWN.vl) * TOWN.z), Math.round((y - TOWN.vt) * TOWN.z)]; return [s(cx + 40, cy - 40), s(cx + 110, cy + 16)]; })()""")
t.js("HARMY.sel = 1")
t.pg.mouse.move(b[0][0], b[0][1]); t.pg.mouse.down(); t.js("render(1)")
t.pg.mouse.move(b[1][0], b[1][1], steps=4); t.js("render(1); render(1)"); t.shot('hearth_ledger_box.png')
t.pg.mouse.up(); t.js("render(1); render(1)")
sel = t.js("HARMY.sel")
t.check('from above, a box drawn round a squad chooses it', sel == 2, [sel, b])
gx = t.js("hMid() - 80")
xy = t.js("[Math.round((%d - TOWN.vl) * TOWN.z), Math.round((186 - TOWN.vt) * TOWN.z)]" % gx)
t.pg.mouse.move(xy[0], xy[1]); t.click(xy[0], xy[1])
o = t.js("HARMY.q[1].goal && [Math.round(HARMY.q[1].goal[0] - %d), Math.round(HARMY.q[1].goal[1])]" % gx)
t.check('and a press on the ground that stays put sends the chosen there', o is not None and abs(o[0]) < 4 and abs(o[1] - 186) < 4, o)
t.key('Tab'); t.step(5)
t.done()
