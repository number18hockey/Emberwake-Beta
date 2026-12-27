# The small life of the country, and its small sounds (game/16-hearth/97-small.js; its numbers in game/00-balance/
# 1-balance.js, tiny): nothing that does anything, and all of it there to be come upon.
# Checked here, a part at a time (each named on the command line runs alone; none named, all of them):
#   birds   by day a few small birds come down on open ground in sight, peck, and go up when someone walks at them, away
#           from them, those by them a moment after; some come down again farther off. Never more than a few; none at
#           night, in the rain, or with EFFECTS: PLAIN or FPS MODE; and the game's own dice are never touched
#   crows   as the horn sounds, crows go up on the side the raid comes from and cross the town, once for each raid
#   water   rings on still water, more of them in the rain, and now and then a fish leaps; nothing on dry land
#   flies   a butterfly or two over the grass on a fair day, and none after dark
#   feet    your own footfalls, by what is underfoot; none standing still, in the water or in a roll
#   yard    a cock at dawn where hens are kept; the hens scatter from someone running, and come back to their yard
#   hands   the guard going up is heard once; a salve boils at the hearth, and steams
#   quiet   all of these sounds are soft ones
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town
SOUND = open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers', 'sound.js'), encoding='utf-8').read()
PARTS = ['birds', 'crows', 'water', 'flies', 'feet', 'yard', 'hands', 'quiet']
want = [a for a in sys.argv[1:] if a in PARTS] or PARTS

t = Town()
t.step(30); t.grow()
# a quiet town that keeps hens, in the middle of the morning; nobody comes, nothing prowls. LIFE(): the small life as it
# stands; heard: every sound asked for since it was last emptied; go(x, y): the warden stands there, and the view with them
t.js("""(() => { HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; HS.told.night1 = 2; HS.life.next = 1e9; HVIL.fest = 0; HS.fuel = 1; G.clock = .3;
  HS.lots['2s'] = { k: 'farm', lv: 2, up: 0, b: 0, seed: 5, acc: 0 }; delete HS.ruins['2s']; hBlocksBuild();
  window.hWayTick = () => {}; window.hSitesTick = () => {};
  window.LIFE = () => typeof HTINY === 'undefined' ? { b: [], f: [], r: [], fi: [] } : HTINY;
  window.heard = []; const s0 = sfx; sfx = function (n) { heard.push(n); return s0.apply(this, arguments); };
  window.go = (x, y) => { const u = HU.cmd; u.x = u.px = x; u.y = u.py = y; u.hp = u.maxhp = 9999; u.stam = 100; TOWN.snap = 1; render(1); render(1); };
  // a place of that kind of ground, with as much of it about as can be had, away from the town and from anything kept
  window.place = (k, r, ok) => { let best = null, bn = -1; for (let i = 0; i < 4000; i++) {
      const x = HC.x0 + 300 + Math.random() * (HC.W - 600), y = HC.y0 + 220 + Math.random() * (HC.H - 440); if (hKindAt(x, y) !== k || (ok && !ok(x, y)) || hInTown(x - hMid(), y) || (k !== HK.water && hFree(x, y, 6, 0) !== 0)) continue;
      if (HC.sites.some(s => hypot(s.x - x, s.y - y) < s.r + 200)) continue; let n = 0; for (let a = 0; a < 16; a++) for (const d of [r * .4, r * .8]) if (hKindAt(x + cos(a * .3927) * d, y + sin(a * .3927) * d * .6) === k) n++; if (n > bn) { bn = n; best = [x, y]; } } return best; };
  for (let i = 0; i < 30; i++) tick(); render(1); return 1; })()""")
B = t.js("typeof BALANCE_CONFIG.tiny === 'undefined' ? null : BALANCE_CONFIG.tiny") or {'birds': 5, 'flies': 2, 'crows': [4, 6], 'scare': 46}
warm = "(x, y) => hColdAt(x, y) < .1 && hRegAt(x, y).bio !== 'ash' && hRegAt(x, y).bio !== 'fen'"

if 'birds' in want:
    t.js("(() => { const p = place(HK.grass, 260, %s); go(p[0], p[1]); })()" % warm)
    o = t.js("""(() => { let most = 0, first = 0, bad = []; const seen = new Set(); for (let i = 0; i < 2400; i++) { G.clock = .3; tick(); const L = LIFE().b; most = Math.max(most, L.length); if (L.some(b => b.st === 'sit') && !first) first = i + 1;
      for (const b of L) if (b.st === 'sit' && !seen.has(b)) { seen.add(b); const k = hKindAt(b.x, b.y); if ((k !== HK.grass && k !== HK.road) || hFree(b.x, b.y, 3, 0) !== 0) bad.push([Math.round(b.x), Math.round(b.y), k]); } } return [first, most, seen.size, bad.slice(0, 4)]; })()""")
    t.check('by day a few small birds come down on open ground in sight of you, within a quarter of a minute', 0 < o[0] <= 900 and o[2] >= 3, o)
    t.check('never more than a few at once', 0 < o[1] <= B['birds'] <= 8, o)
    t.check('each on grass or a road, with room to stand', o[2] > 0 and o[3] == [], o)
    # someone walks at one: three of them sitting together, and the warden sent straight at the nearest
    o = t.js("""(() => { if (typeof hTinyBird === 'undefined') return null; const u = HU.cmd, out = []; LIFE().b.length = 0; const x = u.x + 70, y = u.y; for (const d of [0, 12, 26]) hTinyBird(x + d, y + (d === 12 ? 6 : -3), 0, true);
      const L = LIFE().b.slice(); heard.length = 0; let n = 0; const up = L.map(() => 0), from = L.map(b => Math.hypot(b.x - u.x, b.y - u.y)); keys.KeyD = true; while (n < 90 && up.some(v => !v)) { tick(); n++; L.forEach((b, i) => { if (!up[i] && b.st === 'up') up[i] = n; }); }
      keys.KeyD = false; const at = L.map(b => Math.abs(b.x - u.x)); const x0 = L.map(b => b.x); for (let i = 0; i < 30; i++) tick(); return [up, at.map(Math.round), L.map((b, i) => Math.round(b.x - x0[i])), heard.includes('flutter')]; })()""")
    t.check('walk at them and the nearest goes up before you reach it, the ones beside it a moment after', bool(o) and all(o[0]) and max(o[0]) - min(o[0]) <= 24 and min(o[1]) > 12, o)
    t.check('...away from you, with a flutter you can hear', bool(o) and sum(o[2]) > 40 and o[3], o)
    o = t.js("""(() => { if (typeof hTinyBird === 'undefined') return null; const u = HU.cmd, far = []; let again = 0, n = 0; for (let k = 0; k < 24; k++) { LIFE().b.length = 0; const b = hTinyBird(u.x + 20, u.y - 4, 0, true), x0 = b.x, y0 = b.y; if (!b) continue; n++;
      let came = 0; for (let i = 0; i < 260; i++) { tick(); if (!LIFE().b.includes(b)) break; if (b.st === 'sit' && i > 30) { came = 1; far.push(Math.round(Math.hypot(b.x - x0, b.y - y0))); break; } } again += came; } return [n, again, far.length ? Math.min(...far) : 0]; })()""")
    t.check('some come down again, well away from where you put them up; the others are gone', bool(o) and .2 * o[0] <= o[1] <= .85 * o[0] and o[2] >= 60, o)
    # what there is of them at night, in the rain, with the effects off
    o = t.js("""(() => { const out = {}, run = (set, after) => { LIFE().b.length = 0; LIFE().f.length = 0; set(); let m = 0; for (let i = 0; i < 900; i++) { set(); tick(); m = Math.max(m, LIFE().b.filter(b => b.st !== 'up').length + LIFE().f.length); } after && after(); return m; };
      out.day = run(() => { G.clock = .3; }); out.night = run(() => { G.clock = .82; }); G.clock = .3;
      const W = window.hWxPick; out.rain = run(() => { G.clock = .3; HWX.k = 'rain'; HWX.nk = ''; HWX.amt = 1; HWX.t = 0; }, () => { HWX.k = 'clear'; HWX.nk = ''; HWX.amt = 0; HWX.rain = 0; });
      out.plain = run(() => { G.clock = .3; SETTINGS.fx = 'plain'; }, () => { SETTINGS.fx = 'full'; }); out.fps = run(() => { G.clock = .3; SETTINGS.fpsMode = true; }, () => { SETTINGS.fpsMode = false; }); return out; })()""")
    t.check('none at night, none in the rain, and none with EFFECTS: PLAIN or FPS MODE', o['day'] > 0 and o['night'] == 0 and o['rain'] == 0 and o['plain'] == 0 and o['fps'] == 0, o)
    o = t.js("""(() => { if (typeof hTinyTick === 'undefined') return null; const r0 = rng; let n = 0; rng = () => { n++; return r0(); }; for (let i = 0; i < 1200; i++) { TOWN.t++; hTinyTick(); } rng = r0; return [n, LIFE().b.length + LIFE().f.length + LIFE().r.length > 0, JSON.stringify(hearthSave()).includes('tiny')]; })()""")
    t.check('it is only there to be seen: the game\'s own dice are never thrown for it, and none of it is saved', bool(o) and o == [0, True, False], o)
    # drawn: a bird's place on the picture with it and without it; and behind what stands nearer than it
    # (in the first of a few places where nothing stands before it and the ground lies still)
    o = t.js("""(() => { if (typeof hTinyBird === 'undefined') return null; const u = HU.cmd, Z = TOWN.z; let best = null; for (let i = 0; i < 6; i++) render(1);
      for (let q = 0; q < 10; q++) { LIFE().b.length = 0; LIFE().f.length = 0; const an = .46 + q * .63, b = hTinyBird(u.x + cos(an) * 67, u.y + sin(an) * 67, 0, true); b.hop = 1e9; b.life = 1e9;
      const cut = () => { render(1); const x = Math.round((b.x - TOWN.vl) * Z) - 16, y = Math.round((b.y - TOWN.vt) * Z) - 24; return ctx.getImageData(x, y, 32, 28).data; }, diff = (p, q) => { let n = 0; for (let i = 0; i < p.length; i += 4) if (Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]) > 40) n++; return n; };
      const a = cut(), a2 = cut(); LIFE().b.length = 0; const c = cut(), c2 = cut(), o = [diff(a, c), diff(c, c2), diff(a, a2)]; if (o[0] >= 16 && o[0] > 3 * (o[1] + o[2])) return o; best = best || o; } return best; })()""")
    t.check('and it is seen: a bird on the ground is on the picture', bool(o) and o[0] >= 16 and o[0] > 3 * (o[1] + o[2]), o)

if 'crows' in want:
    t.js("(() => { go(hMid(), 200); LIFE().b.length = 0; })()")
    # (hRaidStart plans a true raid and puts it on its road; it goes unheard for five ticks, and then its horn is sounded here by
    # hand, from the side asked for)
    RAID = """([side, two]) => { const mid = hMid(); HS.raid = null; for (let i = 0; i < 5; i++) tick(); LIFE().b.length = 0; heard.length = 0; const R = hRaidStart('raid', 0, 6); if (!R) return null; R.side = side; R.two = two ? 1 : 0; for (const g of R.groups) g.wait = 1e6;
      const H = hRaidHorn; hRaidHorn = () => {}; for (let i = 0; i < 5; i++) tick(); hRaidHorn = H; const before = LIFE().b.filter(b => b.st === 'over').length; hRaidHorn(R); G.banner = null; tick(); tick(); const L = LIFE().b.filter(b => b.st === 'over'), at = L.map(b => Math.sign(b.x - HU.cmd.x)), way = L.map(b => Math.sign(b.vx));
      const caw = () => heard.includes('caw'); let seen = 0, c = 0; for (let i = 0; i < 700; i++) { tick(); if (i === 60) c = caw() ? 1 : 0; if (L.some(b => b.x > TOWN.vl && b.x < TOWN.vl + TOWN.vw && LIFE().b.includes(b))) seen++; }
      const left = LIFE().b.filter(b => b.st === 'over').length, n = L.length; HS.raid = null; tick(); return [before, n, at, way, c, seen, left]; }"""
    for side, name in ((-1, 'west'), (1, 'east')):
        o = t.pg.evaluate(RAID, [side, False])
        t.check('as the horn sounds for a raid from the %s, crows go up on that side and come over the town, away from it' % name,
                bool(o) and o[0] == 0 and B['crows'][0] <= o[1] <= B['crows'][1] and all(a == side for a in o[2]) and all(v == -side for v in o[3]) and o[5] > 60, o)
    t.check('...cawing, and are gone when they have passed', bool(o) and o[4] == 1 and o[6] == 0, o)
    o = t.pg.evaluate(RAID, [1, True])
    t.check('from both sides, if the raid comes from both', bool(o) and set(o[2]) == {-1, 1}, o)
    o = t.js("""(() => { const R = hRaidStart('raid', 0, 6); if (!R) return null; for (const g of R.groups) g.wait = 1e6; hRaidHorn(R); G.banner = null; for (let i = 0; i < 700; i++) tick(); const n0 = LIFE().b.filter(b => b.st === 'over').length;
      for (let i = 0; i < 400; i++) tick(); const n1 = LIFE().b.filter(b => b.st === 'over').length; if (typeof HTINY !== 'undefined') HTINY.key = ''; tick(); tick(); const n2 = LIFE().b.filter(b => b.st === 'over').length, was = typeof HTINY !== 'undefined'; HS.raid = null; tick(); return [n0, n1, n2, was]; })()""")
    t.check('once for each raid, and not again for one already on when you come back to the town', o == [0, 0, 0, True], o)
    o = t.js("HVTALK && Object.values(HVTALK).flat(2).filter(s => /crow/i.test(s))")
    t.check('and somebody in the street has a word about it', len(o) == 1, o)

if 'water' in want:
    p = t.js("place(HK.water, 90, (x, y) => hColdAt(x, y) < .1 && hDepthAt(x, y) > 9) || place(HK.water, 90, (x, y) => hColdAt(x, y) < .1)")   # (deep enough for fish, if there is such water)
    # (stood on the bank, with the water in sight)
    o = t.js("""(() => { const [x, y] = %s; let at = null; for (let r = 20; r < 420 && !at; r += 10) for (let a = 0; a < 24 && !at; a++) { const X = x + cos(a * .2618) * r, Y = y + sin(a * .2618) * r; if (hKindAt(X, Y) !== HK.water && hFree(X, Y, 6, 0) === 0) at = [X, Y]; } if (!at) return null; go(at[0], at[1]);
      // (how many rings of the water's own, how many a fish made, how many of either on dry land, the most of its own at once, how many fish were heard going in, how many went in within earshot, 280 px, and how many leapt)
      const run = (set, n) => { LIFE().r.length = 0; LIFE().fi = []; let made = 0, fish = 0, dry = 0, most = 0, near = 0, leaps = 0; const seen = new Set(), up = new Map(), u = HU.cmd; heard.length = 0;
        for (let i = 0; i < n; i++) { set(); tick(); let own = 0; for (const m of LIFE().r) { if (!m.fish) own++; if (!seen.has(m)) { seen.add(m); if (m.fish) fish++; else made++; if (hDepthAt(m.x, m.y) <= 0) dry++; } } most = Math.max(most, own);
          for (const m of LIFE().fi) { if (m.j && !m.j.b) up.set(m, 1); else if (!m.j && up.has(m)) { up.delete(m); leaps++; if (hypot(m.x - u.x, m.y - u.y) < 280) near++; } } }
        return [made, fish, dry, most, heard.filter(s => /^splash/.test(s)).length, near, leaps]; };
      const f = () => run(() => { G.clock = .3; }, 3000); let fair = f(), n = 3000; for (let k = 0; k < 4 && !fair[5]; k++) { const g = f(); n += 3000; fair = fair.map((v, i) => i === 3 ? Math.max(v, g[i]) : v + g[i]); }   // (and on, until one has gone in near enough)
      const rain = run(() => { G.clock = .3; HWX.k = 'rain'; HWX.nk = ''; HWX.amt = 1; HWX.t = 0; }, 600); HWX.k = 'clear'; HWX.nk = ''; HWX.amt = 0; HWX.rain = 0; return [fair, rain, n]; })()""" % json.dumps(p))
    t.check('on still water a ring opens now and then, never on dry land', bool(o) and o[0][0] >= 5 and o[0][2] == 0 and o[0][3] <= 4, o)
    t.check('now and then a fish leaps, and you hear it go in if it is not far off', bool(o) and o[0][6] >= 1 and o[0][1] >= o[0][6] and o[0][4] == o[0][5] >= 1, o)
    t.check('in the rain the water is full of small rings', bool(o) and o[1][0] / 600 > 4 * o[0][0] / o[2] and o[1][2] == 0, o)

if 'flies' in want:
    t.js("(() => { const p = place(HK.grass, 260, %s); go(p[0], p[1]); })()" % warm)
    o = t.js("""(() => { const run = (c, n) => { let most = 0, dry = 0; for (let i = 0; i < n; i++) { G.clock = c; tick(); most = Math.max(most, LIFE().f.length); } return most; }; LIFE().f.length = 0; const day = run(.3, 2400), late = LIFE().f.length; run(.82, 200); const dark = LIFE().f.length, night = run(.82, 900); return [day, late, dark, night]; })()""")
    t.check('a butterfly or two over the grass on a fair day', 0 < o[0] <= B['flies'] <= 3, o)
    t.check('and none after dark', o[0] > 0 and o[2] == 0 and o[3] == 0, o)

if 'feet' in want:
    # walked for a second over each kind of ground, and what is heard
    o = t.js("""(() => { const out = {}, K = { grass: HK.grass, road: HK.road, wood: HK.wood, marsh: HK.marsh }, feet = () => heard.filter(s => /^foot/.test(s));
      const walk = (x, y, n, k) => { go(x, y); heard.length = 0; for (let i = 0; i < n; i++) { keys[k || 'KeyD'] = true; tick(); } keys[k || 'KeyD'] = false; return feet(); };
      // (the way in which that ground goes on for longest, and a place where it goes on for the whole second: a road may run north, or slantwise)
      const way = (x, y, k) => { let best = ['KeyD', -1]; for (const [key, dx, dy] of [['KeyD', 1, 0], ['KeyA', -1, 0], ['KeyS', 0, 1], ['KeyW', 0, -1]]) { let n = 0; while (n < 90 && hKindAt(x + dx * (n + 8), y + dy * (n + 8)) === k) n += 8; if (n > best[1]) best = [key, n]; } return best; };
      for (const n in K) { const warm = (x, y) => hColdAt(x, y) < .1, p = place(K[n], 70, (x, y) => warm(x, y) && way(x, y, K[n])[1] > 80) || place(K[n], 70, warm); if (!p) { out[n] = null; continue; } out[n] = walk(p[0], p[1], 60, way(p[0], p[1], K[n])[0]); }
      const s = place(HK.grass, 90, (x, y) => hColdAt(x, y) > .9); out.snow = s ? walk(s[0], s[1], 60) : null;
      HS.fire = 6; out.street = walk(hMid() + 60, 186, 60); go(hMid() + 60, 186); heard.length = 0; for (let i = 0; i < 120; i++) tick(); out.still = feet(); return out; })()""")
    kinds = {k: sorted(set(v)) for k, v in o.items() if v is not None}
    print('   ', kinds, {k: len(v) for k, v in o.items() if v is not None}, flush=True)
    t.check('your own footfalls are heard, one for each stride: about six in a second\'s walk', all(4 <= len(o[k] or []) <= 9 for k in ('grass', 'road')), {k: len(v) for k, v in o.items() if v is not None})
    # (the one heard most on it: a footpath may cross the meadow, and a road may bend within a second's walk)
    most = lambda v: max(dict.fromkeys(v), key=v.count) if v else ''
    names = [most(o.get(k)) for k in ('grass', 'road', 'wood', 'marsh', 'snow', 'street')]
    t.check('grass, an earth road, leaves, wet ground, snow and paving each have a sound of their own', all(names) and len(set(names)) == 6, names)
    t.check('standing still, nothing', o['still'] == [] and bool(o['grass']), o['still'])
    # (with nothing in the way for as far as a run goes in that time; and for the swim, water deep enough to swim in,
    # and still deep where a second's swim takes them)
    o = t.js("""(() => { const clear = (x, y) => { for (let d = 0; d < 330; d += 8) if (hFree(x + d, y, 6, 0) || hKindAt(x + d, y) === HK.water) return false; return true; }, warm = (x, y) => hColdAt(x, y) < .1, p = place(HK.grass, 200, (x, y) => warm(x, y) && clear(x, y)) || place(HK.grass, 200, warm), feet = () => heard.filter(s => /^foot/.test(s)).length; go(p[0], p[1]); heard.length = 0; for (let i = 0; i < 120; i++) { keys.KeyD = true; HU.cmd.stam = 100; tick(); } const walk = feet(), d0 = HU.cmd.x - p[0];
      go(p[0], p[1]); heard.length = 0; for (let i = 0; i < 120; i++) { keys.KeyD = keys.ShiftLeft = true; HU.cmd.stam = 100; tick(); } const run = feet(); keys.KeyD = keys.ShiftLeft = false; go(p[0], p[1]); for (let i = 0; i < 10; i++) tick(); heard.length = 0; HU.cmd.stam = 100; pressed.Space = true; keys.KeyD = true; tick(); pressed.Space = false; let roll = 0; while (HU.cmd.st === 'roll') { tick(); roll++; } keys.KeyD = false; const r = feet();
      const w = place(HK.water, 60, (x, y) => hColdAt(x, y) < .1 && hDepthAt(x, y) > 10 && hDepthAt(x - 40, y) > 8) || place(HK.water, 60, (x, y) => hColdAt(x, y) < .1); go(w[0], w[1]); for (let i = 0; i < 4; i++) tick(); heard.length = 0; for (let i = 0; i < 40; i++) { keys.KeyA = true; tick(); } keys.KeyA = false; const wet = feet(), swam = HSWIM.in; go(hMid(), 220); for (let i = 0; i < 5; i++) tick(); return [walk, run, roll, r, wet, swam]; })()""")
    t.check('quicker at a run; none in a roll and none swimming', o[1] > o[0] > 0 and o[2] > 8 and o[3] == 0 and o[4] == 0 and o[5], o)

if 'yard' in want:
    # (far down the road is a dry place there: whoever stands still in a lake drowns, and wakes at home, beside the hens)
    DAWN = """([near, hens, raid]) => { const h = HANIM.list.find(a => a.k === 'hen'), S = HS; if (!h) return null; const list = HANIM.list; if (!hens) HANIM.list = list.filter(a => a.k !== 'hen'); let far = hMid() + 2600; while (hFree(far, 184, 6, 0) || hKindAt(far, 184) === HK.water) far += 16; go(near ? h.home && hLotAt(h.home)[0] + 40 : far, near ? 250 : 184); HANIM.key = hAnimKey();
      G.clock = BALANCE_CONFIG.calendar.dawn - .004; for (let i = 0; i < 3; i++) tick(); heard.length = 0; const d0 = S.day; if (raid) { const R = hRaidStart('raid', 0, 6); for (const g of R.groups) g.wait = 1e6; R.st = 'on'; R.seen = 1; } let n = 0; while (S.day === d0 && n < 900) { tick(); n++; } for (let i = 0; i < 700; i++) { tick(); if (!hens) HANIM.list = HANIM.list.filter(a => a.k !== 'hen'); } HS.raid = null; HANIM.list = list; HANIM.key = ''; G.clock = .3; for (let i = 0; i < 40; i++) tick(); return [S.day - d0, heard.filter(s => s === 'cock').length]; }"""
    a = t.pg.evaluate(DAWN, [True, True, False])
    b = t.pg.evaluate(DAWN, [True, False, False])
    c = t.pg.evaluate(DAWN, [False, True, False])
    t.check('at dawn a cock crows in a town that keeps hens, once or twice', bool(a) and a[0] >= 1 and 1 <= a[1] <= 2, [a, b, c])
    t.check('not in a town with none, and not for someone far down the road', bool(a) and a[1] > 0 and b[1] == 0 and c[1] == 0, [a, b, c])
    # run through the hens' yard
    o = t.js("""(() => { G.clock = .3; const H = HANIM.list.filter(a => a.k === 'hen'); if (!H.length) return null; const b = H[0].box, y = (b[1] + b[3]) / 2, x0 = b[0] - 40; H.forEach((h, i) => { h.x = h.px = h.tx = (b[0] + b[2]) / 2 - 8 + i * 8; h.y = h.py = h.ty = y; h.t = 0; h.wait = 1e6; });
      go(x0, y); for (let i = 0; i < 30; i++) { keys.KeyD = true; tick(); if (HU.cmd.x > b[0] - 20) break; } const slow = H.some(h => Math.hypot(h.x - h.px, h.y - h.py) > .5); keys.KeyD = false; go(x0, y); heard.length = 0; const at = H.map(h => [h.x, h.y]); let fast = 0;
      for (let i = 0; i < 70; i++) { keys.KeyD = keys.ShiftLeft = true; HU.cmd.stam = 100; tick(); for (const h of H) fast = Math.max(fast, Math.hypot(h.x - h.px, h.y - h.py)); } keys.KeyD = keys.ShiftLeft = false; const moved = H.map((h, i) => Math.round(Math.hypot(h.x - at[i][0], h.y - at[i][1]))), cl = heard.includes('cluck');
      go(hMid(), 184); for (let i = 0; i < 1500; i++) tick(); const home = H.every(h => h.x >= b[0] - 3 && h.x <= b[2] + 3 && h.y >= b[1] - 3 && h.y <= b[3] + 3); return [slow, moved, r2(fast), cl, home]; })()""")
    t.check('run through the hens and they scatter, clucking (walk by, and they do not mind)', bool(o) and not o[0] and max(o[1]) >= 14 and o[2] > .9 and o[3], o)
    t.check('...and are back in their yard after', bool(o) and max(o[1]) >= 14 and o[4], o)

if 'hands' in want:
    o = t.js("""(() => { const p = place(HK.grass, 100, %s); go(p[0], p[1]); for (let i = 0; i < 20; i++) tick(); heard.length = 0; mouse.r = true; for (let i = 0; i < 90; i++) tick(); const up = HU.cmd.guard, n = heard.filter(s => s === 'guard').length; mouse.r = false; for (let i = 0; i < 20; i++) tick(); const down = heard.filter(s => s === 'guard').length; mouse.r = true; for (let i = 0; i < 30; i++) tick(); mouse.r = false; tick(); return [up, n, down, heard.filter(s => s === 'guard').length]; })()""" % warm)
    t.check('the guard going up is heard, once each time', o == [1, 1, 1, 2], o)
    o = t.js("""(() => { go(hMid() + 30, 200); HS.stock.food = 100; HS.stock.wood = 100; HS.gear.salve = 0; HU.fx.length = 0; heard.length = 0; hMakeSalve(); const n = HS.gear.salve, h = heard.slice(); let steam = 0; for (let i = 0; i < 60; i++) { tick(); steam = Math.max(steam, HU.fx.filter(f => f.k === 'steam' && Math.abs(f.x - hMid()) < 30).length); } render(1); return [n, h, steam]; })()""")
    t.check('a salve made at the hearth boils there: it bubbles, and steam goes up from the fire', o[0] == 1 and 'boil' in o[1] and o[2] >= 3, o)

if 'quiet' in want:
    names = t.js("Object.keys(SFX).filter(k => /^foot|^flutter$|^caw$|^cock$|^cluck$|^guard$|^boil$|^plip$/.test(k))")
    # (each played five times and its middle one taken: they are made of noise, and no two are quite as loud)
    r = t.js("(%s)([%s])" % (SOUND, ', '.join("['%s %d', () => SFX['%s']()]" % (k, n, k) for k in names for n in range(5)))) if names else {}
    # (against a bird's song, .011, and a knock on wood, about .1: tests/hearth/natural.py)
    LOUD = {'flutter': .02, 'caw': .04, 'cock': .03, 'cluck': .02, 'guard': .02, 'boil': .02, 'plip': .015}
    peaks = {k: sorted(r['%s %d' % (k, n)]['peak'] for n in range(5))[2] for k in names}
    print('   ', peaks, flush=True)
    t.check('every one of them can be heard, and is a soft sound (a footfall softer than a bird)', len(names) >= 13 and all(.003 < p <= LOUD.get(k, .011) for k, p in peaks.items()), peaks)
t.done()
