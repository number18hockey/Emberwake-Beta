# Together, the people's hearts and souls, and a king (16-hearth/96-hearts.js, 96-souls.js, 96-throne.js): what a friend's page shows of how the
# town's people are, and what a friend's own blow on one of them comes to. All of it is the host's to decide; a friend's
# game is told what there is to see of it.
#   hurt   someone hurt at their work limps on a friend's page as on the host's, at about half the pace of whoever walks
#          beside them, and is said to be hurt; mended, they walk as anyone does
#   gone   someone who takes to the road is off the roll in both games, and is seen to walk out with a bundle, step by
#          step, on the friend's page too; while the friend goes after them they walk on, however far off the host is, and
#          are gone once nobody is near; one who has died lies where they fell on both pages, for a while
#   blow   a partner's blow on one of the town is asked of the town: they reel on both pages, it is felt by them and by
#          who saw it, a second soon after hurts them and both games are told; a visitor's blow is no such thing, nor is
#          one a visitor's game asks for all the same
#   rise   the town rises in the host's game: on a friend's page everyone is about the street with their fists up and
#          "will not work"; a rally the friend sounds is refused, with the reason; quiet again, on both pages
#   soul   what each of them does of their own turn of mind and heart (the helpers leave it out of every other part): on a
#          friend's page the same one whittles, trudges, steps out, stands with folded arms, runs from an enemy and waits
#          for it to be gone; spoken to there, the low say what the low say
#   king   the count of a town left to itself is the host's, and runs only while every warden is away; the crowning is
#          told to both games, the one crowned is off both rolls, and the king and his guards walk where the host has
#          them on a friend's page; what a friend asks of the town is refused with the reason, on their own page or where
#          the town runs; what the king decides is begun in both games; at night he is indoors on both pages
# Two pages joined by a wire worked by hand (helpers/wire.py).
#
# In parts, all of them by default: python3 tests/hearth/together9.py hurt gone blow rise soul king
import sys, json
import os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from wire import Wire

ALL = ['hurt', 'gone', 'blow', 'rise', 'soul', 'king']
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
# the host's town before anyone comes in: eight of the town, all of them in the street, no festival, and no blood moon
# (no medic in its army either: whoever is hurt here goes about their day, and is not walked off to be mended)
SETUP = """(() => { Object.assign(HS.stock, { wood: 400, stone: 400, food: 600 }); while (HS.folk.length < 8) hFolkCome(); hAssign(); HVIL.fest = 0;
  for (const f of HS.folk) if (f.st === 'come') { f.x = f.px = f.tx; f.y = f.py = f.ty; }
  for (const a of HS.army) if (a.u && a.u.medic > 0) a.u.medic = 0;
  for (const k in BALANCE_CONFIG.modes) BALANCE_CONFIG.modes[k].moon = 0; HS.come = 1e12; hDirty(); return HS.folk.length; })()"""
# PUT(f, x, y): one of the town stands there, with nothing to do. LOGGED(s): the chronicle of this page has that line.
# INTICK(fn): one tick of the host's game, with fn done in the middle of it, where the game itself does such things (what
# the town says while its own tick runs is said in every game; what is done from outside a tick is nobody's news but the
# host's: 98-together.js hCoPass)
TOOLS = """(() => {
  window.PUT = (f, x, y) => Object.assign(f, { st: 'idle', t: 0, wait: 1e9, x, px: x, y, py: y, tx: x, ty: y, in: 0, out: 0, shel: 0, rt: null, chat: null, seat: null, shop: 0, sat: '', carry: null, tool: null });
  window.LOGGED = s => TOWN.log.some(e => e.text === s);
  window.INTICK = fn => { const f0 = hHeartTick; let r; hHeartTick = function () { hHeartTick = f0; r = fn(); return f0.apply(this, arguments); }; tick(); return r; };
  return 1; })()"""


def put(page, x, y):
    page.evaluate("([x, y]) => { UI.open = null; const u = HU.cmd; u.x = u.px = x; u.y = u.py = y; u.mx = null; u.path = null; TOWN.snap = 1; hNearScan(); }", [x, y])


# the hour held at c on both pages while n ticks go by (and no festival begun meanwhile)
def hour(w, c, n, by=10):
    for _ in range(max(1, n // by)):
        for p in (w.host, w.guest):
            p.evaluate("c => { G.clock = c; updateSun(); HVIL.fest = 0; }", c)
        w.run(by, by)


def role(w, r, gid='g1'):
    w.host.evaluate("([id, r]) => { COOP.peers.get(id).permission = r; sendTo(COOP.peers.get(id), { t: 'permission', permission: r }); }", [gid, r])
    w.pump(); w.run(12)


def begin():
    w = Wire(setup=SETUP)
    for p in (w.host, w.guest):
        p.evaluate(CALM); p.evaluate(TOOLS)
    w.town()
    # (a town that has just become what it is makes a feast of it, a few seconds after its first tick (53-conquest.js
    #  hTierSurge): everyone is the gladder for it, and a rising would be over. Each part begins once that is behind it)
    for _ in range(20):
        hour(w, .3, 50)
        if w.host.evaluate("(HS.tier | 0) >= hTierNow() && TOWN.t > 150"): break
    hour(w, .3, 20)
    if w.guest.evaluate("COOP.permission") != 'partner':
        role(w, 'partner')
    return w, w.host, w.guest


# the friend's warden strikes to the right, from where they stand
def swing(g):
    g.evaluate("() => { const c = HU.cmd; c.st = 'idle'; c.cd = 0; c.stT = 0; hAttack(c, 0, null); }")


near = lambda a, b, e: abs(a - b) <= e

# ---------------------------------------------------------------- hurt
if 'hurt' in PARTS:
    w, h, g = begin()
    HT = h.evaluate("BALANCE_CONFIG.hearts.hurt")
    # (two of them side by side at one end of the street, and off to the other; the first is hurt. Everyone else stands apart)
    a = h.evaluate("""() => { const F = HS.folk, m = hMid(), y = HPLAN.walk, half = hTownHalf(); for (let i = 2; i < F.length; i++) PUT(F[i], m + 20 + i * 12, y + 16);
      PUT(F[0], m - half + 40, y); PUT(F[1], m - half + 40, y + 8); INTICK(() => hHurtSet(F[0], 'work')); PUT(F[0], m - half + 40, y); PUT(F[1], m - half + 40, y + 8); hGo(F[0], m + half - 40, y); hGo(F[1], m + half - 40, y + 8);
      return { names: [F[0].n, F[1].n], hurt: [hHurt(F[0]), hHurt(F[1])], x0: F[0].x, pace: [hFolkPace(F[0]), hFolkPace(F[1])], medics: HS.army.filter(q => q.u && q.u.medic > 0).length, line: F[0].n + ' has been hurt at the building.' }; }""")
    hour(w, .3, 160)
    SEE = "() => HS.folk.slice(0, 2).map(f => ({ n: f.n, x: Math.round(f.x), y: Math.round(f.y), act: f.act, mv: f.mv, words: hFolkDoing(f)[1] }))"
    b = [p.evaluate(SEE) for p in (h, g)]
    print('    the host:', json.dumps(b[0]), '\n    a friend:', json.dumps(b[1]), flush=True)
    w.check('hurt at their work, in the host\'s game: they limp as they walk and are said to be hurt; whoever walks beside them does not', a['hurt'] == [True, False] and b[0][0]['act'] == 'limp' and b[0][0]['words'].startswith('hurt: ') and b[0][1]['act'] != 'limp' and not b[0][1]['words'].startswith('hurt: ') and a['medics'] == 0, [a, b[0]])
    w.check('on a friend\'s page the same one limps, where the host has them, and is said to be hurt; the other walks as anyone', [q['n'] for q in b[1]] == a['names'] and b[1][0]['act'] == 'limp' and b[1][0]['words'].startswith('hurt: ') and b[1][1]['act'] != 'limp' and not b[1][1]['words'].startswith('hurt: ') and all(near(b[0][i]['x'], b[1][i]['x'], 25) for i in (0, 1)), b[1])
    w.check('and the friend was told of it as the host was', g.evaluate("s => LOGGED(s)", a['line']) and h.evaluate("s => LOGGED(s)", a['line']), a['line'])
    put(g, b[1][0]['x'] - 30, b[1][0]['y'] + 26); hour(w, .3, 10)
    w.shot(g, 'together9_limp.png')
    hour(w, .3, 160)
    c = [p.evaluate(SEE) for p in (h, g)]
    want = HT['pace'] * a['pace'][0] / a['pace'][1]
    got = [(q[0]['x'] - a['x0']) / max(1, q[1]['x'] - a['x0']) for q in c]
    w.check('they get on at about %.2f of the other\'s pace, on both pages (%.2f and %.2f)' % (want, got[0], got[1]), abs(got[0] - want) < .08 and abs(got[1] - want) < .15 and c[0][1]['x'] - a['x0'] > 80, [c, got])
    # (mended: the limp is gone from both pages, and so is the word)
    h.evaluate("() => { hHealed(HS.folk[0]); return 1; }")
    hour(w, .3, 80)
    d = [p.evaluate(SEE) for p in (h, g)]
    w.check('mended, they walk as anyone on both pages, and nothing says they are hurt', all(q[0]['act'] != 'limp' and not q[0]['words'].startswith('hurt: ') for q in d) and d[0][0]['mv'] and d[0][0]['x'] > c[0][0]['x'] + 15, d)
    over(w)

# ---------------------------------------------------------------- gone
if 'gone' in PARTS:
    w, h, g = begin()
    LV = h.evaluate("BALANCE_CONFIG.hearts.leave")
    n0 = [p.evaluate("HS.folk.length") for p in (h, g)]
    WALK = "() => HHEART.gone.map(q => ({ k: q.away.k, carry: q.carry, act: q.act, x: Math.round(q.x), y: Math.round(q.y), a: q.away.a }))"
    FAR = """() => { const f = HHEART.gone[0], c = HU.cmd; return f ? { gap: Math.round(hClaimGap(f.x, f.y)), host: Math.round(Math.hypot(f.x - c.x, f.y - c.y)), friend: Math.round(hCoLeast(f.x, f.y)), a: +f.away.a.toFixed(2), x: Math.round(f.x), wood: hKindAt(f.x, f.y) === HK.wood } : null; }"""
    LEAVE = """() => { const F = HS.folk, m = hMid(), y = HPLAN.walk, half = hTownHalf(), f = F[F.length - 1]; for (let i = 0; i < F.length - 1; i++) PUT(F[i], m - 60 + i * 12, y + 16);
      PUT(f, m + half - 30, y); const r = INTICK(() => hFolkLeaves(f, 'road')); return { n: f.n, r, left: HS.folk.length, line: f.n + ' is leaving the town, and takes the road out.' }; }"""

    # the friend goes after whoever walks away, a little behind them, until `enough` says so of how far out they are
    def follow(enough):
        far = None
        for _ in range(40):
            q = g.evaluate(WALK)
            if not q: break
            put(g, q[0]['x'] - 110, q[0]['y'] + 10)
            hour(w, .3, 50)
            far = h.evaluate(FAR)
            if not far or enough(far): break
        return far

    # (the host's country is open ground for this, its roads and bridges apart: whoever walks away walks out along the
    #  road, and is not lost among trees before the test has looked. Where the trees are is the host's to say)
    h.evaluate("() => { for (let o = 0; o < HC.k.length; o++) if (HC.k[o] !== HK.road && HC.k[o] !== HK.bridge) HC.k[o] = HK.grass; return 1; }")
    # (the last of the roll stands at the east gate, and takes to the road)
    a = h.evaluate(LEAVE)
    ok = w.until(g, "HS.folk.length === %d" % (n0[1] - 1), 400)
    hour(w, .3, 40)
    b = g.evaluate("s => ({ folk: HS.folk.length, names: HS.folk.map(f => f.n), said: LOGGED(s) })", a['line'])
    w.check('someone takes to the road in the host\'s game: off the roll at once, on a friend\'s page too, and both are told', a['r'] and n0 == [8, 8] and a['left'] == 7 and ok and b['folk'] == 7 and a['n'] not in b['names'] and b['said'] and h.evaluate("s => LOGGED(s)", a['line']), [a, b])
    trail = []
    for _ in range(4):
        trail.append([p.evaluate(WALK) for p in (h, g)])
        hour(w, .3, 80)
    print('    walking out:', json.dumps([[q[0][0]['x'] if q[0] else None, q[1][0]['x'] if q[1] else None] for q in trail]), flush=True)
    one = all(len(q[0]) == 1 and len(q[1]) == 1 for q in trail)
    w.check('on a friend\'s page they are seen walking out with a bundle on their back, step by step, where the host has them', one and all(q[1][0]['k'] == 'leave' and q[1][0]['carry'] == 'bundle' and near(q[0][0]['x'], q[1][0]['x'], 25) and near(q[0][0]['y'], q[1][0]['y'], 25) for q in trail) and all(trail[i + 1][1][0]['x'] > trail[i][1][0]['x'] + 15 for i in range(3)), trail)
    # (the friend goes after them; the host stays by the fire. Until they are so far out that the host alone would
    #  have seen the last of them)
    far = follow(lambda f: f['gap'] > LV['far'] + 60 and f['host'] > LV['seen'] + 60)
    still = [p.evaluate(WALK) for p in (h, g)]
    w.check('followed by a friend, they walk on and on, whole, though the host is %s px off and they are %s px past the town\'s land' % (far and far['host'], far and far['gap']), bool(far) and far['gap'] > LV['far'] and far['host'] > LV['seen'] and far['friend'] < 200 and far['a'] == 1 and len(still[0]) == 1 and len(still[1]) == 1, [far, still])
    w.shot(g, 'together9_leaving.png')
    # (the friend turns back: nobody is near any more)
    mx, fy = h.evaluate("[hMid() + 30, HPLAN.fire + 34]")
    put(g, mx, fy); hour(w, .3, 60)
    gone = [p.evaluate(WALK) for p in (h, g)]
    w.check('the friend turns back: with nobody near they are gone, from both pages', gone == [[], []], gone)
    # (another goes, and the friend after them again: once they are well past the town's land, trees stand where they
    #  walk. Among trees they are lost to sight, though the friend is at their heels)
    a2 = h.evaluate(LEAVE)
    w.until(g, "HHEART.gone.length === 1 && HS.folk.length === 6", 400); hour(w, .3, 20)
    far = follow(lambda f: f['gap'] > LV['far'] + 20)
    whole = bool(far) and far['a'] == 1 and not far['wood'] and far['friend'] < 200
    wood = h.evaluate("() => { const f = HHEART.gone[0]; if (!f) return null; for (let dx = -48; dx <= 96; dx += 16) for (let dy = -48; dy <= 48; dy += 16) HC.k[hTileOf(f.x + dx, f.y + dy)] = HK.wood; return hKindAt(f.x, f.y) === HK.wood; }")
    hour(w, .3, 20, 5)
    mid = [h.evaluate(FAR), g.evaluate(WALK)]
    hour(w, .3, 80)
    end = [p.evaluate(WALK) for p in (h, g)]
    w.check('another goes, and walks in among trees: there they fade from sight, on both pages, though the friend is %s px behind them' % (mid[0] and mid[0]['friend']), a2['r'] and a2['left'] == 6 and whole and wood and bool(mid[0]) and 0 < mid[0]['a'] < 1 and mid[0]['friend'] < 200 and end == [[], []], [far, mid, end])
    put(g, mx, fy); hour(w, .3, 20)
    # (one of them dies, out of doors)
    c = h.evaluate("""() => { const F = HS.folk, f = F[0], m = hMid(), y = HPLAN.walk; PUT(f, m - 90, y + 6); const line = f.n + ' has died of their hurts at the building.'; INTICK(() => hFolkDie(f, line)); return { n: f.n, line, at: [Math.round(f.x), Math.round(f.y)], left: HS.folk.length }; }""")
    w.until(g, "HS.folk.length === 5", 400); hour(w, .3, 30)
    d = [p.evaluate(WALK) for p in (h, g)]
    said = [p.evaluate("s => LOGGED(s)", c['line']) for p in (h, g)]
    w.check('one of the town dies in the host\'s game: both are told, and on both pages they lie where they fell', c['left'] == 5 and said == [True, True] and len(d[0]) == 1 and len(d[1]) == 1 and all(q[0]['k'] == 'dead' and q[0]['act'] == 'fall' and q[0]['carry'] is None for q in d) and near(d[1][0]['x'], c['at'][0], 6) and near(d[1][0]['y'], c['at'][1], 6) and g.evaluate("HS.folk.length") == 5, [c, d, said])
    put(g, c['at'][0] - 40, c['at'][1] + 20); hour(w, .3, 10)
    w.shot(g, 'together9_body.png')
    hour(w, .3, LV['lie'] + LV['fade'] + 60)
    e = [p.evaluate(WALK) for p in (h, g)]
    w.check('for a while (%d ticks, and a fading): then nothing lies there, on either page' % LV['lie'], e == [[], []], e)
    over(w)

# ---------------------------------------------------------------- blow
if 'blow' in PARTS:
    w, h, g = begin()
    K = h.evaluate("BALANCE_CONFIG.hearts"); M, HT = K['mor'], K['hurt']
    # (one of the town stands in the street, another beside them, a third well off; everyone at 60)
    a = h.evaluate("""() => { const F = HS.folk, m = hMid(), y = HPLAN.walk; for (const f of F) f.mor = 60; PUT(F[0], m - 40, y); PUT(F[1], m - 10, y + 6); for (let i = 2; i < F.length; i++) PUT(F[i], m + 150 + i * 14, y + 8);
      return { n: F[0].n, at: [F[0].x, F[0].y], far: [F[2].x, F[2].y], n2: F[2].n, folk: F.length, line: F[0].n + " has been hurt by a warden's blow." }; }""")
    hour(w, .3, 40)
    R = g.evaluate("(() => { const K = HKIT[HU.cmd.kit]; return K.reach + (K.lunge ? K.lunge * 3 : 0); })()")
    HOST = "() => { const F = HS.folk, f = F[0]; return { reel: f.reel | 0, act: f.act, face: f.face, mor: F.slice(0, 3).map(hMorOf), hurt: hHurt(f), by: f.hurtBy || '', folk: F.length, said: LOGGED(%s) }; }" % json.dumps(a['line'])
    FRIEND = "() => { const f = HS.folk[0]; return { n: f.n, act: f.act, words: hFolkDoing(f)[1], folk: HS.folk.length, said: LOGGED(%s), role: COOP.permission }; }" % json.dumps(a['line'])
    put(g, a['at'][0] - (R - 2), a['at'][1]); hour(w, .3, 20)
    swing(g)
    ok = w.until(h, "HS.folk[0].reel > 0", 80, 2); w.run(6, 2)
    b = [h.evaluate(HOST), g.evaluate(FRIEND)]
    print('    the host:', json.dumps(b[0]), '\n    a friend:', json.dumps(b[1]), flush=True)
    w.check("a partner's blow on one of the town is the town's to count: felt by them (%d) and by who stood near and saw it (%d), not by who was far off" % (M['hit'], M['saw']), ok and b[1]['role'] == 'partner' and b[0]['mor'] == [60 - M['hit'], 60 - M['saw'], 60], b)
    w.check('they reel from it, turned to the friend who struck them, on both pages; not hurt by the one blow, and nothing is said of it', b[0]['reel'] > 0 and b[0]['act'] == 'reel' and b[0]['face'] == -1 and b[1]['n'] == a['n'] and b[1]['act'] == 'reel' and b[1]['words'] == 'reeling from a blow' and not b[0]['hurt'] and not b[0]['said'] and not b[1]['said'], b)
    w.shot(g, 'together9_blow.png')
    w.until(h, "!(HS.folk[0].reel > 0)", 120, 2)
    swing(g)
    ok = w.until(h, "hHurt(HS.folk[0])", 80, 2); hour(w, .3, 60)
    c = [h.evaluate(HOST), g.evaluate(FRIEND)]
    w.check('a second blow soon after hurts them: both games are told, and the friend\'s page says they are hurt', ok and c[0]['by'] == 'blow' and c[0]['mor'][0] == max(0, 60 - 2 * M['hit'] - M['hurt']) and c[0]['said'] and c[1]['said'] and c[1]['words'].startswith('hurt: '), c)
    for _ in range(4):
        w.until(h, "!(HS.folk[0].reel > 0)", 120, 2); swing(g); w.until(h, "HS.folk[0].reel > 0", 80, 2)
    hour(w, .3, 40)
    d = [h.evaluate(HOST), g.evaluate(FRIEND)]
    w.check('four more: they are never killed by it', d[0]['folk'] == a['folk'] and d[1]['folk'] == a['folk'] and d[1]['n'] == a['n'], d)
    # (a visitor: their blow is nobody's business but their own. HCO.seq counts what a friend's game has asked of the town)
    role(w, 'visitor')
    put(g, a['far'][0] - (R - 2), a['far'][1]); hour(w, .3, 20)
    seq0 = g.evaluate("HCO.seq")
    swing(g); hour(w, .3, 60)
    e = [h.evaluate("() => { const f = HS.folk[2]; return [f.n, f.reel | 0, hMorOf(f)]; }"), g.evaluate("[COOP.permission, HCO.seq]")]
    w.check("a visitor's blow on one of the town is no such thing: nothing is asked of the town, nobody reels, nothing is felt", e == [[a['n2'], 0, 60], ['visitor', seq0]], e)
    # (and should a visitor's game ask for it all the same, the town does not do it)
    g.evaluate("n => { sendTo(hCoHP(), { t: 'Hrpc', q: HCO.seq + 50, f: 'hHeartHit', a: [n] }); return 1; }", a['n2'])
    hour(w, .3, 30)
    f = h.evaluate("() => { const f = HS.folk[2]; return [f.n, f.reel | 0, hMorOf(f)]; }")
    w.check('and one a visitor\'s game asks for all the same is not done', f == [a['n2'], 0, 60], f)
    over(w)

# ---------------------------------------------------------------- rise
if 'rise' in PARTS:
    w, h, g = begin()
    RISEN = 'The town has risen against you: nobody will work, and the soldiers will not hear you.'
    DEAF = 'The town has risen: the soldiers will not hear you.'
    QUIET = 'The town is quiet again, and back at its work.'
    a = h.evaluate("""() => { const F = HS.folk, m = hMid(), y = HPLAN.walk; F.forEach((f, i) => PUT(f, m - 70 + i * 18, y + (i % 2) * 8)); INTICK(hRevoltStart); return { risen: hRevolt(), folk: F.length, post: HS.sq.filter((q, i) => HARMY.q[i] && HARMY.q[i].n).map(q => q.o) }; }""")
    hour(w, .3, 100)
    SEEN = "() => ({ risen: hRevolt(), riot: HS.folk.filter(f => f.act === 'riot').length, words: [...new Set(HS.folk.map(f => hFolkDoing(f)[1]))], at: HS.folk.map(f => Math.round(f.x)), said: [%s].map(LOGGED) })" % ', '.join(json.dumps(s) for s in (RISEN, DEAF, QUIET))
    b = [p.evaluate(SEEN) for p in (h, g)]
    hour(w, .3, 80)
    b2 = [p.evaluate(SEEN) for p in (h, g)]
    moved = [sum(1 for x0, x1 in zip(b[i]['at'], b2[i]['at']) if abs(x1 - x0) > 8) for i in (0, 1)]
    print('    the host:', json.dumps(b[0]), '\n    a friend:', json.dumps(b[1]), '\n    moved in 80 ticks:', moved, flush=True)
    w.check('the town rises in the host\'s game: nobody works, they are about the street with their fists up, and every squad is sent to its post', a['risen'] and b[0]['risen'] and b[0]['riot'] >= 6 and b[0]['words'] == ['will not work'] and all(o == 'post' for o in a['post']) and b[0]['said'][0] and moved[0] >= 5, [a, b[0], moved])
    w.check('on a friend\'s page it is the same: risen, fists up, "will not work", about the street, and the friend was told', b[1]['risen'] and b[1]['riot'] >= 6 and b[1]['words'] == ['will not work'] and b[1]['said'][0] and moved[1] >= 5, [b[1], moved])
    mx, wy = h.evaluate("[hMid() - 20, HPLAN.walk + 30]")
    put(g, mx, wy); hour(w, .3, 10)
    w.shot(g, 'together9_rising.png')
    # (the friend sounds the rally: asked of the town, and refused there with the reason; the host's own is refused the same)
    r = g.evaluate("hRally()"); hour(w, .3, 30)
    c = [h.evaluate("[HARMY.rally > 0, HARMY.q.some(q => q.rally > HU.t), LOGGED(%s)]" % json.dumps(DEAF)), g.evaluate("LOGGED(%s)" % json.dumps(DEAF))]
    w.check('a rally the friend sounds is not heard by the squads, and the friend is told why', c == [[False, False, False], True], [r, c])
    r = h.evaluate("hRally()"); hour(w, .3, 10)
    c = h.evaluate("[HARMY.rally > 0, HARMY.q.some(q => q.rally > HU.t), LOGGED(%s)]" % json.dumps(DEAF))
    w.check("nor is the host's own, with the same word", r is False and c == [False, False, True], [r, c])
    # (quiet again)
    h.evaluate("() => { INTICK(hRevoltEnd); return 1; }")
    hour(w, .3, 120)
    d = [p.evaluate(SEEN) for p in (h, g)]
    w.check('quiet again in the host\'s game: on both pages nobody has their fists up, nothing says they will not work, and both are told', all(not q['risen'] and q['riot'] == 0 and 'will not work' not in q['words'] and q['said'][2] for q in d), d)
    over(w)

# ---------------------------------------------------------------- soul
if 'soul' in PARTS:
    w, h, g = begin()
    for p in (h, g):
        p.evaluate("() => { BALANCE_CONFIG.souls.on = 1; window.TOLD = []; const s0 = say; say = function (q) { TOLD.push(String(q)); return s0.apply(this, arguments); }; return 1; }")
    # (five of them in the street: one at a habit, one low and one glad walking the same way, one low standing, one as
    #  anyone. The rest stand apart)
    a = h.evaluate("""() => { const F = HS.folk, m = hMid(), y = HPLAN.walk; BALANCE_CONFIG.bell.every = 1e9; for (const f of F) Object.assign(f, { cc: 1e9, mor: 60, habit: null, afraid: 0, wary: 0, free: 1 });
      for (let i = 5; i < F.length; i++) PUT(F[i], m + 150 + i * 10, y + 16);
      PUT(F[0], m - 160, y); F[0].habit = { k: 'whittle', t: 5000, x: F[0].x, y: F[0].y, on: 0 };
      PUT(F[1], m - 120, y); F[1].mor = 10; hGo(F[1], m + 120, y); PUT(F[2], m - 120, y + 8); F[2].mor = 95; hGo(F[2], m + 120, y + 8);
      PUT(F[3], m - 190, y); F[3].mor = 10; PUT(F[4], m - 220, y); return F.slice(0, 5).map(f => f.n); }""")
    hour(w, .3, 60)
    SEE5 = "() => HS.folk.slice(0, 5).map(f => ({ n: f.n, x: Math.round(f.x), act: f.act }))"
    b = [p.evaluate(SEE5) for p in (h, g)]
    print('    the host:', json.dumps(b[0]), '\n    a friend:', json.dumps(b[1]), flush=True)
    WANT = ['whittle', 'trudge', 'spring', 'sulk', '']
    w.check("in the host's game: one whittles, the low one trudges, the glad one steps out, the low one standing has folded arms", [q['act'] for q in b[0]] == WANT and [q['n'] for q in b[0]] == a, b[0])
    w.check("on a friend's page each of them is at the same, where the host has them", [q['act'] for q in b[1]] == WANT and [q['n'] for q in b[1]] == a and all(near(b[0][i]['x'], b[1][i]['x'], 25) for i in range(5)), b[1])
    put(g, b[1][0]['x'] + 20, h.evaluate("HPLAN.walk") + 30); hour(w, .3, 10)
    w.shot(g, 'together9_souls.png')
    # (the friend speaks to the low one, and to the one who is as anyone: the words are made on the friend's page, which is
    #  not told how each is in themselves, and reads it from how they walk and stand. k: which third of the day's words)
    WORD = """([i, k]) => { const f = HS.folk[i], s0 = f.seed, d3 = Math.floor(worldDays() * 3); f.seed = 3 * (Math.ceil(d3 / 3) + 2) + k - d3; TOLD.length = 0; hFolkTalk(f); f.seed = s0; const said = TOLD[0] || ''; return [said.slice(f.n.length + 2), HSOUL_SAY.low.includes(said.slice(f.n.length + 2)), said.startsWith(f.n + ': ')]; }"""
    c = [[p.evaluate(WORD, [i, 2]) for i in (1, 3, 4)] for p in (h, g)]
    print('    spoken to:', json.dumps(c), flush=True)
    w.check('spoken to on either page, the low ones say what the low say, and the same words on both; the other does not', all(q[0][1] and q[0][2] and q[1][1] and not q[2][1] and q[2][2] for q in c) and c[0][0][0] == c[1][0][0] and c[0][1][0] == c[1][1][0], c)
    # (an enemy by the last of them: they run, and then wait for it to be gone, on both pages)
    h.evaluate("""() => { const f = HS.folk[4], u = hRaider('brute', f.x - 40, f.y, 3, 0, 2, 1, { name: 'Grim' }); u.brain = null; u.x = u.px = f.x - 40; u.y = u.py = f.y; u.maxhp = u.hp = 1e6; u.safeT = HU.t + 1e9; window.U1 = u; hGridBuild(); return 1; }""")
    hour(w, .3, 20)
    d = [p.evaluate("() => { const f = HS.folk[4]; return [f.act, Math.round(f.x), hFolkDoing(f)[1]]; }") for p in (h, g)]
    hour(w, .3, 150)
    e = [p.evaluate("() => { const f = HS.folk[4]; return [f.act, Math.round(f.x), hFolkDoing(f)[1]]; }") for p in (h, g)]
    print('    an enemy near:', json.dumps([d, e]), flush=True)
    w.check('an enemy 40 px from one of them: they run from it on both pages, and are said to be keeping clear of danger', all(q[0] == 'flee' and q[2] == 'keeping clear of danger' for q in d) and near(d[0][1], d[1][1], 25), d)
    w.check('and then wait where they are, turned to it, on both pages', all(q[0] == 'wary' and q[2] == 'waiting for it to be gone' for q in e) and near(e[0][1], e[1][1], 6) and e[0][1] - d[0][1] > 20, e)
    h.evaluate("() => { U1.gone = true; return 1; }")
    over(w)

# ---------------------------------------------------------------- king
if 'king' in PARTS:
    w, h, g = begin()
    NO = 'The town has a king now: the ruling of it is no longer yours.'
    for p in (h, g):
        p.evaluate("() => { BALANCE_CONFIG.king.on = 1; window.LOGN = s => TOWN.log.reduce((a, e) => a + (e.text === s ? e.n || 1 : 0), 0); return 1; }")
    far = h.evaluate("() => { const A = hClaim(); let x = A.cx; while (hClaimGap(x, A.cy) < BALANCE_CONFIG.king.near + 240) x += 4; return [x, A.cy]; }")
    home = h.evaluate("[hMid() + 40, HPLAN.walk + 30]")
    # (the host far away and the friend at home: nothing is counted. Both away: it is)
    put(h, far[0], far[1]); put(g, home[0], home[1]); hour(w, .3, 60)
    a1 = h.evaluate("[HS.throne.away, hKingNear()]")
    put(g, far[0], far[1] + 30); hour(w, .3, 60)
    a2 = h.evaluate("[HS.throne.away, hKingNear()]")
    a3 = g.evaluate("[HS.throne.away, HS.throne.on]")
    print('    left to itself:', json.dumps([a1, a2, a3]), flush=True)
    w.check("the count is the host's: with a friend at home there is none, though the host is far away; with everyone away it runs, and is not told", a1 == [0, True] and a2[0] >= 20 and a2[1] is False and a3 == [0, 0], [a1, a2, a3])
    # (its time is up: the one longest in the town is crowned, in the host's own tick)
    who = h.evaluate("() => { const F = HS.folk; F.forEach((f, i) => { f.day0 = 3 + i; }); F[2].day0 = 1; HS.throne.away = hKingNeed() - 1; return [F[2].n, F.length]; }")
    hour(w, .3, 60)
    CROWNED = "While its warden was away, the town crowned " + who[0] + " its king. The ruling of it is the king's now."
    SEEK = "() => ({ on: HS.throne.on, k: HS.throne.k, g: HS.throne.g, folk: HS.folk.length, has: HS.folk.some(f => f.n === " + json.dumps(who[0]) + "), court: hCourt().map(f => [f.n, f.court, hTradeOf(f)]), said: LOGN(" + json.dumps(CROWNED) + ") })"
    b = [p.evaluate(SEEK) for p in (h, g)]
    print('    the host:', json.dumps(b[0]), '\n    a friend:', json.dumps(b[1]), flush=True)
    w.check("crowned in the host's game: the one longest there, off the roll, a king and two guards, and the town is told", b[0]['on'] == 1 and b[0]['k'][0] == who[0] and b[0]['folk'] == who[1] - 1 and not b[0]['has'] and [q[1:] for q in b[0]['court']] == [[1, 'king'], [2, 'guard'], [2, 'guard']] and b[0]['said'] == 1, b[0])
    w.check("a friend's game has the same king and the same guards, the one crowned is off its roll too, and the friend was told", b[1]['on'] == 1 and b[1]['k'] == b[0]['k'] and b[1]['g'] == b[0]['g'] and b[1]['folk'] == b[0]['folk'] and not b[1]['has'] and b[1]['court'] == b[0]['court'] and b[1]['said'] == 1, b[1])
    # (both come home: the three walk the town, and are where the host has them on the friend's page)
    put(h, home[0], home[1]); put(g, home[0] + 20, home[1]); hour(w, .3, 240)
    AT = "() => hCourt().map(f => [Math.round(f.x), Math.round(f.y), f.act, f.in | 0])"
    c0 = [p.evaluate(AT) for p in (h, g)]
    h.evaluate("() => { const K = hCourt()[0]; K.wt = 0; K.go = 1; hGo(K, K.x < hMid() ? hMid() + 150 : hMid() - 150, HPLAN.walk); return 1; }")
    hour(w, .3, 200)
    c = [p.evaluate(AT) for p in (h, g)]
    print('    where they are:', json.dumps([c0, c]), flush=True)
    w.check("on a friend's page the king and his guards are where the host has them, as they walk", all(near(c[0][i][0], c[1][i][0], 25) and near(c[0][i][1], c[1][i][1], 25) and c[1][i][2:] == c[0][i][2:] for i in range(3)) and [q[2] for q in c[1]] == ['reign', 'ward', 'ward'] and abs(c[0][0][0] - c0[0][0][0]) > 30 and abs(c[1][0][0] - c0[1][0][0]) > 30, [c0, c])
    put(g, c[1][0][0] + 24, c[1][0][1] + 30); hour(w, .3, 10)
    w.shot(g, 'together9_king.png')
    # (the friend sounds the rally: asked of the town, and refused where it runs; then tries to raise a building: refused on
    #  their own page, before anything is asked)
    n0 = [p.evaluate("LOGN(%s)" % json.dumps(NO)) for p in (h, g)]
    r1 = g.evaluate("hRally()"); n1 = g.evaluate("LOGN(%s)" % json.dumps(NO)); hour(w, .3, 30)
    d1 = [h.evaluate("[HARMY.rally > 0, HARMY.q.some(q => q.rally > HU.t), LOGN(%s)]" % json.dumps(NO)), g.evaluate("LOGN(%s)" % json.dumps(NO))]
    r2 = g.evaluate("hUpgrade(Object.keys(HS.lots).find(k => HS.lots[k].lv > 0))"); n2 = g.evaluate("LOGN(%s)" % json.dumps(NO)); hour(w, .3, 30)
    d2 = [p.evaluate("[HS.queue.length, Object.keys(HS.lots).filter(k => HS.lots[k].up).length]") for p in (h, g)]
    print('    asked of the town:', json.dumps([n0, r1, n1, d1, r2, n2, d2]), flush=True)
    w.check('a rally the friend sounds is asked of the town and refused there: no squad hears it, and the reason comes back to the friend alone', n0 == [0, 0] and n1 == 0 and d1 == [[False, False, 0], 1], [n0, r1, n1, d1])
    w.check("a building the friend would raise is refused on the friend's own page, with the reason, and nothing is begun in either game", r2 is False and n2 == 2 and d2 == [[0, 0], [0, 0]], [r2, n2, d2])
    # (the king's own morning: one thing is begun, in both games, and both are told)
    h.evaluate("() => { Object.assign(HS.stock, { wood: 600, stone: 600, food: 600, iron: 200 }); HS.throne.did = 0; return 1; }")
    hour(w, .3, 60)
    SEEB = "() => ({ up: Object.keys(HS.lots).filter(k => HS.lots[k].up).map(k => HS.lots[k].k), told: TOWN.log.filter(e => e.text.indexOf(\"By the king's order\") === 0).map(e => e.text), did: HS.throne.did, day: hTownDay() })"
    e = [p.evaluate(SEEB) for p in (h, g)]
    print('    his morning:', json.dumps(e), flush=True)
    w.check("what the king decides in the morning is begun in the host's game and seen in the friend's, and both are told", len(e[0]['up']) == 1 and e[1]['up'] == e[0]['up'] and len(e[0]['told']) == 1 and e[1]['told'] == e[0]['told'] and e[0]['did'] == e[0]['day'], e)
    # (night: he is in his house on both pages, his guards at its door)
    hour(w, .8, 1200)
    f = [p.evaluate("() => { const d = hHomeDoor(hCourtHome()); return hCourt().map(q => [q.in | 0, Math.round(q.x - d[0]), Math.round(q.y - d[1])]); }") for p in (h, g)]
    print('    at night:', json.dumps(f), flush=True)
    w.check('at night the king is indoors on both pages, and his guards stand at his door on both', all(q[0][0] == 1 and q[1][0] == 0 and q[2][0] == 0 and all(abs(q[i][1]) <= 18 and abs(q[i][2]) <= 10 for i in (1, 2)) for q in f), f)
    over(w)

print('errors on the page: %d   checks that failed: %d' % (errs, bad))
sys.exit(1 if errs or bad else 0)
