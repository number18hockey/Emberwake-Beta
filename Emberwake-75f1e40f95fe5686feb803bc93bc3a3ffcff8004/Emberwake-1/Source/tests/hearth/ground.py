# Getting about: the map of the ground that paths are found on is coarse, and does not know every trunk, stone and
# pool rim. Whoever is sent straight at one of those goes round it; and a band falling back past a spring comes home.
# And what cannot be walked to at all (a place behind a wall, or shut in by rock) is not asked the way to for ever.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

t = Town()
t.grow(); t.step(30)
# (this is about the ground. The warden stands out in the country beside each spring for a long while with nobody to
# guard them, and now and then was felled there, or at the wall with what had followed them home: they woke inside the
# wall, the squads at their heel came in with them, and the check at the wall read that as places on the wrong side of it.
# So nothing harms the warden or chooses them while this runs: the game's own grace, as on waking)
t.js("hGrace(1e9); 0")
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
        // (this is about the ground, not about who else is on it: nearly every way in a country passes a barrow, a den or a
        // camp, and now and then what stands there fell the whole band on its way, which read as a band held at the spring.
        // So the band is at peace with all it meets, and all of them with it)
        ['brute', 'spear', 'brute', 'shield', 'archer', 'spear'].forEach((cls, i) => { const u = hRaider(cls, sx + i * 8 - 20, sy + (i & 1) * 10, 7, 1, 2, 1, { name: 'x' }); u.calm = 1; hJoin(q, u); });
        // (who fells one of them, should that happen, for the word on a band that does not come home: by whose hand, and where)
        window.FELL = []; for (const u of q.units) { const o = u.onDie; u.onDie = (v, by) => { FELL.push([v.cls, by ? by.team : -1, by ? String(by.cls || by.kind || by.k || '') : '', Math.round(v.x), Math.round(v.y)]); if (o) o(v, by); }; }
        window.Q = q; HU.cmd.x = HU.cmd.px = s.x + 900; HU.cmd.y = HU.cmd.py = s.y; return [s.id, Math.round(Math.hypot(hx - sx, hy - sy))];
      }
      return null;
    }""", k)
    if not r: continue
    t.step(60); t.js("hRaidLeave(Q)")
    home = t.until("Q.home1 === 1", 4000, 20)
    # (of one that does not: how it stands, how many of it are left, how far from home, who fell and by whose hand, and how far off each of your own squads is)
    why = [] if home else [t.js("[Q.wb.st, Q.units.filter(hAlive).length, Math.round(Math.hypot(Q.cx - Q.home[0], Q.cy - Q.home[1])), FELL.slice(0, 6), HARMY.q.filter(q => q && q.n).map(q => Math.round(Math.hypot(q.cx - Q.cx, q.cy - Q.cy)))]")]
    out.append([r, home, t.js("[Q.n, Math.round(Q.off), Q.held | 0]")] + why); t.js("for (const u of Q.units) u.gone = true")
t.check('a band falling back past a spring is not held there: all of it gets home', len(out) >= 1 and all(q[1] for q in out), [q for q in out if not q[1]] or out)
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
  HS.gate.w = { lv: 1, hp: 480 }; HS.gate.e = { lv: 1, hp: 480 }; hBlocksBuild(); const mid = hMid(), c = HU.cmd, N = hWallLine().h.find(r => r.sg < 0 && r.x0 < mid + 60 && r.x1 > mid + 60).y, y = N - 9;   // (N: the north wall where they stand. It goes in steps: 47-land.js)
  c.x = c.px = mid + 60; c.y = c.py = y; HARMY.sel = 15; hOrder('follow');
  for (const q of HARMY.q) if (q && q.n) { for (const u of q.units) { u.x = u.px = mid + 40 + (u.id % 6) * 8; u.y = u.py = y - 14 - (u.id % 3) * 8; u.path = null; } q.ax = q.cx = c.x; q.ay = q.cy = c.y - 20; }
  let worst = 0, far = 0; HPF.calls = 0;
  for (let i = 0; i < 500; i++) { keys.KeyW = i < 40; tick(); if (i > 60) for (const q of HARMY.q) if (q && q.n) { if (hInRing(q.ax, q.ay)) far++; for (const u of q.units) if (hInRing(u.sx, u.sy, -1)) worst++; } }
  // (and what else was going on, should it fail: each squad's order and where it stands from the wall's line, and the foes about)
  keys.KeyW = false; return { worst, far, calls: HPF.calls, inside: HU.list.filter(u => u.team === 0 && u.a && !u.gone && hInRing(u.x, u.y)).length, wy: Math.round(c.y), wall: hWallLv(),
    sq: HARMY.q.filter(q => q && q.n).map(q => [q.ord || '', Math.round(q.ay - N), Math.round(q.cy - N), q.n]), foes: HU.list.filter(u => u.team !== 0 && hAlive(u) && Math.hypot(u.x - c.x, u.y - c.y) < 500).length, raid: HS.raid ? 1 : 0,
    hp: [Math.round(c.hp), c.maxhp], from: Math.round(y), open: UI.open || '' };
})()""")
t.check('with your back to your own wall, the places behind you are on your side of it', w['wall'] > 0 and w['worst'] == 0 and w['far'] == 0 and w['inside'] == 0, w)
# a long way through the woods, longer than one asking finds: a band goes on from where the first part of it ended
far = t.js("""(() => {
  const mid = hMid(), c = HU.cmd; c.x = c.px = mid; c.y = c.py = HPLAN.walk; let pick = null;
  for (const s of HC.sites.slice().sort((a, b) => Math.hypot(b.x - mid, b.y - 184) - Math.hypot(a.x - mid, a.y - 184))) {
    const gx = s.x, gy = s.y + s.r + 30, sx = mid - 40, sy = Math.max(420, HWALL.s + 66); if (hFree(gx, gy, 6, 7) || hFree(sx, sy, 6, 7)) continue;
    const P = hPath(sx, sy, gx, gy, { team: 7 }), whole = hPath(sx, sy, gx, gy, { team: 7, most: 90000 }); if (!P || !P.partial || !whole || whole.partial) continue;
    pick = { sx, sy, gx, gy, d: Math.round(Math.hypot(gx - sx, gy - sy)) }; break;
  }
  if (!pick) return null;
  const q = hSquad({ team: 7, ax: pick.sx, ay: pick.sy, dir: 0, pace: 3 }), u = hRaider('brute', pick.sx, pick.sy, 7, 1, 2, 1, { name: 'x' }); u.fly = 1; u.spd = 4; u.calm = 1; u.nerve = 999; hJoin(q, u); q.cx = pick.sx; q.cy = pick.sy; window.Q = q; hSquadGo(q, pick.gx, pick.gy);
  return pick;
})()""")
if far:
    t.until("!Q.goal", 9000, 50)
    # (and, for one that stops short: whether it took its one long look, whether that found no way, and how near its legs had brought it)
    left = t.js("[Math.round(Math.hypot(Q.ax - %f, Q.ay - %f)), Q.ord, Q.n, Q.legLong | 0, Q.lookNo ? 1 : 0, Math.round(Q.legD || 0)]" % (far['gx'], far['gy']))
    t.check('sent further than one asking finds the way, a band goes on from where the first part ended, and gets there', left[0] < 40, [far, left])
    t.js("for (const u of Q.units) u.gone = true")
else:
    t.check('(no place in this country is far enough through the woods to try the long way: nothing to check)', True)
# the long look (as a band's long leg asks it, and a raid's way to the gate): from the town to every place out in the
# country. Its open list stays in order and never overruns, and it looks at no tile twice, so it gets there, and never hangs.
# (Looking at a tile, it asks what the eight about it cost, and of two more for each of the four across a corner: sixteen at the
# most. While a cheaper way to a tile, found later, had it looked at again, a long way took twenty times that, and one in ten of
# them gave up with the way in reach)
pf = t.js("""(() => {
  const mid = hMid(), cost = hTileCost; let tried = 0, whole = 0, crash = 0, ms = 0, asked = 0, tiles = 0, n = 0;
  for (const s of HC.sites) { const gx = s.x, gy = s.y + s.r + 30, sx = mid - 40, sy = Math.max(420, HWALL.s + 66); if (hFree(gx, gy, 6, 7) || hFree(sx, sy, 6, 7)) continue; tried++;
    const t0 = performance.now(); try { const w = hPath(sx, sy, gx, gy, { team: 7, most: 90000 }); if (w && !w.partial) whole++; } catch (e) { crash++; } ms = Math.max(ms, performance.now() - t0);
    if (tried % 5 === 0) { n = 0; hTileCost = function (o, l, q) { n++; return cost(o, l, q); }; try { hPath(sx, sy, gx, gy, { team: 7, most: 90000 }); } finally { hTileCost = cost; } asked += n; for (let i = 0; i < HC.tw * HC.th; i++) if (HPF.mark[i] === HPF.run) tiles++; } }
  return { tried, whole, crash, worstMs: Math.round(ms), looks: +(asked / 16 / Math.max(1, tiles)).toFixed(2), tiles };
})()""")
t.check('the long look for the way to every place in the country never overruns, and gets there', pf['tried'] >= 10 and pf['crash'] == 0 and pf['whole'] >= pf['tried'] * .97, pf)
t.check('and it looks at no tile twice', pf['tiles'] > 1000 and pf['looks'] < 1.3, pf)
# and an open list that fills is made bigger: the same way is found as with room to spare
g = t.js("""(() => {
  const mid = hMid(), s = HC.sites.find(s => !hFree(s.x, s.y + s.r + 30, 6, 7)); if (!s) return null; const sy = Math.max(420, HWALL.s + 66);
  const a = hPath(mid - 40, sy, s.x, s.y + s.r + 30, { team: 7, most: 90000 }); HPF.heap = new Int32Array(8); HPF.hk = new Float32Array(8);
  const b = hPath(mid - 40, sy, s.x, s.y + s.r + 30, { team: 7, most: 90000 });
  return { same: JSON.stringify(a) === JSON.stringify(b), grown: HPF.heap.length, keys: HPF.hk.length, corners: a ? a.length : 0 };
})()""")
t.check('an open list that fills is made bigger, and the same way is found', bool(g) and g['same'] and g['grown'] > 8 and g['grown'] == g['keys'] and g['corners'] > 0, g)

# a bay. The legs of some long ways end in a place from which no short look finds a step nearer, though a way is there: it
# leads back out and round. Such countries are made here by their seeds (of the fourth kind, as a new world is now: they are
# to be looked for again when the land is laid out another way), the bay found by going the legs as a band does but without
# walking them, and a band sent: its one long look takes in the whole of the land if it must, and it gets there.
NEW = """(seed => { SEED = seed; hearthLoad(null); HS.cv = 4; hCountrySize(4); HC.key = null; hearthBegin(true); G.clock = .27; HS.dayP = undefined; HBESTS.t = 1e12; HS.nextRaid = 1e12; HS.lit = 1; HSITE.ambT = 1e15; G.banner = null; G.bannerQ.length = 0; return 1; })"""
BAY = """(() => { const mid = hMid(), sx = mid - 40, sy = Math.max(420, HWALL.s + 66); if (hFree(sx, sy, 6, 7)) return null;
  for (const s of HC.sites) { const gx = s.x, gy = s.y + s.r + 30; if (hFree(gx, gy, 6, 7)) continue;
    const P0 = hPath(sx, sy, gx, gy, { team: 7 }); if (!P0 || !P0.partial) continue;
    let ax = sx, ay = sy, legD = 1e9;
    for (let i = 0; i < 400; i++) { const got = hPath(ax, ay, gx, gy, { team: 7 }), P = got && got.length ? got : hOpenLine(ax, ay, gx, gy, 7) ? [[gx, gy]] : Object.assign([[ax, ay]], { partial: true });
      const e = P[P.length - 1]; ax = e[0]; ay = e[1]; if (!P.partial) break; const left = Math.hypot(gx - ax, gy - ay); if (left <= 40) break; if (left < legD - 24) { legD = left; continue; }
      const W = hPath(ax, ay, gx, gy, { team: 7, most: HC.tw * HC.th }); if (!W || !W.length || W.partial) break;
      return { sx, sy, gx, gy, d: Math.round(Math.hypot(gx - sx, gy - sy)), bay: [Math.round(ax), Math.round(ay)], left: Math.round(left), kind: s.kind }; } }
  return null; })()"""
bay = None
for seed in (20004, 20006, 20001):
    t.js(NEW + "(%d)" % seed); t.grow(); t.step(10); t.js("(() => { HS.gate.w = { lv: 1, hp: 480 }; HS.gate.e = { lv: 1, hp: 480 }; hBlocksBuild(); return 1; })()")
    bay = t.js(BAY)
    if bay: bay['seed'] = seed; break
t.check('a country with a bay in it is made (by its seed): a far place, the legs to which end half way, though there is a way', bool(bay), bay or 'the countries of seeds 20004, 20006 and 20001 have no bay now: find others with a probe that goes the legs to every place, as BAY does')
if bay:
    t.js("""(p => { const c = HU.cmd; c.x = c.px = hMid(); c.y = c.py = HPLAN.walk;
      const q = hSquad({ team: 7, ax: p.sx, ay: p.sy, dir: 0, pace: 3 }), u = hRaider('brute', p.sx, p.sy, 7, 1, 2, 1, { name: 'x' }); u.fly = 1; u.spd = 4; u.calm = 1; u.nerve = 999; hJoin(q, u); q.cx = p.sx; q.cy = p.sy; window.Q = q; hSquadGo(q, p.gx, p.gy); return 1; })""" + "(%s)" % json.dumps(bay))
    t.until("!Q.goal", 9000, 50)
    left = t.js("[Math.round(Math.hypot(Q.ax - %f, Q.ay - %f)), Q.ord, Q.n, Q.legLong | 0, Q.lookNo ? 1 : 0]" % (bay['gx'], bay['gy']))
    t.check('a band whose legs end in a bay looks at the whole of the land for the way out and round, and gets there', left[0] < 40 and left[3] == 1, [bay, left])
    t.js("for (const u of Q.units) u.gone = true")
t.done()
