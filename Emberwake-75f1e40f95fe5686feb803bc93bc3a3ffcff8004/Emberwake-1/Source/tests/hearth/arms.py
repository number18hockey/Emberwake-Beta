# The edge on the warden's blade, and the weight of all they have on them (16-hearth/96-arms.js; BALANCE_CONFIG.arms).
# Neither is ever said or shown in the game: the manual tells of both. Checked here:
#   edge    each blow of a blade that lands does a little less than the last, down to the least of it and no further; a
#           blow that finds nobody costs nothing; a harder metal keeps its edge longer; a gate takes more off it than a
#           foe; a club has none to lose. Nobody says so, and nothing on the screen is different for it
#   whet    E held at a forge's door whets it, a stroke of the stone at a time; let go early it is as it was; a short
#           press opens the forge's card as ever; with a club in hand there is only the card; new from the forge a blade
#           is sharp; the edge is kept in the save, and a save from before edges has a sharp one
#   weight  every kind of thing in the pack slows the warden, and so do arms, armour and a shield, the more the slower, down
#           to a least; what a mule at heel carries does not; a club and an empty pack are not felt at all; and it is so on
#           the ground, walking and running
#   python3 tests/hearth/arms.py [part ...]
import json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'helpers'))
from hearth import Town
want = set(sys.argv[1:]) or {'edge', 'whet', 'weight'}

t = Town(); t.grow(); t.step(60)
t.js("HS.nextRaid = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; HS.come = 1e12; HU.cmd.inv = 1e9")
B = t.js("BALANCE_CONFIG.arms")
# a piece of open ground a little way from the town, r px about it clear
OPEN = """(r => { for (let k = 0; k < 2500; k++) { const a = k * 2.4, d = 40 + k * .5, x = hMid() + cos(a) * d * 1.8, y = 184 + sin(a) * d; let ok = 1; for (let i = -r; i <= r && ok; i += 7) for (let j = -r * .6; j <= r * .6 && ok; j += 7) if (hFree(x + i, y + j, 5, 0)) ok = 0; if (ok) return [Math.round(x), Math.round(y)]; } return null; })"""
AT = t.js(OPEN + '(56)'); print('    open ground:', AT, flush=True)
# INHAND(w, e): this blade in hand, this sharp. FOE(dx): one who only stands there, facing the warden, and cannot be killed.
# BLOW(n): so many plain blows at them, one after another: the harm the blade deals with each (before where it lands and
# whom it lands on have their say). SEEN(): every word drawn on a frame
t.js("""(([x0, y0]) => { const u = HU.cmd;
  window.PUT = () => { u.x = u.px = x0; u.y = u.py = y0; u.st = 'idle'; u.cd = 0; u.dash = null; u.guard = 0; u.stam = 100; TOWN.snap = 1; };
  window.INHAND = (w, e) => { HS.gear.w = w; HS.gear.e = e; HWD.gkey = ''; hCmdGear(); };
  window.FOE = dx => { if (window.__f) __f.gone = true; PUT(); const f = window.__f = hRaider('brute', x0 + dx, y0, 3, 0, 1, 0, {}); Object.assign(f, { spd: 0, arm: 0, sh: 0, dodge: 0, mass: 1e6, hp: 1e7, maxhp: 1e7, inv: 0, ang: Math.PI, guard: 0 }); f.brain = () => { f.ang = Math.PI; }; HU.truce = {}; for (let i = 0; i < 3; i++) tick(); return f; };
  window.BLOW = n => { const f = window.__f, out = []; for (let i = 0; i < n; i++) { PUT(); u.hitMul = 1; u.cleave = 1; u.fast = 1; u.rch = 0; f.st = 'idle'; f.kx = f.ky = 0; f.hp = 1e7; __dealt.length = 0; hAttack(u, 0, f); for (let k = 0; k < 80 && u.st !== 'idle'; k++) tick(); out.push(__dealt.length === 1 && f.hp < 1e7 ? Math.round(__dealt[0] * 1e6) / 1e6 : -1); } return out; };
  window.__dealt = []; const h0 = hHit; hHit = function (a, v, dmg) { if (a === HU.cmd && v === window.__f) __dealt.push(dmg); return h0.apply(this, arguments); };
  window.SEEN = () => { const got = [], d = drawText, s = textS; drawText = function (c, q) { got.push(String(q)); return d.apply(this, arguments); }; textS = function (c, q) { got.push(String(q)); return s.apply(this, arguments); }; try { render(1); got.length = 0; render(1); } finally { drawText = d; textS = s; } return got; };
  window.__sfx = []; const f0 = sfx; sfx = function (n) { __sfx.push(n); return f0.apply(this, arguments); }; return 1; })(""" + json.dumps(AT) + ')')

if 'edge' in want:
    # (a blade that is blunt after sixty blows, to come to the end of it soon)
    B['edge']['blows'][1] = n = 60; t.js("BALANCE_CONFIG.arms.edge.blows[1] = 60; INHAND(1, 1); FOE(13); __sfx.length = 0; window.__look = HU.cmd.look")
    h = t.js("BLOW(%d)" % (n + 12)); e = t.js("HS.gear.e")
    print('    a copper sword, blow by blow:', h[:4], '... half-way', h[n // 2], '...', h[n - 3:], e, flush=True)
    t.check('a copper sword: every blow that lands does a little less than the one before', h[0] > 0 and all(b < a for a, b in zip(h[:n], h[1:n])), h[:8])
    t.check('...little less at first and more and more toward the end: half-way to blunt it still does nine tenths', abs(h[n // 2] / h[0] - (1 - (1 - B['edge']['blunt']) / 4)) < .012 and h[0] - h[1] < .1 * (h[n - 2] - h[n - 1]), [h[0], h[n // 2]])
    t.check('...down to the least of it after as many blows as it has an edge for, and no further', abs(h[n] / h[0] - B['edge']['blunt']) < .012 and all(abs(x - h[-1]) < .002 for x in h[n + 2:]) and e == 0, [h[0], h[n], h[-1], e])
    word = t.js("TOWN.log.concat(HS.imp, TOWN.feed).map(q => String(q.text || q)).filter(q => /blunt|dull|sharp|whet|\\bedge\\b/i.test(q))")
    t.check('nobody says a word of it, and no sound is made for it', word == [] and not t.js("__sfx.includes('whet')"), word)
    r = t.js("(() => { const g = HS.gear, dull = SEEN(); g.e = 1; const keen = SEEN(); g.e = 0; const again = SEEN(); g.e = 1; return [dull, keen, again]; })()")
    t.check('and nothing on the screen is different: the same words drawn, the same warden', len(r[0]) > 5 and r[0] == r[1] == r[2] and t.js("HU.cmd.look === __look"), [sorted(set(r[0]) ^ set(r[1]))])
    e0 = t.js("(() => { INHAND(1, .8); __f.gone = true; tick(); PUT(); for (let i = 0; i < 4; i++) { HU.cmd.hitMul = 1; hAttack(HU.cmd, 0, null); for (let k = 0; k < 80 && HU.cmd.st !== 'idle'; k++) tick(); } return HS.gear.e; })()")
    t.check('a blow that finds nobody takes nothing off it', e0 == .8, e0)
    r = {}
    for w in (0, 2, 3):
        t.js("INHAND(%d, 1); FOE(13)" % w); q = t.js("BLOW(40)"); r[w] = [q[0], q[-1], t.js("HS.gear.e")]
    print('    forty blows of a club, of iron, of steel:', r, flush=True)
    t.check('a club has no edge to lose', r[0][0] == r[0][1] and r[0][2] == 1, r[0])
    t.check('iron keeps its edge longer than copper, and steel longer than iron', all(abs(r[w][2] - (1 - 40 / B['edge']['blows'][w])) < .003 for w in (2, 3)) and 1 - 40 / n < r[2][2] < r[3][2] < 1, r)
    g = t.js("(() => { __f.gone = true; tick(); INHAND(1, 1); PUT(); const u = HU.cmd, got = [], b = { x0: u.x + 6, x1: u.x + 14, y0: u.y - 10, y1: u.y + 10, hurt: (q, d) => got.push(d) }; for (let i = 0; i < 3; i++) { PUT(); u.hack = b; u.hitMul = 1; hAttack(u, 0, null); for (let k = 0; k < 80 && u.st !== 'idle'; k++) tick(); } u.hack = null; return [got, HS.gear.e]; })()")
    print('    three blows on a gate:', g, flush=True)
    t.check('a gate takes more off it than a foe does, and each blow on it does less too', len(g[0]) == 3 and g[0][0] > g[0][1] > g[0][2] and abs(g[1] - (1 - 3 * B['edge']['wall'] / n)) < .001, g)
    t.js("if (window.__f) __f.gone = true; tick()")

if 'whet' in want:
    door = t.js("""(() => { HS.lots['3s'] = { k: 'forge', lv: 1, up: 0, b: 0, seed: 5, acc: 0 }; delete HS.ruins['3s']; hAssign(); for (let i = 0; i < 12; i++) tick(); const key = hKindOn('forge'), [mx, by] = hLotAt(key); return [key, mx, by + 4]; })()""")
    # by the door, nobody and nothing else in reach of E
    t.js("""window.DOOR = ([k, x, y]) => { const u = HU.cmd; for (const f of HS.folk) if (Math.hypot(f.x - x, f.y - y) < 60) { f.x += 200; } u.x = u.px = x; u.y = u.py = y + 5; u.st = 'idle'; u.dash = null; TOWN.sel = null; HCARD.ftab = 0; TOWN.snap = 1; tick(); hNearScan(); const N = HWD.near; return N && { label: N.label, sub: hPromptSub(N), hold: N.hold }; }; 1""")
    D = "DOOR(%s)" % json.dumps(door)
    def hold(ticks):
        t.js("(n => { keys.KeyE = true; pressed.KeyE = true; tick(); pressed.KeyE = false; for (let i = 1; i < n; i++) tick(); keys.KeyE = false; tick(); tick(); })(%d)" % ticks)
    t.js("INHAND(1, .3)"); n = t.js(D); print('    at the door, with a sword:', n, flush=True)
    t.check("at a forge's door, a blade in hand: its card, and held, to sharpen it", n and n['label'].endswith(': arms and tools') and n['sub'] == ['hold: sharpen your blade', 0] and n['hold'] == B['edge']['hold'], n)
    s = t.js("(() => { INHAND(1, 1); const a = %s; return a && a.sub; })()" % D)
    t.check('...the same whether it is sharp or blunt: nothing is given away', s == ['hold: sharpen your blade', 0], s)
    t.js("INHAND(1, .3); __sfx.length = 0"); t.js(D); hold(45); r = t.js("[HS.gear.e, TOWN.sel, __sfx.filter(k => k === 'whet').length]")
    t.check('let go half way: a stroke or two, and it is as it was', r[0] == .3 and r[1] is None and 1 <= r[2] <= 2, r)
    t.js("__sfx.length = 0"); t.js(D); hold(int(B['edge']['hold']) + 6); r = t.js("[HS.gear.e, TOWN.sel, __sfx.filter(k => k === 'whet').length, __sfx.includes('step'), __sfx.includes('ui')]")
    t.check('held, it is sharp again, a stroke of the stone at a time, and no card opens', r[0] == 1 and r[1] is None and r[2] >= 4 and not r[4], r)
    t.js("INHAND(1, .3)"); t.js(D); hold(4); r = t.js("[HS.gear.e, TOWN.sel, HCARD.ftab]")
    t.check("a short press opens the forge's card at ARMS, as ever", r == [.3, door[0], 1], r)
    # (as they go by: the key tapped on the move)
    t.js("TOWN.sel = null; INHAND(1, .3)"); t.js(D); r = t.js("(() => { keys.KeyD = true; tick(); keys.KeyE = true; pressed.KeyE = true; tick(); pressed.KeyE = false; for (let i = 0; i < 4; i++) tick(); keys.KeyE = false; tick(); keys.KeyD = false; tick(); return [HS.gear.e, TOWN.sel, HU.cmd.moving > 0 ? 1 : 0]; })()")
    t.check('...and tapped on the move it opens too', r[:2] == [.3, door[0]], r)
    # (something to be built before the same door: held, the hands go to the work; a tap is the forge's card)
    r = t.js("(() => { const n = [], N = { x: 0, y: 0, label: 'lend a hand: a house', ref: 'q', hold: 1e9, sc: 0, act: () => {} }, W = Object.assign({ x: 0, y: 0, label: 'the forge: arms and tools', ref: 'forge:x', sc: 6, act: () => n.push(1) }, hWhetAt(() => n.push(1))), P = hNearPick([N, W]); if (P.press) P.press(); return [P.label, P.tap || null, n.length]; })()")
    t.check('with something going up before that door, held is the building, and a tap still the card', r == ['lend a hand: a house', 'the forge: arms and tools', 1], r)
    t.js("TOWN.sel = null; INHAND(0, 1)"); n = t.js(D)
    t.check('with a club in hand there is only the card', n and n['sub'] is None and not n['hold'], n)
    r = t.js("(() => { INHAND(1, .2); const o = hArmsList().find(q => q.n === 'IRON SWORD'); o.go(); const a = [HS.gear.w, HS.gear.e]; INHAND(1, 1); return a; })()")
    t.check('new from the forge, a blade is sharp', r == [2, 1], r)
    r = t.js("(() => { INHAND(2, .4567); const d = JSON.parse(JSON.stringify(hearthSave())), a = hGearLoad(d.gear), b = JSON.parse(JSON.stringify(d.gear)); delete b.e; const out = [d.gear.e, a.e, a.w, hGearLoad(b).e, hGearLoad({ e: 7 }).e, hGearLoad({ e: 'x' }).e]; INHAND(1, 1); return out; })()")
    t.check('the edge is kept in the save; from before edges, or with nonsense in it, a sharp one', r == [.4567, .4567, 2, 1, 1, 1], r)

if 'weight' in want:
    r = t.js("""(() => { const g = HS.gear, S = HS, out = {}, clear = () => { for (const q of HRES) S.pack[q] = 0; Object.assign(g, { w: 0, a: 0, sh: 0, t: 0, salve: 2, pots: 0, lad: 0 }); if (S.mule) S.mule = null; }, K = () => +hWeightK().toFixed(4);
      clear(); out.none = K(); out.each = {}; for (const q of HRES) { clear(); S.pack[q] = 30; const a = K(); S.pack[q] = 60; out.each[q] = [a, K()]; }
      clear(); g.w = 1; g.a = 1; g.sh = 1; g.t = 1; out.worn = [K()]; g.a = 2; out.worn.push(K()); g.a = 3; out.worn.push(K()); g.w = 3; out.worn.push(K()); g.lad = 2; out.worn.push(K()); g.pots = 4; out.worn.push(K());
      clear(); g.sh = 1; S.pack.wood = 20; const sh = K(); g.sh = 0; out.sh = [sh, K()]; clear(); for (const q of HRES) S.pack[q] = 90; out.most = K();
      clear(); S.pack.stone = 30; const ex = hExtraCarry, no = K(); hExtraCarry = () => 12; const some = K(); hExtraCarry = () => 40; const all = K(); hExtraCarry = ex; out.mule = [no, some, all]; clear(); return out; })()""")
    print('    how much of their pace is left:', json.dumps(r), flush=True)
    t.check('a club, flint tools, a salve or two and an empty pack: not felt at all', r['none'] == 1, r['none'])
    t.check('every kind of thing in the pack slows them, and twice as much of it more', len(r['each']) == 11 and all(1 > a > b for a, b in r['each'].values()), r['each'])
    t.check('stone, iron and steel are heavier than wood, and food is lighter', r['each']['stone'][0] < r['each']['wood'][0] and r['each']['steel'][0] < r['each']['wood'][0] and r['each']['iron'][0] < r['each']['wood'][0] < r['each']['food'][0], r['each'])
    t.check('so do arms and armour, a shield, ladders and fire pots, the heavier the more', all(b < a for a, b in zip(r['worn'], r['worn'][1:])) and r['worn'][0] < 1 and r['sh'][0] < r['sh'][1], [r['worn'], r['sh']])
    t.check('never less than the least of it', r['most'] == B['load']['least'], r['most'])
    t.check('what a mule at heel carries is not on their back', r['mule'][0] < r['mule'][1] < r['mule'][2] == 1, r['mule'])
    # on the ground: the same piece of open country, walked and run with nothing and with a full load
    r = t.js("""(([x0, y0]) => { const u = HU.cmd, g = HS.gear, go = (load, run) => { for (const q of HRES) HS.pack[q] = 0; Object.assign(g, { w: 0, a: 0, sh: 0, t: 0, salve: 0, pots: 0, lad: 0 }); if (load) { HS.pack.stone = 40; g.a = 3; g.w = 3; g.sh = 1; } HWD.gkey = ''; hCmdGear(); PUT(); u.x = u.px = x0 - 45; HSWAY.tripT = HU.t + 1e6; for (let i = 0; i < 4; i++) tick();
        keys.KeyD = true; keys.ShiftLeft = !!run; for (let i = 0; i < 6; i++) tick(); const a = u.x; for (let i = 0; i < 30; i++) tick(); keys.KeyD = keys.ShiftLeft = false; const d = (u.x - a) / 30; tick(); return [Math.round(d * 1000) / 1000, Math.round(hWeightK() * 1000) / 1000]; };
        const out = [go(0, 0), go(1, 0), go(0, 1), go(1, 1)]; for (const q of HRES) HS.pack[q] = 0; Object.assign(g, { w: 0, a: 0, sh: 0, salve: 1 }); HWD.gkey = ''; return out; })(""" + json.dumps(AT) + ')')
    print('    px a tick, and what is left of the pace: walking, walking laden, running, running laden:', r, flush=True)
    t.check('on the ground too: laden they walk so much slower', r[0][0] > 0 and abs(r[1][0] / r[0][0] - r[1][1]) < .02 and r[1][1] < .75, r)
    t.check('...and run so much slower', r[2][0] > r[0][0] and abs(r[3][0] / r[2][0] - r[3][1]) < .02, r)

t.done()
