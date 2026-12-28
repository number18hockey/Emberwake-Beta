# Leaders (game/16-hearth/96-leaders.js). In a squad of two or more, whoever has lived through the most leads it: a plume
# in the squad's colour on their helm (a friend's game sees it too) and a gold cap on their bar. When they die the squad's
# heart takes a greater blow, nobody leads for some seconds, and then the next takes it up; two leaders put in one squad,
# and the one who has seen more leads; a save keeps who leads. A squad left at its post is its leader's to command: the
# better of what comes, they go out to it in a wedge; the worse of it, they hold the gate from inside; half of them gone,
# they fall back to the fire and stand in a ring; and a squad with nothing coming its own way runs to one hard pressed. What
# you order yourself is done as you ordered it: there a leader only sees to a formation nobody chose. The badly hurt step
# back under a leader whatever the drill, an errand goes a little better with one, and a quiet day's round goes out at the
# gate and some way down the road.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

QUIET = "TOWN.report = null; TOWN.repq = []; TOWN.ask = null; G.banner = null; G.bannerQ.length = 0"
CALM = "HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; HS.witch.told.bolt = 1; HS.day = Math.max(HS.day, 3); G.clock = .3; updateSun()"
# the army as the part wants it: [name, arm, squad, what they have lived through]; dl: the drill; form: the formation the
# player chose. Everyone else on the field is taken off it, and the warden stands well out of the way
STAGE = """(([L, dl, form]) => { const S = HS, c = HU.cmd; %s; S.raid = null; HU.truce = {}; for (const u of HU.list) if (u !== c) u.gone = true; S.army.length = 0; S.fallen.length = 0; S.missions.length = 0; HDEF.beat.length = 0; HDEF.hand = 0; c.inv = 1e9; c.st = 'idle'; tick(); tick();
  for (let i = 0; i < 3; i++) { S.sq[i] = hSqBlank(); S.sq[i].dl = dl || 1; S.sq[i].form = form || 'line'; } hArmyBegin();
  for (const [n, k, sq, xp] of L) S.army.push({ id: ++S.aid, n, sk: 1, c: k, xp, hp: 1, sq, tr: 0, k: 0, w: 0, u: null, aw: 0, day: 1, raids: 0 });
  for (let i = 0; i < 40; i++) { c.x = c.px = hMid(); c.y = c.py = HPLAN.walk + 30; tick(); } return WHO(); })""" % QUIET
WHO = "window.WHO = () => HS.army.filter(a => a.ld).map(a => a.n + ':' + a.sq).sort()"
# foes that stand where they are put and do nothing: some way out past a gate (side), of a warden so strong
FOES = """(([side, d, n, str, y]) => { const out = []; for (let i = 0; i < n; i++) { const u = hRaider('brute', hGateX(side) + side * (d + (i % 3) * 12), (y || 184) - 20 + ((i / 3) | 0) * 14 + (i % 3) * 4, 3, 0, str, 0, {}); u.spd = 0; u.brain = () => {}; u.inv = 1e9; u.at = [u.x, u.y]; out.push(u); } window.__foes = (window.__foes || []).concat(out); return out.length; })"""
CLEAR = "(() => { for (const u of (window.__foes || [])) u.gone = true; window.__foes = []; tick(); })()"
# n ticks with the foes held in place, and what the squad was about at each: its leader's mind, its order, how it stood, where
RUN = """(([i, n]) => { const q = HARMY.q[i], o = { st: {}, form: {}, ord: {}, x0: 1e9, x1: -1e9 }; for (let k = 0; k < n; k++) { for (const u of (window.__foes || [])) { u.x = u.px = u.at[0]; u.y = u.py = u.at[1]; u.cd = 99; u.st = 'idle'; } tick(); const s = q.mind ? q.mind.st : '-'; o.st[s] = (o.st[s] | 0) + 1; o.form[q.form] = (o.form[q.form] | 0) + 1; o.ord[q.ord] = (o.ord[q.ord] | 0) + 1; for (const u of q.units) if (hAlive(u)) { o.x0 = Math.min(o.x0, u.x); o.x1 = Math.max(o.x1, u.x); } }
  o.now = [q.mind ? q.mind.st : '-', q.ord, q.form, Math.round(q.cx), Math.round(q.cy), q.n]; return o; })"""
CAPS = """(() => { let n = 0; const P = CanvasRenderingContext2D.prototype, f = P.fillRect, s = hArmyStrip; let on = 0; window.hArmyStrip = function () { on = 1; try { return s.apply(this, arguments); } finally { on = 0; } };
  P.fillRect = function (x, y, w, h) { if (on && w === 5 && h === 1 && String(this.fillStyle) === String(HUI.gold).toLowerCase()) n++; return f.apply(this, arguments); }; try { render(1); } finally { P.fillRect = f; window.hArmyStrip = s; } return n; })()"""

t = Town()
t.grow(); t.step(120)
t.js(CALM); t.js(WHO)
K = t.js("BALANCE_CONFIG.army.lead")

# ---------------- who leads ----------------
SIX = [['Ann', 'blade', 0, 3], ['Bet', 'pike', 0, 14], ['Cob', 'bow', 0, 1], ['Dan', 'blade', 1, 5], ['Eve', 'bow', 1, 0], ['Fay', 'scout', 2, 9]]
who = t.js("%s(%s)" % (STAGE, json.dumps([SIX, 1])))
t.check('in each squad of two or more, whoever has lived through the most leads; one alone leads nobody', who == ['Bet:0', 'Dan:1'], who)
hats = t.js("HS.army.map(a => [a.n, a.u ? a.u.look.hat : null, a.u ? hCoLookIn(hCoLookOut(a.u.look)).hat | 0 : null])")
t.check("a plume in the squad's colour on those two and on nobody else, and it goes over the wire to a friend's game with the rest of them", all(h[1] == h[2] == {'Bet': 11, 'Dan': 12}.get(h[0], 0) for h in hats), hats)
t.check("a gold cap on two bars of the squads' rows", t.js(CAPS) == 2, t.js(CAPS))
t.js("HS.army.forEach(a => { a.u.hp = a.u.maxhp; })"); t.js("TOWN.camX = HARMY.q[0].cx; TOWN.camY = HARMY.q[0].cy; TOWN.snap = 1; render(1); render(1)"); t.shot('hearth_leader.png')

# ---------------- the leader dies ----------------
DIES = "(n => { const a = HS.army.find(a => a.n === n), q = HARMY.q[a.sq], o = q.units.filter(u => u.a !== a && hAlive(u)); for (const u of o) { u.x = u.px = a.u.x + 12; u.y = u.py = a.u.y; u.mor = 90; } hFell(a.u, null); for (let i = 0; i < 12; i++) { for (const u of o) u.mor = Math.min(u.mor, 90); tick(); } return o.map(u => Math.round(90 - u.mor)); })"
one = t.js("%s('Cob')" % DIES)
lead = t.js("%s('Bet')" % DIES); w0 = t.js("[WHO(), HARMY.q[0].led ? 1 : 0, HARMY.q[0].cap ? 1 : 0]")
t.js("HS.army.push({ id: ++HS.aid, n: 'Gil', sk: 1, c: 'blade', xp: 1, hp: 1, sq: 0, tr: 0, k: 0, w: 0, u: null, aw: 0, day: 1, raids: 0 })")
w1 = t.js("(() => { const L = []; for (let k = 0; k < %d; k++) { tick(); if (HARMY.q[0].led) { L.push(k, HARMY.q[0].led.a.n); break; } } return L; })()" % (K['gap'] + 60))
log = t.js("TOWN.log.slice(0, 6).map(e => e.text)")
t.check('the squad takes the death of its leader harder than another', len(one) == 2 and len(lead) == 1 and lead[0] >= max(one) + K['loss'] - 2, [one, lead])
t.check('for some seconds nobody leads it, and then the next takes it up, and it is said', w0 == [['Dan:1'], 0, 0] and len(w1) == 2 and w1[1] == 'Ann' and K['gap'] - 30 <= w1[0] <= K['gap'] + 15 and any('Ann takes up the lead of Squad I in place of Bet' in s for s in log), [w0, w1, log[:3]])

# ---------------- two leaders in one squad; a save ----------------
t.js("hArmyTo(HS.army.find(a => a.n === 'Dan'), 0); for (let i = 0; i < 30; i++) tick()"); who = t.js("WHO()")
t.check('a leader sent to another squad: whoever of the two has lived through more leads it, and the one left alone behind leads nobody', who == ['Dan:0'], who)
t.js("hArmyTo(HS.army.find(a => a.n === 'Eve'), 2); for (let i = 0; i < 400; i++) tick()"); b = t.js("WHO()")
t.js("G.dirty = true; saveWorld(true)"); t.pg.wait_for_timeout(800); t.reload(); t.step(3); t.js(WHO); a0 = t.js("WHO()"); t.step(40); a1 = t.js("WHO()")
t.check('saved and loaded again, the same people lead, from the first', b == a0 == a1 == ['Dan:0', 'Fay:2'], [b, a0, a1])
t.js(CALM)

# ---------------- at its post: the better of it, and the worse ----------------
FOUR = [['Ann', 'blade', 0, 60], ['Bet', 'pike', 0, 60], ['Cob', 'blade', 0, 60], ['Dan', 'blade', 0, 60]]
gx = t.js("[hGateX(-1), hGateX(1), hMid(), HPLAN.walk]")
t.js("%s(%s)" % (STAGE, json.dumps([FOUR, 2]))); t.js("%s([-1, 70, 1, 1])" % FOES); r = t.js("%s([0, 240])" % RUN)
t.check('a squad at its post that is the better of what comes goes out at the gate to it, in a wedge', r['now'][0] == 'out' and r['ord'].get('charge', 0) > 150 and r['form'].get('wedge', 0) > 60 and r['x0'] < gx[0] - 20, r)
t.js(CLEAR); r = t.js("%s([0, 500])" % RUN)
t.check('... and when it is over goes back to its post, in the formation you chose', r['now'][0] == 'post' and r['now'][1] != 'charge' and r['form'].get('line', 0) > 60, r)
RAW = [['Ann', 'blade', 0, 1], ['Bet', 'pike', 0, 0], ['Cob', 'blade', 0, 0], ['Dan', 'blade', 0, 0]]
t.js("%s(%s)" % (STAGE, json.dumps([RAW, 2]))); t.js("%s([-1, 70, 7, 9])" % FOES); r = t.js("%s([0, 400])" % RUN)
t.check('the worse of it, they hold the gate from inside it, and not one of them goes out', r['st'].get('gate', 0) > 330 and 'out' not in r['st'] and r['x0'] > gx[0], r)

# ---------------- half of them gone ----------------
t.js("for (const n of ['Cob', 'Dan']) hFell(HS.army.find(a => a.n === n).u, null)"); r = t.js("%s([0, 700])" % RUN)
t.check('half of them gone and still the worse of it: back to the fire, and there in a ring', r['now'][0] == 'fire' and abs(r['now'][3] - gx[2]) < 70 and abs(r['now'][4] - gx[3]) < 40 and r['now'][2] == 'ring', [r, gx])
t.js(CLEAR)

# ---------------- help ----------------
TWO = RAW[:3] + [['Eve', 'blade', 1, 9], ['Fay', 'blade', 1, 4], ['Gil', 'pike', 1, 2]]
t.js("%s(%s)" % (STAGE, json.dumps([TWO, 2]))); x0 = t.js("Math.round(HARMY.q[1].cx)"); t.js("%s([-1, 66, 6, 7])" % FOES); r = t.js("%s([1, 900])" % RUN)
t.check('a squad with nothing coming its own way runs to one that is hard pressed, and stays by it', x0 > gx[2] + 40 and r['st'].get('help', 0) > 400 and r['now'][0] == 'help' and r['x0'] < gx[0] + 130, [x0, r, gx])
t.js(CLEAR); r = t.js("%s([1, 900])" % RUN)
t.check('... and goes home to its own gate after', r['now'][0] == 'post' and r['now'][3] > gx[2] + 40, r)

# ---------------- what you order comes first ----------------
t.js("%s(%s)" % (STAGE, json.dumps([FOUR, 2]))); t.js("hOrder('hold', hGateX(-1) + 90, HPLAN.walk, null, 1)"); t.step(200); t.js("%s([-1, 70, 1, 1])" % FOES); r = t.js("%s([0, 300])" % RUN)
t.check('told to HOLD, they hold, though their leader would have gone out: the order is yours', r['st'].get('out', 0) == 0 and 'charge' not in r['ord'] and r['x0'] > gx[0] + 20 and t.js("HS.sq[0].o") == 'hold', r)
t.js(CLEAR)
RINGED = "(([form]) => { const q = HARMY.q[0]; hOrder('form', form, 0, null, 1); window.__foes = []; for (let k = 0; k < 4; k++) { const a = k * PI / 2 + .4, u = hRaider('brute', q.cx + cos(a) * 60, clamp(q.cy + sin(a) * 60, 112, 262), 3, 0, 3, 0, {}); u.spd = 0; u.brain = () => {}; u.inv = 1e9; u.at = [u.x, u.y]; __foes.push(u); } })"
t.js("%s(['line'])" % RINGED); a = t.js("%s([0, 120])" % RUN); t.js(CLEAR); t.js("%s(['wedge'])" % RINGED); b = t.js("%s([0, 120])" % RUN)
t.check('with foes all round them the leader puts them in a ring, where you chose no formation', a['form'].get('ring', 0) > 60, a)
t.check('... and leaves them in the one you chose, where you did', 'ring' not in b['form'] and b['form'].get('wedge', 0) > 60, b)
t.js(CLEAR)

# ---------------- the badly hurt; an errand ----------------
HURT = "((led) => { const q = HARMY.q[0], u = q.units.find(u => !u.a.ld), n = []; if (!led) { for (const a of HS.army) a.ld = 0; q.ldN = 'nobody'; q.ldT = HU.t; q.led = q.cap = null; } u.hp = u.maxhp * .25; u.mor = 80; for (let k = 0; k < 90; k++) { u.hp = u.maxhp * .25; u.hurtT = HU.t; for (const f of __foes) { f.x = f.px = f.at[0]; f.y = f.py = f.at[1]; f.cd = 99; } tick(); n.push(u.rest | 0); } return [q.dl, n.filter(Boolean).length, q.led ? 1 : 0]; })"
t.js("%s(%s)" % (STAGE, json.dumps([FOUR, 1]))); t.js("%s([-1, -50, 1, 3])" % FOES); a = t.js("%s(1)" % HURT)
t.js(CLEAR); t.js("%s(%s)" % (STAGE, json.dumps([FOUR, 1]))); t.js("%s([-1, -50, 1, 3])" % FOES); b = t.js("%s(0)" % HURT); t.js(CLEAR)
t.check('the badly hurt step back under a leader, at the lowest drill; with nobody at its head such a squad fights on hurt', a[0] == 1 and a[1] > 40 and b[2] == 0 and b[1] == 0, [a, b])
p = t.js("(() => { const L = HS.army.slice(0, 3); for (const a of HS.army) a.ld = 0; const p0 = hMissionPow(L, [], 'men'); L[0].ld = 1; const p1 = hMissionPow(L, [], 'men'), p2 = hMissionPow([L[0]], [], 'men'), L0 = L[0]; L0.ld = 0; const p3 = hMissionPow([L0], [], 'men'); return [p1 / p0, p2 / p3]; })()")
t.check('an errand goes a little better with a leader along, and no better for one alone', abs(p[0] - K['errand']) < .001 and abs(p[1] - 1) < .001, p)

# ---------------- a quiet day ----------------
t.js("%s(%s)" % (STAGE, json.dumps([FOUR, 2]))); q = t.js("(() => { let x0 = 1e9, back = 0; for (let k = 0; k < 9000; k++) { if (k % 200 === 0) { G.clock = .3; } tick(); const q = HARMY.q[0]; x0 = Math.min(x0, q.cx); if (x0 < hGateX(-1) - 100 && q.cx > hGateX(-1) + 10) { back = k; break; } } return [Math.round(x0), back, Math.round(hGateX(-1))]; })()")
t.check('on a quiet day their round goes out at the gate and some way down the road, and home again', q[0] < q[2] - 100 and q[1] > 0, q)
t.done()
