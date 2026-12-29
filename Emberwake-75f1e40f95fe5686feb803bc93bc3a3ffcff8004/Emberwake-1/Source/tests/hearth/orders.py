# Orders that end (brief 4, phase 1: items 1.2, 1.9 and 1.11). A squad's fighting order ends when its fight does: no foe
# near it for 20 s once it has fought (or stands out past the land), the warden far from it for 10 s out there, the
# thing it charged dead and nothing else to fight, or the squad broken; then it falls back to the warden if near, else
# to its posts. A squad told to HOLD at the gate before a fight holds it. A soldier out of bed waits in the town while
# the squad is away. After a fall every squad comes home. A squad home from the war table stands on its post. FOLLOW
# has a leash past the land, asked once and paused. Struck, the warden is defended by the soldiers near them. A far
# squad says where it is on the strip. The wheel's FORMATION slice never writes a position into the save, and a tap of
# Q is no order.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

GO = """([x, y, n]) => { const u = HU.cmd; u.x = u.px = x; u.y = u.py = y; HWD.reg = hRegAt(x, y).id; u.hp = u.maxhp; u.inv = 0; u.st = 'idle'; u.flee = 0; HWD.fall = 0; HWD.in = null; u.hid = 0; HWD.road = null;
  TOWN.camX = x; TOWN.camY = y; TOWN.snap = 1; G.bannerQ.length = 0; G.banner = null; for (let i = 0; i < n; i++) { tick(); render(1); } hNearScan(); return HWD.near ? HWD.near.label : null; }"""
# every squad's saved order word, its live order, how many stand in it and where it is from home
SQ = "HARMY.q.slice(0, 3).map((q, i) => [HS.sq[i].o, q.ord, q.n, Math.round(Math.hypot(q.cx - hMid(), q.cy - HPLAN.walk)), Math.round(Math.hypot(q.cx - HU.cmd.x, q.cy - HU.cmd.y))])"
# the squads set down where they are told, in the flesh, so that a scene starts at once
PUT = """([x, y]) => { for (let i = 0; i < 3; i++) { const q = HARMY.q[i]; for (const u of q.units) { u.x = u.px = x + ((u.id * 37) % 60) - 30; u.y = u.py = y + ((u.id * 13) % 30) - 15 + i * 24; u.flee = 0; u.rest = 0; } q.cx = x; q.cy = y + i * 24; q.ax = x; q.ay = y + i * 24; if (q.goal) { q.goal = null; q.path = null; if (q.ord === 'move' || q.ord === 'back') q.ord = 'hold'; } } for (let i = 0; i < 20; i++) tick(); }"""
# a hostile pack set on the squads: wolves with the dark in them hunt whatever they see
PACK = "([x, y, n]) => { const q = hWildBand('wolf', n, x, y, 2, { st: 'hunt', dark: 1 }); for (const u of q.units) { u.calm = 0; u.inv = 0; } return q.units.length; }"
CLEAR = "for (const u of HU.list) if (u.team !== 0 && u !== HU.cmd) u.gone = true; for (let i = 0; i < 20; i++) tick()"
FALL = """(() => { const u = HU.cmd; u.inv = 0; u.safeT = 0; hCmdFall(u, null); let n = 0; while (n < 900 && (HWD.fall > 0 || u.st === 'down') && !(TOWN.ask && TOWN.ask.fall)) { tick(); n++; } return n; })()"""

t = Town()
t.grow(); t.step(200)
t.js("HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; HS.witch.told.bolt = 1; for (const a of HS.army) a.tr = 0; HS.told.leash = 0; for (let i = 0; i < 60; i++) tick()")
mid = t.js("hMid()"); walk = t.js("HPLAN.walk"); fire = t.js("HPLAN.fire")
O = t.js("BALANCE_CONFIG.orders")
# a spot out past the land to the east, by how far past the lamps (quiet: the first from there on with no den, camp, barrow or hall
# beside the road, whose people would be about)
def out(gap, quiet=False):
    return t.js("(() => { const busy = x => %s && HC.sites.some(s => s.kind !== 'grove' && Math.hypot(s.x - x, s.y - HPLAN.walk) < s.r + 260); let x = hMid() + hTownHalf(); while ((hClaimGap(x, HPLAN.walk) < %d || busy(x)) && x < hMid() + 6000) x += 10; return x; })()" % ('true' if quiet else 'false', gap))
n0 = t.js("HARMY.q.slice(0, 3).map(q => q.n)")
t.check('six trained soldiers stand in three squads to begin with', sum(n0) == 6 and all(n > 0 for n in n0), n0)

# ---------------- an order ends when its fight ends ----------------
x1 = out(120)
t.js("HARMY.sel = 7; hOrder('hold', %d, HPLAN.walk)" % x1); t.js("(%s)(%s)" % (PUT, json.dumps([x1, walk])))
t.js("(%s)(%s)" % (GO, json.dumps([x1 - 60, walk + 40, 2])))
t.js("(%s)(%s)" % (PACK, json.dumps([x1 + 140, walk, 3])))
fought = t.until("HARMY.q.slice(0, 3).some(q => q.fought)", 900, 10)
dead = t.until("!HU.list.some(u => hAlive(u) && u.team === 2)", 3600, 20)
if not dead: t.js(CLEAR)
end = t.until("HS.sq.slice(0, 3).every(Q => Q.o === 'follow' || Q.o === 'post')", 1800, 10)
d = t.js(SQ)
t.check('held out past the lamps and set on by wolves, every squad is FOLLOWING or AT THEIR POSTS within 30 s of the fight ending', fought and end and all(q[0] in ('follow', 'post') for q in d), [fought, dead, end, d])
t.check('with you near, they fall back to you: FOLLOW, not a long walk to their posts', all(q[0] == 'follow' for q in d), d)
log = t.js("TOWN.log.slice(0, 12).map(l => l.text)")
t.check("the feed says why: 'the fight is over; they fall back to you'", any('fight is over' in s and 'fall back' in s for s in log), log[:6])

# ---------------- a HOLD at the gate before a fight is kept ----------------
t.js("(%s)(%s)" % (GO, json.dumps([mid, fire + 30, 2]))); t.js("hArmyRecall(); for (let i = 0; i < 30; i++) tick()")
gx = t.js("hGateX(1) - 30")
t.js("HARMY.sel = 7; hOrder('hold', %d, HPLAN.walk)" % gx); t.js("(%s)(%s)" % (PUT, json.dumps([gx, walk])))
t.js("for (let i = 0; i < %d; i++) tick()" % (O['quietT'] + 300))
d = t.js(SQ)
t.check('told to HOLD at the gate with no fight, they still hold it after the quiet time (the order needs a fight, or the open country, to end)', all(q[0] == 'hold' for q in d), d)
# (out there the warden is only away, not in a fight: whatever of the country stands near the spot is sent off, and no blow
# lands, or a fall would bring every squad home, which is another rule)
t.js("(%s)(%s)" % (GO, json.dumps([mid + 1300, 184, 2]))); t.js("for (const o of HU.list) if (o.team !== 0 && o !== HU.cmd && Math.hypot(o.x - HU.cmd.x, o.y - HU.cmd.y) < 700) o.gone = true; HU.cmd.inv = %d" % (O['farT'] + 260))
t.js("for (let i = 0; i < %d; i++) tick()" % (O['farT'] + 200))
d = t.js(SQ); far = t.js("[Math.round(HU.cmd.x - hMid()), HU.cmd.st, HWD.fall | 0]")
t.check('and you going far from the town does not end a HOLD inside it', all(q[0] == 'hold' for q in d), [d, far])
t.js("(%s)(%s)" % (GO, json.dumps([mid, fire + 30, 2]))); t.js("hArmyRecall(); for (let i = 0; i < 30; i++) tick()")

# ---------------- a soldier out of bed waits in the town ----------------
x2 = out(500)
t.js("HARMY.sel = 7; hOrder('hold', %d, HPLAN.walk)" % x2); t.js("(%s)(%s)" % (PUT, json.dumps([x2, walk]))); t.js("(%s)(%s)" % (GO, json.dumps([x2 - 40, walk + 40, 2])))
r = t.js("""(() => { const a = HS.army.find(a => a.sq === 0 && a.u); if (!a) return null; a.u.gone = true; a.u = null; a.w = 1; const n = a.n; tick(); tick(); const u = a.u; if (!u) return { n, none: 1 };
  let far = 0; for (let i = 0; i < 900; i++) { tick(); far = Math.max(far, hClaimGap(u.x, u.y)); } return { n, wait: u.wait, far: Math.round(far), gap: Math.round(hClaimGap(u.x, u.y)), d: Math.round(Math.hypot(u.x - hMid(), u.y - HPLAN.walk)), log: TOWN.log.slice(0, 6).map(l => l.text) }; })()""")
t.check("a soldier on their feet again while the squad holds 500 px out past the lamps waits in the town: 15 s later they have not left it", r and not r.get('none') and r['wait'] == 1 and r['far'] == 0, r)
t.js("(%s)(%s)" % (GO, json.dumps([mid, fire + 30, 2]))); t.js("hArmyRecall(); for (let i = 0; i < 60; i++) tick()")
w = t.js("HS.army.map(a => a.u && a.u.wait ? 1 : 0)")
t.check('called home, the squad takes them back into its ranks (nobody waits any more)', sum(w) == 0, w)
# (where a squad is, is where its people out there are, not part of the way to the one at home: it looks for foes about that place,
# and sets out from it. Told to go on, it goes at once, and the one at home goes after it and is reckoned in once up with it. And
# one of squad II, at its post, is moved to squad I in the ledger while that is out: on the way to it in the same way)
t.js("HARMY.sel = 7; hOrder('hold', %d, HPLAN.walk)" % x2); t.js("(%s)(%s)" % (PUT, json.dumps([x2, walk]))); t.js("(%s)(%s)" % (GO, json.dumps([x2 - 40, walk + 40, 2])))
r = t.js("""((x, y) => { const q = HARMY.q[0], a = HS.army.find(a => a.sq === 0 && a.u); if (!a) return null; a.u.gone = true; a.u = null; a.w = 1; tick(); tick(); const u = a.u; let late = u; if (!u || q.units.length < 2) return null;
  const off = () => { const L = q.units.filter(o => o !== late); return Math.round(Math.hypot(q.cx - L.reduce((n, o) => n + o.x, 0) / L.length, q.cy - L.reduce((n, o) => n + o.y, 0) / L.length)); }; for (let i = 0; i < 30; i++) tick(); const home = [u.wait, off(), Math.round(Math.hypot(u.x - q.cx, u.y - q.cy))];
  HARMY.sel = 1; hOrder('hold', x, y); const told = u.wait; let most = 0, n = 0, there = 0; while ((u.wait || !there) && n < 4000) { tick(); n++; if (u.wait) most = Math.max(most, off()); if (!there && Math.hypot(q.ax - x, q.ay - y) < 6) there = n; } tick(); const r = { home, told, most, n, there, up: Math.round(Math.hypot(u.x - q.ax, u.y - q.ay)), wait: u.wait, of: q.n };
  const Q = HARMY.q[1], P = hPostFor(1), b = HS.army.find(a => a.sq === 1 && a.u); HARMY.sel = 2; hOrder('post'); Q.ax = P[0]; Q.ay = P[1]; Q.goal = null; Q.ord = 'hold'; for (const o of Q.units) { o.x = o.px = P[0]; o.y = o.py = P[1]; } tick();
  const ok = hArmyTo(b, 0); late = b.u; tick(); tick(); r.moved = [ok, b.u.sq === q, b.u.wait, off(), Math.round(Math.hypot(b.u.x - q.cx, b.u.y - q.cy))]; hArmyTo(b, 1); tick(); tick(); r.back = [b.u.sq === Q, b.u.wait]; return r; })(%d, HPLAN.walk)""" % (x2 + 60))
t.check('the squad is where its people out there are, not half-way to the one who waits at home', bool(r) and r['home'][0] == 1 and r['home'][1] <= 3 and r['home'][2] > 500, r)
t.check('told to go on, the one at home goes after them and is one of the squad again once up with it; it never reckons its place by them on the way', bool(r) and r['told'] == 2 and r['most'] <= 6 and r['wait'] == 0 and r['up'] < 130, r)
t.check('...nor stands still for them: it is at its new place, 60 px on, within a few seconds', bool(r) and 0 < r['there'] < 300, r)
t.check('one of squad II, at its post, moved to squad I out there, is on the way in the same way; and moved back, one of II again', bool(r) and r['moved'][:3] == [True, True, 2] and r['moved'][3] <= 3 and r['moved'][4] > 500 and r['back'] == [True, 0], r)
t.js("(%s)(%s)" % (GO, json.dumps([mid, fire + 30, 2]))); t.js("hArmyRecall(); for (let i = 0; i < 60; i++) tick()")

# ---------------- a scripted charge: the target dies, the squads come back to you ----------------
x3 = out(150)
t.js("HARMY.sel = 7; hOrder('follow')"); t.js("(%s)(%s)" % (GO, json.dumps([x3, walk, 2]))); t.js("(%s)(%s)" % (PUT, json.dumps([x3 - 40, walk])))
t.js("(%s)(%s)" % (PACK, json.dumps([x3 + 230, walk, 3])))
r = t.js("""(() => { const c = HU.cmd, foe = HU.list.find(u => hAlive(u) && u.team === 2 && u.cap) || HU.list.find(u => hAlive(u) && u.team === 2); HARMY.sel = 7;
  hWheelDo({ wx: foe.x, wy: foe.y, foe, t: 20, ux: 0, uy: 0 }, 1); const o = HARMY.q.slice(0, 3).map(q => [q.ord, q.tgt === foe]); for (let i = 0; i < 90; i++) tick(); return { o, word: HARMY.q.map(q => q.ord) }; })()""")
t.check('CHARGE from the wheel, aimed at a wolf, sets every squad charging at that one', all(q[0] == 'charge' and q[1] for q in r['o']), r)
t.js("for (const u of HU.list) if (u.team === 2) u.gone = true")   # the target, and its pack with it, dead
back = t.until("HARMY.q.slice(0, 3).every(q => !q.n || q.ord === 'follow')", 600, 5)
d = t.js(SQ)
t.check('within 10 s of the target dying, every squad is FOLLOWING (or fighting within 250 px)', back and all(q[0] == 'follow' for q in d), [back, d])
t.check('no squad parks on HOLD far from you', all(q[4] < 300 for q in d), d)

# ---------------- after a fall every squad comes home ----------------
x4 = out(700)
t.js("HARMY.sel = 7; hOrder('hold', %d, HPLAN.walk)" % x4); t.js("(%s)(%s)" % (PUT, json.dumps([x4, walk]))); t.js("(%s)(%s)" % (GO, json.dumps([x4 - 40, walk + 40, 2])))
t.js(FALL)
d0 = t.js(SQ)
home = t.until("HARMY.q.slice(0, 3).every(q => !q.n || Math.hypot(q.cx - hMid(), q.cy - HPLAN.walk) < 500)", 2400, 20)
d = t.js(SQ)
t.check('you fall out there: every squad is called home at once (AT THEIR POSTS), followers or not', all(q[0] == 'post' for q in d0), d0)
t.check('and within 40 s none is left more than 500 px from home', home, d)
t.js("(%s)(%s)" % (GO, json.dumps([mid, fire + 30, 2]))); t.js("for (let i = 0; i < 60; i++) tick()")

# ---------------- home from the war table, they stand on their posts ----------------
r = t.js("""(() => { const S = HS, a = S.army.filter(x => x.sq === 0 && hFit(x)); if (!a.length) return null; HARMY.sel = 7; hOrder('follow');
  const M = { id: ++S.mid, k: 'raid', site: -1, reg: HWD.reg, sq: 1, who: a, pk: [], st: 'back', t: 0, t0: 10, tw: 10, tb: 5, x0: hMid(), y0: 184, x1: hMid() + 900, y1: 184, res: { win: 1, lines: [], loot: {}, lost: [] } };
  for (const x of a) { x.aw = M.id; const u = x.u; if (u) { u.gone = true; x.u = null; } } S.missions.push(M); for (let i = 0; i < 12; i++) tick(); return [S.missions.length, S.sq[0].o, HARMY.q[0].ord, HARMY.q[0].n, !!TOWN.report]; })()""")
t.check('squad I comes home from a war-table raid (a report stands)', r and r[0] == 0 and r[3] > 0 and r[4], r)
post = t.until("(() => { const q = HARMY.q[0], P = hPostFor(0); return HS.sq[0].o === 'post' && Math.hypot(q.cx - P[0], q.cy - P[1]) < 60; })()", 900, 10)
d = t.js(SQ)
t.check('and goes to its posts, not to FOLLOW (the others still follow you)', post and d[0][0] == 'post' and d[1][0] == 'follow', [post, d])
t.js("TOWN.report = null; TOWN.repq = []")

# ---------------- the leash on FOLLOW ----------------
t.js("HARMY.sel = 7; hOrder('follow'); for (let i = 0; i < 30; i++) tick()")
# (nothing is asked while a foe is near: that would stop the day in the middle of a fight)
x5 = out(O['leash'] + 150, quiet=True)
t.js("(%s)(%s)" % (GO, json.dumps([x5, walk, 2])))
ask = t.until("TOWN.ask && TOWN.ask.title.startsWith('SQUAD')", 300, 5)
a = t.js("TOWN.ask ? { title: TOWN.ask.title, hold: TOWN.ask.hold, opts: TOWN.ask.opts.map(o => o[0]), speed: hearthSpeed() } : null")
t.check('more than 600 px past the lamps with squads following, one card asks whether they come: and the day stands still for it', ask and a and a['hold'] and a['speed'] == 0 and any('HOME' in o for o in a['opts']) and a['title'].startswith('SQUADS I, II AND III'), a)
t.js("render(1); render(1)"); t.shot('hearth_orders_leash.png')
t.js("TOWN.ask.opts.find(o => o[0].includes('HOME'))[1](); for (let i = 0; i < 20; i++) tick()")
d = t.js(SQ)
t.check("'THEY GO HOME' sends every following squad to its posts (one card for all of them)", all(q[0] == 'post' for q in d) and not t.js("!!TOWN.ask"), d)
t.js("(%s)(%s)" % (GO, json.dumps([mid, fire + 30, 2]))); t.js("for (let i = 0; i < 60; i++) tick(); HARMY.sel = 7; hOrder('follow'); for (let i = 0; i < 30; i++) tick()")
t.js("(%s)(%s)" % (GO, json.dumps([x5, walk, 2])))
ask = t.until("TOWN.ask && TOWN.ask.title.startsWith('SQUAD')", 300, 5)
t.js("TOWN.ask.opts.find(o => o[0].includes('ALWAYS'))[1](); for (let i = 0; i < 20; i++) tick()")
t.js("(%s)(%s)" % (GO, json.dumps([mid, fire + 30, 2]))); t.js("for (let i = 0; i < 60; i++) tick()")
t.js("(%s)(%s)" % (GO, json.dumps([x5, walk, 2]))); t.js("for (let i = 0; i < 200; i++) tick()")
d = t.js(SQ); again = t.js("!!TOWN.ask")
t.check("'ALWAYS WITH ME' is remembered: out past the lamps again, no card, and the squads follow", t.js("HS.told.leash") == 1 and not again and all(q[0] == 'follow' for q in d), [again, d])
w = t.js("hOrderWord(0)")
t.check("the strip says how far out they are with you: 'WITH YOU, N OUT'", 'WITH YOU' in w[0] and 'OUT' in w[0] and 'past the lamps' in w[1], w)
t.js("(%s)(%s)" % (GO, json.dumps([mid, fire + 30, 2]))); t.js("hArmyRecall(); for (let i = 0; i < 60; i++) tick()")

# ---------------- a far squad says so on the strip ----------------
x6 = out(900)
t.js("HARMY.sel = 1; hOrder('hold', %d, HPLAN.walk)" % x6); t.js("(() => { const q = HARMY.q[0]; for (const u of q.units) { u.x = u.px = %d + ((u.id * 7) %% 30); u.y = u.py = HPLAN.walk; } q.cx = q.ax = %d; q.cy = q.ay = HPLAN.walk; q.goal = null; q.path = null; q.ord = 'hold'; for (let i = 0; i < 20; i++) tick(); })()" % (x6, x6))
w = t.js("hOrderWord(0)")
t.check("squad I holding 900 px past the lamps, you at home: 'HOLDING 900 E', and the tip says it stands alone", w[0].startswith('HOLDING') and ' E' in w[0] and 'alone' in w[1] and 'east of the lamps' in w[1], w)
t.js("hArmyRecall(); for (let i = 0; i < 60; i++) tick()")

# ---------------- struck, you are defended by the soldiers near you ----------------
P0 = t.js("hPostFor(0)")
t.js("(%s)(%s)" % (GO, json.dumps([P0[0], P0[1] + 30, 2])))
r = t.js("""(() => { const c = HU.cmd, w = hBeastUnit('wolf', c.x + 30, c.y, 2, { calm: 0 }); w.inv = 0; c.hurtBy = w; c.hurtT = HU.t; c.hp = c.maxhp - 10; for (let i = 0; i < 24; i++) tick();
  const near = HS.army.filter(a => a.u && hAlive(a.u) && Math.hypot(a.u.x - c.x, a.u.y - c.y) < BALANCE_CONFIG.orders.guardR); return { near: near.length, ward: near.filter(a => a.u.ward > HU.t).length }; })()""")
t.check('struck at the gate, every soldier within 200 px of you turns to your attacker, whatever its order', r['near'] > 0 and r['ward'] == r['near'], r)
t.js(CLEAR)

# ---------------- 1.9: the wheel never writes a position into the save ----------------
t.js("(%s)(%s)" % (GO, json.dumps([mid, fire + 30, 2]))); t.js("hArmyRecall(); for (let i = 0; i < 30; i++) tick()")
r = t.js("""(() => { const c = HU.cmd, w = hBeastUnit('wolf', c.x + 50, c.y, 2, { calm: 0 }); HARMY.sel = 7; const bad = [];
  for (let k = 0; k < 8; k++) { hWheelDo({ wx: c.x + 261404.5, wy: c.y + 3, foe: w, t: 20, ux: 0, uy: 0 }, k); for (let i = 0; i < 3; i++) tick(); for (const Q of HS.sq) if (!HFORM.includes(Q.form)) bad.push([k, Q.form]); }
  hOrder('form', 261404.5); w.gone = true; return { bad, forms: HS.sq.map(Q => Q.form) }; })()""")
t.check('every slice of the wheel picked on a live army (the mouse far out in the world): no squad\'s formation is anything but a name', not r['bad'] and all(f in ('line', 'wedge', 'ring', 'loose', 'column') for f in r['forms']), r)
t.js("HS.sq[1].form = 261404.5; G.dirty = true; saveWorld(true)")   # (the old bug's value, planted in the save)
t.pg.wait_for_timeout(800); t.reload(); t.step(3)
forms = t.js("HS.sq.map(Q => Q.form)")
t.check("a saved formation that is no name is read back as LINE", forms[1] == 'line' and all(f in ('line', 'wedge', 'ring', 'loose', 'column') for f in forms), forms)
n_err = len(t.errs)
t.js("G.manual = true; HARMY.sel = 7; for (let i = 0; i < 10; i++) tick()")
t.pg.keyboard.down('KeyQ'); t.step(20); t.js("render(1); render(1)")
on = t.js("!!HARMY.wheel")
t.pg.keyboard.up('KeyQ'); t.step(6)
t.check('the wheel opens and draws after the reload with no error on the page', on and len(t.errs) == n_err, [on, t.errs[n_err:]])

# ---------------- 1.11: a tap of Q is not an order ----------------
t.js("HARMY.sel = 7; hOrder('follow'); for (let i = 0; i < 30; i++) tick()")
before = t.js("[HS.sq.map(Q => Q.o), HARMY.q.map(q => q.ord)]")
t.pg.mouse.move(200, 300)
for k in range(20):
    t.pg.keyboard.down('KeyQ'); t.step(5); t.pg.keyboard.up('KeyQ'); t.step(3)
after = t.js("[HS.sq.map(Q => Q.o), HARMY.q.map(q => q.ord)]")
hint = t.js("HARMY.hintT > HU.t - 60")
t.check('Q tapped 20 times with no foe under the mouse: no squad changes its order, and the hint shows instead', before == after and hint, [before, after, hint])
r = t.js("(() => { const c = HU.cmd, o = HARMY.q.map(q => q.ord); hWheelDo({ wx: c.x + 40, wy: c.y, foe: null, t: 40, ux: 0, uy: 0 }, 1); hWheelDo({ wx: c.x + 40, wy: c.y, foe: null, t: 40, ux: 0, uy: 0 }, 5); return [o, HARMY.q.map(q => q.ord)]; })()")
t.check('CHARGE and STRIKE THAT ONE, held and let go with no foe under the mouse, give no order', r[0] == r[1], r)

# ---------------- the game left and taken up again out in the wild: everybody is where they stood ----------------
# (two squads at your heel, the third on HOLD beside you, past the leash and asked about it already; and one soldier out of
# bed, who waits in the town. None of the first may be back in the town after CONTINUE, and nothing is asked over again)
# (the ground there has to be open. A town's country comes from its seed, and in about every other one a lake or a ridge lies by the
#  road just there: soldiers set down in it by hand are, rightly, not stood back in water or rock when the game is taken up again, and
#  wait in the town instead. So: on east to the first patch where the warden and everybody set down stand on open ground)
x3 = t.js("""(x => { const ok = x => { for (let dx = -130; dx <= 70; dx += 4) for (let dy = -30; dy <= 90; dy += 4) if (hFree(x + dx, HPLAN.walk + dy, 4, 0)) return 0; return 1; };
  while (!ok(x) && x < hMid() + 9000) x += 10; return x; })(%s)""" % json.dumps(out(O['leash'] + 150)))
t.js("(%s)(%s)" % (GO, json.dumps([x3, walk + 40, 2]))); t.js("HARMY.sel = 5; hOrder('follow'); HARMY.sel = 2; hOrder('hold', %d, HPLAN.walk); HS.told.leash = 0; for (const q of HARMY.q) q.leashOk = 1" % x3)
t.js("(%s)(%s)" % (PUT, json.dumps([x3, walk]))); t.js(CLEAR)
t.js("(() => { const a = HS.army.find(a => a.sq === 0 && a.u); a.u.gone = true; a.u = null; a.w = 1; tick(); tick(); })()")
WHERE = "HS.army.map(a => a.u ? [Math.round(a.u.x - hMid()), Math.round(a.u.y), a.u.wait | 0, Math.round(hClaimGap(a.u.x, a.u.y))] : null)"
was = t.js(WHERE)
wet = t.js("HS.army.filter(a => a.u && !a.u.wait && hFree(Math.round(a.u.x), Math.round(a.u.y), 4, 0)).length")
t.check('(the ground the squads were set down on out there is open: none of them stands in water or in rock)', wet == 0, [x3, wet])
t.js("G.dirty = true; saveWorld(true)"); t.pg.wait_for_timeout(800); t.reload(); t.js("G.manual = true; 0"); t.step(2); now = t.js(WHERE)
away = [k for k, q in enumerate(was) if q and not q[2]]
t.check('left and taken up again out in the wild, the squads stand where they stood', len(away) >= 4 and all(was[k][3] > 200 for k in away) and all(now[k] and abs(now[k][0] - was[k][0]) < 30 and abs(now[k][1] - was[k][1]) < 30 and not now[k][2] for k in away), [was, now])
w1 = [k for k, q in enumerate(was) if q and q[2]]
t.check('...and one who waited in the town waits there still', len(w1) == 1 and now[w1[0]] is not None and now[w1[0]][2] == 1 and now[w1[0]][3] == 0, [w1, was, now])
t.step(200); ask = t.js("[!!TOWN.ask, TOWN.ask ? TOWN.ask.title : '', HS.sq.map(Q => Q.o)]")
t.check('...and whether they are to follow you out is not asked a second time', not ask[0] and ask[2][0] == 'follow', ask)
t.done()
