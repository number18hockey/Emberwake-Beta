# Windows that glow, and who is indoors (game/16-hearth/44-windows.js; asked for by 4-street.js hGlowOf and 14-view.js;
# its numbers in BALANCE_CONFIG.windows). A window after dark was one flat amber rectangle. Checked here, a part at a
# time (each named on the command line runs alone):
#   light   the light itself, drawn on a dark wall: the panes are lit from the heart of the room outward and not one flat
#           colour, the bars across them stay dark, the wall about a window takes a glow and the ground under a low one a
#           pool of it; it wavers a little; now and then someone crosses the room; by day there is none of it
#   home    a home's windows are lit only while someone is in it; everything that is not a home is lit as it always was;
#           who is under which roof is counted from where they stand, and is who went home there
#   night   in the dead of the night a home burns low, each at its own hour; the bell wakes the town and every home with
#           someone in it is bright again; before dawn the candles are lit again
#   count   whatever is chosen shows how many are inside in the corner of its frame: a home and the keep always (none is
#           0), anything else only while someone is in it; and it is the right number
#   view    in the town as it is drawn: the windows of a home with people in it are bright and warm, an empty home's are
#           dark; with EFFECTS: PLAIN nothing shines, as before
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town
from sky import QUIET, TOOLS
PARTS = ['light', 'home', 'night', 'count', 'view']
want = [a for a in sys.argv[1:] if a in PARTS] or PARTS

t = Town()
t.step(30); t.grow()
t.js(QUIET); t.js(TOOLS)
B = t.js("BALANCE_CONFIG.windows")
# HOMES(): two more homes, and a dozen of the town to live in them, six to each: the two cottages are nobody's.
# SETTLE(c): the hour is c, and stays so until whoever is on the way home at night is there and nobody has gone in or come
# out for a while (how many ticks it took).
# INSIDE(): who is under which roof, by the door they went home to: { key: count }
t.js("""(() => {
  window.HOMES = () => { const L = (k, kind, lv) => { HS.lots[k] = { k: kind, lv, up: 0, b: 0, seed: 5, acc: 0 }; delete HS.ruins[k]; };
    HS.fire = 5; L('-4n', 'house', 3); L('4n', 'house', 4); Object.assign(HS.stock, { wood: 400, stone: 400, food: 400 });
    while (HS.folk.length < 12) hFolkCome(); hAssign(); HVIL.fest = 0; for (const f of HS.folk) if (f.st === 'come') { f.x = f.px = f.tx; f.y = f.py = f.ty; }
    HS.folk.forEach((f, i) => { f.home = i % 2 ? '-4n' : '4n'; }); hDirty(); for (let i = 0; i < 30; i++) tick(); return HS.folk.length; };
  window.SETTLE = (c, most) => { let i = 0, same = 0, last = ''; G.clock = c; updateSun(); const going = () => HS.folk.some(f => !f.in && !f.out && (f.st === 'back' || f.st === 'haul' || f.st === 'home' && f.hk && !f.late && !f.pub));
    for (; i < (most || 6000) && (same < 140 || G.dn < .3 && going()); i++) { tick(); HVIL.fest = 0; G.clock = c; const k = JSON.stringify(hIndoors()); if (k === last) same++; else { same = 0; last = k; } } updateSun(); return i; };
  window.INSIDE = () => { const n = {}; for (const f of HS.folk) if (f.in && !f.out && f.hk) n[f.hk] = (n[f.hk] | 0) + 1; return n; };
  return 1; })()""")
HOUSES = ['-1n', '-2n', '-4n', '4n']
OTHERS = ['1n', '2n', '-3n', '3n']

# ---------------------------------------------------------------- light
if 'light' in want:
    # (a cottage's windows lit on a dark wall of my own, with nobody crossing the room: what is drawn, measured. For each
    # window: how many colours its panes have, the light at the heart of the room and in the darkest corner, the bar
    # across it against the panes either side, the wall just about it, and the ground under it)
    LOOK = """((kind, lv, nk, key) => { const s = hearthSprite(kind, lv, 5), [c, g] = mk(s.w + 60, s.h + 40), X = 30, Y = 20; g.fillStyle = '#10101a'; g.fillRect(0, 0, c.width, c.height);
      HWIN.still = 1; hWinGlow(g, s, X, Y, nk, key); HWIN.still = 0; const d = g.getImageData(0, 0, c.width, c.height).data, at = (x, y) => { const i = (Math.round(y) * c.width + Math.round(x)) * 4; return d[i] + d[i + 1] + d[i + 2]; }, rgb = (x, y) => { const i = (y * c.width + x) * 4; return d[i] + ',' + d[i + 1] + ',' + d[i + 2]; };
      let lit = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] !== 58) lit++;
      const out = { n: s.win.length, lit, far: at(1, 1), foot: Y + s.h, win: [] };
      for (const q of s.win) { const x = X + q[0], y = Y + q[1], w = q[2], h = q[3], mu = w >= 5 ? w >> 1 : -1, tr = h >= 6 ? h >> 1 : -1, cols = new Set(); let lo = 1e9, hi = 0, r = 0, gg = 0, b = 0, k = 0;
        for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) { if (px === mu || py === tr) continue; cols.add(rgb(x + px, y + py)); const v = at(x + px, y + py), i = ((y + py) * c.width + x + px) * 4; lo = Math.min(lo, v); hi = Math.max(hi, v); r += d[i]; gg += d[i + 1]; b += d[i + 2]; k++; }
        const o = { w, h, cols: cols.size, lo, hi, rgb: [Math.round(r / k), Math.round(gg / k), Math.round(b / k)], heart: at(x + (w - 1) / 2 + (mu >= 0 && (w & 1) ? 1 : 0), y + Math.min(h - 1, Math.round(h * .56)) + (tr >= 0 && Math.round(h * .56) === tr ? 1 : 0)), corner: Math.min(at(x, y), at(x + w - 1, y), at(x, y + h - 1), at(x + w - 1, y + h - 1)) };
        if (mu >= 0) { let a = 0, e = 0, m = 0; for (let py = 0; py < h; py++) { if (py === tr) continue; a += at(x + mu, y + py); e += (at(x + mu - 1, y + py) + at(x + mu + 1, y + py)) / 2; m++; } o.bar = [Math.round(a / m), Math.round(e / m)]; }
        o.wall = Math.round((at(x - 2, y + h / 2) + at(x + w + 1, y + h / 2) + at(x + w / 2, y - 2)) / 3); o.low = out.foot - (y + h) < BALANCE_CONFIG.windows.pool[3]; o.ground = at(x + w / 2, out.foot + 1); out.win.push(o); }
      return out; })"""
    o = t.js(LOOK + "('house', 2, 1)")
    W = o['win']; big = [q for q in W if q['w'] * q['h'] >= 12]
    print('    a cottage: %d windows; the first: %s' % (o['n'], json.dumps(W[0] if W else None)), flush=True)
    t.check('a cottage has windows, and lit they are light on the wall', o['n'] >= 2 and len(big) >= 1 and o['lit'] > 60, [o['n'], o['lit']])
    t.check('the panes are not one flat colour: three or more to a window, pale at the heart of the room and deep in the corners', all(q['cols'] >= 3 and q['heart'] > q['corner'] + 60 and q['hi'] - q['lo'] > 60 for q in big), [[q['cols'], q['heart'], q['corner']] for q in big])
    t.check('it is warm light: more red than green, more green than blue, and bright', all(q['rgb'][0] > q['rgb'][1] > q['rgb'][2] and q['rgb'][0] > 200 for q in W), [q['rgb'] for q in W])
    barred = [q for q in W if 'bar' in q]
    t.check('the bar across a window stays dark against the light either side of it', len(barred) >= 1 and all(q['bar'][0] < q['bar'][1] * .5 for q in barred), [q.get('bar') for q in W])
    t.check('the wall about a window takes a glow, and nothing far from every window is lit', all(q['wall'] > 58 + 20 for q in W) and o['far'] == 58, [[q['wall'] for q in W], o['far']])
    low = [q for q in W if q['low']]
    t.check('the ground under a low window takes a pool of it', len(low) >= 1 and all(q['ground'] > 58 + 8 for q in low), [[q['low'], q['ground']] for q in W])
    d = t.js(LOOK + "('house', 2, 0)")
    t.check('by day there is none of it', d['lit'] == 0, d['lit'])
    # (the same window a while apart: it wavers, a little. And over a long while someone crosses the room now and then,
    # from one side of the window to the other)
    f = t.js("(() => { const v = []; for (let k = 0; k < 400; k += 7) v.push(hWinFlick(1000 + k, 3.3)); return [Math.min(...v), Math.max(...v)]; })()")
    t.check('it wavers as a room lit by fire does: a little, and never dark', .76 < f[0] < f[1] <= 1.0 and f[1] - f[0] > .05, f)
    s = t.js("""(() => { let on = 0, runs = 0, was = false, first = null, last = null, bad = 0; const N = 6400; for (let T = 0; T < N; T++) { const q = hWinShade(T, 3.3, 6), is = !!q; if (is) { on++; if (q[0] < 0 || q[1] > 6 || q[1] <= q[0]) bad++; if (!was) first = q[0]; last = q[0]; } if (is && !was) runs++; was = is; }
      return { on: on / N, runs, first, last, bad, narrow: hWinShade(10, 3.3, 2), still: (() => { HWIN.still = 1; const a = HWIN.still; HWIN.still = 0; return a; })() }; })()""")
    t.check('now and then someone crosses the room: a shadow over the panes from one side to the other, seldom', 0 < s['on'] < .08 and s['runs'] >= 3 and s['bad'] == 0 and s['last'] > s['first'] and s['narrow'] is None, s)

# ---------------------------------------------------------------- home
if 'home' in want:
    n = t.js("HOMES()")
    took = t.js("SETTLE(.66)")
    o = t.js("""(keys => { const K = {}; for (const k of keys) K[k] = Math.round(hWinK(k) * 100) / 100; return { n: HS.folk.length, indoors: hIndoors(), inside: INSIDE(), K, none: hWinK(), clock: G.clock, dn: Math.round(G.dn * 100) / 100, who: HS.folk.filter(f => !f.in).map(f => f.st + ':' + (f.act || '-')) }; })(%s)""" % json.dumps(HOUSES + OTHERS))
    print('    early night (%d ticks): %s' % (took, json.dumps(o)), flush=True)
    ind = o['indoors']; tot = sum(ind.values())
    t.check('after dark the town goes home: most of them are under a roof', n == 12 and tot >= 5 and o['dn'] < .3, [n, tot, o['who']])
    t.check('who is under which roof, counted from where they stand, is who went home there', ind == o['inside'] and set(ind.keys()) <= {'-4n', '4n'}, [ind, o['inside']])
    t.check('a home with someone in it has its windows lit', all(o['K'][k] == 1 for k in ind) and len(ind) >= 1, o['K'])
    t.check("a home with nobody in it is dark: the two cottages are nobody's", o['K']['-1n'] == 0 and o['K']['-2n'] == 0, o['K'])
    t.check('the store, the barracks and the towers are lit as they always were, and so is anything that is not of the town', all(o['K'][k] == 1 for k in OTHERS) and o['none'] == 1, o['K'])
    # (the last one out of the door: the windows go down, not all at once)
    r = t.js("""(() => { const key = Object.keys(hIndoors())[0], who = HS.folk.filter(f => f.in && f.hk === key); for (const f of who) { f.in = 0; f.x = f.px = hMid(); f.y = f.py = HPLAN.fire + 8; f.st = 'idle'; f.home = null; }
      HWIN.t = -1e9; const a = hWinK(key); let mid = null; for (let i = 0; i < 20; i++) { TOWN.t++; HWIN.t = -1e9; mid = hWinK(key); } for (let i = 0; i < 200; i++) { TOWN.t++; HWIN.t = -1e9; hWinK(key); } return [key, who.length, a, Math.round(mid * 100) / 100, hWinK(key), hInsideN(key)]; })()""")
    t.check('when the last is out of the door they go down, over a moment and not at a stroke', r[1] >= 1 and r[2] == 1 and 0 < r[3] < 1 and r[4] == 0 and r[5] == 0, r)
    took = t.js("SETTLE(.3)")
    o = t.js("(keys => ({ indoors: hIndoors(), K: keys.map(k => hWinK(k)), dn: Math.round(G.dn * 100) / 100 }))(%s)" % json.dumps(HOUSES))
    t.check('by day they are out and about, and nobody is counted indoors', sum(o['indoors'].values()) == 0 and o['dn'] > .3, o)

# ---------------------------------------------------------------- night
if 'night' in want:
    t.js("HOMES()"); t.js("SETTLE(.66)")
    hrs = t.js("(() => { const B = BALANCE_CONFIG.windows; return ['-4n', '4n', '-1n', '-2n'].map(k => { const h = hWinHash(k); return [k, Math.round((B.bed[0] + h * B.bed[1]) * 1000) / 1000, Math.round((B.rise[0] + h * B.rise[1]) * 1000) / 1000]; }); })()")
    print('    bed and rise, by home:', hrs, flush=True)
    t.check('each home puts its candles out at an hour of its own, in the night, and lights them again before dawn', len({q[1] for q in hrs}) >= 3 and all(.69 < q[1] < .80 and .90 < q[2] < .96 and q[1] < q[2] for q in hrs), hrs)
    STATE = "(() => { const n = hIndoors(), K = {}; for (const k of ['-4n', '4n', '-1n', '-2n', '1n', '2n']) K[k] = Math.round(hWinK(k) * 100) / 100; return { n, K, on: HDEF.on, clock: Math.round(G.clock * 1000) / 1000 }; })()"
    t.js("SETTLE(.85)"); o = t.js(STATE)
    lived = [k for k in o['n'] if k in HOUSES]
    t.check('in the dead of the night the homes burn low: only the hearth is left in the room', len(lived) >= 1 and all(o['K'][k] == B['low'] for k in lived) and 0 < B['low'] < .7, o)
    t.check('an empty home is dark still, and the store and the barracks are as bright as ever', all(o['K'][k] == 0 for k in ['-1n', '-2n'] if k not in o['n']) and o['K']['1n'] == 1 and o['K']['2n'] == 1, o)
    # (the bell, by hand: the town is woken)
    r = t.js("(() => { const a = hBellHand(); for (let i = 0; i < 400; i++) { tick(); G.clock = .85; } return a; })()")
    o2 = t.js(STATE)
    full = [k for k in o2['n'] if k in HOUSES]
    t.check('the bell wakes the town: every home with someone in it is bright again', r is True and o2['on'] == 1 and len(full) >= 1 and all(o2['K'][k] == 1 for k in full), o2)
    r = t.js("(() => { const a = hBellHand(); for (let i = 0; i < 300; i++) { tick(); G.clock = .85; } return [a, HDEF.on]; })()")
    t.js("SETTLE(.85)"); o3 = t.js(STATE)
    lived = [k for k in o3['n'] if k in HOUSES]
    t.check('and once it is quiet again they go back to bed, and the homes burn low', r == [True, 0] and len(lived) >= 1 and all(o3['K'][k] == B['low'] for k in lived), o3)
    t.js("SETTLE(.962)"); o4 = t.js(STATE)
    lived = [k for k in o4['n'] if k in HOUSES]
    t.check('before dawn the candles are lit again in every home that is lived in', len(lived) >= 1 and all(o4['K'][k] == 1 for k in lived), o4)

# ---------------------------------------------------------------- count
if 'count' in want:
    t.js("HOMES()"); t.js("SETTLE(.66)")
    # (the mark alone, on a canvas of my own: where it is, and that its figures are the number)
    MARK = """((key, n) => { const r = [10, 10, 70, 44], [c, g] = mk(100, 70), [c2, g2] = mk(100, 70); hInsideMark(g, key, r); const s = String(n), w = textW(s) + 11, x = r[0] + r[2] - w - 1, y = r[1] + 1; drawText(g2, s, x + 8, y + 1, '#fff1a8');
      const a = g.getImageData(0, 0, 100, 70).data, b = g2.getImageData(0, 0, 100, 70).data; let drawn = 0, outside = 0, fig = 0, same = 0, ref = 0;
      for (let py = 0; py < 70; py++) for (let px = 0; px < 100; px++) { const i = (py * 100 + px) * 4; if (a[i + 3]) { drawn++; if (px < x || px >= x + w || py < y || py >= y + 10) outside++; } const A = a[i + 3] > 200 && a[i] === 255 && a[i + 1] === 241 && a[i + 2] === 168, R = b[i + 3] > 200; if (A) fig++; if (R) ref++; if (A && R) same++; }
      return { drawn, outside, fig, ref, same, at: [x - r[0], y - r[1], w], frame: [r[2], r[3]] }; })"""
    ind = t.js("hIndoors()")
    key = sorted(ind.keys(), key=lambda k: -ind[k])[0] if ind else None
    t.check('some of the town are at home to be counted', key is not None and ind[key] >= 2, ind)
    if key:
        o = t.js(MARK + "(%s, %d)" % (json.dumps(key), ind[key]))
        t.check('a home chosen says how many are inside: its figures are that number (%d)' % ind[key], o['fig'] > 0 and o['fig'] == o['ref'] == o['same'], o)
        t.check('...on a small dark plate in the top right corner of its frame, and nowhere else', o['drawn'] > o['fig'] and o['outside'] == 0 and o['at'][0] + o['at'][2] == o['frame'][0] - 1 and o['at'][1] == 1 and o['at'][2] <= 26, o)
        w = t.js(MARK + "(%s, %d)" % (json.dumps(key), ind[key] + 1))
        t.check('(and they are not the figures of another number)', w['same'] != w['ref'] or w['fig'] != w['ref'], w)
    o = t.js(MARK + "('-1n', 0)")
    t.check('an empty home says 0', t.js("hInsideN('-1n')") == 0 and o['fig'] > 0 and o['fig'] == o['ref'] == o['same'], o)
    o = t.js(MARK + "('1n', 0)")
    t.check('a store with nobody in it says nothing', o['drawn'] == 0, o)
    o = t.js("""(() => { HS.lots[HKEEP] = { k: 'keep', lv: 1, up: 0, b: 0, seed: 5, acc: 0 }; hDirty(); HWIN.t = -1e9; return [hInsideN(HKEEP), hKeyRow(HKEEP)]; })()""")
    k = t.js(MARK + "(HKEEP, 0)")
    t.check('the keep says it always: 0 with nobody in it', o[0] == 0 and k['fig'] > 0 and k['fig'] == k['ref'] == k['same'], [o, k])
    # (someone at the keep's side door, indoors: counted there, and at no home)
    o = t.js("""(() => { const f = HS.folk.find(q => !q.in), p = hLotStand(HKEEP, 3, true), was = [f.x, f.y, f.in]; f.x = f.px = p[0]; f.y = f.py = p[1]; f.in = 1; HWIN.t = -1e9; const n = hInsideN(HKEEP), all = Object.assign({}, hIndoors()); f.x = f.px = was[0]; f.y = f.py = was[1]; f.in = was[2]; HWIN.t = -1e9; return [n, all]; })()""")
    t.check('whoever has gone in by the keep\'s side door is counted in the keep', o[0] == 1, o)
    t.js("delete HS.lots[HKEEP]; hDirty(); 0")
    # (in the town as it is drawn: the plate is there when the home is chosen, and not when it is not)
    o = t.js("""(key => { const p = hLotAt(key); go(p[0], 200); for (let i = 0; i < 30; i++) { tick(); G.clock = .66; } TOWN.sel = null; render(1); render(1);
      const r = hLotRect(key), Z = TOWN.z, x0 = Math.round((r[0] + r[2] - 30 - TOWN.vl) * Z), y0 = Math.round((r[1] + 1 - TOWN.vt) * Z), w = 29 * Z, h = 10 * Z, cnt = () => { const d = ctx.getImageData(x0, y0, w, h).data; let fig = 0, dark = 0; for (let i = 0; i < d.length; i += 4) { if (d[i] > 235 && d[i + 1] > 220 && d[i + 2] > 130 && d[i + 2] < 200) fig++; if (d[i] + d[i + 1] + d[i + 2] < 110) dark++; } return [fig, dark]; };
      const a = cnt(); TOWN.sel = key; render(1); const b = cnt(); TOWN.sel = null; render(1); return { key, a, b, box: [x0, y0, w, h], n: hInsideN(key) }; })(%s)""" % json.dumps(key or '-1n'))
    t.check('drawn with the town: chosen, the plate and its figures are in the corner of the frame; not chosen, they are not', o['b'][0] >= 8 and o['b'][0] > o['a'][0] + 6 and o['b'][1] > o['a'][1] + 40, o)
    if 'view' not in want: t.shot('windows_count.png')

# ---------------------------------------------------------------- view
if 'view' in want:
    t.js("HOMES()"); t.js("SETTLE(.66)")
    # (a home with people in it and an empty cottage, both in the view; the light at the middle of each of their windows,
    # the brightest of them: someone may stand in front of one)
    VIEW = """(keys => { const out = {}; for (const key of keys) { const L = HS.lots[key], s = hearthSprite(L.k, L.lv, L.seed), p = hLotAt(key), Z = TOWN.z; let best = 0, rgb = null;
        for (const q of s.win) { const X = Math.round((p[0] - s.ax + q[0] + q[2] / 2 - TOWN.vl) * Z), Y = Math.round((p[1] - s.h + q[1] + q[3] * .56 - TOWN.vt) * Z); if (X < 2 || Y < 2 || X > cv.width - 3 || Y > cv.height - 3) continue; const d = ctx.getImageData(X - 1, Y - 1, 3, 3).data; let v = 0, c = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) { const u = d[i] + d[i + 1] + d[i + 2]; if (u > v) { v = u; c = [d[i], d[i + 1], d[i + 2]]; } } if (v > best) { best = v; rgb = c; } }
        out[key] = [best, rgb, hInsideN(key), Math.round(hWinK(key) * 100) / 100]; } return out; })"""
    ind = t.js("hIndoors()")
    lit = '-4n' if ind.get('-4n') else None
    t.check('the big house to the west has someone in it', lit is not None, ind)
    if lit:
        t.js("(() => { const a = hLotAt('-4n')[0], b = hLotAt('-1n')[0]; go((a + b) / 2, 210); for (let i = 0; i < 30; i++) { tick(); G.clock = .66; } HWIN.still = 1; render(1); render(1); return 1; })()")
        o = t.js(VIEW + "(['-4n', '-1n', '-2n'])")
        print('    the view at night:', json.dumps(o), flush=True)
        t.check('drawn with the town, the windows of the home with people in it are bright', o['-4n'][0] >= 520 and o['-4n'][3] == 1, o)
        # (the heart of a lit pane with the glow about it laid over is as bright as the screen goes in red and green)
        t.check('...and warm: no less red than green, and a good deal more of both than blue', o['-4n'][1][0] >= o['-4n'][1][1] > o['-4n'][1][2] + 30, o['-4n'])
        t.check("the empty cottages' windows are dark beside them", o['-1n'][0] <= o['-4n'][0] - 150 and o['-2n'][0] <= o['-4n'][0] - 150 and o['-1n'][3] == 0, o)
        t.shot('windows_night.png')
        p = t.js("(() => { const was = SETTINGS.fx; SETTINGS.fx = 'plain'; render(1); render(1); const o = " + VIEW + "(['-4n']); SETTINGS.fx = was; render(1); return o; })()")
        t.check('with EFFECTS: PLAIN nothing shines, as before', p['-4n'][0] <= o['-4n'][0] - 150, [p, o['-4n']])
        t.js("HWIN.still = 0; 0")
t.done()
