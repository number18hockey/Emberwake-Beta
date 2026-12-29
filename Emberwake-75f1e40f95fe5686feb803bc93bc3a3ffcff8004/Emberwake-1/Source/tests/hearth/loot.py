# Old chests, and the rare blades in them (16-hearth/95-loot.js; BALANCE_CONFIG.loot). Checked here:
#   chests  every den, barrow, ruin and stronghold of the country has one, on dry ground, with room to stand by it. It is
#           shut, and E is not for it, while its place is held; once the place is quiet (a stronghold: once it is yours) E
#           held opens it, and let go half way it stays shut. The first chest of all has a blade in it for certain, which
#           is in the hand at once; a chest is not opened twice; lived in again and cleared again, it is shut and full
#           again; a stronghold's is opened once and for all, and always has the next blade until all four are had
#   goods   with all four had: iron, ember and steel by how hard the place is, the same each time it is asked; a full pack
#           leaves the rest for later. The next blade is by the chance of its place
#   blades  each of the four in the hand: its own picture and kit; the harm of a string of its blows beside the forge's
#           sword in the same metal; the cleaver takes in three with a plain blow, and the greatsword reaches further
#   forge   with a rare blade in hand the forge offers an IRON EDGE, then a STEEL EDGE, then nothing; a sword on the anvil
#           becomes an edge, or is given back where that metal is on the blade already; weight and dulling as before
#   kept    all of it saved and read back, and nonsense in a save made safe; a save from before (a rift open, cairns, a
#           young one waiting, the task at it, news of a rift) opens with nothing of it left, on no page a word of it,
#           and what the deepest rift was worth banked once
#   python3 tests/hearth/loot.py [part ...]
import json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town
want = set(sys.argv[1:]) or {'chests', 'goods', 'blades', 'forge', 'kept'}

t = Town(); t.grow(); t.step(60)
t.js("HS.nextRaid = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; HS.come = 1e12; HU.cmd.inv = 1e9; 0")
C = t.js("BALANCE_CONFIG.loot")
OPEN, REST = 'open the old chest', 'take the rest'
# COFFER(id): the chest of a place. STAND(x, y): the warden put there, and what E is for. HOLD(n): E held so many ticks.
# QUIET(s, c): the place cleared (on day c of the world; now, if none is given), and a stronghold taken. HAVE(w, r): the
# metal and the rare blade in hand. FRESH(): a copper sword, no rare blade, and no chest opened yet. EMPTY(): the pack.
# BARE(): nothing said or shown over the picture that is taken next
t.js("""(() => {
  window.COFFER = id => hChests().find(q => q.s.id === id);
  window.STAND = (x, y) => { const u = HU.cmd; const put = () => { u.x = u.px = x; u.y = u.py = y; u.st = 'idle'; u.dash = null; u.path = null; u.mx = null; u.hp = u.maxhp; u.inv = 1e9; u.stam = 100; HWD.act = null; }; put(); TOWN.ask = null; UI.open = null; TOWN.snap = 1; for (let i = 0; i < 40; i++) tick(); put(); TOWN.snap = 1; hNearScan(); return HWD.near ? HWD.near.label : null; };
  window.HOLD = n => { keys.KeyE = true; pressed.KeyE = true; tick(); pressed.KeyE = false; for (let i = 1; i < n; i++) tick(); keys.KeyE = false; tick(); tick(); };
  window.QUIET = (s, c) => { if (HSITE.live[s.id]) hSiteDespawn(s); const L = hLandOf(s); L.c = c || Math.max(.01, r2(worldDays())); L.n = 0; L.left = null; if (hCastleOf(s)) L.own = 1; };
  window.HAVE = (w, r) => { Object.assign(HS.gear, { w, r, e: 1 }); HWD.gkey = ''; hCmdGear(); };
  window.FRESH = () => { HAVE(1, 0); HS.gear.ch = {}; };
  window.EMPTY = () => { for (const r of HRES) HS.pack[r] = 0; };
  window.BARE = () => { G.banner = null; G.bannerQ.length = 0; HUI.toasts.length = 0; TOWN.pops.length = 0; G.says = []; G.sayCur = null; TOWN.report = null; TOWN.repq = []; TOWN.ask = null; return 1; };
  return 1; })()""")

if 'chests' in want:
    r = t.js("""(() => { const Q = hChests(), kinds = {}, wet = [], shut = [];
      for (const q of Q) { const k = hCastleOf(q.s) ? 'hold' : q.s.kind; kinds[k] = (kinds[k] | 0) + 1; if (hKindAt(q.x, q.y) === HK.water) wet.push([k, q.s.id]);
        let n = 0; for (let a = 0; a < 16; a++) for (const d of [9, 14, 20]) if (!hFree(q.x + Math.cos(a * Math.PI / 8) * d, q.y + Math.sin(a * Math.PI / 8) * d, 4, 0)) n++; if (n < 6) shut.push([k, q.s.id, n]); }
      return { n: Q.length, places: HC.sites.filter(s => ['den', 'barrow', 'ruin'].includes(s.kind) || hCastleOf(s)).length, one: new Set(Q.map(q => q.s.id)).size, kinds, wet, shut }; })()""")
    print('    chests:', r['kinds'], flush=True)
    t.check('every den, barrow, ruin and stronghold has one old chest', r['n'] == r['places'] == r['one'] > 20 and set(r['kinds']) == {'den', 'barrow', 'ruin', 'hold'}, r)
    t.check('each stands on dry ground, with room to stand by it', r['wet'] == [] and r['shut'] == [], [r['wet'], r['shut']])

    # the den nearest home, first with its own in it, then quiet
    s = t.js("(() => { const u = hMid(), q = hChests().filter(q => q.s.kind === 'den').sort((a, b) => Math.hypot(a.x - u, a.y - 184) - Math.hypot(b.x - u, b.y - 184))[0]; return { id: q.s.id, x: q.x, y: q.y }; })()")
    BY = 'STAND(%d, %d)' % (s['x'], s['y'] + 8)
    r = t.js("(id => { FRESH(); const s = HC.sites[id], L = hLandOf(s); if (HSITE.live[id]) hSiteDespawn(s); L.c = 0; L.n = -1; L.left = null; const l = %s, V = HSITE.live[id]; return [l, hChestOf(s), V ? V.units.filter(hAlive).length : 0]; })(%d)" % (BY, s['id']))
    t.check('while its place is held a chest is shut, and E is not for it', r[2] > 0 and r[0] not in (OPEN, REST) and r[1] == {'can': False, 'open': False, 'left': 0}, r)
    r = t.js("(id => { QUIET(HC.sites[id]); return [%s, HWD.near && HWD.near.hold]; })(%d)" % (BY, s['id']))
    t.check('once it is quiet, E by the chest is for the chest, and it is held', r == [OPEN, C['hold']] and C['hold'] > 0, r)
    t.js("(([x, y]) => { STAND(x + 15, y + 5); HU.cmd.face = -1; return BARE(); })([%d, %d])" % (s['x'], s['y'])); t.shot('loot_chest_shut.png'); t.js(BY)
    r = t.js("(id => { HOLD(%d); return [HS.gear.r, hChestOf(HC.sites[id]).open]; })(%d)" % (C['hold'] // 2, s['id']))
    t.check('let go half way, it stays shut', r == [0, False], r)
    r = t.js("""(id => { %s; TOWN.log.length = 0; const n0 = JSON.stringify(HS.pack); HOLD(%d); const u = HU.cmd, g = HS.gear, B = HBLADES[1];
      return { r: g.r, w: g.w, e: g.e, kit: u.kit, held: u.look.w === IT[B.it] && !!IT[B.it].held, chest: hChestOf(HC.sites[id]), pack: JSON.stringify(HS.pack) === n0, up: HU.fx.some(f => f.k === 'found' && f.it === B.it), said: TOWN.log.map(l => l.text).filter(l => l.includes(B.n.toLowerCase())).length, near: HWD.near && HWD.near.label }; })(%d)""" % (BY, C['hold'] + 4, s['id']))
    t.check('the first chest of all has a rare blade in it for certain: in the hand at once, sharp, with its own picture, and it is said', r['r'] == 1 and r['w'] == 1 and r['e'] == 1 and r['kit'] == 'skyglass' and r['held'] and r['said'] == 1 and r['up'] and r['pack'], r)
    t.check('the chest stands open then, and is not offered again', r['chest'] == {'can': True, 'open': True, 'left': 0} and r['near'] not in (OPEN, REST), r)
    t.step(24); t.js('BARE()'); t.shot('loot_chest_open.png')
    r = t.js("(id => { const s = HC.sites[id]; HS.gear.r = 0; const n0 = hPackN(); hChestOpen(s); return [HS.gear.r, hPackN() - n0]; })(%d)" % s['id'])
    t.check('nor does it open a second time', r == [0, 0], r)
    r = t.js("(id => { const s = HC.sites[id], L = hLandOf(s), c = L.c; HAVE(1, 1); L.c = 0; L.n = -1; const a = hChestOf(s); QUIET(s, r2(c + 1)); return [a, hChestOf(s)]; })(%d)" % s['id'])
    t.check('lived in again and cleared again, it is shut and full again', r == [{'can': False, 'open': False, 'left': 0}, {'can': True, 'open': False, 'left': 0}], r)

    # the strongholds
    r = t.js("""(() => { FRESH(); const S = hChests().filter(q => hCastleOf(q.s)), out = { n: S.length, got: [] }, s0 = S[0].s, L0 = hLandOf(s0); L0.own = 0; L0.c = Math.max(.01, r2(worldDays())); L0.n = 0; out.fallen = hChestOf(s0).can; hChestOpen(s0); out.shut = HS.gear.r;
      for (const q of S) { QUIET(q.s); hChestOpen(q.s); out.got.push(HS.gear.r); } L0.c = r2(L0.c + 3); out.once = hChestOf(s0); hCmdGear(); out.kit = HU.cmd.kit; for (const q of S) { const L = hLandOf(q.s); L.own = 0; L.c = 0; L.n = -1; L.left = null; } EMPTY(); return out; })()""")
    t.check("a stronghold's chest opens only once the place is yours", r['fallen'] is False and r['shut'] == 0, r)
    t.check('it has the next blade every time, until all four are had, and is opened once and for all', r['n'] >= 4 and r['got'][:4] == [1, 2, 3, 4] and set(r['got'][4:]) <= {4} and r['once']['open'] and r['kit'] == 'kindled', r)

if 'goods' in want:
    r = t.js("(() => { FRESH(); HS.gear.r = 4; return hChests().map(q => { const a = hChestHolds(q.s), b = hChestHolds(q.s); return [q.s.lv, a, JSON.stringify(a) === JSON.stringify(b)]; }); })()")
    def goods(lv): return {k: n for k, n in ((k, int(m[0] + m[1] * (lv - 1))) for k, m in C['metal'].items()) if n > 0}
    print('    by how hard the place is:', {lv: goods(lv) for lv in sorted({q[0] for q in r})}, flush=True)
    t.check('with all four blades had, a chest holds iron, ember and steel, more where the place is harder', all(q[1] == goods(q[0]) for q in r) and 'steel' not in goods(1) and goods(3)['steel'] > 0, [q for q in r if q[1] != goods(q[0])][:3])
    t.check('and the same each time it is asked', all(q[2] for q in r))
    s = t.js("(() => { const q = hChests().filter(q => q.s.kind === 'ruin').sort((a, b) => b.s.lv - a.s.lv)[0]; return { id: q.s.id, x: q.x, y: q.y }; })()")
    r = t.js("""(id => { FRESH(); HS.gear.r = 4; EMPTY(); const s = HC.sites[id], q = COFFER(id), out = {}, sum = o => Object.values(o || {}).reduce((a, b) => a + b, 0); QUIET(s); out.all = sum(hChestHolds(s)); HS.pack.wood = hPackCap() - 3; const n0 = hPackN(); hChestOpen(s); out.first = hPackN() - n0; out.left = sum(hChestOf(s).left); out.lab = STAND(q.x, q.y + 8);
      const n1 = hPackN(); hChestOpen(s); out.full = hPackN() - n1; HS.pack.wood = 0; const n2 = hPackN(); hChestOpen(s); out.second = hPackN() - n2; out.done = hChestOf(s); out.again = STAND(q.x, q.y + 8); EMPTY(); return out; })(%d)""" % s['id'])
    t.check('a full pack leaves the rest in it, for when you come back', r['first'] == 3 and r['left'] == r['all'] - 3 > 0 and r['lab'] == REST and r['full'] == 0 and r['second'] == r['left'] and r['done']['left'] == 0 and r['again'] not in (OPEN, REST), r)
    r = t.js("""(() => { FRESH(); HS.gear.r = 1; const out = {}; for (const q of hChests()) { const k = hCastleOf(q.s) ? 'hold' : q.s.kind, a = out[k] = out[k] || [0, 0], L = hLandOf(q.s), was = L.c; for (let d = 1; d <= 150; d++) { L.c = d * 1.37; const h = hChestHolds(q.s); a[0]++; if (h.r === 2) a[1]++; } L.c = was; } return out; })()""")
    print('    how often the next blade:', {k: round(n[1] / n[0], 3) for k, n in r.items()}, flush=True)
    t.check('after the first, the next blade is by the chance of its place', all(abs(n[1] / n[0] - C['blade'][k]) < .08 for k, n in r.items()), [r, C['blade']])
    t.js("(() => { for (const q of hChests()) { const L = hLandOf(q.s); L.c = 0; L.n = -1; L.own = 0; L.left = null; } FRESH(); return 1; })()")

if 'blades' in want:
    OPEN_GROUND = """(r => { for (let k = 0; k < 2500; k++) { const a = k * 2.4, d = 40 + k * .5, x = hMid() + cos(a) * d * 1.8, y = 184 + sin(a) * d; let ok = 1; for (let i = -r; i <= r && ok; i += 7) for (let j = -r * .6; j <= r * .6 && ok; j += 7) if (hFree(x + i, y + j, 5, 0)) ok = 0; if (ok) return [Math.round(x), Math.round(y)]; } return null; })"""
    at = t.js(OPEN_GROUND + '(56)'); print('    open ground:', at, flush=True)
    # MEN(L): straw men so far from the warden, who only stand there and cannot be killed. BLOW(): one plain blow, and whom
    # it took in. FIGHT(n): the button held for n strings of three blows: the harm done to the first of them, and the ticks
    # from the first blow landing to the first of the string after
    t.js("""(([x0, y0]) => { window.__men = []; window.__hits = [];
      const put = () => { const u = HU.cmd; u.x = u.px = x0; u.y = u.py = y0; u.dash = null; u.guard = 0; u.stam = 100; u.inv = 1e9; HS.gear.e = 1; UI.open = null; TOWN.sel = null; TOWN.hoverKey = null; };
      window.MEN = L => { for (const f of __men) f.gone = true; put(); HU.cmd.st = 'idle'; HU.cmd.cd = 0; TOWN.snap = 1; HU.truce = {};
        window.__men = L.map(([dx, dy]) => { const f = hRaider('brute', x0 + dx, y0 + dy, 3, 0, 1, 0, {}), still = () => { f.ang = Math.PI; f.x = f.px = x0 + dx; f.y = f.py = y0 + dy; f.kx = f.ky = 0; f.hp = 1e7; }; Object.assign(f, { spd: 0, arm: 0, sh: 0, dodge: 0, mass: 1e6, hp: 1e7, maxhp: 1e7, inv: 0, guard: 0, nerve: 999, brain: still }); still(); return f; });
        for (let i = 0; i < 3; i++) tick(); return __men[0].r; };
      const h0 = hHit; hHit = function (a, v, dmg) { if (a === HU.cmd && __men.includes(v)) __hits.push([__men.indexOf(v), dmg, HU.t]); return h0.apply(this, arguments); };
      window.BLOW = () => { const u = HU.cmd; put(); u.st = 'idle'; u.cd = 0; u.hitMul = 1; u.cleave = 2; u.fast = 1; u.rch = 0; __hits.length = 0; hAttack(u, 0, null); for (let k = 0; k < 90 && u.st !== 'idle'; k++) tick(); return [...new Set(__hits.map(q => q[0]))].length; };
      window.FIGHT = n => { const u = HU.cmd; put(); u.st = 'idle'; u.cd = 0; HWD.combo = 0; HWD.comboT = -999; __hits.length = 0;
        for (let i = 0; i < 9000 && __hits.length <= 3 * n; i++) { put(); mouse.l = true; HWD.hold = 60; TOWN.mx = x0 + 60; TOWN.my = y0 - 9; tick(); }
        mouse.l = false; HWD.hold = 0; const L = __hits.slice(); for (let i = 0; i < 60; i++) tick(); return L.length > 3 * n ? [L.slice(0, 3 * n).reduce((a, q) => a + q[1], 0), L[3 * n][2] - L[0][2]] : [0, 1]; };
      return 1; })(""" + json.dumps(at) + ')')
    N = t.js("HBLADES.map(b => b && b.n)")
    r = t.js("""HBLADES.map((B, r) => { if (!B) return null; HAVE(1, r); const u = HU.cmd, K = HKIT[B.kit]; return { kit: u.kit, held: !!(IT[B.it] && IT[B.it].held) && u.look.w === IT[B.it], own: K !== HKIT.sword && ['reach', 'arc', 'wind', 'rec', 'dmg', 'kb'].every(k => K[k] > 0), dm: HGEAR_W.map((W, w) => w ? +(hBlade({ w, r }).dm / W.dm).toFixed(4) : 0) }; })""")
    t.check('each of the four is a kit of its own, with the old game\'s own picture of it in the hand', all(q['held'] and q['own'] for q in r[1:]) and len({q['kit'] for q in r[1:]}) == 4, r)
    t.check('its blow is the forge\'s metal and so much more, in copper, iron and steel alike', all(abs(d - C['blades'][q['kit']]['k']) < .001 for q in r[1:] for d in q['dm'][1:]), [q['dm'] for q in r[1:]])
    t.js("MEN([[13, 0]])"); f = [t.js("(HAVE(1, %d), FIGHT(12))" % i) for i in range(5)]
    k = [round(q[0] / q[1] / (f[0][0] / f[0][1]), 3) for q in f]
    print('    a string of blows, beside the forge\'s sword in the same metal:', dict(zip(['the sword'] + N[1:], k)), 'ticks for a string:', [round(q[1] / 12, 1) for q in f], flush=True)
    t.check('in a fight each is better than the forge\'s sword in the same metal, by a tenth to a half, and the last is the best', all(1.08 < q < 1.5 for q in k[1:]) and max(k) == k[4], k)
    r = t.js("(() => { MEN([[8, -9], [13, 0], [8, 9]]); const out = []; for (const r of [0, 2]) { HAVE(1, r); out.push(BLOW()); } return out; })()")
    t.check('with three before you, a plain blow of the sword takes in two and the BONE CLEAVER\'s all three', r == [2, 3], r)
    r = t.js("(() => { const R = __men[0].r; MEN([[HKIT.sword.reach + R + 3, 0]]); const out = []; for (const r of [0, 3]) { HAVE(1, r); out.push(BLOW()); } return out; })()")
    t.check('the CINDER GREATSWORD reaches one the sword does not', r == [0, 1], r)
    t.js("(() => { for (const f of __men) f.gone = true; tick(); return 1; })()")
    for i in (1, 2, 3, 4):
        t.js("(([x, y]) => { const u = HU.cmd; HAVE(1, %d); u.x = u.px = x; u.y = u.py = y; u.ang = 0; u.face = 1; TOWN.snap = 1; tick(); return BARE(); })(%s)" % (i, json.dumps(at))); t.shot('loot_blade_%d.png' % i)

if 'forge' in want:
    r = t.js("""(() => { const g = HS.gear, out = {}, row = () => hArmsList().find(o => /^(COPPER|IRON|STEEL) (SWORD|EDGE)$/.test(o.n)), say = () => { const o = row(); return o ? [o.n, o.now, o.c.join()] : null; };
      HS.orders = []; HAVE(1, 0); out.plain = say(); HAVE(1, 1); g.e = .4; out.edge = say(); row().go(); HWD.gkey = ''; hCmdGear(); out.iron = [g.w, g.r, g.e, HU.cmd.kit]; out.next = say(); row().go(); out.steel = [g.w, say()];
      const order = w => { HAVE(w, 0); HS.orders = []; const W = HGEAR_W[w + 1]; hOrders().push({ k: 'gear', ref: W.n, n: W.n, secs: 20, b: .9, m: 1, c: W.c.slice(), at: null, x: 0, y: 0 }); hBladeTake(2, HU.cmd.x, HU.cmd.y); const o = hOrders()[0], a = [o.n, o.ref], iron = HS.stock.iron; hOrderDone(o); return a.concat([g.w, g.r, HS.stock.iron - iron, hOrders().length]); };
      out.running = order(1); out.club = order(0); FRESH(); HS.orders = []; return out; })()""")
    t.check('the forge offers an IRON SWORD, and with a rare blade in hand an IRON EDGE for it, at the same price', r['plain'][0] == 'IRON SWORD' and r['edge'][0] == 'IRON EDGE' and r['edge'][1] == 'SKYGLASS SABRE' and r['edge'][2] == r['plain'][2], [r['plain'], r['edge']])
    t.check('made, the blade is iron and sharp, and still the blade it was; then comes a STEEL EDGE, and after steel nothing', r['iron'] == [2, 1, 1, 'skyglass'] and r['next'][0] == 'STEEL EDGE' and r['steel'] == [3, None], r)
    t.check('a sword on the anvil when a blade is found becomes an edge for it', r['running'] == ['IRON EDGE', 'IRON EDGE', 2, 2, 0, 0], r['running'])
    t.check('a copper sword on the anvil is given back: a blade found with a club in hand is copper already', r['club'] == ['COPPER SWORD', 'COPPER SWORD', 1, 2, t.js("HGEAR_W[1].c[2]"), 0], r['club'])
    r = t.js("(() => { const g = HS.gear, out = []; for (let r = 0; r < HBLADES.length; r++) { Object.assign(g, { w: 2, r, e: .5 }); out.push([hWeightK(), hEdgeK()]); } FRESH(); return out; })()")
    t.check('a rare blade weighs and dulls as the sword of its metal does', all(q == r[0] for q in r) and r[0][1] < 1, r)

if 'kept' in want:
    r = t.js("""(() => { FRESH(); const s = hChests().find(q => q.s.kind === 'barrow').s, s2 = hChests().find(q => q.s.kind === 'den').s; HS.gear.r = 4; EMPTY(); QUIET(s2); hChestOpen(s2); QUIET(s); EMPTY(); HS.pack.wood = hPackCap() - 1; hChestOpen(s); HAVE(2, 3); HS.gear.e = .5;
      const q = () => { const u = HU.cmd, g = HS.gear; return [g.r, g.w, g.e, u.kit, Object.keys(g.ch).length, JSON.stringify([s, s2].map(p => hChestOf(HC.sites[p.id])))]; }, a = q(), d = JSON.parse(JSON.stringify(hearthSave())); hearthLoad(d); hearthBegin(false); for (let i = 0; i < 30; i++) tick(); return [a, q(), hChestOf(HC.sites[s.id]).left]; })()""")
    t.check('the blade in hand, the chests opened and what is left in one are kept with the town', r[0] == r[1] and r[0][:5] == [3, 2, .5, 'cinder', 2] and bool(r[2]), r)
    r = t.js("(() => { const a = hGearLoad({ w: 1, r: 99, ch: 'x' }), b = hGearLoad({ w: 1, r: -3, ch: { 5: [100, { iron: 4, wood: -2, nonsense: 9 }], x: [1, 0], 7: 'y', 9: [0, 0] } }), c = hGearLoad({ w: 2 }); return [a.r, a.ch, b.r, b.ch, c.r, c.ch]; })()")
    t.check('nonsense in a save is made safe, and an older one has no rare blade and no chest opened', r == [4, {}, 0, {'5': [100, {'iron': 4}], '9': [1, 0]}, 0, {}], r)
    # a town from before: its fourth rift open and waiting, the third sealed, a cairn, a young one waiting on a kennel
    r = t.js("""(() => { FRESH(); EMPTY(); const R = HC.regs.find(q => !q.home), d = JSON.parse(JSON.stringify(hearthSave())), E0 = HS.heir.embers | 0, oops = OOPS.n;
      d.endg = { moon: 0, moonDay: 0, moons: 1, depth: 4, best: 3, sealed: 3, riftNext: 9, riftCall: 1, rift: { x: R.cx, y: R.cy, reg: R.id, seed: 7, depth: 4, mut: ['gloom', 'blight'], held: 1 }, cairns: [{ x: R.cx + 90, y: R.cy, depth: 3, d: 2 }] };
      d.told = Object.assign({}, d.told, { gf: 'young', gft: 'BRING A YOUNG ONE HOME', cubWait: 1, riftQK: 'x', riftQAt: 1, beast: 1 }); delete d.gear.r; delete d.gear.ch; if (d.seen) d.seen[R.id] = 1;
      d.news = [[2, 'A shadow rift tore open in ' + R.name + '.', '#c58cf2', [R.cx, R.cy]], [2, 'A wolf den is quiet.', '#d8d4e6']];
      hearthLoad(d); hLogLoad([[2, 'noon', 'A shadow rift has torn open in ' + R.name + '.', '#c58cf2', 1], [2, 'noon', 'You need a kennel: BUILD > KENNEL at home; then come back for a wolf cub: it waits at the den 4 days more.', '#d9a066', 1], [2, 'noon', 'The kennel is ready: a wolf cub at the wolf den can come home now (4 food from your pack).', '#9bcc68', 1], [2, 'noon', 'A piglet: it wants 6 food from your pack: hunt something.', '#ff9a8a', 1], [2, 'noon', 'Depth 3: gloom. Clear its waves, then seal its heart.', '#c58cf2', 1], [2, 'noon', 'Back to what was in hand: bring a young one home.', '#ffd35a', 1], [2, 'noon', 'The wolf den is cleared.', '#ffd35a', 1]]); hearthBegin(false); for (let i = 0; i < 300; i++) tick(); render(1);
      const g = hGoal(), out = { endg: Object.keys(HS.endg).sort(), told: ['cubWait', 'riftQK', 'riftQAt'].filter(k => k in HS.told), gf: HS.told.gf, goal: g && g.t + ' ' + (g.wait || ''), gear: [HS.gear.r, HS.gear.ch], embers: (HS.heir.embers | 0) - E0, news: HS.news.map(n => n[1]), log: TOWN.log.map(e => e.text).filter(s => /rift|cleared|cub|piglet|young one|its heart/.test(s)) };
      const d2 = JSON.parse(JSON.stringify(hearthSave())); hearthLoad(d2); hearthBegin(false); for (let i = 0; i < 30; i++) tick(); out.again = (HS.heir.embers | 0) - E0; out.saved = Object.keys(d2.endg).sort(); out.oops = OOPS.n - oops; return out; })()""")
    print('    a town from before:', json.dumps(r), flush=True)
    t.check('a town with a rift open, a cairn and a young one waiting opens with nothing of them left', r['told'] == [] and 'rift' not in r['endg'] and 'cairns' not in r['endg'] and r['saved'] == ['moon', 'moonDay', 'moons'] and r['gear'] == [0, {}] and r['oops'] == 0, r)
    t.check('its task goes on from the kennel', r['gf'] != 'young' and 'YOUNG ONE' not in (r['goal'] or ''), [r['gf'], r['goal']])
    t.check('the news and the chronicle leave out what was said of a rift or of a young one to be fetched, and keep the rest', not any('rift' in s for s in r['news']) and any('wolf den' in s for s in r['news']) and r['log'] == ['The wolf den is cleared.'], [r['news'], r['log']])
    t.check('what its deepest rift was worth to the ember is banked, once', r['embers'] == 3 and r['again'] == 3, [r['embers'], r['again']])
    # every word of the pages that spoke of them
    w = t.js("""(() => { const out = new Set(), seen = f => { const d = drawText, s = textS, o = textO, put = q => out.add(String(q)); drawText = function (c, q) { put(q); return d.apply(this, arguments); }; textS = function (c, q) { put(q); return s.apply(this, arguments); }; textO = function (c, q) { put(q); return o.apply(this, arguments); }; try { f(); } finally { drawText = d; textS = s; textO = o; } };
      TOWN.ask = null; TOWN.report = null; for (const [a, b] of [['quests', 'now'], ['quests', 'log'], ['town', 'legacy']]) seen(() => { closeUI(); hLedger(a, b); render(1); render(1); });
      closeUI(); UI.open = 'wartable'; for (const k of ['map', 'table']) seen(() => { HWT.tab = k; HWT.sel = null; render(1); render(1); }); closeUI(); return [out.size, [...out].filter(s => /\\brifts?\\b|\\bcubs?\\b|young one/i.test(s))]; })()""")
    t.check('and on no page is there a word of a rift or a young one: QUESTS, the chronicle, LEGACY, the map, the war table', w[0] > 40 and w[1] == [], w)

t.done()
