# Raid twists (brief 4.9). Checked here: when a raid the director sends brings a twist (not before the town has stood
# two raids, not without a wall, not under a blood moon, never the same twice running); and each of the four, with both
# ends of its decision: a ram that breaks the gate in the time its banner gives when it is left alone, and that burns
# when you hold E by it; snatchers who take one of your people (a banner with the name), the one carried freed when the
# carrier falls, or gone down the road (and home again with a peace), or gone as the raid ends (no banner over the card,
# and held all the same); a band sent at your mine while the rest come on (a banner whose time is true to the road), the
# mine lost when nobody comes, held when they are beaten; a champion who halts the band and calls you out (a card that
# waits for an answer, with the chance and the cost, after any banner standing), met and beaten, met and lost (the cost
# paid as said), or refused. No words stand over the thing to act on and no arrow at the edge of the screen points to it
# (kept plain, 63-calm.js): a small '!' on the corner map says where it is, or at its edge which way, and what it is when
# it is pointed at (hTroubleAt), and the map has it too; whoever is carried off is seen over the shoulder of the one who
# has them; and each is told on the raid's card at the end.
import os, re, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import TIP, TROUBLE, Town

# (every string a frame draws, by drawText or by textS: each is wrapped once, and two frames drawn)
DRAWN = """(() => { if (!window.__dt) { window.__dt = drawText; window.__ts = textS; drawText = function (c, s, ...a) { if (window.__on) window.__got.push(String(s)); return window.__dt.call(this, c, s, ...a); }; textS = function (c, s, ...a) { if (window.__on) window.__got.push(String(s)); return window.__ts.call(this, c, s, ...a); }; } window.__got = []; window.__on = 1; render(1); render(1); window.__on = 0; return window.__got; })()"""
# (CLEAR: no raid, no card, no banner, no twist about. WALL: a gate of this level on the west road and on the east.
# TW: a raid from rival ri asking for twist k, from a strong enough rival in a town that has stood two raids. NEAR: its
# first band put on its road, this far short of the gate. STAND: the warden here, whole, and a moment for the camera.
# END: the raid over, all of them off the field, and its card. FEED: what the town was told since the last CLEAR)
SETUP = """(() => {
  window.MARK = () => { window.__m = TOWN.log[0] || null; };
  window.FEED = () => { const o = []; for (const f of TOWN.log) { if (f === window.__m) break; o.push(f.text); } return o; };
  window.CLEAR = () => { MARK(); G.bannerQ.length = 0; G.banner = null; const S = HS; for (const u of HU.list) if (u.team >= 3) u.gone = true; S.raid = null; HTW.site = null; HTW.ram = null; S.nextRaid = 1e9; TOWN.ask = null; TOWN.report = null; TOWN.repq = [];
    S.rivals.forEach((r, i) => { r.truce = 0; delete HU.truce[3 + i]; r.owe = null; r.termsT = 0; r.out = 0; }); };
  window.WALL = (w, e) => { HS.gate.w = { lv: w, hp: w ? HGATE[w].hp : 0, down: 0 }; HS.gate.e = { lv: e, hp: e ? HGATE[e].hp : 0, down: 0 }; hBlocksBuild(); };
  window.TW = (k, ri, str) => { CLEAR(); const S = HS, rv = S.rivals[ri]; rv.str = Math.max(str || 6, rv.str); rv.down = 0; rv.capDown = 0; S.raids = Math.max(2, S.raids); HTW.force = k; return hRaidStart('assault', ri); };
  window.NEAR = (R, D) => { const g = R.groups[0]; g.x = hGateX(g.side) + g.side * D; g.y = 184; g.pi = g.pts.length - 1; g.wait = 0; };
  window.STAND = (x, y, n) => { const u = HU.cmd; u.x = u.px = x; u.y = u.py = y; u.hp = u.maxhp; u.st = 'idle'; TOWN.snap = 1; for (let i = 0; i < (n === undefined ? 20 : n); i++) tick(); };
  window.HOME = () => STAND(hMid(), 186, 0);
  window.BANNERS = () => [G.banner, ...G.bannerQ].filter(Boolean).map(b => [b.text, b.sub || '']);
  window.ASK = () => { const A = TOWN.ask; return A && { title: A.title, lines: A.lines.map(l => Array.isArray(l) ? l[0] : l), opts: A.opts.map(o => [o[0], !!o[2], o[4] || 'btn:' + o[0]]), hold: !!A.hold, speed: hearthSpeed() }; };
  window.CARD = () => { const Rp = TOWN.report; return Rp && { title: Rp.title, lines: Rp.lines.map(l => Array.isArray(l) ? l[0] : l) }; };
  window.END = R => { for (const g of R.groups) g.st = 'out'; R.st = 'on'; for (const u of R.units) if (!u.dead) u.gone = true; TOWN.report = null; TOWN.repq = []; hRaidEnd(R); return CARD(); };
  window.AT = () => { const a = hTwistAt(); return a && a.t; };
  return 1; })()"""

t = Town()
t.grow(); t.step(300)
t.js("for (const a of HS.army) a.tr = 0; HS.nextRaid = 1e9; G.says = []; G.sayCur = null; closeUI()")
t.js(SETUP)
# (a town of more than five, as the snatchers want: a few more walk in, and are given a moment to)
t.js("(() => { while (HS.folk.length < 8) hFolkCome(); })()"); t.step(900)
t.pg.mouse.move(1180, 620)   # (the pointer off the bar at the top, whose card it would open over the pictures)


# the mark on the corner map: one, where the thing lies from the warden (or at the edge, on its side), and what it says
# when the pointer is on it. [as it should be, what was found]
def marked(at, words):
    m, c, ui = t.js(TROUBLE), t.js("[HU.cmd.x, HU.cmd.y]"), t.js("VS.ui")
    if len(m) != 1:
        return False, [m, at, c]
    dx, dy = (at[0] - c[0]) / 16, (at[1] - c[1]) / 16
    there = (abs(m[0][0] - dx) <= 2.5 and abs(m[0][1] - dy) <= 2.5) or (m[0][2] <= 4 and m[0][0] * dx >= 0 and m[0][1] * dy >= -4)
    t.pg.mouse.move(m[0][3] * ui, m[0][4] * ui); said = t.js(TIP); t.pg.mouse.move(1180, 620); t.js("render(1)")
    return there and said[:1] == [words], [m, [dx, dy], said]


def click(name):
    t.js("render(1); render(1)")
    at = [q for q in t.tags() if q[0] == name]
    if at:
        t.click(at[-1][1], at[-1][2])
    return bool(at)


# ---------------- which raids bring one ----------------
# (each plan: the twists it could have (a ram wants a gate on its road, snatchers an open road, a champion a captain, and
# none comes from probes or thieves), the last twist left out; then whether the director's pick gave it one, and which)
g = t.js("""(() => { const S = HS, was = S.raids, ties = hTies(), m0 = S.endg.moon; for (const r of S.rivals) r.str = Math.max(6, r.str);
  const feas = R => { const tw0 = ties.tw, out = []; for (const k of ['ram', 'grab', 'site', 'duel']) { const Q = JSON.parse(JSON.stringify(R)); HTW.force = k; hTwistPick(Q); HTW.site = null; if (Q.tw) out.push(k); } ties.tw = tw0; HTW.force = ''; return out.filter(k => k !== tw0); };
  const pick = n => { const out = []; for (let i = 0; i < n; i++) { const R = hRaidPlan(undefined, i % 3); if (!R) continue; const can = feas(R); R.free = 1; hTwistPick(R); HTW.site = null; out.push([can, R.tw ? R.tw.k : '']); } return out; };
  CLEAR(); WALL(0, 0); S.raids = 5; const noWall = pick(40);
  WALL(1, 0); S.raids = 1; const early = pick(40);
  S.raids = 2; ties.tw = ''; const on = pick(160);   /* (two raids stood: the first raid that can bring one) */
  S.endg.moon = 1; const moon = pick(30); S.endg.moon = m0;
  const R = hRaidPlan(undefined, 0); R.free = 0; hTwistPick(R); const sent = !!R.tw;
  S.raids = was; ties.tw = ''; return { noWall, early, on, moon, sent }; })()""")
none = [k for c, k in g['noWall'] + g['early'] + g['moon'] if k]
can = [(c, k) for c, k in g['on'] if c]
got = [k for c, k in can if k]
last, again, outside = '', 0, 0
for c, k in g['on']:
    if k:
        again += k == last
        outside += k not in c
        last = k
t.check('before the town has stood two raids, or with no wall, or under a blood moon, or a raid not the director\'s: no twist', not none and not g['sent'] and len(g['noWall']) >= 30, [none[:6], g['sent']])
t.check('once it has stood two, with a wall, about half of the raids that could bring a twist do (%d of %d)' % (len(got), len(can)), len(can) >= 20 and 0.3 * len(can) < len(got) < 0.8 * len(can) and len(set(got)) >= 2 and not any(k for c, k in g['on'] if not c), [len(can), sorted(set(got))])
t.check('one the raid could not have never comes, and never the same twist twice running', again == 0 and outside == 0 and len(got) > 5, [again, outside, got[:12]])

# ---------------- the ram, left alone ----------------
ra = t.js("""(() => { WALL(1, 1); HOME(); const R = TW('ram', 0); if (!R || !R.tw) return { why: R ? 'no twist' : 'no raid' }; const T = R.tw, k0 = T.k; NEAR(R, 300); let n = 0; while (R.groups[0].st !== 'out' && n < 600) { tick(); n++; }
  const M = HTW.ram; window.RA = R; if (!M) return { k0, st: T.st };
  const L = []; hTwistList(L, []); return { k0, st: T.st, mst: M.st, eta: hRamEta(M), side: hSideW(M.sd), crew: M.crew.length, drawn: L.length, banner: BANNERS().find(b => b[0].startsWith('A RAM ON THE')), at: AT(), feed: FEED() }; })()""")
t.check('a ram comes up the road with the band, two to push it', ra.get('k0') == 'ram' and ra.get('st') == 'on' and ra.get('mst') == 'roll' and ra.get('crew') == 2 and ra.get('drawn') == 1, ra)
t.check('its banner names the road, and how long the gate has, from the ram\'s own road and the gate\'s own strength', bool(ra.get('banner')) and ra['banner'][0] == 'A RAM ON THE %s ROAD' % ra['side'].upper() and ra['banner'][1] == 'it breaks the gate in about %d s. go out and burn it: hold E by it' % ra['eta'], ra)
t.check('and the thing to act on is the ram: "THE RAM: BURN IT" (no arrow drawn to it)', ra.get('at') == 'THE RAM: BURN IT' and any('brought a ram up the %s road' % ra.get('side') in f for f in ra.get('feed', [])), ra)
ok, got = marked(t.js("[HTW.ram.x, HTW.ram.y]"), 'THE RAM: BURN IT')
t.check('a small mark on the corner map says where it is, and what it is when it is pointed at', ok, got)
got = t.js(DRAWN)
t.check('no words over the ram ("RAM: THE GATE IN %d s"), and no arrow at the edge of the screen' % ra.get('eta', 0), not any(s.startswith('RAM: ') or s == 'THE RAM: BURN IT' for s in got), [s for s in got if 'RAM' in s])
t.js("(() => { const M = HTW.ram; STAND(M.x - M.sd * 200, 184, 30); })()")
t.shot('hearth_twist_ram.png')
rb = t.js("""(() => { const R = RA, M = HTW.ram, sd = M.sd; HOME(); R.endBy = 1e9; for (const u of R.units) if (!M.crew.includes(u)) u.gone = true; for (const u of M.crew) { u.hp = u.maxhp = 1e7; u.nerve = u.mor = 999; }
  for (const a of HS.army) if (a.u && hAlive(a.u)) { a.u.x = a.u.px = hMid() - sd * 60; a.u.y = a.u.py = 196; a.u.brain = () => {}; }   /* (and nobody of yours goes out to it: soldiers who go for its crew on the road hold it up, and this is the ram left alone) */
  const eta = hRamEta(M); let n = 0; while (M.st !== 'through' && n < 12000) { tick(); n++; } return { eta, n, st: M.st, down: !!hGateOf(sd).down, banner: BANNERS().find(b => b[0] === 'THE RAM IS THROUGH'), side: hSideW(sd) }; })()""")
t.check('left alone, the ram breaks the gate in about the time it said: %d s, said %d s' % (round(rb['n'] / 60), rb['eta']), rb['st'] == 'through' and rb['down'] and abs(rb['n'] / 60 - rb['eta']) <= max(3, rb['eta'] * .12), rb)
t.check('and a banner says so: "THE RAM IS THROUGH"', bool(rb['banner']) and rb['banner'][1] == 'the %s gate is down, and they come in by it' % rb['side'], rb['banner'])
c = t.js("END(RA)")
t.check('the raid\'s card tells it: "the ram broke the %s gate"' % rb['side'], bool(c) and ('the ram broke the %s gate' % rb['side']) in c['lines'], c)

# ---------------- the ram, burned ----------------
rc = t.js("""(() => { WALL(1, 1); HOME(); const R = TW('ram', 1); if (!R || !R.tw) return { why: 'no twist' }; NEAR(R, 300); let n = 0; while (R.groups[0].st !== 'out' && n < 600) { tick(); n++; } const M = HTW.ram; if (!M) return { why: 'no ram' }; window.RC = R; R.endBy = 1e9;
  for (const u of R.units) if (!M.crew.includes(u)) u.gone = true; for (const u of M.crew) { u.x = u.px = M.x + M.sd * 600; u.brain = () => {}; u.hp = u.maxhp = 1e7; }
  STAND(M.x - M.sd * 12, 186, 12); return { near: HWD.near && HWD.near.label, hold: HWD.near && HWD.near.hold, mst: M.st, side: hSideW(M.sd) }; })()""")
t.check('standing by the ram, E sets it alight (held, as long as the brief says)', rc.get('near') == 'set the ram alight' and rc.get('hold') == t.js("BALANCE_CONFIG.twists.ram.burn") and rc.get('mst') in ('roll', 'still'), rc)
t.js("MARK()")
t.pg.keyboard.down('e'); t.step(t.js("BALANCE_CONFIG.twists.ram.burn") + 14); t.pg.keyboard.up('e')
rd = t.js("(() => { const M = HTW.ram; return { st: M && M.st, banner: BANNERS().find(b => b[0] === 'THE RAM BURNS'), feed: FEED(), down: !!hGateOf(M.sd).down }; })()")
t.check('held E by it: the ram burns, and the gate stands', rd['st'] == 'burn' and not rd['down'] and bool(rd['banner']) and rd['banner'][1] == 'the %s gate stands' % rc.get('side') and any(f == 'You set the ram alight. The %s gate stands.' % rc.get('side') for f in rd['feed']), rd)
t.js("G.banner = null; G.bannerQ.length = 0"); got = t.js(DRAWN)
t.check('and no words over it say so (the banner put away first)', 'THE RAM BURNS' not in got, [s for s in got if 'RAM' in s])
t.shot('hearth_twist_ram_burns.png')
c = t.js("END(RC)")
t.check('the raid\'s card tells it: "the ram: burned before the %s gate"' % rc.get('side'), bool(c) and ('the ram: burned before the %s gate' % rc.get('side')) in c['lines'], c)

# ---------------- the snatchers ----------------
# (a gate on one road only: they come in by the other. The one the first of them is put beside is stood out in the
#  street first: the bell has been rung, so everyone is at a door or through it, and whoever is indoors is not taken;
#  left where they were, the snatch hung on someone else being out of doors near enough to be reached in time)
SNATCH = """(ri => { WALL(1, 1); HOME(); const p = hRaidPlan('assault', ri); if (!p) return null; WALL(0, 0); HS.gate[p.side < 0 ? 'w' : 'e'] = { lv: 1, hp: HGATE[1].hp, down: 0 }; hBlocksBuild();
  const R = TW('grab', ri); if (!R || !R.tw) return { why: 'no twist', folk: HS.folk.length }; const T = R.tw; window.RG = R; R.endBy = 1e9; NEAR(R, 800); let n = 0; while (T.st === 'wait' && n < 300) { tick(); n++; }
  if (T.st !== 'seek') return { st: T.st }; const u = T.takers[0], f = HS.folk.filter(f => !f.in && !f.out && !f.shel)[0] || HS.folk.filter(f => !f.out)[0]; f.in = 0; f.x = f.px = hMid() + 30; f.y = f.py = HPLAN.walk; u.x = u.px = f.x + 4; u.y = u.py = f.y; let m = 0; while (T.st !== 'carry' && m < 120) { tick(); m++; }
  const cu = T.takers.find(o => o.carry); window.F = cu && cu.carry; if (!F) return { st: T.st };   // (whoever they took: the one put by the first, or one the second came on first)
  return { st: T.st, sd: hSideW(T.sd), n: T.takers.length, gated: hSideW(p.side), name: F.n, who: T.who, taken: !HS.folk.includes(F), carry: F.n, rv: HS.rivals[ri].n, banner: BANNERS().find(b => b[0].startsWith('THEY HAVE TAKEN')), at: AT(), feed: FEED() }; })"""
ga = t.js(SNATCH + "(2)")
t.check('two snatchers slip in by the open road (the gated one shut to them) and take one of your people', ga.get('st') == 'carry' and ga.get('n') == 2 and ga.get('sd') != ga.get('gated') and ga.get('taken') and ga.get('carry') == ga.get('name') and any(('slipping in by the open %s road' % ga.get('sd')) in f for f in ga.get('feed', [])), ga)
t.check('a banner names who: "THEY HAVE TAKEN %s"' % (ga.get('name') or '').upper(), bool(ga.get('banner')) and ga['banner'][0] == 'THEY HAVE TAKEN ' + ga['name'].upper() and ga['banner'][1] == 'one of %s\'s runs for the %s road with %s: stop them before they are far down it' % (ga['rv'], ga['sd'], ga['name']), ga.get('banner'))
t.check('the thing to act on is the one who carries them: "%s IS CARRIED OFF" (no arrow drawn to it)' % (ga.get('name') or '').upper(), ga.get('at') == (ga.get('name') or '').upper() + ' IS CARRIED OFF', ga.get('at'))
ok, got = marked(t.js("(() => { const u = RG.tw.takers.find(o => o.carry); return [u.x, u.y]; })()"), (ga.get('name') or '').upper() + ' IS CARRIED OFF')
t.check('the mark on the corner map goes with the one who carries them', ok, got)
t.js("(() => { const u = RG.tw.takers.find(o => o.carry); STAND(u.x - 60, u.y, 2); })()")
got = t.js(DRAWN)
t.check('no words over the carrier ("HAS %s"), and no arrow' % (ga.get('name') or '').upper(), not any(s.startswith('HAS ') or s == 'SNATCHER' or s.endswith(' IS CARRIED OFF') for s in got), [s for s in got if s.startswith('HAS') or s == 'SNATCHER' or 'CARRIED' in s])
t.shot('hearth_twist_grab.png')
gb = t.js("""(() => { MARK(); const T = RG.tw, u = T.takers.find(o => o.carry); hFell(u, HU.cmd); tick(); return { st: T.st, freed: T.freed, back: HS.folk.includes(F), fst: F.st, banner: BANNERS().find(b => b[0] === F.n.toUpperCase() + ' IS FREE'), feed: FEED() }; })()""")
t.check('the carrier cut down: they are free, and walk home (a banner says so)', gb['st'] == 'free' and gb['back'] and bool(gb['banner']) and any(f == ga.get('name', '') + ' is free, and walks home.' for f in gb['feed']), gb)
c = t.js("END(RG)")
t.check('the raid\'s card tells it: "snatched, and won back: %s"' % ga.get('name'), bool(c) and ('snatched, and won back: ' + ga.get('name', '')) in c['lines'], c)

# (and the road's far end in rock, on both roads: in some countries the road turns off into rock or water past about
#  750 px, and the point grab.far down it cannot be stood on. ROCK0: the ground as it was, put back after)
t.js("""(() => { const far = HTWC().grab.far; window.ROCK0 = []; for (const sd of [-1, 1]) { const x = hGateX(sd) + sd * far; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const o = hTileOf(x + i * 16, 184 + j * 16); ROCK0.push([o, HC.k[o]]); HC.k[o] = HK.rock; } } return 1; })()""")
ge = t.js(SNATCH + "(1)")
t.check('a second time, someone taken', ge.get('st') == 'carry', ge)
ex = t.js("(() => { const T = RG.tw, gx = hGateX(T.sd), far = HTWC().grab.far; return { ex: T.ex.map(Math.round), raw: [Math.round(gx + T.sd * far), 184], stand: !hFree(T.ex[0], T.ex[1], 5, 3 + RG.ri) && !!HC.ok[hTileOf(T.ex[0], T.ex[1])], down: Math.round((T.ex[0] - gx) * T.sd), far }; })()")
t.check('with the far end of the road in rock, their way out stops short of it, on ground they can stand on, still far down the road', bool(ex) and ex['ex'] != ex['raw'] and ex['stand'] and ex['far'] - 120 <= ex['down'] < ex['far'], ex)
# (the other of the two is stood on the very spot the carrier makes for, and kept there: two bodies do not share a place,
#  and in some countries the one who carried someone off waited at the end of the road for good, a step short of where
#  they were to be counted gone. They are out when they are as near their way out as a body gets)
gf = t.js("""(() => { const R = RG, T = R.tw, u = T.takers.find(o => o.carry), esc = T.takers.find(o => o !== u && hAlive(o)); R.groups.forEach(g => g.wait = 1e6); for (const o of R.units) if (!T.takers.includes(o)) o.gone = true; u.hp = u.maxhp = 1e7; u.safeT = HU.t + 1e9; let n = 0;   /* (and nobody of yours goes for it: soldiers who would have cut it down, or held it up, are no part of "nobody stopped it") */
  if (esc) { esc.brain = null; esc.hp = esc.maxhp = 1e7; esc.safeT = HU.t + 1e9; }
  while (T.st === 'carry' && n < 9000) { if (esc) { esc.x = esc.px = T.ex[0]; esc.y = esc.py = T.ex[1]; esc.mx = null; } tick(); n++; }
  const rv = HS.rivals[R.ri]; return { st: T.st, lost: T.lost, n, esc: !!esc, gap: +Math.hypot(u.x - T.ex[0], u.y - T.ex[1]).toFixed(1), held: hTies().held.filter(h => h[0] === R.ri).map(h => h[1]), banner: BANNERS().find(b => b[0] === F.n.toUpperCase() + ' IS GONE'), hold: rv.hold, rn: rv.n }; })()""")
t.js("(() => { for (const [o, k] of ROCK0) HC.k[o] = k; return 1; })()")
t.check('nobody stopped the carrier: down the road and gone, and held by them; the banner says where, and what would bring them home', gf['st'] == 'gone' and gf['lost'] == ge.get('name') and ge.get('name') in gf['held'] and bool(gf['banner']) and gf['banner'][1] == 'carried down the %s road to %s. peace with %s would bring %s home' % (ge.get('sd'), gf['hold'], gf['rn'], ge.get('name')), gf)
t.check('and that with the other of them standing on the very spot: as near it as a body gets (%s px from it) is out' % gf.get('gap'), gf['st'] == 'gone' and 2 <= gf['gap'] < t.js("HTWC().grab.out || 16") and gf['n'] < 4000, [gf.get('esc'), gf.get('gap'), gf.get('n')])
c = t.js("END(RG)")
t.check('the raid\'s card tells it: "carried off down the %s road: %s"' % (ge.get('sd'), ge.get('name')), bool(c) and ('carried off down the %s road: %s' % (ge.get('sd'), ge.get('name'))) in c['lines'], c)
gh = t.js("""(() => { MARK(); const rv = HS.rivals[1], n0 = HS.folk.length; hTruce(rv, 2); return { n: HS.folk.length - n0, back: HS.folk.some(f => f.n === F.n), held: hTies().held.filter(h => h[0] === 1).length, feed: FEED() }; })()""")
t.check('peace with them, and %s comes home' % ge.get('name'), gh['n'] == 1 and gh['back'] and gh['held'] == 0 and any(f.startswith(ge.get('name', '?') + ' comes home from ') for f in gh['feed']), gh)

gi = t.js(SNATCH + "(0)")
# (the raider's picture, standing the same way each time: CUT, how many of its pixels differ from another: __differs)
t.js("""(() => { window.CUT = u => { const was = [u.st, u.moving, u.face, u.flash, u.guard, HU.t, u.dead, u.gone]; Object.assign(u, { st: 'idle', moving: 0, face: 1, flash: 0, guard: 0, dead: false, gone: false }); HU.t = 6400; const m = mk(120, 120); hUnitDraw(m[1], u, 60, 100); [u.st, u.moving, u.face, u.flash, u.guard, HU.t, u.dead, u.gone] = was; return m[1].getImageData(0, 0, 120, 120).data; };
  window.__differs = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2] || a[i + 3] !== b[i + 3]) n++; return n; }; window.CU = RG.tw.takers.find(o => o.carry); window.CUT0 = CUT(CU); return 1; })()""")
gj = t.js("""(() => { const R = RG, T = R.tw; G.bannerQ.length = 0; G.banner = null; const Rp = END(R); return { slung: __differs(CUT0, CUT(CU)), st: T.st, lost: T.lost, held: hTies().held.some(h => h[0] === R.ri && h[1] === F.n), banners: BANNERS().map(b => b[0]), lines: Rp && Rp.lines }; })()""")
t.check('the raid ends as the carrier slips off the field: gone, held, and told on the card, with no banner over it', gi.get('st') == 'carry' and gj['st'] == 'gone' and gj['lost'] == gi.get('name') and gj['held'] and not any(b.endswith(' IS GONE') for b in gj['banners']) and bool(gj['lines']) and ('carried off down the %s road: %s' % (gi.get('sd'), gi.get('name'))) in gj['lines'], [gi.get('st'), gi.get('name'), gj])
t.check('whoever is carried off is seen on the shoulder of the one who has them', gj['slung'] >= 80, gj['slung'])
t.js("hTruce(HS.rivals[0], 1); CLEAR()")

# ---------------- a band at your mine ----------------
SITE = """(() => { WALL(1, 1); HOME(); const S = HS, rv = S.rivals[0], h = HC.sites[rv.site], mines = HC.sites.filter(s => s.kind === 'mine'); if (!mines.length) return { why: 'no mine' };
  const s = mines.reduce((a, b) => Math.hypot(a.x - h.x, a.y - h.y) <= Math.hypot(b.x - h.x, b.y - h.y) ? a : b); hLandOf(s).own = 1; window.MINE = s;
  const R = TW('site', 0, 8); if (!R || !R.tw) return { why: 'no twist' }; window.RS = R; R.groups.forEach(g => g.wait = 1e6); const P = HTW.site; if (!P) return { why: 'no band' }; window.P = P;
  const d = Math.hypot(P.tx - P.x, P.ty - P.y), k = Math.max(0, d - %d) / d; P.x += (P.tx - P.x) * k; P.y += (P.ty - P.y) * k; return { kind: P.kind, n0: P.n0, st: P.st }; })()"""
sa = t.js(SITE % 1400)
sb = t.js("""(() => { tick(); const B = BANNERS().find(b => b[0].startsWith('THEY GO FOR')); let n = 0; while (P.st === 'road' && n < 4000) { tick(); n++; } return { said: P.said, banner: B, n, st: P.st, at: AT(), rn: HS.rivals[0].n, nm: hTwistSiteName(P), feed: FEED() }; })()""")
m = re.search(r'there in about (\d+) s', (sb.get('banner') or ['', ''])[1])
t.check('a band goes round for your mine while the rest come on: %d of them' % (sa.get('n0') or 0), sa.get('kind') == 'mine' and sa.get('n0') == t.js("BALANCE_CONFIG.twists.site.n") and any(f.startswith('%d of %s\'s people have gone round for %s' % (sa['n0'], sb['rn'], sb['nm'])) for f in sb['feed']), [sa, sb.get('feed')])
t.check('a banner says where, how many, and when they get there: "THEY GO FOR YOUR MINE"', bool(sb.get('banner')) and sb['banner'][0] == 'THEY GO FOR YOUR MINE' and sb['banner'][1].startswith('%d of %s\'s are on the road to %s, there in about ' % (sa['n0'], sb['rn'], sb['nm'])) and sb['banner'][1].endswith('ride out to it, or let it go'), sb.get('banner'))
t.check('and they are there in about the time it said: %d s, said %s s' % (round(sb['n'] / 60), m and m.group(1)), bool(m) and sb['st'] == 'on' and abs(sb['n'] / 60 - int(m.group(1))) <= 2, [sb['n'], m and m.group(1)])
t.check('the thing to act on is the mine: "THEY ARE AT YOUR MINE" (no arrow drawn to it)', sb['at'] == 'THEY ARE AT YOUR MINE', sb['at'])
ok, got = marked(t.js("[P.tx, P.ty]"), 'THEY ARE AT YOUR MINE')
t.check('the corner map marks it at its edge, on its side, and says what it is', ok, got)
t.js("(() => { HMAP.z = 0; hBoardToggle('map'); hMapLook(P.tx, P.ty); render(1); })()")
m = t.js("(() => { const q = HMAP.marks.find(m => m.k === 'edge trouble') || HMAP.marks.find(m => m.k === 'trouble'); return q ? [q.x, q.hy, q.n] : null; })()")   # (its mark at the edge, where the place itself lies off the view, or right under the edge)
if m:
    ui = t.js("VS.ui"); t.pg.mouse.move(m[0] * ui, m[1] * ui)
said = t.js(TIP); t.shot('hearth_twist_map.png'); t.pg.mouse.move(1180, 620); t.js("closeUI(); render(1)")
t.check('and so does the map', bool(m) and said[:1] == ['THEY ARE AT YOUR MINE'], [m, said])
t.js("STAND(P.tx - 200, P.ty, 2)")
got = t.js(DRAWN)
t.check('no words over the mine say how long until it is theirs, and no arrow', not any(re.fullmatch(r'YOUR MINE: THEIRS IN \d+ s', s) or s.endswith(' YOUR MINE') for s in got), [s for s in got if s.startswith('YOUR MINE')])
t.shot('hearth_twist_site.png')
sc = t.js("""(() => { HOME(); let n = 0; while (P.st === 'on' && n < 4000) { tick(); n++; } return { st: P.st, n, own: hLandOf(MINE).own, banner: BANNERS().find(b => b[0] === 'YOUR MINE IS LOST'), rn: HS.rivals[0].n }; })()""")
HOLD = t.js("BALANCE_CONFIG.twists.site.hold")
t.check('nobody rode out: after the time it said, the mine is theirs (and the banner says how to have it back)', sc['st'] == 'taken' and sc['own'] == 0 and HOLD - 40 <= sc['n'] <= HOLD * 1.5 and bool(sc['banner']) and sc['banner'][1] == "%s's people drove your miners off it. walk out and claim it again" % sc['rn'], sc)
c = t.js("END(RS)"); nm = t.js("hTwistSiteName(P)")   # (named as it is now: once its ground is seen, the region is in the name)
t.check('the raid\'s card tells it: "lost while they were at your gate: %s"' % nm, bool(c) and ('lost while they were at your gate: ' + nm) in c['lines'], c)
sa = t.js(SITE % 60)
sd = t.js("""(() => { let n = 0; while (P.st === 'road' && n < 400) { tick(); n++; } if (P.st !== 'on') return { st: P.st }; for (const u of P.q.units) if (u.hp > 0) hFell(u, HU.cmd); tick(); tick(); return { st: P.st, own: hLandOf(MINE).own, dead: P.dead, n0: P.n0, banner: BANNERS().find(b => b[0] === 'YOUR MINE IS HELD') }; })()""")
t.check('those at the mine beaten: it is held, and the banner says how many of theirs lie by it', sd.get('st') == 'held' and sd.get('own') == 1 and bool(sd.get('banner')) and sd['banner'][1] == '%d of %d lie by it' % (sd['dead'], sd['n0']), sd)
t.check('and the mark is gone from the corner map', not t.js(TROUBLE), t.js(TROUBLE))
c = t.js("END(RS)"); nm = t.js("hTwistSiteName(P)")
t.check('the raid\'s card tells it: "held: %s, where %s of %s of theirs lie"' % (nm, sd.get('dead'), sd.get('n0')), bool(c) and ('held: %s, where %s of %s of theirs lie' % (nm, sd.get('dead'), sd.get('n0'))) in c['lines'], c)
t.js("hLandOf(MINE).own = 0; CLEAR()")

# ---------------- their champion ----------------
DUEL = """((ri, seen) => { WALL(1, 1); HOME(); Object.assign(HS.stock, { food: 120, wood: 150 }); const R = TW('duel', ri); if (!R || !R.tw) return { why: 'no twist' }; const T = R.tw; window.RD = R; R.seen = seen; NEAR(R, 600);
  let n = 0; while (T.st === 'wait' && n < 60) { tick(); n++; } if (T.u) { T.u.x = T.u.px = T.sx; T.u.y = T.u.py = T.sy; } const gx = R.groups[0].x, up = []; let m = 0; while (!TOWN.ask && m < 900) { if (hMsgBannerUp()) up.push(m); tick(); m++; }
  const A = ASK(), C = BALANCE_CONFIG.twists.duel; return { st: T.st, who: T.who, p: T.p, pct: T.p === undefined ? -1 : hOddsPct(T.p), word: T.p === undefined ? '' : hOddsWord(T.p), now: T.p === undefined ? -2 : hDuelOdds(T), side: hSideW(T.side), food: Math.floor(HS.stock.food * C.take), wood: Math.floor(HS.stock.wood * C.take), still: Math.abs(R.groups[0].x - gx) < .01 && R.groups[0].st === 'march', m, up: up.length, ask: A }; })"""
da = t.js(DUEL + "(1, 1)")
q = da.get('ask') or {}
t.check('their champion halts the band and calls you out, and the game waits for an answer', da.get('st') == 'call' and q.get('title') == 'A CHALLENGE AT THE %s GATE' % da.get('side', '').upper() and q.get('hold') and q.get('speed') == 0 and da.get('still'), da)
t.check('the card gives the chance, from the same sums the field uses: "You against %s: %s (%s%%)"' % (da.get('who'), da.get('word'), da.get('pct')), bool(q) and q['lines'][1].startswith('You against %s: %s (%d%%).' % (da['who'], da['word'], da['pct'])) and abs(da['p'] - da['now']) < 1e-9, [q and q.get('lines'), da.get('p'), da.get('now')])
t.check('and what losing costs, and what refusing does', bool(q) and ('they take %d food and %d wood, and go.' % (da['food'], da['wood'])) in q['lines'][2] and q['lines'][3] == 'Refuse, and they all come on, %s with them.' % da['who'] and [o[0] for o in q['opts']] == ['MEET ' + da['who'].upper(), 'REFUSE: THEY COME ON'] and [o[2] for o in q['opts']] == ['btn:MEET', 'btn:REFUSE'], q and q.get('opts'))
t.shot('hearth_twist_duel_card.png')
t.js("(() => { const T = RD.tw; STAND(T.u.x - T.side * 200, 184, 2); })()")
got = t.js(DRAWN)
t.check('no words over the champion, nor the chance', not any(s.startswith('CHAMPION') for s in got), [s for s in got if s.startswith('CHAMPION')])
t.js("MARK()")
ok = click('btn:MEET')
dm = t.js("(() => { const T = RD.tw; return { st: T.st, ask: !!TOWN.ask, at: AT(), feed: FEED() }; })()")
t.check('MEET, clicked: go out to them; the thing to act on is where they wait (no arrow drawn to it)', ok and dm['st'] == 'meet' and not dm['ask'] and dm['at'] == da.get('who', '').upper() + ' WAITS' and any(f.startswith('Go out to the %s gate and face %s.' % (da.get('side'), da.get('who'))) for f in dm['feed']), dm)
df = t.js("(() => { const T = RD.tw, u = T.u; STAND(u.x - T.side * 60, u.y, 3); return { st: T.st, banner: BANNERS().find(b => b[0] === 'YOU AND ' + T.who.toUpperCase()) }; })()")
t.check('face to face: "YOU AND %s", and nobody else fights' % da.get('who', '').upper(), df['st'] == 'fight' and bool(df['banner']) and df['banner'][1].startswith('nobody else fights'), df)
dw = t.js("(() => { const R = RD, T = R.tw; T.u.hp = Math.floor(T.u.maxhp * .2); tick(); return { st: T.st, leaving: R.leaving, routed: R.routed, banner: BANNERS().find(b => b[0] === T.who.toUpperCase() + ' YIELDS') }; })()")
t.check('the champion down to a quarter: they yield, and the band turns for home', dw['st'] == 'won' and dw['leaving'] == 1 and dw['routed'] == 1 and bool(dw['banner']) and dw['banner'][1].endswith('and the band turns for home'), dw)
c = t.js("END(RD)")
t.check('the raid\'s card tells it: "you beat %s before the %s gate, and the band went home"' % (da.get('who'), da.get('side')), bool(c) and ('you beat %s before the %s gate, and the band went home' % (da.get('who'), da.get('side'))) in c['lines'], c)

db = t.js(DUEL + "(2, 0)")
t.check('with the horn\'s banner standing, their challenge waits for it (the champion already at the gate), and comes once it is gone', db.get('st') == 'call' and bool(db.get('ask')) and db.get('still') and db.get('up', 0) >= 150 and db.get('m', 0) >= db.get('up', 0) and da.get('m', 99) <= 2 and not t.js("hMsgBannerUp()"), [{k: db.get(k) for k in ('st', 'm', 'up')}, da.get('m')])
click('btn:MEET')
dl = t.js("""(() => { const R = RD, T = R.tw, u = T.u, c = HU.cmd; STAND(u.x - T.side * 60, u.y, 3); if (T.st !== 'fight') return { st: T.st }; const s0 = [HS.stock.food, HS.stock.wood], cost = [Math.floor(s0[0] * BALANCE_CONFIG.twists.duel.take), Math.floor(s0[1] * BALANCE_CONFIG.twists.duel.take)];
  c.hp = Math.floor(c.maxhp * .2); tick(); const out = { st: T.st, paid: R.paid, cost, took: [s0[0] - HS.stock.food, s0[1] - HS.stock.wood], banner: BANNERS().find(b => b[0] === 'YOU YIELD') }; c.hp = c.maxhp; return out; })()""")
t.check('you down to a quarter: you yield, and they take what the card said, and go', dl['st'] == 'lost' and dl.get('paid') == {'food': dl['cost'][0], 'wood': dl['cost'][1]} and dl['took'] == dl['cost'] and bool(dl['banner']) and dl['banner'][1] == '%s takes %d food and %d wood, and the band goes home with it' % (db.get('who'), dl['cost'][0], dl['cost'][1]), dl)
c = t.js("END(RD)")
t.check('the raid\'s card tells it: "%s had the better of you before the %s gate"' % (db.get('who'), db.get('side')), bool(c) and ('%s had the better of you before the %s gate' % (db.get('who'), db.get('side'))) in c['lines'], c)

dr = t.js(DUEL + "(0, 1)")
t.js("MARK()")
ok = click('btn:REFUSE')
dq = t.js("(() => { const R = RD, T = R.tw; return { st: T.st, wait: R.groups[0].wait, waits: T.waits[0] | 0, feed: FEED() }; })()")
t.check('REFUSE, clicked: the band comes on, the champion with it', ok and dr.get('st') == 'call' and dq['st'] == 'refused' and dq['wait'] == dq['waits'] and any(f == 'You will not meet %s. The band comes on, %s with it.' % (dr.get('who'), dr.get('who')) for f in dq['feed']), [dr.get('st'), dq])
c = t.js("END(RD)")
t.check('the raid\'s card tells it: "you would not meet %s: the band came on with them"' % dr.get('who'), bool(c) and ('you would not meet %s: the band came on with them' % dr.get('who')) in c['lines'], c)
t.js("CLEAR(); WALL(0, 0); HOME()")
t.done()
