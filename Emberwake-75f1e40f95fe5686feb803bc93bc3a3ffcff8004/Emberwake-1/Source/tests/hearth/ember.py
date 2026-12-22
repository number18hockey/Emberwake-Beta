# The ember within reach (brief 9.8: game/16-hearth/89-peace.js hEmberRoad and the rest; 62-endgame.js hRekindleWhy,
# hRekindleAsk, hLegacyNow and LEGACY; BALANCE_CONFIG.rekindle fire, or and wait). Checked here:
# - the roads to REKINDLE: the fire at V, once it has burned rekindle.hold days (the owner's choice: the day it first
#   stood at V is kept with the town; VI, the old road, opens at once); a second blood moon weathered with the fire at IV or higher (the moons
#   weathered before IV are counted the first tick the fire stands at IV, and kept with the town); a rift of depth 3
#   sealed; every warden's hall taken. At IV with none of them, it waits, and says for what, once;
# - what the ember is worth now and at VI ("rekindle now: worth N; at VI: worth M"), and LEGACY's next step while no
#   road is open ("REKINDLE: fire V (you are at IV): wood 0/80, ..., a MOOT HALL");
# - a scripted good run reaches REKINDLE by day 16. What it scripts: a town at the dawn of day 6 as playtest 4 had it (a
#   BEACON, the buildings the goals had asked for by then, a palisade on each road, six raids behind it and a modest
#   store), then a player who, every few seconds of the day, does what the goal on the card asks where it is a building,
#   a soldier, a study or the fire (a step of the town: its first need that is a building), raises the fire whenever it
#   can, keeps eight soldiers, puts up a home when the beds are full and a field when the food runs short, relights
#   the fire after a sack, answers every question as a careful player would (peace taken) and brings
#   in by hand at most 60 wood, 30 stone and 6 iron a day (the day's gathering of the first-hour tests, flow2.py).
#   What it leaves to the game: every raid (when, who, how many: the raid director as Phase 1 set it), the blood moons
#   and their hordes, every fight (the warden never lifts a sword: soldiers and towers hold the town), the riders and
#   what they offer, the rivals' strength, the wanderers who come, the work of the town and what it eats and burns.
#   A good run is one the town holds: sacked a second time, the run is not counted, and it begins again in a new world
#   (three at most). The day it reached is printed, and every run not counted;
# - pressed with the mouse, REKINDLE asks first, and says what the next realm is ("New Realm+1: the dark is 10%
#   stronger; you keep your heirlooms") and what waiting for VI would be worth; rekindled, a new realm carries it on;
# - REKINDLE's tooltip under the pointer gives each of its lines once, its requirement too (playtest 4 saw it twice);
# - LEGACY, opened by its keys and buttons (or a finger), cuts no line and draws nothing past its page, at 1280x720 and
#   on a phone, held either way: its heirlooms' names wrap, their prices are spelled out as embers on their tips.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

# (what LEGACY draws, as it is drawn: every string, where, and what was cut to a width; the page's own box)
HOOK = r"""(() => { if (window._leg) return 1; window._leg = []; window._lcut = []; window._ink = []; window.INLEG = 0; window.LEGBOX = null;
  const lg = hLedLegacy; window.hLedLegacy = function (c, x, y, w, h) { LEGBOX = [x, y, w, h]; INLEG = 1; try { return lg.apply(this, arguments); } finally { INLEG = 0; } };
  const f0 = fitText; window.fitText = function (s, w) { const r = f0.apply(this, arguments); if (INLEG && r !== String(s)) _lcut.push([String(s), r]); return r; };
  const t0 = touchFitLabel; window.touchFitLabel = function (s, w) { const r = t0.apply(this, arguments); if (INLEG && r !== String(s)) _lcut.push([String(s), r]); return r; };
  for (const f of ['textS', 'textO', 'drawText']) { const k = window[f]; window[f] = function (c, s, x, y, col, sc) { if (s !== undefined && s !== null) { const v = String(s); _ink.push(v); if (INLEG) _leg.push([v, x, y, sc || 1]); } return k.apply(this, arguments); }; }
  window.SQ = s => String(s || '').replace(/\s+/g, '');
  window.LOOK = () => { render(1); _leg.length = 0; _lcut.length = 0; _ink.length = 0; render(1); return 1; };
  window.LMISS = L => { const ink = SQ(_leg.map(q => q[0]).join('')); return L.filter(s => s && !ink.includes(SQ(s))); };
  window.LOUT = () => { if (!LEGBOX) return ['no page']; const [x, y, w, h] = LEGBOX; return _leg.filter(q => q[1] < x - 1 || q[2] < y - 2 || q[1] + textW(q[0]) * q[3] > x + w + 1 || q[2] + 8 > y + h + 1).map(q => [q[0], Math.round(q[1]), Math.round(q[2])]); };
  window.INKN = s => { const ink = SQ(_ink.join('\n')), n = SQ(s); let k = 0, i = 0; while ((i = ink.indexOf(n, i)) >= 0) { k++; i += n.length; } return k; };
  return 1; })()"""
QUIET = """(() => { window.hSitesTick = () => {}; window.hWayTick = () => {}; window.hWildTick = () => {};
  HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; for (const u of HU.list) if (u.team !== 0) u.gone = true;
  if (HS.raid) HS.raid = null; TOWN.report = null; TOWN.repq = []; TOWN.ask = null; G.banner = null; G.bannerQ.length = 0; G.says = []; G.sayCur = null; return 1; })()"""
# what LEGACY should show, whole: the way of play, the trials, the ember and its step, the button, each heirloom (what an
# heirloom does is kept off the plain page: it is under the pointer, or a finger held there)
WANT = """(() => { const S = HS, H = S.heir, out = [hStop(hSentence(HMODE_D[hModeOf()])), 'Blood moons weathered: ' + (S.endg.moons | 0), 'Rifts sealed: ' + (S.endg.sealed | 0), hStop(hSentence('embers banked: ' + (H.embers | 0) + '.  ' + hEmberWorth())), hStop(hSentence(hEmberStep())), H.done ? 'PASSED ON' : 'REKINDLE THE EMBER', 'HEIRLOOMS'];
  if (H.nr) out.push('New Realm+' + H.nr + ': the dark is ' + Math.round((hNrK() - 1) * 100) + '% stronger');
  for (const k in BALANCE_CONFIG.rekindle.heir) { const lv = hHeirLv(k), N = HHEIR_N[k]; out.push(N[0] + (lv ? ' ' + HROMAN[lv] : '')); }
  return out.filter(Boolean); })()"""
# each heirloom's row: its key, what it does, and where its name stands on the page (page pixels)
HEIRS = """(() => { const r = cv.getBoundingClientRect(), k = r.width / cv.width, out = []; for (const h in BALANCE_CONFIG.rekindle.heir) { const lv = hHeirLv(h), N = HHEIR_N[h], nm = N[0] + (lv ? ' ' + HROMAN[lv] : ''), q = _leg.find(q => q[0].length > 3 && nm.startsWith(q[0]));
    out.push([h, N[1](BALANCE_CONFIG.rekindle.heir[h]) + (lv ? ' (x' + lv + ')' : ''), q ? [r.left + (q[1] + 6) * VS.ui * k, r.top + (q[2] + 4) * VS.ui * k] : null]); } return out; })()"""

# ---------------- a scripted good run, from day 6 ----------------
# (a town at the dawn of day 6 as playtest 4 had it: a BEACON, what the goals had asked for by then, a palisade on each
# road, six raids behind it (four won), a modest store. The keep is laid out with room to grow, as a player leaves it)
DAY6 = r"""(() => { const S = HS; S.fire = 4; S.fuel = 1; S.low = 0; S.doused = 0; S.day = 6; G.clock = .97; S.dayP = undefined; delete S.heir.m4;
  const room = (kind) => { const R = hKindRoom(kind, true); if (!R || !R.spots.length) return null; const m = hMid(); return R.spots.slice().sort((a, b) => Math.hypot(a[0] - m, a[1] - 184) - Math.hypot(b[0] - m, b[1] - 184))[0]; };
  const put = (kind, lv) => { for (const r of HRES) S.stock[r] = Math.max(S.stock[r] | 0, 400); const sp = room(kind); if (!sp) return null; const k = hBuildAt(kind, sp[0], sp[1]); if (!k) return null;
    const L = S.lots[k]; L.lv = lv; L.up = 0; L.b = 0; S.queue = S.queue.filter(q => q !== k); for (const e of S.fell.filter(e => e[1] === k)) { hCutTile(hTo(e[0])); hFellDrop(e); } return k; };
  const keep = put('keep', 2); const got = ['lumber', 'farm', 'farm', 'mason', 'forge', 'mine', 'sawmill', 'council', 'house', 'house'].map(k => put(k, 1)); if (keep) S.lots[keep].lv = 1;
  hGateRaise(-1); hGateRaise(1);
  for (const r of HRES) S.stock[r] = 0; Object.assign(S.stock, { wood: 40, stone: 60, food: 80, iron: 20, ember: 6 });
  Object.assign(S.told, { gf: 'beacon', night1: 2, trained: 1, table: 1 }); S.raids = 6; S.won = 4; S.lit = 1; S.nextRaid = 0; S.endg.moons = 0;
  hAssign(); G.says = []; G.sayCur = null; TOWN.report = null; TOWN.repq = []; TOWN.ask = null; G.banner = null; G.bannerQ.length = 0;
  return [!!keep, got.every(Boolean), hGateOf(-1).lv, hGateOf(1).lv, S.fire, hTownDay(), S.army.length]; })()"""
PLAYER = r"""(() => { window.PL = { day: -1, bud: {}, hd: {}, fd: {}, log: [], at: null, road: '', goals: {}, asked: [] };
  const now = () => [hTownDay(), +(((G.clock % 1) + 1) % 1).toFixed(2)], lg = s => PL.log.push([...now(), s]);
  window.PLgather = c => { if (!c) return; HCOST.forEach((r, k) => { const need = (c[k] | 0) - HS.stock[r]; if (need > 0 && PL.bud[r] > 0) { const g = Math.min(need, PL.bud[r]); PL.bud[r] -= g; HS.stock[r] += g; } }); };
  window.PLbuild = kind => { if (!HB[kind]) return false; const c = HB[kind].lv[0].c; PLgather(c); if (!hCan(c)) return false; const R = hKindRoom(kind, true); if (!R || !R.spots.length) return false; const m = hMid();
    const sp = R.spots.slice().sort((a, b) => Math.hypot(a[0] - m, a[1] - 184) - Math.hypot(b[0] - m, b[1] - 184))[0]; const k = hBuildAt(kind, sp[0], sp[1]); if (k) lg('build ' + kind); return !!k; };
  window.PLraise = key => { const L = HS.lots[key]; if (!L || L.up || !hNext(L)) return false; PLgather(hNext(L).c); if (hUpgradeWhy(key)) return false; const ok = hUpgrade(key); if (ok) lg('raise ' + L.k); return ok; };
  window.PLanswer = () => { const A = TOWN.ask; if (!A) return; if (!PL.asked.includes(A.title)) PL.asked.push(A.title);
    if (A.cols && A.cols.length) { TOWN.ask = null; A.cols[0].go(); lg('answer ' + A.title + ': ' + A.cols[0].btn); return; }
    const pick = ['TAKE THE PEACE', 'TAKE THE HALL', 'TAKE IT', 'CHOOSE', 'PAY', 'NOT NOW', 'NOT YET', 'SEND THE RIDER BACK'];
    let o = null; for (const p of pick) { o = A.opts.find(q => q[0].startsWith(p) && !q[2]); if (o) break; } if (!o) o = A.opts.find(q => !q[2]) || A.opts[A.opts.length - 1];
    TOWN.ask = null; o[1](); lg('answer ' + A.title + ': ' + o[0]); };
  window.PLtier = () => { const T = HTIER[hTierLv() + 1], q = T && T.need.find(q => !hTierOk(q)); if (!q) return;
    if (q[0] === 'keep') { if (!HS.lots[HKEEP]) PLbuild('keep'); else PLraise(HKEEP); } else if (q[0] === 'inn') PLbuild('tavern');
    else if ((q[0] === 'homes' || q[0] === 'souls') && !Object.values(HS.lots).some(L => L.k === 'house' && L.up)) PLbuild('house'); };
  window.PLstep = () => { const S = HS, d = hTownDay(); if (PL.day !== d) { PL.day = d; PL.bud = { wood: 60, stone: 30, iron: 6 }; }
    if (hRate('food') < 0 && S.stock.food < 60 && !Object.values(S.lots).some(L => L.k === 'farm' && L.up) && !PL.fd[d]) { if (PLbuild('farm')) PL.fd[d] = 1; }
    if (S.doused > 0 && !hRaidOn()) { PLgather(hC({ wood: BALANCE_CONFIG.raid.sack.relight })); if (hRelight()) lg('relight'); }
    if (S.folk.length + S.army.length >= hBeds() && !Object.values(S.lots).some(L => L.k === 'house' && L.up) && !PL.hd[d]) { if (PLbuild('house')) PL.hd[d] = 1; }
    if (S.fire < BALANCE_CONFIG.rekindle.fire) { PLgather(HFIRE[S.fire + 1].c); if (!hFireWhy()) { hRaiseFire(); lg('fire ' + S.fire); return; } }
    if (S.army.length < 8 && !hTrainWhy('blade')) { hTrain('blade'); lg('train'); }
    const g = hGoal(); if (!g) return; if (!PL.goals[g.t]) PL.goals[g.t] = d;
    if (g.build && HB[g.build] && !g.up && !g.key) { PLbuild(g.build); return; }
    if (g.t === 'TRAIN A SOLDIER') { PLgather(HCLS.blade.c); if (!hTrainWhy('blade')) hTrain('blade'); return; }
    if (/^BECOME A /.test(g.t)) { PLtier(); return; }
    if (/^LEARN|^SET THE COUNCIL/.test(g.t) && !S.res) { const T = HTECH.find(T => !hResearchWhy(T) && (/STEEL/.test(g.t) ? T.id === 'steel' : true)); if (T) { PLgather(T.c); if (!hResearchWhy(T)) { hResearch(T); lg('learn ' + T.id); } } }
  };
  window.PLrun = (most, last) => { let n = 0; const S = HS;
    while (n < most && !PL.at && hTownDay() <= last) { tick(); n++; if (TOWN.ask) PLanswer(); if (n % 300 === 0) PLstep();
      if (!hRekindleWhy()) { PL.at = now(); PL.road = hEmberRoad(); lg('REKINDLE open: ' + PL.road); } }
    const E = S.endg; return { day: hTownDay(), fire: S.fire, moons: E.moons, m4: S.heir.m4, rift: E.best | 0, raids: S.raids, won: S.won, sacks: S.sacks | 0, army: S.army.length, folk: S.folk.length, food: S.stock.food | 0, fields: Object.values(S.lots).filter(L => L.k === 'farm').length, at: PL.at, road: PL.road, v5: S.heir.v5 === undefined ? '-' : S.heir.v5 }; };
  return 1; })()"""


def scripted_run():
    """one world: the town of day 6, then the player, until REKINDLE opens, or day 16 is past, or the town is sacked a
    second time"""
    T = Town()
    T.step(60); T.grow(); T.step(30)
    r = T.js(DAY6)
    T.js(PLAYER)
    run = None
    for i in range(60):
        run = T.js("PLrun(9000, 16)")
        if run['at'] or run['day'] > 16 or run['sacks'] > 1:
            break
    return T, r, run


# (the raids are the director's and the warden never fights, so a town can fall more than once in a run: that is not
# the good run the brief asks about. Such a run is stopped at its second sack, and the run begins again in a new world,
# three worlds at most; every run is printed, and what was found on every page counts)
WORLDS, errs, gone = 3, [], []
for w in range(WORLDS):
    t, r, run = scripted_run()
    t.errs = errs + t.errs
    if run['sacks'] <= 1 or w == WORLDS - 1:
        break
    gone.append(run)
    print('        a run not counted (the town sacked %d times by day %d; the warden never fights): %s. Begun again in a new world'
          % (run['sacks'], run['day'], json.dumps(run)))
    errs = t.errs
    t.b.close(); t.pw.stop()
K = t.js("BALANCE_CONFIG.rekindle")
t.check('the town of the run, at the dawn of day 6: a BEACON, its buildings, a palisade on each road, its soldiers', r[0] and r[1] and r[2] == 1 and r[3] == 1 and r[4] == 4 and r[5] == 6 and r[6] >= 6, r)
log = t.js("PL.log.filter(e => !e[2].startsWith('train'))")
print('        the run: ' + json.dumps(run))
print('        what the player did (training left out): ' + json.dumps(log)[:1500])
print('        the goals it worked on (and the day each came): ' + json.dumps(t.js("PL.goals")))
print('        the questions it answered: ' + json.dumps(t.js("PL.asked")))
t.check('a scripted good run (the town sacked once at most), following the goals, with raids as the director sends them: REKINDLE can be pressed by day 16 (it was on day %s, by the %s; runs not counted: %d)' % (run['at'][0] if run['at'] else '-', run['road'] or 'no road', len(gone)),
        bool(run['at']) and run['at'][0] <= 16 and run['road'] in ('fire', 'moon') and run['sacks'] <= 1, [run, gone])

# ---------------- REKINDLE, pressed with the mouse ----------------
t.js(QUIET); t.js(HOOK)
t.js("(() => { if (HS.raid) { for (const u of HS.raid.units) u.gone = true; HS.raid = null; } for (const u of HU.list) if (u.team >= 2) u.gone = true; HEND.horde.length = 0; HS.endg.moon = 0; for (let i = 0; i < 5; i++) tick(); TOWN.report = null; TOWN.repq = []; TOWN.ask = null; G.banner = null; G.bannerQ.length = 0; HUI.toasts.length = 0; return 1; })()")
t.pg.mouse.move(3, 3)


AWAY = (300, 560)   # (the pointer at rest at 1280x720: on the page, below TRIALS, where nothing has a tip)


def ledger_legacy(T, phone=False):
    """THE TOWN > LEGACY, as a player opens it: T (LEDGER on a phone), its tab, its page"""
    if T.js("UI.open") != 'town':
        if phone: T.tap('LEDGER')
        else: T.key('KeyT'); T.step(2)
    if T.js("HLED.tab") != 'town': (T.tap if phone else T.press)('tab town')
    if T.js("HLED.sec[HLED.tab]") != 'legacy': (T.tap if phone else T.press)('sec legacy')
    if not phone: T.pg.mouse.move(*AWAY)
    T.js("LOOK()")
    return T.js("[UI.open, HLED.tab, HLED.sec[HLED.tab] || '']")


t.wake()   # (a fall in the run ends on its own screen, 63-calm.js: WAKE UP, as a player presses it)
on = ledger_legacy(t)
w = t.js("(() => [hEmberWorth(), hLegacyNow(), hLegacyNow(BALANCE_CONFIG.rekindle.wait.fire), HS.fire])()")
m = t.js("LMISS([hSentence(%s)])" % json.dumps(w[0]))
t.check('T, its tab and LEGACY (keys and clicks): what the ember is worth now, and at VI: ' + w[0], on == ['town', 'town', 'legacy'] and not m and (w[3] >= 6 or w[0] == 'rekindle now: worth %d; at VI: worth %d' % (w[1], w[2])), [on, w, m])
t.shot('ember_legacy_open.png')
at = [q for q in t.tags() if q[0] == 'btn:rekindle']
tip = None
if at:
    t.pg.mouse.move(at[-1][1], at[-1][2]); t.js("LOOK()")
    tip = t.js("TOWN.tip && TOWN.tip.map(l => l && l[0])")
nr = t.js("hNrWord()")
t.check('REKINDLE, the pointer on it: its tip knows what it does and what the next realm is, each line once (' + nr + '); kept plain, only its first line is shown (63-calm.js)',
        bool(at) and bool(tip) and len(tip) == len(set(tip)) and nr in tip and all(t.js("INKN(%s)" % json.dumps(s)) == 0 for s in tip[1:]), [at[-1] if at else None, tip])
t.shot('ember_rekindle_tip.png')
ok = t.press('rekindle')
A = t.js("TOWN.ask && { title: TOWN.ask.title, lines: TOWN.ask.lines.map(l => Array.isArray(l) ? l[0] : l), speed: hearthSpeed() }")
t.check('pressed: it asks first, the day held, and says what the next realm is and what VI would be worth',
        ok and bool(A) and A['title'] == 'REKINDLE THE EMBER?' and A['speed'] == 0 and (nr + '.') in A['lines'][0] and ('This town is worth %d embers' % w[1]) in A['lines'][1] and (w[3] >= 6 or ('At VI it would be worth %d.' % w[2]) in A['lines'][1]), A)
t.shot('ember_rekindle_ask.png')
ok = t.press('NOT YET')
t.check('NOT YET (a click): nothing is done', ok and t.js("!TOWN.ask && !HS.heir.done"))
t.pg.wait_for_timeout(t.js("BALANCE_CONFIG.hold.esc") + 150)
ledger_legacy(t)
old = t.js("[WORLD.id, hLegacyNow(), HS.heir.embers | 0, HS.mode]")
ok = t.press('rekindle') and t.press('REKINDLE')
t.pg.wait_for_function("typeof WORLD !== 'undefined' && WORLD.id !== %s && G.state === 'play' && !!HS && !!HS.heir" % json.dumps(old[0]), timeout=60000)
t.js("G.manual = true")
r = t.js("[HS.heir.embers | 0, HS.heir.nr | 0, HS.heir.gen | 0, HS.heir.done | 0, HS.mode]")
t.check('REKINDLE on the card (a click): a new realm, the ember banked in it, New Realm+1', ok and r[0] == old[1] + old[2] and r[1] == 1 and r[2] == 1 and r[3] == 0 and r[4] == old[3], [old, r])

# ---------------- the roads to REKINDLE (in the new realm: a town of its own, its fire set where each check wants it) ----------------
t.js(QUIET)
t.check('the roads are in BALANCE_CONFIG: the fire at V, a second moon at IV, a rift of depth 3; the ember worth the more at VI',
        K['fire'] == 5 and K['hold'] == 3 and K['or'] == {'moons': 2, 'moonFire': 4, 'rift': 3} and K['wait']['fire'] == 6 and K['wait']['k'] > 1, K)
r = t.js("""(() => { const S = HS, E = S.endg, H = S.heir, o = {}; S.fire = 3; E.moons = 1; E.best = 0; delete H.m4; for (let i = 0; i < 3; i++) tick(); o.m3 = H.m4 === undefined;
  S.fire = 4; for (let i = 0; i < 3; i++) tick(); o.m4 = H.m4; o.why4 = hRekindleWhy(); o.road4 = hEmberRoad();
  E.moons = 2; o.moon2 = [hEmberRoad(), hRekindleWhy()]; H.m4 = 2; o.both = hEmberRoad(); E.moons = 3; o.moon3 = hEmberRoad();
  E.moons = 0; H.m4 = 0; E.best = 2; o.rift2 = hEmberRoad(); E.best = 3; o.rift3 = [hEmberRoad(), hRekindleWhy()]; E.best = 0;
  for (const r of S.rivals) r.out = 1; o.halls = hEmberRoad(); for (const r of S.rivals) r.out = 0;
  S.fire = 5; delete H.v5; tick(); const d = hTownDay(), hold = BALANCE_CONFIG.rekindle.hold; o.v5 = [H.v5 === d, hEmberRoad(), hEmberStep(), d]; H.v5 = d - hold + 1; o.v5b = hEmberRoad();
  H.v5 = d - hold; o.fire5 = [hEmberRoad(), hRekindleWhy()]; delete H.v5; S.fire = 6; o.fire6 = hEmberRoad(); S.fire = 4; delete H.v5; return o; })()""")
t.check('the moons weathered before the fire stands at IV are counted the first tick it does (none counted while it is lower)', r['m3'] and r['m4'] == 1, r)
t.check('at IV, with one moon weathered and no deep rift, REKINDLE waits, and says for what: each road, once',
        r['road4'] == '' and r['why4'] == "when the fire has been a HIGH BEACON (fire 5/8) for 3 days, a second blood moon is weathered at fire 4, a rift of depth 3 is sealed, or every warden's hall is taken", r)
t.check('a second blood moon weathered with the fire at IV opens it; two weathered before IV do not, until one more is weathered at IV',
        r['moon2'] == ['moon', ''] and r['both'] == '' and r['moon3'] == 'moon', r)
t.check('a rift of depth 3 sealed opens it (depth 2 does not); so does every warden\'s hall taken; and the fire at V', r['rift2'] == '' and r['rift3'] == ['rift', ''] and r['halls'] == 'halls' and r['fire5'] == ['fire', ''], r)
t.check('the fire at V opens it once it has burned 3 days, not before (the day it first stood at V is marked at once), and LEGACY says on which day; VI, the old road, at once',
        r['v5'][0] and r['v5'][1] == '' and r['v5'][2] == 'REKINDLE: on day %d, when the HIGH BEACON has burned 3 days' % (r['v5'][3] + 3) and r['v5b'] == '' and r['fire6'] == 'fire', r)
r = t.js("""(() => { const S = HS, E = S.endg, H = S.heir; E.moons = 1; H.m4 = 0; const keep = hEndSave(), d = JSON.parse(JSON.stringify(keep)), B = hEndBlank(); hEndLoad(B, d); const kept = B.heir.m4;
  delete d.heir.m4; const O = hEndBlank(); hEndLoad(O, d); H.v5 = 7; const e = JSON.parse(JSON.stringify(hEndSave())), V = hEndBlank(); hEndLoad(V, e); delete H.v5; return [kept, O.heir.m4 === undefined, V.heir.v5, O.heir.v5 === undefined]; })()""")
t.check('the moons before IV, and the day the fire first stood at V, are kept with the town; an older save without them counts from its first tick there', r == [0, True, 7, True], r)
r = t.js("""(() => { const S = HS, E = S.endg, H = S.heir, W = BALANCE_CONFIG.rekindle.wait; S.fire = 5; H.v5 = hTownDay() - BALANCE_CONFIG.rekindle.hold; E.moons = 1; E.best = 0; const a = [hEmberWorth(), hLegacyNow(), hLegacyNow(W.fire)];
  S.fire = 6; const b = [hEmberWorth(), hLegacyNow()]; S.fire = 4; const c = hEmberWorth(); delete H.v5; return [a, b, c, hLegacyNow()]; })()""")
t.check('with a road open: what the ember is worth now, and at VI, where it is worth %sx as much ("rekindle now: worth N; at VI: worth M")' % K['wait']['k'],
        r[0][0] == 'rekindle now: worth %d; at VI: worth %d' % (r[0][1], r[0][2]) and r[0][2] > r[0][1] and r[1][0] == 'rekindle now: worth %d' % r[1][1] and r[1][1] == r[0][2], r)
t.check('with none open, only what the town is worth', r[2] == 'this town is worth %d' % r[3], r)
r = t.js("""(() => { const S = HS, H = S.heir, N = HFIRE[5]; for (const k of HRES) S.stock[k] = 0; const keep = Object.assign({}, S.lots); for (const k in S.lots) if (S.lots[k].k === 'council') delete S.lots[k];
  const a = hEmberStep(); S.fire = 3; const b = hEmberStep(); S.fire = 5; H.v5 = hTownDay() - BALANCE_CONFIG.rekindle.hold; const c = hEmberStep(); delete H.v5; S.fire = 4; Object.assign(S.lots, keep); return [a, b, c, hGoalCost(N.c).filter(p => p[1] < p[2]).map(p => p[0] + ' ' + p[1] + '/' + p[2])]; })()""")
t.check("while no road is open, LEGACY's next step, with what is short: 'REKINDLE: fire V (you are at IV): wood 0/80, ..., a MOOT HALL'",
        r[0] == 'REKINDLE: fire V (you are at IV): ' + ', '.join(r[3]) + ', a MOOT HALL' and r[1] == 'REKINDLE: fire V (you are at III): first a BEACON (fire 4/8)' and r[2] == '', r)


# ---------------- LEGACY in the new realm, whole: at 1280x720 ----------------
FULL = """(() => { const S = HS, E = S.endg, H = S.heir; S.fire = 4; S.fuel = 1; S.low = 0; E.moons = 1; H.m4 = 1; E.sealed = 1; E.best = 1; for (const r of HRES) S.stock[r] = 0; S.told.night1 = 2;
  for (let i = 0; i < 5; i++) tick(); TOWN.report = null; TOWN.repq = []; TOWN.ask = null; G.dialog = null; G.banner = null; G.bannerQ.length = 0; HUI.toasts.length = 0; return [hEmberRoad(), hEmberStep(), H.embers | 0]; })()"""
r = t.js(FULL)
on = ledger_legacy(t)
b0 = t.js("HS.heir.embers | 0")
at = [q for q in t.tags() if q[0] == 'btn:heir stores']
tip = None
if at:
    t.pg.mouse.move(at[-1][1], at[-1][2]); t.js("LOOK()"); tip = t.js("TOWN.tip && TOWN.tip.map(l => l && l[0])")
c0 = t.js("BALANCE_CONFIG.rekindle.heir.stores.cost[0]")
t.check("an heirloom's price is spelled out as embers on its tip", bool(tip) and tip[-1] == '%d embers, of the %d banked' % (c0, b0), tip)
ok = t.press('heir stores')
t.check('bought with a click: the embers banked go down by its price', ok and t.js("[HS.heir.embers | 0, hHeirLv('stores')]") == [b0 - c0, 1], t.js("[HS.heir.embers | 0, hHeirLv('stores')]"))
t.pg.mouse.move(*AWAY)
for road in ('none', 'fire'):
    if road == 'fire':
        t.js("(() => { HS.fire = 5; for (let i = 0; i < 3; i++) tick(); HS.heir.v5 = hTownDay() - BALANCE_CONFIG.rekindle.hold; return 1; })()")
    t.js("LOOK()")
    want = t.js(WANT)
    m, cut, out = t.js("LMISS(%s)" % json.dumps(want)), t.js("_lcut"), t.js("LOUT()")
    t.check('1280x720, %s: LEGACY draws every line whole (the step, the worth, each heirloom), cuts none, and nothing runs past its page' % ('no road open yet' if road == 'none' else 'the fire at V'),
            on[2] == 'legacy' and not m and not cut and not out and len(want) >= 11, [m, cut, out, t.js("LEGBOX")])
    t.shot('ember_legacy_%s.png' % road)
# what each heirloom does: not written in its row, and said whole by the pointer on it
t.js('LOOK()'); heirs = t.js(HEIRS); told = []
for k, said, at in heirs:
    n0 = t.js('INKN(%s)' % json.dumps(said))
    if at:
        t.pg.mouse.move(at[0], at[1]); t.js('LOOK()')
    told.append([k, said, n0, t.js('INKN(%s)' % json.dumps(said)) if at else -1])
t.pg.mouse.move(*AWAY); t.js('LOOK()')
t.check('the page is kept plain: what an heirloom does stands under the pointer on its row, whole, and is not written in the row', len(told) >= 4 and all(q[2] == 0 and q[3] == 1 for q in told), told)
# REKINDLE greyed (no road): the pointer on it gives the requirement once
t.js("(() => { HS.fire = 4; for (let i = 0; i < 3; i++) tick(); return LOOK(); })()")
p = t.js("(() => { const q = _leg.find(q => q[0] === 'REKINDLE THE EMBER'); if (!q) return null; const r = cv.getBoundingClientRect(), k = r.width / cv.width; return [r.left + (q[1] + 4) * VS.ui * k, r.top + (q[2] + 3) * VS.ui * k]; })()")
tip = None
if p:
    t.pg.mouse.move(p[0], p[1]); t.js("LOOK()"); tip = t.js("TOWN.tip && TOWN.tip.map(l => l && l[0])")
why = t.js("hRekindleWhy()")
t.check('REKINDLE greyed, the pointer on it: its tip knows the requirement, once, and that is the line it shows', bool(tip) and tip.count(why) == 1 and len(tip) == len(set(tip)) and t.js("INKN(%s)" % json.dumps(why)) == 1, [tip, why])
t.shot('ember_rekindle_why.png')
t.pg.mouse.move(3, 3)
errs, bad = t.errs, t.bad
t.b.close(); t.pw.stop()

# ---------------- on a phone, held either way ----------------
for size in ((844, 390), (390, 844)):
    p = Town(size, phone=True)
    p.errs, p.bad = errs, bad
    p.step(30); p.grow(); p.step(10)
    p.js(QUIET); p.js(HOOK)
    p.js("(() => { const H = HS.heir; H.nr = 1; H.gen = 1; H.embers = 9; H.lv.stores = 1; H.lv.blade = 1; return 1; })()")
    r = p.js(FULL)
    on = ledger_legacy(p, phone=True)
    for road in ('none', 'fire'):
        if road == 'fire':
            p.js("(() => { HS.fire = 5; for (let i = 0; i < 3; i++) tick(); HS.heir.v5 = hTownDay() - BALANCE_CONFIG.rekindle.hold; return 1; })()")
        p.look(); p.js("LOOK()")
        want = p.js(WANT)
        m, cut, out = p.js("LMISS(%s)" % json.dumps(want)), p.js("_lcut"), p.js("LOUT()")
        p.check('a phone %dx%d, %s: LEGACY (a finger on LEDGER, its tab and its page) draws every line whole, cuts none, and nothing runs past its page' % (size[0], size[1], 'no road open yet' if road == 'none' else 'the fire at V'),
                on[2] == 'legacy' and not m and not cut and not out and len(want) >= 11, [on, m, cut, out, p.js("LEGBOX")])
        p.shot('ember_legacy_phone_%dx%d_%s.png' % (size[0], size[1], road))
    errs, bad = p.errs, p.bad
    if size == (390, 844):
        p.done()
    else:
        p.b.close(); p.pw.stop()
