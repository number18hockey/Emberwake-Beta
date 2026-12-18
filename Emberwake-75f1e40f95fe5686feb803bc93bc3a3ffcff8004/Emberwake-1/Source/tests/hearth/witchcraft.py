# Witchcraft: the hearth teaches the first spell when it is lit; Z X C V cast what is to hand (at the pointer), and a
# press on its slot casts at the nearest foe; essence and cooldowns; a telegraphed strike the quick and the drilled
# step out of; whom a drilled squad strikes first (the hexed, casters, whoever is on you); the grimoire's five parts in
# the ledger's FORGE & MAGIC (F), and putting a spell to hand; runes cut at the forge and what they do to a blow; the cauldron's draughts and
# inks; the bestiary, filled in as things are met and killed, and what they leave; a beast beaten nearly to death bound
# as a familiar, and called; the bar of a great foe; a lantern in every squad after dark; all of it kept; and on a
# phone, the strip's slots under a thumb.
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

# out in the country, clear of the town and of every place out there, with nothing else about and nothing more coming.
# Every country is its own (a new seed each time): the nearest open ground to the town that will do, looked for all over
# it, and as near a place as it must be if nowhere is further. Out of the trees, too: a bolt (an arrow) at whoever
# stands in a wood is now and then lost in the branches
OUT = """(() => { const c = HU.cmd, far = (x, y, list, k) => list.every(s => Math.hypot(s.x - x, s.y - y) > s.r + k), about = [];
  for (let dy = -80; dy <= 80; dy += 20) for (let dx = -80; dx <= 200; dx += 20) about.push([dx, dy]);
  const open = (x, y, trees) => hInCountry(x, y, 260) && [[0, 0], [70, 0], [-70, 0], [0, 50], [0, -50], [150, 60], [150, -60]].every(([dx, dy]) => hFree(x + dx, y + dy, 8, 0) === 0) && (trees || about.every(([dx, dy]) => hKindAt(x + dx, y + dy) !== HK.wood));
  const ok = (x, y, k, trees) => Math.abs(x - hMid()) > hTownHalf() + 200 && open(x, y, trees) && far(x, y, HC.sites, k) && far(x, y, HC.wild || [], k);
  const P = []; for (let y = HC.y0 + 160; y < HC.y0 + HC.H - 160; y += 40) for (let x = HC.x0 + 160; x < HC.x0 + HC.W - 160; x += 40) P.push([x, y, Math.hypot(x - hMid(), (y - 300) * 2)]);
  P.sort((a, b) => a[2] - b[2]); let at = null; for (const [k, trees] of [[420, 0], [320, 0], [220, 0], [220, 1]]) if (!at) at = P.find(([x, y]) => ok(x, y, k, trees));
  if (!at) throw new Error('no open ground anywhere out in the country');
  const [x, Y] = at; c.x = c.px = x; c.y = c.py = Y; c.hp = c.maxhp; c.st = 'idle'; TOWN.camX = c.x; TOWN.camY = c.y; TOWN.snap = 1; HBESTS.t = 1e12;
  for (const u of HU.list) if (u.team !== 0 && !u.gone && Math.hypot(u.x - c.x, u.y - Y) < 700) u.gone = true; hGridBuild(); return [x, Y]; })()"""
# a foe that stands where it is put and does nothing: [kind, dx, dy]
STILL = """([k, dx, dy]) => { const c = HU.cmd, f = hCre(k, c.x + dx, c.y + dy, {}); f.brain = () => {}; f.calm = 0; f.lurk = f.sneak = 0; return f.id; }"""
BY_ID = "HU.list.find(u => u.id === %d)"

def click(name):
    """The mouse on the button of that name. Says whether there was one."""
    t.look()
    at = [q for q in t.tags() if q[0] == 'btn:' + name]
    if at:
        t.pg.mouse.click(at[-1][1], at[-1][2])
        t.look()
    return bool(at)

t = Town()
r = t.js("[hWitchOn(), hGrimAny(), HS.witch.known.length, Math.round(HS.witch.ess), hEssMax()]")
t.check('a cold hearth: no spell known, no grimoire, and the essence full', r == [False, False, 0, 60, 60], r)
t.key('f'); t.step(2)
r = t.js("[UI.open, HLED.tab, !!hLedTab('forge').secs]"); t.key('f'); t.step(2)
t.check('with nothing of witchcraft found, FORGE & MAGIC (F) is the forge alone, and F shuts it again', r == ['town', 'forge', False] and t.js("UI.open") in (None, '', False), r)
t.js("HS.fire = 1; HS.fuel = 1"); t.step(10)
r = t.js("[HS.witch.known.slice(), HS.witch.slot.slice(), hGrimAny(), hWitchOn()]")
t.check('lit, the hearth teaches the ember bolt, and it goes on Z', r[0] == ['bolt'] and r[1][0] == 'bolt' and r[2] and r[3], r)
t.look(); tags = [q[0] for q in t.tags()]
secs = t.js("(hLedTab('forge').secs || []).map(q => q[0])")
t.check('the spell strip shows over your wounds, and the grimoire\'s five parts join FORGE & MAGIC', 'btn:cast 1' in tags and secs == ['arms', 'spells', 'runes', 'brews', 'lore', 'beasts'], [[q for q in tags if 'cast' in q], secs])

# ---------------- casting ----------------
t.grow(); t.step(30); t.js(OUT); t.step(4)
f = t.pg.evaluate(STILL, ['dire', 70, 0])
r = t.js("""(() => { tick(); const f = %s, W = HS.witch, e0 = W.ess, h0 = f.hp; HWITCH.cd = {}; const ok = hCastSlot(0, true);
  for (let i = 0; i < 40; i++) tick(); return [ok, Math.round(e0 - W.ess), HWITCH.cd.bolt > 0, Math.round(h0 - f.hp), !!(f.ws && f.ws.burn > HU.t)]; })()""" % (BY_ID % f))
t.check('a press on its slot throws the bolt at the nearest foe: it costs essence, cools, strikes, and sets it burning', r[0] and r[1] >= 7 and r[2] and r[3] >= 12 and r[4], r)
r = t.js("(() => { HWITCH.cd.bolt = 30; const a = hCastWhy('bolt'); HWITCH.cd.bolt = 0; const e = HS.witch.ess; HS.witch.ess = 3; const b = hCastWhy('bolt'), c = hCastSlot(0, true); HS.witch.ess = e; return [a, b, c]; })()")
t.check('not while it cools, nor without the essence for it', r == ['not ready yet', 'not enough essence', False], r)
# Z, at the pointer
p = t.js("(() => { const f = %s; HWITCH.cd = {}; HS.witch.ess = 60; f.hp = f.maxhp; render(1); return [(f.x - TOWN.vl) * TOWN.z, (f.y - 8 - TOWN.vt) * TOWN.z, f.hp]; })()" % (BY_ID % f))
t.pg.mouse.move(p[0], p[1]); t.js("render(1)")
t.key('z'); t.step(40)
r = t.js("(() => { const f = %s; return [HWITCH.castK, HWITCH.cd.bolt > 0, Math.round(f.maxhp - f.hp)]; })()" % (BY_ID % f))
t.check('Z casts what is on Z, at the pointer', r[0] == 'bolt' and r[1] and r[2] > 10, r)
t.js("render(1); render(1)"); t.shot('hearth_witch_bolt.png')
t.js("%s.gone = true" % (BY_ID % f))

# a telegraph: the strike lands after a breath, and the drilled see it coming
r = t.js("""(() => { const c = HU.cmd, mk = (x0, y0, skill, dl) => { const q = hSquad({ team: 9, ax: x0, ay: y0, dir: Math.PI }); q.dl = dl; const L = [];
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, v = hRaider('brute', x0 + Math.cos(a) * 16, y0 + Math.sin(a) * 11, 9, 1, 0, 0, { pk: 'brute', name: 'an outlaw' }); hJoin(q, v); v.brain = () => {}; v.skill = skill; v.calm = 0; v.hp = v.maxhp = 400; v.sh = 0; v.dodge = 0; v.nerve = 999; L.push(v); } return L; };
  // (on open, even ground: open all round each mark, out past where a step out of it ends, so that it is the seeing that
  // is tried, and not a wall, a trunk or the wood's slow going at one side)
  const clear = (x, y) => { for (let rr = 0; rr <= 72; rr += 8) for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr; if (hFree(px, py, 5, 9) || hSlowAt(px, py, false) > 1) return false; } return true; };
  let ox = c.x + 150, oy = c.y; for (const [dx, dy] of [[150, 0], [-150, 0], [0, 170], [0, -170], [220, 130], [-220, 130], [220, -130], [-220, -130], [320, 0], [-320, 0], [0, 300], [0, -300]]) if (clear(c.x + dx, c.y + dy - 60) && clear(c.x + dx, c.y + dy + 60)) { ox = c.x + dx; oy = c.y + dy; break; }
  const A = mk(ox, oy - 60, 1, 3), B = mk(ox, oy + 60, .01, 0);
  hZone({ k: 'storm', x: ox, y: oy - 60, r: 36, t: 54, team: 0, from: c, col: '#fff1a8', dmg: 30 }); hZone({ k: 'storm', x: ox, y: oy + 60, r: 36, t: 54, team: 0, from: c, col: '#fff1a8', dmg: 30 });
  for (let i = 0; i < 30; i++) { tick(); } render(1); const seen = HWITCH.zones.length;
  for (let i = 0; i < 40; i++) tick(); const hit = L => L.filter(v => v.hp < 400).length; const out = [hit(A), hit(B), seen];
  for (const v of A.concat(B)) v.gone = true; return out; })()""")
# (whether each sees it is a throw of the dice, once for each mark: the raw see it about one time in four, so three of the
# eight caught is the least that can fairly be asked)
t.check('Thundercall is marked on the ground before it lands; the drilled and the quick step out of it, the raw are caught', r[2] == 2 and r[0] <= 1 and r[1] >= 3, r)

# whom the drilled strike first
r = t.js("""(() => { const a = HS.army.find(a => a.u && hAlive(a.u) && !HKIT[a.u.kit].range), u = a.u, q = u.sq; q.dl = 3; u.x = u.px = u.sx = HU.cmd.x + 40; u.y = u.py = u.sy = HU.cmd.y; u.tgt = null;
  const s = hSquad({ team: 9, ax: u.x, ay: u.y, dir: 0 }), mk = (k, dx) => { const v = k === 'brute' ? hRaider('brute', u.x + dx, u.y, 9, 1, 0, 0, { pk: 'brute', name: 'an outlaw' }) : hCre(k, u.x + dx, u.y, { team: 9 }); hJoin(s, v); v.brain = () => {}; v.calm = 0; return v; };
  const near = mk('brute', 30), far = mk('brute', -50); hGridBuild(); const out = [hPick(u, q, 140) === near];   // (who is where is known a tick at a time: the test tells it now)
  hStatus(far, 'hex', 600, HU.cmd); out.push(hPick(u, q, 140) === far); far.ws.hex = 0;
  far.tgt = HU.cmd; out.push(hPick(u, q, 140) === far); far.tgt = null;
  const cult = mk('cultist', -50); far.gone = true; hGridBuild(); out.push(hPick(u, q, 140) === cult);
  near.gone = cult.gone = true; return out; })()""")
t.check('a drilled squad goes for the nearest, unless one is hexed, is on the warden, or is a caster', r == [True, True, True, True], r)

# ---------------- the grimoire ----------------
t.js("""(() => { const W = HS.witch; for (const k of ['hex', 'frost', 'storm', 'ward']) hLearn(k, 'a test'); G.says = []; G.sayCur = null; G.banner = null; })()""")
t.key('f'); t.step(2); ok = click('sec spells')
t.check('F opens FORGE & MAGIC, and the spells are a part of it', ok and t.js("[UI.open, HLED.tab, HLED.sec.forge]") == ['town', 'forge', 'spells'], t.js("[UI.open, HLED.tab, HLED.sec.forge]"))
r = t.js("HS.witch.slot.slice()")
t.check('the first four spells learned went to hand by themselves; the fifth waits in the book', r == ['bolt', 'hex', 'frost', 'storm'], r)
ok = click('slot 2') and click('spell ward')
t.check('a slot, then a spell: it is put there', ok and t.js("HS.witch.slot.slice()") == ['bolt', 'ward', 'frost', 'storm'], t.js("HS.witch.slot.slice()"))
t.shot('hearth_witch_grimoire.png')
seen = []
for k in ('runes', 'brews', 'lore', 'beasts', 'spells'):
    if click('sec ' + k): seen.append(t.js("HLED.sec.forge"))
t.check('five parts to it, each a click away', seen == ['runes', 'brews', 'lore', 'beasts', 'spells'], seen)
t.key('f'); t.step(2)
t.check('and F shuts it again', t.js("UI.open") in (None, '', False), t.js("UI.open"))

# ---------------- runes, at the forge ----------------
r = t.js("""(() => { const W = HS.witch, c = HU.cmd; HS.lots['4n'] = { k: 'forge', lv: 2, up: 0, b: 0, seed: 5, acc: 0 }; delete HS.ruins['4n']; c.x = c.px = hMid() + 30; c.y = c.py = 196;
  const a = hRuneWhy('kaun', false); hRuneLearn('kaun', 'a test'); const b = hRuneWhy('kaun', false); W.bag.cinder = 4; W.bag.root = 4; HS.stock.ember = 20;
  const d = hRuneWhy('kaun', false), ok = hRuneCut('kaun', false); hOrderDone(HS.orders[HS.orders.length - 1]); return [a, b, d, ok, W.rune.w, W.bag.cinder, HS.stock.ember]; })()""")
t.check('a rune is cut at the forge, once known, with what the wild gave and ember from the store', r == ['not known', 'needs 1 black cinder, you have 0; 1 mandrake, you have 0', '', True, 'kaun', 3, 18], r)   # (8.3: with numbers)
r = t.js("""(() => { const W = HS.witch, c = HU.cmd, f = hCre('cultist', c.x + 12, c.y, { team: 9 }); f.brain = () => {}; f.hp = f.maxhp = 400; hHit(c, f, 6, { kit: HKIT.sword, ang: 0 }); const burn = !!(f.ws && f.ws.burn > HU.t); f.gone = true;
  hRuneLearn('algiz', 'a test'); W.bag.heart = 3; W.bag.marrow = 3; const why = hRuneWhy('algiz', true), ok = hRuneCut('algiz', true); hOrderDone(HS.orders[HS.orders.length - 1]);
  const s = HS.army.find(a => a.u && hAlive(a.u)).u, g = hWitchDmg(null, s, 10, { kit: HKIT.sword }, false); return [burn, why, ok, W.arun.a, Math.round(g * 100) / 100]; })()""")
t.check('KAUN in your blade sets what it strikes alight; ALGIZ cut into every soldier\'s coat takes a part off each blow', r[0] and r[1] == '' and r[2] and r[3] == 'algiz' and abs(r[4] - 8.2) < .01, r)

# ---------------- the cauldron ----------------
r = t.js("""(() => { const W = HS.witch, c = HU.cmd; c.x = c.px = hMid(); c.y = c.py = HPLAN.fire + 30; W.bag.wisp = 2; W.bag.root = 6; W.bag.cinder = 3;
  const a = hBrewWhy('night'), ok = hBrew('night'), n = (hOrderDone(HS.orders[HS.orders.length - 1]), W.brews.night), d = hDrink('night'), lit = HWITCH.night > HU.t, ink = hBrew('salamander'); hOrderDone(HS.orders[HS.orders.length - 1]);   // (the orders are finished at once here: works.py times them)
  c.x = c.px = hMid() + hTownHalf() + 400; const far = hBrewWhy('night'); return [a, ok, n, d, lit, W.brews.night | 0, ink, W.known.includes('flame'), far]; })()""")
t.check('at the hearth a draught is brewed, carried and drunk (the night-eye), and an ink writes a spell into the book; away from a cauldron, nothing',
        r[:8] == ['', True, 1, True, True, 0, True, True] and 'cauldron' in r[8], r)

# ---------------- the bestiary, and what they leave ----------------
t.js(OUT); t.step(2)
g = t.pg.evaluate(STILL, ['golem', 60, 0])
t.step(1); t.step(40)   # (what is on the screen is known once it is drawn)
r = t.js("(() => { const W = HS.witch, g = %s; const a = JSON.stringify(W.seen.golem || null), m0 = W.bag.marrow | 0; g.hp = 1; hHit(HU.cmd, g, 30, { kit: HKIT.sword, ang: 0 }); for (let i = 0; i < 6; i++) tick(); return [a, W.seen.golem, (W.bag.marrow | 0) - m0]; })()" % (BY_ID % g))
t.check('a bone golem met goes into the bestiary; killed, it is counted, and leaves its marrow', r[0] == '[1,0]' and r[1] == [1, 1] and r[2] == 2, r)

# ---------------- a familiar ----------------
w = t.pg.evaluate(STILL, ['dire', 24, 0])
r = t.js("""(() => { const W = HS.witch, u = %s, c = HU.cmd; hLearn('familiar', 'a test'); W.ess = 60; u.hp = u.maxhp * .25; hHit(c, u, 5, { kit: HKIT.sword, ang: 0 }); for (let i = 0; i < 30; i++) tick();
  c.x = c.px = u.x - 14; c.y = c.py = u.y; hNearScan(); return [!!u.yield, !u.dead, HWD.near && HWD.near.label]; })()""" % (BY_ID % w))   # (the blow knocks it back a step: you go to it)
t.check('with the familiar\'s rite known, a dire wolf beaten nearly to death yields instead, and can be bound', r[0] and r[1] and r[2] and r[2].startswith('bind the dire wolf'), r)
t.js("keys.KeyE = true; pressed.KeyE = true"); t.step(1); t.js("pressed.KeyE = false"); t.step(80); t.js("keys.KeyE = false"); t.step(4)
r = t.js("[HS.witch.fam && HS.witch.fam.k, Math.round(HS.witch.ess)]")
t.check('E held beside it binds it (for twenty essence)', r[0] == 'dire' and r[1] <= 42, r)
r = t.js("(() => { HWITCH.cd = {}; HS.witch.ess = 60; const ok = hCast('familiar', true); for (let i = 0; i < 20; i++) tick(); const f = HU.list.find(u => u.famU && hAlive(u)); return [ok, f ? f.bk : null, f ? f.team : null]; })()")
t.check('and CALL THE FAMILIAR brings it to your side, on your side', r == [True, 'dire', 0], r)
t.js("render(1); render(1)"); t.shot('hearth_witch_familiar.png')

# ---------------- a great foe ----------------
b = t.js("(() => { const c = HU.cmd, u = hBossSpawn('baron', c.x + 160, c.y, 900); u.brain = () => {}; return u.id; })()")
t.step(20)
r = t.js("(() => { const b = %s; return [HWITCH.boss === b, b.name]; })()" % (BY_ID % b))
t.check('a great foe near: its name and its wounds go across the top', r[0], r)
t.js("render(1); render(1)"); t.shot('hearth_witch_boss.png')
t.js("(() => { const b = %s; b.gone = true; for (const u of HU.list) if (u.famU) u.gone = true; })()" % (BY_ID % b)); t.step(20)
t.check('and go when it does', t.js("HWITCH.boss") is None, t.js("HWITCH.boss && HWITCH.boss.name"))

# ---------------- lanterns after dark ----------------
r = t.js("""(() => { const c = HU.cmd; c.x = c.px = hMid(); c.y = c.py = 200; G.clock = .8; for (let i = 0; i < 70; i++) tick();
  const sq = HARMY.q.filter(q => q && q.n && q.team === 0), lit = sq.map(q => q.units.filter(u => u.lantern && hAlive(u)).length), bows = HU.list.filter(u => u.lantern && HKIT[u.kit].range).length;
  G.clock = .35; for (let i = 0; i < 70; i++) tick(); return [sq.length, lit, bows, HU.list.filter(u => u.lantern).length]; })()""")
t.check('after dark one in each of your squads carries a lantern (not a bowman); by day they are put out', r[0] >= 1 and all(n == 1 for n in r[1]) and r[2] == 0 and r[3] == 0, r)

# ---------------- kept ----------------
r = t.js("""(() => { const q = () => { const W = HS.witch, br = {}; for (const k in W.brews) if (W.brews[k]) br[k] = W.brews[k]; return JSON.stringify([W.known, W.slot, W.runes, W.rune, W.arun, br, W.fam, W.seen.golem, W.bag.marrow, W.max]); };
  const a = q(), d = JSON.parse(JSON.stringify(hearthSave())); hearthLoad(d); hearthBegin(false); for (let i = 0; i < 30; i++) tick(); return [a === q(), a, q(), OOPS.n]; })()""")
t.check('written down and read back, the witch is the same', r[0] and r[3] == 0, r[1:])
r = t.js("(() => { const d = JSON.parse(JSON.stringify(hearthSave())); d.witch = { known: ['bolt', 'nonsense', 'bolt'], slot: ['nonsense', 'bolt'], ess: 1e9, runes: ['kaun', 'x'], rune: { w: 'algiz' }, seen: { golem: 'x' }, wild: { '7': 2, 'a': 1 } }; hearthLoad(d); const W = HS.witch; return [W.known, W.slot, W.ess, W.runes, W.rune.w, JSON.stringify(W.seen), JSON.stringify(W.wild)]; })()")
t.check('and a spoiled one is read back as sense', r == [['bolt'], ['', 'bolt', '', ''], 60, ['kaun'], '', '{}', '{"7":2}'], r)

# ---------------- on a phone ----------------
# (one browser at a time: this one is shut, and what it found is carried over)
bad, errs = t.bad, t.errs[:]; t.b.close(); t.pw.stop()
t = Town(phone=True, size=(844, 390)); t.bad += bad; t.errs[:0] = errs
t.js("HS.fire = 1; HS.fuel = 1"); t.step(10); t.js(OUT); t.step(4)
f = t.pg.evaluate(STILL, ['dire', 60, 0]); t.step(2)
ok = t.tap('cast 1'); t.step(30)
r = t.js("(() => { const f = %s; return [HWITCH.castK, Math.round(f.maxhp - f.hp)]; })()" % (BY_ID % f))
t.check('on a phone, a thumb on the slot over your wounds throws it at the nearest foe', ok and r[0] == 'bolt' and r[1] > 10, [ok, r])
t.shot('hearth_witch_phone.png')
t.done()
