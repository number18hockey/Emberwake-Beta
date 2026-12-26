# Night roads (brief 3.4). At night the dark's own come by the road: about one band for every travel.night.every (2,000)
# pixels walked in the country, each heard first (a howl, a moan, and a line that names the side), and out of the dark on
# that side a moment later, 420 to 500 px off. The ambient spawner sends only small game at night now. A lit stretch (a
# burning waystone's safe ground, or a road of its region) is truly safe: nothing is counted on it and nothing comes; what
# was heard keeps off when you reach it, and a band already out turns back at its edge.
# How dark the land is has a say in it (16-hearth/33-gloom.js): where it is darkest a band comes for a shorter walk, and
# there are as many times fewer in it. The numbers of the road are asked in land that is not dark at all, and then the same
# walk is taken in the darkest there is.
import os, sys, json, math
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(HERE, 'helpers'))
from hearth import Town

t = Town()
t.js("HS.fire = 2; HS.fuel = 1; HS.day = 5; HS.witch.told.bolt = 1; HBESTS.t = 1e12; HS.nextRaid = 1e12; HS.come = 1e12; G.clock = .74; HSITE.ambT = 0"); t.step(10)
# (the places of the country stay asleep, and what is met along the roads (a bivouac's scouts would fight the band), so that
# what comes is only what the road sends; the night's own director, and the small game, run as they do: 17-sites.js hAmbTick)
t.js("(() => { window.hWayTick = () => {}; window.hSitesTick = () => { hAmbTick(); }; for (const id in HSITE.live) hSiteDespawn(HC.sites[id]); HU.list.forEach(u => { if (u.team !== 0 && u !== HU.cmd) u.gone = true; }); return 1; })()")

t.js("(() => { const _s = hSay; window.__said = []; window.hSay = function (text, col) { __said.push(text); return _s(text, col); }; return 1; })()")   # (every line said, kept to be read back)
r = t.js("(() => { const N = BALANCE_CONFIG.travel.night; return [N.every, N.warn, N.near, N.home, N.more, G.dn]; })()")
t.check('the numbers are in BALANCE_CONFIG.travel.night (every 2,000 px, heard warn ticks before), and it is night', r[0] == 2000 and r[1] > 60 and r[2][0] >= 400 and r[5] <= .3, r)

t.js("window.__gloom = window.hGloom; window.hGloom = () => 0; 0")   # (no land of it dark, for now)
# a stretch of open country, well out (past the home valley, no place near), to walk round and round in
SPOT = """(() => { const open = (x, y) => { for (let dx = -120; dx <= 120; dx += 40) for (let dy = -80; dy <= 80; dy += 40) if (hFree(x + dx, y + dy, 6, 0)) return false; return true; };
  for (const R of HC.regs.filter(R => R.ring >= 1 && R.bio !== 'ash').sort((a, b) => a.ring - b.ring)) for (let k = 0; k < 400; k++) { const x = R.x + 150 + Math.random() * (HREG.w - 300), y = R.y + 120 + Math.random() * (HREG.h - 240);
    if (hRegAt(x, y) !== R || !open(x, y) || hOnClaim(x, y, 600) || hNightLit(x, y) || hWayQuietAt(x, y) || hInCastle(x, y, 300) || HC.sites.some(s => Math.hypot(s.x - x, s.y - y) < s.r + 400)) continue; return [Math.round(x), Math.round(y), R.id, R.ring]; }
  return null; })()"""
sp = t.js(SPOT)
t.check('an open stretch of the country, out past the home valley', bool(sp), sp)
# (the warden walks round a ring 150 px across, at a walk: 1.5 px a tick. Whatever comes is noted, and sent away, so the
# walk goes on; the warden cannot be hurt meanwhile)
WALK = """(([cx, cy, px]) => { const c = HU.cmd, H = HNIGHT, out = { warn: [], bands: [], seen: [] }; c.inv = 1e9; c.x = c.px = cx + 150; c.y = c.py = cy; H.lx = null; let a = 0, n = 0, walked = 0, lx = c.x, ly = c.y; const s0 = __said.length;
  const seen = new Set(HSITE.amb); let due = null;
  while (walked < px && n < 20000) { a += 1.5 / 150; const x = cx + Math.cos(a) * 150, y = cy + Math.sin(a) * 100; c.px = c.x; c.py = c.y; c.x = x; c.y = y; walked += Math.hypot(x - lx, y - ly); lx = x; ly = y; tick(); n++;
    if (H.due && H.due !== due) { due = H.due; out.warn.push([Math.round(walked), n, due.k, hCompass(due.a), Math.round(due.a * 100) / 100]); }
    for (const u of HSITE.amb) if (!seen.has(u)) { seen.add(u); out.seen.push([u.pk || u.kind || 'husk', !!u.prey, !!(u.sq && u.sq.night)]); }
    for (const q of H.bands) if (!q.noted) { q.noted = 1; const U = q.units.filter(u => hAlive(u)), mx = U.reduce((s, u) => s + u.x, 0) / U.length, my = U.reduce((s, u) => s + u.y, 0) / U.length;
      out.bands.push([Math.round(walked), n, U[0].pk || 'husk', U.length, Math.round(Math.hypot(mx - c.x, (my - c.y) / .68)), Math.round(Math.atan2((my - c.y) / .68, mx - c.x) * 100) / 100, due ? due.k : null, due ? due.a : null, due ? n - out.warn[out.warn.length - 1][1] : null]);
      if (!window.__keep) for (const u of q.units) u.gone = true; }
  }
  out.walked = Math.round(walked); out.n = n; out.d = Math.round(H.d); out.lines = __said.slice(s0); return out; })"""
t.js("HNIGHT.d = 0; HNIGHT.due = null; HNIGHT.bands = []; HNIGHT.lx = null")
o = t.js("(%s)(%s)" % (WALK, json.dumps([sp[0], sp[1], 6800])))
t.check('6,800 px walked at night in the country: three bands came, about one for every 2,000 px', len(o['bands']) == 3 and all(1900 <= b[0] - (o['bands'][i - 1][0] if i else 0) <= 2700 for i, b in enumerate(o['bands'])), [o['bands'], o['walked']])
t.check('each heard first: a warning travel.night.warn ticks before it came', len(o['warn']) >= 3 and all(b[8] is not None and abs(b[8] - 150) <= 16 for b in o['bands']), [o['warn'], [b[8] for b in o['bands']]])
lines = [l for l in o['lines'] if l.startswith('A howl') or l.startswith('A moan') or l.startswith('A thin cry')]
t.check("with a line that names the side: 'A howl, off to the north-east...'", len(lines) >= 3 and all(any(w in l for w in ['east', 'west', 'north', 'south']) for l in lines), lines)
def adiff(a, b):
    d = (a - b) % (2 * math.pi)
    return min(d, 2 * math.pi - d)
t.check('out of the dark on the side it was heard from, 420 to 500 px off (it was the kind that was heard)', all(b[2] in ('wolf', 'gaunt', 'husk') and adiff(b[5], b[7]) < 1.1 and 330 <= b[4] <= 560 for b in o['bands']), o['bands'])
t.check('fewer, and worse: each band one more than the dark sent before (wolves 2 + the ring + 1)', all(b[3] >= 3 for b in o['bands']), [b[3] for b in o['bands']])
hostile = [s for s in o['seen'] if not s[1]]
t.check('and nothing else hostile came up out of the dark: the old spawner sends only small game at night', all(s[2] for s in hostile), o['seen'])

# ---------------- the dark ----------------
# (the same ground, as dark as any land is: gloom.often times as often, and about as many times fewer each time)
t.js("window.hGloom = () => 1; G.clock = .7; HNIGHT.d = 0; HNIGHT.due = null; HNIGHT.bands = []; HNIGHT.lx = null; 0")
of = t.js("BALANCE_CONFIG.gloom.often")
d = t.js("(%s)(%s)" % (WALK, json.dumps([sp[0], sp[1], 4700])))
gap = 2000 / of + 150 * 1.5   # (the walk that brings one, and the walk between hearing it and meeting it)
t.check('in the darkest of the land: a band about %.1f times as often' % of, len(d['bands']) >= 4 and all(gap * .8 <= b[0] - (d['bands'][i - 1][0] if i else 0) <= gap * 1.45 for i, b in enumerate(d['bands'])), [d['bands'], round(gap)])
t.check('...and small ones: none as big as the least that comes in the light', max(b[3] for b in d['bands']) < min(b[3] for b in o['bands']), [[b[3] for b in d['bands']], [b[3] for b in o['bands']]])
t.check('...each still heard first', all(b[8] is not None and abs(b[8] - 150) <= 16 for b in d['bands']), [b[8] for b in d['bands']])
t.js("window.hGloom = () => 0; 0")

# ---------------- the light ----------------
# (a waystone of the country burns: its safe ground, and the roads of its region, are lit)
# (in a region other than the walking spot's: a lit road beside the spot would keep the dark off it, and the walks below are there)
FIND = """((spr, need) => { const S = HC.way.stones.filter(s => !HC.regs[s.reg].home && s.reg !== spr), tw = HC.tw, at = i => [HC.x0 + (i % tw) * 16 + 8, HC.y0 + Math.floor(i / tw) * 16 + 8], road = i => HC.k[i] === HK.road || HC.k[i] === HK.bridge;
  for (const s of S) { const R = HC.regs[s.reg], far = i => { const [x, y] = at(i); return hRegAt(x, y) === R && Math.hypot(x - s.x, y - s.y) > BALANCE_CONFIG.travel.stone.safe + 60 && !hOnClaim(x, y, 600); };
    // (a stretch of road, tile by tile: from each piece of far road not yet looked at, the way to the tile furthest along it.
    // Walked breadth first, so a road two tiles wide, or one that forks, still gives its length: a walk that took the
    // first neighbour each time ran into a dead end in some worlds, and found no stretch at all)
    const done = new Set();
    for (let i0 = 0; i0 < HC.k.length; i0++) { if (done.has(i0) || !road(i0) || !far(i0)) continue; const from = new Map([[i0, -1]]), q = [i0]; let last = i0; done.add(i0);
      for (let h = 0; h < q.length; h++) { const i = q[h]; last = i; for (const j of [i + 1, i - 1, i + tw, i - tw, i + tw + 1, i + tw - 1, i - tw + 1, i - tw - 1]) if (j >= 0 && j < HC.k.length && !from.has(j) && road(j) && far(j) && Math.abs((j % tw) - (i % tw)) <= 1) { from.set(j, i); done.add(j); q.push(j); } }
      const chain = []; for (let i = last; i >= 0 && chain.length < 60; i = from.get(i)) chain.push(i);
      if (chain.length >= need) { HS.way.lit[s.reg] = hTownDay(); hWayKeptFix(); return [s.reg, chain.map(at), [s.x, s.y]]; } } } return null; })"""
# (the longest stretch a country has: 24 tiles of it where there is one, and no less than 10: some countries' far roads are short)
L = None
for need in (24, 16, 10):
    L = t.js("(" + FIND + ")(%s, %d)" % (str(sp[2]), need))
    if L:
        break
t.check('a burning waystone, with a stretch of road of its own out in the dark', bool(L) and len(L[1]) >= 10, L and [L[0], len(L[1])])
reg, pts = L[0], L[1]
r = t.js("""(([x, y]) => { const near = (a, b) => [[0, 0], [12, 0], [-12, 0], [0, 12], [0, -12]].some(([dx, dy]) => [HK.road, HK.bridge].includes(hKindAt(a + dx, b + dy)));
  let off = null; for (let d = 60; d <= 240 && !off; d += 20) for (let k = 0; k < 16; k++) { const a = x + Math.cos(k / 16 * 6.283) * d, b = y + Math.sin(k / 16 * 6.283) * d; if (!near(a, b) && !hWaySafe(a, b)) { off = [a, b]; break; } }
  return [hNightLit(x, y), off ? hNightLit(off[0], off[1]) : null, off && off.map(Math.round)]; })(%s)""" % json.dumps(pts[0]))
t.check('its roads are lit (hNightLit), the country beside them is not', r[0] and r[1] is False, r)
# (walk up and down its road at night, 6,000 px of it)
ROAD = """((P, px) => { const c = HU.cmd, H = HNIGHT; c.inv = 1e9; H.d = 0; H.due = null; H.lx = null; let walked = 0, n = 0, i = 0, j = 1, k = 0; const warned0 = G.says.length, n0 = H.bands.length;
  c.x = c.px = P[0][0]; c.y = c.py = P[0][1];
  while (walked < px && n < 20000) { const [tx, ty] = P[j], d = Math.hypot(tx - c.x, ty - c.y); if (d < 2) { i = j; j = (j + 1) % P.length; continue; } c.px = c.x; c.py = c.y; c.x += (tx - c.x) / d * Math.min(1.5, d); c.y += (ty - c.y) / d * Math.min(1.5, d); walked += Math.min(1.5, d); tick(); n++; if (!hNightLit(c.x, c.y)) k++; }
  return [Math.round(walked), n, Math.round(H.d), !!H.due, H.bands.length - n0, k]; })"""
P = pts + pts[-2:0:-1]   # (there and back, and again)
t.js("G.clock = .7")   # (night again: the walks are long, and the clock goes on)
r = t.js("(%s)(%s, 6000)" % (ROAD, json.dumps(P)))
t.check('6,000 px up and down a lit road at night: nothing counted, nothing heard, nothing came', r[2] == 0 and not r[3] and r[4] == 0 and r[5] < 20, r)
# (heard out in the dark, then onto the lit road before it comes: it keeps off)
t.js("G.clock = .7"); t.js("(%s)(%s)" % (WALK, json.dumps([sp[0], sp[1], 1])))
r = t.js("""(([cx, cy, P]) => { const c = HU.cmd, H = HNIGHT; c.x = c.px = cx + 150; c.y = c.py = cy; H.lx = null; H.d = BALANCE_CONFIG.travel.night.every; let n = 0; while (!H.due && n < 300) { c.x += .01; tick(); n++; }
  const was = !!H.due, s0 = __said.length; c.x = c.px = P[0]; c.y = c.py = P[1]; for (let i = 0; i < 200; i++) tick(); const said = __said.slice(s0);
  return [was, !!H.due, H.bands.length, said]; })(%s)""" % json.dumps([sp[0], sp[1], pts[0]]))
t.check("heard out in the dark, and then onto the lit road before it came: it keeps off ('Whatever it was keeps to the dark...')", r[0] and not r[1] and r[2] == 0 and any('keeps to the dark' in s for s in r[3]), r)
# (a band out and coming, and you reach the lit road: it turns back at the edge of the light)
t.js("window.__keep = 1; G.clock = .7; HNIGHT.d = 0; HNIGHT.due = null")
o = t.js("(%s)(%s)" % (WALK, json.dumps([sp[0], sp[1], 2600])))
t.check('a band out of the dark, coming', len(o['bands']) == 1, o['bands'])
r = t.js("""(([P]) => { const c = HU.cmd, H = HNIGHT, Q = H.bands.slice(), s0 = __said.length; c.x = c.px = P[0]; c.y = c.py = P[1]; for (let i = 0; i < 20 && __said.length === s0; i++) tick();   // (until the light is seen: 15 ticks at most)
  const U = Q.flatMap(q => q.units.filter(u => hAlive(u))); return [U.length, U.filter(u => u.flee > 0).length, Q.map(q => q.wb.st || q.ord), __said.slice(s0), H.bands.length]; })(%s)""" % json.dumps([pts[0]]))
t.check("you reach the lit road: it turns back at the edge of the light ('They will not come into the light...')", r[0] > 0 and r[1] == r[0] and any('will not come into the light' in s for s in r[3]) and r[4] == 0, r)
t.js("window.__keep = 0; HU.cmd.inv = 0")
# (and near home nothing is counted)
r = t.js("""(() => { const c = HU.cmd, H = HNIGHT; H.d = 0; H.lx = null; c.x = c.px = hMid() + 60; c.y = c.py = 200; for (let i = 0; i < 1200; i++) { c.px = c.x; c.x = hMid() + 60 + Math.sin(i / 40) * 60; tick(); } return [Math.round(H.d), hOnClaim(c.x, c.y)]; })()""")
t.check('at home, walking about the town at night, nothing is counted', r[0] == 0, r)
t.done()
