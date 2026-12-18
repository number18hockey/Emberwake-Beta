# The long game: blood moons, shadow rifts, and rekindling the ember (game/16-hearth/62-endgame.js; its numbers in
# BALANCE_CONFIG.moon, .rift and .rekindle). Checked here: on its day a blood moon rises at dusk, the dark comes down both
# roads for the hearth with a warden's raid behind it, the night is redder, and at dawn a town whose fire held is rewarded;
# a beacon opens a shadow rift far out, a ring of broken stone that stands in the way; stepping inside asks first (9.3),
# STEP IN wakes it, its waves come one after another, and once they are cleared its heart is sealed for its reward and
# the next goes deeper; walking away puts it back to sleep; the ember's worth is what the config says; heirlooms bought
# with banked embers do what they say; a New Realm+ makes the dark stronger; THE TOWN, LEGACY shows it all; and
# rekindling makes a new world that carries the embers, the heirlooms and the way of play, while the old one is marked as
# passed on.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

t = Town()
t.step(60); t.grow()
t.js("(() => { HS.nextRaid = 1e9; HS.come = 1e9; G.clock = .3; HS.voc = 'lord'; for (const r of HRES) HS.stock[r] = 20; G.says = []; G.sayCur = null; TOWN.report = null; TOWN.repq = []; })()")
t.step(30)

# ---------------- the blood moon ----------------
o = t.js("""(() => { const M = BALANCE_CONFIG.moon; HS.day = M.first; HS.dayP = undefined; HS.fuel = 1; HS.low = 0; HS.raid = null; G.clock = M.from + .01; for (let i = 0; i < 3; i++) tick(); render(1);   // (the town's one calendar: the moon's day is the HUD's day)
  const E = HS.endg, d0 = hTownDay(), n = HEND.horde.length, want = HMOON.plan[0], raid = !!HS.raid, size = hRaidSizeK(), both = HEND.horde.some(u => u.x < hMid()) && HEND.horde.some(u => u.x > hMid());
  const r0 = HS.stock.relics, e0 = HS.witch.bag.emberheart | 0, B = M.bonus; HS.fuel = 1; HS.low = 0; G.clock = .95; const more = HMOON.out || HMOON.took >= B.fire ? 0 : B.relics, fell = HMOON.fell ? B.heart : 0; tick(); render(1);
  if (HS.raid) { for (const u of HS.raid.units) u.gone = true; HS.raid = null; } TOWN.report = null; TOWN.repq = [];
  return [d0, E.moonDay, n, want, raid, size, M.size, E.moon, E.moons, HS.stock.relics - r0, M.reward.relics + more, (HS.witch.bag.emberheart | 0) - e0, M.heart + fell, HEND.horde.length, both, HMOON.plan.length, M.waves]; })()""")
# (9.5: the moon's first howl is HMOON.plan[0], the wraith among them, and two more follow: 85-moon.js; a town that held
# the fire well has the bonus relics for it as well as the moon's own)
t.check('on its day a blood moon rises at dusk: the first howl of the dark comes down both roads, and a bigger raid with it', o[1] == o[0] and o[2] == o[3] and o[4] and o[5] == o[6] and o[14] and o[15] == o[16], o)
t.check('at dawn it sets: the dark is gone, and a town whose fire held has relics and an ember-heart for it', o[7] == 0 and o[8] == 1 and o[9] == o[10] and o[11] == o[12] and o[13] == 0, o)

# ---------------- the shadow rift ----------------
o = t.js("""(() => { const E = HS.endg, Q = BALANCE_CONFIG.rift; HS.fire = Q.fire; E.riftNext = 0; let n = 0; while (!E.rift && n < 400) { tick(); n++; } const R = E.rift; if (!R) return ['none'];
  for (let i = 0; i < 7; i++) tick(); const W = hRiftWalls(), blk = HC.blocks.filter(b => Math.hypot((b.x0 + b.x1) / 2 - R.x, (b.y1 - R.y) / .8) > Q.r - 12 && Math.hypot((b.x0 + b.x1) / 2 - R.x, (b.y1 - R.y) / .8) < Q.r + 12).length;
  return [Math.abs(R.x - hMid()) >= 1300 || R.y <= -400 || R.y >= 800, R.mut.length, R.st, W.length, blk, R.depth, [Math.round(R.x - hMid()), R.y]]; })()""")
t.check('a beacon tears a shadow rift open far out, with a mutator, its ring of broken stone standing in the way', o[0] is True and o[1] >= 1 and o[2] == 'open' and o[3] > 20 and o[4] >= o[3] - 2 and o[5] == 1, o)
# (9.3: a step inside asks first, with a card that holds the day; STEP IN, clicked, wakes it)
asked = t.js("""(() => { const R = HS.endg.rift, u = HU.cmd; u.x = u.px = R.x; u.y = u.py = R.y + 20; u.hp = u.maxhp; u.inv = 99999; TOWN.snap = 1; for (let i = 0; i < 3; i++) tick(); return [R.st, TOWN.ask && TOWN.ask.title, hearthSpeed()]; })()""")
t.press('rift step in')
o = t.js("""(() => { const E = HS.endg, R = E.rift, Q = BALANCE_CONFIG.rift, u = HU.cmd; const woke = R.st;
  const waves = []; let n = 0; while (R.st === 'on' && n < 3000) { tick(); n++; if (HEND.wave.length) { waves.push(HEND.wave.length); for (const q of HEND.wave) q.gone = true; } } u.inv = 0;
  const s0 = HS.stock.ember, b0 = HS.witch.bag.blacksteel | 0; HS.stock.ember = 0; const seal = R.st; hRiftSeal(); const W = Q.reward;
  return [woke, waves.length, Q.waves, waves[0], Math.min(Q.n[2], Q.n[0]), seal, HS.stock.ember, W.ember[0], (HS.witch.bag.blacksteel | 0) - b0, W.blacksteel[0], E.rift, E.depth, E.best, E.riftNext - hTownDay()]; })()""")
t.check('stepping inside asks first, the day waiting; STEP IN wakes it, and its waves come one after another', asked == ['open', 'THE RIFT, DEPTH 1', 0] and o[0] == 'on' and o[1] == o[2] and o[3] >= o[4], [asked, o])
t.check('cleared, its heart is sealed for ember and blacksteel; the next one opens a day later, a depth deeper', o[5] == 'seal' and o[6] == o[7] and o[8] == o[9] and o[10] is None and o[11] == 2 and o[12] == 1 and o[13] == 1, o)
# (a rift opens only while no card is up: the MORNING card, raised when the warden stood near home at dawn, is put away as a
# player would, so the next one can open)
t.js("""(() => { const E = HS.endg, u = HU.cmd; E.riftNext = 0; let n = 0; while (!E.rift && n < 400) { if (TOWN.report && !TOWN.ask) { TOWN.report = null; TOWN.repq = []; } tick(); n++; } const R = E.rift; if (!R) return 0; u.x = u.px = R.x; u.y = u.py = R.y + 20; TOWN.snap = 1; for (let i = 0; i < 3; i++) tick(); return 1; })()""")
t.press('rift step in')
o = t.js("""(() => { const E = HS.endg, Q = BALANCE_CONFIG.rift, u = HU.cmd, R = E.rift; if (!R) return ['none'];
  for (let i = 0; i < 40; i++) tick(); const on = R.st, k = HEND.wave.length; u.x = u.px = R.x + Q.r + Q.leave + 40; for (let i = 0; i < 3; i++) tick();
  return [on, k > 0, R.st, HEND.wave.length, R.depth, R.mut.length]; })()""")
t.check('walk away from a rift and what came out of it goes back in: it waits, still open', o[0] == 'on' and o[1] and o[2] == 'open' and o[3] == 0 and o[4] == 2, o)

# ---------------- the ember ----------------
o = t.js("""(() => { const L = BALANCE_CONFIG.rekindle.legacy, E = HS.endg, taken = Object.keys(HS.conq.sites).length;
  const want = Math.round(L.fire * HS.fire + L.tier * hTierLv() + L.taken * taken + L.rift * E.best + L.moon * E.moons + L.days * hTownDay()), why4 = hRekindleWhy(); HS.fire = BALANCE_CONFIG.rekindle.fire; HS.heir.v5 = hTownDay() - BALANCE_CONFIG.rekindle.hold; const why5 = hRekindleWhy(); HS.fire = 4; delete HS.heir.v5;
  return [hLegacyNow(), want, why4 !== '', why5]; })()""")
t.check("the ember's worth is what the config makes of the town; it may be rekindled once the fire has been a HIGH BEACON (V) for rekindle.hold days, not at IV with no other road open (9.8)", o[0] == o[1] and o[0] > 0 and o[2] and o[3] == '', o)
o = t.js("""(() => { const H = BALANCE_CONFIG.rekindle.heir, u = HU.cmd; HS.heir.embers = 20; const c0 = hPackCap(); HWD.gkey = ''; hCmdGear(); const d0 = u.dm; hHeirBuy('pack'); hHeirBuy('blade'); HWD.gkey = ''; hCmdGear();
  const left = HS.heir.embers, poor = (HS.heir.embers = 0, hHeirBuy('hearth'), hHeirLv('hearth')); HS.heir.nr = 2; const w = hCre('dire', hMid() + 2000, 200, {}); const hp = w.maxhp; w.gone = true;
  HS.heir.embers = 20; HS.fire = BALANCE_CONFIG.rekindle.fire; HS.heir.v5 = hTownDay() - BALANCE_CONFIG.rekindle.hold; TOWN.ask = null; TOWN.report = null; TOWN.repq = []; hLedger('town', 'legacy'); render(1); render(1); const tags = HITS.filter(h => h.tag).map(h => h.tag); closeUI(); HS.fire = 4;
  return [hPackCap() - c0, H.pack.carry, +(u.dm / d0).toFixed(3), +(1 + H.blade.dm).toFixed(3), left, 20 - H.pack.cost[0] - H.blade.cost[0], poor, hp, Math.round(HCRE.dire.hp * (1 + 2 * BALANCE_CONFIG.rekindle.nr)), tags.includes('btn:rekindle'), tags.includes('btn:heir stores')]; })()""")
t.check('heirlooms bought with banked embers do what they say, and are not given without the embers', o[0] == o[1] and o[2] == o[3] and o[4] == o[5] and o[6] == 0, o)
t.check('a realm made new makes the dark stronger; THE TOWN, LEGACY shows the ember and the heirlooms', o[7] == o[8] and o[9] and o[10], o)

# ---------------- rekindled ----------------
o = t.js("""(async () => { HS.fire = BALANCE_CONFIG.rekindle.fire; HS.heir.v5 = hTownDay() - BALANCE_CONFIG.rekindle.hold; HS.mode = 'nomad'; const old = WORLD.id, worth = hLegacyNow(), banked = HS.heir.embers, nr = HS.heir.nr, lv = Object.assign({}, HS.heir.lv);
  const went = hRekindleGo(); for (let i = 0; i < 200 && (WORLD.id === old || G.state !== 'play' || !HS); i++) await new Promise(r => setTimeout(r, 100)); G.manual = true;
  const H = HS.heir, back = JSON.parse(LS.get(profileKey('w.' + old)) || 'null');
  return [went, WORLD.id !== old, H.embers, banked + worth, H.nr, nr + 1, H.gen, Object.keys(BALANCE_CONFIG.rekindle.heir).every(k => (H.lv[k] | 0) === (lv[k] | 0)), HS.mode, H.done, HS.fire, back && back.town && back.town.heir && back.town.heir.done]; })()""")
t.check('rekindled: a new world, carrying the embers, a New Realm+ further on, the heirlooms and the way of play', o[0] and o[1] and o[2] == o[3] and o[4] == o[5] and o[6] == 1 and o[7] and o[8] == 'nomad' and o[9] == 0 and o[10] == 0, o)
t.check('and the old town is kept, its ember marked as passed on', o[11] == 1, o)
t.done()
