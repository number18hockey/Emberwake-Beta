# Rewards you can see arrive (brief 8.9: game/16-hearth/87-morning.js, the hOvnNote/hOvnRun calls in 1-hearth.js,
# 21-economy.js, 45-tiers.js and 15-warden.js; 5-folk.js; 57-visitors.js; the numbers in BALANCE_CONFIG.told). A town at
# its first fire is let into the dark; in the night the hearth is raised to a campfire and two more come in, so that two
# deeds (five souls, a campfire) and a new tier (a hamlet) give to the store while it is dark. E held at the hearth rests
# the night away (the real key). At the first look after dawn a MORNING card comes up through the one queue: a line for
# each kind of goods that changed, each line's parts adding up to its total, and each total the change the store shows
# from dusk to dawn; the tier, the deeds and the fire are among the parts. The card is closed with its x (the real
# mouse). A quiet night after it brings no card. And the rest of what arrives says who and where: one of the town
# hauling food in is named over them with where it came from; the warden's own load is "You brought home ..."; a
# peddler says where they stand and what they bring, with a mark over them on the land and a dot on the corner map while
# they wait (none over them while you stand by them).
import os, sys, json, re
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town, WALK

t = Town()
t.step(60)
# (a camp: the fire lit, two homes and a barn, four souls; every deed won but five souls and a campfire; the first
# night's wolves already met; no one else on the road)
SETUP = """(() => { const S = HS, L = (k, kind, lv) => { S.lots[k] = { k: kind, lv, up: 0, b: 0, seed: 5, acc: 0 }; delete S.ruins[k]; };
  window.hSitesTick = () => {}; window.hWayTick = () => {}; window.hWildTick = () => {}; S.nextRaid = 1e12; S.come = 1e12; HBESTS.t = 1e12; if (S.life) S.life.next = 1e9;
  S.fire = 1; S.fuel = 1; S.tier = 1; S.told.night1 = 2; L('-1n', 'house', 1); L('1n', 'house', 1); L('2n', 'store', 2);
  while (S.folk.length < 4) hFolkCome(); hAssign();
  for (const D of HDEED) if (D.id !== 'five' && D.id !== 'camp') S.deeds[D.id] = S.deeds[D.id] || 1;
  Object.assign(S.stock, { wood: 60, stone: 30, food: 60, iron: 0 }); for (const r of HRES) S.pack[r] = 0;
  G.clock = .2; updateSun(); G.banner = null; G.bannerQ.length = 0; HUI.toasts.length = 0; TOWN.report = null; TOWN.repq = []; G.says = []; G.sayCur = null;
  for (const u of HU.list) if (u.team !== 0) u.gone = true; return [S.folk.length, hCap(), hTierNow(), S.tier]; })()"""
s = t.js(SETUP)
t.step(30)
t.check('a camp of four souls, its store with room, a camp and no more', s[0] == 4 and s[1] >= 200 and s[2] == 1 and s[3] == 1, s)
# (the count's own moments, as the game takes them: the store when the night's count opens, and when it shuts)
t.js("""(() => { window.__ovn = []; const f = hOvnTick; window.hOvnTick = function () { const was = HOVN.on; f(); if (HOVN.on !== was) __ovn.push([HOVN.on, Object.assign({}, HS.stock), HOVN.card ? HOVN.card.map(l => l[0]) : null, +G.clock.toFixed(3)]); }; return 1; })()""")
HEARTH = t.js("[hMid(), HPLAN.fire + 14]")
NEAR = "(() => { const N = HWD.near; return N ? { label: N.label, hold: N.hold | 0 } : null; })()"
MORNING = "(() => { const L = [TOWN.report].concat(TOWN.repq || []).filter(Boolean).filter(R => R.title === 'MORNING'); return L.length ? L.map(R => R.lines.map(l => l[0])) : null; })()"

def rest_till_dawn():
    # (at the hearth, E held: rest until dawn; then the night goes by a frame at a time, as the game runs it)
    t.pg.evaluate(WALK, [HEARTH[0], HEARTH[1], 900]); t.step(8)
    n = t.js(NEAR)
    t.pg.keyboard.down('KeyE'); t.step((n['hold'] if n else 0) + 12); t.pg.keyboard.up('KeyE'); t.step(2)
    on = t.js("hResting()")
    f = t.pg.evaluate("(most) => { let f = 0; while (hResting() && f < most) { for (let i = 0; i < hearthSpeed(); i++) tick(); f++; } render(1); return f; }", 900)
    return n, on, f

# ---------------- the night: two deeds and a tier ----------------
t.js("(() => { G.clock = .6; updateSun(); return 1; })()")
dark = t.until("HOVN.on === 1", 3000, 20)
t.check('at dusk the night\'s count opens, the store as it stands written down', dark and t.js("__ovn.length") == 1, t.js("__ovn"))
# (in the night the hearth is raised to a campfire, its fuel low enough to be fed before dawn, and two more come in off
# the road: six souls)
t.js("(() => { HS.fire = 2; HS.fuel = .46; hFolkCome(); hFolkCome(); return HS.folk.length; })()")
t.until("HS.deeds.five && HS.deeds.camp && HS.tier >= 2", 600, 10)
r = t.js("[!!HS.deeds.five, !!HS.deeds.camp, HS.tier, HOVN.on, G.dn <= .3]")
t.check('in the dark: two deeds won (five souls, a campfire) and the town a hamlet, all inside the night', r == [True, True, 2, 1, True], r)
n, on, frames = rest_till_dawn()
t.check('at the hearth in the dark, E held: you rest until dawn (the real key)', n and 'rest until dawn' in n['label'] and on and frames < 900, [n, on, frames])
O = t.js("__ovn")
t.check('at dawn the count shuts', len(O) == 2 and O[1][0] == 0, [len(O), [o[0] for o in O]])
t.until("!!(%s)" % MORNING, 400, 5)
m = t.js(MORNING)
shown = t.until("TOWN.report && TOWN.report.title === 'MORNING' && TOWN.report.t > 0", 1500, 5)
st = t.js("[hMsgStage(), !!G.banner, !!TOWN.ask, UI.open || '', hResting()]")
t.check('at the first look after dawn a MORNING card comes up, by itself, through the one queue (the banner and the questions first; then it has the screen alone)', m and shown and st[0] == 'card' and not st[1] and not st[2], [m, shown, st])
t.pg.mouse.move(640, 600); t.step(30)   # (the pointer off the bars, no tip over the card; and the card come up whole)
t.shot('hearth_morning.png')

# (the card's lines read back: a kind of goods to a line, "+45 wood (hamlet +40, five souls +20, the fire -15)")
names = t.js("(() => { const m = {}; for (const r of HRES) { m[r] = r; if (HRES_ONE[r]) m[HRES_ONE[r]] = r; } return m; })()")
s0, s1 = O[0][1], O[1][1]
import math
change = {r: math.floor(s1[r] + 1e-6) - math.floor(s0[r] + 1e-6) for r in s0}
rows, bad = {}, []
for i, line in enumerate((m or [[]])[0]):
    g = re.match(r'^(Overnight: )?([+-])(\d+) (\w+) \((.*)\)$', line)
    if not g or (i == 0) != bool(g.group(1)):
        bad.append(['not read', line]); continue
    tot = int(g.group(3)) * (-1 if g.group(2) == '-' else 1); r = names.get(g.group(4))
    parts = []
    for p in g.group(5).split(', '):
        q = re.match(r'^(.+) ([+-]\d+)$', p)
        if not q: bad.append(['part not read', p]); continue
        parts.append([q.group(1), int(q.group(2))])
    rows[r] = [tot, parts]
    if sum(n for _, n in parts) != tot: bad.append(['parts do not add up', line])
    if r not in change or change[r] != tot: bad.append(['not what the store shows', line, change.get(r)])
missing = [r for r in change if change[r] and r not in rows]
t.check('every line\'s parts add up to its total, and each total is the change the store shows from dusk to dawn; every kind that changed has its line', m and rows and not bad and not missing, [bad, missing, change, m and m[0]])
src = {p[0] for v in rows.values() for p in v[1]}
fire = [p[1] for p in rows.get('wood', [0, []])[1] if p[0] == 'the fire']
t.check('among the parts: the hamlet, five souls, a campfire, and the fire\'s wood (taken)', {'hamlet', 'five souls', 'a campfire'} <= src and fire and fire[0] < 0, [sorted(src), rows.get('wood')])
w = rows.get('wood', [0, []])[1]
t.check('the tier and the deeds come first, the night\'s usual after', w and w[0][0] in ('hamlet', 'five souls', 'a campfire') and w[-1][0] in ('the fire', 'meals', "the folk's work", 'you', 'the town', 'the outposts'), w)
# (closed with its x, the real mouse)
tg = [q for q in t.tags() if q[0] == 'btn:close card']
if tg:
    t.click(tg[0][1], tg[0][2]); t.step(3)
t.check('its x closes it', tg and not t.js("TOWN.report && TOWN.report.title === 'MORNING'"), [tg[:1], t.js("TOWN.report && TOWN.report.title")])

# ---------------- a quiet night: no card ----------------
t.js("(() => { G.clock = .6; updateSun(); TOWN.report = null; TOWN.repq = []; return 1; })()")
dark = t.until("HOVN.on === 1", 3000, 20)
n, on, frames = rest_till_dawn()
t.step(200)
O = t.js("__ovn")
t.check('a night with nothing but the usual (the fire, meals, the folk\'s work): no MORNING card', dark and on and len(O) == 4 and O[3][2] is None and not t.js(MORNING), [dark, on, len(O), O[-1][2], t.js(MORNING)])

# ---------------- who brought it home, and from where ----------------
t.js("(() => { G.clock = .2; updateSun(); return 1; })()"); t.step(30)
f = t.js("""(() => { const S = HS; S.lots['-2s'] = { k: 'farm', lv: 1, up: 0, b: 0, seed: 5, acc: 0 }; delete S.ruins['-2s']; hBlocksBuild(); hAssign();
  let f = S.folk.find(f => f.job === '-2s'); if (!f) { f = S.folk[0]; f.job = '-2s'; } const L = S.lots['-2s'];
  L.acc = 6; f.st = 'back'; f.t = 0; f.carry = null; S.stock.food = 20; window.__who = [f.n + ' +', ' food from the ' + hFlowName(L)]; return [f.n, __who.join('N')]; })()""")
came = t.until("TOWN.pops.some(p => p.text.startsWith(__who[0]) && p.text.endsWith(__who[1]) && /^\\d+$/.test(p.text.slice(__who[0].length, -__who[1].length)))", 2400, 10)
t.check('one of the town hauling food in: named over them, and where it came from ("%s")' % f[1], came, [f, t.js("TOWN.pops.map(p => p.text)")])
# (the warden's own: walked in to the hearth with a load, it goes into the store by itself)
t.pg.evaluate(WALK, [HEARTH[0] + 160, HEARTH[1], 900])
t.js("(() => { HS.pack.wood = 6; HS.stock.wood = 20; HWD.bankT = -1e4; return 1; })()")
t.pg.evaluate(WALK, [HEARTH[0], HEARTH[1], 900]); t.step(20)
said = t.js("TOWN.log.slice(0, 12).map(e => e.text)")
t.check('your own load: "You brought home 6 wood."', 'You brought home 6 wood.' in said and t.js("HS.pack.wood") == 0, said[:5])

# ---------------- a peddler: where, what, and a mark ----------------
t.js("""(() => { window.__mini = []; const m = hEvMini; window.hEvMini = (dot, P) => m((p, col, r) => { __mini.push(col); dot(p, col, r); }, P);
  window.__marks = []; const fr = CanvasRenderingContext2D.prototype.fillRect; CanvasRenderingContext2D.prototype.fillRect = function (x, y, w, h) { if (w === 5 && h === 1 && this.fillStyle === '#ffd35a') __marks.push([x, y]); return fr.call(this, x, y, w, h); };
  TOWN.log.length = 0; HUI.toasts.length = 0; G.says = []; G.sayCur = null; for (const r of HRES) HS.stock[r] = Math.min(80, Math.floor(hCap() / 2)); G.clock = .2; updateSun();
  const ev = hEvStart('peddler'); ev.deals = [0, 1, 5]; ev.done = [0, 0, 0]; return [HS.life.ev.told, TOWN.log.length]; })()""")
r0 = t.js("[HS.life.ev.told, TOWN.log.map(e => e.text), HUI.toasts.map(q => q.title)]")
came = t.until("HVIL.ppl.some(e => e.k === 'visit' && e.ev === 'peddler' && e.st === 'wait')", 3000, 10)
t.step(4)
said = t.js("TOWN.log.map(e => e.text).filter(s => s.startsWith('A peddler'))")
toast = t.js("HUI.toasts.filter(q => q.title === 'A PEDDLER').map(q => q.sub)")
brings = t.js("hEvBrings(HS.life.ev)")
t.check('a peddler is not told of while still on the road; once they stand in the street: where, and what they bring', r0[0] == 0 and not [s for s in r0[1] if s.startsWith('A peddler')] and came and said and said[0] == 'A peddler stands in the street east of the hearth, with %s.' % brings and brings != 'a handcart of wares' and toast and toast[0] == 'east of the hearth, with %s' % brings, [r0, came, said, toast, brings])
t.js("__marks.length = 0; __mini.length = 0; 0"); t.step(2); t.js("render(1)")
e = t.js("(() => { const e = HVIL.ppl.find(e => e.k === 'visit' && e.ev === 'peddler' && e.st === 'wait' && !e.i); return [Math.round(e.x), Math.round(e.y)]; })()")
mk = t.js("__marks.slice()")
over = [q for q in mk if abs(q[0] - (e[0] - 2)) <= 1 and -38 <= q[1] - e[1] <= -32]
t.check('while they wait: a mark over the peddler on the land, and a dot of theirs on the corner map', over and '#ffd35a' in t.js("__mini"), [e, mk[:6], t.js("__mini")])
# (and it is seen: the warden a few steps off, where the town's own signs over heads show, nothing is drawn over it. The
# mark's middle, read off the screen, is its colour)
t.js("(([x, y]) => { const u = HU.cmd; u.x = u.px = x - 80; u.y = u.py = y + 4; u.path = null; return 1; })(%s)" % json.dumps(e)); t.step(6)
t.pg.mouse.move(640, 600)
px = t.js("""(() => { let at = null; const P = CanvasRenderingContext2D.prototype, fr = P.fillRect;
  P.fillRect = function (x, y, w, h) { if (this.canvas === cv && w === 5 && h === 1 && this.fillStyle === '#ffd35a') { const m = this.getTransform(); at = [Math.floor((x + 2.5) * m.a + m.e), Math.floor((y + .5) * m.d + m.f)]; } return fr.apply(this, arguments); };
  try { render(1); } finally { P.fillRect = fr; } if (!at) return null; const d = cv.getContext('2d').getImageData(at[0], at[1], 1, 1).data; return [at, [d[0], d[1], d[2]], hMarkMode()]; })()""")
t.check('...and it shows: with the warden a few steps off, nothing is drawn over it (its middle on the screen is its yellow)', px is not None and abs(px[1][0] - 0xff) <= 8 and abs(px[1][1] - 0xd3) <= 8 and abs(px[1][2] - 0x5a) <= 8, px)
t.shot('hearth_morning_mark.png')
t.pg.evaluate(WALK, [e[0], e[1] + 8, 900]); t.step(8)
t.js("__marks.length = 0; 0"); t.js("render(1)")
mk = t.js("__marks.slice()")
over = [q for q in mk if abs(q[0] - (e[0] - 2)) <= 3 and -40 <= q[1] - e[1] <= -30]
n = t.js("HWD.near && HWD.near.label")
t.check('standing by them, the prompt says who they are and the mark is not over them', n == 'speak with the peddler' and not over, [n, over])
t.pg.mouse.move(640, 600); t.js("render(1)"); t.shot('hearth_morning_peddler.png')
t.done()
