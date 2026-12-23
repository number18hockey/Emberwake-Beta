# Goals you can place, and bars that mean progress (brief 8.5). Checked here: days 1 to 3 played through as goals2.py
# plays them (each goal done by setting the town as doing it would leave it), with a raid on the way, and sampled as
# time passes: no goal ever asks for a building that has no spot on the land (its room counted afresh at every
# sample), and no bar, and no counter the task's card draws, ever shows a number over its target. A building's goal
# counts the building, built 0 of 1 and then its own percentage, with its price under the bar (red where the store is
# short), never a bar of wood or stone. Then a town of its own, its land crowded at the campfire: the kennel's goal is
# the fire's instead, saying the land is too small for a kennel and to raise the GREAT FIRE first; the fire raised, the
# kennel's own goal, with room; a raid while it is in hand, and the goal list keeps its order (what the raid makes
# urgent goes on top, the kennel waits, and comes back after, with a line saying so); and the kennel put down with
# real presses (BUILD by its key, its row, the ground), counted as it goes up and never past 100.
import os, sys, re, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

t = Town()
QUIET = "HBESTS.t = 1e12; HS.nextRaid = 1e12; HS.come = 1e12; HSITE.ambT = 1e15; HS.witch.told.bolt = 1; HU.cmd.maxhp = HU.cmd.hp = 99999; window.hSitesTick = () => {}; window.hWayTick = () => {}; window.hWildTick = () => {}"
# (the goal as the card shows it, sampled as time passes. Each sample: no bar over its target; a building's goal with
# its room counted afresh (and the count kept as it was); and, at the end of each stretch, the words the task's card
# draws, read for a counter over its target)
SAMPLER = """(() => {
  window._gs = []; window._over = []; window._noroom = []; window._first = []; window._card = []; window._cardN = 0; window._said = [];
  window.ROOM = k => { const old = HFH.room[k], R = hKindRoomCalc(k, 'probe'); HFH.room[k] = old; return R.n; };
  window.SAMP = () => { const g = hGoal(); if (!g) return null;
    _gs.push([g.id, g.t, (g.bars || []).map(b => [b.l, b.n, b.of]), g.build || '', g.up | 0, g.fire | 0, g.cost ? g.cost.map(q => [q.r, q.need, q.store]) : null, g.wait || '', HS.day]);
    for (const b of g.bars || []) if (!(b.n <= b.of) || !(b.n >= 0)) _over.push([g.t, b.l, b.n, b.of]);
    if (g.build && g.build !== 'gate' && !g.up && !g.fire && HB[g.build]) { const n = ROOM(g.build); if (!n) _noroom.push([g.t, g.build, HS.fire, Object.keys(HS.lots).length]); }
    if (g.fire && g.noroom && !_first.some(f => f[0] === g.t + g.s)) _first.push([g.t + g.s, g.t, g.s, g.hint]);
    return g; };
  // (the words drawn while the task's card and the bars of the QUESTS page are drawn: [text, colour])
  window.CARD = () => { const got = [], keep = window.drawText, kq = window.hQuestTrack, kb = window.hGoalBarsDraw; let on = 0;
    window.drawText = function (c, s, x, y, col) { if (on && (typeof s === 'string' || typeof s === 'number')) got.push([String(s), col || '']); return keep.apply(this, arguments); };
    window.hQuestTrack = function () { on++; try { return kq.apply(this, arguments); } finally { on--; } };
    window.hGoalBarsDraw = function () { on++; try { return kb.apply(this, arguments); } finally { on--; } };
    try { render(1); } finally { window.drawText = keep; window.hQuestTrack = kq; window.hGoalBarsDraw = kb; }
    if (got.length) _cardN++;
    for (const [s] of got) { for (const m of s.matchAll(/(\\d+)\\s*\\/\\s*(\\d+)/g)) if (+m[1] > +m[2]) _card.push(s); for (const m of s.matchAll(/(\\d+)%/g)) if (+m[1] > 100) _card.push(s); }
    return got; };
  window.STEP = n => { for (let i = 0; i < n; i++) { tick(); if (i % 15 === 0) SAMP(); } CARD(); return SAMP(); };
  window.GOAL = () => { const g = SAMP(); return g && { id: g.id, t: g.t, s: g.s, bars: (g.bars || []).map(b => [b.l, b.n, b.of]), wait: g.wait || '', hint: g.hint || '', hintB: g.hintB | 0, cost: g.cost ? g.cost.map(q => [q.r, q.need, q.have, q.store]) : null, up: g.up | 0, fire: g.fire | 0, build: g.build || '', noroom: g.noroom | 0 }; };
  window.FILL = k => { const g = hGoal(); for (const p of (g && g.parts) || []) { const r = p[0], want = Math.ceil(p[2] * k) - (HS.pack[r] || 0); if ((HS.stock[r] || 0) < want) HS.stock[r] = want; } hDirty(); };
  window.PUT = kind => { const R = hKindRoom(kind, 1); if (!R || !R.n) return null; const m = hMid(), sp = R.spots.slice().sort((a, b) => Math.hypot(a[0] - m, a[1] - 184) - Math.hypot(b[0] - m, b[1] - 184));
    for (const [x, y] of sp.slice(0, 40)) { const k = hBuildAt(kind, x, y, 3); if (k) return k; } return null; };
  window.DONE = kind => { const key = Object.keys(HS.lots).find(k => HS.lots[k].k === kind && HS.lots[k].up); if (!key) return null; HS.fell = HS.fell.filter(e => e[1] !== key); if (typeof hFellWaitSet === 'function') hFellWaitSet(); hBuilt(key); return key; };
  window.HOME = () => { const u = HU.cmd; u.x = u.px = hMid() + 12; u.y = u.py = 186; };
  window.TRAIN = () => { hFolkCome(); hAssign(); if (!hFreeHand()) hDraftOne(); HS.stock.iron = Math.max(HS.stock.iron, 2); HS.stock.wood = Math.max(HS.stock.wood, 20); const ok = hTrain('bow'); HS.army.forEach(a => { a.tr = 1; }); return ok; };
  window.CALM = () => { TOWN.report = null; TOWN.repq = []; G.banner = null; G.bannerQ.length = 0; TOWN.ask = null; };
  window.RAID = () => { HS.raid = null; for (const r of HS.rivals) { r.cd = 0; r.truce = 0; r.cowed = 0; r.owe = null; } const R = hRaidStart('assault', 0, 3); window._R = R; return !!R; };
  window.UNRAID = () => { const R = _R; for (const u of R.units) { u.hp = 0; u.dead = true; } hRaidEnd(R); HS.raid = null; CALM(); };
  window.GATEUP = () => { for (const sd of [-1, 1]) if (!HS.gate[sd < 0 ? 'w' : 'e'].lv) { for (const r of HCOST) HS.stock[r] = Math.max(HS.stock[r] | 0, 200); hGateRaise(sd); CALM(); return sd; } return 0; };
  const say = hSay; window.hSay = function (text) { _said.push(String(text)); return say.apply(this, arguments); };
})()"""
t.js(QUIET + "; HS.told.night1 = 2; G.clock = .3")
t.js(SAMPLER)
G = lambda: t.js("GOAL()")
STEP = lambda n=30: t.js("STEP(%d)" % n)
BUILDS = {'house': 'house', 'store': 'store', 'lumber': 'lumber', 'farm': 'farm', 'mason': 'mason', 'drill': 'barracks', 'forge': 'forge', 'tower': 'tower', 'kennel': 'kennel', 'mine': 'mine', 'sawmill': 'sawmill'}

# ---------------- days 1 to 3, played through ----------------
titles, ev = [], {}
t0 = t.js("performance.now()"); n_room = t.js("(() => { const a = performance.now(); for (let i = 0; i < 5; i++) ROOM('kennel'); return (performance.now() - a) / 5; })()")
print('a room counted afresh takes %.1f ms' % n_room)
for k in range(90):
    g = G()
    if not g: break
    if not titles or titles[-1] != g['t']: titles.append(g['t'])
    step = g['id'].split(':')[0]
    if step in ('table', 'tier2', 'study', 'tier', 'deed'): break
    # (the days as a player has them: the campfire by the second, the great fire by the third)
    fire = t.js("HS.fire")
    if fire >= 2: t.js("HS.day = Math.max(HS.day, 2)")
    if fire >= 3: t.js("HS.day = Math.max(HS.day, 3)")
    if step == 'scout' and 'raid' not in ev:
        ev['raid'] = 1   # (a raid comes and is beaten: the watch platform and the gate turn urgent after it)
        t.js("RAID(); STEP(60); UNRAID(); STEP(30)"); continue
    if g['fire']:
        t.js("FILL(.5); STEP(30); FILL(1); STEP(30); HOME(); hRaiseFire(); CALM(); STEP(30)")
    elif step in BUILDS:
        kind = BUILDS[step]
        if not g['up']:
            t.js("FILL(.5); STEP(30); FILL(1); STEP(30)")
            key = t.js("PUT('%s')" % kind); STEP()
            if not key: t.check('room for a ' + kind, False, G()); break
            ev.setdefault('placed', []).append(kind)
        t.js("(k => { const key = Object.keys(HS.lots).find(q => HS.lots[q].k === k && HS.lots[q].up); if (key) HS.lots[key].b = Math.max(HS.lots[key].b, .45); })('%s'); STEP(30)" % kind)
        t.js("DONE('%s'); STEP(30)" % kind)
    elif step == 'wood0': t.js("HS.pack.wood += 3; STEP(20); HS.pack.wood = 6; STEP(20)")
    elif step == 'spark': t.js("HOME(); hRaiseFire(); CALM(); STEP(30)")
    elif step == 'brazier': t.js("FILL(.5); STEP(30); FILL(1); STEP(30); HS.stock.wood -= 10; HS.sanct.lit = 1; STEP(30)")
    elif step == 'palisade': t.js("HS.sanct.scout = 1; STEP(30)")
    elif step == 'home': t.js("HOME(); STEP(30)")
    elif step == 'wreck': t.js("HS.pack.iron = (HS.pack.iron | 0) + 2; STEP(30); HS.pack.iron += 2; STEP(30)")
    elif step == 'meet': t.js("hFolkTalk(HS.folk[0]); STEP(30)")
    elif step == 'salve': t.js("FILL(1); STEP(30); HS.told.salve1 = 1; HS.gear.salve = (HS.gear.salve | 0) + 1; STEP(30)")
    elif step == 'shrine': t.js("HS.sanct.runes = 1; STEP(30)")
    elif step in ('train', 'soldier'): t.js("TRAIN(); STEP(30)")
    elif step == 'scout': t.js("HS.told.scouted = 1; STEP(30)")
    elif step == 'sword': t.js("HS.stock.iron = Math.max(HS.stock.iron, 6); STEP(20); HS.gear.w = 1; STEP(30)")
    elif step == 'den': t.js("(() => { const s = HC.sites.find(q => q.kind === 'den' && HC.regs[q.reg].home); if (HSITE.live[s.id]) hSiteDespawn(s); hSiteCleared(s, null); })(); STEP(30)")
    elif step == 'gate': t.js("FILL(1); STEP(30); GATEUP(); STEP(30)")
    elif step == 'young': t.js("HS.told.beast = 1; STEP(30)")
    elif step == 'night': t.js("(() => { for (const w of HFH.n1 || []) { w.hp = 0; w.dead = true; } })(); STEP(60)")
    elif step == 'rebuild': t.js("HOME(); FILL(1); STEP(30); if (HS.doused) hRelight(); STEP(30)")
    else: t.check('a goal the run knows how to do: ' + g['id'], False, g); break
    t.js("CALM()")
print('goals met, in order:', titles)
gs = t.js("_gs")
ids = []
for s in gs:
    if s[0] not in ids: ids.append(s[0])
days = sorted(set(s[8] for s in gs))
t.check('days 1 to 3 played through: %d goals, with a raid on the way and the buildings of the chain put down (%s)' % (len(ids), ', '.join(ev.get('placed', []))), len(ids) >= 18 and days[0] == 1 and days[-1] >= 3 and 'raid' in ev and 'kennel' in ev.get('placed', []), [days, ids])
t.check('no goal sampled (%d samples) asked for a building with no spot on the land (its room counted afresh)' % len(gs), t.js("_noroom") == [], t.js("_noroom.slice(0, 6)"))
t.check('no bar ever showed a number over its target', t.js("_over") == [], t.js("_over.slice(0, 6)"))
t.check("and no counter the task's card drew (%d cards read) was over its target" % t.js("_cardN"), t.js("_cardN") >= 40 and t.js("_card") == [], t.js("_card.slice(0, 6)"))
bld = [s for s in gs if s[3] and s[3] != 'gate' and not s[5]]
wrong = [[s[1], s[2]] for s in bld if not ((not s[4] and s[2] == [['built', 0, 1]] and s[6]) or (s[4] and len(s[2]) == 1 and s[2][0][0] == 'built' and s[2][0][2] == 100))]
t.check("a building's goal counts the building: 'built 0/1' with its price under it, then its own percentage; never a bar of what it costs (%d samples)" % len(bld), len(bld) > 20 and wrong == [], wrong[:6])

# ---------------- a town of its own: the land crowded at the campfire ----------------
old = t.pg
t.pg = t.other(); t.pg.evaluate("G.manual = true"); old.close()
t.js(QUIET + "; HS.told.night1 = 2; G.clock = .3")
t.js(SAMPLER)
t.js("HOME(); Object.assign(HS.stock, { wood: 400, stone: 300, food: 100, iron: 40 }); hRaiseFire(); hRaiseFire(); CALM(); STEP(10)")
# (the kennel's places filled one by one with cottages, each stood up at once, until it has none)
crowd = t.js("""(() => { let n = 0; for (let i = 0; i < 80; i++) { const R = hKindRoomCalc('kennel', 'crowd'); if (!R.n) break; const [x, y] = R.spots[Math.floor(R.spots.length / 2)];
    let key = null; for (const [dx, dy] of [[0, -24], [0, 0], [-24, -24], [24, -24], [0, -48], [-24, 0], [24, 0]]) { key = hBuildAt('house', x + dx, y + dy, 3); if (key) break; }
    if (!key) { const H = hKindRoomCalc('house', 'crowd'); const s = H.spots.find(p => Math.abs(p[0] - x) < 60 && p[1] <= y + 24 && p[1] >= y - 96); if (s) key = hBuildAt('house', s[0], s[1], 3); }
    if (!key) break; HS.fell = HS.fell.filter(e => e[1] !== key); hFellWaitSet(); hBuilt(key); n++; for (const r of HCOST) HS.stock[r] = Math.max(HS.stock[r] | 0, 300); TOWN.bkey = hBlockKey(); hBlocksBuild(); }
  return [n, ROOM('kennel'), HS.fire]; })()""")
t.check('the land at the campfire crowded with cottages until a kennel has no place on it', crowd[1] == 0 and crowd[2] == 2, crowd)
t.js("HS.told.gf = 'kennel'; HS.told.gft = ''; HS.told.kennel = 0; Object.assign(HS.stock, { wood: 20, stone: 10, iron: 0 }); for (const r in HS.pack) HS.pack[r] = 0; STEP(30)")
g = G(); want = 'the land is too small for a kennel: raise the GREAT FIRE first'
t.check("the kennel's turn, with no place for it: the goal is the fire's, saying so ('%s')" % want, g['t'] == 'RAISE THE HEARTH TO A GREAT FIRE' and g['s'].startswith(want) and g['hint'] == want and g['noroom'], g)
t.check('and its bars count the fire\'s price, none over its target', [b[0] for b in g['bars']] == ['wood', 'stone', 'iron'] and all(b[1] <= b[2] for b in g['bars']), g['bars'])
t.pg.mouse.move(5, 700)
got = t.js("CARD().map(p => p[0]).join(' ')")
t.check("the task's card says it: the land too small for a kennel, the GREAT FIRE first", 'The land is too small for a kennel' in got and 'GREAT FIRE' in got, got[:300])   # (a line on the scroll starts like a sentence: 6.3)
t.shot('hearth_goals_place_first.png')

# ---------------- the fire raised: the kennel's own goal, with room ----------------
t.js("FILL(1); STEP(10); HOME(); hRaiseFire(); CALM(); Object.assign(HS.stock, { wood: 10, stone: 0 }); for (const r in HS.pack) HS.pack[r] = 0; STEP(30)")
t.js("Object.assign(HS.stock, { wood: 10, stone: 0 }); for (const r in HS.pack) HS.pack[r] = 0; 0")   # (the greater light may have reached a fallen log or a wrecked cart meanwhile, which is cleared for the store)
g = G(); room = t.js("ROOM('kennel')")
t.check("the great fire raised: BUILD A KENNEL, now that the land has %d places for it" % room, g['t'] == 'BUILD A KENNEL' and room > 0 and not g['fire'], [g, room])
t.check("its bar counts the building, 'built 0/1', and its price stands under it as a cost, not as bars", g['bars'] == [['built', 0, 1]] and g['cost'] and [c[0] for c in g['cost']] == ['wood', 'stone'] and g['hintB'], g)
t.js("Object.assign(HS.stock, { wood: 10, stone: 0 }); for (const r in HS.pack) HS.pack[r] = 0; 0")   # (as it was set: what the hands brought in meanwhile put back)
got = t.js("CARD()")
words = ' '.join(p[0] for p in got)
red = [p for p in got if p[0] == str(g['cost'][1][1])]
t.check("the card draws 'built 0/1' and no counter of wood or stone; what the store lacks is drawn red", 'built 0/1' in words and not re.search(r'(wood|stone) \d+/\d+', words) and bool(red) and red[0][1] == '#8f2f36', [words[:200], red])
t.shot('hearth_goals_place_kennel.png')
t.js("Object.assign(HS.stock, { wood: 60, stone: 40 }); STEP(10)")
got = t.js("CARD()")
cols = [p[1] for p in got if p[0] in [str(c[1]) for c in G()['cost']]]
t.check('the store holding it all: the cost is drawn in the ink of the card, nothing red', cols and all(c != '#8f2f36' for c in cols), cols)

# ---------------- a raid while the kennel is in hand: the list keeps its order ----------------
t.js("RAID(); STEP(60)")
during = t.js("_gs.slice(-6).map(s => [s[1], s[7]])")
t.check('during the raid the kennel stays the task (or waits behind something urgent, named)', all(s[0] == 'BUILD A KENNEL' or s[1] == 'BUILD A KENNEL' for s in during), during)
t.js("UNRAID(); STEP(30)")
g = G()
t.check('after it, the watch platform goes on top, urgent, and the kennel is named as waiting', g['t'] == 'RAISE A ' + t.js("HB.tower.lv[0].n") and g['wait'] == 'BUILD A KENNEL', g)
t.js("FILL(1); STEP(10); PUT('tower'); STEP(10); DONE('tower'); STEP(30); CALM()")
for i in range(4):
    g = G()
    if g['id'].split(':')[0] != 'gate': break
    t.check('then the gate, urgent, the kennel still waiting: ' + g['t'].lower(), g['wait'] == 'BUILD A KENNEL', g)
    t.js("GATEUP(); STEP(30)")
g = G()
said = t.js("_said.slice(-6)")
t.check("the urgent ones done: the kennel is back on top, with 'Back to what was in hand: build a kennel.'", g['t'] == 'BUILD A KENNEL' and g['wait'] == '' and any(s.startswith('Back to what was in hand: build a kennel') for s in said), [g['t'], said])

# ---------------- put down by real clicks, and counted as it goes up ----------------
spot = t.js("(() => { const R = hKindRoom('kennel', 1); const m = hMid(); return R.spots.slice().sort((a, b) => Math.hypot(a[0] - m, a[1] - 184) - Math.hypot(b[0] - m, b[1] - 184))[0]; })()")
t.js("(([x, y]) => { const u = HU.cmd; u.x = u.px = x; u.y = u.py = y + 40; })(%s); STEP(40)" % json.dumps(spot))
t.js("render(1); render(1)")
dock = t.open_build()   # (BUILD by its key, B: there is no dock. 63-calm.js)
row = [q for q in t.tags() if q[0] == 'btn:build kennel']
for grp in [q for q in t.tags() if q[0].startswith('btn:group ')]:   # (its row is further down: the group's button above the rows brings it up)
    if row: break
    t.click(grp[1], grp[2]); t.js("render(1); render(1)"); row = [q for q in t.tags() if q[0] == 'btn:build kennel']
t.check('BUILD by its key, and the kennel\'s row there', bool(dock) and bool(row), [q[0] for q in t.tags() if q[0].startswith('btn:build') or q[0].startswith('btn:group')])
if row: t.click(row[0][1], row[0][2]); t.js("render(1)")
AT = "([wx, wy]) => { render(1); const r = cv.getBoundingClientRect(), k = r.width / cv.width; return [r.left + (wx - TOWN.vl) * TOWN.z * k, r.top + (wy - TOWN.vt) * TOWN.z * k]; }"
p = t.pg.evaluate(AT, spot); t.click(p[0], p[1]); t.js("render(1)")
if t.js("!!TOWN.place"): t.click(p[0], p[1]); t.js("render(1)")   # (a click that only moved the ghost: the next puts it down)
t.js("CALM(); STEP(10)")
g = G()
t.check("put down: the kennel's goal is its own percentage now, 'built N%'", g['up'] == 1 and len(g['bars']) == 1 and g['bars'][0][0] == 'built' and g['bars'][0][2] == 100, g)
key = t.js("Object.keys(HS.lots).find(k => HS.lots[k].k === 'kennel') || ''")
seen = []
for i in range(40):
    t.js("(k => { const L = HS.lots[k]; if (L && L.up) { HS.fell = HS.fell.filter(e => e[1] !== k); hFellWaitSet(); L.b = Math.min(1, L.b + .09); if (L.b >= 1) DONE('kennel'); } })(%r); STEP(15)" % key)
    g = G()
    if g['t'] != 'BUILD A KENNEL': break
    seen.append(g['bars'][0][1])
    if i == 3:   # (the QUESTS page, opened with its key, while it goes up: the same bar there, none over its target)
        t.key('KeyJ'); t.js("render(1); render(1)")
        got = t.js("CARD()"); led = t.js("[UI.open, HLED.tab]")
        t.check("QUESTS, opened with its key, draws the kennel's own percentage, 'built N%', and no counter over its target", led == ['town', 'quests'] and any(re.match(r'built \d+%$', p[0]) for p in got) and t.js("_card") == [], [led, [p[0] for p in got][:12]])
        t.shot('hearth_goals_place_quests.png')
        t.key('Escape'); t.js("render(1)")
t.check('as it goes up, the bar runs to 100 and never past it (%s)' % seen[-4:], seen and max(seen) <= 100 and seen == sorted(seen) and t.js("_over") == [] and t.js("_card") == [], [seen, t.js("_over.slice(0, 3)"), t.js("_card.slice(0, 3)")])
t.check('and once it stands the task moves on', G()['t'] != 'BUILD A KENNEL', G()['t'])
t.check('nowhere in this town did a goal ask for a building with no place, or a bar run over its target', t.js("_noroom") == [] and t.js("_over") == [] and t.js("_card") == [], [t.js("_noroom.slice(0, 3)"), t.js("_over.slice(0, 3)"), t.js("_card.slice(0, 3)")])
t.done()
