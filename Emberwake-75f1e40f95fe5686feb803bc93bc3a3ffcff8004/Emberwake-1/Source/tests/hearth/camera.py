# The view on the world (brief 6.9, and the camera's half of 6.2: game/16-hearth/82-camera.js, 14-view.js hCamStep,
# 3-overhead.js hPlanZoom; the squares of ground in 10-country.js hChunk; the fog by day in 32-fog.js; the button of the
# command view in 35-ledger.js hCmdBtn). With a real wheel, real keys and real frames of the game's own loop, checked
# here: on foot at 1280x720 the wheel goes out to 1 (it stopped at 2) and back in, a whole step at a time, and the
# command view keeps its own rule; a step in comes at once and a step out once its ground is painted; as the game starts
# (the point of view CENTRED, 63-calm.js) the view stays on the warden step for step; in the point of view FREE (set as
# the settings set it, for the rest of this file) it looks ahead and leans: the view follows
# the warden on the game's clock, so that at 30, 60 and 120 frames a second it stands in the same place at the same
# moment of the game; it settles soon after the warden stops (it drifted on for a second), and from then on what is
# under the pointer stays under it; a great foe near (its bar up) draws the view toward it, up past the bars across the
# top, the warden kept well inside the screen, and once it is gone the view comes back; so does a stronghold whose horn
# has gone, with the warden at its walls; no square of ground is ever drawn bare (after the fire grows, a step of the
# wheel out, the view set down somewhere new, the command view); from above nothing is written to say which view it is
# (kept plain: TAB goes back), the task at hand is there whole (QUEST POPUPS on), and by day the land nobody has seen lies
# under a light mist, not the near-dark of night.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

t = Town(quests=True)   # (the task at hand is looked for from above: it is told with QUEST POPUPS on)
t.step(60); t.grow(); t.step(60)
# (a quiet country: nothing else about, no raid, nobody coming; the strongholds' own tick kept for the siege below)
t.js("""(() => { window.SITES = hSitesTick; window.hSitesTick = () => {}; window.hWayTick = () => {}; window.hWildTick = () => {};
  HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; G.clock = .3; G.banner = null; G.bannerQ = []; HS.trSaid = 1;
  for (const u of HU.list) if (u.team !== 0) u.gone = true; return 1; })()""")
t.pg.mouse.move(640, 360)
CAM = BAL = t.js("BALANCE_CONFIG.cam")
# a stretch of open ground well out of the town: walkable for 360 pixels to the east, the country round it to spare, and
# open ground where the great foe is put down below (110 east of the warden, 160 north). Where a tree or a rock stood
# there, hCre (30-bestiary.js) put it down a little way off, once 16 pixels further north: too far up for the view to
# lean to it with the warden kept on the screen, and the check of the lean failed
SPOT = """(() => { const mid = hMid(), B = HCRE.baron; for (let r = 520; r < 2600; r += 40) for (const sy of [1, -1]) for (let dx = -1400; dx <= 1400; dx += 80) {
  const x0 = mid + dx, y0 = 184 + sy * r; if (!hInCountry(x0 - 700, y0 - 420, 10) || !hInCountry(x0 + 900, y0 + 420, 10)) continue; let ok = hFree(x0 + 110, y0 - 160, B.r, B.team) === 0;
  for (let x = x0 - 40; ok && x <= x0 + 360; x += 6) for (const y of [y0 - 12, y0, y0 + 12]) if (hFree(x, y, 8, 0) !== 0) { ok = false; break; }
  if (ok) return [x0, y0]; } return null; })()"""
# the warden put down there, the view set down on them (as the game does on a jump: TOWN.snap)
PUT = """([x, y]) => { const u = HU.cmd; u.x = u.px = x; u.y = u.py = y; u.path = null; u.mx = null; u.st = 'idle'; u.inv = 1e9; u.hp = u.maxhp;
  HFEEL.lx = HFEEL.ly = 0; TOWN.snap = 1; render(1); render(1); return [TOWN.camX - u.x, TOWN.camY - u.y]; }"""
# everything written in a frame
DRAWN = """(() => { const _d = drawText, out = []; window.drawText = function (c, s, x, y, col) { out.push(String(s)); return _d.apply(this, arguments); }; try { render(1); } finally { window.drawText = _d; } return out; })()"""
sp = t.js(SPOT)
t.check('a stretch of open ground out in the country to walk on', sp is not None, sp)
t.pg.evaluate(PUT, sp)
FLAT0 = t.js("HC.flat || 0")

# ---------------- the wheel ----------------
z0 = t.js("[TOWN.z, hPlanBase()]")
t.check('on foot at 1280x720 the view starts at 2 pixels of the screen to one of the world', z0 == [2, 2], z0)
t.pg.mouse.wheel(0, 120)
n = t.js("(() => { let n = 0; while (TOWN.zoomW && n < 60) { render(1); n++; } render(1); return [n, TOWN.z, HC.flat || 0]; })()")
t.check('the wheel turned out: one whole step, to 1 (it stopped at 2), once the ground it takes in is painted', n[1] == 1 and n[0] <= CAM['wait'] + 1, n)
t.pg.mouse.wheel(0, 120); t.js("for (let i = 0; i < 40; i++) render(1)")
t.check('...and no further out than 1', t.js("TOWN.z") == 1, t.js("TOWN.z"))
t.key('Tab'); t.js("render(1); render(1)")
c1 = t.js("[TOWN.cmdv, TOWN.z]")
t.key('Tab'); t.js("render(1); render(1)")
t.pg.mouse.wheel(0, -120); t.js("render(1)")
zin = t.js("TOWN.z")
t.check('a step in comes at once (what a nearer view takes in is painted already)', zin == 2 and not t.js("TOWN.zoomW"), zin)
for _ in range(4):
    t.pg.mouse.wheel(0, -120); t.js("render(1)")
zmax = t.js("TOWN.z")
t.key('Tab'); t.js("render(1); render(1)")
c4 = t.js("[TOWN.cmdv, TOWN.z]")
t.key('Tab'); t.js("render(1); render(1)")
t.pg.mouse.wheel(0, 120); t.pg.mouse.wheel(0, 120); t.js("for (let i = 0; i < 40; i++) render(1)")
t.key('Tab'); t.js("render(1); render(1)")
c2 = t.js("[TOWN.cmdv, TOWN.z]")
t.key('Tab'); t.js("render(1); render(1)")
t.check('in, it goes as far as before (two steps past where it starts), and from 1 back to 2', zmax == 2 + CAM['zoom']['up'] and t.js("TOWN.z") == 2, [zmax, t.js("TOWN.z")])
t.check('the command view keeps its own rule: a step further out than on foot, never below 1 (TAB there and back by the key)', c1 == [True, 1] and c4 == [True, zmax - 1] and c2 == [True, 1] and t.js("TOWN.cmdv") is False, [c1, c4, c2])
t.check('no square of ground drawn bare all the while', t.js("HC.flat || 0") == FLAT0, [FLAT0, t.js("HC.flat || 0")])

# ---------------- the point of view ----------------
# (CENTRED, as the game starts: walking and stopping, the view stands where the warden is, a little above their feet, at
# every tick. Then FREE, as the settings set it, for the rest of this file: it looks ahead, and leans)
t.pg.evaluate(PUT, sp)
cen = t.js("(() => { const u = HU.cmd, off = () => [+(TOWN.camX - u.x).toFixed(3), +(TOWN.camY - u.y).toFixed(3)], out = []; keys.KeyD = true; for (let i = 0; i < 60; i++) { tick(); out.push(off()); } keys.KeyD = false; for (let i = 0; i < 30; i++) { tick(); out.push(off()); } return [hPovOf(), out.filter(q => q[0] !== 0 || q[1] !== -12).length, out.length]; })()")
t.check('CENTRED, as the game starts: walking and stopping, the view stays on the warden step for step', cen[0] == 'centre' and cen[1] == 0 and cen[2] == 90, cen)
t.js("SETTINGS.hPov = 'free'; TOWN.snap = 1; 0")

# ---------------- the same at 30, 60 and 120 frames a second ----------------
# (the game's own loop, frameStep, run frame by frame at a steady rate on a clock of our own: the browser's frames are
# stopped first. The warden walks east with the D key held for a second and a half, then stands for a second and a half.
# The loop's store of time not yet ticked starts a hair over nothing, so that no rounding of a frame's length puts a
# tick into the next frame: each rate then ticks the same 90 times while the key is held)
t.js("window.requestAnimationFrame = () => 0; 0"); t.pg.wait_for_timeout(150)
RUN = """([hz, ms]) => { const u = HU.cmd, out = []; let now = RUNT.t; const n = Math.round(ms * hz / 1000);
  for (let i = 0; i < n; i++) { now += 1000 / hz; frameStep(now); out.push([HU.t - RUNT.h0, TOWN.camX - u.x, TOWN.camY - u.y, TOWN.vl + TOWN.vw / 2 - lerp(u.px, u.x, TOWN.al), TOWN.mx, TOWN.my]); }
  RUNT.t = now; return out; }"""
runs = {}
for hz in (30, 60, 120):
    t.pg.evaluate(PUT, sp)
    t.js("(() => { window.RUNT = { t: 1e6, h0: HU.t }; lastT = RUNT.t; acc = 1e-6; G.tscale = 1; G.slowT = 0; G.hitstop = 0; G.manual = false; return 1; })()")
    t.pg.keyboard.down('KeyD')
    a = t.pg.evaluate(RUN, [hz, 1500])
    t.pg.keyboard.up('KeyD')
    b = t.pg.evaluate(RUN, [hz, 1500])
    t.js("G.manual = true; 0")
    runs[hz] = (a, b)
# (each tick of the game seen in all three: where the view stood against the warden at the end of it)
by = {hz: {q[0]: (q[1], q[2]) for q in runs[hz][0] + runs[hz][1]} for hz in runs}
common = sorted(set(by[30]) & set(by[60]) & set(by[120]))
worst = max(max(abs(by[hz][k][0] - by[60][k][0]) + abs(by[hz][k][1] - by[60][k][1]) for hz in (30, 120)) for k in common) if common else 99
walked = [round(runs[hz][0][-1][1], 2) for hz in runs]
t.check('at 30, 60 and 120 frames a second the view stands in the same place at the same moment of the game, walking and stopped (%d moments)' % len(common), len(common) >= 80 and worst < 1e-6, [len(common), worst, walked])
t.check('walking, the view runs ahead of the warden the way they go', all(w > 10 for w in walked), walked)
# (stopped: when the view comes to rest, by the game's clock, and the world under the pointer from then on)
stop = runs[60][1]; t0 = runs[60][0][-1][0]; rest = None
for i in range(len(stop)):
    if all(abs(q[1] - stop[i][1]) < 1e-9 and abs(q[2] - stop[i][2]) < 1e-9 for q in stop[i:]):
        rest = stop[i][0] - t0; break
t.check('stopped, the view comes to rest within half a second of the game (it drifted on for a second and more)', t0 == 90 and rest is not None and rest <= 30, [t0, rest, [round(q[1], 2) for q in stop[:40:4]]])
late = [q for q in stop if q[0] - t0 >= 30]
t.check('...and from then on whatever is under the pointer stays under it, frame after frame', late and max(abs(q[4] - late[0][4]) + abs(q[5] - late[0][5]) for q in late) < 1e-6, late[:1] + late[-1:])
d120 = [round(q[3], 3) for q in runs[120][0][60:120]]
t.check('at 120 frames a second, walking, the view and the warden are drawn between their ticks together: the gap between them glides', max(abs(d120[i + 1] - d120[i]) for i in range(len(d120) - 1)) < 1.5, d120[:12])

# ---------------- a threat near: a great foe ----------------
t.pg.evaluate(PUT, sp); t.step(30)
g0 = t.js("[TOWN.camX - HU.cmd.x, TOWN.camY - HU.cmd.y]")
LOOK = """(() => { render(1); const u = HU.cmd, Z = TOWN.z, K = BALANCE_CONFIG.cam.threat, ui = VS.ui, b = HWITCH.boss;
  const sx = (u.x - TOWN.vl) * Z, sy = (u.y - TOWN.vt) * Z, foe = b ? [(b.x - TOWN.vl) * Z, (b.y - 20 - TOWN.vt) * Z] : null;
  return { cam: [TOWN.camX - u.x, TOWN.camY - u.y], me: [sx, sy], foe, W: VS.W, H: VS.H, bars: (K.top + K.pad) * ui, side: K.side * VS.W, low: (1 - K.low) * VS.H, boss: !!b }; })()"""
t.js("(() => { const u = HU.cmd, b = hBossSpawn('baron', u.x + 110, u.y - 160, 900); b.brain = () => {}; b.inv = 1e9; window.BOSS = b; return 1; })()")
t.step(90)
L = t.js(LOOK)
t.check('a great foe near, its bar up: the view leans toward it, up past the bars across the top of the screen', L['boss'] and L['cam'][1] < g0[1] - 40 and L['foe'][1] > L['bars'], [g0, L])
t.check('...the warden kept well inside the screen (clear of its sides, its foot and the bars)', L['side'] - 1 <= L['me'][0] <= L['W'] - L['side'] + 1 and L['bars'] <= L['me'][1] - 30 and L['me'][1] <= L['low'] + 1, L)
t.shot('camera_boss_lean.png')
t.js("BOSS.hp = 0; BOSS.dead = true; BOSS.gone = true; 0"); t.step(60)
L2 = t.js(LOOK)
t.check('once it is gone, the view comes back to the warden', not L2['boss'] and abs(L2['cam'][0] - g0[0]) < 1 and abs(L2['cam'][1] - g0[1]) < 1, [g0, L2['cam']])

# ---------------- a threat near: a stronghold whose horn has gone ----------------
# (the warden at the walls of the nearest stronghold, south of its gate; the garrison about, held where it stands)
K = t.js("""(() => { const u = HU.cmd; let best = null; for (const K of Object.values(HC.castles)) { const d = Math.hypot(K.gate.x - hMid(), K.yS - 184); if (!best || d < best[0]) best = [d, K]; } const K = best && best[1];
  return K && { id: K.id, gx: K.gate.x, yS: K.yS, yN: K.yN, x: K.x, y: K.y }; })()""")
if K:
    sp2 = t.js("""(([gx, y0]) => { for (let dy = 70; dy < 240; dy += 10) for (const dx of [0, -30, 30, -60, 60]) if (hFree(gx + dx, y0 + dy, 8, 0) === 0) return [gx + dx, y0 + dy]; return null; })(%s)""" % json.dumps([K['gx'], K['yS']]))
    t.pg.evaluate(PUT, sp2); t.step(20)
    s0 = t.js("[TOWN.camX - HU.cmd.x, TOWN.camY - HU.cmd.y, !!hSiegeAt(false)]")
    st = t.js("""(id => { for (let i = 0; i < 40 && !(HSITE.live[id] && HSITE.live[id].k); i++) { SITES(); tick(); } const V = HSITE.live[id]; if (!V) return null;
      V.alarm = 1; for (const q of V.units) { q.brain = () => {}; q.inv = 1e9; } for (const u of HU.list) if (u.team !== 0 && !V.units.includes(u)) u.gone = true; return !!hSiegeAt(false); })(%d)""" % K['id'])
    t.step(90)
    S = t.js("""(() => { render(1); const u = HU.cmd, Z = TOWN.z, K = BALANCE_CONFIG.cam.threat; return { cam: [TOWN.camX - u.x, TOWN.camY - u.y], me: [(u.x - TOWN.vl) * Z, (u.y - TOWN.vt) * Z], at: hCamThreatAt(),
      bars: (K.top + K.pad) * VS.ui, side: K.side * VS.W, low: (1 - K.low) * VS.H, boss: HWITCH.boss && hAlive(HWITCH.boss) ? [HWITCH.boss.x, HWITCH.boss.y] : null }; })()""")
    # (toward its middle; or, where its lord stands within reach with its bar up, toward the lord: a great foe comes first)
    aim = S['boss'] or [K['x'], K['y']]
    t.check("at a stronghold's walls once its horn has gone, the view leans in toward its middle (its lord, when its bar is up), the warden kept well inside the screen",
            st and S['at'] and abs(S['at'][0] - aim[0]) < 1 and abs(S['at'][1] - aim[1]) < 1 and S['cam'][1] < s0[1] - 30 and S['side'] - 1 <= S['me'][0] <= 1280 - S['side'] + 1 and S['bars'] <= S['me'][1] <= S['low'] + 1, [s0, st, S, K])
    t.shot('camera_siege_lean.png')
    t.js("(id => { const V = HSITE.live[id]; if (V) { V.alarm = 0; for (const q of V.units) q.gone = true; } return 1; })(%d)" % K['id'])
else:
    t.check('a stronghold in this country to stand at the walls of', False, K)

# ---------------- no square of ground drawn bare ----------------
f0 = t.js("HC.flat || 0")
t.pg.evaluate(PUT, [t.js("hMid()") + 40, 200]); t.step(10)
# (the squares in view waiting to be painted again: the rest are painted when they come into view)
lit = t.js("""(() => { const was = HC.lit; HS.fire = HS.fire >= 4 ? 2 : HS.fire + 1; for (let i = 0; i < 7; i++) tick(); render(1);
  const C = HC, l = TOWN.vl - C.x0, tp = TOWN.vt - C.y0, stale = () => [...C.chunks.values()].filter(c => c.stale && c.x1 > l && c.x0 < l + TOWN.vw && c.y1 > tp && c.y0 < tp + TOWN.vh).length;
  const s0 = stale(); let n = 0; while (stale() && n < 120) { render(1); n++; } return [was !== HC.lit, s0, n, stale()]; })()""")
t.check('the fire grows and the town\'s ground is painted again: the old picture stays up until the new one is whole (%d squares in view, %d frames)' % (lit[1], lit[2]), lit[0] and lit[1] > 0 and lit[3] == 0, lit)
far = t.js("(() => { const mid = hMid(); for (const [dx, dy] of [[2400, 900], [-2400, 900], [2400, -500], [-2400, -500], [1600, 1400]]) if (hInCountry(mid + dx, 184 + dy, 400) && hFree(mid + dx, 184 + dy, 8, 0) === 0) return [mid + dx, 184 + dy]; return null; })()")
if far:
    t.pg.evaluate(PUT, far)
t.key('Tab'); t.js("render(1); render(1)"); t.key('Tab'); t.js("render(1); render(1)")
t.check('no square of ground drawn bare: as the fire grew, set down somewhere new, from above and back', t.js("HC.flat || 0") == f0 and far is not None, [f0, t.js("HC.flat || 0"), far])

# ---------------- from above, by day ----------------
t.pg.evaluate(PUT, sp); t.step(10)
t.key('Tab'); t.js("render(1); render(1)")
d = t.js(DRAWN)
tags = [q[0] for q in t.tags()]
t.check('from above, nothing is written to say which view it is (kept plain: TAB goes back)', not any('COMMAND' in s or 'FOOT' in s for s in d) and 'btn:ON FOOT' not in tags and t.js("TOWN.cmdv") is True, [s for s in d if 'COMMAND' in s or 'FOOT' in s])
g = t.js("(() => { const g = hGoal(); return g && wrapText(g.t, 184 - 24 - (textW('J quests') + 8)).slice(0, 2); })()")
t.check('the task at hand is there from above too, its name whole', 'btn:quest' in tags and bool(g) and all(l in d for l in g) and not any(s.endswith('..') for s in d if g and s.startswith(g[0][:6])), [g, 'btn:quest' in tags])
FOG = """(clock => { G.clock = clock; for (let i = 0; i < 3; i++) tick(); HFOG.bits.fill(0); hFogReveal(HU.cmd.x, HU.cmd.y, 200); HFOG.dirty = true;
  const P = CanvasRenderingContext2D.prototype, _d = P.drawImage, a = []; P.drawImage = function (img) { if (img === HFOG.cv) a.push(+this.globalAlpha.toFixed(3)); return _d.apply(this, arguments); };
  try { render(1); } finally { P.drawImage = _d; } return [a.length ? a[0] : null, HFOG.col, +hNightK().toFixed(2)]; })"""
# (the fog's picture is drawn once in a frame, over the world: the maps have an ink of their own, 32-fog.js hInkDraw)
day = t.pg.evaluate(FOG, .3)
t.shot('camera_command_day.png')
night = t.pg.evaluate(FOG, .8)
t.check('by day the land nobody has seen lies under a light mist (it was nine tenths of a dark grey, like night at ten in the morning)', day[0] is not None and abs(day[0] - CAM['fog']['day']) < .01 and day[1] == ','.join(str(v) for v in CAM['fog']['dayCol']), day)
t.check('...and by night under the dark, as before', night[0] is not None and abs(night[0] - 1) < .01 and night[2] == 1, night)
t.js("G.clock = .3; 0"); t.key('Tab'); t.js("render(1)")

# ---------------- a building in hand: the view holds still ----------------
# (at home, the pointer up and to the right: the view leans that way. Then BUILD and a building's row, by clicks: from
# then on the view stays where it stood, wherever the pointer goes; it slid back from its lean for half a second, under
# the building being aimed, 2.7. Put back, the view leans to the pointer again)
def press(name):
    t.js("render(1); render(1)")
    at = [q for q in t.tags() if q[0] == name]
    if at:
        t.click(at[-1][1], at[-1][2])
    return bool(at)


OFF = "[+(TOWN.camX - HU.cmd.x).toFixed(3), +(TOWN.camY - HU.cmd.y).toFixed(3), !!TOWN.place]"
t.pg.evaluate(PUT, [t.js("hMid()") + 30, 200]); t.step(20)
t.pg.mouse.move(1150, 150); t.step(90)
lean = t.js(OFF)
t.key('b'); t.js("render(1); render(1)"); ok = t.js("UI.open === 'town' && HLED.tab === 'build'")   # (BUILD by its key)
rows = [q[0] for q in t.tags() if q[0].startswith('btn:build ')]
pick = 'btn:build house' if 'btn:build house' in rows else (rows[0] if rows else None)
ok = ok and pick is not None and press(pick)
c0 = t.js(OFF)
t.pg.mouse.move(1150, 160); t.step(30)
t.pg.mouse.move(140, 600); t.step(60)
c1 = t.js(OFF)
t.shot('camera_place_still.png')
t.check('a building taken in hand (BUILD, then its row): the view holds where it stood, though the pointer goes the other way', ok and lean[0] > 20 and c0[2] and c1[2] and abs(c1[0] - lean[0]) < .5 and abs(c1[1] - lean[1]) < .5, [pick, lean, c0, c1])
t.key('Escape'); t.step(90)
c2 = t.js(OFF)
t.check('...and put back (Escape), the view leans toward the pointer again (now down and to the left)', not c2[2] and c2[0] < -20 and c2[1] > lean[1] + 20, [lean, c2])
t.done()
