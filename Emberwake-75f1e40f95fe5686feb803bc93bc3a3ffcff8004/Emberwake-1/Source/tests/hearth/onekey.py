# One key, one job at the hearth (brief 8.12: game/16-hearth/69-first-hour.js hHearthNear, hHearthFull; 15-warden.js
# hPackBankable; 49-wayside.js hTravelFrom, hTravelOpen; 18-wartable.js hTableTravel; 83-holds.js hPausedMark; 8-panels.js
# the top bar). With a waystone lit (somewhere for THE ROAD to go) and the real keys: E held at the hearth with a full
# pack puts it in the store and THE ROAD never opens, on any tick of it; with the store full, the prompt says so and what
# would make room, E held opens nothing and the pack stays on your back, and it is said why. THE ROAD's ways in: TAKE
# THE ROAD on the hearth's card, and the war table's TRAVEL HERE, on a lit waystone's region and on a place taken, each
# opening THE ROAD with that place chosen (and no TRAVEL HERE where the road cannot be taken from where you stand). THE
# ROAD, the war table and the ledger each hold the day, and kept plain (63-calm.js) no PAUSED mark is written for it, nor
# words under a page on a phone.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
import hearth
from hearth import Town, WALK

QUIET = """(() => { window.hSitesTick = () => {}; window.hWayTick = () => {}; window.hWildTick = () => {}; HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e12; if (HS.life) HS.life.next = 1e9;
  G.clock = .3; updateSun(); HUI.toasts.length = 0; G.banner = null; G.bannerQ.length = 0; TOWN.report = null; TOWN.repq = []; for (const u of HU.list) if (u.team !== 0) u.gone = true;
  window.__goal = hGoal; window.hGoal = () => null; for (const r of HRES) HS.pack[r] = 0; G.says = []; G.sayCur = null; return 1; })()"""
NEAR = "(() => { const N = HWD.near; return N ? { label: N.label, sub: hPromptSub(N), hold: N.hold | 0 } : null; })()"
PAUSED = lambda: [q for q in t.tags() if q[0] == 'btn:PAUSED']

t = Town()
t.step(60)
# (the fire at a campfire, and a barn: room in the store for a full pack)
t.js("(() => { HS.fire = 2; HS.fuel = 1; HS.lots['2n'] = { k: 'store', lv: 2, up: 0, b: 0, seed: 5, acc: 0 }; delete HS.ruins['2n']; hBlocksBuild(); Object.assign(HS.stock, { wood: 40, food: 40, stone: 20 }); return hCap(); })()")
t.js(QUIET); t.step(30)
def near():
    t.step(7); return t.js(NEAR)   # (what is in reach is looked at every 6 ticks: 15-warden.js)
HEARTH = t.js("[hMid(), HPLAN.fire + 14]")
# (a waystone lit, far off: THE ROAD has somewhere to go)
st = t.js("(() => { const s = HC.way.stones.find(s => Math.hypot(s.x - hMid(), s.y - 184) > 600); if (!s) return null; HS.way.lit[s.reg] = 1; HS.seen[s.reg] = 1; hWayKeptFix(); return s.reg; })()")
# (on every tick from now on: was THE ROAD open)
t.js("(() => { window.__road = 0; const f = hCamTick; window.hCamTick = function () { if (UI.open === 'travel') __road++; return f.apply(this, arguments); }; return 1; })()")
t.until("!hFoeAware(HU.cmd, 260)", 400, 10)   # (a blow taken in the last 3 s counts as foes near: the waking leaves one)
t.pg.evaluate(WALK, [HEARTH[0], HEARTH[1], 900])
t.step(260)   # (the deeds of such a town are paid into the store in its first few seconds, one at a time: 21-economy.js)

# ---------------- a full pack, the store with room ----------------
# (the store took a load a moment ago, so the pack waits its turn to empty itself by the fire)
full = t.js("(() => { HS.pack.wood = hPackCap(); HS.stock.wood = 10; HWD.bankT = HU.t; TOWN.log.length = 0; return [HS.pack.wood, hCap()]; })()")
n = near()
t.check('a full pack (%d wood) at the hearth: the prompt says where it goes, the store, and offers nothing else' % full[0], n and n['label'] == 'the hearth · put your load in the store' and n['hold'] == 0 and n['sub'] is None, n)
t.pg.keyboard.down('KeyE'); t.step(80); t.pg.keyboard.up('KeyE'); t.step(3)
r = t.js("[HS.pack.wood, HS.stock.wood, UI.open || '', TOWN.sel || '', __road, TOWN.log.slice(0, 4).map(e => e.text)]")
t.check('E held: the load goes into the store, and THE ROAD never opens (on no tick of it), nor the card', st is not None and r[0] == 0 and r[1] == 10 + full[0] and r[2:5] == ['', '', 0] and ('You brought home %d wood.' % full[0]) in r[5], [st, r])

# ---------------- the store full ----------------
t.js("(() => { HS.stock.wood = hCap(); HS.pack.wood = 10; HWD.bankT = HU.t; TOWN.log.length = 0; return 1; })()")
n = near()
nxt = t.js("hCapNext()")
t.check('the store full of wood, wood on your back: the prompt says the store is full, and what would make room', n and n['label'] == 'the hearth · the store is full' and n['sub'] == [nxt, 1] and n['hold'] == 0, [n, nxt])
t.pg.keyboard.down('KeyE'); t.step(80); t.pg.keyboard.up('KeyE'); t.step(3)
r = t.js("[HS.pack.wood, HS.stock.wood === hCap(), UI.open || '', TOWN.sel || '', __road, TOWN.log.slice(0, 4).map(e => e.text)]")
said = [s for s in r[5] if s.startswith('The store is full')]
t.check('E held: nothing opens, the load stays on your back, and it is said why', r[:5] == [10, True, '', '', 0] and said and said[0].endswith('Your load stays on your back.'), r)
t.pg.mouse.move(640, 600); t.js("render(1)"); t.shot('hearth_onekey_full.png')
# (after dark the hold still rests you: the load could not go in anyway)
t.js("(() => { G.clock = .8; updateSun(); return 1; })()")
n = near()
t.check('after dark, the store still full: the hold rests you until dawn', n and n['label'] == 'the hearth · the store is full · hold: rest until dawn' and n['hold'] > 0, n)
t.js("(() => { G.clock = .3; updateSun(); HS.pack.wood = 0; HS.stock.wood = 40; return 1; })()")

# ---------------- THE ROAD: from the hearth's card ----------------
n = near()
t.pg.keyboard.down('KeyE'); t.step(3); t.pg.keyboard.up('KeyE'); t.step(3)
road = [q for q in t.tags() if q[0] == 'btn:road']
t.check('nothing on your back, a press: the hearth\'s card, with TAKE THE ROAD on it', n and n['label'] == 'the hearth' and t.js("TOWN.sel") == '0p' and road, [n, t.js("TOWN.sel"), bool(road)])
if road:
    t.click(road[0][1], road[0][2]); t.step(2)
o = t.js("[UI.open || '', hearthSpeed(), HWAY.fromN || '']")
pm = PAUSED()
t.check('TAKE THE ROAD opens THE ROAD from the hearth; the day waits, and no PAUSED mark is written', o == ['travel', 0, 'the hearth'] and not pm, [o, pm])
t.js("render(1); render(1)")
t.shot('hearth_onekey_road.png')
t.key('Escape'); t.step(3)

# ---------------- the war table: PAUSED, and TRAVEL HERE ----------------
t.pg.mouse.move(640, 360)
t.key('KeyM'); t.key('Tab'); t.js("render(1); render(1)")
o = t.js("[UI.open || '', hearthSpeed()]")
pm = PAUSED()
t.check('M, then TAB: the war table; the day waits, and no PAUSED mark', o == ['wartable', 0] and not pm, [o, pm])
BOARD = "(() => { const h = HITS.find(q => q.tag === 'btn:board'), r = cv.getBoundingClientRect(), s = r.width / cv.width * VS.ui; return [r.left, r.top, s, h.x, h.y, h.w / HC.tw]; })()"
# (a point of the board on the page: a place of the country at (wx, wy))
def on_board(wx, wy):
    b = t.js(BOARD); x0 = t.js("HC.x0"); y0 = t.js("HC.y0")
    return [b[0] + (b[3] + (wx - x0) / 16 * b[5]) * b[2], b[1] + (b[4] + (wy - y0) / 16 * b[5]) * b[2]]
# (a point in the lit waystone's region well away from every place on the board, so the click takes the region)
pt = t.js("""(reg => { const R = HC.regs[reg], b = HITS.find(q => q.tag === 'btn:board'), k = b.w / HC.tw; let best = null, bd = -1;
  for (let y = HC.y0 + R.j * HREG.h + 20; y < HC.y0 + (R.j + 1) * HREG.h - 20; y += 16) for (let x = HC.x0 + R.i * HREG.w + 20; x < HC.x0 + (R.i + 1) * HREG.w - 20; x += 16) {
    const d = Math.min(...HC.sites.filter(s => HS.seen[s.reg]).map(s => Math.hypot(s.x - x, s.y - y) / 16 * k)); if (d > bd) { bd = d; best = [x, y]; } }
  return [best, bd]; })(%s)""" % json.dumps(st))
p = on_board(*pt[0])
t.click(p[0], p[1]); t.js("render(1); render(1)")
sel = t.js("HWT.sel && [HWT.sel.site, HWT.sel.reg]")
go = [q for q in t.tags() if q[0] == 'btn:travel here']
t.check('a click on the lit waystone\'s region: its card has TRAVEL HERE', sel == [-1, st] and go, [sel, st, pt, bool(go)])
if go:
    t.click(go[0][1], go[0][2]); t.step(2)
o = t.js("[UI.open || '', HWAY.dests && HWAY.dests[HWAY.sel] ? [HWAY.dests[HWAY.sel].k, HWAY.dests[HWAY.sel].id] : null, hearthSpeed()]")
t.check('TRAVEL HERE: THE ROAD, with that waystone chosen; no PAUSED mark', o == ['travel', ['stone', st], 0] and not PAUSED(), [o, len(PAUSED())])
t.key('Escape'); t.step(3)
# (a place taken, out in the country: cleared and quiet)
site = t.js("""(() => { const u = HU.cmd, L0 = HC.sites.filter(s => s.kind === 'barrow' && Math.hypot(s.x - u.x, s.y - u.y) > 900 && !HC.sites.some(q => q !== s && Math.hypot(q.x - s.x, q.y - s.y) < 260));
  const s = L0[0]; if (!s) return null; HS.seen[s.reg] = 1; hFogReveal(s.x, s.y, 200); const L = hLandOf(s); L.c = worldDays(); L.n = 0; L.left = null; delete HSITE.live[s.id]; return [s.id, s.x, s.y, hTravelSiteOk(s)]; })()""")
t.key('KeyM'); t.key('Tab'); t.js("render(1); render(1)")
p = on_board(site[1], site[2])
t.click(p[0], p[1]); t.js("render(1); render(1)")
sel = t.js("HWT.sel && [HWT.sel.site, HWT.sel.reg]")
go = [q for q in t.tags() if q[0] == 'btn:travel here']
t.check('a click on a place taken: its card has TRAVEL HERE too', site and site[3] and sel and sel[0] == site[0] and go, [site, sel, bool(go)])
if go:
    t.click(go[0][1], go[0][2]); t.step(2)
o = t.js("[UI.open || '', HWAY.dests && HWAY.dests[HWAY.sel] ? [HWAY.dests[HWAY.sel].k, HWAY.dests[HWAY.sel].id] : null]")
t.check('...and THE ROAD opens with that place chosen', o == ['travel', ['site', site[0]]], o)
t.key('Escape'); t.step(3)
# (out in the country, by nothing of yours: no road from where you stand, and no TRAVEL HERE. Some way off that place, on
# whichever side of it the waystone lit above does not stand)
t.js("""(() => { const u = HU.cmd, s = HC.sites.find(q => q.id === %d); for (let k = 0; k < 24; k++) { const a = k * Math.PI / 4, d = 700 + (k >> 3) * 150; u.x = u.px = s.x + Math.cos(a) * d; u.y = u.py = s.y + Math.sin(a) * d; if (hInCountry(u.x, u.y, 60) && !hTravelFrom()) break; }
  u.path = null; TOWN.snap = 1; return [hTravelFrom()]; })()""" % site[0])
t.step(3); t.key('KeyM'); t.key('Tab'); t.js("render(1); render(1)")
p = on_board(site[1], site[2])
t.click(p[0], p[1]); t.js("render(1); render(1)")
o = [t.js("UI.open || ''"), t.js("hTravelFrom()"), [q for q in t.tags() if q[0] == 'btn:travel here']]
t.check('out in the country by nothing of yours: the place\'s card has no TRAVEL HERE (no road from where you stand)', o[0] == 'wartable' and o[1] is None and not o[2], o)
t.key('Escape'); t.step(3)
t.js("(() => { const u = HU.cmd; u.x = u.px = hMid() + 40; u.y = u.py = HPLAN.fire + 20; u.path = null; TOWN.snap = 1; return 1; })()"); t.step(10)

# ---------------- a page of the ledger ----------------
t.pg.mouse.move(640, 360)
t.key('KeyB'); t.js("render(1); render(1)")
o = t.js("[UI.open || '', hearthSpeed()]")
pm = PAUSED()
t.check('B: the ledger at BUILD; the day waits, and the top bar wears no PAUSED mark', o[0] and o[1] == 0 and not pm, [o, pm])
t.key('Escape'); t.step(3)
t.check('shut, the day runs on, and no PAUSED mark is left', not t.js("UI.open") and not PAUSED(), [t.js("UI.open"), PAUSED()])

# ---------------- a phone: a page open wears it in the tab under it ----------------
# (a phone's page in the same browser: a touch screen, no mouse)
errs = t.errs
pg = t.b.new_context(viewport={'width': 844, 'height': 390}, is_mobile=True, has_touch=True, device_scale_factor=2).new_page()
pg.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
pg.on('console', lambda m: errs.append('CONSOLE ' + m.text) if m.type == 'error' else None)
pg.goto(hearth.HEARTH_URL); hearth.open_town(pg); pg.evaluate("G.manual = true; if (typeof HCRAFTS !== 'undefined') HCRAFTS.all = true")
t.pg, t.phone = pg, True
t.step(60)
t.js("(() => { HS.fire = 2; HS.fuel = 1; Object.assign(HS.stock, { wood: 40, food: 40, stone: 20 }); return 1; })()")
t.js(QUIET); t.step(30)
ok = t.tap('LEDGER')
o = t.js("[UI.open || '', hearthSpeed()]")
pm = PAUSED()
d = t.js("""(() => { const _d = drawText, out = []; window.drawText = function (c, s) { out.push(String(s)); return _d.apply(this, arguments); }; try { render(1); } finally { window.drawText = _d; } return out; })()""")
t.check('a phone: LEDGER tapped, the day waits; no PAUSED mark, and no words under the book', ok and o[0] and o[1] == 0 and not pm and not any(s.endswith('the day waits while you read') for s in d), [ok, o, pm])
t.shot('hearth_onekey_phone.png')
t.done()
