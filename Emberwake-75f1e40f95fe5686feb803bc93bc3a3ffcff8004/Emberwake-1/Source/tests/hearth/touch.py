# The Hearth under a finger, on a phone held on its side and then upright. From above there is no stick and no round
# button, only MENU: a tap chooses a plot, + and - bring the plan closer, STREET goes down to it. In the street the
# squads, ORDERS and TOWN stand clear of the pills and of both thumbs. ORDERS opens the orders in the middle of the
# screen: a tap gives one, a tap on a squad's badge first gives it to that squad alone, a tap anywhere else puts them away.
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

SHOWN = "[...mobileControls.querySelectorAll('#movePad, .touchButton, .touchPill')].filter(e => e.getBoundingClientRect().width > 0).map(e => e.id)"
STICK = {'movePad', 'mobileJump', 'mobileDash', 'mobileUse', 'attackHeavy', 'attackLight'}
CLEAR = "HITS.filter(h => h.tag === 'btn:ORDERS' || h.tag === 'btn:TOWN').map(h => [h.tag, touchClear(h.x, h.y, h.w, h.h), h.w, h.h])"
STATE = "({ view: TOWN.view, wheel: HARMY.wheel ? (HARMY.wheel.tap ? 'tap' : 'key') : '', orders: HS.sq.map(q => q.o), sel: HARMY.sel })"

t = Town((844, 390), phone=True)
t.check('the page knows it is under a finger', t.js("mobileDevice") is True)

# ---- from above
t.look()
t.check('from above: no stick, no round buttons, only MENU', t.js(SHOWN) == ['mobileMenu'], t.js(SHOWN))
at = t.js("(() => { const r = cv.getBoundingClientRect(), q = r.width / cv.width; return [Math.round(r.left + (hMid() - TOWN.vl) * TOWN.z * q), Math.round(r.top + (HPLAN.fire - 8 - TOWN.vt) * TOWN.z * q)]; })()")
t.pg.touchscreen.tap(at[0], at[1]); t.look()
t.check('a tap on the cold hearth chooses it', t.js("TOWN.sel") == '0p', t.js("TOWN.sel"))
t.js("TOWN.sel = null"); t.look()
z0 = t.js("hPlanZoom()")
t.check('+ brings the plan closer', t.tap('+') and t.js("hPlanZoom()") == z0 + 1, [z0, t.js("hPlanZoom()")])
t.check('- takes it back', t.tap('-') and t.js("hPlanZoom()") == z0, t.js("hPlanZoom()"))
t.grow(); t.js("(() => { for (const a of HS.army) a.tr = 0; })()"); t.step(20)
t.shot('hearth_touch_plan.png')

# ---- down in the street
t.check('STREET goes down to it', t.tap('STREET') and t.js("TOWN.view") == 'walk', t.js("TOWN.view"))
t.step(260); t.look()
t.check('in the street the stick and the buttons are back', STICK <= set(t.js(SHOWN)), t.js(SHOWN))
r = t.js(CLEAR)
t.check('ORDERS and TOWN stand clear of every touch control', len(r) == 2 and all(q[1] for q in r), r)
t.check('and are big enough for a finger', all(q[2] >= 40 and q[3] >= 18 for q in r), r)
t.shot('hearth_touch_street.png')

# the orders
t.check('ORDERS opens the orders', t.tap('ORDERS') and t.js(STATE)['wheel'] == 'tap', t.js(STATE))
t.step(8); t.look()
r = t.js(SHOWN)
t.check('while they are open the stick and the round buttons step aside, and the street slows', not (STICK & set(r)) and 'mobileMenu' in r and t.js("G.slowT > 0"), r)
r = t.js("HITS.filter(h => h.tag && h.tag.startsWith('btn:order ')).map(h => [h.tag, h.x >= 0 && h.x + h.w <= VS.uw + 1 && h.y >= 0 && h.y + h.h <= VS.uh, h.h])")
t.check('six orders, all of them on the screen and tall enough', len(r) == 6 and all(q[1] and q[2] >= 20 for q in r), r)
t.shot('hearth_touch_orders.png')
t.check('a tap on FOLLOW ME gives it', t.tap('order follow') and t.js(STATE) == {'view': 'walk', 'wheel': '', 'orders': ['follow', 'post', 'post'], 'sel': 7}, t.js(STATE))
t.step(3); t.look()
t.check('and the stick is back', STICK <= set(t.js(SHOWN)), t.js(SHOWN))
t.tap('ORDERS'); t.pg.touchscreen.tap(422, 372); t.look()
t.check('a tap anywhere else puts them away, and orders nothing', t.js(STATE) == {'view': 'walk', 'wheel': '', 'orders': ['follow', 'post', 'post'], 'sel': 7}, t.js(STATE))
t.check('nor does that tap swing a fist', t.js("!mouse.l && !G.p.atk"), t.js("[mouse.l, !!G.p.atk]"))

# one squad alone
t.js("(() => { for (const a of HS.army) if (a.c === 'bow') a.sq = 1; })()"); t.step(30)
t.tap('ORDERS')
t.check('with two squads, each has its badge in the middle', t.tap('orders squad II') and t.js(STATE)['sel'] == 2 and t.js(STATE)['wheel'] == 'tap', t.js(STATE))
t.check('HOLD HERE then goes to that squad alone, where you stand', t.tap('order hold') and t.js("[HS.sq[0].o, HS.sq[1].o, Math.abs(HS.sq[1].x - G.p.x - 3) < 2]") == ['follow', 'hold', True], t.js("[HS.sq[0].o, HS.sq[1].o, HS.sq[1].x, G.p.x]"))

# strike that one: nobody near, then somebody
t.js("HARMY.sel = 7"); t.tap('ORDERS')
t.check('with no enemy near, STRIKE THAT ONE marks nobody', t.tap('order focus') and t.js("[!!HARMY.wheel, HARMY.sq.some(q => q.mark)]") == [False, False], t.js("[!!HARMY.wheel, HARMY.sq.map(q => !!q.mark)]"))
t.js("(() => { const tx = Math.floor((G.p.x + 120) / T); G.spawnT = 1e9; const e = spawnMob('husk', tx, groundAt(tx) - 3); if (e) e.hTest = 1; })()"); t.step(4)
t.tap('ORDERS')
t.check('with one near, it marks that one', t.tap('order focus') and t.js("HARMY.sq.filter(q => q.mark && q.mark.hTest).length") >= 1, t.js("HARMY.sq.map(q => !!q.mark)"))
t.js("(() => { for (const e of G.enemies) if (e.hTest) { e.dead = true; e.gone = true; } G.enemies = G.enemies.filter(e => !e.hTest); })()"); t.step(4)

t.check('TOWN goes back above', t.tap('TOWN') and t.js("TOWN.view") == 'over', t.js("TOWN.view"))
t.check('where only MENU is', t.js(SHOWN) == ['mobileMenu'], t.js(SHOWN))

# ---- the same phone held upright
t.pg.set_viewport_size({'width': 390, 'height': 844}); t.pg.wait_for_timeout(300); t.step(3); t.look()
r = t.js("[VS.H > VS.W, VS.W / TOWN.z, VS.H / TOWN.z > HPLAN.bot - HPLAN.top, hPlanZoom()]")
t.check('upright, the plan is a band across the middle that shows the street, not two doors of it', r[0] and r[1] >= 300 and r[2], r)
t.shot('hearth_touch_upright_plan.png')
t.check('STREET', t.tap('STREET') and t.js("TOWN.view") == 'walk')
t.step(120); t.look()
r = t.js(CLEAR)
t.check('upright too, ORDERS and TOWN are clear of the controls', len(r) == 2 and all(q[1] for q in r), r)
r = t.js("(() => { const w = hStripW(), n = [0, 1, 2].filter(i => HS.army.some(a => a.sq === i)).length; const b = HITS.find(h => h.tag === 'btn:ORDERS'); return [touchClear(b.x, b.y - 2 - n * 13, w, n * 13), b.x + w <= VS.uw]; })()")
t.check('and so are the squads above them', r == [True, True], r)
t.tap('ORDERS'); t.step(8); t.look()
r = t.js("HITS.filter(h => h.tag && h.tag.startsWith('btn:order ')).map(h => [h.tag, h.x >= 0 && h.x + h.w <= VS.uw + 1])")
t.check('the six orders still fit a narrow screen', len(r) == 6 and all(q[1] for q in r), r)
t.shot('hearth_touch_upright_orders.png')
t.check('and FALL BACK is given', t.tap('order back') and t.js("HS.sq.map(q => q.o)") == ['back', 'back', 'post'], t.js("HS.sq.map(q => q.o)"))
t.done()
