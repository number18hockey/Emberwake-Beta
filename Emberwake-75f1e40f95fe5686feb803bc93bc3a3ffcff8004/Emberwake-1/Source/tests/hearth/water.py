# Water (game/16-hearth: 10-country.js hDepthAt and hWaterCol, 66-lands.js wading and swimming, 97-small.js the fish, the
# silver and the wind's strokes, 65-weather.js the wind; its numbers in game/00-balance/1-balance.js, water and tiny).
# Checked here, a part at a time (each named on the command line runs alone; none named, all of them):
#   edge    nobody swims on land: on the dry ground of a tile that counts as water they stand as on any other; and at the
#           water's very edge they stand in it, a little lower
#   wade    walked into, it takes them lower with every step, slows them, and is heard; they swim where it is deep, and
#           are on their feet again a little before that, going out
#   colour  the water's colours run into one another from the pale shallows to the dark middle, with nothing ruled
#   breath  swimming costs a little breath, less than running; treading water (SPACE) a little more, and it keeps the
#           head up, bobbing; no breath comes back in the water; kept still they go under; with no breath left there is
#           no treading water, and swimming is slow
#   fish    shadows under the water, the bigger ones only where it is deep; they leap, more often out in the deep, with a
#           splash as big as the fish; one that comes down on a swimmer costs a little, by its size, never the last of a
#           life, and bounces off; and none of it is aimed
#   night   there is no moon in the water; on some days, by the day's number, it lies silver in patches, brighter, and
#           only where there is water: by daylight, and more of it after dark; never in the rain
#   wind    the wind draws strokes on the water, more of them in a gale, going its way; it is the same wind for everyone
#   others  those who cannot swim wade at its margins, to the waist at the most
#   sounds  the water's own sounds are there, soft ones; a bigger fish's splash is louder
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town
SOUND = open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers', 'sound.js'), encoding='utf-8').read()
PARTS = ['edge', 'wade', 'colour', 'breath', 'fish', 'night', 'wind', 'others', 'sounds']
want = [a for a in sys.argv[1:] if a in PARTS] or PARTS

# a quiet town on a fair morning; nobody comes, nothing prowls. heard: every sound asked for since it was last emptied.
# go(x, y): the warden stands there, whole, and the view with them. LAKE(): the deepest water of a lake that can be walked
# into from its west shore, with nothing in the way, a shore that shelves gently (32 pixels and more of wading) and deep
# water on past it: { x, y, d, shore, wade } (shore: the last dry step west of it, on the same line; every run has a
# country of its own, and some lakes go down steeply). AT(L, d): the first place on that line, going in, where it is that deep. DIP(who): how far down the picture has
# them, in pixels (0: not in the water at all). INAIR(): how much of a leaping fish is in the picture, in pixels
SETUP = """(() => { HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; HS.told.night1 = 2; HS.life.next = 1e9; HVIL.fest = 0; HS.fuel = 1; G.clock = .3; updateSun();
  window.hWayTick = () => {}; window.hSitesTick = () => {};
  window.heard = []; const s0 = sfx; sfx = function (n) { heard.push(n); return s0.apply(this, arguments); };
  window.go = (x, y) => { const u = HU.cmd; u.x = u.px = x; u.y = u.py = y; u.kx = u.ky = 0; u.mx = null; u.hp = u.maxhp; u.inv = 0; u.stam = 100; HSWIM.sink = 0; TOWN.snap = 1; hFogReveal(x, y, 700); };
  window.LAKE = () => { if (window.__lake) return window.__lake; const C = HC, road = (x, y) => hMapAt(C.rd, x - C.x0, y - C.y0) < 230, open = (x, y) => { HSWIM.me = true; try { return !hFree(x, y, 5, 0); } finally { HSWIM.me = false; } };
    const west = (x, y) => { while (hDepthAt(x, y) > 0) { if (road(x, y) || !open(x, y)) return null; x--; } for (const d of [0, 6, 12, 18]) if (road(x - d, y) || hDepthAt(x - d - 1, y) > 0 || hFree(x - d, y, 6, 0)) return null; return x; };
    const wade = (sx, x, y) => { let n = 0; while (sx + n < x && hDepthAt(sx + n, y) < BALANCE_CONFIG.water.deep) n++; return n; };   // (how far it is waded from that shore before it is swum)
    let best = null; for (let y = C.y0 + 200; y < C.y0 + C.H - 200; y += 16) for (let x = C.x0 + 200; x < C.x0 + C.W - 200; x += 16) { if (hMapAt(C.wt, x - C.x0, y - C.y0) < 200 || hColdAt(x, y) > .1 || hInTown(x - hMid(), y)) continue; const d = hDepthAt(x, y); if (d <= 13.5 || (best && d <= best[2])) continue;
      if (C.sites.some(s => Math.hypot(s.x - x, s.y - y) < s.r + 260) || hDepthAt(x + 30, y) < 9 || hDepthAt(x - 20, y) < 13.2) continue; const sx = west(x, y); if (sx === null || wade(sx, x, y) < 32) continue; best = [x, y, d, sx, wade(sx, x, y)]; }
    return window.__lake = best && { x: best[0], y: best[1], d: best[2], shore: best[3], wade: best[4] }; };
  window.AT = (L, d) => { let x = L.shore; while (hDepthAt(x, L.y) < d && x < L.x) x += .5; return x; };
  window.DIP = who => { who = who || HU.cmd; const f0 = hUnitDraw, seen = []; hUnitDraw = function (c, u, x, y) { if (u === who) seen.push([HSWIM.dr, y]); return f0.apply(this, arguments); }; try { render(1); render(1); } finally { hUnitDraw = f0; }
    const a = seen.filter(q => !q[0]), b = seen.filter(q => q[0]); return a.length && b.length ? Math.round(b[b.length - 1][1] - a[a.length - 1][1]) : 0; };
  window.INAIR = () => { const f = HU.fx.find(q => q.k === 'fish'); if (!f) return 0; const [v, g] = mk(160, 160); g.translate(80 - Math.round(f.x), 120 - Math.round(f.y)); HFXK.fish(g, f, f.t / f.life, f.t); const d = g.getImageData(0, 0, 160, 160).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 20) n++; return n; };
  window.FISH = (x, y, sz, a) => ({ x, y, a: a || 0, va: 0, sz, t: 0, age: 100, ph: 0, bad: 0, d: hTinyDeep(x, y), j: null });
  for (let i = 0; i < 30; i++) tick(); render(1); return 1; })()"""
# (every run has a country of its own, and now and then one has no such lake: then another world, six at the most, as
# helpers/hearth.py takes another for a den at home)
for world in range(6):
    t = Town()
    t.step(30); t.grow()
    t.js(SETUP)
    L = t.js("LAKE()")
    if L or world == 5:
        break
    print('(this world has no lake that shelves gently from a west shore: another one)', flush=True)
    t.b.close(); t.pw.stop()
print('    the lake:', L, flush=True)
t.check('(there is a lake to walk into: deep in its middle, with a shore to stand on)', bool(L) and L['d'] > 13.5, L)
if not L:
    t.done()
K = t.js("BALANCE_CONFIG.water")
F = t.js("BALANCE_CONFIG.tiny.fish")

if 'edge' in want:
    o = t.js("""(() => { const C = HC, tw = C.tw, u = HU.cmd, out = { wet: 0, dry: 0, tried: 0, bad: [] }, spots = [];
      for (let o = 0; o < C.k.length; o++) { if (C.k[o] !== HK.water) continue; const x0 = C.x0 + (o % tw) * 16, y0 = C.y0 + ((o / tw) | 0) * 16; if (hInTown(x0 - hMid(), y0) || hColdAt(x0, y0) > .1) continue;
        for (let j = 2; j < 16; j += 4) for (let i = 2; i < 16; i += 4) { if (hDepthAt(x0 + i, y0 + j) > 0) out.wet++; else { out.dry++; if (hh(o, i, j) < .012) spots.push([x0 + i, y0 + j]); } } }
      for (const [x, y] of spots.slice(0, 60)) { go(x, y); heard.length = 0; for (let i = 0; i < 3; i++) tick(); if (Math.hypot(u.x - x, u.y - y) > 1.5 || hDepthAt(u.x, u.y) > 0) continue; out.tried++;
        const dip = DIP(), slow = hSlowAt(u.x, u.y, 1); if (HSWIM.in || HSWIM.k > 0 || hSwimOf(u) || dip !== 0 || slow !== 1 || /wade|swim/.test(heard.join())) out.bad.push([Math.round(x), Math.round(y), HSWIM.in, HSWIM.k, dip, slow, heard.join()]); }
      return out; })()""")
    t.check('the tiles that count as water have dry ground on them too, along the shore', o['dry'] > 200 and o['wet'] > o['dry'], [o['wet'], o['dry']])
    t.check('nobody swims on it: they stand there as on any ground, as tall, as fast, and unheard', o['tried'] >= 15 and o['bad'] == [], [o['tried'], o['bad'][:4]])
    o = t.js("""(() => { const L = LAKE(), u = HU.cmd, out = []; for (const d of [.05, .5, 1]) { go(AT(L, d), L.y); for (let i = 0; i < 3; i++) tick(); out.push([+hDepthAt(u.x, u.y).toFixed(2), HSWIM.in, +HSWIM.k.toFixed(2), DIP()]); } return out; })()""")
    t.check('at the water\'s edge they stand in it, a little lower, and do not swim', all(not q[1] and 0 < q[2] < .25 and q[3] <= 2 for q in o) and o[-1][3] >= 1, o)

if 'wade' in want:
    # (stood at each depth in turn: how deep it is there, how far in they count as being (0 to 1), whether they swim, how far
    # down the picture has them, and how many times slower they go)
    o = t.js("""(() => { const L = LAKE(), u = HU.cmd, rows = []; for (const d of [.9, 1.75, 3.5, 5.25, 6.6, 7.5, 10]) { go(AT(L, d), L.y); for (let i = 0; i < 3; i++) tick(); HSWIM.sink = 0; rows.push([+hDepthAt(u.x, u.y).toFixed(2), +HSWIM.k.toFixed(2), HSWIM.in, DIP(), +hSlowAt(u.x, u.y, 1).toFixed(2)]); } return rows; })()""")
    print('   ', o, flush=True)
    wading = [q for q in o if q[0] < K['deep']]
    t.check('the further in, the lower they stand: a step down for each of five depths, to the neck', len(wading) == 5 and all(b[3] > a[3] for a, b in zip(wading, wading[1:])) and wading[0][3] >= 1 and all(b[3] >= a[3] for a, b in zip(o, o[1:])) and o[-1][3] >= 8, [q[3] for q in o])
    t.check('they swim where it is deep, %d pixels in from the edge, and nowhere short of it' % K['deep'], all(q[2] == (q[0] >= K['deep']) for q in o) and o[-1][2] is True, [[q[0], q[2]] for q in o])
    t.check('and the deeper, the slower: at a walk in the shallows, at a swimmer\'s pace from there on', all(b[4] >= a[4] for a, b in zip(o, o[1:])) and 1 < o[0][4] < 1.3 and o[-1][4] == K['slow'] == o[-2][4], [q[4] for q in o])
    # (walked in with the keys from the bank, swum on a little, and back out again)
    o = t.js("""(() => { const L = LAKE(), u = HU.cmd; go(L.shore - 14, L.y); for (let i = 0; i < 5; i++) tick(); heard.length = 0; let n = 0; const ks = [], sp = [];
      keys.KeyD = true; while (n < 900 && !HSWIM.in) { const x = u.x; tick(); n++; if (HSWIM.k > 0) { ks.push(HSWIM.k); sp.push(u.x - x); } } const h1 = heard.slice(), d1 = hDepthAt(u.x, u.y); heard.length = 0;
      for (let i = 0; i < 80; i++) tick(); keys.KeyD = false; const h2 = heard.slice(), d2 = hDepthAt(u.x, u.y), st = u.stam; heard.length = 0;
      keys.KeyA = true; let m = 0; while (m < 900 && HSWIM.in) { tick(); m++; } const d3 = hDepthAt(u.x, u.y), h3 = heard.slice(), x3 = u.x; heard.length = 0; let x4 = u.x; while (m < 1800 && HSWIM.k > 0) { x4 = u.x; tick(); m++; } keys.KeyA = false; const h4 = heard.slice();
      return { n, m, d: [+d1.toFixed(2), +d2.toFixed(2), +d3.toFixed(2)], h1, h2, h3, h4, win: +sp.reduce((a, b) => a + b, 0).toFixed(1), wout: +(x3 - x4).toFixed(1), rising: ks.every((k, i) => !i || k >= ks[i - 1] - .1), pace: [+sp.slice(1, 4).reduce((a, b) => a + b, 0).toFixed(2), +sp.slice(-4, -1).reduce((a, b) => a + b, 0).toFixed(2)], st: +st.toFixed(1) }; })()""")
    print('   ', {k: v for k, v in o.items() if k[0] != 'h'}, flush=True)
    t.check('walked in from the bank they are swimming where it is %d deep, and going slower all the way in' % K['deep'], o['n'] < 900 and K['deep'] <= o['d'][0] < K['deep'] + 1.5 and o['rising'] and o['pace'][1] < o['pace'][0] * .75, [o['n'], o['d'], o['pace']])
    # (a footfall to every 15 pixels walked, by where the foot was; the wade-in is heard from the ankles up, so a foot may
    # come down in the very edge of the water before it)
    t.check('the first step into it is heard, once; then each step through it; then the plunge', o['h1'].count('wadein') == 1 and o['h1'].count('footwade') >= max(1, int(o['win'] // 15)) and o['h1'].count('swim') == 1 and o['h1'][-1] == 'swim', [o['h1'], o['win']])
    t.check('swimming is heard, a stroke and then the other arm; and there are no footfalls in it', [s for s in o['h2'] if s.startswith('stroke')][:2] == ['stroke', 'stroke2'] and not any(s.startswith('foot') for s in o['h2']) and o['st'] < 100, [o['h2'], o['st']])
    t.check('going out they are on their feet again a little before where they began to swim, and the water runs off them', o['m'] < 1800 and K['deep'] * K['out'] - 1.2 <= o['d'][2] < K['deep'] * K['out'] + .01 and o['h3'][-1:] == ['swimout'], [o['d'], o['h3'][-3:]])
    t.check('...and wade out, heard at each step, with no second plunge', o['wout'] > 8 and o['h4'].count('footwade') >= int(o['wout'] // 15) and 'swim' not in o['h4'] and 'wadein' not in o['h4'], [o['h4'], o['wout']])

if 'colour' in want:
    o = t.js("""(() => { const C = HC, L = LAKE(), hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), WA = HGROUND.WA.map(hex), lum = c => c[0] * .3 + c[1] * .59 + c[2] * .11, span = lum(WA[5]) - lum(WA[0]), out = {};
      // (the colour by its depth alone, every quarter of a pixel in: the greatest step from one to the next, as a share of all the way from palest to darkest; and how often it gets lighter going in)
      let prev = null, step = 0, up = 0; for (let d = 0; d <= 20; d += .25) { const l = lum(hWaterCol(WA, d, .5, .5, 0)); if (prev !== null) { step = Math.max(step, Math.abs(l - prev)); if (l > prev + .01) up++; } prev = l; }
      out.fn = [+(step / span).toFixed(3), up, hWaterCol(WA, 0, .5, .5, 0).map(Math.round).join() === WA[5].join(), hWaterCol(WA, 30, .5, .5, 0).map(Math.round).join() === WA[0].join()];
      // (the lake as it is painted, a pixel at a time from its shore to its middle: by depth, how light; how many colours; and from one pixel to the next, past the pale rim)
      const px = (x, y) => { const lx = Math.floor(x - C.x0), ly = Math.floor(y - C.y0), d = hChunk(lx >> 8, ly >> 8, 2).cv.getContext('2d').getImageData(lx & 255, ly & 255, 1, 1).data; return [d[0], d[1], d[2]]; };
      const bins = [[0, 1], [1, 2.5], [2.5, 5], [5, 8], [8, 12], [12, 99]].map(b => ({ b, s: 0, n: 0 })), cols = new Set(), dif = []; let last = null;
      for (let x = L.shore + 1; x <= L.x; x++) { const d = hDepthAt(x, L.y); if (d <= 0) { last = null; continue; } const c = px(x, L.y), l = lum(c); cols.add(c.join()); for (const q of bins) if (d >= q.b[0] && d < q.b[1]) { q.s += l; q.n++; } if (d > 3.5 && last !== null) dif.push(Math.abs(l - last)); last = d > 3.5 ? l : null; }
      out.bins = bins.map(q => q.n ? +(q.s / q.n).toFixed(1) : null); out.cols = cols.size; out.dif = [dif.length, +(dif.reduce((a, b) => a + b, 0) / Math.max(1, dif.length) / span).toFixed(3), +(Math.max(0, ...dif) / span).toFixed(3)]; out.land = +lum(px(L.shore - 3, L.y)).toFixed(1); return out; })()""")
    print('   ', o, flush=True)
    t.check('by its depth the water goes from its palest blue to its darkest without a step: never lighter going in, never a tenth of the way at once', o['fn'][0] < .12 and o['fn'][1] == 0 and o['fn'][2] and o['fn'][3], o['fn'])
    b = [v for v in o['bins'] if v is not None]
    t.check('the lake as it is painted: pale at its edge, and darker with every step in to its middle', len(b) >= 5 and all(y < x for x, y in zip(b, b[1:])), o['bins'])
    t.check('...in many shades run into one another, not six bands: no pixel far from the next', o['cols'] >= 20 and o['dif'][0] > 20 and o['dif'][1] < .08 and o['dif'][2] < .3, [o['cols'], o['dif']])

if 'breath' in want:
    # (a run on open ground, to measure against: [x, y] with grass and nothing in the way for 230 px east of it)
    o = t.js("""(() => { const C = HC, L = LAKE(), u = HU.cmd, K = BALANCE_CONFIG.water, out = {}; let at = null;
      for (let y = C.y0 + 300; y < C.y0 + C.H - 300 && !at; y += 48) for (let x = C.x0 + 300; x < C.x0 + C.W - 600; x += 48) { if (hInTown(x - hMid(), y) || hColdAt(x, y) > .1 || C.sites.some(s => Math.hypot(s.x - x, s.y - y) < s.r + 260)) continue; let ok = true; for (let d = -8; d < 230 && ok; d += 8) if (hFree(x + d, y, 6, 0) || hKindAt(x + d, y) !== HK.grass || hDepthAt(x + d, y) > 0) ok = false; if (ok) { at = [x, y]; break; } }
      // (no fish leaps while this is measured: one that came down on the swimmer would cost them, push them, and keep them afloat)
      if (!at) return null; const FK = BALANCE_CONFIG.tiny.fish, leap0 = FK.leap; FK.leap = 0; HTINY.fi = [];
      const used = f => { u.stam = 100; const s = u.stam; f(); return +(s - u.stam).toFixed(2); }, deep = () => { go(AT(L, 13), L.y); for (let i = 0; i < 4; i++) tick(); HSWIM.sink = 0; u.stam = 100; };
      go(at[0], at[1]); for (let i = 0; i < 40; i++) tick(); out.run = used(() => { keys.KeyD = keys.ShiftLeft = true; for (let i = 0; i < 100; i++) tick(); keys.KeyD = keys.ShiftLeft = false; }); out.ran = +(u.x - at[0]).toFixed(0);
      u.stam = 40; for (let i = 0; i < 120; i++) tick(); out.land = +u.stam.toFixed(1);   // (stood still on land: breath comes back)
      // (swum east for fifty ticks and west again for fifty, about the deepest of it)
      go(L.x - 17, L.y); for (let i = 0; i < 4; i++) tick(); HSWIM.sink = 0; let all = true; out.swim = used(() => { for (let i = 0; i < 100; i++) { keys.KeyD = i < 50; keys.KeyA = i >= 50; tick(); all = all && HSWIM.in; } keys.KeyA = keys.KeyD = false; }); out.swam = [all, +HSWIM.sink.toFixed(2)];
      deep(); HSWIM.sink = .5; const dips = []; out.tread = used(() => { keys.Space = true; for (let i = 0; i < 100; i++) { tick(); if (i >= 40 && i < 80) dips.push(DIP()); } }); HSWIM.dr = 2; const fr = hFrameOf(u)[0]; HSWIM.dr = 0; out.trod = [HSWIM.in, HSWIM.tread, +HSWIM.sink.toFixed(2), Math.min(...dips), Math.max(...dips), fr, u.st, Math.round(Math.hypot(u.x - AT(L, 13), u.y - L.y))]; keys.Space = false;
      // (afloat and still: no breath spent, none won back, and down they go; the picture has them lower)
      deep(); u.stam = 40; const d0 = DIP(); for (let i = 0; i < 100; i++) tick(); out.still = [+u.stam.toFixed(1), +HSWIM.sink.toFixed(2), d0, DIP(), u.hp === u.maxhp];
      // (with no breath left: SPACE does nothing for them, the bar says so, and they swim slower)
      deep(); u.stam = 0; HFEEL.noBreath = -1; keys.Space = true; for (let i = 0; i < 30; i++) tick(); keys.Space = false; out.spent = [HSWIM.tread, +HSWIM.sink.toFixed(2), HFEEL.noBreath > 0];
      const swim = st => { deep(); u.stam = st; const x = u.x; keys.KeyD = true; for (let i = 0; i < 30; i++) { if (!st) u.stam = 0; tick(); } keys.KeyD = false; return u.x - x; }; out.pace = [+swim(0).toFixed(1), +swim(100).toFixed(1)]; out.tired = K.tired;
      /* (all they can carry on their back, out of breath, and the weather against them: slower still, and a swimmer all the same) */
      { const g = HS.gear, g0 = [g.a, g.sh], p0 = Object.assign({}, HS.pack), w0 = hWxPaceOf; for (const q of HRES) HS.pack[q] = 90; g.a = 3; g.sh = 1; hWxPaceOf = () => .8; deep(); let n = 0; const x = u.x; for (let i = 0; i < 90; i++) { keys.KeyD = i < 45; keys.KeyA = i >= 45; u.stam = 0; tick(); if (HSWIM.sink > 0 && i > 10) n++; } keys.KeyA = keys.KeyD = false; out.laden = [n, HSWIM.in, +hWeightK().toFixed(2)]; hWxPaceOf = w0; [g.a, g.sh] = g0; Object.assign(HS.pack, p0); }
      // (and left there: how long until they are gone)
      deep(); let n = 0; while (n < 500 && !(HWD.fall > 0) && u.hp > 0) { tick(); n++; } out.gone = [n, u.hp <= 0 || HWD.fall > 0, K.sink]; FK.leap = leap0; return out; })()""")
    print('   ', o, flush=True)
    t.check('(there is open ground to run on)', bool(o), o)
    if o:
        t.check('swimming costs a little breath, less than running; treading water a little more than swimming', o['run'] > o['tread'] > o['swim'] > 0 and o['ran'] > 120 and abs(o['swim'] - 100 * K['swim']) < 1 and abs(o['tread'] - 100 * K['tread']) < 1 and o['run'] > 2.5 * o['tread'], [o['run'], o['tread'], o['swim'], o['ran']])
        t.check('a swimmer on the move keeps their head up', o['swam'] == [True, 0], o['swam'])
        t.check('SPACE treads water: in place, the head up again, bobbing, arms and legs going', o['trod'][:3] == [True, 1, 0] and o['trod'][4] - o['trod'][3] >= 2 and o['trod'][5] == 'w' and o['trod'][6] != 'roll' and o['trod'][7] <= 3, o['trod'])
        t.check('no breath comes back in the water, as it does on land', o['still'][0] <= 40 and o['land'] > 60, [o['still'][0], o['land']])
        t.check('afloat and still they go slowly under, lower in the picture, unhurt as yet', .5 < o['still'][1] < .75 and o['still'][3] >= o['still'][2] + 8 and o['still'][4], o['still'])
        t.check('with no breath left SPACE does not hold them up, and the bar says so', o['spent'][0] == 0 and o['spent'][1] > .1 and o['spent'][2], o['spent'])
        t.check('...and they swim slower, but still swim', 0 < o['pace'][0] < o['pace'][1] and abs(o['pace'][0] / o['pace'][1] - o['tired']) < .1, o['pace'])
        t.check('...and with all they can carry, out of breath, in bad weather, they still keep their head up while they swim', o['laden'][0] <= 2 and o['laden'][1] and o['laden'][2] < .6, o['laden'])
        t.check('left afloat and still, they are gone in about three seconds', o['gone'][1] and .9 * o['gone'][2] <= o['gone'][0] <= 1.1 * o['gone'][2], o['gone'])
    t.until("!(HWD.fall > 0) && HU.cmd.hp > 0 && HU.cmd.st !== 'down' && !UI.open", 1500, 10); t.js("go(hMid() + 40, 200); 0"); t.step(10)   # (woken by the fire: helpers/hearth.py presses WAKE UP)

if 'fish' in want:
    # (from the bank, a minute and more of it: every fish that came into sight, how deep it was where it did, and the
    # shallowest water it was then seen in)
    o = t.js("""(() => { const L = LAKE(), u = HU.cmd, F = BALANCE_CONFIG.tiny.fish, A = HTINY; G.clock = .3; updateSun(); go(L.shore - 10, L.y); render(1); render(1); A.fi = []; const seen = new Map(); let most = 0;
      for (let i = 0; i < 4500; i++) { hTinyTick(); most = Math.max(most, A.fi.length); for (const m of A.fi) { if (!seen.has(m)) seen.set(m, [m.sz, m.d, m.d]); if (i % 15 === 0 && !m.j) { const q = seen.get(m); q[2] = Math.min(q[2], hTinyDeep(m.x, m.y)); } } }
      const rows = [...seen.values()], by = [0, 1, 2].map(s => rows.filter(q => q[0] === s)); A.fi = []; HU.fx.length = 0; A.r = [];
      return { n: rows.length, most, by: by.map(q => q.length), born: by.map((q, s) => q.every(v => v[1] >= F.kinds[s].deep)), kept: by.map(q => q.length ? +Math.min(...q.map(v => v[2])).toFixed(1) : null) }; })()""")
    print('   ', o, flush=True)
    deep = [k['deep'] for k in F['kinds']]
    t.check('there are fish in a lake: a few in sight, never more than %d' % F['most'], o['n'] >= 3 and 1 <= o['most'] <= F['most'], o)
    t.check('each where it is deep enough for it, the bigger ones only further out; and none strays into the shallows', all(o['born']) and all(v is None or v >= d * .55 for v, d in zip(o['kept'], deep)) and deep[0] < deep[1] < deep[2], [o['born'], o['kept'], deep])
    # (what is seen of one under the water: a shadow, dark, as long as the fish)
    o = t.js("""(() => { const L = LAKE(), A = HTINY, out = []; go(L.x - 50, L.y); render(1); render(1); for (const sz of [0, 1, 2]) { const [v, g] = mk(Math.ceil(TOWN.vw), Math.ceil(TOWN.vh)); g.translate(-Math.round(TOWN.vl), -Math.round(TOWN.vt)); A.fi = [FISH(L.x, L.y, sz, .3)]; hFishDraw(g);
        const d = g.getImageData(0, 0, v.width, v.height).data; let n = 0, lum = 0, x0 = 1e9, x1 = -1e9; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 20) { n++; lum += d[i] + d[i + 1] + d[i + 2]; const x = (i / 4) % v.width; x0 = Math.min(x0, x); x1 = Math.max(x1, x); } out.push([n, n ? Math.round(lum / n) : 0, x1 - x0 + 1]); } A.fi = []; return out; })()""")
    lens = [k['len'] for k in F['kinds']]
    t.check('under the water each is a dark shadow, the bigger fish the longer', all(q[0] >= n and q[1] < 110 and n - 2 <= q[2] <= n + 1 for q, n in zip(o, lens)) and o[0][0] < o[1][0] < o[2][0], [o, lens])
    # (one kept in the shallows, one in middling water and one out in the deep, each for the same long while: how often each leaps)
    o = t.js("""(() => { const L = LAKE(), F = BALANCE_CONFIG.tiny.fish, u = HU.cmd, up = hFishUp, out = []; go(L.shore - 10, L.y);
      try { for (const d of [4.6, 9, 13]) { const x = AT(L, d), m = FISH(x, L.y, 0, 0); let n = 0; hFishUp = () => { n++; }; for (let i = 0; i < 300000; i++) { m.x = x; m.y = L.y; m.bad = 0; hFishSwim(m, F, u); } out.push([+m.d.toFixed(1), n]); } } finally { hFishUp = up; } return out; })()""")
    t.check('they leap: seldom near the shore, more out in the middle, and most of all in the deep', o[0][0] < F['shy'][0] <= o[1][0] < F['deep'][0] <= o[2][0] and o[2][1] > 1.6 * o[1][1] and o[1][1] > 1.5 * o[0][1] and o[0][1] >= 1, o)
    # (a leap of each size, watched from the water close by: out, over and in again, toward the lake's middle)
    o = t.js("""(() => { const L = LAKE(), F = BALANCE_CONFIG.tiny.fish, u = HU.cmd, A = HTINY, out = []; G.clock = .3; updateSun(); go(L.shore - 10, L.y); for (let i = 0; i < 3; i++) tick();
      for (const sz of [0, 1, 2]) { const K = F.kinds[sz], x = L.x - K.far * 1.2 - 10, m = FISH(x, L.y, sz, 0); go(x - 60, L.y); tick(); A.fi = [m]; A.r = []; HU.fx.length = 0; heard.length = 0; hFishUp(m, K); if (!m.j) { out.push(null); continue; }
        const J = { T: m.j.T, far: +(Math.hypot(m.j.x1 - x, (m.j.y1 - L.y) / .7) / K.far).toFixed(2), h: +(m.j.h / K.up).toFixed(2) }, fx = HU.fx.filter(f => f.k === 'fish').length, out0 = heard.slice(), rings0 = A.r.length; let n = 0, air = 0, drops = 0;
        while (m.j && n < 200) { tick(); n++; if (n === (J.T >> 1)) air = INAIR(); } drops = HU.fx.filter(f => f.k === 'chip' && f.t < 2).length;
        out.push({ sz, J, fx, out0, rings0, n, air, drops, ring: Math.max(0, ...A.r.filter(r => r.fish).map(r => r.big)), heard: heard.filter(s => /^splash/.test(s)), wet: +hTinyDeep(m.x, m.y).toFixed(1), near: Math.round(Math.hypot(x - u.x, L.y - u.y)) }); } A.fi = []; return out; })()""")
    print('   ', o, flush=True)
    ok = all(o) and all(q['fx'] == 1 and q['J']['T'] == q['n'] and .79 <= q['J']['far'] <= 1.21 and .84 <= q['J']['h'] <= 1.16 and q['wet'] >= 2 for q in o)
    t.check('a leap: out of the water, through the air as far and as high as a fish of its size goes, and down into water again', ok and all(q['air'] >= n - 1 for q, n in zip(o, lens)), [[q and [q['J'], q['n'], q['air'], q['wet']]] for q in o])
    t.check('going out it is hardly heard; coming down it splashes, and a bigger fish makes the bigger splash: more water thrown up, a wider ring, its own sound', all(o) and all(q['out0'] == ['plip'] and q['heard'] == ['splash%d' % q['sz']] and q['near'] < F['near'] for q in o) and o[0]['drops'] < o[1]['drops'] < o[2]['drops'] and o[0]['ring'] < o[1]['ring'] < o[2]['ring'], [[q and [q['out0'], q['heard'], q['drops'], q['ring'], q['near']]] for q in o])
    # (down on a swimmer who treads water in the deep: each size in turn; then one with hardly any life left; and someone on the bank)
    o = t.js("""(() => { const L = LAKE(), F = BALANCE_CONFIG.tiny.fish, u = HU.cmd, A = HTINY, out = { hits: [] }; go(AT(L, 13), L.y); keys.Space = true; for (let i = 0; i < 6; i++) tick();
      for (const sz of [0, 1, 2]) { const K = F.kinds[sz]; u.hp = u.maxhp; u.inv = 0; u.stam = 100; HSWIM.sink = 0; heard.length = 0; const m = FISH(u.x - K.far, u.y, sz, 0); A.fi = [m]; hFishFly(m, u.x, u.y, 20, K.up, 0);
        let n = 0, at = -1, b = null; while (n < 90 && (m.j || n < 2)) { tick(); n++; if (at < 0 && u.hp < u.maxhp) { at = n; b = m.j && [m.j.b, +Math.hypot(m.j.x1 - u.x, m.j.y1 - u.y).toFixed(1), +hTinyDeep(m.j.x1, m.j.y1).toFixed(1)]; } }
        out.hits.push({ sz, lost: +(u.maxhp - u.hp).toFixed(1), dmg: K.dmg, at, b, bump: heard.filter(s => s === 'fishbump').length, end: [+Math.hypot(m.x - u.x, m.y - u.y).toFixed(1), +hTinyDeep(m.x, m.y).toFixed(1)], up: u.st !== 'down' && !(HWD.fall > 0) }); }
      u.hp = 3; u.inv = 0; u.stam = 100; { const m = FISH(u.x - 6, u.y, 2, 0); A.fi = [m]; hFishFly(m, u.x, u.y, 10, 6, 0); for (let i = 0; i < 40; i++) tick(); out.low = [u.hp, u.st !== 'down' && !(HWD.fall > 0)]; } keys.Space = false;
      go(L.shore - 10, L.y); for (let i = 0; i < 4; i++) tick(); heard.length = 0; { const m = FISH(u.x + 20, u.y, 2, 0); A.fi = [m]; hFishFly(m, u.x, u.y, 10, 6, 0); for (let i = 0; i < 30; i++) tick(); out.bank = [u.maxhp - u.hp, heard.includes('fishbump')]; }
      // (which way each of forty goes, with someone beside it: the way it was heading, as far as a fish of its size goes)
      const aim = []; for (let i = 0; i < 40; i++) { const a = Math.random() * 6.2832, K = F.kinds[i % 3], m = FISH(L.x, L.y, i % 3, a); go(L.x + Math.cos(a + 1.6) * 14, L.y + Math.sin(a + 1.6) * 10); hFishUp(m, K); if (!m.j) continue; const dx = m.j.x1 - L.x, dy = (m.j.y1 - L.y) / .7, far = Math.hypot(dx, dy); aim.push([Math.cos(a) * dx / far + Math.sin(a) * dy / far, far / K.far]); }
      out.aim = [aim.length, +Math.min(...aim.map(q => q[0])).toFixed(4), +Math.min(...aim.map(q => q[1])).toFixed(2), +Math.max(...aim.map(q => q[1])).toFixed(2)]; A.fi = []; A.r = []; HU.fx.length = 0; go(L.shore - 10, L.y); return out; })()""")
    print('   ', o, flush=True)
    H = o['hits']
    t.check('one that comes down on a swimmer costs them a little, more from a bigger fish, and is heard', all(abs(q['lost'] - q['dmg']) < .5 and q['bump'] == 1 and q['up'] for q in H) and 0 < H[0]['lost'] < H[1]['lost'] < H[2]['lost'] <= 8, H)
    t.check('...and bounces off, the once, into the water beside them', all(q['b'] and q['b'][0] == 1 and q['b'][2] > 1 and 4 < q['end'][0] < 20 and q['end'][1] > 1 for q in H), [[q['b'], q['end']] for q in H])
    t.check('it never takes the last of a life', 1 <= o['low'][0] < 3 and o['low'][1] is True, o['low'])
    t.check('nobody on the bank is touched', abs(o['bank'][0]) < .01 and o['bank'][1] is False, o['bank'])
    t.check('none of it is aimed: each goes the way it was heading, as far as its kind leaps, whoever is beside it', o['aim'][0] >= 12 and o['aim'][1] > .999 and o['aim'][2] >= .79 and o['aim'][3] <= 1.21, o['aim'])
    o = t.js("""(() => { const L = LAKE(), A = HTINY; go(L.shore - 10, L.y); render(1); render(1); A.fi = [FISH(L.x, L.y, 1, 0)]; A.wv = [{ x: L.x, y: L.y, t: 0, life: 99, w: 3, k: 1 }]; SETTINGS.fx = 'plain'; hTinyTick(); const plain = [A.fi.length, A.wv.length, A.sh.length]; SETTINGS.fx = 'full'; return plain; })()""")
    t.check('with EFFECTS: PLAIN there are none, nor anything else of the small life on the water', o == [0, 0, 0], o)

if 'night' in want:
    o = t.js("""(() => { const L = LAKE(), A = HTINY, Q = BALANCE_CONFIG.tiny.shine, u = HU.cmd, out = {}; go(L.shore - 10, L.y); render(1); render(1);
      out.gone = [typeof hTinyMoonAt, typeof hTinyLights, BALANCE_CONFIG.tiny.moon === undefined, !('mn' in HTINY)];
      const d0 = HS.day, at = (c, k) => { G.clock = c; updateSun(); HWX.k = k; HWX.nk = ''; HWX.amt = k === 'clear' ? 0 : 1; const v = []; for (let d = 1; d <= 300; d++) { HS.day = d; v.push(hTinyShine()); } HS.day = d0; return v; };
      const night = at(.8, 'clear'), again = at(.8, 'clear'), day = at(.3, 'clear'), rain = at(.8, 'rain'), some = night.filter(v => v > 0); HWX.k = 'clear'; HWX.amt = 0;
      out.share = +(some.length / 300).toFixed(2); out.strong = [+Math.min(...some).toFixed(2), +Math.max(...some).toFixed(2), Q.least]; out.day = [day.filter(v => v > 0).length, day.every((v, i) => (v > 0) === (night[i] > 0) && Math.abs(v - night[i] * Q.light) < 1e-6), Q.light]; out.rain = rain.filter(v => v > 0).length; out.same = JSON.stringify(night) === JSON.stringify(again); out.days = Q.days;
      // (a night that has it, at its strongest: the patches, each with its rim on water; the glints; and the picture with them and without)
      const sh = hTinyShine; G.clock = .8; updateSun(); try { hTinyShine = () => 1; A.sh = []; A.gl = []; A.shK = 0; A.fi = []; A.wv = []; for (let i = 0; i < 900; i++) { hTinyTick(); A.fi = []; A.wv = []; A.r = []; A.b = []; A.f = []; }
        const rim = p => { if (hTinyDeep(p.x, p.y) < Q.deep) return false; for (const dr of [0, -.25, .25, -.5, .49]) { let wet = true; for (let i = 0; i < 8 && wet; i++) if (hTinyDeep(p.x + Math.cos(i / 8 * Math.PI * 2) * (p.r + dr), p.y + Math.sin(i / 8 * Math.PI * 2) * (p.r + dr) * .62) < 1) wet = false; if (wet) return true; } return false; };   // (a patch is fitted to the water, and its width then kept to the whole pixel: its rim is on water within that half pixel)
        out.patches = [A.sh.length, A.sh.every(rim), A.sh.map(p => Math.round(p.r)), Q.patches]; out.glints = [A.gl.length, A.gl.filter(m => hTinyDeep(m.x, m.y) > 0).length, Q.glints];
        // (all of it as it is drawn, alone: how many pixels of it, and how many of them on water. Then the whole picture with it and without, once the ground is painted whole (a slice of it in each frame): mist and fireflies stir between two pictures of some lands, so what changes between two without it is not counted, and it is only asked to be the brighter)
        { const vw = Math.ceil(TOWN.vw), vh = Math.ceil(TOWN.vh), [v, g] = mk(vw, vh), X = Math.round(TOWN.vl), Y = Math.round(TOWN.vt); g.translate(-X, -Y); hShineDraw(g); const d = g.getImageData(0, 0, vw, vh).data; let n = 0, wet = 0; for (let y = 0; y < vh; y++) for (let x = 0; x < vw; x++) if (d[(y * vw + x) * 4 + 3] > 6) { n++; if (hDepthAt(X + x, Y + y) > 0) wet++; } out.own = [n, wet]; }
        const pic = () => { render(1); return ctx.getImageData(0, 0, cv.width, cv.height).data; }; for (let i = 0; i < 60; i++) render(1); const a = pic(), keep = [A.sh, A.gl]; A.sh = []; A.gl = []; const b = pic(), b2 = pic(); A.sh = keep[0]; A.gl = keep[1]; let more = 0, less = 0, stir = 0;
        for (let y = 0; y < cv.height; y += 2) for (let x = 0; x < cv.width; x += 2) { const o = (y * cv.width + x) * 4, dl = a[o] + a[o + 1] + a[o + 2] - b[o] - b[o + 1] - b[o + 2]; if (Math.abs(b2[o] + b2[o + 1] + b2[o + 2] - b[o] - b[o + 1] - b[o + 2]) > 6) stir++; else if (dl > 12) more++; else if (dl < -12) less++; } out.pic = [more, less, stir];
        // (a patch laid half on the bank: none of it on the bank)
        { const p = { x: L.shore, y: L.y, r: 40, t: 0, life: 999, k: 1 }; hShinePic(p); const d = p.cv.getContext('2d').getImageData(0, 0, p.cv.width, p.cv.height).data; let n = 0, dry = 0, land = 0; for (let y = 0; y < p.cv.height; y++) for (let x = 0; x < p.cv.width; x++) { const wet = hDepthAt(p.x0 + x, p.y0 + y) > 0; if (!wet) land++; if (d[(y * p.cv.width + x) * 4 + 3] > 0) { n++; if (!wet) dry++; } } out.isle = [n, dry, land]; }
        // (and a night that has none)
        hTinyShine = () => 0; for (let i = 0; i < 300; i++) hTinyTick(); out.none = [A.sh.length, A.gl.length, A.shK]; } finally { hTinyShine = sh; } G.clock = .3; updateSun(); return out; })()""")
    print('   ', o, flush=True)
    t.check('there is no moon in the water any more', o['gone'] == ['undefined', 'undefined', True, True], o['gone'])
    t.check('on some days the water lies silver, by the day\'s own number: about %d in a hundred, some fainter than others, and the same days whenever they are asked for' % round(100 * o['days']), abs(o['share'] - o['days']) < .1 and o['strong'][2] <= o['strong'][0] < o['strong'][1] <= 1 and o['same'], [o['share'], o['strong']])
    t.check('by daylight as well as after dark, on the same days, and less of it by daylight; never in the rain', o['day'][0] > 60 and o['day'][1] and .2 <= o['day'][2] < 1 and o['rain'] == 0, [o['day'], o['rain']])
    t.check('it lies in patches, each all on water, with glints coming and going in them', 1 <= o['patches'][0] <= o['patches'][3] and o['patches'][1] and 8 <= o['glints'][0] <= o['glints'][2] and o['glints'][1] >= .95 * o['glints'][0], [o['patches'], o['glints']])
    t.check('the water is brighter for it', o['pic'][0] > 150 and o['pic'][0] > 4 * o['pic'][1], o['pic'])
    t.check('...and only the water: every pixel of the silver lies on it', o['own'][0] > 300 and o['own'][1] >= .99 * o['own'][0], o['own'])
    t.check('a patch that has a bank or an island inside it leaves the dry ground dark', o['isle'][0] > 100 and o['isle'][1] == 0 and o['isle'][2] > 200, o['isle'])
    t.check('and a day without it has none of it', o['none'] == [0, 0, 0], o['none'])
    # (by daylight, as strong as such a day has it: a picture to look at, and the water is the brighter for it here too)
    o = t.js("""(() => { const L = LAKE(), A = HTINY, Q = BALANCE_CONFIG.tiny.shine, sh = hTinyShine; go(L.shore - 10, L.y); HWX.k = 'clear'; HWX.amt = 0; G.clock = .3; updateSun(); render(1); render(1); try { hTinyShine = () => Q.light; A.sh = []; A.gl = []; A.shK = 0; for (let i = 0; i < 900; i++) { hTinyTick(); A.fi = []; A.wv = []; A.r = []; A.b = []; A.f = []; }
        const pic = () => { render(1); return ctx.getImageData(0, 0, cv.width, cv.height).data; }; for (let i = 0; i < 60; i++) render(1); const a = pic(), keep = [A.sh, A.gl]; A.sh = []; A.gl = []; const b = pic(), b2 = pic(); A.sh = keep[0]; A.gl = keep[1]; let more = 0, less = 0;
        for (let y = 0; y < cv.height; y += 2) for (let x = 0; x < cv.width; x += 2) { const o = (y * cv.width + x) * 4, dl = a[o] + a[o + 1] + a[o + 2] - b[o] - b[o + 1] - b[o + 2]; if (Math.abs(b2[o] + b2[o + 1] + b2[o + 2] - b[o] - b[o + 1] - b[o + 2]) > 6) continue; if (dl > 12) more++; else if (dl < -12) less++; } render(1); return [A.sh.length, more, less]; } finally { hTinyShine = sh; } })()""")
    t.shot('water_silver_day.png')
    t.check('...the water is brighter for it by daylight too', o[0] >= 1 and o[1] > 100 and o[1] > 4 * o[2], o)

if 'wind' in want:
    o = t.js("""(() => { const L = LAKE(), A = HTINY, R = BALANCE_CONFIG.tiny.ripples, out = {}, w0 = HWX.wind, d0 = G.days; G.clock = .3; updateSun(); go(L.x - 40, L.y); render(1); render(1);   // (out on the lake, where the most water is in sight; nothing ticks but the small life, so nobody sinks)
      const run = w => { HWX.wind = w; A.wv = []; let most = 0; for (let i = 0; i < 400; i++) { hTinyTick(); most = Math.max(most, A.wv.length); } const n = A.wv.length, wet = A.wv.filter(m => hTinyDeep(m.x, m.y) > 0).length, was = A.wv.map(m => [m, m.x, m.y]); for (let i = 0; i < 20; i++) hTinyTick();
        const a = hWindAng(), mv = was.filter(q => A.wv.includes(q[0])).map(q => (q[0].x - q[1]) * Math.cos(a) + (q[0].y - q[2]) / .6 * Math.sin(a)); return [n, wet, +hWindAmt().toFixed(2), mv.length, mv.length ? +(mv.reduce((s, v) => s + v, 0) / mv.length).toFixed(2) : 0, mv.filter(v => v <= 0).length, most]; };
      out.calm = run(0); out.gale = run(.95); out.most = R;
      // (the wind itself: by the world's own clock)
      const at = d => { G.days = d; return [hWindAng(), hWindAmt()]; }, a1 = at(12.345), a2 = at(12.345), a3 = at(12.9), near = at(12.3451); G.days = d0; HWX.wind = 0; const all = []; for (let d = 0; d < 40; d += .013) { G.days = d; all.push(hWindAmt()); } G.days = d0; HWX.wind = w0;
      out.wind = [a1[0] === a2[0] && a1[1] === a2[1], a1[0] !== a3[0], Math.abs(near[0] - a1[0]) < .01 && Math.abs(near[1] - a1[1]) < .01, +Math.min(...all).toFixed(2), +Math.max(...all).toFixed(2)]; return out; })()""")
    print('   ', o, flush=True)
    c, g = o['calm'], o['gale']
    t.check('the wind draws short strokes on the water: a few in a light air, many in a gale, and all of them on water', 1 <= c[0] <= c[6] <= o['most'][1] and g[0] > 2 * c[0] and g[6] <= o['most'][1] and c[1] >= .9 * c[0] and g[1] >= .9 * g[0] and c[2] < .3 and g[2] == 1, [c, g])
    t.check('they go the way the wind blows, faster the harder it blows', c[3] >= 1 and g[3] >= 5 and c[5] == 0 and g[5] == 0 and g[4] > 2 * c[4] > 0, [c, g])
    t.check('the wind is the world\'s own: the same at the same hour for everyone, turning slowly, never still and never a gale by itself', o['wind'][0] and o['wind'][1] and o['wind'][2] and .05 <= o['wind'][3] < o['wind'][4] <= .27, o['wind'])

if 'others' in want:
    o = t.js("""(() => { const C = HC, tw = C.tw, K = BALANCE_CONFIG.water, L = LAKE(), out = {}; let at = null;
      for (let q = 0; q < C.k.length && !at; q++) { if (C.k[q] === HK.water || !HK_COST[C.k[q]]) continue; const x0 = C.x0 + (q % tw) * 16, y0 = C.y0 + ((q / tw) | 0) * 16; if (hInTown(x0 - hMid(), y0) || hColdAt(x0, y0) > .1 || C.sites.some(s => Math.hypot(s.x - x0, s.y - y0) < s.r + 200)) continue;
        for (let j = 1; j < 16 && !at; j += 2) for (let i = 1; i < 16; i += 2) if (hDepthAt(x0 + i, y0 + j) > 3 && !hFree(x0 + i, y0 + j, 4, 0)) { at = [x0 + i, y0 + j]; break; } }
      const v = HU.list.find(u => u.team === 0 && u !== HU.cmd && !u.dead && !u.fly && !u.coW); if (!at || !v) return null; const was = [v.x, v.y];
      const stand = (x, y) => { v.x = v.px = x; v.y = v.py = y; const W = hSwimOf(v); return W ? [+W.k.toFixed(2), !!W.in, W.sink, W.tread, W !== HSWIM] : null; };
      out.dry = stand(L.shore - 10, L.y); out.margin = [+hDepthAt(at[0], at[1]).toFixed(1), stand(at[0], at[1]), +hSlowAt(at[0], at[1], 0).toFixed(2), hKindAt(at[0], at[1]) !== HK.water]; out.deep = stand(L.x, L.y); out.waist = K.waist;
      v.fly = 1; out.fly = stand(at[0], at[1]); v.fly = 0;
      go(at[0] + 22, at[1] + 6); tick(); stand(at[0], at[1]); out.dip = DIP(v); stand(L.shore - 10, L.y); go(L.shore - 30, L.y); tick(); stand(L.shore - 10, L.y); out.dip0 = DIP(v); v.x = v.px = was[0]; v.y = v.py = was[1]; return out; })()""")
    print('   ', o, flush=True)
    t.check('(there is water at the margin of ground that can be walked, and somebody of the town to stand in it)', bool(o), o)
    if o:
        m = o['margin']
        t.check('those who cannot swim wade where the water comes over ground they can walk: lower in the picture, slower, afloat on nothing', m[0] >= 3 and m[3] and bool(m[1]) and 0 < m[1][0] <= o['waist'] and m[1][1:] == [False, 0, 0, True] and m[2] > 1.2 and o['dip'] >= 3 and o['dip0'] == 0 and o['dry'] is None, [m, o['dip'], o['dip0'], o['dry']])
        t.check('to the waist at the most, however deep; and what flies is not in it at all', bool(o['deep']) and o['deep'][0] == o['waist'] and o['deep'][1] is False and o['fly'] is None, [o['deep'], o['fly']])

if 'sounds' in want:
    names = ['swim', 'wadein', 'footwade', 'stroke', 'stroke2', 'tread', 'swimout', 'splash0', 'splash1', 'splash2', 'fishbump']
    have = t.js("Object.keys(SFX)")
    t.check('the water has its own sounds: the first step in, wading, the plunge, each arm of a stroke, treading, coming out; a fish going in, by its size; one on a swimmer\'s head', all(n in have for n in names), [n for n in names if n not in have])
    # (each played five times and its middle one taken: they are made of noise, and no two are quite as loud)
    r = t.js("(%s)([%s])" % (SOUND, ', '.join("['%s %d', () => SFX['%s']()]" % (k, n, k) for k in names if k in have for n in range(5))))
    peaks = {k: sorted(r['%s %d' % (k, n)]['peak'] for n in range(5))[2] for k in names if k in have}
    print('   ', peaks, flush=True)
    # (against a bird's song, .011, a footfall on grass, about .006, and a knock on wood, about .1: tests/hearth/natural.py, small.py)
    t.check('every one of them can be heard, and none is loud: a step through water about as soft as a step on land', all(.002 < p < .06 for p in peaks.values()) and peaks['footwade'] < .02 and peaks['tread'] < .02, peaks)
    t.check('a bigger fish goes in louder', peaks['splash0'] < peaks['splash1'] < peaks['splash2'], [peaks[k] for k in ('splash0', 'splash1', 'splash2')])
t.done()
