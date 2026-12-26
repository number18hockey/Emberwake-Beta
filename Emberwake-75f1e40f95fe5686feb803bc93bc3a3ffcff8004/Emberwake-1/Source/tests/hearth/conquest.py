# A stronghold taken changes the country (game/16-hearth/53-conquest.js; its hooks in 41-castles.js, 7-raids.js,
# 17-sites.js, 30-bestiary.js, 14-view.js, 45-tiers.js, 8-panels.js and 6-army.js; its numbers in BALANCE_CONFIG.conquest),
# on one country (from seed 50 on, as castles.py and siege.py have it: the first that has what is needed here).
# Checked here: a stockade taken claims its region and nothing more; a fort's smiths teach the forge one metal past its
# own (arms and the armoury both see it) and send home what its forge held; a castle holds the road on its side of the
# country; neither a castle nor a fortress teaches a spell (there are none), and the metal stops at the config's most.
# The region's waystone is lit for you. In a claimed region the wild hunts the config's share of the time, a ring
# gentler, and the night falls lighter over it (eased, back again elsewhere). A raid does not come down a held road: a
# warden who lives on that side goes round, a pincer is only one group, and with both roads held no raid sets out. The
# banner climbs its pole, catches the wind at the top (a horn, a burst, those of yours about it cheer) and is gone in
# time. The siege told afterwards: how many of them were put down, who of yours fell, who earned a rank (said, as a rank
# always is), what waits in its stores. A tier grown surges the hearthfire. Kept with the town, and an old save without
# any of it counts what it had taken quietly, its smiths' craft with it. Drawn without a fault.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

t = Town()
t.grow(); t.step(200)
TIERS = ('stockade', 'fort', 'castle', 'fortress')
MAKE = """(seed => { SEED = seed; HC.key = null; hCountryMake(); HS.rivals = []; hRaidBegin(); for (const rv of HS.rivals) { rv.truce = 0; rv.out = 0; rv.cd = 0; } HU.truce = {};
  const ring = K => HC.regs[HC.sites[K.id].reg].ring * 10 + HC.sites[K.id].lv, by = {}; for (const K of Object.values(HC.castles).sort((a, b) => ring(a) - ring(b))) { const s = HC.sites[K.id]; if (K.wet || K.tier !== K.lay || by[K.tier] !== undefined) continue; by[K.tier] = K.id; } return by; })"""
seed = 50
pick = t.js(MAKE + '(%d)' % seed)
# (and the third of the wardens lives on the castle's side of the country: with the castle taken there must be somebody left
# on the held road, to go round by the other. In the square country's seed 50 the last of them lives on the open side)
LEFT = "(p => { const c = HC.sites[p.castle], q = HS.rivals.map(r => HC.sites[r.site]).filter(s => s.id !== p.castle && s.id !== p.fortress); return q.some(s => hSideOf(s) === hSideOf(c)); })"
while not (all(k in pick for k in TIERS) and t.js(LEFT + '(%s)' % json.dumps(pick))) and seed < 120:
    seed += 1; pick = t.js(MAKE + '(%d)' % seed)
t.step(4)
print('country', seed, pick, flush=True)
t.check('a country with a stronghold of each kind on dry ground (a stockade and a fort of outlaws, a castle and a fortress of wardens)', all(k in pick for k in TIERS), [seed, pick])
C = t.js("BALANCE_CONFIG.conquest")
IDS = {k: pick[k] for k in TIERS}
t.js("HS.conq = hConqBlank(); HCONQ.regs = null; HS.witch.known = []; HS.witch.slot = HS.witch.slot.map(() => ''); for (const k in HS.lots) if (HS.lots[k].k === 'forge') delete HS.lots[k]; 0")

# ---------------- before ----------------
r = t.js("""(ids => [ids.map(id => hConqReg(HC.sites[id].reg)), hFlankHeld(-1), hFlankHeld(1), hSpoilMetal(), hForgeArms()])(%s)""" % json.dumps(list(IDS.values())))
t.check('nothing taken yet: no region claimed, no road held, no craft', r == [[False] * 4, False, False, 0, 0], r)

TAKE = """(id => { const s = HC.sites[id], K = HC.castles[id], L = hLandOf(s); L.c = 1; L.own = 0; for (const r of ['iron', 'steel', 'crystal']) HS.stock[r] = 0; const st0 = { ...HS.stock }, kn0 = HS.witch.known.length, lit0 = !!HS.way.lit[s.reg];
  TOWN.report = null; TOWN.repq = []; if (s.kind === 'hold') { const rv = hRivalOf(s); rv.out = 0; L.own = 1; hHoldTake(rv); } else hCastleRaise(s, K); const R = TOWN.report || {}, st = {}; for (const r of ['iron', 'steel', 'crystal']) st[r] = Math.round(HS.stock[r] - st0[r]);
  const stone = HC.way && HC.way.stones.find(w => w.reg === s.reg);
  return { side: hSideOf(s), reg: hConqReg(s.reg), own: !!HS.conq.sites[id] || HS.conq.sites[id] === 0, metal: HS.conq.metal, got: st, spells: HS.witch.known.slice(kn0), schools: HS.witch.known.slice(kn0).map(k => HSPELL[k].p),
    title: R.title, banner: G.banner ? G.banner.text : '', lines: (R.lines || []).map(l => l[0]), raise: HCONQ.raise.length, held: [hFlankHeld(-1), hFlankHeld(1)], stone: !!stone, lit0, lit: !!HS.way.lit[s.reg] }; })"""

# ---------------- a stockade ----------------
a = t.js(TAKE + '(%d)' % IDS['stockade'])
print('stockade', a, flush=True)
t.check('a stockade taken: its region is claimed, and it is written down', a['reg'] and a['own'], a)
t.check('a stockade opens no metal, no spell, nothing out of its forge, and holds no road', a['metal'] == 0 and not a['spells'] and a['got'] == {'iron': 0, 'steel': 0, 'crystal': 0} and a['held'] == [False, False], a)
t.check('its banner says it is yours, and its card (4.8: WHAT THIS OPENED) that the dark pulls back', a['banner'] == 'THE STOCKADE IS YOURS' and a['title'] == 'WHAT THIS OPENED' and any('dark pulls back' in l for l in a['lines']), a)
t.check('a stockade does not tell you its road is held, but what would hold it', any('warden\'s hall taken' in l for l in a['lines']), a['lines'])
t.check('its waystone is lit for you, if its region has one', (not a['stone']) or a['lit'], a)

# ---------------- a fort ----------------
b = t.js(TAKE + '(%d)' % IDS['fort'])
print('fort', b, flush=True)
t.check('a fort\'s smiths teach your forge one metal past its own', b['metal'] == 1 and t.js("hSpoilMetal()") == 1, b)
t.check('and what its forge held comes home; a fort holds no road', b['got'] == {'iron': C['ore'][2]['iron'], 'steel': 0, 'crystal': 0} and b['held'] == [False, False], b)
r = t.js("""(() => { const out = [hForgeArms(), hArmsList().find(o => o.n === 'IRON SWORD'), hArmsWhy('w')]; HS.lots['4n'] = { k: 'forge', lv: 1, up: 0, b: 0, seed: 3, acc: 0 }; delete HS.ruins['4n'];
  HS.gear.w = 1; HS.arms.w = 0; out.push(hForgeLv(), hForgeArms(), (hArmsList().find(o => o.n === 'IRON SWORD') || {}).why, hArmsWhy('w'), (hArmsList().find(o => o.n === 'STEEL SWORD') || {}).why); return out; })()""")
t.check('with no forge, the craft waits for one', r[0] == 0, r)
t.check('a blacksmith with the fort\'s craft forges an iron sword, and iron arms for the army', r[3] == 1 and r[4] == 2 and all(s == '' or (s.startswith('needs ') and ', you have ' in s and (' iron, ' in s or ' wood, ' in s)) for s in r[5:7]), r)   # (8.3: what is short, with numbers)
r = t.js("(() => { const h = []; const o = hHead; hHead = (c, x, y, w, a, col, sub) => { h.push(sub); }; try { hLedForge(ctx, 0, 0, 400, 300); } finally { hHead = o; } return h[0]; })()")
t.check('the forge page says so', isinstance(r, str) and r.endswith(', +1 metal'), r)

# ---------------- a castle ----------------
c = t.js(TAKE + '(%d)' % IDS['castle'])
print('castle', c, flush=True)
t.check('a castle teaches no spell (there are none to learn: 16-hearth/63-calm.js)', c['spells'] == [], c)
t.check('a warden\'s castle sends home iron (with the fourteen its hall always gave) and steel, and teaches the second metal', c['got'] == {'iron': C['ore'][3]['iron'] + 14, 'steel': C['ore'][3]['steel'], 'crystal': 0} and c['metal'] == 2 and c['banner'].endswith(' IS YOURS') and c['title'] == 'WHAT THIS OPENED', c)
t.check('a castle holds the road on its side of the country, and says so', c['held'][0 if c['side'] < 0 else 1] and any('road is held' in l for l in c['lines']), c)
SIDE = c['side']

# ---------------- a fortress ----------------
d = t.js(TAKE + '(%d)' % IDS['fortress'])
print('fortress', d, flush=True)
t.check('nor does a fortress', d['spells'] == [], d)
t.check('the metal stops at the config\'s most', d['metal'] == C['metal']['most'], d)
t.check('a fortress sends home steel and crystal', d['got'] == {'iron': 14, 'steel': C['ore'][4]['steel'], 'crystal': C['ore'][4]['crystal']}, d)
t.check('taken twice is taken once', t.js("hConquer(HC.sites[%d], HC.castles[%d], 0, 0)" % (IDS['fortress'], IDS['fortress'])) is None)

# ---------------- the land ----------------
r = t.js("""(([a, b]) => { const Ra = HC.regs[HC.sites[a].reg], Rb = HC.regs.find(R => !hConqReg(R.id) && !R.home); let n = 0, m = 0; for (let i = 0; i < 4000; i++) { if (hConqCalm(Ra)) n++; if (hConqCalm(Rb)) m++; }
  return [n / 4000, m, hConqRing(Ra), hConqRing(Rb)]; })(%s)""" % json.dumps([IDS['castle'], 0]))
t.check('in a claimed region the wild hunts about the config\'s share of the time, and not less elsewhere', abs(r[0] - (1 - C['calm'])) < .04 and r[1] == 0, r)
t.check('and what comes there is a ring gentler', r[2] == C['ring'] and r[3] == 0, r)
r = t.js("""(id => { const R = HC.regs[HC.sites[id].reg], Rb = HC.regs.find(R => !hConqReg(R.id) && !R.home); TOWN.camX = R.cx; TOWN.camY = R.cy; for (let i = 0; i < 300; i++) hConqNight(); const a = HCONQ.nk;
  TOWN.camX = Rb.cx; TOWN.camY = Rb.cy; const b1 = hConqNight(); for (let i = 0; i < 300; i++) hConqNight(); return [a, b1, HCONQ.nk]; })(%d)""" % IDS['castle'])
t.check('the night falls lighter over a claimed region, eased back elsewhere', abs(r[0] - C['night']) < .01 and r[0] < r[1] < 1 and abs(r[2] - 1) < .01, r)

# ---------------- the roads ----------------
H = t.js("[hFlankHeld(-1), hFlankHeld(1)]")
if all(H):
    print('(the castle and the fortress stand on either side: both roads are held already)')
    r = t.js("(() => { HS.raid = null; return HS.rivals.map((rv, i) => { rv.cd = 0; rv.truce = 0; return hRaidPlan('assault', i); }); })()")
    t.check('with both roads held, no raid sets out', all(q is None for q in r), r)
    t.js("(id => { const s = HC.sites[id], rv = hRivalOf(s); delete HS.conq.sites[id]; hLandOf(s).own = 0; if (rv) rv.out = 0; HCONQ.regs = null; return 1; })(%d)" % IDS['fortress' if d['side'] != SIDE else 'castle'])
    SIDE = c['side'] if d['side'] != SIDE else d['side']
    t.check('(one of them given up again for what follows: one road held)', t.js("[hFlankHeld(-1), hFlankHeld(1)]").count(True) == 1)
r = t.js("""(side => { const out = []; HS.raid = null; for (let i = 0; i < HS.rivals.length; i++) { const rv = HS.rivals[i], st = HC.sites[rv.site]; if (rv.out) continue; rv.cd = 0; rv.truce = 0;
  const R = hRaidPlan('assault', i), P = hRaidPlan('pincer', i); out.push([hSideOf(st), R ? R.side : null, P ? P.k : null, P ? P.groups.length : null, P ? P.groups.map(g => g.side) : null]); } return out; })(%d)""" % SIDE)
print('raids', r, flush=True)
t.check('no raid comes down the held road: a warden who lives on its side goes round by the other', len(r) >= 1 and all(q[1] == -SIDE for q in r) and any(q[0] == SIDE for q in r), r)
t.check('a pincer with the other road held is one group, an assault', all(q[2] == 'assault' and q[3] == 1 and q[4] == [-SIDE] for q in r), r)
if not all(H):
    other = t.js("""(side => { const rv = HS.rivals.find(rv => !rv.out && hSideOf(HC.sites[rv.site]) !== side); return rv ? HS.rivals.indexOf(rv) : -1; })(%d)""" % SIDE)
    if other >= 0:
        h = t.js("""(i => { const rv = HS.rivals[i], s = HC.sites[rv.site]; hLandOf(s).c = 1; hHoldTake(rv); return [hFlankHeld(-1), hFlankHeld(1)]; })(%d)""" % other)
        r = t.js("(() => { HS.raid = null; return HS.rivals.map((rv, i) => { rv.cd = 0; rv.truce = 0; return rv.out ? 'out' : hRaidPlan('assault', i); }); })()")
        t.check('a hall taken on the other side holds that road too, and with both held no raid sets out', h == [True, True] and all(q in ('out', None) for q in r), [h, r])

# ---------------- the banner ----------------
r = t.js("""(() => { HCONQ.raise = [{ x: HU.cmd.x + 20, y: HU.cmd.y, t: 0, s: 0 }]; HU.fx = []; const c = HU.cmd, A = HS.army.filter(a => a.u && hAlive(a.u)); for (const a of A.slice(0, 3)) { a.u.x = a.u.px = c.x + 30; a.u.y = a.u.py = c.y; a.u.mor = 40; }
  const n = BALANCE_CONFIG.conquest.raise; for (let i = 0; i < n - 1; i++) tick(); const before = HU.fx.filter(f => f.k === 'burst').length; tick(); const after = HU.fx.filter(f => f.k === 'burst').length;
  return [before, after, A.slice(0, 3).map(a => a.u.mor), HCONQ.raise.length]; })()""")
t.check('the banner catches the wind at the top of its pole: a burst, and heart for those of yours about it', r[1] > r[0] and all(m >= 55 for m in r[2]) and r[3] == 1, r)
t.step(C['raise'] + 380)
t.check('and the pole is gone in time', t.js("HCONQ.raise.length") == 0)

# ---------------- the siege, told afterwards ----------------
r = t.js("""(() => { const s = HC.sites.find(s => s.kind === 'camp' && hCastleOf(s) && !hLandOf(s).c && !HS.conq.sites[s.id] && !Object.values(%s).includes(s.id)); if (!s) return null; const K = hCastleOf(s), c = HU.cmd;
  c.x = c.px = K.x; c.y = c.py = K.yS + 60; hSiteSpawn(s); const V = HSITE.live[s.id]; if (!V) return 'no garrison';
  const A = HS.army.filter(a => a.u && hAlive(a.u)); for (const a of A) { a.u.x = a.u.px = K.x; a.u.y = a.u.py = (K.yN + K.yS) / 2; }
  const up = A[0], gone = A[1]; up.xp = HRANK_XP[hRankOf(up) + 1] - .05; const r0 = hRankOf(up); hConqWatch(s);
  HS.army.splice(HS.army.indexOf(gone), 1); gone.u.gone = true; up.k = (up.k | 0) + 2;
  for (const u of V.units) { u.dead = true; u.hp = 0; } V.res = []; TOWN.report = null; TOWN.repq = []; G.says = []; G.sayCur = null;
  hSiteCleared(s, V); const R = TOWN.report || {}; return { title: R.title, lines: (R.lines || []).map(l => l[0]), n: V.units.length, up: up.n, r0, r1: hRankOf(up), gone: gone.n, said: (G.says || []).map(q => q[0] || q).join(' | ') + ' ' + (G.sayCur ? JSON.stringify(G.sayCur).slice(0, 200) : '') }; })()""" % json.dumps(list(IDS.values())))
print('siege', json.dumps(r)[:900], flush=True)
ok = isinstance(r, dict)
t.check('the siege is told: A SIEGE WON', ok and r['title'] == 'A SIEGE WON', r)
t.check('how many of them were put down, and how many by your soldiers', ok and any(l.startswith('%d of them put down' % r['n']) and '2 by your soldiers' in l for l in r['lines']), r)
t.check('who of yours fell', ok and any(l.startswith('Fell: ') and r['gone'] in l for l in r['lines']), r)
t.check('who earned a rank, and the rank', ok and r['r1'] == r['r0'] + 1 and any(l.startswith('Earned a rank: ') and r['up'] in l for l in r['lines']), r)
t.check('what waits in its stores, and to raise the banner', ok and any(l.startswith('In its stores, to break open: ') for l in r['lines']) and any('Raise your banner' in l for l in r['lines']), r)

# ---------------- a tier grown ----------------
r = t.js("(() => { HU.fx = []; HCONQ.surge = 0; G.flash = 0; HS.tier = 1; hTierSurge(); return [HCONQ.surge, HU.fx.filter(f => f.k === 'ember').length, HU.fx.filter(f => f.k === 'ring').length, G.flash > .4, HVIL.fest > 0]; })()")
t.check('a tier grown: the hearthfire surges (embers, rings of light, a flash) and the town makes a feast of it', r[0] > 0 and r[1] >= 20 and r[2] >= 3 and r[3] and r[4], r)

# ---------------- kept ----------------
r = t.js("""(() => { const q = () => JSON.stringify([HS.conq.sites, HS.conq.metal, hFlankHeld(-1), hFlankHeld(1)]), a = q(), d = JSON.parse(JSON.stringify(hearthSave())); hearthLoad(d); hearthBegin(false); const b = q();
  delete d.conq; hearthLoad(d); hearthBegin(false); HCONQ.old = 1; hConqTick(); const c = JSON.stringify([HS.conq.metal, hFlankHeld(-1) || hFlankHeld(1), Object.keys(HS.conq.sites).length]); return [a, b, c, HS.rivals.map(r => r.site + ':' + r.out).join(), JSON.stringify([HS.land[27], HS.land[45], HS.land[54]])]; })()""")
print('kept', r, flush=True)
t.check('what was taken is kept with the town', r[0] == r[1], r)
o = json.loads(r[2])
t.check('an old save without it counts what it had taken quietly, its smiths\' craft with it', o[0] == C['metal']['most'] and o[1] and o[2] >= 3, r)

# ---------------- drawn ----------------
t.js("(() => { const c = HU.cmd; HCONQ.raise = [{ x: c.x + 20, y: c.y, t: 60, s: 0 }]; HCONQ.surge = 60; TOWN.snap = 1; return 1; })()")
t.step(2); t.js("render(1); render(1)")
t.check('the banner going up and the surge are drawn without a fault', not t.errs, t.errs[:2])
t.done()
