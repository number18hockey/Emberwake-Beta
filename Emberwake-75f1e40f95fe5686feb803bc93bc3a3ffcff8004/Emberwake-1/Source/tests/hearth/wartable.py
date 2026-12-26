# The war table (M): the country on one board, dark where nobody of yours has walked; a squad sent to scout, the pack
# sent to hunt a den, soldiers sent against a camp too strong for them and one they can take; who is out is not at
# the gate; a party called home; a mine taken and what it sends; and all of it kept when the page is closed.
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

t = Town()
t.grow()
t.js("""(() => { HS.lots['1s'] = { k: 'kennel', lv: 3, up: 0, b: 0, seed: 5, acc: 0 }; const mk = (k, xp) => HS.beasts.push({ id: ++HS.bid, n: fpick(HBN), k, xp, hp: 1, role: 'pack', tr: 0, w: 0, kl: 0, u: null, aw: 0 }); mk('hound', 8); mk('boar', 8); mk('bear', 8); })()""")
t.step(200)
t.key('KeyM'); t.step(2); t.key('Tab'); t.step(1); t.js("render(1); render(1)")   # (M opens the map; the war table is one tab over: 97-map.js)
s = t.js("({open: UI.open, seen: Object.keys(HS.seen).length, regs: HC.regs.length, told: HS.told.table, grid: [HREG.cols, HREG.rows]})")
t.check('M, then TAB, opens the war table; only your own vale is known at first', s['open'] == 'wartable' and s['seen'] == 1 and s['regs'] == s['grid'][0] * s['grid'][1] == 49, s)
t.shot('hearth_table_dark.png')
# (each warden's line beside TERMS is said whole: before, 'Dagny musters about 9: could..' was cut)
DRAWN = "(() => { if (!window.__dt) { window.__dt = drawText; drawText = function (c, s, ...a) { if (window.__on) window.__got.push(String(s)); return window.__dt.call(this, c, s, ...a); }; } window.__got = []; window.__on = 1; render(1); render(1); window.__on = 0; return window.__got; })()"
got = t.js(DRAWN); want = t.js("HS.rivals.filter(r => !r.out && !r.truce).map(r => [0, 2, 3].map(i => hRivalRest(r)[i]).filter(Boolean))")
said = ' '.join(got)
t.check("each warden's line on the war table is said whole, not cut (over two lines beside TERMS where it must be)", len(want) >= 2 and all(any(s in said for s in w) for w in want) and not [s for s in got if 'about' in s and s.endswith('..')], [want, [s for s in got if 'about' in s or 'before' in s]])
# (9.9: a rival rested while the raids' own count still runs could not come 'any time': its line and the 'next' line agree)
nx = t.js("(() => { const r = HS.rivals.find(q => !q.out && !q.truce), k = [r.cd, HS.nextRaid]; HS.rivals.forEach(q => { q.was = q.cd; q.cd = 0; }); HS.nextRaid = Math.round(HDAY * .3); const a = hRivalRest(r)[0], N = hNextRaid(r), L = hNextLine()[0]; HS.rivals.forEach(q => { q.cd = q.was; delete q.was; }); HS.nextRaid = k[1]; return [a, N && hNextWhen(N.t), L]; })()")
t.check("a rival rested, with the raids' count still running, is not said to come any time: its line says what the line under the tabs says", bool(nx[1]) and nx[1] != 'could come any time' and nx[1] in nx[0] and nx[1] in nx[2], nx)
t.check('the day waits while you look at it', t.js("hearthSpeed()") == 0, t.js("hearthSpeed()"))

# scouts: a click on dark ground, squad I chosen, SEND
reg = t.js("(() => { const h = HC.regs.find(R => R.home), R = HC.regs.find(R => !HS.seen[R.id] && Math.abs(R.i - h.i) + Math.abs(R.j - h.j) === 1); return [R.id, R.i, R.j]; })()")
at = [q for q in t.tags() if q[0] == 'btn:board'][0]
bx = t.js("(() => { const h = HITS.find(q => q.tag === 'btn:board'), r = cv.getBoundingClientRect(), k = r.width / cv.width * VS.ui; return [r.left + h.x * k, r.top + h.y * k, h.w * k, h.h * k]; })()")
t.click(bx[0] + bx[2] * (reg[1] + .5) / s['grid'][0], bx[1] + bx[3] * (reg[2] + .5) / s['grid'][1]); t.js("render(1); render(1)")
sel = t.js("HWT.sel && [HWT.sel.site, HWT.sel.reg, HWT.k]")
t.check('a click on dark ground chooses it, and all that can be done there is to scout it', sel == [-1, reg[0], 'scout'], [sel, reg])
t.key('Digit1'); t.js("render(1); render(1)"); t.shot('hearth_table_scout.png')
n0 = t.js("HU.list.filter(u => u.team === 0 && !u.dead && !u.gone && u.a).length")
t.key('Enter'); t.step(1)
m = t.js("({n: HS.missions.length, k: HS.missions[0] && HS.missions[0].k, who: HS.missions[0] && HS.missions[0].who.length, away: HS.army.filter(a => a.aw).length, here: HU.list.filter(u => u.team === 0 && !u.dead && !u.gone && u.a).length})")
t.check('squad I goes out: they are on the road, and not at your gate', m['n'] == 1 and m['k'] == 'scout' and m['who'] == 2 and m['away'] == 2 and m['here'] == n0 - 2, [m, n0])

# the pack, to hunt the den in your own vale
# (where your own people stand by a place that is awake, nobody is sent to it from here: you are to lead them. The den is
# the nearest place to the town, and in some countries it lies close enough to a post for that: here it is let sleep first)
# (of the dens in the home vale, the one farthest from the fire: the town's folk and soldiers go about near the nearer,
# and a party sent to a place where your own already stand turns for home, as it should)
den = t.js("(() => { const D = HC.sites.filter(q => q.kind === 'den' && HC.regs[q.reg].home && hSiteHeld(q).length).sort((a, b) => Math.hypot(b.x - hMid(), b.y - HPLAN.fire) - Math.hypot(a.x - hMid(), a.y - HPLAN.fire)), s = D[0] || HC.sites.find(q => q.kind === 'den' && HC.regs[q.reg].home), R = HC.regs[s.reg]; if (hSiteWatched(s)) hSiteDespawn(s); HWT.sel = { site: s.id, reg: s.reg }; HWT.sq = 8; HWT.k = 'hunt'; return {id: s.id, kinds: hMissionKinds(s, R), why: hMissionWhy('hunt', s, R, 8), foe: hMissionFoe('hunt', s), us: hMissionPow(...hMissionWho(8), hSiteType(s, 'hunt')), type: hSiteType(s, 'hunt')}; })()")
t.check('a den can be hunted, and the pack weighs well against beasts', den['kinds'] == ['hunt'] and den['why'] == '' and den['type'] == 'beast' and den['us'] > den['foe'], den)
t.js("render(1); render(1)"); t.shot('hearth_table_hunt.png')
t.js("hTableSend()")
t.check('the pack goes too: two parties on the roads', t.js("HS.missions.length") == 2 and t.js("HS.beasts.filter(b => b.aw).length") == 3, t.js("JSON.stringify(HS.missions.map(M => [M.k, M.sq, M.who.length, M.pk.length]))"))

# written down with parties out, and read back
b = t.js("(() => { const d = JSON.parse(JSON.stringify(hearthSave())), q = () => HS.missions.map(M => [M.k, M.site, M.reg, M.sq, M.who.map(a => a.n).join(), M.pk.map(b => b.n).join(), M.st].join('/')).join(' | '), a = q(); closeUI(); hearthLoad(d); hearthBegin(false); for (let i = 0; i < 30; i++) tick(); return [a, q(), HS.army.filter(a => a.aw).length, HS.beasts.filter(b => b.aw).length]; })()")
t.check('closing the page with parties out loses neither them nor their errand', b[0] == b[1] and b[2] == 2 and b[3] == 3, b)

# they come home
t.check('in time both come home', t.until("!HS.missions.length", 16000, 50), t.js("JSON.stringify(HS.missions.map(M => [M.k, M.st, M.t]))"))
t.step(120); t.js("render(1); render(1)"); t.shot('hearth_table_home.png')
r = t.js("({seen: !!HS.seen[%d], den: (HS.land[%d] || {}).c > 0, away: HS.army.filter(a => a.aw).length + HS.beasts.filter(b => b.aw).length, report: TOWN.report && TOWN.report.title, queued: TOWN.repq.length, news: HS.news.map(q => q[1])})" % (reg[0], den['id']))
t.check('the scouted ground is on the map, nobody is still away, and there is a telling of it', r['seen'] and r['away'] == 0 and bool(r['report']), r)
t.check('the den is quiet (or the pack was thrown back, and it is word on the road either way)', r['den'] or any('den' in q or 'wallow' in q or 'cave' in q for q in r['news']), r)

# odds: a camp, and how the numbers are weighed
c = t.js("""(() => { for (const R of HC.regs) HS.seen[R.id] = 1; const s = HC.sites.filter(q => q.kind === 'camp').sort((a, b) => b.lv - a.lv)[0], R = HC.regs[s.reg]; const W = hMissionWho(1), foe = hMissionFoe('raid', s), us = hMissionPow(W[0], W[1], 'men');
  return {kinds: hMissionKinds(s, R), foe, us, odds: hOdds(us / foe), word: hOddsWord(hOdds(us / foe)), all: hOdds(hMissionPow(...hMissionWho(15), 'men') / foe)}; })()""")
t.check('a camp can be raided or burned; two soldiers alone are weighed as too few, and everyone together weighs better', c['kinds'] == ['raid', 'burn'] and c['odds'] < .5 and c['all'] > c['odds'], c)
m = t.js("(() => { const bl = hMissionPow(HS.army.filter(a => a.c === 'blade'), [], 'men'), bw = hMissionPow(HS.army.filter(a => a.c === 'blade'), [], 'walls'), pb = hMissionPow(HS.army.filter(a => a.c === 'pike'), [], 'beast'), pm = hMissionPow(HS.army.filter(a => a.c === 'pike'), [], 'men'); return [bl > bw, pb > pm]; })()")
t.check('who goes matters: blades are worth more against men, pikes against beasts', m == [True, True], m)

# a party called home before it gets there
rc = t.js("(() => { const s = HC.sites.filter(q => q.kind === 'camp')[0], R = HC.regs[s.reg], ok = hMissionSend('raid', s, R, 2); for (let i = 0; i < 200; i++) tick(); const M = HS.missions[0]; hMissionRecall(M); return [ok, M.st, M.tb]; })()")
t.check('a party on the road can be called home', rc[0] and rc[1] == 'back' and rc[2] <= 260, rc)
t.check('and comes back as it went', t.until("!HS.missions.length", 2000, 20) and t.js("HS.army.filter(a => a.aw).length") == 0, t.js("JSON.stringify(HS.missions.map(M => [M.k, M.st, M.t, M.tb]))"))

# a mine taken, and what it sends
mn = t.js("""(() => { TOWN.report = null; TOWN.repq = []; const s = HC.sites.find(q => q.kind === 'mine'); if (!s) return null; const R = HC.regs[s.reg], L = hLandOf(s); L.c = worldDays(); L.n = 0; L.left = null;
  const ok = hMissionSend('take', s, R, 4), M = HS.missions[0]; M.t = M.t0 + M.tw - 1; tick(); tick(); return {ok, own: L.own, name: hSiteName(s), ore: (HS.stock.ore = 5, hNewDay(hTownDay() + 30), HS.stock.ore)}; })()""")
t.check('a quiet mine can be taken by a squad, and sends ore home each morning (the forge makes iron of it)', mn is None or (mn['ok'] and mn['own'] == 1 and mn['name'] == 'your mine' and mn['ore'] > 5), mn)
t.done()
