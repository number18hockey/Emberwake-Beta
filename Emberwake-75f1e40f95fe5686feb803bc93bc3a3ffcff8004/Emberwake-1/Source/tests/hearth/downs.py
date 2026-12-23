# Downed soldiers you can save (brief 4, phase 4: item 4.13). A soldier who drops lies down for about twenty seconds:
# a sound is heard wherever the warden is and a big red cross beats over them; kept plain (63-calm.js), no mark at the
# edge of the screen points the way while they are out of view, and their squad's row on the strip writes no words: where
# they lie is on the corner map, as a small cross (at its edge, toward them, when they are further off than it shows). The
# warden binds them from about 40 px off (E held), guard up or not; their time stands still while the warden is within
# about 60 px, and runs slower while several lie at once. With no foe at their side one of their own drags them out of
# the fight; RALLY sends someone in for them even with a foe by them. Done when: in a scripted raid a fallen soldier's
# cross shows on screen, and a warden 300 px away walks there and binds in time.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import TIP, Town, WALK

RAID = """(k => { const S = HS; S.raid = null; for (const r of S.rivals) { r.cd = 0; r.truce = 0; r.out = 0; } for (let i = 3; i < 9; i++) delete HU.truce[i]; const R = hRaidStart(k, 0); if (!R) return null;
  for (const g of R.groups) { g.wait = 0; g.x = hGateX(g.side) + g.side * 300; g.y = 184; g.pi = g.pts.length; } for (let i = 0; i < 40 && R.st !== 'on'; i++) tick(); return [R.k, R.n0, R.st, R.units.length]; })"""
# one of yours drops where they stand. stay: nobody of theirs comes to drag them off (a scene about the warden alone)
FALL = """([n, stay]) => { const a = HS.army.find(a => a.n === n), u = a && a.u; if (!u || !hAlive(u)) return null; u.hp = 0; hSoldierFall(u, null); if (!a.dn) return null; if (stay) u.dragDone = 1; return [Math.round(u.x), Math.round(u.y), Math.round(a.dn.t)]; }"""
# the crosses on the corner map as the next frame draws it: how far each is from the middle of the map (where the warden
# is), in the map's own points, 16 px of the ground to each; and how far it is from the nearest edge of the map
MINI = """(() => { const got = [], P = CanvasRenderingContext2D.prototype, f = P.fillRect, m = hMiniDraw; let on = null;
  window.hMiniDraw = function (c, x, y, w, h) { on = [x, y, w, h]; try { return m.apply(this, arguments); } finally { on = null; } };
  P.fillRect = function (x, y, w, h) { if (on && w === 5 && h === 5 && this.fillStyle === '#e2483b') { const [X, Y, W, H] = on, cx = x + 2, cy = y + 2; got.push([cx - X - W / 2, cy - Y - H / 2, Math.min(cx - X, cy - Y, X + W - cx, Y + H - cy)]); } return f.apply(this, arguments); };
  try { render(1); } finally { P.fillRect = f; window.hMiniDraw = m; } return got; })()"""
# the warden set down on open ground by a spot, |d| px to one side of it (d > 0: the side toward the middle of the town;
# d < 0: the other; the far side if that one is blocked), the camera with them. Returns where, and what E would do there
PUT = """([x, y, d]) => { const u = HU.cmd, s0 = (x < hMid() ? 1 : -1) * (d < 0 ? -1 : 1); d = Math.abs(d); let at = null;
  for (const s of [s0, -s0]) { for (const dy of [0, 3, -3, 6, -6, 9, -9]) { const px = x + s * d, py = y + dy; if (Math.hypot(px - x, py - y) <= d + .5 && hFree(px, py, 4, 0) === 0) { at = [px, py]; break; } } if (at) break; }
  if (!at) return null; u.x = u.px = at[0]; u.y = u.py = at[1]; u.st = 'idle'; u.flee = 0; u.inv = 1e6; HWD.act = null; TOWN.camX = at[0]; TOWN.camY = at[1]; TOWN.snap = 1; render(1); render(1); hNearScan();
  return [Math.round(at[0]), Math.round(at[1]), HWD.near ? HWD.near.label : '']; }"""
# every word drawn on the next two frames, with its colour
SEEN = """(() => { const got = [], D = drawText; window.drawText = function (c, s, x, y, col) { got.push([String(s), String(col)]); return D.apply(this, arguments); }; try { render(1); render(1); } finally { window.drawText = D; } return got; })()"""
DN = "(n => { const a = HS.army.find(a => a.n === n); return a && a.dn ? Math.round(a.dn.t * 10) / 10 : null; })"
BODY = "(n => { const a = HS.army.find(a => a.n === n), u = a && a.u; return u ? [Math.round(u.x), Math.round(u.y), u.st, !!u.dragBy, !!u.dragDone] : null; })"
# as if the warden had bound them, to clear a scene
UP = "(n => { const a = HS.army.find(a => a.n === n); if (a && a.dn) hDownEnd(a, true, true); for (let i = 0; i < 4; i++) tick(); return !!(a && a.u && hAlive(a.u)); })"
QUIET = "TOWN.report = null; TOWN.repq = []; TOWN.ask = null; G.banner = null; G.bannerQ.length = 0"
# a squad told to hold out on the open road (where a body can be dragged), and given the time to get there
ROAD = "(([i, dx]) => { HARMY.sel = 1 << i; hOrder('hold', hMid() + dx, HPLAN.walk); HARMY.sel = 15; for (let k = 0; k < 400; k++) tick(); const q = HARMY.q[i]; return [Math.round(q.cx - hMid()), Math.round(q.cy - HPLAN.walk), q.n]; })"


def hold_e(t, n):
    """E held down for n ticks, then let go: the way a player binds."""
    t.pg.keyboard.down('KeyE'); t.step(n); t.pg.keyboard.up('KeyE'); t.step(2)


t = Town()
t.grow(); t.step(200)
t.js("HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; HS.witch.told.bolt = 1; HS.day = Math.max(HS.day, 3); HS.army.forEach((a, i) => { a.tr = 0; a.day = 1; a.n = ['Hale', 'Gwil', 'Tamsin', 'Bryn', 'Orla', 'Wat'][i]; if (a.u) a.u.name = a.n; }); for (let i = 0; i < 60; i++) tick(); " + QUIET)
K = t.js("BALANCE_CONFIG.army.down")
t.check('the fallen have their numbers in BALANCE_CONFIG.army.down', all(k in K for k in ('t', 'reach', 'hold', 'pause', 'stretch', 'ring', 'drag')) and all(k in K['drag'] for k in ('foe', 'near', 'dist', 'pace')), K)
t.check('about twenty seconds down, a reach of about 40 px, the time standing still within about 60 px', 1000 <= K['t'] <= 1500 and 32 <= K['reach'] <= 48 and 48 <= K['pause'] <= 75, K)
t.js("(() => { const S = sfx; window.__sfx = []; window.sfx = function (k) { __sfx.push(String(k)); return S.apply(this, arguments); }; return 1; })()")

# ---------------- in a raid: the sound, the edge of the screen, the strip, and a warden 300 px off ----------------
r = t.js("(%s)('probe')" % RAID)
t.check('a probe comes', r is not None and r[2] == 'on', r)
# (its people stand off far out on the road, still: this scene is about the one who fell)
t.js("for (const u of HS.raid.units) { const s = u.x < hMid() ? -1 : 1; u.x = u.px = hMid() + s * (hTownHalf() + 1400); u.brain = () => {}; u.spd = 0; } for (let i = 0; i < 6; i++) tick()")
f0 = t.js("[HU.t, G.time]")
at = t.js("(%s)(['Hale', false])" % FALL)
t.check('Hale drops, and the call of it is heard', at is not None and 'downed' in t.js("__sfx"), [at, t.js("__sfx.slice(-4)")])
p = t.js("(%s)(%s)" % (PUT, json.dumps([at[0], at[1], 650])))
v0 = t.js("[HDOWNV.cross, HDOWNV.edge]")
words = t.js(SEEN)
v1 = t.js("[HDOWNV.cross, HDOWNV.edge, G.time]")
edge = [w for w in words if w[0].startswith('HALE ') and ':' in w[0] and 'DOWN' not in w[0]]
t.check('out of view, nothing at the edge of the screen points the way (kept plain)', p is not None and v1[1] != v1[2] and not edge, [p, v0, v1, edge])
strip = [w for w in words if w[0].startswith('HALE DOWN')]
t.check("the squad's row on the strip writes no words for the fallen (kept plain)", not strip, strip)
t.shot('hearth_downs_edge.png')
b = t.js("(%s)('Hale')" % BODY); m = t.js(MINI); c = t.js("[HU.cmd.x, HU.cmd.y]")
t.check('the corner map has a small cross where Hale lies', len(m) == 1 and abs(m[0][0] - (b[0] - c[0]) / 16) <= 2 and m[0][2] >= 2, [m, [(b[0] - c[0]) / 16, (b[1] - c[1]) / 16]])
ui = t.js("VS.ui"); box = t.js("(() => { let b = null; const m = hMiniDraw; hMiniDraw = function (c, x, y, w, h) { b = [x, y, w, h]; return m.apply(this, arguments); }; try { render(1); } finally { hMiniDraw = m; } return b; })()")
t.pg.mouse.move((box[0] + box[2] / 2 + m[0][0]) * ui, (box[1] + box[3] / 2 + m[0][1]) * ui) if m else None; said = t.js(TIP); t.pg.mouse.move(640, 500)
t.check('pointed at there, it says who', said[:1] == ['HALE IS DOWN'], said)
far = next((q for q in (t.js("(%s)(%s)" % (PUT, json.dumps([at[0], at[1], d]))) for d in range(2000, 2800, 60)) if q), None); m = t.js(MINI); c = t.js("[HU.cmd.x, HU.cmd.y]")
t.check('and at its edge, on their side, when they lie further off than it shows', far is not None and len(m) == 1 and m[0][2] <= 4 and m[0][0] * (b[0] - c[0]) > 0, [far, m, b, c])
t.js("(%s)(%s)" % (PUT, json.dumps([at[0], at[1], 650])))
t.step(120)
strip2 = [w[0] for w in t.js(SEEN) if w[0].startswith('HALE DOWN')]
t.check('and none as their time runs down', not strip2, strip2)
b = t.js("(%s)('Hale')" % BODY)
p = t.js("(%s)(%s)" % (PUT, json.dumps([b[0], b[1], 300])))
t.check('the warden is 300 px from where Hale lies', p is not None and abs(((p[0] - b[0]) ** 2 + (p[1] - b[1]) ** 2) ** .5 - 300) < 1, [b, p])
w = t.pg.evaluate(WALK, [b[0], b[1], 900]); t.step(1)
b2 = t.js("(%s)('Hale')" % BODY)
if b2 and ((b2[0] - b[0]) ** 2 + (b2[1] - b[1]) ** 2) ** .5 > 12:   # (dragged on a way while the warden came: on to where they lie now)
    w2 = t.pg.evaluate(WALK, [b2[0], b2[1], 300]); w = [w[0] + w2[0]] + w2[1:]; t.step(1)
t.step(6); lab = t.js("HWD.near ? HWD.near.label : ''")
t.js("render(1)"); cr = t.js("[HDOWNV.cross, G.time]")
t.check('walked there with the keys, the big cross beats over Hale on the screen, and E offers to bind them', lab.startswith('bind Hale') and cr[0] == cr[1], [w, lab, cr])
t.shot('hearth_downs_cross.png')
hold_e(t, K['hold'] + 12)
done = t.js("(() => { const a = HS.army.find(a => a.n === 'Hale'); return [!!a, a && !a.dn, a && a.u && hAlive(a.u), HU.t - %d]; })()" % f0[0])
feed = t.js("TOWN.feed.map(f => f.text).filter(s => s.indexOf('You get Hale back on their feet') >= 0)")
t.check('a warden 300 px away reaches Hale and binds them in time: on their feet again', done[0] and done[1] and done[2] and done[3] < K['t'] and feed, [done, feed])
m = t.js(MINI); t.check('and the cross is gone from the corner map', not m, m)
t.js("for (const u of HS.raid.units) { u.hp = 0; u.dead = true; u.deadT = 0; }")
t.check('the raid ends', t.until("!HS.raid || HS.raid.st === 'end'", 2400, 10), t.js("HS.raid && HS.raid.st"))
t.js(QUIET + "; for (let i = 0; i < 300; i++) tick()")

# ---------------- the reach: about 40 px, and with the guard up ----------------
at = t.js("(%s)(['Gwil', true])" % FALL)
p46 = t.js("(%s)(%s)" % (PUT, json.dumps([at[0], at[1], K['reach'] + 6])))
p34 = t.js("(%s)(%s)" % (PUT, json.dumps([at[0], at[1], K['reach'] - 6])))
t.check('E offers to bind a fallen soldier from about 40 px, and not from further', p46 is not None and not p46[2].startswith('bind Gwil') and p34 is not None and p34[2].startswith('bind Gwil'), [p46, p34])
t.pg.mouse.move(640, 260); t.pg.mouse.down(button='right'); t.step(3)
g0 = t.js("HU.cmd.guard")
t.pg.keyboard.down('KeyE'); t.step(K['hold'] // 2); g1 = t.js("[HU.cmd.guard, HWD.act ? HWD.act.t : -1]"); t.step(K['hold'] // 2 + 12); t.pg.keyboard.up('KeyE'); t.step(2)
t.pg.mouse.up(button='right'); t.step(2)
st = t.js("(() => { const a = HS.army.find(a => a.n === 'Gwil'); return [!a.dn, !!(a.u && hAlive(a.u))]; })()")
t.check('with the guard up the whole while, E held binds them all the same', g0 == 1 and g1[0] == 1 and g1[1] > 0 and st == [True, True], [g0, g1, st])

# ---------------- the time stands still while the warden is by them ----------------
at = t.js("(%s)(['Tamsin', true])" % FALL)
p = t.js("(%s)(%s)" % (PUT, json.dumps([at[0], at[1], K['pause'] - 8])))
d0 = t.js("(%s)('Tamsin')" % DN); t.step(120); d1 = t.js("(%s)('Tamsin')" % DN)
p = t.js("(%s)(%s)" % (PUT, json.dumps([at[0], at[1], K['pause'] + 25])))
t.step(60); d2 = t.js("(%s)('Tamsin')" % DN)
t.check('within about 60 px (out of reach to bind) the time stands still; further off it runs', p is not None and d0 == d1 and abs((d1 - d2) - 60) <= 1, [d0, d1, d2, p])
t.js("(%s)('Tamsin')" % UP)

# ---------------- several down at once: the time runs slower for each ----------------
a1 = t.js("(%s)(['Bryn', true])" % FALL); a2 = t.js("(%s)(['Hale', true])" % FALL)
t.js("(%s)(%s)" % (PUT, json.dumps([a1[0], a1[1], 400])))
far = t.js("['Bryn', 'Hale'].map(n => Math.round(hDist(HS.army.find(a => a.n === n).u, HU.cmd)))")
e0 = [t.js("(%s)('Bryn')" % DN), t.js("(%s)('Hale')" % DN)]; t.step(120); e1 = [t.js("(%s)('Bryn')" % DN), t.js("(%s)('Hale')" % DN)]
k = 1 / (1 + K['stretch'])
t.check("with two down each one's time runs slower", min(far) > K['pause'] and all(abs((x - y) - 120 * k) <= 1.5 for x, y in zip(e0, e1)), [far, e0, e1, 120 * k])
plus = [w[0] for w in t.js(SEEN) if ' DOWN ' in w[0]]
t.check('and none with two of them down', not plus, plus)
t.js("(%s)('Bryn')" % UP); t.js("(%s)('Hale')" % UP)

# ---------------- dragged out: no foe at their side ----------------
rd = t.js("(%s)([2, 150])" % ROAD)
at = t.js("(%s)(['Wat', false])" % FALL)
t.js("(%s)(%s)" % (PUT, json.dumps([at[0], at[1], -220])))
got = t.until("(() => { const a = HS.army.find(a => a.n === 'Wat'); return !a.dn || (a.u && a.u.dragBy); })()", 240, 5)
who = t.js("(() => { const u = HS.army.find(a => a.n === 'Wat').u; return u && u.dragBy && u.dragBy.a ? u.dragBy.a.n : null; })()")
t.until("(() => { const a = HS.army.find(a => a.n === 'Wat'); return !a.dn || (a.u && a.u.dragDone); })()", 600, 5)
b = t.js("(%s)('Wat')" % BODY)
moved = ((b[0] - at[0]) ** 2 + (b[1] - at[1]) ** 2) ** .5 if b else 0
t.check('with no foe at their side one of their own comes and drags the fallen about 90 px back', got and who and moved >= K['drag']['dist'] - 6 and t.js("!!HS.army.find(a => a.n === 'Wat').dn"), [rd, who, at, b, round(moved)])
t.js("(%s)('Wat')" % UP)

# ---------------- a foe at their side: nobody, until the warden calls RALLY ----------------
rd = t.js("(%s)([0, -150])" % ROAD)
at = t.js("(%s)(['Hale', false])" % FALL)
t.js("""(([x, y]) => { const w = hBeastUnit('wolf', x - 18, y, 2, { calm: 0 }); w.inv = 1e9; w.spd = 0; w.brain = () => {}; w.probe = 1; return 1; })(%s)""" % json.dumps(at[:2]))   # (on their outer side: whoever drags them takes them in, along the road)
t.js("(%s)(%s)" % (PUT, json.dumps([at[0], at[1], 150])))
t.step(90)
b0 = t.js("(%s)('Hale')" % BODY)
t.check('with a foe at their side nobody drags them off', b0 is not None and not b0[3] and abs(b0[0] - at[0]) + abs(b0[1] - at[1]) <= 2, [rd, at, b0])
t.js("HARMY.rally = 0; render(1)")
t.pg.mouse.move(700, 330); t.js("render(1)")
t.pg.keyboard.down('KeyQ'); t.step(4); t.pg.mouse.move(600, 330); t.step(18); t.js("render(1)")
pick = t.js("HARMY.wheel ? hWheelPick() : -1")
t.pg.keyboard.up('KeyQ'); t.step(2)
ral = t.js("HARMY.rally")
got = t.until("(() => { const a = HS.army.find(a => a.n === 'Hale'); return !a.dn || (a.u && a.u.dragBy); })()", 240, 5)
t.until("(() => { const a = HS.army.find(a => a.n === 'Hale'); return !a.dn || (a.u && a.u.dragDone); })()", 600, 5)
b1 = t.js("(%s)('Hale')" % BODY)
wolf = t.js("(() => { const w = HU.list.find(u => u.probe); return [Math.round(w.x), Math.round(w.y)]; })()")
away = ((b1[0] - wolf[0]) ** 2 + (b1[1] - wolf[1]) ** 2) ** .5 if b1 else 0
t.check('RALLY (Q, the wheel, left): someone goes in for the fallen all the same, and drags them away from the foe', pick == 6 and ral > 0 and got and b1 is not None and away >= 60, [pick, ral, got, at, b1, wolf, round(away)])
t.js("(%s)('Hale'); for (const u of HU.list) if (u.probe) u.gone = true" % UP)
t.done()
