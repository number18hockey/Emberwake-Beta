# The people's hearts (game/16-hearth/96-hearts.js; its numbers in BALANCE_CONFIG.hearts): who is hurt and how it is
# mended, how each of the town is in themselves (a number nobody is shown), and what comes of it: a town that rises, people
# who take to the road, and, very rarely, one who means the town harm. Every chance in it is multiplied by hearts.dice,
# which the tests' helpers set to nought (helpers/hearth.py NO_DICE) so that no other test passes or fails by it; here it is
# put back where a chance is what is tested, or the dice are held (RND) so that the chance falls as the test needs it.
# Checked a part at a time (each named on the command line runs alone):
#   hurt    work hurts about as often as its numbers say, more on an empty store; hurt, they walk and work at about half,
#           limp, and are well in three days (herb beds: a quarter of that); hurt again at rough work they may die of it
#   heal    the healer's hut by day (in at its door, a while under its roof, out well); not by night, not with raiders on
#           the road, not while it burns; a medic of the army instead, where one is nearer
#   blow    the warden's own blow on one of the town: it is felt by them and by who saw it, they reel, a second soon after
#           hurts them, it never kills; a blow that lands on an enemy is not one on the town
#   foe     an enemy with nobody to fight strikes whoever of the town stands by, out of doors: hurt; hurt and struck again
#           they die of it (not with the tests' dice), the town is told, and they lie where they fell for a while
#   morale  the morning's pull toward where their life puts them; a stale town and an empty store; a building finished,
#           a lantern, a festival, a raid's end
#   revolt  the chance by morale and by staleness; a rising: nobody works, no order is taken; what ends it; the rest after
#   leave   someone takes to the road: off the roll, seen to walk out with a bundle, step by step, until nobody can see
#           them or they are among trees; the morning's chance by how new they are; the one who leaves for want of food
#   evil    the chance, one at a time; a theft from the store that nobody is told of, a field trampled, a building set
#           back, a house set alight by night; caught at it: sent away, and what was taken comes back; over to the raiders
#   seen    who sees a deed: a warden, a soldier, anyone awake out of doors; not who is asleep or indoors
#   save    all of it is kept: who is hurt and by what, who has turned and what they hold, morale, the rising
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town
from sky import QUIET, TOOLS
PARTS = ['hurt', 'heal', 'blow', 'foe', 'morale', 'revolt', 'leave', 'evil', 'seen', 'save']
want = [a for a in sys.argv[1:] if a in PARTS] or PARTS

t = Town()
t.step(30); t.grow()
t.js(QUIET); t.js(TOOLS)
t.step(240)   # (a town that has just become what it is, a hamlet here, makes a feast of it a few seconds in, and everyone is the gladder: 45-tiers.js hTierTick, 53-conquest.js hTierSurge. That lift is given by now)
K = t.js("BALANCE_CONFIG.hearts")
M, HT, RV, LV, EV = K['mor'], K['hurt'], K['revolt'], K['leave'], K['evil']
# SAID: every line of news since the start. RESET(n, lots, o): the town as GROWN left it, with n people in it and the lots
# given besides ([key, kind, level, how far built if it is going up]), by day, nobody hurt, turned, risen or walking away,
# everyone at 60 and back in the street (wherever a part before had stood them), the army as it was (a medic trained by
# a part before is let go), the day 20 (o.day), no raid on its way or to come, no newcomer, no card and no bell. (No
# blood moon rises in this test: day 20 is one of its days, and a night on it brought the moon's raid into the town.)
# PUT(f, x, y): one of them stands there and stays. SWING(f): the
# warden strikes to the right (until f reels, or, with no f, until the blow is over), from `at` if it is given. FOE(x, y,
# safe): a raider with a club who does nothing of himself (safe: nobody goes for him). WALKERS(): who is walking away,
# or lies where they fell. RND(v, fn): fn with the dice held (one number for every throw, or a list of them in turn, its
# last for all after). DICE(d, fn): fn with hearts.dice at d. NOBELL(1): the town's bell is not rung for what comes near
# (a scene with an enemy beside one of the town is about the two of them, not about everyone running for cover); NOBELL(0),
# and every RESET: it is rung as the game has it. ATYARD(f): at their yard as the game counts it when it asks whether work hurt them
t.js("""(() => {
  window.SAID = []; const s0 = hSay; hSay = function (text) { if (!String(text).startsWith('Word on the road')) SAID.push(String(text)); return s0.apply(this, arguments); };
  window.LOTS0 = {}; for (const k in HS.lots) LOTS0[k] = [HS.lots[k].k, HS.lots[k].lv];
  window.BELLEVERY0 = BALANCE_CONFIG.bell.every; window.NOBELL = off => { BALANCE_CONFIG.bell.every = off ? 1e9 : BELLEVERY0; return 1; };
  window.ATYARD = f => !!(f.job && HS.lots[f.job] && !f.in && !f.shel && !f.hgo && !f.ev && !f.riot && f.st !== 'come' && f.st !== 'home');
  window.ARMY0 = HS.army.length; for (const k in BALANCE_CONFIG.modes) BALANCE_CONFIG.modes[k].moon = 0;
  window.RESET = (n, extra, o) => { o = o || {}; const S = HS; NOBELL(0); Object.assign(S.endg, { moon: 0, moonRaid: 0 }); HEND.horde.length = 0;
    while (S.army.length > ARMY0) { const a = S.army.pop(); if (a.u) a.u.gone = true; }
    S.raid = null; for (const u of HU.list) if (u.team !== 0 && !u.dead && !u.gone) u.gone = true; HDEF.hand = 0; HDEF.foeT = -9999; for (let i = 3; i < 9; i++) delete HU.truce[i];
    for (const k in S.lots) if (!LOTS0[k]) delete S.lots[k]; for (const k in LOTS0) S.lots[k] = { k: LOTS0[k][0], lv: LOTS0[k][1], up: 0, b: 0, seed: 5, acc: 0 };
    for (const [k, kind, lv, up] of extra || []) { S.lots[k] = { k: kind, lv: lv, up: up ? 1 : 0, b: up || 0, seed: 5, acc: 0 }; delete S.ruins[k]; }
    S.queue = Object.keys(S.lots).filter(k => S.lots[k].up); S.fire = 3; S.fuel = 1; S.hungry = 0; S.day = o.day || 20; Object.assign(S.stock, { wood: 250, stone: 250, food: 400, iron: 90, ember: 20 });
    if (S.folk.length > n) S.folk.length = n; while (S.folk.length < n) hFolkCome();
    S.hearts = hHeartsBlank().hearts; S.hearts.newD = S.day; S.hearts.dawn = S.day; HHEART.gone.length = 0; HHEART.festD = 0; HHEART.askN = undefined; BALANCE_CONFIG.hearts.dice = 0;
    const clean = f => Object.assign(f, { mor: 60, hurt: 0, hurtBy: null, heal: 0, evil: 0, evD: 0, ev: null, loot: null, hgo: 0, riot: 0, reel: 0, day0: 1, hitT: 0, hitF: 0 });
    S.nextRaid = 1e12; S.come = 1e12; S.life.next = 1e9;
    for (const f of S.folk) { if (f.chore) hChoreEnd(f); f.home = undefined; clean(f); }
    const noon = () => { G.clock = .3; updateSun(); S.dayP = hDayPhase(); TOWN.report = null; TOWN.repq = []; };
    hAssign();
    S.folk.forEach((f, i) => { Object.assign(f, { in: 0, out: 0, shel: 0, shk: null, carry: null, n8: 0, fetch: 0, tool: null, rt: null, chat: null, seat: null, shop: 0, sat: '', act: '', ws: null, st: f.job ? 'start' : 'idle', t: 0, wait: 20 + i * 9 }); f.x = f.px = f.tx = hMid() - 60 + i * 15; f.y = f.py = f.ty = HPLAN.walk + (i % 3) * 5; });
    hDirty(); noon(); go(hMid(), HPLAN.fire + 40);
    for (let i = 0; i < 900 && (i < (o.run === undefined ? 60 : o.run) || HDEF.on || S.folk.some(f => f.shel)); i++) { tick(); HVIL.fest = 0; }
    for (const f of S.folk) clean(f); S.hearts.newD = S.day; S.hearts.dawn = S.day; noon();
    return [S.folk.length, S.folk.filter(f => f.job).length]; };
  window.PUT = (f, x, y) => Object.assign(f, { st: 'idle', t: 0, wait: 1e9, x, px: x, y, py: y, tx: x, ty: y, in: 0, out: 0, rt: null, chat: null, seat: null, shop: 0, sat: '' });
  window.SWING = (f, at) => { const c = HU.cmd; let n = 0; while (f && f.reel > 0 && n < 100) { tick(); n++; } if (at) go(at[0], at[1]); c.st = 'idle'; c.cd = 0; c.stT = 0; hAttack(c, 0, null); n = 0; while (n < 300 && (f ? !(f.reel > 0) : c.st !== 'idle')) { tick(); n++; } return n; };
  window.FOE = (x, y, safe) => { const u = hRaider('brute', x, y, 3, 0, 2, 1, { name: 'Grim' }); u.brain = null; u.x = u.px = x; u.y = u.py = y; u.maxhp = u.hp = 1e6; u.cd = 0; if (safe) u.safeT = HU.t + 1e9; return u; };
  window.WALKERS = () => HHEART.gone.map(g => ({ n: g.n, k: g.away.k, x: Math.round(g.x), y: Math.round(g.y), a: +g.away.a.toFixed(2), carry: g.carry, act: g.act, gap: Math.round(hClaimGap(g.x, g.y)) }));
  window.RND = (v, fn) => { const r0 = Math.random; let i = 0; Math.random = () => Array.isArray(v) ? v[Math.min(i++, v.length - 1)] : v; try { return fn(); } finally { Math.random = r0; } };
  window.DICE = (d, fn) => { const B = BALANCE_CONFIG.hearts, d0 = B.dice; B.dice = d; try { return fn(); } finally { B.dice = d0; } };
  return 1; })()""")
YARDS = "[['3s', 'farm', 1], ['-4n', 'lumber', 1], ['-5n', 'mason', 1]]"
close = lambda x, y, e=1e-6: len(x) == len(y) and all(abs(p - q) < e for p, q in zip(x, y))


# ---------------------------------------------------------------- hurt
if 'hurt' in want:
    r = t.js("RESET(8, %s)" % YARDS)
    jobs = t.js("HS.folk.map(f => f.job ? HS.lots[f.job].k : '')")
    print('    at work:', jobs, flush=True)
    t.check('eight of them, most with a yard to work at', r[0] == 8 and sum(1 for j in jobs if j) >= 4, [r, jobs])
    d = t.js("[BALANCE_CONFIG.hearts.dice, window.__heartDice, (() => { for (let i = 0; i < 2000; i++) hHurtAtWork(); return HS.folk.filter(hHurt).length; })()]")
    t.check("with the dice at nought (as every other test has them) no work hurts anybody; the game's own dice are 1", d == [0, 1, 0], d)
    # how often: asked N times of everyone at a yard; whoever is hurt is counted and made well again at once
    N = 120000
    c = t.js("""(N => { const B = BALANCE_CONFIG.hearts.hurt, S = HS, run = () => { let n = 0; for (let i = 0; i < N; i++) { hHurtAtWork(); for (const f of S.folk) if (f.hurt) { n++; f.hurt = 0; f.hurtBy = null; } } return n; };
      const p = S.folk.reduce((a, f) => a + (ATYARD(f) ? (B.work[S.lots[f.job].k] || B.other) : 0), 0) * B.every / B.day;
      const s0 = hSay; hSay = () => {}; let fair, lean; try { fair = DICE(1, run); S.hungry = 7; lean = DICE(1, run); } finally { S.hungry = 0; hSay = s0; }
      for (const f of S.folk) f.mor = 60; return { fair, lean, want: p * N, dn: G.dn, sky: [HWX.k, HWX.amt] }; })(%d)""" % N)
    t.check("by the game's own dice a day at the yards hurts about as many as its numbers say (asked %d times: %d hurt, %.0f expected)" % (N, c['fair'], c['want']), c['want'] > 100 and abs(c['fair'] - c['want']) < .2 * c['want'], c)
    t.check('and on an empty store about %g times as many (%d, %.0f expected)' % (HT['rough'], c['lean'], c['want'] * HT['rough']), abs(c['lean'] - c['want'] * HT['rough']) < .2 * c['want'] * HT['rough'], c)
    n0 = t.js("SAID.length")
    h = t.js("(() => { const S = HS, at = S.folk.map(ATYARD); DICE(1, () => RND(0, hHurtAtWork)); return S.folk.map((f, i) => [f.n, at[i] ? 'the ' + hDef(S.lots[f.job]).n.toLowerCase() : '', hHurt(f), f.hurtBy || '', +(f.hurt - hHeartNow()).toFixed(2)]); })()")
    said = t.js("SAID.slice(%d)" % n0)
    atyard = [q for q in h if q[1]]
    t.check('the dice as bad as they can be: everyone at a yard is hurt at their work, for %g days; nobody else is' % HT['days'], len(atyard) >= 4 and all(q[2] and q[3] == 'work' and abs(q[4] - HT['days']) < .02 for q in atyard) and not any(q[2] for q in h if not q[1]), h)
    t.check('each of them is told once, by name and by yard', sorted(said) == sorted('%s has been hurt at %s.' % (q[0], q[1]) for q in atyard), said)
    # (the first of them at a yard is the first the dice are thrown for: one throw, and a second if they are hurt already and the work is rough)
    w = t.js("""(() => { const S = HS, f = S.folk.find(ATYARD), yard = 'the ' + hDef(S.lots[f.job]).n.toLowerCase(), n0 = S.folk.length, was = hHurt(f);
      DICE(1, () => RND([0, .999], hHurtAtWork)); const calm = [S.folk.length, S.folk.includes(f)];
      const rest = S.folk.filter(q => q !== f), m0 = rest.map(hMorOf), k0 = SAID.length; S.hungry = 7; DICE(1, () => RND([0, 0, .999], hHurtAtWork)); S.hungry = 0;
      return { was, n0, calm, n1: S.folk.length, gone: !S.folk.includes(f), said: SAID.slice(k0), want: f.n + ' has died of their hurts at ' + yard + '.', body: WALKERS().filter(g => g.n === f.n), fell: rest.map((q, i) => m0[i] - hMorOf(q)) }; })()""")
    t.check('hurt, and hurt again at fair work: nothing more comes of it', w['was'] and w['calm'] == [w['n0'], True], w)
    t.check('hurt again on an empty store, with the dice against them: they die of it, the town is told, and they lie where they fell', w['gone'] and w['n1'] == w['n0'] - 1 and w['said'] == [w['want']] and len(w['body']) == 1 and w['body'][0]['k'] == 'dead' and w['body'][0]['act'] == 'fall', w)
    t.check('a death in the town is felt by everyone (%d each)' % M['death'], len(w['fell']) == w['n1'] and all(abs(x - M['death']) < 1e-6 for x in w['fell']), w['fell'])

    t.js("RESET(8, [['3s', 'farm', 1]])")
    s = t.js("""(() => { const S = HS, n = {}; for (const f of S.folk) if (f.job) n[f.job] = (n[f.job] | 0) + 1; const L = Object.keys(n).sort((a, b) => n[b] - n[a])[0], W = S.folk.filter(f => f.job === L), f = window.W1 = W[0], mate = W[1] || null, other = S.folk.find(q => q.job !== L);
      hHurtYards(); const k1 = hWorkK(S.lots[L]), hf1 = S.lots[L].hf; hHurtSet(f, 'work'); hHurtYards(); const k2 = hWorkK(S.lots[L]), hf2 = S.lots[L].hf;
      return { yard: S.lots[L].k, hands: W.length, mor: [hMorOf(f), mate ? hMorOf(mate) : null, hMorOf(other)], k: [k1, k2], hf: [hf1, hf2], doing: hFolkDoing(f), until: +(f.hurt - hHeartNow()).toFixed(2) }; })()""")
    t.check('hurt at their work: it weighs on them (%d) and on their mates at the yard (%d), on nobody else' % (M['hurt'], M['mates']), s['mor'][0] == 60 - M['hurt'] and s['mor'][1] in (60 - M['mates'], None) and s['mor'][2] == 60, s)
    part = 1 - (1 - HT['yard']) / s['hands']
    t.check("the yard gets %g of that pair of hands' work: with %d at it, %.2f of what it did" % (HT['yard'], s['hands'], part), s['hf'][0] == 1 and abs(s['hf'][1] - part) < 1e-9 and s['k'][0] > 0 and abs(s['k'][1] / s['k'][0] - part) < 1e-9, s)
    t.check('what they are at is said with it: "hurt: ..."', s['doing'][1].startswith('hurt: '), s['doing'])
    p = t.js("""(() => { const f = W1, x0 = hMid() - 40, y0 = HPLAN.walk, one = () => { PUT(f, x0, y0); hGo(f, x0 + 60, y0); hStep(f, .5); return Math.hypot(f.x - x0, f.y - y0); };
      const hurt = one(), until = f.hurt; f.hurt = 0; const well = one(); f.hurt = until; PUT(f, x0, y0); return [hurt, well]; })()""")
    t.check('hurt, they walk at %g of their pace' % HT['pace'], p[1] > .2 and abs(p[0] / p[1] - HT['pace']) < .01, p)
    # (one with no yard to go to, so that where they walk is the test's to say: a few steps along the street, with nobody
    # stopping them for a word on the way: cc is when someone next has a mind to talk)
    l = t.js("""(() => { const S = HS, f = window.W2 = S.folk.find(q => !q.job), x0 = hMid() - 40, y0 = HPLAN.walk; for (const q of S.folk) q.cc = TOWN.t + 600; PUT(f, x0, y0); hHurtSet(f, 'work'); f.tx = x0 + 90; const acts = []; for (let i = 0; i < 12; i++) { tick(); acts.push(f.act + (f.mv ? '+' : '')); } go(f.x - 34, f.y + 10);
      return { acts, moved: +Math.hypot(f.x - x0, f.y - y0).toFixed(1), hgo: f.hgo | 0, doing: hFolkDoing(f), st: f.st }; })()""")
    t.check('and walking with empty hands they limp (with no healer and no medic in the town nobody is taken off to be mended)', l['acts'].count('limp+') >= 10 and l['moved'] > 1 and l['hgo'] == 0, l)
    t.step(2); t.shot('hearts_limp.png')
    # (the day it ends is kept to a hundredth of a day: a few ticks past the third day at most)
    e = t.js("""(() => { const f = W2, S = HS, d = Math.ceil(BALANCE_CONFIG.hearts.hurt.days); S.day += d - 1; S.hearts.dawn = S.day; const short = hHurt(f); S.day += 1; S.hearts.dawn = S.day; let n = 0; while (hHurt(f) && n < 400) { tick(); HVIL.fest = 0; n++; }
      for (let i = 0; i < 31; i++) { tick(); HVIL.fest = 0; } return { short, n, hurt: f.hurt, by: f.hurtBy, doing: hFolkDoing(f) }; })()""")
    t.check('left alone, it is over in %g days, and not in a day less' % HT['days'], e['short'] is True and e['n'] < 400 and e['hurt'] == 0 and e['by'] is None and not e['doing'][1].startswith('hurt'), e)
    t.js("RESET(8, [['3s', 'farm', 1], ['4s', 'apothecary', 1]])")
    b = t.js("(() => { const f = HS.folk[0]; hHurtSet(f, 'work'); return [hKindOn('apothecary'), +(f.hurt - hHeartNow()).toFixed(3)]; })()")
    t.check('with herb beds in the town it is %g of that' % HT['herbs'], bool(b[0]) and abs(b[1] - HT['days'] * HT['herbs']) < .02, b)


# ---------------------------------------------------------------- heal
if 'heal' in want:
    t.js("RESET(6, [['4n', 'healer', 1], ['3s', 'farm', 1]])")
    a = t.js("""(() => { const S = HS, f = window.W1 = S.folk.find(q => q.job) || S.folk[0]; PUT(f, hMid() - 60, HPLAN.walk); f.st = f.job ? 'start' : 'idle'; hHurtSet(f, 'work'); let n = 0; while (!f.hgo && n < 400) { tick(); n++; }
      const acts = []; for (let i = 0; i < 10; i++) { tick(); acts.push(f.act); } return { n, hgo: f.hgo | 0, hut: hHealHut(), now: hFolkNow(f, null), acts, doing: hFolkDoing(f) }; })()""")
    t.check("with a healer's hut in the town, whoever is hurt takes themselves to it by day, limping", a['hgo'] == 1 and a['hut'] == '4n' and a['now'] == 'going to the healer' and a['acts'].count('limp') >= 8, a)
    b = t.js("""(() => { const f = W1, B = BALANCE_CONFIG.hearts.hurt; let n = 0; while (!f.in && n < 4000) { tick(); n++; } const door = hLotStand('4n', f.seed, true), at = Math.hypot(f.x - door[0], f.y - door[1]);
      for (let i = 0; i < 7; i++) tick(); const ind = hIndoors()['4n'] | 0, now = hFolkNow(f, null); let m = 7; while (hHurt(f) && m < B.hut + 200) { tick(); HVIL.fest = 0; if (G.clock > .42) G.clock = .3; m++; }
      return { n, in1: at < 3, ind, now, m, well: !hHurt(f), hgo: f.hgo | 0, in2: f.in | 0, st: f.st }; })()""")
    t.check('in at its door ("with the healer"; the count of who is inside has them)', b['in1'] and b['ind'] >= 1 and b['now'] == 'with the healer', b)
    t.check('and out again after %d ticks under its roof, well, and back to their day' % HT['hut'], b['well'] and abs(b['m'] - HT['hut']) <= 2 and b['hgo'] == 0 and b['in2'] == 0 and b['st'] in ('start', 'idle', 'field', 'leave'), b)
    c = t.js("""(() => { const S = HS, f = window.W2 = S.folk.find(q => q !== W1 && !hHurt(q)); G.clock = .8; updateSun(); for (let i = 0; i < 5; i++) tick(); hHurtSet(f, 'work'); for (let i = 0; i < 120; i++) tick(); const night = [G.dn, f.hgo | 0, f.st];
      G.clock = .3; updateSun(); S.dayP = hDayPhase(); TOWN.report = null; TOWN.repq = []; let n = 0; while (!f.hgo && n < 600) { tick(); n++; }
      return { night, day: [G.dn, f.hgo | 0, n], why: { st: f.st, carry: f.carry || null, fetch: f.fetch | 0, in: f.in | 0, out: f.out | 0, shel: f.shel | 0, job: f.job || null, hut: hHealHut(), hurt: hHurt(f), raid: !!S.raid, bell: HDEF.on | 0, card: !!TOWN.report, day: S.day } }; })()""")
    t.check('not by night: they stay at home, and go in the morning', c['night'][0] <= .3 and c['night'][1] == 0 and c['day'][1] == 1, c)
    d = t.js("(() => { const L = HS.lots['4n'], f = W2, a0 = hHealHut(); L.fire = 1; const a1 = hHealHut(), went = hHealStep(f), hgo = f.hgo | 0; L.fire = 0; return { a0, a1, went, hgo }; })()")
    t.check("a healer's hut alight takes nobody: whoever was on their way gives it up (there is no medic)", d['a0'] == '4n' and d['a1'] is None and d['went'] is False and d['hgo'] == 0, d)
    r = t.js("(() => { const S = HS, f = W2; G.clock = .3; updateSun(); S.raid = { st: 'march' }; const went = hHealStep(f), hgo = f.hgo | 0; S.raid = null; return [hHurt(f), went, hgo]; })()")
    t.check('with raiders on the road nobody sets out to be mended', r == [True, False, 0], r)

    t.js("RESET(6, [['4n', 'healer', 1], ['3s', 'farm', 1]])")
    m = t.js("""(() => { const S = HS, why = hTrainWhy('medic'), ok = hTrain('medic'); if (!ok) return { why, ok }; const a = S.army[S.army.length - 1]; a.tr = 1; let n = 0; while (!(a.u && a.u.medic > 0) && n < 900) { tick(); HVIL.fest = 0; n++; }
      for (let i = 0; i < 300; i++) { tick(); HVIL.fest = 0; } return { why, ok, n, cls: a.c, medic: a.u ? a.u.medic : 0, fit: hFit(a), at: a.u ? [Math.round(a.u.x - hMid()), Math.round(a.u.y)] : null, half: Math.round(hTownHalf()), walls: a.u ? hInWalls(a.u, BALANCE_CONFIG.hearts.hurt.medicAt[0]) : null, folk: S.folk.length }; })()""")
    t.check("a medic is trained for the army (the town has its healer's hut), and stands with their squad in the town or at its gate", m.get('ok') and m.get('medic', 0) > 0 and m.get('fit') and m.get('walls'), m)
    q = t.js("""(() => { const S = HS, B = BALANCE_CONFIG.hearts.hurt, a = S.army.find(x => x.u && x.u.medic > 0), u = a.u, f = S.folk.find(q => !q.job) || S.folk[0], door = hLotStand('4n', f.seed, true);
      const sd = u.x > door[0] ? 1 : -1; PUT(f, u.x + sd * 30, u.y + 2); hHurtSet(f, 'work'); let n = 0; while (!f.hgo && n < 60) { tick(); n++; }
      const d = [Math.round(Math.hypot(u.x - f.x, u.y - f.y)), Math.round(Math.hypot(door[0] - f.x, door[1] - f.y))], hgo = f.hgo | 0, going = hFolkNow(f, null); let k = 0; while (f.act !== 'sit' && k < 900) { tick(); k++; }
      const sat = [f.act, hFolkNow(f, null), Math.round(Math.hypot(u.x - f.x, u.y - f.y))]; go(f.x - 30, f.y + 12); window.Q1 = { f, u, a, d, hgo, going, k, sat, t0: TOWN.t }; for (let i = 0; i < 30; i++) tick(); return { sat }; })()""")
    t.step(2); t.shot('hearts_medic.png')
    q = t.js("""(() => { const S = HS, B = BALANCE_CONFIG.hearts.hurt, { f, u, a, d, hgo, going, k, sat, t0 } = Q1; let h = TOWN.t - t0, far = 0; const trail = [];
      while (hHurt(f) && h < B.medic + 900) { tick(); HVIL.fest = 0; if (G.clock > .42) G.clock = .3; h++; if (hHurt(f)) far = Math.max(far, Math.hypot(u.x - f.x, u.y - f.y)); if (h % 300 === 1) trail.push([h, f.hgo | 0, f.heal | 0, Math.round(Math.hypot(u.x - f.x, u.y - f.y)), f.act, f.st, Math.round(u.x - hMid()), Math.round(u.y), hFit(a) ? 1 : 0, hAlive(u) ? 1 : 0, HDEF.on | 0, S.raid ? 1 : 0, +G.dn.toFixed(2), S.day]); }
      return { d, hgo, going, k, sat, h, far: Math.round(far), well: !hHurt(f), free: !f.hgo, trail }; })()""")
    t.check('a medic nearer than the healer\'s door: to the medic\'s side instead, and down beside them ("with the medic")', q['d'][0] < q['d'][1] and q['hgo'] == 2 and q['going'] == 'going to the medic' and q['sat'][0] == 'sit' and q['sat'][1] == 'with the medic' and q['sat'][2] <= HT['medicR'] + 1, q)
    # (the trail, every 300 ticks: [tick, f.hgo, f.heal, how far from the medic, f.act, f.st, where the medic is, fit, alive, bell, raid, light, day])
    print('    beside the medic:', json.dumps(q.get('trail')), flush=True)
    t.check('the medic keeps by them all the while, whatever their squad\'s beat: never more than %d px off' % (HT['medicR'] + 2), q['far'] <= HT['medicR'] + 2, [q['far'], q['h']])
    t.check('well again after %d ticks beside them' % HT['medic'], q['well'] and q['free'] and HT['medic'] - 5 <= q['h'] <= HT['medic'] + 60, {k: v for k, v in q.items() if k != 'trail'})
    # (further off: the medic leaves their place and comes to them, sooner than a limp would have brought them there)
    y = t.js("""(() => { const S = HS, B = BALANCE_CONFIG.hearts.hurt, a = S.army.find(x => x.u && x.u.medic > 0), u = a.u, f = S.folk.find(q => !q.job && !hHurt(q)) || S.folk.find(q => !hHurt(q)), door = hLotStand('4n', f.seed, true);
      for (let i = 0; i < 400 && Math.hypot(u.x - u.sx, u.y - u.sy) > 6; i++) tick();
      const sd = u.x > door[0] ? 1 : -1, m0 = [u.x, u.y]; PUT(f, u.x + sd * 150, u.y + 2); hHurtSet(f, 'work'); const f0 = [f.x, f.y]; let k = 0; while (f.act !== 'sit' && k < 900) { tick(); HVIL.fest = 0; k++; }
      return { k, hgo: f.hgo | 0, came: Math.round(Math.hypot(u.x - m0[0], u.y - m0[1])), limped: Math.round(Math.hypot(f.x - f0[0], f.y - f0[1])), gap: Math.round(Math.hypot(u.x - f.x, u.y - f.y)), alone: Math.round(136 / (.42 * B.pace)), now: hFolkNow(f, null) }; })()""")
    t.check('further off, the medic comes to them: together after %d ticks, where the limp alone would have taken about %d' % (y['k'], y['alone']), y['hgo'] == 2 and y['came'] >= 60 and y['gap'] <= HT['medicR'] + 1 and y['k'] < y['alone'] / 2 and y['now'] == 'with the medic', y)
    # (a squad's post is at a gate, a step outside the walls: at(d) puts the medic d px outside them, on the street)
    x = t.js("""(() => { const S = HS, B = BALANCE_CONFIG.hearts.hurt, a = S.army.find(q => q.u && q.u.medic > 0), u = a.u, f = S.folk[0], m = hMid(), half = hTownHalf(), x0 = u.x, y0 = u.y, at = d => { u.x = hGateX(-1) + 8 - d; u.y = HPLAN.walk; };
      at(B.medicAt[0] - 6); const near = [!!hHealMedic(f), !!hHealMedic(f, 1)]; at(B.medicAt[0] + 6); const far = [!!hHealMedic(f), !!hHealMedic(f, 1)]; at(B.medicAt[1] + 6); const gone = [!!hHealMedic(f), !!hHealMedic(f, 1)]; u.x = x0; u.y = y0; return { near, far, gone }; })()""")
    t.check('a medic up to %d px outside the walls is one to go to; one further off is not, though whoever was on their way to them still is, up to %d px' % tuple(HT['medicAt']), x == {'near': [True, True], 'far': [False, True], 'gone': [False, False]}, x)


# ---------------------------------------------------------------- blow
if 'blow' in want:
    t.js("RESET(6, [])")
    a = t.js("""(() => { const F = HS.folk, B = BALANCE_CONFIG.hearts.hurt, m = hMid(), y = HPLAN.walk, c = HU.cmd, K = HKIT[c.kit], R = K.reach + (K.lunge ? K.lunge * 3 : 0); window.REACH = R;
      PUT(F[0], m - 40, y); PUT(F[1], m - 10, y + 6); PUT(F[2], m + 170, y); for (let i = 3; i < F.length; i++) PUT(F[i], m + 190 + i * 14, y + 8); window.AT0 = [m - 40 - (R - 2), y];
      const k0 = SAID.length, n = SWING(F[0], AT0), reel = F[0].reel | 0, mor = F.slice(0, 3).map(hMorOf), x0 = F[0].x; tick(); const act = F[0].act, now = hFolkNow(F[0], null); for (let i = 0; i < B.reel + 4; i++) tick();
      return { kit: c.kit, reach: R, n, reel, mor, act, now, hurt: hHurt(F[0]), said: SAID.slice(k0).filter(s => s.includes(F[0].n)), moved: Math.abs(F[0].x - x0), after: [F[0].reel | 0, F[0].act] }; })()""")
    t.check("the warden's own blow on one of the town: it is felt by them (%d) and by who stood near and saw it (%d), not by who was far off" % (M['hit'], M['saw']), a['mor'] == [60 - M['hit'], 60 - M['saw'], 60], a)
    t.check('they reel from it where they stand ("reeling from a blow"), are not hurt by the one blow, and nothing is said of it', a['reel'] >= HT['reel'] - 1 and a['act'] == 'reel' and a['now'] == 'reeling from a blow' and not a['hurt'] and a['said'] == [] and a['moved'] < .5 and a['after'][0] == 0, a)
    t.step(2); t.shot('hearts_blow.png')
    b = t.js("""(() => { const f = HS.folk[0], k0 = SAID.length, mine = () => SAID.slice(k0).filter(s => s.includes(f.n)); SWING(f, AT0); const r = { hurt: hHurt(f), by: f.hurtBy, mor: hMorOf(f), said: mine(), want: f.n + " has been hurt by a warden's blow." };
      for (let i = 0; i < 10; i++) SWING(f, AT0); r.still = HS.folk.includes(f); r.mor2 = hMorOf(f); r.said2 = mine().length; return r; })()""")
    t.check('a second blow soon after hurts them, and the town is told', b['hurt'] and b['by'] == 'blow' and b['said'] == [b['want']] and b['mor'] == max(0, 60 - 2 * M['hit'] - M['hurt']), b)
    t.check('ten more: they are never killed by it, and it is not said again', b['still'] and b['mor2'] == 0 and b['said2'] == 1, b)
    c = t.js("""(() => { const F = HS.folk, f = F[2], B = BALANCE_CONFIG.hearts.hurt, at = [f.x - (REACH - 2), f.y]; SWING(f, at); const one = hHurt(f); for (let i = 0; i < B.again + 5; i++) { tick(); HVIL.fest = 0; } PUT(f, at[0] + REACH - 2, at[1]); SWING(f, at); return [one, hHurt(f), hMorOf(f)]; })()""")
    t.check('a blow, and another once %d ticks have gone by: felt both times, and no hurt' % HT['again'], c == [False, False, 60 - 2 * M['hit']], c)
    # (an enemy between the two of them, and the bell not rung for him: the one behind stays where they stand)
    o = t.js("OPEN()")
    e = t.js("""(([ox, oy]) => { const f = HS.folk[3], c = HU.cmd; NOBELL(1); PUT(f, ox, oy); f.mor = 60; go(ox - (REACH - 1), oy); const u = FOE(ox - (REACH - 1) + REACH / 2, oy - 1), hp0 = u.hp; SWING(null);
      const r = { mor: hMorOf(f), reel: f.reel | 0, struck: hp0 - u.hp, behind: +Math.hypot(f.x - c.x, f.y - c.y).toFixed(1), reach: REACH, out: !f.in && !f.shel }; u.gone = true; NOBELL(0); return r; })(%s)""" % json.dumps(o))
    t.check('a blow that lands on an enemy is not one on the town, whoever stands behind within its reach', e['struck'] > 0 and e['mor'] == 60 and e['reel'] == 0 and e['behind'] <= e['reach'] + 4 and e['out'], e)


# ---------------------------------------------------------------- foe
if 'foe' in want:
    t.js("RESET(6, [])")
    o = t.js("OPEN()")
    # (the bell is not rung for him, and a tick has gone by since he came: who is near whom is known a tick late)
    a = t.js("""(([ox, oy]) => { const f = window.W1 = HS.folk[0]; NOBELL(1); PUT(f, ox, oy); go(ox - 170, oy); const u = window.U1 = FOE(ox + 11, oy, 1), K = HKIT[u.kit]; HWD.danger = 0; tick(); PUT(f, ox, oy); u.st = 'idle'; u.cd = 0;
      HWD.danger = 0; hFoesAtFolk(); const quiet = u.st; HWD.danger = 1; hFoesAtFolk(); const st = u.st, aim = +Math.cos(u.aa).toFixed(2), k0 = SAID.length; let n = 0; while (!hHurt(f) && n < 160) { tick(); n++; }
      return { kit: u.kit, reach: K.reach, name: u.name, quiet, st, aim, n, hurt: hHurt(f), by: f.hurtBy, said: SAID.slice(k0).filter(s => s.includes(f.n)), want: f.n + ' has been struck, and is hurt.', still: HS.folk.includes(f), bell: HDEF.on | 0 }; })(%s)""" % json.dumps(o))
    t.check('with no danger about, a raider who stands by one of the town leaves them be', a['quiet'] == 'idle', a)
    t.check('with danger about and nobody to fight, he strikes at them: they are hurt, and the town is told', a['st'] == 'wind' and a['aim'] == -1 and a['hurt'] and a['by'] == 'fight' and a['said'] == [a['want']] and a['still'], a)
    b = t.js("""(() => { const f = W1, u = U1; f.hitF = 0; u.st = 'idle'; u.cd = 0; hAttack(u, Math.atan2(f.y - u.y, f.x - u.x), null); let n = 0; while (!(f.hitF > TOWN.t) && n < 160) { tick(); n++; } return { n, still: HS.folk.includes(f), hurt: hHurt(f) }; })()""")
    t.check("struck again while hurt: with the tests' dice nobody dies of it", b['still'] and b['hurt'] and b['n'] < 160, b)
    c = t.js("""(() => { const f = W1, u = U1, S = HS, B = BALANCE_CONFIG.hearts, rest = S.folk.filter(q => q !== f), m0 = rest.map(hMorOf), k0 = SAID.length, i0 = (S.imp || []).length; f.hitF = 0; u.st = 'idle'; u.cd = 0; B.dice = 1e6;
      hAttack(u, Math.atan2(f.y - u.y, f.x - u.x), null); let n = 0; while (S.folk.includes(f) && n < 160) { tick(); n++; } B.dice = 0;
      return { n, dead: !S.folk.includes(f), said: SAID.slice(k0).filter(s => s.includes(f.n)), want: f.n + ' has been killed by Grim.', body: WALKERS(), fell: rest.map((q, i) => m0[i] - hMorOf(q)), imp: (S.imp || []).length - i0 }; })()""")
    t.check('with the dice against them they die of it: the town is told (and it is kept among what matters), and everyone feels it', c['dead'] and c['said'] == [c['want']] and c['imp'] == 1 and all(abs(x - M['death']) < 1e-6 for x in c['fell']), c)
    t.check('they lie where they fell', len(c['body']) == 1 and c['body'][0]['k'] == 'dead' and c['body'][0]['act'] == 'fall' and abs(c['body'][0]['x'] - o[0]) < 3 and c['body'][0]['a'] == 1, c['body'])
    t.js("(() => { go(W1.x - 40, W1.y + 16); return 1; })()"); t.step(2); t.shot('hearts_fallen.png')
    d = t.js("""(() => { const B = BALANCE_CONFIG.hearts.leave, g = HHEART.gone[0]; let n = g.away.t; for (; n < B.lie - 10; n++) tick(); const lying = HHEART.gone.includes(g) ? +g.away.a.toFixed(2) : -1; for (let i = 0; i < 10 + B.fade + 5; i++) tick(); return { lying, left: HHEART.gone.length }; })()""")
    t.check('for %d ticks, and then they are gone from sight' % LV['lie'], d == {'lying': 1, 'left': 0}, d)
    # (hit(keep): he strikes at them whether he would or not, and it is seen whether the blow hurt them; keep: they are indoors all the while)
    e = t.js("""(([ox, oy]) => { const f = HS.folk[0], u = U1, hit = keep => { u.st = 'idle'; u.cd = 0; hAttack(u, Math.atan2(f.y - u.y, f.x - u.x), null); let i = 0; while (u.st === 'wind' && i < 90) { if (keep) f.in = 1; tick(); i++; } return [i > 0 && i < 90, hHurt(f)]; };
      PUT(f, ox, oy); f.hitF = 0; f.in = 1; u.st = 'idle'; u.cd = 0; HWD.danger = 1; hFoesAtFolk(); const ins = [u.st].concat(hit(1)); PUT(f, ox, oy); f.hitF = 0; u.st = 'idle'; u.cd = 0; HU.truce[3] = 1; HWD.danger = 1; hFoesAtFolk(); const peace = [u.st].concat(hit(0)); delete HU.truce[3];
      PUT(f, ox, oy); f.hitF = 0; const plain = hit(0); u.gone = true; NOBELL(0); return { ins, peace, plain }; })(%s)""" % json.dumps(o))
    t.check('nobody indoors is struck, and nobody by those the town has a truce with (the same blow on one who stands in the open does hurt them)', e == {'ins': ['idle', True, False], 'peace': ['idle', True, False], 'plain': [True, True]}, e)


# ---------------------------------------------------------------- morale
if 'morale' in want:
    t.js("RESET(6, [])")
    a = t.js("""(() => { const S = HS, M = BALANCE_CONFIG.hearts.mor, moods = S.folk.map(hMoodOf), run = () => { for (const f of S.folk) f.mor = 60; hHeartMorning(); return S.folk.map(hMorOf); };
      const plain = run(); S.hearts.newD = S.day - 10; const stale = run(); S.hearts.newD = S.day - 100; const most = run(); S.hearts.newD = S.day; S.hungry = 7; const leanBase = S.folk.map(f => M.base[hMoodOf(f)]), lean = run(); S.hungry = 0;
      return { moods, base: moods.map(k => M.base[k]), plain, stale, most, leanBase, lean, n: S.folk.length }; })()""")
    settle = lambda off: [60 + (b - off - 60) * M['pull'] for b in a['base']]
    t.check('each morning everyone moves %g of the way to where their life puts them (%s, by how they live)' % (M['pull'], M['base']), close(a['plain'], settle(0)) and a['n'] == 6, a)
    t.check('nothing new in the town for ten days: %d lower; for a hundred: %d lower, and no more' % ((10 - M['stale'][0]) * M['stale'][1], M['stale'][2]), close(a['stale'], settle((10 - M['stale'][0]) * M['stale'][1])) and close(a['most'], settle(M['stale'][2])), a)
    t.check('nothing to eat: %d lower (and a hungry home is less of a comfort besides: %s)' % (M['hungry'], a['leanBase']), close(a['lean'], [60 + (b - M['hungry'] - 60) * M['pull'] for b in a['leanBase']]) and all(p <= q for p, q in zip(a['leanBase'], a['base'])), a)
    b = t.js("""(() => { const S = HS; for (const f of S.folk) f.mor = 60; const m0 = S.folk.map(hMorOf); G.clock = .8; updateSun(); for (let i = 0; i < 3; i++) tick(); S.day += 1; for (let i = 0; i < 5; i++) tick(); const night = [G.dn, S.hearts.dawn === S.day, S.folk.every((f, i) => hMorOf(f) === m0[i])];
      G.clock = .3; updateSun(); S.dayP = hDayPhase(); const d = S.day; tick(); const m1 = S.folk.map(hMorOf), dawn = S.hearts.dawn === S.day; for (let i = 0; i < 40; i++) { tick(); HVIL.fest = 0; } return { night, dawn, day: S.day - d, moved: m1.some((m, i) => m !== m0[i]), once: S.folk.every((f, i) => hMorOf(f) === m1[i]) }; })()""")
    t.check('it is the morning that does it: not in the night, once when the day is up, and not again that day', b['night'][0] < .5 and b['night'][1] is False and b['night'][2] and b['dawn'] and b['day'] == 0 and b['moved'] and b['once'], b)
    c = t.js("""(() => { const S = HS, M = BALANCE_CONFIG.hearts.mor; for (const f of S.folk) f.mor = 60; S.hearts.newD = S.day - 9; S.lots['4n'] = { k: 'house', lv: 0, up: 1, b: 1, seed: 5, acc: 0 }; S.queue.push('4n'); hBuilt('4n');
      const built = [S.folk.map(hMorOf), S.hearts.newD === S.day, S.lots['4n'].lv]; for (const f of S.folk) f.mor = 60; S.hearts.newD = S.day - 9; let key = null;
      let why = ''; for (let y = 200; y < 300 && !key; y += 6) for (let x = hMid() - 280; x < hMid() + 280 && !key; x += 6) { const q = hGridAt('lamp', x, y, 5); why = hFreeWhy('lamp', q[0], q[1], { seed: 5 }); if (!why) key = hBuildAt('lamp', q[0], q[1], 5); }
      if (key) hBuilt(key); return { built, key, why, lamp: key ? [S.folk.map(hMorOf), S.hearts.newD === S.day] : null }; })()""")
    t.check('a building finished: something new, and everyone is the better for it (%d)' % M['built'], c['built'][0] == [60 + M['built']] * 6 and c['built'][1] and c['built'][2] == 1, c)
    t.check('a lantern finished is something new too, though nobody is the better for it', bool(c['key']) and c['lamp'][0] == [60] * 6 and c['lamp'][1], c)
    d = t.js("""(() => { const S = HS; for (const f of S.folk) f.mor = 60; HVIL.fest = 0; HHEART.festD = 0; hVilFest(); const one = S.folk.map(hMorOf); HVIL.fest = 0; hVilFest(); const two = S.folk.map(hMorOf); HVIL.fest = 0; S.day += 1; S.hearts.dawn = S.day; hVilFest(); const next = S.folk.map(hMorOf); HVIL.fest = 0; return { one, two, next }; })()""")
    t.check('a festival lifts everyone (%d), once a day' % M['fest'], d['one'] == [60 + M['fest']] * 6 and d['two'] == d['one'] and d['next'] == [60 + 2 * M['fest']] * 6, d)
    RAID = "(() => { const S = HS; S.raid = null; for (const r of S.rivals) { r.cd = 0; r.truce = 0; r.out = 0; r.cowed = 0; } for (let i = 3; i < 9; i++) delete HU.truce[i]; return hRaidStart('assault', 0); })"
    e = t.js("""(() => { const S = HS, M = BALANCE_CONFIG.hearts.mor, out = {}, clear = () => { TOWN.report = null; TOWN.repq = []; G.banner = null; G.bannerQ.length = 0; for (const u of HU.list) if (u.team !== 0) u.gone = true; };
      const real = (set) => { for (const f of S.folk) f.mor = 60; S.hearts.newD = S.day - 9; const R = (%s)(); if (!R) return null; set(R); const w0 = S.won; hRaidEnd(R); const r = [hMorOf(S.folk[0]) - 60, S.won - w0, S.hearts.newD === S.day]; clear(); return r; };
      out.won = real(R => {}); out.sacked = real(R => { R.sacked = 1; });
      const fake = R => { for (const f of S.folk) f.mor = 60; hHeartRaid(R, false); return hMorOf(S.folk[0]) - 60; };
      out.paid = fake({ paid: { food: 1 }, log: { fell: [] } }); out.hid = fake({ hide: 1, log: { fell: [] } }); out.lost = fake({ log: { fell: [] } }); out.fell2 = fake({ log: { fell: ['a', 'b'] } }) - out.lost; out.fell9 = fake({ log: { fell: [1, 2, 3, 4, 5, 6, 7, 8, 9] } }) - out.lost;
      for (const f of S.folk) f.mor = 60; return out; })()""" % RAID)
    t.check('a raid beaten lifts everyone (%d) and is something new; the hearth sacked weighs on them (%d)' % (M['won'], M['sacked']), e['won'] == [M['won'], 1, True] and e['sacked'] == [-M['sacked'], 0, False], e)
    t.check('paid to go (%d), let through from hiding (%d), gone with what they came for (%d); and each soldier dead in it (%d, at most %d)' % (M['paid'], M['hid'], M['lost'], M['soldier'], M['soldiers']), [e['paid'], e['hid'], e['lost'], e['fell2'], e['fell9']] == [-M['paid'], -M['hid'], -M['lost'], -2 * M['soldier'], -M['soldiers']], e)


# ---------------------------------------------------------------- revolt
if 'revolt' in want:
    r0 = t.js("RESET(8, [['3s', 'farm', 1]])")
    # ASK(mor, stale, v): everyone at that morale, nothing new for so many days, the game's own dice and one throw of v:
    # whether the town rose (and it is put down again, with no rest after it)
    t.js("""(() => { window.ASK = (mor, stale, v) => { const S = HS, H = S.hearts; for (const f of S.folk) f.mor = mor; H.newD = S.day - stale; H.revD = 0; H.rev = 0; DICE(1, () => RND(v, hRevoltAsk)); const up = hRevolt(); if (up) { const s0 = hSay; hSay = () => {}; hRevoltEnd(); hSay = s0; } H.revD = 0; H.newD = S.day; for (const f of S.folk) f.mor = 60; return up; }; return 1; })()""")
    a = t.js("(() => { const S = HS; for (const f of S.folk) f.mor = 0; S.hearts.newD = S.day - 50; for (let i = 0; i < 200; i++) hRevoltAsk(); const up = hRevolt(); for (const f of S.folk) f.mor = 60; S.hearts.newD = S.day; return [up, S.folk.length]; })()")
    t.check("with the tests' dice no town rises, however low it is", a == [False, 8], a)
    p_low = RV['lowK'] * (RV['low'] - 20)
    b = t.js("[ASK(60, 0, 0), ASK(20, 0, %r), ASK(20, 0, %r), ASK(%d, 0, 0)]" % (p_low - .01, p_low + .01, RV['low']))
    t.check('a content town with something new today never rises; at a mean of 20 the chance of a morning is %.2f; at %d and above there is none' % (p_low, RV['low']), b == [False, True, False, False], b)
    p_st = RV['stale'][1] * 4
    c = t.js("[ASK(60, %d, 0), ASK(60, %d, %r), ASK(60, %d, %r), ASK(0, 500, %r), ASK(0, 500, %r)]" % (RV['stale'][0], RV['stale'][0] + 4, p_st - .01, RV['stale'][0] + 4, p_st + .01, RV['most'] - .01, RV['most'] + .01))
    t.check('nothing new for %d days: no chance yet; for four days more: %.2f; and never more than %g, all told' % (RV['stale'][0], p_st, RV['most']), c == [False, True, False, True, False], c)
    d = t.js("""(() => { const S = HS, out = {}; S.folk.length = 4; hAssign(); out.few = ASK(0, 500, 0); while (S.folk.length < 8) hFolkCome(); for (const f of S.folk) { if (f.st === 'come') { f.x = f.px = f.tx; f.y = f.py = f.ty; f.st = 'idle'; } f.day0 = 1; } hAssign();
      S.raid = {}; out.raid = ASK(0, 500, 0); S.raid = null; const d0 = S.day; S.day = 2; out.young = ASK(0, 500, 0); S.day = d0; S.hearts.newD = d0; S.hearts.dawn = d0; return out; })()""")
    t.check('not in a town of fewer than %d, not with raiders on the road, not in a town\'s first %d days' % (RV['folk'], RV['rest']), d == {'few': False, 'raid': False, 'young': False}, d)
    t.step(40)
    e = t.js("""(() => { const S = HS, H = S.hearts, k0 = SAID.length, h0 = heard.length; const before = hOrder('follow', 0, 0, null, 7); for (const f of S.folk) f.mor = 10; H.revD = 0; DICE(1, () => RND(0, hRevoltAsk));
      const up = hRevolt(), until = +(H.rev - hHeartNow()).toFixed(2), said = SAID.slice(k0); for (let i = 0; i < 40; i++) { tick(); HVIL.fest = 0; }
      const F = S.folk.filter(f => f.st !== 'come' && !f.carry), h1 = heard.length, order = hOrder('follow', 0, 0, null, 7), rally = hRally(), deny = heard.slice(h1).filter(s => s === 'deny').length;
      return { before, up, until, said, riot: F.filter(f => f.riot && f.act === 'riot').length, n: F.length, now: [...new Set(F.map(f => hFolkNow(f, null)))], work: Object.keys(S.lots).filter(k => HB[S.lots[k].k].res || HB[S.lots[k].k].make).map(k => hWorkK(S.lots[k])), order, rally, deny, posts: S.sq.map((Q, i) => HARMY.q[i] && HARMY.q[i].n ? Q.o : '-') }; })()""")
    t.check('a rising: the town is told, and it is to last %g days' % RV['days'], e['up'] and abs(e['until'] - RV['days']) < .02 and e['said'] == ['The town has risen against you: nobody will work, and the soldiers will not hear you.'], e)
    t.check('by day they are out in the street with their fists up ("will not work"), and no yard does any work', e['n'] >= 6 and e['riot'] == e['n'] and e['now'] == ['will not work'] and len(e['work']) >= 1 and all(k == 0 for k in e['work']), e)
    t.check('the squads stand at their posts and take no order, nor the rally (an order was taken before)', bool(e['before']) and e['order'] is False and e['rally'] is False and e['deny'] >= 2 and all(o in ('post', '-') for o in e['posts']) and 'post' in e['posts'], e)
    # (what nobody does for you while it lasts. ASKED(): with an order at the forge and its smith at it, a building going up
    # and a builder to spare: the hands at the order, how fast the yard drills, whether the smith and the builder stay out
    # after dark, and what the night is said to be. By day, then after dark; each as it is, and as it would be with no rising)
    k = t.js("""(() => { const S = HS, H = S.hearts, was = [S.lots, S.orders, HWORK.plan, G.clock, H.rev, S.missions.length], s = HC.sites.find(q => q.kind === 'camp') || HC.sites[0], R = HC.regs[s.reg], out = {};
      out.why = hMissionKinds(s, R).concat(['scout']).map(k => hMissionWhy(k, s, R, 1)); out.sent = [!!hMissionSend('scout', null, HC.regs.find(q => !q.home), 1), !!hRealmRaid(0, 1), S.missions.length - was[5]]; out.realm = S.realm.w.length ? hRealmRaidWhy(0, 1) : null;
      S.lots = Object.assign({}, S.lots, { '4s': { k: 'forge', lv: 1, up: 0, b: 0, seed: 5, acc: 0 } }); const o = { k: 'gear', ref: HGEAR_W[1].n, n: HGEAR_W[1].n, secs: 14, b: .4, m: 1, c: [], at: null, x: 0, y: 0 }; S.orders = [o];
      const L = S.folk.filter(q => q.st !== 'come'), f = L[0], g = L[1], keep = [f, g].map(q => [q.job, q.out, q.st, q.draft]); Object.assign(f, { job: '4s', out: 0, st: 'work', draft: 0 }); Object.assign(g, { job: null, out: 0, st: 'idle', draft: 0 });
      const look = () => { HWORK.plan = { sites: ['3s'], n: {}, share: 2, most: 4, night: 0 }; HWORK.nwW = null; const w = hNightWords(); return [hOrderSmiths(o), +hTrainK().toFixed(2), hNightSmith(f), hNightCrew(g), w ? w[0] : null, hOrderWords(o)]; };
      try { const both = () => { const a = look(); H.rev = 0; const b = look(); H.rev = was[4]; return [a, b]; }; G.clock = .3; updateSun(); out.day = both(); G.clock = .8; updateSun(); out.night = both(); }
      finally { [S.lots, S.orders, HWORK.plan, G.clock, H.rev] = was; [f, g].forEach((q, i) => { [q.job, q.out, q.st, q.draft] = keep[i]; }); HWORK.nwW = null; updateSun(); } return out; })()""")
    print('    what is done for you:', json.dumps(k), flush=True)
    RISEN = 'the town has risen: nobody will go for you'
    t.check('nobody goes for you: no party from the war table, whatever for, and none against a hearth of the realm', len(k['why']) >= 2 and all(w == RISEN for w in k['why']) and k['sent'] == [False, False, 0] and k['realm'] in (RISEN, None), k)
    t.check('an order at the forge stands still, and nobody drills, by day or by night (with no rising both go on)', [k['day'][0][0], k['day'][0][1], k['night'][0][0], k['night'][0][1]] == [0, 0, 0, 0] and k['day'][1][0] == 1 and k['day'][1][1] == 1 and 0 < k['night'][1][1] < 1, [k['day'], k['night']])
    t.check('... and it is said to be the rising, not the want of a smith', 'the town has risen' in k['day'][0][5] and 'no smith' not in k['day'][0][5] and k['day'][1][5].startswith('1 smith'), [k['day'][0][5], k['day'][1][5]])
    t.check('and no builder or smith stays at it after dark; the night is said to be a risen town\'s', k['night'][0][2:5] == [False, False, 'NIGHT: the town is risen'] and k['night'][1][2:4] == [True, True] and 'risen' not in str(k['night'][1][4]), k['night'])
    # (a squad's drill and what the council is learning: both stand still, no new drill is begun, and both go on when it is over)
    k = t.js("""(() => { const S = HS, H = S.hearts, Q = S.sq[0], was = [S.lots, S.res, Q.dt, Q.dp, Q.dl, H.rev], T = HTECH.find(q => !S.tech[q.id]), out = [];
      S.lots = Object.assign({}, S.lots, { '4s': { k: 'barracks', lv: 1, up: 0, b: 0, seed: 5, acc: 0 }, '-4n': { k: 'council', lv: 1, up: 0, b: 0, seed: 5, acc: 0 } });
      const look = () => { Q.dl = 1; Q.dt = 2; Q.dp = 0; S.res = { id: T.id, p: 0 }; for (let i = 0; i < 30; i++) hResearchTick(); hDrillTick(30); const r = [Q.dp > 0, !!S.res && S.res.p > 0]; Q.dt = 0; r.push(hDrillWhy(0)); return r; };
      try { out.push(look()); H.rev = 0; out.push(look()); } finally { [S.lots, S.res, Q.dt, Q.dp, Q.dl, H.rev] = was; } return out; })()""")
    t.check('no squad drills and the council learns nothing while it lasts, and no new drill is begun; when it is over both go on', k[0] == [False, False, 'the town has risen: nobody drills'] and k[1][:2] == [True, True] and 'risen' not in k[1][2], k)
    t.step(2); t.shot('hearts_rising.png')
    f = t.js("""(() => { const S = HS, n0 = S.folk.length, k0 = SAID.length; for (const q of S.folk) q.day0 = S.day; DICE(1, () => RND(0, hHeartMorning)); const hurt0 = S.folk.filter(hHurt).length; DICE(1, () => RND(0, hHurtAtWork));
      const r = { left: n0 - S.folk.length, hurt: S.folk.filter(hHurt).length - hurt0, said: SAID.slice(k0) }; for (const q of S.folk) q.day0 = 1; S.hearts.dawn = S.day; return r; })()""")
    t.check('while it lasts nobody takes to the road of a morning, and no work hurts anybody', f == {'left': 0, 'hurt': 0, 'said': []}, f)
    g = t.js("""(() => { const S = HS; G.clock = .8; updateSun(); for (let i = 0; i < 90; i++) tick(); const night = [G.dn, S.folk.filter(f => f.riot).length, S.folk.filter(f => f.st === 'home').length, hRevolt(), S.folk.filter(f => f.st !== 'home').map(f => f.st + (f.chore ? '/chore' : '') + (f.carry ? '/load' : ''))];
      G.clock = .3; updateSun(); S.dayP = hDayPhase(); for (let i = 0; i < 60; i++) { tick(); HVIL.fest = 0; } return { night, day: [S.folk.filter(f => f.riot).length, hRevolt()], n: S.folk.length }; })()""")
    t.check('at night they go home like anyone, and are out again in the morning', g['night'][0] <= .3 and g['night'][1] == 0 and g['night'][2] >= g['n'] - 3 and g['night'][3] and g['day'][0] >= g['n'] - 2 and g['day'][1], g)
    h = t.js("""(() => { const S = HS, H = S.hearts, k0 = SAID.length; for (const f of S.folk) f.mor = 30; S.day += 2; H.dawn = S.day; tick(); const m = S.folk.map(hMorOf), said = SAID.slice(k0); for (let i = 0; i < 80; i++) { tick(); HVIL.fest = 0; }
      return { up: hRevolt(), rev: H.rev, revD: H.revD === S.day, newD: H.newD === S.day, m, said, riot: S.folk.filter(f => f.riot).length, order: !!hOrder('follow', 0, 0, null, 7), work: Object.keys(S.lots).filter(k => HB[S.lots[k].k].res).map(k => hWorkK(S.lots[k]) > 0) }; })()""")
    t.check('it is over of itself when its time is up: the town is told, everyone is the better for it (%d), and they are back at their work and the squads at their orders' % M['after'], not h['up'] and h['rev'] == 0 and h['revD'] and h['newD'] and h['m'] == [30 + M['after']] * len(h['m']) and h['said'] == ['The town is quiet again, and back at its work.'] and h['riot'] == 0 and h['order'] and all(h['work']), h)
    i = t.js("""(() => { const S = HS, H = S.hearts, out = {}, rise = () => { for (const f of S.folk) f.mor = 10; H.revD = 0; H.rev = 0; DICE(1, () => RND(0, hRevoltAsk)); return hRevolt(); }, s0 = hSay; hSay = () => {};
      try { out.rest0 = (() => { for (const f of S.folk) f.mor = 10; DICE(1, () => RND(0, hRevoltAsk)); return hRevolt(); })(); S.day += %d; H.dawn = S.day; out.rest1 = (() => { for (const f of S.folk) f.mor = 10; DICE(1, () => RND(0, hRevoltAsk)); return hRevolt(); })(); hRevoltEnd();
        out.built = [rise(), (() => { S.lots['4n'] = { k: 'house', lv: 0, up: 1, b: 1, seed: 5, acc: 0 }; S.queue.push('4n'); hBuilt('4n'); return hRevolt(); })()];
        out.fest = [rise(), (() => { HVIL.fest = 0; HHEART.festD = 0; hVilFest(); HVIL.fest = 0; return hRevolt(); })()];
        out.won = [rise(), (() => { hHeartRaid({ log: { fell: [] } }, true); return hRevolt(); })()];
        out.fire = [rise(), (() => { S.fire = 1; Object.assign(S.stock, { wood: 400, stone: 400, food: 400 }); const ok = hRaiseFire(); HVIL.fest = 0; const up = hRevolt(); S.fire = 3; return [ok, up]; })()];
      } finally { hSay = s0; } for (const f of S.folk) f.mor = 60; return out; })()""" % RV['rest'])
    t.check('none comes within %d days of the last' % RV['rest'], i['rest0'] is False and i['rest1'] is True, i)
    t.check('and a rising ends at once when something is finished, a festival is held, a raid is beaten or the fire is raised', i['built'] == [True, False] and i['fest'] == [True, False] and i['won'] == [True, False] and i['fire'] == [True, [True, False]], i)


# ---------------------------------------------------------------- leave
if 'leave' in want:
    t.js("RESET(8, [['3s', 'farm', 1]])")
    a = t.js("""(() => { const S = HS, f = window.W1 = S.folk.find(q => q.job) || S.folk[0], job = f.job, n0 = S.folk.length, k0 = SAID.length; PUT(f, hMid() + 40, HPLAN.walk); f.st = 'idle'; const ok = hFolkLeaves(f, 'road');
      const names = []; for (let i = 0; i < 300; i++) names.push(hNameNew());
      return { ok, n: [n0, S.folk.length], inFolk: S.folk.includes(f), job: [job, f.job], said: SAID.slice(k0), want: f.n + ' is leaving the town, and takes the road out.', w: WALKERS(), left: S.hearts.left.slice(-1), named: names.includes(f.n), used: hNamesUsed().has(f.n), aim: [Math.round(f.away.gx - hMid()), Math.round(f.away.gy)], wood: !!HC.k && hKindAt(f.away.gx, f.away.gy) === HK.wood }; })()""")
    print('    takes the road:', json.dumps(a), flush=True)
    t.check('someone takes to the road: off the roll at once, their yard let go, and the town is told', a['ok'] and a['n'] == [8, 7] and not a['inFolk'] and a['job'][1] is None and a['said'] == [a['want']], a)
    t.check('they are still there to be seen, walking, with a bundle on their back', len(a['w']) == 1 and a['w'][0]['k'] == 'leave' and a['w'][0]['carry'] == 'bundle' and a['w'][0]['a'] == 1, a['w'])
    t.check('and their name is not given to whoever comes next (asked for 300 names)', a['left'] == [a['want'].split(' ')[0]] and a['used'] and not a['named'], [a['left'], a['used'], a['named']])
    t.js("(() => { for (let i = 0; i < 260; i++) tick(); go(W1.x - 30, W1.y + 12); return 1; })()"); t.step(2); t.shot('hearts_leaving.png')
    # (the warden at home: they walk until they are well past the town's land and nobody can see them, and are gone then)
    b = t.js("""(() => { const g = W1, B = BALANCE_CONFIG.hearts.leave, m = hMid(); go(m, HPLAN.fire + 40); let n = 0, step = 0, last = null; const d0 = Math.abs(g.x - m);
      while (HHEART.gone.includes(g) && n < 40000) { const px = g.x, py = g.y; tick(); n++; step = Math.max(step, Math.hypot(g.x - px, g.y - py)); if (HHEART.gone.includes(g)) last = { gap: Math.round(hClaimGap(g.x, g.y)), seen: Math.round(hCoLeast(g.x, g.y)), a: +g.away.a.toFixed(2), out: Math.round(Math.abs(g.x - m) - d0), wood: hKindAt(g.x, g.y) === HK.wood }; }
      return { n, step: +step.toFixed(2), last, gone: !HHEART.gone.includes(g), far: B.far, sight: B.seen }; })()""")
    print('    walks out:', json.dumps(b), flush=True)
    t.check('step by step (never more than a stride a tick) out past the land, and gone only once nobody can see them (or among trees)', b['gone'] and 0 < b['step'] < 1.6 and b['last'] and b['last']['out'] > 100 and b['last']['gap'] > LV['far'] - 4 and (b['last']['seen'] >= LV['seen'] - 4 or b['last']['wood'] or b['last']['a'] < 1), b)
    # (followed all the way: they walk on and on, and go from sight among trees, or at the end of the land)
    c = t.js("""(() => { const S = HS, f = S.folk.find(q => !q.job) || S.folk[0], B = BALANCE_CONFIG.hearts.leave, cmd = HU.cmd; PUT(f, hMid() - 40, HPLAN.walk); hFolkLeaves(f, 'road'); const g = f; let n = 0, step = 0, fade = null, early = null, aims = 0, lastAim = g.away.n;
      while (HHEART.gone.includes(g) && n < 60000) { const px = g.x, py = g.y; cmd.x = cmd.px = g.x + 26; cmd.y = cmd.py = g.y + 10; cmd.hp = cmd.maxhp; tick(); n++; step = Math.max(step, Math.hypot(g.x - px, g.y - py)); if (g.away.n !== lastAim) { aims++; lastAim = g.away.n; }
        if (g.away.fade && !fade) fade = { n, gap: Math.round(hClaimGap(g.x, g.y)), wood: hKindAt(g.x, g.y) === HK.wood, edge: Math.round(Math.min(g.x - HC.x0, HC.x0 + HC.W - g.x, g.y - HC.y0, HC.y0 + HC.H - g.y)) };
        if (!HHEART.gone.includes(g) && !fade) early = { n, gap: Math.round(hClaimGap(g.x, g.y)) }; }
      go(hMid(), HPLAN.fire + 40); return { n, step: +step.toFixed(2), fade, early, aims, gone: !HHEART.gone.includes(g), took: fade ? n - fade.n : null }; })()""")
    print('    followed:', json.dumps(c), flush=True)
    t.check('followed all the way they walk on, and go from sight only among trees well past the land (or where the land ends), fading as they go', c['gone'] and c['early'] is None and c['fade'] and (c['fade']['wood'] and c['fade']['gap'] > LV['far'] - 4 or c['fade']['edge'] < 60) and 0 < c['step'] < 1.6 and abs(c['took'] - LV['fade']) <= 3, c)
    # (one the raiders carry off when they sack the hearth, 7-raids.js hSackTake: they were gone in a blink. They walk, on the
    # raiders' side of the town, with a bundle on their back)
    t.js("RESET(8, [['3s', 'farm', 1]])")
    c = t.js("""(() => { const S = HS, out = []; for (const side of [-1, 1]) { const n0 = S.folk.length, name = RND(0, () => hSackTake(1, side)), g = HHEART.gone[HHEART.gone.length - 1]; if (!g) { out.push(null); continue; } go(hMid(), HPLAN.fire + 40); const x0 = g.x, r = { name, who: g.n, n: [n0, S.folk.length], act: [g.away.k, g.carry, g.away.sg], job: g.job, roll: S.folk.includes(g) }; let step = 0;
        for (let i = 0; i < 1500 && HHEART.gone.includes(g); i++) { const px = g.x, py = g.y; tick(); step = Math.max(step, Math.hypot(g.x - px, g.y - py)); } r.went = Math.round((g.x - x0) * side); r.step = +step.toFixed(2); out.push(r); }
      S.folk.length = 4; const few = RND(0, () => hSackTake(1, 1)); return { out, few }; })()""")
    t.check("one the raiders carry off is not gone in a blink: off the roll, they walk away on the raiders' side with a bundle on their back. A town of four loses nobody so",
            all(r and r['name'] and r['who'] == r['name'] and r['n'][1] == r['n'][0] - 1 and r['act'] == ['leave', 'bundle', s] and not r['roll'] and not r['job'] and r['went'] > 100 and 0 < r['step'] < 1.6 for r, s in zip(c['out'], (-1, 1))) and c['few'] == '', c)
    # (and like anyone carried off, they come home when peace is made with those who have them)
    t.js("RESET(8, [['3s', 'farm', 1]])")
    c = t.js("""(() => { const S = HS, r = S.rivals[1], n0 = S.folk.length, name = RND(0, () => hSackTake(1, 1, 1)), a = [S.folk.length - n0, hTies().held.some(h => h[0] === 1 && h[1] === name)], tr = r.truce; for (let i = 0; i < 90; i++) tick(); const g = HHEART.gone.find(q => q.n === name), at = g && [g.x, g.y]; hTruce(r, 2); const f = S.folk.find(q => q.n === name); r.truce = tr; return [!!name, a, !!f && f.st, hTies().held.some(h => h[1] === name), !!at && !!f && f.x === at[0] && f.y === at[1], HHEART.gone.some(q => q.n === name)]; })()""")
    t.check('whoever was carried off in a sack comes home with a peace made with those who have them; and one still on the way there turns round where they are', c == [True, [-1, True], 'come', False, True, False], c)
    # the morning's chance, with the game's own dice and every throw the same: p for one who came today, by how they live
    t.js("RESET(8, [['3s', 'farm', 1]])")
    d = t.js("""(() => { const S = HS, B = BALANCE_CONFIG.hearts.leave, out = {}, f = S.folk[2], p0 = B.p * B.mood[hMoodOf(f)], n0 = S.folk.length, s0 = hSay; hSay = () => {};
      const roster = S.folk.slice(), back = () => { for (const q of roster) if (!S.folk.includes(q)) { q.away = null; q.carry = null; PUT(q, hMid(), HPLAN.walk); } S.folk.length = 0; S.folk.push(...roster); HHEART.gone.length = 0; hAssign(); };
      const ask = (age, v) => { for (const q of S.folk) q.day0 = S.day - 60; f.day0 = S.day - age; DICE(1, () => RND(v, hLeaveAsk)); const went = !S.folk.includes(f), n = S.folk.length; back(); return [went, n0 - n]; };
      try { out.p0 = p0; out.new = [ask(0, p0 * .95), ask(0, p0 * 1.05)]; out.half = [ask(B.half, p0 * .5 * .95), ask(B.half, p0 * .5 * 1.05)]; out.old = ask(60, p0 * .001);
        hHurtSet(f, 'work'); out.hurt = ask(0, 0); for (const q of S.folk) hHurtSet(q, 'work'); out.allHurt = ask(0, 0); for (const q of S.folk) { q.hurt = 0; q.hurtBy = null; }
        S.raid = {}; out.raid = ask(0, 0); S.raid = null; out.tests = (() => { for (const q of S.folk) q.day0 = S.day; RND(0, hLeaveAsk); return n0 - S.folk.length; })(); back();
        for (const q of S.folk) q.day0 = S.day; DICE(1, () => RND(0, hLeaveAsk)); out.one = n0 - S.folk.length; back();
        S.folk.length = 4; hAssign(); for (const q of S.folk) q.day0 = S.day; DICE(1, () => RND(0, hLeaveAsk)); out.few = 4 - S.folk.length;
      } finally { hSay = s0; } return out; })()""")
    t.check('of a morning: one who came today leaves with the chance the numbers give (%.3f here), one of %d days with half of it, an old hand hardly ever' % (d['p0'], LV['half']), d['new'] == [[True, 1], [False, 0]] and d['half'] == [[True, 1], [False, 0]] and d['old'] == [False, 0], d)
    t.check("nobody hurt goes (the dice go on to the next of them; with everyone hurt, nobody), nobody with raiders on the road, nobody with the tests' dice; one at most of a morning; nobody from a town of fewer than %d" % LV['folk'], d['hurt'] == [False, 1] and d['allHurt'] == [False, 0] and d['raid'] == [False, 0] and d['tests'] == 0 and d['one'] == 1 and d['few'] == 0, d)
    t.js("RESET(8, [['3s', 'farm', 1]])")
    e = t.js("""(() => { const S = HS, n0 = S.folk.length, k0 = SAID.length, names = S.folk.map(f => f.n); S.stock.food = 0; S.hungry = 41; let n = 0; while (S.folk.length === n0 && n < 600) { S.stock.food = 0; tick(); n++; }
      const went = names.find(x => !S.folk.some(f => f.n === x)); return { n, left: n0 - S.folk.length, hungry: S.hungry, said: SAID.slice(k0).filter(s => /left to find food/.test(s)), want: went + ' has left to find food elsewhere.', w: WALKERS() }; })()""")
    t.check('the store empty too long: one leaves to find food elsewhere, and is seen to walk out too', e['left'] == 1 and e['said'] == [e['want']] and len(e['w']) == 1 and e['w'][0]['k'] == 'leave' and e['w'][0]['carry'] == 'bundle', e)


# ---------------------------------------------------------------- evil
if 'evil' in want:
    t.js("RESET(8, [['3s', 'farm', 1]])")
    a = t.js("""(() => { const S = HS, B = BALANCE_CONFIG.hearts.evil, out = { p: B.p, asks: B.asks }, turned = () => S.folk.filter(f => f.evil).map(f => f.n), wipe = () => { for (const f of S.folk) { f.evil = 0; f.evD = 0; } };
      for (let i = 0; i < 3000; i++) hEvilAsk(); out.tests = turned().length; DICE(1, () => RND(B.p * 1.05, hEvilAsk)); out.over = turned().length; DICE(1, () => RND(B.p * .95, hEvilAsk)); out.under = turned(); out.first = S.folk[0].n;
      out.due = +((S.folk[0].evD - hHeartNow()) * 36000).toFixed(0); DICE(1, () => RND(0, hEvilAsk)); out.again = turned().length; wipe(); const F = S.folk.splice(3); DICE(1, () => RND(0, hEvilAsk)); out.few = turned().length; S.folk.push(...F); wipe(); return out; })()""")
    t.check("the chance is %g for each of them, each time it is asked; with the tests' dice it never falls" % EV['p'], a['p'] == .0014 and a['tests'] == 0 and a['over'] == 0 and a['under'] == [a['first']], a)
    t.check('one at a time; the first deed is between %d and %d ticks off; nobody turns in a town of fewer than %d' % (EV['deed'][0], EV['deed'][1], EV['folk']), a['again'] == 1 and EV['deed'][0] - 400 <= a['due'] <= EV['deed'][1] + 400 and a['few'] == 0, a)
    b = t.js("""(() => { const S = HS, B = BALANCE_CONFIG.hearts.evil, dawn = BALANCE_CONFIG.calendar.dawn, e0 = hEvilAsk; let n = 0; hEvilAsk = function () { n++; }; const out = [];
      try { for (let q = 0; q < B.asks; q++) { G.clock = ((dawn + q / B.asks - .0006) % 1 + 1) % 1; updateSun(); S.dayP = hDayPhase(); HHEART.askN = undefined; for (let i = 0; i < 4; i++) tick(); const n0 = n; for (let i = 0; i < 50; i++) { tick(); HVIL.fest = 0; } out.push(n - n0); } } finally { hEvilAsk = e0; }
      G.clock = .3; updateSun(); S.dayP = hDayPhase(); S.day = 20; S.hearts.dawn = 20; S.hearts.newD = 20; HHEART.askN = undefined; return out; })()""")
    t.check('it is asked %d times a day, at even hours' % EV['asks'], b == [1] * EV['asks'], b)
    # (what a deed is, with nobody to see it: hEvilSeenAt is held false here, and tried by itself in the part "seen")
    t.js("RESET(8, [['3s', 'farm', 1]])")
    t.js("(() => { window.SEE0 = hEvilSeenAt; hEvilSeenAt = () => false; window.TURN = (w) => { const S = HS, f = window.E1 = S.folk.filter(q => !q.job).pop() || S.folk[S.folk.length - 1]; for (const q of S.folk) q.evil = 0; f.evil = 1; f.evD = 0; f.ev = null; f.loot = null; Object.assign(BALANCE_CONFIG.hearts.evil.w, { steal: 0, wreck: 0, torch: 0 }, w); return f.n; }; window.W0 = Object.assign({}, BALANCE_CONFIG.hearts.evil.w); return 1; })()")
    # (the store is as it was when they get to the door, whatever was eaten or brought in while they walked there)
    c = t.js("""(() => { const S = HS, B = BALANCE_CONFIG.hearts.evil; TURN({ steal: 1 }); const f = E1, k0 = SAID.length; let n = 0; while (!f.ev && n < 90) { tick(); n++; } if (!f.ev) return { n, ev: null };
      const E = f.ev, door = hStoreDoor(f.x), r = E.r, have = hStockN(r); let go1 = 0; while (f.ev && f.ev.st === 'go' && go1 < 3000) { tick(); go1++; } const at = Math.round(Math.hypot(f.x - door[0], f.y - door[1]));
      S.stock[r] = have; tick(); const act = f.act, mid = hStockN(r); go(f.x - 150, f.y + 30); render(1); let k = 1; while (f.ev && k < B.take + 50) { S.stock[r] = have; tick(); k++; }
      return { n, k: E.k, r, have, at, act, during: Math.abs(mid - have) < 2, took: have - hStockN(r), want: Math.min(have, Math.max(B.steal[1], Math.min(B.steal[2], Math.round(have * B.steal[0])))), loot: f.loot, time: k, said: SAID.slice(k0), free: !f.ev, next: +((f.evD - hHeartNow()) * 36000).toFixed(0), still: S.folk.includes(f), now: hFolkNow(f, null) }; })()""")
    print('    a theft:', json.dumps(c), flush=True)
    t.check('when it is time, and nobody is by, they go to the store\'s door and are at it there for %d ticks' % EV['take'], c.get('k') == 'steal' and c['at'] <= 8 and c['act'] == 'steal' and c['during'] and abs(c['time'] - EV['take']) <= 2, c)
    t.check('then the store is short (%g of what there was of it: at least %d, at most %d), they have it, and nobody is told' % tuple(EV['steal']), c['took'] == c['want'] and c['took'] >= EV['steal'][1] and c['loot'] == {c['r']: c['took']} and c['said'] == [] and c['free'] and c['still'] and c['next'] >= EV['deed'][0] - 5, c)
    t.js("hEvilSeenAt = SEE0; 0")
    d = t.js("""(() => { const S = HS, f = E1, r = Object.keys(f.loot)[0], n = f.loot[r]; f.evD = 0; const sx = hEvilSeenAt; hEvilSeenAt = () => false; let i = 0; while (!(f.ev && f.ev.st === 'do') && i < 3500) { tick(); i++; } hEvilSeenAt = sx; if (!f.ev) return { i, ev: null };
      const kind = f.ev.k, have = hStockN(r), k0 = SAID.length, n0 = S.folk.length; go(f.x + 24, f.y + 4); let k = 0; while (S.folk.includes(f) && k < 40) { tick(); k++; }
      return { i, kind, k, gone: !S.folk.includes(f), n: [n0, S.folk.length], back: hStockN(r) - have, loot: n, said: SAID.slice(k0), want: f.n + ' was caught ' + (kind === 'steal' ? 'stealing from the store' : kind === 'torch' ? 'setting a house alight' : 'breaking what the town has made') + ', and is sent away for good.', w: WALKERS(), evil: f.evil | 0 }; })()""")
    print('    caught:', json.dumps(d), flush=True)
    t.check('a warden who comes on them at it: caught, sent away for good (the town is told), and seen to walk out', d.get('gone') and d['k'] <= 12 and d['n'][1] == d['n'][0] - 1 and d['said'] == [d['want']] and len(d['w']) == 1 and d['w'][0]['k'] == 'ban' and d['w'][0]['carry'] == 'bundle' and d['evil'] == 0, d)
    t.check('and what they had taken before is back in the store', d.get('back') == d.get('loot') and d['loot'] > 0, d)
    t.js("RESET(8, [['3s', 'farm', 1], ['4n', 'house', 0, .5]])")
    e = t.js("""(() => { const S = HS, B = BALANCE_CONFIG.hearts.evil; hEvilSeenAt = () => false; TURN({ wreck: 1 }); const f = E1; let n = 0; while (!f.ev && n < 90) { tick(); n++; } const first = f.ev ? [f.ev.k, f.ev.key] : null;
      const L = S.lots['4n'], F = S.lots['3s'], out = { first }; L.b = .5; hEvilDone(f, { k: 'wreck', key: '4n' }); out.site = [L.b, (L.b = .1, hEvilDone(f, { k: 'wreck', key: '4n' }), L.b)]; F.acc = 10; hEvilDone(f, { k: 'wreck', key: '3s' }); out.crop = [F.acc, (F.acc = 2, hEvilDone(f, { k: 'wreck', key: '3s' }), F.acc)];
      hHeartFree(f); delete S.lots['4n']; S.queue = []; f.evD = 0; n = 0; while (!f.ev && n < 90) { tick(); n++; } out.field = f.ev ? [f.ev.k, f.ev.key] : null; let i = 0; while (f.ev && f.ev.st === 'go' && i < 3500) { tick(); i++; } for (let k = 0; k < 30; k++) tick();
      out.at = [f.act, HGAME.tramp['3s'] > TOWN.t, hFolkNow(f, null)]; go(f.x - 150, f.y + 40); hEvilSeenAt = SEE0; return out; })()""")
    print('    wrecking:', json.dumps(e), flush=True)
    t.check('a building going up is what they go for first: %g of it undone at the end (never below nothing)' % EV['wreck'], e['first'] == ['wreck', '4n'] and close(e['site'], [.5 - EV['wreck'], 0]), e)
    t.check('with nothing going up, a field: its crop lies flat while they are at it, and %d of it is lost' % EV['crop'], e['field'] == ['wreck', '3s'] and e['at'][0] == 'wreck' and e['at'][1] and e['crop'] == [10 - EV['crop'], 0], e)
    t.js("RESET(8, [['3s', 'farm', 1]])")
    g = t.js("""(() => { const S = HS, B = BALANCE_CONFIG.hearts.evil; hEvilSeenAt = () => false; TURN({ torch: 1 }); const f = E1, out = {}; let n = 0; while (!f.ev && n < 90) { tick(); n++; } out.day = [f.ev ? f.ev.k : null, f.evD > hHeartNow()];
      G.clock = .8; updateSun(); for (let i = 0; i < 400; i++) tick(); f.evD = 0; n = 0; while (!f.ev && n < 90) { tick(); n++; } out.night = f.ev ? [f.ev.k, f.ev.key, f.ev.key !== f.home, f.ev.key && S.lots[f.ev.key] ? S.lots[f.ev.key].k : null] : null; if (!f.ev) { hEvilSeenAt = SEE0; return out; }
      const key = f.ev.key, k0 = SAID.length; let i = 0; while (f.ev && i < 4000) { tick(); i++; if (f.ev && f.ev.st === 'do' && !out.act) out.act = f.act; } out.fire = !!(S.lots[key] && S.lots[key].fire); out.said = SAID.slice(k0).filter(s => /burning/.test(s)); out.i = i;
      if (S.lots[key]) S.lots[key].fire = 0; hEvilSeenAt = SEE0; G.clock = .3; updateSun(); S.dayP = hDayPhase(); return out; })()""")
    print('    by night:', json.dumps(g), flush=True)
    t.check('a house is set alight only by night (by day there is nothing of the kind to do), and never their own', g['day'] == [None, True] and g.get('night') and g['night'][0] == 'torch' and g['night'][2] and g['night'][3] == 'house' and g.get('act') == 'torch' and g.get('fire') and len(g.get('said', [])) == 1, g)
    t.js("RESET(8, [['3s', 'farm', 1]])")
    h = t.js("""(() => { const S = HS; TURN({ steal: 1 }); const f = E1, name = f.n, n0 = S.folk.length, k0 = SAID.length; f.evD = 1e9; S.raid = null; for (const r of S.rivals) { r.cd = 0; r.truce = 0; r.out = 0; r.cowed = 0; } const R = hRaidStart('assault', 0); if (!R) return null;
      for (const g of R.groups) { g.wait = 0; g.x = hGateX(g.side) + g.side * 240; g.y = 184; g.pi = g.pts.length; } const units0 = R.n0; let i = 0; while (S.folk.includes(f) && i < 1500) { tick(); i++; if (S.raid) for (const u of S.raid.units) if (hAlive(u)) u.hp = u.maxhp = 5000; }
      const u = R.units.find(q => q.name === name); const r = { i, st: R.st, gone: !S.folk.includes(f), n: [n0, S.folk.length], said: SAID.slice(k0).filter(s => /gone over/.test(s)), want: name + ' has gone over to the raiders!', unit: u ? [u.team, 3 + R.ri, u.kit, hAlive(u)] : null, n0: [units0, R.n0], walkers: HHEART.gone.length };
      for (const q of HU.list) if (q.team !== 0) q.gone = true; S.raid = null; TOWN.report = null; TOWN.repq = []; G.banner = null; return r; })()""")
    print('    the raid:', json.dumps(h), flush=True)
    t.check('raiders in the street: they go over to them, one of theirs now, and the town is told', bool(h) and h['gone'] and h['n'][1] == h['n'][0] - 1 and h['said'] == [h['want']] and h['unit'] and h['unit'][0] == h['unit'][1] and h['unit'][3] and h['n0'][1] == h['n0'][0] + 1 and h['walkers'] == 0, h)
    t.js("(() => { Object.assign(BALANCE_CONFIG.hearts.evil.w, W0); hEvilSeenAt = SEE0; return 1; })()")


# ---------------------------------------------------------------- seen
if 'seen' in want:
    t.js("RESET(8, [])")
    o = t.js("OPEN()")
    s = t.js("""(([x, y]) => { const S = HS, B = BALANCE_CONFIG.hearts.evil.seen, f = S.folk[0], g = S.folk[1], c = HU.cmd, a = S.army.find(q => q.u && hAlive(q.u)), u = a.u, out = {}, far = () => { c.x = c.px = x - 900; c.y = c.py = y; };
      const u0 = [u.x, u.y]; far(); out.nobody = hEvilSeenAt(x, y, f); c.x = c.px = x + B.warden - 6; out.warden = hEvilSeenAt(x, y, f); c.x = c.px = x + B.warden + 6; out.wardenFar = hEvilSeenAt(x, y, f); far();
      u.x = x + B.army - 6; u.y = y; hGridBuild(); out.soldier = hEvilSeenAt(x, y, f); u.x = x + B.army + 6; hGridBuild(); out.soldierFar = hEvilSeenAt(x, y, f); u.x = u0[0]; u.y = u0[1]; hGridBuild();
      const g0 = [g.x, g.y, g.in, g.act, g.out]; g.in = 0; g.out = 0; g.act = ''; g.x = x + B.folk - 5; g.y = y; out.folk = hEvilSeenAt(x, y, f); g.x = x + B.folk + 5; out.folkFar = hEvilSeenAt(x, y, f); g.x = x + 20; g.act = 'sleep'; out.asleep = hEvilSeenAt(x, y, f); g.act = ''; g.in = 1; out.indoors = hEvilSeenAt(x, y, f);
      g.in = 0; f.x = x; f.y = y; g.x = x - 900; out.self = hEvilSeenAt(x, y, f); [g.x, g.y, g.in, g.act, g.out] = g0; go(hMid(), HPLAN.fire + 40); return out; })(%s)""" % json.dumps(o))
    t.check('who sees a deed: a warden within %d px, a soldier within %d, anyone of the town awake out of doors within %d' % (EV['seen']['warden'], EV['seen']['army'], EV['seen']['folk']), s['warden'] and s['soldier'] and s['folk'] and not s['wardenFar'] and not s['soldierFar'] and not s['folkFar'], s)
    t.check('not who is asleep, not who is indoors, not the one who does it; and with nobody about, nobody', not s['asleep'] and not s['indoors'] and not s['self'] and not s['nobody'], s)


# ---------------------------------------------------------------- save
if 'save' in want:
    t.js("RESET(8, [['3s', 'farm', 1]])")
    before = t.js("""(() => { const S = HS, F = S.folk, H = S.hearts; hHurtSet(F[0], 'work'); hHurtSet(F[4], 'fight'); F[1].evil = 1; F[1].evD = r2(hHeartNow() + .4); F[1].loot = { wood: 7, food: 3 }; F[2].mor = 12.4; F[3].day0 = 5; F[5].mor = 97;
      Object.assign(H, { rev: r2(hHeartNow() + 1), revD: 9, newD: 15, left: ['Oldname', 'Other'] }); G.dirty = true; saveWorld(true);
      return { folk: F.map(f => [f.n, Math.round(hMorOf(f)), f.day0 | 0, hHurt(f), f.hurtBy || '', +(f.hurt || 0).toFixed(2), f.evil | 0, +(f.evD || 0).toFixed(2), f.loot || null]), hearts: [H.rev, H.revD, H.newD, H.dawn, H.left], up: hRevolt() }; })()""")
    t.pg.wait_for_timeout(800); t.reload(); t.step(3)
    after = t.js("""(() => { const S = HS, F = S.folk, H = S.hearts; return { folk: F.map(f => [f.n, Math.round(hMorOf(f)), f.day0 | 0, hHurt(f), f.hurtBy || '', +(f.hurt || 0).toFixed(2), f.evil | 0, +(f.evD || 0).toFixed(2), f.loot || null]), hearts: [H.rev, H.revD, H.newD, H.dawn, H.left], up: hRevolt(), dice: BALANCE_CONFIG.hearts.dice }; })()""")
    print('    kept:', json.dumps(after), flush=True)
    t.check('kept with the town: who is hurt, by what and until when; who has turned, their next deed and what they hold; how each is in themselves and when they came', after['folk'] == before['folk'] and len(after['folk']) == 8 and sum(1 for q in after['folk'] if q[3]) == 2 and sum(1 for q in after['folk'] if q[6]) == 1, [before['folk'], after['folk']])
    t.check('and the rising, the day the last one ended, the day something new was last finished, the names of those who went', after['hearts'] == before['hearts'] and after['hearts'][4] == ['Oldname', 'Other'] and after['up'] and before['up'], [before['hearts'], after['hearts']])
    old = t.js("""(() => { const S = HS, d = hearthSave(); delete d.hearts; const day = S.day; hHeartsLoad(S, d); const r = { hearts: S.hearts, day0: S.folk.map(f => f.day0), want: Math.max(1, day - 8), mor: S.folk.map(hMorOf), hurt: S.folk.filter(hHurt).length }; return r; })()""")
    t.check('a town saved before any of this: nothing is amiss in it, and its people are no newcomers', old['hearts'] == {'rev': 0, 'revD': 0, 'newD': 0, 'dawn': 0, 'left': []} and all(x == old['want'] for x in old['day0']), old)

t.done()
