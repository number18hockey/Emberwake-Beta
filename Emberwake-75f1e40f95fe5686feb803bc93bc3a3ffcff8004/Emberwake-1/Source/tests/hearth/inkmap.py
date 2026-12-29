# Black ink over every map (game/16-hearth/32-fog.js hInkFresh, hInkDraw, hPlaceKnown; its numbers in
# game/00-balance/1-balance.js: map.ink, and cam.fog.past). Checked here, a part at a time (each named on the command line
# runs alone; none named, all of them):
#   black    no tile of a square nobody has seen is anything but black, and over half of what has been seen is wholly clear
#   hidden   on the corner map, the map at each of its scales, the war table and THE ROAD: over ground nobody has seen the
#            picture is the same whatever lies under it, and over ground somebody has seen it is not
#   uneven   the edge of the home vale is no straight line, and what lies out there on its uneven rim is not given away
#   found    a place in a land you have only set foot in is on neither the map nor the table until its own ground has been
#            seen, and then it is, whether you have set foot in its land or not; one of yours is; scouts put a whole stretch
#            on the map; CARTOGRAPHY marks every place, and the land between them stays as black as it was
#   quick    nothing is painted while nothing new is seen; then one small patch; two far apart, two small patches
#   old      a world from before opens with all it had seen, its scouted stretches run out unevenly, once and not again
#   friends  what the town's scouts put on the map goes on a friend's too; and what a friend has seen goes home with their kit
# Takes a picture of each map.
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town
from sky import QUIET
PARTS = ['black', 'hidden', 'uneven', 'found', 'quick', 'old', 'friends']
want = [a for a in sys.argv[1:] if a in PARTS] or PARTS

# INKED(): [tiles of squares nobody has seen that are not wholly black, how much of what has been seen is wholly clear].
# SAME(P, box, roads): the picture as it is, and again with the land all one colour (and, for the map, no road or river in
# it), the clock standing still. Of the squares whose middles lie in the box: [nobody has seen, how many of those changed,
# somebody has seen, how many of those changed]. P: where a point of the world is, in the interface's pixels.
# MINI, BIG, BOARD, ROAD: SAME for each map. MARKED(id): is that place marked on the map, and can it be clicked on the table?
# PAINTS(f): the size, in squares, of each patch painted while f runs. SQUARES(): how many have been seen
INK = """(() => {
  window.INKED = () => { const F = HFOG; hInkFresh(); const W = F.cw * 4, H = F.ch * 4, a = HINK.g.getImageData(0, 0, W, H).data; let thin = 0, seen = 0, clear = 0;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const A = a[(j * W + i) * 4 + 3]; if (F.bits[(j >> 2) * F.cw + (i >> 2)]) { seen++; if (A < 4) clear++; } else if (A < 255) thin++; } return [thin, +(clear / seen).toFixed(3)]; };
  window.SAME = (P, box, roads) => { const now = performance.now, t0 = now.call(performance); performance.now = () => t0;
    const C = HC, F = HFOG, keep = hCountryMap, R = [C.roads, C.rivers, C.trails], s = cv.width / VS.uw, shot = () => { render(1); return ctx.getImageData(0, 0, cv.width, cv.height).data; }, A = shot(), m = mk(C.tw, C.th); let B;
    m[1].fillStyle = '#f0f'; m[1].fillRect(0, 0, C.tw, C.th);
    try { hCountryMap = () => m[0]; if (roads) { C.roads = []; C.rivers = []; C.trails = []; } B = shot(); } finally { hCountryMap = keep; [C.roads, C.rivers, C.trails] = R; performance.now = now; }
    const out = [0, 0, 0, 0];
    for (let j = 0; j < F.ch; j++) for (let i = 0; i < F.cw; i++) {
      const p = P(C.x0 + (i + .3) * 64, C.y0 + (j + .3) * 64), q = P(C.x0 + (i + .7) * 64, C.y0 + (j + .7) * 64); if (p[0] < box[0] + 1 || p[1] < box[1] + 1 || q[0] > box[0] + box[2] - 1 || q[1] > box[1] + box[3] - 1) continue;
      let n = 0; for (let y = Math.ceil(p[1] * s); y < q[1] * s; y++) for (let x = Math.ceil(p[0] * s); x < q[0] * s; x++) { const o = (y * cv.width + x) * 4; if (A[o] !== B[o] || A[o + 1] !== B[o + 1] || A[o + 2] !== B[o + 2]) n++; }
      const k = F.bits[j * F.cw + i] ? 2 : 0; out[k]++; if (n) out[k + 1]++;
    }
    return out; };
  window.MINI = () => { const f = hMiniDraw, C = HC, u = HU.cmd; let b = null; hMiniDraw = function (c, x, y, w, h) { b = [x, y, w, h]; return f.apply(this, arguments); }; try { render(1); } finally { hMiniDraw = f; }
    const sx = clamp(Math.round((u.x - C.x0) / 16 - b[2] / 2), 0, C.tw - b[2]), sy = clamp(Math.round((u.y - C.y0) / 16 - b[3] / 2), 0, C.th - b[3]); return SAME((x, y) => [b[0] + (x - C.x0) / 16 - sx, b[1] + (y - C.y0) / 16 - sy], b); };
  window.BIG = () => { render(1); const M = HMAP, V = M.view, C = HC, k = V[4], ox = V[0] + V[2] / 2 - (M.cx - C.x0) / 16 * k, oy = V[1] + V[3] / 2 - (M.cy - C.y0) / 16 * k; return SAME((x, y) => [ox + (x - C.x0) / 16 * k, oy + (y - C.y0) / 16 * k], V, 1); };
  window.BOARD = () => { render(1); const b = HITS.find(q => q.tag === 'btn:board'), C = HC, k = b.w / C.tw; return SAME((x, y) => [b.x + (x - C.x0) / 16 * k, b.y + (y - C.y0) / 16 * k], [b.x, b.y, b.w, b.h]); };
  window.ROAD = () => { const f = hWayTable, C = HC; let P = null; hWayTable = function (c, p) { P = p; return f.apply(this, arguments); }; try { render(1); } finally { hWayTable = f; }
    const a = P(C.x0, C.y0), z = P(C.x0 + C.W, C.y0 + C.H), k = (z[0] - a[0]) / C.tw; return SAME((x, y) => [a[0] + (x - C.x0) / 16 * k, a[1] + (y - C.y0) / 16 * k], [a[0], a[1], z[0] - a[0], z[1] - a[1]]); };
  window.MARKED = id => { const s = HC.sites[id], C = HC, M = HMAP; if (UI.open !== 'wartable') hMapToggle(); HWT.tab = 'map'; hMapLook(s.x, s.y); render(1); const V = M.view, k = V[4], X = V[0] + V[2] / 2 + (s.x - M.cx) / 16 * k, Y = V[1] + V[3] / 2 + (s.y - M.cy) / 16 * k;
    const p = hTablePick(100 + (s.x - C.x0) / 16, 100 + (s.y - C.y0) / 16, 100, 100, 1); return [M.marks.some(q => q.k === 'site' && Math.abs(q.x - X) < 2 && Math.abs(q.y - Y) < 2), !!p && p.site === id]; };
  window.PAINTS = f => { const g = hInkPaint, L = []; hInkPaint = function (a, b, c, d) { L.push((b - a + 1) * (d - c + 1)); return g.apply(this, arguments); }; try { f(); } finally { hInkPaint = g; } return L; };
  window.SQUARES = () => HFOG.bits.reduce((a, b) => a + b, 0);
  window.SCOUTED = R => hMissionResolve({ k: 'scout', site: -1, reg: R.id, who: [], pk: [], fk: { n: 'Ann' } });
  return 1; })()"""

t = None
if set(want) - {'friends'}:
    t = Town(quests=False)
    t.step(30); t.grow(); t.js(QUIET); t.js(INK); t.step(2)
    # (at the west end of the vale, so that the corner map has both kinds of ground in it)
    t.js("(() => { const H = HC.regs.find(R => R.home), u = HU.cmd; u.x = u.px = H.x + 40; u.y = u.py = 186; u.inv = 1e9; TOWN.snap = 1; render(1); return 1; })()")

if 'black' in want:
    r = t.js("INKED()")
    t.check('ground nobody has seen is wholly black, to its last tile; over half of what has been seen is wholly clear', r[0] == 0 and r[1] > .5, r)

if 'hidden' in want:
    ok = lambda r: r[0] > 0 and r[1] == 0 and r[2] > 0 and r[3] > r[2] * .4
    r = t.js("MINI()"); t.check('the corner map: nothing under the black can be read', ok(r), r); t.shot('ink_corner.png')
    t.js("hMapToggle(); 0")
    for z in range(t.js("HMAPC().zoom.length")):
        t.js("(z => { HMAP.z = z; hMapLook(HU.cmd.x, HU.cmd.y); render(1); })(%d)" % z); r = t.js("BIG()"); t.check('the map, at scale %d: nothing under the black can be read, no road and no river' % (z + 1), ok(r), r); t.shot('ink_map_%d.png' % (z + 1))
    t.js("hBoardTab('table'); render(1); 0"); r = t.js("BOARD()"); t.check('the war table, likewise', ok(r), r); t.shot('ink_table.png'); t.js("closeUI()")
    r = t.js("(() => { const s = HC.way.stones.find(s => !HC.regs[s.reg].home), was = HS.way.lit[s.reg]; HS.way.lit[s.reg] = 1; hTravelOpen({ k: 'home', x: hMid() + 16, y: HPLAN.fire + 30 }); render(1); const r = ROAD(); if (!was) delete HS.way.lit[s.reg]; return r; })()")
    t.check('THE ROAD, likewise', ok(r), r); t.shot('ink_road.png'); t.js("hTravelClose()")

if 'uneven' in want:
    r = t.js("""(() => { hInkFresh(); const F = HFOG, H = HC.regs.find(R => R.home), W = F.cw * 4, a = HINK.g.getImageData(0, 0, W, F.ch * 4).data, x0 = Math.round((H.x - HC.x0) / 16), y0 = Math.round((H.y - HC.y0) / 16), L = [];
      for (let y = y0 + 4; y < y0 + HREG.h / 16 - 4; y++) { let x = x0 + 24; while (x > 0 && a[(y * W + x) * 4 + 3] < 128) x--; L.push(x0 - x); } return [new Set(L).size, Math.min(...L), Math.max(...L)]; })()""")
    t.check("the west edge of the vale: no straight line (how many tiles past it the black begins, row by row: so many different answers, the least, the most)", r[0] >= 6 and r[2] - r[1] >= 5, r)
    # (the vale opened by itself on a country nobody has seen, for the asking only: how many squares past its sides, and how many things that wear a mark lie out there with their own ground opened)
    r = t.js("""(() => { const F = HFOG, H = HC.regs.find(R => R.home), [i0, j0, i1, j1] = hFogBox(H), keep = F.bits.slice(), P = HC.sites.concat(HC.way.stones, HC.way.spots, HC.sanct.list).filter(p => hRegAt(p.x, p.y) !== H);
      F.bits.fill(0); hFogRegion(H); const r = [SQUARES() - (i1 - i0) * (j1 - j0), P.filter(p => hFogSeen(p.x, p.y)).length, P.length]; F.bits.set(keep); F.v++; return r; })()""")
    t.check('and its rim gives nothing away: no place, waystone or thing by the road out there is on the map for it', r[0] > 60 and r[1] == 0 and r[2] > 40, r)

if 'found' in want:
    i = t.js("(() => { const L = HC.sites.filter(q => !HS.seen[q.reg] && !hFogSeen(q.x, q.y)), s = L.find(q => q.kind === 'barrow') || L[0]; HS.seen[s.reg] = 1; return s.id; })()")
    a = t.js("MARKED(%d)" % i)
    b = t.js("(() => { const L = hLandOf(HC.sites[%d]), was = L.own; L.own = 1; const r = MARKED(%d); if (was === undefined) delete L.own; else L.own = was; return r; })()" % (i, i))
    c = t.js("(() => { const s = HC.sites[%d]; delete HS.seen[s.reg]; hFogReveal(s.x, s.y, 200); const r = MARKED(%d); HS.seen[s.reg] = 1; return r; })()" % (i, i))
    t.check('a place in a land you have only set foot in is not marked, and cannot be chosen; if it is yours it is; and so it is once its ground has been seen, though it be from over the border', a == [False, False] and b == [True, True] and c == [True, True], [a, b, c])
    r = t.js("(() => { const P = r => HC.sites.filter(q => q.reg === r.id), R = HC.regs.find(r => !HS.seen[r.id] && P(r).length && !P(r).some(q => hPlaceKnown(q))), a = P(R); SCOUTED(R); return [a.filter(q => hPlaceKnown(q)).length, a.length, hFogSeen(R.x + 20, R.y + 20) && hFogSeen(R.cx, R.cy)]; })()")
    t.check('scouts put a stretch on the map that had not one place marked in it: its ground, and every place', r[0] == r[1] > 0 and r[2], r)
    # (a stronghold is built where there was dry ground for it, up to 400 from the point its place is marked at: the one that lies furthest from its own is tried)
    r = t.js("(() => { const L = HC.sites.map(q => [q, hCastleOf(q)]).filter(([q, K]) => K && !hLandOf(q).own && !hFogSeen(q.x, q.y) && !hFogSeen(K.x, K.y)).sort((a, b) => Math.hypot(b[1].x - b[0].x, b[1].y - b[0].y) - Math.hypot(a[1].x - a[0].x, a[1].y - a[0].y)); if (!L.length) return null; const [s, K] = L[0], a = hPlaceKnown(s); HS.seen[s.reg] = 1; hFogReveal(K.gate.x, K.yS + 40, 300); return [a, hPlaceKnown(s), Math.round(Math.hypot(K.x - s.x, K.y - s.y))]; })()")
    t.check('a stronghold is marked once somebody has stood before its gate', r and r[:2] == [False, True], r)
    r = t.js("(() => { const was = Object.assign({}, HS.seen); const s = HC.sites.find(q => !hPlaceKnown(q)), m0 = MARKED(s.id); HS.tech.maps = 1; const all = HC.sites.every(q => hPlaceKnown(q)), m1 = MARKED(s.id); HWT.tab = 'map'; HMAP.z = 1; const r = BIG(), ink = INKED(); delete HS.tech.maps; HS.seen = was; return [all, r, ink, m0, m1]; })()")
    t.shot('ink_cartography.png'); t.check('CARTOGRAPHY: every place is marked, on the map and on the war table; and where nobody has been it is as black as before, with nothing under it to be read', r[0] and r[1][0] > 0 and r[1][1] == 0 and r[2][0] == 0 and r[3] == [False, False] and r[4] == [True, True], r); t.js("closeUI()")

if 'quick' in want:
    r = t.js("""(() => { if (UI.open) closeUI(); render(1); const L = HC.regs.filter(r => r.ring > 1 && !hFogSeen(r.cx, r.cy)), A = L[0], B = L[L.length - 1];
      return [PAINTS(() => { for (let i = 0; i < 5; i++) render(1); }), PAINTS(() => { hFogReveal(A.cx, A.cy, 300); render(1); render(1); }), PAINTS(() => { hFogReveal(A.cx, A.cy + 420, 300); hFogReveal(B.cx, B.cy, 300); render(1); })]; })()""")
    t.check('painted only where something new was seen: nothing; one small patch; two small patches', r[0] == [] and len(r[1]) == 1 and r[1][0] < 600 and len(r[2]) == 2 and max(r[2]) < 600, r)

if 'old' in want:
    r = t.js("""(() => { const F = HFOG, R = HC.regs.find(r => r.ring === 2 && !hFogSeen(r.cx, r.cy) && !HS.seen[r.id]), [i0, j0, i1, j1] = hFogBox(R), open = d => { hearthLoad(d); hearthBegin(false); }, all = () => Array.from(HFOG.bits).join(''), copy = () => JSON.parse(JSON.stringify(hearthSave()));
      for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) F.bits[j * F.cw + i] = 1; HS.seen[R.id] = 1; const was = all(), n0 = SQUARES(), d = copy(); delete d.witch.told.ink; open(d); const n1 = SQUARES(), a = all(); let lost = 0; for (let i = 0; i < was.length; i++) if (was[i] === '1' && a[i] === '0') lost++;
      open(copy()); return [n0, n1, lost, a === all()]; })()""")
    t.check('a world from before: all it had seen is seen, a scouted stretch is run out past its straight sides, and only once', r[1] > r[0] + 20 and r[2] == 0 and r[3], r)

if t:
    t.done()   # (this page is closed before the next two are opened)
if 'friends' in want:
    from wire import Wire
    w = Wire(); h, g = w.host, w.guest
    for p in (h, g):
        p.evaluate(INK)
    w.run(30)
    i = h.evaluate("(() => { const R = HC.regs.find(r => r.ring === 2 && !HS.seen[r.id]); SCOUTED(R); return R.id; })()"); w.pump()
    r = g.evaluate("id => [!!HS.seen[id], hFogSeen(HC.regs[id].cx, HC.regs[id].cy)]", i)
    w.check("what the town's scouts put on the map goes on a friend's too", r == [True, True], r)
    r = g.evaluate("(() => { const R = HC.regs.find(r => r.ring === 3 && !hFogSeen(r.cx, r.cy)), a = hCoKit(1).fog; hFogReveal(R.cx, R.cy, 300); const b = hCoKit(1).fog; return [typeof b === 'string', a !== b, b === hFogSave()]; })()")
    w.check('the ground a friend has seen is in the kit they go home with', r == [True, True, True], r)
    w.done()
