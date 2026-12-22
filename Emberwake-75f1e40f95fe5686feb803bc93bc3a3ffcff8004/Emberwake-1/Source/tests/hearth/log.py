# The log (brief 6.11): the chronicle (QUESTS > CHRONICLE) folds a line said again into the last time it was said,
# counted ("You were carried home. (×16)"), so a bad night can't push out every line about the fort and the raid; a
# warning said over and over is one line, and stands in the news at the top left once, not three times; a line said
# again a long while later is a line of its own. Deaths, gates, raids and strongholds taken are kept besides in QUESTS >
# IMPORTANT, reached by its tab, kept across a save, and an old save without them loads with none. The great hints (a
# hall that could be answered now) stand in the news longer, the newest of them the last to give way. Each line is filed
# under the town's own day, the one the HUD shows, and (8.13) with the hour it was written at, through a whole day. WORD ON THE ROAD has every raid once: its line goes up when the horn
# blows and is made good when it ends (a peace that turns them home on the road too), two raids of one day read as two,
# and a busy day no longer pushes a raid off the board.
import os, sys, json, re
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

CAP = """(() => { if (!window.__cap) { const D = window.drawText, T = window.textS, O = window.textO; window.__said = [];
  window.drawText = function (c, s, ...a) { if (__said.length < 4000) __said.push(String(s)); return D(c, s, ...a); };
  window.textS = function (c, s, ...a) { if (__said.length < 4000) __said.push(String(s)); return T(c, s, ...a); };
  window.textO = function (c, s, ...a) { if (__said.length < 4000) __said.push(String(s)); return O(c, s, ...a); }; window.__cap = 1; }
  __said.length = 0; render(1); render(1); return __said.slice(); })()"""
def said():
    return t.js(CAP)
def press_tag(name):
    t.js("render(1); render(1)")
    at = [q for q in t.tags() if q[0] == name]
    if at:
        t.pg.mouse.move(at[-1][1], at[-1][2]); t.click(at[-1][1], at[-1][2])
    return bool(at)

t = Town()
t.step(60); t.grow()
QUIET = "window.hSitesTick = () => {}; window.hWayTick = () => {}; window.hWildTick = () => {}; HS.nextRaid = 1e9; G.clock = .3; HUI.toasts.length = 0; G.banner = null; G.bannerQ.length = 0; TOWN.report = null; TOWN.repq = []; for (const u of HU.list) if (u.team !== 0) u.gone = true; 0"
t.js(QUIET); t.step(30); t.pg.mouse.move(640, 300)
DOWN, HOME = 'You are down.', 'You were carried home. What you had on your back is still out there, where you fell.'

# ---------------- a bad night: sixteen falls among the raid's lines ----------------
r = t.js("""(([down, home]) => { TOWN.log.length = 0; TOWN.feed.length = 0; let most = 0;
  for (let i = 0; i < 16; i++) { hSay(down, '#ff6b6b'); hSay(home, '#ffd9c0'); most = Math.max(most, TOWN.feed.filter(f => f.text === home || f.text === down).length); for (let k = 0; k < 4; k++) hSay('They are at the west gate, the ' + (i * 4 + k + 1) + 'th time of telling.', '#ff9a8a'); for (let j = 0; j < 20; j++) tick(); }
  const e = t => TOWN.log.filter(q => q.text === t); return { down: e(down).map(q => q.n), home: e(home).map(q => q.n), gate: TOWN.log.filter(q => q.text.startsWith('They are at the west gate')).length, most, day: TOWN.log[0].d }; })(%s)""" % json.dumps([DOWN, HOME]))
t.check('sixteen falls on one night are one line each in the chronicle, counted: (×16)', r['down'] == [16] and r['home'] == [16] and r['gate'] == 64, r)
t.check('and never the same line twice at once in the news at the top left: the two of them, each once', r['most'] == 2, r)
t.check("the chronicle's lines are filed under the town's own day", r['day'] == t.js("hTownDay()"), [r['day'], t.js("hTownDay()")])
t.key('KeyJ'); t.step(2)
ok = press_tag('btn:sec log'); s = said()
t.check('QUESTS > CHRONICLE (J, then its tab) shows them counted', ok and any(q.endswith('(×16)') for q in s) and (DOWN + ' (×16)') in s, [ok, [q for q in s if '×' in q][:4]])
day = [q for q in s if re.match(r'^DAY \d+$', q)]
t.check("its day heading is the HUD's day", ('DAY %d' % t.js("hTownDay()")) in day, day[:4])
t.shot('hearth_log_chronicle.png')
t.key('KeyJ'); t.step(2); t.js("closeUI(); 0")

# ---------------- a warning said over and over ----------------
FULL = t.js("'The store is full (' + hCap() + ' of each): ' + hCapNext() + '.'")
r = t.js("""(full => { TOWN.log.length = 0; TOWN.feed.length = 0; let most = 0;
  for (let i = 0; i < 10; i++) { hSay(full, '#ff9a8a'); most = Math.max(most, TOWN.feed.filter(f => f.text === full).length); for (let k = 0; k < 15; k++) hSay('A cart comes in, the ' + (i * 15 + k + 1) + 'th.', '#b9bdd0'); for (let j = 0; j < 50; j++) tick(); }
  const n0 = TOWN.log.filter(q => q.text === full).map(q => q.n || 1);
  for (let j = 0; j < BALANCE_CONFIG.log.gap + 60; j++) tick(); for (let k = 0; k < 15; k++) hSay('A cart goes out, the ' + (k + 1) + 'th.', '#b9bdd0'); hSay(full, '#ff9a8a');
  return { n0, n1: TOWN.log.filter(q => q.text === full).map(q => q.n || 1), most }; })(%s)""" % json.dumps(FULL))
t.check('"the store is full" ten times in 9 s, with 15 lines between each: one line in the chronicle, (×10)', r['n0'] == [10], r)
t.check('it stood in the news once, not once for each', r['most'] == 1, r)
t.check('said again long after, with the chronicle moved on: a line of its own', r['n1'] == [1, 10], r)

# ---------------- what matters most: IMPORTANT ----------------
t.js("TOWN.log.length = 0; TOWN.feed.length = 0; 0")
# (a soldier dies)
dead = t.js("(() => { const a = HS.army.find(a => a.u && hAlive(a.u)); a.u.hp = 0; hSoldierFall(a.u, null); hDownEnd(a, false, false, true); return a.n; })()")
# (the east gate is broken)
t.js("(() => { HS.stock.wood += 80; hGateRaise(1); hGateHurt(1, 1e9); return 1; })()")
# (a flood of small lines after it)
t.js("(() => { for (let k = 0; k < 130; k++) hSay('Someone hums by the fire, the ' + (k + 1) + 'th tune.', '#b9bdd0'); return 1; })()")
imp = t.js("HS.imp.map(e => e.text)")
t.check('a death and a gate are kept in IMPORTANT, and the flood after them is not', any(q.startswith(dead + ' died') for q in imp) and 'The east gate is down!' in imp and not any('hums' in q for q in imp), imp)
t.check('while the chronicle has let them go under the flood (it keeps %d lines)' % t.js("BALANCE_CONFIG.log.most"), not t.js("TOWN.log.some(e => e.text === 'The east gate is down!')"), t.js("TOWN.log.length"))

# ---------------- a raid, on WORD ON THE ROAD and in IMPORTANT ----------------
t.js("(() => { HS.news.length = 0; for (const r of HS.rivals) { r.truce = 0; r.cd = 0; r.out = 0; } HU.truce = {}; TOWN.report = null; TOWN.repq = []; return 1; })()")
for k in range(9):
    t.js("hNews('A cart of salt went by on the road, the %dth.', '')" % (k + 1))
r0 = t.js("(() => { const R = hRaidStart(); return R ? [R.ri, R.n0, R.k] : null; })()")
t.until("HS.raid && HS.raid.seen", 20000, 20)
h = t.js("(() => { const R = HS.raid; return { news: HS.news.filter(q => /against your gate/.test(q[1])).map(q => [q[0], q[1]]), same: HS.news.indexOf(R.news), day: hTownDay(), all: HS.news.length }; })()")
t.check('the horn: the raid is on WORD ON THE ROAD at once, under the day the HUD shows', r0 is not None and len(h['news']) == 1 and h['news'][0][0] == h['day'] and h['same'] >= 0, [r0, h])
t.until("!HS.raid || HS.raid.st === 'on'", 20000, 10)
t.js("(() => { const R = HS.raid; for (const u of R.units) u.gone = true; for (const g of R.groups) g.st = 'out'; return 1; })()")
t.until("!HS.raid", 3000, 10); t.step(5)
e = t.js("(() => ({ news: HS.news.filter(q => /against your gate/.test(q[1])).map(q => [q[0], q[1]]), all: HS.news.length, feed: TOWN.feed.map(f => [f.text, f.life]) }))()")
rv = t.js("(i => [HS.rivals[i].n, HS.rivals[i].hold])(%d)" % r0[0])
t.check('beaten back: the same line now says how it ended, and it is there once', len(e['news']) == 1 and e['news'][0][0] == h['day'] and 'beaten back' in e['news'][0][1] and ('(%d strong, ' % r0[1]) in e['news'][0][1], e['news'])
t.check('a busy day: the board keeps %d lines, the raid among them' % t.js("BALANCE_CONFIG.log.news"), e['all'] == min(10, t.js("BALANCE_CONFIG.log.news")), e['all'])
# ("... is beaten back" is the banner's own line now (6.1): it is in the chronicle and in IMPORTANT, under its banner, and not in the news. The great hint
#  these three follow is the one a siege says, said as the siege says it.)
t.check('"... is beaten back" is told once: by its banner, and kept in the chronicle, not said again in the news', not any('beaten back' in f[0] for f in e['feed']) and any('beaten back' in q for q in t.js("HS.imp.map(q => q.text)")), e['feed'])
t.js("hSay('More of them out of the tents of the old camp! Set the tents alight and no more will come.', '#ff9a8a', { long: 1 }); 0")
long = [f for f in t.js("TOWN.feed.map(f => [f.text, f.life])") if 'out of the tents' in f[0]]
t.check('"More of them out of the tents!" is a great hint: it stands in the news %d ticks, not %d' % (t.js("BALANCE_CONFIG.log.long"), t.js("BALANCE_CONFIG.log.life")), bool(long) and long[0][1] == t.js("BALANCE_CONFIG.log.long"), long)
t.step(t.js("BALANCE_CONFIG.log.life") + 40)
t.js("(() => { for (let k = 0; k < 3; k++) hSay('Somebody sweeps the street, the ' + (k + 1) + 'th broom.', '#b9bdd0'); return 1; })()")
st = t.js("TOWN.feed.map(f => f.text)")
t.check('past the time a line stands, with three newer lines after it, it still stands', any('out of the tents' in q for q in st), st)
t.step(t.js("BALANCE_CONFIG.log.long"))
t.check('and goes in its own time', not any('out of the tents' in f for f in t.js("TOWN.feed.map(f => f.text)")), t.js("TOWN.feed.map(f => f.text)"))
r = t.js("""(() => { TOWN.feed.length = 0; hSay('More of them out of the tents! Set the tents alight and no more will come.', '#ff9a8a', { long: 1 }); hSay('Thorne is beaten back. Their hall could be answered now.', '#ffd35a', { long: 1 });
  hSay('Somebody sweeps the street.', '#b9bdd0'); hSay('The well is drawn.', '#b9bdd0'); return TOWN.feed.map(f => f.text); })()""")
t.check('two great hints at once: the newer stands, the older gives way, so the rest of the news still has two lines of the three', r == ['The well is drawn.', 'Somebody sweeps the street.', 'Thorne is beaten back. Their hall could be answered now.'], r)
# (a second raid that day, by the same warden: a line of its own, that reads as another raid)
t.js("(i => { TOWN.report = null; TOWN.repq = []; const r = HS.rivals[i]; r.cd = 0; r.truce = 0; delete HU.truce[3 + i]; HS.raid = null; return !!hRaidStart('probe', i, 3); })(%d)" % r0[0])
t.until("!HS.raid || HS.raid.st === 'on'", 20000, 10)
t.js("(() => { const R = HS.raid; if (R) { for (const u of R.units) u.gone = true; for (const g of R.groups) g.st = 'out'; } return 1; })()")
t.until("!HS.raid", 3000, 10); t.step(5)
two = t.js("HS.news.filter(q => /against your gate/.test(q[1])).map(q => [q[0], q[1]])")
t.check('two raids by %s the same day: two lines, and they read apart' % rv[0], len(two) == 2 and two[0][1] != two[1][1] and all(q[0] == h['day'] for q in two), two)
# (a peace made while they are on the road: it is word on the road too)
t.js("(() => { TOWN.report = null; TOWN.repq = []; const i = (%d + 1) %% 3, r = HS.rivals[i]; r.cd = 0; r.truce = 0; delete HU.truce[3 + i]; HS.raid = null; return !!hRaidStart(undefined, i); })()" % r0[0])
t.until("HS.raid && HS.raid.seen", 20000, 20)
t.js("hTruce(HS.rivals[HS.raid.ri], 3); 0")
t.until("!HS.raid", 9000, 30); t.step(5)
called = t.js("HS.news.filter(q => /turned for home on the road/.test(q[1])).map(q => q[1])")
t.check('a raid turned home on the road by a peace: the board says so, once', len(called) == 1 and 'the peace held' in called[0], [called, t.js("HS.news.map(q => q[1]).slice(0, 4)")])
t.key('KeyM'); t.step(2); t.key('Tab'); t.step(2); s = said()   # (M is the map now; the war table, where the word on the road is, is one TAB over)
mine = [q for q in s if q.startswith('day ') and ('beaten back' in q or 'turned for home' in q)]
top = [q for q in s if re.match(r'^DAY \d+$', q)]
t.check("WORD ON THE ROAD (M, then TAB) shows them, under the HUD's own day", bool(mine) and all(q.startswith('day %d:' % h['day']) for q in mine), [mine[:3], top[:2]])
t.shot('hearth_log_news.png')
t.key('KeyM'); t.step(2); t.js("closeUI(); 0")

# ---------------- a stronghold taken ----------------
t.js("(() => { G.banner = null; G.bannerQ.length = 0; const r = HS.rivals[2], s = HC.sites[r.site]; hLandOf(s).own = 1; hHoldTake(r); TOWN.report = null; TOWN.repq = []; G.banner = null; G.bannerQ.length = 0; return 1; })()")
imp = t.js("HS.imp.map(e => e.text)")
t.check('the raids, how they ended, and a hall taken are in IMPORTANT too', any('The watch calls it' in q or q.startswith('A horn.') for q in imp) and any('beaten back' in q for q in imp) and any(q.startswith('Taken: ') for q in imp) and any('turn for home' in q for q in imp), imp)
t.key('KeyJ'); t.step(2)
ok = press_tag('btn:sec imp'); s = said(); joined = ' '.join(s)
t.check('QUESTS > IMPORTANT, opened by its tab, shows them, and none of the flood', ok and t.js("HLED.sec.quests") == 'imp' and 'east gate is down' in joined and 'died' in joined and 'Taken:' in joined and 'hums' not in joined, [ok, t.js("HLED.sec.quests"), [q for q in s if len(q) > 12][:12]])
t.shot('hearth_log_important.png')
t.key('KeyJ'); t.step(2); t.js("closeUI(); 0")

# ---------------- kept across a save; an old save without them ----------------
n0 = t.js("HS.imp.length")
t.js("hLog('A line said three times.', '#c9cdd8'); hLog('A line said three times.', '#c9cdd8'); hLog('A line said three times.', '#c9cdd8'); 0")
most = t.js("BALANCE_CONFIG.log.saved | 0")
t.js("G.dirty = true; saveWorld(true)"); L0 = t.js("TOWN.log.map(e => [e.d, e.h, e.text, Math.max(1, e.n | 0)])"); t.pg.wait_for_timeout(800); t.reload(); t.step(3)
L1 = t.js("TOWN.log.map(e => [e.d, e.h, e.text, e.n | 0])"); at = [i for i in range(len(L1)) if L1[i][2] == 'A line said three times.']
t.check('the chronicle is kept across a save and a reload: its newest lines, in their order, each under its day and hour, a line said more than once still counted', len(L0) >= 8 and len(at) == 1 and L1[at[0]][3] == 3 and L1[at[0]:][:most - at[0]] == L0[[q[2] for q in L0].index('A line said three times.'):][:most - at[0]] and most >= 40, [len(L0), len(L1), at, L1[:4], L0[:4]])
r = t.js("[HS.imp.length, HS.imp.some(e => e.text === 'The east gate is down!'), HS.imp.every(e => e.d >= 1 && typeof e.h === 'string')]")
t.check('IMPORTANT is kept across a save and a reload', r[0] == n0 and r[1] and r[2], [n0, r])
r = t.js("(() => { const d = hearthSave(); delete d.imp; hearthLoad(JSON.parse(JSON.stringify(d))); return [Array.isArray(HS.imp), HS.imp.length, HS.news.length]; })()")
t.check('a town saved before IMPORTANT loads with none in it', r[0] and r[1] == 0, r)
r = t.js("""(() => { if (typeof hLogLoad !== 'function') return null; const was = TOWN.log, out = []; for (const d of [undefined, null, 7, 'x', {}, [], [1, null, 'x', [], [2], [2, 'dusk'], [2, 'dusk', 7], [NaN, 5, 'a line', 9, 'x'], [3, 'a very long hour indeed', 'b'.repeat(900), 'c'.repeat(90), 1e9]]]) { hLogLoad(d); out.push(TOWN.log.map(e => [e.d, e.h, e.text.length, String(e.col).length, e.n | 0])); }
  hLogLoad(Array.from({ length: 500 }, (_, i) => [1, 'dusk', 'line ' + i, '#fff', 1])); out.push(TOWN.log.length); render(1); TOWN.log = was; return out; })()""")
t.check('a save from before the chronicle was kept loads with it empty, and junk in one is passed over', bool(r) and all(q == [] for q in r[:6]) and r[6] == [[1, '5', 6, 0, 1], [3, 'a very long ', 600, 9, r[6][1][4]]] and r[7] <= most, r)

# ---------------- (8.13) each line stamped with the hour it was written, through a whole day ----------------
# (a line written every 1500 ticks for a day of the clock, as it turns; what the clock said as each was written is kept
# beside it, and the chronicle's stamp must say the same, then and at the end of the day)
t.js(QUIET + "; 0")
r = t.js("""(() => { TOWN.log.length = 0; G.clock = Math.floor(G.clock) + .97; const rec = [];
  for (let i = 0; i < 24; i++) { for (let k = 0; k < 1500; k++) tick(); const s = 'A line for hour ' + (i + 1) + ' of the day.'; hLog(s, '#b9bdd0'); const e = TOWN.log[0];
    rec.push([s, hTownDay(), hHourWord().toLowerCase(), e.text === s ? e.d : null, e.text === s ? e.h : null]); }
  const now = rec.map(q => { const e = TOWN.log.find(e => e.text === q[0]); return e ? [e.d, e.h] : null; });
  return [rec, now]; })()""")
rec, now = r
hours = sorted(set(q[2] for q in rec))
t.check('a day of lines: each stamped with the day and the hour the clock said as it was written', all(q[3] == q[1] and q[4] == q[2] for q in rec), [q for q in rec if q[3] != q[1] or q[4] != q[2]][:4])
t.check('through every part of the day (dawn, morning, midday, afternoon, dusk, night)', hours == sorted(['dawn', 'morning', 'midday', 'afternoon', 'dusk', 'night']), hours)
t.check('and the stamps still say so at the end of the day (none rewritten by a later line)', all(n is None or (n[0] == q[1] and n[1] == q[2]) for q, n in zip(rec, now)) and sum(1 for n in now if n) >= 12, [(q[0], q[1], q[2], n) for q, n in zip(rec, now) if n and (n[0] != q[1] or n[1] != q[2])][:4])
t.key('KeyJ'); t.step(2)
press_tag('btn:sec log'); s = said()
pairs = [(s[j - 1], q[2]) for q in rec for j in range(1, len(s)) if s[j] == q[0]]
t.check('QUESTS > CHRONICLE draws each beside the hour it was written', len(pairs) >= 5 and all(a == b for a, b in pairs) and len(set(b for a, b in pairs)) >= 2, pairs[:8])
t.shot('hearth_log_hours.png')
t.key('KeyJ'); t.step(2); t.js("closeUI(); 0")
t.done()
