# A king (game/16-hearth/96-throne.js; its numbers in BALANCE_CONFIG.king): a town that every warden has left for long
# enough crowns the one who has been in it longest, and from then on rules itself. The tests' helpers leave it out of
# every other test (helpers/hearth.py NO_KING: no town counts how long it has been left); here it is on. Checked a part
# at a time (each named on the command line runs alone):
#   away    the count: nothing at home or a little way past the edge of the land, every tick far off, gone on coming
#           home; none with the switch off, too few people, a cold fire; half way the town wonders, once; at the hour
#           nobody is crowned at night, in a raid, in a rising or while the bell has rung, and by day somebody is
#   crown   who: the one longest in the town and not one who has turned, by name and look, off the roll; two guards
#           with names nobody has; the town told once; everyone to work; the squads to their posts; never a second
#   court   by day the king walks from place to place and stands, his guards by him; at night into the house with the
#           most beds and counted in it, the guards at its door; out in the morning; the street cleared: in at a run
#   no      whatever would change the town is refused and changes nothing, the reason given once in a while; what a
#           warden does with their own hands is not; the king's own orders pass; no rising under a king
#   rule    one decision a morning, by itself: not at night, not twice, nothing new while something goes up; everyone
#           to work; in order: a bed, what a town should have (a gate across each road among it), yards for its mouths;
#           the fire raised quietly and only with a day's wood over; a soldier; nothing that would leave the fire short;
#           told at home, written down away
#   plans   what the town does not know how to build it works out by the fire, one plan after another, at the king's
#           word and no warden's; a lost blueprint is still a warden's to give
#   guests  a family off the farms and the town's wish for a festival are answered by the king, not the warden
#   left    the town left to itself: it decides and builds with no warden near
#   look    the king and his guards are drawn as themselves
#   word    spoken to, with E as well: each has words of their own
#   keep    saved and loaded: the count of a town left; an old save; a bad one; the king and his guards after a reload
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town
from sky import QUIET, TOOLS
PARTS = ['away', 'crown', 'court', 'no', 'rule', 'plans', 'guests', 'left', 'look', 'word', 'keep']
want = [a for a in sys.argv[1:] if a in PARTS] or PARTS

# TOLD: what has been said aloud. LOGN(s): how often the chronicle has that line. NOON(), DUSK(): the clock at mid-morning,
# or after dark. OUT(d): a place that far past the edge of the land. HOME(), FAR(): the warden by the fire, or well away
# from the town. RESET(n): a town with no king and n people, nobody hurt, turned, risen or kept free, nothing going up,
# no raid, no newcomer; the store full; the warden at home, mid-morning. ENTHRONE(): the town left for its time: it crowns
# a king (the warden stays away). BUILT(): whatever is going up is finished at once. PLENTY(): the store full.
# RND(v, fn): fn with the dice held. LANE(): the longest clear stretch of the street, [its west end, its height, its length]
HELP = """(() => {
  window.TOLD = []; const s0 = say; say = function (q) { TOLD.push(String(q)); return s0.apply(this, arguments); };
  window.LOGN = s => TOWN.log.reduce((a, e) => a + (e.text === s ? e.n || 1 : 0), 0);
  window.NOON = () => { G.clock = .3; updateSun(); HS.dayP = hDayPhase(); TOWN.report = null; TOWN.repq = []; HVIL.fest = 0; return 1; };
  window.DUSK = () => { G.clock = .8; updateSun(); HS.dayP = hDayPhase(); return G.dn; };
  window.OUT = d => { const A = hClaim(); let x = A.cx; while (hClaimGap(x, A.cy) < d) x += 4; return [x, A.cy]; };
  window.HOME = () => { go(hMid() + 46, HPLAN.fire + 34); return 1; };
  window.FAR = () => { const p = OUT(BALANCE_CONFIG.king.near + 240); go(p[0], p[1]); return hClaimGap(p[0], p[1]); };
  window.PLENTY = () => Object.assign(HS.stock, { wood: 900, stone: 900, food: 900, iron: 300, ember: 60 });
  window.BUILT = () => { for (const k of Object.keys(HS.lots)) if (HS.lots[k].up) hBuilt(k); for (const s of [-1, 1]) if (hGateOf(s).up) hGateDone(s); HS.queue = HS.queue.filter(k => HS.lots[k] && HS.lots[k].up); return 1; };
  window.RND = (v, fn) => { const r0 = Math.random; let i = 0; Math.random = () => Array.isArray(v) ? v[Math.min(i++, v.length - 1)] : v; try { return fn(); } finally { Math.random = r0; } };
  window.LANE = () => { if (window.__lane) return window.__lane; const m = hMid(), h = hTownHalf() - 12; let best = [0, 0, 0];
    for (let y = HPLAN.r0 + 4; y <= HPLAN.r1 + 6; y += 2) { let run = 0; for (let x = Math.round(m - h); x <= m + h; x += 4) { const ok = !hFree(x, y, 5, 0); run = ok ? run + 4 : 0; if (run > best[2]) best = [x - run + 4, y, run]; } }
    return window.__lane = best; };
  window.RESET = n => { const S = HS, B = BALANCE_CONFIG.king; B.on = 1; S.throne = hThroneBlank(); HKING.c = []; HKING.key = ''; HKING.noT = -1e9; HKING.act = 0;
    S.raid = null; HDEF.hand = 0; HDEF.foeT = -9999; hDefTick(); S.nextRaid = 1e12; S.come = 1e12; S.life.next = 1e9; S.fire = Math.max(S.fire, 3); S.fuel = 1; S.hungry = 0; PLENTY();
    S.hearts = hHeartsBlank().hearts; S.hearts.newD = S.day; S.hearts.dawn = S.day; HHEART.gone.length = 0; BALANCE_CONFIG.hearts.dice = 0;
    BUILT(); S.queue = []; if (S.folk.length > n) S.folk.length = n; let k = 0; while (S.folk.length < n && k++ < 40) hFolkCome();
    S.folk.forEach((f, i) => Object.assign(f, { mor: 60, hurt: 0, hurtBy: null, evil: 0, evD: 0, ev: null, riot: 0, reel: 0, hgo: 0, free: 0, draft: 0, day0: 3 + i, in: 0, out: 0 }));
    if (S.jobs) S.jobs.to = 'free'; hAssign(); hDirty(); HOME(); NOON(); for (let i = 0; i < 10; i++) tick(); NOON(); TOLD.length = 0; window.__lane = null;
    return [S.folk.length, S.army.length, S.throne.on]; };
  window.ENTHRONE = () => { FAR(); HS.throne.away = hKingNeed() - 1; tick(); tick(); return HS.throne.on; };
  return 1; })()"""

t = Town()
t.step(30); t.grow()
t.js(QUIET); t.js(TOOLS); t.js(HELP)
t.step(240)   # (a town that has just become what it is makes a feast of it a few seconds in: 53-conquest.js hTierSurge. That is behind it now)
K = t.js("BALANCE_CONFIG.king")
WALK, RULE = K['walk'], K['rule']

if 'away' in want:
    a = t.js("""(() => { const S = HS, B = BALANCE_CONFIG.king, out = {}; RESET(8); const T = S.throne; out.n = S.folk.length + S.army.length; out.need = hKingNeed();
      for (let i = 0; i < 40; i++) tick(); out.home = [T.away, hKingNear()];
      const edge = OUT(B.near - 30); go(edge[0], edge[1]); for (let i = 0; i < 40; i++) tick(); out.edge = [T.away, hKingNear(), Math.round(hClaimGap(edge[0], edge[1]))];
      const gap = FAR(); for (let i = 0; i < 40; i++) tick(); out.far = [T.away, hKingNear(), Math.round(gap)];
      HOME(); tick(); out.back = T.away; FAR();
      T.away = 50; B.on = 0; hKingAway(); out.off = T.away; B.on = 1;
      T.away = 50; const p0 = B.people; B.people = out.n + 1; hKingAway(); out.few = T.away; B.people = p0;
      T.away = 50; const f0 = S.fire; S.fire = 0; hKingAway(); out.cold = T.away; S.fire = f0;
      T.away = 50; const rest = S.folk.splice(1); hKingAway(); out.one = T.away; S.folk.push(...rest);
      T.away = 50; hKingAway(); out.counts = T.away; return out; })()""")
    print('    the count:', json.dumps(a), flush=True)
    t.check('at home, and a little way past the edge of the land, nothing is counted; far off every tick is; home again, it is gone', a['home'] == [0, True] and a['edge'][:2] == [0, True] and a['far'][:2] == [40, False] and a['back'] == 0, a)
    t.check('how long: two minutes for each of the town\'s people, the soldiers counted', a['n'] >= K['people'] and a['need'] == a['n'] * K['mins'] * 3600, [a['n'], a['need']])
    t.check('nothing is counted with the switch off, in a town of too few, by a cold fire, or with one villager left; else one more a tick', [a['off'], a['few'], a['cold'], a['one'], a['counts']] == [0, 0, 0, 0, 51], a)
    b = t.js("""(() => { const S = HS, B = BALANCE_CONFIG.king, out = {}, W = 'The town has begun to ask whether its warden is coming back.'; RESET(8); const T = S.throne, need = hKingNeed(), w0 = LOGN(W);
      FAR(); T.away = Math.floor(need * B.warn) - 3; for (let i = 0; i < 2; i++) tick(); out.before = [T.half, LOGN(W) - w0]; for (let i = 0; i < 30; i++) tick(); out.half = [T.half, LOGN(W) - w0, T.on];
      HOME(); tick(); out.home = [T.half, T.away]; FAR();
      T.away = need - 3; DUSK(); for (let i = 0; i < 10; i++) tick(); out.night = [T.on, T.away >= need, G.dn <= .3];
      NOON(); S.raid = { groups: [] }; hKingAway(); out.raid = T.on; S.raid = null;
      S.hearts.rev = hHeartNow() + 1; hKingAway(); out.rising = [T.on, hRevolt()]; S.hearts.rev = 0;
      HDEF.hand = TOWN.t + 600; hDefTick(); tick(); tick(); out.alarm = [T.on, hVilAlarm()];
      HDEF.hand = 0; hDefTick(); for (let i = 0; i < 3; i++) tick(); out.day = [T.on, hVilAlarm(), T.away]; return out; })()""")
    print('    half way, and the hour:', json.dumps(b), flush=True)
    t.check('half way through, the town says it wonders, once; home again it has stopped wondering', b['before'] == [0, 0] and b['half'] == [1, 1, 0] and b['home'] == [0, 0], b)
    t.check('at the hour nobody is crowned at night, in a raid, in a rising, or while the bell has rung', b['night'] == [0, True, True] and b['raid'] == 0 and b['rising'] == [0, True] and b['alarm'] == [0, True], b)
    t.check('and by day, with the street quiet, somebody is', b['day'] == [1, False, 0], b['day'])

if 'crown' in want:
    a = t.js("""(() => { const S = HS, out = {}; RESET(8); const T = S.throne; S.folk[0].day0 = 9; S.folk[5].day0 = 1; S.folk[2].day0 = 2; S.folk[5].evil = 1;
      const who = S.folk[2], bad = S.folk[5]; out.who = [who.n, who.sk]; out.at = [who.x, who.y]; out.n0 = [S.folk.length, S.army.length]; out.names0 = S.folk.map(f => f.n).concat(S.army.map(q => q.n));
      const W = "While its warden was away, the town crowned " + who.n + " its king. The ruling of it is the king's now.", w0 = LOGN(W);
      out.on = ENTHRONE(); out.T = JSON.parse(JSON.stringify(T)); out.day = hTownDay(); out.n1 = [S.folk.length, S.army.length]; out.still = S.folk.some(f => f.n === who.n); out.badStill = S.folk.some(f => f.n === bad.n);
      out.said = LOGN(W) - w0; out.imp = !S.imp || S.imp.some(e => e.text === W); out.to = S.jobs ? S.jobs.to : 'need'; out.posts = S.sq.map((Q, i) => HARMY.q[i] && HARMY.q[i].n ? Q.o : '-');
      const C = hCourt(); out.court = C.map(f => [f.n, f.sk, f.court, Math.round(Math.hypot(f.x - out.at[0], f.y - out.at[1]))]); out.inFolk = C.some(f => S.folk.includes(f));
      out.used = [T.k[0], ...T.g.map(q => q[0])].map(n => hNamesUsed().has(n)); out.kind = C.map(f => hTradeOf(f));
      const k0 = T.k[0]; T.away = 1e9; for (let i = 0; i < 30; i++) tick(); out.again = [T.k[0] === k0, S.folk.length, hCrown()]; bad.evil = 0; return out; })()""")
    print('    the crowning:', json.dumps(a), flush=True)
    T = a['T']; g = [q[0] for q in T['g']]
    t.check('the one longest in the town is crowned (never one who has turned), by name and look, and is off the roll', a['on'] == 1 and T['k'] == a['who'] and a['n1'] == [a['n0'][0] - 1, a['n0'][1]] and not a['still'] and a['badStill'], [a['who'], T['k'], a['n0'], a['n1']])
    t.check('two guards, with names nobody else has; none of the three is one of the town\'s hands, and their names are taken', len(g) == 2 and g[0] != g[1] and all(n not in a['names0'] for n in g) and not a['inFolk'] and a['used'] == [True, True, True], [g, a['used']])
    t.check('a king and two guards, where the one crowned stood', [q[2] for q in a['court']] == [1, 2, 2] and a['kind'] == ['king', 'guard', 'guard'] and a['court'][0][3] <= 2 and all(q[3] <= 14 for q in a['court'][1:]) and a['court'][0][:2] == a['who'], a['court'])
    t.check('the town is told, once, as news that matters; work goes where it is needed; the squads go to their posts', a['said'] == 1 and a['imp'] and a['to'] == 'need' and all(o in ('post', '-') for o in a['posts']) and 'post' in a['posts'], [a['said'], a['imp'], a['to'], a['posts']])
    t.check('the day is written down, and there is never a second king', T['d'] == a['day'] and T['did'] == a['day'] and a['again'] == [True, a['n1'][0], False], [T, a['again']])

if 'court' in want:
    a = t.js("""(() => { const S = HS; RESET(8); ENTHRONE(); HOME(); NOON(); const C = hCourt(), K = C[0], x0 = K.x, y0 = K.y; let far = 0, mv = 0, places = 0, was = 0, most = 0, inside = 0, off = 0;
      for (let i = 0; i < 4800; i++) { tick(); if (i % 1500 === 0) NOON(); for (const g of C.slice(1)) far = Math.max(far, Math.hypot(g.x - K.x, g.y - K.y)); if (K.mv) mv++; if (K.wt > 0 && !was) places++; was = K.wt > 0; most = Math.max(most, Math.hypot(K.x - x0, K.y - y0)); if (K.in) inside++; if (hClaimGap(K.x, K.y) > 0) off++; }
      return { far: Math.round(far), mv, places, most: Math.round(most), inside, off, acts: C.map(f => f.act) }; })()""")
    print('    his day:', json.dumps(a), flush=True)
    t.check('by day the king walks his town from place to place and stands a while at each, on his own land and out of doors', a['mv'] > 600 and a['places'] >= 2 and a['most'] > 30 and a['inside'] == 0 and a['off'] == 0 and a['acts'] == ['reign', 'ward', 'ward'], a)
    t.check('his guards keep by him, houses and walls close by his way or not', a['far'] <= 30, a['far'])
    b = t.js("""(() => { const S = HS, out = {}, C = hCourt(), K = C[0]; DUSK(); let n = 0; while (n < 6000 && !K.in) { tick(); n++; } for (let i = 0; i < 300; i++) tick();
      const home = hCourtHome(), door = hHomeDoor(home), beds = k => hDef(S.lots[k]).beds | 0;
      out.n = n; out.in = K.in; out.home = [home, S.lots[home].k, K.at === home]; out.most = Object.keys(S.lots).filter(k => S.lots[k].k === 'house' && S.lots[k].lv > 0).every(k => beds(k) <= beds(home));
      out.guards = C.slice(1).map(g => [Math.round(g.x - door[0]), Math.round(g.y - door[1]), g.face, g.mv]); out.about = hCourtAbout().map(f => f.court); out.lamp = C.slice(1).map(g => !!hLanternOn(g));
      HWIN.t = -1e9; const withK = hInsideN(home); K.in = 0; HWIN.t = -1e9; const without = hInsideN(home); K.in = 1; HWIN.t = -1e9; out.count = [withK, without];
      NOON(); for (let i = 0; i < 3; i++) tick(); out.morning = [K.in, Math.round(Math.hypot(K.x - door[0], K.y - door[1]))]; return out; })()""")
    print('    his night:', json.dumps(b), flush=True)
    t.check('at night the king goes into his house, the one with the most beds (the keep, were there one), and is counted in it', b['in'] == 1 and (b['home'][1] == 'house' or b['home'][0] == '0n') and b['home'][2] and b['most'] and b['count'][0] == b['count'][1] + 1, b)
    gs = sorted(b['guards'])
    t.check('his guards stand at either side of its door, facing out, with a light; only they are about to be spoken to', len(gs) == 2 and gs[0][0] < 0 < gs[1][0] and all(abs(q[0]) <= 16 and abs(q[1]) <= 8 and q[3] == 0 for q in gs) and gs[0][2] == -1 and gs[1][2] == 1 and b['about'] == [2, 2] and b['lamp'] == [True, True], b)
    t.check('in the morning he comes out at the door', b['morning'][0] == 0 and b['morning'][1] <= 3, b['morning'])
    c = t.js("""(() => { const S = HS, out = {}, C = hCourt(), K = C[0]; NOON(); const home = hCourtHome(), door = hHomeDoor(home), at = [hMid() + 18, HPLAN.fire + 10];
      C.forEach((f, i) => { f.x = f.px = f.tx = at[0] + (i ? f.side * 9 : 0); f.y = f.py = f.ty = at[1] + (i ? 4 : 0); f.rt = null; }); K.go = 0; K.wt = 1e6; const d0 = Math.hypot(K.x - door[0], K.y - door[1]);
      HDEF.hand = TOWN.t + 6000; hDefTick(); let n = 0; while (n < 4000 && !K.in) { tick(); n++; } out.alarm = [Math.round(d0), n, K.in, hVilAlarm()];
      HDEF.hand = 0; hDefTick(); for (let i = 0; i < 5; i++) tick(); out.clear = [K.in, hVilAlarm()]; return out; })()""")
    print('    the street cleared:', json.dumps(c), flush=True)
    t.check('the street cleared: he goes in at a run, and comes out when it is over', c['alarm'][2] == 1 and c['alarm'][3] and (c['alarm'][0] < 40 or c['alarm'][1] * WALK['pace'] * 1.4 < c['alarm'][0]) and c['clear'] == [0, False], c)
    # (the town's own hall, which he has built where there is none: his house from then on. Its roof alight, he is out of
    #  it at once, by its door, and makes for the next best)
    d = t.js("""(() => { const S = HS, out = {}, C = hCourt(), K = C[0]; NOON(); PLENTY(); out.had = !!S.lots[HKEEP]; if (!S.lots[HKEEP]) { HKING.act = 1; out.put = hKingPut('keep'); HKING.act = 0; } BUILT();
      out.keep = S.lots[HKEEP] ? [S.lots[HKEEP].k, S.lots[HKEEP].lv] : null; out.home = hCourtHome(); DUSK(); let n = 0; while (n < 6000 && !K.in) { tick(); n++; } out.night = [K.in, K.at, n]; HWIN.t = -1e9; out.count = hInsideN(HKEEP);
      const dk = hHomeDoor(HKEEP); S.lots[HKEEP].fire = 1; tick(); out.alight = [K.in, hCourtHome(), Math.round(Math.hypot(K.x - dk[0], K.y - dk[1]))]; S.lots[HKEEP].fire = 0; S.lots[HKEEP].out = 0; S.lots[HKEEP].bucket = 0;
      HDEF.hand = 0; HDEF.foeT = -9999; hDefTick(); NOON(); for (let i = 0; i < 3; i++) tick(); return out; })()""")
    print('    the town\'s hall:', json.dumps(d), flush=True)
    t.check('the town\'s own hall, once it stands (he has it built), is his house: he sleeps there, and is counted there', d['keep'] and d['keep'][1] >= 1 and d['home'] == '0n' and d['night'][:2] == [1, '0n'] and d['count'] >= 1, d)
    t.check('his roof alight, he is out of it at once, by its own door, and his house is the next best', d['alight'][0] == 0 and d['alight'][1] != '0n' and d['alight'][2] <= 3, d['alight'])

if 'no' in want:
    a = t.js("""(() => { const S = HS, out = {}; RESET(8);
      const rise = () => { const H = S.hearts; BALANCE_CONFIG.hearts.dice = 1; for (const f of S.folk) f.mor = 0; H.revD = -99; H.newD = -99; RND(0, () => hRevoltAsk()); const r = hRevolt(); BALANCE_CONFIG.hearts.dice = 0; return r; };
      out.rise0 = rise(); hRevoltEnd(); for (const f of S.folk) { f.riot = 0; f.mor = 60; }
      const spot = hKingSpot('house', 5), up = Object.keys(S.lots).find(k => !hUpgradeWhy(k)); out.could = [!!spot && hFreeWhy('house', spot[0], spot[1], { seed: 5 }) === '', !!up, hTrainWhy('blade')];
      ENTHRONE(); HOME(); NOON(); PLENTY(); const snap = () => JSON.stringify([Object.keys(S.lots).sort().map(k => k + ':' + S.lots[k].lv + ':' + (S.lots[k].up | 0)), S.queue, S.fire, S.army.length, S.folk.map(f => [f.n, f.job || '', f.free | 0]), S.jobs && S.jobs.to, S.sq.map(Q => Q.o)]);
      const s0 = snap(), w0 = LOGN(HKING_WORD), h0 = heard.filter(n => n === 'deny').length;
      out.one = [spot ? hBuildAt('house', spot[0], spot[1], 5) : null, up ? hUpgrade(up) : false, hRaze(Object.keys(S.lots)[0]), hRaiseFire(), hTrain('blade'), hRally(), hOrder(0, 'hold'), hJobNeed()];
      out.all = HKING_NO.filter(n => { const r = globalThis[n](); return !(r === false || r === null); }); out.names = HKING_NO.length; out.same = snap() === s0; out.said = LOGN(HKING_WORD) - w0;
      for (let i = 0; i < 100; i++) tick(); if (up) hUpgrade(up); else hRally(); out.later = LOGN(HKING_WORD) - w0; out.deny = heard.filter(n => n === 'deny').length - h0; out.same2 = snap() === s0;
      S.stock.wood = 50; S.pack.wood = 5; hBank(true); out.bank = [S.stock.wood, S.pack.wood]; PLENTY();
      const RM = S.realm && S.realm.mk; if (RM && Array.isArray(RM.my)) { const o = { k: 's', g: 'wood', n: 5, p: 1, e: -1, id: 'zz' }, n1 = LOGN(HKING_WORD); RM.my.push(o); hRealmTakeBack(o); out.back = [RM.my.includes(o), LOGN(HKING_WORD) - n1]; } else out.back = null;
      out.bell = [!!hBelfry(), hBellHand()]; HDEF.hand = 0; hDefTick();
      HKING.act = 1; out.own = up ? hUpgrade(up) : null; HKING.act = 0; BUILT();
      out.rise1 = rise(); for (const f of S.folk) f.mor = 60; return out; })()""")
    print('    refused:', json.dumps(a), flush=True)
    t.check('before there is a king, there was ground for a house and something to raise: these were the warden\'s to do', a['could'][0] and a['could'][1], a['could'])
    t.check('under a king whatever would change the town is refused: every one of them, and nothing in the town has changed', all(r in (False, None) for r in a['one']) and a['all'] == [] and a['names'] >= 50 and a['same'] and a['same2'], [a['one'], a['all'], a['names']])
    t.check('the reason is given, once for a burst of presses, and again to one who presses on later; with the sound of no', a['said'] == 1 and a['later'] == 2 and a['deny'] >= 2, [a['said'], a['later'], a['deny']])
    t.check('what a warden does with their own hands is theirs still: wood into the store, the bell where there is one', a['bank'] == [55, 0] and (a['bell'][1] is True or not a['bell'][0]), [a['bank'], a['bell']])
    # (the realm's market gives back an offer nobody took, of itself: 23-realm.js hRealmMarketDay)
    t.check('and what the game does of itself is not refused: an offer nobody took comes back from the realm\'s market, with no word said', a['back'] in (None, [False, 0]), a['back'])
    t.check('the king\'s own orders are not refused', a['own'] is True, a['own'])
    t.check('a town with a king does not rise, where the same town without one did', a['rise0'] is True and a['rise1'] is False, [a['rise0'], a['rise1']])

if 'rule' in want:
    a = t.js("""(() => { const S = HS, R = BALANCE_CONFIG.king.rule, out = {}; RESET(8); ENTHRONE(); HOME(); NOON(); PLENTY(); const T = S.throne, day = hTownDay(), up = () => S.queue.filter(k => S.lots[k] && S.lots[k].up).length;
      let more = 0; while (S.folk.length + S.army.length + R.beds <= hBeds() && more++ < 30) hFolkCome(); out.folk = S.folk.length;
      for (const f of S.folk) f.free = 1; const k1 = Object.keys(S.lots).find(k => S.lots[k].lv > 0); S.lots[k1].w = 0; out.short = S.folk.length + S.army.length + R.beds > hBeds();
      for (let i = 0; i < 30; i++) tick(); out.today = [up(), S.folk.filter(f => f.free).length, T.did === day];
      T.did = day - 1; DUSK(); for (let i = 0; i < 5; i++) tick(); out.night = [up(), T.did === day]; NOON();
      HDEF.hand = TOWN.t + 600; hDefTick(); tick(); tick(); out.alarm = [up(), T.did === day]; HDEF.hand = 0; hDefTick();
      for (let i = 0; i < 3; i++) tick(); out.morning = [up(), T.did === day, S.folk.filter(f => f.free).length, Object.keys(S.lots).filter(k => S.lots[k].w !== undefined).length, S.queue.map(k => S.lots[k].k)];
      const q1 = S.queue.slice(); for (let i = 0; i < 30; i++) tick(); out.once = [up(), S.queue.join() === q1.join()];
      T.did = day - 1; out.busy = [hKingRule(), up()]; return out; })()""")
    print('    a morning:', json.dumps(a), flush=True)
    t.check('nothing is decided on the day of the crowning, at night, or while the bell has rung', a['today'] == [0, a['folk'], True] and a['night'] == [0, False] and a['alarm'] == [0, False], a)
    t.check('in the morning, by itself: everyone is put to work, every yard asks for all its hands, and one thing is begun (a bed first, where beds are short)', a['short'] and a['morning'][:4] == [1, True, 0, 0] and a['morning'][4] == ['house'], a['morning'])
    t.check('once a day, and nothing new while something is going up', a['once'] == [1, True] and a['busy'] == ['', 1], [a['once'], a['busy']])
    b = t.js("""(() => { const S = HS, R = BALANCE_CONFIG.king.rule, T = S.throne, out = { seq: [], ok: [] }, n = () => S.folk.length + S.army.length, kinds = [...new Set([...R.want, ...Object.keys(R.per)])];
      const gates = () => [-1, 1].map(s => hGateOf(s)), gateCan = () => [-1, 1].filter(s => { const g = hGateOf(s); return g.lv < 1 && !g.up && !hGateWhy(s); }).length;
      const could = k => k === 'gate' ? gateCan() > 0 : !hLack(HB[k].lv[0].c) && !hKindWhy(k) && (k === 'keep' ? !S.lots[HKEEP] && !hWhyNot(HKEEP, 'keep') : !!hKingSpot(k, 5));
      BUILT(); PLENTY(); out.gate0 = [gates().map(g => g.lv), gateCan()];
      for (let i = 0; i < 60; i++) { BUILT(); PLENTY(); const short = n() + R.beds > hBeds(), f0 = S.fire, a0 = S.army.length, l0 = Object.keys(S.lots).length; T.did = 0; const d = hKingRule(); out.seq.push(d);
        const up = S.queue.map(k => S.lots[k]).filter(L => L && L.up), gu = gates().filter(g => g.up), one = up.length === 1 && !gu.length, none = !up.length && !gu.length;
        const fits = d === 'beds' ? short && one && up[0].k === 'house' : d === 'gate' ? !up.length && gu.length === 1 && gu[0].lv === 0 && gu[0].up === 1 : kinds.includes(d) ? one && up[0].k === d && up[0].lv === 0 && Object.keys(S.lots).length === l0 + 1
          : d === 'fire' ? S.fire === f0 + 1 && none : d === 'train' ? S.army.length === a0 + 1 && none : d === 'raise' ? Object.keys(S.lots).length === l0 && (one ? up[0].lv > 0 : !up.length && gu.length === 1 && gu[0].lv > 0) : d === '' && none;
        out.ok.push(!!fits); if (i === 0) out.first = [short, d];
        if (d === 'raise' || d === '' || d === 'train') { out.at = { beds: n() + R.beds <= hBeds(), want: R.want.filter(k => !hKingCount(k) && could(k)), per: Object.keys(R.per).filter(k => hKingCount(k) * R.per[k] < n() && could(k)), fire: hFireWhy(), army: [S.army.length, Math.min(hArmyCap(), Math.floor(n() * R.army))] }; break; } }
      BUILT(); out.have = kinds.map(k => k === 'gate' ? 'gate:' + gates().map(g => g.lv).join('/') : k + ':' + hKingCount(k)); out.gate1 = gates().map(g => g.lv); out.people = n(); out.beds = hBeds(); out.fire = S.fire;
      out.told = TOWN.log.filter(e => e.text.indexOf("By the king's order") === 0).map(e => e.text).slice(0, 4); out.work = [S.folk.filter(f => f.job).length, S.folk.length]; return out; })()""")
    print('    what he decided, morning after morning:', json.dumps(b), flush=True)
    seq = b['seq']; firsts = []
    for d in seq:
        if d in ('fire', 'train', 'raise', ''):
            break
        if d in RULE['want'] and d not in firsts:
            firsts.append(d)
    t.check('each decision is what it says: a home begun or raised, a new building of that kind, the fire a step greater, one more soldier, a standing thing raised', all(b['ok']) and len(seq) >= 4, [seq, b['ok']])
    t.check('beds first where they are short; then what a town should have, in the order of the list', (b['first'][1] == 'beds') == b['first'][0] and len(firsts) >= 3 and firsts == [k for k in RULE['want'] if k in firsts], [b['first'], firsts])
    t.check('nothing is raised for its own sake while there is a bed, a building or a yard still wanting that could be had', 'at' in b and b['at']['beds'] and b['at']['want'] == [] and b['at']['per'] == [], b.get('at'))
    g0, can = b['gate0']
    t.check('a gate is laid out across each road that has none, where one can be (the walls come with the first)', seq.count('gate') == can and sum(1 for lv in b['gate1'] if lv >= 1) == sum(1 for lv in g0 if lv >= 1) + can, [b['gate0'], b['gate1'], seq.count('gate')])
    t.check('his orders are in the chronicle, and the town\'s people are at work in the yards he gave them', len(b['told']) >= 3 and b['work'][0] >= b['work'][1] - 3 and b['work'][0] >= 3, [b['told'], b['work']])
    c = t.js("""(() => { const S = HS, R = BALANCE_CONFIG.king.rule, T = S.throne, out = {}; BUILT(); PLENTY();
      const f0 = S.fire, ui = UI.open, fl = G.flash, bn = G.banner, sp0 = hWoodSpare; S.fire = 1; G.banner = null; G.flash = 0; UI.open = 'town'; const N = HFIRE[2], day = (1 + .5 * 2) * 4 * hFuelK(); out.thin = [N.c[0] | 0, +day.toFixed(1), hFireWhy()];
      HKING.act = 1; hWoodSpare = () => (N.c[0] | 0) + day - 1; out.no = [hKingFire(), S.fire]; hWoodSpare = () => (N.c[0] | 0) + day + 1; out.yes = [hKingFire(), S.fire, UI.open, !!G.banner, G.flash]; HKING.act = 0; hWoodSpare = sp0;
      out.said = TOWN.log.filter(e => e.text.indexOf("By the king's order the fire is raised") === 0).length; S.fire = f0; UI.open = ui; G.flash = fl; G.banner = bn; PLENTY();
      const a0 = R.army; R.army = 1; out.room = [S.army.length, hArmyCap(), R.arms.map(c => hTrainWhy(c))]; const n0 = [S.folk.length, S.army.length]; let d = ''; for (let i = 0; i < 4; i++) { BUILT(); PLENTY(); T.did = 0; d = hKingRule(); if (d === 'train' || d === '' || d === 'raise') break; }
      out.train = [d, S.folk.length - n0[0], S.army.length - n0[1]]; R.army = a0; BUILT(); PLENTY();
      let k = 0; while (S.folk.length + S.army.length + R.beds <= hBeds() && k++ < 30) hFolkCome(); const cost = HB.house.lv[0].c; hWoodSpare = () => (cost[0] | 0) - 1;
      out.lean = [S.folk.length + S.army.length + R.beds > hBeds(), cost[0] | 0, hLack(cost) || '']; const w1 = S.stock.wood; T.did = 0; const d2 = hKingRule(); out.spared = [d2, w1 - S.stock.wood]; hWoodSpare = sp0; BUILT();
      PLENTY(); T.did = 0; out.then = hKingRule(); BUILT();
      TOWN.feed.length = 0; FAR(); PLENTY(); T.did = 0; const l0 = TOWN.log.length, d3 = hKingRule(); out.away = [d3, TOWN.feed.filter(f => f.text.indexOf("By the king's order") === 0).length, TOWN.log.filter(e => e.text.indexOf("By the king's order") === 0).length > 0]; BUILT();
      HOME(); PLENTY(); TOWN.feed.length = 0; T.did = 0; const d4 = hKingRule(); out.near = [d4, TOWN.feed.filter(f => f.text.indexOf("By the king's order") === 0).length]; BUILT(); return out; })()""")
    print('    the fire, a soldier, and the fire\'s wood:', json.dumps(c), flush=True)
    t.check('the fire is not raised while it would leave less than a day of the greater fire\'s wood over, and is once it would not', c['thin'][2] == '' and c['no'] == [False, 1] and c['yes'][:2] == [True, 2], [c['thin'], c['no'], c['yes']])
    t.check('raised by the king it is quiet: what the warden has open stays open, no banner, no flash; it is written down', c['yes'][2:] == ['town', False, 0] and c['said'] >= 1, [c['yes'], c['said']])
    t.check('a soldier is trained while the army is under its share of the people and the yard has room', c['train'] == ['train', -1, 1] if c['room'][0] < c['room'][1] and '' in c['room'][2] else c['train'][0] != 'train', [c['room'], c['train']])
    t.check('a home that could be paid for is not begun with the wood the fire needs till morning, nor is more wood spent than can be spared; with wood to spare it is', c['lean'][0] and c['lean'][2] == '' and c['spared'][0] != 'beds' and 0 <= c['spared'][1] < c['lean'][1] and c['then'] == 'beds', [c['lean'], c['spared'], c['then']])
    t.check('away, the warden finds his orders in the chronicle only; at home they are told as the town\'s news', c['away'][0] != '' and c['away'][1] == 0 and c['away'][2] and (c['near'][1] >= 1 or c['near'][0] in ('', 'train')), [c['away'], c['near']])

    # (a town with ground for nothing, and short of nearly everything: how often it is searched from end to end in the one
    # tick. Then the ground is there again)
    d = t.js("""(() => { const S = HS, R = BALANCE_CONFIG.king.rule, T = S.throne, out = {}, lots = S.lots, f0 = { hSpotWhy, hWhyNot, hGateWhy, hFireWhy, hTrainWhy, hUpgradeWhy }; BUILT(); PLENTY(); HOME(); NOON();
      S.lots = {}; for (const k in lots) if (['house', 'store', 'barracks'].includes(lots[k].k)) S.lots[k] = lots[k]; hBlocksBuild(); hAssign();
      let k = 0; while (S.folk.length + S.army.length + R.beds > hBeds() && S.folk.length > 3 && k++ < 30) S.folk.pop(); out.short = S.folk.length + S.army.length + R.beds > hBeds();
      let asked = 0; for (const n of ['hWhyNot', 'hGateWhy', 'hFireWhy', 'hTrainWhy', 'hUpgradeWhy']) globalThis[n] = () => 'x'; hSpotWhy = () => { asked++; return 'x'; };
      hKingSpot('well', 5); const one = asked; out.kinds = R.want.filter(q => q !== 'gate' && q !== 'keep' && !hKingCount(q) && !hKindWhy(q)).length;
      const run = () => { asked = 0; T.did = 0; const d = hKingRule(); return [d, +(asked / one).toFixed(1)]; }; out.none = run(); out.again = run();
      hSpotWhy = f0.hSpotWhy; T.did = 0; out.room = hKingRule(); out.up = S.queue.map(q => S.lots[q].k); BUILT();
      for (const n in f0) globalThis[n] = f0[n]; S.lots = lots; S.queue = []; hBlocksBuild(); hAssign(); hDirty(); PLENTY(); return out; })()""")
    print('    no ground for anything:', json.dumps(d), flush=True)
    t.check('with ground for nothing, the town is searched for the smaller of what it lacks and not again for each of the rest; and afresh the next morning', d['kinds'] >= 8 and d['none'][0] == '' and 1 <= d['none'][1] <= 4 and d['again'] == d['none'] and d['room'] in RULE['want'] and d['up'] == [d['room']], d)

if 'plans' in want:
    # (the helpers have every plan known. Here the town knows what a new town knows, and what its deeds have taught it)
    a = t.js("""(() => { const S = HS, R = BALANCE_CONFIG.king.rule, out = {}; RESET(8); ENTHRONE(); HOME(); NOON(); PLENTY(); BUILT(); const T = S.throne, all0 = HCRAFTS.all, c0 = JSON.stringify(S.craft), bag = S.witch && S.witch.bag, b0 = bag ? bag.blueprint | 0 : 0;
      HCRAFTS.all = false; S.craft = { known: {}, did: {}, prog: {}, study: '', at: worldDays() }; hCraftWatch(true);
      const next = () => { for (const k of R.want) { const key = hCraftKey(k); if (HCRAFT[key] && !S.craft.known[key] && hCraftFire(key) <= S.fire + 1) return key; } return ''; };
      const e1 = next(), w0 = LOGN(HKING_WORD); out.unknown = Object.keys(HCRAFT).filter(k => !S.craft.known[k]).length;
      out.mine = [hCraftStudy(e1), S.craft.study, LOGN(HKING_WORD) - w0];
      T.did = 0; const d1 = hKingRule(); out.first = [e1, S.craft.study, d1]; BUILT(); G.banner = null;
      S.craft.prog[e1] = .9999; S.craft.at = Math.max(1e-6, worldDays() - .01); hCraftWatch(); out.learned =[!!S.craft.known[e1], S.craft.study, G.banner === null, TOWN.log.some(e => e.text.indexOf('By the fire, night after night') === 0)];
      const e2 = next(); T.did = 0; hKingRule(); out.second = [e2, S.craft.study]; BUILT();
      const e3 = Object.keys(HCRAFT).find(k => !S.craft.known[k] && k !== S.craft.study), w1 = LOGN(HKING_WORD); if (bag && e3) { bag.blueprint = 1; out.gift = [hCraftUse(e3), !!S.craft.known[e3], bag.blueprint | 0, LOGN(HKING_WORD) - w1]; bag.blueprint = b0; } else out.gift = null;
      HCRAFTS.all = all0; S.craft = JSON.parse(c0); G.banner = null; return out; })()""")
    print('    plans:', json.dumps(a), flush=True)
    t.check('there are plans the town does not know; setting it to work one out is not a warden\'s to do any more', a['unknown'] >= 3 and a['first'][0] != '' and a['mine'] == [False, '', 1], [a['unknown'], a['mine']])
    t.check('in the morning the king sets the town to work out the first thing on his list that it does not know how to build', a['first'][1] == a['first'][0], a['first'])
    t.check('worked out, it is known and written in the chronicle, with no banner; the next morning the town is at the next', a['learned'] == [True, '', True, True] and a['second'][1] == a['second'][0] and a['second'][0] != a['first'][0], [a['learned'], a['second']])
    t.check('a lost blueprint is still a warden\'s to give: the town knows that plan at once, and nothing is refused', a['gift'] is None or a['gift'] == [True, True, 0, 0], a['gift'])

if 'guests' in want:
    # (three of the town and six soldiers: one is crowned, and there are beds to spare for whoever comes)
    a = t.js("""(() => { const S = HS, out = {}; RESET(3); ENTHRONE(); HOME(); NOON(); PLENTY(); BUILT(); const sp0 = hWoodSpare;
      const come = k => { hEvStart(k); let n = 0; while (n < 6000 && S.life.ev && !S.life.ev.told) { tick(); n++; if (n % 600 === 0) { G.clock = .3; updateSun(); } } return n; };
      const wait = n => { for (let i = 0; i < n; i++) tick(); };
      out.beds = [S.folk.length + S.army.length, hBeds()]; const n0 = S.folk.length, w0 = LOGN(HKING_WORD);
      out.came = come('refugees'); const ev = S.life.ev; out.ev = ev ? [ev.k, ev.n, ev.told] : null; const take = ev ? Math.min(ev.n, Math.max(0, hBeds() - S.folk.length - S.army.length)) : 0;
      out.mine = ev ? [hEvTakeIn(take), S.folk.length - n0, !!S.life.ev, LOGN(HKING_WORD) - w0] : null;
      wait(130); out.took = [take, S.folk.length - n0, !!S.life.ev, TOWN.log.some(e => e.text.indexOf(': the king took them in') > 0), TOWN.log.some(e => e.text.indexOf(': you took them in') > 0)];
      PLENTY(); HVIL.fest = 0; out.came2 = come('festival'); hWoodSpare = () => 0; wait(130); out.lean = [!!S.life.ev, HVIL.fest > 0];
      hWoodSpare = sp0; wait(130); out.held = [!!S.life.ev, HVIL.fest > 0];
      HVIL.fest = 0; S.life.ev = null; hEvClear(); S.life.next = 1e9; return out; })()""")
    print('    who waits in the street:', json.dumps(a), flush=True)
    t.check('a family off the farms waits for an answer; it is not a warden\'s to give any more', a['ev'] and a['ev'][0] == 'refugees' and a['ev'][2] == 1 and a['took'][0] >= 1 and a['mine'] == [False, 0, True, 1], [a['beds'], a['ev'], a['mine']])
    t.check('the king gives it: as many are taken in as there are beds for, and it is said to be his doing', a['took'][1] == a['took'][0] and a['took'][2:] == [False, True, False], a['took'])
    t.check('the town has its festival from him when the store can bear one, and not out of the wood the fire needs', a['lean'] == [True, False] and a['held'] == [False, True], [a['lean'], a['held']])

if 'left' in want:
    # (what was decided: a building begun or raised, or a gate laid out across a road)
    a = t.js("""(() => { const S = HS, out = {}; RESET(8); ENTHRONE(); PLENTY(); const T = S.throne, lv = k => (S.lots[k].lv | 0), gl = () => [-1, 1].map(s => hGateOf(s).lv), gu = () => [-1, 1].filter(s => hGateOf(s).up).length; T.did = hTownDay() - 1; NOON(); for (let i = 0; i < 3; i++) tick();
      const q = S.queue.slice(), g0 = gl(); out.begun = q.map(k => [k, S.lots[k].k, lv(k)]); out.gate = [g0, gu()]; out.near = hKingNear(); let n = 0; while (n < 30000 && (S.queue.length || gu())) { tick(); n++; if (n % 1500 === 0) { NOON(); T.did = hTownDay(); } }
      out.ticks = n; out.left = S.queue.length + gu(); out.done = q.map(k => [k, S.lots[k] ? S.lots[k].k : null, S.lots[k] ? lv(k) : -1]); out.gate1 = gl(); out.still = hKingNear(); return out; })()""")
    print('    left to itself:', json.dumps(a), flush=True)
    t.check('with no warden near, the town decides in the morning and builds what was decided', len(a['begun']) + a['gate'][1] == 1 and not a['near'] and not a['still'] and a['left'] == 0 and (a['done'][0][2] == a['begun'][0][2] + 1 if a['begun'] else sum(a['gate1']) == sum(a['gate'][0]) + 1), a)

if 'look' in want:
    t.js("(() => { RESET(8); ENTHRONE(); HOME(); NOON(); for (let i = 0; i < 20; i++) tick(); const [x0, y0] = LANE(), C = hCourt(), K = C[0]; C.forEach((f, i) => { f.x = f.px = f.tx = x0 + 150 + (i ? f.side * 22 : 0); f.y = f.py = f.ty = y0; f.rt = null; f.mv = 0; f.face = 1; }); K.go = 0; K.wt = 1e6; go(x0 + 150, y0 + 34); return 1; })()")
    # (someone's picture is kept by their name while they stand as they stood: 5-folk.js hFolkDraw. Under another name it is drawn afresh)
    px = t.js("""(() => STILL(shot => { const C = hCourt(), K = C[0], g = C[1], kn = K.n, gn = g.n, A = shot(); K.court = 0; K.n = kn + '_'; const B1 = shot(); K.court = 1; K.n = kn; g.court = 0; g.n = gn + '_'; const B2 = shot(); g.court = 2; g.n = gn; const A2 = shot();
      return { king: BOX(A, B1, K.x, K.y), guard: BOX(A, B2, g.x, g.y), same: BOX(A, A2, K.x, K.y) + BOX(A, A2, g.x, g.y), other: BOX(A, B1, g.x, g.y) }; }))()""")
    print('    how far each is from one of the town drawn in their place:', json.dumps(px), flush=True)
    t.check('the king and a guard are drawn as themselves, not as one of the town\'s people', px['same'] == 0 and px['other'] == 0 and px['king'] > 1500 and px['guard'] > 1500, px)
    t.step(2); t.shot('throne_court.png')
    t.js("(() => { const C = hCourt(), K = C[0]; K.wt = 0; DUSK(); let n = 0; while (n < 6000 && !K.in) { tick(); n++; } for (let i = 0; i < 200; i++) tick(); const d = hHomeDoor(hCourtHome()); go(d[0] + 30, d[1] + 40); return n; })()")
    t.step(2); t.shot('throne_night.png')
    t.js("NOON()")

if 'word' in want:
    a = t.js("""(() => { const S = HS, out = {}; RESET(8); ENTHRONE(); HOME(); NOON(); for (let i = 0; i < 5; i++) tick(); const [x0, y0] = LANE(), C = hCourt(), K = C[0], g = C[1];
      const bare = x => [-28, 0, 28].every(d => { go(x + d, y0 + 2); hNearScan(); return !HWD.near || /^talk to/.test(HWD.near.label); }), bx = [150, 120, 180, 90, 210, 60, 240, 270, 300, 330].map(d => x0 + d).find(bare) || x0 + 150;
      C.forEach((f, i) => { f.x = f.px = f.tx = bx + (i ? f.side * 22 : 0); f.y = f.py = f.ty = y0; f.rt = null; f.mv = 0; }); K.go = 0; K.wt = 1e6;
      for (const f of S.folk) if (Math.hypot(f.x - K.x, f.y - K.y) < 60) { f.x = f.px = x0 + 20; f.tx = f.x; }
      TOLD.length = 0; hCourtTalk(K); hCourtTalk(g); out.told = TOLD.slice(); out.names = [K.n, g.n]; out.king = HCOURT_SAY.king; out.guard = HCOURT_SAY.guard;
      go(K.x + 3, K.y + 2); hNearScan(); out.near = HWD.near ? HWD.near.label : null; TOLD.length = 0; keys.KeyE = true; pressed.KeyE = true; tick(); pressed.KeyE = false; tick(); tick(); keys.KeyE = false; tick(); tick(); out.e = TOLD.slice();
      go(g.x - 3, g.y + 2); hNearScan(); out.nearG = HWD.near ? HWD.near.label : null;
      TOLD.length = 0; for (let i = 0; i < 8; i++) hCourtTalk(K); out.turns = new Set(TOLD).size;
      HDEF.hand = TOWN.t + 600; hDefTick(); TOLD.length = 0; hCourtTalk(K); out.alarm = TOLD.slice(); HDEF.hand = 0; hDefTick(); HOME(); return out; })()""")
    print('    their words:', json.dumps(a), flush=True)
    kn, gn = a['names']
    t.check('the king answers as the king, a guard as a guard, each by name', len(a['told']) == 2 and a['told'][0].startswith('King ' + kn + ': ') and a['told'][0][len('King ' + kn + ': '):] in a['king'] and a['told'][1].startswith(gn + ': ') and a['told'][1][len(gn + ': '):] in a['guard'], a['told'])
    t.check('beside them, E speaks to whoever is nearest: the king, or the guard', a['near'] == 'talk to ' + kn and len(a['e']) == 1 and a['e'][0].startswith('King ' + kn + ': ') and a['nearG'] == 'talk to ' + gn, [a['near'], a['e'], a['nearG']])
    t.check('he has more than one thing to say; and with the street cleared, one', a['turns'] >= 3 and a['alarm'] == ['King ' + kn + ': Not now, warden.'], [a['turns'], a['alarm']])

if 'keep' in want:
    a = t.js("""(() => { const S = HS, out = {}, X = {}; RESET(8); FAR(); S.throne.away = 5000; S.throne.half = 1; const d = hearthSave(); out.save0 = [d.throne, d.kingT]; hThroneLoad(X, JSON.parse(JSON.stringify(d))); out.load0 = X.throne;
      hThroneLoad(X, {}); out.old = X.throne; hThroneLoad(X, { throne: { on: 1, k: 'x' }, kingT: 'q' }); out.bad = X.throne;
      hThroneLoad(X, { throne: { on: 1, k: ['Annabelinda-the-long', 9999], g: [['Bo', 22], 7, ['Cy', 23], ['Di', 24]], d: -4 } }); out.odd = X.throne;
      S.throne.away = 0; S.throne.half = 0; ENTHRONE(); HOME(); NOON(); for (let i = 0; i < 5; i++) tick(); const T = S.throne, e = hearthSave(); out.save1 = [e.throne, e.kingT]; out.T = JSON.parse(JSON.stringify(T));
      out.court = hCourt().map(f => [f.n, f.sk, f.court]); out.folk = S.folk.map(f => f.n).sort(); return out; })()""")
    print('    as it is saved:', json.dumps(a), flush=True)
    blank = {'on': 0, 'k': None, 'g': [], 'd': 0, 'did': 0, 'half': 0, 'away': 0}
    t.check('a town left to itself keeps its count, to the second, and that it has wondered', a['save0'] == [{'on': 0, 'half': 1}, 83] and a['load0'] == dict(blank, half=1, away=4980), [a['save0'], a['load0']])
    t.check('a town saved before any of this has no king and no count; nor has one whose record is nonsense', a['old'] == blank and a['bad'] == blank, [a['old'], a['bad']])
    t.check('a record that is partly wrong is read as far as it is right', a['odd'] == dict(blank, on=1, k=['Annabelinda-', 20], g=[['Bo', 22], ['Cy', 23]], d=1), a['odd'])
    T = a['T']
    t.check('a king is saved with the town: who, his guards, the day', a['save1'] == [{'on': 1, 'k': T['k'], 'g': T['g'], 'd': T['d'], 'did': T['did'], 'half': 0}, 0], a['save1'])
    t.pg.wait_for_timeout(800); t.reload(); t.step(3)
    t.js(TOOLS); t.js(HELP)
    b = t.js("""(() => { const S = HS, T = S.throne, out = {}; out.T = JSON.parse(JSON.stringify(T)); out.court = hCourt().map(f => [f.n, f.sk, f.court]); out.folk = S.folk.map(f => f.n).sort(); out.on = BALANCE_CONFIG.king.on;
      const up = Object.keys(S.lots).find(k => S.lots[k].lv > 0), w0 = LOGN(HKING_WORD); out.no = [hUpgrade(up), hRally(), LOGN(HKING_WORD) - w0]; for (let i = 0; i < 120; i++) tick(); out.walks = hCourt().map(f => [f.act, f.in | 0]); out.still = S.throne.on; return out; })()""")
    print('    after the game was shut and opened again:', json.dumps(b), flush=True)
    t.check('shut and opened again, the town is still the king\'s: the same king, the same guards, the same people (he is not one of them)', b['T']['on'] == 1 and b['T']['k'] == T['k'] and b['T']['g'] == T['g'] and b['T']['d'] == T['d'] and b['court'] == a['court'] and set(a['folk']) <= set(b['folk']) and T['k'][0] not in b['folk'], [b['T'], b['court'], a['folk'], b['folk']])
    t.check('and it is still his to rule: what is asked of it is refused, and he walks it with his guards', b['no'][0] is False and b['no'][1] is False and b['no'][2] == 1 and [q[0] for q in b['walks']] == ['reign', 'ward', 'ward'] and b['still'] == 1, [b['no'], b['walks']])

t.done()
