# No building stands in a wall (game/16-hearth/47-land.js hWallFix, hWallLay, hWallOn; 47-freeform.js hSpotWhy; 7-raids.js
# hGateX, hWallQ, hWallBlocks; 14-view.js; 25-village.js the belfry; 96-throne.js hKingHallClear; BALANCE_CONFIG.build.wall).
# In a town with the land it had before the land grew north and south: four straight walls, of which a whole side gives way.
# (Walls that go in steps, of which only a stretch does: deep_town.py.)
# Checked here:
#   an ordinary town   nothing stands across the edge of the land: at every level of the fire and four of the town's tiers
#                      the four lines are where the land alone puts them, and no ground the land gives is refused for a wall
#   the great hall     it stands past the east wall in a brazier's ring, and the fire is raised: that side goes up past it,
#                      its gate, its end lamp and its squad's post with it, and the other three stay. The hall taken down, or
#                      the land grown past it, the side stands where it always would
#   no wall yet        the first gate of all goes up past a hall that stands across the edge
#   a hair off         a home four pixels off a side has it go up past it (a gate's tower would stand in its roof); a lantern not
#   raised wider       a hall by the wall is raised though it grows into it: the wall moves over. Not past the end of the old
#                      road's straight: there its card says the wall is in the way
#   put down           a home nearer than eight pixels to a side, or ten to the north or the south run, is refused in the
#                      words there always were, on either side of the wall; further off it goes. A lantern goes as near as ever
#   a row              homes side by side across the line are passed as one, whichever was built first, on all four sides; a
#                      fence is not: it runs up to the wall and on
#   the corner         a home on the corner of the ring: both of the walls that meet there go past it
#   the rest of it     the raiders' road keeps off the side that stands further out, and what lies between the walls is
#                      inside them; an old ruin under a wall is not drawn; the king's hall finds other ground when its own is
#                      taken; the belfry steps aside; the cookfire, the notice board, a stall and the fountain are not there
#                      while a building stands on their ground; the sanctuary's old brazier, cold or lit, is gone round
#   kept               the page loaded again, the walls stand where they stood
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

WALL = 'the wall is in the way'
LINES = "(() => { const m = hMid(), q = hWallQ(); return [Math.round(q[0] - m), q[1], Math.round(q[2] - m), q[3]]; })()"   # (west, north, east, south: across from the hearth, and down the screen)

t = Town()
t.step(60); t.grow(); t.strip(); t.step(60)
t.js("""(() => {
  HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; G.clock = .3;
  window.RUN = n => { for (let i = 0; i < n; i++) tick(); };
  window.LINES = () => """ + LINES + """;
  // where the land alone would have them
  window.PLAIN = () => { const A = hClaim(); return [-A.rx - 8, Math.round(A.cy - A.ry - 10), A.rx + 8, Math.round(A.cy + A.ry + 10)]; };
  // a town at that fire and tier, with walls of that level and nothing standing in it but these: [kind, level, across from the hearth, down the screen]
  // (their keys: b900, b901 and so on; the hall's is its own, HKEEP)
  window.SET = (fire, tier, lv, lots) => { const S = HS; S.fire = fire; S.tier = tier; S.fuel = 1; S.low = 0; S.queue = []; S.ruins = {}; S.fell = []; S.sanct.lit = 1; for (const r of HRES) S.stock[r] = 5000; for (const s of ['w', 'e']) S.gate[s] = { lv, hp: lv ? HGATE[lv].hp : 0 };
    S.lots = {}; lots.forEach(([k, l, x, y], i) => { S.lots[k === 'keep' ? HKEEP : 'b' + (900 + i)] = { k, lv: l, up: 0, b: 0, seed: 5, acc: 0, x: hMid() + x, y }; }); S.lid = 950; HFREE.lt = -1; hLandRoom(); if (!window.WILDS) HBAY.at = []; hAssign(); hClaimFix(); hCountryTown(); LEVELGROUND(); hBlocksBuild(); TOWN.bkey = hBlockKey(); return LINES(); };
  // the buildings a wall or a gate runs through, or stands nearer to than it may
  window.IN = () => Object.keys(HS.lots).filter(k => { const b = hLotBox(k); return !HB[HS.lots[k].k].run && (hWallOn(b, BALANCE_CONFIG.build.wall.small).length || HC.blocks.some(q => (q.pal || q.g) && hBoxHit(b, [q.x0, q.y0, q.x1, q.y1]))); });
  // why a kind cannot stand at a place, its price and its plan aside
  window.WHY = (k, x, y) => hFreeWhy(k, hMid() + x, y, { move: 'none', lv: 1, seed: 5 });
  // plain grass all about but for the street itself (a lane may leave it, 640 px out or further), and no old place or waystone near: only what the town has can be in the way
  // (WILDS: the last of all has the country's own places again, for they are there when the page is loaded: a side of the wall gives way only where that takes it nowhere near the middle of one)
  // (SET asks for it each time: the town laid out afresh brings back the lanes and the trees near it)
  window.LEVELGROUND = () => { const C = HC, m = hMid(); for (let y = -120; y < 500; y += 16) for (let x = -900; x < 900; x += 16) { const o = hTileOf(m + x, y); if (C.k[o] !== HK.road || y < 168 || y >= 200) C.k[o] = HK.grass; } };
  for (const f of ['hWildBlocks', 'hSanctBlocks', 'hWayBlocks']) window[f] = () => {};
  return 1; })()""")

# ---------------- an ordinary town ----------------
r = t.js("""(() => { const off = [], no = []; for (let f = 1; f <= 8; f++) for (const tr of [1, 2, 3, 5]) {
    SET(f, tr, f > 1 ? 1 : 0, []); const a = LINES(), b = PLAIN(), A = hClaim(); if (a.join() !== b.join()) off.push([f, tr, a, b]); if (f < 2) continue;
    for (const k of ['house', 'lumber', 'forge', 'keep']) for (let x = -A.rx; x <= A.rx; x += 24) for (let y = A.cy - A.ry; y <= A.cy + A.ry + 96; y += 24) {
      if (Math.abs(x) < A.rx - 100 && y > A.cy - A.ry + 110 && y < A.cy + A.ry - 20) continue; const at = hGridAt(k, hMid() + x, y, 5); if (WHY(k, at[0] - hMid(), at[1]) === 'the wall is in the way') no.push([f, tr, k, at[0] - hMid(), at[1]]); } }
  return [off, no.slice(0, 6)]; })()""")
t.check('with nothing across the edge of the land, the walls stand where the land puts them, at every fire and tier', r[0] == [], r[0][:3])
t.check('and nothing the land gives room to is refused for a wall', r[1] == [], r[1])

# ---------------- the great hall in the ring, and the fire raised ----------------
E5 = t.js("BALANCE_CONFIG.build.land.rx[5] + 8")   # (where the land has the east side at a high beacon)
HALL = "['keep', 2, %d, 168]" % (E5 + 24)          # (a great hall across that line)
r = t.js("""(() => { const a = SET(4, 1, 1, [%s]), b = hLotBox(HKEEP), by = b[2] - hMid() + BALANCE_CONFIG.build.wall.near[0], c = HU.cmd; c.x = c.px = hMid() + %d; c.y = c.py = 190; c.path = null; c.mx = null;
  HS.fire = 5; RUN(8); return { a, box: [b[0] - hMid(), b[2] - hMid()], by, now: LINES(), land: PLAIN(), in: IN(), gate: HC.gates[2].x0 + 3 - hMid(), lamp: hWorkLights().some(p => p[0] === hMid() + by - 8 && p[1] === HPLAN.n + 2), post: hPostFor(1)[0] - hMid(), at: HS.lots[HKEEP].x - hMid() }; })()""" % (HALL, E5 + 60))
t.check("a great hall in a brazier's ring, past the east wall; then the fire raised, and the land's edge runs through it", r['a'][2] < r['box'][0] and r['box'][0] < r['land'][2] < r['box'][1], r)
t.check('that side goes up past the hall, and the other three where they would have been', r['now'] == [r['land'][0], r['land'][1], r['by'], r['land'][3]], [r['now'], r['land'], r['by']])
t.check('no wall and no gate is in it; the gate, the end lamp and the squad\'s post have gone with the wall, and the hall has not moved', r['in'] == [] and r['gate'] == r['by'] and r['lamp'] and r['post'] == r['by'] - 38 and r['at'] == E5 + 24, r)
BY = r['by']
t.step(3); t.shot('hearth_overlap_hall.png')
t.js("SET(5, 1, 3, [%s])" % HALL); t.step(3); t.shot('hearth_overlap_gatehouse.png')
r = t.js("(() => { SET(5, 1, 1, [%s]); delete HS.lots[HKEEP]; RUN(8); const a = LINES(), p = PLAIN(), b = SET(7, 1, 1, [%s]); return [a, p, b, PLAIN()]; })()" % (HALL, HALL))
t.check('the hall taken down, the wall stands where it always would; and so it does once the land has grown past the hall', r[0] == r[1] and r[2] == r[3], r)
r = t.js("(() => { const a = SET(5, 1, 0, [%s]), n0 = HC.blocks.filter(b => b.pal).length, ok = hGateRaise(1); RUN(8); return [a, n0, ok, hWallLv(), LINES(), IN()]; })()" % HALL)
t.check('no wall yet, and the hall across the edge: the first gate goes up past it, and the palisade with it', r[0][2] == BY and r[1] == 0 and r[2] and r[3] == 1 and r[4] == r[0] and r[5] == [], r)

# ---------------- four pixels off a side ----------------
r = t.js("(() => { const x = SET(3, 1, 1, [])[2]; return [x, SET(3, 1, 1, [['house', 1, x + 28, 140]]), SET(3, 1, 1, [['lamp', 1, x + 16, 140]]), SET(3, 1, 1, [['house', 1, x + 32, 140]])].map(q => q.length ? q[2] : q); })()")
t.check('a home four pixels off a side has it go up past it; for a lantern as near, and a home at eight, the wall stays', r == [r[0], r[0] + 60, r[0], r[0]], r)

# ---------------- raised wider beside the wall ----------------
r = t.js("""(() => { const a = SET(5, 1, 1, [['keep', 1, %d, 168]]), w0 = hLotBox(HKEEP), why = hUpgradeWhy(HKEEP), ok = hUpgrade(HKEEP); RUN(8); const w1 = hLotBox(HKEEP); return { a, why, ok, wider: w1[2] - w0[2], by: w1[2] - hMid() + BALANCE_CONFIG.build.wall.near[0], now: LINES(), in: IN() }; })()""" % (E5 - 56))
t.check('a hall by the wall is raised though it grows into it, and the wall moves over', r['a'][2] == E5 and r['why'] == '' and r['ok'] and r['wider'] > 0 and r['now'][2] == r['by'] > E5 and r['in'] == [], r)
r = t.js("""(() => { const F = BALANCE_CONFIG.build.wall.far[0], a = SET(8, 1, 1, [['house', 1, F - 180, 248], ['house', 1, F - 132, 248], ['keep', 1, F - 56, 168]]); return [a[2], F, hGrowWhy(HKEEP)]; })()""")
t.check('but no further out than the old road runs straight: there the card says the wall is in the way', r[0] == r[1] and r[2] == WALL, r)

# ---------------- putting one down by a wall ----------------
r = t.js("""(() => { SET(3, 1, 1, [['brazier', 1, 470, 150]]); const e = LINES()[2]; return [[0, 4, 7, 8, 12].map(d => WHY('house', e + d + 24, 140)), [7, 8].map(d => WHY('house', e - d - 24, 140)), [2, 3].map(d => WHY('lamp', e + d + 12, 100))]; })()""")
t.check('a home nearer than eight pixels to the east wall is refused, outside it and inside; further off it goes', r[0] == [WALL, WALL, WALL, '', ''] and r[1] == [WALL, ''], r)
t.check('a lantern goes as near to it as it ever did', r[2] == [WALL, ''], r[2])
r = t.js("""(() => { SET(3, 1, 1, [['brazier', 1, 200, 420]]); const s = LINES()[3]; return [[0, 9, 10, 14].map(d => WHY('house', 120, s + d + 48)), [9, 10].map(d => WHY('house', 120, s - d))]; })()""")
t.check('and nearer than ten to the south wall, outside it and inside', r[0] == [WALL, WALL, '', ''] and r[1] == [WALL, ''], r)

# ---------------- a row of homes, in any order; a fence ----------------
r = t.js("""(() => { const R = [['house', 1, 500, 248], ['house', 1, 548, 248], ['house', 1, 596, 248], ['house', 1, -520, 100], ['forge', 1, -300, 360], ['tower', 1, 40, 30]], a = SET(5, 1, 1, R), i1 = IN(), b = SET(5, 1, 1, R.slice().reverse()), i2 = IN(), N = BALANCE_CONFIG.build.wall.near;
  return [a, b, i1, i2, [-544 - N[0], -18 - N[1], 620 + N[0], 360 + N[1]]]; })()""")
t.check('homes side by side across the line are passed as one, and all four sides give way, whichever was built first', r[0] == r[4] and r[1] == r[4] and r[2] == [] and r[3] == [], r)
r2 = t.js("""(() => { const m = hMid(), q = LINES(), K = hRaidKeepOff(), off = BALANCE_CONFIG.raid.road.off; return [Math.round(K.cx - K.rx - m) === q[0] + 8 - off, Math.round(K.cx + K.rx - m) === q[2] - 8 + off, hPostFor(0)[0] - m === q[0] + 38, hInWalls({ x: m + q[2] - 20, y: 184 }), hInWalls({ x: m + q[2] + 20, y: 184 })]; })()""")
t.check("the raiders' road keeps off the walls where they stand now, the west gate's squad stands at its gate, and what lies between the walls is inside them", r2 == [True, True, True, True, False], r2)
r = t.js("(() => { const a = SET(5, 1, 1, [['house', 1, %d, 378]]), p = PLAIN(); return [a, [p[0], p[1], %d, 388], IN()]; })()" % (E5, E5 + 32))
t.check('a home on the corner of the ring: both of the walls that meet there go past it', r[0] == r[1] and r[2] == [], r)
r = t.js("SET(5, 1, 1, [0, 1, 2, 3, 4].map(i => ['paling', 1, 456 + 24 * i, 120]))")
t.check('a fence runs up to the wall and on, and the wall does not move for it', r == t.js("PLAIN()"), r)

# ---------------- the old ruins, the king's hall, the belfry, the old brazier ----------------
r = t.js("""(() => { const n = lv => { SET(3, 1, lv, []); const c = () => { const L = []; hTownList(L, [], [], -1e9, 1e9); return L.length; }, a = c(); HS.ruins = { '5n': 3 }; const b = c(); HS.ruins = { '4n': 3 }; const d = c(); HS.ruins = {}; return [b - a, d - a]; }; return [n(0), n(1)]; })()""")
t.check('an old ruin where the wall runs is not drawn once the wall stands; the one beside it is', r == [[1, 1], [0, 1]], r)
r = t.js("""(() => { SET(5, 1, 1, [['house', 1, 300, 110]]); const far = hKingHallClear(), own = hKingPut('keep') && HS.lots[HKEEP].x === undefined; SET(5, 1, 1, [['house', 1, 36, 112]]); const near = hKingHallClear(), put = hKingPut('keep'), L = HS.lots[HKEEP];
  return [far, own, near, put, !!L && L.x !== undefined, !!L && !hBoxHit(hLotBox(HKEEP), hLotBox('b900'))]; })()""")
t.check("the king's hall goes up on its own ground behind the fire; with a home on that ground, somewhere else, clear of it", r == [True, True, False, True, True, True], r)
r = t.js("""(() => { const at = L => { SET(5, 1, 1, L); const p = hBelfry(); return [p.x - hMid(), p.y]; }; return [at([]), at([['house', 1, 84, 144]]), at([['house', 1, 84, 144], ['house', 1, -84, 144]])]; })()""")
t.check('the belfry stands east of the green; under a building there, west of it; and with one on each side, by the bench', r == [[74, 140], [-74, 140], [43, 139]], r)
# (the cookfire, the notice board, the stalls, the fountain, and the pot)
r = t.js("""(() => { const on = HS.realm.on; HS.realm.on = 1; const at = L => { SET(5, 1, 1, L); const P = hVilProps(); return ['cookfire', 'board', 'stall', 'fountain'].map(k => P.filter(p => p.k === k).length).concat(hPotAt() ? 1 : 0); };
  const out = [at([]), at([['house', 1, -84, 248], ['house', 1, 84, 248]]), at([['house', 1, 0, 248]]), at([['house', 1, 48, 248]])]; HS.realm.on = on; return out; })()""")
t.check('the cookfire, the notice board, a stall or the fountain is not there while a building stands on its ground', r == [[1, 1, 2, 1, 1], [0, 0, 2, 1, 0], [1, 1, 2, 0, 1], [1, 0, 1, 1, 1]], r)
r = t.js("""(() => { SET(3, 1, 1, []); const p = hSanctAt('oldfire'), b = PLAIN(); if (!p) return null; const x0 = p.x, y0 = p.y; p.x = hMid() + b[2]; p.y = 228; HS.sanct.lit = 0; hBlocksBuild(); const cold = LINES(); hSanctKindle(p); RUN(8); const lit = LINES(), n = Object.values(HS.lots).filter(L => L.k === 'brazier').length; p.x = x0; p.y = y0; return [b, cold, lit, n]; })()""")
t.check('the old brazier across the line is gone round while it is cold, and the wall stands still when it is lit', r is None or (r[1] == [r[0][0], r[0][1], r[0][2] + 20, r[0][3]] and r[2] == r[1] and r[3] == 1), r)

# ---------------- kept ----------------
a = t.js("(() => { window.WILDS = 1; HBAY.room = null; SET(5, 1, 1, [['house', 1, 500, 248], ['house', 1, 548, 248], ['keep', 2, -520, 168]]); return [LINES(), PLAIN()]; })()"); t.step(2)
t.reload()
b = t.js(LINES)
t.check('the page loaded again, the walls stand where they stood', b == a[0] and (a[0][0] < a[1][0] or a[0][2] > a[1][2]), [a, b])
t.done()
