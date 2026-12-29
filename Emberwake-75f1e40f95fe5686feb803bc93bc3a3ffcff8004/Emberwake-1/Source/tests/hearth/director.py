# The raid director (brief 4, phase 1: item 1.7). A gap you can recover in, no raid on a beaten army, rivals who take
# turns, no snowball, a rival cowed by a crushing defeat, a cooldown per rival in days, a stretched gap when only one
# rival can raid, staggered truces that never end during a raid, a breather after a raid, a downed lord who sits out, one
# raid a night, a quiet eve before the moon, the first raid announced. Read back: the HUD's quiet strip and each rival's
# rest in words on the war table. Then a day and a half of the director left to itself, with raids resolved on arrival.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

# a raid of this kind from a rival, by name, on your doorstep at once
RAID = """((k, ri) => { const S = HS; S.raid = null; for (const r of S.rivals) { r.cd = 0; r.truce = 0; r.out = 0; r.cowed = 0; } for (let i = 3; i < 9; i++) delete HU.truce[i]; const R = hRaidStart(k, ri || 0); if (!R) return null;
  for (const g of R.groups) { g.wait = 0; g.x = hGateX(g.side) + g.side * 300; g.y = 184; g.pi = g.pts.length; } for (let i = 0; i < 40 && R.st !== 'on'; i++) tick(); return [R.k, R.n0, R.st, R.units.length, R.ri]; })"""
# every raider dead where they stand, then the raid told
KILLALL = "(() => { const R = HS.raid; if (!R) return 0; let n = 0; for (const u of R.units) if (hAlive(u)) { u.hp = 0; hFell(u, HU.cmd); n++; } for (let i = 0; i < 40; i++) tick(); return n; })()"
END = "!HS.raid || HS.raid.st === 'end'"

t = Town()
t.grow(); t.step(200)
t.js("HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; HS.witch.told.bolt = 1; for (const a of HS.army) a.tr = 0; HS.lit = 1; HS.raids = 1; HS.day = Math.max(HS.day, 3); for (let i = 0; i < 60; i++) tick(); TOWN.report = null; TOWN.repq = []; TOWN.ask = null")
P = t.js("BALANCE_CONFIG.raid.pace"); E = t.js("BALANCE_CONFIG.econ.rival")
t.check('the director has its numbers in BALANCE_CONFIG.raid.pace, and breaking a raid never makes the rival stronger', all(k in P for k in ('gap', 'sackRest', 'rivalCd', 'soloStretch', 'cowed', 'fitHalf', 'probeN', 'lordDown', 'nightCap', 'moonQuiet', 'breather', 'firstDay')) and E['beaten'] <= 0 and E['won'] <= .5, (P, E))

# ---------------- the gap ----------------
gaps = t.js("(() => { for (const r of HS.rivals) { r.truce = 0; r.out = 0; r.cowed = 0; } const out = []; for (let i = 0; i < 60; i++) out.push(hRaidGap()); return out; })()")
t.check('at least three quarters of a day passes between one raid and the next', min(gaps) >= 27000 and max(gaps) <= 36000 * 1.2, (min(gaps), max(gaps)))
solo = t.js("(() => { HS.rivals[1].truce = 99; HS.rivals[2].truce = 99; const out = []; for (let i = 0; i < 30; i++) out.push(hRaidGap()); HS.rivals[1].truce = 0; HS.rivals[2].truce = 0; return out; })()")
t.check('with two rivals at peace the gap stretches: at most one raid a day from the third', min(solo) >= 36000 * 1.4, (min(solo), max(solo)))

# ---------------- rotation: never twice in a row while another can, never three times ----------------
rot = t.js("(() => { const L = HS.rivals; for (const r of L) { r.cd = 0; r.truce = 0; r.cowed = 0; } HS.lastRi = 0; HS.lastN = 1; const a = []; for (let i = 0; i < 40; i++) a.push(L.indexOf(hRaidPick(L))); HS.lastN = 2; L[1].truce = 99; L[2].truce = 99; const b = hRaidPick(L); L[1].truce = 0; L[2].truce = 0; HS.lastN = 1; const c = []; for (let i = 0; i < 20; i++) c.push(L.indexOf(hRaidPick(L))); L[1].truce = 99; L[2].truce = 99; const d = L.indexOf(hRaidPick(L)); L[1].truce = 0; L[2].truce = 0; return [a, b, c, d]; })()")
t.check('the rival who came last never comes next while another can', all(i != 0 for i in rot[0]) and all(i != 0 for i in rot[2]), rot[0][:10])
t.check('no rival raids three times in a row, even when the others cannot', rot[1] is None, rot[1])
t.check('when only one rival can raid and has come once, they may come again', rot[3] == 0, rot[3])
lone = t.js("(() => { const L = HS.rivals, k = [HS.lastRi, HS.lastN, HS.raids], out = []; L[1].out = 1; L[2].out = 1; for (let i = 0; i < 6; i++) { HS.lastRi = 0; HS.lastN = i + 1; HS.raids = i + 1; const p = hRaidPick(L), N = hNextRaid(); out.push([p ? L.indexOf(p) : -1, N ? L.indexOf(N.r) : -1]); } L[1].out = 0; L[2].out = 0; [HS.lastRi, HS.lastN, HS.raids] = k; return out; })()")
t.check("with the two others' halls taken, the last warden left goes on coming, raid after raid (they came twice, and never more), and the war table names them", all(p == [0, 0] for p in lone), lone)

# ---------------- no raid on a beaten army ----------------
abed = t.js("(() => { HS.army.forEach((a, i) => { a.w = i < 4 ? 20000 : 0; }); const why = hRaidWhy(); HS.nextRaid = 1; const seen = []; for (let k = 0; k < 6; k++) { HS.nextRaid = 1; for (let i = 0; i < 80; i++) tick(); if (HS.raid) { seen.push(HS.raid.n0); for (const u of HS.raid.units) u.gone = true; for (const g of HS.raid.groups) g.st = 'out'; HS.raid.st = 'end'; HS.raid = null; } } const feed = TOWN.feed.map(f => f.text).filter(s => /scouts watch your (gate|fire)/.test(s)).length;   /* (your fire, where no wall has a gate in it) */ for (const a of HS.army) a.w = 0; return [why, seen, feed]; })()")
t.check('while half the army lies abed the reason is read, and no raid starts: a sighting, or a probe of two at the most', abed[0] == 'abed' and all(n <= P['probeN'] for n in abed[1]) and (abed[2] >= 1 or len(abed[1]) >= 1), abed)
t.js("TOWN.report = null; TOWN.repq = []; TOWN.ask = null; G.banner = null; G.bannerQ.length = 0; HS.nextRaid = 1e12")

# (a king's town: he takes on one a morning at most, and nobody may do it for him. With few enough of them left they are let be)
king = t.js("""(() => { const S = HS, was = [S.throne, S.army, S.folk, S.rest, S.nightN]; S.rest = 0; S.nightN = 0; S.army = S.army.slice(0, 1); S.army[0].w = 0; S.army[0].aw = 0; while (S.folk.length < 12) S.folk = S.folk.concat(was[2]); S.throne = { on: 0 }; const a = hRaidWhy(); S.throne = { on: 1 }; const b = hRaidWhy(), n = Math.min(hArmyCap(), Math.floor((S.folk.length + 1) * HKK().rule.army)); while (S.army.length < Math.ceil(n * BALANCE_CONFIG.raid.pace.fitHalf)) S.army = S.army.concat([Object.assign({}, S.army[0], { u: null })]); const c = hRaidWhy(); [S.throne, S.army, S.folk, S.rest, S.nightN] = was; return [a, b, c, n]; })()""")
t.check("a king's town with fewer than half the soldiers its king means to keep is let alone; your own town, with one soldier and that one fit, is not", king[3] >= 3 and king[0] != 'abed' and king[1] == 'abed' and king[2] != 'abed', king)

# ---------------- a sack: a rest, a bounded gain that fades ----------------
sack = t.js("(() => { const rv = HS.rivals[0], s0 = rv.str; const R = (%s)('assault', 0); if (!R) return null; HS.raid.sacked = 1; for (const u of HS.raid.units) { u.gone = true; } for (const g of HS.raid.groups) g.st = 'out'; hRaidEnd(HS.raid); return [s0, rv.str, HS.rest, rv.cd, hRaidWhy(), rv.fade]; })()" % RAID)
t.check('a sack gains the rival at most half a point of strength, and the gain is marked to fade', sack is not None and sack[1] - sack[0] <= .5 + 1e-9 and sack[5] > 0, sack)
t.check('after a sack no raid comes for a day: the rest is set, the rival waits a day and a half, and the reason reads so', sack is not None and sack[2] == P['sackRest'] and sack[3] >= 1.5 * 36000 - 1 and sack[4] == 'rest', sack)
fade = t.js("(() => { const rv = HS.rivals[0], s0 = rv.str, f0 = rv.fade; HS.rivals.forEach(r => { r.truce = 0; }); const rnd = Math.random; Math.random = () => .99; hNewDay(hTownDay() + 1); Math.random = rnd; return [s0, rv.str, f0, rv.fade]; })()")
t.check("the sack's gain fades at the next dawn", fade[3] < fade[2] and abs((fade[1] - fade[0]) - (E['day'] - E['fadeDay'])) < .01, fade)
hud = t.js("(() => { let hit = ''; const o = textC; window.textC = function (c, s) { if (typeof s === 'string' && s.indexOf('RAIDS:') >= 0) hit = s; return o.apply(this, arguments); }; render(1); window.textC = o; return [hit, hRaidHud(document.createElement('canvas').getContext('2d'), 30)]; })()")
t.check("the HUD writes no word of the raids being quiet (kept plain: 63-calm.js)", 'RAIDS:' not in hud[0] and hud[1] == 0, hud)
rest = t.js("hRivalRest(HS.rivals[0])")
t.check("the war table says it in words: 'home with your stores: not before tomorrow'", 'home with your stores' in rest[0], rest)
t.shot('hearth_director_quiet.png')
t.js("HS.rest = 0; TOWN.report = null; TOWN.repq = []; G.banner = null; G.bannerQ.length = 0")

# ---------------- a crushing win: cowed ----------------
cr = t.js("(() => { const rv = HS.rivals[1], s0 = rv.str, b0 = rv.beat; const R = (%s)('assault', 1); if (!R) return null; (%s); let n = 0; while (n < 3000 && HS.raid && HS.raid.st !== 'end') { tick(); n++; } const d = hTownDay(); let asks = 0; const rnd = Math.random; Math.random = () => 0; for (let i = 0; i < 10; i++) { rv.owe = rv.owe === 'tribute' ? null : rv.owe; hNewDay(d); if (rv.owe === 'tribute') asks++; } Math.random = rnd; return [s0, rv.str, rv.beat - b0, rv.cowed, d, hRaidCan(rv), rv.owe, asks]; })()" % (RAID, KILLALL))
t.check('a raid in which every raider died leaves the rival cowed for a day: no raid and no tribute ask from them', cr is not None and cr[3] == cr[4] + P['cowed'] and cr[5] is False and cr[7] == 0, cr)
t.check('the crushing defeat costs them more than a plain one, and their next rider brings a gift', cr is not None and cr[1] <= max(E['floor'], cr[0] + E['beaten'] - E['crush']) + 1e-9 and cr[6] == 'cowed', cr)
t.check("the war table says 'cowed'", 'cowed' in t.js("hRivalRest(HS.rivals[1])[0]"), t.js("hRivalRest(HS.rivals[1])"))
t.js("TOWN.report = null; TOWN.repq = []; TOWN.ask = null; G.banner = null; G.bannerQ.length = 0; HS.rivals[1].owe = null")

# ---------------- five beatings: weaker, and a rest in days by trait ----------------
five = t.js("(() => { const rv = HS.rivals[2], s0 = rv.str; const cds = []; for (let k = 0; k < 5; k++) { const R = (%s)('probe', 2); if (!R) return null; (%s); let n = 0; while (n < 3000 && HS.raid && HS.raid.st !== 'end') { tick(); n++; } cds.push(rv.cd); TOWN.report = null; TOWN.repq = []; TOWN.ask = null; rv.cowed = 0; rv.owe = null; } return [s0, rv.str, rv.trait, cds]; })()" % (RAID, KILLALL))
t.check('a rival beaten five times without a win ends weaker than they started', five is not None and five[1] < five[0], five)
t.check("after a beaten raid the rival waits about a day, by trait (longer for the wary, shorter for the cruel)", five is not None and all(abs(cd - P['rivalCd'][five[2]] * 36000) <= 120 for cd in five[3]), five)
t.js("TOWN.report = null; TOWN.repq = []; TOWN.ask = null; G.banner = null; G.bannerQ.length = 0; HBESTS.t = 1e12; HSITE.ambT = 1e15")

# ---------------- a breather after a raid ----------------
br = t.js("(() => { HBESTS.t = 0; HSITE.ambT = 0; const R = (%s)('probe', 2); if (!R) return null; (%s); let n = 0; while (n < 3000 && HS.raid && HS.raid.st !== 'end') { tick(); n++; } return [HBESTS.t - HU.t, HSITE.ambT - HU.t]; })()" % (RAID, KILLALL))
t.check('after a raid no roaming pack and no ambush comes inside the lamps for a breath', br is not None and br[0] >= P['breather'] - 3100 and br[1] >= P['breather'] - 3100, br)
t.js("TOWN.report = null; TOWN.repq = []; TOWN.ask = null; G.banner = null; G.bannerQ.length = 0; HBESTS.t = 1e12; HSITE.ambT = 1e15; for (const r of HS.rivals) { r.cowed = 0; r.owe = null; }")

# ---------------- truces: staggered, and never ended during a raid ----------------
tr = t.js("(() => { const L = HS.rivals; for (const r of L) { r.truce = 0; } hTruce(L[0], 4); hTruce(L[1], 4); hTruce(L[2], 4); const ends = L.map(r => r.truce); for (const r of L) { r.truce = 0; } for (let i = 3; i < 9; i++) delete HU.truce[i]; return ends; })()")
t.check('no two truces end on the same day', len(set(tr)) == 3 and min(tr) >= t.js("hTownDay()") + 4, tr)
ex = t.js("(() => { const rv = HS.rivals[1]; const R = (%s)('probe', 2); if (!R) return null; rv.truce = hTownDay() - 1; HU.truce[4] = 1; for (let i = 0; i < 200; i++) tick(); const during = rv.truce; (%s); let n = 0; while (n < 3000 && HS.raid && HS.raid.st !== 'end') { tick(); n++; } for (let i = 0; i < 5; i++) tick(); return [during, rv.truce]; })()" % (RAID, KILLALL))
t.check('a truce that falls due during a raid ends only once the raid is over', ex is not None and ex[0] > 0 and ex[1] == 0, ex)
t.js("TOWN.report = null; TOWN.repq = []; TOWN.ask = null; G.banner = null; G.bannerQ.length = 0; for (const r of HS.rivals) { r.cowed = 0; r.owe = null; }")

# ---------------- a downed lord sits out ----------------
# (a captain, or the rival themselves, rides only once the town has a wall or from day 5: 3.5. This town is made that old)
lord = t.js("(() => { const rv = HS.rivals[0]; window.dayWas = HS.day; HS.day = Math.max(HS.day | 0, BALANCE_CONFIG.siege.captain.raid.day); rv.down = 0; rv.str = Math.max(rv.str, 4); const R = (%s)('assault', 0); if (!R) return null; const cap = HS.raid.units.find(u => u.cap); if (!cap) return ['no captain', R]; const nm = cap.name; cap.hp = 0; hFell(cap, HU.cmd); const d = hTownDay(); (%s); let n = 0; while (n < 3000 && HS.raid && HS.raid.st !== 'end') { tick(); n++; } TOWN.report = null; TOWN.repq = []; rv.cowed = 0; rv.owe = null; const R2 = (%s)('assault', 0); const cap2 = HS.raid && HS.raid.units.find(u => u.cap); return [nm, rv.n, rv.down, d, TOWN.log.some(l => l.text.indexOf('carried home to') >= 0), cap2 ? cap2.name : null]; })()" % (RAID, KILLALL, RAID))
t.check('a lord carried off the field leads no raid for two days, and the feed says so', lord is not None and lord[0] == lord[1] and lord[2] == lord[3] + P['lordDown'] and lord[4], lord)
t.check("meanwhile a captain rides for them, by name, and named as theirs", lord is not None and isinstance(lord[5], str) and lord[5].endswith(', ' + lord[1] + "'s captain"), lord)
t.check("the war table says a captain musters for them", ', a captain, musters' in t.js("hRivalRest(HS.rivals[0])[0]"), t.js("hRivalRest(HS.rivals[0])"))
t.js("if (HS.raid) { (%s); } let n = 0; while (n < 3000 && HS.raid && HS.raid.st !== 'end') { tick(); n++; } TOWN.report = null; TOWN.repq = []; TOWN.ask = null; G.banner = null; G.bannerQ.length = 0; for (const r of HS.rivals) { r.cowed = 0; r.owe = null; r.down = 0; } HS.day = window.dayWas;" % KILLALL)

# ---------------- one raid a night, a quiet eve before the moon ----------------
night = t.js("(() => { const dn = G.dn, f = HS.fire; G.dn = .1; HS.nightN = 1; HS.fire = 3; const a = hRaidWhy(); HS.fire = BALANCE_CONFIG.raid.pace.nightFire; const b = hRaidWhy(); HS.nightN = 0; HS.fire = 3; const c = hRaidWhy(); G.dn = dn; HS.fire = f; return [a, b, c]; })()")
t.check('one raid a night until the fire is a beacon: a second is held back, read as such', night[0] == 'night' and night[1] != 'night' and night[2] != 'night', night)
moon = t.js("(() => { const M = BALANCE_CONFIG.moon, f0 = M.first, d = hTownDay(); M.first = d + 1; const a = hRaidWhy(); M.first = f0; return [a, hMoonDue(d + 1)]; })()")
t.check('the day before a blood moon is quiet', moon[0] == 'moonEve' or moon[1] is False, moon)
t.check("with no reason to hold back, nothing is read, and the rival's muster is given in numbers", t.js("hRaidWhy()") is None and 'musters about' in t.js("hRivalRest(HS.rivals[2])[0]"), t.js("[hRaidWhy(), hRivalRest(HS.rivals[2])]"))

# ---------------- the first raid is announced, and the yard alone does not call it ----------------
first = t.js("(() => { HS.lit = 0; HS.raids = 0; HS.nextRaid = 0; const army = HS.army; HS.army = []; HS.day = 1; const yard = !!hKindOn('barracks'); for (let i = 0; i < 100; i++) tick(); const a = [HS.lit, HS.nextRaid]; HS.army = army; for (const q of HS.army) q.tr = 0; for (let i = 0; i < 30; i++) tick(); const b = [HS.lit, HS.nextRaid, TOWN.feed.map(f => f.text).some(s => s.indexOf('scouts have seen your light') >= 0)]; HS.raids = 1; HS.day = Math.max(HS.day, 3); return [yard, a, b]; })()")
t.check('the drill yard alone does not switch the raids on', first[0] and first[1][0] == 0, first)
t.check("once the first trained soldier stands the raids are announced ('scouts have seen your light'), and the first comes after a while", first[2][0] == 1 and first[2][2] and P['first'][0] - 40 <= first[2][1] <= P['first'][1], first)
t.js("HS.nextRaid = 1e12")

# ---------------- a day and a half of the director left to itself ----------------
run = t.js("""(() => { const S = HS; for (const r of S.rivals) { r.cd = 0; r.truce = 0; r.cowed = 0; r.owe = null; r.down = 0; r.grudge = 0; } for (const a of S.army) a.w = 0; S.rest = 0; S.nextRaid = 1800; S.nightN = 0; const starts = [], o = hRaidStart;
  window.hRaidStart = function (k, ri, n) { const R = o(k, ri, n); if (R) starts.push([HU.t, R.ri, R.n0, R.k]); return R; };
  let n = 0, fights = 0; const T = 54000; while (n < T) { for (let i = 0; i < 100; i++) tick(); n += 100; const R = S.raid; if (R && R.st === 'on' && R.onT > 120) { for (const u of R.units) if (hAlive(u)) { u.hp = 0; u.dead = true; u.deadT = 0; } fights++; } if (TOWN.ask) { TOWN.ask.opts[TOWN.ask.opts.length - 1][1](); TOWN.ask = null; } if (TOWN.report) { TOWN.report = null; } TOWN.repq = []; if (n % 6000 === 0) { for (const a of S.army) { a.w = 0; if (a.u) a.u.hp = a.u.maxhp; } } }
  window.hRaidStart = o; const gaps = []; for (let i = 1; i < starts.length; i++) gaps.push(starts[i][0] - starts[i - 1][0]); return [starts, gaps, fights, S.raids]; })()""")
starts, gaps2 = run[0], run[1]
t.check('left to itself for a day and a half, the director sends at most three raids', 1 <= len(starts) <= 3, starts)
t.check('and never two from the same rival in a row', all(starts[i][1] != starts[i - 1][1] for i in range(1, len(starts))), [s[1] for s in starts])
t.check('with at least three quarters of a day between one and the next', all(g >= 27000 - 200 for g in gaps2), gaps2)

# ---------------- the record survives a save ----------------
t.js("HS.rest = 1234; HS.rivals[0].cowed = 77; HS.rivals[1].down = 66; HS.rivals[2].fade = .3; HS.lastRi = 2; HS.lastN = 1")
t.js("G.dirty = true; saveWorld(true)"); t.pg.wait_for_timeout(800); t.reload(); t.step(3)
kept = t.js("[HS.rest, HS.rivals[0].cowed, HS.rivals[1].down, HS.rivals[2].fade, HS.lastRi, HS.lastN, HS.lit]")
t.check("the director's memory (the rest, who came last, who is cowed, whose lord is down, what fades) survives a save and a reload", 600 <= kept[0] <= 1234 and kept[1] == 77 and kept[2] == 66 and abs(kept[3] - .3) < .01 and kept[4] == 2 and kept[5] == 1 and kept[6] == 1, kept)
t.done()
