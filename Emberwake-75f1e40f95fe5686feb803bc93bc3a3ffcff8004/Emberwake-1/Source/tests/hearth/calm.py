# The game kept plain (game/16-hearth 63-calm.js, 65-weather.js, 66-lands.js, 67-nature.js): nothing written over the
# world that says what to do or names a foe; the corner by the map (put the map away and bring it back, the settings,
# the manual); the settings themselves (field of view, point of view, quest popups); no hurrying the day; lightning seen
# before it lands, and hurting; a tornado that forms far off and grows before it moves; slower, softer prey; tall grass
# trodden flat that rises again; a berry bush that empties as it is picked; ore that wants a pickaxe; a lake, swimming in
# it and drowning in it; the end of a life in a world with unlimited lives (wake by the fire) and in a hardcore one (the
# world is gone); the home page's CONTROLS, and the forge's LIVES (and the same question when a world is hosted with no
# town yet).
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town, IN_PLAY

t = Town(wake=False, quests=False)   # (this test presses WAKE UP itself, on the fall's own screen: 63-calm.js; and it is of the game as a new player finds it, QUEST POPUPS off)
t.step(30)


def press(name):
    """A click on the button of that name, where it is drawn, as a player clicks it. Says whether there was one."""
    t.look()
    at = [q for q in t.tags() if q[0] == 'btn:' + name]
    if at:
        t.click(at[-1][1], at[-1][2]); t.look()
    return bool(at)


# everything written on the picture in a frame (but for the quiet colours, which go unsaid)
WORDS = """(() => { const seen = [], keep = q => { q = String(q); if (q.trim()) seen.push(q); }, d = drawText, s = textS, o = textO;
  drawText = function (c, q, x, y, col) { if (!(TEXT_HUSH && TEXT_HUSH.has(col === undefined ? '#fff' : col))) keep(q); return d.apply(this, arguments); };
  textS = function (c, q) { keep(q); return s.apply(this, arguments); }; textO = function (c, q) { keep(q); return o.apply(this, arguments); };
  try { render(1); render(1); } finally { drawText = d; textS = s; textO = o; } return seen; })()"""
# the keys and their words on the CONTROLS card, where each is drawn: [how many, [a word, the next on its line, by how much the first runs into it]]
CTL_AT = """(() => { const seen = [], d = drawText, s = textS, keep = (q, x, y) => { q = String(q); if (q.trim()) seen.push([q, Math.round(x), Math.round(y), textW(q)]); };
  drawText = function (c, q, x, y, col) { if (!(TEXT_HUSH && TEXT_HUSH.has(col === undefined ? '#fff' : col))) keep(q, x, y); return d.apply(this, arguments); };
  textS = function (c, q, x, y) { keep(q, x, y); return s.apply(this, arguments); };
  try { render(1); } finally { drawText = d; textS = s; }
  const K = new Set(HCTL.flat()), L = seen.filter(q => K.has(q[0])), out = [];
  for (const a of L) for (const b of L) if (a !== b && a[2] === b[2] && a[1] < b[1] && a[1] + a[3] > b[1] - 3) out.push([a[0], b[0], a[1] + a[3] - b[1]]);
  const F = HITS.find(r => r.tag === 'btn:close controls'); return [L.length, out, L.filter(q => q[1] < 2 || q[1] + q[3] > VS.uw - 2 || (F && q[2] < F.y + F.h && q[1] + q[3] > F.x - 1)).map(q => q[0])]; })()"""
# a place to stand: [x, y] -> where the warden now is, and the view snapped to them
TP = """([x, y]) => { const u = HU.cmd; u.x = u.px = x; u.y = u.py = y; u.kx = u.ky = 0; TOWN.snap = 1; render(1); render(1); return [Math.round(u.x), Math.round(u.y)]; }"""

# ---- nothing over the world: a band of outlaws close by, the pointer on one of them
t.js("""(() => { const u = HU.cmd; hOutlaws(u.x + 70, u.y + 30, 2, 1, HSITE.amb); for (let i = 0; i < 10; i++) tick(); const f = HU.list.find(q => q.team === 9 && !q.dead);
  mouse.x = (f.x - TOWN.vl) * TOWN.z; mouse.y = (f.y - 10 - TOWN.vt) * TOWN.z; })()""")
w = t.js(WORDS)
bad = [s for s in w if any(k in s.lower() for k in ('outlaw', 'for you', 'fair', 'hold ', 'press', 'click', 'find wood', 'learned'))]
t.check('nothing over the world says what to do, or names a foe and the odds', any(s.strip().isdigit() for s in w) and not bad, [bad, w[:12]])   # (a number of the stores: the words of the picture are caught)
t.shot('hearth_calm_outlaws.png')
t.js("for (const q of HU.list) if (q.team === 9 && !q.dead) hWound(q, q.hp + 999, null, 'storm')"); t.step(30)
# (nor beside a building going up, just outside the ring where your hands count: the ring is there, and no words)
w = t.js("""(() => { const k = '3n'; delete HS.ruins[k]; HS.lots[k] = { k: 'store', lv: 0, up: 1, b: .2, seed: 5, acc: 0 }; HS.queue.push(k); const r = hLotRect(k), W = BALANCE_CONFIG.build.work.near + BALANCE_CONFIG.work.builders.ring / 2;
  return (%s)([r[0] + r[2] / 2, r[1] + r[3] + W]); })()""" % TP)
w2 = t.js(WORDS); t.shot('hearth_calm_ring.png')
t.check('and beside a building going up nothing is written either', w[1] > 0 and not [s for s in w2 if 'closer' in s.lower()], [w, [s for s in w2 if 'closer' in s.lower()]])
t.js("(() => { HS.queue = []; delete HS.lots['3n']; const u = HU.cmd; u.x = u.px = hMid() + 60; u.y = u.py = 190; TOWN.snap = 1; render(1); return 1; })()")
t.js("mouse.x = VS.W / 2; mouse.y = VS.H / 2")

# ---- the corner by the map
tg = [q[0] for q in t.tags()]
t.check('by the map: a button to put it away, the settings, the manual', all(('btn:' + k) in tg for k in ('map toggle', 'ui settings', 'manual')), tg)
t.check('and no buttons to hurry the day', not any('speed' in k.lower() for k in tg) and t.js("hearthSpeed()") == 1, [k for k in tg if 'speed' in k.lower()])
press('map toggle')
off = t.js("[hMapOn(), HITS.some(h => h.tag === 'btn:minimap')]"); t.shot('hearth_calm_nomap.png')
press('map toggle')
t.check('the map can be put away, and brought back', off == [False, False] and t.js("hMapOn()") is True, off)

# ---- the settings
press('ui settings')
tg = [q[0] for q in t.tags()]
rows = ['point of view', 'field of view', 'quest popups', 'map', 'sound', 'my health bar', 'frame cap', 'weather blur']
t.check('the cog opens the settings, a row for each', t.js("UI.open") == 'hset' and all(('btn:set ' + r) in tg for r in rows), tg)
t.shot('hearth_calm_settings.png')


def bar(name, k):
    """A click on the bar of that setting, that share of the way along it (9.2: the field of view and the sound are bars)."""
    t.look()
    p = t.js("(([n, k]) => { const h = HITS.filter(q => q.tag === 'btn:set ' + n).pop(), r = cv.getBoundingClientRect(), s = r.width / cv.width * VS.ui; return [r.left + (h.x + 2 + k * (h.w - 4)) * s, r.top + (h.y + h.h / 2) * s]; })(%s)" % json.dumps([name, k]))
    t.click(p[0], p[1]); t.look()


z0 = t.js("for (let i = 0; i < 20; i++) render(1); TOWN.z")
bar('field of view', 40 / 60)
z1 = t.js("for (let i = 0; i < 60; i++) render(1); [SETTINGS.hFov, TOWN.z]")
t.check('the field of view is a bar: a press two thirds of the way along it is 110, and shows more of the world', z1[0] == 110 and z1[1] < z0, [z0, z1])
bar('field of view', 20 / 60)
t.check('and back at 90 the view is as it was', t.js("SETTINGS.hFov") == 90 and t.js("for (let i = 0; i < 20; i++) render(1); TOWN.z") == z0, t.js("[SETTINGS.hFov, TOWN.z]"))
press('set point of view')
pv = [t.js("SETTINGS.hPov")]
press('set point of view'); pv.append(t.js("SETTINGS.hPov")); press('set point of view'); pv.append(t.js("SETTINGS.hPov"))
t.check('the point of view: centred on you, looking ahead, or free', pv == ['ahead', 'free', 'centre'], pv)
QT = """(() => { const f = hQuestTrack; let n = 0; hQuestTrack = function () { n++; return f.apply(this, arguments); }; const o = UI.open; UI.open = null; try { render(1); } finally { hQuestTrack = f; UI.open = o; } return n; })()"""
q0 = [t.js("hQuestOn()"), t.js(QT)]
press('set quest popups')
q1 = [t.js("hQuestOn()"), t.js(QT)]
press('set quest popups')
t.check('quest popups are off until they are asked for', q0 == [False, 0] and q1[0] is True and q1[1] > 0 and t.js("hQuestOn()") is False, [q0, q1])
press('close settings')
t.check('and the settings close', not t.js("UI.open"))

# ---- the manual
press('manual')
w = t.js(WORDS)
t.check('the scroll opens a short manual', t.js("UI.open") == 'hman' and 'MANUAL' in ' '.join(w) and t.js("hManual().length") <= 12, w[:6])
t.shot('hearth_calm_manual.png')
press('close manual')

# ---- away from the town (the weather keeps off it)
far = t.js("""(() => { for (let d = 700; d < 2000; d += 60) for (const s of [1, -1]) { const x = hMid() + s * d, y = 184; if (!hFree(x, y, 6, 0) && !hInTown(x - hMid(), y) && hKindAt(x, y) !== HK.water) return [x, y]; } return null; })()""")
t.js("(" + TP + ")(%s)" % json.dumps(far))

# ---- lightning: seen where it will land, then landing (a few steps from the warden: dead under it nobody lives; its
# numbers are weather.py's)
t.js("HWX.k = 'storm'; HWX.nk = ''; HWX.amt = 1; HWX.t = 0; HWX.end = 1e9; HWX.boltT = 1e9; HWX.torAsk = false; HU.cmd.inv = 0")
hp0 = t.js("HU.cmd.hp")
t.js("HWX.hits.push({ x: HU.cmd.x + 30, y: HU.cmd.y, t: 0, at: 40, pts: null })"); t.step(25)
a = [t.js("HU.cmd.hp"), t.js("HWX.hits.length")]
t.shot('hearth_calm_strike.png')
t.step(20)
b = t.js("HU.cmd.hp")
t.check('lightning shows where it will land, then strikes: whoever stands a few steps off is hurt, and lives', a[0] == hp0 and a[1] == 1 and 20 < hp0 - b < 60, [hp0, a, b])
t.js("HU.cmd.hp = HU.cmd.maxhp; HWX.hits.push({ x: HU.cmd.x + 30, y: HU.cmd.y, t: 0, at: 40, pts: null })"); t.step(45)
r = t.js("[TOWN.log.filter(e => /lightning/i.test(e.text)).map(e => e.text), !!G.banner, HUI.toasts.length, HU.cmd.hp < HU.cmd.maxhp]")
t.check('whoever is struck finds in the chronicle what it was and how to see it coming, once a storm, and nothing pops up', len(r[0]) == 1 and 'glow' in r[0][0] and r[1:] == [False, 0, True], r)
t.js("HU.cmd.hp = HU.cmd.maxhp")

# ---- a tornado
tor = None
for i in range(12):
    tor = t.js("(() => { HWX.tor = null; HWX.torAsk = true; HWX.amt = 1; tick(); const T = HWX.tor; return T ? [Math.round(Math.hypot(T.x - HU.cmd.x, T.y - HU.cmd.y)), T.s, Math.round(T.x), Math.round(T.y)] : null; })()")
    if tor: break
if tor:
    t.step(300)
    m = t.js("[HWX.tor.s, Math.round(HWX.tor.x), Math.round(HWX.tor.y)]")
    t.check('a tornado forms far off, and grows before it moves', tor[0] > 200 and tor[1] < .01 and .3 < m[0] < .7 and m[1:] == tor[2:], [tor, m])
    t.js("HWX.tor.t = 700"); t.step(2); t.shot('hearth_calm_tornado.png')
else:
    t.check('a tornado forms far off, and grows before it moves', False, 'none formed')
t.js("HWX.tor = null; HWX.k = 'clear'; HWX.amt = 0; HWX.hits.length = 0; HWX.flash = 0; G.flash = 0"); t.step(5)

# ---- prey that can be caught
p = t.js("[HBST.stag.hp, HBST.doe.hp, HBST.hare.hp, HBST.fox.hp, Math.max(HBST.stag.spd, HBST.doe.spd, HBST.hare.spd, HBST.fox.spd)]")
t.check('deer, hares and foxes are slower than before, and fall to a few blows', p[:4] == [15, 12, 5, 8] and p[4] < 1.6, p)
t.check('a bear of the snows lives in the cold north', t.js("!!HBEAST.pbear && HBST.pbear.hp > HBST.bear.hp"))

# ---- tall grass, trodden flat, rising again
# (the nearest tuft with a clear straight walk to it from the west: nothing to be turned aside by on the way)
g = t.js("""(() => { const C = HC, u = HU.cmd; let best = null, bd = 1e9; for (let j = 0; j < (C.H >> 8); j++) for (let i = 0; i < (C.W >> 8); i++) for (const q of hNatChunk(i, j)) { if (q[2] !== 0) continue; let clear = true; for (let dx = -40; dx <= 16 && clear; dx += 3) if (hFree(q[1] + dx, q[0], 5, 0)) clear = false; if (!clear) continue; const d = Math.hypot(q[1] - u.x, q[0] - u.y); if (d < bd) { bd = d; best = q; } } return best; })()""")
if g:
    t.js("(" + TP + ")(%s)" % json.dumps([g[1] - 40, g[0]]))
    t.js("(() => { keys.KeyD = true; for (let i = 0; i < 40; i++) tick(); keys.KeyD = false; render(1); })()")
    n = t.js("(window.__trod = [...HNAT.flat.keys()]).length")
    t.shot('hearth_calm_grass.png')
    t.js("for (const f of HNAT.flat.values()) f[0] -= f[2] + 1")   # (as though minutes had gone by)
    # (that very grass: what somebody else out there treads meanwhile lies flat for as long again)
    up = t.until("!__trod.some(k => HNAT.flat.has(k))", 400, 20)
    t.check('tall grass walked through lies flat, and rises again in a few minutes', n > 0 and up, [n, t.js("[__trod.filter(k => HNAT.flat.has(k)).length, HNAT.flat.size]")])
else:
    t.check('tall grass walked through lies flat, and rises again in a few minutes', False, 'no grass found')

# ---- a berry bush, picked
br = t.js("""(() => { const n = HC.nodes.find(q => q.k === 'berry' && hNodeLeft(q) === HNODE.berry.of && !hNodeTown(q)); if (!n) return null; const a = hNodeLook(n); hNodeTake(n); const b = hNodeLook(n); while (hNodeLeft(n) > 0) hNodeTake(n); return [a, b, hNodeLook(n), n.x, n.y]; })()""")
t.check('a bush loses its berries as they are picked, and stands bare', br and br[0] == 2 and br[1] == 20 and br[2] == 21, br)

# ---- ore wants a pickaxe
o = t.js("""(() => { const n = HC.nodes.find(q => q.k === 'ore' && hNodeLeft(q) > 0 && !hNodeTown(q)); if (!n) return null; const u = HU.cmd; u.x = u.px = n.x; u.y = u.py = n.y + 8; HS.gear.t = 0; hNearScan(); const a = HWD.near && HWD.near.label;
  HS.gear.t = 1; hNearScan(); const b = HWD.near && HWD.near.label; HS.gear.t = 0; return [a, b]; })()""")
t.check('ore cannot be mined without a pickaxe', o and o[0] == 'it wants a pickaxe' and o[1] != o[0], o)
t.js("(" + TP + ")(%s)" % json.dumps(far))

# ---- a lake: swimming, and drowning
t.check('a new town has lakes in it', t.js("HS.v27") == 1, t.js("HS.v27"))
lk = t.js("""(() => { const C = HC, tw = C.tw; for (let j = 2; j < C.th - 2; j++) for (let i = 2; i < tw - 2; i++) { const o = j * tw + i; if (C.k[o] !== HK.water || C.k[o + tw] === HK.water) continue; const lx = i * 16 + 8, ly = j * 16 + 8; if (hMapAt(C.wt, lx, ly) < 220) continue; const x = C.x0 + lx, y = C.y0 + ly + 22; let deep = 0; for (let d = 0; d < 110 && !deep; d += 4) { const w = hDepthAt(x, C.y0 + ly - d); if (d > 8 && w <= 0) break; if (w >= 9) deep = 1; }   // (deep further in, with water all the way to it)
      if (deep && !hFree(x, y, 5, 0) && C.k[o - tw] === HK.water && C.k[o - 2 * tw] === HK.water) return [x, y]; } return null; })()""")
if lk:
    t.js("(" + TP + ")(%s)" % json.dumps(lk))
    # (in from the bank: wading, lower at every step, and swimming from where it is deep: tests/hearth/water.py)
    r = t.js("(() => { keys.KeyW = true; let n = 0; while (n < 600 && !HSWIM.in) { tick(); n++; } keys.KeyW = false; render(1); return [HSWIM.in, HSWIM.sink, n]; })()")
    t.check('the warden wades into deep water and swims', r[0] is True, r)
    t.shot('hearth_calm_swim.png')
    r = t.js("(() => { for (let i = 0; i < 200; i++) tick(); render(1); return [HU.cmd.hp, HWD.fall]; })()")
    t.check('kept still in deep water, the warden sinks and drowns', r[0] <= 0 and r[1] > 0, r)
else:
    t.check('the warden wades into deep water and swims', False, 'no lake found')
    t.js("hWound(HU.cmd, HU.cmd.hp + 999, null, 'storm')")

# ---- the end of a life, in a world with unlimited lives (as the tests forge theirs: helpers/hearth.py)
t.until("UI.open === 'hdead'", 600, 10)
tg = [q[0] for q in t.tags()]
w = t.js(WORDS)
t.check('a fall ends on a screen of its own; with unlimited lives it offers to wake you', t.js("UI.open") == 'hdead' and 'btn:wake up' in tg and 'btn:exit' in tg and 'YOU DIED' in w, [tg, w])
t.shot('hearth_calm_dead.png')
press('wake up')
t.check('and you wake by the fire', not t.js("UI.open") and t.js("HU.cmd.hp") > 0 and not t.js("HSWIM.in"), t.js("[UI.open, HU.cmd.hp, Math.round(HU.cmd.x - hMid()), Math.round(HU.cmd.y)]"))

# ---- the home page: CONTROLS, and a new world, hardcore
t.js("quitToTitle()"); t.pg.wait_for_function("G.state === 'title'", timeout=20000)
t.look()
press('CONTROLS')
w = t.js(WORDS)
t.check('on the home page CONTROLS shows the keys, a word for each', t.js("HCALM.ctl") == 1 and 'W A S D' in w and 'move' in w, w[:10])
t.shot('hearth_calm_controls.png')
# (every word on it clear of the next: 'throw a stone' is longer than the room the card once gave a word, and ran into the
# key of the second column. In the window as it is, and in one dragged thin and one dragged low)
for size in [(1280, 720), (640, 900), (800, 600), (520, 700)]:
    t.resize(*size); t.look(); at = t.js(CTL_AT)
    t.check('%dx%d: on the CONTROLS card no word runs into the key beside it, off the page or under its close button' % size, at[0] >= 40 and not at[1] and not at[2], at)
t.resize(1280, 720); t.look()
press('close controls')
t.js("HCALM.ask = 'host'"); t.look()
tg = [q[0] for q in t.tags()]
t.check('a world hosted with no town yet asks first: hardcore, or unlimited lives', 'btn:hardcore' in tg and 'btn:unlimited' in tg, tg)
t.js("HCALM.ask = ''"); t.look()
press('NEW TOWN')
t.check('NEW TOWN opens the forge', t.js("G.state") == 'create', t.js("G.state"))
tg = [q[0] for q in t.tags()]
t.check('the forge asks how many lives, and it is hardcore unless chosen otherwise', 'btn:HARDCORE' in tg and 'btn:UNLIMITED' in tg and t.js("FORM.hard") == 1, [tg, t.js("FORM.hard")])
t.shot('hearth_calm_forge.png')
press('FORGE WORLD')
t.pg.wait_for_function(IN_PLAY, timeout=60000); t.js("G.manual = true"); t.step(20)
wid = t.js("WORLD.id")
t.check('the new world is hardcore', t.js("HS.hard") == 1 and t.js("hHardOn()") is True and wid != '', [t.js("HS.hard"), wid])
t.js("saveWorld(true)")
t.js("HU.cmd.inv = 0; hWound(HU.cmd, HU.cmd.hp + 999, null, 'storm')")
t.until("UI.open === 'hdead'", 600, 10)
tg = [q[0] for q in t.tags()]
w = t.js(WORDS)
gone = t.js("!SAVE.list.some(m => m && m.id === %s)" % json.dumps(wid))
t.check('a fall in a hardcore world: the world is gone, and there is no waking', 'btn:exit' in tg and 'btn:wake up' not in tg and 'THE WORLD IS GONE' in w and gone and t.js("WORLD.id") == '', [tg, w, gone])
t.shot('hearth_calm_gone.png')
press('exit')
t.check('EXIT goes back to the home page', t.until("G.state === 'title'", 200, 10) or t.js("G.state") == 'title', t.js("G.state"))
t.done()
