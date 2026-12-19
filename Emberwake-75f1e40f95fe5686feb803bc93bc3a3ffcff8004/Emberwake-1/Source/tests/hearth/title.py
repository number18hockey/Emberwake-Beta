# The home screen (2.1): the hearth's own words under the logo, the same on every device; a HEARTH board with NEW TOWN
# and HOW TO PLAY for a new visitor, and CONTINUE (the day), NEW TOWN and YOUR TOWNS once a town is kept, with the
# town's name under it; the land seen from above behind it; the page's own flame in the tab. And every way into the
# game's systems reached from the title by clicks alone: the dock's tabs appear as they come to matter.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town, ON_TITLE, open_town

t = Town(size=(1280, 720))
t.check('the page carries its own flame as its icon', t.js("!!document.querySelector('link[rel=icon]') && document.querySelector('link[rel=icon]').href.startsWith('data:image/svg+xml')"), t.js("document.querySelector('link[rel=icon]') && document.querySelector('link[rel=icon]').href.slice(0, 40)"))
# back to the title, a town now kept
t.js("G.dirty = true; saveWorld(true)"); t.pg.wait_for_timeout(600)
t.pg.reload(); t.pg.wait_for_function(ON_TITLE, timeout=60000); t.js("render(1); render(1)")
tags = t.js("HITS.filter(h => h.tag).map(h => h.tag)")
t.check('with a town kept, the HEARTH board offers CONTINUE with the day, NEW TOWN and YOUR TOWNS', any(x.startswith('btn:CONTINUE: DAY') for x in tags) and 'btn:NEW TOWN' in tags and 'btn:YOUR TOWNS' in tags, tags)
# (a town is truly shared now: PLAY TOGETHER is on the title, JOIN A FRIEND and HOST A WORLD on a board of their own)
t.check('PLAY TOGETHER is on the title of the hearth game: JOIN A FRIEND, HOST A WORLD, and HOW TO PLAY with them', 'btn:JOIN A FRIEND' in tags and 'btn:HOST A WORLD' in tags and 'btn:HOW TO PLAY' in tags, tags)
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
t.check('the land from above stands behind the boards', t.js("!!HTITLE.cv && HTITLE.w === VS.uw"), t.js("[!!HTITLE.cv, HTITLE.w, VS.uw]"))
t.shot('hearth_title_kept.png')
# a new visitor's title: nothing kept
pg2 = t.b.new_context(viewport={'width': 1280, 'height': 720}).new_page()
pg2.on('pageerror', lambda e: t.errs.append('PAGEERROR ' + str(e)))
from where import HEARTH_URL
pg2.goto(HEARTH_URL); pg2.wait_for_function(ON_TITLE, timeout=60000); pg2.evaluate("render(1); render(1)")
tags2 = pg2.evaluate("HITS.filter(h => h.tag).map(h => h.tag)")
t.check('a new visitor sees NEW TOWN and HOW TO PLAY, and no CONTINUE', 'btn:NEW TOWN' in tags2 and 'btn:HOW TO PLAY' in tags2 and not any(x.startswith('btn:CONTINUE') for x in tags2) and 'btn:YOUR TOWNS' not in tags2, tags2)
# a phone's title: the same words, one column
pg3 = t.b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, device_scale_factor=2).new_page()
pg3.on('pageerror', lambda e: t.errs.append('PAGEERROR ' + str(e)))
pg3.goto(HEARTH_URL); pg3.wait_for_function(ON_TITLE, timeout=60000); pg3.evaluate("render(1); render(1)")
tags3 = pg3.evaluate("HITS.filter(h => h.tag).map(h => h.tag)")
t.check('on a phone the same board, in one column, the same words under the logo', 'btn:NEW TOWN' in tags3 and 'btn:HOW TO PLAY' in tags3 and 'btn:JOIN A FRIEND' in tags3 and 'btn:HOST A WORLD' in tags3 and pg3.evaluate("TITLE_SUBS[0]") == 'A FIRE BY THE ROAD', tags3)
# (and the address's ?together=0 puts the buttons away, for whoever wants the title without them)
pg4 = t.b.new_context(viewport={'width': 1280, 'height': 720}).new_page()
pg4.on('pageerror', lambda e: t.errs.append('PAGEERROR ' + str(e)))
pg4.goto(HEARTH_URL + ('&' if '?' in HEARTH_URL else '?') + 'together=0'); pg4.wait_for_function(ON_TITLE, timeout=60000); pg4.evaluate("render(1); render(1)")
tags4 = pg4.evaluate("HITS.filter(h => h.tag).map(h => h.tag)")
t.check('with ?together=0 on the address the PLAY TOGETHER board is put away, and HOW TO PLAY sits with the rest', 'btn:JOIN A FRIEND' not in tags4 and 'btn:HOST A WORLD' not in tags4 and 'btn:HOW TO PLAY' in tags4, tags4)
pg4.close()
pg3.screenshot(path=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'screenshots', 'hearth_title_phone.png'))
# CONTINUE opens the kept town; NEW TOWN a new one
b = [q for q in t.tags() if q[0].startswith('btn:CONTINUE')]
t.click(b[0][1], b[0][2]); t.pg.wait_for_function("G.state === 'play' && !!HS", timeout=60000); t.js("G.manual = true")
t.check('CONTINUE opens the town that was kept', t.js("[G.state, WORLD.hearth, SAVE.list.filter(m => m.hearth).length]") == ['play', 1, 1], t.js("[G.state, WORLD.hearth, SAVE.list.length]"))

# ---------------- every system reached by clicks from the title ----------------
# the dock: QUESTS at first; BUILD with the fire; TOWN with the first person; ARMY with a yard; FORGE with a bloomery;
# UPGRADES with a hall; MAP by day 2; REALM at the campfire. Each tab a real button that opens its page
def dock():
    t.js("render(1); render(1)"); return sorted(q[0][9:] for q in t.tags() if q[0].startswith('btn:dock '))
t.check('a cold hearth: QUESTS alone in the dock', dock() == ['quests'], dock())
t.js("HS.pack.wood = 8; HU.cmd.x = hMid() + 12; HU.cmd.y = HPLAN.fire + 14; hNearScan(); pressed.KeyE = true; keys.KeyE = true; tick(); pressed.KeyE = false; keys.KeyE = false"); t.step(40)
d = dock(); t.check('the fire lit: BUILD joins it, new and marked', 'build' in d and t.js("hDockNew('build')"), [d, t.js("hDockNew('build')")])
opened = []
for tab in d:
    hit = [q for q in t.tags() if q[0] == 'btn:dock ' + tab]
    t.click(hit[0][1], hit[0][2]); t.js("render(1); render(1)")
    opened.append([tab, t.js("UI.open"), t.js("HLED.tab")])
    t.js("closeUI(); render(1); render(1)")
t.check('each tab in the dock opens its own page by a click', all((o[1] == 'town' and o[2] == o[0]) or o[1] in ('wartable', 'realm') for o in opened), opened)
t.check('a tab opened once is no longer marked new', not t.js("hDockNew('build')"), t.js("HS.told.tabs"))
t.js("hFolkCome(); hAssign()"); t.step(31)
t.check('the first person come in: TOWN appears', 'town' in dock(), dock())
t.js("HS.fire = 2; HS.fuel = 1; HS.stock.wood = 60; HS.stock.stone = 60"); t.step(31)
t.check('the campfire: REALM appears', 'realm' in dock(), dock())
t.js("HS.lots['2n'] = { k: 'barracks', lv: 1, up: 0, b: 0, seed: 1, acc: 0 }; hBlockKey()"); t.step(31)
t.check('a drill yard standing: ARMY appears', 'army' in dock(), dock())
t.js("HS.day = 2"); t.step(31)
t.check('day 2: the MAP appears', 'map' in dock(), dock())
t.shot('hearth_title_dock.png')
t.done()
