# The village's own life (game/16-hearth/54-trades.js, 55-homes.js, 56-livestock.js, 57-visitors.js, 58-decor.js; its
# numbers in game/00-balance/1-balance.js, village).
# Checked here: the trades (eight of them named for the town's work, each with a coat and a hat of its own) and the turns
# of mind (one for each, from the name, and what it does said in the tip); the posts (kept by whoever the yards can spare,
# in their order, the last going without first; at them by day or through the night as the post goes; and what each
# gives: wanderers sooner for an innkeeper, the council's learning for a scribe, a tower's reach for a watchman, training
# at the pens for a beastkeeper, the morning salve for an herbalist); a bed each, how content each is at home and how much
# harder they work for it (never past the most); supper together late in the day, and a lantern in hand after dark; the
# beasts before the fields and the stables, a dog for every two homes, its bark and a pat; who comes up the road (a
# peddler's bargains, refugees taken in or given bread, a Hearth Festival, no hooded stranger (there are no spells);
# each once; gone when the fighting starts; one on their own once it is time); the decorations (each paid for and put down
# close to the next, a fence run without a gap, the homes about them the happier); paving (laid and lifted a square at a
# time, a path underfoot, not on trees, past the land or under a building, a home paved to its door the happier, from
# BUILD with a press and a drag); and all of it written down and read back with the page, a visitor still in the street.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

t = Town()
t.step(60); t.grow()
# a town some way along: homes, the yards, and a building for each post; as many people as the yards and the posts want,
# and one to spare. (Settled at its tier first: the surge of a new tier is a feast, and nobody sits to supper in a feast)
o = t.js("""(() => { HS.nextRaid = 1e9; HS.come = 1e9; G.clock = .3; for (const r of HS.rivals) hTruce(r, 60); HS.fire = 5; HS.fuel = 1; for (const r of HRES) HS.stock[r] = 200; G.says = []; G.sayCur = null;
  const L = (k, kind, lv) => { HS.lots[k] = { k: kind, lv, up: 0, b: 0, seed: 5, acc: 0 }; delete HS.ruins[k]; };
  L('-1n', 'house', 4); L('-2n', 'house', 4); L('-6n', 'house', 4); L('0n', 'keep', 2); L('4n', 'tavern', 2); L('-4n', 'lumber', 1); L('-5n', 'mason', 1); L('5n', 'forge', 1); L('6n', 'council', 1);
  L('-3s', 'apothecary', 1); L('-4s', 'kennel', 1); L('-2s', 'farm', 2); L('2s', 'stables', 1); L('3s', 'well', 1); hBlocksBuild();
  const need = hWorkKeys().reduce((a, k) => a + hWant(HS.lots[k]), 0) + hPostWant().reduce((a, w) => a + w[2], 0) + BALANCE_CONFIG.village.posts.spare;
  while (HS.folk.length < need) hFolkCome();
  for (const f of HS.folk) { f.x = f.px = hMid() + (Math.random() - .5) * 200; f.y = f.py = f.lane; if (f.st === 'come') f.st = f.job ? 'start' : 'idle'; }
  hAssign(); for (let i = 0; i < 150; i++) tick(); HVIL.fest = 0; HS.life.fest = 0; HS.life.next = 1e9; HS.life.ev = null; return [need, HS.folk.length]; })()""")
print('the town:', o)

# ---------------- the trades ----------------
o = t.js("""(() => { const F = HS.folk, tr = F.map(f => hTradeOf(f)), named = ['woodcutter', 'quarryman', 'blacksmith', 'herbalist', 'innkeeper', 'scribe', 'watchman', 'beastkeeper'];
  const coats = new Set(named.map(n => HLOOK[n].cut + HLOOK[n].C)), hats = named.filter(n => typeof HHAT[n] === 'function'), S0 = SK[20], sc = hTradeSk(20, 'scribe'), bs = hTradeSk(20, 'blacksmith');
  return [named.filter(n => !tr.includes(n)), coats.size, hats.length, sc.torso.height > S0.torso.height, bs.arm === S0.hand, F.filter(f => f.job || f.post).every(f => hTradeOf(f))]; })()""")
t.check('the town at its trades: a woodcutter, a quarryman, a blacksmith, an herbalist, an innkeeper, a scribe, a watchman, a beastkeeper', o[0] == [] and o[5], o)
t.check('each trade in a coat and a hat of its own (the scribe in a long robe, the smith bare-armed in a leather apron)', o[1] == 8 and o[2] == 8 and o[3] and o[4], o)
o = t.js("""(() => { const K = Object.keys(BALANCE_CONFIG.village.traits), F = HS.folk, tips = F.map(f => hFolkTip(f));
  return [F.every(f => K.includes(hTraitOf(f))), new Set(F.map(f => hTraitOf(f))).size, F.every(f => hTraitOf({ n: f.n }) === hTraitOf(f)), tips.every((L, i) => L[1][0].endsWith(hTraitOf(F[i])) && L[2][0].length > 8), tips[0].map(l => l[0])]; })()""")
t.check('each has a turn of mind, the same for the same name, and the tip over them says it and what it does', o[0] and o[1] >= 3 and o[2] and o[3], o)

# ---------------- the posts ----------------
o = t.js("""(() => { const S = HS, posted = S.folk.filter(f => f.post).map(f => S.lots[f.post].k).sort();
  return [posted, hWorkKeys().every(k => hWorkers(k) >= hWant(S.lots[k])), S.folk.filter(f => !f.job && !f.post).length, BALANCE_CONFIG.village.posts.spare]; })()""")
t.check('the posts are kept by those the yards can spare, one kept free besides: the tavern, the herb garden, both towers, the pens, the council', o[0] == ['apothecary', 'council', 'kennel', 'tavern', 'tower', 'tower'] and o[1] and o[2] == o[3], o)
o = t.js("""(() => { const S = HS, inn = S.folk.find(f => f.post && S.lots[f.post].k === 'tavern'), spare = S.folk.find(f => !f.job && !f.post), all = S.folk;
  S.folk = all.filter(f => f !== inn && f !== spare); hAssign(); const r = [S.folk.filter(f => f.post).map(f => S.lots[f.post].k).sort(), S.folk.filter(f => !f.job && !f.post).length];
  S.folk = all; hAssign(); return r.concat([S.folk.filter(f => f.post).map(f => S.lots[f.post].k).sort()]); })()""")
t.check('two fewer to spare, the innkeeper one of them: the last posts go without and the first are kept (someone else takes the tavern)', o[0] == ['apothecary', 'tavern', 'tower', 'tower'] and o[1] == 1, o)
t.check('and with them back, every post is kept again', o[2] == ['apothecary', 'council', 'kennel', 'tavern', 'tower', 'tower'], o)
o = t.js("""(() => { const S = HS, tw = Object.keys(S.lots).filter(k => S.lots[k].k === 'tower').sort(), T = HTECH.find(q => q.tier === 1);
  const now = () => ({ come: hComeK(), days: hResearchDays(T), food: hTrainFood(2), time: hTrainT(2), reach: tw.map(k => hWatchK(k)) }), on = now();
  const was = S.folk.map(f => f.post); for (const f of S.folk) f.post = null; const off = now(); S.folk.forEach((f, i) => f.post = was[i]); return [on, off, BALANCE_CONFIG.village.posts]; })()""")
P = o[2]
t.check('an innkeeper at the tavern door: wanderers come sooner', abs(o[0]['come'] / o[1]['come'] - (1 - P['inn']['come'])) < .001, o[:2])
t.check("a scribe at the council hall's door: it learns faster", abs(o[1]['days'] / o[0]['days'] - (1 + P['scribe']['k'])) < .001, o[:2])
t.check("a watchman at a tower's foot: its bow reaches further", all(r >= 1 + P['watch']['range'] - 1e-9 for r in o[0]['reach']) and o[1]['reach'] == [1, 1], o[:2])
t.check('a beastkeeper at the pens: training takes less food and less time', o[0]['food'] < o[1]['food'] and o[0]['time'] < o[1]['time'], o[:2])
o = t.js("""(() => { const S = HS, st = BALANCE_CONFIG.village.posts.staff, keep = st.apothecary, salve = () => { S.works.salveDay = -1; S.gear.salve = 0; G.clock = .1; for (let i = 0; i < 70; i++) tick(); return S.gear.salve; };
  const a = salve(); st.apothecary = [0, 0, 0]; hAssign(); const b = salve(); st.apothecary = keep; hAssign(); return [a, b, hSalveLv()]; })()""")
t.check('an herbalist in the herb garden puts by a salve each morning, as only the apothecary did before', o == [1, 0, 1], o)
o = t.js("""(() => { G.clock = .25; const S = HS, seen = {}, words = {}; for (let i = 0; i < 1600; i++) { tick(); if (i % 200 === 0) render(1); for (const f of S.folk) { if (!f.post || f.st !== 'post') continue; const k = S.lots[f.post].k; (seen[k] = seen[k] || new Set()).add(f.in ? 'in' : f.act); words[k] = hFolkNow(f, null); } }
  const r = {}, marks = {}; for (const k in seen) r[k] = [...seen[k]]; for (const f of S.folk) if (f.post && f.st === 'post' && !f.in) { const k = S.lots[f.post].k; (marks[k] = marks[k] || []).push(hMarkOf(f)); }
  return [r, words, HVIL.ppl.some(e => e.k === 'inn'), marks]; })()""")
s = o[0]
t.check('by day the herbalist tends the herb beds, the scribe keeps the books, the beastkeeper feeds the pens, the innkeeper sweeps the step and keeps the door',
        'tend' in s.get('apothecary', []) and ('in' in s.get('council', []) or 'read' in s.get('council', [])) and 'feed' in s.get('kennel', []) and ('sweep' in s.get('tavern', []) or 'host' in s.get('tavern', [])), o)
t.check("and says so in the tip; their sign is work's (a watchman's, the watch's); the innkeeper of old is not out as well",
        all(isinstance(w, str) and w for w in o[1].values()) and all(set(v) == ({'watch'} if k == 'tower' else {'work'}) for k, v in o[3].items()) and not o[2], [o[3], o[2]])
# (an ordinary night: the first one's wolves would ring the bell and send everyone into the keep for a while)
o = t.js("""(() => { HS.told.night1 = 2; G.clock = .76; const S = HS, tw = f => f.post && S.lots[f.post].k === 'tower' && f.st === 'post'; let watch = 0, lan = 0, mark = null;
  for (let i = 0; i < 1600; i++) { tick(); if (i % 100 === 0) render(1); for (const f of S.folk) if (tw(f)) { if (f.act === 'keepwatch') { watch = 1; mark = hMarkOf(f); } if (hLanternOn(f)) lan = 1; } }
  return [watch, lan, mark, S.folk.filter(f => f.post && S.lots[f.post].k === 'tower').map(f => hFolkNow(f, null))]; })()""")
t.check("through the night a watchman keeps each tower's foot, a lantern in hand, the watch's sign over them", o[0] and o[1] and o[2] == 'watch', o)

# ---------------- homes, comfort, how hard they work ----------------
o = t.js("""(() => { const S = HS; G.clock = .3; for (let i = 0; i < 240; i++) tick(); const beds = k => hDef(S.lots[k]).beds + (S.lots[k].k === 'house' && hTech('charter') ? 2 : 0), used = {};
  let cap = 0; for (const k in S.lots) { const L = S.lots[k]; if (L.lv > 0 && (L.k === 'house' || L.k === 'keep') && hDef(L).beds) cap += beds(k); } for (const f of S.folk) if (f.home) used[f.home] = (used[f.home] || 0) + 1;
  const homes = S.folk.map(f => f.home).join(); for (let i = 0; i < 600; i++) tick(); return [S.folk.filter(f => f.home).length, Math.min(cap, S.folk.length), Object.keys(used).filter(k => used[k] > beds(k)), homes === S.folk.map(f => f.home).join()]; })()""")
t.check('a bed each under a roof, as far as the homes and the keep go, none over full; and each keeps theirs', o[0] == o[1] and o[2] == [] and o[3], o)
o = t.js("""(() => { const S = HS, hk = '-1n', [dx, dy] = hHomeDoor(hk), C = BALANCE_CONFIG.village.comfort, M = C.mood, a = hComfort(hk, null);
  S.lots.wt = { k: 'well', lv: 1, up: 0, b: 0, seed: 5, acc: 0, x: dx + 40, y: dy + 60 }; const b = hComfort(hk, null); delete S.lots.wt;
  const rough = hComfort(null, null), f = S.folk.find(f => f.home), c = hComfort(f.home, f)[0], m = hMoodOf(f);
  return [b[0] - a[0], C.well, b[1].map(p => p[0]).includes('a well near'), rough[1].map(p => p[0]), [c, HMOOD[m], m === (c < M[0] ? 0 : c < M[1] ? 1 : c < M[2] ? 2 : 3)], hTownMood()]; })()""")
t.check('a well near the door makes a home the more comfortable; sleeping rough, the less; and mood goes by comfort', abs(o[0] - o[1]) < .01 and o[2] and 'no bed under a roof' in o[3] and o[4][2] and o[5][0] in ('glum', 'settled', 'content', 'happy'), o)
o = t.js("""(() => { const S = HS, C = BALANCE_CONFIG.village.comfort, ys = hWorkKeys().map(k => S.lots[k]); hVkTick();
  const same = ys.filter(L => L.vk).every(L => { const F = S.folk.filter(f => S.lots[f.job] === L), v = Math.round(F.reduce((a, f) => a + (1 + hTraitWork(f, L.k)) * hHomeK(f), 0) / F.length * 1000) / 1000; return Math.abs(v - L.vk) < .002; });
  const hk = S.folk.map(f => hHomeK(f)), keep = ys.map(L => L.vk); ys.forEach(L => L.vk = 9); const most = ys.map(L => hWorkK(L) / ((hRecipe(L) && hRecipe(L).k) || 1) / (L.k === 'farm' ? hTraitK('field') : 1) / hManyK(L.k)); ys.forEach((L, i) => { L.vk = keep[i]; if (L.vk === undefined) delete L.vk; });
  return [same, ys.filter(L => L.vk).length, Math.min(...hk) >= C.workMin && Math.max(...hk) <= C.workMost, Math.max(...most), BALANCE_CONFIG.econ.yieldMost]; })()""")
t.check('each yard works as hard as its hands are content at home, and their turns of mind (never past the most, all told, but for what a lowland adds to its fields and what more of a kind add to each other)', o[0] and o[1] >= 3 and o[2] and o[3] <= o[4] + 1e-9, o)

# ---------------- supper, and lanterns ----------------
o = t.js("""(() => { HVIL.fest = 0; G.clock = BALANCE_CONFIG.village.supper.from + .004; const S = HS; let sup = 0, eat = 0; const words = new Set();
  for (let i = 0; i < 2000; i++) { tick(); if (i % 100 === 0) render(1); sup = Math.max(sup, S.folk.filter(f => f.sup).length); eat = Math.max(eat, S.folk.filter(f => hEating(f)).length); for (const f of S.folk) { const w = hFolkNow(f, null); if (w && w.startsWith('at supper')) words.add(w); } }
  G.clock = .71; for (let i = 0; i < 200; i++) tick(); return [sup, eat, [...words], S.folk.filter(f => f.sup).length]; })()""")
t.check('late in the day the yards and the posts kept by day stop, and the town eats together, round the hearth or at the tavern door', o[0] >= 4 and o[1] >= 4 and len(o[2]) >= 1, o)
t.check('and when supper is over they are off home', o[3] == 0, o)
o = t.js("""(() => { G.clock = .7; let lan = 0, held = 0; for (let i = 0; i < 1200; i++) { tick(); if (i % 40 === 0) { render(1); held = Math.max(held, HS.folk.filter(f => f.lx !== null && f.lx !== undefined && !f.in && !f.out).length); } lan = Math.max(lan, HS.folk.filter(f => hLanternOn(f)).length); }
  return [lan, held]; })()""")
t.check('after dark whoever is about has a lantern in hand, and it is drawn there', o[0] >= 2 and o[1] >= 1, o)

# ---------------- the beasts ----------------
o = t.js("""(() => { G.clock = .3; for (let i = 0; i < 60; i++) tick(); const B = BALANCE_CONFIG.village.beasts, n = k => HANIM.list.filter(a => a.k === k).length, lv = k => HS.lots[k].lv - 1;
  const homes = Object.keys(HS.lots).filter(k => HS.lots[k].k === 'house' && HS.lots[k].lv > 0).length; render(1);
  return [[n('hen'), B.hens[lv('-2s')]], [n('pig'), B.pigs[lv('-2s')]], [n('sheep'), B.sheep[lv('-2s')]], [n('horse'), B.horses[lv('2s')]], [n('dog'), Math.min(B.dogs, Math.floor(homes / B.dogPer))]]; })()""")
t.check('hens and a pig before the field, horses before the stables, a dog for every two homes', all(a == b for a, b in o) and o[0][0] > 0 and o[3][0] > 0 and o[4][0] > 0, o)
# (the hearth's own dog is away meanwhile: it and the dogs of the homes bark by turns, 56-fireside.js)
o = t.js("""(() => { HSIDE.dog = null; HSIDE.wait = 1e9; const d = HANIM.list.find(a => a.k === 'dog'), u = HU.cmd; u.x = u.px = d.x; u.y = u.py = d.y + 24; const h = hHusk(d.x + 110, d.y + 6, 1); let bark = 0, woof = 0;
  for (let i = 0; i < 100; i++) { tick(); if (d.bark > 0) bark = 1; if (TOWN.pops.some(p => p.text === 'WOOF')) woof = 1; } hHit(null, h, 9999);
  let i = 0; for (; i < 3000 && (HDEF.on || HWD.danger); i++) tick(); for (let k = 0; k < 200; k++) tick();
  const acts = []; d.bark = 0; hAnimNear((x, y, r, q) => acts.push(q)); const a = acts.find(q => q.label === 'pat the dog'); if (a) a.act(); return [bark, woof, !!a, d.pat > 0, i < 3000]; })()""")
t.check('a dog barks at whatever of the wild comes near, and the warden can give it a pat', o[0] and o[1] and o[2] and o[3], o)

# ---------------- who comes up the road ----------------
ARRIVE = "(() => { let i = 0; for (; i < 2400 && !HVIL.ppl.some(e => e.k === 'visit' && e.st === 'wait'); i++) tick(); render(1); return i < 2400; })()"
t.js("(() => { for (const r of HRES) HS.stock[r] = Math.min(80, Math.floor(hCap() / 2)); G.clock = .2; const ev = hEvStart('peddler'); ev.deals = [0, 1, 5]; ev.done = [0, 0, 0]; })()")
came = t.js(ARRIVE)
o = t.js("""(() => { const S = HS, ev = S.life.ev, near = []; hEvNear((x, y, r, q) => near.push(q.label)); hEvAsk(); const A = TOWN.ask, opts = A.opts.map(q => [q[0], !!q[2]]);
  const f0 = S.stock.food, i0 = S.stock.iron; A.opts[0][1](); const B = TOWN.ask, r0 = (S.witch.bag.root | 0); B.opts[2][1](); const C = TOWN.ask;
  return [near, A.title, opts, f0 - S.stock.food, S.stock.iron - i0, B && B.title, B && B.opts.map(q => [q[0], !!q[2]]), (S.witch.bag.root | 0) - r0, ev.done, HVIL.ppl.filter(e => e.k === 'visit' && e.cart && !e.gone).length, C && C.opts.map(q => !!q[2])]; })()""")
t.check('a peddler comes up the road with a handcart and waits in the street for the warden to speak with', came and 'speak with the peddler' in o[0] and o[1] == 'A PEDDLER' and o[9] == 1, o)
t.check('a bargain: paid for and into the store, and the talk again with that one struck off; a mandrake root goes into the satchel', o[3] == 22 and o[4] == 4 and o[6][0] == ['4 IRON', True] and o[7] == 1 and o[8] == [1, 0, 1], o)
o = t.js("(() => { const S = HS; TOWN.ask = null; S.life.ev.end = worldDays() - .01; for (let i = 0; i < 40; i++) tick(); const e = HVIL.ppl.find(e => e.k === 'visit' && e.ev === 'peddler'); return [S.life.ev, e ? e.st : 'gone']; })()")
t.check('at the end of the day the peddler goes on down the road', o[0] is None and o[1] in ('home', 'gone'), o)
o = t.js("""(() => { const S = HS; S.lots['-7n'] = { k: 'house', lv: 4, up: 0, b: 0, seed: 5, acc: 0 }; delete S.ruins['-7n']; G.clock = .2; const ev = hEvStart('refugees'); ev.n = 2; hEvSpawn(); return hBeds() - S.folk.length - S.army.length; })()""")
room = o
came = t.js(ARRIVE)
o = t.js("""(() => { const S = HS; hEvAsk(); const A = TOWN.ask, n0 = S.folk.length; A.opts[0][1](); const nu = S.folk.slice(n0).map(f => [f.n, f.st]); for (let k = 0; k < 600; k++) tick();
  return [A.title, A.opts.map(q => [q[0], !!q[2]]), S.folk.length - n0, nu, S.life.ev, S.folk.slice(n0).map(f => f.st)]; })()""")
t.check('refugees off the burned farms: taken in, they come to stay, as many as there are beds for', came and o[0] == 'REFUGEES' and o[1][0] == ['TAKE THEM IN', False] and o[2] == min(2, room) and o[4] is None, [room, o])
t.js("(() => { G.clock = .2; hEvStart('refugees'); })()"); came = t.js(ARRIVE)
o = t.js("""(() => { const S = HS, ev = S.life.ev, R = BALANCE_CONFIG.village.events.refugees; hEvAsk(); const f0 = S.stock.food, r0 = S.renown, A = TOWN.ask; A.opts[1][1]();
  return [A.opts[1][0], f0 - S.stock.food, R.bread * ev.n, S.renown - r0, Math.round(R.renown * hRenownK()), S.life.ev]; })()""")
t.check('or given bread for the road: the food goes, and the realm hears of it', came and o[0] == 'BREAD' and o[1] == o[2] and o[3] == o[4] and o[3] > 0 and o[5] is None, o)
# nobody comes in under a name that somebody here has: not a soldier's, nor that of one lately dead. (All names but two are a
# soldier's here, and of those two one is on a fresh grave when the sellsword rides in)
o = t.js("""(() => { const S = HS, A0 = S.army, F0 = S.folk.slice(), D0 = S.fallen, out = []; S.folk = []; hTies();
  const all = HNAMES.slice(2).map((n, i) => ({ id: 9000 + i, n, sk: 20, c: 'bow', xp: 0, hp: 1, sq: 0, tr: 0, k: 0, w: 0, u: null, aw: 0 }));
  G.clock = .2; const ev = hEvStart('refugees'); ev.n = 2; hEvSpawn(); S.army = all.slice(); hEvTakeIn(2); out.push(S.folk.map(f => f.n).sort());
  S.folk = []; S.fallen = [[HNAMES[0], 20, 'x', 1, '', '']]; for (let i = 0; i < 8; i++) { S.army = all.slice(); hRealmSellsword(); out.push(S.army[S.army.length - 1].n); }
  S.army = A0; S.folk = F0; S.fallen = D0; hAssign(); return [out, HNAMES.slice(0, 2).sort(), HNAMES[1], OOPS.n]; })()""")
t.check('refugees and sellswords come in under names nobody here has', o[0][0] == o[1] and all(n == o[2] for n in o[0][1:]) and o[3] == 0, o)

t.js("(() => { HVIL.fest = 0; HS.life.fest = 0; G.clock = .2; hEvStart('festival'); })()"); came = t.js(ARRIVE)
o = t.js("""(() => { const S = HS, F = BALANCE_CONFIG.village.events.festival; hEvAsk(); const A = TOWN.ask, f0 = S.stock.food, w0 = S.stock.wood, r0 = S.renown; A.opts[0][1](); const f = S.folk.find(f => f.home);
  return [A.title, f0 - S.stock.food, F.cost.food, w0 - S.stock.wood, F.cost.wood, S.renown - r0, HVIL.fest > 0, S.life.fest === hTownDay(), hComfort(f.home, f)[1].map(p => p[0]).includes('the festival still talked of')]; })()""")
t.check('the crier asks for a Hearth Festival: held, it is paid for, the fire is a feast, and the realm hears of it', came and o[0] == 'A HEARTH FESTIVAL' and o[1] == o[2] and o[3] == o[4] and o[5] > 0 and o[6], o)
t.check('and every home is the happier for it for days', o[7] and o[8], o)
o = t.js("(() => { HVIL.fest = 0; const ok = hLearn('familiar', 'a test', true); return [ok, hWitchOn(), hEvCan('stranger')]; })()")
t.check('no hooded stranger comes at dusk: there are no spells, so nobody has the craft (16-hearth/63-calm.js)', o == [False, False, False], o)
# (what hunts the warden out in the country is nothing to the street: only a raid, the bell, or a foe in the town itself clears it)
o = t.js("""(() => { const S = HS, u = HU.cmd, m = hMid(), x0 = u.x, y0 = u.y; for (const q of HU.list) if (q.team !== 0) q.gone = true; HVIL.fest = 0; TOWN.ask = null; S.fire = Math.max(3, S.fire); G.clock = .2; hEvStart('peddler'); for (let i = 0; i < 60; i++) tick();
  let at = null; for (let r = 1200; r < 2600 && !at; r += 60) for (let a = 0; a < 24; a++) { const x = m + Math.cos(a / 12 * Math.PI) * r, y = 184 + Math.sin(a / 12 * Math.PI) * r * .7; if (hInCountry(x, y, 120) && !hInTown(x - m, y) && hKindAt(x, y) === HK.grass && !hFree(x, y, 8, 0) && !hFree(x + 90, y, 8, 0)) { at = [x, y]; break; } } if (!at) return 'no ground';
  u.x = u.px = at[0]; u.y = u.py = at[1]; u.mx = null; u.path = null; u.inv = 1e6; const w = hBeastUnit('wolf', at[0] + 90, at[1], 1); let d = 0; for (let i = 0; i < 90; i++) { tick(); if (HWD.danger) d++; }
  const r = [d > 20, !!S.life.ev, hVilMarket(), HVIL.ppl.filter(e => e.k === 'visit' && !e.gone && e.st !== 'home').length]; for (const q of HU.list) if (q.team !== 0) q.gone = true; u.inv = 0; u.x = u.px = x0; u.y = u.py = y0; for (let i = 0; i < 40; i++) tick(); return r; })()""")
t.check('a wolf met far out in the country empties no street: the market goes on, and the peddler waits', o == [True, True, True, 1], o)
o = t.js("""(() => { const S = HS; TOWN.ask = null; G.clock = .2; hEvStart('peddler'); for (let i = 0; i < 200; i++) tick(); const r = S.rivals[0]; r.cd = 0; r.truce = 0; delete HU.truce[3]; S.raid = null;
  const R = hRaidStart(undefined, 0); if (!R) return 'no raid'; for (const g of R.groups) { g.wait = 0; g.x = hGateX(g.side) + g.side * 240; g.y = 184; g.pi = g.pts.length; }
  let i = 0, on = -1; for (; i < 2400 && S.life.ev; i++) { tick(); if (on < 0 && (hRaidOn() || HWD.danger || HDEF.on)) on = i; } const gone = !S.life.ev, left = HVIL.ppl.filter(e => e.k === 'visit' && !e.gone && e.st !== 'home').length;
  for (const u of HU.list) if (u.team >= 3 && hAlive(u)) hHit(null, u, 9999); S.raid = null; hTruce(r, 60); let k = 0; for (; k < 3000 && (HDEF.on || hRaidOn() || HWD.danger); k++) tick(); return [gone, i - on, left, k < 3000]; })()""")
t.check('whoever is in the street is gone as soon as the fighting starts', o != 'no raid' and o[0] and 0 <= o[1] <= 2 and o[2] == 0, o)
o = t.js("""(() => { const L = HS.life, E = BALANCE_CONFIG.village.events; HS.day = Math.max(HS.day | 0, 6); L.ev = null; L.next = hTownDay(); L.nk = 'peddler'; G.clock = .1; for (let i = 0; i < 70 && !L.ev; i++) tick();
  return [L.ev && L.ev.k, L.next - hTownDay(), E.gap]; })()""")
t.check('and someone comes up the road on their own once it is time, the next some days after', o[0] == 'peddler' and o[2][0] <= o[1] <= o[2][1], o)

# ---------------- the decorations ----------------
# (the nearest spot for a kind, and for others at offsets from it; ground with no trees to fell before any that has)
FIND = """(([kind, px, py, most, also]) => { let best = null, bd = 1e9; for (let y = py - most; y <= py + most; y += 8) for (let x = px - most; x <= px + most; x += 8) {
  const g = hGridAt(kind, x, y, 5); if (hFreeWhy(kind, g[0], g[1], { seed: 5 })) continue; let d = Math.hypot(g[0] - px, g[1] - py) + (HFREE.chk.fell.length ? 600 : 0); if (d >= bd) continue;
  if (also && also.some(([k, ox, oy]) => { if (hFreeWhy(k, g[0] + ox, g[1] + oy, { seed: 5 })) return true; if (HFREE.chk.fell.length) d += 600; return false; })) continue; if (d < bd) { best = [g[0], g[1]]; bd = d; } } return best; })"""
o = t.js("""(() => { const S = HS, F = FIND, hk = '-2n', [dx, dy] = hHomeDoor(hk), out = {}, c0 = hComfort(hk, null), cell = BALANCE_CONFIG.build.cell; for (const r of HRES) S.stock[r] = Math.min(80, Math.floor(hCap() / 2));
  for (const kind of ['flowers', 'seat', 'waypost', 'banner', 'firebowl']) { const g = F([kind, dx, dy + 50, 200]); if (!g) { out[kind] = 'no room'; continue; }
    const D = BALANCE_CONFIG.village.decor[kind], s0 = Object.assign({}, S.stock), k = hBuildAt(kind, g[0], g[1], 5); if (!k) { out[kind] = 'refused'; continue; }
    const L = S.lots[k]; L.lv = 1; L.up = 0; S.queue = S.queue.filter(q => q !== k); out[kind] = [Object.keys(D.cost).every(r => s0[r] - S.stock[r] === D.cost[r]), Math.round(Math.hypot(g[0] - dx, g[1] - dy))]; }
  hBlocksBuild(); for (let i = 0; i < 30; i++) tick(); render(1);
  return [out, c0[0], hComfort(hk, null), hDecorNear(dx, dy, BALANCE_CONFIG.village.comfort.r), BALANCE_CONFIG.village.comfort.decorMost]; })()""".replace('FIND', FIND))
t.check('a flowerbed, a bench, a signpost, a banner and a fire bowl, each paid for and put down by a home', all(isinstance(v, list) and v[0] for v in o[0].values()) and len(o[0]) == 5, o)
dec = [p for p in o[2][1] if p[0] == 'flowers and such about it']
t.check('and the home among them is the happier for them (to a point)', len(dec) == 1 and abs(dec[0][1] - min(o[4], o[3])) < .01 and o[2][0] > o[1], o)
o = t.js("""(() => { const S = HS, c = BALANCE_CONFIG.build.cell, [dx, dy] = hHomeDoor('-1n'), g = FIND(['paling', dx, dy + 60, 320, [['paling', c, 0], ['paling', 2 * c, 0], ['drywall', 3 * c, 0], ['seat', c, c], ['flowers', c, -c], ['lamp', 2 * c, c]]]); if (!g) return null;
  for (const r of HRES) S.stock[r] = Math.min(80, Math.floor(hCap() / 2));
  const ks = [0, 1, 2].map(i => hBuildAt('paling', g[0] + i * c, g[1], 5)), w = hBuildAt('drywall', g[0] + 3 * c, g[1], 5), s = hBuildAt('seat', g[0] + c, g[1] + c, 5), f = hBuildAt('flowers', g[0] + c, g[1] - c, 5);
  for (const k of [...ks, w, s, f]) if (k) { S.lots[k].lv = 1; S.lots[k].up = 0; } S.queue = S.queue.filter(q => S.lots[q] && S.lots[q].lv < 1); hBlocksBuild();
  const B = [...ks, w].map(k => HC.blocks.find(b => b.lot === k)).filter(Boolean); let joined = B.length === 4; for (let i = 0; i < 3 && joined; i++) joined = B[i].x1 >= B[i + 1].x0 - .01;
  const lamp = hFreeWhy('lamp', g[0] + 2 * c, g[1] + c, { seed: 5 }), bed = hFreeWhy('flowers', g[0] + 2 * c, g[1] + c, { seed: 5 }); render(1);
  return [ks.every(Boolean), !!w, !!s, !!f, joined, lamp, bed]; })()""".replace('FIND', FIND))
t.check('fence lengths and a dry-stone wall side by side, a bench right in front and flowers right behind: decorations stand shoulder to shoulder', bool(o) and o[0] and o[1] and o[2] and o[3] and o[6] == '', o)
t.check('the lengths join into one run that feet go round; anything else keeps the step before them clear', bool(o) and o[4] and o[5].startswith('too close to the'), o)

# ---------------- paving ----------------
o = t.js("""(() => { const S = HS, P = BALANCE_CONFIG.village.pave, hk = '-1n', [dx, dy] = hHomeDoor(hk), o = hTileOf(dx, dy + 6), x = hTileX(o), y = hTileY(o), q = hWearQ(o);
  S.stock.stone = 50; const c0 = hComfort(hk, null)[1].map(p => p[0]), w0 = hWearLv(o), why0 = hPaveWhy(o), n0 = S.life.pave.length;
  const a = hPaveAt(x, y), after = [S.stock.stone, hWearLv(o), HFREE.wk[q], S.life.pave.length - n0, hPaved(o)], c1 = hComfort(hk, null)[1].map(p => p[0]), again = hPaveAt(x, y);
  const b = hPaveAt(x, y, true), lifted = [S.stock.stone, hWearLv(o) === w0, HFREE.wk[q] !== 3, hPaved(o)]; hPaveAt(x, y);
  return [why0, a, after, c0.includes('paving to the door'), c1.includes('paving to the door'), again, b, lifted, BALANCE_CONFIG.paths.speed[2]]; })()""")
t.check('a square of ground paved: a stone from the store, and walked as a path is (quicker underfoot)', o[0] == '' and o[1] == 1 and o[2] == [49, 2, 3, 1, True] and o[5] == 0 and o[8] > 1, o)
t.check('a home paved to its door is the more comfortable for it', not o[3] and o[4], o)
t.check('lifted again, its stone comes back and the ground is as it was', o[6] == 1 and o[7] == [50, True, True, False], o)
o = t.js("""(() => { const C = HC, S = HS; let tree = -1, out = -1; for (let o = 0; o < C.k.length && (tree < 0 || out < 0); o++) { if (hWearQ(o) < 0) continue; const x = hTileX(o), y = hTileY(o);
    if (tree < 0 && C.k[o] === HK.wood && hOnClaim(x, y)) tree = o; if (out < 0 && C.k[o] === HK.grass && !hOnClaim(x, y)) out = o; }
  let set = -1; if (tree < 0) for (let o = 0; o < C.k.length && set < 0; o++) if (hWearQ(o) >= 0 && C.k[o] === HK.grass && hOnClaim(hTileX(o), hTileY(o)) && !hPaveWhy(o)) set = o;   /* (in a grassy country the light has left none there: one is stood for the asking) */
  if (set >= 0) C.k[tree = set] = HK.wood; const f = Object.keys(S.lots).find(k => S.lots[k].k === 'flowers'), L = S.lots[f], under = hTileOf(L.x, L.y - 12), old = hLotAt('-6n'), oldT = hTileOf(old[0], old[1] - 14);
  const s0 = S.stock.stone; S.stock.stone = 0; const open = hTileOf(hHomeDoor('-6n')[0], hHomeDoor('-6n')[1] + 6), poor = hPaveWhy(open); S.stock.stone = s0;
  const told = tree >= 0 ? hPaveWhy(tree) : 'none found'; if (set >= 0) C.k[set] = HK.grass; return [told, out >= 0 ? hPaveWhy(out) : 'none found', hPaveWhy(under), hPaveWhy(oldT), poor]; })()""")
t.check('not over trees, past the land, under a building (of the old street too), or without the stone', o == ['trees stand there: clear them first', 'outside the land', 'something stands there', 'something stands there', 'not enough stone'], o)

# ---------------- in BUILD ----------------
t.js("(() => { const u = HU.cmd, d = hHomeDoor('-6n'); u.x = u.px = d[0]; u.y = u.py = 186; TOWN.snap = 1; for (let i = 0; i < 40; i++) tick(); render(1); render(1); })()")
t.key('KeyB'); t.step(2)
kinds = ['pave', 'flowers', 'seat', 'paling', 'drywall', 'waypost', 'banner', 'firebowl']
seen, at = set(), None
for sc in range(0, 40):
    t.js("UI.scroll = %d; render(1); render(1)" % sc)
    tags = dict((q[0], q[1:]) for q in t.tags())
    seen |= set(k for k in tags if k.startswith('btn:build '))
    if at is None and 'btn:build pave' in tags:
        at = tags['btn:build pave']
        break_at = sc
    if all('btn:build ' + k in seen for k in kinds) and at:
        break
t.check('BUILD has THE VILLAGE: paving and every decoration', all('btn:build ' + k in seen for k in kinds), sorted(seen))
if at:
    t.js("UI.scroll = %d; render(1); render(1)" % break_at)
    at = dict((q[0], q[1:]) for q in t.tags()).get('btn:build pave')
    t.pg.mouse.move(at[0], at[1]); t.click(at[0], at[1])
SCR = "(([x, y]) => { const r = cv.getBoundingClientRect(); return [(x - TOWN.vl) * TOWN.z * r.width / cv.width + r.left, (y - TOWN.vt) * TOWN.z * r.height / cv.height + r.top]; })"
# (three squares in a row along the street before the home, none paved yet)
row = t.js("""(() => { const d = hHomeDoor('-6n'), o0 = hTileOf(d[0] - 40, d[1] + 22), out = []; for (let i = 0; i < 6 && out.length < 3; i++) { const o = o0 + i; if (!hPaved(o) && !hPaveWhy(o)) out.push([hTileX(o), hTileY(o)]); else out.length = 0; } return out; })()""")
n0 = t.js("HS.life.pave.length")
inhand = t.js("TOWN.place && TOWN.place.k")
if len(row) == 3:
    p = [t.js(SCR + "(%s)" % json.dumps(q)) for q in row]
    t.pg.mouse.move(p[0][0], p[0][1]); t.js("render(1)"); t.pg.mouse.down(); t.js("render(1)")
    for q in p[1:]:
        t.pg.mouse.move(q[0], q[1], steps=3); t.js("render(1); render(1)")
    t.pg.mouse.up(); t.js("render(1)")
n1 = t.js("HS.life.pave.length")
t.check('PAVE THE GROUND in hand, a press and a drag along the street lays a square at a time', inhand == 'pave' and len(row) == 3 and n1 - n0 == 3, [inhand, row, n0, n1])
if len(row) == 3:
    t.pg.mouse.click(p[1][0], p[1][1], button='right'); t.js("render(1)")
n2 = t.js("[HS.life.pave.length, !!TOWN.place]")
t.check('the right button lifts one again, and it is still in hand', n2 == [n1 - 1, True], n2)
t.key('Escape'); t.step(2)
t.check('Escape puts it away', t.js("TOWN.place") is None, t.js("TOWN.place"))
t.js("closeUI(); render(1)")

# ---------------- kept with the town ----------------
t.js("(() => { G.clock = .2; hEvStart('peddler'); })()"); t.js(ARRIVE); t.step(4); t.js("G.dirty = true")
AT = "(() => { const e = HVIL.ppl.find(e => e.k === 'visit' && !e.gone); return e ? [Math.round(e.x - hMid()), Math.round(e.y), e.st, e.face, HS.life.ev.told] : null; })()"
KEPT = """JSON.stringify([HS.life.pave.slice().sort(), HS.life.ev && HS.life.ev.k, HS.life.next, HS.life.fest, Object.keys(HS.lots).filter(k => HB[HS.lots[k].k] && HB[HS.lots[k].k].decor).length,
  HS.folk.map(f => f.n + ':' + hTraitOf(f) + ':' + (f.post || '')).join()])"""
a = t.js(KEPT); at0 = t.js(AT)
t.pg.wait_for_timeout(1500); t.reload(); t.step(3)
b = t.js(KEPT); at1 = t.js(AT)
t.check('who was waiting in the street is standing there still when the town is opened again (before: walked in anew from the road)', at0 and at1 and at0[2] == 'wait' and at1[2:] == at0[2:] and abs(at1[0] - at0[0]) <= 2 and abs(at1[1] - at0[1]) <= 2, [at0, at1])
o = t.js("(() => { for (let i = 0; i < 900; i++) tick(); render(1); const q = HFREE.pave.size, w = [...HFREE.pave].every(q => HFREE.wk[q] === 3); return [q, w, HVIL.ppl.some(e => e.k === 'visit' && e.ev === 'peddler' && !e.gone)]; })()")
t.check('the paving, the decorations, who keeps which post and who is in the street are all kept with the town, and read back', a == b and o[1] and o[2] and o[0] == len(json.loads(a)[0]), [a == b, o])

# ---------------- the test's own reload, when the browser loses what the page wrote ----------------
# (tests/helpers/hearth.py load_again. The browser the tests use keeps a page's storage in memory, and on a busy computer
# it now and then loses all of it in a reload. What is put back then must be what the page wrote as it was left, the save
# of that moment among it. A copy from just before the page was left brought back the town of the save before, once, in
# a run of the whole suite: the two checks above failed on it)
w0 = t.js("(() => { HS.stock.wood = Math.floor(HS.stock.wood) + 37; G.dirty = true; return HS.stock.wood; })()")
t.reload(lose=True)
w1 = t.js("HS.stock.wood")
t.check('a reload in which the test browser loses its storage still brings back the town as it was left, not the save before it', abs(w1 - w0) < 1, [w0, w1])
t.done()
