# A tornado (game/16-hearth/65-whirlwind.js; its numbers in game/00-balance/1-balance.js, weather.tor; the bell it rings in
# 43-defence.js; what a friend's game is told of it in 99-alive.js).
# Checked here, a part at a time (each named on the command line runs alone; none named, all of them):
#   power   most are small and the great ones rare; none of the great ones in a town's first days; the stronger, the
#           longer it lasts (five minutes to twenty), the taller and wider it stands and the further it reaches
#   forms   a heavy storm raises it far off; it grows before it moves; then it goes where it will; when the storm is over
#           the wind stays up for as long as it lives, and no longer
#   seen    a pillar: a small one thin and shorter than the screen, a great one thick and taller than it; no wider at its
#           head than at its middle (no cloud on it); it is seen to turn; a great one has smaller whirls about it
#   pull    whoever is near is drawn in, the harder the nearer, and nobody further off; a small one can be walked out
#           of, a great one cannot from close in; in its core it tears at whoever it holds, and kills
#   town    the bell is rung when one is near; one of power 3 takes a level off a building and never the last, one of 4
#           takes the last; never the keep; what it tears off flies and comes down
#   folk    the folk out of doors run from it and get clear of a weak one; nobody walks into its reach; close in to a
#           great one nobody gets away; whoever is caught out of doors in its core is taken, nobody who is indoors, and
#           nobody while only a few are left
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town
from sky import QUIET, TOOLS
PARTS = ['power', 'forms', 'seen', 'pull', 'folk', 'town']
want = [a for a in sys.argv[1:] if a in PARTS] or PARTS

t = Town()
t.step(30); t.grow()
t.js(QUIET); t.js(TOOLS)   # (a quiet town on a fair morning; go, SKY, OPEN, STILL, BEAST: helpers/sky.py tells what each is)
# TOR(x, y, p): a grown tornado of that power standing there, and staying there (it does not travel while a test looks at
# it: HOLD(true); HOLD(false) lets it go again)
t.js("""(() => { const B = BALANCE_CONFIG.weather.tor, spd = B.spd.slice();
  window.HOLD = on => { B.spd = on ? [0, 0] : spd.slice(); };
  window.TOR = (x, y, p) => { const T = hTorMake(x, y, p, 0); T.t = B.grow + 100; T.s = 1; T.life = 1e9; HWX.tor = T; return T; };
  return 1; })()""")
P = t.js("OPEN()")
print('    open ground:', P, flush=True)
t.check('(there is open ground outside the town: plain grass, with no tree near)', bool(P), P)
if not P:
    t.done()
B = t.js("BALANCE_CONFIG.weather.tor")
t.js("(() => { const [x, y] = OPEN(); go(x, y); for (let i = 0; i < 4; i++) tick(); render(1); render(1); return 1; })()")

# ---------------------------------------------------------------- power
if 'power' in want:
    o = t.js("""(() => { const N = 20000, r = {}; for (const day of [3, 6, 12]) { HS.day = day; const n = [0, 0, 0, 0, 0]; for (let i = 0; i < N; i++) n[hTorPower() - 1]++; r[day] = n.map(v => +(v / N).toFixed(3)); }
      const life = {}, size = {}; for (let p = 1; p <= 5; p++) { let lo = 1e9, hi = 0; for (let i = 0; i < 400; i++) { const T = hTorMake(0, 0, p, 0); lo = Math.min(lo, T.life); hi = Math.max(hi, T.life); } life[p] = [lo, hi]; const T = hTorMake(0, 0, p, 0); T.s = 1; const Z = hTorSize(T); size[p] = [Z.h, Z.w, Z.reach, +Z.pull.toFixed(2), Z.core, +Z.dmg.toFixed(2)]; }
      return { r, life, size }; })()""")
    print('   ', o, flush=True)
    want_p = [v / sum(B['p']) for v in B['p']]
    t.check('most tornadoes are small and the great ones are rare: each power as often as it is meant to be', all(abs(o['r']['12'][i] - want_p[i]) < .02 for i in range(5)) and o['r']['12'][0] > o['r']['12'][1] > o['r']['12'][2] > o['r']['12'][3] > o['r']['12'][4] > 0, [o['r']['12'], want_p])
    t.check('none of the greatest comes in a town\'s first days: no 4 or 5 before the sixth, no 5 before the twelfth', o['r']['3'][3] == 0 and o['r']['3'][4] == 0 and o['r']['6'][3] > 0 and o['r']['6'][4] == 0, o['r'])
    L = o['life']
    t.check('it lasts five minutes to twenty, the longer the stronger', all(18000 <= L[str(p)][0] and L[str(p)][1] <= 72000 for p in range(1, 6)) and L['1'][1] < L['3'][1] < L['5'][1] and L['5'][0] > L['1'][1] and L['1'][0] < 19500 and L['5'][1] > 70000, L)
    S = o['size']
    t.check('the stronger, the taller and wider it stands, the further it reaches, the harder it draws in and the more it tears', all(S[str(p)][i] < S[str(p + 1)][i] for p in range(1, 5) for i in range(6)), S)
    t.js("HS.day = 12")

# ---------------------------------------------------------------- forms
if 'forms' in want:
    # (asked for in a heavy storm: it stands far off, small; it grows where it stands; then it sets off)
    o = t.js("""(() => { const u = HU.cmd, W = HWX; HS.day = 12; let T = null, r = {};
      for (let i = 0; i < 30 && !T; i++) { SKY('storm', 1); W.torAsk = true; hWeatherTick(); T = W.tor; }
      if (!T) return null; r.far = Math.round(Math.hypot(T.x - u.x, T.y - u.y)); r.s0 = T.s; r.p = T.p; r.town = hInTown(T.x - hMid(), T.y); const at = [T.x, T.y];
      for (let i = 0; i < 300; i++) hWeatherTick(); r.half = [+T.s.toFixed(2), T.x === at[0] && T.y === at[1]]; for (let i = 0; i < 300; i++) hWeatherTick(); r.grown = +T.s.toFixed(2);
      for (let i = 0; i < 900; i++) hWeatherTick(); r.gone = Math.round(Math.hypot(T.x - at[0], T.y - at[1])); r.spd = +(BALANCE_CONFIG.weather.tor.spd[0] + BALANCE_CONFIG.weather.tor.spd[1] * T.p).toFixed(2);
      // (nothing steers it at a warden: of many set off from the same place, each its own way, fewer than half end up nearer
      //  the warden than they began; drawn toward them, most would)
      let nearer = 0; const N = 300; for (let n = 0; n < N; n++) { const Q = W.tor = hTorMake(u.x + 500, u.y, 2, Math.random() * TAU); Q.t = 700; Q.life = 1e9; for (let i = 0; i < 700; i++) hWxTornadoTick(true, 1); if (Math.hypot(Q.x - u.x, Q.y - u.y) < 500) nearer++; } r.nearer = nearer / N;
      W.tor = T; return r; })()""")
    print('   ', o, flush=True)
    t.check('a heavy storm raises a tornado far off, small, and not on the town', bool(o) and o['far'] > 200 and o['s0'] < .01 and not o['town'] and 1 <= o['p'] <= 5, o)
    if o:
        t.check('it grows where it stands, and only then sets off', .4 < o['half'][0] < .6 and o['half'][1] and o['grown'] == 1 and o['gone'] > o['spd'] * 200, o)
        t.check('it goes where it will: nothing turns it toward a warden', .2 < o['nearer'] < .5, o['nearer'])
        # (the storm's time is up while it lives: the wind stays up, and the tornado with it; it dies, and the sky clears)
        o = t.js("""(() => { const W = HWX, T = W.tor, r = {}; T.life = 1e9; W.end = W.t; for (let i = 0; i < 5; i++) hWeatherTick(); r.next = W.nk; for (let i = 0; i < 1000; i++) hWeatherTick(); r.now = [W.k, W.nk, +W.most.toFixed(2)];
          for (let i = 0; i < 20000; i++) hWeatherTick(); r.held = [W.k, W.nk, !!W.tor, +W.amt.toFixed(2)]; T.life = T.t + 1; let n = 0; while (W.k === 'gale' && !W.nk && n < 2000) { hWeatherTick(); n++; } r.after = [!!W.tor, W.nk, n]; return r; })()""")
        print('   ', o, flush=True)
        t.check('the storm that raised it blows itself out, and a gale stays for as long as it lives: a middling one', o['next'] == 'gale' and o['now'][:2] == ['gale', ''] and o['held'][:3] == ['gale', '', True] and B['gale'] * .6 - .01 <= o['held'][3] <= B['gale'] + .01, o)
        t.check('...and when it is gone the wind drops', o['after'][0] is False and o['after'][1] == 'clear' and o['after'][2] < 1200, o)
    # (asked for while the town's own ground lies every way from the warden, it waits for a place that is off it. It was
    # given up at the first such try: a storm that was to raise one mostly raised none)
    o = t.js("""(() => { const W = HWX, u = HU.cmd, x0 = u.x, y0 = u.y, f0 = hOnClaim, r = {}; go(hMid(), 300); SKY('storm', 1); W.tor = null; W.torAsk = true; hOnClaim = () => true; try { for (let i = 0; i < 400; i++) { W.torAsk = W.torAsk; hWeatherTick(); if (W.tor) break; } r.held = [W.torAsk, W.tor ? hInTown(W.tor.x - hMid(), W.tor.y) : false]; r.none = !W.tor; } finally { hOnClaim = f0; }
      W.tor = null; W.torAsk = true; let n = 0; while (!W.tor && n < 4000) { hWeatherTick(); n++; } r.came = [!!W.tor, W.torAsk, W.tor ? hOnTown(W.tor.x, W.tor.y) : null]; SKY('clear', 0); go(x0, y0); return r; })()""")
    t.check('with the town every way from the warden it waits, still to come; and it comes as soon as there is a place off the town for it', o['none'] and o['held'] == [True, False] and o['came'] == [True, False, False], o)
    # (at home, by the fire of a town with the land of its level: that reaches further every way than a tornado used to look for
    # a place, so that none ever came to who stayed at home. At every level it comes the moment it is asked for, past the land)
    o = t.js("""(() => { const W = HWX, S = HS, u = HU.cmd, was = [S.fire, S.deep, u.x, u.y], r = []; const L = () => { HFREE.lt = -1; return hClaim(); };
      try { S.deep = 1; for (const f of [1, 3, 5, 8]) { S.fire = f; L(); go(hMid(), HPLAN.fire + 24); let late = 0, on = 0, near = 0, far = 0; const N = 60; for (let i = 0; i < N; i++) { SKY('storm', 1); W.tor = null; W.torAsk = true; let n = 0; while (!W.tor && n < 50) { hWeatherTick(); n++; } if (n > 1) late++; const T = W.tor; if (!T) continue; if (hOnTown(T.x, T.y)) on++; if (hOnClaim(T.x, T.y, BALANCE_CONFIG.weather.tor.off - 1)) near++; far = Math.max(far, Math.round(Math.hypot(T.x - u.x, T.y - u.y))); }
          r.push({ f, deep: hClaim().deep, late, on, near, far }); } } finally { [S.fire, S.deep] = was; L(); W.tor = null; W.torAsk = false; SKY('clear', 0); go(was[2], was[3]); } return r; })()""")
    print('   ', o, flush=True)
    t.check('it comes to a warden who stays at home by the fire too, at every level of it: past the land, and not half the country off', all(q['late'] == 0 and q['on'] == 0 and q['near'] == 0 and q['far'] < 1400 for q in o) and o[-1]['deep'] == 1, o)
    # (how many heavy storms raise one: the game's own dice, a storm begun of itself some thousands of times over)
    o = t.js("""(() => { const W = HWX, p0 = window.hWxPick, B = BALANCE_CONFIG.weather, N = 6000; let ask = 0, low = 9; window.hWxPick = () => 'storm'; const d0 = HS.day; try { for (let i = 0; i < N; i++) { SKY('clear', 0); W.nk = 'storm'; W.t = 0; W.amt = 0; hWeatherTick(); if (W.torAsk) { ask++; low = Math.min(low, W.most); } } HS.day = 2; let early = 0; for (let i = 0; i < 400; i++) { SKY('clear', 0); W.nk = 'storm'; W.t = 0; W.amt = 0; hWeatherTick(); if (W.torAsk) early++; }
        return { k: W.k, share: +(ask / N).toFixed(3), low, early, storms: B.tor.storms, at: B.tor.at }; } finally { window.hWxPick = p0; HS.day = d0; SKY('clear', 0); } })()""")
    t.check('about %d thunderstorms in a hundred are to raise one, from the third day on, and each of those grows heavy enough for it' % round(100 * o['storms']), o['k'] == 'storm' and abs(o['share'] - o['storms']) < .04 and o['low'] > o['at'] and o['early'] == 0, o)
    t.js("SKY('clear', 0)")

# ---------------------------------------------------------------- seen
if 'seen' in want:
    # (the same ground under a clear sky, with nothing, with the least of them and with the greatest, a little way off and
    #  lower on the screen than the warden: where the picture changes is the tornado. The pillar is the longest unbroken
    #  stretch of change along each row of the screen: what flies about it is in bits)
    o = t.js("""(() => { const [x, y] = OPEN(), u = HU.cmd, Z0 = () => TOWN.z; go(x, y); SKY('clear', 0); HOLD(true); for (let i = 0; i < 3; i++) tick();
      const tx = x + 110, ty = y + 50, r = {};
      const rows = (A, Bq) => { const W = cv.width, H = cv.height, out = []; for (let Y = 0; Y < H; Y++) { let run = 0, best = 0; for (let X = 0; X < W; X++) { const i = (Y * W + X) * 4; if (Math.abs(A[i] - Bq[i]) + Math.abs(A[i + 1] - Bq[i + 1]) + Math.abs(A[i + 2] - Bq[i + 2]) > 24) { if (++run > best) best = run; } else run = 0; } out.push(best); } return out; };
      STILL(shot => { HWX.tor = null; const base = shot(); r.foot = Math.round((ty - TOWN.vt) * TOWN.z); r.z = TOWN.z; r.H = cv.height;
        for (const p of [1, 3, 5]) { TOR(tx, ty, p); const w = rows(base, shot()), top = w.findIndex(v => v >= 6), mid = (r.foot + Math.max(top, 0)) >> 1; const med = a => { const s = a.filter(v => v > 0).sort((p, q) => p - q); return s.length ? s[s.length >> 1] : 0; };
          r[p] = { top, tall: r.foot - top, body: med(w.slice(mid - 20, mid + 20)), head: med(w.slice(top, top + Math.max(8, (r.foot - top) >> 3))), low: med(w.slice(r.foot - 60, r.foot - 20)) }; } });
      // (it turns: the same tornado a tenth of a second on is another picture, in the pillar itself; and the smaller whirls of a great one)
      const now = performance.now, t0 = now.call(performance); try { TOR(tx, ty, 3); performance.now = () => t0; render(1); const A = ctx.getImageData(0, 0, cv.width, cv.height).data; performance.now = () => t0 + 100; render(1); const Bq = ctx.getImageData(0, 0, cv.width, cv.height).data;
        let n = 0; const X0 = Math.round((tx - 8 - TOWN.vl) * TOWN.z), X1 = Math.round((tx + 8 - TOWN.vl) * TOWN.z), Y1 = Math.round((ty - 30 - TOWN.vt) * TOWN.z), Y0 = Y1 - 160; for (let Y = Math.max(0, Y0); Y < Y1; Y++) for (let X = X0; X < X1; X++) { const i = (Y * cv.width + X) * 4; if (Math.abs(A[i] - Bq[i]) + Math.abs(A[i + 1] - Bq[i + 1]) + Math.abs(A[i + 2] - Bq[i + 2]) > 12) n++; } r.turns = n; } finally { performance.now = now; }
      HWX.tor = null; return r; })()""")
    print('   ', o, flush=True)
    t.check('the least of them is a thin pillar, shorter than the screen', bool(o) and o['1']['tall'] > 150 and o['1']['top'] > 20 and 8 < o['1']['body'] < 60, o)
    # (the bar along the top of the screen is drawn over it: a pillar that goes off the top is seen from under the bar down)
    t.check('the greatest is a thick one, taller than the screen', o['5']['top'] < 60 and o['5']['body'] > o['1']['body'] * 2 and o['5']['tall'] > o['1']['tall'] + 40, o)
    t.check('...and the middling one between them', o['1']['body'] < o['3']['body'] < o['5']['body'] and o['1']['tall'] < o['3']['tall'] <= o['5']['tall'], o)
    t.check('a pillar, not a wedge: no wider at its head than a little more than at its middle, and no cloud on it', all(o[p]['head'] < o[p]['body'] * 2.2 + 16 for p in ('1', '3')), o)
    t.check('it is seen to turn', o['turns'] > 150, o['turns'])
    for p in (1, 3, 5):
        t.js("(() => { const [x, y] = OPEN(); go(x, y); TOR(x + 110, y + 50, %d); for (let i = 0; i < 4; i++) render(1); return 1; })()" % p); t.shot('hearth_whirlwind_p%d.png' % p)
    t.js("(() => { const [x, y] = OPEN(); TOR(x + 110, y + 50, 4); SKY('storm', 1); TOR(x + 110, y + 50, 4); G.clock = .8; updateSun(); for (let i = 0; i < 6; i++) render(1); return 1; })()"); t.shot('hearth_whirlwind_night.png')
    t.js("(() => { G.clock = .3; updateSun(); SKY('clear', 0); HWX.tor = null; HOLD(false); return 1; })()")

# ---------------------------------------------------------------- pull
if 'pull' in want:
    # (a beast set down at each of several distances from one that stands still: how far it has been drawn after a second)
    o = t.js("""(() => { const [x, y] = OPEN(), u = HU.cmd, r = {}; go(x - 200, y); SKY('clear', 0); HOLD(true); HBESTS.t = 1e12;
      for (const p of [1, 3, 5]) { const T = TOR(x + 60, y, p), Z = hTorSize(T), row = [];
        for (const k of [.3, .6, .9, 1.25]) { const q = BEAST('stag', T.x - Z.reach * k, y), still = () => { q.st = 'stun'; q.stT = 9; q.mx = null; q.tgt = null; }, d0 = Z.reach * k; HWX.tor = null; still(); for (let i = 0; i < 4; i++) { still(); tick(); } q.x = q.px = T.x - d0; q.y = q.py = y; q.kx = q.ky = 0; q.hp = q.maxhp = 1e6; HWX.tor = T;
          for (let i = 0; i < 60; i++) { still(); tick(); } row.push(Math.round((d0 - Math.hypot(q.x - T.x, q.y - T.y)) * 10) / 10); q.gone = true; q.dead = true; }
        r[p] = { reach: Z.reach, core: Z.core, drawn: row }; }
      HWX.tor = null; return r; })()""")
    print('   ', o, flush=True)
    t.check('whoever is near is drawn in, the harder the nearer; and nobody who is further off than it reaches', all(o[p]['drawn'][0] > o[p]['drawn'][1] > o[p]['drawn'][2] >= 0 and o[p]['drawn'][0] > 4 and abs(o[p]['drawn'][3]) < 1.5 for p in ('1', '3', '5')), o)
    t.check('...and a great one harder than a small one', o['5']['drawn'][1] > o['1']['drawn'][1] and o['5']['reach'] > o['1']['reach'] * 2, o)
    # (the warden, walking straight away from it: out of the least of them from close in; not out of the greatest)
    o = t.js("""(() => { const [x, y] = OPEN(), u = HU.cmd, r = {}; HOLD(true);
      for (const p of [1, 5]) { const T = TOR(x + 60, y, p), Z = hTorSize(T), d0 = Z.core + 12; go(T.x - d0, y); u.pace = 1; for (let i = 0; i < 2; i++) tick(); go(T.x - d0, y); const hp = u.hp; keys.KeyA = true; let n = 0, out = false; try { for (; n < 400 && !out; n++) { tick(); if (Math.hypot(u.x - T.x, u.y - T.y) > Z.reach) out = true; } } finally { keys.KeyA = false; }
        r[p] = { from: d0, out, ticks: n, end: Math.round(Math.hypot(u.x - T.x, u.y - T.y)), core: Z.core, lost: Math.round(hp - u.hp) }; HWX.tor = null; for (let i = 0; i < 20; i++) tick(); }
      return r; })()""")
    print('   ', o, flush=True)
    t.check('the least of them can be walked out of, from a few steps off its core', o['1']['out'] and o['1']['lost'] < 30, o)
    t.check('the greatest cannot: from a few steps off its core it has you, and tears at you', not o['5']['out'] and o['5']['end'] < o['5']['core'] + 6 and o['5']['lost'] > 200, o)
    # (in its core: a wolf with a wolf's own life is dead in a few seconds; a friend's warden is not this game's to hurt)
    o = t.js("""(() => { const [x, y] = OPEN(), u = HU.cmd, r = {}; go(x - 240, y); const T = TOR(x + 60, y, 3), Z = hTorSize(T), w = hBeastUnit('wolf', T.x + 3, y, 1, { onDie: hWildDie }); w.x = w.px = T.x + 3; w.y = w.py = y; const hp = w.hp; let n = 0; while (n < 600 && hAlive(w)) { tick(); n++; }
      r.wolf = [Math.round(hp), hAlive(w), n, +Z.dmg.toFixed(2)]; const f = hBeastUnit('wolf', T.x - 3, y, 1, { onDie: hWildDie }); f.x = f.px = T.x - 3; f.y = f.py = y; f.partner = 1; f.maxhp = f.hp = 500; for (let i = 0; i < 40; i++) tick(); r.friend = Math.round(500 - f.hp); f.gone = true; f.dead = true; HWX.tor = null; HOLD(false); return r; })()""")
    print('   ', o, flush=True)
    t.check('in its core it tears at whoever it holds, and kills', o['wolf'][1] is False and o['wolf'][2] < 400, o)
    t.check('(a friend\'s warden is hurt in their own game, not in this one)', o['friend'] == 0, o)

# ---------------------------------------------------------------- town
if 'town' in want:
    # (a building of two levels, and a tornado of power 3 stood on it: the bell, a level off it, what flies; and never the last.
    # First the bell is let go quiet: where the open ground lies near the town, one of the parts before this has rung it)
    o = t.js("""(() => { const S = HS, u = HU.cmd, r = {}; go(hMid(), HPLAN.fire + 40); SKY('clear', 0); HOLD(true); for (let i = 0; i < 200; i++) tick(); HDEF.foeT = HDEF.wind = -9999; HDEF.hand = 0; for (let i = 0; i < 5; i++) tick();
      const key = Object.keys(S.lots).find(k => k !== HKEEP && S.lots[k].lv >= 1 && !S.lots[k].up && !HB[S.lots[k].k].decor && HB[S.lots[k].k].lv.length >= 2 && !S.lots[k].fire); if (!key) return null;
      const L = S.lots[key]; L.lv = 2; const nm2 = hDef(L).n.toLowerCase(), q = hLotRect(key), tx = q[0] + q[2] / 2, ty = q[1] + q[3] - 6; r.key = key; r.kind = L.k; r.bell0 = HDEF.on; TOWN.log.length = 0;
      const T = TOR(tx, ty, 3); for (let i = 0; i < 3; i++) tick(); r.lv = S.lots[key] ? S.lots[key].lv : 0; r.deb = HTOR.deb.length; r.said = TOWN.log.map(e => e.text).filter(s => /has torn/.test(s)); r.nm2 = nm2;
      for (let i = 0; i < 30; i++) tick(); r.bell = HDEF.on; r.bellSaid = TOWN.log.map(e => e.text).filter(s => /bell/i.test(s));
      T.torn = {}; T.hitT = -1e9; for (let i = 0; i < 5; i++) tick(); r.last = S.lots[key] ? S.lots[key].lv : 0;
      // (what flies comes down, all of it, within a few seconds; and a piece that comes down on someone hurts them a little)
      let n = 0; while (HTOR.deb.length && n < 400) { tick(); n++; } r.down = [HTOR.deb.length, n];
      const w = BEAST('stag', tx + 300, ty + 60); w.st = 'stun'; w.stT = 9; tick(); w.maxhp = w.hp = 50; HTOR.deb.push({ x: w.x, y: w.y, z: 1, vx: 0, vy: 0, vz: -1, t: 0, sp: 0, col: '#8a6644', len: 3 }); w.st = 'stun'; w.stT = 9; tick(); tick(); r.knock = 50 - w.hp; w.gone = true; w.dead = true;
      // (one of power 4, on the same building at its first level: it is gone, and what stands there is a ruin)
      T.p = 4; T.torn = {}; T.hitT = -1e9; for (let i = 0; i < 5; i++) tick(); r.razed = [!S.lots[key], !!S.ruins[key] || key[0] === 'b', TOWN.log.map(e => e.text).filter(s => /torn the .* down/.test(s)).length];
      // (the keep: never, though the greatest stands on it)
      if (!S.lots[HKEEP]) { S.lots[HKEEP] = { k: 'keep', lv: 1, up: 0, b: 0, seed: 5, acc: 0 }; hAssign(); hDirty(); tick(); }
      const kq = hLotRect(HKEEP), K = S.lots[HKEEP], klv = K ? K.lv : -1; T.p = 5; T.x = kq[0] + kq[2] / 2; T.y = kq[1] + kq[3] - 6; T.torn = {}; T.hitT = -1e9; for (let i = 0; i < 300; i++) { T.hitT = -1e9; tick(); } r.keep = [klv, S.lots[HKEEP] ? S.lots[HKEEP].lv : -1];
      return r; })()""")
    print('   ', o, flush=True)
    t.check('(there is a building to stand a tornado on)', bool(o), o)
    if o:
        t.check('a tornado of power 3 takes a level off a building its core crosses, and the chronicle says so', o['lv'] == 1 and len(o['said']) == 1 and o['nm2'] in o['said'][0] and 'apart' in o['said'][0], o)
        t.check('what it tears off is flung up, and all of it comes down within a few seconds', B['deb'][0] <= o['deb'] <= B['deb'][1] and o['down'][0] == 0 and 60 < o['down'][1] < 400, o)
        t.check('...and a piece that comes down on someone hurts them a little', o['knock'] == B['debDmg'], o['knock'])
        t.check('the bell is rung when a tornado is near the town, and the town is told what it is', not o['bell0'] and o['bell'] == 1 and len(o['bellSaid']) >= 1 and 'tornado' in o['bellSaid'][0].lower(), o)
        t.check('one of power 3 never takes a building\'s last level', o['last'] == 1, o)
        t.check('one of power 4 does: the building is gone, a ruin where it stood', o['razed'] == [True, True, 1], o)
        t.check('none of them takes the keep', o['keep'][0] == o['keep'][1] and o['keep'][0] >= 0, o)
    t.shot('hearth_whirlwind_town.png')
    t.js("(() => { HWX.tor = null; HOLD(false); return 1; })()")

# ---------------------------------------------------------------- folk
if 'folk' in want:
    # (someone out of doors in a town at its day's work, and the least of tornadoes set down near them: they run, and get clear)
    o = t.js("""(() => { const S = HS, r = {}, B = BALANCE_CONFIG.weather.tor, far = (q, T) => Math.round(Math.hypot(q.x - T.x, q.y - T.y)); while (S.folk.length < 9) hFolkCome(); hAssign(); SKY('clear', 0); HOLD(true); HWX.tor = null; HDEF.foeT = HDEF.wind = -9999; go(hMid(), HPLAN.fire + 40); for (let i = 0; i < 700 && (HDEF.on || S.folk.filter(q => !q.in && !q.out).length < 2); i++) tick();
      const free = () => S.folk.filter(q => !q.in && !q.out); r.n0 = S.folk.length; r.free = free().length; if (r.free < 2) return r;
      const mid = hMid(), byFire = (a, b) => Math.hypot(a.x - mid, a.y - HPLAN.fire) - Math.hypot(b.x - mid, b.y - HPLAN.fire), f = free().sort(byFire)[0], g = free().find(q => q !== f);
      let T = TOR(f.x + 46, f.y, 1), Z = hTorSize(T), fled = 0, n = 0; while (n < 400 && (f.fl || !fled)) { tick(); if (f.act === 'flee') fled++; n++; }
      r.weak = [S.folk.includes(f), fled, n, far(f, T), Z.reach, !f.fl]; HWX.tor = null;
      // (the rest out on open ground, where nothing stands in anyone's way. At its edge nobody goes nearer: bound for the far
      //  side of it they wait where they are; bound away from it they go on)
      const [ox, oy] = OPEN(), put = (x, y) => { g.x = g.px = x; g.y = g.py = y; g.fl = 0; g.in = 0; };
      T = TOR(ox, oy, 1); put(ox - 96 - 15, oy); hGo(g, T.x + 40, T.y); r.edge = [hTorFolk(g), g.act, g.x === ox - 96 - 15 && g.y === oy]; hGo(g, g.x - 80, g.y); r.away = hTorFolk(g); HWX.tor = null;
      // (close in to the greatest nobody gets away, however they run; from further off they do)
      T = TOR(ox, oy, 5); Z = hTorSize(T); put(ox - 50, oy); let m = 0; while (m < 200 && far(g, T) > Z.core) { hTorFolk(g); m++; } r.strong = [m, far(g, T), Z.core];
      put(ox - 150, oy); m = 0; while (m < 900 && hTorFolk(g)) m++; r.far = [m, far(g, T), Z.reach + B.shy];
      // (out of doors in its core for half a second: taken, and the chronicle says who. Indoors, not; and nobody while only a few are left)
      T.p = 3; TOWN.log.length = 0; const a = S.folk.find(q => !q.out && q !== g), b = S.folk.find(q => q !== a && q !== g && !q.out), n1 = S.folk.length; b.in = 1; b.x = b.px = a.x; b.y = b.py = a.y; a.wz = 0; n = 0;
      while (S.folk.includes(a) && n < 80) { a.in = 0; b.in = 1; T.x = a.x; T.y = a.y; hTorTown(T, hTorSize(T)); n++; }
      r.taken = [!S.folk.includes(a), n, S.folk.includes(b), n1 - S.folk.length, TOWN.log.map(e => e.text).filter(s => s.includes('taken ' + a.n)).length];
      const few = S.folk.splice(3), h = S.folk[0]; h.out = 0; for (let i = 0; i < 80; i++) { h.in = 0; T.x = h.x; T.y = h.y; hTorTown(T, hTorSize(T)); } r.few = S.folk.length; for (const q of few) S.folk.push(q); hAssign(); HWX.tor = null; HOLD(false); return r; })()""")
    print('   ', o, flush=True)
    t.check('(there are folk out of doors in the town)', o['n0'] >= 9 and o['free'] >= 2, o)
    if o['free'] >= 2:
        t.check('whoever of the folk is out of doors near a tornado runs from it; from a weak one they get clear, and go back to what they were at', o['weak'][0] and o['weak'][1] > 20 and o['weak'][2] < 400 and o['weak'][3] > o['weak'][4] and o['weak'][5], o['weak'])
        t.check('nobody walks into its reach: bound for the far side of it they wait at its edge; bound away from it they go on', o['edge'] == [True, 'cower', True] and o['away'] is False, [o['edge'], o['away']])
        t.check('close in to the greatest nobody gets away, however they run', o['strong'][0] < 200 and o['strong'][1] <= o['strong'][2], o['strong'])
        t.check('...and from further off they do', o['far'][0] < 900 and o['far'][1] >= o['far'][2], o['far'])
        t.check('whoever of the folk is out of doors in its core for half a second is taken, and the chronicle says who', o['taken'][0] and B['folk'] <= o['taken'][1] <= B['folk'] + 1 and o['taken'][3] == 1 and o['taken'][4] == 1, o['taken'])
        t.check('nobody who is indoors', o['taken'][2], o['taken'])
        t.check('...and nobody at all while only a few are left', o['few'] == 3, o)
t.shot('hearth_whirlwind.png')
t.done()
