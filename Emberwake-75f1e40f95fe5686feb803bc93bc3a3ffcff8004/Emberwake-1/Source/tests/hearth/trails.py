# The trails of the home vale (79-trails.js): on six seeds a lane leaves the road north and another south, on opposite
# sides of the hearth, and a walk goes round the town on either hand; trails branch off to the places worth walking to,
# each beginning on a road or another trail, none over water, rock, fen or the square; nothing stands on a trail; there
# is more than one way round; the same seed lays the same trails, and with the trails turned off nothing else of the
# country has moved; a trail is quicker underfoot than grass and slower than the road, and the way-finder takes it; a
# waymark stands where trails begin and says where they lead; a trail's ground is painted its own colour; the map shows
# them; a path is trodden from a door to the nearest road or trail, and goes when the building does; the town may build
# on a trail; nothing of the trails is kept in the save; and the first trail underfoot is spoken of once.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

NEW = "(seed) => { SEED = seed; hearthLoad(null); HC.key = null; hearthBegin(true); HBESTS.t = 1e12; HS.nextRaid = 1e12; HS.come = 1e12; G.clock = .35; return 1; }"
# what a country's trails are, measured
LOOK = """() => {
  const C = HC, T = BALANCE_CONFIG.trails, mid = hMid(), cy = 184.5, tr = C.trails, bad = [], loose = [];
  const seg = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t); };
  const onRoad = p => hMapAt(C.rd, p[0] - C.x0, p[1] - C.y0) < 150 || Math.abs(p[1] - cy) < 14;
  tr.forEach((t, i) => {
    for (const q of t.pts) { const k = C.k[hTileOf(q[0], q[1])]; if (k === HK.water || k === HK.rock || k === HK.marsh || hTrailKept(q[0], q[1])) bad.push([i, q, k]); }
    // each end of a stretch that closes a loop, and the start of any other, is on a road or on another stretch
    const ends = t.to === '' || t.to === HTRAIL_ROUND ? [t.pts[0], t.pts[t.pts.length - 1]] : [t.pts[0]];
    for (const e of ends) { let d = onRoad(e) ? 0 : 1e9; tr.forEach((o, j) => { if (j === i) return; for (let k = 0; k < o.pts.length - 1; k++) d = Math.min(d, seg(e, o.pts[k], o.pts[k + 1])); }); if (d > 10) loose.push([i, t.to, e, Math.round(d)]); }
  });
  // what stands on a trail's tread (a waymark stands beside it)
  const on = [], seen = new Set();
  for (const t of tr) for (const q of t.pts) { const cx = Math.floor((q[0] - C.x0) / 256), cyy = Math.floor((q[1] - C.y0) / 256), key = cyy * 64 + cx; if (seen.has(key)) continue; seen.add(key); for (const th of hThings(cx, cyy)) if (hMapAt(C.tr, th[1] - C.x0, th[0] - C.y0) < 128) on.push([th[2], th[3], th[1], th[0]]); }
  const lane = n => tr.find(t => t.to === n), N = lane('the north wood'), S = lane('the south wood'), end = t => t.pts[t.pts.length - 1];
  return { n: tr.length, to: [...new Set(tr.map(t => t.to))], bad, loose, on, loops: C.trailLoops, round: C.trailRound, marks: C.wmarks.length,
    north: N && [N.pts[0][0] - mid, N.pts[0][1] - cy, end(N)[1] - cy], south: S && [S.pts[0][0] - mid, S.pts[0][1] - cy, end(S)[1] - cy], places: tr.filter(t => t.to && t.to !== HTRAIL_ROUND).length - 2,
    br: new Set(tr.map(t => t.br)).size, sig: JSON.stringify(tr), ms: C.ms };
}"""
# everything else of the country, as text: with the trails off and on it must be the same
REST = """() => { const C = HC; return JSON.stringify([C.nodes.map(n => [n.id, n.k, n.x, n.y]), C.sites.map(s => [s.id, s.kind, s.x, s.y, s.r]), (C.wild || []).map(p => [p.id, p.k, p.x, p.y]), (C.sanct ? C.sanct.list : []).map(p => [p.k, p.x, p.y]), C.roads.map(r => [r.hw, r.pts.length, r.pts[0]]), (C.rivers || []).length, C.regs.map(r => [r.id, r.land])]); }"""

t = Town()
out = {}
for seed in [3, 11, 19, 23, 29, 11738446]:
    t.pg.evaluate(NEW, seed); t.step(2); out[seed] = t.pg.evaluate(LOOK)
V = list(out.values())
t.check('on six seeds the home vale has its trails: eight stretches or more, to four places or more', all(v['n'] >= 8 and v['places'] >= 4 for v in V), {s: [v['n'], v['places']] for s, v in out.items()})
t.check('a lane leaves the road to the north and another to the south, on opposite sides of the hearth', all(v['north'] and v['south'] and abs(v['north'][1]) < 16 and abs(v['south'][1]) < 16 and v['north'][2] < -100 and v['south'][2] > 100 and v['north'][0] * v['south'][0] < 0 for v in V), {s: [v['north'], v['south']] for s, v in out.items()})
t.check('and a walk goes round the town: on every seed on one hand at least, on most on both', all(v['round'] >= 1 for v in V) and sum(1 for v in V if v['round'] == 2) >= 4, {s: v['round'] for s, v in out.items()})
t.check('no trail crosses water, rock, fen or the square', all(v['bad'] == [] for v in V), {s: v['bad'][:3] for s, v in out.items() if v['bad']})
t.check('every trail begins on a road or on another trail, and one that closes a loop ends on one too', all(v['loose'] == [] for v in V), {s: v['loose'][:4] for s, v in out.items() if v['loose']})
t.check('nothing stands on a trail', all(v['on'] == [] for v in V), {s: v['on'][:4] for s, v in out.items() if v['on']})
t.check('there is more than one way round: two loops or more on every seed, and the trails leave the road in three places or more', all(v['loops'] >= 2 and v['br'] >= 3 for v in V), {s: [v['loops'], v['br']] for s, v in out.items()})
t.check('waymarks stand where the trails begin', all(v['marks'] >= 4 for v in V), {s: v['marks'] for s, v in out.items()})
t.check('laying them takes little of the time the country takes (under 3 s for all of it)', all(v['ms'] < 3000 for v in V), {s: v['ms'] for s, v in out.items()})

# ---------------- the same seed, the same trails; and nothing else has moved ----------------
t.pg.evaluate(NEW, 19); t.step(2); a = t.pg.evaluate(LOOK); rest_on = t.pg.evaluate(REST)
t.check('the same seed lays the same trails', a['sig'] == out[19]['sig'], [a['n'], out[19]['n']])
t.js("window._tm = BALANCE_CONFIG.trails.most; BALANCE_CONFIG.trails.most = 0; 1")
t.pg.evaluate(NEW, 19); t.step(2); off = t.js("[HC.trails.length, HC.wmarks.length]"); rest_off = t.pg.evaluate(REST)
t.js("BALANCE_CONFIG.trails.most = window._tm; 1")
t.check('with the trails turned off there are none', off == [0, 0], off)
t.check('and the rest of the country is where it was: what can be gathered, the places, the roads, the rivers, the regions', rest_on == rest_off and len(rest_on) > 400, [len(rest_on), len(rest_off)])

# ---------------- underfoot ----------------
t.pg.evaluate(NEW, 19); t.step(2)
r = t.js("""(() => {
  const C = HC, T = BALANCE_CONFIG.trails, mid = hMid(), N = C.trails.find(q => q.to === 'the north wood'), p = N.pts[(N.pts.length / 2) | 0], o = hTileOf(p[0], p[1]);
  // (a point of open grass off any trail, near it)
  let g = null; for (let d = 32; d < 600 && !g; d += 16) for (let k = 0; k < 16 && !g; k++) { const x = p[0] + Math.cos(k * .3927) * d, y = p[1] + Math.sin(k * .3927) * d, o2 = hTileOf(x, y); if (C.k[o2] === HK.grass && !C.tk[o2] && !C.sol[o2] && hMapAt(C.tr, x - C.x0, y - C.y0) > 250 && (!HFREE.ck || HFREE.ck[o2] === 1)) g = [x, y]; }
  return { p, k: C.k[o], trail: hSlowAt(p[0], p[1]), grass: g && hSlowAt(g[0], g[1]), road: hSlowAt(mid + 300, 184), cost: hTileCost(o), gcost: g && hTileCost(hTileOf(g[0], g[1])), speed: T.speed };
})()""")
t.check('a trail is quicker underfoot than open grass, and slower than the road', r['grass'] == 1 and r['road'] < r['trail'] < r['grass'] and r['trail'] == r['speed'], r)
t.check('and its tiles are the cheaper way for one finding their way', r['cost'] and r['gcost'] and r['cost'] < r['gcost'], r)
# a trail is open ground the whole way, though the wood stands either side of it: so it is the way through
far = t.js("""(() => {
  const C = HC; let wood = 0, n = 0, through = 0;
  for (const T of C.trails) T.pts.forEach((p, i) => { n++; if (C.k[hTileOf(p[0], p[1])] === HK.wood) wood++; const q = T.pts[Math.min(T.pts.length - 1, i + 1)], r = T.pts[Math.max(0, i - 1)], d = Math.hypot(q[0] - r[0], q[1] - r[1]) || 1, nx = -(q[1] - r[1]) / d, ny = (q[0] - r[0]) / d;
    if (C.k[hTileOf(p[0] + nx * 44, p[1] + ny * 44)] === HK.wood && C.k[hTileOf(p[0] - nx * 44, p[1] - ny * 44)] === HK.wood) through++; });
  return { n, wood, through };
})()""")
t.check('no point of a trail is in the wood, though the wood stands on both sides of it in places: it is the way through', far['wood'] == 0 and far['through'] >= 3, far)

# ---------------- the waymarks ----------------
r = t.js("""(() => {
  const C = HC, out = [];
  C.wmarks.forEach((b, i) => {
    const tip = hTrailTipAt(b[1], b[0] - 6), cx = Math.floor((b[1] - C.x0) / 256), cy = Math.floor((b[0] - C.y0) / 256), stands = hThings(cx, cy).includes(b), s = hearthSprite('wmark', b[3], b[4]);
    out.push({ onTread: hMapAt(C.tr0, b[1] - C.x0, b[0] - C.y0) < 128, near: hMapAt(C.tr0, b[1] - C.x0, b[0] - C.y0) < 230, tip: tip && tip.map(l => l[0]), stands, w: s.w, h: s.h, to: C.wmarkTo[i].map(k => C.trails[k].to) });
  });
  return { out, none: hTrailTipAt(hMid() + 400, 184), solid: C.wmarks.filter(b => C.sol[hTileOf(b[1], b[0])]).length, apart: Math.min(...C.wmarks.map((a, i) => Math.min(...C.wmarks.map((b, j) => i === j ? 1e9 : Math.hypot(a[1] - b[1], a[0] - b[0]))))) };
})()""")
t.check('each waymark stands beside its trail and not on it, among what stands in the country, and has a picture', all(m['near'] and not m['onTread'] and m['stands'] and m['w'] > 6 and m['h'] > 8 for m in r['out']), [m for m in r['out'] if not (m['near'] and not m['onTread'] and m['stands'])][:3])
t.check('under the mouse it says where its trails lead', all(m['tip'] and m['tip'][0] in ('A TRAIL', 'TRAILS') and all(('to ' + x) in m['tip'] for x in set(m['to'])) for m in r['out']), r['out'][:2])
t.check('and away from a waymark nothing is said', r['none'] is None, r['none'])
t.check('a waymark stops nobody: the ground it stands on is as open as it was', r['solid'] == 0, r['solid'])
t.check('trails that begin together share a post: no two waymarks stand in a huddle', r['apart'] >= t.js("BALANCE_CONFIG.trails.marks"), r['apart'])

# ---------------- painted ----------------
r = t.js("""(() => {
  const C = HC, mid = hMid(), px = (x, y) => { const cx = Math.floor((x - C.x0) / 256), cy = Math.floor((y - C.y0) / 256), ch = hChunk(cx, cy, 2), d = ch.g.getImageData(Math.floor(x - C.x0 - cx * 256), Math.floor(y - C.y0 - cy * 256), 1, 1).data; return '#' + [d[0], d[1], d[2]].map(v => v.toString(16).padStart(2, '0')).join(''); };
  const N = C.trails.find(q => q.to === 'the north wood'), hits = {}; let n = 0, own = 0;
  for (const p of N.pts.slice(1, -1)) for (let d = -1; d <= 1; d++) { const c = px(p[0] + d, p[1]); n++; if (HTRAIL_PAL.includes(c)) own++; hits[c] = (hits[c] || 0) + 1; }
  const road = {}; for (let x = 200; x < 260; x++) { const c = px(mid + x, 184); road[c] = 1; }
  return { n, own, hits, roadOwn: Object.keys(road).filter(c => HTRAIL_PAL.includes(c)).length, pal: HTRAIL_PAL, dirt: HPAL.dirt };
})()""")
t.check('the middle of a trail is painted in the trail\'s own earth', r['own'] >= r['n'] * .8, r)
t.check('which is not the road\'s: no pixel along the road has a trail\'s colour, and no colour of the trail is one of the road\'s', r['roadOwn'] == 0 and not any(c in r['dirt'] for c in r['pal']), r)
t.shot('hearth_trails_lane.png')

# ---------------- the map ----------------
t.key('KeyM'); t.step(3)
m = t.js("({ open: UI.open, k: HMAP.drawn && HMAP.drawn.k, trails: HMAP.drawn && HMAP.drawn.trails, n: HC.trails.length, tk: (() => { let n = 0; for (let o = 0; o < HC.tk.length; o++) if (HC.tk[o] === 2) n++; return n; })() })")
t.check('the map shows the trails (at the scale it opens at)', m['trails'] == m['n'] and m['n'] > 0 and m['tk'] > 40, m)
t.shot('hearth_trails_map.png')
t.key('Escape'); t.step(2)

# ---------------- the path to a door ----------------
t.js("for (const r of HCOST) HS.stock[r] = 999; HS.fire = 2; HS.fuel = 1; 1"); t.step(8)
PUT = """([kind, x, y]) => { TOWN.place = { k: kind, drag: 0, x0: 0, y0: 0, moved: 0, seed: 3, g: null, pin: null, paint: 0 }; TOWN.mx = x; TOWN.my = y; const g = hPlaceGhost(); if (!g || g.why) { TOWN.place = null; return { why: g && g.why }; }
  const before = new Set(Object.keys(HS.lots)); hPlacePut(); TOWN.place = null; const key = Object.keys(HS.lots).find(k => !before.has(k)); if (!key) return { why: 'nokey' };
  const L = HS.lots[key]; L.up = 0; L.lv = Math.max(1, L.lv); L.b = 0; HS.queue = HS.queue.filter(q => q !== key); HS.fell = HS.fell.filter(e => e[1] !== key); hFellWaitSet(); return { key, x: L.x, y: L.y }; }"""
before = t.js("({ n: HC.doorN, same: HC.tr === HC.tr0 })")
# a house off the road, on the first free spot that is 44 pixels or more from the road's middle and off every trail
spot = t.js("(() => { const R = hKindRoom('house', 1), m = hMid(); const s = R.spots.filter(q => Math.abs(q[1] - 184.5) > 44 && Math.abs(q[1] - 184.5) < 70 && Math.abs(q[0] - m) > 90 && hMapAt(HC.tr0, q[0] - HC.x0, q[1] - HC.y0) > 250); return s.length ? s[0] : null; })()")
h = t.pg.evaluate(PUT, ['house', spot[0], spot[1]]) if spot else {'why': 'no spot'}
t.step(8)
d = t.js("""(() => { const C = HC; let n2 = 0, diff = 0; for (let o = 0; o < C.tk.length; o++) if (C.tk[o] === 2 && C.tk0[o] !== 2) n2++; for (let o = 0; o < C.tr.length; o++) if (C.tr[o] !== C.tr0[o]) diff++; return { n: C.doorN, n2, diff, sig: (C.doorSig || '').length }; })()""")
t.check('a house off the road has a path trodden from its door to the nearest road or trail', 'key' in h and before['n'] == 0 and d['n'] == 1 and d['n2'] >= 1 and d['diff'] > 0, [spot, h, before, d])
if 'key' in h:
    r = t.js("""(() => { const C = HC, L = HS.lots['%s'], x = L.x, y = L.y + 5; const cx = Math.floor((x - C.x0) / 256), cy = Math.floor((y - C.y0) / 256), ch = hChunk(cx, cy, 2); let own = 0;
      for (let dy = 0; dy < 12; dy++) for (let dx = -4; dx <= 4; dx++) { const q = ch.g.getImageData(Math.floor(x + dx - C.x0 - cx * 256), Math.floor(y + dy - C.y0 - cy * 256), 1, 1).data, c = '#' + [q[0], q[1], q[2]].map(v => v.toString(16).padStart(2, '0')).join(''); if (HTRAIL_PAL.includes(c)) own++; }
      return own; })()""" % h['key'])
    t.check('and it is painted on the ground by the door', r >= 6, r)
    t.shot('hearth_trails_door.png')
    t.js("hRaze('%s'); 1" % h['key']); t.step(8)
    d2 = t.js("""(() => { const C = HC; let n2 = 0, diff = 0; for (let o = 0; o < C.tk.length; o++) if (C.tk[o] === 2 && C.tk0[o] !== 2) n2++; for (let o = 0; o < C.tr.length; o++) if (C.tr[o] !== C.tr0[o]) diff++; return { n: C.doorN, n2, diff }; })()""")
    t.check('when the house is taken down its path goes with it', d2 == {'n': 0, 'n2': 0, 'diff': 0}, d2)

# ---------------- the town may build on a trail ----------------
r = t.js("""(() => { const C = HC, N = C.trails.find(q => q.to === 'the north wood'), S = C.trails.find(q => q.to === 'the south wood'), out = [];
  for (const T of [N, S]) for (const p of T.pts) { if (!hOnClaim(p[0], p[1])) continue; TOWN.place = { k: 'house', drag: 0, x0: 0, y0: 0, moved: 0, seed: 3, g: null, pin: null, paint: 0 }; TOWN.mx = p[0]; TOWN.my = p[1] + 12; const g = hPlaceGhost(); TOWN.place = null; out.push([p, g ? g.why || '' : 'no ghost']); }
  return out; })()""")
t.check('the town may build on a trail: on the land, a lane\'s ground is refused only for what is near it, never for the trail', len(r) > 0 and any(w == '' for p, w in r) and not any('trail' in w or 'road' in w for p, w in r), r[:6])

# ---------------- nothing of them is kept ----------------
r = t.js("""(() => { const sig = JSON.stringify(HC.trails), d = hearthSave(), txt = typeof d === 'string' ? d : JSON.stringify(d); hearthLoad(typeof d === 'string' ? JSON.parse(d) : d); HC.key = null; hearthBegin(false); return { kept: /wmark|trails"/.test(txt), same: JSON.stringify(HC.trails) === sig, n: HC.trails.length }; })()""")
t.check('nothing of the trails is in the save, and the town opened again from it has the same trails', not r['kept'] and r['same'] and r['n'] > 0, r)

# ---------------- spoken of once ----------------
r = t.js("""(() => { const C = HC, u = HU.cmd, N = C.trails.find(q => q.to === 'the north wood'), p = N.pts[(N.pts.length / 2) | 0]; delete HS.told.trail; G.says = []; G.sayCur = null; u.x = u.px = hMid() + 300; u.y = u.py = 184; for (let i = 0; i < 45; i++) tick();
  const onRoad = HS.told.trail | 0; u.x = u.px = p[0]; u.y = u.py = p[1]; for (let i = 0; i < 45; i++) tick(); const first = HS.told.trail | 0, said = G.says.concat(G.sayCur ? [G.sayCur] : []).filter(s => /^A trail\\./.test(s.text)).length;
  G.says = []; G.sayCur = null; for (let i = 0; i < 45; i++) tick(); const again = G.says.concat(G.sayCur ? [G.sayCur] : []).filter(s => /^A trail\\./.test(s.text)).length; return { onRoad, first, said, again }; })()""")
t.check('the first trail underfoot is spoken of, once, and the road is not taken for one', r == {'onRoad': 0, 'first': 1, 'said': 1, 'again': 0}, r)
t.done()
