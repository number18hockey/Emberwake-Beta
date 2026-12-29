# Walks out through the palisade (brief 8.7: game/16-hearth/7-raids.js hWallBlocks, hPosterns, hWallBump, hWayThrough;
# 10-country.js hFree; 40-walls.js hPosternDraw; BALANCE_CONFIG.gate.bump and .postern). There is no walking by the
# mouse in the town (the mouse aims and strikes): the warden walks with the keys, so every walk here is held keys, a
# tick at a time, as a player holds them.
# Checked here: a town with a palisade and both gates. From the hearth, the warden walks to ten points outside the
# palisade (north, south, west and east), holding the keys toward each. Each walk either goes straight out through a
# gate or a postern, or, where it runs into the palisade, "... is that way" and an arrow is said by the warden within a
# second of the bump (a small mark by them, not a banner, gone again soon, once a bump); keys held the way it points
# then bring them out, through a gate or a postern, and on to the point. Every way out is through a gate or a postern.
# While a raid is on the posterns are shut: the same walk north is told the gate's way instead, and goes out by a gate.
# The town's folk are never routed through a postern: their way out goes by a gateway. Drawn without a fault.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

t = Town()
t.grow(); t.strip(); t.step(100)   # (strip: the four straight walls of a town from before: every walk here is reckoned round one box. The walls that go in steps are in deep_town.py)
t.js("HS.sanct.lit = 1")   # (the sanctuary's cold brazier out of the way: across the wall's line it would have that side go round it (47-land.js hWallFix), and here both sides are reckoned from the land's edge)
t.js("""window.hSitesTick = () => {}; window.hWayTick = () => {}; window.hWildTick = () => {};
  window.QUIET = () => { for (const u of HU.list) if (u.team !== 0) u.gone = true; HS.nextRaid = 1e9; };
  HS.told.night1 = 2; HS.nextRaid = 1e9; HVIL.fest = 0; HS.fell = []; hFellWaitSet(); G.clock = .3; QUIET(); hGateRaise(-1); hGateRaise(1); 0""")
t.step(12)
W = t.js("({ m: hMid(), X: hTownHalf() + 8, n: HWALL.n, s: HWALL.s, posts: HWALL.posts.map(b => [b.px, b.y0 + 2, b.shut]), lv: hWallLv(), bump: BALANCE_CONFIG.gate.bump, home: [HU.cmd.x, HU.cmd.y] })")
t.check('a palisade with both gates, and posterns in its north and south runs, open', W['lv'] == 1 and len([p for p in W['posts'] if p[1] == W['n']]) >= 1 and len([p for p in W['posts'] if p[1] == W['s']]) >= 1 and not any(p[2] for p in W['posts']), W)
m, X, n, s = W['m'], W['X'], W['n'], W['s']
BUMP_T = W['bump'] + 10
# (a walk that comes to the wall and slides along it into a postern is not told the way: the mark comes after gate.bump
# ticks of pushing at the wall, and the ticks in a doorway on the way through are no pushing at it (hWallBump). Such a
# walk is through by the bump's ticks and the doorway's own: 16 to 21 of those were seen, 30 are allowed)
DOOR_T = 30
RAW = [[m - 260, n - 55], [m + 40, n - 60], [m + 290, n - 50], [m - 290, s + 55], [m + 110, s + 60], [m + 270, s + 50],
       [m - X - 70, 110], [m - X - 80, 270], [m + X + 70, 100], [m + X + 80, 280]]
# (each point on open ground a body can stand on, outside the palisade: the nearest such to the one asked. At a doorway in
# the wall the walker makes for the middle of it, as anyone does who sees it, not for a point a few pixels to its side)
FIT = """([x, y, m, X, n, s]) => { const out = (a, b) => !(a > m - X - 8 && a < m + X + 8 && b > n - 8 && b < s + 8); for (let r = 0; r < 120; r += 4) for (let k = 0; k < 16; k++) { const a = x + Math.cos(k * Math.PI / 8) * r, b = y + Math.sin(k * Math.PI / 8) * r; if (out(a, b) && hFree(a, b, 5, 0) === 0) return [Math.round(a), Math.round(b)]; } return null; }"""
PTS = [t.pg.evaluate(FIT, [p[0], p[1], m, X, n, s]) for p in RAW]
t.check('ten points outside the palisade, on open ground', all(PTS) and len(PTS) == 10, PTS)

# the warden walks from the hearth to a point by the keys alone. First straight at it (a step aside where a building
# stands in the way, as a person walks round one); once the warden has said which way the way through is, the key of
# its arrow is held (with the one into the wall: along it) until they are out, then on to the point (out of a gate
# with the point beyond the north or the south run: out from the gate a little, then round the outside of the wall)
WALKTO = """([tx, ty, most, raid]) => {
  const u = HU.cmd, M = hMid(), X = hTownHalf() + 8, x0 = M - X, x1 = M + X, y0 = HWALL.n, y1 = HWALL.s, inside = (x, y) => x > x0 && x < x1 && y > y0 && y < y1;
  const K = { '←': 'KeyA', '→': 'KeyD', '↑': 'KeyW', '↓': 'KeyS' }, seen = new Set(TOWN.pops), hints = [], cross = [], banners = [];
  let N = 0, bump = -1, eps = 0, off = 99, mode = 'go', arrow = '', lx = u.x, ly = u.y, dodge = 0, side = 0, wps = [];
  const toward = () => { while (wps.length && Math.hypot(wps[0][0] - u.x, wps[0][1] - u.y) < 9) wps.shift(); let [ax, ay] = wps.length ? wps[0] : [tx, ty], near = 3; const door = inside(u.x, u.y) && (ay < y0 || ay > y1) && HWALL.posts.find(p => !p.shut && Math.abs(p.px - u.x) < 14 && Math.abs((p.y0 + p.y1) / 2 - u.y) < 16); if (door) { ax = door.px; near = 1; } keys.KeyA = ax < u.x - near; keys.KeyD = ax > u.x + near; keys.KeyW = ay < u.y - 3; keys.KeyS = ay > u.y + 3; };
  while (N < most && Math.hypot(tx - u.x, ty - u.y) > 9) {
    if (!raid) { for (const v of HU.list) if (v.team !== 0) v.gone = true; } else for (const v of HU.list) if (v.team !== 0) { v.x = v.px = M + 3000; v.y = v.py = -900; v.spd = 0; }
    u.hp = u.maxhp;
    if (dodge > 0) dodge--;
    else if (mode === 'go') toward();
    else { const k = K[arrow], hz = k === 'KeyA' || k === 'KeyD'; keys.KeyA = k === 'KeyA'; keys.KeyD = k === 'KeyD'; keys.KeyW = k === 'KeyW'; keys.KeyS = k === 'KeyS';
      if (hz) { keys.KeyW = u.y < 184; keys.KeyS = u.y >= 184; } else { keys.KeyA = u.x < M; keys.KeyD = u.x >= M; } }   // (the arrow's key, and the one into the wall: along it to the way through)
    const was = inside(u.x, u.y), px = u.x, py = u.y; tick(); N++;
    const pal = !!(u.blk && u.blk.pal && (!u.blk.post || u.blk.shut));
    if (pal) { if (off > 20) { eps++; if (bump < 0) bump = N; } off = 0; } else off++;
    for (const q of TOWN.pops) if (!seen.has(q)) { seen.add(q); if (/ is that way/.test(q.text)) { hints.push({ t: N, text: q.text, dx: Math.round(q.x - u.x), dy: Math.round(q.y - u.y), q }); arrow = q.text.slice(-1); mode = 'follow'; dodge = 0; } }
    if (G.banner && / that way/.test((G.banner.text || '') + ' ' + (G.banner.sub || '')) && !banners.includes(G.banner.text)) banners.push(G.banner.text);
    if (was && !inside(u.x, u.y)) { cross.push([Math.round(px), Math.round(py), Math.round(u.x), Math.round(u.y), N]); mode = 'go'; const sg = u.x > M ? 1 : -1;
      if (Math.abs(Math.abs(u.x - M) - X) < 10 && (ty < y0 || ty > y1)) wps = [[M + sg * (X + 40), 184], [M + sg * (X + 40), ty]]; }
    if (N % 30 === 0) { if (!dodge && !pal && Math.hypot(u.x - lx, u.y - ly) < 3) { const up = Math.abs(ty - u.y) > Math.abs(tx - u.x); side ^= 1; keys.KeyA = up && !!side; keys.KeyD = up && !side; keys.KeyW = !up && !!side; keys.KeyS = !up && !side; dodge = 45; } lx = u.x; ly = u.y; }
  }
  keys.KeyA = keys.KeyD = keys.KeyW = keys.KeyS = false; render(1);
  const life = hints.map(h => TOWN.pops.includes(h.q));
  return { arrived: Math.hypot(tx - u.x, ty - u.y) <= 9, n: N, bump, eps, hints: hints.map(h => [h.t, h.text, h.dx, h.dy]), cross, banners, stillUp: life.some(Boolean), at: [Math.round(u.x), Math.round(u.y)] }; }"""
HOME = "(() => { const u = HU.cmd; u.x = u.px = %f; u.y = u.py = %f; u.path = null; u.mx = null; u.st = 'idle'; u.inv = 1e9; for (let i = 0; i < 40; i++) tick(); return 1; })()" % (W['home'][0], W['home'][1])


def way_of(c, posts, shut=False):
    """Which way out a crossing went: 'gate' (the road's gap in the west or east wall), 'postern', or '' (neither)."""
    x, y = (c[0] + c[2]) / 2.0, (c[1] + c[3]) / 2.0
    if abs(abs(x - m) - X) < 10 and 166 < y < 202:
        return 'gate'
    if not shut and any(abs(x - p[0]) <= 7 and abs(y - p[1]) < 10 for p in posts):
        return 'postern'
    return ''


res = []
for i, (tx, ty) in enumerate(PTS):
    t.js(HOME)
    r = t.pg.evaluate(WALKTO, [tx, ty, 3600, False])
    ways = [way_of(c, W['posts']) for c in r['cross']]
    hint_ok = r['bump'] < 0 or (bool(r['hints']) and r['hints'][0][0] - r['bump'] <= 60) or (bool(r['cross']) and r['cross'][0][4] - r['bump'] <= W['bump'] + DOOR_T)   # (told the way within a second, or through by the bump's ticks and a doorway's)
    small = all(abs(h[2]) <= 12 and -60 <= h[3] <= -20 for h in r['hints'])
    res.append([i, r['arrived'], r['n'], r['bump'], r['hints'], ways, hint_ok])
    t.check('walk %d to (%d, %d): %s%s' % (i + 1, tx - m, ty, 'out by the ' + '/'.join(ways) + ', and there' if r['arrived'] else 'did not get there',
            '' if r['bump'] < 0 else ' (bumped the palisade at %d, told "%s" %d ticks later)' % (r['bump'], r['hints'][0][1], r['hints'][0][0] - r['bump']) if r['hints'] else ' (bumped the palisade at %d, through %d ticks later)' % (r['bump'], r['cross'][0][4] - r['bump']) if r['cross'] else ''),
            r['arrived'] and ways and all(ways) and hint_ok and small and not r['banners'] and len(r['hints']) <= 3 * max(1, r['eps']), r)
t.check('every walk got there; each that bumped the palisade was told the way within a second (gate.bump %d ticks), or was through it by then and a doorway\'s own time' % W['bump'], all(q[1] and q[6] for q in res), [[q[0], q[1], q[3], q[4][:1]] for q in res])
t.check('some went out by a postern and some by a gate, and some were told the way', any('postern' in q[5] for q in res) and any('gate' in q[5] for q in res) and any(q[4] for q in res), [[q[0], q[5], len(q[4])] for q in res])
# (the words are a small mark by the warden, gone again within a couple of seconds, never a banner)
t.js(HOME)
r = t.pg.evaluate(WALKTO, [PTS[1][0], PTS[1][1], 3600, False])
t.js("for (let i = 0; i < 90; i++) tick(); render(1); 0")
t.check('the words go again soon: none is left a second and a half later', not t.js("TOWN.pops.some(q => / is that way/.test(q.text))"), t.js("TOWN.pops.map(q => q.text)"))
# (W held into the north palisade nearer one postern than the next, by the keyboard as a player holds it: the mark by
# the warden points to the nearer, and a picture of it. As far from any of them as the wall allows, up to 76 steps: held at
# the wall they slide along it toward its nearer end, about a step a tick, and the words come after gate.bump ticks of it.
# From fifty steps they were in the doorway and out before those were over, with nothing said)
at = t.js("""(P => { const u = HU.cmd, M = hMid(), y = HWALL.n + 12; let at = null, far = 0; for (let d = 0; d < 300 && far < 76; d += 4) for (const x of [M + 70 + d, M + 70 - d]) { const D = P.map(p => Math.abs(p - x)).sort((a, b) => a - b), k = Math.min(76, D[0]); if (k > far && D[1] - D[0] >= 6 && hFree(x, y, 5, 0) === 0) { far = k; at = x; } }
  if (at === null) return null; u.x = u.px = at; u.y = u.py = y; u.path = null; u.mx = null; u.st = 'idle'; TOWN.pops.length = 0; for (let i = 0; i < 30; i++) tick(); return [Math.round(at - M), Math.round(y)]; })(%s)""" % json.dumps([q[0] for q in W['posts'] if q[1] == n]))
t.pg.mouse.move(1000, 450); t.pg.keyboard.down('KeyW'); t.step(BUMP_T); t.pg.keyboard.up('KeyW'); t.js("render(1); 0")
r = t.js("TOWN.pops.filter(q => / is that way/.test(q.text)).map(q => q.text)"); seen = t.js("[HWORN.cur && HWORN.cur.id === 'why' ? HWORN.cur.words : '', !!HWORN.at]")
t.shot('hearth_palisade_hint.png')
near = min([q[0] - m for q in W['posts'] if q[1] == n], key=lambda d: abs(d - at[0])) if at else None
t.check('W held into the north palisade, %s from the middle: the mark by the warden points to the nearer postern (%s), %s' % (at and at[0], near, r[:1]), bool(at) and r[:1] == ['a postern is that way ' + ('\u2190' if near < at[0] else '\u2192')], [at, near, r])
t.check('and it can be read: the same few words, faint, over the warden (97-worn.js)', bool(r) and seen == [r[0], True], seen)

# ---------------- while a raid is on: the posterns shut ----------------
r = t.js("""(() => { const R = hRaidStart('probe', 0); if (!R) return null; R.st = 'on'; for (const g of R.groups) g.wait = 1e9; for (let i = 0; i < 12; i++) tick(); render(1); return [hRaidOn(), HWALL.posts.map(b => b.shut)]; })()""")
t.check('a raid on: every postern is shut', r and r[0] and all(r[1]), r)
t.shot('hearth_palisade_raid.png')
t.js(HOME)
r = t.pg.evaluate(WALKTO, [PTS[1][0], PTS[1][1], 4800, True])
ways = [way_of(c, W['posts'], True) for c in r['cross']]
t.check('the walk north in a raid: bumps the shut postern, is told the gate\'s way within a second, and goes out by a gate', r['arrived'] and r['bump'] >= 0 and r['hints'] and r['hints'][0][1].startswith('the gate is that way') and r['hints'][0][0] - r['bump'] <= 60 and ways and all(w == 'gate' for w in ways), [r, ways])
t.js("(() => { const R = HS.raid; if (R) { R.st = 'gone'; HS.raid = null; } for (let i = 0; i < 12; i++) tick(); })(); 0")
t.check('the raid over, the posterns open again', not any(t.js("HWALL.posts.map(b => b.shut)")), t.js("HWALL.posts.map(b => b.shut)"))

# ---------------- the folk: their ways out go by a gateway, never a postern ----------------
r = t.js("""(() => { const M = hMid(), X = hTownHalf() + 8, inside = (x, y) => x > M - X && x < M + X && y > HWALL.n && y < HWALL.s, out = [];
  for (const [a, b] of [[M + 30, HWALL.n - 60], [M - 200, HWALL.s + 60]]) { const p = hPath(M + 10, 240, a, b, { team: 0 }); if (!p) { out.push(null); continue; } let x = M + 10, y = 240, at = null;
    for (const [qx, qy] of p) { const d = Math.hypot(qx - x, qy - y), k = Math.max(1, Math.ceil(d / 3)); for (let i = 1; i <= k; i++) { const sx = x + (qx - x) * i / k, sy = y + (qy - y) * i / k; if (!at && !inside(sx, sy)) at = [Math.round(sx), Math.round(sy)]; } x = qx; y = qy; }
    out.push(at); }
  return out; })()""")
t.check("the folk's ways out of the ring go by a gateway, not a postern", all(q and abs(abs(q[0] - m) - X) < 20 and 160 < q[1] < 208 for q in r), r)
t.check('walked into, round and out of, without a fault', not t.errs, t.errs[:2])
t.done()
