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
from where import CHROME

bad = 0


def check(label, ok, detail=''):
    global bad
    print(('ok      ' if ok else 'FAILED  ') + label + ((' :: ' + str(detail)) if detail != '' else ''), flush=True)
    if not ok:
        bad += 1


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
base = f'http://127.0.0.1:{server.server_port}/Emberwake.html'

try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(**CHROME)
        errors = []
        host_context = browser.new_context()
        host = host_context.new_page()
        host.on('pageerror', lambda e: errors.append('host: ' + str(e)))
        host.goto(base)
        host.wait_for_function("typeof G !== 'undefined' && typeof ONLINE !== 'undefined'")
        check('startup has no online login overlay',
              host.evaluate("G.state === 'accounts' && !document.getElementById('accountOverlay')?.classList.contains('open')"))

        check('clicking HOST A WORLD opens the guest world menu, not a login form',
              click_title_button(host, 'HOST A WORLD'))
        host.wait_for_selector('#accountPrivate', timeout=15000)
        check('host flow has no username or password form',
              host.locator('#accountLogin, #accountIdentity, #accountPassword').count() == 0
              and host.locator('#accountTitle').inner_text() == 'SHARED WORLDS')
        host.locator('#accountPrivate').click()
        host.wait_for_function("G.state === 'play' && WORLD.hearth === 1 && !!HU.cmd", timeout=60000)
        host.evaluate('saveWorld(true)')
        host.wait_for_function("ONLINE.revision > 0", timeout=30000)
        host.keyboard.press('p')
        host.wait_for_selector('#accountHostCode', timeout=15000)
        code = host.locator('#accountHostCode').inner_text()

        guest_context = browser.new_context()
        guest = guest_context.new_page()
        guest.on('pageerror', lambda e: errors.append('guest: ' + str(e)))
        guest.goto(base)
        guest.wait_for_function("typeof G !== 'undefined' && typeof ONLINE !== 'undefined'")
        check('clicking JOIN A WORLD opens the code flow directly, not a login form',
              click_title_button(guest, 'JOIN A WORLD'))
        guest.wait_for_selector('#accountJoin', timeout=15000)
        check('join flow has no username or password form',
              guest.locator('#accountLogin, #accountIdentity, #accountPassword').count() == 0
              and guest.locator('#accountTitle').inner_text() == 'SHARED WORLDS')
        guest_name = guest.evaluate('ONLINE.user.username')
        guest.locator('#accountJoin').click()
        guest.locator('#accountCode').fill(code)
        guest.locator('#accountJoinSubmit').click()
        guest.wait_for_function("ONLINE.role === 'visitor' && ONLINE.page === 'waiting'", timeout=15000)

        host.wait_for_function("ONLINE.visitors.some(visitor => visitor.username === %r)" % guest_name, timeout=15000)
        host.locator('.accountVisitor select').first.select_option('adventure')
        host.locator('.accountVisitor button').filter(has_text='GRANT').first.click()
        guest.wait_for_function(
            "G.state === 'play' && WORLD.hearth === 1 && !!HS && !!HU.cmd && ONLINE.role === 'visitor' && ONLINE.permission === 'adventure'",
            timeout=30000,
        )
        check('joining the invite enters the top-down Hearth with the assigned role',
              guest.evaluate("G.state === 'play' && WORLD.hearth === 1 && !!HS && ONLINE.permission === 'adventure'"))
        check('the joined world is not the legacy platformer',
              guest.evaluate("WORLD.hearth === 1 && G.state === 'play' && !!HU.cmd && WORLD.arena === false"))
        browser.close()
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
