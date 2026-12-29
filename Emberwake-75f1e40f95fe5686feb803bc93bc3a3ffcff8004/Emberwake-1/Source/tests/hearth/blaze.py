# The fire while a town is made or opened (16-hearth/99-blaze.js). A browser driven by a program gets none, so that every
# other test opens its town as quickly as ever. Here it is asked for: window.EW_BLAZE, set before the page is read. Checked:
#   - unasked for: no fire, and nothing over the game
#   - the fire by itself: each of the twelve ways begins with nothing, goes up at its time and is soon over; the same seed
#     gives the same fire and another seed another; the ways differ in how they grow (how high, how wide and in how many
#     flames, at five moments), so much that a fire is known for its own way; it waits while the work does and makes good
#     the time; it can be hurried; what a step costs
#   - which way is dealt: all twelve, and never one of the last five
#   - a real opening: the fire covers the page, it burns on while the page stands still, not a word of the old picture is
#     drawn, nothing pressed meanwhile gets through (but a key still held counts), the world waits, and nothing is left of it
#   - the land is to the letter the land made without it
#   - on the page itself, where no thread may be had
#   - put out by a save that cannot be read, by a line that is gone, by the window put away
#   - a friend who has just come in cannot be hurt behind it, the line to friends is kept while the frames stand still, and
#     whoever only comes back into the town they stood in is hurried
#   - its sounds: heard, and no tone in them
# Pictures: blaze_ways.png (all twelve at nine moments), blaze_opening.png, blaze_view.png, blaze_phone.png
import base64, json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town, HEARTH_URL, ON_TITLE, IN_PLAY, ENTER_TITLE
from where import shot
SOUND = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'helpers', 'sound.js'), encoding='utf-8').read()

# one fire by itself, from its first step to its last: [way, seed, how far the work is, hurried]
RUN = """([way, seed, p, hurry]) => { const e = hBlazeEngine(200, 140, { way, seed, p, grow: 3.3, open: .7, hurry: 3, late: 1.7 }), F = e.F, at = [.2, .35, .5, .65, .8], sig = []; let n = 0, burst = 0, top = 0, begin = 0, sum = 0; if (hurry) F.hurry = 1;
  const look = () => { const T = e.T(), col = new Uint8Array(e.BW); let h = 0, w = 0, k = 0, gap = 9; for (let y = 1; y < 118; y++) for (let x = 0; x < e.BW; x++) if (T[y * e.BW + x] > .15) { if (!h) h = 118 - y; col[x] = 1; }
    for (let x = 0; x < e.BW; x++) if (col[x]) { w++; if (gap > 2) k++; gap = 0; } else gap++; return [h, w, k]; };
  while (F.ph < 4 && n < 900) { e.step(1); n++; const L = look(); if (n <= 12) begin = Math.max(begin, L[0]); if (sig.length < at.length && F.g >= at[sig.length]) sig.push(L); if (F.ph === 2) top = Math.max(top, L[0]); if (F.ph === 3 && !burst) { burst = n; sum = Math.round(e.T().reduce((a, b) => a + b, 0) * 1000); } }
  return { n, burst, top, begin, sig, sum }; }"""
# a fire whose work takes long: eight seconds with none of it done, then all of it
WAITS = """() => { const e = hBlazeEngine(200, 140, { way: 'three', seed: 5, p: 0, grow: 3.3, open: .7, hurry: 3, late: 1.7 }); for (let i = 0; i < 480; i++) e.step(1); const g = e.F.g, ph = e.F.ph; e.F.p = 1; let n = 0; while (e.F.ph < 3 && n < 900) { e.step(1); n++; } return [g, ph, n]; }"""
COST = """() => { const e = hBlazeEngine(384, 216, { way: 'gather', seed: 3, p: 1, grow: 3.3, open: .7, hurry: 3, late: 1.7 }), D = new Uint32Array(384 * 216), t = performance.now(); let n = 0; while (e.F.ph < 3) { e.step(1); e.draw(D); n++; } return (performance.now() - t) / n; }"""
PICKS = """() => { const L = [], n = {}; let soon = 0; for (let i = 0; i < 600; i++) { const w = hBlazePick(); if (L.slice(-5).includes(w)) soon++; L.push(w); n[w] = (n[w] || 0) + 1; } return [soon, n, JSON.parse(LS.get('ew2.blaze')).slice(0, 5), L.slice(-5).reverse()]; }"""
SHEET = """() => { const W = 130, H = 170, at = [.1, .22, .35, .5, .65, .8, .95], K = at.length + 2, ways = hBlazeEngine(W, H, { seed: 1, grow: 3.3, open: .7, p: 1 }).ways, [sheet, x] = mk(W * K, H * ways.length), [one, y] = mk(W, H), I = y.createImageData(W, H), D = new Uint32Array(I.data.buffer);
  ways.forEach((way, j) => { const e = hBlazeEngine(W, H, { way, seed: 77 + j, grow: 3.3, open: .7, hurry: 3, late: 1.7, p: 1 }), F = e.F; let i = 0; const put = () => { e.draw(D); y.clearRect(0, 0, W, H); y.putImageData(I, 0, 0); x.drawImage(one, W * i++, H * j); };
    while (F.ph < 4) { e.step(1); if (i < at.length ? F.ph === 0 && F.g >= at[i] : i === at.length ? F.ph === 2 && F.pt >= 15 : i === at.length + 1 && F.ph === 3 && F.pt >= 12) put(); } });
  return sheet.toDataURL('image/png'); }"""
# before the page is read: the fire asked for, and a watch kept on it from frame to frame: the longest the page stood still,
# when it was lit, when the world was there, when it went up and was gone, and the ticks that passed behind it
WATCH = """(() => { window.EW_BLAZE = WAY_; const W = window.__W = { gap: 0, words: 0, lit: 0, play: 0, burst: 0, gone: 0, t0: 0, t1: 0 }; let last = performance.now();
  const f = () => { const now = performance.now(); if (typeof HBLAZE !== 'undefined') { const on = HBLAZE.on;
      if (on === 1) { if (!W.lit) W.lit = now; W.gap = Math.max(W.gap, now - last); if (G.state === 'play') { if (!W.play) { W.play = now; W.t0 = HU.t; } W.t1 = HU.t; } }
      else if (W.lit && !W.burst) W.burst = now; if (W.lit && !on && !W.gone) W.gone = now; }
    last = now; requestAnimationFrame(f); }; requestAnimationFrame(f); })()"""
OVER = """(() => { const e = document.getElementById('blaze'); if (!e) return null; const q = e.getBoundingClientRect(), b = cv.getBoundingClientRect(), s = getComputedStyle(e); return [q.left <= b.left && q.top <= b.top && q.right >= b.right - 1 && q.bottom >= b.bottom - 1, s.pointerEvents, +s.zIndex]; })()"""
SIG = """(() => { const C = HC; let h = 0; for (const L of [C.k, C.sol, C.ok, C.rd, C.wt]) for (let i = 0; i < L.length; i++) h = (Math.imul(h, 31) + L[i]) | 0; const at = L => (L || []).map(q => [q.k || q.kind, q.x, q.y]);
  return JSON.stringify([C.key, h, at(C.sites), at(C.nodes), at(C.wild), C.roads.length, C.rivers.length]); })()"""
AGAIN = """([way, page]) => { G.manual = false; quitToTitle(); HC.key = ''; window.EW_BLAZE = way; window.EW_BLAZE_PAGE = page; Object.assign(__W, { gap: 0, words: 0, lit: 0, play: 0, burst: 0, gone: 0, t0: 0, t1: 0 }); hearthOpen(SAVE.list.find(m => m.hearth)); }"""

t = Town()   # (opened as every test's town is)
r = t.js("[HBLAZE.on, HBLAZE.log.length, !!document.getElementById('blaze'), hBlazeWanted(), LS.get('ew2.blaze')]")
t.check('a browser driven by a program gets no fire, and nothing lies over the game', r == [0, 0, False, False, None], r)

# ---------------- the fire by itself ----------------
WAYS = t.js("hBlazeEngine(60, 60, { seed: 1, grow: 3.3, open: .7 }).ways")
t.check('twelve ways to come to life, and each has a number of its own in the balance', len(WAYS) == 12 and sorted(WAYS) == sorted(t.js("Object.keys(BALANCE_CONFIG.blaze.ways)")), WAYS)
R = {w: [t.pg.evaluate(RUN, [w, s, 1, 0]) for s in (11, 48, 85, 122)] for w in WAYS}
bad = {w: [q['begin'] for q in R[w]] for w in WAYS if any(q['begin'] > 3 for q in R[w])}
t.check('each begins with no flame at all', not bad, bad)
bad = {w: [q['burst'] for q in R[w]] for w in WAYS if any(not 220 <= q['burst'] <= 275 for q in R[w])}
t.check('each goes up between 3.7 and 4.6 seconds after it was lit, with nothing to wait for', not bad, bad or {w: R[w][0]['burst'] for w in WAYS})
bad = {w: [q['n'] - q['burst'] for q in R[w]] for w in WAYS if any(not 38 <= q['n'] - q['burst'] <= 48 for q in R[w])}
t.check('and the view is open .7 s later', not bad, bad)
bad = {w: [q['top'] for q in R[w]] for w in WAYS if any(q['top'] < 45 for q in R[w])}
t.check('it swells to 45 cells high at least before it goes up', not bad, bad or {w: [q['top'] for q in R[w]] for w in WAYS})
t.check('the same seed gives the same fire, another seed another', all(len({q['sum'] for q in R[w]}) == 4 for w in WAYS) and t.pg.evaluate(RUN, ['run', 11, 1, 0])['sum'] == R['run'][0]['sum'])
def vec(q): return [v for h, w, k in q['sig'] for v in (h / 40, w / 40, k / 3)]
def off(a, b): return sum((x - y) ** 2 for x, y in zip(a, b)) ** .5
MID = {w: [sum(c) / 3 for c in zip(*[vec(q) for q in R[w][:3]])] for w in WAYS}
near = min((off(MID[a], MID[b]), a, b) for a in WAYS for b in WAYS if a < b)
own = [w for w in WAYS if min(WAYS, key=lambda o: off(vec(R[w][3]), MID[o])) == w]
t.check('the ways differ in kind: no two grow alike, and a fire not seen before is known for its own way (nine of the twelve at least)', near[0] > .5 and len(own) >= 9, [near, len(own)])
r = t.pg.evaluate(WAITS)
t.check('with none of the work done it stays a small fire however long that lasts, and once it is done makes good the time', r[0] < .5 and r[1] == 0 and 60 <= r[2] <= 160, r)
r = t.pg.evaluate(RUN, ['three', 11, 1, 1])
t.check('hurried, it goes up in less than half the time', r['burst'] < .5 * R['three'][0]['burst'], [r['burst'], R['three'][0]['burst']])
r = t.pg.evaluate(COST)
t.check('a step and its drawing cost little (12 ms at the very most on a busy computer)', r < 12, '%.2f ms' % r)
r = t.pg.evaluate(PICKS)
t.check('all twelve are dealt, none of them one of the last five, and the device keeps which they were', r[0] == 0 and len(r[1]) == 12 and min(r[1].values()) >= 20 and r[2] == r[3], r)
open(shot('blaze_ways.png'), 'wb').write(base64.b64decode(t.pg.evaluate(SHEET).split(',')[1]))

# ---------------- its sounds ----------------
# (they are made of chance, and here chance is dealt the same every time, the noise itself too: of real openings one in
# eight has its loudest snap in the first second, and one in sixteen has a snap nearly as loud as the poof)
r = t.js("(async () => { const h = hBlazeHeard, luck = Math.random, deal = () => { Math.random = mulberry32(19); HBLAZE.snd = null; HBLAZE.p = 1; }; hBlazeHeard = () => true; noiseBuf = null; Math.random = mulberry32(3); try { return await (" + SOUND + """)([['voice', () => { deal(); hBlazeVoice(2.6); }], ['poof', () => { deal(); hBlazeVoice(.1); hBlazePoof(); }], ['puff', () => { deal(); hBlazePuff(1); }], ['snap', () => { deal(); hFireSnap(1); }]]); } finally { Math.random = luck; hBlazeHeard = h; HBLAZE.snd = null; HBLAZE.p = 0; } })()""")
said = {k: [q['err'], q['peak'], q['at'], q['long'], q['osc']] for k, q in r.items()}
t.check('its crackle, its puffs and its poof are heard, softly, and there is no tone in any of them', all(not q['err'] and q['osc'] == [] and .003 < q['peak'] < .12 for q in r.values()), said)
t.check('the crackle grows with it, and the poof swells after a hush and is the loudest of it', r['voice']['at'] > 1 and .35 < r['poof']['at'] < .9 and r['poof']['peak'] > 1.5 * r['voice']['peak'], said)

# ---------------- a real opening ----------------
def page(way, **kw):
    kw.setdefault('viewport', {'width': 1280, 'height': 720})
    ctx = t.b.new_context(**kw); ctx.add_init_script(WATCH.replace('WAY_', json.dumps(way)))
    pg = ctx.new_page(); pg.on('pageerror', lambda e: t.errs.append('PAGEERROR ' + str(e))); pg.on('console', lambda m: t.errs.append('CONSOLE ' + m.text) if m.type == 'error' else None)
    pg.goto(HEARTH_URL); pg.wait_for_function(ON_TITLE, timeout=60000)
    pg.evaluate("(() => { const f = drawLoading; drawLoading = function () { __W.words++; return f.apply(this, arguments); }; const g = hearthBegin; hearthBegin = function () { const r = g.apply(this, arguments); __W.sig = " + SIG + "; return r; }; })()")   # (sig: the land as it is made, before the town has gone about its day for a tick)
    return pg


def burnt(pg, what):
    """The fire has burnt out: what it said, in its order, and what the watch saw"""
    pg.wait_for_function("__W.gone > 0", timeout=90000); L, W = pg.evaluate("[HBLAZE.log, __W]")
    said = [m[0] for m in L if m[0] in ('up', 'breath', 'burst', 'gone')]; at = {m[0]: m[1] for m in L if m[0] != 'p'}
    t.check(what + ': lit, a breath, up and gone, and nothing is left over the game', said == ['up', 'breath', 'burst', 'gone'] and pg.evaluate("[HBLAZE.on, !!document.getElementById('blaze'), HBLAZE.snd]") == [0, False, None], said)
    t.check(what + ': none of the old words is drawn', W['words'] == 0, W['words'])
    t.check(what + ': the world waits for it (a tick at the most)', W['t1'] - W['t0'] <= 1, [W['t0'], W['t1']])
    print('   (%s: the page stood still for %d ms at the longest; up %.1f s after it was lit, %.1f s after the world was there)' % (what, W['gap'], (at['burst'] - at['up']) / 1000, (W['burst'] - W['play']) / 1000), flush=True)
    return L, W, at


pg = page(1)
pg.evaluate(ENTER_TITLE); pg.wait_for_function("HBLAZE.on === 1", timeout=20000); r = pg.evaluate(OVER)
t.check('a new town lights it: it covers the page, over everything the game lays there, and lets every press through', r == [True, 'none', 6], r)
pg.wait_for_function("HBLAZE.play > 0 || __W.gone > 0", timeout=90000); pg.screenshot(path=shot('blaze_opening.png'))
pg.wait_for_function("HBLAZE.on !== 1", timeout=60000); pg.screenshot(path=shot('blaze_view.png'))
L, W, at = burnt(pg, 'a new town')
marks = [m for m in L if m[0] == 'p']; mid = [m for m in marks if .3 < m[2] < .85]
t.check('the work says how far it has come, twelve times, each further', len(marks) >= 10 and all(a[2] < b[2] for a, b in zip(marks, marks[1:])), [m[2] for m in marks])
span, drawn = (mid[-1][1] - mid[0][1], mid[-1][3] - mid[0][3]) if len(mid) > 1 else (0, 0)
t.check('and the fire goes on burning while the country is made and the page stands still (eight pictures a second at least)', drawn >= max(1, span / 125), [span, drawn])
t.check('never sooner than 3.6 seconds after it was lit', at['burst'] - at['up'] >= 3600, at['burst'] - at['up'])
pg.wait_for_function("HU.t > __W.t1 + 30", timeout=20000)
t.check('and then the town goes about its day', pg.evaluate("G.state") == 'play')

# ---------------- the kept town, with a key pressed and a key held; the land; on the page itself ----------------
pg.evaluate(AGAIN, ['gather', 0]); pg.wait_for_function("HBLAZE.play > 0", timeout=90000)
pg.keyboard.press('b'); pg.keyboard.down('w'); pg.wait_for_function("__W.burst > 0", timeout=60000)
r = pg.evaluate("[HBLAZE.way, !UI.open, !!keys.KeyW]"); pg.keyboard.up('w')
t.check('a key pressed meanwhile opens nothing, and one still held when the view opens counts', r == ['gather', True, True], r)
burnt(pg, 'a kept town'); a = pg.evaluate("__W.sig")
pg.evaluate(AGAIN, [0, 0]); pg.wait_for_function(IN_PLAY, timeout=60000); b = pg.evaluate("__W.sig")
t.check('with the fire and without it the land is the same, to the letter', a == b and len(a or '') > 500 and pg.evaluate("__W.lit") == 0, [len(a or ''), len(b or '')])
pg.evaluate(AGAIN, ['twins', 1]); burnt(pg, 'on the page itself'); pg.close()

# ---------------- a phone ----------------
pg = page('climb', viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, device_scale_factor=2)
pg.evaluate(ENTER_TITLE); pg.wait_for_function("HBLAZE.play > 0 || __W.gone > 0", timeout=90000); r = pg.evaluate(OVER); pg.screenshot(path=shot('blaze_phone.png'))
t.check('on a phone it covers the page as well', bool(r) and r[0], r); burnt(pg, 'a phone')
pg.wait_for_timeout(500); r = pg.evaluate("[document.getElementById('mobileControls').className, UI.open]")
t.check('and its stick and buttons are there with the town', 'visible' in r[0] or 'panel' in r[0], r); pg.close()

# ---------------- a friend behind it; put out; hurried ----------------
r = t.pg.evaluate("""async () => { const nap = ms => new Promise(r => setTimeout(r, ms)), out = {}, there = () => [HBLAZE.on, !!document.getElementById('blaze')], late = () => { rafT = performance.now() - 1000; bgStep(); }; window.EW_BLAZE = 1;
  { const u = HU.cmd, hp = u.hp, was = COOP.role; u.inv = 0; u.hp = 50; hBlazeLight(); HBLAZE.done = 1; COOP.role = 'guest'; hBlazeFrame(); COOP.role = was; out.grace = [u.inv]; hCoHurtIn({ r: 5 }); out.grace.push(u.hp); u.inv = 0; hCoHurtIn({ r: 5 }); out.grace.push(u.hp); u.hp = hp; hBlazeOut(1); }
  const W = Worker.prototype, post = W.postMessage, sent = []; W.postMessage = function (m, ...a) { sent.push(Object.keys(m).join()); return post.call(this, m, ...a); }; G.manual = false; quitToTitle();
  hearthOpen({ id: 'nothing', name: 'Nothing', hearth: 1 }); out.lit = HBLAZE.on; out.anew = sent.splice(0); for (let i = 0; i < 200 && G.state === 'loading'; i++) await nap(50); await nap(900); out.unread = [G.state, ...there()];
  WORLD.id = 'nothing'; sent.length = 0; hearthOpen({ id: 'nothing', name: 'Nothing', hearth: 1 }); out.back = sent.splice(0); W.postMessage = post; WORLD.id = ''; for (let i = 0; i < 200 && G.state === 'loading'; i++) await nap(50); hBlazeOut(1);
  G.state = 'loading'; hBlazeLight(); await nap(400); out.lit2 = HBLAZE.on; G.state = 'join'; await nap(900); out.line = there();
  G.state = 'loading'; hBlazeLight(); { const f = pingTick, was = COOP.role; let n = 0; pingTick = () => { n++; }; COOP.role = 'guest'; late(); COOP.role = was; pingTick = f; out.still = [n, HBLAZE.on]; }
  out.lit3 = HBLAZE.on; Object.defineProperty(document, 'hidden', { get: () => true, configurable: true }); late(); out.away = [...there(), hBlazeWanted()]; delete document.hidden;
  const said = []; hBlazeLight(); const tell = HBLAZE.tell; HBLAZE.tell = m => { said.push(m); tell(m); }; HBLAZE.t0 -= 1000; dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyB', key: 'b', cancelable: true })); out.key = [said.slice(), !!keys.KeyB]; keys.KeyB = false;
  const wh = new WheelEvent('wheel', { deltaY: 1, ctrlKey: true, cancelable: true }); dispatchEvent(wh); out.wheel = [wh.defaultPrevented, said.length]; hBlazeOut(1);
  G.state = 'title'; window.EW_BLAZE = 0; G.manual = true; return out; }""")
t.check('nothing can hurt a friend who has just come in, neither behind the fire nor for a moment after; then it can', r['grace'] == [t.js("BALANCE_CONFIG.blaze.grace"), 50, 45], r)
t.check('a save that cannot be read puts it out, and YOUR TOWNS is there', r['lit'] == 1 and r['unread'] == ['worlds', 0, False], r)
t.check('it is hurried from the start for the town this page had open a moment ago, and for no other', r['anew'] == ['cv,o'] and r['back'] == ['cv,o', 'hurry'], r)
t.check('a line that is gone puts it out', r['lit2'] == 1 and r['line'] == [0, False], r)
t.check('while the frames stand still it burns on and the line to friends is kept', r['still'] == [1, 1], r)
t.check('the window put away puts it out at once, and none is lit in a window nobody sees', r['lit3'] == 1 and r['away'] == [0, False, False], r)
t.check('a key hurries it; the wheel does nothing, and does not make the page larger', r['key'] == [[{'hurry': 1}], True] and r['wheel'] == [True, 1], r)
t.check('nothing went wrong in a frame', t.js("OOPS.n") == 0, t.js("OOPS.last"))
t.done()
