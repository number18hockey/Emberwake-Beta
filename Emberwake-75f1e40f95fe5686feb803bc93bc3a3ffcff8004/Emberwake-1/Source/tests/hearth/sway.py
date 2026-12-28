# The wind in the leaves (game/16-hearth/67-sway.js; the strips it paints: 98-strips.js; the grass and the flocks:
# 67-nature.js; its numbers in game/00-balance/1-balance.js, perf.strip and trip).
# Checked here, a part at a time (each named on the command line runs alone; none named, all of them):
#   sway     trees and plants lean with the wind, in whole pixels, their feet where they were: a light air moves the tall
#            a little, a gale bends them hard and the way it blows; rocks, stumps and fallen trunks never move; nothing
#            does with EFFECTS: PLAIN
#   strips   the picture with the country kept in strips is the picture without, in a hard wind; a few strips a frame
#            are painted again as the wind moves on, never more, and none while nothing on them leans otherwise
#   grass    tall grass walked flat gets up by degrees, each taller than the last, and sways all the while
#   shake    a bush walked through shakes, is heard, springs back and is a bush still; a tree pushed past stirs
#   stumble  running straight on to a rock the warden stumbles: slowed, a knock that is the worse the more they carry
#            and never the last of them, pitched over and upright again without a jerk, on their feet throughout;
#            walking, or running past its side, they do not
#   looks    bushes of several kinds and sizes, flowers of many colours and sizes
#   flock    a flock is of one bird or two dozen, of several kinds; it is there for as long as it is in sight, and gone
#            once it is out of it; a small bird put up flies out of sight, and is not gone before
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town
from where import shot
from sky import QUIET, TOOLS
PARTS = ['sway', 'strips', 'grass', 'shake', 'stumble', 'looks', 'flock']
want = [a for a in sys.argv[1:] if a in PARTS] or PARTS

t = Town()
t.step(30); t.grow()
t.js(QUIET); t.js(TOOLS)   # (a quiet town on a fair morning; go, SKY, STILL: helpers/sky.py tells what each is)
# WOODS(): somewhere to stand among trees, out of the town, clear of every place: [x, y, how many trees in its square]
# FIND(ok, clear): the thing of the country nearest the town that ok(t) and clear(t, its square's things) both say yes to
# LANE(t, w, e): the ground from w west of a thing to e east of it, at its foot, is plain open grass, and nothing else
# that could be brushed or tripped on stands along it
# WIND(w): the wind is that hard (0 to 1) and blows east, whatever the sky does, until the next tick
t.js("""(() => {
  window.WOODS = () => { if (window.__woods) return window.__woods; const C = HC, m = hMid(); let best = null;
    for (let cy = 1; cy < (C.H >> 8) - 1; cy++) for (let cx = 1; cx < (C.W >> 8) - 1; cx++) { const x = C.x0 + cx * 256 + 128, y = C.y0 + cy * 256 + 128, d = Math.hypot(x - m, y - 184); if (d < 700 || d > 3600 || hColdAt(x, y) > .1) continue;
      let n = 0; for (const q of hThings(cx, cy)) if (hSwayK(q) > .9) n++; if (n < 30 || C.sites.some(s => Math.hypot(s.x - x, s.y - y) < s.r + 420)) continue;
      let at = null; for (let k = 0; k < 60 && !at; k++) { const X = x + ((k * 37) % 120) - 60, Y = y + ((k * 53) % 90) - 45; if (!hFree(X, Y, 6, 0) && hDepthAt(X, Y) <= 0) at = [X, Y]; }
      if (at && (!best || n > best[2])) best = [at[0], at[1], n]; }
    return window.__woods = best; };
  window.FIND = (ok, clear) => { const C = HC, m = hMid(); let best = null, bd = 1e9;
    for (let cy = 0; cy < (C.H >> 8); cy++) for (let cx = 0; cx < (C.W >> 8); cx++) { const A = hThings(cx, cy);
      for (const q of A) { if (!ok(q)) continue; const d = Math.hypot(q[1] - m, q[0] - 184); if (d >= bd || d < 300 || d > 4200 || hInTown(q[1] - m, q[0]) || hColdAt(q[1], q[0]) > .1 || !hInCountry(q[1], q[0], 200)) continue; if (clear && !clear(q, A)) continue; best = q; bd = d; } }
    return best; };
  window.LANE = (q, w, e, A) => { for (let dx = -w; dx <= e; dx += 4) for (const dy of [-6, -2, 2]) { const X = q[1] + dx, Y = q[0] + dy; if (hFree(X, Y, 5, 0) || hDepthAt(X, Y) > 0 || hKindAt(X, Y) !== HK.grass || hSlowAt(X, Y, 1) !== 1) return false; }
    for (const o of A) if (o !== q && Math.abs(o[0] - q[0]) < 16 && o[1] > q[1] - w - 12 && o[1] < q[1] + e + 12 && (hSwayK(o) || hRockT(o))) return false;
    for (const n of HC.nodes) if (Math.abs(n.y - q[0]) < 16 && n.x > q[1] - w - 14 && n.x < q[1] + e + 14) return false;
    return !HC.sites.some(s => Math.hypot(s.x - q[1], s.y - q[0]) < s.r + 200); };
  window.WIND = w => { HSWAY.on = true; HSWAY.wq = Math.round(w * 16); HSWAY.bq = 4; HSWAY.pb.clear(); };
  return 1; })()""")
K = t.js("BALANCE_CONFIG.perf.strip")
TR = t.js("BALANCE_CONFIG.trip")
W = t.js("WOODS()")
print('    among trees:', W, flush=True)
t.check('(there is a wood out of the town to stand in)', bool(W), W)
if not W:
    t.done()

# ---------------------------------------------------------------- sway
if 'sway' in want:
    t.js("(([x, y]) => { SKY('clear', 0); go(x, y); for (let i = 0; i < 12; i++) tick(); render(1); return 1; })(%s)" % json.dumps(W[:2]))
    # (every thing in the squares about the warden, over two hundred ticks: the furthest each kind leans, how many
    #  different leans a tree takes, and which way they lean on the whole)
    LEAN = """(w => { const C = HC, u = HU.cmd, cx = Math.floor((u.x - C.x0) / 256), cy = Math.floor((u.y - C.y0) / 256), L = []; for (let j = cy - 1; j <= cy + 1; j++) for (let i = cx - 1; i <= cx + 1; i++) if (i >= 0 && j >= 0 && i < C.W >> 8 && j < C.H >> 8) for (const q of hThings(i, j)) L.push(q);
      const r = { tall: 0, low: 0, still: 0, sum: 0, n: 0, kinds: new Set(), trees: 0, lows: 0, stills: 0, moved: 0 }; const seen = new Map();
      for (let s = 0; s < 240; s++) { hSwayTick(); if (w !== null) WIND(w);
        for (const q of L) { const k = hSwayK(q), n = hSwayNow(q); if (!k) { r.still = Math.max(r.still, Math.abs(n)); if (!s) r.stills++; continue; }
          if (k > .9) { r.tall = Math.max(r.tall, Math.abs(n)); r.sum += n; r.n++; if (!s) r.trees++; let S = seen.get(q); if (!S) seen.set(q, S = new Set()); S.add(n); } else { r.low = Math.max(r.low, Math.abs(n)); if (!s) r.lows++; } } }
      for (const S of seen.values()) if (S.size > 1) r.moved++; r.mean = +(r.sum / Math.max(1, r.n)).toFixed(2); delete r.kinds; delete r.sum; delete r.n; return r; })"""
    calm = t.js(LEAN + "(.1)"); gale = t.js(LEAN + "(1)")
    print('    a light air:', calm, ' a gale:', gale, flush=True)
    t.check('in a light air the trees sway a little, each of them, and what is low hardly at all', calm['trees'] >= 30 and 1 <= calm['tall'] <= 2 and calm['moved'] >= calm['trees'] * .9 and calm['low'] <= 1, calm)
    t.check('in a gale they bend hard, the way it blows, and the bushes and flowers with them', gale['tall'] == 4 and gale['mean'] > .8 and (gale['low'] >= 1 or gale['lows'] == 0), gale)
    t.check('a rock, a stump, a fallen trunk never moves', calm['still'] == 0 and gale['still'] == 0, [calm['stills'], gale['stills']])
    # (the wind is the sky's: a gale blows hard, a clear sky lightly)
    o = t.js("(() => { const r = {}; SKY('gale', 1); for (let i = 0; i < 14; i++) tick(); r.gale = HSWAY.wq; SKY('clear', 0); for (let i = 0; i < 14; i++) tick(); r.clear = HSWAY.wq; return r; })()")
    t.check('a gale blows hard in the leaves and a clear sky lightly', o['gale'] >= 13 and 1 <= o['clear'] <= 5, o)
    # (a picture put down leaning: its foot where it was, its top that far over, every row as it was but for where it lies)
    o = t.js("""(() => { const s = hearthSprite('wild', 5, 3), w = s.cv.width, h = s.cv.height, [a, ax] = mk(w + 12, h), [b, bx] = mk(w + 12, h); ax.drawImage(s.cv, 6, 0); hSwayPut(bx, s.cv, 6, 0, 3);
      const A = ax.getImageData(0, 0, w + 12, h).data, B = bx.getImageData(0, 0, w + 12, h).data, W4 = (w + 12) * 4, off = []; let ok = true;
      for (let y = 0; y < h; y++) { let any = false; for (let x = 0; x < w + 12 && !any; x++) if (A[y * W4 + x * 4 + 3]) any = true; if (!any) continue;   // (a row with nothing in it lies anywhere)
        let d = null; for (let k = 0; k <= 3 && d === null; k++) { let same = true; for (let x = 0; x < w + 12 - k && same; x++) for (let c = 0; c < 4; c++) if (A[y * W4 + x * 4 + c] !== B[y * W4 + (x + k) * 4 + c]) { same = false; break; } if (same) d = k; } if (d === null) ok = false; off.push(d); }
      let down = true; for (let y = 1; y < off.length; y++) if (off[y] > off[y - 1]) down = false;
      return { ok, top: off[0], foot: off[off.length - 1], still: off.filter(d => d === 0).length / off.length, down, back: (() => { const [c2, x2] = mk(w + 12, h); hSwayPut(x2, s.cv, 6, 0, 0); const D = x2.getImageData(0, 0, w + 12, h).data; for (let i = 0; i < D.length; i++) if (D[i] !== A[i]) return false; return true; })() }; })()""")
    t.check('a tree drawn leaning: its foot where it was, its top over, each row whole, and the lean falling off toward the ground', o['ok'] and o['top'] == 3 and o['foot'] == 0 and o['still'] >= .2 and o['down'] and o['back'], o)
    t.js("WIND(1); for (let i = 0; i < 3; i++) render(1)"); t.shot('hearth_sway_gale.png')
    p = t.js("(() => { SETTINGS.fx = 'plain'; const r = " + LEAN + "(null); SETTINGS.fx = 'full'; hSwayTick(); return r; })()")
    t.check('with EFFECTS: PLAIN nothing sways', p['tall'] == 0 and p['low'] == 0, p)

# ---------------------------------------------------------------- strips
if 'strips' in want:
    t.js("(([x, y]) => { SKY('clear', 0); go(x, y); for (let i = 0; i < 12; i++) tick(); render(1); return 1; })(%s)" % json.dumps(W[:2]))
    # (two frames of the same instant, the clock and the dice held: one with strips and one without, as hearth/perf.py
    #  takes them; here in a hard wind, every tree leaning)
    DIFF = """(() => { const now = performance.now; const t0 = now.call(performance); performance.now = () => t0;
      const K = BALANCE_CONFIG.perf.strip; const grab = () => ctx.getImageData(0, 0, cv.width, cv.height).data; render(1); grab(); grab(); grab();
      const rnd = Math.random; let seed = 7; const fake = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      const frame = on => { K.on = on; Math.random = fake; for (let i = 0; i < 12; i++) render(1); seed = 7; render(1); Math.random = rnd; return grab(); };
      const A = frame(false), B = frame(false), Cc = frame(true); const st = [HSTRIP.on, HSTRIP.part, HSTRIP.one];
      performance.now = now; K.on = true;
      let ab = 0, ac = 0, big = 0, most = 0; for (let i = 0; i < A.length; i += 4) { if (A[i] !== B[i] || A[i + 1] !== B[i + 1] || A[i + 2] !== B[i + 2]) ab++; const d = Math.max(Math.abs(A[i] - Cc[i]), Math.abs(A[i + 1] - Cc[i + 1]), Math.abs(A[i + 2] - Cc[i + 2])); if (d) { ac++; most = Math.max(most, d); if (d > 2) big++; } }
      return { same: ab, differ: ac, most, over: big, bands: st, px: A.length / 4 }; })()"""
    def same(where, wind):
        t.js("WIND(%s)" % wind)
        d = t.js(DIFF)
        t.check(where + ': the picture with strips is the picture without (a soft shadow may round one step off)', d['same'] == 0 and d['over'] == 0 and d['most'] <= 2 and d['differ'] < d['px'] * .01, d)
        return d
    d = same('among trees in a gale', 1)
    t.check('...and there some bands are strips, whole or in part', d['bands'][0] + d['bands'][1] >= 3, d['bands'])
    lean = t.js("(() => { let n = 0, m = 0; for (const S of HSTRIP.m.values()) if (S.cv && S.used === HSTRIP.f && S.sw) for (const q of S.pl) { m++; if (hSwayLean(S.sw, q[1], q[0], hSwayK(q))) n++; } return [n, m]; })()")
    t.check('...painted with their trees leaning', lean[0] > lean[1] * .5 and lean[1] > 10, lean)
    same('in a breeze', .3)
    # (the wind moves on: every band a step further. So many strips a frame are painted again, the longest waiting
    #  first, until none is left; and then none, for as long as nothing changes)
    o = t.js("""(() => { let n = 0; const f0 = hStripPaint; hStripPaint = function (S) { n++; return f0.apply(this, arguments); }; const per = [], K = BALANCE_CONFIG.perf.strip;
      try { for (let i = 0; i < 4; i++) render(1); const live = [...HSTRIP.m.values()].filter(S => S.cv && S.used === HSTRIP.f).length;
        HSWAY.t += K.step; HSWAY.pb.clear(); for (let i = 0; i < 14; i++) { n = 0; render(1); per.push(n); }
        const waited = [...HSTRIP.m.values()].filter(S => S.used === HSTRIP.f && S.sf).length;
        return { live, per, most: Math.max(...per), sum: per.reduce((a, b) => a + b, 0), last: per.slice(-3), waited }; } finally { hStripPaint = f0; } })()""")
    print('    strips painted again, frame by frame:', o, flush=True)
    t.check('as the wind moves on, no more than so many strips are painted again in a frame', 1 <= o['most'] <= K['sway'], [o['per'], K['sway']])
    t.check('...every one of them in its turn, and then no more while nothing changes', 1 <= o['sum'] <= o['live'] and o['last'] == [0, 0, 0] and o['waited'] == 0, o)
    same('after it', 1)
    # (with EFFECTS: PLAIN they are painted upright once, and never again)
    o = t.js("""(() => { let n = 0; const f0 = hStripPaint; hStripPaint = function (S) { n++; return f0.apply(this, arguments); };
      try { SETTINGS.fx = 'plain'; hSwayTick(); for (let i = 0; i < 14; i++) render(1); const first = n; n = 0; for (let i = 0; i < 40; i++) { hSwayTick(); render(1); } const upright = [...HSTRIP.m.values()].filter(S => S.cv && S.used === HSTRIP.f).every(S => S.sw === null && S.sg === 0);
        return { first, after: n, upright }; } finally { hStripPaint = f0; SETTINGS.fx = 'full'; hSwayTick(); } })()""")
    t.check('with EFFECTS: PLAIN the strips are painted upright once and left so', o['first'] >= 1 and o['after'] == 0 and o['upright'], o)

# ---------------------------------------------------------------- grass
if 'grass' in want:
    o = t.js("""(() => { const C = HC, N = HNAT, m = hMid(); let T = null;
      for (let cy = 0; cy < (C.H >> 8) && !T; cy++) for (let cx = 0; cx < (C.W >> 8) && !T; cx++) for (const q of hNatChunk(cx, cy)) if (q[2] === 0) { T = q; break; }
      if (!T) return null; const seen = []; const f0 = hNatSpr; hNatSpr = function (k, v, fr) { seen.push(fr); return f0.apply(this, arguments); };
      const top = fr => { const s = f0(T[2], T[3], fr), d = s.getContext('2d').getImageData(0, 0, s.width, s.height).data; for (let y = 0; y < s.height; y++) for (let x = 0; x < s.width; x++) if (d[(y * s.width + x) * 4 + 3]) return s.height - y; return 0; };
      const r = { frames: {}, tall: {} }; const life = 12000, w0 = HWX.wind;
      try { HWX.wind = .8;
        for (const [name, k] of [['flat', .5], ['up1', .86], ['up2', .91], ['up3', .97]]) { const S = new Set(); for (let s = 0; s < 400; s += 7) { N.t += 7; N.flat.set(T[4], [N.t - Math.round(k * life), 1, life]); seen.length = 0; hNatDraw(ctx, T); S.add(seen[0]); } r.frames[name] = [...S].sort((a, b) => a - b); }
        N.flat.delete(T[4]); const S = new Set(); for (let s = 0; s < 400; s += 7) { N.t += 7; seen.length = 0; hNatDraw(ctx, T); S.add(seen[0]); } r.frames.standing = [...S].sort((a, b) => a - b);
      } finally { hNatSpr = f0; HWX.wind = w0; ctx.setTransform(1, 0, 0, 1, 0, 0); }
      r.tall = { flat: top(8), up1: top(18), up2: top(23), up3: top(28), standing: top(2) }; return r; })()""")
    print('    grass:', o, flush=True)
    t.check('(there is tall grass somewhere)', bool(o), o)
    if o:
        F, T = o['frames'], o['tall']
        t.check('tall grass walked flat lies flat, and does not stir', F['flat'] == [8], F)
        t.check('getting up, it sways: in each of three stages it leans this way and that', all(len(F[k]) >= 2 and min(F[k]) >= 16 + i * 5 and max(F[k]) <= 20 + i * 5 for i, k in enumerate(['up1', 'up2', 'up3'])), F)
        t.check('...each stage taller than the last, between lying flat and standing', T['flat'] < T['up1'] < T['up2'] < T['up3'] < T['standing'], T)
        t.check('standing, it sways as it did', len(F['standing']) >= 2 and max(F['standing']) <= 4, F)

# ---------------------------------------------------------------- shake
if 'shake' in want:
    B = t.js("(() => { const q = FIND(q => q[2] === 'tree' && q[3] === 2, (q, A) => LANE(q, 44, 44, A)); return q && [q[1], q[0]]; })()")
    print('    a bush to walk through:', B, flush=True)
    t.check('(there is a bush on open ground to walk through)', bool(B), B)
    if B:
        o = t.js("""(([bx, by]) => { const u = HU.cmd, r = {}; SKY('clear', 0); WIND(0); const tread = hNatTread; hNatTread = () => {};
          const T = hThings(Math.floor((bx - HC.x0) / 256), Math.floor((by - HC.y0) / 256)).find(q => q[1] === bx && q[0] === by), key = hSwayKey(bx, by), calm = () => { WIND(0); return hSwayNow(T); };
          try { go(bx - 36, by - 2); for (let i = 0; i < 3; i++) { tick(); WIND(0); } r.before = calm(); heard.length = 0; const L = []; let hit = -1; keys.KeyD = true;
            for (let i = 0; i < 70; i++) { tick(); WIND(0); if (hit < 0 && HSWAY.shake.has(key)) hit = i; if (hit >= 0) L.push(hSwayNow(T)); if (u.x > bx + 30) break; }
            keys.KeyD = false; r.hit = hit; r.at = Math.round(u.x - bx); r.leans = L.slice(0, 30); r.rustle = heard.filter(k => k === 'rustle').length; r.leaves = heard.filter(k => k === 'leaves').length;
            for (let i = 0; i < 40; i++) { tick(); WIND(0); } r.after = calm(); r.still = hThings(Math.floor((bx - HC.x0) / 256), Math.floor((by - HC.y0) / 256)).some(q => q[1] === bx && q[0] === by && q[2] === 'tree' && q[3] === 2); r.flat = HNAT.flat.size;
          } finally { keys.KeyD = false; hNatTread = tread; } return r; })(%s)""" % json.dumps(B))
        print('   ', o, flush=True)
        L = o['leans']
        t.check('a bush walked through shakes: this way and that, and less each time', o['hit'] >= 0 and len(L) >= 20 and max(L) >= 1 and min(L) <= -1 and max(abs(v) for v in L[:8]) >= 2 and max(abs(v) for v in L[20:] or [0]) <= 1, o)
        t.check('...it is heard, a rustle', o['rustle'] >= 1, o)
        t.check('...and it springs back: a bush still, as it stood', o['before'] == 0 and o['after'] == 0 and o['still'], o)
    TT = t.js("(() => { const q = FIND(q => hSwayK(q) > .9 && q[2] !== 'wild' || (q[2] === 'wild' && (q[3] === 2 || q[3] === 3)), (q, A) => LANE(q, 40, 40, A)); return q && [q[1], q[0]]; })()")
    print('    a tree to push past:', TT, flush=True)
    t.check('(there is a tree with open ground about it)', bool(TT), TT)
    if TT:
        o = t.js("""(([bx, by]) => { const u = HU.cmd, r = {}; SKY('clear', 0); WIND(0); const tread = hNatTread; hNatTread = () => {}; const key = hSwayKey(bx, by);
          try { go(bx - 30, by - 2); for (let i = 0; i < 3; i++) tick(); heard.length = 0; keys.KeyD = true; let hit = false; for (let i = 0; i < 60; i++) { tick(); if (HSWAY.shake.has(key)) hit = true; if (u.x > bx + 24) break; } keys.KeyD = false;
            r.hit = hit; r.leaves = heard.filter(k => k === 'leaves').length; r.rustle = heard.filter(k => k === 'rustle').length; } finally { keys.KeyD = false; hNatTread = tread; } return r; })(%s)""" % json.dumps(TT))
        print('   ', o, flush=True)
        t.check('a tree pushed past stirs, and its leaves are heard', o['hit'] and o['leaves'] >= 1, o)

# ---------------------------------------------------------------- stumble
if 'stumble' in want:
    R = t.js("(() => { const q = FIND(q => q[2] === 'tree' && q[3] === 4, (q, A) => LANE(q, 90, 50, A)); return q && [q[1], q[0], hearthSprite(q[2], q[3], q[4]).cv.width]; })()")
    print('    a rock to run at:', R, flush=True)
    t.check('(there is a rock on open ground with a run up to it)', bool(R), R)
    if R:
        # RUN(dy, run, load): from the west, along a line dy off the rock's middle, running or walking, laden or not:
        # whether they stumbled, what it cost, how they were pitched tick by tick, and how they stood
        t.js("""(() => { window.RUN = (bx, by, dy, run, load, hp) => { const u = HU.cmd, g = HS.gear, r = {}, g0 = [g.a, g.w, g.sh]; SKY('clear', 0); for (const k of HRES) HS.pack[k] = 0;
            if (load) { g.a = 3; g.w = 3; g.sh = 1; HS.pack.wood = hPackCap(); } else { g.a = 0; g.w = 0; g.sh = 0; } r.load = +hTripLoad().toFixed(2);
            go(bx - 70, by - 2 + dy); if (hp) u.hp = hp; HSWAY.tripT = 0; u.trip = null; for (let i = 0; i < 2; i++) tick(); const hp0 = u.hp; heard.length = 0; keys.KeyD = true; if (run) keys.ShiftLeft = true;
            const tilt = [], pose = new Set(), st = new Set(); let at = -1, n = 0, sp0 = 0, sp1 = 0;
            try { for (let i = 0; i < 150 && u.x < bx + 40; i++) { const x0 = u.x; tick(); if (u.trip && at < 0) { at = i; r.where = [Math.round(u.x - bx), Math.round(u.y - by)]; sp0 = u.x - x0; }
                if (u.trip) { TOWN.al = 0; tilt.push(+hTripTilt(u).toFixed(3)); pose.add(hFrameOf(u)[0]); st.add(u.st); n++; if (n === 12) sp1 = u.x - x0; } }
            } finally { keys.KeyD = false; keys.ShiftLeft = false; }
            r.trip = at >= 0; r.cost = Math.round(hp0 - u.hp); r.left = u.hp; r.tilt = tilt; r.pose = [...pose]; r.st = [...st]; r.heard = heard.filter(k => k === 'stumble').length; r.ticks = n; r.slow = [+sp0.toFixed(2), +sp1.toFixed(2)]; r.past = u.x > bx + 30; r.dead = !!u.dead;
            g.a = g0[0]; g.w = g0[1]; g.sh = g0[2]; for (const k of HRES) HS.pack[k] = 0; u.trip = null; return r; }; return 1; })()""")
        run = lambda dy, r, load, hp=0: t.js("RUN(%s, %s, %s, %s, %s, %s)" % (R[0], R[1], dy, 'true' if r else 'false', 'true' if load else 'false', hp))
        a = run(0, True, False); print('    running at it:', a, flush=True)
        t.check('running straight on to a rock, the warden stumbles, and it is heard', a['trip'] and a['heard'] == 1 and abs(a['where'][0]) <= R[2] / 2 + 2, a)
        T = a['tilt']
        t.check('...pitched over and upright again without a jerk', len(T) >= TR['ticks'] - 2 and max(T) >= TR['tilt'] * .93 and T[-1] < .08 and max(abs(T[i + 1] - T[i]) for i in range(len(T) - 1)) <= TR['tilt'] * .3 and T.index(max(T)) < len(T) / 2, T)
        t.check('...on their feet throughout, slowed, and running on', a['pose'] == ['w'] and a['st'] == ['idle'] and a['slow'][1] < 1.45 and a['past'] and not a['dead'], a)
        t.check('...with a knock, carrying nothing: the least of it', a['cost'] == TR['dmg'][0] and a['load'] == 0, a)
        b = run(0, True, True); print('    laden:', b, flush=True)
        t.check('the more they carry, the worse the knock: laden with all they can wear and carry, the most of it', b['trip'] and b['cost'] == TR['dmg'][1] and b['load'] == 1, b)
        c = run(0, True, True, 3); print('    with little left:', c, flush=True)
        t.check('it never takes the last of them', c['trip'] and c['left'] >= 1 and not c['dead'], c)
        d = run(0, False, False); print('    walking:', d, flush=True)
        t.check('walking, they step over it', not d['trip'] and d['cost'] == 0 and d['past'], d)
        e = run(R[2] / 2 + 9, True, False); print('    running past its side:', e, flush=True)
        t.check('running past its side, they do not stumble', not e['trip'] and e['past'], e)
        # (and not twice in a breath: straight back at it, at once)
        f = t.js("""(([bx, by]) => { const u = HU.cmd, r = {}; go(bx - 60, by - 2); HSWAY.tripT = 0; u.trip = null; keys.KeyD = true; keys.ShiftLeft = true; let n = 0, first = -1;
          try { for (let i = 0; i < 80; i++) { tick(); if (u.trip && first < 0) { first = i; n++; } } keys.KeyD = false; keys.KeyA = true; u.trip = null; let again = false; for (let i = 0; i < 60; i++) { tick(); if (u.trip) again = true; }
            r.first = first; r.again = again; r.wait = HSWAY.tripT - HU.t; } finally { keys.KeyD = keys.KeyA = keys.ShiftLeft = false; } return r; })(%s)""" % json.dumps(R[:2]))
        t.check('nor twice in a breath', f['first'] >= 0 and not f['again'], f)
        t.js("(([bx, by]) => { const u = HU.cmd; go(bx - 60, by - 2); HSWAY.tripT = 0; u.trip = null; keys.KeyD = true; keys.ShiftLeft = true; for (let i = 0; i < 80 && !u.trip; i++) tick(); for (let i = 0; i < 9; i++) tick(); keys.KeyD = keys.ShiftLeft = false; render(1); return 1; })(%s)" % json.dumps(R[:2]))
        t.shot('hearth_sway_stumble.png')

# ---------------------------------------------------------------- looks
if 'looks' in want:
    o = t.js("""(() => { const leaf = new Set([...HPAL.leaf, ...HPAL.wood, ...HNAT_P.flat()].map(c => c.toLowerCase())), rgb = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)], greens = [...leaf].map(rgb);
      const cols = cv2 => { const d = cv2.getContext('2d').getImageData(0, 0, cv2.width, cv2.height).data, S = new Set(); for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 250) { const r = d[i], g = d[i + 1], b = d[i + 2]; if (!(g > r + 8 && g > b + 8) && Math.max(r, g, b) > 150 && Math.max(r, g, b) - Math.min(r, g, b) > 36) S.add((r >> 5) + ',' + (g >> 5) + ',' + (b >> 5)); } return S; };
      const r = {}, bush = new Set(), bh = [], bw = [], fl = new Set(), fc = new Set(), bc = new Set();
      for (let s = 0; s < 240; s++) { const b = hearthSprite('tree', 2, s); bush.add(b.cv.width + 'x' + b.cv.height); bh.push(b.cv.height); bw.push(b.cv.width); for (const c of cols(b.cv)) bc.add(c); const f = hearthSprite('wild', 8, s); fl.add(f.cv.width + 'x' + f.cv.height); for (const c of cols(f.cv)) fc.add(c); }
      r.bush = { sizes: bush.size, h: [Math.min(...bh), Math.max(...bh)], w: [Math.min(...bw), Math.max(...bw)], colours: bc.size }; r.flowers = { sizes: fl.size, colours: fc.size };
      const tc = new Set(), ts = new Set(); for (let v = 0; v < 16; v++) { const s = hNatSpr(1, v, 2); for (const c of cols(s)) tc.add(c); }
      r.tufts = { colours: tc.size }; r.palette = HNAT_FL.length; return r; })()""")
    print('    looks:', o, flush=True)
    t.check('bushes are of several kinds and sizes, small to broad, and none so tall as to be a tree', o['bush']['sizes'] >= 8 and o['bush']['h'][0] <= 7 and 12 <= o['bush']['h'][1] <= 18 and o['bush']['w'][0] <= 10 and o['bush']['w'][1] >= 19, o['bush'])
    t.check('flowers stand in clumps of several shapes and of many colours', o['flowers']['sizes'] >= 4 and o['flowers']['colours'] >= 7, o['flowers'])
    t.check('the grass in flower is of many colours too', o['tufts']['colours'] >= 7 and o['palette'] >= 12, o)
    # (a sheet of them, to be looked at: bushes, flowers, tufts in flower, and the birds)
    t.js("""(() => { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#4f7f3a'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.imageSmoothingEnabled = false; ctx.setTransform(3, 0, 0, 3, 0, 0);
      for (let s = 0; s < 42; s++) { const b = hearthSprite('tree', 2, s); ctx.drawImage(b.cv, 6 + (s % 14) * 29, 22 + Math.floor(s / 14) * 22 - b.cv.height); }
      for (let s = 0; s < 56; s++) { const f = hearthSprite('wild', 8, s); ctx.drawImage(f.cv, 6 + (s % 28) * 15, 96 + Math.floor(s / 28) * 20 - f.cv.height); }
      for (let v = 0; v < 16; v++) { const g = hNatSpr(1, v, 2); ctx.drawImage(g, 2 + v * 26, 124); const g2 = hNatSpr(1, v, 23); ctx.drawImage(g2, 2 + v * 26, 146); }
      for (let k = 0; k < HBIRD_C.length; k++) for (let f = 0; f < 3; f++) ctx.drawImage(hBirdSpr(2, f, k), 6 + k * 50 + f * 15, 172);
      ctx.setTransform(1, 0, 0, 1, 0, 0); return 1; })()""")
    t.pg.screenshot(path=shot('hearth_sway_looks.png'))

# ---------------------------------------------------------------- flock
if 'flock' in want:
    o = t.js("""(() => { const N = HNAT, r = {}, sizes = [], kinds = new Set(); SKY('clear', 0); G.clock = .3; updateSun(); go(hMid(), 300); render(1);
      const one = () => { N.flock = null; for (let i = 0; i < 200 && !N.flock; i++) { N.flockT = 1; hFlockTick(); } return N.flock; };
      for (let i = 0; i < 300; i++) { const F = one(); if (!F) break; sizes.push(F.b.length); for (const b of F.b) kinds.add(b.c); }
      r.n = sizes.length; r.least = Math.min(...sizes); r.most = Math.max(...sizes); r.kinds = kinds.size; r.big = sizes.filter(n => n >= 15).length; r.alone = sizes.filter(n => n === 1).length;
      // (followed: the view goes with it for a minute, long after it would once have gone; then the view stays, and it flies out of it)
      const F = one(); let lost = -1; for (let i = 0; i < 3600; i++) { hFlockTick(); if (!N.flock) { lost = i; break; } TOWN.vl = F.x - TOWN.vw / 2; TOWN.vt = F.y - 95 - TOWN.vh / 2; }
      r.followed = lost; let gone = -1; for (let i = 0; i < 1200; i++) { hFlockTick(); if (!N.flock) { gone = i; break; } } r.gone = gone; render(1); return r; })()""")
    print('    flocks:', o, flush=True)
    t.check('a flock is one bird, a few, or a swarm of two dozen', o['n'] == 300 and o['least'] == 1 and 17 <= o['most'] <= 24 and o['big'] >= 20 and o['alone'] >= 5, o)
    t.check('...of several kinds', o['kinds'] >= 6, o)
    t.check('it is there for as long as it is in sight, however long it is followed', o['followed'] == -1, o)
    t.check('...and gone once it has flown out of it', 0 <= o['gone'] < 1200, o)
    # (a small bird put up: on the wing until it is out of the picture, and not gone before)
    o = t.js("""(() => { const A = HTINY, u = HU.cmd, r = {}; go(hMid(), 300); render(1); A.b.length = 0; const b = hTinyBird(u.x + 40, u.y + 10, 'sparrow', true); hTinyUp(b, -1, 0, false);
      let n = 0, seenAll = true, a = 1; while (n < 2000 && hTinyFly(b, u)) { n++; if (n > 40 && !hTinySeen(b)) seenAll = false; a = Math.min(a, b.a); }
      r.ticks = n; r.seen = hTinySeen(b); r.whole = a; r.inSight = seenAll; return r; })()""")
    print('    a small bird put up:', o, flush=True)
    t.check('a small bird put up flies until it is out of sight: whole all the way, and not gone before', 96 < o['ticks'] < 1500 and not o['seen'] and o['whole'] == 1 and o['inSight'], o)
t.shot('hearth_sway.png')
t.done()
