# The villages outside the outlaws' camps and the other wardens' halls (16-hearth/96-hamlets.js; BALANCE_CONFIG.hamlet),
# and their garrisons between fights. Checked here, over a few countries:
#   plan     every stronghold has one, on open ground of its own: off the walls, the way to the gate, roads, water, rock and
#            every other place; no two of its pictures side by side in one another, and the nearer of two never over the
#            foot of the further; the same village each time it is worked out, whatever the town has done meanwhile; and
#            each picture as big as the plan takes it to be
#   grow     nothing on the first morning; more from day to day, one thing at a time, begun in the morning and standing by
#            the evening, to a whole village; what stands is in the way of whoever walks there, and no tree stands in it;
#            the stronghold's stores and its gate are the better for each step
#   folk     as many people as there are beds, at different works by day, walking from one to the next; round their fire of
#            an evening; indoors at night, with light in the windows of those homes only; and out again in the morning
#   scare    someone of yours comes near: they run in, and stay in until it has been quiet a while. A scout, not so soon.
#            The horn up behind the wall: the same. At peace nobody runs, and they wave
#   fallen   the place falls: what stands stays as it is, its people gone and its fires out; under your banner it goes on
#   yard     the men of the yard sit about their fire or stand by it, one keeping the watch; and all are up at the horn
#   friends  a friend's game has the same village, the same people, at the same work; and sees the garrison sitting
#   python3 tests/hearth/hamlets.py [part ...]
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(HERE), 'helpers'))
from hearth import Town
MAKE = re.search(r'MAKE = """(.*?)"""', open(os.path.join(HERE, 'castles.py')).read(), re.S).group(1)
want = set(sys.argv[1:]) or {'plan', 'grow', 'folk', 'scare', 'fallen', 'yard', 'friends'}

QUIET = "HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; HS.witch.told.bolt = 1; HS.told.leash = 1; HARMY.sel = 7; hOrder('hold')"
# WHEN(day, clock): the day and the hour. OFF(id, d): open ground about d from the fire of that stronghold's village, on the
# side away from its walls. HOLD(id, d, n): the warden there for n ticks, unhurt whoever comes. NEAR(id, d): the same, the
# village met, laid out and looked at. VIL(id): what there is of it. RUN(n): ticks
TOOLS = """(() => {
  window.WHEN = (d, c) => { HS.day = d; G.clock = c; updateSun(); HHAM.now = 0; for (const id in HHAM.V) { hHamLook(HHAM.V[id]); HHAM.V[id].work = null; HHAM.V[id].on = 0; } };
  window.VOF = id => { hHamFresh(); if (!HHAM.V[id]) HHAM.V[id] = hHamPlan(HC.sites[id], HC.castles[id]); return HHAM.V[id]; };
  window.PIN = (x, y) => { const c = HU.cmd; c.x = c.px = x; c.y = c.py = y; c.path = null; c.mx = null; c.inv = 1e9; c.hp = c.maxhp; c.st = 'idle'; TOWN.snap = 1; };
  window.OFF = (id, d) => { const V = VOF(id), K = HC.castles[id], a0 = Math.atan2(V.y - (K.yN + K.yS) / 2, V.x - K.x); for (const da of [0, .25, -.25, .5, -.5, .8, -.8, 1.1, -1.1]) for (const r of [d, d + 30, d - 30]) { const x = V.x + Math.cos(a0 + da) * r, y = V.y + Math.sin(a0 + da) * r * .8, k = HC.k[hTileOf(x, y)]; if (!hFree(x, y, 6, 0) && (k === HK.grass || k === HK.wood)) return [x, y]; } return [V.x + Math.cos(a0) * d, V.y + Math.sin(a0) * d * .8]; };
  window.HOLD = (id, d, n) => { const p = OFF(id, d); PIN(p[0], p[1]); for (let i = 0; i < n; i++) { tick(); PIN(p[0], p[1]); } return p; };
  window.NEAR = (id, d) => { const V = VOF(id); HOLD(id, d, 24); hHamLook(V); return [V.x, V.y]; };
  window.VIL = id => { const V = HHAM.V[id]; return { on: V.on, gone: V.gone, sig: V.sig, scare: V.scare, x: V.x, y: V.y, ppl: V.work ? V.work.P.map(f => ({ id: f.id, in: f.in, act: f.act, x: Math.round(f.x), y: Math.round(f.y), carry: f.carry, wave: f.wave > 0 ? 1 : 0, T: f.T ? f.T.i : -1 })) : [] }; };
  window.RUN = n => { for (let i = 0; i < n; i++) tick(); return 0; }; return 1; })()"""

t = None
if want - {'friends'}:
    t = Town(); t.grow(); t.step(60); t.js(QUIET); t.js(TOOLS)
    seed = 50; pick = t.js(MAKE + '(%d)' % seed)
    while not all(k in pick for k in ('fort', 'castle')) and seed < 90:
        seed += 1; pick = t.js(MAKE + '(%d)' % seed)
    t.step(4); print('    country', seed, pick, flush=True)
    M = t.js("BALANCE_CONFIG.hamlet"); FULL = {'camp': 12, 'hold': 15}

if 'plan' in want:
    tot = []; bad = []
    for sd in (seed, 61, 62):
        t.js(MAKE + '(%d)' % sd); t.step(2)
        o = t.js("""(() => { const C = HC, M = BALANCE_CONFIG.hamlet, out = []; for (const id in C.castles) { const s = C.sites[id], K = C.castles[id], V = VOF(id), w = [];
          for (const T of V.T) { const L = [T.x - T.w / 2, T.y - T.h, T.x + T.w / 2, T.y];
            for (let x = L[0]; x <= L[2]; x += 6) for (let y = T.y - T.d; y <= T.y; y += 5) { const o = hTileOf(x, y), k = C.k[o], lx = x - C.x0, ly = y - C.y0;
              if (k !== HK.grass && k !== HK.wood) w.push(T.n + ' on ' + k); if (!C.ok[o]) w.push(T.n + ' cut off'); if (hMapAt(C.rd, lx, ly) < 128) w.push(T.n + ' on a road'); if (hMapAt(C.wt, lx, ly) < 136) w.push(T.n + ' wet');
              if (x > K.x0 - M.wall + 9 && x < K.x1 + M.wall - 9 && y > K.yN - 60 && y < K.yS + M.wall - 9) w.push(T.n + ' at the walls'); if (Math.abs(x - K.gate.x) < M.way - 9 && y > K.yS && y < K.yS + M.front - 9) w.push(T.n + ' before the gate');
              for (const q of C.sites) if (q !== s && Math.hypot(q.x - x, q.y - y) < q.r) w.push(T.n + ' in ' + q.kind); for (const Q of Object.values(C.castles)) if (Q !== K && x > Q.x0 - 30 && x < Q.x1 + 30 && y > Q.yN - 60 && y < Q.yS + 60) w.push(T.n + ' at another fort'); }
            for (const q of V.T) { if (q.i <= T.i) continue; if (Math.abs(T.x - q.x) >= (T.w + q.w) / 2) continue; const [a, b] = T.y > q.y ? [T, q] : [q, T]; if (a.n === 'o' || b.n === 'o') { if (a.y - a.h < b.y - 2) w.push('fire hidden'); } else if (a.y - a.h < b.y) w.push(a.n + ' over ' + b.n); } }
          out.push([+id, V.kind, V.T.map(q => q.n).join(''), Math.round(Math.hypot(V.x - K.x, V.y - (K.yN + K.yS) / 2)), [...new Set(w)]]); } return out; })()""")
        tot += o; bad += [[sd] + q for q in o if q[4]]
    print('    %d strongholds; things found room for:' % len(tot), sorted({q[2] for q in tot}, key=len)[-1], '... the least:', min((q[2] for q in tot), key=len), flush=True)
    t.check('every stronghold of three countries has its village: a fire and a home at the least, most of them the whole of it', len(tot) > 15 and all('o' in q[2] and 'a' in q[2] for q in tot) and sum(len(q[2]) >= (9 if q[1] == 'camp' else 10) - 1 for q in tot) > len(tot) * .6, [q[:4] for q in tot if len(q[2]) < 7])
    t.check('...on ground of its own: dry, off the roads, clear of its walls and of the way to its gate, of every other place and stronghold; and no picture in the side of another, nor over the foot of one behind it', not bad, bad[:4])
    o = t.js("""(() => { const id = Object.keys(HC.castles)[0], a = hHamPlan(HC.sites[id], HC.castles[id]), f = V => JSON.stringify([V.x, V.y, V.T.map(q => [q.n, q.x, q.y, q.seed, q.L])]);
      const cut = [...HFREE.cut], n = HC.nodes.length; for (let i = 0; i < 40; i++) HFREE.cut.add(hTileOf(a.x + i * 5, a.y)); for (const T of a.T) HC.nodes.push({ k: 'logs', x: T.x, y: T.y - 4, xn: 1 }); HS.lots['9n'] = { k: 'house', lv: 1, up: 0, b: 0, seed: 1, acc: 0, x: a.x, y: a.y }; const b = hHamPlan(HC.sites[id], HC.castles[id]); delete HS.lots['9n']; HC.nodes.length = n; HFREE.cut.clear(); for (const q of cut) HFREE.cut.add(q); return [f(a) === f(b), a.T.length]; })()""")
    t.check('the same village each time it is worked out, whatever has been felled, built or laid down there meanwhile', o[0] and o[1] > 2, o)
    o = t.js("""(() => { const bad = []; for (const k in HHAM_Z) HHAM_Z[k].forEach((z, i) => { const lv = k === 'cookfire' ? 1 : k === 'stall' ? 3 : k === 'well' ? 1 : i + 1, s = hearthSprite(k, lv, 2); if (s.w > z[0] || s.h > z[1]) bad.push([k, lv, s.w, s.h, z]); }); return bad; })()""")
    t.check('each picture is no bigger than the plan takes it to be', o == [], o)
    t.js(MAKE + '(%d)' % seed); t.step(4)

if 'grow' in want:
    for tier, kind in (('fort', 'camp'), ('castle', 'hold')):
        i = pick[tier]; t.js("NEAR(%d, 340)" % i)
        L = t.js("""(id => { const s = HC.sites[id], V = VOF(id), out = []; for (let d = 1; d <= 22; d++) for (const c of [.95, .2, .69]) { WHEN(d, c); out.push([d, hDayPhase(), hHamDone(s), V.S.filter(q => q[0] > 0).length, V.S.filter(q => q[1] > 0).length, V.S.reduce((a, q) => a + q[0], 0)]); } return out; })(%d)""" % i)
        done = [q[2] for q in L]; lvl = [q[5] for q in L]; going = [q[4] for q in L]
        print('    ' + tier + ': steps done, morning, noon and evening of each day:', done, flush=True)
        t.check('%s: nothing on the first morning, more from day to day, and a whole village in the end' % tier, done[0] == 0 and all(b >= a for a, b in zip(done, done[1:])) and all(b >= a for a, b in zip(lvl, lvl[1:])) and done[-1] == FULL[kind] and 8 <= next(q[0] for q in L if q[2] == FULL[kind]) <= 20, done)
        t.check('...about one step in a day: begun in the morning, standing by the evening', all(b - a <= (1 if kind == 'camp' else 2) for a, b in zip(done, done[1:])) and all(g == 0 for q, g in zip(L, going) if q[1] > .6) and sum(1 for q, g in zip(L, going) if .1 < q[1] < .5 and g) >= FULL[kind] - 4, going)
        o = t.js("""(id => { const s = HC.sites[id], K = HC.castles[id], V = VOF(id), sum = q => HRES.reduce((a, r) => a + q[r], 0); WHEN(1, .95); hBlocksBuild(); hTownBlocks(); const a = sum(hCastleHoard(s, K, 'store')), g0 = hHamGateK(s), f0 = V.T.filter(T => T.k !== 'farm' && hFree(T.x, T.y - 3, 3, 0)).length, C = HC;
          WHEN(22, .3); hHamLook(V); TOWN.bkey = ''; HOLD(id, 340, 70); const T = V.T.filter(T => !T.no), hard = T.filter(q => q.k !== 'farm'), stop = hard.filter(q => hFree(q.x, q.y - 3, 3, 0)).length, wood = T.filter(q => [-1, 0, 1].some(e => C.k[hTileOf(q.x + e * q.w / 2, q.y - 2)] === HK.wood || C.k[hTileOf(q.x + e * q.w / 2, q.y + 12)] === HK.wood)).map(q => q.n), under = hard.filter(q => HFREE.under.has(hTileOf(q.x, q.y - 4))).length;
          return { a, b: sum(hCastleHoard(s, K, 'store')), g0, g1: hHamGateK(s), f0, stop, hard: hard.length, wood, under }; })(%d)""" % i)
        print('    ' + tier + ':', o, flush=True)
        t.check('%s: what stands is in the way of whoever walks there, no tree stands in it, and nothing stood there before' % tier, o['f0'] == 0 and o['stop'] == o['hard'] == o['under'] >= 4 and o['wood'] == [], o)
        t.check("%s: its stores hold more for it, and its gate stands longer" % tier, abs(o['b'] / o['a'] - (1 + M['hoard'] * FULL[kind])) < .12 and o['g0'] == 1 and abs(o['g1'] - (1 + M['gate'] * FULL[kind])) < .001, o)
    # a gate really takes that many more blows, and what is raised can be seen going up
    o = t.js("""(id => { const s = HC.sites[id], L = hLandOf(s), hits = d => { WHEN(d, .95); L.g = 1; let n = 0; const b = { cz: id, x0: 0, x1: 9, y0: 0, y1: 9 }; while (L.g > 0 && n < 9999) { hCastleGateHurt(b, 10, null); n++; } L.g = 1; return n; }; const r = [hits(1), hits(22)]; delete L.g; delete L.gd; return r; })(%d)""" % pick['fort'])
    t.check('the gate of the fort takes so many more blows', o[1] > o[0] and abs(o[1] / o[0] - (1 + M['gate'] * 12)) < .06, o)
    # (another country just opened, or one with no such strongholds at all: the villages met before are not looked for in it)
    o = t.js("""(id => { NEAR(id, 200); WHEN(22, .3); render(1); const C = HC, K = C.castles, met = hHamMet().length, err = []; C.castles = {}; try { render(1); tick(); render(1); } catch (e) { err.push(String(e)); } const none = hHamMet().length; C.castles = K; render(1); return { met, none, back: hHamMet().length, err }; })(%d)""" % pick['fort'])
    t.check('in a country without their strongholds nothing of the villages is drawn or lived in, and nothing fails', o['met'] > 0 and o['none'] == 0 and o['back'] == o['met'] and o['err'] == [], o)

DAY = pick and t and t.js("(id => { const s = HC.sites[id]; for (let d = 1; d < 30; d++) { WHEN(d, .95); if (hHamDone(s) >= 12) return d; } return 22; })(%d)" % pick['fort']) if want & {'folk', 'scare', 'fallen'} else None
if 'folk' in want:
    i = pick['fort']; t.js("NEAR(%d, 300)" % i)
    t.js("window.__pc = hHamPeace; hHamPeace = () => true; 0")   # (peace: how they live when nobody frightens them; the fright is the next part's)
    beds = t.js("(id => { WHEN(%d, .95); const V = VOF(id); return V.T.filter(T => T.k === 'house').reduce((a, T) => a + BALANCE_CONFIG.hamlet.sleep[V.S[T.i][0]], 0); })(%d)" % (DAY + 1, i))
    acts = {}; places = {}; moved = 0; out = []
    for c in (.06, .13, .2, .27, .34, .4):
        t.js("WHEN(%d, %s); HOLD(%d, 300, 420)" % (DAY + 1, c, i)); b = t.js("VIL(%d)" % i)
        out.append(sum(1 for q in b['ppl'] if not q['in']))
        for q in b['ppl']:
            acts.setdefault(q['act'] or ('in' if q['in'] else 'walk'), 0); acts[q['act'] or ('in' if q['in'] else 'walk')] += 1; places.setdefault(q['id'], set()).add((round(q['x'] / 12), round(q['y'] / 12)))
    print('    beds', beds, 'out of doors by day:', out, 'at:', acts, flush=True)
    t.check('as many people as there are beds, and all of them out and about by day', beds >= 4 and all(n == min(beds, M['most']) for n in out), [beds, out])
    t.check('...at different works, and each at more than one in a day', len(set(acts) - {'walk', 'in'}) >= 5 and all(len(p) >= 3 for p in places.values()), [acts, {k: len(v) for k, v in places.items()}])
    # they walk from one to the next: nobody jumps
    o = t.js("""(id => { WHEN(%d, .1); HOLD(id, 300, 4); const at0 = OFF(id, 300), V = HHAM.V[id]; let most = 0, went = 0, stuck = 0; for (let k = 0; k < 2600; k++) { const P = V.work.P, was = P.map(f => [f.x, f.y, f.in]); tick(); PIN(at0[0], at0[1]); V.work.P.forEach((f, i) => { const w = was[i]; if (!w || w[2] || f.in) return; const d = Math.hypot(f.x - w[0], f.y - w[1]); if (d > most) most = d; went += d; if (hFree(f.x, f.y, 1, 0)) stuck++; }); } return [Math.round(most * 100) / 100, Math.round(went), stuck, V.work.P.length]; })(%d)""" % (DAY + 1, i))
    print('    in 2600 ticks: the longest step, the way gone in all, ticks inside something:', o, flush=True)
    t.check('they walk from one to the next, round what stands there, and nobody jumps', o[0] < 2.2 and o[1] > 300 and o[2] < 60, o)
    t.js("WHEN(%d, .52); HOLD(%d, 300, 200)" % (DAY + 1, i)); e = t.js("VIL(%d)" % i)
    t.check('of an evening they are round their fire, on its logs first', all(not q['in'] and abs(q['x'] - e['x']) < 50 and abs(q['y'] - e['y']) < 28 for q in e['ppl']) and sum(q['act'] == 'sit' for q in e['ppl']) == 2 and len({(q['x'], q['y']) for q in e['ppl']}) == len(e['ppl']), e['ppl'])
    # night: they go home on foot; the windows of the homes they are in are lit, and of no other
    LIT = """(id => { const V = HHAM.V[id], list = [], lights = [], shine = []; hHamList(list, lights, shine, V.box[0], V.box[2], V.box[1], V.box[3]); return [shine.length, lights.length, new Set(V.work ? V.work.P.filter(f => f.in && f.T).map(f => f.T.i) : []).size]; })(%d)""" % i
    ev = t.js(LIT); t.js("G.clock = .8; updateSun(); HHAM.now = 0; HOLD(%d, 300, 20)" % i); n0 = t.js("VIL(%d)" % i); t.js("HOLD(%d, 300, 900)" % i); n1 = t.js("VIL(%d)" % i); nl = t.js(LIT); dn = t.js("G.dn")
    print('    lit homes, evening and night:', ev, nl, 'indoors soon after dark and later:', sum(q['in'] for q in n0['ppl']), sum(q['in'] for q in n1['ppl']), flush=True)
    t.check('at night they walk home and are all indoors', dn <= .3 and sum(q['in'] for q in n0['ppl']) < len(n0['ppl']) and all(q['in'] for q in n1['ppl']), [dn, n0['ppl'], n1['ppl']])
    t.check('a home is lit when somebody is in it, and only then', ev[0] == ev[2] == 0 and nl[0] == nl[2] >= 2 and nl[1] == nl[0] + 1 + t.js("(id => { const V = HHAM.V[id]; let n = 0; for (const T of V.T) if (T.k === 'house' && V.S[T.i][0]) n += hearthSprite('house', V.S[T.i][0], T.seed).glow.length; return n; })(%d)" % i), [ev, nl])
    t.js("(id => { WHEN(%d, .3); PIN(VOF(id).x + 60, VOF(id).y + 90); RUN(200); G.banner = null; TOWN.feed.length = 0; for (let i = 0; i < 40; i++) render(1); })(%d)" % (DAY + 1, i)); t.shot('hearth_hamlet.png')
    t.js("hHamPeace = window.__pc; 0")

# (a garrison that has not yet seen anybody: whoever watched from the wall in the part before may have blown the horn)
ANEW = "(() => { for (const k in HSITE.live) hSiteDespawn(HC.sites[k]); HSITE.live = {}; })()"
if 'scare' in want:
    i = pick['fort']; t.js(ANEW); t.js("WHEN(%d, .2); NEAR(%d, 380); HOLD(%d, 380, 300)" % (DAY + 1, i, i)); a = t.js("VIL(%d)" % i)
    # (the warden walks up; the garrison is kept out of it: they are a fort's business)
    HUSH = "for (const u of HU.list) if (u.team !== 0) { u.brain = () => {}; u.spd = 0; } 0"
    t.js(HUSH); t.js("(id => { const f = HHAM.V[id].work.P.find(f => !f.in); PIN(f.x + 60, f.y + 20); HU.cmd.sneak = 0; for (let k = 0; k < 14; k++) { tick(); PIN(f.x + 60, f.y + 20); } })(%d)" % i); b = t.js("VIL(%d)" % i)
    t.js("RUN(900)"); c = t.js("VIL(%d)" % i); t.js(HUSH)
    t.check('nobody near: they go about their work. Someone of yours comes near: they run for their doors, are all in, and stay in while the warden stands there', a['scare'] == 0 and not all(q['in'] for q in a['ppl']) and b['scare'] > 0 and any(q['act'] == 'flee' or q['in'] for q in b['ppl']) and all(q['in'] for q in c['ppl']) and c['scare'] == M['hide'], [a['ppl'][:3], b['ppl'][:3], c['scare'], c['ppl'][:3]])
    t.js("HOLD(%d, 380, %d)" % (i, M['hide'] - 120)); d = t.js("VIL(%d)" % i); t.js("HOLD(%d, 380, 900)" % i); e = t.js("VIL(%d)" % i)
    t.check('they stay in until it has been quiet a while, and then come out to their work', all(q['in'] for q in d['ppl']) and not any(q['in'] for q in e['ppl']), [d['scare'], d['ppl'][:3], e['ppl'][:3]])
    # (everyone but one indoors, and somebody so far from that one: 72 is within what frightens, but not from a scout, who goes unseen; 36 is, from a scout too)
    o = t.js("""(id => { const V = HHAM.V[id], at = (d, s) => { V.scare = 0; WHEN(%d, .2); HOLD(id, 380, 3); V.scare = 0; const f = V.work.P.find(f => !f.in); if (!f) return null; for (const g of V.work.P) g.in = g === f ? 0 : 1; PIN(f.x - d, f.y); HU.cmd.sneak = s; hHamScan(V, 0); const r = V.scare > 0 ? 1 : 0; HU.cmd.sneak = 0; V.scare = 0; V.on = 0; return r; }; return [at(72, 0), at(72, 1), at(36, 1), at(130, 0)]; })(%d)""" % (DAY + 1, i))
    t.check('a scout can come much nearer before they run; and from further off nobody minds', o == [1, 0, 1, 0], o)
    o = t.js("""(id => { const V = HHAM.V[id]; WHEN(%d, .2); const p = HOLD(id, 380, 3), S = HSITE.live[id]; if (!S) return null; const was = S.alarm; for (let k = 0; k < 600; k++) { S.alarm = 1; tick(); PIN(p[0], p[1]); } const a = V.work.P.map(f => f.in); S.alarm = was; V.scare = 0; return a; })(%d)""" % (DAY + 1, i))
    t.check('the horn up behind the wall: the same', o and all(o), o)
    o = t.js("""(id => { window.__pc = hHamPeace; hHamPeace = () => true; const V = HHAM.V[id]; WHEN(%d, .2); PIN(V.x + 20, V.y + 40); RUN(4); let wave = 0, fled = 0; for (let k = 0; k < 900; k++) { const f = V.work.P[k %% V.work.P.length]; if (k %% 60 === 0 && !f.in) PIN(f.x + 26, f.y + 8); tick(); for (const g of V.work.P) { if (g.wave > 0) wave = 1; if (g.in || g.act === 'flee') fled++; } } hHamPeace = window.__pc; return [wave, fled]; })(%d)""" % (DAY + 1, i))
    t.check('at peace nobody runs, and they wave', o == [1, 0], o)
    o = t.js("(id => { const s = HC.sites[id], a = hHamPeace(s), L = hLandOf(s); L.own = 1; const b = hHamPeace(s); L.own = 0; HU.truce[hCastleTeam(s)] = 1; const c = hHamPeace(s); HU.truce = {}; return [a, b, c]; })(%d)" % i)
    t.check('(peace: under your banner, or with a truce between you)', o == [False, True, True], o)

if 'fallen' in want:
    i = pick['fort']
    o = t.js("""(id => { const s = HC.sites[id], V = VOF(id), L = hLandOf(s), c0 = L.c, w0 = G.days, see = () => { for (const k in HHAM.V) if (+k !== id) HHAM.V[k].on = 0; hHamLook(V); return [hHamDone(s), V.S.map(q => q[0]).join('')]; }; WHEN(6, .7); HOLD(id, 380, 30); const a = see(), n = V.work ? V.work.P.length : 0;
      L.c = worldDays(); hHamLook(V); HOLD(id, 380, 30); const b = see(), P = V.work, list = [], lights = [], shine = []; hHamList(list, lights, shine, V.box[0], V.box[2], V.box[1], V.box[3]); const li = lights.length, sh = shine.length, ls = list.length;
      G.days += 5; HS.day += 5; HHAM.now = 0; const c = see(); L.own = 1; hHamLook(V); const d = see(); HOLD(id, 380, 30); const e = V.work ? V.work.P.length : 0; L.own = 0; L.c = c0; G.days = w0; HHAM.now = 0; return { a, n, b, P: P ? 1 : 0, li, sh, ls, c, d, e }; })(%d)""" % i)
    print('    ', o, flush=True)
    t.check('the place falls: its village stays as it was that day, however many go by, nobody in it and its fires out', o['n'] >= 1 and o['b'] == o['a'] == o['c'] and o['P'] == 0 and o['li'] == o['sh'] == 0 and o['ls'] > 2, o)
    t.check('under your banner it goes on, and there are people in it again', o['d'][0] >= o['a'][0] + 4 and o['e'] >= o['n'], o)

    # burned from the war table: the days till it is lived in again are counted from later on, but its village stood still from
    # that very day; kept so in a save; and lived in again on its day, whether anybody goes to look or not
    o = t.js("""(id => { const s = HC.sites[id], V = VOF(id), L = hLandOf(s), was = [L.c, L.bu, G.days, HS.day], B = HSITE_BACK[s.kind], see = () => { HHAM.now = 0; hHamLook(V); return [V.gone, V.S.map(q => q[0]).join('')]; }, on = d => { G.days += d; HS.day += d; }; WHEN(5, .7); const out = { a: see() };
      L.bu = 1; L.c = worldDays() + B; out.b = see(); on(4); out.c = see(); const S = { land: {} }; hLandLoad(S, JSON.parse(JSON.stringify(hLandSave()))); out.kept = [S.land[id].bu, Math.abs(S.land[id].c - L.c) < .02]; on(2 * B - 5); out.d = see(); on(1.1); out.e = see();
      L.bu = 0; L.c = worldDays(); out.f = see(); on(B - .5); out.g = see(); on(.6); out.h = see(); [L.c, L.bu, G.days, HS.day] = was; HHAM.now = 0; hHamLook(V); return out; })(%d)""" % i)
    print('    ', o, flush=True)
    t.check('burned from the war table: its village stays as it was on that day, empty, and is kept so with the town', o['a'][0] == 0 and o['b'] == [1, o['a'][1]] and o['c'] == o['b'] == o['d'] and o['kept'] == [1, True], o)
    t.check('...and a place emptied and left alone is lived in again on its day, though nobody has been near it', o['e'][0] == 0 and o['f'][0] == 1 and o['g'][0] == 1 and o['h'][0] == 0, o)
    # whatever of yours stands there first: nothing of theirs is raised in it
    o = t.js("""(id => { const V = VOF(id); WHEN(22, .3); hHamLook(V); const T = V.T.find(T => T.k === 'house'), up = () => { hHamLook(V); return [V.S[T.i][0], T.no]; }, a = up(); HS.lots['b91'] = { k: 'house', lv: 1, up: 0, b: 0, seed: 1, acc: 0, x: T.x, y: T.y }; const b = up(), others = V.T.filter(q => q !== T && Math.abs(q.x - T.x) > 90 && q.no).length; delete HS.lots['b91']; const c = up(); const m0 = hCampAt; hCampAt = () => ({ x: T.x, y: T.y }); const d = up(); hCampAt = m0; return { a, b, others, c, d, e: up() }; })(%d)""" % i)
    t.check('where something of yours stands, or a camp of yours is pitched, nothing of theirs is raised; the rest of it is', o['a'][0] > 0 and o['b'] == [0, 1] and o['others'] == 0 and o['c'] == o['a'] == o['e'] and o['d'] == [0, 1], o)

if 'yard' in want:
    i = pick['fort']
    # (nobody sees the warden: what the men of the yard do between fights)
    t.js("window.__h0 = hHostile; hHostile = function (a, b, d) { return a && b && (a.team === 0 || b.team === 0) ? false : __h0(a, b, d); }; 0")
    t.js("WHEN(9, .3); (id => { const K = HC.castles[id]; for (const k in HSITE.live) hSiteDespawn(HC.sites[k]); HSITE.live = {}; const L = hLandOf(HC.sites[id]); L.c = 0; L.n = -1; delete L.m; PIN(K.x, K.yS + 170); for (let k = 0; k < 900; k++) { tick(); PIN(K.x, K.yS + 170); } })(%d)" % i)
    Y = """(id => { const V = HSITE.live[id], q = V && V.Q && V.Q.yard, K = HC.castles[id]; if (!q) return null; return { st: q.wb.st, alarm: V.alarm, post: [q.ax, q.ay], men: q.units.filter(hAlive).map(u => ({ x: Math.round(u.x - K.fire[0]), y: Math.round(u.y - K.fire[1]), sat: u.sat | 0, pose: hFrameOf(u)[0], mv: u.moving > .1 ? 1 : 0, in: hCastleIn(K, u.x, u.y) })) }; })(%d)""" % i
    seen = []; o = None
    for _ in range(8):
        o = t.js(Y); seen.append(o); t.js("(id => { const K = HC.castles[id]; for (let k = 0; k < 420; k++) { tick(); PIN(K.x, K.yS + 170); } })(%d)" % i)
    men = [m for q in seen if q for m in q['men'][1:]]
    print('    the yard now and then:', [[(m['x'], m['y'], m['sat'], m['pose']) for m in q['men']] for q in seen if q][:3], flush=True)
    t.check('the men of the yard: about their fire, some sitting and some standing, all inside the walls', len(men) >= 12 and all(m['in'] for m in men) and sum(abs(m['x']) < 60 and abs(m['y']) < 45 for m in men) > len(men) * .7 and any(m['sat'] for m in men) and any(not m['sat'] for m in men) and all(m['pose'] == 'q' for m in men if m['sat'] and not m['mv']), men[:6])
    t.check('...one of them keeping the watch, on their feet; and they change places now and then', all(not q['men'][0]['sat'] for q in seen if q) and len({(m['x'] // 6, m['y'] // 6) for m in men}) >= 4, [q['men'][0] for q in seen if q][:4])
    t.js("hHostile = window.__h0; hCastleAlarm(HC.sites[%d], HU.cmd, 1); RUN(3)" % i); a = t.js(Y); t.js("RUN(3)"); b = t.js(Y)
    t.check('the horn: every one of them is up', a and a['alarm'] and not any(m['sat'] or m['pose'] == 'q' for m in b['men']), b)

if t:
    t.done()   # (this page is closed before the next two are opened)
if 'friends' in want:
    from wire import Wire
    w = Wire(); h, g = w.host, w.guest
    for p in (h, g):
        p.evaluate(TOOLS)
    h.evaluate(QUIET)
    # the nearest stronghold with a village, and both wardens by it, well off, under a truce (each game walks them for itself)
    i = h.evaluate("(() => { const L = Object.values(HC.castles).map(K => [Math.hypot(K.x - hMid(), K.y - 184), K.id]).sort((a, b) => a[0] - b[0]); return L.find(q => VOF(q[1]).T.length > 6)[1]; })()")
    for p in (h, g):
        p.evaluate("(id => { hHamPeace = () => true; HS.day = 15; G.clock = .2; updateSun(); HHAM.now = 0; NEAR(id, 260); })(%d)" % i)
    w.run(600)
    A = "(id => { const V = HHAM.V[id]; return { plan: V.T.map(q => [q.n, q.x, q.y, q.seed]), sig: V.sig, S: V.S.map(q => q[0]), ppl: V.work ? V.work.P.map(f => [f.id, f.tr, Math.round(f.x / 14), Math.round(f.y / 14), f.act]) : null, day: HS.day, ph: Math.round(hDayPhase() * 100) }; })(%d)" % i
    a, b = h.evaluate(A), g.evaluate(A)
    w.check("a friend's game has the same village, as far on", a['plan'] == b['plan'] and a['sig'] == b['sig'] and a['S'] == b['S'] and len(a['plan']) > 6 and '1' in a['sig'], [a['sig'], b['sig'], a['day'], b['day']])
    same = sum(1 for p, q in zip(a['ppl'] or [], b['ppl'] or []) if p[0] == q[0] and p[1] == q[1] and abs(p[2] - q[2]) <= 1 and abs(p[3] - q[3]) <= 1)
    w.check('...with the same people, and nearly all of them at the same place in both games', a['ppl'] and len(a['ppl']) == len(b['ppl']) and same >= len(a['ppl']) - 1, [a['ppl'], b['ppl'], a['ph'], b['ph']])
    # a peace made while a friend is in, and one that ends: their game knows of it, so that nobody runs from them there
    h.evaluate("(() => { HS.rivals.forEach((r, i) => { r.truce = 0; delete HU.truce[3 + i]; }); HS.rivals[1].truce = HS.day + 6; HU.truce[4] = 1; G.dirty = true; })()"); w.run(700); a = g.evaluate("[HS.rivals[1].truce, HU.truce[3] | 0, HU.truce[4] | 0]")
    h.evaluate("(() => { HS.rivals[1].truce = 0; delete HU.truce[4]; G.dirty = true; })()"); w.run(700); b = g.evaluate("[HS.rivals[1].truce, HU.truce[4] | 0]")
    w.check("a peace made while a friend is in the town holds in their game too, and is over there when it is over", a[0] > 0 and a[1:] == [0, 1] and b == [0, 0], [a, b])
    # the garrison sits by its fire in the friend's game too
    for p in (h, g):
        p.evaluate("(id => { const K = HC.castles[id]; hHostile = () => false; PIN(K.x + (HCO.hostW ? 30 : 0), K.yS + 170); })(%d)" % i)
    sat = 0
    for _ in range(14):
        w.run(120); o = [p.evaluate("HU.list.filter(u => u.sat && hFrameOf(u)[0] === 'q').length") for p in (h, g)]
        if o[0] and o[1]:
            sat = o; break
    w.check('the men of a yard who have sat down by their fire sit in a friend\'s game too', bool(sat), sat)
    w.done()
