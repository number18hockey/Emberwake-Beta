# The town grows up and down the map as well as along its road, and its wall crosses water on a stone bridge
# (game/16-hearth/47-land.js, 40-arches.js; 47-freeform.js hClaim, 7-raids.js hWallBlocks, hPosterns, hRaidKeepOff,
# 10-country.js hCountryTown; the numbers in BALANCE_CONFIG.build.land.deep, build.arch, build.wall and world.ponds).
# Checked here:
#   the land      at every level of the fire and some of the town's tiers: as wide as it ever was; at a campfire and past it
#                 deeper than it was, no deeper than its level says, in steps of two squares; never less than at the level
#                 before, and all the land of a town from before on it. No rock on it, and its walls clear of the places of
#                 the wild (nearer than 60 px only to one the old land came as near to)
#   the walls     they stand round it in one closed line: nobody gets out with the gates shut, all the ground inside can be
#                 walked to, and where a trail meets the north or the south wall there is a postern
#   a raid        no raid's road comes over the land, each ends at its gate; whoever comes in, raider or soldier, comes by a gate
#   a building    across the line, or raised wider at it: that stretch of the wall goes past it, closed still, and is back
#                 where it was when the building is gone
#   the wood      none along the walls; it all stands again once the light has gone back
#   from before   a town with the old land opens as it was, walls and all. A dawn in a raid leaves it so; a quiet one gives it
#                 the new land, said once: nothing that stands is outside its walls, the worn ground and the paving are kept,
#                 and the page loaded again it is the same
#   a pond        the walls run across it at some level of the fire, on arches that let nobody in, with no postern there; at
#                 the last level all of it lies inside and there is no bridge any more
# Pictures: hearth_deep_town.png (the whole town at a sunhearth), hearth_deep_north.png (its north wall), hearth_deep_bridge.png.
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

HELP = """(() => {
  HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; HS.told.night1 = 2; G.clock = .3;
  window.hSitesTick = () => {}; window.hWayTick = () => {}; window.hWildTick = () => {};
  window.LINES = []; { const s = hSay; window.hSay = function (a) { LINES.push(String(a)); return s.apply(this, arguments); }; }
  window.RUN = n => { for (let i = 0; i < n; i++) tick(); };
  // the land, the wood, the walls and the ways laid for the town as it stands
  window.LAY = () => { HFREE.lt = -1; hClaimFix(); hCountryTown(); hBlocksBuild(); hDoorPaths(); TOWN.bkey = hBlockKey(); };
  // the town at that level of the fire and that tier, both gates and the walls of that level
  window.AT = (f, tr, lv) => { const S = HS; S.fire = f; S.tier = tr; S.fuel = 1; S.low = 0; for (const s of ['w', 'e']) Object.assign(S.gate[s], { lv, hp: lv ? HGATE[lv].hp : 0, down: 0 }); LAY(); return hClaim(); };
  // whether a point, from the hearth's middle and from the road's, is on the bays of the land A
  window.HAS = (A, x, y) => A.bays.some(b => x >= b.x0 && x <= b.x1 && y >= -b.n && y <= b.s);
  // half the width and the depth of the land a town had before, at that fire and tier
  window.OLD = (f, tr) => { const L = BALANCE_CONFIG.build.land; return [L.rx[f] + (tr - 1) * L.tier[0], Math.min(L.deepest, L.ry[f] + (tr - 1) * L.tier[1])]; };
  // the ground that can be walked to from the fire with the gates shut: [squares of it, how many of them outside the walls, how many inside that were not come to]
  window.SHUT = () => { const C = HC, seen = new Uint8Array(C.tw * C.th), Q = [hTileOf(hMid() + 30, 184)]; let n = 0, out = 0, miss = 0; seen[Q[0]] = 1;
    while (Q.length && out < 50) { const o = Q.pop(); n++; if (!hInRing(hTileX(o), hTileY(o), -9)) out++; for (const d of [1, -1, C.tw, -C.tw]) { const q = o + d; if (q < 0 || q >= seen.length || seen[q] || C.gt[q] || !hTileCost(q, true, 0)) continue; seen[q] = 1; Q.push(q); } }
    for (let o = 0; o < seen.length; o++) if (!seen[o] && !C.gt[o] && hInRing(hTileX(o), hTileY(o), 14) && hTileCost(o, true, 0)) miss++; return [n, out, miss]; };
  // what of the walls' line does not hang together: run to run, step by step, and to the two sides with the gates
  window.BREAKS = () => { const L = hWallLine(), bad = []; for (const sg of [-1, 1]) { const R = L.h.filter(r => r.sg === sg), z = sg < 0 ? 'y0' : 'y1'; if (R[0].x0 !== L.g[0].x || R[R.length - 1].x1 !== L.g[1].x || L.g[0][z] !== R[0].y || L.g[1][z] !== R[R.length - 1].y) bad.push('a side ' + sg);
      for (let i = 1; i < R.length; i++) { const a = R[i - 1], b = R[i]; if (a.x1 !== b.x0 || !L.v.some(v => v.sg === sg && v.x === a.x1 && v.y0 === Math.min(a.y, b.y) && v.y1 === Math.max(a.y, b.y))) bad.push('a step at ' + (a.x1 - L.mid)); } } return bad; };
  // the buildings laid out by hand that a wall runs through
  window.INWALL = () => Object.keys(HS.lots).filter(k => HS.lots[k].x !== undefined && !HB[HS.lots[k].k].run && hWallOn(hLotBox(k), BALANCE_CONFIG.build.wall.small).length);
  window.OPEN = d => { hearthLoad(JSON.parse(JSON.stringify(d))); HC.key = null; hearthBegin(false); HFREE.lt = -1; HS.nextRaid = 1e12; HS.come = 1e12; };
  HS.sanct.lit = 1;   // (the sanctuary's cold brazier out of the way: across the wall's line it would have it go round, and that is asked for by a house here)
  return 1; })()"""

t = Town()
t.step(60); t.grow(); t.js(HELP); t.step(60)

# ---------------- the land ----------------
r = t.js("""(() => { const B = BALANCE_CONFIG.build, L = B.land, D = L.deep, c = B.cell, bad = [], say = []; let last = null, gain = 0;
  for (const [f, tr] of [[1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [5, 3], [6, 3], [7, 3], [8, 3], [8, 5]]) {
    const A = AT(f, tr, 1), [ox, oy] = OLD(f, tr), no = w => bad.push(f + '/' + tr + ' ' + w); if (A.rx !== ox) no('is ' + A.rx + ' wide');
    if (!D.rows[f]) { if (A.deep || A.ry !== oy) no('is not the round land it was'); continue; } if (!A.deep) { no('has not grown deep'); continue; }
    if (A.ry <= oy || A.ry > 16 + c * D.rows[f]) no('goes ' + A.ry + ' deep'); for (const b of A.bays) for (const d of [b.n, b.s]) if ((d - 16) % (2 * c) || d < 16 + c * D.least) no('a bay ' + d + ' deep');
    for (let x = -ox; x <= ox; x += 8) { const y = oy * (1 - (Math.abs(x) / ox) ** 4) ** .25; if (!HAS(A, x, y - .01) || !HAS(A, x, .01 - y)) { no('does not hold the old land at ' + x); break; } }
    if (last && last.bays.some(b => [b.x0, (b.x0 + b.x1) / 2, b.x1].some(x => !HAS(A, x, -b.n) || !HAS(A, x, b.s)))) no('is less than it was'); last = A; say.push([f, tr, 2 * A.rx, A.ry]);
    let was = 0; for (let x = -ox + 2; x < ox; x += 4) was += 8 * oy * (1 - (Math.abs(x) / ox) ** 4) ** .25; gain = Math.round(hLandArea(A) / was * 100) / 100; }
  return { bad, say, gain }; })()""")
t.check('the land: as wide as it was, deeper from a campfire on, in steps of two squares, never less than at the level before, with all of the old land on it', r['bad'] == [], r)
t.check('and at the last a good deal more of it than there was (%.2f times as much)' % r['gain'], r['gain'] >= 1.3, r['gain'])
r = t.js("""(() => { const A = hClaim(), C = HC, m = hMid(), at = [], near = []; let rock = 0; for (let o = 0; o < C.k.length; o++) if (C.k[o] === HK.rock && HAS(A, hTileX(o) - m, hTileY(o) - 184)) rock++;
  for (const s of C.sites) at.push([s.kind, s.x, s.y, s.r]); for (const p of (C.wild || []).concat(C.sanct ? C.sanct.list.filter(p => !p.town) : [], C.way ? C.way.stones.concat(C.way.spots || []) : [])) at.push([p.k || p.kind || 'place', p.x, p.y, p.r || 16]);
  for (const [k, x, y, r] of at) { const dx = x - m, dy = y - 184, old = Math.hypot(Math.max(0, Math.abs(dx) - A.rx - 8), Math.max(0, Math.abs(dy) - 170)); let g = 1e9; for (const b of A.bays) g = Math.min(g, Math.hypot(Math.max(0, b.x0 - 8 - dx, dx - b.x1 - 8), Math.max(0, -b.n - 10 - dy, dy - b.s - 10))); if (g < r + BALANCE_CONFIG.build.land.deep.clear - 1 && g < old - 1) near.push([k, Math.round(dx), Math.round(dy), Math.round(g - r)]); }
  return { rock, near, places: at.length }; })()""")
t.check('no rock on it, and the walls no nearer to a place of the wild than 60 px, but where the old land came as near', r['rock'] == 0 and r['near'] == [] and r['places'] > 10, r)

# ---------------- the walls ----------------
for f, tr, lv in ((2, 1, 1), (5, 2, 2), (8, 5, 3)):
    r = t.js("""(([f, tr, lv]) => { AT(f, tr, lv); const L = hWallLine(), posts = HWALL.posts.map(b => [b.px, b.y0 + 2]), un = []; let ways = 0;
      for (const w of L.h) { let from = null; for (let x = w.x0 + 40; x <= w.x1 - 36; x += 4) { const on = x <= w.x1 - 40 && (hMapAt(HC.rd, x - HC.x0, w.y - HC.y0) < 128 || hMapAt(HC.tr0, x - HC.x0, w.y - HC.y0) < 128); if (on) { if (from === null) from = x; continue; } if (from === null) continue; const at = (from + x - 4) / 2; from = null; ways++;
        const free = [0, 24, -24, 48, -48].some(d => at + d > w.x0 + 40 && at + d < w.x1 - 40 && !hFree(at + d, w.y - 14, 5, 0) && !hFree(at + d, w.y + 14, 5, 0)); if (free && !posts.some(p => p[1] === w.y && Math.abs(p[0] - at) < 150)) un.push(Math.round(at - hMid())); } }
      return { loose: BREAKS(), shut: SHUT(), runs: L.h.length, steps: L.v.length, corners: L.c.length, posts: posts.length, ways, un }; })([%d, %d, %d])""" % (f, tr, lv))
    t.check('fire %d, tier %d, walls of level %d: one closed line with a step wherever the land has one; nobody gets out with the gates shut, and all the ground inside can be walked to' % (f, tr, lv), r['loose'] == [] and r['shut'][0] > 500 and r['shut'][1] == 0 and r['shut'][2] <= 4 and r['steps'] >= 2 and r['corners'] == r['steps'] + 4, r)
    t.check('   and a postern stands where a road or a trail comes to the north or the south wall (%d of them)' % r['ways'], r['un'] == [] and r['posts'] >= 2, [r['posts'], r['un']])
t.js("(() => { const u = HU.cmd; u.x = u.px = hMid(); u.y = u.py = 210; TOWN.snap = 1; })()"); t.step(6); t.shot('hearth_deep_town.png')
t.js("(() => { const u = HU.cmd; u.x = u.px = hMid() + 30; u.y = u.py = HWALL.n + 60; TOWN.snap = 1; })()"); t.step(6); t.shot('hearth_deep_north.png')

# ---------------- a raid ----------------
r = t.js("""(() => { AT(8, 3, 2); const out = []; for (const k of ['assault', 'pincer']) for (let ri = 0; ri < 3; ri++) { for (const v of HS.rivals) { v.cd = 0; v.truce = 0; v.cowed = 0; v.owe = null; } HS.raid = null; const R = hRaidStart(k, ri); if (!R) continue;
    for (const g of R.groups) { let on = 0, [x, y] = g.pts[0]; for (const p of g.pts.slice(1)) { const n = Math.max(1, Math.ceil(Math.hypot(p[0] - x, p[1] - y) / 8)); for (let j = 1; j <= n; j++) if (hClaimGap(x + (p[0] - x) * j / n, y + (p[1] - y) * j / n) <= 0) on++; [x, y] = p; } out.push([k, ri, on, Math.round(Math.abs(x - hGateX(g.side))), Math.round(Math.abs(y - 184))]); } HS.raid = null; }
  RUN(12); return out; })()""")
t.check("no raid's road comes over the land, and each ends outside its gate", len(r) >= 6 and all(q[2] == 0 and q[3] < 200 and q[4] < 60 for q in r), r)
t.js("""(() => { AT(5, 2, 1); HS.day = Math.max(6, HS.day | 0); for (const a of HS.army) a.w = 0; const c = HU.cmd; c.maxhp = c.hp = 99999; c.x = c.px = hMid() + 20; c.y = c.py = 210; for (const v of HS.rivals) { v.cd = 0; v.truce = 0; v.cowed = 0; v.owe = null; }
  const R = window.R = hRaidStart('assault', 0, 8); for (const g of R.groups) { g.wait = 0; g.x = hGateX(g.side) + g.side * 320; g.y = 184; g.pi = g.pts.length; } hGateHurt(R.side, 1e9); window.CROSS = {}; window.IN0 = new Map(); return 1; })()""")   # (the gate on their side is down, so that they come in)
t.js("""(() => { for (let n = 0; n < 9000 && HS.raid === R; n++) { tick(); HU.cmd.hp = HU.cmd.maxhp;
  for (const u of HU.list) { if (u.dead || u.gone || !(u.a || u.raid)) continue; if (u.raid && !IN0.has(u.id)) u.hp = u.maxhp = u.maxhp * 3; const i = hInRing(u.x, u.y) ? 1 : 0, w = IN0.get(u.id); if (w !== undefined && w !== i) { const gate = Math.abs(u.y - 184) < 22 && [-1, 1].some(s => Math.abs(u.x - hGateX(s)) < 24), k = (u.raid ? 'raider' : 'soldier') + (gate ? ' by a gate' : ' elsewhere'); CROSS[k] = (CROSS[k] || 0) + 1; } IN0.set(u.id, i); } } })()""")
r = t.js("({ cross: CROSS, over: HS.raid !== R, dead: R.dead, fled: R.fled })")
t.check('a raid fought to its end: whoever comes over the line of the walls, raider or soldier, comes by a gate', r['over'] and not r['cross'].get('raider elsewhere') and not r['cross'].get('soldier elsewhere') and sum(r['cross'].values()) > 0, r)

# ---------------- a building across the line ----------------
r = t.js("""(() => { AT(5, 2, 2); const A = hClaim(), mid = A.bays.find(b => b.x0 < 0 && b.x1 > 0), id0 = hWallLine().id, n0 = hWallLine().h.length, box = [HWALL.n, HWALL.s], out = {};
  const put = (k, lv, x, y) => { HS.lots.b900 = { k, lv, up: 0, b: 0, seed: 5, acc: 0, x: hMid() + x, y: 184 + y }; LAY(); return { moved: hWallLine().id !== id0, in: INWALL(), loose: BREAKS(), shut: SHUT().slice(1), side: [HWALL.w, HWALL.e] }; };
  out.north = put('house', 1, 24, -mid.n); out.south = put('forge', 1, 0, mid.s + 48); out.east = put('farm', 1, A.rx, -64); delete HS.lots.b900; LAY(); out.back = hWallLine().id === id0; return out; })()""")
ok = lambda q: q['moved'] and q['in'] == [] and q['loose'] == [] and q['shut'][0] == 0
t.check('a home across the north wall, a forge across the south and a field across the east: the wall goes past each, in one closed line still', ok(r['north']) and ok(r['south']) and ok(r['east']) and r['east']['side'][1] > 0, r)
t.check('and stands where it stood once they are gone', r['back'], r['back'])
r = t.js("""(() => { AT(3, 1, 2); const id0 = hWallLine().id, L = hWallLine(); let at = null;   /* (a home of three levels hard by a wall, that the fourth, wider, grows into) */
  for (const y of [-16, -40, -64, -88, -112, 88, 112, 136, 160]) for (const sg of [1, -1]) { const g = hGridAt('house', hMid() + sg * (hClaim().rx - 26), 184 + y, 5, 3); if (!at && !hFreeWhy('house', g[0], g[1], { seed: 5, lv: 3, move: 'none' })) at = g; }
  if (!at) return null; const Q = HS.lots.b900 = { k: 'house', lv: 3, up: 0, b: 0, seed: 5, acc: 0, x: at[0], y: at[1] }; LAY(); const still = hWallLine().id === id0, why = hGrowWhy('b900'); Q.lv = 4; LAY(); const o = { at: [at[0] - hMid(), at[1] - 184], still, why, moved: hWallLine().id !== id0, in: INWALL(), loose: BREAKS(), out: SHUT()[1] }; delete HS.lots.b900; LAY(); o.back = hWallLine().id === id0; return o; })()""")
t.check('a home raised wider beside the wall may be, and the wall moves over for it', r is None or (r['still'] and r['why'] == '' and r['moved'] and r['in'] == [] and r['loose'] == [] and r['out'] == 0 and r['back']), r)

# ---------------- the wood ----------------
r = t.js("""(() => { AT(6, 2, 1); const C = HC, L = hWallLine(); let near = 0, wood = 0; for (let o = 0; o < C.k.length; o++) { if (C.k[o] !== HK.wood) continue; const x = hTileX(o), y = hTileY(o); if (hOnClaim(x, y)) wood++; if (!hSanctGrove(x, y) && hWallOn([x - 1, y - 1, x + 1, y + 1], [14, 14]).length) near++; }   /* (but the old grove of the sanctuary, which stands as it stood) */
  const T = [...(C.opT || [])], open = T.every(o => C.k[o] === HK.grass), k0 = C.k.slice(); hOpenBack(); const back = T.every(o => C.k[o] === HK.wood); C.lit = 'x'; LAY(); let diff = 0; for (let o = 0; o < k0.length; o++) if (k0[o] !== C.k[o]) diff++; return { near, wood, opened: T.length, open, back, diff }; })()""")
t.check('no wood hard by the walls, inside or out; what the light has opened stands as wood again when it is gone, and is open again with it', r['near'] == 0 and r['open'] and r['back'] and r['diff'] == 0, r)

# ---------------- a town from before ----------------
r = t.js("""(() => { AT(5, 2, 2); const d = JSON.parse(JSON.stringify(hearthSave())); delete d.deep; d.wear = null; OPEN(d);   /* (as a town kept before all this: no word of it in what was kept) */
  let n = 0; for (let y = 60; y < 330; y += 16) for (let x = hMid() - 400; x < hMid() + 400; x += 48) { const o = hTileOf(x, y); if (hWearQ(o) < 0 || HC.k[o] !== HK.grass) continue; for (let i = 0; i < 30; i++) hWearAdd(o); n++; } for (let x = -96; x < 96; x += 16) hPaveAt(hMid() + x, 216);
  window.LOOK = () => { const W = {}; for (let q = 0; q < HFREE.wear.length; q++) if (HFREE.wear[q] > 0) W[(q % HFREE.ww + HFREE.wi0) + ',' + (((q / HFREE.ww) | 0) + HFREE.wj0)] = HFREE.wear[q]; window.WORN = window.WORN || W; const L = hWallLine();   /* (WORN: the ground as it was worn at the first look) */
    return { deep: HS.deep, walls: [HWALL.n, HWALL.s], runs: L.h.length, line: L.key, worn: Object.keys(WORN).length, lost: Object.keys(WORN).filter(k => !(W[k] > WORN[k] * .8)).length, paved: HFREE.pave.size, lots: Object.keys(HS.lots).length,
    out: Object.keys(HS.lots).filter(k => { const b = hLotBox(k); return [[b[0] + 1, b[1] + 1], [b[2] - 1, b[1] + 1], [b[0] + 1, b[3] - 1], [b[2] - 1, b[3] - 1]].some(p => !hInRing(p[0], p[1])); }) }; };
  const e = JSON.parse(JSON.stringify(hearthSave())); delete e.deep; if (e.wear) delete e.wear.y; OPEN(e); LAY(); return { n, was: LOOK(), old: OLD(5, 2)[1] }; })()""")
was = r['was']
t.check('a town kept before all this opens as it was: the round land, and four straight walls ten pixels off it', was['deep'] == 0 and was['runs'] == 2 and was['walls'] == [184 - r['old'] - 10, 184 + r['old'] + 10] and r['n'] > 50, r)
r = t.js("""(() => { LINES.length = 0; const R = hRaidStart('probe', 0); if (R) { R.st = 'on'; for (const g of R.groups) g.wait = 1e9; } HS.dayN = hTownDay() - 1; RUN(3); const inRaid = [!!R, hRaidOn() ? 1 : 0, HS.deep]; if (R) R.st = 'gone'; HS.raid = null; RUN(12);
  HS.dayN = hTownDay() - 1; RUN(12); const now = LOOK(); HS.dayN = hTownDay() - 1; RUN(12); return { inRaid, now, again: LOOK().line === now.line, said: LINES.filter(s => /further up and down the country/.test(s)), out: LINES.filter(s => /stand further out/.test(s)) }; })()""")
now = r['now']
t.check('a dawn in the middle of a raid leaves it so', r['inRaid'] == [True, 1, 0], r['inRaid'])
t.check('the next quiet dawn gives it the new land, and its walls stand round it; said once', now['deep'] == 1 and now['runs'] > 2 and now['walls'][0] < was['walls'][0] and now['walls'][1] > was['walls'][1] and r['again'] and len(r['said']) == 1, r)
t.check('nothing that stands is outside them, and the worn ground and the paving are where they were', now['out'] == [] and now['lots'] == was['lots'] and now['worn'] > 50 and now['lost'] == 0 and now['paved'] == was['paved'] > 0, [was, now])
line = t.js("(() => { HFREE.lt = -1; hClaimFix(); hBlocksBuild(); return hWallLine().key; })()"); t.step(2)
t.reload(); t.js(HELP)
r = t.js("({ deep: HS.deep, line: hWallLine().key, d: hearthSave().deep })")
t.check('the page loaded again, it is as it was left', r['deep'] == 1 and r['d'] == 1 and r['line'] == line, [r, line])

# ---------------- a pond, and the wall over it ----------------
r = t.js("""(() => { HS.lots = {}; HS.ruins = {}; HS.queue = []; hAssign(); AT(2, 1, 1); if (!(HC.ponds || []).length) { hOpenBack(); hHomePonds(); HC.lit = 'x'; HC.chunks.clear(); HC.things.clear(); LAY(); }   /* (a country from before has none: one is laid in it) */
  HSWIM.me = 1; const out = []; let shut = 0, holes = 0, posts = 0; for (const [f, tr] of [[2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [7, 1], [8, 1]]) { AT(f, tr, 1 + f % 3); const L = hWallLine(); let wet = 0;
    for (const r of L.h.concat(L.v, L.g)) for (const [a, b] of hWallWet(r)) { wet += b - a; for (let q = a + 4; q < b - 4; q += 4) { const at = r.y !== undefined ? [q, r.y] : [r.x, q], w = hFree(at[0], at[1], 5, 0); if (w && w.pal && !w.post) shut++; else if (Math.abs(at[1] - 184) > 20) holes++; } if (r.y !== undefined) posts += HWALL.posts.filter(p => p.y0 + 2 === r.y && p.px > a && p.px < b).length; } out.push([f, Math.round(wet)]); }
  HSWIM.me = 0; let left = 0; for (const p of HC.ponds) for (let y = p.y - 80; y < p.y + 80; y += 16) for (let x = p.x - 100; x < p.x + 100; x += 16) if (HC.k[hTileOf(x, y)] === HK.water && !hOnClaim(x, y)) left++; return { ponds: HC.ponds.length, out, shut, holes, posts, left }; })()""")
wet = [q for q in r['out'] if q[1] > 0]
t.check('a pond by the town (%d): at some level of the fire the wall runs across it on its arches, and nobody gets in through them, by a postern or swimming' % r['ponds'], r['ponds'] >= 1 and len(wet) >= 1 and r['shut'] > 0 and r['holes'] == 0 and r['posts'] == 0, r)
t.check('and at the last all of it lies inside the walls, and the bridge is gone', r['out'][-1][1] == 0 and r['left'] == 0, r)
if wet:
    t.js("((f) => { AT(f, 1, 2); const L = hWallLine(), r = L.h.find(r => hWallWet(r).length) || L.v.concat(L.g).find(r => hWallWet(r).length), [a, b] = hWallWet(r)[0], u = HU.cmd; u.x = u.px = r.y !== undefined ? (a + b) / 2 : r.x; u.y = u.py = (r.y !== undefined ? r.y : (a + b) / 2) + 70; TOWN.snap = 1; })(%d)" % wet[0][0]); t.step(6); t.shot('hearth_deep_bridge.png')
t.done()
