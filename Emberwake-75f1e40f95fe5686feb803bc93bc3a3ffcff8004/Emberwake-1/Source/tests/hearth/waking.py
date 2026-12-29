# Never trap the player (brief 4, phase 1: items 1.1, 1.3, 1.4, 1.8). The town's one calendar: the day turns at dawn, and
# the HUD, the pause menu, the war table, the realm and the log all say the same day; a fall moves neither the clock nor
# the day. Where a fallen warden wakes: at home when the fall was at or near home (by the fire, or in the keep with the
# town full of foes), by a lit waystone only when the fall was inside its safe ground and nearer it than home and nothing
# hostile holds a place beside it (so that the road can be taken from it), never within 250 px of a foe, and always with
# a moment of grace. The death loop: raiders at the fire, the warden felled again and again, never wakes into their
# arms twice; the second fall in one raid is a choice (pay, hide, fight on) that stops the day; a lost raid ends and is
# told. The way home: a raid at the fire reaches a warden far away with a direction, and RETURN TO THE HEARTH (on the
# pause menu: the raid's plate has no button, kept plain, 63-calm.js) brings them back to the keep or the fire; the road
# home can be taken in a raid.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

BAN = "[G.banner && G.banner.text].concat(G.bannerQ.map(b => b.text))"
SUB = "[G.banner && G.banner.sub].concat(G.bannerQ.map(b => b.sub))"
GO = """([x, y, n]) => { const u = HU.cmd; u.x = u.px = x; u.y = u.py = y; HWD.reg = hRegAt(x, y).id; u.hp = u.maxhp; u.inv = 0; u.st = 'idle'; u.flee = 0; HWD.fall = 0; HWD.in = null; u.hid = 0; HWD.road = null;
  TOWN.camX = x; TOWN.camY = y; TOWN.snap = 1; G.bannerQ.length = 0; G.banner = null; for (let i = 0; i < n; i++) { tick(); render(1); } hNearScan(); return HWD.near ? HWD.near.label : null; }"""
# the warden felled where they stand, and the ticks until they are on their feet again (or a choice stands)
FALL = """(() => { const u = HU.cmd; u.inv = 0; u.safeT = 0; hCmdFall(u, null); let n = 0; while (n < 900 && (HWD.fall > 0 || u.st === 'down') && !(TOWN.ask && TOWN.ask.fall)) { tick(); n++; } return n; })()"""
WHERE = "(() => { const u = HU.cmd, f = [hMid(), HPLAN.fire]; return { d: Math.round(Math.hypot(u.x - f[0], u.y - f[1])), st: u.st, inKeep: !!HWD.in, grace: u.safeT - HU.t, inv: u.inv, foe: hFoeDistAt(u.x, u.y, 600), ban: %s, weary: hWearyOn() }; })()" % BAN
# the nearest live foe to the warden (raiders, husks, beasts; not the calm)
NEAR = "(() => { let d = 1e9; for (const o of HU.list) if (hAlive(o) && o.team !== 0 && !o.prey && !(o.calm && !o.slink) && !HU.truce[o.team]) d = Math.min(d, Math.hypot(o.x - HU.cmd.x, o.y - HU.cmd.y)); return Math.round(d); })()"
# a raid brought to the fire at once: its bands set down just outside the gate, so that they are there in the flesh
RAID = """(k => { const S = HS; S.raid = null; for (const r of S.rivals) { r.cd = 0; r.truce = 0; r.out = 0; } for (let i = 3; i < 9; i++) delete HU.truce[i]; const R = hRaidStart(k, 0); if (!R) return null;
  for (const g of R.groups) { g.wait = 0; g.x = hGateX(g.side) + g.side * 300; g.y = 184; g.pi = g.pts.length; } for (let i = 0; i < 40 && R.st !== 'on'; i++) tick(); return [R.k, R.n0, R.st, R.units.length]; })"""

t = Town()
t.grow(); t.step(200)
t.js("HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; HS.witch.told.bolt = 1; for (const a of HS.army) { a.tr = 0; } for (let i = 0; i < 60; i++) tick()")
mid = t.js("hMid()"); fire = t.js("HPLAN.fire")

# ---------------- one calendar ----------------
# five points over two days: the town's day, the pause menu's line, what the realm's book writes at its head and the newest
# log line's day all agree, before and after a fall. Neither the menu nor the book names the hour: the light says it
SAME = """(() => { hLog('a line for the calendar ' + HU.t, '#fff'); const d = hTownDay(), hw = hHourWord(), y = hYearLine(), L = TOWN.log[0], on = HS.realm.on, tab = HRUI.tab, open = UI.open, d0 = drawText, W = [];
  drawText = function (c, s) { W.push(String(s)); return d0.apply(this, arguments); }; try { HS.realm.on = 1; HRUI.tab = 0; UI.open = 'realm'; render(1); } finally { drawText = d0; UI.open = open; HRUI.tab = tab; HS.realm.on = on; }
  const book = W.filter(s => /^day \\d/.test(s)); return { d, hw, y, book, log: L.d, ok: y.startsWith('DAY ' + d + ' - ') && !y.includes(hw) && L.d === d && book.length === 1 && book[0] === 'day ' + d }; })()"""
pts = []
t.js("G.clock = .3; HS.dayP = undefined; for (let i = 0; i < 3; i++) tick()")
d0 = t.js("hTownDay()")
for k in range(5):
    pts.append(t.js(SAME))
    t.js("G.clock = (G.clock + .45) % 1; for (let i = 0; i < 3; i++) tick()")
    if k == 2: t.js(FALL)
d1 = t.js("hTownDay()")
t.check('the town, the pause menu, the realm\'s book and the log all say the same day, at five points over two days, a fall among them; and neither the menu nor the book names the hour', all(p['ok'] for p in pts) and d1 == d0 + 2, [d0, d1, pts])
# the day turns at dawn, not at midnight
t.js("G.clock = BALANCE_CONFIG.calendar.dawn - .02; HS.dayP = undefined; for (let i = 0; i < 3; i++) tick()")
d2 = t.js("hTownDay()"); t.js("G.clock = BALANCE_CONFIG.calendar.dawn + .02; for (let i = 0; i < 3; i++) tick()"); d3 = t.js("hTownDay()")
t.check('the day turns at dawn', d3 == d2 + 1, [d2, d3, t.js("BALANCE_CONFIG.calendar.dawn")])
# a fall moves neither the clock nor the day; the wound timers and the next raid are not jumped either
t.js("G.clock = .5; for (let i = 0; i < 3; i++) tick(); HS.army[0].w = 3000; HS.nextRaid = 9000")
c0 = t.js("[G.clock, hTownDay(), HS.army[0].w, HS.nextRaid]")
n = 0
for k in range(4): n += t.js(FALL); t.js("(%s)(%s)" % (GO, json.dumps([mid, fire + 40, 2])))
c1 = t.js("[G.clock, hTownDay(), HS.army[0].w, HS.nextRaid]")
t.check('four falls move neither the clock nor the day (the clock goes only as far as the ticks of lying there), and the wounds and the next raid keep their time', c1[1] == c0[1] and 0 <= c1[0] - c0[0] < .04 and c0[2] - c1[2] <= n + 60 and c0[3] - c1[3] <= n + 60, [c0, c1, n])
# the moon's day is the HUD's day: five falls on the day before, and the moon still rises at dusk of its day
o = t.js("""(() => { const M = BALANCE_CONFIG.moon; HS.day = M.first - 1; HS.dayP = undefined; HS.fuel = 1; HS.low = 0; HS.raid = null; G.clock = .5; for (let i = 0; i < 3; i++) tick(); return [hTownDay(), HS.endg && HS.endg.moon]; })()""")
for k in range(5): t.js(FALL); t.js("(%s)(%s)" % (GO, json.dumps([mid, fire + 40, 2])))
m = t.js("""(() => { const M = BALANCE_CONFIG.moon, d0 = hTownDay(); G.clock = BALANCE_CONFIG.calendar.dawn + .02; for (let i = 0; i < 3; i++) tick(); const d1 = hTownDay(); G.clock = M.from + .01; for (let i = 0; i < 6; i++) tick();
  const E = HS.endg; return [d0, d1, M.first, E && E.moon, E && E.moonDay]; })()""")
t.check('five falls the day before do not move the moon: it rises at dusk of its own day', m[0] == m[2] - 1 and m[1] == m[2] and m[3] == 1 and m[4] == m[2], [o, m])
t.js("(() => { const E = HS.endg; if (E) { E.moon = 0; } HEND.horde.forEach(u => u.gone = true); HEND.horde.length = 0; HS.raid = null; for (const u of HU.list) if (u.team !== 0 && u !== HU.cmd) u.gone = true; G.clock = .3; for (let i = 0; i < 30; i++) tick(); })()")

# ---------------- where you wake ----------------
# at home: by the fire, with a moment of grace and the weary mark
t.js("(%s)(%s)" % (GO, json.dumps([mid + 20, fire + 30, 2]))); t.js("HS.weary = 0")
n = t.js(FALL); w = t.js(WHERE)
F = t.js("BALANCE_CONFIG.fall")
t.check('a fall by the fire wakes you by the fire (' + str(F['down']) + ' ticks later), with grace, and weary', n <= F['down'] + 5 and w['d'] < 120 and w['st'] == 'idle' and w['grace'] >= 170 and 'YOU WAKE BY THE FIRE' in w['ban'] and w['weary'], [n, w])
t.check('the grace is at least three seconds (' + str(F['grace']) + ' ticks)', F['grace'] >= 180, F)
# at the gate, and 600 px out: home
for dx, name in [(t.js("hTownHalf()") - 10, 'at the gate'), (600, '600 px out')]:
    t.js("(%s)(%s)" % (GO, json.dumps([mid + dx, 184, 2])))
    n = t.js(FALL); w = t.js(WHERE)
    t.check('a fall ' + name + ' wakes you at home', w['d'] < 300 and w['st'] == 'idle' and w['grace'] > 0, w)
# by a lit waystone: only inside its own safe ground, nearer it than home, with nothing hostile holding a place beside it
S0 = t.js("""(() => { const far = s => !HC.sites.some(q => q.kind !== 'grove' && Math.hypot(q.x - s.x, q.y - s.y) - (q.r || 0) < BALANCE_CONFIG.fall.stoneNear + 100) && Math.hypot(s.x - hMid(), s.y - HPLAN.fire) > 1400;
  const s = HC.way.stones.find(far) || HC.way.stones[0]; HS.way.lit[s.reg] = hTownDay(); hWayKeptFix(); HS.seen[s.reg] = 1;
  for (const q of HC.sites) if (Math.hypot(q.x - s.x, q.y - s.y) - (q.r || 0) < BALANCE_CONFIG.fall.stoneNear + 100) { const L = hLandOf(q); L.c = Math.max(.01, worldDays()); L.n = 0; L.left = null; const V = HSITE.live[q.id]; if (V) { for (const w of V.units) w.gone = true; delete HSITE.live[q.id]; } }
  for (const u of HU.list) if (u.team !== 0 && u !== HU.cmd && Math.hypot(u.x - s.x, u.y - s.y) < 900) u.gone = true; for (let k = 1; k < 30; k++) HU.truce[k] = 1;
  const a = Math.atan2(s.y - HPLAN.fire, s.x - hMid()); return [s.x, s.y, s.reg, Math.round(s.x + Math.cos(a) * 300), Math.round(s.y + Math.sin(a) * 300), hWayFoul(s)]; })()""")
t.js("(%s)(%s)" % (GO, json.dumps([S0[3], S0[4], 2])))
n = t.js(FALL); w = t.js(WHERE); ds = t.js("Math.round(Math.hypot(HU.cmd.x - %d, HU.cmd.y - %d))" % (S0[0], S0[1]))
sq = t.js("HARMY.q.slice(0, 3).map((q, i) => { const P = hPostFor(i); return [HS.sq[i].o, Math.round(Math.hypot(q.ax - P[0], q.ay - P[1]))]; })")
t.check('a fall 300 px from a lit, clear waystone far from home wakes you by the stone, with grace; and the squads are at their posts', not S0[5] and ds < 80 and w['grace'] > 0 and 'YOU WAKE BY THE WAYSTONE' in w['ban'] and all(q[0] == 'post' and q[1] < 60 for q in sq), [S0, ds, w, sq])
# (and the road can be taken from it: the fall never lands you by a stone you cannot leave)
t.js("(%s)(%s)" % (GO, json.dumps([S0[0], S0[1] + 18, 2])))
bar = t.js("hTravelBar()"); lab = t.js("HWD.near ? HWD.near.label : null")
t.check('the road can be taken from the stone you woke by', bar == '' and lab and 'road' in lab, [bar, lab])
# a stone with an outlaw camp beside it is no place to wake: it is foul
f = t.js("""(() => { const s = HC.way.stones.find(s => s.reg === %d), q = HC.sites.find(q => q.kind === 'camp' || q.kind === 'den') || HC.sites[0], L = hLandOf(q); const x0 = q.x, y0 = q.y, c0 = L.c, n0 = L.n; q.x = s.x + 200; q.y = s.y; L.c = 0; L.n = 3; L.left = null; const V0 = HSITE.live[q.id]; delete HSITE.live[q.id];
  const foul = hWayFoul(s), wake = hWayWakeAt(s.x + 100, s.y, 1e9), held = hSiteHeld(q).length; q.x = x0; q.y = y0; L.c = c0; L.n = n0; if (V0) HSITE.live[q.id] = V0; return [foul, wake && wake.s === s, held]; })()""" % S0[2])
t.check('a waystone with something hostile holding a place beside it is no place to wake', f[0] and not f[1] and f[2] > 0, f)
t.js("HU.truce = {}; for (let i = 0; i < 5; i++) tick()")

# ---------------- the pause menu's way home ----------------
t.js("(%s)(%s)" % (GO, json.dumps([mid, 184 + 420, 2])))
acts = t.js("pauseActs(false).map(a => a.l)")
t.check("the pause menu offers RETURN TO THE HEARTH in the hearth game (and not the old game's WAKE AT THE FIRE)", 'RETURN TO THE HEARTH' in acts and 'WAKE AT THE FIRE' not in acts, acts)
t.key('Escape'); t.step(3); t.js("render(1); render(1)")
tags = [q for q in t.tags() if q[0] == 'btn:RETURN TO THE HEARTH']
t.check('Escape opens it, and the button is there to be clicked', t.js("UI.open") == 'pause' and len(tags) == 1, [t.js("UI.open"), [q[0] for q in t.tags()][:12]])
t.shot('hearth_pause_return.png')
food0 = t.js("HS.stock.food")
if tags: t.click(tags[0][1], tags[0][2])
t.step(3)
ok = t.until("HU.cmd.st === 'idle' && !HWD.road && Math.hypot(HU.cmd.x - hMid(), HU.cmd.y - HPLAN.fire) < 160", 400, 5)
w = t.js(WHERE); food1 = t.js("HS.stock.food")
t.check('clicked, it puts you by the fire within a few seconds, for a little of the town\'s food, with grace', ok and w['d'] < 160 and w['grace'] > 0 and F['home']['food'] <= food0 - food1 <= F['home']['food'] + 2 and t.js("UI.open") is None, [ok, w, food0, food1])

# ---------------- the death loop ----------------
# raiders at the fire, the army abed, the warden felled: they wake out of reach, not into their arms
t.js("for (const a of HS.army) { a.w = 3000; if (a.u) { a.u.gone = true; a.u = null; } } for (const k of HS.kin) if (k.u) { k.u.gone = true; k.u = null; } HS.kin.length = 0; for (let i = 0; i < 5; i++) tick()")
worst = []; chain = 0
for rep in range(3):
    r = t.js("(%s)('assault')" % RAID)
    if not r or r[2] != 'on':
        t.check('a raid can be brought to the fire for the death loop (replay %d)' % rep, False, r); break
    t.js("for (const u of HS.raid.units) if (hAlive(u)) { u.x = u.px = hMid() + ((u.id * 37) % 80) - 40; u.y = u.py = HPLAN.fire + 20 + ((u.id * 13) % 30); u.inv = 0; } TOWN.ask = null")
    t.js("(%s)(%s)" % (GO, json.dumps([mid, fire + 24, 1])))
    falls = 0; near = []
    for k in range(4):
        n = t.js(FALL)
        if t.js("!!(TOWN.ask && TOWN.ask.fall)"):
            # the second fall in one raid: the choice stands and the day stands still; HIDE is taken
            paused = t.js("hearthSpeed()")
            opts = t.js("TOWN.ask.opts.map(o => o[0])")
            t.check('the second fall in a raid puts the choice up (pay, hide, fight on), and the day stands still for it (replay %d)' % rep, paused == 0 and any('HIDE' in o for o in opts) and any('PAY' in o for o in opts) and any('FIGHT' in o for o in opts), [paused, opts])
            t.js("TOWN.ask.opts.find(o => o[0].includes('HIDE'))[1]()"); t.step(2)
            t.js("let n = 0; while (n < 400 && (HWD.fall > 0 || HU.cmd.st === 'down')) { tick(); n++; }")
        falls += 1
        d = t.js(NEAR); near.append(d)
        # then: no fall within 600 ticks of waking, left alone
        fell = t.js("(() => { let f = 0; for (let i = 0; i < 600; i++) { tick(); if (HWD.fall > 0 || HU.cmd.st === 'down') { f = 1; break; } } return f; })()")
        if fell: chain += 1
        if t.js("!HS.raid || HS.raid.st !== 'on'"): break
    worst.append([falls, near, chain])
    t.check('replay %d: every wake is at least 250 px from the nearest raider, and no fall comes within 10 s of waking' % rep, all(d >= 250 for d in near) and chain == 0, [falls, near, chain])
    t.js("(() => { const R = HS.raid; if (R) { for (const u of R.units) u.gone = true; hRaidEnd(R); } HS.raid = null; TOWN.ask = null; TOWN.report = null; TOWN.repq = []; for (let i = 0; i < 30; i++) tick(); })()")
t.js("(%s)(%s)" % (GO, json.dumps([mid, fire + 40, 2])))
# a lost raid ends, and is told: the hearth sacked (or paid off), the card up, within a few thousand ticks of the hiding
r = t.js("(%s)('assault')" % RAID)
t.js("for (const u of HS.raid.units) if (hAlive(u)) { u.x = u.px = hMid() + ((u.id * 37) % 80) - 40; u.y = u.py = HPLAN.fire + 20 + ((u.id * 13) % 30); } TOWN.ask = null; TOWN.report = null; TOWN.repq = []")
t.js(FALL); t.js("(%s)(%s)" % (GO, json.dumps([mid, fire + 24, 1]))); t.js(FALL)
if t.js("!!(TOWN.ask && TOWN.ask.fall)"): t.js("TOWN.ask.opts.find(o => o[0].includes('HIDE'))[1]()")
t0 = t.js("HU.t")
ended = t.until("!HS.raid", 5400, 30)
rep = t.js("(() => { const r = TOWN.report || TOWN.repq[0]; return r && { title: r.title, lines: r.lines.map(l => l[0]) }; })()")
t.check('an unwinnable raid ends within 5,400 ticks of the second fall, with a card that tells what was lost', ended and rep and rep['title'] in ('THE HEARTH WAS SACKED', 'THEY TOOK THE PAYMENT', 'THEY ARE GONE', 'THE RAID IS BROKEN') and any('taken' in l or 'paid' in l or 'fire' in l or 'came' in l for l in rep['lines']), [ended, t.js("HU.t") - t0, rep])
t.shot('hearth_raid_lost_card.png')
# husks on the wake spot by night, and a wolf pack: one fall at most, and the wake clear of them
t.js("TOWN.report = null; TOWN.repq = []; TOWN.ask = null; for (const u of HU.list) if (u.team !== 0 && u !== HU.cmd) u.gone = true; G.clock = .8; for (let i = 0; i < 10; i++) tick()")
t.js("(%s)(%s)" % (GO, json.dumps([mid, fire + 24, 1])))
t.js("hHusk(hMid() + 8, HPLAN.fire + 18, 2, 0); hHusk(hMid() - 10, HPLAN.fire + 22, 2, 0)")
t.js(FALL)
d = t.js(NEAR); falls = t.js("(() => { let f = 0; for (let i = 0; i < 1800; i++) { tick(); if (HWD.fall === 1) f++; } return f; })()")
t.check('two husks on the spot you fell: you wake clear of them, and fall at most once more in 30 s', d >= 250 and falls <= 1, [d, falls])
t.js("for (const u of HU.list) if (u.team !== 0 && u !== HU.cmd) u.gone = true; G.clock = .3; for (let i = 0; i < 10; i++) tick()")
t.js("(%s)(%s)" % (GO, json.dumps([mid, fire + 24, 1])))
t.js("hWildBand('wolf', 3, hMid(), HPLAN.fire + 30, 2, { st: 'hunt', dark: 1 })")
t.js(FALL)
d = t.js(NEAR); falls = t.js("(() => { let f = 0; for (let i = 0; i < 3600; i++) { tick(); if (HWD.fall === 1) f++; } return f; })()")
t.check('a wolf pack parked where you fell: you wake clear of them, and fall at most once in a minute with no hand on the keys', d >= 250 and falls <= 1, [d, falls])
t.js("for (const u of HU.list) if (u.team !== 0 && u !== HU.cmd) u.gone = true; for (let i = 0; i < 10; i++) tick()")

# ---------------- the way home when the town is hit ----------------
t.js("for (const a of HS.army) a.w = 0; hArmyRecall(); TOWN.ask = null; TOWN.report = null; TOWN.repq = []; for (let i = 0; i < 30; i++) tick()")
# (1,200 px out along the road, where nothing hostile is about: a world may put a den or a band by the road just there)
# (and none of the country's places that are lived in, a camp or a den, within reach: they put their people down only when you come near)
far = t.js("(() => { let best = null, bs = -1e9; for (const [dx, dy] of [[1200, 184], [-1200, 184], [1200, 150], [-1200, 150], [1250, 220], [-1250, 220], [1300, 184], [-1300, 184], [1150, 260], [-1150, 260], [1350, 120], [-1350, 120]]) { const x = hMid() + dx; let sc = 1e9; hNear(x, dy, 340, o => { if (hAlive(o) && o.team !== 0) sc = min(sc, hypot(o.x - x, o.y - dy) - 340); }); for (const s of HC.sites) if (s.kind !== 'grove' && !hLandOf(s).c && !hLandOf(s).own) sc = min(sc, hypot(s.x - x, s.y - dy) - s.r); if (sc > bs) { bs = sc; best = [x, dy, round(sc)]; } } return best; })()")
t.js("(%s)(%s)" % (GO, json.dumps([far[0], far[1], 2])))
r = t.js("(%s)('assault')" % RAID)
# (the road's luck kept from putting a band down by the warden while the raid is awaited: what is checked is the way home)
# (and whatever of the country's own comes out at the warden there while the raid is awaited is sent off: a camp a way
# off puts its people down as you come near it, and a band at the warden's side rightly bars the road; it is the raid
# at home, and the road home from it, that is checked)
CLEAR = "for (const o of HU.list) if (o.team !== 0 && !o.raid && hAlive(o) && Math.hypot(o.x - HU.cmd.x, o.y - HU.cmd.y) < 600) o.gone = true"
seen = t.until("(HWAY.beat = HU.t, (() => { %s })(), HS.raid && HS.raid.seen)" % CLEAR, 1200, 5)
al = t.js("(() => { for (let i = 0; i < 120; i++) { HWAY.beat = HU.t; %s; tick(); } render(1); return [HWD.alert, %s, hRaidFar()]; })()" % (CLEAR, SUB))
t.check('a raid at home reaches you 1,200 px away: an alert with the way home within 2 s', seen and al[0] and any(s and 'home lies' in s for s in al[1]) and al[2], al)
t.js("render(1); render(1)"); t.shot('hearth_raid_alert_far.png')
t.check('no button on the raid\'s plate (kept plain: 63-calm.js)', not [q for q in t.tags() if q[0] == 'btn:RETURN TO THE HEARTH'], [q[0] for q in t.tags()][:16])
t.key('Escape'); t.step(3); t.js("render(1); render(1)")
tags = [q for q in t.tags() if q[0] == 'btn:RETURN TO THE HEARTH']
t.check('RETURN TO THE HEARTH is offered on the pause menu (Escape) in a raid', t.js("UI.open") == 'pause' and len(tags) == 1, [t.js("UI.open"), t.js("TOWN.ask && TOWN.ask.title"), t.js("hRaidFar()"), [q[0] for q in t.tags()][:16]])
NEARBY = "(() => { const c = HU.cmd, out = []; hNear(c.x, c.y, 400, o => { if (hAlive(o) && o.team !== 0) out.push([o.pk || o.kind, o.team, Math.round(Math.hypot(o.x - c.x, o.y - c.y)), !!o.raid, !!o.calm, o.sq && o.sq.wb ? o.sq.wb.st : '']); }); return out; })()"
t.check("the road home can be taken in a raid (and only that road)", t.js("hTravelBar({ k: 'home' })") == '' and 'raid' in t.js("hTravelBar({ k: 'stone' })"), [t.js("hTravelBar({ k: 'home' })"), t.js("hTravelBar({ k: 'stone' })"), t.js(NEARBY), far])
if tags: t.click(tags[0][1], tags[0][2])
ok = t.until("HU.cmd.st !== 'down' && !HWD.road && (HWD.in || Math.hypot(HU.cmd.x - hMid(), HU.cmd.y - HPLAN.fire) < 220)", 900, 5)
w = t.js(WHERE)
t.check('it puts you in the keep or by the fire within 15 s, with full breath and grace', ok and (w['inKeep'] or w['d'] < 220) and w['grace'] > 0 and t.js("HU.cmd.stam") >= 99, [ok, w])
t.js("(() => { const R = HS.raid; if (R) { for (const u of R.units) u.gone = true; hRaidEnd(R); } HS.raid = null; for (let i = 0; i < 30; i++) tick(); })()")
t.done()
