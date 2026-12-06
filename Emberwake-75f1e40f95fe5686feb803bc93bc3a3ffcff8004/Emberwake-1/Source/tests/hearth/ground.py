# Getting about: the map of the ground that paths are found on is coarse, and does not know every trunk, stone and
# pool rim. Whoever is sent straight at one of those goes round it; and a band falling back past a spring comes home.
# And what cannot be walked to at all (a place behind a wall, or shut in by rock) is not asked the way to for ever.
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

t = Town()
t.grow(); t.step(30)
# one walker for each small thing that stands on the ground, sent from one side of it straight to the other
n = t.js("""(() => {
  const C = HC, out = []; let k = 0;
  // (not what stands inside a stronghold's walls: going round it there can mean going through a wall, by way of the gate)
  for (const b of C.blocks) { if (b.g || b.lot || b.thin || b.cz !== undefined) continue; const w = b.x1 - b.x0, h = b.y1 - b.y0; if (w > 60 || h > 14) continue;
    const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, [dx, dy] = [[0, -1], [0, 1], [-1, 0], [1, 0]][k++ & 3];
    const sx = cx - dx * (w / 2 + 14), sy = cy - dy * (h / 2 + 14), tx = cx + dx * (w / 2 + 16), ty = cy + dy * (h / 2 + 16);
    if (hFree(sx, sy, 4, 7) || hFree(tx, ty, 4, 7)) continue;
    const u = hRaider('brute', sx, sy, 7, 1, 2, 1, { name: 'a walker' }); u.brain = q => { hWalkTo(q, tx, ty, 1); }; u.nerve = 999; u.ghost = 1; u.x = u.px = sx; u.y = u.py = sy; out.push({ u, tx, ty, w: Math.round(w), h: Math.round(h) });   // (each by itself: they do not jostle one another)
  }
  window.TR = out; return out.length;
})()""")
t.step(700)
res = t.js("TR.map(q => ({ left: Math.round(Math.hypot(q.u.x - q.tx, q.u.y - q.ty)), w: q.w, h: q.h, tries: q.u.lp ? 1 : 0 }))")
bad = [q for q in res if q['left'] > 10]   # (a place wedged between two stones is got to within a step or two)
t.check('sent straight through a trunk, a stone or the rim of a pool, a walker goes round it', n >= 20 and len(bad) <= n * .06, [n, len(bad), bad[:6]])
t.js("for (const q of TR) q.u.gone = true")

# a band falling back, with a spring in its way (up to four of them, from wherever in this country one can be set up)
out = []
for k in range(16):
    if len(out) >= 4: break
    r = t.pg.evaluate("""(k) => {
      const gs = HC.sites.filter(s => s.kind === 'grove'), s = gs[k % gs.length]; if (!s) return null;
      for (let j = 0; j < 12; j++) { const a = k * 1.3 + j * .52, sx = s.x + Math.cos(a) * 120, sy = s.y + Math.sin(a) * 120, hx = s.x - Math.cos(a) * 480, hy = s.y - Math.sin(a) * 480;
        if (!hInCountry(hx, hy, 60) || hFree(hx, hy, 6, 7) || hFree(sx, sy, 6, 7) || !hPath(sx, sy, hx, hy, { team: 7 }) || hPath(sx, sy, hx, hy, { team: 7 }).partial) continue;
        const q = hSquad({ team: 7, brain: hWarband, home: [hx, hy], ax: sx, ay: sy, dir: a + Math.PI, wb: { trait: 'bold', st: 'idle', goal: [hx, hy] }, onHome: q => { for (const u of q.units) u.gone = true; q.home1 = 1; } });
        ['brute', 'spear', 'brute', 'shield', 'archer', 'spear'].forEach((cls, i) => hJoin(q, hRaider(cls, sx + i * 8 - 20, sy + (i & 1) * 10, 7, 1, 2, 1, { name: 'x' })));
        window.Q = q; HU.cmd.x = HU.cmd.px = s.x + 900; HU.cmd.y = HU.cmd.py = s.y; return [s.id, Math.round(Math.hypot(hx - sx, hy - sy))];
      }
      return null;
    }""", k)
    if not r: continue
    t.step(60); t.js("hRaidLeave(Q)")
    home = t.until("Q.home1 === 1", 4000, 20)
    out.append([r, home, t.js("[Q.n, Math.round(Q.off), Q.held | 0]")]); t.js("for (const u of Q.units) u.gone = true")
t.check('a band falling back past a spring is not held there: all of it gets home', len(out) >= 1 and all(q[1] for q in out), out)
# a place nobody can get to: four walls with open ground inside them and no door, and a band whose places are in the middle
# (looked for south of the town first, then further afield if the near ground there is all wood and stone; and well clear of
# every stronghold, whose bows and garrison would fall on the band)
r = t.js("""(() => {
  const C = HC, mid = hMid(); let at = null;
  for (let k = 0; k < 300 && !at; k++) { const w = k >= 60, x = w ? mid - 1200 + ((k - 60) % 20) * 120 : mid - 400 + (k % 10) * 90, y = w ? 560 + (((k - 60) / 20) | 0) * 90 : 640 + ((k / 10) | 0) * 80; let ok = true; for (let j = -7; j <= 7 && ok; j++) for (let i = -7; i <= 7 && ok; i++) if (!hTileCost(hTileOf(x + i * 16, y + j * 16), false, 7) || hFree(x + i * 16, y + j * 16, 5, 7)) ok = false; if (ok && Object.values(C.castles || {}).every(K => x < K.x0 - 400 || x > K.x1 + 400 || y < K.yN - 400 || y > K.yS + 400)) at = [x, y]; }
  if (!at) return null;
  const s0 = hSiteBlocks, X = at[0], Y = at[1]; window.hSiteBlocks = () => { s0(); for (const [a, b, c, d] of [[-84, -84, 84, -78], [-84, 78, 84, 84], [-84, -84, -78, 84], [78, -84, 84, 84]]) hBlock(X + a, Y + b, X + c, Y + d, { thin: 1 }); }; hBlocksBuild();
  const c = HU.cmd; c.x = c.px = at[0] + 1200; c.y = c.py = at[1];
  const q = hSquad({ team: 7, ax: at[0], ay: at[1], dir: 0 }); ['brute', 'spear', 'brute', 'shield', 'archer', 'spear'].forEach((cls, i) => hJoin(q, hRaider(cls, at[0] - 150 + i * 8, at[1] - 10 + (i & 1) * 12, 7, 1, 2, 1, { name: 'x' })));
  for (const u of q.units) u.hp = u.maxhp = 1e5;   // (too tough to fall to anything passing: it is the way they are asked that is looked at)
  HPF.calls = 0; const t0 = performance.now(); for (let i = 0; i < 900; i++) tick();
  const out = { at, calls: HPF.calls, ms: Math.round(performance.now() - t0), n: q.n, inside: q.units.filter(u => Math.abs(u.x - at[0]) < 68 && Math.abs(u.y - at[1]) < 68).length, slots: q.units.filter(u => Math.abs(u.sx - at[0]) < 68 && Math.abs(u.sy - at[1]) < 68).length };
  for (const u of q.units) u.gone = true; window.hSiteBlocks = s0; hBlocksBuild(); return out;
})()""")
t.check('a place that cannot be reached is not asked the way to on every tick', bool(r) and r['n'] >= 4 and r['slots'] == r['n'] and r['inside'] == 0 and r['calls'] < 240, r)   # (asked on every tick it is thousands)

# and nobody's place at your heel is on the far side of a wall from you
w = t.js("""(() => {
  HS.gate.w = { lv: 1, hp: 480 }; HS.gate.e = { lv: 1, hp: 480 }; hBlocksBuild(); const mid = hMid(), c = HU.cmd, y = HWALL.n - 9;
  c.x = c.px = mid + 60; c.y = c.py = y; HARMY.sel = 15; hOrder('follow');
  for (const q of HARMY.q) if (q && q.n) { for (const u of q.units) { u.x = u.px = mid + 40 + (u.id % 6) * 8; u.y = u.py = y - 14 - (u.id % 3) * 8; u.path = null; } q.ax = q.cx = c.x; q.ay = q.cy = c.y - 20; }
  let worst = 0, far = 0; HPF.calls = 0;
  for (let i = 0; i < 500; i++) { keys.KeyW = i < 40; tick(); if (i > 60) for (const q of HARMY.q) if (q && q.n) { if (q.ay > HWALL.n) far++; for (const u of q.units) if (u.sy > HWALL.n - 1) worst++; } }
  keys.KeyW = false; return { worst, far, calls: HPF.calls, inside: HU.list.filter(u => u.team === 0 && u.a && !u.gone && u.y > HWALL.n).length, wy: Math.round(c.y), wall: hWallLv() };
})()""")
t.check('with your back to your own wall, the places behind you are on your side of it', w['wall'] > 0 and w['worst'] == 0 and w['far'] == 0 and w['inside'] == 0, w)
# a long way through the woods, longer than one asking finds: a band goes on from where the first part of it ended
far = t.js("""(() => {
  const mid = hMid(), c = HU.cmd; c.x = c.px = mid; c.y = c.py = HPLAN.walk; let pick = null;
  for (const s of HC.sites.slice().sort((a, b) => Math.hypot(b.x - mid, b.y - 184) - Math.hypot(a.x - mid, a.y - 184))) {
    const gx = s.x, gy = s.y + s.r + 30, sx = mid - 40, sy = 420; if (hFree(gx, gy, 6, 7) || hFree(sx, sy, 6, 7)) continue;
    const P = hPath(sx, sy, gx, gy, { team: 7 }), whole = hPath(sx, sy, gx, gy, { team: 7, most: 90000 }); if (!P || !P.partial || !whole || whole.partial) continue;
    pick = { sx, sy, gx, gy, d: Math.round(Math.hypot(gx - sx, gy - sy)) }; break;
  }
  if (!pick) return null;
  const q = hSquad({ team: 7, ax: pick.sx, ay: pick.sy, dir: 0, pace: 3 }), u = hRaider('brute', pick.sx, pick.sy, 7, 1, 2, 1, { name: 'x' }); u.fly = 1; u.spd = 4; u.calm = 1; u.nerve = 999; hJoin(q, u); q.cx = pick.sx; q.cy = pick.sy; window.Q = q; hSquadGo(q, pick.gx, pick.gy);
  return pick;
})()""")
if far:
    t.until("!Q.goal", 9000, 50)
    left = t.js("[Math.round(Math.hypot(Q.ax - %f, Q.ay - %f)), Q.ord, Q.n]" % (far['gx'], far['gy']))
    t.check('sent further than one asking finds the way, a band goes on from where the first part ended, and gets there', left[0] < 40, [far, left])
    t.js("for (const u of Q.units) u.gone = true")
else:
    t.check('(no place in this country is far enough through the woods to try the long way: nothing to check)', True)
# the long look (as a band's long leg asks it, and a raid's way to the gate): from the town to every place out in the
# country. Its open list stays in order and never overruns, so it nearly always gets there, and never hangs
pf = t.js("""(() => {
  const mid = hMid(); let tried = 0, whole = 0, crash = 0, ms = 0;
  for (const s of HC.sites) { const gx = s.x, gy = s.y + s.r + 30, sx = mid - 40, sy = 420; if (hFree(gx, gy, 6, 7) || hFree(sx, sy, 6, 7)) continue; tried++;
    const t0 = performance.now(); try { const w = hPath(sx, sy, gx, gy, { team: 7, most: 90000 }); if (w && !w.partial) whole++; } catch (e) { crash++; } ms = Math.max(ms, performance.now() - t0); }
  return { tried, whole, crash, worstMs: Math.round(ms) };
})()""")
t.check('the long look for the way to every place in the country never overruns, and nearly always gets there', pf['tried'] >= 10 and pf['crash'] == 0 and pf['whole'] >= pf['tried'] * .7, pf)
# and an open list that fills is made bigger: the same way is found as with room to spare
g = t.js("""(() => {
  const mid = hMid(), s = HC.sites.find(s => !hFree(s.x, s.y + s.r + 30, 6, 7)); if (!s) return null;
  const a = hPath(mid - 40, 420, s.x, s.y + s.r + 30, { team: 7, most: 90000 }); HPF.heap = new Int32Array(8); HPF.hk = new Float32Array(8);
  const b = hPath(mid - 40, 420, s.x, s.y + s.r + 30, { team: 7, most: 90000 });
  return { same: JSON.stringify(a) === JSON.stringify(b), grown: HPF.heap.length, keys: HPF.hk.length, corners: a ? a.length : 0 };
})()""")
t.check('an open list that fills is made bigger, and the same way is found', bool(g) and g['same'] and g['grown'] > 8 and g['grown'] == g['keys'] and g['corners'] > 0, g)
t.done()
