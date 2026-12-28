# Guard, breath and reach; health you can see coming back (brief 3.2, 3.3). Out of breath the guard still goes up,
# weakly, and parries nothing, but never stuns you; a strike still goes. With a shield the first heavy blow never empties
# the bar. Breath comes back quickly out of a fight, and slower in one. A stone is always to hand (5, or STONE on a phone):
# it reaches a bowman out of club reach, and puts him off his shot. A raider who only stands off gives it up and runs,
# flagged, while one with a fighter beside him stays. Health mends all the way to full out of a fight, and the line under
# the bars says how fast and why; salves are counted by the bars, and nothing is written when a fight starts with none.
import os, sys, json
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(HERE, 'helpers'))
from hearth import Town

t = Town()
t.js("HS.fire = 1; HS.fuel = 1; HS.witch.told.bolt = 1; HBESTS.t = 1e12; HS.nextRaid = 1e12; HS.come = 1e12; G.clock = .4; HSITE.ambT = 1e15"); t.step(10)

# ---------------- the numbers ----------------
r = t.js("(() => { const C = BALANCE_CONFIG.combat; return [C.shield.heavy, C.breath.weak, C.breath.calm, C.breath.back, C.stone.cd, C.stone.range, C.stone.dmg, BALANCE_CONFIG.raid.standOff.t, BALANCE_CONFIG.night.warm.whole]; })()")
t.check('the numbers are in BALANCE_CONFIG (combat.shield, combat.breath, combat.stone, raid.standOff, night.warm.whole), and breath comes back faster out of a fight than in one', all(x > 0 for x in r) and r[2] > r[3], r)

# ---------------- an open stretch of country, with nothing else about ----------------
# (and nothing on the roads: a wayside ambush, patrol or wolves near the spot would join in, and the fights below are one
# foe's: 49-wayside.js. Nor the old places' keepers: a shrine's knights within 720 px of the spot wake and come, 31-wild-places.js)
t.js("(() => { window.hSitesTick = () => {}; for (const id in HSITE.live) hSiteDespawn(HC.sites[id]); window.hWayTick = () => {}; window.hWildTick = () => {}; return 1; })()")
# (open: nothing standing, and no wood, where a third of what is shot or thrown at one standing in it ends in the trees)
SPOT = """(() => { const ok = (x, y, w) => { for (let dx = -w; dx <= w; dx += 40) for (let dy = -w * .6; dy <= w * .6; dy += 40) if (hFree(x + dx, y + dy, 6, 0) || hKindAt(x + dx, y + dy) === HK.wood) return false; return true; };
  for (const w of [260, 200, 160]) for (let k = 0; k < 600; k++) for (const d of [1, -1]) for (const y of [300, 420, 200, 520]) { const x = hMid() + d * (hTownHalf() + 400 + k * 9); if (ok(x, y, w)) return [x, y]; } return null; })()"""
sp = t.js(SPOT)
t.check('an open stretch of country', bool(sp), sp)
SET = """(([x, y, w, sh]) => { for (const u of HU.list) if (u.team !== 0 && u !== HU.cmd) u.gone = true; HS.gear.w = w; HS.gear.e = 1; HS.gear.a = 0; HS.gear.sh = sh; HWD.gkey = ''; hCmdGear();
  const c = HU.cmd; c.x = c.px = x; c.y = c.py = y; c.hp = c.maxhp; c.stam = 100; c.st = 'idle'; c.inv = 0; c.guard = 0; HWD.fall = 0; c.ang = 0; c.aim = 0; mouse.l = mouse.r = mouse.lp = mouse.rp = false; TOWN.snap = 1;
  for (let i = 0; i < 5; i++) tick(); return [c.maxhp, !!c.wsh]; })"""
# (the real mouse, as a player moves it: over a point of the world, or of the picture's own frame)
def point_world(wx, wy):
    p = t.js("(([x, y]) => { render(1); const r = cv.getBoundingClientRect(), k = r.width / cv.width; return [r.left + (x - TOWN.vl) * TOWN.z * k, r.top + (y - TOWN.vt) * TOWN.z * k]; })(%s)" % json.dumps([wx, wy]))
    t.pg.mouse.move(p[0], p[1]); t.js("render(1)")
def point_ui(ux, uy):
    p = t.js("(([x, y]) => { const r = cv.getBoundingClientRect(), k = r.width / cv.width; return [r.left + x * VS.ui * k, r.top + y * VS.ui * k]; })(%s)" % json.dumps([ux, uy]))
    t.pg.mouse.move(p[0], p[1]); t.js("render(1); render(1)")
def look_at_foe():
    f = t.js("[__f.x, __f.y - 9]"); point_world(f[0], f[1])
# a foe that stands where it is put and does nothing of its own, to take blows from or give them
FOE = """(([cls, x, y]) => { const u = hRaider(cls, x, y, 9, 0, 1, 0, {}); u.calm = 0; u.brain = () => {}; u.nerve = 999; u.mor = 100; window.__f = u; return [u.hp, u.kit]; })"""

# ---------------- out of breath, the guard still goes up ----------------
t.js("(%s)(%s)" % (SET, json.dumps([sp[0], sp[1], 0, 0])))
t.js("(%s)(%s)" % (FOE, json.dumps(['brute', sp[0] + 20, sp[1]])))
# (the right button held, as a player holds it: a guard of full breath first, then one of none)
HIT = """((stam, kit, dmg) => { const c = HU.cmd; c.stam = stam; for (let i = 0; i < 12; i++) tick(); const g = c.guard, hp = c.hp; const d = hHit(__f, c, dmg, { kit: HKIT[kit] }); return [g, Math.round(d * 100) / 100, hp - c.hp, c.st, Math.round(c.stam * 10) / 10]; })"""
look_at_foe(); t.pg.mouse.down(button='right')
full = t.js("(%s)(100, 'club', 20)" % HIT)
none = t.js("(%s)(0, 'club', 20)" % HIT)
t.js("(() => { for (let i = 0; i < 20; i++) tick(); return 1; })()")
after = t.js("(() => { const c = HU.cmd; return [c.guard, c.st, TOWN.pops.some(p => p.text === 'NO BREATH: A WEAK GUARD'), G.time - HFEEL.noBreath < 60]; })()")
t.check('a full guard takes a light blow down to a little (12%)', full[0] == 1 and abs(full[1] - 2.4) < .6, full)
t.check('out of breath the guard is still up and takes half of it (combat.breath.weak): no stun, no GUARD BROKEN', none[0] == 1 and abs(none[1] - 10) < 2 and none[3] != 'stun', none)
t.check("held on, still no stun, and it says so: 'NO BREATH: A WEAK GUARD' over you, and the breath bar flashes", after[0] == 1 and after[1] != 'stun' and after[2] and after[3], after)
# (a fresh guard is a parry, with breath; out of breath there is no parry)
t.pg.mouse.up(button='right'); t.step(2)
t.js("(() => { HU.cmd.stam = 0; __f.st = 'idle'; return 1; })()"); t.pg.mouse.down(button='right')
r = t.js("""(() => { const c = HU.cmd; c.stam = 0; tick(); const d = hHit(__f, c, 20, { kit: HKIT.club }); return [c.guard, c.guardT, __f.st, TOWN.pops.filter(p => p.text === 'PARRY').length]; })()""")
t.check('out of breath, a guard raised just in time parries nothing (the foe is not stunned)', r[0] == 1 and r[1] < 9 and r[2] != 'stun' and r[3] == 0, r)
t.pg.mouse.up(button='right'); t.step(3)
t.js("(() => { const c = HU.cmd; c.stam = 0; c.st = 'idle'; return 1; })()"); t.pg.mouse.down(button='left')
r = t.js("(() => { tick(); return [HU.cmd.st, Math.round(HU.cmd.stam)]; })()"); t.pg.mouse.up(button='left'); t.step(60)
t.check('and out of breath a strike still goes', r[0] == 'wind', r)

# ---------------- a shield: the first heavy blow never empties the bar ----------------
r = t.js("(%s)(%s)" % (SET, json.dumps([sp[0], sp[1], 0, 1])))
t.js("(%s)(%s)" % (FOE, json.dumps(['brute', sp[0] + 20, sp[1]])))
look_at_foe(); t.pg.mouse.down(button='right')
a = t.js("(%s)(25, 'axe', 30)" % HIT)
b = t.js("(() => { const c = HU.cmd, d = hHit(__f, c, 30, { kit: HKIT.axe }); return [Math.round(c.stam * 10) / 10, c.st, c.guard]; })()")
t.pg.mouse.up(button='right')
t.js("(%s)(%s)" % (SET, json.dumps([sp[0], sp[1], 0, 0])))
t.js("(%s)(%s)" % (FOE, json.dumps(['brute', sp[0] + 20, sp[1]])))
look_at_foe(); t.pg.mouse.down(button='right')
n = t.js("(%s)(25, 'axe', 30)" % HIT)
t.pg.mouse.up(button='right')
t.check('with a shield, a heavy blow on the guard leaves combat.shield.heavy of the breath (12 of 25), where without one it takes all 25', r[1] and abs(a[4] - 12) < .5 and n[4] == 0, [r, a, n])
t.check('the next heavy blow empties it, and still no stun', b[0] == 0 and b[1] != 'stun', b)

# ---------------- breath comes back quickly out of a fight ----------------
r = t.js("""(() => { const c = HU.cmd; c.stam = 0; for (let i = 0; i < 120; i++) tick(); const inF = c.stam; __f.gone = true; c.stam = 0; for (let i = 0; i < 20; i++) tick(); c.stam = 0; for (let i = 0; i < 120; i++) tick(); return [Math.round(inF), Math.round(c.stam), HWD.danger]; })()""")
t.check('breath: with a foe at hand it comes back slowly; out of a fight, quickly (about 2 s from none to full)', r[0] < 70 and r[1] >= 99 and r[1] > r[0] * 1.5, r)

# ---------------- a stone, always to hand ----------------
t.js("(%s)(%s)" % (SET, json.dumps([sp[0], sp[1], 0, 0])))
t.js("(%s)(%s)" % (FOE, json.dumps(['archer', sp[0] + 150, sp[1] + 10])))
look_at_foe()
hp0 = t.js("__f.hp")
t.key('Digit5'); t.step(1)
r = t.js("(() => { const P = HU.projs.filter(p => p.k === 'stone' && p.from === HU.cmd); return [P.length, hStoneCd() > 0, HU.cmd.st, P.map(p => [p.tgt === __f, Math.round(p.tx - __f.x), Math.round(p.ty - __f.y)])]; })()")
t.check('5 throws a stone at the foe you look at, 150 px off, out of club reach (and starts its wait)', r[0] == 1 and r[1], r)
t.key('Digit5'); t.step(1)
r2 = t.js("HU.projs.filter(p => p.k === 'stone' && p.from === HU.cmd).length")
t.check('a second press while it waits throws nothing', r2 == 1, r2)
# (the bowman drawing on you as it lands: he is put off his shot)
r = t.js("""(() => { const hp = __f.hp; let n = 0; while (n < 80 && __f.hp >= hp) { if (__f.st !== 'wind' && __f.st !== 'stun') { __f.st = 'wind'; __f.stT = 40; } tick(); n++; } return [n, Math.round((hp - __f.hp) * 10) / 10, __f.st, __f.stT]; })()""")
t.check('it lands for a little harm (combat.stone.dmg, 7: more from behind)', 0 < r[1] <= 7 * 1.6 + .1, r)
t.check('and a bowman drawing on you is put off his shot: he flinches (combat.stone.flinch)', r[2] == 'stun' and r[3] >= 10, r)
# (the slot by the bars: the key, and the wait drawn over it)
t.js("(() => { const _d = drawText; window.__dr = []; window.drawText = function (c, s, x, y, ...a) { if (__dr.length < 600) __dr.push([String(s), x, y]); return _d(c, s, x, y, ...a); }; return 1; })()")
t.js("(() => { window.__dr.length = 0; render(1); return 1; })()")
r = t.js("(() => { const uh = VS.uh; return __dr.filter(d => d[0] === '5' && d[2] > uh - 40 && d[1] > 130 && d[1] < 170); })()")
t.check("the stone's slot is drawn by the bars, with its key", len(r) >= 1, r)
point_ui(5 + 162 - 21 + 6, t.js("VS.uh") - 48 + 22)
r = t.js("(() => { TOWN.tip = null; render(1); return TOWN.tip ? TOWN.tip.map(l => l[0]) : null; })()")
t.check('pointed at, it says what it is and what it is for', bool(r) and r[0] == 'A STONE' and any('bowman' in s for s in r), r)
t.js("(() => { for (let i = 0; i < 90; i++) tick(); return 1; })()")
t.key('Digit5'); t.step(1)
r = t.js("[HU.projs.filter(p => p.k === 'stone' && p.from === HU.cmd).length, hStoneCd() > 0]")
t.check('once it has waited, another', r[0] == 1 and r[1], r)

# ---------------- a raider who only stands off gives it up ----------------
RAID = """((comp) => { const S = HS, c = HU.cmd; c.inv = 1e9; const R = hRaidStart('probe', 0, comp.length); if (!R) return null; R.groups.length = 1; const g = R.groups[0]; g.comp = comp; g.wait = 0;
  g.x = c.x + 170; g.y = c.y; g.pi = g.pts.length; hRaidOut(R, g); window.__R = R; return R.units.map(u => u.kit); })"""
t.js("(%s)(%s)" % (SET, json.dumps([sp[0], sp[1], 0, 0])))
r = t.js("(%s)(['archer', 'archer'])" % RAID)
t.check('a band of two bowmen comes out by you', r == ['bow', 'bow'], r)
r = t.js("""(() => { const R = __R, T = BALANCE_CONFIG.raid.standOff.t; let n = 0, shot = 0; const seen = new Set(); while (n < T + 400 && !R.units.every(u => u.runs || !hAlive(u))) { tick(); n++; for (const p of HU.projs) if (R.units.includes(p.from) && !seen.has(p)) { seen.add(p); shot++; } } return [n, R.units.map(u => [u.runs | 0, u.flee | 0, Math.round(hDist(u, HU.cmd))]), shot, TOWN.pops.some(p => p.text === 'HE GIVES IT UP')]; })()""")
t.check('with nobody to close for them they stand off and shoot, then within raid.standOff (10 s) and a little give it up', 590 <= r[0] <= 760 and all(x[0] == 1 and x[1] > 0 for x in r[1]) and r[2] > 0, r)
t.check("and it is said over them: 'HE GIVES IT UP'", r[3], r)
t.shot('hearth_standoff_flee.png')
# (a frame drawn every half second, as the game draws one every tick: out of sight is what the last frame drew)
r = t.js("(() => { let n = 0; while (n < 2400 && HS.raid === __R) { tick(); n++; if (n % 30 === 0) render(1); } return [n, HS.raid === __R, __R.fled, __R.dead]; })()")
t.check('they run, and once out of sight they are gone, and the raid with them', not r[1] and r[2] >= 2, r)
# (one with a fighter beside him stays)
t.js("(%s)(%s)" % (SET, json.dumps([sp[0], sp[1], 0, 0])))
r = t.js("(%s)(['brute', 'archer'])" % RAID)
r = t.js("""(() => { const R = __R, T = BALANCE_CONFIG.raid.standOff.t; for (let i = 0; i < T + 200; i++) tick(); return R.units.map(u => [u.kit, u.runs | 0, hAlive(u)]); })()""")
t.check('a bowman with a fighter of his band beside him does not give it up', all(x[1] == 0 for x in r if x[0] == 'bow'), r)
t.js("(() => { if (HS.raid) { for (const u of HS.raid.units) u.gone = true; hRaidEnd(HS.raid); } HU.cmd.inv = 0; return 1; })()")

# ---------------- health you can see coming back ----------------
t.js("(%s)(%s)" % (SET, json.dumps([sp[0], sp[1], 0, 0])))
LINE = """(() => { __dr.length = 0; render(1); const uh = VS.uh; const L = __dr.filter(d => d[2] > uh - 40 && d[2] < uh - 20 && d[1] < 130).map(d => d[0]); return L; })()"""
# (and no arrow of the band before still in the air: one that came down now would be a blow, and the mending put off)
r = t.js("(() => { const c = HU.cmd; HU.projs.length = 0; c.hp = c.maxhp * .7; c.hurtT = HU.t - 400; for (let i = 0; i < 20; i++) tick(); return 1; })()")
L = t.js(LINE)
t.check("away from the fire, out of a fight, the line under the bars says how you mend: 'out of a fight +1/s'", any(s.startswith('out of a fight +1') for s in L), L)
r = t.js("(() => { const c = HU.cmd, h = c.hp; for (let i = 0; i < 1200; i++) tick(); return [Math.round(h), Math.round(c.hp), c.maxhp, c.hurtBy && hAlive(c.hurtBy) ? [c.hurtBy.team, c.hurtBy.kit || (c.hurtBy.b && c.hurtBy.b.k) || c.hurtBy.k] : 0]; })()")   # (and if something struck, what)
t.check('and it mends on past half, toward full (about 1 a second)', r[1] - r[0] >= 15 and r[0] > r[2] * .5, r)
r = t.js("(() => { const c = HU.cmd; c.hp = c.maxhp * .6; c.x = c.px = hMid() + 30; c.y = c.py = 200; c.hurtT = HU.t - 400; TOWN.snap = 1; for (let i = 0; i < 20; i++) tick(); return [HS.fire, hAtHome(c.x)]; })()")
L = t.js(LINE)
t.check("by the fire at home: 'resting by the fire +9/s'", any(s.startswith('resting by the fire +9') for s in L), [r, L])
t.js("(%s)(%s)" % (SET, json.dumps([sp[0], sp[1], 0, 0])))
t.js("(%s)(%s)" % (FOE, json.dumps(['brute', sp[0] + 60, sp[1]])))
r = t.js("(() => { const c = HU.cmd; HS.gear.salve = 1; c.hp = c.maxhp * .6; hHit(__f, c, 5, { kit: HKIT.club }); for (let i = 0; i < 20; i++) tick(); return HWD.danger; })()")
L = t.js(LINE)
t.check("in a fight: 'in a fight: no mending'", any(s.startswith('in a fight') for s in L), [r, L])
r = t.js("(() => { __f.gone = true; for (let i = 0; i < 20; i++) tick(); return HWD.danger; })()")
L = t.js(LINE)
t.check("just after a blow: 'struck: mending in Ns'", any(s.startswith('struck: mending in') for s in L), [r, L])
# (9.2: no salve left, and a fight starts: nothing is written of it. The line under the bars blinked 'no salves left',
# and went on blinking it in a world joined later, with salves in the pack)
r = t.js("(() => { HS.gear.salve = 0; for (let i = 0; i < 30; i++) tick(); window.__f = null; return 1; })()")
t.js("(%s)(%s)" % (FOE, json.dumps(['brute', sp[0] + 80, sp[1]])))
seen = t.js("(() => { let s = 0, d = 0; for (let i = 0; i < 64; i++) { tick(); if (HWD.danger) d++; __dr.length = 0; render(1); if (__dr.some(q => /no salves? left/i.test(String(q[0])))) s++; } return [s, d, HWD.noSalveT === undefined, hMendLine() ? hMendLine().s : '']; })()")
t.check("a fight starts with no salve left: nothing is written of it under the bars", seen[0] == 0 and seen[1] > 5 and seen[2] and 'salve' not in seen[3], seen)
point_ui(5 + 124, t.js("VS.uh") - 48 + 8)
r = t.js("(() => { TOWN.tip = null; render(1); return TOWN.tip ? TOWN.tip.map(l => l[0]) : null; })()")
t.check('and the salves are counted by the health bar (SALVE, beside it)', bool(r) and r[0] == 'SALVE', r)
t.shot('hearth_vitals_mend.png')
t.done()
