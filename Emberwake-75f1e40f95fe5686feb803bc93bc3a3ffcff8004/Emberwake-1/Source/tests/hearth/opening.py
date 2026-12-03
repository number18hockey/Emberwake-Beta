# The page opens straight on your town: a cold hearth, nothing in your pack, and a road to scavenge.
# Light the fire, raise the first roof, see someone come in, and find it all still there after closing the page.
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

t = Town()
s = t.js("({state: G.state, hearth: WORLD.hearth, view: TOWN.view, fire: HS.fire, stock: HRES.map(r => HS.stock[r]), pack: inv.filter(Boolean).length, folk: HS.folk.length, goal: hGoal().t, home: hAtHome(G.p.x + 3)})")
t.check('the page opens on the town, seen from above', s['state'] == 'play' and s['hearth'] == 1 and s['view'] == 'over' and s['home'], s)
t.check('you start with nothing: a cold hearth, an empty store, an empty pack, nobody', s['fire'] == 0 and sum(s['stock']) == 0 and s['pack'] == 0 and s['folk'] == 0, s)
t.check('the first thing asked of you is wood', 'WOOD' in s['goal'], s['goal'])
t.step(3); t.shot('hearth_opening_plan.png')

# the old game is still in the build, behind ?classic
c = t.other('?classic')
c.wait_for_function("typeof G !== 'undefined' && G.state !== 'loading' && G.state !== 'boot'", timeout=60000)
cs = c.evaluate("({state: G.state, hs: !!HS})")
t.check('?classic opens the original sign-in board, with no town', cs['state'] == 'accounts' and not cs['hs'], cs)
c.close()

# down into the street, and out to the wreck past the east lamp
t.key('Tab'); t.step(20)
t.check('TAB walks you down into the street', t.js("TOWN.view") == 'walk')
t.js("(() => { const s = hSite('a'); G.p.x = s.tx * T - 10; streamTo(G.p.x, true); G.p.y = (groundAt(s.tx) - 3) * T; G.p.px = G.p.x; G.p.py = G.p.y; snapCam(); })()")
t.step(40)
lab = t.js("(() => { const n = nearestInteract(); return n ? n.label : null; })()")
t.check('the wreck by the road can be scavenged', bool(lab) and 'scavenge' in lab, lab)
t.js("keys.KeyF = true; pressed.KeyF = true;"); t.step(330); t.js("keys.KeyF = false;"); t.step(90)
got = t.js("({pack: inv.filter(Boolean).map(s => s.id + ' x' + s.n), wood: hCarried('wood'), left: hSiteLeft(hSite('a'))})")
t.check('holding F goes through it a handful at a time, and what it gives is wood for the town', got['wood'] > 0 and len(got['pack']) > 0 and got['left'] < 6, got)
t.shot('hearth_opening_scavenge.png')

# home, and the spark
t.js("(() => { addItem('stick', 8); G.p.x = hMid() - 3; G.p.px = G.p.x; G.p.y = hGround() - 21; G.p.py = G.p.y; snapCam(); })()"); t.step(10)
lab = t.js("(() => { const n = nearestInteract(); return n ? n.label : null; })()")
t.check('at the cold stones F offers a spark', bool(lab) and 'spark' in lab, lab)
r = t.js("(() => { const ok = hRaiseFire(); return {ok, fire: HS.fire, reach: hReach(), banner: G.banner && G.banner.text}; })()")
t.check('six wood from your pack lights the hearth, and its light is ground you hold', r['ok'] and r['fire'] == 1 and r['reach'] == 1, r)
t.check('beyond the light nothing can be built', t.js("hWhyNot('3n', 'house')") != '' and t.js("hWhyNot('-1n', 'house')") in ('', 'not enough wood'))

# the first roof, and the first to come in from the road
t.js("(() => { HS.stock.wood = 30; G.says = []; G.sayCur = null; })()")
t.check('a tent and a stockpile are marked out', t.js("[hBuild('-1n', 'house'), hBuild('1n', 'store')]") == [True, True])
t.check('they go up by themselves, one at a time', t.until("HS.lots['-1n'].lv === 1 && HS.lots['1n'].lv === 1", 6000), t.js("HS.lots"))
t.check('someone sees the light and walks in', t.until("HS.folk.length >= 1", 8000), t.js("HS.come"))
t.key('Tab'); t.step(30); t.shot('hearth_opening_first_roof.png')

# closing the page loses nothing
before = t.js("(() => { saveWorld(1); return {fire: HS.fire, lots: Object.keys(HS.lots).sort().join(), folk: HS.folk.map(f => f.n).sort().join(), wood: Math.round(HS.stock.wood)}; })()")
t.pg.wait_for_timeout(1500); t.reload(); t.step(3)
after = t.js("({fire: HS.fire, lots: Object.keys(HS.lots).sort().join(), folk: HS.folk.map(f => f.n).sort().join(), wood: Math.round(HS.stock.wood), list: SAVE.list.filter(m => m && m.hearth).length})")
t.check('the town is there again when the page is opened again', all(after[k] == before[k] for k in before) and after['list'] == 1, [before, after])
t.done()
