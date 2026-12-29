# The builders and the night's work (game/16-hearth/91-builders.js; its hooks in 52-works.js, 5-folk.js, 42-townlife.js,
# 47-freeform.js, 15-warden.js, 35-ledger.js, 8-panels.js, 6-army.js, 81-muster.js; its numbers in
# BALANCE_CONFIG.work.builders and .work.night). Checked here: the first two of the queue go up at once, the third waits
# its turn and keeps its trees; trees are felled only for a building being worked; TOWN > GOING UP shows the queue in
# its order with nothing to move a building along it (9.2: SOONER and LATER are gone; the line is still moved here, by
# hand), and the builders turn to what is now first; the warden's hands count at any
# building of the queue they stand by, inside the ring, and a little outside it the prompt says to come closer; a
# builders' lodge raises three at once and keeps more hands for them. After dark: a building a lantern lights goes on at
# half pace with the town's hands at it, one with no lamp near it waits for daylight and says so; the forge's smiths
# work its order; recruits drill at half pace; the council learns; at dusk the news says what works on. Drawn without a
# fault, and the town kept and opened again with its queue in its order.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town, WALK

t = Town()
t.grow(); t.step(200)
B = t.js("BALANCE_CONFIG.work.builders")
NG = t.js("BALANCE_CONFIG.work.night")
W = t.js("BALANCE_CONFIG.build.work")
t.check('the builders\' numbers are in the config: sites, hands kept, pace, crew, ring, the lodge; and the night\'s',
        len(B['sites']) == 4 and B['sites'][0] >= 2 and B['sites'][1] > B['sites'][0] and len(B['keep']) == 4 and len(B['pace']) == 4 and B['crew'] > 0 and B['ring'] > 0
        and len(B['lodge']['c']) == 3 and NG['build'] == .5 and NG['train'] == .5 and NG['lamp'] > 0, [B, NG])

SETUP = "(() => { HS.told.night1 = 2; HS.nextRaid = 1e9; HVIL.fest = 0; for (const k of HCOST) HS.stock[k] = 999; HS.fuel = 1; G.clock = .12; return 1; })()"
PLACE = """(kind => { for (const k of HCOST) HS.stock[k] = 999; const m = hMid(), spots = [];
  for (let dx = 60; dx <= 400; dx += 24) for (const s of [-1, 1]) for (const y of [150, 250, 120, 280, 100, 300]) spots.push([m + s * dx, y]);
  for (const [x, y] of spots) { if (hBuildAt(kind, x, y, 3)) return HS.queue[HS.queue.length - 1]; } return null; })"""
AWAY = "(() => { const u = HU.cmd; u.x = u.px = hMid() + 900; u.y = u.py = 700; u.path = null; u.mx = null; return 1; })()"
AT = "([wx, wy]) => { render(1); const r = cv.getBoundingClientRect(), k = r.width / cv.width; return [r.left + (wx - TOWN.vl) * TOWN.z * k, r.top + (wy - TOWN.vt) * TOWN.z * k]; }"


def tag(name):
    t.look()
    q = [x for x in t.tags() if x[0] == 'btn:' + name]
    return q[-1] if q else None


def press(name):
    q = tag(name)
    if q:
        t.click(q[1], q[2])
    return bool(q)


t.js(SETUP); t.js(AWAY)

# ---------------- two at once, the third waits its turn ----------------
ks = [t.js(PLACE + "('house')") for _ in range(3)]
K = json.dumps(ks)
r = t.js("(ks => [hSitesN(), hSites(), hQueue()])(%s)" % K)
t.check('three laid out: the first two are worked at once, the third waits its turn', all(ks) and r[0] == B['sites'][0] and r[1] == ks[:2] and r[2] == ks, [ks, r])
# (each of the three with trees to fell for it: where its ground has none of its own (the wood stands back from the town
# now, and a house often lands on open grass), the nearest two tiles of wood not yet marked are marked for it)
r = t.js("""(ks => { for (const k of ks) if (!HS.fell.some(e => e[1] === k)) { const L = HS.lots[k], lx = L && L.x !== undefined ? L.x : hMid(), ly = L && L.y !== undefined ? L.y : HPLAN.walk, near = [];
    for (let o = 0; o < HC.k.length; o++) if (HC.k[o] === HK.wood && !HFREE.fell.has(o)) { const d = Math.hypot(hTileX(o) - lx, hTileY(o) - ly); if (d < 900) near.push([d, o]); }
    near.sort((a, b) => a[0] - b[0]); if (near.length) hFellAdd(near.slice(0, 2).map(q => q[1]), k); }
  hFellWaitSet(); const n = ks.map(k => HS.fell.filter(e => e[1] === k).length), e = hFellNow(); return [n, e && e[1]]; })(%s)""" % K)
t.check('trees are felled for a building being worked first, never for the one waiting its turn', min(r[0]) > 0 and r[1] in ks[:2], r)
r = t.js("(ks => { HS.fell = HS.fell.filter(e => e[1] === ks[2]); hFellWaitSet(); const e = hFellNow(); return [HS.fell.length, e && e[1]]; })(%s)" % K)
t.check('the ones being worked cleared, the third keeps its trees until its turn', r[0] > 0 and r[1] is None, r)
ok = t.until("(ks => HS.lots[ks[0]].b > 0 && HS.lots[ks[1]].b > 0)(%s)" % K, most=4000, by=10)
r = t.js("(ks => [ks.map(k => +HS.lots[k].b.toFixed(3)), HWORK.at, HS.fell.length, hSiteWord(ks[2])[0]])(%s)" % K)
t.check('by day both rise at once with the town\'s hands at each, and the third stays as it was', ok and r[0][2] == 0 and r[2] > 0 and 'waiting its turn' in r[3], r)
both = t.js("(ks => { let n = 0; for (let i = 0; i < 300; i++) { tick(); if (ks.slice(0, 2).every(k => (HWORK.at[k] | 0) > 0)) n++; } return n; })(%s)" % K)
t.check('the town\'s hands are counted at both buildings in the same tick', both > 0, both)

# ---------------- TOWN > GOING UP: the queue in its order ----------------
t.key('t'); t.step(2)
press('sec queue'); t.step(2); t.look()
r = t.js("[HLED.tab, HLED.sec.town, UI.open]")
t.check('T opens the town, and GOING UP is one of its pages', r[0] == 'town' and r[1] == 'queue', r)
t.shot('hearth_builders_queue.png')
had = [q[0] for q in t.tags() if 'sooner' in q[0] or 'later' in q[0]]
t.check('nothing in the line moves a building along it: no SOONER, no LATER', had == [] and t.js("hQueue()") == ks, [had, t.js("hQueue()")])
t.js("TOWN.feed.length = 0; 0")
t.js("hQueueMove(%s, -1); 0" % json.dumps(ks[2])); t.step(2)   # (DEBUG: moved by hand, as the game still can: there is no button for it)
r = t.js("(ks => [hQueue(), hSites(), TOWN.feed.map(f => f.text), (e => e && e[1])(hFellNow())])(%s)" % K)
t.check('the third put before the second (DEBUG: by hand): the builders turn to it, and its trees are felled now', r[0] == [ks[0], ks[2], ks[1]] and r[1] == [ks[0], ks[2]] and any('builders turn to' in s for s in r[2]) and r[3] == ks[2], r)
t.js("hQueueMove(%s, 1); 0" % json.dumps(ks[0])); t.step(2)
r = t.js("hQueue()")
t.check('the first put back one place (DEBUG: by hand)', r == [ks[2], ks[0], ks[1]], r)
t.js("hQueueMove(%s, -1); 0" % json.dumps(ks[0])); t.step(2)
r = t.js("hQueue()")
t.check('and brought back to the head', r == [ks[0], ks[2], ks[1]], r)
t.key('Escape'); t.step(2)
t.js("(ks => { HS.fell = []; hFellWaitSet(); return 1; })(%s)" % K)

# ---------------- the warden's hands at any of it, and the ring ----------------
# (the second of the line is now the one waiting its turn: ks[1])
wait = ks[1]
side = t.js("""(k => { const r = hLotRect(k), n = BALANCE_CONFIG.build.work.near, R = BALANCE_CONFIG.work.builders.ring; return [Math.round(r[0] + r[2] / 2), Math.round(r[1] + r[3] + n + R / 2), Math.round(r[1] + r[3] + 8)]; })(%s)""" % json.dumps(wait))
t.js("(() => { const u = HU.cmd; u.x = u.px = hMid(); u.y = u.py = 184; u.path = null; u.mx = null; return 1; })()")
# (nothing to gather by the spot: a berry bush within reach would have the prompt, nearer than the ring's words)
t.js("(([x, y]) => { for (const n of HC.nodes) if (HNODE[n.k] && Math.hypot(n.x - x, n.y - y) < BALANCE_CONFIG.gather.reach + 60) HS.nodes[n.id] = [HNODE[n.k].of, 1e9]; return 1; })(%s)" % json.dumps(side[:2]))
w1 = t.pg.evaluate(WALK, [side[0], side[1], 900]); t.step(8)
r = t.js("(k => [HWD.near && HWD.near.label, HWD.near && HWD.near.grey, hWardenAt(k), hRectGap(k, HU.cmd.x, HU.cmd.y)])(%s)" % json.dumps(wait))
t.check('a little outside a blueprint\'s ring, the prompt says to come closer (grey), and the hands do not count yet', bool(r[0]) and r[0].startswith('come closer to help') and r[1] and not r[2], [w1, r])
t.shot('hearth_builders_ring.png')
w2 = t.pg.evaluate(WALK, [side[0], side[2], 600]); t.step(8)
r = t.js("(k => [HWD.near && HWD.near.label, hWardenAt(k), hWardenSite()])(%s)" % json.dumps(wait))
t.check('inside the ring: lend a hand, at a building that is still waiting its turn', bool(r[0]) and r[0].startswith('lend a hand') and r[1] and r[2] == wait, [w2, r])
b0 = t.js("HS.lots[%s].b" % json.dumps(wait))
# (the two the town is at are far from done: with one of them finished meanwhile, this one's turn would have come)
t.js("(ks => { for (const k of ks) { const L = HS.lots[k]; if (L.up) L.b = Math.min(L.b, .05); } return 1; })(%s)" % json.dumps([ks[0], ks[2]]))
t.pg.keyboard.down('KeyE'); t.step(240)
bars = t.js("""(() => { const P = CanvasRenderingContext2D.prototype, f = P.fillRect; let n = 0; P.fillRect = function (x, y, w, h) { if (w === 18 && h === 3 && this.fillStyle === '#120d1f') n++; return f.apply(this, arguments); };
  try { render(1); } finally { P.fillRect = f; } return [n, !!HWD.act]; })()""")
t.pg.keyboard.up('KeyE'); t.step(2)
t.check('its own bar says how far along it is: no second one, empty, hangs over it while the warden helps', bars == [0, True], bars)
r = t.js("(k => [HS.lots[k].b, hSites().includes(k), HWORK.wdAt])(%s)" % json.dumps(wait))
t.check('E held there: the warden raises the building waiting its turn (it stays waiting for the town\'s hands)', r[0] > b0 and not r[1], [b0, r])
t.js(AWAY)

# ---------------- the builders' lodge ----------------
t.js("(() => { const u = HU.cmd; u.x = u.px = hMid() + 20; u.y = u.py = 184; u.path = null; u.mx = null; return 1; })()")   # (at home: BUILD lays out only there)
t.key('b'); t.step(2); press('group CRAFT'); t.step(2); t.look()
r = [q[0] for q in t.tags() if q[0] == 'btn:build lodge']
t.check('BUILD offers the builders\' lodge (a carpenter\'s hut first)', bool(r) and t.js("HB.lodge.lv[0].n") == "CARPENTER'S HUT", r)
t.key('Escape'); t.step(2); t.js(AWAY)
lk = t.js(PLACE + "('lodge')")
t.js("(k => { hBuilt(k); return 1; })(%s)" % json.dumps(lk))
r = t.js("(() => { const L = HS.lots[%s]; return [hLodgeLv(), hSitesN(), hWorkKeep(), HS.folk.length, hGiveLines(L, hDef(L)).map(l => l[1])]; })()" % json.dumps(lk))
t.check('with a carpenter\'s hut three go up at once, and more hands are kept for them; its card says so',
        r[0] == 1 and r[1] == B['sites'][1] and r[2] == min(W['hands'] + B['keep'][1], r[3]) and any(('%d buildings go up at once' % B['sites'][1]) in s for s in r[4]), r)
r = t.js("(ks => [hSites(), hQueue().length])(%s)" % K)
t.check('all three of the line are worked now', len(r[0]) == min(3, r[1]), r)
r = t.js("(() => { const L = HS.lots[%s]; L.lv = 3; const k = hSiteK('x', 2, false); L.lv = 1; return [k, hCrewK(2, false) * BALANCE_CONFIG.work.builders.pace[3] * hTreeBuildK()]; })()" % json.dumps(lk))
t.check('a master builders\' hall makes each pair of hands count for its pace', abs(r[0] - r[1]) < 1e-9, r)

# ---------------- the night ----------------
# (everything laid out so far finished, then two more: one by the hearth, one out in the dark)
t.js("(() => { for (const k of hQueue()) hBuilt(k); return hQueue().length; })()")
# (the dark one out of reach of every street lamp, lit or not: the lamplighter lights them at dusk)
r = t.js("""(() => { for (const k of HCOST) HS.stock[k] = 999; const m = hMid(), out = { lit: null, dark: null }, ids = hVilLamps().map(l => l.id), was = HVIL.lit;
  const allLit = k => { HVIL.lit = {}; for (const i of ids) HVIL.lit[i] = 1; HWORK.lightT = -1; const v = hBldLit(k); HVIL.lit = was; HWORK.lightT = -1; return v; };
  for (let dx = 40; dx <= 140 && !out.lit; dx += 20) for (const s of [1, -1]) { for (const y of [150, 140, 130, 230, 250]) { const k = hBuildAt('house', m + s * dx, y, 3); if (!k) continue; if (hBldLit(k)) { out.lit = k; break; } hRaze(k); } if (out.lit) break; }
  for (let dx = 600; dx >= 200 && !out.dark; dx -= 16) for (const s of [1, -1]) { for (const y of [330, 310, 290, 270, 90, 70]) { const k = hBuildAt('house', m + s * dx, y, 3); if (!k) continue; if (!allLit(k)) { out.dark = k; break; } hRaze(k); } if (out.dark) break; }
  HS.fell = []; hFellWaitSet(); return [out.lit, out.dark, hQueue()]; })()""")
lit, dark = r[0], r[1]
LD = json.dumps([lit, dark])
t.check('one laid out by the hearth (lit after dark), one out where no lamp reaches', bool(lit) and bool(dark) and r[2] == [lit, dark], r)
# (dusk: what works on is said once)
LOT = "((k, kind, lv) => { HS.lots[k] = { k: kind, lv, up: 0, b: 0, seed: 5, acc: 0 }; delete HS.ruins[k]; hDirty(); hAssign(); return 1; })"
t.js(LOT + "('-4n', 'forge', 2)"); t.js(LOT + "('-5n', 'council', 1)")
t.js("(() => { if (!HS.folk.some(f => f.job === '-4n')) { const f = HS.folk.find(q => !q.job && !q.out); f.job = '-4n'; f.st = 'start'; f.post = null; } return 1; })()")   # (a smith at the forge: the few the town has are mostly kept for building)
# (the forge's order long enough to last past dusk and through the night's watch: it is only the night's work that is checked)
t.js("(() => { HS.orders = []; hOrderGear(hArmsList()[0]); if (HS.orders[0]) HS.orders[0].secs = Math.max(HS.orders[0].secs, 600); const T = HTECH.find(q => !hResearchWhy(q)); HS.res = { id: T.id, p: 0 }; HS.army[0].tr = 3000; return 1; })()")
t.js("G.clock = .6; TOWN.feed.length = 0; 0"); t.step(4)
ok = t.until("G.dn <= .3", most=4000, by=10); t.step(2)
feed = t.js("TOWN.feed.map(f => f.text)")
t.check('at dusk the news says the builders work on by lamplight, which waits for daylight, and the drill, the smiths and the council go on',
        ok and any('by lamplight the builders work on' in s for s in feed) and any('waits for daylight' in s for s in feed) and any('drill on by torchlight' in s and 'smiths' in s and 'council' in s for s in feed), feed)
t.js("G.clock = .75; 0"); t.step(2)
# (the lit one well short of done, so the night's watch cannot see it through: a building finished reads 9 below)
r0 = t.js("(ks => { HS.army[0].tr = 600; const L = HS.lots[ks[0]]; if (L.up) L.b = Math.min(L.b, .2); return [ks.map(k => HS.lots[k].up ? HS.lots[k].b : 9), HS.orders[0].b, HS.res.p, HS.army[0].tr]; })(%s)" % LD)
# (the hands at it counted across the night, not at one instant: one may be stepping off the site just then)
seen = 0
for _ in range(9):
    t.step(100); seen = max(seen, t.js("HS.folk.filter(f => f.act === 'build').length"))
r1 = t.js("(ks => [ks.map(k => HS.lots[k].up ? HS.lots[k].b : 9), HS.orders[0] ? HS.orders[0].b : 1, HS.res ? HS.res.p : 1, HS.army[0].tr, G.dn, HS.folk.filter(f => f.act === 'build').length, hSiteWord(ks[1])[0], HWORK.at])(%s)" % LD)
r1[5] = max(r1[5], seen)
t.check('after dark the building by the hearth goes up with the town\'s hands at it', r1[4] <= .3 and r1[0][0] > r0[0][0] and (r1[5] > 0 or r1[0][0] == 9), [r0, r1])
t.check('the one with no lamp near it waits for daylight, and says so', r1[0][1] == r0[0][1] and r1[6].startswith('waits for daylight'), [r0, r1])
r = t.js("(k => { const d = G.dn; G.dn = 1; const a = hSiteK(k, 2, false); G.dn = 0; const b = hSiteK(k, 2, false); G.dn = d; return [a, b]; })(%s)" % json.dumps(lit))
t.check('by lamplight the town\'s hands work at the config\'s half pace', abs(r[1] - r[0] * NG['build']) < 1e-9 and r[0] > 0, r)
r = t.js("(() => { const o = HS.orders[0]; return [o ? hOrderSmiths(o) : -1, o ? hOrderWords(o) : '', HS.folk.filter(f => f.job === '-4n').map(f => f.st + ':' + f.act)]; })()")
t.check('the forge\'s smiths work its order through the night', r1[1] > r0[1] and (r[0] > 0 or r1[1] >= 1) and 'by day' not in r[1], [r0[1], r1[1], r])
t.check('the council learns through the night', r1[2] > r0[2], [r0[2], r1[2]])
t.check('a recruit drills at the config\'s half pace by torchlight', abs((r0[3] - r1[3]) - 900 * NG['train']) <= 2, [r0[3], r1[3]])
tip = t.js("hYardTip(HS.army[0]).map(l => l[0])")   # (what the yard's figure says under the pointer)
t.check('the recruit\'s tip says so', any('by torchlight' in s for s in tip), tip)
# (pictures: the one by the hearth with its builders by lamplight; the dark one saying it waits, the warden off its ring)
NEAR = "(k => { const u = HU.cmd, r = hLotRect(k); u.x = u.px = r[0] + r[2] / 2; u.y = u.py = r[1] + r[3] + BALANCE_CONFIG.build.work.near + BALANCE_CONFIG.work.builders.ring + 30; u.path = null; u.mx = null; for (let i = 0; i < 90; i++) render(1); return 1; })"
t.js(NEAR + "(%s)" % json.dumps(lit)); t.step(2); t.shot('hearth_builders_night_lit.png')
t.js(NEAR + "(%s)" % json.dumps(dark)); t.step(2); t.shot('hearth_builders_night_dark.png')
t.js(AWAY)
# (a lantern by the dark one lights it)
r = t.js("""(k => { const [x, y] = hLotAt(k), r = hLotRect(k); let lk = null; for (const [dx, dy] of [[-r[2] / 2 - 14, 4], [r[2] / 2 + 14, 4], [0, 22], [-r[2] / 2 - 22, 12], [r[2] / 2 + 22, 12]]) { lk = hBuildAt('lamp', x + dx, y + dy, 3); if (lk) break; }
  if (!lk) return [null]; hBuilt(lk); HWORK.lightT = -1; return [lk, hBldLit(k)]; })(%s)""" % json.dumps(dark))
t.step(900)
b2 = t.js("HS.lots[%s] ? HS.lots[%s].b : 1" % (json.dumps(dark), json.dumps(dark)))
t.check('a lantern put up by it lights it, and the builders come to it by night', bool(r[0]) and r[1] and b2 > 0, [r, b2])
t.js("render(1); render(1)"); t.shot('hearth_builders_night.png')

# ---------------- kept, and drawn ----------------
t.js("G.clock = .2; 0"); t.step(4)
for _ in range(2):
    t.js(PLACE + "('house')")
t.js("HS.fell = []; hFellWaitSet(); 0")
q0 = t.js("(() => { const q = hQueue(); HS.queue = [q[q.length - 1]].concat(q.slice(0, -1)); return hQueue(); })()")
r = t.js("(() => { const d = JSON.parse(JSON.stringify(hearthSave())); hearthLoad(d); hearthBegin(false); return [hQueue(), hLodgeLv()]; })()")
t.check('the town kept and opened again: its queue in the order it was put in, and its lodge', r[0] == q0 and r[1] == 1, [q0, r])
# (nothing wild about: with a foe near the warden a click on a building is a blow, and opens nothing, 15-warden.js hWorldClick.
# And none of the line far along: the second of it was finished now and then before the click came, which then went to the
# next one, out of the warden's sight)
t.js("(() => { for (const q of hQueue()) HS.lots[q].b = Math.min(HS.lots[q].b, .1); const u = HU.cmd, k = hQueue()[1], r = hLotRect(k); u.x = u.px = r[0] - 30; u.y = u.py = r[1] + r[3] + 20; u.path = null; u.mx = null; HBESTS.t = HSITE.ambT = 1e15; for (const o of HU.list) if (o.team !== 0) o.gone = true; return 1; })()")
t.step(60); t.js("HUI.toasts.length = 0; TOWN.feed.length = 0; TOWN.report = null; 0")   # (and no news on the screen: a line of it over the building takes the click, and goes)
p = t.js("(" + AT + ")((r => [r[0] + r[2] / 2, r[1] + r[3] / 2])(hLotRect(hQueue()[1])))")
t.pg.mouse.move(p[0], p[1]); t.js("render(1); render(1)"); t.click(p[0], p[1]); t.step(2)
t.check('a click on a building going up opens its card', t.js("TOWN.sel") == t.js("hQueue()[1]"), t.js("[TOWN.sel, TOWN.hoverKey, hQueue(), HWD.danger, UI.open, HU.list.filter(o => o.team !== 0 && !o.gone).map(o => [o.kind || o.cls, Math.round(Math.hypot(o.x - HU.cmd.x, o.y - HU.cmd.y))]).slice(0, 5)]"))
r = [q[0] for q in t.tags() if q[0].startswith('btn:queue')]
t.check('a building going up has the whole line on its card, and nothing to move it along', r == ['btn:queue'], r)
press('queue'); t.step(2)
t.check('the whole line opens TOWN > GOING UP', t.js("[HLED.tab, HLED.sec.town]") == ['town', 'queue'])
t.key('Escape'); t.step(2)
t.js("render(1); render(1)"); t.shot('hearth_builders_day.png')
t.check('drawn, by day and by night, with the ring and the line, without a fault', not t.errs, t.errs[:2])
t.done()
