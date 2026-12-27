"""9.1: the browser's graphics reset under the game, for real. A browser that draws with the graphics card keeps an
ordinary canvas in graphics memory, and a reset of that memory (here: its graphics process is made to fall over, and
comes back) empties every canvas kept there. The game's pictures were all there: the ground went dark and nothing stood
on it until the page was loaded again. Checked here, in a town at night: the reset is real (a plain canvas beside the
game comes back empty), the game counts it, its kept pictures are whole, and the frame after is the frame before.
This wants a browser that draws with the graphics card. The tests' usual browser, started with --disable-gpu, does
not: nothing is emptied by a reset there, so this says so and checks nothing (tests/hearth/pictures.py checks, in any
browser, that every kept picture lives where a reset cannot reach it)."""
import sys, os, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'helpers'))
from hearth import Town

t = Town(quests=False)
t.grow(); t.js("HS.fire = 1; HS.fuel = 1; G.clock = .9; 0"); t.step(200)
# a plain canvas beside the game's, and the frame as it is (the clock and the dice held still while it is drawn)
t.js("""(() => { const c = document.createElement('canvas'); c.width = c.height = 600; const g = c.getContext('2d'); g.fillStyle = '#f00'; g.fillRect(0, 0, 600, 600); window.__probe = c; window.__lost = 0; c.addEventListener('contextlost', () => { __lost++; });
  const now = performance.now, t0 = now.call(performance), rnd = Math.random; let seed = 7;
  window.__shot = () => { performance.now = () => t0; Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    try { for (let i = 0; i < 12; i++) render(1); seed = 7; render(1); return ctx.getImageData(0, 0, cv.width, cv.height).data; } finally { performance.now = now; Math.random = rnd; } };
  window.__pix = c => { const [k, g] = mk(c.width, c.height); g.drawImage(c, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
  window.__ink = d => { let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; };
  window.__house = hearthSprite('house', 1, 0); window.__A = __shot(); window.__H = __ink(__pix(__house.cv)); window.__G0 = [GFX.lost, GFX.back]; return 1; })()""")
before = t.js("({ probe: __ink(__pix(__probe)), house: __H, lit: (() => { let n = 0; for (let i = 0; i < __A.length; i += 4) if (__A[i] + __A[i + 1] + __A[i + 2] > 60) n++; return n; })() })")

# the graphics process falls over (the browser is told to drop it, as its own tools can), and comes back
try:
    t.b.new_browser_cdp_session().send('Browser.crashGpuProcess')
except Exception as e:
    print('(the browser would not drop its graphics process: %s)' % str(e)[:160], flush=True)
state = None
for i in range(40):
    time.sleep(.5)
    state = t.js("(() => { render(1); return { lost: GFX.lost - __G0[0], back: GFX.back - __G0[1], probe: __lost }; })()")
    if state['back'] > 0 or (i >= 20 and not state['probe'] and not state['lost']):
        break

if not state['probe'] and not state['lost']:
    print('(this browser does not keep its canvases in graphics memory: a reset empties nothing here, and nothing was checked. Run it with a browser that draws with the graphics card)', flush=True)
    t.errs = [e for e in t.errs if 'gpu' not in e.lower()]
    t.done()
    sys.exit(0)

time.sleep(1); t.js("render(1)")
after = t.js("""(() => { const B = __shot(); let differ = 0, lit = 0; for (let i = 0; i < B.length; i += 4) { if (Math.abs(B[i] - __A[i]) + Math.abs(B[i + 1] - __A[i + 1]) + Math.abs(B[i + 2] - __A[i + 2]) > 24) differ++; if (B[i] + B[i + 1] + B[i + 2] > 60) lit++; }
  return { probe: __ink(__pix(__probe)), house: __ink(__pix(__house.cv)), differ, lit, px: B.length / 4, lost: GFX.lost - __G0[0], back: GFX.back - __G0[1] }; })()""")
t.check('the reset was real: a plain canvas beside the game came back empty', before['probe'] == 360000 and after['probe'] == 0, [before, after])
t.check('the game counted the graphics lost and given back', after['lost'] >= 1 and after['back'] >= 1, after)
t.check('a picture the game keeps is whole', before['house'] > 200 and after['house'] == before['house'], [before['house'], after['house']])
t.check('and the frame after is the frame before: the ground lit, everything standing on it', after['differ'] < after['px'] * .002 and abs(after['lit'] - before['lit']) < after['px'] * .002, [before, after])
t.step(120)
t.shot('graphics_reset.png')
t.errs = [e for e in t.errs if 'gpu' not in e.lower() and 'context' not in e.lower()]   # (the browser says its graphics were lost: that is the test)
t.done()
