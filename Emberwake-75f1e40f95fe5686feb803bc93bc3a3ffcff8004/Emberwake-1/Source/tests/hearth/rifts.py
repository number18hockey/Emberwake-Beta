# The shadow rift, shown, held and read (brief 9.1-9.3: game/16-hearth/84-rifts.js and the rift in 62-endgame.js; its
# numbers in BALANCE_CONFIG.rift). Checked here, for a rift of depth 1 and one of depth 2: within a second of it tearing
# open, the war table shows it with a legend entry, the HUD's arrow at the screen's edge points at it and says how far
# and which way, the corner map has it, the task's card says where it is, and it opened by its region's waystone. A step
# into its ring asks first, a card that holds the day: its depth, its waves and their size, each mutator in numbers,
# what sealing it gives, and NOT YET (which leaves it asleep). Between waves a countdown of at least 5 s on the HUD,
# and a swirl at its heart. A scripted fall in wave 2: wave 1 stays held, the banner says what waits, the pack lies at
# the ring's edge, and the next try starts at wave 2. Sealed, its line has the right plurals and says when and how deep
# the next opens, and a cairn with its depth stands on the board, the map and the land. A save keeps all of it. On a
# phone held on its side, the arrow's words keep clear of the stick and the buttons, the card fits, and a finger on STEP
# IN wakes it. All of it by keys, clicks, a finger and walking, as a player would.
import os, sys, json, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town, WALK

# (every word drawn in the next two pictures)
DRAWN = """(() => { if (!window.__dt) { window.__dt = drawText; window.__ts = textS; window.__to = textO;
  drawText = function (c, s, ...a) { if (window.__on) window.__got.push(String(s)); return window.__dt.call(this, c, s, ...a); };
  textS = function (c, s, ...a) { if (window.__on) window.__got.push(String(s)); return window.__ts.call(this, c, s, ...a); };
  textO = function (c, s, ...a) { if (window.__on) window.__got.push(String(s)); return window.__to.call(this, c, s, ...a); }; }
  window.__got = []; window.__on = 1; render(1); render(1); window.__on = 0; return window.__got; })()"""
# (a point of the picture, in the page's pixels)
PAGE = "(([x, y]) => { const r = cv.getBoundingClientRect(), k = r.width / cv.width; return [r.left + x * VS.ui * k, r.top + y * VS.ui * k]; })(%s)"
TIP = "(() => { render(1); return (TOWN.tip || []).map(l => String(l[0])); })()"
# (where a point of the country is on the war table's board)
BOARD = "(([x, y]) => { const h = HITS.find(q => q.tag === 'btn:board'), C = HC, k = h.w / C.tw; return [Math.round(h.x + (x - C.x0) / 16 * k), Math.round(h.y + (y - C.y0) / 16 * k)]; })(%s)"
# (the minimap's box, as last drawn)
MINI = """(() => { if (!window.__mini) { window.__mini = hMiniDraw; hMiniDraw = function (c, x, y, w, h) { window.__mb = [x, y, w, h]; return window.__mini.apply(this, arguments); }; } render(1); return 1; })()"""
# (a scripted fall, as waking.py has it: down, carried off, and awake)
FALL = """(() => { const u = HU.cmd; u.inv = 0; u.safeT = 0; hCmdFall(u, null); let n = 0; while (n < 900 && (HWD.fall > 0 || u.st === 'down')) { tick(); n++; } return n; })()"""
# (the banners drawn over the next frames, each with its words under it)
BANNERS = """(n => { if (!window.__bw) { window.__bw = hBigWords; hBigWords = function () { if (window.__bs && G.banner) window.__bs.add(G.banner.text + ' | ' + (G.banner.sub || '')); return window.__bw.apply(this, arguments); }; }
  window.__bs = new Set(); for (let i = 0; i < n; i++) { tick(); render(1); } const out = [...window.__bs]; window.__bs = null; return out; })"""
# (a way into the ring the keys can walk: from a place just outside one of its gaps (the widest first), to a place just
# inside it, then to its heart, open ground all along each leg as the keys walk it (slantwise, then straight: WALK), no
# tree, stone or water across it)
GAP = """(() => { const R = HS.endg.rift, Q = BALANCE_CONFIG.rift, W = hRiftWalls(), A = W.map(q => Math.atan2((q.y - R.y) / .8, q.x - R.x)).sort((a, b) => a - b), G = [];
  A.forEach((a, i) => { const b = i + 1 < A.length ? A[i + 1] : A[0] + Math.PI * 2; G.push([b - a, (a + b) / 2]); }); G.sort((p, q) => q[0] - p[0]);
  const open = (x0, y0, x1, y1) => { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 4)); for (let i = 0; i <= n; i++) if (hFree(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, 7, 0)) return false; return true; };
  const leg = (x0, y0, x1, y1) => { const dx = x1 - x0, dy = y1 - y0, m = Math.min(Math.abs(dx), Math.abs(dy)), xm = x0 + Math.sign(dx) * m, ym = y0 + Math.sign(dy) * m; return open(x0, y0, xm, ym) && open(xm, ym, x1, y1); };
  const at = (g, d) => [Math.round(R.x + Math.cos(g) * d), Math.round(R.y + Math.sin(g) * d * .8)];
  for (const [w, g] of G.slice(0, 3)) { const [ix, iy] = at(g, Q.r - 30); for (let d = Q.r + 40; d <= Q.r + 140; d += 10) { const [x, y] = at(g, d); if (leg(x, y, ix, iy) && leg(ix, iy, R.x, R.y + 10)) return [x, y, ix, iy, R.x, R.y, 1]; } }
  const g = G[0][1], [x, y] = at(g, Q.r + 40), [ix, iy] = at(g, Q.r - 30); return [x, y, ix, iy, R.x, R.y, 0]; })()"""

t = Town()
t.step(60); t.grow()
t.js("window.hSitesTick = () => {}; window.hWayTick = () => {}; window.hWildTick = () => {}; 0")   # (a quiet country: nothing comes at you while the rift is looked at)
QUIET = "(() => { HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; G.clock = .3; for (const r of HRES) HS.stock[r] = Math.max(HS.stock[r] | 0, 20); G.says = []; G.sayCur = null; TOWN.report = null; TOWN.repq = []; TOWN.ask = null; G.banner = null; G.bannerQ.length = 0; return 1; })()"
t.js(QUIET)
t.step(30)
Q = t.js("BALANCE_CONFIG.rift")
t.check('the rift keeps what is cleared, breathes 5 to 8 s between waves, and opens near a waystone (the config)', Q['keep'] == 1 and 300 <= Q['breath'] <= 480 and Q['near'] <= 650, [Q['keep'], Q['breath'], Q['near']])


def home():
    t.js("(() => { const u = HU.cmd; u.x = u.px = hMid() + 20; u.y = u.py = HPLAN.fire + 40; u.inv = 99999; TOWN.snap = 1; return 1; })()")
    t.step(3)


def opened(depth):
    """A rift tears open in the game's own time: within a second of it, the war table, the HUD's arrow, the corner map, the
    task's card and THE ROAD all show it."""
    home(); t.js(QUIET)
    o = t.js("""(() => { const E = HS.endg; HS.fire = Math.max(HS.fire, BALANCE_CONFIG.rift.fire); E.riftNext = 0; let n = 0; while (!E.rift && n < 600) { tick(); n++; } if (!E.rift) return null; window.__t0 = TOWN.t; return [E.rift.depth, n]; })()""")
    t.check('a beacon tears open a rift of depth %d in the game\'s own time' % depth, o is not None and o[0] == depth, o)
    if o is None:
        return None
    t.step(2); t.js(MINI)
    seen = t.js(DRAWN)
    R = t.js("""(() => { const R = HS.endg.rift, u = HU.cmd, A = TOWN.riftArrow, cx = TOWN.vl + TOWN.vw / 2, cy = TOWN.vt + TOWN.vh / 2, way = HC.way.stones.find(s => s.reg === R.reg); if (way) HS.way.lit[way.reg] = 1;   // (its waystone lit, as a player who went out that way has it: THE ROAD goes there)
      return { x: R.x, y: R.y, reg: HC.regs[R.reg].name, arrow: A, want: Math.atan2(R.y - 16 - cy, R.x - cx), words: 'THE RIFT: ' + hPaces(Math.hypot(R.x - u.x, R.y - u.y)) + ' paces ' + hDirWord(R.x - u.x, R.y - u.y),
        uw: VS.uw, uh: VS.uh, hud: TOWN.hudR, goal: TOWN.goalLab, way: way ? Math.round(Math.hypot(way.x - R.x, way.y - R.y)) : -1, mini: HRIFTS.mini, mb: window.__mb,
        mu: (() => { const C = HC, b = window.__mb, sx = Math.max(0, Math.min(C.tw - b[2], Math.round((u.x - C.x0) / 16 - b[2] / 2))), sy = Math.max(0, Math.min(C.th - b[3], Math.round((u.y - C.y0) / 16 - b[3] / 2))); return [Math.round(b[0] + (u.x - C.x0) / 16 - sx), Math.round(b[1] + (u.y - C.y0) / 16 - sy)]; })(),
        wa: Math.atan2(R.y - u.y, R.x - u.x), road: hTravelAll().filter(d => d.k === 'stone' && d.w).map(d => d.n + ' (' + d.w + ')'), wayN: way ? 'the waystone of ' + HC.regs[way.reg].name : '',
        lit: HC.way.stones.filter(s => HS.way.lit[s.reg]).map(s => [Math.round(Math.hypot(s.x - R.x, s.y - R.y)), 'the waystone of ' + HC.regs[s.reg].name]).sort((a, b) => a[0] - b[0])[0] }; })()""")
    A = R['arrow']
    over = A and A['lab'] and any(A['lab'][0] < r[0] + r[2] and A['lab'][0] + A['lab'][2] > r[0] and A['lab'][1] < r[1] + r[3] and A['lab'][1] + A['lab'][3] > r[1] for r in (R['hud'] or []) + ([R['goal']] if R['goal'] else []))
    edge = A and (min(A['tip'][0], R['uw'] - A['tip'][0]) <= 30 or min(A['tip'][1], R['uh'] - A['tip'][1]) <= 70)
    t.check('depth %d: the HUD\'s arrow is at the screen\'s edge, points at the rift, and says how far and which way ("%s")' % (depth, R['words']),
            bool(A) and abs(A['a'] - R['want']) < .02 and edge and A['words'] == R['words'] and R['words'] in ' '.join(seen) and not over, [A, R['want'], R['words'], over])
    # (the corner map: the tear itself where it is in view, else a pip at the map's edge on the line from you toward it)
    m, b, mu = R['mini'], R['mb'], R['mu']
    pip_ok = bool(m) and (m[2] == 1 or ((abs(m[0] - b[0]) <= 4 or abs(m[0] - (b[0] + b[2])) <= 5 or abs(m[1] - b[1]) <= 4 or abs(m[1] - (b[1] + b[3])) <= 5)
                                       and abs(((math.atan2(m[1] - mu[1], m[0] - mu[0]) - R['wa'] + math.pi) % (2 * math.pi)) - math.pi) < .15))
    t.check('depth %d: the corner map shows it, a pip at its edge on the line toward it' % depth, pip_ok, [m, b, mu, R['wa']])
    line = 'A RIFT IS OPEN: %s, depth %d (M shows where)' % (R['reg'], depth)
    t.check('depth %d: the task\'s card says "%s"' % (depth, line), line in ' '.join(seen), [q for q in seen if 'RIFT' in q or R['reg'] in q][:6])
    # (its own region's waystone is lit, as a player who has been there has it: THE ROAD's list names the lit one nearest the rift)
    t.check('depth %d: it opened %d paces from the waystone of its region (within %d, never nearer than %d), and THE ROAD\'s list says the rift is near the lit waystone nearest it' % (depth, R['way'], Q['near'], Q['r'] + 80),
            Q['r'] + 80 <= R['way'] <= Q['near'] and bool(R['lit']) and R['lit'][0] <= R['way'] and R['road'] == [R['lit'][1] + ' (a shadow rift near)'], [R['way'], R['road'], R['wayN'], R['lit']])
    if depth == 1:
        t.shot('rifts_arrow.png')
    # (M, then TAB: the war table, as a player opens it)
    t.key('KeyM'); t.step(1); t.key('Tab'); t.step(1)
    seen = t.js(DRAWN)
    p = t.js(BOARD % json.dumps([R['x'], R['y']]))
    pg = t.js(PAGE % json.dumps(p)); t.pg.mouse.move(pg[0], pg[1]); tip = t.js(TIP)
    dt = t.js("TOWN.t - window.__t0")
    t.check('depth %d: within a second of opening (%d ticks), the war table marks it, the pointer over it names it, and its legend has the rift' % (depth, dt),
            dt <= 60 and t.js("UI.open") == 'wartable' and bool(tip) and tip[0] == 'A SHADOW RIFT' and 'rift' in seen, [dt, tip, [q for q in seen if len(q) < 9][:20]])
    if depth == 1:
        t.shot('rifts_table.png')
    t.key('Escape'); t.step(2)
    if t.js("UI.open"):
        t.key('Escape'); t.step(2)
    return R


def walk_in():
    """From just outside one of its gaps (the widest with open ground all the way in), walk into the ring with the keys,
    as a player does."""
    g = t.js(GAP)
    t.js("(([x, y]) => { const u = HU.cmd; u.x = u.px = x; u.y = u.py = y; u.inv = 99999; TOWN.snap = 1; return 1; })(%s)" % json.dumps(g[:2]))
    t.step(3)
    t.pg.evaluate(WALK, [g[2], g[3], 600])
    r = t.pg.evaluate(WALK, [g[4], g[5] + 10, 900])
    return g, r


def seal(R):
    """Walk to its heart and hold E there, as a player does. Says what stood about you as E went down."""
    t.pg.evaluate(WALK, [R['x'], R['y'] + 6, 600]); t.step(4)
    pre = t.js("(() => { const u = HU.cmd, R = HS.endg.rift, N = HWD.near; return { d: R ? Math.round(Math.hypot(u.x - R.x, u.y - R.y)) : -1, near: N && N.label, ask: TOWN.ask && TOWN.ask.title, open: UI.open, speed: hearthSpeed(), hp: u.hp, st: u.st }; })()")
    t.pg.keyboard.down('KeyE'); t.step(Q['seal'] + 30); t.pg.keyboard.up('KeyE'); t.step(2)
    return pre


def clear_wave():
    """Whoever came out of the rift is gone (the fight itself is not what is checked here)."""
    return t.js("(() => { let n = 0; for (let i = 0; i < 600 && !HEND.wave.length && HS.endg.rift && HS.endg.rift.st === 'on'; i++) { tick(); n++; } const k = HEND.wave.length; for (const q of HEND.wave) q.gone = true; tick(); return [k, HS.endg.rift && HS.endg.rift.wave]; })()")


# ======================== a rift of depth 1 ========================
R1 = opened(1)

# ---- stepping in asks first ----
g, w = walk_in()
o = t.js("(() => { const A = TOWN.ask, R = HS.endg.rift; return { title: A && A.title, st: R.st, speed: hearthSpeed(), lines: A ? A.lines.map(l => Array.isArray(l) ? l[0] : l) : [] }; })()")
t.check('a step into the ring asks first: a card that holds the day, and the rift still asleep', o['title'] == 'THE RIFT, DEPTH 1' and o['st'] == 'open' and o['speed'] == 0, [o, w, g])
t.check('the card says how many waves, and how many in each, and what sealing it gives (1 relic, not 1 relics)', any('3 waves of ' in l for l in o['lines']) and any(l.startswith('Sealed, it gives ') and '1 relic,' in l for l in o['lines']), o['lines'])
t.check('a click on STEP IN wakes it', t.press('rift step in') and t.js("HS.endg.rift.st") == 'on' and not t.js("!!TOWN.ask"), t.js("[HS.endg.rift.st, TOWN.ask && TOWN.ask.title]"))

# ---- the first wave, then a breath with its countdown ----
k = clear_wave()
t.check('the first wave comes out of the dark', k[0] > 0 and k[1] == 1, k)
# (each tick of the breath, drawn: what the HUD says, and whether the swirl gathers at the heart; a picture halfway)
BREATH = """(most => { if (!window.__sw) { window.__sw = hRiftSwirl; hRiftSwirl = function (c, R) { if (R.st === 'on' && !HEND.wave.length && HEND.pause > 0) window.__swn = (window.__swn | 0) + 1; return window.__sw.apply(this, arguments); }; }
  let n = 0; TOWN.snap = 1; while (n < most && !HEND.wave.length) { tick(); render(1); n++; window.__seq.push(HRIFTS.hud); } return n; })"""
t.js("window.__seq = []; window.__swn = 0; 0")
t.pg.evaluate(BREATH, 150)
t.pg.mouse.move(640, 600); t.shot('rifts_breath.png')
t.pg.evaluate(BREATH, 900)
o = t.js("""(() => { const seq = window.__seq, n = seq.length;
  const cd = seq.filter(s => /WAVE 2 IN \\d+$/.test(s)), nums = cd.map(s => +s.match(/IN (\\d+)$/)[1]);
  return { n, cd: cd.length, first: cd[0], nums: [...new Set(nums)], down: nums.every((v, i) => !i || v <= nums[i - 1]), held: HS.endg.rift.held, wave: HS.endg.rift.wave, swirl: window.__swn, after: HRIFTS.hud }; })()""")
t.check('between waves a countdown is on the HUD for at least 5 s ("%s"), counting down, while a swirl gathers at the heart' % o['first'],
        o['cd'] >= 300 and o['first'] == 'THE RIFT: 1 OF 3 HELD · WAVE 2 IN %d' % math.ceil(Q['breath'] / 60) and o['nums'][0] >= 5 and o['down'] and o['swirl'] >= 300, o)
t.check('then the second wave comes, and the HUD counts it', o['wave'] == 2 and o['after'].startswith('THE RIFT: WAVE 2 OF 3 · '), o)
t.shot('rifts_wave.png')

# ---- a scripted fall in wave 2 ----
t.js("(() => { hPackAdd('food', 2); return 1; })()")
n = t.js(FALL)
o = t.js("""(() => { const R = HS.endg.rift, Q = BALANCE_CONFIG.rift, D = HS.drop; return { st: R.st, held: R.held, wave: R.wave, foes: HEND.wave.length, ban: [G.banner, ...G.bannerQ].filter(Boolean).map(b => b.text + ' | ' + b.sub),
  drop: D && [Math.round(Math.hypot(D.x - R.x, (D.y - R.y) / .8)), hFree(D.x, D.y, 6, 0)], edge: Q.r + Q.edge }; })()""")
t.check('after a fall in wave 2, wave 1 still counts: 1 of 3 held, and the rift asleep again', o['st'] == 'open' and o['held'] == 1 and o['wave'] == 1 and o['foes'] == 0, [n, o])
t.check('the pack lies at the ring\'s edge, just out past its walls, on ground that can be stood on', o['drop'] is not None and abs(o['drop'][0] - o['edge']) <= 3 and o['drop'][1] == 0, o['drop'])
b = t.js(BANNERS + "(1500)")
t.check('the banners say what is held, what waits, and where the pack is', 'THE RIFT: 1 OF 3 HELD | wave 2 of 3 waits for you' in b and any('your pack lies at the rift\'s edge' in q for q in b), [b, o['ban']])

# ---- kept: a save and a reload ----
t.js("(() => { G.dirty = true; saveWorld(true); return 1; })()")
t.reload(); t.step(3)
t.js("window.hSitesTick = () => {}; window.hWayTick = () => {}; window.hWildTick = () => {}; 0"); t.js(QUIET)
o = t.js("(() => { const R = HS.endg.rift; return R && [R.st, R.held, R.wave, R.depth]; })()")
t.check('a save keeps the wave held', o == ['open', 1, 1, 1], o)

# ---- the next try starts at wave 2 ----
g, w = walk_in()
o = t.js("(() => { const A = TOWN.ask; return { title: A && A.title, lines: A ? A.lines.map(l => Array.isArray(l) ? l[0] : l) : [] }; })()")
t.check('walking in again, the card says what is held', o['title'] == 'THE RIFT, DEPTH 1' and '1 of 3 held: wave 2 comes first.' in o['lines'], o)
t.press('rift step in')
k = clear_wave()
t.check('the next try starts at wave 2', k[0] > 0 and k[1] == 2, k)
t.js("(() => { let n = 0; while (n < 900 && !HEND.wave.length) { tick(); n++; } return n; })()")
k = clear_wave()
o = t.js("(() => { for (let i = 0; i < 5; i++) tick(); const R = HS.endg.rift; return [R.st, R.held]; })()")
t.check('with its third wave cleared, all three are held and its heart waits to be sealed', k[1] == 3 and o == ['seal', 3], [k, o])

# ---- sealed: the right plurals, what is next, and a cairn ----
pre = seal(R1)
o = t.js("(() => { const B = [G.banner, ...G.bannerQ].filter(b => b && b.text === 'THE RIFT IS SEALED')[0], E = HS.endg; return { rift: E.rift, sub: B && B.sub, cairns: E.cairns, depth: E.depth, log: HS.log ? HS.log.slice(-6).map(l => Array.isArray(l) ? l[1] || l[0] : l) : [] }; })()")
t.check('held E at its heart seals it: the line has the right plurals (1 relic)', o['rift'] is None and bool(o['sub']) and '1 relic' in o['sub'] and '1 relics' not in o['sub'], [o['sub'], pre])
t.check('and says what is next: "the next rift opens tomorrow, at depth 2, somewhere in the far country (M will show it)"', bool(o['sub']) and o['sub'].endswith('the next rift opens tomorrow, at depth 2, somewhere in the far country (M will show it)'), o['sub'])
t.check('a cairn stands where it was, with its depth', len(o['cairns'] or []) == 1 and o['cairns'][0]['depth'] == 1 and o['cairns'][0]['x'] == R1['x'], o['cairns'])
t.js(QUIET)
t.key('KeyM'); t.step(1)
seen = t.js(DRAWN)
mk = t.js("HMAP.marks.filter(q => q.k === 'cairn').map(q => q.tip.map(l => l[0]))")
t.check('the map marks the cairn, with its tip, and says what the mark is', len(mk) == 1 and mk[0][0] == 'A CAIRN' and 'depth 1' in mk[0][1] and 'where a rift was sealed' in seen, [mk, [q for q in seen if 'seal' in q]])
t.key('Tab'); t.step(1)
seen = t.js(DRAWN)
c0 = o['cairns'][0]
p = t.js(BOARD % json.dumps([c0['x'], c0['y']]))
pg = t.js(PAGE % json.dumps(p)); t.pg.mouse.move(pg[0], pg[1]); tip = t.js(TIP)
t.check('the board shows the cairn, its depth beside it; the pointer over it says what it is; the legend has it', bool(tip) and tip[0] == 'A CAIRN' and 'a rift of depth 1 was sealed here, on day' in ' '.join(tip) and 'cairn' in seen and '1' in seen, [tip, [q for q in seen if len(q) < 9][:24]])
t.shot('rifts_cairn.png')
t.key('Escape'); t.step(2)
if t.js("UI.open"):
    t.key('Escape'); t.step(2)

# ======================== a rift of depth 2 ========================
R2 = opened(2)

# ---- its card: every mutator in numbers; NOT YET leaves it asleep ----
t.js("(() => { HS.endg.rift.mut = ['frenzy', 'iron', 'swarm', 'gloom', 'blight']; return 1; })()")
g, w = walk_in()
seen = t.js(DRAWN)
M = Q['mut']
pc = lambda k: '%d%%' % round(k * 100)
want = {'FRENZY': 'FRENZY: they strike %s harder and move %s faster' % (pc(M['frenzy']['dm'] - 1), pc(M['frenzy']['spd'] - 1)),
        'IRON': 'IRON: they are %s tougher, and their armour turns %s more of each blow' % (pc(M['iron']['hp'] - 1), pc(M['iron']['arm'])),
        'SWARM': 'SWARM: %s more of them, each %s frailer' % (pc(M['swarm']['n'] - 1), pc(1 - M['swarm']['hp'])),
        'GLOOM': 'GLOOM: it is %s darker in the ring, and %d paces out from it' % (pc(M['gloom']['dark']), M['gloom']['out']),
        'BLIGHT': 'BLIGHT: standing in the ring eats %d health every %s s' % (M['blight']['hp'], ('%.2f' % (M['blight']['every'] / 60)).rstrip('0').rstrip('.'))}
txt = ' '.join(seen)
t.check('the card before you step in shows every mutator in numbers (FRENZY: they strike 30% harder and move 15% faster)', all(v in txt for v in want.values()) and t.js("TOWN.ask && TOWN.ask.title") == 'THE RIFT, DEPTH 2', [k for k, v in want.items() if v not in txt])
n2 = t.js("hRiftWaveN(HS.endg.rift)")
t.check('and its waves, their size, how much harder its depth makes them, and the reward (2 relics)', ('3 waves of %d of the dark' % n2) in txt and ('%s tougher and strike %s harder' % (pc(Q['hp']), pc(Q['dm']))) in txt and '2 relics' in txt, [q for q in seen if 'wave' in q or 'Seal' in q])
t.pg.mouse.move(640, 380); t.shot('rifts_card.png')
t.check('NOT YET puts the card away, and the rift stays asleep while you stand in it', t.press('rift not yet') and t.js("(() => { for (let i = 0; i < 90; i++) tick(); return [HS.endg.rift.st, !!TOWN.ask]; })()") == ['open', False], t.js("[HS.endg.rift.st, TOWN.ask && TOWN.ask.title]"))
g, w = walk_in()
t.check('out of the ring and in again, it asks again; STEP IN wakes it', t.js("TOWN.ask && TOWN.ask.title") == 'THE RIFT, DEPTH 2' and t.press('rift step in') and t.js("HS.endg.rift.st") == 'on', t.js("[HS.endg.rift.st, TOWN.ask && TOWN.ask.title]"))
for i in range(3):
    clear_wave()
    t.js("(() => { let n = 0; while (n < 900 && !HEND.wave.length && HS.endg.rift.st === 'on') { tick(); n++; } return n; })()")
t.js("(() => { for (let i = 0; i < 5; i++) tick(); return 1; })()")
pre = seal(R2)
o = t.js("(() => { const B = [G.banner, ...G.bannerQ].filter(b => b && b.text === 'THE RIFT IS SEALED')[0], E = HS.endg; return { rift: E.rift, sub: B && B.sub, cairns: (E.cairns || []).map(q => q.depth) }; })()")
t.check('sealed at depth 2: "2 relics", the next at depth 3, and a second cairn', o['rift'] is None and bool(o['sub']) and '2 relics' in o['sub'] and 'at depth 3' in o['sub'] and o['cairns'] == [1, 2], [o, pre])

# ---- kept: the cairns, and an old save with none of it ----
t.js("(() => { G.dirty = true; saveWorld(true); return 1; })()")
t.reload(); t.step(3)
# (a town saved before any of this: its rift has no waves held, and it has no cairns)
o = t.js("""(() => { const E = HS.endg; const back = (E.cairns || []).map(q => q.depth); const S = { endg: { depth: 1, best: 0, sealed: 0, riftNext: 0, riftCall: 0, moon: 0, moonDay: 0, moons: 0, rift: null }, heir: { lv: {} } };
  hEndLoad(S, { endg: { moon: 0, moonDay: 0, moons: 0, depth: 3, best: 2, sealed: 2, riftNext: 0, riftCall: 0, rift: { x: 100, y: 200, reg: 3, seed: 7, depth: 3, mut: ['iron'] } } });
  return [back, S.endg.rift.st, S.endg.rift.held, S.endg.cairns]; })()""")
t.check('a save keeps the cairns; an old save loads with nothing held and no cairns', o == [[1, 2], 'open', 0, []], o)

# ======================== on a phone, held on its side ========================
bad, errs = t.bad, t.errs[:]; t.b.close(); t.pw.stop()   # (one browser at a time: what this one found is carried over)
t = Town(size=(844, 390), phone=True); t.bad += bad; t.errs[:0] = errs
t.step(60); t.grow()
t.js("window.hSitesTick = () => {}; window.hWayTick = () => {}; window.hWildTick = () => {}; 0"); t.js(QUIET)
home(); t.js(QUIET)
# (a rift of depth 2 with all five of its mutators: the longest card there is)
o = t.js("""(() => { const E = HS.endg; HS.fire = Math.max(HS.fire, BALANCE_CONFIG.rift.fire); E.depth = 2; E.riftNext = 0; let n = 0; while (!E.rift && n < 600) { tick(); n++; }
  if (!E.rift) return null; E.rift.mut = ['frenzy', 'iron', 'swarm', 'gloom', 'blight']; return E.rift.depth; })()""")
t.look()
A = t.js("(() => { const A = TOWN.riftArrow; return A && { words: A.words, lab: A.lab, clear: !A.lab || touchClear(...A.lab) }; })()")
t.check('on a phone: the arrow points at the rift, and its words keep clear of the stick and the buttons', o == 2 and bool(A) and A['clear'], [o, A])
g, w = walk_in(); t.look()
L = t.js("""(() => { const A = TOWN.ask; if (!A) return null; const L = hAskLay(VS.uw, VS.uh), B = HITS.filter(h => /^btn:rift /.test(h.tag));
  return { title: A.title, box: [L.x, L.y, L.w, L.h], uw: VS.uw, uh: VS.uh, btns: B.map(h => [h.tag, h.x >= 0 && h.y >= 0 && h.x + h.w <= VS.uw && h.y + h.h <= VS.uh && touchClear(h.x, h.y, h.w, h.h)]) }; })()""")
fits = bool(L) and L['box'][0] >= 0 and L['box'][1] >= 0 and L['box'][0] + L['box'][2] <= L['uw'] and L['box'][1] + L['box'][3] <= L['uh']
t.check('on a phone: the card with all five mutators fits on the screen, and its two buttons are clear of the touch controls', fits and L['title'] == 'THE RIFT, DEPTH 2' and sorted(b[0] for b in L['btns']) == ['btn:rift not yet', 'btn:rift step in'] and all(b[1] for b in L['btns']), [L, w])
t.shot('rifts_phone.png')
t.check('on a phone: a finger on STEP IN wakes it', t.tap('rift step in') and t.js("HS.endg.rift.st") == 'on' and not t.js("!!TOWN.ask"), t.js("[HS.endg.rift.st, TOWN.ask && TOWN.ask.title]"))
t.done()
