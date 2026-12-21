# A great fire, and no keeper to choose: the feudal commander or the high witch is gone with the spells
# (game/16-hearth/61-modes.js; its numbers in BALANCE_CONFIG.vocation). All of it by presses, as a player makes them:
#   - the fire raised to a GREAT FIRE from the hearth's card: no card comes up in the 10 s after it, no toast of who keeps
#     the town, and no word of one is drawn (QUEST POPUPS on, as these tests have it, so a card could come)
#   - from then on the town's soldiers strike harder (vocation.lord.army), those already out at once, and a raid beaten
#     is stripped the cleaner (.spoils); below a great fire, neither
#   - THE TOWN, LEGACY has no path to choose and says nothing of one; the T tab wears no mark for one, nor has QUESTS a
#     line for one
#   - a town kept by a high witch before is read back with the commander's soldiers and spoils
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'helpers'))
from hearth import Town

# (every word drawn in two frames, by either way words are drawn)
DRAWN = """(() => { if (!window.__dp) { window.__dp = drawText; window.__ps = textS; drawText = function (c, s, ...a) { if (window.__pon) window.__pgot.push(String(s)); return window.__dp.call(this, c, s, ...a); };
    textS = function (c, s, ...a) { if (window.__pon) window.__pgot.push(String(s)); return window.__ps.call(this, c, s, ...a); }; }
  window.__pgot = []; window.__pon = 1; render(1); render(1); window.__pon = 0; return window.__pgot; })()"""
# (what a soldier's blow is now: the first soldier's stats, made afresh)
DM = "(() => { const u = { hp: 1, maxhp: 0 }; hSoldierStats(HS.army[0], u); return u.dm; })()"
# (the soldiers out in the town strike as their stats now say)
OUT = "HS.army.filter(a => a.u).length > 0 && HS.army.filter(a => a.u).every(a => { const u = { hp: 1, maxhp: 0 }; hSoldierStats(a, u); return Math.abs(a.u.dm - u.dm) < 1e-9; })"


def keeper(s):
    l = s.lower()
    return 'feudal commander' in l or 'high witch' in l or 'keeps the town' in l or 'who keeps' in l or s.strip() == 'THE PATH'


t = Town()
t.grow(); t.step(30)


def tag(name):
    at = [q for q in t.tags() if q[0] == name]
    return at[-1] if at else None


def press(name):
    t.look(); q = tag(name)
    if q:
        t.click(q[1], q[2])
    return bool(q)


# (a town at a campfire, with what the great fire costs in its store, its soldiers as a campfire's are)
t.js("""(() => { HS.told.night1 = 2; HS.nextRaid = 1e9; HS.come = 1e9; HVIL.fest = 0; HS.fire = 2; HS.fuel = 1; HS.low = 0; G.clock = 1.2; for (const k of HCOST) HS.stock[k] = 400;
  HS.voc = ''; for (const a of HS.army) if (a.u) hSoldierStats(a, a.u); TOWN.ask = null; G.banner = null; G.bannerQ.length = 0; HUI.toasts.length = 0; G.says = []; G.sayCur = null; return 1; })()""")
t.step(30)
dm0 = t.js(DM)
b0 = t.js("[hVocOf(), hVocK('army'), hVocK('spoils'), HS.army.length]")
t.check('below a great fire: the soldiers and the spoils are as they always were', b0[:3] == ['', 1, 1] and b0[3] > 0 and dm0 > 0, [b0, dm0])

# ---------------- the fire raised: no card, no word ----------------
t.key('t'); t.look(); press('btn:sec buildings'); press('btn:card 0p')
t.check("the hearth's card is open, with RAISE", t.js("TOWN.sel") == '0p' and tag('btn:raise fire') is not None, [t.js("TOWN.sel"), [q[0] for q in t.tags() if 'fire' in q[0]]])
press('btn:raise fire')
t.check('the fire is a great fire', t.js("[HS.fire, HFIRE[HS.fire].n]") == [3, 'GREAT FIRE'], t.js("[HS.fire, HFIRE[HS.fire].n]"))
asked, toasts, said = [], [], []
for i in range(60):
    t.step(10)
    a = t.js("TOWN.ask && TOWN.ask.title")
    if a and a not in asked:
        asked.append(a)
    for q in t.js("HUI.toasts.map(q => String(q.title))"):
        if q not in toasts:
            toasts.append(q)
    if i % 6 == 0:
        said += [s for s in t.js(DRAWN) if keeper(s)]
t.check('no card comes up in the 10 s after it, nor a toast of who keeps the town, and no word of one is drawn', not asked and not any(keeper(q) for q in toasts) and not said, [asked, toasts, said[:3]])

# ---------------- what it brings ----------------
V = t.js("BALANCE_CONFIG.vocation.lord")
o = t.js("[hVocOf(), hVocK('army'), hVocK('spoils'), %s]" % OUT)
dm1 = t.js(DM)
t.check('from now on the soldiers strike harder (x%s) and a raid beaten is stripped the cleaner (x%s)' % (V['army'], V['spoils']), o[:3] == ['lord', V['army'], V['spoils']] and round(dm1 / dm0, 3) == V['army'], [o, dm0, dm1])
t.check('and the soldiers already out strike harder at once', o[3], o)

# ---------------- THE TOWN, LEGACY: nothing to choose ----------------
t.key('t'); t.look(); press('btn:sec legacy'); t.look()
said = [s for s in t.js(DRAWN) if keeper(s)]
paths = [q[0] for q in t.tags() if q[0].startswith('btn:path') or q[0].startswith('btn:ask ')]
t.check('THE TOWN, LEGACY has no path to choose, and says nothing of one', t.js("UI.open") == 'town' and t.js("HLED.sec.town") == 'legacy' and not paths and not said, [t.js("UI.open"), t.js("HLED.sec.town"), paths, said[:3]])
t.check('the T tab wears no mark for one, nor has QUESTS a line for one', not t.js("hLedHint('town')") and not t.js("hAdvice().some(q => q.id === 'path')"), [t.js("hLedHint('town')"), t.js("hAdvice().map(q => q.id)")])
t.shot('hearth_path_legacy.png')
t.key('Escape'); t.step(2)

# ---------------- a town kept by a high witch before ----------------
t.js("(() => { HS.voc = 'witch'; G.dirty = true; saveWorld(true); return 1; })()")
t.reload()
o = t.js("(() => { const V = BALANCE_CONFIG.vocation.lord; return [HS.voc, hVocOf(), hVocK('army') === V.army, hVocK('spoils') === V.spoils, hModesSave().voc]; })()")
t.check("a town kept by a high witch before is read back with the commander's soldiers and spoils", o == ['lord', 'lord', True, True, 'lord'], o)
t.done()
