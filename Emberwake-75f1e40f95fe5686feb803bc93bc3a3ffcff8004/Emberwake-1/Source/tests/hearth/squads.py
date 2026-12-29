# Squads, the order wheel, the march, and early soldiers worth training (brief 4, phase 4: items 4.5 and 4.6).
# The barracks card says what each arm is for, under it, and names its price. A recruit joins the squad chosen on the
# card (RECRUITS JOIN), else the one squad chosen for orders, else the first squad with soldiers in it and room: the first
# soldiers stand together, squads fill I, II, III in order, and a squad of one is only made on purpose. Trainees drill
# at the yard, each at a straw man. SHIFT or CTRL with a squad's row or key adds it to those chosen; two squads are put
# together on the army's page (JOIN I). While the wheel is open the world's tips and prompts are hidden; let go in the
# middle it gives NO ORDER; its FORMATION slice reads as an order (FORM WEDGE); CHARGE with no foe pointed at gives no
# order, and nothing is written to say how (kept plain); the squads' marks stand aside from the foe it was opened over. Followers far behind hurry. A squad at
# its post goes out to a fight within about 250 px of it (nothing on the strip says so), stays with it as far as its leash,
# and comes back after.
# Two fresh early soldiers beat a probe of two most of the time (10 fights a pair, at least 6 won).
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

# every word drawn on the next two frames (plain, or with its shadow), with its colour and where (in the interface's own pixels)
SEEN = """(() => { const got = [], D = drawText, T = textS; window.drawText = function (c, s, x, y, col) { got.push([String(s), String(col), x, y]); return D.apply(this, arguments); };
  window.textS = function (c, s, x, y, col) { got.push([String(s), String(col), x, y]); return T.apply(this, arguments); }; try { render(1); render(1); } finally { window.drawText = D; window.textS = T; } return got; })()"""
# the warden set down on open ground at a spot, the camera with them; what E would do there
PUT = """([x, y]) => { const u = HU.cmd; let at = null; for (const dy of [0, 4, -4, 8, -8, 12, -12]) if (hFree(x, y + dy, 4, 0) === 0) { at = [x, y + dy]; break; } if (!at) return null;
  u.x = u.px = at[0]; u.y = u.py = at[1]; u.st = 'idle'; u.flee = 0; u.inv = 1e6; HWD.act = null; TOWN.camX = at[0]; TOWN.camY = at[1]; TOWN.snap = 1; render(1); render(1); hNearScan(); return HWD.near ? HWD.near.label : ''; }"""
QUIET = "TOWN.report = null; TOWN.repq = []; TOWN.ask = null; G.banner = null; G.bannerQ.length = 0"
NEWEST = "(() => { const a = HS.army[HS.army.length - 1]; return [a.n, a.c, a.sq, a.tr > 0]; })()"
COUNT = "[0, 1, 2].map(i => HS.army.filter(a => a.sq === i).length)"
# a hostile wolf that stands where it is put and does nothing (a target, not a fighter)
WOLF = "(([x, y, tough]) => { const w = hBeastUnit('wolf', x, y, 2, { calm: 0 }); w.spd = 0; w.brain = () => {}; w.probe = 1; if (tough) w.inv = 1e9; return [Math.round(w.x), Math.round(w.y)]; })"
# a little of the picture round a spot (canvas pixels): how bright it is
LUM = "(([x, y]) => { const d = cv.getContext('2d').getImageData(Math.round(x) - 5, Math.round(y) - 5, 10, 10).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; return Math.round(s / (d.length / 4)); })"


def press(t, name, shift=False):
    """The button of that name on the picture, pressed with the mouse as a player does (SHIFT held, if asked)."""
    t.look()
    at = [q for q in t.tags() if q[0] == 'btn:' + name]
    if at:
        if shift:
            t.pg.keyboard.down('Shift')
        t.click(at[-1][1], at[-1][2])
        if shift:
            t.pg.keyboard.up('Shift')
    return bool(at)


def hover(t, wx, wy):
    """The mouse moved onto a spot in the world. The view leans with the mouse, so again until it stays there."""
    for k in range(10):
        p = t.js("[(%f - TOWN.vl) * TOWN.z, (%f - TOWN.vt) * TOWN.z]" % (wx, wy))
        t.pg.mouse.move(p[0], p[1]); t.js("for (let i = 0; i < 6; i++) render(1)")
    return t.js("[(%f - TOWN.vl) * TOWN.z, (%f - TOWN.vt) * TOWN.z]" % (wx, wy))


def card(t):
    """To the barracks, and E pressed there: its card opens."""
    at = t.js("hLotAt(hKindOn('barracks'))")
    lab = t.js("(%s)(%s)" % (PUT, json.dumps([at[0], at[1] + 6])))
    t.pg.keyboard.down('KeyE'); t.step(3); t.pg.keyboard.up('KeyE'); t.step(2); t.look()
    return lab, t.js("TOWN.sel && HS.lots[TOWN.sel].k")


def hands(t, n):
    """Enough of the town free to take up arms, and the store to pay for them (the scene, not the thing tested)."""
    t.js("(n => { Object.assign(HS.stock, { wood: 600, iron: 200, food: 300 }); for (let i = 0; i < 30 && HS.folk.filter(f => !f.job && !f.out).length < n; i++) { const f = HS.folk.find(f => f.job && !f.out && !f.draft); if (!f) { hFolkCome(); continue; } hFolkFree(f); } })(%d)" % n)


t = Town()
t.grow(); t.step(200)
t.js("HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; HS.witch.told.bolt = 1; HS.day = Math.max(HS.day, 3); HS.army.forEach((a, i) => { a.tr = 0; a.n = ['Aldous', 'Gwil', 'Tamsin', 'Bryn', 'Orla', 'Wat'][i]; if (a.u) a.u.name = a.n; }); for (let i = 0; i < 60; i++) tick(); " + QUIET)
t.js("(() => { const S = sfx; window.__sfx = []; window.sfx = function (k) { __sfx.push(String(k)); return S.apply(this, arguments); }; return 1; })()")
K = t.js("BALANCE_CONFIG.army")
t.check('squads, the march and the yard have their numbers in BALANCE_CONFIG.army', all(k in K for k in ('squad', 'follow', 'post', 'drill')) and 'room' in K['squad'] and 'far' in K['follow'] and 'r' in K['post'], [K.get('squad'), K.get('follow'), K.get('post'), K.get('drill')])

# ---------------- the barracks card: what each arm is for, and its price ----------------
lab, kind = card(t)
t.check('at the barracks E opens its card', kind == 'barracks', [lab, kind])
words = t.js(SEEN)
drawn = [w[0] for w in words]
want = t.js("HCLS_K.map(k => [k, HCLS[k].r, HCOST.map((r, j) => (HCLS[k].c[j] | 0) ? (HCLS[k].c[j] | 0) + ' ' + r : '').filter(Boolean).slice(0, 2)])")
dw = set(w for s in drawn for w in s.split(' '))
roles = [(k, r) for k, r, c in want if not (r in drawn or all(x in dw for x in r.split(' ')))]
t.check('under each arm on the card, one line says what it is for', not roles and len(want) == 6, [roles, [r for k, r, c in want]])
# (its price, in pictures and numbers: under its own button, the number of each good beside the good's own picture. What
# is drawn after the arms, the yard's own RAISE and its price, stands further down in the same columns: not counted)
rows = t.js("""(() => { const r0 = hCostRow, b0 = hBtn, d0 = drawText, B = [], P = []; let on = null; const I = new Map(HCOST.map(r => [HICON[r], r]));
  hBtn = function (c, x, y, w, h, lab, ...a) { const k = HCLS_K.find(k => HCLS[k].n === lab); if (k) B.push([k, x, w]); return b0.call(this, c, x, y, w, h, lab, ...a); };
  hCostRow = function (c, ...a) { const i0 = c.drawImage; c.drawImage = function (im, X, ...b) { if (I.has(im)) on = [I.get(im), X]; return i0.call(this, im, X, ...b); }; drawText = function (c2, s, X, Y, ...b) { if (on && /^\\d+$/.test(s)) { P.push([s + ' ' + on[0], on[1]]); on = null; } return d0.call(this, c2, s, X, Y, ...b); };
    try { return r0.call(this, c, ...a); } finally { delete c.drawImage; drawText = d0; } };
  try { render(1); } finally { hCostRow = r0; hBtn = b0; drawText = d0; }
  return Object.fromEntries(B.map(([k, x, w]) => [k, P.filter(p => p[1] >= x - 2 && p[1] < x + w).map(p => p[0]).slice(0, 2)])); })()""")
cost = [(k, c, rows.get(k)) for k, r, c in want if rows.get(k) != c]
t.check('and its price stands under it: 8 and 5, beside the pictures of wood and iron', not cost and all(len(c) == 2 for k, r, c in want), [cost, want])
t.check('the card has a row to choose the squad the recruits join', all(any(q[0] == 'btn:join ' + n for q in t.tags()) for n in ('I', 'II', 'III')) and 'RECRUITS JOIN' in drawn, [q[0] for q in t.tags() if q[0].startswith('btn:join')])
t.shot('hearth_squads_card.png')

# ---------------- which squad a recruit joins ----------------
t.check('six soldiers stand in three squads of two', t.js(COUNT) == [2, 2, 2] and t.js("HARMY.q.slice(0, 3).map(q => q.n)") == [2, 2, 2], [t.js(COUNT), t.js("HARMY.q.slice(0, 3).map(q => q.n)")])
hands(t, 6); t.look()
ok = press(t, 'train blade'); new = t.js(NEWEST)
feed = t.js("TOWN.feed.map(f => f.text)")
t.check('a recruit with no squad chosen joins the first squad with room (I), and the word names it', ok and new[2] == 0 and new[3] and any(new[0] in s and 'for Squad I.' in s for s in feed), [ok, new, t.js("hTrainWhy('blade')"), feed[-2:]])
t.key('Digit2'); t.step(1)
sel = t.js("HARMY.sel")
hands(t, 6); ok = press(t, 'train pike'); new = t.js(NEWEST)
t.check('with squad II alone chosen (2), the recruit joins squad II', sel == 2 and ok and new[2] == 1, [sel, ok, new])
t.key('Digit2'); t.step(1)
t.js("hDismiss(HS.army.find(a => a.n === 'Bryn'))")   # (the barracks holds eight: one of squad I lays down arms, to make room)
ok1 = press(t, 'join III'); to = t.js("HARMY.to")
hands(t, 6); ok2 = press(t, 'train bow'); new = t.js(NEWEST)
t.check("RECRUITS JOIN III on the card: the next recruit goes to squad III, whoever is chosen for orders", ok1 and to == 2 and t.js("HARMY.sel") == 15 and ok2 and new[2] == 2, [ok1, to, ok2, new])
ok = press(t, 'join III')
t.check('chosen again, the yard chooses again', ok and t.js("HARMY.to") == -1, t.js("HARMY.to"))
t.check('the squads stand at two, three and three now', t.js(COUNT) == [2, 3, 3], t.js(COUNT))
t.key('Escape'); t.step(1)

# ---------------- more than one squad chosen: SHIFT (or CTRL) ----------------
t.js("for (const a of HS.army) a.tr = 0; for (let i = 0; i < 30; i++) tick()")
r = []
press(t, 'squad I'); r.append(t.js("HARMY.sel"))
press(t, 'squad III', shift=True); r.append(t.js("HARMY.sel"))
t.pg.keyboard.down('Shift'); t.key('Digit2'); t.pg.keyboard.up('Shift'); t.step(1); r.append(t.js("HARMY.sel"))
press(t, 'squad I', shift=True); r.append(t.js("HARMY.sel"))
press(t, 'squad II'); r.append(t.js("HARMY.sel"))
press(t, 'squad II'); r.append(t.js("HARMY.sel"))
t.check("a squad's row chooses it alone; with SHIFT a row or a key adds a squad, or takes it out; alone, again: all", r == [1, 5, 7, 6, 2, 15], r)

# ---------------- the wheel: the world's tips hidden, NO ORDER, FORM WEDGE ----------------
t.js(QUIET); lab, kind = card(t); t.key('Escape'); t.step(1)
u0 = t.js("(() => { const u = HS.army.find(a => a.sq === 1 && a.u).u; u.mx = null; u.brain = () => {}; return [u.x, u.y - 10, u.id]; })()")   # (a soldier stood still, to be pointed at)
hover(t, u0[0], u0[1])
tip = t.js("TOWN.tip ? TOWN.tip.map(l => l[0]) : null")
before = [w[0] for w in t.js(SEEN)]
near = t.js("HWD.near ? HWD.near.label : ''")
t.check('the mouse on a soldier: no tip of theirs, and what E would do is not written (kept plain: 63-calm.js)', not tip and not (near and any(near in s for s in before)), [tip, near])
sq0 = t.js("[HS.sq.map(q => q.o), HARMY.q.map(q => q.ord)]")
t.pg.keyboard.down('KeyQ'); t.step(20)
during = t.js(SEEN)
dw = [w[0] for w in during]
t.check('with the wheel open the tips of the world are hidden, and the E prompt', t.js("!!HARMY.wheel") and not (tip and tip[0] in dw) and not (near and any(near in s for s in dw)), [tip, near, dw[:12]])
labels = ['FOLLOW ME', 'CHARGE', 'HOLD THERE', 'FLANK', 'FALL BACK', 'STRIKE THAT ONE', 'RALLY']
t.check('eight orders round it; the formation slice reads as an order: FORM WEDGE (from a line)', all(x in dw for x in labels) and 'FORM WEDGE' in dw and not any(s.startswith('FORM:') for s in dw) and t.js("HS.sq[0].form") == 'line', [x for x in dw if x.isupper()][:14])
t.shot('hearth_squads_wheel.png')
n0 = len(t.js("TOWN.pops.map(p => p.text)")); s0 = len(t.js("__sfx"))
t.pg.keyboard.up('KeyQ'); t.step(2)
pops = t.js("TOWN.pops.map(p => p.text)")[n0:] if n0 <= len(t.js("TOWN.pops")) else t.js("TOWN.pops.map(p => p.text)")
t.check('let go in the middle: no order, and it says so (NO ORDER, and the deny sound)', 'NO ORDER' in t.js("TOWN.pops.map(p => p.text)") and 'deny' in t.js("__sfx")[s0:] and t.js("[HS.sq.map(q => q.o), HARMY.q.map(q => q.ord)]") == sq0, [pops, t.js("__sfx")[s0:]])
t.js("(n => { const u = HU.list.find(u => u.id === n); if (u) u.brain = u.medic ? hMedicBrain : hSqBrain; })(%d)" % u0[2])

# ---------------- CHARGE with no foe pointed at: how to point one out ----------------
t.pg.mouse.move(640, 300); t.js("render(1)")
t.pg.keyboard.down('KeyQ'); t.step(4); t.pg.mouse.move(720, 220); t.step(18); t.js("render(1)")
pick = t.js("hWheelPick()")
dw = [w[0] for w in t.js(SEEN)]
t.check('leaning toward CHARGE with no foe under the mouse: nothing on the wheel says how to point one out (kept plain)', pick == 1 and not any('point at the foe' in x for x in dw), [pick, [x for x in dw if 'foe' in x][:6]])
t.pg.keyboard.up('KeyQ'); t.step(2)
dw = [w[0] for w in t.js(SEEN)]
t.check('let go there: no order (NO FOE POINTED AT is kept, and not drawn: 27-feel.js), and no hint is written', 'NO FOE POINTED AT' in t.js("TOWN.pops.map(p => p.text)") and t.js("HARMY.foeT > HU.t") and not any('point at the foe' in x for x in dw) and t.js("[HS.sq.map(q => q.o), HARMY.q.map(q => q.ord)]") == sq0, [t.js("TOWN.pops.map(p => p.text)")[-2:], [x for x in dw if 'foe' in x][:3]])

# ---------------- the wheel opened by a foe: it stays in plain sight ----------------
c = t.js("[HU.cmd.x, HU.cmd.y]")
w = t.js("(%s)(%s)" % (WOLF, json.dumps([c[0] + 60, c[1] + 2, 1])))
t.step(2)
hover(t, w[0] - 30, w[1] - 8)
t.pg.keyboard.down('KeyQ'); t.step(20)
W = t.js("HARMY.wheel ? [!!HARMY.wheel.foe && HARMY.wheel.foe.probe === 1, HARMY.wheel.ux, HARMY.wheel.uy] : null")
F = t.js("(() => { const f = HARMY.wheel.foe, zk = TOWN.z / VS.ui; return [(f.x - TOWN.vl) * zk, (f.y - 10 - TOWN.vt) * zk, Math.max(9, Math.round(12 * zk)), VS.ui]; })()")
seen = t.js(SEEN)
on = [t.js("(%s)(%s)" % (LUM, json.dumps([F[0] * F[3], F[1] * F[3]]))), t.js("(%s)(%s)" % (LUM, json.dumps([(2 * W[1] - F[0]) * F[3], (2 * W[2] - F[1]) * F[3]])))]
chips = [s for s in seen if s[0] in ('I', 'II', 'III') and abs(s[2] - W[1]) < 60 and abs(s[3] - W[2]) < 60]
t.shot('hearth_squads_wheel_foe.png')
t.key('Escape'); t.step(1); t.pg.keyboard.up('KeyQ'); t.step(1); t.js("render(1); render(1)")
off = [t.js("(%s)(%s)" % (LUM, json.dumps([F[0] * F[3], F[1] * F[3]]))), t.js("(%s)(%s)" % (LUM, json.dumps([(2 * W[1] - F[0]) * F[3], (2 * W[2] - F[1]) * F[3]])))]
t.check('opened by a foe, the wheel takes it for its target', W and W[0], W)
t.check('no slice darkens the foe (the same place across the wheel is darkened)', on[0] >= off[0] * .85 and on[1] <= off[1] * .8, [on, off])
t.check('with a foe pointed at, the hint to point at one is not shown', not any(s[0] == 'point at the foe first, then hold Q' for s in seen), [s[0] for s in seen if 'foe' in s[0]])
t.check("the squads' marks stand aside from the foe", chips and all(not (abs(s[2] + 3 - F[0]) < F[2] and abs(s[3] + 3 - F[1]) < F[2]) for s in chips), [chips, F])
t.check('Escape puts the wheel away with no order (the squads at their posts go for the wolf in the town by themselves)', not t.js("!!HARMY.wheel") and t.js("HS.sq.map(q => q.o)") == sq0[0], [t.js("HS.sq.map(q => q.o)"), sq0[0]])
t.js("for (const u of HU.list) if (u.probe) u.gone = true; for (let i = 0; i < 4; i++) tick()")

# ---------------- FOLLOW ME: the ones far behind hurry ----------------
t.key('Digit1'); t.step(1)
t.pg.mouse.move(640, 360); t.js("render(1)")
t.pg.keyboard.down('KeyQ'); t.step(4); t.pg.mouse.move(640, 280); t.step(18); pk = t.js("hWheelPick()"); t.pg.keyboard.up('KeyQ'); t.step(30)
t.check('squad I alone, told FOLLOW ME on the wheel', pk == 0 and t.js("[HARMY.sel, HS.sq[0].o, HARMY.q[0].ord]") == [1, 'follow', 'follow'], [pk, t.js("[HARMY.sel, HS.sq[0].o, HARMY.q[0].ord]")])
t.step(240)
f = t.js("""(() => { const c = HU.cmd, u = HARMY.q[0].units.find(hAlive); u.x = u.px = c.x - 170; u.y = u.py = c.y + 4; u.mx = null; for (let i = 0; i < 3; i++) tick(); const d0 = Math.hypot(u.x - c.x, u.y - c.y), p0 = u.pace;
  for (let i = 0; i < 40; i++) tick(); return [Math.round(d0), p0, Math.round(Math.hypot(u.x - c.x, u.y - c.y)), u.pace]; })()""")
t.check('a follower more than about 80 px behind hurries to catch up', f[1] == K['follow']['pace'] and f[0] - f[2] > 40 * 1.3, [f, K['follow']])

# ---------------- FOLLOW ME beside a building: a place of their own for each ----------------
# (a place shut off by a house or a wall fell back on the middle of the squad, where another of them stood already: three
# soldiers stood in one spot. The warden is stood about every building of the town, facing eight ways)
t.js("HARMY.sel = 2; hOrder('follow'); HARMY.sel = 15; 0")
r = t.js("""(() => { const q = HARMY.q[1], c = HU.cmd, was = [c.x, c.y, c.moving, q.dir], o = { spots: 0, shut: 0, one: 0, far: 0, worst: null, ex: null }; c.moving = 0; q.foe = null;
  for (const k in HS.lots) { const r = hLotRect(k); for (const [x, y] of [[r[0] + r[2] / 2, r[1] + r[3] + 9], [r[0] - 10, r[1] + r[3] - 4], [r[0] + r[2] + 10, r[1] + r[3] - 4], [r[0] + r[2] / 2, r[1] + r[3] + 26]]) { if (hFree(x, y, 5, 0)) continue;
    for (let d = 0; d < 8; d++) { c.x = x; c.y = y; q.dir = d * Math.PI / 4; q.ax = x + 5000; hSquadMove(q); hSlots(q); o.spots++;
      const C = Math.cos(q.dir), S = Math.sin(q.dir), open = (a, b) => hOpenLine(q.ax, q.ay, a, b, 0), o0 = hTileOf(q.ax, q.ay); let shut = 0, one = 0;
      for (const p of q.plan) { if (!open(q.ax + C * p[1] - S * p[2], q.ay + S * p[1] + C * p[2])) shut++; if (q.units.some(v => v !== p[0] && Math.hypot(v.sx - p[0].sx, v.sy - p[0].sy) < 8)) one++; let w = !!hFree(p[0].sx, p[0].sy, 3, 0); const n = Math.ceil(Math.hypot(p[0].sx - q.ax, p[0].sy - q.ay) / 6); for (let i = 1; i <= n; i++) { const T = hTileOf(q.ax + (p[0].sx - q.ax) * i / n, q.ay + (p[0].sy - q.ay) * i / n); if (T !== o0 && !hTileCost(T, true, 0)) w = true; } if (w) { o.far++; o.fx = [k, HS.lots[k].k, d, Math.round(p[0].sx - q.ax), Math.round(p[0].sy - q.ay), !!hFree(p[0].sx, p[0].sy, 3, 0), open(p[0].sx, p[0].sy)]; } }
      if (shut) o.shut++; if (one) { o.one++; o.ex = [k, HS.lots[k].k, d, one]; } if (shut && (!o.worst || shut > o.worst[3])) o.worst = [x, y, q.dir, shut]; } } }
  [c.x, c.y, c.moving, q.dir] = was; q.ax = c.x + 5000; return o; })()""")
t.check('FOLLOW ME beside a building, with some of their places shut: a place of their own for each all the same, and none beyond a wall', r['shut'] >= 10 and r['one'] == 0 and r['far'] == 0, r)
# (given five seconds to take their places, and then until the last of them has come in: the way round a building is long in some countries)
s = t.js("""(([x, y, dir]) => { const q = HARMY.q[1], c = HU.cmd; c.x = c.px = x; c.y = c.py = y; c.mx = null; q.dir = dir; q.ax = x + 5000; for (const u of q.units) { u.x = u.px = x; u.y = u.py = y; }
  for (let i = 0; i < 300; i++) tick(); const U = q.units; for (let n = 0; n < 20; n++) { const p = U.map(u => [u.x, u.y]); for (let i = 0; i < 30; i++) tick(); if (U.every((u, i) => Math.hypot(u.x - p[i][0], u.y - p[i][1]) < .3)) break; }
  const at = U.map(u => [u.x, u.y]); let gap = 1e9; for (const a of U) for (const b of U) if (a !== b) gap = Math.min(gap, Math.hypot(a.x - b.x, a.y - b.y));
  for (let i = 0; i < 90; i++) tick(); return { gap: Math.round(gap * 10) / 10, moved: Math.round(Math.max(...U.map((u, i) => Math.hypot(u.x - at[i][0], u.y - at[i][1]))) * 10) / 10, n: U.length }; })(%s)""" % json.dumps(r['worst'][:3]))
t.check('and there they stand, each to be seen, and stand still', s['gap'] >= 6 and s['moved'] <= 2, s)
t.js("HARMY.sel = 3; hOrder('post'); HARMY.sel = 15; for (let i = 0; i < 200; i++) tick()")
t.until("Math.hypot(HARMY.q[1].cx - hPostFor(1)[0], HARMY.q[1].cy - hPostFor(1)[1]) < 24", 1500, 20)

# ---------------- a squad at its post goes to a fight near it, and comes back ----------------
t.js(QUIET)
p1 = t.js("hPostFor(1)"); gx = t.js("hGateX(1)")
t.check('squad II stands at its post, the east gate', t.js("[HS.sq[1].o, HARMY.q[1].n]") == ['post', 3], t.js("[HS.sq[1].o, HARMY.q[1].n]"))
w = t.js("(%s)(%s)" % (WOLF, json.dumps([gx + 200, 184, 0])))
d = t.js("[Math.round(Math.hypot(%d - hPostFor(1)[0], %d - hPostFor(1)[1])), Math.round(Math.hypot(%d - hGateX(1), %d - 184))]" % (w[0], w[1], w[0], w[1]))
went = t.until("HARMY.q[1].ord === 'charge'", 300, 5)
word = [s[0] for s in t.js(SEEN) if s[0].endswith('(fighting)')]
t.check('a foe on the road 230 px from the post (out of the old reach of the gate): squad II goes out to it', d[0] < K['post']['r'] and d[1] > 170 and went, [d, went, t.js("HARMY.q[1].ord")])
t.check('and nothing on the strip says where it is from (kept plain: no AT THE EAST GATE (fighting))', not word, word)
t.shot('hearth_squads_post.png')
dead = t.until("!HU.list.some(u => u.probe && hAlive(u))", 1800, 10)
back = t.until("HARMY.q[1].ord !== 'charge' && hWallIn(HARMY.q[1].cx, -8)", 1800, 10)
t.check('the foe dead, it goes back inside the gate to its post', dead and back and t.js("HS.sq[1].o") == 'post', [dead, back, t.js("[HARMY.q[1].ord, Math.round(HARMY.q[1].cx - hMid()), HS.sq[1].o]")])
# (out at it, it stays with it when a blow or a few steps take it past the reach at which it was gone out to: it turned its
# back on it. One that stands so far off to begin with it leaves alone)
t.js(QUIET + "; for (const u of HU.list) if (u.probe || (u.team !== 0 && Math.hypot(u.x - hPostFor(1)[0], u.y - hPostFor(1)[1]) < 500)) u.gone = true"); t.step(60)
w = t.js("(%s)(%s)" % (WOLF, json.dumps([gx + 200, 184, 0])))
went = t.until("HARMY.q[1].ord === 'charge' && Math.hypot(HARMY.q[1].cx - %d, HARMY.q[1].cy - %d) < 90" % (w[0], w[1]), 900, 5)
r = t.js("""(([x, y]) => { const q = HARMY.q[1], P = hPostFor(1), K = BALANCE_CONFIG.army.post, w = HU.list.find(u => u.probe && hAlive(u)); if (!w) return null; let at = null;
  for (let dx = 44; dx < 70 && !at; dx += 4) for (const dy of [0, 8, -8, 16, -16, 24, -24, 32, -32]) if (!at && hFree(x + dx, y + dy, 5, 0) === 0) at = [x + dx, y + dy]; if (!at) return null;
  w.x = w.px = at[0]; w.y = w.py = at[1]; const d = Math.hypot(at[0] - P[0], at[1] - P[1]), out = hPostFoe(q, 1) === w, was = [q.ord, q.sally]; q.ord = 'hold'; q.sally = 0; const home = hPostFoe(q, 1) === w; [q.ord, q.sally] = was;
  return [Math.round(d), d > K.r && d < K.leash, out, home, was]; })(%s)""" % json.dumps(w))
dead = t.until("!HU.list.some(u => u.probe && hAlive(u))", 1800, 10)
back = t.until("HARMY.q[1].ord !== 'charge' && hWallIn(HARMY.q[1].cx, -8)", 1800, 10)
t.check('knocked a few steps past that reach in the fight, it is still theirs, and they see it through; at home they leave it alone there', went and r and r[1] and r[2] and not r[3] and dead and back, [went, r, dead, back])
# (the leash is for the road: one that comes to its gate from the far end of the street is further from it than the leash is
# long, and was called back at every look, on its very way there. a: hBeatAt has let it be; b: so has hPostLeash; c: far down
# the road each of them calls it back; d: and with nobody near it, and somebody at its post, it is let come home to them)
r = t.js("""(() => { const q = HARMY.q[1], P = hPostFor(1), K = BALANCE_CONFIG.army.post, was = ['ord', 'sally', 'cx', 'cy', 'tgt', 'goal', 'ax', 'ay', 'form', 'key', 'fn', 'dir'].map(k => [k, q[k]]);
  const at = (x, fn, f) => { q.ord = 'charge'; q.sally = 2; q.cx = x; q.cy = 184; q.fn = fn; return f(); }, beat = () => { hBeatAt(1, q, P); return q.ord; }, leash = foe => () => hPostLeash(q, 1, foe), far = hGateX(-1) + 60, out = P[0] + K.leash + 60;
  const o = { d: Math.round(P[0] - far), a: at(far, 0, beat), b: at(far, 1, leash({})), c: [at(out, 1, beat), at(out, 1, leash({}))], e: at(out, 0, leash({})), f: at(out, 0, leash(null)), g: at(out, 1, () => { const w = { x: P[0] + 60, y: 184 }; return [hPostLeash(q, 1, w), q.tgt === w]; }) }; for (const [k, v] of was) q[k] = v; return o; })()""")
t.check('from the far end of the street to its own gate nothing calls it back; far down the road it is, unless it is on the way home to a fight at its post', r['d'] > 360 and r['a'] == 'charge' and r['b'] is False and r['c'] == ['hold', True] and r['e'] is False and r['f'] is True, r)
t.check('...and a foe at the post itself is gone to, whatever else is about on the way', r['g'] == [False, True], r['g'])
# (a squad nobody leads, one soldier for instance: at something inside the walls, it followed it out at the gate and down the
# road for as long as it lived, and the gate stood empty)
r = t.js("""(() => { const lead = hLeadTick, q = HARMY.q[1], gx = hGateX(1), o = {}; hLeadTick = () => {}; q.led = null; for (const u of HU.list) if (u.probe) u.gone = true;
  const w = hBeastUnit('wolf', gx - 60, 184, 2, { calm: 0 }); w.spd = 0; w.brain = () => {}; w.probe = 1; w.inv = 1e9; let n = 0;
  while (n < 400 && !(q.ord === 'charge' && q.sally === 1)) { tick(); n++; } o.went = [q.ord, q.sally]; o.most = 0; o.home = 0;
  for (let i = 1; i <= 1800; i++) { if (w.x < gx + 900) { w.x += 1.2; w.px = w.x; } tick(); o.most = Math.max(o.most, q.cx - gx); if (o.most > 60 && q.ord !== 'charge' && hWallIn(q.cx, -8)) { o.home = i; break; } }
  o.alive = hAlive(w); o.at = Math.round(w.x - gx); w.gone = true; hLeadTick = lead; HDEF.foeT = -9999; o.most = Math.round(o.most); return o; })()""")
t.check('a squad with nobody at its head goes at what is inside the walls, follows it out at the gate, and is home again though it still lives', r['went'] == ['charge', 1] and 60 < r['most'] < 400 and r['home'] > 0 and r['alive'], r)

# ---------------- two squads put together, on the army's page ----------------
t.js(QUIET + "; for (const u of HU.list) if (u.probe) u.gone = true")
c0 = t.js(COUNT)
t.key('KeyK'); t.step(1); t.look()
ok = press(t, 'join II to I'); t.step(3)
c1 = t.js(COUNT)
feed = t.js("TOWN.feed.map(f => f.text)")
t.check("on the army's page, JOIN I puts squad II into squad I", ok and c1 == [c0[0] + c0[1], 0, c0[2]] and any(s.startswith('Squad II joins Squad I') for s in feed), [ok, c0, c1, feed[-1:]])
t.step(20)
t.check("their figures go over to squad I's line", t.js("HARMY.q[0].n") == c1[0] and t.js("HARMY.q[1].n") == 0, t.js("HARMY.q.map(q => q.n)"))
t.key('Escape'); t.step(2)

# ---------------- a new army: the first soldiers stand together, and squads fill in order ----------------
t.js("for (const a of HS.army.slice()) hDismiss(a); HARMY.sel = 15; HARMY.to = -1; for (let i = 0; i < 10; i++) tick(); " + QUIET)
t.check('everyone has laid down arms', t.js("HS.army.length") == 0, t.js("HS.army.length"))
lab, kind = card(t)
room = t.js("hSqRoom()")
got = []
for k in range(room + 1):
    hands(t, 3); t.look()
    ok = press(t, 'train blade'); got.append(t.js(NEWEST)[2] if ok else None)
t.check('the first soldiers stand together in squad I, which fills (to %d) before squad II begins' % room, got == [0] * room + [1], [got, room])
t.check('nobody is left a squad of one while another squad has room', t.js(COUNT) == [room, 1, 0], t.js(COUNT))

# ---------------- the yard: the recruits drill ----------------
t.key('Escape'); t.step(1)
at = t.js("hLotAt(hKindOn('barracks'))"); t.js("(%s)(%s)" % (PUT, json.dumps([at[0] + 30, at[1] + 46])))
t.js("G.clock = .35; for (let i = 0; i < 30; i++) tick()")
t.until("!HS.army.some(a => a.wk)", 3000)   # (8.2: the ones trained walk to the yard from where they stood, before they drill)
y0 = t.js("[HYARD.hits, G.dn > .3]"); t.step(300); t.js("render(1); render(1)")
y1 = t.js("[HYARD.hits, HYARD.n, HYARD.drawn === G.time, Object.keys(HYARD.f).length]")
t.check('the recruits drill at the yard in front of the barracks, each striking a straw man', y0[1] and y1[1] >= room and y1[2] and y1[0] - y0[0] >= room * 2, [y0, y1])
t.shot('hearth_squads_yard.png')

# ---------------- two fresh soldiers against a probe of two ----------------
FIGHT = r"""(([pair, n]) => {
  const out = [], S = HS, c = HU.cmd, mid = hMid(), rv = S.rivals[0], str = Math.max(1.5, rv.str), fx = mid + 560, fy = HPLAN.walk, team = 3;
  for (const k in S.lots) if (S.lots[k].k === 'tower') S.lots[k].cdT = 2e9;   // (the towers hold their fire: the fight is the soldiers' own)
  delete HU.truce[team];
  for (let k = 0; k < n; k++) {
    for (const u of HU.list) if (u !== c) u.gone = true; S.army.length = 0; S.raid = null; tick();
    c.x = c.px = mid + 200; c.y = c.py = fy + 20; c.inv = 1e6;   // (the warden back in the town, within call of the squad, out of the fight)
    S.sq[0] = hSqBlank(); S.sq[0].o = 'hold'; S.sq[0].x = fx - 60; S.sq[0].y = fy; S.sq[0].dir = 0; hArmyBegin();
    pair.forEach((cls, i) => S.army.push({ id: S.aid = (S.aid | 0) + 1, n: 'S' + i, sk: 1, c: cls, xp: 0, hp: 1, sq: 0, tr: 0, k: 0, w: 0, u: null, aw: 0, day: 1, raids: 0 }));
    const q = HARMY.q[0]; q.ord = 'hold'; q.ax = fx - 60; q.ay = fy; q.dir = 0; tick();
    for (const a of S.army) { a.u.x = a.u.px = fx - 60 + (a.id % 2) * 8; a.u.y = a.u.py = fy + (a.id % 2 ? 6 : -6); a.u.wait = 0; }
    const wq = hSquad({ team, dl: 1, brain: hWarband, home: [fx + 600, fy], col: HRCOL[rv.col][0], wb: { trait: 'wary', st: 'idle', goal: [mid, fy], noRun: 1 } });
    const R = ['brute', 'spear'].map((cls, i) => { const u = hRaider(cls, fx + 120 + i * 10, fy + i * 8 - 4, team, rv.col, str, 0, { name: cls }); hJoin(wq, u); return u; });
    wq.cx = fx + 120; wq.cy = fy;
    let t = 0, res = 'time';
    while (t < 5400) { tick(); t++;
      const mine = S.army.filter(a => a.u && hAlive(a.u) && !(a.u.flee > 0)).length, theirs = R.filter(u => hAlive(u) && !(u.flee > 0) && !(u.sq && u.sq.wb && u.sq.wb.st === 'retreat')).length;
      if (!theirs) { res = 'won'; break; } if (!mine) { res = 'lost'; break; } }
    out.push([res, t]);
    for (const u of R) u.gone = true; wq.gone = true;
  }
  return out;
})"""
for pair in (['blade', 'blade'], ['blade', 'pike'], ['blade', 'bow'], ['pike', 'bow']):   # (the last: the pair that lost to a probe of three in playtest)
    r = t.js(FIGHT + "(%s)" % json.dumps([pair, 10]))
    won = sum(1 for x in r if x[0] == 'won')
    t.check('two fresh soldiers (%s and %s) beat a probe of two (a brute and a spear) in at least 6 fights of 10' % tuple(pair), won >= 6, [won, r])
t.done()
