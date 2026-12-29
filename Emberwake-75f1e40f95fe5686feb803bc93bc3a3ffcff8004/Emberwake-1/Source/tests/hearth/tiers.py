# The town's tiers and the upgrade trees. A cold hearth is no town, and a fire a camp; a hamlet, a village, a walled
# town and a citadel each want what they say and give what they say, one step at a time, told once; an old town comes up
# to its tier quietly. Strongholds taken are trophies, paid for once, and the later tiers want them. The seal on the top
# bar, the standard by the hearth. The three trees under UPGRADES: their parts, their columns opened by the tiers, what
# must come first, a choice of two, the council's pace, and what each new thing does where it is done. All of it written
# down and read back.
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

t = Town()
LOT = "const L = (k, kind, lv) => { HS.lots[k] = { k: kind, lv, up: 0, b: 0, seed: 5, acc: 0 }; delete HS.ruins[k]; };"
CLEAR = "G.bannerQ.length = 0; G.banner = null;"   # (a banner raised while another is up waits its turn behind it: each tier's is looked for with none up)

# a cold hearth, then a spark: a camp, and nothing paid or shouted for it
r = t.js("[HS.tier, hTierNow(), hTierLv()]")
t.check('a cold hearth is no town yet', r == [0, 0, 0], r)
r = t.js("(() => { HS.fire = 1; G.bannerQ.length = 0; G.banner = null; const r0 = HS.renown; hTierTick(); return [HS.tier, HS.renown - r0, G.banner]; })()")
t.check('a lit fire makes it a camp: written in the chronicle, with no banner and nothing paid', r == [1, 0, None], r)

# the seal on the top bar: what the town is, and the way to its tiers
t.js("closeUI(); render(1); render(1)")
at = [q for q in t.tags() if q[0] == 'btn:tiers']
if at:
    t.pg.mouse.move(at[0][1], at[0][2]); t.js("render(1); render(1)"); t.click(at[0][1], at[0][2])
r = t.js("[UI.open, HLED.tab, HLED.sec.quests]")
t.check("the town's seal on the top bar opens QUESTS at its TIERS", bool(at) and r == ['town', 'quests', 'tiers'], [bool(at), r])
t.js("closeUI()")

# a hamlet: a fire, homes and people. One step a tick, paid for and told once
t.grow()
r = t.js("""(() => { %s L('-4n', 'council', 1); HS.stock.food = 0; const r0 = HS.renown; %s hTierTick();
  const got = [HS.tier, HS.renown - r0, Math.round(HS.stock.food), G.banner && G.banner.text], again = HS.renown; hTierTick(); return got.concat([HS.tier, HS.renown - again]); })()""" % (LOT, CLEAR))
t.check('a hamlet: +15 renown and goods, a banner saying so; and it is not paid again', r == [2, 15, 20, 'HEARTHHOLD IS A HAMLET', 2, 0], r)
r = t.js("(() => { const t0 = HS.tier; HS.tier = 1; const a = hComeK(); HS.tier = t0; return [a, hComeK()]; })()")
t.check('a hamlet: wanderers come a fifth more often', abs(r[1] / r[0] - .83) < .01, r)
r = t.js("(() => { const list = [], lights = []; hTierStdList(list, lights, -1e9, 1e9); return [list.length, lights.length]; })()")
t.check("the town's standard stands by the hearth", r == [1, 0], r)
r = t.js("JSON.stringify(hTierGoal())")
t.check('the next tier is a goal, with what it still wants (the keep named as its card names it: a longhouse raised to a great hall)', 'BECOME A VILLAGE' in r and 'great hall' in r, r)

# the upgrade trees: three parts, the first open in a hamlet, the rest shut until the town is more
r = t.js("hLedTabs().find(q => q.id === 'upgrades').secs.map(q => q[0])")
t.check('UPGRADES has three trees: the settlement, the warband, the forge and its craft', r == ['town', 'war', 'craft'], r)
t.key('KeyU'); t.step(2); t.js("render(1); render(1)")
r = t.js("[UI.open, HLED.tab, HLED.sec.upgrades]")
tags = [q[0] for q in t.tags()]
t.check('U opens them at the settlement, with a way to each of the others', r == ['town', 'upgrades', 'town'] and 'btn:sec war' in tags and 'btn:sec craft' in tags, [r, [q for q in tags if q.startswith('btn:sec')]])
r = t.js("['axes', 'chisels', 'guilds', 'maps', 'bellows'].map(id => hResearchWhy(hTechOf(id)))")
t.check('in a hamlet the first column can be learned; a deeper one says which tier it needs', r == ['', 'needs a village', 'needs a citadel', '', ''], r)
at = [q for q in t.tags() if q[0] == 'btn:learn axes']
if at:
    t.pg.mouse.move(at[0][1], at[0][2]); t.js("render(1); render(1)"); t.click(at[0][1], at[0][2])
t.check('a card sets the council to work with a click', bool(at) and t.js("HS.res && HS.res.id") == 'axes', [bool(at), t.js("JSON.stringify(HS.res)")])
# what must come first from another tree (steel tools, after steelmaking): a sign of it in its own column, leading there
at, tip = [q for q in t.tags() if q[0] == 'btn:tree link steel'], None
if at:
    t.pg.mouse.move(at[0][1], at[0][2]); t.js("render(1); render(1)"); tip = t.js("TOWN.tip && TOWN.tip[0][0]"); t.click(at[0][1], at[0][2])
r = t.js("[UI.open, HLED.tab, HLED.sec.upgrades]")
t.check("steel tools' first step is in the forge's tree: a sign of it in its own column, which leads there", bool(at) and tip == 'STEELMAKING' and r == ['town', 'upgrades', 'craft'], [bool(at), tip, r])
t.js("HS.res = null; HS.tech = {}; HLED.sec.upgrades = 'war'; render(1); render(1)")
at = [q for q in t.tags() if q[0] == 'btn:tree tier 2']
if at:
    t.pg.mouse.move(at[0][1], at[0][2]); t.js("render(1); render(1)"); t.click(at[0][1], at[0][2])
t.check("a shut column's head leads to what the tier wants", bool(at) and t.js("[UI.open, HLED.tab, HLED.sec.quests]") == ['town', 'quests', 'tiers'], [bool(at), t.js("[UI.open, HLED.tab, HLED.sec.quests]")])
t.js("closeUI()")

# a village, and the walled town after it, but with no stronghold taken: one step, and then it waits
r = t.js("""(() => { %s HS.fire = 5; L('0n', 'keep', 3); L('4n', 'tavern', 1); HS.gate.w.lv = 2; HS.gate.w.hp = 2600; while (hSouls(HS) < 21) hFolkCome(); hAssign();
  const r0 = HS.renown; %s hTierTick(); const a = [HS.tier, HS.renown - r0, G.banner && G.banner.text]; hTierTick(); return a.concat([HS.tier, hTierGoal().t, hTierGoal().s]); })()""" % (LOT, CLEAR))
t.check('a village: one step at a time, though the town is more already', r[:3] == [3, 30, 'HEARTHHOLD IS A VILLAGE'], r)
t.check('a walled town waits for a stronghold taken, and the quest line says so', r[3] == 3 and r[4] == 'BECOME A WALLED TOWN' and 'stronghold' in r[5], r)
r = t.js("(() => { const t0 = HS.tier; HS.tier = 2; const c = hCap(), d = hResearchDays(hTechOf('axes')); HS.tier = t0; return [c, hCap(), d, hResearchDays(hTechOf('axes'))]; })()")
t.check('a village: the stores hold a tenth more, and the council learns a fifth faster', abs((r[1] - 40) / (r[0] - 40) - 1.1) < .02 and abs(r[2] / r[3] - 1.2) < .001, r)
r = t.js("['chisels', 'ram', 'shield'].map(id => hResearchWhy(hTechOf(id)))")
t.check('in a village: what must come first, and what wants a fort taken, say so', r == ['learn saw pits first', 'needs a fort taken', 'learn drill sergeants first'], r)
r = t.js("[...['chisels', 'ram'].map(id => hTreeWhyFace(hTechOf(id), hResearchWhy(hTechOf(id)))), hTreeWhyFace(hTechOf('veteran'), 'learn shield wall or skirmishers first')]")   # (veteran captains are deeper than a village: their pair is asked for as it will be)
t.check("on a card's face, short: what comes first after 'after' (either of a pair, as its lines show)", r == ['after saw pits', 'needs a fort taken', 'after either one'], r)

# a stronghold taken (the least of them in this country: a stockade, most often): a trophy of its rank, paid for once;
# the walled town follows
r = t.js("""(() => { const rk = q => HCT_RANK[hCastleOf(q).tier], s = HC.sites.filter(q => q.kind === 'camp' && hCastleOf(q)).sort((a, b) => rk(a) - rk(b))[0]; if (!s) return null;
  const r0 = HS.renown, n = rk(s); hSiteCleared(s); const a = [HS.troph[s.id] === n, HS.renown - r0 === HTROPHY[n].rn, hTrophyTop() === n], r1 = HS.renown; hTrophy(s, n); hSiteCleared(s);
  a.push(HS.renown - r1); %s hTierTick(); a.push(HS.tier, G.banner && G.banner.text); return a; })()""" % CLEAR)
t.check("an outlaws' stronghold cleared is a trophy of its rank, with its renown (+10 for a stockade), once", r is not None and r[:4] == [True, True, True, 0], r)
t.check('and with it Hearthhold is a walled town', r is not None and r[4:] == [4, 'HEARTHHOLD IS A WALLED TOWN'], r)
r = t.js("(() => { const t0 = HS.tier; HS.tier = 3; const a = hArmyCap(); HS.tier = t0; let lo = 1e9; for (let i = 0; i < 40; i++) lo = Math.min(lo, hRaidGap()); return [a, hArmyCap(), lo]; })()")
t.check('a walled town: room for four more under arms, and raids a fifth rarer', r[1] - r[0] == 4 and r[2] >= 14400, r)

# the choice of two, and what wants either of them
r = t.js("""(() => { Object.assign(HS.stock, { planks: 80, iron: 60, food: 120, steel: 20 }); HS.tech.drill = 1; const a = [hResearchWhy(hTechOf('veteran'))]; HS.tech.shield = 1; a.push(hResearchWhy(hTechOf('veteran')), hResearchWhy(hTechOf('skirm')));
  HS.res = { id: 'skirm', p: .99999 }; let n = 0; while (HS.res && n++ < 100) hResearchTick(); a.push(!!HS.tech.skirm, !!HS.tech.shield, hResearchWhy(hTechOf('veteran'))); return a; })()""")
t.check('veteran captains want a shield wall or skirmishers, either', r[0] == 'learn shield wall or skirmishers first' and r[1] == '' and r[5] == '', r)
t.check('shield wall or skirmishers: learning the one puts the other aside', r[2] == '' and r[3] is True and r[4] is False, r)
r = t.js("(() => { const k = HS.lots['-4n'], T4 = hTechOf('guilds'), T1 = hTechOf('axes'); k.lv = 1; const a = [hResearchDays(T4), hResearchDays(T1)]; k.lv = 4; a.push(hResearchDays(T4), hResearchDays(T1)); k.lv = 1; return a; })()")
t.check('a moot hall learns the deepest things, but at half the pace of a high seat; a bigger hall learns the first column faster', abs(r[0] / r[2] - 2) < .001 and r[3] < r[1], r)

# a citadel: a castle taken; renown and the town's bows a quarter more; braziers by the standard
r = t.js("""(() => { %s HS.fire = 7; L('0n', 'keep', 4); HS.gate.w.lv = 3; while (hSouls(HS) < 31) hFolkCome(); hAssign();
  const s = HC.sites.find(q => q.kind === 'camp' && hCastleOf(q) && !HS.troph[q.id]); hTrophy(s, 3); %s hTierTick();
  const list = [], lights = []; hTierStdList(list, lights, -1e9, 1e9); return [HS.tier, hTrophyTop(), hRenownK(), hTownBowK(), lights.length, G.banner && G.banner.text, hTierGoal()]; })()""" % (LOT, CLEAR))
t.check("a castle taken, and Hearthhold is a citadel: renown and the town's bows a quarter more", r[:4] == [5, 3, 1.25, 1.25] and r[5] == 'HEARTHHOLD IS A CITADEL', r)
t.check('braziers burn by the standard of a citadel, and there is no tier after it', r[4] >= 1 and r[6] is None, r)

# what the new things in the trees do, where it is done (each against the same town without it)
t.step(40)
r = t.js("""(() => { const S = HS, keep = JSON.stringify(S.tech), on = id => { S.tech[id] = 1; }, off = id => { delete S.tech[id]; }, out = {};
  const pair = (id, f) => { off(id); const a = f(); on(id); const b = f(); off(id); return [a, b]; };
  %s L('4s', 'forge', 1); L('-4s', 'market', 1);
  out.muster = pair('muster', () => hArmyCap()); out.drill = pair('drill', () => hDrillDays(2)); out.works = pair('works', () => hCrewK(2, true) * hTreeBuildK());   // (the pace of two of the town and the warden at a building: 52-works.js)
  out.tithe = pair('tithe', () => [hCap() - 40, hThrift()]); out.fairs = pair('fairs', () => [hWorkK(S.lots['-4s']), hComeK()]);
  out.bellows = pair('bellows', () => hWorkK(S.lots['4s'])); 
  // (a fire pot, burst by the warden among three who stand still: one near, one 30 px off, one 40)
  const pot = () => { const x = hMid() + 130, y = 186, L = [4, 30, 40].map(d => { const u = hRaider('brute', x + d, y, 9, 3, 2, 1, { pk: 'brute', name: 'an outlaw' }); u.brain = null; u.ang = Math.PI; u.hp = u.maxhp = 999; u.arm = u.sh = u.dodge = 0; return u; }); hGridBuild(); hFireBurst(x, y, HU.cmd); const r = L.map(u => [999 - u.hp, u.ws && u.ws.burn > HU.t ? u.ws.burn - HU.t : 0]); for (const u of L) u.gone = true; hGridBuild(); return r; };
  out.runes = pair('runes', pot); out.hexes = pair('hexes', pot);
  out.stars = pair('stars', () => { S.gear.pots = 0; const o = hArmsList().find(q => q.n === HGEAR_POT.n); o.go(); const one = S.gear.pots; for (let i = 0; i < 12; i++) o.go(); const most = S.gear.pots; S.gear.pots = 0; return [one, most]; });
  out.ember = pair('ember', () => hTreeArmsFire(HARMS_W[HARMS_W.length - 1])); out.ladders = pair('ladders', () => hTreeStorm());
  const g = hGateOf(-1); out.masons = pair('masons', () => { g.hp = 2000; g.down = 0; hGateHurt(-1, 30, null); return 2000 - g.hp; }); g.hp = 2600;
  out.herbal = pair('herbal', () => { const u = HU.cmd; S.gear.salve = 1; u.hp = 1; const h0 = u.hp; hUseSalve(); const n = u.hp - h0; u.hp = u.maxhp; return n / u.maxhp; });
  const b = { k: 'hound', n: 'Test', xp: 0, hp: 1 }; out.bind = pair('bind', () => { const u = { hp: 1, maxhp: 0 }; hBeastStats(b, u); return [u.maxhp, round(u.dm * 100)]; });
  const v = { team: 0, sq: { team: 0, form: 'line' } }; out.shield = pair('shield', () => [hTreeHitK(null, v), hTreeHitK(null, Object.assign({}, v, { sq: { team: 0, form: 'wedge' } }))]);
  out.mantlet = pair('mantlet', () => hTreeHitK({ tower: 1 }, { team: 0 }));
  out.skirm = pair('skirm', () => [hTreePaceK({ sq: { team: 0, form: 'loose' } }), hTreeSqPaceK({ team: 0, form: 'loose' })]);
  out.ram = pair('ram', () => hTreeRamK({ team: 0 }));
  S.tech = JSON.parse(keep); return out; })()""" % LOT)
k = lambda a, b: abs(a - b) < .015
t.check('muster rolls: two more under arms in the barracks', r['muster'][1] - r['muster'][0] == 2, r['muster'])
t.check('drill sergeants: a third faster at the drill', k(r['drill'][0] / r['drill'][1], 1.33), r['drill'])
t.check('great works: building half again as fast', k(r['works'][1] / r['works'][0], 1.5), r['works'])
t.check('tithe barns: a fifth more room in the stores, a fifth less eaten', k(r['tithe'][1][0] / r['tithe'][0][0], 1.2) and k(r['tithe'][1][1] - r['tithe'][0][1], .2), r['tithe'])
t.check('market fairs: the market half again as fast, and wanderers sooner', k(r['fairs'][1][0] / r['fairs'][0][0], 1.5) and k(r['fairs'][1][1] / r['fairs'][0][1], .67), r['fairs'])
t.check('great bellows: the forge a third faster', k(r['bellows'][1] / r['bellows'][0], 1.33), r['bellows'])
t.check('pitch and resin: a fire pot catches whoever stands a third further off, and they burn half again as long', r['runes'][0][2][0] == 0 and r['runes'][1][2][0] > 0 and k(r['runes'][1][0][1] / max(1, r['runes'][0][0][1]), 1.5), r['runes'])
t.check('shards in the clay: a fire pot strikes half again as hard, and no further', abs(r['hexes'][1][0][0] / max(1, r['hexes'][0][0][0]) - 1.5) < .06 and r['hexes'][1][2][0] == 0, r['hexes'])
t.check('two to a firing: two fire pots at a time, and twice as many carried', r['stars'] == [[1, 4], [2, 8]], r['stars'])
t.check('ember-forging: ember arms at a high beacon, not only the undying fire', r['ember'] == [6, 5], r['ember'])
t.check('scaling ladders: a tower stormed twice as fast', r['ladders'] == [6, 12], r['ladders'])
t.check('master masons: the town gate takes half again as much to break', r['masons'][0] > 0 and k(r['masons'][0] / r['masons'][1], 1.5), r['masons'])
t.check('herb lore: a salve mends a third more', r['herbal'][0] > 0 and abs(r['herbal'][1] / r['herbal'][0] - 1.33) < .03, r['herbal'])
t.check('the beast-bond: a tamed beast a quarter stronger', abs(r['bind'][1][0] / r['bind'][0][0] - 1.25) < .03 and abs(r['bind'][1][1] / r['bind'][0][1] - 1.25) < .03, r['bind'])
t.check('shield wall: a fifth less harm in a line or a ring, not in a wedge', r['shield'] == [[1, 1], [.8, 1]], r['shield'])
t.check("mantlets: a third less from a stronghold's bows", r['mantlet'] == [1, .67], r['mantlet'])
t.check('skirmishers: a squad in loose order a fifth faster', r['skirm'] == [[1, 1], [1.2, 1.2]], r['skirm'])
t.check("siege craft: a stronghold's gate broken twice as fast", r['ram'] == [1, 2], r['ram'])

# and on the soldiers themselves: housecarls, skirmishers' bows, banners; a veteran from the yard
r = t.js("""(() => { const S = HS, a = S.army.find(q => q.u && q.c === 'bow'), u = a && a.u; if (!u) return null; const keep = JSON.stringify(S.tech), st = () => { u.gkey = -1; hSoldierStats(a, u); return [u.maxhp, u.rng, u.nerve]; };
  delete S.tech.elite; delete S.tech.skirm; delete S.tech.banners; const a0 = st(); S.tech.elite = S.tech.skirm = S.tech.banners = 1; const a1 = st(); const key = hGearKey(a); S.tech = JSON.parse(keep); const key0 = hGearKey(a); st();
  return [a0, a1, key !== key0]; })()""")
t.check("housecarls, skirmishers and war banners: a fifth more life, a fifth more reach for the bows, twelve more nerve; and the soldiers' gear is looked at again", r is not None and abs(r[1][0] / r[0][0] - 1.2) < .03 and abs(r[1][1] / r[0][1] - 1.2) < .001 and r[1][2] - r[0][2] == 12 and r[2], r)
r = t.js("""(() => { const S = HS; S.tech.veteran = 1; S.tech.muster = 1; Object.assign(S.stock, { wood: 200, iron: 60, food: 120 }); if (!hFreeHand()) hFolkCome(); const why = hTrainWhy('blade'), ok = hTrain('blade'), a = S.army[S.army.length - 1];
  delete S.tech.veteran; delete S.tech.muster; return [why, ok, a.xp, hRankOf(a)]; })()""")
t.check('veteran captains: a new soldier leaves the yard a soldier, not a recruit', r[1] is True and r[3] == 1, r)

# an old town, saved before there were tiers: it comes up to what it is, quietly
r = t.js("""(() => { const d = JSON.parse(JSON.stringify(hearthSave())); delete d.tier; delete d.troph; const r0 = HS.renown;
  hearthLoad(d); hearthBegin(false); const q = HTIER_RT.quiet; %s hTierTick(); const said = [G.banner, ...G.bannerQ].filter(Boolean).some(b => /^HEARTHHOLD IS/.test(b.text));
  return [q, HS.tier, hTierNow(), HS.renown - r0, said, hTrophyTop() >= 1]; })()""" % CLEAR)
t.check('an old town comes up to its tier in silence, nothing paid, and its strongholds taken are counted', r[0] == 1 and r[1] == r[2] and r[1] >= 1 and r[3] == 0 and r[4] is False and r[5], r)

# a stronghold of outlaws with your banner on it and no trophy of it (a party took it before that counted): the trophy is given as
# the town is opened, told and paid for, and not again the next time
r = t.js("""(() => { const L = HC.sites.filter(q => q.kind === 'camp' && hCastleOf(q)), s = L.find(q => !HS.troph[q.id]) || L[0], n = HCT_RANK[hCastleOf(s).tier], d = JSON.parse(JSON.stringify(hearthSave())), told = () => TOWN.log.filter(e => e.text.startsWith('A trophy: ')).length;
  d.log = []; d.land[s.id] = [.5, 0, 1, 0, 0, 0]; delete d.troph[s.id]; hearthLoad(d); hearthBegin(false); const a = [HS.troph[s.id] | 0], r0 = HS.renown, k0 = told(); hTierTick(); a.push(HS.troph[s.id] | 0, HS.renown - r0, told() - k0);
  const e = JSON.parse(JSON.stringify(hearthSave())); hearthLoad(e); hearthBegin(false); const r1 = HS.renown, k1 = told(); hTierTick(); hTierTick(); a.push(HS.troph[s.id] | 0, HS.renown - r1, told() - k1); return [n, Math.round(HTROPHY[n].rn * hRenownK()), a]; })()""")
t.check('a stronghold already under your banner, with no trophy of it, gives its trophy once as the town is opened, and not again', r[2] == [0, r[0], r[1], 1, r[0], 0, 0], r)

# written down, and read back
b = t.js("""(() => { HS.tech.fairs = 1; HS.tech.bind = 1; const q = () => JSON.stringify({ tier: HS.tier, troph: HS.troph, tech: HS.tech }), a = q(), d = JSON.parse(JSON.stringify(hearthSave())); hearthLoad(d); hearthBegin(false);
  const A = JSON.parse(a), B = JSON.parse(q()); return Object.keys(A).filter(k => JSON.stringify(A[k]) !== JSON.stringify(B[k])).map(k => [k, A[k], B[k]]); })()""")
t.check("the town's tier, its trophies and what the council knows are written down and read back", b == [], b)

# the pages, for the eye
t.js("hLedger('quests', 'tiers'); render(1); render(1)"); t.pg.mouse.move(5, 700); t.shot('hearth_tiers.png')
t.js("hLedger('upgrades', 'war'); render(1); render(1)"); t.shot('hearth_trees.png')
t.done()
