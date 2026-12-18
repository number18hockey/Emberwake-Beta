# Braziers that show their claim (brief 8.6). A border brazier taken from BUILD with real clicks; the pointer swept over
# the ground from the fire out past the land's edge: at every spot the ghost says how many squares of the building grid
# its ring would add ('+14 squares', green), the same count its tip gives, and red '+0: too close to the land's heart'
# where it adds none; the new edge is drawn where its ring runs past the land. Set down inside the land where it adds
# nothing, it asks first, and the game waits on the question: NOT HERE (and Escape) keeps it in hand, LIGHT IT HERE puts
# it there. Set down past the land, where it adds ground, it goes down at once.
import os, sys, re, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

t = Town()
t.js("HBESTS.t = 1e12; HS.nextRaid = 1e12; HS.come = 1e12; HSITE.ambT = 1e15; HS.witch.told.bolt = 1; HS.told.night1 = 2; G.clock = .3; window.hSitesTick = () => {}; window.hWayTick = () => {}; window.hWildTick = () => {}")
t.js("(() => { HS.fire = 3; HS.fuel = 1; for (const r of HCOST) HS.stock[r] = 300; const u = HU.cmd; u.x = u.px = hMid() + 300; u.y = u.py = 186; hClaimFix(); hBlocksBuild(); TOWN.bkey = hBlockKey(); })(); 0")
t.step(60)
AT = "([wx, wy]) => { render(1); const r = cv.getBoundingClientRect(), k = r.width / cv.width; return [r.left + (wx - TOWN.vl) * TOWN.z * k, r.top + (wy - TOWN.vt) * TOWN.z * k]; }"
# (what the ghost writes over the ground in a frame: [text, colour], and what it stands for: the brazier's gain where the ghost is)
LOOK = """(() => { const got = [], keep = window.textC; window.textC = function (c, s, x, y, col) { got.push([String(s), col]); return keep.apply(this, arguments); };
  try { render(1); got.length = 0; render(1); } finally { window.textC = keep; } const g = hPlaceGhost(), lab = got.filter(p => /^\\+\\d+ squares?$|^\\+0: too close/.test(p[0]));
  return { lab, n: g ? hBrazierGain(g.x, g.y).n : -1, why: g ? g.why : 'none', at: g ? [g.x, g.y] : null, tip: (TOWN.tip || []).map(l => String(l[0])), gap: g ? Math.round(hClaimGap(g.x, g.y)) : -1 }; })()"""

def press(tag):
    t.js("render(1); render(1)")
    q = [x for x in t.tags() if x[0] == tag]
    if q: t.click(q[-1][1], q[-1][2]); t.js("render(1); render(1)")
    return bool(q)

def take():
    """BUILD from the dock, and the brazier's row (its group's button first, where it is further down)"""
    press('btn:dock build')
    if not press('btn:build brazier'):
        for g in [x for x in t.tags() if x[0].startswith('btn:group ')]:
            t.click(g[1], g[2]); t.js("render(1); render(1)")
            if press('btn:build brazier'): break
    return t.js("TOWN.place && TOWN.place.k")

k = take()
t.check('BUILD, then the border brazier\'s row: the brazier is in hand', k == 'brazier', k)

# ---------------- the count at every spot ----------------
rows, bad = [], []
for sy in range(170, 600, 55):
    for sx in range(330, 1260, 50):
        t.pg.mouse.move(sx, sy); r = t.js(LOOK)
        rows.append([sx, sy, r['n'], r['gap'], bool(r['why']), r['lab']])
        lab = r['lab']
        if len(lab) != 1: bad.append(['labels', sx, sy, lab]); continue
        s, col = lab[0]
        want = '+0: too close to the land\'s heart' if r['n'] == 0 else '+%d square%s' % (r['n'], '' if r['n'] == 1 else 's')
        if s != want: bad.append(['words', sx, sy, s, want])
        if not r['why'] and col != t.js("HUI.good" if r['n'] > 0 else "HUI.bad"): bad.append(['colour', sx, sy, s, col])
        if not r['why'] and want not in r['tip']: bad.append(['tip', sx, sy, r['tip']])
ns = [q[2] for q in rows]
t.check('the pointer over %d spots, from the fire out past the land: the ghost says the count at every one, the tip the same' % len(rows), bad == [] and len(rows) >= 100, bad[:6])
t.check('within the land it adds nothing (red: too close to the land\'s heart); near the edge and past it, squares (%d at most)' % max(ns), any(q[2] == 0 and q[3] == 0 and not q[4] for q in rows) and any(q[2] > 0 and q[3] == 0 for q in rows) and any(q[2] > 0 and q[3] > 0 and not q[4] for q in rows), [[q[2], q[3], q[4]] for q in rows[::9]])
# (the new edge: pegs drawn where its ring runs past the land, and the squares it adds washed green: the pointer on the
# spot past the land, where one may go, that adds the most)
best = max([q for q in rows if q[2] > 0 and q[3] > 0 and not q[4]] or [rows[-1]], key=lambda q: q[2])
t.pg.mouse.move(best[0], best[1]); t.js("render(1); render(1)")
edge = t.js("""(() => { const g = hPlaceGhost(); let n = 0; const keep = CanvasRenderingContext2D.prototype.fillRect; const cells = hBrazierGain(g.x, g.y).cells.length;
  CanvasRenderingContext2D.prototype.fillRect = function (x, y, w, h) { if (w === 2 && h === 2 && this.fillStyle === '#9bea8f') n++; return keep.apply(this, arguments); };
  try { render(1); } finally { CanvasRenderingContext2D.prototype.fillRect = keep; } return [n, cells]; })()""")
t.check('where it adds land, the new edge is drawn as pegs past the old one (%d pegs, %d squares washed)' % tuple(edge), edge[0] > 10 and edge[1] > 0, edge)
t.js("G.banner = null; G.bannerQ.length = 0; render(1); 0"); t.shot('hearth_brazier_count.png')   # (the first light's banner, laid over it by the set-up, cleared for the picture)

# ---------------- inside the land, adding nothing: it asks first ----------------
t.js("(() => { const u = HU.cmd; u.x = u.px = hMid() + 40; u.y = u.py = 186; })(); 0"); t.step(60)
spot = t.js("""(() => { const m = hMid(); let best = null; for (let x = m - 200; x <= m + 200; x += 6) for (let y = 60; y <= 320; y += 6) { const [gx, gy] = hGridAt('brazier', x, y, 0);
  if (hFreeWhy('brazier', gx, gy, { seed: 0 }) || hBrazierGain(gx, gy).n || gx < TOWN.vl + 40 || gx > TOWN.vl + TOWN.vw - 40 || gy < TOWN.vt + 60 || gy > TOWN.vt + TOWN.vh - 80) continue;
  const d = Math.hypot(gx - HU.cmd.x, gy - HU.cmd.y); if (d > 30 && (!best || d < best[2])) best = [gx, gy, d]; } return best && best.slice(0, 2); })()""")
t.check('a spot inside the land where a brazier may stand but adds no square', bool(spot), spot)
p = t.pg.evaluate(AT, [spot[0], spot[1] - 6])
n0 = t.js("Object.values(HS.lots).filter(L => L.k === 'brazier').length")
t.pg.mouse.move(p[0], p[1]); r = t.js(LOOK)
t.check("the pointer on it: the ghost says '+0: too close to the land's heart', in red", r['lab'] == [["+0: too close to the land's heart", t.js("HUI.bad")]] and r['n'] == 0 and not r['why'], r)
t.click(p[0], p[1])
a = t.js("[TOWN.ask && TOWN.ask.title, TOWN.ask && TOWN.ask.lines, hearthSpeed(), Object.values(HS.lots).filter(L => L.k === 'brazier').length, TOWN.place && TOWN.place.k]")
t.check('a click there asks first, and nothing is built yet; the game waits on the question', a[0] == 'NO NEW LAND HERE' and a[2] == 0 and a[3] == n0 and a[4] == 'brazier', a)
t.shot('hearth_brazier_ask.png')
ok = press('btn:brazier not here')
a = t.js("[!!TOWN.ask, Object.values(HS.lots).filter(L => L.k === 'brazier').length, TOWN.place && TOWN.place.k]")
t.check('NOT HERE: the question goes, nothing is built, and the brazier is still in hand to be set further out', ok and a == [False, n0, 'brazier'], [ok, a])
t.pg.mouse.move(p[0], p[1]); t.js("render(1)"); t.click(p[0], p[1])
asked = t.js("!!TOWN.ask")
t.pg.wait_for_timeout(700); t.key('Escape'); t.js("render(1)")
a = t.js("[!!TOWN.ask, Object.values(HS.lots).filter(L => L.k === 'brazier').length, TOWN.place && TOWN.place.k]")
t.check('asked again, Escape answers NOT HERE: still in hand, nothing built', asked and a == [False, n0, 'brazier'], [asked, a])
t.pg.mouse.move(p[0], p[1]); t.js("render(1)"); t.click(p[0], p[1])
w0 = t.js("[HS.stock.wood, HS.stock.stone]")
ok = press('btn:brazier light')
r = t.js("""(([x, y]) => { const B = Object.values(HS.lots).filter(L => L.k === 'brazier'); const L = B.find(q => q.x === x && q.y === y); return [B.length, !!L, !!TOWN.place, !!TOWN.ask, HS.stock.wood, HS.stock.stone]; })(%s)""" % json.dumps(spot))
c = t.js("HB.brazier.lv[0].c")
t.check('LIGHT IT HERE: it is laid out where it was set, paid for, and put out of hand', ok and r[0] == n0 + 1 and r[1] and not r[2] and not r[3] and r[4] == w0[0] - c[0] and r[5] == w0[1] - c[1], [ok, r, w0, c])

# ---------------- past the land, where it adds ground: down at once ----------------
t.js("for (const r of HCOST) HS.stock[r] = 300; render(1)")
k = take()
far = t.js("""(() => { const A = hClaim(), m = hMid(); for (let x = m + A.rx - 60; x < m + A.rx + 160; x += 12) for (const y of [180 - A.ry - 20, 188 + A.ry + 20, 150, 220]) { const [gx, gy] = hGridAt('brazier', x, y, 0);
  if (!hFreeWhy('brazier', gx, gy, { seed: 0 }) && hBrazierGain(gx, gy).n > 0 && gx > TOWN.vl + 40 && gx < TOWN.vl + TOWN.vw - 40 && gy > TOWN.vt + 60 && gy < TOWN.vt + TOWN.vh - 80) return [gx, gy, hBrazierGain(gx, gy).n]; } return null; })()""")
t.check('a spot at the edge where a brazier adds ground', k == 'brazier' and bool(far), [k, far])
p = t.pg.evaluate(AT, [far[0], far[1] - 6]); t.pg.mouse.move(p[0], p[1]); r = t.js(LOOK)
n1 = t.js("Object.values(HS.lots).filter(L => L.k === 'brazier').length")
t.click(p[0], p[1])
if t.js("!!TOWN.place && !TOWN.ask"): t.click(p[0], p[1])   # (a click that only moved the ghost: the next puts it down)
a = t.js("[!!TOWN.ask, Object.values(HS.lots).filter(L => L.k === 'brazier').length]")
t.check("there the ghost says '+%d squares' and a click lays it out with no question" % far[2], r['lab'] and r['lab'][0][0].startswith('+') and r['n'] > 0 and a == [False, n1 + 1], [r, a])
t.done()
