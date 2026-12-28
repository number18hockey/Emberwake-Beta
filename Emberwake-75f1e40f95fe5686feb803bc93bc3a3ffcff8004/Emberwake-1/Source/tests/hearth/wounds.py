# Wounds (brief 4, phase 4: item 4.4). A soldier who falls in front of you is dead (deaths.py); one who comes home hurt
# from an errand of the war table lies abed: a minute or two after a fight that was won, longer after one that was lost,
# much less with a healer's hut, longer as the country is harder. Through a raid nobody gets out of bed unless called, and
# the clock of the abed stands still until it is over. Kept plain (63-calm.js), the strip writes no words for them: their
# pips say it. CALL THE WOUNDED asks first (the game waits for the answer), and the called stand up hurt. A save and a real
# reload keep every timer and every order, and never heal anyone.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

RAID = """(k => { const S = HS; S.raid = null; for (const r of S.rivals) { r.cd = 0; r.truce = 0; r.out = 0; } for (let i = 3; i < 9; i++) delete HU.truce[i]; const R = hRaidStart(k, 0); if (!R) return null;
  for (const g of R.groups) { g.wait = 0; g.x = hGateX(g.side) + g.side * 300; g.y = 184; g.pi = g.pts.length; } for (let i = 0; i < 40 && R.st !== 'on'; i++) tick(); return [R.k, R.n0, R.st, R.units.length]; })"""
# a party back in at the gate from an errand that was won or lost, those named carried to bed (18-wartable.js: what a
# fight nobody saw leaves some of them with)
HOME = """(([names, won]) => { const who = HS.army.filter(a => names.includes(a.n)); for (const a of who) { if (a.u) { a.u.gone = true; a.u = null; } a.aw = 1; a.mw = 1; }
  hMissionHome({ id: 9999, k: 'raid', site: -1, sq: who[0].sq, who, pk: [], x1: hMid() + 900, y1: 184, res: { win: won ? 1 : 0, fought: 1, lines: [['They fought.', '#e9dcc0']], loot: {}, lost: [], prom: [], hurt: who.length } });
  TOWN.report = null; TOWN.repq = []; G.banner = null; G.bannerQ.length = 0; return who.map(a => a.w > 0 && !a.u && !a.aw ? 'abed' : 'up'); })"""
# every word drawn on the next two frames
SEEN = """(() => { const got = [], D = drawText; window.drawText = function (c, s) { got.push(String(s)); return D.apply(this, arguments); }; try { render(1); render(1); } finally { window.drawText = D; } return got; })()"""
QUIET = "TOWN.report = null; TOWN.repq = []; TOWN.ask = null; G.banner = null; G.bannerQ.length = 0"
LOT = "((k, kind, lv) => { HS.lots[k] = { k: kind, lv, up: 0, b: 0, seed: 5, acc: 0 }; delete HS.ruins[k]; hDirty(); })"
# the mean of many wounds as the country stands now (after a fight won)
MEAN = "(() => { let s = 0; for (let i = 0; i < 300; i++) s += hWoundT(false); return Math.round(s / 300); })()"
SQ3 = "HS.army.filter(a => a.sq === 2)"


def press(t, name):
    """The button of that name on the picture, pressed with the mouse as a player does. Says whether it was there."""
    t.look()
    at = [q for q in t.tags() if q[0] == 'btn:' + name]
    if at:
        t.click(at[-1][1], at[-1][2])
    return bool(at)


def home(t, names, won):
    return t.js("(%s)(%s)" % (HOME, json.dumps([names, won])))


t = Town()
t.grow(); t.step(200)
t.js("HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; HS.witch.told.bolt = 1; HS.day = Math.max(HS.day, 3); HS.army.forEach((a, i) => { a.tr = 0; a.day = 1; a.n = ['Aldous', 'Gwil', 'Tamsin', 'Bryn', 'Orla', 'Wat'][i]; if (a.u) a.u.name = a.n; }); for (let i = 0; i < 60; i++) tick(); " + QUIET)
K = t.js("BALANCE_CONFIG.army.wound")
t.check('wounds have their numbers in BALANCE_CONFIG.army.wound', all(k in K for k in ('won', 'lost', 'spread', 'healer', 'hp', 'raid', 'call')), K)
dk = t.js("[hDiffOf(), hDiffK('wound')]")
lo, hi = K['won'] * (1 - K['spread']) * dk[1], K['won'] * (1 + K['spread']) * dk[1]
L0, L1 = K['lost'] * (1 - K['spread']) * dk[1], K['lost'] * (1 + K['spread']) * dk[1]
t.check("after a fight won a wound lasts a minute or two (the country at its usual hardness), after one lost longer", dk[0] == 'normal' and 3600 <= lo and hi <= 7200 and K['lost'] > K['won'], [K, dk])

# ---------------- home from the war table, hurt ----------------
names = t.js(SQ3 + ".map(a => a.n)")
res = home(t, names, True)
w0 = t.js(SQ3 + ".map(a => a.w)")
t.check('squad III comes home hurt from a fight that was won, and both go to bed for a minute or two', res == ['abed', 'abed'] and all(lo - 2 <= w <= hi + 2 for w in w0), [names, res, w0, lo, hi])
one = t.js("HS.army.filter(a => a.sq === 0 && a.u).map(a => a.n)")
res = home(t, one[:1], False)
wl = t.js("HS.army.find(a => a.n === %s).w" % json.dumps(one[0]))
t.check('and one who comes home hurt from a fight that was lost, for longer', res == ['abed'] and L0 - 2 <= wl <= L1 + 2, [one, res, wl, L0, L1])

# ---------------- a raid: abed, and never in the fight ----------------
t.js("HU.cmd.inv = 1e6")
r = t.js("(%s)('probe')" % RAID)
t.check('a probe comes', r is not None and r[2] == 'on', r)
w0 = t.js(SQ3 + ".map(a => a.w)")
seen = []
for k in range(6):
    t.step(60)
    seen.append(t.js("[hRaidOn(), " + SQ3 + ".map(a => [a.w, !!a.u, HU.list.some(u => u.a === a && !u.gone && !u.dead)])]"))
on = [s for s in seen if s[0]]
t.check('through the raid the abed stay abed: their time stands still, and no figure of theirs is ever in the field', len(on) >= 3 and all([x[0] for x in s[1]] == w0 and not any(x[1] or x[2] for x in s[1]) for s in on), seen)
words = t.js(SEEN)
want = t.js("hWoundLabel(" + SQ3 + ".sort((a, b) => a.w - b.w)[0])")
t.check("squad III's row on the strip writes no words for the wounded (kept plain), though their wound has its time", want.startswith('WOUNDED ') and want not in words and not any('ABED' in s for s in words), [want, [s for s in words if 'WOUND' in s or 'ABED' in s]])
t.check('beside the squads, a button calls the wounded to arms, with how many lie abed', 'CALL THE WOUNDED (3)' in words and any(q[0] == 'btn:call the wounded' for q in t.tags()), [s for s in words if 'CALL' in s])
t.shot('hearth_wounds_strip.png')
t.js("for (const u of HS.raid.units) if (hAlive(u)) { u.hp = 0; u.dead = true; u.deadT = 0; }")
ended = t.until("!HS.raid || HS.raid.st === 'end'", 2400, 1)
w1 = t.js(SQ3 + ".map(a => a.w)")
t.check('the raid over, the wound is as it was when it came', ended and all(abs(a - b) <= 3 for a, b in zip(w1, w0)), [w0, w1])
t.step(300)
w2 = t.js(SQ3 + ".map(a => a.w)")
t.check('and their time runs again', all(298 <= a - b <= 302 for a, b in zip(w1, w2)), [w1, w2])
want = t.js(SQ3 + ".map(a => 'abed ' + hClock(a.w))"); t.js("hLedger('army', 'soldiers')"); words = t.js(SEEN); t.shot('hearth_wounds_roll.png'); t.js("closeUI()")
t.check("the soldiers' roll says how long each of them lies abed", len(want) == 2 and all(s in words for s in want), [want, [s for s in words if 'abed' in s or 'wounded' in s]])
t.check('and still nobody of squad III stands until it is out', t.js(SQ3 + ".every(a => !a.u && a.w > 0)"), t.js(SQ3 + ".map(a => [a.w, !!a.u])"))
t.js("(n => { HS.army.find(a => a.n === n).w = 3; })(%s)" % json.dumps(names[0])); t.step(4)
up = t.js("(n => { const a = HS.army.find(a => a.n === n); return [a.w, !!(a.u && hAlive(a.u)), a.u ? Math.round(a.u.hp / a.u.maxhp * 100) / 100 : null]; })(%s)" % json.dumps(names[0]))
t.check('their time out, they stand again, the rest of it to mend on their feet', up[0] == 0 and up[1] and abs(up[2] - K['hp']) < .06, up)

# ---------------- how hard the country is, and the healer's hut ----------------
t.js(QUIET)
base = t.js(MEAN)
d0 = t.js("HS.diff || ''")
t.js("HS.diff = 'hard'"); hard = t.js(MEAN); hk = t.js("hDiffK('wound')"); t.js("HS.diff = %s" % json.dumps(d0))
t.check('a harder country keeps the wounded abed longer', hk > 1 and hard > base * (1 + (hk - 1) * .7), [base, hard, hk])
t.js(LOT + "('4n', 'healer', 1)")
heal = t.js(MEAN)
t.check("the healer's hut shortens every wound a lot", heal < base * (K['healer'] + .08) and heal > base * (K['healer'] - .08), [base, heal, K['healer']])
two = t.js("HS.army.find(a => a.sq === 1 && a.u).n")
res = home(t, [two], True)
wh = t.js("HS.army.find(a => a.n === %s).w" % json.dumps(two))
t.check('home hurt with a healer in the town: a short while abed', res == ['abed'] and wh <= hi * K['healer'] + 2, [res, wh])
t.js("delete HS.lots['4n']; hDirty()")

# ---------------- called to arms: asked first, and they stand up hurt ----------------
t.js(QUIET + "; HU.cmd.inv = 0")
abed = t.js("HS.army.filter(a => a.w > 0).map(a => [a.n, a.w])")
ok = press(t, 'call the wounded')
ask = t.js("[TOWN.ask && TOWN.ask.title, hearthSpeed()]")
t.check('CALL THE WOUNDED asks first, and the game waits for the answer', ok and ask[0] == 'CALL THE WOUNDED TO ARMS?' and ask[1] == 0, [ok, ask])
t.shot('hearth_wounds_call.png')
ok = press(t, 'LET THEM MEND'); t.step(2)
t.check('LET THEM MEND: the question goes, and they stay in bed', ok and t.js("!TOWN.ask") and t.js("HS.army.filter(a => a.w > 0).length") == len(abed), [ok, t.js("HS.army.filter(a => a.w > 0).map(a => a.n)")])
ok = press(t, 'call the wounded') and press(t, 'CALL THEM'); t.step(1)
up = t.js("[%s].map(n => { const a = HS.army.find(a => a.n === n); return [a.n, a.w, a.u && hAlive(a.u) ? Math.round(a.u.hp / a.u.maxhp * 100) / 100 : null]; })" % ', '.join(json.dumps(a[0]) for a in abed))
t.check('CALL THEM: every one abed gets up at once and takes up arms, hurt (under half their strength)', ok and len(up) == len(abed) >= 3 and all(x[1] == 0 and x[2] is not None and abs(x[2] - K['call']['hp']) < .06 for x in up), up)
t.check('and the town hears of it', any('take up arms, hurt' in s or 'takes up arms, hurt' in s for s in t.js("TOWN.feed.map(f => f.text)")), t.js("TOWN.feed.slice(-3).map(f => f.text)"))

# ---------------- a save and a real reload: every timer kept, nobody healed, the orders kept ----------------
t.js(QUIET)
t.js("HARMY.sel = 2; hOrder('hold', hMid() + 90, HPLAN.walk + 6); HARMY.sel = 4; hOrder('follow'); HARMY.sel = 15; HARMY.to = 2; for (let i = 0; i < 40; i++) tick()")
A = t.js("HS.army.find(a => a.sq === 0 && a.u).n")
home(t, [A], True)
pre = t.js("""((n) => { const L = HS.army, A = L.find(a => a.n === n), B = L.find(a => a.sq === 1 && a.u);
  B.u.hp = Math.round(B.u.maxhp * .4); B.u.hurtT = HU.t; for (let i = 0; i < 3; i++) tick();
  return { a: A.n, aw: A.w, ahp: A.hp, b: B.n, bhp: Math.round(B.u.hp / B.u.maxhp * 100) / 100, sq: HS.sq.slice(0, 3).map(q => [q.o, Math.round(q.x), Math.round(q.y)]), to: HARMY.to }; })(%s)""" % json.dumps(A))
t.check('before the save: one abed, one hurt on their feet, two squads given orders', pre['aw'] > 0 and pre['sq'][1][0] == 'hold' and pre['sq'][2][0] == 'follow', pre)
t.js("G.dirty = true; saveWorld(true)"); t.pg.wait_for_timeout(800); t.reload(); t.step(3)
post = t.js("""(() => { const f = n => HS.army.find(a => a.n === n), A = f(%s), B = f(%s);
  return { aw: A && A.w, ahp: A && A.hp, au: !!(A && A.u), bhp: B && B.u ? Math.round(B.u.hp / B.u.maxhp * 100) / 100 : null,
    sq: HS.sq.slice(0, 3).map(q => [q.o, Math.round(q.x), Math.round(q.y)]), ord: HARMY.q.slice(0, 3).map(q => q.ord), to: HARMY.to }; })()""" % (json.dumps(pre['a']), json.dumps(pre['b'])))
t.check('after a real reload the wound has as long to run as before (a reload never heals)', post['aw'] is not None and 0 <= pre['aw'] - post['aw'] <= 900 and not post['au'] and post['ahp'] == pre['ahp'], [pre['aw'], post['aw'], post['au'], pre['ahp'], post['ahp']])
t.check('the hurt one on their feet is as hurt as before', post['bhp'] is not None and abs(post['bhp'] - pre['bhp']) <= .02, [pre['bhp'], post['bhp']])
t.check("the squads' orders are kept, and the squad the recruits join", post['sq'] == pre['sq'] and post['ord'][1] in ('hold', 'move') and post['ord'][2] == 'follow' and post['to'] == 2, [pre['sq'], post['sq'], post['ord'], post['to']])
t.done()
