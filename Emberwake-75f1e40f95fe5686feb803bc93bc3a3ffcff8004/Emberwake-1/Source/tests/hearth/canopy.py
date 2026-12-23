# Buildings out from under the canopy (brief 8.8: game/16-hearth/74-sight.js hCanopyLot, 98-strips.js, 14-view.js,
# 92-people.js hJobOnLand, 15-warden.js hWorldClick; the numbers in BALANCE_CONFIG.view.lots). Every kind of building
# the town can raise is put down on the land at a spot on the canopy's edge (its own ground and apron felled, as the game
# fells them): tall trees standing in front of it, their leaves over its picture. With the view wheeled out (the real
# wheel) and the warden away from those trees, checked for each kind: the trees in front of it fade, by themselves, with
# the pointer elsewhere; and a click of the real mouse on a part of it the leaves do not cover opens its card. (Each is
# taken down again after, so the next finds room.) And: standing by a border brazier out past the land, the pointer
# finds the brazier; with a foe near, a click on a building says why it is not chosen, once, and not again while the foe
# is there; once it is gone, a click chooses again.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

t = Town()
t.step(60); t.grow(); t.step(30)
QUIET = """(() => { window.hSitesTick = () => {}; window.hWayTick = () => {}; window.hWildTick = () => {}; HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15;
  G.clock = .3; G.banner = null; G.bannerQ.length = 0; HUI.toasts.length = 0; TOWN.report = null; TOWN.repq = []; if (HS.life) HS.life.next = 1e9; for (const u of HU.list) if (u.team !== 0) u.gone = true;
  HS.fire = 8; HS.fuel = 1; HS.tier = 3; for (const r of HRES) HS.stock[r] = 5000; if (!hWitchOn()) hLearn('familiar', 'a test', true); hClaimFix(); hBlocksBuild();
  G.banner = null; G.bannerQ.length = 0; HUI.toasts.length = 0; G.says = []; G.sayCur = null; return 1; })()"""
t.js(QUIET); t.step(10)
# (the hearth's first spell, learned on the first tick with the fire lit, has had its say: no banner over the shots)
t.js("(() => { G.banner = null; G.bannerQ.length = 0; HUI.toasts.length = 0; G.says = []; G.sayCur = null; return 1; })()"); t.step(2)
# (the kinds: every one BUILD has, as freeform.py counts them, but the frontier's own two, which stand past the land)
# (the widest first: the small find room between)
KINDS = t.js("Object.keys(HB).filter(k => { const D = HB[k]; return D.lv && D.row !== 'g' && k !== 'campfire' && k !== 'brazier' && !hWitWhy(k) && !hKindWhy(k); }).sort((a, b) => { const [aw, ad] = hFoot(a, 1, 5), [bw, bd] = hFoot(b, 1, 5); return bw * bd - aw * ad; })")
t.check('there are kinds of building to put down (%d)' % len(KINDS), len(KINDS) >= 20, KINDS)

# a spot on the land for a kind at the canopy's edge: ground it can go on (the trees under it and its apron to be felled,
# as the game fells them), tall trees in front of it that stay (their feet lower on the ground than its foot, not among
# those felled) whose pictures cross its picture, and a point of it no leaves cover. The spot with the most such trees:
# { g: where it goes, base: its foot } (a tree of a tile that is felled stands within 16 px across and 11 down of the
# tile's own point, 10-country.js hThings: any tree that near one is not counted)
TALL = """(pad => { const A = hClaim(), out = [], L0 = []; hThingsList(L0, [], A.cx - A.rx - pad, A.cx + A.rx + pad, A.cy - A.ry - pad, A.cy + A.ry + pad + 40);
  for (const e of L0) { if (e[1] !== 0) continue; const t = e[2], s = hearthSprite(t[2], t[3], t[4]); if (s.h <= 18) continue; out.push([t[1] - s.ax, t[0] - s.h, t[1] - s.ax + s.cv.width, t[0], t[1]]); }
  return out; })"""
FRONT = """((tall, r, cut, self, need) => { const base = r[1] + r[3] - 3, front = tall.filter(q => q[3] >= base && q[1] < base - 4 && q[2] > r[0] + 4 && q[0] < r[0] + r[2] - 4 && !cut.some(c => Math.abs(q[4] - c[0]) <= 16 && q[3] - c[1] >= -7 && q[3] - c[1] <= 11));
  if (front.length < (need || 1)) return { front, vis: null, base };
  const ob = Object.keys(HS.lots).filter(q => q !== self && q !== '__t').map(q => hLotRect(q)).filter(b => b[1] + b[3] - 3 >= base - 2); let vis = null; for (let py = r[1] + 6; py < base - 2 && !vis; py += 2) for (let px = r[0] + 4; px < r[0] + r[2] - 4; px += 2) if (!tall.some(q => q[3] >= base - 2 && px >= q[0] - 1 && px <= q[2] + 1 && py >= q[1] - 1 && py <= q[3] + 1) && !ob.some(b => px >= b[0] - 1 && px <= b[0] + b[2] + 1 && py >= b[1] - 1 && py <= b[1] + b[3] + 1)) { vis = [px, py]; break; }
  let cov = null; for (let py = base - 4; py > r[1] + 4 && !cov; py -= 2) for (let px = r[0] + 4; px < r[0] + r[2] - 4; px += 2) if (front.some(q => px >= q[0] + 2 && px <= q[2] - 2 && py >= q[1] + 2 && py <= q[3] - 2) && !ob.some(b => px >= b[0] - 1 && px <= b[0] + b[2] + 1 && py >= b[1] - 1 && py <= b[1] + b[3] + 1)) { cov = [px, py]; break; }
  return { front, vis, cov, base }; })"""
SPOT = """(kind => {
  const S = HS, C = HC, A = hClaim(), seed = 5, tall = (%s)(120), front = %s; let best = null;
  for (let y = A.cy - A.ry + 8; y <= A.cy + A.ry; y += 6) for (let x = A.cx - A.rx + 8; x <= A.cx + A.rx - 8; x += 10) {
    const g = hGridAt(kind, x, y, seed); if (hFreeWhy(kind, g[0], g[1], { seed })) continue;
    const cut = HFREE.chk.fell.map(o => { const tx = o %% C.tw, ty = (o / C.tw) | 0; return [C.x0 + tx * 16 + hh(tx, ty, 71) * 15, C.y0 + ty * 16 + hh(tx, ty, 72) * 15]; });
    S.lots.__t = { k: kind, lv: 1, up: 0, b: 0, seed, acc: 0, x: g[0], y: g[1] }; const r = hLotRect('__t'); delete S.lots.__t;
    const f = front(tall, r, cut, null, best ? best.n + 1 : 1); if (!f.vis) continue;
    best = { g, n: f.front.length, base: f.base };
  }
  return best; })""" % (TALL, FRONT)
# (put down, and standing: its trees felled at once and it raised, as if the fellers and the builders had been; and the
# path to its door trodden at once too, as the town does a few ticks later: 79-trails.js hDoorPaths)
BUILD = """(([kind, x, y]) => { const k = hBuildAt(kind, x, y, 5); if (!k) return null;
  for (const e of HS.fell.filter(q => q[1] === k)) { const o = hTo(e[0]); hFellDrop(e); if (o >= 0 && HC.k[o] === HK.wood) hCutTile(o, false); }
  const L = HS.lots[k]; L.lv = 1; L.up = 0; L.b = 0; HS.queue = HS.queue.filter(q => q !== k); hBlocksBuild(); hDoorPaths(); TOWN.bkey = hBlockKey(); return k; })"""
# the trees truly in front of a building as it now stands, a point of it no leaves cover, and one low on it they do
STANDS = """(k => (%s)((%s)(120), hLotRect(k), [], k))""" % (FRONT, TALL)
# where the warden stands while it is looked at: on the land (where the pointer finds buildings), where they fade none
# of the trees in front of it themselves (74-sight.js hCanopyA: below a tree's foot, or past view.canopy.r of it), and
# near enough the point to be clicked that it is well inside the screen, clear of the bars at its edges
STAND = """(([v, f]) => { const u = HU.cmd, R = BALANCE_CONFIG.view.canopy.r;
  const far = (px, py) => { const fy = py - 8; return Math.min(...f.map(q => fy > q[3] + 6 ? 1e9 : Math.hypot(px < q[0] ? q[0] - px : px > q[2] ? px - q[2] : 0, fy < q[1] ? q[1] - fy : 0))); };
  let at = null, best = 1e9;
  for (let dy = -240; dy <= 200; dy += 20) for (const dx of [0, -160, 160, -320, 320, -440, 440]) { const px = v[0] + dx, py = v[1] + 8 + dy, s = Math.abs(dy) + Math.abs(dx) * .5;
    if (s < best && Math.hypot(dx, dy) >= 120 && hOnClaim(px, py) && far(px, py) > R + 20) { best = s; at = [px, py]; } }
  at = at || [v[0], v[1] - 200]; u.x = u.px = at[0]; u.y = u.py = at[1]; u.path = null; u.st = 'idle'; TOWN.snap = 1; TOWN.sel = null; return at; })"""
# how near the nearest of the sight's own points (the warden, anyone fighting) is to the trees in front, as hCanopyA asks
FAR = """(f => { render(1); const F = HSIGHT.focus; let m = 1e9; for (let i = 0; i < F.length; i += 2) for (const q of f) { const fx = F[i], fy = F[i + 1]; if (fy > q[3] + 6) continue; m = Math.min(m, Math.hypot(fx < q[0] ? q[0] - fx : fx > q[2] ? fx - q[2] : 0, fy < q[1] ? q[1] - fy : 0)); } return Math.round(m); })"""
# a point of the world on the page
AT = "([wx, wy]) => { render(1); const r = cv.getBoundingClientRect(), k = r.width / cv.width; return [r.left + (wx - TOWN.vl) * TOWN.z * k, r.top + (wy - TOWN.vt) * TOWN.z * k]; }"
# how the trees in front are drawn this frame (each known by its left, its top and its foot: a bush may stand at the same
# point): for each, its alpha as drawn, or null where it was not drawn at all; and whether it is on the screen
DRAWN = """(front => { render(1); const out = []; for (const q of front) { const T = HSIGHT.tall.find(e => Math.abs(e[0] - q[0]) < 1 && Math.abs(e[1] - q[1]) < 1 && Math.abs(e[4] - q[3]) < 1); const on = q[2] > TOWN.vl && q[0] < TOWN.vl + TOWN.vw && q[3] > TOWN.vt && q[1] < TOWN.vt + TOWN.vh; out.push([T ? +T[5].toFixed(2) : null, on]); } return out; })"""
ALPHA = t.js("BALANCE_CONFIG.view.canopy.alpha")

# the view wheeled out, with the real wheel: room on the screen for a building far from the warden
t.pg.mouse.move(640, 300)
z0 = t.js("TOWN.zoomD")
for i in range(6):
    t.pg.mouse.wheel(0, 240); t.js("render(1)"); t.step(4)
t.step(40); t.js("render(1); render(1)")
t.check('the view wheels out (the real wheel)', t.js("TOWN.zoomD") < z0, [z0, t.js("TOWN.zoomD"), t.js("TOWN.z")])

fails, shots, covs = [], 0, 0
# (the store topped up before each is put down: what the keep and the spire cost does not leave the rest unpaid for)
REFILL = "(() => { for (const r of new Set([...HRES, ...HCOST])) HS.stock[r] = 9000; return 1; })()"
for kind in KINDS:
    t.js(REFILL)
    sp = t.js("(%s)(%s)" % (SPOT, json.dumps(kind)))
    if not sp:
        fails.append([kind, 'no spot at the canopy\'s edge']); continue
    k = t.js("(%s)(%s)" % (BUILD, json.dumps([kind] + sp['g'])))
    if not k:
        fails.append([kind, 'not put down']); continue
    sp = dict(sp, **t.js("(%s)(%s)" % (STANDS, json.dumps(k))))
    if not sp['front'] or not sp['vis']:
        fails.append([kind, k, 'no tree left in front of it, once put down', len(sp['front']), sp['vis']]); continue
    # (the warden away from those trees, so the leaves are not cut away about them; the pointer up at the top of the screen)
    t.js("(%s)(%s)" % (STAND, json.dumps([sp['vis'], sp['front']])))
    t.step(4); t.pg.mouse.move(640, 60); t.js("render(1); render(1)"); t.step(40); t.js("render(1)"); t.step(20)
    far = t.js("(%s)(%s)" % (FAR, json.dumps(sp['front'])))
    d = t.js("(%s)(%s)" % (DRAWN, json.dumps(sp['front'])))
    seen = [q for q in d if q[1]]
    faded = bool(seen) and all(q[0] is not None and q[0] <= ALPHA + .05 for q in seen)
    if shots < 3 and faded:
        t.shot('hearth_canopy_%s.png' % kind); shots += 1
    # (a click on the part of it no leaves cover: the pointer brought there, the view held still under it, and pressed)
    p = t.js("(%s)(%s)" % (AT, json.dumps(sp['vis'])))
    t.pg.mouse.move(p[0], p[1]); t.js("render(1); render(1)")
    p = t.js("(%s)(%s)" % (AT, json.dumps(sp['vis'])))
    t.pg.mouse.move(p[0], p[1]); t.js("render(1)")
    hov, ui = t.js("TOWN.hoverKey"), t.js("!!TOWN.overUi")
    t.click(p[0], p[1]); t.step(2)
    sel = t.js("TOWN.sel")
    t.key('Escape'); t.step(3); t.js("TOWN.sel = null; closeUI(); 0")
    # (and a click low on it, where the leaves of a tree in front lie over it: the card opens from there too)
    sel2 = None
    if sp['cov']:
        covs += 1
        p = t.js("(%s)(%s)" % (AT, json.dumps(sp['cov'])))
        t.pg.mouse.move(p[0], p[1]); t.js("render(1); render(1)")
        t.click(p[0], p[1]); t.step(2)
        sel2 = t.js("TOWN.sel")
    ok = faded and sel == k and far > t.js("BALANCE_CONFIG.view.canopy.r") and not ui and (sel2 == k or not sp['cov'])
    if not ok:
        fails.append([kind, k, len(sp['front']), d, round(far), hov, sel, ui, sp['cov'], sel2])
    print('  %-11s %-5s trees in front: %d (drawn: %s), the warden %d px off; hover %s, chosen %s; under the leaves %s' % (kind, k, len(sp['front']), d if len(d) < 4 else '%d at %s' % (len(d), sorted(set(q[0] for q in d), key=lambda v: -1 if v is None else v)), min(far, 9999), hov, sel, sel2 if sp['cov'] else '(none)'), flush=True)
    t.key('Escape'); t.step(3)
    # (taken down again, so the next kind finds room at the edge too: the trees felled for it stay felled)
    t.js("(k => { TOWN.sel = null; closeUI(); hRaze(k); HCON.rubble.length = 0; hBlocksBuild(); hDoorPaths(); TOWN.bkey = hBlockKey(); G.says = []; G.sayCur = null; return 1; })(%s)" % json.dumps(k))
t.check('every kind (%d), put down at the canopy\'s edge: the trees in front of it fade by themselves; a click on the part the leaves leave uncovered opens its card, and so does one low on it under the leaves' % len(KINDS), not fails, fails[:6])
t.check('for most kinds there was a point under the leaves to click (%d of %d)' % (covs, len(KINDS)), covs >= len(KINDS) * .8, covs)

# ---------------- out past the land, by a border brazier ----------------
t.js(REFILL)
br = t.js("""(() => { const A = hClaim(), m = hMid(), B = BALANCE_CONFIG.build.brazier; let near = null;
  for (let x = m + A.rx + 60; x < m + A.rx + 160 && !near; x += 8) for (let y = 120; y < 260 && !near; y += 8) { const g = hGridAt('brazier', x, y, 5), gap = hClaimGap(g[0], g[1]); if (gap > 50 && gap < B.reach && !hFreeWhy('brazier', g[0], g[1], { seed: 5 })) near = g; }
  if (!near) return null; const k = hBuildAt('brazier', near[0], near[1], 5); if (!k) return null; const L = HS.lots[k]; L.lv = 1; L.up = 0; HS.queue = HS.queue.filter(q => q !== k); hClaimFix(); hBlocksBuild();
  const u = HU.cmd; u.x = u.px = near[0] + 30; u.y = u.py = near[1] + 20; u.path = null; TOWN.snap = 1; TOWN.sel = null; return [k, near, hAtHome(u.x), hJobOnGround(u), hOnClaim(u.x, u.y)]; })()""")
if br:
    t.step(6)
    p = t.js("(([k]) => { const r = hLotRect(k); return (%s)([r[0] + r[2] / 2, r[1] + r[3] / 2]); })(%s)" % (AT, json.dumps(br)))
    t.pg.mouse.move(p[0], p[1]); t.js("render(1); render(1)")
    hov = t.js("TOWN.hoverKey")
    t.click(p[0], p[1]); t.step(2)
    t.check('standing by a border brazier out past the town\'s ground (off it, on its ring): the pointer finds the brazier, and a click opens its card', not br[2] and not br[3] and hov == br[0] and t.js("TOWN.sel") == br[0], [br, hov, t.js("TOWN.sel")])
    t.key('Escape'); t.step(3); t.js("TOWN.sel = null; 0")
else:
    t.check('a border brazier put down out past the land', False, br)

# ---------------- a foe near: why not, once ----------------
k = t.js("Object.keys(HS.lots).find(k => HS.lots[k].k === 'house' && HS.lots[k].lv > 0)")
t.js("(k => { const u = HU.cmd, [mx, by] = hLotAt(k); u.x = u.px = mx + 70; u.y = u.py = by + 30; u.path = null; TOWN.snap = 1; HU.truce = {}; return 1; })(%s)" % json.dumps(k))
t.step(6)
t.js("(() => { const u = HU.cmd; u.hp = u.maxhp = 99999; window.__f = hRaider('brute', u.x + 60, u.y + 20, 9, 3, 2, 0, { pk: 'brute', name: 'an outlaw' }); __f.hp = __f.maxhp = 1e6; return 1; })()")
t.until("HWD.danger", 120, 2)
SAYS = "TOWN.pops.filter(p => p.text === 'not now: foes near').length"
p = t.js("(k => { const r = hLotRect(k); return (%s)([r[0] + r[2] / 2, r[1] + r[3] / 2]); })(%s)" % (AT, json.dumps(k)))
t.pg.mouse.move(p[0], p[1]); t.js("render(1); render(1)")
p = t.js("(k => { const r = hLotRect(k); return (%s)([r[0] + r[2] / 2, r[1] + r[3] / 2]); })(%s)" % (AT, json.dumps(k)))
t.click(p[0], p[1]); t.step(2)
a = [t.js("!!HWD.danger"), t.js("TOWN.sel"), t.js(SAYS)]; t.step(12); t.shot('hearth_canopy_notnow.png'); seen = t.js("HWORN.cur && HWORN.cur.id === 'why' ? [HWORN.cur.words, !!HWORN.at] : null")
t.click(p[0], p[1]); t.step(2); t.click(p[0], p[1]); t.step(2)
b = [t.js("TOWN.sel"), t.js(SAYS)]
t.check('a foe near: a click on a building chooses nothing, and says why ("not now: foes near") once; clicked again, not again', a[0] and a[1] is None and a[2] == 1 and b == [None, 1], [a, b])
t.check('and it can be read, faint, over the building (97-worn.js)', seen == ['not now: foes near', True], seen)
t.js("(() => { __f.gone = true; __f.hp = 0; for (const u of HU.list) if (u.team !== 0) u.gone = true; return 1; })()")
t.until("!HWD.danger", 400, 5); t.step(90)
p = t.js("(k => { const r = hLotRect(k); return (%s)([r[0] + r[2] / 2, r[1] + r[3] / 2]); })(%s)" % (AT, json.dumps(k)))
t.pg.mouse.move(p[0], p[1]); t.js("render(1); render(1)")
t.click(p[0], p[1]); t.step(2)
t.check('the foe gone, a click on it chooses it again', t.js("TOWN.sel") == k, [t.js("TOWN.sel"), t.js("!!HWD.danger")])
t.done()
