# The look of what stands over the world in play: one quiet family of plates, each in its place (16-hearth/20-ui.js:
# 'hud' plates of dark glass, the bar of oak across the top, the task on its parchment; no dock: kept plain, 63-calm.js).
# Every picture here is the game's own: the plates are taken as hPlate is asked for them, the words as they are written.
#   A. at a desk 1280 across, a town that keeps every store: the bar across the top is one beam, every store's chip on
#      it in ONE row, none left out, none over another, none off the screen; the bar no taller than the crest (29)
#   B. the plates over the world (the task, the map, the news, the squads, yourself, the fire's words): none lies over
#      another, none under the bar or off the screen; the stack at the bottom left has one left edge, one width, and the
#      same gap between its pieces; a line of news stands whole on its plate, never faded by its place in the list; a
#      hint is not written
#   C. no dock: no board of oak, no buttons along the foot, no keys written there (each page opens by its key)
#   D. what is said under a banner's scroll stands on a plate: no words straight on the grass
#   E. a phone held sideways (844 x 390): the same plates, none over another, none off the screen, the stores inside the bar
#   F. a narrower desk (1120 x 630): no word on raids along the top; a building in hand has no line of words, and what
#      stands for it (TURN) lies over nothing; with a raid on, a soldier down out of view to the north has no mark at the
#      top edge
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(HERE), 'helpers'))
from hearth import Town

# what one frame put over the world: every plate asked of hPlate [style, x, y, w, h, where from, how solid], every word
# written [by which function, the words, x, y, their width], the bar's height, and whatever takes a press
LOOK = """(() => { if (window.UIL) return 1; const U = window.UIL = { on: 0, ctx: '', plates: [], words: [], bh: 0 };
  { const real = window.hPlate; window.hPlate = function (c, x, y, w, h, style) { if (U.on) U.plates.push([style || 'card', Math.round(x), Math.round(y), Math.round(w), Math.round(h), U.ctx, Math.round(c.globalAlpha * 100) / 100]); return real.apply(this, arguments); }; }
  for (const fn of ['drawText', 'textS', 'textO']) { const real = window[fn]; window[fn] = function (c, s, x, y) { if (U.on) U.words.push([fn, String(s), Math.round(x), Math.round(y), textW(String(s))]); return real.apply(this, arguments); }; }
  const within = (fn, ctx) => { const real = window[fn]; window[fn] = function () { const was = U.ctx; U.ctx = ctx; try { return real.apply(this, arguments); } finally { U.ctx = was; } }; };
  within('hTipDraw', 'tip'); within('hFeedDraw', 'feed'); within('hBigWords', 'banner'); within('hTopBar', 'bar');
  { const real = window.hTopBar; window.hTopBar = function () { const r = real.apply(this, arguments); U.bh = r; return r; }; }
  window.UILOOK = () => { if (typeof syncMobileControls === 'function') syncMobileControls(); render(1); U.plates = []; U.words = []; U.on = 1; render(1); U.on = 0;
    return { uw: VS.uw, uh: VS.uh, bh: U.bh, plates: U.plates, words: U.words, hits: HITS.filter(h => h.tag).map(h => [h.tag, Math.round(h.x), Math.round(h.y), Math.round(h.w), Math.round(h.h)]) }; };
  return 1; })()"""
QUIET = "(() => { HS.nextRaid = 1e12; HS.come = 1e12; G.says = []; G.sayCur = null; HUI.toasts.length = 0; G.banner = null; G.bannerQ.length = 0; TOWN.report = null; TOWN.repq = []; TOWN.feed.length = 0; HFH.hint = null; TOWN.ask = null; TOWN.sel = null; return 1; })()"
ALLRES = "(() => { for (const r of HRES) HS.stock[r] = Math.max(HS.stock[r] | 0, 40); HS.renown = Math.max(HS.renown | 0, 75); return HRES.filter(hKnown).length === HRES.length; })()"
NEWS = "(() => { hSay('A cart came in with iron.', '#8fb4d8'); hSay('Your light reaches a fallen log and a fallen log: cleared for the store (+4 wood).', '#7ddc6f'); return 1; })()"
STYLES = ('hud', 'wood', 'parch', 'card', 'panel')


def over(a, b):
    """Two boxes [x, y, w, h] lie over one another (side by side, edge to edge, they do not)."""
    return a[0] < b[0] + b[2] and b[0] < a[0] + a[2] and a[1] < b[1] + b[3] and b[1] < a[1] + a[3]


def plates(L):
    """The plates standing over the world in a frame: not a tip (it follows the pointer), not one faded out."""
    return [p for p in L['plates'] if p[0] in STYLES and p[5] != 'tip' and p[6] > .05]


def piled(L):
    """[the pairs of plates that lie over one another, the plates under the bar or off the screen]"""
    P = plates(L); pairs = []
    for i in range(len(P)):
        for j in range(i + 1, len(P)):
            if over(P[i][1:5], P[j][1:5]):
                pairs.append([P[i][:6], P[j][:6]])
    out = [p[:6] for p in P if p[1] < 0 or p[2] < L['bh'] or p[1] + p[3] > L['uw'] or p[2] + p[4] > L['uh']]
    return pairs, out


# ---------------- at a desk ----------------
t = Town(size=(1280, 720)); t.step(60); t.grow(); t.js(LOOK)
every = t.js(ALLRES); t.step(30); t.js(QUIET); t.pg.mouse.move(640, 300); t.step(2)
HUD_M, HUD_GAP, HUD_COLW = t.js("[HUD_M, HUD_GAP, HUD_COLW]")

# A. the bar across the top
L = t.js("UILOOK()"); res = t.js("HRES.slice()")
chips = sorted([h for h in L['hits'] if h[0].startswith('btn:stock ')], key=lambda h: h[1])
names = [h[0][len('btn:stock '):] for h in chips]
t.check('a town that keeps every store (%d of them): each has its chip on the bar, and the people, the renown and the silver after them (%d chips)' % (len(res), len(names)), every and set(res) < set(names), [every, names])
rows = sorted(set(h[2] for h in chips))
t.check('...and they stand in ONE row, on a page 1280 across', len(rows) == 1, [rows, [(n, h[1], h[2]) for n, h in zip(names, chips)]])
t.check('...none over the next, none off the screen, all inside the bar (%d high, no taller than 29)' % L['bh'],
        all(a[1] + a[3] <= b[1] + 3 for a, b in zip(chips, chips[1:])) and chips[0][1] >= 0 and chips[-1][1] + chips[-1][3] <= L['uw'] and all(h[2] >= 0 and h[2] + h[4] <= L['bh'] + 1 for h in chips) and L['bh'] <= 29,
        [L['bh'], [(h[1], h[1] + h[3]) for h in chips]])

# B. the plates over the world: at rest; with news and a hint; with the fire speaking
pairs, out = piled(L); P = plates(L)
t.check('at rest: the task on its parchment, the map and the rest on plain plates (%d plates), no board of oak, none over another' % len(P),
        not pairs and any(p[0] == 'parch' for p in P) and not any(p[0] == 'wood' for p in P) and sum(1 for p in P if p[0] == 'hud') >= 3, [pairs, [p[:5] for p in P]])
t.check('...none under the bar, none off the screen', not out, out)
t.js(QUIET); t.js(NEWS)
L = t.js("UILOOK()"); pairs, out = piled(L); feed = [p for p in plates(L) if p[5] == 'feed']
t.check('two lines of news: each on a plate of its own, as solid as the newest (%s), none faded by its place in the list; none over another' % [p[6] for p in feed], len(feed) == 2 and all(p[0] == 'hud' and p[6] >= .99 for p in feed) and not pairs and not out, [feed, pairs, out])
t.js("(() => { HFH.hint = { key: 'house', text: 'A House can halve your training time: R > HOUSES.', t: 30, ic: HUI_IC.crown, col: '#ffd35a' }; return 1; })()")
L = t.js("UILOOK()"); pairs, out = piled(L); P = plates(L)
t.check('...and with a hint set (not written: kept plain): still none over another, none off the screen, and the hint nowhere', not pairs and not out and not any(w[1].startswith('A House can halve') for w in L['words']), [pairs, out])
stack = sorted([p for p in P if p[0] == 'hud' and p[1] == HUD_M and p[2] > L['uh'] / 2 and p[5] == ''], key=lambda p: p[2])
gaps = [b[2] - (a[2] + a[4]) for a, b in zip(stack, stack[1:])]
t.check('the stack at the bottom left (%d pieces: the squads, yourself): one left edge (%d), one width (%d), %d between them, %d off the foot of the screen' % (len(stack), HUD_M, HUD_COLW, HUD_GAP, HUD_M),
        len(stack) >= 2 and all(p[3] == HUD_COLW for p in stack) and all(g == HUD_GAP for g in gaps) and stack[-1][2] + stack[-1][4] == L['uh'] - HUD_M, [[p[1:5] for p in stack], gaps])
t.js(QUIET); t.js("(() => { G.sayCur = { text: 'The fire is low. Bring wood before the night comes down on us.', t: 200 }; return 1; })()")
L = t.js("UILOOK()"); pairs, out = piled(L)
say = [p for p in plates(L) if any(w[1].startswith('The fire is low') and p[1] <= w[2] and w[2] + w[4] <= p[1] + p[3] and p[2] <= w[3] <= p[2] + p[4] for w in L['words'])]
t.check('the fire speaking: its words on a plate, clear of the stack and of everything else', len(say) == 1 and say[0][0] == 'hud' and not pairs and not out, [say, pairs, out])
t.shot('hearth_uilook_desk.png')
t.js(QUIET); t.step(2)

# C. no dock
L = t.js("UILOOK()"); board = [p for p in plates(L) if p[0] == 'wood']
btns = [h for h in L['hits'] if h[0].startswith('btn:dock ')]
t.check('no dock: no board of oak, and no button along the foot', not board and not btns, [board, btns])

# D. under a banner
t.js("(() => { G.banner = { keep: 1, text: 'THE GATE HOLDS', sub: 'nine came by the west road and none went home', deed: '+5 renown', t: 60 }; return 1; })()")
L = t.js("UILOOK()"); under = [w for w in L['words'] if w[0] == 'textO' and (w[1].startswith('nine came') or w[1] == '+5 renown')]
bp = [p for p in L['plates'] if p[5] == 'banner' and p[0] == 'hud']
t.check('a banner with a line and a deed under its scroll: both are written (%d), on a plate, inside it' % len(under),
        t.js("hMsgStage()") == 'banner' and len(under) == 2 and len(bp) == 1 and all(bp[0][1] <= w[2] and w[2] + w[4] <= bp[0][1] + bp[0][3] and bp[0][2] <= w[3] and w[3] + 7 <= bp[0][2] + bp[0][4] for w in under), [t.js("hMsgStage()"), bp, under])
t.js(QUIET); bad, errs = t.bad, t.errs[:]
print('at a desk: errors on the page: %d   checks that failed: %d' % (len(errs), bad))
t.b.close(); t.pw.stop()

# ---------------- F. a narrower desk (1120 x 630, the size the guide's pictures are taken at) ----------------
t = Town(size=(1120, 630)); t.bad += bad; t.errs[:0] = errs
t.step(60); t.grow(); t.js(LOOK); t.js(ALLRES); t.step(30); t.js(QUIET); t.pg.mouse.move(560, 300); t.step(2)
t.js("HS.rest = 1")   # (the longest thing it says: none till tomorrow, home with your stores)
L = t.js("UILOOK()"); pairs, out = piled(L); P = plates(L); t.js("HS.rest = 0")
quiet = [w for w in L['words'] if w[1].startswith('RAIDS: ')]
t.check('1120 across, at rest: no word on raids along the top; no plate over another, none off the screen', not quiet and not pairs and not out, [quiet, pairs, out])
# laying a building out: its line of words along the top stands beside the map, not over it
t.js("hPlaceStart('house', false)"); t.step(2)
L = t.js("UILOOK()"); pairs, out = piled(L); lay = [w for w in L['words'] if w[1].startswith('LAYING OUT')]; turn = [h for h in L['hits'] if h[0] == 'btn:turn']
t.check('laying out a house: no line of words for it; what stands for it lies over nothing else, none off the screen', not lay and not pairs and not out and t.js("!!TOWN.place"), [lay, turn, pairs, out])
t.js("TOWN.place = null"); t.step(2)
# a raid on, its people far out on the road and still; a soldier falls due north, out of view: no mark at the edge for it
r = t.js("""(() => { for (const r of HS.rivals) { r.cd = 0; r.truce = 0; } HS.raid = null; for (const r of HS.rivals) r.out = 0; for (let i = 3; i < 9; i++) delete HU.truce[i]; const R = hRaidStart('probe', 0); if (!R) return null;
  for (const g of R.groups) { g.wait = 0; g.x = hGateX(g.side) + g.side * 300; g.y = 184; g.pi = g.pts.length; } for (let i = 0; i < 40 && R.st !== 'on'; i++) tick();
  for (const u of R.units) { const s = u.x < hMid() ? -1 : 1; u.x = u.px = hMid() + s * (hTownHalf() + 1400); u.brain = () => {}; u.spd = 0; }
  TOWN.report = null; TOWN.repq = []; TOWN.ask = null; G.banner = null; G.bannerQ.length = 0; G.says = []; G.sayCur = null; TOWN.feed.length = 0;
  const c = HU.cmd, a = HS.army.find(a => a.u && hAlive(a.u)); if (!a) return null; a.n = 'Hale'; a.u.name = 'Hale'; a.u.x = a.u.px = c.x; a.u.y = a.u.py = c.y - 900; hFell(a.u, null);
  TOWN.camX = c.x; TOWN.camY = c.y; TOWN.snap = 1; render(1); render(1); return [R.st, !HS.army.includes(a)]; })()""")
L = t.js("UILOOK()"); mb, mid = t.js("[TOWN.midBot | 0, TOWN.midX]")
raid = [p for p in plates(L) if p[0] == 'hud' and any(('LEFT' in w[1] or 'RAID' in w[1]) and p[1] <= w[2] and w[2] + w[4] <= p[1] + p[3] and p[2] <= w[3] <= p[2] + p[4] for w in L['words'])]
lab = [w for w in L['words'] if w[0] == 'drawText' and w[1].upper().startswith('HALE') and w[3] < 80 and abs(w[2] - L['uw'] / 2) < 120]
t.check('a raid on, and Hale dead out of view to the north: no mark at the top edge, no words of it there', r == ['on', True] and not lab, [r, mb, mid, lab, [p[:5] for p in raid]])
t.shot('hearth_uilook_1120.png')
bad, errs = t.bad, t.errs[:]
t.b.close(); t.pw.stop()

# ---------------- E. a phone held sideways ----------------
t = Town(size=(844, 390), phone=True); t.bad += bad; t.errs[:0] = errs
t.step(60); t.grow(); t.js(LOOK); t.js(ALLRES); t.step(30); t.js(QUIET); t.step(2)
L = t.js("UILOOK()"); pairs, out = piled(L); P = plates(L)
chips = [h for h in L['hits'] if h[0].startswith('btn:stock ')]
t.check('phone: at rest, %d plates (the task on parchment, the rest plain), none over another, none under the bar or off the screen' % len(P), len(P) >= 4 and any(p[0] == 'parch' for p in P) and not pairs and not out, [pairs, out, [p[:5] for p in P]])
t.check('phone: every chip of the stores (%d) inside the bar (%d high)' % (len(chips), L['bh']), len(chips) > len(res) and all(h[1] >= 0 and h[1] + h[3] <= L['uw'] + 1 and h[2] + h[4] <= L['bh'] + 1 for h in chips), [L['bh'], chips])
t.js(QUIET); t.js(NEWS)
L = t.js("UILOOK()"); pairs, out = piled(L); feed = [p for p in plates(L) if p[5] == 'feed']
# (under the spells, yourself, the squads and the task there is room for a line of news or for none, clear of the stick: one with no room is not shown)
t.check('phone: with news said (%d of 2 lines have room, each whole on its plate): none over another, none off the screen' % len(feed), not pairs and not out and all(p[0] == 'hud' and p[6] >= .99 for p in feed), [pairs, out, feed])
t.shot('hearth_uilook_phone.png')
t.done()
