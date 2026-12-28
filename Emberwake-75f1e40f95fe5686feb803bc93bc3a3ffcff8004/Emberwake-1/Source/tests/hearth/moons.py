# The blood moon (brief 9.4, 9.5, 9.9: game/16-hearth/85-moon.js, the moon's lines of 62-endgame.js; its numbers in
# BALANCE_CONFIG.moon, and raid.riftQuiet). Checked here: the banner at the rising says who really rides with the dark
# (a warden by name once their raid is on the road; with every rival at peace, that none does; a raid already on the
# field is the moon's own, and no second comes that night); the feed warns the evening before, once ('Tomorrow night
# the moon rises red.'), and nothing on the HUD writes it, on the day or while it is up (kept plain: 63-calm.js): a red
# moon stands in the place of the day's sun on the top bar, from that evening until it sets, and says it when pointed at;
# it lasts until the hour it states (dawn), not past it, a day's turning or a jump of the clock (THE ROAD) does not end
# it early or leave it up; at BEACON the dark comes in howls (each named by its banner, the last with the hollow warden),
# split between the hearth, the houses and the store, with a wraith for the fire (no arrow points to it), and the field
# never stands empty a minute: a lone warden loses a third of the fire or a roof, a town with three soldiers and a tower
# holds it, and the card says how it went; posted soldiers answer a wraith let stand at the fire, and one at a house
# struck often enough; and over days 3 to 7 no raid starts within half a day of a rift opening or the day before the
# moon, while the war table's head (by keys, and on a phone by touch) says when the next raid, the next moon and the
# rift are.
import os, sys, json
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(HERE, 'helpers'))
from hearth import TIP, TROUBLE, Town
BOT = open(os.path.join(HERE, 'helpers', 'fightbot.js')).read()

# (each night's dice are set from its number, as captain.py sets its fights')
SEED = "(s => { let a = s >>> 0; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let q = a; q = Math.imul(q ^ (q >>> 15), q | 1); q ^= q + Math.imul(q ^ (q >>> 7), q | 61); return ((q ^ (q >>> 14)) >>> 0) / 4294967296; }; return 1; })"
# a quiet country (nothing else comes to the gate), the field cleared, and a count of every raid that starts
HELP = """(() => { window.hSitesTick = () => {}; window.hWayTick = () => {}; window.hWildTick = () => {}; HBESTS.t = 1e12; HSITE.ambT = 1e15; HS.come = 1e12;
  window.CLEAR = () => { for (const u of HEND.horde) u.gone = true; HEND.horde.length = 0; if (HS.raid) { for (const u of HS.raid.units) u.gone = true; HS.raid = null; } for (const u of HU.list) if (u.team !== 0 && u !== HU.cmd) u.gone = true; G.banner = null; G.bannerQ.length = 0; G.banner = null; TOWN.report = null; TOWN.repq = []; TOWN.ask = null; for (const r of HS.rivals) r.owe = null; };   // (the scene cleared between scripted nights: a rider's question left waiting would hold every banner back)
  window.__army = HS.army.map(a => Object.assign({}, a, { u: null }));   // (the grown town's soldiers, to stand up again where a night needs them)
  window.__starts = []; const b = hRaidBegan; hRaidBegan = function (R) { window.__starts.push([worldDays(), hTownDay(), +hDayPhase().toFixed(3), HS.endg && HS.endg.moon ? 1 : 0, R.ri]); return b.apply(this, arguments); };
  window.__said = []; const hs = hSay; hSay = function (text) { window.__said.push(String(text)); return hs.apply(this, arguments); }; window.SAID = s => window.__said.filter(x => x === s).length;   // (every line said: the chronicle folds repeats)
  window.HUDW = () => { const o = textC, got = []; window.textC = function (c, s) { got.push(String(s)); return o.apply(this, arguments); }; try { render(1); } finally { window.textC = o; } return got.filter(s => /MOON|WRAITH/.test(s)); };
  return 1; })()"""
# every word drawn in a picture, with where (as map.py reads the board)
DRAWN = """(() => { if (!window.__dt) { window.__dt = drawText; window.__ts = textS; window.__to = textO;
  drawText = function (c, s, x, y, ...a) { if (window.__on) window.__at.push([String(s), x, y]); return window.__dt.call(this, c, s, x, y, ...a); };
  textS = function (c, s, x, y, ...a) { if (window.__on) window.__at.push([String(s), x, y]); return window.__ts.call(this, c, s, x, y, ...a); };
  textO = function (c, s, x, y, ...a) { if (window.__on) window.__at.push([String(s), x, y]); return window.__to.call(this, c, s, x, y, ...a); }; }
  window.__at = []; window.__on = 1; render(1); render(1); window.__on = 0; return window.__at; })()"""

t = Town()
t.grow(); t.step(60)
t.js(HELP); t.js(BOT)
M = t.js("BALANCE_CONFIG.moon")
RQ = t.js("[Object.keys(BALANCE_CONFIG.raid).pop(), BALANCE_CONFIG.raid.riftQuiet, BALANCE_CONFIG.calendar.dawn]")
t.check('the moon has its numbers in BALANCE_CONFIG.moon (waves, until, warn, split), and the rift quiet is the last of BALANCE_CONFIG.raid',
        M['waves'] >= 2 and len(M['at']) == M['waves'] == len(M['share']) and M['until'] == RQ[2] and len(M['warn']) == 2 and len(M['split']) == 3 and abs(sum(M['split']) - 1) < .01 and RQ[0] == 'riftQuiet' and RQ[1] == .5, [M['waves'], M['until'], M['warn'], M['split'], RQ])

# ---------------- 9.4: the banner says who really comes ----------------
# (the town on the moon's day, a little before dusk: peace, every rival at truce; free, nobody at peace; pre, a raid
# already on the field before it rises. Then the whole night, to count the raids that start in it)
RISE = """((peace, pre) => { const S = HS, E = S.endg, M = BALANCE_CONFIG.moon; CLEAR();
  E.moon = 0; E.moonDay = 0; E.moonRaid = 0; E.rift = null; E.riftNext = 1e9; S.rest = 0; S.fire = 4; S.fuel = .95; S.low = 0; S.doused = 0; S.lit = 1; S.nextRaid = 1e9; S.nightN = 0;
  S.rivals.forEach((r, i) => { r.cd = 0; r.cowed = 0; if (peace) { if (!r.truce && !r.out) hTruce(r, 9); } else if (r.truce) { r.truce = 0; delete HU.truce[3 + i]; } });
  S.day = M.first; S.dayP = undefined; G.clock = M.from - .003; for (let i = 0; i < 3; i++) tick();
  if (pre) hRaidStart(); const R0 = S.raid, s0 = __starts.length; let n = 0; while (!E.moon && n < 900) { tick(); n++; }
  const B = [G.banner].concat(G.bannerQ).find(b => b && b.text === 'A BLOOD MOON RISES'), R = S.raid, rv = R && S.rivals[R.ri], k = __starts.length;   // (shown, or waiting its turn behind another: 05-physics/1-bodies.js)
  return { moon: E.moon, text: B && B.text, sub: B && B.sub, raid: !!R, same: !pre || R === R0, who: rv ? rv.n : null, atRise: k - s0, s1: k }; })"""
NIGHT = """(() => { const E = HS.endg; let n = 0; while (E.moon && n < 40000) { tick(); n++; } const k = __starts.length; CLEAR(); return [E.moon, n, k]; })()"""
peace = t.js("(%s)(1, 0)" % RISE)
night = t.js(NIGHT)
t.check("with every rival at peace the banner says no warden comes, and none does: not at the rising, nor all that night",
        peace['moon'] == 1 and peace['text'] == 'A BLOOD MOON RISES' and 'no warden rides with them: your peace holds' in peace['sub'] and not peace['raid'] and peace['atRise'] == 0 and night[0] == 0 and night[2] == peace['s1'], [peace, night])
free = t.js("(%s)(0, 0)" % RISE)
night = t.js(NIGHT)
named = free['who'] and (', and ' + free['who'] + ' rides with them' in free['sub'] or ', and ' + free['who'] + "'s men ride with them" in free['sub'])
t.check('with a rival free, the banner names the warden whose raid has started, and only once it has: one raid, the moon\'s own, all night',
        free['moon'] == 1 and free['raid'] and named and free['atRise'] == 1 and night[2] == free['s1'], [free, night])
pre = t.js("(%s)(0, 1)" % RISE)
night = t.js(NIGHT)
named = pre['who'] and (', and ' + pre['who'] + ' rides with them' in pre['sub'] or ', and ' + pre['who'] + "'s men ride with them" in pre['sub'])
t.check('a raid already on the field when it rises is its raid: the banner names it, and no second raid starts that night',
        pre['moon'] == 1 and pre['raid'] and pre['same'] and named and pre['atRise'] == 0 and night[2] == pre['s1'], [pre, night])

# ---------------- 9.4: the warnings ----------------
# (the red moon on the top bar: whether it is drawn, and what the day says when it is pointed at)
# (is a red moon drawn on the top bar, and what is written when it is pointed at: the pointer is put on the moon where the
# game drew it, since where it stands depends on what else the bar holds)
RED = """(() => { let n = 0, at = null; const P = CanvasRenderingContext2D.prototype, o = P.drawImage; P.drawImage = function (im, x, y) { if (im && im === HUI_IC.moonRed) { n++; if (!at) at = [x, y]; } return o.apply(this, arguments); };
  const m = [mouse.x, mouse.y]; let tip = []; try { mouse.x = 2; mouse.y = (VS.uh - 2) * VS.ui; render(1); if (at) { mouse.x = (at[0] + 4) * VS.ui; mouse.y = (at[1] + 3) * VS.ui; render(1); tip = TOWN.tip ? TOWN.tip.map(l => l[0]) : []; } } finally { P.drawImage = o; [mouse.x, mouse.y] = m; }
  return [n > 0, tip]; })()"""
AT = """((day, ck, n) => { CLEAR(); const S = HS, E = S.endg; E.moon = 0; E.moonDay = 0; S.fire = 4; S.low = 0; S.fuel = .95; S.day = day; S.dayP = undefined; G.clock = ck; for (let i = 0; i < n; i++) tick(); return [HUDW(), TOWN.feed.map(f => f.text), SAID('Tomorrow night the moon rises red.'), hTownDay()]; })"""
f = M['first']
w0 = t.js("(%s)(%d, .6, 30)" % (AT, f - 2)); m0 = t.js(RED)
w1 = t.js("(%s)(%d, .4, 30)" % (AT, f - 1)); m1 = t.js(RED)
w2 = t.js("(%s)(%d, %s, 30)" % (AT, f - 1, M['warn'][0] + .01)); m2 = t.js(RED)
t.shot('hearth_moon_eve.png')
w3 = t.js("(%s)(%d, %s, 600)" % (AT, f - 1, M['warn'][0] + .03))
t.check('two days before it nothing is said of it, and the day before not until the evening', not w0[0] and 'TOMORROW NIGHT THE MOON RISES RED' not in w1[0] and w1[2] == 0, [w0[0], w1[0], w1[2]])
t.check("the evening before, the feed says 'Tomorrow night the moon rises red.', once, and nothing on the HUD writes it", not w2[0] and 'Tomorrow night the moon rises red.' in w2[1] and w3[2] == 1, [w2, w3[0], w3[2]])
d1 = t.js("(%s)(%d, .1, 6)" % (AT, f)); m3 = t.js(RED); t.shot('hearth_moon_day.png')
d2 = t.js("(%s)(%d, %s, 6)" % (AT, f, M['warn'][1] + .02))
t.check("on its day nothing on the HUD writes it either (no 'TONIGHT THE MOON RISES RED', no 'THE BLOOD MOON: AT DUSK')", not d1[0] and not d2[0], [d1[0], d2[0]])
up = t.js("(%s)(1, 0)" % RISE)
h = t.js("HUDW()"); m4 = t.js(RED)
t.check("while it is up nothing on the HUD says which howl, or until when", not any('BLOOD MOON' in s or 'HOWL' in s for s in h), h)

t.check('two days before it, and the day before until the evening, the day has its plain sun or moon', not m0[0] and not m1[0], [m0, m1])
t.check("from the evening before, through its day and while it is up, a red moon stands in the sun's place on the top bar", m2[0] and m3[0] and m4[0], [m2, m3, m4])
t.check('pointed at, it says so in one line: tomorrow night, tonight, now', 'TOMORROW NIGHT' in ' '.join(m2[1][:1]) and 'TONIGHT' in ' '.join(m3[1][:1]) and ('BLOOD MOON' in ' '.join(m4[1][:1]) or 'WRAITH' in ' '.join(m4[1][:1])), [m2[1], m3[1], m4[1]])

# ---------------- 9.4: it lasts until the hour it states ----------------
end = t.js("""(() => { const S = HS, E = S.endg, M = BALANCE_CONFIG.moon, o = { word: hMoonHourAt(M.until), sub: G.banner && G.banner.sub };
  G.clock = M.until - .012; tick(); o.before = E.moon; const d0 = S.day; S.day = d0 + 1; for (let i = 0; i < 6; i++) tick(); o.flip = E.moon; S.day = d0; S.dayP = undefined;
  let n = 0; while (E.moon && n < 4000) { tick(); n++; } o.ck = +G.clock.toFixed(4); o.n = n; o.after = E.moon; CLEAR(); return o; })()""")
t.check("it says 'until dawn' only because its hour is dawn, and stands through a turning of the day before then",
        end['word'] == 'DAWN' and 'until dawn' in (end['sub'] or '') and end['before'] == 1 and end['flip'] == 1, end)
t.check('it sets at that hour (moon.until), not before it and not past it', end['after'] == 0 and end['n'] > 30 and M['until'] <= end['ck'] < M['until'] + .002, end)
t.js("(%s)(1, 0)" % RISE)
jump = t.js("""(() => { const E = HS.endg; for (let i = 0; i < 300; i++) tick(); const k0 = E.moons, on = E.moon; hClockAdd(.3); tick(); const o = [on, E.moon, E.moons - k0, +G.clock.toFixed(3)]; CLEAR(); return o; })()""")
t.check('a jump of the clock past its hour (THE ROAD) sets it at once', jump[0] == 1 and jump[1] == 0, jump)

# ---------------- 9.5: a moon worth weathering, at BEACON ----------------
# (lone: no soldiers, no tower. def: three soldiers in one squad, posted, and a watchtower. The same houses, one each side of
# the fire, and the store; the warden in iron with mail and a shield. The fire at BEACON, the moon's day, a little before
# it rises)
SETUP = """((def) => { const S = HS, M = BALANCE_CONFIG.moon; CLEAR(); S.fire = 4; S.fuel = .95; S.low = 0; S.doused = 0; S.nextRaid = 1e12; S.rest = 0; S.endg.rift = null; S.endg.riftNext = 1e9;
  for (const r of S.rivals) if (!r.truce && !r.out) hTruce(r, 9);
  for (const a of S.army) if (a.u) a.u.gone = true; S.army.length = 0;
  if (def) { for (const a of window.__army.slice(0, 3)) S.army.push(Object.assign({}, a, { u: null, tr: 0, sq: 0, dn: null, hurt: 0, w: 0, aw: 0, wk: null, hp: 1 })); S.sq[0].o = 'post'; S.lots['3n'] = { k: 'tower', lv: 2, up: 0, b: 0, seed: 5, acc: 0 }; delete S.lots['-3n']; }
  else { delete S.lots['3n']; delete S.lots['-3n']; }
  S.lots['-1n'] = { k: 'barracks', lv: 2, up: 0, b: 0, seed: 5, acc: 0 }; S.lots['-2n'] = { k: 'house', lv: 2, up: 0, b: 0, seed: 5, acc: 0 }; S.lots['2n'] = { k: 'house', lv: 2, up: 0, b: 0, seed: 5, acc: 0 }; S.lots['1n'] = { k: 'store', lv: 2, up: 0, b: 0, seed: 5, acc: 0 };
  Object.assign(S.stock, { wood: 200, stone: 150, food: 120 });
  S.weary = 0; S.gear.w = 2; S.gear.e = 1; S.gear.a = 2; S.gear.sh = 1; HWD.gkey = ''; hCmdGear(); const c = HU.cmd; c.hp = c.maxhp; c.stam = 100; c.x = c.px = hMid(); c.y = c.py = HPLAN.fire + 30;
  if (c.st === 'down' || HWD.fall > 0) { c.st = 'idle'; c.tgt = c.path = c.dash = null; c.guard = c.flee = 0; HWD.wait = 0; HWD.act = null; } HWD.fall = 0; HWD.fade = 0; HWD.in = null; c.hid = 0;   // (on their feet: a night that ended with the warden down leaves them lying there otherwise)
  S.endg.moon = 0; S.endg.moonDay = 0; S.day = M.first; S.dayP = undefined; G.clock = M.from - .004; for (let i = 0; i < 5; i++) tick();
  window.__mx = 0; window.__bn = []; let n = 0; while (!S.endg.moon && n < 4000) { tick(); n++; }
  return [S.endg.moon, HMOON.plan, hFitN()]; })"""
# the warden, as a person would play it: the fightbot (as captain.py drives it) at whatever of the dark is nearest, but
# first at a wraith come near the fire (the arrow to it, the feed and the HUD say where it is); when nothing is in reach,
# back to the fire, or to the dark at it; and out of the keep after a fall (E held at its door)
GUARD = """(most) => { const c0 = HU.cmd, hx = hMid(), hy = HPLAN.fire + 26, E = HS.endg; let t = 0;
  const go = (c, x, y) => { const dx = x - c.x, dy = y - c.y, d = Math.hypot(dx, dy) || 1; if (dx / d > .38) keys.KeyD = true; if (dx / d < -.38) keys.KeyA = true; if (dy / d > .38) keys.KeyS = true; if (dy / d < -.38) keys.KeyW = true; };
  FB.react = 14; FB.read = .8; FB.meet = 1; FB.rash = 0; FB.careless = 0;
  for (; t < most && E.moon; t++) { const c = HU.cmd;
    if (hAlive(c)) { let near = null, nd = 1e9; for (const u of HEND.horde) { if (!hAlive(u)) continue; const d = Math.hypot(u.x - hx, u.y - hy); if (d < 260 && d < nd) { nd = d; near = u; } }
      const W = HEND.horde.find(u => u.mrole === 'douser' && hAlive(u) && Math.hypot(u.x - hx, u.y - hy) < 220); FB.step('fight');
      if (W) { const reach = HKIT[c.kit].reach + W.r - 1, d = Math.hypot(W.x - c.x, W.y - c.y); keys.KeyW = keys.KeyA = keys.KeyS = keys.KeyD = false; mouse.lp = mouse.r = false; TOWN.mx = W.x; TOWN.my = W.y - 9; if (d > reach) go(c, W.x, W.y); else if (c.st === 'idle' && c.cd <= 0) mouse.lp = true; }
      else if (!HEND.horde.some(u => hAlive(u) && hDist(c, u) < 300) && (near || Math.hypot(c.x - hx, c.y - hy) >= 40)) { keys.KeyW = keys.KeyA = keys.KeyS = keys.KeyD = false; mouse.lp = mouse.r = false; if (near) go(c, near.x, near.y); else go(c, hx, hy); } }
    if (HWD.in) { keys[HKEY.use] = true; if (!HWD.act) pressed[HKEY.use] = true; } else keys[HKEY.use] = false;
    tick(); pressed.Space = false; pressed[HKEY.use] = false; window.__mx = Math.max(window.__mx, HMOON.empty);
    if (G.banner && /HOWL/.test(G.banner.text) && !window.__bn.some(b => b[0] === G.banner.text)) window.__bn.push([G.banner.text, G.banner.sub]); }
  mouse.lp = mouse.r = mouse.l = false; keys.KeyW = keys.KeyA = keys.KeyS = keys.KeyD = false; keys[HKEY.use] = false; return t; }"""
NIGHTB = """(() => { const S = HS, E = S.endg, k0 = E.moons, r0 = S.stock.relics; let t = 0; while (E.moon && t < 40000) t += (%s)(5000) + 1;
  const H = HMOON, rep = (TOWN.report ? [TOWN.report] : []).concat(TOWN.repq).flatMap(q => q.lines.map(l => l[0])), champ = H.champ;
  const o = { took: +H.took.toFixed(3), out: H.out, lost: H.lost.slice(), spoilt: H.spoilt, fell: H.fell, held: E.moons - k0, relics: S.stock.relics - r0, mx: window.__mx, bn: window.__bn.slice(), plan: H.plan.slice(), rep, log: TOWN.log.slice(0, 12).map(e => e.text), boss: champ ? [champ.boss, champ.name] : null, set: E.moon, t };
  CLEAR(); return o; })()""" % GUARD
lone, defd = [], []
for i in range(3):
    for mode, out in ((0, lone), (1, defd)):
        t.js("(%s)(%d)" % (SEED, 9001 + 131 * i + mode))
        s = t.js("(%s)(%d)" % (SETUP, mode))
        o = t.js(NIGHTB); o['setup'] = s
        out.append(o)
        print('   ', 'defended' if mode else 'lone', {k: o[k] for k in ('took', 'out', 'lost', 'spoilt', 'fell', 'held', 'mx', 'plan', 't')}, flush=True)
lost = lambda o: o['out'] or o['took'] >= 1 / 3 or len(o['lost']) > 0
held = lambda o: o['held'] == 1 and not o['out'] and o['took'] < 1 / 3 and not o['lost']
# (one lone night in some 27 gets away lightly by the luck of the land: that one still puts the warden on the ground)
t.check('at BEACON a lone warden cannot solo it: of three nights, two or more cost a third of the fire (or all of it) or a roof, and one that did not put the warden down',
        sum(bool(lost(o)) for o in lone) >= 2 and all(lost(o) or o['fell'] for o in lone), [[o['took'], o['out'], o['lost'], o['fell']] for o in lone])
t.check('a town with three soldiers and a tower holds it: the fire burns at dawn, the dark took less than a third of it, and no roof came down',
        all(held(o) for o in defd), [[o['held'], o['took'], o['out'], o['lost']] for o in defd])
D, H0 = M['def'], M['horde']
want = lambda o, n: min(max(M['waves'] * 2, H0[2]), max(M['waves'] * 2, round(H0[0] + H0[1] * 4 + n)))
t.check('it comes in its howls, each bigger than the last, and a town that can hold more draws more (soldiers, towers)',
        all(len(o['plan']) == M['waves'] and o['plan'] == sorted(o['plan']) for o in lone + defd) and sum(defd[0]['plan']) > sum(lone[0]['plan']) and abs(sum(lone[0]['plan']) - want(lone[0], 0)) <= M['waves'] and abs(sum(defd[0]['plan']) - want(defd[0], D['soldier'] * 3 + D['tower'])) <= M['waves'],
        [lone[0]['plan'], defd[0]['plan']])
bn = [b for o in lone + defd for b in o['bn']]
t.check("each howl after the first is named by its banner ('THE SECOND HOWL'), and the last brings the hollow warden, with a boss bar",
        any(b[0] == 'THE SECOND HOWL' for b in bn) and any(b[0] == 'THE LAST HOWL' and 'hollow warden' in b[1] for b in bn) and all(o['boss'] == [1, 'the hollow warden'] for o in lone + defd), [bn[:3], lone[0]['boss']])
t.check('all night the field never stands empty a minute (3600 ticks)', all(0 < o['mx'] < 3600 for o in lone + defd), [o['mx'] for o in lone + defd])
card = defd[0]['rep']
t.check("a night held says how it went on its card: the fire burning, what it is given, and more for how well ('not a roof was lost: +...')",
        'Hearthhold saw out the blood moon with its fire burning.' in card and any(l.startswith('for it: ') for l in card) and any(l.startswith('not a roof was lost: +') for l in card) and defd[0]['relics'] >= M['reward']['relics'], card)
paid = [l for l in card if l.startswith('for it: ')][0][len('for it: '):]
t.check('and the chronicle keeps what it gave, for whoever has no cards come up', any('saw out the blood moon' in l and paid in l and 'Not a roof was lost: +' in l for l in defd[0]['log']), [paid, [l for l in defd[0]['log'] if 'moon' in l]])
bad = [o for o in lone if o['held'] == 1]
t.check('and a lone night that kept its fire says on its card what was lost', all(any(l.startswith('torn down: ') or 'spoiled in the store' in l for l in o['rep']) for o in bad), [o['rep'] for o in bad])

# ---------------- 9.5: the wraith at the fire ----------------
# (a lone night again, the warden far off at the east end and doing nothing: the wraith comes to the fire, the HUD and
# the feed say so, an arrow at the screen's edge points to it, and left there it puts the fire out)
t.js("(%s)(%d)" % (SEED, 7777))
t.js("(%s)(0)" % SETUP)
w = t.js("""(() => { const S = HS, c = HU.cmd, M = BALANCE_CONFIG.moon, l0 = SAID('A wraith is at the fire!'); c.x = c.px = hMid() + 800; c.y = c.py = 184; c.inv = 99999; TOWN.snap = 1;
  const D = HEND.horde.find(u => u.mrole === 'douser'); for (const u of HEND.horde) if (u !== D) u.gone = true; let n = 0; while (D && !D.atFire && hAlive(D) && n < 4000) { tick(); n++; }
  for (let i = 0; i < 30; i++) tick(); return [!!D, D && D.atFire, n, SAID('A wraith is at the fire!') - l0, S.low]; })()""")
hud = t.js("HUDW()")
seen = t.js(DRAWN)
arrow = t.js("HMOON.arrow >= 0 && G.time - HMOON.arrow <= 2")
t.shot('hearth_moon_wraith.png')
t.check("a wraith comes straight for the fire: 'A wraith is at the fire!' is said, and nothing on the HUD writes it",
        w[0] and w[1] and w[3] == 1 and not any('WRAITH' in s for s in hud), [w, hud])
m = t.js(TROUBLE); ui = t.js("VS.ui"); said = []
if m:
    t.pg.mouse.move(m[0][3] * ui, m[0][4] * ui); said = t.js(TIP); t.pg.mouse.move(640, 500); t.js("render(1)")
t.check('a small mark on the corner map says which way it is, and what it is when it is pointed at', len(m) == 1 and m[0][0] < 0 and said[:1] == ['A WRAITH IS AT THE FIRE'], [m, said])
t.check('with it off the screen no arrow at the edge points to it (kept plain)', not arrow and not any('WRAITH' in a[0] for a in seen), [arrow, [a[0] for a in seen if 'WRAITH' in a[0]]])
o = t.js("""(() => { const S = HS, M = BALANCE_CONFIG.moon; let n = 0; while (!S.low && n < M.douser.out + 600) { tick(); n++; } const r = [S.low, S.doused, n, TOWN.log.some(e => /^The wraith has put out the fire!/.test(e.text))]; HU.cmd.inv = 0; return r; })()""")
t.check('left there it puts the fire out, as a sack does (and it is said how to light it again)', o[0] == 1 and o[1] > M['douser']['dark'] - 900 and o[3], o)
t.js("CLEAR(); HS.endg.moon = 0; HS.low = 0; HS.doused = 0; HS.fuel = .9; 0")
# (and a town with soldiers posted: once it has stood there a while unstopped, they leave what they are at for it)
t.js("(%s)(%d)" % (SEED, 7778))
t.js("(%s)(1)" % SETUP)
cry = t.js("""(() => { const S = HS, M = BALANCE_CONFIG.moon, c = HU.cmd; c.x = c.px = hMid() + 800; c.y = c.py = 184; c.inv = 99999;
  const D = HEND.horde.find(u => u.mrole === 'douser'), F = HEND.horde.find(u => u !== D); for (const u of HEND.horde) if (u !== D && u !== F) u.gone = true;
  const q0 = HARMY.q[0]; D.x = D.px = hMid(); D.y = D.py = HPLAN.fire + 10; D.inv = 99999; F.x = F.px = q0.cx + (hMid() > q0.cx ? 40 : -40); F.y = F.py = q0.cy; F.inv = 99999; F.brain = () => {};   // (one of the dark standing by the squad's post, inside the walls, to keep it busy)
  const q = HARMY.q[0]; let n = 0, early = 0; while (hAlive(D) && (D.dz | 0) < M.douser.out * M.douser.cry + 31 && n < 3000) { tick(); n++; if ((D.dz | 0) < M.douser.out * M.douser.cry - 30 && q.tgt === D) early = 1; }
  const r = [S.sq[0].o, q.n, q.tgt === D, q.ord, early, D.dz | 0]; D.inv = 0; F.inv = 0; c.inv = 0; CLEAR(); return r; })()""")
t.check('soldiers posted in the town turn for a wraith left standing at the fire (not before it has stood there a while)', cry[0] == 'post' and cry[1] > 0 and cry[2] and cry[3] == 'charge' and not cry[4], cry)
# (and for one of the dark at a house, once the house has taken its share of the blows that would tear it down)
t.js("(%s)(%d)" % (SEED, 7779))
t.js("(%s)(1)" % SETUP)
rally = t.js("""(() => { const M = BALANCE_CONFIG.moon, c = HU.cmd; c.x = c.px = hMid() + 800; c.y = c.py = 184; c.inv = 99999;
  const D = HEND.horde.find(u => u.mrole !== 'douser'), F = HEND.horde.find(u => u !== D && u.mrole !== 'douser'); for (const u of HEND.horde) if (u !== D && u !== F) u.gone = true;
  const q = HARMY.q[0], k = '-2n', at = Math.ceil(M.wear * M.rally), [gx, gy] = hBurnSpot(k); D.mrole = 'house'; D.mlot = k; D.x = D.px = gx; D.y = D.py = gy; D.inv = 99999; HMOON.wear[k] = at - 3;
  F.x = F.px = q.cx + (hMid() > q.cx ? 40 : -40); F.y = F.py = q.cy; F.inv = 99999; F.brain = () => {};
  let n = 0, early = 0; while ((HMOON.wear[k] | 0) < at + 1 && n < 3000) { tick(); n++; if ((HMOON.wear[k] | 0) < at && q.tgt === D) early = 1; }
  const r = [HMOON.wear[k] | 0, at, q.tgt === D, q.ord, early, n]; D.inv = 0; F.inv = 0; c.inv = 0; CLEAR(); return r; })()""")
t.check('and for one of the dark at a house once the house has taken its share of blows (moon.rally), not before', rally[0] >= rally[1] and rally[2] and rally[3] == 'charge' and not rally[4], rally)
t.js("CLEAR(); HS.endg.moon = 0; HS.low = 0; HS.doused = 0; HS.fuel = .9; 0")

# ---------------- 9.9: one schedule, days 3 to 7 ----------------
# (a director that would raid at every chance it is given: each raid ended as it starts; a rift that opens each day and
# is gone the next; the moon on day 6, its dark cleared as it comes. What starts, and when, is counted)
t.js("""(() => { const S = HS, E = S.endg; CLEAR(); for (const a of S.army) if (a.u) a.u.gone = true; S.army.length = 0; for (const a of window.__army) S.army.push(Object.assign({}, a, { u: null, tr: 0, dn: null, hurt: 0, w: 0, aw: 0, wk: null, hp: 1 }));
  S.rivals.forEach((r, i) => { r.truce = 0; delete HU.truce[3 + i]; r.cd = 0; r.cowed = 0; }); S.fire = 4; S.fuel = .95; S.low = 0; S.doused = 0; S.rest = 0; S.lit = 1; S.nightN = 0;
  E.moon = 0; E.moonDay = 0; E.rift = null; E.riftNext = 0; E.depth = Math.max(1, E.depth | 0); S.day = 3; S.dayP = undefined; G.clock = .05; __starts.length = 0; window.__opens = []; window.__rw = 0; window.__moons = []; return 0; })()""")
RUN = """((until) => { const S = HS, E = S.endg; let n = 0;
  while (worldDays() < until && n < 60000) { n++;
    if (S.raid) { for (const u of S.raid.units) u.gone = true; S.raid = null; }
    if (S.nextRaid > 3600) S.nextRaid = 3600; for (const r of S.rivals) { r.cd = 0; r.cowed = 0; } S.rest = 0;
    if (E.rift && !window.__rw) window.__opens.push([worldDays(), hTownDay()]); window.__rw = E.rift ? 1 : 0;
    if (E.rift && worldDays() - window.__opens[window.__opens.length - 1][0] > .7) { E.rift = null; E.depth++; E.riftNext = hTownDay() + 1; }
    if (E.moon && !window.__moons.some(m => m[2] === E.moonDay)) window.__moons.push([worldDays(), null, E.moonDay]); if (!E.moon && window.__moons.length && window.__moons[window.__moons.length - 1][1] === null) window.__moons[window.__moons.length - 1][1] = worldDays();
    for (const u of HEND.horde) u.gone = true; S.low = 0; S.doused = 0; if (S.fuel < .5) S.fuel = .9;
    if (TOWN.report || TOWN.repq.length || G.banner || TOWN.ask) { TOWN.report = null; TOWN.repq = []; TOWN.ask = null; G.bannerQ.length = 0; G.banner = null; }
    tick(); }
  return [n, worldDays(), hTownDay(), __starts.length, window.__opens.length]; })"""
d0 = t.js("worldDays()")
r = t.js("(%s)(%s)" % (RUN, d0 + 1.45))
# day 4, the afternoon: the war table, by keys (M, then TAB)
pre = t.js("[hTownDay(), hDayPhase(), !!HS.endg.rift, hNextLine()]")
t.key('KeyM'); t.step(2); t.key('Tab'); t.step(2)
seen = [a[0] for a in t.js(DRAWN)]
t.shot('hearth_moon_wartable.png')
st = t.js("[UI.open, HWT.tab]")
reg = t.js("HS.endg.rift ? HC.regs[HS.endg.rift.reg].name : null")
line = '; '.join(seen)
t.check("the war table's head says when the next raid can come, the next blood moon and the rift, all three",
        st == ['wartable', 'table'] and 'next raid: ' in line and 'blood moon: day %d' % f in line and (reg is None or 'rift: open, ' + reg in line or 'rift: awake, ' + reg in line) and 'rift: ' in line,
        [st, pre, [s for s in seen if 'next raid' in s or 'blood moon' in s or 'rift:' in s]])
t.key('Escape'); t.step(40)
for k in range(8):
    r = t.js("(%s)(%s)" % (RUN, min(d0 + 4.6, t.js("worldDays()") + .45)))
    if r[1] >= d0 + 4.6 - 1e-6:
        break
S = t.js("[__starts.slice(), window.__opens.slice(), window.__moons.slice(), BALANCE_CONFIG.raid.riftQuiet, hTownDay()]")
starts, opens, moons, q = S[0], S[1], S[2], S[3]
print('    raids', [[round(s[0], 2), s[1], s[2], s[3]] for s in starts], 'rifts', [[round(o[0], 2), o[1]] for o in opens], 'moons', moons, flush=True)
near = [[s[0], o[0]] for s in starts for o in opens if 0 <= s[0] - o[0] < q]
eve = [s for s in starts if s[1] == f - 1]
inmoon = [s for s in starts for m in moons if m[1] is not None and m[0] - .001 <= s[0] <= m[1]]
t.check('days 3 to 7: rifts open and raids come (the run is not empty)', len(opens) >= 3 and len(starts) >= 3 and len(moons) == 1 and S[4] >= f + 1, [len(opens), len(starts), moons, S[4]])
t.check('no raid starts within half a day (raid.riftQuiet) of a rift opening', not near, near)
t.check('none starts the day before the moon, and on the moon\'s night only its own', not eve and len(inmoon) <= 1, [eve, inmoon])

# ---------------- on a phone: the war table's head, by touch ----------------
# (a narrow phone held upright: the line is wrapped, a part whole on each line where it can be, inside the screen and
# clear of CLOSE in the corner)
bad, errs = t.bad, t.errs[:]; t.b.close(); t.pw.stop()
p = Town(size=(390, 844), phone=True); p.bad += bad; p.errs[:0] = errs
p.grow(); p.js(HELP); p.step(60)
p.js("(() => { const S = HS, E = S.endg; CLEAR(); S.fire = 4; S.lit = 1; S.day = 4; S.dayP = undefined; G.clock = .3; E.depth = Math.max(1, E.depth | 0); if (!E.rift) hRiftOpen(S); CLEAR(); return 0; })()")
p.step(30)
ok = p.tap('WAR TABLE')
p.js(DRAWN)
parts = p.js("""(() => { const r = cv.getBoundingClientRect(), k = r.width / cv.width * VS.ui, B = document.getElementById('mobileClose'), b = B && B.offsetParent !== null ? B.getBoundingClientRect() : null;
  return window.__at.filter(a => /next raid: |blood moon: |rift: /.test(a[0])).map(a => { const x0 = r.left + a[1] * k, x1 = r.left + (a[1] + textW(a[0])) * k, y0 = r.top + a[2] * k, y1 = y0 + 8 * k;
    return [a[0], x0 >= r.left - .5 && x1 <= r.right + .5, !b || x1 <= b.left || y0 >= b.bottom || y1 <= b.top]; }); })()""")
p.shot('hearth_moon_wartable_phone.png')
txt = ' '.join(q[0] for q in parts)
p.check("on a phone WAR TABLE shows the same three, wrapped to fit inside the screen and clear of CLOSE",
        ok and p.js("[UI.open, HWT.tab]") == ['wartable', 'table'] and 'next raid: ' in txt and 'blood moon: ' in txt and 'rift: ' in txt and all(q[1] and q[2] for q in parts), parts)
p.done()
