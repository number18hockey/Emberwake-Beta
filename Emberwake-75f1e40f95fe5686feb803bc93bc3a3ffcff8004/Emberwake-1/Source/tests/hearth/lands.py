# What one land has that another has not. Every land has three traits, named when a town is begun, and each does here
# what its words say (16-hearth/90-flow.js HTRAIT_HERE; the numbers: BALANCE_CONFIG.flow.trait): what the ground gives,
# the weather, who walks out there, the night and the light. And the ground under the town runs into the country's
# without a ruled line between them (10-country.js hChunkRows). And every place of the country has ground of its own to
# stand on: none lies in a pool, where nobody could follow (10-country.js hDryPlaces); in the square country of a new
# town, and in the one an older town keeps.
#
# In parts, all of them by default: python3 tests/hearth/lands.py words land weather life sky dry ground
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
import hearth
from hearth import Town

PARTS = sys.argv[1:] or ['words', 'land', 'weather', 'life', 'sky', 'dry', 'ground']
bad = errs = 0


# no raid, no beast of note, nothing out of the wild unless the test asks for it; and a land given just the traits it is told
QUIET = """HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; HS.told.night1 = 2; HS.trSaid = 1; HS.day = 5; window.hWayTick = () => {};
  window.__of = (...k) => { WT = {}; WT_KEYS = k; WT_ON = true; for (const q of k) WT[q] = 1; return 1; }; __of(); 0"""
ALL = "Object.keys(TRAITS)"


def town(**k):
    t = Town(**k)
    t.grow()
    t.js(QUIET)
    t.step(5)
    return t


def over(t):
    global bad, errs
    bad += t.bad
    errs += len(t.errs)
    for e in t.errs[:8]:
        print('   ' + str(e)[:400])
    t.b.close()
    t.pw.stop()


# ---------------- the words: each trait says what it does here, the same on every screen that names it ----------------
if 'words' in PARTS:
    t = town()
    none = t.js("%s.filter(k => !HTRAIT_HERE[k])" % ALL)
    t.check('every trait a land can have says what it does here', none == [], none)
    long = t.js("%s.map(k => HTRAIT_HERE[k] || '').filter(s => s.length > 52)" % ALL)
    t.check('...in a few words', long == [], long)
    # f draws; what it wrote, in one line of small letters
    t.js("""window.__wrote = f => { const L = [], d0 = drawText; drawText = function (c, s) { L.push(String(s)); return d0.apply(this, arguments); }; try { f(mk(420, 700)[1]); } finally { drawText = d0; } return L.join(' ').toLowerCase(); };
      window.__says = (k, s) => { const w = (HTRAIT_HERE[k] || '').toLowerCase(), old = TRAITS[k].d.toLowerCase().replace(/\\.$/, ''); s = s.toLowerCase(); return !!w && s.includes(w) && (w.includes(old) || !s.includes(old)); }; 0""")
    wrong = t.js("""%s.filter(k => { __of(k); TOWN.report = null; hWorldCard(); const s = TOWN.report ? TOWN.report.lines.map(l => l[0]).join(' ') : ''; TOWN.report = null; return !__says(k, s); })""" % ALL)
    t.check('the card THIS WORLD has those words, and none of the old game\'s', wrong == [], wrong)
    wrong = t.js("%s.filter(k => { __of(k); return !__says(k, hTraitTip().map(l => l[0]).join(' ')); })" % ALL)
    t.check('...the fire\'s tooltip and the row LAND too', wrong == [], wrong)
    wrong = t.js("%s.filter(k => { __of(k); return !__says(k, __wrote(c => pauseBody(c, 0, 0, 400, 'THIS WORLD', false, true))); })" % ALL)
    t.check('...the menu\'s THIS WORLD too', wrong == [], wrong)
    wrong = t.js("""%s.filter(k => { let n = 0; while (!traitsOf(seedFrom('word' + n)).includes(k)) n++; const s0 = FORM.seed, x0 = mouse.ux, y0 = mouse.uy; FORM.seed = 'word' + n;
      const rows = forgeLandNames(300), hint = []; for (let y = 0; y < 80; y += 3) for (let x = 0; x < 300; x += 6) { mouse.ux = x; mouse.uy = y; KIT.hint = ''; forgeLand(mk(320, 90)[1], 0, 0, 300); if (KIT.hint && KIT.hint.startsWith(TRAITS[k].n)) hint.push(KIT.hint); }
      FORM.seed = s0; mouse.ux = x0; mouse.uy = y0; KIT.hint = ''; return !hint.length || !__says(k, hint[0]) || /\\.\\./.test(hint[0]); })""" % ALL)
    t.check('...and NEW TOWN, over each name of the land', wrong == [], wrong)
    over(t)

# ---------------- what the ground gives ----------------
if 'land' in PARTS:
    t = town()
    t.js("""window.__take = (k, ...tr) => { __of(...tr); const n = HC.nodes.find(q => q.k === k && hNodeLeft(q) > 0 && !q.cz); if (!n) return -1; const p = HS.pack, r = HNODE[k].res; for (const q in p) p[q] = 0; hNodeTake(n); delete HS.nodes[n.id]; const g = p[r]; p[r] = 0; return g; }; 0""")
    a = t.js("[__take('stone'), __take('stone', 'crags'), __take('ore', 'crags'), __take('ore')]")
    t.check('CRAGGED: a stone gives 1 more, and nothing else does', a[0] > 0 and a[1] == a[0] + 1 and a[2] == a[3], a)
    a = t.js("[__take('ore'), __take('ore', 'rich'), __take('stone', 'rich'), __take('stone')]")
    t.check('RICH VEINS: ore gives 1 more, and nothing else does', a[0] > 0 and a[1] == a[0] + 1 and a[2] == a[3], a)
    a = t.js("[__take('log'), __take('log', 'oldgrowth'), __take('berry'), __take('berry', 'oldgrowth'), __take('berry', 'barren'), __take('berry', 'bounty')]")
    t.check('OLD GROWTH, BARREN, BOUNTIFUL: logs and berries, as they were', a[1] == a[0] + 1 and a[3] > a[2] > a[4] and a[5] == a[3], a)
    a = t.js("""(() => { const F = { k: 'farm', lv: 1, up: 0, b: 0, seed: 3, acc: 0 }, W = { k: 'lumber', lv: 1, up: 0, b: 0, seed: 3, acc: 0 }, r = L => hLotRate(L, 2); __of(); const f = r(F), w = r(W); __of('lowland'); return [f, r(F) / f, r(W) / w]; })()""")
    t.check('GENTLE: fields give a tenth more, other yards what they did', a[0] > 0 and abs(a[1] - 1.1) < .001 and abs(a[2] - 1) < .001, a)
    a = t.js("""(() => { const out = {}; for (const k of ['barrow', 'mine', 'camp', 'ruin']) { const s = HC.sites.find(q => q.kind === k && !hCastleOf(q)); if (!s) continue; const n = () => { const q = hSiteLoot(s); let a = 0; for (const r in q) a += q[r]; return a; }; __of(); const a = n(); __of('hollow'); out[k] = [a, n()]; } return out; })()""")
    deep = [k for k in ('barrow', 'mine') if k in a]
    t.check('HOLLOW: a barrow and an old mine hold about a quarter more, a camp and a ruin no more', bool(deep) and all(1.1 < a[k][1] / a[k][0] < 1.4 for k in deep) and all(a[k][0] == a[k][1] for k in a if k not in deep), a)
    a = t.js("""(() => { const F = HFOG, keep = F.bits.slice(), n = tr => { __of(...tr); F.bits.fill(0); HU.t = HU.t - HU.t % 15 + 15; hFogTick(); let c = 0; for (const b of F.bits) c += b; return c; }; const r = [n([]), n(['skytorn'])]; F.bits.set(keep); __of(); return r; })()""")
    t.check('SKY-TORN: the map opens further about you', a[0] > 0 and 1.2 < a[1] / a[0] < 1.8, a)
    over(t)

# ---------------- the weather ----------------
if 'weather' in PARTS:
    t = town(weather=True)
    N = 6000
    t.js("""window.__sky = (...tr) => { __of(...tr); const O = { clear: 0, rain: 0, snow: 0, storm: 0, fog: 0 }; HWX.k = 'clear'; for (let i = 0; i < %d; i++) O[hWxPick()]++; for (const k in O) O[k] = +(O[k] / %d).toFixed(3); return O; }; 0""" % (N, N))
    p = t.js("__sky()")
    s = t.js("__sky('drowned')")
    t.check('DROWNED: it rains more often', s['rain'] > p['rain'] * 1.35, [p, s])
    s = t.js("__sky('scorched')")
    t.check('SCORCHED: it hardly ever rains', s['rain'] < p['rain'] * .5, [p, s])
    s = t.js("__sky('storms')")
    t.check('STORM-WRACKED: about twice the storms', 1.5 < s['storm'] / p['storm'] < 2.4, [p, s])
    s = t.js("__sky('skytorn')")
    t.check('SKY-TORN: little fog', s['fog'] < p['fog'] * .5, [p, s])
    s = t.js("__sky('frozen')")
    t.check('LONG WINTER: it snows, and does not rain', s['snow'] > .2 and s['rain'] == 0 and s['storm'] == 0, [p, s])
    t.js("HS.day = 0"); s = t.js("__sky('storms')"); t.js("HS.day = 5; 0")
    t.check('...and no storm on the first day, whatever the land', s['storm'] == 0, s)
    # (a sky that was rain, as a friend's older town may tell it: in a long winter it falls as snow, unheard)
    a = t.js("""(() => { const o = []; for (const tr of [[], ['frozen']]) { __of(...tr); HWX.s = HS; HWX.k = 'rain'; HWX.nk = ''; HWX.amt = 1; HWX.t = 0; HWX.end = 1e9; hWeatherTick(); HWX.drops.length = HWX.flakes.length = 0; for (let i = 0; i < 6; i++) render(1); o.push([+HWX.rain.toFixed(2), HWX.flakes.length > 0]); } HWX.k = 'clear'; HWX.amt = 0; __of(); return o; })()""")
    t.check('...rain that is on its way falls as snow there, and is not heard', a[0][0] > .9 and not a[0][1] and a[1][0] == 0 and a[1][1], a)
    over(t)

# ---------------- who walks out there ----------------
if 'life' in PARTS:
    t = town()
    t.js("window.hFarOut = () => 0; 0")   # (how far out the land lies has its own say in how many come, and how often: farout.py. Not here)
    a = t.js("""(() => { const far = HC.sites.filter(s => s.kind === 'den' && hDenKind(s) === 'wolf' && !HC.regs[s.reg].home), home = HC.sites.filter(s => s.kind === 'den' && HC.regs[s.reg].home), n = (L, ...tr) => { __of(...tr); return L.map(s => hSiteComp(s).length); }; return { far: [n(far), n(far, 'feral')], home: [n(home), n(home, 'feral')] }; })()""")
    t.check('FERAL: a wolf more in every den', len(a['far'][0]) > 0 and a['far'][1] == [q + 1 for q in a['far'][0]], a)
    t.check('...but none more in the home vale', a['home'][0] == a['home'][1], a['home'])
    a = t.js("""(() => { const R = HC.regs.find(r => r.ring === 1), H = HC.regs.find(r => r.home), n = (r, ...tr) => { __of(...tr); const q = hNightBand('wolf', r, r.x + 300, r.y + 200), k = q.units.length; for (const u of q.units) u.gone = true; HSITE.amb = HSITE.amb.filter(u => !u.gone); return k; }; return [n(R), n(R, 'feral'), n(H), n(H, 'feral')]; })()""")
    t.check('...and one more in a pack on the night roads, past the vale', a[1] == a[0] + 1 and a[3] == a[2], a)
    # by day: who comes, over many times of asking, in a wood
    t.js("""window.__day = (...tr) => { __of(...tr); const c = HU.cmd, R = HC.regs.filter(r => r.ring === 1 && !r.home), x0 = c.x, y0 = c.y, O = { calm: 0, wild: 0 }; G.clock = .3; updateSun(); const w0 = window.hWaySafe; window.hWaySafe = () => false;
      for (let i = 0; i < 5000; i++) { const r = R[i %% R.length]; c.x = c.px = r.x + HREG.w * (.3 + .4 * Math.random()); c.y = c.py = r.y + HREG.h * (.3 + .4 * Math.random()); HU.t = HU.t - HU.t %% 45 + 45; HSITE.ambT = 0; HSITE.amb = []; const k0 = HU.list.length; hAmbTick(); const L = HU.list.splice(k0); if (L.length) O[L.some(u => !u.prey) ? 'wild' : 'calm']++; HSITE.amb = []; }
      window.hWaySafe = w0; c.x = c.px = x0; c.y = c.py = y0; HSITE.ambT = 1e15; return O; }; 0""" .replace('%%', '%'))
    p, q = t.js("__day()"), t.js("__day('quiet')")
    t.check('QUIET DAYS: by day about half as many that would hurt you, and the game as before', p['wild'] > 100 and .3 < q['wild'] / p['wild'] < .72 and .85 < q['calm'] / p['calm'] < 1.15, [p, q])
    a = t.js("""(() => { const c = HU.cmd, R = HC.regs.find(r => r.ring === 1), out = [], N = BALANCE_CONFIG.travel.night, w0 = window.hNightWarn, sp = window.hNightSpot, k0 = window.hNightKind; window.hNightWarn = () => {}; window.hNightSpot = () => [0, 0]; window.hNightKind = () => 'husk'; const x0 = c.x, y0 = c.y; G.clock = .8; updateSun(); const li = window.hNightLit, cl = window.hOnClaim, wq = window.hWayQuietAt; window.hNightLit = () => false; window.hOnClaim = () => false; window.hWayQuietAt = () => false;
      c.x = R.x + HREG.w / 2; c.y = R.y + HREG.h / 2; HSITE.ambT = 0; HSITE.amb = [];
      for (const tr of [[], ['quiet']]) { __of(...tr); HNIGHT.due = null; HNIGHT.bands = []; HNIGHT.lx = null; HNIGHT.d = N.every * .85; HU.t = HU.t - HU.t % 15 + 15; hNightTick(); out.push(!!HNIGHT.due); }
      HNIGHT.due = null; HNIGHT.d = 0; window.hNightWarn = w0; window.hNightSpot = sp; window.hNightKind = k0; window.hNightLit = li; window.hOnClaim = cl; window.hWayQuietAt = wq; HSITE.ambT = 1e15; c.x = x0; c.y = y0; G.clock = .3; updateSun(); __of(); return out; })()""")
    t.check('...and by night something comes after a shorter walk', a == [False, True], a)
    a = t.js("""(() => { const out = []; for (const tr of [[], ['shields']]) { __of(...tr); const L = [], n0 = HU.list.length; hOutlaws(hMid() + 3000, 200, 6, 1, L); out.push(L.map(u => u.rcls).sort().join(' ')); HU.list.length = n0; const s = HC.sites.find(q => q.kind === 'camp' && !hCastleOf(q)); if (s) out.push(hSiteComp(s).filter(k => k === 'brute').length, hSiteComp(s).length); } __of(); return out; })()""")
    n = len(a) // 2
    t.check('SHIELD-BEARERS: outlaws who would carry a club carry a shield', 'brute' in a[0] and 'brute' not in a[n] and a[n].count('shield') == a[0].count('brute') and len(a[n].split()) == len(a[0].split()) and (n < 3 or (a[1] > 0 and a[n + 1] == 0 and a[n + 2] == a[2])), a)
    a = t.js("""(() => { const c = HU.cmd, one = (k, ...tr) => { __of(...tr); for (const r in HS.pack) HS.pack[r] = 0; const n0 = HU.list.length, u = hBeastUnit(k, c.x + 40, c.y, 1, { onDie: hWildDie }); hWildDie(u, c); HU.list.length = n0; const f = HS.pack.food; HS.pack.food = 0; return [f, u.look.k]; }; const r = ['hare', 'stag', 'boar'].map(k => [one(k), one(k, 'elder')]); __of(); return r; })()""")
    t.check('ELDER BEASTS: more meat on every beast, and they are bigger to look at', all(q[1][0] == q[0][0] + 1 and q[1][1] > q[0][1] for q in a), a)
    over(t)

# ---------------- the sky ----------------
if 'sky' in PARTS:
    t = town()
    a = t.js("""(() => { const night = () => { let n = 0; for (let c = .6; c < .97; c += hPace(c) / 36000) n++; return n; }, day = () => { let n = 0; for (let c = 0; c < .54; c += hPace(c) / 36000) n++; return n; }, r = {}; for (const k of ['', 'longnight', 'longday']) { k ? __of(k) : __of(); r[k || 'plain'] = [night(), day()]; } __of(); return r; })()""")
    P = a['plain']
    t.check('LONG NIGHTS: the night lasts half again as long; LONG DAYS: a longer day, and a short night', 1.4 < a['longnight'][0] / P[0] < 1.7 and a['longnight'][1] == P[1] and a['longday'][0] < P[0] * .75 and a['longday'][1] > P[1] * 1.25, a)
    a = t.js("""(() => { const f = hPlanNight, out = {}; hPlanNight = function (...q) { window.__nk = q[5]; return f.apply(this, q); }; G.clock = .8; updateSun(); for (const k of ['', 'starlit', 'twomoons', 'longnight']) { k ? __of(k) : __of(); render(1); out[k || 'plain'] = +__nk.toFixed(3); } hPlanNight = f; __of(); return out; })()""")
    t.check('STARLIT and TWIN MOONS: the night is lighter, under two moons the most', a['twomoons'] < a['starlit'] < a['plain'] and a['twomoons'] < a['plain'] * .8 and a['longnight'] == a['plain'], a)
    # the light at the edges of the day: how red the picture is
    t.js("""window.__red = (cl, ...tr) => { __of(...tr); G.clock = cl; updateSun(); TOWN.report = null; for (let i = 0; i < 3; i++) render(1); const d = ctx.getImageData(0, 0, cv.width, cv.height).data; let r = 0, b = 0, n = 0; for (let i = 0; i < d.length; i += 4 * 97) { r += d[i]; b += d[i + 2]; n++; } return +((r - b) / n).toFixed(2); }; 0""")
    a = t.js("""[.575, .985, .3, .8].map(c => [c, __red(c), __red(c, 'embersky')])""")
    t.check('EMBER SKIES: dusk and dawn are red, noon and midnight as they were', all(q[2] - q[1] > 5 for q in a[:2]) and all(abs(q[2] - q[1]) < 1.5 for q in a[2:]), a)
    # mist, each dawn
    t.js("""window.__dawn = (tr, k) => { __of(...tr); HWX.s = HS; HWX.k = k; HWX.nk = ''; HWX.amt = k === 'clear' ? 0 : 1; HWX.t = 0; HWX.end = 1e9; G.clock = .93; updateSun(); let most = 0, when = [0, 0], kinds = {}; for (let i = 0; i < 9000; i++) { const dc = hPace(G.clock) / 36000; G.clock = (G.clock + dc) % 1; updateSun(); hWeatherTick(); kinds[HWX.k] = 1; if (HWX.k === 'fog') { if (!when[0]) when[0] = +G.clock.toFixed(3); when[1] = +G.clock.toFixed(3); most = Math.max(most, HWX.amt); } } HWX.k = 'clear'; HWX.amt = 0; HWX.nk = ''; __of(); return { most: +most.toFixed(2), when, kinds: Object.keys(kinds) }; }; 0""")
    a, b, c = t.js("__dawn([], 'clear')"), t.js("__dawn(['mist'], 'clear')"), t.js("__dawn(['mist'], 'rain')")
    t.check('MISTBOUND: a light mist at dawn, gone before the day is old; no fog so thick as to blind', a['most'] == 0 and .25 < b['most'] < .7 and b['when'][0] > .93 and .02 < b['when'][1] < .2, [a, b])
    t.check('...and none on a morning of rain', c['most'] == 0, c)
    # the sky in still water: what is added to the picture of a lake at midnight, in spots of light: small ones (stars), and as wide as a moon
    a = t.js("""(() => { const v = [TOWN.vw || 640, TOWN.vh || 360], spots = BALANCE_CONFIG.tiny.moon.map(m => [(m[0] - .5) * v[0], (m[1] - .5) * v[1]]); let at = null;
      for (let y = HC.y0 + 420; y < HC.y0 + HC.H - 420; y += 32) for (let x = HC.x0 + 420; x < HC.x0 + HC.W - 420; x += 32) { let ok = hKindAt(x, y) !== HK.rock; for (const [i, k] of spots) for (const d of [-14, 0, 14]) ok = ok && hTinyStill(Math.round(x + i + d), Math.round(y + k)) && hTinyStill(Math.round(x + i), Math.round(y + k + d)); if (!ok) continue;
        let n = 0; for (let j = -3; j <= 3; j++) for (let i = -4; i <= 4; i++) if (hTinyStill(x + i * 60, y + j * 45)) n++; if (!at || n > at[2]) at = [x, y, n]; }
      if (!at) return null; const c = HU.cmd, x0 = c.x, y0 = c.y; c.x = c.px = at[0]; c.y = c.py = at[1]; hFogReveal(at[0], at[1], 700); G.clock = .8; updateSun(); HWX.k = 'clear'; HWX.amt = 0;
      const pic = () => { render(1); const Z = TOWN.z, w = Math.floor(TOWN.vw), h = Math.floor(TOWN.vh), d = ctx.getImageData(0, 0, Math.round(w * Z), Math.round(h * Z)), L = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (Math.floor((y + .5) * Z) * d.width + Math.floor((x + .5) * Z)) * 4; L[y * w + x] = d.data[o] + d.data[o + 1] + d.data[o + 2]; } return [L, w, h]; };
      const look = () => { TOWN.snap = 1; hCamTick(); hCamTick(); render(1); for (let i = 0; i < 90; i++) hTinyTick(); HTINY.r = []; HTINY.b = []; HTINY.f = []; const [A, w, h] = pic(), mn = HTINY.mn, st = HTINY.st; HTINY.mn = [0, 0]; HTINY.st = []; const [B] = pic(); HTINY.mn = mn; HTINY.st = st;
        // (the moons counted in the picture itself: a reed or a ripple may cut one in two, so what lies within 30 of a wide spot is of the same moon;
        // the stars, a pixel or two each, as they are drawn, alone: rain and motes would be counted with them)
        const spots = on => { const seen = new Uint8Array(w * h), wide = []; let few = 0; for (let i = 0; i < w * h; i++) { if (!on(i) || seen[i]) continue; let n = 0, sx = 0, sy = 0; const q = [i]; seen[i] = 1; while (q.length) { const j = q.pop(); n++; sx += j % w; sy += (j / w) | 0; for (const k of [j - 1, j + 1, j - w, j + w, j - 2 * w, j + 2 * w]) if (k >= 0 && k < w * h && !seen[k] && on(k)) { seen[k] = 1; q.push(k); } } if (n <= 20) few++; else if (!wide.some(m => Math.hypot(m[0] - sx / n, m[1] - sy / n) < 30)) wide.push([sx / n, sy / n]); } return [few, wide.length]; }, [v, g] = mk(w, h); g.translate(-TOWN.vl, -TOWN.vt); HTINY.mn = [0, 0]; hTinyGround(g); HTINY.mn = mn; const d = g.getImageData(0, 0, w, h).data;
        return [spots(i => d[i * 4 + 3] > 90)[0], spots(i => A[i] - B[i] > 90)[1]]; };
      const out = { at }; for (const tr of ['', 'starlit', 'twomoons']) { tr ? __of(tr) : __of(); out[tr || 'plain'] = look(); } __of(); HWX.k = 'rain'; HWX.amt = 1; out.rain = look(); HWX.k = 'clear'; HWX.amt = 0; G.clock = .3; updateSun(); out.day = look();
      G.clock = .8; updateSun(); c.x = c.px = hMid(); c.y = c.py = 200; out.town = look(); c.x = c.px = x0; c.y = c.py = y0; return out; })()""")
    t.check('by night the moon lies in still water; not by day, nor in the rain', a is not None and a['plain'][1] == 1 and a['rain'] == [0, 0] and a['day'] == [0, 0], a)
    t.check('...and none where there is no water', a is not None and a['town'] == [0, 0], a)
    t.check('TWIN MOONS: two of them', a is not None and a['twomoons'][1] == 2, a)
    t.check('STARLIT: and a few stars, where another land has none', a is not None and 5 <= a['starlit'][0] <= 90 and a['plain'][0] == 0 and a['starlit'][1] == 1, a)
    over(t)

# ---------------- dry ground: every place stands on land ----------------
if 'dry' in PARTS:
    t = Town()
    # (a country laid out from its seed, as it is when a town is begun: the square one, version 3 of BALANCE_CONFIG.world, or
    # version 2, seven regions by five, which every town begun with it keeps. The seeds are ones in which what is asked here
    # would go wrong but for 10-country.js hDryPlaces and hTracksJoin: places in pools, a hold in a lake, a place whose
    # track nobody could walk, stones in a stream, a bridge over deep water, places out in a marsh)
    SEEDS = {3: dict(what='the square country', dry=[136405, 199757, 215595, 112648, 181798, 70932], hold=[112648, 51], stream=[144324, 215595, 199757], bridge=[199757, 334380, 207676], marsh=[350218, 160162]),
             2: dict(what='an older town\'s', dry=[13, 7932, 47527, 285097, 316773, 633533, 110527], hold=[47527, 102], stream=[514748, 356368, 110879], bridge=[593938, 570181, 261340], marsh=[47527, 7932])}
for cv, S in SEEDS.items() if 'dry' in PARTS else ():
    of = ' (%s)' % S['what']
    # (what of it lies in deep water, and what of it none who cannot swim could come to from the hearth)
    LAY = "(seed => { SEED = seed; hCountrySize(%d); HC.key = null; hCountryMake(); })" % cv
    r = t.js("""(() => { const lay = %s, wet = [], lost = [], K = k => HK_COST[HC.k[k]]; let n = 0;
      for (const seed of %s) { lay(seed); const C = HC, W = (x, y) => C.k[hTileOf(x, y)] === HK.water, on = new Uint8Array(C.tw * C.th), st = [hTileOf(hMid(), 184)]; on[st[0]] = 1;
        while (st.length) { const o = st.pop(), x = o %% C.tw; for (const d of [x < C.tw - 1 ? 1 : 0, x ? -1 : 0, C.tw, -C.tw]) { const p = o + d; if (p < 0 || p >= on.length || on[p] || !K(p)) continue; on[p] = 1; st.push(p); } }
        for (const s of C.sites) { n++; const P = hSiteParts(s), Q = C.castles[s.id], x = Q ? Q.x : s.x, y = Q ? (Q.yN + Q.yS) / 2 : s.y; let w = 0, m = 0; for (let k = 0; k < 60; k++) { const a = k * 2.4, d = (Q ? Q.H : s.r * .85) * Math.sqrt(k / 60); m++; if (W(x + Math.cos(a) * d, y + Math.sin(a) * d)) w++; }
          const at = Q ? [Q.gate.x, Q.yS + 30] : P.post; if (W(at[0], at[1]) || W(P.spot[0], P.spot[1]) || w / m > .35) wet.push([seed, s.kind, s.id, +(w / m).toFixed(2)]);
          let near = false; for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) if (on[hTileOf(at[0] + i * 12, at[1] + j * 12)]) near = true; if (!near) lost.push([seed, s.kind, s.id]); } }
      return { n, wet: wet.length, lost: lost.length, some: wet.slice(0, 6).concat(lost.slice(0, 4)) }; })()""" % (LAY, S['dry']))
    t.check('every den, barrow, tower, camp, hold, mine and spring of %d countries stands on dry land%s' % (len(S['dry']), of), r['n'] > 500 and r['wet'] == 0, r)
    t.check('...and each can be come to on foot from the hearth: your soldiers do not swim' + of, r['lost'] == 0, r)
    # (a hold that lay in a lake: built where it was, it had to leave out whatever of it would have stood in the water)
    r = t.js("""(() => { (%s)(%d); const s = HC.sites[%d], Q = HC.castles[s.id], whole = hCastlePlan(s, Q.tier, Q.lay, Q.x, Q.y, 0), len = (a, b, at) => hCastleRuns(Q, a, b, at).reduce((n, q) => n + q[1] - q[0], 0);
      return { kind: s.kind, blds: [Q.blds.length, whole.blds.length], towers: [Q.towers.length, whole.towers.length], loot: [Q.loot.length, whole.loot.length], west: [len(Q.yN, Q.yS, v => [Q.x0, v]), Q.yS - Q.yN], back: [len(Q.x0, Q.x1, v => [v, Q.yN]), Q.x1 - Q.x0] }; })()""" % (LAY, *S['hold']))
    t.check('a hold in a fen has all its walls, towers, buildings and stores' + of, r['kind'] == 'hold' and all(q[0] == q[1] for q in (r['blds'], r['towers'], r['loot'], r['west'], r['back'])), r)
    # (whatever a save knows by its number, or by where it stands, is where it was before the ground came up under the rest)
    r = t.js("""(() => { const lay = %s, all = () => { const C = HC, at = L => L.map(q => [q.id, q.k || q.kind, q.x, q.y].join()).join(';'); return [at(C.sites), at(C.nodes), at(C.wild), at(C.way.spots), Object.values(C.castles).map(q => [q.id, q.lay, q.x, q.y].join()).join(';')]; }, was = window.hDryPlaces, join = window.hTracksJoin, out = [];
      for (const seed of %s) { window.hDryPlaces = window.hTracksJoin = () => {}; lay(seed); const a = all(); window.hDryPlaces = was; window.hTracksJoin = join; lay(seed); const b = all(); out.push(a.map((q, i) => q === b[i] && q.length > 40)); } return [typeof was, out]; })()""" % (LAY, [S['hold'][0], S['dry'][-1]]))
    t.check('...and nothing else of the country has moved for it: every place, thing by the road and thing to gather is where it was' + of, r[0] == 'function' and all(all(q) for q in r[1]), r)
    # (where a river runs by a place, or through a corner of it. But for the place's own building, the first of its parts,
    # which is always there: about once in a thousand places a stream runs past the foot of a tower, or out from under a mine)
    r = t.js("""(() => { const lay = %s, wet = []; let n = 0;
      for (const seed of %s) { lay(seed); const C = HC; for (const s of C.sites) for (const p of hSiteParts(s).list.slice(1)) if (p.k && !p.flat) { n++; if (hKindAt(p.x, p.y) === HK.water) wet.push([seed, s.id, s.kind, p.k, p.lv]); } }
      return { n, wet: wet.length, some: wet.slice(0, 5) }; })()""" % (LAY, S['stream']))
    t.check('no birch or stone of a place stands in a stream that runs by' + of, r['n'] > 1500 and r['wet'] == 0, r)
    # (where the picture has a road going over water on a bridge, the ground is one that can be walked)
    r = t.js("""(() => { const lay = %s, out = []; for (const seed of %s) { lay(seed); const C = HC; let n = 0, all = 0; for (let o = 0; o < C.k.length; o++) { const k = C.k[o]; if (k === HK.bridge) all++; if (k !== HK.water) continue; const lx = (o %% C.tw) * 16 + 8, ly = ((o / C.tw) | 0) * 16 + 8; if (hMapAt(C.rd, lx, ly) < 158 && hKindPx(lx, ly, C.sites) === HK.bridge) n++; } out.push([seed, all, n]); } return out; })()""" % (LAY, S['bridge']))
    t.check('every bridge that is drawn can be walked over: none has deep water where its deck is' + of, all(q[1] > 20 and q[2] == 0 for q in r), r)
    # (the grass of a place out in a marsh: how much darker the ground is just outside its measure than just inside it, all
    # the way round. Cut off along the circle it was as if a compass had drawn it)
    r = t.js("""(() => { const lay = %s, out = []; for (const seed of %s) { lay(seed); const C = HC, most = out.length + 3; C.chunks.clear();
      const L = (x, y) => { const lx = Math.floor(x - C.x0), ly = Math.floor(y - C.y0), d = hChunk(lx >> 8, ly >> 8, 2).cv.getContext('2d').getImageData(lx & 255, ly & 255, 1, 1).data; return d[0] * .3 + d[1] * .59 + d[2] * .11; };
      for (const s of C.sites) { if (out.length >= most || C.castles[s.id]) continue; const A = []; for (let k = 0; k < 360; k++) { const a = k / 360 * TAU, x = d => s.x + Math.cos(a) * d, y = d => s.y + Math.sin(a) * d, far = s.r + 14, lx = x(far) - C.x0, ly = y(far) - C.y0; if (hKindAt(x(far), y(far)) === HK.marsh && hKindAt(x(s.r - 14), y(s.r - 14)) === HK.grass && hMapAt(C.rd, lx, ly) > 200 && hMapAt(C.wt, lx, ly) > 200) A.push(a); }
        if (A.length < 170) continue; let at = 0, by = 0; for (const a of A) { const v = d => L(s.x + Math.cos(a) * d, s.y + Math.sin(a) * d); at += v(s.r - 1.5) + v(s.r - 3) - v(s.r + 1.5) - v(s.r + 3); by += v(s.r * .72) + v(s.r * .7) - v(s.r * 1.28) - v(s.r * 1.3); }
        out.push([s.kind, s.id, A.length, +(at / A.length / 2).toFixed(1), +(by / A.length / 2).toFixed(1)]); } } return out; })()""" % (LAY, S['marsh']))
    t.check('the grass of a place in a marsh runs out raggedly into it, not along a circle' + of, len(r) >= 2 and all(abs(q[3]) < 20 for q in r), r)   # (over 30 such places 16 at the most; 25 to 47 along the circle)
if 'dry' in PARTS:
    over(t)

# ---------------- the ground: no ruled lines ----------------
if 'ground' in PARTS:
    # the picture of the ground alone (without the shade under what stands on it), from the town's middle to well past its
    # edge, both ways: along each row, over windows of 160 pixels, how far the light steps from the row above it, all of it the
    # same way (a ruled line); and so for the columns. Where it is grass, open or under trees: a road, a trail, a bank, a rock
    # and trodden earth have an edge of their own
    for seed in (275348867, 774975339):
        t = Town()
        t.js("createWorld({ name: 'Seams', seed: '%d', size: 1, shape: 0, mode: 0, skin: 0, hearth: 1 })" % seed)
        t.pg.wait_for_function(hearth.IN_PLAY, timeout=60000)
        t.js('G.manual = true; hShadeW = () => 0; HC.chunks.clear(); 0')
        a = t.js("""(() => { const C = HC, mid = C.W / 2, S = 256, i0 = Math.floor((mid - 1100) / S), i1 = Math.floor((mid + 1100) / S), j0 = Math.floor((-170 - C.y0) / S), j1 = Math.floor((470 - C.y0) / S), W = (i1 - i0 + 1) * S, H = (j1 - j0 + 1) * S, X0 = i0 * S, Y0 = j0 * S, L = new Float32Array(W * H), ok = new Uint8Array(W * H);
          for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = hChunk(i, j, 2).cv.getContext('2d').getImageData(0, 0, S, S).data; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const o = (y * S + x) * 4; L[((j - j0) * S + y) * W + (i - i0) * S + x] = d[o] * .3 + d[o + 1] * .59 + d[o + 2] * .11; } }
          const all = (C.wildG ? C.sites.concat(C.wildG) : C.sites), grassy = (x, y) => { const k = hKindAt(x, y); return k === HK.grass || k === HK.wood; };
          for (let y = 0; y < H; y += 8) for (let x = 0; x < W; x += 8) {
            const lx = X0 + x + 4, ly = Y0 + y + 4, wx = lx + C.x0, wy = ly + C.y0, dx = lx - mid; let g = grassy(wx, wy) && hMapAt(C.rd, lx, ly) > 185 && !(C.tr && hMapAt(C.tr, lx, ly) < 175) && hMapAt(C.wt, lx, ly) > 185;
            for (const [i, j] of [[-22, 0], [22, 0], [0, -22], [0, 22], [-16, -16], [16, -16], [-16, 16], [16, 16]]) g = g && grassy(wx + i, wy + j);
            if (hInTown(dx, wy) && (Math.abs(wy - 184.5) < 24 || (dx / 82) ** 2 + ((wy - 174) / 46) ** 2 < 1.5)) g = false; if (g) for (const q of all) if (Math.hypot(wx - q.x, wy - q.y) < q.r * .9 + 8) { g = false; break; }
            if (g) for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) ok[(y + j) * W + x + i] = 1;
          }
          const n = 160, rows = [], cols = [], med = A => { A.sort((p, q) => p - q); return A[A.length >> 1]; };
          for (let y = 3; y < H - 4; y++) for (let x = 0; x + n <= W; x += 32) { let s = 0, k = 0; for (let i = 0; i < n; i++) { const o = y * W + x + i; if (ok[o - 2 * W] && ok[o + W]) { s += (L[o] + L[o + W] - L[o - W] - L[o - 2 * W]) / 2; k++; } } if (k > n * .8) rows.push([Math.abs(s / k), x + X0 - mid + n / 2, y + Y0 + C.y0]); }
          for (let x = 3; x < W - 4; x++) for (let y = 0; y + n <= H; y += 32) { let s = 0, k = 0; for (let i = 0; i < n; i++) { const o = (y + i) * W + x; if (ok[o - 2] && ok[o + 1]) { s += (L[o] + L[o + 1] - L[o - 1] - L[o - 2]) / 2; k++; } } if (k > n * .8) cols.push([Math.abs(s / k), x + X0 - mid, y + Y0 + C.y0 + n / 2]); }
          const top = A => A.sort((p, q) => q[0] - p[0]).slice(0, 5).map(q => q.map(v => +v.toFixed(1))), m = A => +med(A.map(q => q[0])).toFixed(2); return { rows: top(rows), rmed: m(rows), cols: top(cols), cmed: m(cols), n: [rows.length, cols.length] }; })()""")
        t.check('no ruled line across the grass, where the wood begins (%d)' % seed, a['n'][0] > 2000 and a['rows'][0][0] < 8, a['rows'] + [a['rmed'], a['n'][0]])
        t.check('...nor down it, where the town\'s ground meets the country\'s (%d)' % seed, a['n'][1] > 2000 and a['cols'][0][0] < 7.5, a['cols'] + [a['cmed'], a['n'][1]])
        # a place that lies on the edge between the two: the earth trodden bare round it is not cut off along the line (the
        # den of the vale, set down on each of the four edges; the share of bare earth close by on either side of the line)
        e = t.js("""(() => { const C = HC, mid = hMid(), s = C.sites.find(q => q.kind === 'den' && C.regs[q.reg].home), was = [s.x, s.y], out = {}, P = HPLAN;
          const clear = (x, y) => { for (let j = -40; j <= 40; j += 8) for (let i = -40; i <= 40; i += 8) { const lx = x + i - C.x0, ly = y + j - C.y0, k = hKindAt(x + i, y + j); if (k !== HK.grass && k !== HK.wood || hMapAt(C.rd, lx, ly) < 200 || hMapAt(C.wt, lx, ly) < 200 || C.tr && hMapAt(C.tr, lx, ly) < 200) return false; } return true; };
          const bare = (x0, y0, w, h) => { let n = 0; for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { const lx = Math.floor(x - C.x0), ly = Math.floor(y - C.y0), d = hChunk(lx >> 8, ly >> 8, 2).cv.getContext('2d').getImageData(lx & 255, ly & 255, 1, 1).data; if (d[0] > d[1]) n++; } return +(n / w / h).toFixed(2); };
          for (const [side, horiz, at] of [['north', 1, P.top], ['south', 1, P.bot], ['west', 0, mid - P.half], ['east', 0, mid + P.half]]) {
            let p = null; for (let k = 0; k < 60 && !p; k++) { const v = (k & 1 ? 1 : -1) * (k >> 1) * 24, x = horiz ? mid + 200 + v : at, y = horiz ? at : 60 + v; if (!horiz && (y < P.top + 40 || y > P.bot - 40) || horiz && Math.abs(x - mid) > P.half - 40) continue; if (clear(x, y)) p = [x, y]; } if (!p) continue;
            [s.x, s.y] = p; C.chunks.clear(); out[side] = horiz ? [bare(p[0] - 14, at - 13, 28, 10), bare(p[0] - 14, at + 3, 28, 10)] : [bare(at - 13, p[1] - 14, 10, 28), bare(at + 3, p[1] - 14, 10, 28)]; }
          [s.x, s.y] = was; C.chunks.clear(); return out; })()""")
        t.check('the bare earth round a place on the edge of the town\'s ground is not cut off along it (%d)' % seed, len(e) >= 3 and all(min(v) > .8 for v in e.values()), e)
        over(t)

print('errors on the page: %d   checks that failed: %d' % (errs, bad))
sys.exit(1 if errs or bad else 0)
