# Know what you're fighting (brief 3.9). The game knows who would wear a plate (its name, its health and how it would
# go for you alone against it, ●○○ to ●●●): the foe on the pointer (in a fight as well), the foe you are locked with (the
# last you struck, or that struck you) and the first of each kind you see; kept plain (63-calm.js), none is drawn, and no
# band's tag is written over it. A kind's bestiary page is written only once it is truly in
# view (not a step beyond the edge of the screen, where the view still draws it), outlaws and raiders have pages of
# their own, and the word names the threat of the fight: 'outlaw brute: HARD for you (3 of them)'. A band's tag says
# '1 OUTLAW', not '1 OUTLAWS', does not flicker, moves up over a plate and is
# drawn over the trees, the grass and the night; the graves do not flicker either. In a raid,
# the first soldier of a raw squad who leaves the line to chase: RABBLE, and what drilling does, once.
import os, sys, re
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(HERE, 'helpers'))
from hearth import Town

# open ground out in the country, nobody about (it stood in spells.py, retired with the spells: 63-calm.js)
OUT = """(() => { const c = HU.cmd, far = (x, y, list, k) => list.every(s => Math.hypot(s.x - x, s.y - y) > s.r + k), about = [];
  for (let dy = -80; dy <= 80; dy += 20) for (let dx = -80; dx <= 200; dx += 20) about.push([dx, dy]);
  const open = (x, y, trees) => hInCountry(x, y, 260) && [[0, 0], [70, 0], [-70, 0], [0, 50], [0, -50], [150, 60], [150, -60], [260, 0]].every(([dx, dy]) => hFree(x + dx, y + dy, 8, 0) === 0) && (trees || about.every(([dx, dy]) => hKindAt(x + dx, y + dy) !== HK.wood));
  const ok = (x, y, k, trees) => Math.abs(x - hMid()) > hTownHalf() + 200 && open(x, y, trees) && far(x, y, HC.sites, k) && far(x, y, HC.wild || [], k);
  const P = []; for (let y = HC.y0 + 160; y < HC.y0 + HC.H - 160; y += 40) for (let x = HC.x0 + 160; x < HC.x0 + HC.W - 160; x += 40) P.push([x, y, Math.hypot(x - hMid(), (y - 300) * 2)]);
  P.sort((a, b) => a[2] - b[2]); let at = null; for (const [k, trees] of [[420, 0], [320, 0], [220, 0], [220, 1]]) if (!at) at = P.find(([x, y]) => ok(x, y, k, trees));
  if (!at) throw new Error('no open ground anywhere out in the country');
  const [x, Y] = at; c.x = c.px = x; c.y = c.py = Y; c.hp = c.maxhp; c.st = 'idle'; c.inv = 1e9; TOWN.camX = c.x; TOWN.camY = c.y; TOWN.snap = 1; HBESTS.t = 1e12;
  for (const u of HU.list) if (u.team !== 0 && !u.gone && Math.hypot(u.x - c.x, u.y - Y) < 700) u.gone = true; hGridBuild(); return [x, Y]; })()"""
# a foe that stands where it is put
STILL = """([k, dx, dy]) => { const c = HU.cmd, f = HRK[k] ? hRaider(k, c.x + dx, c.y + dy, 9, 1, 0, 0, { name: 'an outlaw' }) : hCre(k, c.x + dx, c.y + dy, {}); f.brain = () => {}; f.calm = 0; f.lurk = f.sneak = 0; f.dodge = 0; f.ang = Math.atan2(c.y - f.y, c.x - f.x); return f.id; }"""
BY_ID = "HU.list.find(u => u.id === %d)"
# what the panels' layer wrote while a frame was drawn: [text, colour]
WROTE = """(() => { const got = [], _s = textS; window.textS = function (c, s, x, y, col) { got.push([String(s), col]); return _s.apply(this, arguments); }; try { render(1); } finally { window.textS = _s; } return got; })()"""

t = Town()
t.js("HS.fire = 1; HS.fuel = 1; HBESTS.t = 1e12; HS.nextRaid = 1e12; HS.come = 1e12; G.clock = .4; HSITE.ambT = 1e15; HS.witch.told.bolt = 1; window.hWayTick = () => {}; window.hSitesTick = () => {}; 0"); t.step(20)   # (no band of the country's own walks into it)
r = t.js("BALANCE_CONFIG.know")
t.check('the numbers are in BALANCE_CONFIG.know', r['lock'] > 0 and r['first'] > 0 and r['most'] == 3 and r['edge'] > 0 and r['rabble'] > 0, r)
r = t.js("[HBEST.outlaw && HBEST.outlaw.n, HBEST.raider && HBEST.raider.n, HBEST_K.slice(0, 3)]")
t.check('outlaws and raiders have pages of their own in the bestiary', r[0] == 'OUTLAW' and r[1] == 'RAIDER' and r[2][:2] == ['outlaw', 'raider'], r)
t.js(OUT); t.step(4); t.pg.mouse.move(640, 360); t.step(20)
t.js("HS.witch.seen = {}; HUI.toasts.length = 0; HS.told.hints = {}; HFH.hint = null; G.banner = null; G.bannerQ.length = 0; G.says = []; G.sayCur = null")

# ---------------- names ----------------
r = t.js("""(() => { const c = HU.cmd, mk = (k, o) => { const u = hRaider(k, c.x + 500, c.y + 300, 9, 3, 1, 0, o); u.brain = () => {}; return u; };
  const L = [mk('spear', { pk: 'spear', name: 'an outlaw scout' }), mk('brute', { pk: 'brute', name: 'an outlaw' }), mk('shield', { pk: 'shield', name: 'an outlaw' })];
  const out = L.map(u => [hFoeName(u), hBestKey(u)]); L.forEach(u => u.gone = true); return out; })()""")
t.check("an outlaw is named for what he is: 'outlaw scout', 'outlaw brute', 'outlaw shield-bearer', and written on the outlaws' page", r == [['outlaw scout', 'outlaw'], ['outlaw brute', 'outlaw'], ['outlaw shield-bearer', 'outlaw']], r)

# ---------------- first sight: in view, not a step beyond its edge ----------------
r = t.js("""(() => { const c = HU.cmd; for (let i = 0; i < 90; i++) { tick(); render(1); } const x = TOWN.vl + TOWN.vw + 30, M = [];   // (the view settled first: it eases after the warden)
  hOutlaws(x, c.y, 3, 1, M); const q = M[0].sq; q.units.forEach((u, i) => { u.brain = () => {}; u.x = u.px = x + i * 10; u.y = u.py = c.y - 10 + i * 10; }); q.brain = () => {}; hGridBuild();
  window.__band = q.units.map(u => u.id); const v0 = TOWN.vl + TOWN.vw; for (let i = 0; i < 70; i++) { tick(); render(1); } return [q.units.map(u => u.onScreen), q.units.map(u => hInView(u)), JSON.stringify(HS.witch.seen), HUI.toasts.filter(q => /BESTIARY|NOT MET/.test(q.title)).map(q => q.sub), q.units.map(u => Math.round(u.x - TOWN.vl - TOWN.vw)), Math.round(TOWN.vl + TOWN.vw - v0)]; })()""")
t.check('a band a step beyond the edge of the screen (drawn there, but out of sight): no page, no word', r[0] == [True, True, True] and r[1] == [False, False, False] and r[2] == '{}' and not r[3], r)
r = t.js("""(() => { const c = HU.cmd, L = __band.map(i => HU.list.find(u => u.id === i)); L.forEach((u, i) => { u.x = u.px = c.x + 110 + (i % 2) * 18; u.y = u.py = c.y - 20 + i * 18; }); hGridBuild();
  for (let i = 0; i < 35; i++) { tick(); render(1); } const T = HUI.toasts.find(q => q.title === 'A FOE NOT MET BEFORE'); return [JSON.stringify(HS.witch.seen), T ? T.sub : null, T ? !!T.keep : null, HKNOW.first.map(f => f.u.id), hKnowWho().map(u => u.id)]; })()""")
band = t.js("__band")
t.check('once in view: the outlaws\' page is written, and the word names the threat of the fight: "outlaw brute: HARD for you (3 of them)"', '"outlaw"' in r[0] and r[1] and re.match(r'^outlaw (brute|spearman|archer|shield-bearer): (GOOD|FAIR|HARD|HOPELESS) for you \(3 of them\)$', r[1]), r)
t.check('the word is kept until it can be shown (not dropped as stale in the fight)', r[2] is True, r)
t.check('and nothing speaks of a book that is not there', not t.js("HUI.toasts.some(q => /BESTIARY|GRIMOIRE|page/i.test(q.title + ' ' + q.sub))"), t.js("HUI.toasts.map(q => [q.title, q.sub])"))
t.check('and the first one seen wears its plate a while', len(r[3]) == 1 and r[3][0] in band and r[3][0] in r[4], r)
first = r[3][0]
w = t.js(WROTE)
dots = [s for s, col in w if re.match(r'^[●○]{3}$', s)]
t.check('kept plain: no plate is drawn over the first one seen, no name and no marks', not any(re.match(r'^outlaw (brute|spearman|archer|shield-bearer)$', s) for s, col in w) and not dots, [x for x in w if 'outlaw' in x[0] or x[0] in dots])
t.shot('know_first.png')
r = t.js("(() => { for (let i = 0; i < BALANCE_CONFIG.know.first + 5; i++) tick(); render(1); return [HKNOW.first.length, hKnowWho().length]; })()")
t.check('and in a while it is gone', r[1] == 0, r)

# ---------------- the pointer: a plate, even in a fight ----------------
other = [i for i in band if i != first][0]
for _ in range(4):
    p = t.js("(() => { const f = %s; render(1); const b = cv.getBoundingClientRect(), k = b.width / cv.width; return [b.left + (f.x - TOWN.vl) * TOWN.z * k, b.top + (f.y - 10 - TOWN.vt) * TOWN.z * k]; })()" % (BY_ID % other))
    t.pg.mouse.move(p[0], p[1]); t.step(6)
r = t.js("(() => { const f = %s; f.calm = 0; for (let i = 0; i < 4; i++) tick(); render(1); return [TOWN.hoverUnit === f, !!HWD.danger, hKnowWho().includes(f)]; })()" % (BY_ID % other))
t.check('the pointer on a foe, in a fight (where the tooltip waits): its plate', r[0] and r[2], r)
w = t.js(WROTE)
t.check('(nor over the one under the pointer)', not any(re.match(r'^outlaw (brute|spearman|archer|shield-bearer)$', s) for s, col in w) and not any(re.match(r'^[●○]{3}$', s) for s, col in w), [x for x in w if 'outlaw' in x[0]])
r = t.js("""(() => { const got = [], _c = textC; window.textC = function (c, s, cx, y) { if (/for you/.test(s)) got.push([String(s), y, c.globalAlpha]); return _c.apply(this, arguments); }; try { render(1); } finally { window.textC = _c; } return got; })()""")
t.check("and no tag is written over the band", not r, r)
tag_over = r
t.shot('know_hover.png')
t.pg.mouse.move(40, 650); t.step(10)
r = t.js("""(() => { const got = [], _c = textC; window.textC = function (c, s, cx, y) { if (/for you/.test(s)) got.push([String(s), y, c.globalAlpha]); return _c.apply(this, arguments); }; try { render(1); } finally { window.textC = _c; } return [got, hKnowWho().length]; })()""")
t.check('(nor with no plate there)', not tag_over and not r[0] and r[1] == 0, [tag_over, r])

# ---------------- the lock ----------------
r = t.js("(() => { const f = %s, c = HU.cmd; hHit(c, f, 1, { kit: HKIT.sword, ang: 0 }); render(1); const a = [HKNOW.lock === f, hKnowWho().includes(f)]; for (let i = 0; i < BALANCE_CONFIG.know.lock + 5; i++) tick(); render(1); return a.concat([hKnowWho().includes(f)]); })()" % (BY_ID % other))
t.check('the foe you strike wears its plate while you fight it (the lock), and not long after', r == [True, True, False], r)
r = t.js("(() => { const f = %s, c = HU.cmd, inv = c.inv; c.inv = 0; hHit(f, c, 1, { kit: HKIT.club, ang: 0 }); c.inv = inv; c.hp = c.maxhp; render(1); return [HKNOW.lock === f, hKnowWho().includes(f)]; })()" % (BY_ID % first))
t.check('with nothing struck a while, the one that strikes you is locked', r == [True, True], r)

# ---------------- the marks: how it would go for you alone ----------------
ids = [t.pg.evaluate(STILL, [k, 140, 60 + 30 * i]) for i, k in enumerate(['thief', 'captain'])]
r = t.js("(() => { const a = %s, b = %s; return [hFoeTag(a), hFoeTag(b), HKNOW_DOTS[hFoeTag(a)], HKNOW_DOTS[hFoeTag(b)]]; })()" % (BY_ID % ids[0], BY_ID % ids[1]))
t.check('a lone thief is fewer marks than a captain (for you alone against each)', r[2] < r[3], r)
r = t.js("(() => { const L = [%s, %s].concat(__band.map(i => HU.list.find(u => u.id === i))); HKNOW.first = L.map(u => ({ u, t: HU.t })); render(1); return hKnowWho().length; })()" % (BY_ID % ids[0], BY_ID % ids[1]))
t.check('at most three plates at once', r == 3, r)
t.js("HKNOW.first = []; for (const i of [%d, %d]) HU.list.find(u => u.id === i).gone = true" % tuple(ids))

# ---------------- a band's tag: said as one, and steady ----------------
r = t.js("""(() => { const c = HU.cmd, mk = (k, n) => { const u = hRaider(k, c.x + 400, c.y + 200, 9, 3, 1, 0, { pk: k, name: n }); return u; };
  const a = mk('spear', 'an outlaw scout'), b = mk('archer', 'an outlaw scout'), d = mk('brute', 'an outlaw'); const out = [hBandWord([a]), hBandWord([a, b]), hBandWord([d]), hBandWord([d, a])]; [a, b, d].forEach(u => u.gone = true); return out; })()""")
t.check("'1 OUTLAW SCOUT', '2 OUTLAW SCOUTS', '1 OUTLAW', '2 OUTLAWS'", r == ['1 OUTLAW SCOUT', '2 OUTLAW SCOUTS', '1 OUTLAW', '2 OUTLAWS'], r)
r = t.js("""(() => { const cv2 = document.createElement('canvas'); cv2.width = cv2.height = 64; const c2 = cv2.getContext('2d'), got = [], _c = textC;
  window.textC = function (c, s, cx, y) { if (/for you/.test(s)) got.push(c.globalAlpha); return _c.apply(this, arguments); };
  const was = SETTINGS.marks; SETTINGS.marks = 'near';   // (the marks are only for whoever has asked for them: TOWN MARKS)
  try { hOddsMarks(c2, .1); hOddsMarks(c2, .9); } finally { window.textC = _c; SETTINGS.marks = was; } return got; })()""")
t.check("the band's tag is as solid between two ticks as on one (it flickered with the step between them)", len(r) >= 2 and len(set(r)) == 1 and r[0] > .9, r)
r = t.js("""(() => { const S = HS, keep = S.fallen; S.fallen = [{ n: 'Ada', d: 1 }]; const [gx, gy] = hGraveAt(0), v = [TOWN.vl, TOWN.vt, TOWN.vw, TOWN.vh]; TOWN.vl = gx - 60; TOWN.vt = gy - 60; TOWN.vw = TOWN.vh = 120;
  const cv2 = document.createElement('canvas'); cv2.width = cv2.height = 64; const c2 = cv2.getContext('2d'), got = [], _f = c2.fillRect; c2.fillRect = function () { got.push(this.globalAlpha); return _f.apply(this, arguments); };
  try { hGravesDraw(c2, .1); hGravesDraw(c2, .9); } finally { S.fallen = keep; [TOWN.vl, TOWN.vt, TOWN.vw, TOWN.vh] = v; } return [got.length, [...new Set(got)]]; })()""")
t.check('and so are the graves', r[0] > 0 and len(r[1]) == 1, r)
r = t.js("""(() => { const seq = [], W = ['hSightThrough', 'hFogDraw', 'hOddsMarks'], keep = W.map(n => window[n]), got = [], _c = textC;
  W.forEach((n, i) => { window[n] = function () { seq.push(n); return keep[i].apply(this, arguments); }; }); window.textC = function (c, s) { if (/for you/.test(s)) got.push(s); return _c.apply(this, arguments); };
  try { render(1); } finally { W.forEach((n, i) => window[n] = keep[i]); window.textC = _c; } return [seq, got]; })()""")
t.check("no band's tag is drawn at all, over the trees or under them (kept plain)", r[0].count('hOddsMarks') == 0 and len(r[1]) == 0, r)

# ---------------- RABBLE, where it matters ----------------
t.js("for (const i of __band) { const u = HU.list.find(q => q.id === i); if (u) u.gone = true; }")
t.grow(); t.step(200)
r = t.js("""(() => { const S = HS; S.raid = null; for (const r of S.rivals) { r.cd = 0; r.truce = 0; r.out = 0; r.cowed = 0; } for (let i = 3; i < 9; i++) delete HU.truce[i]; const R = hRaidStart(undefined, 0); if (!R) return null;
  for (const g of R.groups) { g.wait = 0; g.x = hGateX(g.side) + g.side * 300; g.y = 184; g.pi = g.pts.length; } for (let i = 0; i < 40 && R.st !== 'on'; i++) tick(); return [R.st, HARMY.q.slice(0, 3).map(q => q.dl), R.units.length]; })()""")
t.check('(a raid at the gate, and squads that are still a rabble)', r and r[0] == 'on' and r[1] == [1, 1, 1] and r[2] > 0, r)
r = t.js("""(() => { const R = HS.raid, f = R.units.find(hAlive), q = HARMY.q.find(q => q.n && q.units.some(hAlive)), o = q.units.find(u => hAlive(u) && !HKIT[u.kit].range); HS.told.rabble = 0; HS.told.hints = { kin: 9, salve: 9 }; HFH.hint = null; HFH.hintT = -1e9;   // (the emberkin's hint, said first in a raid, would hold this one back a while)
 
  // (one of theirs running, a little ahead of one of ours who is after them)
  let said = null; for (let i = 0; i < 70 && !said; i++) { f.flee = 200; f.x = f.px = o.x + 50; f.y = f.py = o.y; f.inv = 1e9; o.tgt = f; tick(); if (HFH.hint && HFH.hint.key === 'rabble') said = HFH.hint.text; }
  return [said, HS.told.rabble | 0, o.a && o.a.n]; })()""")
t.check('in a raid, a soldier of a raw squad running after one who fled: RABBLE is said, with their name, and what drilling does', r[0] and r[0].startswith('RABBLE: ' + str(r[2]) + ' ran off after one who fled') and 'drill it (K)' in r[0] and r[1] == 1, r)
r = t.js("""(() => { HFH.hint = null; HFH.hintT = -1e9; for (let i = 0; i < 70; i++) tick(); return HFH.hint && HFH.hint.key; })()""")
t.check('once', r != 'rabble', r)
t.done()
