# The first night: with the fire lit, wolves come to the edge of the light on the first dark (the event every new town
# meets), the banner says so and the light holds. They come to where whoever stands by the fire can see them, however far
# the fire's level has pushed the land out, on the smallest screen too, and go up and down there with their eyes on the
# fire. They never come into its light: step out to them and they come for you, step back in and they turn away; strike
# one and they run. The plain game, with no banner, has them in the chronicle and on the corner map. And at the hearth E
# held rests you until dawn, the night going by in seconds with everything moving, ended at once by danger or a step.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town
HOLD = """(n) => { pressed.KeyE = true; keys.KeyE = true; tick(); pressed.KeyE = false; for (let i = 1; i < n; i++) tick(); keys.KeyE = false; tick(); render(1); }"""

t = Town()
t.js("HBESTS.t = 1e12; HS.nextRaid = 1e12; HS.pack.wood = 8; HU.cmd.x = hMid() + 12; HU.cmd.y = HPLAN.fire + 14; hNearScan()")
t.pg.evaluate(HOLD, 4); t.step(20)
t.check('the fire is lit from the pack', t.js("HS.fire") == 1, t.js("HS.fire"))
t.js("G.clock = .67; updateSun()")
came = t.until("HS.told.night1 >= 1", 4000, 20)
r = t.js("({told: HS.told.night1, banner: G.banner && G.banner.text, now: G.banner && G.banner.now, wolves: HFH.n1 ? HFH.n1.filter(w => !w.dead).length : 0, dn: +G.dn.toFixed(2), day: HS.day, far: HFH.n1 ? Math.round(Math.min(...HFH.n1.map(w => Math.hypot(w.x - hMid(), w.y - 184)))) : -1})")
t.check('on the first dark wolves come to the edge of the light, and the banner says so at once', came and r['told'] == 1 and r['wolves'] == t.js("BALANCE_CONFIG.night.first.wolves") and r['banner'] == 'WOLVES AT THE EDGE OF THE LIGHT' and r['now'] == 1, r)
t.shot('hearth_night_one.png')
# (the pack keeps to the edge of the light: struck, or at dawn, it goes. Here the dawn comes)
t.js("G.clock = .97; updateSun()")
held = t.until("HS.told.night1 >= 2", 3000, 20)
r = t.js("({told: HS.told.night1, toasts: HUI.toasts.map(q => q.title), alive: HU.list.filter(u => u.night1 && !u.dead && !u.gone).length})")
t.check('at dawn the wolves slink off, the light held, and the word says so and points to the rest', held and r['told'] == 2 and 'THE LIGHT HELD' in r['toasts'], r)

# ---------------- rest until dawn ----------------
t.js("HU.list.forEach(u => { if (u.team !== 0) u.gone = true; }); G.clock = .78; updateSun(); HU.cmd.x = hMid() + 12; HU.cmd.y = HPLAN.fire + 14; HWD.danger = 0; hNearScan()")
lab = t.js("HWD.near && HWD.near.label") or ''
t.check('at night the hearth\'s prompt offers to rest until dawn on a hold', 'rest until dawn' in lab and t.js("HWD.near.hold") > 0, lab)
t.pg.evaluate(HOLD, 60)
r = t.js("[hResting(), hRestMost(), hearthSpeed(), +G.clock.toFixed(2), HS.day]")
t.check('held, you rest: the game runs many ticks a frame and the clock turns with it', r[0] and r[1] == t.js("BALANCE_CONFIG.night.rest.most") and r[2] == t.js("BALANCE_CONFIG.night.rest.k"), r)
t.shot('hearth_night_rest.png')
# (frames, as the game runs them: each frame of rest is many ticks)
frames = t.pg.evaluate("(most) => { let f = 0; while (hResting() && f < most) { for (let i = 0; i < hearthSpeed(); i++) tick(); f++; } return f; }", 600)
ended = frames < 600
r = t.js("[hResting(), +G.clock.toFixed(2), +G.dn.toFixed(2), HS.day, hearthSpeed()]")
t.check('the rest ends at dawn, a day on, the game back at its pace', ended and not r[0] and r[2] >= .3 and r[3] >= 2 and r[4] == 1, r)
# a step ends it early
t.js("G.clock = .8; updateSun(); hNearScan()"); t.pg.evaluate(HOLD, 60)
t.check('(resting again)', t.js("hResting()"), t.js("[hResting(), HWD.near && HWD.near.label]"))
t.js("keys.KeyD = true"); t.step(3); t.js("keys.KeyD = false"); t.step(2)
t.check('a step ends the rest at once', not t.js("hResting()"), t.js("[hResting(), +G.clock.toFixed(2)]"))
# danger ends it
t.js("hNearScan()"); t.pg.evaluate(HOLD, 60)
t.js("(() => { const P = []; hWildBand('wolf', 2, hMid() + 90, 190, 2, { st: 'hunt', wake: 400, leash: 900 }, P); for (const w of P) w.calm = 0; })()"); t.step(40)
t.check('a foe within the light ends the rest', not t.js("hResting()"), t.js("[hResting(), HWD.danger]"))

# ---------------- the same night in the plain game (no banner, no task), at each level the fire can have by then ----------------
bad, errs = t.bad, t.errs; t.b.close(); t.pw.stop()
SET = """(f) => { HBESTS.t = 1e12; HS.nextRaid = 1e12; HS.come = 1e12; HSITE.ambT = 1e15; window.hWildTick = () => {}; window.hWayTick = () => {}; window.hSitesTick = () => {};
  HS.fire = f; HS.fuel = 1; HS.stock.wood = 60; HS.told.night1 = 0; HU.list.forEach(u => { if (u.team !== 0) u.gone = true; }); const c = HU.cmd; c.x = c.px = hMid() - 14; c.y = c.py = 180; c.hp = c.maxhp; c.mx = null; G.clock = Math.floor(G.clock) + .67; updateSun(); return [hTownHalf(), HS.told.night1]; }"""
PACK = "((HFH.n1 || []).filter(w => !w.dead && !w.gone))"
# (watched for n ticks: how near the fire they were and how far along the street, whether danger was called, how long they
# stood still, how much of that with their eyes on the fire, and the warden's health)
WATCH = """(n) => { const c = HU.cmd, r = { near: 1e9, far: 0, danger: 0, still: 0, look: 0 }; for (let i = 0; i < n; i++) { tick(); for (const w of HFH.n1 || []) { if (w.dead || w.gone) continue; const d = Math.abs(w.x - hMid()); r.near = Math.min(r.near, Math.round(Math.hypot(w.x - hMid(), w.y - 176))); r.far = Math.max(r.far, Math.round(d)); if (Math.hypot(w.x - w.px, w.y - w.py) < .02) { r.still++; if (w.face === Math.sign(hMid() - w.x)) r.look++; } } if (HWD.danger) r.danger = 1; } render(1); r.hp = [Math.round(c.hp), c.maxhp]; r.n = """ + PACK + """.length; r.told = HS.told.night1; return r; }"""
for f in (1, 2, 3):
    t = Town(quests=False); half = t.pg.evaluate(SET, f)[0]
    came = t.until("HS.told.night1 >= 1", 600, 10); t.pg.evaluate(WATCH, 1100); r = t.pg.evaluate(WATCH, 2600); N = t.js("BALANCE_CONFIG.night.first")
    t.check('the fire at level %d, the land %d px to each side: from the fire both are in view on every screen, and stay at the edge of its light' % (f, half), came and r['n'] == N['wolves'] and r['far'] <= 240, r)
    t.check('... no nearer than the light while nobody goes out to them, with a step in now and then; nobody is bitten, and the rest until dawn is not barred', 100 <= r['near'] <= 190 and r['hp'][0] == r['hp'][1] and not r['danger'] and r['told'] == 1, r)
    t.check('... and as they stand they look at the fire', r['still'] > 400 and r['look'] > r['still'] * .9, [r['still'], r['look']])
    if f == 2:
        r = t.js("({ log: TOWN.log.filter(e => /edge of the light/.test(e.text)).map(e => e.text), w: hTroubleAt(), mini: TOWN.miniM.map(q => q[2]), banner: G.banner && G.banner.text })")
        t.check('the chronicle says they are there, and the corner map marks them; nothing is written over the world', len(r['log']) == 1 and bool(r['w']) and 'WOLVES' in r['w']['t'] and r['w']['t'] in r['mini'] and not r['banner'], r)
        t.shot('hearth_night_edge.png')
        # (the firelight, as it is drawn: 84 + 24 a level from the fire. At its rim nearest to them, then a step out of it, then back in)
        STANDS = """([k, n]) => { const c = HU.cmd, P = """ + PACK + """, w = P[0], s = Math.sign(w.x - hMid()), R = 84 + 24 * HS.fire; if (k === 'rim') { c.x = c.px = hMid() + s * (R - 9); c.y = c.py = 176; } else if (k === 'out') { c.x = c.px = w.x; c.y = c.py = w.y + 46; } else { c.x = c.px = hMid() + s * 40; c.y = c.py = 176; }
          c.hp = c.maxhp; let near = 1e9, hot = 0, last = 0, run = 0, mor = 1e9; for (let i = 0; i < n; i++) { tick(); const o = P.some(u => !u.calm); if (o) { hot++; last = i; } if (P.some(u => u.flee > 0)) run++; for (const u of P) { near = Math.min(near, Math.round(Math.hypot(u.x - c.x, u.y - c.y))); mor = Math.min(mor, Math.round(u.mor)); } } return { run, mor, st: w.sq.wb.st, calm: P.map(u => u.calm), danger: HWD.danger, hp: [Math.round(c.hp), c.maxhp], near, hot, last, d: P.map(u => Math.round(Math.hypot(u.x - hMid(), u.y - 160))) }; }"""
        r = t.pg.evaluate(STANDS, ['rim', 1500])
        t.check('at the very rim of the firelight, a few steps from them, they let you be', r['near'] < 90 and not r['hot'] and r['hp'][0] == r['hp'][1] and not r['danger'], r)
        # (at rest they are in no fight: with their nerve reckoned as in one, a warden standing by for a while had them running before they were ever struck)
        t.check('... and however long you stand there, none of them loses heart or runs: nobody has touched them', not r['run'] and r['mor'] >= t.js("HFH.n1[0].nerve"), r)
        r = t.pg.evaluate(STANDS, ['out', 70])
        t.check('gone out to in the dark, they come for you', r['st'] == 'hunt' and r['calm'] == [0, 0] and r['danger'] == 1, r)
        r = t.pg.evaluate(STANDS, ['in', 900])
        t.check('back in the light they turn away from you at once, and go up and down at its edge again', r['st'] == 'calm' and r['last'] < 40 and r['hp'][0] == r['hp'][1] and not r['danger'] and min(r['d']) > 130, r)
        r = t.pg.evaluate(STANDS, ['out', 70])
        t.check('(out to them once more)', r['st'] == 'hunt', r)
        r = t.js("""(() => { const c = HU.cmd, w = """ + PACK + """[0]; hHit(c, w, 4, { kit: HKIT.sword }); const hp = Math.round(w.hp); for (let i = 0; i < 40; i++) tick(); const P = HU.list.filter(u => u.night1); return { hp, st: w.sq.wb.st, flee: P.map(u => u.flee > 0 || !!u.gone), told: HS.told.night1, log: TOWN.log.filter(e => /light held/i.test(e.text)).length, w: hTroubleAt() }; })()""")
        t.check('one of them struck, and not killed: both run, the light held, the chronicle says so and the corner map lets it go', r['hp'] > 0 and r['st'] == 'gone' and all(r['flee']) and r['told'] == 2 and r['log'] == 1 and not r['w'], r)
    bad += t.bad; errs += t.errs; t.b.close(); t.pw.stop()
# the howl is heard in the town: whoever is still out on the way home goes at a run, and at a walk on any other night
t = Town(quests=False); t.pg.evaluate(SET, 2)
PACE = """(told) => { HS.told.night1 = told; HFH.n1 = null; const m = hMid(); HS.lots.f1 = { k: 'house', lv: 1, hp: 1e4, seed: 3, x: m - 200, y: 150 }; HS.folk.length = 0; const f = hFolkNew('Ada', 1, null); f.x = f.px = m + 40; f.y = f.py = 188; f.st = 'idle'; f.home = 'f1'; HS.folk.push(f);
  for (let i = 0; i < 40; i++) tick(); const x = f.x, y = f.y, n = 120; for (let i = 0; i < n; i++) tick(); return [HS.told.night1, f.st, +(Math.hypot(f.x - x, f.y - y) / n).toFixed(2)]; }"""
run, walk = t.pg.evaluate(PACE, 0), t.pg.evaluate(PACE, 2)
t.check('the howl is heard: whoever is still out runs for home; another night they walk', run[0] == 1 and walk[0] == 2 and run[1] == walk[1] == 'home' and run[2] > walk[2] * 1.5, [run, walk])
bad += t.bad; errs += t.errs; t.b.close(); t.pw.stop()
# a gate across the road: they stay outside it
t = Town(quests=False); t.pg.evaluate(SET, 2); t.js("(() => { for (const s of ['w', 'e']) Object.assign(HS.gate[s], { lv: 1, hp: HGATE[1].hp, down: 0, up: 0 }); if (typeof hBlocksBuild === 'function') hBlocksBuild(); return 0; })()")
came = t.until("HS.told.night1 >= 1", 600, 10); t.pg.evaluate(WATCH, 1100); r = t.js("({ in: " + PACK + ".map(w => Math.round(Math.abs(w.x - hMid()) - hTownHalf())), n: " + PACK + ".length })")
t.check('with a gate across the road they come up to it, and stay outside', came and r['n'] == 2 and all(0 < d < 110 for d in r['in']), r)
t.bad += bad; t.errs += errs
t.done()
