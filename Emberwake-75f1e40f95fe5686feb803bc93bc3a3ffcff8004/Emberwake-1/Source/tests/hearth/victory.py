# Victory that lands (brief 4.8: game/16-hearth/68-messages.js, the one queue for what is said over the world;
# 53-conquest.js, the card of WHAT THIS OPENED and the way to the forge; 41-castles.js, your banner raised; 45-tiers.js,
# the trophy; 8-panels.js, the card's pictures and buttons; their numbers in BALANCE_CONFIG.msg, .conquest.ore and
# .econ.cart), on one country (seed 50, as castles.py and siege.py have it: its outlaws' fort).
# Checked here, every frame drawn, by clicks and keys where a person would click or press: an outlaws' fort taken by
# the warden's own blows; then the banner (its name, quiet: about 2 s), then the card of the siege won (it stands until
# it is closed: closed by its x), then the trophy, and never two of them at once. Your banner raised by its fire with E
# held about 1.5 s (a tap does not), THE FORT IS YOURS, then the card of WHAT THIS OPENED, a picture to each line and
# each line so: the iron arms the forge can make now, with GO TO THE FORGE (a click on it opens the forge on its ARMS
# face, the iron sword on it), its waystone, the cart each morning and what was in its forge (the numbers as the store
# and the carts have them); the region brightening about it; the armoury and the strongroom still there to break open.
# And the rest of the queue: a raid's banner and card together come one after the other, and a question that comes
# while a card is up goes over it, and the card comes back once it is answered.
import os, sys, re, json
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(HERE), 'helpers'))
from hearth import Town, WALK

MAKE = re.search(r'MAKE = """(.*?)"""', open(os.path.join(HERE, 'castles.py')).read(), re.S).group(1)
BOT = open(os.path.join(os.path.dirname(HERE), 'helpers', 'fightbot.js')).read()
SBOT = open(os.path.join(os.path.dirname(HERE), 'helpers', 'siegebot.js')).read()
LOT = "((k, kind, lv) => { HS.lots[k] = { k: kind, lv, up: 0, b: 0, seed: 5, acc: 0 }; delete HS.ruins[k]; hDirty(); hAssign(); return 1; })"
# what is drawn over the world in each frame: the banner, a card, a question, a toast (only one of them should be).
# FRAMES(n): n frames, each a tick of the game and a picture drawn; what was over the world in each, run together
OVL = """(() => { window.OVL = { set: null };
  const wrap = (name, pre, post) => { const real = window[name]; window[name] = function () { const p = pre ? pre() : null, r = real.apply(this, arguments), k = post(r, p); if (OVL.set && k) OVL.set.add(k); return r; }; };
  wrap('hBigWords', () => G.banner ? G.banner.text : '?', (r, p) => 'banner: ' + p);
  wrap('hReportDraw', () => TOWN.report ? TOWN.report.title : '?', (r, p) => r ? 'card: ' + p : null);
  wrap('hToastDraw', () => HUI.toasts.length ? HUI.toasts[0].title : '?', (r, p) => r ? 'toast: ' + p : null);
  wrap('hAskDraw', () => TOWN.ask && hMsgStage() === 'ask' ? TOWN.ask.title : null, (r, p) => p ? 'question: ' + p : null);
  window.FRAMES = n => { const seq = []; let most = 0, both = null; for (let i = 0; i < n; i++) { tick(); OVL.set = new Set(); render(1); const a = [...OVL.set].sort(); OVL.set = null; if (a.length > most) { most = a.length; if (a.length > 1) both = a; }
    const k = a.join(' + ') || '-'; if (seq.length && seq[seq.length - 1][0] === k) seq[seq.length - 1][1]++; else seq.push([k, 1]); } return { seq, most, both }; };
  return 1; })()"""
# a second of frames drawn with the clock still: the view eases onto the warden frame by frame, as on a screen
SETTLE = "(() => { for (let i = 0; i < 60; i++) render(1); return 1; })()"

t = Town()
t.grow(); t.step(200)
t.js("HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; HS.witch.told.bolt = 1; HS.told.leash = 1; G.dn = .7; 0")   # (no raid, no roaming band: their own tests)


def tag(name):
    at = [q for q in t.tags() if q[0] == 'btn:' + name]
    return at[-1] if at else None


def press(name):
    """A real click on the button of that name; says whether there was one."""
    t.look(); q = tag(name)
    if q:
        t.click(q[1], q[2]); t.look()
    return bool(q)


def reach(x, y, want):
    """Walk up to a thing in the yard (round what stands in the way: from below it, then from either side); what E would do there."""
    lab = None
    for dx, dy in ((0, 6), (-14, 6), (14, 6), (0, -8), (-14, -6), (14, -6)):
        t.pg.evaluate(WALK, [x + dx, y + dy, 600]); t.step(4)
        lab = t.js("hNearScan(), HWD.near && HWD.near.label")
        if lab == want:
            break
    return lab


def shown(seq):
    """What was over the world, in turn, the empty frames left out: [[what, frames], ...]."""
    out = []
    for k, n in seq:
        if k == '-':
            continue
        if out and out[-1][0] == k:
            out[-1][1] += n
        else:
            out.append([k, n])
    return out


C = t.js("BALANCE_CONFIG")
MSG, ORE, CART = C['msg'], C['conquest']['ore'], C['econ']['cart']
t.check('the config has the queue\'s numbers (a banner stands bannerMin before a card behind it; a card that stays is held at stay) and the bigger spoils',
        MSG['bannerMin'] == 120 and MSG['stay'] > 0 and ORE[2] == {'iron': 30} and CART['base'] == 6 and CART['per'] == 4, [MSG['bannerMin'], MSG['stay'], ORE, CART])

# ---------------- the town and the fort ----------------
# (a bloomery in the town, the warden a day-5 one: a copper sword, leather, a shield; nothing taken yet)
t.js(LOT + "('-1s', 'forge', 1)")
t.js("HS.conq = hConqBlank(); HCONQ.regs = null; Object.assign(HS.gear, { w: 1, e: 1, a: 1, sh: 1, salve: 5, pots: 0, lad: 0 }); HS.arms.w = 0; HWD.gkey = ''; hCmdGear(); 0")
pick = t.js(MAKE + '(50)'); t.step(4)
FID = pick.get('fort')
t.check('the country has an outlaws\' fort (seed 50)', FID is not None, pick)
t.js(BOT); t.js(SBOT); t.js(OVL)
GEO = t.js("(id => { const K = HC.castles[id], s = HC.sites[id]; return { gx: K.gate.x, yS: K.yS, fire: K.fire, reg: s.reg, name: hSiteName(s), loot: K.loot.map(p => [p.role, Math.round(p.x), Math.round(p.y)]) }; })(%d)" % FID)
print('fort', FID, json.dumps(GEO), flush=True)
# (its garrison down to its last man by an earlier fight, its gate broken, its tents burnt: what is left is the warden's to finish)
r = t.js("""(id => { const s = HC.sites[id], K = HC.castles[id], L = hLandOf(s), c = HU.cmd; if (HSITE.live[id]) hSiteDespawn(s);
  const comp = hSiteComp(s), roles = hCastleRoles(K, comp), one = roles.findIndex((r, i) => r === 'yard' && comp[i] !== 'captain'), n = comp.length;
  L.m = (n >= 31 ? 0x7fffffff : (1 << n) - 1) & ~(1 << one); L.n = -1; L.c = 0; L.own = 0; L.g = 0; L.bf = 1; delete L.gd; delete L.ch;
  for (const a of HS.army) if (a.u) a.u.gone = true; HS.army = []; c.hp = c.maxhp; c.x = c.px = K.gate.x; c.y = c.py = K.yS + 200; TOWN.snap = 1; TOWN.report = null; TOWN.repq = []; HUI.toasts.length = 0; G.banner = null;
  return [comp[one], n]; })(%d)""" % FID)
# (and the road is kept quiet from here on, as raids and roaming bands are above: 49-wayside.js. In this country an
# ambush lies on the road 170 px below the fort's gate, 48 px from where the warden is put down to walk in, and it
# sprang at once. Its men, sent off as the fight begins (below), are gone but not beaten, which leaves it lying ready
# again; and the fight with the last man comes within 105 px of it, inside the 120 it springs at. Where the road looked
# again just then, it sprang beside the warden, and once the fort was taken its men beat the warden down while the
# banner and the card were watched: a few runs in 50, and 18 checks failed)
t.js("window.hWayTick = () => {}; 0")
t.pg.evaluate(WALK, [GEO['gx'], GEO['yS'] + 60, 900])
t.step(30)
r = t.js("(id => { const V = HSITE.live[id]; return V ? V.units.filter(hAlive).map(u => u.kit) : null; })(%d)" % FID)
t.check('the fort is about, its last man in it', r is not None and len(r) == 1, r)

# ---------------- taken: the banner, the card, the trophy, one at a time ----------------
stock0 = t.js("HS.stock.iron | 0")
# (the careful warden of fightbot.js at him, its own blows: a person's keys and mouse; out of harm's way meanwhile, and
# no band met on the road just now: 49-wayside.js. Whatever else would be said over the world meanwhile is let go, so
# that what follows is the taking's alone; but a word kept from before waits behind it, to see the trophy go first)
q = t.js("""(id => { const s = HC.sites[id], L = hLandOf(s), c = HU.cmd, V = HSITE.live[id]; let n = 0, lx = c.x, ly = c.y, dodge = 0, dk = '';
  for (const k in HWAY.live) for (const u of HWAY.live[k].units) u.gone = true; HUI.toasts.length = 0; hToast('A WORD KEPT', 'waiting its turn from before', HUI.gold, null, { keep: 1 });
  while (n < 4800 && !L.c) { c.inv = 1e9; HWAY.beat = HU.t; G.bannerQ.length = 0; G.banner = null; SB.fight(o => V.units.includes(o)); if (dodge > 0) { dodge--; keys[dk] = true; } tick(); n++;
    if (n %% 30 === 0) { if (!dodge && Math.hypot(c.x - lx, c.y - ly) < 3) { dk = ['KeyW', 'KeyA', 'KeyS', 'KeyD'][(n / 30) %% 4]; dodge = 24; } lx = c.x; ly = c.y; } }   // (stuck on a wall: a step aside)
  mouse.lp = false; keys.KeyW = keys.KeyA = keys.KeyS = keys.KeyD = false; c.inv = 0; return { taken: !!L.c, n }; })(%d)""" % FID)
t.check('the warden puts down the last of them with its own blows: the fort is taken', q.get('taken'), q)
a = t.js("FRAMES(%d)" % (MSG['bannerMin'] * 6))
sa = shown(a['seq'])
print('taken, frame by frame:', json.dumps(sa), flush=True)
quiet = GEO['name'].upper() + ' IS QUIET'
t.check('never two at once: in every frame no more than one of the banner, a card, a question and a toast is drawn', a['most'] <= 1, a['both'])
t.check('first the banner (%s), standing about 2 s before the card behind it' % quiet, len(sa) >= 2 and sa[0][0] == 'banner: ' + quiet and MSG['bannerMin'] <= sa[0][1] <= MSG['bannerMin'] * 2.5, sa)
t.check('then the card of the siege won, and nothing else', len(sa) == 2 and sa[1][0] == 'card: A SIEGE WON', sa)
b = t.js("FRAMES(1500)")
sb = shown(b['seq'])
t.check('the card stands until it is closed (25 s more and it is still up), the trophy waiting behind it', sb == [['card: A SIEGE WON', 1500]] and b['most'] <= 1, sb)
t.shot('victory_siege_won.png')
t.check('a click on its x closes it', press('close card') and t.js("!TOWN.report || TOWN.report.title !== 'A SIEGE WON'"), t.js("TOWN.report && TOWN.report.title"))
c3 = t.js("FRAMES(%d)" % (MSG['toast'] * 2 + 60))
sc = shown(c3['seq'])
print('after the card:', json.dumps(sc), flush=True)
t.check('then the trophy (A TROPHY: A CHIEF\'S WAR-AXE), on its own, ahead of the word that was waiting from before', c3['most'] <= 1 and len(sc) >= 2 and sc[0][0] == "toast: A TROPHY: A CHIEF'S WAR-AXE" and sc[1][0] == 'toast: A WORD KEPT', sc)

# ---------------- your banner raised: THE FORT IS YOURS, then the card of WHAT THIS OPENED ----------------
fx, fy = GEO['fire']
t.pg.evaluate(WALK, [fx + 8, fy + 14, 900]); t.step(4)
lab = t.js("hNearScan(), HWD.near && HWD.near.label")
t.check('by its fire, inside its walls: E held raises the banner of Hearthhold on its wall', lab == 'raise the banner of Hearthhold on its wall', lab)
B0 = t.js("""(id => { const s = HC.sites[id], st = HC.way && HC.way.stones ? HC.way.stones.find(w => w.reg === s.reg) : null; window.__cart0 = hCartSum(); window.__iron0 = HS.stock.iron | 0;
  return { arms: hForgeArms(), stone: !!st, lit: !!(st && HS.way.lit[s.reg]), reg: hConqReg(s.reg), nk: +HCONQ.nk.toFixed(2), reg_name: HC.regs[s.reg].name }; })(%d)""" % FID)
t.pg.keyboard.down('e'); t.step(30); t.pg.keyboard.up('e'); t.step(4)
t.check('a tap of E (half a second) does not raise it', not t.js("hLandOf(HC.sites[%d]).own" % FID), B0)
t.pg.keyboard.down('e')
a = t.js("FRAMES(110)")
t.pg.keyboard.up('e')
b = t.js("FRAMES(%d)" % (MSG['bannerMin'] * 5))
s1 = shown(a['seq'] + b['seq'])
print('raised, frame by frame:', json.dumps(s1), flush=True)
t.check('E held about 1.5 s raises it: the fort is yours', t.js("!!hLandOf(HC.sites[%d]).own" % FID), s1)
t.check('never two at once, the banner raised as the one before it', max(a['most'], b['most']) <= 1, [a['both'], b['both']])
t.check('first the banner, THE FORT IS YOURS, about 2 s', len(s1) >= 2 and s1[0][0] == 'banner: THE FORT IS YOURS' and MSG['bannerMin'] <= s1[0][1] <= MSG['bannerMin'] * 2.5, s1)
t.check('then the card of WHAT THIS OPENED, and nothing else', len(s1) == 2 and s1[1][0] == 'card: WHAT THIS OPENED', s1)
O = t.js("""(id => { const Rp = TOWN.report || { lines: [] }, d = {}, c1 = hCartSum(); for (const r in c1) d[r] = c1[r] - (__cart0[r] | 0);
  return { lines: Rp.lines.map(l => [l[0], !!l[2], l[3] ? [l[3].lab, l[3].tag] : null]), arms: hForgeArms(), cart: hGoods(d), iron: (HS.stock.iron | 0) - __iron0, reg: hConqReg(HC.sites[id].reg), stay: !!Rp.stay }; })(%d)""" % FID)
print('what this opened:', json.dumps(O), flush=True)
L = [l[0] for l in O['lines']]
t.check('a picture to each of its lines', O['lines'] and all(l[1] for l in O['lines']), O['lines'])
forge = [l for l in O['lines'] if l[0].startswith('IRON SWORD')]
t.check('the forge works iron now (it could not): IRON SWORD (and MAIL) can be forged now, with a button: GO TO THE FORGE', O['arms'] == B0['arms'] + 1 and forge and forge[0][0] == 'IRON SWORD and MAIL can be forged now' and forge[0][2] == ['GO TO THE FORGE', 'btn:go to the forge'], [O['arms'], B0['arms'], forge])
t.check('its waystone, lit for you: travel there from any waystone', (not B0['stone']) or B0['lit'] or ('THE ' + B0['reg_name'].upper() + ' WAYSTONE: travel there from any waystone') in L, [B0, L])
t.check('the cart each morning, as tomorrow\'s carts have it: +%s a day' % O['cart'], O['cart'] and ('A cart each morning: +' + O['cart'].replace(', ', ', +') + ' a day') in L, [O['cart'], L])
t.check('what was in its forge, as the store has it: %d iron (it was 12)' % ORE[2]['iron'], O['iron'] == ORE[2]['iron'] and ('Out of its forge, to your store: %d iron' % ORE[2]['iron']) in L, [O['iron'], L])
t.check('the dark pulls back from its region (said, and so)', O['reg'] and not B0['reg'] and any(l.startswith('The dark pulls back from ' + B0['reg_name']) for l in L), [B0['reg'], O['reg']])
t.check('it stands until it is closed', O['stay'] and shown(t.js("FRAMES(1500)")['seq']) == [['card: WHAT THIS OPENED', 1500]])
nk = t.js("+HCONQ.nk.toFixed(2)")
t.check('the region brightens about it: the night lighter there (%s to %s)' % (B0['nk'], nk), nk < B0['nk'] - .15 and nk >= C['conquest']['night'] - .01, [B0['nk'], nk])
t.shot('victory_opened.png')
t.check('a click on GO TO THE FORGE: the card is put away, and the forge\'s card is up on its ARMS face, the iron sword on it',
        press('go to the forge') and not t.js("TOWN.report") and t.js("[TOWN.sel, HCARD.ftab]") == ['-1s', 1] and tag('make IRON SWORD') is not None, [t.js("[TOWN.sel, HCARD.ftab, !!TOWN.report]"), [q[0] for q in t.tags() if q[0].startswith('btn:make')]])
t.shot('victory_forge.png')
if t.js("!!TOWN.sel"):
    t.key('Escape'); t.step(2)
# (the rift the taking calls up, 62-endgame.js: it tears open only once the card is closed, and comes on its own)
r = t.js("FRAMES(400)")
t.check('the shadow rift the taking called up waited for the card to be closed, and comes after it on its own', all('RIFT' not in k for k, n in s1) and [k for k, n in shown(r['seq'])] == ['banner: A SHADOW RIFT TEARS OPEN'] and r['most'] <= 1, [s1, shown(r['seq'])])

# ---------------- kept: the armoury and the strongroom, still to break open ----------------
arm = [p for p in GEO['loot'] if p[0] == 'armory'][0]
lab = reach(arm[1], arm[2], 'break open the armoury')
t.check('its armoury is still there to break open', lab == 'break open the armoury', lab)
t.pg.keyboard.down('e'); t.step(80); t.pg.keyboard.up('e'); t.step(4)
t.check('E held: broken open', t.js("(id => { const s = HC.sites[id], K = HC.castles[id]; return hCastleOpened(hLandOf(s), K.loot.find(p => p.role === 'armory')); })(%d)" % FID))
kp = [p for p in GEO['loot'] if p[0] == 'keep'][0]
lab = reach(kp[1], kp[2], 'break open the strongroom')
t.check('and its strongroom', lab == 'break open the strongroom', lab)

# ---------------- the rest of the queue ----------------
# (a raid's end, as 7-raids.js tells it: a banner and a card at the one moment)
t.js("G.banner = { text: 'THE RAID IS BROKEN', sub: 'they ran for home', t: 0 }; hReport('THE RAID', '#ffd35a', [['They broke and ran.', HUI.text]]); 0")
r = t.js("FRAMES(1700)")
s2 = shown(r['seq'])
print('a raid ended:', json.dumps(s2), flush=True)
t.check('a raid\'s banner and card, together: never two at once, the banner first, then the card, gone in its own time', r['most'] <= 1 and [q[0] for q in s2] == ['banner: THE RAID IS BROKEN', 'card: THE RAID'] and s2[0][1] >= MSG['bannerMin'] and s2[1][1] < 1600, s2)
# (a question coming while a card is up: it goes over the card, and the card comes back once it is answered)
t.js("hTell('A CARD THAT STAYS', '#ffd35a', [['It waits to be closed.', HUI.text]], 0, { stay: 1 }); 0")
r = t.js("FRAMES(60)")
t.js("window.__ans = 0; hAsk('A RIDER AT THE GATE', '#ffd35a', ['He asks the way to the fort.'], [['SHOW HIM', () => { window.__ans = 1; }]]); 0")
q = t.js("FRAMES(60)")
t.check('a question while a card is up: only the question is drawn', [k for k, n in shown(r['seq'])] == ['card: A CARD THAT STAYS'] and shown(q['seq']) == [['question: A RIDER AT THE GATE', 60]] and q['most'] <= 1, [shown(r['seq']), shown(q['seq'])])
t.check('answered by a click', press('SHOW HIM') and t.js("window.__ans === 1 && !TOWN.ask"))
r = t.js("FRAMES(90)")
t.check('and the card comes back', [k for k, n in shown(r['seq'])] == ['card: A CARD THAT STAYS'] and r['most'] <= 1, shown(r['seq']))
press('close card')
t.done()
