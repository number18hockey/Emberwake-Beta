# Soldiers, deeper: each squad's drill (I a rabble to IV war-wise) and what it changes in a fight, drilling at the barracks,
# the armoury (arms and armour for everyone at once, and how they look), the medic, the arts each rank teaches, the army's
# page in the town book, and all of it written down and read back (and a town from before drills read sensibly).
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

LOT = "((k, kind, lv) => { HS.lots[k] = { k: kind, lv, up: 0, b: 0, seed: 5, acc: 0 }; delete HS.ruins[k]; hDirty(); })"
t = Town()
t.grow(); t.step(200)
d = t.js("[HS.sq.slice(0, 3).map(q => q.dl), HARMY.q.slice(0, 3).map(q => q.dl), HS.arms]")
t.check('a new town\'s squads are a rabble (drill I), with bronze arms and padded coats', d[0] == [1, 1, 1] and d[1] == [1, 1, 1] and d[2] == {'w': 0, 'a': 0}, d)

# whom they go for: a rabble's bow shoots whoever is nearest; a drilled one chooses the archer behind the shield
p = t.js("""(() => { const b = HS.army.find(a => a.c === 'bow').u, q = b.sq, x = b.x, y = b.y;
  const s = hRaider('shield', x + 60, y, 3, 0, 1, 0, {}), r = hRaider('archer', x + 110, y + 4, 3, 0, 1, 0, {}); HU.truce = {}; hGridBuild();
  const pick = dl => { q.dl = dl; const o = hPick(b, q, 240); return o === s ? 'shield' : o === r ? 'archer' : String(o && o.kit); };
  const out = [pick(1), pick(2)]; s.gone = r.gone = true; q.dl = HS.sq[q.slot].dl; return out; })()""")
t.check('a rabble\'s bow shoots the nearest; a drilled squad\'s bow picks the archer over the shield', p == ['shield', 'archer'], p)

# drilling: what it costs, how long, what stands in the way of the higher drills
t.js("Object.assign(HS.stock, { wood: 300, food: 300, iron: 80, planks: 40, steel: 20, relics: 2 })")
f0 = t.js("HS.stock.food")
ok = t.js("hDrill(0)")
t.check('squad I goes to the yard to drill: it is paid for, and takes time', ok and t.js("HS.sq[0].dt") == 2 and t.js("HS.stock.food") == f0 - 30 and t.js("HS.sq[0].dl") == 1, [ok, t.js("[HS.sq[0].dt, HS.stock.food, f0 = %d]" % f0)])
t.js("HS.sq[0].dp = .995; HUI.toasts.length = 0"); t.step(120)
d = t.js("[HS.sq[0].dl, HS.sq[0].dt, HARMY.q[0].dl, HUI.toasts.map(q => q.title).join('|'), TOWN.feed.map(f => f.text).join('|'), TOWN.log.some(e => / now: it /.test(e.text))]")
# (6.1, one event, one message: told once, by its toast if one can come up now, else by its line of news; the chronicle has the line)
t.check('in time the drill is learned: squad I is drilled now, and the town is told, once (by a toast, or by a line of news)', d[0] == 2 and d[1] == 0 and d[2] == 2 and (('DRILL II' in d[3]) != (' now: it ' in d[4])) and d[5], d)
w = t.js("[(HS.sq[0].dl = 2, hDrillWhy(0)), (HS.sq[0].dl = 3, hDrillWhy(0)), (HS.sq[0].dl = 4, hDrillWhy(0))]")
t.check('drill III can be taught at a barracks; IV needs the barracks raised to a stone barracks; and after IV there is nothing more', w[0] == '' and w[1].startswith('needs the barracks raised to a STONE BARRACKS (RAISE: ') and 'as well drilled' in w[2], w)   # (8.3: with its price)

# under arrows: drilled shields go up; a war-wise squad makes a shield wall, and arrows hurt a third behind it
t.js("HS.army.find(a => a.c === 'blade' && a.sq === 1).sq = 0; HS.sq[0].dl = 2"); t.step(60)
b = t.js("""(() => { const q = HARMY.q[0], u = q.units.find(o => o.sh > 0 && hAlive(o)); q.arrT = 0; hHit(null, u, 1, { arrow: 1, ang: 0 }); return q.arrT > HU.t; })()""")
t.step(40)
up = t.js("HARMY.q[0].units.filter(u => u.sh > 0 && u.brace).length")
t.check('an arrow on a squad puts its shields up (a drilled squad)', b and up >= 1, [b, up, t.js("HARMY.q[0].ord")])
w = t.js("""(() => { HS.sq[0].dl = 4; const q = HARMY.q[0]; q.dl = 4; q.arts = {}; q.arrT = HU.t + 100; hSquadArts(q); const u = q.units.find(o => o.sh > 0 && hAlive(o)); u.inv = 0; const hp = u.hp, s = u.sh; u.sh = 0;
  const d = hHit(null, u, 30, { arrow: 1, ang: u.ang + Math.PI }); u.sh = s; u.hp = hp; return [q.wallT > HU.t, Math.round(d)]; })()""")
t.check('a war-wise squad under arrows makes a shield wall, and an arrow does a third of its harm behind it', w[0] and 0 < w[1] <= 30 * .35 * (1 - 0.0) + 1, w)

# the armoury: iron arms need a forge; then everyone hits harder and carries iron; plate is drawn as plate
w0 = t.js("hArmsWhy('w')")
t.js(LOT + "('-4n', 'forge', 2)"); t.js("Object.assign(HS.stock, { wood: 100, iron: 120, steel: 60 })")
dm0 = t.js("HS.army.find(a => a.c === 'blade').u.dm")
ok = t.js("hArmsUp('w') && (hOrderDone(HS.orders[HS.orders.length - 1]), true)"); t.step(40)   # (made at the forge for a while: works.py times it; here it is finished at once)
a = t.js("(() => { const a = HS.army.find(a => a.c === 'blade'); return [a.u.dm, a.u.look.w && a.u.look.w.id, HS.arms.w]; })()")
t.check("better arms need a forge (named as the BUILD list names it: a bloomery raised to a blacksmith's forge); with one, every soldier strikes a sixth harder and carries iron", w0.startswith("needs a BLOOMERY raised to a BLACKSMITH'S FORGE (BUILD: ") and ok and abs(a[0] / dm0 - 1.16) < .01 and a[1] == 'iron_sword' and a[2] == 1, [w0, ok, dm0, a])
t.js(LOT + "('-4n', 'forge', 3)"); ok = t.js("hArmsUp('a') && (hOrderDone(HS.orders[HS.orders.length - 1]), hArmsUp('a')) && (hOrderDone(HS.orders[HS.orders.length - 1]), true)"); t.step(40)
a = t.js("(() => { const a = HS.army.find(a => a.c === 'blade'), b = HS.army.find(a => a.c === 'bow'); return [HS.arms.a, a.u.look.S === SK[hSoldierSk(a)], hSoldierSk(a) >= 28 + 2 * HCLS_K.length * 3, Math.round(a.u.arm * 100), Math.round(b.u.arm * 100)]; })()")
t.check('plate for everyone: drawn as plate, and the light arms wear less of it', a[0] == 2 and a[1] and a[2] and a[3] > a[4], a)

# the medic: needs a healer; then binds the hurt, and gets the fallen up
w0 = t.js("hTrainWhy('medic')")
t.js(LOT + "('4n', 'healer', 1)"); t.js("for (let i = 0; i < 3; i++) hFolkCome(); hAssign(); Object.assign(HS.stock, { wood: 100, food: 100 })")
ok = t.js("hTrain('medic')"); t.js("for (const a of HS.army) a.tr = 1"); t.step(150)
m = t.js("""(() => { const m = HS.army.find(a => a.c === 'medic'), f = HS.army.find(a => a !== m && a.sq === m.sq && a.u && hAlive(a.u)); f.u.hp = Math.round(f.u.maxhp * .3); window.MF = f; return [!!m.u, m.u && m.u.brain === hMedicBrain, m.u && m.u.rank, Math.round(f.u.hp)]; })()""")
t.step(400)
h = t.js("Math.round(MF.u.hp)")
t.check('a medic needs a healer in the town; trained, they keep to the back and bind the worst hurt', w0.startswith("needs a HEALER'S HUT (BUILD: ") and ok and m[1] and m[2] == 3 and h > m[3], [w0, ok, m, h])
t.js("(() => { MF.u.hp = 0; hFell(MF.u, null); })()")
up = t.until("!MF.dn", 900, 30)
t.check('and a friend who falls near them is got back on their feet', up and t.js("!!MF.u && hAlive(MF.u) && HS.army.includes(MF)"), t.js("[!!MF.dn, MF.u && MF.u.st, G.says.slice(-3).map(s => s.text || s)]"))
w = t.js("(() => { const M = HS.army.filter(a => a.sq === HS.army.find(a => a.c === 'medic').sq); return [hMissionPow(M, [], 'men') > 0, hMissionHands(M, [], 'forage') > 0]; })()")
t.check('a squad with a medic in it can be weighed for an errand from the war table', w == [True, True], w)

# the arts of the ranks, and the marks over their heads (told by a toast if one can come now, else by a line of the news:
# 67-fallen.js hPromSay, 68-messages.js hTold)
t.js("HUI.toasts.length = 0; const p = HS.army.find(a => a.c === 'pike'), b = HS.army.find(a => a.c === 'bow'); hXp(p, p.u, 10 - p.xp); hXp(b, b.u, 26 - b.xp)"); t.step(30)
r = t.js("(() => { const p = HS.army.find(a => a.c === 'pike'), b = HS.army.find(a => a.c === 'bow'); return [hRankOf(p), p.u.rch, p.u.ins, hRankOf(b), b.u.twin, b.u.rng > 1, b.u.ins, HUI.toasts.map(q => q.sub).join('|') + '|' + TOWN.feed.map(f => f.text).join('|')]; })()")
t.check('a veteran pike reaches further; a champion bow looses two arrows; each wears a mark of rank; and the art is told', r[0] == 2 and r[1] == 4 and r[2] == 1 and r[3] == 3 and r[4] and r[5] and r[6] == 2 and 'long reach' in r[7].lower() and 'two arrows' in r[7].lower(), r)   # (a toast says it in small letters, a line of the news in capitals: either is the art being told)

# the army's page, opened from the barracks
t.js("UI.open = null; TOWN.sel = '2n'; render(1); render(1)")
at = [q for q in t.tags() if q[0] == 'btn:army']
if at:
    t.pg.mouse.move(at[-1][1], at[-1][2]); t.click(at[-1][1], at[-1][2])
tags = [q[0] for q in t.tags()]
t.check('the barracks opens the army\'s page of the ledger: each squad\'s drill (none for a squad as drilled as can be), and the armoury', bool(at) and t.js("[UI.open, HLED.tab, HLED.sec.army]") == ['town', 'army', 'squads'] and 'btn:drill II' in tags and 'btn:drill I' not in tags and 'btn:arms w' in tags, [bool(at), t.js("[UI.open, HLED.tab, HLED.sec.army]"), [q for q in tags if 'drill' in q or 'arms' in q]])
t.shot('hearth_army_page.png')
t.js("closeUI()")

# what the warden wears is steel now
s = t.js("[HGEAR_W[3].c[HCOST.indexOf('steel')], HGEAR_A[3].c[HCOST.indexOf('steel')], HGEAR_W[3].c[HCOST.indexOf('ember')]]")
t.check('the warden\'s steel sword and plate are made of steel', s[0] > 0 and s[1] > 0 and s[2] == 0, s)

# written down and read back; and a town from before drills
t.js("HS.sq[1].dt = 3; HS.sq[1].dp = .42; HS.sq[2].dl = 3")
b = t.js("""(() => { const q = () => JSON.stringify({ sq: HS.sq.map(q => [q.dl, q.dt, q.dp]), arms: HS.arms, army: HS.army.map(a => a.c + a.sq + ':' + Math.floor(a.xp)).join() }), a = q(), d = JSON.parse(JSON.stringify(hearthSave())); hearthLoad(d); hearthBegin(false); const A = JSON.parse(a), B = JSON.parse(q()); return Object.keys(A).filter(k => JSON.stringify(A[k]) !== JSON.stringify(B[k])).map(k => [k, A[k], B[k]]); })()""")
t.check('drill, the drill being learned, the armoury and the medics are written down and read back', b == [], b)
o = t.js("""(() => { const d = JSON.parse(JSON.stringify(hearthSave())); delete d.arms; for (const q of d.sq) { delete q.dl; delete q.dt; delete q.dp; } hearthLoad(d); hearthBegin(false); return [HS.sq.slice(0, 3).map(q => q.dl), HS.arms.w]; })()""")
t.step(10)
o2 = t.js("[HS.arms.w, HS.arms.a, hForgeLv()]")
t.check('a town from before drills: its squads count as drilled, and its soldiers keep what its forge gave them', o[0] == [2, 2, 2] and o[1] == -1 and o2[0] == o2[1] == min(2, max(0, o2[2] - 1)), [o, o2])
t.done()
