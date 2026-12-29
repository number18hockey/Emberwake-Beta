# Prompts that don't fight over E (brief 6.7, 8.12). Checked here, on the ground with the real keys: at the hearth with
# something on your back the store has room for, the prompt says where it goes (into the store), and a press puts it
# down and does nothing else; just after it went in (by itself, as you came up to the fire) E held there opens the card;
# E at the hearth never takes the road, with somewhere lit to go or not, a foe near or not (8.12: THE ROAD is on the
# hearth's card, TAKE THE ROAD, and a click on that opens it); the task at hand at the hearth is on its card. By a
# house going up with one of your people beside you, "lend a hand" is held and "talk to" is a tap, both said, both done
# with the one key; a word with someone never hides the work. The drill yard has its prompt, and the forge its own,
# which opens its card at ARMS (the copper sword's task says to press E at it). And the rules themselves,
# on what is in reach: the goal's thing first, a grey thing (the rest of the spoils with a full pack) never over one
# that can be done (the road from your fort), named under it instead; an old chest by a den you could also search: one
# prompt, the other named.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town, WALK

t = Town()
t.step(60)
QUIET = "window.hSitesTick = () => {}; window.hWayTick = () => {}; window.hWildTick = () => {}; HS.nextRaid = 1e9; G.clock = .3; HUI.toasts.length = 0; G.banner = null; G.bannerQ.length = 0; TOWN.report = null; TOWN.repq = []; for (const u of HU.list) if (u.team !== 0) u.gone = true; 0"
t.js("(() => { HS.fire = 1; HS.fuel = 1; Object.assign(HS.stock, { wood: 40, food: 40, stone: 20 }); return 1; })()")
t.js(QUIET); t.step(30)
NEAR = "(() => { const N = HWD.near; return N ? { label: N.label, sub: hPromptSub(N), tap: N.tap || '', held: N.holdW || '', hold: N.hold | 0 } : null; })()"
def walk(x, y):
    return t.pg.evaluate(WALK, [x, y, 900])
def near():
    t.step(7); return t.js(NEAR)   # (what is in reach is looked at every 6 ticks: 15-warden.js)
def tap_e():
    t.pg.keyboard.down('KeyE'); t.step(3); t.pg.keyboard.up('KeyE'); t.step(3)
HEARTH = t.js("[hMid(), HPLAN.fire + 14]")

# ---------------- the hearth: one press, one thing ----------------
# (no task at hand for now, so nothing of the goal's is at the hearth; and nothing on your back as you come in)
t.js("window.__goal = hGoal; window.hGoal = () => null; for (const r of HRES) HS.pack[r] = 0; 0")
walk(*HEARTH)
n = near()
t.check('with nowhere lit to go, the hearth offers no road', n and n['label'] == 'the hearth' and n['sub'] is None and n['hold'] == 0, n)
tap_e()
t.check('a press opens its card', t.js("TOWN.sel") == '0p', t.js("[TOWN.sel, UI.open]"))
tap_e()
t.check('and a press again puts it away', not t.js("TOWN.sel"), t.js("TOWN.sel"))
# (somewhere lit to go: a waystone)
st = t.js("(() => { const s = HC.way.stones.find(s => Math.hypot(s.x - hMid(), s.y - 184) > 600); if (!s) return null; HS.way.lit[s.reg] = 1; HS.seen[s.reg] = 1; hWayKeptFix(); return s.reg; })()")
t.until("!hFoeAware(HU.cmd, 260)", 60, 5)   # (a blow taken in the last 3 s counts as foes near: the waking leaves one)
n = near()
t.check('a waystone lit: the hearth still offers no road on E (8.12: one key, one job)', st is not None and n and n['label'] == 'the hearth' and n['hold'] == 0 and n['sub'] is None, [st, n])
# (wood on your back, and the store took a load a moment ago, so the pack waits its turn to empty itself)
t.js("HWD.bankT = HU.t; HS.pack.wood = 6; HS.stock.wood = 4; 0")
n = near()
t.check('wood on your back the store has room for: the prompt says where it goes, into the store, and nothing else', n and n['label'] == 'the hearth · put your load in the store' and n['hold'] == 0 and n['sub'] is None, n)
t.pg.keyboard.down('KeyE'); t.step(70); t.pg.keyboard.up('KeyE'); t.step(3)
r = t.js("[HS.pack.wood, HS.stock.wood, UI.open || '', TOWN.sel || '']")
t.check('E held to put it down: it goes in, and the road does not open, nor the card', r[0] == 0 and r[1] >= 10 and r[2:] == ['', ''], r)
n = near()
t.check('just after: the hearth has no hold for a moment, so a hold meant for the pack never takes the road', n and n['label'] == 'the hearth' and n['hold'] == 0, n)
# (playtest 4: walk in with wood, the pack empties itself by the fire, and E is held at once, meant to put it down)
walk(HEARTH[0] + 150, HEARTH[1]); w0 = t.js("HS.pack.wood = 6; HS.stock.wood = 4; HWD.bankT = -1e4; HS.stock.wood"); walk(*HEARTH)
t.pg.keyboard.down('KeyE'); t.step(70); t.pg.keyboard.up('KeyE'); t.step(3)
r = t.js("[HS.pack.wood, HS.stock.wood, UI.open || '', TOWN.sel || '']")
t.check('walking in with wood, E held at once: the pack is in the store, the card is open, THE ROAD is not', r[0] == 0 and r[1] >= w0 + 6 and r[2:] == ['', '0p'], r)
tap_e()
t.step(130); n = near()
t.check('a moment later there is still no road on E: the hearth, a press', n and n['label'] == 'the hearth' and n['hold'] == 0, n)
t.pg.keyboard.down('KeyE'); t.step(70); t.pg.keyboard.up('KeyE'); t.step(3)
t.check('a deliberate hold of E opens the card, never THE ROAD', t.js("UI.open") != 'travel' and t.js("TOWN.sel") == '0p', t.js("[UI.open, TOWN.sel]"))
t.js("render(1); render(1)"); rd = [q for q in t.tags() if q[0] == 'btn:road']
if rd: t.click(rd[0][1], rd[0][2]); t.step(2)
t.check("THE ROAD is on the hearth's card: a click on TAKE THE ROAD opens it", bool(rd) and t.js("UI.open") == 'travel', [rd, t.js("UI.open")])
t.key('Escape'); t.step(5)
t.check('(and it puts away)', not t.js("UI.open"), t.js("UI.open"))
t.js("TOWN.sel = null; 0")
# (wolves come for the town, as on the first night: 69-first-hour.js)
w = t.js("(() => { const u = HU.cmd, x = u.x + 140, y = u.y + 30; window.__wolf = []; hWildBand('wolf', 2, x, y, 2, { st: 'hunt', wake: 400, leash: 900, post: [x, y], night1: 1 }, __wolf); for (const w of __wolf) { w.calm = 0; w.night1 = 1; hWalkTo(w, u.x + 50, u.y + 10); } return __wolf.length; })()")
t.until("hFoeAware(HU.cmd, 260)", 120, 2); t.step(7)
n = t.js(NEAR)
t.check('a wolf near that knows you are there: the hearth, and nothing of a road under it', n and n['label'] == 'the hearth' and n['sub'] is None, n)
t.shot('hearth_prompts_foes.png')
t.js("(() => { for (const w of __wolf) w.gone = true; return 1; })()"); t.until("!hFoeAware(HU.cmd, 260)", 60, 5)
# (the task at hand at the hearth: boil a salve there. Its card is where that is done, so a press opens it and the road waits)
g = t.js("(() => { window.hGoal = __goal; HS.told.gf = 'salve'; HS.gear.salve = 0; Object.assign(HS.stock, { wood: 40, food: 40 }); const g = hGoal(); return g && [g.t, g.at]; })()")
n = near()
t.check('the task at hand points at the hearth (BOIL A SALVE): the hearth, a press', g and g[0] == 'BOIL A SALVE' and n and n['label'] == 'the hearth', [g, n])
tap_e()
t.check("a press opens the hearth's card, where SALVE is", t.js("TOWN.sel") == '0p', t.js("TOWN.sel"))
tap_e()
t.js("HS.told.salve1 = 1; HS.gear.salve = 2; 0")

# ---------------- a house going up, and one of your people beside you ----------------
t.grow(); t.js(QUIET); t.step(20)
k = t.js("""(() => { for (const r of HCOST) HS.stock[r] = 999; const m = hMid(); for (let dx = 60; dx <= 200; dx += 20) for (const s of [1, -1]) for (const y of [150, 140, 230, 250]) { const k = hBuildAt('house', m + s * dx, y, 3); if (k) return k; } return null; })()""")
spot = t.js("(k => { const [mx, by] = hLotAt(k); return [mx, by + 2]; })(%s)" % json.dumps(k))
walk(spot[0], spot[1] + 4); t.step(5)
f = t.js("""(() => { const u = HU.cmd, f = HS.folk.find(q => !q.out && !q.in); f.x = u.x + 4; f.y = u.y + 3; f.st = 'idle'; f.path = null; window.__talk = 0; const T = window.hFolkTalk; window.hFolkTalk = function (...a) { __talk++; return T(...a); }; return f.n; })()""")
t.js("(n => { const f = HS.folk.find(q => q.n === n), u = HU.cmd; f.x = u.x + 4; f.y = u.y + 3; return 1; })(%s)" % json.dumps(f))
n = near()
t.check('by a house going up, with %s beside you: lend a hand is the prompt, and talk to %s is said under it, on a tap' % (f, f),
        n and n['label'].startswith('lend a hand') and n['sub'] == ['tap: talk to ' + f, 0], n)
tap_e()
t.check('a tap of E: a word with them', t.js("__talk") == 1, t.js("__talk"))
b0 = t.js("(k => HS.lots[k].b)(%s)" % json.dumps(k))
t.pg.keyboard.down('KeyE'); t.step(120); t.pg.keyboard.up('KeyE'); t.step(2)
b1 = t.js("(k => HS.lots[k].b)(%s)" % json.dumps(k))
t.check('E held: you lend a hand, the house goes up faster, and no word is had', b1 > b0 and t.js("__talk") == 1, [b0, b1, t.js("__talk")])
t.js("(k => { hRaze(k); return 1; })(%s)" % json.dumps(k))

# ---------------- the drill yard ----------------
yard = t.js("(() => { const key = hKindOn('barracks'); if (!key) return null; const [mx, by] = hLotAt(key); return [key, mx, by + 4]; })()")
if yard:
    walk(yard[1], yard[2] + 6); n = near()
    t.check('by the drill yard: its own prompt, to train soldiers', n and n['label'].endswith(': train soldiers'), n)
    tap_e()
    t.check('and a press on it opens its card', t.js("TOWN.sel") == yard[0], t.js("TOWN.sel"))
    t.js("TOWN.sel = null; 0")
else:
    t.check('a drill yard in the grown town', False, yard)

# ---------------- the forge (the copper sword's task: "press E at it, or FORGE, ARMS") ----------------
t.js("(() => { HS.lots['3s'] = { k: 'forge', lv: 1, up: 0, b: 0, seed: 5, acc: 0 }; delete HS.ruins['3s']; hAssign(); return 1; })()"); t.step(10); t.js(QUIET)
forge = t.js("(() => { const key = hKindOn('forge'); if (!key) return null; const [mx, by] = hLotAt(key); return [key, mx, by + 4]; })()")
walk(forge[1], forge[2] + 6); n = near()
t.check("by the forge: its own prompt, for arms and tools", n and n['label'] == 'the bloomery: arms and tools', n)
t.js("HCARD.ftab = 0; 0"); tap_e()
t.check('and a press on it opens its card at ARMS, where the copper sword is made', t.js("TOWN.sel") == forge[0] and t.js("HCARD.ftab") == 1, [t.js("TOWN.sel"), t.js("HCARD.ftab")])
t.js("TOWN.sel = null; 0")

# ---------------- the rules, on what is in reach (15-warden.js hNearPick) ----------------
r = t.js("""(() => { const c = (label, sc, o) => Object.assign({ label, ref: label, sc, x: 0, y: 0, hold: 0, act: () => 0 }, o || {});
  const a = hNearPick([c('the rest of the spoils: your pack is full', 3, { grey: 1, why: 1 }), c('take the road from Blackmoor', 14)]);
  const b = hNearPick([c('drink at the spring', 6, { hold: 40 }), c('a hawk: it wants a BEAST YARD to come home to', 10)]);
  const d = hNearPick([c('open the old chest', 6, { hold: 60 }), c('search the den', 12, { hold: 50 })]);
  const e = hNearPick([c('talk to Bran', 2), c('the hearth', 12, { hold: 45, press: () => 0 })]);
  return [[a.label, hPromptSub(a)], [b.label, hPromptSub(b)], [d.label, hPromptSub(d)], [e.label, hPromptSub(e)]]; })()""")
t.check('the rest of the spoils with a full pack is greyed: it never hides the road from your fort, it is named under it', r[0] == ['take the road from Blackmoor', ['the rest of the spoils: your pack is full', 1]], r[0])
t.check('a hawk with no beast yard, over a spring to drink from: one held, the other a tap, both on E', r[1] == ['drink at the spring', ['tap: a hawk: it wants a BEAST YARD to come home to', 0]], r[1])
t.check('an old chest to open and a den to search, both held: the nearer is the prompt, the other is named', r[2] == ['open the old chest', ['also here: search the den', 0]], r[2])
t.check('a word with someone standing by the flame never sits over the hearth', r[3][0] == 'the hearth', r[3])
t.done()
