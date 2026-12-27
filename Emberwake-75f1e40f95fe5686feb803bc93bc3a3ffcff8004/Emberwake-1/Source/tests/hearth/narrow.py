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

(Nothing is left out any more: LEFT, below, is empty. Where the screen has no room for two things, the lesser one gives way
until the other has gone: way(), below.)

Every moment is walked a second time with two friends in the town, their plates and the code they joined with under the
map. (It was three of the moments: the fire's words lay across a friend's plate in an 800x600 window, and nothing looked.)
tests/hearth/narrowlate.py walks the same moments in a town far along, alone and with three friends.

And the questions (asks(), below): the longest one there is, a rider ahead of a band whose price the store cannot meet, is on
the screen whole in a low window (it is laid wider there, and what it must stand on waits for it: your wounds, the squads,
a raid's count); and the fire's words, up when a question comes, wait where they would lie on it and are said from their
start once it is answered.

And the middle of the action (action(), below, and the moments added with it): the mark of a fall, WEARY, is in the plate of
your wounds at every size (it lay on the squads at a desk and on the top bar on a phone); under a stronghold's horn, with
its captain's bar up, the task at hand is left out of a low window where it would reach the squads, and on a small phone
the siege's plate ends over the thumbs' buttons (without its hint, then without its name); the big words on a small phone
held sideways, with a raid's count up, lie on nothing (what they must stand on waits for them, whole, and is back after);
a title that fills the room keeps its scroll on the screen, and its big letters; the news keeps clear of the scroll's rolled ends, of the map's
column and of the screen's edge.

    python3 tests/hearth/narrow.py [known] [way] [asks] [action] [desks] [phones] [728x959] ...   (the four, what gives way, the questions, the middle of the action, the desks, the phones, or some sizes; with none named, all of it)"""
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
# (everything put away again: no card, no question, nothing said, no raid, the pointer off the screen, the middle of the day.
# And the ground that the big words, a card or a question had a frame ago, TOWN.claim: the game lets go of it with the next
# frame it draws, but here a thing is put away and the next one set up with no frame between, and the fire's words wait
# for whatever has their ground. A town grown this far is named a hamlet in its first moments, in big words, on its own:
# those were wiped away here, their ground was not, and the words set up next were put back to their start by it)
CLEAR = """(() => { if (UI.open) closeUI(); TOWN.sel = null; HARMY.wheel = null; TPICK.list = null; TOWN.ask = null; TOWN.place = null; TOWN.report = null; TOWN.repq = []; G.banner = null; G.bannerQ.length = 0; G.says.length = 0; G.sayCur = null; HUI.toasts.length = 0; HMSG.toastOn = 0; TOWN.feed.length = 0; TOWN.claim = []; TOWN.claimN = [];
  HS.raid = null; HWITCH.boss = null; if (window.__look) window.hBossLook = window.__look; HS.weary = 0; if (TOWN.cmdv) hCmdView(false); mouse.x = mouse.y = mouse.ux = mouse.uy = -99; G.clock = .4; return 1; })()"""
SAID = 'The fire remembers every hand that fed it, and it will not forget yours while the wall still stands.'
BANNER = "G.banner = { keep: 1, text: 'THE MATRIARCH OF THE LONG WOOD IS QUIET', sub: 'break open what they kept, and raise your banner by its fire: then it is yours, and sends a cart home each morning', deed: 'a deed: first light, +5 renown', t: 60 }; 0"
# (the big words with a title that fills a phone's room at the bigger letters; the waking by the fire after a fall; two lines of
# news that will not go in the column in six lines: a stronghold sized up as you come near it, and what a fall costs)
HAMLET = "G.banner = { keep: 1, text: 'HEARTHHOLD IS A HAMLET', sub: 'wanderers come a fifth more often. the council can learn what a hamlet can now', deed: '+15 renown, 40 wood, 25 stone, 20 food', t: 60 }; 0"
WAKING = "G.banner = { keep: 1, text: 'YOU WAKE BY THE FIRE', sub: 'someone carried you home. you are weary until dawn', t: 60 }; 0"
SIZEUP = "hSay('Saltmarsh: the hall of Odran. 13 of their people stand between you and its fire. You come alone: HOPELESS (3%). Their captain alone would be too much for you: come back with iron.', '#b9bdd0'); 0"
FELL = "hSay('The fall has left you weary: until dawn your breath comes back slower, and you run a little slower.', '#ffb38a'); 0"
COUNT = "(() => { hRaidStart(); if (HS.raid) HS.raid.seen = 1; return !!HS.raid; })()"
MORNING = "hTell('MORNING', '#ffd35a', [['Overnight: +45 wood (hamlet +40, five souls +20, the fire -15)', '#e9dcc0'], ['+12 stone (the quarry +12)', '#e9dcc0'], ['-30 food (meals -42, the farm +12)', '#e9dcc0']], 0, { ic: HUI_IC.sun }); if (TOWN.report) TOWN.report.t = 30; 0"
# (friends in the town, without a wire: the host's code up, and each friend let in as their first word would let them in)
HOST = """n => { if (COOP.role !== 'host') { COOP.role = 'host'; COOP.me = 'h'; COOP.hostName = coopName(); SIG.role = 'host'; SIG.code = 'QK7M2PWX9B'; SIG.mode = 'world'; COOP.gcode = 'QK7M2PWX9B'; SIG.everOk = 1; }
  (window.__names || [['g1', 'GUESTB'], ['g2', 'WILLOWMERE']]).slice(0, n).forEach(([id, name]) => { if (COOP.peers.has(id)) return; COOP.peers.set(id, { id, pc: { close() {} }, open: true, ok: false, name, snaps: [], heard: 0, connT: 0, dc: { readyState: 'open', send(s) { }, close() {} } }); onRaw(COOP.peers.get(id), JSON.stringify({ t: 'hello', v: NETV, n: name, sk: 0, ht: 0, tr: 0 })); });
  for (let i = 0; i < 30; i++) tick(); return hCoWardens().length; }"""
# the longest question there is: a rider ahead of a band, whose price the store cannot meet (63-director.js hRiderTribute,
# through the game's own rider: four paragraphs and five answers). The store and the rival are put back as they were: the
# question keeps its words. It says how many answers it came with
RIDER = """(() => { const S = HS, keep = Object.assign({}, S.stock), r = S.rivals[0], str = r.str, scar = r.scar; Object.assign(S.stock, { food: 3, wood: 2, iron: 0 }); r.str = Math.max(r.str, 6); r.scar = 0;
  const R = hRaidStart('assault', 0); if (R) { R.seen = 1; hEnvoy(r, 'tribute', R); } Object.assign(S.stock, keep); r.str = str; r.scar = scar; return TOWN.ask ? TOWN.ask.opts.length : 0; })()"""
# (the fire's words, all of them said and none yet fading: they stand 1.4 ticks a letter and 190 more, 1-hearth.js. At 400,
# as this was set before, a line this long had already gone by the first tick, and the moment looked at nothing)
SAY = "G.sayCur = { text: %s, who: 'ember', t: 200 }; 0" % json.dumps(SAID)
NEWS = "hSay('The bell! Everyone indoors.', '#ff9a8a'); hSay('The watch calls it: a band is on the east road, nine strong, making for the east gate.', '#ff9a8a'); 0"
MOMENTS = {
    'nothing more': ["0"],
    'the big words': [BANNER],
    "the fire's words": [SAY],
    'word of a thing done': ["HUI.toasts.push({ title: 'THE COUNCIL HAS LEARNED A NEW THING', sub: 'the mason can raise a wall of dressed stone now, and a gate to go with it', col: HUI.gold, ic: HUI_IC.star, t: 20, at: G.time, keep: 1 }); HMSG.toastOn = 1; 0"],
    'a MORNING card': [MORNING],
    'a question': ["hAsk('A RIDER AT THE GATE', '#ffd35a', ['A rider from the hold over the hills asks for bread and a night by your fire, and offers iron for it.', 'Will you take them in?'], [['TAKE THEM IN', () => { }], ['SEND THEM ON', () => { }], ['ASK WHAT THEY CARRY', () => { }]]); 0"],
    "a question, and the fire's words": ["hAsk('A RIDER AT THE GATE', '#ffd35a', ['A rider from the hold over the hills asks for bread and a night by your fire, and offers iron for it.', 'Will you take them in?'], [['TAKE THEM IN', () => { }], ['SEND THEM ON', () => { }], ['ASK WHAT THEY CARRY', () => { }]]); 0", SAY],
    "a question, the fire's words and the news": ["hAsk('A RIDER AT THE GATE', '#ffd35a', ['A rider from the hold over the hills asks for bread and a night by your fire, and offers iron for it.', 'Will you take them in?'], [['TAKE THEM IN', () => { }], ['SEND THEM ON', () => { }], ['ASK WHAT THEY CARRY', () => { }]]); 0", SAY, NEWS],
    'the longest question (a rider ahead of a band, whose price the store cannot meet)': [RIDER],
    "the longest question, and the fire's words": [RIDER, SAY],
    # (the boss is a stand-in, and held: the game looks about for a real one every 15 ticks, and would take this one's bar
    # down between the setting of a moment and the look at it, on some runs and not on others. CLEAR gives the look back)
    'a raid and a boss': ["(() => { hRaidStart(); if (HS.raid) HS.raid.seen = 1; window.__look = window.__look || hBossLook; window.hBossLook = function () {}; HWITCH.boss = { name: 'the matriarch of the long wood', hp: 60, maxhp: 100, id: 5 }; return !!HS.raid; })()"],
    "the barracks' card": ["TOWN.sel = Object.keys(HS.lots).find(k => HS.lots[k].k === 'barracks'); 0"],
    "the hearth's card, and the big words": ["TOWN.sel = '0p'; 0", BANNER],
    "the hearth's card, and word of a thing done": ["TOWN.sel = '0p'; 0", "HUI.toasts.push({ title: 'THE COUNCIL HAS LEARNED A NEW THING', sub: 'the mason can raise a wall of dressed stone now, and a gate to go with it', col: HUI.gold, ic: HUI_IC.star, t: 20, at: G.time, keep: 1 }); HMSG.toastOn = 1; 0"],
    'the view from above': ["hCmdView(true); 0"],
    'a building in hand': ["hPlaceStart('house'); 0"],
    'weary after a fall': ["HS.weary = hTownDay(); 0"],
    "weary, and a raid's count": ["HS.weary = hTownDay(); 0", COUNT],
    "a raid's count, and the big words": [COUNT, BANNER],
    "weary, a raid's count, and the waking's big words": ["HS.weary = hTownDay(); 0", COUNT, WAKING],
    'the big words, their title filling the room': [HAMLET],
    "the waking's big words, and what the fall costs in the news": [FELL, WAKING],
    'a stronghold sized up in the news': [SIZEUP],
    'a stronghold sized up in the news, and the big words': [SIZEUP, BANNER],
    # (the fire speaks as the big words come up: on a phone held sideways its words stand in the middle, and the lines under the scroll lay across them)
    "the big words, and the fire's words": [BANNER, SAY],
    # (on a phone held sideways word of a thing done stands in the middle, and a line of news laid as wide as its words ran under it)
    'word of a thing done, and a stronghold sized up in the news': ["HUI.toasts.push({ title: 'THE COUNCIL HAS LEARNED A NEW THING', sub: 'the mason can raise a wall of dressed stone now, and a gate to go with it', col: HUI.gold, ic: HUI_IC.star, t: 20, at: G.time, keep: 1 }); HMSG.toastOn = 1; 0", SIZEUP],
}
# (the head of the column pushed down by a raid's count and a boss's bar, and something more come to stand under it)
MOMENTS['a raid and a boss, and word of a thing done'] = MOMENTS['a raid and a boss'] + MOMENTS['word of a thing done']
MOMENTS["a raid and a boss, and the fire's words"] = MOMENTS['a raid and a boss'] + MOMENTS["the fire's words"]
COUNT_WORD = {1: 'one friend is', 2: 'two friends are', 3: 'three friends are'}
# what there is still no room for, by size: left out of the looking, and named in the line the test prints. (Nothing now.)
LEFT = {}


def town(size, phone):
    t = Town(size=size, phone=phone, quests=True); t.bad += bad; t.errs[:0] = errs
    t.js(GROWN); t.wake(); t.js("HU.cmd.x = HU.cmd.px = hMid(); HU.cmd.y = HU.cmd.py = HPLAN.fire + 40; 0"); t.step(40); t.js(TIDY); t.js(QUIET)
    # (the deeds a grown town has done already are counted now, and nothing said: told one by one as the game finds them,
    # word of them came up in whatever moment was being looked at, on some runs and not on others. And so is what the town is
    # called by now: HEARTHHOLD IS A HAMLET, in big words, held back whatever was looked at a second or two in)
    t.js("HEC.quiet = 1; hDeedsTick(); HTIER_RT.quiet = 1; hTierTick(); HUI.toasts.length = 0; HMSG.toastOn = 0; 0")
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
        if q in (BANNER, HAMLET, WAKING): t.js("G.banner = null; G.bannerQ.length = 0; 0"); t.js(q); t.js("if (HS.raid) HS.raid.seen = 1; 0"); t.step(1)
    t.js("mouse.x = mouse.y = mouse.ux = mouse.uy = -99; 0"); t.look()
    return t.js("__tidyOver()") + t.js("__tidy()")


def sizes(S, phone, make=None, most=2, tag=''):
    """Every moment at each size, alone and then with friends in the town. (make: another town than this file's own;
    most: how many friends; tag: what the town is, said before each line. tests/hearth/narrowlate.py)"""
    S = [s for s in S if not want or '%dx%d' % s in want or ('phones' if phone else 'desks') in want]
    if not S: return
    t = (make or town)(S[0], phone)
    for friends in (0, most):
        if friends: t.js(CLEAR); n = t.pg.evaluate(HOST, friends); t.check('%s%s let into the town' % (tag, COUNT_WORD[friends]), n == friends, n)
        for size in S:
            t.resize(*size); t.step(3); found, n, left = {}, 0, LEFT.get(size, ())
            for name in MOMENTS:
                if (name, friends) in left or (name == 'the view from above' and not t.js("!!hCmdAny()")): continue
                n += 1; o = moment(t, MOMENTS[name])
                if o: found[name] = o[:3]
            t.js(CLEAR)
            t.check('%s%dx%d%s: at %d moments on foot%s nothing lies on anything else%s' % ((tag,) + size + (' phone' if phone else '', n, ', with %s in the town,' % COUNT_WORD[friends].rsplit(' ', 1)[0] if friends else '', ' (left out: %s)' % ', '.join(q[0] for q in left if q[1] == friends) if any(q[1] == friends for q in left) else '')), n > 0 and not found, [sorted(found)] + list(found.values())[:2] if found else '')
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
    t.js(CLEAR); n = t.pg.evaluate(HOST, 2); t.look(); t.step(2); t.look(); g = t.js("[TOWN.codeAt ? TOWN.codeAt[1] : null, HCO.spots ? HCO.spots.map(q => q && q[1]) : null, HCO.memAt ? HCO.memAt[1] : null]")
    t.check('1280x720, hosting: the MEMBERS line stands 21 under the top of the code, where the first friend always stood, the first friend 15 under that line, and the next 35 under them',
            n == 2 and g[0] is not None and bool(g[1]) and len(g[1]) == 2 and None not in g[1] and g[2] is not None and g[2] - g[0] == 21 and g[1][0] - g[2] == 15 and g[1][1] - g[1][0] == 35, [n, g])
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


def asks():
    """A question that has no clear place in a low window, and the fire's words when a question comes."""
    # (its box, how wide it is laid, and its answers as they are drawn: how many of them, and whether each is inside the box)
    FIVE = """(() => { const A = TOWN.ask; if (!A) return null; __tidyOver(); const L = hAskLay(VS.uw, VS.uh), b = L.box, T = __T.T.filter(q => A.opts.some(o => o[0] === q.s));
      return { n: A.opts.length, box: b.slice(0, 4).map(Math.round), uw: VS.uw, uh: VS.uh, w: L.w, said: T.length, inside: T.every(q => q.q[0] >= b[0] && q.q[0] + q.q[2] <= b[2] && q.q[1] >= b[1] && q.q[1] + q.q[3] <= b[3]) }; })()"""
    SAID_NOW = "(__tidyOver(), __T.T.some(q => q.s.startsWith(%s)))" % json.dumps(SAID[:12])   # (are the fire's words on the screen)
    WOUNDS = "(__tidyOver(), __T.P.filter(p => p.st === 'hud' && p.q[0] < 10 && Math.abs(p.q[1] - (VS.uh - HUD_M - 43)) < 2).length)"
    for phone, S in ((False, [(900, 520), (1024, 560), (800, 600), (1280, 720)]), (True, [(568, 320), (667, 375), (320, 568)])):
        t = town(S[0], phone)
        for size in S:
            t.resize(*size); t.step(3); t.js(CLEAR); n = t.js(RIDER); t.step(2); t.look(); o = t.js("__tidyOver()") + t.js("__tidy()"); L = t.js(FIVE) or {}
            if size in ((900, 520), (568, 320)): t.shot('hearth_narrow_rider_%dx%d.png' % size)
            whole = bool(L) and L['said'] == 5 and L['inside'] and L['box'][0] >= 0 and L['box'][1] >= 0 and L['box'][2] <= L['uw'] and L['box'][3] <= L['uh']
            t.check("%dx%d%s: a rider ahead of a band, whose price the store cannot meet: the question is on the screen whole, its five answers in it, and lies on nothing" % (size + (' phone' if phone else '',)), n == 5 and whole and not o, [n, L] + o[:3])
            if size == (1280, 720): t.check('1280x720: where there is room it is as wide as it always was (264), and your wounds are on the screen beside it', L.get('w') == 264 and t.js(WOUNDS) == 1, [L, t.js(WOUNDS)])
            if size == (900, 520):
                a = t.js(WOUNDS); t.js(CLEAR); t.step(2); t.look(); b = t.js(WOUNDS)
                t.check('900x520: your wounds wait for it, whole (it has no other place), and are back when it is answered', a == 0 and b == 1, [a, b])
        done(t)
    # the fire's words, up when a question comes. Where they would lie on it they wait, and are said from their start once it is answered
    t = town((900, 520), False)
    for size in ((900, 520), (800, 600), (640, 900)):
        t.resize(*size); t.step(3); t.js(CLEAR); t.js(SAY); t.step(2); t.look(); s0 = t.js(SAID_NOW); g = t.js("HS.rivals[0].grudge")
        n = t.js(RIDER); t.step(2); t.look(); o = t.js("__tidyOver()") + t.js("__tidy()"); s1 = [t.js(SAID_NOW), t.js("!!G.sayCur && G.sayCur.text === %s" % json.dumps(SAID))]
        if size == (900, 520): t.shot('hearth_narrow_rider_say_900x520.png')
        t.check("%dx%d: the fire's words are up when the rider's question comes: they wait for it (not said over it, not lost), and nothing lies on anything" % size, s0 and n == 5 and s1 == [False, True] and not o, [s0, n, s1] + o[:3])
        ok = t.press('REFUSE'); t.step(30); t.look(); s2 = [t.js("!!TOWN.ask"), t.js(SAID_NOW), t.js("G.sayCur ? G.sayCur.t : -1")]; t.js("HS.rivals[0].grudge = %s; 0" % json.dumps(g))
        t.check("%dx%d: the question answered, the fire's words are said, from their start" % size, ok and s2[0] is False and s2[1] and 0 < s2[2] <= 60, [ok, s2])
    # ... and where there is room for both, both stand, as they always did
    t.resize(1280, 720); t.step(3); o = moment(t, MOMENTS["a question, and the fire's words"]); s = [t.js(SAID_NOW), t.js("!!TOWN.ask"), t.js("G.sayCur ? G.sayCur.t : -1")]
    t.check("1280x720: a question and the fire's words both stand, the words going on as they were, and neither lies on the other", s[0] and s[1] and s[2] >= 200 and not o, [s] + o[:3])
    t.js(CLEAR); done(t)


# a question of any length, in the low windows at a desk. What a rider says is as long as the names and the numbers in it
# (which hall, whose rider, of what temper, how much is asked): no two countries ask it in the same words, and the walk
# above meets one length a run. Here the same question is made longer a word at a time, thirty lengths of it. (One run
# of the whole suite dealt a rider from Cinderfall whose question, at the one width that goes in beside the map, came to
# end between 2 and 6 from the foot of a 900x520 window: whole on the screen by the question's own measure, no place at
# all by the measure of everything else, and so laid in the middle, across the map, with the room beside it empty.)
# where: [how wide, how high, its box, the room beside the map's column, on that column, off the foot, some width is
# whole on the screen, off a side, the panel as drawn]
ASKFIT = """(() => { render(1); __tidyOver(); const uw = VS.uw, uh = VS.uh, A = TOWN.ask, L = hAskLay(uw, uh), b = L.box, C = TOWN.colRN || [], cl = C.reduce((m, r) => Math.min(m, r[0]), uw), room = cl - HUD_GAP - HUD_M, top = Math.max(34, (TOWN.barH || 0) + 5);
  const on = C.some(r => b[0] < r[0] + r[2] && b[2] > r[0] && b[1] < r[1] + r[3] && b[3] > r[1]); let fits = false; for (let w = 200; w <= uw - 12 && !fits; w += 2) fits = top + hAskRows(A, w).h + 20 <= uh - 2;
  const P = __T.P.filter(p => p.st === 'panel').pop(); return [L.w, L.h, b.map(Math.round), room, on, b[3] > uh, fits, b[0] < 0 || b[2] > uw, P ? P.q.map(Math.round) : null]; })()"""
def longer(make=None, tag=''):
    t = (make or town)((900, 520), False)
    for size in ((800, 600), (900, 520), (1024, 560)):
        t.resize(*size); t.step(3); t.js(CLEAR); n = t.js(RIDER); t.step(2); t.look(); base = t.js("TOWN.ask.lines[0]"); bad = []; seen = 0
        for k in range(0, 31):
            t.js("TOWN.ask.lines[0] = %s + ' and more'.repeat(%d); 0" % (json.dumps(base), k)); w, h, b, room, on, foot, fits, side, P = t.js(ASKFIT)
            drawn = bool(P) and P[0] == b[0] and P[2] == w; seen += drawn
            if not drawn or (on and w <= room) or (foot and fits) or side: bad.append([k, w, h, b, room, on, foot, fits, side, P])
        t.js(CLEAR)
        t.check("%s%dx%d: a rider's question made longer a word at a time, thirty lengths of it: where it is no wider than the room beside the map it is never laid across the map, it is whole on the screen wherever some width of it is, and never off a side" % ((tag,) + size), n == 5 and seen == 31 and not bad, [n, seen] + bad[:3])
    done(t)


def action():
    """The middle of the action: the mark of a fall, the big words' own box, a raid's count that waits for them and is back,
    and a siege under the horn with its captain's bar up."""
    WEARY = """(() => { __tidyOver(); const W = __T.T.filter(q => q.s === 'WEARY'), P = __T.P.filter(p => p.st === 'hud' && Math.round(p.q[2]) === HUD_COLW && Math.round(p.q[3]) === 43);
      return [hWearyOn(), W.length, W.length === 1 && P.some(p => W[0].q[0] >= p.q[0] && W[0].q[0] + W[0].q[2] <= p.q[0] + p.q[2] && W[0].q[1] >= p.q[1] && W[0].q[1] + W[0].q[3] <= p.q[1] + p.q[3])]; })()"""
    ROLLS = """(() => { __tidyOver(); const S = __T.S[0], B = hBannerBox(VS.uw, VS.uh); if (!S || !B) return null; const q = S.q; return [B.slice(0, 4).map(Math.round), q.map(Math.round), B[0] <= q[0] && B[1] <= q[1] && B[2] >= q[0] + q[2], q[0] >= 0 && q[0] + q[2] <= VS.uw]; })()"""
    CNT = "(__tidyOver(), __T.T.filter(q => /^\\d+:\\d\\d$/.test(q.s)).length)"
    for phone, S in ((False, [(1280, 720), (900, 520)]), (True, [(320, 568), (568, 320), (360, 640)])):
        t = town(S[0], phone)
        for size in S:
            t.resize(*size); t.step(3); o = moment(t, MOMENTS['weary after a fall']); w = t.js(WEARY)
            if size in ((900, 520), (568, 320)): t.shot('hearth_narrow_weary_%dx%d.png' % size)
            t.check('%dx%d%s: weary after a fall: the mark is in the plate of your wounds, and lies on nothing' % (size + (' phone' if phone else '',)), w == [True, 1, True] and not o, [w] + o[:3])
            o = moment(t, MOMENTS['the big words']); r = t.js(ROLLS)
            t.check("%dx%d%s: the big words' own box (what the news keeps clear of) holds the scroll's rolled ends, and the scroll is on the screen" % (size + (' phone' if phone else '',)), bool(r) and r[2] and r[3] and not o, [r] + o[:3])
            if size == (360, 640):
                o = moment(t, MOMENTS['the big words, their title filling the room']); r = t.js(ROLLS); t.shot('hearth_narrow_hamlet_360x640.png')
                t.check('360x640 phone: a title that fills the room keeps its big letters, on a scroll that is on the screen whole and on nothing', bool(r) and r[1][3] == 42 and r[2] and r[3] and not o, [r] + o[:3])
            if size == (568, 320):
                o = moment(t, MOMENTS["weary, a raid's count, and the waking's big words"]); c1 = t.js(CNT); t.shot('hearth_narrow_waking_568x320.png')
                t.js("G.banner = null; G.bannerQ.length = 0; 0"); t.step(3); t.look(); c2 = t.js(CNT); o2 = t.js("__tidyOver()") + t.js("__tidy()")
                t.check("568x320 phone: the waking's big words with a raid's count up lie on nothing (what they stand on waits, whole), and the count is on the screen once they have gone", not o and c2 == 1 and not o2, [c1, c2] + o[:3] + o2[:2])
        t.js(CLEAR)
        # a siege under the horn, its captain's bar up (one country, as siege.py makes it: seed 50)
        pick = t.js("""(seed => { SEED = seed; HC.key = null; hCountryMake(); HS.rivals = []; hRaidBegin(); for (const rv of HS.rivals) { rv.truce = 0; rv.out = 0; } HU.truce = {};
          const ring = K => HC.regs[HC.sites[K.id].reg].ring * 10 + HC.sites[K.id].lv, by = {}; for (const K of Object.values(HC.castles).sort((a, b) => ring(a) - ring(b))) { const s = HC.sites[K.id]; if (K.wet || K.tier !== K.lay || by[K.tier] !== undefined) continue; by[K.tier] = K.id; } return by; })(50)""")
        t.js(QUIET); C = pick.get('fortress', pick.get('castle'))
        GO = "(id => { const K = HC.castles[id], c = HU.cmd; c.x = c.px = K.gate.x; c.y = c.py = K.yS + 100; c.path = null; c.mx = null; c.inv = 1e9; c.hp = c.maxhp; c.st = 'idle'; TOWN.snap = 1; G.banner = null; G.bannerQ.length = 0; TOWN.feed.length = 0; G.says.length = 0; G.sayCur = null; return 1; })(%d)" % (C if C is not None else -1)
        HORN = "(id => { const s = HC.sites[id], V = HSITE.live[id]; hCastleAlarm(s, HU.cmd, 1); const u = V.units.find(u => u.capS && hAlive(u)); if (u) HWITCH.boss = u; return !!u; })(%d)" % (C if C is not None else -1)
        PLATE = "(__tidyOver(), [__T.T.filter(q => /^(INNER )?GATE /.test(q.s)).length, __T.T.filter(q => q.s.startsWith('THE SIEGE OF')).length, !!HWITCH.boss, VS.uh])"
        if C is None: t.check('a country with a stronghold to stand before', False, pick)
        else:
            t.js(GO); t.step(40); t.js(GO); cap = t.js(HORN); t.step(2)
            for size in ([(568, 320), (320, 568), (360, 640)] if phone else [(900, 520), (1024, 560), (800, 600)]):
                t.resize(*size); t.js(GO); t.js(HORN); t.step(3); t.js(GO); t.js("mouse.x = mouse.y = mouse.ux = mouse.uy = -99; 0"); t.look(); o = t.js("__tidyOver()") + t.js("__tidy()"); p = t.js(PLATE)
                if size in ((900, 520), (568, 320)): t.shot('hearth_narrow_siege_%dx%d.png' % size)
                t.check("%dx%d%s: under a stronghold's horn, its captain's bar up: the siege's plate says how the gate stands, and nothing lies on anything" % (size + (' phone' if phone else '',)), cap and p[0] == 1 and p[2] and not o, [cap, p] + o[:3])
        done(t)


def way():
    """Where the screen has no room for two things, the lesser gives way to the one that came, and is back when it has gone:
    the task at hand, a phone's dock, the code a friend joins with and each friend's plate, for the big words, a MORNING card
    and a question. And a card steps aside from what cannot give way."""
    PARCH = "(__tidyOver(), __T.P.filter(p => p.st === 'parch').length)"
    NAMES = "(__tidyOver(), __T.T.filter(q => /^(GUESTB|WILLOWMERE|OPEN TO FRIENDS)/.test(q.s)).length)"
    NONEWS = "TOWN.feed.length = 0; HUI.toasts.length = 0; 0"   # (word of a friend's coming names them too: only the code and the plates are counted)
    CARDX = "(__tidyOver(), (__T.P.find(p => p.st === 'panel') || { q: [-1] }).q[0])"   # (where the card was drawn, across)
    CLASSES = "(__tidyOver(), ['BLADE', 'PIKE', 'BOW', 'AXE', 'SCOUT', 'MEDIC'].filter(n => __T.T.some(q => q.s === n)).length)"
    has = lambda t, name: any(q[0] == 'btn:' + name for q in t.tags())
    # the head of the column pushed down by a raid's count and a boss's bar: word of a thing done, or the fire's words, has
    # not the room there with the task too (over the squads at a desk, over a thumb's button on a phone). The task waits
    # for them, and is back after
    TOLD = "(__tidyOver(), __T.T.filter(q => /^THE COUNCIL HAS LEARNED/.test(q.s)).length)"; SPOKEN = "(__tidyOver(), __T.T.filter(q => /^The fire remembers/.test(q.s)).length)"
    def pushed(t, where, how):
        for what, name, up in (('word of a thing done', 'a raid and a boss, and word of a thing done', TOLD), ("the fire's words", "a raid and a boss, and the fire's words", SPOKEN)):
            o0 = moment(t, MOMENTS['a raid and a boss']); p0 = t.js(PARCH); o = moment(t, MOMENTS[name]); p1 = [t.js(PARCH), t.js(up)]
            t.js("HUI.toasts.length = 0; HMSG.toastOn = 0; G.says.length = 0; G.sayCur = null; 0"); t.step(2); t.look(); p2 = t.js(PARCH)
            t.check('%s: with a raid and a boss up, %s %s: the task waits for it, and is back after' % (where, what, how), not o0 and not o and p0 == 1 and p1 == [0, 1] and p2 == 1, [[p0, p1, p2]] + o[:3])
    t = town((800, 600), False)
    # a question in a window with no room for it and the task both: the task waits, and is back when it is answered
    t.js(CLEAR); t.step(2); t.look(); a0 = t.js(PARCH); o = moment(t, MOMENTS['a question']); a1 = t.js(PARCH); t.js(CLEAR); t.step(2); t.look(); a2 = t.js(PARCH)
    t.check('800x600: a question is on nothing, the task at hand waits for it, and is back once it is answered', not o and [a0, a1, a2] == [1, 0, 1], [[a0, a1, a2]] + o[:3])
    # the six classes of the barracks, each name whole, in the narrowest window
    t.resize(640, 900); t.step(3); o = moment(t, MOMENTS["the barracks' card"]); n = t.js(CLASSES)
    t.check("640x900: the barracks' card names its six classes whole", n == 6 and not o, [n] + o[:3])
    # a card steps aside from the buttons under the map; in the ordinary window it stands where it always stood
    t.resize(900, 520); t.step(3); o = moment(t, MOMENTS["the barracks' card"]); x = t.js(CARDX); mid = t.js("Math.round((VS.uw - 368) / 2)")
    t.check("900x520: the barracks' card stands aside from the buttons under the map, on nothing", not o and x < mid, [x, mid] + o[:3])
    # (the map, a square, leaves the middle wider than it was: in a window 900 wide there is room for the task and the word both)
    t.resize(800, 520); t.step(3); pushed(t, '800x520', 'is on nothing')
    # lower still there is no room for word of a thing done even with the task out: it waits, and is told when the count
    # and the bar have gone
    t.resize(760, 420); t.step(3); o = moment(t, MOMENTS['a raid and a boss, and word of a thing done']); q1 = [t.js(TOLD), t.js("HUI.toasts.length")]
    t.js("HS.raid = null; HWITCH.boss = null; 0"); t.step(2); t.look(); t.step(3); t.look(); o2 = t.js("__tidyOver()"); q2 = t.js(TOLD)   # (two frames: what has room is known from the one before)
    t.check('760x420: with a raid and a boss up there is no room at all for word of a thing done: it waits, nothing lies on anything, and it is told when they have gone', not o and q1 == [0, 1] and q2 == 1 and not o2, [q1, q2] + o[:3] + o2[:3])
    t.resize(1280, 720); t.step(3); o = moment(t, MOMENTS["the barracks' card"]); x = t.js(CARDX)
    t.check("1280x720: the barracks' card stands where it always stood (222 across), on nothing", not o and x == 222, [x] + o[:3])
    # friends in the town: their plates and the code wait for the big words where those have no other place, and are back
    t.js(CLEAR); n = t.pg.evaluate(HOST, 2); t.js(NONEWS); t.look(); t.step(2); t.look(); b0 = t.js(NAMES)
    o = moment(t, MOMENTS['the big words']); b1 = [t.js(NAMES), t.js(PARCH)]
    t.check('1280x720, two friends: the big words are on nothing, and nothing has to wait for them', n == 2 and b0 == 3 and b1 == [3, 1] and not o, [n, b0, b1] + o[:3])
    t.resize(800, 600); t.step(3); t.js(CLEAR); t.step(2); t.look(); c0 = t.js(NAMES); o = moment(t, MOMENTS['the big words']); c1 = t.js(NAMES); t.js(CLEAR); t.step(2); t.look(); c2 = t.js(NAMES)
    t.check('800x600, two friends: the big words are on nothing, the code or a friend under them waits, and is back after', not o and c0 == 3 and c1 < 3 and c2 == 3, [[c0, c1, c2]] + o[:3])
    done(t)
    t = town((568, 320), True)
    # the smallest phone held sideways: the task and the dock wait for the big words, and are back, the dock's buttons with them
    t.js(CLEAR); t.step(2); t.look(); d0 = [t.js(PARCH), has(t, 'LEDGER')]; o = moment(t, MOMENTS['the big words']); d1 = [t.js(PARCH), has(t, 'LEDGER')]; t.js(CLEAR); t.step(2); t.look(); d2 = [t.js(PARCH), has(t, 'LEDGER')]
    t.check('568x320 phone: the big words are on nothing and under no thumb, the task and the dock wait for them, and are back after', not o and d0 == [1, True] and d1 == [0, False] and d2 == [1, True], [d0, d1, d2] + o[:3])
    # a raid's count has the head of the column there: the task would be under the stick, and waits for the raid to end
    o = moment(t, MOMENTS['a raid and a boss']); e1 = t.js(PARCH); t.js(CLEAR); t.step(2); t.look(); e2 = t.js(PARCH)
    t.check('568x320 phone: with a raid and a boss up nothing is under a thumb: the task waits, and is back after', not o and [e1, e2] == [0, 1], [[e1, e2]] + o[:3])
    # a card steps aside from the dock, which stays, and can be pressed
    o = moment(t, MOMENTS["the barracks' card"]); f = [has(t, 'LEDGER'), has(t, 'close card') or has(t, 'TAKE DOWN')]
    t.check("568x320 phone: the barracks' card stands aside from the dock, and the dock is still there", not o and f[0], [f] + o[:3])
    # where there is room nothing waits
    t.resize(844, 390); t.step(3); o = moment(t, MOMENTS['the big words']); g = [t.js(PARCH), has(t, 'LEDGER')]
    t.check('844x390 phone: the big words are on nothing, and the task and the dock stay', not o and g == [1, True], [g] + o[:3])
    t.resize(320, 568); t.step(3); pushed(t, '320x568 phone', 'is on nothing and under no thumb')
    # a MORNING card with friends in the town on a small phone: their plates wait for it, and are back when it is closed
    t.resize(320, 568); t.step(3); t.js(CLEAR); n = t.pg.evaluate(HOST, 2); t.js(NONEWS); t.look(); t.step(2); t.look(); h0 = t.js(NAMES)
    o = moment(t, MOMENTS['a MORNING card']); h1 = t.js(NAMES); shut = t.tap('close card'); t.step(2); t.look(); h2 = [t.js(NAMES), t.js("!!TOWN.report")]
    t.check('320x568 phone, two friends: a MORNING card is on nothing; closed with its x, the code and both friends are on the screen', n == 2 and not o and h0 == 3 and shut and h2 == [3, False], [n, h0, h1, shut, h2] + o[:3])
    done(t)


def boss():
    """The bar of a great thing near you, under a name as long as the longest there is (an outlaw chief's, 190 dots of it):
    the whole name is on its plate, with room each side for the two marks beside it. In one line it ran off both ends of the
    plate, which is no wider than 166 on a phone held upright."""
    LONG = "(() => { const L = HCHIEF.map(n => n + ', the outlaw chief').sort((a, b) => textW(b.toUpperCase()) - textW(a.toUpperCase())); HWITCH.boss.name = L[0]; return L[0]; })()"
    PLATE = """(() => { const o = __tidyOver().concat(__tidy()), P = __T.P.filter(p => p.st === 'glass').map(p => p.q)[0], nm = HWITCH.boss.name.toUpperCase(), T = P ? __T.T.filter(t => nm.includes(t.s) && t.q[1] >= P[1] && t.q[1] + t.q[3] <= P[1] + P[3] && t.q[0] + t.q[2] > P[0] - 40 && t.q[0] < P[0] + P[2] + 40) : [];   // (the name's own lines, also where they run off the plate; not the task's line that stands beside it at a desk)
      return { o, P: P && P.map(Math.round), T: T.map(t => [t.s, Math.round(t.q[0]), Math.round(t.q[0] + t.q[2])]) }; })()"""
    for S, phone in ((PHONES, True), (DESKS, False)):
        t = town(S[0], phone)
        for size in S:
            t.resize(*size); t.js(CLEAR); t.step(3)
            for q in MOMENTS['a raid and a boss']: t.js(q)
            name = t.js(LONG); t.step(2); t.js("mouse.x = mouse.y = mouse.ux = mouse.uy = -99; 0"); t.look(); o = t.js(PLATE); P, T = o['P'], o['T']
            whole = ' '.join(q[0] for q in T) == name.upper(); room = bool(P) and all(q[1] - 12 >= P[0] and q[2] + 12 <= P[0] + P[2] for q in T)
            t.check('%dx%d%s: a great thing near, under the longest name there is: all of the name is on its plate, with room for the mark at each end, and nothing lies on anything else' % (size + (' phone' if phone else '',)), bool(P) and bool(T) and whole and room and not o['o'], [name, P, T] + o['o'][:2])
        t.js(CLEAR); done(t)


if __name__ == '__main__':   # (taken in by tests/hearth/narrowlate.py, nothing of this runs)
    if not want or 'known' in want: known()
    if not want or 'boss' in want: boss()
    if not want or 'way' in want: way()
    if not want or 'asks' in want: asks(); longer()
    if not want or 'action' in want: action()
    sizes(DESKS, False)
    sizes(PHONES, True)
    for e in errs[:10]: print(e[:400])
    print('errors on the page: %d   checks that failed: %d' % (len(errs), bad))
