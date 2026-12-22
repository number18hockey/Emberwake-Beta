# THE TOWN, FINDS, as the satchel fills (brief 8.4). Every find of the satchel that can drop, read off the game's own tables
# (what beasts leave, what lies out in each region, ruins, strongholds' vaults, rifts, the blood moon, dens, outposts, the
# wild places, the road, the village), is picked up the way the game gives it, one kind at a time; then FINDS, opened with
# its key and its button, and its list turned with the wheel:
# - FINDS is not offered before a find has been held; the kinds not found yet are one line ('12 more kinds of finds lie
#   out there, not yet found'), and a row comes once its find has been held;
# - every find that can drop has a row: its name, where it comes from ('from ...') and what uses it ('for ...', or 'keep it:
#   the council will want it'), under the same name the feed said when it went into the satchel, and its pop over the world;
# - a rare work's row says its price in words with what you have of each, in brackets, red where short ('3 blacksteel (1),
#   1 ember-heart crystal (1), 10 iron (104)'), and why MAKE waits ('needs 2 more blacksteel'), its name whole;
# - nothing on the page is cut off with '..'.
# The finds that were only good for magic (ash, cinders, eyes, marrow, sigils) are not found now (88-satchel.js hReagDead):
# they are left out of all of it.
import os, sys, re, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

# (a frame drawn once more as it stands: every line written on it, where, in what colour, and whether in a tip)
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

# every find that can drop, and the ways it comes, from the tables the game gives them by (the wild places as
# 31-wild-places.js gives them: the hedge-witch's hut a mandrake, a burned camp a mandrake and grave ash, the Ash Choir's
# ring cult sigils, a hidden cache any of the nine)
CAN_DROP = r"""(() => { const C = BALANCE_CONFIG, X = HEXP, src = {}, add = (k, s) => { if (HREAG[k]) (src[k] = src[k] || []).push(s); };
  for (const b in HDROP) for (const [k, n, p] of HDROP[b]) if (n > 0 && p > 0) add(k, 'beast ' + b);
  for (const nk in X.node) if (Object.values(X.nodes).some(L => L.some(q => q[0] === nk))) add(X.node[nk].reag, 'node ' + nk);
  for (const k in X.ruin) if (X.ruin[k] > 0 && k !== 'crag') add(k, 'ruin');
  for (const k in X.spoils) if (X.spoils[k].some(n => n > 0)) add(k, 'vault');
  if (C.craft.hold > 0) add('blueprint', 'vault');
  for (const k in C.rift.reward) { const R = C.rift.reward[k]; if (Array.isArray(R) ? R.some(n => n > 0) : R > 0) add(k, 'rift'); }
  if (C.moon.heart > 0) add('emberheart', 'moon');
  add('hide', 'den'); if (C.dens.charm > 0) add('bonecharm', 'den'); if (C.dens.trinket > 0) for (const k of C.dens.trinkets) add(k, 'den');
  for (const b in X.outpost.finds) for (const k of X.outpost.finds[b]) add(k, 'outpost');
  add('root', 'hut'); add('root', 'camp'); add('ash', 'camp'); add('sigil', 'ring'); for (const k of HREAG_K) add(k, 'cache');
  if (C.travel.herbs.root > 0) add('root', 'road'); if (C.village.posts.herb.root > 0) add('root', 'herbalist');
  for (const q of C.village.events.peddler) if (q.reag) add(q.reag, 'peddler');
  if (C.village.events.stranger.reag.n > 0) for (const k of HREAG_K) add(k, 'stranger');
  return src; })()"""

# one find picked up the way the game gives it (a beast of yours killed by you, a node taken, a ruin made quiet, a
# stronghold's vault, a den searched): what the feed and the pops said of it
GIVE = r"""(how) => { const u = HU.cmd, x = u.x + 30, y = u.y, n0 = SAID.length, R0 = Math.random; TOWN.pops.length = 0; Math.random = () => 0;
  try { const [w, a] = how.split(':');
    if (w === 'beast') hReagDrop({ bk: a, x, y });
    else if (w === 'node') { const n = HC.nodes.find(q => q.k === a); hMatTake(Object.assign({}, n, { x, y }), HNODE[a]); }
    else if (w === 'ruin') hMatRuin({ kind: 'ruin', reg: HC.regs.find(r => r.bio !== 'crag').id, x, y });
    else if (w === 'vault') hMatSpoils(3, [], x, y);
    else if (w === 'den') hDenRgGive({ x, y }, { hide: 2, bonecharm: 1 }, []);
  } finally { Math.random = R0; }
  return { said: SAID.slice(n0), pops: TOWN.pops.map(p => p.text) }; }"""

t = Town()
t.js(HOOK); t.step(30); t.grow(); t.js(QUIET); t.js(HOME); t.step(20)
t.js("(() => { const W = HS.witch; for (const k in W.bag) W.bag[k] = 0; for (const k in W.told) if (k.startsWith('rg')) delete W.told[k]; HS.mat.got = {}; HS.mat.made = {}; HS.stock.relics = 0; hDirty(); return 1; })()")
KINDS = t.js("Object.keys(HREAG).filter(k => !hReagDead(k))")   # (no finds that were only good for magic: 88-satchel.js)
NAME = t.js("Object.fromEntries(Object.keys(HREAG).map(k => [k, HREAG[k].n.toLowerCase()]))")
SRC = {k: v for k, v in t.js(CAN_DROP).items() if k in KINDS}
t.check('every one of the %d finds of the satchel can drop somewhere (%s)' % (len(KINDS), ', '.join(sorted(SRC))), sorted(SRC) == sorted(KINDS), [k for k in KINDS if k not in SRC])


def ledger_finds():
    t.pg.wait_for_timeout(t.js("BALANCE_CONFIG.hold.esc") + 150)
    t.key('KeyT'); t.step(2); t.js("render(1); render(1)")
    if t.js("HLED.sec[HLED.tab]") != 'finds':
        q = [x for x in t.tags() if x[0] == 'btn:sec finds']
        if not q: return False
        t.click(q[0][1], q[0][2]); t.step(2)
    t.pg.mouse.move(3, 3); t.js("render(1); render(1)")
    return t.js("[UI.open, HLED.tab, HLED.sec[HLED.tab]]") == ['town', 'town', 'finds']


def shut():
    t.pg.wait_for_timeout(t.js("BALANCE_CONFIG.hold.esc") + 150)
    if t.js("UI.open"): t.key('Escape'); t.step(2)
    t.pg.mouse.move(3, 3)


def rows():
    """the satchel's rows on the page as it stands: {find: [name line, its count, its other lines]}"""
    F = t.js("FRAME()"); out = {}
    for tag in [q[0] for q in t.tags() if q[0].startswith('row:find ')]:
        r = t.js("RECT(%s)" % json.dumps(tag)); k = tag[9:]
        L = sorted([q for q in F['page'] if r[0] <= q[1] < r[0] + r[2] and r[1] <= q[2] < r[1] + r[3]], key=lambda q: (q[2], q[1]))
        out[k] = [q[0] for q in L]
    return out, F


# ---------------- nothing found yet: no FINDS ----------------
t.key('KeyT'); t.step(2); t.js("render(1); render(1)")
t.check('before anything has gone into the satchel, THE TOWN offers no FINDS', t.js("UI.open") == 'town' and not [q for q in t.tags() if q[0] == 'btn:sec finds'], [q[0] for q in t.tags() if q[0].startswith('btn:sec')])
shut()

# ---------------- the first finds: a dire wolf, a bog wraith ----------------
SAYS = {}
POPS = {}


def give(how):
    r = t.js("(%s)(%s)" % (GIVE, json.dumps(how)))
    for s in r['said']:
        m = re.match(r"Into your satchel: (.+?), ", s)
        if m:
            k = [k for k in KINDS if NAME[k] == m.group(1)]
            SAYS[k[0] if k else m.group(1)] = s
    for p in r['pops']:
        m = re.match(r"\+(\d+) (.+)$", p)
        if m: POPS.setdefault(m.group(2), p)
    return r


give('beast:dire'); give('beast:wraith')
held = t.js("Object.keys(HREAG).filter(hFindHeld)")
t.check('a dire wolf and a bog wraith killed: their finds are in the satchel (%s)' % ', '.join(held), set(held) >= {'fang', 'pelt', 'wisp'}, held)
t.check('THE TOWN, FINDS: by its key, then its button', ledger_finds())
R, F = rows()
t.check('a row for each find held, and for nothing else', sorted(R) == sorted(held), [sorted(R), sorted(held)])
hid = len(KINDS) - len(held)
fold = '%d more kinds of finds lie out there, not yet found' % hid
said_page = ' '.join(q[0] for q in F['page'])   # (in the order drawn: a line wrapped at its words reads whole again)
t.check("the kinds not found yet are said once, under them: '%s'" % fold, said_page.count(fold) == 1 and ('row:finds unfound %d' % hid) in [q[0] for q in t.tags()], [q[0] for q in F['page'] if 'kinds of finds' in q[0] or 'not yet found' in q[0]])
t.shot('finds_first.png')
shut()

# ---------------- every other way a find comes ----------------
for how in ['beast:' + b for b in t.js("Object.keys(HDROP).filter(b => HBEST[b])")] + ['node:' + k for k in t.js("Object.keys(HEXP.node)")] + ['ruin:', 'vault:', 'den:']:
    give(how)
t.step(2)
held = t.js("Object.keys(HREAG).filter(hFindHeld)")
t.check('each kind of find has gone into the satchel the way the game gives it', sorted(held) == sorted(KINDS), [k for k in KINDS if k not in held])
t.check('the feed said each one as it first went in: "Into your satchel: <name>, ..."', all(k in SAYS for k in KINDS), [k for k in KINDS if k not in SAYS])
t.check('and each popped up over the world, by the same name: "+1 <name>"', all(NAME[k] in POPS for k in KINDS), [k for k in KINDS if NAME[k] not in POPS])

# (the rare work to be read: blacksteel arms, with one blacksteel of three, its ember-heart, and iron enough)
t.js("(() => { const W = HS.witch; W.bag.blacksteel = 1; W.bag.emberheart = 1; HS.stock.iron = 104; HS.mat.made = {}; HFIND.top = 0; UI.scroll = 0; hDirty(); return 1; })()")
t.check('FINDS again', ledger_finds())
ALL = {}
TIPS = {}
cuts = []
seen_top = []
for turn in range(40):
    R, F = rows()
    ALL.update({k: v for k, v in R.items() if k not in ALL})
    cuts += [q[0] for q in F['page'] if q[0].rstrip().endswith('..') or '\u2026' in q[0]]
    seen_top.append(t.js("HFIND.top"))
    for k in R:   # (each row pointed at: what its tip says)
        if k in TIPS: continue
        r = t.js("RECT('row:find ' + %s)" % json.dumps(k)); p = t.js("PAGE(%s, %s)" % (r[0] + 30, r[1] + 3)); t.pg.mouse.move(p[0], p[1]); t.js("render(1)"); TIPS[k] = ' '.join(t.js("FRAME()")['tip'])
    if len(ALL) == len(KINDS): break
    r = t.js("RECT('row:find ' + %s)" % json.dumps(sorted(R)[0])) if R else None
    if not r: break
    p = t.js("PAGE(%s, %s)" % (r[0] + 20, r[1] + 4)); t.pg.mouse.move(p[0], p[1]); t.pg.mouse.wheel(0, 120); t.js("render(1); render(1)")
    if len(seen_top) > 2 and seen_top[-1] == seen_top[-2] == seen_top[-3]: break
t.check('the wheel over the satchel turns its list: every find has a row (%d of %d)' % (len(ALL), len(KINDS)), len(ALL) == len(KINDS) and max(seen_top) > 0, [[k for k in KINDS if k not in ALL], seen_top])
bad = []
for k in KINDS:
    L = ALL.get(k)
    if not L: continue
    name, rest = L[0], L[1:]
    if name != NAME[k]: bad.append([k, 'name', name])
    if not TIPS.get(k, '').startswith('from '): bad.append([k, 'no source', TIPS.get(k)])
    if not any(l.startswith('for ') or l.startswith('keep it: the council will want it') for l in rest): bad.append([k, 'no use', rest])
t.check('each row: its name, and what uses it ("for ..." or "keep it: the council will want it"); pointed at, where it comes from ("from ...")', not bad, bad[:6])
said = [[k, SAYS[k][:60]] for k in KINDS if k in SAYS and k in ALL and not SAYS[k].startswith('Into your satchel: ' + ALL[k][0] + ', ')]
t.check("the feed's name for each is the name on its row", not said, said[:6])
popped = [[k, ALL[k][0]] for k in KINDS if k in ALL and ALL[k][0] not in POPS]
t.check('and its pop over the world said the same name', not popped, popped[:6])
t.check('no fold line now: every kind has been found', not [q for q in t.tags() if q[0].startswith('row:finds unfound')])

# (the name can be read on the row: the tip does not say it over again)
t.check("the tip of a row doesn't repeat its name", not [k for k in TIPS if TIPS[k].upper().startswith(NAME[k].upper())], list(TIPS.items())[:3])
t.pg.mouse.move(3, 3)


def work_row(name):
    """the rare works' list turned with the wheel until a work's row is on the page: the page, and its name as drawn"""
    for turn in range(20):
        t.pg.mouse.move(3, 3); F = t.js("FRAME()")
        q = [q for q in F['page'] if q[0] == name]
        if q: return F, q[0]
        h = [q for q in F['page'] if q[0] == 'RARE WORKS']
        if not h: return F, None
        p = t.js("PAGE(%s, %s)" % (h[0][1] + 20, h[0][2] + 30)); t.pg.mouse.move(p[0], p[1]); t.pg.mouse.wheel(0, 120); t.js("render(1); render(1)")
    return F, None


# ---------------- a rare work, read in words ----------------
F, nm = work_row('BLACKSTEEL ARMS')
t.check("RARE WORKS (turned with the wheel): BLACKSTEEL ARMS has a row, its name whole", nm is not None, [q[0] for q in F['page'] if q[0].isupper()][:20])
if nm:
    x0, y0 = nm[1], nm[2]
    near = sorted([q for q in F['page'] if x0 - 2 <= q[1] < x0 + 240 and y0 < q[2] <= y0 + 40], key=lambda q: (q[2], q[1]))
    ys = sorted(set(q[2] for q in near if q[0] != 'MAKE'))   # (each line's pieces as drawn, then the lines one after another)
    words = re.sub(r"\s+", ' ', ' '.join(''.join(q[0] for q in near if q[2] == y and q[0] != 'MAKE') for y in ys))
    t.check("its price in words, with what you have of each: '3 blacksteel (1), 1 ember-heart crystal (1), 10 iron (104)'", '3 blacksteel (1), 1 ember-heart crystal (1), 10 iron (104)' in words, words)
    red = t.js("HUI.bad")
    seg = {q[0].strip(): q[4] for q in near}
    t.check('red where short (the blacksteel), not where there is enough (the iron)', seg.get('3 blacksteel (1),') == red and seg.get('10 iron (104)') not in (None, red), seg)
    t.check("and why MAKE waits, in the row, in red: 'needs 2 more blacksteel'", seg.get('needs 2 more blacksteel') == red, seg)
    t.check('its MAKE is greyed (it takes no click)', not t.js("HITS.some(q => q.tag === 'btn:work blacksteel')"))
t.check('nothing on FINDS is cut off with ".."', not cuts and not [q[0] for q in F['page'] if q[0].rstrip().endswith('..')], cuts[:5])
t.shot('finds_all.png')
shut()
t.done()
