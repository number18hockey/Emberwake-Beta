# How the hearth is played, and the two paths (game/16-hearth/61-modes.js; its numbers in BALANCE_CONFIG.modes and
# BALANCE_CONFIG.vocation). Checked here: FORGE A NEW WORLD offers the four ways to play; a new town begins as its way says
# (a Realm Builder's wood and stone); the Realm Builder is never raided, builds faster and burns less wood; the Nomad Coven
# has a wagon from the start that carries more, gathers a load more, and can pitch camp out in the country, where you wake,
# where the wild keeps off, and where you mend; the Last Hearth ends if its fire stays cold a whole day, and asks for the
# ember to be rekindled; at a great fire the town is asked who keeps it, the feudal commander or the high witch, and each
# does what it says; and the way of play, the path and the camp are written down and read back with the page.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

t = Town()
t.step(60); t.grow()
t.js("(() => { HS.nextRaid = 1e9; HS.come = 1e9; G.clock = .3; for (const r of HS.rivals) hTruce(r, 60); for (const r of HRES) HS.stock[r] = 60; G.says = []; G.sayCur = null; TOWN.report = null; TOWN.repq = []; })()")
t.step(30)

# ---------------- the forge's chooser, and a new town ----------------
o = t.js("""(() => { const st = G.state; G.state = 'create'; render(1); render(1); const tags = HITS.filter(h => h.tag).map(h => h.tag); G.state = st; render(1);
  const S = hearthNew(); HPEND.mode = 'realm'; hModeFresh(S); const S2 = hearthNew(); hModeFresh(S2); const M = BALANCE_CONFIG.modes.realm.start;
  return [tags.includes('btn:PLAY >'), HMODE_N, S.mode, S.stock.wood, M.wood, S.stock.stone, M.stone, S2.mode, HPEND.mode]; })()""")
t.check('FORGE A NEW WORLD offers the four ways to play', o[0] and len(o[1]) == 4, o)
t.check("a new town begins as its way says (a Realm Builder's wood and stone), and the next is the hearth as it always was", o[2] == 'realm' and o[3] == o[4] and o[5] == o[6] and o[7] == 'classic' and o[8] == '', o)

# ---------------- the Realm Builder ----------------
o = t.js("""(() => { HS.mode = 'classic'; const b0 = hTreeBuildK(), f0 = hFuelK(); HS.mode = 'realm'; HS.nextRaid = 1; HS.raids = 3; HS.raid = null; for (let i = 0; i < 20; i++) tick();
  const M = BALANCE_CONFIG.modes.realm, out = [!HS.raid, +(hTreeBuildK() / b0).toFixed(3), M.build, +(hFuelK() / f0).toFixed(3), M.fuel, hMoonEvery()]; HS.mode = 'classic'; HS.nextRaid = 1e9; return out; })()""")
t.check('the Realm Builder: no raid ever comes, the town goes up faster and the fire burns less, and no blood moon rises', o[0] and o[1] == o[2] and o[3] == o[4] and o[5] == 0, o)

# ---------------- the Nomad Coven ----------------
o = t.js("""(() => { HS.mode = 'nomad'; HS.mule = null; for (const k in HS.lots) if (HS.lots[k].k === 'stables') delete HS.lots[k]; for (let i = 0; i < 70; i++) tick();
  const m = HS.mule, u = HU.cmd; if (!m) return ['no wagon']; u.x = u.px = hMid() + 1500; u.y = u.py = 200; for (let i = 0; i < 4; i++) tick(); m.x = u.x - 10; m.y = u.y + 3;
  return [m.wagon, hExtraCarry(), BALANCE_CONFIG.modes.nomad.wagon, hGatherMore(), BALANCE_CONFIG.modes.nomad.gather]; })()""")
t.check('the Nomad Coven: a wagon from the start (no stables), carrying more than a mule; a load more of all that is gathered', o[0] == 1 and o[1] == o[2] and o[3] == o[4] and o[3] > 0, o)
o = t.js("""(() => { const u = HU.cmd; let at = null; for (let r = 0; r < 320 && !at; r += 12) for (let a = 0; a < 16 && !at; a++) { const x = Math.round(u.x + Math.cos(a / 16 * 6.283) * r), y = Math.round(u.y + Math.sin(a / 16 * 6.283) * r * .6); if (!hCampWhy(x, y)) at = [x, y]; }
  if (!at) return ['nowhere']; hCampPitch(at[0], at[1]); const p = HS.camp, w = hCampWakeAt(0, 0), safe = hWaySafe(p.x + 20, p.y), home = hCampWhy(hMid(), 190);
  u.x = u.px = p.x + 20; u.y = u.py = p.y + 10; hNear(p.x, p.y, 700, o => { if (o.team !== 0) o.gone = true; }); tick(); tick();
  u.hp = 20; u.hurtT = -1e9; const t0 = TOWN.t; TOWN.t = Math.ceil(TOWN.t / 30) * 30; hCampTick(HS); TOWN.t = t0; const hp = u.hp;   // (its mending, the moment it comes round: whatever else the ground about it does)
  return [!!p, !!w && Math.hypot(w[0] - p.x, w[1] - p.y) < 60, safe, home, hp === 20 + BALANCE_CONFIG.modes.nomad.heal * 2]; })()""")
t.check('camp can be pitched out in the country (not in the town): you wake there, the wild keeps off it, and you mend by it', o[0] is True and o[1] and o[2] and o[3] == 'the town is home enough' and o[4], o)

# ---------------- the Last Hearth ----------------
o = t.js("""(() => { HS.mode = 'last'; HS.fire = 3; HS.stock.wood = 0; HS.fuel = 0; HS.low = 1; HS.doused = 0; TOWN.ask = null; const lim = Math.round(BALANCE_CONFIG.modes.last.out * 36000); HS.cold = lim - 2;
  for (let i = 0; i < 4; i++) tick(); const A = TOWN.ask, out = [HS.ended, A && A.title, A && A.opts.map(q => q[0]), hMoonEvery(), BALANCE_CONFIG.modes.last.moon];
  TOWN.ask = null; HS.ended = 0; HS.cold = 0; HS.mode = 'classic'; HS.fuel = 1; HS.low = 0; HS.stock.wood = 60; for (let i = 0; i < 4; i++) tick(); return out; })()""")
t.check('the Last Hearth: cold a whole day and it is over, and the ember must be rekindled; a blood moon every fourth night', o[0] == 1 and o[1] == 'THE LAST HEARTH IS COLD' and o[2] == ['REKINDLE THE EMBER'] and o[3] == o[4], o)

# ---------------- the two paths ----------------
o = t.js("""(() => { const u = HU.cmd; u.x = u.px = hMid() + 40; u.y = u.py = 190; u.hp = u.maxhp; TOWN.snap = 1; for (let i = 0; i < 30; i++) tick();
  HS.voc = ''; HS.vocAsk = 0; HS.fire = 3; TOWN.ask = null; TOWN.report = null; TOWN.repq = []; closeUI(); HUI.toasts.length = 0; let n = 0; while (!HS.vocAsk && n < 400) { tick(); n++; }
  const told = [HS.vocAsk === hTownDay() + 1, !TOWN.ask, HUI.toasts.some(q => q.title === 'WHO KEEPS THE TOWN?') !== TOWN.feed.some(f => /must choose who keeps it/.test(f.text)), hLedHint('town'), hAdvice().some(q => q.id === 'path'), [!!TOWN.report, HWD.danger, hRaidOn()]];
  hLedger('town', 'legacy'); render(1); render(1); const b = HITS.find(h => h.tag === 'btn:path witch'); if (b) b.fn(); render(1); const A = TOWN.ask, asked = [!!b, A && A.title, A && A.opts.map(q => q[0]), HS.voc];
  const a = HS.army.find(q => q.u); hSoldierStats(a, a.u); const dm0 = a.u.dm, e0 = hEssMax(); if (A) A.opts[0][1](); TOWN.ask = null; closeUI();
  const witch = [HS.voc, hEssMax() - e0, hVocK('spell'), +(a.u.dm / dm0).toFixed(3)]; HS.voc = ''; hVocSet('lord'); const lord = [HS.voc, +(a.u.dm / dm0).toFixed(3), hVocK('spoils')];
  const V = BALANCE_CONFIG.vocation; return [told, asked, witch, [V.witch.ess, V.witch.spell, V.witch.army], lord, [V.lord.army, V.lord.spoils], hVocSet('witch'), hLedHint('town'), hAdvice().some(q => q.id === 'path')]; })()""")
# (6.1: told once, by its toast if one can come up now, else by its line of news: one of the two, never both)
t.check('at a great fire the town is told it must choose who keeps it, once a day and with nothing in the way of play; the TOWN tab and QUESTS say so too', o[0][:5] == [True] * 5, o)
t.check('a path pressed at THE TOWN, LEGACY is asked once more, since it is for good', o[1][0] and o[1][1] == 'HIGH WITCH?' and o[1][2] == ['CHOOSE', 'NOT YET'] and o[1][3] == '', o)
t.check('the high witch: a deeper well of essence and cheaper spells, softer soldiers', o[2][0] == 'witch' and o[2][1] == o[3][0] and o[2][2] == o[3][1] and o[2][3] == o[3][2], o)
t.check('the feudal commander: harder soldiers and richer spoils; once chosen it is for good, and nothing more is said of it', o[4][0] == 'lord' and o[4][1] == o[5][0] and o[4][2] == o[5][1] and o[6] is False and not o[7] and not o[8], o)

# ---------------- kept ----------------
t.js("(() => { HS.mode = 'nomad'; G.dirty = true; saveWorld(true); })()")
t.reload()
o = t.js("(() => [HS.mode, HS.voc, !!HS.camp])()")
t.check('the way of play, the path and the camp are written down and read back', o == ['nomad', 'lord', True], o)
t.done()
