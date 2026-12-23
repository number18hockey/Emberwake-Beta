# The first hour, played as a new player plays it: only what the screen says. The task at hand names where to go and
# what to hold; something is left in the log they stand by; the first armful comes within ten seconds and E is never pressed on nothing;
# every building goal waits for the building to stand, not for its placing; the campfire is reached; never more than
# two layers of words at once; the hints come when they would help, and never more than twice; at the drill yard,
# with nobody idle, TRAIN takes a hand from a yard, so the first soldier is trained without a hunt for one.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town, WALK

# E held while the prompt's hold fills (a press counts as 'on nothing' when no prompt stands); n ticks at most
HOLD = """(n) => { if (!HWD.near) { window._nothing = (window._nothing | 0) + 1; (window._nothingAt = window._nothingAt || []).push([Math.round(HU.cmd.x), Math.round(HU.cmd.y), hGoal() && hGoal().t]); return 0; } const ref = HWD.near.ref; pressed.KeyE = true; keys.KeyE = true; tick(); pressed.KeyE = false;
  let i = 1; for (; i < n && HWD.act && HWD.act.n === ref; i++) tick(); keys.KeyE = false; tick(); render(1); return i; }"""
# a frame or two drawn, and the most layers of words seen so far kept
WATCH = "(() => { render(1); window._layers = Math.max(window._layers | 0, hMsgLayers()); return window._layers; })()"
# where a world point lies on the page, for a real click
AT = "([wx, wy]) => { render(1); const r = cv.getBoundingClientRect(), k = r.width / cv.width; return [r.left + (wx - TOWN.vl) * TOWN.z * k, r.top + (wy - TOWN.vt) * TOWN.z * k]; }   // (14-view.js: the pointer's world place is the view's corner plus the canvas pixel over the zoom)"

t = Town(plans=True)   # (the plans as a player meets them: 98-craft.js)
t.js("HBESTS.t = 1e12; HS.nextRaid = 1e12; window._nothing = 0; window._layers = 0")   # (no raid and no roaming band in the first hour: those are their own tests)
g = t.js("hGoal()")
t.check('the first task names the wood, says where the nearest log lies and what to hold there', 'WOOD' in g['t'] and g['at'] and 'hold' in (g['hint'] or '') and 'E' in g['hint'], g)
t.check('the dock shows only QUESTS before the fire is lit; COMMAND is not offered with nobody to command', t.js("[HDOCK_IDS.filter(hDockShow).join(), hCmdShow()]") == ['quests', False], t.js("HDOCK_IDS.filter(hDockShow)"))

# ---------------- wood within ten seconds, no press on nothing ----------------
t0 = t.js("G.time")
w = t.pg.evaluate(WALK, [g['at'][0], g['at'][1] + 10, 900]); t.js("hNearScan()")
near = t.js("HWD.near && [HWD.near.label, HWD.near.hold, HWD.near.gather]")
t.check('walking to where the task points brings up a cut-wood prompt, nothing else', bool(near) and near[0] == 'cut wood' and near[2], [w, near])
left = t.js("(() => { const u = HU.cmd; return HC.nodes.filter(n => hNodeLeft(n) > 0 && Math.abs(n.x - u.x) < BALANCE_CONFIG.gather.mark && Math.abs(n.y - u.y) < BALANCE_CONFIG.gather.mark).length; })()")
t.check('something is left in the log you stand by', left >= 1, left)
t.pg.evaluate(HOLD, 120)
dt = t.js("G.time") - t0
t.check('the first armful is in the pack within ten seconds of play, with no press on nothing', t.js("HS.pack.wood") >= 4 and dt <= 600 and t.js("window._nothing") == 0, [t.js("HS.pack.wood"), dt, t.js("window._nothing")])
for i in range(2):
    if t.js("HWD.near && HWD.near.gather"): t.pg.evaluate(HOLD, 120)   # (while something is left in it)
t.check('three armfuls and the task turns to the spark', t.js("[HS.pack.wood, hGoal().t]")[1] == 'STRIKE THE SPARK', t.js("[HS.pack.wood, hGoal().t]"))
stumps = t.js("(() => { let n = 0; const mid = hMid(); for (let o = 0; o < HC.k.length; o++) { if (HC.k[o] !== HK.grass) continue; } for (const p of (HC.parts || [])) if (p.k === 'tree' && p.lv === 3 && Math.abs(p.x - mid) < 120) n++; return n; })()")
t.check('no stump stands within the hearth\'s own ground to be taken for wood', stumps == 0, stumps)

# ---------------- the spark, and the goals that follow, each done only when its building stands ----------------
layers_ok = True
def watch():
    global layers_ok
    if t.js(WATCH) > BALANCE_CONFIG_LAYERS: layers_ok = False
BALANCE_CONFIG_LAYERS = t.js("BALANCE_CONFIG.msg.layers")
mid = t.js("hMid()")
ga = t.js("hGoal().at")
w = t.pg.evaluate(WALK, [ga[0] + 10, ga[1] + 14, 1500]); t.js("hNearScan()")
t.check('at the stones the prompt is the spark', (t.js("HWD.near && HWD.near.label") or '').startswith('strike'), t.js("HWD.near && HWD.near.label"))
t.pg.evaluate(HOLD, 10); t.step(20); watch()
t.check('the hearth is lit from the pack, and BUILD appears in the dock at that moment', t.js("[HS.fire, HDOCK_IDS.filter(hDockShow).includes('build')]") == [1, True], t.js("[HS.fire, HDOCK_IDS.filter(hDockShow)]"))

# the goals in their order: a tent, a stockpile, a woodcutters' camp, a field, then the campfire. Each: gather what it
# wants where the task points, open BUILD from the dock, take the row, put it down where the ground is free, and hold E
# at the blueprint until it stands. The task must not move on at the placing
placed_early, built, order = [], [], []
def gather_for(goal, most=6):
    """what the goal still wants, from the nodes the task points to"""
    for _ in range(most):
        g = t.js("hGoal()")
        if not g or g.get('ready') or not g.get('parts') or all(p[1] >= p[2] for p in g['parts']): return
        at = g.get('at')
        if not at: return
        t.pg.evaluate(WALK, [at[0], at[1] + 10, 1500]); t.js("hNearScan()")
        if not t.js("HWD.near && HWD.near.gather"): return
        for k in range(3):
            if not t.js("HWD.near && HWD.near.gather"): break   # (nothing is left in it: no name comes up over it, and a player does not press)
            if not t.pg.evaluate(HOLD, 120): break
        t.pg.evaluate(WALK, [mid + 10, 176, 2500]); t.step(10); watch()
for step in range(5):
    g = t.js("hGoal()")
    if not g or 'CAMPFIRE' in g['t'] or 'RAISE THE HEARTH' in g['t']: break
    kind = g.get('build')
    if not kind: break
    order.append(g['build'])
    gather_for(g)
    g = t.js("hGoal()")
    if g.get('up'):
        pass   # (already going up: placed by an earlier turn of this loop)
    else:
        # BUILD by its key (B: there is no dock, 63-calm.js), the row, and the ghost put down on free ground near the fire
        t.key('b'); t.js("render(1); render(1)"); t.look()
        hit = t.js("UI.open === 'town' && HLED.tab === 'build'")
        t.check('B opens BUILD for the ' + kind, hit, t.js("[UI.open, typeof HLED !== 'undefined' && HLED.tab]"))
        if not hit: break
        row = [q for q in t.tags() if q[0] == 'btn:build ' + kind]
        t.check('the row for the ' + kind + ' is there, lit, with its price', bool(row), [q[0] for q in t.tags() if q[0].startswith('btn:build')])
        if not row: break
        t.click(row[0][1], row[0][2]); t.js("render(1)")
        # (the nearest free ground the player can see: on the screen, and not under the top bar, the dock or a card)
        spot = t.pg.evaluate("(k) => { const R = hKindRoom(k, 1); if (!R.n) return null; const m = hMid(); const seen = s => { const ux = (s[0] - TOWN.vl) * TOWN.z / VS.ui, uy = (s[1] - TOWN.vt) * TOWN.z / VS.ui; return ux > 24 && uy > 24 && ux < VS.uw - 24 && uy < VS.uh - 24 && !HITS.some(h => h.fn !== hWorldClick && h.w * h.h < VS.uw * VS.uh * .5 && ux >= h.x - 6 && ux < h.x + h.w + 6 && uy >= h.y - 6 && uy < h.y + h.h + 6); }; const S = R.spots.filter(seen); S.sort((a, b) => Math.hypot(a[0] - m, a[1] - 184) - Math.hypot(b[0] - m, b[1] - 184)); return S[0] || null; }", kind)
        t.check('free ground for the ' + kind + ' is known', bool(spot), spot)
        if not spot: break
        p = t.pg.evaluate(AT, spot); t.click(p[0], p[1]); t.js("render(1)")
        if t.js("!!TOWN.place"): t.click(p[0], p[1]); t.js("render(1)")   # (a click that only moved the ghost: the next puts it down)
        lots = t.js("Object.values(HS.lots).filter(L => L.k === %r).length" % kind)
        g2 = t.js("hGoal()")
        t.check('the ' + kind + ' is put down, and the task stays on it (not done at the placing)', lots >= 1 and g2['t'] == g['t'] and g2.get('up') == 1, [lots, g['t'], g2.get('t'), g2.get('up')])
        if g2['t'] != g['t']: placed_early.append(kind)
    # hold E at the blueprint until it stands (the felling first, where there are trees)
    key = t.js("HS.queue[0]")
    if not key: break
    at = t.js("hLotAt(%r)" % key)
    t.pg.evaluate(WALK, [at[0], at[1] + 8, 1200]); t.js("hNearScan()")
    lab = t.js("HWD.near && HWD.near.label") or ''
    t.check('at the blueprint E offers to lend a hand', lab.startswith('lend a hand'), lab)
    for k in range(40):
        if t.js("!HS.lots[%r] || HS.lots[%r].lv > 0" % (key, key)): break
        if not t.js("HWD.near && HWD.near.hand"): t.js("hNearScan()")
        t.pg.evaluate(HOLD, 300); watch()
    stands = t.js("HS.lots[%r] && HS.lots[%r].lv > 0" % (key, key))
    g3 = t.js("hGoal()")
    t.check('the ' + kind + ' stands, and only then the task moves on', bool(stands) and g3['t'] != g['t'], [stands, g['t'], g3['t']])
    if stands: built.append(kind)
    t.step(30); watch()
t.check('the first four goals come in their order: tent, stockpile, woodcutters, field', order[:4] == ['house', 'store', 'lumber', 'farm'], order)
t.check('no goal was done at a placing', placed_early == [], placed_early)
g = t.js("hGoal()")
t.check('then the campfire is asked for, and its price is shown as parts', 'CAMPFIRE' in g['t'] and g.get('parts'), g)
t.shot('hearth_first_hour.png')
# the campfire, through the hearth card (E at the fire: a press opens it)
gather_for(g, most=10)
t.pg.evaluate(WALK, [mid + 10, 176, 1500]); t.js("hNearScan()"); t.pg.evaluate(HOLD, 3); t.js("render(1); render(1)")
t.check('a press of E at the lit hearth opens its card', t.js("TOWN.sel") == '0p', t.js("TOWN.sel"))
raise_btn = [q for q in t.tags() if q[0] == 'btn:raise fire']
if raise_btn and t.js("!hFireWhy()"):
    t.click(raise_btn[0][1], raise_btn[0][2]); t.step(30); watch()
t.check('the fire is raised to a campfire from its card, with what was gathered', t.js("HS.fire") >= 2, t.js("[HS.fire, hFireWhy(), HS.stock.wood, HS.stock.stone]"))
t.check('never more than two layers of words at once, the whole first hour', layers_ok and t.js("window._layers") <= BALANCE_CONFIG_LAYERS, t.js("window._layers"))
t.check('and never a press of E on nothing', t.js("window._nothing") == 0, t.js("[window._nothing, window._nothingAt]"))
t.js("TOWN.sel = null")

# ---------------- the hints: each at its moment, none more than twice ----------------
t.js("HFH.hint = null; HFH.hintT = -1e9; HU.cmd.hp = HU.cmd.maxhp * .3; HS.gear.salve = 0")
t.until("HFH.hint && HFH.hint.key === 'salve'", 120, 10)
t.check('hurt, with no salve, the salve is explained', t.js("HFH.hint && HFH.hint.key") == 'salve', t.js("HFH.hint"))
t.js("HU.cmd.hp = HU.cmd.maxhp; HFH.hint = null; HFH.hintT = -1e9; HS.stock.food = 2; for (let i = 0; HS.folk.length < 16 && (HS.folk.length < 3 || hRate('food') >= 0); i++) HS.folk.push({ n: 'Tam' + i, sk: 1, job: 0, x: hMid(), y: 200, st: 'idle', t: 0, seed: 3 + i })")   # (mouths enough that the one field cannot feed them)
t.until("HFH.hint && HFH.hint.key === 'field'", 120, 10)
t.check('food running short, a second field is suggested', t.js("HFH.hint && HFH.hint.key") == 'field', t.js("[HFH.hint, hRate('food'), HS.stock.food]"))
n = t.js("(() => { const H = HS.told.hints || {}; return Object.values(H).every(v => v <= BALANCE_CONFIG.msg.hint); })()")
t.check('no hint has come more than twice', n, t.js("HS.told.hints"))

# ---------------- the yard: a soldier without a hunt for a free hand ----------------
t.js("HFH.hint = null"); t.grow()
t.js("hAssign(); for (const f of HS.folk) if (!f.job) f.job = '1n'; for (const a of HS.army.slice()) hDismiss(a); hAssign(); for (const f of HS.folk) if (!f.job) f.job = '1n'")
at = t.js("hLotAt('2n')")
t.js("HU.cmd.x = %d; HU.cmd.y = %d; hNearScan()" % (at[0], at[1] + 6))
lab = t.js("HWD.near && HWD.near.label") or ''
t.check('at the drill yard E names it and what it is for', 'train soldiers' in lab, lab)
t.pg.evaluate(HOLD, 3); t.js("render(1); render(1)")
t.check('a press opens its card', t.js("TOWN.sel") == '2n', t.js("TOWN.sel"))
tags = [q[0] for q in t.tags()]
t.check('with nobody idle the TRAIN buttons are lit, and the card offers a hand from a yard ("take one from")', 'btn:train blade' in tags and any(q.startswith('btn:train from ') for q in tags), [q for q in tags if 'train' in q])
who = t.js("(() => { const p = hTrainPick(); return p && [p.f.n, p.from]; })()")
tr = [q for q in t.tags() if q[0] == 'btn:train blade']
if tr:
    t.click(tr[0][1], tr[0][2]); t.step(5)
feed = t.js("TOWN.feed.map(f => f.text)")
t.check('TRAIN takes that hand: the soldier is trained, the feed names who and from where, and nobody is left drafted', bool(who) and t.js("[HS.army.length, HS.folk.filter(f => f.draft).length]") == [1, 0] and any(who[0] + ' leaves the ' + who[1] in s for s in feed), [who, t.js("[HS.army.length, HS.folk.filter(f => f.draft).length, hTrainWhy('blade')]"), feed[:2]])
t.shot('hearth_first_hour_yard.png')
t.done()
