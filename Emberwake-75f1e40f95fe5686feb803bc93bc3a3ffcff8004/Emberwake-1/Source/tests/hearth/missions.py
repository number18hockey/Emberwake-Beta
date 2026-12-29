# War-table missions (brief 4.14). Checked here, through the table itself (M, a click on the board, the number keys,
# ENTER, the pointer over a party on the road): the chance is shown as a word and a number, the same number is said as
# the party leaves and shown on the road, and it is the chance the dice are thrown at (300 parties sent at a shown 60%
# win between half and seven tenths of the time); every errand's word home is two lines or more, of who went and what
# was there; a hunt thrown back leaves the den with fewer in it, and the table and the goal the den serves say so; a
# fight won is a banner with what was brought home; what a party deals with counts and teaches as by your own hand (a den the
# kennel's plan, the first old place its lost blueprint, an outlaws' stronghold a trophy); and two squads together are "Squads
# II and III" wherever named.
import os, re, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import TIP, Town

GAME = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'game')
# (every string drawn in a frame: drawText is wrapped once, and the frame drawn twice)
DRAWN = """(() => { if (!window.__dt) { window.__dt = drawText; drawText = function (c, s, ...a) { if (window.__on) window.__got.push(String(s)); return window.__dt.call(this, c, s, ...a); }; } window.__got = []; window.__on = 1; render(1); render(1); window.__on = 0; return window.__got; })()"""
# (a party's errand settled with the dice held: Math.random gives each of vs in turn, then the last one again; then the
# party turns for home as at the end of its work. HOME: the last step of the road home, and the telling at the gate)
SETUP = """(() => { window.RES = (M, vs) => { const r = Math.random; let i = 0; Math.random = () => vs[Math.min(i++, vs.length - 1)]; try { hMissionResolve(M); } finally { Math.random = r; } M.st = 'back'; M.t = 0; return M.res; };
  window.HOME = M => { M.t = M.tb - 1; TOWN.report = null; TOWN.repq = []; tick(); tick(); return TOWN.report; };
  window.SEND = (k, s, R, bits) => { const n = HS.missions.length, ok = hMissionSend(k, s, R, bits); return ok && HS.missions.length > n ? HS.missions[HS.missions.length - 1] : null; };
  window.FIT = () => { let b = 0; for (let i = 0; i < 3; i++) if (hSquadFitN(i)) b |= 1 << i; return b; };
  window.MEND = () => { for (const a of HS.army) { a.w = 0; a.mw = 0; a.hp = 1; a.tr = 0; if (a.u) a.u.hp = a.u.maxhp; } };
  return 1; })()"""
# (where a place is on the board, on the page)
BOARD = """((sid) => { const s = HC.sites[sid], C = HC, h = HITS.find(q => q.tag === 'btn:board'), k = h.w / C.tw, ux = h.x + (s.x - C.x0) / 16 * k, uy = h.y + (s.y - C.y0) / 16 * k, r = cv.getBoundingClientRect(), z = r.width / cv.width * VS.ui; return [r.left + ux * z, r.top + uy * z]; })"""

t = Town()
t.grow(); t.step(300)
t.js("for (const a of HS.army) a.tr = 0; for (const R of HC.regs) { HS.seen[R.id] = 1; hFogRegion(R); } G.says = []; G.sayCur = null; closeUI()")
t.js(SETUP)

# ---------------- a den, and a party that weighs at 60% against it ----------------
t.key('KeyM'); t.key('Tab'); t.js("render(1); render(1)")   # (M opens the map; the war table is one tab over: 97-map.js)
den = t.js("""(() => { const C = HC, h = HITS.find(q => q.tag === 'btn:board'), k = h.w / C.tw, apart = q => C.sites.every(o => o === q || Math.hypot(o.x - q.x, o.y - q.y) / 16 * k > 12);
  // (the dens out in the country first, the weakest first, then the one in your own vale: one that a party of the six
  // can weigh at 60% against, their wounds making up the difference)
  const D = C.sites.filter(q => q.kind === 'den' && hSiteHeld(q).length >= 2 && hSiteType(q, 'hunt') === 'beast' && apart(q)).sort((a, b) => (C.regs[a.reg].home ? 1 : 0) - (C.regs[b.reg].home ? 1 : 0) || hMissionFoe('hunt', a) - hMissionFoe('hunt', b));
  for (const s of D) { const foe = hMissionFoe('hunt', s), tgt = foe * Math.pow(1.5, 1 / 1.7), type = hSiteType(s, 'hunt');
    for (const bits of [1, 2, 4, 3, 5, 6, 7]) { const W = hMissionWho(bits)[0]; if (!W.length) continue; for (const a of W) if (a.u) a.u.hp = a.u.maxhp; const full = hMissionPow(W, [], type);
      if (full >= tgt && full * .55 <= tgt) { if (HSITE.live[s.id]) hSiteDespawn(s); const hp = 2 * tgt / full - 1; for (const a of W) { if (a.u) a.u.hp = hp * a.u.maxhp; a.hp = hp; } const us = hMissionPow(W, [], type); return { id: s.id, reg: s.reg, home: !!C.regs[s.reg].home, bits, n: W.length, held: hSiteHeld(s).length, foe, us, type, p: hOdds(us / foe), word: hPctWord(hOdds(us / foe)) }; } } }
  return { dens: D.map(s => [s.id, hMissionFoe('hunt', s)]), full: hMissionPow(hMissionWho(7)[0], [], 'beast'), none: 1 }; })()""")
t.check('a den out in the country, and a party that weighs at 60% against it', bool(den) and not den.get('none') and abs(den['p'] - .6) < 1e-6 and '(60%)' in den['word'], den)
if not den or den.get('none'):
    t.done()

# ---------------- the dice: 300 parties at a shown 60% ----------------
# (each a copy of that party, sent to that den, its errand settled with the game's own dice; whatever it did to the den,
# the town and the roll is put back before the next)
d = t.js("""((sid, bits) => { const S = HS, s = HC.sites[sid], W = hMissionWho(bits)[0], foe = hMissionFoe('hunt', s), type = hSiteType(s, 'hunt'), shown = hTableOddsLine(foe, hMissionPow(W, [], type)), held0 = hSiteHeld(s).length;
  const keep = { army: S.army.slice(), fallen: S.fallen.slice(), news: S.news.slice(), land: JSON.stringify(S.land[sid] || null), worn: JSON.stringify(hTies().worn), feed: TOWN.feed.slice(), log: G.says.slice() };
  let won = 0, short = 0, same = 0, worn = 0, lost = 0, said = 0, told = 0; const word = 'Weighed as they went in: ' + hPctWord(shown[1]) + '.', names = new Set(W.map(a => a.n));
  for (let i = 0; i < 300; i++) {
    const who = W.map(a => Object.assign({}, a, { u: null, hp: hHpOf(a), aw: 0 })); S.army.push(...who);
    const M = { id: 9000 + i, k: 'hunt', rw: -1, site: sid, reg: s.reg, sq: bits, who, pk: [], fk: null, p: shown[1], st: 'out', t: 0, t0: 1, tw: 1, tb: 1, x0: 0, y0: 0, x1: s.x, y1: s.y, res: null };
    hMissionResolve(M); const r = M.res;
    if (r.win) won++; else { lost++; if (hSiteHeld(s).length < held0) worn++; }
    if (r.lines.length < 2) short++; if (Math.abs(r.p - shown[1]) < 1e-9) same++; if (r.lines.some(l => l[0] === word)) said++; if (r.lines.some(l => [...names].some(n => l[0].includes(n)))) told++;
    S.army.splice(0, S.army.length, ...keep.army); S.fallen.splice(0, S.fallen.length, ...keep.fallen); S.news.splice(0, S.news.length, ...keep.news);
    if (keep.land === 'null') delete S.land[sid]; else S.land[sid] = JSON.parse(keep.land); hTies().worn = JSON.parse(keep.worn);
  }
  TOWN.feed.splice(0, TOWN.feed.length, ...keep.feed); G.says = keep.log;
  return { n: 300, won, rate: won / 300, short, same, said, told, worn, lost, shown: shown[0], held0, held1: hSiteHeld(s).length }; })(%d, %d)""" % (den['id'], den['bits']))
t.check('300 parties sent at a shown 60%: between half and seven tenths of them win', .5 <= d['rate'] <= .7 and '(60%)' in d['shown'], d)
t.check('each is thrown at the very chance that was shown', d['same'] == 300, d)
t.check('every one of them has a telling of two lines or more, naming who went, and the chance they went in at', d['short'] == 0 and d['said'] == 300 and d['told'] == 300, d)
t.check('every hunt thrown back left the den with fewer in it', d['lost'] > 0 and d['worn'] == d['lost'] and d['held1'] == d['held0'], d)

# ---------------- the same party, sent through the table ----------------
at = t.js(BOARD + "(%d)" % den['id'])
t.click(at[0], at[1])
sel = t.js("HWT.sel && [HWT.sel.site, HWT.k]")
t.check('a click on the den on the board chooses it, to hunt', sel == [den['id'], 'hunt'], [sel, den['id']])
for i in range(3):
    if den['bits'] >> i & 1:
        t.key('Digit%d' % (i + 1))
got = t.js(DRAWN)
want = t.js("hTableOddsLine(hMissionFoe('hunt', HC.sites[%d]), hMissionPow(hMissionWho(%d)[0], [], '%s'))[0]" % (den['id'], den['bits'], den['type']))
line = [s for s in got if s.startswith('theirs ')]
t.check('the card weighs it in a word and a number: ' + want, t.js("HWT.sq") == den['bits'] and want in line and '(60%)' in want and den['word'].split(' (')[0] in want, [line, want, t.js("HWT.sq")])
t.shot('hearth_missions_card.png')
t.key('Enter'); t.js("render(1); render(1)")
m = t.js("(() => { const M = HS.missions[HS.missions.length - 1]; return M && { id: M.id, p: M.p, k: M.k, site: M.site, said: TOWN.feed.map(f => f.text), word: hPctWord(M.p), who: M.who.map(a => a.n) }; })()")
t.check('sent: the word as they leave carries the same chance', bool(m) and m['k'] == 'hunt' and m['site'] == den['id'] and abs(m['p'] - den['p']) < 1e-6 and any(('Weighed: ' + m['word']) in s for s in m['said']), m)
rc = [q for q in t.tags() if q[0] == 'btn:RECALL']
if rc:
    t.pg.mouse.move(rc[-1][1] - 60, rc[-1][2]); t.js("render(1); render(1)")
tip = t.js("(TOWN.tip || []).map(l => l[0])")
said = ' '.join(t.js(TIP)) if rc else ''
t.check('of that, what is read is the chance they went at, and when they are home', m['word'] in said and 'home in about ' in said, said)
t.check('on the road, the pointer over the party says who went and the chance they went at', bool(rc) and any(('weighed as they went: ' + m['word']) in l for l in tip) and any(m['who'][0] in l for l in tip), [bool(rc), tip])
t.shot('hearth_missions_road.png')
t.key('KeyM'); t.step(1)
r = t.js("""((id) => { const M = HS.missions.find(q => q.id === id); M.t = M.t0 + M.tw - 1; tick(); tick(); const res = M.res; const rep = HOME(M); return { lines: res.lines.map(l => l[0]), win: res.win, rep: rep && rep.title, rl: rep ? rep.lines.length : 0 }; })(%d)""" % m['id'])
t.check('they get there, and the word home tells what happened, in two lines or more, and the chance they went in at', len(r['lines']) >= 3 and any('(60%)' in l and l.startswith('Weighed as they went in') for l in r['lines']) and any(n in ' '.join(r['lines']) for n in m['who']), r)
t.check('home: the telling at the gate', bool(r['rep']) and 'HOME' in r['rep'] and r['rl'] >= 3, r)
log = t.js("TOWN.log.slice(0, 5).map(e => e.text)")
tale = [l for l in r['lines'][1:] if not l.startswith('Weighed')]
t.check('and the chronicle keeps it, for whoever has no cards come up: who went, and how it went', len(tale) >= 2 and any(' home from ' in q and all(l in q for l in tale) for q in log), [tale, log[:3]])
# (one of them does not come home: nothing else says so, the card aside)
d = t.js("""(() => { MEND(); const S = HS, s = HC.sites.find(q => q.kind === 'camp' && hSiteHeld(q).length >= 2 && hMissionKinds(q, HC.regs[q.reg]).includes('raid')); if (!s) return null; if (HSITE.live[s.id]) hSiteDespawn(s);
  const M = SEND('raid', s, HC.regs[s.reg], FIT()); if (!M) return { why: hMissionWhy('raid', s, HC.regs[s.reg], FIT()) }; const a0 = S.army.slice(), f0 = S.fallen.slice(), L0 = hLandOf(s), was = JSON.stringify(L0), res = RES(M, [.01, .001, .001, .99]); HOME(M);
  const o = { lost: res.lost.slice(), log: TOWN.log.slice(0, 5).map(e => e.text), imp: S.imp.slice(0, 5).map(e => e.text) }; S.army.length = 0; S.army.push(...a0); for (const a of a0) a.aw = 0; S.fallen.length = 0; S.fallen.push(...f0); for (const k in L0) delete L0[k]; Object.assign(L0, JSON.parse(was)); return o; })()""")
t.check('and one who does not come home is named in it, and among the important lines', bool(d) and len(d.get('lost', [])) == 1 and any((d['lost'][0] + ' did not come home') in q for q in d['log']) and any((d['lost'][0] + ' did not come home') in q for q in d['imp']), d)

# ---------------- a hunt thrown back, and what it cost the den ----------------
t.js("MEND(); closeUI()")
h = t.js("""(() => { const S = HS, s = HC.sites.find(q => q.kind === 'den' && HC.regs[q.reg].home); if (HSITE.live[s.id]) hSiteDespawn(s); const L = hLandOf(s); L.c = 0; if (L.n < 3) L.n = -1; window.HD = s.id;
  const held0 = hSiteHeld(s).length, g0 = (hGoal() || {}).hint || '', M = SEND('hunt', s, HC.regs[s.reg], FIT()); if (!M) return { why: hMissionWhy('hunt', s, HC.regs[s.reg], FIT()) };
  const res = RES(M, [.99]); HOME(M); return { held0, held1: hSiteHeld(s).length, worn: hTies().worn[s.id], lines: res.lines.map(l => l[0]), win: res.win, day: hTownDay() }; })()""")
t.check('a hunt thrown back from the den in your vale: some of what holds it are dead for it all the same', bool(h.get('held0')) and h['win'] == 0 and h['held1'] < h['held0'] and h['worn'] and h['worn'][0] == h['held0'] - h['held1'] and any('dead for it' in l and str(h['held1']) + ' left' in l for l in h['lines']), h)
t.key('KeyM'); t.key('Tab'); t.js("render(1); render(1)")   # (M opens the map; the war table is one tab over: 97-map.js)
at = t.js(BOARD + "(HD)")
t.click(at[0], at[1])
got = t.js(DRAWN)
k = h['worn'][0]
want = '%d of them %s dead for your last party there, on day %d.' % (k, 'is' if k == 1 else 'are', h['worn'][1])
t.check('the table\'s card for the den says what the last party cost it', t.js("HWT.sel && HWT.sel.site") == t.js("HD") and any(want.split(' there')[0] in s for s in got), [want, [s for s in got if 'dead' in s or 'Held' in s]])
t.shot('hearth_missions_worn.png')
t.key('KeyM'); t.step(1)
# (the goal the den serves: a town on to CLEAR THE WOLF DEN, its earlier goals done)
g = t.js("""(() => { const S = HS, L = (k, kind) => { S.lots[k] = { k: kind, lv: 1, up: 0, b: 0, seed: 5, acc: 0 }; delete S.ruins[k]; }; L('4n', 'lumber'); L('3s', 'farm'); L('-4n', 'mason'); L('5n', 'forge');
  S.gear.w = Math.max(1, S.gear.w); S.sanct.scout = 1; S.told.scoutHome = 1; S.told.scouted = 1; const g = hGoal(); return g && { t: g.t, hint: g.hint }; })()""")
got = ' '.join(t.js(DRAWN))
t.check('and the goal the den serves says so too: CLEAR THE WOLF DEN, "(your hunt killed %d)"' % k, bool(g) and g['t'] == 'CLEAR THE WOLF DEN' and ('(your hunt killed %d)' % k) in g['hint'] and 'your hunt' in got and 'killed %d)' % k in got, [g, 'your hunt' in got])
t.shot('hearth_missions_goal.png')

# ---------------- a fight won: a banner, and what they brought ----------------
t.js("MEND()")
w = t.js("""(() => { const S = HS, s = HC.sites.find(q => q.kind === 'camp' && hSiteHeld(q).length >= 2 && hMissionKinds(q, HC.regs[q.reg]).includes('raid')); if (!s) return null; if (HSITE.live[s.id]) hSiteDespawn(s);
  for (const r of ['wood', 'stone', 'iron']) S.stock[r] = 0; const M = SEND('raid', s, HC.regs[s.reg], FIT()); if (!M) return { why: hMissionWhy('raid', s, HC.regs[s.reg], FIT()) }; const res = RES(M, [.01, .99]);
  G.bannerQ.length = 0; G.banner = null; const rep = HOME(M), B = [G.banner].concat(G.bannerQ).find(b => b && b.text === res.bn); return { win: res.win, bn: res.bn, sub: B && B.sub, rep: rep && rep.title, lines: rep && rep.lines.map(l => l[0]), loot: res.loot, rt: rep && rep.t, bt: G.banner && G.banner.t }; })()""")
t.check('a camp raided and won: a banner says so, with what they brought home', bool(w) and w.get('win') == 1 and bool(w['bn']) and bool(w['sub']) and ' home with ' in w['sub'] and any(r in w['sub'] for r in w['loot']), w)
t.check('and the telling at the gate lists it, going into the store', bool(w) and any(l.startswith('into the store: ') for l in (w.get('lines') or [])), w)
t.check('the telling waits until the banner is gone: never one over the other', bool(w) and w.get('rt') is not None and w.get('bt') is not None and w['rt'] + 231 - w['bt'] <= 0, w and [w.get('rt'), w.get('bt')])
t.step(80); t.shot('hearth_missions_won.png')

# ---------------- every errand's word home is two lines or more ----------------
t.js("MEND()")
e = t.js("""(() => { const S = HS, out = {}, R = HC.regs.find(R => !R.home && !HC.sites.some(q => q.reg === R.id && q.kind === 'hold')) || HC.regs[0], cnt = r => r ? r.lines.length : 0;
  const run = (name, k, s, reg, vs) => { MEND(); const M = SEND(k, s, reg, FIT()); if (!M) { out[name] = ['not sent', hMissionWhy(k, s, reg, FIT())]; return null; } const res = RES(M, vs); const rep = HOME(M); out[name] = [cnt(res), rep ? rep.lines.length : 0, res.lines.map(l => l[0])]; return M; };
  run('scout', 'scout', null, R, [.99]); run('forage', 'forage', null, R, [.99]); run('hunt', 'hunt', null, R, [.99]); run('seen while scouting', 'scout', null, R, [.0001, .99]);
  const camp = HC.sites.find(q => q.kind === 'camp' && hSiteHeld(q).length >= 2 && hMissionKinds(q, HC.regs[q.reg]).includes('raid')); if (camp) { if (HSITE.live[camp.id]) hSiteDespawn(camp); run('raid thrown back', 'raid', camp, HC.regs[camp.reg], [.99]); run('burn', 'burn', camp, HC.regs[camp.reg], [.01, .99]); }
  const mine = HC.sites.find(q => q.kind === 'mine' && hMissionKinds(q, HC.regs[q.reg]).includes('take')); if (mine) { if (HSITE.live[mine.id]) hSiteDespawn(mine); run('take', 'take', mine, HC.regs[mine.reg], [.01, .99]); }
  // (called home on the road)
  MEND(); { const M = SEND('scout', null, R, FIT()); M.t = 5; hMissionRecall(M); const rep = HOME(M); out['called home'] = [cnt(M.res), rep ? rep.lines.length : 0, M.res.lines.map(l => l[0])]; }
  // (somebody had been there before them)
  const c2 = HC.sites.find(q => q.kind !== 'hold' && hSiteHeld(q).length >= 1 && hMissionKinds(q, HC.regs[q.reg]).includes('raid')); if (c2) { MEND(); if (HSITE.live[c2.id]) hSiteDespawn(c2); const M = SEND('raid', c2, HC.regs[c2.reg], FIT()); const L = hLandOf(c2), keep = JSON.stringify(L); L.c = Math.max(.01, worldDays()); L.n = 0; const res = RES(M, [.99]); S.land[c2.id] = JSON.parse(keep); const rep = HOME(M); out['nothing left to do'] = [cnt(res), rep ? rep.lines.length : 0, res.lines.map(l => l[0])]; }
  // (everyone of the party gone from the roll before it got there)
  MEND(); { const M = SEND('forage', null, R, FIT()), gone = M.who.slice(); for (const a of gone) S.army.splice(S.army.indexOf(a), 1); const res = RES(M, [.99]); for (const a of gone) { a.aw = 0; S.army.push(a); } const rep = HOME(M); out['nobody on the roll'] = [cnt(res), rep ? rep.lines.length : 0, res.lines.map(l => l[0])]; }
  // (a hearth in the realm, won and lost)
  const RR = S.realm, i = hRealmOrder().find(i => RR.w[i].h !== RR.me.h); if (RR.on && i >= 0) for (const [name, vs, mt] of [['realm raid won', [.01, .99], 1], ['realm raid lost', [.99], 3]]) { MEND(); RR.w[i].mt = mt; const ok = hRealmRaid(i, FIT()), M = S.missions.find(M => M.rw === i); if (!ok || !M) { out[name] = ['not sent', hRealmRaidWhy(i, FIT())]; continue; } const res = RES(M, vs); const rep = HOME(M); out[name] = [cnt(res), rep ? rep.lines.length : 0, res.lines.map(l => l[0])]; }
  return out; })()""")
for name in ('scout', 'forage', 'hunt', 'seen while scouting', 'raid thrown back', 'burn', 'take', 'called home', 'nothing left to do', 'nobody on the roll', 'realm raid won', 'realm raid lost'):
    q = e.get(name)
    t.check('the word home from "%s" is two lines or more, and so is its telling at the gate' % name, bool(q) and q[0] != 'not sent' and q[0] >= 2 and q[1] >= 2, q)
q = e.get('realm raid lost') or [0, 0, []]
t.check('a raid thrown back from a hearth of the realm still costs it some of its might', any('lost people at its gate too: its might is' in l for l in q[2]), q)

# ---------------- what it counts for: the same as by your own hand ----------------
# (the dice the lowest for who wins and the highest for who is hurt, so nobody is. A den hunted empty is the deed that teaches the
# kennel; the first old place made quiet holds its lost blueprint, the next only by chance, and the word home says so; an outlaws'
# stronghold raided is a trophy of its rank, once, whatever is done there after; one burned is none until its ground is taken)
t.js("MEND()")
c = t.js("""(() => { const S = HS, out = {}, all = HCRAFTS.all, C = S.craft, keep = JSON.stringify([C.known, C.did]), got0 = S.mat.got.blueprint, top = () => TOWN.log[0], told = e0 => TOWN.log.slice(0, Math.max(0, TOWN.log.indexOf(e0))).filter(e => e.text.startsWith('A trophy: ')).length;   /* (since: the log keeps only so many) */
  const go = (k, s) => { MEND(); if (HSITE.live[s.id]) hSiteDespawn(s); hLog('.', '#ffffff'); const R = HC.regs[s.reg], n0 = top(), r0 = S.renown, b0 = hMatHave('blueprint'), M = SEND(k, s, R, FIT()); if (!M) return { no: hMissionWhy(k, s, R, FIT()) };
    const res = RES(M, [.001, .999]); HOME(M); return { kind: s.kind, win: res.win, book: res.lines.some(l => l[0].includes('lost blueprint')), got: hMatHave('blueprint') - b0, mine: (S.told.clr || []).includes(s.id), troph: S.troph[s.id] | 0, told: told(n0), rn: S.renown - r0 }; };
  const all1 = (kinds, k, more) => HC.sites.filter(q => kinds.includes(q.kind) && hSiteHeld(q).length && hMissionKinds(q, HC.regs[q.reg]).includes(k) && (!more || more(q))), old = all1(['ruin', 'barrow', 'mine'], 'raid', q => !hCastleOf(q)), K = all1(['camp'], 'raid', q => hCastleOf(q) && !S.troph[q.id]);
  HCRAFTS.all = false; delete C.known.kennel; C.did.den = 0; delete S.mat.got.blueprint;
  try { out.den = go('hunt', all1(['den'], 'hunt')[0]); out.den.did = C.did.den; out.den.plan = !!C.known.kennel; out.first = go('raid', old[0]); out.second = go('raid', old[1]); out.want = BALANCE_CONFIG.craft.first;
    if (K[0]) { out.rank = HCT_RANK[hCastleOf(K[0]).tier]; out.pays = Math.round(HTROPHY[out.rank].rn * hRenownK()); out.raid = go('raid', K[0]); out.take = go('take', K[0]); }
    if (K[1]) { out.burn = go('burn', K[1]); out.rank2 = HCT_RANK[hCastleOf(K[1]).tier]; out.take2 = go('take', K[1]); } }
  finally { HCRAFTS.all = all; [C.known, C.did] = JSON.parse(keep); if (got0) S.mat.got.blueprint = got0; } return out; })()""")
t.check('a den hunted empty by a party teaches the kennel, as one cleared by your own hand does, and counts for the goal of places dealt with', c['den'].get('win') == 1 and c['den']['did'] == 1 and c['den']['plan'] and c['den']['mine'], c['den'])
t.check('the first old place a party makes quiet holds its lost blueprint, and the word home says so; the next holds one only by chance', c['first'].get('got') == c['want'] and c['first']['book'] and c['first']['mine'] and c['second'].get('win') == 1 and c['second']['got'] == 0 and not c['second']['book'], [c['first'], c['second'], c['want']])
t.check("an outlaws' stronghold raided by a party is a trophy of its rank, told and paid for once: taking its empty ground after gives no second one", bool(c.get('raid')) and c['raid'].get('troph') == c['rank'] and c['raid']['told'] == 1 and c['raid']['rn'] >= c['pays'] > 0 and c['take'].get('troph') == c['rank'] and c['take']['told'] == 0, [c.get('rank'), c.get('pays'), c.get('raid'), c.get('take')])
t.check('one burned to the ground gives none; your banner on its ground after does', not c.get('burn') or c['burn'].get('troph') == 0 and c['burn']['told'] == 0 and c['burn']['mine'] and c['take2'].get('troph') == c['rank2'] and c['take2']['told'] == 1, [c.get('burn'), c.get('take2'), c.get('rank2')])
t.js("(() => { MEND(); G.banner = null; G.bannerQ.length = 0; HUI.toasts.length = 0; TOWN.report = null; TOWN.repq = []; return 1; })()")

# ---------------- "Squads II and III" ----------------
# (squads II and III each with somebody in them, whatever the fights above cost)
t.js("(() => { MEND(); TOWN.feed.length = 0; G.says = []; for (const i of [1, 2]) if (!HS.army.some(a => a.sq === i)) { const a = HS.army.filter(a => a.sq === 0)[0] || HS.army.find(a => HS.army.filter(b => b.sq === a.sq).length > 1); if (a) a.sq = i; } hDirty(); })()"); t.step(30); t.js("MEND()")
s = t.js("""(() => { const S = HS, R = HC.regs.find(R => !R.home) || HC.regs[0], M = SEND('scout', null, R, 6); if (!M) return { why: hMissionWhy('scout', null, R, 6) }; const said = TOWN.feed.map(f => f.text); const res = RES(M, [.99]); const word = TOWN.feed.map(f => f.text); const rep = HOME(M);
  return { name: hMissionSqName(6), all: hMissionSqName(7), pack: hMissionSqName(11), said, word, rep: rep && rep.title }; })()""")
t.check('two squads are "Squads II and III" as they go, in their word home, and at the gate', s.get('name') == 'Squads II and III' and any(x.startswith('Squads II and III go out: scouting') for x in s['said']) and any(x.startswith('Word from Squads II and III: ') for x in s['word']) and s['rep'] == 'SQUADS II AND III ARE HOME', s)
t.check('three squads are "Squads I, II and III"; with the pack, "Squads I, II and the pack"', s.get('all') == 'Squads I, II and III' and s.get('pack') == 'Squads I, II and the pack', s)
# (squads II and III follow the warden out past the lamps: the card that asks whether they should, and its answer by a click)
t.js("MEND(); TOWN.ask = null; HS.told.leash = 0; HARMY.sel = 6; hOrder('follow')"); t.step(60)
a = t.js("""(() => { const u = HU.cmd, mid = hMid(); let x = mid; while (hClaimGap(x, 186) < BALANCE_CONFIG.orders.leash + 120 && Math.abs(x - mid) < 9000) x += 40; u.x = u.px = x; u.y = u.py = 186; u.inv = 1e6;
  for (let i = 0; i < 4; i++) { const q = HARMY.q[i]; if (q && q.units) for (const o of q.units) if (hAlive(o)) { o.x = o.px = x - 30 - 8 * i; o.y = o.py = 186; } }
  for (let i = 0; i < 120 && !TOWN.ask; i++) tick(); render(1); render(1); const A = TOWN.ask; return A && { title: A.title, lines: A.lines.map(l => l[0]), speed: hearthSpeed() }; })()""")
t.check('far past the lamps, the card asks after "SQUADS II AND III", and names them "Squads II and III"; the game waits', bool(a) and a['title'].startswith('SQUADS II AND III') and any('Squads II and III' in l for l in a['lines']) and a['speed'] == 0, a)
b = [q for q in t.tags() if q[0] == 'btn:THEY GO HOME']
if b:
    t.click(b[-1][1], b[-1][2])
f = t.js("[!!TOWN.ask, TOWN.feed.map(f => f.text)]")
t.check('THEY GO HOME, clicked: "Squads II and III turn for home."', bool(b) and not f[0] and any(x == 'Squads II and III turn for home.' for x in f[1]), [bool(b), f])
t.js("(() => { const u = HU.cmd; u.x = u.px = hMid(); u.y = u.py = 186; for (let i = 0; i < 3; i++) hSquadHome(i); })()"); t.step(20)
# (nowhere in the town's words is a squad written small, or two of them as one)
bad = []
for fn in sorted(os.listdir(os.path.join(GAME, '16-hearth'))):
    if fn.endswith('.js'):
        for i, l in enumerate(open(os.path.join(GAME, '16-hearth', fn), encoding='utf-8')):
            code = l.split('//')[0] if not l.lstrip().startswith('//') else ''
            if re.search(r"['\"](?!btn:)[^'\"]*\bsquads? ['\"]\s*\+", code) or re.search(r"Squad (I|II|III) and (I|II|III)\b", code):
                bad.append('%s:%d' % (fn, i + 1))
t.check('nowhere is a squad written "squad II", or two of them "Squad II and III"', not bad, bad)
t.done()
