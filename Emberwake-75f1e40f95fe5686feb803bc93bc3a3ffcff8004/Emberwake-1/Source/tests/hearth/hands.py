# Hands that explain themselves, and folk who come told plainly (brief 8.1, 8.11). The cards are opened the way a player
# opens them (TOWN > BUILDINGS, a press on a row), MORE HANDS is pressed on its button; the town is set up by hand.
#   - a scripted day-2 town (a field, a woodcutters' camp, a stonecutters' yard and a bloomery; a tent and a field going
#     up, the free hands kept to build them): every yard's card short of its want says 'wants N:' and why, whole and
#     inside the card; a yard at its cap says so; PEOPLE's head says who builds, and what
#   - nobody idle and six hands in three yards: MORE HANDS on the yard with none moves exactly one person within 2 s,
#     from the yard at the foot of the list, and the feed names them and where they came from
#   - a blueprint finished: the hands kept to build it go to the yard that waited longest, not to the new one
#   - the call to arms (8.2: a hand kept free for the drill yard) is named as the reason where it is the one idle, and on
#     PEOPLE's head; it is put aside in the parts before, so their counts are the yards' alone
#   - every arrival line gives its reason: a bed for them (n of m beds), refugees taken in (n of m beds), and a town with
#     every bed taken turns the wanderer away, said once a day
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'helpers'))
from hearth import Town

# (every line drawn in two frames, with where it was drawn and how wide it is)
DRAWN = """(() => { if (!window.__dh) { window.__dh = drawText; drawText = function (c, s, x, y, ...a) { if (window.__hon) window.__hgot.push([String(s), x, y, textW(String(s))]); return window.__dh.call(this, c, s, x, y, ...a); }; }
  window.__hgot = []; window.__hon = 1; render(1); render(1); window.__hon = 0; return window.__hgot; })()"""
FEED = "TOWN.log.slice(0, 12).map(e => e.text)"
JOBS = "(() => { const o = {}; for (const f of HS.folk) o[f.n] = f.job || ''; return o; })()"
# (every button drawn in a frame: its label, and its middle on the page)
BTNS = """(() => { if (!window.__hb) { window.__hb = hBtn; hBtn = function (c, x, y, w, h, lab, ...a) { if (window.__bon) window.__bgot.push([String(lab), x, y, w, h]); return window.__hb.call(this, c, x, y, w, h, lab, ...a); }; }
  window.__bgot = []; window.__bon = 1; render(1); window.__bon = 0; const r = cv.getBoundingClientRect(), k = r.width / cv.width;
  return window.__bgot.map(b => [b[0], Math.round(r.left + (b[1] + b[3] / 2) * VS.ui * k), Math.round(r.top + (b[2] + b[4] / 2) * VS.ui * k)]); })()"""
PLACE = """(kind => { for (const k of HCOST) HS.stock[k] = 999; const m = hMid(), spots = [];
  for (let dx = 60; dx <= 400; dx += 24) for (const s of [-1, 1]) for (const y of [150, 250, 120, 280, 100, 300]) spots.push([m + s * dx, y]);
  for (const [x, y] of spots) { if (hBuildAt(kind, x, y, 3)) return HS.queue[HS.queue.length - 1]; } return null; })"""

t = Town()
t.grow(); t.step(30)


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


def close():
    """Whatever is open shut: Escape for a panel (never with nothing open: that is the pause menu), and no card chosen."""
    if t.js("UI.open"):
        t.key('Escape')
    t.js("TOWN.sel = null"); t.look()


def card(key):
    """The card of a building, opened from TOWN > BUILDINGS; what it draws, and its box [x, y, w, h]."""
    close()
    t.key('t'); t.look(); press('btn:sec buildings'); press('btn:card ' + key)
    if t.js("TOWN.sel") != key:
        print('        (the card of %s did not open: %s)' % (key, t.js("[TOWN.sel, UI.open, HLED.sec.town]")))
    got = t.js(DRAWN)
    box = t.js("(k => TOWN.sel === k ? hCardRect(hCardHh(k)) : null)('%s')" % key)
    return got, box


def reason(got, want, lead='wants '):
    """A line as the card drew it: beside the marks on one line, or the lines under them, read back as one."""
    i = next((j for j, q in enumerate(got) if q[0].startswith(lead) and want.startswith(q[0])), -1)
    if i < 0:
        return None, []
    lines = [got[i]]
    for q in got[i + 1:]:
        if len(lines) >= 4 or ' '.join(p[0] for p in lines) == want:
            break
        if q[1] == lines[0][1] and q[2] == lines[-1][2] + 9:
            lines.append(q)
    return ' '.join(p[0] for p in lines), lines


# ---------------- a day-2 town: every short card says why ----------------
# (this grown town has a drill yard with room, so 8.2's call to arms would keep one hand free for it: put aside until its
# own part below)
t.js("""(() => { BALANCE_CONFIG.army.onCall = 0; HS.told.night1 = 2; HS.nextRaid = 1e9; HVIL.fest = 0; HS.fire = 5; HS.fuel = 1; G.clock = 1.12; for (const k of HCOST) HS.stock[k] = 400;
  const L = (k, kind, lv) => { HS.lots[k] = { k: kind, lv, up: 0, b: 0, seed: 5, acc: 0 }; delete HS.ruins[k]; };
  L('3s', 'farm', 1); L('-4n', 'lumber', 1); L('-5n', 'mason', 1); L('4n', 'forge', 1);
  while (HS.folk.length < 5) hFolkCome();
  for (const f of HS.folk) { f.job = null; f.free = 0; f.was = null; f.draft = 0; f.post = null; f.st = 'idle'; f.t = 0; f.out = 0; f.in = 0; }
  for (const k of ['3s', '-4n', '-5n', '4n']) HS.lots[k].w = 2;
  for (const [i, k] of [[0, '3s'], [1, '3s'], [2, '-5n']]) { HS.folk[i].job = k; HS.folk[i].st = 'start'; }
  HS.jobs.pri = ['-4n', '4n', '-5n', '3s'];
  hDirty(); return 1; })()""")
sites = [t.js(PLACE + "('house')"), t.js(PLACE + "('farm')")]
t.js("(() => { hAssign(); G.says = []; G.sayCur = null; HUI.toasts.length = 0; })()")
t.step(30)
st = t.js("[hWorkKeep(), hIdle(), ['3s', '-4n', '-5n', '4n'].map(k => [k, hWorkers(k), hWant(HS.lots[k]), hHands(HS.lots[k])])]")
t.check('the town is set: two blueprints going up, two free hands kept to build them; the camp and the bloomery have none, the stonecutters one', all(sites) and st[0] == 2 and st[1] == 2 and st[2][1][1] == 0 and st[2][3][1] == 0 and st[2][2][1] == 1, [sites, st])
short = [q[0] for q in st[2] if q[1] < q[2] and q[1] < q[3]]
seen = {}
for k in ['3s', '-4n', '-5n', '4n']:
    got, box = card(k)
    want = t.js("(k => { const L = HS.lots[k], n = hWorkers(k); return n >= hHands(L) ? hJobCapWord(L) : 'wants ' + hWant(L) + ': ' + hJobOpenWhy(k); })('%s')" % k)
    if k in short:
        said, lines = reason(got, want)
        x, y, w, h = box or [0, 0, 0, 0]
        inside = bool(lines) and all(q[1] >= x and q[1] + q[3] <= x + w - 6 and q[2] >= y and q[2] + 8 <= y + h - 21 for q in lines)
        seen[k] = [said, len(lines), inside]
        if k == '-4n':
            t.shot('hearth_hands_card.png')
    else:
        seen[k] = [reason(got, want, '2 of 2')[0], 0, True]
t.check('every card short of its want says so and why: "wants 2:" and the reason, whole', all(seen[k][0] and seen[k][0].startswith('wants 2: ') and len(seen[k][0]) > 12 for k in short) and len(short) == 3, seen)
t.check('and the reason names what the free hands are building, the tent and the field', all('building the hide tent and the field first' in seen[k][0] for k in short), seen)
t.check('and whose hand + would take', all('(+ takes one from the ' in seen[k][0] for k in short), seen)
t.check('every line of it inside the card, above its foot', all(seen[k][2] for k in short), seen)
t.check('the field, at its cap, says so and what raising it gives', seen['3s'][0] == '2 of 2: the most at this level (RAISE for 3)', seen['3s'])

close(); t.key('l'); t.look()
got = [q[0] for q in t.js(DRAWN)]
head = [s for s in got if s.startswith('building: ')]
t.check("PEOPLE's head says who builds, and what: 'building: 2 (the hide tent, the field)'", head and head[0] == 'building: 2 (the hide tent, the field)', head)
t.shot('hearth_hands_people.png')
close()

# ---------------- a finished blueprint: its builders go to the yard that waited longest ----------------
order = t.js("hJobOrder()")
t.js("(ks => { for (const k of ks) { const L = HS.lots[k]; L.b = .999; } })(%s)" % json.dumps(sites))
ok = t.until("(ks => ks.every(k => !HS.lots[k].up))(%s)" % json.dumps(sites), most=6000, by=10)
t.step(60)
r = t.js("(ks => [hJobOrder(), ['3s', '-4n', '-5n', '4n', ...ks].map(k => [k, hWorkers(k)]), hWorkKeep(), hIdle()])(%s)" % json.dumps(sites))
t.check('both go up, and nothing is kept to build now', ok and r[2] == 0, r)
t.check('the new field joins the foot of the list', r[0][-1] == sites[1] and r[0][:4] == order[:4], [order, r[0]])
t.check('the two who built go to the woodcutters\' camp, top of the list and waiting longest, not to the new field', dict(r[1])['-4n'] == 2 and dict(r[1])[sites[1]] == 0, r)
got, box = card(sites[1])
want = t.js("(k => 'wants ' + hWant(HS.lots[k]) + ': ' + hJobOpenWhy(k))('%s')" % sites[1])
said, lines = reason(got, want)
t.check("the new field's card says why it has nobody yet", said == want and said.startswith('wants 2: nobody is idle'), [said, want])
close()

# ---------------- MORE HANDS with nobody idle: one, from the foot of the list ----------------
t.js("""(() => {
  const L = (k, kind, lv) => { HS.lots[k] = { k: kind, lv, up: 0, b: 0, seed: 5, acc: 0 }; delete HS.ruins[k]; };
  for (const k of Object.keys(HS.lots)) if (HS.lots[k] && hJob(HB[HS.lots[k].k]) && !['3s', '-4n', '-5n', '4n'].includes(k)) delete HS.lots[k];
  while (HS.folk.length < 6) hFolkCome(); while (HS.folk.length > 6) HS.folk.pop();
  const job = ['3s', '3s', '-4n', '-4n', '-5n', '-5n']; HS.folk.forEach((f, i) => { f.job = job[i]; f.free = 0; f.was = null; f.draft = 0; f.post = null; f.st = 'start'; f.out = 0; f.in = 0; });
  for (const k of ['3s', '-4n', '-5n', '4n']) HS.lots[k].w = 2; HS.jobs.pri = ['3s', '4n', '-4n', '-5n']; hAssign(); hDirty(); G.says = []; G.sayCur = null; HUI.toasts.length = 0; })()""")
t.step(30)
before = t.js(JOBS)
st = t.js("[hIdle(), ['3s', '-4n', '-5n', '4n'].map(k => hWorkers(k)), HS.queue.length]")
t.check('nobody idle, six hands in three yards, the bloomery with none, nothing going up', st[0] == 0 and st[1] == [2, 2, 2, 0] and st[2] == 0, st)
got, box = card('4n')
want = t.js("'wants 2: ' + hJobOpenWhy('4n')")
said, lines = reason(got, want)
t.check("the bloomery's card says why: nobody is idle, and + takes one from the stonecutters' yard", said == "wants 2: nobody is idle (+ takes one from the stonecutters' yard)", said)
t.shot('hearth_hands_nobody.png')
press('btn:+')
t.step(120)
after = t.js(JOBS)
moved = [k for k in before if before[k] != after[k]]
t.check('MORE HANDS moves exactly one person within 2 s, to the bloomery', len(moved) == 1 and after[moved[0]] == '4n', [moved, before, after])
t.check("from the stonecutters' yard, the foot of the list", len(moved) == 1 and before[moved[0]] == '-5n', [moved, before])
feed = t.js(FEED)
t.check('and the feed names them, and where from', len(moved) == 1 and any(s.startswith(moved[0] + " leaves the stonecutters' yard for the bloomery") for s in feed), feed[:3])
close()

# ---------------- the call to arms (8.2): the one hand kept for the drill yard is the reason, and PEOPLE says so ----------------
oc = t.js("(() => { BALANCE_CONFIG.army.onCall = 1; HS.come = 1e9; hFolkCome(); hAssign(); hDirty(); return [hOnCall(), hIdle(), hWorkKeep(), hWorkers('4n'), hWant(HS.lots['4n'])]; })()")
t.check('with the call to arms back, a newcomer is kept free for the drill yard while the bloomery still wants a hand', oc[0] == 1 and oc[1] == 1 and oc[2] == 0 and oc[3] < oc[4], oc)
got, box = card('4n')
want = t.js("'wants ' + hWant(HS.lots['4n']) + ': ' + hJobOpenWhy('4n')")
said, lines = reason(got, want)
t.check("the bloomery's card says the one idle is kept on call for the drill yard", said == want and said.startswith('wants 2: one hand is kept on call for the drill yard'), [said, want])
close(); t.key('l'); t.look()
got = [q[0] for q in t.js(DRAWN)]
t.check("and PEOPLE's head says so: '1 on call for the drill yard'", '1 on call for the drill yard' in got, [s for s in got if 'on call' in s or s.startswith('building')])
close()

# ---------------- who comes in, and why ----------------
t.js("""(() => { HS.lots['-6n'] = { k: 'house', lv: 3, up: 0, b: 0, seed: 5, acc: 0 }; delete HS.ruins['-6n']; G.says = []; G.sayCur = null; TOWN.log.length = 0;
  HS.stock.food = 400; HS.hungry = 0; HS.low = 0; HS.fuel = 1; HS.turned = -1; return 1; })()""")
r = t.js("[HS.folk.length + HS.army.length, hBeds()]")
t.check('the town has beds to spare', r[0] < r[1], r)
n0 = t.js("HS.folk.length")
t.js("(() => { HS.come = 1; tick(); return 1; })()")
feed = t.js(FEED)
r = t.js("[HS.folk.length, HS.folk.length + HS.army.length, hBeds()]")
line = next((s for s in feed if 'has come in from the road' in s), '')
t.check('a wanderer comes in, and the line says why: a bed for them, and how many of the beds are taken', r[0] == n0 + 1 and line.endswith(': there was a bed for them (%d of %d beds).' % (r[1], r[2])), [line, r])
# (every bed taken: the wanderer is turned away, and that is said once a day, not once a wanderer)
t.js("(() => { while (HS.folk.length + HS.army.length < hBeds()) hFolkCome(); TOWN.log.length = 0; G.says = []; G.sayCur = null; return 1; })()")
n0 = t.js("HS.folk.length")
for i in range(3):
    t.js("(() => { HS.come = 1; tick(); return 1; })()")
feed = t.js(FEED)
turned = [s for s in feed if s.startswith('No bed for the wanderer at the gate')]
t.check('a full town turns the wanderer away: "No bed for the wanderer at the gate: build a home."', t.js("HS.folk.length") == n0 and turned and turned[0] == 'No bed for the wanderer at the gate: build a home.', feed[:4])
t.check('said once in the day, though three came', len(turned) == 1, feed[:6])
t.js("(() => { HS.day = hTownDay() + 1; HS.come = 1; tick(); return 1; })()")
turned = [s for s in t.js(FEED) if s.startswith('No bed for the wanderer at the gate')]
t.check('and again the next day', len(turned) == 2, t.js(FEED)[:4])

# (refugees at the gate, taken in: the warden speaks with them and presses TAKE THEM IN; the line says it was the warden
# who took them in, and the beds)
t.js("""(() => { const S = HS; S.lots['-7n'] = { k: 'house', lv: 4, up: 0, b: 0, seed: 5, acc: 0 }; delete S.ruins['-7n']; TOWN.log.length = 0; G.says = []; G.sayCur = null;
  S.life.ev = null; G.clock = Math.floor(G.clock) + .2; const ev = hEvStart('refugees'); ev.n = 2; hEvSpawn(); return 1; })()""")
came = t.until("HVIL.ppl.some(e => e.k === 'visit' && e.ev === 'refugees' && e.st === 'wait')", most=2400, by=20)
t.js("(() => { const e = HVIL.ppl.find(e => e.k === 'visit' && e.ev === 'refugees' && e.st === 'wait'), u = HU.cmd; u.x = u.px = e.x + 10; u.y = u.py = e.y; u.path = null; u.mx = null; TOWN.ask = null; return 1; })()")
t.step(2); t.key('e'); t.step(2)
if not t.js("!!TOWN.ask"):
    t.pg.keyboard.down('e'); t.step(30); t.pg.keyboard.up('e'); t.step(2)
asked = t.js("TOWN.ask && TOWN.ask.title")
t.check('the refugees wait in the street, and E by them asks what to do', came and asked == 'REFUGEES', [came, asked])
n0 = t.js("HS.folk.length")
b = [q for q in t.js(BTNS) if q[0] == 'TAKE THEM IN']
if b:
    t.click(b[-1][1], b[-1][2])
t.step(2)
r = t.js("[HS.folk.length, HS.folk.length + HS.army.length, hBeds()]")
took = [s for s in t.js(FEED) if 'come in to stay' in s]
t.check('TAKE THEM IN: they come in, and the line says the warden took them in, and how many of the beds are taken', b and r[0] == n0 + 2 and took and took[0].endswith(': you took them in (%d of %d beds).' % (r[1], r[2])), [took, r])
t.done()
