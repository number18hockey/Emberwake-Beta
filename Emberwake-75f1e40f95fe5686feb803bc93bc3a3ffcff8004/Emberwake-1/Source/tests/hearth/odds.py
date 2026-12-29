# The odds (brief 4, phase 1: item 1.5). A strength check wherever a fight can be started, from the numbers the fight
# itself uses: the war table's word with the chance in a hundred beside it, for the squads chosen and for the whole
# army; a tag for a hostile band near you (its words kept, and kept plain, not written over the band: 63-calm.js); the
# approach line of a stronghold; the raid banner. What taking a place
# gives and does not; how many a rival comes with; a scouting count that counts everything that will fight; the hall
# invitation only when the odds there are at least FAIR.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

GO = """([x, y, n]) => { const u = HU.cmd; u.x = u.px = x; u.y = u.py = y; HWD.reg = hRegAt(x, y).id; u.hp = u.maxhp; u.inv = 0; u.st = 'idle'; u.flee = 0; HWD.fall = 0; HWD.in = null; u.hid = 0; HWD.road = null;
  TOWN.camX = x; TOWN.camY = y; TOWN.snap = 1; G.bannerQ.length = 0; G.banner = null; for (let i = 0; i < n; i++) { tick(); render(1); } hNearScan(); return HWD.near ? HWD.near.label : null; }"""
RAID = """(k => { const S = HS; S.raid = null; for (const r of S.rivals) { r.cd = 0; r.truce = 0; r.out = 0; } for (let i = 3; i < 9; i++) delete HU.truce[i]; const R = hRaidStart(k, 0); if (!R) return null;
  for (const g of R.groups) { g.wait = 0; g.x = hGateX(g.side) + g.side * 300; g.y = 184; g.pi = g.pts.length; } for (let i = 0; i < 40 && R.st !== 'on'; i++) tick(); return [R.k, R.n0, R.st, R.units.length]; })"""

t = Town()
t.grow(); t.step(200)
t.js("HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; HS.witch.told.bolt = 1; for (const a of HS.army) a.tr = 0; for (let i = 0; i < 60; i++) tick()")
T = t.js("BALANCE_CONFIG.siege.odds")
t.check('the odds have their numbers in BALANCE_CONFIG.siege.odds', all(k in T for k in ('sure', 'good', 'even', 'fair', 'hard', 'near', 'tagR', 'tower', 'you', 'unit')), T)

# ---------------- the numbers the fight uses ----------------
pw = t.js("({ sh: hClassPow('shield', 1, 0), br: hClassPow('brute', 1, 0), ar: hClassPow('archer', 1, 0), cap: hClassPow('captain', 1, 0), wolf: hClassPow('wolf'), bear: hClassPow('bear'), you: hUnitPow(HU.cmd), blade: hUnitPow(HS.army.find(a => a.c === 'blade').u), bow: hUnitPow(HS.army.find(a => a.c === 'bow').u) })")
t.check("a fighter's worth comes from their blow and their toughness: a captain outweighs a shieldman, a bear a wolf, a bladesman a bowman", pw['cap'] > pw['sh'] * 2 and pw['bear'] > pw['wolf'] * 2 and pw['blade'] > pw['bow'] and .5 < pw['sh'] < 2.5, pw)
w = t.js("[0, .2, .35, .5, .6, .75, .9].map(p => [p, hOddsWord(p), hOddsTag(p), hOddsPct(p)])")
t.check('the words follow the thresholds in the config, and the chance is shown in a hundred', w[0][1] == 'it would be folly' and w[6][1] == 'it should be yours' and w[3][2] == 'FAIR' and w[1][2] == 'HOPELESS' and w[6][2] == 'GOOD' and w[4][3] == 60, w)

# ---------------- the war table: word and chance, for the chosen and for the whole army ----------------
rows = t.js("""(() => { const out = []; for (const s of HC.sites) { if (s.kind === 'grove' || !hSiteHeld(s).length) continue; HS.seen[s.reg] = 1; const R = HC.regs[s.reg], kinds = hMissionKinds(s, R); if (!kinds.length) continue;
  const W = hMissionWho(15), type = hSiteType(s, kinds[0]), foe = hMissionFoe(kinds[0], s), us = hMissionPow(W[0], W[1], type), L = hTableOddsLine(foe, us), p = hOdds(us / foe), m = /\\((\\d+)%\\)/.exec(L[0]), AO = hArmyOddsLine(s);
  out.push([s.kind, L[0], Math.round(p * 100), m ? +m[1] : -1, hOddsWord(p), AO && AO[0], hTakeWords(s)]); } return out; })()""")
t.check('every held place on the war table gets a line with the word and the chance', len(rows) >= 3, len(rows))
t.check('the shown chance is the same number the fight is weighed by, to the one', all(abs(r[2] - r[3]) <= 1 and r[4] in r[1] for r in rows), [r[:5] for r in rows][:4])
t.check('the whole army gets its own odds line for each place, with a tag and a chance', all(r[5] and 'your whole army' in r[5] and '%' in r[5] for r in rows), [r[5] for r in rows][:3])
t.check('every place says what taking it gives', all(r[6] and (r[6].startswith('taking it') or r[6].startswith('clearing it')) for r in rows), [r[6] for r in rows][:3])
castle = t.js("(() => { for (const s of HC.sites) { const K = s.kind !== 'grove' && s.kind !== 'hold' && hCastleOf(s); if (K && hSiteHeld(s).length && !(HS.land[s.id] || {}).own) return hTakeWords(s); } return null; })()")
t.check("a castle's words say whether taking it stops the raids on that road, and what it lights", castle is None or ('waystone' in castle and ('stop raids' in castle or 'NOT stop raids' in castle)), castle)
hold = t.js("(() => { const rv = HS.rivals[0], s = HC.sites[rv.site]; return [hRivalComes(rv), hStrWord(rv), hRivalSize(rv), hTableWords(s, HC.regs[s.reg], true).map(l => l[0])]; })()")
t.check("a rival's strength is given in numbers you can use: how many they come with, and a captain when they are many", hold[0].startswith('comes ') and 'strong' in hold[0] and hold[2][0] <= hold[2][1] and any(hold[0].replace('comes ', 'come ') in l for l in hold[3]), hold)

# ---------------- in the field: the tag over a band, and the approach line ----------------
mid = t.js("hMid()"); walk = t.js("HPLAN.walk")
x1 = t.js("(() => { let x = hMid() + hTownHalf(); while (hClaimGap(x, HPLAN.walk) < 200 && x < hMid() + 6000) x += 10; return x; })()")
t.js("(%s)(%s)" % (GO, json.dumps([x1, walk, 2])))
t.js("hArmyRecall(); for (let i = 0; i < 10; i++) tick()")
t.js("(() => { const q = hWildBand('wolf', 3, %d, %d, 2, { st: 'hunt', dark: 1 }); for (const u of q.units) { u.calm = 0; u.inv = 0; } window.__band = q; })()" % (x1 + 150, walk))
t.step(2)
tag = t.js("(() => { const L = window.__band.units.filter(hAlive); const W = hBandTagText(L); return [W[0], W[1], W[2].tag, W[2].n, hOddsTag(W[2].p)]; })()")
t.check('a hostile band near you carries a tag: how many, who, and how it would go for you', tag[0].startswith('PACK OF 3 WOLVES: ') and ' for you' in tag[0] and tag[2] == tag[4], tag)
t.check("the tag's word is the word of the same odds the fight is weighed by", tag[2] in tag[0], tag)
drew = t.js("(() => { let hit = 0; const o = textC; window.textC = function (c, s) { if (typeof s === 'string' && s.indexOf('WOLVES:') >= 0) hit++; return o.apply(this, arguments); }; render(1); window.textC = o; return hit; })()")
t.check('kept plain: no tag is written over the band', drew == 0, drew)
t.js('render(1); render(1)'); t.shot('hearth_odds_tag.png')
t.js("for (const u of window.__band.units) u.gone = true; for (let i = 0; i < 20; i++) tick()")
appr = t.js("""(() => { let best = null, bd = 1e9; for (const s of HC.sites) { if (s.kind === 'grove' || !hSiteHeld(s).length || (HS.land[s.id] || {}).own) continue; const d = Math.hypot(s.x - hMid(), s.y - HPLAN.walk); if (d < bd) { bd = d; best = s; } }
  if (!best) return null; const V = HSITE.live[best.id]; if (V) V.told = 0; const w = hApproachOdds(best); return [best.kind, w, hSiteCount(best), hSiteHeld(best).length]; })()""")
t.check("a stronghold's approach line says who you bring and how it would go, with the chance", appr is not None and (' You bring ' in appr[1] or ' You come alone: ' in appr[1]) and '%' in appr[1] and any(k in appr[1] for k in ('GOOD', 'FAIR', 'HARD', 'HOPELESS')), appr)
t.check('the scouting count counts everyone who will fight there, the reserve in the tents included', appr is not None and appr[2] >= appr[3] and appr[2] >= 1, appr and appr[2:])

# ---------------- the raid banner ----------------
t.js("(%s)(%s)" % (GO, json.dumps([mid, walk, 2])))
t.js("hArmyRecall(); for (let i = 0; i < 30; i++) tick(); G.banner = null; G.bannerQ.length = 0; TOWN.ask = null")
r = t.js("(%s)('assault')" % RAID)
t.check('an assault is called', r is not None and r[2] == 'on', r)
ban = t.until("(G.banner && G.banner.sub && G.banner.sub.indexOf('against you') >= 0) || (G.bannerQ && G.bannerQ.some(b => b.sub && b.sub.indexOf('against you') >= 0))", 300, 5)
sub = t.js("G.banner && G.banner.sub") or t.js("(G.bannerQ.find(b => b.sub && b.sub.indexOf('against you') >= 0) || {}).sub")
t.check('the raid banner says how many against you and yours, and how it would go', ban and sub and 'against you and' in sub and any(k in sub for k in ('GOOD', 'FAIR', 'HARD', 'HOPELESS')), sub)
t.check('the banner never says the fight is lost while the numbers say it is not', not (sub and 'HOPELESS' in sub and t.js("hFieldOdds(hRaidPow(HS.raid), hMid(), HPLAN.walk, BALANCE_CONFIG.siege.odds.home, true).p") >= T['hard']), sub)
t.js("if (HS.raid) hRaidCallOff(HS.raid); for (let i = 0; i < 60; i++) tick(); TOWN.report = null; TOWN.repq = []; G.banner = null; G.bannerQ.length = 0")

# ---------------- the hall invitation ----------------
hw = t.js("""(() => { const out = []; for (const rv of HS.rivals) { const st = HC.sites[rv.site]; if (!st) continue; HS.seen[st.reg] = 1; hFogReveal(st.x, st.y, 200); const W = hMissionWho(15), foe = hMissionFoe('take', st), us = hMissionPow(W[0], W[1], hSiteType(st, 'take')), p = foe > 0 ? hOdds(us / foe) : 1; out.push([rv.hold, Math.round(p * 100), hHallWord(rv)]); }
  const rv = HS.rivals[0], st = HC.sites[rv.site]; const F = HFOG.bits.slice(); HS.seen[st.reg] = 0; HFOG.bits.fill(0); out.push(['unseen', 0, hHallWord(rv)]); HFOG.bits.set(F); HS.seen[st.reg] = 1; return out; })()""")
fair = T['fair'] * 100
t.check("'their hall could be answered now' is said only when the odds there are at least FAIR", all((('could be answered' in r[2]) == (r[1] >= fair)) for r in hw if r[0] != 'unseen'), hw)
t.check("when the odds are short the words say what it would take; when the hall is not on the map, that scouts would find it", all(("You'd want about" in r[2] or 'burn their stores' in r[2]) for r in hw if r[0] != 'unseen' and r[1] < fair) and any('scouts would put it on the map' in r[2] for r in hw if r[0] == 'unseen'), hw)
t.done()
