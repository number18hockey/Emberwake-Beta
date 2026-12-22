# Witchcraft is gone from the game (game/16-hearth/28-witch.js: HSPELL_ON is off; 63-calm.js): no spells, no brews, no
# grimoire. Checked here: lighting the hearth teaches no spell, and nothing is learned however it is asked for; there is
# no spell strip over your wounds, and Z casts nothing; FORGE (F) has no spells or brews in it; the witch's tower and the
# runic shrine are not offered to build; spells kept in an older town are let go when it is opened; and the screen is
# drawn without a fault.
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

t = Town()
r = t.js("[hWitchOn(), hGrimAny(), HS.witch.known.length]")
t.check('a cold hearth: no spell known, no grimoire', r == [False, False, 0], r)

# lit: no ember bolt taught, nor any spell asked for
t.js("(() => { HS.fire = 1; HS.fuel = 1; Object.assign(HS.stock, { wood: 200, ember: 50 }); })()"); t.step(30)
r = t.js("[hLearn('bolt', 'a test'), hLearn('storm', 'a test', true), HS.witch.known.length, HS.witch.slot.join(''), hWitchOn(), hGrimAny()]")
t.check('lit, the hearth teaches no spell, and none can be learned', r == [False, False, 0, '', False, False], r)

# no strip over the wounds, and Z does nothing
t.js("render(1); render(1)")
tags = [q[0] for q in t.tags()]
t.check('no spell strip over your wounds', not any(k.startswith('btn:spell') or k.startswith('btn:slot') for k in tags), [k for k in tags if 'spell' in k or 'slot' in k])
ess = t.js("HS.witch.ess")
t.key('KeyZ'); t.step(10)
t.check('Z casts nothing', t.js("HS.witch.ess") == ess and t.js("HU.list.filter(u => u.proj === 'bolt' || u.spell).length") == 0, t.js("HS.witch.ess"))

# the forge: no spells or brews in it
t.key('KeyF'); t.step(2); t.js("render(1); render(1)")
tags = [q[0] for q in t.tags()]
t.check('FORGE (F) has no spells or brews in it', t.js("UI.open") == 'town' and not any(('spells' in k or 'brews' in k or 'grim' in k) for k in tags), [t.js("[UI.open, HLED.tab]"), [k for k in tags if 'spell' in k or 'brew' in k or 'grim' in k]])
t.shot('hearth_nowitch_forge.png')
t.js("closeUI()")

# not offered to build
r = t.js("(() => { const L = HLED_GRP.flat(3); return [L.includes('spire'), L.includes('shrine'), hWhyNot('5n', 'spire')]; })()")
t.check("the witch's tower and the runic shrine are not offered to build", not r[0] and not r[1] and r[2] != '', r)

# an older town's spells let go
r = t.js("""(() => { const d = JSON.parse(JSON.stringify(hearthSave())); d.witch = d.witch || {}; d.witch.known = ['bolt', 'storm']; d.witch.slot = ['bolt', 'storm', '', ''];
  hearthLoad(d); hearthBegin(false); return [HS.witch.known.length, HS.witch.slot.join(''), hWitchOn()]; })()""")
t.check('spells kept in an older town are let go when it is opened', r == [0, '', False], r)
t.step(60)
t.check('and the screen is drawn without a fault', t.js("OOPS.n") == 0, t.js("OOPS.n"))
t.done()
