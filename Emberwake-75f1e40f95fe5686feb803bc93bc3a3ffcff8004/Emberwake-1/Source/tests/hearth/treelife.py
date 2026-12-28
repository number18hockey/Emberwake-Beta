# The trees' lives (game/16-hearth/68-treelife.js; what stands on a tile: 10-country.js hThings; the woodcutters:
# 42-townlife.js; its numbers in game/00-balance/1-balance.js, treelife).
# Checked here, a part at a time (each named on the command line runs alone; none named, all of them):
#   fall      a standing tree that is felled comes down once, the way it is sent, turning over about its foot without a
#             jerk; it is heard going and landing; its trunk lies by its stump on the side it fell to
#   grow      the trunk rots away by degrees (whole, limbed, the last lengths), the stump sprouts, the sprout is a sapling,
#             a young tree, and then the tree it was: each taller than the last, none before its time; a pine's young
#             are pines, and so are all of them in the cold
#   seed      a seed takes on open grass where nothing stands, and nowhere else: not where a tree stands, not twice on
#             one tile, not in the town, not on water; what it grows into is a tree like any other, that can be felled,
#             and leaves the grass it grew on; only so many are sown at a time
#   air       leaves and seeds come down from the trees in view, lie a moment and are gone; they are drawn; with
#             EFFECTS: PLAIN nothing is in the air, and seeds are sown all the same
#   windfall  a tree near the warden comes down of itself now and then, never one right beside them and none in the
#             town; far more often in a gale, and then downwind
#   cutters   the woodcutters go out with the axe on the shoulder; the tree they are at comes down away from them while
#             they are at it; one trunk at a time is cut up where it lies, a load less in it for each one carried home,
#             until only the stump is left, and then they fell another
#   saved     the trees' lives are saved with the town and read again as they were; a save from before them reads as
#             none; what is not a life is left out, and no more are read than may be kept
#   looks     the new pictures, each its own
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town
from where import shot
from sky import QUIET, TOOLS
PARTS = ['fall', 'grow', 'seed', 'air', 'windfall', 'cutters', 'saved', 'looks']
want = [a for a in sys.argv[1:] if a in PARTS] or PARTS

t = Town()
t.step(30); t.grow()
t.js(QUIET); t.js(TOOLS)   # (a quiet town on a fair morning; go, SKY, OPEN: helpers/sky.py tells what each is)
# TREE(ok): the grown tree nearest the town that stands on its tile's own point, out of the town and of every place,
#           not in the cold, with no life of its own yet (and that ok(thing, tile) says yes to): { o, x, y, kind, lv }
# GROVE():  such a tree with a dozen more in its square of the country (or, where there is no such wood, any)
# HERE(o):  what stands on a tile's own point now, and the trunk lying beside it: { at: [[kind, lv]], trunk: [[lv, dx]] }
# AGE(o, d): so many days go by for a tile's life; what it is then: [stage, loads], or null if it has none any more
# FELL(o, dir): it is felled that way, and is down
# FBOX(F, t): the picture of a fall at its tick t, on a board of its own: how many dots, how far east of its foot their
#           middle lies, how wide and how high
# BARE(n):  tiles of open grass by OPEN() where a seed could take: no tree, no road, no trail, nothing standing
# SOW(o):  a seed lands on a tile's own point, and the dice let it take if the ground does
t.js("""(() => {
  window.TREE = ok => { const C = HC, m = hMid(); let best = null, bd = 1e9;
    for (let cy = 0; cy < (C.H >> 8); cy++) for (let cx = 0; cx < (C.W >> 8); cx++) { if (Math.hypot(C.x0 + cx * 256 + 128 - m, C.y0 + cy * 256 + 128 - 184) > bd + 200) continue;
      for (const q of hThings(cx, cy)) { if (!hBoleIs(q[2], q[3])) continue; const o = hBoleTileAt(q[1], q[0]), d = Math.hypot(q[1] - m, q[0] - 184);
        if (o < 0 || d >= bd || d < 340 || HBOLE.m.has(o) || HFREE.burnt.has(o) || HFREE.cut.has(o) || hInTown(q[1] - m, q[0]) || hOnClaim(q[1], q[0], 80) || hColdAt(q[1], q[0]) > .1 || !hInCountry(q[1], q[0], 160) || C.sites.some(s => Math.hypot(s.x - q[1], s.y - q[0]) < s.r + 200)) continue;
        if (ok && !ok(q, o)) continue; best = { o, x: q[1], y: q[0], kind: q[2], lv: q[3], sd: q[4] }; bd = d; } }
    return best; };
  window.SQ = o => { const C = HC; return hThings((o % C.tw) >> 4, ((o / C.tw) | 0) >> 4); };
  window.GROVE = () => { const n = new Map(), many = o => { const k = SQ(o); if (!n.has(k)) n.set(k, k.filter(q => hBoleIs(q[2], q[3])).length); return n.get(k) >= 12; }; return TREE((q, o) => many(o)) || TREE(); };
  window.HERE = o => { const p = hBolePoint(o), A = SQ(o); return { at: A.filter(q => q[1] === p[0] && q[0] === p[1]).map(q => [q[2], q[3]]), trunk: A.filter(q => q[2] === 'wild' && q[3] >= 21 && q[3] <= 26 && q[0] === p[1] + 2 && Math.abs(q[1] - p[0]) < 48).map(q => [q[3], q[1] - p[0]]) }; };
  window.AGE = (o, d) => { const e = HBOLE.m.get(o); if (!e) return null; e[2] = r2(e[2] - d); hBoleGrow(); const q = HBOLE.m.get(o); return q ? [q[1], q[3]] : null; };
  window.FELL = (o, dir) => { const ok = hBoleFell(o, dir); for (let i = 0; i < BALANCE_CONFIG.treelife.fall.ticks + 6; i++) tick(); return ok; };
  window.FBOX = (F, tt) => { const [cv2, c2] = mk(260, 220), t0 = F.t, al = TOWN.al; F.t = tt; TOWN.al = 0; c2.translate(130 - F.x, 180 - F.y); hBoleFallDraw(c2, F); F.t = t0; TOWN.al = al; c2.setTransform(1, 0, 0, 1, 0, 0);
    const d = c2.getImageData(0, 0, 260, 220).data; let n = 0, sx = 0, x0 = 999, x1 = -1, y0 = 999, y1 = -1;
    for (let y = 0; y < 220; y++) for (let x = 0; x < 260; x++) if (d[(y * 260 + x) * 4 + 3] > 40) { n++; sx += x; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    return n ? { n, cx: r1(sx / n - 130), w: x1 - x0 + 1, h: y1 - y0 + 1 } : null; };
  window.BARE = n => { const C = HC, [x, y] = OPEN(), m = hMid(), out = [];
    for (let dy = -32; dy <= 32 && out.length < n; dy += 32) for (let dx = -220; dx <= 220 && out.length < n; dx += 48) { const o = hTileOf(x + dx, y + dy), p = hBolePoint(o), lx = p[0] - C.x0, ly = p[1] - C.y0;
      if (out.includes(o) || C.k[o] !== HK.grass || HBOLE.m.has(o) || HFREE.cut.has(o) || HFREE.under.has(o) || HFREE.burnt.has(o) || hDepthAt(p[0], p[1]) > 0 || hInTown(p[0] - m, p[1]) || hOnClaim(p[0], p[1], 60) || !hInCountry(p[0], p[1], 24)) continue;
      if (hMapAt(C.rd, lx, ly) < 150 || (C.tr && hMapAt(C.tr, lx, ly) < C.trOpen) || C.sites.some(s => Math.hypot(s.x - p[0], s.y - p[1]) < s.r + 30) || C.nodes.some(q => Math.abs(q.x - p[0]) < 14 && Math.abs(q.y - p[1]) < 12)) continue;
      if (SQ(o).some(q => Math.abs(q[1] - p[0]) < 12 && Math.abs(q[0] - p[1]) < 10)) continue; out.push(o); }
    return out; };
  window.SOW = o => { const p = hBolePoint(o), rnd = Math.random; Math.random = () => 0; try { return hBoleSeed(p[0], p[1]); } finally { Math.random = rnd; } };
  return 1; })()""")
B = t.js("BALANCE_CONFIG.treelife")
D = B['days']
T1 = t.js("TREE()")
print('    a tree:', T1, flush=True)
t.check('(there is a grown tree out of the town to fell)', bool(T1), T1)
if not T1:
    t.done()

# ---------------------------------------------------------------- fall
if 'fall' in want or 'grow' in want:
    # (the warden by it, to hear it. BOX at every fifth tick: where the middle of the falling tree's picture lies)
    o = t.js("""(() => { const T = TREE(), r = { T }; go(T.x - 40, T.y + 34); heard.length = 0; r.ok = hBoleFell(T.o, 1); r.again = hBoleFell(T.o, 1); r.n = HBOLE.falls.length; r.rec = (HS.tl.find(e => hTo(e[0]) === T.o) || []).slice(1); r.snd0 = heard.slice();
      r.during = HERE(T.o); r.stands = !!hBoleStands(T.o); const F = HBOLE.falls[0], N = BALANCE_CONFIG.treelife.fall.ticks; r.box = []; for (let k = 0; k <= N; k += 5) r.box.push(FBOX(F, k)); r.dir = F.dir;
      for (let i = 0; i < 24; i++) tick(); render(1); window.T1 = T; return r; })()""")
    t.shot('treelife_fall.png')
    t.check('a standing tree that is felled comes down, and only once', o['ok'] is True and o['again'] is False and o['n'] == 1 and o['rec'][0] == 0 and o['rec'][2] == B['chop']['loads'], [o['ok'], o['again'], o['n'], o['rec']])
    t.check('while it comes down only its stump stands where it stood, and no tree', o['during'] == {'at': [['tree', 3]], 'trunk': []} and o['stands'] is False, [o['during'], o['stands']])
    bx = o['box']; mid = [b['cx'] * o['dir'] for b in bx]
    t.check('it turns over about its foot the way it was sent: upright at first, on its side at the last', all(bx) and abs(mid[0]) < bx[0]['h'] * .2 and mid[-1] > bx[0]['h'] * .3, [mid, bx[0], bx[-1]])
    t.check('...and without a jerk: further over at every look, slowly at first', all(b >= a - .6 for a, b in zip(mid, mid[1:])) and mid[2] - mid[0] < mid[-1] - mid[-3], mid)
    o2 = t.js("(() => { for (let i = 0; i < 40; i++) tick(); render(1); const T = window.T1, e = HBOLE.m.get(T.o); return { rec: e && e.slice(1), here: HERE(T.o), snd: heard.slice(), falls: HBOLE.falls.length, w: hearthSprite('wild', HERE(T.o).trunk.length ? HERE(T.o).trunk[0][0] : 21, 1).w }; })()")
    t.shot('treelife_down.png')
    t.check('it is heard: a creak as it goes, and the fall of it', 'creak' in o['snd0'] and 'treefall' not in o['snd0'] and 'treefall' in o2['snd'], [o['snd0'], o2['snd']])
    tk = o2['here']['trunk']
    t.check('down, its trunk lies whole by its stump, on the side it fell to', o2['rec'][0] == 1 and o2['rec'][2] == B['chop']['loads'] and o2['falls'] == 0 and o2['here']['at'] == [['tree', 3]] and len(tk) == 1 and tk[0][0] in (21, 22) and 0 < tk[0][1] < o2['w'], [o2['rec'], o2['here'], o2['w']])
    o3 = t.js("""(() => { const T = TREE(), r = { ok: FELL(T.o, -1), here: HERE(T.o), rec: HBOLE.m.get(T.o).slice(1) }; window.T2 = T; const n = BALANCE_CONFIG.treelife.most; BALANCE_CONFIG.treelife.most = HS.tl.length; const U = TREE(); r.full = hBoleFell(U.o, 1); BALANCE_CONFIG.treelife.most = n; r.left = !!hBoleStands(U.o) && !HBOLE.m.has(U.o); return r; })()""")
    tk = o3['here']['trunk']
    t.check('sent the other way it lies the other way, in its own picture', o3['ok'] is True and len(tk) == 1 and tk[0][0] in (23, 24) and tk[0][1] < 0 and o3['rec'][3] == -1, o3)
    t.check('no more lives are kept than may be: past that a tree stands as it stood', o3['full'] is False and o3['left'] is True, [o3['full'], o3['left'], B['most']])

# ---------------------------------------------------------------- grow
if 'grow' in want:
    # (T1 lies felled, a whole trunk of so many loads. The days go by for it alone)
    L = B['chop']['loads']
    o = t.js("""(() => { const T = window.T1, o = T.o, D = BALANCE_CONFIG.treelife.days, r = { T, seq: [] }, see = () => { const h = HERE(o), e = HBOLE.m.get(o); return [e ? e[1] : -1, e ? e[3] : -1, h.at.map(q => q.join(':')).join(), h.trunk.map(q => q[0]).join()]; };
      r.seq.push(see()); for (const d of [.45, .25, .2, .15]) { AGE(o, D.down * d); r.seq.push(see()); }
      AGE(o, D.stump - .05); r.early = see(); AGE(o, .08); r.seq.push(see());
      AGE(o, D.sprout - .05); r.early2 = see(); AGE(o, .08); r.seq.push(see());
      AGE(o, D.sapling + .03); r.seq.push(see()); AGE(o, D.young - .05); r.early3 = see(); AGE(o, .08); r.seq.push(see());
      r.stands = hBoleStands(o) ? hBoleStands(o).slice(2, 4) : null; r.left = HS.tl.some(e => hTo(e[0]) === o);
      const pine = hBolePine(T.kind, T.lv), hs = lv => hearthSprite('wild', lv, T.sd).h; r.h = [hs(18), hs(pine ? 27 : 15), hs(pine ? 20 : 19), hearthSprite(T.kind, T.lv, T.sd).h]; r.pine = pine;
      const P = (kind, lv, st, x, y) => { const A = []; hBolePut(A, [0, st, 0, 0, 1, 0], o, x, y, kind, lv, 1); return A[0][3]; }, p = hBolePoint(o);
      r.young = [P('wild', 2, 4, p[0], p[1]), P('wild', 2, 5, p[0], p[1]), P('wild', 3, 4, p[0], p[1]), P('wild', 3, 5, p[0], p[1]), P('wild', 12, 4, p[0], p[1]), P('tree', 1, 5, p[0], p[1]), P('wild', 4, 3, p[0], p[1])];
      let cold = null; const C = HC; for (let y = C.y0 + 200; y < C.y0 + C.H - 200 && !cold; y += 90) for (let x = C.x0 + 200; x < C.x0 + C.W - 200; x += 90) if (hColdAt(x, y) > .9) { cold = [x, y]; break; }
      r.cold = cold ? [P('wild', 2, 4, cold[0], cold[1]), P('wild', 2, 5, cold[0], cold[1]), hBoleCold(cold[0], cold[1])] : null; return r; })()""")
    sq = o['seq']; pine = o['pine']; sap, yng = (27, 20) if pine else (15, 19)
    whole = ('22' if pine else '21')
    t.check('the trunk rots away by degrees: whole, then limbed, then the last lengths of it', [q[3] for q in sq[:4]] == [whole, whole, '25', '26'] and sq[0][1] == L and sq[0][1] > sq[1][1] > sq[2][1] > sq[3][1] >= 1 and all(q[0] == 1 for q in sq[:4]), sq[:4])
    t.check('then only the stump is left', sq[4][0] == 2 and sq[4][2] == 'tree:3' and sq[4][3] == '', sq[4])
    t.check('the stump sprouts, the sprout is a sapling, the sapling a young tree', [q[0] for q in sq[5:8]] == [3, 4, 5] and [q[2] for q in sq[5:8]] == ['wild:18', 'wild:%d' % sap, 'wild:%d' % yng], sq[5:8])
    t.check('...and then the tree it was stands again, and its life is done with', sq[8][0] == -1 and o['stands'] == [o['T']['kind'], o['T']['lv']] and o['left'] is False, [sq[8], o['stands'], o['left']])
    t.check('none of it before its time', o['early'][0] == 2 and o['early2'][0] == 3 and o['early3'][0] == 5, [o['early'], o['early2'], o['early3']])
    t.check('each is taller than the last', o['h'][0] < o['h'][1] < o['h'][2] < o['h'][3], o['h'])
    t.check('a pine\'s young are pines, a broadleaf\'s are not', o['young'] == [15, 19, 27, 20, 27, 20, 18], o['young'])
    if o['cold']:
        t.check('in the cold they are all pines', o['cold'] == [27, 20, True], o['cold'])
    else:
        print('    (this country has no cold in it: the cold\'s young pines are not looked at)', flush=True)

# ---------------------------------------------------------------- seed
if 'seed' in want:
    o = t.js("""(() => { const A = BARE(6), r = { n: A.length }; if (A.length < 3) return r; const o = A[0], p = hBolePoint(o), C = HC, m = hMid(); go(p[0] - 30, p[1] + 30);
      r.took = SOW(o); r.rec = (HBOLE.m.get(o) || []).slice(1); r.here = HERE(o); r.again = SOW(o);
      const T = TREE((q, k) => HC.k[k] === HK.grass) || TREE(), tp = hBolePoint(T.o); r.onTree = SOW(T.o); r.grass = HC.k[T.o] === HK.grass;
      const rnd = Math.random; Math.random = () => 0; try { r.town = hBoleSeed(m + 40, 200); let w = -1; for (let i = 0; i < C.k.length && w < 0; i++) if (C.k[i] === HK.water) w = i; r.water = w < 0 ? null : hBoleSeed(...hBolePoint(w)); r.dice = (Math.random = () => .99, hBoleSeed(...hBolePoint(A[1]))); } finally { Math.random = rnd; }
      const D = BALANCE_CONFIG.treelife.days, kind = hBoleSownKind(o), pine = hBolePine('wild', kind); r.kind = kind; r.pine = pine; r.seq = [];
      for (const d of [D.sprout + .03, D.sapling + .03, D.young + .03, 5]) { const s = AGE(o, d); r.seq.push([s && s[0], HERE(o).at.map(q => q.join(':')).join()]); }
      r.stands = hBoleStands(o) ? hBoleStands(o).slice(2, 4) : null; r.onGrown = SOW(o);
      r.felled = FELL(o, -1); r.down = [HBOLE.m.get(o).slice(1), HERE(o)]; AGE(o, D.down + .05); r.stump = [HBOLE.m.get(o).slice(1), HERE(o)]; r.after = AGE(o, D.stump + .03); r.bare = HERE(o);
      const S = BALANCE_CONFIG.treelife.seed, most = S.most; r.one = SOW(A[1]); S.most = HS.tl.filter(e => e[5]).length; r.capped = SOW(A[2]); S.most = most; r.then = SOW(A[2]);
      return r; })()""")
    t.check('(there is open grass by the town for a seed to land on)', o['n'] >= 3, o['n'])
    if o['n'] >= 3:
        sap, yng = (27, 20) if o['pine'] else (15, 19)
        t.check('a seed that lands on open grass where nothing stands takes: a sprout', o['took'] is True and o['rec'][0] == 11 and o['rec'][4] == 1 and o['here']['at'] == [['wild', 18]], [o['took'], o['rec'], o['here']])
        t.check('where a tree stands already it cannot: not on a tree\'s tile, nor twice on one', o['onTree'] is False and o['again'] is False, [o['onTree'], o['again'], o['grass']])
        t.check('nor in the town, nor on water; and not every seed that could does', o['town'] is False and o['water'] in (False, None) and o['dice'] is False, [o['town'], o['water'], o['dice']])
        t.check('it grows as the others do, into a tree of its own kind, and stays one', [q[0] for q in o['seq']] == [12, 13, 14, 14] and [q[1] for q in o['seq']] == ['wild:%d' % sap, 'wild:%d' % yng, 'wild:%d' % o['kind'], 'wild:%d' % o['kind']] and o['stands'] == ['wild', o['kind']] and o['onGrown'] is False, [o['seq'], o['stands'], o['kind'], o['onGrown']])
        t.check('a tree like any other: felled, it lies by its stump; and when the stump has gone, the grass it grew on', o['felled'] is True and o['down'][0][0] == 1 and len(o['down'][1]['trunk']) == 1 and o['down'][1]['trunk'][0][1] < 0 and o['stump'][0][0] == 2 and o['after'] is None and o['bare'] == {'at': [], 'trunk': []}, [o['felled'], o['down'], o['stump'], o['after'], o['bare']])
        t.check('only so many are sown at a time', o['one'] is True and o['capped'] is False and o['then'] is True, [o['one'], o['capped'], o['then']])

# ---------------------------------------------------------------- air
if 'air' in want:
    # (the leaves and seeds are let fall again; the dice as they are)
    o = t.js("""(() => { const T = GROVE(); go(T.x - 30, T.y + 46); render(1); SKY('clear', 0); HBOLE.air.length = 0; HBOLE.airT = 0; const seen = new Set(), r = { leaves: 0, seeds: 0, most: 0, high: 0, far: 0, landed: 0, dots: 0, inView: 0 };
      const by = b => [[-44, -14], [44, -14], [-44, 14], [44, 14]].some(d => SQ(hTileOf(b.x + d[0], b.y + d[1])).some(q => hBoleIs(q[2], q[3]) && Math.abs(q[1] - b.x) < 44 && Math.abs(q[0] - b.y) < 14));
      for (let i = 0; i < 1200; i++) { tick(); for (const b of HBOLE.air) { if (!seen.has(b)) { seen.add(b); if (b.s) r.seeds++; else r.leaves++; if (b.z > 4) r.high++; if (!by(b)) r.far++; } if (b.z === 0) r.landed++; } r.most = Math.max(r.most, HBOLE.air.length);
        if (i === 700) { render(1); const [cv2, c2] = mk(Math.ceil(TOWN.vw), Math.ceil(TOWN.vh)); c2.translate(-TOWN.vl, -TOWN.vt); hBoleAirDraw(c2); c2.setTransform(1, 0, 0, 1, 0, 0); const d = c2.getImageData(0, 0, cv2.width, cv2.height).data; for (let k = 3; k < d.length; k += 4) if (d[k]) r.dots++;
          r.inView = HBOLE.air.filter(b => b.x > TOWN.vl + 2 && b.x < TOWN.vl + TOWN.vw - 2 && b.y - b.z > TOWN.vt + 2 && b.y < TOWN.vt + TOWN.vh - 2).length; } }
      render(1); r.total = seen.size; HBOLE.airT = 1e15; for (let i = 0; i < 900; i++) tick(); r.left = HBOLE.air.length; return r; })()""")
    t.shot('treelife_air.png')
    t.check('leaves and seeds come down from the trees in view', o['leaves'] > 8 and o['seeds'] > 0 and o['high'] == o['total'] and o['far'] == 0, o)
    t.check('they are drawn, come to the ground, lie a moment and are gone', o['inView'] > 0 and o['dots'] >= o['inView'] and o['landed'] > 0 and o['left'] == 0 and o['most'] <= B['seed']['air'], [o['inView'], o['dots'], o['landed'], o['left'], o['most']])
    p = t.js("""(() => { SETTINGS.fx = 'plain'; HBOLE.air.length = 0; HBOLE.airT = 0; const f0 = hBoleSeed; let calls = 0, most = 0; hBoleSeed = function (x, y) { calls++; return f0(x, y); };
      try { for (let i = 0; i < 1500; i++) { tick(); most = Math.max(most, HBOLE.air.length); } } finally { hBoleSeed = f0; SETTINGS.fx = 'full'; HBOLE.airT = 1e15; HBOLE.air.length = 0; } return [most, calls]; })()""")
    t.check('with EFFECTS: PLAIN nothing is in the air, and seeds are sown all the same', p[0] == 0 and p[1] > 0, p)

# ---------------------------------------------------------------- windfall
if 'windfall' in want:
    # (the chance is let pass each time it is asked; where it looks, and which way a tree goes in still air, are the dice's)
    o = t.js("""(() => { const T = GROVE(), B = BALANCE_CONFIG.treelife.fall, rnd = Math.random, c = HU.cmd, r = { still: [], gale: [], town: [] }, inTown = (x, y) => [[-16, -16], [16, -16], [-16, 16], [16, 16]].every(d => hInTown(x + d[0] - hMid(), y + d[1])); let first = true; Math.random = () => { if (first) { first = false; return 0; } return rnd(); };
      const run = (list, most) => { for (let k = 0; k < 80 && list.length < most; k++) { first = true; if (hBoleWild()) { const F = HBOLE.falls[HBOLE.falls.length - 1]; list.push([Math.round(F.x - c.x), Math.round(F.y - c.y), F.dir, inTown(F.x, F.y) ? 1 : 0]); } } };
      try { go(T.x - 30, T.y + 46); SKY('clear', 0); run(r.still, 2); SKY('gale', 1); r.wind = [r2(HWX.wind), Math.cos(hWindAng()) >= 0 ? 1 : -1]; run(r.gale, 3);
        SKY('clear', 0); go(hMid() + 60, 196); for (let i = 0; i < 5; i++) tick(); run(r.town, 3);
        const f0 = hCoAny; let n = 0; hCoAny = () => { n++; return null; }; Math.random = rnd;
        try { HWX.wind = 0; for (let k = 0; k < 2500; k++) hBoleWild(); r.calm = n; n = 0; HWX.wind = 1; for (let k = 0; k < 2500; k++) hBoleWild(); r.blow = n; } finally { hCoAny = f0; }
      } finally { Math.random = rnd; SKY('clear', 0); for (let i = 0; i < 70; i++) tick(); }
      r.B = [B.r, B.near]; return r; })()""")
    R, near = o['B']
    every = o['still'] + o['gale']
    t.check('a tree near the warden comes down of itself now and then', len(o['still']) >= 1 and len(o['gale']) >= 1, [o['still'], o['gale']])
    t.check('never one right beside them, nor one out of their sight', all(abs(q[0]) <= R[0] + 16 and abs(q[1]) <= R[1] + 16 and (q[0] ** 2 + q[1] ** 2) ** .5 >= near for q in every), [every, R, near])
    t.check('in a gale they come down downwind', o['wind'][0] > .2 and all(q[2] == o['wind'][1] for q in o['gale']), [o['wind'], o['gale']])
    t.check('none in the town', all(q[3] == 0 for q in every + o['town']), o['town'])
    t.check('far more often when it blows', o['calm'] > 25 and o['blow'] > o['calm'] * 3, [o['calm'], o['blow']])

# ---------------------------------------------------------------- cutters
if 'cutters' in want:
    # (a lodge, and a trunk of four loads, that the looking does not take all day; nothing rots meanwhile)
    # (and the wood as it was: whatever the parts before this one brought down is standing again)
    s = t.js("""(() => { for (const e of [...HS.tl]) hBoleDrop(hTo(e[0])); HBOLE.falls.length = 0; HBOLE.work = {}; HS.lots['-1s'] = { k: 'lumber', lv: 2, up: 0, b: 0, seed: 5, acc: 0 }; hAssign(); const sg = hLotSide('-1s'); let A = hWoodSpots(sg); if (!A.length) A = hWoodSpots(-sg); const can = q => !!hBoleStands(hBoleTileAt(q[3], q[4]));
      return { sg, n: A.length, six: A.slice(0, 6).filter(can).length, cutters: HS.folk.filter(f => f.job === '-1s').length }; })()""")
    print('    the trees by the gate:', s, flush=True)
    if not s['six'] or not s['cutters']:
        print('    (no tree by this town\'s gates can come down, or nobody is at the lodge: the cutters are not looked at)', flush=True)
    else:
        o = t.js("""(() => { const K = BALANCE_CONFIG.treelife, d0 = K.days.down, l0 = K.chop.loads; K.days.down = 99; K.chop.loads = 4; G.clock = .25; updateSun();
      const r = { noAxe: 0, out: 0, most: 0, pics: [], loads: 0, at: null, first: -1, second: -1, used: -1, stood: 0, off: 0, wood0: HS.stock.wood, ticks: 0 }, was = new Map(), cut = new Map(); let F0 = null;
      try { for (let i = 0; i < 16000 && r.second < 0; i++) { tick(); r.ticks = i;
        const W = HS.folk.filter(f => f.job === '-1s'), down = HS.tl.filter(e => e[1] <= 1);
        r.most = Math.max(r.most, down.length);
        if (r.first < 0 && down.length) { r.first = hTo(down[0][0]); F0 = HBOLE.falls[0]; const p = hBolePoint(r.first), f = W.find(f => f.st === 'fell' && f.ws && f.ws[3] === p[0] && f.ws[4] === p[1]); if (f && F0) r.at = [Math.round(p[0] - f.x), f.ws[2], F0.dir, f.act, f.face]; }
        for (const f of W) { if (f.out || f.in || f.chore || f.sup || f.shel) { was.set(f, ''); continue; } const st = was.get(f);
          if (f.st === 'wood') { r.out++; if (f.tool !== 'flint_axe') r.noAxe++; }
          if (f.st === 'fell' && f.ws) { const o = f.ws[6] !== undefined ? f.ws[6] : hBoleTileAt(f.ws[3], f.ws[4]); cut.set(f, o); if (f.ws[6] !== undefined && f.t > 4) { const p = hBolePoint(o); r.stood++; if (Math.abs(f.x - f.ws[0]) > 3 || Math.abs(f.y - f.ws[1]) > 3 || Math.abs(f.ws[4] - p[1] - 2) > 1 || Math.abs(f.ws[3] - p[0]) > 30) r.off++; } }
          if (st === 'fell' && f.st === 'back' && f.carry && cut.get(f) === r.first && r.used < 0) r.loads++;
          was.set(f, f.st); }
        if (r.first >= 0 && r.used < 0) { const h = HERE(r.first).trunk, lv = h.length ? h[0][0] : 0; if (r.pics[r.pics.length - 1] !== lv && !hBoleFalling(r.first)) r.pics.push(lv); const e = HBOLE.m.get(r.first); if (e && e[1] === 2) r.used = r.loads; }
        if (r.used >= 0 && r.second < 0) { const e = down.find(e => hTo(e[0]) !== r.first); if (e) r.second = hTo(e[0]); } } } finally { K.days.down = d0; K.chop.loads = l0; }
      r.wood = HS.stock.wood - r.wood0; r.left = (HBOLE.m.get(r.first) || []).slice(1, 4); return r; })()""")
        print('    the cutters:', {k: o[k] for k in ('ticks', 'out', 'stood', 'first', 'second', 'used', 'wood')}, flush=True)
        t.check('the woodcutters go out with the axe on the shoulder', o['out'] > 200 and o['noAxe'] == 0, [o['out'], o['noAxe']])
        t.check('the tree they are at comes down while they are at it, away from them', o['first'] >= 0 and bool(o['at']) and o['at'][3] == 'chop' and o['at'][1] == o['at'][2] and o['at'][0] * o['at'][2] > 0, o['at'])
        t.check('one trunk at a time, cut up where it lies', o['most'] == 1 and o['stood'] > 100 and o['off'] == 0, [o['most'], o['stood'], o['off']])
        whole = [q for q in o['pics'] if q in (21, 22, 23, 24)]
        t.check('a load less in it for each one carried home: whole, limbed, the last lengths, the stump alone', o['used'] == 4 and len(whole) == 1 and o['pics'] == whole + [25, 26, 0] and o['left'][0] == 2 and o['left'][2] == 0, [o['used'], o['pics'], o['left']])
        t.check('...and then they fell another; the wood is in the store', o['second'] >= 0 and o['second'] != o['first'] and o['wood'] > 0, [o['first'], o['second'], o['wood']])
        t.shot('treelife_cutters.png')

# ---------------------------------------------------------------- saved
if 'saved' in want:
    o = t.js("""(() => { if (!HS.tl.length) { const T = TREE(); FELL(T.o, 1); } const d = hearthSave(), S1 = {}, S2 = {}, S3 = {}, copy = () => JSON.parse(JSON.stringify(d)); hFreeLoad(S1, copy()); const old = copy(); delete old.tl; hFreeLoad(S2, old);
      const bad = copy(); bad.tl = [[1.5, 1, 0, 3, 1, 0], 'x', [0, 1], [7, 99, 'q', 1e9, 5, 7], null].concat(Array.from({ length: 900 }, (_, i) => [i + 10, 3, 1, 0, 1, 0])); hFreeLoad(S3, bad);
      return { n: d.tl.length, same: JSON.stringify(S1.tl) === JSON.stringify(HS.tl), old: S2.tl, bad: [S3.tl.length, S3.tl[0], S3.tl[1]] }; })()""")
    t.check('the trees\' lives are saved with the town, and read again as they were', o['n'] > 0 and o['same'] is True, [o['n'], o['same']])
    t.check('a save from before them reads as none', o['old'] == [], o['old'])
    t.check('what is not a life is left out, the rest kept within bounds, and no more read than may be kept', o['bad'] == [B['most'], [7, 14, 0, 99, 1, 1], [10, 3, 1, 0, 1, 0]], o['bad'])

# ---------------------------------------------------------------- looks
if 'looks' in want:
    o = t.js("""(() => { const lv = [18, 15, 27, 19, 20, 21, 22, 23, 24, 25, 26], S = lv.map(k => hearthSprite('wild', k, 5)); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.fillStyle = '#4f7f3a'; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.setTransform(2, 0, 0, 2, 0, 0); let x = 8; for (const [row, sd] of [[80, 5], [180, 9], [280, 5 + HSNOWY]]) { x = 8; for (const k of lv.concat([2, 3, 4, 5, 12, 13])) { const s = hearthSprite('wild', k, sd); ctx.drawImage(s.cv, x, row - s.h); x += s.w + 4; } }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const full = s => { const d = s.cv.getContext('2d').getImageData(0, 0, s.w, s.h).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 200) n++; return n; };
      return { each: new Set(S.map(s => s.cv.toDataURL())).size, n: lv.length, dots: S.map(full), wide: [5, 6, 7, 8, 9].map(i => S[i].w > S[i].h * 1.8) }; })()""")
    t.pg.screenshot(path=shot('treelife_sheet.png'))
    t.check('the new pictures are each their own, and something is drawn in every one', o['each'] == o['n'] and all(d > 8 for d in o['dots']), o)
    t.check('a fallen tree lies along the ground', all(o['wide']), o['wide'])
t.done()
