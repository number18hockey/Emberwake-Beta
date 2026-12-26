# Fights you can see (brief 3.8). The tree tops fade to about a quarter within about 110 px of the warden, of anyone in a
# fight, of any foe within 210 px of the warden (seen whole, in its own colours) and of what is under the pointer, easing
# over about a third of a second, and back; under them the warden is
# drawn in its own colours (a render test: the pixels of its picture, under a tree, against the same with the fading
# turned off). Whoever stands under leaves that have not faded is drawn faint through them, in its own colours: no outline
# by side, no colour (a render test: a wolf under the trees leaves no red on the screen, and is still seen).
# Kept plain (63-calm.js): no foe wears a red ring underfoot, though each is still known as one; no rival's men wear the
# warden's teal. After dark the warden carries a warm light and every raider a torch. Damage numbers stand about the one struck, the same number on the same one is counted
# ('12 ×3'), only so many show at once, and the warden's own wounds stand to its side in its own colour. A fight of yours
# out of view pulses on the corner map, with no arrow at the edge; a blow on the warden from a foe outside the inner 70%
# of the screen is kept in mind for two seconds, and no marker is drawn for it (kept plain). Then the scripted fights
# (the day-1 roadside group, the den, a raid at the forest edge, a night raid): a picture of each (tests/screenshots, not kept), and the warden, each soldier
# and each foe within 200 px each seen as a shape of its own: most of its picture shows on the screen.
import os, sys, json, math
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(HERE, 'helpers'))
from hearth import Town
VIS = open(os.path.join(HERE, 'helpers', 'sightvis.js')).read()

t = Town()
t.js("HS.fire = 1; HS.fuel = 1; HS.witch.told.bolt = 1; HBESTS.t = 1e12; HS.nextRaid = 1e12; HS.come = 1e12; G.clock = .4; HSITE.ambT = 1e15"); t.step(10)
t.js(VIS)

# ---------------- the numbers ----------------
V = t.js("BALANCE_CONFIG.view")
t.check('the numbers are in BALANCE_CONFIG.view: the canopy fades to about 25% within about 110 px, over about a third of a second (18 ticks), and about any foe within 210 px of the warden', 90 <= V['canopy']['r'] <= 130 and .2 <= V['canopy']['alpha'] <= .3 and 12 <= V['canopy']['ease'] <= 24 and V['canopy']['foe'] == 210, V['canopy'])
t.check('a blow from outside the inner 70% of the screen is marked for two seconds; at most a few damage numbers at once', V['edge']['inner'] == .7 and V['edge']['t'] == 120 and 4 <= V['pops']['most'] <= 12, [V['edge'], V['pops']['most']])

# ---------------- the canopy ----------------
# (a leafy one: its crown lies over most of someone who stands 10 px behind its foot. Some are too thin to hide anybody)
TREE = t.js("""(() => { const C = HC, mx = hMid(), L = new Map(); let best = null;
  const leafy = s => { if (!L.has(s)) { const D = s.cv.getContext('2d').getImageData(0, 0, s.cv.width, s.cv.height).data; let n = 0, on = 0; for (let y = s.h - 34; y < s.h - 11; y++) for (let x = s.ax - 5; x < s.ax + 5; x++) { n++; if (y >= 0 && D[(y * s.cv.width + x) * 4 + 3] > 200) on++; } L.set(s, on / n); } return L.get(s) > .9; };
  for (let j = 0; j < (C.H >> 8); j++) for (let i = 0; i < (C.W >> 8); i++) for (const q of hThings(i, j)) { const s = hearthSprite(q[2], q[3], q[4]); if (s.h < 32) continue; const d = Math.hypot(q[1] - mx, q[0] - 184); if (d < 500 || d > 1600 || (best && d >= best.d) || !leafy(s)) continue;
    if (!best || d < best.d) best = { d, x: q[1], y: q[0], h: s.h, w: s.cv.width, ax: s.ax }; }
  return best; })()""")
t.check('(a tall tree, out of the town)', bool(TREE), TREE)
PUT = """(([x, y, n]) => { const u = HU.cmd; u.x = u.px = x; u.y = u.py = y; u.mx = null; u.inv = 1e9; HWD.reg = hRegAt(x, y).id; TOWN.camX = x; TOWN.camY = y; TOWN.snap = 1; G.banner = null; G.bannerQ.length = 0; const out = [];
  for (let i = 0; i < n; i++) { u.x = u.px = x; u.y = u.py = y; tick(); render(1); const e = HSIGHT.tall.find(e => e[4] === %f && Math.abs(e[0] + %f - %f) < 1); out.push(e ? Math.round(e[5] * 100) / 100 : null); } return out; })"""
FADE = PUT % (TREE['y'], TREE['ax'], TREE['x'])
tx, ty = TREE['x'], TREE['y'] - 10
t.js("BALANCE_CONFIG.view.canopy.foe = 0")   # (the warden's own fade alone: a foe near, out of some den, thins the leaves about itself as well)
a = t.js("(%s)([%f, %f, 26])" % (FADE, tx, ty))
k = next((i for i, v in enumerate(a) if v is not None and v <= V['canopy']['alpha'] + .001), None)
t.check('the warden under a tree: its top fades, eased down to about a quarter over about a third of a second', k is not None and 12 <= k + 1 <= 24 and all(a[i] >= a[i + 1] for i in range(k)), a)
own = t.js("__own(HU.cmd, 48)")
b = t.js("(%s)([%f, %f, 26])" % (FADE, tx + 160, ty + 40))
t.check('and it comes back, eased up, once the warden has walked on', b[0] is not None and b[0] < .5 and b[-1] == 1 and any(v is not None and .3 < v < .95 for v in b), b)
t.js("(%s)([%f, %f, 26])" % (FADE, tx, ty))
t.js("BALANCE_CONFIG.view.canopy.alpha = 1; HSIGHT.alpha.clear()"); t.js("(%s)([%f, %f, 30])" % (FADE, tx, ty))
own_off = t.js("__own(HU.cmd, 48)")
t.js("BALANCE_CONFIG.view.canopy.alpha = %f" % V['canopy']['alpha']); t.js("(%s)([%f, %f, 26])" % (FADE, tx, ty))
t.check("a render test: under the tree, the warden's picture is drawn in its own colours (and with the fading turned off, the leaves lie over it: it is only seen faintly through them)", own[1] > 60 and own[0] >= .8 and own_off[0] <= .6 and own[0] - own_off[0] >= .3, [own, own_off])
t.js("BALANCE_CONFIG.view.canopy.foe = %d" % V['canopy']['foe'])
t.shot('sight_canopy.png')
# (under leaves that have not faded: the body faint within them, in its own colours. No outline by side, no colour)
r = t.js("""(() => { const u = HU.cmd, got = [], _d = hUnitDraw; window.hUnitDraw = function (c, q, x, y, gh) { if (q === u && gh) got.push([+gh.toFixed(2), +hSightCover(x, y).toFixed(2)]); return _d.apply(this, arguments); };
  const R = BALANCE_CONFIG.view.canopy.r; BALANCE_CONFIG.view.canopy.r = 0; HSIGHT.alpha.clear(); render(1); BALANCE_CONFIG.view.canopy.r = R; window.hUnitDraw = _d;
  return { got, through: BALANCE_CONFIG.view.through, kept: ['hUnitSil', 'hSightSide', 'hFoeRim'].filter(n => typeof window[n] === 'function'), side: !!BALANCE_CONFIG.view.side }; })()""")
t.check('under leaves that have not faded, the warden is drawn faint through them in its own colours, and nothing outlines anyone by side (kept plain)', any(g[0] == r['through'] and g[1] > .5 for g in r['got']) and not r['kept'] and not r['side'], r)
t.shot('sight_outline.png')
# (a render test: a wolf under the same leaves, which have not faded. Of the red on the screen about it, none is its own:
#  no red shape; and it is still seen through the leaves)
r = t.js("""(() => { const u = HU.cmd, L = []; hWildBand('wolf', 1, u.x + 10, u.y + 4, 1, { post: [u.x + 10, u.y + 4, 0] }, L); const w = L[0]; if (!w) return null;
  w.x = w.px = u.x + 10; w.y = w.py = u.y + 4; w.calm = 1; w.face = -1;
  const R = BALANCE_CONFIG.view.canopy.r; BALANCE_CONFIG.view.canopy.r = 0; HSIGHT.alpha.clear(); G.shake = 0;
  const Z = TOWN.z, W = cv.width, H = cv.height, grab = () => ctx.getImageData(0, 0, W, H).data;
  const red = A => { const cx = Math.round((w.x - TOWN.vl) * Z), cy = Math.round((w.y - TOWN.vt) * Z), x0 = Math.max(0, cx - Math.round(24 * Z)), x1 = Math.min(W, cx + Math.round(24 * Z)), y0 = Math.max(0, cy - Math.round(36 * Z)), y1 = Math.min(H, cy + Math.round(6 * Z)); let n = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * W + x) * 4; if (A[i] > 190 && A[i + 1] < 120 && A[i + 2] < 110) n++; } return n; };
  render(1); const A = grab(), cov = hSightCover(w.x, w.y), seen = __vis(w, 40); window.__hide = w; render(1); const B = grab(); window.__hide = null;
  BALANCE_CONFIG.view.canopy.r = R; HSIGHT.alpha.clear(); for (const q of L) q.gone = true; return { cov: +cov.toFixed(2), red: red(A), redBare: red(B), seen }; })()""")
t.check('a wolf under leaves that have not faded leaves no red on the screen, and is still seen through them (a render test)', bool(r) and r['cov'] > .5 and r['red'] <= r['redBare'] and r['seen'][0] >= .3, r)
t.js("(%s)([%f, %f, 26])" % (FADE, tx, ty))
# (no rival's men in the warden's teal)
r = t.js("""(() => { const hue = h => { const n = parseInt(h.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255, M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m; if (!d) return [0, 0];
  let H = M === r ? ((g - b) / d) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return [Math.round((H * 60 + 360) % 360), +(d / M).toFixed(2)]; }; return HRCOL.map(c => hue(c[0])); })()""")
t.check("no rival's men wear the warden's teal (every rival's cloth is a hue away from it)", all(not (160 <= h <= 220 and s > .15) for h, s in r), r)

# ---------------- the scripted fights ----------------
NEAR = """(thr => { const u = HU.cmd, out = []; for (const q of HU.list) { if (!q.onScreen || !hInView(q) || q.hid || q.dead || q.gone || q.st === 'down' || !q.look || q.prey) continue;   /* (in view: onScreen is drawn, which runs 70 px past the edges) */ const d = Math.hypot(q.x - u.x, q.y - u.y); if (d > 200) continue;
  const v = __vis(q, thr); out.push([q === u ? 'warden' : q.team === 0 ? 'soldier' : 'foe', q.pk || q.cls || q.kind || q.kit || '?', Math.round(d), v[0], v[1]]); } return out; })"""
RIMS = """(() => { render(1); const foes = HU.list.filter(q => q.onScreen && !q.hid && hAlive(q) && hFoeSide(q) && !q.fly && q.look);
  return [foes.length, ['hFoeRim', 'hUnitSil', 'hSightSide'].filter(n => typeof window[n] === 'function')]; })()"""
def fight(name, thr, most, least=2):
    r = t.js("(%s)(%d)" % (NEAR, thr))
    t.shot('sight_%s.png' % name)
    foes = [x for x in r if x[0] == 'foe']; low = [x for x in r if x[3] < most or x[4] < 20]
    if low: print('   (%s: hidden most, of %d near: %s)' % (name, len(r), json.dumps(low)), flush=True)
    t.check('%s: the warden, each soldier and each foe within 200 px seen as a shape of its own (at least %d%% of its picture shows)' % (name, most * 100), len(foes) >= least and any(x[0] == 'warden' for x in r) and not low, r)
    q = t.js(RIMS)
    t.check('%s: no red ring under any foe on the screen and no colour by side (kept plain), though each is known as a foe' % name, q[0] >= least and not q[1], q)
    return r

# (the day-1 roadside group: outlaws out of the brush by the road, the warden in among them)
CLEAR = "(() => { for (const id in HSITE.live) hSiteDespawn(HC.sites[id]); for (const k in HWAY.live) { for (const w of HWAY.live[k].units) w.gone = true; delete HWAY.live[k]; } HU.list.forEach(u => { if (u.team !== 0 && !u.sq) u.gone = true; }); return 1; })()"
t.js(CLEAR)
# (the nearest past the first ring: inside it, the outlaws of the roads leave one of yours be unless they are struck
# first, 5.12, 94-threats.js hRingSpare, and there would be no fight to see)
P = t.js("""(() => { const mx = hMid(), far = BALANCE_CONFIG.sanctuary.ring + 60, d = p => Math.hypot(p.x - mx, p.y - 184), L = HC.way.spots.filter(p => hWayKind(p) === 'ambush').sort((a, b) => d(a) - d(b)); const p = L.find(q => d(q) > far) || L[L.length - 1]; return p ? [p.id, p.x, p.y] : null; })()""")
t.check('(an ambush clearing by a road)', bool(P), P)
GO = """(([x, y, n]) => { const u = HU.cmd; u.x = u.px = x; u.y = u.py = y; HWD.reg = hRegAt(x, y).id; u.hp = u.maxhp; u.inv = 1e9; u.st = 'idle'; u.flee = 0; HWD.fall = 0; TOWN.camX = x; TOWN.camY = y; TOWN.snap = 1; G.bannerQ.length = 0; G.banner = null; for (let i = 0; i < n; i++) { tick(); render(1); } return 1; })"""
t.js("(%s)([%f, %f, 4])" % (GO, P[1], P[2] + 220)); t.js("(%s)([%f, %f, 16])" % (GO, P[1], P[2] + 60))
t.js("(() => { for (let i = 0; i < 90; i++) { tick(); render(1); } G.banner = null; G.bannerQ.length = 0; return 1; })()")
fight('roadside', 40, .5)

# (a wolf den, awake, the warden at its edge. Of the easiest ones the loneliest, with no outlaws' stockade beside it)
t.js(CLEAR)
D = t.js("""(() => { const L = HC.sites.filter(s => s.kind === 'den' && hDenKind(s) === 'wolf' && !hLandOf(s).c), all = HC.sites.concat(HC.wild || [], HC.way.spots), alone = s => Math.min(...all.filter(q => q !== s).map(q => Math.hypot(q.x - s.x, q.y - s.y)));
  L.sort((a, b) => Math.abs(a.lv - 1) - Math.abs(b.lv - 1) || alone(b) - alone(a)); const s = L[0]; return s ? [s.id, hSiteParts(s).post[0], hSiteParts(s).post[1]] : null; })()""")
t.check('(a wolf den)', bool(D), D)
t.js("(%s)([%f, %f, 40])" % (GO, D[1] - 90, D[2]))
r = t.js("(() => { const V = HSITE.live[%d], u = HU.cmd; let n = 0; while (n < 1500) { tick(); render(1); n++; if (V && V.units.some(w => hAlive(w) && !w.calm && Math.hypot(w.x - u.x, w.y - u.y) < 40)) break; } for (let i = 0; i < 20; i++) { tick(); render(1); } G.banner = null; G.bannerQ.length = 0; return [n, V ? V.sq[0].wb.st : null]; })()" % D[0])
t.check('(the pack awake, and on the warden)', r[0] < 1500, r)
fight('den', 40, .5, 1)   # (a pack sends one at a time: the rest ring the warden, further off)

# ---------------- damage numbers (on the den's wolves) ----------------
r = t.js("""(() => { const u = HU.cmd, w = HU.list.find(q => hAlive(q) && q.team !== 0 && !q.prey && q.onScreen); if (!w) return null; const P = BALANCE_CONFIG.view.pops, dmg = () => TOWN.pops.filter(p => p.dmg);
  TOWN.pops.length = 0; hDmgPop(w, 12, '#fff1a8'); hDmgPop(w, 12, '#fff1a8'); hDmgPop(w, 12, '#fff1a8'); const a = dmg().map(p => p.text);
  TOWN.pops.length = 0; for (let i = 0; i < 6; i++) hDmgPop(w, 5 + i, '#fff1a8'); const at = dmg().map(p => [Math.round(p.x - w.x), Math.round(p.y - w.y)]);
  TOWN.pops.length = 0; for (let i = 0; i < 20; i++) hDmgPop(w, 30 + i, '#fff1a8'); const n = dmg().length;
  TOWN.pops.length = 0; hDmgPop(u, 7, '#ff9a8a'); hDmgPop(u, 9, '#ff9a8a'); const me = dmg().map(p => [Math.round(p.x - u.x), p.col]);
  TOWN.pops.length = 0; u.inv = 0; const hp = w.hp; hHit(u, w, 6, { kit: HKIT.fist }); hHit(u, w, 6, { kit: HKIT.fist }); const via = dmg().map(p => [p.text, p.on === w]); w.hp = hp; u.inv = 1e9;
  TOWN.pops.length = 0; return { a, at, n, most: P.most, me, via }; })()""")
t.check("the same number on the same one, while it still rises, is counted: '12 ×3'", r and r['a'] == ['12 ×3'], r and r['a'])
t.check('numbers stand about the one struck, each in a place of its own', r and len(set(map(tuple, r['at']))) == 6 and max(abs(x) for x, y in r['at']) >= 8, r and r['at'])
t.check('never more than pops.most damage numbers at once', r and r['n'] == r['most'], r and [r['n'], r['most']])
t.check("the warden's own wounds stand to its side, in their own colour", r and all(x <= -V['pops']['side'] + 1 and c == '#ff9a8a' for x, c in r['me']), r and r['me'])
t.check('a blow lands through hHit as such a number, on the one struck', r and len(r['via']) >= 1 and all(v[1] for v in r['via']), r and r['via'])

# ---------------- a blow from the edge, a fight out of view ----------------
r = t.js("""(() => { const u = HU.cmd, w = HU.list.find(q => hAlive(q) && q.team !== 0 && !q.prey); if (!w) return null; const _e = hEdgeMark, got = []; window.hEdgeMark = function (c, uw, uh, a, col, k, big) { got.push([+a.toFixed(2), big]); return _e.apply(this, arguments); };
  HSIGHT.edge.length = 0; HSIGHT.fights.length = 0; u.inv = 0; const hp = u.hp, wx = w.x, wy = w.y;
  render(1); w.x = w.px = u.x + 18; w.y = w.py = u.y; hHit(w, u, 1, { kit: HKIT.fist }); const mid = HSIGHT.edge.length;
  w.x = w.px = TOWN.vl + TOWN.vw * .97; w.y = w.py = TOWN.vt + TOWN.vh * .5 + 10; hHit(w, u, 1, { kit: HKIT.fist }); const edge = HSIGHT.edge.length; got.length = 0; render(1); const drawn = got.slice();
  for (let i = 0; i < 119; i++) tick(); got.length = 0; render(1); const still = got.filter(g => g[1]).length; tick(); tick(); got.length = 0; render(1); const gone = got.filter(g => g[1]).length;
  w.x = w.px = wx; w.y = w.py = wy; u.hp = hp; u.inv = 1e9; window.hEdgeMark = _e; return { mid, edge, drawn, still, gone }; })()""")
t.check('a blow on the warden from a foe near it is not kept; from one at the edge of the screen it is, and nothing is drawn at the edge for it (kept plain)', r and r['mid'] == 0 and r['edge'] == 1 and r['drawn'] == [] and r['still'] == 0 and r['gone'] == 0, r)
t.grow(); t.step(30)
r = t.js("""(() => { const u = HU.cmd, s = HU.list.find(q => hAlive(q) && q.team === 0 && q !== u), w = HU.list.find(q => hAlive(q) && q.team !== 0 && !q.prey); if (!s || !w) return null;
  const _e = hEdgeMark, _m = hSightMini, got = [], mini = []; window.hEdgeMark = function (c, uw, uh, a, col, k, big) { got.push([+a.toFixed(2), big]); return _e.apply(this, arguments); }; window.hSightMini = function () { const n = _m.apply(this, arguments); mini.push(n); return n; };
  HSIGHT.fights.length = 0; HSIGHT.edge.length = 0; const sx = s.x, sy = s.y, wx = w.x, wy = w.y; s.x = s.px = u.x - 600; s.y = s.py = u.y; w.x = w.px = u.x - 585; w.y = w.py = u.y; const hp = w.hp; hHit(s, w, 1, { kit: HKIT.fist }); w.hp = hp;
  render(1); const a = got.filter(g => g[1] === 0), m = mini.slice(); got.length = 0; mini.length = 0;
  s.x = s.px = sx; s.y = s.py = sy; w.x = w.px = wx; w.y = w.py = wy; s.tgt = null; w.tgt = null;   // (the fight is over: they are parted, each back where it was)
  for (let i = 0; i < BALANCE_CONFIG.view.edge.fight + 2; i++) tick(); render(1); const b = got.filter(g => g[1] === 0).length, m2 = mini.slice();
  window.hEdgeMark = _e; window.hSightMini = _m; return { fights: HSIGHT.fights.length, a, m, b, m2 }; })()""")
t.check('a fight of yours out of view: a red pulse on the corner map, and no arrow at the edge of the screen (kept plain)', r and len(r['a']) == 0 and r['m'] and max(r['m']) >= 1, r)
t.check('and the pulse goes once the fight is over', r and r['b'] == 0 and (not r['m2'] or max(r['m2']) == 0), r)

# ---------------- raids: at the forest edge, and at night ----------------
RAID = """(() => { const S = HS; S.raid = null; for (const r of S.rivals) { r.cd = 0; r.truce = 0; r.out = 0; r.cowed = 0; } for (let i = 3; i < 9; i++) delete HU.truce[i]; const R = hRaidStart(undefined, 0, 3); if (!R) return null;   /* (three of them: the first probe of all is two men, 4.3) */
  for (const g of R.groups) { g.wait = 0; g.x = hGateX(g.side) + g.side * 300; g.y = 184; g.pi = g.pts.length; } for (let i = 0; i < 40 && R.st !== 'on'; i++) tick(); return [R.st, R.groups.map(g => g.side)]; })()"""
# (the warden meets them at the gate, 40 px out: within BALANCE_CONFIG.answer.gate of the walls. Once a raid is in the
#  town its bands stay on it and leave a warden who stands further out to at most two of them, 3.10. The band is set on
#  the road 90-130 px beyond the warden: a band with bows stands off in the trees and shoots for up to 14 s, and one
#  that came round by another way met nobody in the time)
#  (the soldiers called to the gate's posts may meet them first, 4.1: then the fight is with them, a stride from the warden)
MEET = """(() => { const R = HS.raid, u = HU.cmd; if (!R) return null; const g = R.groups[0], x = hGateX(g.side) + g.side * 40; u.x = u.px = x; u.y = u.py = 184; u.inv = 1e9; TOWN.camX = x; TOWN.camY = 184; TOWN.snap = 1;
  for (const q of HU.list) if (q.team === 0 && q !== u && hAlive(q)) { q.x = q.px = x - g.side * 40 + (q.id % 5) * 6; q.y = q.py = 184 + (q.id % 7) * 8 - 24; }
  R.units.filter(q => hAlive(q)).forEach((q, i) => { q.x = q.px = x + g.side * (90 + (i % 3) * 20); q.y = q.py = 184 + (((i / 3) | 0) % 3) * 14 - 14 + (i % 3) * 4; q.path = null; });
  let n = 0; while (n < 1500) { tick(); render(1); n++; const f = R.units.filter(q => hAlive(q) && Math.hypot(q.x - u.x, q.y - u.y) < 190).length, on = R.units.some(q => hAlive(q) && Math.hypot(q.x - u.x, q.y - u.y) < 40), struck = R.units.some(q => hAlive(q) && (q.st === 'wind' || q.st === 'rec') && Math.hypot(q.x - u.x, q.y - u.y) < 190); if (f >= 3 && (on || struck) && n > 60) break; } G.banner = null; G.bannerQ.length = 0; TOWN.report = null; TOWN.ask = null; return n; })()"""
r = t.js(RAID)
t.check('(a raid at the gate)', r and r[0] == 'on', r)
t.js(MEET)
t.js("(() => { for (let i = 0; i < 40; i++) { tick(); render(1); } G.banner = null; G.bannerQ.length = 0; TOWN.ask = null; return 1; })()")
fight('raid', 40, .5)
t.js("(() => { const R = HS.raid; if (R) for (const u of R.units) if (hAlive(u)) { u.hp = 0; hFell(u, null); } let n = 0; while (n < 3000 && HS.raid && HS.raid.st !== 'end') { tick(); n++; } HS.raid = null; TOWN.report = null; TOWN.repq = []; TOWN.ask = null; G.banner = null; G.bannerQ.length = 0; return n; })()")
t.js("G.clock = .9"); t.step(4)
r = t.js(RAID)
t.check('(a raid at the gate, at night)', r and r[0] == 'on', r)
t.js(MEET)
t.js("(() => { for (let i = 0; i < 40; i++) { tick(); render(1); } G.banner = null; G.bannerQ.length = 0; TOWN.ask = null; return 1; })()")
r = t.js("""(() => { const R = HS.raid, _g = hWarmGlow; let n = 0; window.hWarmGlow = function () { n++; return _g.apply(this, arguments); }; render(1); window.hWarmGlow = _g;
  const on = R.units.filter(q => hAlive(q) && q.onScreen); return [+(clamp(1.2 - G.dn * 1.35, 0, .7)).toFixed(2), on.length, on.filter(q => q.torch || q.nightTorch).length, n, hSightLight(HU.cmd, 1), BALANCE_CONFIG.view.night.me, on.filter(q => q.nightTorch).length]; })()""")
# (a fire-raiser carries a torch of its own, which lights the dark about it; the others are given one after dark, with
#  a warm glow each: so many glows as those, and the warden's, which reaches as far as it does at home, or a hair further
#  for a trace of the country's own dark at the edge of the town: 33-gloom.js)
t.check('a night raid: dark; every raider on the screen carries a torch, and the warden a warm light', r[0] >= .4 and r[1] >= 2 and r[2] == r[1] and r[3] >= 1 + r[6] and r[5] <= r[4] < r[5] + 8, r)
fight('night', 16, .5)
t.done()
