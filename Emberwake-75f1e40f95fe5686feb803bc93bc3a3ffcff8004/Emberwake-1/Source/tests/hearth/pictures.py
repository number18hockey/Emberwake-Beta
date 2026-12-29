"""9.1: what a browser can hold. A browser keeps an ordinary canvas in its graphics memory, and when that memory is
reset under the page (too much asked of it, a driver that restarts, a laptop waking) every canvas there comes back
empty: the ground went dark and nothing stood on it, until the page was loaded again. So every picture the game keeps
(01-core/1-core.js mk) lives in ordinary memory, which is not reset, and only the few canvases drawn afresh each frame
are in graphics memory. Checked here: where each canvas lives; that the game arms itself again after a reset; that the
country's pictures (2-art.js) and the squares of ground (10-country.js) are bounded, and one let go is drawn again the
same; that the townsfolk's pictures are kept between frames (13-figures.js hPicKept), are the pictures they would be
drawn as, and still move; and that the ring of ground just out of sight is painted by the clock in the game's own loop.
(The reset itself, with a browser that uses the graphics card: tests/hearth/graphics_reset.py.)"""
import sys, os, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'helpers'))
from hearth import Town

t = Town()
# (every canvas the page makes, from its first: kept in a list as it asks for its drawing context)
t.pg.add_init_script("""(() => { const g = HTMLCanvasElement.prototype.getContext; window.__all = [];
  HTMLCanvasElement.prototype.getContext = function (k, o) { if (k === '2d' && !this.__seen) { this.__seen = 1; __all.push(this); } return g.call(this, k, o); }; })()""")
t.reload()
t.grow(); t.js("HS.fire = 1; HS.fuel = 1; G.clock = .3; 0"); t.step(200)
K = json.loads(t.js("JSON.stringify(BALANCE_CONFIG.perf)"))
t.check('the numbers are in the balance sheet', K['art']['keep'] < K['art']['most'] and K['ground']['phone'] < K['ground']['keep'] and K['ground']['slice'] <= K['ground']['rows'] and K['kept']['keep'] < K['kept']['most'] and K['kept']['fast'] < K['kept']['slow'], [K['art'], K['ground'], K['kept']])

# two frames of one instant (the clock and the dice held still): shot() draws a dozen frames, then the one it gives
t.js("""(() => { window.__still = fn => { const now = performance.now, t0 = now.call(performance), rnd = Math.random; let seed = 7; performance.now = () => t0; Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const last = () => { seed = 7; render(1); return ctx.getImageData(0, 0, cv.width, cv.height).data; };
    try { return fn(() => { for (let i = 0; i < 12; i++) render(1); return last(); }, last); } finally { performance.now = now; Math.random = rnd; } };
  window.__diff = (A, B) => { let n = 0; for (let i = 0; i < A.length; i += 4) if (A[i] !== B[i] || A[i + 1] !== B[i + 1] || A[i + 2] !== B[i + 2]) n++; return n; }; return 1; })()""")

# ---------------------------------------------------------------- where a picture lives
t.js("G.clock = .9; 0"); t.step(30)   # (night: the dark is laid over the town from a canvas of its own)
t.js("(() => { HWX.k = 'fog'; HWX.amt = 1; return 1; })()"); t.step(20)   # (fog: the far land is blurred through another)
t.key('Escape'); t.js("render(1); render(1)"); t.key('Escape'); t.js("render(1); render(1)")   # (the menu and back: its veil)
t.js("(() => { HWX.k = 'clear'; HWX.amt = 0; G.clock = .3; return 1; })()"); t.step(30)
W = t.js("""(() => { const at = c => c.getContext('2d').getContextAttributes().willReadFrequently, a = mk(4, 4), b = mk(4, 4, LIVE);
  const live = __all.filter(c => !at(c)), known = [cv, acv, lcv, fcv, gcv, glcv, TOWN.ncv, HWX.small && HWX.small[0], HWX.veil && HWX.veil[0], HWX.mist && HWX.mist[0], VEIL.cv, VEIL.ui, BLM && BLM.a[0], BLM && BLM.b[0], BLM && BLM.d[0], b[0]].filter(Boolean);
  const ch = [...HC.chunks.values()], art = [...HART.values()].filter(s => s && s.cv);
  return { made: __all.length, live: live.length, stray: live.filter(c => !known.includes(c)).map(c => c.width + 'x' + c.height), mk: [a[0].kept === 1, at(a[0]) === true, !b[0].kept, at(b[0]) === false],
    marked: __all.filter(c => at(c) && !c.kept && c.width !== 8 && c.width !== 96).length, ground: ch.length && ch.every(q => q.cv.kept), art: art.length && art.every(s => s.cv.kept), screen: at(cv) === false, night: !!TOWN.ncv && at(TOWN.ncv) === false, fog: !!HWX.small && at(HWX.small[0]) === false, veil: !!HWX.veil && at(HWX.veil[0]) === false }; })()""")
t.check('a picture that is kept lives in ordinary memory; one made to be drawn afresh each frame, in graphics memory', all(W['mk']), W)
t.check('the ground, and every picture of the town and the country, is kept so', W['ground'] and W['art'] and W['made'] > 1000, W)
t.check('in graphics memory: the screen, the night over the town, the fog\'s blur and what a thick fog hides', W['screen'] and W['night'] and W['fog'] and W['veil'], W)
t.check('and nothing else but the few canvases drawn afresh each frame: none that holds a picture', W['stray'] == [] and W['live'] <= 16, W)

# ---------------------------------------------------------------- the graphics reset, and back
R = t.js("""__still(shot => { const A = shot(), before = [GFX.lost, GFX.back], layer = acv; VEIL.frozen = true; BLM = { a: mk(2, 2, LIVE), b: mk(2, 2, LIVE), d: mk(2, 2, LIVE) };
  const [lc, lx] = mk(4, 4, LIVE); lx.imageSmoothingEnabled = true; lc.dispatchEvent(new Event('contextrestored'));
  cv.dispatchEvent(new Event('contextlost')); cv.dispatchEvent(new Event('contextrestored')); const B = shot();
  return { before, after: [GFX.lost, GFX.back], layers: acv !== layer && acv.width === layer.width && acv.height === layer.height, veil: VEIL.frozen === false, bloom: BLM === null, crisp: lx.imageSmoothingEnabled === false, differ: __diff(A, B) }; })""")
t.check('the graphics lost and given back: the game counts it, and makes again what it draws through', R['after'] == [R['before'][0] + 1, R['before'][1] + 1] and R['layers'] and R['veil'] and R['bloom'] and R['crisp'], R)
t.check('and the picture after is the picture before', R['differ'] == 0, R)

# ---------------------------------------------------------------- the country's pictures: no more than so many
A = t.js("""__still(shot => { const K = BALANCE_CONFIG.perf.art, was = [K.most, K.keep], S = BALANCE_CONFIG.perf.strip, son = S.on; S.on = false;
  const pix = s => Array.from(s.cv.getContext('2d').getImageData(0, 0, s.cv.width, s.cv.height).data).join(), count = () => { let n = 0; for (const s of HART.values()) if (s.old) n++; return n; };
  const P0 = shot(), n0 = count(), house = hearthSprite('house', 1, 0), first = hearthSprite('wild', 3, 996), p0 = pix(first); K.most = 60; K.keep = 40; let most = 0;
  for (let i = 0; i < 400; i++) { hearthSprite('wild', i % 6, i); hearthSprite('tree', 2 + i % 3, i); most = Math.max(most, count()); }
  const gone = !HART.has('wild|3|996'), again = hearthSprite('wild', 3, 996), same = again !== first && pix(again) === p0, tally = HART_OLD.n === count();
  K.most = 1e9; const P1 = shot(), n1 = count(); K.most = was[0]; K.keep = was[1]; S.on = son;
  return { before: n0, most, gone, same, tally, house: hearthSprite('house', 1, 0) === house, differ: __diff(P0, P1), after: n1 }; })""")
t.check('of the country\'s own pictures (a tree, a rock, a bush) no more than so many are kept: the ones longest unused are let go', A['before'] > 20 and A['most'] <= 60 and A['gone'] and A['tally'], A)
t.check('one that was let go is drawn again the same; a building\'s picture is never let go', A['same'] and A['house'], A)
t.check('and the view, with every one of them drawn again, is the view as it was', A['differ'] == 0 and A['after'] > 20, A)

# ---------------------------------------------------------------- the squares of ground: no more than so many, and by the clock
G_ = t.js("""(() => { const u = HU.cmd, K = BALANCE_CONFIG.perf.ground, was = [u.x, u.y, K.keep, K.phone], real = hChunkRows, gd = hGroundDraw, now = performance.now; let rows = 0, T = 1000, inG = false;
  window.hChunkRows = function (ch, n) { rows += Math.min(n, 256 - ch.row); return real.apply(this, arguments); };
  const go = (x, y) => { u.x = u.px = x; u.y = u.py = y; TOWN.snap = 1; hCamTick(); let n = 0; do { rows = 0; render(1); n++; } while (rows > K.rows && n < 40); return n; };
  K.keep = K.phone = 30; let most = 0; for (const dx of [900, 1500, 2100, 2700, 3300]) { go(hMid() + dx, 420); for (let i = 0; i < 6; i++) render(1); most = Math.max(most, HC.chunks.size); }
  go(hMid() + 3900, 420); const frames = []; for (let i = 0; i < 4; i++) { rows = 0; render(1); frames.push(rows); }
  // (the game's own loop, on a machine where each slice of rows takes a millisecond: the clock moves only in the painter)
  window.hGroundDraw = function () { inG = true; try { return gd.apply(this, arguments); } finally { inG = false; } }; performance.now = () => inG ? (T += 1) : T;
  G.manual = false; rows = 0; render(1); const slow = rows; performance.now = () => T; rows = 0; render(1); const quick = rows; G.manual = true;
  performance.now = now; window.hGroundDraw = gd; window.hChunkRows = real; K.keep = was[2]; K.phone = was[3]; u.x = u.px = was[0]; u.y = u.py = was[1]; TOWN.snap = 1; hCamTick(); render(1);
  return { most, frames, slow, quick, rows: K.rows, slice: K.slice, ms: K.ms }; })()""")
t.check('no more squares of painted ground are kept than the balance sheet says', G_['most'] <= 30, G_)
t.check('stepped by a test, the ring just out of sight is painted so many rows a frame, whatever the machine', G_['frames'] == [G_['rows']] * 4, G_)
t.check('in the game\'s own loop it stops when its share of the frame is spent, and on a quick machine paints them all', 0 < G_['slow'] < G_['rows'] and G_['slow'] % G_['slice'] == 0 and G_['quick'] == G_['rows'], G_)
t.step(60)

# ---------------------------------------------------------------- the townsfolk's pictures, kept between frames
P = t.js("""__still((shot, last) => { for (let i = 0; i < 12; i++) render(1); HPIC.m.clear(); HPIC.slots = 0; const l0 = HPIC.live, k0 = HPIC.kept;
  const A = last(), l1 = HPIC.live, k1 = HPIC.kept, B = last(), l2 = HPIC.live, k2 = HPIC.kept; let slots = 0; for (const Q of HPIC.m.values()) slots += Q.n;
  return { folk: HS.folk.length, afresh: [l1 - l0, k1 - k0], kept: [l2 - l1, k2 - k1], differ: __diff(A, B), tally: slots === HPIC.slots, held: HPIC.m.size }; })""")
# (two who walk in step, dressed alike, are one picture: the second is laid down from what the first was drawn as)
t.check('each of the townsfolk in view is drawn once, and the next frame is laid down from the picture kept', P['afresh'][0] >= 3 and P['kept'] == [0, sum(P['afresh'])] and P['tally'], P)
t.check('and the frame of kept pictures is the frame of pictures drawn afresh', P['differ'] == 0, P)
M = t.js("""(() => { const l0 = HPIC.live, k0 = HPIC.kept; for (let i = 0; i < 240; i++) { tick(); render(1); } const live = HPIC.live - l0, kept = HPIC.kept - k0;
  // (someone cheering: held while the moment is the same, another picture eight ticks on)
  const f = HS.folk.find(q => !q.carry && q.act !== 'sleep' && !q.in && !q.out), was = [f.act, f.mv, TOWN.t], id = 'f' + f.n + '|' + f.seed + '|' + f.sk, pix = () => Array.from(HPIC.m.get(id).x.getImageData(0, 0, 48, 48).data).join();
  f.act = 'cheer'; f.mv = 0; hFolkDraw(f, f.x, f.y, 1); const a = pix(), l1 = HPIC.live; hFolkDraw(f, f.x, f.y, 1); const still = HPIC.live === l1 && pix() === a; TOWN.t += 8; hFolkDraw(f, f.x, f.y, 1); const b = pix();
  f.act = was[0]; f.mv = was[1]; TOWN.t = was[2];
  return { live, kept, share: +(live / Math.max(1, live + kept)).toFixed(3), still, moved: a !== b, ink: a.split(',').filter(v => v !== '0').length }; })()""")
t.check('over four seconds of the town, far fewer are drawn afresh than are laid down as kept', M['kept'] > 400 and 0 < M['share'] < .4, M)
t.check('one is held while the moment is the same, and is another picture a few ticks on: they still move', M['still'] and M['moved'] and M['ink'] > 200, M)
S = t.js("""(() => { const L = HS.folk.filter(q => !q.carry && q.act !== 'sleep' && !q.in && !q.out).slice(0, 2), [a, b] = L, was = L.map(f => [f.act, f.mv, f.ph, f.face, f.sk, f.job, f.post, f.tool, f.wave]);
  for (const f of L) { f.act = null; f.mv = 1; f.face = 1; f.tool = null; f.wave = 0; } b.sk = a.sk; b.job = a.job; b.post = a.post; HPIC.m.clear(); HPIC.slots = 0;
  const l0 = HPIC.live; for (let i = 0; i < 96; i++) { a.ph = i * TAU / 48; hFolkDraw(a, a.x, a.y, 1); } const walked = HPIC.live - l0;
  const l1 = HPIC.live; for (let i = 0; i < 24; i++) { b.ph = i * TAU / 12 + .01; hFolkDraw(b, b.x, b.y, 1); } const second = HPIC.live - l1, sheets = [...HPIC.m].filter(q => q[0][0] === 'w').map(q => q[1].n);
  // (and turned the other way: a stride of its own)
  a.face = -1; a.ph = 0; hFolkDraw(a, a.x, a.y, 1); const turned = [...HPIC.m].filter(q => q[0][0] === 'w').length;
  L.forEach((f, i) => { [f.act, f.mv, f.ph, f.face, f.sk, f.job, f.post, f.tool, f.wave] = was[i]; });
  return { walked, second, sheets, turned, stride: BALANCE_CONFIG.perf.kept.stride }; })()""")
t.check('someone only walking goes through the pictures of a stride, each drawn once', S['sheets'] == [S['stride']] and S['walked'] == S['stride'], S)
t.check('another dressed alike walks through the same pictures: none is drawn again; turned the other way, a stride of its own', S['second'] == 0 and S['turned'] == 2, S)
B = t.js("""(() => { const K = BALANCE_CONFIG.perf.kept, was = [K.most, K.keep]; K.most = 30; K.keep = 20; let most = 0, ok = true;
  for (let i = 0; i < 80; i++) { hPicKept('x' + i, i % 5 ? 1 : 12, 0, 1, c => { c.fillStyle = '#fff'; c.fillRect(-2, -8, 4, 8); }, HU.cmd.x, HU.cmd.y); let n = 0; for (const Q of HPIC.m.values()) n += Q.n; ok = ok && n === HPIC.slots; most = Math.max(most, HPIC.slots); }
  const last = HPIC.m.has('x79'), first = HPIC.m.has('x0'); K.most = was[0]; K.keep = was[1]; return { most, ok, last, first }; })()""")
t.check('no more of these pictures are held than the balance sheet says: the ones longest unused are let go', B['most'] <= 30 + 11 and B['ok'] and B['last'] and not B['first'], B)
t.step(30)

# ---------------------------------------------------------------- no rain heard under a clear sky
# (the sounds are made into loops that take a loudness and no more, as farout.py hears the wind: what each is set to,
# after a while of the weather held as set() sets it, tick by tick)
t.js("""(() => { window.__hear = (set) => { const was = [AC, master, noiseBuf, muted, HNAT.au, hBirdCall, hCricket, hFireSnap, sfx, RAINS, RAINL], now = performance.now, loop = () => ({ l: -1, g: { gain: { setTargetAtTime() { } } }, f: { frequency: { setTargetAtTime() { } } } }); let T = 1e9, old = 0;
    AC = { currentTime: 0 }; master = noiseBuf = {}; muted = false; HNAT.au = { wind: loop(), rain: loop(), drip: loop(), pour: loop(), fire: loop() }; HNAT.songT = HNAT.crikT = HNAT.snapT = 0; window.hBirdCall = window.hCricket = window.hFireSnap = () => { }; sfx = () => { };
    RAINS = { g: { gain: { setTargetAtTime(v) { old = v; } } } }; RAINL = -1; performance.now = () => T;
    try { for (let i = 0; i < 400; i++) { T += 200; set(); tick(); rainSound(); hNatSound(); } return { rush: HNAT.au.rain.l, patter: HNAT.au.drip.l, pour: HNAT.au.pour.l, old, wx: G.wx ? G.wx.k : null, sky: HWX.k, wet: +HWX.rain.toFixed(2) }; }
    finally { performance.now = now; AC = was[0]; master = was[1]; noiseBuf = was[2]; muted = was[3]; HNAT.au = was[4]; window.hBirdCall = was[5]; window.hCricket = was[6]; window.hFireSnap = was[7]; sfx = was[8]; RAINS = was[9]; RAINL = was[10]; } }; return 1; })()""")
DRY = t.js("__hear(() => { HWX.k = 'clear'; HWX.amt = 0; HWX.rain = 0; G.wx = { k: 'rain', t: 9000, a: 1 }; G.wxT = 1; })")
t.check('under a clear sky no rain is heard: the old game\'s weather does not fall, unseen, over the town', DRY['rush'] <= 0 and DRY['patter'] <= 0 and DRY['pour'] <= 0 and DRY['old'] == 0 and DRY['wx'] is None and DRY['sky'] == 'clear', DRY)
LIGHT = t.js("__hear(() => { HWX.k = 'rain'; HWX.amt = .2; HWX.end = HWX.t + 99999; })")
HEAVY = t.js("__hear(() => { HWX.k = 'rain'; HWX.amt = 1; HWX.end = HWX.t + 99999; })")
t.js("(() => { HWX.k = 'clear'; HWX.amt = 0; HWX.rain = 0; return 1; })()")
t.check('a light rain is its patter alone, drop by drop', LIGHT['patter'] > .05 and LIGHT['pour'] <= 0 and LIGHT['rush'] <= 0 and LIGHT['old'] == 0, LIGHT)
t.check('a heavy rain is louder: the pour of many drops, and a quiet rush under it', HEAVY['pour'] > .05 and HEAVY['patter'] >= LIGHT['patter'] and 0 < HEAVY['rush'] < HEAVY['pour'] and HEAVY['old'] == 0, HEAVY)
# (and the drops themselves: taps with quiet between them, not a hiss. A stretch of rain is mostly near silence, its loudest
# moments far over its middle; a hiss is as loud all the way through)
D = t.js("""(() => { const was = AC; AC = { sampleRate: 22050, createBuffer: (c, n, r) => { const d = new Float32Array(n); return { getChannelData: () => d, length: n, sampleRate: r }; } };
  try { const of = (secs, per, seed) => { const d = hRainBuf(secs, per, seed).getChannelData(0), win = 110, env = []; for (let i = 0; i + win <= d.length; i += win) { let s = 0; for (let j = i; j < i + win; j++) s += d[j] * d[j]; env.push(Math.sqrt(s / win)); }
      const sorted = env.slice().sort((a, b) => a - b), mid = sorted[sorted.length >> 1], top = sorted[sorted.length - 1]; let peaks = 0; for (let i = 1; i < env.length - 1; i++) if (env[i] > top * .25 && env[i] >= env[i - 1] && env[i] > env[i + 1]) peaks++;
      return { secs: +(d.length / 22050).toFixed(2), top: +top.toFixed(3), mid: +mid.toFixed(4), quiet: +(env.filter(v => v < top * .05).length / env.length).toFixed(2), taps: +(peaks / secs).toFixed(1), again: Array.from(hRainBuf(secs, per, seed).getChannelData(0)).every((v, i) => v === d[i]) }; };
    return { light: of(2.9, 15, 11), heavy: of(3.7, 90, 23) }; } finally { AC = was; } })()""")
t.check('the light rain: taps with quiet between them (most of it near silence), a handful a second, the same each time it is made', D['light']['quiet'] > .5 and 2 <= D['light']['taps'] <= 15 and D['light']['again'] and D['light']['top'] > .2, D['light'])
t.check('the heavy rain: many more drops, running together, and still drops', D['heavy']['taps'] > D['light']['taps'] * 1.5 and D['heavy']['quiet'] < D['light']['quiet'] and D['heavy']['mid'] > D['light']['mid'] and D['heavy']['again'], D['heavy'])
t.shot('pictures.png')
t.done()
