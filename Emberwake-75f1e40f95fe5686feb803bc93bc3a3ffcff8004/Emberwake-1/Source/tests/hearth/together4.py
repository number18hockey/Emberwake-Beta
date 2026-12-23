# Together, out in the country (16-hearth/98-together.js, 99-abroad.js): what a friend does out there is done once, in the
# one true town, and what comes of it is theirs. Two pages joined by a wire worked by hand (helpers/wire.py), QUEST
# POPUPS off, as the game comes.
#
# In parts, all of them by default: python3 tests/hearth/together4.py places wild road gates rift town
import json, sys
import os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from wire import Wire

PARTS = sys.argv[1:] or ['places', 'wild', 'road', 'gates', 'rift', 'town']
bad = errs = 0


def over(w):
    global bad, errs
    for e in w.errs[:12]:
        print('   ' + e[:600])
    bad += w.bad
    errs += len(w.errs)
    w.close()


# a page's warden put somewhere, both games told, and what E would do there
def stand(w, page, x, y, n=30, calm=False):
    page.evaluate("([x, y]) => { UI.open = null; const u = HU.cmd; u.x = u.px = x; u.y = u.py = y; u.mx = null; u.path = null; TOWN.snap = 1; hNearScan(); return 1; }", [x, y])
    w.run(n)
    if calm:   # (whatever wild thing woke as they came is sent off, so that nothing but the place itself is tried)
        w.host.evaluate(CALM)
        w.run(5, 5)
    return page.evaluate("() => { hNearScan(); const N = HWD.near; return N ? N.label : ''; }")


# E held down for so many ticks, on that page, while the world goes on for everyone; then let go, and the word brought back
def hold(w, page, n, after=30):
    page.evaluate("() => { keys[HKEY.use] = true; pressed[HKEY.use] = true; }")
    w.run(n)
    page.evaluate("() => { keys[HKEY.use] = false; pressed[HKEY.use] = false; }")
    w.run(after)


PACK = "Object.fromEntries(HRES.filter(r => HS.pack[r]).map(r => [r, HS.pack[r]]))"
STOCK = "Object.fromEntries(HRES.map(r => [r, r1(HS.stock[r])]))"
# nobody hostile about, so that nothing but the thing itself is tried
CALM = "for (const u of HU.list) if (u.team !== 0) u.gone = true; HSITE.ambT = HU.t + 1e6; HBESTS.t = HU.t + 1e6; HWAY.beat = HU.t; 0"
# a friend whom no blow reaches: in half of all worlds somebody who fights lives in sight of the first wagon, and now and
# then of the first mine or barrow. One blow breaks a held E off, as it should, and that is not what is tried here
SAFE = "HU.cmd.inv = 1e9; 0"
# nobody in the town who brings in goods or eats them, so that the store moves only by what is tried
STILL = "HS.folk.length = 0; HS.come = 1e9; HS.army.length = 0; HS.queue = []; hDirty(); 0"

if 'places' in PARTS:
    w = Wire(setup=STILL)
    h, g = w.host, w.guest
    h.evaluate(CALM)
    g.evaluate(SAFE)

    # ---- what a cleared camp kept
    site = h.evaluate("""(() => { const s = HC.sites.find(s => s.kind === 'camp' && !hCastleOf(s)) || HC.sites.find(s => (s.kind === 'ruin' || s.kind === 'barrow') && !hCastleOf(s)), L = hLandOf(s);
      L.c = max(.01, r2(worldDays())); L.n = 0; L.left = hPackBlank(); L.left.wood = 7; L.left.iron = 4; hDirty(); const sp = hSiteParts(s).spot; return { id: s.id, x: sp[0], y: sp[1] + 8, reg: s.reg }; })()""")
    w.town()
    lab = stand(w, g, site['x'], site['y'], calm=True)
    s0, p0 = h.evaluate(STOCK), g.evaluate(PACK)
    hold(w, g, 62)
    p1 = g.evaluate(PACK)
    w.check("a friend takes what a cleared camp kept: it is in their pack, once", p1.get('wood', 0) - p0.get('wood', 0) == 7 and p1.get('iron', 0) - p0.get('iron', 0) == 4, [lab, p0, p1])
    left = [q.evaluate("id => { const L = HS.land[id]; return L && L.left ? JSON.stringify(L.left) : null; }", site['id']) for q in (h, g)]
    w.check("... and it is gone from the place in both games", left == [None, None], left)
    lab = stand(w, g, site['x'], site['y'], calm=True)
    hold(w, g, 62)
    p2 = g.evaluate(PACK)
    w.check("... and cannot be taken a second time", p2 == p1, [lab, p2])
    w.run(180, 20)   # (a deed won out there pays into the store first)
    s0 = h.evaluate(STOCK)
    g.evaluate("(() => { const u = HU.cmd; u.x = u.px = hMid(); u.y = u.py = HPLAN.fire + 20; HWD.bankT = -9999; })()")
    w.run(60)
    s1 = h.evaluate(STOCK)
    w.check("... and carried home, it is in the store once", s1['wood'] - s0['wood'] == 7 and s1['iron'] - s0['iron'] == 4 and g.evaluate("hPackN()") == 0, [s0, s1])

    # ---- a mine claimed, a spring drunk from
    mine = h.evaluate("(() => { const s = HC.sites.find(s => s.kind === 'mine'); if (!s) return null; const L = hLandOf(s); L.c = max(.01, r2(worldDays())); L.n = 0; L.left = null; hDirty(); const sp = hSiteParts(s).spot; return { id: s.id, x: sp[0], y: sp[1] + 6 }; })()")
    if mine:
        w.town()
        lab = stand(w, g, mine['x'], mine['y'], calm=True)
        hold(w, g, 80)
        own = [q.evaluate("id => !!(HS.land[id] || {}).own", mine['id']) for q in (h, g)]
        w.check("a mine a friend claims is the town's, in both games", own == [True, True], [lab, own])
        w.town()
        w.check("... and stays so", g.evaluate("id => !!(HS.land[id] || {}).own", mine['id']))
    spring = h.evaluate("(() => { const s = HC.sites.find(s => s.kind === 'grove'); if (!s) return null; const sp = hSiteParts(s).spot; return { id: s.id, x: sp[0], y: sp[1] + 6 }; })()")
    if spring:
        h.evaluate("HU.cmd.hp = 40; HU.cmd.hurtT = HU.t + 1e6; 0")
        stand(w, g, spring['x'], spring['y'], calm=True)
        g.evaluate("HU.cmd.hp = 30; HU.cmd.hurtT = HU.t; 0")
        hold(w, g, 48)
        got = g.evaluate("[HU.cmd.hp, HU.cmd.maxhp]")
        day = h.evaluate("id => [(HS.land[id] || {}).d | 0, hTownDay()]", spring['id'])
        w.check("a spring mends the friend who drinks from it, and not the host far off", got[0] == got[1] and h.evaluate("HU.cmd.hp") <= 41, [got, h.evaluate("HU.cmd.hp")])
        w.check("... and has been drunk from today in both games", day[0] == day[1] and stand(w, g, spring['x'], spring['y'], calm=True) != 'drink at the spring', day)
        h.evaluate("HU.cmd.hurtT = 0; HU.cmd.hp = HU.cmd.maxhp; 0")

    # ---- the last of it taken by the host a moment before
    h.evaluate("id => { const L = HS.land[id]; L.left = hPackBlank(); L.left.wood = 5; hDirty(); }", site['id'])
    w.town()
    lab = stand(w, g, site['x'], site['y'], calm=True)
    p0 = g.evaluate(PACK)
    g.evaluate("() => { keys[HKEY.use] = true; pressed[HKEY.use] = true; }")
    w.run(40)
    h.evaluate("id => { HS.land[id].left = null; }", site['id'])
    w.run(24)
    g.evaluate("() => { keys[HKEY.use] = false; pressed[HKEY.use] = false; }")
    w.run(30)
    w.check("what the host took a moment before is not given a second time", bool(lab) and g.evaluate(PACK) == p0, [lab, p0, g.evaluate(PACK)])

    # ---- the seasons
    h.evaluate("G.days = 13.4; 0")
    w.run(60)
    w.check("the year is the same year in both games", abs(h.evaluate("G.days") - g.evaluate("G.days")) < .05 and h.evaluate("SEASON().n") == g.evaluate("SEASON().n"), [h.evaluate("[G.days, SEASON().n]"), g.evaluate("[G.days, SEASON().n]")])
    nd = g.evaluate("""(() => { const u = HU.cmd, n = HC.nodes.filter(n => !n.cz && n.k === 'log' && hNodeLeft(n) > 0).sort((a, b) => hypot(a.x - hMid(), a.y - 184) - hypot(b.x - hMid(), b.y - 184))[0]; return n ? [n.id, n.x, n.y] : null; })()""")
    if nd:
        stand(w, g, nd[1], nd[2] + 8)
        for _ in range(8):
            if g.evaluate("id => hNodeLeft(HC.nodes.find(n => n.id === id)) <= 0", nd[0]):
                break
            hold(w, g, 130, after=2)
        w.run(60)
        left = [q.evaluate("id => hNodeLeft(HC.nodes.find(n => n.id === id))", nd[0]) for q in (h, g)]
        w.check("a log a friend has cut up stays cut up, in both games", left[0] <= 0 and left[1] <= 0, left)
    # ---- what hands learn is counted for the town, whoever's they are (98-craft.js)
    did = h.evaluate("HS.craft.did.stone | 0")
    g.evaluate("hCraftDid('stone', 3)")
    w.run(60)
    now = h.evaluate("HS.craft.did.stone | 0")
    w.check("stone a friend breaks counts toward what the town learns by it, once", now == did + 3, [did, now])
    over(w)

if 'wild' in PARTS:
    w = Wire()
    h, g = w.host, w.guest
    h.evaluate(CALM)
    g.evaluate(SAFE)
    g.evaluate("HU.cmd.maxhp = 100; 0")
    # ---- a wild place: found by a friend, searched by a friend
    p = h.evaluate("(() => { const p = (HC.wild || []).find(p => p.k === 'camp') || (HC.wild || []).find(p => p.k === 'cache'); if (!p) return null; const Q = hWildParts(p); return { id: p.id, k: p.k, x: Q.spot[0], y: Q.spot[1] + 6 }; })()")
    if p:
        lab = stand(w, g, p['x'], p['y'], 60)
        st = [q.evaluate("id => HS.witch.wild[id] | 0", p['id']) for q in (h, g)]
        w.check("a wild place a friend walks up to is found, in both games", st == [1, 1], [p, st, lab])
        lab = stand(w, g, p['x'], p['y'], 20)
        hold(w, g, 60)
        st = [q.evaluate("id => HS.witch.wild[id] | 0", p['id']) for q in (h, g)]
        pk = g.evaluate(PACK)
        w.check("... and what they find in it is in their pack, once, and the place is done in both games", st == [2, 2] and sum(pk.values()) > 0 and h.evaluate("hPackN()") == 0, [lab, st, pk])
        w.town()
        bag = [q.evaluate("JSON.stringify(HS.witch.bag)") for q in (h, g)]
        w.check("... and what goes into the satchel is the same in both", json.loads(bag[0]) == json.loads(bag[1]) and st[1] == 2, bag)   # (in whatever order it is written down)
    # ---- the keepers of a place are the one town's
    k = h.evaluate("(() => { const p = (HC.wild || []).find(p => HWILD_KEEP[p.k] && p.k !== 'lair'); if (!p) return null; const sp = hWildParts(p).spot; return { id: p.id, k: p.k, x: p.x, y: p.y + p.r + 260 }; })()")
    if k:
        spot = h.evaluate("k => { for (let i = 0; i < 60; i++) { const a = i * 2.4, d = 300 + i * 5, x = k.x + cos(a) * d, y = k.y + sin(a) * d * .8; if (hInCountry(x, y, 60) && !hFree(x, y, 8, 0)) return [x, y]; } return [k.x, k.y]; }", k)
        stand(w, g, spot[0], spot[1], 90)
        mineonly = g.evaluate("HU.list.filter(u => !u.pup && u !== HU.cmd && !u.gone).map(u => u.name || u.kind)")
        n = h.evaluate("id => { const V = HWILD.live[id]; return V ? V.units.filter(u => !u.dead && !u.gone).length : 0; }", k['id'])
        w.check("the keepers of a place a friend comes near are out in the host's game", n > 0, [k, n])
        w.check("... and a friend's game has nobody in it that the host's has not", mineonly == [], mineonly)
        ids = h.evaluate("id => HWILD.live[id] ? HWILD.live[id].units.map(u => u.id) : []", k['id'])
        seen = g.evaluate("ids => ids.filter(i => HCO.pups.has(i)).length", ids)
        w.check("... and the friend sees them all", n > 0 and seen == n, [seen, n])
    # ---- the beasts that rise round a warden rise once, in the one game
    g.evaluate("HBESTS.t = 0; hCmdGear(); HU.cmd.maxhp = HU.cmd.hp = 90000; HU.cmd.inv = 1e9; 0")   # (nothing out there brings them down)
    h.evaluate("G.clock = .9; 0")
    w.run(400, 20)
    mineonly = g.evaluate("HU.list.filter(u => !u.pup && u !== HU.cmd && !u.gone).map(u => u.name || u.kind)")
    w.check("a night out there raises nothing in a friend's game alone", mineonly == [], mineonly)
    # ---- a kill of a friend's: what it leaves is found once, however far off the host is
    h.evaluate("G.clock = .3; 0")
    for off, say in ((1e9, 'far from the host'), (150, 'with the host near by')):
        h.evaluate(CALM)
        w.run(20)
        r = h.evaluate("""off => { const P = hCoPeers()[0], cu = P.cu, k = Object.keys(HDROP).find(k => HBEST[k] && !HBOSS[k] && HREAG[HDROP[k][0][0]] && !hReagDead(HDROP[k][0][0])); if (!k) return null; HDROP[k] = [[HDROP[k][0][0], 1, 1]];
          if (off < 1e6) { const u = HU.cmd; u.x = u.px = cu.x - off; u.y = u.py = cu.y; }
          const L = []; hWildBand('wolf', 1, cu.x + 60, cu.y, 1, { noRun: 1 }, L); const u = L[0]; u.bk = k; u.pk = k; u.hp = 3; u.calm = 1; return { k, r: HDROP[k][0][0], id: u.id, n: HS.witch.bag[HDROP[k][0][0]] | 0, f: HS.craft.did.foe | 0, d: hypot(cu.x - HU.cmd.x, cu.y - HU.cmd.y) }; }""", off)
        if not r:
            continue
        w.run(30)
        g.evaluate("r => { HDROP[r.k] = [[r.r, 1, 1]]; const u = HCO.pups.get(r.id); if (u) { u.hp = u.hpSeen = 1; hHit(HU.cmd, u, 50, { kit: HKIT.sword }); } return !!u; }", r)   # (in the host's game it has mended a little since the friend's was told: a blow that kills there kills all the same)
        w.run(60)
        n = [q.evaluate("k => HS.witch.bag[k] | 0", r['r']) for q in (h, g)]
        w.check("what a friend's kill leaves goes into the satchel, once, " + say, n == [r['n'] + 1, r['n'] + 1] and (r['d'] > 420) == (off > 1e6), [r, n])
        w.check("... and it is counted among the town's deeds, once", h.evaluate("HS.craft.did.foe | 0") == r['f'] + 1, [r['f'], h.evaluate("HS.craft.did.foe | 0")])
    # (playing alone, what falls as you go down yourself is yours all the same. So it is here, with nobody else near enough to pick it up)
    h.evaluate("(() => { const u = HU.cmd; u.x = u.px = hMid(); u.y = u.py = 200; return 1; })()")
    g.evaluate("HU.cmd.inv = 0; hCmdFall(HU.cmd, null); 0"); w.run(20)
    r = h.evaluate("""(() => { const cu = hCoPeers()[0].cu, k = Object.keys(HDROP).find(k => HBEST[k] && !HBOSS[k] && HREAG[HDROP[k][0][0]] && !hReagDead(HDROP[k][0][0])); HDROP[k] = [[HDROP[k][0][0], 1, 1]];
      const L = []; hWildBand('wolf', 1, cu.x + 60, cu.y, 1, { noRun: 1 }, L); const u = L[0], n = HS.witch.bag[HDROP[k][0][0]] | 0; u.bk = k; u.pk = k; hHit(cu, u, 9999, { kit: HKIT.sword }); return { st: cu.st, k, r: HDROP[k][0][0], n, dead: u.dead, d: hypot(cu.x - HU.cmd.x, cu.y - HU.cmd.y) }; })()""")
    w.run(30)
    n = [q.evaluate("k => HS.witch.bag[k] | 0", r['r']) for q in (h, g)]
    w.check("what falls to a friend as they go down is not lost, with the host far off", r['st'] == 'down' and r['dead'] and r['d'] > 420 and n == [r['n'] + 1, r['n'] + 1], [r, n])
    over(w)

if 'road' in PARTS:
    w = Wire(setup=STILL)
    h, g = w.host, w.guest
    h.evaluate(CALM)
    g.evaluate(SAFE)
    # ---- a waystone lit by a friend, out of the friend's pack first
    s = h.evaluate("(() => { const s = hWayFirst(); return s ? { id: s.id, reg: s.reg, x: s.x, y: s.y + 16, cost: hWayCost(s) } : null; })()")
    if s:
        g.evaluate("c => { for (const r in c) HS.pack[r] = c[r]; }", s['cost'])
        st0 = h.evaluate(STOCK)
        lab = stand(w, g, s['x'], s['y'], 40)
        w.check("a waystone does not say foes are near when nobody has touched you yet", 'foes' not in lab, lab)
        hold(w, g, 200)
        lit = [q.evaluate("r => !!HS.way.lit[r]", s['reg']) for q in (h, g)]
        w.check("a waystone lit by a friend burns in both games", lit == [True, True], [lab, lit])
        w.check("... paid for out of the friend's own pack first", g.evaluate("hPackN()") == 0 and h.evaluate(STOCK)['wood'] >= st0['wood'], [g.evaluate(PACK), st0['wood'], h.evaluate(STOCK)['wood']])
    # ---- what lies by the road
    p = h.evaluate("""(() => { const p = HC.way.spots.find(p => ['wagon', 'herbs', 'vein'].includes(hWayKind(p)) && hWaySt(p) === 0); return p ? { id: p.id, k: hWayKind(p), x: p.x, y: p.y + 14 } : null; })()""")
    if p:
        g.evaluate("HS.pack = hPackBlank(); 0")
        lab = stand(w, g, p['x'], p['y'], 40)
        hold(w, g, 130)
        st = [q.evaluate("id => hWaySt(HC.way.spots[id])", p['id']) for q in (h, g)]
        w.check("what lies by the road is searched once: done in both games, the find in the friend's pack", st == [2, 2] and g.evaluate("hPackN()") > 0 and h.evaluate("hPackN()") == 0, [p, lab, st, g.evaluate(PACK)])
    # ---- an ambush sprung by a friend
    a = h.evaluate("""(() => { const p = HC.way.spots.find(p => hWaySt(p) === 0 && !hWaySafe(p.x, p.y)); if (!p) return null; p.kk = 'ambush'; p.kn = hWayRec(p)[2]; return { id: p.id, x: p.x, y: p.y + 30 }; })()""")
    if a:
        g.evaluate("a => { const p = HC.way.spots[a.id]; p.kk = 'ambush'; p.kn = hWayRec(p)[2]; HU.cmd.maxhp = HU.cmd.hp = 4000; }", a)
        stand(w, g, a['x'], a['y'], 60)
        live = h.evaluate("a => { const V = HWAY.live['s' + a.id]; return V ? V.units.filter(u => !u.dead).length : 0; }", a)
        own = g.evaluate("HU.list.filter(u => !u.pup && u !== HU.cmd && !u.gone).map(u => u.name || u.kind)")
        w.check("an ambush a friend walks into is sprung in the one game, and in it alone", live > 0 and own == [], [live, own])
        w.check("... and the friend's game knows the place is being fought over", g.evaluate("a => !!HWAY.live['s' + a.id]", a))
        g.evaluate("hCmdGear(); HU.cmd.hp = HU.cmd.maxhp; 0")
        h.evaluate(CALM)
    # ---- what the road's luck puts down for one is there for the other
    t = h.evaluate("(() => { const u = HU.cmd, R = HC.roads.find(q => q.pts.some(p => hypot(p[0] - hMid(), p[1] - 184) > 1700)), p = R.pts.find(p => hypot(p[0] - hMid(), p[1] - 184) > 1700); u.x = u.px = p[0]; u.y = u.py = p[1]; TOWN.vl = u.x - 200; TOWN.vt = u.y - 120; TOWN.vw = 400; TOWN.vh = 240; for (let i = 0; i < 16; i++) { const q = hWayLuck(u, i * .8, 560); if (q) return [q.id, q.k, q.x, q.y]; } return null; })()")
    w.run(60)
    if t:
        got = g.evaluate("id => { const p = HWAY.tmp.find(p => p.id === id); return p ? [p.id, p.k, p.x, p.y] : null; }", t[0])
        w.check("what the road's luck puts down for the host is there for a friend too", got == t, [t, got])
    over(w)

if 'gates' in PARTS:
    w = Wire()
    h, g = w.host, w.guest
    h.evaluate(CALM)
    c = h.evaluate("""(() => { const s = HC.sites.find(s => s.kind === 'camp' && hCastleOf(s)); if (!s) return null; const K = hCastleOf(s); hLandOf(s).g = 1; return { id: s.id, x: K.gate.x, y: K.yS + 14, loot: K.loot.map(p => [p.x, p.y, p.i, p.role]), fire: K.fire }; })()""")
    if c:
        stand(w, g, c['x'], c['y'], 60)
        h.evaluate("c => { const V = HSITE.live[c.id]; if (V) { for (const u of V.units) u.calm = 1; } for (const u of HU.list) if (u.team !== 0) { u.x = u.px = u.x; u.dm = 0; } }", c)
        g.evaluate("HU.cmd.maxhp = HU.cmd.hp = 9000; HU.cmd.stam = 100; 0")
        g0 = h.evaluate("c => hCastleGateHp(HC.sites[c.id], hCastleOf(HC.sites[c.id]))", c)
        g.evaluate("c => { const u = HU.cmd; u.x = u.px = c.x; u.y = u.py = c.y; }", c)
        for _ in range(12):
            g.evaluate("c => { const u = HU.cmd; u.x = u.px = c.x; u.y = u.py = c.y; u.st = 'idle'; u.cd = 0; hAttack(u, -PI / 2, null); }", c)
            w.run(24, 6)
        g1 = h.evaluate("c => hCastleGateHp(HC.sites[c.id], hCastleOf(HC.sites[c.id]))", c)
        w.check("a stronghold's gate a friend hacks at gives, in the one true town", g1 < g0 - .001, [g0, g1])
        h.evaluate("c => { const s = HC.sites[c.id], K = hCastleOf(s); HS.land[c.id].g = .0001; hCastleGateHurt(K.gb, 50, HU.cmd); }", c)
        w.run(60)
        op = [q.evaluate("c => { const K = hCastleOf(HC.sites[c.id]); return !!(K.gb && K.gb.open); }", c) for q in (h, g)]
        w.check("... and broken through, it is open to a friend too", op == [True, True], op)
        # what it keeps, and its banner
        h.evaluate("c => { for (const u of HU.list) if (u.team !== 0) u.gone = true; const V = HSITE.live[c.id]; if (V) { V.res = []; V.units = []; } const L = hLandOf(HC.sites[c.id]); L.c = max(.01, r2(worldDays())); L.n = 0; hDirty(); }", c)
        w.town()
        g.evaluate("HS.pack = hPackBlank(); 0")
        x, y, i, role = c['loot'][0]
        lab = stand(w, g, x, y + 12, 40)
        hold(w, g, 80)
        lt = [q.evaluate("c => (HS.land[c.id] || {}).lt | 0", c) for q in (h, g)]
        w.check("what a stronghold keeps is broken open by a friend, for good, and is on the friend's back", lt[0] & (1 << i) and lt[0] == lt[1] and g.evaluate("hPackN()") > 0, [lab, lt, g.evaluate(PACK)])
        lab = stand(w, g, c['fire'][0], c['fire'][1] + 12, 40)
        lab = g.evaluate("() => { hNearScan(); const N = HWD.near; return N ? N.label : ''; }")
        for _ in range(3):
            if h.evaluate("c => !!(HS.land[c.id] || {}).own", c):
                break
            hold(w, g, 120)
        own = [q.evaluate("c => !!(HS.land[c.id] || {}).own", c) for q in (h, g)]
        w.check("... and the banner a friend raises there is the town's", own == [True, True], [lab, own])
    over(w)

if 'rift' in PARTS:
    # ---- a rift: woken by a friend at its heart, and it goes on while they stand in it, the host at home
    w = Wire(setup=STILL)
    h, g = w.host, w.guest
    h.evaluate(CALM)
    h.evaluate("(() => { const u = HU.cmd; u.x = u.px = hMid(); u.y = u.py = HPLAN.fire + 60; hRiftOpen(HS); G.dirty = true; })()")
    w.town()
    # (the host waits on the far side of the town: some worlds open their first rift close by)
    r = h.evaluate("(() => { const R = HS.endg.rift, u = HU.cmd; if (!R) return null; u.x = u.px = hMid() + (R.x > hMid() ? -500 : 500); return { x: R.x, y: R.y, d: hypot(R.x - u.x, R.y - u.y), leave: BALANCE_CONFIG.rift.leave }; })()")
    if r:
        g.evaluate("HU.cmd.maxhp = HU.cmd.hp = 90000; 0")
        lab = stand(w, g, r['x'], r['y'] + 14, 40)
        g.evaluate("() => { pressed[HKEY.use] = true; keys[HKEY.use] = true; }")
        g.evaluate("tick()")
        g.evaluate("() => { pressed[HKEY.use] = false; keys[HKEY.use] = false; tick(); }")   # (a tap: with a stone to break in reach as well, it counts as the key comes up)
        q = g.evaluate("() => { const A = TOWN.ask; if (!A || !A.rift) return ''; const o = A.opts[0]; TOWN.ask = null; o[1](); return o[0]; }")
        w.run(60)
        st = [p.evaluate("HS.endg.rift && HS.endg.rift.st") for p in (h, g)]
        w.check("a rift a friend wakes is awake in the one town", q == 'STEP IN' and st == ['on', 'on'], [r, lab, q, st])
        for _ in range(8):
            g.evaluate("r => { const u = HU.cmd; u.x = u.px = r.x; u.y = u.py = r.y + 30; u.hp = u.maxhp = 90000; }", r)
            w.run(40, 10)
        st = [p.evaluate("HS.endg.rift && [HS.endg.rift.st, HS.endg.rift.wave]") for p in (h, g)]
        n = [p.evaluate("HU.list.filter(u => u.rift && !u.dead && !u.gone).length") for p in (h, g)]
        w.check("... and it goes on while the friend stands in it, though the host is far off", bool(st[0]) and st[0][0] == 'on' and st[0][1] >= 1 and st[0] == st[1] and r['d'] > r['leave'] + 40, [st, n])
        w.check("... with the same of the dark in both games", n[0] > 0 and n[0] == n[1], n)
        g.evaluate("(() => { const u = HU.cmd; u.x = u.px = hMid(); u.y = u.py = HPLAN.fire + 40; })()")
        w.run(60)
        st = h.evaluate("HS.endg.rift ? HS.endg.rift.st : 'gone'")
        w.check("... and once they have walked out of it, it closes over what came out", st == 'open', st)
    over(w)

if 'town' in PARTS:
    # ---- a cold town: a friend lights its first fire, and the host's pack stays the host's
    w = Wire(grown=False)
    h, g = w.host, w.guest
    h.evaluate("(() => { HS.pack.wood = 9; const u = HU.cmd; u.x = u.px = hMid() + 130; u.y = u.py = HPLAN.fire + 40; TOWN.sel = null; })()")
    g.evaluate("HS.pack.wood = 8; 0")
    w.run(20)
    lab = stand(w, g, h.evaluate("hMid()"), h.evaluate("HPLAN.fire + 12"))
    g.evaluate("() => { keys[HKEY.use] = true; pressed[HKEY.use] = true; }")
    w.run(4, 2)
    g.evaluate("() => { keys[HKEY.use] = false; pressed[HKEY.use] = false; }")
    w.run(40)
    w.check("a friend lights the first fire with the wood they carry", h.evaluate("HS.fire") == 1 and g.evaluate("HS.fire") == 1, [lab, h.evaluate("HS.fire")])
    w.check("... and what the host carries stays on the host's back", h.evaluate("HS.pack.wood") == 9, h.evaluate(PACK))
    # ---- the first night: one pack of wolves, in the one game
    h.evaluate("HS.told.night1 = 0; G.clock = .8; 0")
    g.evaluate("HS.told.night1 = 0; 0")
    for q in (h, g):
        q.evaluate("(() => { const u = HU.cmd; u.x = u.px = hMid() + 10; u.y = u.py = HPLAN.fire + 24; u.maxhp = u.hp = 5000; })()")
    w.until(h, "HFH.n1 && HFH.n1.length", 900, 15)
    w.run(90)
    own = g.evaluate("HU.list.filter(u => !u.pup && u !== HU.cmd && !u.gone).map(u => u.name || u.kind)")
    wolves = [q.evaluate("HU.list.filter(u => u.team !== 0 && !u.gone && !u.dead && u.night1).length") for q in (h, g)]
    w.check("the first night's wolves are the same wolves for both", own == [] and wolves[0] > 0 and wolves[1] == wolves[0], [own, wolves])
    over(w)

    # ---- plans: studied and used by a friend
    w = Wire(plans=True, setup="HS.craft.known = {}; for (const k of Object.keys(HCRAFT).slice(0, 3)) HS.craft.known[k] = 1; HS.witch.bag.blueprint = 1; hDirty(); 0")
    h, g = w.host, w.guest
    w.town()
    k = g.evaluate("(() => Object.keys(HCRAFT).find(k => !HS.craft.known[k]))()")
    g.evaluate("k => { const u = HU.cmd; u.x = u.px = hMid(); u.y = u.py = HPLAN.fire + 60; return hCraftUse(k); }", k)
    w.run(30)
    w.town()
    kn = [q.evaluate("k => !!HS.craft.known[k]", k) for q in (h, g)]
    bag = [q.evaluate("HS.witch.bag.blueprint | 0") for q in (h, g)]
    w.check("a lost blueprint a friend uses teaches the town its plan", kn == [True, True] and bag == [0, 0], [k, kn, bag])
    k2 = g.evaluate("(() => Object.keys(HCRAFT).find(k => !HS.craft.known[k] && !hCraftWhy(k)) || '')()") if g.evaluate("typeof hCraftWhy === 'function'") else ''
    if k2:
        st = h.evaluate("HS.craft.study")
        g.evaluate("k => hCraftStudy(k)", k2)
        w.run(30)
        w.town()
        st2 = [q.evaluate("JSON.stringify(HS.craft.study || null)") for q in (h, g)]
        w.check("a plan a friend sets out to study is studied in the town", st2[0] == st2[1] and st2[0] != 'null', [k2, st, st2])
    # ---- arms ordered by a friend: ordered once and paid for once, at the one forge; pressed again, called off
    h.evaluate(STILL)
    h.evaluate("""(() => { HS.lots['4n'] = { k: 'forge', lv: 2, up: 0, b: 0, seed: 3, acc: 0 }; delete HS.ruins['4n']; HS.arms.w = 0; HS.orders = []; hDirty(); })()""")
    w.run(180)   # (the deeds a forge fulfils pay their rewards into the store first)
    why = h.evaluate("(() => { for (const r of HRES) HS.stock[r] = hCap(); return hArmsWhy('w'); })()")
    w.town()
    s0, cost = h.evaluate(STOCK), h.evaluate("Object.fromEntries(HCOST.map((r, k) => [r, HARMS_W[1].c[k] | 0]))")
    army = "hOrders().filter(o => o.k === 'army').length"
    g.evaluate("hOrderArmy('w')")
    w.run(60)
    s1, n = h.evaluate(STOCK), [q.evaluate(army) for q in (h, g)]
    w.check("arms a friend orders for the soldiers are ordered once, at the one forge", why == '' and n == [1, 1], [why, n])
    w.check("... and paid for once", all(abs(s0[r] - s1[r] - cost[r]) < .2 for r in cost) and any(cost.values()), [cost, s0, s1])
    g.evaluate("hOrderArmy('w')")
    w.run(60)
    s2, n = h.evaluate(STOCK), [q.evaluate(army) for q in (h, g)]
    w.check("... and pressed again, called off, with the price back in the store", n == [0, 0] and all(abs(s0[r] - s2[r]) < .2 for r in cost), [n, s0, s2])
    # ---- a town gate a friend holds E at
    h.evaluate("(() => { const G0 = HS.gate.w; G0.lv = max(1, G0.lv); G0.up = 0; G0.hp = round(HGATE[G0.lv].hp * .5); G0.hurtT = -9999; HS.stock.wood = hCap(); hDirty(); const u = HU.cmd; u.x = u.px = hMid(); u.y = u.py = HPLAN.fire + 60; })()")
    w.town()
    at = h.evaluate("[hGateX(-1) + 14, 196]")
    lab = stand(w, g, at[0], at[1], 40)
    hp0 = h.evaluate("HS.gate.w.hp")
    g.evaluate("() => { keys[HKEY.use] = true; pressed[HKEY.use] = true; }")
    w.run(60)
    M = h.evaluate("(() => { const M = hGateMendNow('w'); return M ? { on: !!M.on, hand: !!M.hand } : null; })()")
    w.run(240, 20)
    g.evaluate("() => { keys[HKEY.use] = false; pressed[HKEY.use] = false; }")
    w.run(20)
    hp1 = h.evaluate("HS.gate.w.hp")
    w.check("a town gate a friend holds E at is mended by their hands", bool(M and M['hand']) and hp1 > hp0, [lab, M, hp0, hp1])
    over(w)

print('errors on the page: %d   checks that failed: %d' % (errs, bad))
sys.exit(1 if errs or bad else 0)
