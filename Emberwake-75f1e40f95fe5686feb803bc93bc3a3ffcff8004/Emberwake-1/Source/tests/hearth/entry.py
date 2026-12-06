import os
import sys
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'helpers'))
from where import CHROME, HEARTH_URL

bad = 0

def check(label, ok, detail=''):
    global bad
    print(('ok      ' if ok else 'FAILED  ') + label + ((' :: ' + str(detail)) if detail != '' else ''), flush=True)
    if not ok:
        bad += 1

with sync_playwright() as pw:
    browser = pw.chromium.launch(**CHROME)
    page = browser.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(HEARTH_URL)
    page.wait_for_function("typeof G !== 'undefined' && typeof ONLINE !== 'undefined'")

    check('startup shows the native account screen without the online login overlay',
          page.evaluate("G.state === 'accounts' && !document.getElementById('accountOverlay')?.classList.contains('open')"))

    def click_game_button(label):
        return page.evaluate("""label => {
          G.state = 'title'; render(1); render(1);
          const button = HITS.find(hit => hit.tag === 'btn:' + label);
          if (!button) return false;
          button.fn(); return true;
        }""", label)

    check('Join a World opens online sign-in, not the legacy P2P join screen',
          click_game_button('JOIN A WORLD') and page.evaluate("G.state === 'accounts' && ONLINE.page === 'auth' && ONLINE.open"))
    page.evaluate('onlineHide()')
    check('Enter the Hearth opens a top-down Hearth instead of a classic world',
          click_game_button('ENTER THE HEARTH'))
    page.wait_for_function("G.state === 'play' && WORLD.hearth === 1", timeout=60000)

    check('P opens host role management from an owned Hearth',
          page.evaluate("""() => {
            ONLINE.token = 'test-token'; ONLINE.role = 'owner';
            let called = false; onlineHost = () => { called = true; };
            hearthKey('KeyP', {}); return called;
          }"""))

    browser.close()

if errors:
    for error in errors[:10]:
        print('PAGEERROR ' + error)
if bad or errors:
    sys.exit(1)
