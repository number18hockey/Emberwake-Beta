# Together, the walls and the map (16-hearth/98-together.js, 99-abroad.js, 32-fog.js): a friend's game has the gates, the
# posterns and the paths as the host's has them, and a friend's own map fills in by what is done for them out in the country.
#   gate   the posterns shut while a raid is on and open after it, in both games, whatever is cut or built meanwhile; a gate
#          broken through lies in pieces on a friend's page too, and stands again when it is mended, for one who came in
#          while it lay broken as well
#   map    the squad a friend leads opens the ground it walks on the friend's own map; a party the friend sends to forage in a
#          land only they have walked is sent; a traveler they free tells them of a place that is new to them, whatever the
#          host has seen; the lands seen from a height have their names; and when a party takes a stronghold, the ground
#          about the waystone it lights is on everybody's map
#   land   the path to a door is laid as soon as the building stands, in both games; a friend alone at a spring sees the
#          hawk they are offered; a cart on the road from an outpost goes on in the friend's game as in the host's, and the
#          friend's game does not read the whole town in again for it
# Two pages joined by a wire worked by hand (helpers/wire.py).
#
# In parts, all of them by default: python3 tests/hearth/together10.py gate map land
import sys, json
import os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from wire import Wire

ALL = ['gate', 'map', 'land']
PARTS = [a for a in sys.argv[1:] if a in ALL] or ALL
bad = errs = 0


def over(w):
    global bad, errs
    for e in w.errs[:12]:
        print('   ' + e[:600])
    bad += w.bad
    errs += len(w.errs)
    w.close()


# nothing hostile about, nobody new on the road, no tree down of itself
CALM = "for (const u of HU.list) if (u.team !== 0) u.gone = true; HSITE.ambT = HU.t + 1e6; HBESTS.t = HU.t + 1e6; HWAY.beat = HU.t; HBOLE.airT = HBOLE.wildT = 1e15; if (HS) { HS.nextRaid = 1e12; HS.come = 1e12; } 0"
# the host's town before anyone comes in: a palisade with both its gates whole, a yard for beasts, stores for what is done here
SETUP = """(() => { for (const s of ['w', 'e']) HS.gate[s] = Object.assign(HS.gate[s], { lv: 1, hp: HGATE[1].hp, up: 0, down: 0 });
  Object.assign(HS.stock, { wood: 900, stone: 900, food: 900, iron: 90, ember: 90 }); if (!Object.values(HS.lots).some(L => L.k === 'kennel' && L.lv > 0)) { HS.lots['-1s'] = { k: 'kennel', lv: 2, up: 0, b: 0, seed: 7, acc: 0 }; delete HS.ruins['-1s']; }
  HVIL.fest = 0; HS.come = 1e12; hDirty(); TOWN.bkey = ''; return 1; })()"""


def begin():
    w = Wire(setup=SETUP)
    for p in (w.host, w.guest):
        p.evaluate(CALM)
    w.town(); w.run(60)
    if w.guest.evaluate("COOP.permission") != 'partner':
        w.host.evaluate("() => { for (const P of COOP.peers.values()) { P.permission = 'partner'; sendTo(P, { t: 'permission', permission: 'partner' }); } }"); w.pump(); w.run(12)
    return w, w.host, w.guest


def put(page, x, y):
    page.evaluate("([x, y]) => { UI.open = null; const u = HU.cmd; u.x = u.px = x; u.y = u.py = y; u.mx = null; u.path = null; TOWN.snap = 1; hNearScan(); }", [x, y])


# ---------------------------------------------------------------- gate
if 'gate' in PARTS:
    w, h, g = begin()
    POSTS = "() => { const b = HWALL.posts.find(b => b.y0 > 184) || HWALL.posts[0]; return { raid: hRaidOn(), n: HWALL.posts.length, shut: HWALL.posts.filter(b => b.shut).length, way: b ? !hFree(b.px, (b.y0 + b.y1) / 2, HU.cmd.r, 0) : null }; }"
    # (the host's town goes up a tier or two in its first ticks, and its walls move out: until both have the same)
    LINE = "() => HWALL.line.key + ' ' + HWALL.posts.map(b => Math.round(b.px) + ',' + Math.round(b.y0)).join(' ')"
    for i in range(40):
        a = [p.evaluate(LINE) for p in (h, g)]
        if a[0] == a[1]: break
        w.run(10)
    print('    the same walls after', i * 10, 'ticks', a if a[0] != a[1] else '', flush=True)
    a = [p.evaluate(POSTS) for p in (h, g)]
    w.check('at peace the posterns are open in both games, and can be walked through', all(q['n'] > 0 and q['shut'] == 0 and q['way'] for q in a) and a[0]['n'] == a[1]['n'], a)
    # (a raid is on: its people stand far out along the road and do nothing)
    h.evaluate("""() => { const R = hRaidStart('raid', 0, 6); for (const q of R.groups) q.wait = 1e6; hRaidHorn(R); G.banner = null; for (const q of R.groups) { q.wait = 0; hRaidOut(R, q); }
      for (const u of HU.list) if (u.team !== 0) { u.x += 900 * Math.sign(u.x - hMid()); u.px = u.x; u.stun = 0; u.st = 'stun'; u.stT = 1e6; } return 1; }""")
    w.run(60)
    b = [p.evaluate(POSTS) for p in (h, g)]
    w.check('while a raid is on they are shut in both', all(q['raid'] and q['shut'] == q['n'] and not q['way'] for q in b), b)
    # (a tree is felled meanwhile: a friend's game reads its ground and its walls again)
    h.evaluate("() => { const o = HC.k.findIndex((k, i) => k === HK.wood && i > HC.k.length / 3); hCutTile(o, false); hDirty(); return o; }"); w.run(150)
    c = [p.evaluate(POSTS) for p in (h, g)]
    w.check('and stay so when a tree is felled meanwhile', all(q['raid'] and q['shut'] == q['n'] for q in c), c)
    # (the west gate is broken in by one of them)
    GATE = "() => { const q = HS.gate.w, b = HC.gates && HC.gates[1]; return { down: q.down | 0, hp: Math.round(q.hp), lv: q.lv, open: !!(b && b.open) }; }"
    h.evaluate("() => { const u = HU.list.find(u => u.team !== 0 && u.raid); hGateHurt(-1, 1e6, u); return 1; }"); w.run(120)
    d = [p.evaluate(GATE) for p in (h, g)]
    put(g, h.evaluate("hGateX(-1)") + 60, 200); w.run(20)
    w.shot(g, 'together10_gate_down.png')
    w.check('the west gate broken in: it lies in pieces in both games, and can be walked through', all(q['down'] == 1 and q['open'] and q['hp'] == 0 for q in d), d)
    w.run(200)
    d = [p.evaluate(GATE) for p in (h, g)]
    w.check('and goes on lying there', all(q['down'] == 1 and q['open'] for q in d), d)
    # (the raid is over; another friend comes in while the gate lies broken; then it is mended, the host's own mending hurried on)
    h.evaluate("() => { for (const u of HU.list) if (u.team !== 0) u.gone = true; HS.raid = null; HS.gate.w.hitT = HU.t + 1e6; hDirty(); return 1; }"); w.run(120)
    e = [p.evaluate(POSTS) for p in (h, g)]
    w.check('the raid over, the posterns are open again in both', all(not q['raid'] and q['shut'] == 0 and q['way'] for q in e), e)
    w.cut('g1'); w.add('g2', 'GUESTC'); g2 = w.guest; w.run(60)
    f = [p.evaluate(GATE) for p in (h, g2)]
    w.check('one who comes in while the gate lies broken finds it so', all(q['down'] == 1 and q['open'] for q in f), f)
    h.evaluate("() => { HS.gate.w.hitT = -1e6; let n = 0; while (hGateMendStep('w') && n++ < 5000); return n; }"); w.run(400)
    f = [p.evaluate(GATE) for p in (h, g2)]
    w.check('and sees it stand again when it is mended, whole and shut', all(q['down'] == 0 and q['hp'] == q0['hp'] and q['hp'] > 0 for q, q0 in zip(f, [f[0], f[0]])) and f[0]['open'] == f[1]['open'], f)
    over(w)

# ---------------------------------------------------------------- map
if 'map' in PARTS:
    w, h, g = begin()
    SEES = "([x, y]) => hFogSeen(x, y)"
    # (squad II is the friend's to lead: it stands out in the country, far from either of them, where neither has been; and one of
    # it is at home, out of bed too late to go. The ground half-way to them is nobody's to have seen)
    h.evaluate("() => { HS.sq[1].ld = hCoPeers()[0].mk; return 1; }"); w.town(); w.run(20)
    at = g.evaluate("() => { for (let i = 0; i < 400; i++) { const r = 1700 + (i % 9) * 120, x = Math.round(hMid() + Math.cos(i) * r), y = Math.round(184 + Math.sin(i) * r); if (hInCountry(x, y, 200) && !hFree(x, y, 6, 0) && !hFogSeen(x, y) && !hFogSeen((x + hMid()) / 2, (y + HPLAN.walk) / 2)) return [x, y]; } return null; }")
    half = h.evaluate("([x, y]) => [(x + hMid()) / 2, (y + HPLAN.walk) / 2]", at)
    was = [p.evaluate(SEES, at) for p in (h, g)]
    h.evaluate("""([x, y]) => { const q = HARMY.q[1], S = HS.sq[1]; q.ord = S.o = 'hold'; q.ax = S.x = x; q.ay = S.y = y; q.goal = null; let n = 0, l = null; for (const o of HS.army) if (o.sq === 1 && o.u) { o.u.x = o.u.px = x + n * 10; o.u.y = o.u.py = y; o.u.hp = o.u.maxhp; n++; l = o.u; } if (n > 1) { l.x = l.px = hMid(); l.y = l.py = HPLAN.walk; l.wait = 1; } q.cx = x; q.cy = y; return n; }""", at)
    w.run(200)
    a = [p.evaluate(SEES, at) for p in (h, g)]
    w.check('a friend\'s squad out in the country opens the ground it stands on, on the friend\'s own map as on the host\'s', was == [False, False] and a == [True, True], [at, was, a])
    a = [p.evaluate(SEES, half) for p in (h, g)] + [h.evaluate("() => HARMY.q[1].units.map(u => u.wait | 0)")]
    w.check('and not the ground half-way to the one of them who waits at home', a[:2] == [False, False] and 1 in a[2] and 0 in a[2], [half, a])
    # (two of the town's soldiers fall, one a little over a second after the other. What the stores hold is told now and then, but
    # each of these at once: the stones by the healer's are the same in every game)
    f0 = h.evaluate("HS.fallen.length"); fell = []
    for i in range(2):
        n = h.evaluate("() => { const a = HS.army.find(a => a.u && hAlive(a.u)); if (!a) return null; hFell(a.u, null); return a.n; }"); w.run(80)
        fell.append([n, g.evaluate("n => [HS.fallen.some(f => f[0] === n), HS.army.some(a => a.n === n)]", n)])
    w.check('two soldiers who fall one soon after the other: the friend\'s game has each of them among the fallen at once, and off the roll', all(q[0] and q[1] == [True, False] for q in fell) and g.evaluate("HS.fallen.length") == f0 + 2, [f0, fell])
    # (a land that only the friend has walked)
    R = g.evaluate("() => { const R = HC.regs.find(r => r.ring === 1 && !HS.seen[r.id]); HS.seen[R.id] = 1; return R.id; }")
    host0 = h.evaluate("r => !!HS.seen[r]", R)
    sent = g.evaluate("r => hPartySend('forage', -1, r, 4)", R); w.run(80)
    b = [p.evaluate("r => HS.missions.filter(M => M.k === 'forage' && M.reg === r).length", R) for p in (h, g)]
    no = g.evaluate("() => TOWN.log.some(e => /could not do that/.test(e.text))")
    w.check('a party the friend sends to forage in a land only they have walked is out, in both games', not host0 and bool(sent) and b == [1, 1] and not no, [R, host0, sent, b, no])
    # (the host has seen all there is; the friend frees a traveler on the road)
    h.evaluate("() => { hFogReveal(HC.x0 + HC.W / 2, HC.y0 + HC.H / 2, 1e6); for (const q of HC.regs) HS.seen[q.id] = 1; return 1; }")
    DARK = "() => HC.sites.filter(s => !hFogSeen(s.x, s.y) && !hFogSeen(...hSiteMid(s))).length"
    d0 = g.evaluate(DARK)
    k = h.evaluate("() => { const p = HC.way.spots.find(p => p.k === 'traveler') || HC.way.spots[0]; hCoAs(hCoPeers()[0], () => hWayFree(p), 'do'); return p.k; }"); w.run(30)
    d1 = g.evaluate(DARK); said = g.evaluate("() => TOWN.log.filter(e => /^They tell you of|nothing out here you do not know/.test(e.text)).map(e => e.text)")
    w.check('a traveler the friend frees tells them of a place that is new to them, though the host has seen every one', d0 > 1 and 1 <= d0 - d1 and len(said) == 1 and said[0].startswith('They tell you of '), [k, d0, d1, said])
    # (a height: the ground seen from it is told, and the lands that lie in it have their names. The host had them already)
    q = g.evaluate("() => { const L = HC.regs.filter(r => !HS.seen[r.id]); if (!L.length) return null; const r = L[0]; return [Math.round(r.cx) + 300, Math.round(r.cy) + 200, L.filter(o => Math.hypot(o.cx - r.cx - 300, o.cy - r.cy - 200) < 1080).map(o => o.id)]; }")
    h.evaluate("([x, y]) => { hCoAs(hCoPeers()[0], () => hFogReveal(x, y, 1100), 'do'); return 1; }", q[:2]); w.run(20)
    names = g.evaluate("L => L.map(i => !!HS.seen[i])", q[2])
    w.check('the lands a friend sees from a height have their names on the friend\'s map, though the host knew them already', len(names) > 0 and all(names) and g.evaluate(SEES, q[:2]), [q, names])
    q = g.evaluate("() => { const r = HC.regs.find(r => !HS.seen[r.id] && !r.home); return r ? [Math.round(r.cx), Math.round(r.cy), r.id] : null; }")
    h.evaluate("([x, y]) => { hCoAs(hCoPeers()[0], () => hFogReveal(x, y, 520), 'do'); return 1; }", q[:2]); w.run(20)
    w.check('and so has the land about a signpost, which shows no more than what lies about it', g.evaluate("r => !!HS.seen[r]", q[2]) and g.evaluate(SEES, q[:2]), q)
    # (a stronghold taken by a party of the town, the friend at home)
    f = h.evaluate("() => { for (const s of HC.sites) { const st = hCastleOf(s) && s.kind === 'camp' && HC.way.stones.find(q => q.reg === s.reg && !HS.way.lit[q.reg]); if (st) return [s.id, st.x, st.y, s.reg]; } return null; }")
    s0 = g.evaluate("([x, y]) => { const F = HFOG, C = HC; F.bits[Math.floor((y - C.y0) / F.cell) * F.cw + Math.floor((x - C.x0) / F.cell)] = 0; return hFogSeen(x, y); }", f[1:3])   # (black there on the friend's map, wherever they have been by now)
    h.evaluate("id => { const s = HC.sites[id]; hConquer(s, hCastleOf(s)); return 1; }", f[0]); w.run(60)
    e = [[p.evaluate("r => !!HS.way.lit[r]", f[3]), p.evaluate(SEES, f[1:3])] for p in (h, g)]
    w.check('a party takes a stronghold: the waystone it lights stands on open ground on both maps, not in the black', not s0 and e == [[True, True], [True, True]], [f, s0, e])
    over(w)

# ---------------------------------------------------------------- land
if 'land' in PARTS:
    w, h, g = begin()
    DOORS = "() => { const C = HC; let n = 0; for (let o = 0; o < C.tk.length; o++) if (C.tk[o] === 2 && C.tk0[o] !== 2) n++; return [C.doorN, n]; }"
    a = [p.evaluate(DOORS) for p in (h, g)]
    # (four camps laid out a way off the road, their ground cleared at once, and then finished by the game's own hand. Which of
    #  their doors a path can be laid to is the country's: what the game lays when it is made to look again is what is right)
    B = h.evaluate("""() => { const A = hClaim(), c = BALANCE_CONFIG.build.cell, L = [], out = []; for (let y = A.cy - A.ry; y <= A.cy + A.ry; y += c) for (let x = A.cx - A.rx; x <= A.cx + A.rx; x += c) if (Math.abs(y - A.cy) > 96 && Math.abs(y - A.cy) < 200) L.push([Math.abs(Math.abs(y - A.cy) - 140), x, y]); L.sort((p, q) => p[0] - q[0]);
      for (const [, X, Y] of L) { if (out.length > 3) break; const [x, y] = hGridAt('lumber', X, Y, 7, 1); if (hFreeWhy('lumber', x, y, { seed: 7 })) continue; const k = hBuildAt('lumber', x, y, 7); if (k) out.push(k); }
      HS.fell.length = 0; HFREE.fell.clear(); hFellWaitSet(); hDirty(); return out; }""")
    w.run(60)
    b = [p.evaluate(DOORS) for p in (h, g)]
    h.evaluate("L => { for (const k of L) if (HS.lots[k] && HS.lots[k].up) hBuilt(k); return 1; }", B); w.run(160)
    c = [p.evaluate(DOORS) for p in (h, g)]
    up = [p.evaluate("L => L.map(k => HS.lots[k] ? HS.lots[k].lv : -1)", B) for p in (h, g)]
    for p in (h, g): p.evaluate("() => { TOWN.bkey = ''; return 1; }")
    w.run(40)
    d = [p.evaluate(DOORS) for p in (h, g)]
    w.check('four camps off the road: no path to their doors while they go up, and the paths are there as soon as they stand, the same in both games', len(B) == 4 and up == [[1] * 4] * 2 and b[0][0] == a[0][0] and c[0][0] > a[0][0] and c[0][1] > a[0][1] and c == d and c[1] == c[0], [B, a, b, c, d, up])
    # (a friend alone at a spring, the host at home)
    s = h.evaluate("() => { const s = HC.sites.filter(s => s.kind === 'grove' && hHawkAt(s)).sort((a, b) => Math.hypot(a.x - hMid(), a.y - 184) - Math.hypot(b.x - hMid(), b.y - 184))[0]; if (!s) return null; const p = hSiteParts(s).spot; return [Math.round(p[0]) + 14, Math.round(p[1]) + 12, Math.round(Math.hypot(s.x - HU.cmd.x, s.y - HU.cmd.y))]; }")
    put(g, s[0], s[1]); w.run(120)
    HAWK = "([x, y]) => HU.list.filter(u => !u.gone && u.look && /hawk/.test(u.look.key || u.look.beast || u.name || '') && Math.hypot(u.x - x, u.y - y) < 300).length"
    n = g.evaluate(HAWK, s[:2]); lab = g.evaluate("() => { hNearScan(); return HWD.near ? HWD.near.label : ''; }")
    w.shot(g, 'together10_hawk.png')
    w.check('a friend alone at a spring, the host %d px off: the hawk they are offered circles over it' % s[2], s[2] > 560 and n == 1 and 'hawk' in lab, [s, n, lab])
    # (an outpost far out, and its cart on the road. How often the friend's game reads the town in is counted as long without one, before)
    g.evaluate("() => { window.__in = 0; const f0 = hCoTownApply; hCoTownApply = function () { window.__in++; return f0.apply(this, arguments); }; return 1; }")
    w.run(300); quiet = g.evaluate("__in")
    far = h.evaluate("""() => { const s = HC.way.stones.slice().sort((a, b) => Math.hypot(b.x - hMid(), b.y - 184) - Math.hypot(a.x - hMid(), a.y - 184))[0]; HS.way.lit[s.reg] = 1; HS.post.list = [{ s: s.id, reg: s.reg, x: s.x + 46, y: s.y + 18, d: 0 }]; HS.post.carts = [{ i: 0, t: 40, g: { wood: 4 }, f: '' }]; TOWN.bkey = ''; G.dirty = true; return s.id; }""")
    CART = "() => { const q = HS.post.carts[0], p = q && HS.post.list[q.i], at = q && hCartPos(p, q); return q ? [q.t, at ? Math.round(at[0]) : null, at ? Math.round(at[1]) : null] : null; }"
    w.town(); w.run(60); a = [p.evaluate(CART) for p in (h, g)]; g.evaluate("window.__in = 0"); w.run(300); b = [p.evaluate(CART) for p in (h, g)]; busy = g.evaluate("__in")
    ok = all(a) and all(b) and all(q[1] is not None for q in b)
    w.check("a cart on the road from an outpost goes on in the friend's game as in the host's", ok and abs(a[0][0] - a[1][0]) <= 45 and abs(b[0][0] - b[1][0]) <= 45 and b[1][0] - a[1][0] >= 250 and abs(b[0][1] - b[1][1]) + abs(b[0][2] - b[1][2]) <= 60, [far, a, b])
    w.check("and the friend's game does not read the whole town in again and again for it", busy <= quiet + 1, [quiet, busy])
    over(w)

print('errors on the page: %d   checks that failed: %d' % (errs, bad))
sys.exit(1 if errs or bad else 0)
