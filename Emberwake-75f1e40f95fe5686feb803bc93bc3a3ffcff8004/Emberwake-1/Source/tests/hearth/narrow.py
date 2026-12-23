"""Nothing lies on anything else in a narrow window, on foot: a desk window dragged thin or low, and the phones, with
QUEST POPUPS on, when the most stands over the world at once. At each size the town is walked through the moments that put
something more on the screen (the big words, the fire's words, word of a thing done, a MORNING card, a question, a raid's
count and a boss's bar, a building's card, the view from above, a building in hand, friends in the town) and at each of them
no plate may lie across another, no words under or over a plate that is not theirs, nothing off the screen or under a
thumb's button (tests/helpers/tidy.js __tidyOver and __tidy). The moments are set from here, not played up to: what is
looked at is where each thing stands once it is there.

First, four that were seen: the fire's words across your wounds in a thin desk window; the big words across an open card on
a phone held sideways (where there is no room for both they wait for the card now, and come when it is closed); the code a friend joins with, and the
friend's own plate, under the thumbs on a small phone; a MORNING card across the task at hand. And a building's card across
your wounds in a low window: they wait for it now, and are back when it is closed.

(Left out, because there is still no room for them: LEFT, below, by size.)

    python3 tests/hearth/narrow.py [known] [desks] [phones] [728x959] ...   (the four, the desks, the phones, or some sizes; with none named, all of it)"""
import sys, os, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'helpers'))
from hearth import Town, GROWN
H = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'helpers')
TIDY = open(os.path.join(H, 'tidy.js')).read()
DESKS = [(640, 900), (728, 959), (800, 600), (900, 520), (1024, 560), (1120, 630)]
PHONES = [(320, 568), (360, 640), (390, 844), (568, 320), (667, 375), (844, 390)]
want = sys.argv[1:]
bad, errs = 0, []

QUIET = "HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; G.played = 9999; 0"
# (everything put away again: no card, no question, nothing said, no raid, the pointer off the screen, the middle of the day)
CLEAR = """(() => { if (UI.open) closeUI(); TOWN.sel = null; HARMY.wheel = null; TPICK.list = null; TOWN.ask = null; TOWN.place = null; TOWN.report = null; TOWN.repq = []; G.banner = null; G.bannerQ.length = 0; G.says.length = 0; G.sayCur = null; HUI.toasts.length = 0; HMSG.toastOn = 0; TOWN.feed.length = 0;
  HS.raid = null; HWITCH.boss = null; if (TOWN.cmdv) hCmdView(false); mouse.x = mouse.y = mouse.ux = mouse.uy = -99; G.clock = .4; return 1; })()"""
SAID = 'The fire remembers every hand that fed it, and it will not forget yours while the wall still stands.'
BANNER = "G.banner = { keep: 1, text: 'THE MATRIARCH OF THE LONG WOOD IS QUIET', sub: 'break open what they kept, and raise your banner by its fire: then it is yours, and sends a cart home each morning', deed: 'a deed: first light, +5 renown', t: 60 }; 0"
MORNING = "hTell('MORNING', '#ffd35a', [['Overnight: +45 wood (hamlet +40, five souls +20, the fire -15)', '#e9dcc0'], ['+12 stone (the quarry +12)', '#e9dcc0'], ['-30 food (meals -42, the farm +12)', '#e9dcc0']], 0, { ic: HUI_IC.sun }); if (TOWN.report) TOWN.report.t = 30; 0"
# (friends in the town, without a wire: the host's code up, and each friend let in as their first word would let them in)
HOST = """n => { if (COOP.role !== 'host') { COOP.role = 'host'; COOP.me = 'h'; COOP.hostName = coopName(); SIG.role = 'host'; SIG.code = 'QK7M2P'; SIG.mode = 'world'; COOP.gcode = 'QK7M2P'; SIG.everOk = 1; }
  [['g1', 'GUESTB'], ['g2', 'WILLOWMERE']].slice(0, n).forEach(([id, name]) => { if (COOP.peers.has(id)) return; COOP.peers.set(id, { id, pc: { close() {} }, open: true, ok: false, name, snaps: [], heard: 0, connT: 0, dc: { readyState: 'open', send(s) { }, close() {} } }); onRaw(COOP.peers.get(id), JSON.stringify({ t: 'hello', v: NETV, n: name, sk: 0, ht: 0, tr: 0 })); });
  for (let i = 0; i < 30; i++) tick(); return hCoWardens().length; }"""
MOMENTS = {
    'nothing more': ["0"],
    'the big words': [BANNER],
    "the fire's words": ["G.sayCur = { text: %s, who: 'ember', t: 400 }; 0" % json.dumps(SAID)],
    'word of a thing done': ["HUI.toasts.push({ title: 'THE COUNCIL HAS LEARNED A NEW THING', sub: 'the mason can raise a wall of dressed stone now, and a gate to go with it', col: HUI.gold, ic: HUI_IC.star, t: 20, at: G.time, keep: 1 }); HMSG.toastOn = 1; 0"],
    'a MORNING card': [MORNING],
    'a question': ["hAsk('A RIDER AT THE GATE', '#ffd35a', ['A rider from the hold over the hills asks for bread and a night by your fire, and offers iron for it.', 'Will you take them in?'], [['TAKE THEM IN', () => { }], ['SEND THEM ON', () => { }], ['ASK WHAT THEY CARRY', () => { }]]); 0"],
    'a raid and a boss': ["(() => { hRaidStart(); if (HS.raid) HS.raid.seen = 1; HWITCH.boss = { name: 'the matriarch of the long wood', hp: 60, maxhp: 100, id: 5 }; return !!HS.raid; })()"],
    "the barracks' card": ["TOWN.sel = Object.keys(HS.lots).find(k => HS.lots[k].k === 'barracks'); 0"],
    "the hearth's card, and the big words": ["TOWN.sel = '0p'; 0", BANNER],
    "the hearth's card, and word of a thing done": ["TOWN.sel = '0p'; 0", "HUI.toasts.push({ title: 'THE COUNCIL HAS LEARNED A NEW THING', sub: 'the mason can raise a wall of dressed stone now, and a gate to go with it', col: HUI.gold, ic: HUI_IC.star, t: 20, at: G.time, keep: 1 }); HMSG.toastOn = 1; 0"],
    'the view from above': ["hCmdView(true); 0"],
    'a building in hand': ["hPlaceStart('house'); 0"],
}
WITH_FRIENDS = ['nothing more', 'the big words', 'a MORNING card']
# what there is still no room for, by size: left out of the looking, and named in the line the test prints
LEFT = {
    (640, 900): [("the barracks' card", 0)],
    (800, 600): [('a question', 0), ('the big words', 2)],
    (900, 520): [("the barracks' card", 0), ('the big words', 2), ('a MORNING card', 2)],
    (1024, 560): [('the big words', 2)],
    (320, 568): [('the big words', 0), ('the big words', 2), ('a MORNING card', 2)],
    (360, 640): [('the big words', 2), ('a MORNING card', 2)],
    (390, 844): [('the big words', 2)],
    (568, 320): [('the big words', 0), ('a raid and a boss', 0), ("the barracks' card", 0), ("the hearth's card, and the big words", 0), ("the hearth's card, and word of a thing done", 0), ('the big words', 2), ('a MORNING card', 2)],
    (667, 375): [('the big words', 0), ("the barracks' card", 0), ('the big words', 2)],
}


def town(size, phone):
    t = Town(size=size, phone=phone, quests=True); t.bad += bad; t.errs[:0] = errs
    t.js(GROWN); t.wake(); t.js("HU.cmd.x = HU.cmd.px = hMid(); HU.cmd.y = HU.cmd.py = HPLAN.fire + 40; 0"); t.step(40); t.js(TIDY); t.js(QUIET)
    return t


def done(t):
    global bad, errs
    bad, errs = t.bad, t.errs[:]; t.b.close(); t.pw.stop()


def moment(t, js):
    """One moment set up, and what lies on what at it. (The big words are set last, and a tick let by: ones that must wait
    for something are not drawn.)"""
    t.js(CLEAR)
    for q in js: t.js(q)
    t.step(2)
    for q in js:
        if q.startswith('TOWN.sel'): t.js(q)
        if q is BANNER: t.js("G.banner = null; G.bannerQ.length = 0; 0"); t.js(q); t.js("if (HS.raid) HS.raid.seen = 1; 0"); t.step(1)
    t.js("mouse.x = mouse.y = mouse.ux = mouse.uy = -99; 0"); t.look()
    return t.js("__tidyOver()") + t.js("__tidy()")


def sizes(S, phone):
    S = [s for s in S if not want or '%dx%d' % s in want or ('phones' if phone else 'desks') in want]
    if not S: return
    t = town(S[0], phone)
    for friends in (0, 2):
        if friends: t.js(CLEAR); n = t.pg.evaluate(HOST, friends); t.check('two friends are let into the town', n == 2, n)
        for size in S:
            t.resize(*size); t.step(3); found, n, left = {}, 0, LEFT.get(size, ())
            for name in (WITH_FRIENDS if friends else MOMENTS):
                if (name, friends) in left or (name == 'the view from above' and not t.js("!!hCmdAny()")): continue
                n += 1; o = moment(t, MOMENTS[name])
                if o: found[name] = o[:3]
            t.js(CLEAR)
            t.check('%dx%d%s: at %d moments on foot%s nothing lies on anything else%s' % (size + (' phone' if phone else '', n, ', with two friends in the town,' if friends else '', ' (left out: %s)' % ', '.join(q[0] for q in left if q[1] == friends) if any(q[1] == friends for q in left) else '')), n > 0 and not found, [sorted(found)] + list(found.values())[:2] if found else '')
    done(t)


def known():
    # 1: the fire's words and your wounds, in thin and low windows at a desk. (said through the fire's own mouth, and waited for)
    t = town((728, 959), False)
    for size in ((728, 959), (640, 900), (800, 600), (900, 520), (1024, 560)):
        t.resize(*size); t.js(CLEAR); t.js("hNarrate(%s); 0" % json.dumps(SAID.replace('wall', 'wall %d wide' % size[0]))); up = t.until("G.sayCur && G.sayCur.t > 30", 600, 5); t.look(); o = t.js("__tidyOver()") + t.js("__tidy()")
        if size == (728, 959): t.shot('hearth_narrow_say_728x959.png')
        t.check("%dx%d: the fire's words are up, and stand clear of your wounds and all else" % size, up and not o, [up] + o[:4])
    # 4: a MORNING card and the task at hand, in the window it was seen in
    t.resize(1120, 630); t.js(CLEAR); t.js(MORNING); t.look(); t.step(2); t.look(); o = t.js("__tidyOver()") + t.js("__tidy()"); st = t.js("[hMsgStage(), !!TOWN.report]")
    t.shot('hearth_narrow_morning_1120x630.png')
    t.check('1120x630: a MORNING card is up, clear of the task at hand and all else', st == ['card', True] and not o, [st] + o[:4])
    # in a low window an open card has the foot of the screen: your wounds and the squads wait for it, whole, and are back when it is closed
    WOUNDS = "(__tidyOver(), __T.P.filter(p => p.st === 'hud' && p.q[0] < 10 && Math.abs(p.q[1] - (VS.uh - HUD_M - 43)) < 2).length)"
    t.resize(1024, 560); t.js(CLEAR); t.js("TOWN.sel = '0p'; 0"); t.step(2); t.look(); o = t.js("__tidyOver()") + t.js("__tidy()"); a = t.js(WOUNDS); t.js("TOWN.sel = null; 0"); t.step(2); t.look(); b = t.js(WOUNDS)
    t.check("1024x560: the hearth's card open: nothing lies on anything else (your wounds wait for it); the card closed, they are back", not o and a == 0 and b == 1, [a, b] + o[:4])
    # ... but they do not wait through a fight: where your wounds wait for a card, a blow shuts the card
    STRUCK = "HU.cmd.inv = 0; hWound(HU.cmd, 3, null, 'edge'); 0"
    t.js(CLEAR); t.js("TOWN.sel = '0p'; 0"); t.step(2); t.look(); t.step(2); t.js(STRUCK); t.look(); t.step(1); t.look(); c = t.js("[TOWN.sel, %s]" % WOUNDS)
    t.check("1024x560: the hearth's card open and you are struck: the card shuts, and your wounds are on the screen", c == [None, 1], c)
    t.resize(1280, 720); t.js(CLEAR); t.js("TOWN.sel = '0p'; 0"); t.step(2); t.look(); t.step(2); t.js(STRUCK); t.look(); t.step(1); t.look(); c = t.js("[TOWN.sel, %s]" % WOUNDS)
    t.check('1280x720: there is room for the card and your wounds both, and a blow leaves the card open', c == ['0p', 1], c)
    # the ordinary window, where nothing was ever in the way: things stand where they always stood
    t.js(CLEAR); t.js("G.banner = { keep: 1, text: 'GREAT FIRE', sub: 'the town is a step greater. its light claims the land about it', t: 60 }; 0"); t.step(1); t.look(); o = t.js("__tidyOver()") + t.js("__tidy()"); at = t.js("[hBannerAt(VS.uw, VS.uh)[1], Math.round(VS.uh * .24)]")
    t.check('1280x720: a short scroll with a line under it stands where it always stood, a quarter of the way down, and on nothing', at[0] == at[1] and not o, [at] + o[:3])
    t.js(CLEAR); n = t.pg.evaluate(HOST, 2); t.look(); t.step(2); t.look(); g = t.js("[TOWN.codeAt ? TOWN.codeAt[1] : null, HCO.spots ? HCO.spots.map(q => q && q[1]) : null]")
    t.check('1280x720, hosting: the first friend stands 21 under the top of the code, as always, and the next 35 under that', n == 2 and g[0] is not None and bool(g[1]) and len(g[1]) == 2 and None not in g[1] and g[1][0] - g[0] == 21 and g[1][1] - g[1][0] == 35, [n, g])
    done(t)
    # 2: the big words and an open card, on a phone held sideways: they wait for the card, and come when it is closed
    t = town((844, 390), True)
    t.js(CLEAR); t.js("TOWN.sel = '0p'; 0"); t.look(); t.js(BANNER.replace('t: 60', 't: 0')); t.step(30); t.js("TOWN.sel = '0p'; 0"); t.look(); o = t.js("__tidyOver()") + t.js("__tidy()"); st = t.js("[TOWN.sel, !!G.banner]")
    t.shot('hearth_narrow_card_844x390.png')
    t.check("844x390 phone: the hearth's card open and the big words due: nothing lies on the card (the words wait, or stand clear of it)", st == ['0p', True] and not o, [st] + o[:4])
    t.js("TOWN.sel = null; 0"); up = t.until("G.banner && G.banner.t > 30 && hMsgStage() === 'banner'", 400, 5); t.look()
    t.check('844x390 phone: the card closed, the big words come', up, t.js("[hMsgStage(), G.banner ? G.banner.t : null]"))
    # 3: the code a friend joins with, and the friend's plate, on a small phone: never under a thumb's button, or on the dock
    for size in ((568, 320), (667, 375), (320, 568)):
        t.resize(*size); t.js(CLEAR); n = t.pg.evaluate(HOST, 1); t.js("TOWN.feed.length = 0; HUI.toasts.length = 0; G.banner = null; G.bannerQ.length = 0; 0"); t.look(); t.step(2); t.look()
        o = [q for q in t.js("__tidyOver()") if any('OPEN TO FRIENDS' in str(v) or 'GUESTB' in str(v) for v in q[:3])]; P = t.js("(__tidyOver(), __T.T.filter(q => /OPEN TO FRIENDS|GUESTB/.test(q.s)).map(q => q.s))")
        if size == (568, 320): t.shot('hearth_narrow_code_568x320.png')
        t.check("%dx%d phone, hosting: the code and the friend's plate are on the screen, under no thumb's button and on nothing else" % size, n == 1 and len(P) >= 2 and not o, [n, P] + o[:4])
    done(t)


if not want or 'known' in want: known()
sizes(DESKS, False)
sizes(PHONES, True)
for e in errs[:10]: print(e[:400])
print('errors on the page: %d   checks that failed: %d' % (len(errs), bad))
