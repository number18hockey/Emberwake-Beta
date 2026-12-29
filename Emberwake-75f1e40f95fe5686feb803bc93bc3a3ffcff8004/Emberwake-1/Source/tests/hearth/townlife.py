# The town keeping itself (game/16-hearth/42-townlife.js, 43-defence.js, 44-marks.js).
# Checked here: the town at work where it can be seen (woodcutters out at the trees past a gate and home with the logs,
# quarrymen at the face, miners down the shaft, the smith at the anvil, loads carried to the store, the tavern after
# dark); the chores (a hacked gate mended, water thrown on a fire); the bell on the green (rung when raiders reach the
# town or a beast is inside the walls; one runs to its rope and the rest make for the keep; the all clear, and back to
# work); the watch (a bowman's place on the towers, the keep and the gatehouse; sentries on a stone wall with a barracks);
# the squads at their posts (a beat walked on a quiet day; a gate squad out to meet a beast on its road, and back); and
# the signs over heads (which one, for the town's workers and the village's own people alike; who shows one under each
# setting; the same sign in the tip), drawn without a fault.
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

t = Town()
LOT = "((k, kind, lv) => { HS.lots[k] = { k: kind, lv, up: 0, b: 0, seed: 5, acc: 0 }; delete HS.ruins[k]; })"
DAY = "(() => { G.clock = .3; for (let i = 0; i < 3; i++) tick(); })()"
# a town some way along: the homes and the yard first (so that there are hands with no trade to arm), then the work
# (23 come: with room at the yard, the town keeps one of them free for TRAIN, the call to arms of 8.2)
# (HS.lit: the others' scouts have seen its light already. The first time they do, the hour of the first raid is set anew,
# over whatever stood in HS.nextRaid: in some countries the bell then rang all evening, and nobody went to the tavern)
t.js("""(() => { HS.lit = 1; HS.fire = 5; HS.fuel = 1; HS.nextRaid = 1e9; HS.come = 1e9; for (const r of HRES) HS.stock[r] = 400; G.says = []; G.sayCur = null; const L = %s;
  L('-3n', 'house', 4); L('-1n', 'house', 4); L('2n', 'barracks', 3); for (let i = 0; i < 23; i++) hFolkCome();
  for (const c of ['blade', 'blade', 'pike', 'pike', 'bow', 'bow', 'blade', 'pike', 'bow']) hTrain(c); for (const a of HS.army) a.tr = 0;
  L('-4n', 'lumber', 2); L('-2n', 'mason', 2); L('1n', 'store', 3); L('3n', 'forge', 2); L('-5n', 'tower', 2); L('0n', 'keep', 3); L('-5s', 'mine', 3); L('4n', 'tavern', 2);
  HS.gate.w = { lv: 3, hp: HGATE[3].hp }; HS.gate.e = { lv: 3, hp: HGATE[3].hp }; hAssign(); hBlocksBuild();
  for (const f of HS.folk) { f.x = f.px = hMid() + (Math.random() - .5) * 200; f.y = f.py = f.lane; if (f.st === 'come') f.st = f.job ? 'start' : 'idle'; }
  return [HS.folk.length, HS.army.length]; })()""" % LOT)
t.js(DAY)

# ---------------- the town at work ----------------
o = t.js("""(() => { const seen = {}, kind = f => f.job && HS.lots[f.job] ? HS.lots[f.job].k : '-', mid = hMid(), half = hTownHalf();
  for (let i = 0; i < 4200; i++) { tick(); for (const f of HS.folk) { const k = kind(f);
    if (k === 'lumber' && f.act === 'chop' && Math.abs(f.x - mid) > half) seen.fell = 1; if (k === 'lumber' && f.carry === 'wood' && (f.st === 'back' || f.st === 'haul')) seen.logs = 1;
    if (k === 'mason' && f.act === 'pick') seen.face = 1; if (k === 'mine' && f.st === 'shaft') seen.shaft = 1; if (k === 'mine' && f.out && f.st === 'shaft') seen.down = 1;
    if (k === 'forge' && (f.act === 'smith' || f.act === 'bellows')) seen.anvil = 1; if (f.st === 'haul' && f.carry) seen.haul = 1; } } return seen; })()""")
t.check('woodcutters walk out past the gate to the trees and fell them, and come home with the logs', o.get('fell') and o.get('logs'), o)
t.check('quarrymen break stone at the face; miners go to the shaft and down it; the smith is at the anvil', o.get('face') and o.get('shaft') and o.get('down') and o.get('anvil'), o)
t.check('what a yard makes is carried to the store', o.get('haul'), o)
t.js("(() => { for (const k of ['-2n', '3n', '-5s']) HS.lots[k].w = 1; hAssign(); })()")   # (chores are for those with no trade: a few hands short at three yards)
o = t.js("""(() => { const g = HS.gate.e; g.hp = HGATE[g.lv].hp - 900; g.hitT = HU.t - 700; let there = 0, i = 0; for (; i < 3000 && !there; i++) { tick(); there = HS.folk.some(f => f.chore === 'g1' && f.act === 'mend'); }
  const h0 = g.hp; for (let k = 0; k < 600; k++) tick(); return [there, g.hp - h0, HS.folk.filter(f => f.chore === 'g1').map(f => hFolkDoing(f)[1])[0] || '']; })()""")
t.check('a gate hacked at: those with no trade go and mend it, faster than it mends itself (50 in this while)', o[0] and o[1] >= 100 and 'mending the east gate' in o[2], o)
o = t.js("""(() => { HS.gate.e.hp = HGATE[HS.gate.e.lv].hp; hSetFire('-1n'); const L = HS.lots['-1n']; L.out = -4000; let d = 0; for (let i = 0; i < 3000 && !d; i++) { tick(); d = HS.folk.some(f => f.act === 'douse'); }
  const o0 = L.out; for (let k = 0; k < 600; k++) tick(); return [d, L.out - o0]; })()""")
t.check('a fire: water is carried to it and thrown on it, and each bucket puts it out sooner', o[0] and o[1] > 700, o)
t.js("(() => { const L = HS.lots['-1n']; L.fire = 0; L.out = 0; delete L.bucket; })()")
# (no beast about the warden: with one near, nobody goes for a drink. Only two in five of the town are drinkers, and the
# tavern can be the length of the street from their yards: they are given till well before it closes, at .74, to get there.
# The innkeeper is one of the town if someone keeps the tavern as their post, else one who comes in for the evening:
# 54-trades.js)
o = t.js("""(() => { G.clock = .64; for (let n = 0, e; n < 20 && (e = hFoeNear(HU.cmd, 320)); n++) hHit(null, e, 9999); for (let i = 0; i < 3; i++) tick(); let pub = 0, inn = 0, danger = 0, i = 0;
  const kept = () => HS.folk.some(f => f.post && HS.lots[f.post] && HS.lots[f.post].k === 'tavern' && f.st === 'post' && (f.act === 'serve' || f.act === 'host'));
  for (; i < 2400 && !(pub && inn); i++) { tick(); pub = Math.max(pub, HS.folk.filter(f => f.pub && (f.act === 'drink' || f.act === 'toast')).length); inn = inn || HVIL.ppl.some(e => e.k === 'inn') || kept(); if (HWD.danger) danger++; }
  return [pub, inn, { ticks: i, danger, going: HS.folk.filter(f => f.pub).length, feast: hVilFestOn(), clock: Math.round(G.clock * 1000) / 1000 }]; })()""")
t.check('after dark the innkeeper is at the tavern door, and some of the town stand drinking there', o[0] > 0 and o[1], o)
t.js(DAY); t.step(300)

# ---------------- the bell ----------------
o = t.js("(() => { const f0 = HS.fire; HS.fire = 1; const a = hVilProps().some(p => p.bell); HS.fire = 2; const b = hBelfry(); HS.fire = f0; return [a, !!b, b && b.y, hBellAt() && hBellAt()[1]]; })()")
t.check('from a campfire a belfry stands on the green beside the keep (and not before)', not o[0] and o[1] and o[2] == 140, o)
STATE = """(() => { const D = HDEF, F = HS.folk; return { on: D.on, toll: D.toll, clear: D.clear, ring: D.ringer ? D.ringer.act : null, n: F.length, shel: F.filter(f => f.shel).length, inside: F.filter(f => f.shel && f.in).length,
  words: [...new Set(F.map(f => hFolkNow(f, null)).filter(Boolean))] }; })()"""
# (nothing else about to ring it first: a beast come in over the wall would, and a raid is not started over one)
t.js("(() => { for (const u of HU.list) if (u.team !== 0 && !u.dead && !u.gone) u.gone = true; HBESTS.t = 1e12; for (let i = 0; i < 400 && (HDEF.on || hRaidOn()); i++) tick(); return [HDEF.on, hRaidOn()]; })()")
t.js("(() => { const R = hRaidStart(); for (const g of R.groups) { g.wait = 0; g.x = hGateX(g.side) + g.side * 240; g.y = 184; g.pi = g.pts.length; } })()")
o = t.js("(() => { let i = 0; for (; i < 200 && !HDEF.on; i++) tick(); return [i, hRaidOn()]; })()")
t.check('raiders at the town: the bell is rung', o[0] < 200 and o[1], o)
t.js("(() => { for (const u of HS.raid.units) if (hAlive(u)) u.maxhp = u.hp = 5000; for (const q of HS.raid.sq) if (q.wb) q.wb.noRun = 1; return 1; })()")   # (the raid lasts while the town shelters: squads at their posts go out to a fight near them now, 81-muster.js, and would have it over first)
o = t.js("(() => { let rang = 0, w = new Set(); for (let i = 0; i < 400; i++) { tick(); if (HDEF.ringer && HDEF.ringer.act === 'ring') rang = 1; for (const f of HS.folk) { const s = hFolkNow(f, null); if (s) w.add(s); } } return [rang, [...w]]; })()")
t.check('one of the town runs to its rope and rings it, and says so', o[0] and 'ringing the bell' in o[1] and 'running to ring the bell' in o[1], o)
o = t.js("(() => { for (let i = 0; i < 1400 && HDEF.on; i++) { const s = " + STATE + "; if (s.shel === s.n && s.inside >= s.n - 2) return s; tick(); } return " + STATE + "; })()")   # (as soon as they are in: a raid can be beaten off quickly)
t.check('everyone else drops what they are doing and makes for the keep (named as its card names it), and gets inside', o['shel'] == o['n'] and o['inside'] >= o['n'] - 2 and 'sheltering in ' + t.js('hKeepNm()') in o['words'], o)
o = t.js("""(() => { for (const u of HU.list) if (u.team >= 3 && hAlive(u)) hHit(null, u, 9999); let i = 0; for (; i < 1500 && HDEF.on; i++) tick(); const clear = HDEF.clear; for (let k = 0; k < 900; k++) tick();
  return [i < 1500, clear, HS.folk.filter(f => f.shel).length, HS.folk.filter(f => f.job && ['field', 'fell', 'wood', 'shaft', 'haul', 'back', 'start'].includes(f.st)).length, HS.folk.filter(f => f.job).length]; })()""")
t.check('when it is over the all clear is rung, and they come out and go back to work', o[0] and o[1] == 1 and o[2] == 0 and o[3] >= o[4] - 1, o)
o = t.js("""(() => { HS.raid = null; for (let i = 0; i < 600; i++) tick(); const h = hHusk(hMid() - 140, 186, 1); let rung = 0; for (let i = 0; i < 120 && !rung; i++) { tick(); rung = HDEF.on && !HDEF.raid; }
  const sq = HARMY.q.slice(0, 3).filter(q => q && q.ord === 'charge' && q.sally === 1).length; for (let i = 0; i < 900 && hAlive(h); i++) tick(); return [rung, sq, hAlive(h)]; })()""")
t.check('a beast inside the walls rings it too, and the squads go after it', o[0] and o[1] >= 1 and not o[2], o)
o = t.js("(() => { let i = 0; for (; i < 2400 && HDEF.on; i++) tick(); for (let k = 0; k < 400; k++) tick(); return [i < 2400, HS.folk.filter(f => f.shel).length]; })()")
t.check('and once it is dead and a while has gone by, the all clear', o[0] and o[1] == 0, o)

# ---------------- the watch ----------------
o = t.js("""(() => { const tw = [1, 2, 3, 4].map(lv => !!hearthSprite('tower', lv, 5).man), kp = [1, 2, 3, 4].map(lv => !!hearthSprite('keep', lv, 5).man), gb = [1, 2, 3].map(lv => !!hearthSprite('gbast', lv, 0).man);
  const list = [], cv = HWCV.cv; hSentryList(list, -1e9, 1e9, 3, cv, hMid() - 500); const n3 = list.length; list.length = 0; hSentryList(list, -1e9, 1e9, 1, cv, 0); const n1 = list.length;
  const b = HS.lots['2n']; delete HS.lots['2n']; list.length = 0; hSentryList(list, -1e9, 1e9, 3, cv, hMid() - 500); const n0 = list.length; HS.lots['2n'] = b; return [tw, kp, gb, n3, n1, n0]; })()""")
t.check('a bowman stands on every level of the watchtower, on a stone keep and a castle keep, and on the gatehouse', o[0] == [True] * 4 and o[1] == [False, False, True, True] and o[2] == [False, False, True], o)
t.check('two sentries walk a stone wall once there is a barracks (none on a palisade, none without a barracks)', o[3] == 2 and o[4] == 0 and o[5] == 0, o[3:])

# ---------------- the squads at their posts ----------------
t.js(DAY)
# (a fair sky while they are watched: a storm's lightning or a tornado would pull them about. 16-hearth/65-weather.js)
t.js("Object.assign(HWX, { k: 'clear', nk: '', amt: 0, tor: null, t: 0, end: 1e9 }); HWX.hits.length = 0")
o = t.js("""(() => { for (const q of HARMY.q) if (q) { q.ord = 'hold'; q.tgt = null; q.sally = 0; } HDEF.beat = []; const far = [0, 0, 0];
  for (let i = 0; i < 5000; i++) { tick(); if (i % 20) continue; HARMY.q.slice(0, 3).forEach((q, k) => { if (q && q.n) { const P = hPostFor(k); far[k] = Math.max(far[k], Math.round(Math.abs(q.cx - P[0]))); } }); }
  return [far, HARMY.q.slice(0, 3).map(q => q && q.ord)]; })()""")
t.check('on a quiet day the squads at their posts walk a beat: the gate squads in toward the square, the third the length of the street', o[0][0] > 120 and o[0][1] > 120 and o[0][2] > 250, o)
o = t.js("""(() => { for (let i = 0; i < 2000 && HARMY.q[0].ord !== 'hold'; i++) tick(); const h = hHusk(hGateX(-1) - 130, 190, 1); let out = 0; for (let i = 0; i < 120 && !out; i++) { tick(); out = HARMY.q[0].ord === 'charge' && HARMY.q[0].sally === 2; }
  for (let i = 0; i < 900 && hAlive(h); i++) tick(); let back = 0; for (let i = 0; i < 900 && !back; i++) { tick(); const q = HARMY.q[0], P = hPostFor(0), B = HDEF.beat[0]; back = q.ord !== 'charge' && !(q.sally | 0) && (Math.hypot(q.ax - P[0], q.ay - P[1]) < 12 || (B && B.on)) && Math.abs(q.cx - P[0]) < 260; }
  return [out, hAlive(h), back]; })()""")
t.check('out of a raid, the gate squad goes out to meet what comes up its road, and back to its post (or its beat) after', o[0] and not o[1] and o[2], o)

# ---------------- the signs over heads ----------------
o = t.js("""(() => { const f = HS.folk.find(f => f.job), g = Object.assign({}, f), m = s => { Object.assign(g, s); return hMarkOf(g); }, base = { shel: 0, in: 0, out: 0, carry: null, chore: null, fetch: 0, pub: null, shop: null, act: '', st: 'field' };
  return [m(Object.assign({}, base)), m(Object.assign({}, base, { st: 'haul', carry: 'wood' })), m(Object.assign({}, base, { st: 'home' })), m(Object.assign({}, base, { job: null, st: 'idle' })),
    m(Object.assign({}, base, { shel: 1 })), m(Object.assign({}, base, { shel: 1, in: 1 })), m(Object.assign({}, base, { in: 1, st: 'home' }))]; })()""")
t.check('a sign for each: at work, hauling, at rest, with nothing to do, running for cover; none indoors', o == ['work', 'haul', 'rest', 'idle', 'flee', None, None], o)
o = t.js("""(() => { const v = (k, st, raid) => hMarkVil({ k, st }, !!raid); return [v('lamp', 'round'), v('watch', 'walk'), v('keep', 'sell'), v('inn', 'sweep'), v('cart', 'in'), v('cart', 'out'), v('kid', 'play'), v('lamp', 'home'), v('kid', 'home', 1), v('cart', 'out', 1)]; })()""")
t.check("the village's own people show them too: the lamplighter, a stallkeeper, the innkeeper at work, the watch on his round, the carter with a load; a child at play none; all of them running in a raid", o == ['work', 'watch', 'work', 'work', 'haul', None, None, 'rest', 'flee', 'flee'], o)
o = t.js("""(() => { const was = SETTINGS.marks, u = HU.cmd, r = []; for (const m of ['near', 'all', 'off']) { SETTINGS.marks = m; r.push([hMarkMode(), hMarkA(u.x + 20, u.y), hMarkA(u.x + 600, u.y)]); }
  SETTINGS.marks = was; const rows = settingRows(false).map(q => q.l).filter(l => l.startsWith('TOWN MARKS')); return [r, rows]; })()""")
t.check('TOWN MARKS: NEAR shows those by you and not those far off, ALL everyone, OFF nobody; and it is in the settings', o[0] == [['near', 1, 0], ['all', 1, 1], ['off', 0, 0]] and len(o[1]) == 1, o)
o = t.js("""(() => { const was = SETTINGS.marks, f = hMarkAt, n = {}; let k = ''; hMarkAt = function () { n[k]++; return f.apply(this, arguments); };
  for (const m of ['', 'all', 'off']) { k = m; n[k] = 0; if (m) SETTINGS.marks = m; else delete SETTINGS.marks; for (let i = 0; i < 6; i++) { tick(); render(1); } } hMarkAt = f; SETTINGS.marks = was; return n; })()""")
t.check('nobody wears a sign as the game starts; with TOWN MARKS: ALL everyone in sight does, and with OFF nobody', o[''] == 0 and o['all'] > 0 and o['off'] == 0, o)
o = t.js("""(() => { const was = SETTINGS.marks; SETTINGS.marks = 'all'; TOWN.cmdv = true; for (let i = 0; i < 20; i++) { tick(); render(1); } TOWN.cmdv = false; SETTINGS.marks = was;
  const ks = ['work', 'haul', 'rest', 'idle', 'flee', 'bell', 'watch'], sizes = ks.map(k => [hMarkIc(k).width, hMarkIc(k, true).width]);
  const sd = HARMY.q.slice(0, 3).map(q => q && q.n ? hSquadDoing(q) : null); return [sizes, sd.map(d => d && d[0])]; })()""")
t.check('the signs are drawn over everyone without a fault (each its own picture, inked round for over a head)', all(a == 7 and b == 9 for a, b in o[0]), o[0])
t.check('pointing at a soldier of a posted squad says what his squad is about', all(isinstance(w, str) and w for w in o[1]), o[1])
t.js("(() => { G.dialog = null; UI.open = null; TOWN.ask = null; })()")   # (an envoy may have come about the raids of before, and be waiting for an answer)
for k in range(10):   # (the view leans toward the mouse: point again until it is still)
    # (and nobody else, of the town or under arms, stands where the pointer will be: the street by the fire is busy)
    geo = t.js("""(() => { const u = HU.cmd; let f = window._tf; if (!f) f = window._tf = HS.folk.find(f => f.job && !f.in && !f.out && !f.shel); f.x = f.px = u.x + 30; f.y = f.py = u.y; f.mv = 0;
      for (const g of [...HS.folk, ...HU.list]) if (g !== f && g !== u && Math.abs(g.x - f.x) < 16 && Math.abs(g.y - f.y) < 32) { g.y += 60; g.py = g.y; }
      const c = document.querySelector('canvas'), r = c.getBoundingClientRect(); return [f.n, (f.x - TOWN.vl) * TOWN.z * r.width / VS.W + r.left, (f.y - 12 - TOWN.vt) * TOWN.z * r.height / VS.H + r.top, TOWN.hoverFolk === f]; })()""")
    if geo[3]: break
    t.pg.mouse.move(geo[1], geo[2]); t.js("render(1)")
o = t.js("TOWN.tip && TOWN.tip.map(l => [l[0], !!l[2]])"); t.pg.mouse.move(640, 2)
t.check('pointing at one of the town: no words come up over them (nothing is written under things: 16-hearth/63-calm.js)', geo[3] and not o, [geo[0], geo[3], o])
t.done()
