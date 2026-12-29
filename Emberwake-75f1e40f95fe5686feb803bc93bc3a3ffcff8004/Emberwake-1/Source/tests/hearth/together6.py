# Together, the living town (16-hearth/99-alive.js): a friend's page shows the same town the host's does. Its weather and
# what the weather does, the water and who is in it, the grass underfoot, the street with its children, stalls, lamps,
# beasts and visitors, the bell, the town at its work, and the moments a building or the fire goes up; and the small life
# that is each page's own (97-small.js); the country as dark in the same places, and the fireside (56-fireside.js: the dog, the
# bedrolls, a warden sitting down); and what wants a warden in a raid, marked for a friend as well. Two pages joined by a wire
# worked by hand (helpers/wire.py).
#
# In parts, all of them by default: python3 tests/hearth/together6.py sky water street lamps bell work moments grass small fireside taken
import sys
import os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from wire import Wire
from hearth import TIP, TROUBLE

PARTS = sys.argv[1:] or ['sky', 'water', 'street', 'lamps', 'bell', 'work', 'moments', 'grass', 'small', 'fireside', 'taken']
bad = errs = 0


def over(w):
    global bad, errs
    for e in w.errs[:12]:
        print('   ' + e[:600])
    bad += w.bad
    errs += len(w.errs)
    w.close()


# nothing hostile about
CALM = "for (const u of HU.list) if (u.team !== 0) u.gone = true; HSITE.ambT = HU.t + 1e6; HBESTS.t = HU.t + 1e6; HWAY.beat = HU.t; 0"
# a town with a street worth looking at: homes with children in them, a farm of beasts, a forge, a market's worth of fire
STREET = """HS.fire = 5; HS.fuel = 1; for (const [k, v] of Object.entries({ '-1n': { k: 'house', lv: 3 }, '-2n': { k: 'house', lv: 3 }, '4n': { k: 'forge', lv: 2 }, '-3s': { k: 'farm', lv: 2 }, '3s': { k: 'farm', lv: 2 } })) { HS.lots[k] = Object.assign({ up: 0, b: 0, seed: 5, acc: 0 }, v); delete HS.ruins[k]; }
  for (const r of HRES) HS.stock[r] = 400; if (HS.life) HS.life.next = 1e9; hAssign(); hDirty(); 0"""
SAID = "HCOV.L.map(q => (q.n ? q.n + ': ' : '') + q.s)"
# every sound asked for from now on, by name
HEAR = "() => { window.__snd = {}; if (!window.__sfx0) { window.__sfx0 = sfx; sfx = function (n, cd) { window.__snd[n] = (window.__snd[n] || 0) + 1; return window.__sfx0(n, cd); }; } }"
SKY = "[HWX.k, r2(HWX.amt), r2(HWX.rain), r2(HWX.wind)]"
WHO = "() => { const n = {}; for (const e of HVIL.ppl) if (!e.gone) n[e.k] = (n[e.k] || 0) + 1; return n; }"


def put(page, x, y):
    page.evaluate("([x, y]) => { UI.open = null; const u = HU.cmd; u.x = u.px = x; u.y = u.py = y; u.mx = null; u.path = null; TOWN.snap = 1; hNearScan(); }", [x, y])


def role(w, gid, r):
    w.host.evaluate("([id, r]) => { COOP.peers.get(id).permission = r; sendTo(COOP.peers.get(id), { t: 'permission', permission: r }); }", [gid, r])
    w.pump()
    w.run(12)


# open ground well away from the town and from water, for a warden to stand on [x, y]; and clear of every place that keeps
# anyone (in one country in ten it lay in a den, and the wolves had more to say about it than the lightning)
OPEN = """(() => { const m = hMid(); for (let r = 900; r < 2200; r += 40) for (let a = 0; a < 24; a++) { const x = m + Math.cos(a / 12 * Math.PI) * r, y = 184 + Math.sin(a / 12 * Math.PI) * r * .7;
  if (!hInCountry(x, y, 120) || hColdAt(x, y) > .2 || hKindAt(x, y) !== HK.grass || HC.sites.some(s => Math.hypot(s.x - x, s.y - y) < s.r + 320) || (HC.wild || []).some(s => Math.hypot(s.x - x, s.y - y) < 260)) continue; let ok = 1; for (let i = -6; i <= 6 && ok; i++) for (let j = -6; j <= 6; j++) if (hKindAt(x + i * 16, y + j * 16) === HK.water || (abs(i) < 3 && abs(j) < 3 && hFree(x + i * 16, y + j * 16, 6, 0))) { ok = 0; break; } if (ok) return [x, y]; } return null; })()"""
# the deep water nearest the town, and dry ground on its shore: [x, y, x, y] (dry all round, slantwise too: two wardens set
# down on one spot push each other a step apart, and one of them could stand in the water then)
DEEP = """(() => { const C = HC, m = hMid(); let best = null, bd = 1e9; for (let j = 3; j < C.th - 3; j++) for (let i = 3; i < C.tw - 3; i++) { const o = j * C.tw + i; if (C.k[o] !== HK.water) continue; let all = 1;
  for (let a = -2; a <= 2 && all; a++) for (let b = -2; b <= 2; b++) if (C.k[o + a * C.tw + b] !== HK.water) { all = 0; break; } if (!all) continue; const x = C.x0 + i * 16 + 8, y = C.y0 + j * 16 + 8, d = Math.hypot(x - m, y - 184); if (d >= bd || hDepthAt(x, y) < 10) continue;   // (deep enough to swim in: 66-lands.js)
  let s = null; for (let r = 48; r < 170 && !s; r += 16) for (let a = 0; a < 16; a++) { const X = x + Math.cos(a / 8 * Math.PI) * r, Y = y + Math.sin(a / 8 * Math.PI) * r * .8; if (hInCountry(X, Y, 30) && [[0, 0], [20, 0], [-20, 0], [0, 16], [0, -16]].every(q => !hFree(X + q[0], Y + q[1], 6, 0)) && [...Array(25).keys()].every(q => hKindAt(X + (q % 5 - 2) * 14, Y + ((q / 5 | 0) - 2) * 14) !== HK.water && hDepthAt(X + (q % 5 - 2) * 14, Y + ((q / 5 | 0) - 2) * 14) <= 0)) { s = [X, Y]; break; } } if (s) { bd = d; best = [x, y, s[0], s[1]]; } } return best; })()"""

if 'sky' in PARTS:
    w = Wire(); h, g = w.host, w.guest
    h.evaluate(CALM)
    at = h.evaluate(OPEN); put(h, at[0], at[1]); put(g, at[0] + 40, at[1]); w.run(20)
    h.evaluate("HWX.k = 'rain'; HWX.nk = ''; HWX.amt = 1; HWX.t = 0; HWX.end = 1e9; 0"); w.run(40)
    a, b = h.evaluate(SKY), g.evaluate(SKY)
    w.check('rain on the host is rain on a friend, as heavy and as loud', b[0] == 'rain' and abs(b[1] - a[1]) < .06 and b[2] > .9 and abs(b[3] - a[3]) < .1, [a, b])
    g.evaluate("window.__lo = 9; const f0 = hWeatherTick; hWeatherTick = function () { f0(); window.__lo = Math.min(window.__lo, HWX.amt); }; 0")
    w.town()
    w.check('...and goes on falling when the town has been told again', g.evaluate("window.__lo") > .9, g.evaluate("window.__lo"))
    g.evaluate("window.hWxPick = () => 'storm'; HWX.t = 1e6; HWX.end = 0; 0"); w.run(60)
    w.check('the sky is the host\'s to change, never a friend\'s page', g.evaluate("[HWX.k, HWX.nk]") == ['rain', ''], g.evaluate("[HWX.k, HWX.nk]"))
    h.evaluate("HWX.nk = 'fog'; HWX.amt = .02; 0"); w.run(200)
    a, b = h.evaluate(SKY), g.evaluate(SKY)
    w.check('one weather passes into the next on both alike', a[0] == b[0] == 'fog' and abs(a[1] - b[1]) < .06, [a, b])
    # ---- the land is the same on both, and what it does to the sky: a thin mist at dawn stays thin on a friend's page
    # (each page works its land's three names out from what it was told at the door. These towns lie in a plain land, so ask afresh)
    keys = [p.evaluate("(() => { const on = [WT, WT_ON, WT_KEYS]; traitsInit(); const k = WT_KEYS.join(); [WT, WT_ON, WT_KEYS] = on; return k; })()") for p in (h, g)]
    h.evaluate("HWX.k = 'fog'; HWX.nk = ''; HWX.amt = .1; HWX.most = .4; HWX.t = 0; HWX.end = 1e9; 0"); w.run(420)
    a, b = h.evaluate(SKY), g.evaluate(SKY)
    w.check('the land\'s ways are the same on both pages, and a thin mist over the host\'s is as thin over a friend\'s', keys[0] == keys[1] and len(keys[0].split(',')) == 3 and a[0] == b[0] == 'fog' and abs(a[1] - .4) < .02 and abs(b[1] - .4) < .04, [keys, a, b])
    h.evaluate("HWX.most = 1; 0")
    # ---- each hears what falls where they stand: rain in the south, and in the cold north snow, which makes no sound
    COLD = "(() => { const C = HC; for (let j = 8; j < C.th; j += 3) for (let i = 8; i < C.tw - 8; i += 3) { const x = C.x0 + i * 16 + 8, y = C.y0 + j * 16 + 8; if (hColdAt(x, y) > .9 && hInCountry(x, y, 60) && hKindAt(x, y) !== HK.water && !hFree(x, y, 6, 0)) return [x, y]; } return null; })()"
    was = h.evaluate("[HU.cmd.x, HU.cmd.y]"); n = h.evaluate(COLD); put(h, *n)
    for k in ('rain', 'snow'):
        h.evaluate("k => { HWX.k = k; HWX.nk = ''; HWX.amt = 1; HWX.t = 0; HWX.end = 1e9; }", k); w.run(40)
        w.check(k + ' over the whole country: heard in the south, and silent where it falls as snow', h.evaluate("HWX.rain") == 0 and g.evaluate("HWX.rain") > .9, [h.evaluate("HWX.rain"), g.evaluate("HWX.rain")])
    put(h, *was)
    # ---- lightning: seen coming on both pages, and each warden is hurt in their own game, once
    BOLT = "([x, y]) => { if (typeof hWxBolt === 'function') hWxBolt(x, y); else HWX.hits.push({ x, y, t: 0, at: 66, pts: null }); }"
    LIFE = "(() => { const u = HU.cmd; u.hp = u.maxhp; u.inv = 0; HWD.hurtT = HU.t; return u.maxhp; })()"
    # (a strike lands a few steps from each warden, where no tree stands to draw it aside: dead under it nobody lives; its
    #  numbers are weather.py's)
    NEARBY = "([x, y]) => { for (const [dx, dy] of [[30, 0], [-30, 0], [0, 30], [0, -30], [21, 21], [-21, 21], [21, -21], [-21, -21]]) if (!hWxTallAt(x + dx, y + dy, 8)) return [x + dx, y + dy]; return [x + 30, y]; }"
    h.evaluate("HWX.k = 'storm'; HWX.nk = ''; HWX.amt = 1; HWX.t = 0; HWX.end = 1e9; HWX.boltT = 1e9; 0"); w.run(40)
    put(h, at[0] - 60, at[1]); put(g, at[0] + 60, at[1]); w.run(20)
    bh, bg = h.evaluate(NEARBY, [at[0] - 60, at[1]]), h.evaluate(NEARBY, [at[0] + 60, at[1]])
    MH = h.evaluate(LIFE); h.evaluate(BOLT, bh); w.run(80, 5); lostH = MH - h.evaluate("HU.cmd.hp"); w.run(60)
    h.evaluate(LIFE); MG = g.evaluate(LIFE); w.run(12); h.evaluate(BOLT, bg); w.run(20, 5)
    glow = g.evaluate("HWX.hits.filter(q => q.t < q.at).map(q => [r1(q.x), r1(q.y)])")
    w.check('a strike about to land on a friend glows on the ground before them', len(glow) == 1 and abs(glow[0][0] - bg[0]) < 2 and abs(glow[0][1] - bg[1]) < 2, [glow, bg])
    w.run(62, 5); lostG = MG - g.evaluate("HU.cmd.hp")
    w.check('...and hurts them as it hurts the host, once', 20 < lostH < 60 and abs(lostG - lostH) < 4, [lostH, lostG])
    w.run(60)
    w.check('...and the host, sixty steps off, not at all', h.evaluate("HU.cmd.maxhp - HU.cmd.hp") < .5, h.evaluate("HU.cmd.maxhp - HU.cmd.hp"))
    # (who the lightning looks for: any of the wardens. They are far apart now)
    town = h.evaluate("[hMid() + 30, HPLAN.fire + 30]"); put(h, *town); w.run(20)
    n = h.evaluate("""() => { let a = 0, b = 0, cu = hCoPeers()[0].cu, u = HU.cmd; const hold = [HU.cmd.hp]; for (let i = 0; i < 90; i++) { HWX.hits.length = 0; HWX.boltT = 1; hWeatherTick(); const q = HWX.hits[0]; if (!q) continue; if (hypot(q.x - cu.x, q.y - cu.y) < 260) a++; if (hypot(q.x - u.x, q.y - u.y) < 260) b++; } HWX.hits.length = 0; HWX.boltT = 1e9; return [a, b]; }""")
    w.check('lightning falls about a friend out in the storm as it does about the host', n[0] >= 15 and n[1] >= 15, n)
    g.evaluate("HWX.hits.length = 0; 0"); w.pump(); g.evaluate("HWX.hits.length = 0; 0")
    # ---- a tornado
    put(h, at[0] - 100, at[1]); w.run(20); g.evaluate(LIFE)
    h.evaluate("([x, y]) => { HWX.tor = { x, y, s: 1, t: 700, life: 6000, a: 0, p: 4 }; }", [at[0] + 160, at[1]]); w.run(30)
    a, b = [p.evaluate("HWX.tor && [r1(HWX.tor.x), r1(HWX.tor.y), r2(HWX.tor.s), HWX.tor.p]") for p in (h, g)]
    w.check('a tornado is seen by a friend, where it is and as strong as it is', bool(b) and abs(a[0] - b[0]) < 12 and abs(a[1] - b[1]) < 12 and abs(a[2] - b[2]) < .1 and a[3] == b[3] == 4, [a, b])
    h.evaluate("() => { const T = HWX.tor, cu = hCoPeers()[0].cu; T.x = cu.x + 6; T.y = cu.y; }"); w.run(40, 5)
    w.check('...and is no picture: it takes hold of whoever it reaches', g.evaluate("HU.cmd.maxhp - HU.cmd.hp") > 1, g.evaluate("r1(HU.cmd.maxhp - HU.cmd.hp)"))
    h.evaluate("HWX.tor = null; 0"); w.run(30)
    w.check('...and is gone from both when it is gone', g.evaluate("!HWX.tor"))
    # ---- what it tears off a building flies in a friend's game too (65-whirlwind.js hTorTear tells them where); and the
    # ground is as wet for a friend as for the host, and as long dry (65-wet-ground.js). (It is storming still: the
    # ground goes on getting a little wetter as the pages run)
    h.evaluate("([x, y]) => { HS.mud = .5; HS.dry = 1.5; sendAll({ t: 'Htorn', x, y, w: 60 }); }", [at[0], at[1] + 40]); w.run(30)
    b = g.evaluate("[r2(HS.mud || 0), r2(HS.dry || 0), HTOR.deb.length]")
    w.check('what a tornado tears off a building flies in a friend\'s game too; and the ground is as wet for them, and as long dry', abs(b[0] - .5) < .03 and abs(b[1] - 1.5) < .1 and b[2] > 0, b)
    h.evaluate("HS.mud = 0; HS.dry = 0; 0"); w.run(20)
    # ---- who only looks on cannot be touched by any of it; nor does a burn from before go on (they may have been in the grass
    # the lightning set alight: it burned them a little longer, though nothing was to touch them)
    role(w, 'g1', 'spectator'); MG = g.evaluate(LIFE); g.evaluate("hStatus(HU.cmd, 'burn', 90, null, { bd: 2 }); 0"); xy = g.evaluate("[HU.cmd.x, HU.cmd.y]"); h.evaluate(BOLT, xy); w.run(90, 5)
    w.check('a spectator is not struck, nor burned any further', g.evaluate("HU.cmd.maxhp - HU.cmd.hp") < .5 and g.evaluate("HU.cmd.st") == 'idle', g.evaluate("[HU.cmd.hp, HU.cmd.st]"))
    over(w)

if 'water' in PARTS:
    w = Wire(); h, g = w.host, w.guest
    h.evaluate(CALM)
    at = h.evaluate(DEEP); put(h, at[2], at[3]); put(g, at[2], at[3]); w.run(30)
    # (whoever is drawn with only their head above the water, in one picture: swimming, not wading in the shallows)
    DRAWN = "() => { const L = new Set(), f0 = hSwimDraw; hSwimDraw = function (c, u, ...a) { const W = a[3] || hSwimOf(u) || HSWIM; if (W.in) L.add(u === HU.cmd ? 'me' : u.onlineName || u.name || '?'); return f0(c, u, ...a); }; try { render(1); render(1); } finally { hSwimDraw = f0; } return [...L]; }"
    w.check('(nobody swims on the shore)', h.evaluate(DRAWN) == [] and g.evaluate(DRAWN) == [], [h.evaluate(DRAWN), g.evaluate(DRAWN)])
    put(g, at[0], at[1]); w.run(24)
    w.check('a friend who goes into deep water swims', g.evaluate("HSWIM.in") is True and g.evaluate(DRAWN) == ['me'], [g.evaluate("HSWIM.in"), g.evaluate(DRAWN)])
    w.check('...and is seen swimming by the host', h.evaluate(DRAWN) == ['GUESTB'], h.evaluate(DRAWN))
    put(g, at[2], at[3]); w.run(24)
    w.check('...until they are out of it', g.evaluate("HSWIM.in") is False and h.evaluate(DRAWN) == [], [g.evaluate("HSWIM.in"), h.evaluate(DRAWN)])
    put(h, at[0], at[1]); w.run(24)
    w.check('the host swimming is seen swimming by a friend', g.evaluate(DRAWN) == ['HOSTA'], g.evaluate(DRAWN))
    # (SPACE treads water: it is told to the others with where each warden is, and they see it)
    TREAD = "(() => hCoWardens().map(q => [q.u.trd | 0, q.u.sw ? q.u.sw.tread : -1]))()"
    h.evaluate("keys.Space = true; 0"); w.run(30)
    w.check('the host treading water is seen treading it by a friend', h.evaluate("HSWIM.tread") == 1 and g.evaluate(TREAD) == [[1, 1]], [h.evaluate("HSWIM.tread"), g.evaluate(TREAD)])
    h.evaluate("keys.Space = false; 0"); w.run(30)
    w.check('...and seen to stop', h.evaluate("HSWIM.tread") == 0 and g.evaluate(TREAD) == [[0, 0]], [h.evaluate("HSWIM.tread"), g.evaluate(TREAD)])
    put(h, at[2], at[3]); put(g, at[0], at[1]); w.run(20); g.evaluate("keys.Space = true; 0"); w.run(30)
    w.check('a friend treading water is seen treading it by the host', g.evaluate("HSWIM.tread") == 1 and h.evaluate(TREAD) == [[1, 1]], [g.evaluate("HSWIM.tread"), h.evaluate(TREAD)])
    g.evaluate("keys.Space = false; 0"); put(g, at[2], at[3]); w.run(20)
    put(h, at[2], at[3]); put(g, at[0], at[1]); w.run(260)
    w.check('a friend who floats still for four seconds goes under', g.evaluate("HU.cmd.st === 'down' || !!HWD.fall") is True and h.evaluate("hCoPeers()[0].cu.st") == 'down', [g.evaluate("[HU.cmd.st, HWD.fall, HSWIM.sink]"), h.evaluate("hCoPeers()[0].cu.st")])
    # (nobody can get them out of there, so they are not kept waiting for it as the fallen on dry land are)
    up = 0
    while up < 420 and g.evaluate("HU.cmd.st === 'down' || !!HWD.fall || UI.open === 'hdead'"):
        w.run(20); up += 20
        if g.evaluate("UI.open === 'hdead'"):
            break
    w.check('...and is not left lying there for a hand that cannot come', up <= 300, up)
    over(w)
    w = Wire(); h, g = w.host, w.guest
    h.evaluate(CALM); role(w, 'g1', 'spectator')
    at = h.evaluate(DEEP); put(g, at[0], at[1]); w.run(260)
    w.check('a spectator does not drown', g.evaluate("HU.cmd.st") == 'idle' and not g.evaluate("!!HWD.fall"), g.evaluate("[HU.cmd.st, HWD.fall]"))
    over(w)

if 'street' in PARTS:
    w = Wire(setup=STREET); h, g = w.host, w.guest
    h.evaluate(CALM); w.run(260)
    a, b = h.evaluate(WHO), g.evaluate(WHO)
    w.check('by day the children play in the street on both pages', a.get('kid', 0) >= 2 and b.get('kid') == a.get('kid'), [a, b])
    w.check('the stalls are kept, and their goods out, on both', a.get('keep', 0) >= 1 and b.get('keep') == a.get('keep'), [a, b])
    N = "HVIL.ppl.filter(e => e.k === 'keep' && e.st === 'sell').length"
    w.until(g, N + ' > 0', 900)
    lab = g.evaluate("() => { const p = hVilProps().find(q => q.stall !== undefined && hVilStallOpen(q)); if (!p) return null; const u = HU.cmd; u.x = u.px = p.x; u.y = u.py = p.y + 10; hNearScan(); return HWD.near && HWD.near.label; }")
    w.check('...and a friend can look one over', lab == 'look over the stall', lab)
    KINDS = "HANIM.list.map(a => a.k).sort().join(' ')"
    w.check("the yards' beasts are there on both", len(h.evaluate(KINDS)) > 8 and h.evaluate(KINDS) == g.evaluate(KINDS), [h.evaluate(KINDS), g.evaluate(KINDS)])
    h.evaluate("hVilCart('wood'); 0"); w.run(30)
    w.check('a cart come in off the roads comes up the street on both', g.evaluate(WHO).get('cart', 0) == 1, g.evaluate(WHO))
    h.evaluate("hVilFest(); 0"); w.run(60)
    w.check('a festival is held on both', h.evaluate("hVilFestOn()") and g.evaluate("hVilFestOn()") and g.evaluate("HVIL.ppl.some(e => e.k === 'kid' && e.act === 'dance')"), [h.evaluate("HVIL.fest"), g.evaluate("HVIL.fest")])
    h.evaluate("HVIL.fest = 0; 0"); w.run(30)
    w.check('...and ends on both', g.evaluate("HVIL.fest") == 0, g.evaluate("HVIL.fest"))
    # ---- whoever comes up the road
    h.evaluate("hEvStart('peddler'); 0")
    came = w.until(g, "HVIL.ppl.some(e => e.k === 'visit' && e.ev === 'peddler' && e.st === 'wait')", 1500)
    w.check('a peddler comes up the road on both', came, g.evaluate(WHO))
    w.until(h, "HS.life.ev && HS.life.ev.told", 600); w.run(330)
    n = g.evaluate("TOWN.log.filter(q => /^A peddler stands/.test(q.text)).map(q => q.n || 1)")
    w.check('...and a friend is told of it once', n == [1], n)
    r = g.evaluate("""() => { const e = HVIL.ppl.find(q => q.k === 'visit' && q.st === 'wait'); if (!e) return ['nobody waits']; const u = HU.cmd; u.x = u.px = e.x + 4; u.y = u.py = e.y + 6; hNearScan(); const N = HWD.near; if (!N || !/peddler/.test(N.label)) return [N && N.label]; TOWN.ask = null; N.act(); const A = TOWN.ask; TOWN.ask = null; return ['spoken', !!A, A ? (A.opts || []).length : 0]; }""")
    w.check('...and shows a friend the bargains, as it would anyone in the town (nobody is told to fetch the host)', r[0] == 'spoken' and r[1] is True and r[2] >= 2, r)
    h.evaluate("hEvEnd('The peddler goes.'); 0"); w.run(330)
    w.check('...and goes from both', g.evaluate("!HVIL.ppl.some(e => e.k === 'visit' && !e.gone && e.st !== 'home')"), g.evaluate(WHO))
    over(w)

if 'lamps' in PARTS:
    w = Wire(setup=STREET); h, g = w.host, w.guest
    h.evaluate(CALM); w.run(60); h.evaluate("G.clock = .66; 0")
    LIT = "[hVilLamps().filter(l => HVIL.lit[l.id]).length, hVilLamps().length]"
    w.until(g, "hVilCount('lamp') > 0", 300)
    w.check('at dusk the lamplighter goes round on both', h.evaluate(WHO).get('lamp') == 1 and g.evaluate(WHO).get('lamp') == 1, [h.evaluate(WHO), g.evaluate(WHO)])
    w.until(g, "hVilLamps().filter(l => HVIL.lit[l.id]).length >= 3", 1200)
    a, b = h.evaluate(LIT), g.evaluate(LIT)
    w.check('...and the lamps are lit on both', b[0] >= 3 and a[0] >= 3, [a, b])
    w.check('the watch walks the street on both', h.evaluate(WHO).get('watch') == 1 and g.evaluate(WHO).get('watch') == 1, [h.evaluate(WHO), g.evaluate(WHO)])
    # ---- the town changes under them: a house goes up, and nobody in the street is any the wiser
    ids = g.evaluate("HVIL.ppl.filter(e => !e.gone).map(e => e.id).sort()"); lit = g.evaluate("Object.keys(HVIL.lit).length")
    h.evaluate("HS.lots['5n'] = { k: 'house', lv: 1, up: 0, b: 0, seed: 9, acc: 0 }; delete HS.ruins['5n']; hDirty(); hAssign(); 0"); w.run(70)
    r = g.evaluate("[!!HS.lots['5n'], HVIL.ppl.filter(e => !e.gone).map(e => e.id).sort(), Object.keys(HVIL.lit).length]")
    w.check("a house goes up: a friend's street keeps its people and its lights", r[0] and set(ids) <= set(r[1]) and r[2] >= lit, [ids, lit, r])
    over(w)

if 'bell' in PARTS:
    w = Wire(setup=STREET); h, g = w.host, w.guest
    h.evaluate(CALM); w.run(200)
    # (without this the tick that asks whether anything is there would let it go quiet again)
    h.evaluate("window.__hold = 1; const f0 = hDefTick; hDefTick = function () { if (window.__hold) HDEF.foeT = TOWN.t; f0(); }; 0")
    h.evaluate(HEAR); g.evaluate(HEAR); w.run(420, 5)
    a, b = h.evaluate("window.__snd.bell | 0"), g.evaluate("window.__snd.bell | 0")
    w.check('the bell rung in the town is heard by a friend, stroke for stroke', a >= 4 and b == a, [a, b])
    w.check('...and seen to swing', g.evaluate("HDEF.sw0 > 0 && HDEF.on === 1"), g.evaluate("[HDEF.on, HDEF.swing]"))
    w.check('...and the market shuts, and the children go in, on both', g.evaluate("hVilMarket()") is False and g.evaluate("HVIL.ppl.every(e => (e.k !== 'kid' && e.k !== 'keep') || e.gone || e.st === 'home')"), [h.evaluate(WHO), g.evaluate(WHO)])
    h.evaluate("window.__hold = 0; HDEF.foeT = -9999; 0"); w.run(300, 5)
    a, b = h.evaluate("window.__snd.bellhi | 0"), g.evaluate("window.__snd.bellhi | 0")
    w.check('the all clear is heard as well', a == 2 and b == 2 and g.evaluate("HDEF.on") == 0, [a, b])
    over(w)

if 'work' in PARTS:
    # (two at the forge, two in a field, the rest with nothing to do; work for all of them, and room in the store for it)
    w = Wire(setup=STREET + "; HS.stock.iron = 20; HS.stock.food = 40; for (let i = 0; i < 6; i++) hFolkCome(); HS.folk.forEach((f, i) => { if (i < 2) { f.job = '4n'; f.st = 'start'; } else if (i < 4) { f.job = '-3s'; f.st = 'start'; } else hJobFreeOne(f); }); 0"); h, g = w.host, w.guest
    h.evaluate(CALM); a = h.evaluate("hLotAt('4n')"); put(h, a[0] - 20, a[1] + 30); put(g, a[0] + 20, a[1] + 30); w.run(60); h.evaluate("HVIL.fest = 0; 0")
    w.until(h, "HS.folk.slice(0, 2).every(f => f.st === 'field')", 900); w.run(120); h.evaluate("HVIL.fest = 0; 0")
    # (some smiths are at the bellows most of a minute: listened to until each page has heard two blows, or for as long as three such spells)
    h.evaluate(HEAR); g.evaluate(HEAR)
    for _ in range(3):
        w.run(700); a, b = h.evaluate("window.__snd"), g.evaluate("window.__snd")
        if min(a.get('anvil', 0), b.get('anvil', 0)) >= 2: break
    w.check('the forge at work is heard by whoever stands by it, on both pages', a.get('anvil', 0) >= 2 and b.get('anvil', 0) >= 2, [a, b])
    # ---- what each of them is said to be doing, and how they look at it, hour by hour
    LOOK = "() => HS.folk.map(f => [f.n, hFolkDoing(f).join(', '), hMarkOf(f), !!hEating(f), !!hLanternOn(f)])"
    seen, off = set(), []
    for clock in (.3, .4, .57, .6, .72, .8):
        h.evaluate("c => { G.clock = c; }", clock); w.run(150)
        h.evaluate("() => { for (const P of hCoPeers()) hCoSendFolk(P); }"); w.pump(); A, B = h.evaluate(LOOK), g.evaluate(LOOK)
        seen |= {q[1] for q in A}; off += [[clock, p, q[1:]] for p, q in zip(A, B) if p != q]
    w.check('what each of the town is doing is said alike on both, from morning to night', len(seen) >= 5 and not off, [len(seen), off[:4]])
    # ---- two who stand talking
    h.evaluate("G.clock = .3; 0"); w.run(200)
    h.evaluate("() => { HVIL.fest = 0; const F = HS.folk.slice(4, 6), [a, b] = F; for (const f of F) { f.st = 'idle'; f.fetch = 0; f.in = 0; f.out = 0; f.carry = null; f.shop = 0; f.wait = 1e6; f.t = 0; } b.x = b.px = a.x + 12; b.y = b.py = a.y; hGo(a, a.x, a.y); hGo(b, b.x, b.y); a.chat = b; b.chat = a; a.ct = b.ct = 900; }")
    BUB = "() => { let n = 0; const f0 = hVilBubble; hVilBubble = function (...a) { n++; return f0(...a); }; try { render(1); } finally { hVilBubble = f0; } return n; }"
    x = h.evaluate("(() => { const f = HS.folk.find(q => q.chat); return [f.x, f.y]; })()"); put(h, x[0], x[1] + 40); put(g, x[0], x[1] + 40); w.run(30); a = b = 0
    for _ in range(6):
        w.run(30); a += h.evaluate(BUB); b += g.evaluate(BUB)
    w.check('two who stand talking are seen to talk on both', a >= 2 and b >= 2, [a, b])
    # ---- a friend goes by, and is waved to
    g.evaluate("() => { const f = HS.folk.find(q => !q.in && !q.out && !q.job) || HS.folk[0], u = HU.cmd; u.x = u.px = f.x - 24; u.y = u.py = f.y + 4; u.mx = null; u.path = null; keys.KeyD = true; }")
    waved = 0
    for _ in range(12):
        w.run(4, 4); waved |= g.evaluate("HS.folk.some(f => f.wave > 0)")
    g.evaluate("keys.KeyD = false; 0")
    w.check('someone of the town waves as a friend goes by', bool(waved), waved)
    # ---- one of them goes for good. The others stand where they stood, each still themselves, and nobody is taken for another
    h.evaluate("() => { HS.folk.forEach((f, i) => { if (i < 4) return; f.chat = null; f.fetch = 0; f.carry = null; f.shop = 0; f.st = 'idle'; f.in = f.out = 0; f.x = f.px = hMid() - 200 + i * 40; f.y = f.py = HPLAN.walk + (i % 2) * 6; f.t = 0; f.wait = 1e6; hGo(f, f.x, f.y); }); }")
    w.run(80); AT = "() => HS.folk.slice(0).map(f => [f.n, f.x, f.y, hFolkDoing(f)[1]])"; was = {q[0]: q[1:] for q in g.evaluate(AT)[4:]}; far = []
    h.evaluate("() => { const f = HS.folk.splice(1, 1)[0]; for (const o of HS.folk) if (o.chat === f) o.chat = null; hAssign(); }")
    for k in range(20):
        w.run(6, 3); far += [[k, q[0], round(q[1] - was[q[0]][0]), round(q[2] - was[q[0]][1]), q[3], was[q[0]][2]] for q in g.evaluate(AT) if q[0] in was and (abs(q[1] - was[q[0]][0]) > 6 or abs(q[2] - was[q[0]][1]) > 6 or q[3] != was[q[0]][2])]
    w.check('one of them goes for good: the others stand where they stood before a friend, and are not taken for each other', len(was) >= 5 and not far and g.evaluate("HS.folk.length") == h.evaluate("HS.folk.length"), [len(was), len(far), far[:5]])
    # ---- the ground they walk. (Those stood still above are let go again. The steps are counted, not the wear added up:
    # all of it is a little less every ten seconds, and with few on their feet that took back what they had worn)
    for q in (h, g):
        q.evaluate("window.__worn = 0; { const f0 = hWearAdd; hWearAdd = o => { window.__worn++; return f0(o); }; } 0")
    h.evaluate("HS.folk.forEach(f => { if (f.wait > 1e5) f.wait = f.t = 0; }); 0"); w.run(420)
    a, b = [q.evaluate("window.__worn") for q in (h, g)]
    w.check("their feet wear the ground on a friend's page too", a > 10 and b >= .7 * a, [a, b])
    over(w)

if 'moments' in PARTS:
    w = Wire(setup=STREET + "; HS.lots['5n'] = { k: 'house', lv: 0, up: 1, b: .1, seed: 9, acc: 0 }; delete HS.ruins['5n']; HS.queue = ['5n']; 0"); h, g = w.host, w.guest
    h.evaluate(CALM); w.run(60); g.evaluate(HEAR); w.town()
    w.check('(nothing is finished yet, and nothing is heard of it)', not g.evaluate("window.__snd.craft | 0"), g.evaluate("window.__snd"))
    h.evaluate("hBuilt('5n'); 0"); w.run(60)
    r = g.evaluate("[window.__snd.craft | 0, window.__snd.thud | 0, HS.lots['5n'].lv, HCON.settle.has(HS.lots['5n'])]")
    w.check('a building finished: a friend hears the last blow and sees it settle', r[0] >= 1 and r[1] >= 1 and r[2] == 1 and r[3], r)
    g.evaluate(HEAR); w.town()
    w.check('...once', not g.evaluate("window.__snd.craft | 0"), g.evaluate("window.__snd"))
    # ---- the fire goes up
    g.evaluate(HEAR); h.evaluate("for (const r of HRES) HS.stock[r] = 400; HS.fire = 3; HS.renown = 1e5; 0"); w.town(); g.evaluate(HEAR); ok = h.evaluate("hRaiseFire()"); w.run(60)
    r = g.evaluate("[HS.fire, window.__snd.fire | 0, window.__snd.shrine | 0, hVilFestOn()]")
    w.check('the fire raised by the host roars up before a friend as well, and the town turns out', ok and r[0] == 4 and r[1] >= 1 and r[2] >= 1 and r[3], [ok, h.evaluate("hFireWhy()"), r])
    # ---- the squads
    w.run(60); w.town(); Q = "HARMY.q.slice(0, 3).map(q => [q.n, Math.round(q.mor / 10)])"
    a, b = h.evaluate(Q), g.evaluate(Q)
    w.check("how many stand in each squad, and their heart, is on a friend's strip too", sum(q[0] for q in a) >= 3 and all(p[0] == q[0] and abs(p[1] - q[1]) <= 1 for p, q in zip(a, b)), [a, b])   # (their hearts are told now and then, not at every beat)
    # (whose the squads are: I and II are led by whoever recruited them, the host; III was made up of soldiers moved there
    # (helpers/hearth.py GROWN), has no leader, and takes anyone's orders: 99-members.js)
    g.evaluate("HCOV.L.length = 0; UI.open = null; HARMY.wheel = null; hearthKey('KeyQ', {}); 0"); w.run(6); r = g.evaluate("[" + SAID + ", !!HARMY.wheel]"); g.evaluate("HARMY.wheel = null; 0")
    w.check('with a squad that nobody leads, a friend opens the orders like anyone in the town', r == [[], True], r)
    h.evaluate("HS.sq[2].ld = HS.sq[0].ld; hDirty(); 0"); w.town()
    g.evaluate("HCOV.L.length = 0; UI.open = null; hearthKey('KeyQ', {}); 0"); w.run(6); r = g.evaluate("[" + SAID + ", !!HARMY.wheel]")
    w.check("with every squad the host's, a friend who would order them about is told whose they are", any('HOSTA' in s for s in r[0]) and not r[1], r)
    g.evaluate("HCOV.L.length = 0; hearthKey('Tab', {}); 0"); w.run(6); r = g.evaluate(SAID)
    w.check('...and who would look down on them from above', any('HOSTA' in s for s in r) and not g.evaluate("TOWN.cmdv"), r)
    for k in ('Digit1', 'Digit2'):
        r2_ = g.evaluate("k => { HCOV.L.length = 0; HARMY.sel = 15; hearthKey(k, {}); const sel = HARMY.sel, c = HU.cmd, ok = hOrder('hold', c.x + 30, c.y); HARMY.sel = 15; return [HCOV.L.map(q => q.s).join(), sel, ok]; }", k)
        w.check('...and who chooses one of them by its number (%s) may look at it, and is told whose it is when they order it' % k[-1], 'HOSTA' in r2_[0] and r2_[1] == 1 << (int(k[-1]) - 1) and not r2_[2], r2_)
    over(w)

if 'grass' in PARTS:
    w = Wire(); h, g = w.host, w.guest
    h.evaluate(CALM)
    # (a friend stands before a tuft of tall grass, and walks into it)
    at = g.evaluate("""() => { const C = HC, L = []; hNatFresh(); for (let j = 0; j < (C.H >> 8); j++) for (let i = 0; i < (C.W >> 8); i++) for (const t of hNatChunk(i, j)) if (t[2] === 0 && hFree(t[1] - 20, t[0], 5, 0) === 0 && hFree(t[1], t[0], 5, 0) === 0) L.push([t[1], t[0], hypot(t[1] - hMid(), t[0] - 184)]); L.sort((a, b) => a[2] - b[2]); return L[0]; }""")
    put(h, at[0], at[1] + 60); put(g, at[0] - 20, at[1]); w.run(20); t0 = g.evaluate("HNAT.t")
    g.evaluate("keys.KeyD = true; 0"); w.run(40); g.evaluate("keys.KeyD = false; 0")
    n = g.evaluate("HNAT.flat.size"); w.check('grass a friend walks through lies down behind them', n >= 1, n)
    w.check('...and what stands sways', g.evaluate("HNAT.t") > t0 + 30, [t0, g.evaluate("HNAT.t")])
    w.town()
    w.check('...and lies where it lay when the town has been told again', g.evaluate("HNAT.flat.size") >= n > 0, [n, g.evaluate("HNAT.flat.size")])
    over(w)

if 'small' in PARTS:
    # (the small life of a friend's page: its own, going on through every telling of the town, and minding the friend)
    w = Wire(setup=STREET); h, g = w.host, w.guest
    h.evaluate(CALM); at = g.evaluate(OPEN); put(h, at[0] - 60, at[1]); put(g, at[0], at[1]); g.evaluate("render(1); 0"); g.evaluate(HEAR)
    birds = "HTINY.b.filter(b => b.st !== 'over').length"
    w.check("small birds come down round a friend, on the friend's own page", w.until(g, birds + ' > 0', 900, 20), g.evaluate(birds))
    n = g.evaluate("HTINY.t"); w.town(); w.check('...and it all goes on when the town has been told again', g.evaluate("HTINY.t") > n and g.evaluate(birds) > 0, [n, g.evaluate("[HTINY.t, %s]" % birds)])
    g.evaluate("window.__snd = {}; keys.KeyD = true; 0"); w.run(40); g.evaluate("keys.KeyD = false; 0")
    n = g.evaluate("Object.keys(window.__snd).filter(k => /^foot/.test(k))"); w.check("a friend's own footfalls are heard on their page", len(n) > 0, n)
    # the hens of the yard, and a friend running through them (on the friend's page; the host's hens are the host's)
    box = g.evaluate("(HANIM.list.find(a => a.k === 'hen') || {}).box"); put(h, h.evaluate("hMid()"), 184); put(g, box[0] - 40, (box[1] + box[3]) / 2); w.run(5)
    o = g.evaluate("""([x, y]) => { window.__snd = {}; const H = HANIM.list.filter(a => a.k === 'hen' && a.box[0] === x); H.forEach((h, i) => { h.x = h.px = h.tx = x + 18 + i * 8; h.y = h.py = h.ty = y; h.t = 0; h.wait = 1e6; }); keys.KeyD = keys.ShiftLeft = true; return H.length; }""", [box[0], (box[1] + box[3]) / 2])
    w.run(70); g.evaluate("keys.KeyD = keys.ShiftLeft = false; 0"); n = g.evaluate("window.__snd.cluck | 0"); w.check('hens scatter from a friend running through them', o > 0 and n > 0, [o, n])
    # the horn, sounded in the host's game
    put(g, h.evaluate("hMid()") + 30, 200); w.run(20); before = g.evaluate("HTINY.b.filter(b => b.st === 'over').length")
    sd = h.evaluate("(() => { const R = hRaidStart('raid', 0, 6); for (const q of R.groups) q.wait = 1e6; hRaidHorn(R); G.banner = null; return R.side; })()"); w.run(20)
    n = g.evaluate("HTINY.b.filter(b => b.st === 'over').map(b => Math.sign(b.vx))"); w.check("as the host's horn sounds, crows cross a friend's sky too, away from the raid", before == 0 and len(n) >= 4 and -sd in n, [before, sd, n])
    over(w)

if 'fireside' in PARTS:
    # (a young town with no beds in it yet; how far out a place counts as is worked out by each page, from what the host's town has lit)
    w = Wire(grown=False, setup="HS.fire = 1; HS.fuel = 1; for (const r of ['wood', 'food']) HS.stock[r] = 60; for (let i = 0; i < 4; i++) hFolkCome(); HS.come = 1e9; 0"); h, g = w.host, w.guest
    h.evaluate(CALM); m = h.evaluate("hMid()"); put(h, m + 200, 190); put(g, m + 230, 190); w.run(40)
    LAND = "() => [HC.cv, HC.tw === HC.th, HC.regs.filter(R => R.ring === 3).map(R => r2(hFarOut(R.cx, R.cy))), r2(hFarOut(hMid(), 184))]"
    a, b = h.evaluate(LAND), g.evaluate(LAND)
    w.check("a friend's country is the same square, and each part of it as far out", a[:2] == b[:2] == [4, True] and max(abs(x - y) for x, y in zip(a[2], b[2])) < .02 and min(b[2]) > .5 and b[3] < .05, [a, b])
    st = h.evaluate("(() => { const p = HC.way.stones.slice().sort((a, b) => hFarOut(b.x, b.y) - hFarOut(a.x, a.y))[0]; return [p.x, p.y, p.reg]; })()"); FAR = "([x, y]) => r2(hFarOut(x, y))"
    d0 = g.evaluate(FAR, st[:2]); h.evaluate("r => { HS.way.lit[r] = 1; }", st[2]); w.town(); w.run(20)
    w.check('a waystone the host lights makes it less on a friend\'s page too', d0 > .6 and g.evaluate(FAR, st[:2]) < .35 and abs(g.evaluate(FAR, st[:2]) - h.evaluate(FAR, st[:2])) < .02, [d0, g.evaluate(FAR, st[:2]), h.evaluate(FAR, st[:2])])
    DOG = "() => HSIDE.dog && [HSIDE.dog.st, Math.round(Math.hypot(HSIDE.dog.x - hMid(), HSIDE.dog.y - HPLAN.fire))]"
    w.check('the hearth\'s dog is there for a friend, by the fire', w.until(g, "HSIDE.dog && HSIDE.dog.st === 'lie'", 1500), g.evaluate(DOG))
    # ---- the night: those with no bed asleep by the fire, where the host sees them
    h.evaluate("G.clock = .8; 0"); w.run(1100); BEDS = "() => HS.folk.map(f => [f.n, f.act, Math.round(f.x - hMid()), Math.round(f.y), HSIDE.rolls.findIndex(r => Math.abs(r[0] - f.x) < 4 && Math.abs(r[1] - f.y) < 4)])"
    a, b = h.evaluate(BEDS), g.evaluate(BEDS); g.evaluate("render(1)"); w.shot(g, 'hearth_together_fireside.png')
    w.check('after dark a friend sees them asleep by the fire, each in a bedroll', len(b) == 4 and all(q[1] == 'sleep' for q in a + b) and sorted(q[4] for q in b) == [0, 1, 2, 3], [a, b])
    # ---- each warden sat by the fire, as the other sees them
    h.evaluate("G.clock = .3; 0"); put(h, m + 40, 190); put(g, m - 42, 190); w.run(420)
    SAT = "() => [hSitting(), hFrameOf(HU.cmd)[0], hCoWardens().map(q => hFrameOf(q.u)[0])]"
    a, b = h.evaluate(SAT), g.evaluate(SAT); w.check('both sit down by the fire, and each sees the other sitting', a == b == [True, 'q', ['q']], [a, b])
    g.evaluate("keys.KeyA = true; 0"); w.run(30); g.evaluate("keys.KeyA = false; 0"); w.run(30); a, b = h.evaluate(SAT), g.evaluate(SAT)
    w.check('... until one of them gets up', a[0] is True and a[2] != ['q'] and b[0] is False and b[2] == ['q'], [a, b])
    # ---- far out: it is as light there on a friend's own page as at home, and the small life is about them there too
    at = g.evaluate("""() => { const C = HC; let best = null, bn = 0; for (const R of C.regs) if (R.ring === 3) for (let k = 0; k < 12; k++) { const x = R.x + 340 + hh(k, R.id, 21) * (HREG.w - 680), y = R.y + 230 + hh(k, R.id, 22) * (HREG.h - 460); if (hFree(x, y, 6, 0) || hColdAt(x, y) > .05 || C.sites.some(s => Math.hypot(s.x - x, s.y - y) < s.r + 260)) continue; let n = 0; for (let j = -4; j <= 4; j++) for (let i = -8; i <= 8; i++) if (hTinyLand(x + i * 26, y + j * 26)) n++; if (n > bn) { bn = n; best = [x, y]; } } return best; }""")
    h.evaluate("G.clock = .3; HWX.k = 'clear'; HWX.nk = ''; HWX.amt = HWX.rain = HWX.t = 0; HWX.end = 1e9; 0"); g.evaluate("([x, y]) => hFogReveal(x, y, 900)", at); put(g, at[0], at[1]); g.evaluate("render(1); TOWN.snap = 1; 0"); seen = w.until(g, "HTINY.b.length > 0 && HTINY.f.length > 0", 1500)
    w.check('far out, birds and butterflies are about a friend too', seen and g.evaluate(FAR, at) > .6, [at, g.evaluate(FAR, at), g.evaluate("[HTINY.b.length, HTINY.f.length]")])
    n = g.evaluate("(() => { const f = hPlanNight; let n = 0; window.hPlanNight = function () { n++; return f.apply(this, arguments); }; render(1); window.hPlanNight = f; return n; })()"); w.check('... and it is as light there as at home', n == 0, n)
    over(w)

if 'taken' in PARTS:
    # (a raid in the host's town, and a snatcher in it who has just picked one of the folk up, far from the friend)
    w = Wire(setup=STREET); h, g = w.host, w.guest
    h.evaluate(CALM); m = h.evaluate("hMid()"); put(h, m, 200); put(g, m - 60, 200); w.run(60)
    who = h.evaluate("""(() => { const R = hRaidStart('assault', 0, 6); for (const q of R.groups) q.wait = 1e6; hRaidHorn(R); G.banner = null; const f = HS.folk.find(f => !f.in && !f.out) || HS.folk[0]; f.in = f.out = 0; f.x = f.px = hMid() + 500; f.y = f.py = 184;
      const T = R.tw = { k: 'grab', st: 'seek', t: 0, n: 1, sd: 1, takers: [], ex: hGrabExit(R, 1) }, u = hRaider('thief', f.x, f.y, 3, HS.rivals[0].col, HS.rivals[0].str, R.tier, { raid: R, onDie: hGrabDie, name: 'x', nerve: 999, brain: () => { }, grab: T }); T.takers.push(u); R.units.push(u); hGrabTake(R, T, u, f); window.__u = u; return f.n; })()"""); w.run(40)
    on = [p.evaluate("(() => { const q = hTroubleAt(); return q && [Math.round(q.at[0] - hMid()), Math.round(q.at[1]), q.t]; })()") for p in (h, g)]
    w.check('one of the folk is carried off: a friend is told where, and who', on[0] and on[0] == on[1] and on[1][2] == who.upper() + ' IS CARRIED OFF', on)
    q = g.evaluate(TROUBLE); ui = g.evaluate("VS.ui"); said = []
    if q:
        g.mouse.move(q[0][3] * ui, q[0][4] * ui); said = g.evaluate(TIP); g.mouse.move(640, 500)
    w.check("... by the same small mark on the corner map, and what it is when it is pointed at", len(q) == 1 and q[0][0] > 0 and said[:1] == [who.upper() + ' IS CARRIED OFF'], [q, said])
    put(g, m + 420, 200); w.run(30); s = [p.evaluate("HU.list.filter(u => u.slung).map(u => u.slung)") for p in (h, g)]
    w.check('... and whoever it is is seen on the shoulder of the one who has them, on both pages', len(s[0]) == 1 and s[0] == s[1], s)
    g.evaluate("render(1)"); w.shot(g, 'hearth_together_taken.png')
    h.evaluate("hFell(__u, HU.cmd); 0"); w.run(60)
    s = g.evaluate("[HU.list.filter(u => u.slung && hAlive(u)).length, hTroubleAt()]")
    w.check('... until they are free: no mark, and nobody on a shoulder', s == [0, None] and not g.evaluate(TROUBLE), s)
    over(w)

print('errors on the page: %d   checks that failed: %d' % (errs, bad))
sys.exit(1 if errs or bad else 0)
