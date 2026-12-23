# THE SATCHEL: a use for every find (brief 9.11), in a game with no spells, runes or brews (28-witch.js HSPELL_ON). A
# scripted run of five days: the finds given the way the game gives them
# (beasts of the dark killed by you, a node's loads taken, dens searched, old places made quiet, wild places done, rifts
# sealed, a stockade's vault broken open), with chance a seeded one, and the town growing as a good run's does (the
# CAMPFIRE on day 1; the GREAT FIRE on day 2, with a kennel and a bloomery; the BEACON on day 3; a blacksmith's forge on
# day 4). Then:
# - the finds that went only into spells, runes and brews (grave ash, cult sigils, a hag's eye, black cinder, golem
#   marrow) are found no more, nor listed in FINDS; the grimoire's studies, which gave only essence, are not made; and
#   FORGE & MAGIC has no part of magic in it (88-satchel.js hReagDead);
# - the line said as each kind first went into the satchel says what it goes into and where that is made ('It goes into
#   fang collars: THE TOWN, FINDS (T).'), never FORGE & MAGIC;
# - on day 7 (the town with planks by then, and the satchel with what a week's wandering adds: two more runestone
#   shards and a second bone charm, which the wards and the charms ask for) each one has a use that can be made, and
#   its row's tip in THE TOWN, FINDS names it and says no more (kept plain: 16-hearth/63-calm.js);
# - every kind that dropped before day 6 goes into something made before day 8, made as a player makes it, with clicks:
#   a rare work's MAKE in FINDS, or a lost blueprint's USE (BUILD); no find is burned by a spell;
# - what the four new rare works do, and the lines that say it: the kennel's beasts bite harder in fang collars, the
#   builders keep three-quarter pace after dark in fur cloaks (and the night's lines say so), a salve mends more, and the
#   soldiers strike harder with blacksteel heads.
import os, sys, re, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

# (a frame drawn once more as it stands: every line written on it, where, in what colour, and whether in a tip; and every
# line the feed is told)
HOOK = r"""(() => { if (window.FRAME) return 1; const rec = []; let on = 0, tip = 0;
  for (const f of ['textS', 'drawText']) { const k = window[f]; window[f] = function (c, s, x, y, col) { if (on) rec.push([String(s), Math.round(x), Math.round(y), tip, String(col || '')]); return k.apply(this, arguments); }; }
  const k0 = window.hTipDraw; window.hTipDraw = function () { tip = 1; try { return k0.apply(this, arguments); } finally { tip = 0; } };
  window.FRAME = () => { render(1); rec.length = 0; on = 1; try { render(1); } finally { on = 0; } return { page: rec.filter(r => !r[3]), tip: rec.filter(r => r[3]).map(r => r[0]) }; };
  window.PAGE = (x, y) => { const r = cv.getBoundingClientRect(), k = r.width / cv.width; return [r.left + x * VS.ui * k, r.top + y * VS.ui * k]; };
  window.RECT = tag => { const q = HITS.find(h => h.tag === tag); return q ? [q.x, q.y, q.w, q.h] : null; };
  const s0 = window.hSay; window.SAID = []; window.hSay = function (s) { SAID.push(String(s)); return s0.apply(this, arguments); };
  return 1; })()"""
QUIET = """(() => { HBESTS.t = 1e12; HS.nextRaid = 1e12; HS.come = 1e12; HSITE.ambT = 1e15; HU.cmd.maxhp = HU.cmd.hp = 99999; G.played = 4000; G.clock = .3;
  window.hSitesTick = () => {}; window.hWayTick = () => {}; window.hWildTick = () => {}; for (const u of HU.list) if (u.team !== 0) u.gone = true;
  TOWN.feed.length = 0; HUI.toasts.length = 0; G.banner = null; G.bannerQ.length = 0; return 1; })()"""
HOME = "(() => { const u = HU.cmd; u.x = u.px = hMid() + 10; u.y = u.py = HPLAN.fire + 8; u.st = 'idle'; TOWN.snap = 1; hNearScan(); return 1; })()"

# days 1 to 5. The warden is by whatever is killed or taken (a find is lost from further than 420 away), and each day's
# fire and buildings are set as that day's town has them
RUN = r"""(() => {
  const S = HS, W = S.witch, u = HU.cmd, R0 = Math.random, days = {}, n0 = SAID.length, home = HC.regs.find(r => r.home);
  const fen = HC.regs.find(r => r.bio === 'fen') || HC.regs.find(r => !r.home), crag = HC.regs.find(r => r.bio === 'crag') || home;
  const lot = (k, kind, lv) => { S.lots[k] = { k: kind, lv, up: 0, b: 0, seed: 5, acc: 0 }; delete S.ruins[k]; hDirty(); };
  let log = [];
  const day = (n, fire, fn) => { S.day = n; S.fire = Math.max(S.fire, fire); log = []; fn(); days[n] = log; };
  const beast = (bk, n) => { for (let i = 0; i < n; i++) hReagDrop({ bk, x: u.x + 30, y: u.y }); log.push(n + ' ' + bk); };
  const node = (k, loads) => { const q = HC.nodes.find(q => q.k === k); if (!q) { log.push('no ' + k); return; } for (let i = 0; i < loads; i++) hMatTake(Object.assign({}, q, { x: u.x + 30, y: u.y }), HEXP.node[k]); log.push(k + ' x' + loads); };
  const place = (k, fn) => { const p = (HC.wild || []).find(q => q.k === k && !W.wild[q.id]); if (!p) { log.push('no ' + k); return; } hWildFound(p); (fn || (p => HWILD_DO[k](p, false).act()))(p); log.push(k); };
  const den = (r, seed, lv, c) => { const s = { kind: 'den', reg: r.id, seed, lv, x: u.x + 30, y: u.y }, rg = hDenFinds(s, { c }); hDenRgGive(s, rg, []); log.push(hDenKind(s) + ' den ' + JSON.stringify(rg)); };
  const quiet = (kind, r) => { hMatRuin({ kind, reg: r.id, x: u.x + 30, y: u.y }); log.push(kind); };
  const rift = depth => { S.endg.rift = { x: u.x + 60, y: u.y, reg: home.id, seed: 7, depth, st: 'seal', wave: 3, mut: [] }; hRiftSeal(); log.push('rift ' + depth); };
  const vault = rank => { hMatSpoils(rank, [], u.x + 30, u.y); log.push('vault ' + rank); };
  Math.random = mulberry32(911);
  try {
    day(1, 2, () => { beast('wolf', 6); beast('spirit', 1); });
    day(2, 3, () => { lot('1s', 'kennel', 1); lot('4n', 'forge', 1); den(home, 9111, 1, 2); quiet('ruin', home); place('camp'); beast('dire', 4); node('heartoak', 2); node('silverleaf', 2); });
    day(3, 4, () => { rift(1); place('hut'); beast('wraith', 3); beast('husk', 3); quiet('barrow', home); });
    day(4, 4, () => { S.lots['4n'].lv = 2; rift(2); beast('cultist', 4); place('clearing'); place('obelisk', hObeliskRead); node('bogiron', 2); node('nightshade', 2); vault(1); });
    day(5, 4, () => { rift(3); beast('witch', 1); beast('knight', 2); beast('golem', 1); beast('wight', 1); node('runeshard', 2); den(fen, 9112, 1, 5); quiet('ruin', crag); });
  } finally { Math.random = R0; }
  return { days, bag: Object.fromEntries(Object.entries(W.bag).filter(e => e[1] > 0)), said: SAID.slice(n0).filter(s => s.startsWith('Into your satchel')) };
})()"""
# day 7, the morning: no rift open and none to open, the moon well past
DAY7 = """(() => { HS.day = 7; HS.endg.riftNext = 99; HS.endg.rift = null; G.clock = .3; hAssign(); TOWN.feed.length = 0; HUI.toasts.length = 0; G.banner = null; G.bannerQ.length = 0; hDirty(); return 1; })()"""
USE = "(k => { const u = hSatNow(k); return u && { n: u.n, w: u.w, why: u.why, at: u.at, id: u.id }; })(%s)"

t = Town(plans=True)
t.js(HOOK); t.step(30); t.grow(); t.step(20); t.js(QUIET); t.js(HOME); t.step(5)
t.js("(() => { const W = HS.witch; for (const k in W.bag) W.bag[k] = 0; for (const k in W.told) if (k.startsWith('rg')) delete W.told[k]; HS.mat.got = {}; HS.mat.made = {}; SAID.length = 0; hDirty(); return 1; })()")
r = t.js("[HS.witch.known.slice(), HCRAFTS.all, hCraftShown('', false).length, HS.fire]")
t.check('the town lit: no spell is taught (there are none), and plans are learned as a player learns them', r[0] == [] and r[1] is False and r[2] > 0, r)
NAME = t.js("Object.fromEntries(Object.keys(HREAG).map(k => [k, HREAG[k].n.toLowerCase()]))")

# ---------------- days 1 to 5 ----------------
R = t.js(RUN)
BAG = R['bag']
KINDS = [k for k in NAME if k in BAG]
print('        (the run: %s)' % json.dumps(R['days']))
print('        (the satchel after day 5: %s)' % ', '.join('%s %d' % (NAME[k], BAG[k]) for k in KINDS))
seen = {'blacksteel', 'emberheart', 'pelt', 'fang', 'root', 'wisp', 'grimoire', 'blueprint'}
t.check('the run finds what playtest 4 found (%s), and more: %d kinds of the %d' % (', '.join(sorted(NAME[k] for k in seen)), len(KINDS), len(NAME)), seen <= set(KINDS) and len(KINDS) >= 13, [k for k in seen if k not in BAG])
DEAD = t.js("Object.keys(HREAG).filter(k => hReagDead(k)).sort()")
t.check("the finds that went only into spells, runes and brews are found no more (%s), and the grimoire's studies, which gave only essence, are not made" % ', '.join(NAME[k] for k in DEAD),
        DEAD == ['ash', 'cinder', 'eye', 'marrow', 'sigil'] and not any(k in BAG for k in DEAD) and t.js("!('studies' in HEXP.works) && HREAG_K.every(k => !hReagDead(k))"), [DEAD, [k for k in DEAD if k in BAG]])

# ---------------- the line as each kind first went in ----------------
SAYS = {}
for s in R['said']:
    m = re.match(r"Into your satchel: (.+?), ", s)
    k = [k for k in NAME if m and NAME[k] == m.group(1)]
    if k: SAYS[k[0]] = s
t.check('each kind was said as it first went into the satchel', all(k in SAYS for k in KINDS), [k for k in KINDS if k not in SAYS])
PLACE = re.compile(r"(It goes into [a-z' -]+(, brewed at a cauldron|, at the forge)?: (THE TOWN, FINDS \(T\)|FORGE & MAGIC, (BREWS|ARMS|RUNES) \(F\))\.|It teaches a plan at once: BUILD \(B\), PLANS\.|Read, it tells of an old place: FORGE & MAGIC, LORE \(F\)\.|When your essence runs short, a spell burns it instead\.)$")
bad = [[k, SAYS[k]] for k in SAYS if not PLACE.search(SAYS[k]) or 'grimoire (' in SAYS[k].lower() or 'FORGE & MAGIC' in SAYS[k] or 'your essence' in SAYS[k]]   # (no spell burns a find: 'When your essence runs short...')
t.check("and the line says what it goes into and where that is made: 'It goes into fang collars: THE TOWN, FINDS (T).'", not bad, bad[:4])
for k in ('fang', 'grimoire', 'ash'):
    if k in SAYS: print('        (%s)' % SAYS[k])

# ---------------- day 7: what each is for now ----------------
t.js(DAY7)
t.js("(() => { HS.stock.planks = Math.max(HS.stock.planks | 0, 20); const W = HS.witch; W.bag.runeshard = (W.bag.runeshard | 0) + 4; W.bag.bonecharm = Math.max(W.bag.bonecharm | 0, 2); hDirty(); return 1; })()")   # (what a week adds: see the top)
SNAP = t.js("Object.assign({}, HS.witch.bag)")
NOW = {k: t.js(USE % json.dumps(k)) for k in KINDS}
t.check('day 7: every kind the run found has a use that can be made now', all(NOW[k] and not NOW[k]['why'] for k in KINDS), {k: NOW[k] for k in KINDS if not NOW[k] or NOW[k]['why']})
print('        (now: %s)' % '; '.join('%s: %s' % (NAME[k], NOW[k]['n'] if NOW[k] else '-') for k in KINDS))


def wait_esc():
    t.pg.wait_for_timeout(t.js("BALANCE_CONFIG.hold.esc") + 150)


def shut():
    wait_esc()
    if t.js("UI.open"): t.key('Escape'); t.step(2)
    t.pg.mouse.move(3, 3)
    return not t.js("UI.open")


def ledger(key, tab, sec=None):
    """the ledger opened at a tab by its key, and at a part of it by that part's button, as a player opens them"""
    shut(); t.key(key); t.step(2); t.js("render(1); render(1)")
    if sec and t.js("HLED.sec[HLED.tab]") != sec:
        q = [x for x in t.tags() if x[0] == 'btn:sec ' + sec]
        if not q: return False
        t.click(q[0][1], q[0][2]); t.step(2)
    t.pg.mouse.move(3, 3); t.js("render(1); render(1)")
    return t.js("[UI.open, HLED.tab, HLED.sec[HLED.tab] || '']") == ['town', tab, sec or t.js("HLED.sec[HLED.tab] || ''")]


def tip_at(x, y):
    """the pointer at a point of the ledger (as the ledger counts): its tip's lines"""
    p = t.js("PAGE(%s, %s)" % (x, y)); t.pg.mouse.move(p[0], p[1]); t.js("render(1); render(1)")
    return t.js("FRAME()")['tip']


def wheel_to(tag, over):
    """the list turned with the wheel (over the line drawn as `over`, or the rows of finds) until the button is on the
    page; its point on the page"""
    for turn in range(24):
        t.js("render(1); render(1)")
        q = [x for x in t.tags() if x[0] == tag]
        if q: return q[0]
        F = t.js("FRAME()")
        h = [x for x in F['page'] if x[0] == over]
        if not h: return None
        p = t.js("PAGE(%s, %s)" % (h[0][1] + 20, h[0][2] + 30)); t.pg.mouse.move(p[0], p[1]); t.pg.mouse.wheel(0, 120)
    return None


# (THE TOWN, FINDS: each row's tip, the list turned with the wheel until every row has been on the page)
t.js("HFIND.top = 0; UI.scroll = 0; 0")
t.check('THE TOWN, FINDS: by its key, then its button', ledger('KeyT', 'town', 'finds'))
TIPS = {}
tops = []
for turn in range(40):
    rows = [x[0][9:] for x in t.tags() if x[0].startswith('row:find ')]
    for k in rows:
        if k in TIPS: continue
        r = t.js("RECT('row:find ' + %s)" % json.dumps(k))
        if r: TIPS[k] = tip_at(r[0] + 30, r[1] + 3)
    tops.append(t.js("HFIND.top"))
    if all(k in TIPS for k in KINDS) or not rows: break
    r = t.js("RECT('row:find ' + %s)" % json.dumps(rows[0]))
    p = t.js("PAGE(%s, %s)" % (r[0] + 20, r[1] + 4)); t.pg.mouse.move(p[0], p[1]); t.pg.mouse.wheel(0, 120); t.js("render(1); render(1)")
    if len(tops) > 2 and tops[-1] == tops[-2] == tops[-3]: break
t.pg.mouse.move(3, 3)
bad = []
for k in KINDS:
    L = TIPS.get(k)
    if not (L and ' '.join(L).startswith('from ') and not any(l.startswith('now: ') or NAME[k].upper() in l.upper() for l in L)): bad.append([k, L])
t.check("each find's row in FINDS: its tip says where it comes from (its name can be read on the row), and no more (kept plain)", not bad, bad[:3])
long = [[k, l] for k in TIPS for l in TIPS[k] if l.startswith('now: ') and t.js("textW(%s)" % json.dumps(l)) > 210]
t.check('the line fits the tip, whole', not long, long[:3])
t.check('and FINDS lists none of the finds found no more', not any(k in TIPS for k in DEAD), [k for k in DEAD if k in TIPS])
t.js("HFIND.top = 0; render(1); render(1); 0"); r = t.js("RECT('row:find fang')")
if r: tip_at(r[0] + 30, r[1] + 3)
t.shot('satchel_finds_tip.png')
t.pg.mouse.move(3, 3)

# (FORGE & MAGIC: no brews, no grimoire's satchel, no part of magic at all)
nob = ledger('KeyF', 'forge', 'brews')
secs = [x[0] for x in t.tags() if x[0].startswith('btn:sec ')]
# (the forge's own two parts are no magic: ARMS, and from a campfire on EMBERKIN, the fire's kin. 46-kin-page.js)
t.check('FORGE & MAGIC has no BREWS (nor any part of magic): its key opens the forge alone', not nob and t.js("UI.open === 'town' && HLED.tab === 'forge'") and set(secs) <= {'btn:sec arms', 'btn:sec kin'}, [nob, secs])
shut()

# ---------------- day 7: every kind goes into something, made with clicks ----------------
# (each kind from the satchel as day 7 found it, the town as it was, in the morning: what one is made into does not take
# away what another's would need, and each is made before the dawn of day 8. The four new rare works: what each does, on
# the click that made it)
SAVE = """(() => { const W = HS.witch; window.SNAP7 = JSON.stringify({ bag: W.bag, made: HS.mat.made, mw: W.mw, brews: W.brews, known: W.known, slot: W.slot, rune: W.rune, wild: W.wild, lore: W.lore, craft: HS.craft.known, stock: HS.stock, gear: HS.gear }); return 1; })()"""
RESTORE = """(() => { const W = HS.witch, S = JSON.parse(SNAP7), put = (o, v) => { for (const k in o) if (!(k in v)) delete o[k]; Object.assign(o, v); }, list = (a, v) => { a.length = 0; a.push(...v); };
  put(W.bag, S.bag); put(HS.mat.made, S.made); put(W.mw, S.mw); put(W.brews, S.brews); list(W.known, S.known); list(W.slot, S.slot); put(W.rune, S.rune); put(W.wild, S.wild); list(W.lore, S.lore);
  put(HS.craft.known, S.craft); put(HS.stock, S.stock); put(HS.gear, S.gear); hOrders().length = 0; HS.day = 7; G.clock = .3; W.ess = hEssMax(); HWITCH.cd = {}; for (const a of HS.army) if (a.u) hSoldierStats(a, a.u); hDirty(); return 1; })()"""
EFFECT = """(() => { const u = {}; hBeastStats({ k: 'hound', xp: 0, hp: 1 }, u); const a = HS.army.find(q => q.u); if (a) hSoldierStats(a, a.u);
  return { bite: u.collar, build: hSatNight('build'), train: hSatNight('train'), pace: hSatPace(hSatNight('build')), mend: hSalveMend(), sdm: a ? a.u.dm : 0 }; })()"""
MADE = {}
WENT = {}


def made(k, u):
    """the use named for a find made as a player makes it: what went wrong, or nothing"""
    at, i = u['at'], u['id']
    if at == 'work':
        if not ledger('KeyT', 'town', 'finds'): return 'FINDS would not open'
        q = wheel_to('btn:work ' + i, 'RARE WORKS')
        if not q: return 'no MAKE for ' + i
        t.click(q[1], q[2]); t.step(2)
        ok = t.js("!!HS.mat.made[%s]" % json.dumps(i))
        shut()
        if not ok: return 'MAKE did not make ' + i
    elif at == 'brews':
        t.js(HOME)
        if not ledger('KeyF', 'forge', 'brews'): return 'BREWS would not open'
        q = [x for x in t.tags() if x[0] == 'btn:brew ' + i]
        if not q: return 'no BREW for ' + i
        t.click(q[0][1], q[0][2]); t.step(2)
        if not t.js("hOrders().some(o => o.k === 'brew' && o.ref === %s)" % json.dumps(i)): shut(); return 'not begun: ' + i
        shut()
        if not t.until("!hOrders().some(o => o.k === 'brew' && o.ref === %s)" % json.dumps(i), 6000, 60): return 'not brewed: ' + i
        if not t.js("(k => HBREW[k].ink ? HS.witch.known.includes(HBREW[k].ink) : (HS.witch.brews[k] | 0) > 0)(%s)" % json.dumps(i)): return 'stirred, and nothing came of it: ' + i
    elif at == 'arms':
        if not ledger('KeyF', 'forge', 'arms'): return 'ARMS would not open'
        q = [x for x in t.tags() if x[0] == 'btn:make ' + i]
        if not q: return 'no MAKE for ' + i
        t.click(q[0][1], q[0][2]); t.step(2)
        ok = t.js("!!hOrderOf(%s)" % json.dumps(i))
        shut()
        if not ok: return 'not begun at the forge: ' + i
        if not t.until("!hOrderOf(%s)" % json.dumps(i), 30000, 120): return 'not forged: ' + i
        if not t.js("!!HS.witch.mw[HMASTER.find(M => M.n === %s).s]" % json.dumps(i)): return 'forged, and not yours: ' + i
    elif at == 'runes':
        t.js(HOME)
        if not ledger('KeyF', 'forge', 'runes'): return 'RUNES would not open'
        q = [x for x in t.tags() if x[0] == 'btn:rune ' + i]
        if not q: return 'no CUT for ' + i
        t.click(q[0][1], q[0][2]); t.step(2)
        shut()
        if not t.until("!hRuneQ(%s, false)" % json.dumps(i), 6000, 60): return 'not cut: ' + i
    elif at == 'lore':
        p = t.js("(() => { const p = hSatPlace(); return p && [p.id, hSatPage(p), hWildName(p)]; })()")
        if not ledger('KeyF', 'forge', 'lore'): return 'LORE would not open'
        q = [x for x in t.tags() if x[0] == 'btn:read grimoire']
        if not q: return 'no READ'
        n0 = t.js("SAID.length")
        t.click(q[0][1], q[0][2]); t.step(2)
        r = t.js("[HS.witch.wild[%d] | 0, HS.witch.lore.includes(%s), SAID.slice(%d).join(' | ')]" % (p[0], json.dumps(p[1]), n0))
        MADE['read'] = [p, r]
        t.shot('satchel_read.png')
        shut()
        if r[0] != 1 or not r[1]: return 'read, but %s is not on the map with its page: %s' % (p[2], r)
    elif at == 'plan':
        if not ledger('KeyB', 'build'): return 'BUILD would not open'
        q = [x for x in t.tags() if x[0].startswith('btn:plan use ')]
        if not q: return 'no USE'
        key = q[0][0].split(' ')[-1]
        t.click(q[0][1], q[0][2]); t.step(2)
        ok = t.js("!!HS.craft.known[%s]" % json.dumps(key))
        shut()
        if not ok: return 'USE did not teach ' + key
    elif at == 'spell':
        return cast_for(k)
    else:
        return 'made at no place known: ' + at
    return ''


def cast_for(k):
    """Z, short of essence, until the find has burned for a spell (each burns what the spell's path takes first)"""
    shut(); t.js(HOME)
    burned = []
    for turn in range(30):
        t.js("(() => { HS.witch.ess = 0; HWITCH.cd = {}; HU.cmd.st = 'idle'; render(1); return 1; })()")
        p = t.js("(() => { const u = HU.cmd; render(1); const b = cv.getBoundingClientRect(), k = b.width / cv.width; return [b.left + (u.x + 60 - TOWN.vl) * TOWN.z * k, b.top + (u.y - 8 - TOWN.vt) * TOWN.z * k]; })()")
        t.pg.mouse.move(p[0], p[1]); t.step(2)
        b0 = t.js("Object.assign({}, HS.witch.bag)"); c0 = t.js("HWITCH.castT | 0")
        if turn == 0: t.shot('satchel_short.png')
        t.key('z'); t.step(3)
        b1 = t.js("Object.assign({}, HS.witch.bag)"); r = t.js("[HWITCH.castT | 0, HWITCH.castK, Math.round(HS.witch.ess)]")
        if r[0] == c0 or r[1] != 'bolt': return 'Z cast nothing: ' + json.dumps(r)
        gone = [x for x in b0 if (b1.get(x) or 0) < b0[x]]
        if len(gone) != 1 or b0[gone[0]] - b1[gone[0]] != 1 or r[2] != 0: return 'a cast short of essence burned %s, essence %s' % (gone, r[2])
        burned.append(gone[0])
        if gone[0] == k: break
    MADE['casts ' + k] = burned
    return '' if burned and burned[-1] == k else 'never burned ' + k


t.js(SAVE)
fails = []
n0 = t.js("SAID.length")
for k in KINDS:
    t.js(RESTORE)
    u = t.js(USE % json.dumps(k))
    if not u or u['why']:
        fails.append([k, 'nothing to make now: %s' % u]); continue
    e0 = t.js(EFFECT); b0 = t.js("HS.witch.bag[%s] | 0" % json.dumps(k)); c0 = t.js("G.clock")
    why = made(k, u)
    b1 = t.js("HS.witch.bag[%s] | 0" % json.dumps(k)); c1 = t.js("[HS.day, G.clock]")
    if why: fails.append([k, why]); continue
    if b1 >= b0: fails.append([k, '%s made, and it took none' % u['n']]); continue
    if c1[0] != 7: fails.append([k, '%s made, but not before day 8: day %d, %.2f' % (u['n'], c1[0], c1[1])]); continue
    WENT[k] = '%s (%s, %.2f of a day)' % (u['n'], u['at'], c1[1] - c0)
    if u['id'] in ('collars', 'furs', 'salves', 'heads'):
        MADE[u['id']] = [e0, t.js(EFFECT)]
        if u['id'] == 'furs':   # (after dark, the night's lines: the recruits at drill)
            r = t.js("""(() => { const a = HS.army[0], tr = a.tr, ck = G.clock; a.tr = 600; G.clock = .95; tick(); HWORK.nwT = -1e9; const w = hNightWords(); a.tr = tr; G.clock = ck; tick(); return w; })()""")
            MADE['night'] = ' '.join(r[1]) if r else ''
t.js(RESTORE)
t.check('every kind found before day 6 goes into something made on day 7 (%d kinds): each made with clicks, and the find gone from the satchel into it' % len(KINDS), not fails and all(k in WENT for k in KINDS), fails[:4])
print('        (%s)' % '; '.join('%s: %s' % (NAME[k], WENT.get(k, '-')) for k in KINDS))

# (no spell burns a find: there are none)
said = t.js("SAID.slice(%d).filter(s => s.startsWith('Your essence ran short'))" % n0)
t.check('no find is burned by a spell: there are no spells, and the feed never says so', not [k for k in MADE if k.startswith('casts ')] and not said and t.js("HS.witch.known.length === 0"), [list(MADE), said])
if 'read' in MADE:
    p, r = MADE['read']
    t.check("a grimoire read: %s goes on the map and its page into the grimoire, and it is said where: '%s'" % (p[2], r[2].split(' | ')[0]), r[0] == 1 and r[1] and ('The dead witch wrote of ' + p[2]) in r[2] and 'on your map now (M)' in r[2], r)

# ---------------- what the four new rare works do ----------------
e = {i: MADE[i] for i in ('collars', 'furs', 'salves', 'heads') if i in MADE}
t.check('the four new rare works were each made: fang collars, fur cloaks, mandrake salves, blacksteel heads', len(e) == 4, sorted(e))
if 'collars' in e:
    t.check('fang collars: a beast of the kennel bites a quarter harder', abs(e['collars'][0]['bite'] - 1) < 1e-6 and abs(e['collars'][1]['bite'] - 1.25) < 1e-6, e['collars'])
if 'furs' in e:
    a, b = e['furs']
    t.check('fur cloaks: after dark the builders and the recruits keep three-quarter pace, not half', a['pace'] == 'half pace' and abs(b['build'] - .75) < 1e-6 and abs(b['train'] - .75) < 1e-6 and b['pace'] == 'three-quarter pace', [a, b])
    t.check("and after dark the night's line says it: 'the recruits drill on by torchlight, at three-quarter pace'", 'the recruits drill on by torchlight, at three-quarter pace' in MADE.get('night', ''), MADE.get('night'))
if 'salves' in e:
    a, b = e['salves']
    t.check('mandrake salves: a salve mends 30%% more (%.2f of your wounds, not %.2f)' % (b['mend'], a['mend']), abs(b['mend'] / a['mend'] - 1.3) < .01, [a, b])
if 'heads' in e:
    a, b = e['heads']
    t.check('blacksteel heads: a soldier strikes a tenth harder', a['sdm'] > 0 and abs(b['sdm'] / a['sdm'] - 1.1) < .01, [a, b])

# ---------------- kept with the town ----------------
r = t.js("""(() => { Object.assign(HS.mat.made, { collars: 7, furs: 7, salves: 7, heads: 7 }); const d = JSON.parse(JSON.stringify(hearthSave())); hearthLoad(d); hearthBegin(false); HBESTS.t = 1e12; HS.nextRaid = 1e12;
  const a = [Object.keys(HS.mat.made).sort(), hRareK('bite'), hRareK('warm'), hRareK('sdm')];
  for (const k of ['collars', 'furs', 'salves', 'heads']) delete d.mat.made[k]; hearthLoad(d); hearthBegin(false); HBESTS.t = 1e12; HS.nextRaid = 1e12;
  return [a, [Object.keys(HS.mat.made).length, hRareK('bite'), hRareK('warm'), hRareK('sdm'), hSatPace(hSatNight('build'))]]; })()""")
t.check('saved and opened again, the four are still made and still do it; a town saved before them opens with none of it', r[0][0] == ['collars', 'furs', 'heads', 'salves'] and r[0][1:] == [1.25, 1.5, 1.1] and r[1] == [0, 1, 1, 1, 'half pace'], r)
t.done()
