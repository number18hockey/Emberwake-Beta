# Scouting (brief 4.11): one of your folk can go and look at the country (FOLK on the war table, or 5), so a town whose
# soldiers are all abed still learns its ground; and an early goal, SCOUT THE COUNTRY, comes after the first soldier.
# Checked here through the table itself (M, a click on dark ground, a click on FOLK, ENTER): the day waits while you
# look, the card says who goes and how long they will be out ("out and home in about"), the villager leaves the town and
# walks back in at the gate, the ground is put on the map with a telling of two lines or more, all of it is kept when the
# page is closed, the town's last pair of hands is never sent, and one of your folk who is seen runs for home.
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

DRAWN = """(() => { if (!window.__dt) { window.__dt = drawText; drawText = function (c, s, ...a) { if (window.__on) window.__got.push(String(s)); return window.__dt.call(this, c, s, ...a); }; } window.__got = []; window.__on = 1; render(1); render(1); window.__on = 0; return window.__got; })()"""

t = Town()
t.grow(); t.step(2100)   # (the newcomers walk in, and settle to their work)
# (every soldier abed, and the town's earlier goals done: a lodge, a field, a stonecutters' yard, the palisade scouted)
t.js("""(() => { const S = HS, L = (k, kind) => { S.lots[k] = { k: kind, lv: 1, up: 0, b: 0, seed: 5, acc: 0 }; delete S.ruins[k]; }; L('4n', 'lumber'); L('3s', 'farm'); L('-4n', 'mason');
  S.sanct.scout = 1; S.told.scoutHome = 1; for (const a of S.army) { a.tr = 0; a.w = 99999; } G.says = []; G.sayCur = null; closeUI(); TOWN.report = null; TOWN.repq = []; })()""")
g = t.js("(() => { const g = hGoal(); return g && { t: g.t, s: g.s, hint: g.hint, n: g.n, of: g.of, seen: Object.keys(HS.seen).length }; })()")
t.check('after the first soldier, the next goal is SCOUT THE COUNTRY: the war table, dark ground, FOLK or a squad', bool(g) and g['t'] == 'SCOUT THE COUNTRY' and 'FOLK' in g['s'] and 'FOLK' in g['hint'] and g['n'] == g['seen'] < g['of'] == t.js("BALANCE_CONFIG.war.scoutGoal"), g)

# ---------------- the table: dark ground, and who goes ----------------
t.key('KeyM'); t.key('Tab'); t.js("render(1); render(1)")   # (M opens the map; the war table is one tab over: 97-map.js)
o = t.js("[UI.open, hearthSpeed()]")
got = t.js(DRAWN)
t.check('M opens the war table, and the day waits while you look (nothing written to say so: kept plain)', o == ['wartable', 0] and not any('the day waits while you look' in s for s in got), [o, [s for s in got if 'day' in s][:3]])
reg = t.js("(() => { const h = HC.regs.find(R => R.home), R = HC.regs.find(R => !HS.seen[R.id] && Math.abs(R.i - h.i) + Math.abs(R.j - h.j) === 1); return [R.id, R.i, R.j, R.name]; })()")
bx = t.js("(() => { const h = HITS.find(q => q.tag === 'btn:board'), r = cv.getBoundingClientRect(), k = r.width / cv.width * VS.ui; return [r.left + h.x * k, r.top + h.y * k, h.w * k, h.h * k, HREG.cols, HREG.rows]; })()")
t.click(bx[0] + bx[2] * (reg[1] + .5) / bx[4], bx[1] + bx[3] * (reg[2] + .5) / bx[5]); t.js("render(1); render(1)")
sel = t.js("HWT.sel && [HWT.sel.site, HWT.sel.reg, HWT.k]")
t.check('a click on dark ground chooses it, to scout', sel == [-1, reg[0], 'scout'], [sel, reg])
tags = [q[0] for q in t.tags()]
folk = [q for q in t.tags() if q[0].startswith('btn:FOLK ')]
w0 = t.js("hMissionWhy('scout', null, HC.regs[%d], HWT.sq)" % reg[0])
t.check('every soldier abed: no squad can go, but FOLK can, and SEND waits to be told who', bool(folk) and int(folk[0][0].split(' ')[-1]) == t.js("hFolkScouts().length") > 1 and not any(q.startswith('btn:SEND THEM') for q in tags) and w0 == 'choose who goes: a squad, the pack, or one of your folk' and t.js("[0, 1, 2].every(i => !hSquadFitN(i))"), [folk, w0])
t.shot('hearth_scout_card.png')
t.click(folk[0][1], folk[0][2])
got = t.js(DRAWN)
f0 = t.js("(() => { const f = hFolkScout(); return [HWT.sq, f && f.n, HS.folk.length]; })()")
secs = sorted(set(s for s in got if s.startswith('out and home in about ')))
t.check('FOLK clicked: one of your folk goes alone; the card says so, and how long they will be out', f0[0] == 16 and any(s == 'one of your folk, alone: seen, they run for it' for s in got) and len(secs) == 1, [f0, secs])
t.shot('hearth_scout_folk.png')
t.key('Enter'); t.js("render(1); render(1)")
m = t.js("""(() => { const M = HS.missions[HS.missions.length - 1]; return M && { k: M.k, sq: M.sq, fk: M.fk && M.fk.n, inTown: HS.folk.some(f => f === M.fk), folk: HS.folk.length, said: TOWN.feed.map(f => f.text), secs: Math.round((M.t0 + M.tw + M.tb) / 60), tw: M.tw, goal: hGoal().hint }; })()""")
t.check('sent: %s leaves the town, alone' % f0[1], bool(m) and m['k'] == 'scout' and m['sq'] == 16 and m['fk'] == f0[1] and not m['inTown'] and m['folk'] == f0[2] - 1 and any(s.startswith(f0[1] + ' goes out: scouting') for s in m['said']), m)
t.check('as long as the card said: "%s"' % secs[0], secs[0] == 'out and home in about %d s' % m['secs'] and m['tw'] == round(t.js("HMIS.scout.work * BALANCE_CONFIG.war.folk.work")), [secs, m['secs'], m['tw']])
t.check('and the goal says who is out', m['goal'] == f0[1] + ' is out scouting', m['goal'])
rc = [q for q in t.tags() if q[0] == 'btn:RECALL']
if rc:
    t.pg.mouse.move(rc[-1][1] - 60, rc[-1][2]); t.js("render(1); render(1)")
tip = t.js("(TOWN.tip || []).map(l => l[0])")
t.check('on the road, the pointer over them says who went', bool(rc) and any(f0[1] + ' (one of your folk)' in l for l in tip), tip)
t.shot('hearth_scout_road.png')
t.key('KeyM'); t.step(1)

# ---------------- kept when the page is closed ----------------
b = t.js("""(() => { const q = () => HS.missions.map(M => [M.k, M.sq, M.fk && M.fk.n, M.st, M.t0, M.tw, M.tb].join('/')).join(' | '), a = q(), n = HS.folk.length, d = JSON.parse(JSON.stringify(hearthSave())); closeUI(); hearthLoad(d); hearthBegin(false); for (let i = 0; i < 30; i++) tick(); return [a, q(), n, HS.folk.length]; })()""")
t.check('closing the page while they are out loses neither them nor their errand', b[0] == b[1] and b[2] == b[3] and f0[1] in b[1], b)

# ---------------- home ----------------
t.js("TOWN.report = null; TOWN.repq = []; for (const a of HS.army) a.w = 99999")
near = t.until("HS.missions.length && HS.missions[0].st === 'back' && HS.missions[0].t >= HS.missions[0].tb - 60", 20000, 50)
t.js("window.SD = Math.sign(HS.missions[0].x1 - hMid()) || 1")
home = near and t.until("!HS.missions.length", 200, 1)
r = t.js("""((reg, nm) => { const f = HS.folk.find(f => f.n === nm), Rp = [TOWN.report].concat(TOWN.repq).find(q => q && q.title === nm.toUpperCase() + ' IS HOME'); return { seen: !!HS.seen[reg], folk: HS.folk.length, back: !!f, st: f && f.st, gate: f ? Math.round(Math.abs(f.x - (hGateX(SD) + SD * 22))) : -1, rep: Rp && Rp.title, lines: Rp ? Rp.lines.map(l => l[0]) : [], told: HS.told.scouted, goal: hGoal().t }; })(%d, '%s')""" % (reg[0], f0[1]))
t.check('%s comes home: the ground is on the map, and there is a telling of it, two lines or more' % f0[1], home and r['seen'] and bool(r['rep']) and len(r['lines']) >= 2 and r['lines'][0].startswith(reg[3] + ' is on your map'), r)
# (in at the gate, and off to whatever yard wants hands, as anyone new to the town: 'start', or 'come' if none does)
t.check('they walk back in at the gate, one of the town again', r['back'] and r['st'] in ('come', 'start', 'idle') and r['gate'] <= 2 and r['folk'] >= m['folk'] + 1, [r, m['folk']])
t.check('the goal is done: SCOUT THE COUNTRY gives way to the next (BUILD A BLOOMERY)', r['told'] == 1 and r['goal'] == 'BUILD A BLOOMERY', r)
t.step(200); t.js("render(1); render(1)"); t.shot('hearth_scout_home.png')

# ---------------- seen, they run ----------------
s = t.js("""(() => { const S = HS, R = HC.regs.slice().sort((a, b) => HC.sites.filter(q => q.reg === b.id).length - HC.sites.filter(q => q.reg === a.id).length).find(R => !R.home && HC.sites.filter(q => q.reg === R.id).length >= 3); if (!R) return null;
  const n = S.folk.length, ok = hMissionSend('scout', null, R, 16), M = S.missions[S.missions.length - 1]; if (!ok) return { why: hMissionWhy('scout', null, R, 16) };
  const r = Math.random; Math.random = () => .0001; try { hMissionResolve(M); } finally { Math.random = r; } M.st = 'back'; M.t = 0; const res = M.res;
  TOWN.report = null; TOWN.repq = []; M.t = M.tb - 1; tick(); tick(); return { lines: res.lines.map(l => l[0]), hurt: res.hurt, lost: res.lost.length, places: res.lines.length - 2, n, back: S.folk.length, report: TOWN.report && TOWN.report.lines.length }; })()""")
t.check('one of your folk who is seen runs for home: nobody is cut down, and fewer places are looked at', bool(s) and any('was seen, and ran for home' in l for l in s['lines']) and s['hurt'] == 0 and s['lost'] == 0 and s['places'] <= 2 and s['back'] == s['n'] and s['report'] >= 2, s)

# ---------------- never the last pair of hands ----------------
l = t.js("""(() => { const S = HS, keep = S.folk.slice(); S.folk.splice(1); const R = HC.regs.find(R => !R.home && !S.seen[R.id]), w = hMissionWhy('scout', null, R, 16), n = hFolkScouts().length; HWT.sel = null; window.KEEP = keep; return [w, n]; })()""")
t.key('KeyM'); t.key('Tab'); t.js("render(1); render(1)")   # (M opens the map; the war table is one tab over: 97-map.js)
at = t.js("(() => { const R = HC.regs.find(R => !R.home && !HS.seen[R.id]), h = HITS.find(q => q.tag === 'btn:board'), r = cv.getBoundingClientRect(), k = r.width / cv.width * VS.ui; return [r.left + (h.x + h.w * (R.i + .5) / HREG.cols) * k, r.top + (h.y + h.h * (R.j + .5) / HREG.rows) * k]; })()")
t.click(at[0], at[1])
got = t.js(DRAWN)
folk = [q for q in t.tags() if q[0].startswith('btn:FOLK')]
t.check('with one villager left, FOLK cannot be chosen: the town cannot spare its last pair of hands', l == ['the town cannot spare its last pair of hands', 0] and not folk and any(s == 'FOLK 0' for s in got), [l, folk])
t.key('KeyM'); t.step(1)
t.js("(() => { HS.folk.splice(0, HS.folk.length, ...KEEP); hAssign(); })()")
t.done()
