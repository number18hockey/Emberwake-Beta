# Room to breathe (BALANCE_CONFIG.space; 10-country.js, 3-overhead.js, 47-freeform.js, 25-village.js): the ground is
# painted calm, with far fewer specks and flowers on it than it had; far less stands on the grass and in the wood about
# the town; the wood stands further back from the road, and that changes no place of the country (only wood to grass,
# in the town's own ground); a cold hearth's land is as it was and the land is wider from a spark on; a new building of
# three squares or more keeps a square's gap to the building beside it, and so does a small one put by a big
# one, while two small ones, a decoration and a fence keep none; a building standing close to another from before is
# left as it is, and may still be raised in place; a tree marked for felling where the wood has drawn back loses its
# mark when the page is read back, and its building is not left waiting on it; and the street has a lamp at every
# second gap, with a garden tree between.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

# (the numbers as they were before the brief, near enough: what the new ones are measured against)
OLD = {'jitter': .24, 'speck': .014, 'flower': .007, 'tuft': .1, 'things': 1, 'cut': 1, 'second': .58, 'under': 1, 'edge': [0, 0], 'gap': 0, 'lampEvery': 1, 'treeEvery': 1}
SET = "(o) => { if (!window._sp) window._sp = JSON.parse(JSON.stringify(BALANCE_CONFIG.space)); Object.assign(BALANCE_CONFIG.space, o || window._sp); return 1; }"
NEW = "(seed) => { SEED = seed; hearthLoad(null); HC.key = null; hearthBegin(true); HBESTS.t = 1e12; HS.nextRaid = 1e12; HS.come = 1e12; G.clock = .35; HS.fire = 5; HS.fuel = 1; hClaimFix(); HC.lit = -1; hCountryTown(); hBlocksBuild(); hDoorPaths(); TOWN.bkey = hBlockKey(); return 1; }"
# the ground of the six squares about the hearth, painted afresh: how many of its grass pixels differ from the one beside
# them (its grain), and how many are a speck or a flower; and what stands on those squares, by kind
LOOK = """() => {
  const C = HC, mid = C.W / 2, cx0 = Math.floor((mid - 384) / 256), cy0 = Math.floor((184 - C.y0 - 200) / 256); let grass = 0, edges = 0, specks = 0, things = 0; const kinds = {};
  for (let cy = cy0; cy < cy0 + 2; cy++) for (let cx = cx0; cx < cx0 + 3; cx++) {
    const ch = hChunkNew(cx, cy); hChunkRows(ch, 255);   /* (all but its last row: the picture is still its pixels, before the shade is laid over them) */ const a = ch.img.data, P = HGP, key = c => c[0] * 65536 + c[1] * 256 + c[2], G = new Set(P.GR.map(key)), F = new Set(P.FL.map(key)), dark = key(P.GR[0]);
    for (let y = 0; y < 255; y++) for (let x = 0; x < 255; x++) { const o = (y * 256 + x) * 4, p = a[o] * 65536 + a[o + 1] * 256 + a[o + 2], q = a[o + 4] * 65536 + a[o + 5] * 256 + a[o + 6];
      if (F.has(p)) { specks++; grass++; continue; } if (!G.has(p)) continue; grass++; if (p === dark) specks++; if ((G.has(q) || F.has(q)) && q !== p) edges++; }
    C.things.delete(cy * 64 + cx); for (const th of hThings(cx, cy)) { if (th[2] === 'wmark') continue; things++; kinds[th[2] + th[3]] = (kinds[th[2] + th[3]] || 0) + 1; }
  }
  return { grass, edges, specks, things, kinds, grain: edges / grass, speck: specks / grass }; }"""
# everything of the country that has a place, as text; and its ground, tile by tile
REST = """() => { const C = HC; return JSON.stringify([C.nodes.map(n => [n.id, n.k, n.x, n.y]), C.sites.map(s => [s.id, s.kind, s.x, s.y, s.r]), (C.wild || []).map(p => [p.id, p.k, p.x, p.y]), (C.sanct ? C.sanct.list : []).map(p => [p.k, p.x, p.y]), C.roads.map(r => [r.hw, r.pts.length, r.pts[0]]), (C.rivers || []).length, C.regs.map(r => [r.id, r.land]), C.trails.map(t => [t.to, t.pts.length, t.pts[0]])]); }"""
KEEP = "() => { window._k = Array.from(HC.k); return window._k.length; }"
DIFF = "() => { const C = HC, was = window._k; let n = 0, other = 0; for (let o = 0; o < C.k.length; o++) if (C.k[o] !== was[o]) { n++; if (!(was[o] === HK.wood && C.k[o] === HK.grass)) other++; } return [n, other, was.length === C.k.length]; }"

t = Town()
t.step(30)

# ---------------- the ground, and what stands on it: as it was, and as it is ----------------
res = {}
for seed in [11, 23]:
    t.pg.evaluate(SET, OLD); t.pg.evaluate(NEW, seed); t.step(2)
    old = t.pg.evaluate(LOOK); rest_old = t.pg.evaluate(REST); t.pg.evaluate(KEEP)
    t.pg.evaluate(SET, None); t.pg.evaluate(NEW, seed); t.step(2)
    new = t.pg.evaluate(LOOK); rest_new = t.pg.evaluate(REST); diff = t.pg.evaluate(DIFF)
    res[seed] = [old, new, rest_old == rest_new and len(rest_old) > 400, diff]
    print('  seed %d: grain %.3f -> %.3f, specks and flowers %.4f -> %.4f, standing things %d -> %d; tiles changed %s' % (seed, old['grain'], new['grain'], old['speck'], new['speck'], old['things'], new['things'], diff), flush=True)
t.check('the grass is calm: under half the grain it had (one pixel differing from the next), on both seeds', all(r[1]['grain'] < r[0]['grain'] * .5 for r in res.values()), {s: [round(r[0]['grain'], 3), round(r[1]['grain'], 3)] for s, r in res.items()})
t.check('and it has a quarter or less of the specks and flowers it had: under one pixel in two hundred', all(r[1]['speck'] < r[0]['speck'] * .25 and r[1]['speck'] < .005 for r in res.values()), {s: [round(r[0]['speck'], 4), round(r[1]['speck'], 4)] for s, r in res.items()})
# (how much less hangs on how much of those six squares is wood: .51 to .62 over six seeds in the wide country, .55 to .63
# in the square one)
t.check('far less stands on the ground about the town: under two thirds of the trees, bushes, stumps and stones', all(r[1]['things'] <= r[0]['things'] * .66 and r[1]['things'] > 20 for r in res.values()), {s: [r[0]['things'], r[1]['things']] for s, r in res.items()})
t.check('no place of the country has moved: what can be gathered, the places, the roads, the rivers, the regions, the trails', all(r[2] for r in res.values()), {s: r[2] for s, r in res.items()})
t.check('and the only ground that changed is wood drawn back to grass', all(r[3][0] > 50 and r[3][1] == 0 and r[3][2] for r in res.values()), {s: r[3] for s, r in res.items()})

# ---------------- the wood's edge, and the land ----------------
o = t.js("""(() => { const E = BALANCE_CONFIG.space.edge, lit = hTownHalf(), now = hPlanEdge(0, lit), far = hPlanEdge(lit + 400, lit); HC.lay = 80; const lay = hPlanEdge(0, 80), layFar = hPlanEdge(600, 80); HC.lay = 0;
  const L = BALANCE_CONFIG.build.land, f = HS.fire, at = n => { HS.fire = n; const A = hClaim(); return [A.rx, A.ry]; }, land = [at(0), at(1), at(5)]; HS.fire = f; hClaimFix();
  return { E, now, far, lay, layFar, land, rx: L.rx, ry: L.ry }; })()""")
t.check('in the fire\'s light the wood stands further back from the road than it did, on both sides, and past the light too', o['now'][0] == 104 - o['E'][1] and o['now'][1] == 274 + o['E'][1] and o['far'][0] == 150 - o['E'][0] and o['far'][1] == 232 + o['E'][0] and o['E'][0] > 0 and o['E'][1] > 0, o)
t.check('while the country is being laid out the old lines hold, so that nothing is laid out anywhere else', o['lay'][:2] == [104, 274] and o['layFar'][:2] == [150, 232], [o['lay'], o['layFar']])
t.check('a cold hearth\'s land is as it was (80 by 56), and from a spark on it is wider than it was (280, 400)', o['land'][0] == [80, 56] and o['land'][1][0] > 280 and o['land'][2][0] > 400 and o['land'][1][1] > 116, o['land'])

# ---------------- a gap between buildings ----------------
t.js("(() => { HS.fire = 8; HS.fuel = 1; HS.tier = 3; for (const r of new Set([...HRES, ...HCOST])) HS.stock[r] = 9000; hClaimFix(); HC.lit = -1; hCountryTown(); hBlocksBuild(); hDoorPaths(); TOWN.bkey = hBlockKey(); return 1; })()")
t.step(2)
# (open land with room for a farm, and for whatever is tried beside it: every spot asked of must take a building while
# the farm is not there, so that what refuses it afterwards is the farm. Trees under them do not matter: they are felled first)
g = t.js("""(() => { const c = BALANCE_CONFIG.build.cell, ok = (k, x, y) => !hFreeWhy(k, x, y, { seed: 5 }), mid = hMid(); let best = null;
  for (let y = 40; y <= 330 && !best; y += 6) for (let x = mid - 520; x <= mid + 520 && !best; x += 12) { if (y > 130 && y < 250) continue; const f = hGridAt('farm', x, y, 5), w = hFoot('farm', 1, 5)[0] * c, hw = hFoot('house', 1, 5)[0] * c;
    if (!ok('farm', f[0], f[1])) continue; const side = [f[0] + w, f[1]], side2 = [f[0] + w + c, f[1]], hs = [f[0] + w / 2 + hw / 2, f[1]], hs2 = [f[0] + w / 2 + hw / 2 + c, f[1]], dec = [f[0] - w / 2 - c / 2, f[1]];
    if (ok('farm', ...side) && ok('farm', ...side2) && ok('house', ...hs) && ok('house', ...hs2) && ok('flowers', ...dec) && ok('paling', ...dec)) best = { f, side, side2, hs, hs2, dec, w, hw }; }
  return best; })()""")
t.check('there is open land for a farm with room beside it', bool(g), g)
if g:
    o = t.js("""((g) => { const S = BALANCE_CONFIG.space, why = (k, p) => hFreeWhy(k, p[0], p[1], { seed: 5 }), stand = k => { const L = HS.lots[k]; L.lv = 1; L.up = 0; L.b = 0; HS.queue = HS.queue.filter(q => q !== k); for (const e of HS.fell.filter(q => q[1] === k)) hFellDrop(e); hBlocksBuild(); };
      const k = hBuildAt('farm', g.f[0], g.f[1], 5); if (!k) return null; stand(k);
      const r = { k, gap: S.gap, side: why('farm', g.side), side2: why('farm', g.side2), hs: why('house', g.hs), hs2: why('house', g.hs2), flower: why('flowers', g.dec), fence: why('paling', g.dec) };
      S.gap = 0; r.side0 = why('farm', g.side); r.hs0 = why('house', g.hs);
      // (and a second farm put down hard against the first while there is no gap asked for: a town from before)
      const k2 = hBuildAt('farm', g.side[0], g.side[1], 5); S.gap = r.gap; if (k2) stand(k2);
      r.k2 = k2; r.stand = !!(HS.lots[k] && HS.lots[k2]); r.raise = k2 ? [hSpotWhy('farm', hLotBox(k), k, true), hSpotWhy('farm', hLotBox(k2), k2, true), hGrowWhy(k), hGrowWhy(k2)] : null;
      return r; })(%s)""" % json.dumps(g))
    t.check('a farm put hard against a farm is refused (too close), and with one square between them it goes down', o and 'too close' in o['side'] and o['side2'] == '', o and [o['side'], o['side2']])
    t.check('so is a house put hard against a farm, and one square off it goes down', o and 'too close' in o['hs'] and o['hs2'] == '', o and [o['hs'], o['hs2']])
    t.check('a bed of flowers and a fence go down right beside it: decorations and fences keep no gap', o and o['flower'] == '' and o['fence'] == '', o and [o['flower'], o['fence']])
    t.check('it is the gap that refuses them: with none asked for, both go down', o and o['side0'] == '' and o['hs0'] == '' and o['gap'] > 0, o and [o['side0'], o['hs0'], o['gap']])
    t.check('two buildings standing hard against each other from before both stand, and each may still be raised where it is', o and o['k2'] and o['stand'] and not any('too close' in w for w in o['raise']), o and [o['k2'], o['stand'], o['raise']])
    # (two small ones, side by side: no gap, as before)
    h = t.js("""(() => { const c = BALANCE_CONFIG.build.cell, ok = (x, y) => !hFreeWhy('house', x, y, { seed: 5 }), mid = hMid(), hw = hFoot('house', 1, 5)[0] * c;
      for (let y = 40; y <= 330; y += 6) for (let x = mid - 520; x <= mid + 520; x += 12) { if (y > 130 && y < 250) continue; const f = hGridAt('house', x, y, 5); if (!ok(f[0], f[1]) || !ok(f[0] + hw, f[1])) continue;
        const k = hBuildAt('house', f[0], f[1], 5); if (!k) continue; const L = HS.lots[k]; L.lv = 1; L.up = 0; L.b = 0; HS.queue = HS.queue.filter(q => q !== k); hBlocksBuild(); return [k, hFreeWhy('house', f[0] + hw, f[1], { seed: 5 })]; }
      return null; })()""")
    t.check('two houses go down side by side with nothing between them: small buildings keep no gap to each other', h and h[1] == '', h)

# ---------------- a mark on a tree where the wood has drawn back ----------------
# (a town from before the wood drew back: the old lines set, a house put down on the trees that stood between the old
# line and the new, its trees marked; written down; and read back by the page as it now is)
t.pg.evaluate(SET, {'edge': [0, 0], 'gap': 0}); t.js("(() => { HC.lit = -1; hCountryTown(); hBlocksBuild(); hDoorPaths(); TOWN.bkey = hBlockKey(); return 1; })()"); t.step(2)
m = t.js("""(() => { const C = HC, E = window._sp.edge, mid = hMid(), band = o => { const y = hTileY(o); return (y > 104 - 6 - E[1] && y < 104 - 6) || (y > 274 + 6 && y < 274 + 6 + E[1]); }; let best = null;
  for (let y0 = 40; y0 <= 340; y0 += 6) for (let x = mid - 300; x <= mid + 300; x += 12) { if (y0 > 130 && y0 < 250) continue; const f = hGridAt('house', x, y0, 5); if (hFreeWhy('house', f[0], f[1], { seed: 5 })) continue;
    const fell = HFREE.chk.fell, n = fell.filter(band).length; if (n >= 2 && (!best || n > best.n)) best = { f, n, all: fell.length }; }
  if (!best) return null; const k = hBuildAt('house', best.f[0], best.f[1], 5); if (!k) return null;
  const marks = HS.fell.filter(e => e[1] === k).map(e => e[0]); saveWorld(1); return { k, f: best.f, n: best.n, marks, wait: !!HS.lots[k].wait, fell: HS.fell.length }; })()""")
t.check('before the wood drew back, a house put down at its old edge has trees to fell first (two or more of them where the wood no longer stands)', bool(m) and m['n'] >= 2 and len(m['marks']) >= m['n'], m)
if m:
    t.pg.wait_for_timeout(1500); t.reload(); t.step(8)
    a = t.js("""((m) => { const C = HC, L = HS.lots[m.k], left = HS.fell.filter(e => e[1] === m.k), stale = HS.fell.filter(e => { const o = hTo(e[0]); return o < 0 || C.k[o] !== HK.wood; }).length;
      let loose = 0; for (const o of HFREE.fell.keys ? HFREE.fell.keys() : []) if (C.k[o] !== HK.wood) loose++;
      return { edge: BALANCE_CONFIG.space.edge, lot: !!L, at: L && [L.x, L.y], left: left.length, stale, loose, gone: m.marks.filter(r => !HS.fell.some(e => e[0] === r)).length }; })(%s)""" % json.dumps(m))
    t.check('read back as the game now is, the house is where it was put', a['lot'] and a['at'] == m['f'] and a['edge'][0] > 0, a)
    t.check('the marks on trees that are no longer there are gone (as many as stood in the band, or more), and none is left on open ground', a['gone'] >= m['n'] and a['stale'] == 0 and a['loose'] == 0, [a, m['n']])
    # (and the house is built: its builders are not left waiting for trees that will never be felled)
    t.js("(() => { HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e12; G.clock = .3; for (const r of new Set([...HRES, ...HCOST])) HS.stock[r] = 9000; for (let i = 0; i < 6; i++) hFolkCome(); hAssign(); return 1; })()")
    done = t.until("(HS.lots[%s] || {}).lv >= 1" % json.dumps(m['k']), 9000, 50)
    t.check('and the house is raised: nobody is left waiting for a tree that is not there', bool(done), t.js("(k => { const L = HS.lots[k]; return L && [L.lv, L.up, L.b, !!L.wait, HS.fell.filter(e => e[1] === k).length, HS.folk.length]; })(%s)" % json.dumps(m['k'])))

# ---------------- the street ----------------
o = t.js("""(() => { HS.fire = 8; HS.fuel = 1; hClaimFix(); HVIL.lk = null; HVIL.pk = null; const S = BALANCE_CONFIG.space, r = hReach(), lamps = hVilLamps().filter(l => l.id[0] === 'n').length;
  S.lampEvery = 1; HVIL.lk = null; const every = hVilLamps().filter(l => l.id[0] === 'n').length; S.lampEvery = window._sp ? window._sp.lampEvery : 2; HVIL.lk = null; hVilLamps();
  return { r, lamps, every, le: S.lampEvery }; })()""")
t.check('the far side of the street has a lamp post at every second gap: about half of what stood there', o['le'] == 2 and 0 < o['lamps'] < o['every'] and o['lamps'] <= o['every'] * .6, o)

# ---------------- a wider town: the gates, and whoever is pointed at there, are nearer the edge of the screen ----------------
# (the command wheel is drawn where the screen has room, which by the edge is not under the mouse: nothing is picked until
# the mouse moves; and one held by the wall right beside a shut gate takes the gate to be what is in the way)
w = t.js("""(() => { const m0 = [mouse.x, mouse.y], ui = VS.ui, W = { t: 30, ux: VS.uw - 118, uy: 200, ox: VS.uw - 10, oy: 200, pick: -1 };
  mouse.x = (VS.uw - 10) * ui; mouse.y = 200 * ui; const still = hWheelPick(W); mouse.y = 160 * ui; const moved = hWheelPick(W);
  const old = { t: 30, ux: 300, uy: 200, pick: -1 }; mouse.x = 300 * ui; mouse.y = 200 * ui; const mid = hWheelPick(old); mouse.x = 340 * ui; const lean = hWheelPick(old);
  mouse.x = m0[0]; mouse.y = m0[1]; return { still, moved, mid, lean, off: W.ox - W.ux }; })()""")
t.check('the command wheel opened by the edge of the screen (drawn 108 px from the mouse) picks nothing until the mouse moves; moved, it picks the slice pointed at',
        w['still'] == -1 and w['moved'] >= 0 and w['mid'] == -1 and w['lean'] == 2 and w['off'] > 100, w)
g = t.js("""(() => { HS.gate.w.lv = 1; HS.gate.w.hp = HGATE[1].hp; HS.gate.w.down = 0; hBlocksBuild(); const g = HC.gates[1]; if (!g) return null; g.open = false;
  const wall = HC.blocks.find(b => b !== g && !b.hurt && b.x0 === g.x0 && b.y1 <= g.y0 && b.y1 > g.y0 - 2), u = (o) => Object.assign({ x: g.x0 - 4, y: g.y0 + 1, r: 4, team: 3, blk: wall }, o);
  const first = hFree(g.x0 - 3, g.y0 + 1, 4, 3);   /* (what the ground names for one standing at the gate's corner: the wall) */
  const r = { wall: !!wall, first: first === wall ? 'wall' : first === g ? 'gate' : String(first), raider: hGateBeside(u()) === g, own: hGateBeside(u({ team: 0 })) === null, far: hGateBeside(u({ y: g.y0 - 40 })) === null, onGate: hGateBeside(u({ blk: g })) === null };
  g.open = true; r.open = hGateBeside(u()) === null; HS.gate.w.lv = 0; HS.gate.w.hp = 0; hBlocksBuild(); return r; })()""")
t.check('a raider held by the wall at the corner of a shut gate takes the gate to break (not one of the town, not one further along the wall, not at an open gate)',
        bool(g) and g['wall'] and g['raider'] and g['own'] and g['far'] and g['open'] and g['onGate'], g)

t.done()
