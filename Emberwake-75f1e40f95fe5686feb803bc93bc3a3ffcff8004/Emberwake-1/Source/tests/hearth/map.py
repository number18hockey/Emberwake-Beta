# The map (brief 6.8): M opens a map of the country about you, with its roads and rivers, the places you know, the lit
# waystones, the gold flag of the task at hand and pins for what folk say is found out there (the "found:" hints of
# SPELLS and RUNES). The war table is one tab over (TAB). The table's region names are outlined and kept off the marks
# where there is room, the land you know is lit up, and a shadow rift is marked in the fog, as is a place WORD ON THE
# ROAD names. When the walls move out the corner map shows them, with "the walls are wider"; with a gate in hand,
# arrows at the screen's edge show the gateways that are off it. All of it by keys, clicks and taps, as a player would.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

# (every word drawn in the next two pictures: plain, shadowed and outlined)
DRAWN = """(() => { if (!window.__dt) { window.__dt = drawText; window.__ts = textS; window.__to = textO;
  drawText = function (c, s, ...a) { if (window.__on) window.__got.push(String(s)); return window.__dt.call(this, c, s, ...a); };
  textS = function (c, s, ...a) { if (window.__on) window.__got.push(String(s)); return window.__ts.call(this, c, s, ...a); };
  textO = function (c, s, x, y, col, sc, ...a) { if (window.__on) { window.__got.push(String(s)); window.__at.push([String(s), x, y, sc || 1]); } return window.__to.call(this, c, s, x, y, col, sc, ...a); }; }
  window.__got = []; window.__at = []; window.__on = 1; render(1); render(1); window.__on = 0; return window.__got; })()"""
# (a point of the picture, in the page's pixels)
PAGE = "(([x, y]) => { const r = cv.getBoundingClientRect(), k = r.width / cv.width; return [r.left + x * VS.ui * k, r.top + y * VS.ui * k]; })(%s)"
TIP = "(() => { render(1); return (TOWN.tip || []).map(l => String(l[0])); })()"


def at(t, name):
    q = [q for q in t.tags() if q[0] == name]
    return q[-1] if q else None


def hover(t, ux, uy):
    p = t.js(PAGE % json.dumps([ux, uy]))
    t.pg.mouse.move(p[0], p[1])
    return t.js(TIP)


t = Town()
t.grow()
t.js("window.hSitesTick = () => {}; window.hWayTick = () => {}; window.hWildTick = () => {}; 0")   # (a quiet country: nothing comes to the gate while the map is looked at)
t.step(100)

# ---- M: the map ----
t.key('KeyM'); t.step(2); seen = t.js(DRAWN)
s = t.js("({open: UI.open, tab: HWT.tab, speed: hearthSpeed(), z: HMAP.z, at: HMAPC().at, k: HMAP.drawn && HMAP.drawn.k, zk: HMAPC().zoom[HMAPC().at], roads: HMAP.drawn && HMAP.drawn.roads, nroads: HC.roads.length, rivers: HMAP.drawn && HMAP.drawn.rivers, nrivers: (HC.rivers || []).length, kinds: [...new Set(HMAP.marks.map(q => q.k))]})")
t.check('M opens the map, not the war table, and the day waits while you look', s['open'] == 'wartable' and s['tab'] == 'map' and s['speed'] == 0 and any('the day waits while you look' in q for q in seen), s)
t.check('the map draws the roads and rivers of the country, at the scale it opens at', s['roads'] == s['nroads'] > 0 and s['rivers'] == s['nrivers'] and s['z'] == s['at'] and s['k'] == s['zk'], s)
t.check('on it: you, the fire, the gateways on the roads, the places you know, the gold flag and what folk say', all(k in s['kinds'] for k in ['you', 'fire', 'gate', 'site', 'goal', 'rumour']), s['kinds'])
t.shot('hearth_map.png')

# what folk say: a pin for a place a spell or rune is said to be found at, in the words SPELLS and RUNES use
r = t.js("""(() => { const RU = hRumours(HMAPC().rumours), how = new Set([...Object.values(HRUNE_HOW), ...Object.values(HSPELL).map(D => D.how)]), W = HS.witch, hidden = Object.keys(HSPELL).filter(k => !W.known.includes(k)).map(k => HSPELL[k].n.toUpperCase());
  return {n: RU.length, most: HMAPC().rumours, names: RU.map(q => q.n), says: RU.map(q => q.says.map(s => s[1])), known: RU.every(q => q.says.every(s => how.has(s[1]) || /shrine's stone/.test(s[1]))), hid: RU.every(q => !JSON.stringify(hRumourTip(q)).toUpperCase().split('"').some(l => hidden.includes(l))), pins: HMAP.marks.filter(q => q.k === 'rumour' || q.k === 'edge rumour').map(q => q.n)}; })()""")
t.check('what folk say: a few pins, each for a place named by a "found:" hint of SPELLS or RUNES, and the spell itself still unnamed', 0 < r['n'] <= r['most'] and r['known'] and r['hid'] and all(n in r['pins'] for n in r['names']), r)
side = [q for q in seen if q in ('THE TASK AT HAND', 'WHAT FOLK SAY', 'ON THE MAP')][:3]
t.check('beside the map: the task at hand, what folk say, and what the marks are', side == ['THE TASK AT HAND', 'WHAT FOLK SAY', 'ON THE MAP'], side)

# the pointer over a pin says what is said of the place, and where to read more
pin = t.js("(() => { const q = HMAP.marks.find(q => q.k === 'rumour' && q.x > HMAP.view[0] + 8 && q.x < HMAP.view[0] + HMAP.view[2] - 8 && q.hy > HMAP.view[1] + 8 && q.hy < HMAP.view[1] + HMAP.view[3] - 8); return q && [q.n, q.x, q.hy]; })()")
if pin:
    tip = hover(t, pin[1], pin[2])
    t.check('over a pin: the place, what is said to be found there, and where that is written', bool(tip) and tip[0] == pin[0].upper() and any('SPELLS and RUNES' in l for l in tip), [pin, tip])
else:
    t.check('a pin of what folk say lies inside the view, to point at', False, t.js("JSON.stringify(HMAP.marks.filter(q => q.k.endsWith('rumour')))"))

# a row of WHAT FOLK SAY takes the map to its place
b = at(t, 'btn:rumour 0'); t.click(b[1], b[2]); t.js("render(1); render(1)")
v = t.js("(() => { const q = hRumours(HMAPC().rumours)[0], m = HMAP.marks.find(m => m.k === 'rumour' && m.n === q.n), V = HMAP.view; return {m: m && [m.x, m.hy], V, inside: !!m && m.x >= V[0] && m.x < V[0] + V[2] && m.hy >= V[1] && m.hy < V[1] + V[3]}; })()")
t.check('a click on a row of WHAT FOLK SAY brings its pin into the view', v['inside'], v)

# the scale: the + button, the wheel, the - key; SPACE comes back to you; the arrows look about; a drag too
z0 = t.js("HMAP.z")
b = at(t, 'btn:zoom in'); t.click(b[1], b[2]); z1 = t.js("HMAP.z")
mv = t.js(PAGE % "[HMAP.view[0] + HMAP.view[2] / 2, HMAP.view[1] + HMAP.view[3] / 2]")
t.pg.mouse.move(mv[0], mv[1]); t.pg.mouse.wheel(0, 120); t.js("render(1); render(1)"); z2 = t.js("HMAP.z")
t.key('Minus'); t.js("render(1); render(1)"); z3 = t.js("HMAP.z")
t.key('Equal'); t.js("render(1); render(1)"); z4 = t.js("HMAP.z")
t.check('+ comes nearer, the wheel and - go further, = comes nearer again', [z1 - z0, z2 - z1, z3 - z2, z4 - z3] == [1, -1, -1, 1], [z0, z1, z2, z3, z4])
t.key('Space'); t.js("render(1); render(1)")
c0 = t.js("[HMAP.cx, HMAP.cy, HU.cmd.x, HU.cmd.y]")
t.check('SPACE brings the map back to where you stand', abs(c0[0] - c0[2]) < 2 and abs(c0[1] - c0[3]) < 2, c0)
t.key('ArrowRight'); t.js("render(1); render(1)"); c1 = t.js("HMAP.cx")
t.key('ArrowUp'); t.js("render(1); render(1)"); c2 = t.js("HMAP.cy")
t.check('the arrows look about: east, then north', c1 > c0[0] + 50 and c2 < c0[1] - 50, [c0, c1, c2])
t.pg.mouse.move(mv[0], mv[1]); t.pg.mouse.down(); t.js("render(1)"); t.pg.mouse.move(mv[0] + 120, mv[1] + 60, steps=4); t.js("render(1); render(1)"); t.pg.mouse.up(); t.js("render(1); render(1)")
c3 = t.js("[HMAP.cx, HMAP.cy, !!HMAP.drag]")
t.check('a drag to the right and down looks west and north', c3[0] < c1 - 50 and c3[1] < c2 - 20 and not c3[2], [c1, c2, c3])
b = at(t, 'btn:map you'); t.click(b[1], b[2]); c4 = t.js("[HMAP.cx, HU.cmd.x]")
t.check('YOU brings it back to you', abs(c4[0] - c4[1]) < 2, c4)
b = at(t, 'btn:map goal')
if b:
    t.click(b[1], b[2]); g = t.js("(() => { const q = HMAP.marks.find(m => m.k === 'goal'), V = HMAP.view; return !!q && q.x >= V[0] && q.x < V[0] + V[2] && q.hy >= V[1] && q.hy < V[1] + V[3]; })()")
    t.check('a click on THE TASK AT HAND brings the gold flag into the view', g, t.js("hGoalAt()"))
else:
    t.check('the task at hand has a place on the map', False, t.js("hGoal() && hGoal().t"))

# ---- TAB: the war table, one tab over ----
t.key('Tab'); t.step(1); seen = t.js(DRAWN)
s = t.js("({open: UI.open, tab: HWT.tab, speed: hearthSpeed()})")
tags = [q[0] for q in t.tags()]
t.check('TAB turns to the war table, the day still waiting', s == {'open': 'wartable', 'tab': 'table', 'speed': 0} and 'btn:board' in tags, [s, tags[:12]])
t.check("the table's legend has the shadow rift in it", 'rift' in seen and 'hall' in seen, [q for q in seen if len(q) < 9][:30])

# its region names: outlined, over the marks, and never over the fire or you
n = t.js("""(() => { const h = HITS.find(q => q.tag === 'btn:board'), C = HC, k = h.w / C.tw, P = (x, y) => [Math.round(h.x + (x - C.x0) / 16 * k), Math.round(h.y + (y - C.y0) / 16 * k)], home = C.regs.find(R => R.home);
  const got = window.__at.filter(a => a[0] === home.name), f = P(hMid(), 184), u = P(HU.cmd.x, HU.cmd.y), over = (a, p, r) => !!a && p[0] + r > a[1] - 1 && p[0] - r < a[1] + textW(a[0], a[3]) + 1 && p[1] + r > a[2] - 1 && p[1] - r < a[2] + 8 * a[3] + 1;
  return {name: home.name, n: new Set(got.map(a => a[1] + ',' + a[2])).size, fire: over(got[0], f, 3), you: over(got[0], u, 2)}; })()""")
t.check("the home region's name is written once, outlined, and over neither the fire nor you", n['n'] == 1 and not n['fire'] and not n['you'], n)

# the land you know is lit up on it
lum = t.js("""(() => { const h = HITS.find(q => q.tag === 'btn:board'), R = HC.regs.find(R => R.home), k = h.w / HC.tw, rw = HREG.w / 16 * k, rh = HREG.h / 16 * k, s = cv.width / VS.uw;
  const box = [Math.round((h.x + R.i * rw + 2) * s), Math.round((h.y + R.j * rh + 2) * s), Math.round((rw - 4) * s), Math.round((rh - 4) * s)];
  const L = () => { render(1); const d = cv.getContext('2d').getImageData(...box).data; let a = 0; for (let i = 0; i < d.length; i += 4) a += d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; return a / (d.length / 4); };
  const b0 = BALANCE_CONFIG.map.bright, lit = L(); BALANCE_CONFIG.map.bright = 0; const dark = L(); BALANCE_CONFIG.map.bright = b0; render(1); return [Math.round(lit), Math.round(dark)]; })()""")
t.check('the land you know is lit up, to be read', lum[0] > lum[1] + 8, lum)

# a shadow rift, far off in the fog: marked, with its tip; and a place WORD ON THE ROAD names, in the fog: a pin
t.js("(() => { const E = HS.endg; E.depth = E.depth || 1; hRiftOpen(HS); G.banner = null; G.bannerQ = []; return 0; })()")
for i in range(8):
    if t.js("HS.news.some(q => q[3] && !HS.seen[hRegAt(q[3][0], q[3][1]).id] && /has (hunted|burned|cleared)/.test(q[1]))"):
        break
    t.js("(() => { for (const r of HS.rivals) hRivalClears(r); return 0; })()")   # (the other wardens clear places of their own, and it is word on the road)
seen = t.js(DRAWN)
rf = t.js("""(() => { const h = HITS.find(q => q.tag === 'btn:board'), C = HC, k = h.w / C.tw, P = (x, y) => [Math.round(h.x + (x - C.x0) / 16 * k), Math.round(h.y + (y - C.y0) / 16 * k)], R = HS.endg.rift;
  const nw = HS.news.find(q => q[3] && !HS.seen[hRegAt(q[3][0], q[3][1]).id] && /has (hunted|burned|cleared)/.test(q[1]));
  return {rift: R && P(R.x, R.y), fog: R && !HS.seen[R.reg], tip: R && hRiftTip(R)[0][0], reg: R && HC.regs[R.reg].name, named: R && window.__at.some(a => a[0] === HC.regs[R.reg].name), news: nw && [nw[1], ...P(nw[3][0], nw[3][1])]}; })()""")
tip = hover(t, rf['rift'][0], rf['rift'][1]) if rf['rift'] else []
t.check('a shadow rift in the fog is marked on the war table, and the pointer over it names it', bool(rf['rift']) and rf['fog'] and bool(tip) and tip[0] == rf['tip'], [rf, tip])
t.check("the rift's region is named on the board, in the dark, as WORD ON THE ROAD names it", rf['named'] and any(rf['reg'] in q for q in seen), rf)
t.shot('hearth_table_rift.png')
if rf['news']:
    tip = hover(t, rf['news'][1], rf['news'][2] - 8)
    t.check('a place WORD ON THE ROAD names, in the fog, wears a pin that says what was said', bool(tip) and tip[0] == 'WORD ON THE ROAD' and rf['news'][0][:20] in ' '.join(tip), [rf['news'], tip])
else:
    t.check('the other wardens clear a place of their own in the fog, and it is word on the road', False, t.js("HS.news"))

# the tabs: a click on MAP, a click on WAR TABLE; M shuts the board from either, and so does Escape
b = at(t, 'btn:page map'); t.click(b[1], b[2]); m1 = t.js("HWT.tab")
b = at(t, 'btn:page table'); t.click(b[1], b[2]); m2 = t.js("HWT.tab")
t.key('KeyM'); t.step(2); m3 = t.js("UI.open")
t.key('KeyM'); t.step(2); m4 = t.js("[UI.open, HWT.tab]")
t.key('Escape'); t.step(2); m5 = t.js("UI.open")
t.check('a click on MAP and on WAR TABLE turns the tabs; M shuts the board, opens it on the map again, and Escape shuts it', [m1, m2, m3, m4, m5] == ['map', 'table', None, ['wartable', 'map'], None], [m1, m2, m3, m4, m5])
t.js("HS.endg.rift = null; 0")

# a click on the corner map opens the map
t.step(2); t.look()
b = at(t, 'btn:minimap'); t.click(b[1], b[2]); t.step(1)
t.check('a click on the corner map opens the map', t.js("[UI.open, HWT.tab]") == ['wartable', 'map'], t.js("[UI.open, HWT.tab]"))
t.key('Escape'); t.step(2)

# ---- a gate in hand: arrows at the screen's edge to the gateways off it ----
t.key('KeyB'); t.step(2); t.look()
b = at(t, 'btn:build gate')
for i in range(12):   # (the gate is down the list, under DEFENCE AND MILITARY: the wheel brings it up)
    if b:
        break
    q = at(t, 'btn:build house'); t.pg.mouse.move(q[1], q[2]) if q else None; t.pg.mouse.wheel(0, 120); t.look(); b = at(t, 'btn:build gate')
if b:
    t.click(b[1], b[2]); t.step(2); seen = t.js(DRAWN)
    g = t.js("({k: TOWN.place && TOWN.place.k, w: hGateX(-1), e: hGateX(1), vl: TOWN.vl, uw: VS.uw})")
    gw = [q for q in seen if 'GATEWAY' in q]
    t.check('with a gate in hand, arrows at the edges point to both gateways, off the screen', g['k'] == 'gate' and any(q.startswith('WEST GATEWAY') for q in gw) and any(q.startswith('EAST GATEWAY') for q in gw), [g, gw])
    t.shot('hearth_gate_arrows.png')
    t.key('Escape'); t.step(2)
else:
    t.check('the build ledger offers a gate', False, [q[0] for q in t.tags() if q[0].startswith('btn:build')])

# ---- the walls move out: the corner map shows them, and says so ----
t.js("(() => { HS.gate.w.lv = 1; HS.gate.w.hp = HGATE[1].hp || 100; HS.gate.e.lv = 1; HS.gate.e.hp = HGATE[1].hp || 100; return 0; })()")   # (a palisade across both roads)
t.step(62)
w0 = t.js("[HMAP.wk, Math.round(hTownHalf())]")
t.key('KeyJ'); t.step(2); t.look()
b = at(t, 'btn:raise fire')
if b:
    t.click(b[1], b[2]); t.step(2)
    if t.js("UI.open"):
        t.key('Escape')
    t.step(64)
    w1 = t.js("({f: HS.fire, k: HMAP.wk, half: Math.round(hTownHalf()), wt: HMAP.wt, t: TOWN.t, said: TOWN.log.slice(0, 20).map(q => q.text)})")
    t.check('when the fire grows, the walls and their gates move out, and you are told the map shows them', w1['f'] == 4 and w1['k'] > w0[0] > 0 and w1['t'] - w1['wt'] < 200 and any('The walls are wider now' in q for q in w1['said']), [w0, w1])
    t.step(2); seen = t.js(DRAWN)
    t.check('the corner map says "the walls are wider" under its walls', 'the walls are wider' in seen, [q for q in seen if 'wall' in q])
    t.shot('hearth_walls_wider.png')
else:
    t.check('the town ledger offers to raise the fire', False, [q[0] for q in t.tags() if 'raise' in q[0]])

# ---- a phone: the corner map opens the map, the tabs by touch, a touch on a mark tells what it is ----
bad, errs = t.bad, t.errs[:]; t.b.close(); t.pw.stop()
p = Town(size=(844, 390), phone=True); p.bad += bad; p.errs[:0] = errs
p.grow(); p.js("window.hSitesTick = () => {}; window.hWayTick = () => {}; window.hWildTick = () => {}; 0"); p.step(60)
p.check('a touch on the corner map opens the map', p.tap('minimap') and p.js("[UI.open, HWT.tab]") == ['wartable', 'map'], p.js("[UI.open, HWT.tab]"))
p.check('a touch on WAR TABLE turns to the war table, and on MAP back', p.tap('page table') and p.js("HWT.tab") == 'table' and p.tap('page map') and p.js("HWT.tab") == 'map', p.js("HWT.tab"))
f = p.js("(() => { const q = HMAP.marks.find(m => m.k === 'fire'); return q && [q.x, q.hy]; })()")
q = p.js(PAGE % json.dumps(f)); p.pg.touchscreen.tap(q[0], q[1]); p.look()
seen = p.js(DRAWN)
p.check('a touch on a mark tells what it is, at the foot of the map', p.js("HMAP.pick && HMAP.pick.k") == 'fire' and 'YOUR FIRE' in seen, p.js("HMAP.pick && HMAP.pick.k"))
p.shot('hearth_map_phone.png')
box = p.pg.locator('#mobileClose').bounding_box(); p.pg.touchscreen.tap(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2); p.step(3); p.look()
p.check('CLOSE puts it away', p.js("UI.open") is None, p.js("UI.open"))
p.check("the phone's WAR TABLE opens the board on the war table itself", p.tap('WAR TABLE') and p.js("[UI.open, HWT.tab]") == ['wartable', 'table'], p.js("[UI.open, HWT.tab]"))
p.done()
