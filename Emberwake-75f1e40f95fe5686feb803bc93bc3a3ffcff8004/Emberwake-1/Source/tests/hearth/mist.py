# The banks of mist a fog is made of (game/16-hearth/65-weather.js hMistAt, hMistBank, hMistDraw; their numbers in
# game/00-balance/1-balance.js, weather.mist). Checked here, a part at a time (each named on the command line runs alone;
# none named, all of them):
#   same     where each is at a moment goes by that moment and the place alone: asked twice, the same; a wide look at the
#            country has every bank of a narrow one in it
#   free     of three sizes, in no rows, and nothing comes round again across the screen
#   wind     each goes the way the wind of its hour blows, slowly, and comes and goes without a step
#   clear    clear air between them: much in a thin fog, less in a heavy one; and in the heaviest the warden is never covered
#   friends  a friend's game has the same banks, and they glide there though the clock is told in steps
# Takes pictures: a thin one, a heavy one and the heaviest by day; dusk; night.
import math, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town
from sky import QUIET, TOOLS
PARTS = ['same', 'free', 'wind', 'clear', 'friends']
want = [a for a in sys.argv[1:] if a in PARTS] or PARTS

# COVER(L, t, a, x, y): how much of the banks in L lies over a point at moment t, 0 to 1. OPENAIR(amt): in a fog that heavy,
# over eight moments: how much of the screen is clear air, and the most that lies over the warden (0 to 255)
MIST = """(() => {
  window.COVER = (L, t, a, x, y) => { let o = 1; for (const q of L) { const b = hMistBank(q, t, a); if (!b) continue; const dx = (x - b[0]) / (b[2] / 2), dy = (y - b[1]) / (b[3] / 2), e = 1 - dx * dx - dy * dy; if (e > 0) o *= 1 - e * b[4]; } return 1 - o; };
  window.OPENAIR = amt => { const d0 = G.days; let clear = 0, on = 0; for (let n = 0; n < 8; n++) { G.days = d0 + n * .013; SKY('fog', amt); render(1); render(1); const v = HWX.mist, w = v[0].width, h = v[0].height, a = v[1].getImageData(0, 0, w, h).data, u = HU.cmd, X = Math.round((u.x - TOWN.vl) * TOWN.z / 4), Y = Math.round((u.y - 10 - TOWN.vt) * TOWN.z / 4);
      for (let i = 3; i < a.length; i += 4) if (a[i] < 10) clear += 1 / (w * h * 8); on = Math.max(on, a[(Y * w + X) * 4 + 3]); } G.days = d0; return [+clear.toFixed(3), on]; };
  return 1; })()"""

t = None
if set(want) - {'friends'}:
    t = Town(quests=False)
    t.step(30); t.grow(); t.js(QUIET); t.js(TOOLS); t.js(MIST)
    t.js("(() => { const p = OPEN(); if (p) go(p[0], p[1]); for (let i = 0; i < 4; i++) tick(); render(1); return !!p; })()")

if 'same' in want:
    r = t.js("(() => { const T = 432100, a = hMistAt(T, 100, 100, 700, 500), b = hMistAt(T, 100, 100, 700, 500), c = new Set(hMistAt(T, -900, -700, 1700, 1300).map(q => JSON.stringify(q))); return [a.length, JSON.stringify(a) === JSON.stringify(b), a.every(q => c.has(JSON.stringify(q))), c.size]; })()")
    t.check('the same banks whoever asks: twice the same, and a wide look has all of a narrow one in it', r[0] > 5 and r[1] and r[2] and r[3] > r[0], r)

if 'free' in want:
    r = t.js("""(() => { const M = BALANCE_CONFIG.weather.mist, T = 432100, L = hMistAt(T, 0, 0, 3000, 2000), n = [0, 0, 0]; for (const b of L) n[M.size.findIndex(z => b.w >= z[0] && b.w <= z[1])]++;
      const A = [], B = [], C = []; for (let y = 40; y < 1900; y += 60) for (let x = 40; x < 2500; x += 60) { A.push(COVER(L, T, .8, x, y)); B.push(COVER(L, T, .8, x + 384, y)); C.push(COVER(L, T, .8, x + 200, y)); }
      const mean = v => v.reduce((a, b) => a + b, 0) / v.length, cor = (p, q) => { const a = mean(p), b = mean(q); let s = 0, u = 0, v = 0; p.forEach((x, i) => { s += (x - a) * (q[i] - b); u += (x - a) ** 2; v += (q[i] - b) ** 2; }); return +(s / Math.sqrt(u * v)).toFixed(3); }; return [n, cor(A, B), cor(A, C), +mean(A).toFixed(3)]; })()""")
    t.check('small ones, middling ones and great ones; and the pattern does not come round again (how alike it is to itself 384 and 200 pixels on)', min(r[0]) > 5 and abs(r[1]) < .3 and abs(r[2]) < .35, r)

if 'wind' in want:
    r = t.js("""(() => { const M = BALANCE_CONFIG.weather.mist, T = 432100, L = hMistAt(T, 0, 0, 2000, 1400), o = { n: 0, off: 0, step: 0, jump: 0 };
      for (const b of L) { const A = hWindAng((b.at + M.life * 30) / HDAY), d = Math.abs(Math.atan2(b.vy / .8, b.vx) - Math.atan2(Math.sin(A), Math.cos(A))); o.off = Math.max(o.off, Math.min(d, Math.abs(TAU - d)));
        for (let k = 0; k < M.life * 60; k += 7) { const p = hMistBank(b, b.at + k, 1), q = hMistBank(b, b.at + k + 1, 1); if (!p || !q) { const z = p || q; if (z) o.jump = Math.max(o.jump, z[4]); continue; } o.n++; o.step = Math.max(o.step, Math.hypot(p[0] - q[0], p[1] - q[1])); o.jump = Math.max(o.jump, Math.abs(p[4] - q[4])); } } return o; })()""")
    t.check('each goes the way the wind blows, slowly (under a third of a pixel a tick), and comes and goes without a step', r['n'] > 100 and r['off'] < .001 and r['step'] < .33 and r['jump'] < .03, r)

if 'clear' in want:
    a, b, c = t.js("OPENAIR(.3)"), t.js("OPENAIR(.75)"), t.js("OPENAIR(1)")
    t.check('clear air between them: about half the screen or more in a thin fog, less the heavier it is, and never none', a[0] > .4 and a[0] > b[0] > .25 and c[0] > .2, [a, b, c])
    t.check('in the heaviest nothing lies over the warden', c[1] < 40, c)

if t:
    for name, clock, amt in (('thin', .2, .3), ('heavy', .2, .75), ('heaviest', .2, 1), ('dusk', .56, .75), ('night', .8, .75)):
        t.js("(([c, a]) => { G.clock = c; updateSun(); SKY('fog', a); render(1); render(1); })([%s, %s])" % (clock, amt)); t.shot('mist_%s.png' % name)
    t.done()   # (this page is closed before the next two are opened)

if 'friends' in want:
    from wire import Wire
    w = Wire(); h, g = w.host, w.guest
    A = "JSON.stringify(hMistAt(432100, 0, 0, 900, 600))"
    w.check("a friend's game has the same banks at the same moment", h.evaluate(A) == g.evaluate(A))
    w.run(60); last, steps, off = None, [], 0
    for _ in range(240):
        w.run(1, by=1); a, b = h.evaluate("hMistNow()"), g.evaluate("hMistNow()")
        if last is not None: steps.append(b - last)
        last = b; off = max(off, abs(a - b))
    w.check('and they glide: a tick there is never less than .4 of a tick nor more than 1.7, and no more than a second from the host', .4 < min(steps) and max(steps) < 1.7 and off <= 60, [min(steps), max(steps), off])
    w.done()
