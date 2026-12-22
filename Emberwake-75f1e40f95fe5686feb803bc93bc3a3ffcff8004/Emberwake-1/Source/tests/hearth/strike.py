# Fights sound like fights, and horns like horns (kept plain: no beeps). Each sound is played as the game asks for it
# (through the Hearth's trades, 16-hearth/63-calm.js), alone, into a quiet room (an offline audio context: nothing is
# heard), and measured beside the one it took the place of (their code is copied here, as it was): tests/helpers/sound.js.
# Checked here:
#   - a blow that lands (light, hard or a finishing one), a heavy blow swung, a dull one (an arrow in a shield, a ram at a
#     gate), an axe in wood, a fire pot bursting, ice breaking: each a knock or a rush of air with no note in it: nothing
#     in it plays a note (no oscillator), and its sharpest peak is half the old one's at most (each had a note sliding
#     down under it)
#   - steel on steel (a blow on a shield, a guard broken, a parry) and a hammer on an anvil: each rings as steel does, at
#     pitches no one note has (none of its four strongest pitches is within an eighth of a whole number of times the
#     lowest, where the old clang's were whole numbers of times it, as a note's are), with nothing buzzing in it (sine
#     waves only: the old clang was a square wave)
#   - a horn, ours and the dead's: blown, never struck: it swells in (its first 20 ms quiet, its loudest after 50 ms),
#     holds a good while with no gap, and its pitch wanders as a breath does (its sharpest peak a twentieth of the old
#     one's at most: a clean buzzing note's is sharp). One buzz each, as one pair of lips: no square wave
#   - a dog barks twice (a gap between), breathy (its spectrum twice as flat as the old square-wave bark's at least)
#   - the war drum: two beats with no note in them; one of yours going down: a body's fall, with no little tune
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'helpers'))
from hearth import Town
SOUND = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'helpers', 'sound.js'), encoding='utf-8').read()

t = Town()
t.js("HS.fire = 1; HS.fuel = 1; HBESTS.t = 1e12; HS.nextRaid = 1e12; HS.come = 1e12; HSITE.ambT = 1e15; G.clock = .4"); t.step(10)

OLD = {   # (as they were: 01-core/1-core.js, the horn 16-hearth/6-army.js, the dead's horn 30-bestiary.js, the bark 56-livestock.js, the war drum 28-witch.js, the call for one of yours down 80-wounds.js)
    'hit': "() => { noise(.07, .38, 2600, 700, .8); tone('triangle', 170, 55, .11, .32); }",
    'thud': "() => { noise(.1, .32, 520, 140, .9); tone('sine', 95, 48, .12, .22); }",
    'heavy': "() => { noise(.24, .3, 1000, 180, 1); tone('sine', 110, 60, .2, .12); }",
    'chop': "() => { noise(.07, .34, 1400, 500, 1); tone('triangle', 260, 140, .08, .12); }",
    'boom': "() => { tone('sine', 90, 28, .5, .5); noise(.4, .5, 500, 60, .6, 'lowpass'); }",
    'shatter': "() => { noise(.32, .3, 6500, 2500, 2, 'highpass'); tone('triangle', 2200, 3300, .2, .07); tone('triangle', 1650, 2900, .26, .05, .06); }",
    'clang': "() => { tone('square', 640, 610, .26, .09); tone('sine', 1280, 1210, .45, .1); noise(.06, .3, 4200, 2200, 2, 'highpass'); }",
    'horn': "() => { tone('sawtooth', 147, 196, .5, .07); tone('sawtooth', 196, 262, .8, .06, .22); }",
    'choirhorn': "() => { tone('sawtooth', 147, 140, 1.1, .16); tone('sawtooth', 220, 210, 1.1, .1, .05); noise(1.1, .06, 400, 300, 1, 'lowpass'); }",
    'bark': "() => { tone('square', 520, 300, .07, .05); noise(.08, .12, 900, 500, 1.5); tone('square', 470, 270, .07, .045, .14); noise(.08, .1, 900, 500, 1.5, 'bandpass', .14); }",
    'wardrum': "() => { tone('sine', 82, 46, .28, .32); noise(.16, .2, 260, 90, .8, 'lowpass'); tone('sine', 82, 46, .28, .26, .3); noise(.16, .16, 260, 90, .8, 'lowpass', .3); }",
    'downed': "() => { noise(.14, .26, 240, 70, 1, 'lowpass'); tone('triangle', 784, 523, .16, .09, .04); tone('triangle', 784, 523, .16, .08, .28); }"}
# what the game asks for, and the old sound it played for it (a hard blow and a finishing one played the light blow's)
BLOWS = {'hit': 'hit', 'hit2': 'hit', 'crit': 'hit', 'heavy': 'heavy', 'thud': 'thud', 'chop': 'chop', 'boom': 'boom', 'shatter': 'shatter'}
STEEL = ['clang', 'perfect', 'reflect', 'anvil']   # (a parry, a blow turned and an anvil all played the clang)
HORNS = ['horn', 'choirhorn']
ASK = list(BLOWS) + STEEL + HORNS + ['bark', 'wardrum', 'downed']
PLAY = [[k, "() => SFX[hSfxSwap('%s')]()" % k] for k in ASK] + [['old:' + k, f] for k, f in OLD.items()]
r = t.js('(%s)([%s])' % (SOUND, ', '.join('[%s, %s]' % (json.dumps(k), f) for k, f in PLAY)))
print('   (the old sounds, measured the same way: %s)' % {k: r[k] for k in r if k.startswith('old:')}, flush=True)
SWAP = t.js("(%s).map(k => [k, hSfxSwap(k)])" % json.dumps(ASK))
print('   (what each is played as: %s)' % SWAP, flush=True)
for k in ASK:
    t.check('%s: it plays without a fault, and makes a sound' % k, r[k]['err'] is None and r[k]['peak'] > .01, r[k])

# ---------------- blows ----------------
for k, o in BLOWS.items():
    v, w = r[k], r['old:' + o]
    t.check('%s: a knock or a rush of air, with no note in it (nothing plays one; its sharpest peak half the old one\'s at most)' % k, v['osc'] == [] and v['sharp5'] * 2 <= w['sharp5'] and w['osc'] != [], [v['osc'], v['sharp5'], w['osc'], w['sharp5']])
t.check('a blow is short, and a fire pot longer', all(r[k]['long'] <= .3 for k in ['hit', 'hit2', 'crit', 'thud', 'chop']) and r['boom']['long'] <= 1.2, {k: r[k]['long'] for k in BLOWS})

# ---------------- steel ----------------
def offs(p): return [round(abs(f / p[0] - round(f / p[0])), 3) for f in p[1:]]
t.check('(the measure tells a note from a ring: the old clang\'s strongest pitches are whole numbers of times its lowest, as a note\'s are)', len(r['old:clang']['pitches']) == 4 and all(o < .05 for o in offs(r['old:clang']['pitches'])), [r['old:clang']['pitches'], offs(r['old:clang']['pitches'])])
for k in STEEL:
    v = r[k]
    t.check('%s: it rings as steel does, at pitches no one note has, and nothing in it buzzes (sine waves only)' % k, len(v['pitches']) == 4 and all(o >= .12 for o in offs(v['pitches'])) and v['osc'] and set(v['osc']) == {'sine'} and .1 <= v['long'] <= 1.2, [v['pitches'], offs(v['pitches']), v['osc'], v['long']])

# ---------------- horns ----------------
for k in HORNS:
    v, w = r[k], r['old:' + k]
    t.check('%s: blown, never struck: it swells in, holds a good while with no gap, and wanders as a breath does (its sharpest peak a twentieth of the old one\'s at most), one buzz and no square wave' % k,
            v['first'] < .35 and v['at'] >= .05 and v['long'] >= 1 and v['gaps'] == 0 and v['sharp'] * 20 <= w['sharp'] and v['osc'] == ['sawtooth'], [v, w['sharp']])

# ---------------- a dog, a drum, and one of yours down ----------------
v, w = r['bark'], r['old:bark']
t.check('a dog barks twice, breathy (its spectrum twice as flat as the old bark\'s at least), with no square wave', v['osc'] == ['sawtooth', 'sawtooth'] and v['gaps'] >= 1 and v['long'] <= .6 and v['flat'] >= 2 * w['flat'], [v, w['flat']])
v, w = r['wardrum'], r['old:wardrum']
t.check('the war drum: two beats, with no note in them', v['osc'] == [] and v['gaps'] >= 1 and v['sharp5'] * 2 <= w['sharp5'], [v, w['sharp5']])
t.check('one of yours going down: a body\'s fall, with no little tune', r['downed']['osc'] == [] and r['downed']['long'] <= .4, [r['downed'], r['old:downed']['osc']])
t.done()
