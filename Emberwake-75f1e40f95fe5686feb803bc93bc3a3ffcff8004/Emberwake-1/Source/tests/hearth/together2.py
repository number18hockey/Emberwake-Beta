# Two wardens in one town, the second part (game/16-hearth/98-together.js): a raid, the country's own things, and a
# friend who is suddenly gone. Two real browsers joined by a game code through a broker on this machine. Checked here:
# a raid on the host's town is the same raid in the friend's game (its state, its raiders, the card that says so);
# both wardens' blows count against it and nobody's game faults while it is fought; what a friend takes from a tree or
# a stone is gone from it in the host's game too, and is in the friend's own pack; the country near a friend who has
# walked off is kept alive by the host; the host's game does not stand still for its menu while a friend is there; and
# a friend whose page is simply shut is taken out of the host's town.
# (The town is grown by a script before the friend joins and the raid is called by script: this checks the machinery,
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
PORT = 18844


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
            p.evaluate("SETTINGS.hQuest = true")   # (QUEST POPUPS on in both games, as a player sets it: the raid's card is of what is told, 16-hearth/63-calm.js)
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
        check('the friend arrives with an empty pack and two salves of their own, whatever the host carries',
              guest.evaluate("hPackN() === 0 && HS.gear.salve === 2 && HS.gear.w === 0"), guest.evaluate("[hPackN(), HS.gear]"))

        # a raid, in both games
        # (a card is up for some twenty seconds and then goes by itself: the friend's game notes each as it comes, however
        # long the rest of the scene takes. When: the seconds of the page's own clock)
        guest.evaluate("(() => { window.__told = []; window.__over = 0; setInterval(() => { for (const r of [TOWN.report, ...TOWN.repq]) if (r && !__told.some(q => q[0] === r.title)) __told.push([r.title, Math.round(performance.now() / 1000)]); if (__told.length && !HS.raid && !__over) __over = Math.round(performance.now() / 1000); }, 100); return 1; })()")
        host.evaluate("(() => { HS.raid = null; const u = HU.cmd; u.x = u.px = hMid() + 30; u.y = u.py = HPLAN.fire + 30; return !!hRaidStart(); })()")
        check('a raid set out for the host is on its way in the friend\'s game too', wait(guest, "!!HS.raid && HS.raid.k === '%s'" % host.evaluate("HS.raid && HS.raid.k")), [host.evaluate("HS.raid && [HS.raid.k, HS.raid.st]"), guest.evaluate("HS.raid && [HS.raid.k, HS.raid.st]")])
        check('it is larger for the friend on the wall', host.evaluate("hRaidSizeK() > hRaidSizeK0()"))
        host.evaluate("HS.raid.seen = 1")
        guest.evaluate("render(1)")
        check('the friend\'s screen has the warning the host\'s has: who, how many, by which road, and how long', wait(guest, "HS.raid && HS.raid.net === 1 && HS.raid.seen === 1 && HS.raid.n0 === %d && HS.raid.eta > 0" % host.evaluate("HS.raid.n0")), guest.evaluate("HS.raid && [HS.raid.st, HS.raid.n0, HS.raid.eta, HS.raid.road]"))
        host.evaluate("HS.raid.t = 26001")   # (script: the march cut short, so they stand a little way from the gate)
        check('they reach the gate, and the fight is on in both games', wait(host, "!HS.raid || HS.raid.st === 'on'", 40000) and wait(guest, "!HS.raid || HS.raid.st === 'on'", 8000), [host.evaluate("HS.raid && HS.raid.st"), guest.evaluate("HS.raid && HS.raid.st")])
        # (script: the friend is set down by the raiders, whichever gate they chose)
        at = host.evaluate("(() => { const u = HU.list.find(u => u.raid && hAlive(u)); return u ? [u.x, u.y] : null; })()")
        if at:
            guest.evaluate("(p => { const u = HU.cmd; u.x = u.px = p[0] + 24; u.y = u.py = p[1]; return 1; })(%s)" % at)
            wait(host, "Math.abs(hCoPeers()[0].cu.x - %s) < 8" % (at[0] + 24), 20000)
        n = host.evaluate("(() => { const c = hCoPeers()[0].cu; return HU.list.filter(u => u.raid && hAlive(u) && hDist(u, c) < 500).length; })()")
        check('the raiders near the friend in the host\'s town are in the friend\'s game, each one',
              n > 0 and wait(guest, "[...HCO.pups.values()].filter(u => u.team > 1 && !u.dead).length >= %d" % max(1, n - 1), 6000),
              [n, guest.evaluate("[...HCO.pups.values()].filter(u => u.team > 1 && !u.dead).length")])
        guest.evaluate("render(1)")
        check('the friend\'s screen says a raid is on, and how many of them are left', guest.evaluate("hRaidOn() && HS.raid.nLeft > 0") or not host.evaluate("!!HS.raid"), guest.evaluate("HS.raid && [HS.raid.st, HS.raid.nLeft]"))
        # (script: the friend's blows on whoever of them is nearest, a few a second, for a while)
        hurt = guest.evaluate("""() => new Promise(done => { let k = 0, took = 0; const iv = setInterval(() => {
          const me = HU.cmd, F = [...HCO.pups.values()].filter(u => u.team > 1 && !u.dead && u.st !== 'down').sort((p, q) => hDist(p, me) - hDist(q, me))[0];
          if (F) { const h0 = F.hp; me.x = me.px = F.x + 12; me.y = me.py = F.y; hHit(me, F, 40, { kit: HKIT.sword }); took += h0 - F.hp; }
          if (++k >= 24) { clearInterval(iv); done(took); } }, 250); })""")
        check('the friend\'s blows take life from the raiders', hurt > 0, hurt)
        guest.screenshot(path=shot('together_raid_guest.png'))
        check('the raid ends for both, one way or the other', wait(host, "!HS.raid", 60000) and wait(guest, "!HS.raid", 8000), [host.evaluate("HS.raid && HS.raid.st"), guest.evaluate("HS.raid && HS.raid.st")])
        check('and the telling of it stands in the friend\'s game as in the host\'s', wait(guest, "__told.some(q => /RAID|GONE|SACKED|PAYMENT/.test(q[0]))", 8000), guest.evaluate("[__told, 'the raid over there at', __over, 'now', Math.round(performance.now() / 1000), 'still up:', TOWN.report && TOWN.report.title]"))
        host.evaluate("(() => { TOWN.report = null; TOWN.repq = []; TOWN.ask = null; HS.nextRaid = 1e9; const u = HU.cmd; u.hp = u.maxhp; if (u.st === 'down') hCmdWake({}); return 1; })()")
        guest.evaluate("(() => { TOWN.report = null; TOWN.repq = []; TOWN.ask = null; const u = HU.cmd; if (u.st === 'down') hCmdWake({}); u.hp = u.maxhp; return 1; })()")

        # what the country gives
        nd = guest.evaluate("""(() => { for (const r of HRES) HS.pack[r] = 0; const me = HU.cmd; let n = null, bd = 1e9;
          for (const q of HC.nodes) { if (!HNODE[q.k] || HNODE[q.k].reag || hNodeLeft(q) <= 0) continue; const d = Math.hypot(q.x - me.x, q.y - me.y); if (d < bd) { bd = d; n = q; } }
          if (!n) return null; const l0 = hNodeLeft(n); me.x = me.px = n.x + 8; me.y = me.py = n.y + 4; hNodeTake(n); return [n.id, l0, hNodeLeft(n), hPackN(), HNODE[n.k].of]; })()""")
        check('the friend takes from a tree or a stone of the country, and it is in their own pack', bool(nd) and nd[2] < nd[1] and nd[3] > 0, nd)
        if nd:
            check('and it is gone from it in the host\'s game too', wait(host, "(() => { const n = HC.nodes.find(q => q.id === %s); return !!n && hNodeLeft(n) <= %s; })()" % (repr(nd[0]) if not isinstance(nd[0], str) else "'%s'" % nd[0], nd[2]), 8000),
                  host.evaluate("(() => { const n = HC.nodes.find(q => q.id === %s); return n ? hNodeLeft(n) : null; })()" % (repr(nd[0]) if not isinstance(nd[0], str) else "'%s'" % nd[0])))
        # far from the town, the host keeps the country about the friend alive
        guest.evaluate("(() => { const u = HU.cmd; u.x = u.px = hMid() + 1700; u.y = u.py = HPLAN.fire + 30; return 1; })()")
        check('the friend walks off down the road: the host knows where, and counts that ground as lived in',
              wait(host, "Math.abs(hCoPeers()[0].cu.x - (hMid() + 1700)) < 6 && (() => { const pts = []; hCoPts(pts); return pts.length >= 1; })()"), host.evaluate("[hCoPeers()[0].cu.x - hMid()]"))
        check('and the friend still sees the hour and the store from out there', wait(guest, "Math.abs(HS.stock.wood - %s) < 3" % host.evaluate("HS.stock.wood")), [host.evaluate("HS.stock.wood"), guest.evaluate("HS.stock.wood")])
        guest.evaluate("(() => { const u = HU.cmd; u.x = u.px = hMid() - 60; u.y = u.py = HPLAN.fire + 40; return 1; })()")

        # the host's menu does not stop a shared day
        t0 = host.evaluate("TOWN.t")
        host.keyboard.press('p'); host.wait_for_timeout(1500)
        check('the host opens the menu: the day goes on, for a friend is in it', host.evaluate("TOWN.t") > t0 + 30, [t0, host.evaluate("TOWN.t"), host.evaluate("G.state")])
        host.keyboard.press('Escape'); host.wait_for_timeout(300)
        host.evaluate("if (G.state !== 'play') G.state = 'play'")

        # a friend whose page is simply shut
        gb.close()
        check('the friend\'s page is shut: in a while they are gone from the host\'s town, and it is said', wait(host, "hCoPeers().length === 0 && !HU.list.some(u => u.partner && !u.gone)", 45000), host.evaluate("[hCoPeers().length, TOWN.feed.map(f => f.text).slice(0, 3)]"))
        check('and the host\'s day is its own again', host.evaluate("!hCoOn()"))

        host.wait_for_timeout(500)
        hb.close()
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
