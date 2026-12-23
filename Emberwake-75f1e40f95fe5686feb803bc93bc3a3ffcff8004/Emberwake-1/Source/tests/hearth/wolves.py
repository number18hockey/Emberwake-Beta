# Beasts you can read and beat (brief 3.1): a wolf's bite winds up long enough to see and is marked on the ground; a pack
# rings you and sends one at a time, each crouching first (the tell); a calm pack writes no tag over itself (kept plain) and
# growls before it wakes; its eyes shine in the dark; it breaks when its leader falls, and its den is quiet at once ('the
# last wolf flees into the trees'), its runners fading only out of sight; a wounded beast limps slower than you walk; a
# place is never let go of while one of its own is hurt or chased, and one left with some of them alive says so. Then the
# scripted fights, played by a careful warden (tests/helpers/fightbot.js): a wolf one to one with the club is won, a pack
# of three is survived by backing off, and the copper sword beats the pack at a price.
import os, sys, json
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(HERE, 'helpers'))
from hearth import Town
BOT = open(os.path.join(HERE, 'helpers', 'fightbot.js')).read()

t = Town()
t.js("HS.fire = 1; HS.fuel = 1; HS.witch.told.bolt = 1; HBESTS.t = 1e12; HS.nextRaid = 1e12; HS.come = 1e12; G.clock = .4; HSITE.ambT = 1e15"); t.step(10)
# (and nothing on the roads: a wayside ambush, a traveller's cries or their husks would join the pack's fight, and the
# checks below are the pack's own: 49-wayside.js)
t.js("(() => { window.hWayTick = () => {}; return 1; })()")

# ---------------- the numbers ----------------
r = t.js("[HKIT.bite.wind, BALANCE_CONFIG.combat.tele.min, BALANCE_CONFIG.beasts.dart.crouch, HBST.wolf.spd * BALANCE_CONFIG.beasts.limp.pace, HU.cmd.spd]")
t.check('a bite winds up at least 14 ticks (and so is marked on the ground), and a crouch comes before a dart', r[0] >= 14 and r[0] >= r[1] and r[2] >= 12, r)
t.check('a wolf under a quarter of its health limps slower than the warden walks', r[3] < r[4], r)

# ---------------- a wolf den, as it is met ----------------
# (a den with no other place within 700 px, or the one with the most room about it: a camp's watch beside it shoots
# wolves, and the husks of a ritual clearing fight them; the pack would not be the den's own)
S = t.js("""(() => { const L0 = HC.sites.filter(s => s.kind === 'den' && hDenKind(s) === 'wolf' && !hLandOf(s).c && !hWayQuietReg(s.reg)), room = s => Math.min(...HC.sites.concat(HC.wild || []).filter(o => o !== s).map(o => Math.hypot(o.x - s.x, o.y - s.y))), L = L0.filter(s => room(s) >= 700); L.sort((a, b) => Math.abs(a.lv - 1) - Math.abs(b.lv - 1)); const s = L[0] || L0.sort((a, b) => room(b) - room(a))[0]; return s ? { id: s.id, x: s.x, y: s.y, r: s.r, lv: s.lv, post: hSiteParts(s).post } : null; })()""")
t.check('a wolf den in the country', bool(S), S)
# (how a picture's words are drawn: kept, so what the tag says can be read back)
t.js("(() => { const _t = textC; window.__drawn = []; window.textC = function (c, s, ...a) { if (__drawn.length < 400) __drawn.push(String(s)); return _t(c, s, ...a); }; return 1; })()")
GO = """(([x, y]) => { const u = HU.cmd; u.x = u.px = x; u.y = u.py = y; u.hp = u.maxhp; u.st = 'idle'; u.inv = 0; HWD.reg = hRegAt(x, y).id; TOWN.camX = x; TOWN.camY = y; TOWN.snap = 1; return 1; })"""
px, py = S['post'][0], S['post'][1]
t.js("(%s)([%f, %f])" % (GO, px - 300, py)); t.step(40)
r = t.js("(() => { const V = HSITE.live[%d]; return V ? V.units.filter(u => hAlive(u)).map(u => [u.pk, !!u.calm, u.maxhp]) : null; })()" % S['id'])
t.check('the den comes to life as you come near: its wolves lie calm', bool(r) and len(r) >= 2 and all(x[0] == 'wolf' and x[1] for x in r), r)
N = len(r or [])
# (the den's fight alone: while the checks on it run, no other place near it comes to life, and nothing that wandered up
# stays: a second den's wolves or the dark's hunters off the moors would join in, and these checks are the pack's own)
t.js("""(() => { const D = %d, _st = hSitesTick; window.__sitesTick = _st; window.hSitesTick = function () { const r = _st.apply(this, arguments); for (const id in HSITE.live) if (+id !== D) hSiteDespawn(HC.sites[id]); return r; };
  const V = HSITE.live[D], x = V.sq[0].cx, y = V.sq[0].cy; for (const id in HSITE.live) if (+id !== D) hSiteDespawn(HC.sites[id]);
  for (const o of HU.list) if (o !== HU.cmd && o.team !== 0 && !V.units.includes(o) && Math.hypot(o.x - x, o.y - y) < 1500) o.gone = true; return 1; })()""" % S['id'])
t.js("(%s)([%f, %f])" % (GO, px - 250, py)); t.step(4)   # (well inside the tag's reach, BALANCE_CONFIG.beasts.tag, from the pack's middle: at 300 from its post it lay right on the edge)
t.js("G.bannerQ.length = 0; G.banner = null; __drawn.length = 0; render(1)")   # (no banner up: a tag under one is not drawn)
r = t.js("__drawn.filter(s => /WOLVES|WOLF/.test(s))")
t.check("over the calm den, before it has seen you: no tag is written over it (kept plain: 63-calm.js)", not any('WOLVES' in s or '1 WOLF' in s for s in r), r)
# (the growl, a little nearer: before they wake)
t.js("(%s)([%f, %f])" % (GO, px - 195, py)); t.step(16)
r = t.js("(() => { const V = HSITE.live[%d], q = V.sq[0]; return [q.wb.st, TOWN.pops.some(p => p.text === 'GRRR'), TOWN.feed.slice(0, 4).map(f => f.text)]; })()" % S['id'])
t.check('a growl first, while the pack is still calm: GRRR over the nearest, and a line that says what has seen you', r[0] == 'calm' and r[1] and any(f.startswith('A growl, low: a pack of') for f in r[2]), r)
# (and at night, eyes in the dark)
t.js("G.clock = .9"); t.step(2)
r = t.js("""(() => { const _g = hGlowDot; let n = 0; window.hGlowDot = function (c, x, y, r, rgb, a) { if (rgb === '255,211,90' && r === 4) n++; return _g(c, x, y, r, rgb, a); }; render(1); window.hGlowDot = _g; return [n, +(clamp(1.2 - G.dn * 1.35, 0, .7)).toFixed(2)]; })()""")
t.check('at night their eyes shine in the dark, two by two', r[0] >= 2, r)
t.js("G.clock = .4"); t.step(2)

# ---------------- awake: one at a time, each crouching first ----------------
t.js("(%s)([%f, %f])" % (GO, px - 100, py))
t.js("(() => { HU.cmd.inv = 1e6; return 1; })()")   # (the warden only watches here)
r = t.js("""(() => { const V = HSITE.live[%d], q = V.sq[0], B = BALANCE_CONFIG.beasts; let crouchers = 0, most = 0, seen = null, still = 0, at = null, darts = 0, both = 0;
  let log = [], st0 = q.wb.st; for (let i = 0; i < 900; i++) { tick(); if (q.wb.st !== st0) { st0 = q.wb.st; log.push([i, st0, q.mor | 0, q.n, q.n0, !!(q.cap && hAlive(q.cap)), HU.cmd.hp | 0]); } const U = q.units.filter(hAlive), cr = U.filter(u => u.crouch), run = U.filter(u => u.dart > HU.t && !u.crouch && u.st !== 'rec');
    most = Math.max(most, cr.length); if (run.length > 1) both++; if (cr.length && !seen) { seen = cr[0]; at = [seen.x, seen.y]; }
    if (seen && seen.crouch && at) { if (Math.hypot(seen.x - at[0], seen.y - at[1]) < 1.5) still++; }
    if (seen && !seen.crouch && seen.dart > HU.t && !darts) darts = 1; }
  return { st: q.wb.st, most, still, darts, both, log }; })()""" % S['id'])
t.check('awake, the pack rings you and sends one at a time: never two crouched at once, never two on their way in at once', r['st'] == 'hunt' and r['most'] == 1 and r['both'] == 0, r)
t.check('a wolf crouches, still, for the time of the tell before it darts in', r['still'] >= t.js("BALANCE_CONFIG.beasts.dart.crouch") - 2 and r['darts'] == 1, r)

# ---------------- the leader falls: the pack breaks, and the den is quiet at once ----------------
r = t.js("""(() => { const V = HSITE.live[%d], q = V.sq[0], c = HU.cmd; c.inv = 0; const L = q.cap; if (!L) return null; G.bannerQ.length = 0; G.banner = null; const seen = [], subs = [];
  hHit(c, L, L.hp + 5, { kit: HKIT.sword }); for (let i = 0; i < 70; i++) { tick(); if (G.banner && !seen.includes(G.banner.text)) { seen.push(G.banner.text); subs.push(G.banner.sub || ''); } }
  const run = q.units.filter(u => hAlive(u)); return { lead: !hAlive(L), broke: !!q.broke, st: q.wb.st, running: run.length, allRun: run.every(u => u.flee > 0), cleared: hLandOf(HC.sites[%d]).c > 0,
    ban: seen.concat(G.bannerQ.map(b => b.text)), subs: subs.concat(G.bannerQ.map(b => b.sub || '')), feed: TOWN.feed.slice(0, 6).map(f => f.text), log: TOWN.log.slice(0, 8).map(e => e.text) }; })()""" % (S['id'], S['id']))
t.check('the leader falls: the pack breaks and every wolf left runs', bool(r) and r['lead'] and r['broke'] and r['st'] == 'gone' and r['running'] >= 1 and r['allRun'], r)
t.check("and the den is quiet at once ('THE WOLF DEN IS QUIET'), its last wolves named fleeing into the trees under it", bool(r) and r['cleared'] and 'THE WOLF DEN IS QUIET' in r['ban'] and any(s.startswith('the last') and 'into the trees' in s for s in r['subs']), r)
# (6.1, one event, one message: the banner tells it; the lines of it are in the chronicle, and are not said again down the left)
t.check('the den is told once: by its banner; its lines are in the chronicle, and the news does not repeat them', bool(r) and any('into the trees' in f and f.startswith('The last') for f in r['log']) and any(f.endswith(' is cleared.') for f in r['log']) and not any('into the trees' in f or f.endswith(' is cleared.') for f in r['feed']), r)
# (a runner fades only out of sight: while it is seen, it runs on)
r = t.js("""(() => { const V = HSITE.live[%d], q = V.sq[0], u = q.units.find(hAlive); if (!u) return null; for (let i = 0; i < 1300; i++) { u.onScreen = true; tick(); if (u.gone) break; }
  const seen = !u.gone; for (let i = 0; i < 20; i++) { u.onScreen = false; tick(); } return [seen, !!u.gone]; })()""" % S['id'])
t.check('a runner in sight is never taken away; out of sight, it fades', r == [True, True], r)

# ---------------- a wounded beast limps ----------------
t.js("(() => { if (window.__sitesTick) window.hSitesTick = __sitesTick; return 1; })()")   # (the country as it was)
r = t.js("""(() => { const c = HU.cmd, q = hWildBand('wolf', 1, c.x + 60, c.y, 1, { stalk: 1 }, null), u = q.units[0]; u.calm = 0; u.hp = u.maxhp * .2; u.flee = 300; const x0 = u.x, y0 = u.y; for (let i = 0; i < 60; i++) tick();
  const v = Math.hypot(u.x - x0, u.y - y0) / 60; u.gone = true; return [+v.toFixed(2), c.spd]; })()""")
t.check('a wolf at a fifth of its health, running for its life, goes slower than the warden walks', r[0] < r[1], r)

# ---------------- never let go while hurt or chased; and one left with some alive says so ----------------
S2 = t.js("""(() => { const L = HC.sites.filter(s => s.kind === 'den' && s.id !== %d && !hLandOf(s).c && !hWayQuietReg(s.reg) && hSiteComp(s).length >= 3); const s = L[0]; return s ? { id: s.id, post: hSiteParts(s).post } : null; })()""" % S['id'])
t.check('a second den, of three or more', bool(S2), S2)
if S2:
    qx, qy = S2['post'][0], S2['post'][1]
    t.js("(%s)([%f, %f])" % (GO, qx - 300, qy)); t.step(40)
    r = t.js("""(() => { const V = HSITE.live[%d]; if (!V) return null; const U = V.units.filter(u => hAlive(u) && !u.prey && u !== (V.sq[0] && V.sq[0].cap)); if (U.length < 2) return 'few';
      U[0].hp = 0; hFell(U[0], HU.cmd); U[1].hp -= 6; U[1].hurtT = HU.t; return V.units.filter(u => hAlive(u)).length; })()""" % S2['id'])
    t.js("(%s)([%f, %f])" % (GO, qx - 1400, qy)); t.step(61)
    a = t.js("!!HSITE.live[%d]" % S2['id'])
    t.check('one of its wolves hurt a moment ago: the den is kept, though you are far', a, [r, a])
    t.js("(() => { for (const u of HSITE.live[%d].units) { u.hurtT = -1e6; u.flee = 0; } return 1; })()" % S2['id']); t.step(61)
    r2 = t.js("[!!HSITE.live[%d], TOWN.feed.slice(0, 5).map(f => f.text)]" % S2['id'])
    t.check("once none is hurt or chased it is let go, and says who is left there: 'N wolves are still at the wolf den: it isn't quiet yet'", (not r2[0]) and any(" still at " in f and "isn't quiet yet" in f for f in r2[1]), r2)
    # (and a pack that ran from you, met again and left: 'N wolves fled: the wolf den isn't quiet yet')
    t.js("(%s)([%f, %f])" % (GO, qx - 300, qy)); t.step(40)
    r = t.js("""(() => { const V = HSITE.live[%d]; if (!V) return null; const U = V.units.filter(u => hAlive(u) && !u.prey && u !== (V.sq[0] && V.sq[0].cap)); if (!U.length) return null; U[0].hp = 0; hFell(U[0], HU.cmd);
      for (const u of V.units) if (hAlive(u)) { u.x += 400; u.px = u.x; u.hurtT = -1e6; u.flee = 0; } return V.units.filter(hAlive).length; })()""" % S2['id'])
    t.js("(%s)([%f, %f])" % (GO, qx - 1600, qy)); t.step(61)
    r2 = t.js("[!!HSITE.live[%d], TOWN.feed.slice(0, 5).map(f => f.text)]" % S2['id'])
    t.check("and if they had run off from it: 'N wolves fled: the wolf den isn't quiet yet' (boars, at a wallow: the second den is whatever kind is nearest)", bool(r) and (not r2[0]) and any(f.startswith('%d ' % r) and ' fled: the ' in f and "isn't quiet yet" in f for f in r2[1]), [r, r2])

# ---------------- the scripted fights ----------------
t.js(BOT)
t.js("(() => { window.hSitesTick = () => {}; for (const id in HSITE.live) hSiteDespawn(HC.sites[id]); window.hWildTick = () => {}; for (const p of HC.wild) if (HWILD.live[p.id]) hWildDespawn(p); return 1; })()")   # (an arena: no other place comes to life about the fight, nor an old one with its keepers: a pack runs from those unhurt)
SPOT = """(() => { const ok = (x, y, w) => { for (let dx = -w; dx <= w; dx += 40) for (let dy = -w * .6; dy <= w * .6; dy += 40) if (hFree(x + dx, y + dy, 6, 0)) return false; return true; };
  for (const w of [200, 160, 120]) for (let k = 0; k < 600; k++) for (const d of [1, -1]) for (const y of [300, 420, 200, 520]) { const x = hMid() + d * (hTownHalf() + 400 + k * 9); if (ok(x, y, w)) return [x, y]; } return null; })()"""
sp = t.js(SPOT)
t.check('an open stretch of country to fight on', bool(sp), sp)
# (a pack that has broken: each ran only while somebody was within 130 px of it. Farther off, with its den forgotten, it
# stood about for as long as it was looked at, and "in a fight: no mending" with it)
GONE = """(([x, y, how, sx, sy]) => { const c = HU.cmd, q = hWildBand('wolf', 3, x + sx, y + sy, 1, { stalk: 1 }, null), U = q.units; for (const u of U) u.calm = 0; for (let i = 0; i < 4; i++) tick(); render(1); const saw = U.filter(u => u.onScreen).length;
  if (how === 'broke') hPackBreak(q, U.filter(hAlive)); else { q.wb.st = 'gone'; q.wb.t0 = HQ.t; for (const u of U) u.flee = 200; }
  let was = U.map(u => [u.x, u.y]), stood = 0, all = 0, still = 0, far = 0; c.hp = c.maxhp * .5;
  for (let i = 1; i <= 900 && !all; i++) { tick(); if (i % 2 === 0) render(1); const L = U.filter(u => !u.gone); if (!L.length) { all = i; break; }
    if (Math.min(...L.map(u => hDist(u, c))) > 120) { far++; if (i % 12 === 0 && HWD.danger) still++; }
    if (i % 40 === 0) { for (const u of L) { const k = U.indexOf(u); if (Math.hypot(u.x - was[k][0], u.y - was[k][1]) < 14) stood++; was[k] = [u.x, u.y]; } } }
  for (const u of U) u.gone = true; return { saw, all, stood, still, far }; })"""
# (and a place with water or a cliff at their backs: open ground with a way along it, and none on past it; and not in a
# valley closed all round, which nothing walks into: from there a long way off can be walked to)
BANK = """(() => { const ok = (x, y) => !hFree(x, y, 6, 0), out = []; for (let k = 0; k < 900 && out.length < 3; k++) for (const d of [1, -1]) for (const y of [300, 420, 200, 520, 640]) { const x = hMid() + d * (hTownHalf() + 400 + k * 9); if (out.length > 2 || out.some(p => Math.hypot(p[0] - x, p[1] - y) < 400)) continue;
    let open = 1; for (let i = -40; i <= 90; i += 13) for (const j of [-26, 0, 26]) if (!ok(x + i, y + j)) open = 0; if (!open) continue; let wall = 1; for (let i = 150; i <= 190; i += 8) for (const j of [-60, -30, 0, 30, 60]) if (ok(x + i, y + j)) wall = 0;
    if (wall && [0, 1, 2, 3, 4, 5, 6, 7].some(a => { const P = hPath(x, y, x + Math.cos(a * Math.PI / 4) * 700, y + Math.sin(a * Math.PI / 4) * 700, { light: 1 }); return P && !P.partial; })) out.push([x, y]); } return out; })()"""
SET = """(([x, y, w, fire]) => { for (const u of HU.list) if (u.team !== 0 && u !== HU.cmd) u.gone = true; for (const a of HS.army) if (a.u) a.u.gone = true; HS.gear.w = w; HS.gear.a = 0; HS.gear.sh = 0; HS.fire = fire; HWD.gkey = ''; hCmdGear();
  const c = HU.cmd; c.x = c.px = x; c.y = c.py = y; c.hp = c.maxhp; c.stam = 100; c.st = 'idle'; c.inv = 0; HWD.fall = 0; c.ang = 0; TOWN.snap = 1; for (let i = 0; i < 5; i++) tick(); return c.maxhp; })"""
def fight(n, w, mode, read=.7, seed=None):
    # (careful: it guards what it reads coming, and strikes back at what is open; a wolf on its dart bites through a
    # light blow, so meeting one with a swing only trades blows, and a careful warden does not)
    t.js("FB.react = 15; FB.rash = 0; FB.meet = 0; FB.read = %f" % read)
    # (seed: the fight's luck drawn from a seeded source, so the same fight can be fought again on another DIFFICULTY)
    if seed is not None:
        t.js("(s => { window.__rnd0 = window.__rnd0 || Math.random; let a = s >>> 0; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; return 1; })(%d)" % seed)
    try:
        return fight_on(n, w, mode)
    finally:
        if seed is not None:
            t.js("(() => { if (window.__rnd0) Math.random = window.__rnd0; return 1; })()")
def fight_on(n, w, mode):
    t.js("(%s)(%s)" % (SET, json.dumps([sp[0], sp[1], w, 1 if w == 0 else 2])))
    t.js("(() => { window.__q = hWildBand('wolf', %d, %f, %f, 1, { stalk: 1 }, null); __q.units.forEach(u => u.calm = 0); return 1; })()" % (n, sp[0] + 95, sp[1]))
    home = [sp[0] - 700, sp[1]]
    r = t.js("FB.run(%s, 3600, %s, () => !__q.units.some(u => hAlive(u) && !(u.flee > 0)) || (%s && Math.hypot(HU.cmd.x - %f, HU.cmd.y - %f) < 40))" % (json.dumps(mode), json.dumps(home), 'true' if mode == 'retreat' else 'false', home[0], home[1]))
    r['foes'] = t.js("__q.units.map(u => [u.hp | 0, u.maxhp, u.flee > 0 ? 'ran' : ''])")
    return r
if sp:
    R = [fight(1, 0, 'fight') for i in range(3)]
    t.check('a careful day-1 warden with the club wins a wolf one to one (3 of 3)', all(not x['down'] for x in R), [[x['left'], x['foes']] for x in R])
    R = [fight(3, 0, 'retreat') for i in range(3)]
    t.check('a pack of three, with the club: backing off home, the warden lives (3 of 3)', all(not x['down'] for x in R), [x['left'] for x in R])
    R = [fight(3, 1, 'fight') for i in range(4)]
    m = sum(x['left'] for x in R) / len(R)
    t.check('with the copper sword the careful warden beats the pack (at least 3 of 4), with about half their health left: %.0f%% on the mean' % (m * 100), sum(not x['down'] for x in R) >= 3 and .3 <= m <= .9, [[x['left'], x['foes']] for x in R])
    # (3.6: the same fight on NORMAL, EASY and HARD, ten times each. Fight i has the same seeded luck on every level, so
    #  the levels are set against each other on the same draws (with the luck free, ten fights a level now and then put
    #  HARD above NORMAL by luck alone). The wolves are born to the town's difficulty, so each pack is made after it is set)
    D = {}
    for dk in ('normal', 'easy', 'hard'):
        t.js("HS.diff = '%s'" % dk)
        R2 = [fight(3, 1, 'fight', seed=7919 * (i + 1)) for i in range(10)]
        D[dk] = [sum(x['left'] for x in R2) / len(R2), sum(1 for x in R2 if x['down'])]
    t.js("HS.diff = 'normal'")
    print('   (table F) the pack of 3 with the copper sword, careful, ten fights each (the same ten draws on each level): health left on the mean and falls: %s' % json.dumps({k: [round(v[0], 2), v[1]] for k, v in D.items()}), flush=True)
    t.check('DIFFICULTY changes the pack fight: more health left on EASY than on NORMAL, less on HARD', D['easy'][0] > D['normal'][0] > D['hard'][0], D)
    # (after the fights: they hang on the draws before them)
    R = []
    for how in ('broke', 'let go'):
        t.js("(%s)(%s)" % (SET, json.dumps([sp[0], sp[1], 1, 2]))); R.append([how, t.js("(%s)(%s)" % (GONE, json.dumps([sp[0], sp[1], how, 90, 0])))])
    t.check('a pack that has broken, or has let you go, gets away: none stands about in sight, and all are gone within a quarter of a minute', all(r['saw'] == 3 and 0 < r['all'] <= 900 and r['stood'] == 0 for h, r in R), R)
    t.check("once the last of them is well off, it is no fight any more (mending goes on)", all(r['far'] > 0 and r['still'] == 0 for h, r in R), R)
    # (rock laid by hand all round them but on your side, a narrow bay and a wide one: they stood in a corner of the wide one,
    # or ran to and fro in it, for as long as you looked on)
    R = []
    for half, back in ((56, 112), (96, 112), (112, 160)):
        t.js("""(([x, y, h, w]) => { const S = window.__rock = [], C = HC, put = (i, j) => { const o = hTileOf(x + i, y + j); S.push([o, C.k[o]]); C.k[o] = HK.rock; };
          for (let i = -48; i <= w + 32; i += 16) for (const j of [h, h + 16]) { put(i, j); put(i, -j); } for (let j = -h; j <= h; j += 16) { put(w, j); put(w + 16, j); put(w + 32, j); } return S.length; })(%s)""" % json.dumps([sp[0], sp[1], half, back]))
        t.js("(%s)(%s)" % (SET, json.dumps([sp[0], sp[1], 1, 2]))); R.append([half, back, t.js("(%s)(%s)" % (GONE, json.dumps([sp[0], sp[1], 'broke', 55, 0])))])
        t.js("(() => { for (const [o, k] of __rock.reverse()) HC.k[o] = k; return 1; })()")
    t.check('in a bay of rock, with you at its mouth, they find the way out past you and are gone', all(r['saw'] == 3 and 0 < r['all'] <= 900 for h, w, r in R), [[h, w, r['all'], r['stood']] for h, w, r in R])
    R = []
    for bx, by in t.js(BANK):
        t.js("(%s)(%s)" % (SET, json.dumps([bx, by, 1, 2]))); R.append([[round(bx), round(by)], t.js("(%s)(%s)" % (GONE, json.dumps([bx, by, 'broke', 60, 0])))])
    t.check('with water or a cliff at their backs they run along it, and are gone too', len(R) >= 1 and all(r['saw'] == 3 and 0 < r['all'] <= 900 for h, r in R), R)
t.done()
