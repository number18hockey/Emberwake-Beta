# The start page: the wood seen from straight above (game/16-hearth/64-title.js; its numbers in game/00-balance/
# 1-balance.js, title), and the few words that stand on it (10-interface/1-menus-and-hud.js drawTitle, 63-calm.js
# hCalmTitle). Checked here:
#   the wood    its thirty trees are painted in the first moments, and a few hundred stand in view, of many kinds; every
#               crown stands on whole pixels of the screen and none goes further than two of them from one frame to the
#               next, so nothing shimmers and nothing jumps; nearly all of them sway within ten seconds; not many copies a
#               frame; another start is another wood; EFFECTS: PLAIN draws each crown once, SCREEN MOTION: CALM keeps the
#               view where it is; a machine that cannot keep up gets the plainer wood by itself, and one whose browser is
#               only held to 30 frames a second keeps the whole of it
#   the page    the words on it are its buttons and nothing else: no headings, no day, no version (that stands at the foot
#               of the settings); the word under the pointer is lit; CONTROLS, the manual and the question of lives each
#               have the page to themselves, and Escape shuts them
#   the towns   one that is pasted in stands in the list as a town at once (12-playing-together/1-co-op.js worldPaste)
#   the sizes   at the desk windows and the phones, with a town kept and with none, nothing lies on anything or off the
#               screen; and a finger anywhere on one of the page's buttons means that one: WHICH? is never asked (and where
#               it is, on another page, it calls a button by the word that is written on it)
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'helpers')); sys.path.insert(0, HERE)
from hearth import Town, HEARTH_URL, ON_TITLE
import narrow as N   # (the sizes, and the checker: nothing of it runs when it is taken in like this)

# (the wood painted to its end. And from then on it is not judged whether the machine keeps up: the tests' browser is a slow
# one, and what is looked at here is the whole wood)
PAINT = "(() => { for (let i = 0; i < 900 && HTF.up < 0; i++) render(1); HTF.sure = true; HTF.low = false; HTF.k = 1; return [HTF.up >= 0, HTF.todo.length, HTF.S.length, HTF.L.length, new Set(HTF.L.map(q => q.k)).size, HTF.sd]; })()"
# n frames of it, a sixtieth of a second apart: [the most copies in one, how many stood off whole pixels, the furthest any
# crown went from one frame to the next, how far the view drifted, and how many crowns well inside the picture had nothing of
# their own picture near them the frame before: those jumped (the pale leaves come and go with the gusts: left out)]
FRAMES = """n => { const P = CanvasRenderingContext2D.prototype, d = P.drawImage, wood = HTF.cv, fy = HTF.fy, at = HTF.at; let log = [], was = null, most = 0, off = 0, far = 0, lost = 0;
  P.drawImage = function (im, ...a) { if (im === wood && a[1] < fy) log.push(a); return d.apply(this, arguments); };
  const near = (a, L) => { let b = 99; for (const q of L) if (q[0] === a[0] && q[1] === a[1]) b = Math.min(b, Math.max(Math.abs(q[4] - a[4]), Math.abs(q[5] - a[5]))); return b; };
  const inside = a => (a[0] / HTF_SQ | 0) % 3 < 2 && a[4] > 60 && a[5] > 60 && a[4] + a[6] < VS.W - 60 && a[5] + a[7] < VS.H - 60;
  try { for (let f = 0; f < n; f++) { lastT += 1000 / 60; log = []; render(1); most = Math.max(most, log.length); for (const a of log) if (a[4] % 1 || a[5] % 1) off++; if (was) for (const a of log) { const b = near(a, was); if (b < 12) far = Math.max(far, b); else if (inside(a)) lost++; } was = log; } }
  finally { P.drawImage = d; } return [most, off, far, HTF.at - at, lost]; }"""
# four machines, by how many frames a second they show of the whole wood and of the plainer one: [is it the plainer one in the
# end, is that settled]
PACE = """(() => { const T = HTF, was = [T.slow, T.low, T.was, T.sure, T.ft], out = [];
  for (const [whole, plain] of [[60, 60], [30, 30], [30, 60], [10, 16]]) { T.slow = T.was = 0; T.low = T.sure = false; T.ft = 1 / 60; for (let i = 0; i < 400; i++) { const dt = 1 / (T.low ? plain : whole); T.ft = lerp(T.ft, clamp(dt, .005, .05), .04); hTfPace(dt); } out.push([T.low, T.sure]); }
  [T.slow, T.low, T.was, T.sure, T.ft] = was; return out; })()"""
# ten seconds of it with the view still and each crown drawn once: [the same crowns all the while, how many, how many of them moved]
SWAY = """(() => { const calm = SETTINGS.calm, P = CanvasRenderingContext2D.prototype, d = P.drawImage, wood = HTF.cv, fy = HTF.fy, R = []; let log = []; SETTINGS.calm = true; HTF.low = true;
  P.drawImage = function (im, ...a) { if (im === wood && a[1] < fy) log.push(a[4] + ',' + a[5]); return d.apply(this, arguments); };
  try { for (let f = 0; f < 40; f++) { lastT += 250; log = []; render(1); R.push(log); } } finally { P.drawImage = d; SETTINGS.calm = calm; HTF.low = false; HTF.k = 1; }
  const n = R[0].length; let k = 0; for (let i = 0; i < n; i++) if (new Set(R.map(L => L[i])).size > 1) k++; return [R.every(L => L.length === n), n, k]; })()"""
# every word written in a frame, and the colour of each
WORDS = """(() => { const seen = [], keep = (q, col) => { q = String(q); if (q.trim()) seen.push([q, col === undefined ? '#fff' : col]); }, d = drawText, s = textS, o = textO;
  drawText = function (c, q, x, y, col) { keep(q, col); return d.apply(this, arguments); }; textS = function (c, q, x, y, col) { keep(q, col); return s.apply(this, arguments); }; textO = function (c, q, x, y, col) { keep(q, col); return o.apply(this, arguments); };
  try { render(1); } finally { drawText = d; textS = s; textO = o; } return seen; })()"""
# what is wrong with the page that is up: words, plates and buttons on one another, cut short, or not wholly on the screen
WRONG = """(() => [...__tidy(), ...__tidyBits().map(q => ['half a sentence', ...q]), ...__tidyCut().map(q => ['cut off', ...q]),
  ...HITS.filter(h => h.tag && (h.x < -1.5 || h.y < -1.5 || h.x + h.w > VS.uw + 1.5 || h.y + h.h > VS.uh + 1.5)).map(h => ['off the screen', h.tag])])()"""
# a finger at 25 places of each button of the page: those that would be asked WHICH?
ASKED = """(() => { const out = []; for (const h of HITS.slice()) { if (!h.tag || h.slot) continue; let k = 0; for (const a of [.04, .25, .5, .75, .96]) for (const b of [.04, .25, .5, .75, .96]) { TPICK.list = null; if (touchPickAsk(h.x + h.w * a, h.y + h.h * b)) k++; } TPICK.list = null; if (k) out.push([h.tag, k]); } return out; })()"""
# a town pasted in, packed as COPY packs one and taken in as ADD THIS WORLD takes it: [what its entry in the list says of it]
PASTED = """(async () => { const L = SAVE.list.slice(); await worldPaste(await packCode({ k: 'w', v: 6, d: { id: 'startpage', name: 'Hearthhold', seed: 5, hearth: 1, day: 12, tier: 2, fire: 3, way: 'nomad' } }));
  const q = SAVE.list.find(e => e.id === 'startpage'); SAVE.list = L; writeLocalIndex(); G.state = 'title'; return q ? [q.hearth, q.day, q.tier, q.fire, q.way] : [COOP.err]; })()"""
HOME = "G.state = 'title'; HCALM.ask = ''; HCALM.ctl = 0; HCALM.man = 0; 0"


def to_title(t):
    t.js("G.dirty = true; saveWorld(true)"); t.pg.wait_for_timeout(600); t.js("quitToTitle()"); t.pg.wait_for_function("G.state === 'title'", timeout=20000); t.look()


def sizes(t, S, phone):
    """The page at each size, with a town kept and with none, and each of its cards."""
    t.js(N.TIDY)
    for size in S:
        t.resize(*size); t.pg.wait_for_timeout(150); tag = '%dx%d%s' % (size + (' phone' if phone else '',)); found = []
        for name, go in [('a town kept', HOME), ('CONTROLS', "HCALM.ctl = 1; 0"), ('the manual', "HCALM.ctl = 0; HCALM.man = 1; 0"), ('the question of lives', "HCALM.man = 0; HCALM.ask = 'host'; 0"),
                         ('no town kept', HOME.replace('; 0', '; window.__L = SAVE.list; SAVE.list = []; 0'))]:
            t.js(go); t.look(); found += [[name] + q for q in t.js(WRONG)]
            if phone and 'kept' in name: found += [[name, 'WHICH?'] + q for q in t.js(ASKED)]
        t.js("SAVE.list = window.__L; 0"); t.look()
        t.check('%s: the start page, with a town kept and with none, and each of its cards: nothing on anything else, nothing short, nothing off the screen%s' % (tag, ', and no finger on a button is asked WHICH?' if phone else ''), not found, found[:4])


# ---------------- the wood ----------------
t = Town(quests=False); to_title(t)
p = t.js(PAINT); t.pg.wait_for_timeout(900)   # (and it comes up over most of a second)
t.check('the wood is painted in the first moments: thirty trees, and hundreds of them in view, of many kinds', p[0] and p[1] == 0 and p[2] == 30 and p[3] > 200 and p[4] >= 8, p)
f = t.pg.evaluate(FRAMES, 240)
t.check('every crown stands on whole pixels of the screen, and none goes further than two in a frame', f[1] == 0 and 0 < f[2] <= 2 and f[4] == 0, f)
t.check('a thousand copies a frame or so, no more, and the view drifts on all the while', 200 < f[0] < 1500 and f[3] > 40, f)
w = t.js(SWAY)
t.check('and nearly all of them sway', w[0] and w[1] > 150 and w[2] > .7 * w[1], w)
t.js("SETTINGS.fx = 'plain'; 0"); pl = t.pg.evaluate(FRAMES, 30); t.js("SETTINGS.fx = 'full'; SETTINGS.calm = true; 0"); ca = t.pg.evaluate(FRAMES, 60); t.js("SETTINGS.calm = false; 0")
t.check('EFFECTS: PLAIN draws each crown once; SCREEN MOTION: CALM keeps the view where it is', pl[0] <= t.js("HTF.L.length") and pl[0] < f[0] * .75 and ca[3] == 0, [f, pl, ca])
pc = t.js(PACE)
t.check('a machine that cannot keep up gets the plainer wood, and one that is only held to 30 frames a second keeps the whole of it', pc == [[False, False], [False, True], [True, True], [True, True]], pc)
q = t.b.new_context(viewport={'width': 1280, 'height': 720}).new_page(); q.goto(HEARTH_URL); q.wait_for_function(ON_TITLE, timeout=60000); p2 = q.evaluate(PAINT); q.close()
t.check('another start is another wood', p2[5] != p[5], [p[5], p2[5]])
t.shot('hearth_startpage.png')

# ---------------- the page ----------------
w = [q[0] for q in t.js(WORDS)]
t.check('the words on the page are its buttons, and nothing else', set(w) == {'EMBERWAKE', 'CONTINUE', 'NEW TOWN', 'YOUR TOWNS', 'JOIN A FRIEND', 'HOST A WORLD', 'CONTROLS'}, w)
tg = [q[0] for q in t.tags()]
t.check('and every way on from it is there', tg[0].startswith('btn:CONTINUE: DAY') and tg[1:] == ['btn:NEW TOWN', 'btn:YOUR TOWNS', 'btn:JOIN A FRIEND', 'btn:HOST A WORLD', 'btn:CONTROLS', 'btn:manual', 'btn:SETTINGS'], tg)
a = [q for q in t.tags() if q[0] == 'btn:YOUR TOWNS'][0]; c0 = dict(t.js(WORDS))['YOUR TOWNS']; t.pg.mouse.move(a[1], a[2]); t.js("render(1)"); c1 = dict(t.js(WORDS)); t.shot('hearth_startpage_pointer.png'); t.pg.mouse.move(2, 2); t.js("render(1)")
t.check('the word under the pointer is lit, and only that one', c1['YOUR TOWNS'] != c0 and c1['JOIN A FRIEND'] == dict(t.js(WORDS))['JOIN A FRIEND'], [c0, c1])
for name, key, want in [('CONTROLS', 'ctl', 'W A S D'), ('manual', 'man', 'Carry what you gather back to the fire.')]:
    t.press(name); w = [q[0] for q in t.js(WORDS)]; on = t.js("HCALM.%s" % key); t.key('Escape'); t.js("render(1)"); w2 = [q[0] for q in t.js(WORDS)]
    t.check('%s has the page to itself, and Escape brings the page back' % name, on == 1 and any(want in q for q in w) and 'NEW TOWN' not in w and not t.js("HCALM.%s" % key) and 'NEW TOWN' in w2 and t.js("G.state") == 'title', [on, w[:6], w2[:6]])
t.press('SETTINGS'); w = [q[0] for q in t.js(WORDS)]
t.check('the version stands at the foot of the settings', t.js("G.state") == 'settings' and 'version ' + t.js("GAME_VERSION") in w, w)
t.press('BACK'); pd = t.js(PASTED)
t.check('a town pasted in stands in the list as a town at once: its day, how far it is, its fire and its way', pd == [1, 12, 2, 3, 'nomad'], pd)

# ---------------- the sizes ----------------
sizes(t, N.DESKS + [(1280, 720), (1920, 1080)], False); t.resize(640, 900); t.js("render(1)"); t.shot('hearth_startpage_thin.png')
errs, bad = list(t.errs), t.bad; t.b.close(); t.pw.stop()
t = Town(size=(390, 844), phone=True, quests=False); t.errs += errs; t.bad += bad; to_title(t)
sizes(t, N.PHONES, True)
for size in [(390, 844), (844, 390)]:
    t.resize(*size); t.js(HOME); t.js(PAINT); t.pg.wait_for_timeout(900); t.look(); t.shot('hearth_startpage_%dx%d.png' % size)
t.tap('NEW TOWN'); nm = t.js("HITS.filter(h => h.tag === 'btn:FORGE WORLD').map(touchName)")
t.check('and WHICH? would call the button that makes the town by the word that is written on it', nm == ['BEGIN'], nm)
t.done()
