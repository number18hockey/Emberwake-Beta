# Upgrades you can see (brief 5.9): two cheap things are learned at the fire before there is a moot hall (LAMPLIGHTERS,
# PACK FRAMES); each card says what it does here, in numbers; and each upgrade is seen in the town once learned: two
# logs on a woodcutter's shoulder (IRON AXES), furrows and a plough in the fields (THE IRON PLOUGH), lamps out along the
# road lit at dusk by the lamplighter (LAMPLIGHTERS), a frame on the warden's back (PACK FRAMES).
import os, sys, json
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(HERE, 'helpers'))
from hearth import Town, shot

t = Town()
LOT = "((k, kind, lv) => { HS.lots[k] = { k: kind, lv, up: 0, b: 0, seed: 5, acc: 0 }; delete HS.ruins[k]; hDirty(); hAssign(); return 1; })"
AT = "(c => { G.clock = c; for (let i = 0; i < 3; i++) tick(); render(1); return G.dn; })"
t.js("HS.fire = 2; HS.fuel = 1; HS.low = 0; Object.assign(HS.stock, { wood: 200, stone: 100, food: 100, iron: 0 }); HS.nextRaid = 1e12; HS.come = 1e12; HSITE.ambT = 1e15; HBESTS.t = 1e12; G.clock = .3")
t.step(10)
E = t.js("BALANCE_CONFIG.seen")
t.check('their prices and the fire they want are numbers in BALANCE_CONFIG.seen', E['early'] == {'lamps': {'wood': 30, 'stone': 10}, 'packs': {'wood': 25, 'food': 15}} and E['fire'] == 2, E)

# ---------------- learned at the fire, before the moot hall ----------------
t.check('no moot hall yet', t.js("hHallLv()") == 0)
t.key('KeyU'); t.step(2)
t.js("(() => { const out = []; const _t = textS, _d = drawText; window.__said = out; window.textS = function (c, s, ...a) { out.push(String(s)); return _t(c, s, ...a); }; window.drawText = function (c, s, ...a) { out.push(String(s)); return _d(c, s, ...a); }; return 1; })()")
t.look()
said = t.js("__said.splice(0)")
tags = dict((q[0], q[1:]) for q in t.tags())
t.check("U: the council's page says the elders sit at the fire, and what they can learn there", 'THE ELDERS SIT AT THE FIRE' in said and any('LAMPLIGHTERS and PACK FRAMES' in s for s in said), [s for s in said if 'ELDERS' in s or 'learn' in s][:4])
t.check('LAMPLIGHTERS and PACK FRAMES take a click; IRON AXES still wants the hall', 'btn:learn lamps' in tags and 'btn:learn packs' in tags and 'btn:learn axes' not in tags, [k for k in tags if k.startswith('btn:learn')])
t.shot('seen_council.png')
# (the card's tip: what it does here)
t.pg.mouse.move(*tags['btn:learn lamps']); t.look()
tip = t.js("(TOWN.tip || []).map(l => l[0])")
t.check("LAMPLIGHTERS' card says what it does here, in numbers, and what will be seen", any(s.startswith('here: a wanderer about every') for s in tip) and any('more lamps' in s for s in tip) and any(s.startswith('you will see it:') for s in tip), tip)
t.pg.mouse.move(*tags['btn:learn packs']); t.look()
tip = t.js("(TOWN.tip || []).map(l => l[0])")
cap = t.js("hPackCap()")
t.check("PACK FRAMES' card: what your pack holds now, and once it is learned", ('here: %d in your pack now, %d once learned' % (cap, round(cap * 1.5))) in ' '.join(tip), [cap, tip])
w0 = t.js("HS.stock.wood")
t.click(*tags['btn:learn lamps'])
r = t.js("(() => ({ res: HS.res && HS.res.id, wood: HS.stock.wood, stone: HS.stock.stone }))()")
t.check('a click: the elders set to work on LAMPLIGHTERS, for wood and stone (no iron)', r['res'] == 'lamps' and w0 - r['wood'] == 30, [w0, r])
t.key('Escape'); t.step(2)
r = t.js("(() => { const p0 = HS.res.p; for (let i = 0; i < 600; i++) tick(); return [p0, HS.res && HS.res.p]; })()")
t.check('the work goes on without a hall', r[1] > r[0], r)
t.js("HS.res.p = .9999"); t.until("hTech('lamps')", 200, 5)
t.check('and LAMPLIGHTERS is learned', t.js("!!hTech('lamps')"))

# ---------------- LAMPLIGHTERS: lamps along the road, lit at dusk ----------------
r = t.js("hVilLamps().filter(l => l.id[0] === 'r').map(l => [l.id, Math.round(l.x - hMid())])")
t.check('lamps out along the road past each end of the street: %d each way' % E['lamps'], len(r) == E['lamps'] * 2 and sum(1 for q in r if q[1] < 0) == E['lamps'], r)
t.js(AT + "(.3)"); t.step(5)
t.js("(() => { HVIL.lit = {}; HVIL.ppl = []; HVIL.first = 0; return 1; })()")
t.js(AT + "(.58)")
ok = t.until("hVilLamps().every(l => HVIL.lit[l.id])", 12000, 25)
r = t.js("[Object.keys(HVIL.lit).filter(k => k[0] === 'r').length, hVilRoute().map(l => l.id).filter(k => k[0] === 'r').length]")
t.check('at dusk the lamplighter goes out along the road and lights them, with the rest', ok and r[0] == E['lamps'] * 2 and r[1] == E['lamps'] * 2, [ok, r])
t.js("(() => { G.clock = .85; const c = HU.cmd; c.x = hGateX(1) + 40; c.y = HPLAN.n + 24; c.tx = c.x; c.ty = c.y; for (let i = 0; i < 3; i++) tick(); return 1; })()"); t.js("for (let i = 0; i < 90; i++) render(1)")
t.shot('seen_road_lamps.png')

# ---------------- PACK FRAMES: on your back ----------------
t.js(AT + "(.3)"); t.js("Object.assign(HS.stock, { wood: 40, food: 40 })")
t.key('KeyU'); t.step(2); t.look()
tags = dict((q[0], q[1:]) for q in t.tags())
if 'btn:learn packs' in tags: t.click(*tags['btn:learn packs'])
t.check('PACK FRAMES: a click, and the elders set to work on it', t.js("HS.res && HS.res.id") == 'packs', t.js("JSON.stringify(HS.res)"))
t.key('Escape'); t.step(2)
FRAME = "(() => { let n = 0; const c = HU.cmd; c.st = 'idle'; const ctx = cv.getContext('2d'), f = ctx.fillRect; ctx.fillRect = function (...a) { n++; return f.apply(this, a); }; const _p = hPackFrameDraw; window.hPackFrameDraw = function (...a) { const n0 = n; _p(...a); window.__fr = n - n0; }; window.__fr = -1; render(1); ctx.fillRect = f; window.hPackFrameDraw = _p; return window.__fr; })()"
r0 = t.js(FRAME)
c0 = t.js("hPackCap()")
t.js("HS.res.p = .9999"); t.until("hTech('packs')", 200, 5)
t.js("HS.pack.wood = 6")
r1 = t.js(FRAME)
t.check('learned: a frame of poles on the warden\'s back, with the load lashed on, and the pack holds half as much again', r0 == 0 and r1 >= 6 and t.js("hPackCap()") == round(c0 * 1.5), [r0, r1, c0, t.js("hPackCap()")])

# ---------------- IRON AXES and THE IRON PLOUGH (learned in the hall: set here) ----------------
t.js("for (let i = 0; i < 4; i++) hFolkCome()"); t.js(LOT + "('1s', 'lumber', 1)"); t.js(LOT + "('-1s', 'farm', 1)"); t.step(5)
r = t.js("""(() => { const f = HS.folk.find(q => q.job === '1s'); if (!f) return null; f.carry = 'wood'; const a = hCarryOf(f) === HCARRY.wood; HS.tech.axes = 1; const b = hCarryOf(f), two = b !== HCARRY.wood && !!b && !!b.icon; delete HS.tech.axes; f.carry = null; return [a, two]; })()""")
t.check('IRON AXES: a woodcutter carries two logs on the shoulder, not the bundle', r == [True, True], r)
r = t.js("""(() => { const L = HS.lots['-1s'], A = hearthSprite('farm', L.lv, L.seed), a = A.cv.toDataURL(); HS.tech.plough = 1; for (let i = 0; i < 40; i++) tick(); const B = hearthSprite('farm', L.lv, L.seed), b = B.cv.toDataURL();
  const k = 6, q = document.createElement('canvas'); q.id = 'seenFarm'; q.width = (A.w + B.w + 12) * k; q.height = max(A.h, B.h) * k; const c = q.getContext('2d'); c.imageSmoothingEnabled = false; c.fillStyle = '#20202a'; c.fillRect(0, 0, q.width, q.height);
  c.drawImage(A.cv, 0, 0, A.w * k, A.h * k); c.drawImage(B.cv, (A.w + 12) * k, 0, B.w * k, B.h * k); q.style.cssText = 'position:fixed;left:20px;top:60px;z-index:99;border:2px solid #fff;width:' + q.width + 'px;height:' + q.height + 'px'; document.body.appendChild(q);
  return [a !== b, a.length > 100]; })()""")
t.check('THE IRON PLOUGH: the field is drawn again, ploughed in furrows, the plough at the end of the rows', r == [True, True], r)
t.pg.locator('#seenFarm').screenshot(path=shot('seen_fields.png'))
t.js("document.getElementById('seenFarm').remove()")

# ---------------- kept ----------------
t.js("(() => { G.dirty = true; saveWorld(true); return 1; })()")
t.reload()
r = t.js("[!!hTech('lamps'), !!hTech('packs'), hVilLamps().filter(l => l.id[0] === 'r').length, hTechOf('lamps').c.iron | 0]")
t.check('read back: what was learned, the lamps on the road, and the prices with no iron', r == [True, True, E['lamps'] * 2, 0], r)
t.done()
