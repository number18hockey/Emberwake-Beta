# A siege, a piece at a time (game/16-hearth/51-siege.js; its hooks in 41-castles.js, 12-units.js, 28-witch.js,
# 17-sites.js and 8-panels.js; its numbers in BALANCE_CONFIG.siege), on one country (seed 50, as castles.py has it).
# Checked here: what each gate takes to break is the config's; the braziers stand inside the walls, either side of the
# way in and before the keep (a fortress: at its inner gate), never on what is built; the bows see further by them lit,
# no further put out, and less put out at night. Under the horn: the bows on the towers shoot, and quicker; the first
# wave turns out of the barracks when it is due after the last of the reserve, then one every so often, no more than so
# many, and none once the barracks burn; an outlaws' camp sends its waves out of its tents. The warden's E: a brazier of
# theirs put out (not with one of theirs by it), then lit for your own; the barracks set alight from their door. A lit
# brazier closes the wounds of its own side only; a fire pot burns the barracks, and frost puts out a brazier it falls
# on and no other. The captain: a boss, its health the config's times a common captain's; at the first threshold it
# rallies (the reserve turns out at once), at the second it is enraged (quicker, and a wave if the barracks have one
# left); its cleave lands on whoever is in its cone and nobody behind it, its charge stuns whoever is in its lane, its
# war cry throws down whoever of yours is in its ring and puts heart into its own; and a great blow is broken off when
# it is stunned in the wind-up. Kept with the place (and an old save without it loads), lit for them again each morning.
# The plate under the boss bar says how the siege stands while the horn is up, and the screen is drawn with all of it,
# without a fault.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

t = Town()
t.grow(); t.step(200)
TIERS = ('stockade', 'fort', 'castle', 'fortress')
MAKE = """(seed => { SEED = seed; HC.key = null; hCountryMake(); HS.rivals = []; hRaidBegin(); for (const rv of HS.rivals) { rv.truce = 0; rv.out = 0; } HU.truce = {};
  const ring = K => HC.regs[HC.sites[K.id].reg].ring * 10 + HC.sites[K.id].lv, by = {}; for (const K of Object.values(HC.castles).sort((a, b) => ring(a) - ring(b))) { const s = HC.sites[K.id]; if (K.wet || K.tier !== K.lay || by[K.tier] !== undefined) continue; by[K.tier] = K.id; } return by; })"""
seed = 50
pick = t.js(MAKE + '(%d)' % seed)
while not all(k in pick for k in TIERS) and seed < 120:
    seed += 1; pick = t.js(MAKE + '(%d)' % seed)
t.step(4)
print('country', seed, pick, flush=True)
t.check('a country with one stronghold of each kind on dry ground', all(k in pick for k in TIERS), [seed, pick])
t.js("HARMY.sel = 7; hOrder('hold'); 0")
S = t.js("BALANCE_CONFIG.siege")
IDS = json.dumps([pick[k] for k in TIERS])

# ---------------- the gates, the braziers, the bows' sight ----------------
r = t.js("(ids => ids.map(id => { const K = HC.castles[id]; return [K.tier, K.ghp, BALANCE_CONFIG.siege.gate[K.lay]]; }))(%s)" % IDS)
t.check('what each gate takes to break is the config\'s, and the inner gate\'s too', all(q[1] == q[2] for q in r) and t.js("HCT_IN") == S['gate']['inner'], r)
r = t.js("""(ids => ids.map(id => { const K = HC.castles[id], P = hSiegeBraz(K), on = p => K.blds.some(b => p.x > b.x - b.b[0] && p.x < b.x + b.b[0] && p.y > b.y - b.b[1] && p.y < b.y);
  return [K.tier, P.length, BALANCE_CONFIG.siege.brazier.n[K.lay], P.every(p => hCastleIn(K, p.x, p.y)), P.every(p => !on(p)), [P.filter(p => p.y > K.yS - 46 && p.x < K.gate.x).length, P.filter(p => p.y > K.yS - 46 && p.x > K.gate.x).length],
    K.inner ? P.filter(p => Math.abs(p.y - (K.inner.y + 16)) <= 26).length : -1, !!hSiegeBar(K), hSiegeBarN(K)]; }))(%s)""" % IDS)
print('braziers', r)
t.check('each has its braziers (as many as the config says, where there is room): inside its walls, never on what is built',
        all(2 <= q[1] <= q[2] and q[3] and q[4] for q in r) and r[2][1] == r[2][2] and r[3][1] == r[3][2], r)
t.check('a pair either side of the way in, and in a fortress a pair at its inner gate', all(q[5] == [1, 1] for q in r) and r[3][6] == 2, r)
t.check('a castle and a fortress have barracks; an outlaws\' camp, its tents', [q[7] for q in r] == [True] * 4 and [q[8] for q in r] == ['tents', 'tents', 'barracks', 'barracks'], r)
C = pick['castle']
r = t.js("""(id => { const s = HC.sites[id], K = HC.castles[id], L = hLandOf(s), P = hSiegeBraz(K), dn = G.dn, all = (1 << P.length) - 1, out = [];
  L.bd = L.by = 0; G.dn = 1; out.push(hSiegeSight(K, L)); L.bd = all; out.push(hSiegeSight(K, L)); G.dn = .1; out.push(hSiegeSight(K, L)); L.bd = 0; out.push(hSiegeSight(K, L));
  L.bd = 1; G.dn = 1; out.push(hSiegeSight(K, L)); L.bd = 0; L.by = all; out.push(hSiegeSight(K, L)); L.bd = L.by = 0; G.dn = dn; return [out.map(v => Math.round(v * 1000) / 1000), P.length]; })(%d)""" % C)
B = S['brazier']; n = r[1]; v = r[0]
t.check('the bows see further by their braziers lit, no further with them out, less with them out at night',
        abs(v[0] - B['range']) < .002 and abs(v[1] - 1) < .002 and abs(v[2] - B['dark']) < .002 and abs(v[3] - B['range']) < .002, v)
t.check('each one out takes its share off; lit for you, they light nothing for them', abs(v[4] - (1 + (B['range'] - 1) * (n - 1) / n)) < .002 and abs(v[5] - 1) < .002, v)

# ---------------- at the castle, under the horn ----------------
GO = """([x, y]) => { const c = HU.cmd; c.x = c.px = x; c.y = c.py = y; c.path = null; c.mx = null; c.inv = 1e9; c.hp = c.maxhp; c.st = 'idle'; TOWN.snap = 1; G.banner = null; return true; }"""
def go(x, y): t.pg.evaluate(GO, [x, y])
k = t.js("(K => ({ gx: K.gate.x, yS: K.yS, x: K.x, yN: K.yN }))(HC.castles[%d])" % C)
go(k['gx'], k['yS'] + 320); t.step(64)
HUD = "(() => { const seen = [], D = drawText, T = textC; window.drawText = function (c, s) { seen.push(String(s)); return D.apply(this, arguments); }; window.textC = function (c, s) { seen.push(String(s)); return T.apply(this, arguments); }; let h; try { h = hSiegeHud(ctx, 60); } finally { window.drawText = D; window.textC = T; } return [h, seen]; })()"
r = t.js(HUD)
t.check('no plate while the horn is not up', r[0] == 0, r)
go(k['gx'], k['yS'] + 100)
t.js("(id => { const s = HC.sites[id], K = HC.castles[id], V = HSITE.live[id]; hCastleAlarm(s, HU.cmd, 1); return 1; })(%d)" % C); t.step(2)
r = t.js(HUD); txt = ' '.join(r[1])
print('plate', r)
t.check('under the horn, a plate: the gate, the bows, the barracks, the fires and the captain', r[0] in (28, 38, 48) and 'THE SIEGE OF' in txt and 'GATE' in txt and 'BOWS' in txt and 'BARRACKS' in txt and 'FIRES' in txt and 'CAPTAIN I' in txt, r)
# the bows: under the horn they shoot, and quicker than before it
shot = t.until("(id => { const V = HSITE.live[id]; return (V.tw || []).concat(V.gw || []).some(T => T.shotT > 0); })(%d)" % C, 2400, 10)
r = t.js("(id => { const V = HSITE.live[id], K = HC.castles[id], T = (V.tw || []).concat(V.gw || []).filter(T => T.shotT > 0).sort((a, b) => b.shotT - a.shotT)[0]; return T ? [T.cdT - T.shotT, HCT[K.tier].bow.cd] : null; })(%d)" % C)
t.check('under the horn the bows on its towers shoot at you, and quicker', bool(shot) and r is not None and round(r[1] * S['tower']['alarm']) <= r[0] <= round(r[1] * S['tower']['alarm']) + 24, [shot, r])
# the waves
TURN = "(id => { const s = HC.sites[id], K = HC.castles[id], V = HSITE.live[id], rv = s.kind === 'hold' ? hRivalOf(s) : null; while (V.res.length) hCastleTurnOut(s, K, V, rv); V.wvT = 0; V.wv = 0; return 1; })(%d)"
t.js(TURN % C); t.step(3)
r = t.js("(id => { const V = HSITE.live[id]; return [V.wvT - HU.t, V.wv | 0]; })(%d)" % C)
t.check('the first wave is due a while after the last of the reserve is out', abs(r[0] - S['wave']['first']) <= 4 and r[1] == 0, r)
WAVE = """(id => { const V = HSITE.live[id], K = HC.castles[id], n0 = V.units.filter(u => u.wave).length; V.wvT = HU.t + 1; for (let i = 0; i < 3; i++) tick();
  const B = hSiegeBar(K), [dx, dy] = hSiegeDoor(B), W = V.units.filter(u => u.wave).slice(n0); return [V.wv | 0, W.length, W.every(u => Math.hypot(u.x - dx, u.y - dy) < 40), V.wvT - HU.t, W.map(u => u.pk)]; })(%d)"""
r = t.js(WAVE % C)
t.check('when it is due, a wave turns out of the barracks door, as many as the config says, and the next is due after so long',
        r[0] == 1 and r[1] == S['wave']['n']['castle'] and r[2] and S['wave']['every'] - 6 <= r[3] <= S['wave']['every'], r)
for i in range(6): r = t.js(WAVE % C)
t.check('no more than so many waves', r[0] == S['wave']['most']['castle'] and r[1] == 0, r)
r = t.js("(id => { const V = HSITE.live[id], L = hLandOf(HC.sites[id]); V.wv = 0; L.bf = 1; V.wvT = HU.t + 1; for (let i = 0; i < 3; i++) tick(); const a = V.wv | 0; L.bf = 0; V.wvT = HU.t + 1e6; return a; })(%d)" % C)
t.check('and none once the barracks burn', r == 0, r)

# the warden's E at a brazier, and at the barracks
r = t.js("""(id => { const s = HC.sites[id], K = HC.castles[id], V = HSITE.live[id], L = hLandOf(s), P = hSiegeBraz(K), p = P[0], c = HU.cmd; L.bd = L.by = 0;
  const lab = () => { hNearScan(); return HWD.near ? [HWD.near.label, HWD.near.hold] : null; };
  const g = V.units.find(u => hAlive(u) && !u.tower && !u.capS), back = [[g, g.x, g.y]]; g.x = g.px = p.x + 10; g.y = g.py = p.y; c.x = c.px = p.x; c.y = c.py = p.y + 12; hGridBuild(); const a = lab();
  for (const u of V.units) if (hAlive(u) && !u.tower && Math.hypot(u.x - p.x, u.y - p.y) < 90) { if (u !== g) back.push([u, u.x, u.y]); u.x = u.px = K.x; u.y = u.py = K.yN + 24; } hGridBuild();
  const b = lab(); if (HWD.near) HWD.near.act(); const s1 = hBrazSt(L, p), al = !!V.alarm; const d = lab(); if (HWD.near) HWD.near.act(); const s2 = hBrazSt(L, p), e = lab();
  const Bk = hSiegeBar(K), [dx, dy] = hSiegeDoor(Bk); for (const u of V.units) if (hAlive(u) && !u.tower && Math.hypot(u.x - dx, u.y - dy) < 90) { back.push([u, u.x, u.y]); u.x = u.px = K.x; u.y = u.py = K.yN + 24; }
  c.x = c.px = dx; c.y = c.py = dy + 10; hGridBuild(); const f = lab(); if (HWD.near && /alight/.test(HWD.near.label)) HWD.near.act(); const bf = L.bf | 0; L.bf = 0;
  for (const [u, x, y] of back) { u.x = u.px = x; u.y = u.py = y; } const bits = [L.bd, L.by, 1 << p.i]; L.bd = L.by = 0; c.x = c.px = K.gate.x; c.y = c.py = K.yS + 100; return [a, b, s1, al, d, s2, e, f, bf, bits]; })(%d)""" % C)
print('E', r)
put, light, burn = 'put out the brazier', 'light the brazier for your own', 'set the barracks alight'
t.check('not to be put out with one of theirs standing by it', not r[0] or r[0][0] != put, r[0])
t.check('E held at a brazier of theirs puts it out (and the horn is up)', r[1] == [put, B['hold']] and r[2] == 1 and r[3], r[1:4])
t.check('E again lights it for your own', r[4] == [light, B['hold']] and r[5] == 2 and r[9][0] == 0 and r[9][1] == r[9][2] and (not r[6] or r[6][0] not in (put, light)), r[4:7] + [r[9]])
t.check('E held at the barracks door sets them alight', r[7] == [burn, S['wave']['hold']] and r[8] == 1, r[7:9])

# a lit brazier closes the wounds of its own side
HEAL = """((id, mine) => { const s = HC.sites[id], K = HC.castles[id], V = HSITE.live[id], L = hLandOf(s), P = hSiegeBraz(K), p = P[0], all = (1 << P.length) - 1;
  L.bd = all & ~1; L.by = mine ? 1 : 0; const mk = (x, y, team) => { const u = hRaider('archer', x, y, team, team ? V.sd.col : 0, 2, 1, { name: 'x' }); u.brain = null; u.inv = 1e9; u.hp = u.maxhp - 30; u.calm = 0; return u; };
  const W = [mk(p.x, p.y + 10, 0), mk(K.gate.x, K.yS + 220, 0), mk(p.x + 4, p.y + 12, V.sd.team), mk(K.gate.x + 20, K.yS + 220, V.sd.team)], h0 = W.map(u => u.hp);
  for (let i = 0; i < 61; i++) tick(); const d = W.map((u, i) => Math.round((u.hp - h0[i]) * 10) / 10); for (const u of W) u.gone = true; L.bd = L.by = 0; return [d[0] - d[1], d[2] - d[3]]; })"""
a = t.js(HEAL + "(%d, true)" % C); b = t.js(HEAL + "(%d, false)" % C)
t.check('a brazier lit for you closes your people\'s wounds, not theirs; one lit for them, theirs and not yours',
        a[0] >= B['heal'] - .05 and abs(a[1]) < .05 and b[1] >= B['heal'] - .05 and abs(b[0]) < .05, [a, b])

# fire on the barracks, frost on a brazier
r = t.js("""(id => { const s = HC.sites[id], K = HC.castles[id], L = hLandOf(s), Bk = hSiegeBar(K), P = hSiegeBraz(K); L.bf = 0; L.bd = L.by = 0;
  hFireBurst(K.gate.x, K.yS + 160, HU.cmd); const a = L.bf | 0; hFireBurst(Bk.x, Bk.y - 4, HU.cmd); const b = L.bf | 0; L.bf = 0;
  hSiegeQuench(P[0].x + 4, P[0].y, 16); const q = P.map(p => hBrazSt(L, p)); L.bd = 0; return [a, b, q]; })(%d)""" % C)
t.check('a fire pot on the barracks sets them alight (and one elsewhere does not)', r[0] == 0 and r[1] == 1, r)
t.check('frost over a brazier of theirs puts it out, and none it does not fall on', r[2][0] == 1 and all(q == 0 for q in r[2][1:]), r)

# ---------------- the captain ----------------
r = t.js("""(id => { const s = HC.sites[id], K = HC.castles[id], V = HSITE.live[id], u = V.units.find(o => o.capS && hAlive(o)); if (!u) return null;
  const ref = hRaider('captain', K.gate.x, K.yS + 400, V.sd.team, V.sd.col, V.sd.str, V.sd.tier, { name: 'x' }), k = u.maxhp / ref.maxhp; ref.gone = true;
  return [!!u.boss, u.brain === hCapBrain, u.mass >= 1.7, u.capS.st, Math.round(k * 100) / 100]; })(%d)""" % C)
t.check('the captain: a fight of its own, in its first stage, as hard as the config says', r and r[:4] == [True, True, True, 1] and abs(r[4] - S['captain']['hp']['castle']) < .02, r)
STAGE = """((id, k) => { const s = HC.sites[id], V = HSITE.live[id], L = hLandOf(s), u = V.units.find(o => o.capS && hAlive(o)); V.res = [V.comp.findIndex(c => c !== 'captain')]; V.resT = HU.t + 1e6; V.wv = 0; L.bf = 0; V.wvT = HU.t + 1e6;
  u.hp = Math.round(u.maxhp * k); for (let i = 0; i < 6; i++) tick(); return [u.capS.st, V.res.length, u.fast || 0, Math.round(u.mor), V.wv | 0]; })"""
r = t.js(STAGE + "(%d, %s)" % (C, S['captain']['stages'][0] - .04))
t.check('worn past its first threshold, it rallies: the reserve turns out at once', r[0] == 2 and r[1] == 0, r)
r = t.js(STAGE + "(%d, %s)" % (C, S['captain']['stages'][1] - .04))
t.check('past its second, it is enraged: quicker, its heart up, and the barracks send a wave', r[0] == 3 and abs(r[2] - S['captain']['rage']['fast']) < .001 and r[3] >= 95 and r[4] == 1, r)
# its great blows, out where nothing else is about: its own and three of yours to take them
r = t.js("""(id => { const s = HC.sites[id], K = HC.castles[id], V = HSITE.live[id], L = hLandOf(s), u = V.units.find(o => o.capS && hAlive(o)); L.bf = 1;
  for (const o of V.units) if (o !== u && !o.tower && hAlive(o)) hFell(o, null); const X = K.gate.x, Y = K.yS + 300; HU.cmd.x = HU.cmd.px = X + 170; HU.cmd.y = HU.cmd.py = Y;
  u.x = u.px = X; u.y = u.py = Y; u.st = 'idle'; u.hp = u.maxhp; window.__cap = { u, X, Y }; return 1; })(%d)""" % C)
SET = """((k, at, D, len, pre) => { const { u, X, Y } = __cap, V = HSITE.live[HC.sites[u.site].id], mk = (dx, dy, team) => { const o = hRaider('archer', X + dx, Y + dy, team, team ? V.sd.col : 0, 2, 1, { name: 'x' }); o.x = o.px = X + dx; o.y = o.py = Y + dy; o.brain = null; o.calm = 0; o.mor = 80; o.hp = o.maxhp = 500; return o; };
  u.x = u.px = X; u.y = u.py = Y; u.st = 'idle'; u.stT = 0; u.setp = 0; u.dash = null; const A = mk(at[0], at[1], 0), Bo = mk(at[2], at[3], 0), F = mk(-16, 6, V.sd.team), h = [A.hp, Bo.hp]; hGridBuild();
  hCapSet(u, k, 0, BALANCE_CONFIG.siege.captain[D], len); const w = u.windT - 2; if (pre) { for (let i = 0; i < 3; i++) tick(); u.st = 'stun'; u.stT = 80; }
  for (let i = 0; i < w + 1; i++) tick(); const out = { a: [Math.round(h[0] - A.hp), A.st, Math.round(A.mor)], b: [Math.round(h[1] - Bo.hp), Bo.st], f: [Math.round(F.mor), !!(F.ws && F.ws.chant > HU.t)], marks: HCOMBO.marks.filter(m => m.by === u).length, setp: u.setp, w };
  for (const o of [A, Bo, F]) o.gone = true; u.st = 'idle'; u.stT = 0; return out; })"""
r = t.js(SET + "('cone', [24, 0, -26, 0], 'cleave', 0, false)")
t.check('its cleave lands on whoever of yours is in its cone, and nobody behind it', r['a'][0] > 0 and r['b'][0] == 0, r)
r = t.js(SET + "('lane', [64, 0, 64, 30], 'charge', 110, false)")
t.check('its charge throws down whoever is in its lane, and nobody beside it', r['a'][0] > 0 and r['a'][1] == 'stun' and r['b'][0] == 0 and r['b'][1] != 'stun', r)
r = t.js(SET + "('ring', [30, 0, 130, 0], 'cry', 0, false)")
t.check('its war cry throws down whoever of yours is in its ring, shakes them, and puts heart into its own', r['a'][1] == 'stun' and r['a'][2] <= 80 - S['captain']['cry']['mor'] + 6 and r['b'][1] != 'stun' and r['f'][0] >= 95 and r['f'][1], r)
r = t.js(SET + "('cone', [24, 0, -26, 0], 'cleave', 0, true)")
t.check('stunned in its wind-up, a great blow is broken off: no mark left, and nobody hurt', r['a'][0] == 0 and r['marks'] == 0, r)

# ---------------- kept with the place, and lit again each morning ----------------
r = t.js("""(id => { const L = hLandOf(HC.sites[id]); Object.assign(L, { bf: 1, bd: 5, by: 2 }); const d = JSON.parse(JSON.stringify(hLandSave())), S2 = {}, S3 = {}; hLandLoad(S2, d);
  const old = {}; old[id] = d[id].slice(0, 10); hLandLoad(S3, old); const a = [S2.land[id].bf, S2.land[id].bd, S2.land[id].by], b = [S3.land[id].bf | 0, S3.land[id].bd | 0, S3.land[id].by | 0];
  hCastleMend(); const c = [L.bf, L.bd | 0, L.by | 0]; L.bf = 0; return [a, b, c]; })(%d)""" % C)
t.check('the barracks burnt and the braziers out or yours are kept with the place, and an old save loads without them', r[0] == [1, 5, 2] and r[1] == [0, 0, 0], r)
t.check('each morning their braziers are lit for them again (the barracks stay burnt)', r[2] == [1, 0, 0], r)

# ---------------- an outlaws' camp: its waves out of its tents ----------------
D = pick['stockade']
k = t.js("(K => ({ gx: K.gate.x, yS: K.yS }))(HC.castles[%d])" % D)
go(k['gx'], k['yS'] + 100); t.step(64)
t.js("(id => { hCastleAlarm(HC.sites[id], HU.cmd, 1); return 1; })(%d)" % D); t.step(2); t.js(TURN % D)
r = t.js(WAVE % D)
t.check('an outlaws\' camp sends its waves out of its tents', r[0] == 1 and r[1] == S['wave']['n']['stockade'] and r[2], r)
r = t.js(HUD); txt = ' '.join(r[1])
t.check('and the plate says so', r[0] in (28, 38, 48) and 'TENTS' in txt, r)
r = t.js("""(id => { const s = HC.sites[id], K = HC.castles[id], V = HSITE.live[id], c = HU.cmd, Bk = hSiegeBar(K), [dx, dy] = hSiegeDoor(Bk), back = [];
  for (const u of V.units) if (hAlive(u) && !u.tower && Math.hypot(u.x - dx, u.y - dy) < 90) { back.push([u, u.x, u.y]); u.x = u.px = K.x0 - 200; u.y = u.py = K.yS + 200; }
  c.x = c.px = dx; c.y = c.py = dy + 10; hGridBuild(); hNearScan(); const a = HWD.near ? HWD.near.label : null; for (const [u, x, y] of back) { u.x = u.px = x; u.y = u.py = y; } return a; })(%d)""" % D)
t.check('their tents are set alight from their door', r == 'set the tents alight', r)

# ---------------- drawn, all of it ----------------
t.js("(id => { const s = HC.sites[id], K = HC.castles[id], L = hLandOf(s), P = hSiegeBraz(K); L.bd = 1; L.by = 2; L.bf = 1; HU.cmd.x = HU.cmd.px = K.gate.x; HU.cmd.y = HU.cmd.py = K.yS - 30; TOWN.snap = 1; return 1; })(%d)" % D)
t.step(30); t.js("render(1); render(1)"); t.shot('hearth_siege.png')
t.check('the braziers (theirs, out and yours), the burning tents, the marks and the plate are drawn without a fault', not t.errs, t.errs[:2])
t.done()
