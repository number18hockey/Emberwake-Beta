# Driving the Hearth (the town: game/16-hearth) in a real browser, for the tests in tests/hearth.
# The page opens on the title, where CONTINUE opens the town kept on this device and NEW TOWN begins one: the tests do
# what pressing it does (9.7: NEW TOWN opens a page of its own, where BEGIN (its tag is FORGE WORLD) is then pressed as it stands: a
# Hearthkeeper's town, at the difficulty kept, on the land it rolled). Where the page stops on the account sign-in board instead (as it opened before), whose towns
# come from a server (15-social) the tests do not have, the town is opened as the page used to open it, kept on this
# device under a profile of its own (the one it was saved under, if there is one, or a new one).
# A test makes a Town, pokes the game with js(), lets time pass with step(), says what it expects with check(),
# and ends with done(). Every Town starts from nothing: a new browser profile, so a new town on a cold hearth.
import json, os, sys
from playwright.sync_api import sync_playwright
from where import HEARTH_URL, CHROME, shot

# walk the warden to a point with the keys (W A S D), the way a player does: [x, y, most ticks] -> [ticks taken, x, y, life]
# (straight at it, with the keys; where something stands in the way and nothing moves for a while, a step to one side
# and then on: a person would walk round it)
WALK = """([x, y, most]) => { const u = HU.cmd; let n = 0, lx = u.x, ly = u.y, dodge = 0, side = 0; while (n < most && Math.hypot(x - u.x, y - u.y) > 9) {
  if (dodge > 0) dodge--; else { keys.KeyA = x < u.x - 3; keys.KeyD = x > u.x + 3; keys.KeyW = y < u.y - 3; keys.KeyS = y > u.y + 3; }
  tick(); n++;
  if (n % 30 === 0) { if (!dodge && Math.hypot(u.x - lx, u.y - ly) < 3) { const up = Math.abs(y - u.y) > Math.abs(x - u.x); side ^= 1; keys.KeyA = up && !!side; keys.KeyD = up && !side; keys.KeyW = !up && !!side; keys.KeyS = !up && !side; dodge = 45; } lx = u.x; ly = u.y; } }
  keys.KeyA = keys.KeyD = keys.KeyW = keys.KeyS = false; render(1); return [n, Math.round(u.x), Math.round(u.y), Math.round(u.hp)]; }"""

# a town some way along: a great fire, homes, a barn, a barracks, two towers, people, and six trained soldiers
GROWN = """(() => {
  HS.fire = 3; HS.fuel = 1; Object.assign(HS.stock, { wood: 250, stone: 250, food: 150, iron: 90, ember: 20 });
  const L = (k, kind, lv) => { HS.lots[k] = { k: kind, lv, up: 0, b: 0, seed: 5, acc: 0 }; delete HS.ruins[k]; };
  L('-1n', 'house', 2); L('-2n', 'house', 2); L('1n', 'store', 2); L('2n', 'barracks', 2); L('-3n', 'tower', 1); L('3n', 'tower', 2);
  for (let i = 0; i < 9; i++) hFolkCome(); hAssign();
  for (const c of ['blade', 'blade', 'pike', 'pike', 'bow', 'bow']) hTrain(c);
  HS.army.forEach((a, i) => { a.tr = 1; a.sq = [0, 1, 2, 0, 1, 2][i]; });   // (three squads of two, as the tests were written for: a recruit now joins the first squad with room, 81-muster.js)
  G.says = []; G.sayCur = null; return [HS.folk.length, HS.army.length];
})()"""
# (the town with the land one from before has until it grows: a rounded square about its road, and four straight walls ten
# pixels off it (16-hearth/47-land.js). For the tests that reckon with such walls: it stays so, whatever its fire does)
STRIP = """(() => { HS.deep = 0; BALANCE_CONFIG.build.land.deep.old = 0; window.hLandDeepen = () => {}; HFREE.lt = -1; hClaimFix(); hCountryTown(); hBlocksBuild(); return [HWALL.n, HWALL.s]; })()"""
# (how many trees' ground there is on the land of a great fire near where the tests of felling look for it: in this country,
# or, given a seed, in the one of that seed, the town begun again in it)
WOODS = """(seed => { if (seed) { SEED = WORLD.seed = seed; hearthLoad(null); HC.key = null; hearthBegin(true); }
  const f = HS.fire, lay = () => { HFREE.lt = -1; hClaimFix(); hCountryTown(); }; HS.fire = 3; lay(); let n = 0; for (let y = 48; y <= 440; y += 16) for (let x = hMid() - 360; x <= hMid() + 40; x += 16) if (HC.k[hTileOf(x, y)] === HK.wood && hOnClaim(x, y)) n++;
  HS.fire = f; lay(); return n; })"""


# (the page is on the sign-in board: open the town kept on this device, or a new one)
OPEN_LOCAL = """() => { if (typeof G === 'undefined' || G.state !== 'accounts' || typeof hearthFresh !== 'function') return false;
  let p = ACCOUNT.profiles.find(v => v.id === 'hearth'); if (!p) { p = { id: 'hearth', name: 'Warden', skin: 0, hat: 0, trail: 0 }; ACCOUNT.profiles.push(p); writeAccountProfiles(); }
  if (!accountSwitch('hearth')) return false; UI.focus = null; if (typeof onlineHide === 'function') onlineHide();
  const meta = SAVE.list.find(m => m && m.hearth); if (meta) hearthOpen(meta); else { HPEND.hard = 0; hearthFresh(); } return true; }"""
IN_PLAY = "typeof G !== 'undefined' && G.state === 'play' && typeof HS !== 'undefined' && !!HS"
# (the page is on the title, as it opens now: the title's own CONTINUE (the town kept on this device) or NEW TOWN, what a
# press of it does whether by a mouse or a finger; after NEW TOWN, the forge's LIVES and FORGE WORLD the same way. A new
# town is forged with UNLIMITED lives, so that a fall is not the end of the town being tested; tests/hearth/calm.py
# sets window.HARD_TEST and forges a HARDCORE one)
ON_TITLE = "typeof G !== 'undefined' && G.state === 'title' && typeof hearthFresh === 'function'"
ENTER_TITLE = """() => { if (!(%s)) return false; render(1); render(1);
  const b = HITS.find(row => row.tag && (row.tag.startsWith('btn:CONTINUE') || row.tag === 'btn:ENTER THE HEARTH')) || HITS.find(row => row.tag === 'btn:NEW TOWN'); if (!b || !b.fn) return false; b.fn();
  if (G.state === 'create') { render(1); render(1); const h = HITS.find(row => row.tag === 'btn:' + (window.HARD_TEST ? 'HARDCORE' : 'UNLIMITED')); if (!h || !h.fn) return false; h.fn();
    render(1); render(1); const f = HITS.find(row => row.tag === 'btn:FORGE WORLD'); if (!f || !f.fn) return false; f.fn(); }
  return true; }""" % ON_TITLE


# (the lines the tip under the pointer draws, which is all of it that is seen: TOWN.tip holds more. t.js(TIP), once the
# pointer is where it should be)
TIP = '''(() => { const seen = [], k = hTipDraw, d = drawText, s = textS; hTipDraw = function () { drawText = function (c, q) { seen.push(String(q)); return d.apply(this, arguments); }; textS = function (c, q) { seen.push(String(q)); return s.apply(this, arguments); }; try { return k.apply(this, arguments); } finally { drawText = d; textS = s; } };
  try { render(1); render(1); seen.length = 0; render(1); } finally { hTipDraw = k; } return seen; })()'''

# what wants the warden now, as the corner map marks it (78-twists.js hTroubleAt): a small amber plate with a '!'. Each as
# it is drawn: [across and down from the middle of the corner map, how far inside its edge, its middle on the screen]
TROUBLE = '''(() => { const got = [], P = CanvasRenderingContext2D.prototype, f = P.fillRect, m = hMiniDraw; let on = null;
  hMiniDraw = function (c, x, y, w, h) { on = [x, y, w, h]; try { return m.apply(this, arguments); } finally { on = null; } };
  P.fillRect = function (x, y, w, h) { if (on && w === 5 && h === 7 && this.fillStyle === '#ffb02e') { const [X, Y, W, H] = on, cx = x + 2, cy = y + 3; got.push([cx - X - W / 2, cy - Y - H / 2, Math.min(cx - X, cy - Y, X + W - cx, Y + H - cy), cx, cy]); } return f.apply(this, arguments); };
  try { render(1); } finally { P.fillRect = f; hMiniDraw = m; } return got; })()'''

# (a fall's own screen, YOU DIED: with unlimited lives, WAKE UP pressed the moment it comes up, while AUTOWAKE is set. What
# the button does, as 16-hearth/63-calm.js hCalmDead has it)
AUTOWAKE = """(on => { if (!window.__hcd) { window.__hcd = hCalmDeath; window.hCalmDeath = function () { const r = window.__hcd.apply(this, arguments);
    if (window.AUTOWAKE && UI.open === 'hdead' && HCALM.dead && !HCALM.dead.hard) { closeUI(); HCALM.dead = null; hFallDone(); } return r; }; }
  window.AUTOWAKE = on; return 1; })"""
# (QUEST POPUPS on before the page is even read, as for a player who turned them on another day: the settings are kept on
# the device (1-combat.js SETTINGS, 'ew_settings'), so a new town's first words and banner are told from its first frame.
# Set only where nothing is kept yet: a test that turns them off and reloads finds them off)
QUESTS_EARLY = "try { const s = JSON.parse(localStorage.getItem('ew_settings') || '{}'); if (s.hQuest === undefined) { s.hQuest = true; localStorage.setItem('ew_settings', JSON.stringify(s)); } } catch (e) { }"
# (the skies stay clear unless the test asks for weather: a storm's bolt strikes where it will, the warden too, and a
# tornado pushes whatever it passes, at random (16-hearth/65-weather.js). calm.py and townlife.py set the weather they test)
CLEAR_SKIES = "(() => { if (typeof hWxPick === 'function' && !window.__wxp) { window.__wxp = hWxPick; window.hWxPick = function () { return 'clear'; }; } return 1; })()"
# (and the land is a plain one: a new world has three traits, dealt by its seed, and each of them does something (more ore a
# load, wolves in bigger packs, the dark sooner on your scent: BALANCE_CONFIG.flow.trait). A test that counts such things in a
# world of any seed would pass or fail by the deal. lands.py and plain.py set the traits they test)
PLAIN_LAND = "WT = {}; WT_KEYS = []; 0"
# (and no fox comes for the hens of itself. On most nights with a warden at home one does (16-hearth/68-wildlife.js): it
# takes a hen and a little of the store's food, lays a field flat and sets the dogs barking, and a test that counts any
# of those would pass or fail by the hour. Its chance is kept, for the tests that are about it: wildlife.py puts it
# back, and together7.py brings the fox by hand)
NO_FOX = "(() => { const B = typeof BALANCE_CONFIG !== 'undefined' && BALANCE_CONFIG.wildlife ? BALANCE_CONFIG.wildlife.fox : null; if (B && window.__foxChance === undefined) { window.__foxChance = B.chance; B.chance = 0; } return 1; })()"
# (and nothing of the people's hearts comes by chance: work hurts nobody, nobody takes to the road of a morning, nobody
# turns against the town, and the town does not rise (16-hearth/96-hearts.js: every chance there is multiplied by
# hearts.dice). A test that counts the town's people, or says what each is at, would pass or fail by the dice. What
# follows from something done stays as it is: a blow that lands on one of them still hurts. The old value is kept for
# the tests that are about it: hearts.py puts it back)
NO_DICE = "(() => { const B = typeof BALANCE_CONFIG !== 'undefined' ? BALANCE_CONFIG.hearts : null; if (B && window.__heartDice === undefined) { window.__heartDice = B.dice; B.dice = 0; } return 1; })()"
# (and the people do nothing of their own turn of mind: nobody runs from an enemy, goes to find a friend, stops for a
# habit of theirs or walks as their heart is (16-hearth/96-souls.js). A test that says where each of them stands, or what
# each is at, would pass or fail by it. The old value is kept: souls.py puts it back. EW_SOULS=1 in the environment
# leaves it on for any test, to see that nothing breaks with it)
NO_SOULS = "(() => { const B = typeof BALANCE_CONFIG !== 'undefined' ? BALANCE_CONFIG.souls : null; if (B && window.__soulsOn === undefined) { window.__soulsOn = B.on; B.on = %d; } return 1; })()" % (1 if os.environ.get('EW_SOULS') == '1' else 0)
# (and no town crowns a king while the test's warden stands far off (16-hearth/96-throne.js): a town with one refuses
# whatever a test then asks of it. The old value is kept: throne.py puts it back)
NO_KING = "(() => { const B = typeof BALANCE_CONFIG !== 'undefined' ? BALANCE_CONFIG.king : null; if (B && window.__kingOn === undefined) { window.__kingOn = B.on; B.on = 0; } return 1; })()"
# (about one world in a hundred has no room for a wolf den in its home vale. The game then means the nearest one there is
# (93-goals.js hDenFirst; goals2.py tries that): a test that goes by the den at home gets a world with one)
DEN_AT_HOME = "typeof HC === 'undefined' || !(HC.sites || []).length || HC.sites.some(q => q.kind === 'den' && HC.regs[q.reg].home)"
# (its own three names again, as its seed dealt them: for a test that asks about them; to be put on again after a reload)
OWN_LAND = "WT_KEYS = traitsOf(SEED); for (const k of WT_KEYS) WT[k] = 1; 0"


def open_town(pg):
    """Wait for the page to settle on the town, the title or the sign-in board; from the title or the board, open the
    town kept here."""
    pg.wait_for_function("(%s) || (%s) || (typeof G !== 'undefined' && G.state === 'accounts')" % (IN_PLAY, ON_TITLE), timeout=60000)
    if pg.evaluate(ENTER_TITLE) or pg.evaluate(OPEN_LOCAL):
        pg.wait_for_function(IN_PLAY, timeout=60000)


def load_again(pg, lose=False):
    """The page loaded again, as a player does it. The browser the tests use keeps what a page writes in memory only, and
    with the computer busy it now and then loses all of it in a reload (a browser with its profile on disk, as a player's
    is, never did in sixteen tries under the same load). Then what the page had written is put back, word for word, and it
    is loaded once more (and looked at again: under load it can lose it twice running): what is checked is still what the
    game wrote. And all of what it wrote: the game saves once more as the page is left (14-main/1-main.js, pagehide), so
    the copy that is put back is taken then, after that save, and rides over the reload in the tab's session storage
    (the window's name, the history entry and a function of the test's own do not carry it from a page being left). A copy
    from before the reload would bring back the town of the save before; it is still what is put back should the other
    not have come over.
    lose: the storage is emptied in the reload on purpose, as the busy browser does it (village_life.py checks with it
    that what comes back is the town as it was left)."""
    kept = pg.evaluate("""(() => { const all = () => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; };
      addEventListener('pagehide', () => { try { sessionStorage.setItem('__kept', JSON.stringify(all())); } catch (e) {} });   // (added after the game's own, so it runs after it)
      return all(); })()""")
    if lose:
        pg.add_init_script("if (sessionStorage.getItem('__lose')) { sessionStorage.removeItem('__lose'); localStorage.clear(); }")
        pg.evaluate("sessionStorage.setItem('__lose', '1')")
    pg.reload()
    left = pg.evaluate("(() => { const s = sessionStorage.getItem('__kept'); sessionStorage.removeItem('__kept'); if (!s) return null; try { return JSON.parse(s); } catch (e) { return null; } })()")
    if left: kept = left
    towns = [k for k in kept if k.startswith('ew2.p.') and '.w.' in k]
    for _ in range(4):
        if not towns or pg.evaluate("ks => ks.some(k => localStorage.getItem(k) !== null)", towns):
            break
        print('(the test browser lost its storage in the reload: put back%s)' % ('' if left else ', as it stood before the page was left'), flush=True)
        pg.evaluate("o => { for (const k in o) localStorage.setItem(k, o[k]); }", kept)
        pg.reload()


class Town:
    def __init__(self, size=(1280, 720), query='', phone=False, plans=False, quests=True, pov=None, wake=True, weather=False):
        # plans: the town learns how to build each thing as a player does (98-craft.js). Left off, every plan counts as
        # known, so a test of something else can lay out whatever it needs: plans.py and the first-hour tests turn it on
        # quests: QUEST POPUPS on, as a player can set it in the settings (16-hearth/63-calm.js): the task at hand, the
        # banners, the cards, the toasts, the news, what the fire says and the questions nobody asked for are told. Left
        # off, as a new player finds the game, none of it is. The tests of what is told turn it on
        # pov: the point of view, as the settings set it: 'centre' (as the game starts), 'ahead' or 'free' (82-camera.js)
        # wake: a fall ends on its own screen (YOU DIED, 63-calm.js); WAKE UP is pressed at once, as a player presses it,
        # unless the test is about that screen itself (calm.py, captain.py, wayside.py turn it off)
        # weather: rain, storms, fog and snow come and go as in the game. Left off, the skies stay clear
        self.errs, self.bad, self.plans, self.phone, self.quests, self.pov, self.autowake = [], 0, plans, phone, quests, pov, wake
        self.weather = weather
        self.pw = sync_playwright().start()
        self.b = self.pw.chromium.launch(**CHROME)
        for _ in range(5):
            if phone:   # a touch screen and no mouse: the page then shows its stick, its round buttons and its pills
                self.pg = self.b.new_context(viewport={'width': size[0], 'height': size[1]}, is_mobile=True, has_touch=True, device_scale_factor=2).new_page()
            else:
                self.pg = self.b.new_page(viewport={'width': size[0], 'height': size[1]}, device_scale_factor=1)
            self.pg.on('pageerror', lambda e: self.errs.append('PAGEERROR ' + str(e)))
            self.pg.on('console', lambda m: self.errs.append('CONSOLE ' + m.text) if m.type == 'error' else None)
            if quests:
                self.pg.add_init_script(QUESTS_EARLY)
            self.pg.goto(HEARTH_URL + query)
            self.wait_play()
            if self.pg.evaluate(DEN_AT_HOME):
                break
            print('(this world has no den in its home vale: another one)', flush=True)
            self.pg.close()   # (the next page has a browser context of its own, with nothing kept in it)

    def wait_play(self):
        open_town(self.pg)
        self.pg.evaluate("G.manual = true")   # the test turns the clock by hand from here on
        if not self.plans:
            self.pg.evaluate("if (typeof HCRAFTS !== 'undefined') HCRAFTS.all = true")
        self.settings(self.pg)

    def settings(self, pg):
        """QUEST POPUPS, the point of view, the waking and the weather, as this Town was asked for them (see __init__);
        a plain land, no fox of its own accord, nothing of the people's hearts by chance, and nothing of their souls"""
        pg.evaluate(AUTOWAKE, bool(self.autowake))
        if self.quests:
            pg.evaluate("SETTINGS.hQuest = true")
        if self.pov:
            pg.evaluate("p => { SETTINGS.hPov = p; TOWN.snap = 1; }", self.pov)
        if not self.weather:
            pg.evaluate(CLEAR_SKIES)
        pg.evaluate(PLAIN_LAND)
        pg.evaluate(NO_FOX)
        pg.evaluate(NO_DICE)
        pg.evaluate(NO_SOULS)
        pg.evaluate(NO_KING)

    def other(self, query=''):
        """A second visitor in the same browser with nothing kept from the first: a new page on the game."""
        pg = self.b.new_context(viewport={'width': 1280, 'height': 720}).new_page()
        pg.on('pageerror', lambda e: self.errs.append('PAGEERROR ' + str(e)))
        if self.quests:
            pg.add_init_script(QUESTS_EARLY)
        pg.goto(HEARTH_URL + query)
        open_town(pg)
        if not self.plans:
            pg.evaluate("if (typeof HCRAFTS !== 'undefined') HCRAFTS.all = true")
        self.settings(pg)
        return pg

    def js(self, expr):
        return self.pg.evaluate(expr)

    def step(self, n=1):
        return self.pg.evaluate("(n) => { for (let i = 0; i < n; i++) tick(); render(1); return G.time; }", n)

    def resize(self, w, h):
        """The window made that size, and the page caught up with it: its own resize comes a frame or more after."""
        self.pg.set_viewport_size({'width': w, 'height': h})
        self.pg.wait_for_function("([w, h]) => innerWidth === w && innerHeight === h && Math.abs(VS.W * VS.css - w) < 1 && Math.abs(VS.H * VS.css - h) < 2", arg=[w, h])
        return self.step(2)

    def until(self, cond, most=6000, by=50):
        """Let time pass until a thing is true (or 'most' ticks have gone); says whether it came true."""
        return self.pg.evaluate("([c, most, by]) => { const f = new Function('return (' + c + ')'); let n = 0; while (n < most && !f()) { for (let i = 0; i < by; i++) tick(); n += by; } render(1); return !!f(); }", [cond, most, by])

    def shot(self, name):
        # (the touch controls as the game's own loop leaves them, every frame: or a phone's picture shows them as they
        # stood before a panel opened or closed)
        self.pg.evaluate("syncMobileControls(); render(1)")
        self.pg.screenshot(path=shot(name))

    def key(self, k):
        self.pg.keyboard.press(k)

    def click(self, x, y):
        self.pg.mouse.click(x, y)
        self.pg.evaluate("render(1); render(1)")
        if self.phone:
            self.which(x, y)

    def press(self, name):
        """The mouse on the button of that name, as a player clicks it. Says whether there was one."""
        self.pg.evaluate("render(1); render(1)")
        at = [q for q in self.tags() if q[0] == 'btn:' + name]
        if at:
            self.click(at[-1][1], at[-1][2])
        return bool(at)

    def which(self, x, y, name=None):
        """On a phone, a press with two or more named things in a finger's reach is asked WHICH? (14-main/3-touch.js).
        If it was asked, answer it as a player would, with a finger on the row: the thing of that full name, or else the
        thing the point was on (the nearest, if it was on none). Says whether it was asked and answered."""
        i = self.pg.evaluate("""([px, py, name]) => { const L = TPICK.list; if (!L) return -1; const r = cv.getBoundingClientRect(), k = r.width / cv.width * VS.ui, x = (px - r.left) / k, y = (py - r.top) / k;
            if (name) return L.findIndex(q => q.tag === name);
            const d = q => Math.hypot(Math.max(q.x - x, 0, x - q.x - q.w), Math.max(q.y - y, 0, y - q.y - q.h)); let b = 0; L.forEach((q, j) => { if (d(q) < d(L[b])) b = j; }); return b; }""", [x, y, name])
        asked = self.pg.evaluate("!!TPICK.list")
        if not asked:
            return False
        self.pg.evaluate("render(1); render(1)")
        rows = [q for q in self.tags() if q[0].startswith('btn:which ')]
        q = rows[i + 1] if i >= 0 else rows[0]   # (the first is the veil round the card: a finger on it answers 'none of them')
        self.pg.touchscreen.tap(q[1], q[2])
        self.pg.evaluate("render(1); render(1)")
        return i >= 0

    def finger(self, x, y, name=None):
        """A finger at that point of the page, and the answer to WHICH? if the game asks it (see which)."""
        self.pg.touchscreen.tap(x, y)
        self.pg.evaluate("render(1); render(1)")
        self.which(x, y, name)

    def tags(self):
        """Everything on the picture that takes a click or a finger and has a name: [name, x, y], x and y on the page."""
        return self.pg.evaluate("(() => { const r = cv.getBoundingClientRect(), k = r.width / cv.width; return HITS.filter(h => h.tag).map(h => [h.tag, Math.round(r.left + (h.x + h.w / 2) * VS.ui * k), Math.round(r.top + (h.y + h.h / 2) * VS.ui * k)]); })()")

    def look(self):
        """Draw the picture afresh (twice: what can be touched is known a frame after it is drawn), and the touch controls with it."""
        self.pg.evaluate("syncMobileControls(); render(1); render(1); syncMobileControls()")

    def tap(self, name):
        """A finger on the button of that name. Says whether there was one."""
        self.look()
        at = [q for q in self.tags() if q[0] == 'btn:' + name]
        if at:
            self.finger(at[-1][1], at[-1][2], at[-1][0])
            self.look()
        return bool(at)

    def open_build(self):
        """BUILD by its key, B, as a player opens it (there is no dock: 16-hearth/63-calm.js). Says whether it is open"""
        if not self.js("UI.open === 'town' && HLED.tab === 'build'"):
            self.key('b')
        self.js("render(1); render(1)")
        self.look()
        return self.js("UI.open === 'town' && HLED.tab === 'build'")

    def wake(self):
        """The fall's own screen (YOU DIED: 16-hearth/63-calm.js), if it is up: WAKE UP pressed, as a player presses it.
        Says whether it was up and pressed."""
        if self.pg.evaluate("UI.open") != 'hdead':
            return False
        self.look()
        at = [q for q in self.tags() if q[0] == 'btn:wake up']
        if at:
            self.click(at[-1][1], at[-1][2])
        return bool(at)

    def reload(self, lose=False):
        load_again(self.pg, lose)
        self.wait_play()

    def grow(self):
        return self.js(GROWN)

    def strip(self):
        """The land and the walls a town from before has, for good: a rounded square about the road, four straight walls."""
        return self.js(STRIP)

    def wooded(self):
        """A country with a good stand of wood on the town's land. The town's light thins the wood there (16-hearth/47-land.js),
        and in a few countries, grassy to begin with, hardly a tree is left on it: a test of felling would find none. This
        country if it will do, or the first of a few others. To be asked for before anything is built."""
        for seed in (0, 1, 2, 11, 3, 6, 23, 31, 42):
            n = self.pg.evaluate(WOODS, seed)
            if n >= 60 and not self.pg.evaluate(DEN_AT_HOME):
                break
        self.settings(self.pg)
        return n

    def check(self, what, ok, detail=''):
        if not ok:
            self.bad += 1
        print(('ok      ' if ok else 'FAILED  ') + what + ((' :: ' + (detail if isinstance(detail, str) else json.dumps(detail))[:300]) if detail != '' else ''), flush=True)

    def done(self):
        for e in self.errs[:10]:
            print(e[:400])
        print('errors on the page: %d   checks that failed: %d' % (len(self.errs), self.bad))
        self.b.close()
        self.pw.stop()
        if self.bad or self.errs:
            sys.exit(1)
