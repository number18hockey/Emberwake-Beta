# Together, the living land (16-hearth/68-treelife.js, 68-wildlife.js): a friend's page shows the same wood and the same
# beasts the host's does. A tree that comes down is seen to fall on both pages as it does, lies there on both, and what
# grows of its stump grows on both; a friend's page brings nothing down of itself. The new beasts are the same beasts to a
# friend; a kill's meat lies on it in both games, and the friend who holds E at it has it in their own pack. The fox at the
# hen-yard is seen by a friend as it is, through the crop and off with a hen, and it runs from a friend as from anyone.
# Two pages joined by a wire worked by hand (helpers/wire.py).
#
# In parts, all of them by default: python3 tests/hearth/together7.py trees meat fox
import sys
import os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from wire import Wire

ALL = ['trees', 'meat', 'fox']
PARTS = [a for a in sys.argv[1:] if a in ALL] or ALL
bad = errs = 0


def over(w):
    global bad, errs
    for e in w.errs[:12]:
        print('   ' + e[:600])
    bad += w.bad
    errs += len(w.errs)
    w.close()


# nothing hostile about; no tree comes down of itself and no seed is sown (what is tried is brought about by hand)
CALM = "for (const u of HU.list) if (u.team !== 0) u.gone = true; HSITE.ambT = HU.t + 1e6; HBESTS.t = HU.t + 1e6; HWAY.beat = HU.t; HBOLE.airT = HBOLE.wildT = 1e15; 0"
# a warden whom no blow reaches
SAFE = "HU.cmd.inv = 1e9; 0"
# nobody in the town who brings in goods or eats them, so that the store moves only by what is tried
STILL = "HS.folk.length = 0; HS.come = 1e9; HS.army.length = 0; HS.queue = []; hDirty(); 0"
# every sound asked for from now on, by name
HEAR = "() => { window.__snd = {}; if (!window.__sfx0) { window.__sfx0 = sfx; sfx = function (n, cd) { window.__snd[n] = (window.__snd[n] || 0) + 1; return window.__sfx0(n, cd); }; } }"


def put(page, x, y):
    page.evaluate("([x, y]) => { UI.open = null; const u = HU.cmd; u.x = u.px = x; u.y = u.py = y; u.mx = null; u.path = null; TOWN.snap = 1; hNearScan(); }", [x, y])


# E held down for so many ticks, on that page, while the world goes on for everyone; then let go
def hold(w, page, n, after=30):
    page.evaluate("() => { keys[HKEY.use] = true; pressed[HKEY.use] = true; }")
    w.run(n)
    page.evaluate("() => { keys[HKEY.use] = false; pressed[HKEY.use] = false; }")
    w.run(after)


# open ground well away from the town and from water, for a warden to stand on [x, y], clear of every place that keeps anyone
OPEN = """(() => { const m = hMid(); for (let r = 900; r < 2200; r += 40) for (let a = 0; a < 24; a++) { const x = m + Math.cos(a / 12 * Math.PI) * r, y = 184 + Math.sin(a / 12 * Math.PI) * r * .7;
  if (!hInCountry(x, y, 120) || hColdAt(x, y) > .2 || hKindAt(x, y) !== HK.grass || HC.sites.some(s => Math.hypot(s.x - x, s.y - y) < s.r + 320) || (HC.wild || []).some(s => Math.hypot(s.x - x, s.y - y) < 260)) continue; let ok = 1; for (let i = -6; i <= 6 && ok; i++) for (let j = -6; j <= 6; j++) if (hKindAt(x + i * 16, y + j * 16) === HK.water || (abs(i) < 3 && abs(j) < 3 && hFree(x + i * 16, y + j * 16, 6, 0))) { ok = 0; break; } if (ok) return [x, y]; } return null; })()"""
# two trees that can come down, out of the town and of every place that keeps anyone, each with room to stand on either
# side below it: [[tile, x, y], [tile, x, y]], the nearer the town the better
TREES = """(() => { const C = HC, m = hMid(), all = [];
  for (let cy = 0; cy < (C.H >> 8); cy++) for (let cx = 0; cx < (C.W >> 8); cx++) for (const q of hThings(cx, cy)) {
    if (!hBoleIs(q[2], q[3])) continue; const x = q[1], y = q[0], o = hBoleTileAt(x, y); if (o < 0 || HBOLE.m.has(o)) continue; const d = Math.hypot(x - m, y - 184);
    if (d < 420 || d > 1700 || hInTown(x - m, y) || hColdAt(x, y) > .1 || !hInCountry(x, y, 200) || hSanctGrove(x, y) || C.sites.some(s => Math.hypot(s.x - x, s.y - y) < s.r + 240) || (C.wild || []).some(s => Math.hypot(s.x - x, s.y - y) < 260)) continue;
    if ([[-34, 30], [34, 30]].some(p => hFree(x + p[0], y + p[1], 6, 0) || hDepthAt(x + p[0], y + p[1]) > 0)) continue; all.push([d, o, x, y]); }
  all.sort((a, b) => a[0] - b[0]); const A = all[0], B = A && all.find(q => { const d = Math.hypot(q[2] - A[2], q[3] - A[3]); return d > 50 && d < 400; }); return A && B ? [A.slice(1), B.slice(1)] : null; })()"""
# what stands at a tile's own point on this page, and any trunk lying by it: [[y, x, kind, which], ...]
AT = "o => { const C = HC, p = hBolePoint(o); return hThings((o % C.tw) >> 4, ((o / C.tw) | 0) >> 4).filter(t => t[1] === p[0] && t[0] === p[1] || t[2] === 'wild' && t[3] >= 21 && t[3] <= 26 && Math.abs(t[0] - p[1]) < 4 && Math.abs(t[1] - p[0]) < 60).map(t => [t[0], t[1], t[2], t[3]]); }"

if 'trees' in PARTS:
    w = Wire(); h, g = w.host, w.guest
    h.evaluate(CALM); g.evaluate(CALM); h.evaluate(SAFE); g.evaluate(SAFE)
    T = h.evaluate(TREES)
    if not T:
        print('    (this country has no two trees with standing room by them: the trees are not looked at)', flush=True)
    else:
        (o, x, y), (o2, x2, y2) = T
        put(h, x - 34, y + 30); put(g, x + 34, y + 30); w.run(30)
        first = [h.evaluate(AT, o), g.evaluate(AT, o)]
        w.check('(the same tree stands there on both pages)', first[0] == first[1] and len(first[0]) == 1, first)
        # a friend's page brings nothing down
        r = g.evaluate("o => hBoleFell(o, 1)", o2); w.run(60)
        s = [h.evaluate(AT, o2), g.evaluate(AT, o2), h.evaluate("o => HBOLE.m.has(o)", o2), g.evaluate("o => HBOLE.m.has(o) || hBoleFalling(o)", o2)]
        w.check('a tree is the town\'s to bring down: a friend\'s page fells nothing of itself', r is False and s[0] == s[1] and len(s[0]) == 1 and s[2:] == [False, False], [r, s])
        # the host's does: ten ticks at a time, what the friend's page has of it
        g.evaluate(HEAR)
        r = h.evaluate("o => [hBoleFell(o, 1), HBOLE.falls.length, (HBOLE.m.get(o) || [])[1]]", o)
        seen, end = [], False
        for i in range(70):
            w.run(10)
            q = g.evaluate("o => { const e = HBOLE.m.get(o), F = HBOLE.falls.find(F => F.o === o); return [e ? e[1] : -1, F ? F.dir : 0]; }", o)
            seen.append(q + [sorted(k[3] for k in g.evaluate(AT, o) if k[2] == 'wild')])
            if q[0] == 1 and q[1] == 0 and h.evaluate("o => (HBOLE.m.get(o) || [])[1] === 1 && !hBoleFalling(o)", o):
                end = True
                break
        at = next((i for i, q in enumerate(seen) if q[1]), -1)
        print('    the friend\'s page, every ten ticks [its stage, the way it falls, the trunks lying]:', seen, flush=True)
        w.check('a tree that comes down in the host\'s game is seen to fall in a friend\'s, the same way, as it does', r == [True, 1, 0] and 0 <= at <= 6 and seen[at][1] == 1 and end, [r, at, end])
        snd = g.evaluate("window.__snd")
        w.check('...and is heard there, going and landing', snd.get('creak', 0) >= 1 and snd.get('treefall', 0) >= 1, snd)
        w.check('from the moment it is down there, the trunk lies there', at >= 0 and all(q[1] or any(21 <= k <= 26 for k in q[2]) for q in seen[at:]), seen[at:] if at >= 0 else seen)
        a, b = h.evaluate(AT, o), g.evaluate(AT, o)
        w.check('it lies by its stump, the same on both pages', a == b and sorted([q[2], q[3] if q[2] == 'tree' else 0] for q in a) == [['tree', 3], ['wild', 0]], [a, b])
        w.shot(g, 'together7_tree.png')
        # its days, a stage at a time (the host's game counts them; each is brought on here by making the last one long ago)
        rows = []
        for i in range(5):
            h.evaluate("o => { const e = HBOLE.m.get(o); e[2] = r2(worldDays() - 50); hBoleGrow(); }", o)
            w.run(70)
            rows.append([h.evaluate(AT, o), g.evaluate(AT, o)])
        kinds = [[q[2], q[3]] for q in (r[1][0] if r[1] else [0, 0, '', 0] for r in rows)]
        want = [[['tree', 3]], [['wild', 18]], [['wild', 15], ['wild', 27]], [['wild', 19], ['wild', 20]], [first[0][0][2:]]]
        w.check('what becomes of it is the same on both pages: a stump, a sprout, a sapling, a young tree, and the tree it was', all(a == b and len(a) == 1 for a, b in rows) and all(k in ok for k, ok in zip(kinds, want)), [kinds, rows])
    over(w)

if 'meat' in PARTS:
    w = Wire(); h, g = w.host, w.guest
    h.evaluate(CALM); g.evaluate(CALM); h.evaluate(SAFE); g.evaluate(SAFE)
    h.evaluate(STILL)
    at = h.evaluate(OPEN)
    # (the friend out in the country, the host's warden at home: what is near the friend is told to them)
    put(g, at[0], at[1]); w.run(30)
    ids = h.evaluate("""([x, y]) => { const one = (k, dx, dy) => { const u = hBeastUnit(k, x + dx, y + dy, 1, { calm: 1, brain: () => {}, onDie: hWildDie, name: HGAME_NAME[k] || 'a ' + k }); u.px = u.x; u.py = u.y; return u.id; };
      return [one('moose', 70, 0), one('goat', -70, 0), one('squirrel', 0, 50), one('sfox', 0, -50)]; }""", at)
    w.run(40)
    seen = g.evaluate("ids => ids.map(id => { const u = HCO.pups.get(id); return u ? [u.kind, u.name, u.look ? u.look.beast : '', !!u.prey, u.dead === true] : null; })", ids)
    w.check('the new beasts are the same beasts to a friend, each under its own name and in its own shape', seen == [['moose', 'a moose', 'moose', True, False], ['goat', 'a wild goat', 'goat', True, False], ['squirrel', 'a squirrel', 'squirrel', True, False], ['sfox', 'a snow fox', 'sfox', True, False]], seen)
    w.shot(g, 'together7_beasts.png')
    # the friend brings the moose down (the host's game is told of the blow, and it is the friend's kill there)
    r = h.evaluate("id => { const cu = hCoPeers()[0].cu, u = HU.list.find(q => q.id === id), p0 = HS.pack.food | 0, s0 = HS.stock.food; hFell(u, cu); return [u.dead === true, u.meat, (HS.pack.food | 0) - p0, HS.stock.food - s0, Math.round(hCoLeast(u.x, u.y)) < 320, Math.round(Math.hypot(u.x - HU.cmd.x, u.y - HU.cmd.y)) > 320]; }", ids[0])
    w.run(40)
    gm = g.evaluate("id => { const u = HCO.pups.get(id); return u ? [u.dead === true, u.meat, HGAME.carc.includes(u), HS.pack.food | 0] : null; }", ids[0])
    w.check('a kill with a friend by lies there with its meat on it in both games, though the host is far off; nothing is had of it yet', r == [True, 8, 0, 0, True, True] and gm == [True, 8, True, 0], [r, gm])
    lab0 = g.evaluate("() => { hNearScan(); return HWD.near ? HWD.near.label : null; }")
    mx = h.evaluate("id => { const u = HU.list.find(q => q.id === id); return [u.x, u.y]; }", ids[0])
    put(g, mx[0] - 10, mx[1] + 2); w.run(30)
    lab = g.evaluate("() => { hNearScan(); const N = HWD.near; return N ? [N.label, N.hold > 0] : null; }")
    w.check('E is offered to the friend who stands by it, and not from further off', lab0 != 'take the meat' and lab == ['take the meat', True], [lab0, lab])
    g.evaluate(HEAR)
    s0 = h.evaluate("[HS.pack.food | 0, HS.stock.food]")
    hold(w, g, h.evaluate("BALANCE_CONFIG.wildlife.meat.hold") + 12, 50)
    r = [g.evaluate("HS.pack.food | 0"), h.evaluate("id => HU.list.find(q => q.id === id).meat", ids[0]), g.evaluate("id => { const u = HCO.pups.get(id); return u ? u.meat : -1; }", ids[0]), h.evaluate("[HS.pack.food | 0, HS.stock.food]"), g.evaluate("window.__snd.pickup | 0")]
    w.check('held, the meat is in the friend\'s own pack, with the sound of it: not the host\'s, nor the store; and it is off the kill in both games', r[0] == 8 and r[1] == 0 and r[2] == 0 and r[3] == s0 and r[4] >= 1, [r, s0])
    lab = g.evaluate("() => { hNearScan(); return HWD.near ? HWD.near.label : null; }")
    w.check('there is nothing more to take', lab != 'take the meat', lab)
    # the host's own kill, with the friend looking on: the meat is the host's to take the same way
    hp0 = h.evaluate("HS.pack.food | 0")
    r = h.evaluate("id => { const u = HU.list.find(q => q.id === id); HU.cmd.x = HU.cmd.px = u.x - 10; HU.cmd.y = HU.cmd.py = u.y + 2; hFell(u, HU.cmd); return u.meat; }", ids[1])
    w.run(40)
    gm = g.evaluate("id => { const u = HCO.pups.get(id); return u ? [u.dead === true, u.meat] : null; }", ids[1])
    h.evaluate("() => { hNearScan(); keys[HKEY.use] = true; pressed[HKEY.use] = true; }"); w.run(h.evaluate("BALANCE_CONFIG.wildlife.meat.hold") + 12); h.evaluate("() => { keys[HKEY.use] = false; pressed[HKEY.use] = false; }"); w.run(40)
    r2 = [h.evaluate("HS.pack.food | 0") - hp0, g.evaluate("HS.pack.food | 0"), g.evaluate("id => { const u = HCO.pups.get(id); return u ? u.meat : -1; }", ids[1])]
    w.check('the host\'s own kill is the host\'s to take, and the friend sees it taken', r == 3 and gm == [True, 3] and r2 == [3, 8, 0], [r, gm, r2])
    over(w)

if 'fox' in PARTS:
    # (a field with hens in its yard, there before the friend comes in; the folk, the army and the dogs all away, who
    # would turn a fox back as anyone does; the two wardens a way off along the street, where no way in to the field
    # passes them: a fox starts no nearer than 150 to a warden, and 300 to 360 from the field)
    w = Wire(setup="HS.lots['1s'] = { k: 'farm', lv: 2, up: 0, b: 0, seed: 5, acc: 0 }; delete HS.ruins['1s']; for (const f of HS.folk) f.out = 1e7; HS.army.length = 0; for (const u of HU.list) if (u.team === 0 && u !== HU.cmd) u.gone = true; hDirty(); 0"); h, g = w.host, w.guest
    h.evaluate(CALM); g.evaluate(CALM); h.evaluate(SAFE); g.evaluate(SAFE)
    w.run(80)
    F = h.evaluate("hLotAt('1s')")
    put(h, F[0] + 240, F[1] + 10); put(g, F[0] + 255, F[1] + 40); w.run(40)
    HENS = "HANIM.list.filter(a => a.k === 'hen' && a.home === '1s').length"
    PIC = "hearthSprite('farm', 2, 5).cv.toDataURL()"
    n0 = [h.evaluate(HENS), g.evaluate(HENS)]
    w.check('(the field has hens in its yard, on both pages)', n0[0] >= 1 and n0[1] >= 1, n0)
    pic0 = g.evaluate(PIC)
    g.evaluate(HEAR)
    fid = h.evaluate("(() => { HANIM.list = HANIM.list.filter(a => a.k !== 'dog'); const u = hFoxCome('1s'); window.FOX1 = u; return u ? u.id : -1; })()")
    seen = []
    for i in range(240):
        w.run(10)
        q = g.evaluate("id => { const u = HCO.pups.get(id); return u ? [u.fs, u.hen | 0, u.look ? u.look.beast : '', HU.fx.filter(f => f.k === 'fleck').length, HGAME.fox === u, u.thief | 0] : null; }", fid)
        seen.append(q)
        if h.evaluate("window.FOX1.fs === 'off' || window.FOX1.gone === true"):
            break
        if q and q[0] == 'out' and q[1] and len([s for s in seen if s and s[0] == 'out']) == 3:
            w.shot(g, 'together7_fox.png')
    print('    the friend\'s page, every ten ticks:', [s[:3] if s else s for s in seen][::4], flush=True)
    seq = []
    for s in seen:
        if s and (not seq or seq[-1] != s[0]):
            seq.append(s[0])
    hf = h.evaluate("[window.FOX1.fs, window.FOX1.hen | 0, window.FOX1.look.beast, window.FOX1.look.tint]")
    gf = g.evaluate("id => { const u = HCO.pups.get(id); return u ? [u.fs, u.hen | 0, u.look.beast, u.look.tint] : null; }", fid)
    w.check('a friend is told of the fox, and sees it go in, through the crop, to a hen, and off', bool(seen[0]) and seen[0][4:] == [True, 1] and [s for s in seq if s in ('in', 'tramp', 'out')] == ['in', 'tramp', 'out'], [seen[0], seq])
    w.check('...with the hen in its mouth, the same hen in both games', hf[1] >= 1 and hf[2] == 'foxhen' and gf is not None and gf[1:] == hf[1:], [hf, gf])
    marks = g.evaluate("[!!HGAME.tramp['1s'], HGAME.trod.has(5)]")
    snd = g.evaluate("window.__snd")
    w.check('on the friend\'s page too the crop flies and lies flat after, with a rustle', max(s[3] for s in seen if s) > 0 and marks == [True, True] and g.evaluate(PIC) != pic0 and snd.get('rustle', 0) >= 1, [marks, snd])
    n1 = [h.evaluate(HENS), g.evaluate(HENS)]
    w.check('a hen is gone from the yard on both pages, and squawks on the friend\'s', n1 == [n0[0] - 1, n0[1] - 1] and snd.get('cluck', 0) >= 1, [n0, n1, snd])
    # another: the friend walks up to it while it is at the crop
    h.evaluate("window.FOX1.gone = true; HS.foxD = 0; 0"); put(h, F[0] + 240, F[1] + 10); put(g, F[0] + 255, F[1] + 40); w.run(30)
    fid = h.evaluate("(() => { HANIM.list = HANIM.list.filter(a => a.k !== 'dog'); const u = hFoxCome('1s'); window.FOX1 = u; return u ? u.id : -1; })()")
    ok = w.until(h, "window.FOX1.fs === 'tramp'", 900)
    fx = h.evaluate("[window.FOX1.x, window.FOX1.y]")
    put(g, F[0], F[1] + 8); w.run(30)   # (in the middle of the row it runs along: near it wherever on the row it is)
    r = h.evaluate("[window.FOX1.fs, window.FOX1.hen | 0]")
    w.check('it runs from a friend who comes near as from anyone, and takes nothing', ok and r == ['out', 0], [ok, r])
    over(w)

print('errors on the page: %d   checks that failed: %d' % (errs, bad))
sys.exit(1 if errs or bad else 0)
