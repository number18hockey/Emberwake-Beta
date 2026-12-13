# A bell for real threats (brief 5.19): the bell is rung for a raid, for a pack of bell.min beasts or more, and for
# anything that goes for people on sight (the dark, outlaws); a lone beast is the watch's, and a quiet line says how it
# went ('The watch drove off a wolf at the east gate'); a calm beast in the street is walked out of the gate, or turns and
# is fought; nothing starts the bell twice inside bell.again, so the bell and the all clear do not take turns all night.
# Done when: a single wolf inside the walls doesn't stop work, and two husks at the fire at night do ring the bell.
import os, sys, json
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(HERE, 'helpers'))
from hearth import Town

QUIET = "HS.nextRaid = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; HS.come = 1e12; G.clock = .4"
# (the warden out of the way, on the road well west of the town: nothing of the street wakes for them)
AWAY = "(() => { const u = HU.cmd; u.x = u.px = hMid() - hTownHalf() - 520; u.y = u.py = 184; return 1; })()"
LINES = "TOWN.log.slice(0, 12).map(l => l.text)"

# ---------------- a fresh town (no watch yet): a calm wolf in the street ----------------
t = Town()
t.js("HS.fire = 2; HS.fuel = 1; Object.assign(HS.stock, { wood: 200, stone: 100, food: 100 }); for (let i = 0; i < 5; i++) hFolkCome(); hAssign(); " + QUIET)
t.step(30); t.js(AWAY); t.step(10)
r = t.js("""(() => { const B = BALANCE_CONFIG.bell; B.turn = 0; const mid = hMid(), q = hWildBand('wolf', 1, mid + 50, 192, 1, {}), u = q.units[0]; TOWN.log.length = 0;
  let rung = 0, shel = 0, out = -1, inT = -1, i = 0; for (; i < 3000; i++) { tick(); if (HDEF.on) rung = 1; if (HS.folk.some(f => f.shel)) shel = 1; if (inT < 0 && q.shoo) inT = i; if (out < 0 && !hInWalls(u, 30)) out = i; if (out >= 0 && i > out + 30) break; }
  return { rung, shel, inT, out, calm: !!u.calm, alive: hAlive(u), watch: hWatchOn(), lines: %s, wait: B.calm }; })()""" % LINES)
t.check('a calm wolf in the street rings no bell, and nobody stops work for it', r['rung'] == 0 and r['shel'] == 0, r)
t.check('after a while it is walked out of the town, and goes', r['inT'] >= r['wait'] - 20 and r['out'] > r['inT'] and r['alive'] and r['calm'], r)
t.check("a quiet line says so: with no watch yet, 'A wolf in the street was shooed out along the east road.'", any(l.startswith('A wolf in the street was shooed out') and 'east' in l for l in r['lines']), r)
r = t.js("""(() => { const B = BALANCE_CONFIG.bell; B.turn = 1; const mid = hMid(), q = hWildBand('wolf', 1, mid - 40, 196, 1, {}), u = q.units[0]; TOWN.log.length = 0;
  let rung = 0, shel = 0, turned = -1, i = 0; for (; i < 1200; i++) { tick(); if (HDEF.on) rung = 1; if (HS.folk.some(f => f.shel)) shel = 1; if (turned < 0 && !u.calm) turned = i; }
  B.turn = .25; return { rung, shel, turned, lines: %s }; })()""" % LINES)
t.check('or it will not be walked out: it turns, and is to be fought (a lone one still rings no bell)', r['turned'] > 0 and r['rung'] == 0 and r['shel'] == 0 and any('turns on whoever comes to walk it out' in l for l in r['lines']), r)
t.js("(() => { for (const u of HU.list) if (u.team === 1 && hAlive(u)) u.gone = true; return 1; })()")

# ---------------- the same town grown, with its watch: towers, and squads at their posts ----------------
t.grow(); t.js(QUIET); t.step(60)
t.js(AWAY); t.step(10)
# (Done when, the first half) a single wolf inside the walls, roused: the watch sees to it, and the town works on
r = t.js("""(() => { const mid = hMid(), q = hWildBand('wolf', 1, mid + 90, 192, 1, {}), u = q.units[0]; u.calm = 0; TOWN.log.length = 0; const work0 = HS.folk.filter(f => f.job).length;
  let rung = 0, shel = 0, i = 0, charged = 0; for (; i < 2400 && (hAlive(u) && hInWalls(u, 40) || i < 30); i++) { tick(); if (HDEF.on) rung = 1; if (HS.folk.some(f => f.shel)) shel = 1; if (HARMY.q.some(s => s && s.ord === 'charge')) charged = 1; }
  for (let k = 0; k < 60; k++) tick(); return { rung, shel, charged, ticks: i, dead: !!u.dead, alive: hAlive(u), work0, work: HS.folk.filter(f => f.job).length, lines: %s }; })()""" % LINES)
t.check('Done when: a single wolf inside the walls does not ring the bell, and nobody stops work', r['rung'] == 0 and r['shel'] == 0 and r['work'] >= r['work0'], r)
t.check("the watch deals with it, and says so quietly ('The watch drove off a wolf at the east gate', or brought it down)", r['charged'] == 1 and any(l.startswith('The watch drove off a wolf') or l.startswith('The watch brought down a wolf') for l in r['lines']), r)
t.shot('bell_lone_wolf.png')
# (Done when, the second half) two husks at the fire, at night: the bell
t.js("G.clock = .9"); t.step(20)
r = t.js("""(() => { const mid = hMid(); TOWN.log.length = 0; const a = hHusk(mid - 12, HPLAN.fire + 14, 1), b = hHusk(mid + 14, HPLAN.fire + 16, 1); let i = 0; for (; i < 120 && !HDEF.on; i++) tick();
  return { on: HDEF.on, raid: HDEF.raid, ticks: i, night: G.dn <= .3, lines: %s }; })()""" % LINES)
t.check('Done when: two husks at the fire at night ring the bell, and the town goes in', r['on'] == 1 and r['raid'] == 0 and r['night'] and any(l.startswith('Something is inside the walls. The bell rings') for l in r['lines']), r)
t.step(30); t.shot('bell_husks_at_night.png')
r = t.js("""(() => { for (const u of HU.list) if (u.team === 2 && hAlive(u)) hHit(null, u, 9999); let i = 0; for (; i < 2000 && HDEF.on; i++) tick(); return [i, HDEF.on]; })()""")
t.check('and once they are dead and a while has gone by, the all clear', r[1] == 0, r)
t.js("G.clock = .4"); t.step(20)

# ---------------- a pack of three: rung for once, not again for the same three inside a minute ----------------
r = t.js("""(() => { BALANCE_CONFIG.bell.turn = 0; const mid = hMid(), q = hWildBand('wolf', 3, mid + 60, 194, 1, { noRun: 1 }), U = q.units; for (const u of U) { u.calm = 0; u.inv = 1e6; } TOWN.log.length = 0; let i = 0; for (; i < 120 && !HDEF.on; i++) tick();
  window.__pack = q; return { on: HDEF.on, ticks: i, n: U.filter(hAlive).length, min: BALANCE_CONFIG.bell.min }; })()""")
t.check('a pack of three beasts inside the walls rings it', r['on'] == 1 and r['n'] >= r['min'], r)
r = t.js("""(() => { const q = __pack, mid = hMid(), B = BALANCE_CONFIG.bell; let rings = 0, clears = 0, was = HDEF.on, i = 0;
  const out = () => { hCalmDown(q); for (const u of q.units) { u.x = u.px = mid + hTownHalf() + 520 + (u.id % 3) * 14; u.y = u.py = 190; u.inv = 1e6; } q.cx = mid + hTownHalf() + 520; q.goal = null; q.wb.post = null; };
  const back = window.__back = () => { for (const u of q.units) { u.x = u.px = mid + 50 + (u.id % 3) * 14; u.y = u.py = 194; u.calm = 0; } q.cx = mid + 50; q.goal = null; q.shoo = null; q.wb.st = 'hunt'; };   // (roused again, not a calm band being walked out)
  // (out, and in again, and out, every while: as the wolves among the houses did all night in playtest 4)
  for (let k = 0; k < 3; k++) { out(); for (let j = 0; j < B.clear + 260; j++) { tick(); i++; if (HDEF.on && !was) rings++; if (!HDEF.on && was) clears++; was = HDEF.on; }
    back(); for (let j = 0; j < 300; j++) { tick(); i++; if (HDEF.on && !was) rings++; if (!HDEF.on && was) clears++; was = HDEF.on; } }
  return { rings, clears, ticks: i, again: B.again, lines: TOWN.log.filter(l => l.text.startsWith('Something is inside the walls')).length }; })()""")
t.check('the same three, out and back in again and again inside a minute: no second bell, and no all clear after all clear', r['rings'] == 0 and r['clears'] == 1 and r['lines'] == 1 and r['ticks'] < r['again'], r)
r = t.js("""(() => { const q = __pack, B = BALANCE_CONFIG.bell; for (const u of q.units) if (u.bellT !== undefined) u.bellT -= B.again; let i = 0; for (; i < 200 && !HDEF.on; i++) { __back(); for (const u of q.units) u.flee = 0; tick(); }   /* (held in the street, roused, the while) */ return { on: HDEF.on, ticks: i, n: q.units.filter(u => hAlive(u) && hInWalls(u)).length, u: q.units.map(u => [Math.round(u.x - hMid()), Math.round(u.y), u.dead ? 1 : 0, u.gone ? 1 : 0, u.st, u.flee | 0, !!u.calm, u.bellT]), st: q.wb.st, sh: !!q.shoo, inq: HQ.list.includes(q) }; })()""")
t.check('once a minute has gone by since, the same pack, still in the street, can ring it again', r['on'] == 1 and r['n'] >= 3, r)
t.js("(() => { for (const u of HU.list) if (u.team === 1 && hAlive(u)) hHit(null, u, 9999); for (let i = 0; i < 1500 && HDEF.on; i++) tick(); return 1; })()")

# ---------------- the numbers are BALANCE_CONFIG's ----------------
r = t.js("(() => { const B = BALANCE_CONFIG.bell; return [B.min, B.again, B.clear, B.calm, B.turn]; })()")
t.check('the threshold and the times are in BALANCE_CONFIG.bell', r[0] == 3 and r[1] == 3600 and r[2] == 600, r)
t.done()
