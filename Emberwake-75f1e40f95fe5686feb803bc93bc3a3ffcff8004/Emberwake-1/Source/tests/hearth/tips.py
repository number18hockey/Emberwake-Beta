# Tooltips that do not cover what you are reading (brief 6.4), with the pointer moved as a player moves it. Checked here:
# - in BUILD, FORGE > ARMS, ARMY > SQUADS, the hearth's card and the drill yard's card, the pointer on each button and row
#   in turn (the greyed ones too): its tip never lies over the pointer or the thing pointed at, nor over any button or row
#   in another column (the next column is being read), nor over the row under it in its own (read next); BUILD opens with no
#   tip left from where the pointer happened to rest; the hearth's SALVE tip leaves its RAISE row clear;
# - no line of any tip is written twice, and a tip is its name alone; or, where the name can be read already, the one line of
#   why not (the drill yard's TRAIN buttons) or of what it is for (a row of BUILD: 20-ui.js hTipDraw; tests/hearth/plain.py);
# - a tip is gone once the pointer has left the page;
# - a building in hand: its NOT HERE / PUT IT HERE stands clear of the warden and of the hearth's E;
# - with the order wheel up (Q held) and with the ledger open, the pointer on a building out in the world brings up no
#   world tip, while without them it does.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

# (the frame drawn once more as it stands: the tip in it, where it stands, the lines written in it, and what it lies over)
HOOK = r"""(() => { if (window.FRAME) return 1; const rec = []; let on = 0;
  for (const f of ['textS', 'drawText']) { const k = window[f]; window[f] = function (c, s, x, y) { if (on) rec.push([String(s), x, y]); return k.apply(this, arguments); }; }
  const k0 = window.hTipDraw; window.hTipDraw = function () { on = 1; try { return k0.apply(this, arguments); } finally { on = 0; } };   // (the lines of the tip itself, not what lies under it)
  const cut = (a, b) => { const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y); return ox > 0 && oy > 0 ? ox * oy : 0; };
  window.FRAME = () => { render(1); TOWN.tipAt = null; rec.length = 0; render(1);
    const A = TOWN.tipAt; if (!A) return null; const T = { x: A[0], y: A[1], w: A[2], h: A[3] }, mx = mouse.ux, my = mouse.uy, big = VS.uw * VS.uh * BALANCE_CONFIG.readable.tipBig;
    const lines = rec.map(r => r[0]);
    const boxes = HITS.concat(HTIP.f === HITS ? HTIP.off : []).filter(q => q.w * q.h > 0 && q.w * q.h < big); let E = null;
    for (const q of boxes) if (mx >= q.x && mx < q.x + q.w && my >= q.y && my < q.y + q.h && (!E || q.w * q.h < E.w * E.h)) E = q;
    const over = [];
    for (const q of boxes) { if (q === E || !cut(T, q)) continue; const col = !E || (q.x < E.x + E.w && q.x + q.w > E.x), nb = !!E && col && q.y >= E.y + E.h - 2 && q.y < E.y + E.h + Math.max(E.h, 16) + 3;
      const f = cut(T, q) / (q.w * q.h); if (f >= .05) over.push({ tag: q.tag || '', f: +f.toFixed(2), col, nb, r: [q.x, q.y, q.w, q.h] }); }   // (a tip's edge on a box's edge is not over it)
    return { at: A, lines, E: E && [E.x, E.y, E.w, E.h, E.tag || ''], onMe: mx >= T.x && mx < T.x + T.w && my >= T.y && my < T.y + T.h, onE: !!E && cut(T, E) > 0, over }; };
  // (what can be pointed at in a box of the screen: its tagged buttons and rows, and its greyed ones)
  window.TARGETS = (x, y, w, h) => { const inB = q => q.x >= x - 1 && q.y >= y - 1 && q.x + q.w <= x + w + 1 && q.y + q.h <= y + h + 1, big = VS.uw * VS.uh * BALANCE_CONFIG.readable.tipBig;
    return HITS.filter(q => q.tag && q.w * q.h < big && inB(q)).map(q => [q.tag, q.x + q.w / 2, q.y + q.h / 2]).concat((HTIP.f === HITS ? HTIP.off : []).filter(inB).map(q => ['(greyed)', q.x + q.w / 2, q.y + q.h / 2])); };
  window.PAGE = (x, y) => { const r = cv.getBoundingClientRect(), k = r.width / cv.width; return [r.left + x * VS.ui * k, r.top + y * VS.ui * k]; };
  window.SCR = (wx, wy) => [(wx - TOWN.vl) * TOWN.z / VS.ui, (wy - TOWN.vt) * TOWN.z / VS.ui];
  return 1; })()"""
QUIET = """(() => { HBESTS.t = 1e12; HS.nextRaid = 1e12; HS.come = 1e12; HSITE.ambT = 1e15; HU.cmd.maxhp = HU.cmd.hp = 99999; G.played = 4000; G.clock = .3;
  window.hSitesTick = () => {}; window.hWayTick = () => {}; window.hWildTick = () => {}; TOWN.feed.length = 0; HUI.toasts.length = 0; G.banner = null; G.bannerQ.length = 0; return 1; })()"""
HOME = "(() => { const u = HU.cmd; u.x = u.px = hMid() + 10; u.y = u.py = HPLAN.fire + 8; u.st = 'idle'; TOWN.snap = 1; hNearScan(); return 1; })()"

t = Town()
t.js(HOOK); t.step(30); t.grow(); t.js(QUIET)
# (a forge and a healer's want: the forge's arms to make; a drill yard with no healer for its MEDIC)
t.js("(() => { HS.lots['3s'] = { k: 'forge', lv: 1, up: 0, b: 0, seed: 5, acc: 0 }; delete HS.ruins['3s']; Object.assign(HS.stock, { wood: 300, stone: 300, iron: 60, food: 200 }); hDirty(); return 1; })()")
t.js(HOME); t.step(30)


def at(x, y):
    p = t.js("PAGE(%s, %s)" % (x, y)); t.pg.mouse.move(p[0], p[1])


def sweep(where, box, skip=()):
    """the pointer on each button and row of a box of the screen in turn: what each tip lies over, and its lines"""
    t.js("render(1); render(1)")
    T = [q for q in t.js("TARGETS(%s)" % ', '.join(str(v) for v in box)) if not any(q[0].startswith(s) for s in skip)]
    bad, twice, n = [], [], 0
    for tag, x, y in T:
        at(x, y); F = t.js("FRAME()")
        if not F: continue
        n += 1
        if F['onMe'] or F['onE']: bad.append([tag, 'over the pointer or the thing itself'])
        hit = [o for o in F['over'] if (not o['col']) or o['nb']]
        if hit: bad.append([tag, F['E'], [[o['tag'], o['f'], 'next' if o['nb'] else 'other column'] for o in hit]])
        d = sorted(set(l for l in F['lines'] if l.strip() and F['lines'].count(l) > 1))
        if d: twice.append([tag, d])
    t.check(where + ': the pointer on each of %d buttons and rows: no tip over the pointer, the thing itself, another column or the rows beside it' % n, n >= 3 and not bad, bad[:5])
    t.check(where + ': and no line of any of those tips written twice', not twice, twice[:5])
    return n

# ---------------- BUILD ----------------
t.pg.mouse.move(640, 330); t.js("render(1); render(1)")
b0 = t.js("(() => { const q = HITS.find(h => h.tag === 'btn:dock build'); return q && PAGE(q.x + q.w / 2, q.y + q.h / 2); })()")
t.key('KeyB'); t.step(2)
# (the pointer was resting where a button now stands: no tip from it until it moves)
t.js("render(1); render(1)")
tg = [q for q in t.tags() if q[0].startswith('btn:build ')]
if tg: t.pg.mouse.move(tg[0][1], tg[0][2])
t.key('KeyB'); t.step(2); t.key('KeyB'); t.step(2)
F = t.js("FRAME()")
t.check('BUILD opened with the pointer resting on one of its buttons: no tip until the pointer moves', t.js("UI.open") == 'town' and F is None, F)
t.pg.mouse.move(tg[0][1] + 6, tg[0][2] + 4) if tg else None
F = t.js("FRAME()")
t.check('and once it moves, the tip', F is not None, F)
B = t.js("TOWN.tipBox && [TOWN.tipBox.x, TOWN.tipBox.y, TOWN.tipBox.w, TOWN.tipBox.h]")
sweep('BUILD', B, skip=('btn:tab ', 'btn:sec ', 'btn:close', 'btn:dock'))
t.shot('hearth_tips_build.png')

# ---------------- FORGE > ARMS, ARMY > SQUADS ----------------
SKIP = ('btn:tab ', 'btn:sec ', 'btn:close', 'btn:dock')
for key, tab, sec in [('KeyF', 'forge', 'arms'), ('KeyK', 'army', 'squads')]:
    t.key(key); t.step(2); t.js("render(1); render(1)")
    if t.js("HLED.sec[HLED.tab]") != sec:
        q = [x for x in t.tags() if x[0] == 'btn:sec ' + sec]
        if q: t.pg.mouse.move(q[0][1], q[0][2]); t.click(q[0][1], q[0][2])
    t.pg.mouse.move(3, 3); t.js("render(1); render(1)")
    t.check('%s > %s is open' % (tab.upper(), sec.upper()), t.js("[UI.open, HLED.tab, HLED.sec[HLED.tab]]") == ['town', tab, sec], t.js("[UI.open, HLED.tab, HLED.sec[HLED.tab]]"))
    sweep('%s > %s' % (tab.upper(), sec.upper()), t.js("[TOWN.tipBox.x, TOWN.tipBox.y, TOWN.tipBox.w, TOWN.tipBox.h]"), skip=SKIP)
    t.shot('hearth_tips_%s.png' % sec)
    # (the squads' tip, and the pointer gone from the page: the tip goes with it; and comes back with the pointer)
    if sec == 'squads':
        T = [q for q in t.js("TARGETS(TOWN.tipBox.x, TOWN.tipBox.y, TOWN.tipBox.w, TOWN.tipBox.h)") if not q[0].startswith(SKIP)]
        had = None
        for tag, x, y in T:
            at(x, y); F = t.js("FRAME()")
            if F: had = (tag, x, y); break
        t.js("cv.dispatchEvent(new MouseEvent('mouseleave')); 1"); gone = t.js("FRAME()")
        if had: at(had[1] + 1, had[2])
        back = t.js("FRAME()")
        t.check('a squads tip (%s) is gone once the pointer leaves the page, and back when it returns' % (had and had[0]), had is not None and gone is None and back is not None, [had, gone, back is not None])
t.key('Escape'); t.step(2)

# ---------------- the hearth's card: SALVE and RAISE ----------------
t.js(HOME); t.key('KeyE'); t.step(3); t.js("render(1); render(1)")
tg = {q[0]: q for q in t.tags()}
s, r = tg.get('btn:SALVE'), t.js("(() => { const q = HITS.find(h => h.tag === 'btn:raise fire'); return q && [q.x, q.y, q.w, q.h]; })()")
F = None
if s: t.pg.mouse.move(s[1], s[2]); F = t.js("FRAME()")
ov = F and r and not (F['at'][0] + F['at'][2] <= r[0] or r[0] + r[2] <= F['at'][0] or F['at'][1] + F['at'][3] <= r[1] or r[1] + r[3] <= F['at'][1])
t.check("E at the hearth opens its card; the pointer on SALVE: its tip leaves the RAISE row clear", t.js("TOWN.sel") == '0p' and bool(s) and bool(r) and F is not None and not ov, [t.js("TOWN.sel"), bool(s), r, F and F['at']])
sweep("the hearth's card", t.js("TOWN.tipBox ? [TOWN.tipBox.x, TOWN.tipBox.y, TOWN.tipBox.w, TOWN.tipBox.h] : [0, 0, 1, 1]"), skip=SKIP)
t.shot('hearth_tips_hearth.png')
t.key('Escape'); t.step(2)

# ---------------- the drill yard's card: MEDIC with no healer, TRAIN with nobody to train ----------------
# (nobody without a trade, and here nobody at one either: TRAIN says why, once; no healer in the town: MEDIC says it, once)
t.js("(() => { for (const k in HS.lots) if (HS.lots[k].k === 'healer') delete HS.lots[k]; hDirty(); return 1; })()")
t.pg.mouse.move(3, 3)
p = t.js("(() => { const k = Object.keys(HS.lots).find(q => HS.lots[q].k === 'barracks'), r = hLotRect(k), s = SCR(r[0] + r[2] / 2, r[1] + r[3] / 2); return [k, PAGE(s[0], s[1])]; })()")
t.pg.mouse.move(p[1][0], p[1][1]); t.js("render(1); render(1)"); t.pg.mouse.click(p[1][0], p[1][1]); t.step(2); t.js("render(1); render(1)")
t.check('a click on the drill yard opens its card', t.js("TOWN.sel") == p[0], [t.js("TOWN.sel"), p[0]])
t.js("HS.folk = HS.folk.filter(f => f.job || f.out); render(1); render(1)")   # (everyone at a trade)
whys = t.js("HCLS_K.map(k => [k, hTrainWhy(k)])")
t.check('and in it, MEDIC wants a healer and the others someone to train', any(w[1].startswith("needs a HEALER'S HUT (BUILD: ") for w in whys) and any(w[1].startswith('nobody to train') for w in whys), whys)
sweep("the drill yard's card", t.js("TOWN.tipBox ? [TOWN.tipBox.x, TOWN.tipBox.y, TOWN.tipBox.w, TOWN.tipBox.h] : [0, 0, 1, 1]"), skip=SKIP)
# (each TRAIN button in turn, greyed: its name is on it, and its tip is the reason and nothing else)
said = []
t.js("render(1); render(1)")
offs = t.js("HTIP.f === HITS ? HTIP.off.map(q => [q.x + q.w / 2, q.y + q.h / 2]) : []")
for x, y in offs:
    at(x, y); F = t.js("FRAME()")
    if F: said.append(F['lines'])
whyl = sorted(set(w[1] for w in whys if w[1]))
J = [' '.join(L) for L in said]   # (8.3: a reason with its price is long, and the tip wraps it: its lines are read as one)
t.check("each greyed TRAIN button's tip is why not, and nothing else: " + ' / '.join(whyl), len(said) >= 2 and all(j in whyl for j in J), said[:4])
t.shot('hearth_tips_drill.png')
t.key('Escape'); t.step(2); t.js("TOWN.sel = null"); t.step(2)

# ---------------- a building in hand: its tip clear of the warden and the hearth's E ----------------
t.js(HOME); t.step(20); t.pg.mouse.move(3, 3)
t.key('KeyB'); t.step(2); t.js("render(1); render(1)")
b = [q for q in t.tags() if q[0] == 'btn:build house']
if b: t.pg.mouse.move(b[0][1], b[0][2]); t.click(b[0][1], b[0][2])
t.step(2)
held = t.js("!!TOWN.place && TOWN.place.k")
# (the warden on the screen, and the hearth's E over the stones: their boxes, as the screen has them: 14-view.js, the prompt
# over the thing at hand, with no banner up)
BOXES = """(() => { const u = HU.cmd, k = TOWN.z / VS.ui, a = SCR(u.x - 8, u.y - 26), N = HWD.near, out = { warden: [a[0], a[1], 16 * k, 28 * k] };
  if (N) { const lab = hPromptWords(N.label, N.hold), w = textW(lab) + 10 + (mobileDevice ? 0 : textW('E') + 9), p = SCR(N.x - w / 2, N.y - (N.h || 22) - 13); out.E = [p[0], p[1], w * k, 13 * k]; }
  return out; })()"""
bad, n = [], 0
for who in ['warden', 'E']:
    bx = t.js(BOXES)
    if who not in bx: continue
    x, y, w, h = bx[who]; at(x + w / 2, y + h / 2); F = t.js("FRAME()")
    if not F: continue
    n += 1; T = F['at']; bx = t.js(BOXES)
    for k2, (x, y, w, h) in bx.items():
        if not (T[0] + T[2] <= x or x + w <= T[0] or T[1] + T[3] <= y or y + h <= T[1]): bad.append([who, k2, T, [x, y, w, h], F['lines'][:1]])
t.check('a tent in hand (%s): with the pointer on the warden and on the hearth\'s E, its NOT HERE / PUT IT HERE stands clear of both' % held, held == 'house' and n == 2 and not bad, [held, n, bad])
t.shot('hearth_tips_place.png')
t.key('Escape'); t.step(2)
t.check('Escape puts it away', not t.js("!!TOWN.place") and not t.js("UI.open"), [t.js("!!TOWN.place"), t.js("UI.open")])

# ---------------- the wheel and the ledger: no world tip over them ----------------
# (a building of the town out beside where the ledger stands: the warden a little along the street, so it shows there; one
# that no card of the news lies over just then, for the pointer would be on the card)
t.pg.mouse.move(3, 3)
spot = None
for d in [0, 60, 120, 180, -60, -120, -180, 240, -240]:
    t.js("(() => { const u = HU.cmd; u.x = u.px = hMid() + %d; u.y = u.py = 186; TOWN.snap = 1; return 1; })()" % d); t.step(10)
    t.key('KeyB'); t.step(2); t.js("render(1); render(1)")
    L = t.js("[TOWN.tipBox.x, TOWN.tipBox.x + TOWN.tipBox.w]"); t.key('Escape'); t.step(2)
    spot = t.js("""(([l, r]) => { for (const k in HS.lots) { const R = hLotRect(k), a = SCR(R[0], R[1]), b = SCR(R[0] + R[2], R[1] + R[3]), cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2;
      for (const x of [a[0] + 3, b[0] - 3, cx]) if ((x < l - 6 || x > r + 6) && x > 4 && x < VS.uw - 4 && cy > 40 && cy < VS.uh - 60 && !HITS.some(h => h.w * h.h < VS.uw * VS.uh / 2 && x >= h.x && x < h.x + h.w && cy >= h.y && cy < h.y + h.h)) return [k, x, cy]; } return null; })""" + "(%s)" % json.dumps(L))
    if spot: break
tip0 = None
if spot:
    at(spot[1], spot[2]); F = t.js("FRAME()"); tip0 = F and F['lines'][:1]
t.check('beside where the ledger stands, a building of the town: the pointer on it brings up its tip (%s)' % (tip0 and tip0[0]), bool(spot) and bool(tip0), [spot, tip0])
# (Q held: the wheel of orders)
t.pg.keyboard.down('KeyQ'); t.step(25)
wheel = t.js("!!HARMY.wheel")
F = t.js("FRAME()") if spot else None
t.check('Q held, the wheel of orders up: the same pointer brings up no world tip over it', wheel and (F is None or F['lines'][:1] != tip0), [wheel, F and F['lines'][:2]])
t.shot('hearth_tips_wheel.png')
t.pg.keyboard.up('KeyQ'); t.step(5)
# (the ledger open)
t.key('KeyB'); t.step(2)
if spot: at(spot[1], spot[2] + 1)
F = t.js("FRAME()")
t.check('the ledger open: the pointer on that building out beside it brings up no world tip', t.js("UI.open") == 'town' and (F is None or F['lines'][:1] != tip0), [t.js("UI.open"), F and F['lines'][:2]])
t.key('Escape'); t.step(2)
t.js(HOME); t.step(10)

# ---------------- A WINDOW DRAGGED THIN ----------------
# (640 across at a desk is 320 of the game's own pixels. The store full of wood, so QUESTS has a word of advice whose tip is
# longer than that: it is written on two lines and stays on the page, and the short tips beside it are as they were)
t.pg.mouse.move(3, 3); t.resize(640, 900); t.step(3)
t.js("(() => { if (UI.open) closeUI(); HS.stock.wood = hCap(); hDirty(); hLedger('quests', 'now'); if (UI.open !== 'town') hLedger('quests', 'now'); return 1; })()"); t.step(2); t.js("render(1); render(1)")
rows = [q for q in t.js("TARGETS(0, 0, VS.uw, VS.uh)") if q[0].startswith('btn:advice ')]
off, said, wide = [], [], 0
for tag, x, y in rows:
    at(x, y); F = t.js("(() => { const F = FRAME(); return F && { at: F.at, lines: F.lines, uw: VS.uw, uh: VS.uh, w: Math.max(0, ...F.lines.map(l => textW(l))), onMe: F.onMe }; })()")
    if not F: continue
    A = F['at']; said.append(' '.join(F['lines'])); wide = max(wide, len(' '.join(F['lines'])))
    if A[0] < 0 or A[1] < 0 or A[0] + A[2] > F['uw'] or A[1] + A[3] > F['uh'] or F['w'] + 10 > A[2] or F['onMe']: off.append([tag, A, [F['uw'], F['uh']], F['lines'][:3]])
t.check('640x900: QUESTS is open, with the word that the store is full of wood among its advice', t.js("[UI.open, HLED.tab]") == ['town', 'quests'] and any(q[0] == 'btn:advice full' for q in rows), [t.js("[UI.open, HLED.tab]"), [q[0] for q in rows]])
t.check('640x900: a tip longer than the window is wide (%d letters) is on the page, all of it, with its words inside it and off the pointer' % wide, wide > 56 and len(said) >= 1 and not off, off or said)
t.shot('hearth_tips_thin.png')
t.pg.mouse.move(3, 3); t.js("closeUI(); 0"); t.resize(1280, 720); t.step(3)
t.done()
