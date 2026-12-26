# Dens and their loot (brief 5.11): a cleared den holds more, and more kinds of thing (food, hides for a hide lining,
# now and then a bone charm, now and then a traveller's find); the search reaches the whole clearing; a search is held
# (E let go too soon takes nothing), and kept plain, no prompt is written for it (63-calm.js); the cub is a real choice (leave it, or build a
# kennel: the game waits on the answer, and the kennel once built is said); the old tower gives what it kept at E.
import os, sys, json
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(HERE, 'helpers'))
from hearth import Town, WALK

t = Town()
t.js("HS.fire = 2; HS.fuel = 1; Object.assign(HS.stock, { wood: 200, stone: 100, food: 100 }); HS.nextRaid = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; HS.come = 1e12; G.clock = .35; HU.cmd.inv = 1e6")
t.step(20)
# (every word the prompt draws, kept, so what it says can be read back)
t.js("(() => { const _t = textS; window.__drawn = []; window.textS = function (c, s, ...a) { if (__drawn.length < 600) __drawn.push(String(s)); return _t(c, s, ...a); }; return 1; })()")
HOLD = "(n => { keys.KeyE = true; pressed.KeyE = true; tick(); pressed.KeyE = false; for (let i = 0; i < n; i++) tick(); keys.KeyE = false; tick(); render(1); return 1; })"
TAP = "(() => { keys.KeyE = true; pressed.KeyE = true; tick(); pressed.KeyE = false; tick(); tick(); keys.KeyE = false; tick(); tick(); render(1); return 1; })()"

# ---------------- the home den, cleared ----------------
den = t.js("(() => { const s = HC.sites.find(q => q.kind === 'den' && HC.regs[q.reg].home); return { id: s.id, x: s.x, y: s.y, r: s.r, kind: hDenKind(s), lv: s.lv, sp: hSiteParts(s).spot }; })()")
t.pg.evaluate(WALK, [den['x'], den['y'] + den['r'] + 160, 6000]); t.step(30)
r = t.js("""(id => { const s = HC.sites[id], V = HSITE.live[id]; if (!V) return null; for (const u of V.units) if (hAlive(u)) hHit(null, u, 9999); let i = 0; for (; i < 300 && !hLandOf(s).c; i++) tick();
  const L = hLandOf(s); return { c: L.c, left: L.left, banner: G.banner && G.banner.text, food: hDenFood(s), finds: hDenFinds(s, L) }; })(%d)""" % den['id'])
t.check('the den is cleared, and what is in it waits', bool(r) and r['c'] > 0 and bool(r['left']), r)
finds = r['finds']
t.check('it holds more than it did (5 or 6 food, playtests 1 and 2), and hides as well', r['left']['food'] >= 8 and r['left']['food'] == r['food'] and finds.get('hide', 0) >= 2, r)

# ---------------- the search, from anywhere in the clearing ----------------
sp = den['sp']
t.pg.evaluate(WALK, [sp[0] - 58, sp[1] + 6, 2000]); t.step(12)
r = t.js("(id => { const N = HWD.near, u = HU.cmd; return { label: N && N.label, mine: !!N && N.ref === HC.sites[id], hold: N && N.hold, d: Math.round(Math.hypot(u.x - %f, u.y - %f)) }; })(%d)" % (sp[0], sp[1], den['id']))
t.check("well out in the clearing (not at the den's mouth), E searches the den", r['label'] == 'search the den' and r['mine'] and r['d'] > 40, r)
t.js("for (let i = 0; i < 90; i++) render(1); __drawn.length = 0; render(1)")
r = t.js("__drawn.filter(s => /search the den/.test(s))")
t.check("and no prompt is written for it (kept plain)", r == [], r)
t.shot('dens_search_prompt.png')
r = t.js("(() => { const f0 = HS.pack.food; TOWN.pops.length = 0; %s; return { pops: TOWN.pops.map(p => p.text), took: HS.pack.food - f0 }; })()" % TAP)
t.check("E pressed and let go at once takes nothing: it is held", r['took'] == 0, r)
r = t.js("""(id => { const f0 = HS.pack.food, b0 = Object.assign({}, HS.witch.bag); TOWN.log.length = 0; (%s)(60); const s = HC.sites[id], L = hLandOf(s), got = {};
  for (const k in HS.witch.bag) if ((HS.witch.bag[k] | 0) > (b0[k] | 0)) got[k] = HS.witch.bag[k] - (b0[k] | 0); return { food: HS.pack.food - f0, got, left: L.left, line: TOWN.log.length ? TOWN.log[TOWN.log.length - 1].text : '', lines: TOWN.log.slice(0, 6).map(l => l.text), again: hDenRg(s, L) }; })(%d)""" % (HOLD, den['id']))
t.check('held, it is carried off: the food into your pack, and the hides (and any bone charm or find) into the satchel', r['food'] >= 8 and r['got'] == finds, [r, finds])
t.check("and it says what was taken, the hides with the rest ('Carried off: +11 food, +3 hides ...')", any(l.startswith('Carried off:') and 'hides' in l for l in r['lines']), r['lines'])
t.check('the finds come once: searched again, the den has nothing more for the satchel', r['again'] is None, r)

# ---------------- the cub: a choice ----------------
cub = t.js("(id => { const u = HBEASTS.cubs[id]; return u ? [u.x, u.y, u.name] : null; })(%d)" % den['id'])
t.check('a young one is left in the den', bool(cub), cub)
young = t.js("(() => { const k = hYoungAt(HC.sites[%d]); return [k, HBK[k].young, HBK[k].pen, HBK[k].food]; })()" % den['id'])
t.pg.evaluate(WALK, [cub[0] + 4, cub[1] + 10, 1200]); t.step(12)
r = t.js("(() => { const N = HWD.near; return { label: N && N.label, hold: N && N.hold }; })()")
t.check("by it, with no kennel at home: '%s: it wants a kennel to go home to'" % young[1], bool(r['label']) and r['label'].startswith(young[1] + ':') and 'kennel' in r['label'], r)
t.js(TAP)
r = t.js("(() => { const A = TOWN.ask; render(1); render(1); return { title: A && A.title, hold: A && A.hold, lines: A ? A.lines.map(l => Array.isArray(l) ? l[0] : l) : [], still: hearthSpeed() === 0 }; })()")
t.check('E by it asks what is to be done with it, and the game waits on the answer', r['title'] == young[1].upper() and r['hold'] and r['still'], r)
t.check("the question says what it needs: 'You need a kennel: BUILD > KENNEL'", any('BUILD > ' in l for l in r['lines']), r['lines'])
tags = dict((q[0], q[1:]) for q in t.tags())
t.check('two answers: BUILD A KENNEL, or LEAVE IT', 'btn:cub kennel' in tags and 'btn:cub leave' in tags, list(tags)[:20])
t.shot('dens_cub_choice.png')
t.click(*tags['btn:cub kennel'])
r = t.js("(() => ({ ask: !!TOWN.ask, wait: HS.told.cubWait, ui: UI.open, tab: HLED.tab, lines: TOWN.log.slice(0, 3).map(l => l.text) }))()")
t.check('BUILD A KENNEL: the BUILD tab opens, and a line says the cub waits at the den', not r['ask'] and r['wait'] == den['id'] and r['ui'] == 'town' and r['tab'] == 'build' and any('it waits at the den' in l for l in r['lines']), r)
t.key('Escape'); t.step(4)
# (the kennel put up at home: what is built is the town's own business, and is set here)
r = t.js("(() => { HS.lots['1s'] = { k: 'kennel', lv: %d, up: 0, b: 0, seed: 5, acc: 0 }; delete HS.ruins['1s']; TOWN.log.length = 0; for (let i = 0; i < 130; i++) tick(); return { wait: HS.told.cubWait, lines: TOWN.log.slice(0, 4).map(l => l.text) }; })()" % young[2])
t.check("once the kennel stands, a line says the young one can come home", r['wait'] is None and any(l.startswith('The kennel is ready:') for l in r['lines']), r)
t.js("HS.pack.food = Math.max(HS.pack.food, 12)")
r = t.js("(() => { const N = HWD.near; hNearScan(); return { label: HWD.near && HWD.near.label, hold: HWD.near && HWD.near.hold }; })()")
t.check("now E held takes it home, and the prompt says so: 'take %s home'" % young[1], bool(r['label']) and r['label'].startswith('take ' + young[1] + ' home') and r['hold'] > 0, r)
# (a quiet den is a place the road goes from too, and the two are close by each other. The nearer won, so a step to the
# wrong side of the cub and E opened the road. The road comes after whatever else there is to do there)
r = t.js("""(id => { const u = HU.cmd, c = HBEASTS.cubs[id], a = hTravelSiteAt(HC.sites[id]), was = [u.x, u.y, c.x, c.y]; u.x = u.px = a[0]; u.y = u.py = a[1]; c.x = c.px = a[0] + 20; c.y = c.py = a[1]; hNearScan(); const l = HWD.near && HWD.near.label;
  c.x = c.px = a[0] + 60; hNearScan(); const far = HWD.near && HWD.near.label; [u.x, u.y, c.x, c.y] = was; u.px = u.x; u.py = u.y; c.px = c.x; c.py = c.y; u.x = u.px = c.x + 4; u.y = u.py = c.y + 10; hNearScan(); return [l, far, HWD.near && HWD.near.label]; })(%d)""" % den['id'])
t.check('with the road and the cub both in reach, E is for the cub; with the cub out of reach, for the road', all(isinstance(x, str) for x in r) and r[0].startswith('take ' + young[1] + ' home') and r[1].startswith('take the road from ') and r[2].startswith('take ' + young[1] + ' home'), r)
t.js("(%s)(%d)" % (HOLD, 90)); t.step(4)
r = t.js("(() => ({ n: HS.beasts.length, banner: G.banner && G.banner.text }))()")
t.check("and it is yours ('... IS YOURS')", r['n'] == 1, r)

# ---------------- leave it ----------------
t.js("(id => { const L = hLandOf(HC.sites[id]); L.y = 0; HS.beasts.length = 0; for (const u of HU.list) if (u.b) u.gone = true; delete HS.lots['1s']; return 1; })(%d)" % den['id'])
t.until("HBEASTS.cubs[%d]" % den['id'], 400, 10)
cub = t.js("(id => { const u = HBEASTS.cubs[id]; return u ? [u.x, u.y] : null; })(%d)" % den['id'])
t.pg.evaluate(WALK, [cub[0] + 4, cub[1] + 10, 900]); t.step(12)
t.js(TAP); t.step(2); t.look()
tags = dict((q[0], q[1:]) for q in t.tags())
t.check('again with no kennel: the question', t.js("!!TOWN.ask") and 'btn:cub leave' in tags, list(tags)[:12])
t.click(*tags['btn:cub leave']); t.step(10)
r = t.js("(id => ({ ask: !!TOWN.ask, young: hYoungAt(HC.sites[id]), cub: !!HBEASTS.cubs[id], lines: TOWN.log.slice(0, 3).map(l => l.text) }))(%d)" % den['id'])
t.check('LEAVE IT: it slips away, and is not asked about again', not r['ask'] and r['young'] is None and not r['cub'] and any(l.startswith('You leave ') for l in r['lines']), r)

# ---------------- the old tower: what they kept is yours to carry off ----------------
ru = t.js("(() => { const s = HC.sites.find(q => q.kind === 'ruin' && HC.regs[q.reg].home); return s ? { id: s.id, x: s.x, y: s.y, r: s.r, sp: hSiteParts(s).spot, name: hSiteName(s) } : null; })()")
t.check('the home vale has its ruin (the old tower)', bool(ru), ru)
t.js("(() => { for (const r of HRES) HS.pack[r] = 0; return 1; })()")
t.pg.evaluate(WALK, [ru['x'], ru['y'] + ru['r'] + 150, 6000]); t.step(30)
r = t.js("""(id => { const s = HC.sites[id], V = HSITE.live[id]; if (!V) return null; for (const u of V.units) if (hAlive(u)) hHit(null, u, 9999); let i = 0; for (; i < 300 && !hLandOf(s).c; i++) tick(); return { c: hLandOf(s).c, left: hLandOf(s).left, banner: G.banner && G.banner.sub }; })(%d)""" % ru['id'])
t.check("cleared: 'what they kept is yours to carry off'", bool(r) and r['c'] > 0 and bool(r['left']), r)
sp = ru['sp']
w = t.pg.evaluate(WALK, [sp[0] + 50, sp[1] + 30, 2000]); t.step(12)
r = t.js("(id => { const N = HWD.near, u = HU.cmd; return { label: N && N.label, mine: !!N && N.ref === HC.sites[id], st: u.st, hp: u.hp | 0, at: [u.x - HC.sites[id].x | 0, u.y - HC.sites[id].y | 0], clock: +G.clock.toFixed(3), foes: HU.list.filter(q => q.team > 0 && !q.dead).map(q => q.pk || q.kind).slice(0, 6), log: TOWN.log[0] && TOWN.log[0].text }; })(%d)" % ru['id'])
t.check('anywhere in its clearing, E searches the ruin', r['label'] == 'search the ruin' and r['mine'], r)
t.js("(%s)(60)" % HOLD)
r = t.js("(id => ({ pack: Object.assign({}, HS.pack), left: hLandOf(HC.sites[id]).left, lines: TOWN.log.slice(0, 3).map(l => l.text) }))(%d)" % ru['id'])
t.check('held, the old tower gives what it kept: stone and iron into your pack', r['pack']['stone'] > 0 and r['pack']['iron'] > 0 and any(l.startswith('Carried off:') for l in r['lines']), r)

# ---------------- what the town makes of hides and bones (THE TOWN, FINDS) ----------------
t.js("(() => { HS.witch.bag.hide = Math.max(HS.witch.bag.hide | 0, 4); HS.witch.bag.bonecharm = Math.max(HS.witch.bag.bonecharm | 0, 2); HS.stock.food = 60; return 1; })()")
t.key('t'); t.step(2); t.look()
tags = dict((q[0], q[1:]) for q in t.tags())
if 'btn:sec finds' in tags: t.click(*tags['btn:sec finds']); t.look()
r = t.js("(() => { const out = []; const _d = drawText; window.drawText = function (c, s, ...a) { out.push(String(s)); return _d(c, s, ...a); }; render(1); window.drawText = _d; return out.filter(s => /^(hides|bone charm)$/.test(s)); })()")
t.check('FINDS lists the hides and the bone charms in the satchel', r == ['hides', 'bone charm'], r)
# (the rare works are a list longer than the panel: the wheel over it, as a player would)
t.pg.mouse.move(850, 420)
for i in range(6): t.pg.mouse.wheel(0, 200); t.step(1)
t.look()
tags = dict((q[0], q[1:]) for q in t.tags())
t.shot('dens_finds.png')
t.check('THE TOWN, FINDS has a hide lining and bone charms to make', 'btn:work lining' in tags and 'btn:work charms' in tags, [k for k in tags if k.startswith('btn:work') or k.startswith('btn:sec')])
a0 = t.js("hWardenArm()")
if 'btn:work lining' in tags: t.click(*tags['btn:work lining'])
r = t.js("(() => ({ made: !!HS.mat.made.lining, arm: hWardenArm(), hide: HS.witch.bag.hide | 0, want: BALANCE_CONFIG.explore.works.lining.arm }))()")
t.check('MAKE: the hides become a lining, and you stop more of every blow', r['made'] and abs(r['arm'] - a0 - r['want']) < 1e-9, [r, a0])
t.key('Escape'); t.step(2)

# ---------------- the last of them felled while you are far off ----------------
# (you fall by a den and wake at home, and your soldiers fell the last of the pack. DEBUG: the warden set down by a far
# den, then at home, and the pack felled by nobody's hand; the second den left empty and never quiet, as it was before)
r = t.js("""(() => { const u = HU.cmd, set = (x, y) => { u.x = u.px = x; u.y = u.py = y; TOWN.snap = 1; }, out = [], S0 = HU.cmd.hp;
  const far = HC.sites.filter(q => q.kind === 'den' && !HC.regs[q.reg].home && !hLandOf(q).c).map(q => [Math.hypot(q.x - hMid(), q.y - 184), q]).filter(q => q[0] > 1300).sort((a, b) => a[0] - b[0]).slice(0, 2).map(q => q[1]);
  const at = s => { const L = hLandOf(s); return { quiet: L.c > 0, left: !!L.left, line: TOWN.log.some(l => / is cleared/.test(l.text)) }; };
  { const s = far[0]; TOWN.log.length = 0; set(s.x, s.y + s.r + 200); for (let i = 0; i < 40; i++) tick(); const V = HSITE.live[s.id], n = V ? V.units.filter(o => hAlive(o) && !o.prey).length : 0;
    set(hMid() + 12, 186); if (V) for (const o of V.units) if (hAlive(o)) hHit(null, o, 99999); for (let i = 0; i < 90; i++) tick(); out.push(Object.assign(at(s), { n })); }
  { const s = far[1], L = hLandOf(s); L.c = 0; L.n = 0; L.left = null; TOWN.log.length = 0; set(s.x, s.y + s.r + 200); for (let i = 0; i < 90; i++) tick(); out.push(at(s)); }
  set(hMid() + 12, 186); for (let i = 0; i < 40; i++) tick(); return out; })()""")
t.check('the last of a pack felled while the warden is far off: the den is quiet, says so, and what is in it waits', r[0]['n'] > 0 and r[0]['quiet'] and r[0]['left'] and r[0]['line'], r)
t.check('...and a den that an earlier save left empty, but never quiet, is quiet once you come by', r[1]['quiet'] and r[1]['left'], r)

# ---------------- at rest, each in a place of its own ----------------
# (a beast is seen from the side, some 26 px long: two that stand nearer than 18 px across and 8 up and down are one heap
# with two heads. How many looks in a hundred find such a heap, with nobody near them. Nobody: the road is kept quiet,
# as the rest of the country already is. A band met on the road (49-wayside.js) that went by a den woke it, and a pack
# in a fight is no pack at rest: two worlds in thirty dealt one, and the heap of the fight failed the check. Any pack or
# herd woken all the same, by something else, is named in what the check says: woke)
r = t.js("""(() => { const c = HU.cmd, woke = [], road = () => { HWAY.beat = HU.t; for (const k in HWAY.live) for (const u of HWAY.live[k].units) u.gone = true; };
  const look = (s, n) => { G.clock = .35; c.x = c.px = s.x; c.y = c.py = s.y + 330; TOWN.snap = 1; for (let i = 0; i < 300; i++) { road(); tick(); } const V = HSITE.live[s.id]; let heap = 0, k = 0;
    for (let i = 0; V && i < n; i++) { road(); tick(); if ((V.sq || []).some(q => q.wb && q.wb.st !== 'calm') && !woke.includes(s.id)) woke.push(s.id); if (i % 30) continue; const U = V.units.filter(u => !u.dead && !u.gone); if (U.length < 2) continue; k++; if (U.some((a, j) => U.some((b, m) => m < j && Math.abs(a.x - b.x) < 18 && Math.abs(a.y - b.y) < 8))) heap++; }
    return k ? Math.round(heap / k * 100) : null; };
  const full = s => { const L = hLandOf(s); return !L.c && !L.own && hSiteComp(s).length > 2; }, den = k => HC.sites.filter(s => s.kind === 'den' && hDenKind(s) === k && full(s)).slice(0, 2).map(s => look(s, 900)).filter(q => q !== null);
  const out = { wolf: den('wolf'), boar: den('boar'), deer: HC.sites.filter(s => s.kind === 'grove').slice(0, 3).map(s => look(s, 1500)).filter(q => q !== null), woke };
  c.x = c.px = hMid() + 12; c.y = c.py = 186; for (let i = 0; i < 40; i++) tick(); return out; })()""")
t.check('a pack at its den and boars at their wallow stand about, each in a place of its own: none inside another', len(r['wolf'] + r['boar']) > 1 and max(r['wolf'] + r['boar']) <= 10, r)
t.check('...and so do the deer by a spring, as they graze', len(r['deer']) > 1 and sum(r['deer']) / len(r['deer']) <= 6, r['deer'])

# ---------------- kept ----------------
t.js("(() => { G.dirty = true; saveWorld(true); return 1; })()")
t.reload()
r = t.js("(() => ({ made: !!HS.mat.made.lining, charm: HS.witch.bag.bonecharm | 0 }))()")
t.check('the satchel and the lining are written down and read back', r['made'] and r['charm'] >= 2, r)
t.done()
