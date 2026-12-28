# The settings (7.4): every switch the hearth game shows does something, and says what. Reached by clicks alone: SETTINGS
# on the title, and the pause menu's SETTINGS in a town. The old side-view game's own switches (ATTACK NAMES, CONTROLS,
# CRAFTING) are kept for it and not shown here. And 7.5: a reload keeps the warden's health.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town, ON_TITLE, load_again

t = Town(size=(1280, 720))
K = t.js("BALANCE_CONFIG.settings")
t.check('the numbers are on the balance sheet', K['master'] > 0 and 0 < K['volStep'] < 1 and K['ui']['large'] < K['ui']['normal'] == 1 < K['ui']['small'] and len(K['least']) == 2, K)

def names():
    t.js("render(1); render(1)")
    return [q[0][4:].split(':')[0] for q in t.tags() if q[0].startswith('btn:')]
def at(name):
    t.js("render(1); render(1)")
    return [q for q in t.tags() if q[0][4:].split(':')[0] == name][-1]
def press(name):
    q = at(name); t.click(q[1], q[2]); return q
def state(name):
    t.js("render(1); render(1)")
    return [q[0][4:] for q in t.tags() if q[0][4:].split(':')[0] == name][-1]

# ---------------- in the town: the pause menu's SETTINGS ----------------
WAIT = t.js("BALANCE_CONFIG.hold.esc") + 150   # (ms: well after the grace for a stray Escape)
def pause():
    t.pg.wait_for_timeout(WAIT); t.key('Escape'); t.js("render(1); render(1)")
    if 'SOUND' not in names(): press('SETTINGS')
def resume():
    press('RESUME'); t.js("closeUI(); render(1); render(1)")
t.key('Escape'); t.js("render(1); render(1)")
t.check('Escape opens the pause menu', t.js("UI.open") == 'pause', t.js("UI.open"))
press('SETTINGS')
rows = names()
WANT = ['SOUND', 'VOLUME', 'DIFFICULTY', 'TOWN MARKS', 'TEXT AND UI SIZE', 'EFFECTS', 'SCREEN MOTION', 'FPS MODE']
t.check('the hearth game shows its eight switches', all(w in rows for w in WANT), rows)
t.check('and none of the old game\'s own: no CONTROLS, CRAFTING or ATTACK NAMES', not any(w in rows for w in ('CONTROLS', 'CRAFTING', 'ATTACK NAMES')), rows)
# a switch says what it does when the pointer is on it, but for three that show it as they are pressed: those say nothing
SHOWN, hints = ('SOUND', 'VOLUME', 'TEXT AND UI SIZE'), {}
for w in WANT:
    q = at(w); t.pg.mouse.move(q[1], q[2]); t.js("KIT.why = ''; render(1); render(1)"); hints[w] = t.js("KIT.why")
t.check('every switch says what it does under the pointer, but the three that show it themselves', all((len(hints[w] or '') > 12) == (w not in SHOWN) for w in WANT), hints)

# (what the cog by the map holds, QUEST POPUPS among them, is found from here too: one button, and it says what is there)
q = at('VIEW AND POPUPS') if 'VIEW AND POPUPS' in rows else None
if q:
    t.pg.mouse.move(q[1], q[2]); t.js("KIT.why = ''; render(1); render(1)")
why = t.js("KIT.why") if q else ''
if q:
    press('VIEW AND POPUPS')
t.js("render(1); render(1)"); cog = [q[0] for q in t.tags()]
t.check('the menu leads to the cog\'s board as well: point of view, the map, QUEST POPUPS', 'quest popups' in why and t.js("UI.open") == 'hset' and 'btn:set quest popups' in cog and 'btn:set point of view' in cog, [rows, why, t.js("UI.open")])
t.js("closeUI(); 0"); pause()

# SOUND and VOLUME
m0 = t.js("muted"); press('SOUND'); m1 = t.js("muted"); press('SOUND')
t.check('SOUND turns every sound off and on', m0 is False and m1 is True and t.js("muted") is False, [m0, m1, t.js("muted")])
box = t.js("(() => { const h = HITS.filter(h => h.tag === 'btn:VOLUME').pop(), r = cv.getBoundingClientRect(), k = r.width / cv.width * VS.ui; return [r.left + h.x * k, r.top + h.y * k, h.w * k, h.h * k]; })()")
t.pg.mouse.click(box[0] + box[2] * .3, box[1] + box[3] / 2); t.js("render(1); render(1)")
v3 = t.js("[volNow(), master ? master.gain.value : null, JSON.parse(localStorage.getItem('ew_settings')).vol]")
t.check('a press along VOLUME sets it there: three tenths, the game\'s own loudness with it, and kept', abs(v3[0] - .3) < .051 and v3[1] is not None and abs(v3[1] - K['master'] * v3[0]) < 1e-6 and v3[2] == v3[0], v3)
t.pg.mouse.click(box[0] + box[2] * .9, box[1] + box[3] / 2); t.js("render(1); render(1)")
v9 = t.js("[volNow(), master ? master.gain.value : null]")
t.check('and further along, louder', abs(v9[0] - .9) < .051 and v9[1] > v3[1], v9)
t.check('the bar says how loud it is', t.js("settingRows(false).find(r => r.set).l") == 'VOLUME: %d%%' % round(v9[0] * 100), t.js("settingRows(false).find(r => r.set).l"))
t.pg.mouse.move(box[0] + box[2] * .9, box[1] + box[3] / 2); t.pg.mouse.down(); t.js("render(1)"); t.pg.mouse.move(box[0] + box[2] * .5, box[1] + box[3] / 2, steps=4); t.js("render(1); render(1)"); t.pg.mouse.up(); t.js("render(1); render(1)")
t.check('held and drawn along, it follows the pointer', abs(t.js("volNow()") - .5) < .051, t.js("volNow()"))

# DIFFICULTY: this town's
d0 = t.js("[hDiffKey ? hDiffKey() : '', HS.diff]") if t.js("typeof hDiffKey === 'function'") else t.js("['', HS.diff]")
s0 = state('DIFFICULTY'); press('DIFFICULTY'); s1 = state('DIFFICULTY')
t.check('DIFFICULTY changes how hard this town is', s0 != s1 and t.js("HS.diff") != d0[1], [s0, s1, d0, t.js("HS.diff")])
while state('DIFFICULTY') != s0: press('DIFFICULTY')

# TOWN MARKS
a = t.js("hMarkMode()"); press('TOWN MARKS'); b = t.js("hMarkMode()"); press('TOWN MARKS'); c = t.js("hMarkMode()"); press('TOWN MARKS')
t.check('TOWN MARKS goes round near, all, off', sorted([a, b, c]) == ['all', 'near', 'off'] and t.js("hMarkMode()") == a, [a, b, c])

# TEXT AND UI SIZE
n = t.js("[VS.uw, VS.uh, cv.width]"); press('TEXT AND UI SIZE'); big = t.js("[VS.uw, VS.uh, cv.width, SETTINGS.uiSize]")
t.check('LARGE: every word and button drawn bigger (less of the menus\' own pixels across the same window)', big[3] == 'large' and big[0] < n[0] and big[1] < n[1], [n, big])
t.check('and never so big that the menus do not fit', big[0] >= K['least'][0] and big[1] >= K['least'][1], big)
rows_big = names()
t.check('the same switches are still there at LARGE', all(w in rows_big for w in WANT), rows_big)
t.shot('hearth_settings_large.png')
press('TEXT AND UI SIZE'); small = t.js("[VS.uw, VS.uh, cv.width, SETTINGS.uiSize]")
t.check('SMALL: more fits on the screen', small[3] == 'small' and small[0] > n[0], [n, small])
press('TEXT AND UI SIZE'); back = t.js("[VS.uw, VS.uh, cv.width, SETTINGS.uiSize]")
t.check('and round to NORMAL again', back[3] == 'normal' and back[:3] == n, [n, back])

# EFFECTS, SCREEN MOTION, FPS MODE: measured on the town's own picture
resume()
AIR = "(() => { const o = hAirOver; let n = 0; hAirOver = function () { n++; return o.apply(this, arguments); }; render(1); hAirOver = o; return n; })()"
SHAKE = """(() => { const o = ctx.setTransform.bind(ctx), r = Math.random, got = [];
  ctx.setTransform = (a, b, c2, d, e, f) => { if (a === TOWN.z && (e !== 0 || f !== 0) && got.length < 1) got.push(e); return o(a, b, c2, d, e, f); };
  G.shake = 0; render(1); const base = got.pop(); Math.random = () => 0; G.shake = 10; render(1); Math.random = r; G.shake = 0; delete ctx.setTransform; return Math.abs(got[0] - base); })()"""
FX = "(() => { const n = HU.fx.length; hFx('spark', HU.cmd.x, HU.cmd.y, {}); const m = HU.fx.length - n; HU.fx.length = n; return m; })()"
full = [t.js(AIR), t.js(SHAKE), t.js(FX)]
def setting(name):
    pause(); press(name); s = state(name); resume(); return s
s = setting('EFFECTS'); plain = t.js(AIR)
t.check('EFFECTS: PLAIN leaves the mist and ash off the air', s == 'EFFECTS: PLAIN' and full[0] >= 1 and plain == 0, [s, full[0], plain])
setting('EFFECTS')
s = setting('SCREEN MOTION'); calm = t.js(SHAKE)
t.check('SCREEN MOTION: CALM shakes the picture less', s == 'SCREEN MOTION: CALM' and full[1] > 0 and calm < full[1], [s, full[1], calm])
setting('SCREEN MOTION')
s = setting('FPS MODE'); fps = [t.js(AIR), t.js(FX)]
t.check('FPS MODE: no sparks, and no air either', s == 'FPS MODE: ON' and full[2] == 1 and fps == [0, 0], [s, full, fps])
setting('FPS MODE')
t.check('all back as they were', [t.js(AIR), t.js(FX)] == [full[0], full[2]], [t.js(AIR), t.js(FX)])

# ---------------- 7.5: a reload keeps the warden's health, and the settings ----------------
pause(); press('TEXT AND UI SIZE'); resume()
hp = t.js("(() => { const c = HU.cmd; c.hp = Math.round(c.maxhp * .55); HU.cmd.hurtT = HU.t; G.dirty = true; saveWorld(true); return [c.hp, c.maxhp]; })()")
t.pg.wait_for_timeout(800); t.reload(); t.step(3)
after = t.js("[HU.cmd.hp, HU.cmd.maxhp, SETTINGS.uiSize, VS.uw, volNow()]")
t.check('a reload keeps the warden\'s health: no free mending', abs(after[0] - hp[0]) <= 2 and after[0] < after[1] * .7, [hp, after])
t.check('and the settings: the size and the loudness chosen', after[2] == 'large' and after[3] == big[0] and abs(after[4] - .5) < .051, after)
t.js("SETTINGS.uiSize = 'normal'; saveSettings(); resize()")

# ---------------- from the title: the same switches, for the next town ----------------
t.js("G.dirty = true; saveWorld(true)"); t.pg.wait_for_timeout(600)
load_again(t.pg); t.pg.wait_for_function(ON_TITLE, timeout=60000); t.js("G.manual = true; render(1); render(1)")
press('SETTINGS')
t.check('SETTINGS on the title opens the card', t.js("G.state") == 'settings', t.js("G.state"))
rows = names()
t.check('the same eight switches, and none of the old game\'s, with only a town kept', all(w in rows for w in WANT) and not any(w in rows for w in ('CONTROLS', 'CRAFTING', 'ATTACK NAMES')), rows)
back = t.js("(() => { const _b = window.hTitleBack; let n = 0; window.hTitleBack = function () { n++; return _b.apply(this, arguments); }; try { render(1); } finally { window.hTitleBack = _b; } return n; })()")
t.check('it stands on the title\'s own wood, not the old side view', back >= 1, back)
t.shot('hearth_settings.png')
# (don't delete the original: with one of the old game's worlds kept, its own switches are shown again)
t.js("SAVE.list.push({ id: 'old1', name: 'An old world', seed: 'x', size: 1, shape: 0, mode: 0, savedAt: 1 }); render(1); render(1)")
rows_old = names()
t.check('with a world of the old game kept, its own switches are shown beside them', all(w in rows_old for w in ('CONTROLS', 'CRAFTING', 'ATTACK NAMES')) and all(w in rows_old for w in WANT), rows_old)
t.done()
