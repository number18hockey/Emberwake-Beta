# Beasts and the dead sound like voices (kept plain: no beeps). Checked here:
#   - every voice (the growl, the snarl, the roar and the howl; the moan, the groan and the wail of the dead), each played
#     into a quiet room (an offline audio context: nothing is heard): each makes a sound, and none is struck: each swells
#     in, with no loud first moment (as the two buzzing notes each had). A snarl is shorter than a growl, a roar longer; a
#     howl is one long cry, never two notes. And none but the howl is a clean note: its sound is spread across the pitches
#     like breath (how flat its spectrum is), at least twice as much as the two buzzing notes it took the place of (played
#     the same way, for the measure; their code is copied here, as it was). A howl is a pitched cry by nature: it is
#     checked as one long cry, and its sharpest peak is a hundredth of the old howl's at most
#   - a body that falls is a thud, with no note in it (no sharp peak in its spectrum, as a note has), and the old dying
#     sweep is never heard: it is traded for the thud
#   - a calm pack you walk up to: it growls as you come near, and snarls as it wakes and comes for you. No howl
#   - the dead at a sealed crypt: they moan as they come for you, and nothing roars
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'helpers'))
from hearth import Town
SOUND = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'helpers', 'sound.js'), encoding='utf-8').read()

t = Town()
t.js("HS.fire = 1; HS.fuel = 1; HBESTS.t = 1e12; HS.nextRaid = 1e12; HS.come = 1e12; HSITE.ambT = 1e15; G.clock = .4"); t.step(10)

# ---------------- every voice, played into a quiet room ----------------
# (each alone, as the game plays it, beside the two buzzing notes it took the place of, and measured: tests/helpers/sound.js)
VOICES = ['growl', 'snarl', 'roar', 'howl', 'moan', 'groan', 'wail']
OLD = {   # (the two buzzing notes, struck, that each voice took the place of: 01-core/1-core.js, 16-hearth/71-danger.js and 30-bestiary.js as they were)
    'growl': "() => { tone('sawtooth', 86, 64, .8, .08); noise(.8, .14, 240, 120, 1.4, 'lowpass'); tone('square', 58, 52, .6, .03, .1); }",
    'roar': "() => { tone('sawtooth', 70, 45, 1.1, .3); tone('sawtooth', 105, 62, 1.1, .2); noise(1.1, .28, 300, 120, .5); }",
    'howl': "() => { tone('sawtooth', 190, 420, .5, .12); tone('sawtooth', 420, 250, .9, .12, .45); }",
    'moan': "() => { tone('sine', 172, 118, 1.4, .09); tone('triangle', 230, 160, 1.2, .04, .2); noise(1.2, .05, 400, 200, 2, 'bandpass', .1); }",
    'wail': "() => { tone('sine', 660, 330, 1.2, .08); tone('sine', 990, 440, 1.0, .05, .2); noise(1.0, .05, 3000, 900, 2, 'highpass'); }",
    'die': "() => { tone('sawtooth', 220, 40, .9, .25); noise(.7, .2, 800, 100, .7); }"}
PLAY = [[k, "() => SFX['%s']()" % k] for k in VOICES] + [['fall', "() => SFX[hSfxSwap('die')]()"]] + [['old:' + k, f] for k, f in OLD.items()]
r = t.js('(%s)([%s])' % (SOUND, ', '.join('[%s, %s]' % (json.dumps(k), f) for k, f in PLAY)))
print('   (the old two-note sounds, measured the same way: %s)' % {k: r[k] for k in r if k.startswith('old:')}, flush=True)
for k in VOICES:
    v = r[k]
    t.check('%s: it plays without a fault, makes a sound, and swells in (its first 20 ms are quiet; its loudest comes after 50 ms)' % k, v['err'] is None and v['peak'] > .003 and v['first'] < .35 and v['at'] >= .05, v)
t.check('a growl lasts a good while, a snarl is shorter, a roar longer', r['growl']['long'] >= .6 and .3 <= r['snarl']['long'] < r['growl']['long'] < r['roar']['long'], [r[k]['long'] for k in ['snarl', 'growl', 'roar']])
t.check('a howl is one long cry, rising and falling: no gap in it, as between two notes', r['howl']['long'] >= 1.2 and r['howl']['gaps'] == 0, r['howl'])
t.check('the dead: a moan and a groan are long and unbroken; a wail too', all(r[k]['long'] >= .6 and r[k]['gaps'] == 0 for k in ['moan', 'groan', 'wail']), [[k, r[k]['long'], r[k]['gaps']] for k in ['moan', 'groan', 'wail']])
OLDOF = {'growl': 'growl', 'snarl': 'growl', 'roar': 'roar', 'moan': 'moan', 'groan': 'roar', 'wail': 'wail'}   # (the groan took the roar's place at the bone golem and the great ones)
t.check('none but the howl is a clean note: each is spread across the pitches like breath, at least twice as much as the two buzzing notes it took the place of',
        all(r[k]['flat'] >= 2 * r['old:' + OLDOF[k]]['flat'] for k in OLDOF), {k: [r[k]['flat'], r['old:' + OLDOF[k]]['flat']] for k in OLDOF})
t.check('a howl is a pitched cry, and still no clean note: its sharpest peak is a hundredth of the old howl\'s at most', r['howl']['sharp'] * 100 <= r['old:howl']['sharp'], [r['howl']['sharp'], r['old:howl']['sharp']])
t.check('a body that falls is a thud: short, with no note in it (its sharpest peak a third of the old dying sweep\'s at most, and that sweep is never heard now)',
        r['fall']['err'] is None and r['fall']['peak'] > .003 and r['fall']['long'] <= .4 and r['fall']['sharp'] * 3 <= r['old:die']['sharp'] and t.js("hSfxSwap('die')") == 'fall', [r['fall'], r['old:die']])

# ---------------- a pack, walked up to ----------------
# (a wolf den out in the country; the warden set down well off it, then within its growl (210 px), then at its wake
#  (118 px), each time looked at for a while, every sound asked for heard)
D = t.js("""(() => { const L = HC.sites.filter(s => s.kind === 'den' && hDenKind(s) === 'wolf' && !hLandOf(s).c); L.sort((a, b) => Math.abs(a.lv - 1) - Math.abs(b.lv - 1)); const s = L[0]; return s ? [s.id, hSiteParts(s).post[0], hSiteParts(s).post[1]] : null; })()""")
t.check('(a wolf den)', bool(D), D)
t.js("(() => { window.__snd = []; const os = sfx; sfx = function (k) { __snd.push(k); return os.apply(this, arguments); }; return 1; })()")
GO = """(([x, y, n]) => { const u = HU.cmd; u.x = u.px = x; u.y = u.py = y; HWD.reg = hRegAt(x, y).id; u.hp = u.maxhp; u.inv = 1e9; u.st = 'idle'; u.flee = 0; HWD.fall = 0; TOWN.camX = x; TOWN.camY = y; TOWN.snap = 1;
  for (let i = 0; i < n; i++) { tick(); render(1); } return 1; })"""
STATE = "(() => { const V = HSITE.live[%d], q = V && V.sq[0]; return q ? [q.wb.st, q.units.filter(hAlive).length, Math.round(Math.hypot(HU.cmd.x - q.cx, HU.cmd.y - q.cy)), __snd.splice(0)] : null; })()" % D[0]
t.js("(%s)([%f, %f, 60])" % (GO, D[1] - 360, D[2]))
far = t.js(STATE)
t.check('(the den is out, its pack calm, the warden well off it)', bool(far) and far[0] == 'calm' and far[1] >= 1, far)
t.js("(%s)([%f, %f, 60])" % (GO, D[1] - 175, D[2]))
near = t.js(STATE)
t.check('come within its growl: the pack growls, and stays where it is', near and near[0] == 'calm' and 'growl' in near[3] and 'howl' not in near[3], near)
t.js("(%s)([%f, %f, 4])" % (GO, D[1] - 60, D[2]))
woke = t.js("""(() => { let n = 0; const V = HSITE.live[%d], q = V.sq[0]; while (n < 600 && q.wb.st === 'calm') { tick(); render(1); n++; } for (let i = 0; i < 20; i++) { tick(); render(1); } return [n, q.wb.st, __snd.splice(0)]; })()""" % D[0])
t.check('come within its wake: it snarls as it comes for you, and nothing howls', woke[0] < 600 and woke[1] != 'calm' and 'snarl' in woke[2] and 'howl' not in woke[2], woke)
t.js("(() => { for (const V of Object.values(HSITE.live)) for (const q of V.sq || []) for (const u of q.units) u.gone = true; return 1; })()")

# ---------------- the dead, at a sealed crypt ----------------
# (the warden set down 400 px off a crypt nobody has beaten: its dead come up at its door; then on its ground (near the
#  town its dead keep to it: 94-threats.js hRingSpare), off any quiet road, and looked at until they come. Each run has a
#  country of its own: the first crypt that has such ground by it is the one)
C = t.js("""(() => { const W = HS.witch, spots = [[0, 55], [45, 40], [-45, 40], [55, 10], [-55, 10]]; for (const r of [50, 58]) for (let a = 0; a < 12; a++) spots.push([Math.round(Math.cos(a * .5236) * r), Math.round(Math.sin(a * .5236) * r)]);
  let first = null; for (const p of (HC.wild || []).filter(p => p.k === 'crypt' && !W.wday[p.id])) { const sp = hWildParts(p).spot, at = spots.map(([dx, dy]) => [p.x + dx, p.y + dy]).find(([x, y]) => !hWayQuietAt(x, y)); if (at) return [p.id, sp[0], sp[1], at]; if (!first) first = [p.id, sp[0], sp[1], null]; }
  return first; })()""")
t.check('(a sealed crypt, and ground by it off the quiet roads)', bool(C) and bool(C[3]), C)
t.js("(%s)([%f, %f, 90])" % (GO, C[1], C[2] + 400))
up = t.js("(() => { const V = HWILD.live[%s]; return V ? [V.units.filter(hAlive).length, [...new Set(V.units.map(u => u.pk))], __snd.splice(0)] : null; })()" % repr(C[0]))
t.check('(its dead are up at its door)', bool(up) and up[0] >= 3 and 'husk' in up[1], up)
CAME = """(([x, y]) => { const u = HU.cmd, V = HWILD.live[%s], q = V.units[0].sq; u.x = u.px = x; u.y = u.py = y; HWD.reg = hRegAt(x, y).id; u.hp = u.maxhp; u.inv = 1e9; TOWN.camX = x; TOWN.camY = y; TOWN.snap = 1;
  let n = 0; while (n < 400 && q.ord !== 'charge') { u.x = u.px = x; u.y = u.py = y; tick(); render(1); n++; } for (let i = 0; i < 20; i++) { tick(); render(1); } return [n, q.ord, __snd.splice(0)]; })""" % repr(C[0])
came = t.js("(%s)([%f, %f])" % (CAME, C[3][0], C[3][1]))
t.check('come within their wake: the dead moan as they come for you, and nothing roars', came[0] < 400 and came[1] == 'charge' and 'moan' in came[2] and 'roar' not in came[2], came)
t.done()
