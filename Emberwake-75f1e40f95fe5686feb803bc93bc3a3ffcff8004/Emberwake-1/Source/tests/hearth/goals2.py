# The goals, more than fetch and carry, and never going back (brief 5.15, 5.18). Checked here: the first goals mix their
# verbs (explore, meet, defend, make) and ask for stone, food and iron as well as wood; a goal counts one thing to a bar,
# pack and store together, and the card draws a bar and a counter for each (no counter adds two things together); when
# the town brings in what is short faster than your hands would, the goal says so. Then the first twenty goals and more,
# played through as a player meets them (each done by setting the town as doing it would leave it), with spending on
# the side, a raid and a sack, the soldiers lost, and a den that fills again: no goal's shown progress ever drops; where
# what is in hand fell under it, the card says where it went; a goal pushed aside by an urgent one is named on the card
# ('waiting: ...', on the card and on its tip) and comes back on top after, with a line saying so; a den that fills
# again while it is the task is said, not counted down, and once it is cleared its goal never comes back. And the
# goals' marks are kept in a save, and a town saved before them loads and goes on.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

t = Town()
QUIET = "HBESTS.t = 1e12; HS.nextRaid = 1e12; HS.come = 1e12; HSITE.ambT = 1e15; HS.witch.told.bolt = 1; HU.cmd.maxhp = HU.cmd.hp = 99999"
t.js(QUIET + "; HS.told.night1 = 2; G.clock = .3")
# (the goal as the card shows it, sampled as time passes: its id, its name, its bars, its note, what waits behind it)
t.js("""(() => {
  window._gs = []; window._said = [];
  window.SAMP = () => { const g = hGoal(); if (g) _gs.push([g.id, g.t, (g.bars || []).map(b => [b.l, b.n, b.of, b.have]), g.note || '', g.wait || '']); return g; };
  window.STEP = n => { for (let i = 0; i < n; i++) { tick(); if (i % 15 === 0) SAMP(); } render(1); return SAMP(); };
  window.GOAL = () => { const g = SAMP(); return g && { id: g.id, t: g.t, s: g.s, bars: g.bars, note: g.note, wait: g.wait || '', hint: g.hint, parts: g.parts || null, up: g.up | 0, fire: g.fire | 0, build: g.build || '' }; };
  // (what the goal wants, brought in up to a share of it: as gathering would leave the store)
  window.FILL = k => { const g = hGoal(); for (const p of (g && g.parts) || []) { const r = p[0], want = Math.ceil(p[2] * k) - (HS.pack[r] || 0); if ((HS.stock[r] || 0) < want) HS.stock[r] = want; } hDirty(); };
  // (a building set down where the land has room, paid for as the placing pays; and finished)
  window.PUT = kind => { const R = hKindRoom(kind, 1); if (!R || !R.n) return null; const m = hMid(), sp = R.spots.slice().sort((a, b) => Math.hypot(a[0] - m, a[1] - 184) - Math.hypot(b[0] - m, b[1] - 184));
    for (const [x, y] of sp.slice(0, 40)) { const k = hBuildAt(kind, x, y, 3); if (k) return k; } return null; };
  window.DONE = kind => { const key = Object.keys(HS.lots).find(k => HS.lots[k].k === kind && HS.lots[k].up); if (!key) return null; HS.fell = HS.fell.filter(e => e[1] !== key); if (typeof hFellWaitSet === 'function') hFellWaitSet(); hBuilt(key); return key; };
  window.HOME = () => { const u = HU.cmd; u.x = u.px = hMid() + 12; u.y = u.py = 186; };
  window.TRAIN = () => { hFolkCome(); hAssign(); if (!hFreeHand()) hDraftOne(); HS.stock.iron = Math.max(HS.stock.iron, 2); HS.stock.wood = Math.max(HS.stock.wood, 20); const ok = hTrain('bow'); HS.army.forEach(a => { a.tr = 1; }); return ok; };
  const say = hSay; window.hSay = function (text) { _said.push(String(text)); return say.apply(this, arguments); };
})()""")
G = lambda: t.js("GOAL()")
STEP = lambda n=30: t.js("STEP(%d)" % n)
TEXTS = """(() => { const got = [], F = ['textS', 'drawText'], keep = {}; for (const f of F) { keep[f] = window[f]; window[f] = function (c, s) { if (typeof s === 'string' || typeof s === 'number') got.push(String(s)); return keep[f].apply(this, arguments); }; }
  try { render(1); } finally { for (const f of F) window[f] = keep[f]; } return got; })()"""
BUILDS = {'house': 'house', 'store': 'store', 'lumber': 'lumber', 'farm': 'farm', 'mason': 'mason', 'drill': 'barracks', 'forge': 'forge', 'tower': 'tower', 'kennel': 'kennel', 'mine': 'mine', 'sawmill': 'sawmill', 'council': 'council', 'stoneworks': 'stoneworks'}
titles, ev = [], {}

def quest_tip():
    """The task at hand's tip, as the pointer over its card shows it."""
    t.js("render(1); render(1)")
    q = [x for x in t.tags() if x[0] == 'btn:quest']
    if not q: return None
    t.pg.mouse.move(q[0][1], q[0][2]); t.js("render(1); render(1)")
    tip = t.js("TOWN.tip && TOWN.tip.map(l => String(l[0]))")
    t.pg.mouse.move(5, 700); return tip

# ---------------- the first goal: pack and store, one bar to a thing (5.15) ----------------
g = G()
t.check('the first goal is wood: one bar for it', g['t'] == 'FIND WOOD FOR THE FIRE' and [b['l'] for b in g['bars']] == ['wood'], g)
t.js("HS.pack.wood = 2; HS.stock.wood = 1"); g = G()
t.check('what it counts is the pack and the store together', g['bars'][0]['n'] == 3, g['bars'])

# ---------------- events met on the way ----------------
def at_camp(g):
    """the campfire wanted: a bar and a counter to each thing, drawn; then spent on the side."""
    t.check('the campfire: a bar for each thing it wants, wood and stone apart', [b['l'] for b in g['bars']] == ['wood', 'stone'], g['bars'])
    n = max(8, g['bars'][1]['n'])   # (a town may have come by 9 stone before the goal did, and what a goal has once shown never drops)
    t.js("HS.stock.wood = 20; HS.stock.stone = %d; HS.pack.wood = 0; HS.pack.stone = 0; STEP(10)" % n)
    got = t.js(TEXTS)
    t.check("the task's card draws 'wood 20/20' and 'stone %d/10', each its own counter, and no counter adding the two (%d/30)" % (n, 20 + n), 'wood 20/20' in got and 'stone %d/10' % n in got and not any('%d/30' % (20 + n) in s for s in got), [s for s in got if '/' in s][:12])
    t.pg.mouse.move(5, 700); t.js("render(1)")   # (the pointer off the top bar, so no tip hides the card in the picture)
    t.shot('hearth_goals_bars.png')
    t.js("hPay(HB.campfire.lv[0].c, 'building the ' + HB.campfire.lv[0].n.toLowerCase()); STEP(10)"); g = G()
    t.check("8 wood spent on a wayfire: the campfire's wood bar stays at 20/20, red over what is gone, and the card says where it went", g['bars'][0]['n'] == 20 and g['bars'][0]['have'] == 12 and '8 wood went on building the wayfire' in g['note'], g)
    t.shot('hearth_goals_spent.png')
    t.js("HS.stock.wood = 20; HS.stock.stone = 10; STEP(10)"); g = G()
    t.check('found again: the note goes', g['note'] == '' and g['bars'][1]['n'] == 10, g)

def at_night(g):
    """the first dusk out of the town, then the first night: urgent, with what it pushed aside named."""
    before = g['t']
    t.js("HS.told.night1 = 0; HS.day = 1; G.clock = Math.floor(G.clock) + .52; HU.cmd.x = HU.cmd.px = hMid() + 900; STEP(10)"); g = G()
    t.check('dusk on the first day, and you out past the lamps: BE HOME BY DARK goes on top, ' + before.lower() + ' waiting', g['t'] == 'BE HOME BY DARK' and g['wait'] == before, g)
    t.js("HOME(); G.clock = Math.floor(G.clock) + .75; STEP(60)"); g = G(); titles.append(g['t'])
    tip = quest_tip()
    t.check('dark, by the fire (defend): wolves at the edge of the light, HOLD THE LIGHT on top, and the card and its tip name what waits: ' + before.lower(), g['t'] == 'HOLD THE LIGHT' and g['wait'] == before and bool(tip) and ('waiting: ' + before.lower()) in tip, [g, tip])
    got = t.js(TEXTS)
    line = [s for s in got if s.startswith('waiting: ')]
    t.check("the card draws the waiting line (cut to fit)", len(line) == 1 and ('waiting: ' + before.lower()).startswith(line[0].rstrip('.')), line)
    t.shot('hearth_goals_waiting.png')
    t.js("(() => { for (const w of HFH.n1 || []) { w.hp = 0; w.dead = true; } })(); STEP(60)"); g = G()
    t.check('the wolves gone: ' + before.lower() + ' is back on top, with a line saying so', g['t'] == before and g['wait'] == '' and any(s.startswith('Back to what was in hand: ' + before.lower()) for s in t.js("_said")), [g['t'], t.js("_said.slice(-4)")])
    t.js("G.clock = Math.floor(G.clock) + 1.3; HOME(); STEP(10)")
    # (the re-playtest: at the first dusk the card sent a warden who stood at home out to the shrine, then called them
    # home once they were out of the town. A task out past the town now waits for the morning, named on the card)
    t.js("HS.told.night1 = 0; HS.day = 1; G.clock = Math.floor(G.clock) + .52; HOME(); window._keepG = HGOAL[2]; HGOAL[2] = ['soldier', () => ({ t: 'KNEEL FAR OUT', s: 'out past the town', at: [hMid() + 900, 184] }), 1]; STEP(10)")
    g = G(); at = t.js("(hGoal() || {}).at || null")
    t.check('dusk on the first day, at home, the task out past the town: NIGHT IS COMING, no mark to walk to, and the task named as waiting', g['t'] == 'NIGHT IS COMING' and g['wait'] == 'KNEEL FAR OUT' and at is None, [g, at])
    t.js("HU.cmd.x = HU.cmd.px = hMid() + 900; STEP(10)"); g = G()
    t.check('out there at dusk: BE HOME BY DARK, as before', g['t'] == 'BE HOME BY DARK', g)
    t.js("HOME(); G.clock = Math.floor(G.clock) + 1.2; STEP(10)"); g = G()
    t.check('in the morning, the task out past the town is back on the card', g['t'] == 'KNEEL FAR OUT', g)
    t.js("HGOAL[2] = _keepG; HS.told.night1 = 2; G.clock = Math.floor(G.clock) + .3; HOME(); STEP(10)")

def at_great(g):
    """the great fire wanted: spending on the side, a raid and a sack, the soldiers lost."""
    t.check('the great fire: a bar for each thing it wants, iron among them', [b['l'] for b in g['bars']] == ['wood', 'stone', 'iron'], g)
    t.js("Object.assign(HS.stock, { wood: 40, stone: 30, iron: 6 }); STEP(20)"); g0 = G(); ev['g0'] = [b['n'] for b in g0['bars']]
    ir = g['bars'][2]; said = lambda q: 'iron: ' in q['s'] + q['note']
    t.check('...and where iron is found, while there is too little of it and no longer', said(g0) and said(g) == (ir['have'] < ir['of']), [g, g0])
    t.js("hPay(HGEAR_S.c, 'making ' + HGEAR_S.n.toLowerCase()); STEP(20)"); g = G()
    t.check("a shield made on the side: no bar of the great fire drops, and the card says where 10 wood went", [b['n'] for b in g['bars']] == ev['g0'] and '10 wood went on making a shield' in g['note'], [g0['bars'], g])
    # (a raid, and the town sacked: the way back, then the defences, and only then the great fire again)
    t.js("(() => { HS.raid = null; for (const r of HS.rivals) { r.cd = 0; r.truce = 0; r.cowed = 0; r.owe = null; } const R = hRaidStart('assault', 0, 3); window._R = R; return !!R; })()")
    t.js("(() => { const R = _R; hSack(R); for (const u of R.units) { u.hp = 0; u.dead = true; } hRaidEnd(R); HS.raid = null; TOWN.report = null; TOWN.repq = []; G.banner = null; G.bannerQ.length = 0; })(); STEP(30)")
    g = G(); titles.append(g['t'])
    t.check('sacked: RELIGHT THE HEARTH goes on top, the great fire waiting', g['t'] == 'RELIGHT THE HEARTH' and g['wait'] == 'RAISE A GREAT FIRE', g)
    t.js("HOME(); HS.stock.wood = Math.max(HS.stock.wood, 12); hRelight(); G.banner = null; G.bannerQ.length = 0; STEP(30)"); g = G(); titles.append(g['t'])
    if g['t'] == 'WIN BACK THE STORE':
        t.check('relit: then the store won back, a bar to each thing, the great fire waiting', all(b['l'] in ('wood', 'food', 'stone') for b in g['bars']) and g['wait'] == 'RAISE A GREAT FIRE', g)
        t.js("FILL(.5); STEP(30); FILL(1); STEP(30)"); g = G(); titles.append(g['t'])
    ev['raid'] = 1

def at_great_back(g):
    t.check('the urgent ones done: the great fire is back on top, with the line, and no bar under where it was', all(b['n'] >= n0 for b, n0 in zip(g['bars'], ev['g0'])) and any(s.startswith('Back to what was in hand: raise a great fire') for s in t.js("_said")), [ev['g0'], g['bars']])
    # (the soldiers lost: TRAIN A SOLDIER pushes in, and the great fire comes back after it)
    t.js("(() => { for (const a of HS.army.slice()) { if (a.u) hFell(a.u, null); else HS.army.splice(HS.army.indexOf(a), 1); } TOWN.report = null; TOWN.repq = []; })(); STEP(30)"); g = G(); titles.append(g['t'])
    t.check('the last soldier dead: TRAIN A SOLDIER goes on top, says so, and names the great fire as waiting', g['t'] == 'TRAIN A SOLDIER' and g['wait'] == 'RAISE A GREAT FIRE' and g['s'].startswith('the last of your soldiers is gone'), g)
    t.js("TRAIN(); STEP(30)"); g = G()
    t.check('trained again: the great fire is back on top', g['t'] == 'RAISE A GREAT FIRE', g)

def at_den(g):
    # (in one world of a hundred the home vale has no room for a den. DEBUG: this one's is struck off the list for a moment)
    q = t.js("""(() => { const own = HC.sites.filter(q => q.kind === 'den' && HC.regs[q.reg].home); for (const s of own) s.kind = 'none';
      const D = HC.sites.filter(q => q.kind === 'den').sort((a, b) => Math.hypot(a.x - hMid(), a.y - 184) - Math.hypot(b.x - hMid(), b.y - 184))[0], g = hGoalDen(), w = hCraftWays('kennel')[0], at = w.at && w.at();
      const out = { t: g && g.t, at: g && g.at, hint: g && g.hint, way: at, near: [D.x, D.y], name: 'CLEAR ' + hSiteName(D).toUpperCase(), kind: hDenKind(D) }; for (const s of own) s.kind = 'den'; return out; })()""")
    t.check('a home vale without a den: the task means the nearest den there is and calls it what it is, and the kennel\'s plan points there too', q['t'] == q['name'] and q['at'] == q['near'] == q['way'] and {'wolf': 'wol', 'boar': 'boar', 'bear': 'bear'}[q['kind']] in (q['hint'] or ''), q)
    den = t.js("(() => { const s = HC.sites.find(q => q.kind === 'den' && HC.regs[q.reg].home); window._den = s; if (HSITE.live[s.id]) hSiteDespawn(s); const L = hLandOf(s); L.c = 0; L.n = -1; return hSiteComp(s).length; })()")
    t.js("STEP(30)"); g = G()
    t.check('CLEAR THE WOLF DEN counts what it has lost: 0 of %d' % den, g['bars'][0]['l'] == 'cleared' and g['bars'][0]['n'] == 0 and g['bars'][0]['of'] == den, g)
    t.js("(() => { const L = hLandOf(_den); if (HSITE.live[_den.id]) hSiteDespawn(_den); L.n = 1; })(); STEP(30)"); g = G()
    n_mid = g['bars'][0]['n']
    t.js("(() => { const L = hLandOf(_den); if (HSITE.live[_den.id]) hSiteDespawn(_den); L.n = -1; })(); STEP(30)"); g = G()
    t.check('wolves back in the den: the count does not go down, and the card says the den has filled again', n_mid == den - 1 and g['bars'][0]['n'] == n_mid and 'the den has filled again: %d of %d are back' % (den, den) in g['note'], [n_mid, g])
    t.js("(() => { if (HSITE.live[_den.id]) hSiteDespawn(_den); hSiteCleared(_den, null); })(); STEP(30)"); g = G()
    t.check('cleared: the den goal is done', g['t'] != 'CLEAR THE WOLF DEN', g['t'])
    t.js("(() => { const L = hLandOf(_den); L.c = .01; G.days = Math.max(worldDays(), 8); if (HSITE.live[_den.id]) hSiteDespawn(_den); hSiteSpawn(_den); })(); STEP(60)"); g = G()
    t.check('the den lived in again days later: its goal does not come back (a goal never goes backwards)', g['t'] != 'CLEAR THE WOLF DEN' and t.js("hSiteCount(_den)") > 0, [g['t'], t.js("hSiteCount(_den)")])
    ev['den'] = 1

# ---------------- the run: each goal done as a player would leave the town ----------------
for k in range(80):
    g = G()
    if not g: break
    if not titles or titles[-1] != g['t']: titles.append(g['t'])
    step = g['id'].split(':')[0]
    if step == 'camp' and 'camp' not in ev: ev['camp'] = 1; at_camp(G())
    if step == 'mason' and 'night' not in ev: ev['night'] = 1; at_night(G())
    if step == 'great' and 'great' not in ev: ev['great'] = 1; at_great(G()); continue
    if step == 'great' and 'raid' in ev and 'back' not in ev: ev['back'] = 1; at_great_back(g)
    if step == 'den' and 'den' not in ev: at_den(g); continue
    if step in ('table', 'tier2', 'study', 'tier', 'deed'): break
    g = G(); step = g['id'].split(':')[0]
    if g['fire']:
        t.js("FILL(.5); STEP(30); FILL(1); STEP(30); HOME(); hRaiseFire(); G.banner = null; G.bannerQ.length = 0; STEP(30)")
    elif step in BUILDS:
        kind = BUILDS[step]
        if not g['up']:
            t.js("FILL(.5); STEP(30); FILL(1); STEP(30)")
            key = t.js("PUT('%s')" % kind); STEP()
            if not key: t.check('room for a ' + kind, False, G()); break
        t.js("DONE('%s'); STEP(30)" % kind)
    elif step == 'wood0': t.js("HS.pack.wood += 3; STEP(20); HS.pack.wood = 6; STEP(20)")
    elif step == 'spark': t.js("HOME(); hRaiseFire(); G.banner = null; G.bannerQ.length = 0; STEP(30)")
    elif step == 'brazier': t.js("FILL(.5); STEP(30); FILL(1); STEP(30); HS.stock.wood -= 10; HS.sanct.lit = 1; STEP(30)")
    elif step == 'palisade': t.js("HS.sanct.scout = 1; STEP(30)")
    elif step == 'home': t.js("HOME(); STEP(30)")
    elif step == 'wreck': t.js("HS.pack.iron = (HS.pack.iron | 0) + 2; STEP(30); HS.pack.iron += 2; STEP(30)")
    elif step == 'meet': t.js("hFolkTalk(HS.folk[0]); STEP(30)")
    elif step == 'salve':
        t.js("FILL(.5); STEP(30); FILL(1); STEP(30)"); n0 = t.js("HS.gear.salve")
        sel = t.js("(() => { const u = HU.cmd; u.x = u.px = hMid() + 10; u.y = u.py = 176; hNearScan(); pressed.KeyE = true; keys.KeyE = true; tick(); pressed.KeyE = false; keys.KeyE = false; tick(); render(1); render(1); return TOWN.sel; })()")
        b = [q for q in t.tags() if q[0] == 'btn:SALVE']
        if b: t.click(b[0][1], b[0][2])
        t.key('Escape'); STEP()
        t.check('BOIL A SALVE: done at the hearth, from its card (E, then SALVE)', sel == '0p' and bool(b) and t.js("HS.gear.salve") == n0 + 1 and G()['t'] != 'BOIL A SALVE', [sel, bool(b), n0, t.js("HS.gear.salve")])
    elif step == 'shrine': t.js("HS.sanct.runes = 1; STEP(30)")
    elif step in ('train', 'soldier'): t.js("TRAIN(); STEP(30)")
    elif step == 'scout': t.js("HS.told.scouted = 1; STEP(30)")
    elif step == 'sword': t.js("HS.stock.iron = Math.max(HS.stock.iron, 6); STEP(20); HS.gear.w = 1; STEP(30)")
    elif step == 'gate': t.js("FILL(.5); STEP(30); FILL(1); STEP(30); { const g = HS.gate[HS.gate.w.lv ? 'e' : 'w']; hPay(HGATE[1].c, 'raising the gate'); g.lv = 1; g.hp = HGATE[1].hp; g.down = 0; } STEP(30)")   # (8.7: the first gate, then the road still open: whichever has none)
    elif step == 'young': t.js("HS.told.beast = 1; STEP(30)")
    elif step == 'night': t.js("(() => { for (const w of HFH.n1 || []) { w.hp = 0; w.dead = true; } })(); STEP(60)")
    elif step == 'rebuild': t.js("HOME(); FILL(1); STEP(30); if (HS.doused) hRelight(); STEP(30)")
    else: t.check('a goal the run knows how to do: ' + g['id'], False, g); break
    t.js("TOWN.report = null; TOWN.repq = []")

# (far on: a defence lost is urgent again, and what is in hand waits behind it)
g = G(); far_t = g['t']
t.js("(() => { const k = Object.keys(HS.lots).find(q => HS.lots[q].k === 'tower'); window._tw = [k, HS.lots[k]]; delete HS.lots[k]; hDirty(); })(); STEP(30)"); g = G()
t.check('far on, the watch platform lost: raising one goes on top again, ' + far_t.lower() + ' waiting', g['t'] == 'RAISE A ' + t.js("HB.tower.lv[0].n") and g['wait'] == far_t, g)
t.js("(() => { HS.lots[_tw[0]] = _tw[1]; hDirty(); })(); STEP(30)"); g = G()
t.check('raised again: ' + far_t.lower() + ' is back', g['t'] == far_t, g)
print('goals met, in order:', titles)
for e in ['camp', 'night', 'great', 'raid', 'back', 'den']:
    t.check('the run met: ' + e, e in ev, sorted(ev.keys()))

# ---------------- the whole run: never a shown counter going down ----------------
gs = t.js("_gs")
ids = []
for s in gs:
    if s[0] not in ids: ids.append(s[0])
drops, hi = [], {}
for s in gs:
    for b in s[2]:
        k = (s[0], b[0])
        if k in hi and b[1] < hi[k]: drops.append([s[1], b[0], hi[k], b[1]])
        hi[k] = max(b[1], hi.get(k, b[1]))
t.check('twenty goals and more played through (%d), with spending, a raid, a sack, the soldiers lost and a den filling again' % len(ids), len(ids) >= 20, ids)
t.check("and no goal's shown progress ever dropped (%d samples)" % len(gs), drops == [], drops[:6])
res = t.js("HRES")
mixed = sorted(set(b[0] for s in gs for b in s[2] if b[0] not in res and b[0] not in ('built', 'forged', 'done', 'cleared', 'seen', 'learned', 'trained', 'driven off')))
t.check('no bar counts two things together: each is one resource, or one count', mixed == [], mixed)
verbs = {'explore': any(x in titles for x in ['KNEEL AT THE RUNIC SHRINE', 'SCOUT THE BANDIT PALISADE', 'SCOUT THE COUNTRY']), 'meet': any(x.startswith('MEET ') for x in titles), 'defend': 'HOLD THE LIGHT' in titles, 'make': 'BOIL A SALVE' in titles and 'MAKE A COPPER SWORD' in titles}
t.check('the first goals mix their verbs: explore, meet, defend, make', all(verbs.values()), [verbs, titles])
first = set(titles[:20])
asked = sorted(set(b[0] for s in gs if s[1] in first for b in s[2] if b[0] in ('wood', 'stone', 'food', 'iron')))
t.check('and within the first twenty they ask for stone, food and iron as well as wood', asked == ['food', 'iron', 'stone', 'wood'], [asked, titles[:20]])

# ---------------- your hands, when the town brings it in faster (5.15) ----------------
w = t.js("""(() => { for (let i = 0; i < 4; i++) hFolkCome(); hAssign(); const f = hFlow('wood'); return { net: f.net, top: f.parts[0], near: hGoalHands([['wood', Math.max(0, 40 - Math.floor(f.net * .2)), 40]]), far: hGoalHands([['wood', 0, 40000]]) }; })()""")
t.check("short by less than the yards bring in within half a day: 'your hands are better spent scouting'; short by more: nothing said", w['net'] > 0 and 'brings in' in w['near'] and 'better spent scouting' in w['near'] and w['far'] == '', w)

# ---------------- kept in a save; a town from before them goes on ----------------
pre = t.js("(() => { const g = hGoal(); return [g.t, HS.told.gf, Object.keys(HS.told.gp || {}).length]; })()")
t.js("G.dirty = true; saveWorld(true)"); t.pg.wait_for_timeout(800); t.reload(); t.step(3); t.js(QUIET)
post = t.js("(() => { const g = hGoal(); return [g.t, HS.told.gf, Object.keys(HS.told.gp || {}).length]; })()")
t.check('a save keeps the goal reached and the marks shown', pre == post and post[2] > 0, [pre, post])
t.js("(() => { for (const k of ['gf', 'gft', 'gint', 'gp', 'gpo', 'trained', 'met', 'salve1', 'clr']) delete HS.told[k]; G.dirty = true; saveWorld(true); })()"); t.pg.wait_for_timeout(800); t.reload(); t.step(3)
old = t.js("(() => { const g = hGoal(); return g && [g.t, (g.bars || []).length, HS.told.gf]; })()")
t.check('a town saved before the goals kept their marks loads, and its goal is worked out afresh', bool(old) and bool(old[2]), old)
t.done()
