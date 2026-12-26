# The village (game/16-hearth/25-village.js) and a picture of its own for every level of every building (26-high-art.js).
# Checked here: what stands in the street (lamps, benches, the cookfire, stalls, the fountain, signposts, trees, fences,
# the notice board) and how it grows with the fire; the stones of the street, the square, the market and the paths, laid
# as the town grows; the lamplighter's round at dusk and the lamps going out in the morning (and all lit at once when the
# town is first seen after dark, and none while the fire is low); the night watch, once there is a tower to keep; the
# children of the homes, at play by day and home at dusk or when raiders come; the stallkeepers and their market hours;
# carters bringing in what the realm sold; the idle townsfolk at their ease (a festival when the fire is raised, a cheer
# for what is built, an evening by the fire, a word with a neighbour, a turn at the stalls); what the warden can do among
# them; and the upper levels' pictures, each its own.
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

t = Town()
# (the clock set to an hour, and the light with it)
AT = "(c => { G.clock = c; for (let i = 0; i < 3; i++) tick(); render(1); return G.dn; })"
LOT = "((k, kind, lv) => { HS.lots[k] = { k: kind, lv, up: 0, b: 0, seed: 5, acc: 0 }; delete HS.ruins[k]; })"
LIT = "Object.keys(HVIL.lit).length"
N = "(k => hVilCount(k))"

# ---------------- what stands, by the size of the fire ----------------
# (room to breathe, brief 5: a lamp post at every lampEvery-th gap of the street, the first always, and a garden tree
# behind every treeEvery-th, between them: BALANCE_CONFIG.space)
o = t.js("""(() => { const out = {}, E = BALANCE_CONFIG.space, LE = E.lampEvery, TE = E.treeEvery; for (const f of [0, 1, 2, 3, 4, 5, 8]) { HS.fire = f; const P = hVilProps(), r = hReach(), g = Math.ceil((r - 1) / LE);
  out[f] = [P.map(p => p.k).sort().join(' '), hVilLamps().length, (f >= 3 ? 2 : 0) + (f >= 2 ? 2 * g : 0) + (f >= 4 ? 2 * g : 0), P.some(p => p.fountain && p.lv === 1), P.filter(p => p.k === 'tree' && p.lv < 2).length, TE > 1 ? 2 * Math.floor((r - 1) / TE) : 2 * (r - 1), r]; }
  HS.fire = 0; return out; })()""")
t.check('a cold hearth: nothing in the street. a spark: two logs to sit on drawn up to it, a signpost at each end of the street, and no lamps yet', o['0'][:2] == ['', 0] and o['1'][:2] == ['logseat logseat signpost signpost', 0], [o['0'], o['1']])
t.check('a campfire: benches by the fire, a cookfire, the alarm bell on the green, a lamp at the first gap (and a garden tree only every second gap)', o['2'][0].startswith('belfry bench bench cookfire signpost signpost') and o['2'][1] == o['2'][2] == 2 and o['2'][4] == o['2'][5], o['2'])
t.check('the street is not crowded: at the last fire, a lamp post at every second gap and a garden tree between them', o['8'][4] == o['8'][5] and o['8'][4] > 0 and o['8'][1] < 26, o['8'])
t.check('a great fire: two stalls of a market, and lamps at its corners; a beacon: lamps on the near side of the street too', 'stall stall' in o['3'][0] and o['3'][1] == o['3'][2] and o['4'][1] == o['4'][2] and o['4'][1] > o['3'][1], [o['3'], o['4']])
t.check('a high beacon: a fountain in the square; the last fire: the fountain gilded, and lamps along the whole street', 'fountain' in o['5'][0] and o['5'][1] == o['5'][2] and not o['5'][3] and o['8'][1] == o['8'][2] and o['8'][3], [o['5'], o['8']])
o = t.js("""(() => { HS.fire = 3; const F = () => hVilProps().filter(p => p.k === 'fence'), n0 = F().length; %s('1s', 'farm', 1); const a = F().map(p => [p.lv, p.x - hMid()]), bush = hVilProps().some(p => p.k === 'tree' && p.lv === 2);
  HS.lots['1s'].lv = 3; const b = F().map(p => p.lv); delete HS.lots['1s']; const b0 = hVilProps().some(p => p.board); HS.realm.on = 1; const b1 = hVilProps().some(p => p.board); HS.realm.on = 0; return [n0, a, bush, b, b0, b1]; })()""" % LOT)
t.check('a yard built on the near side: a fence along it with a bush at its end, of stone once the yard is raised to 3', o[0] == 0 and o[1] == [[0, 148]] and o[2] and o[3] == [1], o)
t.check('the notice board stands by the market once the realm is open, not before', not o[4] and o[5], o[4:])

# ---------------- the stones of the street ----------------
g = t.js("""(() => { const paint = () => { HVIL.gk = hVilGroundKey(); hVilPaint(); }, m = hMid(), out = [];
  const n = (x, y, w, h) => { const d = HVIL.g.getImageData(Math.round(x - HVIL.gx), y - HVG.y0, w, h).data; let k = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) k++; return k; };
  for (const f of [2, 3, 4, 7]) { HS.fire = f; paint(); out.push([n(m + 100, 178, 50, 8), n(m + 260, 178, 120, 8), n(m - 40, 200, 80, 20), n(m - 30, 184, 60, 4)]); }
  HS.fire = 2; paint(); const s0 = n(hLotPx(1) - 14, 200, 28, 30); %s('1s', 'farm', 1); paint(); const s1 = n(hLotPx(1) - 14, 200, 28, 30); delete HS.lots['1s'];
  %s('1n', 'house', 1); const sp = hearthSprite('house', 1, 5), dx = hLotPx(1) - sp.ax + sp.door; paint(); const d1 = n(dx - 4, 165, 9, 8); delete HS.lots['1n']; paint(); const d0 = n(dx - 4, 165, 9, 8);
  return [out, s0, s1, d0, d1, HVIL.cv.width, HVIL.cv.height]; })()""" % (LOT, LOT))
f2, f3, f4, f7 = g[0]
t.check('a campfire: the street is still earth, and so is the square', f2 == [0, 0, 0, 0], f2)
# (a strip of the square by the street: from 151 to 240 of its 240 pixels laid over 150 towns, by how many stones are worn away)
t.check('a great fire: the square is relaid, and a market paved beside it; the street is not cobbled yet', f3[0] == 0 and f3[2] > 1000 and f3[3] > 100, f3)
t.check('a beacon: cobbles out along the street from the square, not yet to its ends; the last fires: all of it', f4[0] > 240 and f4[1] == 0 and f7[1] > 576, [f4, f7])
t.check('a path is worn to a yard of the near row once it is built, and a step at the door of the far row', g[1] == 0 and g[2] > 20 and g[3] == 0 and g[4] > 10, g[1:5])

# ---------------- the lamps and the lamplighter ----------------
t.js("""(() => { HS.fire = 3; HS.fuel = 1; HS.low = 0; HS.come = 1e9; HS.nextRaid = 1e9; Object.assign(HS.stock, { wood: 400, stone: 400, food: 300, iron: 90, ember: 40 });
  const L = %s; L('-1n', 'house', 3); L('1n', 'house', 2); L('-2n', 'store', 2); L('2n', 'tower', 1); hDirty(); HVIL.first = 0; })()""" % LOT)
t.js(AT + "(.3)"); t.step(5)
t.js("(() => { HVIL.lit = {}; HVIL.ppl = []; })()")
dn = t.js(AT + "(.58)")
o = t.js("[%s('lamp'), %s, hVilLamps().length, hVilDark(), 2 + 2 * Math.ceil((hReach() - 1) / BALANCE_CONFIG.space.lampEvery)]" % (N, LIT))
t.check('at dusk the lamplighter comes out of a door of the far row, and the lamps are not lit yet', o[0] == 1 and o[1] == 0 and o[2] == o[4] and o[3], [dn, o])
t.until(LIT + " > 0", 3000, 5)
first = t.js("Object.keys(HVIL.lit)")
ok = t.until("hVilLamps().every(l => HVIL.lit[l.id])", 9000, 25)
t.check('the market\'s two first, then along the street: one by one, every lamp is lit', ok and len(first) == 1 and first[0][0] == 'q', [ok, first, t.js(LIT)])
ok = t.until(N + "('lamp') === 0", 4000, 25)
t.check('and the lamplighter goes home', ok, t.js("HVIL.ppl.map(e => e.k + ':' + e.st)"))
t.js(AT + "(.1)")
a = t.js(LIT)
ok = t.until(LIT + " === 0", 6000, 25)
t.check('in the morning the lamps go out, by ones, not all at once', a >= 2 and ok, [a, ok])
t.js("hVilReset()"); t.js(AT + "(.8)")
o = t.js("[hVilLamps().every(l => HVIL.lit[l.id]), %s('lamp')]" % N)
t.check('a town first seen after dark has its lamps lit already: nobody runs round lighting them under your eyes', o == [True, 0], o)
o = t.js("(() => { HS.low = 1; hVilTick(); const n = %s; HS.low = 0; return [n, %s('lamp')]; })()" % (LIT, N))
t.check('while the fire burns low, no lamp is lit', o == [0, 0], o)

# ---------------- the watch ----------------
t.js("(() => { HVIL.lit = {}; for (const l of hVilLamps()) HVIL.lit[l.id] = 1; })()"); t.step(3)
o = t.js("[%s('watch'), hVilWatchOn(), G.dn]" % N)
t.check('at night, with a tower to keep, the watch comes out', o[0] == 1 and o[1], o)
ok = t.until("HVIL.ppl.some(e => e.k === 'watch' && e.st === 'look')", 5000, 25)
o = t.js("(() => { const e = HVIL.ppl.find(e => e.k === 'watch'); return e ? [Math.round(Math.abs(e.x - hMid())), Math.round(hTownHalf() - 26)] : null; })()")
t.check('and walks the street to the last lamp at one end, and stands looking out', ok and o and abs(o[0] - o[1]) < 4, [ok, o])
t.js(AT + "(.3)")
ok = t.until(N + "('watch') === 0", 4000, 25)
t.check('by day the watch goes home', ok)
t.js("(() => { const w = HS.lots['2n']; delete HS.lots['2n']; G.clock = .8; for (let i = 0; i < 20; i++) tick(); window.__w = [%s('watch'), hVilWatchOn()]; HS.lots['2n'] = w; G.clock = .2; for (let i = 0; i < 3; i++) tick(); })()" % N)
o = t.js("window.__w")
t.check('with no tower and no wall, there is no watch at night', o == [0, False], o)

# ---------------- the children ----------------
t.js(AT + "(.2)")
w = t.js("hVilKidsWant()")
ok = t.until(N + "('kid') === hVilKidsWant()", 1200, 10)
o = t.js("(() => { const K = HVIL.ppl.filter(e => e.k === 'kid'); return [K.length, new Set(K.map(e => e.n)).size, K.every(e => e.home === '-1n' || e.home === '1n')]; })()")
t.check('the homes have children (one for a cottage, two for a townhouse), and by day they come out to play', w == 3 and ok and o == [3, 3, True], [w, ok, o])
t.step(500)
o = t.js("HVIL.ppl.filter(e => e.k === 'kid').map(e => [Math.round(e.x - hMid()), Math.round(e.y)])")
t.check('they play in the street by the square', len([p for p in o if abs(p[0]) <= 76 and 168 <= p[1] <= 214]) >= 2, o)
o = t.js("(() => { const r = HS.raid; HS.raid = { st: 'on' }; for (let i = 0; i < 500; i++) hVilTick(); const n = %s('kid'); HS.raid = r; return n; })()" % N)
t.check('when raiders come, they run home', o == 0, o)
t.until(N + "('kid') === hVilKidsWant()", 1200, 10)
t.js(AT + "(.56)")
ok = t.until(N + "('kid') === 0", 3000, 25)
t.check('and at dusk they go in', ok)

# ---------------- the stalls ----------------
t.js(AT + "(.2)")
ok = t.until("hVilProps().filter(p => p.stall !== undefined).every(p => hVilStallOpen(p))", 3000, 25)
o = t.js("(() => { const P = hVilProps().filter(p => p.stall !== undefined); return [P.length, " + N + "('keep'), P.every(p => hearthSprite('stall', p.g * 2 + 1, 0).cv.toDataURL() !== hearthSprite('stall', p.g * 2, 0).cv.toDataURL())]; })()")
t.check('in the morning the stallkeepers come out and open their stalls (an open stall looks it)', ok and o == [2, 2, True], [ok, o])
t.js(AT + "(.52)")
ok = t.until(N + "('keep') === 0", 3000, 25)
t.check('late in the day the market shuts, and they go home', ok and not t.js("hVilProps().some(p => p.stall !== undefined && hVilStallOpen(p))"), ok)

# ---------------- carts off the realm's roads ----------------
t.js(AT + "(.25)")
o = t.js("(() => { hVilCart('wood'); const e = HVIL.ppl.find(e => e.k === 'cart'); return e && [e.st, e.gd, e.load, Math.round(Math.abs(e.x - hMid()) - hTownHalf())]; })()")
t.check('goods bought in the realm come in on a handcart, from beyond the town\'s end', o and o[0] == 'in' and o[1] == 4 and o[2] == 1 and o[3] > 60, o)
ok = t.until("HVIL.ppl.some(e => e.k === 'cart' && e.st === 'unload')", 4000, 10)
o = t.js("(() => { const e = HVIL.ppl.find(e => e.k === 'cart'); return [Math.round(Math.abs(e.x - (hStoreDoor(e.x)[0] - e.side * 12))), e.load]; })()")
t.check('the carter pushes it up the street to the store\'s door, and unloads it', ok and o[0] <= 3, [ok, o])
ok = t.until("!HVIL.ppl.some(e => e.k === 'cart')", 5000, 25)
t.check('then goes back the way the cart came, empty', ok)
o = t.js("(() => { for (let i = 0; i < 3; i++) hVilCart('stone'); const n = " + N + "('cart'); HVIL.ppl = HVIL.ppl.filter(e => e.k !== 'cart'); const R = HS.realm; R.cart.push(['stone', 10, R.t - 1, 'the test']); hRealmRoads(); const e = HVIL.ppl.find(e => e.k === 'cart'); return [n, e && e.gd]; })()")
t.check('two carts at most in the street; and the realm\'s own deliveries send one', o == [2, 5], o)
t.js("HVIL.ppl = HVIL.ppl.filter(e => e.k !== 'cart')")

# ---------------- the townsfolk at their ease ----------------
IDLE = "HS.folk.filter(f => !f.job && !f.out && f.st === 'idle')"
t.js("(() => { for (let i = 0; i < 6; i++) hFolkCome(); for (const f of HS.folk) { if (f.job) continue; f.x = f.px = hMid() + (Math.random() - .5) * 160; f.st = 'idle'; f.y = f.py = f.lane; f.t = 0; f.wait = 30; } G.says = []; })()")
t.js(AT + "(.2)"); t.step(60)
n = t.js(IDLE + ".length")
o = t.js("(() => { const why = hFireWhy(), ok = hRaiseFire(); return [ok, HS.fire, HVIL.fest, why]; })()")
t.step(240)
d = t.js("[" + IDLE + ".filter(f => f.act === 'dance').length, " + IDLE + ".length, HVIL.ppl.filter(e => e.k === 'kid').map(e => e.act)]")
t.check('raising the fire starts a festival: the idle dance round the hearth, and so do the children', n >= 5 and o[0] and o[1] == 4 and o[2] > 2000 and d[0] >= d[1] - 1 and d[1] >= 5 and d[2] and all(a == 'dance' for a in d[2]), [n, o, d])
t.js("HVIL.fest = 1"); t.step(30)
o = t.js(IDLE + ".filter(f => f.act === 'dance').length")
t.check('and when it is over they stop', o == 0, o)
t.js("(() => { HS.lots['1n'].up = 1; hBuilt('1n'); })()"); t.step(1)
o = t.js("[" + IDLE + ".filter(f => f.act === 'cheer').length, HVIL.ppl.filter(e => e.k === 'kid' && e.act === 'cheer').length, HS.lots['1n'].lv]")
t.check('a building finished: whoever is idle near it turns and cheers, the children too', o[0] >= 2 and o[1] >= 1 and o[2] == 3, o)
t.js(AT + "(.5)"); t.step(450)
seen = set()
for _ in range(20):
    t.step(30); seen |= set(t.js(IDLE + ".map(f => f.act)"))
o = t.js(IDLE + ".map(f => [f.act, Math.round(f.x - hMid()), Math.round(f.y)])")
by = [q for q in o if abs(q[1]) <= 60 and 145 <= q[2] <= 180]
# (what they do there: fireside.py. The one who stirs the pot is at the cookfire, a little way off)
t.check('late in the day the idle drift to the fire: a seat on a bench by it, on the ground, or standing at it to warm their hands (and a word there, or a story)', len(by) >= 5 and 'sit' in seen and 'warm' in seen and all(q[0] in ('sit', 'warm', 'chat', 'rest', 'tell', 'stir') for q in by), [sorted(seen), o])
ok = t.until("HS.folk.some(f => f.chat && f.act === 'chat' && f.chat.chat === f)", 4000, 10)
t.check('two of them standing near each other fall to talking now and then', ok)
t.js(AT + "(.12)"); t.step(10)
ok = t.until("HS.folk.some(f => f.act === 'shop')", 8000, 25)
t.check('and in the morning, while the market is open, some of them go to look over a stall', ok and t.js("hVilMarket()"), ok)

# ---------------- what the warden can do here ----------------
t.until(N + "('kid') >= 2", 1500, 10)
o = t.js("""(() => { HS.realm.on = 1; const L = [], A = []; hVilNear((x, y, R, q) => { L.push(q.label); A.push(q); }); HS.realm.on = 0;
  const k = A.find(q => q.label.startsWith('talk to ') && HVKID.some(n => q.label === 'talk to ' + n)); G.says = []; G.sayCur = null; if (k) k.act(); return [L, k && k.label, G.says.map(s => s.text)]; })()""")
labels = o[0]
t.check('by the market: read the notice board, and look over an open stall', 'read the notice board' in labels and 'look over the stall' in labels, labels)
t.check('and talk to a child at play, who answers with something of their own', o[1] and o[2] and o[2][0].startswith(o[1][8:] + ':'), o[1:])
t.js(AT + "(.8)"); t.step(20)
o = t.js("(() => { const L = []; hVilNear((x, y, R, q) => L.push(q.label)); return L; })()")
t.check('at night, a word with the watch', 'talk to the watch' in o, o)

# ---------------- the pictures of the upper levels ----------------
o = t.js("""(() => { const out = []; for (const k of Object.keys(HHIGH)) { const n = HB[k].lv.length;
  for (let lv = 2; lv <= n; lv++) { const a = hearthSprite(k, lv, 5), b = hearthSprite(k, lv - 1, 5); out.push([k, lv, a.w, a.h, a.door, a.win.length + a.glow.length, a.w === b.w && a.h === b.h && a.cv.toDataURL() === b.cv.toDataURL(), lv > HTOP[k]]); } }
  return out; })()""")
t.check('every level of every building looks unlike the one below it', o and not [q for q in o if q[6]], [q[:2] for q in o if q[6]])
t.check('each fits its lot (68 wide at most), with its door inside it', not [q for q in o if q[2] > 68 or not 0 < q[4] < q[2]], [q[:5] for q in o if q[2] > 68 or not 0 < q[4] < q[2]])
t.check('and every new one but the quarries has a window or a lamp that shows at night', not [q for q in o if q[7] and q[5] == 0 and q[0] != 'mason'], [q[:2] for q in o if q[7] and q[5] == 0])
o = t.js("""(() => { const out = []; for (const k of Object.keys(HHIGH)) { const n = HB[k].lv.length, own = [];
  for (let lv = 1; lv <= n; lv++) { const q = { win: [], smoke: [], glow: [], flag: [], fire: [], door: 0 }; if (HHIGH[k](hearthKit(mulberry32(lv), q), lv, q)) own.push(lv); }
  const want = []; for (let lv = HTOP[k] + 1; lv <= n; lv++) want.push(lv); out.push([k, own.join(','), want.join(',')]); } return out; })()""")
t.check('the levels past each building\'s old last picture are all drawn afresh: none of them is the old one with a pennant on it', o and all(q[1] == q[2] and q[1] for q in o), o)
o = t.js("[[1, 2, 3].map(lv => hearthSprite('farm', lv, 5)).map(s => s.w + 'x' + s.h), new Set([1, 2, 3].map(lv => hearthSprite('farm', lv, 5).cv.toDataURL())).size, [hearthSprite('house', 3, 5).w, hearthSprite('house', 3, 5).h]]")
t.check('a field: fenced at 2, a watered ditch along it at 3; and the lower levels keep their old pictures', o[0] == ['64x20', '64x20', '64x23'] and o[1] == 3 and o[2] == [54, 66], o)

# ---------------- and all of it drawn, by day and by night, near and far ----------------
for c, z in [(.25, 0), (.25, 2), (.62, 2), (.85, 0), (.85, 3)]:
    t.js(AT + "(%s)" % c); t.js("TOWN.zoomD = %d" % z); t.step(40)
t.check('drawn at every hour and every zoom without a fault', not t.errs, t.errs[:2])
t.done()
