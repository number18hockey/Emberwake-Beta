# the fireside (16-hearth/56-fireside.js): what makes the fire home. The dog that comes in along the road once it is lit,
# the logs and the kettle, the folk who sit about it, stir the pot and tell a story, the bedrolls of those with no bed, the
# welcome when you come in out of the dark, and the warden who sits down; and that nothing of it is saved, or can be hurt
import json
from hearth import Town
t = Town(quests=False)
# (nothing comes out of the wild while this is looked at, but what the test puts there; and no first night's wolves)
t.js("""(() => { window.hWayTick = () => {}; HBESTS.t = HSITE.ambT = 1e15; HS.told.night1 = 2; HS.come = 1e9;
  window.RUN = (ck, n, each) => { for (let i = 0; i < n; i++) { G.clock = ck; if (HS.fire) { HS.fuel = 1; HS.low = 0; } HS.come = 1e9; HS.stock.food = Math.max(HS.stock.food, 30); HS.raid = null; HVIL.fest = 0; tick(); if (each && each(i) === false) return i; } return n; };
  window.WARDEN = (x, y) => { const u = HU.cmd; u.x = u.px = x; u.y = u.py = y; u.hp = u.maxhp; u.sitT = 0; }; window.FAR = () => { for (const u of HU.list) if (u.team !== 0) { u.dead = true; u.gone = true; } }; window.PROPN = k => hVilProps().filter(p => p.k === k).length; return 1; })()""")

# ---------------- a cold hearth, and the first fire ----------------
o = t.js("(() => { RUN(.3, 700); return [HSIDE.dog, PROPN('logseat'), HSIDE.rolls.length, hSitting()]; })()")
t.check('by a cold hearth there is nobody: no dog, no seats, nowhere to lie, and the warden does not sit down', o == [None, 0, 0, False], o)
o = t.js("""(() => { const F = BALANCE_CONFIG.fireside.dog, mid = hMid(), S0 = JSON.stringify(Object.keys(hearthSave()).sort()); HS.stock.wood = 30; hBank(true); hRaiseFire(); WARDEN(mid + 40, HPLAN.fire + 30);
  let came = -1, from = 0, wait = 0, lay = -1, near = 1e9; RUN(.3, 3000, i => { const D = HSIDE.dog; if (!D) return; if (came < 0) { came = i; from = Math.abs(D.x - mid); } if (D.st === 'come' && D.at) wait = Math.abs(D.x - mid); if (D.st === 'lie') { lay = i; near = Math.hypot(D.x - mid, D.y - HPLAN.fire); return false; } });
  return { fire: HS.fire, came, after: F.after, from: Math.round(from), wait: Math.round(wait), lay, near: Math.round(near), logs: PROPN('logseat'), same: S0 === JSON.stringify(Object.keys(hearthSave()).sort()) }; })()""")
t.check('the first fire lit: some seconds later a dog comes in along the road from out of the light, stops short of it to look, and then lies down by the fire',
        o['fire'] == 1 and abs(o['came'] - o['after']) < 60 and o['from'] > 400 and 30 < o['wait'] < 80 and o['lay'] > o['came'] and o['near'] < 30, o)
t.check('two logs are drawn up to it', o['logs'] == 2, o)

# ---------------- the folk by the fire, late in the day ----------------
o = t.js("""(() => { for (let i = 0; i < 5; i++) hFolkCome(); for (const f of HS.folk) { hFolkFree(f); f.st = 'idle'; f.x = f.px = hMid() + 30; f.y = f.py = 190; } WARDEN(hMid() + 200, 190);
  const look = () => HS.folk.map(f => [f.act, Math.round(f.x - hMid()), Math.round(f.y), f.face, hFolkDoing(f)[1]]); RUN(.52, 700); const sup = hSupOn(), a = look(); RUN(.64, 400); return { sup, a, b: look(), sup2: hSupOn() }; })()""")
acts, late = [q[0] for q in o['a']], [q[0] for q in o['b']]
t.check('at supper time one of them stirs the pot, and the rest sit: on the logs, then on the ground before the fire', o['sup'] and acts.count('stir') == 1 and acts.count('sit') + acts.count('chat') >= 3 and all(a in ('stir', 'sit', 'rest', 'warm', 'chat') for a in acts), o['a'])
t.check('and each of them has a place of their own, facing the fire', len({(q[1], q[2]) for q in o['a']}) == 5 and all(q[3] == (1 if q[1] < 0 else -1) for q in o['a'] if q[0] in ('sit', 'rest', 'stir')), o['a'])
t.check('once supper is eaten and it is dark, one of them tells a story to the rest', not o['sup2'] and late.count('tell') == 1 and late.count('sit') + late.count('chat') >= 3 and any('story' in q[4] for q in o['b']), o['b'])

# ---------------- the night ----------------
o = t.js("""(() => { const S = HS; RUN(.69, 500); const up = S.folk.map(f => f.act); RUN(.8, 900); const sl = S.folk.map(f => f.act), at = S.folk.map(f => HSIDE.rolls.findIndex(r => Math.abs(r[0] - f.x) < 2.5 && Math.abs(r[1] - f.y) < 2.5));
  const f = S.folk[0]; hFolkTalk(f); G.says = []; G.sayCur = null; RUN(.8, 240); const woke = f.act; RUN(.8, 1200); const again = f.act; render(1);
  return { up, sl, at, open: hRollOpen(), beds: S.folk.filter(f => f.home).length, woke, again, dog: hDogFrame(HSIDE.dog), says: hFolkDoing(S.folk[1])[1] }; })()""")
t.check('with no beds in the town yet they sit up by the fire a while', o['beds'] == 0 and 'sleep' not in o['up'] and o['up'].count('sit') + o['up'].count('rest') >= 3, o['up'])
t.check('and then lie down to sleep beside it, each in a bedroll of their own', o['sl'] == ['sleep'] * 5 and sorted(o['at']) == [0, 1, 2, 3, 4] and o['open'] and 'asleep' in o['says'], o)
t.check('someone spoken to wakes and gets up, and after a while lies down again', o['woke'] in ('sit', 'rest', 'warm', 'tell') and o['again'] == 'sleep', [o['woke'], o['again']])
t.check('the dog sleeps too, curled up', o['dog'].startswith('curl'), o['dog'])
o = t.js("""(() => { const S = HS, mid = hMid(); WARDEN(mid + 30, 190); const w = hBeastUnit('wolf', mid + 330, 200, 2); w.hp = w.maxhp = 1e6; let up = -1, bark = 0, hurt = 0, tgt = 0; const D = HSIDE.dog, s0 = sfx, heard = []; window.sfx = (n, c) => { heard.push(n); return s0(n, c); };
  RUN(.8, 400, i => { w.x = w.px = mid + 330 - Math.min(190, i); w.y = w.py = 200; w.st = 'idle'; HU.cmd.hp = HU.cmd.maxhp; if (D.st === 'guard') bark = Math.max(bark, D.bark); if (w.tgt === D) tgt = 1; if (up < 0 && !S.folk.some(f => f.act === 'sleep')) up = i; });
  window.sfx = s0; const o = { up, bark, guard: D.st, unit: HU.list.includes(D), tgt, barked: heard.includes('bark'), alarm: hVilAlarm(), danger: HWD.danger, sat: hSitting() }; FAR(); return o; })()""")
t.check('with something coming in out of the dark nobody sleeps on, and the dog is up and barking at it', o['up'] >= 0 and o['guard'] == 'guard' and o['bark'] > 0 and o['barked'], o)
t.check('the dog is no fighter: nothing can hurt it, or goes for it, and the warden does not sit with a wolf about', not o['unit'] and not o['tgt'] and not o['sat'], o)
o = t.js("(() => { RUN(.8, 1200); const n = HS.folk.filter(f => f.act === 'sleep').length; RUN(.3, 300); return [n, hRollOpen(), HSIDE.rolls.length, HS.folk.some(f => f.act === 'sleep')]; })()")
t.check('the wolf gone they sleep again; and by day everyone is up, and the bedrolls are rolled up', o[0] == 5 and o[1] is False and o[2] == 5 and o[3] is False, o)

# ---------------- by day ----------------
o = t.js("""(() => { let sat = 0, most = 0; const who = new Set(), dog = new Set(); WARDEN(hMid() + 300, 190); RUN(.3, 5000, i => { if (i % 20) return; const n = HS.folk.filter(f => f.act === 'sit').length; sat += n > 0; most = Math.max(most, n); for (const f of HS.folk) if (f.act === 'sit') who.add(f.n); dog.add(HSIDE.dog.st); });
  return { part: sat / 250, most, who: who.size, dog: [...dog] }; })()""")
t.check('by day there is now and then somebody on a seat by the fire, but not all of them, nor all day', .05 < o['part'] < .97 and o['who'] >= 2 and o['most'] <= 4, o)
t.check('and the dog gets up for a stroll', 'stroll' in o['dog'] and 'lie' in o['dog'], o['dog'])

# ---------------- home again ----------------
o = t.js("""(() => { const S = HS, mid = hMid(), D = HSIDE.dog, u = HU.cmd; HSIDE.metD = HSIDE.metF = -1e9; HSIDE.away = 0; RUN(.3, 60); const h0 = [u.hp, JSON.stringify(S.stock)]; for (const f of S.folk) { f.x = f.px = mid + frand(-60, 60); f.y = f.py = 176; f.wv = TOWN.t + 1e6; }
  WARDEN(mid + 600, 190); RUN(.3, 30); const away = HSIDE.away; let met = -1, waves = new Set(), st = new Set(), back = -1, n = 0;
  RUN(.3, 1600, i => { const x = Math.max(60, 600 - i * 1.5); u.px = u.x; u.x = mid + x; u.y = u.py = 190; u.sitT = 0; st.add(D.st); if (met < 0 && Math.hypot(D.x - u.x, D.y - u.y) < 24) met = Math.round(x); for (const f of S.folk) if (f.wave > 0) waves.add(f.n); if (met > 0 && back < 0 && D.st === 'lie' && i > 700) back = i; });
  const again = HSIDE.metD; WARDEN(mid + 600, 190); RUN(.3, 30); WARDEN(mid + 200, 190); RUN(.3, 60); return { away, met, waves: waves.size, st: [...st], back, twice: HSIDE.metD !== again, same: JSON.stringify(S.stock.wood) === JSON.stringify(JSON.parse(h0[1]).wood) }; })()""")
t.check('home from far off: the dog runs out to meet the warden, dances about them, walks in at their side and lies down again', o['away'] == 1 and o['met'] > 80 and all(k in o['st'] for k in ('greet', 'joy', 'heel', 'lie')) and o['back'] > 0, o)
t.check('and those by the fire wave', o['waves'] >= 3, o)
t.check('but not each time the warden steps out and in again', not o['twice'], o)
o = t.js("""(() => { const mid = hMid(), D = HSIDE.dog, u = HU.cmd; WARDEN(mid + 30, 184); hDogTo(D, 'lie', 1e9); RUN(.3, 200, () => { u.sitT = 0; }); const st = []; let far = 0;
  RUN(.3, 900, i => { u.px = u.x; u.x += 1.5; u.y = u.py = 190; if (st[st.length - 1] !== D.st) st.push(D.st); far = Math.max(far, Math.abs(D.x - mid)); }); RUN(.3, 1500); return { st, far: Math.round(far), half: hTownHalf(), end: D.st, at: Math.round(Math.hypot(D.x - mid, D.y - HPLAN.fire)) }; })()""")
t.check('it sees the warden off as far as the end of the street, sits there looking after them, and goes back to the fire', o['st'][:3] == ['lie', 'heel', 'see'] and o['far'] < o['half'] + 80 and o['at'] < 130, o)

# ---------------- a pat, and the warden sat down ----------------
# (away: the walk out is over and done with. The dog made much of the warden come home, on some runs, and was not to be patted)
o = t.js("""(() => { const mid = hMid(), D = HSIDE.dog, u = HU.cmd; HSIDE.away = 0; hDogTo(D, 'lie', 1e9); D.x = D.px = mid + 90; D.y = D.py = 184; D.st = 'stroll'; D.at = [D.x, D.y, 0, null]; D.wait = 1e9; WARDEN(mid + 100, 186); for (const f of HS.folk) { f.x = f.px = mid - 100; } RUN(.3, 3); hNearScan(); const n = HWD.near, l = n && n.label; if (n && n.act) n.act(); return [l, D.pat > 0, D.wag > 0, hDogFrame(D)]; })()""")
t.check('the dog can be patted, and its tail goes', o[0] == 'pat the dog' and o[1] and o[2] and o[3] in ('stand', 'wag'), o)
o = t.js("""(() => { const mid = hMid(), F = BALANCE_CONFIG.fireside, D = HSIDE.dog, u = HU.cmd, fr = () => hFrameOf(u)[0]; WARDEN(mid + 40, 190); let at = -1; RUN(.3, F.sit + 40, i => { if (at < 0 && hSitting()) at = i; }); const sat = [fr(), u.face]; RUN(.3, 400); const by = [D.st, Math.round(Math.hypot(D.x - u.x, D.y - u.y)), hDogFrame(D)];
  render(1); keys.KeyD = true; tick(); tick(); const up = [hSitting(), fr(), u.x > mid + 40]; keys.KeyD = false; WARDEN(mid + 300, 190); RUN(.3, F.sit + 60); const away = hSitting(); WARDEN(mid + 40, 190); HS.low = 1; for (let i = 0; i < F.sit + 60; i++) { HS.low = 1; HS.fuel = 0; G.clock = .3; tick(); } const low = hSitting(); HS.low = 0; HS.fuel = 1;
  return { at, sit: F.sit, sat, by, up, away, low }; })()""")
# (to a quarter of a second: the count begins again at anything that stirs them, and once in a long round that cost six ticks)
t.check('left standing by the fire a few seconds the warden sits down, facing it', abs(o['at'] - o['sit']) < 16 and o['sat'] == ['q', -1], o)
t.check('and the dog comes and lies down beside them', o['by'][0] == 'by' and o['by'][1] < 24 and o['by'][2] in ('lie', 'nap', 'curl0', 'curl1'), o['by'])
t.check('they are up at the first step', o['up'][0] is False and o['up'][1] != 'q' and o['up'][2], o['up'])
t.check('nobody sits down away from it, or by a fire that has burned low', o['away'] is False and o['low'] is False, o)
o = t.js("""(() => { WARDEN(hMid() + 24, 176); RUN(.8, 3); const on = HREST.on; HREST.on = 1; const a = hFrameOf(HU.cmd)[0]; render(1); HREST.on = on; return [a, hFrameOf(HU.cmd)[0]]; })()""")
t.check('resting there until dawn, they are asleep under a blanket', o[0] == 'z' and o[1] != 'z', o)

# ---------------- a town with beds ----------------
o = t.js("""(() => { const S = HS, mid = hMid(), F = BALANCE_CONFIG.fireside; S.fire = 3; for (const [k, lv] of [['-1n', 2], ['-2n', 2], ['1n', 2], ['2n', 2]]) { S.lots[k] = { k: 'house', lv, up: 0, b: 0, seed: 5, acc: 0 }; delete S.ruins[k]; } hBlocksBuild(); hHomesAssign(); while (S.folk.length < 9) hFolkCome(); for (const f of S.folk) { hFolkFree(f); f.st = 'idle'; f.x = f.px = mid; f.y = f.py = 190; f.seed = S.folk.indexOf(f) * 3; } RUN(.3, 60); WARDEN(mid + 250, 190);
  RUN(.6, 60); RUN(.68, 700); const by = S.folk.filter(f => !f.in && f.act).map(f => f.act), inn = S.folk.filter(f => f.in).length; RUN(.73, 1200); const left = S.folk.filter(f => !f.in).length;
  return { beds: S.folk.filter(f => f.home).length, by, inn, late: F.late, left, rolls: HSIDE.rolls.length, logs: PROPN('logseat'), bench: PROPN('bench') }; })()""")
t.check('in a town with a bed for everyone there are no bedrolls, and benches in place of the logs', o['beds'] == 9 and o['rolls'] == 0 and o['logs'] == 0 and o['bench'] >= 2, o)
t.check('a few of them sit up by the fire of an evening, and the rest go in; and later all are in', 1 <= len(o['by']) <= o['late'] and o['inn'] >= 9 - o['late'] and o['left'] == 0, o)

# ---------------- drawn, and kept ----------------
o = t.js("""(() => { let n = 0; const S = HS; S.fire = 1; for (const k in S.lots) delete S.lots[k]; hBlocksBuild(); hHomesAssign(); for (const a of ['rest', 'stir', 'tell', 'sleep', 'sit', 'warm', 'chat']) { S.folk.forEach(f => { f.act = a; f.in = 0; f.out = 0; f.mv = 0; f.sat = 'rest'; }); for (const ck of [.3, .6, .8]) { G.clock = ck; TOWN.snap = 1; render(1); n++; } }
  for (const st of ['guard', 'come', 'lie', 'joy', 'heel', 'see', 'by', 'stroll']) for (const mv of [0, 1]) { HSIDE.dog.st = st; HSIDE.dog.mv = mv; HSIDE.dog.v = mv * 2; for (const k in HDOG_ART) hDogSpr(k); render(1); n++; } return n; })()""")
t.check('every way of sitting, sleeping and telling, and everything the dog does, is drawn', o == 37, o)
o = t.js("(() => { const d = JSON.stringify(hearthSave()); return ['HSIDE', 'dog\"', 'sitT', 'bedroll', 'logseat', '\"sat\"', '\"late\"', '\"woke\"', '\"hail\"'].filter(k => d.includes(k)); })()")
t.check('nothing of it is saved', o == [], o)
t.js("HS.fire = 1; HS.fuel = 1; G.clock = .3; G.dirty = true; 0"); t.reload()
o = t.js("(() => { tick(); const D = HSIDE.dog; return [HS.fire, D && D.st, D && Math.round(Math.hypot(D.x - hMid(), D.y - HPLAN.fire))]; })()")
t.check('opened again, the dog is there by the fire at once', o[0] >= 1 and o[1] == 'lie' and o[2] < 30, o)
t.done()
