# Numbers people can read (brief 6.6), at 1280x720 and on a phone. Checked here, with every store and the pack holding
# fractions as they do in play (and an old save's pack of 26.82305555555658):
# - no raw float reaches the screen: nothing drawn (the top bar and its tips, the warden's box, the news, every tab and
#   page of the ledger, the war table's WORD ON THE ROAD, the chronicle, the pause menu, pops over the world) has a number
#   with three or more places after the point, nor a NaN;
# - the pack's counter reads whole (26/cap), and each store's chip the whole number it holds;
# - the pack brought home to a store with only a crumb of room: no crumb goes in (the pack stays whole) and nothing says
#   "+0.06 wood"; with three and a half of room, "You brought home 3 wood." and its pop say 3, and the pack keeps the rest whole;
# - a gain under one into the store makes no pop over the world;
# - the marks under the top bar, a price under the pointer (-n) and what a store just gained (+n), never lie over one
#   another (FORGE > ARMS, BUILD; at a desk, where a price is marked as the pointer rests on it);
# - a shown N pays a price of N: with 3.9999999 food in the store the top bar says 4, and the hearth's SALVE, for 4, is lit
#   and boils one (the food goes to 0, never under it); LEATHER's iron, a BLADE's iron and a tent's wood the same; and a
#   shown 3 (3.7) does not pay 4: SALVE is greyed and says why;
# - stone and iron are not alike at the size a card draws them: a cream block and a blue ingot, far apart in colour and
#   different in shape; and those are what the top bar and the prices in FORGE and BUILD show.
import os, sys, io, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town
from PIL import Image

# (everything written on the picture, once each, as the frame is drawn afresh: [words, x, y, scale, width])
HOOK = r"""(() => { if (window.NINK) return 1; const rec = [], ics = []; let d = 0;
  for (const f of ['textS', 'textO', 'drawText']) { const k = window[f]; window[f] = function (c, s, x, y, col, sc) { d++; try { if (d === 1) rec.push([String(s), +x || 0, +y || 0, +sc || 1, textW(String(s)) * (+sc || 1), f]); return k.apply(this, arguments); } finally { d--; } }; }
  const di = CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage = function (im, x, y) { if (this === ctx && arguments.length === 3 && (im === HICON.stone || im === HICON.iron)) ics.push([im === HICON.stone ? 'stone' : 'iron', x, y]); return di.apply(this, arguments); };
  window.NINK = () => { render(1); rec.length = 0; ics.length = 0; render(1); return rec.slice(); };
  window.NICS = () => ics.slice();
  window.NRAW = ink => ink.filter(r => /\d\.\d{3,}/.test(r[0]) || /NaN|Infinity/.test(r[0])).map(r => r[0]);
  window.PAGE = (x, y) => { const r = cv.getBoundingClientRect(), k = r.width / cv.width; return [r.left + x * VS.ui * k, r.top + y * VS.ui * k]; };
  // (the foot of the top bar, and the span of its chips)
  window.NBAR = () => { const C = HITS.filter(h => h.tag && h.tag.startsWith('btn:stock ')); return C.length ? [Math.max(...C.map(h => h.y + h.h)), Math.min(...C.map(h => h.x)) - 20, Math.max(...C.map(h => h.x + h.w)) + 20] : null; };
  // (the marks under the top bar: -n and +n under its chips, and any two of them that lie over one another)
  window.NMARKS = ink => { const B = NBAR(); if (!B) return { m: [], over: [] }; const m = ink.filter(r => /^[+-]\d+$/.test(r[0]) && r[2] >= B[0] - 3 && r[2] <= B[0] + 40 && r[1] >= B[1] && r[1] <= B[2]), over = [];
    for (let i = 0; i < m.length; i++) for (let j = i + 1; j < m.length; j++) { const a = m[i], b = m[j]; if (a[1] < b[1] + b[4] && b[1] < a[1] + a[4] && a[2] < b[2] + 7 * b[3] && b[2] < a[2] + 7 * a[3]) over.push([a[0], b[0]]); }
    return { m: m.map(r => [r[0], Math.round(r[1]), Math.round(r[2]), r[5] === 'drawText' ? 'price' : 'gain']), over }; };   // (a price's -n is written plain on its plate; what a store gained or lost, outlined: 27-feel.js)
  // (what the pointer can rest on in a box of the screen: its buttons and rows, the greyed ones too)
  window.NTARGETS = (x, y, w, h) => { const inB = q => q.x >= x - 1 && q.y >= y - 1 && q.x + q.w <= x + w + 1 && q.y + q.h <= y + h + 1, big = VS.uw * VS.uh * .25;
    return HITS.filter(q => q.tag && q.w * q.h < big && inB(q)).map(q => [q.tag, q.x + q.w / 2, q.y + q.h / 2]).concat((HTIP.f === HITS ? HTIP.off : []).filter(inB).map(q => ['(greyed)', q.x + q.w / 2, q.y + q.h / 2])); };
  return 1; })()"""
QUIET = """(() => { HBESTS.t = 1e12; HS.nextRaid = 1e12; HS.come = 1e12; HSITE.ambT = 1e15; HU.cmd.maxhp = HU.cmd.hp = 99999; G.played = 4000; G.clock = .3;
  window.hSitesTick = () => {}; window.hWayTick = () => {}; window.hWildTick = () => {}; TOWN.feed.length = 0; HUI.toasts.length = 0; G.banner = null; G.bannerQ.length = 0; G.says = []; G.sayCur = null; return 1; })()"""
HOME = "(() => { const u = HU.cmd; u.x = u.px = hMid() + 10; u.y = u.py = HPLAN.fire + 8; u.st = 'idle'; TOWN.snap = 1; hNearScan(); return 1; })()"
# (the stores and the pack as play leaves them: in fractions. The pack's 26.82305555555658 is an old save's)
FRACT = """(() => { Object.assign(HS.stock, { wood: 157.73333333333334, stone: 42.49999999999, food: 63.333333333333336, iron: 23.999999999, ember: 7.123456789, ore: 2.5555555555, planks: 4.0000000001, blocks: 1.3333333333, steel: 2.6666666667 });
  for (const r of HRES) HS.pack[r] = 0; HS.pack.wood = 26.82305555555658; HS.pack.stone = 2.2; HWD.bankT = 1e12; hDirty(); return 1; })()"""
# (lines written with a raw number, as any part of the game might write one: in the news, the chronicle and word on the road)
RAWLINES = """(() => { TOWN.feed.unshift({ text: 'Brought home: +0.05898148148114046 wood.', col: '#7ddc6f', t: 0 }); hLog('Brought home: +26.82305555555658 wood.', '#7ddc6f');
  HS.news.unshift([hTownDay(), 'A cart came in with 3.14159265358979 iron.', '']); return 1; })()"""
KEY = dict(build='KeyB', town='KeyT', army='KeyK', forge='KeyF', upgrades='KeyU', quests='KeyJ')


def run(t, phone):
    P = 'phone: ' if phone else ''

    def press(tag, last=True):
        t.look(); at = [q for q in t.tags() if q[0] == tag]
        if not at: return False
        q = at[-1] if last else at[0]
        if phone: t.finger(q[1], q[2], tag)   # (7.2: with close-set things in a finger's reach, the game asks WHICH?)
        else: t.pg.mouse.move(q[1], q[2]); t.pg.mouse.click(q[1], q[2])
        t.look(); return True

    def use():
        if phone:
            t.look(); b = t.pg.locator('#mobileUse').bounding_box()
            if b: t.pg.touchscreen.tap(b['x'] + b['width'] / 2, b['y'] + b['height'] / 2)
        else: t.key('KeyE')
        t.step(3)

    def ledger(tab, sec=None):
        if t.js("UI.open") != 'town':
            if phone: press('btn:LEDGER')
            else: t.key(KEY[tab]); t.step(2)
        if t.js("HLED.tab") != tab: press('btn:tab ' + tab)
        if sec and t.js("HLED.sec[HLED.tab]") != sec: press('btn:sec ' + sec)
        if not phone: t.pg.mouse.move(3, 3)
        t.look(); return t.js("[UI.open, HLED.tab, HLED.sec[HLED.tab] || '']")

    def shut():
        for _ in range(3):
            if not t.js("UI.open"): break
            if phone and t.js("UI.open") == 'town': press('btn:close ledger')
            else: t.key('Escape')
            t.step(2)

    def at(x, y):
        p = t.js("PAGE(%s, %s)" % (x, y)); t.pg.mouse.move(p[0], p[1])

    def chip(r):
        """the number the top bar's chip for a store shows"""
        return t.js("""(r => { const ink = NINK(), h = HITS.find(q => q.tag === 'btn:stock ' + r); if (!h) return null; const s = ink.filter(q => q[1] >= h.x && q[1] < h.x + h.w && q[2] >= h.y && q[2] < h.y + h.h && /^\\d+$/.test(q[0])); return s.length ? s[0][0] : null; })('%s')""" % r)

    t.js(HOOK); t.step(30); t.grow(); t.js(QUIET)
    t.js("(() => { HS.lots['3s'] = { k: 'forge', lv: 1, up: 0, b: 0, seed: 5, acc: 0 }; delete HS.ruins['3s']; hDirty(); return 1; })()")
    t.js(HOME); t.step(30)
    if not phone: t.pg.mouse.move(3, 3)

    # ---------------- the top bar and the warden's box, with the stores in fractions ----------------
    t.js(FRACT); t.js(RAWLINES); t.look()
    ink = t.js("NINK()"); raw = t.js("NRAW(NINK())")
    t.check(P + 'the stores and the pack in fractions, raw lines in the news: nothing on the screen has a raw number', not raw, raw[:6])
    want = t.js("Math.floor(hPackN() + 1e-6) + '/' + hPackCap()")
    t.check(P + "the pack's counter reads whole: " + want, want in [r[0] for r in ink], [r[0] for r in ink if '/' in r[0]][:8])
    shown = {r: chip(r) for r in ['wood', 'stone', 'food', 'iron']}
    whole = t.js("({ wood: hStockN('wood'), stone: hStockN('stone'), food: hStockN('food'), iron: hStockN('iron') })")
    t.check(P + 'each chip on the top bar shows the whole number its store holds (157.73 -> 157, 23.999999999 -> 24)', all(shown[r] == str(whole[r]) for r in shown) and whole['iron'] == 24, [shown, whole])
    if not phone:
        bad = []
        for q in [x for x in t.tags() if x[0].startswith('btn:stock ')]:
            t.pg.mouse.move(q[1], q[2]); r = t.js("NRAW(NINK())"); tip = t.js("TOWN.tip && TOWN.tip.length")
            if r or not tip: bad.append([q[0], tip, r[:3]])
        t.check('the pointer on each chip of the top bar: its tip has no raw number', not bad, bad[:4])
        t.pg.mouse.move(3, 3)

    # ---------------- every tab and page of the ledger ----------------
    seen, bad = 0, []
    ledger('build')
    tabs = [q[0][8:] for q in t.tags() if q[0].startswith('btn:tab ')]
    for tab in tabs:
        ledger(tab)   # (a press on the tab already open would shut the ledger)
        secs = [q[0][8:] for q in t.tags() if q[0].startswith('btn:sec ')]
        for sec in secs or [None]:
            if sec and t.js("HLED.sec[HLED.tab]") != sec: press('btn:sec ' + sec)
            if not phone: t.pg.mouse.move(3, 3)
            r = t.js("NRAW(NINK())"); seen += 1
            if r: bad.append([tab, sec, r[:3]])
    t.check(P + 'every tab and page of the ledger (%d pages, %s): no raw number' % (seen, ' '.join(tabs)), seen >= 12 and not bad, bad[:5])
    ledger('quests', 'log')
    lg = [r[0] for r in t.js("NINK()") if 'Brought home' in r[0]]
    t.check(P + 'the chronicle (QUESTS > LOG): a line written with 26.82305555555658 in it reads 27', any('+27 wood' in l for l in lg) and not t.js("NRAW(NINK())"), lg[:3])
    shut()
    # (the war table: word on the road)
    if phone: wt = [q[0] for q in t.tags() if q[0] == 'btn:WAR TABLE']; opened = bool(wt) and press(wt[0])
    else: wt = ['M, then TAB']; t.key('KeyM'); t.step(2); t.key('Tab'); t.step(2); opened = True   # (M opens the board at its map; Tab turns it to the war table)
    road = [r[0] for r in t.js("NINK()") if 'cart came in' in r[0] or r[0].startswith('day ')]
    raw = t.js("NRAW(NINK())")
    t.check(P + "the war table (%s): WORD ON THE ROAD has the cart's 3.14159265358979 iron as 3.1, and no raw number anywhere" % (wt[:1]), opened and t.js("UI.open") == 'wartable' and any('3.1 iron' in l for l in road) and not raw, [wt, t.js("UI.open"), road[:3], raw[:3]])
    shut()
    if not phone:
        t.pg.wait_for_timeout(700)   # (an Escape right after something was shut opens no menu: hold.esc)
        t.key('Escape'); t.step(2)
        r = t.js("NRAW(NINK())")
        t.check('the pause menu: no raw number', t.js("UI.open") == 'pause' and not r, [t.js("UI.open"), r[:3]])
        shut()

    # ---------------- the pack brought home ----------------
    # (a crumb of room in the store: none of the pack goes in, the pack stays whole, and nothing says +0.06)
    t.js("(() => { for (const r of HRES) HS.pack[r] = 0; HS.pack.wood = 10; HS.stock.wood = hCap() - 0.05898148148114046; TOWN.pops.length = 0; TOWN.feed.length = 0; HWD.bankT = -1e9; HEC.fullT = -1e9; return 1; })()")
    t.js(HOME); t.step(12)
    r = t.js("[HS.pack.wood, TOWN.pops.map(p => p.text), TOWN.feed.map(f => f.text), NRAW(NINK())]")
    t.check(P + 'home with 10 wood, the store with a crumb of room: none goes in, no pop, nothing says +0.06; the pack stays 10', r[0] == 10 and not any('wood' in p for p in r[1]) and not any('+0' in f for f in r[2]) and not r[3], r)
    t.js("(() => { HS.stock.wood = hCap() - 3.5; TOWN.pops.length = 0; TOWN.feed.length = 0; HWD.bankT = -1e9; return 1; })()")
    t.js(HOME); t.step(12)
    r = t.js("[HS.pack.wood, TOWN.pops.map(p => p.text), TOWN.feed.map(f => f.text), NRAW(NINK())]")
    t.check(P + 'with 3.5 of room: "You brought home 3 wood.", a pop of +3 wood, and 7 whole left in the pack', r[0] == 7 and '+3 wood' in r[1] and any('You brought home 3 wood.' in f for f in r[2]) and not r[3], r)
    # (a crumb into the store, as a ruin's stone into a store with no more room than that: no pop; six: a pop of +6)
    t.js("(() => { HS.stock.stone = hCap() - 0.0589814814814046; TOWN.pops.length = 0; return 1; })()")
    t.js("hAdd('stone', 6, hMid())")
    p0 = t.js("TOWN.pops.map(p => p.text)")
    t.js("(() => { HS.stock.stone = 20; TOWN.pops.length = 0; return 1; })()"); t.js("hAdd('stone', 6, hMid())")
    p1 = t.js("TOWN.pops.map(p => p.text)")
    t.check(P + 'stone into a store with 0.06 of room makes no pop; 6 into one with room, a pop of +6', p0 == [] and p1 == ['+6'], [p0, p1])

    # ---------------- the marks under the top bar ----------------
    # (what the stores just gained, four at once: each +n under its own chip, none over another)
    t.js("(() => { Object.assign(HS.stock, { wood: 120, stone: 40, food: 60, iron: 20 }); return 1; })()"); t.js("NINK()")
    t.js("(() => { HS.stock.wood += 30; HS.stock.stone += 24; HS.stock.food += 25; HS.stock.iron += 12; return 1; })()")
    M = t.js("NMARKS(NINK())")
    t.check(P + 'four stores gain at once: their chips light, and no +n is written under the bar (kept plain: 63-calm.js)', not [m for m in M['m'] if m[0].startswith('+') and m[3] == 'gain'] and not M['over'], M)
    if not phone:
        # (a price under the pointer: its -n under each chip, none over another nor over a +n, the chips narrow as at the start)
        hov, bad, many = 0, [], 0
        for tab, sec, box in [('forge', 'arms', None), ('build', None, None)]:
            t.js("(() => { Object.assign(HS.stock, { wood: 3, stone: 2, food: 4, iron: 1, planks: 1, blocks: 1, steel: 1 }); return 1; })()"); t.js("NINK()")
            ledger(tab, sec); t.js("render(1); render(1)")
            T = t.js("TOWN.tipBox ? NTARGETS(TOWN.tipBox.x, TOWN.tipBox.y, TOWN.tipBox.w, TOWN.tipBox.h) : []")
            T = [q for q in T if not q[0].startswith(('btn:tab ', 'btn:sec ', 'btn:close', 'btn:dock'))]
            for tag, x, y in T:
                t.js("(() => { HS.stock.wood += 2; return 1; })()")   # (and the wood just gained: its +2 must give way)
                at(x, y); M = t.js("NMARKS(NINK())"); hov += 1
                price = [m for m in M['m'] if m[3] == 'price']
                if len(price) >= 2: many += 1
                if M['over'] or (price and any(m[3] == 'gain' for m in M['m'])): bad.append([tab, tag, M])
            t.pg.mouse.move(3, 3); shut()
        t.check('the pointer on each of %d buttons and rows in FORGE > ARMS and BUILD (%d prices of two stores or more): no mark under the bar over another, and what a store just gained gives way to the price' % (hov, many), hov >= 10 and many >= 3 and not bad, bad[:3])

    # ---------------- a shown N pays a price of N ----------------
    shut(); t.js(HOME); t.step(5)
    sf = t.js("hSalveFood()")
    use(); t.look()
    if t.js("TOWN.sel") != '0p': use(); t.look()   # (with a pack on your back, the first press at the hearth only puts it down)
    t.js("(() => { HS.stock.food = hSalveFood() - 1e-7; HS.stock.wood = 60; HS.gear.salve = 0; return 1; })()"); t.look()
    lit = any(q[0] == 'btn:SALVE' for q in t.tags()); fc = chip('food')
    ok = press('btn:SALVE')
    r = t.js("[HS.gear.salve, HS.stock.food]")
    t.check(P + "%s food in the store: the top bar says %s, the hearth's SALVE (for %d) is lit, and boils one; the food goes to 0, not under" % (sf - 1e-7, fc, sf), t.js("TOWN.sel") == '0p' and fc == str(sf) and lit and ok and r[0] == 1 and 0 <= r[1] < 1e-6, [t.js("TOWN.sel"), fc, lit, ok, r])
    t.js("(() => { HS.stock.food = hSalveFood() - .3; HS.gear.salve = 0; return 1; })()"); t.look()
    fc = chip('food'); lit = any(q[0] == 'btn:SALVE' for q in t.tags())
    t.check(P + 'with %s food: the top bar says %s and SALVE is greyed: "%s"' % (sf - .3, fc, t.js("hSalveWhy()")), fc == str(sf - 1) and not lit and t.js("hSalveWhy()") == 'needs %d food, you have %s' % (sf, fc), [fc, lit, t.js("hSalveWhy()")])   # (8.3: with numbers)
    shut(); t.js("TOWN.sel = null"); t.step(2)
    if not phone:
        # (LEATHER, at the forge: 10 wood, 2 iron)
        t.js("(() => { HS.gear.a = 0; Object.assign(HS.stock, { wood: 60, iron: 2 - 1e-7 }); return 1; })()")
        ledger('forge', 'arms')
        ic = chip('iron'); lit = any(q[0] == 'btn:make LEATHER' for q in t.tags()); ok = press('btn:make LEATHER')
        r = t.js("[hOrders().some(o => o.ref === 'LEATHER'), HS.stock.iron]")
        t.check('%s iron: the top bar says %s, LEATHER (2 iron) is lit, and is ordered; the iron goes to 0' % (2 - 1e-7, ic), ic == '2' and lit and ok and r[0] and 0 <= r[1] < 1e-6, [ic, lit, ok, r])
        shut()
        # (a BLADE at the drill yard: 8 wood, 5 iron)
        t.js("(() => { Object.assign(HS.stock, { wood: 60, iron: 60 }); const k = Object.keys(HS.lots).find(q => HS.lots[q].k === 'barracks'); for (let i = 0; i < 4 && hTrainWhy('blade').startsWith('no room'); i++) HS.lots[k].lv++; HS.stock.iron = 5 - 1e-7; hDirty(); return 1; })()")
        p = t.js("(() => { const k = Object.keys(HS.lots).find(q => HS.lots[q].k === 'barracks'), r = hLotRect(k), a = [(r[0] + r[2] / 2 - TOWN.vl) * TOWN.z / VS.ui, (r[1] + r[3] / 2 - TOWN.vt) * TOWN.z / VS.ui]; return [k, PAGE(a[0], a[1])]; })()")
        t.pg.mouse.move(p[1][0], p[1][1]); t.js("render(1); render(1)"); t.pg.mouse.click(p[1][0], p[1][1]); t.step(2); t.look()
        n0 = t.js("HS.army.length"); ic = chip('iron'); lit = any(q[0] == 'btn:train blade' for q in t.tags()); ok = press('btn:train blade')
        r = t.js("[HS.army.length, HS.stock.iron, hTrainWhy('blade')]")
        t.check("%s iron: the top bar says %s, the drill yard's BLADE (5 iron) is lit, and takes a recruit; the iron goes to 0" % (5 - 1e-7, ic), t.js("TOWN.sel") == p[0] and ic == '5' and lit and ok and r[0] == n0 + 1 and 0 <= r[1] < 1e-6, [t.js("TOWN.sel"), ic, lit, ok, n0, r])
        t.key('Escape'); t.step(2); t.js("TOWN.sel = null"); t.pg.mouse.move(3, 3); t.step(2)
        # (a tent: 8 wood)
        t.js("(() => { Object.assign(HS.stock, { wood: 8 - 1e-7, stone: 60 }); return 1; })()")
        ledger('build')
        wc = chip('wood'); lit = any(q[0] == 'btn:build house' for q in t.tags()); ok = press('btn:build house')
        held = t.js("TOWN.place && TOWN.place.k"); n0 = t.js("Object.values(HS.lots).filter(L => L.k === 'house').length")
        spot = t.js("(() => { const R = hKindRoom('house', 1); if (!R.n) return null; const m = hMid(); R.spots.sort((a, b) => Math.hypot(a[0] - m, a[1] - 184) - Math.hypot(b[0] - m, b[1] - 184)); return R.spots[0]; })()")
        if held and spot:
            q = t.js("PAGE(%s, %s)" % ((spot[0] - t.js("TOWN.vl")) * t.js("TOWN.z / VS.ui"), (spot[1] - t.js("TOWN.vt")) * t.js("TOWN.z / VS.ui")))
            t.pg.mouse.move(q[0], q[1]); t.click(q[0], q[1])
            if t.js("!!TOWN.place"): t.click(q[0], q[1])
        r = t.js("[Object.values(HS.lots).filter(L => L.k === 'house').length, HS.stock.wood]")
        t.check('%s wood: the top bar says %s, a tent (8 wood) is lit in BUILD, and goes down; the wood goes to 0' % (8 - 1e-7, wc), wc == '8' and lit and ok and held == 'house' and r[0] == n0 + 1 and 0 <= r[1] < 1e-6, [wc, lit, ok, held, spot, n0, r])
        t.key('Escape'); t.step(2); shut()


def icons(t):
    """stone and iron, as drawn: the pictures themselves, and on the screen where the top bar and the prices show them"""
    S = t.js("""(() => { const px = im => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, im.width, im.height).data, P = [];
      for (let y = 0; y < im.height; y++) for (let x = 0; x < im.width; x++) { const i = (y * im.width + x) * 4; P.push(d[i + 3] > 128 ? [d[i], d[i + 1], d[i + 2]] : null); } return { w: im.width, h: im.height, P }; };
      return { stone: px(HICON.stone), iron: px(HICON.iron) }; })()""")
    mean = lambda P: [sum(p[k] for p in P if p) / max(1, sum(1 for p in P if p)) for k in range(3)]
    ms, mi = mean(S['stone']['P']), mean(S['iron']['P'])
    dist = sum((a - b) ** 2 for a, b in zip(ms, mi)) ** .5
    A = [p is not None for p in S['stone']['P']]; B = [p is not None for p in S['iron']['P']]
    iou = sum(1 for a, b in zip(A, B) if a and b) / max(1, sum(1 for a, b in zip(A, B) if a or b))
    t.check('stone and iron, as a card draws them (%dx%d): stone warm (%s), iron blue (%s), %d apart in colour; their shapes overlap %.2f' % (S['stone']['w'], S['stone']['h'], [round(v) for v in ms], [round(v) for v in mi], dist, iou),
            S['stone']['w'] <= 10 and ms[0] > ms[2] + 15 and mi[2] > mi[0] + 40 and dist >= 80 and iou <= .75, [ms, mi, dist, iou])
    # (on the screen: the top bar's chips, and the prices on the pages of FORGE and BUILD)
    def onscreen(top):
        t.js("(() => { for (const k in HFEEL.chip) delete HFEEL.chip[k]; return 1; })()"); t.js("NINK()"); B = t.js("NBAR()")
        D = [q for q in t.js("NICS()") if (q[2] < B[0]) == top]; img = Image.open(io.BytesIO(t.pg.screenshot())).convert('RGB'); out = {}
        for name, x, y in D:
            P, good, cols = S[name], 0, []
            for j in range(P['h']):
                for i in range(P['w']):
                    p = P['P'][j * P['w'] + i]
                    if not p: continue
                    q = t.js("PAGE(%s, %s)" % (x + i + .5, y + j + .5)); c = img.getpixel((int(q[0]), int(q[1])))
                    cols.append(c); good += max(abs(c[k] - p[k]) for k in range(3)) <= 24
            m = mean(cols); out.setdefault(name, []).append([round(good / max(1, len(cols)), 2), [round(v) for v in m]])
        return out
    t.js("(() => { Object.assign(HS.stock, { wood: 120, stone: 40, food: 60, iron: 20 }); return 1; })()"); t.pg.mouse.move(3, 3)
    bar = onscreen(True)
    ok = lambda o: 'stone' in o and 'iron' in o and all(g >= .8 and m[0] > m[2] + 15 for g, m in o['stone']) and all(g >= .8 and m[2] > m[0] + 40 for g, m in o['iron'])
    t.check('on the top bar, the stone chip shows the cream block and the iron chip the blue ingot, as drawn', ok(bar), bar)
    t.key('KeyF'); t.step(2)
    if t.js("HLED.sec[HLED.tab]") != 'arms':
        q = [x for x in t.tags() if x[0] == 'btn:sec arms']
        if q: t.click(q[0][1], q[0][2])
    t.pg.mouse.move(3, 3); t.js("Object.assign(HS.stock, { wood: 200, stone: 200, iron: 200, food: 200 })")   # (a price that can be paid shows its stores' pictures: one that cannot, why not, in words)
    fg = onscreen(False)
    t.key('Escape'); t.step(2); t.key('KeyB'); t.step(2); t.pg.mouse.move(3, 3)
    bd = onscreen(False)
    t.key('Escape'); t.step(2)
    # (as drawn: the very pictures, pixel for pixel, where the page shows them whole; a row dimmed, or partly under something, aside)
    t.check("the prices in FORGE > ARMS show iron's ingot, and BUILD's stone's block, as drawn (%d and %d of them whole)" % (sum(1 for g, m in fg.get('iron', []) if g >= .8), sum(1 for g, m in bd.get('stone', []) if g >= .8)),
            any(g >= .8 for g, m in fg.get('iron', [])) and any(g >= .8 for g, m in bd.get('stone', [])), [fg, bd])
    t.shot('hearth_numerals_icons.png')


t = Town()
run(t, False)
icons(t)
t.shot('hearth_numerals.png')
n_bad, errs = t.bad, list(t.errs)
t.b.close(); t.pw.stop()
print('at a desk: errors on the page: %d   checks that failed: %d' % (len(errs), n_bad), flush=True)

t = Town(size=(844, 390), phone=True)
run(t, True)
t.shot('hearth_numerals_phone.png')
t.bad += n_bad; t.errs = errs + t.errs
t.done()
