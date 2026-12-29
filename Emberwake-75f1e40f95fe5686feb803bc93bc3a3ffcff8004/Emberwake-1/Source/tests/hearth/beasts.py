# Companions: a hound, a boar or a bear had at the kennel for food out of the store; kept at heel, in the pack or in its
# pen; trained; what each kind is good for; a pack that fights and is credited with what it kills; one that goes down; a
# hawk that shows you more of the map, and one to be had at a spring; and all of it kept.
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town, WALK

t = Town()
t.grow(); t.step(60)
K = t.js("BALANCE_CONFIG.kennel.bring")
t.check('with no kennel there is nowhere to keep one', t.js("HKENNEL.map(hKennelWhy)") == ['needs a kennel'] * 3, t.js("HKENNEL.map(hKennelWhy)"))
t.js("HS.lots['1s'] = { k: 'kennel', lv: 1, up: 0, b: 0, seed: 5, acc: 0 }; HS.stock.food = 100; 0"); t.step(30)
w = t.js("(() => { const a = HKENNEL.map(hKennelWhy); HS.stock.food = BALANCE_CONFIG.kennel.bring.hound - 1; const b = hKennelWhy('hound'); HS.stock.food = 100; return [a, b]; })()")
t.check('a kennel keeps hounds and boars, for food out of the store; a bear wants a BEAST YARD', w == [['', '', 'needs a BEAST YARD'], 'not enough food'], w)

# HOUND on the kennel's card, pressed
kind = 'hound'
t.js("TOWN.sel = '1s'; 0"); t.look(); t.shot('hearth_beasts_bring.png')
f0 = t.js("HS.stock.food"); ok = t.press('bring hound')
b = t.js("HS.beasts.map(b => ({n: b.n, k: b.k, role: b.role, lv: hBeastLv(b), up: !!(b.u && hAlive(b.u))}))"); f1 = t.js("HS.stock.food")
t.check('a press on HOUND: a hound of your own, with a name, and the first of them comes to your heel', ok and len(b) == 1 and b[0]['k'] == kind and b[0]['role'] == 'heel' and b[0]['up'] and bool(b[0]['n']), [ok, b])
t.js("TOWN.sel = null; 0")
# (no game about: a hound at heel goes after a hare or a stag that comes near, and is a way off then, by the luck of the country)
for k in range(8): t.js("for (const u of HU.list) if (u.prey) u.gone = true"); t.step(25)
t.js("render(1); render(1)"); t.shot('hearth_beasts_heel.png')
d = t.js("[Math.round(hDist(HS.beasts[0].u, HU.cmd)), JSON.stringify(HWD.perk)]")
t.check('it stays by you, and the food was paid', d[0] < 60 and abs(f0 - f1 - K['hound']) < 1, [d, f0, f1])
w = t.js("(() => { const S = HS, n = S.beasts.length; while (S.beasts.length < hPens()) S.beasts.push({}); const a = hKennelWhy('boar'); S.beasts.length = n; return a; })()")
t.check('no more of them than the kennel has pens for', w == 'every pen is full', w)
t.js("HS.lots['1s'].lv = 3; 0"); t.step(10)   # (a menagerie, for what comes next)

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
gr = t.js("(() => { const s = HC.sites.find(q => q.kind === 'grove'); return s ? hHawkAt(s) : null; })()")
t.check('and a hawk is to be had at a spring', gr is None or gr is True, gr)

# ---------------- what is yours to look at ----------------
# (each grows with its levels, up to a beast somewhat over a wild one; and a hound of yours wears a collar)
r = t.js("""(() => {
  const out = {}, c = HU.cmd, B0 = HS.beasts; HS.beasts = [];
  const red = look => { const f = hFigure(look, 'i', 0).cv, d = f.getContext('2d').getImageData(0, 0, f.width, f.height).data, w = hRgb(HBCOLLAR); let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] && Math.abs(d[i] - w[0]) + Math.abs(d[i + 1] - w[1]) + Math.abs(d[i + 2] - w[2]) < 90) n++; return n; };
  for (const kind of ['hound', 'boar', 'bear', 'hawk']) {
    const b = hBeastNew(kind), u = hBeastSpawn(b, b.role, [c.x + 30, c.y]), ks = [], mine = red(u.look);
    for (let l = 1; l <= 5; l++) { b.xp = HBLV[l]; hBeastStats(b, u); ks.push(u.look.k); } out[kind] = { k: ks, collar: mine }; u.gone = true; }
  out.wild = red(hLookBeast('wolf', { k: 1 })); HS.beasts = B0; return out; })()""")
t.check('each grows with its levels, from less than a wild one to more', all(r[k]['k'][0] < 1 and all(a < b for a, b in zip(r[k]['k'], r[k]['k'][1:])) and r[k]['k'][-1] >= 1.05 for k in ('hound', 'boar', 'bear', 'hawk')), r)
t.check('a hound that is yours wears a collar; a wolf, a boar or a bear has none', r['hound']['collar'] >= 3 and r['wild'] == 0 and r['boar']['collar'] == 0 and r['bear']['collar'] == 0, r)

# kept
b = t.js("(() => { const q = () => HS.beasts.map(b => [b.n, b.k, b.role, hBeastLv(b), b.kl | 0].join('/')).join(' | '), d = JSON.parse(JSON.stringify(hearthSave())), a = q(); hearthLoad(d); hearthBegin(false); for (let i = 0; i < 60; i++) tick(); return [a, q(), OOPS.n]; })()")
t.check('written down and read back, they are the same beasts', b[0] == b[1] and b[2] == 0, b)
t.done()
