# A raid, start to finish, as the brief's phase 4 asks (4.1 to 4.3): the horn sounds at least raid.warn seconds before
# the first of them is at the walls, every time, with a watchtower or without one; it names the road they are really on
# (the way it lies from the fire, not the gate they make for); the bell rings, the day drops to 1x and says so; a raid not
# yet heard is not on the strip (kept plain, 63-calm.js: no words there); on the minimap it is a red arrow along its road. Once there,
# each band says what it makes for and never stands about (raid.commit), with a wall about the town or without. And a
# raid is sized to the soldiers you can field: only the fit count, there is a ceiling, no raid at all on a town with no
# fit soldier and no wall (a rider, or a probe of two), and the first probes, on day two, are two men.
import os, sys, json, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

t = Town()
t.grow(); t.step(200)
B = t.js("BALANCE_CONFIG.raid")
t.js("HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; HS.witch.told.bolt = 1; G.clock = .45")
# the warden far off and unhurt (a raid is fought by the soldiers at their posts), and a watch on every raid's moments
t.js("""(() => { const c = HU.cmd; c.maxhp = c.hp = 99999; window.__rf = null; window.__lines = [];
  const say = hSay; window.hSay = function (s) { __lines.push([HU.t, s]); return say.apply(this, arguments); };
  const horn = hRaidHorn; window.hRaidHorn = function (R) { horn(R); const W = __rf; if (W) { W.horn = HU.t; W.road = R.road; W.banner = G.banner && [G.banner.text, G.banner.sub]; W.speed = TOWN.speed; W.at = R.groups.filter(g => g.st === 'march').map(g => [g.x - hMid(), g.y - 184]); W.eta = R.hornEta; } };
  const out = hRaidOut; window.hRaidOut = function (R, g) { const W = __rf; if (W) (W.outs = W.outs || []).push([g.x - hMid(), g.y - 184]); if (W && !W.out) { const c = HU.cmd; W.out = HU.t; W.outAt = [g.x - hMid(), g.y - 184]; W.belled = HDEF.on; W.byWarden = !!(c && c.st !== 'down' && Math.hypot(c.x - g.x, c.y - g.y) < 420); } return out(R, g); };
  const hb = hHackBlock; window.hHackBlock = function (u, b) { if (__rf && u && u.raid && (b === HC.gates[1] || b === HC.gates[2])) __rf.hacks++; return hb.apply(this, arguments); };
  const rt = hRaidTick; window.hRaidTick = function () { rt(); const R = HS.raid, W = __rf; if (!R || !W) return;
    if (!W.bell && HDEF.on && HDEF.raid) W.bell = HU.t;
    if (R.st !== 'on' || HU.t % 10) return; if (W.spd === undefined) W.spd = hearthSpeed();
    const X = hTownHalf() + 8; for (const u of R.units) { if (u.dead || u.gone) continue;
      if (!W.wall && Math.abs(u.x - hMid()) < X && u.y > HWALL.n && u.y < HWALL.s) W.wall = HU.t;
      const q = u.sq, there = q && q.wb && q.wb.goal && Math.hypot(q.cx - q.wb.goal[0], q.cy - q.wb.goal[1]) < 80, gone = u.flee > 0 || u.rout || (q && q.wb && q.wb.st === 'retreat');
      const m = W.still[u.id] || (W.still[u.id] = { ax: u.x, ay: u.y, t0: HU.t });
      if (u.st === 'wind' || u.st === 'rec' || there || gone || Math.hypot(u.x - m.ax, u.y - m.ay) > 12) { m.ax = u.x; m.ay = u.y; m.t0 = HU.t; }
      else if (HU.t - m.t0 > W.most) { W.most = HU.t - m.t0; W.mostWho = [u.kit, q && q.wb && q.wb.st, q && q.ord, Math.round(u.x - hMid()), Math.round(u.y), q && Math.round(q.fd)]; } } };
})()""")

# ---------------- what a raid is sized to (4.3) ----------------
SZ = "((fitN, wall, day) => { HS.rest = 0; HS.day = day; HS.gate.w.lv = wall; HS.gate.e.lv = 0; HS.army.forEach((a, i) => { a.w = i < fitN ? 0 : 30000; a.dn = null; a.tr = 0; }); const rv = HS.rivals[1]; rv.str = 6; rv.grudge = 2; HS.won = 6; const L = []; for (let i = 0; i < 6; i++) { const P = hRaidPlan('assault', 1); L.push(P ? P.n0 : 0); } return L; })"
day = t.js("hTownDay()"); t.js("window.__keep = { won: HS.won, raids: HS.raids, str: HS.rivals.map(r => r.str), gr: HS.rivals.map(r => r.grudge) }")
full = t.js(SZ + "(6, 0, 6)"); two = t.js(SZ + "(2, 0, 6)"); wall2 = t.js(SZ + "(2, 1, 6)")
E = t.js("BALANCE_CONFIG.econ.raid")
cap2 = max(E['min'], round(2 * E['cap']['per'] + E['cap']['warden']))
t.check('only the fit count: with two of six soldiers fit the raid is smaller than with all six, and never more than the town can field',
        max(two) < max(full) and max(two) <= math.ceil(cap2 * t.js("hRaidSizeK()")) and max(wall2) >= max(two), [full, two, wall2, cap2])
none = t.js("(() => { HS.rest = 0; HS.army.forEach(a => { a.w = 30000; }); HS.gate.w.lv = 0; return hRaidWhy(); })()")
t.check('with no soldier fit and no wall the director sends no raid', none == 'none', none)
inst = t.js("""(() => { const out = { raids: [], riders: 0, seen: 0 }; for (let i = 0; i < 30; i++) { HS.raid = null; for (const r of HS.rivals) { r.cd = 0; r.truce = 0; r.owe = null; r.asked = 0; } hRaidInstead('none'); if (HS.raid) { out.raids.push(HS.raid.n0); for (const g of HS.raid.groups) g.st = 'out'; HS.raid = null; } else if (HS.rivals.some(r => r.owe === 'tribute')) out.riders++; else out.seen++; }
  for (const r of HS.rivals) r.owe = null; HS.army.forEach(a => { a.w = 0; }); return out; })()""")
t.check('instead: a rider for tribute, or a probe of two at the most', inst['riders'] >= 1 and all(n <= 2 for n in inst['raids']) and len(inst['raids']) >= 1, inst)
pr = t.js("(() => { const L = []; for (const d of [2, 4]) { HS.day = d; HS.raids = 3; const P = hRaidPlan('probe', 1); L.push(P ? P.n0 : 0); } return L; })()")
t.check("the first probes, on day two, are two men; later, three or more", pr[0] == B['probe']['early'] and pr[1] >= B['probe']['n'], pr)
t.js("(() => { HS.day = %d; HS.gate.w.lv = 0; HS.won = __keep.won; HS.raids = __keep.raids; HS.rivals.forEach((r, i) => { r.str = __keep.str[i]; r.grudge = __keep.gr[i]; }); HS.army.forEach(a => { a.w = 0; }); })()" % day)


def raid(k, ri, far=True, n=0, door=False):
    t.js("""(() => { TOWN.report = null; TOWN.repq = []; TOWN.ask = null; G.banner = null; G.bannerQ.length = 0; HS.raid = null; TOWN.speed = 3;
      const c = HU.cmd; %s
      for (const a of HS.army) { if (a.dn) hDownEnd(a, true, false); a.w = 0; } HS.stock.wood = Math.max(HS.stock.wood, 200); HS.stock.food = Math.max(HS.stock.food, 200); HS.doused = 0; HS.fuel = 1;
      for (const r of HS.rivals) { r.cd = 0; r.truce = 0; r.cowed = 0; r.owe = null; } delete HU.truce[3 + %d];
      window.__rf = { k: '%s', ri: %d, still: {}, most: 0, hacks: 0 }; const R = hRaidStart('%s', %d, %d || undefined); __rf.ok = !!R; __rf.n0 = R && R.n0;
      if (R && %d) R.groups.forEach(g => { g.wait = 0; g.x = hGateX(g.side) + g.side * 300; g.y = 184; g.pi = g.pts.length; });
      if (R && !R.seen) { let hit = ''; const o = textC; window.textC = function (c, s) { if (typeof s === 'string' && s.indexOf('SOMETHING ON') >= 0) hit = s; return o.apply(this, arguments); }; try { hRaidHud(document.createElement('canvas').getContext('2d'), 30); } finally { window.textC = o; } __rf.hud = hit; } })()""" % (
        "c.x = c.px = hMid() + 2300; c.y = c.py = 184 + 700;" if far else "c.x = c.px = hMid() + 10; c.y = c.py = HPLAN.walk + 10;", ri, k, ri, k, ri, n, 1 if door else 0))
    t.until("!HS.raid || HS.raid.st === 'on'", 30000, 20)
    ended = t.until("!HS.raid", 14000, 30)
    W = t.js("__rf"); W['ended'] = ended
    t.js("(() => { const R = HS.raid; if (R) { for (const u of R.units) u.gone = true; for (const g of R.groups) g.st = 'out'; } window.__rf = null; })()"); t.until("!HS.raid", 3000, 30)
    return W

COMPASS = {'east': (1, 0), 'south-east': (1, 1), 'south': (0, 1), 'south-west': (-1, 1), 'west': (-1, 0), 'north-west': (-1, -1), 'north': (0, -1), 'north-east': (1, -1)}
def agrees(word, at):
    # the band, where it came out on the town's doorstep, lies within 70 degrees of the road the horn named
    d = COMPASS[word]; a = math.atan2(d[1], d[0]); b = math.atan2(at[1], at[0]); x = abs((a - b + math.pi) % (2 * math.pi) - math.pi)
    return x < math.radians(70)

RUNS = []
# with a watchtower (the grown town has one), and then without
for tower in (1, 0):
    if not tower:
        t.js("(() => { window.__tw = []; for (const k in HS.lots) { const L = HS.lots[k]; if (L.k === 'tower') { __tw.push([k, L.lv]); L.lv = 0; } } HS.sanct = HS.sanct || {}; window.__sw = hSanctWatch; window.hSanctWatch = () => false; })()")
    for ri in range(3):
        for k in (('probe', 'assault') if tower else ('pincer', 'probe')):
            W = raid(k, ri); W['tower'] = tower; RUNS.append(W)
            print('raid', k, ri, 'tower' if tower else 'no tower', json.dumps({x: W.get(x) for x in ('n0', 'horn', 'out', 'wall', 'bell', 'road', 'eta', 'speed', 'spd', 'most', 'mostWho', 'ended', 'hud', 'outAt')}))
t.js("(() => { for (const [k, lv] of (window.__tw || [])) HS.lots[k].lv = lv; if (window.__sw) window.hSanctWatch = __sw; })()")

warn = B['warn']['s'] * 60
ROAD = [W for W in RUNS if not W.get('byWarden')]   # (those that met the warden out on their road came out to fight there: that is no measure of the town's warning)
print('met the warden on the road:', [(W['k'], W['ri']) for W in RUNS if W.get('byWarden')])
t.check('every raid is called by the horn before it reaches the walls, with a watchtower or without one',
        all(W['ok'] and W.get('horn') and (not W.get('wall') or W['horn'] < W['wall']) for W in RUNS), [(W['k'], W.get('horn'), W.get('wall')) for W in RUNS])
t.check('the horn gives at least raid.warn seconds before the first of them is on the town\'s doorstep, every time',
        len(ROAD) >= 8 and all(W.get('out') and W['out'] - W['horn'] >= warn for W in ROAD), [(W['k'], W.get('out', 0) - W.get('horn', 0)) for W in ROAD])
t.check('and the walls are further still: at least raid.warn seconds from the horn to the first raider inside them',
        all((not W.get('wall')) or W['wall'] - W['horn'] >= warn for W in RUNS), [(W['k'], W.get('wall') and W['wall'] - W['horn']) for W in RUNS])
t.check('a watchtower calls them sooner than the bare horn does',
        min(W['eta'] for W in ROAD if W['tower']) > max(W['eta'] for W in ROAD if not W['tower']) + 10, [(W['tower'], W['eta']) for W in ROAD])
# (of a pincer one arm goes round the town to its far gate, and may be the first out: any arm of theirs will do)
t.check("the horn names the road they are really on: the band comes out on the town's doorstep on that side of it",
        all(W.get('road') and W['banner'] and W['road'] in W['banner'][1] and all(any(agrees(w, at) for at in W.get('outs', [])) for w in W['road'].replace('the ', '').replace(' roads', '').replace(' road', '').split(' and ')[:1]) for W in RUNS),
        [(W.get('road'), W.get('outs')) for W in RUNS])
t.check('the watch says who and how many; with no watch, only that something comes',
        all((W['tower'] and str(W['n0']) + ' strong' in W['banner'][1]) or (not W['tower'] and W['banner'][0] == 'A HORN ON THE ROAD' and 'no knowing what' in W['banner'][1]) for W in RUNS), [W.get('banner') for W in RUNS])
t.check('the horn drops the day to 1x, and says so; and it runs no faster while the raid is on the town',
        all(W['speed'] == 1 and '1x' in W['banner'][1] and W.get('spd', 1) <= 1 for W in RUNS), [(W.get('speed'), W.get('spd')) for W in RUNS])
t.check('the bell rings before they are out on the doorstep, wherever the warden is',
        all(W.get('bell') and W['bell'] <= W['out'] for W in ROAD), [(W.get('bell'), W.get('out')) for W in ROAD])
t.check("a raid not yet heard: nothing on the strip, no words (kept plain: 63-calm.js)",
        all(W.get('hud', '') == '' for W in RUNS), [W.get('hud') for W in RUNS])
t.check('no raider of theirs stands about for more than about ten seconds (raid.commit)',
        all(W['most'] <= 600 for W in RUNS), [(W['k'], W['most'], W.get('mostWho')) for W in RUNS])
lines = t.js("__lines.map(l => l[1])")
t.check('each band says what it makes for as it comes out', sum(1 for s in lines if 'make for' in s) >= len(RUNS), [s for s in lines if 'make for' in s][:4])

# ---------------- with a palisade: in by the gate (broken), never stood against the wall ----------------
t.js("(() => { for (const sd of ['w', 'e']) { HS.gate[sd].lv = 1; HS.gate[sd].hp = HGATE[1].hp; HS.gate[sd].down = 0; const b = HC.gates[sd === 'w' ? 1 : 2]; if (b) b.open = false; } })()"); t.step(30)
WALLED = []
for ri in range(3):
    W = raid('assault', ri, far=True, n=6); WALLED.append(W)
    print('walled assault', ri, json.dumps({x: W.get(x) for x in ('n0', 'horn', 'out', 'wall', 'most', 'mostWho', 'hacks', 'ended')}))
# (and at the gate itself: a band of six set on the doorstep at once, the gates whole again. What is tested there is what
# they do at a shut gate, not what they meet on the road: a band of three can be shot down on the way, or turn on whatever
# it meets, and never come to the gate at all)
AT = []
for ri in range(3):
    t.js("(() => { for (const sd of ['w', 'e']) { HS.gate[sd].lv = 1; HS.gate[sd].hp = HGATE[1].hp; HS.gate[sd].down = 0; const b = HC.gates[sd === 'w' ? 1 : 2]; if (b) b.open = false; } })()"); t.step(30)
    W = raid('assault', ri, far=True, n=6, door=True); AT.append(W)
    print('at the gate', ri, json.dumps({x: W.get(x) for x in ('n0', 'out', 'wall', 'most', 'mostWho', 'hacks', 'ended')}))
g = t.js("[HS.gate.w.hp, HS.gate.e.hp, HGATE[1].hp, HS.gate.w.down | 0, HS.gate.e.down | 0]")
t.check('behind a palisade they go for the gate (and break it) instead of standing against the wall',
        all(W['most'] <= 600 for W in WALLED + AT) and sum(1 for W in AT if W['hacks'] > 0) >= 2 and (g[0] < g[2] or g[1] < g[2] or g[3] or g[4]), [[(W['most'], W['hacks'], W.get('mostWho')) for W in WALLED + AT], g])
t.check('and every raid at a walled town is called before they are inside it', all(W.get('horn') and (not W.get('wall') or W['wall'] - W['horn'] >= warn) for W in WALLED), [(W.get('horn'), W.get('wall')) for W in WALLED])
t.js("(() => { for (const sd of ['w', 'e']) { HS.gate[sd].lv = 0; HS.gate[sd].hp = 0; HS.gate[sd].down = 0; } })()"); t.step(30)

# ---------------- the minimap: a red arrow along its road ----------------
mm = t.js("""(() => { TOWN.report = null; TOWN.repq = []; G.banner = null; G.bannerQ.length = 0; HS.raid = null; const r = HS.rivals[0]; r.cd = 0; r.truce = 0; delete HU.truce[3]; const R = hRaidStart('probe', 0);
  const rec = (seen) => { R.seen = seen; const px = []; const c = { set fillStyle(v) { this._f = v; }, get fillStyle() { return this._f; }, fillRect(x, y) { px.push([this._f, x, y]); } }; const P = (x, y) => [Math.round(x / 16), Math.round(y / 16)]; hRaidMini(c, P, () => true, 1); const g = R.groups[0], at = P(g.x, g.y); return [px.filter(p => p[0] === '#ff6b6b' || p[0] === '#a0605a').filter(p => Math.abs(p[1] - at[0]) <= 4 && Math.abs(p[2] - at[1]) <= 4).length, px.filter(p => String(p[0]).indexOf('rgba(255,107,107') === 0).length, px.filter(p => p[0] === '#ff6b6b').length]; };
  const a = rec(0), b = rec(1); let called = 0; const o = hRaidMini; window.hRaidMini = function () { called++; return o.apply(this, arguments); }; render(1); window.hRaidMini = o;
  for (const u of R.units) u.gone = true; for (const g of R.groups) g.st = 'out'; HS.raid = null; return { unseen: a, seen: b, called }; })()""")
t.check('on the minimap a raid is an arrow on its real road, with the road it has still to come by dotted in: dim before the horn, red after',
        mm['unseen'][0] >= 6 and mm['seen'][0] >= 6 and mm['seen'][2] >= 6 and mm['unseen'][2] == 0 and mm['seen'][1] > 0 and mm['called'] >= 1, mm)

# ---------------- the warden asleep, or down, when it is called ----------------
rest = t.js("""(() => { TOWN.report = null; TOWN.repq = []; G.banner = null; G.bannerQ.length = 0; HS.raid = null; const c = HU.cmd; c.x = c.px = hMid() + 20; c.y = c.py = HPLAN.walk + 12; const dn = G.clock; G.clock = .05; G.dn = .1;
  HWD.danger = 0; const ok = hRestStart(); const r = HS.rivals[2]; r.cd = 0; r.truce = 0; delete HU.truce[5]; const R = hRaidStart('probe', 2); let n = 0; while (HS.raid && !HS.raid.seen && n++ < 20000) tick();
  const woke = !hResting(); const again = hRestStart(); for (const u of R.units) u.gone = true; for (const g of R.groups) g.st = 'out'; HS.raid = null; G.clock = .45; return [ok, woke, again]; })()""")
t.check("asleep by the fire, the horn wakes you, and there is no lying down again with a raid on the road", rest == [True, True, False], rest)
t.done()
