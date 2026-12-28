# The fallen (brief 4, phase 1: item 1.6). A soldier's death is a moment: a card of their own (name, days served, deeds,
# where they fell), a marker in the burial ground, a blow to their squad's heart and the town's, and the name on the
# roll. The raid's card names the cost in red on a line of its own (8.14: a raid's end is told by its card alone, with no
# banner of the same words); companions count in every summary and the summary
# never says everyone stands while someone lies abed; a newcomer never takes a recent dead name; a promotion earned in
# a raid waits for the report card.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

RAID = """(k => { const S = HS; S.raid = null; for (const r of S.rivals) { r.cd = 0; r.truce = 0; r.out = 0; } for (let i = 3; i < 9; i++) delete HU.truce[i]; const R = hRaidStart(k, 0); if (!R) return null;
  for (const g of R.groups) { g.wait = 0; g.x = hGateX(g.side) + g.side * 300; g.y = 184; g.pi = g.pts.length; } for (let i = 0; i < 40 && R.st !== 'on'; i++) tick(); return [R.k, R.n0, R.st, R.units.length]; })"""
# a soldier falls where they stand: dead, as a raid's blow would leave them
KILL = """(a => { const u = a.u; if (!u) return 'no unit'; hFell(u, null); return u.dead && !u.a && !HS.army.includes(a) ? 'dead' : 'still with us'; })"""

t = Town()
t.grow(); t.step(200)
t.js("HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; HS.witch.told.bolt = 1; HS.day = Math.max(HS.day, 3); HS.army.forEach((a, i) => { a.tr = 0; a.day = 1; a.k = 3; if (!a.n) a.n = ['Aldous', 'Gwil', 'Tamsin', 'Bryn', 'Orla', 'Wat'][i]; if (a.u) a.u.name = a.n; }); for (let i = 0; i < 60; i++) tick(); TOWN.report = null; TOWN.repq = []")
D = t.js("BALANCE_CONFIG.death")
t.check('a death has its numbers in BALANCE_CONFIG.death', all(k in D for k in ('squad', 'town', 'card', 'recent')), D)
t.check("a soldier's record keeps the day they took up arms and the raids they stood", t.js("HS.army.every(a => 'day' in a && 'raids' in a)"), t.js("HS.army.map(a => [a.n, a.day, a.raids])"))

# ---------------- a death out of a raid: the card, the grave, the heart ----------------
m0 = t.js("HU.list.filter(u => u.team === 0 && u.a && hAlive(u)).map(u => [u.a.sq, u.mor])")
who = t.js("(() => { const a = HS.army.find(a => a.u && hAlive(a.u) && a.c === 'pike'); a.u.mor = 80; for (const o of HU.list) if (o.a) { o.mor = 80; o.sawIt = hDist(o, a.u) <= 90 ? 1 : 0; } return [a.n, a.sq]; })()")
res = t.js("(%s)(HS.army.find(a => a.n === %s))" % (KILL, json.dumps(who[0])))
t.check('a soldier can die', res == 'dead', res)
rep = t.js("TOWN.report ? [TOWN.report.title, TOWN.report.lines.map(l => l[0])] : (TOWN.repq[0] ? [TOWN.repq[0].title, TOWN.repq[0].lines.map(l => l[0])] : null)")
t.check('their death is a card of its own: name, class and squad, days under arms, deeds, where they fell', rep is not None and rep[0] == who[0].upper() + ' IS DEAD' and any('pikeman' in l or 'pike' in l for l in rep[1]) and any('under arms' in l for l in rep[1]) and any('put down' in l for l in rep[1]) and any(l.startswith('fell ') for l in rep[1]), rep)
mor = t.js("HU.list.filter(u => u.team === 0 && u.a && hAlive(u)).map(u => [u.a.sq, u.mor, u.sawIt])")
t.check("the squad's heart takes the greater blow, the town's the lesser (and whoever stood near enough to see it, eight more)", all((80 - m) == (D['squad'] if sq == who[1] else D['town']) + 8 * near for sq, m, near in mor), mor)
roll = t.js("[HS.fallen.length, HS.fallen[HS.fallen.length - 1], HS.army.some(a => a.n === %s)]" % json.dumps(who[0]))
t.check('the name is on the roll of the fallen and off the army', roll[0] >= 1 and roll[1][0] == who[0] and not roll[2], roll)
grave = t.js("(() => { const n = HS.fallen.length, g = hGraveAt(n - 1), key = hKindOn('healer') || HKEEP, B = hLotBox(key, (HS.lots[key] || {}).lv || 1); return [n, g, B, hGraveTip(g[0], g[1])]; })()")
t.check("a marker stands in the burial ground by the healer's lot (or the Keep's), one for each of the fallen, and it says whose it is", grave[1][1] < grave[2][1] and grave[1][0] >= grave[2][0] and grave[1][0] <= grave[2][2] and grave[3].startswith(who[0]), grave)
drew = t.js("(() => { TOWN.camX = hGraveAt(0)[0]; TOWN.camY = hGraveAt(0)[1]; TOWN.snap = 1; let n = 0; const o = CanvasRenderingContext2D.prototype.fillRect; CanvasRenderingContext2D.prototype.fillRect = function (x, y, w, h) { if (this.fillStyle === '#4a4650') n++; return o.apply(this, arguments); }; render(1); CanvasRenderingContext2D.prototype.fillRect = o; return n; })()")
t.check('the markers are drawn on the ground', drew >= 2, drew)
t.js('render(1); render(1)'); t.shot('hearth_fallen_card.png')
t.js("TOWN.report = null; TOWN.repq = []")

# ---------------- names stay unique among the living and the recent dead ----------------
names = t.js("(() => { const out = []; for (let i = 0; i < 12; i++) { hFolkCome(); out.push(HS.folk[HS.folk.length - 1].n); } return out; })()")
used = t.js("[...hNamesUsed()]")
t.check('a newcomer never takes the name of a recent dead soldier, nor of anyone living', who[0] not in names and len(set(names)) == len(names), (who[0], names))
t.js("HS.folk.splice(HS.folk.length - 12, 12); hAssign()")

# ---------------- a death in a raid: the red line, the summary, the companions, the promotion ----------------
t.js("for (const a of HS.army) if (a.u) a.u.mor = 90; HS.kin = HS.kin || []; G.banner = null; G.bannerQ.length = 0; TOWN.report = null; TOWN.repq = []")
r = t.js("(%s)('probe')" % RAID)
t.check('a probe is called', r is not None and r[2] == 'on', r)
t.step(10)
second = t.js("(() => { const a = HS.army.find(a => a.u && hAlive(a.u) && a.c === 'bow'); return a ? a.n : null; })()")
res2 = t.js("(%s)(HS.army.find(a => a.n === %s))" % (KILL, json.dumps(second)))
t.check('a soldier falls in the raid', res2 == 'dead', res2)
q = t.js("[TOWN.report && TOWN.report.title, TOWN.repq.length, (HS.raid.cards || []).length]")
t.check('in a raid the death card waits: no card while the fight is on', q[0] is None and q[1] == 0 and q[2] == 1, q)
prom = t.js("(() => { const a = HS.army.find(a => a.u && hAlive(a.u)); a.xp = HRANK_XP[1] - .1; const n0 = TOWN.feed.length, f0 = TOWN.feed.map(f => f.text); hXp(a, a.u, 1); return [a.n, hRankOf(a), (HARMY.promQ || []).length, TOWN.feed.map(f => f.text).filter(s => s.indexOf('has earned it') >= 0 && f0.indexOf(s) < 0).length]; })()")
t.check('a promotion earned in the raid is theirs at once, but its words wait for the report', prom[1] == 1 and prom[2] == 1 and prom[3] == 0, prom)
t.js("HS.raid.dead = HS.raid.n0; for (const u of HS.raid.units) if (hAlive(u)) { u.hp = 0; u.dead = true; u.deadT = 0; } for (let i = 0; i < 40; i++) tick()")
ended = t.until("!HS.raid || HS.raid.st === 'end'", 2400, 10)
t.check('the raid ends', ended, t.js("HS.raid && HS.raid.st"))
rep = t.js("TOWN.report ? [TOWN.report.title, TOWN.report.lines.map(l => l[0])] : null")
t.check("the raid's report names the dead", rep is not None and any(l.startswith('dead: ') and second in l for l in rep[1]), rep)
t.check("the report never says every one of yours is on their feet while one of them died", rep is not None and not any('every one of yours is on their feet' in l for l in rep[1]), rep and rep[1])
red = t.js("TOWN.report ? TOWN.report.lines.filter(l => l[0].indexOf('dead: ') === 0) : null")
t.check("the raid's card names the cost in red, on a line of its own", red is not None and len(red) == 1 and red[0][0] == 'dead: ' + second and red[0][1] == '#ff6b6b', red)
off = ([l for l in rep[1] if l.startswith('off them: ')] or [''])[0]
beat = t.js("TOWN.log.filter(e => / beaten back/.test(e.text)).map(e => e.text)")
t.check('and the chronicle keeps what was taken off them, for whoever has no cards come up', off != '' and bool(beat) and off[len('off them: '):].split(', now')[0].replace(', ', ' and ') in beat[0], [off, beat[:1]])
ban = t.js("G.banner ? [G.banner.text, G.banner.sub] : null")
t.check('and no banner says the same words over it (8.14)', ban is None or ban[0] != 'THE RAID IS BROKEN', ban)
cards = t.js("TOWN.repq.map(r => r.title)")
t.check('the death card that waited comes after the report', (second.upper() + ' IS DEAD') in cards, cards)
feed = t.js("TOWN.feed.map(f => f.text).filter(s => s.indexOf('has earned it') >= 0)")
t.check("the promotion's words come once the raid is told", len(feed) >= 1 and prom[0] in feed[0] and t.js("(HARMY.promQ || []).length") == 0, feed)
t.js('render(1); render(1)'); t.shot('hearth_fallen_banner.png')
t.js("TOWN.report = null; TOWN.repq = []; G.banner = null")

# ---------------- the summary counts companions, and the abed ----------------
line = t.js("(() => { const L = { fell: [] }; for (const a of HS.army) a.w = 0; const a = hFeetLine(L); HS.army[0].w = 2000; const b = hFeetLine(L); HS.army[0].w = 0; return [a && a[0], b && b[0], HS.beasts.filter(b => b.role === 'pack' || b.role === 'heel').length, HS.kin.length]; })()")
t.check("'every one of yours is on their feet' counts the soldiers and the companions", line[0] and line[0].startswith('every one of yours is on their feet: ') and 'soldier' in line[0] and (line[2] == 0 or 'beast' in line[0]) and (line[3] == 0 or 'emberkin' in line[0]), line)
# (4.12: every soldier's real state, by name: the one abed, and for how long, and the rest on their feet; never 'every one')
names = t.js("HS.army.map(a => a.n)")
t.check("with one abed the summary says so instead: who is abed and for how long, and who is up, by name", line[1] and line[1].startswith('abed: ' + names[0] + ' (') and 'every one' not in line[1] and all(n in line[1] for n in names), [line[1], names])

# ---------------- an emberkin's end is told like a soldier's ----------------
kin = t.js("(() => { if (!HS.kin.length) { HS.stock.ember = (HS.stock.ember | 0) + 20; HS.fire = Math.max(HS.fire, 3); hKindle(); for (let i = 0; i < 10; i++) tick(); } const k = HS.kin[0]; if (!k || !k.u) return null; HS.raid = null; const R = hRaidStart('probe', 0); if (!R) return null; for (const g of R.groups) { g.wait = 0; g.x = hGateX(g.side) + g.side * 300; g.y = 184; g.pi = g.pts.length; } for (let i = 0; i < 40 && R.st !== 'on'; i++) tick(); k.u.hp = 0; k.u.dead = true; k.u.deadT = 0; for (let i = 0; i < 10; i++) tick(); return [k.n, R.log.fell.slice(), k.out ? 1 : 0]; })()")
t.check("an emberkin that goes out in a raid is on the raid's roll of the fallen", kin is None or (kin[2] == 1 and any(kin[0] in f for f in kin[1])), kin)
t.js("if (HS.raid) { for (const u of HS.raid.units) if (hAlive(u)) { u.hp = 0; u.dead = true; u.deadT = 0; } }")
t.until("!HS.raid || HS.raid.st === 'end'", 2400, 10)

# ---------------- the record survives a save ----------------
before = t.js("[HS.fallen.length, HS.army.map(a => [a.n, a.day, a.raids])]")
t.js("G.dirty = true; saveWorld(true)"); t.pg.wait_for_timeout(800); t.reload(); t.step(3)
after = t.js("[HS.fallen.length, HS.army.map(a => [a.n, a.day, a.raids])]")
t.check('the roll of the fallen and each soldier’s record (day joined, raids stood) survive a save and a reload', before == after, (before, after))
t.done()
