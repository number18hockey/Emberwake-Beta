# Spells explained (brief 3.7). A spell that does not go says why over the warden: what essence it needs (the bar
# flashes), when it is ready, TOO FAR (nothing spent, and the ring of its reach shows), nothing on that key (and where
# the grimoire is). A bolt thrown at a foe flies on past it to its reach and a little more, and one that meets nobody
# says MISS. A bolt a shield takes says BLOCKED, and the third in a short while staggers the shield-bearer and leaves the
# guard open (GUARD BROKEN): the next one lands. While Z is held a ring of the reach lies on the ground, with a line to
# the pointer. On the strip, a spell the essence will not pay for shows its cost in red, every cost is ticked on the
# essence bar, the bar reads ESSENCE under the pointer, and an empty slot names the grimoire's key (F). The first hard
# fight with the bolt to hand says PRESS Z, once (and the slot calls); the first ignition or shatter that could be made
# is explained, once. Every bolt that does no harm says why.
import os, sys, json
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(HERE, 'helpers'))
from hearth import Town

OUT = """(() => { const c = HU.cmd, far = (x, y, list, k) => list.every(s => Math.hypot(s.x - x, s.y - y) > s.r + k), about = [];
  for (let dy = -80; dy <= 80; dy += 20) for (let dx = -80; dx <= 200; dx += 20) about.push([dx, dy]);
  const open = (x, y, trees) => hInCountry(x, y, 260) && [[0, 0], [70, 0], [-70, 0], [0, 50], [0, -50], [150, 60], [150, -60], [260, 0]].every(([dx, dy]) => hFree(x + dx, y + dy, 8, 0) === 0) && (trees || about.every(([dx, dy]) => hKindAt(x + dx, y + dy) !== HK.wood));
  const ok = (x, y, k, trees) => Math.abs(x - hMid()) > hTownHalf() + 200 && open(x, y, trees) && far(x, y, HC.sites, k) && far(x, y, HC.wild || [], k);
  const P = []; for (let y = HC.y0 + 160; y < HC.y0 + HC.H - 160; y += 40) for (let x = HC.x0 + 160; x < HC.x0 + HC.W - 160; x += 40) P.push([x, y, Math.hypot(x - hMid(), (y - 300) * 2)]);
  P.sort((a, b) => a[2] - b[2]); let at = null; for (const [k, trees] of [[420, 0], [320, 0], [220, 0], [220, 1]]) if (!at) at = P.find(([x, y]) => ok(x, y, k, trees));
  if (!at) throw new Error('no open ground anywhere out in the country');
  const [x, Y] = at; c.x = c.px = x; c.y = c.py = Y; c.hp = c.maxhp; c.st = 'idle'; c.inv = 1e9; TOWN.camX = c.x; TOWN.camY = c.y; TOWN.snap = 1; HBESTS.t = 1e12;
  for (const u of HU.list) if (u.team !== 0 && !u.gone && Math.hypot(u.x - c.x, u.y - Y) < 700) u.gone = true; hGridBuild(); return [x, Y]; })()"""
# a foe that stands where it is put and does nothing: [kind, dx, dy] (kind: a raider's class, or a creature's)
STILL = """([k, dx, dy]) => { const c = HU.cmd, f = HRK[k] ? hRaider(k, c.x + dx, c.y + dy, 9, 1, 0, 0, { name: 'an outlaw' }) : hCre(k, c.x + dx, c.y + dy, {}); f.brain = () => {}; f.calm = 0; f.lurk = f.sneak = 0; f.dodge = 0; f.ang = Math.atan2(c.y - f.y, c.x - f.x); return f.id; }"""
BY_ID = "HU.list.find(u => u.id === %d)"
POPS = "TOWN.pops.map(p => p.text)"

t = Town()
t.js("HS.fire = 1; HS.fuel = 1; HBESTS.t = 1e12; HS.nextRaid = 1e12; HS.come = 1e12; G.clock = .4; HSITE.ambT = 1e15"); t.step(20)
r = t.js("[HS.witch.known.slice(), HS.witch.slot.slice(), BALANCE_CONFIG.spell, HSPELL.bolt.rng]")
t.check('lit, the hearth teaches the ember bolt and puts it on Z; the numbers are in BALANCE_CONFIG.spell', 'bolt' in r[0] and r[1][0] == 'bolt' and r[2]['guard']['n'] == 3 and r[2]['fly'] > 0, r)
R = r[3]
t.js(OUT); t.step(4)
t.js("HS.told.hints = {}; HFH.hint = null; HFH.hintT = -1e9; G.banner = null; G.bannerQ.length = 0; G.says = []; G.sayCur = null")

# ---------------- PRESS Z: the first hard fight, once ----------------
lone = t.pg.evaluate(STILL, ['thief', 90, 0])
t.js("(() => { for (let i = 0; i < 70; i++) tick(); return 1; })()")
r = t.js("[hHardFight(HU.cmd), HFH.hint && HFH.hint.key, HS.told.pressZ | 0]")
t.check('a fight that is not hard says nothing of Z', not r[0] and r[1] != 'bolt' and not r[2], r)
t.js("%s.gone = true" % (BY_ID % lone))
ids = [t.pg.evaluate(STILL, ['brute', 70 + i * 14, -30 + i * 20]) for i in range(4)]
t.js("(() => { for (let i = 0; i < 70; i++) tick(); return 1; })()")
r = t.js("[hHardFight(HU.cmd), HFH.hint && HFH.hint.key, HFH.hint && HFH.hint.text, HS.told.pressZ | 0, hSlotCall(0)]")
t.check('the first hard fight, the bolt to hand and the essence for it: PRESS Z, said once, and the Z slot calls', r[0] and r[1] == 'bolt' and r[2].startswith('PRESS Z: an ember bolt') and r[3] == 1 and r[4], r)
t.js("render(1)"); t.shot('spells_pressz.png')
t.js("HFH.hint = null; HFH.hintT = -1e9; (() => { for (let i = 0; i < 70; i++) tick(); return 1; })()")
r = t.js("[HFH.hint && HFH.hint.key]")
t.check('and not again', r[0] != 'bolt', r)
for i in ids:
    t.js("%s.gone = true" % (BY_ID % i))
t.step(4)

# ---------------- a cast that does not go says why ----------------
r = t.js("""(() => { HWITCH.cd = {}; HS.witch.ess = 3; TOWN.pops.length = 0; HSPX.said = {}; const n0 = HU.projs.length, ok = hCastSlot(0, true); return [ok, HU.projs.length - n0, %s, HU.t - HWITCH.lowT]; })()""" % POPS)
t.check('without the essence for it: nothing thrown, the bar flashes, and it is said what it needs (NEEDS 8 ESSENCE)', r[0] is False and r[1] == 0 and 'NEEDS 8 ESSENCE' in r[2] and r[3] < 5, r)
r = t.js("""(() => { HS.witch.ess = 60; HWITCH.cd.bolt = 30; TOWN.pops.length = 0; HSPX.said = {}; const ok = hCastSlot(0, true); HWITCH.cd = {}; return [ok, %s]; })()""" % POPS)
t.check('while it cools: when it will be ready (READY IN 0.5s)', r[0] is False and 'READY IN 0.5s' in r[1], r)
r = t.js("(() => { TOWN.pops.length = 0; HSPX.said = {}; pressed.KeyX = true; tick(); return %s; })()" % POPS)
t.check("a key with nothing on it says so, and where the grimoire is: 'NOTHING ON X: THE GRIMOIRE (F)'", 'NOTHING ON X: THE GRIMOIRE (F)' in r, r)

# ---------------- TOO FAR: nothing spent, the ring shows ----------------
far = t.pg.evaluate(STILL, ['brute', R + 50, 0])
# (the view leans toward the pointer: the pointer is first brought into the view, on the foe's side, then put on the
# foe, and put again until the view has settled)
t.pg.mouse.move(900, 380); t.step(30)
for _ in range(6):
    p = t.js("(() => { const f = %s; render(1); const b = cv.getBoundingClientRect(), k = b.width / cv.width; return [b.left + (f.x - TOWN.vl) * TOWN.z * k, b.top + (f.y - 8 - TOWN.vt) * TOWN.z * k]; })()" % (BY_ID % far))
    t.pg.mouse.move(p[0], p[1]); t.step(15)
r = t.js("(() => { const f = %s; return Math.round(Math.hypot(TOWN.mx - f.x, TOWN.my - f.y + 8)); })()" % (BY_ID % far))
t.check('(the pointer rests on the far foe)', r < 12, r)
t.js("HWITCH.cd = {}; HS.witch.ess = 60; TOWN.pops.length = 0; HSPX.said = {}; window.__n0 = HU.projs.length")
t.key('z'); t.step(2)
r = t.js("(() => { const _a = hAimDraw; let ring = 0; window.hAimDraw = function () { ring = _a.apply(this, arguments); return ring; }; render(1); window.hAimDraw = _a; return [HU.projs.length - __n0, Math.round(HS.witch.ess), %s, ring]; })()" % POPS)
t.check('Z at a foe past the reach: not thrown, nothing spent, TOO FAR, and the ring of its reach on the ground', r[0] == 0 and r[1] >= 59 and 'TOO FAR' in r[2] and r[3] == R, r)
t.shot('spells_toofar.png')
r = t.js("(() => { HWITCH.cd = {}; TOWN.pops.length = 0; HSPX.said = {}; const n0 = HU.projs.length, ok = hCastSlot(0, true); return [ok, HU.projs.length - n0, %s]; })()" % POPS)
t.check('and on a press of its slot (or a phone) with the only foe past the reach: TOO FAR as well', r[0] is False and r[1] == 0 and 'TOO FAR' in r[2], r)
t.js("%s.gone = true" % (BY_ID % far))

# ---------------- the ring while Z is held ----------------
r = t.js("""(() => { const _a = hAimDraw; let ring = 0; window.hAimDraw = function () { ring = _a.apply(this, arguments); return ring; }; HSPX.aimT = -1e9; keys.KeyZ = true; render(1); const a = ring; keys.KeyZ = false; ring = 0; render(1); const b = ring; window.hAimDraw = _a; return [a, b]; })()""")
t.check('while Z is held, the ring of its reach (and a line to the pointer); let go, none', r[0] == R and r[1] == 0, r)

# ---------------- MISS: thrown at a foe who stepped out of it ----------------
f = t.pg.evaluate(STILL, ['brute', 110, 0])
r = t.js("""(() => { const f = %s; tick(); render(1); HWITCH.cd = {}; HS.witch.ess = 60; TOWN.pops.length = 0; const ok = hCastSlot(0, true), p = HU.projs[HU.projs.length - 1]; const reach = Math.round(Math.hypot(p.tx - p.sx, p.ty - p.sy));
  f.y += 70; f.py = f.y; let n = 0; while (HU.projs.includes(p) && n < 200) { tick(); render(1); n++; } return [ok, reach, %s, f.hp === f.maxhp]; })()""" % (BY_ID % f, POPS))
t.check('a bolt thrown at a foe flies on past it, out to its reach and a little more; one that meets nobody says MISS', r[0] and abs(r[1] - (R + 30)) <= 3 and 'MISS' in r[2] and r[3], r)
t.js("%s.gone = true" % (BY_ID % f))

# ---------------- BLOCKED, and the guard broken ----------------
s = t.pg.evaluate(STILL, ['shield', 100, 0])
t.js("(() => { const s = %s; s.hp = s.maxhp = 400; return s.sh; })()" % (BY_ID % s))
BOLT = """(() => { const s = %s; tick(); render(1); HWITCH.cd = {}; HS.witch.ess = 60; TOWN.pops.length = 0; HSPX.said = {}; s.ang = Math.atan2(HU.cmd.y - s.y, HU.cmd.x - s.x); const h0 = s.hp, _r = Math.random; Math.random = () => 0;
  const ok = hCastSlot(0, true), p = HU.projs[HU.projs.length - 1]; let n = 0; while (HU.projs.includes(p) && n < 120) { tick(); render(1); n++; } Math.random = _r; return [ok, Math.round(h0 - s.hp), %s, s.st, (s.shOff | 0) > HU.t]; })()""" % (BY_ID % s, POPS)
a = [t.js(BOLT) for _ in range(3)]
t.check('a bolt a shield takes says BLOCKED (and does no harm)', a[0][0] and a[0][1] == 0 and 'BLOCKED' in a[0][2] and a[1][1] == 0 and 'BLOCKED' in a[1][2], a[:2])
t.check('the third in a short while: GUARD BROKEN, the shield-bearer staggered and the guard open', 'GUARD BROKEN' in a[2][2] and a[2][3] == 'stun' and a[2][4], a[2])
b = t.js(BOLT)
t.check('and the next bolt lands', b[0] and b[1] >= 8 and 'BLOCKED' not in b[2], b)
t.js("%s.gone = true" % (BY_ID % s))

# ---------------- the strip: costs, the essence bar ----------------
r = t.js("""(() => { HS.witch.ess = 3; HWITCH.cd = {}; const got = []; const _d = drawText; window.drawText = function (c, s, x, y, col) { got.push([String(s), col]); return _d.apply(this, arguments); }; const _e = hEssTicks; let ticks = 0; window.hEssTicks = function () { ticks++; return _e.apply(this, arguments); };
  render(1); window.drawText = _d; window.hEssTicks = _e; HS.witch.ess = 60; return [got.some(g => g[0] === '8' && g[1] === '#ff6b6b'), ticks, HSPX.strip]; })()""")
t.check("a spell the essence will not pay for shows its cost in red on its slot, and the costs are ticked on the essence bar", r[0] and r[1] >= 1 and r[2], r)
S = r[2]
q = t.js("(() => { const b = cv.getBoundingClientRect(), k = b.width / cv.width * VS.ui; return [b.left + (%d + 50) * k, b.top + (%d + 19) * k, b.left + (%d + 3 + 39 + 18) * k, b.top + (%d + 9) * k]; })()" % (S[0], S[1], S[0], S[1]))
t.pg.mouse.move(q[0], q[1]); t.js("TOWN.tip = null; render(1); render(1)")
r = t.js("TOWN.tip && TOWN.tip.map(l => l[0])")
t.check('under the pointer, the bar reads ESSENCE (and says the marks are what each spell costs)', bool(r) and r[0].startswith('ESSENCE') and any('marks' in l for l in r), r)
t.pg.mouse.move(q[2], q[3]); t.js("TOWN.tip = null; render(1); render(1)")
r = t.js("TOWN.tip && TOWN.tip.map(l => l[0])")
t.check("an empty slot names the grimoire's key: (F), not (B)", bool(r) and r[0] == 'AN EMPTY SLOT' and '(F)' in r[1], r)
t.shot('spells_strip.png')

# ---------------- ignition and shatter, explained once ----------------
f = t.pg.evaluate(STILL, ['brute', 90, 0])
t.js("(() => { const f = %s; f.ws = f.ws || {}; f.ws.hex = HU.t + 900; HFH.hint = null; HFH.hintT = -1e9; for (let i = 0; i < 40; i++) tick(); return 1; })()" % (BY_ID % f))
r = t.js("[HFH.hint && HFH.hint.key, HFH.hint && HFH.hint.text, HS.told.ignite | 0]")
t.check('the first time an ignition could be made (a hexed foe, and fire to hand): IGNITION, and how', r[0] == 'ignite' and r[1].startswith('IGNITION:') and r[2] == 1, r)
t.js("(() => { const f = %s; f.ws.hex = 0; f.ws.chill = HU.t + 900; HFH.hint = null; HFH.hintT = -1e9; for (let i = 0; i < 40; i++) tick(); return 1; })()" % (BY_ID % f))
r = t.js("[HFH.hint && HFH.hint.key, HFH.hint && HFH.hint.text, HS.told.shatter | 0]")
t.check('the first time a shatter could be made (a chilled foe): SHATTER, and how', r[0] == 'shatter' and r[1].startswith('SHATTER:') and r[2] == 1, r)
t.js("(() => { const f = %s; f.ws.hex = HU.t + 900; HFH.hint = null; HFH.hintT = -1e9; for (let i = 0; i < 40; i++) tick(); return 1; })()" % (BY_ID % f))
r = t.js("[HFH.hint && HFH.hint.key]")
t.check('each said once', r[0] not in ('ignite', 'shatter'), r)
t.done()
