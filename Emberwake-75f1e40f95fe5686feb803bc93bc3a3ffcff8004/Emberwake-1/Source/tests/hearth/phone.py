"""Phase 7: the phone. The view a phone held upright gets, two fingers that pinch it, and (further down) the buttons, the
sizes of what a finger must hit, and the page's layout."""
import sys, os, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'helpers'))
from hearth import Town

# ---------------------------------------------------------------- 7.1 the view, held upright
t = Town(size=(390, 844), phone=True)
t.step(40)
K = json.loads(t.js("JSON.stringify(BALANCE_CONFIG.cam.zoom)"))
t.check('the numbers of the phone\'s view are in the balance sheet', K.get('across', 0) >= 400 and 0 < K.get('fine', 0) <= 1 and 0 < K.get('pinch', 0) < 1, K)
V = json.loads(t.js("JSON.stringify({ W: VS.W, H: VS.H, z: hPlanZoom(), base: hPlanBase(), vw: TOWN.vw, vh: TOWN.vh })"))
t.check('held upright, the screen shows at least 400 pixels of the world across', V['vw'] >= 400 and V['vw'] >= K['across'], V)
t.check('and still a tall view of it: the warden is not lost in it', 1 <= V['z'] <= 2 and V['vh'] > V['vw'], V)
t.shot('phone_upright.png')

# two fingers: a real pinch, sent as touch points the page hears as pointers
cdp = t.pg.context.new_cdp_session(t.pg)
def pinch(d0, d1, steps=8, cx=195, cy=420):
    pts = lambda d: [{'x': cx - d / 2, 'y': cy, 'id': 0}, {'x': cx + d / 2, 'y': cy, 'id': 1}]
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': pts(d0)[:1]})
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': pts(d0)})
    for i in range(1, steps + 1):
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': pts(d0 + (d1 - d0) * i / steps)})
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': pts(d1)[:1]})
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    t.step(4)
z0 = t.js("hPlanZoom()")
pinch(80, 200)
z1 = t.js("hPlanZoom()")
t.check('two fingers spread apart bring the country nearer', z1 > z0, [z0, z1])
t.check('in the phone\'s own steps, and no further in than the wheel may go', (z1 / K['fine']) % 1 == 0 and z1 <= t.js("hPlanBase()") + K['up'], [z1, K])
pinch(240, 60)
t.js("(() => { let n = 0; while (TOWN.zoomW && n < 80) { render(1); n++; } render(1); })()")   # (further out waits a frame or two on its ground: 6.9)
z2 = t.js("hPlanZoom()")
t.check('brought together they show more of it, down to the least the wheel may', z2 < z1 and z2 >= K['min'], [z1, z2])
t.check('neither finger is left striking or pointing when the pinch ends', t.js("!mouse.l && !mouse.r && !mouse.held && mouse.x < 0"), t.js("[mouse.l, mouse.r, mouse.held, mouse.x]"))
pinch(60, 330)
t.check('a wide spread stops at the nearest view', t.js("hPlanZoom()") == t.js("hPlanBase()") + K['up'], t.js("[hPlanZoom(), hPlanBase()]"))
bad, errs = t.bad, t.errs[:]; t.b.close(); t.pw.stop()   # (one browser at a time: what this one found is carried over)

# ---------------------------------------------------------------- 7.2 and 7.3: a thumb's buttons, a finger's targets, the layout
# the touch controls on the page that can be seen: [id, width, height] in CSS px
SHOWN = "[...mobileControls.querySelectorAll('#movePad, .touchButton, .touchPill')].filter(e => e.getBoundingClientRect().width > 0).map(e => { const r = e.getBoundingClientRect(); return [e.id, Math.round(r.width), Math.round(r.height)]; })"
# every named thing on the picture: does a finger anywhere in the 44 x 44 CSS px about its middle find it, either pressed
# outright or among the things WHICH? offers there? [name, the points that find it, the points tried, what took the rest]
SURVEY = """(() => { const m = touchReach(), out = [], d = (h, x, y) => Math.hypot(Math.max(h.x - x, 0, x - h.x - h.w), Math.max(h.y - y, 0, y - h.y - h.h));
  HITS.forEach((h, i) => { if (!h.tag || h.slot) return; if (HITS.some((q, j) => j !== i && q.tag && touchOn(q, h) && q.w * q.h < h.w * h.h)) return;   // (a ground under other named things)
    const cx = h.x + h.w / 2, cy = h.y + h.h / 2; let ok = 0, n = 0; const who = {};
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const x = cx + a * m * .49, y = cy + b * m * .49; if (x < 0 || y < 0 || x >= VS.uw || y >= VS.uh) continue; n++;
      const C = touchReachOf(x, y); if (C.length >= 2) { if (C.slice().sort((p, q) => d(HITS[p], x, y) - d(HITS[q], x, y)).slice(0, BALANCE_CONFIG.touch.most).includes(i)) ok++; else who['(asked, without it)'] = (who['(asked, without it)'] | 0) + 1; continue; }
      const j = hitFind(x, y); if (j === i) ok++; else { const s = j < 0 ? '(none)' : HITS[j].tag || '(untagged ' + Math.round(HITS[j].w) + 'x' + Math.round(HITS[j].h) + ')'; who[s] = (who[s] | 0) + 1; } }
    out.push([h.tag, ok, n, who]); });
  return out; })()"""
# where the big words stand, and the cards (anything that takes a press, but the world itself) they lie across
BANNER = """(() => { const B = hBannerBox(VS.uw, VS.uh); if (!B) return null; const over = HITS.filter(h => !(h.w >= VS.uw && h.h >= VS.uh) && h.x < B[2] && h.x + h.w > B[0] && h.y < B[3] && h.y + h.h > B[1]).map(h => (h.tag || 'a card') + ' ' + [h.x, h.y, h.w, h.h].map(Math.round).join(','));
  return [B.slice(0, 4).map(Math.round), over, B[0] >= 0 && B[2] <= VS.uw && B[1] <= VS.uh * BALANCE_CONFIG.touch.bannerLow + 8]; })()"""
# the ledger's line for a warden away from home, and the lowest build row above it
FOOT = """(() => { const _d = window.drawText; let fy = null; window.drawText = function (c, s, x, y) { if (typeof s === 'string' && s.startsWith('You are out in the country')) fy = y; return _d.apply(this, arguments); };
  try { render(1); } finally { window.drawText = _d; }
  const rows = HITS.filter(h => /^btn:build /.test(h.tag)).map(h => Math.round(h.y + h.h)); return [fy, rows.length ? Math.max(...rows) : null, UI.open, HLED.tab]; })()"""
STILL = """([k, dx, dy]) => { const c = HU.cmd, f = hCre(k, c.x + dx, c.y + dy, {}); f.brain = () => {}; f.calm = 0; f.lurk = f.sneak = 0; return f.id; }"""
QUIET = "HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; TOWN.report = null; TOWN.repq = []; TOWN.ask = null"
ORDS = "HARMY.q.map((q, i) => q.n ? HS.sq[i].o : '').filter(Boolean)"   # (the order each squad with soldiers stands under)
WHEEL = "HARMY.wheel ? [!!HARMY.wheel.thumb, !!HARMY.wheel.tap] : null"


def thumbs(size, P):
    global bad, errs
    t = Town(size=size, phone=True); t.bad += bad; t.errs[:0] = errs
    cdp = t.pg.context.new_cdp_session(t.pg)
    def touch(kind, p=None):   # (a real finger, which the page hears as a pointer on what lies under it)
        cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': p[0], 'y': p[1], 'id': 0}] if p else []})
    def mid(i):
        b = t.pg.locator('#' + i).bounding_box(); return [b['x'] + b['width'] / 2, b['y'] + b['height'] / 2]
    def shown():
        t.look(); return {q[0]: q[1:] for q in t.js(SHOWN)}
    def tap(i):
        p = mid(i); touch('touchStart', p); touch('touchEnd'); t.step(1); t.look()

    # (7.3) the first second: the town's name and its line stand clear of the cards on both sides, in the top half
    t.step(30); t.look()
    b = t.js(BANNER); say = t.js("!!G.sayCur")
    t.check(P + 'the first second: the banner (%s) stands clear of every card (the task, the fire\'s words: %s), high on the screen' % (t.js("G.banner && G.banner.text"), say), b is not None and not b[1] and b[2], b)
    t.shot('phone_first_%s.png' % P.split(':')[0].replace(' ', '_'))
    t.grow(); t.step(40); t.js(QUIET)
    t.js("G.bannerQ.length = 0; G.banner = { text: 'THE RAIDERS ARE BEATEN', sub: 'eleven came by the west road and four went home. the stores are whole', red: '1 of yours fell: Kester', deed: 'a deed: the first raid beaten, +5 renown', t: 40 }")
    up = t.until("G.banner && G.banner.text === 'THE RAIDERS ARE BEATEN' && G.banner.t > 30 && hMsgStage() === 'banner'", 600, 5); t.look()
    b = t.js(BANNER)
    t.check(P + 'a long banner, with a red line and a deed, over a grown town: clear of every card too', up and b is not None and not b[1] and b[2], [up, b])
    t.js("G.banner = null; G.bannerQ.length = 0"); t.step(2)

    # (7.2) SPELL: there while there is essence for a spell to hand; a thumb on it throws that spell at the nearest foe
    t.js("(() => { const W = HS.witch; if (!W.known.includes('bolt')) W.known.push('bolt'); W.slot[0] = 'bolt'; W.ess = 0; HWITCH.castK = ''; HWITCH.cd.bolt = 0; })()")
    s = shown()
    t.check(P + 'SPELL is put away while there is not essence enough for a spell to hand', 'mobileSpell' not in s, sorted(s))
    t.js("HS.witch.ess = 60"); s = shown()
    t.check(P + 'and stands by USE once there is', 'mobileSpell' in s, sorted(s))
    f = t.pg.evaluate(STILL, ['dire', 60, 0]); t.step(2)
    tap('mobileSpell'); t.step(30)
    r = t.js("(() => { const f = HU.list.find(u => u.id === %d); const r = [HWITCH.castK, HS.witch.ess, Math.round(f.maxhp - f.hp)]; f.gone = true; return r; })()" % f)
    t.check(P + 'a thumb on SPELL throws the spell to hand at the nearest foe', r[0] == 'bolt' and r[1] < 60 and r[2] > 0, r)
    t.step(20)

    # POT: a fire pot thrown, while one is carried
    t.js("HS.gear.pots = 2; HU.cmd.st = 'idle'"); s = shown()
    t.check(P + 'POT is there while a fire pot is carried', 'mobilePack' in s, sorted(s))
    tap('mobilePack'); t.step(20)
    t.check(P + 'and a thumb on it throws one', t.js("HS.gear.pots") == 1, t.js("HS.gear.pots"))

    # ORDERS: held, the wheel under the thumb; slid toward an order and let go, it is given. Tapped, the orders open to be touched
    s = shown()
    t.check(P + 'ORDERS stands by the thumb while there are soldiers', 'mobileOrders' in s, sorted(s))
    p = mid('mobileOrders'); touch('touchStart', p); t.step(5); s = shown(); w = t.js(WHEEL)
    t.check(P + 'held, ORDERS opens the wheel of orders by the thumb; the stick and the round buttons step aside, ORDERS stays', w == [True, False] and 'movePad' not in s and 'mobileOrders' in s, [w, sorted(s)])
    touch('touchMove', [p[0], p[1] - 70]); t.step(3); t.look(); k = t.js("HARMY.wheel ? hWheelPick() : null")
    t.shot('phone_orders_%s.png' % P.split(':')[0].replace(' ', '_'))
    touch('touchEnd'); t.step(3); o = t.js(ORDS)
    t.check(P + 'slid up, toward FOLLOW ME, and let go: the squads follow', k == 0 and o and all(x == 'follow' for x in o) and not t.js("!!HARMY.wheel"), [k, o])
    tap('mobileOrders'); w = t.js(WHEEL); n = len([q for q in t.tags() if q[0].startswith('btn:order ')])
    t.check(P + 'tapped, ORDERS opens the orders in the middle of the screen, a button each', w == [False, True] and n >= 6, [w, n])
    tap('mobileOrders')
    t.check(P + 'a second tap on ORDERS puts them away', not t.js("!!HARMY.wheel"))
    tap('mobileOrders'); ok = t.tap('order hold'); t.step(2); o = t.js(ORDS)
    t.check(P + 'opened again, a touch on HOLD THERE gives that order', ok and o and all(x == 'hold' for x in o) and not t.js("!!HARMY.wheel"), [ok, o])
    t.step(10)

    # every touch control on the page, and every named thing on the picture, takes a finger's size (BALANCE_CONFIG.touch.min)
    t.js("HS.gear.pots = 2; HS.witch.ess = 60"); s = shown(); M = t.js("BALANCE_CONFIG.touch.min")
    small = {k: v for k, v in s.items() if min(v) < M}
    t.check(P + 'every touch control on the page is at least %d x %d CSS px (%d of them)' % (M, M, len(s)), len(s) >= 10 and not small, [small, s])
    L = t.js(SURVEY); short = [q for q in L if q[1] < q[2]]
    t.check(P + 'every named thing on foot answers a finger anywhere in the %d x %d CSS px about its middle, pressed outright or offered by WHICH? (%d things)' % (M, M, len(L)), len(L) >= 15 and not short, short[:5])
    t.shot('phone_foot_%s.png' % P.split(':')[0].replace(' ', '_'))

    # WHICH?: between close-set things the game asks, in rows a finger can hit, and the day waits for the answer (two
    # stores side by side on the bar at the top, WOOD and STONE: each opens the town's STORES. There are no day speeds)
    t.js("closeUI()"); t.look(); sp = {q[0]: q for q in t.tags() if q[0] in ('btn:stock wood', 'btn:stock stone')}
    x, y = (sp['btn:stock wood'][1] + sp['btn:stock stone'][1]) / 2, sp['btn:stock wood'][2]
    t.pg.touchscreen.tap(x, y); t.look(); L = t.js("TPICK.list && TPICK.list.map(q => q.say)")
    t.check(P + 'a finger between two stores on the bar is asked WHICH?, each offered by name', bool(L) and 'WOOD' in L and 'STONE' in L, L)
    rows = t.js("(() => { const k = VS.ui * VS.css; return HITS.filter(h => /^btn:which /.test(h.tag) && h.tag !== 'btn:which none').map(h => [h.tag, Math.round(h.w * k), Math.round(h.h * k)]); })()")
    t.check(P + 'each of its rows is at least %d x %d CSS px' % (M, M), bool(rows) and all(q[1] >= M and q[2] >= M for q in rows), rows)
    t.shot('phone_which_%s.png' % P.split(':')[0].replace(' ', '_'))
    def clock(ms):   # (how far the day goes in so many ms of the game's own loop, which the tests otherwise turn by hand)
        c0 = t.js("G.clock"); t.js("G.manual = false"); t.pg.wait_for_timeout(ms); t.js("G.manual = true"); return t.js("G.clock") - c0
    d = clock(700)
    t.check(P + 'the day waits while it asks', t.js("hearthSpeed()") == 0 and abs(d) < 1e-9 and t.js("!!TPICK.list"), [d, t.js("hearthSpeed()")])
    ok = t.which(x, y, 'btn:stock stone'); on = t.js("[UI.open, HLED.tab, HLED.sec.town || '']"); gone = not t.js("!!TPICK.list")
    t.js("closeUI()"); d = clock(700)
    t.check(P + 'a finger on STONE opens the town\'s STORES and the question is gone; that shut, the day goes on', ok and on == ['town', 'town', 'stores'] and gone and d > 0, [ok, on, gone, d])
    t.pg.touchscreen.tap(x, y); t.look(); vw = t.js("innerWidth"); vh = t.js("innerHeight")
    t.pg.touchscreen.tap(vw / 2, vh * .45); t.look()
    t.check(P + 'a finger off the card asks for none of them, and nothing is pressed', not t.js("!!TPICK.list") and not t.js("UI.open"), [t.js("!!TPICK.list"), t.js("UI.open")])

    # (7.4 on a phone) TEXT AND UI SIZE at LARGE: bigger, but never less room than the menus need
    n0 = t.js("[VS.uw, VS.uh]"); t.js("SETTINGS.uiSize = 'large'; resize()"); t.look(); n1 = t.js("[VS.uw, VS.uh]"); least = t.js("BALANCE_CONFIG.settings.least")
    t.check(P + 'LARGE: everything bigger (%s to %s), and still the room the menus need (%s)' % (n0, n1, least), n1[0] < n0[0] and n1[0] >= least[0] - 1 and n1[1] >= least[1] - 1, [n0, n1, least])
    t.js("SETTINGS.uiSize = 'normal'; resize()"); t.look()

    # (7.3) the ledger away from home: what it says of that stands below the list, over no row
    t.js("(() => { const c = HU.cmd, s = HC.sites.find(q => Math.hypot(q.x - c.x, q.y - c.y) > 1500); c.x = c.px = s.x + 120; c.y = c.py = s.y + 120; })()"); t.step(30); t.js(QUIET)
    ok = t.tap('LEDGER')
    if t.js("HLED.tab") != 'build': t.tap('tab build')   # (the ledger opens where it was last left: at the stores, from WHICH? above)
    r = t.js(FOOT)
    t.check(P + 'away from home, the ledger\'s BUILD says so under its list, across none of its rows', ok and r[0] is not None and r[1] is not None and r[1] <= r[0], r)
    t.shot('phone_away_%s.png' % P.split(':')[0].replace(' ', '_'))
    bad, errs = t.bad, t.errs[:]; t.b.close(); t.pw.stop()


thumbs((390, 844), 'upright: ')
thumbs((844, 390), 'on its side: ')
for e in errs[:10]: print(e[:400])
print('errors on the page: %d   checks that failed: %d' % (len(errs), bad))
