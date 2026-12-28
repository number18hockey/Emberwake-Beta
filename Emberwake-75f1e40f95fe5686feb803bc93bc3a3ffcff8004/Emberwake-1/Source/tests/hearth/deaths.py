# A soldier's death is final. Whoever falls in front of you is dead there and then: nobody lies waiting for a hand (no
# cross, no ring, no word, nothing on the corner map, nothing for E to do), the end of a raid gives nobody back, and
# neither does a save taken that moment and loaded again. Their bar goes from their squad's row on the strip before your
# eyes, red and sinking, with the bars after it closing up; and the row itself once the last of the squad is gone. What can
# be done is done before that: a medic goes to whoever is badly hurt and still standing, and binds more of a wound the
# better they are at it; the warden binds them too (E); and in a war-wise squad two go and stand between the foe and
# whoever has stepped back hurt.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

RAID = """(k => { const S = HS; S.raid = null; for (const r of S.rivals) { r.cd = 0; r.truce = 0; r.out = 0; } for (let i = 3; i < 9; i++) delete HU.truce[i]; const R = hRaidStart(k, 0); if (!R) return null;
  for (const g of R.groups) { g.wait = 0; g.x = hGateX(g.side) + g.side * 300; g.y = 184; g.pi = g.pts.length; } for (let i = 0; i < 40 && R.st !== 'on'; i++) tick(); return [R.k, R.n0, R.st, R.units.length]; })"""
# a blow that would have put them down: what is left of them
FALL = """(n => { const a = HS.army.find(a => a.n === n), u = a && a.u; if (!u || !hAlive(u)) return null; const f0 = HS.fallen.length; window.__body = u; hFell(u, null);
  return { dead: !!u.dead, on: HS.army.some(a => a.n === n), book: !!u.a, stone: HS.fallen.slice(-1)[0], more: HS.fallen.length - f0, x: Math.round(u.x), y: Math.round(u.y) }; })"""
# the bars of a row of the strip as the next frame draws it: [x, height, colour] of each, in the strip's own points
BARS = """(i => { const got = [], P = CanvasRenderingContext2D.prototype, f = P.fillRect, s = hArmyStrip; let on = null, row = 0; const rows = [];
  for (let k = 0; k < 4; k++) if (hSquadRows(k).length || HBARS.lost.some(g => g.i === k)) rows.push(k);
  window.hArmyStrip = function (c, x, y) { on = [x, y]; try { return s.apply(this, arguments); } finally { on = null; } };
  P.fillRect = function (x, y, w, h) { if (on && w <= 3 && w >= 1 && x >= on[0] + 20 && h >= 1 && h <= 6) { const k = Math.floor((y - on[1] - 1) / 13); if (rows[k] === i && y - on[1] - 1 - k * 13 >= 3 && y + h - on[1] - 1 - k * 13 <= 9) got.push([x - on[0], h, String(this.fillStyle)]); } return f.apply(this, arguments); };
  try { render(1); } finally { P.fillRect = f; window.hArmyStrip = s; } return got; })"""
SEEN = """(() => { const got = [], D = drawText; window.drawText = function (c, s) { got.push(String(s)); return D.apply(this, arguments); }; try { render(1); render(1); } finally { window.drawText = D; } return got; })()"""
QUIET = "TOWN.report = null; TOWN.repq = []; TOWN.ask = null; G.banner = null; G.bannerQ.length = 0"
RED = ('#c23a30', '#ffb0a6')
# the nearest ground to the fire with nothing at all standing on it for r px each way
OPEN = """(r => { for (let k = 0; k < 2500; k++) { const a = k * 2.4, d = 40 + k * .5, x = hMid() + cos(a) * d * 1.8, y = 184 + sin(a) * d; let ok = 1; for (let i = -r; i <= r && ok; i += 7) for (let j = -r * .6; j <= r * .6 && ok; j += 7) if (hFree(x + i, y + j, 5, 0)) ok = 0; if (ok) return [Math.round(x), Math.round(y)]; } return null; })"""

t = Town()
t.grow(); t.step(200)
t.js("HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; HS.witch.told.bolt = 1; HS.day = Math.max(HS.day, 3); HU.cmd.inv = 1e9; HS.army.forEach((a, i) => { a.tr = 0; a.day = 1; a.n = ['Hale', 'Gwil', 'Tamsin', 'Bryn', 'Orla', 'Wat'][i]; if (a.u) a.u.name = a.n; }); for (let i = 0; i < 60; i++) tick(); " + QUIET)
rows = t.js("[0, 1, 2].map(i => hSquadRows(i).map(a => a.n))")
t.js("window.__marks = 0; { const m = hDownMark; window.hDownMark = function () { __marks++; return m.apply(this, arguments); }; }; render(1); render(1)")

# ---------------- one falls ----------------
first = rows[0][0]; n0 = len(rows[0])
b0 = t.js("(%s)(0)" % BARS)
r = t.js("(%s)(%s)" % (FALL, json.dumps(first)))
t.check('a soldier who falls is dead there and then: off the roll, out of the book, a name on the stones', r is not None and r['dead'] and not r['on'] and not r['book'] and r['more'] == 1 and r['stone'][0] == first, r)
t.js("(([x, y]) => { const u = HU.cmd; u.x = u.px = x + 9; u.y = u.py = y + 3; u.st = 'idle'; TOWN.camX = x; TOWN.camY = y; TOWN.snap = 1; render(1); hNearScan(); })(%s)" % json.dumps([r['x'], r['y']]))
lab = t.js("HWD.near ? HWD.near.label : ''"); words = t.js(SEEN)
t.check('beside where they lie E has nothing for them, no word or cross is on the screen, and nobody anywhere lies waiting', first not in lab and 'down' not in lab and not any(' DOWN' in w for w in words) and t.js("__marks") == 0 and not t.js("HU.list.some(u => u.st === 'down')"), [lab, [w for w in words if 'DOWN' in w], t.js("__marks")])
t.js(QUIET); t.step(1500)
gone = t.js("[HS.army.some(a => a.n === %s), HS.army.length, HU.list.some(u => u === __body && !u.gone && hAlive(u))]" % json.dumps(first))
t.check('twenty-five seconds on they are as dead as they were', gone[0] is False and gone[2] is False, gone)

# ---------------- the bar goes ----------------
sq = next(i for i, L in enumerate(rows) if i > 0 and len(L) >= 2)
two = t.js("hSquadRows(%d).map(a => a.n)" % sq)
a0 = t.js("(%s)(%d)" % (BARS, sq)); xs = sorted({b[0] for b in a0})
t.js("(%s)(%s)" % (FALL, json.dumps(two[0])))
t.js("render(1)")
a1 = t.js("(%s)(%d)" % (BARS, sq)); t.shot('hearth_deaths_bar.png'); t.step(20); a2 = t.js("(%s)(%d)" % (BARS, sq)); t.step(40); a3 = t.js("(%s)(%d)" % (BARS, sq))
red = [[b for b in a if b[2] in RED] for a in (a0, a1, a2, a3)]
at = lambda a: sorted({b[0] for b in a if b[2] not in RED and b[2] not in ('#120d1f', '#ff9a8a')})
t.check('the bar of one who dies turns red in their squad\'s row where it stood, and sinks', not red[0] and red[1] and red[1][0][0] == xs[0] and red[2] and red[2][0][1] < red[1][0][1], [xs, red])
t.check('the bars after it close up over where it was, and in under a second it is gone', len(xs) == len(two) and not red[3] and at(a3) == xs[:len(two) - 1] and at(a1)[0] > xs[0], [xs, at(a1), at(a2), at(a3)])
r0 = t.js("hStripRows()")
for n in two[1:]:
    t.js("(%s)(%s)" % (FALL, json.dumps(n)))
t.js("render(1)"); r1 = t.js("hStripRows()"); t.step(60); r2 = t.js("hStripRows()")
t.check('the last of a squad: its row stands until their bar has gone from it, and then goes too', r1 == r0 and r2 == r0 - 1, [r0, r1, r2])
t.js("(n => { const a = HS.army.find(a => a.sq !== 2 && a.u) || HS.army[0]; window.__mv = a.n; render(1); a.sq = a.sq === 0 ? 1 : 0; render(1); })()")
t.check('one who is only moved to another squad leaves no such bar', t.js("HBARS.lost.length") == 0, t.js("HBARS.lost"))

# ---------------- a raid's end gives nobody back ----------------
t.js("""(() => { for (let i = 0; i < 6; i++) { HS.army.push({ id: ++HS.aid, n: ['Ivo', 'Joan', 'Kit', 'Lena', 'Mab', 'Ned'][i], sk: 1, c: ['blade', 'pike', 'blade', 'bow', 'blade', 'pike'][i], xp: 0, hp: 1, sq: i % 2, tr: 0, k: 0, w: 0, u: null, aw: 0, day: 1, raids: 0 }); } for (let i = 0; i < 30; i++) tick(); })()""")
t.js(QUIET)
r = t.js("(%s)('probe')" % RAID)
t.check('a probe comes', r is not None and r[2] == 'on', r)
t.js("(%s)('Ivo')" % FALL); t.js("(%s)('Joan')" % FALL)
left = t.js("HS.army.map(a => a.n)")
t.js("for (const u of HS.raid.units) if (hAlive(u)) { u.hp = 0; u.dead = true; u.deadT = 0; }")
t.until("!HS.raid || HS.raid.st === 'end'", 2400, 10)
rep = t.js("TOWN.report ? [TOWN.report.title, TOWN.report.lines.map(l => l[0])] : null")
t.check('the raid beaten, the two who fell are named as dead and nobody was carried home', rep is not None and any(l.startswith('dead: ') and 'Ivo' in l and 'Joan' in l for l in rep[1]) and not any('carried home' in l for l in rep[1]), rep)
now = t.js("HS.army.map(a => a.n)")
t.check('and they do not come back', not ({'Ivo', 'Joan'} & set(now)) and set(now) <= set(left), [left, now])

# ---------------- a save taken that moment ----------------
t.js(QUIET); t.js("(%s)('Kit')" % FALL)
t.js("G.dirty = true; saveWorld(true)"); t.pg.wait_for_timeout(800); t.reload(); t.step(3)
s = t.js("[HS.army.some(a => a.n === 'Kit'), HS.fallen.some(f => f[0] === 'Kit'), HS.army.map(a => a.n)]")
t.check('saved as they fell and loaded again: dead still, their name on the stones', s[0] is False and s[1] is True and len(s[2]) >= 3, s)
t.js("HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; HU.cmd.inv = 1e9; " + QUIET)

# ---------------- what is done before that: the medic ----------------
# (three hurt mates by a medic in turn, as a medic, from veteran and from champion: how much of a life one binding gives, and
# how long until the next. A squad with nobody in it goes back to its post, so it is told to hold again each time)
M = t.js("BALANCE_CONFIG.army.medic")
AT = '(' + json.dumps(t.js(OPEN + '(56)') or [0, 0]) + ')'
got = t.js("""(([fx, fy]) => { const S = HS, out = []; for (const u of HU.list) if (u !== HU.cmd && u.a) u.gone = true; S.army.length = 0; HU.cmd.x = HU.cmd.px = hMid() - 120; for (let i = 0; i < 4; i++) tick();
  S.sq[0] = hSqBlank(); S.sq[0].o = 'hold'; S.sq[0].x = fx; S.sq[0].y = fy; hArmyBegin();
  for (const lv of [0, 2, 3]) { for (const u of HU.list) if (u !== HU.cmd && u.a) u.gone = true; S.army.length = 0; tick(); Object.assign(S.sq[0], { o: 'hold', x: fx, y: fy }); hArmyBegin();
    const mk = (n, c, xp) => { const a = { id: ++S.aid, n, sk: 1, c, xp, hp: 1, sq: 0, tr: 0, k: 0, w: 0, u: null, aw: 0, day: 1, raids: 0 }; S.army.push(a); return a; };
    const med = mk('Med', 'medic', HRANK_XP[lv]), hurt = mk('Hurt', 'blade', 0); tick(); if (!med.u || !hurt.u) { out.push(null); continue; }
    med.u.x = med.u.px = fx; med.u.y = med.u.py = fy; hurt.u.x = hurt.u.px = fx + 30; hurt.u.y = hurt.u.py = fy; hurt.u.hp = hurt.u.maxhp * .2; const h0 = hurt.u.hp; let t0 = 0, first = 0, t1 = 0, h1 = 0;
    for (let k = 0; k < 900 && !t1; k++) { const b = hurt.u.hp; hurt.u.hurtT = HU.t; tick(); const d = hurt.u.hp - b; if (d > hurt.u.maxhp * .1) { if (!t0) { t0 = k; first = d / hurt.u.maxhp; hurt.u.hp = hurt.u.maxhp * .2; hurt.u.healT = 0; } else t1 = k; } }
    out.push([med.u.medic, Math.round(first * 100) / 100, t0, t1 - t0, hurt.u.x - med.u.x]); }
  return out; })""" + AT)
t.check('a medic goes to whoever is badly hurt and binds a share of a life: more, and sooner again, from veteran and from champion', all(got) and [g[0] for g in got] == [1, 2, 3] and all(abs(g[1] - b) <= .02 for g, b in zip(got, M['bind'])) and all(abs(g[3] - e) <= 12 for g, e in zip(got, M['every'])), [got, M, AT])

# (and on the march, where the hurt walk on and the medic has to keep up with them)
m = t.js("""(([fx, fy]) => { const S = HS, q = HARMY.q[0], med = S.army.find(a => a.n === 'Med').u, hurt = S.army.find(a => a.n === 'Hurt').u; let n = 0, far = 0; hurt.hp = hurt.maxhp * .2; hurt.healT = 0; hOrder('hold', fx - 420, fy, null, 1);
  for (let k = 0; k < 480; k++) { const b = hurt.hp; hurt.hurtT = HU.t; tick(); if (hurt.hp - b > hurt.maxhp * .1) { n++; hurt.hp = hurt.maxhp * .2; hurt.healT = 0; } if (k > 30) far = Math.max(far, hypot(med.x - hurt.x, med.y - hurt.y)); }
  return [n, Math.round(far), Math.round(hurt.x - fx)]; })""" + AT)
t.check('... and keeps up with the hurt on the march, binding them as they go', m[0] >= 3 and m[1] < 40 and m[2] < -150, m)
t.js("(([fx, fy]) => { Object.assign(HS.sq[0], { o: 'hold', x: fx, y: fy }); HARMY.q[0].units.slice().forEach((u, i) => { u.x = u.px = fx + i * 14; u.y = u.py = fy; }); hArmyBegin(); for (let i = 0; i < 30; i++) tick(); })" + AT)

# ---------------- the warden's own hands ----------------
t.js("(() => { const a = HS.army.find(a => a.n === 'Hurt'), u = a.u, c = HU.cmd; a.bindT = 0; for (const o of HS.army) if (o !== a && o.u) { o.u.gone = true; } HS.army = HS.army.filter(o => o === a); u.hp = u.maxhp * .3; c.x = c.px = u.x + 8; c.y = c.py = u.y + 2; c.st = 'idle'; HWD.act = null; hNearScan(); })()")
lab = t.js("HWD.near ? HWD.near.label : ''"); h0 = t.js("HS.army[0].u.hp / HS.army[0].u.maxhp")
t.pg.keyboard.down('KeyE'); t.step(60); t.pg.keyboard.up('KeyE'); t.step(2)
h1 = t.js("HS.army[0] && HS.army[0].u ? HS.army[0].u.hp / HS.army[0].u.maxhp : 0")
t.check('the warden, beside one who is hurt and standing, binds them (E held)', lab == "bind Hurt's wounds" and h1 - h0 >= .4, [lab, h0, h1])

# ---------------- a war-wise squad stands before its hurt ----------------
c = t.js("""(([fx, fy]) => { const S = HS; for (const u of HU.list) if (u !== HU.cmd) u.gone = true; S.army.length = 0; HU.cmd.x = HU.cmd.px = hMid() - 160; tick();
  S.sq[0] = hSqBlank(); Object.assign(S.sq[0], { o: 'hold', x: fx, y: fy, dl: 4 }); hArmyBegin(); const q = HARMY.q[0]; q.dl = 4;
  for (let i = 0; i < 4; i++) S.army.push({ id: ++S.aid, n: ['Ann', 'Bet', 'Cob', 'Dan'][i], sk: 1, c: 'blade', xp: 0, hp: 1, sq: 0, tr: 0, k: 0, w: 0, u: null, aw: 0, day: 1, raids: 0 }); for (let i = 0; i < 40; i++) tick();
  const w = hBeastUnit('wolf', fx + 90, fy, 2, { calm: 0 }); w.inv = 1e9; w.spd = 0; w.brain = () => {}; const f = S.army[3].u; f.hp = f.maxhp * .2; f.mor = 60; let n = 0, held = 0, on = 0;
  for (let k = 0; k < 240; k++) { w.x = w.px = fx + 90; w.y = w.py = fy; f.hurtT = HU.t; f.hp = Math.min(f.hp, f.maxhp * .3); tick(); const C = S.army.filter(a => a.u && a.u.cover === f).map(a => a.u); if (f.rest) on++; if (C.length) { n = Math.max(n, C.length); if (C.every(u => hypot(u.x - w.x, u.y - w.y) < hypot(f.x - w.x, f.y - w.y))) held++; } }
  return [q.dl, f.rest, on, n, held]; })""" + AT)
t.check('in a war-wise squad two go and stand between the foe and whoever has stepped back hurt', c[1] == 1 and c[3] == 2 and c[4] >= 60, c)
t.done()
