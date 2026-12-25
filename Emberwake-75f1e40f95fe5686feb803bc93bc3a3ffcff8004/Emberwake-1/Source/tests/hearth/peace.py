# Peace that lasts, and lords that fall (brief 9.6: game/16-hearth/89-peace.js, with its lines in 63-director.js
# hRaidAfter, hLordDown and hTruceTick, and 7-raids.js hRaidPlan, hRaidHorn and hEnvoy; BALANCE_CONFIG.envoy again, eve,
# lord, heart and yield). Checked here:
# - a truce runs out where you can see it: the evening before, one line ("Ilse's peace ends at dawn."); while it holds
#   the war table says "at peace until day N", with no TERMS for them; at dawn it has run its course and TERMS is back:
#   clicked, ASK FOR TERMS sends your rider, and their answer comes;
# - a rival whose truce has ended, beaten twice more (envoy.again: once is not enough), sends a rider offering peace
#   again, and it is taken with a click;
# - a lord carried off the field: what it costs their hall is in that same line ("It costs Cinderfall: strength 8 to
#   7, and their next band comes smaller."), the war table's muster of them is the smaller, and in that rival's next
#   raid the horn's count and the raid's card say how many fewer came; the band after that is whole again;
# - carried off three times, the lord loses heart (said in the line): their next rider offers more, a long peace or
#   tribute side by side, and the long peace (a click) is longer than a peace rider's, with its cart of iron;
# - a rival whose lord lies abed and whose strength is spent: their steward offers the hall, and the question holds the
#   day; LET THEM KEEP IT (a click), and nothing more is asked for that time abed; the next time their lord is carried
#   off, TAKE THE HALL (a click), and the hall is yours;
# - what the rivals remember of all this is kept with the town, and an older save without it loads with nothing owed;
# - a rider's offer waits for an answer under a raid: a band on the road, a rider ahead of it, and the game's own frames
#   run on: not a tick passes and the band stands where it was (nothing is written to say why: kept plain, 63-calm.js),
#   until the offer is answered (a click), and the day goes on.
# Scripted: the raids are started and ended by the test (hRaidStart; their men fall or turn back as told), a lord is
# struck down where they stand (as captain.py does), and the day and the clock are set where each check needs them. The
# rest is the game's: the riders, their cards and when they come, every line, the bands' sizes, the truces' ends.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

# (the town kept quiet: no wild things, no wanderers, no places waking, no twists in a raid, and no shadow rift tearing
# open: in the worlds that have ground for one it opened while the band of the last part marched through the night, and
# its banner and then the morning's card had the screen before the rider's question, which waited behind them longer
# than the look at it. SAID: every line the town is
# told. CLEAR: no raid, card or banner. CALM: nobody at peace, cowed, abed or owed anything. ASK: the card up, in words.
# RAID: a straight assault by rival ri, brought to the gate. LORD: whoever leads it. DOWN: they are struck down, and the
# lines it brought. FINISH: the rest of the band falls or turns back, beaten but not crushed; the raid's card, in words.
# BEATEN: a raid of theirs beaten so)
SETUP = r"""(() => {
  window.hSitesTick = () => {}; window.hWayTick = () => {}; window.hWildTick = () => {}; window.hTwistPick = () => {}; window.hRiftTick = () => {};
  HS.come = 1e9; HBESTS.t = 1e9; HSITE.ambT = 1e9; HU.cmd.inv = 1e9; for (const u of HU.list) if (u.team !== 0) u.gone = true;
  window.SAID = []; if (!window.__hs) { window.__hs = hSay; window.hSay = function (s) { SAID.push(String(s)); return __hs.apply(this, arguments); }; }
  window.LUCK = (v, f) => { const r = Math.random; Math.random = () => v; try { return f(); } finally { Math.random = r; } };
  window.UNTIL = most => { let n = 0; while (!TOWN.ask && n < (most || 600)) { tick(); n++; } return n; };
  window.CLEAR = () => { G.bannerQ.length = 0; G.banner = null; const S = HS; if (S.raid) { for (const u of HU.list) if (u.team >= 3) u.gone = true; S.raid = null; } S.nextRaid = 1e9; TOWN.ask = null; TOWN.report = null; TOWN.repq = []; };
  window.CALM = () => { CLEAR(); HS.rivals.forEach((r, i) => { r.truce = 0; delete HU.truce[3 + i]; r.cd = 0; r.cowed = 0; r.owe = null; r.asked = 0; r.termsT = 0; r.down = 0; r.capDown = 0; }); const T = hTies(); T.meek = []; T.debt = []; T.owed = {}; T.sack = {}; };
  window.ASK = () => { const A = TOWN.ask; return A && { title: A.title, lines: A.lines.map(l => Array.isArray(l) ? l[0] : l), opts: A.opts.map(o => [o[0], !!o[2], o[4] || 'btn:' + o[0]]), cols: (A.cols || []).map(q => [q.title, q.text, q.btn, q.tag]), hold: !!A.hold, speed: hearthSpeed() }; };
  window.RAID = ri => { CLEAR(); const S = HS; S.rivals[ri].cd = 0; const R = hRaidStart('assault', ri); if (!R) return null; S.nextRaid = 1e9;
    for (const g of R.groups) { g.wait = 0; g.x = hGateX(g.side) + g.side * 300; g.y = 184; g.pi = g.pts.length; } for (let i = 0; i < 40 && R.st !== 'on'; i++) tick(); return R; };
  window.LORD = () => { const R = HS.raid; return R && R.units.find(u => u.cap && hAlive(u)); };
  window.DOWN = () => { const cap = LORD(), n = SAID.length; if (!cap) return null; cap.hp = 0; hFell(cap, HU.cmd); return SAID.slice(n); };
  window.FINISH = () => { const R = HS.raid; if (!R) return null; for (const u of R.units) if (hAlive(u)) u.gone = true; for (const g of R.groups) g.st = 'out'; R.st = 'on'; R.dead = Math.max(R.dead, Math.ceil(R.n0 * .5));
    for (const u of HU.list) if (u.team >= 3) u.gone = true; TOWN.report = null; TOWN.repq = []; hRaidEnd(R); const Rp = TOWN.report, lines = Rp ? Rp.lines.map(l => Array.isArray(l) ? l[0] : l) : [];
    TOWN.report = null; TOWN.repq = []; G.banner = null; G.bannerQ.length = 0; return { title: Rp && Rp.title, lines, n0: R.n0, thin: R.thin }; };
  window.BEATEN = ri => { const R = RAID(ri); if (!R) return null; const c = FINISH(), rv = HS.rivals[ri]; return { beat: rv.beat, owe: rv.owe, pb: hTies().pb[ri] | 0, title: c.title }; };
  return 1; })()"""
# (every string a frame draws: pausing.py)
DRAWN = """(() => { const _d = drawText, out = []; window.drawText = function (c, s) { out.push(String(s)); return _d.apply(this, arguments); }; try { render(1); } finally { window.drawText = _d; } return out; })()"""
# (real frames of the game's own loop, 60 a second for ms, the browser's own frames stopped: pausing.py): [ticks gone by, the clock's move]
FRAMES = """(ms => { let now = (window.FT = (window.FT || 1e6) + 1e5); lastT = now; acc = 1e-6; G.tscale = 1; G.slowT = 0; G.hitstop = 0; G.manual = false;
  const h0 = HU.t, c0 = G.clock, n = Math.round(ms * .06); try { for (let i = 0; i < n; i++) { now += 1000 / 60; frameStep(now); } } finally { G.manual = true; }
  return [HU.t - h0, +(G.clock - c0).toFixed(6)]; })"""

t = Town()
t.grow(); t.step(300)
t.js("(() => { for (const a of HS.army) a.tr = 0; HS.nextRaid = 1e9; HS.day = Math.max(HS.day, 6); G.says = []; G.sayCur = null; closeUI(); return 1; })()")
t.js(SETUP)
t.pg.mouse.move(1180, 620)   # (the pointer off the bar at the top, whose card it would open over the pictures)
K = t.js("BALANCE_CONFIG.envoy")
t.check('the numbers are in BALANCE_CONFIG.envoy: again after %s beatings, the evening at %s, a lord\'s cost, heart after %s, a hall yielded at strength %s or less' % (K['again'], K['eve'], K['heart']['downs'], K['yield']['str']),
        K['again'] == 2 and 0 < K['eve'] < 1 and K['lord']['str'] > 0 and 0 < K['lord']['band'] < 1 and K['heart']['downs'] == 3 and K['heart']['days'] > K['peace']['days'] and K['yield']['str'] >= 1, K)


def closeCards():
    """a card the town put up (THIS WORLD at its first dawn, the MORNING's), closed as a player closes it: a click on its x"""
    n = 0
    while n < 4 and t.js("!!TOWN.report && !TOWN.ask") and t.press('close card'):
        n += 1
    return n


def warTable():
    t.key('m'); t.step(2); t.key('Tab'); t.step(1); t.js("render(1); render(1)")
    return t.js("UI.open")


# ---------------- a truce runs out where you can see it ----------------
B0 = t.js("""(() => { CALM(); const S = HS, rv = S.rivals[1], D = BALANCE_CONFIG.calendar.dawn; Object.assign(S.stock, { food: 400, wood: 400, iron: 120 }); hTruce(rv, 3); const end = rv.truce;
  S.day = end - 1; G.clock = (D + .5) % 1; S.dayP = undefined; SAID.length = 0; for (let i = 0; i < 5; i++) tick(); const early = SAID.filter(s => s.endsWith("'s peace ends at dawn.")).length;
  G.clock = (D + BALANCE_CONFIG.envoy.eve + .01) % 1; S.dayP = undefined; for (let i = 0; i < 5; i++) tick(); const eve = SAID.filter(s => s === rv.n + "'s peace ends at dawn.").length;
  for (let i = 0; i < 600; i++) tick(); const again = SAID.filter(s => s.endsWith("'s peace ends at dawn.")).length;
  return { n: rv.n, hold: rv.hold, end, day: hTownDay(), early, eve, again, truce: rv.truce }; })()""")
t.check("the evening before a truce ends, one line says so: \"%s's peace ends at dawn.\" (not before the evening, not twice)" % B0['n'],
        B0['early'] == 0 and B0['eve'] == 1 and B0['again'] == 1 and B0['day'] == B0['end'] - 1 and B0['truce'] == B0['end'], B0)
on = warTable()
d = t.js(DRAWN)
tags = [q[0] for q in t.tags()]
t.check('while it holds, the war table (M, then its tab) says "at peace until day %d" and has no TERMS for them; the others have theirs' % B0['end'],
        on == 'wartable' and any(('at peace until day %d' % B0['end']) in s for s in d) and ('btn:TERMS ' + B0['n']) not in tags and any(q.startswith('btn:TERMS ') for q in tags), [on, [q for q in tags if 'TERMS' in q]])
t.key('Escape'); t.step(2)
B1 = t.js("""(end => { const S = HS, rv = S.rivals[1], T = hTies(); G.clock = (BALANCE_CONFIG.calendar.dawn - .003 + 1) %% 1; S.dayP = undefined; SAID.length = 0; let n = 0;
  while (rv.truce && n < 600) { tick(); n++; } return { n, day: hTownDay(), truce: rv.truce, pb: T.pb[1], beat: rv.beat, said: SAID.filter(s => s.startsWith('The peace with ')), open: UI.open }; })(%d)""" % B0['end'])
t.check('at dawn the peace has run its course, and it is said; the beatings that earn the next one are counted from here',
        B1['truce'] == 0 and B1['day'] == B0['end'] and B1['said'] == ['The peace with %s of %s has run its course.' % (B0['n'], B0['hold'])] and B1['pb'] == B1['beat'] and not B1['open'], B1)
closeCards()
on = warTable()
hit = t.press('TERMS ' + B0['n'])
A = t.js("ASK()")
t.check('...and TERMS is on the war table for them again: clicked, it asks SUE FOR PEACE or ASK FOR TERMS at half, and the day waits',
        on == 'wartable' and hit and bool(A) and A['title'] == 'TERMS WITH ' + B0['hold'].upper() and A['opts'][0][0].startswith('SUE FOR PEACE: ') and A['opts'][1][0].startswith('ASK FOR TERMS: ') and not A['opts'][1][1] and A['hold'] and A['speed'] == 0, [on, hit, A])
t.js("render(1); render(1)")
at = [q for q in t.tags() if q[0].startswith('btn:ASK FOR TERMS')]
if at:
    t.click(at[-1][1], at[-1][2])
r = t.js("(() => { const rv = HS.rivals[1]; return { on: rv.termsT > HU.t, ask: !!TOWN.ask, said: SAID.filter(s => s.startsWith('Your rider goes to ' + rv.hold + ' to ask for terms')).length }; })()")
t.check('ASK FOR TERMS (a click): your rider is on the road to them, and the town is told', bool(at) and r['on'] and not r['ask'] and r['said'] == 1, r)
r = t.js("(() => { const rv = HS.rivals[1]; rv.termsT = HU.t + 1; LUCK(.01, () => UNTIL(60)); return ASK(); })()")
t.check("...and their answer comes back with a rider (a yes, here): SEAL IT, or let it lapse", bool(r) and r['title'] == 'A RIDER FROM ' + B0['hold'].upper() and r['opts'][0][0].startswith('SEAL IT: ') and r['hold'], r)
ok = t.press('LET IT LAPSE')
t.check('LET IT LAPSE (a click): no peace sealed', ok and t.js("!TOWN.ask && !HS.rivals[1].truce"))

# ---------------- beaten twice more: a rider of peace again ----------------
b1 = t.js("(() => { const b = BEATEN(1), n = UNTIL(300); return [b, n, !!TOWN.ask]; })()")
t.check('beaten once since the peace ended: no rider of peace yet', bool(b1[0]) and b1[0]['owe'] != 'peace' and b1[0]['beat'] == B1['beat'] + 1 and not b1[2], b1)
b2 = t.js("(() => { const b = BEATEN(1), n = UNTIL(600); return [b, n, ASK()]; })()")
A = b2[2]
t.check('beaten twice since: their rider comes offering peace again, and the day waits for an answer',
        bool(b2[0]) and b2[0]['owe'] == 'peace' and b2[0]['beat'] == B1['beat'] + 2 and bool(A) and A['title'] == 'A RIDER FROM ' + B0['hold'].upper() and 'offers peace' in A['lines'][0] and A['opts'][0][0] == 'TAKE THE PEACE' and A['hold'] and A['speed'] == 0, b2)
ok = t.press('TAKE THE PEACE')
r = t.js("[HS.rivals[1].truce, hTownDay(), !!TOWN.ask]")
t.check('TAKE THE PEACE (a click): at peace with them again', ok and r[0] > r[1] and not r[2], r)

# ---------------- a lord carried off the field: what it costs ----------------
C = t.js("""(() => { CALM(); const S = HS, rv = S.rivals[0], T = hTies(); rv.str = 8; rv.scar = 0; delete T.cut[0]; delete T.heart[0]; const R = RAID(0); if (!R) return null; const lord = LORD();
  const want = rv.n + ' is carried home to ' + rv.hold + ": they won't ride for " + HPACE().lordDown + ' days. It costs ' + rv.hold + ': strength 8 to 7, and their next band comes smaller.';
  const said = DOWN(), size = [hRivalSize(rv)[1]]; delete T.cut[0]; size.push(hRivalSize(rv)[1]); T.cut[0] = 1;
  return { n: rv.n, hold: rv.hold, lord: lord && lord.name, said, want, str: rv.str, cut: T.cut[0], size, rest: hRivalRest(rv)[0], tower: hWatchLv() }; })()""")
t.check('a lord carried off your field: the line says what it costs their hall ("%s")' % (C and C['want']),
        bool(C) and C['lord'] == C['n'] and C['want'] in C['said'] and C['str'] == 7 and C['cut'] == 1, C)
t.check("the war table's muster of them is the smaller for it (about %s, not %s)" % (C and C['size'][0], C and C['size'][1]),
        bool(C) and C['size'][0] < C['size'][1] and ('musters about %d' % C['size'][0]) in C['rest'], C)
C2 = t.js("""(() => { const rv = HS.rivals[0], T = hTies(); const c1 = FINISH(), n = SAID.length, R = RAID(0); if (!R) return null; const lead = LORD();
  const horn = SAID.slice(n).find(s => s.startsWith('The watch calls it: ')) || null, c2 = FINISH();
  return { c1: c1.lines, thin: c2.thin, n0: c2.n0, horn, lines: c2.lines, cut: T.cut[0] === undefined, lead: lead ? lead.name : null, band: BALANCE_CONFIG.envoy.lord.band, min: BALANCE_CONFIG.econ.raid.min }; })()""")
fewer = C2 and ('%s fewer came than would have, since %s was carried off your field.' % (C2['thin'], C['n']))
t.check("in that rival's next raid: their band comes the smaller, and the horn's count says by how many (\"%s strong (%s fewer since %s was carried off your field)\")" % (C2 and C2['n0'], C2 and C2['thin'], C['n']),
        bool(C2) and (C2['thin'] or 0) > 0 and C2['n0'] == max(C2['min'], round((C2['n0'] + C2['thin']) * C2['band'])) and C['tower'] > 0 and bool(C2['horn']) and (', %d strong (%d fewer since %s was carried off your field)' % (C2['n0'], C2['thin'], C['n'])) in C2['horn'], C2)
t.check('...and so does the raid\'s card: "%s"' % fewer, bool(C2) and fewer in C2['lines'] and not any('fewer came' in s for s in C2['c1']) and C2['cut'], C2 and C2['lines'])
r = t.js("(() => { const R = RAID(0); if (!R) return null; const th = R.thin; FINISH(); return [th === undefined, R.n0]; })()")
t.check('the band after that comes whole again', bool(r) and r[0], r)

# ---------------- carried off three times: a lord who has lost heart ----------------
D = t.js("""(() => { const S = HS, rv = S.rivals[0], T = hTies(), out = [];
  for (let k = 0; k < 2; k++) { rv.down = 0; rv.capDown = 0; rv.str = 8; const R = RAID(0); if (!R) return null; const lord = LORD(); out.push([!!lord && lord.name === rv.n, DOWN()]); if (k === 0) FINISH(); }
  const heart = T.heart[0], owe = rv.owe; FINISH(); const n = UNTIL(600);
  return { n: rv.n, hold: rv.hold, scar: rv.scar, said: out, heart, owe, waited: n, ask: ASK(), want: rv.n + ' has been carried off 3 times, and has lost the heart for it.', iron0: S.stock.iron | 0, d: hTownDay() }; })()""")
A = D and D['ask']
t.check('carried off a third time, the line says it: "%s"' % (D and D['want']),
        bool(D) and D['said'][0][0] and D['said'][1][0] and not any('lost the heart' in s for s in D['said'][0][1]) and any(s.endswith(D['want']) for s in D['said'][1][1]) and D['scar'] == 3 and D['heart'] == 1, D and D['said'])
t.check('their next rider offers more: a long peace (%d days, not %d) or tribute, side by side, and the day waits' % (K['heart']['days'], K['peace']['days']),
        bool(A) and A['title'] == 'A RIDER FROM ' + D['hold'].upper() and 'has been carried off your field 3 times, and has lost the heart for it' in A['lines'][0] and 'offers you a long peace, or tribute' in A['lines'][0]
        and [q[0] for q in A['cols']] == ['A LONG PEACE', 'TRIBUTE'] and A['cols'][0][1].startswith('%d days with no raids' % K['heart']['days']) and A['hold'] and A['speed'] == 0, A)
t.js("render(1); render(1)")
tags = [q[0] for q in t.tags()]
t.shot('peace_heart.png')
ok = 'btn:heart peace' in tags and 'btn:heart tribute' in tags and t.press('heart peace')
r = t.js("(() => { const rv = HS.rivals[0]; return [rv.truce - hTownDay(), (HS.stock.iron | 0), hTies().heart[0] === undefined, !!TOWN.ask]; })()")
t.check('A LONG PEACE (a click): %d days of it, and their cart of iron is in the store' % K['heart']['days'], ok and r[0] >= K['heart']['days'] and r[1] == D['iron0'] + K['peace']['iron'] and r[2] and not r[3], [ok, r, D['iron0']])

# ---------------- a hall yielded ----------------
E = t.js("""(() => { const S = HS, rv = S.rivals[2], T = hTies(); rv.truce = 0; delete HU.truce[5]; rv.owe = null; rv.down = 0; rv.capDown = 0; rv.str = 2.4; delete T.cut[2]; rv.beat = Math.max(rv.beat | 0, 1);
  const R = RAID(2); if (!R) return null; const lord = LORD(), said = DOWN(); const c = FINISH(), n = UNTIL(600); const b = rv.beat; rv.beat = 1; const once = hYieldOk(rv); rv.beat = b;
  return { n: rv.n, hold: rv.hold, lord: lord && lord.name, said, str: rv.str, down: rv.down, d: hTownDay(), waited: n, ask: ASK(), yd: T.yd[2], beat: b, once }; })()""")
A = E and E['ask']
t.check('a rival whose lord lies abed and whose strength is spent (%s, at most %s): their steward rides in to offer the hall, and the day waits' % (E and E['str'], K['yield']['str']),
        bool(E) and E['lord'] == E['n'] and E['str'] <= K['yield']['str'] and E['down'] > E['d'] and bool(A) and A['title'] == 'A RIDER FROM ' + E['hold'].upper() and A['lines'][0].startswith(E['n'] + ' lies abed, and ' + E['hold'] + ' has no strength left to hold its walls')
        and 'its steward offers it to you' in A['lines'][0] and A['lines'][1].startswith('Taking it: ') and [o[0] for o in A['opts']] == ['TAKE THE HALL', 'LET THEM KEEP IT'] and A['hold'] and A['speed'] == 0, E)
t.check('the steward comes only once they have been beaten at your gate %d times (the owner\'s choice): beaten once, with the lord abed and the strength spent, no offer' % K['yield']['beat'],
        bool(E) and E['beat'] >= K['yield']['beat'] and E['once'] is False, E and [E['beat'], E['once']])
t.shot('peace_yield.png')
ok = t.press('LET THEM KEEP IT')
# (a hall's name may begin with a small "the" (the Narrows, the Black Mile): where it begins a sentence, as in these two
# lines, the game writes it with a capital, and so they are looked for)
r = t.js("(() => { const rv = HS.rivals[2]; for (let i = 0; i < 900; i++) tick(); return [!!TOWN.ask, rv.out | 0, rv.owe, SAID.filter(s => s === 'The steward rides home. ' + cap1(rv.hold) + ' keeps its own fire.').length]; })()")
t.check('LET THEM KEEP IT (a click): the steward rides home, and nothing more is asked while that lord lies abed', ok and r == [False, 0, None, 1], r)
E2 = t.js("""(() => { const S = HS, rv = S.rivals[2], T = hTies(); S.day += 1; tick(); rv.down = 0; rv.capDown = 0; rv.str = 2.4; delete T.cut[2]; const R = RAID(2); if (!R) return null; const lord = LORD(); DOWN(); FINISH(); const n = UNTIL(600);
  return { lord: !!lord && lord.name === rv.n, waited: n, ask: ASK() }; })()""")
t.check('carried off again another day: the steward comes again', bool(E2) and E2['lord'] and bool(E2['ask']) and E2['ask']['title'] == 'A RIDER FROM ' + E['hold'].upper() and E2['ask']['opts'][0][0] == 'TAKE THE HALL', E2)
ok = t.press('TAKE THE HALL')
r = t.js("(() => { const rv = HS.rivals[2], s = HC.sites[rv.site]; return { out: rv.out | 0, own: hLandOf(s).own | 0, banner: G.banner && G.banner.text, said: SAID.filter(x => x === cap1(rv.hold) + ' is yielded: its fire is put out, and yours lit.').length, ask: !!TOWN.ask }; })()")
t.check('TAKE THE HALL (a click): %s is yours, and it is said' % E['hold'], ok and r['out'] == 1 and r['own'] == 1 and r['banner'] in (E['hold'].upper() + ' IS YOURS', 'THE COUNTRY IS YOURS') and r['said'] == 1 and not r['ask'], r)
t.shot('peace_yielded.png')

# ---------------- kept with the town ----------------
r = t.js("""(() => { const T = hTies(), K = ['pb', 'cut', 'yd', 'eve', 'heart'], q = JSON.parse(JSON.stringify(hTiesSave())), S2 = {}; hTiesLoad(S2, q); const kept = K.map(k => JSON.stringify(S2.ties[k]) === JSON.stringify(T[k]));
  const old = JSON.parse(JSON.stringify(q)); for (const k of K) delete old[k]; const S3 = {}; hTiesLoad(S3, old); const none = K.map(k => JSON.stringify(S3.ties[k]) === '{}');
  return { kept, none, some: ['pb', 'yd', 'eve'].map(k => Object.keys(T[k]).length) }; })()""")
t.check('what the rivals remember (the beatings counted from, a band yet to come smaller, a hall offered, a truce said to end, a lord who lost heart) is kept with the town; an older save without it loads with nothing owed',
        all(r['kept']) and all(r['none']) and all(n > 0 for n in r['some']), r)

# ---------------- a rider's offer waits for an answer, under a raid ----------------
t.js("window.requestAnimationFrame = () => 0; 0"); t.pg.wait_for_timeout(150)
a0 = t.js("""(() => { CALM(); const S = HS, rv = S.rivals[0]; S.raids = Math.max(1, S.raids); rv.str = Math.max(3, rv.str); const R = hRaidStart('assault', 0); if (!R) return null; S.nextRaid = 1e9; R.free = 0;
  let n = 0; while (!R.seen && R.st === 'march' && n < 30000) { tick(); n++; } while (hMsgBannerUp() && R.st === 'march' && n < 32000) { tick(); n++; } return { n, seen: R.seen | 0, st: R.st, hold: rv.hold }; })()""")
closed = closeCards()   # (a card the morning put up while they marched: read and closed, as a player would; a rider waits behind it)
t.js("render(1); render(1)")
sp = t.js("[TOWN.speed, hearthSpeed(), HS.raid && HS.raid.st]")
t.check('a band on the road, the horn blown: the day runs at 1x while they march (there are no speed buttons: 63-calm.js)', bool(a0) and a0['st'] == 'march' and sp[1:] == [1, 'march'], [a0, sp])
t.js("(() => { const R = HS.raid; hTies().meek = [0]; R.free = 1; R.ask = 0; R.t = Math.max(R.t, BALANCE_CONFIG.envoy.tribute.after); return 1; })()")
run0 = t.pg.evaluate(FRAMES, 100)
if closeCards():   # (the MORNING's card, put up as the band came on, after the look above: with a roomier town the horn sounds
    run0 = t.pg.evaluate(FRAMES, 100)   # sooner and the dawn can fall here. Read and closed, as a player would; the rider waits behind it)
P = t.js("""(() => { const R = HS.raid; window.POS = R ? JSON.stringify([R.groups.map(g => [g.x, g.y, g.st]), R.units.filter(u => hAlive(u)).map(u => [u.x, u.y])]) : ''; return { ask: ASK(), st: R && R.st, speed: TOWN.speed, n0: R && R.n0, why: R && [R.rider, R.ask, R.free, R.t, R.groups.map(g => g.st), !!G.dialog, TOWN.report && TOWN.report.title, (TOWN.repq || []).length, !!HWD.in, UI.open, hMsgBannerUp() && G.banner && G.banner.text] }; })()""")
run = t.pg.evaluate(FRAMES, 1500)
d = t.js(DRAWN)
same = t.js("(() => { const R = HS.raid; return !!R && JSON.stringify([R.groups.map(g => [g.x, g.y, g.st]), R.units.filter(u => hAlive(u)).map(u => [u.x, u.y])]) === POS; })()")
waits = [s for s in d if s.endswith('the day waits while you choose')]
A = P['ask']
t.check("a rider ahead of that band: the game's own frames run on (1.5 s of them) and not a tick passes, the band stands where it was, and nothing is written to say why",
        bool(A) and A['title'] == 'A RIDER FROM ' + a0['hold'].upper() and ('Their band is on the road again, %d strong' % P['n0']) in A['lines'][0] and A['hold'] and A['speed'] == 0 and P['st'] == 'march' and run == [0, 0] and same and not waits,
        [A and A['title'], run0, run, same, waits, P['speed'], P['st'], P['why']])
t.shot('peace_rider.png')
ok = t.press('TAKE THE PEACE')
r = t.js("(() => { const rv = HS.rivals[0], R = HS.raid; return [!!TOWN.ask, rv.truce > hTownDay(), !!R && R.called === 1, SAID.some(s => s.endsWith(': the band turns back.'))]; })()")
go = t.pg.evaluate(FRAMES, 300)
t.check('TAKE THE PEACE (a click): the band turns back, and the day goes on', ok and r == [False, True, True, True] and go[0] > 0, [ok, r, go])
t.done()
