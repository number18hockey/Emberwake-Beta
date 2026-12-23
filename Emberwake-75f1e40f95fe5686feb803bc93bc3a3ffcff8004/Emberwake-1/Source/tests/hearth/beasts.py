# Companions: a young one left alone in a den you cleared, brought home for meat to a kennel; kept at heel, in the pack
# or in its pen; trained; what each kind is good for; a pack that fights and is credited with what it kills; one that
# goes down; a hawk that shows you more of the map, and one to be had at a spring; and all of it kept.
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town, WALK

t = Town()
t.grow(); t.step(60)
den = t.js("(() => { const s = HC.sites.find(q => q.kind === 'den' && HC.regs[q.reg].home), V = HSITE.live[s.id]; if (V) for (const u of V.units) u.gone = true; hSiteCleared(s, V); HS.pack.food = 12; return [s.x, s.y, s.r, s.id, hDenKind(s), hYoungAt(s)]; })()")
kind = {'wolf': 'hound', 'boar': 'boar', 'bear': 'bear'}[den[4]]
t.check('a den just cleared has a young one left alone in it', den[5] == kind, den)
t.check('with no kennel there is nowhere to keep it', t.js("hTameWhy('%s')" % kind) != '', t.js("hTameWhy('%s')" % kind))
# (the pack goes into the store at the fire no sooner than 90 ticks after it last did: a world whose warden brought
# something home just before would keep the meat on their back, and the check would fail by the luck of the country)
t.js("HS.lots['1s'] = { k: 'kennel', lv: 3, up: 0, b: 0, seed: 5, acc: 0 }; HWD.bankT = -1e9"); t.step(30)
w = t.js("(() => { const a = hTameWhy('%s'); HS.pack.food = 12; return [a, hTameWhy('%s')]; })()" % (kind, kind))
t.check('with one, all it wants is meat from your pack (what you carry goes into the store as you pass the fire: hunt on the way)', 'food' in w[0] and w[1] == '', w)

# out to the den, and E held by the cub
t.pg.evaluate(WALK, [den[0] + 10, den[1] + 30, 6000]); t.step(40); t.js("HS.pack.food = 12")
sp = t.js("hSiteParts(HC.sites[%d]).spot" % den[3])
t.pg.evaluate(WALK, [sp[0] + 14, sp[1] + 14, 900]); t.step(12)
paid = 0
for k in range(4):   # (what the den held is nearer, and is taken up first: if that was meat, there is more in the pack than before)
    lab = t.js("HWD.near && HWD.near.label")
    if not lab or t.js("HS.beasts.length"): break
    had = t.js("HS.pack.food")
    t.js("keys.KeyE = true; pressed.KeyE = true"); t.step(1); t.js("pressed.KeyE = false"); t.step(100); t.js("keys.KeyE = false"); t.step(8)
    if t.js("HS.beasts.length"): paid = had - t.js("HS.pack.food")
b = t.js("HS.beasts.map(b => ({n: b.n, k: b.k, role: b.role, lv: hBeastLv(b), up: !!(b.u && hAlive(b.u))}))")
t.check('E held beside it brings it home with you: it has a name, and walks at your heel', len(b) == 1 and b[0]['k'] == kind and b[0]['role'] == 'heel' and b[0]['up'] and bool(b[0]['n']), [b, lab])
# (no game about: a hound at heel goes after a hare or a stag that comes near, and is a way off then, by the luck of the country)
for k in range(8): t.js("for (const u of HU.list) if (u.prey) u.gone = true"); t.step(25)
t.js("render(1); render(1)"); t.shot('hearth_beasts_heel.png')
d = t.js("[Math.round(hDist(HS.beasts[0].u, HU.cmd)), HS.pack.food, hYoungAt(HC.sites[%d]) || '', JSON.stringify(HWD.perk)]" % den[3])
t.check('it stays by you, the meat is paid, and the den has no second one', d[0] < 60 and paid > 0 and d[2] == '', [d, paid])

# kept three ways
r = t.js("(() => { const b = HS.beasts[0]; hBeastRole(b, 'pack'); for (let i = 0; i < 120; i++) tick(); const a = [b.role, b.u.sq === HARMY.q[3], HARMY.q[3].n]; hBeastRole(b, 'pen'); for (let i = 0; i < 60; i++) tick(); return a.concat([b.role, !b.u.sq]); })()")
t.check('it can run with the pack (a squad of its own, under your orders) or wait in its pen', r == ['pack', True, 1, 'pen', True], r)

# trained
tr = t.js("(() => { const b = HS.beasts[0]; HS.stock.food = 100; G.clock = .3; const why = hBeastTrainWhy(b), ok = hBeastTrain(b); return [why, ok, b.tr > 0, HS.stock.food]; })()")
t.check('training costs food and takes daylight', tr[0] == '' and tr[2] and tr[3] < 100, tr)
t.js("HS.beasts[0].tr = 3"); t.step(20)
t.check('and it comes out of it stronger', t.js("hBeastLv(HS.beasts[0])") == 2, t.js("[hBeastLv(HS.beasts[0]), HS.beasts[0].xp]"))

# the four kinds
hp0 = t.js("HU.cmd.maxhp")
t.js("""(() => { HS.beasts.length = 0; for (const u of HU.list) if (u.b) u.gone = true; const mk = (k, role, xp) => HS.beasts.push({ id: ++HS.bid, n: fpick(HBN), k, xp, hp: 1, role, tr: 0, w: 0, kl: 0, u: null, aw: 0 }); mk('hound', 'pack', 8); mk('boar', 'pack', 8); mk('bear', 'heel', 8); mk('hawk', 'pack', 8); })()""")
t.step(200); t.js("render(1); render(1)"); t.shot('hearth_beasts_pack.png')
k = t.js("({up: HS.beasts.filter(b => b.u && hAlive(b.u)).length, pack: HARMY.q[3].n, fly: !!HS.beasts[3].u.fly, hp: HU.cmd.maxhp, perk: HWD.perk, tips: HS.beasts.map(b => hBeastTip(b).length)})")
t.check('hound, boar, bear and hawk: three in the pack, the bear at heel making you harder to kill, the hawk on the wing', k['up'] == 4 and k['pack'] == 3 and k['fly'] and k['hp'] > hp0, [k, hp0])
t.js("TOWN.sel = '1s'; render(1); render(1)"); t.shot('hearth_beasts_kennel.png')
tags = [q[0] for q in t.tags()]
t.check('the kennel\'s card keeps them: pen, pack, heel and train for each', all(('btn:' + w) in tags for w in ('PEN', 'PACK', 'HEEL', 'TRAIN')), tags[-14:])
t.js("TOWN.sel = null")

# a fight of their own (the soldiers and the towers are stood down: what dies, the beasts killed)
t.js("""(() => { for (const a of HS.army) if (a.u) a.u.gone = true; HS.army.length = 0; for (const k in HS.lots) if (HS.lots[k].k === 'tower') delete HS.lots[k];
  const c = HU.cmd; HARMY.sel = 15; hOrder('follow'); const q = hSquad({ team: 9, brain: hWarband, ax: c.x + 90, ay: c.y + 30, dir: Math.PI, wb: { trait: 'bold', st: 'idle', goal: [c.x, c.y], see: 230 } });
  ['brute', 'spear', 'brute'].forEach((cls, i) => { const u = hRaider(cls, c.x + 90 + i * 8, c.y + 30 + (i & 1) * 10, 9, 1, 0, 0, { pk: cls, name: 'an outlaw' }); u.hp = 14; hJoin(q, u); }); })()""")
t.until("!HU.list.some(u => u.team === 9 && !u.dead && !u.gone)", 2400, 20)
f = t.js("({left: HU.list.filter(u => u.team === 9 && !u.dead && !u.gone).length, kills: HS.beasts.reduce((n, b) => n + (b.kl | 0), 0), xp: HS.beasts.map(b => b.xp)})")
t.check('set on by outlaws, they fight, and what they kill is counted to them', f['kills'] >= 1, f)

# one goes down
g = t.js("""(() => { const b = HS.beasts.find(b => b.k === 'boar'), u = b.u, f = hRaider('brute', u.x + 14, u.y, 9, 3, 2, 0, { pk: 'brute', name: 'an outlaw' }); u.hp = 1; hHit(f, u, 40, {}); f.gone = true; return {gone: !!u.gone || !!u.dead, kept: HS.beasts.includes(b), abed: b.w > 0}; })()""")
t.check('a beast cut down either drags itself home to mend, or does not come home', g['gone'] and (not g['kept'] or g['abed']), g)

# the hawk
h = t.js("(() => { const h = HS.beasts.find(b => b.k === 'hawk'), n0 = Object.keys(HS.seen).length; for (const b of HS.beasts) if (b.role === 'heel') hBeastRole(b, 'pen'); hBeastRole(h, 'heel'); for (let i = 0; i < 240; i++) tick(); return [n0, Object.keys(HS.seen).length, HWD.perk.see]; })()")
t.check('a hawk at your shoulder sees the ground around: more of the map is known', h[1] > h[0] and h[2] == 1, h)
gr = t.js("(() => { const s = HC.sites.find(q => q.kind === 'grove'); return s ? [hYoungAt(s), HBK.hawk.young] : null; })()")
t.check('and a hawk is to be had at a spring', gr is None or gr[0] == 'hawk', gr)

# ---------------- it keeps the coat it had ----------------
# the young one waiting at its den is what follows you from there: the same coat, and near the same size. Once it is yours a
# hound wears a collar (the wild pup has none); and each grows with its levels, up to a beast full grown
r = t.js("""(() => {
  const out = {}, c = HU.cmd, was = [c.x, c.y], B0 = HS.beasts, k0 = hDenKind, den = HC.sites.find(q => q.kind === 'den' && HC.regs[q.reg].home), gr = HC.sites.find(q => q.kind === 'grove');
  const red = look => { const f = hFigure(look, 'i', 0).cv, d = f.getContext('2d').getImageData(0, 0, f.width, f.height).data, w = hRgb(HBCOLLAR); let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] && Math.abs(d[i] - w[0]) + Math.abs(d[i + 1] - w[1]) + Math.abs(d[i + 2] - w[2]) < 90) n++; return n; };
  for (const [kind, s, d] of [['hound', den, 'wolf'], ['boar', den, 'boar'], ['bear', den, 'bear'], ['hawk', gr, '']]) {
    if (!s) continue; hDenKind = () => d; HS.beasts = []; HS.pack.food = 12; const L = hLandOf(s); L.own = 0; if (d) { L.c = worldDays(); L.y = 0; } else L.y = 0;
    c.x = c.px = s.x; c.y = c.py = s.y + 20; for (const id in HBEASTS.cubs) { HBEASTS.cubs[id].gone = true; delete HBEASTS.cubs[id]; } hCubsTick(); const cub = HBEASTS.cubs[s.id]; if (!cub) { out[kind] = null; continue; }
    const wild = cub.look; hTame(s, kind); const b = HS.beasts[0]; if (!b || !b.u) { out[kind] = 0; continue; } const ks = []; const mine = b.u.look;
    for (let l = 1; l <= 5; l++) { b.xp = HBLV[l]; hBeastStats(b, b.u); ks.push(b.u.look.k); } out[kind] = { coat: [wild.beast, mine.beast], k: [wild.k, ...ks], collar: [red(wild), red(mine)] }; b.u.gone = true;
  }
  hDenKind = k0; HS.beasts = B0; c.x = c.px = was[0]; c.y = c.py = was[1]; return out; })()""")
t.check('the young one at its den wears the coat it follows you home in', all(r.get(k) and r[k]['coat'][0] == r[k]['coat'][1] for k in ('hound', 'boar', 'bear')) and (r.get('hawk') is None or r['hawk']['coat'][0] == r['hawk']['coat'][1]), r)
t.check('...near the size it was, and grows with each level', all(q['k'][0] <= q['k'][1] <= q['k'][0] + .12 and all(a < b for a, b in zip(q['k'][1:], q['k'][2:])) and q['k'][-1] >= 1.05 for q in r.values() if q), r)
t.check('...and a hound that is yours wears a collar; a wild pup, a boar or a bear has none', r['hound']['collar'][0] == 0 and r['hound']['collar'][1] >= 3 and r['boar']['collar'][1] == 0 and r['bear']['collar'][1] == 0, r)

# kept
b = t.js("(() => { const q = () => HS.beasts.map(b => [b.n, b.k, b.role, hBeastLv(b), b.kl | 0].join('/')).join(' | '), d = JSON.parse(JSON.stringify(hearthSave())), a = q(); hearthLoad(d); hearthBegin(false); for (let i = 0; i < 60; i++) tick(); return [a, q(), OOPS.n]; })()")
t.check('written down and read back, they are the same beasts', b[0] == b[1] and b[2] == 0, b)
t.done()
