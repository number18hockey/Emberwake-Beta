# The others on the road: three wardens, each with a name, a hall and a temper of their own; a raid that comes up the
# road and is fought at the gate; the telling of it afterwards; a rider with terms, and what a peace is worth;
# their growing and their quarrels, as word on the road; and a hall taken, whose carts then come to you.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

t = Town()
t.grow(); t.step(200)
rv = t.js("HS.rivals.map(r => ({n: r.n, hold: r.hold, trait: r.trait, str: r.str, col: r.col, site: HC.sites[r.site] && HC.sites[r.site].kind, home: HC.regs[HC.sites[r.site].reg].home}))")
t.check('three other wardens, each with a name, a hall of their own somewhere in the country, and a temper',
        len(rv) == 3 and len({r['n'] for r in rv}) == 3 and len({r['hold'] for r in rv}) == 3 and all(r['site'] == 'hold' and not r['home'] and r['trait'] in ('bold', 'wary', 'sly', 'cruel') for r in rv), rv)
other = t.other(); other.wait_for_function("typeof HS !== 'undefined' && !!HS && HS.rivals.length === 3", timeout=60000)
rv2 = other.evaluate("HS.rivals.map(r => r.n + ' of ' + r.hold + ', ' + r.trait).join('; ')"); other.close()
t.check('another visitor meets other wardens: they are made afresh for each town', rv2 != '; '.join(r['n'] + ' of ' + r['hold'] + ', ' + r['trait'] for r in rv), rv2)

# a raid
t.check('a raid sets out for your gate', t.js("hRaidStart()") is not False and t.js("!!HS.raid"), t.js("HS.raid && [HS.raid.k, HS.raid.n0, HS.raid.groups.length]"))
who = t.js("HS.rivals[HS.raid.ri].n")
t.check('they come up the road and the fight is joined', t.until("!HS.raid || HS.raid.st === 'on'", 12000, 20), t.js("HS.raid && HS.raid.st"))
t.step(120); t.js("render(1); render(1)"); t.shot('hearth_raid_fight.png')
t.check('it ends, one way or the other', t.until("!HS.raid", 30000, 50), t.js("HS.raid && [HS.raid.st, HS.raid.onT]"))
t.step(200)
rep = t.js("TOWN.report && ({title: TOWN.report.title, lines: TOWN.report.lines.map(l => l[0])})")
t.check('a telling of it stands afterwards: who came, how many fell, and what it cost you', bool(rep) and rep['title'] in ('THE RAID IS BROKEN', 'THEY ARE GONE', 'THE HEARTH WAS SACKED') and who in rep['lines'][0], rep)
t.js("render(1); render(1)"); t.shot('hearth_raid_report.png')
news = t.js("HS.news.map(q => q[1])")
t.check('and it is word on the road', any(who in q for q in news), news)

# a rider with terms
t.js("TOWN.report = null; TOWN.repq = []; Object.assign(HS.stock, { wood: 250, stone: 250, food: 150, iron: 90, ember: 20 }); hEnvoy(HS.rivals[0], 'tribute')"); t.step(5); t.js("render(1); render(1)")
tags = [q for q in t.tags() if q[0] in ('btn:PAY', 'btn:REFUSE')]
t.check('a rider comes with terms, to pay or to refuse', t.js("!!TOWN.ask") and len(tags) == 2, [t.js("TOWN.ask && TOWN.ask.title"), [q[0] for q in t.tags()][-6:]])
t.shot('hearth_raid_rider.png')
# (the rider's question gone once it is answered: another may follow it from the queue, a question of its own)
q0 = t.js("TOWN.ask && TOWN.ask.title")
t.click(tags[0][1], tags[0][2]); t.step(5)
p = t.js("({ask: TOWN.ask === null ? false : !!(TOWN.ask && TOWN.ask.title === %s && TOWN.ask.opts.some(o => o[0].includes('PAY'))), now: TOWN.ask && TOWN.ask.title, truce: HS.rivals[0].truce, day: hTownDay(), flag: HU.truce[3], wood: HS.stock.wood})" % json.dumps(q0))
t.check('paying buys days of peace with that warden', not p['ask'] and p['truce'] > p['day'] and p['flag'] == 1 and p['wood'] < 250, p)
b = t.js("(() => { const r = HS.rivals[0], g = r.grudge; hTruceBreak(r); return [r.truce, r.grudge - g, HU.truce[3] || 0]; })()")
t.check('breaking it is held against you', b[0] == 0 and b[1] >= 3 and b[2] == 0, b)

# a peace made while their people are already at the gate
n0 = t.js("(() => { TOWN.report = null; TOWN.repq = []; const r = HS.rivals[0]; r.cd = 0; r.truce = 0; delete HU.truce[3]; HS.raid = null; return [HS.raids, !!hRaidStart(undefined, 0)]; })()")
t.until("HS.raid && HS.raid.st === 'on'", 14000, 20); t.step(60)
t.js("hTruce(HS.rivals[0], 3)")
ok = t.until("!HS.raid", 9000, 30)
c = t.js("({raids: HS.raids, left: HU.list.filter(u => u.raid && !u.gone && !u.dead).length, doused: HS.doused | 0, truce: HS.rivals[0].truce > hTownDay()})")
t.check('a peace made while their people are at your gate calls them home: nothing is sacked, and no battle is counted', n0[1] and ok and c['raids'] == n0[0] and c['left'] == 0 and c['doused'] == 0 and c['truce'], [n0, ok, c])

# a raid that will not end by itself
t.js("(() => { TOWN.report = null; TOWN.repq = []; const r = HS.rivals[2]; r.cd = 0; r.truce = 0; delete HU.truce[5]; hRaidStart('probe', 2); })()")
t.until("HS.raid && HS.raid.st === 'on'", 14000, 20)
t.js("(() => { const R = HS.raid; for (const u of R.units) { u.brain = null; u.sq = null; u.maxhp = u.hp = 99999; } R.onT = BALANCE_CONFIG.raid.giveUp - 20; })()")
ok = t.until("!HS.raid", t.js("BALANCE_CONFIG.raid.sack.out + 700"), 10)   # (given up at raid.giveUp; the last of them is counted gone sack.out ticks after, or a little later if still in sight)
t.check('no raid lasts for ever: whoever would not leave is counted as slipped away, and it is over', ok and t.js("HU.list.filter(u => u.raid && !u.gone && !u.dead).length") == 0, [ok, t.js("HS.raid && [HS.raid.st, HS.raid.onT]")])
t.js("TOWN.report = null; TOWN.repq = []; G.banner = null; G.bannerQ.length = 0")

# their growing, and their quarrels
s0 = t.js("HS.rivals.map(r => r.str)")
t.js("(() => { TOWN.ask = null; for (let d = 1; d <= 8; d++) { hNewDay(hTownDay() + d); TOWN.ask = null; } })()")
s1 = t.js("HS.rivals.map(r => r.str)"); news = t.js("HS.news.map(q => q[1])")
t.check('left alone, they grow stronger by the day', sum(s1) > sum(s0), [s0, s1])
t.check('and what they do to each other, and to the country, is heard of', len(news) >= 3, news)

# however many are held in their halls, a save keeps them all
n = t.js("(() => { const S = HS, was = JSON.parse(JSON.stringify(hTiesSave())), q = JSON.parse(JSON.stringify(was)); q.held = [...Array(14).keys()].map(i => [i % 3, 'Wat' + i, 20 + i % 8]); hTiesLoad(S, q); const n = hTies().held.length; hTiesLoad(S, was); return [n, hTies().held.length, was.held.length]; })()")
t.check('fourteen of yours held in their halls are fourteen when the town is opened again', n[0] == 14 and n[1] == n[2], n)

# a hall taken
t.js("hTies().held.push([1, 'Wat', 21], [2, 'Moll', 22]); 0")   # (one of yours is held there, and one in another hall)
r = t.js("(() => { G.banner = null; G.bannerQ.length = 0; const r = HS.rivals[1], s = HC.sites[r.site]; hLandOf(s).own = 1; hHoldTake(r); return {out: r.out, held: hSiteHeld(s).length, banner: G.banner && G.banner.text, name: r.hold.toUpperCase()}; })()")
t.check('a hall whose fire you put out is yours', r['out'] == 1 and r['held'] == 0 and r['name'] in (r['banner'] or ''), r)
HELD = "[['Wat', 'Moll', 'Per'].map(n => { const f = HS.folk.find(f => f.n === n); return f ? f.st : ''; }), hTies().held.map(h => h[1]), TOWN.log.map(e => e.text).filter(s => /home from .*, free\\.$/.test(s)).length]"
h = t.js(HELD)
t.check('whoever of yours was held there is free, and comes home; one held elsewhere is not', h == [['come', '', ''], ['Moll'], 1], h)
t.js("hTies().held.push([1, 'Per', 23]); 0")   # (a town in which that hall was taken before anybody was let go; or somebody brought there as it fell)
c = t.js("(() => { Object.assign(HS.stock, { wood: 10, stone: 10, food: 10, iron: 10, ember: 0 }); hNewDay(hTownDay() + 20); TOWN.ask = null; return HS.stock.wood; })()")
t.check('its carts come in to you each morning', c > 10, c)
h = t.js(HELD)
t.check('and by the next morning nobody of yours is held there any more', h[0][2] == 'come' and h[1] == ['Moll'] and h[2] == 2, h)
t.check('it comes against you no more', t.js("(() => { for (let i = 0; i < 12; i++) { HS.raid = null; hRaidStart(); if (HS.raid && HS.raid.ri === 1) return false; } HS.raid = null; return true; })()"))
e = t.js("(() => { G.bannerQ.length = 0; G.banner = null; for (const r of HS.rivals) if (!r.out) { hLandOf(HC.sites[r.site]).own = 1; hHoldTake(r); } return [HS.rivals.every(r => r.out), [G.banner].concat(G.bannerQ || []).filter(Boolean).map(b => b.text)]; })()")
t.check('when every hall burns your fire the country is yours', e[0] and 'THE COUNTRY IS YOURS' in e[1], e)
t.done()
