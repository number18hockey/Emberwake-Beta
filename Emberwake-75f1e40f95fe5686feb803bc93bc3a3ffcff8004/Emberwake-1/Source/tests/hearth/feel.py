# How the town answers you (game/16-hearth/27-feel.js and the bits of it threaded through the warden and the view).
# Checked here: the view running ahead of the way you go and easing back when you stop; a blow or a roll asked for a
# moment early kept until it can come (a roll asked for in a long wind-up comes the moment the blow lands); a roll with no
# breath refused and the breath bar saying so; embers off the hearth while it burns; a store along the top lit when it
# changes by more than a crumb; the life bar's wound held pale and then drained; numbers from one place kept clear of one
# another; chips off a log at each stroke of the axe; a hard blow's moment of stillness and its big number (and none of
# that stillness in the calm setting), and a puff where someone falls; one shout where three squads would say the same; a
# full pack lit; a building finished in a cloud of dust; and the edge of the screen reddening when you are badly hurt.
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town, WALK

t = Town()
t.step(60); t.grow(); t.js("HS.nextRaid = 1e9; G.clock = .3"); t.step(120)
t.pg.mouse.move(640, 380)

# ---------------- the view ----------------
VIEW = """(() => { const u = HU.cmd; TOWN.snap = 1; for (let i = 0; i < 160; i++) { tick(); render(1); } const still = TOWN.camX - u.x;
  keys.KeyD = true; let most = 0; for (let i = 0; i < 90; i++) { tick(); render(1); most = Math.max(most, Math.abs(TOWN.camX - u.x - still)); } const going = TOWN.camX - u.x; keys.KeyD = false;
  for (let i = 0; i < 200; i++) { tick(); render(1); } return [still, going, TOWN.camX - u.x, HFEEL.lx, most]; })()"""
r = t.js(VIEW)
t.check('as the game starts, the view stays on you as you walk (the screen follows the warden)', t.js("SETTINGS.hPov || 'centre'") == 'centre' and r[4] < 3 and abs(r[2] - r[0]) < 3, [round(v) for v in r])
t.js("SETTINGS.hPov = 'ahead'")
r = t.js(VIEW)
t.check('with the view set AHEAD: walking right, it runs ahead of you; stopped, it eases back to where it was', r[1] > r[0] + 12 and abs(r[2] - r[0]) < 6 and abs(r[3]) < 3, [round(v) for v in r])
t.js("SETTINGS.hPov = 'centre'")

# ---------------- blows and rolls asked for early ----------------
r = t.js("""(() => { const u = HU.cmd; for (let i = 0; i < 40; i++) tick(); HWD.combo = 0; HWD.comboT = -999; u.cd = 0; u.st = 'idle'; mouse.lp = true; tick(); mouse.lp = false; const c1 = HWD.combo;
  for (let i = 0; i < 14; i++) tick(); const busy = u.st; mouse.lp = true; tick(); mouse.lp = false; let n = 0; while (n < 60 && HWD.combo === c1) { tick(); n++; } return [c1, busy, HWD.combo, n]; })()""")
t.check('a blow asked for while the last is still going comes as soon as that one is done', r[0] == 1 and r[1] == 'rec' and r[2] == 2 and r[3] < 14, r)
r = t.js("""(() => { const u = HU.cmd; for (let i = 0; i < 60; i++) tick(); u.stam = 100; u.cd = 0; u.st = 'idle'; HWD.combo = 2; HWD.comboT = HU.t; mouse.lp = true; tick(); mouse.lp = false; const st = u.st, w = u.stT;
  pressed.Space = true; tick(); let n = 0; while (n < 40 && u.st !== 'roll') { tick(); n++; } return [st, w, u.st, n]; })()""")
t.check("a roll asked for at the start of the third blow's long wind-up comes the moment the blow lands", r[0] == 'wind' and r[1] > 12 and r[2] == 'roll' and r[3] <= r[1], r)
r = t.js("(() => { const u = HU.cmd; for (let i = 0; i < 30; i++) tick(); u.stam = 5; u.st = 'idle'; const was = HFEEL.noBreath; pressed.Space = true; tick(); return [u.st, HFEEL.noBreath > was]; })()")
t.check('a roll with no breath left: none comes, and the breath bar says so', r == ['idle', True], r)

# ---------------- the hearth, the stores and the bars ----------------
r = t.js("""(() => { for (let i = 0; i < 240; i++) tick(); const lit = HU.fx.filter(f => f.k === 'ember').length; const fire = HS.fire; HS.fire = 0; HU.fx = HU.fx.filter(f => f.k !== 'ember'); for (let i = 0; i < 120; i++) tick(); const cold = HU.fx.filter(f => f.k === 'ember').length; HS.fire = fire; return [lit, cold]; })()""")
t.check('embers rise off the hearth while it burns, and none off a cold one', r[0] >= 2 and r[1] == 0, r)
r = t.js("""(() => { render(1); hAdd('wood', 25); render(1); const q = HFEEL.chip.rwood, a = [q.d, G.time - q.t]; for (let i = 0; i < 50; i++) { tick(); render(1); } HS.stock.wood -= 1; render(1); return [a, HFEEL.chip.rwood.d]; })()""")
t.check('wood along the top lit for a moment by 25 come in, and not for the one the fire eats', r[0][0] == 25 and r[0][1] <= 1 and r[1] == -1, r)
r = t.js("""(() => { const u = HU.cmd; u.hp = u.maxhp; render(1); u.hp -= 40; render(1); const a = [HFEEL.hp, HFEEL.hpG]; for (let i = 0; i < 120; i++) { tick(); render(1); } u.hp = u.maxhp; return [a, [HFEEL.hp, HFEEL.hpG]]; })()""")
t.check('a wound on the life bar: what it took stays lit pale a moment, then drains away', r[0][1] > r[0][0] + .2 and abs(r[1][1] - r[1][0]) < .01, r)
r = t.js("(() => { TOWN.pops = []; hPopAt(500, 180, '12', '#fff'); hPopAt(500, 180, '9', '#fff'); hPopAt(500, 180, '7', '#fff'); const y = TOWN.pops.map(p => p.y); TOWN.pops = []; return y; })()")
t.check('three numbers off one place at once are lifted clear of one another', r == [180, 172, 164], r)

# ---------------- work ----------------
n = t.js("(() => { const u = HU.cmd; let b = null, bd = 1e9; for (const n of HC.nodes) if (n.k === 'log' && hNodeLeft(n) > 0) { const d = Math.hypot(n.x - u.x, n.y - u.y); if (d < bd) { bd = d; b = n; } } return b && [b.x, b.y]; })()")
t.pg.evaluate(WALK, [n[0], n[1] + 8, 3000])
# (what is in reach looked at afresh first: it is looked at only every few ticks, and the walk can end between two looks)
# (and the view brought onto the warden, as the game's own frames would have kept it: the walk turns the clock by hand,
# with no frames between, and chips are thrown only where they can be seen)
r = t.js("(() => { TOWN.snap = 1; render(1); hNearScan(); keys.KeyE = true; pressed.KeyE = true; let most = 0, prog = 0; for (let i = 0; i < 120; i++) { tick(); most = Math.max(most, HU.fx.filter(f => f.k === 'chip').length); if (HWD.act) prog = Math.max(prog, HWD.act.t); } keys.KeyE = false; render(1); return [most, prog]; })()")
t.check('holding E at a log: chips fly at every stroke of the axe', r[0] >= 3 and r[1] > 20, r)
r = t.js("""(() => { const S = HS, cap = hPackCap(); S.pack.wood = cap; const was = HFEEL.packFull; let n = null; for (const q of HC.nodes) if (q.k === 'log' && hNodeLeft(q) > 0) { n = q; break; } const took = hNodeTake(n); const lit = HFEEL.packFull > was; S.pack.wood = 0; return [took, lit]; })()""")
t.check('a full pack refuses more, and the pack row is lit to say why', r == [False, True], r)
r = t.js("(() => { const n0 = HU.fx.filter(f => f.k === 'puff').length; hFeelBuilt('1n'); return [HU.fx.filter(f => f.k === 'puff').length - n0, HU.fx.filter(f => f.k === 'dust').length]; })()")
t.check('a building finished goes up in a cloud of dust', r[0] == 1 and r[1] >= 10, r)

# ---------------- a fight ----------------
# (out in the country, away from the towers and the posts and clear of every place out there, and well clear of every
# stronghold, which can stand a way off from its place and whose bows reach out over its walls; and nobody else let near:
# every blow counted is the warden's own, and nothing else comes at the warden or knocks the outlaw about. The town's own
# squads too: one at its post goes after any foe within army.post.r of the post, and 160 past the town's edge is nearer a
# gate's post than that. Where the first such ground was free, the gate squad came out to the fight, and now and then its
# bow felled the outlaw between two of the warden's blows, so that the fourth was never struck. The ground is out of
# reach of every post, and the last check of the two fights says that nobody of the town's own was in either)
FIGHT = """(calm => { SETTINGS.calm = calm; const c = HU.cmd; const ok = (x, y) => hFree(x, y, 8, 0) === 0 && hFree(x + 13, y, 8, 0) === 0 && HC.sites.every(s => Math.hypot(s.x - x, s.y - y) > s.r + 420) && Object.values(HC.castles || {}).every(K => x < K.x0 - 420 || x > K.x1 + 420 || y < K.yN - 420 || y > K.yS + 420) && [0, 1, 2, 3].every(i => { const P = hPostFor(i); return Math.hypot(P[0] - x, P[1] - y) > Math.max(HARMYK().post.r, HKIT.bow.range * 1.5) + 60; }); let x = 0, y = 300;
  // (along the row south of the town first, and failing that the rows on either side of it: on a crowded world one row can
  // have no such ground, and a warden left at nowhere strikes at nothing)
  for (const yy of [300, 220, 380, 140, 460, 60, 540, -20, 620]) { for (let k = 0; k < 400 && !x; k++) for (const d of [1, -1]) { const q = hMid() + d * (hTownHalf() + 160 + k * 9); if (!x && ok(q, yy)) { x = q; y = yy; } } if (x) break; }
  if (!x) return [[], 0, 'no open ground'];
  c.x = c.px = x; c.y = c.py = y; TOWN.snap = 1;
  const q = hSquad({ team: 9, ax: c.x + 30, ay: c.y, dir: Math.PI }), v = hRaider('brute', c.x + 13, c.y, 9, 1, 0, 0, { pk: 'brute', name: 'an outlaw' }); v.hp = 300; v.maxhp = 300; hJoin(q, v); v.brain = () => { v.ang = Math.PI; }; v.sh = 0; v.dodge = 0; v.nerve = 999; v.flee = 0;   // (it stands its ground, facing you)
  TOWN.pops = []; HWD.combo = 0; HWD.comboT = -999; c.stam = 100; c.hp = c.maxhp; G.hitstop = 0; render(1); const hits = [];
  // (how near anyone of the town's own comes to the outlaw while the fight lasts, and how many wounds on it are not the warden's)
  let near = 1e9, theirs = 0; const hit0 = hHit; hHit = function (a, w) { if (w === v && a !== c) theirs++; return hit0.apply(this, arguments); };
  for (let i = 0; i < 400 && hits.length < 4; i++) { if (hAlive(v) && Math.hypot(v.x - c.x, v.y - c.y) > 13) { v.x = v.px = c.x + 13; v.y = v.py = c.y; v.kx = v.ky = 0; } TOWN.mx = v.x; TOWN.my = v.y - 9; if (hits.length === 3) v.hp = 1;
    for (const u of HU.list) if (u.team !== 0 && u !== v && !u.gone && Math.hypot(u.x - c.x, u.y - c.y) < 500) u.gone = true;
    for (const u of HU.list) if (u.team === 0 && u !== c && hAlive(u)) near = Math.min(near, Math.hypot(u.x - v.x, u.y - v.y));
    if (i % 4 === 0) mouse.lp = true; const hp = v.hp, st = c.st; tick(); render(1); mouse.lp = false;
    if (st === 'wind' && c.st === 'rec' && v.hp < hp) hits.push([G.hitstop | 0, TOWN.pops.filter(p => p.dmg).slice(-1).map(p => !!p.big)[0], !hAlive(v)]); G.hitstop = 0; }
  hHit = hit0; const puffs = HU.fx.filter(f => f.k === 'puff').length; v.gone = true; SETTINGS.calm = false; return [hits, puffs, Math.round(near), theirs]; })"""
r = t.js(FIGHT + "(false)")
h = r[0]
t.check('two plain blows land with no stop; the third (the heavy one) stops the world a moment, its number big', len(h) == 4 and h[0][0] == 0 and h[1][0] == 0 and h[2][0] >= 3 and h[2][1] and not h[0][1], r)
t.check('the blow that kills stops it a moment longer, and leaves a puff of dust where they fall', h[3][0] >= 4 and h[3][2] and r[1] >= 1, r)
plain = r[2:]
t.step(30)
r = t.js(FIGHT + "(true)")
t.check('in the calm setting no blow stops the world', len(r[0]) == 4 and all(x[0] == 0 for x in r[0]), r)
bow = t.js("HKIT.bow.range")
t.check("in both fights nobody of the town's own comes within a bow's reach and half again of the outlaw, and every wound on it is the warden's own", all(len(q) == 2 and isinstance(q[0], (int, float)) and q[0] > bow * 1.5 and q[1] == 0 for q in (plain, r[2:])), [plain, r[2:], bow])

# ---------------- shouts, and the red edge ----------------
r = t.js("""(() => { TOWN.pops = []; const said = () => TOWN.pops.filter(p => p.text === 'They are inside!').length, us = HU.list.filter(u => u.team === 0 && u !== HU.cmd && hAlive(u)).slice(0, 3); for (const u of us) { u.onScreen = true; hBark(u, 'They are inside!', '#ff9a8a'); } const n = said(); for (let i = 0; i < 50; i++) tick(); us[0].onScreen = true; hBark(us[0], 'They are inside!', '#ff9a8a'); return [us.length, n, said()]; })()""")
t.check('three squads that see the same thing shout it once, and again only once it has faded', r[0] == 3 and r[1] == 1 and r[2] == 2, r)
r = t.js("""(() => { const px = (x, y) => Array.from(ctx.getImageData(x, y, 1, 1).data); const u = HU.cmd; u.hp = u.maxhp; render(1); const a = px(4, 360); u.hp = Math.round(u.maxhp * .12); render(1); const b = px(4, 360); u.hp = u.maxhp; render(1); return [a, b]; })()""")
t.check('badly hurt, the edge of the screen reddens', (r[1][0] - r[1][1]) > (r[0][0] - r[0][1]) + 20, r)

t.done()
