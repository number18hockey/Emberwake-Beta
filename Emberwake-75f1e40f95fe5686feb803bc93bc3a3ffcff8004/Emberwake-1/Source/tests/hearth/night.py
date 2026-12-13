# The first night: with the fire lit, wolves come to the edge of the light on the first dark (the event every new town
# meets), the banner says so and the light holds; and at the hearth E held rests you until dawn, the night going by in
# seconds with everything moving, ended at once by danger or a step.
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
t.check('on the first dark wolves come to the edge of the light, and the banner says so at once', came and r['told'] == 1 and r['wolves'] == t.js("BALANCE_CONFIG.night.first.wolves") and r['banner'] == 'EYES AT THE EDGE OF THE LIGHT' and r['now'] == 1, r)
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
t.done()
