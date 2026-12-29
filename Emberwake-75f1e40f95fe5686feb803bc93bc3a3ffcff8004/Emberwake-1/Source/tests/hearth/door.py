# Hostile places at the door (brief 5.12): out to sanctuary.ring from the fire, nothing that holds a place or walks the
# road as a band goes for you on sight. The holders keep to their own ground: walk onto it, or strike one, and it is a
# fight as it always was. The night roads' bands, the raids, and everything past the ring are as before. The world is
# made as it was (no seed's places move, so old worlds load as they were), and this is tried on several seeds.
import os, sys, json, math
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(HERE, 'helpers'))
from hearth import Town, WALK

t = Town()
Z = t.js("BALANCE_CONFIG.sanctuary")
t.check('the first ring and the ground of a place are numbers in BALANCE_CONFIG.sanctuary', Z.get('ring') == 1200 and Z.get('ground') == 60 and Z.get('wall') == 160, Z)
# (the quiet road of the first two days is a rule of its own, kept by tests/hearth/wayside.py: put by here, so that what is
# seen is the first ring's, as it is on any day)
QUIET = "BALANCE_CONFIG.travel.quiet.days = -1; HS.fire = 2; HS.fuel = 1; HS.nextRaid = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; HS.come = 1e12; G.clock = .35; HU.cmd.inv = 1e6; HU.cmd.hp = HU.cmd.maxhp; 1"
# (the warden at a spot: x, y; then n ticks, and what everyone thought of the warden)
STAND = """(([x, y, n]) => { const c = HU.cmd; c.x = x; c.y = y; c.tx = x; c.ty = y; const hp0 = c.hp; let went = 0, hate = 0;
  for (let i = 0; i < n; i++) { tick(); c.x = x; c.y = y; for (const u of HU.list) if (u.team >= 2 && hAlive(u) && hypot(u.x - x, u.y - y) < 260) { if (u.tgt === c) went++; if (hHostile(u, c, hypot(u.x - x, u.y - y))) hate++; } }
  return { lost: Math.round(hp0 - c.hp), went, hate }; })"""

seeds = t.js("SEED")
for seed in [None, 7, 31, 12, 99]:
    # (another country under the same town: what the town remembers of the last one's places, by their numbers, is put by.
    # A ruin whose holders the outlaws of the last round happened to kill would stand empty in the next, if it had the same number)
    if seed is not None: t.js("SEED = %d; HC.key = null; HS.land = {}; hearthBegin(false); 1" % seed)
    t.js(QUIET); t.step(3)
    name = 'seed %s' % (seed if seed is not None else 'of the first world')
    # (the places that hold something that attacks on sight, inside the ring)
    S = t.js("""(() => { const out = []; for (const s of HC.sites) { const d = Math.hypot(s.x - hMid(), s.y - 184); if (d > BALANCE_CONFIG.sanctuary.ring || s.kind === 'den' || s.kind === 'grove') continue; out.push({ id: s.id, kind: s.kind, x: s.x, y: s.y, r: s.r, d: Math.round(d), castle: !!hCastleOf(s) }); } return out; })()""")
    ru = [s for s in S if s['kind'] in ('ruin', 'barrow') and s['d'] < 700]
    t.check(name + ': the home vale keeps its old places where they were (a ruin or barrow within 700 of the fire)', len(ru) >= 1, S)
    s = ru[0]
    # (just off its ground, on the side towards the town)
    a = t.js("Math.atan2(184 - %f, hMid() - %f)" % (s['y'], s['x']))
    off = s['r'] + Z['ground'] + 24
    ox, oy = s['x'] + math.cos(a) * off, s['y'] + math.sin(a) * off
    t.js("(() => { const c = HU.cmd; c.x = %f; c.y = %f; c.hp = c.maxhp; for (let i = 0; i < 40; i++) tick(); return 1; })()" % (ox, oy))
    live = t.js("(id => { const V = HSITE.live[id]; return V ? V.units.filter(u => hAlive(u)).map(u => [u.team, u.pk || u.kind]) : null; })(%d)" % s['id'])
    t.check(name + ': ' + s['kind'] + ' %d from the fire is held' % s['d'], bool(live) and all(q[0] >= 2 for q in live), live)
    r = t.pg.evaluate(STAND, [ox, oy, 600])
    t.check(name + ': standing just off its ground, the warden is left be', r['lost'] == 0 and r['went'] == 0 and r['hate'] == 0, r)
    r = t.pg.evaluate(STAND, [s['x'] + 10, s['y'] + 10, 240])
    t.check(name + ': walked onto its ground, they come for you', r['hate'] > 0 and r['went'] > 0, r)
    # (back off it, and they go back to what they were doing)
    r = t.pg.evaluate(STAND, [ox, oy, 300])
    r = t.pg.evaluate(STAND, [ox, oy, 200])
    t.check(name + ': back off its ground, they let you go', r['hate'] == 0, r)
    r = t.js("""(id => { const c = HU.cmd, V = HSITE.live[id], u = V.units.find(q => hAlive(q)); hHit(c, u, 1); return hHostile(u, c, 200) && hHostile(c, u, 200); })(%d)""" % s['id'])
    t.check(name + ': struck from off its ground, it is roused, and a fight', r, r)
    # (a band of outlaws on the road within the ring, as in the second playtest: 750 south of the fire, or as near that as no
    # held place's own ground lies under the band or the warden)
    r = t.js("""(() => { const c = HU.cmd, L = [], y = [560, 620, 500, 680, 440, 740, 380, 800, -560, -620, -500].map(d => 184 + d).find(q => [0, 45, 90, 120].every(x => !hRingGround(hMid() + x, q))) || 744; c.x = hMid() + 90; c.y = y; hOutlaws(hMid(), y, 3, 1, L); const q = L[0].sq, hp0 = c.hp; let hate = 0;
      for (let i = 0; i < 400; i++) { tick(); c.x = hMid() + 90; c.y = y; for (const u of L) if (hAlive(u) && hHostile(u, c, 90)) hate++; }
      const out = { lost: Math.round(hp0 - c.hp), hate, st: q.wb.st };
      for (const u of L) u.gone = true; return out; })()""")
    t.check(name + ': outlaws idling by the road inside the ring let the warden by', r['lost'] == 0 and r['hate'] == 0, r)
    r = t.js("""(() => { const c = HU.cmd, L = [], y = 184 + 560; hOutlaws(hMid(), y, 3, 1, L); const u = L[0], q = u.sq; q.night = 1; const a = hHostile(u, c, 90); q.night = 0; u.raid = 1; const b = hHostile(u, c, 90); u.raid = 0;
      for (const v of L) v.gone = true; const H = []; const hq = hHuskBand(2, hMid() + 40, y, 1, H); hq.night = 1; const h = hHostile(H[0], c, 90); for (const v of H) v.gone = true; return [a, b, h]; })()""")
    t.check(name + ": a night road's band, or a raid, is a fight inside the ring as before", r == [True, True, True], r)
    # (past the ring, as it always was)
    far = t.js("""(() => { const R = BALANCE_CONFIG.sanctuary.ring; for (let a = 0; a < 6.3; a += .3) for (const d of [R + 200, R + 300]) { const x = hMid() + Math.cos(a) * d, y = 184 + Math.sin(a) * d * .7; if (Math.hypot(x - hMid(), y - 184) > R + 60 && hInCountry(x, y, 80) && !hRingGround(x, y)) return [x, y]; } return null; })()""")
    if far:
        r = t.js("""(([x, y]) => { const c = HU.cmd, L = []; c.x = x + 90; c.y = y; hOutlaws(x, y, 3, 1, L); const a = hHostile(L[0], c, 90); for (const v of L) v.gone = true; return a; })(%s)""" % json.dumps(far))
        t.check(name + ': past the ring, the same band comes for you', r is True, [r, far])

# ---------------- a grown town, its home ruin held: no drain ----------------
t.js("SEED = %d; HC.key = null; hearthBegin(false); 1" % seeds)
t.js(QUIET); t.step(3); t.grow(); t.js(QUIET); t.step(30)
s = t.js("""(() => { const s = HC.sites.filter(q => (q.kind === 'ruin' || q.kind === 'barrow') && HC.regs[q.reg].home).sort((a, b) => Math.hypot(a.x - hMid(), a.y - 184) - Math.hypot(b.x - hMid(), b.y - 184))[0]; return { id: s.id, x: s.x, y: s.y, d: Math.round(Math.hypot(s.x - hMid(), s.y - 184)) }; })()""")
r = t.js("""(id => { const c = HU.cmd; c.x = hMid(); c.y = 190; for (let i = 0; i < 60; i++) tick(); const V = HSITE.live[id]; if (!V) return null;
  const hp0 = HU.list.filter(u => u.team === 0 && hAlive(u) && u !== c).reduce((a, u) => a + u.hp, 0), n0 = V.units.filter(u => hAlive(u)).length; let shot = 0, met = 0;
  for (let i = 0; i < 1500; i++) { tick(); for (const q of HQ.list) if (q.team === 0 && q.tgt && V.units.includes(q.tgt)) met++; for (const u of HU.list) if (u.team === 0 && u.tgt && V.units.includes(u.tgt)) shot++; }
  const hp1 = HU.list.filter(u => u.team === 0 && hAlive(u) && u !== c).reduce((a, u) => a + u.hp, 0);
  return { n0, n1: V.units.filter(u => hAlive(u)).length, lost: Math.round(hp0 - hp1), met, shot, sq: HQ.list.filter(q => q.team === 0 && q.n).length }; })(%d)""" % s['id'])
t.check('a grown town with its home ruin held %d from the fire: no squad goes out to it, no tower shoots, nobody is hurt' % s['d'], bool(r) and r['n0'] > 0 and r['n1'] == r['n0'] and r['met'] == 0 and r['shot'] == 0 and r['lost'] <= 0, r)
t.shot('door_quiet_ruin.png')

# ---------------- kept ----------------
before = t.js("HC.sites.map(s => [s.id, s.kind, Math.round(s.x), Math.round(s.y)])")
t.js("(() => { G.dirty = true; saveWorld(true); return 1; })()")
t.reload()
after = t.js("HC.sites.map(s => [s.id, s.kind, Math.round(s.x), Math.round(s.y)])")
t.check('the world written down and read back has its places where they were', before == after, len(after))
t.done()
