# What holds the day, and the Escape key (brief 6.12: game/16-hearth/83-holds.js; 1-hearth.js hearthSpeed and hearthKey;
# 7-raids.js hAsk; 8-panels.js the numbers across the top; 10-interface/6-panel-menus.js SAVE). With real keys, real
# clicks, a real finger and real frames of the game's own loop, checked here: a new world is told what it is like, once,
# on a card that comes into a quiet moment and gives way at once to any other; a book open over the world (the ledger,
# the realm) holds the day as the war table does (kept plain, 63-calm.js: nothing is written to say so, here or under a
# question); Escape shuts what is on top and only that, and
# a second press a moment after (or after a click on the book's x, or on a question's answer) opens no pause menu, while
# a press well after does; the numbers across the top open no book while foes are near, and say why; a question (a
# peddler's bargains, and the same talk again after one; a rider's offer of peace) holds the day until it is answered;
# SAVE in the pause menu says when the world was saved; the menu has RETURN TO THE HEARTH and not the old
# game's WAKE AT THE FIRE; no tooltip of the world is made or drawn while the wheel of orders or a panel is open (a
# done-when of Phase 6); and on a phone too, the ledger holds the day.
import os, sys, json, re
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
import hearth
from hearth import Town, WALK, OWN_LAND
from where import HEARTH_URL

t = Town()
t.step(60); t.grow(); t.step(60)
# (a quiet country: nothing else about, no raid, nobody coming up the road but whom the test sends; what the fire says
# is written down as it is said)
QUIET = """(() => { window.hSitesTick = () => {}; window.hWayTick = () => {}; window.hWildTick = () => {};
  HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; G.clock = .3; G.banner = null; G.bannerQ = []; if (HS.life) HS.life.next = 1e9;
  for (const u of HU.list) if (u.team !== 0) u.gone = true; HU.cmd.inv = 1e9;
  if (!window.SAID) { window.SAID = []; const _s = hSay; window.hSay = function (text) { SAID.push(String(text)); return _s.apply(this, arguments); }; } return 1; })()"""
t.js(QUIET)
t.pg.mouse.move(640, 600)
HOLD = t.js("BALANCE_CONFIG.hold")
# everything written in a frame
DRAWN = """(() => { const _d = drawText, out = []; window.drawText = function (c, s) { out.push(String(s)); return _d.apply(this, arguments); }; try { render(1); } finally { window.drawText = _d; } return out; })()"""
# real frames of the game's own loop, at 60 a second for ms (the browser's own frames stopped: the test runs the loop
# frame by frame on a clock of its own): [ticks of the game gone by, how far the day's clock went]
FRAMES = """(ms => { let now = (window.FT = (window.FT || 1e6) + 1e5); lastT = now; acc = 1e-6; G.tscale = 1; G.slowT = 0; G.hitstop = 0; G.manual = false;
  const h0 = HU.t, c0 = G.clock, n = Math.round(ms * .06); try { for (let i = 0; i < n; i++) { now += 1000 / 60; frameStep(now); } } finally { G.manual = true; }
  return [HU.t - h0, +(G.clock - c0).toFixed(6)]; })"""
t.js("window.requestAnimationFrame = () => 0; 0"); t.pg.wait_for_timeout(150)
WAIT = HOLD['esc'] + 150   # (ms: well after the grace for a stray Escape)


def tag(name):
    t.js("render(1); render(1)")
    at = [q for q in t.tags() if q[0] == name]
    return at[-1] if at else None


def press(name):
    """A click on the button of that name; says whether there was one."""
    q = tag(name)
    if q:
        t.click(q[1], q[2])
    return bool(q)


def waits(word, drawn):
    return [s for s in drawn if s.endswith('the day waits while you ' + word)]


# ---------------- THIS WORLD, at the start ----------------
t.js(OWN_LAND)
T = t.js("(() => { const T = hTraitLines(); return T && { names: WT_KEYS.map(k => TRAITS[k].n), line: T.names }; })()")
t.check('this world has traits to tell of', bool(T) and len(T['names']) >= 1, T)
t.js("HS.trSaid = 0; HS.trCard = 0; SAID.length = 0; 0")
t.until("HS.trSaid", 3000, 10)
came = t.js("""(() => { let i = 0; for (; i < 4000 && !(TOWN.report && TOWN.report.world); i++) tick(); render(1); const R = TOWN.report;
  return { i, title: R && R.title, lines: R ? R.lines.map(l => l[0]) : [], quiet: !G.banner && !TOWN.ask && !HUI.toasts.length && !G.sayCur && !UI.open }; })()""")
names = T['names'] if T else []
d = t.js(DRAWN)
t.check('a new world: once its fire is lit and its first words said, a card THIS WORLD comes into a quiet moment', came['title'] == 'THIS WORLD' and came['quiet'] and bool(names) and any(s.startswith(names[0] + ': ') for s in d), [came, [s for s in d if names and s.startswith(names[0])]])
t.check('...a line for each of its traits, as the pause menu has them, and where they are kept', len(came['lines']) == len(names) + 1 and all(came['lines'][i].startswith(n + ': ') for i, n in enumerate(names)) and 'THIS WORLD' in came['lines'][-1], [names, came['lines']])
t.shot('pausing_this_world.png')
# (it takes no click but on its x: the pointer on it is on the land, so what is under it is the land's, as a click there)
CARDAT = """(() => { const _r = hReportDraw; let at = null; window.hReportDraw = function () { const b = _r.apply(this, arguments); if (b && TOWN.report && TOWN.report.world) at = b; return b; };
  try { render(1); } finally { window.hReportDraw = _r; } if (!at) return null; const r = cv.getBoundingClientRect(), k = r.width / cv.width;
  return [Math.round(r.left + (at[0] + at[2]) / 2 * VS.ui * k), Math.round(r.top + (at[1] + at[3]) / 2 * VS.ui * k)]; })()"""
mid = t.js(CARDAT)
if mid:
    t.pg.mouse.move(mid[0], mid[1]); t.js("render(1); render(1)")
over = t.js("[TOWN.overUi, !!(TOWN.report && TOWN.report.world)]")
t.check('...it takes no click: the pointer on the card is on the land (a click there is the land\'s, not lost on the card)', bool(mid) and over == [False, True], [mid, over])
t.pg.mouse.move(640, 600); t.js("render(1)")
# (the warden turns to something else: BUILD, and a building's row, by clicks. The click on the land that puts it down
# must not land on the card)
ok = t.open_build()   # (BUILD by its key, B: there is no dock. 63-calm.js)
rows = [q[0] for q in t.tags() if q[0].startswith('btn:build ')]
pick = 'btn:build house' if 'btn:build house' in rows else (rows[0] if rows else None)
ok = ok and pick is not None and press(pick)
h = t.js("[!!TOWN.place, TOWN.report && TOWN.report.title, HS.trCard | 0]")
t.check('a building taken in hand: the card gives way that very frame, to come again later', ok and h == [True, None, 1], [pick, h])
t.key('Escape'); t.js("render(1)")
again = t.js("(() => { let i = 0; for (; i < 4000 && !(TOWN.report && TOWN.report.world); i++) tick(); return [i, TOWN.report && TOWN.report.title]; })()")
t.check('...and with the building put back, in the next quiet moment it comes again', again[1] == 'THIS WORLD', again)
y = t.js("(() => { const w = TOWN.report; hTell('A CARD OF THE TEST', '#fff1c8', ['something else to tell'], 0); return [TOWN.report && TOWN.report.title, HS.trCard | 0, TOWN.repq.length]; })()")
t.check('another card comes: THIS WORLD gives way to it at once (not after it), and since it was up so short a while it is asked for again', y == ['A CARD OF THE TEST', 1, 0], y)
again = t.js("(() => { let i = 0; for (; i < 4000 && !(TOWN.report && TOWN.report.world); i++) tick(); return [i, TOWN.report && TOWN.report.title]; })()")
t.check('...and once that card is done, THIS WORLD comes again', again[1] == 'THIS WORLD', again)
gone = t.js("""(n => { for (let i = 0; i < n; i++) tick(); hTell('A CARD OF THE TEST', '#fff1c8', ['something else again'], 0); const a = HS.trCard | 0; let seen = 0;
  for (let i = 0; i < 4000; i++) { tick(); if (TOWN.report && TOWN.report.world) seen++; } return [a, seen]; })(%d)""" % (HOLD['worldMin'] + 20))
t.check('read a while and then put away for another card, it does not come again', gone == [0, 0], gone)
s = [q for q in t.js("SAID") if q.startswith('This land is ')]
t.check('the line that names them is said once, as before (5.17): "%s"' % (s[0] if s else ''), len(s) == 1 and T and T['line'] in s[0], s)
# (it is for the start: the line said while the warden is about something else the whole while (here, the view from
# above, TAB), the card does not come once worldBy ticks have gone since the line, though a quiet moment comes after)
t.js("HS.trSaid = 0; HS.trCard = 0; TOWN.cmdv = true; 0")   # (TAB wants somebody to command now: tests/hearth/plain.py)
t.until("HS.trSaid", 3000, 10)
t.step(HOLD['worldBy'] + 30); t.key('Tab')
late = t.js("(() => { let seen = 0; for (let i = 0; i < 1500; i++) { tick(); if (TOWN.report && TOWN.report.world) seen++; } return [HS.trCard | 0, seen, !TOWN.cmdv]; })()")
t.check('...and it is for the start: if no quiet moment comes within %d ticks of the line, it does not come at all, rather than in between later things' % HOLD['worldBy'], late == [0, 0, True], late)

# ---------------- a book open over the world holds the day ----------------
t.js("(() => { G.clock = .3; TOWN.report = null; TOWN.repq.length = 0; HUI.toasts.length = 0; G.sayCur = null; G.says = []; return 1; })()")
run = t.pg.evaluate(FRAMES, 500)
t.check('(with nothing open the game\'s own loop runs: %d ticks in half a second)' % run[0], run[0] >= 25, run)
t.key('b'); t.js("render(1)")
book = t.js("[UI.open, HLED.tab, hearthSpeed()]")
run = t.pg.evaluate(FRAMES, 1000)
d = t.js(DRAWN)
day = t.js("'day ' + hTownDay() + ': the day waits while you read'")
t.check('B: the ledger open (BUILD), the day holds (a second of frames: no tick of the game, the clock where it was)', book[0] == 'town' and book[2] == HOLD['book'] == 0 and run == [0, 0], [book, run])
t.check('...and nothing is written under the book to say so (kept plain): not "%s"' % day, day not in d and not waits('read', d), waits('read', d))
t.shot('pausing_ledger.png')
t.key('Escape')
e1 = t.js("UI.open")
t.key('Escape')
e2 = t.js("UI.open")
t.check('Escape shuts the ledger, and only that: no pause menu in the same press, nor at a second press just after', e1 is None and e2 is None, [e1, e2])
t.pg.wait_for_timeout(WAIT)
t.key('Escape')
e3 = t.js("UI.open")
t.key('Escape')
t.check('a press of Escape well after opens the pause menu, and the next shuts it', e3 == 'pause' and t.js("UI.open") is None, [e3, t.js("UI.open")])
t.pg.wait_for_timeout(WAIT)
t.key('t'); t.js("render(1); render(1)")
x = press('btn:close ledger')
t.key('Escape')
c1 = t.js("UI.open")
t.check("the ledger shut by a click on its x: an Escape just after opens no pause menu", x and c1 is None, [x, c1])
t.pg.wait_for_timeout(WAIT)

# (the realm, the war table, and a building in hand)
on = t.js("hRealmOn()")
t.key('r'); t.js("render(1)")
rb = t.js("[UI.open, hearthSpeed()]")
run = t.pg.evaluate(FRAMES, 500)
d = t.js(DRAWN)
t.check('R: the realm open, the day holds too (nothing written to say so)', on and rb == ['realm', 0] and run == [0, 0] and not waits('read', d), [on, rb, run, waits('read', d)])
t.key('Escape'); t.key('Escape')
t.check('...Escape shuts it, and a second press opens nothing', t.js("UI.open") is None)
t.pg.wait_for_timeout(WAIT)
t.key('m'); t.js("render(1)")
wt = t.js("UI.open")
run = t.pg.evaluate(FRAMES, 500)
t.key('Escape'); t.key('Escape')
t.check('M: the war table holds the day as it did; Escape shuts it, and a second press opens nothing', wt == 'wartable' and run == [0, 0] and t.js("UI.open") is None, [wt, run, t.js("UI.open")])
t.pg.wait_for_timeout(WAIT)
ok = t.open_build()   # (BUILD by its key, B: there is no dock. 63-calm.js)
rows = [q[0] for q in t.tags() if q[0].startswith('btn:build ')]
pick = 'btn:build house' if 'btn:build house' in rows else (rows[0] if rows else None)
ok = ok and pick is not None and press(pick)
inh = t.js("[UI.open, TOWN.place && TOWN.place.k]")
t.key('Escape')
p1 = t.js("[UI.open, !!TOWN.place]")
t.key('Escape')
p2 = t.js("[UI.open, !!TOWN.place]")
t.check('a building in hand (BUILD, then its row): Escape puts it back, and a second press opens no pause menu', ok and inh[0] is None and bool(inh[1]) and p1 == [None, False] and p2 == [None, False], [pick, inh, p1, p2])
t.pg.wait_for_timeout(WAIT)

# ---------------- the numbers across the top, with foes near ----------------
ok = press('btn:stock wood')
st = t.js("[UI.open, HLED.tab, HLED.sec.town]")
t.check('no foe near: a number across the top opens its page of the ledger (wood: THE TOWN, the stores)', ok and st == ['town', 'town', 'stores'], st)
t.key('Escape'); t.pg.wait_for_timeout(WAIT)
t.js("(() => { const u = HU.cmd, h = hHusk(u.x + 90, u.y, 1); h.hp = h.maxhp = 1e6; h.brain = () => {}; window.FOE = h; return 1; })()")
dg = t.until("HWD.danger", 120, 1)
outs = []
for nm in ('btn:stock wood', 'btn:stock people', 'btn:stock silver', 'btn:stock renown'):
    outs.append([nm, press(nm), t.js("UI.open")])
pops = t.js("TOWN.pops.filter(p => p.text === 'not now: foes near').length"); seen = t.js("HWORN.cur && HWORN.cur.id === 'why' ? HWORN.cur.words : ''")
t.check('a foe near: the numbers open no book over the fight (wood, people, silver, renown), and say why, once', dg and all(o[1] and o[2] is None for o in outs) and pops == 1, [dg, outs, pops])
t.check('and it can be read, faint, over the warden (97-worn.js)', seen == 'not now: foes near', seen)
t.js("FOE.hp = 0; FOE.dead = true; FOE.gone = true; 0")
# (and the town stands down: while its bell is still up, nobody comes up the road, 57-visitors.js hEvTick)
t.check('(the foe gone, the danger passes, and the town stands down)', t.until("!HWD.danger && !HDEF.on && !hRaidOn()", 6000, 10), t.js("[HWD.danger, HDEF.on, hRaidOn()]"))

# ---------------- a question holds the day until it is answered ----------------
t.js("""(() => { for (const r of HRES) HS.stock[r] = Math.min(80, Math.floor(hCap() / 2)); G.clock = .2; const ev = hEvStart('peddler'); ev.deals = [0, 1, 5]; ev.done = [0, 0, 0]; return 1; })()""")
came = t.js("(() => { let i = 0; for (; i < 2400 && !HVIL.ppl.some(e => e.k === 'visit' && e.st === 'wait'); i++) tick(); render(1); return i < 2400; })()")
at = t.js("(() => { const e = HVIL.ppl.find(e => e.k === 'visit' && e.st === 'wait'); return e && [Math.round(e.x), Math.round(e.y)]; })()")
w = t.pg.evaluate(WALK, [at[0], at[1] + 10, 900]) if at else None
# (the warden right in front of them, and whoever of the town stood at their elbow sent a step off: E speaks with the
# nearest, and a neighbour a pixel nearer would take the word)
near = t.js("""(() => { const e = HVIL.ppl.find(e => e.k === 'visit' && e.st === 'wait'), u = HU.cmd; if (!e) return null; let i = 0;
  for (; i < 60; i++) { u.x = u.px = e.x; u.y = u.py = e.y + 6; for (const f of HS.folk) if (Math.hypot(f.x - e.x, f.y - e.y) < 40) { f.x += 90; f.path = null; } tick(); if (HWD.near && HWD.near.label === 'speak with the peddler') break; }
  render(1); return HWD.near && HWD.near.label; })()""")
t.pg.keyboard.down('KeyE')
n = t.js("(() => { let i = 0; for (; i < 40 && !TOWN.ask; i++) tick(); render(1); return i; })()")
t.pg.keyboard.up('KeyE')
A = t.js("TOWN.ask && { title: TOWN.ask.title, hold: TOWN.ask.hold, speed: hearthSpeed(), opts: TOWN.ask.opts.map(o => [o[0], !!o[2], o[4] || 'btn:' + o[0]]) }")
run = t.pg.evaluate(FRAMES, 1000)
d = t.js(DRAWN)
t.check('a peddler waits in the street; E beside them: their bargains are put to you, and the day holds until you answer', came and near == 'speak with the peddler' and A and A['title'] == 'A PEDDLER' and A['hold'] and A['speed'] == 0 and run == [0, 0], [came, w, near, n, A, run])
t.check('...and nothing is written under the question to say so', not waits('choose', d), waits('choose', d))
t.shot('pausing_question.png')
deal = next((o for o in (A['opts'] if A else []) if not o[1] and o[0] != 'LEAVE'), None)
ok = bool(deal) and press(deal[2])
B = t.js("TOWN.ask && { title: TOWN.ask.title, hold: TOWN.ask.hold, speed: hearthSpeed() }")
t.check('a bargain struck (a click): the talk comes again, and it holds the day as the first did', ok and B and B['title'] == 'A PEDDLER' and B['hold'] and B['speed'] == 0, [deal, B])
ok = press('btn:LEAVE')
t.key('Escape')
q1 = t.js("[!!TOWN.ask, UI.open]")
t.check('LEAVE: the question goes; an Escape just after opens no pause menu', ok and q1 == [False, None], q1)
t.pg.wait_for_timeout(WAIT)
t.js("(() => { const ev = HS.life.ev; if (ev) ev.end = worldDays() - .01; for (let i = 0; i < 40; i++) tick(); return 1; })()")
t.js("hRiderPeace(HS.rivals[0]); render(1); 0")
P = t.js("TOWN.ask && { title: TOWN.ask.title, hold: TOWN.ask.hold, speed: hearthSpeed() }")
run = t.pg.evaluate(FRAMES, 1000)
d = t.js(DRAWN)
t.check("a rider's offer of peace (it ran on behind the question in playtest 4): the day holds until it is answered (nothing written to say so)", P and P['title'].startswith('A RIDER FROM ') and P['hold'] and P['speed'] == 0 and run == [0, 0] and not waits('choose', d), [P, run, waits('choose', d)])
t.shot('pausing_rider.png')
ok = press('btn:SEND BACK')
t.check('...answered (a click), the day goes on', ok and t.js("!TOWN.ask") and t.pg.evaluate(FRAMES, 300)[0] > 0)
# (and every question the game can ask, wherever in its code one is set: each holds. In base only those whose caller
# passed hAsk a fifth word did; the rest ran on behind the question)
asks = t.js("""(() => { const src = [...document.scripts].map(s => s.text).join('\\n'), out = [], re = /\\.ask = \\{([^;]*)/g; let m;
  while ((m = re.exec(src))) out.push([m[1].slice(0, 50), /\\bhold: 1\\b/.test(m[1])]); return out; })()""")
t.check('every question the game sets (%d places in its code) holds the day' % len(asks), len(asks) >= 4 and all(h for _, h in asks), asks)
t.pg.wait_for_timeout(WAIT)

# ---------------- the pause menu: SAVE, and the way home ----------------
t.key('Escape'); t.js("render(1); render(1)")
pz = t.js("UI.open")
tags = [q[0] for q in t.tags()]
d = t.js(DRAWN)
t.check('the pause menu offers RETURN TO THE HEARTH, and not the old game\'s WAKE AT THE FIRE', pz == 'pause' and 'btn:RETURN TO THE HEARTH' in tags and 'btn:WAKE AT THE FIRE' not in tags and not any('WAKE AT THE FIRE' in s for s in d), [pz, [q for q in tags if 'HEARTH' in q or 'FIRE' in q]])
ok = press('btn:SAVE')
d = t.js(DRAWN)
line = t.js("'Saved, day ' + hTownDay()")
t.check('SAVE: the world is saved, and the menu says when: "%s"' % line, ok and t.js("!!(G.savedNote && G.savedNote.ok)") and line in d, [ok, [s for s in d if s.startswith('Saved') or 'save' in s.lower()]])
d = t.js(DRAWN.replace("window.drawText = _d; }", "window.drawText = _d; window.textS = _t; }").replace("try {", "const _t = textS; window.textS = function (c, s) { out.push(String(s)); return _t.apply(this, arguments); }; try {"))   # (the day beside the heading is drawn by textS)
t.check('...and nothing on it tells the hour of the day (the light over the town does)', any(re.match(r'DAY \d+ - ', s) for s in d) and not any(re.search(r'\bday \d+,? (dawn|morning|midday|afternoon|dusk|night)\b', s, re.I) for s in d), [s for s in d if re.search(r'\bday \d', s, re.I)])
t.shot('pausing_saved.png')
t.key('Escape')
t.check('(the pause menu shut)', t.js("UI.open") is None)
t.pg.wait_for_timeout(WAIT)

# ---------------- no tooltip of the world over the wheel of orders or a panel ----------------
# (one of your soldiers beside the warden, the pointer on them: what the world's tooltips made and drew in a frame)
TIPS = """(() => { const names = ['hUnitTip', 'hFolkTip', 'hLotTip', 'hPlaceTip', 'hCastleTipAt'], was = {}, n = {}, drawn = [];
  for (const k of names) { was[k] = window[k]; n[k] = 0; window[k] = function () { n[k]++; return was[k].apply(this, arguments); }; }
  const _t = hTipDraw; window.hTipDraw = function (c, lines) { drawn.push(lines && lines[0] ? String(lines[0][0]) : ''); return _t.apply(this, arguments); };
  try { render(1); render(1); } finally { for (const k of names) window[k] = was[k]; window.hTipDraw = _t; }
  return { made: names.filter(k => n[k]).map(k => k + ' ' + n[k]), drawn, hover: !!(TOWN.hoverUnit && TOWN.hoverUnit.team === 0 && TOWN.hoverUnit.a), wheel: !!HARMY.wheel, open: UI.open }; })()"""   # (hover: one of your soldiers is under the pointer: the one put there, or another of the squad standing on the same spot)
pt = t.js("""(() => { const u = HU.cmd, q = HU.list.find(q => q.team === 0 && q.a && !q.dead && !q.gone && q.st !== 'down'); if (!q) return null; window.SOLDIER = q;
  q.x = q.px = u.x + 60; q.y = q.py = u.y; q.path = null; q.mx = null; TOWN.snap = 1; HFEEL.lx = HFEEL.ly = 0; render(1); render(1);
  const r = cv.getBoundingClientRect(), k = r.width / cv.width; return [Math.round(r.left + (q.x - TOWN.vl) * TOWN.z * k), Math.round(r.top + (q.y - 10 - TOWN.vt) * TOWN.z * k), q.name]; })()""")
t.pg.mouse.move(pt[0], pt[1])
base = t.js(TIPS)
t.check('(the pointer on a soldier, nothing open: kept plain, no tooltip of theirs is made, 63-calm.js)', base['hover'] and not any(m.startswith('hUnitTip') for m in base['made']), [pt, base])
t.pg.keyboard.down('KeyQ')
# (held a moment, as a hand holds it: the wheel comes up over a few ticks. The soldier kept under the pointer: the view may
# have leaned toward it meanwhile)
t.js("(() => { for (let i = 0; i < 10; i++) tick(); render(1); const q = SOLDIER; q.x = q.px = TOWN.mx; q.y = q.py = TOWN.my + 10; q.path = null; q.mx = null; return 1; })()")
wh = t.js(TIPS)
t.shot('pausing_wheel.png')
t.check('Q held: the wheel of orders opens over the soldier, and no tooltip of the world is made or drawn over it', wh['wheel'] and wh['hover'] and wh['made'] == [] and wh['drawn'] == [], wh)
t.key('Escape'); t.pg.keyboard.up('KeyQ'); t.js("render(1)")
t.check('(Escape puts the wheel away, no order given)', t.js("!HARMY.wheel"))
t.pg.wait_for_timeout(WAIT)
t.key('b')
pn = t.js(TIPS)
t.check('a panel open (the ledger), the pointer where the soldier stands under it: no tooltip of the world is made, none drawn over it', pn['open'] == 'town' and pn['made'] == [] and all(s not in (base['drawn'][0] if base['drawn'] else '') for s in pn['drawn'] if s), [pn, base['drawn']])
t.key('Escape')

# ---------------- on a phone: the ledger holds the day ----------------
errs = t.errs
ctx = t.b.new_context(viewport={'width': 844, 'height': 390}, is_mobile=True, has_touch=True, device_scale_factor=2)
pg = ctx.new_page()
pg.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
pg.on('console', lambda m: errs.append('CONSOLE ' + m.text) if m.type == 'error' else None)
pg.goto(HEARTH_URL); hearth.open_town(pg); pg.evaluate("G.manual = true")
t.pg = pg
t.step(60); t.grow(); t.step(30); t.js(QUIET)
t.js("window.requestAnimationFrame = () => 0; 0"); t.pg.wait_for_timeout(150)
run0 = t.pg.evaluate(FRAMES, 500)
ok = t.tap('LEDGER')
o = t.js("[UI.open, hearthSpeed(), hHourWord()]")
run = t.pg.evaluate(FRAMES, 3000)
d = t.js(DRAWN)
t.check('on a phone: LEDGER tapped, the book open, the day holds (three seconds of frames: no tick; it ran %d ticks in half a second before)' % run0[0], ok and o[0] == 'town' and o[1] == 0 and run == [0, 0] and run0[0] >= 25, [ok, o, run, run0])
t.check('...and nothing is written under the book to say so', not waits('read', d), [s for s in d if 'day' in s][:6])
t.shot('pausing_phone_ledger.png')
ok = t.tap('close ledger')
run = t.pg.evaluate(FRAMES, 500)
t.check('...shut, the day goes on', ok and t.js("UI.open") is None and run[0] >= 25, [ok, run])
t.done()
