# Building where you like (game/16-hearth/47-freeform.js; its numbers in game/00-balance/1-balance.js).
# Checked here: the land the fire claims (wider with the fire and the town's tier, and in a town begun now deeper too, north
# and south of the road; the walls just outside it: its shape is deep_town.py's); room on it for every kind at the level that lets the town build it; why a building will not go
# somewhere (the hearth's square, the green beside it and the market place, past the land, too close to another, short of
# wood, on rock, water or bog; never on the road); the ghost under the pointer, its squares the kind's footprint; a building on wooded ground waits while the idle
# folk fell the trees under it, and the wood comes to the store; CLEAR TREES marks the trees it is dragged over, and the
# right button takes the marks off; a border brazier outside the land claims a ring of ground about it, and a wayfire is
# lit near the warden out in the country and mends whoever rests by it; the folk walk round a building, not through it;
# feet wear tracks and then paths into the ground, quicker underfoot, and grass grows back over them; a building raised
# wider needs the room beside it (and a building of the old street keeps the room it will grow into); a street lamp or a
# garden tree makes way for a building put down over it, and is back when it is taken down; and all of it written down
# and read back with the page.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

t = Town()
t.wooded()   # (trees to fell on the land, further down)
t.step(60); t.grow()
t.js("(() => { HS.nextRaid = 1e9; HS.come = 1e9; G.clock = .3; for (const r of HS.rivals) hTruce(r, 60); for (const r of HRES) HS.stock[r] = 600; G.says = []; G.sayCur = null; })()")
t.step(30)
# (the first spot of open land for a kind, as near a point as there is one: [foot x, foot y, trees to fell first], or null.
# fell: 1 only where there are trees on it, 0 only where there are none, null either way)
FIND = """(([kind, px, py, fell, most]) => { let best = null, bd = 1e9; for (let y = py - (most || 160); y <= py + (most || 160); y += 6) for (let x = px - (most || 300); x <= px + (most || 300); x += 6) {
  const g = hGridAt(kind, x, y, 5), d = Math.hypot(g[0] - px, g[1] - py); if (d >= bd || hFreeWhy(kind, g[0], g[1], { seed: 5 })) continue; const n = HFREE.chk.fell.length;
  if (fell >= 1 && n < fell || fell === 0 && n) continue;   /* (fell: so many trees under it at least, or none) */ best = [g[0], g[1], n]; bd = d; } return best; })"""

# ---------------- the land ----------------
o = t.js("""(() => { const B = BALANCE_CONFIG.build.land, at = (f, tr, deep) => { HS.fire = f; HS.tier = tr; HS.deep = deep; const A = hClaim(); return [A.rx, A.ry]; };   /* (deep 0: the land a town from before has) */
  const a = at(3, 1, 0), b = at(5, 1, 0), c = at(5, 3, 0), d = at(3, 1, 1), e = at(5, 1, 1); HS.fire = 3; HS.tier = 1; for (let i = 0; i < 3; i++) tick(); const A = hClaim(), far = k => Math.max(...A.bays.map(b => b[k]));
  return [a, b, c, [B.rx[3], B.ry[3], B.rx[5], B.ry[5], B.tier, B.deepest], [HWALL.n, HWALL.s], [A.cy - far('n') - 10, A.cy + far('s') + 10], hOnClaim(hMid() + A.rx - 4, A.cy), hOnClaim(hMid() + A.rx + 4, A.cy), d, e, [3, 5].map(f => 16 + 24 * B.deep.rows[f])]; })()""")
B = o[3]
t.check('the land of a town from before: as wide and deep as the fire says, wider and deeper with it, and wider again with each tier past a camp', o[0] == [B[0], B[1]] and o[1] == [B[2], B[3]] and o[2] == [B[2] + 2 * B[4][0], min(B[5], B[3] + 2 * B[4][1])], o)
t.check('a new town\'s: as wide, and it goes further north and south, no further than the fire says', o[8][0] == B[0] and o[9][0] == B[2] and B[1] < o[8][1] <= o[10][0] and o[8][1] < o[9][1] <= o[10][1], o[8:])
t.check('the walls stand just outside it, north and south; and its edge is where it says', o[4] == o[5] and o[6] and not o[7], o[4:8])
o = t.js("""(() => { const keep = { fire: HS.fire, tier: HS.tier, lots: HS.lots, ruins: HS.ruins }, out = []; HS.lots = {}; HS.ruins = {};
  for (const kind in HB) { const D = HB[kind]; if (!D.lv || D.row === 'g' || kind === 'campfire' || kind === 'brazier' || hWitWhy(kind)) continue; HS.fire = Math.max(1, D.fire | 0); HS.tier = 1; hClaimFix(); hBlocksBuild(); let n = 0;
    for (let y = 40; y <= 340 && n < 3; y += 8) for (let x = hMid() - 700; x <= hMid() + 700 && n < 3; x += 8) { const g = hGridAt(kind, x, y, 5); if (!hFreeWhy(kind, g[0], g[1], { seed: 5 })) n++; }
    out.push([kind, HS.fire, hFoot(kind, 1, 5).join('x'), n]); }
  Object.assign(HS, keep); hClaimFix(); hBlocksBuild(); return [out.length, out.filter(q => q[3] < 3)]; })()""")
t.check('every kind in BUILD has room on the land at the level the fire must reach for it, with nothing else built', o[0] >= 20 and o[1] == [], o)

# ---------------- why not here ----------------
o = t.js("""(() => { const m = hMid(), A = hClaim(), w = (k, x, y) => hFreeWhy(k, x, y, { seed: 5 }), on = [];
  for (let y = 168; y <= 200; y += 2) for (let x = m - 200; x <= m + 200; x += 10) { const g = hGridAt('house', x, y, 5), f = hFoot('house', 1, 5)[1] * 24; if (g[1] > 168 && g[1] - f < 200) on.push([x - m, y]); }
  return [w('house', m, 168), w('house', m + A.rx + 120, 150), w('house', m + 150, 190), on.length]; })()""")
t.check("not on the hearth's square, not past the land, not on the road; and the grid never puts it on the road, whichever side is pointed at", o[0] == "the hearth's square is kept clear" and o[1].startswith('outside the land') and o[2] == 'the road is kept clear' and o[3] == 0, o)
o = t.js("(() => { const m = hMid(), w = (x, y) => hFreeWhy('house', x, y, { seed: 5 }); return [w(m + 76, 168), w(m + 24, 248)]; })()")
t.check("nor on the green beside the hearth (its benches and the belfry: the square's own ground), nor on the market place over the road", o == ["the hearth's square is kept clear", 'the market place is kept clear'], o)
g = t.js(FIND + "(['house', hMid() + 140, 240, 0])")
o = t.js("""(([x, y]) => { const w = () => hFreeWhy('house', x, y, { seed: 5 }), o = hTileOf(x, y - 20), k0 = HC.k[o], r = [w()];
  for (const k of [HK.rock, HK.water, HK.marsh]) { HC.k[o] = k; r.push(w()); } HC.k[o] = k0; const s0 = HS.stock.wood; HS.stock.wood = 0; r.push(w()); HS.stock.wood = s0; r.push(w()); return r; })(%s)""" % json.dumps(g[:2]))
t.check('open land takes it; rock, water and bog under it do not; nor being short of wood', o == ['', 'too steep: rock', 'water', 'too wet: bog', 'not enough wood', ''], [g, o])
o = t.js("""(([x, y]) => { const w0 = HS.stock.wood, k = hBuildAt('house', x, y, 5), L = HS.lots[k], near = hFreeWhy('house', x + 24, y, { seed: 5 }), side = hFreeWhy('house', x + 48, y, { seed: 5 });
  return [k, L && [L.k, L.x, L.y, L.lv, L.up], HS.queue.includes(k), w0 - HS.stock.wood, HB.house.lv[0].c[0], near, side]; })(%s)""" % json.dumps(g[:2]))
K1 = o[0]
t.check('put down on open land: a new lot of its own, just where it was put, paid for and waiting for builders', isinstance(K1, str) and K1[0] == 'b' and o[1] == ['house', g[0], g[1], 0, 1] and o[2] and o[3] == o[4], o)
t.check('and nothing else may stand on its ground, though the next square over is free; and what is there is called what its own card calls it', o[5] == 'too close to the hide tent' and o[6] == '', o[5:])

# ---------------- the ghost ----------------
t.js("(() => { const u = HU.cmd; u.x = u.px = hMid() + 160; u.y = u.py = 186; TOWN.snap = 1; for (let i = 0; i < 30; i++) tick(); render(1); render(1); hPlaceStart('farm', false); })()")
# (the ghost snaps to the nearest good spot within two cells (2.7): over the hearth's square it steps off it)
xy = t.js("(([x, y]) => [Math.round((x - TOWN.vl) * TOWN.z), Math.round((y - TOWN.vt) * TOWN.z)])([hMid(), 160])")
t.pg.mouse.move(xy[0], xy[1]); t.js("render(1); render(1)")
o = t.js("(() => { const g = hPlaceGhost(), b = g.chk.box, q = BALANCE_CONFIG.build.kept.square, m = hMid(); return [g.why, b[2] - b[0], b[3] - b[1], TOWN.tip && TOWN.tip[0][0], !hBoxHit(b, [m + q[0], q[1], m + q[2], q[3]])]; })()")
t.check('a field in hand: its ghost on the ground under the pointer, three squares by two; over the square it steps to the nearest ground that takes it (2.7)', o[0] == '' and o[1] == 72 and o[2] == 48 and o[3] == 'PUT IT HERE' and o[4], o)
o = t.js("(() => { const k = {}; for (const r in HS.stock) { k[r] = HS.stock[r]; HS.stock[r] = 0; } for (let i = 0; i < 20; i++) tick(); render(1); render(1); const g = hPlaceGhost(), out = [g.why, TOWN.tip && TOWN.tip[0][0]]; Object.assign(HS.stock, k); return out; })()")
t.check('and where nothing takes it, whichever way it steps (here: short of everything), it is red and the tip says why', o[0].startswith('not enough') and o[1] == 'NOT HERE', o)
t.js("TOWN.place = null")

# ---------------- felling, then building ----------------
# (more hands come to the town, with no trade yet: the idle are the ones who fell)
o = t.js("(() => { hRaze('%s'); for (let i = 0; i < 5; i++) hFolkCome(); G.clock = .3; return [!!HS.lots['%s'], HS.queue.length]; })()" % (K1, K1))
t.until("HS.folk.every(f => f.st !== 'come')", 6000, 20)
# (no feast either: the town grown above has gone up a tier, and the tier's feast keeps the idle round the fire, not at the trees)
t.js("G.clock = .3; HVIL.fest = 0")
# (four trees at least: the wood stands back from the road now (BALANCE_CONFIG.space.edge), and one or two would be down
# by the warden's own hand before anyone came with an axe)
g = t.js(FIND + "(['house', hMid() - 160, 240, 4, 200])")
o = t.js("""(([x, y]) => { const k = hBuildAt('house', x, y, 5), tiles = HFREE.chk.fell.slice(), marks = HS.fell.filter(e => e[1] === k).length; return [k, tiles, marks, hFellWait(k)]; })(%s)""" % json.dumps(g[:2]))
K2, tiles = o[0], o[1]
t.check('on wooded ground: the trees under it (and just in front of it) are marked to come down first, and it waits for them', isinstance(K2, str) and len(tiles) > 0 and o[2] == len(tiles) and o[3], o)
o = t.js("""(([k, tiles]) => { const L = HS.lots[k]; let n = 0, rose = 0, chop = 0, axes = 0; HS.stock.wood = 100;
  while (hFellWait(k) && n < 20000) { tick(); n++; if (L.b > 0) rose = 1; if (HS.folk.some(f => f.act === 'chop')) chop++; axes = Math.max(axes, HS.folk.filter(f => f.tool === 'flint_axe' && f.fellT === TOWN.t).length); }
  const felled = tiles.every(o => HC.k[o] === HK.grass && HFREE.cut.has(o)); let m = 0; while (L.lv < 1 && m < 30000) { tick(); m++; }
  return [n, rose, chop > 0, axes, felled, L.lv, m]; })(%s)""" % json.dumps([K2, tiles]))
t.check('the idle folk take axes to the marked trees, and the walls do not rise until they are down', o[0] < 20000 and not o[1] and o[2] and 1 <= o[3] <= 3, o)
t.check('the trees felled are grass and stumps from then on; and then it is built', o[4] and o[5] >= 1 and o[6] < 30000, o)
o = t.js("""(() => { HS.stock.wood = 10; const C = HC; let o = -1; for (let q = 0; q < C.k.length && o < 0; q++) if (C.k[q] === HK.wood && hOnClaim(hTileX(q), hTileY(q)) && !HFREE.fell.has(q)) o = q;
  const w0 = HS.stock.wood; hCutTile(o, true); return [o >= 0, HS.stock.wood - w0, BALANCE_CONFIG.build.clear.wood, C.k[o] === HK.grass]; })()""")
t.check('a tree felled brings its wood to the store', o[0] and o[1] == o[2] and o[3], o)

# ---------------- CLEAR TREES ----------------
# (the tree with the most trees about it, three deep and five along, the way the drag goes: one at the wood's edge has fewer
# under the brush, whatever the land. The wood by a town is thinner than it was: some lands have no stand of fifteen.
# The warden stands below the trees, but never so far down the land as to be no longer at home: nothing is laid out from
# there, 35-ledger.js hPlaceHome, and a stand at the land's south edge would leave the tool out of hand)
o = t.js("""(() => { const C = HC, u = HU.cmd; let o = -1, best = 1e9, most = 0;
  const thick = q => { const i = q % C.tw, j = (q / C.tw) | 0; let n = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 3; a++) { const k = (j + b) * C.tw + i + a; if (C.k[k] === HK.wood && !HFREE.fell.has(k) && hOnClaim(hTileX(k), hTileY(k), 8)) n++; } return n; };
  for (let q = 0; q < C.k.length; q++) { if (C.k[q] !== HK.wood || HFREE.fell.has(q)) continue; const x = hTileX(q), y = hTileY(q);
    if (!hOnClaim(x, y) || !hOnClaim(x + 40, y) || C.k[hTileOf(x + 32, y)] !== HK.wood) continue; const n = thick(q), d = Math.abs(x - hMid() - 200) + Math.abs(y - 100); if (n > most || n === most && d < best) { most = n; best = d; o = q; } }
  const x = hTileX(o), y = hTileY(o); u.x = u.px = x; u.y = u.py = Math.min(y + 60, 184 + 140); TOWN.snap = 1; for (let i = 0; i < 30; i++) tick(); render(1); render(1); hPlaceStart('clear', false);
  return [x, y, Math.round((x - TOWN.vl) * TOWN.z), Math.round((y - TOWN.vt) * TOWN.z), HS.fell.filter(e => !e[1]).length, most]; })()""")
n0 = o[4]
t.pg.mouse.move(o[2], o[3]); t.js("render(1)"); t.pg.mouse.down()
for i in range(1, 7):
    t.pg.mouse.move(o[2] + i * 11, o[3]); t.js("render(1)")
t.pg.mouse.up(); t.js("render(1)")
r = t.js("[HS.fell.filter(e => !e[1]).length, TOWN.place && TOWN.place.k, TOWN.tip && TOWN.tip[0][0]]")
# (6.9: the view holds still under the drag now, so the press goes exactly where it was aimed: 66 pixels of the screen
# are 33 of the world, three trees across and the rows about them, ten or so in a thick stand: half of what stands there
# at the least. It asked for 12 when the view still slid
# under the pointer, and the drag ran on, down and left, over trees it was not aimed at)
t.check('CLEAR TREES: pressed and dragged over the trees on the land, it marks them for felling', o[5] >= 6 and r[0] - n0 >= o[5] // 2 and r[1] == 'clear' and r[2] == 'CLEAR TREES', [n0, r, 'of %d about' % o[5]])
t.pg.mouse.click(o[2], o[3], button='right'); t.js("render(1)")
r2 = t.js("[HS.fell.filter(e => !e[1]).length, TOWN.place && TOWN.place.k, hClearAt(hMid() + hClaim().rx + 200, 150)]")
t.check('the right button takes the marks off where it is pressed; trees off the land are not marked', r2[0] < r[0] and r2[1] == 'clear' and r2[2] == 0, [r, r2])
t.key('Escape'); t.step(2)

# ---------------- the frontier: a border brazier and a wayfire ----------------
o = t.js("""(() => { for (const r of HRES) HS.stock[r] = 600; const A = hClaim(), m = hMid(), B = BALANCE_CONFIG.build.brazier; HS.fire = 1; const a = hKindWhy('brazier'); HS.fire = 3; const b = hKindWhy('brazier');
  let near = null, far = ''; for (let x = m + A.rx; x < m + A.rx + 160 && !near; x += 8) for (let y = 60; y < 320 && !near; y += 8) { const g = hGridAt('brazier', x, y, 5); const gap = hClaimGap(g[0], g[1]); if (gap > 20 && gap < B.reach && !hFreeWhy('brazier', g[0], g[1], { seed: 5 })) near = g; }
  far = hFreeWhy('brazier', m + A.rx + B.reach + 60, 120, { seed: 5 }); return [a, b, near, far, B.most[3]]; })()""")
t.check('a border brazier: not before a campfire; then out past the land (but within reach of it), and not far past it', o[0].startswith('needs a') and o[1] == '' and o[2] is not None and o[3].startswith('too far past the land'), o)
o = t.js("""(([x, y]) => { const before = [hOnClaim(x + 70, y - 3), hClaim().rings.length]; const k = hBuildAt('brazier', x, y, 5), L = HS.lots[k]; let n = 0; while (L && L.lv < 1 && n < 30000) { tick(); n++; } tick();
  const A = hClaim(); const after = [hOnClaim(x + 70, y - 3), A.rings.length, k]; HS.fire = 0; const cold = hClaim().rings.length; HS.fire = 3; return [before, after, n, cold]; })(%s)""" % json.dumps(o[2]))
t.check('once it is built and lit it claims a ring of ground about it, while the hearth burns', o[0] == [False, 0] and o[1][0] and o[1][1] == 1 and o[3] == 0, o)
# (far from home, at the first of a few places that has room for a fire near it: each world's country is its own)
o = t.js("""(() => { const u = HU.cmd, m = hMid(); let can = null, g = null, far = null;
  for (const [dx, y] of [[1500, 186], [-1500, 186], [1100, 186], [-1100, 186], [1500, 460], [-1500, 460], [1500, -140], [-1500, -140]]) {
    u.x = u.px = m + dx; u.y = u.py = y; for (let i = 0; i < 20; i++) tick(); can = [hPlaceCan('campfire'), hPlaceCan('house')];
    for (let r = 30; r < 150 && !g; r += 10) for (let a = 0; a < 6.28 && !g; a += .4) { const q = hGridAt('campfire', u.x + Math.cos(a) * r, u.y + Math.sin(a) * r, 5); if (!hFreeWhy('campfire', q[0], q[1], { seed: 5 })) g = q; }
    far = hFreeWhy('campfire', u.x + 400, u.y, { seed: 5 }); if (g) break; }
  return [can, g, far]; })()""")
t.check('a wayfire: out in the country, near where the warden stands (and not far off); nothing else is laid out away from home', o[0] == [True, False] and o[1] is not None and o[2].startswith('too far from you'), o)
o = t.js("""(([x, y]) => { const k = hBuildAt('campfire', x, y, 5), L = HS.lots[k]; L.lv = 1; L.up = 0; HS.queue.splice(HS.queue.indexOf(k), 1); const u = HU.cmd;
  // (the fire's own mending alone, ten times over: out here the wild may bite, and a body mends a little anyway)
  const gain = (px, py) => { u.x = u.px = px; u.y = u.py = py; u.hp = u.maxhp - 60; const h0 = u.hp; for (let i = 0; i < 600; i++) { TOWN.t++; hFreeTick(); } return u.hp - h0; };
  const away = gain(x + 160, y), by = gain(x + 12, y); return [k, away, by, BALANCE_CONFIG.build.wayfire.heal]; })(%s)""" % json.dumps(o[1]))
t.check('whoever rests by a lit wayfire mends by it, and not away from it', isinstance(o[0], str) and o[1] == 0 and abs(o[2] - 10 * o[3]) < .01, o)
# (out there it is drawn like anything of the town's, with its light, though the town itself is nowhere in view)
o = t.js("""(k => { const u = HU.cmd, [x, y] = hLotAt(k), f0 = hLotList, got = {}; u.x = u.px = x + 26; u.y = u.py = y + 14; TOWN.snap = 1; hCamTick(); render(1); hCamTick();
  window.hLotList = function (list, lights, shine, key) { const a = list.length, b = lights.length, r = f0.apply(this, arguments), g = got[key] || (got[key] = [0, 0, 0]); g[0]++; g[1] += list.length - a; g[2] += lights.length - b; return r; }; render(1); window.hLotList = f0;
  return [got[k] || null, Object.keys(got).length, Math.abs(x - hMid()) | 0]; })(%s)""" % json.dumps(o[0]))
t.check('a wayfire out in the country is drawn, once, with its light, and nothing of the town far off is', o[0] is not None and o[0][0] == 1 and o[0][1] > 0 and o[0][2] > 0 and o[1] == 1, o)
t.js("(() => { const u = HU.cmd; u.x = u.px = hMid() + 160; u.y = u.py = 186; u.hp = u.maxhp; TOWN.snap = 1; for (let i = 0; i < 20; i++) tick(); })()")

# ---------------- walking round, and worn ground ----------------
o = t.js("""(k => { const L = HS.lots[k], b = HC.blocks.find(q => q.lot === k); if (!b) return null; const e = { x: L.x + 2, y: b.y0 - 8, tx: L.x - 2, ty: b.y1 + 10, seed: 3, ph: 0, face: 1 };
  let n = 0, r = false, inside = 0, R = null; while (n < 900 && r !== true) { HFREE.rt = 5; r = hRoute(e, 1); if (!R && e.rt) R = e.rt; n++; if (e.x > b.x0 && e.x < b.x1 && e.y > b.y0 && e.y < b.y1) inside++; }
  const s = { x: L.x - 90, y: L.y + 30, tx: L.x + 90, ty: L.y + 30, seed: 3, ph: 0, face: 1 }; HFREE.rt = 5; const open = hWalkLine(s.x, s.y, s.tx, s.ty, true, 0); hRoute(s, 1);
  return [r, n, inside, !!(R && R.p), open, open ? !!(s.rt && !s.rt.p) : null]; })('%s')""" % K2)
t.check('a walker from behind a building to in front of it goes round it, not through it; where the way is open, straight', o and o[0] is True and o[2] == 0 and o[3] and (o[4] is False or o[5]), o)
o = t.js("""(k => { const L = HS.lots[k], P = BALANCE_CONFIG.paths; let o = -1; for (let dx = 60; dx < 400 && o < 0; dx += 16) for (const sd of [1, -1]) { const q = hTileOf(L.x + sd * dx, 216); if (o < 0 && HC.k[q] === HK.grass && hWearQ(q) >= 0 && hWalkLine(hTileX(q), hTileY(q), hTileX(q) + 60, hTileY(q), true, 0)) o = q; }
  const q = hWearQ(o); HFREE.wear[q] = 0; hWearLvSet(q); const lv = [hWearLv(o)]; for (let i = 0; i < P.faint; i++) hWearAdd(o); lv.push(hWearLv(o)); for (let i = P.faint; i < P.worn; i++) hWearAdd(o); lv.push(hWearLv(o));
  const step = () => { const e = { x: hTileX(o), y: hTileY(o), tx: hTileX(o) + 60, ty: hTileY(o), seed: 0, ph: 0, face: 1, wo: o }; HFREE.rt = 5; hRoute(e, 1); return Math.round((e.x - hTileX(o)) * 1000) / 1000; };
  const fast = step(); HFREE.wear[q] = 0; hWearLvSet(q); const slow = step(); HFREE.wear[q] = 40; hWearLvSet(q); return [o, lv, HFREE.ck[o], P.cost[2], fast, slow, P.speed[2]]; })('%s')""" % K2)
WT = o[0]
t.check('ground walked over wears: a track, then a path; the way-finder holds a path cheaper, and feet are quicker on it', o[1] == [0, 1, 2] and abs(o[2] - o[3]) < 1e-6 and abs(o[4] - o[6]) < 1e-3 and abs(o[5] - 1) < 1e-3, o)
o = t.js("""(() => { const P = BALANCE_CONFIG.paths; let q = -1; for (let j = 0; j < HFREE.wh && q < 0; j++) { const o = (HFREE.wj0 + j) * HC.tw + HFREE.wi0 + 2; if (HC.k[o] === HK.wood) q = j * HFREE.ww + 2; }
  HFREE.wear[q] = 30; let n = 0; while (n < P.fadeEvery * 2 + 2) { tick(); n++; } let worn = 0; for (let i = 0; i < HFREE.wear.length; i++) if (HFREE.wear[i] >= P.faint) worn++;
  return [q >= 0, HFREE.wear[q], 30 * P.fade * P.fade, worn]; })()""")
t.check("grass grows back over worn ground no one walks; and the town's own feet have worn tracks of their own", o[0] and o[1] < 30 and abs(o[1] - o[2]) < .2 and o[3] > 3, o)
# (how it looks: a track walked slantwise is one track, not a row of blots; it keeps to its own tiles, and is gone when it
# has grown over. Of the 180 pixels where six tiles meet corner to corner, over sixty places: 7 to 52 for a track, 100 to
# 153 for a path)
o = t.js("""(() => { const P = BALANCE_CONFIG.paths, W = HFREE.wear, ww = HFREE.ww, N = 6, T = q => (HFREE.wj0 + ((q / ww) | 0)) * HC.tw + HFREE.wi0 + q % ww;
  let q = -1; for (let j = 2; j < HFREE.wh - N - 2 && q < 0; j++) for (let i = 2; i < ww - N - 2 && q < 0; i++) { let ok = 1; for (let b = -2; b < N + 2 && ok; b++) for (let a = -2; a < N + 2 && ok; a++) { const k = (j + b) * ww + i + a; if (W[k] || HFREE.wk[k] || (HC.tk && HC.tk[T(k)])) ok = 0; } if (ok) q = j * ww + i; }
  if (q < 0) return null; const n = (x, y, w, h) => { const d = HFREE.wg.getImageData(x, y, w, h).data; let c = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) c++; return c; }, X = (q % ww) * 16, Y = ((q / ww) | 0) * 16;
  const out = {}; for (const [k, v] of [['track', P.faint], ['path', P.worn]]) { for (let i = 0; i < N; i++) { W[q + i * (ww + 1)] = v; hWearLvSet(q + i * (ww + 1)); } let s = 0; for (let i = 1; i < N; i++) s += n(X + 16 * i - 3, Y + 16 * i - 3, 6, 6); out[k] = [s, n(X + 24, Y, 72, 6), n(X, Y, 16 * N, 16 * N)]; }
  for (let i = 0; i < N; i++) { W[q + i * (ww + 1)] = 0; hWearLvSet(q + i * (ww + 1)); } out.gone = n(X - 16, Y - 16, 16 * N + 32, 16 * N + 32); return out; })()""")
t.check('... and it looks like one: worn slantwise over six tiles it runs on from each to the next, a path more plainly than a track, with nothing on the grass beside it; grown over, there is nothing left of it', o and o['track'][0] > 0 and o['path'][0] >= 80 and o['path'][0] > 1.5 * o['track'][0] and o['track'][1] == o['path'][1] == 0 and o['path'][2] > o['track'][2] > 100 and o['gone'] == 0, o)

# ---------------- room to grow ----------------
o = t.js("""(() => { const w = [hFoot('house', 3, 5)[0], hFoot('house', 4, 5)[0]], f = (x, y) => !hFreeWhy('house', x, y, { seed: 5 }); let g = null;
  for (let y = 200; y < 320 && !g; y += 6) for (let x = hMid() - 300; x < hMid() + 300 && !g; x += 6) { const q = hGridAt('house', x, y, 5); if (f(q[0], q[1]) && f(q[0] + 48, q[1])) g = q; }
  const a = hBuildAt('house', g[0], g[1], 5), L = HS.lots[a]; L.lv = 3; L.up = 0; HS.queue = HS.queue.filter(q => q !== a); for (const e of HS.fell) if (e[1] === a) e[1] = 0; hFellWaitSet();
  const b = hBuildAt('house', g[0] + 48, g[1], 5); HS.fire = 5; const blocked = hUpgradeWhy(a); hRaze(b); const free = hUpgradeWhy(a); HS.fire = 3; return [w, a, b, blocked, free]; })()""")
t.check('a building raised wider needs the room beside it: with another there it cannot be, and with that gone it can', o[0] == [2, 3] and o[1] and o[2] and o[3] == 'no room to grow: the hide tent is in the way' and o[4] == '', o)
o = t.js("""(() => { const m = hMid(), b = hLotBox('-1n'), now = hFoot('house', 2, 5)[0] * 24; return [hGrowWhy('-1n'), b[2] - b[0], now, hFreeWhy('lamp', b[0], HPLAN.n, { seed: 5 })]; })()""")
t.check('a building of the old street keeps the room it will grow into, and asks for no more', o[0] == '' and o[1] > o[2] and o[3].startswith('too close to the'), o)

# ---------------- what stood there makes way ----------------
# (at a beacon, when the near side of the street has its lamps too: a garden tree or a street lamp with room for a house
# over it; the house put down there, and then taken down again. The fire and the trees marked are as they were after)
o = t.js("""(() => { for (const r of HRES) HS.stock[r] = 600; const f0 = HS.fire, fell0 = JSON.parse(JSON.stringify(HS.fell)), set0 = [...HFREE.fell];
  HS.fire = Math.max(4, f0); hClaimFix(); hBlocksBuild();
  const items = () => [...hVilProps().filter(p => p.k === 'tree').map(p => ['tree', p.x, p.y]), ...hVilLamps().map(l => ['lamp', l.x, l.y])];
  const has = q => items().some(p => p[0] === q[0] && p[1] === q[1] && p[2] === q[2]); let hit = null, r;
  for (const q of items()) for (const dy of [-40, -20, 0, 20, 40]) for (const dx of [-24, 0, 24]) { if (hit) break;
    const g = hGridAt('house', q[1] + dx, q[2] + dy, 5); if (hFreeWhy('house', g[0], g[1], { seed: 5 })) continue;
    const b = HFREE.chk.box; if (q[1] > b[0] && q[1] < b[2] && q[2] > b[1] && q[2] <= b[3]) hit = { q, g }; }
  if (!hit) r = [null, items().length];
  else { const n0 = items().length, key = hBuildAt('house', hit.g[0], hit.g[1], 5); hBlocksBuild(); const gone = !has(hit.q), n1 = items().length;
    hRaze(key); hBlocksBuild(); r = [hit.q, n0, key, gone, n1, has(hit.q), items().length]; }
  HS.fire = f0; HS.fell = fell0; HFREE.fell.clear(); for (const q of set0) HFREE.fell.add(q); hFellWaitSet(); hClaimFix(); hBlocksBuild(); return r; })()""")
t.check('a garden tree or a street lamp makes way for a building put down over it, and is back once the building is taken down', o[0] is not None and isinstance(o[2], str) and o[3] and o[4] < o[1] and o[5] and o[6] == o[1], o)

# ---------------- written down and read back ----------------
before = t.js("""(() => { const C = HC; let o = -1; for (let q = 0; q < C.k.length && o < 0; q++) if (C.k[q] === HK.wood && hOnClaim(hTileX(q), hTileY(q)) && hOnClaim(hTileX(q) + 32, hTileY(q)) && !HFREE.fell.has(q)) o = q;
  hClearAt(hTileX(o), hTileY(o)); const pos = Object.keys(HS.lots).filter(k => HS.lots[k].x !== undefined).sort().map(k => [k, HS.lots[k].k, HS.lots[k].x, HS.lots[k].y]);
  const cut = HS.cut.slice(0, 3).map(r => hTo(r)); saveWorld(1);
  return { pos, cut, marks: HS.fell.length, wear: hWearLv(%d), lid: HS.lid, land: hClaim().rings.length }; })()""" % WT)
t.pg.wait_for_timeout(1500); t.reload(); t.step(3)
after = t.js("""((cut) => { const pos = Object.keys(HS.lots).filter(k => HS.lots[k].x !== undefined).sort().map(k => [k, HS.lots[k].k, HS.lots[k].x, HS.lots[k].y]);
  return { pos, cut: cut.map(o => HC.k[o] === HK.grass && HFREE.cut.has(o)), marks: HS.fell.length, wear: hWearLv(%d), lid: HS.lid, land: hClaim().rings.length }; })(%s)""" % (WT, json.dumps(before['cut'])))
t.check('read back with the page: every building where it was put, the felled ground still felled, the marks, the paths and the claimed ground', after['pos'] == before['pos'] and all(after['cut']) and len(after['cut']) == 3 and after['marks'] == before['marks'] and after['wear'] == before['wear'] == 2 and after['land'] == before['land'] == 1, [before, after])
o = t.js("""(lid => { for (const r of HRES) HS.stock[r] = 600; let g = null; for (let y = 200; y < 300 && !g; y += 6) for (let x = hMid() - 280; x < hMid() + 280 && !g; x += 6) { const q = hGridAt('lamp', x, y, 5); if (!hFreeWhy('lamp', q[0], q[1], { seed: 5 })) g = q; }
  const k = g && hBuildAt('lamp', g[0], g[1], 5); return [k, 'b' + (lid + 1)]; })(%d)""" % before['lid'])
t.check('and the next building put down has a name of its own', o[0] == o[1], o)
t.js("(() => { G.clock = .35; const u = HU.cmd; u.x = u.px = hMid() - 120; u.y = u.py = 190; TOWN.snap = 1; for (let i = 0; i < 30; i++) tick(); hPlaceStart('house', false); render(1); })()")
xy = t.js("(([x, y]) => [Math.round((x - TOWN.vl) * TOWN.z), Math.round((y - TOWN.vt) * TOWN.z)])([hMid() - 150, 236])")
t.pg.mouse.move(xy[0], xy[1]); t.js("render(1); render(1)"); t.shot('hearth_freeform.png')
t.done()
