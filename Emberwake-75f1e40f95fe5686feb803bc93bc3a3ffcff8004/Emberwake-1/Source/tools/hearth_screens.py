#!/usr/bin/env python3
# The Hearth chapter's other pictures: the books, the cards, the map, the phone, and the few moments that want a town made
# just so. Each is taken in a town of its own, as a player gets the game: QUEST POPUPS off, but for the pictures of what
# QUEST POPUPS shows. hearth_pictures.py takes them after its own; or by themselves:
#   python3 tools/hearth_screens.py [folder [hearth_waits.jpg hearth_phone.jpg ...]]      (from Source; then python3 build.py)
# Every run is a new country, so no two runs give quite the same pictures: look at them before you keep them.
import io, json, math, os, sys
SOURCE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(SOURCE, 'tests', 'helpers'))
from hearth import Town, GROWN, WALK, HEARTH_URL, ON_TITLE
from PIL import Image

SIZE = (1120, 630)
WIDE = (1280, 720)   # (wide enough for the side columns of the map and the war table, and for a card beside the task)
MAKE = {}   # (what makes each picture: [the function, how its town is asked for])

# nothing comes to the gate, nobody new up the road, no festival, no beasts and nothing by the roadside: only what the picture is of
QUIET = """(() => { HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; HS.told.night1 = 2; HVIL.fest = 0; window.hWayTick = () => {}; TOWN.ask = null; TOWN.report = null; TOWN.repq = [];
  G.banner = null; G.bannerQ.length = 0; G.says = []; G.sayCur = null; TOWN.feed = []; HUI.toasts.length = 0; for (const u of HU.list) if (u.team !== 0) u.gone = true; return 1; })()"""
# (the banner, the news and the like put away: only the card or the note the picture is of)
HUSH = "(() => { G.banner = null; G.bannerQ.length = 0; G.says = []; G.sayCur = null; TOWN.feed = []; HUI.toasts.length = 0; TOWN.pops.length = 0; return 1; })()"
# the warden set down at a point, facing that way: [x, y, facing]
STAND = "(([x, y, a]) => { const c = HU.cmd; c.x = c.px = x; c.y = c.py = y; c.ang = a; c.path = null; c.mx = null; c.st = 'idle'; c.inv = 1e9; TOWN.camX = x; TOWN.camY = y; TOWN.snap = 1; return 1; })"
# a workplace or a home put up on the street: [lot, kind, level]
LOT = "(([k, kind, lv]) => { HS.lots[k] = { k: kind, lv, up: 0, b: 0, seed: 3, acc: 0 }; delete HS.ruins[k]; hBlocksBuild(); hAssign(); return 1; })"


def picture(name, **how):
    """What makes that picture. how: grown (a town some way along), quests (QUEST POPUPS on), plans (each building has to
    be learned first), phone, size."""
    def keep(f):
        MAKE['hearth_%s.jpg' % name] = (f, how); return f
    return keep


def shot(t):
    t.js("HWORN.cur = null; HWORN.a = 0; 0")   # (no words of an old thing the warden happens to stand by)
    t.js("for (let i = 0; i < 60; i++) render(1)"); return Image.open(io.BytesIO(t.pg.screenshot())).convert('RGB')


def put(im, out, name):
    os.makedirs(out, exist_ok=True); im.save(os.path.join(out, name), 'JPEG', quality=86, optimize=True, progressive=True); print('saved', name, im.size, flush=True)


def over(t, tag, k=.5):
    """The pointer on the thing of that name (the last drawn, if there are more), k of the way across it."""
    t.js("render(1); render(1)")
    p = t.pg.evaluate("""([n, k]) => { const r = cv.getBoundingClientRect(), s = r.width / cv.width * VS.ui, q = HITS.concat(HTIP.f === HITS ? HTIP.off : []).filter(h => h.tag === n).pop(); return q ? [r.left + (q.x + q.w * k) * s, r.top + (q.y + q.h / 2) * s] : null; }""", ['btn:' + tag, k])
    if not p:
        raise SystemExit('nothing called %r to point at: %s' % (tag, [q[0] for q in t.tags()]))
    t.pg.mouse.move(p[0], p[1]); t.step(2); t.js("for (let i = 0; i < 20; i++) render(1)")


def away(t):
    """The pointer out of the way: in the far corner (one left at the top would hold a tip open)."""
    t.pg.mouse.move(t.size[0] - 2, t.size[1] - 2)


def crop(im, box):
    return im.crop(tuple(int(v) for v in box))


# ---------------- the books ----------------
@picture('waits', grown=True)
def waits(t):
    t.open_build(); over(t, 'build well', .3); return shot(t)


@picture('plans', plans=True)
def plans(t):
    # (the first day: the fire lit, a few logs in the store)
    t.js("(() => { HS.fire = 1; HS.fuel = 1; HS.stock.wood = 40; HS.stock.stone = 9; HS.stock.food = 12; G.clock = .16; return 1; })()"); t.step(40); t.js(QUIET)
    t.open_build(); away(t); t.step(2); return shot(t)


@picture('people_board', grown=True)
def people_board(t):
    for k, kind in (('-4n', 'lumber'), ('4n', 'mason'), ('-1s', 'farm'), ('1s', 'farm')): t.pg.evaluate(LOT, [k, kind, 1])
    t.js("(() => { for (let i = 0; i < 4; i++) hFolkCome(); hAssign(); return HS.folk.length; })()"); t.step(500); t.js(QUIET)
    t.js("hLedger('town', 'people'); 0"); away(t); t.step(2); return shot(t)


@picture('forge_needs', grown=True)
def forge_needs(t):
    t.pg.evaluate(LOT, ['4n', 'forge', 1]); t.js("(() => { HS.gear.pick = 1; Object.assign(HS.stock, { wood: 240, stone: 160, iron: 34, ore: 12, ember: 14 }); return 1; })()"); t.step(60); t.js(QUIET)
    t.js("hLedger('forge'); 0"); away(t); t.step(2); return shot(t)


@picture('kin', grown=True)
def kin(t):
    # (the fire has seen a hound that hamstrings, a boar kept, a bear den made quiet and a hawk over a spring; three things learned, two emberkin)
    t.js("(() => { HS.kinSaw = { hound: 3, boar: 2, bear: 1, hawk: 1 }; HS.kinT = {}; for (const id of ['pace', 'chase', 'hide']) HS.kinT[id] = 1; while (HS.kin.length < 2) { HS.stock.ember = 60; if (!hKindle()) break; } HS.stock.ember = 40; return 1; })()"); t.step(60); t.js(QUIET)
    t.js("hLedger('forge', 'kin'); 0"); away(t); t.step(2); return shot(t)


@picture('legacy', grown=True)
def legacy(t):
    # (some way into the long game: a blood moon seen out, a rift sealed, an heirloom bought in the realm before)
    t.js("""(() => { HS.fire = 5; HS.raids = 9; HS.won = 8; HS.born = worldDays() - 18; HS.day = 18; Object.assign(HS.stock, { wood: 420, stone: 310, food: 260 }); return 1; })()"""); t.step(60); t.js(QUIET)
    t.js("hLedger('town', 'legacy'); 0"); away(t); t.step(2); return shot(t)


@picture('settings', grown=True)
def settings(t):
    t.js("closeUI(); PANEL.tab = 'SETTINGS'; UI.open = 'pause'; UI.pauseT = 0; 0"); away(t); t.step(1); return shot(t).crop((84, 116, 1036, 552))


# ---------------- the top bar, the hearth's card, the map and the war table ----------------
@picture('flow_tip', grown=True)
def flow_tip(t):
    t.js("(() => { for (let i = 0; i < 9; i++) hTierTick(); for (let i = 0; i < 330; i++) tick(); return 1; })()"); t.js(QUIET)
    t.pg.evaluate(STAND, [t.js("hMid()") + 30, 200, math.pi / 2]); t.js("(() => { G.clock = .16; HS.stock.food = 9; for (let i = 0; i < 310; i++) tick(); HS.stock.food = 7; return 1; })()"); t.step(4); over(t, 'stock food', .8); return shot(t)


@picture('ladders', grown=True)
def ladders(t):
    t.js("(() => { Object.assign(HS.stock, { wood: 240, stone: 230, iron: 60, ember: 14 }); G.clock = .3; for (let i = 0; i < 8; i++) hTierTick(); return HS.tier; })()"); t.step(200); t.js(QUIET)
    t.pg.evaluate(STAND, [t.js("hMid()") + 34, 200, math.pi]); t.js("TOWN.sel = '0p'; 0"); away(t); t.step(4); return shot(t)


@picture('map', grown=True, quests=True, size=WIDE)
def map_(t):
    t.js("(() => { const h = HC.regs.find(R => R.home); for (const R of HC.regs) if (Math.abs(R.i - h.i) + Math.abs(R.j - h.j) <= 1) { HS.seen[R.id] = 1; hFogRegion(R); } G.clock = .16; return 1; })()"); t.step(60); t.js(QUIET); t.step(2)
    t.js("hMapToggle(); 0"); away(t); t.step(4); return shot(t)


@picture('moon_next', grown=True, size=WIDE)
def moon_next(t):
    t.js("""(() => { const E = HS.endg; HS.fire = Math.max(4, BALANCE_CONFIG.rift.fire); HS.day = 4; G.clock = .45; E.riftNext = 0; HS.nextRaid = 0; for (const r of HS.rivals) { r.truce = 0; r.cd = 1; } let n = 0; while (!E.rift && n < 900) { TOWN.report = null; TOWN.repq = []; TOWN.ask = null; tick(); n++; }
      const h = HC.regs.find(R => R.home); for (const R of HC.regs) if (Math.abs(R.i - h.i) <= 1 && Math.abs(R.j - h.j) <= 1) HS.seen[R.id] = 1; return !!E.rift; })()"""); t.js(HUSH)
    t.js("hBoardToggle('table'); 0"); away(t); t.step(4); return shot(t)


# ---------------- home, and far from it ----------------
@picture('fireside')
def fireside(t):
    # (a young town late in the day: people sat about the fire, one at the pot, the dog, and the warden sat down with them)
    t.js("""(() => { HS.fire = 1; HS.fuel = 1; HS.lit = 1; Object.assign(HS.stock, { wood: 40, stone: 12, food: 60 }); for (let i = 0; i < 5; i++) hFolkCome(); for (const f of HS.folk) { hFolkFree(f); f.st = 'idle'; f.x = f.px = hMid() + 30; f.y = f.py = 190; } return 1; })()""")
    t.js(QUIET); t.pg.evaluate(STAND, [t.js("hMid()") + 46, t.js("HPLAN.fire") + 24, math.pi])
    t.js("for (let i = 0; i < 1000; i++) { G.clock = .605; HS.fuel = 1; HS.low = 0; tick(); if (i % 6 === 0) render(1); } 0"); t.js(HUSH); away(t); t.step(2)
    print('by the fire:', t.js("[HS.folk.map(f => f.act), hSitting(), HSIDE.dog && HSIDE.dog.st]")); return shot(t)


@picture('far')
def far(t):
    # (far out on a fair day, in a clearing with trees about it and the grass short, so that the birds on it can be seen: a
    # few come down, and butterflies over it)
    t.js("HS.fire = 1; HS.fuel = 1; HS.lit = 1; 0"); t.step(60); t.js(QUIET); t.js("window.hSitesTick = () => {}; 0")
    x, y, g, n = t.js("""(() => { const C = HC, L = []; hNatFresh(); for (const R of C.regs) if (R.ring > 1 && (R.bio === 'wood' || R.bio === 'crag') && hColdAt(R.cx, R.cy) < .1) for (let k = 0; k < 60; k++) { const x = Math.round(R.x + 330 + hh(k, 3, 7) * (HREG.w - 660)), y = Math.round(R.y + 200 + hh(k, 5, 9) * (HREG.h - 400)); if (hFree(x, y, 6, 0) || C.sites.some(s => Math.hypot(s.x - x, s.y - y) < s.r + 260)) continue;
      let w = 0, open = 0, tall = 0; for (let i = -9; i <= 9; i += 3) for (let j = -5; j <= 5; j++) if (hKindAt(x + i * 30, y + j * 30) === HK.wood) w++; for (let i = -6; i <= 6; i++) for (let j = -3; j <= 3; j++) if (hTinyLand(x + i * 18, y + j * 18)) open++; if (w < 16 || w > 46 || open < 80) continue;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) for (const q of hNatChunk((x - C.x0 >> 8) + i, (y - C.y0 >> 8) + j) || []) if (Math.abs(q[1] - x) < 130 && Math.abs(q[0] - y) < 80) tall++; L.push([x, y, hFarOut(x, y), tall, w]); } const good = q => q[2] - q[3] * .02 + q[4] * .015; return (L.sort((a, b) => good(b) - good(a))[0] || [0, 0, 0, 0]).slice(0, 4); })()""")
    if not g: raise SystemExit('hearth_far.jpg: no clearing in a far wood to stand in')
    t.pg.evaluate("([x, y]) => hFogReveal(x, y, 900)", [x, y]); t.pg.evaluate(STAND, [x, y, 0]); FAIR = "G.clock = .3; HWX.k = 'clear'; HWX.nk = ''; HWX.amt = 0; 0"; t.js(FAIR); t.js("render(1); TOWN.snap = 1; 0"); t.step(150)   # (long enough for the corner map to be drawn)
    t.pg.evaluate("""([x, y]) => { HTINY.b = []; HTINY.f = []; for (const [i, j] of [[-74, -30], [-88, -18], [-66, -14], [70, 34], [86, 24], [58, -46]]) if (hTinyLand(x + i, y + j)) { const b = hTinyBird(x + i, y + j, 0, true); b.face = i > 0 ? -1 : 1; b.life = b.hop = 1e9; }
      [[-34, -58], [40, -26], [-24, 44]].forEach(([i, j], k) => HTINY.f.push({ x: x + i, y: y + j, vx: .1, vy: .05, t: 60, life: 900, c: k, ph: k * 2 })); }""", [x, y])
    t.js(FAIR); t.step(6); away(t); t.js(HUSH); print('how far out:', g, 'tufts:', n, 'birds, butterflies:', t.js("[HTINY.b.filter(b => b.st === 'sit').length, HTINY.f.length]")); return shot(t)


# ---------------- moments ----------------
@picture('goal_bars', quests=True)
def goal_bars(t):
    # (the first evening's work done, and the fire next: wood and stone apart, one of them there)
    for k, kind in (('-1n', 'house'), ('1n', 'store'), ('-2n', 'lumber'), ('-1s', 'farm')): t.pg.evaluate(LOT, [k, kind, 1])
    t.js("""(() => { HS.fire = 1; HS.fuel = .8; HS.lit = 1; for (let i = 0; i < 2; i++) hFolkCome(); hAssign(); Object.assign(HS.stock, { wood: 21, stone: 8, food: 14 }); G.clock = .24; return 1; })()"""); t.step(320); t.js(QUIET)
    t.js("(() => { HS.stock.wood = 17; HS.stock.stone = 8; HS.pack.wood = 0; HS.pack.stone = 0; return 1; })()"); t.step(20); t.js(HUSH)
    t.pg.evaluate(STAND, [t.js("hMid()") + 30, 200, math.pi / 2]); away(t); t.step(6); t.js(HUSH); print('the task:', t.js("(hGoal() || {}).t")); return shot(t)


@picture('morning', quests=True, size=WIDE)
def morning(t):
    # (a small town over its second night, and the warden asleep by the fire until dawn)
    for k, kind in (('-1n', 'house'), ('1n', 'store'), ('-2n', 'house'), ('2n', 'lumber')): t.pg.evaluate(LOT, [k, kind, 1])
    t.js("(() => { HS.fire = 2; HS.fuel = .9; HS.lit = 1; for (let i = 0; i < 5; i++) hFolkCome(); hAssign(); Object.assign(HS.stock, { wood: 90, stone: 40, food: 60 }); G.clock = .58; updateSun(); return 1; })()"); t.step(60); t.js(QUIET)
    t.until("HOVN.on === 1", 4000, 20); t.js("(() => { HS.stock.wood += 34; HS.fuel = .46; hFolkCome(); return 1; })()"); t.step(900); t.js(HUSH)
    h = t.js("[hMid(), HPLAN.fire + 26]"); t.pg.evaluate(STAND, [h[0], h[1], -math.pi / 2]); t.step(8)
    n = t.js("HWD.near && HWD.near.hold"); t.pg.keyboard.down('KeyE'); t.step((n or 0) + 12); t.pg.keyboard.up('KeyE'); t.step(2)
    t.pg.evaluate("(most) => { let f = 0; while (hResting() && f < most) { for (let i = 0; i < hearthSpeed(); i++) tick(); f++; } render(1); return f; }", 900)
    on = t.until("TOWN.report && TOWN.report.title === 'MORNING' && TOWN.report.t > 0", 1500, 5)
    if not on: raise SystemExit('hearth_morning.jpg: the MORNING card never came up: %s' % t.js("[HOVN, G.clock, TOWN.report && TOWN.report.title]"))
    away(t); t.step(40); t.js("(() => { G.banner = null; TOWN.feed = []; G.says = []; G.sayCur = null; return 1; })()"); return shot(t)


@picture('builders_night', grown=True)
def builders_night(t):
    # (two blueprints: one by the street's lamps, lit after dark, and one out where none reaches; the warden between them)
    t.js("(() => { G.clock = .69; for (let i = 0; i < 3; i++) tick(); return 1; })()"); t.step(300)
    r = t.js("""(() => { HS.stock.wood = 160; HS.stock.stone = 120; const m = hMid(), out = { lit: null, dark: null }, ids = hVilLamps().map(l => l.id), was = HVIL.lit;
      const allLit = k => { HVIL.lit = {}; for (const i of ids) HVIL.lit[i] = 1; HWORK.lightT = -1; const v = hBldLit(k); HVIL.lit = was; HWORK.lightT = -1; return v; };
      const lay = (x, y) => { const g = hGridAt('house', x, y, 3); return hFreeWhy('house', g[0], g[1], { seed: 3 }) ? null : hBuildAt('house', g[0], g[1], 3); };
      let best = null, bd = 1e9;
      for (let dx = 40; dx <= 340 && !out.lit; dx += 12) for (const s of [1, -1]) { for (const y of [230, 242, 254, 218]) { const k = lay(m + s * dx, y); if (!k) continue; if (allLit(k)) { out.lit = k; break; } hRaze(k); } if (out.lit) break; }
      if (!out.lit) return out; const L = hLotAt(out.lit);
      for (let y = 380; y >= 270 && !out.dark; y -= 12) for (let dx = 0; dx <= 260; dx += 12) { let hitk = null; for (const s of [1, -1]) { const k = lay(L[0] + s * dx, y); if (!k) continue; if (!allLit(k)) { hitk = k; break; } hRaze(k); } if (hitk) { out.dark = hitk; break; } }
      HS.fell = []; hFellWaitSet(); return Object.assign(out, { at: L, dk: out.dark && hLotAt(out.dark) }); })()""")
    print('laid out', r)
    if not r['lit'] or not r['dark']: raise SystemExit('hearth_builders_night.jpg: no room for the two blueprints: %s' % r)
    x, y = (r['at'][0] + r['dk'][0]) / 2, (r['at'][1] + r['dk'][1]) / 2; t.js(QUIET)
    t.pg.evaluate(STAND, [x + (150 if r['dk'][0] <= r['at'][0] else -150), y, -math.pi / 2])   # (off to a side: a warden beside either has the ring their hands count inside drawn round it)
    t.until("(k => { const L = HS.lots[k]; return !L || !L.up || L.b > .35; })('%s')" % r['lit'], 5000, 20); t.js(QUIET); away(t); t.step(6)
    return shot(t)


@picture('gate_mending', grown=True)
def gate_mending(t):
    t.js("""(() => { HS.fell = []; hFellWaitSet(); HS.fuel = 1; HS.stock.wood += 80; hGateRaise(1); G.clock = .6; for (let i = 0; i < 3; i++) tick(); hGateHurt(1, 1e9); return 1; })()"""); t.js(QUIET)
    gx = t.js("Math.round(hGateX(1))"); t.pg.evaluate(STAND, [gx - 60, 188, 0]); t.pg.evaluate(WALK, [gx - 24, 186, 600]); t.step(8)
    t.pg.keyboard.down('KeyE'); t.until("HS.gate.e.hp >= HGATE[1].hp * .3", 1800, 2); t.pg.mouse.move(560, 330); t.js("for (let i = 0; i < 60; i++) render(1)"); im = shot(t); t.pg.keyboard.up('KeyE'); return im


@picture('king', grown=True)
def king(t):
    # (a town its warden left for too long: it has crowned the one longest in it. The king stands by the fire on a fair
    # morning, a guard at either side, and the warden has come home to look. The helpers leave kings out: here one is asked for)
    on = t.js("""(() => { const S = HS, B = BALANCE_CONFIG.king, u = HU.cmd, A = hClaim(); B.on = 1; S.throne = hThroneBlank(); S.fuel = 1; S.folk.forEach((f, i) => { f.day0 = 3 + i; });
      G.clock = .3; updateSun(); S.dayP = hDayPhase(); for (let i = 0; i < 3; i++) tick();
      let x = A.cx; while (hClaimGap(x, A.cy) < B.near + 240) x += 4; u.x = u.px = x; u.y = u.py = A.cy; u.inv = 1e9;
      S.throne.away = hKingNeed() - 1; tick(); tick(); return [S.throne.on, S.throne.k, S.folk.length, S.army.length]; })()""")
    if not on[0]: raise SystemExit('hearth_king.jpg: nobody was crowned: %s' % on)
    m, f = t.js("[hMid(), HPLAN.fire]"); t.pg.evaluate(STAND, [m + 10, f + 48, -math.pi * .75])
    t.js("""(() => { const C = hCourt(), K = C[0], x = hMid() - 18, y = HPLAN.fire + 19; C.forEach((q, i) => { q.x = q.px = q.tx = x + (i ? q.side * 10 : 0); q.y = q.py = q.ty = y + (i ? 3 : 0); q.rt = null; q.mv = 0; q.face = 1; });
      K.go = 0; K.wt = 1e6; K.lk = 1; G.clock = .3; updateSun(); return 1; })()""")
    t.step(700); t.js("(() => { G.clock = .3; updateSun(); return 1; })()"); t.js(HUSH); away(t); t.step(2); print('the king:', on, t.js("hCourt().map(q => [q.n, Math.round(q.x - hMid()), Math.round(q.y - HPLAN.fire), q.act])")); return shot(t)


@picture('hamlet', grown=True)
def hamlet(t):
    # (the village outside another warden's hall, or outside an outlaws' camp where that one is the larger, on an evening of
    # its third week: everyone round the fire. There is a truce, so nobody runs in from the warden who has come to look)
    v = t.js("""(() => { const S = HS; S.day = 16; G.clock = .49; updateSun(); hHamFresh(); hHamPeace = () => true; for (const r of S.rivals) hTruce(r, 9); let best = null, n = 0;
      for (const id in HC.castles) { const s = HC.sites[id], V = HHAM.V[id] = hHamPlan(s, HC.castles[id]), k = V.T.length + (s.kind === 'hold' ? .5 : 0); if (k > n) { n = k; best = V; } } if (!best) return null; hFogRegion(HC.regs[HC.sites[best.id].reg]); return [best.id, best.x, best.y, best.T.length]; })()""")
    if not v: raise SystemExit('hearth_hamlet.jpg: no village')
    # (whoever else is about is sent away, but not the hall's own men: with none of them left the place would have fallen, and its village with it)
    GONE = "(id => { const S = HSITE.live[id], own = new Set(S ? S.units : []); for (const u of HU.list) if (u.team !== 0 && !own.has(u)) u.gone = true; return 1; })(%d)" % v[0]
    # (the warden stands where nothing is in front of them, a little below the fire)
    SPOT = """(id => { const V = HHAM.V[id], t = Math.PI; for (let r = 60; r < 150; r += 6) for (const a of [.32, .68, .18, .82, .5]) { const x = V.x + Math.cos(a * t) * r, y = V.y + 8 + Math.sin(a * t) * r * .7;
      if (!hFree(x, y, 9, 0) && V.T.every(T => Math.abs(x - T.x) > T.w / 2 + 16 || y > T.y + 8 || y < T.y - T.h - 6)) return [x, y, Math.atan2(V.y - y, V.x - x)]; } return [V.x, V.y + 60, -t / 2]; })(%d)""" % v[0]
    t.pg.evaluate(STAND, t.js(SPOT))
    for _ in range(14): t.step(30); t.js(GONE)
    t.js("(() => { G.clock = .52; updateSun(); return 1; })()"); t.pg.evaluate(STAND, t.js(SPOT)); t.js(HUSH); away(t); t.js(GONE); t.step(16); t.js(HUSH); t.js("render(1)")
    print('the village:', v, t.js("(id => HHAM.V[id].work.P.map(f => [f.act, f.in]))(%d)" % v[0])); return shot(t)


@picture('cub_choice', grown=False)
def cub_choice(t):
    t.js("(() => { HS.fire = 2; HS.fuel = .9; HS.lit = 1; HS.stock.wood = 60; HS.stock.stone = 40; G.clock = .3; return 1; })()"); t.step(30); t.js(QUIET)
    d = t.js("(() => { const s = HC.sites.find(q => q.kind === 'den' && HC.regs[q.reg].home); hFogRegion(HC.regs[s.reg]); return { id: s.id, x: s.x, y: s.y, r: s.r }; })()")
    t.pg.evaluate(STAND, [d['x'], d['y'] + d['r'] + 60, -math.pi / 2]); t.step(40)
    t.js("""(id => { const s = HC.sites[id], V = HSITE.live[id]; if (V) for (const u of V.units) if (hAlive(u)) hHit(null, u, 9999); for (let i = 0; i < 400 && !hLandOf(s).c; i++) tick(); return 1; })(%d)""" % d['id'])
    c = t.js("(id => { const u = HBEASTS.cubs[id]; return u ? [u.x, u.y] : null; })(%d)" % d['id'])
    if not c: raise SystemExit('hearth_cub_choice.jpg: no cub in the den')
    t.js("(() => { for (const u of HU.list) if (u.team !== 0 && u.dead) u.gone = true; return 1; })()"); 
    # (behind the cub, as far as the den leaves room: the card lies over the middle of the picture and would cover the cub in front of the warden)
    p = t.js("(c => { for (const [x, y] of [[0, -18], [10, -16], [-10, -16], [16, -12], [-16, -12]]) if (!hFree(c[0] + x, c[1] + y, 5, 0)) return [c[0] + x, c[1] + y]; return [c[0] + 14, c[1] + 12]; })(%s)" % json.dumps(c))
    t.pg.evaluate(STAND, [p[0], p[1], math.pi / 2]); t.step(12); t.js(HUSH); t.key('KeyE'); t.step(3); away(t); t.step(2); t.js(HUSH)
    if not t.js("!!TOWN.ask"): raise SystemExit('hearth_cub_choice.jpg: nothing was asked: %s' % t.js("HWD.near && HWD.near.label"))
    return shot(t)


# a town far enough along for the nights that come later: a beacon, its walls, nobody of its own under arms (they would be at the wraith)
LATE = """(() => { const S = HS; S.fire = 4; S.fuel = .95; S.low = 0; S.doused = 0; S.lit = 1; S.rest = 0; for (const r of S.rivals) if (!r.truce && !r.out) hTruce(r, 9); return 1; })()"""


@picture('moon_wraith', grown=True)
def moon_wraith(t):
    t.js(LATE)
    t.js("""(() => { const S = HS, M = BALANCE_CONFIG.moon; for (const a of S.army) if (a.u) a.u.gone = true; S.army.length = 0; S.endg.rift = null; S.endg.riftNext = 1e9; delete S.lots['3n']; delete S.lots['-3n']; S.endg.moon = 0; S.endg.moonDay = 0; S.day = M.first; S.dayP = undefined; G.clock = M.from - .004; for (let i = 0; i < 5; i++) tick(); let n = 0; while (!S.endg.moon && n < 4000) { tick(); n++; } return S.endg.moon; })()""")
    # (the warden at the street's end while it comes; then a little way off, so that the fire, it and the corner map are all in the picture)
    r = t.js("""(() => { const c = HU.cmd; c.x = c.px = hMid() + 420; c.y = c.py = 190; c.inv = 1e9; const D = HEND.horde.find(u => u.mrole === 'douser'); for (const u of HEND.horde) if (u !== D) u.gone = true; let n = 0; while (D && !D.atFire && hAlive(D) && n < 4000) { tick(); n++; } return [!!D, D && D.atFire]; })()""")
    if not r[1]: raise SystemExit('hearth_moon_wraith.jpg: no wraith at the fire: %s' % r)
    t.pg.evaluate(STAND, [t.js("hMid()") + 96, 214, math.pi]); t.js("(() => { for (const u of HU.list) if (u.team !== 0 && u.mrole !== 'douser') u.gone = true; return 1; })()"); t.pg.mouse.move(400, 330); t.js("HWORN.cur = null; HWORN.a = 0; 0"); t.step(14); t.js(HUSH); return shot(t)


@picture('rift_card', grown=True)
def rift_card(t):
    t.js(LATE); t.js("(() => { const E = HS.endg; HS.fire = Math.max(4, BALANCE_CONFIG.rift.fire); return 1; })()")
    r = t.js("""(() => { const E = HS.endg; E.sealed = Math.max(E.sealed | 0, 1); E.best = 1; E.depth = 2; E.riftNext = 0; let n = 0; while (!E.rift && n < 900) { TOWN.report = null; TOWN.repq = []; TOWN.ask = null; tick(); n++; } const R = E.rift; if (!R) return null; hFogRegion(HC.regs[R.reg]); return { x: R.x, y: R.y, d: R.depth }; })()""")
    if not r: raise SystemExit('hearth_rift_card.jpg: no rift opened')
    print('rift', r); t.js(QUIET); t.js("G.clock = .4; 0")
    t.pg.evaluate(STAND, [r['x'] + 200, r['y'] + 60, math.pi]); t.step(6); t.pg.evaluate(WALK, [r['x'] + 20, r['y'] + 10, 900]); t.step(4); away(t); t.js(HUSH)
    if not t.js("!!TOWN.ask"): t.pg.evaluate(STAND, [r['x'] + 24, r['y'] + 16, math.pi]); t.step(6)
    if not t.js("!!TOWN.ask"): raise SystemExit('hearth_rift_card.jpg: it did not ask')
    return shot(t)


# ---------------- the page before the town ----------------
@picture('forge')
def forge(t):
    t.pg.goto(HEARTH_URL); t.pg.wait_for_function(ON_TITLE, timeout=60000); t.js("G.manual = true; for (let i = 0; i < 900 && HTF.up < 0; i++) render(1); 0"); t.pg.wait_for_timeout(900)   # (the wood behind it painted, and come up)
    q = [q for q in t.tags() if q[0] == 'btn:NEW TOWN'][-1]; t.pg.mouse.click(q[1], q[2]); t.js("for (let i = 0; i < 30; i++) { tick(); render(1); }"); away(t); return shot(t)


# ---------------- the phone ----------------
@picture('phone', grown=True, phone=True, size=(390, 844))
def phone(t):
    cdp = t.pg.context.new_cdp_session(t.pg); send = lambda kind, p=None: cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': p[0], 'y': p[1], 'id': 0}] if p else []})
    t.pg.evaluate(STAND, [t.js("hMid()") + 20, 214, 0]); t.js("G.clock = .3; HS.gear.pots = 1; HS.gear.salve = 2; 0"); t.step(60); t.js(QUIET); t.look(); three = [shot(t)]
    b = t.pg.locator('#mobileOrders').bounding_box(); p = [b['x'] + b['width'] / 2, b['y'] + b['height'] / 2]
    send('touchStart', p); t.step(5); send('touchMove', [p[0], p[1] - 70]); t.step(3); t.look(); three.append(shot(t)); send('touchEnd'); t.step(3)
    # (WHICH?: a finger between III and OUT on a soldier's row)
    t.js("hLedger('army', 'soldiers'); if (UI.open !== 'town') hLedger('army', 'soldiers'); 0"); t.look()
    at = t.js("(() => { const r = cv.getBoundingClientRect(), k = r.width / cv.width * VS.ui, o = HITS.filter(h => h.tag === 'btn:OUT')[1]; return [r.left + (o.x + 1.2) * k, r.top + (o.y + o.h / 2) * k]; })()")
    t.pg.touchscreen.tap(at[0], at[1]); t.look()
    if not t.js("!!TPICK.list"): raise SystemExit('hearth_phone.jpg: WHICH? was not asked')
    three.append(shot(t)); h = 844; w = 390; S = Image.new('RGB', (w * 3 + 24, h), (18, 16, 26))
    for i, im in enumerate(three): S.paste(im.resize((w, h), Image.LANCZOS), (i * (w + 12), 0))
    return S


# ---------------- a friend in the town ----------------
@picture('together', wire=True)
def together(w):
    h, g = w.host, w.guest
    h.evaluate("(() => { HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; window.hWayTick = () => {}; HVIL.fest = 0; G.clock = .3; const u = HU.cmd; u.x = u.px = hMid() + 40; u.y = u.py = 206; u.ang = Math.PI; u.inv = 1e9; HS.pack.wood = 8; HS.pack.food = 5; HS.gear.salve = 2; return 1; })()")
    g.evaluate("(() => { const u = HU.cmd; u.x = u.px = hMid() - 6; u.y = u.py = 212; u.ang = 0; return 1; })()"); w.run(420, 6)   # (long enough for the note and the ring of an arrival to be gone)
    h.evaluate("(() => { TOWN.snap = 1; HCO.give = { to: 'g1' }; mouse.out = true; G.banner = null; G.says = []; G.sayCur = null; TOWN.feed = []; for (let i = 0; i < 60; i++) render(1); return 1; })()"); w.run(4, 4)
    h.evaluate("for (let i = 0; i < 60; i++) render(1)"); return Image.open(io.BytesIO(h.screenshot())).convert('RGB')


def take(out, only=()):
    """Those pictures (all of them, if none is named), each in a town of its own. Says which could not be taken."""
    lost = []
    for name, (f, how) in MAKE.items():
        if only and name not in only: continue
        t = w = None
        try:
            if how.get('wire'):
                from wire import Wire
                w = Wire(size=SIZE); im = f(w)
            else:
                size = how.get('size', SIZE); t = Town(size, phone=how.get('phone', False), quests=how.get('quests', False), plans=how.get('plans', False)); t.size = size
                if not t.phone: away(t)
                if how.get('grown'): t.js(GROWN); t.step(90)
                t.js(QUIET); im = f(t)
            put(im, out, name)
        except SystemExit as e:
            lost.append(name); print('NOT TAKEN', e, flush=True)
        except Exception as e:
            lost.append(name); print('NOT TAKEN', name, type(e).__name__, str(e)[:900], flush=True)
        finally:
            for q in (t, w):
                if q:
                    if q.errs: print('errors on the page:', q.errs[:3], flush=True)
                    q.b.close(); q.pw.stop()
    if lost: print('could not be taken:', ', '.join(lost))
    return lost


if __name__ == '__main__':
    sys.exit(1 if take(sys.argv[1] if len(sys.argv) > 1 else os.path.join(SOURCE, 'guide', 'pictures'), set(sys.argv[2:])) else 0)
