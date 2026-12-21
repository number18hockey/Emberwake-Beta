# One name for each thing, and two ladders each named (brief 5.7, 5.8). Checked here, on the screen where it can be:
# a goal asks for a building by the name the BUILD list and its card give it (WOODCUTTERS' CAMP, PROSPECT PIT,
# PALISADE AND GATE, never LODGE, MINE, CLOSE A ROAD); the BUILD list shows no name a building never bears; a yard's
# card says LEVEL 1 OF 5 and what it becomes next, not the name of its line; what an arm or a soldier waits for names
# the step ('needs the bloomery raised to a BLACKSMITH'S FORGE'); the town's own hall is called what it is (the
# longhouse), the wayfire is a WAYFIRE and the campfire a fire; the store's words name the buildings by their BUILD names.
# The two ladders: FIRE n/8 and TOWN n/5, on the hearth's card and in QUESTS, with no roman numerals and no 'TOWN LEVEL';
# the upgrade columns named by the step of the town that opens them; the greyed RAISE says have/need for every thing it
# wants; the town's next step ticks a gate only where one stands (not one broken), and says what the keep waits for
# first. And from the brief's table: a rival never claims a place you cleared; a new villager never takes the name of
# the recent dead; outlaws are written up as outlaws, not husks.
import os, sys, json, re
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

HOLD = """(n) => { if (!HWD.near) return 0; const ref = HWD.near.ref; pressed.KeyE = true; keys.KeyE = true; tick(); pressed.KeyE = false;
  let i = 1; for (; i < n && HWD.act && HWD.act.n === ref; i++) tick(); keys.KeyE = false; tick(); render(1); return i; }"""
TEXTS = """(() => { const got = [], F = ['textS', 'drawText'], keep = {}; for (const f of F) { keep[f] = window[f]; window[f] = function (c, s) { if (typeof s === 'string' || typeof s === 'number') got.push(String(s)); return keep[f].apply(this, arguments); }; }
  try { render(1); } finally { for (const f of F) window[f] = keep[f]; } return got; })()"""
ROMAN = re.compile(r'(^|\s)(II|III|IV|VI|VII|VIII)(\s|:|$)')
roman = lambda got: [s for s in got if ROMAN.search(s) and s not in SQ]   # (the squads are named I, II, III: names, not a ladder)

t = Town()
SQ = t.js("HSQ.map(q => q.n)")
t.js("HBESTS.t = 1e12; HS.nextRaid = 1e12; HS.come = 1e12; HSITE.ambT = 1e15; HS.told.night1 = 2; G.clock = .3; HS.witch.told.bolt = 1")

# ---------------- the goals name a building as BUILD does (5.7) ----------------
t.js("HS.pack.wood = 6; hRaiseFire(); G.banner = null; G.bannerQ.length = 0"); t.step(20)
names = t.js("""(() => { HS.fire = 3; hDirty(); const out = {};
  for (const [k, v] of [['house', 'RAISE'], ['store', 'BUILD'], ['lumber', 'BUILD'], ['mason', 'BUILD'], ['barracks', 'MARK OUT'], ['forge', 'BUILD'], ['tower', 'RAISE'], ['mine', 'DIG'], ['sawmill', 'BUILD'], ['council', 'RAISE'], ['stoneworks', 'BUILD']]) {
    hKindRoom(k, true); const g = hGoB(k, v, ''); out[k] = [g && g.t, hBuildInfo(k).n, hNm(k)]; }
  out.gate = [hGoalGate().t, HGATE[1].n]; HS.fire = 1; hDirty(); return out; })()""")
bad = {k: v for k, v in names.items() if not v[0] or not v[0].endswith(' ' + v[-1]) or (k != 'gate' and v[1] != v[2])}
t.check("every building goal names it as the BUILD list does (BUILD A WOODCUTTERS' CAMP, DIG A PROSPECT PIT, RAISE A PALISADE AND GATE)", bad == {} and names['lumber'][0] == "BUILD A WOODCUTTERS' CAMP" and names['mine'][0] == 'DIG A PROSPECT PIT' and names['gate'][0] == 'RAISE A PALISADE AND GATE' and names['barracks'][0] == 'MARK OUT A DRILL YARD', [bad, names])
old = [x for x in ["WOODCUTTER'S LODGE", 'DIG A MINE', 'CLOSE A ROAD', 'RAISE A TENT', 'A FORGE', 'STONEWORKS', 'BARRACKS'] if any(x in (v[0] or '') for v in names.values())]
t.check('and none of the old names is left in them', old == [], old)
t.check("the WAYFIRE you build is a WAYFIRE; CAMPFIRE is a size of the fire", t.js("[hBuildInfo('campfire').n, HFIRE[2].n]") == ['WAYFIRE', 'CAMPFIRE'], t.js("[hBuildInfo('campfire').n, HFIRE[2].n]"))
t.check("the town's own hall is called what it is: " + t.js("hKeepNm()"), t.js("hKeepNm()") == 'the ' + t.js("HB.keep.lv[0].n.toLowerCase()") and t.js("(() => { HS.lots[HKEEP] = { k: 'keep', lv: 2, up: 0, b: 0, seed: 1, acc: 0 }; const n = hKeepNm(); delete HS.lots[HKEEP]; return n; })()") == 'the ' + t.js("HB.keep.lv[1].n.toLowerCase()"), t.js("hKeepNm()"))
info = t.js("Object.values(HRES_INFO).map(i => i.from + ' / ' + i.use).join(' | ')")
olds = [w for w in [' a mine', 'stoneworks', 'a forge', 'sawmill', 'quarry'] if w in info.lower()]
t.check("the store's words name the buildings by their BUILD names (a prospect pit, a bloomery, a saw pit, a masons' bench)", olds == [] and all(w in info for w in ['a prospect pit', 'a bloomery', 'a saw pit', "a masons' bench"]), [olds, info])

# ---------------- a town some way along ----------------
t.grow(); t.step(5)
# the BUILD list: each row named as its first level, and no name that no building bears
t.key('KeyB'); t.step(2); got = t.js(TEXTS); rows = [q[0][10:] for q in t.tags() if q[0].startswith('btn:build ')]
want = t.js("(ks => ks.filter(k => HB[k]).map(k => [k, hNm(k)]))(%s)" % json.dumps(rows))
never = t.js("(() => { const lv = new Set(); for (const k in HB) for (const l of HB[k].lv) lv.add(l.n); return Object.keys(HB).map(k => HB[k].n).filter(n => !lv.has(n)); })()")
t.check('the BUILD list names each row as its first level (%d rows)' % len(want), len(want) >= 6 and all(n in got for k, n in want), [w for w in want if w[1] not in got])
t.check('and shows no name that no building bears (' + ', '.join(never) + ')', not any(n in got for n in never), [n for n in never if n in got])
t.shot('hearth_names_build.png')
t.key('Escape'); t.step(2)

# the drill yard's card: its level, and what it becomes next, not the name of its line
t.js("(() => { HS.lots['2n'].lv = 1; hDirty(); hAssign(); })()")
at = t.js("hLotAt('2n')")
t.js("HU.cmd.x = HU.cmd.px = %d; HU.cmd.y = HU.cmd.py = %d; hNearScan()" % (at[0], at[1] + 6)); t.pg.evaluate(HOLD, 3); t.js("render(1); render(1)")
got = t.js(TEXTS)
t.check("the drill yard's card: DRILL YARD, LEVEL 1 OF 5, and 'next: barracks', not the name of its line", t.js("TOWN.sel") == '2n' and 'DRILL YARD' in got and 'LEVEL 1 OF 5' in got and 'next: barracks' in got, [t.js("TOWN.sel"), [s for s in got if 'LEVEL' in s or 'next' in s or 'YARD' in s]])
t.shot('hearth_names_yard.png')
t.key('Escape'); t.step(2)
w = t.js("[hTrainWhy('axe')]")
t.check("an axe waits for 'the drill yard raised to a BARRACKS', not 'a BARRACKS', with its price (8.3)", w[0].startswith('needs the drill yard raised to a BARRACKS (RAISE: '), w)
t.js("(() => { HS.lots['2n'].lv = 2; HS.lots['5n'] = { k: 'forge', lv: 1, up: 0, b: 0, seed: 2, acc: 0 }; delete HS.ruins['5n']; hDirty(); })()")
w = t.js("(() => { HS.arms.w = 0; return hArmsWhy('w'); })()")
t.check("an arm that wants the next forge, with a bloomery standing, and its price (8.3): " + w, w.startswith("needs the bloomery raised to a BLACKSMITH'S FORGE (RAISE: "), w)

# ---------------- the two ladders, each named (5.8) ----------------
at = t.js("[hMid() + 10, 176]")
t.js("HU.cmd.x = HU.cmd.px = %d; HU.cmd.y = HU.cmd.py = %d; hNearScan()" % (at[0], at[1])); t.pg.evaluate(HOLD, 3); t.js("render(1); render(1)")
got = t.js(TEXTS); lad = t.js("[hFireLad(), hTownLad()]")
t.check("the hearth's card names both ladders: '%s' and '%s'" % tuple(lad), t.js("TOWN.sel") == '0p' and lad[0] == 'FIRE: GREAT FIRE 3/8' and lad[0] in got and any(s.endswith(lad[1]) for s in got), [t.js("TOWN.sel"), [s for s in got if 'FIRE' in s or 'TOWN' in s]])
t.check("and no 'TOWN LEVEL', no roman numerals", not any('TOWN LEVEL' in s for s in got) and roman(got) == [], [s for s in got if 'TOWN LEVEL' in s] + roman(got))
t.shot('hearth_names_hearth.png')
t.key('Escape'); t.step(2)

# QUESTS: THE FIRE (now and next, n/8, have/need on every line), and the town's step under it
t.js("Object.assign(HS.stock, { wood: 10, stone: 20, iron: 90, ember: 20 }); hDirty()")
t.key('KeyJ'); t.step(2); got = t.js(TEXTS)
t.check("QUESTS: 'THE FIRE', now 'great fire 3/8', 'NEXT, 4/8: BEACON'", 'THE FIRE' in got and 'now great fire 3/8' in got and 'NEXT, 4/8: BEACON' in got, [s for s in got if 'FIRE' in s or '/8' in s][:10])
need = [s for s in got if re.match(r'^(wood|stone|iron|ember) \d+/\d+', s)]
t.check('its needs: have/need for each thing the beacon wants, and where the short ones come from', any(s.startswith('wood 10/60: ') for s in need) and any(s.startswith('stone 20/100: ') for s in need) and 'iron 30/30' in need and 'ember 8/8' in need, need)
t.check("the town's step is named TOWN: ... n/5 in QUESTS too, and no roman numerals anywhere on it", any(re.search(r'TOWN: [A-Z ]+ \d/5', s) for s in got) and not any('TOWN LEVEL' in s or 'TIER' in s for s in got) and roman(got) == [], [[s for s in got if 'TOWN' in s], [s for s in got if 'TIER' in s] + roman(got)])
# (a greyed button takes no click, so it has no name among what does: where it is drawn is found as it is drawn)
rb = t.js("""(() => { const keep = hBtn; let at = null; window.hBtn = function (c, x, y, w, h, label, fn, o) { if (o && o.tag === 'btn:raise fire') at = [x + w / 2, y + h / 2, !!o.off]; return keep.apply(this, arguments); };
  try { render(1); } finally { window.hBtn = keep; } if (!at) return null; const r = cv.getBoundingClientRect(), k = r.width / cv.width; return [Math.round(r.left + at[0] * VS.ui * k), Math.round(r.top + at[1] * VS.ui * k), at[2]]; })()""")
tip = None
if rb:
    t.pg.mouse.move(rb[0], rb[1]); t.js("render(1); render(1)"); tip = t.js("TOWN.tip && TOWN.tip.map(l => String(l[0]))")
t.check("the greyed RAISE says have/need for every thing, not only that it is greyed", bool(rb) and rb[2] and bool(tip) and tip[0] == 'FIRE: BEACON 4/8' and any(s.startswith('wood 10/60') for s in tip) and any(s.startswith('stone 20/100') for s in tip) and 'iron 30/30' in tip and 'ember 8/8' in tip, tip)
t.shot('hearth_names_quests.png')
t.pg.mouse.move(5, 700); t.key('Escape'); t.step(2)

# the upgrades: columns named by the step of the town that opens them
t.key('KeyU'); t.step(2); got = t.js(TEXTS)
heads = t.js("HTIER.slice(2).map(T => T.n)")
t.check('UPGRADES: its columns are named ' + ', '.join(heads[:3]) + ', with no roman numerals', all(h in got for h in heads[:3]) and roman(got) == [], [[h for h in heads if h not in got], roman(got)])
t.key('Escape'); t.step(2)

# the town's next step: a gate ticked only where it stands, and the keep with what it waits for
n = t.js("""(() => { const q = HTIER[3].need, of = k => hTierNeedOf(q.find(x => x[0] === k)); HS.gate.e.lv = 1; HS.gate.e.hp = 0; HS.gate.e.down = 1; HS.gate.w.lv = 0;
  const broken = of('walls'); HS.gate.e.down = 0; HS.gate.e.hp = HGATE[1].hp; const up = of('walls'); HS.gate.e.lv = 0; HS.gate.e.down = 0; const none = of('walls');
  delete HS.lots[HKEEP]; hDirty(); const keep = of('keep'); HS.fire = 2; hDirty(); const keep2 = of('keep'); HS.fire = 3; hDirty();
  return { broken: [broken.ok, broken.s, broken.have, broken.of], up: [up.ok, up.s], none: [none.ok, none.s], keep: [keep.s, keep.have, keep.of], keep2: keep2.s }; })()""")
t.check("a broken gate is not ticked, and the line says why: '%s'" % n['broken'][1], n['broken'][0] is False and n['broken'][1] == 'a palisade and gate standing (the east gate is broken)' and n['broken'][2:] == [0, 1], n)
t.check('a gate standing is ticked; none at all is not', n['up'][0] is True and n['none'][0] is False, n)
t.check("the keep, as a need: '%s', with have/need" % n['keep'][0], n['keep'][0] == 'a longhouse raised to a great hall' and n['keep'][1:] == [0, 2], n)
t.check("and before the fire it waits for: '%s'" % n['keep2'], n['keep2'] == 'a longhouse raised to a great hall (first the fire at a great fire (fire 3/8))', n)

# ---------------- from the brief's table: two claims on one place; a dead soldier's name; husks and outlaws ----------------
r = t.js("""(() => { const C = HC, rv = HS.rivals.find(r => C.sites[r.site]); if (!rv) return null; const R0 = C.regs[C.sites[rv.site].reg];
  const near = C.sites.filter(s => { const R = C.regs[s.reg]; return s.kind !== 'hold' && s.kind !== 'grove' && !R.home && Math.abs(R.i - R0.i) <= 1 && Math.abs(R.j - R0.j) <= 1; }); if (!near.length) return null;
  const s = near[0]; for (const q of near) { if (HSITE.live[q.id]) hSiteDespawn(q); if (q !== s) hLandOf(q).own = 1; } HS.missions = [];
  hSiteCleared(s, null); const L = hLandOf(s); L.c = .01; G.days = Math.max(worldDays(), 30); const held = hSiteHeld(s).length;
  for (let i = 0; i < 30; i++) hRivalClears(rv); const mine = L.c;
  HS.told.clr = []; for (let i = 0; i < 30 && L.c === .01; i++) hRivalClears(rv); const theirs = L.c;
  for (const q of near) if (q !== s) delete hLandOf(q).own; return { held, mine, theirs, n: near.length }; })()""")
t.check('a place you cleared, lived in again, is never claimed by a rival in the news (and one you did not clear can be)', bool(r) and r['held'] > 0 and r['mine'] == 0.01 and r['theirs'] != 0.01, r)
r = t.js("""(() => { const dead = ['Gwil', 'Aldous', 'Hesper', 'Brannoc', 'Dara', 'Rurik']; for (const n of dead) HS.fallen.push([n, 'blade', hTownDay(), 'on the road']);
  const before = HS.folk.length; for (let i = 0; i < 12; i++) hFolkCome(); const got = HS.folk.slice(before).map(f => f.n); return { got, clash: got.filter(n => dead.includes(n)) }; })()""")
t.check('a villager never comes in under the name of one of the recent dead (Gwil)', r['clash'] == [] and len(r['got']) > 0, r)
r = t.js("[hBestKey({ rcls: 'spear', site: -1, name: 'outlaw spearman' }), hFoeName({ rcls: 'spear', site: -1, name: 'outlaw spearman' })]")
t.check("an outlaw is written up as an outlaw, not a husk: " + str(r), r[0] == 'outlaw' and r[1].startswith('outlaw'), r)
t.done()
