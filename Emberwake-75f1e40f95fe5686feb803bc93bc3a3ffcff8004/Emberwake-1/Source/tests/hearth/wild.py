# The old places of the country: twenty-odd of them, of eleven kinds, three of them the lairs of great ones; each found
# as you come near it (a page for the grimoire's lore, a mark on the corner map); what is done at each (the stones woken
# after dark, a rune read off an obelisk, a hedge-witch's grimoire and her cauldron, a crypt, a beacon lit, a burned
# camp searched, the crossroads' dish (which asks nothing now), a reliquary, a cache dug up); the kept ones not to be had until their
# keepers are beaten; a great one killed, and what it left; no spell or rune learned anywhere (none now: 16-hearth/
# 63-calm.js), and nothing to brew at a witch's cauldron; what a place still owed after the world was shut; the fog
# over what nobody of yours has seen, drawn back as you go (further with the night-eye draught or a hawk), from a
# watchtower and from a scouted region, and kept; and the air of each land after dark.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

# stand on a place's own spot (where whatever is done there is done), with the view on it, the clock at c; a frame drawn
# every tick, as in play. Returns what E would do there
STAND = """([id, c]) => { const p = HC.wild[id], s = hWildParts(p).spot, u = HU.cmd; u.x = u.px = s[0]; u.y = u.py = s[1] + 8; u.hp = u.maxhp; u.inv = 1e6; u.st = 'idle'; u.flee = 0;
  G.clock = c; TOWN.camX = p.x; TOWN.camY = p.y + 10; TOWN.snap = 1; for (let i = 0; i < 40; i++) { tick(); render(1); } hNearScan(); return HWD.near ? HWD.near.label : null; }"""
# E held for n ticks
HOLD = """(n => { keys.KeyE = true; pressed.KeyE = true; tick(); pressed.KeyE = false; for (let i = 0; i < n; i++) tick(); keys.KeyE = false; render(1); })"""
# everything keeping a place, beaten
BEAT = """(id => { const V = HWILD.live[id]; if (!V) return -1; let n = 0; for (const u of V.units) if (hAlive(u)) { hWound(u, 1e6, HU.cmd, 'edge'); n++; } for (let i = 0; i < 70; i++) tick(); return n; })"""
W = "HS.witch"

t = Town()
t.js("HS.fire = 1; HS.fuel = 1; HS.stock.ember = 20; HBESTS.t = 1e12"); t.step(10)
P = t.js("(HC.wild || []).map(p => ({id: p.id, k: p.k, boss: p.boss || '', reg: p.reg, home: !!HC.regs[p.reg].home, bio: HC.regs[p.reg].bio, ring: HC.regs[p.reg].ring | 0, x: p.x, y: p.y, r: p.r}))")
kinds = sorted(set(p['k'] for p in P))
t.check('the country has its old places, of every kind', len(P) >= 18 and kinds == sorted(['stones', 'obelisk', 'hut', 'crypt', 'tower', 'camp', 'clearing', 'cross', 'shrine', 'cache', 'lair']), [len(P), kinds])
lairs = {p['boss']: p for p in P if p['k'] == 'lair'}
far_ring = t.js("Math.max(...HC.regs.map(R => R.ring))")
t.check('three of them lairs, one for each great one, out in the far ring', sorted(lairs) == ['baron', 'gristle', 'king'] and all(p['ring'] == far_ring for p in lairs.values()), [(k, p['bio'], p['ring'], far_ring) for k, p in lairs.items()])
r = t.js("""(() => { const mid = hMid(), bad = []; for (const p of HC.wild) { if (hInTown(p.x - mid, p.y) || (Math.abs(p.x - mid) < 860 && p.y > -110 - p.r && p.y < 430 + p.r)) bad.push(['town', p.id]);
  for (const s of HC.sites) if (Math.hypot(s.x - p.x, s.y - p.y) < s.r + p.r + 50) bad.push(['site', p.id, s.id]); for (const q of HC.wild) if (q !== p && Math.hypot(q.x - p.x, q.y - p.y) < q.r + p.r + 100) bad.push(['place', p.id, q.id]);
  const k = HC.k[hTileOf(p.x, p.y)]; if (k === HK.water || k === HK.road) bad.push(['ground', p.id, k]); } return bad; })()""")
t.check('none in the town, on a road or in the water, and none on top of a place that was there before, or of each other', r == [], r)
r = t.js("Object.keys(%s.wild).length + Object.keys(%s.wday).length" % (W, W))
t.check('nothing found yet', r == 0, r)

# ---------------- the fog ----------------
far = t.js("(() => { const R = HC.regs.find(r => r.ring === 2); return [R.id, R.cx, R.cy, hFogSeen(R.cx, R.cy)]; })()")
r = t.js("[hFogOn(), hFogSeen(hMid(), 184), HC.regs.filter(r => r.home).every(R => hFogSeen(R.x + 20, R.y + 20) && hFogSeen(R.x + HREG.w - 20, R.y + HREG.h - 20)), HC.regs.filter(r => r.home).every(R => hFogSeen(R.cx, R.cy))]")
t.check('the fog lies over the country, all but the home vale', r == [True, True, True, True] and far[3] is False, [r, far])
# how far a warden sees, from a square nobody has seen
SEE = """(([x, y, night, hawk]) => { const c = HU.cmd; HS.beasts.length = 0; for (const u of HU.list) if (u.b) u.gone = true;
  if (hawk) HS.beasts.push({ id: ++HS.bid, n: 'Kestrel', k: 'hawk', xp: 8, hp: 1, role: 'heel', tr: 0, w: 0, kl: 0, u: null, aw: 0 }); HWITCH.night = night ? HU.t + 9000 : 0;
  c.x = c.px = x; c.y = c.py = y; const n0 = HFOG.n; for (let i = 0; i < 31; i++) tick(); const n = HFOG.n - n0; HS.beasts.length = 0; for (const u of HU.list) if (u.b) u.gone = true; HWITCH.night = 0; return n; })"""
spots = t.js("""(() => { const out = []; for (const R of HC.regs) for (const fx of [.3, .5, .7]) for (const fy of [.3, .5, .7]) { const x = R.x + HREG.w * fx, y = R.y + HREG.h * fy;
  if (out.length >= 3 || R.home || !hInCountry(x, y, 600) || hFogSeen(x, y) || HC.wild.some(p => Math.hypot(p.x - x, p.y - y) < 500) || out.some(q => Math.hypot(q[0] - x, q[1] - y) < 1300)) continue;
  let clear = true; for (let a = 0; a < 6.3 && clear; a += .5) for (const d of [200, 400, 560]) if (hFogSeen(x + Math.cos(a) * d, y + Math.sin(a) * d * .83)) { clear = false; break; } if (clear) out.push([Math.round(x), Math.round(y)]); } return out; })()""")
if len(spots) == 3:
    a = t.pg.evaluate(SEE, [spots[0][0], spots[0][1], False, False]); b = t.pg.evaluate(SEE, [spots[1][0], spots[1][1], True, False]); c = t.pg.evaluate(SEE, [spots[2][0], spots[2][1], False, True])
    t.check('it draws back from you as you go; further with the night-eye draught in you, or a hawk at your shoulder', 40 < a and b > a * 1.6 and c > a * 2.2, [a, b, c])
else:
    t.check('three unseen places to look from', False, spots)
r = t.js("(() => { const R = HC.regs[%d]; hFogRegion(R); return [hFogSeen(R.x + 10, R.y + 10), hFogSeen(R.x + HREG.w - 10, R.y + HREG.h - 10), hFogSeen(R.cx, R.cy)]; })()" % far[0])
t.check('a region your scouts have mapped is seen whole', r == [True, True, True], r)

# ---------------- each kind of place ----------------
first = {}
for p in P: first.setdefault(p['boss'] or p['k'], p)
did = {}
def visit(k, night=.8):
    p = first[k]; lab = t.pg.evaluate(STAND, [p['id'], night]); t.shot('hearth_wild_%s.png' % k)
    return p, lab, t.js("[%s.wild[%d] | 0, HWILD.live[%d] ? HWILD.live[%d].units.filter(hAlive).length : 0]" % (W, p['id'], p['id'], p['id']))

lore0 = t.js("%s.lore.length" % W)
p, lab, st = visit('stones', .3)
t.check('the standing stones are found as you come near, and sleep by day', st[0] == 1 and lab == 'the stones sleep by day', [st, lab])
p, lab, st = visit('stones')
t.check('after dark they can be woken', lab == 'wake the stones', lab)
t.pg.evaluate(HOLD, 100)
r = t.js("[%s.wild[%d], %s.max, hEssMax(), %s.known.includes('frost')]" % (W, p['id'], W, W))
t.check('woken, they give up what was left on them (and no spell: there are none)', r == [2, 10, 70, False], r)
t.check('and a page of lore is kept', t.js("%s.lore.length" % W) > lore0 and 'stones' in t.js("%s.lore" % W), t.js("%s.lore" % W))
r = t.js("[TOWN.log.filter(e => e.text === HLORE.stones.d).length, HUI.toasts.concat(TOWN.log.map(e => ({ title: e.text, sub: '' }))).filter(q => /grimoire/i.test(q.title + ' ' + q.sub)).length]")
t.check('all of it to be read in the chronicle, and nothing names a book that is not there', r == [1, 0], r)

p, lab, st = visit('obelisk')
t.pg.evaluate(HOLD, 60)
t.check('an obelisk read teaches no rune now (28-witch.js HSPELL_ON): it is done with', lab == 'read the rune cut in it' and t.js("%s.wild[%d]" % (W, p['id'])) == 2 and 'kaun' not in t.js("%s.runes" % W), [lab, t.js("%s.runes" % W)])

p, lab, st = visit('hut')
t.pg.evaluate(HOLD, 55)
r = t.js("(() => { const q = [%s.wild[%d], %s.known.includes('familiar'), (%s.bag.root | 0) >= 2]; hNearScan(); return q.concat([HWD.near ? HWD.near.label : null]); })()" % (W, p['id'], W, W))
t.check("in the hedge-witch's hut, her grimoire: mandrake root, and no spell; and nothing to brew at her cauldron", lab == "take the hedge-witch's grimoire" and r[:3] == [2, False, True] and r[3] != 'brew at the cauldron', [lab, r])

for k, spell, what in (('crypt', 'leech', 'open the sarcophagus'), ('clearing', 'ward', "take the Ash Choir's grimoire"), ('shrine', None, 'open the reliquary')):
    p, lab, st = visit(k)
    t.check('the %s is kept: its keepers come out as you come near, and nothing is to be had while they stand' % k, st[1] >= 2 and lab != what, [st, lab])
    n = t.pg.evaluate(BEAT, p['id'])
    lab = t.pg.evaluate(STAND, [p['id'], .8])
    r = t.js("[%s.wday[%d] > 0, HWILD.live[%d] ? 1 : 0]" % (W, p['id'], p['id']))
    t.check('beaten, the %s is quiet, and what it kept can be had' % k, n >= 2 and r == [True, 0] and lab == what, [n, r, lab])
    t.pg.evaluate(HOLD, 80)
    r = t.js("[%s.wild[%d], %s.known.slice(), %s.runes.slice()]" % (W, p['id'], W, W))
    t.check('and is had' + (' (and no spell)' if spell else ' (and no rune now: no SOWILO)'), r[0] == 2 and (spell not in r[1] if spell else 'sowilo' not in r[2]), r)
    t.check('and its keepers do not come back', t.js("(() => { const u = HU.cmd; for (let i = 0; i < 120; i++) tick(); return HWILD.live[%d] ? 1 : 0; })()" % p['id']) == 0)

# (you fall among them and wake at home, and your soldiers fell the last of the keepers. DEBUG: the crypt made as it was
# before you came, its keepers out, the warden set down at home, and they felled by nobody's hand)
p = first['crypt']
t.js("(id => { delete %s.wday[id]; %s.wild[id] = 1; delete HWILD.live[id]; return 1; })(%d)" % (W, W, p['id']))
t.pg.evaluate(STAND, [p['id'], .8])
r = t.js("""(id => { const V = HWILD.live[id], n = V ? V.units.filter(hAlive).length : 0, u = HU.cmd; u.x = u.px = hMid() + 12; u.y = u.py = 186; TOWN.snap = 1; if (V) for (const o of V.units) if (hAlive(o)) hHit(null, o, 1e6);
  for (let i = 0; i < 90; i++) tick(); return [n, %s.wday[id] > 0, HWILD.live[id] ? 1 : 0]; })(%d)""" % (W, p['id']))
lab = t.pg.evaluate(STAND, [p['id'], .8])
r.append(t.js("HWILD.live[%d] ? HWILD.live[%d].units.filter(hAlive).length : 0" % (p['id'], p['id'])))
t.check('the last of its keepers felled while you are far off: it is quiet, and they are not all back when you come again', r[0] >= 2 and r[1:] == [True, 0, 0] and lab == 'open the sarcophagus', [r, lab])

p, lab, st = visit('tower')
n0 = t.js("HFOG.n"); seen0 = t.js("Object.keys(HS.seen).length")
t.pg.evaluate(HOLD, 70)
r = t.js("[%s.wild[%d], %s.known.includes('storm'), HFOG.n - %d, Object.keys(HS.seen).length - %d]" % (W, p['id'], W, n0, seen0))
t.check('the beacon on a ruined watchtower lit: the fog drawn back a long way about it (and no spell)', lab == 'climb the watchtower' and r[0] == 2 and not r[1] and r[2] > 150, [lab, r])

p, lab, st = visit('camp')
b0 = t.js("(%s.bag.ash | 0) + (%s.bag.root | 0)" % (W, W))
t.pg.evaluate(HOLD, 50)
t.check('a burned camp searched: a mandrake root (and no grave ash: 88-satchel.js hReagDead)', lab == 'search the ashes' and t.js("%s.wild[%d]" % (W, p['id'])) == 2 and t.js("(%s.bag.ash | 0) + (%s.bag.root | 0)" % (W, W)) == b0 + 1, lab)

p, lab, st = visit('cross', .3)
e0 = t.js("HS.stock.ember + HS.pack.ember")
p, lab2, st = visit('cross')
t.pg.evaluate(HOLD, 70)
r = t.js("[%s.wild[%d] | 0, HS.stock.ember + HS.pack.ember]" % (W, p['id']))
t.check('the crossroads shrine asks nothing, by day or after dark (its bargain was a curse and a rune: nothing uses them now)', lab != 'an empty dish' and lab2 != 'leave three ember in the dish' and r[0] < 2 and r[1] == e0, [lab, lab2, r])

c = first['cache']
p, lab, st = visit('cache')
t.pg.evaluate(HOLD, 60)
t.check('a cache is found only by whoever stands on it, and dug up', st[0] == 1 and lab == 'dig up the cache' and t.js("%s.wild[%d]" % (W, c['id'])) == 2, [st, lab])

# ---------------- the great ones ----------------
p, lab, st = visit('baron')
r = t.js("(() => { const V = HWILD.live[%d], b = V && V.units[0]; return b ? [b.bk, b.boss, HWITCH.boss === b] : null; })()" % p['id'])
t.check('the Hollow Baron is at home in his hall, and his name and wounds go across the top', r == ['baron', 1, True], r)
r = t.js("""(() => { const b = HWILD.live[%d].units[0], i0 = HS.stock.iron; hWound(b, 1e6, HU.cmd, 'edge'); for (let i = 0; i < 400; i++) tick(); return [HS.witch.wild[%d], HS.stock.iron > i0 || HS.stock.iron >= hCap(), HS.witch.known.includes('dread'), HS.witch.runes.includes('ehwaz'), HWITCH.boss]; })()""" % (p['id'], p['id']))
t.check('killed, his hoard goes home (no spell, and no rune now: no EHWAZ)', r == [2, True, False, False, None], r)
for k in ('gristle', 'king'):
    p, lab, st = visit(k)
    t.check('and %s is at home in hers' % k if k == 'gristle' else 'and the Barrow King in his', st[1] == 1, st)

# ---------------- what was found ----------------
r = t.js("""(() => { const found = HC.wild.filter(p => HS.witch.wild[p.id]).length, dots = []; hWildMini((at, col, r) => dots.push(col), (x, y) => [x, y]); return [found, dots.length]; })()""")
t.check('every place found is marked on the corner map', r[0] >= 13 and r[0] == r[1], r)
r = t.js("%s.lore.slice()" % W)
t.check('and each gave its page of lore', len(r) >= 12 and all(k in r for k in ('stones', 'hut', 'crypt', 'tower', 'baron')), r)
t.js("hGrimOpen('lore'); render(1); render(1)"); t.shot('hearth_wild_lore.png'); t.js("closeUI()")

# ---------------- kept ----------------
r = t.js("""(() => { const q = () => JSON.stringify([HS.witch.wild, HS.witch.wday, HS.witch.lore]), a = q(), f = Array.from(HFOG.bits).join(''), d = JSON.parse(JSON.stringify(hearthSave()));
  hearthLoad(d); hearthBegin(false); for (let i = 0; i < 30; i++) tick(); return [a === q(), f === Array.from(HFOG.bits).join(''), d.witch.fog.length, OOPS.n, 4 * Math.ceil(Math.ceil(HFOG.cw * HFOG.ch / 8) / 3)]; })()""")
t.check('written down and read back: the places as they were left, and the fog to the square (a bit to a square)', r[0] and r[1] and r[2] == r[4] < 3400 and r[3] == 0, r)
r = t.js("""(() => { const d = JSON.parse(JSON.stringify(hearthSave())); d.witch.fog = ''; d.seen = {}; for (const R of HC.regs) if (R.ring === 1) d.seen[R.id] = 1; hearthLoad(d); hearthBegin(false); tick();
  const R1 = HC.regs.find(r => r.ring === 1), R2 = HC.regs.find(r => r.ring === 2 && !hFogSeen(r.cx, r.cy)); return [hFogSeen(R1.cx, R1.cy), !!R2]; })()""")
t.check('a town from before there was fog: what it had already seen is seen, and the rest is under it', r == [True, True], r)

# ---------------- the air ----------------
for bio, k, what in (('fen', 0, 'mist on the marsh'), ('ash', 1, 'ash blowing over the borderlands'), ('wood', 2, 'fireflies in the pinewood')):
    R = t.js("(() => { const R = HC.regs.find(r => r.bio === '%s' && !r.home); return R ? [R.cx, R.cy] : null; })()" % bio)
    if not R:
        continue
    n = t.js("""(() => { const u = HU.cmd; HBESTS.t = 1e12; for (const o of HU.list) if (o.team !== 0) o.gone = true; u.x = u.px = %d; u.y = u.py = %d; u.hp = u.maxhp; u.inv = 1e6; u.st = 'idle'; HWD.fall = 0;
      G.clock = .8; TOWN.camX = u.x; TOWN.camY = u.y; TOWN.snap = 1; for (let i = 0; i < 240; i++) { tick(); render(1); } return HAIR.n.slice().concat([hRegAt(u.x, u.y).bio]); })()""" % (R[0], R[1]))
    t.shot('hearth_wild_air_%s.png' % bio)
    t.check('after dark, %s' % what, n[k] > 0, n)
t.done()
