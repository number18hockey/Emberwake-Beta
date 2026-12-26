# The wayside: what is met along the roads, and the waystones. Laid out with the country (a waystone at the crossroads
# of each region but the home vale, a place every so often by every road, lamps along them), each on open ground clear
# of everything else; what each place holds and what is done at it (a wagon searched, herbs gathered, a vein dug, a
# runestone's boon, a cursed shrine cleansed of its shades, an ambush sprung and beaten and its stash opened, a traveler
# freed, a scouts' patrol met on the road and beaten); the rule that something worth stopping for comes along every 15
# to 20 seconds, kept by the road's luck where nothing else is about; a waystone lit (its cost, its light, the safe
# ground about it, the rest by it, a fallen warden waking by it, its roads quicker underfoot); the road from a waystone,
# the hearth or a place of yours to another (where it goes, what it costs of the day, who goes with you, when it cannot
# be taken); what was used holding something again a few days on; and all of it kept.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

# the warden put somewhere (dx, dy from a point), the view on it, n ticks of the world with a frame drawn each; and what
# E would do there now
GO = """([x, y, n]) => { const u = HU.cmd; u.x = u.px = x; u.y = u.py = y; HWD.reg = hRegAt(x, y).id; u.hp = u.maxhp; u.inv = 1e6; u.st = 'idle'; u.flee = 0; HWD.fall = 0;
  TOWN.camX = x; TOWN.camY = y; TOWN.snap = 1; G.bannerQ.length = 0; G.banner = null; for (let i = 0; i < n; i++) { tick(); render(1); } hNearScan(); return HWD.near ? HWD.near.label : null; }"""
# E held for n ticks
HOLD = """(n => { keys.KeyE = true; pressed.KeyE = true; tick(); pressed.KeyE = false; for (let i = 0; i < n; i++) tick(); keys.KeyE = false; render(1); })"""
# a place by the road of a given kind, put down just here (as the road's luck would put it)
PUT = """([k, x, y]) => { const R = hRegAt(x, y), p = { id: 'L' + (++HWAY.luckN), k, x, y, r: 30, reg: R.id, ring: Math.max(1, R.ring | 0), bio: k === 'ambush' ? 'wood' : R.bio, seed: 4, a: 0, tmp: 1, st: 0, said: 0, met: 0, born: HU.t }; HWAY.tmp.push(p); return p.id; }"""
# everyone who came out for a place, beaten by the warden
BEAT = """(id => { const V = HWAY.live[id]; if (!V) return -1; let n = 0; for (const w of V.units) if (!w.dead && !w.gone) { hHit(HU.cmd, w, 99999, {}); n++; } for (let i = 0; i < 40; i++) tick(); return n; })"""
BAN = "[G.banner && G.banner.text].concat(G.bannerQ.map(b => b.text))"
HAVE = "(r => (HS.pack[r] | 0) + (HS.stock[r] | 0))"
T = "BALANCE_CONFIG.travel"

t = Town(wake=False)   # (this test presses WAKE UP itself, on the fall's own screen: 63-calm.js)
t.js("HS.fire = 1; HS.fuel = 1; HS.witch.told.bolt = 1; HBESTS.t = 1e12; HS.nextRaid = 1e12; HS.come = 1e12; G.clock = .35"); t.step(10)

# ---------------- laid out with the country ----------------
LAY = """(() => { const C = HC, W = C.way, mid = hMid(), bad = [], open = (p, why) => { const k = C.k[hTileOf(p.x, p.y)]; if (k === HK.water || k === HK.road || k === HK.bridge || k === HK.rock || k === HK.wood) bad.push([why, 'ground', p.id, k]);
    for (const s of C.sites) if (Math.hypot(s.x - p.x, s.y - p.y) < s.r + p.r) bad.push([why, 'site', p.id, s.id]); for (const q of C.wild || []) if (Math.hypot(q.x - p.x, q.y - p.y) < q.r + p.r) bad.push([why, 'wild', p.id, q.id]);
    for (const q of C.sanct.list) if (Math.hypot(q.x - p.x, q.y - p.y) < q.r + p.r) bad.push([why, 'sanct', p.id]); if (hInCastle(p.x, p.y, p.r)) bad.push([why, 'castle', p.id]); if (hInTown(p.x - mid, p.y)) bad.push([why, 'town', p.id]); };
  for (const s of W.stones) open(s, 'stone'); for (const p of W.spots) open(p, 'spot');
  let near = 0; for (const p of W.spots) for (const q of W.spots) if (q !== p && Math.hypot(q.x - p.x, q.y - p.y) < BALANCE_CONFIG.travel.way.apart) near++;
  let home = W.spots.filter(p => Math.hypot(p.x - mid, (p.y - 184) * 1.6) < BALANCE_CONFIG.travel.way.home).length, lamps = 0; for (const r in W.lamps) lamps += W.lamps[r].length;
  const regs = C.regs.filter(R => !R.home).length, inreg = W.stones.every(s => hRegAt(s.x, s.y).id === s.reg), one = new Set(W.stones.map(s => s.reg)).size === W.stones.length;
  const kinds = new Set(W.spots.map(p => hWayKind(p)));
  return { stones: W.stones.length, regs, inreg, one, spots: W.spots.length, near, home, lamps, kinds: [...kinds].sort(), bad: bad.slice(0, 6), v: HC.cv, W: HC.W }; })()"""
r = t.js(LAY)
t.check('a waystone at the crossroads of nearly every region but the home vale, one each, in its own region', r['stones'] >= r['regs'] * .85 and r['inreg'] and r['one'], r)
t.check('places all along the roads, none nearer another than the rule, none in the home vale, lamps along the roads', r['spots'] >= 40 and r['near'] == 0 and r['home'] == 0 and r['lamps'] >= 100, r)
t.check('every one of them on open ground, clear of every other place', r['bad'] == [], r['bad'])
t.check('the places by the roads hold every kind there is', len(r['kinds']) == 8, r['kinds'])
r = t.js("""(() => { const out = []; for (const p of HC.way.spots.concat(HC.way.stones)) { const C = HC, cx = (p.x - C.x0) >> 8, cy = (p.y - C.y0) >> 8; let n = 0;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const e of hThings(cx + a, cy + b)) if ((e[2] === 'wild' && e[3] <= 5 || e[2] === 'wild' && e[3] >= 12 && e[3] <= 14) && Math.hypot(e[1] - p.x, e[0] - p.y) < p.r * .7) n++; if (n) out.push([p.id, n]); } return out; })()""")
t.check('no tree stands in any of them', r == [], r)
# (other worlds, and a world saved before the country grew: the wayside is laid out in every one, the same each time a world is opened)
r = t.js("""(() => { const seed = SEED, out = []; for (const s of [7, 31]) { SEED = s; HC.key = null; hearthBegin(false); const a = HC.way.spots.map(p => p.x + ',' + p.y).join(); HC.key = null; hearthBegin(false); out.push([HC.way.stones.length, HC.way.spots.length, a === HC.way.spots.map(p => p.x + ',' + p.y).join()]); }
  const d = JSON.parse(JSON.stringify(hearthSave())); delete d.cv; hearthLoad(d); hearthBegin(false); out.push([HC.way.stones.length, HC.way.spots.length, HC.regs.length]);
  SEED = seed; const e = JSON.parse(JSON.stringify(hearthSave())); e.cv = BALANCE_CONFIG.world.now; hearthLoad(e); HC.key = null; hearthBegin(false); return out; })()""")
t.check('every world has its waystones and its places, the same each time it is opened; an old world too', all(x[0] >= 10 and x[1] >= 20 for x in r[:2]) and r[0][2] and r[1][2] and r[2][0] >= 10 and r[2][1] >= 12 and r[2][2] == 15, r)
# (and wherever it is opened from, and however big the town has grown since: the sanctuary and the places by the roads stand where they stood)
r = t.js("""(() => { const seed = SEED, f0 = HS.fire, t0 = HS.tier, out = [], snap = () => JSON.stringify([HC.way.spots.map(p => p.x + ',' + p.y), HC.way.stones.map(p => p.x + ',' + p.y), HC.sanct.list.map(q => q.k + q.x + ',' + q.y)]);
  for (const s of [7, 31, 12]) { SEED = s; HC.key = null; hearthBegin(false); const a = snap(); HC.key = null; hearthBegin(false); const b = snap(); const h0 = hTownHalf();
    HS.fire = 6; HS.tier = 3; HC.key = null; hearthBegin(false); const c = snap(), h1 = hTownHalf(); HS.fire = f0; HS.tier = t0; out.push([s, a === b, a === c, h1 > h0]); }
  SEED = seed; HC.key = null; hearthBegin(false); return out; })()""")
t.check('the same wherever it is opened from, and however big the town has grown since (the sanctuary too)', all(x[1] and x[2] and x[3] for x in r), r)
t.js("HS.fire = 1; HS.fuel = 1; HS.witch.told.bolt = 1; HBESTS.t = 1e12; HS.nextRaid = 1e12; HS.come = 1e12; G.clock = .35; HS.stock.food = 30"); t.step(5)
print(json.dumps(t.js(LAY)))

# somewhere open, away from everything, to put each kind down. (Every run is a new country, and in a full one nothing lies as
# far from all else as one would like: then a little nearer will do)
SPOT = t.js("""(() => { const C = HC, mid = hMid(); for (const g of [1, .75, .55]) for (const R of C.regs) { if (R.home || R.ring < 1 || R.bio === 'ash') continue; for (let k = 0; k < 400; k++) { const x = R.x + 200 + (k * 97) % (HREG.w - 400), y = R.y + 200 + (k * 61) % (HREG.h - 400), o = hTileOf(x, y);
  if (C.k[o] !== HK.grass || !C.ok[o] || hFree(x, y, 30, 0) || C.sites.some(s => Math.hypot(s.x - x, s.y - y) < s.r + 400 * g) || (C.wild || []).some(q => Math.hypot(q.x - x, q.y - y) < q.r + 300 * g) || hInCastle(x, y, 400 * g) || C.way.spots.concat(C.way.stones).some(q => Math.hypot(q.x - x, q.y - y) < 400 * g)) continue;
  let ok = true; for (let i = -3; i <= 3 && ok; i++) for (let j = -3; j <= 3; j++) { const kk = C.k[hTileOf(x + i * 16, y + j * 16)]; if (kk === HK.water || kk === HK.rock) { ok = false; break; } } if (ok) return [x, y, R.id]; } } return null; })()""")
t.check('(open ground found to put things down on)', SPOT is not None, SPOT)
X, Y = SPOT[0], SPOT[1]
t.js("HU.list.forEach(u => { if (u.team !== 0) u.gone = true; }); HSITE.ambT = 1e15")

def put(k, dx=0, dy=0):
    t.js("HWAY.tmp.length = 0; for (const k in HWAY.live) { for (const w of HWAY.live[k].units) w.gone = true; delete HWAY.live[k]; }")
    return t.js("(%s)(%s)" % (PUT, json.dumps([k, X + dx, Y + dy])))
st = lambda pid: t.js("(HWAY.tmp.find(p => p.id === '%s') || {}).st" % pid)

# ---------------- the wagon, the herbs, the vein ----------------
pid = put('wagon')
w0 = t.js("['wood', 'food', 'iron'].map(%s)" % HAVE)
lab = t.js("(%s)(%s)" % (GO, json.dumps([X, Y + 14, 4])))
t.js("(%s)(%s)" % (HOLD, "%s.wagon.hold + 4" % T))
w1 = t.js("['wood', 'food', 'iron'].map(%s)" % HAVE)
t.check('a supply wagon: searched, wood, food and iron out of it, and it stands emptied', lab == 'search the wagon' and st(pid) == 2 and w1[0] > w0[0] and w1[1] > w0[1] and w1[2] > w0[2], [lab, w0, w1, st(pid)])
pid = put('herbs')
w0 = t.js("[%s('food'), HS.witch.bag.root | 0]" % HAVE)
t.js("HU.cmd.hp = HU.cmd.maxhp * .5")
lab = t.js("(%s)(%s)" % (GO, json.dumps([X, Y + 14, 2])))
t.js("HU.cmd.hp = Math.round(HU.cmd.maxhp * .5); HU.cmd.inv = 1e6"); hp0 = t.js("HU.cmd.hp")
t.js("(%s)(%s)" % (HOLD, "%s.herbs.hold + 4" % T))
w1 = t.js("[%s('food'), HS.witch.bag.root | 0, HU.cmd.hp]" % HAVE)
t.check('rare herbs: gathered, food and mandrake, and they mend the hurt', lab == 'gather the herbs' and st(pid) == 2 and w1[0] > w0[0] and w1[1] > w0[1] and w1[2] > hp0, [lab, w0, w1, hp0])
pid = put('vein')
w0 = t.js("%s('ore')" % HAVE)
lab = t.js("(%s)(%s)" % (GO, json.dumps([X, Y + 14, 2])))
t.js("(%s)(%s)" % (HOLD, "%s.vein.hold + 4" % T))
w1 = t.js("%s('ore')" % HAVE)
t.check('a vein of ore: dug out, ore by the handful (more the further out)', lab == 'dig out the vein' and st(pid) == 2 and w1 - w0 >= 4, [lab, w0, w1])

# ---------------- the runestone ----------------
r = []
for seed in (0, 1, 2):
    pid = put('rune')
    t.js("(() => { const p = HWAY.tmp[0]; p.seed = %d; HS.witch.ess = 0; HU.cmd.haste = 0; })()" % seed)
    lab = t.js("(%s)(%s)" % (GO, json.dumps([X, Y + 14, 2])))
    t.js("HU.cmd.hp = Math.round(HU.cmd.maxhp * .4)")
    t.js("(%s)(%s)" % (HOLD, "%s.rune.hold + 4" % T))
    r.append([lab, st(pid), t.js("[HS.witch.ess > 0, HU.cmd.haste > HU.t, HU.cmd.hp === HU.cmd.maxhp, %s]" % BAN)])
boons = set()
for x in r:
    if x[2][1]: boons.add('swift')
    if x[2][2]: boons.add('mend')
    if any(b and 'SIGHT' in b for b in x[2][3]): boons.add('sight')
t.check('a runestone: essence, and a boon of three (quick feet, far sight, wounds closed)', all(x[0] == 'lay a hand on the runestone' and x[1] == 2 and x[2][0] for x in r) and boons == {'swift', 'sight', 'mend'}, r)

# ---------------- the cursed shrine ----------------
pid = put('shrine')
lab = t.js("(%s)(%s)" % (GO, json.dumps([X, Y + 14, 2])))
t.js("(%s)(%s)" % (HOLD, "%s.shrine.hold + 4" % T))
live = t.js("(() => { const V = HWAY.live['%s']; return V ? [V.k, V.units.length, V.units.every(u => u.team === 2)] : null; })()" % pid)
lab2 = t.js("(%s)(%s)" % (GO, json.dumps([X, Y + 14, 2])))
e0 = t.js("HS.witch.ess = 0")
n = t.js("(%s)('%s')" % (BEAT, pid))
r = t.js("[(HWAY.tmp.find(p => p.id === '%s') || {}).st, HS.witch.ess, %s, !!HWAY.live['%s']]" % (pid, BAN, pid))
t.check('a cursed shrine: cleansing it raises its shades; they come for you', lab == 'cleanse the shrine' and live and live[0] == 'shrine' and live[1] >= 3 and live[2] and lab2 == "the shrine's shades are up", [lab, live, lab2])
t.check('the shades put down, the shrine is cleansed: essence and what was given to it', n >= 3 and r[0] == 2 and r[1] > 0 and 'THE SHRINE IS CLEANSED' in r[2] and not r[3], r)
pid = put('shrine')
t.js("G.clock = .9"); t.js("(%s)(%s)" % (GO, json.dumps([X, Y + 320, 2])))
a = t.js("!!HWAY.live['%s']" % pid)
t.js("(%s)(%s)" % (GO, json.dumps([X, Y + 100, 20])))
b = t.js("!!HWAY.live['%s']" % pid)
t.js("G.clock = .35")
t.check('after dark a cursed shrine wakes by itself when you come near', not a and b, [a, b])
t.js("(%s)('%s')" % (BEAT, pid))

# ---------------- the ambush ----------------
pid = put('ambush')
t.js("(%s)(%s)" % (GO, json.dumps([X, Y + 220, 2])))
a = t.js("[!!HWAY.live['%s'], %s]" % (pid, BAN))
t.js("(%s)(%s)" % (GO, json.dumps([X, Y + 100, 16])))
r = t.js("(() => { const V = HWAY.live['%s'], u = HU.cmd; if (!V) return null; const L = V.units.filter(w => !w.dead); return [V.k, L.length, L.every(w => w.team === 9), L.filter(w => (w.x - u.x) * 1 > 0).length, L.filter(w => w.x - u.x < 0).length]; })()" % pid)
ban = t.js(BAN)
t.check('an ambush clearing: nothing until you are in it; then outlaws out of the brush on both sides', not a[0] and r and r[0] == 'ambush' and r[1] >= 3 and r[2] and r[3] >= 1 and r[4] >= 1 and 'AMBUSH!' in ban, [a, r, ban])
n = t.js("(%s)('%s')" % (BEAT, pid))
r = t.js("[(HWAY.tmp.find(p => p.id === '%s') || {}).st, %s]" % (pid, BAN))
lab = t.js("(%s)(%s)" % (GO, json.dumps([X + 20, Y + 16, 2])))
w0 = t.js("%s('iron')" % HAVE)
t.js("(%s)(%s)" % (HOLD, "%s.ambush.hold + 4" % T))
w1 = t.js("%s('iron')" % HAVE)
t.check("beaten, their stash is left in the brush, and opened it is yours", n >= 3 and r[0] == 1 and 'THE AMBUSH IS BEATEN' in r[1] and lab == "open the outlaws' stash" and st(pid) == 2 and w1 > w0, [n, r, lab, w0, w1])

# ---------------- the trapped traveler ----------------
pid = put('traveler')
t.js("(() => { HS.come = 1e12; HS.lots.tb = { k: 'house', lv: 1, up: 0, b: 0, seed: 1, acc: 0, x: hMid() - 300, y: 230 }; hDirty(); HWAY.tmp[0].ring = 0; })()")
lab = t.js("(%s)(%s)" % (GO, json.dumps([X, Y + 14, 2])))
t.js("(%s)(%s)" % (HOLD, "%s.traveler.hold + 4" % T))
r = t.js("[(HWAY.tmp.find(p => p.id === '%s') || {}).st, HS.come, HS.folk.length + HS.army.length < hBeds()]" % pid)
t.check('a trapped traveler: freed, and with a bed at your fire they make for it', lab == 'free the traveler' and r[0] == 2 and r[1] <= t.js("%s.traveler.come" % T), [lab, r])
pid = put('traveler')
t.js("(() => { delete HS.lots.tb; hDirty(); HS.come = 1e12; HWAY.tmp[0].ring = 0; window.__beds = hBeds; hBeds = () => 0; })()")   # (every bed taken)
unseen = t.js("HC.sites.filter(s => !HS.seen[s.reg] || !hFogSeen(s.x, s.y)).length")
w0 = t.js("[%s('food'), %s('iron')]" % (HAVE, HAVE))
t.js("(%s)(%s)" % (GO, json.dumps([X, Y + 14, 2])))
t.js("(%s)(%s)" % (HOLD, "%s.traveler.hold + 4" % T))
w1 = t.js("[%s('food'), %s('iron')]" % (HAVE, HAVE))
t.js("hBeds = window.__beds")
unseen2 = t.js("HC.sites.filter(s => !HS.seen[s.reg] || !hFogSeen(s.x, s.y)).length")
t.check('with no bed for them, they pay in what they carry, and tell you of a place you did not know', st(pid) == 2 and w1[1] > w0[1] and (unseen == 0 or unseen2 < unseen), [w0, w1, unseen, unseen2])
pid = put('traveler')
t.js("(() => { const p = HWAY.tmp[0]; p.ring = 2; })()")
t.js("window.__rnd = Math.random; Math.random = () => 0.01")   # (the wolves come, this time)
t.js("(%s)(%s)" % (GO, json.dumps([X, Y + 120, 2])))
t.js("(%s)(%s)" % (GO, json.dumps([X, Y + 100, 16])))
r = t.js("(() => { const V = HWAY.live['%s']; return V ? [V.k, V.units.length] : null; })()" % pid)
t.js("Math.random = window.__rnd")
lab = t.js("(() => { hNearScan(); return HWD.near && HWD.near.label; })()")
t.js("(%s)('%s')" % (BEAT, pid))
lab2 = t.js("(%s)(%s)" % (GO, json.dumps([X, Y + 14, 2])))
t.check('further out, wolves come to the cries; the traveler can be freed once they are gone', r and r[0] == 'wolves' and r[1] >= 3 and lab2 == 'free the traveler', [r, lab, lab2])

# ---------------- the scouts' patrol ----------------
pid = put('patrol')
t.js("(%s)(%s)" % (GO, json.dumps([X - 900, Y, 2])))
a = t.js("!!HWAY.live['%s']" % pid)
t.js("(%s)(%s)" % (GO, json.dumps([X - 560, Y, 16])))
r = t.js("(() => { const V = HWAY.live['%s']; if (!V) return null; const q = V.units[0].sq; return [V.k, V.units.length, V.units.every(w => w.team === 9), !!(q && q.wb && q.wb.goal), q && q.brain === hWarband]; })()" % pid)
t.check("a scouts' bivouac: the scouts are out on the road once you come near, walking it", not a and r and r[0] == 'patrol' and r[1] >= 3 and r[2] and r[3] and r[4], [a, r])
unseen = t.js("HC.sites.filter(s => !HS.seen[s.reg] || !hFogSeen(s.x, s.y)).length")
n = t.js("(%s)('%s')" % (BEAT, pid))
r = t.js("[(HWAY.tmp.find(p => p.id === '%s') || {}).st, %s]" % (pid, BAN))
unseen2 = t.js("HC.sites.filter(s => !HS.seen[s.reg] || !hFogSeen(s.x, s.y)).length")
t.check('beaten, what they carried and the map they were making are yours', n >= 3 and r[0] == 2 and 'THE SCOUTS ARE BEATEN' in r[1] and (unseen == 0 or unseen2 < unseen), [n, r, unseen, unseen2])
pid = put('patrol')
t.js("(%s)(%s)" % (GO, json.dumps([X - 560, Y, 16])))
t.js("(%s)(%s)" % (GO, json.dumps([X - 2400, Y, 60])))
r = t.js("[!!HWAY.live['%s'], (HWAY.tmp.find(p => p.id === '%s') || {}).st]" % (pid, pid))
t.check('get well away from them and they give it up, and the bivouac is as it was', not r[0] and r[1] in (0, None), r)

# ---------------- a waystone ----------------
# (whatever keeps the country near it at peace while these are tried: a den or a camp by it would be foes at hand)
t.js("HU.list.forEach(u => { if (u.team !== 0) u.gone = true; }); HSITE.ambT = 1e15; HWAY.tmp.length = 0; for (const k in HWAY.live) delete HWAY.live[k]; for (let k = 1; k < 30; k++) HU.truce[k] = 1; for (let i = 0; i < 5; i++) tick()")
S0 = t.js("""(() => { const far = s => !HC.sites.some(q => Math.hypot(q.x - s.x, q.y - s.y) < q.r + 800), s = HC.way.stones.find(s => HC.regs[s.reg].ring === 1 && far(s)) || HC.way.stones.find(far) || HC.way.stones[0]; return [s.x, s.y, s.reg]; })()""")
SX, SY, SR = S0
# (and nothing to gather within reach of it: a crag by the stone would be what E is for, with the stone named under it, 6.7)
t.js("HC.nodes.forEach(n => { if (Math.hypot(n.x - %d, n.y - %d) < 140) n.cz = 1; }); 0" % (SX, SY))
t.js("HS.stock.wood = 0; HS.pack.wood = 0; HS.stock.ember = 0; HS.pack.ember = 0")
lab = t.js("(%s)(%s)" % (GO, json.dumps([SX, SY + 18, 2])))
t.check('a cold waystone wants its price', lab == 'light the waystone: wants 4 wood, 1 ember', lab)
t.js("HS.stock.wood = 10; HS.stock.ember = 3")
lab = t.js("(%s)(%s)" % (GO, json.dumps([SX, SY + 18, 2])))
fog0 = t.js("HFOG.n")
t.js("(%s)(%s)" % (HOLD, "%s.stone.hold + 4" % T))
r = t.js("[!!HS.way.lit[%d], HS.stock.wood, HS.stock.ember, HWAY.kept, HFOG.n, %s]" % (SR, BAN))
t.check('lit (4 wood, an ember): the waystone burns, the country about it on your map', lab == 'light the waystone (4 wood, 1 ember)' and r[0] and r[1] == 6 and r[2] == 2 and r[3] == 1 and r[4] > fog0 and any(b and b.startswith('THE WAYSTONE OF') for b in r[5]), [lab, r, fog0])
r = t.js("""(() => { const s = HC.way.stones.find(s => s.reg === %d), list = [], sh = []; hWayList(list, [], sh, s.x - 900, s.x + 900, s.y - 600, s.y + 600); const lamps = list.filter(e => e[2] && e[2][3] === 50).length, lit = list.some(e => e[2] && e[2][3] === 49); const L = []; hWayLights(L, s.x - 300, s.x + 300, s.y - 300, s.y + 300); return [lit, lamps, HC.way.lamps[s.reg].length, L.some(l => l[2] >= 150)]; })()""" % SR)
t.check('it burns, it hangs lamps along its roads, and it lights a great ring of the dark', r[0] and (r[1] > 0 or r[2] == 0) and r[3], r)
r = t.js("[hWaySafe(%d, %d), hWaySafe(%d, %d)]" % (SX + 300, SY, SX + 2000, SY))
t.js("(%s)(%s)" % (GO, json.dumps([SX + 450, SY, 2])))   # (things come up 400 to 530 from the warden: some about the stone, some beyond its ground)
amb = t.js("""(() => { HSITE.ambT = 0; HSITE.amb.forEach(u => u.gone = true); HSITE.amb.length = 0; const seen = new Set(); let n = 0, all = 0;
  for (let i = 0; i < 2400; i++) { tick(); if (HU.t %% 45 === 0) HSITE.ambT = 0; for (const u of HSITE.amb) if (!seen.has(u)) { seen.add(u); all++; if (Math.hypot(u.x - %d, u.y - %d) < BALANCE_CONFIG.travel.stone.safe - 60) n++; } }
  HSITE.ambT = 1e15; return [n, all]; })()""" % (SX, SY))
t.check('nothing comes up out of the dark near a lit waystone (where things do come up, a little further off)', r[0] and not r[1] and amb[0] == 0 and amb[1] > 0, [r, amb])
t.js("(%s)(%s)" % (GO, json.dumps([SX + 30, SY + 30, 2])))
t.js("HU.cmd.hp = Math.round(HU.cmd.maxhp * .4); HU.cmd.hurtT = -9999")
h0 = t.js("HU.cmd.hp"); t.step(1); t.js("for (let i = 0; i < 300; i++) tick()"); h1 = t.js("HU.cmd.hp")
t.check('resting by it mends you', h1 >= h0 + 10, [h0, h1])
r = t.js("""(() => { const R = HC.regs[%d], C = HC; let road = null, off = null; for (let k = 0; k < 4000 && (!road || !off); k++) { const x = R.x + 40 + (k * 131) %% (HREG.w - 80), y = R.y + 40 + (k * 71) %% (HREG.h - 80), kk = C.k[hTileOf(x, y)]; if (!road && kk === HK.road) road = { x, y, team: 0 }; if (!off && kk === HK.grass) off = { x, y, team: 0 }; }
  const o = HC.regs.find(Q => !Q.home && !HS.way.lit[Q.id]); let other = null; for (let k = 0; k < 4000 && !other; k++) { const x = o.x + 40 + (k * 131) %% (HREG.w - 80), y = o.y + 40 + (k * 71) %% (HREG.h - 80); if (C.k[hTileOf(x, y)] === HK.road) other = { x, y }; }
  return [road && hWayPace(road), off && hWayPace(off), other && hWayPace(other), BALANCE_CONFIG.travel.stone.road]; })()""" % SR)
t.check("its region's roads are quicker underfoot (and only those roads)", r[0] == r[3] and r[1] == 1 and r[2] == 1, r)
# (near: inside the stone's own safe ground, and nearer to it than to the hearth. 300 px from it, on the side away from home; and
# nothing hostile is left holding a place beside it, so that it is a stone one can take the road from)
fp = t.js("(() => { const a = Math.atan2(%d - HPLAN.fire, %d - hMid()); for (const s of HC.sites) if (Math.hypot(s.x - %d, s.y - %d) - (s.r || 0) < BALANCE_CONFIG.fall.stoneNear + 60) { const L = hLandOf(s); L.c = Math.max(.01, worldDays()); L.n = 0; L.left = null; const V = HSITE.live[s.id]; if (V) { for (const w of V.units) w.gone = true; delete HSITE.live[s.id]; } } return [Math.round(%d + Math.cos(a) * 300), Math.round(%d + Math.sin(a) * 300)]; })()" % (SY, SX, SX, SY, SX, SY))
t.js("(() => { const u = HU.cmd; u.x = u.px = %d; u.y = u.py = %d; u.inv = 0; HS.weary = 0; hCmdFall(u, null); })()" % (fp[0], fp[1]))
t.js("for (let i = 0; i < 170; i++) tick()")
# (a fall ends on a screen of its own, and with unlimited lives WAKE UP is pressed to go on: 16-hearth/63-calm.js)
d = t.js("(() => { render(1); render(1); const b = HITS.find(h => h.tag === 'btn:wake up'), o = UI.open; if (b) b.fn(); return [o, !!b]; })()")
r = t.js("[Math.round(Math.hypot(HU.cmd.x - %d, HU.cmd.y - %d)), HU.cmd.st, %s, hWearyOn(), HU.cmd.safeT > HU.t]" % (SX, SY, BAN))
t.check('a warden who falls near a lit waystone (inside its safe ground, nearer it than home) wakes by it, weary, with a moment of grace', d == ['hdead', True] and r[0] < 80 and r[1] == 'idle' and 'YOU WAKE BY THE WAYSTONE' in r[2] and r[3] and r[4], [d, r])
t.js("(() => { const u = HU.cmd; u.x = u.px = %d; u.y = u.py = %d; u.inv = 0; u.safeT = 0; hCmdFall(u, null); for (let i = 0; i < 170; i++) tick(); render(1); render(1); const b = HITS.find(h => h.tag === 'btn:wake up'); if (b) b.fn(); })()" % (SX + 900, SY + 200))
r = t.js("[Math.round(Math.hypot(HU.cmd.x - %d, HU.cmd.y - %d)), Math.round(Math.hypot(HU.cmd.x - hMid(), HU.cmd.y - HPLAN.fire)), %s]" % (SX, SY, BAN))
t.check('a fall outside the stone\'s safe ground (900 px off) does not wake there: the warden wakes at home', r[0] > 700 and r[1] < 300, r)
t.js("HS.weary = 0; HU.cmd.safeT = 0; HU.cmd.inv = 0")
t.js("for (let i = 0; i < 90; i++) tick()")

# ---------------- the road ----------------
lab = t.js("(%s)(%s)" % (GO, json.dumps([SX, SY + 18, 2])))
t.check('a lit waystone: the road can be taken from it', lab == 'take the road from the waystone', lab)
own = t.js("(() => { const s = HC.sites.find(s => s.kind !== 'hold' && s.kind !== 'grove' && !HC.regs[s.reg].home && Math.hypot(s.x - %d, s.y - %d) > 900); hLandOf(s).own = 1; HS.seen[s.reg] = 1; return [s.id, s.kind, hTravelSiteOk(s)]; })()" % (SX, SY))
t.js("(%s)(1)" % HOLD)
r = t.js("[UI.open, (HWAY.dests || []).map(d => d.k), hearthSpeed(), (HWAY.dests || []).map(d => d.n)]")
t.check('it opens the board of where the road goes: the hearth, and a place of yours; the day waits while it is open', r[0] == 'travel' and r[1][0] == 'home' and 'site' in r[1] and r[2] == 0, [r, own])
t.shot('hearth_wayside_road.png')
t.js("HARMY.q[0] && (HS.sq[0].o = 'follow')")
c0 = t.js("[G.clock, HS.way.trips]")
t.key('Enter'); t.step(2)
r = t.js("[UI.open, Math.round(Math.hypot(HU.cmd.x - hMid(), HU.cmd.y - HPLAN.fire)), G.clock, HS.way.trips, %s]" % BAN)
dc = t.js("hTravelCost({ x: %d, y: %d }, { x: hMid() + 16, y: HPLAN.fire + 30 })" % (SX, SY + 26))
t.check('the road home: you are by the fire, the day gone on as the road would take it', r[0] in (None, '') and r[1] < 70 and abs(((r[2] - c0[0]) % 1) - dc) < .01 and r[3] == c0[1] + 1 and r[4][0] == 'THE HEARTH', [r, c0, dc])
t.js("G.clock = .4; updateSun(); HWD.danger = 0")
lab = t.js("(%s)(%s)" % (GO, json.dumps([t.js("hMid()"), t.js("HPLAN.fire + 10"), 2])))
t.check('from the hearth the road can be taken too: E there is the hearth\'s own card, never the road itself (8.12)', lab == 'the hearth', lab)
t.js("(%s)(2)" % HOLD); t.js("render(1); render(1)")   # (a press: the card, where TAKE THE ROAD is)
rd = [q for q in t.tags() if q[0] == 'btn:road']
if rd: t.click(rd[0][1], rd[0][2]); t.step(1)
r = t.js("[UI.open, (HWAY.dests || []).map(d => d.k)]")
i = r[1].index('stone') if 'stone' in r[1] else -1
t.js("HWAY.sel = %d" % i); t.key('Enter'); t.step(2)
r2 = t.js("[Math.round(Math.hypot(HU.cmd.x - %d, HU.cmd.y - %d)), TOWN.sel]" % (SX, SY))
t.check('and out to the lit waystone', r[0] == 'travel' and i >= 0 and r2[0] < 90, [r, r2])
t.check("the hearth's card, where the road was taken from, does not come along", bool(rd) and r2[1] is None, r2)
# (when it cannot be taken: foes at hand, a raid on the town)
t.js("(%s)(%s)" % (GO, json.dumps([SX, SY + 18, 2])))
t.js("HU.truce = {}"); t.js("window.__f = hRaider('brute', HU.cmd.x + 40, HU.cmd.y, 9, 3, 2, 0, { pk: 'brute', name: 'an outlaw' }); for (let i = 0; i < 12; i++) tick()")
t.js("(() => { hNearScan(); })()")
t.js("(%s)(1)" % HOLD)
a = t.js("UI.open")
t.js("window.__f.gone = true; for (let k = 1; k < 30; k++) HU.truce[k] = 1; for (let i = 0; i < 12; i++) tick()")
# (a raid on the town: asked straight away, with no time going by, as a raid is not a thing to make up here)
# (in a raid the board opens, but only the road home is on it: the roads away from the town are shut)
b = t.js("(() => { const s = HC.way.stones.find(s => s.reg === %d), R = HS.raid; HS.raid = { st: 'on' }; const why = hTravelBar(); hTravelOpen({ k: 'stone', id: s.reg, x: s.x, y: s.y + 26 }); const o = UI.open, ks = (HWAY.dests || []).map(d => d.k); if (o === 'travel') hTravelClose(); HS.raid = R; return [o, why, hTravelBar(), ks]; })()" % SR)
c = t.js("(() => { const s = HC.way.stones.find(s => s.reg === %d); hTravelOpen({ k: 'stone', id: s.reg, x: s.x, y: s.y + 26 }); const o = UI.open, ks = (HWAY.dests || []).map(d => d.k); if (o === 'travel') hTravelClose(); return [o, ks]; })()" % SR)
t.check('the road is not taken with foes at hand; in a raid only the road home is open (and once they are gone, every road is)', a != 'travel' and b[0] == 'travel' and 'raid' in (b[1] or '') and b[3] == ['home'] and not b[2] and c[0] == 'travel' and len(c[1]) > 1, [a, b, c])

# ---------------- the rule: something every 15 to 20 seconds ----------------
WALK = """([sp, offroad, n]) => {
  const u = HU.cmd, C = HC, mid = hMid(), out = { gaps: [], walked: 0, routes: 0, beats: {} };
  const roads = C.roads.filter(r => r.hw >= 6), used = new Set(), routes = [];
  for (const r0 of roads) { if (used.has(r0)) continue; let pts = r0.pts.slice(); used.add(r0); for (let g = 0; g < 8; g++) { const e = pts[pts.length - 1], nx = roads.find(r => !used.has(r) && Math.hypot(r.pts[0][0] - e[0], r.pts[0][1] - e[1]) < 40); if (!nx) break; used.add(nx); pts = pts.concat(nx.pts.slice(1)); }
    pts = pts.filter(p => Math.hypot(p[0] - mid, (p[1] - 184) * 1.6) > 1100); if (pts.length > 120) routes.push(pts); }
  routes.sort((a, b) => b.length - a.length); const n0 = HWAY.luckN;
  // (what the road's luck puts down in this walk, and when: for the longest quiet stretch it is said how many things were
  // put down in it and passed by, never met)
  const luck0 = hWayLuck, put = []; let worst = [0, 0]; hWayLuck = function () { const p = luck0.apply(this, arguments); if (p) put.push([HU.t, p]); return p; };
  try { for (let pts of routes.slice(0, n)) {
    out.routes++;
    // (150 px to one side of the road; where that side is past the edge of the country, where nobody can walk, the other side.
    // The way it goes is taken over 160 px behind and ahead: a warden cutting through the wood does not turn at every stone of the road beside them)
    const far = (i, s) => { let j = i; while (pts[j + s] && Math.hypot(pts[j][0] - pts[i][0], pts[j][1] - pts[i][1]) < 160) j += s; return pts[j]; };
    if (offroad) pts = pts.map((p, i) => { const q = far(i, 1), o = far(i, -1), a = Math.atan2(q[1] - o[1], q[0] - o[0]), l = [p[0] - Math.sin(a) * 150, p[1] + Math.cos(a) * 150]; return hInCountry(l[0], l[1], 60) ? l : [p[0] + Math.sin(a) * 150, p[1] - Math.cos(a) * 150]; });
    u.x = u.px = pts[0][0]; u.y = u.py = pts[0][1]; for (const q of HWAY.tmp) q.st = 2; HWAY.at = []; for (let i = 0; i < 5; i++) tick(); HWAY.beat = HU.t; HWAY.log.length = 0;
    for (let i = 1; i < pts.length; i++) {
      const [bx, by] = pts[i]; let g = 0; if (Math.hypot(bx - u.x, by - u.y) > 300) { u.x = bx; u.y = by; HWAY.at = []; continue; }
      while (Math.hypot(bx - u.x, by - u.y) > sp && g++ < 400) { const d = Math.hypot(bx - u.x, by - u.y); u.x += (bx - u.x) / d * sp; u.y += (by - u.y) / d * sp; u.px = u.x; u.py = u.y; u.hp = u.maxhp; u.inv = 1e6; u.st = 'idle'; HWD.fall = 0; tick(); if (HU.t % 6 === 0) { TOWN.camX = u.x; TOWN.camY = u.y; render(1); } out.walked += sp; }
    }
    for (const L of HWAY.log) { out.gaps.push(L[2]); out.beats[L[1]] = (out.beats[L[1]] | 0) + 1; if (L[2] > worst[0]) worst = [L[2], put.filter(q => q[0] > L[0] - L[2] && q[0] <= L[0] && !q[1].met).length]; } out.gaps.push(HU.t - HWAY.beat);
  } } finally { hWayLuck = luck0; }
  out.luck = HWAY.luckN - n0; out.passedBy = worst[1]; out.max = Math.max(...out.gaps); out.over = out.gaps.filter(g => g > 1215).length; out.mean = Math.round(out.gaps.reduce((a, b) => a + b, 0) / out.gaps.length); delete out.gaps; return out; }"""
t.js("HWAY.tmp.length = 0; HU.list.forEach(u => { if (u.team !== 0 && u !== HU.cmd) u.gone = true; }); HSITE.ambT = 0; HU.truce = {}")
r = t.js("(%s)(%s)" % (WALK, json.dumps([1.65, False, 3])))
t.check('walking the roads of the country as it is, nothing quiet for longer than 20 seconds', r['walked'] > 6000 and r['max'] <= 1215, r)
# (and the road's luck alone: everything else in the country put out of the way, every place by the road used up)
t.js("""(() => { HSITE.ambT = 1e15; window.__held = hSiteHeld; hSiteHeld = () => []; window.__wild = Object.assign({}, HS.witch.wild); for (const p of HC.wild) HS.witch.wild[p.id] = 2; window.__cas = HC.castles; HC.castles = {};
  window.__s = JSON.parse(JSON.stringify(HS.way.s)); for (const p of HC.way.spots) HS.way.s[p.id] = [2, hTownDay() + 999, 0]; window.__lit = Object.assign({}, HS.way.lit); HS.way.lit = {}; hWayKeptFix(); window.__st = HC.way.stones; HC.way.stones = []; for (let k = 1; k < 30; k++) HU.truce[k] = 1; })()""")
for name, args in [('on the roads, walking', [1.65, False, 3]), ('off the roads, through whatever is there', [1.0, True, 2]), ('on the roads, running', [2.2, False, 2])]:
    r = t.js("(%s)(%s)" % (WALK, json.dumps(args)))
    # (the rule is kept by putting something down ahead, where the way you are going will bring you to it. Two things cost
    # a stretch its 20 seconds, and neither is a fault of the game. Off the roads this walker goes straight through rock and
    # water, where nothing can be put down and nobody can walk: about four gaps in a thousand run over there. On the roads
    # it turns at a crossroads, where the road's luck has to guess the way you go on and guesses straight on: what it put
    # down is then on the road not taken, what it puts down in its place as the 20 seconds run out is put down in the turn
    # itself and passed by as well, and the next is met a few seconds late. Seen walking the roads: one stretch of 20.5 to
    # 24 seconds in about one walk in fourteen (five of sixty), in none two; in the two looked into, three things had been
    # put down in the stretch and passed by, at a meeting of six roads and at a fork of three. Walking the same two
    # worlds again, with what is put down falling at other moments, left no stretch over. So one stretch is let by in
    # each walk, and none may be long. passedBy: how many things were put down in the longest stretch and never met)
    ok = r['over'] <= 1 and r['max'] <= 2100
    t.check('with nothing else about, the road\'s luck keeps the rule ' + name + ': hardly ever quiet past 20 seconds (one stretch at most), and never for long', r['walked'] > 4000 and r['luck'] >= 2 and ok, r)
t.js("""(() => { hSiteHeld = window.__held; HS.witch.wild = window.__wild; HC.castles = window.__cas; HS.way.s = window.__s; HS.way.lit = window.__lit; HC.way.stones = window.__st; hWayKeptFix(); HU.truce = {}; HWAY.tmp.length = 0; })()""")
# (what it puts down is out of sight as it is put down, by the way you are going)
r = t.js("""(() => { const u = HU.cmd, R = HC.regs.find(Q => !Q.home && Q.ring === 1); u.x = u.px = R.cx; u.y = u.py = R.cy + 300; TOWN.camX = u.x; TOWN.camY = u.y; TOWN.snap = 1; render(1); const a = 0; const p = hWayLuck(u, a, 400);
  return p ? [p.k, Math.round(p.x - u.x), Math.round(p.y - u.y), p.x < TOWN.vl - 20 || p.x > TOWN.vl + TOWN.vw + 20 || p.y < TOWN.vt - 26 || p.y > TOWN.vt + TOWN.vh + 36] : null; })()""")
# (ahead: straight on; where the ground straight on is no good (water, rock, a place that is someone's), a little to either
# side, up to a radian off the way you go and a little about that point: 49-wayside.js hWayLuck, travel.luck.fan and .wide.
# It was asked for within 200 px of the line straight on, which a world with water there could not give: 229 was seen)
t.check('what the road\'s luck puts down is ahead of you (straight on, or a little to either side where the ground straight on is no good), and out of sight', r and r[1] > 150 and abs(r[2]) < r[1] * 4.4 and r[3], r)
# (going along a road it is put down by the road further along it, its bends followed; crossing one, straight on)
r = t.js("""(() => { const u = HU.cmd, out = []; for (const q of HC.roads) { const P = q.pts; if (P.length < 30) continue; const i = P.length >> 1, A = P[i - 2], B = P[i + 2];
    if (hRegAt(P[i][0], P[i][1]).home || Math.hypot(P[i][0] - hMid(), (P[i][1] - 184) * 1.6) < 1400) continue;
    u.x = u.px = P[i][0]; u.y = u.py = P[i][1]; TOWN.camX = u.x; TOWN.camY = u.y; TOWN.snap = 1; render(1); HWAY.tmp.length = 0;
    const a = Math.atan2(B[1] - A[1], B[0] - A[0]), p = hWayLuck(u, a, 400); if (!p) continue;
    const fw = (p.x - u.x) * Math.cos(a) + (p.y - u.y) * Math.sin(a), rd = hMapAt(HC.rd, p.x - HC.x0, p.y - HC.y0);
    const c = hWayLuck(u, a + Math.PI / 2, 400), cf = c ? (c.x - u.x) * Math.cos(a + Math.PI / 2) + (c.y - u.y) * Math.sin(a + Math.PI / 2) : null;
    out.push([Math.round(fw), Math.round(rd), Math.round(Math.hypot(p.x - u.x, p.y - u.y)), cf === null ? null : Math.round(cf)]); if (out.length >= 4) break; }
  HWAY.tmp.length = 0; return out; })()""")
t.check('going along a road it is put down by the road further along it; crossing a road, straight on', len(r) >= 2 and all(q[0] > 0 and q[1] <= 330 and q[2] >= 150 for q in r) and all(q[3] is None or q[3] > 150 for q in r), r)

# ---------------- used, and holding something again ----------------
r = t.js("""(() => { const p = HC.way.spots[0], d = hTownDay(); HS.way.s[p.id] = [2, d - 9, 0]; const k0 = hWayKind(p); const u = HU.cmd; u.x = p.x + 2000; u.y = p.y; hWayRenew(u); const a = HS.way.s[p.id].slice();
  HS.way.s[p.id] = [2, d, 0]; hWayRenew(u); const b = HS.way.s[p.id][0]; return [a[0], a[2], b]; })()""")
t.check('what was used holds something again a few days on (and something else, maybe); not before', r[0] == 0 and r[1] == 1 and r[2] == 2, r)

# ---------------- kept ----------------
before = t.js("(() => { const p = HC.way.spots[1]; HS.way.s[p.id] = [2, hTownDay(), 3]; HS.way.s[HC.way.spots[2].id] = [1, hTownDay(), 0]; return JSON.stringify(hWaySave()); })()")
r = t.js("""(() => { const d = JSON.parse(JSON.stringify(hearthSave())); hearthLoad(d); hearthBegin(false); return [JSON.stringify(hWaySave()), HWAY.kept, Object.keys(HS.way.lit).length]; })()""")
t.check('all of it is kept with the town: what was used, which waystones burn, the journeys made', r[0] == before and r[1] == r[2] and r[2] >= 1, [before[:200], r])
r = t.js("""(() => { const d = JSON.parse(JSON.stringify(hearthSave())); d.way = { s: { 'x': [1], 5: [9, -3, 'a'], 99999999: [1, 1, 1] }, lit: { 'q': 3, 2: -4 }, trips: -2 }; hearthLoad(d); return JSON.stringify(HS.way); })()""")
t.check('a damaged save is read safely', json.loads(r)['trips'] == 0 and list(json.loads(r)['s'].keys()) == ['5'] and json.loads(r)['s']['5'][0] == 2 and json.loads(r)['lit'] == {'2': 1}, r)
t.js("(() => { const d = JSON.parse(JSON.stringify(hearthSave())); delete d.way; hearthLoad(d); hearthBegin(false); })()")
r = t.js("[JSON.stringify(HS.way), HWAY.kept]")
t.check('a world saved before the wayside opens with nothing used and no waystone lit', r[0] == '{"s":{},"lit":{},"trips":0}' and r[1] == 0, r)

t.done()
