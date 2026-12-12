# Building in stages, turning, moving and taking down (game/16-hearth/59-construct.js; its numbers in
# BALANCE_CONFIG.construct). Checked here: a new building is drawn as it goes up (the piles of logs and stones, then the
# footings, then a frame with the walls rising inside it: more of it the further along it is), and settles with a puff of
# dust when it is done; R turns what is about to be put down (a mirrored picture, and a fence or wall run north and south,
# narrow and deep, with its block to match); a finished building can be moved, for the movers' fee, leaving rubble
# behind; taking one down gives back half of what it cost (three quarters with the old masters' plans, which also make
# moving free); and a turned and moved building is written down and read back with the page.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

t = Town()
t.step(60); t.grow()
t.js("(() => { HS.nextRaid = 1e9; HS.come = 1e9; G.clock = .3; for (const r of HS.rivals) hTruce(r, 60); for (const r of HRES) HS.stock[r] = 600; G.says = []; G.sayCur = null; })()")
t.step(30)
FIND = """(([kind, px, py, seed]) => { let best = null, bd = 1e9; for (let y = py - 160; y <= py + 160; y += 6) for (let x = px - 300; x <= px + 300; x += 6) {
  const g = hGridAt(kind, x, y, seed), d = Math.hypot(g[0] - px, g[1] - py); if (d >= bd || hFreeWhy(kind, g[0], g[1], { seed }) || HFREE.chk.fell.length) continue; best = [g[0], g[1]]; bd = d; } return best; })"""

# ---------------- going up ----------------
g = t.js(FIND + "(['house', hMid() + 150, 240, 5])")
o = t.js("""(([x, y]) => { const k = hBuildAt('house', x, y, 5), L = HS.lots[k], s = hearthSprite('house', 1, 5), St = BALANCE_CONFIG.construct.stages;
  const cv = document.createElement('canvas'); cv.width = 220; cv.height = 200; const c = cv.getContext('2d');
  const px = b => { c.clearRect(0, 0, 220, 200); L.b = b; hConStageDraw(c, L, s, 110, 190); const d = c.getImageData(0, 0, 220, 200).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; };
  const a = [px(St[0] / 2), px((St[0] + St[1]) / 2), px((St[1] + 1) / 2)]; L.b = 0;
  const u = HU.cmd; u.x = u.px = x; u.y = u.py = y + 24; TOWN.snap = 1; for (let i = 0; i < 4; i++) { L.b = [.05, .3, .6, .9][i]; render(1); }
  L.b = .999; let n = 0; while (L.lv < 1 && n < 30000) { tick(); n++; } const settling = HCON.settle.has(L);
  for (let i = 0; i < BALANCE_CONFIG.construct.settle + 4; i++) { tick(); render(1); }
  return [k, a, L.lv, settling, HCON.settle.has(L)]; })(%s)""" % json.dumps(g))
K = o[0]
t.check('going up: first the piles, then the footings, then a frame with the walls rising inside it, more of it drawn each stage', o[1][0] > 0 and o[1][0] < o[1][1] < o[1][2], o)
t.check('done: it settles with a puff of dust, and is still again after its settling', o[2] == 1 and o[3] and not o[4], o)

# ---------------- turning ----------------
o = t.js("""(() => { hPlaceStart('house', false); const P = TOWN.place, s0 = P.seed, a = hearthSprite('house', 1, s0 & 1023), turned = hConTurn(), b = hearthSprite('house', 1, P.seed);
  const back = hConTurn(), s2 = P.seed; TOWN.place = null; hPlaceStart('paling', false); const Q = TOWN.place; hConTurn(); const f = hearthSprite('paling', 1, Q.seed); TOWN.place = null;
  return [turned, P.seed >= HFLIP || s2 < HFLIP, a.w === b.w && b.ax === a.w - a.ax && b.door === a.w - a.door, back && s2 === s0, f.w, Q.seed >= HFLIP]; })()""")
t.check('R turns what is about to be put down: the same building, mirrored (its door on the other side), and back again', o[0] and o[2] and o[3], o)
t.check('a length of fence turned runs north and south: a narrow picture', o[4] == 24 and o[5], o)
g2 = t.js(FIND + "(['paling', hMid() - 160, 240, 5 + 1024])")
o = t.js("""(([x, y]) => { const k = hBuildAt('paling', x, y, 5 + HFLIP), L = HS.lots[k]; L.lv = 1; L.up = 0; HS.queue = HS.queue.filter(q => q !== k); hBlocksBuild();
  const b = HC.blocks.find(q => q.lot === k); return [k, b && [b.x1 - b.x0, b.y1 - b.y0]]; })(%s)""" % json.dumps(g2))
KF = o[0]
t.check('and what it stands in the way of is narrow and deep, to match', o[1] and o[1][0] == 6 and o[1][1] > 12, o)

# ---------------- moving ----------------
g3 = t.js(FIND + "(['house', hMid() + 330, 240, 5])")
o = t.js("""(([x, y]) => { const k = %s, L = HS.lots[k], started = hConMoveStart(k), P = TOWN.place, fee = hConMoveFee(L), s0 = HCOST.map(r => HS.stock[r]), r0 = HCON.rubble.length;
  const here = hConMoveWhy(P, L.x, L.y), why = hConMoveWhy(P, x, y), g = { x, y, why, chk: HFREE.chk }, ok = hConMovePut(P, g), paid = HCOST.map((r, i) => s0[i] - HS.stock[r]);
  return [started, here, why, ok, [L.x, L.y], paid.join(','), fee.join(','), HCON.rubble.length - r0, TOWN.place, fee.some(n => n > 0)]; })(%s)""" % (json.dumps(K), json.dumps(g3)))
t.check('a finished building can be taken up: not put back where it stood, put down on open ground elsewhere', o[0] and o[1] == 'it stands here already' and o[2] == '' and o[3] and o[4] == g3, o)
t.check("the movers are paid their fee, and rubble is left where it stood", o[5] == o[6] and o[9] and o[7] == 1 and o[8] is None, o)

# ---------------- taking down ----------------
o = t.js("""(() => { for (const r of HRES) HS.stock[r] = 10; const k = %s, L = HS.lots[k], spent = hLotSpent(L), share = BALANCE_CONFIG.construct.refund, s0 = HCOST.map(r => HS.stock[r]); hRaze(k);
  const back = HCOST.map((r, i) => Math.round(HS.stock[r] - s0[i])), want = spent.map(n => Math.floor(n * share));
  HS.mat.made.plans = 1; const plans = [hConRefund(), hConMoveK()]; delete HS.mat.made.plans; return [back.join(','), want.join(','), !HS.lots[k], plans, [BALANCE_CONFIG.construct.plans.refund, BALANCE_CONFIG.construct.plans.fee]]; })()""" % json.dumps(K))
t.check('taken down: half of what it cost comes back', o[0] == o[1] and o[2], o)
t.check("with the old masters' plans made, three quarters comes back and moving is free", o[3] == o[4], o)

# ---------------- kept ----------------
t.js("(() => { G.dirty = true; saveWorld(true); })()")
t.reload()
o = t.js("(() => { const L = HS.lots[%s]; return L && [L.seed >= HFLIP, L.k, L.lv]; })()" % json.dumps(KF))
t.check('a turned fence is written down and read back turned', o and o[0] and o[1] == 'paling' and o[2] == 1, o)
t.done()
