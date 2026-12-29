# The roads of a new world (game/16-hearth/10-roads.js; its numbers in game/00-balance/1-balance.js, world.roads and
# world.lie): not drawn with a ruler from the middle of each region to the next, but laid as roads come to be, from the old
# road outward, each by the easiest way over the ground to a road that is there already. Checked here:
#   older worlds   the countries of the first three kinds are to the tile what they always were (by a print of each, taken
#                  from the game as it was before its roads wandered)
#   grown          in six new worlds: the roads run every way, not across and down; they bend, some much more than others;
#                  many a region lies at the end of its road, others on the way to the next; roads leave one another out
#                  between the regions; the hearts of the regions lie anywhere in them; and no two worlds have the same
#   whole          by road and track alone one comes from the street to every region, every place and both edges of the
#                  country; every waystone stands by a road; no road runs through the town or under a stronghold's walls,
#                  hardly any over high rock or through a pool; and every river is crossed square, on a bridge
#   who uses them  the milestones counted out along the old road, the signpost by it, the crossroads shrines each by a fork, and a
#                  way to the town for a raid out of every hall and every far camp
#   the lands      no land ends along its region's edge: some of every world's ashen ground lies past it
#   again          the same seed makes the same roads every time
#   the map        the whole country on it, with no ruled lines from region to region, in an older world either
# Takes a picture of the whole map of three new worlds (hearth_roads_map_<seed>.png), and of a bend, a fork and a bridge.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

# a print of a country of an older kind (its seed, its kind, whether its town was begun with lakes): what each tile is, the
# roads' and the rivers' maps, and where everything in it stands, in whole pixels
PRINT = """([seed, cv, lakes]) => { SEED = seed; hearthLoad(null); HS.cv = cv; hCountrySize(cv); if (!lakes) delete HS.v27; HC.key = null; hCountryMake();
  const C = HC, at = a => a.map(q => [q.k || q.kind || '', Math.round(q.x), Math.round(q.y)]); let h = 0; const go = v => { h = Math.imul(h ^ (v & 255), 16777619); }, print = f => { h = 2166136261; f(); return h >>> 0; }, all = a => { for (let i = 0; i < a.length; i++) go(a[i]); };
  const s = JSON.stringify([C.regs.map(r => [r.bio, r.name, r.cx, r.cy]), at(C.sites), at(C.nodes), at(C.wild), at(C.way.stones), at(C.way.spots), at(C.sanct.list), Object.values(C.castles).map(K => [K.lay, Math.round(K.x), Math.round(K.y)]), C.roads.map(r => [r.hw, r.pts.length]), C.trails.length]);
  return [print(() => all(C.k)), print(() => { all(C.rd); all(C.wt); }), print(() => { for (let i = 0; i < s.length; i++) go(s.charCodeAt(i)); })]; }"""
# (taken with the game as it was at commit c178750. Should an older country ever be changed on purpose, take them again)
GOLD = {'[5, 1, 0]': [1427168070, 2644019654, 3421674510], '[77, 1, 0]': [2554700879, 3525442706, 3107414645], '[5, 2, 0]': [3653441365, 2067722052, 220844339],
        '[77, 2, 0]': [105100034, 736893710, 1245062091], '[3, 3, 0]': [1963362295, 732767757, 3210420869], '[3, 3, 1]': [2875798712, 732767757, 141375541], '[11738446, 3, 1]': [1491648814, 2644444444, 2934578990]}
# a new world, opened
NEW = "(seed) => { SEED = seed; hearthLoad(null); HC.key = null; hearthBegin(true); HBESTS.t = 1e12; HS.nextRaid = 1e12; HS.come = 1e12; G.clock = .35; return HC.cv; }"
# its roads, looked over
LOOK = """() => { const C = HC, mid = hMid(), W = C.W, o = { cv: C.cv, ms: C.ms, bad: [] }, big = C.roads.filter(r => r.hw >= 6), far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), rd = (x, y) => hMapAt(C.rd, x - C.x0, y - C.y0);
  // (which way they run, a hundred pixels at a time: how much of it within ten degrees of across or down. How much longer each is than a straight line)
  let ax = 0, n = 0, rock = 0, pts = 0; const bend = []; for (const r of big) { const P = r.pts, e = P[P.length - 1]; let l = 0; for (let k = 1; k < P.length; k++) l += far(P[k - 1], P[k]); if (P.every(p => Math.abs(p[1] - 184.5) < 1)) continue;   // (the street)
    for (let k = 4; k < P.length; k += 4) { let a = Math.abs(Math.atan2(P[k][1] - P[k - 4][1], P[k][0] - P[k - 4][0])) * 57.3; a = Math.min(a, 180 - a); n++; if (a < 10 || a > 80) ax++; }
    for (const p of P) { pts++; if (hFh(p[0] - C.x0, p[1] - C.y0) > HROCK || hFm(p[0] - C.x0, p[1] - C.y0) > HPOOL) rock++; if (Math.abs(p[0] - mid) < 710 && p[1] > -290 && p[1] < 650) o.bad.push('a road through the town');   /* (all of it that the town may ever come to hold: 47-land.js) */ } if (far(P[0], e) > 400) bend.push(l / far(P[0], e)); }
  bend.sort((a, b) => a - b); o.along = +(ax / n).toFixed(2); o.bend = [bend[0], bend[bend.length >> 1], bend[bend.length - 1]].map(v => +v.toFixed(2)); o.rock = +(rock / pts).toFixed(3);
  // (how many roads leave the heart of each region, how many of the hearts lie well off the middle, and where one road leaves another between them)
  const ways = C.regs.filter(r => !r.home).map(r => { let w = 0; for (const q of big) { let b = -1, bd = 34; q.pts.forEach((p, k) => { const d = far(p, [r.cx, r.cy]); if (d < bd) { bd = d; b = k; } }); if (b >= 0) w += (b > 1 ? 1 : 0) + (b < q.pts.length - 2 ? 1 : 0); } return w; });
  o.ends = ways.filter(w => w === 1).length; o.on = ways.filter(w => w >= 2).length; o.none = ways.filter(w => !w).length; o.forks = C.forks.length; o.aside = C.regs.filter(r => !r.home && Math.max(Math.abs(r.cx - r.x - HREG.w / 2), Math.abs(r.cy - r.y - HREG.h / 2)) > 250).length;
  // (from the street, over the ground of roads and tracks and nothing else. To a stronghold: to the open ground before its gate, where its track leaves it or a road runs by)
  { const w = C.dw, at = (x, y) => ((y - C.y0) >> 2) * w + ((Math.max(C.x0 + 30, Math.min(C.x0 + W - 30, x)) - C.x0) >> 2), S = new Uint8Array(C.rd.length), q = [at(mid, 184)]; S[q[0]] = 1; while (q.length) { const c = q.pop(); for (const p of [c + 1, c - 1, c + w, c - w, c + w + 1, c + w - 1, c - w + 1, c - w - 1]) if (p >= 0 && p < S.length && !S[p] && C.rd[p] <= 134) { S[p] = 1; q.push(p); } }
    const by = (x, y, m) => { const c = at(x, y), k = m >> 2; for (let j = -k; j <= k; j++) for (let i = -k; i <= k; i++) if (S[c + j * w + i]) return true; return false; };
    for (const r of C.regs) if (!by(r.cx, r.cy, 32)) o.bad.push('no road to ' + r.name); for (const s of C.sites) { const K = C.castles[s.id]; if (!(K ? by(K.gate.x, K.yS + 48, 24) : by(s.x, s.y, 80))) o.bad.push('no way to the ' + s.kind + ' ' + s.id); }
    for (const s of C.way.stones) if (rd(s.x, s.y) > 236 && !by(s.x, s.y, 520)) o.bad.push('a waystone by no road: ' + s.reg); for (const sg of [-1, 1]) if (!big.some(r => r.hw === 10 && r.pts.some(p => (p[0] - mid) * sg > W / 2 - 20 && by(p[0], p[1], 48)))) o.bad.push('the old road does not come to the edge, ' + sg); }
  for (const K of Object.values(C.castles)) { let u = 0; for (let y = K.yN; y <= K.yS; y += 8) for (let x = K.x0; x <= K.x1; x += 8) if (rd(x, y) <= 128) u++; if (u > 6) o.bad.push('a road under the walls of ' + K.id); }
  // (every river crossed square: how many degrees off, at the worst)
  o.off = 0; o.over = 0; for (const r of C.roads) for (const Q of C.rivers) { const at = y => { const k = Math.max(0, Math.min(Q.length - 1.001, (y - C.y0 + 24) / 32)), i = k | 0; return Q[i][0] + (Q[i + 1][0] - Q[i][0]) * (k - i); };
    for (let k = 1; k < r.pts.length; k++) { const [a, b] = [r.pts[k - 1], r.pts[k]]; if ((a[0] - at(a[1])) * (b[0] - at(b[1])) >= 0) continue; const s = (at(b[1] + 16) - at(b[1] - 16)) / 32, c = Math.abs((b[0] - a[0]) - (b[1] - a[1]) * s) / far(a, b) / Math.hypot(1, s); o.over++; o.off = Math.max(o.off, Math.round(Math.acos(Math.min(1, c)) * 57.3)); } }
  // (who goes by them)
  const M = hWornMiles(); o.miles = [-1, 1].map(sg => M.filter(m => m.sg === sg).length); const X = C.wild.filter(p => p.k === 'cross'); o.shrines = X.map(p => Math.round(Math.min(...C.forks.map(f => far(f, [p.x, p.y]))))); const G0 = C.sanct.list.find(p => p.k === 'sign'); o.sign = Math.round(rd(G0.x, G0.y));
  // (the ashen ground that lies past the edge of its region)
  let ash = 0, past = 0; for (let j = 0; j < C.th; j++) for (let i = 0; i < C.tw; i++) if (C.fa[j * (C.tw + 1) + i] > 127) { ash++; if (hRegAt(C.x0 + i * 16 + 1, C.y0 + j * 16 + 1).bio !== 'ash') past++; } o.past = +(past / ash).toFixed(3);
  o.sig = JSON.stringify(C.roads.map(r => [r.hw, r.pts.map(p => p.map(Math.round))])); return o; }"""
# the ground its roads run over, in squares of 128 pixels (but for the street, which every world has)
GROUND = "() => [...new Set([].concat(...HC.roads.filter(r => r.hw >= 6).map(r => r.pts.filter(p => hInCountry(p[0], p[1], 0) && !(Math.abs(p[0] - hMid()) < 900 && Math.abs(p[1] - 184) < 200)).map(p => ((p[1] - HC.y0) >> 7) * 70 + ((p[0] - HC.x0) >> 7)))))]"
# the way to the town for a raid out of every hall and every far camp, as 7-raids.js looks for it: [how many there are, those
# from whose gate no open ground leads to the town, how many ways the way-finder finds]
RAIDS = """() => { const C = HC, mid = hMid(), w = C.tw, S = C.sites.filter(s => s.kind === 'hold' || (s.kind === 'camp' && C.regs[s.reg].ring === 3)), seen = new Uint8Array(C.k.length), q = [hTileOf(mid + 700, 184)], no = []; let n = 0; seen[q[0]] = 1;
  while (q.length) { const o = q.pop(), i = o % w; for (const p of [i ? o - 1 : -1, i < w - 1 ? o + 1 : -1, o - w, o + w]) if (p >= 0 && p < seen.length && !seen[p] && hTileCost(p, false, 4)) { seen[p] = 1; q.push(p); } }
  for (const s of S) { const [x, y] = hSiteDoor(s), P = hPath(x, y, mid + (x < mid ? -700 : 700), 184, { team: 4, most: BALANCE_CONFIG.world.raidSearch[C.cv], out: { cx: mid, cy: 184, rx: 660, ry: 300, n: 4 } }); if (!seen[hTileOf(x, y)]) no.push(s.kind + ' ' + s.id); if (P && !P.partial) n++; } return [S.length, no, n]; }"""

t = Town()

# ---------------- older worlds ----------------
r = {json.dumps(k): t.pg.evaluate(PRINT, k) for k in json.loads('[%s]' % ','.join(GOLD))}
t.check('a country of each older kind is to the tile what it always was, and all that stands in it stands where it stood', r == GOLD, [k for k in GOLD if r[k] != GOLD[k]] or len(r))

# ---------------- six new worlds ----------------
SEEDS, V, on = (3, 7, 11, 19, 31, 4242), {}, {}
for s in SEEDS:
    cv = t.pg.evaluate(NEW, s); V[s] = t.pg.evaluate(LOOK); V[s]['raids'] = t.pg.evaluate(RAIDS); on[s] = set(t.pg.evaluate(GROUND)); sig = V[s].pop('sig')
    if s == 3: first = sig
    print(s, V[s], flush=True)
L = list(V.values())
t.check('a world begun now has a country of the fourth kind', all(v['cv'] == 4 for v in L), [v['cv'] for v in L])
t.check('its roads run every way, and no more across and down than any other (ruled ones did for two thirds of their length)', all(v['along'] < .4 for v in L), [v['along'] for v in L])
t.check('they bend: half of them by a twentieth of their length or more, and some much more than others', all(v['bend'][1] >= 1.05 and v['bend'][2] >= v['bend'][0] + .25 for v in L), [v['bend'] for v in L])
t.check('many a region lies at the end of its road, others on the way to the next, and none by itself', all(v['ends'] >= 10 and v['on'] >= 10 and v['none'] == 0 for v in L), [[v['ends'], v['on'], v['none']] for v in L])
t.check('roads leave one another out between the regions as well, and the hearts of the regions lie anywhere in them', all(v['forks'] >= 25 and v['aside'] >= 15 for v in L), [[v['forks'], v['aside']] for v in L])
same = [round(len(on[a] & on[b]) / min(len(on[a]), len(on[b])), 2) for i, a in enumerate(SEEDS) for b in SEEDS[:i]]
t.check('no two worlds have the same roads: where one has a road another has one about as often as chance would have it (a sixth; ruled ones, half)', max(same) < .33, same)
t.check('by road and track alone one comes from the street to every region, every place and both edges of the country; no road through the town, none under a stronghold', all(v['bad'] == [] for v in L), {s: v['bad'][:4] for s, v in V.items() if v['bad']})
t.check('hardly any of it runs over high rock or through a pool (of the ruled ones a fifth did)', all(v['rock'] <= .06 for v in L), [v['rock'] for v in L])
t.check('every river is crossed square, on a bridge', all(v['over'] >= 6 and v['off'] <= 8 for v in L), [[v['over'], v['off']] for v in L])
t.check('milestones stand along the old road on either hand, the signpost by it, and each crossroads shrine by a fork', all(min(v['miles']) >= 4 and v['sign'] <= 192 and len(v['shrines']) == 3 and max(v['shrines']) <= 330 for v in L), [[v['miles'], v['sign'], v['shrines']] for v in L])
# (the way-finder gives up on about one in twenty, as it did on the ruled roads: such a band goes the rest in a straight line)
t.check('open ground leads to the town from the gate of every hall and every far camp, and a raid finds its way along it', all(v['raids'][0] >= 3 and v['raids'][1] == [] for v in L) and sum(v['raids'][2] for v in L) >= .8 * sum(v['raids'][0] for v in L), [v['raids'] for v in L])
t.check("no land ends along its region's edge: some of the ashen ground lies past it", all(v['past'] >= .06 for v in L), [v['past'] for v in L])
t.pg.evaluate(NEW, 3); t.check('the same seed makes the same roads', t.pg.evaluate(LOOK)['sig'] == first, len(first))

# ---------------- the map, and the roads underfoot ----------------
# (the map at its furthest, all of the country seen; and any line on it a pixel wide and a view long, as the regions' bounds were drawn)
MAP = """([seed, cv]) => { if (UI.open) closeUI(); SEED = seed; hearthLoad(null); if (cv) { HS.cv = cv; hCountrySize(cv); } HC.key = null; hearthBegin(true); HBESTS.t = 1e12; HS.nextRaid = 1e12; HS.come = 1e12; HS.tech.maps = 1; for (const R of HC.regs) { HS.seen[R.id] = 1; hFogRegion(R); } return HC.cv; }"""
RULED = """(() => { HMAP.z = 0; render(1); const P = CanvasRenderingContext2D.prototype, f = P.fillRect; let n = 0; P.fillRect = function (x, y, w, h) { const V = HMAP.view, on = V && x >= V[0] - 1 && x + w <= V[0] + V[2] + 1 && y >= V[1] - 1 && y + h <= V[1] + V[3] + 1; if (on && ((w === 1 && h > 150 && x > V[0] && x < V[0] + V[2] - 1) || (h === 1 && w > 150 && y > V[1] && y < V[1] + V[3] - 1))) n++; return f.apply(this, arguments); }; try { render(1); } finally { P.fillRect = f; } return [n, HMAP.drawn.roads === HC.roads.length]; })()"""
lines = []
for s, cv in ((3, 0), (7, 0), (4242, 0), (3, 3)):
    t.pg.evaluate(MAP, [s, cv]); t.step(3); t.key('KeyM'); t.step(2); lines.append(t.js(RULED)); t.shot('hearth_roads_map_%s.png' % (s if not cv else 'before')); t.key('Escape'); t.step(2)
t.check('the map has every road on it, and no ruled line between one region and the next, of a new world or an older one', all(q == [0, True] for q in lines), lines)
# (a place on the ground, by day: the first fork out past the first milestone, the bridge of the widest road there is, the sharpest bend)
t.pg.evaluate(NEW, 3); t.js("G.clock = .4; 0")
for name, at in (('fork', "HC.forks.find(f => Math.hypot(f[0] - hMid(), f[1] - 184) > 1500)"),
                 ('bridge', "(() => { for (const r of HC.roads.slice().sort((a, b) => b.hw - a.hw)) for (const p of r.pts) if (hKindAt(p[0], p[1]) === HK.bridge) return p; })()"),
                 ('bend', "(() => { let b = null, bd = -1; for (const r of HC.roads) if (r.hw === 6) for (let k = 8; k < r.pts.length - 8; k++) { const p = r.pts[k], a = r.pts[k - 8], c = r.pts[k + 8], d = 1 - Math.hypot(a[0] - c[0], a[1] - c[1]) / 384; if (d > bd) { bd = d; b = p; } } return b; })()")):
    t.js("(p => { const u = HU.cmd; u.x = u.px = p[0]; u.y = u.py = p[1]; u.inv = 1e9; TOWN.camX = p[0]; TOWN.camY = p[1]; TOWN.snap = 1; return 1; })(%s)" % at); t.step(20); t.shot('hearth_roads_%s.png' % name)
t.done()
