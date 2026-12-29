# The weather (game/16-hearth/65-weather.js; its numbers in game/00-balance/1-balance.js, weather; what is heard of it in
# 67-nature.js; the trees it burns kept in 47-freeform.js and stood withered by 10-country.js).
# Checked here, a part at a time (each named on the command line runs alone; none named, all of them):
#   kinds   every weather comes light, middling or heavy, by chance, and a thunderstorm never light; one that begins of
#           itself gets no heavier than it was drawn; hail, sleet and gales come as well as rain, fog and storms, and
#           storms the least often
#   seen    a thin fog hides nobody; a thick one closes in about you: who stands by you is seen, who stands a little way
#           off is not; a heavy shower dims the land far off; more rain is more streaks; heavier hail is bigger stones
#   hail    light hail hurts nobody; heavier hail hurts whoever stands in the open, the heaviest the most; nobody under
#           a tree or in the town, and not the small game
#   bolt    lightning is seen coming for a second; dead under it it does 300, a step or two off much less, and nothing
#           past its reach; near enough it throws and burns; hardly any is meant for a warden, and the rest land clear of them
#   fire    what it lands on is alight: a tree burns and then stands withered, for good (kept with the town), and is not
#           struck again; a roof is set alight, never the keep; the grass burns a while and is black a while after
#   pace    a storm, sleet, hail and the heaviest rain slow everyone; a light rain does not; a gale slows whoever walks into
#           it and helps whoever walks with it; a warden pushing past a tree is slowed
#   light   the day goes slowly and comes slowly: no step in it, from full day to full night in a good minute and a half
#   sounds  hail is heard, louder the heavier it falls, and not under a clear sky
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town
from sky import QUIET, TOOLS
PARTS = ['kinds', 'seen', 'hail', 'bolt', 'fire', 'pace', 'light', 'sounds']
want = [a for a in sys.argv[1:] if a in PARTS] or PARTS

t = Town()
t.step(30); t.grow()
t.js(QUIET); t.js(TOOLS)   # (a quiet town on a fair morning; go, SKY, OPEN, TREES, STILL, BOX, STEP, BEAST: helpers/sky.py tells what each is)
P = t.js("OPEN()")
print('    open ground:', P, flush=True)
t.check('(there is open ground outside the town: plain grass, with no tree near)', bool(P), P)
if not P:
    t.done()
B = t.js("BALANCE_CONFIG.weather")
t.js("(() => { const [x, y] = OPEN(); go(x, y); for (let i = 0; i < 4; i++) tick(); render(1); render(1); return 1; })()")

# ---------------------------------------------------------------- kinds
if 'kinds' in want:
    o = t.js("""(() => { const out = {}, N = 4000; for (const k of ['rain', 'fog', 'storm', 'hail', 'snow', 'sleet', 'gale']) { let lo = 0, hi = 0, mn = 9, mx = 0; for (let i = 0; i < N; i++) { const v = hWxSev(k); if (v < .45) lo++; if (v >= .75) hi++; mn = Math.min(mn, v); mx = Math.max(mx, v); } out[k] = [+(lo / N).toFixed(3), +(hi / N).toFixed(3), +mn.toFixed(3), +mx.toFixed(3)]; } out.clear = hWxSev('clear'); return out; })()""")
    print('   ', o, flush=True)
    soft = [k for k in o if k not in ('storm', 'clear')]
    t.check('every weather comes light, middling or heavy: about two in five light, one in five heavy, none thinner than a quarter', all(.33 < o[k][0] < .47 and .15 < o[k][1] < .25 and o[k][2] >= .25 and o[k][3] <= 1 for k in soft), o)
    t.check('a thunderstorm is never a light one', o['storm'][0] == 0 and o['storm'][2] >= B['stormLeast'] and o['storm'][3] <= 1, o['storm'])
    # (a weather that begins of itself: the game's own pick is made to say hail, and the hour of the change has come)
    o = t.js("""(() => { const p0 = window.hWxPick; SKY('clear', 0); window.hWxPick = () => 'hail'; HWX.end = HWX.t; hWeatherTick(); window.hWxPick = p0; const k = HWX.k, most = HWX.most, end = HWX.end; let top = 0; for (let i = 0; i < 1200; i++) { hWeatherTick(); top = Math.max(top, HWX.amt); }
      const r = { k, most: +most.toFixed(3), end, top: +top.toFixed(3), amt: +HWX.amt.toFixed(3), long: HWX_LONG.hail, hail: +HWX.hail.toFixed(3) }; SKY('clear', 0); return r; })()""")
    print('   ', o, flush=True)
    t.check('one that begins of itself is drawn as heavy as it will get, comes on slowly, and gets no heavier', o['k'] == 'hail' and .25 <= o['most'] <= 1 and abs(o['top'] - o['most']) < .002 and abs(o['amt'] - o['most']) < .002 and o['hail'] == o['amt'], o)
    t.check('hail is a short spell: a minute at the most', o['long'][0] <= o['end'] <= o['long'][1] <= 3600, o)
    # (the game's own pick, many times over, in this land with no traits; and what the table says it should come to)
    o = t.js("""(() => { const pick = window.__wxp || hWxPick, u = HU.cmd, d0 = HS.day, N = 30000, O = {}, w = Object.assign({}, HWX_W[hRegAt(u.x, u.y).bio] || HWX_W.vale); HS.day = 5; HWX.k = 'clear'; for (let i = 0; i < N; i++) { const k = pick(); O[k] = (O[k] || 0) + 1; } HS.day = d0;
      let sum = 0; for (const k in w) sum += w[k]; const want = {}; for (const k in w) want[k] = +(w[k] / sum).toFixed(4); for (const k in O) O[k] = +(O[k] / N).toFixed(4); return { bio: hRegAt(u.x, u.y).bio, got: O, want, lands: Object.keys(HWX_W).map(b => [b, HWX_W[b].storm || 0, Object.values(HWX_W[b]).reduce((a, c) => a + c, 0)]) }; })()""")
    print('   ', o, flush=True)
    t.check('rain, fog, storms, hail, sleet and gales all come, each as often as the land has it', set(o['got']) == set(o['want']) and all(abs(o['got'][k] - o['want'][k]) < max(.012, o['want'][k] * .2) for k in o['want']) and all(k in o['got'] for k in ('rain', 'fog', 'storm', 'hail', 'sleet', 'gale')), [o['got'], o['want']])
    t.check('a thunderstorm is the rarest of the great weathers: in no land more than one sky in ten', all(q[1] / q[2] < .1 for q in o['lands']), o['lands'])

# ---------------------------------------------------------------- seen
if 'seen' in want:
    # (two stags that stand where they are put: one beside the warden, one a little way off, on the screen. How much of
    #  each is in the picture: the picture with them and the picture without them, where each stands)
    o = t.js("""(() => { const [x, y] = OPEN(), far = Math.min(240, Math.round(TOWN.vw / 2 - 40)); go(x, y); G.clock = .3; updateSun(); const a = BEAST('stag', x - 16, y + 2), b = BEAST('stag', x + far, y + 2); for (let i = 0; i < 4; i++) render(1);
      const see = (k, amt) => STILL(shot => { SKY(k, amt); a.hid = b.hid = false; const A = shot(); a.hid = b.hid = true; const C = shot(); a.hid = b.hid = false; return [BOX(A, C, a.x, a.y), BOX(A, C, b.x, b.y)]; });
      const base = see('clear', 0), R = {}; for (const [k, amt] of [['fog', .3], ['fog', .75], ['fog', 1], ['rain', .3], ['rain', 1], ['snow', 1], ['hail', 1], ['gale', 1]]) { const v = see(k, amt); R[k + ' ' + amt] = [+(v[0] / base[0]).toFixed(3), +(v[1] / base[1]).toFixed(3)]; }
      a.gone = b.gone = true; a.dead = b.dead = true; SKY('clear', 0); return { far, base, R, vw: Math.round(TOWN.vw), z: TOWN.z }; })()""")
    print('   ', o, flush=True)
    R = o['R']
    t.check('(both are in the picture under a clear sky)', o['base'][0] > 2000 and o['base'][1] > 2000, o)
    t.check('a thin fog hides nobody: who stands a little way off is still seen', R['fog 0.3'][1] > .45 and R['fog 0.3'][0] > .45, R)
    t.check('a thick fog closes in: who stands beside you is seen, who stands a little way off is all but gone', R['fog 1'][0] > .2 and R['fog 1'][1] < .12 and R['fog 1'][0] > R['fog 1'][1] * 4, R)   # (a fen's fog is the thickest: there even who stands beside you is faint)
    t.check('...and the thicker, the less of them: thin, thicker, thickest', R['fog 0.3'][1] > R['fog 0.75'][1] > R['fog 1'][1], R)
    t.check('a light rain hides nothing; a heavy shower dims who stands far off, and does not hide them', R['rain 0.3'][1] > .7 and .15 < R['rain 1'][1] < R['rain 0.3'][1] - .1, R)
    t.check('hail and a gale hide nobody', R['hail 1'][1] > .5 and R['gale 1'][1] > .5, R)
    # (what falls, by how heavy it is: the streaks of rain, the stones of hail and their sizes, the leaves of a gale)
    o = t.js("""(() => { const n = (k, amt, what) => { SKY(k, amt); for (let i = 0; i < 3; i++) render(1); const L = HWX[what]; return what === 'stones' ? [L.length, Math.max(0, ...L.map(d => d[3]))] : L.length; };
      const r = { rain: [n('rain', .3, 'drops'), n('rain', .6, 'drops'), n('rain', 1, 'drops')], hail: [n('hail', .3, 'stones'), n('hail', .6, 'stones'), n('hail', 1, 'stones')], gale: [n('gale', .3, 'bits'), n('gale', 1, 'bits')], snow: 0 }; SKY('clear', 0); for (let i = 0; i < 3; i++) render(1); r.none = [HWX.drops.length, HWX.stones.length, HWX.bits.length]; return r; })()""")
    print('   ', o, flush=True)
    t.check('a light rain is a few streaks, a shower many times as many', 0 < o['rain'][0] and o['rain'][0] * 2 < o['rain'][1] and o['rain'][1] * 1.5 < o['rain'][2] and o['rain'][2] > o['rain'][0] * 5, o['rain'])
    t.check('light hail is small stones; heavier hail has bigger ones in it, and the heaviest the biggest', o['hail'][0][1] == 1 and o['hail'][1][1] == 2 and o['hail'][2][1] == 3 and o['hail'][0][0] < o['hail'][1][0] < o['hail'][2][0], o['hail'])
    t.check('a gale carries leaves and dust, more of them the harder it blows; and a clear sky nothing', 0 < o['gale'][0] < o['gale'][1] and o['none'] == [0, 0, 0], o)
    # (rain is seen to land: on the ground, and on the leaves of the trees; hail lies a moment where it fell)
    o = t.js("""(() => { const T = TREES()[0]; if (!T) return null; go(T.x + 30, T.y + 20); for (let i = 0; i < 4; i++) render(1); const n = (k, amt) => { SKY(k, amt); let g = 0, lf = 0, st = 0; for (let i = 0; i < 40; i++) { render(1); } for (const s of HWX.spl) { if (s.k === 0) g++; else if (s.k === 1) lf++; else st++; } return [g, lf, st]; };
      const r = { rain: n('rain', 1), light: n('rain', .2), hail: n('hail', 1) }; const f0 = SETTINGS.fx; SETTINGS.fx = 'plain'; r.plain = n('rain', 1); SETTINGS.fx = f0; r.fx = [f0, fxPlain()]; SKY('clear', 0); for (let i = 0; i < 3; i++) render(1); const [x, y] = OPEN(); go(x, y); return r; })()""")
    print('   ', o, flush=True)
    t.check('rain is seen to land, on the ground and on the leaves of the trees; hail lies where it fell a moment', bool(o) and o['rain'][0] > 3 and o['rain'][1] > 0 and o['rain'][2] == 0 and o['hail'][2] > 3 and sum(o['light']) < sum(o['rain']), o)
    t.check('...and none of it with EFFECTS: PLAIN', bool(o) and o['plain'] == [0, 0, 0], o)
    # (pictures to look at: each weather over the same ground, a stag beside the warden and one a little way off)
    t.js("(() => { const [x, y] = OPEN(); go(x, y); window.__st = [BEAST('stag', x - 16, y + 2), BEAST('stag', x + 120, y + 6), BEAST('stag', x + 230, y - 4)]; return 1; })()")
    for name, k, amt in (('fog_thin', 'fog', .3), ('fog_thick', 'fog', 1), ('rain_light', 'rain', .3), ('rain_heavy', 'rain', 1), ('storm', 'storm', 1), ('hail_light', 'hail', .3), ('hail_heavy', 'hail', 1), ('gale', 'gale', 1), ('sleet', 'sleet', 1), ('snow', 'snow', 1)):
        t.js("(() => { SKY(%s, %s); for (let i = 0; i < 30; i++) render(1); return 1; })()" % (json.dumps(k), amt)); t.shot('hearth_weather_%s.png' % name)
    t.js("(() => { for (const q of window.__st) { q.gone = true; q.dead = true; } SKY('clear', 0); render(1); return 1; })()")

# ---------------------------------------------------------------- hail
if 'hail' in want:
    # (3000 ticks of each: the warden out in the open, a wolf beside them, a wolf under a tree, a wolf in the town, a stag
    #  in the open. What each has lost)
    o = t.js("""(() => { const [x, y] = OPEN(), T = TREES()[0], u = HU.cmd; go(x, y); const open = BEAST('wolf', x + 16, y), tree = T ? BEAST('wolf', T.x, T.y - 2) : null, town = BEAST('wolf', hMid() + 30, HPLAN.fire + 30), stag = BEAST('stag', x - 16, y), all = [u, open, tree, town, stag];
      const run = amt => { SKY('hail', amt); for (const q of all) if (q) q.hp = q.maxhp = 1e6; for (let i = 0; i < 3000; i++) hWeatherTick(); return all.map(q => q ? Math.round(1e6 - q.hp) : -1); };
      const r = { light: run(.4), mid: run(.6), heavy: run(1), roofed: [hWxRoofed(u), hWxRoofed(open), tree ? hWxRoofed(tree) : null, hWxRoofed(town)], prey: [stag.prey, open.prey] }; for (const q of all) if (q && q !== u) { q.gone = true; q.dead = true; } SKY('clear', 0); go(x, y); return r; })()""")
    print('   ', o, flush=True)
    t.check('light hail only rattles: it hurts nobody', o['light'] == [0, 0, -1 if o['light'][2] < 0 else 0, 0, 0], o)
    t.check('heavier hail hurts whoever stands out in the open, and the heaviest the most', 0 < o['mid'][0] < o['heavy'][0] and 0 < o['mid'][1] < o['heavy'][1] and o['heavy'][0] > 15, o)
    t.check('nobody under a tree is hit, nor in the town, nor the small game that has gone to ground', o['heavy'][2] <= 0 and o['heavy'][3] == 0 and o['heavy'][4] == 0 and o['roofed'] == [False, False, True if o['roofed'][2] is not None else None, True], o)

    # (a tree whose foot is on the edge of one of the country's squares, 256 a side, by which its things are kept: under it
    # from over that edge is under it too. It was not: about one tree in sixty let the hail through to one side of it)
    o = t.js("""(() => { const C = HC, out = [0, 0, 0]; for (let cy = 1; cy < (C.H >> 8); cy++) for (let cx = 1; cx < (C.W >> 8); cx++) for (const q of hThings(cx, cy)) { const K = HWX_TREES[q[2]]; if (!K || !K[q[3]]) continue; const X = q[1] - C.x0 - cx * 256, Y = q[0] - C.y0 - cy * 256; let at = null; if (Y >= 0 && Y < 6) at = { x: q[1], y: q[0] - Y - 1 }; else if (X >= 0 && X < 5) at = { x: q[1] - X - 1, y: q[0] - 1 }; if (!at) continue; out[0]++; if (hWxTreeBy(at)) out[1]++; if (hWxTreeBy({ x: at.x - 40, y: at.y - 60 }) && !hThings(cx - 1, cy - 1).length) out[2]++; } return out; })()""")
    t.check('under a tree is under it from every side, on the edge of a square of the country too (%d such trees)' % o[0], o[0] > 20 and o[1] == o[0], o)

# ---------------------------------------------------------------- bolt
if 'bolt' in want:
    L = B['bolt']
    # (the warden stood so far from where it lands, each in turn: what it cost them, whether it threw them, whether they burn)
    o = t.js("""(() => { const [x, y] = OPEN(), u = HU.cmd, out = []; for (const d of [0, 5, 16, 30, 40, 47]) { go(x + d, y); SKY('storm', 1); HWX.fires.length = 0; tick(); const hp = u.hp; HWX.hits.push({ x, y, t: 0, at: 3, pts: null }); for (let i = 0; i < 3; i++) tick(); out.push([d, Math.round(hp - u.hp), u.st, !!(u.ws && u.ws.burn > HU.t)]); }
      HWX.fires.length = 0; HWX.hits.length = 0; SKY('clear', 0); go(x, y); return out; })()""")
    print('   ', o, flush=True)
    by = {q[0]: q for q in o}
    fall = lambda d: L['dmg'] * (1 - d / L['r']) ** 2
    t.check('dead under it, lightning does 300', abs(by[0][1] - L['dmg']) <= 1 and abs(by[5][1] - L['dmg']) <= 1 and L['dmg'] == 300, o)
    t.check('a step or two off it does much less, less with every step, and nothing past its reach', all(abs(by[d][1] - fall(d)) <= 1.5 for d in (16, 30, 40)) and by[16][1] < 150 and by[40][1] < 10 and by[47][1] == 0, [o, [round(fall(d), 1) for d in (16, 30, 40)]])
    t.check('near enough it throws them and sets them alight; further off it does neither', by[0][2] == 'stun' and by[0][3] and by[16][2] == 'stun' and by[16][3] and by[30][2] != 'stun' and not by[30][3] and not by[47][3], o)
    o = t.js("""(() => { const [x, y] = OPEN(), u = HU.cmd; go(x, y); SKY('storm', 1); tick(); hWxBolt(x, y); const h = HWX.hits[HWX.hits.length - 1], at = h.at, hp = u.hp; for (let i = 0; i < at - 1; i++) tick(); const before = Math.round(hp - u.hp), glow = h.t < h.at && !h.pts; tick(); const after = Math.round(hp - u.hp);
      HWX.fires.length = 0; HWX.hits.length = 0; SKY('clear', 0); go(x, y); return { at, before, glow, after }; })()""")
    print('   ', o, flush=True)
    t.check('it is seen coming: the ground glows for a second before it lands, and until then it hurts nobody', o['at'] >= 60 and o['before'] == 0 and o['glow'] and o['after'] >= 299, o)
    # (where the storm puts them, 3000 times over: how many are meant for where the warden stands, and how near the rest come)
    o = t.js("""(() => { const [x, y] = OPEN(), u = HU.cmd, f0 = hWxBolt, rec = [], waits = []; go(x, y); SKY('storm', 1); hWxBolt = function (bx, by) { rec.push(Math.hypot(bx - u.x, by - u.y)); };
      try { for (let i = 0; i < 3000; i++) { HWX.boltT = 1; hWeatherTick(); waits.push(HWX.boltT); } } finally { hWxBolt = f0; }
      const slow = []; SKY('storm', .65); hWxBolt = function () { }; try { for (let i = 0; i < 600; i++) { HWX.boltT = 1; hWeatherTick(); slow.push(HWX.boltT); } } finally { hWxBolt = f0; }
      const mean = L => L.reduce((a, b) => a + b, 0) / L.length, off = rec.filter(d => d > 1); SKY('clear', 0); HWX.hits.length = 0;
      return { n: rec.length, aimed: rec.length - off.length, nearest: Math.round(Math.min(...off)), furthest: Math.round(Math.max(...off)), wait: [Math.min(...waits), Math.max(...waits), Math.round(mean(waits))], slow: Math.round(mean(slow)) }; })()""")
    print('   ', o, flush=True)
    t.check('hardly any is meant for where a warden stands: one or two in a hundred, or fewer', o['n'] > 2500 and 0 < o['aimed'] / o['n'] < .03 and L['aim'] <= .02, o)
    t.check('...and the rest land clear of them: none within its reach', o['nearest'] > L['r'] and o['furthest'] <= L['off'][1] + L['tall'] + 1, o)
    # (in the town, beside a house: a roof near where it is to land draws it, but never one so near the warden that it would reach them)
    r = t.js("""(() => { const u = HU.cmd, f0 = hWxBolt, L = Object.keys(HS.lots).filter(k => k !== HKEEP && HS.lots[k].lv > 0).map(k => hLotRect(k)).sort((a, b) => Math.abs(a[0] - hMid()) - Math.abs(b[0] - hMid())), q = L[0], tops = L.map(q => [Math.round(q[0] + q[2] / 2), Math.round(q[1] + q[3] - 3)]), rec = []; go(q[0] + q[2] / 2, q[1] + q[3] + 9); SKY('storm', 1); hWxBolt = function (bx, by) { rec.push([Math.hypot(bx - u.x, by - u.y), tops.some(p => p[0] === bx && p[1] === by)]); };
      try { for (let i = 0; i < 4000; i++) { HWX.boltT = 1; hWeatherTick(); } } finally { hWxBolt = f0; } SKY('clear', 0); HWX.hits.length = 0; const [x, y] = OPEN(); go(x, y); const off = rec.filter(q => q[0] > 1); return { n: rec.length, by: +Math.hypot(tops[0][0] - (q[0] + q[2] / 2), 12).toFixed(1), roofs: off.filter(q => q[1]).length, near: Math.round(Math.min(...off.map(q => q[0]))) }; })()""")
    t.check('beside a house in the town, one in many falls on a roof, and never on one within its reach of the warden (the house stands %s from them)' % r['by'], r['n'] > 3500 and r['roofs'] > 0 and r['near'] > L['r'] - 1 and r['by'] < L['r'], r)
    t.check('a bolt comes every five to fifteen seconds in the heaviest storm, and less often in a lighter one', o['wait'][0] >= L['every'][0] and o['wait'][1] <= L['every'][1] and 1.2 < o['slow'] / o['wait'][2] < 1.5, o)

# ---------------------------------------------------------------- fire
if 'fire' in want:
    L = B['bolt']
    T = t.js("TREES()[0] || null")
    t.check('(there is a tree out there)', bool(T), T)
    if T:
        # (lightning on a tree: it is known for the tree's from the first, and ends up in its crown; then the tree is alight)
        o = t.js("""(() => { const T = TREES()[0], C = HC, u = HU.cmd; go(T.x - 70, T.y - 40); SKY('storm', 1); tick(); const hp = u.hp, was = hThings((T.x - C.x0) >> 8, (T.y - C.y0) >> 8).find(q => q[1] === T.x && q[0] === T.y); hWxBolt(T.x + 2, T.y - 1); const h = HWX.hits[HWX.hits.length - 1];
          const r = { was: was && [was[2], was[3]], hit: [h.x === T.x && h.y === T.y, h.tree === T.o, h.top > 8] }; for (let i = 0; i < h.at; i++) hWeatherTick(); const f = HWX.fires.find(q => q.k === 'tree'); r.fire = f ? [f.o === T.o, f.life, f.x === T.x && f.y === T.y] : null; r.end = h.pts ? Math.round(T.y - h.pts[h.pts.length - 1][1]) : -1; r.hurt = Math.round(hp - u.hp);
          const list = [], lights = []; hThingsList(list, lights, T.x - 60, T.x + 60, T.y - 80, T.y + 60); r.drawn = [list.filter(e => e[1] === 2).length, lights.filter(q => Math.hypot(q[0] - T.x, q[1] - T.y) < 80).length];
          SKY('clear', 0); G.clock = .3; updateSun(); for (let i = 0; i < 3; i++) render(1); const d = ctx.getImageData(0, 0, cv.width, cv.height).data; let fl = 0; for (let i = 0; i < d.length; i += 4) if ((d[i] === 255 && d[i + 1] === 122 && d[i + 2] === 42) || (d[i] === 255 && d[i + 1] === 211 && d[i + 2] === 90)) fl++; r.flames = fl; window.__f = f; return r; })()""")
        print('   ', o, flush=True)
        t.check('lightning that lands by a tree lands on the tree, up in its crown', o['hit'] == [True, True, True] and o['end'] > 8, o)
        t.check('the tree is alight: flames in it, and it lights the dark about it', bool(o['fire']) and o['fire'][0] and o['fire'][2] and L['tree'][0] <= o['fire'][1] <= L['tree'][1] and o['drawn'][0] >= 1 and o['drawn'][1] >= 1 and o['flames'] > 20, o)
        t.check('...and whoever stands well off it is not hurt', o['hurt'] == 0, o)
        t.shot('hearth_weather_tree_alight.png')
        t.js("(() => { const f = window.__f; while (f.t < f.life * .55) hWeatherTick(); G.clock = .8; updateSun(); for (let i = 0; i < 6; i++) render(1); return 1; })()"); t.shot('hearth_weather_tree_night.png')
        t.js("(() => { G.clock = .3; updateSun(); for (let i = 0; i < 3; i++) render(1); return 1; })()"); t.shot('hearth_weather_tree_charred.png')
        # (it burns; most of the way through, the bare tree is what stands there; then the fire is out)
        o = t.js("""(() => { const T = TREES()[0], C = HC, f = window.__f, at = () => { const q = hThings((T.x - C.x0) >> 8, (T.y - C.y0) >> 8).find(q => q[1] === T.x && q[0] === T.y); return q ? [q[2], q[3]] : null; }, r = { half: null, late: null, done: null };
          while (f.t < f.life * .5) hWeatherTick(); r.half = [at(), HFREE.burnt.has(T.o), HWX.fires.includes(f)]; while (f.t < f.life * .6 + 2) hWeatherTick(); r.late = [at(), HFREE.burnt.has(T.o), HS.burnt.includes(hTref(T.o)), HWX.fires.includes(f)];
          while (f.t < f.life * .8) hWeatherTick(); for (let i = 0; i < 3; i++) render(1); window.__r = r; return 1; })()""")
        t.shot('hearth_weather_tree_bare.png')
        o = t.js("""(() => { const C = HC, f = window.__f, r = window.__r, at = () => { const q = hThings((f.x - C.x0) >> 8, (f.y - C.y0) >> 8).find(q => q[1] === f.x && q[0] === f.y); return q ? [q[2], q[3]] : null; };
          while (HWX.fires.includes(f) && f.t < 5000) hWeatherTick(); r.done = [at(), HWX.fires.length, f.t >= f.life]; r.again = hWxTallAt(f.x, f.y, 3) === null; r.saved = JSON.parse(JSON.stringify(hearthSave())).burnt; r.ref = hTref(f.o); for (let i = 0; i < 3; i++) render(1); return r; })()""")
        t.shot('hearth_weather_tree_withered.png')
        print('   ', o, flush=True)
        t.check('halfway through it is still the tree it was, burning', bool(o['half'][0]) and o['half'][0] != ['wild', 0] and o['half'][1] is False and o['half'][2] is True, o)
        t.check('then it stands withered, bare, where it grew; the fire dies down and is out', o['late'][0] == ['wild', 0] and o['late'][1] and o['late'][2] and o['late'][3] and o['done'][0] == ['wild', 0] and o['done'][1] == 0 and o['done'][2], o)
        t.check('a withered tree is not struck again, and it is kept with the town', o['again'] and o['ref'] in o['saved'], o)
        # (the town saved and opened again: the tree is still withered. And the trees it has not burned are as they were)
        o = t.js("""(() => { const C = HC, T = { x: %d, y: %d, o: %d }, near = () => JSON.stringify(hThings((T.x - C.x0) >> 8, (T.y - C.y0) >> 8)), a = near(), d = JSON.parse(JSON.stringify(hearthSave())); hearthLoad(d); hearthBegin(false); const b = near(), q = hThings((T.x - HC.x0) >> 8, (T.y - HC.y0) >> 8).find(q => q[1] === T.x && q[0] === T.y);
          return { same: a === b, still: q ? [q[2], q[3]] : null, set: HFREE.burnt.has(T.o), kept: HS.burnt.length }; })()""" % (T['x'], T['y'], T['o']))
        print('   ', o, flush=True)
        t.check('opened again, it still stands withered, and everything about it is as it was', o['same'] and o['still'] == ['wild', 0] and o['set'] and o['kept'] == 1, o)
        t.js(QUIET)
        t.js("(() => { const [x, y] = OPEN(); go(x, y); for (let i = 0; i < 4; i++) tick(); render(1); return 1; })()")
    # (a roof: the nearest building to a point in the town; never the keep)
    o = t.js("""(() => { const [x, y] = OPEN(), u = HU.cmd; go(x, y); const key = Object.keys(HS.lots).find(k => k !== HKEEP && HS.lots[k].lv >= 1 && !HS.lots[k].fire); if (!key) return null; const q = hLotRect(key), R = hWxRoofAt(q[0] + q[2] / 2, q[1] + q[3] - 3, 30), kq = hLotRect(HKEEP), keep = hWxRoofAt(kq[0] + kq[2] / 2, kq[1] + kq[3] - 3, 3);
      SKY('storm', 1); hWxBolt(R[0], R[1]); const h = HWX.hits[HWX.hits.length - 1], r = { key, found: R && R[2] === key, keep: keep ? keep[2] : null, hit: [h.lot === key, h.top > 5], before: !!HS.lots[key].fire, lit0: hWxAlight() }; for (let i = 0; i < h.at; i++) hWeatherTick(); r.after = !!HS.lots[key].fire; r.lit = hWxAlight(); r.second = hWxRoofAt(R[0], R[1], 30) ? hWxRoofAt(R[0], R[1], 30)[2] !== key : true;
      hPutOut(key); HWX.hits.length = 0; SKY('clear', 0); return r; })()""")
    print('   ', o, flush=True)
    t.check('lightning that lands on a roof sets the building alight; it is never the keep', bool(o) and o['found'] and o['hit'] == [True, True] and not o['before'] and not o['lit0'] and o['after'] and o['lit'] and o['second'] and o['keep'] != t.js("HKEEP"), o)
    # (the grass: it burns a while, whoever stands in it burns, and it is black a while after; water does not burn)
    o = t.js("""(() => { const [x, y] = OPEN(), u = HU.cmd, gx = x + 120; go(x, y); SKY('storm', 1); tick(); hWxBolt(gx, y); const h = HWX.hits[HWX.hits.length - 1]; for (let i = 0; i < h.at; i++) hWeatherTick(); const f = HWX.fires.find(q => q.k === 'ground'), r = { fire: f ? [Math.round(f.x - gx), f.life] : null, lights: 0 };
      if (!f) return r; const list = [], lights = []; hThingsList(list, lights, gx - 40, gx + 40, y - 40, y + 40); r.lights = lights.length; const w = BEAST('wolf', gx + 2, y); for (let i = 0; i < 45; i++) tick(); r.burns = !!(w.ws && w.ws.burn > HU.t); r.me = !!(u.ws && u.ws.burn > HU.t); w.gone = true; w.dead = true;
      while (HWX.fires.includes(f) && f.t < 3000) hWeatherTick(); r.out = [HWX.fires.length, HWX.scorch.length]; for (let i = 0; i < 3601; i++) hWeatherTick(); r.grown = HWX.scorch.length;
      let wet = null; const C = HC; for (let yy = C.y0 + 100; yy < C.y0 + C.H - 100 && !wet; yy += 24) for (let xx = C.x0 + 100; xx < C.x0 + C.W - 100 && !wet; xx += 24) if (hDepthAt(xx, yy) > 4 && hColdAt(xx, yy) < .1) wet = [xx, yy];
      if (wet) { HWX.hits.push({ x: wet[0], y: wet[1], t: 0, at: 2, pts: null }); for (let i = 0; i < 3; i++) hWeatherTick(); r.water = HWX.fires.length; } HWX.hits.length = 0; HWX.fires.length = 0; SKY('clear', 0); go(x, y); return r; })()""")
    print('   ', o, flush=True)
    t.check('lightning on the grass sets it alight for a few seconds, and it lights the dark', bool(o['fire']) and o['fire'][0] == 0 and L['ground'][0] <= o['fire'][1] <= L['ground'][1] and o['lights'] >= 1, o)
    t.check('whoever stands in it burns, and nobody who stands off it', o.get('burns') is True and o.get('me') is False, o)
    t.check('it burns out, leaves the grass black, and the black grows over', o.get('out') == [0, 1] and o.get('grown') == 0, o)
    t.check('water does not burn', o.get('water', 0) == 0, o)

# ---------------------------------------------------------------- pace
if 'pace' in want:
    PC = B['pace']
    o = t.js("""(() => { const [x, y] = OPEN(), u = HU.cmd; go(x, y); const R = {}; SKY('clear', 0); const base = STEP(1, 0); for (const [k, amt] of [['rain', .3], ['rain', 1], ['storm', .7], ['storm', 1], ['hail', 1], ['sleet', 1], ['fog', 1], ['snow', 1]]) { SKY(k, amt); R[k + ' ' + amt] = +(STEP(1, 0) / base).toFixed(4); }
      SKY('gale', 1); const q = hWindAng(); R.into = +(STEP(-Math.cos(q), -Math.sin(q)) / base).toFixed(4); R.with = +(STEP(Math.cos(q), Math.sin(q)) / base).toFixed(4); R.across = +(STEP(-Math.sin(q), Math.cos(q)) / base).toFixed(4); SKY('gale', .5); R.half = +(STEP(-Math.cos(q), -Math.sin(q)) / base).toFixed(4);
      SKY('clear', 0); R.base = +base.toFixed(3); R.spd = u.spd; return R; })()""")
    print('   ', o, flush=True)
    near = lambda a, b: abs(a - b) < .012
    t.check('a light rain slows nobody, nor fog; the heaviest rain a little', o['rain 0.3'] == 1 and o['fog 1'] == 1 and near(o['rain 1'], 1 / (1 + PC['rain'])), o)
    t.check('a thunderstorm slows everyone, the more the heavier it is; so do sleet and hail', near(o['storm 1'], 1 / (1 + PC['storm'])) and near(o['storm 0.7'], 1 / (1 + PC['storm'] * .7)) and o['storm 1'] < o['storm 0.7'] < 1 and near(o['sleet 1'], 1 / (1 + PC['sleet'])) and near(o['hail 1'], 1 / (1 + PC['hail'])), o)
    t.check('into a gale is slow going; with it at your back a little quicker; across it as ever; half a gale, half as much', near(o['into'], 1 - PC['gale'][0]) and near(o['with'], 1 + PC['gale'][1]) and near(o['across'], 1) and near(o['half'], 1 - PC['gale'][0] / 2), o)
    # (a tree: stood at its foot, and a little way off it on the same ground; and someone who is no warden, at its foot)
    o = t.js("""(() => { const u = HU.cmd, [ox, oy] = OPEN(), T = TREES()[0]; if (!T) return null; SKY('clear', 0); go(ox, oy); const base = STEP(1, 0); go(T.x, T.y - 3); const by = hWxTreeBy(u), slow = hSlowOf(u), ground = hSlowAt(u.x, u.y, u.light), step = STEP(1, 0), w = BEAST('wolf', T.x, T.y - 3), other = [hSlowOf(w), hSlowAt(w.x, w.y, w.light)]; w.gone = true; w.dead = true;
      go(ox, oy); return { by, slow, ground, ratio: +(base / step).toFixed(3), other, open: [hWxTreeBy(u), hSlowOf(u)], tree: [T.kind, T.lv] }; })()""")
    print('   ', o, flush=True)
    t.check('a warden pushing past a tree goes slower than on the ground about it', bool(o) and o['by'] and o['slow'] >= B['tree'] and o['slow'] >= o['ground'] and abs(o['ratio'] - o['slow']) < .03, o)
    t.check('...only a warden, and only by a tree: on open ground the ground alone counts', bool(o) and o['other'][0] == o['other'][1] and o['open'] == [False, 1], o)

# ---------------------------------------------------------------- light
if 'light' in want:
    o = t.js("""(() => { const c0 = G.clock, at = c => { G.clock = c; return hDarkK(); }; let worst = 0, last = at(0), turns = 0, dir = 0; for (let i = 1; i <= 36000; i++) { const v = at(i / 36000 % 1), d = v - last; worst = Math.max(worst, Math.abs(d)); if (Math.abs(d) > 1e-9) { const s = d > 0 ? 1 : -1; if (dir && s !== dir) turns++; dir = s; } last = v; }
      const pts = {}; for (const c of [.1, .2, .3, .47, .5, .54, .58, .62, .65, .7, .8, .9, .93, .96, 0, .04, .09]) pts[c] = +at(c).toFixed(4); const dn = [.3, .58, .8, .97].map(c => { G.clock = c; updateSun(); return +G.dn.toFixed(3); }); G.clock = c0; updateSun(); return { worst, turns, pts, dn }; })()""")
    print('   ', o, flush=True)
    p = {float(k): v for k, v in o['pts'].items()}
    t.check('by day it is light and by night dark, as ever', p[.1] == 0 and p[.2] == 0 and p[.3] == 0 and p[.47] == 0 and p[.65] == 1 and p[.7] == 1 and p[.8] == 1 and p[.9] == 1 and p[.93] == 1, p)
    t.check('the light goes slowly: darker hour by hour through the evening, and lighter hour by hour through the morning', 0 < p[.5] < p[.54] < p[.58] < p[.62] < 1 and 1 > p[.96] > p[0] > p[.04] > 0 and p[.09] == 0, p)
    t.check('...with no step in it anywhere: from one tick to the next it changes by less than a thousandth, and it turns twice a day', o['worst'] < .001 and o['turns'] == 2, o)
    t.check('from full day to full night takes a minute and a half or more, and so does the morning', B['dusk'][1] - B['dusk'][0] >= .15 and B['dawn'][1] - B['dawn'][0] >= .15, [B['dusk'], B['dawn']])
    t.check('(what people do by night and by day goes by the sun as it always did)', o['dn'] == [1, .667, 0, .25], o['dn'])
    # (the picture itself, out on the open ground, hour by hour through the evening: how light it is)
    o = t.js("""(() => { const [x, y] = OPEN(), c0 = G.clock; go(x, y); SKY('clear', 0); const lum = c => { G.clock = c; updateSun(); for (let i = 0; i < 3; i++) render(1); const d = ctx.getImageData(0, 0, cv.width, cv.height).data; let s = 0, n = 0; for (let i = 0; i < d.length; i += 4 * 97) { s += d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; n++; } return +(s / n).toFixed(2); };
      const r = [.46, .49, .52, .55, .58, .61, .64, .67, .8].map(c => [c, lum(c)]); G.clock = c0; updateSun(); for (let i = 0; i < 3; i++) render(1); return r; })()""")
    print('   ', o, flush=True)
    v = [q[1] for q in o]
    drops = [a - b for a, b in zip(v, v[1:])]
    t.check('the picture darkens a little at a time through the evening: no one step takes even half of it', v[0] > v[-1] * 1.25 and all(d > -1 for d in drops) and max(drops) < (v[0] - v[-1]) * .45 and abs(v[-2] - v[-1]) < 2, [v, drops])

# ---------------------------------------------------------------- sounds
if 'sounds' in want:
    o = t.js("""(() => { const was = [AC, master, noiseBuf, muted, HNAT.au, hBirdCall, hCricket, hFireSnap], now = performance.now, loop = () => ({ l: -1, g: { gain: { setTargetAtTime() { } } }, f: { frequency: { setTargetAtTime() { } } } }); let T = 1e9, song = 0;
      const hid = on => { if (on) Object.defineProperty(document, 'hidden', { get: () => true, configurable: true }); else delete document.hidden; };
      const hear = (k, amt, away) => { AC = { currentTime: 0 }; master = noiseBuf = {}; muted = false; HNAT.au = { wind: loop(), rain: loop(), drip: loop(), pour: loop(), fire: loop(), hail: loop() }; HNAT.songT = HNAT.crikT = HNAT.snapT = 0; song = 0; window.hBirdCall = () => { song++; }; window.hCricket = window.hFireSnap = () => { }; performance.now = () => T;
        try { SKY(k, amt); G.clock = .3; updateSun(); for (let i = 0; i < 200; i++) { T += 400; hNatSound(); } const loud = Object.values(HNAT.au).filter(L => L.l > 0).length; if (away) { song = 0; hid(1); document.dispatchEvent(new Event('visibilitychange')); const at = Object.values(HNAT.au).filter(L => L.l > 0).length; for (let i = 0; i < 200; i++) { T += 400; hNatSound(); } return { loud, at, after: Object.values(HNAT.au).filter(L => L.l > 0).length, song }; } return { hail: +HNAT.au.hail.l.toFixed(4), patter: +HNAT.au.drip.l.toFixed(4), wind: +HNAT.au.wind.l.toFixed(4), song }; }
        finally { hid(0); performance.now = now; AC = was[0]; master = was[1]; noiseBuf = was[2]; muted = was[3]; HNAT.au = was[4]; window.hBirdCall = was[5]; window.hCricket = was[6]; window.hFireSnap = was[7]; } };
      const r = { away: hear('storm', 1, 1), fair: hear('clear', 0, 1), clear: hear('clear', 0), light: hear('hail', .3), heavy: hear('hail', 1), gale: hear('gale', 1), sleet: hear('sleet', 1), made: typeof SFX.hailhit === 'function' && typeof SFX.thunderFar === 'function' }; SKY('clear', 0); return r; })()""")
    print('   ', o, flush=True)
    t.check('hail is heard, louder the heavier it falls; under a clear sky it is not', o['clear']['hail'] <= 0 and 0 < o['light']['hail'] < o['heavy']['hail'] and o['made'], o)
    t.check('with the page put behind another the whole of it falls silent at once and stays so: wind, rain, fire and birds', all(o[k]['loud'] >= n and o[k]['at'] == 0 and o[k]['after'] == 0 and o[k]['song'] == 0 for k, n in (('away', 3), ('fair', 1))), [o['away'], o['fair']])
    t.check('a gale is the wind, loud; sleet is heard as a thin rain; and the birds sing on a fair day and not through hail or a gale', o['gale']['wind'] > o['clear']['wind'] * 2 and o['sleet']['patter'] > 0 and o['clear']['song'] > 0 and o['heavy']['song'] == 0 and o['gale']['song'] == 0, o)

t.shot('hearth_weather.png')
t.done()
