# Words and cards that lie over nothing (brief 8.10 and 8.14, as seen in Phase 8's own pictures). Checked here, all by
# presses as a player makes them, in a grown town at 1280x720:
#   - the fire raised to a great fire puts up no card (no keeper is chosen now: 61-modes.js); a card that is asked
#     (TERMS WITH a rival's hold) stands in the middle, between the task and the map: it lies over no other card or
#     plate, and no line of the news lies under it
#   - a task out of view: no arrow points the way to it, nor are there words of one (kept plain: 63-calm.js)
#   - a border brazier in hand: the plate of its buttons stands under the marks of what its price takes from each store,
#     never over them, and its TURN button says TURN whole
#   - THE ARMY (K) with its TRAIN row: WHAT RANK TEACHES shows every arm, or, with no room for them all, says to point
#     at it, and its tip has all six (no arm left out unsaid)
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'helpers'))
from hearth import Town

# (every word drawn in one frame, by either way words are drawn)
DRAWN = """(() => { if (!window.__cd) { window.__cd = drawText; window.__cs = textS; drawText = function (c, s, ...a) { if (window.__con) window.__cgot.push(String(s)); return window.__cd.call(this, c, s, ...a); };
    textS = function (c, s, ...a) { if (window.__con) window.__cgot.push(String(s)); return window.__cs.call(this, c, s, ...a); }; }
  window.__cgot = []; window.__con = 1; render(1); window.__con = 0; return window.__cgot; })()"""
# (the plates of the news, as drawn in one frame)
NEWS = """(() => { if (!window.__fd) { window.__fd = hFeedDraw; window.__hp = hPlate; hFeedDraw = function (...a) { window.__inF = 1; try { return window.__fd.apply(this, a); } finally { window.__inF = 0; } };
    hPlate = function (c, x, y, w, h, ...a) { if (window.__inF) window.__fr.push([x, y, w, h]); return window.__hp.call(this, c, x, y, w, h, ...a); }; }
  window.__fr = []; render(1); return window.__fr; })()"""
# (two boxes [x, y, w, h] that share some ground)
MEET = "const meet = (a, b) => a[0] < b[0] + b[2] && a[0] + a[2] > b[0] && a[1] < b[1] + b[3] && a[1] + a[3] > b[1];"

t = Town()
t.grow(); t.step(30)
t.js("(() => { HS.told.night1 = 2; HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e12; HVIL.fest = 0; HU.cmd.maxhp = HU.cmd.hp = 99999; G.clock = 1.2; return 1; })()")


def tag(name):
    at = [q for q in t.tags() if q[0] == name]
    return at[-1] if at else None


def press(name):
    t.look(); q = tag(name)
    if q:
        t.click(q[1], q[2])
    return bool(q)


# ---------------- a great fire: no card. A card that is asked: in the middle, over nothing ----------------
# (a town at a campfire with what the great fire costs; then TERMS WITH a rival's hold, with a line of news up, as there
# was in the picture)
t.js("""(() => { HS.fire = 2; HS.fuel = 1; HS.low = 0; for (const k of HCOST) HS.stock[k] = 400; TOWN.ask = null;
  G.banner = null; G.bannerQ.length = 0; HUI.toasts.length = 0; G.says = []; G.sayCur = null; return 1; })()""")
t.step(30)
t.key('t'); t.look(); press('btn:sec buildings'); press('btn:card 0p'); press('btn:raise fire')
asked = []
for i in range(60):
    t.step(5)
    a = t.js("TOWN.ask && TOWN.ask.title")
    if a and a not in asked:
        asked.append(a)
t.check('the fire raised to a great fire, and no card comes up in the 5 s after it (no keeper is chosen now)', t.js("HS.fire") == 3 and not asked, [t.js("HS.fire"), asked])
hold = t.js("""(() => { G.banner = null; G.bannerQ.length = 0; HUI.toasts.length = 0; G.says = []; G.sayCur = null; TOWN.report = null; TOWN.repq = []; TOWN.ask = null;
  const r = HS.rivals.find(q => !q.out && !q.truce); if (r) hTermsAsk(r); return r ? r.hold : null; })()""")
t.step(5)
t.js("hSay('Your light reaches a fallen log, a wrecked cart and a berry bush: cleared for the store. +12 wood, +4 iron, +6 food, and a long line besides that the column must take on two.', '#e9dcc0'); 0")
t.js("render(1); 0")
up = t.js("TOWN.ask && TOWN.ask.title")
t.check('a card is up: %s' % up, bool(hold) and up == 'TERMS WITH ' + hold.upper(), [hold, up])
lay = t.js("""(() => { render(1); const A = hAskLay(VS.uw, VS.uh), [x0, y0, x1, y1] = A.box; %s
  const own = r => r[0] >= x0 - 1 && r[1] >= y0 - 1 && r[0] + r[2] <= x1 + 1 && r[1] + r[3] <= y1 + 1, me = [x0, y0, x1 - x0, y1 - y0];
  return { box: me, mid: TOWN.midX, under: TOWN.hudR.filter(r => !own(r) && meet(r, me)), all: TOWN.hudR.length }; })()""" % MEET)
t.check('it stands in the middle, between the task and the map', lay['mid'] and lay['box'][0] >= lay['mid'][0] and lay['box'][0] + lay['box'][2] <= lay['mid'][1], lay)
t.check('and lies over no other card or plate (the task, the map, the dock)', lay['all'] > 3 and not lay['under'], lay)
news = t.js(NEWS)
box = lay['box']
under = [r for r in news if r[0] < box[0] + box[2] and r[0] + r[2] > box[0] and r[1] < box[1] + box[3] and r[1] + r[3] > box[1]]
t.check('no line of the news lies under it (%d shown)' % len(news), len(news) >= 1 and not under, [news, box])
t.shot('hearth_clear_card.png')
press('btn:NOT NOW'); t.step(5)
t.check('NOT NOW puts it away', not t.js("!!TOWN.ask"), t.js("TOWN.ask && TOWN.ask.title"))

# ---------------- a task out of view: no arrow points the way (kept plain: 63-calm.js) ----------------
# (the task's place up and to the left of the screen, where the arrow's words would come down on the task's card)
t.js("HS.told = Object.assign(HS.told, { night1: 2 }); G.banner = null; G.bannerQ.length = 0; HUI.toasts.length = 0; 0")
g = t.js("(() => { const g = hGoal(); return g && g.at ? [g.t, g.at] : null; })()")
t.check('a task with a place: %s' % (g and g[0]), bool(g), g)
if g:
    t.js("(() => { const u = HU.cmd, at = hGoalAt(); u.x = at[0] + 620; u.y = at[1] + 420; u.vx = u.vy = 0; return 1; })()")
    t.step(60)
    got = t.js("""(() => { render(1); %s const L = TOWN.goalLab, card = TOWN.hudR.find(r => r[0] >= 4 && r[0] <= 12 && r[1] > 30 && r[1] < 50 && r[2] > 100 && r[3] > 20);
      const P = TOWN.goalTip; return { lab: L, card, tip: P, on: P ? TOWN.hudR.filter(r => meet(r, [P[0] - 8, P[1] - 8, 16, 16])) : [], over: L ? TOWN.hudR.filter(r => meet(r, L)) : [], far: hypot(hGoalAt()[0] - HU.cmd.x, hGoalAt()[1] - HU.cmd.y) }; })()""" % MEET)
    t.check("the task's card stands at the top left, under where the arrow points from", bool(got['card']) and got['card'][1] <= 61 <= got['card'][1] + got['card'][3] + 20, got)
    t.check("no arrow points the way to it, and no words of one are written", got['lab'] is None and got['tip'] is None, got)
    t.shot('hearth_clear_arrow.png')
    # (the task due south, and the fire speaking: its words stand on a plate over the dock, right where the arrow would point from)
    t.js("(() => { const u = HU.cmd, at = hGoalAt(); u.x = at[0]; u.y = at[1] - 700; u.vx = u.vy = 0; TOWN.snap = 1; G.says = []; G.sayCur = { text: 'The fire is low. Bring wood before the night comes down on us, and more than you think.', t: 200 }; return 1; })()")
    t.step(30)
    got = t.js("""(() => { G.sayCur = G.sayCur || { text: 'The fire is low. Bring wood before the night comes down on us, and more than you think.', t: 200 }; render(1); %s const P = TOWN.goalTip, w = Math.min(304, VS.uw - 30), say = TOWN.hudR.filter(r => r[2] === w && r[1] > VS.uh / 2);
      return { tip: P, say, on: P ? TOWN.hudR.filter(r => meet(r, [P[0] - 8, P[1] - 8, 16, 16])) : [], south: P ? P[1] > VS.uh / 2 : false }; })()""" % MEET)
    t.check("the task due south and the fire speaking: the fire's words stand alone, no arrow by them", got['tip'] is None and len(got['say']) == 1, got)
    t.shot('hearth_clear_arrow_say.png')
    # (the task due north, and a word on raids standing along the top between the task's card and the map)
    t.js("(() => { const u = HU.cmd, at = hGoalAt(); u.x = at[0]; u.y = at[1] + 700; u.vx = u.vy = 0; TOWN.snap = 1; G.sayCur = null; G.says = []; return 1; })()"); t.step(30)
    got = t.js("""(() => { G.banner = null; G.bannerQ.length = 0; HS.raid = null; const r0 = HS.rest; HS.rest = 1; render(1); HS.rest = r0; %s const P = TOWN.goalTip, top = TOWN.hudR.filter(r => r[1] < 60 && r[0] > 150 && r[3] <= 40 && r[2] > 150 && r[0] + r[2] < VS.uw - 60);
      return { tip: P, top, on: P ? TOWN.hudR.filter(r => meet(r, [P[0] - 8, P[1] - 8, 16, 16])) : [], north: P ? P[1] < VS.uh / 2 : false, midBot: TOWN.midBot | 0 }; })()""" % MEET)
    t.check("the task due north: no arrow at the top either", got['tip'] is None, got)
    t.shot('hearth_clear_arrow_top.png')
    # (back home; walking that far south named the land it crossed into, on a banner of its own: put away, it is not this scene's)
    t.js("(() => { const u = HU.cmd, at = hGoalAt(); u.x = at[0] + 30; u.y = at[1] + 20; TOWN.snap = 1; G.sayCur = null; return 1; })()"); t.step(60)
    t.js("G.banner = null; G.bannerQ.length = 0; G.sayCur = null; G.says = []; 0")
    t.js("(() => { const u = HU.cmd, at = hGoalAt(); u.x = at[0] + 30; u.y = at[1] + 20; return 1; })()"); t.step(60)

# ---------------- a border brazier in hand: the plate under the price marks, TURN whole ----------------
t.key('b'); t.step(5)
ok = press('btn:build brazier'); t.step(5)
t.check('a border brazier is in hand, from BUILD', ok and t.js("TOWN.place && TOWN.place.k") == 'brazier', t.js("TOWN.place && TOWN.place.k"))
t.step(3)
t.check('nothing is proclaimed over it: a banner up when it was taken in hand steps aside', t.js("hMsgStage() !== 'banner'"), t.js("[hMsgStage(), G.banner && G.banner.text, G.banner && G.banner.t]"))
pl =t.js("""(() => { render(1); render(1); const gap = BALANCE_CONFIG.readable.tipGap; return { need: TOWN.needB, top: TOWN.placeAt ? TOWN.placeAt[1] - 17 - gap : null, turn: hConTurnable(TOWN.place) }; })()""")   # (17: the plate of its buttons, 35-ledger.js hPlaceBtns)
t.check('the marks of what its price takes stand under the top bar', (pl['need'] or 0) > 0, pl)
t.check('and the plate of its buttons stands under them, not over them', pl['top'] is not None and pl['top'] >= pl['need'], pl)
said = t.js(DRAWN)
t.check('its TURN button says TURN whole', pl['turn'] and 'TURN' in said and not any(s.startswith('TUR') and s != 'TURN' and 'TURN ' not in s for s in said), [s for s in said if s.startswith('TUR')])
t.shot('hearth_clear_place.png')
t.key('Escape'); t.step(5)

# ---------------- THE ARMY: what rank teaches, every arm or said where ----------------
t.js("(() => { for (let i = 0; i < 4; i++) hFolkCome(); return 1; })()"); t.step(10)
t.key('k'); t.step(5); t.look()
t.check('THE ARMY is open at SQUADS, with its TRAIN row', t.js("UI.open") is not None and any(q[0].startswith('btn:train ') for q in t.tags()), [t.js("UI.open"), [q[0] for q in t.tags() if 'train' in q[0]][:8]])
head = t.js("""(() => { const k = hHead; let at = null; hHead = function (c, x, y, w, text, ...a) { if (text === 'WHAT RANK TEACHES') at = [x, y, w, a[1] || '']; return k.call(this, c, x, y, w, text, ...a); }; render(1); hHead = k; return at; })()""")
arts = t.js("HCLS_K.map(k => HPERK[k][0][0].toLowerCase())")
said = t.js(DRAWN)
shown = [a for a in arts if a in said]
if head and head[3]:
    t.js("""(() => { const r = cv.getBoundingClientRect(), k = r.width / cv.width; window.__pg = [r.left + (%d + 20) * VS.ui * k, r.top + (%d + 5) * VS.ui * k]; return 1; })()""" % (head[0], head[1]))
    p = t.js("window.__pg"); t.pg.mouse.move(p[0], p[1]); t.js("render(1); render(1); 0")
    tip = ' '.join(str(l[0]) for l in (t.js("TOWN.tip") or []))
    t.check('no room for every arm: the head says to point at it (%s), no arm drawn in part, and its tip has all six' % head[3], not shown and all(a in tip for a in arts), [head, shown, tip[:300]])
else:
    t.check('every arm of WHAT RANK TEACHES is shown (%d of %d)' % (len(shown), len(arts)), head is not None and len(shown) == len(arts), [head, shown])
t.shot('hearth_clear_army.png')
t.done()
