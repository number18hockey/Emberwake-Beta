# More of the wild (game/16-hearth/68-wildlife.js; the beasts' rig: 13-figures.js; what they are: 17-sites.js; the
# hens: 56-livestock.js; a field's picture: 2-art.js; its numbers in game/00-balance/1-balance.js, wildlife).
# Checked here, a part at a time (each named on the command line runs alone; none named, all of them):
#   kinds    which beast comes goes by the land: moose and white foxes and hares in the snow, squirrels in a wood, goats
#            on the crags and the moors, otters in the fens, badgers by night; in the open vale by day, the old four
#   looks    every new beast has its pictures, standing, going and lying, each its own; a moose stands over a stag and
#            a squirrel under a hare; a fox with a hen in its mouth is not a fox without, and the hen is the colour it was
#   game     they are game: each runs from whoever comes near, and can be brought down; a squirrel that has got clear
#            is up the nearest tree and gone, with a rustle
#   meat     a beast brought down with a warden by lies there with its meat on it: nothing is had of it until E is held
#            at it, and then more of a big beast than of a small one, into the pack and the rest to the store; a kill
#            nobody is near goes straight to the store as it did; meat left too long is lost, and the beast gone
#   fox      a fox comes for a field that nobody is at, when someone is at home and nothing is wrong, oftener by night:
#            from a way off, through the crop (which lies flat for a while, and a little food is lost), to a hen, and
#            off with it in its mouth the way it came; the hen is missed, and back in time; it runs the moment anyone
#            is near; brought down, it leaves its meat and the hen's
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town
from where import shot
from sky import QUIET, TOOLS
PARTS = ['kinds', 'looks', 'game', 'meat', 'fox']
want = [a for a in sys.argv[1:] if a in PARTS] or PARTS

t = Town()
t.step(30); t.grow()
t.js(QUIET); t.js(TOOLS)   # (a quiet town on a fair morning; go, OPEN, heard: helpers/sky.py tells what each is)
# GAME(kind, dx, dy): one of the game, set down that far from the warden, standing still (it has no mind of its own)
# HOLD(n): E pressed, and held for n ticks
# PIC(look, frame): a beast's picture as text, to tell one from another; DOTS(look, frame): how much is drawn, and its
#           height: [dots, top to bottom]
t.js("""(() => {
  window.GAME = (kind, dx, dy, o) => { const u = HU.cmd, q = hBeastUnit(kind, u.x + dx, u.y + dy, 1, Object.assign({ calm: 1, brain: () => {}, onDie: hWildDie, name: HGAME_NAME[kind] || 'a ' + kind }, o)); q.px = q.x; q.py = q.y; return q; };
  window.HOLD = n => { hNearScan(); keys.KeyE = true; pressed.KeyE = true; tick(); pressed.KeyE = false; for (let i = 0; i < n; i++) tick(); keys.KeyE = false; tick(); render(1); return 1; };
  window.PIC = (L, f) => hFigure(L, f, 0).cv.toDataURL();
  window.DOTS = (L, f) => { const s = hFigure(L, f, 0), d = s.cv.getContext('2d').getImageData(0, 0, s.cv.width, s.cv.height).data; let n = 0, y0 = 999, y1 = -1; for (let y = 0; y < s.cv.height; y++) for (let x = 0; x < s.cv.width; x++) if (d[(y * s.cv.width + x) * 4 + 3] > 100) { n++; y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return [n, y1 - y0 + 1]; };
  return 1; })()""")
NEW = ['moose', 'moosec', 'sfox', 'share', 'squirrel', 'goat', 'otter', 'badger']
# (the fox's own chance of coming, which the helpers take away from every test, is put back for this one)
t.js("if (window.__foxChance !== undefined) BALANCE_CONFIG.wildlife.fox.chance = window.__foxChance; 0")
K = t.js("BALANCE_CONFIG.wildlife")
at = t.js("OPEN()")
print('    open ground:', at, flush=True)
t.check('(there is open ground out of the town)', bool(at), at)
if not at:
    t.done()

# ---------------------------------------------------------------- kinds
if 'kinds' in want:
    # (a thousand throws of the die for each of the old four, in each land: how many of each beast come of it. The ground
    # underfoot is open grass; 'on wood' is the same asked on a tile of wood)
    o = t.js("""(() => { const [x, y] = OPEN(), C = HC, out = {}; let w = -1; for (let i = 0; i < C.k.length && w < 0; i++) if (C.k[i] === HK.wood) w = i; const wp = w < 0 ? null : hBolePoint(w);
      const lands = { vale: ['vale', 0, 1], wood: ['wood', 0, 1], crag: ['crag', 0, 1], moor: ['moor', 0, 1], fen: ['fen', 0, 1], ash: ['ash', 0, 1], cold: ['vale', 1, 1], coldwood: ['wood', 1, 1], night: ['vale', 0, 0], woodnight: ['wood', 0, 0], fennight: ['fen', 0, 0] };
      for (const n in lands) { const [b, cold, day] = lands[n], m = {}; for (const k of ['stag', 'doe', 'hare', 'fox']) { m[k] = {}; for (let i = 0; i < 1000; i++) { const q = hGameKind(k, x, y, b, !!cold, !!day, (i + .5) / 1000); m[k][q] = (m[k][q] | 0) + 1; } } out[n] = m; }
      if (wp) { const m = {}; for (const k of ['hare', 'fox']) { m[k] = {}; for (let i = 0; i < 1000; i++) { const q = hGameKind(k, wp[0], wp[1], 'vale', false, i < 500, (i + .5) / 1000); m[k][q] = (m[k][q] | 0) + 1; } } out.onwood = m; }
      out.same = [...new Set(Array.from({ length: 300 }, (_, i) => ['stag', 'doe'].map(k => hGameKind(k, x, y, 'vale', true, true, (i + .5) / 300)).join()))].sort();
      return out; })()""")
    only = lambda m, k: m[k] == {k: 1000}
    near = lambda m, k, q, n: abs(m[k].get(q, 0) - n) <= 30 and m[k].get(q, 0) + m[k].get(k, 0) == 1000
    t.check('in the open vale by day: deer, hares and foxes, as it was', all(only(o['vale'], k) for k in ('stag', 'doe', 'hare', 'fox')) and all(only(o['ash'], k) for k in ('stag', 'doe', 'hare', 'fox')), o['vale'])
    t.check('in the snow: a moose for most stags and its cows for most does, and every fox and hare white', near(o['cold'], 'stag', 'moose', 700) and near(o['cold'], 'doe', 'moosec', 700) and o['cold']['fox'] == {'sfox': 1000} and o['cold']['hare'] == {'share': 1000} and o['coldwood']['hare'] == {'share': 1000}, o['cold'])
    t.check('...and the moose and its cows come together, or the stag and its does', o['same'] == ['moose,moosec', 'stag,doe'], o['same'])
    t.check('in a wood: squirrels for most hares, the rest as it was', near(o['wood'], 'hare', 'squirrel', 700) and all(only(o['wood'], k) for k in ('stag', 'doe', 'fox')) and ('onwood' not in o or o['onwood']['hare'] == {'squirrel': 1000}), [o['wood'], o.get('onwood')])
    t.check('on the crags most deer are goats, on the moors some', near(o['crag'], 'stag', 'goat', 750) and near(o['crag'], 'doe', 'goat', 750) and near(o['moor'], 'stag', 'goat', 400) and near(o['moor'], 'doe', 'goat', 400) and only(o['crag'], 'hare') and only(o['moor'], 'fox'), [o['crag'], o['moor']])
    t.check('in the fens: otters for most hares and foxes', near(o['fen'], 'hare', 'otter', 600) and near(o['fen'], 'fox', 'otter', 600) and only(o['fen'], 'stag'), o['fen'])
    t.check('by night half the foxes of vale and wood are badgers, and no fen\'s', near(o['night'], 'fox', 'badger', 500) and near(o['woodnight'], 'fox', 'badger', 500) and only(o['night'], 'hare') and 'badger' not in o['fennight']['fox'], [o['night'], o['woodnight'], o['fennight']])
    # the wild itself, for a while, where this country is coldest and where it is most wooded: only what belongs there.
    # (Each is judged by the ground it stands on when it is first seen, and the ground a few steps about it: game comes up
    # 400 to 530 from the warden, and in a country of any seed that may be past the edge of the snow or of the wood. LAND:
    # the kinds that belong to the ground at and about a place, by day)
    o = t.js("""(() => { const C = HC, m = hMid(), out = []; let cold = null, wood = null, cb = .5, wb = 0;
      const LAND = (x, y) => { const s = new Set(); for (let a = 0; a < 17; a++) { const d = a ? (a & 1 ? 45 : 90) : 0, X = x + Math.cos(a * .3927) * d, Y = y + Math.sin(a * .3927) * d, R = hRegAt(X, Y), b = R ? R.bio : '';
        if (hColdAt(X, Y) > .5) { for (const k of ['moose', 'moosec', 'stag', 'doe', 'sfox', 'share']) s.add(k); } else { for (const k of ['stag', 'doe', 'hare', 'fox']) s.add(k); if (b === 'wood' || hKindAt(X, Y) === HK.wood) s.add('squirrel'); if (b === 'crag' || b === 'moor') s.add('goat'); if (b === 'fen') s.add('otter'); } } return s; };
      for (let y = C.y0 + 700; y < C.y0 + C.H - 700; y += 160) for (let x = C.x0 + 700; x < C.x0 + C.W - 700; x += 160) { if (Math.hypot(x - m, y - 184) < 1300 || hFree(x, y, 6, 0) || hDepthAt(x, y) > 0) continue; const k = hColdAt(x, y), R = hRegAt(x, y);
        if (k > cb) { cb = k; cold = [x, y]; } if (k < .1 && R.bio === 'wood' && !R.home) { let n = 0; for (let a = 0; a < 12; a++) if (hKindAt(x + Math.cos(a) * 460, y + Math.sin(a) * 460) === HK.wood) n++; if (n > wb) { wb = n; wood = [x, y]; } } }
      for (const [name, p] of [['cold', cold], ['wood', wood]]) { if (!p) { out.push([name, null]); continue; } go(p[0], p[1]); HSITE.amb.forEach(u => u.gone = true); HSITE.amb.length = 0; HSITE.ambT = 0; G.clock = .3; updateSun(); const seen = {};
        for (let i = 0; i < 5400; i++) { tick(); hAmbTick(); if (i % 30 === 0) { G.clock = .3; updateSun(); for (const u of HSITE.amb) if (u.prey && !u.__seen) { u.__seen = 1; seen[u.kind + '|' + u.name + '|' + (u.look ? u.look.beast : '') + '|' + (LAND(u.x, u.y).has(u.kind) ? 1 : 0)] = 1; } } }
        out.push([name, Object.keys(seen)]); HSITE.ambT = 1e15; HSITE.amb.forEach(u => u.gone = true); HSITE.amb.length = 0; for (const u of HU.list) if (u.team !== 0) u.gone = true; }
      return out; })()""")
    print('    out in the country:', o, flush=True)
    NAME = {'moose': 'a moose', 'moosec': 'a moose', 'sfox': 'a snow fox', 'share': 'a snow hare', 'squirrel': 'a squirrel', 'goat': 'a wild goat', 'otter': 'an otter', 'badger': 'a badger', 'stag': 'a stag', 'doe': 'a doe', 'hare': 'a hare', 'fox': 'a fox'}
    for name, seen in o:
        if seen is None:
            print('    (this country has no such land as %s: what comes there is not looked at)' % name, flush=True)
            continue
        rows = [s.split('|') for s in seen]
        t.check('what comes of itself about the %s is what belongs to the ground it stands on, each under its own name and in its own shape' % name, all(r[3] == '1' and r[1] == NAME[r[0]] and r[2] == r[0] for r in rows), rows)

# ---------------------------------------------------------------- looks
if 'looks' in want:
    o = t.js("""(() => { const kinds = %s, old = { moose: 'stag', moosec: 'doe', sfox: 'fox', share: 'hare', squirrel: 'hare', goat: 'doe', otter: 'fox', badger: 'fox' }, r = { each: {}, differs: {}, size: {} }; const all = new Set();
      for (const k of kinds) { const L = hLookBeast(k), P = ['i', 'w', 'd'].map(f => PIC(L, f)), D = ['i', 'w', 'd'].map(f => DOTS(L, f)[0]); r.each[k] = [new Set(P).size, Math.min(...D), !!HBST[k] && HBST[k].prey === 1 && HBST[k].food > 0]; P.forEach(p => all.add(p)); r.differs[k] = PIC(L, 'i') !== PIC(hLookBeast(old[k]), 'i'); }
      r.all = all.size; for (const k of ['moose', 'stag', 'squirrel', 'hare', 'moosec', 'doe']) r.size[k] = DOTS(hLookBeast(k), 'i');
      const fox = PIC(hLookBeast('fox'), 'i'), a = PIC(hLookBeast('foxhen', { tint: '#f4efe6' }), 'i'), b = PIC(hLookBeast('foxhen', { tint: '#8a5a34' }), 'i'), c = PIC(hLookBeast('sfoxhen', { tint: '#f4efe6' }), 'i');
      r.hen = [a !== fox, a !== b, c !== a, DOTS(hLookBeast('foxhen', { tint: '#8a5a34' }), 'i')[0] > DOTS(hLookBeast('fox'), 'i')[0], PIC(hLookBeast('foxhen', { tint: '#8a5a34' }), 'd') !== PIC(hLookBeast('fox'), 'd')];
      r.antler = [DOTS(hLookBeast('moose'), 'i')[0] > DOTS(hLookBeast('moosec'), 'i')[0]];
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#4f7f3a'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.fillStyle = '#dfe8ee'; ctx.fillRect(0, 380, cv.width, 340); ctx.imageSmoothingEnabled = false; ctx.setTransform(3, 0, 0, 3, 0, 0);
      const show = ['stag', 'moose', 'moosec', 'goat', 'doe', 'fox', 'sfox', 'foxhen', 'sfoxhen', 'hare', 'share', 'squirrel', 'otter', 'badger', 'boar'];
      for (const [y0, tint] of [[52, '#f4efe6'], [178, '#8a5a34']]) { let x = 22; for (const k of show) { const L = hLookBeast(k, { tint }); let y = y0; for (const f of ['i', 'w', 'd']) { const s = hFigure(L, f, f === 'w' ? 1 : 0); ctx.drawImage(s.cv, x - s.ox, y - s.oy); y += 30; } x += 27; } }
      ctx.setTransform(1, 0, 0, 1, 0, 0); return r; })()""" % json.dumps(NEW))
    t.pg.screenshot(path=shot('wildlife_sheet.png'))
    t.check('every new beast has its pictures: standing, going and lying, each its own; and is game with meat on it', all(v[0] == 3 and v[1] > 12 and v[2] for v in o['each'].values()) and o['all'] == 3 * len(NEW), [o['each'], o['all']])
    t.check('none is the beast it comes in place of', all(o['differs'].values()), o['differs'])
    s = o['size']
    t.check('a moose stands over a stag, its cow over a doe, and a squirrel under a hare', s['moose'][1] > s['stag'][1] and s['moose'][0] > s['stag'][0] * 1.3 and s['moosec'][0] > s['doe'][0] * 1.2 and s['squirrel'][0] < s['hare'][0], s)
    t.check('a fox with a hen in its mouth is not a fox without; the hen is the colour it was; a dead fox keeps it', all(o['hen']), o['hen'])
    t.check('the bull has the antlers', o['antler'][0], o['antler'])

# ---------------------------------------------------------------- game
if 'game' in want:
    o = t.js("""(() => { const [x, y] = OPEN(), r = { run: {}, fall: {} }; go(x, y); for (let i = 0; i < 5; i++) tick();
      for (const k of %s) { const u = GAME(k, 44, 0, { brain: hPreyBrain }); let far = 0; for (let i = 0; i < 90; i++) { tick(); far = Math.max(far, Math.hypot(u.x - HU.cmd.x, u.y - HU.cmd.y)); } r.run[k] = [Math.round(far), u.name, u.prey, u.team]; const hp = u.hp; hFell(u, HU.cmd); r.fall[k] = [u.dead === true, hp > 0]; u.gone = true; go(x, y); }
      return r; })()""" % json.dumps(NEW))
    NAME = {'moose': 'a moose', 'moosec': 'a moose', 'sfox': 'a snow fox', 'share': 'a snow hare', 'squirrel': 'a squirrel', 'goat': 'a wild goat', 'otter': 'an otter', 'badger': 'a badger'}
    t.check('each runs from a warden who comes near, under its own name', all(v[0] > 90 and v[1] == NAME[k] and v[2] == 1 for k, v in o['run'].items()), o['run'])
    t.check('...and can be brought down', all(v == [True, True] for v in o['fall'].values()), o['fall'])
    # a squirrel by a tree: the warden comes at it from the far side, it runs, and where it passes a trunk it is gone.
    # (It goes up a trunk where its run ends by one. Which way it bolts is its own, a third of a turn to either side of
    # straight away, so in some countries the run ends on open ground and it sits there, as it should: then it is set by
    # the trunk as its run ends, the warden well off but in earshot, and that is the one looked at. staged: 1 says so)
    o = t.js("""(() => { const C = HC, m = hMid(); let T = null, bd = 1e9;
      for (let cy = 0; cy < (C.H >> 8); cy++) for (let cx = 0; cx < (C.W >> 8); cx++) for (const q of hThings(cx, cy)) { if (!hBoleIs(q[2], q[3]) || hBoleTileAt(q[1], q[0]) < 0) continue; const d = Math.hypot(q[1] - m, q[0] - 184); if (d >= bd || d < 340 || hInTown(q[1] - m, q[0]) || hColdAt(q[1], q[0]) > .1 || !hInCountry(q[1], q[0], 200) || hFree(q[1] - 112, q[0], 6, 0) || C.sites.some(s => Math.hypot(s.x - q[1], s.y - q[0]) < s.r + 200)) continue; let clear = true; for (let dx = -64; dx <= -8 && clear; dx += 4) if (hFree(q[1] + dx, q[0], 3, 1)) clear = false; if (clear) { T = q; bd = d; } }
      if (!T) return null; go(T[1] - 112, T[0]); for (let i = 0; i < 5; i++) tick(); heard.length = 0;
      const u = hBeastUnit('squirrel', T[1] - 60, T[0], 1, { calm: 1, brain: HGAME_BRAIN.squirrel, onDie: hWildDie, name: 'a squirrel' }); let n = 0, at = null, staged = 0; while (n < 400 && !u.gone) { tick(); n++; }
      if (!u.gone) { staged = 1; const o0 = hTileOf(T[1], T[0]); let p = [T[1], T[0]]; for (const [dx, dy] of [[-4, 2], [4, 2], [-5, 0], [5, 0], [0, 4], [-3, -3], [3, -3], [0, -4]]) if (hTileOf(T[1] + dx, T[0] + dy) === o0 && !hFree(T[1] + dx, T[0] + dy, 2, 1)) { p = [T[1] + dx, T[0] + dy]; break; }
        go(T[1] - 150, T[0]); heard.length = 0; u.x = u.px = p[0]; u.y = u.py = p[1]; u.run = [p[0], p[1]]; u.runT = HU.t + 14; u.go = null; for (let i = 0; i < 14 && !u.gone; i++) { tick(); n++; } }
      at = [Math.round(u.x - T[1]), Math.round(u.y - T[0])];
      const far = GAME('squirrel', 400, 0, { brain: HGAME_BRAIN.squirrel }); for (let i = 0; i < 200; i++) tick(); const stays = !far.gone; far.gone = true;
      return { n, staged, gone: u.gone === true, at, snd: heard.includes('leaves'), stays, brain: HGAME_BRAIN.squirrel === hSquirrelBrain }; })()""")
    if o is None:
        print('    (no tree with clear ground before it: the squirrel is not looked at)', flush=True)
    else:
        t.check('a squirrel that has run clear is up a tree and gone, with a rustle; one nobody troubles stays', o['gone'] and o['snd'] and o['stays'] and o['n'] > 10, o)

# ---------------------------------------------------------------- meat
if 'meat' in want:
    M = K['meat']
    o = t.js("""(() => { const [x, y] = OPEN(), u = HU.cmd, r = {}; go(x, y); for (let i = 0; i < 5; i++) tick(); HS.pack.food = 0; const f0 = HS.stock.food; heard.length = 0;
      const A = GAME('moose', 60, 0), B = GAME('hare', -60, 0), C = GAME('boar', 0, 50, { calm: 1 }), D = GAME('doe', 60, 50); for (const q of [A, B, C, D]) hFell(q, u);
      r.left = [A, B, C, D].map(q => q.meat); r.dead = [A, B, C, D].every(q => q.dead); r.got0 = [HS.pack.food, HS.stock.food - f0];
      for (let i = 0; i < 25; i++) tick(); r.carc = HGAME.carc.length; hNearScan(); r.away = HWD.near ? HWD.near.label : null;
      go(A.x - 10, A.y + 2); for (let i = 0; i < 3; i++) tick(); hNearScan(); r.near = HWD.near ? [HWD.near.label, HWD.near.hold, HWD.near.ref === 'carc' + A.id] : null; render(1); window.M4 = [A, B, C, D]; return r; })()""")
    t.shot('wildlife_meat.png')
    t.check('a beast brought down with a warden by lies there with its meat on it, and nothing is had of it yet', o['dead'] and all(v > 0 for v in o['left']) and o['got0'] == [0, 0] and o['carc'] == 4, o)
    t.check('the bigger the beast the more: a moose over a boar over a doe over a hare', o['left'][0] > o['left'][2] > o['left'][3] > o['left'][1] >= 1, o['left'])
    # (from further off the meat is not offered: something else may be, a rock to break or a bush to pick, in a country where one stands by)
    t.check('E is offered at it, standing by it, and not from further off', o['away'] != 'take the meat' and o['near'] == ['take the meat', M['hold'], True], [o['away'], o['near']])
    o2 = t.js("""(() => { const [A, B, C, D] = window.M4, r = {}, f0 = HS.stock.food; heard.length = 0; HOLD(%d); r.took = [A.meat, HS.pack.food, HS.stock.food - f0, heard.includes('pickup')]; hNearScan(); r.after = HWD.near ? HWD.near.label : null;
      for (let i = 0; i < 400; i++) tick(); r.lies = [A.deadT >= 1300, B.deadT <= 300 && !B.gone && B.meat > 0, C.meat > 0 && !C.gone];
      B.meatT = HU.t - 1; for (let i = 0; i < 45; i++) tick(); r.lost = [B.meat, B.deadT >= 1300, HGAME.carc.length];
      HS.pack.food = 0; HS.pack.food = hPackCap() - HRES.reduce((n, k) => n + (HS.pack[k] | 0), 0) - 2; const p0 = HS.pack.food, s0 = HS.stock.food; go(C.x - 10, C.y + 2); for (let i = 0; i < 3; i++) tick(); const cm = C.meat; HOLD(%d); r.full = [cm, HS.pack.food - p0, HS.stock.food - s0, C.meat];
      const far = GAME('doe', 900, 0), s1 = HS.stock.food, p1 = HS.pack.food; hFell(far, HU.list.find(q => q.team === 0 && q !== HU.cmd && !q.dead) || HU.cmd); r.far = [far.meat === undefined, HS.stock.food - s1, HS.pack.food - p1];
      const E = GAME('stag', 70, -40), s2 = HS.stock.food; hFell(E, C); r.foe = [E.meat === undefined, HS.stock.food - s2];
      return r; })()""" % (M['hold'] + 6, M['hold'] + 6))
    t.check('held, the meat is in the pack, with the sound of it; there is nothing more to take, and the beast goes', o2['took'][0] == 0 and o2['took'][1] == o['left'][0] and o2['took'][2] == 0 and o2['took'][3] and o2['after'] != 'take the meat' and o2['lies'][0], [o2['took'], o2['after'], o2['lies']])
    t.check('what is not taken lies there meanwhile', o2['lies'][1] and o2['lies'][2], o2['lies'])
    t.check('...but not for ever: left too long the meat is lost, and the beast gone', o2['lost'][0] == 0 and o2['lost'][1], o2['lost'])
    t.check('what the pack has no room for goes to the store', o2['full'][1] == 2 and o2['full'][2] == o2['full'][0] - 2 and o2['full'][3] == 0, o2['full'])
    t.check('a kill nobody is near goes straight to the store, as it did; one a beast makes is nobody\'s', o2['far'][0] and o2['far'][1] > 0 and o2['far'][2] == 0 and o2['foe'] == [True, 0], [o2['far'], o2['foe']])

    # (a dire wolf is none of the wild's own beasts, 30-bestiary.js: what it leaves is food too, and lies there with it as any other kill's does)
    o3 = t.js("""(() => { const [x, y] = OPEN(), u = HU.cmd, r = {}; go(x, y); for (let i = 0; i < 5; i++) tick(); for (const q of HRES) HS.pack[q] = 0; const s0 = HS.stock.food, d = hCre('dire', x + 40, y, { calm: 1 }); d.brain = null; hFell(d, u); r.lies = [!!d.dead, d.meat, HS.stock.food - s0, HS.pack.food];
      for (let i = 0; i < 12; i++) tick(); go(d.x - 10, d.y + 2); for (let i = 0; i < 3; i++) tick(); hNearScan(); r.near = HWD.near ? HWD.near.label : null; HOLD(%d); r.took = [d.meat, HS.pack.food]; HS.pack.food = 0; return r; })()""" % (M['hold'] + 6))
    t.check('a dire wolf brought down lies there with its meat on it too, to be taken with E', o3['lies'][0] and (o3['lies'][1] or 0) >= 3 and o3['lies'][2:] == [0, 0] and o3['near'] == 'take the meat' and o3['took'] == [0, o3['lies'][1]], o3)

# ---------------------------------------------------------------- fox
if 'fox' in want:
    F = K['fox']
    # (a field with hens in its yard, nobody working it; the army and the dogs away, who would turn a fox back as anyone
    # does; the warden a way off along the street, where no way in to the field passes them: a fox starts no nearer than
    # 150 to a warden, and 300 to 360 from the field)
    o = t.js("""(() => { HS.lots['1s'] = { k: 'farm', lv: 2, up: 0, b: 0, seed: 5, acc: 0 }; HS.army.length = 0; for (const u of HU.list) if (u.team === 0 && u !== HU.cmd) u.gone = true; hDirty(); for (let i = 0; i < 70; i++) tick(); const [mx, by] = hLotAt('1s'), r = {}; window.FM = [mx, by]; go(mx - 240, by + 10); for (let i = 0; i < 40; i++) tick(); render(1);
      for (const f of HS.folk) f.out = 1e7;
      r.hens = HANIM.list.filter(a => a.k === 'hen' && a.home === '1s').length; r.farms = hFoxFarms(); r.time = hFoxTime(); G.clock = .3; updateSun(); const day = hFoxChance(), d1 = G.dn; G.clock = .8; updateSun(); const night = hFoxChance(), d2 = G.dn; G.clock = .3; updateSun(); r.chance = [day, night, r2(d1), r2(d2)];
      const f = HS.folk[0], fx = f.x, fy = f.y; f.out = 0; f.in = 0; f.x = mx + 6; f.y = by + 2; r.worked = hFoxFarms(); f.x = fx; f.y = fy; f.out = 1e7; const u = HU.cmd, ux = u.x, uy = u.y; u.x = mx + 40; u.y = by + 20; r.warden = hFoxFarms(); u.x = HC.x0 + 400; u.y = HC.y0 + 400; r.away = hFoxTime(); u.x = ux; u.y = uy;
      HWD.danger = 1; r.danger = hFoxTime(); HWD.danger = 0; const raid = HS.raid; HS.raid = { st: 'on' }; r.raid = hFoxTime(); HS.raid = raid; const fire = HS.fire; HS.fire = 0; r.cold = hFoxTime(); HS.fire = fire; return r; })()""")
    t.check('(the field has hens in its yard)', o['hens'] >= 1, o['hens'])
    t.check('a fox may come when someone is at home and nothing is wrong: not in danger, a raid, or with the fire out, nor with everyone away', o['time'] is True and [o['danger'], o['raid'], o['cold'], o['away']] == [False, False, False, False], o)
    t.check('it comes to a field nobody is at: not one being worked, nor one a warden stands by', o['farms'] == ['1s'] and o['worked'] == [] and o['warden'] == [], [o['farms'], o['worked'], o['warden']])
    t.check('oftener by night', abs(o['chance'][0] - F['chance']) < 1e-9 and abs(o['chance'][1] - F['chance'] * F['night']) < 1e-9 and F['night'] > 1, o['chance'])
    o = t.js("""(() => { const [mx, by] = window.FM, r = { seq: [], bits: 0, snd: {} }, food0 = HS.stock.food, hens0 = HANIM.list.filter(a => a.k === 'hen' && a.home === '1s').length, pic0 = hearthSprite('farm', 2, 5).cv.toDataURL(); heard.length = 0; HANIM.list = HANIM.list.filter(a => a.k !== 'dog');
      const trod0 = hFoxTrod; hFoxTrod = function (key) { const a = HS.stock.food; trod0(key); r.food = HS.stock.food - a; r.trod = key; };
      const u = hFoxCome('1s'); window.FOX1 = u; r.from = [Math.round(Math.hypot(u.x - u.ftx, u.y - u.fty)), Math.round(Math.hypot(u.x - HU.cmd.x, u.y - HU.cmd.y)), u.kind, u.name, u.prey, HGAME.fox === u, HS.foxD > worldDays(), hFoxTime()];
      let last = '', n = 0, x0 = u.x, y0 = u.y, jump = 0; const ent = [u.fx0, u.fy0];
      while (n < 2400 && u.fs !== 'off' && !u.gone) { tick(); n++; jump = Math.max(jump, Math.hypot(u.x - x0, u.y - y0)); x0 = u.x; y0 = u.y; if (u.fs !== last) { last = u.fs; r.seq.push([u.fs, n, Math.round(u.x - mx), Math.round(u.y - by), u.hen, u.look.beast]); }
        if (u.fs === 'tramp') { r.bits = Math.max(r.bits, HU.fx.filter(f => f.k === 'fleck').length); if (u.fn >= 1) r.rowY = Math.max(r.rowY | 0, Math.abs(Math.round(u.y - by - 1))); r.rowX = Math.max(r.rowX | 0, Math.abs(Math.round(u.x - mx))); } }
      hFoxTrod = trod0; r.n = n; r.jump = r1(jump); r.hens = [hens0, HANIM.list.filter(a => a.k === 'hen' && a.home === '1s').length]; r.snd = { rustle: heard.includes('rustle'), cluck: heard.includes('cluck') };
      r.marks = [!!HGAME.tramp['1s'], HGAME.trod.has(5), hearthSprite('farm', 2, 5).cv.toDataURL() !== pic0]; r.end = [u.fs, Math.round(Math.hypot(u.x - ent[0], u.y - ent[1])), u.brain === hPreyBrain, HSITE.amb.includes(u), HGAME.fox === null, u.look.beast, u.look.tint];
      return r; })()""")
    t.shot('wildlife_fox.png')
    print('    the fox:', o['seq'], o['n'], flush=True)
    sq = [q[0] for q in o['seq']]
    t.check('a fox comes from a way off, not from beside the warden, and the next is not for a while', 220 <= o['from'][0] <= 366 and o['from'][1] >= 150 and o['from'][2:7] == ['fox', 'a fox', 1, True, True] and o['from'][7] is False, o['from'])
    t.check('it goes to the field, through the crop, to a hen, and off the way it came', sq == ['in', 'tramp', 'hen', 'out', 'off'] and o['end'][1] < 4 and o['jump'] < 3, [sq, o['end'], o['jump']])
    t.check('the crop flies as it goes through, with a rustle; a little food is lost; the field lies flat after', o['bits'] > 0 and o['snd']['rustle'] and o['food'] == -F['food'] and o.get('trod') == '1s' and o['marks'] == [True, True, True] and o['rowY'] <= 1 and o['rowX'] <= 28, [o['bits'], o['snd'], o['food'], o['marks'], o['rowY'], o['rowX']])
    hen = [q for q in o['seq'] if q[0] == 'out']
    t.check('it takes a hen, which squawks and is gone from the yard, and has it in its mouth as it runs', o['hens'][1] == o['hens'][0] - 1 and o['snd']['cluck'] and len(hen) == 1 and hen[0][4] >= 1 and hen[0][5] == 'foxhen' and o['end'][5] == 'foxhen' and o['end'][6].startswith('#'), [o['hens'], hen, o['end']])
    t.check('away, it is a fox like any other', o['end'][0] == 'off' and o['end'][2:5] == [True, True, True], o['end'])
    o = t.js("""(() => { const r = {}, pic1 = hearthSprite('farm', 2, 5).cv.toDataURL(), n1 = HANIM.list.filter(a => a.k === 'hen' && a.home === '1s').length; window.FOX1.gone = true;
      for (const id of [...HGAME.gone.keys()]) HGAME.gone.set(id, TOWN.t - 1); for (let i = 0; i < 70; i++) tick(); r.hens = [n1, HANIM.list.filter(a => a.k === 'hen' && a.home === '1s').length];
      HGAME.tramp['1s'] = TOWN.t - 1; for (let i = 0; i < 40; i++) tick(); r.crop = [!!HGAME.tramp['1s'], HGAME.trod.size, hearthSprite('farm', 2, 5).cv.toDataURL() !== pic1]; return r; })()""")
    t.check('the hen is back in time, and the crop stands again', o['hens'][1] == o['hens'][0] + 1 and o['crop'] == [False, 0, True], o)
    # (three more, each scared off: by the warden walking up while it is at the crop; by one of the folk; and one that
    # the warden stands in the way of as it comes. And one brought down with the hen in its mouth)
    o = t.js("""(() => { const [mx, by] = window.FM, r = {}, S = BALANCE_CONFIG.wildlife.fox.scare, come = () => { HS.foxD = 0; go(mx - 240, by + 10); for (let i = 0; i < 3; i++) tick(); HANIM.list = HANIM.list.filter(a => a.k !== 'dog'); return hFoxCome('1s'); }, hens = () => HANIM.list.filter(a => a.k === 'hen' && a.home === '1s').length;
      let u = come(), n = 0; while (u.fs === 'in' && n < 900) { tick(); n++; } const st0 = u.fs, h0 = hens(); go(u.x - S + 8, u.y + 6); for (let i = 0; i < 7; i++) tick(); const st1 = u.fs; let m = 0; while (u.fs === 'out' && m < 900) { tick(); m++; }
      r.warden = [st0, st1, u.fs, u.hen, hens() - h0, Math.round(Math.hypot(u.x - HU.cmd.x, u.y - HU.cmd.y))]; u.gone = true;
      u = come(); n = 0; while (u.fs === 'in' && n < 900) { tick(); n++; } const st2 = u.fs, f = HS.folk[0], fx = f.x, fy = f.y; f.out = 0; f.in = 0; for (let i = 0; i < 7; i++) { f.x = u.x + 8; f.y = u.y + 3; tick(); } r.folk = [st2, u.fs, u.hen]; f.x = fx; f.y = fy; f.out = 1e7; u.gone = true;
      u = come(); for (let i = 0; i < 20; i++) tick(); const fs0 = u.fs, wl = Math.hypot(u.ftx - u.x, u.fty - u.y), wx = (u.ftx - u.x) / wl, wy = (u.fty - u.y) / wl; go(u.x + wx * 40 - wy * 60, u.y + wy * 40 + wx * 60); for (let i = 0; i < 40; i++) tick(); const fs1 = u.fs; go(u.x + wx * 14, u.y + wy * 14); for (let i = 0; i < 7; i++) tick(); r.way = [fs0, fs1, u.fs]; u.gone = true;
      u = come(); n = 0; while (!u.hen && u.fs !== 'off' && !u.gone && n < 2400) { tick(); n++; } const hen = u.hen; go(u.x - 60, u.y + 30); const s0 = HS.stock.food, p0 = HS.pack.food = 0; hFell(u, HU.cmd); for (let i = 0; i < 25; i++) tick(); render(1);
      r.dead = [hen >= 1, u.dead === true, u.meat, u.look.beast, HGAME.carc.includes(u), HGAME.fox === null, HS.stock.food - s0]; return r; })()""")
    t.shot('wildlife_fox_dead.png')
    t.check('it runs the moment a warden comes near while it is at it, and takes nothing', o['warden'][0] == 'tramp' and o['warden'][1] == 'out' and o['warden'][2] == 'off' and o['warden'][3] == 0 and o['warden'][4] == 0 and o['warden'][5] > 150, o['warden'])
    t.check('...or one of the folk does', o['folk'] == ['tramp', 'out', 0], o['folk'])
    t.check('on its way in it is not put off by someone a little way to the side, only by one in its way', o['way'] == ['in', 'in', 'out'], o['way'])
    t.check('brought down with the hen in its mouth, it leaves its own meat and the hen\'s, to be taken', o['dead'][:2] == [True, True] and o['dead'][2] == 2 and o['dead'][3] == 'foxhen' and o['dead'][4:] == [True, True, 0], o['dead'])
t.done()
