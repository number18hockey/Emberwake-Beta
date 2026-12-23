# The jobs board (brief 5.3, 5.4, 5.21): TOWN > PEOPLE lists every yard with its hands and its open places, and each of
# the town's people as a row that can be moved, freed, drafted or followed. Everything here is reached the way a player
# reaches it: the L key, and presses on the board's own buttons; the town itself is set up by hand.
#   - from PEOPLE alone, without walking, a smith goes to the field and a woodcutter is drafted, and nobody else moves,
#     then or for half a minute after; the feed says who went where
#   - MORE HANDS with nobody idle moves exactly one person, from the least needed trade, within 2 s, and the feed names
#     who and from where; on the card as on the board
#   - every yard's card at its cap says so; one freed stands free and stays free; newcomers go where they are told to
#   - the order of the yards can be changed, and MORE HANDS takes from the bottom of it
#   - a building with no hands is marked UNWORKED on the board and on the stores page (kept plain, 63-calm.js: not
#     over it out in the world); a trade that feeds the
#     town with nobody at it is a red line
#   - the pointer on somebody's row: a line says what they are like, and how content they are and why (their name and
#     what they are doing stand on the row already)
#   - the eye follows one of the town until the warden walks off; what the board keeps comes back from a save
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'helpers'))
from hearth import Town, TIP

DRAWN = """(() => { if (!window.__dt) { window.__dt = drawText; window.__ts = textS; drawText = function (c, s, ...a) { if (window.__on) window.__got.push(String(s)); return window.__dt.call(this, c, s, ...a); }; textS = function (c, s, ...a) { if (window.__on) window.__got.push(String(s)); return window.__ts.call(this, c, s, ...a); }; } window.__got = []; window.__on = 1; render(1); render(1); window.__on = 0; return window.__got; })()"""
JOBS = "(() => { const o = {}; for (const f of HS.folk) o[f.n] = (f.job || '') + (f.draft ? '+draft' : '') + (f.free ? '+free' : ''); return o; })()"
FEED = "TOWN.log.slice(0, 12).map(e => e.text)"

t = Town()
t.grow(); t.step(30)
# (a town with a field, a bloomery, a woodcutters' camp and a stonecutters' yard: one farmer and a place left empty at the
# field, two of everything else. Nobody idle)
t.js("""(() => { HS.fire = 5; HS.fuel = 1; Object.assign(HS.stock, { wood: 400, stone: 300, food: 300, iron: 60, ember: 30, ore: 40 });
  const L = (k, kind, lv) => { HS.lots[k] = { k: kind, lv, up: 0, b: 0, seed: 5, acc: 0 }; delete HS.ruins[k]; };
  L('3s', 'farm', 1); L('4n', 'forge', 1); L('-4n', 'lumber', 1); L('-5n', 'mason', 1);
  while (HS.folk.length < 7) hFolkCome();
  const job = ['3s', '4n', '4n', '-4n', '-4n', '-5n', '-5n']; HS.folk.forEach((f, i) => { f.job = job[i]; f.post = null; f.st = 'start'; f.out = 0; f.in = 0; });
  HS.lots['3s'].w = 1; hAssign(); hDirty(); G.says = []; G.sayCur = null; HUI.toasts.length = 0; })()""")
t.step(30)
start = t.js(JOBS)
t.check('the town is set: one at the field, two at each other yard, nobody idle', sorted(start.values()).count('4n') == 2 and t.js("hIdle()") == 0, start)
smith = t.js("HS.folk.find(f => f.job === '4n').n")
cutter = t.js("HS.folk.find(f => f.job === '-4n').n")
u0 = t.js("[HU.cmd.x, HU.cmd.y]")

def tag(name):
    at = [q for q in t.tags() if q[0] == name]
    return at[-1] if at else None

def press(name):
    # (a row may be below the fold of a list: the wheel brings it up, as a player would)
    t.look(); q = tag(name)
    if not q and t.js("UI.open") == 'town':
        t.pg.mouse.move(640, 420)
        for i in range(12):
            t.pg.mouse.wheel(0, -100)
        t.look(); q = tag(name)
        for i in range(30):
            if q:
                break
            t.pg.mouse.wheel(0, 100); t.look(); q = tag(name)
    if q:
        t.click(q[1], q[2])
    return bool(q)

# ---------------- the board, from the L key ----------------
t.key('l'); t.look()
t.check('L opens TOWN > PEOPLE, and the board is on it', t.js("[UI.open, HLED.tab, HLED.sec.town]") == ['town', 'town', 'people'] and tag('btn:job new need') is not None, t.js("[UI.open, HLED.tab, HLED.sec.town]"))
seen = t.js(DRAWN)
t.check('every yard is a row with its hands, and the empty place at the field is a row of its own', 'FIELD' in seen and 'BLOOMERY' in seen and any(s.startswith('an open place') for s in seen), [s for s in seen if 'open place' in s or 'of 2' in s][:6])
t.check('each person is a row with MOVE, FREE, DRAFT and an eye', all(tag('btn:job %s %s' % (k, smith)) for k in ['move', 'free', 'draft', 'follow']), [q[0] for q in t.tags() if smith in q[0]])
t.shot('hearth_people_board.png')
q = tag('btn:job move ' + smith); t.pg.mouse.move(q[1] - 90, q[2]); t.look(); tip = ' '.join(t.js(TIP))
is_, mood, no_bed = t.js("(() => { const f = HS.folk.find(f => f.n === '%s'); return [hTraitOf(f), HMOOD[hMoodOf(f)], !f.home]; })()" % smith)
t.check('the pointer on a person: what they are like, and how content they are', tip.startswith('%s by nature, and %s: ' % (is_, mood)) and smith not in tip, tip)
WHY = "(() => { const f = HS.folk.find(f => f.n === '%s'), C = BALANCE_CONFIG.village.comfort, was = [f.home, hComfort]; hComfort = () => %s; const s = hFolkTip(f).find(l => l[3])[0]; hComfort = was[1]; return s; })()"
sad = t.js(WHY % (smith, "[-.5, [['a well near', .2], ['the noise of a yard', -.5], ['a grumbler at the table', -.2]]]")); glad = t.js(WHY % (smith, "[.6, [['the noise of a yard', -.3], ['a well near', .2], ['the tavern near', .7]]]"))
t.check('and why: what weighs most for it (DEBUG: a home made poor, then a good one)', sad.endswith(' by nature, and glum: the noise of a yard') and glad.endswith(': the tavern near'), [sad, glad])
t.pg.mouse.move(640, 700)

# the smith to the field: MOVE, then the field on the row that opens under them
press('btn:job move ' + smith)
dests = [q[0] for q in t.tags() if q[0].startswith('btn:job to ')]
t.check('MOVE opens a row of the yards with an open place', 'btn:job to 3s ' + smith in dests and not any(' -4n ' in d for d in dests), dests)
t.shot('hearth_people_move.png')
press('btn:job to 3s ' + smith)
t.check('the smith works the field now', t.js("HS.folk.find(f => f.n === '%s').job" % smith) == '3s', t.js(JOBS))
press('btn:job draft ' + cutter)
f = t.js("(f => [f.job || '', f.draft | 0, f.was])(HS.folk.find(f => f.n === '%s'))" % cutter)
t.check('the woodcutter is drafted: off the camp, waiting at the drill yard, the camp kept for them', f == ['', 1, '-4n'], f)
moved = {k for k in start if t.js(JOBS)[k] != start[k]}
t.check('nobody else moved', moved == {smith, cutter}, [sorted(moved), t.js(JOBS)])
t.check('without walking a step', t.js("[HU.cmd.x, HU.cmd.y]") == u0, [u0, t.js("[HU.cmd.x, HU.cmd.y]")])
feed = t.js(FEED)
t.check('the feed says who went where', any(smith in s and 'leaves the bloomery for the field' in s for s in feed) and any(cutter in s and 'waits at the drill yard' in s for s in feed), feed[:4])
mid = t.js(JOBS)
t.step(1800)
t.check('half a minute on, nobody has been moved that was not told to', t.js(JOBS) == mid, [mid, t.js(JOBS)])

# ---------------- MORE HANDS with nobody idle ----------------
t.check('nobody is idle but the drafted', t.js("HS.folk.filter(f => !f.job && !f.draft).length") == 0, t.js(JOBS))
before = t.js(JOBS)
t.look()
press('btn:job more 4n')
t.step(120)
after = t.js(JOBS)
moved = [k for k in before if before[k] != after[k]]
t.check('MORE HANDS at the bloomery moves exactly one person, within 2 s', len(moved) == 1 and after[moved[0]] == '4n', [moved, before, after])
feed = t.js(FEED)
t.check('the feed names who, and from where: the least needed (the stonecutters, at the foot of the list)', len(moved) == 1 and any(moved[0] in s and "leaves the stonecutters' yard for the bloomery" in s for s in feed), feed[:3])
t.check('the last woodcutter was not taken', t.js("hWorkers('-4n')") == 1, t.js(JOBS))

# the same from the bloomery's card, opened from TOWN > BUILDINGS: the field is short a hand again
t.js("(() => { const f = HS.folk.find(f => f.job === '3s'); hJobLetGo(f, false); hAssign(); })()")
press('btn:sec buildings')
t.check('TOWN > BUILDINGS lists every building, each a way to its card', all(tag('btn:card ' + k) for k in ['0p', '3s', '4n', '-4n', '-5n', '2n']), [q[0] for q in t.tags() if q[0].startswith('btn:card')])
t.shot('hearth_people_buildings.png')
press('btn:card 3s')
t.check('a press on one opens its card, from wherever the warden is', t.js("[UI.open, TOWN.sel]") == [None, '3s'], t.js("[UI.open, TOWN.sel]"))
before = t.js(JOBS)
t.look()
press('btn:+')
t.step(120)
after = t.js(JOBS)
moved = [k for k in before if before[k] != after[k]]
t.check("the card's MORE HANDS brings exactly one, and the feed says from where", len(moved) == 1 and after[moved[0]].startswith('3s') and any(moved[0] in s and ' for the field' in s or moved[0] in s and 'free hand' in s for s in t.js(FEED)), [moved, t.js(FEED)[:2]])

# ---------------- every card at its cap says so ----------------
t.js("""(() => { for (const k of ['3s', '4n', '-4n', '-5n']) HS.lots[k].w = 2; while (HS.folk.length < 12) hFolkCome(); for (const f of HS.folk) { f.draft = 0; f.free = 0; f.was = null; } hAssign(); })()""")
full = t.js("['3s', '4n', '-4n', '-5n'].map(k => [k, hWorkers(k), hHands(HS.lots[k])])")
t.check('every yard full', all(q[1] == q[2] for q in full), full)
caps = {}
for k in ['3s', '4n', '-4n', '-5n']:
    t.key('t'); t.look(); press('btn:sec buildings'); press('btn:card ' + k)
    seen = t.js(DRAWN)
    caps[k] = [s for s in seen if 'the most' in s]
    if k == '-4n':
        t.shot('hearth_people_cap.png')
t.check('every card at its cap says so, and what raising it gives', all(any('2 of 2: the most at this level' in s for s in caps[k]) for k in caps), caps)
t.check('and its MORE HANDS is dark', not tag('btn:+'), [q[0] for q in t.tags() if q[0] in ('btn:+', 'btn:-')])

# ---------------- free hands, and newcomers ----------------
t.js("(() => { TOWN.sel = null; })()")
t.key('l'); t.look()
farmer = t.js("HS.folk.find(f => f.job === '3s').n")
press('btn:job free ' + farmer)
t.check('FREE: the farmer stands free, with no trade', t.js("(f => [f.job || '', f.free | 0])(HS.folk.find(f => f.n === '%s'))" % farmer) == ['', 1], t.js(JOBS))
t.check('and the feed says so', any(farmer in s and 'stands free' in s for s in t.js(FEED)), t.js(FEED)[:2])
t.js("hFolkCome()"); t.step(1200)
t.check('a newcomer and twenty seconds later the freed farmer is still free: no yard, no post', t.js("(f => [f.job || '', f.post || '', f.free | 0])(HS.folk.find(f => f.n === '%s'))" % farmer) == ['', '', 1], t.js(JOBS))
t.look()
press('btn:job new free')
t.check('NEW FOLK GO TO: FREE HANDS is set from the board', t.js("HS.jobs.to") == 'free', t.js("HS.jobs"))
t.js("(() => { for (const f of HS.folk) if (!f.job) { f.free = 1; f.post = null; } const f = HS.folk.find(f => f.job === '-5n'); hJobLetGo(f, false); HS.lots['-5n'].w = 2; hAssign(); })()")
n0 = t.js("HS.folk.length")
t.js("hFolkCome()"); t.step(60)
new = t.js("(f => [f.n, f.job || '', f.free | 0])(HS.folk[HS.folk.length - 1])")
t.check('a newcomer then stands with the free hands, though a yard has an open place', new[1:] == ['', 1] and t.js("hWorkers('-5n')") == 1, [new, t.js(JOBS)])
t.look()
press('btn:job move ' + new[0]); press('btn:job to -5n ' + new[0])
t.check('and goes where they are sent', t.js("HS.folk.find(f => f.n === '%s').job" % new[0]) == '-5n', t.js(JOBS))
press('btn:job new need')

# ---------------- the order ----------------
o0 = t.js("hJobOrder()")
press('btn:job down ' + o0[0])
o1 = t.js("hJobOrder()")
t.check('a yard goes down the list', o1[1] == o0[0] and o1[0] == o0[1], [o0, o1])
press('btn:job up ' + o0[0])
t.check('and back up', t.js("hJobOrder()") == o0, t.js("hJobOrder()"))
# (the stonecutters to the top: MORE HANDS then takes from the woodcutters, now the foot of the gathered)
for i in range(4):
    if t.js("hJobOrder()[0]") == '-5n':
        break
    press('btn:job up -5n')
t.check('the stonecutters go to the top of the list', t.js("hJobOrder()[0]") == '-5n', t.js("hJobOrder()"))
# (every yard full but one place at the bloomery, and everyone else drafted: nobody idle to bring)
t.js("""(() => { for (const k of ['3s', '4n', '-4n', '-5n']) HS.lots[k].w = 2; for (const f of HS.folk) { f.free = 0; f.was = null; f.draft = 0; } hAssign();
  const s = HS.folk.find(f => f.job === '4n'); hJobLetGo(s, false); HS.lots['4n'].w = 2; for (const f of HS.folk) if (!f.job) { f.draft = 1; f.draftDay = hTownDay(); f.post = null; } })()""")
t.look()
low = t.js("hJobOrder().filter(k => k !== '4n' && hWorkers(k) > 0 && !hJobLast(k)).pop()")
before = t.js(JOBS)
press('btn:job more 4n')
after = t.js(JOBS)
moved = [k for k in before if before[k] != after[k]]
t.check('MORE HANDS takes from the foot of the list', len(moved) == 1 and before[moved[0]].split('+')[0] == low, [low, moved, t.js("hJobOrder()")])
t.js("(() => { for (const f of HS.folk) f.draft = 0; hAssign(); })()")

# ---------------- no hands: marked everywhere ----------------
t.look()
for f in t.js("HS.folk.filter(f => f.job === '4n').map(f => f.n)"):
    press('btn:job free ' + f)
for f in t.js("HS.folk.filter(f => f.job === '3s').map(f => f.n)"):
    press('btn:job free ' + f)
t.check('the bloomery and the field have nobody', t.js("[hWorkers('4n'), hWorkers('3s')]") == [0, 0], t.js(JOBS))
seen = t.js(DRAWN)
t.check('the board marks the bloomery UNWORKED, and a red line says nobody brings in food', any('0 of 2 hands: UNWORKED' in s for s in seen) and any('NOBODY BRINGS IN FOOD' in s for s in seen), [s for s in seen if 'UNWORKED' in s or 'NOBODY' in s])
t.shot('hearth_people_unworked_board.png')
press('btn:sec stores')
seen = t.js(DRAWN)
t.check("the stores page says it: 'iron: no one at the bloomery'", any(s.startswith('iron: no one at the bloomery') for s in seen), [s for s in seen if 'no one' in s])
t.shot('hearth_people_stores.png')
t.key('Escape'); t.js("TOWN.sel = null")
t.js("(() => { const u = HU.cmd, m = hMid(); u.x = u.px = m + 40; u.y = u.py = 200; TOWN.snap = 1; })()"); t.step(30)
seen = t.js(DRAWN)
want = t.js("hJobOrder().filter(k => !hWorkers(k) && !HS.lots[k].fire).length")
t.check('over the town, nothing is written over a building with no hands (kept plain)', seen.count('UNWORKED') == 0 and want == 2, [seen.count('UNWORKED'), want])
t.shot('hearth_people_unworked.png')

# ---------------- the eye ----------------
t.key('l'); t.look()
who = t.js("HS.folk.find(f => f.job && !f.out && !f.in).n")
press('btn:job follow ' + who)
t.check('the eye: the ledger shuts and the view is on them', t.js("[UI.open, HJOB.follow && HJOB.follow.n]") == [None, who], t.js("[UI.open, HJOB.follow]"))
t.js("for (let i = 0; i < 60; i++) { tick(); render(1); }")
d = t.js("(f => Math.abs(TOWN.camX - f.x))(HS.folk.find(f => f.n === '%s'))" % who)
t.check('a moment later the view is on them (no strip says who: kept plain)', d < 30 and not any(s.startswith('FOLLOWING ' + who.upper()) for s in t.js(DRAWN)), d)
t.shot('hearth_people_follow.png')
t.pg.keyboard.down('d'); t.step(40); t.pg.keyboard.up('d'); t.step(5)
t.check('the warden walks off: the eye lets go', t.js("HJOB.follow") is None, t.js("HJOB.follow"))

# ---------------- kept in a save ----------------
r = t.js("""(() => { const f = HS.folk.find(f => f.free); HS.jobs.to = 'free'; const pri = hJobOrder().slice(), d = JSON.parse(JSON.stringify(hearthSave())); hearthLoad(d); hearthBegin(false);
  const g = HS.folk.find(q => q.n === (f && f.n)); return [!!f, g ? g.free | 0 : -1, g ? g.job || '' : 'gone', HS.jobs.to, JSON.stringify(hJobOrder()) === JSON.stringify(pri)]; })()""")
t.check('a save keeps who stands free, where newcomers go and the order of the yards', r == [True, 1, '', 'free', True], r)
r = t.js("""(() => { const f = HS.folk.find(f => f.job && !f.out), k = f.job; if (!hKindOn('barracks')) HS.lots['2n'] = { k: 'barracks', lv: 2, up: 0, b: 0, seed: 5, acc: 0 }; for (const q of HS.folk) q.draft = 0; const ok = hJobDraft(f);
  hearthLoad(JSON.parse(JSON.stringify(hearthSave()))); hearthBegin(false); hAssign(); const g = HS.folk.find(q => q.n === f.n); return [ok, g.draft | 0, g.job || '', g.was === k]; })()""")
t.check('... and who was drafted: they still wait at the drill yard, and their own yard is kept for them', r == [True, 1, '', True], r)
r = t.js("""(() => { const d = JSON.parse(JSON.stringify(hearthSave())); delete d.jobs; hearthLoad(d); hearthBegin(false); return [HS.jobs.to, HS.folk.filter(f => f.free).length, hJobOrder().length > 0]; })()""")
t.check('a save from before the board loads: newcomers go where needed, nobody stands free', r == ['need', 0, True], r)
t.done()
