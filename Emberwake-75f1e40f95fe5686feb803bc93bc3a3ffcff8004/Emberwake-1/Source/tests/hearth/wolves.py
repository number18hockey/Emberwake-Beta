# Beasts you can read and beat (brief 3.1): a wolf's bite winds up long enough to see and is marked on the ground; a pack
# rings you and sends one at a time, each crouching first (the tell); a calm pack writes no tag over itself (kept plain) and
# growls before it wakes; nothing of it shines at night; it breaks when its leader falls, and its den is quiet at once ('the
# last wolf flees into the trees'), its runners fading only out of sight; a wounded beast limps slower than you walk; a
# place is never let go of while one of its own is hurt or chased, and one left with some of them alive says so. Then the
# scripted fights, played by a careful warden (tests/helpers/fightbot.js): a wolf one to one with the club is won, a pack
# of three is survived by backing off, and the copper sword beats the pack at a price. Each of those is fought against a
# pack that comes at once (roused at its making), at mid-morning, with no raid sent meanwhile: the fight itself, the same
# on any day. And wherever the warden is stood by hand, it is on dry ground.
import os, sys, json
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(HERE, 'helpers'))
from hearth import Town
BOT = open(os.path.join(HERE, 'helpers', 'fightbot.js')).read()

t = Town()
t.js("HS.fire = 1; HS.fuel = 1; HS.witch.told.bolt = 1; HBESTS.t = 1e12; HS.nextRaid = 1e12; HS.come = 1e12; G.clock = .4; HSITE.ambT = 1e15"); t.step(10)
# (and nothing on the roads: a wayside ambush, a traveller's cries or their husks would join the pack's fight, and the
# checks below are the pack's own: 49-wayside.js)
t.js("(() => { window.hWayTick = () => {}; return 1; })()")
# (ground the warden can be stood on by hand. Stood in deep water they sink and, as soon as the test lets them be hurt
# again, drown and wake at home: 66-lands.js. __dry: a body can stand here; __wet: water, or off the country's edge;
# __way(x, y, D, clear, flat): a direction [ux, uy] from a place along which every distance of D is dry ground, with no
# water within R px of the one at d for each [d, R] of clear (where a pack rings the warden: wolves do not swim, and
# crowd at a bank); west first, as these places always were, then fanning out by 15 degrees. flat: how steep it may be
# (its sine): a den looked at from straight above or below is off the top or the bottom of the screen. fit: one more
# thing asked of each place, if given. __clear(x, y, but, m): no other place of the country (a den, a barrow, a camp, a
# stronghold's walls, a ruin) has its ground within m px of this point: what keeps such a place comes at whoever
# stands by it)
t.js("""(() => { window.__wet = (x, y) => !hInCountry(x, y, 6) || hKindAt(x, y) === HK.water; window.__dry = (x, y) => !__wet(x, y) && !!HK_COST[hKindAt(x, y)] && !hFree(x, y, 6, 0);
  window.__way = (px, py, D, clear, flat, fit) => { for (const base of [Math.PI, 0]) for (const k of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6]) { const a = base + k * Math.PI / 12, ux = Math.cos(a), uy = Math.sin(a);
      if (Math.abs(uy) > flat + 1e-6 || !D.every(d => __dry(px + ux * d, py + uy * d) && (!fit || fit(px + ux * d, py + uy * d)))) continue; let ok = 1;
      for (const [d, R] of clear) for (let dx = -R; dx <= R && ok; dx += 16) for (let dy = -R; dy <= R; dy += 16) if (dx * dx + dy * dy <= R * R && __wet(px + ux * d + dx, py + uy * d + dy)) { ok = 0; break; }
      if (ok) return [+ux.toFixed(6), +uy.toFixed(6)]; } return null; };
  window.__clear = (x, y, but, m) => HC.sites.every(o => { if (o === but) return true; const K = hCastleOf(o); return K ? x < K.x0 - m || x > K.x1 + m || y < K.yN - m || y > K.yS + m : Math.hypot(o.x - x, o.y - y) > (o.r || 60) + m; })
    && (HC.wild || []).every(p => Math.hypot(p.x - x, p.y - y) > (HWILD_R[p.k] || 60) + m); return 1; })()""")

# ---------------- the numbers ----------------
r = t.js("[HKIT.bite.wind, BALANCE_CONFIG.combat.tele.min, BALANCE_CONFIG.beasts.dart.crouch, HBST.wolf.spd * BALANCE_CONFIG.beasts.limp.pace, HU.cmd.spd]")
t.check('a bite winds up at least 14 ticks (and so is marked on the ground), and a crouch comes before a dart', r[0] >= 14 and r[0] >= r[1] and r[2] >= 12, r)
t.check('a wolf under a quarter of its health limps slower than the warden walks', r[3] < r[4], r)

# ---------------- a wolf den, as it is met ----------------
# (a den with no other place within 700 px, or the one with the most room about it: a camp's watch beside it shoots
# wolves, and the husks of a ritual clearing fight them; the pack would not be the den's own)
# (and one the warden can be stood before on dry ground, at each distance the checks below use: __way, above)
S = t.js("""(() => { const way = s => { const p = hSiteParts(s).post; return __way(p[0], p[1], [300, 250, 170, 90], [[250, 50], [170, 50], [90, 110]], .5); }, L0 = HC.sites.filter(s => s.kind === 'den' && hDenKind(s) === 'wolf' && !hLandOf(s).c && !hWayQuietReg(s.reg) && way(s)), room = s => Math.min(...HC.sites.concat(HC.wild || []).filter(o => o !== s).map(o => Math.hypot(o.x - s.x, o.y - s.y))), L = L0.filter(s => room(s) >= 700); L.sort((a, b) => Math.abs(a.lv - 1) - Math.abs(b.lv - 1)); const s = L[0] || L0.sort((a, b) => room(b) - room(a))[0]; return s ? { id: s.id, x: s.x, y: s.y, r: s.r, lv: s.lv, post: hSiteParts(s).post, way: way(s) } : null; })()""")
t.check('a wolf den in the country, with dry ground to stand on before it', bool(S), S)
# (how a picture's words are drawn: kept, so what the tag says can be read back)
t.js("(() => { const _t = textC; window.__drawn = []; window.textC = function (c, s, ...a) { if (__drawn.length < 400) __drawn.push(String(s)); return _t(c, s, ...a); }; return 1; })()")
GO = """(([x, y]) => { const u = HU.cmd; u.x = u.px = x; u.y = u.py = y; u.hp = u.maxhp; u.st = 'idle'; u.inv = 0; HWD.reg = hRegAt(x, y).id; TOWN.camX = x; TOWN.camY = y; TOWN.snap = 1; return 1; })"""
px, py = S['post'][0], S['post'][1]
ux, uy = S['way']
t.js("(%s)([%f, %f])" % (GO, px + ux * 300, py + uy * 300)); t.step(40)
r = t.js("(() => { const V = HSITE.live[%d]; return V ? V.units.filter(u => hAlive(u)).map(u => [u.pk, !!u.calm, u.maxhp]) : null; })()" % S['id'])
t.check('the den comes to life as you come near: its wolves lie calm', bool(r) and len(r) >= 2 and all(x[0] == 'wolf' and x[1] for x in r), r)
N = len(r or [])
# (from here on the warden is stood by distances from the pack's own middle, as the game measures them: a calm band's
# tag is written within beasts.tag (320) of it, its growl comes within beasts.growl (210), and it wakes within 118. The
# places were once measured from the den's post, which the pack lies up to 20 px off: the growl's place, 195 px west of
# the post, was within a pixel or two of the growl's reach for a pack lying east of its post, and past it from 30
# degrees round. The way is looked for again from that middle: each place dry, no water where the pack will ring)
M = t.js("(() => { const V = HSITE.live[%d], q = V && V.sq[0]; return q ? [q.cx, q.cy, __way(q.cx, q.cy, [250, 170, 90], [[90, 80]], .5)] : null; })()" % S['id']) or [px, py, None]
mx, my = M[0], M[1]
if M[2]: ux, uy = M[2]
at = lambda d: (mx + ux * d, my + uy * d)   # (the place d px from the pack's middle, along the way that is dry)
# (the den's fight alone: while the checks on it run, no other place near it comes to life, and nothing that wandered up
# stays: a second den's wolves or the dark's hunters off the moors would join in, and these checks are the pack's own)
t.js("""(() => { const D = %d, _st = hSitesTick; window.__sitesTick = _st; window.hSitesTick = function () { const r = _st.apply(this, arguments); for (const id in HSITE.live) if (+id !== D) hSiteDespawn(HC.sites[id]); return r; };
  const V = HSITE.live[D], x = V.sq[0].cx, y = V.sq[0].cy; for (const id in HSITE.live) if (+id !== D) hSiteDespawn(HC.sites[id]);
  for (const o of HU.list) if (o !== HU.cmd && o.team !== 0 && !V.units.includes(o) && Math.hypot(o.x - x, o.y - y) < 1500) o.gone = true; return 1; })()""" % S['id'])
t.js("(%s)([%f, %f])" % (GO, *at(250))); t.step(4)   # (well inside the tag's reach, BALANCE_CONFIG.beasts.tag, from the pack's middle: at 300 from its post it lay right on the edge)
t.js("G.bannerQ.length = 0; G.banner = null; __drawn.length = 0; render(1)")   # (no banner up: a tag under one is not drawn)
r = t.js("__drawn.filter(s => /WOLVES|WOLF/.test(s))")
t.check("over the calm den, before it has seen you: no tag is written over it (kept plain: 63-calm.js)", not any('WOLVES' in s or '1 WOLF' in s for s in r), r)
# (the growl, nearer: well inside its reach, and well outside the pack's waking)
t.js("(%s)([%f, %f])" % (GO, *at(170))); t.step(16)
r = t.js("(() => { const V = HSITE.live[%d], q = V.sq[0]; return [q.wb.st, TOWN.pops.some(p => p.text === 'GRRR'), TOWN.feed.slice(0, 4).map(f => f.text)]; })()" % S['id'])
t.check('a growl first, while the pack is still calm: GRRR over the nearest, and a line that says what has seen you', r[0] == 'calm' and r[1] and any(f.startswith('A growl, low: a pack of') for f in r[2]), r)
# (and at night they are as dark as the ground they are on: no glow is drawn on one, and over a few looks at the picture
# none of them has a bright spot that stays. Their words and the banner put away first: those are drawn over them; and no
# firefly of the wood about while it is looked at: one going by a wolf is a light, and none of the wolf's)
t.js("G.clock = .9"); t.step(2)
r = t.js("""(() => { const V = HSITE.live[%d], U = V.units.filter(u => hAlive(u)), _g = hGlowDot, _m = HAIR_MAX.slice(), least = new Map(); let glows = 0; HAIR_MAX.fill(0); HAIR.m = []; HAIR.n.fill(0); window.hGlowDot = function (c, x, y) { if (U.some(u => Math.hypot(u.x - x, u.y - 10 - y) < 26)) glows++; return _g.apply(this, arguments); };
  for (let k = 0; k < 6; k++) { for (let i = 0; i < 9; i++) tick(); TOWN.pops.length = 0; TOWN.feed = []; G.banner = null; render(1); const Z = TOWN.z, g = cv.getContext('2d');
    for (const u of U) { const x = (u.x - 16 - TOWN.vl) * Z, y = (u.y - 28 - TOWN.vt) * Z, w = 32 * Z, h = 30 * Z; if (!u.onScreen || x < 0 || y < cv.height * .16 || x + w > cv.width * .8 || y + h > cv.height * .86) continue; const d = g.getImageData(x | 0, y | 0, w | 0, h | 0).data; let m = 0; for (let i = 0; i < d.length; i += 4) m = Math.max(m, d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11); least.set(u, Math.min(least.has(u) ? least.get(u) : 255, m)); } }
  window.hGlowDot = _g; _m.forEach((n, i) => HAIR_MAX[i] = n); return { dark: +(clamp(1.2 - G.dn * 1.35, 0, .7)).toFixed(2), glows, spots: [...least.values()].map(Math.round) }; })()""" % S['id'])
e = t.js("Object.keys(HBEAST).filter(k => HBEAST[k].eye !== HBEAST.stag.eye)"); t.check('a wolf\'s eye, like every beast\'s, is as dark as a deer\'s', e == [], e)
t.check('at night nothing of them shines: no eyes in the dark', r['dark'] >= .5 and r['glows'] == 0 and len(r['spots']) >= 2 and max(r['spots']) < 180, r)
t.js("G.clock = .4"); t.step(2)

# ---------------- awake: one at a time, each crouching first ----------------
t.js("(%s)([%f, %f])" % (GO, *at(90)))
t.js("(() => { HU.cmd.inv = 1e6; return 1; })()")   # (the warden only watches here)
# (and is held where they stand, each tick of the hunt. A wolf hopping back off them after its dart walks them a pixel
# a tick for a few ticks, some 5 px a dart. Round a warden the pack can come at from every side that comes to nothing:
# 0 to 6 px in a hunt. Beside water, where the pack comes from one side only, it walked them 27 to 116 px, toward the
# water)
r = t.js("""(() => { const V = HSITE.live[%d], q = V.sq[0], B = BALANCE_CONFIG.beasts, c = HU.cmd, X = c.x, Y = c.y; let most = 0, seen = null, len = 0, moved = 0, own = 0, up = 0, at = null, darts = 0, both = 0;
  let log = [], st0 = q.wb.st; for (let i = 0; i < 900; i++) { c.x = c.px = X; c.y = c.py = Y; tick(); if (q.wb.st !== st0) { st0 = q.wb.st; log.push([i, st0, q.mor | 0, q.n, q.n0, !!(q.cap && hAlive(q.cap)), HU.cmd.hp | 0]); } const U = q.units.filter(hAlive), cr = U.filter(u => u.crouch), run = U.filter(u => u.dart > HU.t && !u.crouch && u.st !== 'rec');
    most = Math.max(most, cr.length); if (run.length > 1) both++; if (cr.length && !seen) { seen = cr[0]; at = [seen.x, seen.y]; }
    if (seen && !up) { if (seen.crouch) { len++; if (seen.mx !== null || seen.dash) own++; moved = Math.max(moved, Math.hypot(seen.x - at[0], seen.y - at[1])); } else { up = 1; darts = seen.dart > HU.t ? 1 : 0; } } }
  return { st: q.wb.st, most, len, own, moved: +moved.toFixed(1), body: seen ? seen.r * 2 + Math.max(1.5, BALANCE_CONFIG.view.crowd.gap) : 0, darts, both, log }; })()""" % S['id'])
t.check('awake, the pack rings you and sends one at a time: never two crouched at once, never two on their way in at once', r['st'] == 'hunt' and r['most'] == 1 and r['both'] == 0, r)
# (the first crouch of the hunt: how long it is held, that through all of it the wolf takes no step of its own (own:
# the ticks at which it asked to go anywhere, or hopped: none), and that it darts as it rises. Not "its place does not
# change at all": bodies do not pass through one another (12-units.js), and a pack that wakes lying in a heap spreads:
# a mate on the same spot shoulders a crouching wolf aside. In 72 hunts watched: not at all in 62, half a pixel to two
# in 3, and 5.7 to 6.0 in 7, all of them packs of five. However many lie on it, that can never come to more than a
# body's width (body: two of one side stand that far apart when the shoving ends), where walking through the tell would
# be 26. A limit of 6 px sat on that 6.0, and failed one run in fifty)
t.check('a wolf crouches, still, for the time of the tell before it darts in', r['len'] >= t.js("BALANCE_CONFIG.beasts.dart.crouch") - 2 and r['own'] == 0 and r['moved'] <= r['body'] and r['darts'] == 1, r)

# ---------------- the leader falls: the pack breaks, and the den is quiet at once ----------------
r = t.js("""(() => { const V = HSITE.live[%d], q = V.sq[0], c = HU.cmd; c.inv = 0; const L = q.cap; if (!L) return null; G.bannerQ.length = 0; G.banner = null; const seen = [], subs = [];
  hHit(c, L, L.hp + 5, { kit: HKIT.sword }); for (let i = 0; i < 70; i++) { tick(); if (G.banner && !seen.includes(G.banner.text)) { seen.push(G.banner.text); subs.push(G.banner.sub || ''); } }
  const run = q.units.filter(u => hAlive(u)); return { lead: !hAlive(L), broke: !!q.broke, st: q.wb.st, running: run.length, allRun: run.every(u => u.flee > 0), cleared: hLandOf(HC.sites[%d]).c > 0,
    ban: seen.concat(G.bannerQ.map(b => b.text)), subs: subs.concat(G.bannerQ.map(b => b.sub || '')), feed: TOWN.feed.slice(0, 6).map(f => f.text), log: TOWN.log.slice(0, 8).map(e => e.text) }; })()""" % (S['id'], S['id']))
t.check('the leader falls: the pack breaks and every wolf left runs', bool(r) and r['lead'] and r['broke'] and r['st'] == 'gone' and r['running'] >= 1 and r['allRun'], r)
t.check("and the den is quiet at once ('THE WOLF DEN IS QUIET'), its last wolves named fleeing into the trees under it", bool(r) and r['cleared'] and 'THE WOLF DEN IS QUIET' in r['ban'] and any(s.startswith('the last') and 'into the trees' in s for s in r['subs']), r)
# (6.1, one event, one message: the banner tells it; the lines of it are in the chronicle, and are not said again down the left)
t.check('the den is told once: by its banner; its lines are in the chronicle, and the news does not repeat them', bool(r) and any('into the trees' in f and f.startswith('The last') for f in r['log']) and any(f.endswith(' is cleared.') for f in r['log']) and not any('into the trees' in f or f.endswith(' is cleared.') for f in r['feed']), r)
# (a runner fades only out of sight: while it is seen, it runs on)
r = t.js("""(() => { const V = HSITE.live[%d], q = V.sq[0], u = q.units.find(hAlive); if (!u) return null; for (let i = 0; i < 1300; i++) { u.onScreen = true; tick(); if (u.gone) break; }
  const seen = !u.gone; for (let i = 0; i < 20; i++) { u.onScreen = false; tick(); } return [seen, !!u.gone]; })()""" % S['id'])
# (the warden only stood by through all of this, and must still be standing there: stood in deep water they had sunk,
# drowned the moment the test let them be hurt again, and woken at home a country off, where the den is let go with
# its runner. That read as "a runner taken away")
g = t.js("(([x, y]) => { const c = HU.cmd; return [hAlive(c) && c.st !== 'down' && !HWD.fall, Math.round(Math.hypot(c.x - x, c.y - y)), __dry(c.x, c.y)]; })([%f, %f])" % at(90))
t.check('the warden who stood by is still on their feet where they were stood, on dry ground', g[0] and g[1] < 40 and g[2], g)
t.check('a runner in sight is never taken away; out of sight, it fades', r == [True, True], r)

# ---------------- a wounded beast limps ----------------
t.js("(() => { if (window.__sitesTick) window.hSitesTick = __sitesTick; return 1; })()")   # (the country as it was)
r = t.js("""(() => { const c = HU.cmd, q = hWildBand('wolf', 1, c.x + 60, c.y, 1, { stalk: 1 }, null), u = q.units[0]; u.calm = 0; u.hp = u.maxhp * .2; u.flee = 300; const x0 = u.x, y0 = u.y; for (let i = 0; i < 60; i++) tick();
  const v = Math.hypot(u.x - x0, u.y - y0) / 60; u.gone = true; return [+v.toFixed(2), c.spd]; })()""")
# (and it does run: a wolf that stood where it was passed this too, its 0 px a tick being less than the warden's walk)
t.check('a wolf at a fifth of its health, running for its life, does run, and goes slower than the warden walks', .5 < r[0] < r[1], r)

# ---------------- never let go while hurt or chased; and one left with some alive says so ----------------
# (a den the warden can be stood by, and far off from, on dry ground; and, where there is such a one, with each of
# those places 300 px clear of every other place's ground: a far place is anywhere in the country, and what kept a
# barrow there once felled the warden as they stood, which left them weary for the fights below. So too the warden only
# stands by here, as at the hunt: nothing can harm them)
S2 = t.js("""(() => { const way = (s, m) => { const p = hSiteParts(s).post; return __way(p[0], p[1], [300, 1400, 1600], [], 1, m ? (x, y) => __clear(x, y, s, m) : null); },
  L = HC.sites.filter(s => s.kind === 'den' && s.id !== %d && !hLandOf(s).c && !hWayQuietReg(s.reg) && hSiteComp(s).length >= 3), s = L.find(s => way(s, 300)) || L.find(s => way(s, 0));
  return s ? { id: s.id, post: hSiteParts(s).post, way: way(s, 300) || way(s, 0), clear: !!way(s, 300) } : null; })()""" % S['id'])
WATCH = "(() => { HU.cmd.inv = 1e6; return 1; })()"
t.check('a second den, of three or more', bool(S2), S2)
if S2:
    qx, qy = S2['post'][0], S2['post'][1]
    vx, vy = S2['way']
    off = lambda d: (qx + vx * d, qy + vy * d)   # (d px from this den's post, each of them dry ground)
    t.js("(%s)([%f, %f])" % (GO, *off(300))); t.js(WATCH); t.step(40)
    r = t.js("""(() => { const V = HSITE.live[%d]; if (!V) return null; const U = V.units.filter(u => hAlive(u) && !u.prey && u !== (V.sq[0] && V.sq[0].cap)); if (U.length < 2) return 'few';
      U[0].hp = 0; hFell(U[0], HU.cmd); U[1].hp -= 6; U[1].hurtT = HU.t; return V.units.filter(u => hAlive(u)).length; })()""" % S2['id'])
    t.js("(%s)([%f, %f])" % (GO, *off(1400))); t.js(WATCH); t.step(61)
    a = t.js("!!HSITE.live[%d]" % S2['id'])
    t.check('one of its wolves hurt a moment ago: the den is kept, though you are far', a, [r, a])
    t.js("(() => { for (const u of HSITE.live[%d].units) { u.hurtT = -1e6; u.flee = 0; } return 1; })()" % S2['id']); t.step(61)
    r2 = t.js("[!!HSITE.live[%d], TOWN.feed.slice(0, 5).map(f => f.text)]" % S2['id'])
    t.check("once none is hurt or chased it is let go, and says who is left there: 'N wolves are still at the wolf den: it isn't quiet yet'", (not r2[0]) and any(" still at " in f and "isn't quiet yet" in f for f in r2[1]), r2)
    # (and a pack that ran from you, met again and left: 'N wolves fled: the wolf den isn't quiet yet')
    t.js("(%s)([%f, %f])" % (GO, *off(300))); t.js(WATCH); t.step(40)
    r = t.js("""(() => { const V = HSITE.live[%d]; if (!V) return null; const U = V.units.filter(u => hAlive(u) && !u.prey && u !== (V.sq[0] && V.sq[0].cap)); if (!U.length) return null; U[0].hp = 0; hFell(U[0], HU.cmd);
      for (const u of V.units) if (hAlive(u)) { u.x += 400; u.px = u.x; u.hurtT = -1e6; u.flee = 0; } return V.units.filter(hAlive).length; })()""" % S2['id'])
    t.js("(%s)([%f, %f])" % (GO, *off(1600))); t.js(WATCH); t.step(61)
    r2 = t.js("[!!HSITE.live[%d], TOWN.feed.slice(0, 5).map(f => f.text)]" % S2['id'])
    t.check("and if they had run off from it: 'N wolves fled: the wolf den isn't quiet yet' (boars, at a wallow: the second den is whatever kind is nearest)", bool(r) and (not r2[0]) and any(f.startswith('%d ' % r) and ' fled: the ' in f and "isn't quiet yet" in f for f in r2[1]), [r, r2])

# (and the warden comes to the fights as they set out: a fall on the way leaves them weary until dawn, short of breath,
# and every fight below would be another fight)
g = t.js("(() => { const c = HU.cmd; return [hAlive(c) && c.st !== 'down' && !HWD.fall, hWearyOn()]; })()")
t.check('the warden comes to the scripted fights on their feet, and not weary from a fall on the way', g[0] and not g[1], g)

# ---------------- the scripted fights ----------------
t.js(BOT)
t.js("(() => { window.hSitesTick = () => {}; for (const id in HSITE.live) hSiteDespawn(HC.sites[id]); window.hWildTick = () => {}; for (const p of HC.wild) if (HWILD.live[p.id]) hWildDespawn(p); return 1; })()")   # (an arena: no other place comes to life about the fight, nor an old one with its keepers: a pack runs from those unhurt)
# (and what is fought here is the pack's fight itself, the same at any hour of any day. No raid is sent meanwhile: from
# the third day the director sends them, and these fights run on past that dawn. Every fight begins at mid-morning: SET
# puts the clock there, so no night falls on them and no day turns. And a pack is roused at its making, as one that has
# been struck: in a town's first days the quiet road (49-wayside.js) holds a pack near home back until it is struck, so
# the same scripted fight left the warden .72 of their health on day 2 and .56 from day 3 on, and a warden who only
# backed off was never come at)
t.js("(() => { window.hDirectorTick = () => {}; window.__pack = (n, x, y) => { const q = hWildBand('wolf', n, x, y, 1, { stalk: 1 }, null); for (const u of q.units) u.calm = 0; q.hurtT = HU.t; return q; }; return 1; })()")
# (open, dry ground to fight on; and dry all the way to where the warden backs off to, 700 px to the west of it)
SPOT = """(() => { const ok = (x, y, w) => { for (let dx = -w; dx <= w; dx += 40) for (let dy = -w * .6; dy <= w * .6; dy += 40) if (!__dry(x + dx, y + dy)) return false; for (let i = 0; i <= 704; i += 16) if (!__dry(x - i, y)) return false; return true; };
  for (const w of [200, 160, 120]) for (let k = 0; k < 600; k++) for (const d of [1, -1]) for (const y of [300, 420, 200, 520]) { const x = hMid() + d * (hTownHalf() + 400 + k * 9); if (ok(x, y, w)) return [x, y]; } return null; })()"""
sp = t.js(SPOT)
t.check('an open stretch of country to fight on', bool(sp), sp)
# (a pack that has broken: each ran only while somebody was within 130 px of it. Farther off, with its den forgotten, it
# stood about for as long as it was looked at, and "in a fight: no mending" with it)
GONE = """(([x, y, how, sx, sy]) => { const c = HU.cmd, q = __pack(3, x + sx, y + sy), U = q.units; for (let i = 0; i < 4; i++) tick(); render(1); const saw = U.filter(u => u.onScreen).length;
  if (how === 'broke') hPackBreak(q, U.filter(hAlive)); else { q.wb.st = 'gone'; q.wb.t0 = HQ.t; for (const u of U) u.flee = 200; }
  let was = U.map(u => [u.x, u.y]), stood = 0, all = 0, still = 0, far = 0; c.hp = c.maxhp * .5;
  for (let i = 1; i <= 900 && !all; i++) { tick(); if (i % 2 === 0) render(1); const L = U.filter(u => !u.gone); if (!L.length) { all = i; break; }
    if (Math.min(...L.map(u => hDist(u, c))) > 120) { far++; if (i % 12 === 0 && HWD.danger) still++; }
    if (i % 40 === 0) { for (const u of L) { const k = U.indexOf(u); if (Math.hypot(u.x - was[k][0], u.y - was[k][1]) < 14) stood++; was[k] = [u.x, u.y]; } } }
  for (const u of U) u.gone = true; return { saw, all, stood, still, far }; })"""
# (and a place with water or a cliff at their backs: open ground with a way along it, and none on past it; and not in a
# valley closed all round, which nothing walks into: from there a long way off can be walked to)
BANK = """(() => { const ok = (x, y) => __dry(x, y), out = []; for (let k = 0; k < 900 && out.length < 3; k++) for (const d of [1, -1]) for (const y of [300, 420, 200, 520, 640]) { const x = hMid() + d * (hTownHalf() + 400 + k * 9); if (out.length > 2 || out.some(p => Math.hypot(p[0] - x, p[1] - y) < 400)) continue;
    let open = 1; for (let i = -40; i <= 90; i += 13) for (const j of [-26, 0, 26]) if (!ok(x + i, y + j)) open = 0; if (!open) continue; let wall = 1; for (let i = 150; i <= 190; i += 8) for (const j of [-60, -30, 0, 30, 60]) if (ok(x + i, y + j)) wall = 0;
    if (wall && [0, 1, 2, 3, 4, 5, 6, 7].some(a => { const P = hPath(x, y, x + Math.cos(a * Math.PI / 4) * 700, y + Math.sin(a * Math.PI / 4) * 700, { light: 1 }); return P && !P.partial; })) out.push([x, y]); } return out; })()"""
SET = """(([x, y, w, fire]) => { for (const u of HU.list) if (u.team !== 0 && u !== HU.cmd) u.gone = true; for (const a of HS.army) if (a.u) a.u.gone = true; HS.gear.e = 1; HS.gear.w = w; HS.gear.a = 0; HS.gear.sh = 0; HS.fire = fire; HWD.gkey = ''; hCmdGear(); G.clock = .4;
  const c = HU.cmd; c.x = c.px = x; c.y = c.py = y; c.hp = c.maxhp; c.stam = 100; c.st = 'idle'; c.inv = 0; c.safeT = 0; HWD.fall = 0; c.ang = 0; TOWN.snap = 1; for (let i = 0; i < 5; i++) tick(); return c.maxhp; })"""
def fight(n, w, mode, read=.7):
    # (careful: it guards what it reads coming, and strikes back at what is open; a wolf on its dart bites through a
    # light blow, so meeting one with a swing only trades blows, and a careful warden does not)
    t.js("FB.react = 15; FB.rash = 0; FB.meet = 0; FB.read = %f" % read)
    t.js("(%s)(%s)" % (SET, json.dumps([sp[0], sp[1], w, 1 if w == 0 else 2])))
    t.js("(() => { window.__q = __pack(%d, %f, %f); return 1; })()" % (n, sp[0] + 95, sp[1]))
    home = [sp[0] - 700, sp[1]]
    r = t.js("FB.run(%s, 3600, %s, () => !__q.units.some(u => hAlive(u) && !(u.flee > 0)) || (%s && Math.hypot(HU.cmd.x - %f, HU.cmd.y - %f) < 40))" % (json.dumps(mode), json.dumps(home), 'true' if mode == 'retreat' else 'false', home[0], home[1]))
    r['foes'] = t.js("__q.units.map(u => [u.hp | 0, u.maxhp, u.flee > 0 ? 'ran' : ''])")
    return r
if sp:
    # (the rule the packs are roused past, seen once: where the quiet road holds, a pack that has not been struck is no
    #  enemy of the warden, and one roused is)
    t.js("(%s)(%s)" % (SET, json.dumps([sp[0], sp[1], 0, 1])))
    r = t.js("""(([x, y]) => { const c = HU.cmd, q = __pack(1, x + 95, y), u = q.units[0], d = hDist(u, c), roused = hHostile(u, c, d); q.hurtT = 0; const left = hHostile(u, c, d); u.gone = true;
      return [hWayQuietAt(c.x, c.y), roused, left]; })(%s)""" % json.dumps([sp[0], sp[1]]))
    t.check("a pack roused at its making is the warden's enemy from the first; left alone, the quiet road of the first days holds it back wherever that road holds", r[1] and (not r[0] or not r[2]), r)
    R = [fight(1, 0, 'fight') for i in range(3)]
    t.check('a careful day-1 warden with the club wins a wolf one to one (3 of 3)', all(not x['down'] for x in R), [[x['left'], x['foes']] for x in R])
    R = [fight(3, 0, 'retreat') for i in range(3)]
    t.check('a pack of three, with the club: backing off home, the warden lives (3 of 3)', all(not x['down'] for x in R), [x['left'] for x in R])
    # (the copper sword's fight, and 3.6, in one table: the pack of three against the copper sword on NORMAL, EASY and
    #  HARD, thirty fights a level, the levels fought turn and turn about, so that whatever changes as the fights go by
    #  falls on all three alike. No two fights are the same fight: the game's own clock runs on between the test's calls,
    #  so a seeded draw never meets the same moment twice (the same seed fought twice gave the same fight once in ten),
    #  and the levels are told apart by their means alone. Thirty a level, because ten was too few: over 300 such fights
    #  NORMAL left .56 of the warden's health (spread .19), EASY .76 (.10), HARD .33 (.23), and tables drawn from them
    #  at ten a level came out in the wrong order up to 2 times in 100; at thirty, 1 time in 30000 at the most. The
    #  wolves are born to the town's difficulty, so each pack is made after it is set)
    F = {'normal': [], 'easy': [], 'hard': []}
    for i in range(30):
        for dk in F:
            t.js("HS.diff = '%s'" % dk); F[dk].append(fight(3, 1, 'fight'))
    t.js("HS.diff = 'normal'")
    D = {k: [sum(x['left'] for x in v) / len(v), sum(1 for x in v if x['down'])] for k, v in F.items()}
    R, m = F['normal'], D['normal'][0]
    t.check('with the copper sword the careful warden beats the pack (at least 3 fights in 4), with about half their health left: %.0f%% on the mean' % (m * 100), sum(not x['down'] for x in R) >= .75 * len(R) and .3 <= m <= .9, [D['normal'], sorted(x['left'] for x in R)])
    print('   (table F) the pack of 3 with the copper sword, careful, thirty fights a level, turn and turn about: health left on the mean and falls: %s' % json.dumps({k: [round(v[0], 2), v[1]] for k, v in D.items()}), flush=True)
    t.check('DIFFICULTY changes the pack fight: more health left on EASY than on NORMAL, less on HARD', D['easy'][0] > D['normal'][0] > D['hard'][0], D)
    # (and how a pack gets away, once it has broken or has let the warden go)
    R = []
    for how in ('broke', 'let go'):
        t.js("(%s)(%s)" % (SET, json.dumps([sp[0], sp[1], 1, 2]))); R.append([how, t.js("(%s)(%s)" % (GONE, json.dumps([sp[0], sp[1], how, 90, 0])))])
    t.check('a pack that has broken, or has let you go, gets away: none stands about in sight, and all are gone within a quarter of a minute', all(r['saw'] == 3 and 0 < r['all'] <= 900 and r['stood'] == 0 for h, r in R), R)
    t.check("once the last of them is well off, it is no fight any more (mending goes on)", all(r['far'] > 0 and r['still'] == 0 for h, r in R), R)
    # (rock laid by hand all round them but on your side, a narrow bay and a wide one: they stood in a corner of the wide one,
    # or ran to and fro in it, for as long as you looked on)
    R = []
    for half, back in ((56, 112), (96, 112), (112, 160)):
        t.js("""(([x, y, h, w]) => { const S = window.__rock = [], C = HC, put = (i, j) => { const o = hTileOf(x + i, y + j); S.push([o, C.k[o]]); C.k[o] = HK.rock; };
          for (let i = -48; i <= w + 32; i += 16) for (const j of [h, h + 16]) { put(i, j); put(i, -j); } for (let j = -h; j <= h; j += 16) { put(w, j); put(w + 16, j); put(w + 32, j); } return S.length; })(%s)""" % json.dumps([sp[0], sp[1], half, back]))
        t.js("(%s)(%s)" % (SET, json.dumps([sp[0], sp[1], 1, 2]))); R.append([half, back, t.js("(%s)(%s)" % (GONE, json.dumps([sp[0], sp[1], 'broke', 55, 0])))])
        t.js("(() => { for (const [o, k] of __rock.reverse()) HC.k[o] = k; return 1; })()")
    t.check('in a bay of rock, with you at its mouth, they find the way out past you and are gone', all(r['saw'] == 3 and 0 < r['all'] <= 900 for h, w, r in R), [[h, w, r['all'], r['stood']] for h, w, r in R])
    R = []
    for bx, by in t.js(BANK):
        t.js("(%s)(%s)" % (SET, json.dumps([bx, by, 1, 2]))); R.append([[round(bx), round(by)], t.js("(%s)(%s)" % (GONE, json.dumps([bx, by, 'broke', 60, 0])))])
    t.check('with water or a cliff at their backs they run along it, and are gone too', len(R) >= 1 and all(r['saw'] == 3 and 0 < r['all'] <= 900 for h, r in R), R)
t.done()
