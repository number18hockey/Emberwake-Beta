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
# (what each loses to it, added up: a heart that mends meanwhile is set back to where it was)
DIES = "(n => { const a = HS.army.find(a => a.n === n), q = HARMY.q[a.sq], o = q.units.filter(u => u.a !== a && hAlive(u)), lost = o.map(() => 0), see = () => o.forEach((u, i) => { lost[i] += Math.max(0, 90 - u.mor); u.mor = 90; }); for (const u of o) { u.x = u.px = a.u.x + 12; u.y = u.py = a.u.y; u.mor = 90; } hFell(a.u, null); see(); for (let i = 0; i < 12; i++) { tick(); see(); } return lost.map(Math.round); })"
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

# ---------------- who takes it up ----------------
OLD = [['Ann', 'blade', 0, 50], ['Bet', 'pike', 0, 30], ['Cob', 'blade', 0, 2], ['Dan', 'blade', 0, 1]]
t.js("%s(%s)" % (STAGE, json.dumps([OLD, 1])))
a = t.js("(() => { const by = n => HS.army.find(a => a.n === n), b = by('Bet'); b.w = 20000; for (let i = 0; i < 5; i++) tick(); hFell(by('Ann').u, null); for (let i = 0; i < %d; i++) tick(); const w = WHO(); b.w = 0; return w; })()" % (K['gap'] + 40))
t.check('whoever takes up the lead is one who stands there, not one who lies abed, however much more they have seen', a == ['Cob:0'], a)
t.js("%s(%s)" % (STAGE, json.dumps([[['Ann', 'blade', 0, 5], ['Bet', 'pike', 0, 3], ['Dan', 'blade', 1, 50]], 1]))); a = t.js("WHO()")
t.js("hArmyTo(HS.army.find(a => a.n === 'Ann'), 1); for (let i = 0; i < 40; i++) tick()"); b = t.js("WHO()")
t.check('a leader sent to where one stood alone who has seen more: that one leads the two of them', a == ['Ann:0'] and b == ['Dan:1'], [a, b])
# (lost on an errand: the town hears of it when the party is home, and not before)
t.js("%s(%s)" % (STAGE, json.dumps([OLD, 1])))
a = t.js("""(() => { const S = HS, n = S.army.findIndex(a => a.n === 'Ann'), a = S.army[n], said = () => TOWN.log.some(e => /takes up the lead of Squad I in place of Ann|Bet leads Squad I/.test(e.text)); TOWN.log.length = 0; S.missions.push({ id: 991, st: 'back', t: 0, tb: 1e9, t0: 1, tw: 1, who: [], pk: [], sq: 0, site: -1, reg: 0, k: 'scout', rw: -1, res: { win: 1, lines: [], loot: {}, lost: ['Ann'] } }); a.u.gone = true; S.army.splice(n, 1); S.fallen.push(['Ann', 'blade', 3, 'on an errand']);
  for (let i = 0; i < %d; i++) tick(); const w0 = WHO(), s0 = said(); S.missions.length = 0; for (let i = 0; i < 30; i++) tick(); return [w0, s0, WHO(), said()]; })()""" % (K['gap'] + 120))
t.check('a leader lost on an errand: nobody takes up the lead, and nothing is said of it, before the party is home to tell it', a == [[], False, ['Bet:0'], True], a)

# ---------------- what they weigh, and what they leave ----------------
t.js("%s(%s)" % (STAGE, json.dumps([FOUR, 2]))); t.js("%s([-1, 70, 2, 1])" % FOES); t.js("%s([0, 200])" % RUN)
a = t.js("(() => { const q = HARMY.q[0], w = () => { const W = hLeadWeigh(q, q.cx, q.cy, 500); return [W.n, W.foe > 0 ? 1 : 0]; }, a = w(); for (const u of __foes) u.rout = 1; const b = w(); for (const u of __foes) u.rout = 0; return [a, b]; })()")
t.check('those who have broken and run for good are not weighed', a == [[2, 1], [0, 0]], a)
a = t.js("""(() => { const S = HS, was = S.raid, B = (st, units) => { S.raid = { st: 'on', groups: [{ side: 1, st }, { side: -1, st: 'on' }], units }; return hLeadBound(1) ? 1 : 0; }, f = (x, o) => Object.assign({ hp: 1, st: 'idle', x: hMid() + x, y: 184 }, o); const out = [B('march', []), B('on', [f(300)]), B('on', [f(-300)]), B('on', [f(300, { rout: 1 })]), B('on', [f(300, { dead: true })])]; S.raid = was; return out; })()""")
t.check('in a raid by both roads a gate is to be kept while its band is on the way or any of it still about there; once they are dead or running, the squad is free to help the other', a == [1, 1, 0, 0, 0], a)
a = t.js("""(() => { const q = HARMY.q[0], out = []; for (const f of __foes) { hOrder('focus', f.x, f.y, f, 1); let n = 0; for (let k = 0; k < 90; k++) { for (const u of __foes) { u.x = u.px = u.at[0]; u.y = u.py = u.at[1]; u.cd = 99; u.st = 'idle'; } tick(); if (q.tgt === f) n++; } out.push(n); } return [out, q.mind ? q.mind.st : '-']; })()""")
t.check('STRIKE THAT ONE, to a squad out at its gate: it is that one until you say otherwise, whichever of them it is', a == [[90, 90], 'out'], a)
a = t.js("(() => { const q = HARMY.q[0], [f, g] = __foes, fn = q.fn; hLeadServe(q, 0); const M = q.mind; q.fn = 0; M.mkU = f; q.tgt = f; hLeadServe(q, 0); const a = [q.tgt === null, M.mkU === null]; M.mkU = f; q.tgt = g; hLeadServe(q, 0); const b = [q.tgt === g, M.mkU === null]; q.tgt = null; q.fn = fn; return a.concat(b); })()")
t.check("one their leader has marked is let go once nobody is near; one you have marked is not", a == [True] * 4, a)
t.js(CLEAR)
a = t.js("(() => { const q = HARMY.q[1], P = [hGateX(-1) + 40, 184, PI], was = [q.cx, q.cy, q.ord, q.sally]; const at = x => { q.cx = hGateX(-1) + x; q.cy = 184; q.ord = 'charge'; q.sally = 2; hBeatAt(1, q, P); return q.ord; }, r = [at(-60), at(-340)]; [q.cx, q.cy, q.ord, q.sally] = was; return r; })()")
t.check('both gate squads at the one gate a raid comes to: the second goes out at it as well, and is called back only when it is a long way down that road', a == ['charge', 'hold'], a)

# ---------------- the leader and one more; a cry in the night; the hurt ----------------
t.js("%s(%s)" % (STAGE, json.dumps([RAW, 2]))); t.js("%s([-1, 70, 7, 9])" % FOES); t.js("%s([0, 120])" % RUN)
t.js("for (const n of ['Ann', 'Bet']) hFell(HS.army.find(a => a.n === n).u, null)"); r = t.js("%s([0, 1000])" % RUN)
t.check('the leader and one more gone of four: whoever takes it up knows they are half of what they were, and takes them back to the fire', r['now'][0] == 'fire' and abs(r['now'][3] - gx[2]) < 70 and r['now'][5] == 2, r)
t.js("(() => { const f = __foes[0]; f.moon = 1; hMoonCry(f, 'The fire!'); })()"); r = t.js("(() => { const f = __foes[0], q = HARMY.q[0]; let n = 0; for (let k = 0; k < 120; k++) { f.x = f.px = f.at[0]; f.y = f.py = f.at[1]; f.cd = 99; tick(); if (q.ord === 'charge' && q.tgt === f) n++; } return n; })()")
t.check('...but a cry for help under a blood moon is gone to, whatever the odds', r >= 118, r)
t.js(CLEAR); t.js("%s(%s)" % (STAGE, json.dumps([FOUR, 1]))); t.js("%s([-1, 120, 1, 1])" % FOES); t.js("%s([0, 60])" % RUN)
r = t.js("""(() => { const q = HARMY.q[0], f = __foes[0], L = q.units.filter(u => !u.a.ld), u = L[0], o = L[1]; let n = 0, m = 0, rest = 0; for (let k = 0; k < 240; k++) { u.hp = u.maxhp * .25; u.hurtT = HU.t; u.mor = 80; f.x = f.px = f.at[0]; f.y = f.py = f.at[1]; f.cd = 99; if (q.ord === 'charge') q.tgt = f; tick(); if (q.ord !== 'charge') continue; if (u.rest) rest++; if (u.tgt === f && hDist(u, f) > 34) n++; if (o.tgt === f) m++; } return [rest, n, m]; })()""")
t.check('one who has stepped back hurt does not go at the one the squad is sent at; the others do', r[0] > 150 and r[1] <= 9 and r[2] > 100, r)
r = t.js("""(() => { const q = HARMY.q[0], u = q.units.find(u => !u.a.ld), f = __foes[0], hold = (h, k) => { let r = 0; for (let i = 0; i < k; i++) { u.hp = u.maxhp * h; u.mor = 80; u.hurtT = HU.t; f.x = f.px = f.at[0]; f.y = f.py = f.at[1]; f.cd = 99; tick(); r += u.rest | 0; } return r; }; const a = hold(.25, 60); HARMY.rally = 0; HU.cmd.x = HU.cmd.px = q.cx + 20; HU.cmd.y = HU.cmd.py = q.cy; const ok = hRally(), b = hold(.25, 60), c = hold(.15, 60); q.rally = 0; const d = hold(.25, 60); return [a, ok, b, c, d]; })()""")
t.check('a RALLY calls the hurt back into the line and keeps them there while it lasts, all but the worst of them', r[0] > 40 and r[1] and r[2] == 0 and r[3] > 40 and r[4] > 40, r)
t.js(CLEAR)

# ---------------- a quiet day ----------------
t.js("%s(%s)" % (STAGE, json.dumps([FOUR, 2]))); q = t.js("(() => { let x0 = 1e9, back = 0; for (let k = 0; k < 9000; k++) { if (k % 200 === 0) { G.clock = .3; } tick(); const q = HARMY.q[0]; x0 = Math.min(x0, q.cx); if (x0 < hGateX(-1) - 100 && q.cx > hGateX(-1) + 10) { back = k; break; } } return [Math.round(x0), back, Math.round(hGateX(-1))]; })()")
t.check('on a quiet day their round goes out at the gate and some way down the road, and home again', q[0] < q[2] - 100 and q[1] > 0, q)
t.done()
