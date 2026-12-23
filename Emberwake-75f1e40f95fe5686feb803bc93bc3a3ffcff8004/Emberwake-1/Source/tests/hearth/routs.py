# Routed means gone (the brief's 4.15): a raid that breaks runs off by the nearest road and strikes nobody on the way, not
# even with what it loosed before it ran; every one of them is past the land's edge (or dead) within raid.rout.t, none of
# them inside the walls; the raid's strip counts them gone; and the card's 'ran' is the number who left. A band that
# breaks while the rest fight on, or with more of them still on the road, says so, and the rest go on: only that is a
# reason for a raid not to be over.
import os, sys, json, re
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

t = Town()
t.grow(); t.step(200)
P = t.js("BALANCE_CONFIG.raid.rout")
t.js("HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; HS.witch.told.bolt = 1; G.clock = .45")
t.js("""(() => { window.__hits = []; window.__swings = []; window.__lines = [];
  const h = hHit; window.hHit = function (a, v, dmg, o) { const r = h.apply(this, arguments); if (a && a.rout) __hits.push([a.id, r]); return r; };
  const at = hAttack; window.hAttack = function (u) { if (u && u.rout) __swings.push(u.id); return at.apply(this, arguments); };
  const say = hSay; window.hSay = function (s) { __lines.push([HU.t, s]); return say.apply(this, arguments); };
  window.__gone = []; const gn = hRaidGone; window.hRaidGone = function (u, R) { if (u.rout && !u.gone && !u.dead) { const X = hTownHalf() + 6, inW = Math.abs(u.x - hMid()) < X && u.y > HWALL.n && u.y < HWALL.s ? 1 : 0; __gone.push({ id: u.id, gap: Math.round(hClaimGap(u.x, u.y)), inW, dt: HU.t - u.routT, hp: u.hp, at: [Math.round(u.x - hMid()), Math.round(u.y)], home: u.sq && u.sq.home && [Math.round(u.sq.home[0] - hMid()), Math.round(u.sq.home[1])], half: hTownHalf(), team: u.team, sq: u.sq && [u.sq.id, u.sq.team, !!u.sq.raid, R.sq.includes(u.sq), u.sq.wb && u.sq.wb.st, u.sq.slot, !!u.sq.wb.split, u.sq.n], why: inW ? String(new Error().stack).split(String.fromCharCode(10)).slice(2, 5).join(' | ').replace(/file:[^)]*Emberwake.html/g, '') : '' }); } return gn.apply(this, arguments); };
  const c = HU.cmd; c.maxhp = c.hp = 99999; })()""")

# (a raid set at its gate, out on the doorstep at once; a pincer's second band left on its road when asked)
START = """((k, ri, walls, keepWave) => { TOWN.report = null; TOWN.repq = []; TOWN.ask = null; G.banner = null; G.bannerQ.length = 0; HS.raid = null; __lines.length = 0;
  for (const sd of ['w', 'e']) { HS.gate[sd].lv = walls; HS.gate[sd].hp = walls ? HGATE[walls].hp : 0; HS.gate[sd].down = 0; const b = HC.gates[sd === 'w' ? 1 : 2]; if (b) b.open = false; }
  for (const a of HS.army) { if (a.dn) hDownEnd(a, true, false); a.w = 0; } const c = HU.cmd; c.x = c.px = hMid() + 2300; c.y = c.py = 184 + 700;
  for (const r of HS.rivals) { r.cd = 0; r.truce = 0; r.cowed = 0; r.owe = null; } delete HU.truce[3 + ri];
  const R = hRaidStart(k, ri); if (!R) return null; window.__R = R; R.groups.forEach((g, i) => { if (keepWave && i > 0) return; g.wait = 0; g.x = hGateX(g.side) + g.side * 300; g.y = 184; g.pi = g.pts.length; });
  for (let i = 0; i < 60; i++) tick(); return [R.k, R.n0, R.groups.length]; })"""
# (each band breaks as the band's own brain breaks it: away for home, and the raid told)
BREAK = """((which) => { const R = HS.raid; if (!R) return [[], __R.routed | 0, []]; const out = [];
  for (const q of R.sq.slice()) { if (which === 'first' && out.length) break; const W = q.wb; if (!q.n || !W || W.st === 'retreat') continue;
    W.st = 'retreat'; q.form = 'loose'; q.key = ''; q.tgt = null; if (q.home) hSquadGo(q, q.home[0], q.home[1], undefined, 'back'); if (q.onBreak) q.onBreak(q); out.push(q.id); }
  return [out, R.routed | 0, R.units.filter(u => hAlive(u)).map(u => [u.id, u.rout | 0])]; })"""
WATCH = """(() => { const R = HS.raid; if (!R) return null; const X = hTownHalf() + 6; let inW = 0, on = 0, out = 0;
  for (const u of R.units) { if (u.dead || u.gone) continue; on++; if (Math.abs(u.x - hMid()) < X && u.y > HWALL.n && u.y < HWALL.s) inW++; if (hClaimGap(u.x, u.y) > 0) out++; }
  return { on, inW, out, t: HU.t }; })()"""

# ---------------- no raid's road goes through the town: each band is about it, and comes out on its own side ----------------
ROADS = []
for walls in (0, 1):
    for ri in range(3):
        for k in ('assault', 'pincer'):
            r = t.js("""((k, ri, walls) => { for (const sd of ['w', 'e']) { HS.gate[sd].lv = walls; HS.gate[sd].hp = walls ? HGATE[walls].hp : 0; HS.gate[sd].down = 0; }
              for (const r of HS.rivals) { r.cd = 0; r.truce = 0; r.cowed = 0; r.owe = null; } HS.raid = null; const R = hRaidStart(k, ri); if (!R) return null;
              const res = R.groups.map(g => { let on = 0, x = g.pts[0][0], y = g.pts[0][1];
                for (const p of g.pts.slice(1)) { const d = Math.hypot(p[0] - x, p[1] - y), n = Math.max(1, Math.ceil(d / 8)); for (let j = 1; j <= n; j++) if (hClaimGap(x + (p[0] - x) * j / n, y + (p[1] - y) * j / n) <= 0) on++; x = p[0]; y = p[1]; }
                const e = g.pts[g.pts.length - 1]; return { side: g.side, on, end: [Math.round(e[0] - hMid()), Math.round(e[1])], gate: Math.round(hGateX(g.side) - hMid()) }; });
              HS.raid = null; return res; })""" + "('%s', %d, %d)" % (k, ri, walls))
            ROADS.append([k, ri, walls, r])
t.check("no raid's road goes through the town's land, and each ends at its own gate, outside it", all(r[3] and all(g['on'] == 0 and g['end'][0] * g['side'] > abs(g['gate']) for g in r[3]) for r in ROADS), [r for r in ROADS if not r[3] or any(g['on'] or g['end'][0] * g['side'] <= abs(g['gate']) for g in r[3])][:4])
# (and where no way over the land can be found, a place whose door stands in rock: still round the town, by its corners)
rr = t.js("""(() => { const K = hRaidKeepOff(), m = hMid(), res = [];
  for (const [fx, fy] of [[m - 1400, 1300], [m - 1500, 184], [m + 1300, -900], [m, 1400], [m + 30, -700]]) for (const sd of [-1, 1]) {
    const tx = hGateX(sd) + sd * 70, P = [[fx, fy]].concat(hRaidRoundRoad(fx, fy, tx, 184, K)); let on = 0;
    for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 8); for (let j = 1; j <= n; j++) if (hClaimGap(a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n) <= 0) on++; }
    const e = P[P.length - 1]; res.push([fx - m, fy, sd, on, e[0] === tx && e[1] === 184, P.length]); }
  return res; })()""")
t.check('where no way over the land can be found, the road still goes round the town to its own gate', all(r[3] == 0 and r[4] for r in rr), rr)

RUNS = []
tries = 0
while len(RUNS) < 20 and tries < 40:
    i = len(RUNS); tries += 1
    k = ['assault', 'pincer', 'probe', 'assault', 'pincer'][i % 5]; ri = i % 3; walls = i % 2
    s = t.js("(%s)('%s', %d, %d, false)" % (START, k, ri, walls))
    if not s: print('no raid', k, ri); continue
    t.until("HS.raid && HS.raid.st === 'on' && HS.raid.units.some(u => hAlive(u))", 3000, 20); t.step(240)   # (into the fight a little)
    if not t.js("!!HS.raid && HS.raid.units.some(u => hAlive(u))"):   # (the soldiers ended it before it could be broken: another in its place)
        print('over before the break', i, k, ri); continue
    if i % 4 == 3:   # (or they are in, at the fire itself, through a gate they broke: they must find their way back out of it)
        t.js("""(() => { const R = HS.raid, g = hGateOf(R.side); if (g.lv) hGateHurt(R.side, 1e9); let j = 0;
          for (const u of R.units) if (hAlive(u)) { u.x = u.px = hMid() + R.side * (10 + (j % 4) * 12); u.y = u.py = 170 + floor(j / 4) * 14; u.maxhp = u.hp = 5000; j++; } })()""")   # (hardy: they live to walk out)
        t.step(30)
        if not t.js("!!HS.raid && HS.raid.units.some(u => hAlive(u))"):
            print('over before the break', i, k, ri); continue
    t.js("__hits.length = 0; __swings.length = 0; __gone.length = 0")
    b = t.js("(%s)('all')" % BREAK); t0 = t.js("HU.t")
    left = []; inW = None
    for k2 in range(P['t'] // 60 + 1):
        t.step(60); w = t.js(WATCH)
        if w is None: break
        left.append(w['on'])
    w20 = t.js(WATCH)   # (20 s on: nobody of theirs left on the field)
    RO = t.js("""(() => { const R = __R; return R ? { routed: R.routed | 0, fled: R.fled, dead: R.dead, n0: R.n0, back: R.back | 0, units: R.units.map(u => [u.dead ? 1 : 0, u.gone ? 1 : 0, u.rout | 0]) } : null; })()""")
    ended = t.until("!HS.raid", 3000, 30)
    card = t.js("(() => { const L = [TOWN.report].concat(TOWN.repq || []).filter(Boolean); for (const Rp of L) if (/RAID|THEY|SACKED/.test(Rp.title)) return Rp.lines.map(l => l[0]); return null; })()")
    lines = t.js("__lines.map(l => l[1])")
    run = {'k': k, 'ri': ri, 'walls': walls, 'n0': s[1], 'routed': b and b[1], 'hits': t.js("__hits.slice()"), 'swings': t.js("__swings.length"), 'w20': w20, 'RO': RO, 'card': card, 'ended': ended, 'gone': t.js("__gone.slice()"),
           'broke': [l for l in lines if 'breaking' in l or 'breaks and runs' in l]}
    RUNS.append(run)
    print('rout', i, k, ri, 'walls' if walls else '', json.dumps({x: run[x] for x in ('n0', 'routed', 'swings', 'w20', 'ended', 'broke')}), (card or [''])[1:2])
    t.js("(() => { const R = HS.raid; if (R) { for (const u of R.units) u.gone = true; for (const g of R.groups) g.st = 'out'; } })()"); t.until("!HS.raid", 3000, 30)

t.check('20 scripted routs', len(RUNS) == 20, len(RUNS))
t.check("'They are breaking' once every band has broken, and with it every raider of the raid runs", all(r['routed'] == 1 and any('They are breaking' in l for l in r['broke']) for r in RUNS), [(r['k'], r['routed'], r['broke']) for r in RUNS])
t.check('no routed raider deals damage, by blow or by anything loosed before he ran', all(all(h[1] == 0 for h in r['hits']) for r in RUNS), [r['hits'] for r in RUNS if r['hits']][:3])
t.check('and none of them so much as swings at anyone', all(r['swings'] == 0 for r in RUNS), [r['swings'] for r in RUNS])
t.check('within raid.rout.t (20 s) every one of them is gone past the land\'s edge, or dead: none on the field, none inside the walls', all(r['w20'] is None or (r['w20']['on'] == 0 and r['w20']['inW'] == 0) for r in RUNS), [r['w20'] for r in RUNS])
G = [g for r in RUNS for g in r['gone']]
t.check('and each who ran walked off: past the land\'s edge when he went, never taken off the field from inside it', len(G) > 40 and all(g['gap'] > 0 and not g['inW'] for g in G) and max(g['dt'] for g in G) < P['t'], [len(G), [g for g in G if g['gap'] <= 0 or g['inW']][:4], max([g['dt'] for g in G] or [0])])
def ran(card):
    for l in card or []:
        m = re.match(r'(\d+) came\. (\d+) lie[s]? where they fell, (\d+) ran(?:, (\d+) turned back on the road)?\.', l)
        if m: return [int(x or 0) for x in m.groups()]
    return None
good = []
for r in RUNS:
    c = ran(r['card']); U = r['RO']['units'] if r['RO'] else []
    gone = sum(1 for u in U if u[1] and not u[0]); dead = sum(1 for u in U if u[0])
    good.append(bool(c) and c[2] == gone and c[1] == dead and c[0] == c[1] + c[2] + c[3])
t.check("the card's 'ran' is the number who left the field, and those who came are those who fell, ran or turned back", all(good) and all(r['ended'] for r in RUNS), [(ran(r['card']), r['RO'] and r['RO']['fled']) for r in RUNS][:8])

# ---------------- a band breaks, and something real holds the rest ----------------
t.js("(() => { for (const sd of ['w', 'e']) { HS.gate[sd].lv = 0; HS.gate[sd].hp = 0; HS.gate[sd].down = 0; } })()")
s = t.js("(%s)('pincer', 1, 0, true)" % START)
t.until("HS.raid && HS.raid.units.some(u => hAlive(u))", 3000, 20); t.step(120)
b1 = t.js("(%s)('first')" % BREAK)
w1 = t.js("(() => { const R = HS.raid; return { routed: R.routed | 0, wave: R.groups.filter(g => g.st === 'march').length, run: R.units.filter(u => u.rout).length }; })()")
said = t.js("__lines.map(l => l[1]).filter(s => s.indexOf('breaks and runs') >= 0 || s.indexOf('breaking') >= 0)")
t.check('a band that breaks with more of them still on the road runs, and the rest come on: it is said why, and it is not called broken', s and s[2] == 2 and w1['routed'] == 0 and w1['wave'] >= 1 and w1['run'] >= 1 and any('still on the road' in x for x in said) and not any('They are breaking' in x for x in said), [s, w1, said])
# (the second band comes out and breaks in its turn: now the raid is broken)
t.js("(() => { for (const g of HS.raid.groups) if (g.st === 'march') { g.wait = 0; g.x = hGateX(g.side) + g.side * 300; g.y = 184; g.pi = g.pts.length; } })()")
t.until("HS.raid && HS.raid.groups.every(g => g.st === 'out')", 3000, 20); t.step(120)
b2 = t.js("(%s)('all')" % BREAK)
said = t.js("__lines.map(l => l[1]).filter(s => s.indexOf('breaking') >= 0)")
t.check("and when the last of them breaks, 'They are breaking' and all of them run", b2 and b2[1] == 1 and all(u[1] for u in b2[2]) and len(said) == 1, [b2, said])
hud = t.js("(() => { let hit = null; const o = textC; window.textC = function (c, s) { if (hit === null) hit = String(s); return o.apply(this, arguments); }; try { hRaidHud(document.createElement('canvas').getContext('2d'), 30); } finally { window.textC = o; } const R = HS.raid; let n = 0; if (R) { for (const u of R.units) if (!u.dead && !u.gone && !u.rout) n++; for (const g of R.groups) if (g.st === 'march') n += g.comp.length; } return [hit, n, R ? R.units.filter(u => u.rout && !u.dead && !u.gone).length : 0]; })()")   # (the strip: a number alone, kept plain. 63-calm.js)
t.check("the raid's strip counts the runners as gone (its number leaves them out)", hud[0] == str(hud[1]) and hud[2] > 0, hud)
t.until("!HS.raid", 3000, 30)
# the count until they come: an arrow on the side of the gate they make for, one on each side if it is both, and none once
# they are there and it counts who is left (drawn as a friend's game draws it too: told the side, not where they are)
ARROWS = """(() => { const keep = HS.raid, tm = G.time, out = []; G.time = 0;
  for (const [side, two, st] of [[1, 0, 'march'], [-1, 0, 'march'], [1, 1, 'march'], [1, 0, 'on']]) { const [cv, g] = mk(VS.uw, 60); HS.raid = { net: 1, side, two, st, seen: 1, eta: 26, nLeft: 4, hold: 0, units: [], groups: [], sq: [], took: {} };
    try { hRaidHud(g, 10); } finally { HS.raid = keep; } const d = g.getImageData(0, 13, VS.uw, 9).data, n = [0, 0], xs = []; for (let i = 0; i < d.length; i += 4) if (d[i + 3]) xs.push((i / 4) % VS.uw); const mid = (Math.min(...xs) + Math.max(...xs)) / 2; for (let i = 0; i < d.length; i += 4) if (d[i] === 255 && d[i + 1] === 107 && d[i + 2] === 107 && d[i + 3] === 255) n[(i / 4) % VS.uw < mid ? 0 : 1]++; out.push(n); }
  G.time = tm; return out; })()"""
r = t.js(ARROWS)
t.check('the count until a raid comes points to the gate they make for: east, west, or both; and points nowhere once they are there', r[0][0] == 0 and r[0][1] >= 8 and r[1] == r[0][::-1] and r[2] == [r[0][1]] * 2 and r[3] == [0, 0], r)
t.done()
