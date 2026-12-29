# The sanctuary about the cold hearth: the places a warden starts out from, laid out with the country (a signpost on the
# road toward the nearest outlaws' camp, a cold border brazier on the street's verge, a ruined watchtower, a fallen forge
# with an iron outcrop above it, a grove of old timber with a woodsman's block, a runic shrine); what is done at each
# (the sign read, the brazier rekindled into one of the town's braziers, the tower and the forge repaired, iron smelted,
# the cut timber taken, the shrine knelt at (no rune now: it closes your wounds) and its blessing asked); the palisade scouted; the three goals of
# the start (a woodcutter's lodge, the brazier, the palisade) in their places among the others; and all of it kept.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

# stand by a place (dx, dy from it), the view on it; a frame drawn every tick. Returns what E would do there
STAND = """([k, dx, dy]) => { const p = hSanctAt(k), u = HU.cmd; if (!p) return '-'; u.x = u.px = p.x + dx; u.y = u.py = p.y + dy; HWD.reg = hRegAt(u.x, u.y).id; u.hp = u.maxhp; u.inv = 1e6; u.st = 'idle'; u.flee = 0;
  TOWN.camX = p.x; TOWN.camY = p.y; TOWN.snap = 1; G.bannerQ.length = 0; G.banner = null; for (let i = 0; i < 20; i++) { tick(); render(1); } hNearScan(); return HWD.near ? HWD.near.label : null; }"""
# E held for n ticks
HOLD = """(n => { keys.KeyE = true; pressed.KeyE = true; tick(); pressed.KeyE = false; for (let i = 0; i < n; i++) tick(); keys.KeyE = false; render(1); })"""
Q = "HS.sanct"
# the banners showing and waiting to be shown
BAN = "[G.banner && G.banner.text].concat(G.bannerQ.map(b => b.text))"

t = Town()
t.js("HS.fire = 1; HS.fuel = 1; HS.witch.told.bolt = 1; HBESTS.t = 1e12; HS.nextRaid = 1e12; HS.come = 1e12; G.clock = .35"); t.step(10)

# ---------------- laid out with the country ----------------
P = t.js("HC.sanct.list.map(p => ({ k: p.k, x: p.x, y: p.y, r: p.r, town: p.town }))")
ks = sorted(p['k'] for p in P)
t.check('the sanctuary has its eight places', ks == sorted(['sign', 'oldfire', 'watch', 'smithy', 'outcrop', 'runes', 'camp', 'overlook']), ks)
r = t.js("""(() => { const mid = hMid(), bad = [], L = HC.sanct.list; for (const p of L) { const k = HC.k[hTileOf(p.x, p.y)];
  if (k === HK.water || k === HK.road || k === HK.bridge || k === HK.rock || k === HK.wood) bad.push(['ground', p.k, k]); if (!!p.town !== !!hInTown(p.x - mid, p.y)) bad.push(['town', p.k]);
  for (const s of HC.sites) if (Math.hypot(s.x - p.x, s.y - p.y) < s.r + p.r) bad.push(['site', p.k, s.id]); for (const q of HC.wild || []) if (Math.hypot(q.x - p.x, q.y - p.y) < q.r + p.r) bad.push(['wild', p.k, q.id]);
  for (const q of L) if (q !== p && Math.hypot(q.x - p.x, q.y - p.y) < q.r + p.r) bad.push(['each', p.k, q.k]); } return bad; })()""")
t.check('each on open ground, the cold brazier alone in the town, none on another place', r == [], r)
r = t.js("""(() => { const mid = hMid(), cm = hSanctCamp(), sd = HC.sanct.side, at = k => hSanctAt(k); return [!!cm && cm.kind, Math.sign(cm.x - mid) === sd, Math.sign(at('sign').x - mid) === sd, Math.sign(at('watch').x - mid) === sd, Math.sign(at('smithy').x - mid) === -sd,
  HC.nodes.filter(n => n.sanct && n.k === 'log').length, HC.nodes.filter(n => n.sanct && n.k === 'ore').length, !!HC.sanct.grove]; })()""")
t.check('the signpost and the watchtower on the side of the nearest outlaws\' camp, the forge on the other; logs at the grove\'s edge, ore at the outcrop', r[:5] == ['camp', True, True, True, True] and r[5] >= 3 and r[6] >= 2 and r[7], r)
r = t.js("""(() => { const g = HC.sanct.grove, C = HC, cx = (g.x - C.x0) >> 8, cy = (g.y - C.y0) >> 8; let n = 0, big = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const e of hThings(cx + a, cy + b))
  if (hSanctGrove(e[1], e[0])) { n++; if (e[2] === 'wild' && (e[3] === 12 || e[3] === 13)) big++; } return [n, big]; })()""")
t.check('the grove of old timber stands thick with giants', r[0] > 20 and r[1] > r[0] * .25, r)
r = t.js("""(() => { const out = []; for (const p of HC.sanct.list) { const C = HC, cx = (p.x - C.x0) >> 8, cy = (p.y - C.y0) >> 8; let n = 0;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const e of hThings(cx + a, cy + b)) if ((e[2] === 'wild' && e[3] <= 5 || e[2] === 'wild' && e[3] >= 12 && e[3] <= 14) && Math.hypot(e[1] - p.x, e[0] - p.y) < p.r * .8) n++; if (n) out.push([p.k, n]); } return out; })()""")
t.check('no tree stands in any of them', r == [], r)
# (a second world, and a third: the sanctuary is laid out in every one. The last two are worlds whose outcrop finds no room
# where it belongs: it is laid further off, with its ore)
r = t.js("""(() => { const seed = SEED, out = []; for (const s of [7, 31, 777, 161272, 557222]) { SEED = s; HC.key = null; hearthBegin(false); out.push(HC.sanct.list.map(p => p.k).sort().join() + (HC.nodes.filter(n => n.sanct && n.k === 'ore').length >= 2 ? '' : ' no ore')); } SEED = seed; HC.key = null; hearthBegin(false); return out; })()""")
t.check('every world has the whole of it', all(x == ','.join(sorted(['sign', 'oldfire', 'watch', 'smithy', 'outcrop', 'runes', 'camp', 'overlook'])) for x in r), r)
t.js("HS.fire = 1; HS.fuel = 1; HS.witch.told.bolt = 1; HBESTS.t = 1e12; HS.nextRaid = 1e12; HS.come = 1e12; G.clock = .35"); t.step(5)

# ---------------- the goals of the start ----------------
G0 = """(() => { const g = hGoal(); return g ? g.t : null; })()"""
t.js("HS.lots = {}; HS.fire = 1; HS.stock.wood = 0; hDirty()")
put = lambda k, x: t.js("(() => { HS.lots['%s'] = { k: '%s', lv: 1, up: 0, b: 0, seed: 3, acc: 0, x: hMid() + %d, y: 230 }; hDirty(); })()" % (k, k, x))
put('house', -200); put('store', -150)
g1 = t.js(G0); w1 = t.js("hGoal().s")
put('lumber', -100); put('farm', -50)
g2 = t.js(G0)
t.js("HS.fire = 2"); g3 = t.js(G0); s3 = t.js("hGoal().s")
t.check("the first of them: a woodcutters' camp (as the BUILD list names it), for the old timber of the grove", g1 == "BUILD A WOODCUTTERS' CAMP" and 'grove' in w1, [g1, w1])
t.check('a campfire, then the cold brazier rekindled', g2 == 'RAISE THE HEARTH TO A CAMPFIRE' and g3 == 'REKINDLE THE BORDER BRAZIER' and 'cold brazier' in s3, [g2, g3, s3])

# ---------------- the signpost ----------------
# (nothing is scouted by coming near it while the signpost is read: a world may lay the signpost within reach of the
# palisade, as seed 119 of the first 120 does, 405 px from its middle with the reach 420. There, standing by it scouted
# the palisade and put its land on the map before the sign was read, and the goal of scouting it, below, was passed by.
# The rule itself, near enough and no nearer, is tested on its own at the end)
t.js("window.SANCT_TICK = hSanctTick; window.hSanctTick = () => {}; 0")
lab = t.js("(%s)(['sign', 0, 14])" % STAND)
t.check('by the signpost, it can be read', lab == 'read the signpost', lab)
cm = t.js("(() => { const cm = hSanctCamp(); return [cm.reg, !!HS.seen[cm.reg], hFogSeen(cm.x, cm.y)]; })()")
# (a short press. Where the world has dealt something that takes a hold in reach of the signpost, wood to cut, a hold
# is for that and the signpost is read as the key comes up: so two ticks go by after it, before the look)
t.js("(%s)(4)" % HOLD); t.step(2)
r = t.js("[%s.sign, !!HS.seen[hSanctCamp().reg], hFogSeen(hSanctCamp().x, hSanctCamp().y), %s]" % (Q, BAN))
t.check('read, it names the road and puts the outlaws\' camp on the map', r[0] == 1 and r[1] and r[2] and any((b or '').startswith('THE ROAD TO') for b in r[3]), [cm, r])
t.js("window.hSanctTick = SANCT_TICK; 0")

# ---------------- the cold brazier ----------------
t.js("HS.fire = 1")
lab = t.js("(%s)(['oldfire', 0, 12])" % STAND)
t.check('the cold brazier waits for a campfire', lab == 'the brazier wants a campfire at the hearth first', lab)
t.js("HS.fire = 2"); t.step(12); t.js("HS.stock.wood = 0; HS.pack.wood = 0")   # (the wider light brings in what lay in it first: 15-warden.js hNodeGrown)
lab = t.js("(%s)(['oldfire', 0, 12])" % STAND)
t.check('and then for its wood', lab == 'rekindle the brazier: wants 4 wood', lab)
t.js("HS.stock.wood = 30")
lab = t.js("(%s)(['oldfire', 0, 12])" % STAND)
before = t.js("[Object.values(HS.lots).filter(L => L.k === 'brazier').length, hKindWhy('brazier', false), (() => { const p = hSanctAt('oldfire'); return hOnClaim(p.x + Math.sign(p.x - hMid()) * 90, p.y + 30); })()]")
t.js("(%s)(60)" % HOLD)
r = t.js("""(() => { const p = hSanctAt('oldfire'), B = Object.values(HS.lots).filter(L => L.k === 'brazier'); return [%s.lit, B.length, B.length && B[0].lv, B.length && B[0].x === p.x && B[0].y === p.y, Math.floor(HS.stock.wood), hOnClaim(p.x + Math.sign(p.x - hMid()) * 90, p.y + 30), %s, hKindWhy('brazier', false), hGoal().t]; })()""" % (Q, BAN))
t.check('rekindled: four wood, and it is one of the town\'s braziers where it stood, lit', lab == 'rekindle the brazier (4 wood)' and r[0] == 1 and r[1] == 1 and r[2] == 1 and r[3] and r[4] == 26, [lab, before, r])
t.check('its light claims the ground about it', before[2] is False and r[5] is True and 'THE BORDER BRAZIER BURNS' in r[6], [before, r])
t.check('and it is over and above the braziers the fire keeps: one more may still be lit', r[7] == '', r)
t.check('the goal goes on past it', r[8] != 'REKINDLE THE BORDER BRAZIER', r[8])
lab = t.js("(%s)(['oldfire', 0, 12])" % STAND)
t.check('nothing more to do at it', lab is None or 'rekindle' not in lab, lab)

# ---------------- the palisade, as a goal ----------------
put('mason', 50)
r = t.js("[hGoal().t, hGoal().s]")
t.check('after a stonecutters\' yard: scout the outlaws\' palisade, the signpost pointing the way', r[0] == 'SCOUT THE BANDIT PALISADE' and 'signpost' in r[1], r)

# ---------------- the watchtower ----------------
t.js("HS.stock.wood = 0; HS.stock.stone = 0; HS.pack.wood = 0; HS.pack.stone = 0")
lab = t.js("(%s)(['watch', 0, 14])" % STAND)
t.check('the old watchtower wants wood and stone to repair', lab == 'repair the watchtower: wants 14 wood, 8 stone', lab)
t.js("HS.stock.wood = 20; HS.stock.stone = 20")
spot0 = t.js("[hSanctWatch(), hSpot ? hSpot() : null]")
t.js("(%s)(['watch', 0, 14])" % STAND); t.js("(%s)(100)" % HOLD)
r = t.js("[%s.watch, hSanctWatch(), Math.floor(HS.stock.wood), Math.floor(HS.stock.stone), %s, hSpot ? hSpot() : null, HWD.near && HWD.near.label]" % (Q, BAN))
t.check('repaired: it costs what it said, and it sees a raid as far as a watch platform', r[0] == 1 and r[1] and r[2] == 6 and r[3] == 12 and 'THE WATCHTOWER STANDS' in r[4] and (r[5] or 0) >= 1700 > (spot0[1] or 0), [spot0, r])
lab = t.js("(%s)(['watch', 0, 14])" % STAND)
t.check('and you can look out from it', lab == 'look out from the watchtower', lab)

# ---------------- the forge and the outcrop ----------------
t.js("HS.stock.wood = 0; HS.stock.stone = 0")
lab = t.js("(%s)(['smithy', 0, 14])" % STAND)
t.check('the fallen forge wants wood and stone', lab == 'repair the forge: wants 10 wood, 12 stone', lab)
t.js("HS.stock.wood = 20; HS.stock.stone = 20"); t.js("(%s)(['smithy', 0, 14])" % STAND); t.js("(%s)(100)" % HOLD)
r = t.js("[%s.smithy, %s, Math.floor(HS.stock.wood), Math.floor(HS.stock.stone)]" % (Q, BAN))
t.check('repaired', r[0] == 1 and 'THE FORGE IS LIT AGAIN' in r[1] and r[2:] == [10, 8], r)
t.js("HS.stock.ore = 0; HS.pack.ore = 0")
lab = t.js("(%s)(['smithy', 0, 14])" % STAND)
t.check('it smelts ore into iron', lab == 'smelt iron: wants 2 ore, 1 wood', lab)
t.js("HS.stock.ore = 6; HS.stock.iron = 0; HS.pack.iron = 0"); t.js("(%s)(['smithy', 0, 14])" % STAND); t.js("(%s)(200)" % HOLD)
r = t.js("[Math.floor(HS.stock.ore), Math.floor(HS.stock.iron + (HS.pack.iron || 0)), Math.floor(HS.stock.wood)]")
t.check('held, it goes on while the ore lasts: six ore, three iron', r == [0, 3, 7], r)
r = t.js("(() => { const o = hSanctAt('outcrop'); return HC.nodes.filter(n => n.sanct && n.k === 'ore').map(n => Math.round(Math.hypot(n.x - o.x, n.y - o.y))); })()")
t.check('ore lies at the outcrop\'s foot', len(r) >= 2 and all(d < 130 for d in r), r)

# ---------------- the woodsman's block ----------------
lab = t.js("(%s)(['camp', 16, 14])" % STAND)
w0 = t.js("Math.floor(HS.stock.wood + HS.pack.wood)")
t.js("(%s)(50)" % HOLD)
r = t.js("[%s.timber, Math.floor(HS.stock.wood + HS.pack.wood)]" % Q)
t.check('the cut timber at the woodsman\'s block, taken once', lab == 'take the cut timber (+8 wood)' and r == [1, w0 + 8], [lab, w0, r])
lab = t.js("(%s)(['camp', 16, 14])" % STAND)
t.check('and gone', lab is None or 'timber' not in lab, lab)

# ---------------- the runic shrine ----------------
lab = t.js("(%s)(['runes', 0, 14])" % STAND)
r0 = t.js("[HS.witch.runes.length, Math.floor(HS.witch.ess)]")
t.js("HS.witch.ess = 0; HU.cmd.hp = 5"); t.js("(%s)(70)" % HOLD)
r = t.js("[%s.runes, HS.witch.runes.length, HU.cmd.hp === HU.cmd.maxhp, %s.bless === hTownDay()]" % (Q, Q))
t.check('knelt at, the runic shrine teaches no rune now (28-witch.js HSPELL_ON): it closes your wounds', lab == 'kneel at the runic shrine' and r[0] == 1 and r[1] == r0[0] and r[2] and r[3], [lab, r0, r])
lab = t.js("(%s)(['runes', 0, 14])" % STAND)
t.check('and blesses once a day', lab == 'the shrine has blessed you today', lab)
t.js("%s.bless = 0; HU.cmd.hp = 5" % Q)
lab = t.js("(%s)(['runes', 0, 14])" % STAND); t.js("HU.cmd.hp = 5"); t.js("(%s)(50)" % HOLD)
r = t.js("[HU.cmd.hp === HU.cmd.maxhp, %s.bless === hTownDay()]" % Q)
t.check('the next day, its blessing mends you', lab == "ask the shrine's blessing" and r == [True, True], [lab, r])

# ---------------- the overlook: the palisade scouted from a cairn this side of it, with no fight ----------------
t.js("%s.scout = 0; HS.told.scoutHome = 0" % Q)
# (only the palisade's own garrison is asked about: a band of the roads that happens by the overlook (49-wayside.js) is sent
# off first, and no more come while the stakes are counted. Sending them off leaves dens and barrows near by quiet, and each
# is proclaimed so in the same breath: three of those ahead of it, and the scouting's own banner would be let go (its line
# is then news). So the scouting is given a clear stage: what it says is what is asked about; what is up and waiting is
# told last)
t.js("(() => { window.hWayTick = () => {}; const p = hSanctAt('overlook'); for (const o of HU.list) if (o.team !== 0 && o.site === undefined && !o.dead && Math.hypot(o.x - p.x, o.y - p.y) < 900) o.gone = true; return 1; })()")
r = t.js("""(() => { const p = hSanctAt('overlook'), cm = hSanctCamp(), B = BALANCE_CONFIG.sanctuary.overlook, d = Math.hypot(p.x - cm.x, p.y - cm.y), u = HU.cmd; u.x = u.px = p.x; u.y = u.py = p.y + 14; u.inv = 1e6; TOWN.ask = null; TOWN.place = null; TOWN.sel = null; G.bannerQ.length = 0; G.banner = null;
  if (!window.__scoutStage) { window.__scoutStage = 1; const f0 = hSanctScouted; hSanctScouted = function () { G.bannerQ.length = 0; G.banner = null; return f0.apply(this, arguments); }; }
  for (let i = 0; i < 20; i++) tick(); hNearScan();
  const lab = HWD.near && HWD.near.label, aw0 = hFoeAware(u, 200); pressed.KeyE = true; keys.KeyE = true; tick(); pressed.KeyE = false; for (let i = 0; i < 90 && !%s.scout; i++) tick(); keys.KeyE = false; tick();
  const K = HC.castles && HC.castles[cm.id], wall = K ? Math.round(Math.max(K.x0 - p.x, p.x - K.x1, K.yN - p.y, p.y - K.yS)) : Math.round(d - cm.r), aw = (aw0 ? 1 : 0) + (hFoeAware(u, 200) ? 1 : 0), who = HU.list.filter(q => q.team !== 0 && !q.dead && Math.hypot(q.x - u.x, q.y - u.y) < 240).map(q => [q.pk || q.kind, Math.round(Math.hypot(q.x - u.x, q.y - u.y)), q.st, q.tgt === u ? 1 : 0, q.sq && q.sq.wb ? q.sq.wb.st : '-', q.site]);
  const B2 = [G.banner].concat(G.bannerQ).find(b => b && b.text === 'THE PALISADE, SCOUTED'); return [Math.round(d), B.at, lab, aw, %s.scout, B2 && B2.sub, hGoal().t, u.hp === u.maxhp, wall, B.wall, who, [G.banner && G.banner.text, G.bannerQ.map(b => b.text)]]; })()""" % (Q, Q))
t.check('the overlook stands about overlook.at this side of the palisade (never nearer; a little further where the country is crowded), and there the stakes are counted (on coming, or on E)', r[1] - 60 <= r[0] <= r[1] + 280 and ('count the stakes' in (r[2] or '') or 'look toward' in (r[2] or '')), r)
t.check('the palisade is scouted from it without a fight (no foe awake to the warden, on coming or after, and no blow taken); the word says how many and to come back with soldiers', r[3] == 0 and r[4] == 1 and r[7] and 'soldiers' in (r[5] or ''), r)
t.check('the overlook stands well outside the stakes, so the men at the gate are some way off', r[8] >= r[9], r)
t.check('and the task turns homeward', 'HOME' in (r[6] or '') or r[6] != 'SCOUT THE BANDIT PALISADE', r[6])
# ---------------- the palisade, scouted ----------------
# (a world may lay the woodsman's block or the shrine within sight of the palisade, so the steps above may have scouted it
# already; the rule itself, near enough and no nearer, is tested on its own)
t.js("%s.scout = 0" % Q)
r = t.js("""(() => { const cm = hSanctCamp(), K = hCastleOf(cm), cx = K ? K.x : cm.x, cy = K ? (K.yN + K.yS) / 2 : cm.y, u = HU.cmd; u.x = u.px = cx + 600; u.y = u.py = cy; for (let i = 0; i < 40; i++) tick(); const a = %s.scout;
  u.x = u.px = cx + 380; u.y = u.py = cy; u.inv = 1e6; G.bannerQ.length = 0; G.banner = null; for (let i = 0; i < 400 && !%s.scout; i++) tick(); const B = [G.banner].concat(G.bannerQ).find(b => b && b.text === 'THE PALISADE, SCOUTED'); return [a, %s.scout, B && B.text, B && B.sub, hGoal().t]; })()""" % (Q, Q, Q))
t.check('the palisade scouted only near enough to count its stakes', r[0] == 0 and r[1] == 1 and r[2] == 'THE PALISADE, SCOUTED' and 'soldiers' in (r[3] or ''), r)
t.check('and the goal goes on past it', r[4] != 'SCOUT THE BANDIT PALISADE', r[4])

# ---------------- kept ----------------
r = t.js("""(() => { const a = JSON.stringify(HS.sanct), d = JSON.parse(JSON.stringify(hearthSave())); hearthLoad(d); hearthBegin(false); for (let i = 0; i < 20; i++) tick();
  return [a, JSON.stringify(HS.sanct), hSanctWatch(), Object.values(HS.lots).filter(L => L.k === 'brazier').length]; })()""")
t.check('all of it kept with the world', r[0] == r[1] and r[2] and r[3] == 1, r)
r = t.js("""(() => { const d = JSON.parse(JSON.stringify(hearthSave())); delete d.sanct; hearthLoad(d); hearthBegin(false); return [JSON.stringify(HS.sanct), HC.sanct.list.length]; })()""")
t.check('a world saved before the sanctuary finds it as it was on the first morning', r[0] == json.dumps({'sign': 0, 'lit': 0, 'watch': 0, 'smithy': 0, 'runes': 0, 'bless': 0, 'timber': 0, 'scout': 0}, separators=(',', ':')) and r[1] == 8, r)

# ---------------- seen ----------------
for k in ['sign', 'oldfire', 'watch', 'smithy', 'runes', 'camp']:
    t.js("(%s)(['%s', 70, 30])" % (STAND, k)); t.js("G.banner = null; G.says = []; TOWN.feed = []; render(1)")
    t.shot('hearth_sanct_%s.png' % k)
t.done()
