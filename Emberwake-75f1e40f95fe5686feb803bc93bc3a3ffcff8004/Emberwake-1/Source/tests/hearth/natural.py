# Every sound the game makes is natural: nothing is ever played as a note (kept plain: no beeps, no buzzing, no little
# tunes). Each is played as the game asks for it (through the Hearth's trades, 16-hearth/63-calm.js), alone, into a quiet
# room (an offline audio context: nothing is heard) and measured (tests/helpers/sound.js), and what it starts is watched
# (tone(), noise(), hCry()). Checked here:
#   - every sound in the game's table (SFX), as it is played (one traded for silence is passed over):
#       * it plays without a fault, and is heard
#       * nothing in it buzzes or sweeps: a tone is only ever a pure one (sine) that does not slide (it ends within 3% of
#         where it starts); never a square, a triangle or a sawtooth wave
#       * one with tones in it rings as a struck thing does (01-core/1-core.js strikeRing): three of them at least, not
#         all whole numbers of times the lowest (a note's are: one here is an eighth off a whole number at least), and
#         something strikes it (a noise)
#       * any other oscillator in it is a voice's throat, one to each voice (16-hearth/71-danger.js hCry)
#   - every sound the game asks for by name is in the table (one asked for under another name would never be heard)
#   - a whistle (96-souls.js): breath alone, no oscillator in it; heard, swelling in. Breath is by chance a little different
#     each time it is blown: five are, and the middle one judged
#   - those made new for this (the old ones' loudest, measured the same way, kept here: OLD_PEAK): each about as loud as
#     the one it took the place of (from half to twice); the drum louder than it was (it could hardly be heard); the
#     heart's beat and thunder far off heard (theirs were mostly below what a small speaker plays)
#   - the sounds made outside the table:
#       * a beat kept, and the singing stones (06-combat/6-tempo.js beatNote): a stone or a bar of wood struck, ringing
#         as above, at the step's pitch (its lowest, within 3%), higher with each step
#       * the heart's beat when you are badly hurt (08-creatures/9-danger.js), a far world's clock (03-world/
#         15-far-worlds.js farClick), and a far world's drone (01-core droneSet): no oscillator in them, and heard
#       * glass in a far world (farGlass): struck glass, ringing as above
#       * birds and crickets (16-hearth/67-nature.js): sung, never beeped: pure (sine only) and swelling in (from a tenth
#         of its loudest to half takes 5 ms at least, where a beeped note is there at once)
import os, re, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'helpers'))
from hearth import Town
SOUND = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'helpers', 'sound.js'), encoding='utf-8').read()

t = Town()
t.js("HS.fire = 1; HS.fuel = 1; HBESTS.t = 1e12; HS.nextRaid = 1e12; HS.come = 1e12; HSITE.ambT = 1e15; G.clock = .4"); t.step(10)

# the old ones' loudest (as they were, measured the same way: a beat kept is the stone's note at the lowest step)
OLD_PEAK = {'bell': .116, 'bellhi': .0685, 'ting': .0677, 'thunder': .3285, 'cannon': .2963, 'hurt': .1191, 'kill': .1232, 'crack': .0994,
            'craft': .0518, 'place': .0518, 'clink': .0249, 'toss': .0127, 'frost': .0841, 'beat': .0154, 'tok': .0596, 'drumfire': .095,
            'rim': .0332, 'shakeoff': .0271, 'rush': .0604, 'clash': .1531, 'broken': .1689, 'caught': .0424, 'ablaze': .0709,
            'crescendo': .2653, 'note0': .0543, 'note5c': .0567, 'click': .0067, 'glass': .0084, 'bird0': .0109, 'bird1': .0126,
            'bird2': .0047, 'cricket': .0037, 'drum': .0169}
OUT = {'note0': "() => beatNote(0, false)", 'note2': "() => beatNote(2, false)", 'note4': "() => beatNote(4, false)", 'note5c': "() => beatNote(5, true)",
       'heart': "() => heartThump()", 'click': "() => farClick()", 'glass': "() => farGlass(1)",
       'drone': "() => { DRONE = null; droneSet(55, 82.4, 'triangle', .05); }", 'drone5': "() => { DRONE = null; droneSet(110, 165, 'square', .05); }",
       'bird0': "() => hBirdCall(.2, 3000, .017)", 'bird1': "() => hBirdCall(.5, 3000, .017)", 'bird2': "() => hBirdCall(.9, 3000, .017)", 'cricket': "() => hCricket(4500, 3)"}
OUT.update({'whistle%d' % i: "() => SFX.whistle()" for i in range(1, 5)})

t.js("""window.__C = {}; window.__k0 = [tone, noise, hCry, DRONE];
tone = function (type, f0, f1) { if (__C.cur) __C.cur.tone.push([type, f0, f1]); return __k0[0].apply(this, arguments); };
noise = function () { if (__C.cur) __C.cur.noise++; return __k0[1].apply(this, arguments); };
hCry = function () { if (__C.cur) __C.cur.cry++; return __k0[2].apply(this, arguments); }; 0""")
NAMES = t.js("Object.keys(SFX).filter(k => hSfxSwap(k))")
print('   (passed over, traded for silence: %s)' % t.js("Object.keys(SFX).filter(k => !hSfxSwap(k))"), flush=True)
def play(k, f): return '[%s, () => { __C.cur = __C[%s] = {tone: [], noise: 0, cry: 0}; (%s)(); }]' % (json.dumps(k), json.dumps(k), f)
PLAY = [play(k, "() => SFX[hSfxSwap(%s)]()" % json.dumps(k)) for k in NAMES] + [play(k, f) for k, f in OUT.items()]
try:
    r = t.js('(%s)([%s])' % (SOUND, ', '.join(PLAY)))
    C = t.js('__C')
finally:
    t.js('tone = __k0[0]; noise = __k0[1]; hCry = __k0[2]; DRONE = __k0[3]; __C.cur = null; 0')

def ring(c):   # (what its tones say: '' a ring, or what is wrong)
    fs = sorted(set(round(x[1], 1) for x in c['tone']))
    if not fs: return ''
    off = max(abs(f / fs[0] - round(f / fs[0])) for f in fs)
    return '' if len(fs) >= 3 and off >= .12 and c['noise'] else 'not a ring: %s off %.2f, struck %s' % (fs, off, bool(c['noise']))

# ---------------- every sound in the table ----------------
bad = {k: [r[k]['err'], r[k]['peak']] for k in NAMES if r[k]['err'] or r[k]['peak'] <= .001}
t.check('every sound in the game plays without a fault, and is heard (%d of them)' % len(NAMES), not bad, bad)
bad = {k: [x for x in C[k]['tone'] if x[0] != 'sine' or abs(x[2] / x[1] - 1) > .03][:3] for k in NAMES}
bad = {k: v for k, v in bad.items() if v}
t.check('nothing in any of them buzzes or sweeps: every tone a pure one that does not slide', not bad, bad)
bad = {k: ring(C[k]) for k in NAMES if ring(C[k])}
t.check('each with tones in it rings as a struck thing does: three or more, not all whole numbers of times the lowest, and struck', not bad, bad)
bad = {k: [r[k]['osc'], len(C[k]['tone']), C[k]['cry']] for k in NAMES if sorted(r[k]['osc']) != sorted(['sine'] * len(C[k]['tone']) + ['sawtooth'] * C[k]['cry'])}
t.check('any other oscillator in them is a voice\'s throat, one to each voice', not bad, bad)
print('   (those with tones, and those with voices: %s; %s)' % (sorted(k for k in NAMES if C[k]['tone']), sorted(k for k in NAMES if C[k]['cry'])), flush=True)

# ---------------- every sound the game asks for is there ----------------
# (by its name in the source. Asked for under a name that is not in the table, nothing is heard and nothing says so)
SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'game')
ASK = {}
for root, _, files in os.walk(SRC):
    for fn in sorted(files):
        if not fn.endswith('.js'): continue
        s = open(os.path.join(root, fn), encoding='utf-8').read()
        for m in re.finditer(r'\bsfx(?:Far)?\(', s):
            i, d, q = m.end(), 0, ''   # (its first argument: to the comma or the bracket that ends it)
            while i < len(s) and (q or d or s[i] not in ',)'):
                ch = s[i]
                if q: q = '' if ch == q else q
                elif ch in "'\"`": q = ch
                elif ch in '([{': d += 1
                elif ch in ')]}': d -= 1
                i += 1
            a = re.sub(r"(?:[!=]==?\s*'[^']*'|\.includes\('[^']*'\)|\['[^']*'\]|'[^']*'\s*(?:[!=]==?|\+|in\b))", ' ', s[m.end():i])   # (a word compared with, or the first part of a name put together, is no name)
            for n in re.findall(r"'([^']+)'", a): ASK.setdefault(n, set()).add(fn)
SWAP = t.js('HSFX_SWAP'); HAVE = set(t.js('Object.keys(SFX)'))
bad = {n: sorted(f) for n, f in ASK.items() if n not in HAVE and not (n in SWAP and (SWAP[n] == '' or SWAP[n] in HAVE))}
t.check('every sound the game asks for by name is there (%d names)' % len(ASK), len(ASK) > 60 and not bad, bad)
bad = {n: k for n, k in SWAP.items() if k and k not in HAVE}
t.check('and so is every one that another is traded for', not bad, bad)

# ---------------- a whistle ----------------
W = [r[k] for k in ['whistle', 'whistle1', 'whistle2', 'whistle3', 'whistle4']]
w = {k: sorted(x[k] for x in W)[2] for k in ['peak', 'rise', 'long']}
t.check('a whistle is breath through the lips: no oscillator in it, three rushes of air at least, heard, and swelling in', all(x['osc'] == [] for x in W) and C['whistle']['noise'] >= 3 and .008 <= w['peak'] <= .08 and w['rise'] >= .005 and .3 <= w['long'] <= .8,
        [w, [[x['peak'], x['rise'], x['long']] for x in W]])

# ---------------- as loud as they were ----------------
ratio = {k: round(r[k]['peak'] / p, 2) for k, p in OLD_PEAK.items() if k != 'drum'}
t.check('each made new is about as loud as the one it took the place of (from half to twice)', all(.5 <= v <= 2 for v in ratio.values()), ratio)
t.check('the drum is louder than it was (twice at least), and the heart\'s beat and thunder far off are heard', r['drum']['peak'] >= 2 * OLD_PEAK['drum'] and r['heart']['peak'] >= .02 and r['thunderFar']['peak'] >= .02,
        [r['drum']['peak'], r['heart']['peak'], r['thunderFar']['peak']])

# ---------------- outside the table ----------------
NOTE = t.js('NOTE')
low = {k: r[k]['pitches'][0] if r[k]['pitches'] else 0 for k in ['note0', 'note2', 'note4', 'note5c']}
want = {'note0': NOTE[0], 'note2': NOTE[2], 'note4': NOTE[4], 'note5c': NOTE[5]}
t.check('a beat kept and the singing stones: a stone or a bar of wood struck, ringing, at the step\'s pitch and higher with each step',
        all(not ring(C[k]) and C[k]['tone'] and abs(low[k] / want[k] - 1) <= .03 for k in low) and low['note0'] < low['note2'] < low['note4'] < low['note5c'], [low, want, {k: ring(C[k]) for k in low}])
t.check('the heart\'s beat, a far world\'s clock and its drone: no oscillator in them, and heard', all(r[k]['osc'] == [] and r[k]['peak'] > .002 and not r[k]['err'] for k in ['heart', 'click', 'drone', 'drone5']),
        {k: [r[k]['osc'], r[k]['peak'], r[k]['err']] for k in ['heart', 'click', 'drone', 'drone5']})
t.check('glass in a far world: struck glass, ringing', not ring(C['glass']) and bool(C['glass']['tone']) and r['glass']['peak'] > .002, [C['glass'], r['glass']])
birds = ['bird0', 'bird1', 'bird2', 'cricket']
t.check('birds and crickets: sung, never beeped (pure, and swelling in: 5 ms at least from a tenth of their loudest to half)', all(r[k]['osc'] and set(r[k]['osc']) == {'sine'} and r[k]['rise'] >= .005 and r[k]['peak'] > .002 for k in birds),
        {k: [r[k]['osc'][:3], r[k]['rise'], r[k]['peak']] for k in birds})
t.done()
