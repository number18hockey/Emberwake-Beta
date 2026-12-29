# The mountains (66-mountains.js; the numbers in BALANCE_CONFIG.mountains and BALANCE_CONFIG.world.masses). In a new world
# and in one from before (each of the same seed): no bare rock lies flat, every tile of it has a mountain on it, and that
# mountain stands the higher the further in from the rock's edge it lies; none stands over a road, a stronghold, a village,
# a waystone or what lies by a road, and over a place's rim only by a hair. At the foot of a great one its top is far off
# the screen and it takes up much of the picture, with no tile of rock in view left bare. Behind one, what of it stands
# over the land there thins out about the warden, eased there and back, and they are seen whole; its body, over its own
# rock, stays whole. Elsewhere a foe behind it is seen through it, faintly, and a deer is not. A quiet band of trees is
# still drawn as one strip where a mountain's foot is on it, and the picture is the same with the strips as without. One
# that is painted is drawn in every frame, whatever else is still to be painted. The pictures kept stay within their number. Where rock lies: in a new world in a few ranges of great masses clear of the rivers, with
# everything still to be walked to and no water in the middle of one; in a world from before, tile for tile where it was (the numbers in
# GOLD were taken from the game as it was before the mountains were made anew). Pictures: mountains_*.png.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

# a country laid out for a seed (and in the manner of an older version of the country), with nothing coming out of it
LAY = """([seed, cv]) => { SEED = seed; const e = JSON.parse(JSON.stringify(hearthSave())); e.cv = cv || BALANCE_CONFIG.world.now; hearthLoad(e); HC.key = null; hearthBegin(false);
  HBESTS.t = HSITE.ambT = 1e15; HS.nextRaid = 1e12; HS.come = 1e12; G.clock = .3; updateSun(); G.banner = null; G.bannerQ.length = 0; G.says = []; G.sayCur = null; return HC.cv; }"""
QUIET = "(() => { window.hSitesTick = () => {}; window.hWayTick = () => {}; window.hWildTick = () => {}; return 1; })()"
# all of a country's mountains, each picture painted once (for where each of its columns of pixels begins) and let go again
ALL = """() => { const C = HC, T = HMTN, tw = C.tw, th = C.th, out = {}; let t = performance.now(); T.k = null; hMtnMake(); out.made = Math.round(performance.now() - t);
  let n = 0, ms = 0; for (const col of T.col) for (const r of col) { t = performance.now(); hMtnPaint(r); ms += performance.now() - t; const H = r.cv.height, a = r.cv.getContext('2d').getImageData(0, 0, 16, H).data; r.tops = []; for (let c = 0; c < 16; c++) { let q = 0; while (q < H && !a[(q * 16 + c) * 4 + 3]) q++; r.tops.push(r.top + q); } T.px -= 16 * H; r.cv = null; n++; } T.all.length = 0; T.px = 0; out.pictures = n; out.each = +(ms / n).toFixed(2);
  // by how many pixels a mountain stands over a point of the ground to the north of it (that is not painted as rock itself)
  const S = C.wildG ? C.sites.concat(C.wildG) : C.sites, over = window.__over = (x, y) => { const lx = Math.floor(x - HC.x0), ly = y - HC.y0; let v = 0; for (const r of HMTN.col[Math.max(0, Math.min(HC.tw - 1, lx >> 4))]) if (r.n > ly - 6) v = Math.max(v, ly - r.tops[lx & 15]); return Math.round(v); };
  window.__open = (x, y) => [-8, 0, 8].every(e => over(x + e, y) <= 0);   // (no rock in front of it, nor a little to either side)
  out.road = []; for (const r of C.roads) for (const p of r.pts) if (over(p[0], p[1]) > 3) out.road.push([p[0], p[1], over(p[0], p[1])]);
  out.held = []; for (const id in C.castles) { const Q = C.castles[id], b = hHamPlan(C.sites[id], Q).box; for (const B of [[Q.x0, Q.yN, Q.x1, Q.yS + 40], b]) if (B[2] > B[0]) for (let x = B[0]; x <= B[2]; x += 8) for (let y = B[1]; y <= B[3]; y += 8) if (over(x, y) > 10 && !hRockPx(x - C.x0, y - C.y0, S)) out.held.push([+id, x, y, over(x, y)]); }
  out.by = C.way.stones.concat(C.way.spots).filter(p => over(p.x, p.y) > 6).length;
  out.rim = Math.max(...C.sites.map(s => { let v = 0; for (let q = 0; q < 48; q++) v = Math.max(v, over(s.x + Math.cos(q / 48 * TAU) * s.r * .97, s.y + Math.sin(q / 48 * TAU) * s.r * .97)); return v; }));
  // the rock itself: how many tiles of it have a run of their own; of those well in from its edge, how many lie flat
  let rock = 0, run = 0, deep = 0, flat = 0; for (let o = 0; o < tw * th; o++) if (C.k[o] === HK.rock) rock++;
  for (const col of T.col) for (const r of col) for (let j = r.n >> 4; j < r.y >> 4; j++) { const o = j * tw + r.i; if (C.k[o] === HK.rock) run++; if (T.d[o] < 56) continue; deep++; hMtnAt(r.i * 16 + 8, j * 16 + 8, r.m, r.m.S, []); if (T.h < 14) flat++; }
  out.rock = [rock, run, +(rock / tw / th * 100).toFixed(1)]; out.flat = +(flat / deep * 100).toFixed(1);
  const A = [...new Set([].concat(...T.col).map(r => r.m))].sort((a, b) => b.n - a.n); out.masses = A.length; out.big = A.slice(0, 8).map(m => [m.n, Math.round(m.d), Math.round(m.H)]); out.share = +(A.filter(m => m.n >= 300).reduce((s, m) => s + m.n, 0) / rock).toFixed(2); out.top = Math.round(Math.max(...A.map(m => m.H)));
  // what can be walked to, and how much of it lies behind a mountain
  const near = (x, y) => { const o = hTileOf(x, y); for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (C.ok[o + j * tw + i]) return true; return false; };
  out.shut = [...C.sites, ...C.wild, ...C.way.stones].filter(p => !near(p.x, p.y)).length; let walk = 0, hid = 0, pocket = 0; for (let j = 0, o = 0; j < th; j++) for (let i = 0; i < tw; i++, o++) { if (C.ok[o]) { walk++; if (over(C.x0 + i * 16 + 8, C.y0 + j * 16 + 8) > 24) hid++; } else if (HK_COST[C.k[o]]) pocket++; } out.hid = +(hid / walk * 100).toFixed(1); out.pocket = pocket;
  out.laid = C.masses.length; out.wet = C.masses.filter(m => { for (let q = 0; q < 24; q++) for (const f of [0, .2, .4]) if (C.k[hTileOf(C.x0 + m.x + Math.cos(q / 24 * TAU) * m.c * f, C.y0 + m.y + Math.sin(q / 24 * TAU) * m.c * f / BALANCE_CONFIG.world.masses.flat)] === HK.water) return true; return false; }).length;
  return out; }"""
# the foot of the tallest picture there is of one of the greatest mountains, where there is open ground to stand on
FOOT = """() => { const C = HC, T = HMTN, tw = C.tw; let best = null; for (const col of T.col) for (const r of col) { const j = (r.y >> 4) + 1, h = r.y - r.top; if (h < 200 || r.i < 24 || r.i > tw - 24 || j > C.th - 14 || (best && h <= best[2])) continue; const x = C.x0 + r.i * 16 + 8, y = C.y0 + r.y + 22; if (!C.ok[j * tw + r.i] || !C.ok[(j + 1) * tw + r.i] || !__open(x, y) || hFree(x, y, 6, 0)) continue; best = [x, y, h]; } return best; }"""
# a spot to walk on with a mountain over it and over all about it, the nearest there is to the middle of a great one
BEHIND = """() => { const C = HC, T = HMTN, tw = C.tw, A = [...new Set([].concat(...T.col).map(r => r.m))].filter(m => m.H > 200); let best = null, bd = 1e9; const lab = new Set(A);
  for (let j = 14; j < C.th - 14; j++) for (let i = 24; i < tw - 24; i++) { if (!C.ok[j * tw + i]) continue; const x = C.x0 + i * 16 + 8, y = C.y0 + j * 16 + 8; if (__over(x, y) < 60 || __over(x - 40, y) < 50 || __over(x + 40, y) < 50 || hFree(x, y, 6, 0)) continue; let m = null; for (const r of T.col[i]) if (lab.has(r.m) && r.n > y - C.y0) { m = r.m; break; } if (!m) continue;
    const d = Math.min(...m.S.filter(s => !s.of).map(s => Math.hypot(s.x - i * 16, s.y - j * 16))) - m.H; if (d < bd) { bd = d; best = [x, y, __over(x, y)]; } } return best; }"""
PUT = "([x, y]) => { const u = HU.cmd; u.x = u.px = x; u.y = u.py = y; u.path = null; u.inv = 1e9; HWD.reg = hRegAt(x, y).id; TOWN.snap = 1; hCamTick(); G.banner = null; G.bannerQ.length = 0; return 1; }"
# the rock on the screen as it is drawn: how much of the picture it covers, whether the one the warden stands under goes up
# past the top, how many tiles of rock in view have none of it over them, how far it is thinned near the warden and far
# from them (its fullest near, its faintest far; of all that stands up to them and past), how open it is, and of the picture
# they stand behind [how many rows of it, of eight pixels each, are over land, and how strongly the strongest is drawn; how
# many are over rock with no land near, and how strongly the faintest is drawn; and how strongly its foot]
SEEN = """() => { render(1); const u = HU.cmd, M = BALANCE_CONFIG.mountains, L = HSIGHT.tall.filter(e => e[7]), at = (x, y) => L.some(e => x >= e[0] && x < e[0] + 16 && y >= e[1] && y < e[4]); let n = 0, on = 0; for (let y = 4; y < TOWN.vh; y += 8) for (let x = 4; x < TOWN.vw; x += 8) { n++; if (at(TOWN.vl + x, TOWN.vt + y)) on++; }
  let bare = 0; for (let y = TOWN.vt + 8; y < TOWN.vt + TOWN.vh - 8; y += 16) for (let x = TOWN.vl + 8; x < TOWN.vl + TOWN.vw - 8; x += 16) { const o = hTileOf(x, y), X = HC.x0 + (o % HC.tw) * 16 + 8, Y = HC.y0 + Math.floor(o / HC.tw) * 16 + 8; if (HC.k[o] === HK.rock && !at(X, Y)) bare++; }
  const own = L.filter(e => u.x >= e[0] && u.x < e[0] + 16 && e[4] < u.y), S = L.filter(e => e[4] > u.y && e[1] < u.y), by = (a, b) => S.filter(e => { const d = Math.abs(e[0] + 8 - u.x); return d >= a && d < b; }).map(e => +e[5].toFixed(2));
  const i = (u.x - HC.x0) >> 4, ly = u.y - HC.y0, r = HMTN.col[i].find(r => r.cv && r.n > ly - 6 && r.top < ly - 5), body = [0, 0, 0, 1, 0], land = (a, b) => HC.k[b * HC.tw + a] !== HK.rock, vh = TOWN.vh, sheet = { globalAlpha: 1, drawImage(...q) {
    body[4] = +this.globalAlpha.toFixed(3); for (let y = q.length > 3 ? q[2] : 0, e = q.length > 3 ? y + q[4] : r.cv.height; y < e; y += 8) { const j = (r.top + y + 4) >> 4; if (r.top + y + 4 > r.y) break; if (land(i, j)) { body[0]++; body[1] = Math.max(body[1], +this.globalAlpha.toFixed(3)); continue; } let near = false; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) near = near || land(i + a, j + b); if (!near) { body[2]++; body[3] = Math.min(body[3], +this.globalAlpha.toFixed(3)); } } } };
  if (r) { TOWN.vh = 4000; hMtnDraw(sheet, r); TOWN.vh = vh; }   // (all of it, down to its foot, and not only what the view shows)
  return { body: r ? body : null, share: +(on / n).toFixed(2), past: own.length ? Math.round(TOWN.vt - Math.min(...own.map(e => e[1]))) : null, bare, near: Math.max(0, ...by(0, M.near)), far: Math.min(1, ...by(M.far, 1e9)), n: L.length, k: +HMTN.eye[0].k.toFixed(2) }; }"""
# whoever is drawn a second time, over what stands before them: [the warden, a foe, a deer], how strongly each
OVER = """() => { const got = {}, _d = hUnitDraw; window.hUnitDraw = function (c, q, x, y, gh) { if (gh) got[q === HU.cmd ? 'me' : q === window.__foe ? 'foe' : q === window.__doe ? 'doe' : 'other'] = +gh.toFixed(2); return _d.apply(this, arguments); }; render(1); window.hUnitDraw = _d; return got; }"""
# a place for the warden within sight of a hidden spot, with no rock over it
BESIDE = """([x, y]) => { let best = null, bd = 1e9; for (let dy = -120; dy <= 120; dy += 12) for (let dx = -250; dx <= 250; dx += 12) { const X = x + dx, Y = y + dy, d = Math.hypot(dx, dy); if (Math.abs(dx) < 150 || d >= bd || !HC.ok[hTileOf(X, Y)] || !__open(X, Y) || hFree(X, Y, 6, 0)) continue; bd = d; best = [X, Y]; } return best; }"""
# two frames of the same instant, one with strips and one without (as in perf.py)
SAME = """(n => { const now = performance.now, t0 = now.call(performance); performance.now = () => t0; const K = BALANCE_CONFIG.perf.strip, grab = () => ctx.getImageData(0, 0, cv.width, cv.height).data; render(1); grab(); grab(); grab();
  const rnd = Math.random; let seed = 7; const fake = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, frame = on => { K.on = on; Math.random = fake; for (let i = 0; i < n; i++) render(1); seed = 7; render(1); Math.random = rnd; return grab(); };
  const A = frame(false), B = frame(false), Cc = frame(true), st = [HSTRIP.on, HSTRIP.part, HSTRIP.one]; performance.now = now; K.on = true;
  let ab = 0, ac = 0, big = 0; for (let i = 0; i < A.length; i += 4) { if (A[i] !== B[i] || A[i + 1] !== B[i + 1] || A[i + 2] !== B[i + 2]) ab++; const d = Math.max(Math.abs(A[i] - Cc[i]), Math.abs(A[i + 1] - Cc[i + 1]), Math.abs(A[i + 2] - Cc[i + 2])); if (d) { ac++; if (d > 2) big++; } }
  return { same: ab, differ: ac, over: big, bands: st, px: A.length / 4, rock: HSIGHT.tall.filter(e => e[7]).length }; })"""
KEPT = """(P => { const M = BALANCE_CONFIG.mountains, was = M.keep; M.keep = 1; let most = 0, ok = true; for (const [x, y] of P) { const u = HU.cmd; u.x = u.px = x; u.y = u.py = y; TOWN.snap = 1; hCamTick(); render(1); render(1); render(1);
  const T = HMTN, use = T.all.filter(r => r.use >= T.f - 1).reduce((s, r) => s + 16 * r.cv.height, 0); ok = ok && T.px === T.all.reduce((s, r) => s + 16 * r.cv.height, 0) && T.px <= Math.max(1e6, use) + M.count * 16 * 1300; most = Math.max(most, T.px); } M.keep = was; return [ok, most, HMTN.all.length]; })"""
# a column of rock with one mountain close behind another: the one behind not painted, and a frame with no time to paint it.
# [whether each of the two is listed: as things stood; in that frame; in the next], and how many there are in view each time
HELD = """() => { const C = HC, T = HMTN, M = BALANCE_CONFIG.mountains, most = M.most, man = G.manual; hMtnMake(); let at = null;
  for (let i = 0; i < C.tw && !at; i++) { const c = T.col[i]; for (let k = 1; k < c.length; k++) if (c[k].y - c[k - 1].y < 400) { at = [i, c[k - 1], c[k]]; break; } } if (!at) return null;
  const [i, a, b] = at, box = [C.x0 + i * 16 - 200, C.x0 + i * 16 + 216, C.y0 + a.y - 100, C.y0 + b.y + 40], list = () => { const L = []; hMtnList(L, ...box); return [L.length, [a, b].map(r => L.some(e => e[2] === r))]; }, one = list();
  T.px -= 16 * a.cv.height; T.all.splice(T.all.indexOf(a), 1); a.cv = null; M.most = -1; G.manual = false; const two = list(); M.most = most; G.manual = man; return [one, two, list()]; }"""
HASH = "([seed, cv]) => { SEED = seed; hearthLoad(null); HS.cv = cv; hCountrySize(cv); HC.key = null; hCountryMake(); let h = 2166136261; const k = HC.k; for (let i = 0; i < k.length; i++) h = Math.imul(h ^ k[i], 16777619); return h >>> 0; }"
GOLD = {'101/1': 1206517075, '101/2': 245287337, '101/3': 1447139039, '303/1': 1895136339, '303/2': 1066246170, '303/3': 2578563407}

t = Town()
t.js(QUIET); t.grow(); t.step(30)
M = t.js("BALANCE_CONFIG.mountains")

def eased(n=9):   # (what is eased by the tick follows only while frames are drawn between them)
    for _ in range(n): t.step(3)

for cv, name in ((0, 'new'), (3, 'old')):
    v = t.pg.evaluate(LAY, [101, cv]); t.step(1); a = t.pg.evaluate(ALL)
    print('   ', name, 'country version', v, a, flush=True)
    t.check(name + ': no road, stronghold, village, waystone or thing by a road lies behind a mountain, and of a place no more than its rim', a['road'] == [] and a['held'] == [] and a['by'] == 0 and a['rim'] <= 14, [a['road'][:3], a['held'][:3], a['by'], a['rim']])
    t.check(name + ': every tile of bare rock has a mountain on it, and well in from its edge hardly any lies flat', a['rock'][0] == a['rock'][1] and a['flat'] <= (5 if name == 'new' else 20), [a['rock'], a['flat']])
    t.check(name + ': little of what can be walked on lies behind one, every place and waystone can be walked to, and next to nothing is shut in', a['hid'] <= 3 and a['shut'] == 0 and a['pocket'] <= 1600, [a['hid'], a['shut'], a['pocket']])
    if name == 'new':
        t.check('new: rock lies in a few great masses, hardly any of it outside them, and the greatest stand far higher than the screen shows', v >= 4 and 8 <= a['laid'] <= 60 and a['masses'] <= 40 and a['share'] >= .85 and a['big'][0][0] >= 1500 and a['top'] >= 480 and 3 <= a['rock'][2] <= 14, [v, a['laid'], a['masses'], a['share'], a['big'][:3], a['top'], a['rock'][2]])
        t.check('new: no pool, lake or river in the middle of one', a['wet'] == 0, a['wet'])
    else:
        t.check('old: its ridges are where they were, a great many of them (none of the new masses)', v == 3 and a['laid'] == 0 and a['masses'] > 100 and a['rock'][2] > 9, [a['laid'], a['masses'], a['rock'][2]])
    t.check(name + ': working them out takes a moment once, and a picture a few milliseconds (more on a busy computer)', a['made'] < 15000 and a['each'] < 60, [a['made'], a['each']])

    # ---------------- at the foot of one ----------------
    p = t.pg.evaluate(FOOT); t.check(name + ': (open ground at the foot of a great one)', bool(p), p)
    if p:
        t.pg.evaluate(PUT, p[:2]); t.step(1); s = t.pg.evaluate(SEEN); t.shot('mountains_%s_foot.png' % name)
        t.check(name + ': at its foot its top is off the screen, it takes up much of the picture, and no rock in view is bare', s['past'] is not None and s['past'] > 60 and s['share'] >= .22 and s['bare'] == 0 and s['k'] == 0, [p, s])
        d = t.pg.evaluate(SAME, 6); t.check(name + ': there too the picture with strips is the picture without', d['same'] == 0 and d['over'] == 0 and d['differ'] < d['px'] * .01 and d['rock'] > 0, d)
        t.js("(() => { for (let i = 0; i < 6; i++) hPlanWheel(1); return 1; })()")
        for _ in range(16): t.step(2)
        t.shot('mountains_%s_wide.png' % name); t.js("(() => { TOWN.zoomD = 0; TOWN.zoomW = null; TOWN.snap = 1; return 1; })()")

    # ---------------- behind one ----------------
    b = t.pg.evaluate(BEHIND); t.check(name + ': (a spot behind one to walk on)', bool(b), b)
    if b:
        t.pg.evaluate(PUT, b[:2]); t.js("render(1)"); k0 = t.js("HMTN.eye[0].k"); eased(); s = t.pg.evaluate(SEEN); o = t.pg.evaluate(OVER); t.shot('mountains_%s_behind.png' % name)
        t.check(name + ': behind one the rock thins out about the warden, eased, and stays whole further off', k0 < .5 and s['k'] == 1 and 0 < s['near'] <= M['thin'] + .02 and s['far'] >= .99, [b, k0, s])
        # (.1: over land with rock right beside it, it is a little fuller, half a tile wide, so that it eases into that rock)
        t.check(name + ': and only over the land behind it: its body, over its own rock, stays whole', bool(s['body']) and s['body'][0] >= 5 and s['body'][1] <= M['thin'] + .1 and s['body'][2] >= 5 and s['body'][3] == 1 and s['body'][4] == 1, s['body'])
        t.check(name + ': and the warden is seen whole there', o.get('me') == 1, o)
        q = t.pg.evaluate(BESIDE, b[:2])
        if q:
            t.pg.evaluate(PUT, q); eased(); s = t.pg.evaluate(SEEN); t.check(name + ': out from behind it, it is whole again', s['k'] == 0 and s['near'] in (0, 1), [q, s])
            t.js("(([x, y]) => { window.__foe = hRaider('brute', x, y, 9, 3, 2, 0, { pk: 'brute', name: 'an outlaw' }); window.__doe = hBeastUnit('doe', x - 12, y, 1, { calm: 1, brain: hPreyBrain, onDie: hWildDie }); for (const u of [__foe, __doe]) { u.px = u.x; u.py = u.y; } return 1; })(%s)" % json.dumps(b[:2]))
            o = t.pg.evaluate(OVER); t.check(name + ': a foe behind one is seen through it, faintly, and a deer is not', o.get('foe') == t.js("BALANCE_CONFIG.view.through") and 'doe' not in o, [q, o])
            t.js("(() => { __foe.gone = __doe.gone = true; return 1; })()"); t.step(1)
    r = t.pg.evaluate(HELD); t.check(name + ': a mountain that is painted is drawn in every frame, also in one with no time left to paint the one behind it', r is None or (r[0][1] == [True, True] and r[1] == [r[0][0] - 1, [False, True]] and r[2] == r[0]), r)
    P = t.js("HC.sites.filter((s, i) => i % 18 === 0).map(s => [s.x, s.y + 10])"); r = t.js(KEPT + "(%s)" % json.dumps(P))
    t.check(name + ': no more of the pictures are kept than their number, but for what the view needs', r[0] and r[2] > 0, r)

got = {'%d/%d' % (s, c): t.pg.evaluate(HASH, [s, c]) for s in (101, 303) for c in (1, 2, 3)}
t.check('a country from before is laid out tile for tile as it was', got == GOLD, {k: got[k] for k in got if got[k] != GOLD.get(k)})
t.done()
