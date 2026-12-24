# What the forge, the drill yard and the squads say a thing waits on (brief 8.3). With the pointer on every button of
# FORGE > ARMS, the forge's card (WORK and ARMS), the drill yard's card and ARMY > SQUADS in turn, and the pages as they
# stand, in four towns (no forge; a bloomery and little iron; the drill yard and a bloomery; a blacksmith's forge with a
# piece of the wild to make):
# - no reason is said twice on a page, nor twice in one tip;
# - every 'needs' names a building and the level it must be raised to, with what that costs ('needs the bloomery raised
#   to a BLACKSMITH'S FORGE (RAISE: 40 wood, 60 stone, 12 iron)'), or says goods with numbers ('needs 6 iron, you have 5');
#   never 'needs a better forge' or 'needs a FORGE';
# - every price drawn shows what you have of each, in brackets: '18 (19)';
# - a press on a 'needs' opens the card of the building it names (BUILD when there is none), at its WORK, where RAISE is;
# - in a low window, where the page beside the squads has no room for all of that line, it is said whole without its
#   price, above the page's foot, and the price is in the tip of each button that waits on it;
# - FORGE says how smelting is done, with the numbers of the bloomery's own recipe and day, and OPEN THE BLOOMERY opens it.
# (With the spells gone, 63-calm.js, the masterworks of the wild's pieces are gone too: at a bloomery nothing of the
# forge's own waits on its raising, and no rune-forged blade is offered at a blacksmith's forge.)
import os, sys, re, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

# (a frame drawn once more as it stands: every line written on it and in its tip, and every price drawn, and whether that
# price had what you have beside it)
HOOK = r"""(() => { if (window.FRAME) return 1; const rec = [], cost = []; let on = 0, tip = 0;
  for (const f of ['textS', 'drawText']) { const k = window[f]; window[f] = function (c, s, x, y) { if (on) rec.push([String(s), x, y, tip]); return k.apply(this, arguments); }; }
  const k0 = window.hTipDraw; window.hTipDraw = function () { tip = 1; try { return k0.apply(this, arguments); } finally { tip = 0; } };
  const k1 = window.hCostRow; window.hCostRow = function (c, C, x, y, center, pack, have) { if (on) cost.push([JSON.stringify(C), !!have, Math.round(x), Math.round(y)]); return k1.apply(this, arguments); };
  window.FRAME = box => { render(1); TOWN.tipAt = null; rec.length = 0; cost.length = 0; on = 1; try { render(1); } finally { on = 0; }
    const inB = r => !box || (r[1] >= box[0] - 2 && r[1] < box[0] + box[2] + 2 && r[2] >= box[1] - 2 && r[2] < box[1] + box[3] + 2);
    return { page: rec.filter(r => !r[3] && inB(r)).map(r => r[0]), tip: rec.filter(r => r[3]).map(r => r[0]), cost: cost.filter(q => inB([0, q[2], q[3]])) }; };
  window.TARGETS = (x, y, w, h) => { const inB = q => q.x >= x - 1 && q.y >= y - 1 && q.x + q.w <= x + w + 1 && q.y + q.h <= y + h + 1, big = VS.uw * VS.uh * BALANCE_CONFIG.readable.tipBig;
    return HITS.filter(q => q.tag && q.w * q.h < big && inB(q)).map(q => [q.tag, q.x + q.w / 2, q.y + q.h / 2]).concat((HTIP.f === HITS ? HTIP.off : []).filter(inB).map(q => ['(greyed)', q.x + q.w / 2, q.y + q.h / 2])); };
  window.PAGE = (x, y) => { const r = cv.getBoundingClientRect(), k = r.width / cv.width; return [r.left + x * VS.ui * k, r.top + y * VS.ui * k]; };
  window.SCR = (wx, wy) => [(wx - TOWN.vl) * TOWN.z / VS.ui, (wy - TOWN.vt) * TOWN.z / VS.ui];
  return 1; })()"""
QUIET = """(() => { HBESTS.t = 1e12; HS.nextRaid = 1e12; HS.come = 1e12; HSITE.ambT = 1e15; HU.cmd.maxhp = HU.cmd.hp = 99999; G.played = 4000; G.clock = .3;
  window.hSitesTick = () => {}; window.hWayTick = () => {}; window.hWildTick = () => {}; for (const u of HU.list) if (u.team !== 0) u.gone = true;
  TOWN.feed.length = 0; HUI.toasts.length = 0; G.banner = null; G.bannerQ.length = 0; return 1; })()"""
HOME = "(() => { const u = HU.cmd; u.x = u.px = hMid() + 10; u.y = u.py = HPLAN.fire + 8; u.st = 'idle'; TOWN.snap = 1; hNearScan(); return 1; })()"
LOT = "(k, kind, lv) => { HS.lots[k] = { k: kind, lv, up: 0, b: 0, seed: 5, acc: 0 }; delete HS.ruins[k]; }"

t = Town()
t.js(HOOK); t.step(30); t.grow(); t.js(QUIET); t.js(HOME); t.step(20)
# (every level's own name, of every building and of the fire: what a 'needs' must name)
LEVELS = t.js("[...new Set([].concat(...Object.keys(HB).map(k => (HB[k].lv || []).map(q => q.n)), HFIRE.map(q => q.n)))].filter(Boolean)")
FIRES = t.js("HFIRE.map(q => q.n)")
LEDGER = "TOWN.tipBox && [TOWN.tipBox.x, TOWN.tipBox.y, TOWN.tipBox.w, TOWN.tipBox.h]"
CARD = "(() => { const r = hCardRect(hCardHh(TOWN.sel)); return r; })()"
NEED = re.compile(r"\bneeds? (.+?)(?= \(|$)")


def at(x, y):
    p = t.js("PAGE(%s, %s)" % (x, y)); t.pg.mouse.move(p[0], p[1])


def needs_of(text):
    """each 'needs ...' said in a run of text: [what it names, the bracket after it] ('needs no bed', 'need not' are not)"""
    LV = '|'.join(re.escape(L) for L in sorted(LEVELS, key=len, reverse=True))
    out = []
    for m in re.finditer(r"\bneeds? (?!no |not\b)", text):
        rest = text[m.end():]
        if re.match(r"\d", rest):
            q = re.match(r"\d[^.;|]*?(?=$|[.;|]| [A-Z]{2,})", rest)
            out.append([q.group(0) if q else rest[:60], '']); continue
        q = re.match(r"([^.;|()]{0,60}?(?:" + LV + r")(?: raised to an? (?:" + LV + r"))?)(?: \(([^()]*)\))?", rest)
        out.append([q.group(1).strip(), q.group(2) or ''] if q else [rest[:70], ''])
    return out


def bad_need(what, paren):
    """why a 'needs' is not as 8.3 asks, or '' when it is"""
    if re.match(r"\d", what):
        return '' if (re.search(r"you have \d", what) or re.search(r"\d+ more ", what)) else 'goods with no numbers'
    if 'better forge' in what or re.search(r"\ba FORGE\b", what): return 'a forge with no level'
    named = [L for L in LEVELS if L in what]
    if not named: return 'names no level'
    if all(n in FIRES for n in named): return ''   # (the hearth's own level: its card has RAISE)
    if not (paren.startswith('RAISE:') or paren.startswith('BUILD:') or 'going up' in paren): return 'no price'
    return ''


def look(where, box, R):
    """the page as it stands: its reasons, each once and each as 8.3 asks; every price with what you have"""
    F = t.js("FRAME(%s)" % json.dumps(box))
    text = ' '.join(F['page'])
    N = needs_of(text)
    keys = [w + ' (' + p + ')' for w, p in N if not re.match(r"\d", w)]
    twice = sorted(set(k for k in keys if keys.count(k) > 1))
    R['twice'] += [[where, k] for k in twice]
    R['bad'] += [[where, w, p, b] for w, p in N for b in [bad_need(w, p)] if b]
    R['plain'] += [[where, q[0]] for q in F['cost'] if not q[1]]
    R['needs'] += [w + ' (' + p + ')' for w, p in N]
    return F, text


def sweep(where, box, R, skip=('btn:tab ', 'btn:sec ', 'btn:close', 'btn:dock', 'btn:need ', 'btn:open ')):
    """the pointer on each button of a box in turn: its tip says each reason once, each as 8.3 asks, prices with haves"""
    t.js("render(1); render(1)")
    T = [q for q in t.js("TARGETS(%s)" % ', '.join(str(v) for v in box)) if not q[0].startswith(skip)]
    n = 0
    for tag, x, y in T:
        at(x, y); F = t.js("FRAME(%s)" % json.dumps(box))
        if not F['tip']: continue
        n += 1; tip = ' | '.join(F['tip'])
        N = needs_of(' '.join(F['tip']))
        keys = [w + ' (' + p + ')' for w, p in N if not re.match(r"\d", w)]
        R['twice'] += [[where, tag, k] for k in sorted(set(k for k in keys if keys.count(k) > 1))]
        R['twice'] += [[where, tag, l] for l in sorted(set(l for l in F['tip'] if l.strip() and F['tip'].count(l) > 1))]
        R['bad'] += [[where, tag, w, p, b] for w, p in N for b in [bad_need(w, p)] if b]
        R['plain'] += [[where, tag, l] for l in F['tip'] if l.startswith('costs ') and not re.search(r"\(\d+\)", l)]
        R['plain'] += [[where, tag, q[0]] for q in F['cost'] if not q[1]]
        R['needs'] += [w + ' (' + p + ')' for w, p in N]
    t.pg.mouse.move(3, 3)
    return n


def report(where, R, n, least=3):
    t.check(where + ': the pointer on each of %d buttons: no reason said twice, on the page or in a tip' % n, n >= least and not R['twice'], R['twice'][:6])
    t.check(where + ': every "needs" names a building and its level, with its price (or goods, with numbers)', not R['bad'], R['bad'][:6])
    t.check(where + ': every price drawn shows what you have of each', not R['plain'], R['plain'][:6])


def press(tag):
    t.js("render(1); render(1)")
    q = [x for x in t.tags() if x[0] == tag]
    if q: t.pg.mouse.move(q[0][1], q[0][2]); t.click(q[0][1], q[0][2]); t.step(2); t.js("render(1); render(1)")
    return bool(q)


def ledger(key, tab, sec):
    t.key(key); t.step(2); t.js("render(1); render(1)")
    if t.js("HLED.sec[HLED.tab]") != sec: press('btn:sec ' + sec)
    t.pg.mouse.move(3, 3); t.js("render(1); render(1)")
    return t.js("[UI.open, HLED.tab, HLED.sec[HLED.tab]]") == ['town', tab, sec]


def shut():
    t.pg.wait_for_timeout(t.js("BALANCE_CONFIG.hold.esc") + 150)
    if t.js("UI.open"): t.key('Escape'); t.step(2)
    if t.js("TOWN.sel"):
        t.pg.wait_for_timeout(t.js("BALANCE_CONFIG.hold.esc") + 150); t.key('Escape'); t.step(2)
    t.pg.mouse.move(3, 3)


def card(key):
    """a click on the building out in the world, as a player opens its card"""
    t.js(HOME); t.step(4); t.pg.mouse.move(3, 3)
    p = t.js("(k => { const r = hLotRect(k), s = SCR(r[0] + r[2] / 2, r[1] + r[3] / 2); return PAGE(s[0], s[1]); })('%s')" % key)
    t.pg.mouse.move(p[0], p[1]); t.js("render(1); render(1)"); t.pg.mouse.click(p[0], p[1]); t.step(2); t.js("render(1); render(1)")
    t.pg.mouse.move(3, 3)
    return t.js("TOWN.sel") == key


ALL = {'twice': [], 'bad': [], 'plain': [], 'needs': []}

# ---------------- no forge at all ----------------
t.js("(() => { for (const k in HS.lots) if (HS.lots[k].k === 'forge') delete HS.lots[k]; HS.stock.iron = 5; hDirty(); return 1; })()")
R = {'twice': [], 'bad': [], 'plain': [], 'needs': []}
t.check('no forge: FORGE > ARMS opens from its key', ledger('KeyF', 'forge', 'arms'))
F, text = look('FORGE, no forge', t.js(LEDGER), R)
t.check("what the forge makes waits on a bloomery, said once with its price: 'need a BLOOMERY (BUILD: ...)'", re.search(r"needs? a BLOOMERY \(BUILD: [^)]*\d+ wood", text) is not None and 'smelting' not in text, text[:400])
n = sweep('FORGE, no forge', t.js(LEDGER), R)
report('FORGE with no forge', R, n, 2)   # (no forge: only the salve and the emberkin are buttons)
t.shot('forgeneeds_none.png')
ok = press('btn:need forge')
t.check("a press on it, with no forge to open: BUILD, where it is put up", ok and t.js("[UI.open, HLED.tab]") == ['town', 'build'], t.js("[UI.open, HLED.tab]"))
shut()

# ---------------- a bloomery, and little iron ----------------
t.js("(%s)('3s', 'forge', 1)" % LOT)
t.js("(() => { HS.stock.iron = 5; HS.stock.ore = 40; HS.stock.planks = 0; hAssign(); hDirty(); return 1; })()"); t.step(10); t.js(QUIET)
FK = '3s'
R = {'twice': [], 'bad': [], 'plain': [], 'needs': []}
t.check('a bloomery: FORGE > ARMS', ledger('KeyF', 'forge', 'arms'))
F, text = look('FORGE, a bloomery', t.js(LEDGER), R)
t.check("a bloomery: nothing it offers waits on its raising (the masterworks went with the spells)", "raised to a BLACKSMITH'S FORGE" not in text, text[:500])
sm = t.js("""(() => { const L = HS.lots['3s'], M = HB.forge.make[0], n = hWorkers('3s'); return { ins: Object.keys(M.in).map(r => M.in[r] + ' ' + r), out: M.out, n, day: Math.round(hLotDay(L, Math.max(1, n))) }; })()""")
want = "smelting is the bloomery's work: %s make 1 %s." % (' and '.join(sm['ins']), sm['out'])
want2 = ('%d hands smelt about %d a day' % (sm['n'], sm['day'])) if sm['n'] > 1 else ('1 hand smelts about %d a day' % sm['day']) if sm['n'] == 1 else 'each hand would smelt about %d a day' % sm['day']
def forge_tip():
    q = [q for q in t.tags() if q[0] == 'btn:open forge']
    if not q: return ''
    t.pg.mouse.move(q[0][1], q[0][2]); t.js("render(1); render(1)"); s = ' '.join(t.js("FRAME(null)")['tip']); t.pg.mouse.move(3, 3); t.js("render(1)"); return s


tip = forge_tip()
t.check("OPEN THE BLOOMERY, pointed at, says how smelting is done, from the bloomery's own recipe and day: '%s ... %s'" % (want, want2), want in tip and want2 in tip, [want, want2, tip])
n = sweep('FORGE, a bloomery', t.js(LEDGER), R)
F = t.js("FRAME(null)")
greyed = t.js("(() => { const o = hArmsList().find(q => !q.lv && q.why); return o && [o.n, o.why]; })()")
t.check("a greyed MAKE for want of goods says it with numbers: '%s'" % (greyed and greyed[1]), bool(greyed) and re.match(r"needs \d+ \w+, you have \d+", greyed[1]) is not None, greyed)
report('FORGE with a bloomery', R, n)
t.shot('forgeneeds_bloomery.png')
ok = press('btn:open forge')
t.check('OPEN THE BLOOMERY: its card, at its work', ok and t.js("[UI.open || null, TOWN.sel, HCARD.ftab | 0]") == [None, FK, 0], t.js("[UI.open, TOWN.sel, HCARD.ftab]"))
# (the card: its work, then what it makes for your own hands)
R = {'twice': [], 'bad': [], 'plain': [], 'needs': []}
box = t.js(CARD)
F, text = look("the bloomery's card", box, R)
t.check("its RAISE shows what you have of each: '40 (n) 60 (n) 12 (5)'", any(q[1] for q in F['cost']), F['cost'])
n = sweep("the bloomery's card, WORK", box, R)
ok = press('btn:forge ARMS')
t.check("ARMS, on the card", ok and t.js("HCARD.ftab") == 1)
F, text = look("the bloomery's card, ARMS", box, R)
t.check("ARMS: nor on the card", text.count("raised to a BLACKSMITH'S FORGE") == 0, text[-300:])
n += sweep("the bloomery's card, ARMS", box, R)
report("the bloomery's card", R, n)
t.shot('forgeneeds_card_arms.png')
ok = press('btn:need forge')
t.check("and no such line to press", not ok, t.js("[TOWN.sel, HCARD.ftab]"))
shut()
# (the squads: the armoury waits on the forge)
R = {'twice': [], 'bad': [], 'plain': [], 'needs': []}
t.check('ARMY > SQUADS', ledger('KeyK', 'army', 'squads'))
F, text = look('SQUADS', t.js(LEDGER), R)
t.check("the armoury's next arms wait on the forge, said once, priced: 'IRON ARMS and MAIL need the bloomery raised to ...'", text.count("raised to a BLACKSMITH'S FORGE (RAISE: ") == 1 and 'needs a FORGE' not in text, text[:600])
n = sweep('SQUADS', t.js(LEDGER), R)
report('ARMY > SQUADS', R, n)
t.shot('forgeneeds_squads.png')
t.js(HOME)
ok = press('btn:need forge')
t.check("a press on it opens the bloomery's card, at its work", ok and t.js("[UI.open || null, TOWN.sel, HCARD.ftab | 0]") == [None, FK, 0], t.js("[UI.open, TOWN.sel, HCARD.ftab]"))
shut()
# (the same page in a low window: under the armoury, beside the squads, there is no room for all of that line. It is said
# whole without its price, and ends above the page's foot; the price is in the tip of each button that waits on it, and
# a press on the line opens the bloomery's card as before)
t.resize(900, 520); t.step(3)
t.check('ARMY > SQUADS, the window low (900x520)', ledger('KeyK', 'army', 'squads'))
box = t.js(LEDGER); F = t.js("FRAME(%s)" % json.dumps(box)); text = ' '.join(F['page'])
foot = t.js("(() => { const q = HITS.find(q => q.tag === 'btn:need forge'), b = TOWN.tipBox; return q && b ? [Math.round(q.y + q.h), Math.round(b.y + b.h)] : null; })()")
t.check("900x520: what the armoury waits on is said once and whole, without its price, and ends above the page's foot", text.count("need the bloomery raised to a BLACKSMITH'S FORGE") == 1 and "FORGE (RAISE:" not in text and bool(foot) and foot[0] <= foot[1], [foot, text[-320:]])
tips = []
for tag, x, y in t.js("TARGETS(%s)" % ', '.join(str(v) for v in box)):
    if tag != '(greyed)': continue
    at(x, y); tips.append(' '.join(t.js("FRAME(%s)" % json.dumps(box))['tip']))
t.pg.mouse.move(3, 3)
priced = [q for q in tips if re.search(r"raised to a BLACKSMITH'S FORGE \(RAISE: [^)]*\d", q)]
t.check("900x520: its price is in the tip of each of the two buttons that wait on it", len(priced) == 2, tips)
t.shot('forgeneeds_squads_low.png')
t.js(HOME)
ok = press('btn:need forge')
t.check("900x520: and a press on it opens the bloomery's card, at its work", ok and t.js("[UI.open || null, TOWN.sel, HCARD.ftab | 0]") == [None, FK, 0], t.js("[UI.open, TOWN.sel, HCARD.ftab]"))
shut()
t.resize(1280, 720); t.step(3)

# ---------------- the drill yard (with a healer in the town), and the squads waiting on it ----------------
BK = t.js("Object.keys(HS.lots).find(k => HS.lots[k].k === 'barracks')")
t.js("(%s)('4s', 'healer', 1)" % LOT)
t.js("(() => { HS.lots['%s'].lv = 1; HS.sq.forEach(q => { q.dl = 2; q.dt = 0; }); Object.assign(HS.stock, { wood: 300, stone: 300, food: 200, iron: 5 }); hDirty(); return 1; })()" % BK); t.step(5); t.js(QUIET)
R = {'twice': [], 'bad': [], 'plain': [], 'needs': []}
t.check('a click on the drill yard opens its card', card(BK))
box = t.js(CARD)
F, text = look("the drill yard's card", box, R)
n = sweep("the drill yard's card", box, R)
report("the drill yard's card", R, n)
t.shot('forgeneeds_yard.png')
shut()
R = {'twice': [], 'bad': [], 'plain': [], 'needs': []}
t.check('ARMY > SQUADS, the yard not raised', ledger('KeyK', 'army', 'squads'))
F, text = look('SQUADS, a drill yard', t.js(LEDGER), R)
t.check("the next drill waits on the yard's raising, said once for all three squads: 'DRILL III needs the drill yard raised to a BARRACKS (RAISE: ...)'", text.count("the drill yard raised to a BARRACKS (RAISE: ") == 1 and "DRILL III needs the drill yard" in text, text[:600])
n = sweep('SQUADS, a drill yard', t.js(LEDGER), R)
report('ARMY > SQUADS with a drill yard', R, n)
t.shot('forgeneeds_squads_yard.png')
ok = press('btn:need barracks')
t.check("a press on it opens the drill yard's card", ok and t.js("TOWN.sel") == BK, t.js("[UI.open, TOWN.sel]"))
shut()

# ---------------- a blacksmith's forge, and a piece of the wild to make ----------------
t.js("(() => { HS.lots['%s'].lv = 2; HS.lots['3s'].lv = 2; HS.gear.w = 1; HS.gear.a = 1; HS.witch.bag.fang = 1; HS.stock.iron = 19; HS.stock.planks = 0; hDirty(); return 1; })()" % BK); t.step(5); t.js(QUIET)
R = {'twice': [], 'bad': [], 'plain': [], 'needs': []}
t.check("a click on the blacksmith's forge opens its card", card(FK))
press('btn:forge ARMS')
box = t.js(CARD)
F, text = look("the blacksmith's forge, ARMS", box, R)
t.check("at a blacksmith's forge (no rune-forged blade: the spells are gone), every price on the card shows what you have", 'RUNE-FORGED BLADE' not in text and F['cost'] and all(q[1] for q in F['cost']), F['cost'])
n = sweep("the blacksmith's forge, ARMS", box, R)
report("the blacksmith's forge's card", R, n)
t.shot('forgeneeds_card_master.png')
shut()
R = {'twice': [], 'bad': [], 'plain': [], 'needs': []}
t.check("FORGE > ARMS at a blacksmith's forge", ledger('KeyF', 'forge', 'arms'))
F, text = look("FORGE, a blacksmith's forge", t.js(LEDGER), R)
tip = forge_tip()
t.check("and there too the button says how smelting is done; FORGE asks for no piece of the wild", 'dire fang' not in text and "smelting is the work of the blacksmith's forge" in tip, [tip, text[:500]])
n = sweep("FORGE, a blacksmith's forge", t.js(LEDGER), R)
report("FORGE with a blacksmith's forge", R, n)
shut()
t.done()
