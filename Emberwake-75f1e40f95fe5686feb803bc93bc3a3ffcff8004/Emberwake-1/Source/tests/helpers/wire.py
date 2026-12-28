# Two (or more) pages of the game in one town, joined by a wire that is worked by hand: nothing goes over a network.
# Every message a page sends is kept in a list, and pump() hands it to the other page as its own line would (onRaw), in
# order. The ticks are turned by hand on both pages, so a test can stop the world between two messages: a gift on its
# way, a line that drops before the answer, a friend who has read half the welcome. (The real thing, over a game code
# and a broker, is tests/hearth/together.py, together2.py and together3.py.)
#
#   w = Wire(); h, g = w.host, w.guest       the host's page and the first friend's
#   w.run(60)                                sixty ticks on both, the wire pumped as they go
#   w.pump()                                 only what is on the wire
#   w.cut('g1')                              the line to that friend dies: what is on it is lost, and both pages know it
#   w.check(label, ok, detail); w.done()
import json, sys
from playwright.sync_api import sync_playwright
from where import HEARTH_URL, CHROME, shot
from hearth import GROWN, QUESTS_EARLY, CLEAR_SKIES, PLAIN_LAND, NO_FOX, NO_DICE, NO_SOULS, NO_KING, open_town

IN_TOWN = "COOP.joined && WORLD.hearth === 1 && G.state === 'play' && HCO.in === 1"


class Wire:
    def __init__(self, grown=True, guests=1, quests=False, plans=False, size=(1280, 720), phone=False, setup=None):
        """quests: QUEST POPUPS on, on every page (off: the game as a player gets it). plans: buildings have to be learnt.
        phone: the friends' pages are phones. setup: something to do to the host's town before anyone comes in."""
        self.errs, self.bad, self.quests, self.plans, self.size, self.phone = [], 0, quests, plans, size, phone
        self.pw = sync_playwright().start()
        self.b = self.pw.chromium.launch(**CHROME)
        h = self.host = self._page('host')
        open_town(h)
        self._ready(h)
        if grown:
            h.evaluate(GROWN)
        # (HS.lit: the town has been seen by the others' scouts already. Seen for the first time, the game sets the hour of the
        # first raid itself, over what stands in HS.nextRaid, and one was on the road in any test of two games that ran long)
        h.evaluate("""(() => { HS.lit = 1; HS.nextRaid = 1e9; HS.told.night1 = 2; G.clock = .3; FORM.nick = 'HOSTA'; G.nick = 'HOSTA'; const u = HU.cmd; u.x = u.px = hMid() + 30; u.y = u.py = HPLAN.fire + 30;
          window.__outs = {}; COOP.role = 'host'; COOP.me = 'h'; COOP.hostName = coopName(); return 1; })()""")
        if setup:
            h.evaluate(setup)
        self.guests = []
        for i in range(guests):
            self.add('g%d' % (i + 1), 'GUEST' + 'BCD'[i])

    def _page(self, who):
        phone = self.phone and who != 'host'
        o = dict(viewport={'width': 844, 'height': 390}, is_mobile=True, has_touch=True, device_scale_factor=2) if phone else dict(viewport={'width': self.size[0], 'height': self.size[1]})
        p = self.b.new_context(**o).new_page()
        p.on('pageerror', lambda e: self.errs.append(who + ' PAGEERROR ' + str(e)))
        # (the game catches what a message throws and warns 'coop': here that is a failure like any other)
        p.on('console', lambda m: self.errs.append(who + ' CONSOLE ' + m.type + ' ' + m.text) if 'favicon' not in m.text and (m.type == 'error' or (m.type == 'warning' and m.text.startswith(('coop', 'relay', 'members')))) else None)
        if self.quests:
            p.add_init_script(QUESTS_EARLY)
        p.goto(HEARTH_URL)
        p.wait_for_function("typeof G !== 'undefined' && typeof ONLINE !== 'undefined' && ['title', 'accounts', 'play'].includes(G.state)", timeout=60000)
        return p

    def _ready(self, p):
        p.evaluate("G.manual = true; if (typeof HCRAFTS !== 'undefined' && !%s) HCRAFTS.all = true; 0" % ('true' if self.plans else 'false'))
        p.evaluate(CLEAR_SKIES); p.evaluate(PLAIN_LAND); p.evaluate(NO_FOX); p.evaluate(NO_DICE); p.evaluate(NO_SOULS); p.evaluate(NO_KING)

    def add(self, gid, name, enter=True):
        """A friend's page, and (enter) the friend in the town."""
        g = self._page(gid)
        g.evaluate("n => { FORM.nick = n; G.nick = n; G.manual = true; }", name)
        self.host.evaluate("""([id, name]) => { const out = window.__outs[id] = []; if (!COOP.role) { COOP.role = 'host'; COOP.me = 'h'; }
          COOP.peers.set(id, { id, pc: { close() {} }, open: true, ok: false, name, snaps: [], heard: 0, connT: 0, dc: { readyState: 'open', send(s) { out.push(s); }, close() {} } }); return 1; }""", [gid, name])
        g.evaluate("""() => { window.__out = []; const P = { id: 'h', pc: { close() {} }, open: true, ok: false, name: 'HOSTA', snaps: [], heard: 0, dc: { readyState: 'open', send(s) { window.__out.push(s); }, close() {} } };
          COOP.role = 'guest'; COOP.pend = P; COOP.peers.set('h', P); COOP.hostName = 'HOSTA'; return 1; }""")
        self.guests.append((gid, g))
        self.hello(gid, name)
        if enter:
            self.pump()
            g.wait_for_function(IN_TOWN, timeout=60000)
            self._ready(g)
            self.run(8)
            for _ in range(30):   # (which of the wardens is the host's comes with the town's first short message, a moment later)
                if g.evaluate("!!HCO.hostW"):
                    break
                self.run(2)
        return g

    def hello(self, gid, name):
        self.host.evaluate("([id, name]) => { const P = COOP.peers.get(id); onRaw(P, JSON.stringify({ t: 'hello', v: NETV, n: name, sk: 0, ht: 0, tr: 0 })); return P.ok; }", [gid, name])

    @property
    def guest(self):
        return self.guests[0][1]

    def h2g(self):
        n = 0
        for gid, g in self.guests:
            L = self.host.evaluate("id => (window.__outs[id] || []).splice(0)", gid)
            n += len(L)
            if L:
                g.evaluate("L => { const P = COOP.peers.get('h'); for (const s of L) { if (!P || COOP.peers.get('h') !== P) break; try { onRaw(P, s); } catch (e) { console.warn('coop', String(e && e.stack || e)); } } }", L)
        return n

    def g2h(self):
        n = 0
        for gid, g in self.guests:
            L = g.evaluate("() => (window.__out || []).splice(0)")
            n += len(L)
            if L:
                self.host.evaluate("([id, L]) => { const P = COOP.peers.get(id); for (const s of L) { if (!P || COOP.peers.get(id) !== P) break; try { onRaw(P, s); } catch (e) { console.warn('coop', String(e && e.stack || e)); } } }", [gid, L])
        return n

    def pump(self, rounds=3):
        for _ in range(rounds):
            if not self.h2g() + self.g2h():
                break

    def run(self, n, by=10):
        """n ticks on every page, the wire pumped every 'by' of them."""
        while n > 0:
            k = min(by, n)
            n -= k
            self.host.evaluate("k => { for (let i = 0; i < k; i++) tick(); }", k)
            self.h2g()
            for _, g in self.guests:
                g.evaluate("k => { for (let i = 0; i < k; i++) tick(); }", k)
            self.g2h()
            self.h2g()

    def until(self, page, cond, most=1200, by=10):
        """Time goes on for everyone until a thing is true on that page (or 'most' ticks have gone); says whether it came true."""
        while most > 0:
            if page.evaluate("() => !!(%s)" % cond):
                return True
            self.run(by, by)
            most -= by
        return page.evaluate("() => !!(%s)" % cond)

    def beside(self, n=40):
        """Every warden in one place, and time enough for each page to have heard of it: GIVE reaches only someone who
        stands beside you (BALANCE_CONFIG.coop.giveR)."""
        for p in [self.host] + [g for _, g in self.guests]:
            p.evaluate("(() => { const u = HU.cmd; u.x = u.px = hMid() + 30; u.y = u.py = HPLAN.fire + 34; return 1; })()")
        self.run(n)

    def cut(self, gid):
        """The line dies: what was on it either way is gone, and each page finds that out."""
        g = dict(self.guests)[gid]
        g.evaluate("() => { window.__out.length = 0; const P = COOP.peers.get('h'); if (P) coopLost(P); }")
        self.host.evaluate("id => { window.__outs[id].length = 0; const P = COOP.peers.get(id); if (P) coopLost(P); }", gid)
        self.guests = [q for q in self.guests if q[0] != gid]

    def town(self, page=None):
        """What the host's town is told whole at once (as it is every few seconds): the friends' pages read it in."""
        self.host.evaluate("() => { const S = hearthSave(); for (const P of hCoPeers()) hCoSendTown(P, S, true); }")
        self.pump()
        self.run(30)

    def shot(self, page, name):
        page.evaluate("syncMobileControls(); render(1)")
        page.screenshot(path=shot(name))

    def check(self, label, ok, detail=''):
        print(('ok      ' if ok else 'FAILED  ') + label + ((' :: ' + (detail if isinstance(detail, str) else json.dumps(detail))[:400]) if detail != '' else ''), flush=True)
        if not ok:
            self.bad += 1
        return ok

    def close(self):
        self.b.close()
        self.pw.stop()

    def done(self):
        for e in self.errs[:12]:
            print('   ' + e[:600])
        print('errors on the page: %d   checks that failed: %d' % (len(self.errs), self.bad))
        self.close()
        sys.exit(1 if self.errs or self.bad else 0)
