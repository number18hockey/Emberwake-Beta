# One town opened after another in one sitting (16-hearth/12-units.js hUnitsBegin and hClocksBegin; 87-morning.js hOvnTick;
# 7-raids.js hRaidLoad). QUIT TO TITLE and CONTINUE, or NEW TOWN, load no new page, and the units' clock (HU.t) and the
# game's own (G.time) begin at nothing with each town. So whatever the page kept of a time in the town before lay in the
# future of the next one, and was waited for as long as that town had been played: a stone could not be thrown, what was
# brought home did not go into the store, a rider's answer did not come, nobody was told that the wood was running out.
# And what was still going on there went on here: a rest until dawn, the light held on a first night, its last lines.
# Checked here, hours into a town, with everything of the kind going: the same town left and opened again; another, new
# one opened after it; the first of them opened once more; and a town saved by a game from before, with such a wait in it.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town, IN_PLAY, ON_TITLE

t = Town()
t.step(60); t.grow(); t.step(60)
t.js("""window.STILL = () => { HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e15; HSITE.ambT = 1e15; for (const u of HU.list) if (u.team !== 0) u.gone = true; };
  window.go = (x, y) => { const u = HU.cmd; u.x = u.px = x; u.y = u.py = y; u.path = null; u.mx = null; u.st = 'idle'; u.dash = null; u.hp = u.maxhp; TOWN.snap = 1; };
  window.TOFIRE = () => go(hMid(), HPLAN.fire + 30); STILL(); 0""")

# (hours into the town, by both of its clocks; then everything that is kept by them or goes on by itself, done as it is
# done in play where that is a word, and set down as the game sets it down where it would take a night or a fight. Last of
# all the town is left, from a rest by the fire)
SET = """(() => { const S = HS, u = HU.cmd, r = S.rivals[0], out = {}; STILL(); HU.t += 432000; G.time += 432000; TOFIRE(); for (const q of HRES) { S.stock[q] = 200; S.pack[q] = 0; } G.clock = .3; updateSun(); for (let i = 0; i < 20; i++) tick(); STILL();
  r.out = r.truce = r.grudge = r.termsT = 0; r.owe = null; delete HU.truce[3]; out.sent = hTermsSend(0); out.left = r.termsT - HU.t;
  S.pack.wood = 4; for (let i = 0; i < 100 && S.pack.wood; i++) tick(); out.bank = HU.t - HWD.bankT; u.st = 'idle'; out.stone = hThrowStone(); out.cd = hStoneCd(); u.st = 'idle'; u.hp = u.maxhp; S.gear.salve = 1; hUseSalve();
  G.clock = .85; updateSun(); for (let i = 0; i < 5; i++) tick(); const t0 = HU.t, g0 = G.time;
  HWD.weakT = HWD.putT = HWD.abuf = HWD.rbuf = t0; HRUI.leave = g0; HMSG.dockT = g0; HWORN.gapT = t0; HARMY.guardT = t0; HARMY.foeT = t0 + 150; HARMY.hintT = t0 + 90; HARMY.rally = 1400; HARMY.t = 9e4; HMUD.stepT = t0 + 17; HSWAY.tripT = t0 + 900; HDEN.hintT = t0;
  HEC.said = { wood: t0, food: t0, fire: t0 }; HEC.saidW = { wood: 'x', food: 'x' }; HEC.eveDay = 1; HEC.fullT = t0; HEC.away = { t: t0, got: { FARM: { food: 9 } } }; HWORK.told = { b1: 1, b2: 1, b3: 1 }; HFEEL.noBreath = HFEEL.packFull = g0;
  HFH.n1 = [u]; HFH.hint = { key: 'old', text: 'A HINT OF THE TOWN BEFORE', t: 0, ic: null, col: '#fff' }; HJOB.follow = { n: S.folk[0].n, ux: u.x, uy: u.y }; HGAME.fox = u; HGAME.trod.add(5); HGAME.gone.set(5, 1e9); HGAME.tramp = { x: 1e9 };
  hToast('A TOAST OF THE TOWN BEFORE', 'its words', '#fff'); G.bannerQ.push({ text: 'A BANNER OF THE TOWN BEFORE', sub: '', t: 0 }); out.told = [HUI.toasts.length, G.bannerQ.length]; out.ovn = [HOVN.on, HOVN.w === WORLD.id]; HOVN.card = [['Overnight: +45 wood', '#fff']];
  HGL.out.unshift(['wood', 5, 'building the mill', TOWN.t + 1e6]); HKIN.roarT = t0 + 900; HWORN.cur = { id: 'says', who: S.folk[0], x: u.x, y: u.y, h: 26, d: 0, words: 'WORDS OF THE TOWN BEFORE' }; HWORN.a = 1; HCONQ.tal = { 0: { t: t0, army: [] } }; HCONQ.raise = [{ x: u.x, y: u.y, t: 0, s: 0 }]; HCONQ.surge = 100; (G.saidAt || (G.saidAt = new Map())).set('A LINE', g0 | 0);
  HYARD.f = { 77: { u, a: S.army[0], seen: t0, k: 'yard' } }; out.rest = hRestStart(); out.id = WORLD.id; return out; })()"""
LEAVE = "(() => { G.dirty = true; saveWorld(true); quitToTitle(); return 1; })()"
# (what is left of it: read before a tick has gone by, then after one)
LEFT = """(() => { const r = HS.rivals[0], T = HTERMS(), o = { id: WORLD.id, clocks: [HU.t, G.time], terms: r.termsT > 0 ? r.termsT - HU.t : 0, most: Math.round(T.answer * HDAY) };
  const words = () => { const W = [], a = drawText, b = textS, c = textC; drawText = function (x, s) { W.push(String(s)); return a.apply(this, arguments); }; textS = function (x, s) { W.push(String(s)); return b.apply(this, arguments); }; textC = function (x, s) { W.push(String(s)); return c.apply(this, arguments); }; try { for (let i = 0; i < 3; i++) render(1); } finally { drawText = a; textS = b; textC = c; } return W; };
  o.going = { rest: HREST.on, n1: (HFH.n1 || []).some(q => !HU.list.includes(q)) ? 1 : 0, hint: HFH.hint ? HFH.hint.text : 0, follow: HJOB.follow ? 1 : 0, leave: HRUI.leave, away: HEC.away ? 1 : 0, fox: HGAME.fox && !HU.list.includes(HGAME.fox) ? 1 : 0, rally: HARMY.rally };
  o.kept = { trod: HGAME.trod.size, gone: HGAME.gone.size, tramp: Object.keys(HGAME.tramp).length, yard: Object.keys(HYARD.f).length, told: Object.keys(HWORK.told).length, spent: HGL.out.length, siege: Object.keys(HCONQ.tal).length + HCONQ.raise.length + HCONQ.surge, lines: G.saidAt ? +G.saidAt.has('A LINE') : 0, over: HWORN.cur ? 1 : 0, warn: [HEC.said, HEC.saidW, HEC.eveDay, HEC.fullT].filter(q => q !== null && q !== undefined).length };
  o.ahead = Object.entries({ stone: HSTONE.t, deny: HSTONE.deny, bank: HWD.bankT, put: HWD.putT, salve: HWD.salveT || 0, weak: HWD.weakT || 0, spent: HWD.spent, blow: HWD.abuf, roll: HWD.rbuf, guard: HARMY.guardT, foe: HARMY.foeT, wheel: HARMY.hintT, worn: HWORN.gapT, mud: HMUD.stepT, trip: HSWAY.tripT, den: HDEN.hintT, roar: HKIN.roarT }).filter(q => q[1] > HU.t + 30).map(q => q[0]).concat(Object.entries({ dock: HMSG.dockT, breath: HFEEL.noBreath, pack: HFEEL.packFull }).filter(q => q[1] > G.time + 30).map(q => q[0]));
  o.army = HARMY.t; const W = words(); o.says = W.filter(s => /THE TOWN BEFORE|SURE\\?|point at the foe|RESTING|Overnight/i.test(s)); o.queue = HUI.toasts.map(q => q.title).concat(G.bannerQ.map(q => q.text)).filter(s => /BEFORE/.test(s)); G.clock = .3; updateSun(); STILL(); for (let i = 0; i < 30; i++) tick(); STILL(); o.ovn = [HOVN.on, HOVN.card]; o.rest = HREST.on; return o; })()"""
# (and what can be done there from its first minute: the stone, a load to the fire, the salve, the word that the wood runs out)
DO = """(() => { const S = HS, u = HU.cmd, o = {}; STILL(); G.clock = .3; updateSun(); if (!S.fire) S.fire = 1; S.fuel = 1; TOFIRE(); for (const q of HRES) S.pack[q] = 0; for (let i = 0; i < 30; i++) tick(); TOFIRE(); o.stone = [hStoneCd(), hThrowStone()]; u.st = 'idle';
  TOFIRE(); S.stock.wood = 5; S.pack.wood = 5; const n0 = HU.t; for (let i = 0; i < 240 && S.pack.wood; i++) tick(); o.bank = [S.pack.wood, HU.t - n0]; u.hp = 20; S.gear.salve = 1; hUseSalve(); o.salve = [u.hp > 20, S.gear.salve]; u.hp = u.maxhp;
  S.stock.wood = 1; S.stock.food = 0; const said0 = TOWN.log.length, f0 = hRunsOut; hRunsOut = res => res === 'wood' ? { d: .2, eats: 'the fire eats it', fix: 'more hands at the woodcutters' } : null; try { for (let i = 0; i < 700; i++) { S.fuel = 1; S.stock.wood = 1; tick(); } } finally { hRunsOut = f0; } o.wood = [!!(HEC.said && HEC.said.wood), TOWN.log.filter(L => /the fire eats it/.test(L.text || L.s || L.t || JSON.stringify(L))).length]; for (const q of HRES) S.stock[q] = 200; return o; })()"""


def opened(name, first=None):
    """A town has just been opened after one that had been played for hours: nothing of that one is in it."""
    o = t.js(LEFT)
    print('   ', name, json.dumps(o), flush=True)
    t.check('%s: both clocks begin at nothing' % name, o['clocks'][0] < 60 and o['clocks'][1] < 60 and o['army'] < 60, [o['clocks'], o['army']])
    t.check('%s: nothing of the town before lies ahead of them' % name, o['ahead'] == [], o['ahead'])
    t.check('%s: nothing that was going on there goes on: no rest, no pack at the light, nobody followed, no LEAVE half pressed' % name, not any(o['going'].values()) and not o['rest'], [o['going'], o['rest']])
    t.check('%s: nor anything that was only of that town: its trodden fields, its yard, what its store had been said to want' % name, not any(o['kept'].values()), o['kept'])
    t.check('%s: and none of its last words are on the screen, or waiting to be' % name, o['says'] == [] and o['queue'] == [], [o['says'], o['queue']])
    if first is None:
        t.check('%s: no rider is on the road, and the morning has no count of a night elsewhere' % name, o['terms'] == 0 and o['ovn'] == [0, None], [o['terms'], o['ovn']])
    else:
        t.check('%s: its rider is still on the road, and the answer is as far off as it was' % name, 0 < o['terms'] <= o['most'] and abs(o['terms'] - first) < 60, [o['terms'], first, o['most']])
    return o


def can(name):
    o = t.js(DO)
    print('   ', name, json.dumps(o), flush=True)
    t.check('%s: a stone flies at the first asking, a load goes into the store at the fire, a salve heals' % name, o['stone'] == [0, True] and o['bank'][0] == 0 and o['bank'][1] <= 100 and o['salve'] == [True, 0], o)
    t.check('%s: and the town is told when its wood runs out' % name, o['wood'][0] and o['wood'][1] >= 1, o['wood'])


def leave():
    t.js(LEAVE); t.pg.wait_for_function("G.state === 'title'", timeout=30000)


# ---------------- the same town, left from a rest by the fire and opened again ----------------
a = t.js(SET)
print('    in the town, hours on:', json.dumps(a), flush=True)
t.check('(hours into a town: a rider on the road, a stone just thrown, a load brought home, a rest begun, words waiting to be said)', a['sent'] and 0 < a['left'] <= 36000 and a['bank'] <= 1 and a['stone'] and a['cd'] > 0 and min(a['told']) >= 1 and a['ovn'] == [1, True] and a['rest'], a)
leave(); t.wait_play()
o = opened('the same town again', a['left'])
t.check('(it is the same town)', o['id'] == a['id'], [o['id'], a['id']])
can('the same town again')

# ---------------- another town, a new one ----------------
b = t.js(SET)
leave(); t.press('NEW TOWN'); t.pg.wait_for_function("G.state === 'create'", timeout=20000); t.press('UNLIMITED'); t.press('FORGE WORLD'); t.pg.wait_for_function(IN_PLAY, timeout=60000)
t.js("G.manual = true; HCRAFTS.all = true; 0"); t.settings(t.pg)
o = opened('a new town after it')
t.check('(it is another town, on its first day)', o['id'] != a['id'] and t.js("hTownDay()") == 1, [o['id'], a['id'], t.js("hTownDay()")])
can('a new town after it')

# ---------------- and the first once more, out of the towns kept ----------------
t.js("(() => { HU.t += 432000; G.time += 432000; HSTONE.t = HU.t; HWD.bankT = HU.t; HREST.on = 1; return 1; })()")
leave()
t.pg.evaluate("id => { G.manual = false; hearthOpen(SAVE.list.find(m => m.id === id)); return 1; }", a['id']); t.pg.wait_for_function(IN_PLAY, timeout=60000)
t.js("G.manual = true; HCRAFTS.all = true; 0"); t.settings(t.pg)
o = opened('the first town once more', b['left'])
t.check('(it is the first town)', o['id'] == a['id'], [o['id'], a['id']])

# ---------------- a town saved by a game from before: its wait was written down hours too long ----------------
o = t.js("""(() => { const d = JSON.parse(JSON.stringify(hearthSave())); d.rivals[0].termsT = 432000; d.rivals[0].truce = 0; hearthLoad(d); hearthBegin(false); const r = HS.rivals[0]; return [r.termsT - HU.t, Math.round(HTERMS().answer * HDAY)]; })()""")
t.check('a town saved with an answer hours too far off has it within the day again', 0 < o[0] <= o[1], o)
t.done()
