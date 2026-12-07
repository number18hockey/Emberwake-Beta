# Blows you can read, and what works together (game/16-hearth/50-combat.js; its hooks in 12-units.js, 28-witch.js,
# 15-warden.js and 14-view.js; its numbers in BALANCE_CONFIG.combat).
# Checked here: a foe's heavy blow winds up longer than its own kit says (a set piece keeps its own time), and every
# wind-up is kept so that it can be drawn; a foe's cut is marked on the ground as a cone and a thrust as a lane, filling as
# the blow comes, and a charge as a lane to the one charged (drawn without a fault, and not for one of yours, nor for a
# blow too quick to read); a set-piece mark lands on whoever of the other side is inside it when it fills, and not on
# anyone outside it, and is broken off when whoever made it is down or lets it go. Ignition: a foe cursed, or soaked in
# pitch, and set alight goes up (harm at once, fire on those about it, the curse or the pitch burnt off), not again on
# the same one at once, and a foe only alight does not; a fire pot sets alight what it bursts on. The oil: a blade of
# yours leaves pitch, and a heavy blow sets it alight, so that the oil and a heavy blow go up together. Shatter: a foe
# chilled and struck by a heavy blow of yours takes much more and reels, the chill broken, and a light blow does not.
# A shield in the warden's hand: arrows from in front are taken on it about half the time (never without it, never from
# behind), and the guard costs less breath. And the screen is drawn with all of it about, without a fault.
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

t = Town()
t.js("HS.fire = 1; HS.fuel = 1; HBESTS.t = 1e12; HS.nextRaid = 1e12; HS.come = 1e12; G.clock = .35"); t.step(10)
# out in the country, nobody about
t.js("""(() => { const c = HU.cmd, R = HC.regs.find(Q => !Q.home && Q.ring === 1); c.x = c.px = R.cx; c.y = c.py = R.cy + 200; c.inv = 0; c.hp = c.maxhp;
  TOWN.camX = c.x; TOWN.camY = c.y; TOWN.snap = 1; for (const u of HU.list) if (u !== c && u.team !== 0) u.gone = true; return 1; })()"""); t.step(2)
FOE = """((cls, dx, dy) => { const c = HU.cmd, u = hRaider(cls, c.x + dx, c.y + dy, 9, 3, 2, 1, { pk: cls, name: 'an outlaw' }); u.brain = null; u.ang = Math.atan2(c.y - u.y, c.x - u.x); return u; })"""
B = t.js("BALANCE_CONFIG.combat")

# ---------------- the wind-up, and its mark ----------------
r = t.js("(() => { const F = " + FOE + ", a = F('captain', 24, 0), s = F('spear', -26, 0), k = F('thief', 0, 30); for (const u of [a, s, k]) hAttack(u, u.ang, HU.cmd); return [[a.stT, a.windT, HKIT[a.kit].wind], [s.stT, HKIT.spear.wind], k.windT]; })()")
t.check('a foe\'s heavy blow winds up longer than its kit says, a thrust as its kit says, and each is kept to be drawn',
        r[0][0] == r[0][1] == round(r[0][2] * B['tele']['heavy']) and r[1][0] == r[1][1] and r[2] < B['tele']['min'], r)
r = t.js("(() => { const u = " + FOE + "('captain', 0, -30); u.fast = 52 / HKIT[u.kit].wind; u.onStrike = () => {}; hAttack(u, 0, HU.cmd); const w = u.stT; u.onStrike = null; u.fast = 0; return [w, 52]; })()")
t.check('a set piece (a slam) keeps its own time', r[0] == r[1], r)
# drawn: a cone for the axe, a lane for the spear, nothing for the knife; a charge's lane to the one charged
r = t.js("""(() => { const c = { n: [], save() {}, restore() {}, translate() {}, rotate() {}, beginPath() {}, moveTo() {}, closePath() {}, stroke() {}, strokeRect() {}, setLineDash() {}, ellipse() {},
    arc(x, y, r, a0, a1) { this.n.push(['arc', Math.round(r), Math.round((a1 - a0) * 100) / 100]); }, fill() {}, fillRect(x, y, w, h) { this.n.push(['rect', Math.round(w), Math.round(h)]); } };
  for (const u of HU.list) u.onScreen = u.team !== 0 || u === HU.cmd; hTeleMarks(c, 1); return c.n; })()""")
arcs = [q for q in r if q[0] == 'arc']; rects = [q for q in r if q[0] == 'rect']
want = t.js("[HKIT.axe.reach + 4, HKIT.axe.arc, HKIT.spear.lunge ? 10 : 7]")
t.check('on the ground: a cut is a cone as wide and as far as it reaches, a thrust a lane; a blow too quick to read is not marked',
        any(q[1] == want[0] and abs(q[2] - 2 * want[1]) < .02 for q in arcs) and any(q[2] == want[2] for q in rects) and len(arcs) == 4, [arcs, rects, want])
r = t.js("""(() => { const u = """ + FOE + """('brute', 90, 0), n = []; u.charging = 1; u.tgt = HU.cmd; u.st = 'idle'; u.onScreen = 1;
  const c = { save() {}, restore() {}, translate() {}, rotate() {}, setLineDash() {}, fillRect(x, y, w, h) { n.push([Math.round(w), h]); }, strokeRect() {}, beginPath() {}, arc() {}, fill() {}, stroke() {}, moveTo() {}, closePath() {} };
  for (const o of HU.list) if (o !== u) o.onScreen = 0; hTeleMarks(c, 1); u.gone = true; return [n, Math.round(hDist(u, HU.cmd))]; })()""")
t.check('a charge is a lane from the one charging to the one charged', len(r[0]) == 1 and abs(r[0][0][0] - r[1]) <= 1 and r[0][0][1] == 10, r)
r = t.js("""(() => { for (const u of HU.list) if (u.team !== 0) u.gone = true; HU.list = HU.list.filter(u => !u.gone); const c = HU.cmd, u = hRaider('spear', c.x + 20, c.y, 9, 3, 2, 1, { name: 'x' }); u.brain = null; u.ang = Math.PI;
  const s = hRaider('spear', c.x + 20, c.y + 8, 0, 0, 2, 1, { name: 'y' }); s.brain = null; hAttack(s, 0, null); s.onScreen = 1; u.onScreen = 0; let n = 0;
  const C = { save() {}, restore() {}, translate() {}, rotate() {}, setLineDash() {}, fillRect() { n++; }, strokeRect() {}, beginPath() {}, arc() { n++; }, fill() {}, stroke() {}, moveTo() {}, closePath() {} };
  hTeleMarks(C, 1); s.gone = true; u.gone = true; return n; })()""")
t.check('a blow of one of yours is not marked', r == 0, r)

# ---------------- set-piece marks ----------------
r = t.js("""(() => { const c = HU.cmd, by = """ + FOE + """('brute', 0, 0), inn = """ + FOE + """('brute', 30, 4), out = """ + FOE + """('brute', -30, 0); by.x = c.x - 60; by.y = c.y;
  inn.team = 0; out.team = 0; inn.x = by.x + 30; inn.y = by.y + 4; out.x = by.x - 30; out.y = by.y; hGridBuild(); let hit = [];
  hMark({ k: 'cone', x: by.x, y: by.y, a: 0, r: 44, arc: 1, t: 20, team: by.team, by, on: m => hMarkHits(m, o => hit.push(o === inn ? 'in' : o === out ? 'out' : '?')) });
  for (let i = 0; i < 25; i++) hComboTick(); const a = hit.slice(); hit = [];
  hMark({ k: 'ring', x: by.x, y: by.y, r: 40, t: 10, team: by.team, by, on: m => hMarkHits(m, o => hit.push(o === inn ? 'in' : o === out ? 'out' : '?')) }); by.hp = 0; by.dead = true;
  for (let i = 0; i < 15; i++) hComboTick(); const b = hit.slice(); let kept = 1;
  const k = hMark({ k: 'lane', x: c.x, y: c.y, a: 0, r: 60, w: 20, t: 10, team: 9, keep: () => kept, on: () => hit.push('lane') }); kept = 0; for (let i = 0; i < 15; i++) hComboTick();
  for (const u of [by, inn, out]) u.gone = true; return [a, b, hit, HCOMBO.marks.length]; })()""")
t.check('a mark lands on whoever of the other side is inside it when it fills, and nobody outside it', sorted(r[0]) == ['in'], r)
t.check('it is broken off when whoever made it is down, or lets it go', r[1] == [] and 'lane' not in r[2] and r[3] == 0, r)

# ---------------- ignition ----------------
r = t.js("""(() => { const u = """ + FOE + """('brute', 80, 60), v = """ + FOE + """('brute', 100, 66), h0 = u.hp, n0 = HCOMBO.n.ignite; u.calm = v.calm = 0; v.x = v.px = u.x + 20; v.y = v.py = u.y + 6; hGridBuild();
  hStatus(u, 'hex', 600, HU.cmd); hStatus(u, 'burn', 60, HU.cmd); tick(); tick(); const a = [HCOMBO.n.ignite - n0, u.ws.hex > HU.t, Math.round(h0 - u.hp), u.ws.burn > HU.t, !!(v.ws && v.ws.burn > HU.t)];
  hStatus(u, 'hex', 600, HU.cmd); hStatus(u, 'burn', 60, HU.cmd); tick(); tick(); a.push(HCOMBO.n.ignite - n0); u.gone = v.gone = true; return a; })()""")
t.check('cursed and set alight, a foe goes up: harm at once, the curse burnt off, and fire on those about it', r[0] == 1 and not r[1] and r[2] >= B['ignite']['dmg'] and r[3] and r[4], r)
t.check('not again on the same one at once', r[5] == 1, r)
r = t.js("(() => { const u = " + FOE + "('brute', 80, 60), n0 = HCOMBO.n.ignite; hStatus(u, 'burn', 60, HU.cmd); tick(); tick(); hStatus(u, 'pitch', 200, HU.cmd); const a = HCOMBO.n.ignite - n0; hStatus(u, 'burn', 60, HU.cmd); tick(); tick(); u.gone = true; return [a, HCOMBO.n.ignite - n0, u.ws.pitch > HU.t]; })()")
t.check('only alight, nothing goes up; soaked in pitch and set alight it does, and the pitch is burnt off', r == [0, 1, False], r)
r = t.js("(() => { const u = " + FOE + "('brute', 30, 70), n0 = HCOMBO.n.ignite; hStatus(u, 'hex', 600, HU.cmd); u.hp = u.maxhp = 999; hGridBuild(); hFireBurst(u.x, u.y, HU.cmd); tick(); tick(); u.gone = true; return [HCOMBO.n.ignite - n0, u.ws.burn > HU.t]; })()")
t.check('a fire pot sets alight what it bursts on (and a cursed foe goes up)', r == [1, True], r)

# ---------------- the oil ----------------
r = t.js("""(() => { const c = HU.cmd, u = """ + FOE + """('brute', -80, 60), n0 = HCOMBO.n.ignite; u.hp = u.maxhp = 999; HWITCH.oil = HU.t + 9000; c.hitMul = 1; hHit(c, u, 3, { kit: HKIT.sword }); const a = [u.ws.pitch > HU.t, u.ws.burn > HU.t];
  tick(); c.hitMul = 1.8; hHit(c, u, 3, { kit: HKIT.sword }); c.hitMul = 0; tick(); tick(); HWITCH.oil = 0; const b = HCOMBO.n.ignite - n0;
  HWITCH.oil = HU.t + 9000; const w = """ + FOE + """('brute', -60, 80); w.hp = w.maxhp = 999; hHit(c, w, 3, { kit: HKIT.axe }); hHit(c, w, 3, { kit: HKIT.axe }); tick(); tick(); HWITCH.oil = 0; u.gone = w.gone = true; return a.concat([b, HCOMBO.n.ignite - n0]); })()""")
t.check('the oil: a blade leaves pitch; the last blow of a string sets it alight, and it goes up', r[:3] == [True, False, 1], r)
t.check('and an axe in oil: the second blow sends it up', r[3] == 2, r)
r = t.js("HBREW.oil.d")
t.check('the oil is written up for what it does', 'pitch' in r and 'alight' in r, r)

# ---------------- shatter ----------------
r = t.js("""(() => { const c = HU.cmd, u = """ + FOE + """('brute', -60, -60), n0 = HCOMBO.n.shatter; u.arm = 0; u.hp = u.maxhp = 999; hStatus(u, 'chill', 300, c); c.hitMul = 1; const d1 = hHit(c, u, 10, { kit: HKIT.sword }); const s1 = u.st, n1 = HCOMBO.n.shatter - n0, k1 = u.ws.chill > HU.t;
  c.hitMul = 1.8; const d2 = hHit(c, u, 10, { kit: HKIT.sword }); c.hitMul = 0; const a = [Math.round(d1), Math.round(d2), HCOMBO.n.shatter - n0, s1, u.st, u.stT, u.ws.chill > HU.t];
  const w = """ + FOE + """('brute', -40, -70); w.arm = 0; w.hp = w.maxhp = 999; hStatus(w, 'chill', 300, c); const d3 = hHit(c, w, 10, { kit: HKIT.axe }); u.gone = w.gone = true; return a.concat([Math.round(d3), HCOMBO.n.shatter - n0, n1, k1]); })()""")
t.check('chilled, a light blow is only a blow (and the chill holds)', r[0] == 10 and r[9] == 0 and r[3] != 'stun' and r[10], r)
t.check('chilled and struck by a heavy blow, a foe shatters: far more harm, it reels, and the chill is broken', r[1] >= round(10 * B['shatter']['mul']) - 1 and r[4] == 'stun' and r[5] >= B['shatter']['stun'] - 1 and not r[6], r)
t.check('an axe shatters too', r[7] >= round(10 * B['shatter']['mul']) - 1 and r[8] == 2, r)
r = t.js("""(() => { const c = HU.cmd, u = """ + FOE + """('captain', 10, 0), n0 = HCOMBO.n.shatter; hStatus(c, 'chill', 300, u); c.hp = c.maxhp = 999; c.arm = 0; c.inv = 0; u.hitMul = 2; hHit(u, c, 10, { kit: HKIT.axe }); u.hitMul = 0;
  const a = [HCOMBO.n.shatter - n0, c.ws.chill > HU.t]; u.gone = true; c.ws.chill = 0; c.lame = 0; c.st = 'idle'; HWD.gkey = ''; hCmdGear(); return a; })()""")
t.check('a foe\'s heavy blow does not shatter one of yours (the chill holds)', r == [0, True], r)

# ---------------- a shield ----------------
r = t.js("""(() => { const c = HU.cmd, R = []; const x0 = c.x, y0 = c.y; for (let d = 0; d < 600 && hKindAt(c.x, c.y) === HK.wood; d += 8) for (let k = 0; k < 16; k++) { const x = x0 + d * Math.cos(k * Math.PI / 8), y = y0 + d * Math.sin(k * Math.PI / 8); if (hKindAt(x, y) !== HK.wood) { c.x = c.px = x; c.y = c.py = y; break; } }   // (out of the trees: they take arrows too)
  for (const sh of [0, 1]) { HS.gear.sh = sh; HWD.gkey = ''; hCmdGear(); let b = 0, back = 0; for (let i = 0; i < 400; i++) { c.hp = c.maxhp; c.inv = 0; c.guard = 0; c.st = 'idle'; if (hHit(null, c, 5, { arrow: 1, ang: c.ang + Math.PI }) === 0) b++; c.inv = 0; if (hHit(null, c, 5, { arrow: 1, ang: c.ang }) === 0) back++; } R.push([c.wsh, b, back]); }
  const u = """ + FOE + """('brute', 14, 0); c.ang = 0; const S = []; for (const sh of [0, 1]) { HS.gear.sh = sh; HWD.gkey = ''; hCmdGear(); c.guard = 1; c.guardT = 30; c.stam = 100; c.inv = 0; hHit(u, c, 5, { kit: HKIT.sword }); S.push(Math.round(100 - c.stam)); }
  c.guard = 0; HS.gear.sh = 0; HWD.gkey = ''; hCmdGear(); u.gone = true; c.hp = c.maxhp; return [R, S]; })()""")
t.check('with a shield, an arrow from in front is taken on it about half the time; never without one, never from behind', r[0][0][0] == 0 and r[0][0][1] == 0 and r[0][1][0] == 1 and 140 < r[0][1][1] < 260 and r[0][1][2] == 0, r[0])
t.check('and the guard costs less breath with it', r[1][1] == round(r[1][0] * B['shield']['guard']), r[1])

# ---------------- drawn, with all of it about ----------------
r = t.js("""(() => { const c = HU.cmd, F = """ + FOE + """; const a = F('captain', 24, 0), s = F('spear', -26, 4), p = F('brute', 10, 30); hAttack(a, a.ang, c); hAttack(s, s.ang, c); hStatus(p, 'pitch', 300, c);
  hMark({ k: 'ring', x: c.x + 40, y: c.y, r: 40, t: 40, team: 9 }); hMark({ k: 'lane', x: c.x - 40, y: c.y, a: 0, r: 80, w: 20, t: 40, team: 9 });
  for (let i = 0; i < 10; i++) { tick(); render(1); } for (const u of [a, s, p]) u.gone = true; HCOMBO.marks.length = 0; return 1; })()""")
t.shot('hearth_blows.png')
t.check('the marks, the pitch and the rest are drawn without a fault', r == 1 and not t.errs, t.errs[:2])
t.done()
