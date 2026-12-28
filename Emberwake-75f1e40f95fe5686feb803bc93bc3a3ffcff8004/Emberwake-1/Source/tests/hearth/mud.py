# Wet ground (game/16-hearth/65-wet-ground.js; its numbers in game/00-balance/1-balance.js, weather.mud; kept with the town in
# 47-freeform.js; told to friends in 99-alive.js, which together6.py looks at).
# Checked here, a part at a time (each named on the command line runs alone; none named, all of them):
#   patches  there are patches of bare earth in the grass: each wholly on plain grass and wholly in its own square of the
#            land's grid, none in the town or in the cold; the same ones every time; a point is in a patch or it is not
#   wet      rain wets the land a little at a time, heavy rain sooner than light, a storm sooner still; with no rain it
#            dries as slowly, sooner in a wind; the days without rain are counted, and rain sets them back
#   slow     dry earth is as the grass is; mud is slower, the wetter the slower, slower for the heavy than for the light of
#            foot; and only on the patch
#   seen     bare earth is seen in the grass; it darkens as it gets wetter; after a long rain puddles stand in it, and not
#            before; after two days without rain it is cracked
#   kept     how wet the land is is kept with the town; a town saved before there was mud opens dry
#   heard    walking in mud is heard, and in puddles it is another sound; on dry earth neither
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town
from sky import QUIET, TOOLS
PARTS = ['patches', 'wet', 'slow', 'seen', 'kept', 'heard']
want = [a for a in sys.argv[1:] if a in PARTS] or PARTS

t = Town()
t.step(30); t.grow()
t.js(QUIET); t.js(TOOLS)   # (a quiet town on a fair morning; go, SKY, OPEN, STILL, STEP: helpers/sky.py tells what each is)
# PATCH(): a good-sized patch near the open ground, with room to stand beside it, no tree over it, and (if there is
# one such) nothing standing on it or just below it: a rock or a tuft there would be measured with the earth
t.js("""(() => { window.PATCH = () => { if (window.__patch) return window.__patch; const C = HC, M = BALANCE_CONFIG.weather.mud, [x, y] = OPEN(), ci = Math.floor((x - C.x0) / M.cell), cj = Math.floor((y - C.y0) / M.cell); let best = null, bd = 1e9;
    const bare = P => { const x0 = P.x - P.r * .4 - 14, x1 = P.x + P.r * .4 + 14, y0 = P.y - P.r * .2 - 4, y1 = P.y + P.r * .2 + 26; for (let b = Math.max(0, Math.floor((y0 - C.y0) / 256)); b <= Math.min((C.H >> 8) - 1, Math.floor((y1 - C.y0) / 256)); b++) for (let a = Math.max(0, Math.floor((x0 - C.x0) / 256)); a <= Math.min((C.W >> 8) - 1, Math.floor((x1 - C.x0) / 256)); a++) { for (const q of hThings(a, b)) if (q[1] > x0 && q[1] < x1 && q[0] > y0 && q[0] < y1) return false; for (const q of hNatChunk(a, b)) if (q[1] > x0 && q[1] < x1 && q[0] > y0 && q[0] < y1) return false; } return true; };
    for (let j = cj - 40; j <= cj + 40; j++) for (let i = ci - 40; i <= ci + 40; i++) { const P = hMudCell(i, j); if (!P || P.r < 22) continue; const d = Math.hypot(P.x - x, P.y - y) + (bare(P) ? 0 : 1e6); if (d < bd && !hFree(P.x - 60, P.y + 36, 6, 0) && !hFree(P.x, P.y, 6, 0) && !hWxTallAt(P.x, P.y, 60) && !hWxTreeBy({ x: P.x, y: P.y }) && hSlowAt(P.x, P.y, 1) === 1) { bd = d; best = P; } }
    return window.__patch = best; }; return 1; })()""")
P = t.js("OPEN() && PATCH() && [PATCH().x, PATCH().y, PATCH().r]")
print('    a patch:', P, flush=True)
t.check('(there is a patch of bare earth out in the grass, with room to stand by it)', bool(P), P)
if not P:
    t.done()
M = t.js("BALANCE_CONFIG.weather.mud")
t.js("(() => { const P = PATCH(); HS.mud = 0; HS.dry = 0; go(P.x - 60, P.y + 36); for (let i = 0; i < 4; i++) tick(); render(1); render(1); return 1; })()")

# ---------------------------------------------------------------- patches
if 'patches' in want:
    o = t.js("""(() => { const C = HC, M = BALANCE_CONFIG.weather.mud, L = [], bad = [], nj = Math.floor(C.H / M.cell), ni = Math.floor(C.W / M.cell);
      for (let j = 0; j < nj; j++) for (let i = 0; i < ni; i++) { const P = hMudCell(i, j); if (!P) continue; L.push(P); const x0 = C.x0 + i * M.cell, y0 = C.y0 + j * M.cell;
        for (const b of P.B) if (P.x + b[0] - b[2] < x0 || P.x + b[0] + b[2] > x0 + M.cell || P.y + b[1] - b[3] < y0 || P.y + b[1] + b[3] > y0 + M.cell) bad.push(['out of its square', i, j]);
        for (const [dx, dy] of [[0, 0], [P.r * .6, 0], [-P.r * .6, 0], [0, P.r * .3], [0, -P.r * .3]]) if (hKindAt(P.x + dx, P.y + dy) !== HK.grass || hDepthAt(P.x + dx, P.y + dy) > 0) bad.push(['not on grass', i, j]);
        if (hInTown(P.x - hMid(), P.y) || hColdAt(P.x, P.y) > .35) bad.push(['in the town or the cold', i, j]);
        if (hMudAt(P.x, P.y) !== P || hMudAt(P.x + P.r + 3, P.y) || hMudAt(P.x, P.y + P.r * .5 + 3) || hMudAt(P.x - P.r - 3, P.y)) bad.push(['in or out', i, j]);
        if (hMudCell(i, j) !== P) bad.push(['another the second time', i, j]); }
      return { n: L.length, share: +(L.length / (ni * nj)).toFixed(3), bad: bad.slice(0, 6), r: [Math.round(Math.min(...L.map(P => P.r))), Math.round(Math.max(...L.map(P => P.r)))], blobs: [Math.min(...L.map(P => P.B.length)), Math.max(...L.map(P => P.B.length))] }; })()""")
    print('   ', o, flush=True)
    t.check('there are patches of bare earth all over the country, a few in every stretch of it', o['n'] > 40 and .01 < o['share'] <= M['share'], o)
    t.check('each lies wholly on plain grass and in its own square, none in the town or the cold; and a point is in one or it is not', o['bad'] == [], o['bad'])
    t.check('they are of different sizes, each a few rounds laid over one another', M['r'][0] <= o['r'][0] < o['r'][1] <= M['r'][1] and o['r'][1] - o['r'][0] > 8 and o['blobs'][0] >= 3 and o['blobs'][1] <= 5, o)

# ---------------------------------------------------------------- wet
if 'wet' in want:
    o = t.js("""(() => { const S = HS, r = {}; G.clock = .3; updateSun(); S.mud = 0; S.dry = 1.5; SKY('rain', 1); let n = 1, step = 0; while (S.mud < .999 && n < 40000) { const m = S.mud; hWeatherTick(); step = Math.max(step, S.mud - m); n++; } r.heavy = n; r.step = +(step * 1e4).toFixed(3); r.dry0 = S.dry;
      const half = (k, a) => { S.mud = 0; SKY(k, a); let n = 1; while (S.mud < .5 && n < 90000) { hWeatherTick(); n++; } return n; }; r.half = { heavy: half('rain', 1), light: half('rain', .3), storm: half('storm', 1) };
      S.mud = 1; S.dry = 0; SKY('clear', 0); n = 1; let down = 0; while (S.mud > .001 && n < 120000) { const m = S.mud; hWeatherTick(); down = Math.max(down, m - S.mud); n++; } r.dries = n; r.down = +(down * 1e4).toFixed(3); r.days = [+S.dry.toFixed(3), +(n / HDAY).toFixed(3)];
      const rate = k => { S.mud = .3; SKY(k, 1); const m = S.mud; for (let i = 0; i < 100; i++) hWeatherTick(); return +((S.mud - m) * 1e4).toFixed(1); };
      r.rate = { storm: rate('storm'), rain: rate('rain'), sleet: rate('sleet'), hail: rate('hail'), fog: rate('fog'), clear: rate('clear'), gale: rate('gale') };
      G.clock = .8; updateSun(); r.night = rate('clear'); G.clock = .3; updateSun(); SKY('clear', 0); S.mud = 0; S.dry = 0; return r; })()""")
    print('   ', o, flush=True)
    t.check('the heaviest rain turns dry earth to standing puddles in three minutes, a little at a time: never a step in it', abs(o['heavy'] - M['wet']) < 30 and o['step'] < 1.3, o)
    t.check('a light rain takes longer and a storm less', o['half']['light'] > o['half']['heavy'] * 3 and o['half']['storm'] < o['half']['heavy'] * .8, o['half'])
    t.check('with no rain it dries as slowly; and the days without rain are counted', M['dry'] * .6 < o['dries'] < M['dry'] * 1.05 and o['down'] < 1 and abs(o['days'][0] - o['days'][1]) < .01 and o['dry0'] == 0, o)
    R = o['rate']
    t.check('whatever falls wet wets it, by how wet it is: a storm, rain, sleet, a little for hail; fog and a clear sky dry it', R['storm'] > R['rain'] > R['sleet'] > R['hail'] > 0 > R['fog'] and R['fog'] == R['clear'], R)
    t.check('it dries sooner in a wind, and by day sooner than by night', R['gale'] < R['clear'] < o['night'] < 0, [R, o['night']])

# ---------------------------------------------------------------- slow
if 'slow' in want:
    o = t.js("""(() => { const S = HS, P = PATCH(), u = HU.cmd, r = {}; SKY('clear', 0); go(P.x, P.y); for (let i = 0; i < 3; i++) tick(); go(P.x, P.y); u.pace = 1;
      const at = m => { S.mud = m; return [+hSlowAt(P.x, P.y, 1).toFixed(3), +hSlowAt(P.x, P.y, 0).toFixed(3), hSlowAt(P.x + P.r + 6, P.y, 1), +(STEP(1, 0) / u.spd).toFixed(3)]; };
      r.dry = at(0); r.damp = at(.4); r.wet = at(M_PUD); r.soaked = at(1); S.mud = 0; go(P.x - 60, P.y + 36); return r; })()""".replace('M_PUD', str(M['puddle'])))
    print('   ', o, flush=True)
    t.check('dry earth is as the grass is: nobody is slowed on it', o['dry'] == [1, 1, 1, 1], o)
    t.check('mud is slow going: at its wettest, as slow as it is meant to be, for the light of foot and for the rest', o['wet'][:2] == M['slow'] and o['soaked'][:2] == M['slow'] and abs(o['soaked'][3] - 1 / M['slow'][0]) < .01, o)
    t.check('...the wetter the slower, and only on the patch', 1 < o['damp'][0] < o['wet'][0] and 1 < o['damp'][1] < o['wet'][1] and o['damp'][0] < o['damp'][1] and o['damp'][2] == 1 and o['soaked'][2] == 1, o)

# ---------------------------------------------------------------- seen
if 'seen' in want:
    # (the same patch looked at dry, cracked, damp, as mud and with puddles in it: how light it is, how blue, and how much of
    #  it differs from the dry one)
    o = t.js("""(() => { const S = HS, P = PATCH(), r = {}; SKY('clear', 0); go(P.x - 60, P.y + 36); for (let i = 0; i < 4; i++) tick();
      const grab = () => { const Z = TOWN.z, x0 = Math.round((P.x - P.r * .4 - TOWN.vl) * Z), x1 = Math.round((P.x + P.r * .4 - TOWN.vl) * Z), y0 = Math.round((P.y - P.r * .2 - TOWN.vt) * Z), y1 = Math.round((P.y + P.r * .2 - TOWN.vt) * Z); return ctx.getImageData(x0, y0, x1 - x0, y1 - y0).data; };
      const lum = d => { let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; return Math.round(s / (d.length / 4)); }, blue = d => { let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 2] > d[i] + 12) n++; return n; }, diff = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 30) n++; return n; };
      STILL(shot => { const at = (m, dry) => { S.mud = m; S.dry = dry; shot(); return grab(); }, f = hMudDraw; hMudDraw = () => {}; let none; try { none = at(0, 0); } finally { hMudDraw = f; }
        const dry = at(0, 0), cracked = at(0, 2.5), fresh = at(0, .9), damp = at(.35, 0), mud = at(M_PUD, 0), soaked = at(1, 0);
        r.n = dry.length / 4; r.lum = { grass: lum(none), dry: lum(dry), damp: lum(damp), mud: lum(mud), soaked: lum(soaked) }; r.shown = diff(none, dry); r.blue = { dry: blue(dry), mud: blue(mud), soaked: blue(soaked) }; r.cracks = [diff(dry, cracked), diff(dry, fresh)]; });
      S.mud = 0; S.dry = 0; return r; })()""".replace('M_PUD', str(M['puddle'])))
    print('   ', o, flush=True)
    L = o['lum']
    # (seen by its colour: in a pale land dry earth is no lighter or darker than the grass about it)
    t.check('bare earth is seen in the grass', o['shown'] > o['n'] * .4, o)
    t.check('it darkens as it gets wetter: pale dry earth, damp earth, mud', L['dry'] > L['damp'] + 10 and L['damp'] > L['mud'] + 10, L)
    t.check('after a long rain puddles stand in it, and not before', o['blue']['soaked'] > o['n'] * .08 and o['blue']['mud'] < o['blue']['soaked'] * .2 and o['blue']['dry'] < o['blue']['soaked'] * .2, o['blue'])
    t.check('after two days without rain it is cracked; before the first day is out it is not', o['cracks'][0] > 12 and o['cracks'][1] == 0, o['cracks'])
    for name, m, dry, k, a in (('cracked', 0, 2.5, 'clear', 0), ('dry', 0, 0, 'clear', 0), ('damp', .35, 0, 'clear', 0), ('mud', .7, 0, 'clear', 0), ('puddles', 1, 0, 'rain', .6)):
        t.js("(() => { SKY(%s, %s); HS.mud = %s; HS.dry = %s; for (let i = 0; i < 30; i++) render(1); return 1; })()" % (json.dumps(k), a, m, dry)); t.shot('hearth_mud_%s.png' % name)
    t.js("(() => { SKY('clear', 0); HS.mud = 0; HS.dry = 0; return 1; })()")

# ---------------------------------------------------------------- heard
if 'heard' in want:
    o = t.js("""(() => { const S = HS, P = PATCH(), u = HU.cmd, r = {}; SKY('clear', 0);
      const walk = m => { S.mud = m; go(P.x - 9, P.y); tick(); go(P.x - 9, P.y); HMUD.stepT = 0; heard.length = 0; const n0 = HU.fx.filter(f => f.k === 'chip').length; keys.KeyD = true; try { for (let i = 0; i < 14; i++) tick(); } finally { keys.KeyD = false; } return [heard.filter(k => k === 'squelch').length, heard.filter(k => k === 'puddle').length, Math.round(u.x - P.x), HU.fx.filter(f => f.k === 'chip').length - n0]; };
      r.dry = walk(0); r.mud = walk(.5); r.puddle = walk(1); S.mud = 1; go(P.x + P.r + 30, P.y); tick(); heard.length = 0; keys.KeyD = true; try { for (let i = 0; i < 14; i++) tick(); } finally { keys.KeyD = false; } r.off = heard.filter(k => k === 'squelch' || k === 'puddle').length; S.mud = 0; go(P.x - 60, P.y + 36); return r; })()""")
    print('   ', o, flush=True)
    t.check('walking on dry earth is not heard', o['dry'][:2] == [0, 0], o)
    t.check('walking in mud is heard, and it flies up from your feet', o['mud'][0] >= 1 and o['mud'][1] == 0 and o['mud'][3] >= 1, o)
    t.check('in puddles it is another sound', o['puddle'][1] >= 1 and o['puddle'][0] == 0, o)
    t.check('...and off the patch there is neither', o['off'] == 0, o)

# ---------------------------------------------------------------- kept
if 'kept' in want:
    o = t.js("""(() => { const r = {}; HS.mud = .637; HS.dry = 1.234; const d = JSON.parse(JSON.stringify(hearthSave())); r.saved = d.mud; HS.mud = 0; HS.dry = 0; hearthLoad(d); hearthBegin(false); r.back = [HS.mud, HS.dry];
      delete d.mud; hearthLoad(d); hearthBegin(false); r.old = [HS.mud || 0, HS.dry || 0]; return r; })()""")
    print('   ', o, flush=True)
    t.check('how wet the land is, and how long it has been dry, are kept with the town', o['saved'] == [.64, 1.23] and o['back'] == [.64, 1.23], o)
    t.check('a town saved before there was mud opens dry', o['old'] == [0, 0], o)
    t.js(QUIET)
t.shot('hearth_mud.png')
t.done()
