# Soldiers: who can be trained and how many, where they stand, what they carry, the order wheel (hold Z) with real
# keys, following, a fight, holding ground, splitting into squads, falling back, ranks, a soldier down and carried
# out, binding wounds, emberkin, a party sent down the road, and all of it still there after a reload.
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

t = Town()
r = t.grow()
t.check('a grown town: nine came, six of them took up arms', r == [3, 6], r)
t.check('a barracks holds eight', t.js("hArmyCap()") == 8)
t.check('training takes someone with no trade', t.js("hTrainWhy('blade')") == '', t.js("hTrainWhy('blade')"))
r = t.js("(() => { const f0 = HS.folk.length, ok = hTrain('pike'), a = HS.army[HS.army.length - 1]; return [ok, HS.army.length, f0 - HS.folk.length, a.c, a.tr > 0]; })()")
t.check('one of the townsfolk becomes a recruit at the yard', r == [True, 7, 1, 'pike', True], r)
t.js("(() => { hTrain('bow'); })()")
t.check('a full barracks takes no more', 'no room' in t.js("hTrainWhy('blade')"), t.js("[HS.army.length, hTrainWhy('blade')]"))
t.js("(() => { for (const a of HS.army) a.tr = 1; G.says = []; G.sayCur = null; })()")

# down in the street: at their posts, on both roads, each with their own arms
t.key('Tab'); t.step(260)
r = t.js("HS.army.map(a => [a.c, a.tr, a.f ? Math.sign(a.f.x + 3 - hMid()) : 0, a.f ? a.f.wid : '', a.f ? a.f.offhand : ''])")
t.check('trained, and standing in the street', all(q[1] == 0 and q[2] != 0 for q in r), r)
t.check('posts on both roads', any(q[2] < 0 for q in r) and any(q[2] > 0 for q in r), [q[2] for q in r])
arms = {'blade': ('copper_shortsword', 'shield'), 'pike': ('flint_spear', None), 'bow': ('wood_shortbow', None)}
t.check('blades carry sword and shield, pikes a spear, bows a bow', all(q[3] == arms[q[0]][0] and q[4] == arms[q[0]][1] for q in r), r)

# the wheel: hold Z, lean the mouse to an order, let go
t.js("(() => { G.p.x = hMid() + 20; G.p.px = G.p.x; snapCam(); })()"); t.step(30)
t.pg.mouse.move(640, 300); t.pg.keyboard.down('KeyZ'); t.step(8)
r = t.js("[!!HARMY.wheel, G.slowT > 0]")
t.check('holding Z opens the wheel and slows the street', r == [True, True], r)
t.shot('hearth_army_wheel.png')
t.pg.mouse.move(640, 200); t.step(2)
t.check('leaning up picks FOLLOW ME', t.js("HWHEEL[hWheelPick()][1]") == 'follow', t.js("hWheelPick()"))
t.pg.keyboard.up('KeyZ'); t.step(4)
t.check('letting go gives the order', t.js("[!!HARMY.wheel, HS.sq[0].o]") == [False, 'follow'], t.js("[!!HARMY.wheel, HS.sq.map(q => q.o)]"))

# they come with you
t.js("(() => { G.p.x = hMid() + 170; G.p.px = G.p.x; G.p.face = 1; snapCam(); })()")
ok = t.until("HS.army.every(a => a.f && Math.abs(a.f.x - G.p.x) < 150)", 2400)
t.check('the squad follows where you go', ok, t.js("HS.army.map(a => a.f ? Math.round(a.f.x - G.p.x) : null)"))
r = t.js("(() => { const b = HS.army.filter(a => a.c === 'blade').map(a => (a.f.x - G.p.x)), w = HS.army.filter(a => a.c === 'bow').map(a => (a.f.x - G.p.x)); return [Math.max(...b), Math.max(...w)]; })()")
t.shot('hearth_army_follow.png')

# a fight: things of the dark come up the road, and the line meets them
t.js("(() => { const tx = Math.floor((G.p.x + 230) / T); G.spawnT = 1e9; for (let i = 0; i < 3; i++) { const e = spawnMob('husk', tx + i * 3, groundAt(tx + i * 3) - 3); if (e) e.hTest = 1; } })()")
n0 = t.js("G.enemies.filter(e => !e.dead && e.hTest).length")
t.step(90); t.shot('hearth_army_fight.png')
r = t.js("HARMY.sq[0].foes.length")
LEFT = "G.enemies.filter(e => !e.dead && e.hTest).length === 0"   # (those three: others may wander up the road by themselves)
ok = t.until(LEFT, 2400)
if not ok:   # one that was hurt and hangs back out of reach is not followed: the squad stays by you. Send them, as you would
    t.js("(() => { const e = G.enemies.find(q => !q.dead && q.hTest); HARMY.sel = 7; hOrder('charge', e.x); })()")
    ok = t.until(LEFT, 2400); t.js("(() => { HARMY.sel = 7; hOrder('follow', 0); })()"); t.until("HS.army.every(a => a.f && Math.abs(a.f.x - G.p.x) < 150)", 1200)
k = t.js("[HS.army.reduce((n, a) => n + a.k, 0), HS.army.filter(a => a.f && !a.f.dead).length, Math.round(G.p.hp)]")
t.check('three husks came, and the squad saw them', n0 == 3 and r >= 1, [n0, r])
t.check('they are shot and cut down without you lifting a hand, and the kills are theirs', ok and k[0] >= 2, k)

# hold here; a second squad with its own order
x = t.js("Math.round(G.p.x + 3)")
t.check('HOLD plants the squad where you say', t.js("(() => { HARMY.sel = 7; return hOrder('hold', %d); })()" % x) is True and t.js("HS.sq[0].o") == 'hold')
t.js("(() => { G.p.x = hMid() - 30; G.p.px = G.p.x; snapCam(); })()"); t.step(400)
r = t.js("HS.army.filter(a => a.f && !a.f.dead).map(a => Math.round(a.f.x + 3 - %d))" % x)
t.check('they stay on that ground when you walk away', len(r) >= 5 and all(abs(d) < 80 for d in r), r)
t.js("(() => { const b = HS.army.filter(a => a.c === 'bow'); for (const a of b) a.sq = 1; })()"); t.step(10)
t.check('bows moved to squad II: two squads', t.js("[HARMY.sq[0].n > 0, HARMY.sq[1].n > 0]") == [True, True], t.js("HARMY.sq.map(q => q.n)"))
t.js("(() => { HARMY.sel = 2; hOrder('follow', 0); HARMY.sel = 7; })()")
t.check('an order to one squad leaves the other be', t.js("HS.sq.slice(0, 2).map(q => q.o)") == ['hold', 'follow'], t.js("HS.sq.map(q => q.o)"))
t.js("(() => { HARMY.sel = 7; hOrder('back', 0); })()")
t.check('FALL BACK sends them for the fire', t.js("HS.sq.slice(0, 2).map(q => q.o)") == ['back', 'back'])
ok = t.until("HS.sq[0].o === 'post' && HS.sq[1].o === 'post'", 3000)
t.check('and by the fire they go back to their posts', ok, t.js("[HS.sq.map(q => q.o), HS.army.map(a => a.f ? Math.round(a.f.x - hMid()) : null)]"))

# rank
r = t.js("(() => { const a = HS.army.find(q => q.c === 'blade'); a.xp = 3; return [hRankOf(a), HRANK[hRankOf(a)]]; })()"); t.step(5)
t.check('three kills make a recruit a soldier, and a harder one', r == [1, 'SOLDIER'] and t.js("HS.army.find(q => q.c === 'blade').f.maxhp") == 111, [r, t.js("HS.army.find(q => q.c === 'blade').f.maxhp")])

# a soldier down: carried out by you, or left to their luck
t.until("HS.army.every(a => a.f && !a.f.dead)", 600)
r = t.js("(() => { const a = HS.army.find(q => q.c === 'pike' && q.f); G.p.x = a.f.x - 8; G.p.px = G.p.x; killFighter(a.f, null); return a.n; })()"); t.step(3)
d = t.js("(() => { const a = HS.army.find(q => q.dn); const o = nearestInteract(); return [a ? a.n : null, a ? a.dn.t : 0, o ? o.label : '', hFit(a)]; })()")
t.check('struck down, a soldier lies where they fell, their fate open', d[0] == r and d[1] > 400 and d[3] is False, d)
t.check('you can reach them (F)', 'carry ' + r in d[2], d[2])
t.shot('hearth_army_down.png')
n = t.js("HS.army.length")
t.js("nearestInteract().act()"); t.step(3)
w = t.js("(() => { const a = HS.army.find(q => q.n === %r); return [!!a, a && a.w > 0, !!(a && a.dn), HS.army.length]; })()" % r)
t.check('carried out by you, they live: wounded and abed', w == [True, True, False, n], w)
r2 = t.js("(() => { const a = HS.army.find(q => q.f && !q.f.dead && hFit(q)); G.p.x = hMid() + 250; G.p.px = G.p.x; killFighter(a.f, null); return [a.n, HS.army.length, HS.fallen.length]; })()")
t.step(560)
w = t.js("(() => { const a = HS.army.find(q => q.n === %r); return [a ? (a.w > 0 ? 'abed' : 'fit?') : 'dead', HS.army.length, HS.fallen.length, HS.army.some(q => q.dn)]; })()" % r2[0])
t.check('left alone, it is settled in a few breaths: carried home, or a name on the stones', w[0] in ('abed', 'dead') and w[1] + w[2] == r2[1] + r2[2] and w[3] is False, [r2, w])

# binding wounds
r = t.js("(() => { const a = HS.army.find(q => q.f && !q.f.dead && hFit(q)); a.f.hp = Math.round(a.f.maxhp * .3); a.f.lastHp = a.f.hp; const h0 = a.f.hp, can = hBindable(a), ok = hBind(a); return [can, ok, a.f.hp > h0 + 20, hBindable(a)]; })()")
t.check('a hurt soldier can be bound up, once in a while', r == [True, True, True, False], r)

# emberkin
r = t.js("(() => { HS.stock.ember = 20; return [hKinCap(), hKindle(), hKindle(), hKindle(), HS.kin.length, HS.stock.ember, hKinWhy()]; })()")
t.check('a great fire keeps two emberkin alive, six ember each', r[:6] == [2, True, True, False, 2, 8] and 'keep 2' in r[6], r)
t.step(40)
t.js("(() => { G.p.x = hMid() + 720; G.p.px = G.p.x; streamTo(G.p.x, true); G.p.y = G.p.py = (groundAt(Math.floor(G.p.x / T)) - 3) * T; snapCam(); })()")
ok = t.until("HS.kin.every(k => k.f && !k.f.dead && Math.abs(k.f.x - G.p.x) < 120)", 900)
t.check('they follow you out past the last light', ok, t.js("HS.kin.map(k => k.f ? Math.round(k.f.x - G.p.x) : null)"))
t.shot('hearth_army_emberkin.png')
t.js("(() => { G.p.x = hMid() - 30; G.p.px = G.p.x; G.p.y = G.p.py = hGround() - 21; snapCam(); })()"); t.step(60)

# a party down the road
t.js("(() => { for (let i = 0; i < 3; i++) hFolkCome(); while (G.dn < .5) tick(); G.says = []; G.sayCur = null; })()")
r = t.js("(() => { const s0 = HRES.reduce((n, r) => n + HS.stock[r], 0), why = hPartyWhy(-1), ok = hPartySend(-1, -1); return [why, ok, HS.party.length, HS.folk.filter(f => f.party).length, hPartyWhy(-1), s0]; })()")
t.check('hands with no trade can be sent down a road, one party each way', r[0] == '' and r[1] is True and r[2] == 1 and r[3] >= 1 and 'already' in r[4], r)
ok = t.until("HS.folk.filter(f => f.party).every(f => f.out > 0)", 4000)
t.check('they walk out past the lamp', ok, t.js("HS.folk.filter(f => f.party).map(f => [f.st, f.out | 0])"))
t.js("(() => { for (const f of HS.folk) if (f.party && f.out > 40) f.out = 40; HS.stock.food = 100; })()")
ok = t.until("HS.party.length === 0", 4000, 10)
h = t.js("HS.folk.filter(f => f.carry && f.st === 'haul').map(f => [f.carry, f.n8])")
t.check('and come home with what they could carry', ok and len(h) >= 1 and all(q[1] >= 1 for q in h), h)
t.check('which goes into the store', t.until("!HS.folk.some(f => f.carry && f.st === 'haul')", 3000), t.js("HS.folk.map(f => [f.st, f.carry])"))

# kept
before = t.js("(() => { hOrder('follow', 0); saveWorld(1); return {army: HS.army.map(a => a.n + ':' + a.c + ':' + a.sq).join(), abed: HS.army.filter(a => a.w > 0).length, kin: HS.kin.length, fallen: HS.fallen.length}; })()")
t.pg.wait_for_timeout(1500); t.reload(); t.step(3)
after = t.js("({army: HS.army.map(a => a.n + ':' + a.c + ':' + a.sq).join(), abed: HS.army.filter(a => a.w > 0).length, kin: HS.kin.length, fallen: HS.fallen.length})")
t.check('the soldiers, their squads, the wounded, the fallen and the emberkin are all there after a reload', before == after, [before, after])
t.done()
