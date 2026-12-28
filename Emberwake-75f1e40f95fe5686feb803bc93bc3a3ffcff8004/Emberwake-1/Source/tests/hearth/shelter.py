# Cover by the room, and the bell by hand (game/16-hearth/43-defence.js; its numbers in BALANCE_CONFIG.shelter and
# BALANCE_CONFIG.bell). When the bell rang the whole town made for the one hall. Now the keep and every house take in one
# more than twice their beds; the keep fills first, then the houses, the biggest first of those away from the side the
# raiders come from; what is alight takes nobody; past all of it, down by the fire. And a warden can pull the rope.
# Checked here, a part at a time (each named on the command line runs alone):
#   order   the rooms there are and the order they fill in: with no side to fear, with raiders from the east, from the west
#   fill    the bell rung by day: the keep takes one more than twice its beds, the next go to the biggest house, and so on,
#           nobody over the count anywhere; who is under which roof is told from where they stand
#   over    more of the town than all the roofs hold: the rest take cover down by the fire
#   asleep  rung at night: whoever is asleep under a roof with room stays there; the all clear, and they go back to bed
#   alight  a roof that catches fire is left at once, and takes nobody while it burns
#   hand    the rope by the warden's own hand: offered at the belfry, held it rings; it stands a minute and then clears
#           of itself, or is cleared by a second pull; a raid's bell is not the warden's to stop
#   raid    raiders at a gate: the town goes under the roofs away from them first
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town
from sky import QUIET, TOOLS
PARTS = ['order', 'fill', 'over', 'asleep', 'alight', 'hand', 'raid']
want = [a for a in sys.argv[1:] if a in PARTS] or PARTS

t = Town()
t.step(30); t.grow()
t.js(QUIET); t.js(TOOLS)
K = t.js("BALANCE_CONFIG.shelter")
BELL = t.js("BALANCE_CONFIG.bell")
# SET(rooms, n): the town has just these roofs to live under ([key, kind, level]...), and n people, by day, the bell quiet.
# ROOMS(): the rooms as the bell has them: [key, how many it takes, how many were sent, how safe, how far from the raiders].
# STATE(): where everyone is. RUN(most): until everyone the bell sent is under a roof or down by the fire (how many ticks).
# CALM(): the bell quiet again, and everyone out
t.js("""(() => {
  window.SET = (rooms, n) => { HS.raid = null; for (const u of HU.list) if (u.team !== 0 && !u.dead && !u.gone) u.gone = true; HDEF.hand = 0; HDEF.foeT = -9999;
    for (const k in HS.lots) if (HS.lots[k].k === 'house' || HS.lots[k].k === 'keep') delete HS.lots[k];
    for (const [k, kind, lv] of rooms) { HS.lots[k] = { k: kind, lv, up: 0, b: 0, seed: 5, acc: 0 }; delete HS.ruins[k]; }
    HS.fire = 5; Object.assign(HS.stock, { wood: 400, stone: 400, food: 900 }); if (HS.folk.length > n) HS.folk.length = n; while (HS.folk.length < n) hFolkCome();
    for (const f of HS.folk) { if (f.st === 'come') { f.x = f.px = f.tx; f.y = f.py = f.ty; } f.home = undefined; } hAssign(); hDirty(); G.clock = .3; updateSun();
    for (let i = 0; i < 900 && (i < 60 || HDEF.on || HS.folk.some(f => f.shel || f.in)); i++) { tick(); HVIL.fest = 0; G.clock = .3; } return [HS.folk.length, HDEF.on, HS.folk.filter(f => f.shel).length]; };
  window.ROOMS = () => (HDEF.rooms || []).map(q => [q.key, q.cap, q.n, q.safe, Math.round(q.far)]);
  window.STATE = () => { const F = HS.folk, by = {}; for (const f of F) if (f.shel && f.in && f.shk) by[f.shk] = (by[f.shk] | 0) + 1;
    return { on: HDEF.on, raid: HDEF.raid, n: F.length, shel: F.filter(f => f.shel).length, in: F.filter(f => f.shel && f.in).length, fire: F.filter(f => f.shel && !f.in && f.act === 'cower').length, by, indoors: Object.assign({}, hIndoors()), rooms: ROOMS(),
      words: [...new Set(F.map(f => hFolkNow(f, null)).filter(Boolean))].sort() }; };
  window.RUN = most => { let i = 0; const done = () => HDEF.on && HS.folk.every(f => f.st === 'come' || f.shel && (f.in || f.act === 'cower')); for (; i < (most || 2500) && !done(); i++) { tick(); HVIL.fest = 0; } for (let k = 0; k < 8; k++) tick(); return i; };
  window.CALM = () => { HS.raid = null; for (const u of HU.list) if (u.team !== 0 && !u.dead && !u.gone) u.gone = true; HDEF.hand = 0; HDEF.foeT = -9999; let i = 0; for (; i < 900 && (HDEF.on || HS.folk.some(f => f.shel)); i++) { tick(); HVIL.fest = 0; } return i; };
  return 1; })()""")
ALL = [[t.js("HKEEP"), 'keep', 1], ['-4n', 'house', 3], ['-2n', 'house', 2], ['-1n', 'house', 2], ['4n', 'house', 4], ['5n', 'house', 1]]
KEEP = ALL[0][0]


def caps_ok(rooms):
    # one more than twice the beds, for every room there is
    beds = t.js("(keys => keys.map(k => hDef(HS.lots[k]).beds + (HS.lots[k].k === 'house' && hTech('charter') ? 2 : 0)))(%s)" % json.dumps([q[0] for q in rooms]))
    return all(q[1] == b * K['per'] + K['more'] for q, b in zip(rooms, beds)), beds


def in_turn(rooms, skip=()):
    # nobody is sent to a room while one before it has room left
    for i in range(1, len(rooms)):
        if rooms[i][2] > 0 and any(q[2] < q[1] and q[0] not in skip for q in rooms[:i]): return False
    return True


# ---------------------------------------------------------------- order
if 'order' in want:
    t.js("SET(%s, 12)" % json.dumps(ALL))
    # (the order asked for with nobody coming, with raiders from the east alone, from the west alone, and from both)
    o = t.js("""(() => { const was = HS.raid, ask = R => { HS.raid = R; return hShelterRooms().map(q => [q.key, q.cap, q.n, q.safe, Math.round(q.far)]); };
      const out = { none: ask(null), east: ask({ side: 1, two: 0 }), west: ask({ side: -1, two: 0 }), both: ask({ side: 1, two: 1 }) }; HS.raid = was; out.x = hShelterRooms().map(q => [q.key, Math.round(hLotAt(q.key)[0] - hMid())]); return out; })()""")
    print('    none:', o['none'], '\n    east:', o['east'], '\n    west:', o['west'], flush=True)
    ok, beds = caps_ok(o['none'])
    t.check('the keep and every house are rooms, and each takes one more than twice its beds', len(o['none']) == 6 and ok and K['per'] == 2 and K['more'] == 1, [o['none'], beds])
    t.check('with no side to fear: the keep first, then the houses, the biggest first', o['none'][0][0] == KEEP and [q[1] for q in o['none'][1:]] == sorted([q[1] for q in o['none'][1:]], reverse=True) and o['both'] == o['none'], [o['none'], o['both']])
    x = dict(o['x'])
    for side, name in ((1, 'east'), (-1, 'west')):
        R = o[name]; safe = [q for q in R[1:] if q[3] == 1]; risky = [q for q in R[1:] if q[3] == 0]
        t.check('raiders from the %s: the keep first; then the houses away from them, the biggest first' % name, R[0][0] == KEEP and R[0][3] == 2 and R[1:] == safe + risky and len(safe) >= 1 and [q[1] for q in safe] == sorted([q[1] for q in safe], reverse=True) and all(x[q[0]] * side <= K['near'] for q in safe), R)
        t.check('...and last the houses on their side, the farthest from them first', len(risky) >= 1 and all(x[q[0]] * side > K['near'] for q in risky) and [q[4] for q in risky] == sorted([q[4] for q in risky], reverse=True), R)
    t.check('the same houses are safe from the one side and not from the other', {q[0] for q in o['east'] if q[3] == 0} == {'4n', '5n'} and {q[0] for q in o['west'] if q[3] == 0} == {'-4n', '-2n', '-1n'}, [o['east'], o['west']])
    o = t.js("(() => { HS.lots['4n'].fire = 1; const a = hShelterRooms().map(q => q.key); HS.lots['4n'].fire = 0; delete HS.lots['4n'].fire; const b = hShelterRooms().map(q => q.key); return [a, b]; })()")
    t.check('a house alight is no room at all', '4n' not in o[0] and '4n' in o[1], o)

# ---------------------------------------------------------------- fill
if 'fill' in want:
    n = t.js("SET(%s, 30)" % json.dumps(ALL))
    r = t.js("(() => { TOWN.log.length = 0; const a = hBellHand(); return a; })()")
    took = t.js("RUN()"); o = t.js("STATE()")
    said = t.js("TOWN.log.map(l => l.text).filter(s => /bell/i.test(s))")
    print('    by day, 30 of them (%d ticks): %s' % (took, json.dumps(o)), flush=True)
    R = o['rooms']
    t.check('the bell rung by hand: everyone drops what they are at and is under a roof', r is True and o['on'] == 1 and o['raid'] == 0 and o['shel'] == 30 and o['in'] == 30 and o['fire'] == 0, o)
    t.check('the keep has one more than twice its beds, and not one over', R[0][0] == KEEP and R[0][2] == R[0][1] == o['by'].get(KEEP) and caps_ok(R)[0], R)
    t.check('the rest are in the houses, the biggest first: nobody was sent on while a room before had space', in_turn(R) and all(q[2] <= q[1] for q in R) and sum(q[2] for q in R) == 30 and len([q for q in R if q[2]]) >= 3, R)
    t.check('who is under which roof, told from where they stand, is who was sent there', o['indoors'] == o['by'] == {q[0]: q[2] for q in R if q[2]}, [o['indoors'], o['by']])
    t.check('and each says where they are: in the keep by its name, or indoors', 'sheltering in ' + t.js('hKeepNm()') in o['words'] and 'indoors till it is quiet' in o['words'], o['words'])
    t.check('the town is told the bell rings, and where to go', len(said) >= 1 and t.js('hKeepNm()') in said[-1] and 'then the houses' in said[-1], said)
    t.shot('shelter_rooms.png')
    t.js("CALM()")

# ---------------------------------------------------------------- over
if 'over' in want:
    few = [ALL[0], ALL[5]]
    t.js("SET(%s, 20)" % json.dumps(few))
    t.js("hBellHand()"); took = t.js("RUN()"); o = t.js("STATE()")
    at = t.js("HS.folk.filter(f => f.shel && !f.in).map(f => [Math.round(f.x - hMid()), Math.round(f.y - HPLAN.fire), f.act])")
    R = o['rooms']; room = sum(q[1] for q in R)
    print('    20 of them and room for %d: %s' % (room, json.dumps(o)), flush=True)
    t.check('more of the town than the roofs hold: every room is full, and not one over', len(R) == 2 and room == 12 and all(q[2] == q[1] for q in R) and o['in'] == 12, R)
    t.check('the rest take cover down by the fire', o['fire'] == 8 and all(abs(q[0]) <= 45 and 0 <= q[1] <= 14 and q[2] == 'cower' for q in at) and 'taking cover by the fire' in o['words'], [o['fire'], at])
    t.js("CALM()")

# ---------------------------------------------------------------- asleep
if 'asleep' in want:
    t.js("SET(%s, 17)" % json.dumps(ALL))
    # (homes of my choosing: four at one cottage, eight at the big house to the east, three at the keep; the watchmen of
    # the towers are up all night wherever they live)
    t.js("(() => { const F = HS.folk.filter(f => !f.post); F.forEach((f, i) => { f.home = i < 4 ? '-1n' : i < 12 ? '4n' : HKEEP; }); return F.length; })()")
    o = t.js("""(() => { let i = 0; const going = () => HS.folk.some(f => !f.in && !f.out && (f.st === 'back' || f.st === 'haul' || f.st === 'home' && f.hk && !f.late && !f.pub)); G.clock = .7; updateSun();
      for (; i < 5000 && (i < 200 || going()); i++) { tick(); HVIL.fest = 0; G.clock = .7; }
      window.__abed = HS.folk.filter(f => f.in && f.st === 'home' && f.hk); return { ticks: i, abed: __abed.length, at: __abed.map(f => f.hk).sort().join(' '), up: HS.folk.filter(f => !f.in).map(f => f.st + ':' + (f.act || '-')) }; })()""")
    print('    at night:', json.dumps(o), flush=True)
    t.check('at night most of the town is asleep under its own roof', o['abed'] >= 9, o)
    r = t.js("""(() => { hBellHand(); tick(); const ringer = HDEF.ringer, S = __abed.filter(f => f !== ringer); let left = 0, moved = 0; const x0 = S.map(f => [f.x, f.y]);
      for (let i = 0; i < 500; i++) { tick(); G.clock = .7; S.forEach((f, k) => { if (!f.in || f.shk !== f.hk) left++; if (Math.abs(f.x - x0[k][0]) + Math.abs(f.y - x0[k][1]) > 1) moved++; }); }
      return { on: HDEF.on, stayed: S.length, left, moved, woke: S.every(f => f.shel), ringer: !!ringer }; })()""")
    o2 = t.js("STATE()")
    print('    the bell at night:', json.dumps(r), json.dumps(o2), flush=True)
    t.check('the bell wakes them, and whoever is asleep under a roof with room stays where they are', r['on'] == 1 and r['stayed'] >= 8 and r['left'] == 0 and r['moved'] == 0 and r['woke'], r)
    t.check('whoever was up goes under a roof as on any day: the keep first', o2['shel'] == 17 and o2['in'] + o2['fire'] == 17 and all(q[2] <= q[1] for q in o2['rooms']) and o2['indoors'] == o2['by'], o2)
    r = t.js("""(() => { const a = hBellHand(); let i = 0; for (; i < 300 && HS.folk.some(f => f.shel); i++) { tick(); G.clock = .7; } const going = () => HS.folk.some(f => !f.in && !f.out && (f.st === 'back' || f.st === 'haul' || f.st === 'home' && f.hk && !f.late && !f.pub));
      let k = 0; for (; k < 5000 && (k < 200 || going()); k++) { tick(); HVIL.fest = 0; G.clock = .7; } return [a, HDEF.on, HS.folk.filter(f => f.shel).length, HS.folk.filter(f => f.in && f.st === 'home' && f.hk).length, k]; })()""")
    t.check('the all clear, and they go back to bed', r[0] is True and r[1] == 0 and r[2] == 0 and r[3] >= o['abed'] - 1, [r, o['abed']])
    t.js("CALM()")

# ---------------------------------------------------------------- alight
if 'alight' in want:
    # (the keep, the big house, and a house next door to it for whoever must leave it)
    three = [ALL[0], ALL[4], ['5n', 'house', 3]]
    t.js("SET(%s, 20)" % json.dumps(three))
    t.js("hBellHand()"); t.js("RUN()"); o = t.js("STATE()")
    t.check('twenty under three roofs: the keep full, the rest in the big house', o['by'].get(KEEP) == 7 and o['by'].get('4n') == 13 and o['in'] == 20, o)
    r = t.js("""(() => { const was = HS.folk.filter(f => f.in && f.shk === '4n'), L = HS.lots['4n']; L.fire = 1; let worst = 0, room = false, i = 0;
      for (; i < 400; i++) { tick(); if (L.fire) { if (i > 2) worst = Math.max(worst, HS.folk.filter(f => f.in && f.shk === '4n').length); if (hShelterRooms().some(q => q.key === '4n')) room = true; } if (i > 20 && was.every(f => f.in)) break; }
      const else_ = was.filter(f => f.shel && f.in && f.shk && f.shk !== '4n').length; return { was: was.length, worst, room, ticks: i, fire: !!L.fire, else_, out: was.filter(f => !f.in).length }; })()""")
    print('    the big house alight:', json.dumps(r), flush=True)
    t.check('a roof that catches fire is left at once, and is no room while it burns', r['was'] == 13 and r['worst'] == 0 and not r['room'], r)
    t.check('those who were under it go to the next roof with room', r['else_'] == r['was'] and r['out'] == 0, r)
    t.js("(() => { const L = HS.lots['4n']; if (L) delete L.fire; return 1; })()")
    t.js("CALM()")

# ---------------------------------------------------------------- hand
if 'hand' in want:
    t.js("SET(%s, 12)" % json.dumps(ALL))
    HOLD = "n => { keys[HKEY.use] = true; pressed[HKEY.use] = true; for (let i = 0; i < n; i++) tick(); keys[HKEY.use] = false; pressed[HKEY.use] = false; for (let i = 0; i < 5; i++) tick(); }"
    o = t.js("(() => { const b = hBellAt(); go(b[0] - 4, b[1] + 3); for (let i = 0; i < 5; i++) tick(); hNearScan(); return [!!hBelfry(), HWD.near && String(HWD.near.label), HWD.near && HWD.near.hold, HDEF.on]; })()")
    t.check("at the belfry the warden is offered its rope: 'ring the bell', held", o[0] and o[1] == 'ring the bell' and o[2] >= 20 and o[3] == 0, o)
    t.pg.evaluate(HOLD, 70)
    o = t.js("[HDEF.on, HDEF.raid, Math.round((HDEF.hand - TOWN.t) / 60), BALANCE_CONFIG.bell.hand, (hNearScan(), HWD.near && String(HWD.near.label)), HDEF.ringer === null, heard.includes('bell')]")
    t.check('held, it rings: the alarm, for a minute unless it is pulled again', o[0] == 1 and o[1] == 0 and 55 <= o[2] <= 60 and o[3] == 3600 and o[4] == 'ring the all clear', o)
    t.check("the bell is heard, and with the warden's own hand on the rope nobody else runs for it", o[5] and o[6], o)
    took = t.js("RUN()"); s = t.js("STATE()")
    t.check('and the town takes cover as for any bell', s['shel'] == 12 and s['in'] + s['fire'] == 12, s)
    t.js("(() => { const b = hBellAt(); go(b[0] - 4, b[1] + 3); for (let i = 0; i < 5; i++) tick(); hNearScan(); return 1; })()")
    t.pg.evaluate(HOLD, 70)
    o = t.js("(() => { let i = 0; for (; i < 300 && HS.folk.some(f => f.shel); i++) tick(); return [HDEF.on, HDEF.hand, HS.folk.filter(f => f.shel).length, i]; })()")
    t.check('pulled again while it rings: the all clear, and everyone comes out', o[0] == 0 and o[1] == 0 and o[2] == 0, o)
    # (left alone, it clears of itself when its minute is up)
    o = t.js("(() => { const a = hBellHand(); let i = 0; for (; i < 5000 && (HDEF.on || i < 10); i++) tick(); let k = 0; for (; k < 300 && HS.folk.some(f => f.shel); k++) tick(); return [a, i, HDEF.on, HS.folk.filter(f => f.shel).length]; })()")
    t.check('left alone it clears of itself after its minute', o[0] is True and BELL['hand'] - 20 <= o[1] <= BELL['hand'] + 200 and o[2] == 0 and o[3] == 0, o)
    # (no belfry before a campfire's town: nothing to pull. And a raid's bell is its own)
    o = t.js("(() => { const f0 = HS.fire; HS.fire = 1; const a = [!!hBelfry(), hBellHand()]; HS.fire = f0; return a; })()")
    t.check('a town too small for a belfry has no rope to pull', o == [False, False], o)
    o = t.js("""(() => { const R = hRaidStart(); for (const g of R.groups) { g.wait = 0; g.x = hGateX(g.side) + g.side * 240; g.y = 184; g.pi = g.pts.length; } let i = 0; for (; i < 300 && !HDEF.on; i++) tick();
      for (const u of HS.raid ? HS.raid.units : []) if (hAlive(u)) u.maxhp = u.hp = 5000; const b = hBellAt(); go(b[0] - 4, b[1] + 3); for (let k = 0; k < 5; k++) tick(); hNearScan();
      const lab = HWD.near && String(HWD.near.label), a = hBellHand(); for (let k = 0; k < 30; k++) tick(); return { i, on: HDEF.on, raid: HDEF.raid, lab, pulled: a, onAfter: HDEF.on, hand: HDEF.hand }; })()""")
    t.check("with raiders at the town the bell is the raid's: the rope is not offered, and pulling it stops nothing", o['on'] == 1 and o['raid'] == 1 and o['pulled'] is False and o['onAfter'] == 1 and o['hand'] == 0 and (o['lab'] is None or 'ring' not in o['lab']), o)
    t.js("(() => { for (const u of HU.list) if (u.team >= 3 && hAlive(u)) hHit(null, u, 9999); return 1; })()")
    t.js("CALM()")

# ---------------------------------------------------------------- raid
if 'raid' in want:
    # (twenty-six of them: fewer than the keep and the houses on either side of the town hold between them, so nobody need
    # go under a roof on the raiders' side, whichever side that is)
    N = 26
    t.js("SET(%s, %d)" % (json.dumps(ALL), N))
    o = t.js("""(() => { const R = hRaidStart(); for (const g of R.groups) { g.wait = 0; g.x = hGateX(g.side) + g.side * 240; g.y = 184; g.pi = g.pts.length; } let i = 0; for (; i < 300 && !HDEF.on; i++) tick();
      for (const u of HS.raid.units) if (hAlive(u)) u.maxhp = u.hp = 5000; for (const q of HS.raid.sq) if (q.wb) q.wb.noRun = 1; return { i, on: HDEF.on, raid: HDEF.raid, side: R.side, two: !!R.two, ringer: !!HDEF.ringer }; })()""")
    took = t.js("RUN(1800)"); s = t.js("STATE()")
    burnt = t.js("Object.keys(HS.lots).filter(k => HS.lots[k].fire)")
    print('    a raid (%s), %d ticks: %s' % (json.dumps(o), took, json.dumps(s)), flush=True)
    R = s['rooms']; safe = [q for q in R if q[3] >= 1]; risky = [q for q in R if q[3] == 0]
    t.check('raiders at the town: the bell, one of the town at its rope, and everyone under a roof', o['on'] == 1 and o['raid'] == 1 and o['ringer'] and s['shel'] == N and s['in'] + s['fire'] == N and s['in'] >= N - 2, [o, s['shel'], s['in'], s['fire']])
    t.check('the keep first and full, nobody over the count anywhere', R[0][0] == KEEP and (R[0][2] == R[0][1] or KEEP in burnt) and all(q[2] <= q[1] or q[0] in burnt for q in R), R)
    if o['two']:
        t.check('they come from both sides: the biggest houses first, whichever side they are on', in_turn(R, burnt), R)
    else:
        t.check('they come from one side: the houses away from them fill first, and nobody goes under a roof on their side while those have room', len(risky) >= 1 and R == safe + risky and in_turn(R, burnt) and (sum(q[2] for q in risky) == 0 or any(q[0] in burnt for q in safe)), [o['side'], R, burnt])
    t.js("(() => { for (const u of HU.list) if (u.team >= 3 && hAlive(u)) hHit(null, u, 9999); return 1; })()")
    t.js("CALM()")
t.done()
