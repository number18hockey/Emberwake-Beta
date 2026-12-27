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
from where import CHROME

bad = 0


def check(label, ok, detail=''):
    global bad
    print(('ok      ' if ok else 'FAILED  ') + label + ((' :: ' + str(detail)) if detail != '' else ''), flush=True)
    if not ok:
        bad += 1


# (served from a server, the page is asked for /favicon.ico by the browser itself: it names no icon, the test's server has
# none, and Chrome logs the 404 as an error. Not the game's: any other file not found still counts)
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


temp = tempfile.TemporaryDirectory()
db_path = Path(temp.name) / 'social.sqlite3'
social_server.init_db(db_path)
handler = partial(social_server.SocialHandler, directory=str(social_server.STATIC_ROOT))
server = ThreadingHTTPServer(('127.0.0.1', 0), handler)
server.social_db = db_path
thread = threading.Thread(target=server.serve_forever, daemon=True)
thread.start()
broker = Broker(18831).start()
# (7.6: the hearth game puts PLAY TOGETHER away until a town is truly shared; ?together=1 on the address shows it, so the
# way in by a join code stays tested: BALANCE_CONFIG.together, 10-interface/8-settings.js togetherOn)
base = f'http://127.0.0.1:{server.server_port}/Emberwake.html?together=1'

try:
    with sync_playwright() as pw:
        host_browser = pw.chromium.launch(**CHROME)
        guest_browser = pw.chromium.launch(**CHROME)
        errors = []
        host_context = host_browser.new_context()
        host_context.add_init_script("window.EW_BROKERS = ['ws://127.0.0.1:18831/mqtt'];")
        host = host_context.new_page()
        host.on('pageerror', lambda e: errors.append('host: ' + str(e)))
        host.on('console', lambda m: errors.append('host console: ' + m.text) if m.type == 'error' and not favicon(m) else None)
        host.goto(base)
        host.wait_for_function("typeof G !== 'undefined' && typeof ONLINE !== 'undefined'")
        check('startup has no online login overlay',
              host.evaluate("G.state !== 'accounts' && !document.getElementById('accountOverlay')?.classList.contains('open')"))

        check('clicking HOST A WORLD opens the Hearth host menu, not a login form',
              click_title_button(host, 'HOST A WORLD'))
        # (a world hosted with no town yet asks first how many lives it has: 16-hearth/63-calm.js. UNLIMITED here)
        check('a new world asks first: hardcore, or unlimited lives',
              click_title_button(host, 'unlimited'))
        host.wait_for_function("G.state === 'play' && WORLD.hearth === 1 && !!HU.cmd", timeout=60000)
        host.wait_for_function("SIG.code && SIG.code.length === 10", timeout=15000)
        code = host.evaluate("SIG.code")
        check('host flow has a ten-character join code',
              len(code) == 10)
        check('host flow has no shared-world login',
              host.evaluate("!document.getElementById('accountOverlay')?.classList.contains('open')"))

        guest_context = guest_browser.new_context()
        guest_context.add_init_script("window.EW_BROKERS = ['ws://127.0.0.1:18831/mqtt'];")
        guest = guest_context.new_page()
        guest.on('pageerror', lambda e: errors.append('guest: ' + str(e)))
        guest.on('console', lambda m: errors.append('guest console: ' + m.text) if m.type == 'error' and not favicon(m) else None)
        guest.goto(base)
        guest.wait_for_function("typeof G !== 'undefined' && typeof ONLINE !== 'undefined'")
        check('clicking JOIN A FRIEND opens the join-code flow directly',
              click_title_button(guest, 'JOIN A FRIEND'))
        guest.wait_for_function("G.state === 'join'", timeout=15000)
        guest.locator('#ew-gcin').fill(code)
        guest.keyboard.press('Enter')
        guest.wait_for_function("COOP.joined && WORLD.hearth === 1 && G.state === 'play'", timeout=30000)
        check('joining the code enters the host Hearth',
              guest.evaluate("COOP.joined && WORLD.hearth === 1 && G.state === 'play' && !!HS && !!HU.cmd"))
        host.wait_for_function("[...COOP.peers.values()].some(P => P.ok)", timeout=15000)
        check('host and guest share the same Hearth world',
              host.evaluate("WORLD.id") == guest.evaluate("WORLD.id"))
        check('guest receives the host town state',
              guest.evaluate("HS && HS.fire === 0 && !!HU.cmd"))
        host.evaluate("HS.stock.wood = 17")
        guest.wait_for_function("HS && HS.stock.wood === 17", timeout=10000)
        check('host Hearth updates reach the guest',
              guest.evaluate("HS.stock.wood === 17"))
        host_browser.close()
        guest_browser.close()
finally:
    server.shutdown()
    server.server_close()
    thread.join(timeout=2)
    temp.cleanup()

if errors:
    for error in errors[:10]:
        print('PAGEERROR ' + error)
if bad or errors:
    sys.exit(1)
