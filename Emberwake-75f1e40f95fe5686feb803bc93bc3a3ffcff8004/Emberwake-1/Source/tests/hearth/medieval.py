# The town's new buildings and its walls (game/16-hearth/36-buildings.js, 40-walls.js; their pictures in 37-, 38- and
# 39-...-art.js), and the interface's oak, parchment and wax (20-ui.js).
# Checked here: the keep, one to a town: laid out on the land like any building, or (in a town of the old street) on its
# own ground behind the fire, where nothing else goes (beds and room in the stores as homes and stores give them; a bowman
# on its roof once it is of stone; a save that puts it on another plot of the street, or anything else there, not believed); the windmill (every field gives more, the town eats less); the market (a trade: wood sold for stone);
# the archery range (archers hit harder and reach further, and so do the bowmen on the towers); the apothecary (salves
# cheaper, more of them carried, each mending more, one made each morning from its second level); the witch's tower (only
# once some witchcraft is known; spells cheaper and sooner, more essence); the runic shrine (runes bite deeper, essence
# fills fast near it); the stables (parties quicker on the road); the gatehouse (the third level of the gates, its bowman);
# the posts and lanterns of the bridges; what each says on its card; and the scroll, the seals, the oak and the parchment
# of the interface, drawn without a fault.
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

t = Town()
LOT = "((k, kind, lv) => { HS.lots[k] = { k: kind, lv, up: 0, b: 0, seed: 5, acc: 0 }; delete HS.ruins[k]; })"
t.js("(() => { HS.fire = 3; HS.fuel = 1; HS.nextRaid = 1e9; HS.come = 1e9; for (const r of HRES) HS.stock[r] = 400; G.says = []; G.sayCur = null; })()")

# ---------------- the keep ----------------
o = t.js("""(() => { HS.fire = 1; const a = hWhyNot('0n', 'keep'), a2 = hKindWhy('keep'); HS.fire = 3; const b = hWhyNot('0n', 'keep'), c = hWhyNot('1n', 'keep'), d = hWhyNot('0n', 'house');
  let e = null; for (let y = 200; y < 330 && !e; y += 6) for (let x = hMid() - 200; x < hMid() + 200 && !e; x += 6) { const g = hGridAt('keep', x, y, 5); if (!hFreeWhy('keep', g[0], g[1], { seed: 5 })) e = g; }
  return [a, a2, b, c, d, !!e]; })()""")
t.check('the keep: not before a campfire; then on the land like any building, or on its own ground behind the fire (where nothing else goes)', o[0] == 'needs a CAMPFIRE' and o[1] == 'needs a CAMPFIRE' and o[2] == '' and o[3] == 'not here' and o[4] == 'not here' and o[5], o)
o = t.js("""(() => { const b0 = hBeds(), c0 = hCap(); hBuild('0n', 'keep'); const L = HS.lots['0n'], q = HS.queue.includes('0n'), r = hLotRect('0n'), u = HU.cmd; for (let i = 0; i < 4000 && L.up; i++) { u.x = r[0] - 6; u.y = r[1] + r[3] - 2; tick(); }   // (the warden stands by it and builds: 52-works.js)
  const b1 = hBeds(), c1 = hCap(), again = hKindWhy('keep'), g = hGridAt('keep', hMid() + 100, 250, 5); return [q, L.lv, b1 - b0, c1 - c0, again, hFreeWhy('keep', g[0], g[1], { seed: 5 }), hLotAt('0n')[1] === HPLAN.keep]; })()""")
t.check('built behind the fire, a longhouse: beds for three and room for a hundred more of each; and a town has but one', o[0] and o[1] == 1 and o[2] == 3 and o[3] == 100 and o[4] == 'the town has one' and o[5] == 'the town has one' and o[6], o)
o = t.js("""(() => { const L = HS.lots['0n'], before = hDef(L).range; L.lv = 3; HS.fire = 5;
  const f = hUnit({ team: 1, x: hMid() + 120, y: HPLAN.keep + 40, hp: 9999, maxhp: 9999 }), n0 = HU.projs.length; let shot = 0;
  for (let i = 0; i < 120 && !shot; i++) { tick(); if (HU.projs.some(p => p.from === L.wu)) shot = 1; } f.gone = true; return [before || 0, hDef(L).range, shot, hGiveLines(L, hDef(L)).map(l => l[1])]; })()""")
t.check('a stone keep: a bowman on its roof shoots at a raider in reach (and the longhouse had none)', o[0] == 0 and o[1] == 200 and o[2] == 1, o)
t.check('its card says what it gives: the beds, the room, and how far the bowman reaches', len(o[3]) == 2 and 'beds for 7' in o[3][0] and 'paces each way' in o[3][1], o[3])

# ---------------- the windmill ----------------
o = t.js("""(() => { for (let i = 0; i < 6; i++) hFolkCome(); %s('-1s', 'farm', 2); hAssign(); const L = HS.lots['-1s'], f0 = hWorkK(L), e0 = hThrift(); %s('2n', 'mill', 2); const f1 = hWorkK(L), e1 = hThrift();
  const r0 = hRate('food'); delete HS.lots['2n']; const r1 = hRate('food'); %s('2n', 'mill', 2); return [f0, f1, e0, e1, r0 > r1]; })()""" % (LOT, LOT, LOT))
t.check('the windmill and granary: every field gives a fifth more, and the town eats a fifth less', abs(o[1] - o[0] * 1.2) < 1e-6 and o[2] == 0 and abs(o[3] - .2) < 1e-9 and o[4], o)

# ---------------- the market ----------------
o = t.js("""(() => { HS.fire = 6; G.clock = .4; %s('2s', 'market', 1); HS.lots['2s'].rx = 0; for (let i = 0; i < 8; i++) hFolkCome(); hAssign(); const n = hWorkers('2s'), w0 = HS.stock.wood, s0 = HS.made.stone || 0;
  for (let i = 0; i < 2400; i++) tick(); return [n, hLotRes(HS.lots['2s']), (HS.made.stone || 0) - s0 > 0, hRecipeOk(HS.lots['2s'], HB.market.make[3])]; })()""" % LOT)
t.check('the market: its traders sell wood for stone (two pairs of hands at the stalls); planks for iron only in its hall', o[0] == 2 and o[1] == 'stone' and o[2] and o[3] is False, o)

# ---------------- the archery range ----------------
o = t.js("""(() => { const a = { id: 990, n: 'Wyn', sk: 20, c: 'bow', xp: 0, hp: 1, sq: 0, tr: 0, k: 0, w: 0, u: null, aw: 0 }, u0 = {}, u1 = {}; hSoldierStats(a, u0); %s('3s', 'range', 2); hSoldierStats(a, u1);
  %s('-3n', 'tower', 1); const T = hDef(HS.lots['-3n']); return [u1.dm / u0.dm, u1.rng / u0.rng, hBowK(), T.range > 0, hGiveLines(HS.lots['3s'], hDef(HS.lots['3s']))[0][1]]; })()""" % (LOT, LOT))
t.check('the archery range: archers hit a fifth harder and reach a tenth further', abs(o[0] - 1.2) < 1e-6 and abs(o[1] - 1.1) < 1e-6 and abs(o[2] - .2) < 1e-9, o)
o = t.js("""(() => { const key = '-3n', L = HS.lots[key], [x, by] = hLotAt(key), R = hDef(L).range; L.cdT = 0; const f = hUnit({ team: 1, x: x + R * 1.08, y: by + 10, hp: 9999, maxhp: 9999 }); let shot = 0;
  for (let i = 0; i < 90 && !shot; i++) { tick(); if (HU.projs.some(p => p.from === L.wu)) shot = 1; } f.gone = true; return [shot, R]; })()""")
t.check("and the bowmen on the towers: a raider a little beyond a tower's own reach is in it now", o[0] == 1, o)

# ---------------- the apothecary ----------------
o = t.js("""(() => { const m0 = hSalveMax(), f0 = hSalveFood(), h0 = hSalveMend(); %s('4s', 'apothecary', 1); const m1 = hSalveMax(), f1 = hSalveFood(), h1 = hSalveMend();
  HS.lots['4s'].lv = 2; HS.gear.salve = 0; HS.works.salveDay = 0; G.clock = .1; for (let i = 0; i < 70; i++) tick(); const got = HS.gear.salve, day = HS.works.salveDay;
  for (let i = 0; i < 70; i++) tick(); return [m0, m1, f0, f1, h1 > h0, got, HS.gear.salve, day === hTownDay()]; })()""" % LOT)
t.check('the apothecary: one more salve carried, for half the food, and each mends more', o[0] == 5 and o[1] == 6 and o[2] == 4 and o[3] == 2 and o[4], o)
t.check('from its second level a salve made each morning, and only one a morning', o[5] == 1 and o[6] == 1 and o[7], o)

# ---------------- the witch's tower and the runic shrine ----------------
# (the store filled first: it is what witchcraft opens that is checked here, not whether the town has the stone this time)
o = t.js("""(() => { HS.fire = 5; Object.assign(HS.stock, { wood: 400, stone: 400, food: 200, iron: 120, ember: 40 }); const W = HS.witch; W.known.length = 0; W.lore.length = 0; W.runes.length = 0; const a = hWhyNot('5n', 'spire'), s = hWhyNot('5s', 'shrine');
  hLearn('bolt', 'a test'); const b = hWhyNot('5n', 'spire'); const c0 = hSpellCost(HSPELL.storm), d0 = hSpellCd(HSPELL.storm), e0 = hEssMax();
  %s('5n', 'spire', 2); return [a, s, b, c0, hSpellCost(HSPELL.storm), d0, hSpellCd(HSPELL.storm), hEssMax() - e0]; })()""" % LOT)
t.check("the witch's tower and the runic shrine: not until some witchcraft is known, and there is none to know now", o[0] == o[1] == o[2] == 'once you know some witchcraft', o[:3])
t.check("the witch's tower: spells a fifth cheaper and a fifth sooner, and twenty more essence to draw on", o[3] == 24 and o[4] == 19 and o[5] == 600 and o[6] == 480 and o[7] == 20, o[3:])
o = t.js("""(() => { const k0 = hRuneK(); %s('5s', 'shrine', 1); const k1 = hRuneK(), [x, by] = hLotAt('5s'), u = HU.cmd, ox = u.x, oy = u.y; u.x = x + 10; u.y = by; const near = hShrineNear(u);
  u.x = x + 200; const far = hShrineNear(u); u.x = ox; u.y = oy; return [k0, k1, near, far]; })()""" % LOT)
t.check('the runestone: every rune bites 15% deeper, and essence fills fast close by it (not across the town)', o[0] == 1 and abs(o[1] - 1.15) < 1e-9 and o[2] and not o[3], o)

# ---------------- the stables ----------------
o = t.js("""(() => { const a = hRoadT(0, 0, 3000, 0); %s('6s', 'stables', 1); const b = hRoadT(0, 0, 3000, 0); HS.lots['6s'].lv = 3; const c = hRoadT(0, 0, 3000, 0); return [a, b, c]; })()""" % LOT)
t.check('the stables: parties on the road a fifth quicker from a paddock, and twice as quick from the horse yard', abs(o[1] / o[0] - .8) < .01 and abs(o[2] / o[0] - .5) < .01, o)

# ---------------- the gatehouse ----------------
o = t.js("""(() => { HS.fire = 4; HS.gate.e = { lv: 2, hp: HGATE[2].hp, down: 0 }; const a = hGateWhy(1); HS.fire = 6; const b = hGateWhy(1); hGateRaise(1); const g = hGateOf(1);
  return [a, b, g.lv, g.hp, HGATE.length - 1]; })()""")
t.check('the gates go to a third level, a gatehouse, once the fire is a high beacon', o[0] == 'needs a HIGH BEACON' and o[1] == '' and o[2] == 3 and o[3] == 5200 and o[4] == 3, o)
o = t.js("""(() => { const g = hGateOf(1), x = hGateX(1); g.cdT = 0; const f = hUnit({ team: 1, x: x + 120, y: 184, hp: 9999, maxhp: 9999 }); let shot = 0;
  for (let i = 0; i < 90 && !shot; i++) { tick(); if (HU.projs.some(p => p.from === g.wu)) shot = 1; } f.gone = true; const n = hearthSave().gate; return [shot, JSON.stringify(n)]; })()""")
t.check('a bowman on the gatehouse shoots at a raider on the road outside', o[0] == 1, o)

# ---------------- the bridges ----------------
o = t.js("""(() => { const P = hBridgePosts(), lan = P.filter(p => p[3] === 1), rail = P.filter(p => p[3] === 0), s = hearthSprite('bpost', 1, 0);
  return [P.length, lan.length, rail.length, lan.length % 2 === 0, P.every(p => hInCountry(p[1], p[0], 16)), s.w > 0]; })()""")
t.check('where a road crosses water: posts along its rails, and a lantern at each corner of the bridge', o[0] == 0 or (o[1] >= 4 and o[2] > 0 and o[3] and o[4] and o[5]), o)

# ---------------- what the town keeps ----------------
o = t.js("""(() => { const d = hearthSave(); const lots = Object.keys(d.lots).sort(); d.lots['3n'] = { k: 'keep', lv: 2, up: 0, b: 0, seed: 1, acc: 0 }; d.lots['0n'].k = 'house';
  d.lots['0s'] = { k: 'market', lv: 1, up: 0, b: 0, seed: 1, acc: 0 }; hearthLoad(d); const bad = Object.keys(HS.lots).filter(k => k === '3n' || k === '0n' || k === '0s');
  d.lots['0n'].k = 'keep'; delete d.lots['3n']; delete d.lots['0s']; hearthLoad(d); hearthBegin(false); return [lots.includes('0n'), bad, HS.lots['0n'] && HS.lots['0n'].lv, HS.gate.e.lv, Object.keys(HS.lots).length === lots.length]; })()""")
t.check('kept and read back: the keep on its ground, the gatehouse; a keep anywhere else, or anything else on its ground, is not believed', o[0] and o[1] == [] and o[2] == 3 and o[3] == 3 and o[4], o)

# ---------------- the pictures, and the interface ----------------
o = t.js("""(() => { const out = []; for (const k of ['keep', 'mill', 'market', 'range', 'apothecary', 'spire', 'shrine', 'stables']) for (let lv = 1; lv <= HB[k].lv.length; lv++) { const s = hearthSprite(k, lv, 3); out.push([k, lv, s.w, s.h]); }
  return out.filter(q => !(q[2] >= 24 && q[3] >= 20)); })()""")
t.check('every level of every new building has a picture of its own size', o == [], o)
o = t.js("""(() => { G.banner = { text: 'THE KEEP STANDS', sub: 'a hall of your own', t: 60 }; hToast('THE MILL IS BUILT', 'the town eats less', HUI.gold, HUI_IC.up); for (let i = 0; i < 20; i++) render(1);
  const [cv, g] = mk(120, 60); hSeal(g, 20, 20, 7); hSeal(g, 50, 20, 6, HUI_IC.star, hWax('#8ff5e6')); hScroll(g, 60, 30, 80, 20, .5); hPlate(g, 4, 40, 60, 16, 'wood'); hPlate(g, 66, 40, 50, 16, 'parch');
  const d = g.getImageData(0, 0, 120, 60).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; G.banner = null; HUI.toasts.length = 0; return [n, hWax('#ffd35a'), hWax('#8ff5e6'), hWax('#888888')]; })()""")
t.check('the scroll, the seals of wax, the oak and the parchment are drawn; gold makes amber wax, sky blue a deep teal, grey the red', o[0] > 2000 and o[1] != o[2] and o[3] == '#9b2226', o)
t.shot('hearth_medieval.png')
t.done()
