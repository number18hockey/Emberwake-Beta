# The sack (the brief's 4.12): a warning you can act on, a true report, a way back. In a scripted sack the alerts come at
# 50% and 80% wherever the warden is, with a ring at the fire and a thick bar under the raid's count (no arrow at the
# screen's edge while away, nor the fire's upkeep by the wood: kept plain, 63-calm.js); the report gives every soldier's real state, and what was taken beside what is left; a day of
# the fire's wood is kept; the fire is doused and says when it catches again, and the warden relights it with E held and
# a few wood; the upkeep shows by the wood; the rebuild goal is met within the day's grace, with no raid in it; and a
# save in the middle keeps the doused fire and the goal.
import os, sys, json, re
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import TROUBLE, Town

t = Town()
t.grow()
# (a town that makes its own wood and food: a woodcutters' lodge and a field, set down on the land as a player sets them
#  down (placement.py), with their folk)
PUT = """(kind) => { const keep = Object.assign({}, HS.stock); for (const r of HCOST) HS.stock[r] = 999; const R = hKindRoom(kind, 1); if (!R.n) return null; const m = hMid(); R.spots.sort((a, b) => Math.hypot(a[0] - m, a[1] - 184) - Math.hypot(b[0] - m, b[1] - 184)); const [x, y] = R.spots[0];
  TOWN.place = { k: kind, drag: 0, x0: 0, y0: 0, moved: 0, seed: 3, g: null, pin: null, paint: 0 }; TOWN.mx = x; TOWN.my = y; const g = hPlaceGhost(); if (!g || g.why) { TOWN.place = null; return null; }
  const before = new Set(Object.keys(HS.lots)); hPlacePut(); TOWN.place = null; const key = Object.keys(HS.lots).find(k => !before.has(k)); Object.assign(HS.stock, keep); if (!key) return null;
  const L = HS.lots[key]; L.up = 0; L.lv = 2; L.b = 0; HS.queue = HS.queue.filter(q => q !== key); HS.fell = HS.fell.filter(e => e[1] !== key); hFellWaitSet(); TOWN.bkey = hBlockKey(); hBlocksBuild(); return key; }"""
put = [t.pg.evaluate(PUT, k) for k in ('lumber', 'farm')]
t.js("(() => { for (let i = 0; i < 4; i++) hFolkCome(); hAssign(); })()")
print('set down', put)
t.step(200)
RATE = t.js("({ wood: hRate('wood'), food: hRate('food'), stone: hRate('stone') })")
print('rates a day', RATE)
QUIET = "HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; HS.witch.told.bolt = 1; HS.told.night1 = 1"
t.js(QUIET + "; G.clock = .45")
HOOKS = """(() => { window.__lines = []; window.__al = [];
  const say = hSay; window.hSay = function (s) { __lines.push(String(s)); return say.apply(this, arguments); };
  // (6.1: a thing told by its banner keeps its line in the chronicle, not in the news: both are what was said)
  const lg = hLog; window.hLog = function (s) { __lines.push(String(s)); return lg.apply(this, arguments); };
  const ha = hHoldAlert; window.hHoldAlert = function (R, k) { const a0 = R.al | 0, r = ha.apply(this, arguments); if ((R.al | 0) > a0) __al.push({ al: R.al, k: Math.round(k * 1000) / 1000, text: G.banner && G.banner.text, sub: G.banner && G.banner.sub, d: Math.round(hFromHome(HU.cmd)), on: hOnClaim(HU.cmd.x, HU.cmd.y) }); return r; };
  window.__pre = null; const sk = hSack; window.hSack = function (R) { __pre = Object.assign({}, HS.stock); return sk.apply(this, arguments); };
  const c = HU.cmd; c.maxhp = c.hp = 99999; })()"""
t.js(HOOKS)
# (what was drawn in one frame: every word put on the screen)
TEXTS = """(() => { const got = [], F = ['textS', 'drawText'], keep = {}; for (const f of F) { keep[f] = window[f]; window[f] = function (c, s) { if (typeof s === 'string' || typeof s === 'number') got.push(String(s)); return keep[f].apply(this, arguments); }; }
  try { render(1); } finally { for (const f of F) window[f] = keep[f]; } return got; })()"""
HOLD = """(n) => { if (!HWD.near) return -1; const ref = HWD.near.ref; pressed.KeyE = true; keys.KeyE = true; tick(); pressed.KeyE = false;
  let i = 1; for (; i < n && HWD.act && HWD.act.n === ref; i++) tick(); keys.KeyE = false; tick(); render(1); return i; }"""
STOCK = {'wood': 16, 'stone': 40, 'food': 60, 'iron': 20, 'ember': 6}

def sack(ri, where):
    r = t.js("""((ri, where, st) => { TOWN.report = null; TOWN.repq = []; TOWN.ask = null; G.banner = null; G.bannerQ.length = 0; HS.raid = null; __lines.length = 0; __al.length = 0;
      for (const sd of ['w', 'e']) { HS.gate[sd].lv = 0; HS.gate[sd].hp = 0; HS.gate[sd].down = 0; }
      HS.army.forEach((a, i) => { if (a.dn) hDownEnd(a, true, false); a.w = 2400 + i * 1800; a.tr = 0; a.aw = 0; });   // (every soldier abed, each for a while of their own)
      for (const r in st) HS.stock[r] = st[r]; HS.rest = 0; HS.doused = 0; HS.rebuild = null; HS.fuel = 1; HS.low = 0;
      for (const r of HS.rivals) { r.cd = 0; r.truce = 0; r.cowed = 0; r.owe = null; } delete HU.truce[3 + ri];
      const R = hRaidStart('assault', ri, 4); if (!R) return null; const c = HU.cmd;
      if (where === 'far') { c.x = c.px = hMid() + 2100; c.y = c.py = 184 + 650; } else { c.x = c.px = hMid() - R.side * (hTownHalf() - 30); c.y = c.py = 184; }   // (in the town, at the far end of it from them)
      R.groups.forEach(g => { g.wait = 0; g.x = hGateX(g.side) + g.side * 300; g.y = 184; g.pi = g.pts.length; });
      return { side: R.side, rv: HS.rivals[ri].n, army: HS.army.map(a => [a.n, a.w]), day: hFireDay(), keep: Math.ceil(BALANCE_CONFIG.raid.sack.keep * hFireDay()) }; })""" + "(%d, '%s', %s)" % (ri, where, json.dumps(STOCK)))
    t.until("HS.raid && HS.raid.units.some(u => hAlive(u))", 3000, 20)
    t.js("(() => { for (const u of HS.raid.units) if (hAlive(u)) { u.maxhp = u.hp = 5000; } for (const q of HS.raid.sq) if (q.wb) q.wb.noRun = 1; })()")   # (they will get to the fire: nothing kills them, and the town's towers do not break their nerve on the way)
    PIN = "(() => { const c = HU.cmd; if (window.__pin) { c.x = c.px = __pin[0]; c.y = c.py = __pin[1]; } })()"
    t.js("window.__pin = %s" % ("null" if where == 'far' else "[HU.cmd.x, HU.cmd.y]"))
    # the hold, watched as it fills: the ring at the fire, the bar under the words, the arrow while away
    seen = {'ring': 0, 'bar': 0, 'arrow': 0, 'pct': [], 'mark': 0}
    for k in range(400):
        for j in range(3): t.step(10); t.js(PIN)   # (the warden stays where they are: in the town, or far off)
        s = t.js("HS.raid ? [HS.raid.hold, HS.raid.sacked | 0] : null")
        if not s: break
        if s[0] > 0 and not s[1] and k % 4 == 0:
            got = t.js(TEXTS)
            a = [g for g in got if re.match(r'THE HEARTH \d+% THEIRS', g)]
            if a: seen['arrow'] += 1; seen['pct'].append(a[0])
            m = t.js(TROUBLE); dx, dy = t.js("[(hMid() - HU.cmd.x) / 16, (HPLAN.fire - HU.cmd.y) / 16]")   # (from where the warden is now: one who falls out there wakes nearer home)
            if len(m) == 1 and ((abs(m[0][0] - dx) <= 2.5 and abs(m[0][1] - dy) <= 2.5) or (m[0][2] <= 4 and m[0][0] * dx >= 0 and m[0][1] * dy >= -4)): seen['mark'] += 1
            seen['bar'] += t.js("(() => { let w = 0; const o = CanvasRenderingContext2D.prototype.fillRect; CanvasRenderingContext2D.prototype.fillRect = function (x, y, ww, h) { if (h >= 5 && h <= 8 && this.fillStyle && /ff6b6b|e2483b|ff3b2f/i.test(this.fillStyle)) w = Math.max(w, ww); return o.apply(this, arguments); }; try { hRaidHud(document.createElement('canvas').getContext('2d'), 30); } finally { CanvasRenderingContext2D.prototype.fillRect = o; } return w > 0 ? 1 : 0; })()")
            seen['ring'] += t.js("(() => { let n = 0; const o = CanvasRenderingContext2D.prototype.arc; CanvasRenderingContext2D.prototype.arc = function (x, y, r) { if (r >= 20 && r <= 34) n++; return o.apply(this, arguments); }; try { render(1); } finally { CanvasRenderingContext2D.prototype.arc = o; } return n > 0 ? 1 : 0; })()")
        if s[1]: break
    after = t.js("""(() => { const R = HS.raid; return R ? { sacked: R.sacked, lost: R.lost, left: R.left, stock: Object.assign({}, HS.stock), doused: HS.doused, rebuild: HS.rebuild && JSON.parse(JSON.stringify(HS.rebuild)), line: hDousedLine(), goal: hGoal() && hGoal().t, fireDay: hFireDayHere() } : null; })()""")
    hud = t.js(TEXTS) if after else []
    ended = t.until("!HS.raid", 9000, 60)
    card = t.js("(() => { const L = [TOWN.report].concat(TOWN.repq || []).filter(Boolean); for (const Rp of L) if (/SACKED/.test(Rp.title)) return Rp.lines.map(l => l[0]); return null; })()")
    print('  ended', ended, t.js("[TOWN.report && TOWN.report.title, (TOWN.repq || []).map(r => r.title), HS.raid && [HS.raid.st, HS.raid.units.filter(u => hAlive(u)).length, HS.raid.onT, HS.raid.endBy]]"))
    return {'start': r, 'seen': seen, 'after': after, 'hud': hud, 'ended': ended, 'card': card, 'al': t.js("__al.slice()"), 'lines': t.js("__lines.slice()"), 'pre': t.js("__pre"), 'army': t.js("HS.army.map(a => a.n)")}

RUNS = [sack(0, 'far'), sack(1, 'near')]
for R in RUNS:
    print(R['start'] and R['start']['rv'], json.dumps(R['al'])[:400]); print('  seen', json.dumps(R['seen'])[:300]); print('  after', json.dumps(R['after'])[:500]); print('  card', json.dumps(R['card'])[:900])

t.check('two scripted sacks, the warden far off and the warden in the town', all(R['after'] and R['after']['sacked'] for R in RUNS), [R['after'] and R['after']['sacked'] for R in RUNS])
t.check("the alerts come at 50% and at 80%, once each, wherever the warden is: a horn and a banner, and its line kept (in the chronicle, or the news)", all(len(R['al']) == 2 and R['al'][0]['al'] == 1 and .5 <= R['al'][0]['k'] < .56 and R['al'][1]['al'] == 2 and .8 <= R['al'][1]['k'] < .86 for R in RUNS) and all(R['al'][0]['text'] == "THEY'RE AT THE FIRE" and R['al'][1]['text'] == 'THE HEARTH IS ALL BUT THEIRS' for R in RUNS) and all(any("They're at the fire!" in l for l in R['lines']) and any('all but theirs' in l for l in R['lines']) for R in RUNS), [R['al'] for R in RUNS])
far, near = RUNS
t.check("away from home, the alert says where the fire lies and how far; in the town, to drive them off it", any('The fire lies' in l and 'paces to the' in l for l in far['lines']) and 'home lies' in far['al'][0]['sub'] and 'drive them off it' in near['al'][0]['sub'] and not any('The fire lies' in l for l in near['lines']), [far['al'][0]['sub'], near['al'][0]['sub']])
t.check("the hold can't be missed: a ring at the fire and a thick bar under the raid's count (no arrow away: kept plain)", all(R['seen']['ring'] > 0 and R['seen']['bar'] > 0 for R in RUNS) and far['seen']['arrow'] == 0, [R['seen'] for R in RUNS])
t.check("and a small mark on the corner map says where: at the fire, or at the map's edge on its side", all(R['seen']['mark'] > 0 and R['seen']['mark'] >= R['seen']['bar'] for R in RUNS), [[R['seen']['mark'], R['seen']['bar']] for R in RUNS])
def feet(card):
    for l in card or []:
        if l.startswith('abed') or 'abed:' in l: return l
    return ''
def dead(card):
    return ' '.join(l for l in card or [] if l.startswith('dead:'))
t.check("the report gives every soldier's real state: abed by name and for how long, or on their feet, or dead; never 'every one on their feet'", all(R['card'] and feet(R['card']) and all(n in feet(R['card']) for n in R['army']) and all(n in feet(R['card']) or n in dead(R['card']) for n, w in R['start']['army']) and not any('every one of yours is on their feet' in l for l in R['card']) for R in RUNS), [[feet(R['card']), dead(R['card'])] for R in RUNS])
def taken(R):
    l = [x for x in R['card'] or [] if x.startswith('taken from the store:')]
    if not l: return False
    got = dict((m.group(2), (int(m.group(1)), int(m.group(3)))) for m in re.finditer(r'(\d+) (\w+) \((\d+) left\)', l[0]))
    A = R['after']; return bool(got) and all(got[r] == (A['lost'][r], A['left'][r]) and abs(A['left'][r] + A['lost'][r] - R['pre'][r]) <= 1 for r in got)
t.check('and what was taken beside what is left, as it truly was', all(taken(R) for R in RUNS), [[x for x in R['card'] or [] if 'taken' in x] for R in RUNS])
t.check("a day of the fire's wood is kept: they never take it", all(R['after']['stock']['wood'] >= min(STOCK['wood'], R['start']['keep']) for R in RUNS), [(R['after']['stock']['wood'], R['start']['keep']) for R in RUNS])
# (5.10: as the day says it, 'before dusk' or 'tonight', never in hours: 90-flow.js hWhenWord)
t.check('the fire is doused, and says when it catches again, and how to relight it', all(R['after']['doused'] > 2300 and re.search(r'catches again (before dusk|tonight|before dawn|tomorrow)', R['after']['line']) and 'hour' not in R['after']['line'] and 'hold' in R['after']['line'] for R in RUNS), [R['after']['line'] for R in RUNS])
t.check("the goal turns to the way back: relight the hearth", all(R['after']['goal'] == 'RELIGHT THE HEARTH' for R in RUNS), [R['after']['goal'] for R in RUNS])
up = '-' + str(int(far['after']['fireDay'] + .5)) + ' a day'
t.check("the fire's upkeep is not written by the wood (kept plain): no '" + up + "'", all(not any(h.endswith(' a day') for h in R['hud']) for R in RUNS), [[h for h in R['hud'] if 'a day' in h] for R in RUNS])
t.check("and the card says the way back", all(any(x.startswith('the way back: relight the fire') for x in R['card']) for R in RUNS), [R['card'][-2:] for R in RUNS])

# ---------------- a save in the middle of it, then the way back ----------------
pre = t.js("({ doused: HS.doused, rebuild: JSON.parse(JSON.stringify(HS.rebuild)), wood: HS.stock.wood })")
t.js("G.dirty = true; saveWorld(true)"); t.pg.wait_for_timeout(800); t.reload(); t.step(3)
t.js(QUIET); t.js(HOOKS)
post = t.js("({ doused: HS.doused, rebuild: HS.rebuild && JSON.parse(JSON.stringify(HS.rebuild)), wood: HS.stock.wood, goal: hGoal() && hGoal().t })")
t.check('a save keeps the doused fire and the rebuild goal', post['doused'] > 0 and abs(post['doused'] - pre['doused']) < 60 and post['rebuild'] == pre['rebuild'] and post['goal'] == 'RELIGHT THE HEARTH', [pre, post])

# the warden comes home and holds E at the fire
t.js("(() => { const c = HU.cmd; c.x = c.px = hMid() + 6; c.y = c.py = HPLAN.fire + 16; HS.nextRaid = 0; for (let i = 0; i < 8; i++) tick(); render(1); })()")   # (what is near is looked for every 6 ticks: 15-warden.js)
near_ = t.js("HWD.near ? [HWD.near.label, HWD.near.hold | 0] : null")
w0 = t.js("HS.stock.wood")
n = t.js("(" + HOLD + ")(" + str(t.js("BALANCE_CONFIG.raid.sack.relightT") + 20) + ")")
lit = t.js("({ doused: HS.doused, wood: HS.stock.wood, banner: [G.banner].concat(G.bannerQ).filter(Boolean).map(b => b.text).find(s => s === 'THE HEARTH BURNS AGAIN') || (G.banner && G.banner.text), sub: G.banner && G.banner.sub, goal: hGoal() && hGoal().t, rebuild: HS.rebuild && JSON.parse(JSON.stringify(HS.rebuild)) })")
t.check("at the doused fire the prompt says so, and E held there relights it with " + str(t.js("BALANCE_CONFIG.raid.sack.relight")) + " wood", near_ and 'doused' in near_[0] and near_[1] > 0 and lit['doused'] == 0 and round(w0 - lit['wood']) == t.js("BALANCE_CONFIG.raid.sack.relight") and lit['banner'] == 'THE HEARTH BURNS AGAIN', [near_, n, w0, lit])
t.check("and then the goal is to win back the store", lit['goal'] == 'WIN BACK THE STORE' and lit['rebuild'] and len(lit['rebuild']['want']) > 0, lit)

# the day's grace: the town goes about its work, no raid comes, and the store comes back within it
raided = 0; done = None
for k in range(40):
    t.step(900)
    s = t.js("({ raid: !!HS.raid, rest: HS.rest, rebuild: !!HS.rebuild, back: __lines.some(l => l.indexOf('The store is coming back') >= 0), goal: hGoal() && hGoal().t, have: HS.rebuild ? hRebuildGoal() && hRebuildGoal().hint : '' })")
    if s['raid'] and s['rest'] > 0: raided += 1
    if k % 4 == 0: print('  day', k, t.js("[Math.round(HS.stock.wood), Math.round(HS.stock.food), HS.rebuild && JSON.stringify(HS.rebuild.want), HS.folk.map(f => f.job || f.st).join(','), HS.fuel, HS.doused]"))
    if not s['rebuild']: done = [k, s]; break
t.check('no raid comes in the day after a sack', raided == 0, raided)
t.check('and normal play wins back the store within that day: the goal is met, not let lapse', done is not None and done[1]['back'] and done[0] < 40, done or s)
t.done()
