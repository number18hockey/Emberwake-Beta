# The plain screens can be read (brief 6; game/16-hearth 63-calm.js, 97-worn.js hWhyNo, 20-ui.js; 01-core/1-core.js
# textHushed). The Hearth leaves its quiet, explaining lines unsaid. What a thing is called is not one of them. Checked
# here, in a new town as a player gets it (QUEST POPUPS off):
# - a button that cannot be pressed yet still has its name on it; with the pointer on it the one line of its tip is why
#   not, and no more;
# - the headings of BUILD, the names of what may be built, every upgrade of the three trees and every deed are named,
#   open yet or not, and the name of one that is still shut can be read against its card; what each of them does goes
#   unsaid as before; no heading stands over nothing; what is worth doing now says what it is;
# - the pointer on a building in BUILD, open yet or not: a few words say what it is for, in place of its name, which the row
#   has already; no figures, two lines at most, and none is left out; where the row has no room for the whole of why it
#   cannot be raised yet, the tip says that instead;
# - a number on the top bar that has turned red says why when it is pointed at: a store that runs out or is full, every bed
#   taken, the fire burning low; one that has not is its name and how much there is room for; and a price in amber, which
#   would leave the fire short;
# - the land's three names on the hearth's card: the pointer on one says what that one does here;
# - the pointer on an upgrade: a line says what it does, in place of its name, which the card has already (its name goes before
#   it where the card had no room for the whole of that);
# - E at something that cannot be done says why, faintly, over the thing itself (the cold hearth without its wood, ore
#   with no pickaxe), for two seconds or so; nothing says so until it is tried, and nothing at all is said where the
#   press does something; walked away from, it goes at once;
# - E only tapped at something that has to be held: 'hold E' comes up over it in the same way. Not when a hold is cut short,
#   nor when a load is done and E is let go as the next begins: whoever did that knows;
# - TAB with nobody to command leaves you on foot, and says why; so do Q, H when you are not hurt or have no salve, and G
#   with no fire pot; an order at a foe with none under the pointer;
# - a building in hand where nothing takes it: the one line by the pointer is why;
# - the manual's scroll glows, faintly, until it has been read once, here or on the home page; that is kept;
# - the keys: the pause menu's KEYS and QUESTS > KEYS list the Hearth's own keys and no others, on a phone its buttons.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town, TIP

t = Town(quests=False)
t.step(30)
# everything that can be read in a picture: what is hushed is left out
READ = """(() => { const seen = [], d = drawText, s = textS, o = textO, put = (q, col) => { q = String(q); if (q.trim() && !textHushed(q, col === undefined ? '#fff' : col)) seen.push(q); };
  drawText = function (c, q, x, y, col) { put(q, col); return d.apply(this, arguments); }; textS = function (c, q, x, y, col) { put(q, col); return s.apply(this, arguments); }; textO = function (c, q, x, y, col) { put(q, col); return o.apply(this, arguments); };
  try { render(1); } finally { drawText = d; textS = s; textO = o; } return seen; })()"""
SAID = "HWORN.cur && [HWORN.cur.id, HWORN.cur.words, Math.round(HWORN.cur.x), Math.round(HWORN.cur.y)]"


def read():
    t.js("render(1); render(1)")
    return t.js(READ)


def pointer(name):
    """The pointer on the thing of that name, pressable or greyed. Says whether there was one."""
    p = t.js("""n => { render(1); render(1); const r = cv.getBoundingClientRect(), k = r.width / cv.width * VS.ui, q = HITS.concat(HTIP.f === HITS ? HTIP.off : []).filter(h => h.tag === n).pop(); return q ? [Math.round(r.left + (q.x + q.w / 2) * k), Math.round(r.top + (q.y + q.h / 2) * k)] : null; }""".replace('n =>', '(n) =>').join(['(', ")('%s')" % name]))
    if p:
        t.pg.mouse.move(p[0], p[1]); t.js("render(1); render(1)")
    return bool(p)


# ---- the first task speaks of nothing that is not on the screen (nothing glints over a log now: 14-view.js)
t.check('the first task tells of the logs by the road, and of no mark over them', 'fallen logs' in t.js("hGoal().s") and 'glint' not in t.js("hGoal().s"), t.js("hGoal().s"))

# ---- the cold hearth: what a newcomer tries first
t.js("for (let i = 0; i < 120; i++) tick()")   # (its own few words may be up: they are the stone's, 97-worn.js)
w0 = ' '.join(read())
t.key('KeyE'); t.step(30)
s = t.js(SAID); w1 = read()
t.check('E at the cold hearth with no wood: why nothing happens, over the hearth', bool(s) and s[0] == 'why' and '6 wood' in s[1] and abs(s[2] - t.js("hMid()")) < 4 and any('6 wood' in q for q in w1), [s, w1[-3:]])
t.check('and nothing said so before it was tried', '6 wood' not in w0, w0[:200])
t.shot('hearth_plain_why.png')
# (TAB in a town with nobody to command: the view went up from the warden, whom the keys no longer moved, and nothing said so)
t.step(200); t.key('Tab'); t.step(4); s = t.js(SAID)
t.check('TAB with nobody to command: you stay on foot, and are told why', t.js("TOWN.cmdv") is False and bool(s) and s[0] == 'why' and 'obody to command' in s[1], [t.js("TOWN.cmdv"), s])
def tried(k):
    t.js("TOWN.cmdv = false; HWORN.cur = null"); t.step(20); t.key(k); t.step(4)
    s = t.js(SAID)
    return s[1] if s and s[0] == 'why' else ''


n0 = t.js("HS.gear.salve"); a = [tried('KeyQ'), t.js("!!HARMY.wheel"), tried('KeyH'), t.js("HS.gear.salve") - n0, tried('KeyG')]
t.js("HS.gear.salve = 0; HU.cmd.hp = HU.cmd.maxhp * .5; 0"); b = [tried('KeyH'), tried('KeyH')]; t.js("HS.gear.salve = 1; HU.cmd.hp = HU.cmd.maxhp; 0")
t.check('so with Q; H when you are not hurt, or have no salve left (each time); G with no fire pot', 'obody to command' in a[0] and a[1] is False and 'ot hurt' in a[2] and n0 > 0 and a[3] == 0 and 'o fire pots' in a[4] and all('o salve left' in q for q in b), [a, b])
t.js("TOWN.cmdv = false; HWORN.cur = null"); t.step(100); t.key('KeyE'); t.step(30)
t.step(200)
t.check('it goes by itself in a few seconds', not any('6 wood' in q for q in read()) and not t.js("HWORN.cur && HWORN.cur.id === 'why'"), t.js(SAID))

# ---- the fire's card: a button that cannot be pressed yet has its name on it
t.js("TOWN.sel = '0p'"); w = read(); lab = t.js("HB && 'STRIKE THE SPARK'")
t.check('the cold fire: its greyed button is named', any(q in ('STRIKE THE SPARK', 'LIGHT') for q in w), [q for q in w if q.isupper()][:12])
t.shot('hearth_plain_fire.png')
# (greyed boxes have no name of their own among the hits: the pointer goes to the box of the greyed button on the card)
p = t.js("(() => { render(1); render(1); const r = cv.getBoundingClientRect(), k = r.width / cv.width * VS.ui, q = (HTIP.f === HITS ? HTIP.off : []).slice().sort((a, b) => b.w * b.h - a.w * a.h)[0]; return q ? [Math.round(r.left + (q.x + q.w / 2) * k), Math.round(r.top + (q.y + q.h / 2) * k)] : null; })()")
if p:
    t.pg.mouse.move(p[0], p[1])
w = read(); tip = t.js("TOWN.tip && TOWN.tip.map(l => l && l[0])")
t.check('with the pointer on it, why not: one line, and no other', bool(p) and bool(tip) and 'not enough wood' in w and sum(1 for l in tip if l in w and l != 'not enough wood' and not l.isupper()) == 0, [tip, w[-4:]])
t.shot('hearth_plain_tip.png')
t.js("TOWN.sel = null"); t.pg.mouse.move(640, 700)

# ---- the fire lit: E does something, and nothing is said of it
t.js("(() => { HS.stock.wood = 8; const u = HU.cmd; u.x = u.px = hMid() + 6; u.y = u.py = HPLAN.fire + 20; HWORN.cur = null; })()"); t.step(12)
t.key('KeyE'); t.step(20)
t.check('with the wood in store E lights it, and nothing is said over it', t.js("HS.fire") == 1 and not t.js("HWORN.cur && HWORN.cur.id === 'why'"), t.js("[HS.fire, HWORN.cur && HWORN.cur.words]"))

# ---- the numbers across the top: a red one says why
def over(name, js):
    """the tip over a number of the top bar, once js has been done to the store and the town has looked at it"""
    t.js(js + "; for (let i = 0; i < 310; i++) { HS.come = HS.nextRaid = 1e12; tick(); } 0"); pointer('btn:stock ' + name); return ' '.join(t.js(TIP))


keep = t.js("JSON.stringify([HS.stock, HS.fuel, HS.folk.length])")
b = [over('people', "0"), over('people', "while (HS.folk.length < 6) hFolkCome()")]   # (six: the first three find their own food, 90-flow.js; and a deed pays wood as they come)
a = [over('wood', "HS.stock.wood = 20; HS.stock.food = 30"), over('food', "HS.stock.food = 3"),
     over('food', "HS.stock.food = 0"), over('wood', "HS.stock.wood = hCap(); HS.stock.food = 40")]
t.check('a red number on the top bar says why: food that runs out, or has; a full store; every bed taken', 'uns out' in a[1] and 'out of food' in a[2] and a[3].startswith('the store is full: build a stockpile') and 'every bed is taken' in b[1], [a, b])
t.check('and one that is not red is only its name, and how much there is room for', a[0].startswith('WOOD') and ' of ' in a[0] and b[0].startswith('PEOPLE'), [a[0], b[0]])
t.shot('hearth_plain_red.png')
t.js("HS.stock.wood = 0; HS.fuel = .2; HS.low = true; 0"); t.step(4); p = t.js("(() => { const r = cv.getBoundingClientRect(), k = r.width / cv.width * VS.ui; return [r.left + 12 * k, r.top + 10 * k]; })()"); t.pg.mouse.move(p[0], p[1]); s = ' '.join(t.js(TIP))
t.check('so does the fire, when it burns low', t.js("!!HS.low") and 'burning low' in s, [t.js("HS.low"), s])
# (the land's names, each in turn)
t.js("WT = {}; WT_KEYS = ['crags', 'feral', 'twomoons']; WT_ON = true; for (const k of WT_KEYS) WT[k] = 1; TOWN.sel = '0p'; 0"); t.step(4)
at = t.js('''(() => { render(1); render(1); const out = {}, d = drawText, r = cv.getBoundingClientRect(), k = r.width / cv.width * VS.ui; drawText = function (c, q, x, y) { q = String(q); for (const w of WT_KEYS) { const n = TRAITS[w].n.toLowerCase(), i = q.indexOf(n); if (i >= 0) out[w] = [r.left + (x + textW(q.slice(0, i)) + textW(n) / 2) * k, r.top + (y + 4) * k]; } return d.apply(this, arguments); };
  try { render(1); } finally { drawText = d; } return out; })()'''); s = {}
for k, p in at.items():
    t.pg.mouse.move(p[0], p[1]); s[k] = ' '.join(t.js(TIP))
want = t.js("Object.fromEntries(WT_KEYS.map(k => [k, HTRAIT_HERE[k]]))")
t.check("the hearth's card: the pointer on one of the land's three names says what that one does here", len(s) == 3 and all(want[k] in s[k] and not any(want[q] in s[k] for q in want if q != k) for k in s), [s, want])
t.shot('hearth_plain_land.png'); t.js("TOWN.sel = null")
t.js("((k) => { const [a, f, n] = JSON.parse(k); Object.assign(HS.stock, a); HS.fuel = 1; HS.low = false; HS.folk.length = n; })(%s); 0" % json.dumps(keep)); t.pg.mouse.move(640, 700); t.step(4)

# ---- the book: names stay, explanations go unsaid
t.js("HS.told.b1 = 1; closeUI(); hLedger('build')"); w = read()
heads = t.js("HLED_GRP.map(g => g[0]).slice(0, 2)")
t.check('BUILD: its headings are there', all(h in w for h in heads), [heads, [q for q in w if q.isupper()][:16]])
t.check('and what may be raised is named, though there is not the stone for it yet', 'LANTERN' in w or any('LANTERN' in q or 'LAMP' in q for q in w), [q for q in w if q.isupper()][:24])
t.shot('hearth_plain_build.png')
# (every row of the list in turn, its folds open and the list moved down as a wheel moves it: what the tip says)
# (a row that has not the room for its why not says it whole in smaller letters, or by its first words, or cut short:
# whichever it is, the row had no room for it as it is written, and that is what is asked for here)
AT_ROW = '''(() => { const out = [], k = hBuildRow, f = fitText, g = hTextWhole, r = cv.getBoundingClientRect(), q = r.width / cv.width * VS.ui; let cut = [], on = 0; fitText = function (s) { const a = f.apply(this, arguments); if (on && a !== s) cut.push(String(s)); return a; };
  hTextWhole = function (c, s, x, y, w) { if (on && textW(String(s)) > w) cut.push(String(s)); return g.apply(this, arguments); };
  hBuildRow = function (c, x, y, w, h, B) { on = 1; cut = []; try { return k.apply(this, arguments); } finally { on = 0; if (HIT_CLIP && y >= HIT_CLIP.y0 && y + h <= HIT_CLIP.y1) out.push([B.kind, B.n, r.left + (x + w / 2) * q, r.top + (y + 5) * q, B.why && cut.includes(B.why) ? B.why : '']); } };
  try { render(1); } finally { hBuildRow = k; fitText = f; hTextWhole = g; } return out; })()'''
t.js("for (const g of HLED_GRP) HLED_MORE[g[0]] = 1; UI.scroll = 0; render(1)"); said, sc = {}, -1
while t.js("UI.scroll | 0") > sc:
    sc = t.js("UI.scroll | 0")
    for k, name, x, y, _ in t.js(AT_ROW):
        if k not in said: t.pg.mouse.move(x, y); said[k] = [name, t.js(TIP)]
    t.js("UI.scroll = (UI.scroll | 0) + 4; render(1); render(1)")
kinds = t.js("HLED_GRP.flatMap(g => g[1])")
t.check('BUILD: the pointer on any of its %d rows, and the tip says what it is for, in a line or two' % len(said), len(said) > 28 and all(1 <= len(v[1]) <= 2 and v[0] not in v[1] and not any(ch.isdigit() for ch in ' '.join(v[1])) for v in said.values()), [[k, v] for k, v in said.items() if v[0] in v[1] or not 1 <= len(v[1]) <= 2][:4])
t.check('and no kind of building is left out', not [k for k in kinds if k not in said], [k for k in kinds if k not in said])
t.shot('hearth_plain_for.png')
t.resize(900, 500); t.js("UI.scroll = 0; render(1)"); short, sc = {}, -1
while t.js("UI.scroll | 0") > sc:
    sc = t.js("UI.scroll | 0")
    for k, name, x, y, why in t.js(AT_ROW):
        if why and k not in short: t.pg.mouse.move(x, y); short[k] = [why, ' '.join(t.js(TIP))]
    t.js("UI.scroll = (UI.scroll | 0) + 4; render(1); render(1)")
t.check('and in a narrow window, where a row has no room for why not, the tip has it whole', len(short) > 0 and all(a == b for a, b in short.values()), short)
t.resize(1280, 720)
t.js("for (const g of HLED_GRP) HLED_MORE[g[0]] = 0; UI.scroll = 0"); t.pg.mouse.move(640, 700)
n, lost, told, does = 0, [], [], {}
AT_CARD = '''(() => { const out = [], k = hTreeCard, r = cv.getBoundingClientRect(), q = r.width / cv.width * VS.ui; hTreeCard = function (c, x, y, w, h, T) { out.push([T.n, T.d, r.left + (x + w / 2) * q, r.top + (y + h / 2) * q]); return k.apply(this, arguments); };
  try { render(1); } finally { hTreeCard = k; } return out; })()'''
for s in t.js("hTreeSecs().map(q => q[0])"):
    t.pg.mouse.move(640, 700)   # (the book says nothing of where the pointer already was as it opened: hLedTipOk)
    t.js("closeUI(); hLedger('upgrades', '%s')" % s); seen = read()
    rows = t.js("(s => HTECH.filter(T => HTREE[T.tb].id === s).map(T => [T.n, T.d]))('%s')" % s)
    txt = ' '.join(seen); n += len(rows); lost += [r[0] for r in rows if r[0] not in txt]; told += [r[1] for r in rows if any(r[1] == q for q in seen)]
    for name, d, x, y in t.js(AT_CARD):
        t.pg.mouse.move(x, y); does[name] = [d, ' '.join(t.js(TIP))]
t.check('UPGRADES: every one of the three trees is named, open yet or not', n > 20 and not lost, [n, lost[:10]])
t.check('the pointer on any of them says what it does', len(does) == n and all(v[1] == v[0] or v[1] == k + ': ' + v[0] for k, v in does.items()), [[k, v] for k, v in does.items() if v[1] != v[0]][:4])
t.pg.mouse.move(640, 700)
# (how plainly each name stands against the dark of its card: 4.5 to 1 is what small letters want)
dim = t.js("""(() => { const d = drawText, N = new Set(HTECH.map(T => T.n)), out = {}, lum = q => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(q[0]) + .7152 * f(q[1]) + .0722 * f(q[2]); }, bg = [27, 24, 38];
  drawText = function (c, q, x, y, col) { if (N.has(String(q))) { const h = String(col || '#ffffff'), p = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), a = c.globalAlpha, m = p.map((v, i) => v * a + bg[i] * (1 - a)); out[q] = Math.round((lum(m) + .05) / (lum(bg) + .05) * 100) / 100; } return d.apply(this, arguments); };
  try { for (const s of hTreeSecs()) { closeUI(); hLedger('upgrades', s[0]); render(1); render(1); } } finally { drawText = d; } return out; })()""")
low = [[k, v] for k, v in dim.items() if v < 4.5]
t.check('and the name of one still shut can be read against its card (4.5 to 1 or better)', len(dim) > 20 and not low, low[:8])
t.check('and what the ones not open yet would do goes unsaid', len(told) <= 4, told[:8])
t.shot('hearth_plain_tree.png')
t.js("closeUI(); hLedger('quests', 'deeds')"); w = read(); names = t.js("HDEED.map(d => d.n)"); lost = [n for n in names if n not in w]
t.check('DEEDS: every deed is named', len(names) > 15 and not lost, lost[:10])
t.shot('hearth_plain_deeds.png')
# (a heading with nothing readable under it is no use to anybody: the ranks' arts have none where there is no room)
bare = []
for sz in [(1280, 720), (1024, 576), (900, 500)]:
    t.resize(*sz); t.js("closeUI(); hLedger('army', 'squads')"); w = read()
    if 'WHAT RANK TEACHES' in w and not any(q in w for q in t.js("HCLS_K.map(k => HCLS[k].n)")): bare.append(sz)
t.resize(1280, 720)
t.check('ARMY: WHAT RANK TEACHES stands only over what it names', not bare, bare)
# (and the arts themselves: a soldier's own row says what their rank has taught them, since that page may have no room for it)
t.js("(() => { closeUI(); for (let i = 0; i < 2; i++) hFolkCome(); const f = HS.folk; HS.army.length = 0; for (const c of ['blade', 'pike', 'medic']) HS.army.push({ id: HS.aid = (HS.aid | 0) + 1, n: 'Row' + c, sk: 1, c, xp: { blade: 12, pike: 30, medic: 0 }[c], hp: 1, sq: 0, tr: 0, k: 2, w: 0, u: null, aw: 0, day: 0, raids: 0 }); hLedger('army', 'soldiers'); })()")
arts = []
for i in range(3):
    p = t.js("(i => { render(1); render(1); const r = cv.getBoundingClientRect(), k = r.width / cv.width * VS.ui; let at = null; const d = drawText; drawText = function (c, q, x, y) { if (String(q) === HS.army[i].n) at = [x, y]; return d.apply(this, arguments); }; try { render(1); } finally { drawText = d; } return at ? [r.left + (at[0] + 8) * k, r.top + (at[1] + 4) * k] : null; })(%d)" % i)
    if p: t.pg.mouse.move(p[0], p[1])
    arts.append(' '.join(q for q in read() if 'shield' in q or 'staggers' in q or 'reaches' in q or 'against a charge' in q or 'binds' in q or q == q.lower() and ':' in q))
t.check('ARMY > SOLDIERS: the pointer on a veteran says what their rank has taught them, on a champion both arts, on a recruit neither', 'shield-wise: the shield is up' in arts[0] and 'riposte' not in arts[0] and 'long reach' in arts[1] and 'impale' in arts[1] and 'quick hands: ' not in arts[2], arts)
t.shot('hearth_plain_soldiers.png'); t.js("HS.army.length = 0; closeUI()"); t.pg.mouse.move(640, 700)
t.js("closeUI(); HS.stock.wood = 60"); a = [q for q in t.js("hAdvice().map(a => [a.id, a.t])") if q[0] == 'goal']
t.check('WORTH DOING NOW says what comes next by its name', bool(a) and not a[0][1].startswith('Next: ready') and t.js("(hGoal() || {}).t.toLowerCase()") in a[0][1].lower(), [a, t.js("hGoal() && [hGoal().t, hGoalHint(hGoal())]")])

# ---- the keys: the Hearth's own, in both places, and none of another game's
OLD = ('hotbar', 'jump', 'ladders', 'knap', 'off hand', 'GLINT', 'spell', '1x 2x 3x', 'crafting', 'bedroll')
t.js("closeUI(); hLedger('quests', 'keys')"); k1 = read()
t.js("closeUI(); PANEL.tab = 'KEYS'; UI.open = 'pause'; UI.pauseT = 0; render(1)"); k2 = read(); want = t.js("hLedKeyRows().flatMap(g => g[1].map(r => r[0]))")
t.check('QUESTS > KEYS lists the Hearth\'s keys, and no key of another game', 'throw a stone' in k1 and not [q for q in k1 if any(o in q for o in OLD)], [q for q in k1 if any(o in q for o in OLD)])
t.check('and so does the pause menu', [q for q in want[:8] if q in k2] == want[:8] and not [q for q in k2 if any(o in q for o in OLD)], [want[:8], [q for q in k2 if any(o in q for o in OLD)]])
t.shot('hearth_plain_keys.png')
t.js("closeUI()")

# ---- ore, and no pickaxe
o = t.js("""(() => { const n = HC.nodes.filter(q => q.k === 'ore' && hNodeLeft(q) > 0 && !hNodeTown(q)).sort((a, b) => Math.hypot(a.x - hMid(), a.y - 184) - Math.hypot(b.x - hMid(), b.y - 184))[0]; if (!n) return null; for (const q of HU.list) if (q.team !== 0) q.gone = true; HBESTS.t = 1e12; HSITE.ambT = 1e15;
  const u = HU.cmd; u.x = u.px = n.x; u.y = u.py = n.y + 9; TOWN.snap = 1; HS.gear.t = 0; HWORN.cur = null; for (let i = 0; i < 12; i++) tick(); return [n.x, n.y]; })()""")
t.key('KeyE'); t.step(30); s = t.js(SAID)
t.check('E at ore with no pickaxe: it says so, over the ore', bool(o) and bool(s) and s[0] == 'why' and 'pickaxe' in s[1] and abs(s[2] - o[0]) < 3, [o, s])
t.shot('hearth_plain_ore.png')
t.js("(() => { const u = HU.cmd; u.x = u.px = u.x + 140; })()"); t.step(45)
t.check('walked away from, it is gone at once', not t.js("HWORN.cur && HWORN.cur.id === 'why'"), t.js(SAID))

# ---- a log, and E only tapped
w = t.js("""(() => { const n = HC.nodes.filter(q => q.k === 'log' && hNodeLeft(q) > 2 && !hNodeTown(q) || q.k === 'tree' && hNodeLeft(q) > 2 && !hNodeTown(q)).sort((a, b) => Math.hypot(a.x - hMid(), a.y - 184) - Math.hypot(b.x - hMid(), b.y - 184)); for (const q of HU.list) if (q.team !== 0) q.gone = true;
  for (const q of n) { const u = HU.cmd; u.x = u.px = q.x; u.y = u.py = q.y + 9; u.vx = u.vy = 0; TOWN.snap = 1; HWORN.cur = null; HWD.act = null; for (let i = 0; i < 12; i++) tick(); const N = HWD.near; if (N && N.hold && !N.press && N.gather && N.ref === q) return [q.x, q.y, N.hold]; } return null; })()""")
def held(ticks):
    t.pg.keyboard.down('KeyE'); t.step(ticks); t.pg.keyboard.up('KeyE'); t.step(3); return t.js(SAID)


had = t.js("hPackN()"); s = held(4)
t.check('E tapped at a log, which has to be held: the words say so, over the log', bool(w) and bool(s) and s[0] == 'why' and s[1] == 'hold E' and abs(s[2] - w[0]) < 3 and t.js("hPackN()") == had, [w, s])
t.step(12); t.shot('hearth_plain_hold.png'); t.step(200); s = held(int(w[2] * .6) if w else 40)
t.check('a hold cut short says nothing', not s, [w, s]); t.step(100)
t.pg.keyboard.down('KeyE')
for i in range(300):
    if t.js("hPackN()") > had: break
    t.step(1)
t.step(4); t.pg.keyboard.up('KeyE'); t.step(3); s = t.js(SAID)
t.check('nor does one let go as the next load begins', t.js("hPackN()") > had and not s, [had, t.js("hPackN()"), s])
t.js("HWORN.cur = null"); t.step(30)

# ---- a building in hand, where nothing takes it
t.js("""(() => { const u = HU.cmd; u.x = u.px = hMid() + 30; u.y = u.py = 200; TOWN.snap = 1; for (const r in HS.stock) HS.stock[r] = 0; TOWN.place = { k: 'house' }; for (let i = 0; i < 20; i++) tick(); })()""")
t.pg.mouse.move(420, 300); w = read(); tip = t.js("TOWN.tip && TOWN.tip.map(l => l && l[0])")
t.check('a tent in hand with no wood for it: the line by the pointer is why', any(q.startswith('not enough') for q in w) and 'NOT HERE' not in w, [tip, w[-4:]])
t.shot('hearth_plain_place.png')
t.js("TOWN.place = null")

# ---- the manual, not read yet
g = t.js("[hManNew(), !!SETTINGS.hMan]")
a = [q for q in t.tags() if q[0] == 'btn:manual']; t.press('manual'); o1 = t.js("UI.open"); t.press('close manual')
b = t.js("[hManNew(), !!SETTINGS.hMan]")
t.check('the manual\'s scroll glows until it has been read once', g == [True, False] and bool(a) and o1 == 'hman' and b == [False, True], [g, o1, b])
t.reload()
t.check('and that is kept', t.js("hManNew()") is False, t.js("SETTINGS.hMan"))

# ---- a phone: its own buttons, and nothing of the old game's
t.b.close(); t.pw.stop(); errs = list(t.errs); bad = t.bad
t = Town(size=(844, 390), phone=True, quests=False); t.bad += bad; t.errs += errs
t.step(30)
tags = [q[0] for q in t.tags()]
t.check('a phone, with nobody to command yet: no COMMAND under the map; the book and the war table are there', 'btn:COMMAND' not in tags and 'btn:LEDGER' in tags and 'btn:WAR TABLE' in tags, [q for q in tags if 'COMMAND' in q or 'LEDGER' in q])
t.js("closeUI(); hLedger('quests', 'keys')"); k1 = read()
t.check('QUESTS > TOUCH: the phone\'s buttons, no keys', 'STRIKE' in k1 and 'USE' in k1 and not any(q in k1 for q in ('W A S D', 'LEFT MOUSE', 'TAB', 'ESC')), [q for q in k1 if q.isupper()][:30])
t.shot('hearth_plain_phone_keys.png')
t.js("closeUI(); UI.open = 'pause'; PANEL.tab = 'TOUCH'; render(1); render(1)"); k2 = read(); tags = [q[0] for q in t.tags()]
t.check('the pause menu on a phone: the same buttons, and no FORMS (the old game\'s moves)', 'STRIKE' in k2 and not any(q in k2 for q in ('JUMP', 'LIGHT', 'HEAVY', 'FORMS')) and 'btn:FORMS' not in tags, [[q for q in k2 if q.isupper()][:30], 'btn:FORMS' in tags])
t.js("closeUI()"); t.js("(() => { HS.stock.wood = 8; hRaiseFire(); })()"); t.js(__import__('hearth').GROWN); t.step(30); tags = [q[0] for q in t.tags()]
t.check('with soldiers in the town COMMAND is there', 'btn:COMMAND' in tags, [q for q in tags if q.startswith('btn:')][-8:])
t.js("(() => { for (const u of HU.list) if (u.team !== 0) u.gone = true; HWORN.cur = null; HARMY.wheel = null; hWheelOpen('thumb'); HARMY.wheel.t = 30; HARMY.wheel.foe = null; mouse.y = HARMY.wheel.oy * VS.ui - 400; mouse.x = HARMY.wheel.ox * VS.ui; })()")
k = t.js("HWHEEL[hWheelPick(HARMY.wheel)] && HWHEEL[hWheelPick(HARMY.wheel)][0]"); t.js("(() => { mouse.x = HARMY.wheel.ox * VS.ui + 400; mouse.y = HARMY.wheel.oy * VS.ui - 400; hWheelClose(); })()"); t.step(2); s = t.js(SAID)
t.check('CHARGE with no foe near: it says so', bool(s) and s[0] == 'why' and s[1] == 'no foe near enough', [k, s])
t.done()
