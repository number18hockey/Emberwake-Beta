# A gate you can see mending, and help mend (game/16-hearth/91-builders.js; its hooks in 7-raids.js, 15-warden.js,
# 14-view.js, 8-panels.js and 90-flow.js; its numbers in BALANCE_CONFIG.gate). Checked here, as the brief's test has it:
# the east gate broken at dusk with 50 wood in the store shows how much of it stands, on it and in its tip; the warden
# holding E at it brings it to "hung again" within about 30 seconds, and the store's wood drops by just what the news
# says it took. Then: it mends by itself at night while no foe is near, and waits while one is (and says so); a gate
# half mended is kept with the town, and an older save without the new fields opens; drawn without a fault.
import os, sys, json, re
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town, WALK

t = Town()
t.grow(); t.step(200)
GC = t.js("BALANCE_CONFIG.gate")
t.check('the gate\'s mending numbers are in the config', all(k in GC for k in ('quiet', 'mendNight', 'foeR', 'handMend', 'handR')) and GC['mendNight'] == 1 and GC['foeR'] >= 200, GC)
AWAY = "(() => { const u = HU.cmd; u.x = u.px = hMid() - 900; u.y = u.py = 700; u.path = null; u.mx = null; return 1; })()"
AT = "([wx, wy]) => { render(1); const r = cv.getBoundingClientRect(), k = r.width / cv.width; return [r.left + (wx - TOWN.vl) * TOWN.z * k, r.top + (wy - TOWN.vt) * TOWN.z * k]; }"


def settle():
    t.js("for (let i = 0; i < 60; i++) render(1)")   # (the view follows the warden over a few frames: let it settle before pointing)


def hover_tip(wx, wy):
    for _ in range(4):   # (pointed again while the view is still drifting after the warden)
        settle()
        p = t.js("(" + AT + ")(%s)" % json.dumps([wx, wy]))
        t.pg.mouse.move(p[0], p[1]); t.js("render(1); render(1)")
        if t.js("TOWN.hoverKey") == 'ge':
            break
    return t.js("TOWN.tip ? TOWN.tip.map(l => l[0]) : null")


# ---------------- broken at dusk, with 50 wood in the store ----------------
r = t.js("""(() => { HS.told.night1 = 2; HS.nextRaid = 1e9; HVIL.fest = 0; HS.fell = []; hFellWaitSet(); HS.fuel = 1; HS.stock.wood += 60; const ok = hGateRaise(1); HS.stock.wood = 50; G.clock = .62;
  const g = hGateOf(1); return [ok !== false, g.lv, g.hp, HGATE[g.lv].hp]; })()""")
t.check('an east gate stands (a timber gate, whole)', r[0] and r[1] == 1 and r[2] == r[3], r)
GMAX = r[3]
t.step(2); t.js("TOWN.feed.length = 0; 0")
r = t.js("(() => { hGateHurt(1, 1e9); const g = hGateOf(1); return [g.down, g.hp, G.dn, TOWN.feed.map(f => f.text)]; })()")
t.check('broken at dusk: the east gate is down', r[0] == 1 and r[1] == 0 and r[2] > .2 and any('east gate is down' in s for s in r[3]), r)
gx = t.js("Math.round(hGateX(1))")
t.js("(() => { const u = HU.cmd; u.x = u.px = hMid(); u.y = u.py = 184; u.path = null; u.mx = null; return 1; })()")
w = t.pg.evaluate(WALK, [gx - 24, 186, 1200]); t.step(8)
r = t.js("[HWD.near && HWD.near.label, HWD.near && HWD.near.hold, hGateMendNow('e')]")
t.check('the warden at it: hold E to mend the east gate (and it says it was struck, and mends once nobody is at it)', bool(r[0]) and r[0].startswith('mend the east gate') and r[1] > 0 and r[2]['k'] == 'struck', [w, r])
tip = hover_tip(gx, 184)
t.check('its tip names it, and no more (kept plain: 63-calm.js)', bool(tip) and len(tip) == 1 and not any('MENDING' in s for s in tip), tip)
t.shot('hearth_gate_broken.png')

# ---------------- mended by hand ----------------
wood0 = t.js("HS.stock.wood"); t.js("TOWN.feed.length = 0; HS.fuel = 1; 0")
t.pg.keyboard.down('KeyE')
t0 = t.js("HU.t")
t.until("HS.gate.e.hp >= HGATE[1].hp * .12", most=1200, by=1)
mid = t.js("[hGateMendNow('e'), HWD.act && HWD.act.hand, G.dn]")
tip = hover_tip(gx, 184)
t.shot('hearth_gate_mending.png')
# (the bar of a held E, as it is drawn: how many, over whatever is being done)
BARS = """(() => { const P = CanvasRenderingContext2D.prototype, f = P.fillRect; let n = 0; P.fillRect = function (x, y, w, h) { if (w === 18 && h === 3 && this.fillStyle === '#120d1f') n++; return f.apply(this, arguments); };
  try { render(1); } finally { P.fillRect = f; } return n; })()"""
r = [t.js(BARS), t.js("(() => { const A = HWD.act, N = HWD.near, u = HU.cmd; HWD.near = { ref: 'x', x: u.x, y: u.y, h: 22 }; HWD.act = { n: 'x', t: 10, of: 40 }; const n = %s; HWD.near = N; HWD.act = A; return n; })()" % BARS)]
t.check('the gate has a bar of its own: no second one, empty, hangs under it (what else is held at still has one)', r == [0, 1], r)
t.check('under the warden\'s hands it mends, and how much stands is kept (its tip still names it and no more)', mid[0] and mid[0]['on'] and mid[0]['hand'] and mid[1] == 'gate:e' and mid[0]['pct'] >= 12 and bool(tip) and len(tip) == 1, [mid, tip])
ok = t.until("!HS.gate.e.down", most=2400, by=1)
t1 = t.js("HU.t")
t.pg.keyboard.up('KeyE'); t.step(1)
wood1 = t.js("HS.stock.wood")
feed = t.js("TOWN.feed.map(f => f.text)")
said = [s for s in feed if 'east gate is hung again' in s]
n = int(re.search(r'\((\d+) wood so far\)', said[0]).group(1)) if said and re.search(r'\((\d+) wood so far\)', said[0]) else -1
secs = (t1 - t0) / 60
t.check('held E brings it to "hung again" within about 30 seconds', ok and secs <= 30, [ok, round(secs, 1), t.js("[HS.gate.e.hp, HS.gate.e.down]")])
t.check('the news says the wood it took, and the store\'s wood dropped by just that', n > 0 and wood0 - wood1 == n, [wood0, wood1, n, said])

# ---------------- at night, by itself, while no foe is near ----------------
t.js(AWAY)
t.js("G.clock = .72; 0"); t.step(2)
hp0 = t.js("HS.gate.e.hp")
t.step(GC['quiet'] + 300)
r = t.js("[G.dn, HS.gate.e.hp, hGateMendNow('e')]")
t.check('at night, with no foe near, it mends by itself out of the store', r[0] <= .3 and r[1] > hp0, [hp0, r])
r = t.js("""(() => { const f = hUnit({ team: 1, x: hGateX(1) + BALANCE_CONFIG.gate.foeR * .7, y: 184, hp: 9999, maxhp: 9999, spd: 0 }); window.__foe = f; const hp = HS.gate.e.hp; for (let i = 0; i < 240; i++) tick(); render(1);
  return [hp, HS.gate.e.hp, hGateMendNow('e'), hGateTipLines(1).map(l => l[0])]; })()""")
t.check('a foe within reach of it in the dark: the mending waits, and says why', r[0] == r[1] and r[2] and not r[2]['on'] and r[2]['k'] == 'foe' and any('foe is near' in s for s in r[3]), r)
t.shot('hearth_gate_foe.png')
r = t.js("(() => { window.__foe.gone = true; const hp = HS.gate.e.hp; for (let i = 0; i < 240; i++) tick(); return [hp, HS.gate.e.hp]; })()")
t.check('gone again: it mends on', r[1] > r[0], r)

# ---------------- kept with the town ----------------
r = t.js("""(() => { const g = HS.gate.e; g.hp = HGATE[1].hp * .1; g.down = 1; g.mw = 7; const d = JSON.parse(JSON.stringify(hearthSave())); hearthLoad(d); hearthBegin(false);
  const h = HS.gate.e, out = [h.down, Math.round(h.hp), h.mw]; const d2 = JSON.parse(JSON.stringify(hearthSave())); delete d2.gate.e.dn; delete d2.gate.e.mw; d2.gate.e.hp = HGATE[1].hp * .6; hearthLoad(d2); hearthBegin(false);
  return [out, [HS.gate.e.down, Math.round(HS.gate.e.hp), HS.gate.e.mw]]; })()""")
t.check('a gate half mended is kept down, with the wood it has taken; an older save without either opens', r[0] == [1, round(GMAX * .1), 7] and r[1] == [0, round(GMAX * .6), 0], r)
t.js("G.clock = .3; 0"); t.step(4)
t.js("(() => { const u = HU.cmd; u.x = u.px = hGateX(1) - 30; u.y = u.py = 186; u.path = null; u.mx = null; return 1; })()"); t.step(30); settle()
p = t.js("(" + AT + ")(%s)" % json.dumps([gx, 184]))
t.pg.mouse.move(p[0], p[1]); t.js("render(1); render(1)"); t.click(p[0], p[1]); t.step(2); t.js("render(1); render(1)")
t.check('a click on it opens its card', t.js("TOWN.sel") == 'ge', t.js("[TOWN.sel, TOWN.hoverKey]"))
t.shot('hearth_gate_card.png')
t.check('drawn, broken, mending and waiting, without a fault', not t.errs, t.errs[:2])
t.done()
