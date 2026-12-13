# Walking in town never snags (2.14): the warden walked into every kind of prop that stands in the town from eight
# directions keeps at least six tenths of walking speed (sliding along it, or nudged free), and never stops dead.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

# the warden set a way off a block on a bearing, walked straight at it (and on past) for n ticks with the keys; gives
# the ground covered against the ground covered in the open over the same ticks
RUN = """([x0, y0, x1, y1, ang, n]) => { const u = HU.cmd, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, r = Math.max(x1 - x0, y1 - y0) / 2 + 34;
  const sx = cx + Math.cos(ang) * r, sy = cy + Math.sin(ang) * r, dx = -Math.cos(ang), dy = -Math.sin(ang);
  // (it is the props that are tried, not a fight: whatever hostile is about where the walk starts is sent off, and nothing
  // may choose the warden while they walk. A prop at the town's edge can stand near a den, and a blow is no snag)
  const go = (px, py) => { u.x = u.px = px; u.y = u.py = py; u.st = 'idle'; u.stuck = 0; u.hp = u.maxhp; u.inv = n + 5; u.safeT = HU.t + n + 5; u.kx = u.ky = 0;
    for (const o of HU.list) if (o !== u && o.team !== 0 && Math.hypot(o.x - px, o.y - py) < 600) o.gone = true; keys.KeyA = dx < -.3; keys.KeyD = dx > .3; keys.KeyW = dy < -.3; keys.KeyS = dy > .3; let d = 0, lx = u.x, ly = u.y, still = 0;
    for (let i = 0; i < n; i++) { tick(); d += Math.hypot(u.x - lx, u.y - ly); if (Math.hypot(u.x - lx, u.y - ly) < .05) still++; lx = u.x; ly = u.y; } keys.KeyA = keys.KeyD = keys.KeyW = keys.KeyS = false; return [d, still]; };
  const open = go(sx + 4000, sy + 2000), hit = go(sx, sy); return [+(hit[0] / Math.max(1, open[0])).toFixed(2), hit[1], Math.round(open[0]), Math.round(hit[0])]; }"""

t = Town()
t.grow()   # (a town with homes, a barn, a barracks and towers: the props of a living town stand about them)
t.js("HBESTS.t = 1e12; HS.nextRaid = 1e12; HS.come = 1e12; G.clock = .35; TOWN.bkey = hBlockKey(); hBlocksBuild()"); t.step(5)
# what stands in the town's way: every solid thing within the light (the hearth's stones, the buildings' walls, the
# gates' posts), one of each size (a kind). The town's folk stand aside: it is the ground's things that are walked into
t.js("for (const u of HU.list) if (u !== HU.cmd) u.ghost = 1")
blocks = t.js("""(() => { const mid = hMid(), out = {};
  const all = new Set(); for (const a of HC.bgrid.values()) for (const b of a) all.add(b);
  for (const b of all) { const w = b.x1 - b.x0, h = b.y1 - b.y0; if (w > 90 || h > 90) continue; if (Math.abs((b.x0 + b.x1) / 2 - mid) > hTownHalf() + 200 || Math.abs((b.y0 + b.y1) / 2 - 184) > 260) continue;
    const k = Math.round(w) + 'x' + Math.round(h); if (!out[k]) out[k] = [b.x0, b.y0, b.x1, b.y1]; }
  return out; })()""")
t.check('solid things of several kinds stand about the town to walk into', len(blocks) >= 3, list(blocks.keys()))
worst, stuck, rows = 1, [], []
import math
for kind, b in blocks.items():
    for i in range(8):
        ang = i * math.pi / 4
        r = t.pg.evaluate(RUN, [b[0], b[1], b[2], b[3], ang, 90])
        rows.append([kind, i, r])
        worst = min(worst, r[0])
        if r[1] > 30: stuck.append([kind, i, r])
t.check('walked into every kind of prop from eight directions, the warden keeps six tenths of walking speed or more', worst >= .6, [worst, sorted(rows, key=lambda q: q[2][0])[:6]])
t.check('and never stands still against one for half a second', stuck == [], stuck[:6])
# a walker held against a thing with a key down gets a nudge free
r = t.js("(() => { const u = HU.cmd, M = BALANCE_CONFIG.move; return [M.unstick, M.nudge, typeof u.stuck]; })()")
t.check('the nudge is a number of the balance', r[0] > 0 and r[1] > 0, r)
t.shot('hearth_walking.png')
t.done()
