# The plainer screen, and the settings that came with it (9.2; game/16-hearth 63-calm.js, 8-panels.js, 6-army.js,
# 35-ledger.js, 14-view.js, 74-sight.js, 15-warden.js, 3-overhead.js, 82-camera.js, 10-country.js). Checked here, in a
# grown town, by real clicks and keys:
# - the bar over the town has the sun or the moon and no day number or hour word, at any hour; the hearth's card says
#   nothing of the LAND; a building the pointer rests on has no name written by it (its frame still lights, and a click
#   still opens its card); the manual no longer says what is soon found out (drowning, lightning);
# - SETTINGS: the sound is a bar, at 75% until it is set; a press along it sets it there, held and drawn along it
#   follows, at its left end there is no sound and from there it comes on again, and it is kept over a reload; the FIELD
#   OF VIEW is a bar from 70 to 130: every ten degrees of it shows more of the world than the last, with the wheel where
#   it starts and with the wheel all the way out, no bare ground is drawn on the way, and 90 is the view as it was; MY
#   HEALTH BAR puts the bar over the warden's own head away, and leaves everybody else's;
# - the roll (SPACE): standing, toward the pointer, wherever it is; on the move, the way the warden is going;
# - the squads at the side of the screen fold to one row of their banners and open again, and the task to its name; both
#   kept in the settings;
# - another player under leaves that have not opened is not seen through them, and neither their name nor their bar is
#   written over the leaves, the pointer on them or not; under leaves that have opened about the warden, or in the open,
#   both are there. (DEBUG: a player's figure made by hand: there is no second game here.)
# (That nothing is written when a fight starts with no salve: breath.py. That nothing in GOING UP moves a building along
# the line: builders.py. The old things that say nothing now: worn.py.)
import os, sys, json
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(HERE, 'helpers'))
from hearth import Town, OWN_LAND

t = Town()
QUIET = "HBESTS.t = 1e12; HS.nextRaid = 1e12; HS.come = 1e12; HSITE.ambT = 1e15; G.banner = null; G.bannerQ.length = 0; 0"
t.js(QUIET)
fresh = t.js("[volNow(), SETTINGS.vol === undefined, muted, hFovOf(), hOwnBarOn(), hFoldOn('sq'), hFoldOn('quest')]")
t.grow(); t.js("G.clock = .3; if (typeof updateSun === 'function') updateSun()"); t.step(30)


def press(name):
    """A click on the button of that name, where it is drawn, as a player clicks it. Says whether there was one."""
    t.look()
    at = [q for q in t.tags() if q[0] == 'btn:' + name]
    if at:
        t.click(at[-1][1], at[-1][2]); t.look()
    return bool(at)


def bar(name, k):
    """A click on the bar of that setting, that share of the way along it."""
    t.look(); p = t.js(BAR_AT % json.dumps([name, k])); t.click(p[0], p[1]); t.look()


# every word written in the next picture (but for the quiet colours, which go unsaid: 63-calm.js)
WORDS = """(() => { const seen = [], keep = q => { q = String(q); if (q.trim()) seen.push(q); }, d = drawText, s = textS, o = textO;
  drawText = function (c, q, x, y, col) { if (!(TEXT_HUSH && TEXT_HUSH.has(col === undefined ? '#fff' : col))) keep(q); return d.apply(this, arguments); };
  textS = function (c, q) { keep(q); return s.apply(this, arguments); }; textO = function (c, q) { keep(q); return o.apply(this, arguments); };
  try { render(1); render(1); } finally { drawText = d; textS = s; textO = o; } return seen; })()"""
# a point of the world, on the page
AT = "([wx, wy]) => { render(1); const r = cv.getBoundingClientRect(), k = r.width / cv.width; return [r.left + (wx - TOWN.vl) * TOWN.z * k, r.top + (wy - TOWN.vt) * TOWN.z * k]; }"
# a setting's bar, a share k of the way along it, on the page
BAR_AT = "(([n, k]) => { const h = HITS.filter(q => q.tag === 'btn:set ' + n).pop(), r = cv.getBoundingClientRect(), s = r.width / cv.width * VS.ui; return [r.left + (h.x + 2 + k * (h.w - 4)) * s, r.top + (h.y + h.h / 2) * s]; })(%s)"
# the next picture: the names written over heads (the game's own letters are not used for them), and the bars over heads
# [x, y, w] in the world's own measure
OVER = """(() => { const names = [], bars = [], T = ctx.fillText, R = ctx.fillRect;
  ctx.fillText = function (s, x, y) { names.push(String(s)); return T.apply(this, arguments); };
  ctx.fillRect = function (x, y, w, h) { if (h === 3 && this.fillStyle === '#120d1f') bars.push([x, y, w]); return R.apply(this, arguments); };
  try { render(1); } finally { delete ctx.fillText; delete ctx.fillRect; } return { names, bars }; })()"""
# the warden (and anyone else given) kept where they are put, while the game goes on n ticks, a picture drawn after each
# (the leaves fade a little with every picture drawn)
HOLD = """(([P, n]) => { const u = HU.cmd; for (let i = 0; i < n; i++) { for (const [q, x, y] of P) { const w = q === 'me' ? u : window[q]; w.x = w.px = x; w.y = w.py = y; if (w.nx !== undefined) { w.nx = x; w.ny = y; } w.vx = w.vy = 0; } u.mx = null; u.inv = 1e9; TOWN.snap = 1; tick(); render(1); }
  render(1); return 1; })(%s)"""


def at(wx, wy):
    return t.pg.evaluate(AT, [wx, wy])


def hold(places, n=1):
    t.js(HOLD % json.dumps([places, n]))


# ---------------- what is no longer written ----------------
t.check('a new player: the sound stands at 75% and has never been set, the view at 90, their own bar on, nothing folded', fresh == [.75, True, False, 90, True, False, False], fresh)
seen = []
for c in (.03, .1, .3, .45, .6, .8):
    t.js("G.clock = %f; if (typeof updateSun === 'function') updateSun(); G.banner = null; G.bannerQ.length = 0; 0" % c); t.step(2)
    w = t.js(WORDS); hw = t.js("hHourWord()")
    seen.append([hw, [s for s in w if s.startswith('DAY ') or s.strip() == hw], len(w)])
t.check('the bar over the town has no day number and no hour word, at any hour of the day (six of them)', len(set(q[0] for q in seen)) >= 5 and all(q[1] == [] and q[2] > 4 for q in seen), seen)
t.js("G.clock = .3; if (typeof updateSun === 'function') updateSun(); 0"); t.step(2)
t.shot('hearth_plainer_bar.png')
# (the land's own traits, as a player's world has them: the helpers clear them for every other test)
t.js(OWN_LAND)
traits = t.js("typeof hTraitLines === 'function' && hTraitLines() ? hTraitRows(200).map(l => l.s) : []")
p = t.js("(" + AT + ")((r => [r[0] + r[2] / 2, r[1] + r[3] / 2])(hLotRect('0p')))")
t.pg.mouse.move(p[0], p[1]); t.js("render(1); render(1)"); t.click(p[0], p[1]); t.step(2)
w = t.js(WORDS)
t.check("the hearth's card (a click on the fire) says nothing of the LAND, in a world whose land has traits (%d)" % len(traits), t.js("TOWN.sel") == '0p' and len(traits) >= 1 and 'LAND' not in w and not [s for s in w if s in traits] and any(s.startswith('RAISE') or s == 'SALVE' for s in w), [t.js("TOWN.sel"), traits, [s for s in w if s in traits or s == 'LAND']])
t.shot('hearth_plainer_hearth.png')
t.key('Escape'); t.step(2); t.js("TOWN.sel = null; WT = {}; WT_KEYS = []; 0")
# a building under the pointer
lot = t.js("""(() => { for (const k in HS.lots) { const L = HS.lots[k]; if (k === '0p' || L.up || !L.lv) continue; const r = hLotRect(k), x = r[0] + r[2] / 2, y = r[1] + r[3] / 2; if (x > TOWN.vl + 60 && x < TOWN.vl + TOWN.vw - 60 && y > TOWN.vt + 60 && y < TOWN.vt + TOWN.vh - 80) return [k, x, y, hLotTip(k, L)[0][0]]; } return null; })()""")
p = at(lot[1], lot[2])
t.pg.mouse.move(p[0], p[1]); t.js("render(1); render(1)")
r = t.js("(() => { TOWN.tip = null; render(1); return [TOWN.hoverKey, TOWN.tip ? TOWN.tip.map(l => l[0]) : null]; })()"); w = t.js(WORDS)
t.check('a building the pointer rests on (%s) is known to be under it, and no name is written by it' % lot[3], r == [lot[0], None] and lot[3] not in w, [lot, r, [s for s in w if s == lot[3]]])
t.shot('hearth_plainer_hover.png')
t.click(p[0], p[1]); t.step(2)
w = t.js(WORDS)
t.check('a click on it still opens its card, where its name is', t.js("TOWN.sel") == lot[0] and lot[3] in w, [t.js("TOWN.sel"), [s for s in w if s == lot[3]]])
t.key('Escape'); t.step(2); t.js("TOWN.sel = null; 0"); t.pg.mouse.move(640, 300)
# the manual
press('manual'); w = t.js(WORDS); whole = ' '.join(w).lower()
t.check('the manual is ten short lines, and says nothing of drowning, of lightning or of a tornado', t.js("UI.open") == 'hman' and t.js("hManual().length") == 10 and not any(k in whole for k in ('swim', 'sink', 'drown', 'lightning', 'tornado')) and 'gather.' in whole, w[:6])
o = t.js("(() => { const was = [WORLD.sh, HS.hard], L = [[0, 1], [1, 1], [0, 0]].map(q => { [WORLD.sh, HS.hard] = q; const M = hManual(); return [M.length, M.some(s => /one life/.test(s))]; }); [WORLD.sh, HS.hard] = was; return L; })()")
t.check("in a town of one life that a friend has come into by its code the manual says nothing of one life: nobody's fall ends it", o == [[10, True], [9, False], [10, True]], o)
t.key('Escape'); t.step(2)

# ---------------- the settings: the sound ----------------
press('ui settings')
rows = ['point of view', 'field of view', 'quest popups', 'map', 'sound', 'my health bar', 'frame cap', 'weather blur']
tg = [q[0] for q in t.tags()]; w = t.js(WORDS)
t.check('the settings: a row for each thing, the sound written as 75% on its bar', t.js("UI.open") == 'hset' and all(('btn:set ' + r) in tg for r in rows) and '75%' in w and '90' in w, [tg, [s for s in w if '%' in s]])
t.shot('hearth_plainer_settings.png')
K = t.js("BALANCE_CONFIG.settings")
bar('sound', .3)
v3 = t.js("[volNow(), master ? master.gain.value : null, JSON.parse(localStorage.getItem('ew_settings')).vol, muted]")
t.check("a press along the sound's bar sets it there: three tenths, the game's own loudness with it, and kept", abs(v3[0] - .3) < .051 and (v3[1] is None or abs(v3[1] - K['master'] * v3[0]) < 1e-6) and v3[2] == v3[0] and v3[3] is False, v3)
bar('sound', .9)
v9 = t.js("volNow()"); w = t.js(WORDS)
t.check('further along, louder, and the bar says how loud', abs(v9 - .9) < .051 and ('%d%%' % round(v9 * 100)) in w, [v9, [s for s in w if '%' in s]])
p9, p5 = t.js(BAR_AT % json.dumps(['sound', .9])), t.js(BAR_AT % json.dumps(['sound', .5]))
t.pg.mouse.move(p9[0], p9[1]); t.pg.mouse.down(); t.js("render(1)"); t.pg.mouse.move(p5[0], p5[1], steps=4); t.js("render(1); render(1)")
mid = t.js("[volNow(), HCALM.drag]"); t.pg.mouse.up(); t.js("render(1); render(1)")
t.check('held and drawn along, it follows the pointer, and is kept when it is let go', abs(mid[0] - .5) < .051 and mid[1] == 1 and t.js("HCALM.drag") == 0 and abs(t.js("JSON.parse(localStorage.getItem('ew_settings')).vol") - .5) < .051, [mid, t.js("volNow()")])
bar('sound', 0)
v0 = t.js("[volNow(), master ? master.gain.value : null]"); w = t.js(WORDS)
t.check('at its left end there is no sound, and the bar says OFF', v0[0] == 0 and (v0[1] is None or v0[1] == 0) and 'OFF' in w, [v0, [s for s in w if s in ('OFF', 'ON')]])
bar('sound', .5)
t.check('and from there it comes on again', abs(t.js("volNow()") - .5) < .051 and t.js("muted") is False, t.js("[volNow(), muted]"))
# (sound turned off by the old menu's switch: the bar stands at nothing, and a press along it turns it on)
t.js("setMuted(true); 0"); t.look(); w = t.js(WORDS)
bar('sound', .75)
t.check('sound that was switched off (the menu has a switch for it) shows as OFF here, and a press along the bar turns it on', 'OFF' in w and t.js("muted") is False and abs(t.js("volNow()") - .75) < .051, [t.js("muted"), t.js("volNow()")])

# ---------------- the settings: the field of view ----------------
ZK = t.js("BALANCE_CONFIG.cam.zoom"); t.js("HC.flat = 0")
z90 = t.js("for (let i = 0; i < 20; i++) render(1); TOWN.z")


def fov(deg, frames=110):
    bar('field of view', (deg - 70) / 60)
    return t.js("(() => { for (let i = 0; i < %d; i++) render(1); return [SETTINGS.hFov, TOWN.z, Math.round(TOWN.vw), Math.round(TOWN.vh)]; })()" % frames)


got = [fov(d) for d in (70, 80, 90, 100, 110, 120, 130)]
t.check('the field of view is a bar from 70 to 130: a press along it sets it there', [g[0] for g in got] == [70, 80, 90, 100, 110, 120, 130], got)
t.check('every ten degrees shows more of the world than the last, and 90 is the view as it was', all(a[1] > b[1] and a[2] < b[2] and a[3] < b[3] for a, b in zip(got, got[1:])) and got[2][1] == z90, [z90, got])
t.key('Escape'); t.step(2)
t.js("for (let i = 0; i < 30; i++) render(1)"); t.shot('hearth_plainer_fov130.png')
seam = t.js("(() => { const Z = TOWN.z, C = HC; return [Z, (Z * 256) % 1, C.chunks.size, C.need, C.flat]; })()")
t.check('at its widest the ground is whole: a square of it is a whole number of pixels across, as many squares are kept as the view takes, and none was ever drawn bare', seam[1] == 0 and seam[2] >= seam[3] - 0 and seam[4] == 0, seam)
# the wheel all the way out, as a player turns it
t.pg.mouse.move(640, 300)
for i in range(14):
    t.pg.mouse.wheel(0, 240); t.js("for (let i = 0; i < 40; i++) render(1)")
    if t.js("TOWN.zoomD <= BALANCE_CONFIG.cam.zoom.min - hPlanBase() && !TOWN.zoomW"):
        break
out130 = t.js("[TOWN.z, TOWN.zoomD, hPlanBase()]")
press('ui settings')
far = [fov(d) for d in (90, 110, 130)]
t.check('with the wheel all the way out it still counts: 110 shows more than 90, and 130 more again (it showed what 90 did)', out130[1] == ZK['min'] - out130[2] and far[0][1] > far[1][1] > far[2][1] and far[0][1] == ZK['min'], [out130, far])
t.key('Escape'); t.step(2); t.js("for (let i = 0; i < 30; i++) render(1)"); t.shot('hearth_plainer_fov130_out.png')
t.check('and no bare ground was drawn on the way there', t.js("HC.flat") == 0, t.js("HC.flat"))
# by night, at the widest: the dark is laid over the whole of the view
t.js("G.clock = .8; if (typeof updateSun === 'function') updateSun(); 0"); t.step(3)
dark = t.js("""(() => { render(1); const W = cv.width, H = cv.height, D = ctx.getImageData(0, 0, W, H).data, lum = (x, y) => { const i = (y * W + x) * 4; return D[i] + D[i + 1] + D[i + 2]; };
  const E = [[W - 3, H >> 1], [W - 3, H - 60], [W >> 1, H - 3], [3, H - 60]], out = E.map(q => lum(q[0], q[1])); G.clock = .3; if (typeof updateSun === 'function') updateSun(); for (let i = 0; i < 3; i++) tick(); render(1);
  const D2 = ctx.getImageData(0, 0, W, H).data; return [out, E.map(q => { const i = (q[1] * W + q[0]) * 4; return D2[i] + D2[i + 1] + D2[i + 2]; }), TOWN.z]; })()""")
t.check('by night at the widest view the dark reaches the edges of the picture (darker there than by day, at four points)', all(a < b for a, b in zip(dark[0], dark[1])), dark)
press('ui settings')
back = fov(90)
t.key('Escape'); t.step(2)
t.pg.mouse.move(640, 300)
for i in range(14):
    t.pg.mouse.wheel(0, -240); t.js("for (let i = 0; i < 6; i++) render(1)")
    if t.js("TOWN.zoomD >= 0"):
        break
t.js("TOWN.zoomD = 0; TOWN.zoomW = null; for (let i = 0; i < 20; i++) render(1)")
t.check('back at 90, and the wheel where it began, the view is as it was', back[0] == 90 and t.js("TOWN.z") == z90 and t.js("JSON.parse(localStorage.getItem('ew_settings')).hFov") == 90, [back, t.js("TOWN.z"), z90])

# ---------------- the settings: my health bar ----------------
H = t.js("[hMid(), HPLAN.fire + 34]")
t.js("""(() => { const u = HU.cmd; u.hp = Math.round(u.maxhp * .6); u.hurtT = HU.t; const a = HS.army.find(q => q.u && !q.u.dead); window.__a = a.u; a.u.hp = Math.round(a.u.maxhp * .5); return 1; })()""")
hold([['me', H[0] - 30, H[1]], ['__a', H[0] + 30, H[1]]], 3)
me = "(B => B.some(b => Math.abs(b[0] + (b[2] >> 1) - Math.round(HU.cmd.x)) <= 1))"
him = "(B => B.some(b => Math.abs(b[0] + (b[2] >> 1) - Math.round(__a.x)) <= 1))"
r = t.js("(() => { const B = (%s).bars; return [%s(B), %s(B), B.length]; })()" % (OVER, me, him))
t.check('hurt, the warden has a bar over their own head, as a hurt soldier has', r[0] is True and r[1] is True, r)
press('ui settings'); press('set my health bar')
kept = t.js("[hOwnBarOn(), JSON.parse(localStorage.getItem('ew_settings')).hOwnBar]")
t.key('Escape'); t.step(1)
hold([['me', H[0] - 30, H[1]], ['__a', H[0] + 30, H[1]]], 2)
r = t.js("(() => { const B = (%s).bars; return [%s(B), %s(B), B.length]; })()" % (OVER, me, him))
t.check("MY HEALTH BAR off: the bar over the warden's own head is gone, and the soldier's is still there", kept == [False, False] and r[0] is False and r[1] is True, [kept, r])
t.shot('hearth_plainer_ownbar_off.png')
w = t.js(WORDS); hp = t.js("[Math.max(0, Math.ceil(HU.cmd.hp)), HU.cmd.maxhp]")
t.check('the card at the foot of the screen still counts the wounds (%d of %d)' % tuple(hp), hp[0] < hp[1] and str(hp[0]) in w, [hp, [s for s in w if s.strip().isdigit()][:12]])
press('ui settings'); press('set my health bar'); t.key('Escape'); t.step(1)
hold([['me', H[0] - 30, H[1]], ['__a', H[0] + 30, H[1]]], 2)
r = t.js("(() => { const B = (%s).bars; return [%s(B), hOwnBarOn()]; })()" % (OVER, me))
t.check('and on again, it is back', r == [True, True], r)
t.js("HU.cmd.hp = HU.cmd.maxhp; __a.hp = __a.maxhp; 0")

# ---------------- the roll ----------------
ROLL = """(() => { const u = HU.cmd; let n = 0; while (u.st === 'roll' && n++ < 40) tick(); for (let i = 0; i < 8; i++) tick(); u.stam = 100; u.st = 'idle'; u.cd = 0; HWD.rbuf = -99; return 1; })()"""


def roll(dx, dy, keys=()):
    """The pointer put dx, dy from the warden's middle, the keys given held, and SPACE pressed: the way the roll goes."""
    t.js(ROLL); t.js(QUIET)
    u = t.js("(() => { const u = HU.cmd; u.x = u.px = %f; u.y = u.py = %f; u.mx = null; u.vx = u.vy = 0; TOWN.snap = 1; render(1); render(1); return [u.x, u.y]; })()" % (H[0] - 30, H[1] + 40))
    p = at(u[0] + dx, u[1] - 9 + dy)
    t.pg.mouse.move(p[0], p[1]); t.js("render(1); render(1)")
    for k in keys:
        t.pg.keyboard.down(k)
    t.step(2)
    t.pg.keyboard.down('Space'); t.step(1); t.pg.keyboard.up('Space')
    r = t.js("(() => { const u = HU.cmd; return [u.st, u.dash ? [+u.dash[0].toFixed(2), +u.dash[1].toFixed(2)] : null]; })()")
    for k in keys:
        t.pg.keyboard.up(k)
    t.step(1)
    return r


got = [roll(90, 0), roll(-90, 0), roll(0, -80), roll(60, 60)]
t.check('SPACE, standing: the roll goes toward the pointer: to the right of the warden, to the left, above, down and to the right',
        all(g[0] == 'roll' and g[1] for g in got) and got[0][1][0] > 2.9 and abs(got[0][1][1]) < .4 and got[1][1][0] < -2.9 and got[2][1][1] < -2.9 and abs(got[2][1][0]) < .4 and got[3][1][0] > 1.8 and got[3][1][1] > 1.8, got)
mv = [roll(-90, 0, ['KeyD']), roll(90, 0, ['KeyA']), roll(90, 0, ['KeyW'])]
t.check('SPACE, on the move: the roll goes the way the warden is going, wherever the pointer is', all(g[0] == 'roll' and g[1] for g in mv) and mv[0][1][0] > 2.9 and mv[1][1][0] < -2.9 and mv[2][1][1] < -2.9, mv)
t.js(ROLL); t.pg.mouse.move(640, 300)

# ---------------- what is kept track of at the side folds away ----------------
hold([['me', H[0] - 30, H[1]]], 2); t.look()
sq = lambda: sorted(q[0] for q in t.tags() if q[0].startswith('btn:squad'))
open0 = sq(); h0 = t.js("hStripRows()")
t.check('the squads stand at the side of the screen, a row to each, with a mark to fold them away', h0 == 3 and len([q for q in open0 if q.startswith('btn:squad ')]) == 3 and 'btn:squads fold' in open0, [h0, open0])
press('squads fold')
shut = sq(); h1 = t.js("[hStripRows(), hFoldOn('sq'), JSON.parse(localStorage.getItem('ew_settings')).hFold]")
t.check('a press on the mark folds them to one row of their banners', h1[0] == 1 and h1[1] is True and h1[2].get('sq') == 1 and [q for q in shut if q.startswith('btn:squad ')] == [] and 'btn:squads open' in shut, [h1, shut])
t.shot('hearth_plainer_squads_folded.png')
press('squads open')
t.check('and a press on the row opens them again', t.js("hStripRows()") == 3 and t.js("hFoldOn('sq')") is False and sq() == open0, [t.js("hStripRows()"), sq()])
# the task
qh = "(() => { render(1); render(1); const h = HITS.filter(q => q.tag === 'btn:quest').pop(); return h ? h.h : 0; })()"
t.js("render(1); render(1)"); q0 = t.js(qh); w0 = t.js(WORDS); goal = t.js("(g => g ? [g.t, hGoalHint(g) ? wrapText(hSentence(hGoalHint(g)), 140) : []] : null)(hGoal())")
t.check('the task at hand stands under them (QUEST POPUPS on), with a mark to fold it away', q0 > 18 and bool(goal) and 'btn:quest fold' in [q[0] for q in t.tags()], [q0, goal])
press('quest fold')
q1 = t.js(qh); w1 = t.js(WORDS)
t.check('folded, it is its name on one line and no more', q1 == 18 and t.js("hFoldOn('quest')") is True and len(w1) < len(w0) and any(s and goal[0].startswith(s.rstrip('.')) for s in w1), [q0, q1, goal, len(w0), len(w1)])
t.shot('hearth_plainer_task_folded.png')
t.reload(); t.js(QUIET); t.step(3)
kept = t.js("[hFoldOn('quest'), hFoldOn('sq'), volNow(), hFovOf(), hOwnBarOn()]")
t.check('a reload keeps what was set: the task folded, the squads open, the sound, the view, the bar', kept[0] is True and kept[1] is False and abs(kept[2] - .75) < .051 and kept[3] == 90 and kept[4] is True, kept)
t.js("render(1); render(1)"); press('quest fold')
t.check('and it opens again', t.js(qh) > 18 and t.js("hFoldOn('quest')") is False, t.js(qh))

# ---------------- another player under the leaves ----------------
t.js(QUIET); t.js("G.clock = .4; if (typeof updateSun === 'function') updateSun(); 0")
V = t.js("BALANCE_CONFIG.view")
# (a leafy tree out of the town: its crown lies over most of someone who stands 10 px behind its foot. As sight.py finds it)
TREE = t.js("""(() => { const C = HC, mx = hMid(), L = new Map(); let best = null;
  const leafy = s => { if (!L.has(s)) { const D = s.cv.getContext('2d').getImageData(0, 0, s.cv.width, s.cv.height).data; let n = 0, on = 0; for (let y = s.h - 34; y < s.h - 11; y++) for (let x = s.ax - 5; x < s.ax + 5; x++) { n++; if (y >= 0 && D[(y * s.cv.width + x) * 4 + 3] > 200) on++; } L.set(s, on / n); } return L.get(s) > .9; };
  for (let j = 0; j < (C.H >> 8); j++) for (let i = 0; i < (C.W >> 8); i++) for (const q of hThings(i, j)) { const s = hearthSprite(q[2], q[3], q[4]); if (s.h < 32) continue; const d = Math.hypot(q[1] - mx, q[0] - 184); if (d < 500 || d > 1600 || (best && d >= best.d) || !leafy(s)) continue;
    if (!best || d < best.d) best = { d, x: q[1], y: q[0], h: s.h, w: s.cv.width, ax: s.ax }; }
  return best; })()""")
t.check('(a tall leafy tree, out of the town)', bool(TREE), TREE)
fx, fy = TREE['x'], TREE['y'] - 10
# DEBUG: another player's figure, as a game that has one makes it (98-together.js hCoPeerBegin), and nothing moving it
t.js("""(() => { const f = hUnit({ team: 0, x: %f, y: %f, r: 4, hp: 100, maxhp: 100, spd: 1.45, kit: 'club', nerve: 999, mass: 1.25, skill: 1, name: 'Wren', onlineName: 'Wren', pup: 1, light: 1, onFall: () => true, look: hLookMan(SK[0], null, null, { kit: 'sword' }) });
  f.nx = f.x; f.ny = f.y; f.hp = 55; window.__w = f; BALANCE_CONFIG.view.canopy.foe = 0; HSIGHT.alpha.clear(); return f.id; })()""" % (fx, fy))
THRU = """(() => { const f = window.__w, got = [], _d = hUnitDraw; window.hUnitDraw = function (c, q, x, y, gh) { if (q === f) got.push(gh === undefined ? 0 : +(+gh).toFixed(2)); return _d.apply(this, arguments); };
  let o; try { o = %s; } finally { window.hUnitDraw = _d; } const x = Math.round(f.x);
  return { cov: +hSightCover(f.x, f.y).toFixed(2), name: o.names.filter(s => s === 'Wren').length, bar: o.bars.some(b => Math.abs(b[0] + (b[2] >> 1) - x) <= 1), drawn: got, on: !!f.onScreen }; })()""" % OVER
hold([['me', fx + 170, fy + 50], ['__w', fx, fy]], 30)
far = t.js(THRU)
t.check('another player under leaves that have not opened (the warden %d px off): hidden by them, and neither their name nor their bar is written over the leaves' % 170, far['on'] and far['cov'] > .5 and far['name'] == 0 and far['bar'] is False and all(g == 0 for g in far['drawn']), far)
t.shot('hearth_plainer_friend_hidden.png')
p = at(fx, fy - 8)
t.pg.mouse.move(p[0], p[1]); t.js("render(1); render(1)"); hold([['me', fx + 170, fy + 50], ['__w', fx, fy]], 24)
t.pg.mouse.move(p[0], p[1]); t.js("render(1); render(1)")
ptr = t.js(THRU)
t.check('the pointer on where they stand does not open the leaves about them, or write their name', ptr['cov'] > .5 and ptr['name'] == 0 and ptr['bar'] is False, ptr)
t.pg.mouse.move(640, 60)
# (someone who is no player, in the same place: seen faintly through the leaves, as before)
t.js("__w.onlineName = ''; 0"); hold([['me', fx + 170, fy + 50], ['__w', fx, fy]], 2)
plain = t.js(THRU); t.js("__w.onlineName = 'Wren'; 0")
t.check('(one of the town in the same place is still seen faintly through them: that is as it was)', plain['cov'] > .5 and V['through'] in plain['drawn'], plain)
hold([['me', fx + 14, fy + 2], ['__w', fx, fy]], 30)
near = t.js(THRU)
t.check('the warden beside them under the same tree: the leaves open, and their name and their bar are there', near['cov'] <= .5 and near['name'] == 2 and near['bar'] is True, near)
t.shot('hearth_plainer_friend_near.png')
hold([['me', H[0] - 30, H[1]], ['__w', H[0] + 30, H[1]]], 30)
opn = t.js(THRU)
t.check('and in the open, by the fire, they are seen whole with their name over them', opn['cov'] <= .5 and opn['name'] == 2 and opn['bar'] is True, opn)
t.shot('hearth_plainer_friend_open.png')
t.js("__w.gone = true; BALANCE_CONFIG.view.canopy.foe = %d; 0" % V['canopy']['foe']); t.step(3)
t.check('drawn throughout without a fault', not t.errs, t.errs[:2])
t.done()
