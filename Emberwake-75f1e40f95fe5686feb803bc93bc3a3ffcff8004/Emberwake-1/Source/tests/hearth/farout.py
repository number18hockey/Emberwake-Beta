# how far out in the wild a place counts as (16-hearth/17-sites.js hFarOut), and that the land is no darker for it: as light
# far out as at home, by day and by night, on the ground and in the mist; as much life in it as at home (birds, their song,
# butterflies), and nothing there to frighten; more often something out there, but so many fewer at a time, and no stronger.
# And the country itself, a square with the fire in its middle; and the warm light of the fires in it (33-firelight.js)
import sys
from hearth import Town
t = Town(quests=False)
t.js("""(() => { window.hWayTick = () => {}; HBESTS.t = HSITE.ambT = 1e15; HS.told.night1 = 2; HS.come = 1e9;
  window.RUN = (ck, n, each) => { for (let i = 0; i < n; i++) { G.clock = ck; if (HS.fire) { HS.fuel = window.LOW ? 0 : 1; HS.low = window.LOW ? 1 : 0; if (window.LOW) HS.stock.wood = 0; } HS.come = 1e9; HS.raid = null; tick(); if (each) each(i); } };
  window.FAIR = () => { HWX.k = 'clear'; HWX.nk = ''; HWX.amt = HWX.rain = HWX.t = 0; HWX.end = 1e9; HWX.wind = .1; };
  window.GOTO = (x, y, ck, n) => { const u = HU.cmd; u.x = u.px = x; u.y = u.py = y; u.hp = u.maxhp; TOWN.snap = 1; FAIR(); hFogReveal(x, y, 900); G.clock = ck; render(1); TOWN.snap = 1; RUN(ck, n || 1); render(1); };
  // an open place in a region so many out (and of a kind of land, if one is named), where nothing stands or lives near
  window.SPOT = (ring, bio, k0 = 0) => { const C = HC; for (const R of C.regs.filter(r => r.ring === ring && (!bio || r.bio === bio))) for (let k = k0; k < 400; k++) { const x = R.x + 340 + hh(k, 3, 7) * (HREG.w - 680), y = R.y + 230 + hh(k, 5, 9) * (HREG.h - 460); if (hFree(x, y, 5, 0) || C.sites.some(s => Math.hypot(s.x - x, s.y - y) < s.r + 300) || !C.ok[hTileOf(x, y)]) continue; return [x, y]; } return null; };
  // the most open meadow of a ring (and of a kind of land): grass and no trees, out of the town, with no snow on it
  window.MEADOW = (ring, bio) => { let best = null, bn = 0; for (const R of HC.regs.filter(r => r.ring === ring && (!bio || r.bio === bio))) for (let k = 0; k < 24; k++) { const x = R.x + 340 + hh(k, R.id, 21) * (HREG.w - 680), y = R.y + 230 + hh(k, R.id, 22) * (HREG.h - 460); if (hInTown(x - hMid(), y) || hFree(x, y, 5, 0) || !HC.ok[hTileOf(x, y)] || hColdAt(x, y) > .05 || HC.sites.some(s => Math.hypot(s.x - x, s.y - y) < s.r + 260)) continue;
    let n = 0; for (let j = -4; j <= 4; j++) for (let i = -8; i <= 8; i++) { const X = x + i * 26, Y = y + j * 26; if (hInCountry(X, Y, 24) && hKindAt(X, Y) === HK.grass && hFree(X, Y, 5, 0) === 0) n++; } if (n > bn) { bn = n; best = [x, y]; } } return best; };
  // how bright the middle of the picture is as it stands, 0 to 255, and its reds against its blues
  window.LUM = () => { const w = cv.width, h = cv.height, d = cv.getContext('2d').getImageData(w * .2 | 0, h * .22 | 0, w * .6 | 0, h * .5 | 0).data; let l = 0, r = 0, b = 0; for (let i = 0; i < d.length; i += 16) { l += d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; r += d[i]; b += d[i + 2]; } const n = d.length / 16; return [l / n, r / b]; };
  // a place at an hour, with no words over it. laid: how much dark is laid over it. light: how bright its picture is against
  // its own bare ground, as that was drawn a moment before (one land's is paler than another's). took: the share of its light
  // the night takes, by the same picture with no night laid (12.7: how bright the dark itself is). warm: its reds against its blues
  window.LOOK = (x, y, ck) => { GOTO(x, y, ck, 2); G.banner = null; G.bannerQ.length = 0; G.says = []; G.sayCur = null; G.nums.length = 0; TOWN.feed = []; TOWN.pops.length = 0; HUI.toasts.length = 0; const f = hPlanNight, g = hGroundDraw; let laid = 0, a = 1;
    window.hPlanNight = function (...q) { laid = q[5]; return f.apply(this, q); }; window.hGroundDraw = function () { const r = g.apply(this, arguments); a = LUM()[0]; return r; }; render(1); const l = LUM();
    window.hPlanNight = () => {}; window.hGroundDraw = g; render(1); const b = LUM()[0]; window.hPlanNight = f; return { laid: +laid.toFixed(3), light: +(l[0] / a).toFixed(3), took: +((b - l[0]) / (b - 12.7)).toFixed(3), warm: +l[1].toFixed(2) }; }; return 1; })()""")

# ---------------- the country: a square, and how far out each part of it counts as ----------------
o = t.js("(() => { const C = HC, home = C.regs.find(r => r.home); return { cv: HS.cv, W: C.W, H: C.H, regs: C.regs.length, mid: [hMid() - C.x0 - C.W / 2, 184 - C.y0 - C.H / 2], rings: [0, 1, 2, 3].map(q => C.regs.filter(r => r.ring === q).length), home: [home.cx - hMid(), home.cy - 184] }; })()")
t.check('a new town lies in the middle of a square country: seven regions by seven, home in the middle of them', o['cv'] == 4 and o['W'] == o['H'] and o['regs'] == 49 and max(abs(v) for v in o['mid'] + o['home']) < 200 and o['rings'] == [1, 8, 16, 24], o)
VALE = "LOOK(...MEADOW(0), .3)"   # (its open meadow: under trees the leaves fade about you, a little more each tick)
t.js("GOTO(...MEADOW(0), .3, 200)")   # (where it has a tree or two all the same, they have faded before the first look, as they have by the others)
cold = t.js(VALE); t.js("HS.stock.wood = 40; hBank(true); hRaiseFire(); RUN(.3, 400)"); lit = t.js(VALE); t.js("window.LOW = 1; RUN(.3, 60)"); low = t.js(VALE); on = t.js("HS.low"); t.js("window.LOW = 0; HS.stock.wood = 40; RUN(.3, 60)")
t.check('by day your own vale is light, and as light with the hearth cold or low as with it lit', on == 1 and all(q['laid'] == 0 and q['light'] > .93 and abs(q['light'] - lit['light']) < .04 for q in (cold, lit, low)), [cold, lit, low])
far = t.js("(() => { const C = HC, out = []; for (let q = 0; q < 4; q++) { let s = 0, n = 0; for (const R of C.regs) if (R.ring === q) for (let k = 0; k < 40; k++) { s += hFarOut(R.x + hh(k, R.id, 3) * HREG.w, R.y + hh(k, R.id, 4) * HREG.h); n++; } out.push(+(s / n).toFixed(3)); } return out.concat([+hFarOut(hMid(), HPLAN.fire).toFixed(3)]); })()")
t.check('home counts as no way out at all, and each region further as further out', far[4] == 0 and far[0] < .08 and .1 < far[1] < .35 and far[1] + .12 < far[2] < .68 and far[2] + .15 < far[3] <= 1, far)
o = t.js("""(() => { const S = HS, C = HC, out = {}, at = p => hFarOut(p.x, p.y), far = L => L.slice().sort((a, b) => at(b) - at(a))[0], G0 = v => +v.toFixed(3);
  const w = far(C.way.stones), a = at(w); S.way.lit[w.reg] = 1; out.stone = [G0(a), G0(at(w))]; delete S.way.lit[w.reg];
  const p = far(C.sites.filter(s => !(S.land[s.id] && S.land[s.id].own) && s.kind !== 'hold')), b = at(p), k = S.land[p.id]; S.land[p.id] = Object.assign({}, k, { own: 1 }); out.own = [G0(b), G0(at(p))]; if (k) S.land[p.id] = k; else delete S.land[p.id];
  const R = far(C.regs.filter(r => r.ring === 3).map(r => ({ x: r.cx, y: r.cy, id: r.id }))), c = at(R), q0 = window.hConqRegs; window.hConqRegs = () => new Set([R.id]); out.taken = [G0(c), G0(at(R))]; window.hConqRegs = q0; out.back = G0(at(R)); return out; })()""")
t.check('a lit waystone out there makes it less, and so does a place of yours, and a region taken', o['stone'][1] < o['stone'][0] * .35 and o['own'][1] < o['own'][0] * .4 and .3 * o['taken'][0] < o['taken'][1] < .6 * o['taken'][0] and o['back'] == o['taken'][0], o)

# ---------------- as light far out as at home ----------------
# (an open meadow of the home vale, past the firelight, and one in each ring further out: trees are darker than the ground
# they stand on, firs on snow above all)
day, night = [[t.js("LOOK(...MEADOW(%d), %s)" % (q, ck)) for q in range(4)] for ck in ('.3', '.8')]
t.check('by day nothing is laid over the land, at home or anywhere: it is as light at the edge of the country as in the vale', all(q['laid'] == 0 and abs(q['took']) < .02 and q['light'] > .9 for q in day), day)
t.check('and the night falls as dark at home as anywhere, no darker the further out', night[0]['laid'] > .4 and len({q['laid'] for q in night}) == 1 and max(q['took'] for q in night) - min(q['took'] for q in night) < .05, night)
o = t.js("(() => { const p = SPOT(3), u = HU.cmd, R = []; for (const [x, y, ck] of [[hMid(), 200, .3], [p[0], p[1], .3], [hMid(), 200, .8], [p[0], p[1], .8]]) { GOTO(x, y, ck, 2); R.push(hSightLight(u, 1)); } return R.concat([BALANCE_CONFIG.view.night.me]); })()")
t.check('your own light reaches as far in one place as in another', len(set(o)) == 1, o)
o = t.js("(() => { const F = HFOG, was = F.bits.slice(); F.bits.fill(0); hFogPaint([90, 100, 110]); const d = F.g.getImageData(0, 0, F.cw, F.ch).data, lo = [255, 255, 255], hi = [0, 0, 0]; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { n++; for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], d[i + k]); hi[k] = Math.max(hi[k], d[i + k]); } } F.bits.set(was); F.dirty = true; return { n, all: F.cw * F.ch, lo, hi }; })()")
t.check('the mist over land nobody has seen is one colour all over the country', o['n'] == o['all'] and all(b - a <= 2 for a, b in zip(o['lo'], o['hi'])), o)
noon, home = [t.js("LOOK(hMid() + 40, 200, %s)" % ck) for ck in ('.3', '.8')]
t.check('by the fire the night takes less, and what the fire lights turns amber, where away from it the night is blue', home['took'] < min(q['took'] for q in night) - .05 and home['warm'] > noon['warm'] + .15 and all(n['warm'] < d['warm'] for n, d in zip(night, day)), [noon, home, night])
o = t.js("""(() => { const seen = [], f = hLightWarm; window.hLightWarm = function (c, l, nk) { seen.push(l.map(q => q.slice())); return f.apply(this, arguments); }; HS.fire = 4; hAssign(); GOTO(hMid(), 200, .8, 60); const home = seen.pop();
  const s = (HC.wild || []).find(q => q.kind === 'obelisk' || q.k === 'obelisk'); let far = null; if (s) { GOTO(s.x + 40, s.y + 40, .8, 30); far = seen.pop().filter(q => Math.hypot(q[0] - s.x, q[1] - s.y) < 40); } const w = HC.way.stones[0]; HS.way.lit[w.reg] = 1; GOTO(w.x + 50, w.y + 30, .8, 30); const st = seen.pop().filter(q => Math.hypot(q[0] - w.x, q[1] - w.y) < 40 && q[2] > 100); delete HS.way.lit[w.reg]; window.hLightWarm = f; HS.fire = 1; return { lamps: home.filter(q => q[3] > .5).length, own: home.filter(q => q[3] === 0).length, cold: far && far.map(q => q[3] | 0), stone: st.map(q => q[3]) }; })()""")
t.check('lamps and lanterns shine as warm as the fire, and so does a waystone you have lit; the strange lights of the wild stay cold', o['lamps'] >= 2 and (not o['cold'] or not any(o['cold'])) and len(o['stone']) == 1 and o['stone'][0] > .5, o)

# ---------------- as much life far out as at home, and nothing there to frighten ----------------
# (an open meadow in the home vale, and one in the furthest ring in each kind of land, on the same fair noon and for as long.
# birds: how many came down, the most about at once, and of what kinds; flies: the most butterflies at once; mist: how much
# of it came up from ground that is neither marsh nor pinewood. LISTEN: half an hour of the country's own sound, with nothing
# played: how often a bird sings and a cricket is heard, how loud the wind is, and whatever else is asked for)
t.js("""(() => { window.THERE = (ring, bio) => { const p = MEADOW(ring, bio); if (!p) return null; GOTO(p[0], p[1], .3, 2); HTINY.b = []; HTINY.f = []; HAIR.m = []; HAIR.n = [0, 0, 0, 0, 0]; const seen = new Set(), o = { far: +hFarOut(p[0], p[1]).toFixed(2), birds: 0, most: 0, who: [], flies: 0, mist: 0 }, up = hAirMake;
    window.hAirMake = function (k, x, y) { const b = hRegAt(x, y).bio, g = hKindAt(x, y); if (k === 0 && b !== 'fen' && g !== HK.marsh && !(b === 'wood' && g === HK.wood)) o.mist++; return up.apply(this, arguments); };
    RUN(.3, 1700, i => { FAIR(); if (i % 4 === 0) render(1); for (const b of HTINY.b) if (b.st === 'sit' && !seen.has(b)) { seen.add(b); o.birds++; if (!o.who.includes(b.who)) o.who.push(b.who); } o.most = Math.max(o.most, HTINY.b.length); o.flies = Math.max(o.flies, HTINY.f.length); }); window.hAirMake = up; return o; };
  window.LISTEN = (ring, bio, ck) => { const p = MEADOW(ring, bio); if (!p) return null; GOTO(p[0], p[1], ck, 60); FAIR(); const was = [AC, master, noiseBuf, muted, HNAT.au, hBirdCall, hCricket, hFireSnap, sfx], o = { song: 0, crickets: 0, wind: 0, else: [] }, loop = () => ({ l: -1, g: { gain: { setTargetAtTime() { } } }, f: { frequency: { setTargetAtTime() { } } } }); let T = 1e9;
    AC = { currentTime: 0 }; master = noiseBuf = {}; muted = false; HNAT.au = { wind: loop(), rain: loop(), drip: loop(), fire: loop() }; HNAT.songT = HNAT.crikT = HNAT.snapT = 0; window.hBirdCall = () => { o.song++; }; window.hCricket = () => { o.crickets++; }; window.hFireSnap = () => { }; sfx = n => { o.else.push(n); }; performance.now = () => T;
    try { for (let i = 0; i < 9000; i++) { T += 200; HNAT.gust = 0; hNatSound(); o.wind += HNAT.au.wind.l / 9000; } }
    finally { delete performance.now; AC = was[0]; master = was[1]; noiseBuf = was[2]; muted = was[3]; HNAT.au = was[4]; window.hBirdCall = was[5]; window.hCricket = was[6]; window.hFireSnap = was[7]; sfx = was[8]; } o.wind = +o.wind.toFixed(4); return o; }; return 1; })()""")
home, out = t.js("THERE(0)"), {b: t.js("THERE(3, '%s')" % b) for b in ('wood', 'moor', 'fen', 'crag', 'ash')}
out = {b: o for b, o in out.items() if o}   # (a kind of land that lies under snow out there, or is not there, is left out)
print('   ', home, out, flush=True)
t.check('small birds come down far out as they do at home, in every kind of land', len(out) >= 3 and home['birds'] >= 4 and all(o['far'] > .6 and o['birds'] >= .5 * home['birds'] and 3 <= o['most'] <= 7 for o in out.values()), [home, out])
t.check('each land has its own kinds, and no crows', all(o['who'] and 'crow' not in o['who'] for o in [home, *out.values()]), [home['who'], {b: o['who'] for b, o in out.items()}])
t.check('and butterflies are about there, as many as at home', home['flies'] >= 2 and all(o['flies'] >= 2 for o in out.values()), [home['flies'], {b: o['flies'] for b, o in out.items()}])
t.check('mist comes up from marshes and pinewoods, and nowhere for its being far out', all(o['mist'] == 0 for o in out.values()), {b: o['mist'] for b, o in out.items()})
day, night = [{b: t.js("LISTEN(%d, %s, %s)" % (3 if b != 'home' else 0, "'%s'" % b if b != 'home' else 'null', ck)) for b in ['home', *out]} for ck in ('.3', '.82')]
t.check('birds sing out there by day about as often as at home, and crickets are heard by night as often', day['home']['song'] > 200 and night['home']['crickets'] > 600 and all(o['song'] > .65 * day['home']['song'] for o in day.values()) and all(o['crickets'] > .85 * night['home']['crickets'] for o in night.values()), [day, night])
t.check('the wind is no louder there, and nothing calls from far off', all(o['else'] == [] and o['wind'] <= n['home']['wind'] + .002 for n in (day, night) for o in n.values()), [day, night])

# ---------------- more often, no harder ----------------
t.js("window.__f = hFarOut; window.AT = (v, f) => { window.hFarOut = () => v; try { return f(); } finally { window.hFarOut = window.__f; } }; 0")   # (as it is where a place counts as so far out)
o = t.js("""(() => { const N = 40000, O = [0, .3, .6, 1].map(v => +AT(v, () => hFarOften(0, 0)).toFixed(3)), few = []; for (const n of [1, 3, 4, 5]) for (const k of [1, 1.6, 2.2]) { let s = 0, most = 0; for (let i = 0; i < N; i++) { const q = hFarFew(n, k); s += q; most = Math.max(most, q); } few.push([n, k, +(s / N * k / n).toFixed(3), most]); } return { O, few }; })()""")
t.check('near home something turns up as often as ever; furthest out about twice as often', o['O'][0] == 1 and 1.8 < o['O'][3] <= 2.4 and o['O'] == sorted(o['O']), o['O'])
t.check('and as many times fewer of them at a time: in an hour no more come than near home, and never a bigger band', all(abs(q[2] - 1) < .04 and q[3] <= q[0] for q in o['few']), o['few'])
o = t.js("""(() => { const R = {}, p = SPOT(2); for (const [w, v] of [['near', 0], ['far', 1]]) R[w] = AT(v, () => { const u = hBeastUnit('wolf', p[0], p[1], 2); u.dead = u.gone = true; return [u.maxhp, u.spd, u.arm, u.kit && u.kit.dmg, u.dm]; }); return R; })()""")
t.check('and what comes far out is no stronger for it', o['near'] == o['far'], o)
t.done()
