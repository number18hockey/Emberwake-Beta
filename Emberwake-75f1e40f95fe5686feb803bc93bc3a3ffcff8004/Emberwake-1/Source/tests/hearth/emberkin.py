"""The emberkin's tree. What the fire's kin can become it learns from the beasts of the country: four lines (the wolves, the
boars, the bears, the hawks) of three steps each, and one thing at the crown. A step wants the one before it, ember, and
something of that beast the fire has seen: one met in the wild (a den cleared; a hawk over a spring), one kept, one that knows
its trick. Each step does to every emberkin what it says; what is learned and seen is kept with the town, an older town
loses nothing, and the page of it (THE FORGE, EMBERKIN) is a tree to read and to press.

    python3 tests/hearth/emberkin.py [rules] [deeds] [kept] [page]   (some of its parts; with none named, all of it)"""
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

want = [a for a in sys.argv[1:] if a in ('rules', 'deeds', 'kept', 'page')]
on = lambda part: not want or part in want
QUIET = "HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; HS.told.night1 = 2; window.hWayTick = () => {}; window.hSitesTick = () => {}; window.hWildTick = () => {}; window.hMoonDue = () => false; HU.cmd.inv = 1e9; 1"
# a town with nothing of beasts in it yet: no den quiet, nobody in the pens, the fire has seen nothing, ember to spare
BARE = "(() => { for (const s of HC.sites) if (s.kind === 'den' || s.kind === 'grove') { const L = HS.land[s.id]; if (L) { L.c = 0; L.y = 0; } } for (const u of HU.list) if (u.kin || u.b) u.gone = true; HS.beasts.length = 0; HS.kinSaw = { hound: 0, boar: 0, bear: 0, hawk: 0 }; HS.kinT = {}; HS.kin.length = 0; HS.stock.ember = 300; if (window.__home) { const c = HU.cmd; c.x = c.px = __home[0]; c.y = c.py = __home[1]; c.path = null; } return 1; })()"   # (and nobody left over from the part before: no emberkin or beast still about, the warden back where the town began)
BEAST = "(k, xp) => { const b = { id: ++HS.bid, n: 'T' + HS.bid, k, xp: xp || 0, hp: 1, role: 'pen', tr: 0, w: 0, kl: 0, u: null, aw: 0 }; HS.beasts.push(b); return b; }"
LINES = ['hound', 'boar', 'bear', 'hawk']
STEPS = {'hound': ['pace', 'chase', 'lame'], 'boar': ['hide', 'rush', 'tramp'], 'bear': ['bulk', 'sleep', 'roar'], 'hawk': ['eye', 'wing', 'blind']}

t = Town()
t.grow(); t.step(60); t.js(QUIET)
if not t.js("typeof HKINT !== 'undefined' && typeof hKinLearn === 'function'"):
    t.check('the fire has a tree for its kin (HKINT, hKinLearn)', False, 'there is none yet'); t.done(); sys.exit(1)
t.js("window.__beast = " + BEAST + "; window.__home = [HU.cmd.x, HU.cmd.y]; 1")
B = t.js("BALANCE_CONFIG.kin")

if on('rules'):
    t.js(BARE)
    T = t.js("HKINT.map(q => ({ id: q.id, ln: q.ln, st: q.st, n: q.n, ds: q.ds, d: q.d, c: hKinCost(q), need: q.need || null }))")
    by = {q['id']: q for q in T}
    ok = len(T) == 13 and all([q['id'] for q in T if q['ln'] == i and q['st'] == s + 1] == [STEPS[k][s]] for i, k in enumerate(LINES) for s in range(3)) and by.get('wild', {}).get('ln') == -1
    t.check('four lines of three steps (the wolves, the boars, the bears, the hawks) and one thing at the crown: thirteen things', ok, [(q['id'], q['ln'], q['st']) for q in T])
    t.check('each has a name of its own, a line for its card and a sentence for its tip', len(set(q['n'] for q in T)) == 13 and all(q['n'] == q['n'].upper() and 3 <= len(q['ds']) <= 26 and len(q['d']) > 20 for q in T), [(q['n'], q['ds']) for q in T])
    em = t.js("HCOST.indexOf('ember')")
    costs = [[by[STEPS[k][s]]['c'][em] for s in range(3)] for k in LINES]
    t.check('a step is paid in ember alone, and the same down every line: %s, the crown %s (BALANCE_CONFIG.kin)' % (B['step'], B['crown']), all(c == B['step'] for c in costs) and by['wild']['c'][em] == B['crown'] and all(sum(q['c']) == q['c'][em] for q in T) and B['step'][0] < B['step'][1] < B['step'][2] < B['crown'], costs)
    t.check('a step wants something of its own beast seen: one met in the wild, one kept, one that knows its trick', all(by[STEPS[k][s]]['need'] == [k, s + 1] for k in LINES for s in range(3)), [(q['id'], q['need']) for q in T])
    src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'game', '00-balance', '1-balance.js'), encoding='utf-8').read()   # (it has a few signs that are not ASCII: read as anything else, it fails)
    blk = src[src.index('\n  kin: {'):]; blk = blk[:blk.index('\n  },') + 1] if '\n  },' in blk else blk[:blk.rindex('\n  }')]
    bare = [l for l in blk.split('\n')[2:] if l.strip() and not l.strip().startswith('//') and '//' not in l and l.strip() not in ('}', '},')]
    t.check('every number of it in BALANCE_CONFIG has a line saying what it is', not bare, bare[:3])

    # nothing learned: an emberkin is what it was
    fire = t.js("HS.fire")
    base = t.js("(() => { hKindle(); for (let i = 0; i < 10; i++) tick(); const u = HS.kin[0].u; return { hp: u.maxhp, dm: r2(u.dm), spd: u.spd, torch: u.torch, arm: u.arm || 0, dodge: u.dodge || 0, cleave: u.cleave || 0, cap: hKinCap(), known: Object.keys(HS.kinT).length, k: u.look.k }; })()")
    t.check('with nothing learned an emberkin is what it was: its life and blow by the fire, quick, lit, and the fire keeps as many as it did', base == {'hp': 50 + 12 * fire, 'dm': round(1.5 + .16 * fire, 2), 'spd': 1.56, 'torch': 34, 'arm': 0, 'dodge': 0, 'cleave': 0, 'cap': 1 + fire // 2, 'known': 0, 'k': .86}, base)

    # the first step of the wolves: shut until the fire has seen one
    why0 = t.js("[hKinNodeWhy(hKinOf('pace')), hKinSaw('hound'), hKinLearn('pace'), hKinHas('pace'), hStockN('ember')]")
    t.check('WOLF\'S PACE cannot be learned before a wolf den is cleared: it says so, and a press takes no ember', 'wolf den' in why0[0] and why0[1] == 0 and why0[2] is False and why0[3] is False, why0)
    e0 = why0[4]
    den = t.js("(() => { const s = HC.sites.find(q => q.kind === 'den' && hDenKind(q) === 'wolf'); if (!s) return null; if (HSITE.live[s.id]) hSiteDespawn(s); hSiteCleared(s, null); return [s.id, hKinSaw('hound'), hKinNodeWhy(hKinOf('pace'))]; })()")
    t.check('a wolf den made quiet (the game\'s own way), and the fire has seen the wolves: the step is open', den is not None and den[1] == 1 and den[2] == '', den)
    poor = t.js("(() => { const e = HS.stock.ember; HS.stock.ember = %d; const r = [hKinNodeWhy(hKinOf('pace')), hKinLearn('pace'), hKinHas('pace')]; HS.stock.ember = e; return r; })()" % (B['step'][0] - 1))
    t.check('with one ember too few it says what is short, and nothing is learned', 'ember' in poor[0] and poor[1] is False and poor[2] is False, poor)
    got = t.js("(() => { const r = hKinLearn('pace'); for (let i = 0; i < 40; i++) tick(); const u = HS.kin[0].u; return { r, has: hKinHas('pace'), ember: hStockN('ember'), spd: r2(u.spd), said: TOWN.log.slice(0, 3).map(q => q.text), why: hKinNodeWhy(hKinOf('pace')) }; })()")
    t.check('learned: %d ember gone, it is known, the chronicle has a line of it, and the emberkin that burns already runs a fifth faster' % B['step'][0], got['r'] is True and got['has'] and got['ember'] == e0 - B['step'][0] and abs(got['spd'] - round(1.56 * B['pace'], 2)) < .011 and any('wol' in s.lower() for s in got['said']) and got['why'] != '', got)
    again = t.js("[hKinLearn('pace'), hStockN('ember')]")
    t.check('it cannot be paid for twice', again[0] is False and again[1] == e0 - B['step'][0], again)

    # the second and third: the step before, and one kept, and one that knows its trick
    w2 = t.js("[hKinNodeWhy(hKinOf('chase')), hKinNodeWhy(hKinOf('lame'))]")
    t.check('THE CHASE wants a hound kept, and HAMSTRING wants THE CHASE first: each says so', 'hound' in w2[0] and 'CHASE' in w2[1].upper(), w2)
    k2 = t.js("(() => { __beast('hound', 0); for (let i = 0; i < 70; i++) tick(); return [hKinSaw('hound'), hKinNodeWhy(hKinOf('chase')), hKinLearn('chase'), hKinNodeWhy(hKinOf('lame'))]; })()")
    t.check('a hound in the pens: the fire has seen one kept, THE CHASE is learned; HAMSTRING now wants a hound that hamstrings', k2[0] == 2 and k2[1] == '' and k2[2] is True and 'hamstring' in k2[3].lower(), k2)
    k3 = t.js("(() => { HS.beasts[0].xp = HBLV[3]; for (let i = 0; i < 70; i++) tick(); const a = [hKinSaw('hound'), hKinNodeWhy(hKinOf('lame'))]; HS.beasts.length = 0; for (let i = 0; i < 70; i++) tick(); return [...a, hKinSaw('hound'), hKinLearn('lame')]; })()")
    t.check('the hound grown to level 3: seen; and what was once seen stays seen when the hound is gone (HAMSTRING is learned after it)', k3 == [3, '', 3, True], k3)

    # the crown: the last of any two lines
    c0 = t.js("hKinNodeWhy(hKinOf('wild'))")
    t.js("(() => { hKinSee('boar', 3); for (const id of ['hide', 'rush']) hKinLearn(id); })()")
    c1 = t.js("[hKinNodeWhy(hKinOf('wild')), hKinLearn('tramp'), hKinNodeWhy(hKinOf('wild')), hKinCap()]")
    c2 = t.js("[hKinLearn('wild'), hKinCap(), hKinHas('wild')]")
    t.check('KIN OF THE WILD wants the last step of any two lines (one is not enough), and then the fire keeps one more alive', c0 != '' and c1[0] != '' and c1[1] is True and c1[2] == '' and c2 == [True, c1[3] + 1, True], [c0, c1, c2])
    low = t.js("(() => { hKinSee('bear', 3); const f = HS.fire; HS.fire = 1; const a = hKinNodeWhy(hKinOf('bulk')); HS.fire = f; HS.low = 1; const b = hKinNodeWhy(hKinOf('bulk')); HS.low = 0; return [a, b, hKinNodeWhy(hKinOf('bulk'))]; })()")
    t.check('no fire to learn at: a spark is too small, and a fire burning low learns nothing', low[0] != '' and low[1] != '' and low[2] == '', low)

# ---------------- what each step does: every one beside an emberkin that has not learned it ----------------
# (DEBUG: what the fire knows is set by hand here, and foes that stand still are put beside the warden. This is the
# game's own fighting on a stage, not a playtest.)
STAGE = """(() => {
  window.__kin = () => HS.kin[0] && HS.kin[0].u;
  window.__foe = (dx, dy, o) => { const c = HU.cmd; return hUnit(Object.assign({ team: 1, x: c.x + dx, y: c.y + dy, hp: 9999, maxhp: 9999, spd: 0, nerve: 60, name: 'a test foe' }, o)); };
  window.__clear = () => { for (const u of HU.list) if (u.team !== 0 || u.prey) u.gone = true; const c = HU.cmd; c.hurtBy = null; const u = __kin(); if (u) { u.x = u.px = c.x - 16; u.y = u.py = c.y + 6; u.tgt = null; u.cd = 0; u.st = 'idle'; u.stT = 0; u.charging = 0; u.hitMul = 0; u.hp = u.maxhp; u.path = null; u.flee = 0; u.mor = u.nerve; u.kx = u.ky = 0; u.mx = u.my = null; u.hunt = null; } HKIN.roarT = 0; HWD.danger = 0; HWD.hot = 0; tick(); };
  window.__know = ids => { HS.kinT = {}; for (const id of ids) HS.kinT[id] = 1; if (!HS.kin.length) { HS.stock.ember = 300; hKindle(); } for (let i = 0; i < 4; i++) tick(); __clear(); return __kin(); };
  // the same scene played twice: with nothing learned, then with 'ids' learned. f(u) -> what was seen
  window.__ab = (ids, f) => [[], ids].map(k => { const u = __know(k); const r = f(u); __clear(); return r; });
  for (const a of HS.army) if (a.u) a.u.gone = true; HS.army.length = 0; HS.beasts.length = 0; for (const u of HU.list) if (u.b) u.gone = true;
  for (const k in HS.lots) if (HS.lots[k].k === 'tower') delete HS.lots[k];
  // (open grass out past the town: nothing to walk round, nobody to join in, and an open way to the furthest foe that is to be struck, 110 to the east, also where the grass that is asked for ends before that)
  const m = hMid(), h = hTownHalf(); let at = null;
  for (const [ax, ay, sr] of [[200, 60, 260], [140, 40, 200], [90, 30, 160], [60, 30, 100]]) for (let dx = h + 200; dx < h + 1500 && !at; dx += 30) for (const sg of [1, -1]) for (let y = 110; y <= 320 && !at; y += 15) { const x = m + sg * dx; let ok = true; for (let a = -ax; a <= ax && ok; a += 10) for (let b = -ay; b <= ay && ok; b += 10) if (hKindAt(x + a, y + b) !== HK.grass) ok = false; if (ok && !hFree(x + 110, y, 6, 0) && hOpenLine(x - 16, y + 6, x + 110, y, 0) && !HC.sites.some(s => Math.hypot(s.x - x, s.y - y) < s.r + sr)) at = [x, y]; }
  if (!at) return 0; const c = HU.cmd; c.x = c.px = at[0]; c.y = c.py = at[1]; c.path = null; G.clock = .4; return 1; })()"""
if on('deeds'):
    t.js(BARE); t.check('open grass out past the town, for a stage', t.js(STAGE) == 1); t.step(5)
    nums = t.js("__ab(['pace', 'hide', 'tramp', 'bulk', 'eye', 'wing'], u => ({ hp: u.maxhp, spd: r2(u.spd), torch: u.torch, see: u.kSee, arm: u.arm, dodge: u.dodge, cleave: u.cleave, k: u.look.k }))")
    lv = t.js("HS.fire"); h0 = 50 + 12 * lv
    t.check('in numbers: a fifth faster, a fifth of a blow turned, two at a blow, a third more life and bigger, half again the light and the sight, one blow in five through it',
            nums[0] == {'hp': h0, 'spd': 1.56, 'torch': 34, 'see': 130, 'arm': 0, 'dodge': 0, 'cleave': 0, 'k': .86} and nums[1]['hp'] == round(h0 * B['bulk']) and nums[1]['spd'] == round(1.56 * B['pace'], 2) and nums[1]['torch'] == round(34 * B['eye']) and nums[1]['see'] == round(130 * B['eye']) and nums[1]['arm'] == B['hide'] and nums[1]['dodge'] == B['wing'] and nums[1]['cleave'] == B['tramp'] and nums[1]['k'] > .9, nums)

    r = t.js("__ab(['pace', 'chase'], u => { const A = __foe(64, 0), R = __foe(44, 6, { flee: 1e7 }); let n = 0; for (; n < 40 && !u.tgt; n++) tick(); return u.tgt === R ? 'the runner' : u.tgt === A ? 'the one who stands' : 'nobody'; })")
    t.check('THE CHASE: of one who stands and one who runs, it goes for the runner (unlearned: for the one who stands)', r == ['the one who stands', 'the runner'], r)
    r = t.js("__ab(['pace', 'chase'], u => { const R = __foe(40, 0, { flee: 1e7 }); let top = 0, hp = R.hp; for (let n = 0; n < 420; n++) { tick(); R.flee = 1e7; top = Math.max(top, hp - R.hp); hp = R.hp; } return r2(top); })")
    t.check('THE CHASE: its blow on one who runs lands half again as hard (%s times)' % B['chase'], r[0] > 0 and abs(r[1] / r[0] - B['chase']) < .12, r)
    # (a stag with open country before it gets clean away from a hunt as often as not, a hound's too: so whether the
    # emberkin goes after it is asked of a whole one, and what becomes of one it catches of one that is lame already)
    r = t.js("__ab(['pace', 'chase'], u => { const S = hBeastUnit('stag', HU.cmd.x + 70, HU.cmd.y + 4, 1, { calm: 1, brain: hPreyBrain, onDie: hWildDie }); let ran = 0; for (let n = 0; n < 240 && hAlive(S); n++) { tick(); if (u.hunt === S) ran = 1; } return ran; })")
    t.check('THE CHASE: with nobody to fight it goes after game near you, as a hound at heel does (unlearned: it lets the stag be)', r == [0, 1], r)
    r = t.js("__ab(['pace', 'chase'], u => { const f0 = HS.stock.food + HS.pack.food, S = hBeastUnit('stag', HU.cmd.x + 70, HU.cmd.y + 4, 1, { calm: 1, brain: hPreyBrain, onDie: hWildDie }); let n = 0; for (; n < 1500 && hAlive(S); n++) { S.lame = HU.t + 600; tick(); } const meat = S.meat | 0; if (!hAlive(S)) hCarcTake(S); return [!hAlive(S), HS.stock.food + HS.pack.food - f0 > 0, n, meat]; })")
    # (the meat of a kill made with the warden by lies on it until it is taken: 68-wildlife.js. It is taken, and counted;
    # one pulled down far from the warden goes to the store by itself, as it always did)
    t.check('...and one that cannot get away it pulls down, and that is meat (unlearned: the lame stag lives)', r[0][:2] == [False, False] and r[1][:2] == [True, True], r)

    HIT = "u => { const F = __foe(30, 0); let n = 0; for (; n < 300 && F.hp >= 9999; n++) tick(); return [F.hp < 9999, F.lame > HU.t ? Math.round(F.lame - HU.t) : 0, Math.round(F.cd)]; }"
    r = t.js("__ab(['pace', 'chase', 'lame'], %s)" % HIT)
    t.check('HAMSTRING: what it strikes cannot run for %d ticks (unlearned: it can)' % B['lame'], r[0][0] and r[0][1] == 0 and r[1][0] and abs(r[1][1] - B['lame']) <= 2, r)
    r = t.js("__ab(['eye', 'wing', 'blind'], %s)" % HIT)
    t.check('BLIND: what it strikes cannot strike for %d ticks (unlearned: it can)' % B['blind'], r[0][0] and r[0][2] < 30 and r[1][0] and abs(r[1][2] - B['blind']) <= 2, r)

    r = t.js("__ab(['hide'], u => { const F = __foe(30, 0, { brain: () => {} }); u.maxhp = u.hp = 5000; let hp = u.hp; for (let i = 0; i < 200; i++) hHit(F, u, 10, {}); return Math.round(hp - u.hp); })")
    t.check('BOAR\'S HIDE: of 200 blows of 10, a fifth less gets through', r[0] > 0 and abs(r[1] / r[0] - (1 - B['hide'])) < .03, r)
    r = t.js("__ab(['hide', 'rush'], u => { const F = __foe(110, 0); let ch = 0, stun = 0, top = 0, hp = F.hp; for (let n = 0; n < 200 && F.hp >= 9999; n++) { tick(); ch = Math.max(ch, u.charging | 0); if (F.st === 'stun') stun = 1; } top = r2(hp - F.hp); for (let n = 0; n < 6; n++) { tick(); if (F.st === 'stun') stun = 1; } return [ch, stun, top]; })")
    t.check('THE RUSH: from a run-up it charges, and that first blow lands half again as hard and staggers (unlearned: an ordinary blow)', r[0][0] == 0 and r[0][1] == 0 and r[1][0] == 1 and r[1][1] == 1 and r[0][2] > 0 and abs(r[1][2] / r[0][2] - 1.5) < .12, r)
    r = t.js("__ab(['hide', 'rush', 'tramp'], u => { const F = __foe(30, -4), G2 = __foe(30, 4); let both = 0, a = F.hp, b = G2.hp; for (let n = 0; n < 400; n++) { tick(); if (F.hp < a && G2.hp < b) both++; a = F.hp; b = G2.hp; } return both; })")
    t.check('TRAMPLE: one blow goes through two who stand together (unlearned: never both at once)', r[0] == 0 and r[1] >= 1, r)

    r = t.js("__ab(['bulk', 'sleep'], u => { const k = HS.kin[0], F = __foe(30, 0, { brain: () => {} }), day = hTownDay(); hHit(F, u, 1e6, {}); for (let i = 0; i < 80; i++) tick(); const a = [HS.kin.length, HS.kin[0] ? HS.kin[0].zz === day : null, !!(HS.kin[0] && HS.kin[0].u), JSON.parse(JSON.stringify(hearthSave())).kin.length]; HS.day++; for (let i = 0; i < 40; i++) tick(); const v = HS.kin[0] && HS.kin[0].u; return [...a, HS.kin.length, HS.kin[0] ? HS.kin[0].zz : null, v ? r2(v.hp / v.maxhp) : null, HS.kin[0] ? HS.kin[0].n === k.n : null]; })")
    t.check('WINTER SLEEP: put out, it lies in the coals (kept, and its place by the fire with it), and at the next dawn the same one steps out with half its life', r[1][:6] == [1, True, False, 1, 1, 0] and B['sleep'] <= r[1][6] <= B['sleep'] + .08 and r[1][7] is True, r[1])
    t.check('unlearned, an emberkin put out is gone', r[0][0] == 0 and r[0][4] == 0, r[0])
    # (the second foe stands 34 from the first: the roar comes from within `near` (56) of the mark and reaches `r` (100), so wherever
    #  the emberkin comes at its mark from, the other one is within reach. At 58 apart, as it was, one coming from the far side roared
    #  111 away from the second foe, who then, rightly, kept its heart: one run in some dozens)
    r = t.js("__ab(['bulk', 'sleep', 'roar'], u => { const F = __foe(30, 0), F2 = __foe(58, 20); let n = 0, m = [F.mor, F2.mor], pop = 0, t0 = 0, again = 0; for (; n < 300 && !t0; n++) { m = [F.mor, F2.mor]; tick(); if (HKIN.roarT > HU.t) t0 = HKIN.roarT; } const d = [Math.round(m[0] - F.mor), Math.round(m[1] - F2.mor)]; pop = TOWN.pops.some(p => p.text === 'ROAR') ? 1 : 0; for (let i = 0; i < 300; i++) { tick(); if (HKIN.roarT !== t0) again = 1; } return [t0 ? 1 : 0, d, pop, again]; })")
    t.check('ROAR: closing with a foe one of them roars, the heart goes out of the foes near (%d), and no second roar comes for a while (unlearned: none)' % B['roar']['mor'], r[0][0] == 0 and r[1][0] == 1 and r[1][1][0] >= B['roar']['mor'] - 1 and r[1][1][1] >= B['roar']['mor'] - 1 and r[1][2] == 1 and r[1][3] == 0, r)

    r = t.js("__ab(['eye'], u => { const F = __foe(165, 0); let got = 0; for (let n = 0; n < 60; n++) { tick(); if (u.tgt === F) got = 1; } return got; })")
    t.check('HAWK\'S EYE: it sees a foe 165 away from you and goes for it (unlearned: it does not see it)', r == [0, 1], r)
    r = t.js("__ab(['eye', 'wing'], u => { const F = __foe(30, 0, { brain: () => {} }); u.maxhp = u.hp = 5000; let miss = 0; for (let i = 0; i < 1000; i++) { const hp = u.hp; u.st = 'idle'; hHit(F, u, 1, {}); if (u.hp === hp) miss++; } return miss; })")
    t.check('ON THE WING: of 1000 blows about a fifth pass through it (unlearned: none)', r[0] == 0 and 1000 * B['wing'] * .75 < r[1] < 1000 * B['wing'] * 1.25, r)

    r = t.js("""__ab(['lame', 'tramp', 'wild'], u => { const b = __beast('hound', 0); b.role = 'heel'; for (let i = 0; i < 40; i++) tick(); const v = b.u; if (!v) return 'no beast'; v.x = v.px = u.x + 20; v.y = v.py = u.y; v.hurtT = -1e6; v.hp = 1; let hp = v.hp, d = Math.round(hDist(v, u)); for (let i = 0; i < 300; i++) tick(); const g = Math.round(v.hp - hp), cap = hKinCap(); HS.beasts.length = 0; v.gone = true; return [g, cap, d]; })""")
    t.check('KIN OF THE WILD: a beast of yours beside an emberkin mends as in its pen (%d a time, not 1), and the fire keeps one more' % B['wild']['mend'], isinstance(r[0], list) and r[0][0] > 0 and abs(r[1][0] / r[0][0] - B['wild']['mend']) < .35 and r[1][1] == r[0][1] + B['wild']['cap'], r)

    r = t.js("(() => { const f = ids => { const u = __know(ids); return [hKinForm(), u.look.S === SK[HKSK + hKinForm()]]; }; return [f([]), f(['pace']), f(['pace', 'hide']), f(['pace', 'chase', 'hide']), f(['bulk']), f(['eye']), new Set([0, 1, 2, 3, 4].map(i => SK[HKSK + i])).size]; })()")
    t.check('an emberkin takes after the beast the fire knows best (among equals, the one it learned of last): five faces', r == [[0, True], [1, True], [2, True], [1, True], [3, True], [4, True], 5], r)
    r = t.js("(() => { const old = __kin(); if (old) old.gone = true; HS.kin.length = 0; const u = __know([]), k = HS.kin[0], F = __foe(30, 0, { hp: 4, maxhp: 4 }); let n = 0; for (; n < 300 && hAlive(F); n++) tick(); return [!hAlive(F), k.kl, k.d === hTownDay(), { n, same: u === k.u, d: u ? Math.round(hDist(u, F)) : -1, st: u && u.st, hp: u && [u.hp, u.maxhp], foe: [F.hp, Math.round(hDist(HU.cmd, F))], danger: HWD.danger, raid: hRaidOn() ? 1 : 0, kin: HS.kin.length }]; })()")
    t.check('each keeps count of what it has put down, and the day it was woken', r[:3] == [True, 1, True], r)

    # the hawk: seen where one circles over a spring
    t.js("__know([])"); t.js("HS.kinSaw = hKinSawBlank(); 1")
    g = t.js("(() => { const s = HC.sites.filter(q => q.kind === 'grove').sort((a, b) => Math.hypot(a.x - HU.cmd.x, a.y - HU.cmd.y) - Math.hypot(b.x - HU.cmd.x, b.y - HU.cmd.y))[0]; if (!s) return null; const L = HS.land[s.id]; if (L) L.y = 0; const a = hKinSaw('hawk'), c = HU.cmd, sp = hSiteParts(s).spot; c.x = c.px = sp[0] - 30; c.y = c.py = sp[1] + 30; c.path = null; for (let i = 0; i < 130; i++) tick(); return [a, hKinSaw('hawk'), hKinNodeWhy(hKinOf('eye')), TOWN.log.slice(0, 4).map(e => e.text).filter(x => /hawk/i.test(x))]; })()")
    t.check('at a spring where a hawk circles, the fire has seen the hawks: HAWK\'S EYE is open, and the chronicle says so once', g is not None and g[0] == 0 and g[1] == 1 and g[2] == '' and len(g[3]) == 1 and "HAWK'S EYE" in g[3][0], g)

# ---------------- kept with the town; an older town; a friend's page ----------------
LOAD = "d => { hearthLoad(d); hearthBegin(false); for (let i = 0; i < 70; i++) tick(); }"
if on('kept'):
    t.js(BARE); t.js(QUIET)
    k = t.js("""(() => { window.__load = %s; HS.kinSaw = { hound: 3, boar: 1, bear: 2, hawk: 0 }; for (const id of ['hide', 'pace', 'chase', 'bulk']) hKinLearn(id);
      hKindle(); hKindle(); for (let i = 0; i < 10; i++) tick(); HS.kin[0].kl = 7; HS.kin[0].d = 3; HS.kin[1].zz = hTownDay(); if (HS.kin[1].u) HS.kin[1].u.gone = true; HS.kin[1].u = null;
      const q = () => ({ t: Object.keys(HS.kinT), saw: HS.kinSaw, kin: HS.kin.map(k => [k.n, k.d, k.kl, k.zz ? 1 : 0, !!k.u]) }), a = q(), d = JSON.parse(JSON.stringify(hearthSave())); window.__d = d; __load(d); const b = q(), u = HS.kin[0].u;
      return { a, b, key: [Array.isArray(d.kinT), Array.isArray(d.kinSaw)], spd: u ? r2(u.spd) : 0, hp: u ? u.maxhp : 0, oops: OOPS.n }; })()""" % LOAD)
    t.check('written down and read back: what the fire has learned (in the order it learned it), what it has seen, and each emberkin with its day, its count, and its sleep',
            k['a'] == k['b'] and k['a']['t'] == ['hide', 'pace', 'chase', 'bulk'] and k['a']['kin'][0][1:] == [3, 7, 0, True] and k['a']['kin'][1][3:] == [1, False] and k['key'] == [True, True] and k['oops'] == 0, k)
    t.check('and the emberkin that step out of the fire again are what the fire had learned: quicker, and broader', k['spd'] == round(1.56 * B['pace'], 2) and k['hp'] == round((50 + 12 * t.js('HS.fire')) * B['bulk']), [k['spd'], k['hp']])
    w = t.js("(() => { HS.day++; for (let i = 0; i < 40; i++) tick(); const k = HS.kin[1]; return [k.zz, !!k.u]; })()")
    t.check('the one asleep in the coals when the town was put down wakes at the next dawn all the same', w == [0, True], w)

    # a town from before the tree: no word of it in what was kept
    o = t.js("""(() => { const d = JSON.parse(JSON.stringify(__d)); delete d.kinT; delete d.kinSaw; d.kin = d.kin.map(q => q.slice(0, 2));
      d.beasts = [['Rook', 'hound', HBLV[3], 1, 'pen', 0, 0, 0], ['Snout', 'boar', 0, 1, 'pen', 0, 0, 0]]; hearthLoad(d); hearthBegin(false);
      const den = HC.sites.find(q => q.kind === 'den' && hDenKind(q) === 'bear'); if (den) hLandOf(den).c = Math.max(.01, worldDays());
      const a = [Object.keys(HS.kinT).length, JSON.stringify(HS.kinSaw), HS.beasts.map(b => b.k).join()], n0 = TOWN.log.filter(e => /The fire has watched/.test(e.text)).length; HS.stock.ember = 60; for (let i = 0; i < 130; i++) tick();
      return { a, saw: HS.kinSaw, den: !!den, said: TOWN.log.filter(e => /The fire has watched/.test(e.text)).length - n0, why: hKinNodeWhy(hKinOf('pace')), learn: hKinLearn('pace'), kin: HS.kin.map(k => [k.d, k.kl, k.zz]), oops: OOPS.n }; })()""")
    t.check('an older town (nothing of the tree in what was kept) opens with nothing learned and nothing lost', o['a'][0] == 0 and o['a'][2] == 'hound,boar' and o['kin'] and all(q == [0, 0, 0] for q in o['kin']) and o['oops'] == 0, o)
    t.check('and at its first look the fire sees what there is to see (a hound that hamstrings, a boar kept, a bear den lying quiet) without a word in the chronicle: WOLF\'S PACE can be learned at once',
            o['saw']['hound'] == 3 and o['saw']['boar'] == 2 and (o['saw']['bear'] == 1 or not o['den']) and o['saw']['hawk'] == 0 and o['said'] == 0 and o['why'] == '' and o['learn'] is True, o)

# ---------------- the page of it: THE FORGE, EMBERKIN ----------------
DESK = [(1280, 720), (1120, 630), (1024, 560), (900, 520), (800, 600), (728, 959), (640, 900)]   # (a desk's window, down to the narrow and the short ones)
PHONES = [(844, 390), (667, 375), (390, 844), (360, 640), (320, 568)]
if on('page'):
    t.js(BARE); t.js(QUIET); t.resize(1280, 720)
    if not t.js("typeof hLedKin === 'function'"):
        t.check('THE FORGE has a page for the fire\'s kin (hLedKin)', False, 'there is none yet'); t.done(); sys.exit(1)
    secs = "(() => { const T = hLedTabs().find(q => q.id === 'forge'), L = T.secs; return L ? L.filter(s => !s[3] || s[3]()).map(s => s[0] + ':' + s[1]) : null; })()"
    a = t.js("(() => { const f = HS.fire; HS.fire = 1; const r = %s; HS.fire = f; return r; })()" % secs); b = t.js(secs)
    t.check('from a campfire on THE FORGE has two parts, ARMS and EMBERKIN (a spark\'s forge has the one page it had)', (a is None or not any(s.startswith('kin:') for s in a)) and b == ['arms:ARMS', 'kin:EMBERKIN'], [a, b])
    t.js("HS.kinSaw.hound = 1; hLedger('forge', 'kin'); 1"); t.look()
    tg = [q[0] for q in t.tags()]; P = t.js("HKINPG")
    t.check('the page: thirteen cards in four lines and a crown, WAKE, and only what can be learned now takes a press (WOLF\'S PACE, with a wolf den cleared)',
            P and len(P['cards']) == 13 and 'btn:kin wake' in tg and [q for q in tg if q.startswith('btn:kin ') and q != 'btn:kin wake'] == ['btn:kin pace'], [sorted(q for q in tg if q.startswith('btn:kin')), P and len(P['cards'])])
    ok = t.press('kin pace'); t.step(2)
    t.check('a press on its card learns it, there and then', ok and t.js("hKinHas('pace')") and 'btn:kin pace' not in [q[0] for q in t.tags()], [ok, t.js("Object.keys(HS.kinT)")])
    n0 = t.js("HS.kin.length"); ok = t.press('kin wake'); t.step(2)
    t.check('WAKE wakes one, for its ember', ok and t.js("HS.kin.length") == n0 + 1, [ok, n0, t.js("HS.kin.length")])
    t.js("UI.open = null; TOWN.sel = '0p'; 1"); t.look(); tg = [q[0] for q in t.tags()]; n1 = t.js("HS.kin.length")
    ok = t.press('EMBERKIN'); t.step(2)
    t.check('the hearth\'s card no longer wakes one at a press: its EMBERKIN opens the page of them', ok and t.js("UI.open === 'town' && HLED.tab === 'forge' && HLED.sec.forge === 'kin'") and t.js("HS.kin.length") == n1, [ok, tg, t.js("[UI.open, HLED.tab, HLED.sec.forge, HS.kin.length]")])
    # every size: all of it on the page, nothing on anything else, every card tall enough for its three lines
    GEO = """(() => { const P = HKINPG, [px, py, pw, ph] = P.page, C = Object.entries(P.cards), out = [], over = [];
      for (const [id, [x, y, w, h]] of C) { if (x < px - .5 || y < py - .5 || x + w > px + pw + .5 || y + h > py + ph + .5) out.push(id); }
      for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++) { const [a, b] = [C[i][1], C[j][1]]; if (a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3]) over.push(C[i][0] + '/' + C[j][0]); }
      const rows = [1, 2, 3].map(st => HKINT.filter(q => q.ln >= 0 && q.st === st).map(q => P.cards[q.id][1])), level = rows.every(r => new Set(r).size === 1), down = rows[0][0] < rows[1][0] && rows[1][0] < rows[2][0] && rows[2][0] < P.cards.wild[1];
      const need = ph >= 188 ? 30 : 21;   // (three lines to a card; on the shortest page, two: its name and its foot)
      return { n: C.length, out, over, level, down, low: C.filter(q => q[1][3] < need).map(q => q[0]), thin: C.filter(q => q[1][2] < 60).map(q => q[0]), page: [pw, ph] }; })()"""
    def sizes(T, L, what):
        for (w_, h_) in L:
            T.resize(w_, h_); T.js("UI.open = null; TOWN.sel = null; hLedger('forge', 'kin'); 1"); T.look()
            g = T.js(GEO)
            t.check('%s %dx%d: all thirteen cards on the page, none on another, the steps of a line one under the other and the crown below, each card with room for its lines' % (what, w_, h_),
                    g['n'] == 13 and not g['out'] and not g['over'] and g['level'] and g['down'] and not g['low'] and not g['thin'], g)
            T.shot('hearth_kin_%s_%dx%d.png' % (what, w_, h_))
            # (short of ember the price is followed by what you have of it: that too stands clear of WAKE, and the count clear of the price)
            e = T.js("(() => { const e = HS.stock.ember; HS.stock.ember = 0; return e; })()"); T.look(); q = T.js("({ wake: HKINPG.wake, price: HKINPG.price, count: HKINPG.count })"); T.js("HS.stock.ember = %d; 1" % e)
            t.check('%s %dx%d: with no ember, the price and your own count of it stand clear of WAKE, and how many burn clear of the price' % (what, w_, h_),
                    bool(q['wake'] and q['price'] and q['count']) and q['price'][0] + q['price'][1] <= q['wake'][0] and q['count'][0] + q['count'][1] <= q['price'][0] and q['count'][0] >= T.js('HKINPG.page[0]'), q)
    sizes(t, DESK, 'desk')
    t.resize(1280, 720); t.js("UI.open = null; 1")
    t.b.close(); t.pw.stop()
    p = Town(size=PHONES[0], phone=True); p.grow(); p.step(30); p.js(QUIET); p.js("HS.stock.ember = 300; HS.kinSaw = { hound: 3, boar: 2, bear: 1, hawk: 0 }; for (const id of ['pace', 'chase', 'hide']) HS.kinT[id] = 1; hKindle(); hKindle(); 1"); p.step(10)
    sizes(p, PHONES, 'phone')
    t.errs += p.errs; t.b, t.pw = p.b, p.pw
t.done()
if on('kept'):
    # a friend's page: the tree is told like the rest of the town, and a friend learns from it as anyone in the town may
    from wire import Wire
    w = Wire(); h, g = w.host, w.guest
    h.evaluate("(() => { HS.stock.ember = 200; HS.kinSaw = { hound: 3, boar: 0, bear: 0, hawk: 0 }; return hKinLearn('pace'); })()"); w.run(90)
    r = g.evaluate("[Object.keys(HS.kinT), HS.kinSaw.hound, hKinHas('pace'), hKinNodeWhy(hKinOf('chase'))]")
    w.check('what the host\'s fire has learned and seen is told to a friend: the page of it reads the same there', r == [['pace'], 3, True, ''], r)
    r = g.evaluate("(() => { const a = hKinLearn('chase'); return [a, hKinHas('chase')]; })()"); w.run(60)
    r2_ = [h.evaluate("hKinHas('chase')"), g.evaluate("hKinHas('chase')")]
    w.check('a friend\'s press learns it for the town: asked of the town, done there, and told back to them (nothing is one member\'s alone to decide)', r == [True, False] and r2_ == [True, True], [r, r2_])
    r = g.evaluate("(() => { const n = HS.kin.length; hKindle(); return n; })()"); w.run(90)
    r3 = [h.evaluate("HS.kin.length"), g.evaluate("HS.kin.length")]
    w.check('a friend can still wake an emberkin at the host\'s fire', r3[0] == r + 1 and r3[1] == r + 1, [r, r3])
    w.done()
