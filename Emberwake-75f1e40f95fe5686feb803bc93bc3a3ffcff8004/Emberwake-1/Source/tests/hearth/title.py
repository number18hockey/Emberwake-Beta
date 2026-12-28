# The home screen: the game's name and a few large words, each of them a button: NEW TOWN for a new visitor; CONTINUE, NEW
# TOWN and YOUR TOWNS once a town is kept; JOIN A FRIEND and HOST A WORLD; at the foot CONTROLS, the manual's scroll and the
# cog of the settings (there is no HOW TO PLAY: kept plain, 63-calm.js). Behind them a wood seen from straight above
# (64-title.js; more of it, and of the page at every size: startpage.py); the page's own flame in the tab. And in the town no
# dock of buttons, at any stage: each page opens by its key (B T K J, M the map).
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town, ON_TITLE, load_again, open_town

t = Town(size=(1280, 720))
t.check('the page carries its own flame as its icon', t.js("!!document.querySelector('link[rel=icon]') && document.querySelector('link[rel=icon]').href.startsWith('data:image/svg+xml')"), t.js("document.querySelector('link[rel=icon]') && document.querySelector('link[rel=icon]').href.slice(0, 40)"))
# back to the title, a town now kept
t.js("G.dirty = true; saveWorld(true)"); t.pg.wait_for_timeout(600)
load_again(t.pg); t.pg.wait_for_function(ON_TITLE, timeout=60000); t.js("render(1); render(1)")
tags = t.js("HITS.filter(h => h.tag).map(h => h.tag)")
t.check('with a town kept, the page offers CONTINUE (its tag has the day), NEW TOWN and YOUR TOWNS', any(x.startswith('btn:CONTINUE: DAY') for x in tags) and 'btn:NEW TOWN' in tags and 'btn:YOUR TOWNS' in tags, tags)
# (a town is truly shared now: JOIN A FRIEND and HOST A WORLD are on the title, a little under the rest)
t.check('JOIN A FRIEND and HOST A WORLD are on the title of the hearth game, and CONTROLS and the manual with them, no HOW TO PLAY', 'btn:JOIN A FRIEND' in tags and 'btn:HOST A WORLD' in tags and 'btn:CONTROLS' in tags and 'btn:manual' in tags and 'btn:HOW TO PLAY' not in tags, tags)
# (7.5: the title says which town is kept: its name, its day, and when it was last played)
kept = t.js("TITLE_HOV.kept")
t.check('the title names the town that is kept, its day, and when it was last played', kept.startswith('Hearthhold') and ', day ' in kept and 'last played just now' in kept, kept)
t.js("SAVE.list.find(m => m.hearth).savedAt = Date.now() - 125000; render(1)")
t.check('two minutes on, it says so', 'last played 2 min ago' in t.js("TITLE_HOV.kept"), t.js("TITLE_HOV.kept"))
t.js("SAVE.list.find(m => m.hearth).savedAt = Date.now() - 3 * 3600000; render(1)"); h3 = t.js("TITLE_HOV.kept")
t.js("SAVE.list.find(m => m.hearth).savedAt = Date.now() - 4 * 86400000; render(1)")
t.check('and hours and days the same way', 'last played 3 h ago' in h3 and 'last played 4 days ago' in t.js("TITLE_HOV.kept"), [h3, t.js("TITLE_HOV.kept")])
subs = t.js("TITLE_SUBS")
t.check('the words under the logo are the hearth\'s, not the old game\'s', subs[0] == 'A FIRE BY THE ROAD' and all('EMBERS' not in s for s in subs), subs)
t.js("for (let i = 0; i < 900 && HTF.up < 0; i++) render(1)"); t.pg.wait_for_timeout(900); t.js("render(1)")   # (its pictures are painted a few milliseconds a frame, and then it comes up)
t.check('a wood seen from straight above lies behind the words: its trees are painted, and hundreds of them stand in view', t.js("HTF.up >= 0 && !HTF.todo.length && HTF.S.length === 30 && HTF.L.length > 200 && hTfMenu(G.state)"), t.js("[HTF.up, HTF.todo.length, HTF.S.length, HTF.L.length, G.state]"))
t.shot('hearth_title_kept.png')
# a new visitor's title: nothing kept
pg2 = t.b.new_context(viewport={'width': 1280, 'height': 720}).new_page()
pg2.on('pageerror', lambda e: t.errs.append('PAGEERROR ' + str(e)))
from where import HEARTH_URL
pg2.goto(HEARTH_URL); pg2.wait_for_function(ON_TITLE, timeout=60000); pg2.evaluate("render(1); render(1)")
tags2 = pg2.evaluate("HITS.filter(h => h.tag).map(h => h.tag)")
t.check('a new visitor sees NEW TOWN, CONTROLS and the manual, and no CONTINUE', 'btn:NEW TOWN' in tags2 and 'btn:CONTROLS' in tags2 and 'btn:manual' in tags2 and not any(x.startswith('btn:CONTINUE') for x in tags2) and 'btn:YOUR TOWNS' not in tags2, tags2)
# a phone's title: the same words, one column
pg3 = t.b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, device_scale_factor=2).new_page()
pg3.on('pageerror', lambda e: t.errs.append('PAGEERROR ' + str(e)))
pg3.goto(HEARTH_URL); pg3.wait_for_function(ON_TITLE, timeout=60000); pg3.evaluate("render(1); render(1)")
tags3 = pg3.evaluate("HITS.filter(h => h.tag).map(h => h.tag)")
t.check('on a phone the same words, in one column', 'btn:NEW TOWN' in tags3 and 'btn:CONTROLS' in tags3 and 'btn:JOIN A FRIEND' in tags3 and 'btn:HOST A WORLD' in tags3 and pg3.evaluate("TITLE_SUBS[0]") == 'A FIRE BY THE ROAD', tags3)
# (and its CONTROLS name what a phone has: the thumb's buttons, each with its word. Not W A S D and SHIFT, which it has not)
ctl3 = pg3.evaluate("""() => { const b = HITS.find(r => r.tag === 'btn:CONTROLS'); if (!b || !b.fn) return null; b.fn(); const seen = [], d = drawText, s = textS;
  drawText = function (c, q) { seen.push(String(q)); return d.apply(this, arguments); }; textS = function (c, q) { seen.push(String(q)); return s.apply(this, arguments); };
  try { render(1); } finally { drawText = d; textS = s; } HCALM.ctl = 0; render(1); return seen; }""")
t.check("on a phone CONTROLS names the thumb's buttons (STICK, STRIKE, ORDERS) with a word for each, and no key that a phone has not", bool(ctl3) and all(k in ctl3 for k in ['STICK', 'STRIKE', 'ORDERS', 'move', 'attack']) and not any(k in ctl3 for k in ['W A S D', 'SHIFT', 'SPACE', 'ESC', 'TAB', 'RIGHT CLICK']), ctl3 and [q for q in ctl3 if q.strip()][:16])
# (and the address's ?together=0 puts the buttons away, for whoever wants the title without them)
pg4 = t.b.new_context(viewport={'width': 1280, 'height': 720}).new_page()
pg4.on('pageerror', lambda e: t.errs.append('PAGEERROR ' + str(e)))
pg4.goto(HEARTH_URL + ('&' if '?' in HEARTH_URL else '?') + 'together=0'); pg4.wait_for_function(ON_TITLE, timeout=60000); pg4.evaluate("render(1); render(1)")
tags4 = pg4.evaluate("HITS.filter(h => h.tag).map(h => h.tag)")
t.check('with ?together=0 on the address JOIN A FRIEND and HOST A WORLD are put away, and CONTROLS stays', 'btn:JOIN A FRIEND' not in tags4 and 'btn:HOST A WORLD' not in tags4 and 'btn:CONTROLS' in tags4, tags4)
pg4.close()
pg3.screenshot(path=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'screenshots', 'hearth_title_phone.png'))
# (a town whose save cannot be read: said, on YOUR TOWNS, and nothing is written over it. It opened as a new town without a
# word, and that town's first save put the old one out of the list)
sv = t.js("""(() => { const m = SAVE.list.find(m => m.hearth), k = profileKey('w.' + m.id), s = LS.get(k); LS.set(k, s.slice(0, s.length >> 1)); return { id: m.id, k, s, half: s.length >> 1, list: LS.get(profileKey('index')) }; })()""")
b = [q for q in t.tags() if q[0].startswith('btn:CONTINUE')]
t.click(b[0][1], b[0][2]); t.pg.wait_for_function("G.state !== 'title' && G.state !== 'loading'", timeout=60000); t.pg.wait_for_timeout(300); t.js("G.manual = true; render(1); render(1)")
LINE = """(() => { const got = []; for (const n of ['drawText', 'textS', 'textO', 'textC']) { const f = window[n]; window['__' + n] = f; window[n] = function (c, s) { got.push(String(s)); return f.apply(this, arguments); }; } render(1); for (const n of ['drawText', 'textS', 'textO', 'textC']) window[n] = window['__' + n]; return got.join(' '); })()"""
r = t.js("(k => [G.state, SAVE.list.map(m => m.id), (LS.get(k) || '').length])(%s)" % json.dumps(sv['k'])); w = t.js(LINE)
t.check("a town whose save can't be read: YOUR TOWNS opens and says so; no new town is made", r[0] == 'worlds' and r[1] == [sv['id']] and 'Hearthhold could not be opened. Nothing was written over it.' in w, [r, w[:300]])
t.check('and what was saved is as it was, to the letter', r[2] == sv['half'] and t.js("LS.get(%s)" % json.dumps(sv['k'])) == sv['s'][:sv['half']], [r[2], sv['half']])
t.shot('hearth_title_unread.png')
L = [q for q in t.tags() if q[0].startswith('btn:LOAD') or q[0].startswith('btn:PLAY')]
if L: t.click(L[0][1], L[0][2]); t.pg.wait_for_timeout(700); t.pg.wait_for_function("G.state !== 'loading'", timeout=60000); t.js("render(1); render(1)")
r = t.js("(k => [G.state, SAVE.list.map(m => m.id), (LS.get(k) || '').length])(%s)" % json.dumps(sv['k'])); w = t.js(LINE)
t.check('LOAD there says the same, and keeps the town on the list', bool(L) and r[0] == 'worlds' and r[1] == [sv['id']] and r[2] == sv['half'] and 'could not be opened' in w, [L[:1], r, w[:200]])
t.js("menuBack(); render(1)"); t.js("G.state = 'worlds'; render(1)"); w = t.js(LINE)
t.check('gone back and come again, the line is gone', 'could not be opened' not in w, w[:200])
t.js("(([k, s]) => { LS.set(k, s); G.state = 'title'; UI.open = null; G.menuNote = ''; return 1; })(%s)" % json.dumps([sv['k'], sv['s']])); t.js("render(1); render(1)")
# CONTINUE opens the kept town; NEW TOWN a new one
b = [q for q in t.tags() if q[0].startswith('btn:CONTINUE')]
t.click(b[0][1], b[0][2]); t.pg.wait_for_function("G.state === 'play' && !!HS", timeout=60000); t.js("G.manual = true")
t.check('CONTINUE opens the town that was kept', t.js("[G.state, WORLD.hearth, SAVE.list.filter(m => m.hearth).length]") == ['play', 1, 1], t.js("[G.state, WORLD.hearth, SAVE.list.length]"))

# ---------------- no dock: each page by its key ----------------
# (the town grown stage by stage, the dock looked for at each: the fire lit, the first person in, the campfire, a drill
# yard, day 2. Then B T K J and M, each from the open town)
def dock():
    t.js("render(1); render(1)"); return sorted(q[0] for q in t.tags() if q[0].startswith('btn:dock '))
seen = [dock()]
t.js("HS.pack.wood = 8; HU.cmd.x = hMid() + 12; HU.cmd.y = HPLAN.fire + 14; hNearScan(); pressed.KeyE = true; keys.KeyE = true; tick(); pressed.KeyE = false; keys.KeyE = false"); t.step(40); seen.append(dock())
t.js("hFolkCome(); hAssign()"); t.step(31); seen.append(dock())
t.js("HS.fire = 2; HS.fuel = 1; HS.stock.wood = 60; HS.stock.stone = 60"); t.step(31); seen.append(dock())
t.js("HS.lots['2n'] = { k: 'barracks', lv: 1, up: 0, b: 0, seed: 1, acc: 0 }; hBlockKey()"); t.step(31); seen.append(dock())
t.js("HS.day = 2"); t.step(31); seen.append(dock())
t.check('no dock of buttons at any stage: a cold hearth, the fire lit, the first person, the campfire, a drill yard, day 2', all(s == [] for s in seen) and t.js("HS.fire") >= 1, seen)
opened = []
for key, want in [('KeyB', ['town', 'build']), ('KeyT', ['town', 'town']), ('KeyK', ['town', 'army']), ('KeyJ', ['town', 'quests']), ('KeyM', ['wartable'])]:
    t.js("closeUI(); render(1)"); t.key(key); t.step(2)
    o = t.js("[UI.open, HLED.tab]"); opened.append([key, o, want])
t.js("closeUI(); render(1); render(1)")
t.check('each page opens by its key: B BUILD, T TOWN, K ARMY, J QUESTS, M the map', all(o[1][:len(o[2])] == o[2] for o in opened), opened)
t.shot('hearth_title_town.png')
t.done()
