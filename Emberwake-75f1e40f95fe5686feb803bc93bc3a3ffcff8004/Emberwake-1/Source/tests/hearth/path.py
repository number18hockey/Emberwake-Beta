# The path choice put in front of the player (brief 8.10). All of it by presses, as a player makes them:
#   - the fire raised to a GREAT FIRE from the hearth's card: within 5 s a card asks WHO KEEPS THE TOWN?, the two paths
#     side by side, each with what it does and its own CHOOSE, and CHOOSE LATER; the day waits while it is up (and kept
#     plain, 63-calm.js, nothing is written to say so)
#   - a path pressed on it is asked once more (it is for good); NOT YET goes back to the card; CHOOSE LATER leaves the
#     choice at THE TOWN, LEGACY, with the gold mark on the T tab
#   - chosen from LEGACY, the confirm is on top of the open ledger, and a press on it chooses
#   - word of the choice still waiting when it is made ('WHO KEEPS THE TOWN?') is never shown after it
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'helpers'))
from hearth import Town

DRAWN = """(() => { if (!window.__dp) { window.__dp = drawText; drawText = function (c, s, x, y, ...a) { if (window.__pon) window.__pgot.push(String(s)); return window.__dp.call(this, c, s, x, y, ...a); }; }
  window.__pgot = []; window.__pon = 1; render(1); render(1); window.__pon = 0; return window.__pgot; })()"""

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


# (a town at a campfire, with what the great fire costs in its store; nobody keeps it yet, and the card never put)
t.js("""(() => { HS.told.night1 = 2; HS.nextRaid = 1e9; HVIL.fest = 0; HS.fire = 2; HS.fuel = 1; HS.low = 0; G.clock = 1.2; for (const k of HCOST) HS.stock[k] = 400;
  HS.voc = ''; HS.vocCard = 0; HS.vocAsk = 0; TOWN.ask = null; G.banner = null; G.bannerQ.length = 0; HUI.toasts.length = 0; G.says = []; G.sayCur = null; return 1; })()""")
t.step(30)
t.check('no path card while the fire is below a great fire', not t.js("!!TOWN.ask"), t.js("TOWN.ask && TOWN.ask.title"))

# ---------------- the fire raised: the card within 5 s ----------------
t.key('t'); t.look(); press('btn:sec buildings'); press('btn:card 0p')
t.check("the hearth's card is open, with RAISE", t.js("TOWN.sel") == '0p' and tag('btn:raise fire') is not None, [t.js("TOWN.sel"), [q[0] for q in t.tags() if 'fire' in q[0]]])
press('btn:raise fire')
t.check('the fire is a great fire', t.js("[HS.fire, HFIRE[HS.fire].n]") == [3, 'GREAT FIRE'], t.js("[HS.fire, HFIRE[HS.fire].n]"))
t0 = t.js("G.time")
n = 0
while n < 900 and t.js("!(TOWN.ask && TOWN.ask.title === 'WHO KEEPS THE TOWN?')"):
    t.step(5); n += 5
secs = (t.js("G.time") - t0) / 60
t.look()
t.check('within 5 s of it, a card asks WHO KEEPS THE TOWN?', t.js("TOWN.ask && TOWN.ask.title") == 'WHO KEEPS THE TOWN?' and secs <= 5, [secs, t.js("TOWN.ask && TOWN.ask.title")])
lord, witch, later = tag('btn:ask lord'), tag('btn:ask witch'), tag('btn:CHOOSE LATER')
t.check('the two paths side by side, each with its own CHOOSE, and CHOOSE LATER', lord and witch and later and lord[2] == witch[2] and lord[1] < witch[1] and later[2] > lord[2], [lord, witch, later])
seen = t.js(DRAWN)
words = t.js("[hVocWords('lord'), hVocWords('witch')]")
said = ' '.join(seen)
t.check('each says what it does: its name, and its words whole', 'FEUDAL COMMANDER' in seen and 'HIGH WITCH' in seen and all(w.replace(' ', '') in said.replace(' ', '') for w in words), [s for s in seen if 'COMMANDER' in s or 'WITCH' in s])
t.shot('hearth_path_card.png')
# (the test turns the clock itself: the game's own loop turns it by hearthSpeed, nought while a question holds the day)
t.check('the day waits while it is up (kept plain: nothing written to say so)', t.js("hearthSpeed()") == 0 and not any('the day waits while you choose' in s for s in seen), [t.js("hearthSpeed()"), [s for s in seen if 'day' in s][:3]])

# a path pressed: asked once more; NOT YET goes back to the card; CHOOSE LATER puts it off
press('btn:ask witch')
t.check('a path pressed on the card is asked once more, since it is for good', t.js("TOWN.ask && TOWN.ask.title") == 'HIGH WITCH?' and tag('btn:CHOOSE') and tag('btn:NOT YET') and t.js("HS.voc") == '', [t.js("TOWN.ask && TOWN.ask.title"), t.js("HS.voc")])
press('btn:NOT YET')
t.check('NOT YET goes back to the card', t.js("TOWN.ask && TOWN.ask.title") == 'WHO KEEPS THE TOWN?' and t.js("HS.voc") == '', t.js("TOWN.ask && TOWN.ask.title"))
press('btn:CHOOSE LATER')
t.step(30)
feed = t.js("TOWN.log.slice(0, 4).map(e => e.text)")
t.check('CHOOSE LATER: nobody keeps it yet, and the choice waits at THE TOWN, LEGACY, with the gold mark on the T tab', not t.js("!!TOWN.ask") and t.js("HS.voc") == '' and t.js("hLedHint('town')") and any(s.startswith('The choice waits at THE TOWN, LEGACY') for s in feed), [t.js("HS.voc"), t.js("hLedHint('town')"), feed])
t.step(300)
t.check('and the card is not put again', not t.js("!!TOWN.ask") and t.js("HS.vocCard") == 1 and t.js("hModesSave().vocCard") == 1, [t.js("TOWN.ask && TOWN.ask.title"), t.js("HS.vocCard")])

# ---------------- from LEGACY: the confirm on top; no word of the choice after it ----------------
# (the town says, a day on, that the choice still waits: its toast comes up; the player goes to LEGACY before it is read)
t.js("(() => { HUI.toasts.length = 0; G.bannerQ.length = 0; G.banner = null; TOWN.report = null; TOWN.repq = []; TOWN.sel = null; hVocTell(); return 1; })()")
t.check("the town's word that the choice waits is on its way", t.js("HUI.toasts.some(q => q.title === 'WHO KEEPS THE TOWN?')"), t.js("HUI.toasts.map(q => q.title)"))
t.key('t'); t.look(); press('btn:sec legacy')
press('btn:path witch')
t.look()
t.check('a path pressed at THE TOWN, LEGACY: CHOOSE / NOT YET is asked on top of the open ledger', t.js("UI.open") == 'town' and t.js("TOWN.ask && TOWN.ask.title") == 'HIGH WITCH?' and tag('btn:CHOOSE'), [t.js("UI.open"), t.js("TOWN.ask && TOWN.ask.title")])
t.shot('hearth_path_confirm.png')
press('btn:CHOOSE')
t.check('and a press on its CHOOSE chooses: the high witch keeps the town', t.js("HS.voc") == 'witch' and not t.js("!!TOWN.ask"), [t.js("HS.voc"), t.js("TOWN.ask && TOWN.ask.title")])
t.key('Escape'); t.step(2)
shown = []
for i in range(60):
    t.step(10)
    shown += [s for s in t.js(DRAWN) if 'WHO KEEPS THE TOWN' in s]
t.check('no WHO KEEPS THE TOWN? is shown after the choice, in the ten seconds after it', not shown and not t.js("HUI.toasts.some(q => q.title === 'WHO KEEPS THE TOWN?')"), [shown[:2], t.js("HUI.toasts.map(q => q.title)")])
t.check('and the T tab has no mark for it now', not t.js("hLedHint('town')"), t.js("hLedHint('town')"))
t.done()
