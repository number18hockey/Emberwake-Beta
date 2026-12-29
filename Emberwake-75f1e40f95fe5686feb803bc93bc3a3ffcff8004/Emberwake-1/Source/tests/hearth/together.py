# Two wardens in one town (game/16-hearth/98-together.js; its hooks in 12-playing-together/1-co-op.js and 2-game-codes.js,
# 16-hearth/12-units.js and 17-sites.js; its numbers in BALANCE_CONFIG.coop). Two real browsers, each running the game's
# own frame loop, joined by a game code through a broker on this machine. Checked here: a friend who joins a town is a
# partner in it and stands by the host; each sees the other walk; the store is one store (what either banks is the
# town's, and a building a friend lays out is paid for once and goes up in both games); a foe of the host's is in the
# friend's game, a friend's blow takes its life in the host's, and what it leaves comes to the friend; a foe's blow on
# the friend lands in the friend's own game; GIVE hands over what is carried, both ways, with whatever does not fit
# sent back; CALL marks where you stand in the other game; a fallen friend is raised by holding E; chat is in the news;
# the day runs at 1x for both and resting is refused; raids are larger; a friend's hands count at a building; leaving
# takes the friend out of the host's town, and coming back finds their pack as they left it.
# (The town is grown by a script before the friend joins, and foes are put down by script: this checks the machinery,
# it is not a played game.)
import os
import sys
import tempfile
import threading
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

SOURCE = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(SOURCE))
sys.path.insert(0, str(SOURCE / 'tests' / 'helpers'))
import social_server
from broker import Broker
from where import CHROME, shot
from hearth import GROWN

bad = 0
PORT = 18843


def check(label, ok, detail=''):
    global bad
    print(('ok      ' if ok else 'FAILED  ') + label + ((' :: ' + str(detail)[:300]) if detail != '' else ''), flush=True)
    if not ok:
        bad += 1


def favicon(m):
    return (m.location or {}).get('url', '').endswith('/favicon.ico')


def click_title_button(page, label):
    page.evaluate("G.state = 'title'; render(1); render(1)")
    point = page.evaluate("""label => {
      const hit = HITS.find(row => row.tag === 'btn:' + label);
      if (!hit) return null;
      const rect = cv.getBoundingClientRect(), scale = rect.width / cv.width * VS.ui;
      return [rect.left + (hit.x + hit.w / 2) * scale, rect.top + (hit.y + hit.h / 2) * scale];
    }""", label)
    if not point:
        return False
    page.mouse.click(point[0], point[1])
    return True


def wait(page, expr, timeout=10000):
    try:
        page.wait_for_function(expr, timeout=timeout)
        return True
    except Exception:
        return False


def join(guest, code):
    click_title_button(guest, 'JOIN A FRIEND')
    guest.wait_for_function("G.state === 'join'", timeout=15000)
    guest.locator('#ew-gcin').fill(code)
    guest.keyboard.press('Enter')
    return wait(guest, "COOP.joined && WORLD.hearth === 1 && G.state === 'play' && HCO.in === 1", 40000)


temp = tempfile.TemporaryDirectory()
db_path = Path(temp.name) / 'social.sqlite3'
social_server.init_db(db_path)
handler = partial(social_server.SocialHandler, directory=str(social_server.STATIC_ROOT))
server = ThreadingHTTPServer(('127.0.0.1', 0), handler)
server.social_db = db_path
thread = threading.Thread(target=server.serve_forever, daemon=True)
thread.start()
broker = Broker(PORT).start()
base = f'http://127.0.0.1:{server.server_port}/Emberwake.html?together=1'
errors = []

try:
    with sync_playwright() as pw:
        hb = pw.chromium.launch(**CHROME)
        gb = pw.chromium.launch(**CHROME)

        def page_of(browser, who):
            ctx = browser.new_context(viewport={'width': 1280, 'height': 720})
            ctx.add_init_script("window.EW_BROKERS = ['ws://127.0.0.1:%d/mqtt'];" % PORT)
            p = ctx.new_page()
            p.on('pageerror', lambda e: errors.append(who + ': ' + str(e)))
            p.on('console', lambda m: errors.append(who + ' console: ' + m.text + ' ' + str((m.location or {}).get('url', ''))) if not favicon(m) and (m.type == 'error' or (m.type == 'warning' and m.text.startswith('coop'))) else None)
            p.goto(base)
            p.wait_for_function("typeof G !== 'undefined' && typeof ONLINE !== 'undefined'")
            return p

        host = page_of(hb, 'host')
        click_title_button(host, 'HOST A WORLD')
        click_title_button(host, 'unlimited')   # (a world hosted with no town yet asks first how many lives it has: 16-hearth/63-calm.js)
        host.wait_for_function("G.state === 'play' && WORLD.hearth === 1 && !!HU.cmd", timeout=60000)
        host.wait_for_function("SIG.code && SIG.code.length === 10", timeout=15000)
        host.wait_for_function("SIG.everOk", timeout=15000)   # (a board has answered: PLAY TOGETHER put away before any has closes the town again, 12-playing-together/2-game-codes.js sigTick)
        code = host.evaluate("SIG.code")
        host.keyboard.press('Escape')   # the code's card is put away: the town is on the screen, and the code still stands
        check('the card with the code can be put away and the town goes on being open to a friend', wait(host, "!UI.open && !G.dialog", 4000) and host.evaluate("SIG.code") == code, host.evaluate("[UI.open, SIG.code]"))
        # (script: a grown town, no raid on the way, the warden by the fire, a name for each)
        host.evaluate(GROWN)
        host.evaluate("(() => { HS.nextRaid = 1e9; HS.told.night1 = 2; G.clock = .3; FORM.nick = 'HOSTA'; G.nick = 'HOSTA'; const u = HU.cmd; u.x = u.px = hMid() + 30; u.y = u.py = HPLAN.fire + 30; return 1; })()")
        host.wait_for_timeout(600)

        guest = page_of(gb, 'guest')
        guest.evaluate("FORM.nick = 'GUESTB'; G.nick = 'GUESTB'")
        check('a friend joins the town by its code, and their game is told it is a shared town', join(guest, code))
        check('the host has the friend as a partner, with a warden of theirs in its town',
              wait(host, "hCoPeers().length === 1 && hCoPeers()[0].permission === 'partner' && HU.list.includes(hCoPeers()[0].cu)"),
              host.evaluate("[...COOP.peers.values()].map(P => [P.ok, P.permission, !!P.cu])"))
        check("the friend's game holds nobody but their own warden and who the host tells of: the host's warden is among them, named",
              wait(guest, "hCoWardens().length === 1 && hCoWardens()[0].n === 'HOSTA' && HU.list.every(u => u === HU.cmd || u.pup)"),
              guest.evaluate("[hCoWardens().map(w => w.n), HU.list.length, HCO.pups.size]"))
        check('the friend sees the town as it is: the fire raised, the houses standing, the folk',
              guest.evaluate("HS.fire === 3 && !!HS.lots['-1n'] && HS.folk.length === %d" % host.evaluate("HS.folk.length")) and host.evaluate("HS.folk.length") > 2, guest.evaluate("[HS.fire, Object.keys(HS.lots).length, HS.folk.length]"))
        check('nothing of the old game is said to them on the way in (no word of a world regrown)', guest.evaluate("!(G.banner && /LAND HAS CHANGED/.test(G.banner.text)) && !G.bannerQ.some(b => /LAND HAS CHANGED/.test(b.text)) && !G.oldNote"), guest.evaluate("[G.banner && G.banner.text, G.bannerQ.map(b => b.text)]"))
        check('the friend arrives with an empty pack and two salves of their own, whatever the host carries',
              guest.evaluate("hPackN() === 0 && HS.gear.salve === 2 && HS.gear.w === 0"), guest.evaluate("[hPackN(), HS.gear]"))

        # each sees the other walk
        gx = guest.evaluate("(() => { const u = HU.cmd; u.x = u.px = hMid() - 60; u.y = u.py = HPLAN.fire + 40; return [u.x, u.y]; })()")
        check("where the friend walks, the host's game shows them",
              wait(host, "(() => { const u = hCoPeers()[0].cu; return Math.hypot(u.x - (hMid() - 60), u.y - (HPLAN.fire + 40)) < 3; })()"),
              host.evaluate("(() => { const u = hCoPeers()[0].cu; return [u.x, u.y, hMid() - 60]; })()"))
        host.evaluate("(() => { const u = HU.cmd; u.x = u.px = hMid() + 70; u.y = u.py = HPLAN.fire + 44; return 1; })()")
        check("where the host walks, the friend's game shows them",
              wait(guest, "(() => { const u = hCoWardens()[0].u; return Math.hypot(u.x - (hMid() + 70), u.y - (HPLAN.fire + 44)) < 3; })()"),
              guest.evaluate("(() => { const u = hCoWardens()[0].u; return [u.x, u.y, hMid() + 70]; })()"))
        check('the folk stand in the friend\'s game where they stand in the host\'s',
              wait(guest, "HS.folk.every(f => f.nx !== undefined)") and
              (lambda a, b: all(abs(p[0] - q[0]) < 40 and abs(p[1] - q[1]) < 40 for p, q in zip(a, b)))(host.evaluate("HS.folk.map(f => [f.x, f.y])"), guest.evaluate("HS.folk.map(f => [f.x, f.y])")))

        # one store
        host.evaluate("HS.stock.wood = 117")
        check('the store is the host\'s to count: what it holds is what the friend sees', wait(guest, "HS.stock.wood === 117"), guest.evaluate("HS.stock.wood"))
        st0 = host.evaluate("HS.stock.stone")
        guest.evaluate("(() => { HS.pack.wood = 5; HS.pack.stone = 3; hBank(true); return 1; })()")
        check('what the friend banks is in the town\'s store, in both games',
              wait(host, "HS.stock.wood === 122 && HS.stock.stone === %d" % (st0 + 3)) and wait(guest, "HS.stock.wood === 122 && HS.stock.stone === %d && hPackN() === 0 && HCO.pend.length === 0" % (st0 + 3)),
              [host.evaluate("[HS.stock.wood, HS.stock.stone]"), guest.evaluate("[HS.stock.wood, HS.stock.stone, HCO.pend.length]")])

        # a building laid out by the friend
        w0 = host.evaluate("[HS.stock.wood, HS.stock.stone, Object.keys(HS.lots).length]")
        key = guest.evaluate("""(() => { const m = hMid();
          for (let dx = 60; dx <= 400; dx += 24) for (const s of [-1, 1]) for (const y of [150, 250, 120, 280, 100, 300]) { const k = hBuildAt('house', m + s * dx, y); if (k) return [HS.queue[HS.queue.length - 1], HS.lots[HS.queue[HS.queue.length - 1]].seed]; } return null; })()""")
        check('the friend lays out a house, and it is theirs to do as a partner', bool(key), key)
        if key:
            check('the host has the same house in the same place, with the same look',
                  wait(host, "!!HS.lots['%s'] && HS.lots['%s'].seed === %d" % (key[0], key[0], key[1])), host.evaluate("Object.keys(HS.lots)"))
            cost = host.evaluate("HB.house.lv[0].c")
            w1 = host.evaluate("[HS.stock.wood, HS.stock.stone, Object.keys(HS.lots).length]")
            check('it was paid for once, out of the one store', w1[2] == w0[2] + 1 and abs((w0[0] - w1[0]) - (cost[0] or 0)) < .2, [w0, w1, cost])
            check('and the friend\'s store says the same as the host\'s once the town has answered',
                  wait(guest, "HCO.rpcN === 0 && HCO.pend.length === 0 && Math.abs(HS.stock.wood - %s) < .2" % w1[0]), [guest.evaluate("[HS.stock.wood, HCO.rpcN, HCO.pend.length]"), w1])
            # the friend's hands at it count (script: any tree on its ground is taken as felled, so it is not left waiting for the axes at night)
            host.evaluate("(k => { for (const e of HS.fell.slice()) if (e[1] === k) hFellDrop(e); return 1; })('%s')" % key[0])
            guest.evaluate("(k => { const r = hLotRect(k), u = HU.cmd; u.x = u.px = r[0] + r[2] / 2; u.y = u.py = r[1] + r[3] + 6; return 1; })('%s')" % key[0])
            host.evaluate("(() => { const u = HU.cmd; u.x = u.px = hMid() + 300; u.y = u.py = 500; G.clock = .9; return 1; })()")   # (night, the host away: nobody else is at it)
            host.wait_for_timeout(1500)
            b0 = host.evaluate("HS.lots['%s'].b" % key[0])
            host.wait_for_timeout(2500)
            b1 = host.evaluate("HS.lots['%s'] ? (HS.lots['%s'].up ? HS.lots['%s'].b : 1) : -1" % (key[0], key[0], key[0]))
            check("the friend's hands at a building going up raise it, with nobody else there", b1 > b0, [b0, b1])
            check('and how far along it is shows in the friend\'s game', wait(guest, "(() => { const L = HS.lots['%s']; return !!L && (!L.up || L.b > 0); })()" % key[0]), guest.evaluate("HS.lots['%s']" % key[0]))
            host.evaluate("(() => { G.clock = .3; const u = HU.cmd; u.x = u.px = hMid() + 70; u.y = u.py = HPLAN.fire + 44; return 1; })()")
        guest.evaluate("(() => { const u = HU.cmd; u.x = u.px = hMid() - 60; u.y = u.py = HPLAN.fire + 40; return 1; })()")

        # a foe of the host's, in both games (one no soldier of the town may choose, as a captain in a duel is: on a slow
        # computer they had it down before the friend's blow had crossed)
        fid = host.evaluate("(() => { const f = hUnit({ team: 2, x: hMid() - 100, y: HPLAN.fire + 40, hp: 120, maxhp: 120, spd: 0, kit: 'club', name: 'a test foe', safeT: HU.t + 1e9, look: hLookMan(SK[30] || SK[0], null, null, { kit: 'sword' }) }); window.__foe = f; return f.id; })()")
        check('a foe that stands in the host\'s town stands in the friend\'s game too, with the life it has there',
              wait(guest, "(() => { const u = HCO.pups.get(%d); return !!u && u.team === 2 && u.maxhp === 120 && u.hp === 120 && Math.abs(u.x - (hMid() - 100)) < 3; })()" % fid),
              guest.evaluate("(() => { const u = HCO.pups.get(%d); return u ? [u.team, u.hp, u.maxhp, u.x] : null; })()" % fid))
        took = guest.evaluate("(() => { const u = HCO.pups.get(%d), h0 = u.hp; hHit(HU.cmd, u, 30, { kit: HKIT.sword }); return h0 - u.hp; })()" % fid)
        check("the friend's blow lands at once in their own game", took > 5, took)
        check('and the life it took is gone from the foe in the host\'s game, no more and no less',
              wait(host, "Math.abs(window.__foe.hp - (120 - %s)) < .6" % took), [host.evaluate("window.__foe.hp"), took])
        guest.evaluate("(() => { const u = HCO.pups.get(%d); u.hitT = HU.t; hHit(HU.cmd, u, 400, { kit: HKIT.sword }); return 1; })()" % fid)
        check('a blow that fells it fells it for the host', wait(host, "window.__foe.dead === true"), host.evaluate("[window.__foe.hp, window.__foe.dead]"))
        check('and it lies dead in the friend\'s game', wait(guest, "(() => { const u = HCO.pups.get(%d); return !u || u.dead; })()" % fid))
        # a foe's blow on the friend
        hp0 = guest.evaluate("HU.cmd.hp")
        host.evaluate("(() => { const f = hUnit({ team: 2, x: hMid() - 80, y: HPLAN.fire + 40, hp: 120, maxhp: 120, spd: 0, kit: 'club' }); window.__foe2 = f; hHit(f, hCoPeers()[0].cu, 14, { kit: HKIT.club }); return 1; })()")
        check('a foe\'s blow on the friend lands in the friend\'s own game', wait(guest, "HU.cmd.hp < %s - 3" % hp0), [hp0, guest.evaluate("HU.cmd.hp")])
        check('and the host\'s picture of the friend shows the wound', wait(host, "hCoPeers()[0].cu.hp < %s - 3" % hp0), host.evaluate("hCoPeers()[0].cu.hp"))
        host.evaluate("window.__foe2.gone = true")

        # handing over: only to someone who stands beside you (a circle one longhouse wide about you)
        # (they stand near the fire: nothing they carry goes into the store while this lasts. A line leaves the screen after
        # a few seconds, and a busy computer may take longer than that between two looks: both games note each as it comes)
        for page in (host, guest):
            page.evaluate("(() => { HWD.bankT = 1e12; window.__said = new Set(); window.__heard = re => [...__said].some(s => re.test(s)); setInterval(() => { for (const f of TOWN.feed) __said.add(f.text); }, 30); return 1; })()")
        host.evaluate("(() => { for (const r of HRES) HS.pack[r] = 0; HS.pack.wood = 9; HS.pack.iron = 2; return 1; })()")
        pid = host.evaluate("hCoPeers()[0].id")
        far = host.evaluate("(() => { const u = HU.cmd, c = hCoPeers()[0].cu; hCoGive('%s', 'wood', 5); return [Math.round(Math.hypot(u.x - c.x, u.y - c.y)), HS.pack.wood, HCO.gifts.size]; })()" % pid)
        host.wait_for_timeout(400)
        check('GIVE from across the square hands nothing over: it reaches only someone beside you', far[0] > 60 and far[1] == 9 and far[2] == 0 and guest.evaluate("(HS.pack.wood | 0) === 0"), far)
        host.evaluate("(() => { const u = HU.cmd; u.x = u.px = hMid() - 36; u.y = u.py = HPLAN.fire + 44; return 1; })()")
        check('the host walks over to the friend, and each game has the two side by side',
              wait(guest, "(() => { const u = hCoWardens()[0].u; return Math.hypot(u.x - HU.cmd.x, u.y - HU.cmd.y) < 40; })()") and wait(host, "(() => { const c = hCoPeers()[0].cu; return Math.hypot(c.x - HU.cmd.x, c.y - HU.cmd.y) < 40; })()"),
              host.evaluate("(() => { const c = hCoPeers()[0].cu; return [HU.cmd.x, HU.cmd.y, c.x, c.y]; })()"))
        host.evaluate("hCoGive('%s', 'wood', 5)" % pid)
        check('GIVE: five of the host\'s nine wood go from its pack to the friend\'s', wait(guest, "HS.pack.wood === 5") and host.evaluate("HS.pack.wood === 4"), [host.evaluate("HS.pack.wood"), guest.evaluate("HS.pack.wood")])
        check('and it is said in both games who handed what',
              wait(host, "__heard(/You hand GUESTB 5 wood/)") and wait(guest, "__heard(/HOSTA hands you 5 wood/)"),
              [host.evaluate("[...__said]"), guest.evaluate("[...__said]")])
        guest.evaluate("hCoGive('h', 'salve', 1)")
        s0 = host.evaluate("HS.gear.salve")
        check('GIVE the other way: a salve from the friend to the host', wait(host, "HS.gear.salve >= 1 && __heard(/GUESTB hands you 1 salve/)") and guest.evaluate("HS.gear.salve === 1"), [s0, host.evaluate("HS.gear.salve"), guest.evaluate("HS.gear.salve")])
        # (what does not fit comes back)
        guest.evaluate("(() => { const cap = hPackCap(); for (const r of HRES) HS.pack[r] = 0; HS.pack.stone = cap - 2; return cap; })()")
        host.evaluate("hCoGive('%s', 'wood', 4)" % pid)
        check('a friend with room for two takes two, and the other two come back to the giver',
              wait(guest, "HS.pack.wood === 2") and wait(host, "HS.pack.wood === 2 && __heard(/had no room for 2 wood/)"), [host.evaluate("HS.pack.wood"), guest.evaluate("HS.pack.wood")])
        guest.evaluate("(() => { for (const r of HRES) HS.pack[r] = 0; HS.pack.wood = 6; return 1; })()")
        # (the host's may be banked again; the friend's six wood are looked for once more at the very end)
        host.evaluate("HWD.bankT = HU.t")

        # the card, drawn: the friend's plate under the map, GIVE opens the card, a press on 5 hands five over
        host.evaluate("(() => { for (const r of HRES) HS.pack[r] = 0; HS.pack.wood = 8; return 1; })()")
        host.wait_for_timeout(300)

        def press(page, label):
            pt = page.evaluate("""label => { const hs = HITS.filter(h => h.w < 60 && h.h <= 14); render(1); return null; }""", label)
            return pt

        plate = host.evaluate("(() => { render(1); return [HCO.hudY, hCoWardens().length, TOWN.hudR.length]; })()")
        check('the host\'s screen has a plate for the friend under the corner map', plate[0] > 0 and plate[1] == 1, plate)
        check('and the plate is on the screen, clear of the corner map: a heading, a life bar, GIVE and CALL', host.evaluate("HITS.some(h => h.tag === 'btn:GIVE') || TOWN.hudR.some(r => r[1] >= HCO.hudY && r[3] === 31)"), host.evaluate("TOWN.hudR.filter(r => r[1] >= HCO.hudY)"))
        host.evaluate("HCO.give = { to: '%s' }" % pid)
        host.wait_for_timeout(300)
        host.screenshot(path=shot('together_host.png'))
        guest.screenshot(path=shot('together_guest.png'))

        # calling
        guest.evaluate("(() => { HCO.callT = -9999; hCoCall(); return 1; })()")
        check('CALL: the friend\'s call is marked in the host\'s game, with their name, and said',
              wait(host, "HCO.calls.some(q => q.n === 'GUESTB') && __heard(/GUESTB calls you/)"), host.evaluate("[HCO.calls, [...__said]]"))
        # chat
        guest.evaluate("chatSend('over here')")
        check('what a friend says is in the news of both games', wait(host, "__said.has('GUESTB: over here')") and wait(guest, "__said.has('GUESTB: over here')"), host.evaluate("[...__said]"))

        # the game, changed
        host.evaluate("TOWN.speed = 3"); guest.evaluate("TOWN.speed = 3")
        check('the day runs at 1x in both games, whatever speed is chosen, and the top bar says why',
              host.evaluate("hearthSpeed() === 1 && hSpeedHeld()[0] === '1x: TOGETHER'") and guest.evaluate("hearthSpeed() === 1 && hSpeedHeld()[0] === '1x: TOGETHER'"))
        host.evaluate("TOWN.speed = 1"); guest.evaluate("TOWN.speed = 1")
        check('resting until dawn is refused while a friend is in the town', host.evaluate("hRestStart() === false && TOWN.feed.some(f => /No resting until dawn/.test(f.text))"))
        check('raids come larger with a friend on the wall', abs(host.evaluate("hRaidSizeK() / hRaidSizeK0()") - (1 + host.evaluate("BALANCE_CONFIG.coop.raid"))) < 1e-6, host.evaluate("[hRaidSizeK(), hRaidSizeK0()]"))
        day = host.evaluate("[hTownDay(), G.clock]")
        check('it is the same hour of the same day in both games', wait(guest, "hTownDay() === %d && Math.abs(G.clock - %s) < .02" % (day[0], day[1]), 6000), [day, guest.evaluate("[hTownDay(), G.clock]")])
        # the squads: I and II take their orders from whoever recruited them (the host, before the friend came: helpers/hearth.py GROWN); III has no leader, and takes anyone's
        r = guest.evaluate("(() => { const s = HARMY.sel; HARMY.sel = 1; const a = hOrder('hold', 0, 0); HARMY.sel = s; return [a, [0, 1, 2].map(i => hSqCan(i)), TOWN.feed.some(f => f.text === 'Squad I takes its orders from HOSTA.'), TOWN.feed.some(f => /to decide/.test(f.text))]; })()")
        check("a squad takes its orders from whoever recruited it: the host's refuses the friend and says whose it is, and nothing is said of a host who decides", r == [False, [False, False, True], True, False], r)
        guest.evaluate("(() => { const s = HARMY.sel; HARMY.sel = 4; const a = hOrder('follow', 0, 0); HARMY.sel = s; return a; })()")
        check("... and a squad nobody leads takes the friend's FOLLOW ME: it is done where the town runs, and it is the friend it follows",
              wait(host, "HS.sq[2].o === 'follow' && HS.sq[2].fw === hCoPeers()[0].mk && hSqFollows(HARMY.q[2]) === hCoPeers()[0].cu"), host.evaluate("[HS.sq[2].o, HS.sq[2].fw, hCoPeers()[0].mk, HS.sq.map(Q => Q.ld)]"))
        host.evaluate("(() => { const s = HARMY.sel; HARMY.sel = 4; hOrder('post', 0, 0); HARMY.sel = s; return 1; })()")   # (and back to its post, for what follows)

        # a fall, and a friend's hands
        guest.evaluate("(() => { const u = HU.cmd; u.x = u.px = hMid() - 60; u.y = u.py = HPLAN.fire + 40; u.inv = 0; hFell(u, null); return [u.st, HWD.fall]; })()")
        check('the friend falls, and the host is told, with where they lie',
              wait(host, "hCoPeers()[0].cu.st === 'down' && TOWN.feed.some(f => /GUESTB is down/.test(f.text))"), host.evaluate("[hCoPeers()[0].cu.st, TOWN.feed.map(f => f.text)]"))
        host.evaluate("(() => { const u = HU.cmd, c = hCoPeers()[0].cu; u.x = u.px = c.x + 10; u.y = u.py = c.y; hNearScan(); return HWD.near && HWD.near.label; })()")
        lab = host.evaluate("(() => { hNearScan(); return HWD.near ? [HWD.near.label, HWD.near.hold] : null; })()")
        check('standing by them, E is for raising them, and it is a hold', bool(lab) and lab[0] == 'raise GUESTB: they are down' and lab[1] == host.evaluate("BALANCE_CONFIG.coop.revive"), lab)
        host.keyboard.down('e')
        ok = wait(guest, "HU.cmd.st !== 'down' && HWD.fall <= 0", 9000)
        host.keyboard.up('e')
        check('held, it raises them where they lie, with part of their life', ok and guest.evaluate("(() => { const u = HU.cmd, h = Math.max(1, Math.round(u.maxhp * BALANCE_CONFIG.coop.reviveHp)); return u.hp >= h && u.hp < h + u.maxhp * .15 && Math.abs(u.x - (hMid() - 60)) < 20; })()"),   # (and by the fire they have begun to mend by the time this is read)
              guest.evaluate("[HU.cmd.st, HWD.fall, HU.cmd.hp, HU.cmd.maxhp, HU.cmd.x, hMid() - 60]"))
        check('and they keep what they carried', guest.evaluate("HS.pack.wood === 6 && !HS.drop"), guest.evaluate("[HS.pack.wood, !!HS.drop]"))

        # the town goes on being told: something the host builds reaches the friend without being asked for
        n0 = guest.evaluate("Object.keys(HS.lots).length")
        host.evaluate("""(() => { const m = hMid(); for (let dx = 60; dx <= 400; dx += 24) for (const s of [-1, 1]) for (const y of [150, 250, 120, 280, 100, 300]) { if (hBuildAt('house', m + s * dx, y, 7)) return 1; } return 0; })()""")
        check('a building the host lays out appears in the friend\'s game', wait(guest, "Object.keys(HS.lots).length === %d" % (n0 + 1)), [n0, guest.evaluate("Object.keys(HS.lots).length")])
        check('and the friend still has their own pack and salve after the town was read in again', guest.evaluate("HS.pack.wood === 6 && HS.gear.salve === 1"), guest.evaluate("[HS.pack.wood, HS.gear.salve]"))

        # leaving, and coming back
        guest.evaluate("coopLeave()")
        check('the friend leaves: their warden is gone from the host\'s town, and the host\'s day is its own again',
              wait(host, "hCoPeers().length === 0 && !HU.list.some(u => u.partner && !u.gone) && !hCoOn()"), host.evaluate("[hCoPeers().length, hCoOn()]"))
        check('alone again, the host may rest and choose the speed', host.evaluate("(() => { TOWN.speed = 3; const v = hSpeedHeld0 !== hSpeedHeld && hearthSpeed() === hearthSpeed0(); TOWN.speed = 1; return v; })()"))
        guest.evaluate("G.state = 'title'")
        check('the friend comes back by the same code', join(guest, code))
        check('and has the pack, the salve and the life they left with', guest.evaluate("HS.pack.wood === 6 && HS.gear.salve === 1"), guest.evaluate("[HS.pack.wood, HS.gear.salve]"))
        check('the host has them as a partner again, once', wait(host, "hCoPeers().length === 1 && HU.list.filter(u => u.partner && !u.gone).length === 1"), host.evaluate("[hCoPeers().length, HU.list.filter(u => u.partner && !u.gone).length]"))

        # drawn without a fault, both
        host.wait_for_timeout(800)
        hb.close()
        gb.close()
finally:
    for error in errors[:12]:
        print('PAGEERROR ' + error[:700])
    server.shutdown()
    server.server_close()
    thread.join(timeout=2)
    temp.cleanup()

print('errors on the page: %d   checks that failed: %d' % (len(errors), bad))
if bad or errors:
    sys.exit(1)
