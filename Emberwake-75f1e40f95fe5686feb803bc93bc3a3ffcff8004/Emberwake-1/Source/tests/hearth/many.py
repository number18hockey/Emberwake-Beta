# More than one of a kind (game/16-hearth/21-economy.js hManyK, hWorkK; BALANCE_CONFIG.econ.many): every further yard or
# workshop of a kind that stands makes all of that kind a little better, one on top of the other.
# Checked here: one alone makes what it always made; with two, three and so on each of them makes each of them more, up to
# the most that count; one still going up does not count until it stands, and their levels make no difference; a kind the
# town has only one of gains nothing; it comes over and above the most that the arts and the tools add together
# (econ.yieldMost); a workshop that makes more takes in more; and the day's sum, which the ledger and the cards show, has it.
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

t = Town()
t.step(60); t.grow(); t.step(60)
t.js("""(() => { HS.nextRaid = 1e12; HS.come = 1e12; G.clock = .3; HS.hungry = 0;
  // a town with these in it and nothing else: [kind, level, going up]
  window.LOTS = L => { const S = HS; S.queue = []; S.lots = {}; for (const r of HRES) S.stock[r] = 5000; L.forEach(([k, lv, up], i) => { S.lots['b' + (900 + i)] = { k, lv, up: up || 0, b: 0, seed: 5, acc: 0, x: hMid() + (i & 1 ? -1 : 1) * (120 + 80 * (i >> 2)), y: i & 2 ? 248 : 168 }; }); S.lid = 950; hAssign(); return S.lots; };
  window.MANY = (k, n, lv) => LOTS(Array.from({ length: n }, () => [k, lv || 1]));
  return 1; })()""")

each, most, got = t.js("""(() => { const M = BALANCE_CONFIG.econ.many, got = []; for (let n = 1; n <= M.most + 2; n++) { const L = MANY('farm', n); got.push([hManyK('farm'), hLotRate(L.b900, 2)]); } return [M.each, M.most, got]; })()""")
want = [(1 + each) ** (min(n, most) - 1) for n in range(1, most + 3)]
t.check('one field makes what it always made, and each further one makes every field %g%% better, one on top of the other, up to %d of them' % (each * 100, most),
        got[0][0] == 1 and all(abs(g[0] - w) < 1e-9 and abs(g[1] / got[0][1] - w) < 1e-9 for g, w in zip(got, want)), [[round(g[0], 4), round(g[1], 2)] for g in got])
t.check('each adds no more than 2.5%, and all of them together about a quarter at most', each <= .025 and got[-1][0] < 1.26, [each, got[-1][0]])
r = t.js("""(() => { const L = LOTS([['farm', 1], ['farm', 0, 1]]), a = hManyK('farm'); L.b901.lv = 1; L.b901.up = 0; tick(); const up = hManyK('farm'); LOTS([['farm', 1], ['farm', 3]]); const b = hManyK('farm'); LOTS([['farm', 1], ['lumber', 1]]); return [a, b, hManyK('farm'), up]; })()""")
t.check('one still going up does not count, and does from when it stands; their levels make no difference, and one of another kind is nothing to them', r[0] == 1 and abs(r[1] - 1 - each) < 1e-9 and r[2] == 1 and r[3] == r[1], r)
r = t.js("Object.keys(HB).filter(k => HB[k].one).filter(k => { MANY(k, 2); return hManyK(k) !== 1; })")
t.check('a kind the town has only one of gains nothing', r == [], r)
r = t.js("""(() => { const L = MANY('lumber', 3); for (const k in L) L[k].vk = 9; return [hWorkK(L.b900), BALANCE_CONFIG.econ.yieldMost]; })()""")
t.check('it comes over and above the most that arts and tools add together', abs(r[0] - r[1] * (1 + each) ** 2) < 1e-9, r)
r = t.js("""(() => { const day = n => { const L = MANY('sawmill', n).b900, w = HS.stock.wood; hWorkTick('b900', L, 2); return [L.acc, w - HS.stock.wood]; }; return [day(1), day(2)]; })()""")
t.check('with two sawmills each saws more planks, and takes in as much more wood', r[0][0] > 0 and abs(r[1][0] / r[0][0] - 1 - each) < 1e-6 and abs(r[1][1] / r[0][1] - 1 - each) < 1e-6, r)
r = t.js("""(() => { const day = n => { const L = MANY('farm', n); let w = 0; for (const k in L) w += hWorkers(k); const f = hFlow('food').parts.find(p => p[1] > 0); return [w, f ? f[1] : 0]; }; return [day(1), day(2)]; })()""")
t.check("the day's sum has it: a pair of hands brings in more with two fields than with one", r[0][0] > 0 and r[1][0] > r[0][0] and abs(r[1][1] / r[1][0] / (r[0][1] / r[0][0]) - 1 - each) < 1e-6, r)
t.done()
