# The strongholds out in the country (game/16-hearth/41-castles.js; their places, spoils and banners in 17-sites.js, and
# the war table's view of them in 18-wartable.js), on one country (seed 50) with one of each on dry ground: an outlaws'
# stockade and fort (a camp behind stakes, the fort with a tower of logs at each corner) and a warden's castle and
# fortress (a hall behind stone walls, the fortress with an inner ward round its keep).
# Checked here: which each is goes by how far out it stands, and each is harder than the one before (more of them, a
# stronger gate, more bows); a track from its gate out to the road; its garrison at their posts (a guard out in front of the gate, a reserve asleep in the
# barracks); its gate guard comes at you and the bows on its towers shoot; an axe at its gate sounds the horn, and the
# barracks turn out one at a time; a gate broken through stands open; a tower stormed from its foot falls silent; who of
# theirs is dead stays dead, kept and saved with the place; with nobody left to hold it, it falls, and the harder it was
# the more the soldiers who took it learn; an arrow from outside meets the wall, and one through the open gate does not.
# Then what is kept there: the stores, the armoury and the strongroom, not to be broken open while one of theirs stands
# over them, the horn when they are, and what will not go in the pack left there for later; a fallen camp behind stakes
# taken by raising your banner by its fire (its name, its gate and its bows yours from then on, and a cart home each
# morning); the war table (stakes are walls, but not to a raid; a fallen camp can be taken by a party; a garrison thinned
# by a party stays thinned); a fortress's strongroom, not to be got at from outside its inner wall; a hall's own fire;
# and every stronghold drawn, its chests shut and broken open, without a fault.
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

t = Town()
t.grow(); t.step(200)

# the country: seed 50, or (should the country ever come out otherwise) the first after it with one of each on dry ground;
# its halls' wardens as a new town there would have them (how many keep a hall goes by its warden's strength too)
TIERS = ('stockade', 'fort', 'castle', 'fortress')
MAKE = """(seed => { SEED = seed; HC.key = null; hCountryMake(); HS.rivals = []; hRaidBegin(); for (const rv of HS.rivals) { rv.truce = 0; rv.out = 0; } HU.truce = {};
  const ring = K => HC.regs[HC.sites[K.id].reg].ring * 10 + HC.sites[K.id].lv, by = {}; for (const K of Object.values(HC.castles).sort((a, b) => ring(a) - ring(b))) { const s = HC.sites[K.id]; if (K.wet || K.tier !== K.lay || by[K.tier] !== undefined) continue; by[K.tier] = K.id; } return by; })"""
seed = 50
pick = t.js(MAKE + '(%d)' % seed)
while not all(k in pick for k in TIERS) and seed < 120:
    seed += 1; pick = t.js(MAKE + '(%d)' % seed)
t.step(4)
print('country', seed, pick, flush=True)
t.check('a country with an outlaws\' stockade and fort, and a warden\'s castle and fortress, each on dry ground', all(k in pick for k in TIERS), [seed, pick])
t.js("HARMY.sel = 7; hOrder('hold'); 0")

# which each is, and how hard
o = t.js("""(() => { const out = { bad: [] }; for (const K of Object.values(HC.castles)) { const s = HC.sites[K.id], ring = HC.regs[s.reg].ring;
    if (K.tier === 'stockade' && !(s.kind === 'camp' && s.lv === 1 && ring === 1) || K.tier === 'fort' && !(s.kind === 'camp' && s.lv >= 2) || K.tier === 'castle' && !(s.kind === 'hold' && ring === 1) || K.tier === 'fortress' && !(s.kind === 'hold' && ring >= 2) || K.lay === 'grand' && ring < 3) out.bad.push([K.tier, s.kind, s.lv, ring]); }
  out.hard = %s.map(id => { const K = HC.castles[id], s = HC.sites[id]; return [K.tier, hSiteComp(s).length, K.ghp, K.towers.filter(q => q.bow).length + K.gate.bows.length, !!K.inner]; }); return out; })()""" % [pick[k] for k in TIERS])
print('hard', o['hard'])
t.check('a camp of the first ring is a stockade and one further on a fort; a hall of the near ring is a castle, further out a fortress', o['bad'] == [], o['bad'])
h = o['hard']
t.check('each is harder than the one before: more of them, a stronger gate, as many bows or more; only the fortress has an inner ward',
        all(h[j][1] > h[j - 1][1] and h[j][2] > h[j - 1][2] and h[j][3] >= h[j - 1][3] for j in range(1, 4)) and [q[4] for q in h] == [False, False, False, True], h)
o = t.js("""(ids => ids.map(id => { const K = HC.castles[id], r = HC.roads.find(r => r.hw === 4 && r.pts.length && Math.abs(r.pts[0][0] - K.gate.x) < 2 && Math.abs(r.pts[0][1] - (K.yS + 4)) < 2); if (!r) return [K.tier, 0];
  const end = r.pts[r.pts.length - 1], wet = r.pts.some(p => hMapAt(HC.wt, p[0] - HC.x0, p[1] - HC.y0) < 160), on = HC.roads.some(q => q !== r && q.pts.some(p => Math.hypot(p[0] - end[0], p[1] - end[1]) < 2));
  return [K.tier, r.pts.length, hMapAt(HC.rd, K.gate.x - HC.x0, K.yS + 20 - HC.y0) < 128, !wet, on]; }))(%s)""" % [pick[k] for k in TIERS])
t.check('a track leads from the gate out to a road (where no water is in the way)', sum(1 for q in o if q[1] > 1) >= 2 and all(q[2] and q[3] and q[4] for q in o if q[1] > 1), o)

GO = """([x, y]) => { const c = HU.cmd; c.x = c.px = x; c.y = c.py = y; c.path = null; c.mx = null; c.inv = 1e9; c.hp = c.maxhp; c.st = 'idle';
  for (const a of HS.army) { const u = a.u; if (!u || !hAlive(u)) continue; u.x = u.px = x + ((u.id * 37) % 40) - 20; u.y = u.py = y + 30 + ((u.id * 17) % 20); u.path = null; u.mx = null; u.inv = 1e9; }
  for (const q of HARMY.q) { q.cx = q.ax = x; q.cy = q.ay = y + 34; q.path = null; q.goal = null; }
  TOWN.snap = 1; G.banner = null; return true; }"""
STATE = """(id => { const s = HC.sites[id], K = HC.castles[id], V = HSITE.live[id], L = hLandOf(s); if (!V) return { live: false };
  const roles = {}; for (const r in (V.Q || {})) roles[r] = V.Q[r].units.filter(hAlive).length;
  return { live: true, k: !!V.k, roles, res: (V.res || []).length, n0: V.n0, alive: V.units.filter(hAlive).length, alarm: V.alarm, g: L.g, m: L.m, c: L.c,
    gopen: !!(K.gb && K.gb.open), down: (V.tw || []).concat(V.gw || []).filter(T => T.down).length }; })"""
XP = "HS.army.map(a => a.xp)"


def go(x, y): t.pg.evaluate(GO, [x, y])
def state(i): return t.js(STATE + "(%d)" % i)


# ---------------- storming each: its gate, its bows, its horn, its barracks, its towers, and its fall ----------------
learnt = []
for tier in TIERS:
    i = pick[tier]
    k = t.js("(K => ({ gx: K.gate.x, yS: K.yS, yN: K.yN }))(HC.castles[%d])" % i)
    # coming up the road: everyone at their post
    go(k['gx'], k['yS'] + 320); t.step(64)
    s1 = state(i)
    t.check(tier + ': its garrison is about, at their posts', s1['live'] and s1['k'] and s1['alive'] > 0, s1)
    out = t.js("(id => { const V = HSITE.live[id], K = HC.castles[id]; return V.Q.gate ? V.Q.gate.units.every(u => u.y > K.yS) : null; })(%d)" % i)
    t.check(tier + ': its gate guard stands out in front of the gate', out is not False, out)
    t.check(tier + ': a reserve sleeps in its barracks (none in a stockade)', s1['res'] == {'stockade': 0, 'fort': 2, 'castle': 4, 'fortress': 6}[tier], s1['res'])
    # up to the gate: its guard comes at you, and the bows shoot
    go(k['gx'], k['yS'] + 70)
    eng = t.until("(id => { const V = HSITE.live[id]; return !!(V.Q.gate && V.Q.gate.units.some(u => hAlive(u) && (u.tgt === HU.cmd || hypot(u.x - HU.cmd.x, u.y - HU.cmd.y) < 30))); })(%d)" % i, 4000, 30)
    shot = t.until("(id => { const V = HSITE.live[id]; return (V.tw || []).concat(V.gw || []).some(T => T.shotT > 0); })(%d)" % i, 4000, 30)
    t.check(tier + ': its gate guard comes at you', eng or not s1['roles'].get('gate'), state(i))
    t.check(tier + ': and the bows on its towers shoot at you', shot, state(i))
    # an axe at its shut gate: the horn goes up, and the gate gives
    t.js("HU.cmd.kit = 'axe'; 0")
    go(k['gx'], k['yS'] + 7)
    g0 = state(i)['g']
    t.js("""(() => { const c = HU.cmd; for (let n = 0; n < 240; n++) { c.x = c.px = %d; c.y = c.py = %d; c.inv = 1e9; c.hp = c.maxhp; if (c.st === 'idle' && c.cd <= 0) hAttack(c, -Math.PI / 2, null); tick(); } })()""" % (k['gx'], k['yS'] + 7))
    s3 = state(i)
    t.check(tier + ': the warden hacks at its shut gate, and the horn goes up', s3['g'] is not None and s3['g'] < (g0 if g0 is not None else 1) and s3['alarm'] > 0, [g0, s3['g'], s3['alarm']])
    # the reserve turns out
    if s1['res']:
        t.step(30 + 26 * s1['res'])
        s4 = state(i)
        t.check(tier + ': its barracks turn out, one at a time', s4['res'] == 0 and s4['roles'].get('res', 0) >= 1, s4)
    # broken through, the gate stands open
    t.js("(id => { const K = HC.castles[id]; hCastleGateHurt(K.gb, 1e6, HU.cmd); })(%d)" % i); t.step(12)
    s5 = state(i)
    t.check(tier + ': broken through, its gate stands open', s5['g'] == 0 and s5['gopen'], s5)
    # a tower stormed: everyone of theirs gone from near its foot, and you at it, inside (but one of them left, far off and
    # waiting, or the place falls first: one who still holds it, not one who ran from its broken gate, and one who will not
    # run off through it now, with all its fellows felled about it in one stroke, 4.7)
    tw = t.js("(id => { const K = HC.castles[id]; let b = -1, bd = 1e9; K.towers.forEach((q, j) => { if (!q.bow) return; const d = Math.abs(q.x - K.gate.x) + Math.abs(q.y - K.yS); if (d < bd) { bd = d; b = j; } }); return b < 0 ? null : [b, K.towers[b].x, K.towers[b].y, K.towers[b].nm]; })(%d)" % i)
    if tw:
        fx = tw[1] + (14 if tw[1] < k['gx'] else -14); fy = tw[2] - 14 if tw[2] > (k['yN'] + k['yS']) / 2 else tw[2] + 14
        t.js("""(([id, fx, fy]) => { const V = HSITE.live[id], K = HC.castles[id], c = HU.cmd; V.res.length = 0; const far = [2 * K.x - fx, (K.yN + K.yS) / 2];
          const live = V.units.filter(hAlive).sort((p, q) => Math.hypot(q.x - fx, q.y - fy) - Math.hypot(p.x - fx, p.y - fy)), hold = live.find(u => !u.desert) || live[0]; live.filter(u => u !== hold).forEach(u => hFell(u, c));
          for (const u of [hold].filter(Boolean)) { u.x = u.px = far[0]; u.y = u.py = far[1]; u.calm = 1; u.path = null; u.mx = null; u.onRout = null; }
          for (const a of HS.army) if (a.u && hAlive(a.u)) { a.u.x = a.u.px = c.x; a.u.y = a.u.py = c.y + 60; } })([%d, %f, %f])""" % (i, fx, fy))
        t.js("(() => { const c = HU.cmd; c.x = c.px = %f; c.y = c.py = %f; })()" % (fx, fy))
        ok = t.until("(([id, j]) => { const V = HSITE.live[id]; return !!(V && V.tw && V.tw[j].down); })([%d, %d])" % (i, tw[0]), 4000, 20)
        t.check(tier + ': at its foot inside the wall, the ' + tw[3] + ' is stormed and its bow falls silent', ok, state(i))
        t.js("(id => { const V = HSITE.live[id]; for (const u of V.units) u.calm = 0; })(%d)" % i)
    # gone from reach and back: who of theirs is dead stays dead, kept and saved with the place
    before = state(i)
    alive_ci = t.js("(id => HSITE.live[id].units.filter(hAlive).map(u => u.ci).concat(HSITE.live[id].res).sort((a, b) => a - b))(%d)" % i)
    if before['alive'] > 0:
        go(k['gx'] + 3000, k['yS'] + 1400); t.step(64)
        gone = t.js("!HSITE.live[%d]" % i)
        L = t.js("(id => { const L = HS.land[id]; return { m: L.m, n: L.n, g: L.g, c: L.c }; })(%d)" % i)
        back = t.js("(id => { const S = { land: {} }; hLandLoad(S, hLandSave()); const L = S.land[id] || HS.land[id]; return { m: L.m, g: L.g }; })(%d)" % i)
        t.check(tier + ': gone from reach, who of theirs is dead is kept with the place, and saved, and read back the same', gone and L['m'] is not None and L['c'] in (0, None) and back['m'] == L['m'] and back['g'] == L['g'], [gone, L, back])
        go(k['gx'], k['yS'] + 320); t.step(64)
        again = t.js("(id => { const V = HSITE.live[id]; return V ? V.units.filter(hAlive).map(u => u.ci).concat(V.res).sort((a, b) => a - b) : null; })(%d)" % i)
        t.check(tier + ': back again, only those left alive are there', again == alive_ci, [alive_ci, again])
    # the rest put down, with the army at the gate: the place falls, and those who took it learn from it
    go(k['gx'], k['yS'] + 40); xp0 = t.js(XP)
    t.js("(id => { const V = HSITE.live[id]; if (!V) return; V.res.length = 0; for (const u of V.units) if (hAlive(u)) hFell(u, HU.cmd); })(%d)" % i); t.step(64)
    end = t.js("(id => { const L = HS.land[id]; return { c: L.c, n: L.n }; })(%d)" % i)
    xp1 = t.js(XP); learnt.append(round(max([b - a for a, b in zip(xp0, xp1)] or [0]), 3))
    t.check(tier + ': with nobody left to hold it, it falls', (end['c'] or 0) > 0 and end['n'] == 0, end)
    t.js("HU.cmd.kit = 'club'; 0")
t.check('the harder the place, the more the soldiers who took it learn', all(learnt[j] > learnt[j - 1] for j in range(1, 4)) and learnt[0] > 0, learnt)

# arrows from outside a wall mostly end in it; through the open gate they do not
cr = t.js("(id => { const K = HC.castles[id], y = K.yS + 60, x = K.x0 + 20; return [hCastleCross(x, y, x, K.yS - 30), hCastleCross(K.gate.x, y, K.gate.x, K.yS - 30), K.gb.open]; })(%d)" % pick['castle'])
t.check('an arrow from outside meets the wall; one through the open gate does not', cr[0] is not None and cr[1] is None and cr[2], cr)

# ---------------- what a fort keeps, and taking it ----------------
# (another fort if there is one, else the same, all of it as it was: its garrison back, its gate whole, nothing broken open)
fort = t.js("(() => { const f = Object.values(HC.castles).filter(K => K.tier === 'fort' && K.lay === 'fort' && !K.wet).map(K => K.id); return f.find(id => id !== %d) ?? f[0]; })()" % pick['fort'])
t.js("(id => { const L = hLandOf(HC.sites[id]); L.c = 0; delete L.m; L.n = -1; L.lt = 0; L.left = null; L.own = 0; L.g = L.gi = 1; })(%d)" % fort)
NEAR = "(() => { hNearScan(); const b = HWD.near; return b ? b.label : null; })()"
def stand(x, y): t.js("(() => { const c = HU.cmd; c.x = c.px = %f; c.y = c.py = %f; c.st = 'idle'; })()" % (x, y)); return t.js(NEAR)
k = t.js("(K => ({ gx: K.gate.x, yS: K.yS, fire: K.fire, loot: K.loot.map(p => [p.role, p.x, p.y, p.i]) }))(HC.castles[%d])" % fort)
go(k['gx'], k['yS'] + 300); t.step(64)
store = [p for p in k['loot'] if p[0] == 'store'][0]
armory = [p for p in k['loot'] if p[0] == 'armory'][0]
t.check('a fort keeps its stores, its armoury and a strongroom in its keep', sorted(p[0] for p in k['loot']) == ['armory', 'keep', 'store'], k['loot'])
# watched: nothing to break open while one of theirs stands over it
t.js("(([id, x, y]) => { const V = HSITE.live[id]; const u = V.units.find(hAlive); u.x = u.px = x + 20; u.y = u.py = y; u.calm = 1; u.path = null; u.mx = null; for (const o of V.units) if (o !== u && hAlive(o)) o.calm = 1; })([%d, %f, %f])" % (fort, store[1], store[2]))
lab = stand(store[1], store[2] + 6)
t.check('its stores cannot be broken open while one of theirs stands over them', lab != 'break open the stores', lab)
# nobody over them: broken open, onto your back, and the horn
t.js("(([id, x, y]) => { const V = HSITE.live[id]; for (const u of V.units) if (hAlive(u) && Math.hypot(u.x - x, u.y - y) < 120) hFell(u, HU.cmd); for (const r of HRES) HS.pack[r] = 0; })([%d, %f, %f])" % (fort, store[1], store[2]))
lab = stand(store[1], store[2] + 6)
t.check('with nobody over them, they can be broken open', lab == 'break open the stores', lab)
lab = stand(store[1], k['yS'] + 6)
t.check('but not through its stakes, from outside', lab != 'break open the stores', lab)
lab = stand(store[1], store[2] + 6)
r = t.js("(id => { const was = hPackN(); HWD.near.act(); const L = HS.land[id]; return { lt: L.lt, got: hPackN() - was, food: HS.pack.food, alarm: HSITE.live[id].alarm }; })(%d)" % fort)
t.check('broken open: food and timber onto your back, and the horn goes up', r['lt'] == 1 << store[3] and r['got'] > 0 and r['food'] > 0 and r['alarm'] > 0, r)
lab = stand(store[1], store[2] + 6)
t.check('and there is nothing more to break open there', lab != 'break open the stores', lab)
# a full pack: what will not go on your back waits with the place, to be carried off later
t.js("(([id, x, y]) => { const V = HSITE.live[id]; for (const u of V.units) if (hAlive(u) && Math.hypot(u.x - x, u.y - y) < 120) hFell(u, HU.cmd); HS.pack.wood = hPackCap() - hPackN() - 2 + HS.pack.wood; })([%d, %f, %f])" % (fort, armory[1], armory[2]))
lab = stand(armory[1], armory[2] + 6)
r = t.js("(id => { HWD.near.act(); const L = HS.land[id]; return { full: hPackN() >= hPackCap(), left: L.left && HRES.reduce((n, r) => n + (L.left[r] | 0), 0) }; })(%d)" % fort)
t.check('its armoury broken open with a full pack: the rest waits there', lab == 'break open the armoury' and r['full'] and (r['left'] or 0) > 0, [lab, r])
t.js("(() => { for (const r of HRES) HS.pack[r] = 0; })()")
lab = stand(armory[1], armory[2] + 6)
t.check('and is carried off when you come back for it, and then nothing is left', lab == 'carry off the rest of the spoils' and t.js("(() => { HWD.near.act(); return HS.land[%d].left; })()" % fort) is None, lab)
# the rest put down: the fort falls, and your banner goes up by its fire
t.js("(id => { const V = HSITE.live[id]; V.res.length = 0; for (const u of V.units) if (hAlive(u)) hFell(u, HU.cmd); })(%d)" % fort); t.step(64)
t.check('nobody left to hold it, the fort falls', (t.js("HS.land[%d].c" % fort) or 0) > 0, t.js("HS.land[%d]" % fort))
lab = stand(k['fire'][0], k['fire'][1] + 4)
t.check('by its fire: raise the banner of Hearthhold', lab == 'raise the banner of Hearthhold on its wall', lab)
ban = t.js("(() => { HWD.near.act(); return [G.banner].concat(G.bannerQ).filter(Boolean).map(b => b.text); })()"); t.step(12)   # (banners wait their turn)
own = t.js("(id => { const K = HC.castles[id], s = HC.sites[id]; return { own: HS.land[id].own, name: hSiteName(s), gate: K.gb.own, kinds: hMissionKinds(s, HC.regs[s.reg]), words: hTableWords(s, HC.regs[s.reg], 1)[0][0], live: !!HSITE.live[id], t: HU.t, same: hCastleOf(s) === K, d: Math.round(Math.hypot(HU.cmd.x - s.x, HU.cmd.y - s.y)) }; })(%d)" % fort)
t.check('the fort is yours: the banner says so, and its name, its gate and the war table', own['own'] == 1 and 'THE FORT IS YOURS' in ban and own['name'] == 'your fort' and own['gate'] == 0 and own['kinds'] == [] and own['words'].startswith('Yours: your banner'), [ban, own])
st = t.js("(() => { const was = { ...HS.stock }; const n = hLandDay(hTownDay()); return [n, HS.stock.wood - was.wood, HS.stock.food - was.food, HS.stock.iron - was.iron]; })()")
t.check('each morning a cart comes home from it', st[0] >= 1 and st[1] >= 7 and st[2] >= 7 and st[3] >= 2, st)
# its bows are yours: an outlaw come up to it is shot at
t.js("(() => { const c = HU.cmd; c.x = c.px = %f; c.y = c.py = %f; })()" % (k['gx'], k['yS'] + 300)); t.step(30)
t.js("(([x, y]) => { window.FOE = hRaider('brute', x, y, 9, 3, 2, 1, { name: 'a passing outlaw', brain: () => {} }); FOE.nerve = 999; })([%f, %f])" % (k['gx'] + 40, k['yS'] + 60))
shot = t.until("(id => { const V = HSITE.live[id]; return !!(V && (V.tw || []).concat(V.gw || []).some(T => T.shotT > 0 && T.W && T.W.team === 0)); })(%d)" % fort, 4000, 30)
t.check('its bows shoot for you now', shot, t.js("(id => { const V = HSITE.live[id]; return V ? (V.tw || []).map(T => [T.shotT, T.W && T.W.team]) : null; })(%d)" % fort))
t.js("FOE.gone = true; 0")
o = t.js("(id => { const L = HS.land[id]; const S = { land: {} }; hLandLoad(S, hLandSave()); const B = S.land[id] || {}; return [L.own, L.lt, B.own, B.lt]; })(%d)" % fort)
t.check('written down and read back: what was broken open, and whose the fort is', o[0] == 1 and o[2] == 1 and o[1] == o[3] and o[1] > 0, o)

# ---------------- the war table ----------------
cs = t.js("(() => { const out = {}; for (const K of Object.values(HC.castles)) { const s = HC.sites[K.id]; if (s.kind !== 'camp') continue; out[K.tier] = [hSiteType(s, 'raid'), hSiteType(s, 'burn')]; } return out; })()")
t.check('to the war table a raid on a fort or a stockade is men against men, and a party that would burn either goes by stealth (1.10)', cs.get('fort') == ['men', 'stealth'] and cs.get('stockade') == ['men', 'stealth'], cs)
tk = t.js("""(() => { const s = HC.sites.find(q => q.kind === 'camp' && hCastleOf(q) && !(HS.land[q.id] || {}).own && !HSITE.live[q.id]); if (!s) return null; const L = hLandOf(s); L.c = worldDays(); L.n = 0; const R = HC.regs[s.reg];
  return { kinds: hMissionKinds(s, R), words: hTableWords(s, R, 1)[0][0] }; })()""")
t.check('a fallen camp behind stakes can be taken by a party sent from it', tk is not None and tk['kinds'] == ['take'] and 'Raise your banner' in tk['words'], tk)
th = t.js("(() => { const s = HC.sites.find(q => q.kind === 'hold' && hCastleOf(q) && !HSITE.live[q.id]); const L = hLandOf(s); L.c = 0; L.m = 0; L.n = 5; return [hSiteHeld(s).length, hSiteComp(s).length]; })()")
t.check('a garrison thinned by a party stays thinned, by its count', th[0] == 5 and th[1] > 5, th)

# ---------------- a fortress: its strongroom, and its fire ----------------
hold = pick['fortress']
h = t.js("(K => ({ gx: K.gate.x, yS: K.yS, fire: K.fire, inner: K.inner && K.inner.y, keep: K.loot.filter(p => p.role === 'keep').map(p => [p.x, p.y, p.i])[0], arm: K.loot.filter(p => p.role === 'armory').map(p => [p.x, p.y])[0] }))(HC.castles[%d])" % hold)
t.js("(id => { const L = hLandOf(HC.sites[id]); L.c = 0; delete L.m; L.n = -1; L.lt = 0; L.left = null; L.g = L.gi = 1; })(%d)" % hold)
go(h['gx'], h['yS'] + 300); t.step(64)
lab = stand(h['keep'][0], h['inner'] + 6)
t.check("a fortress's strongroom is not to be got at from outside its inner wall", lab != 'break open the strongroom', lab)
lab = stand(h['arm'][0], h['inner'] + 4)
t.check('nor its armoury, which is behind the same wall', h['arm'][1] < h['inner'] and lab != 'break open the armoury', [h['arm'], h['inner'], lab])
t.js("(id => { const V = HSITE.live[id]; V.res.length = 0; for (const u of V.units) if (hAlive(u)) hFell(u, HU.cmd); for (const r of HRES) HS.pack[r] = 0; })(%d)" % hold); t.step(64)
lab = stand(h['keep'][0], h['keep'][1] + 6)
t.check('the fortress fallen, its strongroom can be broken open', lab == 'break open the strongroom', lab)
r = t.js("(() => { HWD.near.act(); return Object.fromEntries(HRES.filter(r => HS.pack[r]).map(r => [r, HS.pack[r]])); })()")
t.check('and holds ember, iron, a relic or two, and crystal', r.get('ember', 0) > 0 and r.get('iron', 0) > 0 and r.get('relics', 0) > 0 and r.get('crystal', 0) > 0, r)
lab = stand(h['fire'][0], h['fire'][1] + 4)
t.check("and by its fire: put out the warden's fire, and light your own", lab is not None and lab.startswith('put out'), lab)

# ---------------- drawn ----------------
o = t.js("""(ids => { const out = []; for (const id of ids) { const K = HC.castles[id], c = HU.cmd; c.x = c.px = K.x; c.y = c.py = K.yS + 30; TOWN.snap = 1; for (let i = 0; i < 3; i++) { tick(); render(1); }
    const L = hLandOf(HC.sites[id]); L.lt = 0; render(1); L.lt = hCastleLtAll(K); render(1); out.push([K.tier, K.loot.length]); } return out; })(%s)""" % [pick[k] for k in TIERS])
t.check('every stronghold is drawn, its chests shut and broken open, without a fault', [q[0] for q in o] == list(TIERS) and all(q[1] >= 1 for q in o), o)
t.shot('hearth_castles.png')

# ---------------- a great fortress, out in the borderlands of a wider country ----------------
GRAND = """(seed => { SEED = seed; HC.key = null; hCountryMake(); HS.rivals = []; hRaidBegin(); for (const rv of HS.rivals) { rv.truce = 0; rv.out = 0; } HU.truce = {};
  const G = Object.values(HC.castles).find(K => K.lay === 'grand'), F = Object.values(HC.castles).find(K => K.lay === 'fortress' && K.tier === 'fortress'); return G ? [G.id, F ? F.id : -1] : null; })"""
seed = 50; gp = t.js(GRAND + '(%d)' % seed)
while not gp and seed < 90:
    seed += 1; gp = t.js(GRAND + '(%d)' % seed)
t.step(4); print('grand', seed, gp, flush=True)
t.check('a country of the second kind has a great fortress in its far ring', bool(gp), [seed, gp])
if gp:
    g = t.js("""(([id, fid]) => { const K = HC.castles[id], s = HC.sites[id], F = fid >= 0 ? HC.castles[fid] : null, sum = K => [K.tier, HC.regs[HC.sites[K.id].reg].ring, K.x1 - K.x0, K.yS - K.yN, K.ghp, K.towers.length, K.towers.filter(q => q.bow).length + K.gate.bows.length, !!K.inner, hSiteComp(HC.sites[K.id]).length, K.blds.filter(b => b.k === 'barracks').length, K.loot.map(p => p.role).sort().join()];
      const r = HC.roads.find(r => r.hw === 4 && r.pts.length && Math.abs(r.pts[0][0] - K.gate.x) < 2 && Math.abs(r.pts[0][1] - (K.yS + 4)) < 2);
      return { g: sum(K), f: F && sum(F), track: !!r, open: hOpenLine(K.gate.x, K.yS + 60, K.gate.x, K.yS + 160, 0) }; })(%s)""" % gp)
    print('grand', g, flush=True)
    G, F = g['g'], g['f']
    t.check('it is a fortress, on the grand plan: wider and deeper, with more towers', G[0] == 'fortress' and G[1] >= 3 and (not F or (G[2] > F[2] and G[3] > F[3] and G[5] > F[5])), [G, F])
    t.check('a stronger gate, more bows, an inner ward, two barracks, and more to keep it than a fortress of the near rings', G[4] > (F[4] if F else 2400) and G[7] and G[9] >= 2 and (not F or (G[6] >= F[6] and G[8] > F[8])), [G, F])
    t.check('its strongroom, armoury and stores, and a track down from its gate', G[10] == 'armory,keep,store' and g['track'] and g['open'], g)
    o = t.js("""(id => { const K = HC.castles[id], c = HU.cmd; c.x = c.px = K.x; c.y = c.py = K.yS + 40; TOWN.snap = 1; for (let i = 0; i < 3; i++) { tick(); render(1); } const L = hLandOf(HC.sites[id]); L.lt = hCastleLtAll(K); render(1); L.lt = 0; render(1); return K.loot.length; })(%d)""" % gp[0])
    t.check('and it is drawn without a fault', o >= 3, o)
    t.shot('hearth_castles_grand.png')
t.done()
