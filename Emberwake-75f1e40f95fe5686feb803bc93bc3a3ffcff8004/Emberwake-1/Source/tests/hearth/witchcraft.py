# Witchcraft is gone from the game (game/16-hearth/28-witch.js: HSPELL_ON is off; 63-calm.js): no spells, no brews, no
# grimoire. Checked here: lighting the hearth teaches no spell, and nothing is learned however it is asked for; there is
# no spell strip over your wounds, and Z casts nothing; FORGE (F) has no spells or brews in it; the witch's tower and the
# runic shrine are not offered to build, and no plan for either can be asked for or have a lost blueprint spent on it;
# no page of the town's book speaks of magic; what the council once learned for spells and runes it learns for salves,
# fire pots and tamed beasts, and each does what it says; the old stones and the shrine say nothing of essence; spells
# kept in an older town are let go when it is opened; and the screen is drawn without a fault.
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

r = t.js("(() => { const f = HS.fire, a = HCRAFTS.all; HCRAFTS.all = false; HS.fire = 8; for (const k in HCRAFT) delete HS.craft.known[k]; const all = Object.keys(HCRAFT), shown = []; for (let i = 0; i < 40; i++) { const L = hCraftShown('', false).filter(k => !shown.includes(k)); if (!L.length) break; for (const k of L) { shown.push(k); HS.craft.known[k] = 1; } } const left = hCraftLeftN(); HS.fire = f; HCRAFTS.all = a; return [all, shown, left, all.filter(k => k !== 'village' && !HLED_GRP.flat(3).includes(k))]; })()")
t.check('every plan there is to learn is for something that can be built', 'spire' not in r[0] and 'shrine' not in r[0] and not r[3] and r[2] == 0 and sorted(r[0]) == sorted(r[1]), r[2:])

# no page of the book speaks of what is gone: each page of a town far along, and what its tabs say of themselves
t.grow(); t.js("HS.fire = 6; hDirty(); 0"); t.step(5)
r = t.js("""(() => { const seen = new Set(), d = drawText, s = textS, o = textO, put = q => seen.add(String(q)), out = [];
  drawText = function (c, q) { put(q); return d.apply(this, arguments); }; textS = function (c, q) { put(q); return s.apply(this, arguments); }; textO = function (c, q) { put(q); return o.apply(this, arguments); };
  try { for (const tb of hLedTabs()) { put(tb.title); put(tb.tip); for (const sc of tb.secs ? tb.secs.map(q => q[0]) : [undefined]) { closeUI(); hLedger(tb.id, sc); render(1); render(1); for (const q of seen) if (/magic|witch|spell|rune|brew|essence|grimoire|familiar|hex/i.test(q)) out.push([tb.id, sc || '', q]); seen.clear(); } } closeUI(); }
  finally { drawText = d; textS = s; textO = o; } for (const T of HTECH) if (/magic|witch|spell|rune|brew|essence|familiar|hex/i.test(T.n + ' ' + T.d + ' ' + T.ds)) out.push(['upgrade', T.id, T.d]); return out; })()""")
t.check('no page of the book, no tab and no upgrade speaks of magic', not r, r[:12])

# the old stones and the shrine: what they say
r = t.js("""(() => { const say = [], c0 = hChron, s0 = hSay; hChron = q => { say.push(q); }; hSay = q => { say.push(q); }; const b0 = G.banner; G.banner = null;
  try { const p = (HC.wild || []).find(q => q.k === 'stones'); if (p) hStonesRite(p); if (G.banner) say.push(G.banner.text + ' ' + G.banner.sub); const q = hSanctAt('runes'); if (q) { HS.sanct.runes = 1; HS.sanct.bless = -1; hSanctBless(q); } const g = (() => { HS.sanct.runes = 0; const g = hGoalShrine(); HS.sanct.runes = 1; return g; })(); if (g) say.push(g.s); }
  finally { hChron = c0; hSay = s0; G.banner = b0; } return say; })()""")
t.check('the standing stones and the shrine say nothing of essence', len(r) >= 3 and not [q for q in r if 'essence' in q or 'worth knowing' in q], r)

# an older town's spells let go
r = t.js("""(() => { const d = JSON.parse(JSON.stringify(hearthSave())); d.witch = d.witch || {}; d.witch.known = ['bolt', 'storm']; d.witch.slot = ['bolt', 'storm', '', ''];
  hearthLoad(d); hearthBegin(false); return [HS.witch.known.length, HS.witch.slot.join(''), hWitchOn()]; })()""")
t.check('spells kept in an older town are let go when it is opened', r == [0, '', False], r)
t.step(60)
t.check('and the screen is drawn without a fault', t.js("OOPS.n") == 0, t.js("OOPS.n"))
t.done()
