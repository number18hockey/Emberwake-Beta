# Magic and lore, surfaced (brief 6.13): the map's WHAT FOLK SAY sends you to the runic shrine; kneeling there gives a
# rune, and FORGE (on the dock, and its tab) wears a gold pip that says where the rune is used next, until RUNES has
# been looked at (or, once there is a forge and what the rune takes, until it is cut). A spell found with no slot free
# does the same until SPELLS is looked at. BREWS names each thing a brew takes and says where what is lacking is found;
# the satchel and the tips say where each thing is found. What was looked at is kept with the town.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town, WALK

# (every word drawn in the next two pictures, and where: [words, x, y])
DRAWN = """(() => { if (!window.__dt) { window.__dt = drawText; window.__ts = textS;
  drawText = function (c, s, x, y, ...a) { if (window.__on) window.__got.push([String(s), x, y]); return window.__dt.call(this, c, s, x, y, ...a); };
  textS = function (c, s, x, y, ...a) { if (window.__on) window.__got.push([String(s), x, y]); return window.__ts.call(this, c, s, x, y, ...a); }; }
  window.__got = []; window.__on = 1; render(1); render(1); window.__on = 0; return window.__got; })()"""
PAGE = "(([x, y]) => { const r = cv.getBoundingClientRect(), k = r.width / cv.width; return [r.left + x * VS.ui * k, r.top + y * VS.ui * k]; })(%s)"
TIP = "(() => { render(1); return (TOWN.tip || []).map(l => String(l[0])); })()"


def at(t, name):
    q = [q for q in t.tags() if q[0] == name]
    return q[-1] if q else None


def hover_page(t, x, y):
    t.pg.mouse.move(x, y)
    return t.js(TIP)


def hover(t, ux, uy):
    p = t.js(PAGE % json.dumps([ux, uy]))
    return hover_page(t, p[0], p[1])


def press(t, name):
    b = at(t, name)
    if b:
        t.click(b[1], b[2]); t.step(1); t.look()
    return bool(b)


t = Town()
t.grow()
t.js("window.hSitesTick = () => {}; window.hWayTick = () => {}; window.hWildTick = () => {}; 0")   # (a quiet country)
t.step(60)

# ---- the map points at the runic shrine ----
t.key('KeyM'); t.step(2)
ru = t.js("hRumours(HMAPC().rumours).map(r => [r.n, r.says.map(s => s[1])])")
shrine = [r for r in ru if r[0] == 'the runic shrine']
t.check("the map's WHAT FOLK SAY names the runic shrine: a rune is cut into its stone, near the hearth", bool(shrine) and "shrine's stone" in shrine[0][1][0], ru)
t.key('KeyM'); t.step(2)

# ---- walk there and kneel (E, held) ----
p = t.js("(() => { const q = hSanctAt('runes'); return [q.x, q.y]; })()")
w = t.js("(" + WALK + ")([%d, %d, 4000])" % (p[0], p[1] + 6))
t.pg.keyboard.down('KeyE'); t.step(90); t.pg.keyboard.up('KeyE'); t.step(5)
k = t.js("HS.witch.runes[0] || ''")
t.check('kneeling at the runic shrine gives a rune', bool(k) and t.js("!!HS.sanct.runes"), [w, k])
t.js("(() => { G.banner = null; G.bannerQ = []; return 0; })()"); t.step(2)
t.check('and the map no longer sends you there', not any(r[0] == 'the runic shrine' for r in t.js("hRumours(HMAPC().rumours).map(r => [r.n])")), t.js("hRumours(3).map(r => r.n)"))

# ---- FORGE wears a gold pip, and says where the rune is used next ----
t.look()
d = t.js("(() => { const q = hDockItems().find(q => q.id === 'forge'); return q ? {hint: !!q.hint, say: q.say} : null; })()")
t.check('FORGE on the dock wears a gold pip, with what waits there', bool(d) and d['hint'] and d['say'].startswith('the rune ' + t.js("HRUNE['%s'].n" % k) + ' waits'), d)
b = at(t, 'btn:dock forge')
tip = hover_page(t, b[1], b[2]) if b else []
t.check("its tip: the rune waits, and the town needs a bloomery to cut it", any('waits' in l for l in tip) and 'bloomery' in ' '.join(tip), tip)

t.key('KeyF'); t.step(2); t.look()
o = t.js("[UI.open, HLED.tab, hRuneWaits()]")
t.check('F opens FORGE & MAGIC, and the rune still waits there', o[1] == 'forge' and o[2] == k, o)
t.check('a look at RUNES marks it seen; with no forge to cut it at, the pip goes', press(t, 'btn:sec runes') and t.js("HS.witch.told['rs%s']" % k) == 1 and t.js("hForgeWaits()") == '' and not t.js("hLedHint('forge')"), t.js("[HS.witch.told, hForgeWaits()]"))
t.shot('hearth_lore_runes.png')

# the CUT button's tip (no forge yet: the button is greyed, its tip still there) says where each thing the rune takes is found
c = t.js("(() => { const R = HRUNE['%s']; return Object.keys(R.c).map(r => HREAG[r].n.toLowerCase() + ': ' + HREAG[r].at); })()" % k)
g = t.js(DRAWN)
cut = next(([q[1], q[2]] for q in g if q[0] == 'CUT'), None)
tip = ' '.join(hover(t, cut[0] + 4, cut[1] + 3)) if cut else ''
t.check("CUT's tip says where each thing the rune takes is found", bool(c) and all(q in tip for q in c), [c, tip])

# the satchel: the pointer over a thing in it says where it is found
r0 = t.js("HREAG_K.map(k => [k, HREAG[k].n.toLowerCase(), HREAG[k].at])")
spot = next(([q[1], q[2], r[2]] for r in r0 for q in g if q[0] == r[1]), None)
tip = ' '.join(hover(t, spot[0] + 3, spot[1] + 4)) if spot else ''
t.check('in the satchel, the pointer over a thing says where it is found', bool(spot) and ('found: ' + spot[2]) in tip, [spot, tip])

# ---- with a forge and what the rune takes, the pip comes back, even out here, until it is cut at home ----
t.key('Escape'); t.step(2)
t.js("(() => { HS.lots['2s'] = { k: 'forge', lv: 1, up: 0, b: 0, seed: 5, acc: 0 }; delete HS.ruins['2s']; const W = HS.witch; for (const r in HRUNE['%s'].c) W.bag[r] = HRUNE['%s'].c[r]; return 0; })()" % (k, k))   # (a bloomery raised, and the satchel holds what the rune takes)
t.step(2); t.look()
f = t.js("[hForgeWaits(), hLedHint('forge'), hRuneWhy('%s', false)]" % k)
t.check('with a bloomery and what it takes, the rune waits to be cut, even away from home: cut it at the forge, at home', f[0].startswith('the rune') and 'cut it at the forge, at home' in f[0] and f[1] and f[2] == 'at the forge, at home', f)
w = t.js("(" + WALK + ")([hMid() + 40, 190, 4000])")
t.key('KeyF'); t.step(2); t.look(); press(t, 'btn:sec runes')
t.check('home again, CUT cuts it (or sets the forge to it), and the pip goes', press(t, 'btn:rune ' + k) and t.js("hRuneWaits()") == '' and t.js("HS.witch.rune[HRUNE['%s'].on] === '%s' || !!hRuneQ('%s', false)" % (k, k, k)), [w, t.js("[hRuneWaits(), HS.witch.rune, hForgeWaits(), hRuneWhy('%s', false)]" % k)])

# ---- BREWS: each thing by its name, and where what is lacking is found ----
press(t, 'btn:sec brews')
g = [q[0] for q in t.js(DRAWN)]
B = t.js("(() => { const W = HS.witch; return HBREW_K.map(b => ({k: b, costs: Object.keys(HBREW[b].c).map(r => HBREW[b].c[r] + ' ' + HREAG[r].n.toLowerCase()), lack: Object.keys(HBREW[b].c).filter(r => (W.bag[r] | 0) < HBREW[b].c[r]).map(r => 'find ' + HREAG[r].n.toLowerCase() + ': ')})); })()")
named = all(any(s.startswith(cst[:8]) for s in g) for b in B for cst in b['costs'][:1])
where = [b for b in B if b['lack'] and any(s.startswith(b['lack'][0]) for s in g)]
t.check('BREWS names what each brew takes ("1 mandrake", not a coloured square)', named and any(s in g for s in B[0]['costs']), [B[0], [s for s in g if s[:1].isdigit()][:8]])
t.check('and under each, where the first thing lacking is found', len(where) >= len([b for b in B if b['lack']]) - 1 and len(where) > 0, [[b['lack'][0] for b in where], [s for s in g if s.startswith('find')][:8]])
t.shot('hearth_lore_brews.png')
row = t.js("(() => { const g = window.__got.find(q => q[0] === HBREW[HBREW_K[0]].n); return g && [g[1], g[2]]; })()")
tip = ' '.join(hover(t, row[0] + 10, row[1] + 3)) if row else ''
c0 = t.js("(() => { const b = HBREW[HBREW_K[0]]; return Object.keys(b.c).map(r => HREAG[r].n.toLowerCase() + ': ' + HREAG[r].at); })()")
t.check("a brew's tip says where each thing it takes is found", bool(row) and all(q in tip for q in c0), [c0, tip])

# ---- a spell found with every slot full: not to hand, and the pip says so until SPELLS is looked at ----
sp = t.js("(() => { const W = HS.witch, ks = Object.keys(HSPELL).filter(k => !W.known.includes(k)).slice(0, 5); for (const k of ks) hLearn(k, '', 'later'); G.banner = null; G.bannerQ = []; return W.known.find(k => W.slot.indexOf(k) < 0) || ''; })()")
t.step(2); t.look()
s = t.js("[hSpellWaits(), hForgeWaits(), hLedHint('forge')]")
t.check('a fifth spell, with no slot free: it waits to be put to hand (SPELLS)', s[0] == sp and s[1] == t.js("HSPELL['%s'].n" % sp) + ' is not to hand: put it in a slot (SPELLS)' and s[2], s)
t.check('a look at SPELLS marks it seen, and the pip goes', press(t, 'btn:sec spells') and t.js("hSpellWaits()") == '' and t.js("hForgeWaits()") == '', t.js("[hSpellWaits(), hForgeWaits()]"))

# ---- what was looked at is kept with the town ----
kept = t.js("(() => { const d = JSON.parse(JSON.stringify(hearthSave())); closeUI(); hearthLoad(d); hearthBegin(false); for (let i = 0; i < 5; i++) tick(); const W = HS.witch; return [W.told['rs%s'], W.told['ss%s'], hForgeWaits()]; })()" % (k, sp))
t.check('closing the page keeps what was looked at: no pip comes back', kept == [1, 1, ''], kept)
t.done()
