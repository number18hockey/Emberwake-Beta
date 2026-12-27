# Two wardens in one town, the third part (game/16-hearth/98-together.js): a town on its first day, and a host who goes.
# Two real browsers joined by a game code through a broker on this machine. Nothing is grown by script here: the host
# opens a new town, with the stones cold, and a friend joins it as it is. Checked: the friend stands in it by the host;
# wood the friend cuts and carries to the stones is the town's; the friend can raise the first spark, and it is lit in
# both games; a tent the friend lays out stands in both; nothing faults while the two of them stand in it for a while;
# and when the page of the game the town ran on is shut, the friend stands in the town all the same: in their own copy
# of it, which they keep from the moment they came in by its code (16-hearth/99-members.js), with their pack as it was.
# (The friend is set down at the tree and at the stones by script, where a player would walk: the cutting, the banking
# and the spark are the game's own.)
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

bad = 0
PORT = 18845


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
        host.keyboard.press('Escape')
        host.evaluate("FORM.nick = 'HOSTA'; G.nick = 'HOSTA'")
        check('the host\'s town is new: the stones cold, nothing built, nobody come', host.evaluate("HS.fire === 0 && Object.keys(HS.lots).length === 0"), host.evaluate("[HS.fire, Object.keys(HS.lots).length, HS.folk.length]"))

        guest = page_of(gb, 'guest')
        guest.evaluate("FORM.nick = 'GUESTB'; G.nick = 'GUESTB'")
        check('a friend joins it as it is', join(guest, code))
        check('and stands in it with the host, each seeing the other', wait(host, "hCoPeers().length === 1 && !!hCoPeers()[0].cu") and wait(guest, "hCoWardens().length === 1 && hCoWardens()[0].n === 'HOSTA'"), guest.evaluate("hCoWardens().map(w => w.n)"))
        check('the friend sees the stones cold too', guest.evaluate("HS.fire === 0"))

        # the friend cuts wood and carries it to the stones
        got = guest.evaluate("""(() => { const me = HU.cmd; let k = 0;
          const N = HC.nodes.filter(q => HNODE[q.k] && HNODE[q.k].res === 'wood' && hNodeLeft(q) > 0).sort((p, q) => Math.hypot(p.x - me.x, p.y - me.y) - Math.hypot(q.x - me.x, q.y - me.y));
          for (const n of N) { me.x = me.px = n.x + 8; me.y = me.py = n.y + 4; while (hNodeLeft(n) > 0 && (HS.pack.wood | 0) < 8 && k++ < 60) hNodeTake(n); if ((HS.pack.wood | 0) >= 8) break; }
          return [HS.pack.wood | 0, N.length]; })()""")
        check('the friend cuts wood from the trees about the town: it is on their own back', got[0] >= 6, got)
        w0 = host.evaluate("HS.stock.wood")
        guest.evaluate("(() => { const u = HU.cmd; u.x = u.px = hMid() - 20; u.y = u.py = HPLAN.fire + 26; return 1; })()")
        lit = guest.evaluate("hRaiseFire()")
        check('the friend raises the first spark, with the wood they brought', lit is not False and guest.evaluate("HS.fire === 1"), [lit, guest.evaluate("[HS.fire, HS.pack.wood, HS.stock.wood]")])
        check('and it is lit in the host\'s game, paid for out of what the friend carried', wait(host, "HS.fire === 1", 8000), host.evaluate("[HS.fire, HS.stock.wood, %s]" % w0))
        check('the friend\'s game agrees with the host\'s about it once the town has answered', wait(guest, "HCO.rpcN === 0 && HCO.pend.length === 0 && HS.fire === 1 && Math.abs(HS.stock.wood - %s) < .6" % host.evaluate("HS.stock.wood"), 8000), [guest.evaluate("[HS.fire, HS.stock.wood, HCO.rpcN, HCO.pend.length]"), host.evaluate("HS.stock.wood")])

        # a tent, laid out by the friend, with wood the host brings
        host.evaluate("(() => { HS.pack.wood = 12; const u = HU.cmd; u.x = u.px = hMid() + 20; u.y = u.py = HPLAN.fire + 26; hBank(true); return HS.stock.wood; })()")
        check('wood the host banks is the friend\'s to spend', wait(guest, "HS.stock.wood >= 8", 6000), guest.evaluate("HS.stock.wood"))
        key = guest.evaluate("""(() => { const m = hMid(); for (let dx = 50; dx <= 300; dx += 20) for (const s of [-1, 1]) for (const y of [150, 250, 130, 270]) { if (hBuildAt('house', m + s * dx, y)) return HS.queue[HS.queue.length - 1]; } return null; })()""")
        check('the friend lays out the town\'s first tent', bool(key), [key, guest.evaluate("[HS.stock.wood, HS.fire, COOP.permission]")])
        if key:
            check('and it stands in the host\'s town', wait(host, "!!HS.lots['%s']" % key, 8000), host.evaluate("Object.keys(HS.lots)"))

        # a while in it together: nothing faults, each still knows where the other is
        host.wait_for_timeout(6000)
        check('a while on, each still has the other, the same hour, and the same store',
              host.evaluate("hCoPeers().length === 1") and guest.evaluate("hCoWardens().length === 1") and abs(host.evaluate("G.clock") - guest.evaluate("G.clock")) < .02 and abs(host.evaluate("HS.stock.wood") - guest.evaluate("HS.stock.wood")) < 1.5,
              [host.evaluate("[G.clock, HS.stock.wood]"), guest.evaluate("[G.clock, HS.stock.wood]")])
        host.screenshot(path=shot('together_first_host.png'))
        guest.screenshot(path=shot('together_first_guest.png'))

        # the host goes
        # (script: set down away from the stones, where nothing is taken off their back, with three stone and one salve)
        guest.evaluate("(() => { const u = HU.cmd; u.x = u.px = hMid() - 420; u.y = u.py = HPLAN.fire + 150; for (const r of HRES) HS.pack[r] = 0; HS.pack.stone = 3; HS.gear.salve = 1; return 1; })()")
        guest.wait_for_timeout(400)
        hb.close()
        check('the page of the game the town ran on is shut: the friend stands in the town all the same, in their own copy of it, and nothing is said of a host',
              wait(guest, "G.state === 'play' && WORLD.hearth === 1 && !netGuest() && !!HS && !!HU.cmd && WORLD.sh === 1", 60000) and not guest.evaluate("/host/i.test(COOP.err || '')"), guest.evaluate("[G.state, COOP.err, netGuest(), WORLD.sh]"))
        check('with what they carried still in their hands', guest.evaluate("[HS.pack.stone | 0, HS.gear.salve]") == [3, 1], guest.evaluate("[HS.pack.stone | 0, HS.gear.salve]"))
        check('with what they carried kept for next time', guest.evaluate("(() => { try { const k = Object.keys(localStorage).find(k => /hguest\\./.test(k)); const v = k && JSON.parse(localStorage.getItem(k)); return !!v && v.pack && v.pack.stone === 3 && v.gear.salve === 1; } catch (e) { return false; } })()"), guest.evaluate("(() => { const k = Object.keys(localStorage).find(k => /hguest\\./.test(k)); const v = k && JSON.parse(localStorage.getItem(k)); return v ? [v.pack, v.gear.salve] : null; })()"))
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
