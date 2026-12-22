# The Hearth under a finger, on a phone held on its side and then upright. The stick walks you every way; the round
# buttons say what they do here (ROLL, RUN, GUARD, STRIKE, USE); POT is there only while you carry one; STONE throws a
# stone (3.2); the HUD stands
# clear of the pills; the war table and the view from above put the stick away; and upright it all still fits.
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

SHOWN = "[...mobileControls.querySelectorAll('#movePad, .touchButton, .touchPill')].filter(e => e.getBoundingClientRect().width > 0).map(e => e.id)"
WORDS = "['mobileJump', 'mobileDash', 'attackHeavy', 'attackLight', 'mobileUse', 'mobilePack', 'mobilePact'].map(id => document.getElementById(id).textContent)"
STICK = {'movePad', 'mobileJump', 'mobileDash', 'mobileUse', 'attackHeavy', 'attackLight'}

t = Town((844, 390), phone=True)
t.check('the page knows it is under a finger', t.js("mobileDevice") is True)
t.grow(); t.step(120); t.look()
sh = t.js(SHOWN)
t.check('on foot the stick and the round buttons are there, with HEAL and MENU', STICK <= set(sh) and 'mobileHeal' in sh and 'mobileMenu' in sh, sh)
t.check('the buttons say what they do in the Hearth', t.js(WORDS) == ['ROLL', 'RUN', 'GUARD', 'STRIKE', 'USE', 'POT', 'STONE'], t.js(WORDS))
t.check('STONE is there on foot, always', 'mobilePact' in sh, sh)
t.check('POT is not shown while you carry no fire pot', 'mobilePack' not in sh, sh)
t.js("HS.gear.pots = 2"); t.look()
t.check('and is, once you do', 'mobilePack' in t.js(SHOWN), t.js(SHOWN))
c = t.js("(() => { const r = cv.getBoundingClientRect(), k = r.width / cv.width * VS.ui, out = []; for (const h of HITS) if (h.tag && /^btn:squad/.test(h.tag)) out.push([h.tag, touchClear(h.x, h.y, h.w, h.h)]); return out; })()")
t.check('the squads\' rows stand clear of every touch control', len(c) >= 3 and all(q[1] for q in c), c)
t.shot('hearth_touch_foot.png')

# CLOSE on a panel, and MENU straight after it: the menu opens (a second Escape in that moment is dropped only on a keyboard)
AT = "id => { const r = document.getElementById(id).getBoundingClientRect(); return r.width ? [r.left + r.width / 2, r.top + r.height / 2] : null; }"
t.js("hLedger('build'); 0"); t.look(); a = t.pg.evaluate(AT, 'mobileClose'); t.pg.touchscreen.tap(*a); t.look(); was = t.js("UI.open || ''")
b = t.pg.evaluate(AT, 'mobileMenu'); t.pg.touchscreen.tap(*b); t.look(); now = t.js("UI.open || ''")
t.check('CLOSE, and MENU at once after it: the book shuts, and the menu opens', was == '' and now == 'pause', [was, now])
t.js("closeUI(); 0"); t.look()

# a finger on the town itself: it points at nothing until it comes down, so what it is on is asked at the touch, never
# taken from where the last one was
ON = """want => { const q = cv.getBoundingClientRect(), s = q.width / cv.width, out = []; for (const k in HS.lots) { const r = hLotRect(k), x = q.left + (r[0] + r[2] / 2 - TOWN.vl) * TOWN.z * s, y = q.top + (r[1] + r[3] * .6 - TOWN.vt) * TOWN.z * s; if (x < 8 || y < 8 || x > innerWidth - 8 || y > innerHeight - 8 || k === want) continue;
  const h = HITS[hitFind((x - q.left) / s / VS.ui, (y - q.top) / s / VS.ui)]; if (document.elementFromPoint(x, y) === cv && h && h.fn === hWorldClick) out.push([k, x, y]); } return out; }"""
t.js("mouse.x = mouse.y = -999; TOWN.sel = null"); t.look()
a = t.pg.evaluate(ON, '')[0]; t.pg.touchscreen.tap(a[1], a[2]); r = [t.js("TOWN.sel")]; t.look()
b = t.pg.evaluate(ON, a[0]); b = b and b[0]
if b: t.pg.touchscreen.tap(b[1], b[2]); r.append(t.js("TOWN.sel")); t.look()
t.check('the first touch on a building opens its card, and a touch on another then opens that one\'s', r == [a[0], b and b[0]], [a, b, r])
g = t.js("""(() => { const q = cv.getBoundingClientRect(), s = q.width / cv.width; for (let y = innerHeight * .8; y > 60; y -= 14) for (let x = innerWidth * .3; x < innerWidth * .7; x += 14) { const ux = (x - q.left) / s / VS.ui, uy = (y - q.top) / s / VS.ui, h = HITS[hitFind(ux, uy)]; if (document.elementFromPoint(x, y) === cv && h && h.fn === hWorldClick && !hJobPlanAt(TOWN.vl + ux * VS.ui / TOWN.z, TOWN.vt + uy * VS.ui / TOWN.z)) return [x, y]; } })()""")
t.pg.touchscreen.tap(*g); r = t.js("TOWN.sel"); t.look()
t.check('and one on the open ground puts the card away', r is None, [g, r])
AT = "([x, y]) => { const q = cv.getBoundingClientRect(), s = q.width / cv.width; return [q.left + (x - TOWN.vl) * TOWN.z * s, q.top + (y - TOWN.vt) * TOWN.z * s]; }"
p = t.js("(() => { const u = HU.cmd; let at = null; for (const dy of [44, 36, 52, 28]) for (const dx of [0, 24, -24, 40, -40]) if (!at && hFree(u.x + dx, u.y + dy, 5, 0) === 0 && hypot(dx, dy) < 56 && !hJobPlanAt(u.x + dx, u.y + dy - 10)) at = [u.x + dx, u.y + dy]; const f = HS.folk.find(f => !f.out && !f.in) || HS.folk[0]; f.out = f.in = 0; f.x = f.px = at[0]; f.y = f.py = at[1]; window.__f = f; window.__talk = 0; const _t = hFolkTalk; hFolkTalk = function (q) { if (q === f) __talk++; return _t(q); }; return [f.x, f.y]; })()"); t.look()
x, y = t.pg.evaluate(AT, [p[0] + 5, p[1] - 14]); t.pg.touchscreen.tap(x, y); r = t.js("__talk")
t.check('a touch on (or a hair beside) one of your own, close by, is a word with them', r == 1, [p, [x, y], r])
t.look()

# the stick: every way, not only left and right
x0 = t.js("[HU.cmd.x, HU.cmd.y]")
t.js("stickPointer = 99; TSTICK[0] = .7; TSTICK[1] = .7"); t.step(60); t.js("stickPointer = null; TSTICK[0] = TSTICK[1] = 0"); t.step(5)
x1 = t.js("[HU.cmd.x, HU.cmd.y]")
t.check('the stick walks you where it is pushed: down and to the right at once', x1[0] > x0[0] + 20 and x1[1] > x0[1] + 20, [x0, x1])

# STRIKE
box = t.pg.locator('#attackLight').bounding_box()
t.pg.touchscreen.tap(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2); t.step(3)
t.check('STRIKE swings your blade', t.js("HU.cmd.st") != 'idle' or t.js("HU.cmd.cd") > 0, t.js("[HU.cmd.st, HU.cmd.cd]"))
t.step(60)

# STONE: a stone at the nearest foe in front of you (no mouse to say which: 72-breath.js)
t.js("(() => { const c = HU.cmd; c.st = 'idle'; const u = hRaider('archer', c.x + 110, c.y + 4, 9, 0, 1, 0, {}); u.calm = 0; u.brain = () => {}; window.__f = u; return 1; })()"); t.step(2)
box = t.pg.locator('#mobilePact').bounding_box()
t.pg.touchscreen.tap(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2); t.step(2)
r = t.js("[HU.projs.filter(p => p.k === 'stone' && p.from === HU.cmd).length, hStoneCd() > 0, Math.round(hDist(__f, HU.cmd))]")
t.check('a touch on STONE throws one at the foe, out of reach of a blade', r[0] == 1 and r[1], r)
t.js("(() => { __f.gone = true; return 1; })()"); t.step(40)

# a squad's row opens the orders in the middle of the screen
t.check('a touch on a squad\'s row opens the orders', t.tap('squad I') and t.js("!!HARMY.wheel && !!HARMY.wheel.tap"), t.js("HARMY.wheel && [HARMY.wheel.tap, HARMY.sel]"))
t.shot('hearth_touch_orders.png')
tg = [q[0] for q in t.tags() if q[0].startswith('btn:order ')]
t.check('each order is a button big enough to touch, and one touch gives it', len(tg) >= 6 and t.tap('order follow') and t.js("HARMY.q[0].ord") == 'follow' and not t.js("!!HARMY.wheel"), [tg, t.js("HARMY.q.map(q => q.ord).join()")])

# the war table
t.check('WAR TABLE opens the board, and the stick and buttons step aside for it', t.tap('WAR TABLE') and t.js("UI.open") == 'wartable' and not (STICK & set(t.js(SHOWN))), [t.js("UI.open"), t.js(SHOWN)])
t.js("(() => { for (const R of HC.regs) HS.seen[R.id] = 1; const s = HC.sites.filter(q => q.kind === 'camp')[0]; HWT.sel = { site: s.id, reg: s.reg }; HWT.sq = 1; })()"); t.look()
tg = [q[0] for q in t.tags()]
t.check('a place chosen there shows what could be done, who could go, and SEND', 'btn:RAID' in tg and 'btn:SEND THEM' in tg and any(q.startswith('btn:I ') for q in tg), tg)
t.shot('hearth_touch_table.png')
box = t.pg.locator('#mobileClose').bounding_box()
t.pg.touchscreen.tap(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2); t.step(3); t.look()
t.check('CLOSE puts it away', t.js("UI.open") in (None, '') and STICK <= set(t.js(SHOWN)), [t.js("UI.open"), t.js(SHOWN)])

# the view from above
t.check('COMMAND looks down on the field: only MENU is left of the touch controls', t.tap('COMMAND') and t.js("TOWN.cmdv") is True and t.js(SHOWN) == ['mobileMenu'], [t.js("TOWN.cmdv"), t.js(SHOWN)])
t.shot('hearth_touch_above.png')
t.check('ON FOOT comes back down', t.tap('ON FOOT') and t.js("TOWN.cmdv") is False and STICK <= set(t.js(SHOWN)), [t.js("TOWN.cmdv"), t.js(SHOWN)])
t.done()

# ---- upright
t = Town((390, 844), phone=True)
t.grow(); t.step(120); t.look()
sh = t.js(SHOWN)
t.check('upright: the stick and the buttons are there', STICK <= set(sh), sh)
c = t.js("(() => { const out = []; for (const h of HITS) if (h.tag && /^btn:(squad|COMMAND|LEDGER|WAR TABLE)/.test(h.tag)) out.push([h.tag, h.x >= 0 && h.x + h.w <= VS.uw + .5, touchClear(h.x, h.y, h.w, h.h)]); return out; })()")
t.check('upright: the squads and the three ways to see more are on the screen and clear of the thumbs', len(c) >= 6 and all(q[1] and q[2] for q in c), c)
t.shot('hearth_touch_upright.png')
t.tap('WAR TABLE'); t.js("(() => { for (const R of HC.regs) HS.seen[R.id] = 1; const s = HC.sites.filter(q => q.kind === 'camp')[0]; HWT.sel = { site: s.id, reg: s.reg }; HWT.sq = 1; })()"); t.look()
tg = [q for q in t.tags() if q[0] in ('btn:RAID', 'btn:SEND THEM', 'btn:board')]
w = t.js("innerWidth")
t.check('upright: the war table stands under its board, all of it on the screen', len(tg) == 3 and all(0 < q[1] < w for q in tg), [tg, w])
t.shot('hearth_touch_upright_table.png')
t.done()
