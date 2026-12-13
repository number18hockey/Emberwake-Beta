# Raiders who answer a caster (brief 3.10). A warden who stands off and casts is no longer a turret that nobody shoots
# back at: a raider struck by two of their bolts in a few seconds turns on them (and says so), a captain or a bow sends
# one of his men, and a raid's bows prefer a warden who has just cast, and keep shooting them. In scripted raids where
# the warden only casts, from 90 to 150 px, the raiders reach the warden within ten seconds, and the warden takes damage
# in at least half of them. A fire-raiser struck turns on whoever struck it and sets nothing alight while it fights;
# nobody striking it, it goes back to its fire. And kiting does not drag the raid out of the town: a warden who runs
# 500 px out of it, casting, is followed by at most two raiders, none of them more than ~350 px beyond the walls, while
# the rest stay on the town. (CASTER_BASE=1: the same raids with nobody answering, for the report's table.)
import os, sys, json
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(HERE, 'helpers'))
from hearth import Town

# a warden played by script, who only casts. cast: up to within 150 px of the nearest raider (where they stand off and
# cast, the bolt's own reach being 210), then stands there and throws a bolt at the nearest whenever it is ready, by
# the Z key with the pointer on them, as a person would. kite: runs for CB.H, throwing a bolt at whoever is within
# 200 px as they go, and holds there. CB.m: what came of it (the first cast; when a raider first stood within his
# reach of the warden; the blows and damage they took; who answered; the shouts; how far from the town a raider went;
# how many followed the warden out at once)
BOT = r"""(() => {
window.CB = {};
CB.foes = () => (HS.raid ? HS.raid.units : []).filter(u => hAlive(u) && !u.gone);
CB.clear = () => { keys.KeyW = keys.KeyA = keys.KeyS = keys.KeyD = false; pressed.KeyZ = false; mouse.l = mouse.lp = mouse.r = false; };
CB.go = (x, y) => { const c = HU.cmd, dx = x - c.x, dy = y - c.y, d = Math.hypot(dx, dy) || 1; if (dx / d > .38) keys.KeyD = true; if (dx / d < -.38) keys.KeyA = true; if (dy / d > .38) keys.KeyS = true; if (dy / d < -.38) keys.KeyW = true; };
CB.near = () => { const c = HU.cmd; let f = null, bd = 1e9; for (const u of CB.foes()) { const d = hDist(c, u); if (d < bd) { bd = d; f = u; } } return [f, bd]; };
CB.zap = f => { TOWN.mx = f.x; TOWN.my = f.y - 6; if (!(HWITCH.cd.bolt > 0) && HS.witch.ess >= 8) pressed.KeyZ = true; };
CB.cast = function () { CB.clear(); const c = HU.cmd; if (!hAlive(c)) return; const [f, d] = CB.near(); if (!f) return; if (d > 150) { CB.go(f.x, f.y); return; } CB.zap(f); };
CB.kite = function () { CB.clear(); const c = HU.cmd; if (!hAlive(c)) return; const H = CB.H; if (Math.hypot(H[0] - c.x, H[1] - c.y) > 8) CB.go(H[0], H[1]); const [f, d] = CB.near(); if (f && d < 200) CB.zap(f); };
const _h = hHit; window.hHit = function (a, v, dmg, o) { const r = _h.apply(this, arguments); const m = CB.m; if (m && v === HU.cmd && a && a.raid) { m.hits++; if (HKIT[a.kit].range) m.shot++; } if (m && a && a.rcls === 'torch' && v === m.striker) m.back++; return r; };
const _b = hBark; window.hBark = function (u, s) { if (CB.m && (s === 'Get the caster!' || s === "You'll pay for that!")) CB.m.shout.push(s); return _b.apply(this, arguments); };
const _c = hCastDone; window.hCastDone = function () { if (CB.m) { CB.m.casts++; if (CB.m.t0 < 0) { CB.m.t0 = HU.t; CB.m.d0 = Math.round(CB.near()[1]); } } return _c.apply(this, arguments); };
const _a = hAttack; window.hAttack = function (u, ang, tgt) { if (CB.m && u && u.rcls === 'torch' && !tgt) CB.m.lit.push(u.id); if (CB.m && u && u.rcls === 'torch' && tgt && tgt === CB.m.striker) CB.m.swing = (CB.m.swing | 0) + 1; if (CB.m && u && u.rcls === 'torch' && !tgt && u.answer > HU.t) (CB.m.litAns = CB.m.litAns || []).push(u.id); return _a.apply(this, arguments); };   // (lit: a torch put to a roof (litAns: while it was answering a blow); swing: a fire-raiser's blow at whoever struck it)
const _f = hSetFire; window.hSetFire = function (k) { if (CB.m) CB.m.fire.push(k); return _f.apply(this, arguments); };
// (due: a raider the warden's bolts have struck twice, when it came due; died: when each raider fell)
const _ah = hAnswerHit; window.hAnswerHit = function (a, v, K) { const was = !!(v && v.ansDue), r = _ah.apply(this, arguments); if (CB.m && v && v.ansDue && !was && a === HU.cmd) CB.m.due.push([v.id, HU.t]); return r; };
const _rd = hRaiderDie; window.hRaiderDie = function (u) { if (CB.m && u) CB.m.died[u.id] = HU.t; return _rd.apply(this, arguments); };
CB.home = u => u.flee > 0 || !!(u.sq && u.sq.wb && u.sq.wb.st === 'retreat');   // (one running home is not following anyone)
CB.run = function (mode, n) {
  const c = HU.cmd, m = CB.m;
  for (let i = 0; i < n; i++) {
    if (CB[mode]) CB[mode](); HS.witch.ess = 99; tick(); if (i % 6 === 0) render(1);
    if (c.hp < m.lastHp) m.dmg += m.lastHp - c.hp; m.lastHp = c.hp;
    for (const u of CB.foes()) {
      const K = HKIT[u.kit]; if (u.answerTo === c && u.answer > HU.t && !m.ans.includes(u.id)) m.ans.push(u.id);
      if (!K.range && m.reachT < 0 && hDist(u, c) <= K.reach + u.r + c.r + 8) m.reachT = HU.t;
      // (far: the farthest beyond the walls a raider after the warden went; farAny: any raider at all, for the report)
      const g = hClaimGap(u.x, u.y), after = u.tgt === c || (u.answer > HU.t && u.answerTo === c), who = () => [u.id, u.tgt === c ? 'the warden' : u.tgt ? (u.tgt.team === 0 ? 'one of yours' : 'another') : 'nobody', u.answer > HU.t ? 'answering' : '', u.backT > HU.t ? 'turned back' : '', (u.sq && u.sq.ord) || '-', u.flee ? 'fleeing' : ''];
      if (!CB.home(u) && g > m.farAny) { m.farAny = Math.round(g); m.farAnyWho = who(); }
      if (!CB.home(u) && after && g > m.far) { m.far = Math.round(g); m.farWho = who(); }
    }
    if (mode === 'kite') { let k = 0; for (const u of CB.foes()) if (!CB.home(u) && hClaimGap(u.x, u.y) > 60 && (u.tgt === c || u.answer > HU.t && u.answerTo === c)) { k++; if (!m.went.includes(u.id)) m.went.push(u.id); } m.follow = Math.max(m.follow, k); }
  }
  return 1;
};
return 1; })()"""
# a raid of kind k from rival ri, each band set down on its road `at` px out from its gate (300; the march up the road is
# not what is tested); the warden and the soldiers whole again
RAID = r"""(([k, ri, at, n]) => {
  for (const u of HU.list) if (u.raid) u.gone = true; HS.raid = null; const r = HS.rivals[ri]; r.cd = 0; r.truce = 0; delete HU.truce[3 + ri];
  const c = HU.cmd; c.hp = c.maxhp; c.inv = 0; c.safeT = 0; if (c.st !== 'idle') { c.st = 'idle'; c.stT = 0; }
  for (const a of HU.list) if (a.team === 0 && a.man && hAlive(a)) a.hp = a.maxhp;
  const R = hRaidStart(k, ri, n || undefined); if (!R) return null;   /* (n: how many. A raid is sized to the soldiers you can field, 4.3: one with bows in it is asked for by its size) */
  for (const g of R.groups) { g.wait = 0; g.pi = g.pts.length; g.x = hGateX(g.side) + g.side * (at == null ? 300 : at); g.y = 184; }
  CB.m = { t0: -1, reachT: -1, hits: 0, shot: 0, dmg: 0, lastHp: c.hp, casts: 0, ans: [], shout: [], far: 0, farAny: 0, follow: 0, went: [], lit: [], fire: [], back: 0, start: HU.t, due: [], died: {} };
  return [R.k, R.n0, R.side];
})"""
# one of the warden's side made for a check, who stands where he is put and does nothing of himself (the soldiers of the
# grown town may be down by then): [class, x, y]
OURS = "(([k, x, y]) => { const u = hRaider(k, x, y, 0, 0, 0, 0, { name: 'a soldier' }); u.brain = () => {}; u.calm = 0; hGridBuild(); return u.id; })"
BYID = "HU.list.find(u => u.id === %d)"
BASE = os.environ.get('CASTER_BASE') == '1'

t = Town()
t.grow(); t.step(60)
t.js("HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; HS.told.hints = { kin: 9, salve: 9 }; G.clock = .4")
r = t.js("[HS.witch.known.slice(), HS.witch.slot[0], BALANCE_CONFIG.answer, HSPELL.bolt.rng]")
t.check('the hearth lit, the ember bolt is on Z; the numbers of the answer are in BALANCE_CONFIG.answer', 'bolt' in r[0] and r[1] == 'bolt' and r[2]['bolts'] == 2 and r[2]['out'] == 350 and r[2]['chase'] == 2, r)
t.js(BOT)
if BASE: t.js("BALANCE_CONFIG.answer.bolts = 1e9")

# ---------------- a kite: 500 px out of the town ----------------
# (so that the kite is not over before it starts, the raiders and the warden are sturdy here: the bolts and the soldiers
# would otherwise have the raid dead, or the warden down, before the warden is out of the town)
r = t.pg.evaluate(RAID, ['assault', 1, -20])   # (set down just inside its gate: in the town)
t.until("HS.raid && HS.raid.units.length > 0", 2000, 10)
t.js("(() => { for (const u of HS.raid.units) u.maxhp = u.hp = 900; const c = HU.cmd; CB.hp0 = c.maxhp; c.maxhp = c.hp = 3000; CB.m.lastHp = c.hp; return 1; })()")
ok = t.until("HS.raid && HS.raid.town", 600, 10)
t.check('a raid in the town', ok and r, r)
for k in range(6):
    t.js("CB.run('cast', 150)")
    if len(t.js("CB.m.ans")) >= 2: break
prov = t.js("[CB.m.ans.slice(), CB.m.casts]")
t.js("(() => { const R = HS.raid, s = -R.side; let x = hMid(); while (hClaimGap(x, 184) < 500) x += s * 10; CB.H = [x, 184]; CB.m.far = 0; CB.m.farAny = 0; CB.m.follow = 0; CB.m.went = []; CB.g0 = {}; for (const u of CB.foes()) CB.g0[u.id] = hClaimGap(u.x, u.y); return CB.H; })()")
for k in range(12):
    t.js("CB.run('kite', 150)")
    if t.js("Math.hypot(CB.H[0] - HU.cmd.x, CB.H[1] - HU.cmd.y) < 12"): break
out = t.js("[Math.round(hClaimGap(HU.cmd.x, HU.cmd.y)), hAlive(HU.cmd)]")
t.js("CB.run('kite', 300)")
m = t.js("CB.m")
end = t.js("CB.foes().filter(u => !CB.m.went.includes(u.id) && !CB.home(u)).map(u => [Math.round(CB.g0[u.id] === undefined ? 0 : CB.g0[u.id]), Math.round(hClaimGap(u.x, u.y)), u.sq && u.sq.wb && u.sq.wb.st, u.sq && u.sq.ord, u.tgt ? (u.tgt === HU.cmd ? 'W' : u.tgt.team) : '-', u.flee | 0])")
t.js("HU.cmd.maxhp = CB.hp0; HU.cmd.hp = Math.min(HU.cmd.hp, HU.cmd.maxhp); for (const u of HU.list) if (u.raid) u.gone = true; HS.raid = null")
print('   (table F) the kite: answered by %s before the run (%d bolts); the warden %d px out; at most %d raiders out after them at once (%s in all); the farthest raider after them %d px beyond the walls (%s; of any raider %d, %s); the rest %s'
      % (prov[0], prov[1], out[0], m['follow'], m['went'], m['far'], m.get('farWho'), m['farAny'], m.get('farAnyWho'), end), flush=True)
t.check('the warden casts in the town and is answered, then runs 500 px out of it, casting, and holds there 5 s', len(prov[0]) >= 1 and out[0] >= 490 and out[1], [prov, out])
t.check('at most two raiders follow them out of the town at once', m['follow'] <= 2, [m['follow'], m['went']])
# (the turn is made at a raider's next look, a few times a second, and a man at a run does not stop on a line: about
# 350 is 350 and the stride or two it takes him to turn, 420 at the most)
t.check('none of those after them goes more than ~350 px beyond the walls: they turn back to the town', m['far'] <= 420, [m['far'], m.get('farWho'), m['farAny'], m.get('farAnyWho')])
# (one who is fighting one of your soldiers is fighting, wherever that soldier has gone: he is not following the warden)
t.check('and the rest stay on the town (none of them further out than they were, or than 150 px beyond the walls, unless at blows with a soldier of yours)', len(end) >= 3 and all(g[1] <= max(150, g[0] + 40) or g[4] == 0 for g in end), end)

# ---------------- a warden who only casts, in four raids ----------------
RUNS = []
for ri in [0, 1, 2, 0]:
    # (the warden back at the hearth first: where the last fight ended may be on the very road the next raid is set down
    #  on, and then it stands beside them before a bolt is thrown)
    t.js("(() => { const c = HU.cmd; c.x = c.px = hMid() + 6; c.y = c.py = HPLAN.fire + 16; c.st = 'idle'; c.stT = 0; hGridBuild(); return 1; })()")
    r = t.pg.evaluate(RAID, ['assault', ri, None, 4])   # (four of them: a raid is sized to the soldiers you can field, 4.3)
    t.until("HS.raid && HS.raid.units.length > 0", 2000, 10)
    for k in range(9):
        t.js("CB.run('cast', 150)")
        m = t.js("CB.m")
        if m['t0'] >= 0 and t.js("HU.t") - m['t0'] > 700: break
    m = t.js("CB.m")
    m['reach'] = m['reachT'] - m['t0'] if m['reachT'] >= 0 and m['t0'] >= 0 else None
    RUNS.append(m)
    print('   raid of %d (%s): first bolt at %d; a raider at the warden %s ticks after it; %d blows on the warden (%d arrows), %d damage; answered by %s; shouts %d'
          % (r[1], r[0], m['t0'], m['reach'], m['hits'], m['shot'], round(m['dmg']), m['ans'], len(m['shout'])), flush=True)
reached = [m['reach'] is not None and m['reach'] <= 660 for m in RUNS]
hurt = [m['dmg'] > 0 for m in RUNS]
print('   (table F) cast-only raids: reached within ~10 s in %d of %d; the warden hurt in %d of %d; reach ticks %s%s' % (sum(reached), len(RUNS), sum(hurt), len(RUNS), [m['reach'] for m in RUNS], ' [nobody answering]' if BASE else ''), flush=True)
if not BASE:
    t.check('the warden stands off and casts from 90-150 px in every raid (the nearest raider that far at the first bolt)', all(m['t0'] >= 0 and m['casts'] >= 2 and 88 <= m.get('d0', 0) <= 152 for m in RUNS), [[m['casts'], m.get('d0')] for m in RUNS])
    # (the six soldiers of the grown town are in the field as well, and now and then they cut down every raider the bolts
    #  have struck before one has taken two and lived: then there is nobody to answer. So: in every raid where a raider
    #  took two bolts and was still standing half a second later, the caster was answered, and it was said; and that
    #  happened in at least three raids of the four)
    def lived(m): return [d for d in m['due'] if m['died'].get(str(d[0])) is None or m['died'][str(d[0])] - d[1] > 30]
    two = [len(lived(m)) > 0 for m in RUNS]
    t.check('raiders struck twice who live turn on the caster, and say so, in every raid where there was one (and there was, in at least three of four)', sum(two) >= 3 and all(m['ans'] and m['shout'] for m, w in zip(RUNS, two) if w), [[m['ans'], len(m['shout']), len(m['due']), len(lived(m))] for m in RUNS])
    # (3.10: in a scripted raid the raiders reach the warden within ~10 s. Six soldiers of the grown town are in the field
    #  too, and now and then they have every raider at blows before one gets to the warden: three raids of the four)
    t.check('the raiders reach the warden within ~10 s (660 ticks) of the first bolt, in at least three raids of four', sum(reached) >= 3, [m['reach'] for m in RUNS])
    t.check('and the warden takes damage in at least half of the raids', sum(hurt) * 2 >= len(RUNS), [round(m['dmg']) for m in RUNS])
t.js("for (const u of HU.list) if (u.raid) u.gone = true; HS.raid = null; HU.cmd.hp = HU.cmd.maxhp")

# ---------------- a raid's bows, a bow struck twice, and the rule of the chase ----------------
r = t.pg.evaluate(RAID, ['assault', 2, None, 6]); t.until("HS.raid && HS.raid.units.some(u => HKIT[u.kit].range)", 2000, 10); t.step(4)
sid = t.pg.evaluate(OURS, ['spear', 0, 0])
r = t.js("""(() => {
  const R = HS.raid, c = HU.cmd, b = R.units.find(u => HKIT[u.kit].range && hAlive(u)), q = b.sq, s = %s;
  // (out on the far road, where nobody else stands: one of yours without a shield 80 px from the bow, the warden 150)
  const X = hMid() - R.side * (hTownHalf() + 320), Y = 184; b.x = b.sx = X; b.y = b.sy = Y; b.tgt = null; s.x = X - R.side * 80; s.y = Y; c.x = X - R.side * 150; c.y = Y; c.st = 'idle'; hGridBuild();
  const ord = q.ord; q.ord = 'hold';   // (a band on the march does not look for anyone to shoot: one that has stopped to fight)
  const R2 = HKIT[b.kit].range * (b.rng || 1) + hLeash(q, true); HWITCH.castT = HU.t - 2000;
  const was = hPick(b, q, R2); HWITCH.castT = HU.t; const now = hPick(b, q, R2); b.tgt = c; const keep = hCasterPull(b, c), fresh = (b.tgt = s, hCasterPull(b, c));
  // a bow struck by two bolts: he sends the nearest of his men with a blade (one of them brought near him)
  const men = q.units.filter(u => u !== b && hAlive(u) && !HKIT[u.kit].range && !u.cap); for (const u of q.units) { u.answer = 0; u.answerTo = null; }
  if (men[0]) { men[0].x = X + R.side * 24; men[0].y = Y + 10; hGridBuild(); }
  b.onScreen = 1; CB.m.shout.length = 0; hAnswerHit(c, b, { spell: 'ember' }); hAnswerHit(c, b, { spell: 'ember' }); hAnswerTgt(b);
  const sent = q.units.filter(u => u.answer > HU.t && u.answerTo === c); s.gone = true; q.ord = ord;
  return [was === s, now === c, keep > fresh, fresh, men.length, sent.length === 1 && sent[0] !== b && !HKIT[sent[0].kit].range, CB.m.shout.slice(), !(b.answer > HU.t)];
})()""" % (BYID % sid))
t.check("a raid's bow with one of yours nearer and the warden in its reach: that one, until the warden casts; then the warden", r[0] and r[1], r)
t.check('and once it is shooting the caster it keeps on (scored better again)', r[2] and r[3] == t.js("BALANCE_CONFIG.answer.pref"), r)
t.check("a bow struck by two bolts sends the nearest of his men with a blade (Get the caster!), and shoots on itself", r[5] and 'Get the caster!' in r[6] and r[7], r)
# the rule of the chase, once the raid is in the town (where the warden and the raiders stand, put there)
r = t.js("""(() => {
  const R = HS.raid, c = HU.cmd, A = BALANCE_CONFIG.answer, s = -R.side; R.town = 1;
  const at = d => { let x = hMid(); while (hClaimGap(x, 184) < d) x += s * 4; return x; };
  const L = R.units.filter(hAlive); for (const u of L) { u.answer = 0; u.answerTo = null; u.tgt = null; u.backT = 0; }
  const [a, b, d, e] = L; c.x = at(500); c.y = 184;
  a.x = at(A.out + 10); a.y = 184; a.answer = HU.t + 100; a.answerTo = c; a.tgt = c;
  const beyond = [hAnswerOk(a, c), a.backT > HU.t, a.tgt === c, a.answer > HU.t];
  b.x = at(200); b.y = 190; const one = hAnswerOk(b, c);
  d.tgt = c; e.tgt = c; const three = hAnswerOk(b, c);
  const nearW = (c.x = b.x + 30, c.y = b.y, hAnswerOk(b, c));
  c.x = hMid(); c.y = 190; const home = hAnswerOk(b, c);
  const q = b.sq; q.cx = hMid(); q.cy = 190; const seesIn = hAnswerSees(q, c); c.x = at(400); const seesOut = hAnswerSees(q, c);
  for (const u of L) { u.tgt = null; u.answer = 0; u.backT = 0; } return [beyond, one, three, nearW, home, seesIn, seesOut, L.length];
})()""")
t.check('in the town: a raider after the warden more than 350 px beyond the walls turns back (and keeps off them a while)', r[0] == [False, True, False, False], r)
t.check('with the warden out beyond the walls, one may go after them while fewer than two others are; not a third', r[1] is True and r[2] is False, r)
t.check('at arm\'s length (within 350 px of the walls) the warden is fought whoever else is after them, and in the town by all', r[3] is True and r[4] is True, r)
t.check('a band in the town sees a warden at its walls, not one standing out beyond them', r[5] is True and r[6] is False, r)
t.js("for (const u of HU.list) if (u.raid) u.gone = true; HS.raid = null; HU.cmd.hp = HU.cmd.maxhp")

# ---------------- fire-raisers ----------------
r = t.pg.evaluate(RAID, ['fire', 2])
t.check('a raid of fire-raisers', r and r[0] == 'fire', r)
t.until("HS.raid && HS.raid.units.some(u => u.rcls === 'torch')", 2000, 10); t.step(4)
# the soldiers stand aside and the warden is away on the far side; one of yours, made for it, strikes a fire-raiser
sid = t.pg.evaluate(OURS, ['brute', 0, 0])
r = t.js("""(() => {
  const R = HS.raid, c = HU.cmd, T = R.units.filter(u => u.rcls === 'torch' && hAlive(u)), u = T[0], s = %s;
  for (const a of HS.army) if (a.u) a.u.calm = 1; c.x = hMid() - R.side * (hTownHalf() + 600); c.y = 184; for (const o of T) { o.maxhp = o.hp = 9999; }
  s.x = u.x + 16; s.y = u.y; s.maxhp = s.hp = 9999; s.st = 'idle'; s.dodge = 0; hGridBuild(); CB.m.striker = s; window.__tu = u; window.__ts = s;
  hHit(s, u, 1, { kit: HKIT[s.kit], ang: Math.atan2(u.y - s.y, u.x - s.x) });
  return [u.answer > HU.t, u.answerTo === s, u.tgt === s, T.length];
})()""" % (BYID % sid))
t.check('a fire-raiser struck turns on whoever struck it', r[0] and r[1] and r[2], r)
# (a torch is a short weapon and a man who is pushed about is often just out of its reach, so what is asked is that it
# swings at the one who struck it; the blows that land are counted too, for the record)
for k in range(5):
    t.js("CB.run('', 60)")
    if t.js("CB.m.swing | 0") >= 2: break
r = t.js("[CB.m.swing | 0, CB.m.back, __tu.tgt === __ts, (CB.m.litAns || []).includes(__tu.id)]")
t.check('and fights them back (it swings at them: blows that landed are the second number), lighting nothing while it fights', r[0] >= 1 and not r[3], r)
# at its fire, struck: it does not set it alight; not struck: it does
r = t.js("""(() => {
  const u = __tu, q = u.sq, W = q.wb; q.cx = W.goal[0]; q.cy = W.goal[1]; for (const o of q.units) { o.x = W.goal[0]; o.y = W.goal[1]; o.st = 'idle'; o.cd = 0; }
  u.answer = HU.t + 100; u.answerTo = __ts; CB.m.lit.length = 0; hTorchThere(q); const struck = CB.m.lit.includes(u.id);
  for (const o of q.units) { o.st = 'idle'; o.cd = 0; } u.answer = 0; CB.m.lit.length = 0; hTorchThere(q); return [struck, CB.m.lit.includes(u.id)];
})()""")
t.check('at its fire: while it is answering a blow it lights nothing; nobody striking it, it does', r[0] is False and r[1] is True, r)
t.js("(() => { __ts.gone = true; hGridBuild(); CB.m.lit.length = 0; CB.m.fire.length = 0; return 1; })()")
# (it may be answering another by then, a tower's bowman say: what is asked is that it has let go of the one who struck
# it and is gone, and that the fire is set)
for k in range(10):
    t.js("CB.run('', 150)")
    if t.js("CB.m.fire.length > 0 && !(__tu.answer > HU.t && __tu.answerTo === __ts)"): break
r = t.js("[!(__tu.answer > HU.t && __tu.answerTo === __ts), __tu.tgt === __ts, CB.m.lit.length, CB.m.fire.slice()]")
t.check('nobody striking it, it breaks off and goes back to its fire, and the building is alight', r[0] and not r[1] and r[3], r)
t.js("for (const a of HS.army) if (a.u) a.u.calm = 0; for (const k in HS.lots) HS.lots[k].fire = 0; for (const u of HU.list) if (u.raid) u.gone = true; HS.raid = null; HU.cmd.hp = HU.cmd.maxhp")

t.done()
