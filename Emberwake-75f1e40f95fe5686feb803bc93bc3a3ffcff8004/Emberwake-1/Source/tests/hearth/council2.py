# The council said one way, and the small panel fixes (brief 5.10, 5.13). Reached as a player reaches them: buildings
# chosen with the mouse in the world, the ledger's keys and its own buttons; the town itself is set up by hand.
#   - the council's idle line is the same on its card and on UPGRADES, with the true reason: nothing you can afford, the
#     cheapest thing and what it costs against what the store has; QUESTS says it short of the numbers; never '1 things'
#   - how long the council and a drill have to go is said as the day says it, never in hours
#   - the toast that the council has learned a thing comes as it is learned, or not at all (never late, behind a card)
#   - a yard's rate is said a day, on its card, its RAISE and the stores alike
#   - a prospect pit's card shows it on its ground, not as a speck at the foot of an empty box
#   - a field far south of the road, a drill yard (a press on its straw men, in front of it) and a building pressed just
#     off its edge each open their card with a click; the view holds still while the pointer is on a building
#   - BUILDINGS in TOWN lists them all, and opens the hearth's card as well as any other
import os, sys, re
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'helpers'))
from hearth import Town

DRAWN = """(() => { if (!window.__dt) { window.__dt = drawText; window.__ts = textS; drawText = function (c, s, ...a) { if (window.__on) window.__got.push(String(s)); return window.__dt.call(this, c, s, ...a); }; textS = function (c, s, ...a) { if (window.__on) window.__got.push(String(s)); return window.__ts.call(this, c, s, ...a); }; } window.__got = []; window.__on = 1; render(1); render(1); window.__on = 0; return window.__got; })()"""
# (a poor store: what the town brings in meanwhile is taken away again, so the words read are the words meant)
POOR = "Object.assign(HS.stock, { wood: 7, stone: 3, iron: 2, planks: 0, blocks: 0, steel: 0, ember: 0, ore: 0 })"
# (a point of the world on the page)
AT = "(([x, y]) => [Math.round((x - TOWN.vl) * TOWN.z), Math.round((y - TOWN.vt) * TOWN.z)])"

t = Town(pov='free')   # (the view leans after what it follows, and back: the point of view FREE, as the settings set it. 82-camera.js)
t.grow(); t.step(30)
# (a council hall, a field far down the south side, a prospect pit; the town past its first minutes, so a toast has room)
t.js("""(() => { HS.fire = 5; HS.fuel = 1; G.played = 1e6; for (const r of HS.rivals) hTruce(r, 60);
  const L = (k, kind, lv) => { HS.lots[k] = { k: kind, lv, up: 0, b: 0, seed: 5, acc: 0 }; delete HS.ruins[k]; };
  L('-4n', 'council', 1); L('4s', 'farm', 1); L('-3s', 'mine', 1); HS.res = null; HS.tech = {};
  Object.assign(HS.stock, { wood: 7, stone: 3, food: 300, iron: 2, planks: 0, blocks: 0, steel: 0, ember: 0, ore: 0 });
  hAssign(); hDirty(); G.says = []; G.sayCur = null; HUI.toasts.length = 0; })()""")
t.step(30)

def tag(name):
    at = [q for q in t.tags() if q[0] == name]
    return at[-1] if at else None

def press(name):
    t.look(); q = tag(name)
    if q:
        t.pg.mouse.move(q[1], q[2]); t.js("render(1); render(1)"); t.click(q[1], q[2])
    return bool(q)

def settle(n):
    # (time passes a frame at a time: the view eases after the warden and the pointer on each frame drawn)
    t.js("(n => { for (let i = 0; i < n; i++) { tick(); render(1); } })(%d)" % n)

def stand(x, y):
    # (the warden stands there, and the view comes round to them. Whoever means harm and stood in sight of the spot is
    # taken out of the world first: in some worlds the home ruin lies just south of the town, and its husks see a warden
    # on the far fields. With foes near, a press on a building chooses nothing (15-warden.js hWorldClick): that is the
    # game's own rule, said over the building, and no matter of these checks. The warden looks round for danger every few
    # ticks, so it is gone by the time the view has settled)
    t.js("(([x, y]) => { const u = HU.cmd; u.x = u.px = x; u.y = u.py = y; u.path = null; u.mx = null; u.st = 'idle'; for (let i = 0; i < 60; i++) { const f = hFoeNear(u, 400); if (!f) break; f.gone = true; } })(%s)" % [x, y])
    settle(90)

def aim(wx, wy):
    # (the pointer onto a point of the world, as a hand brings it there: the view leans after the pointer, so it is
    # brought again where the point has gone, until it is under it)
    p = None
    for i in range(6):
        q = t.js(AT + "(%s)" % [wx, wy])
        if p == q:
            break
        p = q; t.pg.mouse.move(p[0], p[1]); settle(60)
    return p

def pick(wx, wy):
    p = aim(wx, wy); t.click(p[0], p[1]); t.step(2); t.js("render(1); render(1)")
    return t.js("TOWN.sel")

def flat(seen):
    return ' '.join(seen)

# ---------------- the council, idle: the same words, and the true reason, everywhere ----------------
say = t.js("(%s, hCouncilIdle()[0])" % POOR)
m = re.match(r'nothing you can afford: the cheapest is (.+) \((.+)\)$', say)
short = t.js("hCouncilIdle()[2]")
t.check('with a poor store the council says nothing can be afforded, and names the cheapest thing and what it lacks', bool(m) and 'you have 7' in say, say)
r = t.js("""(() => { const sum = T => HCOST.reduce((a, r, k) => a + ((T.c && T.c[k]) | 0), 0), open = HTECH.filter(T => /^not enough /.test(hResearchWhy(T))).sort((a, b) => sum(a) - sum(b)); return open.length ? open[0].n : null; })()""")
t.check('the thing it names is the cheapest of those only the store keeps from it', bool(m) and m.group(1) == r, [say, r])
c = t.js("hLotRect('-4n')")
stand(c[0] + c[2] / 2, c[1] + c[3] + 14)
sel = pick(c[0] + c[2] / 2, c[1] + c[3] / 2)
t.js(POOR); seen = flat(t.js(DRAWN))
t.check("the council hall's card, opened with a click, says it so", sel == '-4n' and say in seen, [sel, say, seen[:300]])
t.shot('hearth_council2_card.png')
t.js("TOWN.sel = null"); t.key('KeyU'); t.step(2)
t.js(POOR); seen = flat(t.js(DRAWN))
t.check('UPGRADES says it in the same words', t.js("[UI.open, HLED.tab]") == ['town', 'upgrades'] and say in seen, [t.js("[UI.open, HLED.tab]"), seen[:300]])
t.shot('hearth_council2_upgrades.png')
press('btn:tab quests')
t.js(POOR); seen = flat(t.js(DRAWN))
t.check('QUESTS says it too, short of the numbers, and leads to UPGRADES', t.js("HLED.tab") == 'quests' and say.startswith(short) and ('The council sits idle: ' + short + '.') in seen and tag('btn:advice council') is not None, [t.js("HLED.tab"), short, seen[:400]])
t.key('Escape'); t.step(2)

# one thing it could learn, and then more: never '1 things'
one = t.js("""(() => { %s; const sum = T => HCOST.reduce((a, r, k) => a + ((T.c && T.c[k]) | 0), 0), T = HTECH.filter(T => /^not enough /.test(hResearchWhy(T))).sort((a, b) => sum(a) - sum(b))[0];
  HCOST.forEach((r, k) => { HS.stock[r] = Math.max(HS.stock[r], (T.c && T.c[k]) | 0); }); return [T.n, HTECH.filter(T => !hResearchWhy(T)).length, hCouncilIdle()[0]]; })()""" % POOR)
t.check("with one thing in reach it says 'one thing it could learn now', and names it", one[1] != 1 or one[2] == 'one thing it could learn now: ' + one[0], one)
many = t.js("(() => { Object.assign(HS.stock, { wood: 400, stone: 400, food: 400, iron: 200, planks: 200, blocks: 200, steel: 100, ember: 100 }); return [HTECH.filter(T => !hResearchWhy(T)).length, hCouncilIdle()[0]]; })()")
t.check('with more it says how many, and never "1 things"', many[0] > 1 and many[1] == '%d things it could learn now: choose one' % many[0], many)
t.key('KeyU'); t.step(2)
seen = flat(t.js(DRAWN))
t.check('nowhere does the council say "1 things"', '1 things' not in seen and many[1] in seen, seen[:300])
t.key('Escape'); t.step(2)

# ---------------- how long it has to go, as the day says it ----------------
t.js("HS.res = { id: '%s', p: .4 }; G.clock = .3" % t.js("HTECH.find(T => !hResearchWhy(T)).id"))
sel = pick(c[0] + c[2] / 2, c[1] + c[3] / 2)
seen = t.js(DRAWN)
when = [s for s in seen if s.startswith('done ') or s == 'nearly done']
t.check('the council, learning, says when it will be done as the day says it, not in hours', sel == '-4n' and when and not any('hour' in s for s in seen), [sel, when])
t.js("TOWN.sel = null"); t.key('KeyU'); t.step(2)
seen = t.js(DRAWN)
t.check('and UPGRADES says it the same way', any(s in seen for s in when) and not any('hour' in s for s in seen), [s for s in seen if 'done' in s][:4])
t.key('Escape'); t.step(2)
t.js("HS.sq[0].dt = 2; HS.sq[0].dp = .3")
t.key('KeyK'); t.step(2); press('btn:sec squads')
seen = t.js(DRAWN)
t.check('a squad at its drill says when the drill is done as the day says it, not in hours', 'DRILLING: ' + t.js("HDRILL[2].n") in seen and any(s.startswith('done ') for s in seen) and not any('hour' in s for s in seen), [s for s in seen if 'DRILL' in s or 'done' in s][:6])
t.shot('hearth_council2_drill.png')
t.key('Escape'); t.step(2); t.js("HS.sq[0].dt = 0; HS.sq[0].dp = 0")

# ---------------- the toast comes as the thing is learned, or not at all ----------------
# (once whatever else had the screen is done: a banner, a card)
t.until("!hMsgBusy() && !G.sayCur", 6000, 10)
t.js("HS.res.p = .99999; HUI.toasts.length = 0; TOWN.feed.length = 0")
learnt = t.until("!HS.res", 600, 1)
t.step(60)
q = t.js("[HMSG.toastOn, (HUI.toasts[0] || {}).title, (HUI.toasts[0] || {}).t | 0]")
t.check('the council learns it, and the toast is up within a second of it', learnt and q[0] == 1 and q[2] > 0, q)
t.shot('hearth_council2_toast.png')
nxt = t.js("(() => { HUI.toasts.length = 0; const T = HTECH.find(T => !hResearchWhy(T)); HS.res = { id: T.id, p: .99999 }; return T.n; })()")
t.js("hTell('A CARD TO READ', HUI.gold, [['something else has the screen', HUI.paper]], 0, { stay: 1 })")
t.until("!HS.res", 600, 1)
feed = t.js("TOWN.log.slice(0, 4).map(e => e.text)")
t.check('learned while a card has the screen: the feed has it at once', any(nxt.lower() in s for s in feed), [nxt, feed])
t.step(int(t.js("BALANCE_CONFIG.msg.now")) + 60)
t.js("TOWN.report = null; TOWN.repq = []")
t.step(120)
seen = t.js("HUI.toasts.map(q => q.title)")
t.check('and its toast is not told late, once the card is gone', nxt not in seen, [nxt, seen])

# ---------------- a yard's rate, a day everywhere ----------------
f = t.js("hLotRect('4s')")
stand(f[0] + f[2] / 2, max(f[1] + f[3] + 60, t.js("HPLAN.s") + 100))
far = t.js("[HU.cmd.y, Math.abs(HU.cmd.y - 184) >= 150]")
sel = pick(f[0] + f[2] / 2, f[1] + f[3] / 2)
t.check('a field far down the south side, the warden on its ground well south of the road, opens its card with a click', sel == '4s' and far[1], [sel, far, f, 'foes near: %d' % t.js("HWD.danger")])
seen = t.js(DRAWN)
t.check("its card says what it brings in a day", any(re.search(r'food a day', s) for s in seen), [s for s in seen if 'food' in s][:4])
q = tag('btn:raise')
if q:
    t.pg.mouse.move(q[1], q[2]); t.step(3)
tip = flat(str(l[0]) for l in (t.js("TOWN.tip") or []))
t.check('its RAISE says the rate a day too, never an hour', q is not None and 'day' in tip and 'hour' not in tip, [q is not None, tip[:300]])
t.js("TOWN.sel = null"); t.step(3)

# ---------------- the prospect pit on its ground ----------------
p = t.js("hLotRect('-3s')")
stand(p[0] + p[2] / 2, p[1] + p[3] + 14)
# (what the card's picture box holds, read off the canvas it is drawn on, just after it is drawn)
t.js("""(() => { if (!window.__cp) { window.__cp = hCardPic; hCardPic = function (c, s, x, y, w, h) { const r = window.__cp.call(this, c, s, x, y, w, h), M = c.getTransform(), at = (px, py) => { const q = M.transformPoint({ x: px, y: py }); return Array.from(c.getImageData(Math.floor(q.x), Math.floor(q.y), 1, 1).data.slice(0, 3)); };
  window.__pic = { sky: at(x + 2, y + 2), ground: at(x + 2, y + h - 3), box: [x, y, w, h] }; return r; }; } window.__pic = null; })()""")
sel = pick(p[0] + p[2] / 2, p[1] + p[3] / 2)
t.js("render(1)")
pix = t.js("window.__pic")
t.check("a prospect pit's card shows it under the sky, on a strip of ground, filling its frame", sel == '-3s' and pix and pix['sky'] == [27, 24, 40] and pix['ground'] == [36, 48, 25], [sel, pix])
t.shot('hearth_council2_pit.png')
t.js("TOWN.sel = null"); t.step(3)

# ---------------- the drill yard, and a press just off a building ----------------
t.js("HS.lots['2n'].lv = 1; hDirty()")
b = t.js("hLotRect('2n')")
stand(b[0] + b[2] / 2 + 40, b[1] + b[3] + 30)
sel = pick(b[0] + b[2] / 2, b[1] + b[3] + 12)
t.check('a press on the drill yard\'s ground in front of it, where its straw men stand, opens its card', sel == '2n' and t.js("hPlanAt(%s, %s)" % (b[0] + b[2] / 2, b[1] + b[3] + 12)) != '2n', [sel, b])
t.shot('hearth_council2_drillyard.png')
t.js("TOWN.sel = null"); t.step(3)
h = t.js("hLotRect('1n')")
stand(h[0] + h[2] / 2, h[1] + h[3] + 20)
sel = pick(h[0] + h[2] / 2, h[1] - 3)
t.check('a press just off the edge of a building still finds it', sel == '1n' and t.js("hPlanAt(%s, %s)" % (h[0] + h[2] / 2, h[1] - 3)) != '1n', [sel, h])
t.js("TOWN.sel = null"); t.step(3)
# (the pointer on a building, then moved a little across it: the view does not lean after it, so the building stays under it)
p0 = aim(h[0] + h[2] / 2 - 6, h[1] + h[3] / 2)
v0 = t.js("[TOWN.vl, TOWN.vt, TOWN.hoverKey]")
t.pg.mouse.move(p0[0] + 40, p0[1] + 10); settle(90)
v1 = t.js("[TOWN.vl, TOWN.vt, TOWN.hoverKey]")
t.check('the view holds still while the pointer is on a building', v0[2] == '1n' and v1[2] == '1n' and abs(v0[0] - v1[0]) < .5 and abs(v0[1] - v1[1]) < .5, [v0, v1])
t.pg.mouse.move(640, 700); settle(90)
v2 = t.js("[TOWN.vl, TOWN.vt, TOWN.hoverKey]")
t.check('and leans after it again once it leaves', v2[2] != '1n' and max(abs(v2[0] - v1[0]), abs(v2[1] - v1[1])) > 2, [v1, v2])

# ---------------- BUILDINGS: every one, the hearth's too ----------------
t.key('KeyT'); t.step(2); press('btn:sec buildings')
names = sorted(q[0][9:] for q in t.tags() if q[0].startswith('btn:card '))
want = sorted(['0p'] + t.js("Object.keys(HS.lots)"))
t.check('BUILDINGS lists every building, the hearth with them', names == want, [names, want])
press('btn:card 0p')
t.check("and the hearth's card opens from it", t.js("[UI.open, TOWN.sel]") in ([None, '0p'], ['', '0p']), t.js("[UI.open, TOWN.sel]"))

t.done()
