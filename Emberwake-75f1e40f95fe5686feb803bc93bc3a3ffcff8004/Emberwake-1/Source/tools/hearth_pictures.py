#!/usr/bin/env python3
# Takes the Hearth chapter's pictures straight from the game, so they always match it:
#   python3 tools/hearth_pictures.py      (from Source; then python3 build.py)
# Needs what the tests need (Playwright and Pillow). Saves to Source/guide/pictures/ (or to a folder you name).
# Every run is a new country, so no two runs give quite the same pictures: look at them before you keep them.
import io, json, math, os, sys
SOURCE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(SOURCE, 'tests', 'helpers'))
from hearth import Town, HEARTH_URL, ON_TITLE
from PIL import Image

OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(SOURCE, 'guide', 'pictures')
ONLY = set(sys.argv[2:])

# a town well along: a high beacon, both rows built (workshops, a council hall, a windmill and a market among them), a stone keep
# behind the fire, walls of dressed stone with a gatehouse on each road,
# people, soldiers (in mail, with iron arms, their squads drilled and one at the yard) and beasts, a council at work and the deeds it has earned
GROWN = """(() => {
  HS.fire = 5; HS.fuel = 1; HS.born = worldDays() - 16; Object.assign(HS.stock, { wood: 640, stone: 512, food: 388, iron: 127, ember: 34, ore: 46, planks: 88, blocks: 64, steel: 12, crystal: 2, relics: 1 }); HS.raids = 6; HS.won = 5;
  const L = (k, kind, lv) => { HS.lots[k] = { k: kind, lv, up: 0, b: 0, seed: (k.length * 7 + kind.length * 3) % 90, acc: 0 }; delete HS.ruins[k]; };
  // (the homes and the yard first, so there are hands with no trade to arm: once a workplace stands, it takes them)
  L('-3n', 'house', 5); L('-1n', 'house', 4); L('2n', 'barracks', 3);
  for (let i = 0; i < 20; i++) hFolkCome();
  for (const c of ['blade', 'blade', 'blade', 'pike', 'pike', 'pike', 'bow', 'bow', 'bow', 'axe', 'scout']) hTrain(c);
  HS.army.forEach((a, i) => { a.tr = 0; a.xp = [12, 4, 0, 5, 1, 0, 11, 3, 0, 6, 2][i] || 0; });
  Object.assign(HS.sq[0], { dl: 3 }); Object.assign(HS.sq[1], { dl: 2, dt: 3, dp: .35 }); Object.assign(HS.sq[2], { dl: 2 }); HS.arms = { w: 1, a: 1 };
  L('-5n', 'tower', 2); L('-4n', 'lumber', 2); L('-2n', 'mason', 2); L('1n', 'store', 4); L('3n', 'forge', 3); L('4n', 'council', 2); L('5n', 'mill', 2); L('0n', 'keep', 3);
  L('-5s', 'mine', 2); L('-4s', 'sawmill', 2); L('-3s', 'farm', 2); L('-2s', 'farm', 1); L('-1s', 'well', 1); L('1s', 'kennel', 3); L('2s', 'farm', 1); L('3s', 'farm', 1); L('4s', 'stoneworks', 1); L('5s', 'market', 2); hAssign();
  const mk = (k, role, xp) => HS.beasts.push({ id: ++HS.bid, n: fpick(HBN), k, xp, hp: 1, role, tr: 0, w: 0, kl: 0, u: null, aw: 0 });
  mk('hound', 'pack', 9); mk('boar', 'pack', 5); mk('hawk', 'pack', 3); mk('bear', 'heel', 14);
  HS.gate.w = { lv: 3, hp: HGATE[3].hp }; HS.gate.e = { lv: 3, hp: HGATE[3].hp }; HS.nextRaid = 1e9; HS.gear.salve = 2; HS.gear.pots = 1;
  for (const k of ['z', 'raid', 'kin', 'down', 'gate', 'table', 'fire', 'cmd', 'beast', 'site']) HS.told[k] = 1;
  HS.tech = { axes: 1, plough: 1, saws: 1, lamps: 1, packs: 1, steel: 1 }; HS.res = { id: 'seams', p: .45 }; HS.gear.t = 1; HS.made = { planks: 140, iron: 60, blocks: 30, steel: 4 }; HS.ever.ore = 90; HS.ever.crystal = 2;
  for (const D of HDEED) if (!HS.deeds[D.id] && D.ok(HS)) { HS.deeds[D.id] = 1; HS.renown += D.rn; }
  hBlocksBuild(); return [HS.folk.length, HS.army.length, HS.beasts.length];
})()"""
CLEAR = "(() => { TOWN.feed = []; G.says = []; G.sayCur = null; G.banner = null; G.bannerQ.length = 0; G.nums.length = 0; TOWN.report = null; TOWN.repq = []; TOWN.ask = null; HUI.toasts.length = 0; })()"
# morning light, whatever the hour was
DAY = "(() => { G.clock = .32; for (let i = 0; i < 3; i++) tick(); })()"
# the warden and everyone at heel set down at a point, as if they had walked there: [x, y, facing]
PUT = """([x, y, a]) => {
  const c = HU.cmd; c.x = c.px = x; c.y = c.py = y; c.ang = a; HARMY.sel = 15; hOrder('follow');
  for (const q of HARMY.q) if (q && q.n) { q.dir = a; q.ax = q.cx = x - Math.cos(a) * 26; q.ay = q.cy = y - Math.sin(a) * 26; q.goal = null; q.path = null; let i = 0; for (const u of q.units) { u.x = u.px = q.ax - Math.cos(a) * (8 + (i >> 2) * 9) - Math.sin(a) * ((i & 3) - 1.5) * 9; u.y = u.py = q.ay - Math.sin(a) * (8 + (i >> 2) * 9) + Math.cos(a) * ((i & 3) - 1.5) * 9; u.path = null; u.lp = null; i++; } }
  for (const u of HU.list) if (u.team === 0 && !u.sq && !u.cmd && !u.gone && (u.b || u.heel !== undefined)) { u.x = u.px = x - 14; u.y = u.py = y + 10; u.path = null; }
  TOWN.camX = x; TOWN.camY = y; TOWN.snap = 1;
}"""


# open ground to stand on in front of an outlaws' camp that is held, not far from home: where, which way it faces, and the point it
# faces (a camp behind stakes is come at from in front of its gate, and its gate is that point)
CAMP = """(() => {
  const C = HC, mid = hMid(); let best = null;
  const camps = C.sites.filter(s => s.kind === 'camp' && hSiteHeld(s).length).sort((a, b) => Math.hypot(a.x - mid, a.y - 184) - Math.hypot(b.x - mid, b.y - 184)).slice(0, 5);
  camps.forEach((S, ci) => {
    const K = hCastleOf(S), ways = K ? [150, 170, 190, 210].map(d => [-Math.PI / 2, K.gate.x, K.yS + d, K.gate.x, K.yS, 24])
      : [...Array(16).keys()].map(k => { const a = k / 16 * 6.283; return [a, S.x - Math.cos(a) * (S.r + 150), S.y - Math.sin(a) * (S.r + 150), S.x, S.y, S.r]; });
    for (const [a, x, y, tx, ty, r] of ways) {
      let open = 0, ok = true;
      for (let j = -6; j <= 6 && ok; j++) for (let i = -6; i <= 6 && ok; i++) { const X = x + i * 16, Y = y + j * 16; if (!hInCountry(X, Y, 40)) { ok = false; break; } const kd = C.k[hTileOf(X, Y)]; if (Math.max(Math.abs(i), Math.abs(j)) <= 3 && !HK_COST[kd]) ok = false; if (kd === HK.grass || kd === HK.road) open++; }
      if (ok && !hOpenLine(x, y, tx - Math.cos(a) * (r + 20), ty - Math.sin(a) * (r + 20), 0)) ok = false;
      const score = open - ci * 12; if (ok && (!best || score > best.score)) best = { score, x, y, a, sx: tx, sy: ty, r, id: S.id, tier: K ? K.tier : 'camp' };
    }
  });
  return best;
})()"""


SAVED = set()


def save(t, name):
    if ONLY and name not in ONLY:
        return
    t.js("for (let i = 0; i < 60; i++) render(1)"); png = t.pg.screenshot(); os.makedirs(OUT, exist_ok=True)
    Image.open(io.BytesIO(png)).convert('RGB').save(os.path.join(OUT, name), 'JPEG', quality=86, optimize=True, progressive=True); print('saved', name, flush=True); SAVED.add(name)


# witchcraft some way along: spells, runes cut, a satchel, two draughts, pages of lore and of the bestiary, and the old places near home found
WITCH = """(() => {
  const W = HS.witch; for (const k of ['bolt', 'frost', 'hex', 'leech', 'familiar', 'ward', 'storm']) hLearn(k, '');
  W.slot = ['bolt', 'hex', 'frost', 'storm']; W.runes = ['kaun', 'isa', 'algiz', 'sowilo']; W.rune = { w: 'kaun', a: 'algiz' }; W.arun = { w: 'sowilo', a: '' };
  Object.assign(W.bag, { fang: 3, ash: 5, wisp: 2, heart: 1, sigil: 2, eye: 1, cinder: 2, root: 4 }); W.brews = { ess: 2, night: 1 }; W.ess = 46; W.max = 10;
  W.lore = ['stones', 'rune1', 'rune2', 'hut', 'crypt', 'tower', 'camp']; W.seen = { wolf: [1, 14], dire: [1, 3], boar: [1, 4], husk: [1, 9], wraith: [1, 2], cultist: [1, 5] };
  for (const p of HC.wild) if (['obelisk', 'hut', 'crypt', 'tower', 'camp'].includes(p.k) && HC.regs[p.reg].ring <= 1) W.wild[p.id] = 2; HBESTS.t = 1e12;
})()"""


# the grimoire, open at its spells; and the standing stones after dark, the squads behind you with their lanterns
def witchcraft(t):
    t.js(WITCH); t.js(CLEAR)
    t.pg.mouse.move(1118, 628); t.js("hGrimOpen('spells')"); t.step(3); save(t, 'hearth_grimoire.jpg'); t.js('closeUI()'); t.step(3)
    # (just south of the ring, facing it, the squads behind; the mouse a little above the middle leans the view onto the stones)
    p = t.js("(() => { const p = HC.wild.find(q => q.k === 'stones'); return [p.x, p.y, p.r]; })()")
    t.pg.evaluate(PUT, [p[0], p[1] + p[2] + 34, -math.pi / 2]); t.pg.mouse.move(560, 190)
    t.js("G.clock = .8; for (let i = 0; i < 300; i++) { tick(); render(1); }"); t.js(CLEAR); save(t, 'hearth_witch_stones.jpg')
    t.pg.mouse.move(1118, 628); t.pg.evaluate(PUT, [t.js("hMid()") + 30, 191, 0]); t.js("HBESTS.t = 0"); t.js(DAY); t.step(200); t.js(CLEAR)


# the village: the square on a market morning, and the same at dusk with the lamplighter on the round.
# The squads are sent to hold the east end for these two (they would fill the square), the bear at heel goes to its pen (it would
# stand in front of a stall), and three fields are given no hands
# (and nothing else more than it has), so that there are people with no trade about, to look over the stalls and sit by the
# fire. All of it is put back afterwards.
def village(t, mid):
    t.js("HARMY.sel = 15; hOrder('hold', %d, 191); HARMY.sel = 0; for (const b of HS.beasts) if (b.role === 'heel') { b.heelT = 1; hBeastRole(b, 'pen'); }" % (mid + 330))
    t.js("(() => { for (const k of hWorkKeys()) HS.lots[k].w = ['-2s', '2s', '3s'].includes(k) ? 0 : HS.folk.filter(f => f.job === k).length; hAssign(); for (const f of HS.folk) if (!f.job) { f.x = f.px = hMid() + (Math.random() - .5) * 200; f.y = f.py = f.lane; f.st = 'idle'; f.t = 0; f.wait = 30; } })()")
    # (the mouse at the top of the screen leans the view up the street, onto the far row)
    stand = "(([x, y]) => { const c = HU.cmd; c.x = c.px = hMid() + x; c.y = c.py = y; c.ang = Math.PI / 2; TOWN.snap = 1; })"
    t.pg.mouse.move(560, 2)
    t.js("(() => { G.clock = .2; for (let i = 0; i < 3; i++) tick(); })()"); t.step(500)
    t.pg.evaluate(stand, [-44, 212]); t.step(40); t.js(CLEAR); save(t, 'hearth_village.jpg')
    # dusk: the round begun at the market and gone out along the west end, the lamps lit so far, and the idle at the fire
    t.js("(() => { G.clock = .586; for (let i = 0; i < 3; i++) tick(); HVIL.lit = {}; HVIL.ppl = HVIL.ppl.filter(e => e.k !== 'lamp'); })()")
    t.until("HVIL.lit['s-3'] && !HVIL.lit['s-2']", 4000, 10)
    t.pg.evaluate(stand, [-100, 200]); t.step(30); t.js(CLEAR); save(t, 'hearth_dusk.jpg')
    t.pg.mouse.move(1118, 628); t.js(DAY); t.js("(() => { HVIL.lit = {}; for (const k of hWorkKeys()) delete HS.lots[k].w; hAssign(); for (const b of HS.beasts) if (b.heelT) { delete b.heelT; hBeastRole(b, 'heel'); } })()"); t.pg.evaluate(PUT, [mid + 30, 191, 0]); t.js("HARMY.sel = 15; hOrder('post'); HARMY.sel = 0"); t.step(60); t.js(CLEAR)


# the town keeping itself: at work on a quiet morning, with the signs over heads (TOWN MARKS: ALL); then raiders at the gates,
# the bell rung, its ringer at the rope and the town making for the keep. Afterwards the raiders are put down, the all clear
# rung, and the town set to rights (the rivals as they were, no raid to come, the gates whole and nothing burning)
def townlife(t, mid):
    stand = "(([x, y]) => { const c = HU.cmd; c.x = c.px = hMid() + x; c.y = c.py = y; c.ang = Math.PI / 2; TOWN.snap = 1; })"
    t.js(DAY); t.step(600)
    t.pg.mouse.move(560, 2)
    t.pg.evaluate(stand, [190, 196]); t.js("SETTINGS.marks = 'all'"); t.step(40); t.js(CLEAR); save(t, 'hearth_work.jpg'); t.js("SETTINGS.marks = 'near'")
    t.js("""(() => { window._rv = HS.rivals.map(r => [r.cd, r.truce]); for (const r of HS.rivals) { r.cd = 0; r.truce = 0; } HS.raid = null; const R = hRaidStart('assault') || hRaidStart(); if (!R) return;
      for (const g of R.groups) { g.wait = 0; g.x = hGateX(g.side) + g.side * 240; g.y = 184; g.pi = g.pts.length; } })()""")
    t.pg.evaluate(stand, [40, 200])
    print('bell', t.until("HDEF.ringer && HDEF.ringer.act === 'ring' && HDEF.swing > 26", 900, 1))
    t.js(CLEAR); save(t, 'hearth_bell.jpg')
    t.js("(() => { for (const u of HU.list) if (u.team >= 3 && hAlive(u)) hHit(null, u, 9999); })()"); print('all clear', t.until("!HDEF.on && !HDEF.toll", 3000, 20)); t.step(200)
    t.js("""(() => { (window._rv || []).forEach(([cd, truce], i) => { const r = HS.rivals[i]; if (r) { r.cd = cd; r.truce = truce; } }); HS.raid = null; HS.nextRaid = 1e9;
      for (const s of ['w', 'e']) { const g = HS.gate[s]; if (g.lv) { g.hp = HGATE[g.lv].hp; g.down = 0; } } for (const k in HS.lots) { const L = HS.lots[k]; if (L.fire) { L.fire = 0; L.out = 0; delete L.bucket; } } })()""")
    t.js(WHOLE); t.pg.mouse.move(1118, 628); t.js(DAY); t.js(CLEAR); t.pg.evaluate(PUT, [mid + 30, 191, 0]); t.js("HARMY.sel = 15; hOrder('post'); HARMY.sel = 0"); t.step(60); t.js(CLEAR)


# the strongholds, on the country of seed 50 (it has one of each on dry ground): a fortress stormed, its gate broken in and the
# squads through it; and an outlaws' fort fallen, its stores broken open and the warden at its armoury.
# Taken last (the country is not the one the town began with afterwards).
STRONG = {'hearth_fortress.jpg', 'hearth_fort.jpg', 'hearth_conquest.jpg', 'hearth_grand.jpg', 'hearth_siege.jpg', 'hearth_marks.jpg'}
SEEDED = """(seed => { SEED = seed; HC.key = null; hCountryMake(); HS.rivals = []; hRaidBegin(); for (const rv of HS.rivals) { rv.truce = 0; rv.out = 0; } HU.truce = {};
  const by = {}; for (const K of Object.values(HC.castles)) if (!K.wet && K.tier === K.lay && by[K.tier] === undefined) by[K.tier] = K.id; return by; })"""
STAND = "(([x, y, a]) => { const c = HU.cmd; c.x = c.px = x; c.y = c.py = y; c.ang = a; c.path = null; c.mx = null; c.st = 'idle'; c.inv = 1e9; TOWN.snap = 1; })"


# (no shouts, and no great beast's name across the top: it would stand over the walls)
QUIET = "(() => { TOWN.pops.length = 0; HWITCH.boss = null; })()"
# (everyone back on their feet and whole)
WHOLE = "(() => { for (const a of HS.army) { if (a.dn) hDownEnd(a, true, true); a.hp = 1; if (a.u && hAlive(a.u)) { a.u.hp = a.u.maxhp; a.u.inv = 0; } } })()"


# the town's tiers and the upgrade trees: the nearest stronghold taken (a trophy), the town come up to its tier, the
# TIERS page; the settlement's tree; and the warband's, with a choice made in it (skirmishers, over the shield wall)
def tiers(t):
    t.js("""(() => { const mid = hMid(), s = HC.sites.filter(q => q.kind === 'camp' && hCastleOf(q)).sort((a, b) => Math.hypot(a.x - mid, a.y - 184) - Math.hypot(b.x - mid, b.y - 184))[0];
      if (s) hTrophy(s, HCT_RANK[hCastleOf(s).tier]); for (let i = 0; i < 5; i++) hTierTick(); })()""")
    t.pg.mouse.move(1000, 600); t.js(CLEAR)
    t.js("hLedger('quests', 'tiers')"); t.step(2); save(t, 'hearth_tiers.jpg')
    t.js("hLedger('upgrades', 'town')"); t.step(2); save(t, 'hearth_council.jpg')
    t.js("(() => { Object.assign(HS.tech, { maps: 1, muster: 1, drill: 1, skirm: 1 }); hLedger('upgrades', 'war'); })()"); t.step(2); save(t, 'hearth_trees.jpg')
    t.js("(() => { for (const k of ['maps', 'muster', 'drill', 'skirm']) delete HS.tech[k]; HLED.sec.upgrades = 'town'; closeUI(); })()"); t.step(3); t.js(CLEAR); t.pg.mouse.move(1118, 628)


# laying a building out: the warden on the near side of the street toward its east end, the land's edge pegged out in
# gold past the last buildings, and an inn in hand over open ground (as near the middle of the view as there is room for
# one, with a square to spare all round, so that the view leaning toward the pointer cannot tip it onto its neighbour),
# its squares green
LAYOUT = """(() => { const c = HU.cmd, x = hMid() + 330, y = HPLAN.s - 10; c.x = c.px = x; c.y = c.py = y; c.ang = 0; c.path = null; c.mx = null; c.st = 'idle'; TOWN.snap = 1; })()"""
SPOT = """(kind => { const u = HU.cmd, ok = (x, y, open) => !hFreeWhy(kind, x, y, { seed: 3 }) && (!open || !HFREE.chk.fell.length); let best = null, bd = 1e9;
  for (const open of [1, 0]) { if (best) break;
    for (let y = u.y - 110; y <= u.y + 90; y += 6) for (let x = u.x - 220; x <= u.x + 220; x += 6) { const g = hGridAt(kind, x, y, 3), d = Math.hypot(g[0] - u.x - 30, g[1] - u.y);
      if (d >= bd || !ok(g[0], g[1], open) || open && ![[-24, 0], [24, 0], [0, -24], [0, 24]].every(([a, b]) => ok(g[0] + a, g[1] + b, 0))) continue; best = g; bd = d; } }
  if (!best) return null; const c = HU.cmd; c.x = c.px = best[0] + 50; c.y = c.py = Math.min(best[1] - 24, 184 + 140); TOWN.snap = 1;   // (the warden just beside it, so the view is on it; and at home, or nothing is laid out)
  return [best[0], best[1] - hFoot(kind, 1, 3)[1] * 12]; })"""
# (where a point of the ground is on the screen now)
ONSCREEN = "(([x, y]) => [Math.round((x - TOWN.vl) * TOWN.z), Math.round((y - TOWN.vt) * TOWN.z)])"


def layout(t):
    t.js(LAYOUT); t.js(DAY); t.step(60); t.js(CLEAR)
    kind = t.js("['tavern', 'house'].find(k => !hBuildInfo(k).why)")
    t.js("(k => { hPlaceStart(k, false); TOWN.place.seed = 3; })('%s')" % kind)
    at = t.js(SPOT + "('%s')" % kind); print('layout', kind, at, flush=True)
    if at:
        # (the view leans a little toward the pointer: aim again once it has, until the ghost stands on the spot)
        t.step(40)
        for _ in range(4):
            xy = t.js(ONSCREEN + '(%s)' % at); t.pg.mouse.move(xy[0], xy[1]); t.step(30); t.js("for (let i = 0; i < 60; i++) render(1)")
        print('ghost', t.js("(() => { const g = hPlaceGhost(); return g && [g.x, g.y, g.why, g.chk.fell.length]; })()"), flush=True)
        t.js(CLEAR); save(t, 'hearth_build.jpg')
    t.js("TOWN.place = null"); t.pg.mouse.move(1118, 628); t.step(3)
    # the same kind laid out, and going up: the town's people walked out to it with their hammers, its plan faint over the
    # ground, the bar over it and a mark for each pair of hands (the warden standing by it, lending theirs). North of the
    # street, its front to it: the ghost's spot above can be out by the south wall, and the wall would stand in front of them
    if at:
        key = t.js("""(k => { for (const r of HCOST) HS.stock[r] = Math.max(HS.stock[r], 300); HS.queue = []; const cx = hMid() + 300, cy = 168; let best = null, bd = 1e9;
          for (let y = 60; y <= 176; y += 6) for (let x = cx - 480; x <= cx + 480; x += 6) { const g = hGridAt(k, x, y, 3), d = Math.hypot(g[0] - cx, (g[1] - cy) * 2);
            if (d >= bd || hFreeWhy(k, g[0], g[1], { seed: 3 })) continue; best = g; bd = d; }
          return best && hBuildAt(k, best[0], best[1], 3) ? HS.queue[HS.queue.length - 1] : null; })('%s')""" % kind)
        print('raising', key, flush=True)
        if key:
            t.js("(k => { const r = hLotRect(k), c = HU.cmd; c.x = c.px = r[0] + r[2] + 14; c.y = c.py = r[1] + r[3] - 2; c.ang = Math.PI; c.path = null; c.mx = null; TOWN.snap = 1; })('%s')" % key)
            # (as if a while had gone by: any trees on its ground already down, and the town's spare hands walked out to it;
            # from the street they can have a long way round to it, past a row of buildings)
            t.js("(k => { for (const e of HS.fell.filter(e => e[1] === k)) { const o = hTo(e[0]); hFellDrop(e); if (o >= 0) hCutTile(o, false); } for (let i = 0; i < 3; i++) tick(); const [x, y] = hLotAt(k); HS.folk.filter(f => !f.job && !f.out).forEach((f, i) => { f.x = f.px = x - 40 + i * 9; f.y = f.py = y + 8; f.rt = null; f.st = 'idle'; f.chat = null; }); })('%s')" % key)
            t.until("(k => { const L = HS.lots[k]; return !L || !L.up || L.b > .3; })('%s')" % key, 4000, 5)
            print('raised so far', t.js("(k => HS.lots[k] && [r2(HS.lots[k].b), HWORK.crew, HWORK.wd])('%s')" % key), flush=True)
            # (the pointer in the middle, so the view does not lean off it)
            t.pg.mouse.move(560, 330); t.js("for (let i = 0; i < 40; i++) render(1)")
            t.js(CLEAR); t.js("TOWN.pops.length = 0"); save(t, 'hearth_raising.jpg'); t.pg.mouse.move(1118, 628)
            t.until("(k => { const L = HS.lots[k]; return !L || !L.up; })('%s')" % key, 6000, 30)


# the sanctuary on the first morning (nothing of it has been made good in the grown town): the fallen forge in its
# clearing, the warden come up to it from the road
SANCT = {'hearth_sanctuary.jpg'}


def sanctuary(t):
    p = t.js("(() => { const s = hSanctAt('smithy'); return s && [s.x, s.y]; })()")
    if not p: return
    t.pg.evaluate(STAND, [p[0] + 44, p[1] + 30, -math.pi / 2]); t.js(DAY); t.pg.mouse.move(560, 2); t.step(40)
    t.js(CLEAR); t.js(QUIET); save(t, 'hearth_sanctuary.jpg'); t.pg.mouse.move(1118, 628)
    t.pg.evaluate(STAND, [t.js("hMid()") + 30, 191, 0]); t.step(20)


# the trails: the warden on the north lane a little way off the road, the pointer on its waymark, which says where it leads
TRAILS = {'hearth_trails.jpg'}
AT = "([wx, wy]) => { render(1); const r = cv.getBoundingClientRect(), k = r.width / cv.width; return [r.left + (wx - TOWN.vl) * TOWN.z * k, r.top + (wy - TOWN.vt) * TOWN.z * k]; }"


def trails(t):
    if ONLY and not ONLY & TRAILS: return
    # (a waymark out past the walls, where a trail leaves the walk round the town: the warden a little down it, the pointer on its board)
    q = t.js("""(() => { const C = HC, m = hMid(), h = hTownHalf(); let best = null, bs = 1e9;
      for (let i = 0; i < C.wmarks.length; i++) { const b = C.wmarks[i], d = Math.abs(b[1] - m) - h; if (d < 60 || d > 900) continue;
        const s = Math.abs(d - 260) + Math.abs(b[0] - 190) * .5 - (C.wmarkTo[i].length > 1 ? 120 : 0); if (s < bs) { bs = s; best = [b[1], b[0], i]; } }
      if (!best) return null; const P = C.trails[C.wmarkTo[best[2]][0]].pts; let j = 0;
      for (let k = 1; k < P.length; k++) if (Math.hypot(P[k][0] - best[0], P[k][1] - best[1]) < Math.hypot(P[j][0] - best[0], P[j][1] - best[1])) j = k;
      const w = P[Math.min(P.length - 1, j + 2)]; return [best[0], best[1], w[0], w[1]]; })()""")
    if not q: return
    t.js("for (const u of HU.list) if (u.team !== 0 && u !== HU.cmd) u.gone = true; for (let i = 0; i < 20; i++) tick()")   # (no foes in the picture)
    t.pg.evaluate(STAND, [q[2], q[3] + 6, math.atan2(q[1] - q[3], q[0] - q[2])]); t.js(DAY); t.pg.mouse.move(560, 200); t.step(40)
    for _ in range(4):
        p = t.pg.evaluate(AT, [q[0], q[1] - 6]); t.pg.mouse.move(p[0], p[1]); t.step(12)
    t.js(CLEAR); t.js(QUIET); t.step(2); save(t, 'hearth_trails.jpg'); t.pg.mouse.move(1118, 628)
    t.pg.evaluate(STAND, [t.js("hMid()") + 30, 191, 0]); t.step(20)


# room to breathe (brief 5, part 3): the town in the morning, wheeled out a step: calm grass, the wood stood back, the
# street's lamps and garden trees at every second gap, and room between the buildings
SPACE = {'hearth_space.jpg'}


def space(t):
    if ONLY and not ONLY & SPACE: return
    t.js("for (const u of HU.list) if (u.team !== 0 && u !== HU.cmd) u.gone = true; for (let i = 0; i < 20; i++) tick()")   # (no foes in the picture)
    t.pg.evaluate(STAND, [t.js("hMid()") - 150, 196, 0]); t.js(DAY); t.pg.mouse.move(640, 300)
    z0 = t.js("TOWN.zoomD")
    t.pg.mouse.wheel(0, 240); t.js("render(1)"); t.step(40); t.pg.mouse.move(1118, 628)
    t.js(CLEAR); t.js(QUIET); t.step(2); save(t, 'hearth_space.jpg')
    t.js("TOWN.zoomD = %s; TOWN.snap = 1" % json.dumps(z0)); t.pg.evaluate(STAND, [t.js("hMid()") + 30, 191, 0]); t.step(20)


# out on the roads: a waystone lit at dusk where the roads cross, the warden come up the road to it; and
# the board of where the road goes from it (the hearth, and the other waystone lit)
WAY = {'hearth_wayside.jpg', 'hearth_travel.jpg'}
B1 = {'hearth_odds.jpg', 'hearth_terms.jpg'}


# brief 4, phase 1: the odds over a hostile band near you, out past the lamps; and the terms card from the war table
def brief1(t):
    if ONLY and not ONLY & B1: return
    x = t.js("(() => { let x = hMid() + hTownHalf(); while (hClaimGap(x, HPLAN.walk) < 220 && x < hMid() + 6000) x += 10; return x; })()")
    t.js("HARMY.sel = 15; hOrder('post'); HARMY.sel = 0; HS.told.leash = 1; HBESTS.t = 1e12; HSITE.ambT = 1e15; HS.nextRaid = 1e9")
    t.pg.evaluate(STAND, [x, 184, 0]); t.step(10)
    t.js("(() => { const q = hWildBand('wolf', 3, %d, 184, 2, { st: 'hunt', dark: 1 }); for (const u of q.units) { u.calm = 0; u.inv = 0; u.x = u.px = %d + ((u.id * 37) %% 40); u.y = u.py = 184 + ((u.id * 13) %% 30) - 15; } })()" % (x + 150, x + 150))
    t.step(4); t.js(CLEAR); t.js(QUIET); save(t, 'hearth_odds.jpg')
    t.js("for (const u of HU.list) if (u.team !== 0 && u !== HU.cmd) u.gone = true; for (let i = 0; i < 20; i++) tick()")
    t.pg.evaluate(STAND, [t.js("hMid()") + 30, 191, 0]); t.step(20); t.js(CLEAR)
    t.js("(() => { const r = HS.rivals[0]; r.str = Math.max(r.str, 4); r.truce = 0; r.grudge = 0; hTermsAsk(r); })()"); t.step(2); save(t, 'hearth_terms.jpg')
    t.js("TOWN.ask = null"); t.step(3)


# brief 4, phase 3: a pack of wolves ringing the warden, one crouched to dart in; the plate over the foe the pointer is
# on (its name, health and threat), its band's tag above it; the ember bolt's reach on the ground with the pointer on a
# foe past it (TOO FAR); and a fight under the trees: the leaves faded back about it, whoever is still under them outlined
B3 = {'hearth_wolves.jpg', 'hearth_plate.jpg', 'hearth_reach.jpg', 'hearth_canopy.jpg'}
# (where a unit is on the page, for the pointer)
AIM = """(id => { const f = HU.list.find(u => u.id === id); render(1); const b = cv.getBoundingClientRect(), k = b.width / cv.width; return [b.left + (f.x - TOWN.vl) * TOWN.z * k, b.top + (f.y - 8 - TOWN.vt) * TOWN.z * k]; })"""
# (outlaws, standing where they are put, facing the warden: [x, y, n]; their ids)
STILL3 = """(([x, y, n]) => { const M = []; hOutlaws(x, y, n, 1, M); const q = M[0].sq; q.brain = () => {}; q.units.forEach((u, i) => { u.brain = () => {}; u.calm = 0; u.x = u.px = x + (i % 2) * 18; u.y = u.py = y - 16 + i * 16; u.ang = Math.PI; }); hGridBuild(); return q.units.map(u => u.id); })"""


def aim(t, fid):
    # (the view leans toward the pointer: brought into the view on the foe's side first, then put on it until it settles)
    t.pg.mouse.move(820, 300); t.step(20)
    for _ in range(6):
        p = t.pg.evaluate(AIM, fid); t.pg.mouse.move(p[0], p[1]); t.step(12)


def brief3(t):
    if ONLY and not ONLY & B3: return
    # (the bear at heel goes to its pen for these: it would stand in the middle of each)
    t.js("HBESTS.t = 1e12; HSITE.ambT = 1e15; HS.nextRaid = 1e9; HARMY.sel = 15; hOrder('post'); HARMY.sel = 0; HS.told.leash = 1; for (const b of HS.beasts) if (b.role === 'heel') { b.heelT = 1; hBeastRole(b, 'pen'); }")
    # (open ground out past the lamps: nothing by it to search or read (its sign would stand over the foes), no tall trees
    # over the foes' ground, not in the ash, and far enough from the country's edge that the view is not held short of it)
    x, y = t.js("""(() => { const C = HC, mx = hMid(), out = [], ci = C.W >> 8, cj = C.H >> 8;
      const busy = (X, Y) => C.way.spots.some(p => Math.hypot(p.x - X, p.y - Y) < 300) || C.sites.some(s => Math.hypot(s.x - X, s.y - Y) < 420);
      const tall = (X, Y) => { let n = 0; for (let j = Math.floor((Y - 160 - C.y0) / 256); j <= Math.floor((Y + 160 - C.y0) / 256); j++) for (let i = Math.floor((X - 40 - C.x0) / 256); i <= Math.floor((X + 300 - C.x0) / 256); i++) {
        if (i < 0 || j < 0 || i > ci || j > cj) continue; for (const q of hThings(i, j)) if (q[1] > X - 40 && q[1] < X + 300 && Math.abs(q[0] - Y) < 160 && hearthSprite(q[2], q[3], q[4]).h > 18) n++; } return n; };
      for (let r = 450; r <= 1500; r += 150) for (let a = 0; a < 24; a++) { const X = Math.round(mx + Math.cos(a / 12 * Math.PI) * r), Y = Math.round(184 + Math.sin(a / 12 * Math.PI) * r * .7);
        if (X - 720 < C.x0 || X + 720 > C.x0 + C.W || Y - 420 < C.y0 || Y + 420 > C.y0 + C.H) continue;
        if (hClaimGap(X, Y) < 300 || busy(X, Y) || hRegAt(X, Y).bio === 'ash' || !hWalkLine(X, Y, X + 250, Y + 30) || !hWalkLine(X, Y, X + 250, Y - 30)) continue;
        out.push([tall(X, Y) * 200 + r, X, Y]); }
      out.sort((a, b) => a[0] - b[0]); return out.length ? [out[0][1], out[0][2]] : [mx + hTownHalf() + 400, 184]; })()""")
    print('brief3 ground', x, y, flush=True)
    # the wolves
    t.pg.evaluate(STAND, [x, y, 0]); t.step(10); t.js(DAY)
    t.js("(() => { const q = hWildBand('wolf', 3, %d, %d, 1, { stalk: 1 }, null); q.units.forEach(u => { u.calm = 0; u.inv = 0; }); return 1; })()" % (x + 120, y))
    ok = t.until("HU.list.some(u => hAlive(u) && u.look && u.look.beast && u.crouch > 0 && HU.t - u.crouch > 6)", 1500, 2)
    t.js(CLEAR); t.js(QUIET); save(t, 'hearth_wolves.jpg')
    t.js("for (const u of HU.list) if (u.team !== 0 && u !== HU.cmd) u.gone = true; HU.cmd.hp = HU.cmd.maxhp; for (let i = 0; i < 30; i++) tick()")
    # the plate, and the bolt's reach
    t.pg.evaluate(STAND, [x, y, 0]); t.step(10)
    # (a little below the road, so that the band's tag stands clear of the corner map)
    ids = t.pg.evaluate(STILL3, [x + 95, y + 32, 3])
    aim(t, ids[1]); t.js(CLEAR); t.js(QUIET); save(t, 'hearth_plate.jpg')
    far = t.pg.evaluate(STILL3, [x + 238, y + 22, 1])[0]
    t.js("(() => { const W = HS.witch; if (!W.known.includes('bolt')) hLearn('bolt', ''); W.slot[0] = 'bolt'; W.ess = Math.max(W.ess, 40); HWITCH.cd = {}; })()")
    aim(t, far); t.js(CLEAR); t.js(QUIET); t.key('z'); t.step(3); save(t, 'hearth_reach.jpg')
    t.js("for (const u of HU.list) if (u.team !== 0 && u !== HU.cmd) u.gone = true; for (let i = 0; i < 30; i++) tick()"); t.pg.mouse.move(1118, 628)
    # under the trees: the tallest stand of trees out of the town, and outlaws on the warden there
    w = t.js("""(() => { const C = HC, mx = hMid(); let best = null;
      for (let j = 0; j < (C.H >> 8); j++) for (let i = 0; i < (C.W >> 8); i++) for (const q of hThings(i, j)) { const s = hearthSprite(q[2], q[3], q[4]); if (s.h < 32) continue; const d = Math.hypot(q[1] - mx, q[0] - 184); if (d < 600 || d > 1800) continue;
        let n = 0; for (const r of hThings(i, j)) if (Math.hypot(r[1] - q[1], r[0] - q[0]) < 90 && hearthSprite(r[2], r[3], r[4]).h >= 28) n++; if (!best || n > best.n) best = { n, x: q[1], y: q[0] + 6 }; }
      return best; })()""")
    if w:
        t.pg.evaluate(STAND, [w['x'], w['y'], 0]); t.step(20); t.js(DAY)
        t.js("(() => { const M = []; hOutlaws(%f, %f, 3, 1, M); for (const u of M[0].sq.units) { u.calm = 0; u.x = u.px = %f + 40 + (u.id %% 3) * 12; u.y = u.py = %f - 20 + (u.id %% 5) * 10; } hGridBuild(); return 1; })()" % (w['x'] + 50, w['y'], w['x'], w['y']))
        t.pg.mouse.move(600, 300); t.step(70); t.js(CLEAR); t.js(QUIET); save(t, 'hearth_canopy.jpg')
        t.js("for (const u of HU.list) if (u.team !== 0 && u !== HU.cmd) u.gone = true; for (let i = 0; i < 30; i++) tick()"); t.pg.mouse.move(1118, 628)
    t.js("for (const b of HS.beasts) if (b.role === 'pen' && b.heelT === 1) { b.heelT = 0; hBeastRole(b, 'heel'); }")
    t.pg.evaluate(STAND, [t.js("hMid()") + 30, 191, 0]); t.js(DAY); t.step(20)


# brief 4, phase 4: a raid called, its road and its time on the strip; raiders holding the fire, its ring and the bar
# filling; the doused hearth after a sack, with its prompt and the goal of the way back; and a soldier down, the cross
# over them and their time on the squads' strip, beside a squad whose wounded lie abed. (It leaves the town sacked and
# its gates down, so it is taken last of the town's own pictures)
B4 = {'hearth_horn.jpg', 'hearth_hold.jpg', 'hearth_doused.jpg', 'hearth_down.jpg', 'hearth_ram.jpg'}


def brief4(t):
    if ONLY and not ONLY & B4: return
    mid = t.js("hMid()")
    t.js("HBESTS.t = 1e12; HSITE.ambT = 1e15; HS.nextRaid = 1e9; for (const b of HS.beasts) if (b.role === 'heel') { b.heelT = 1; hBeastRole(b, 'pen'); }")
    t.pg.evaluate(STAND, [mid + 30, 191, 0]); t.js(DAY); t.step(20); t.js(CLEAR)
    # a raid with a decision in it (4.9): a ram brought up the road, two to push it, its banner and the words over it
    if not ONLY or 'hearth_ram.jpg' in ONLY:
        side = t.js("""(() => { for (const r of HS.rivals) { r.cd = 0; r.truce = 0; r.str = Math.max(6, r.str); } HS.raid = null; HTW.force = 'ram'; const R = hRaidStart('assault', 0, 8);
          if (!R || !R.tw) { if (R) { HS.raid = null; } return 0; } const g = R.groups[0]; g.x = hGateX(g.side) + g.side * 520; g.y = 184; g.pi = g.pts.length - 1; g.wait = 0; return g.side; })()""")
        print('ram', side, flush=True)
        if side:
            t.until("HTW.ram && HTW.ram.st === 'roll'", 3000, 5); t.step(150)
            t.js("(() => { const M = HTW.ram; if (!M) return; for (const u of HS.raid.units) if (!M.crew.includes(u)) u.gone = true; const c = HU.cmd; c.x = c.px = M.x - M.sd * 80; c.y = c.py = 168; c.ang = M.sd > 0 ? 0 : Math.PI; c.inv = 1e9; c.st = 'idle'; TOWN.snap = 1; })()")   # (the band gone on ahead: the ram, its crew and its words; the camera is on the warden, a little up the road)
            t.pg.mouse.move(560 + side * 60, 330); t.step(4); t.js(QUIET); save(t, 'hearth_ram.jpg')
        t.js("(() => { const R = HS.raid; if (R) for (const u of R.units) u.gone = true; HS.raid = null; HTW.ram = null; HTW.site = null; HTW.force = ''; for (const sd of ['w', 'e']) HS.gate[sd] = { lv: 3, hp: HGATE[3].hp }; HS.nextRaid = 1e9; return 1; })()")
        t.pg.evaluate(STAND, [mid + 30, 191, 0]); t.step(60); t.js(CLEAR)
    # the horn: a raid called, and the strip names its road and counts down to it
    side = t.js("""(() => { for (const r of HS.rivals) { r.cd = 0; r.truce = 0; } HS.raid = null; const R = hRaidStart('assault', 0, 6); return R ? R.side : 0; })()""")
    t.until("HS.raid && HS.raid.seen", 9000, 10); t.step(40); t.pg.mouse.move(560 + side * 120, 300); t.step(10); t.js(QUIET); save(t, 'hearth_horn.jpg')
    # the hold: the soldiers abed and the gates down, the raiders at the fire (nothing kills them, and nothing breaks
    # their nerve), the warden at the far end of the town until the bar is past half, then near enough to see it
    t.js("""(() => { for (const sd of ['w', 'e']) { HS.gate[sd].lv = 0; HS.gate[sd].hp = 0; HS.gate[sd].down = 0; } HS.army.forEach((a, i) => { if (a.dn) hDownEnd(a, true, false); a.w = 30000; a.tr = 0; a.aw = 0; });
      const R = HS.raid; for (const g of R.groups) { g.wait = 0; g.x = hGateX(g.side) + g.side * 200; g.y = 184; g.pi = g.pts.length; } HS.stock.wood = Math.max(HS.stock.wood, 60); return 1; })()""")
    t.until("HS.raid && HS.raid.units.some(u => hAlive(u))", 3000, 10)
    # (unhurt, not tougher: their odds tags over them stay true)
    t.js("(() => { for (const u of HS.raid.units) if (hAlive(u)) u.inv = 1e9; for (const q of HS.raid.sq) if (q.wb) q.wb.noRun = 1; return 1; })()")
    far = "(() => { const c = HU.cmd, s = HS.raid ? HS.raid.side : 1; c.x = c.px = hMid() - s * (hTownHalf() - 30); c.y = c.py = 184; c.inv = 1e9; })()"
    for k in range(400):
        t.js(far); t.step(30)
        if t.js("!HS.raid || HS.raid.hold / BALANCE_CONFIG.raid.sack.hold >= .6 || HS.raid.sacked"): break
    t.pg.evaluate(STAND, [mid - side * 90, 214, -side * 0.3]); t.pg.mouse.move(560 + side * 60, 250); t.step(6); t.js(CLEAR); t.step(2); t.js(QUIET); save(t, 'hearth_hold.jpg')   # (CLEAR: the banner would lie over the fire)
    # the sack, and the doused fire after it: its prompt at the hearth, and the way back at the top left
    for k in range(200):
        t.js(far); t.step(30)
        if t.js("!HS.raid || HS.raid.sacked"): break
    t.until("!HS.raid", 9000, 60)
    t.js("(() => { const c = HU.cmd; c.x = c.px = hMid() + 6; c.y = c.py = HPLAN.fire + 16; c.inv = 1e9; c.ang = -Math.PI / 2; TOWN.snap = 1; })()"); t.js(CLEAR); t.pg.mouse.move(560, 300); t.step(12); t.js(QUIET); save(t, 'hearth_doused.jpg')
    # (the town made whole again for what comes after: the fire lit, the gates up, everyone out of bed)
    t.js("""(() => { if (HS.doused > 0) hRelight(); HS.doused = 0; HS.rebuild = null; for (const sd of ['w', 'e']) HS.gate[sd] = { lv: 3, hp: HGATE[3].hp }; for (const a of HS.army) { a.w = 0; a.hp = 1; }
      Object.assign(HS.stock, { wood: 640, stone: 512, food: 388, iron: 127 }); HS.nextRaid = 1e9; return 1; })()""")
    t.pg.evaluate(STAND, [mid + 30, 191, 0]); t.js(DAY); t.step(240); t.js(CLEAR)
    # one of yours down: the cross over them with their time, the mark on their squad's row; squad III abed
    who = t.js("""(() => { const A = HS.army; for (const a of A) if (a.sq === 2) { a.w = 6000; } const a = A.find(a => a.sq === 0 && a.u && hAlive(a.u)); if (!a) return null; const u = a.u, c = HU.cmd;
      u.x = u.px = c.x + 60; u.y = u.py = c.y + 10; u.hp = 0; hSoldierFall(u, null); return a.n; })()""")
    print('down', who, flush=True)
    t.step(130); t.pg.mouse.move(600, 320); t.step(4); t.js(QUIET); save(t, 'hearth_down.jpg')
    t.js("(() => { for (const a of HS.army) { if (a.dn) hDownEnd(a, true, true); a.w = 0; } return 1; })()"); t.step(60); t.js(CLEAR)
    t.js("for (const b of HS.beasts) if (b.role === 'pen' && b.heelT === 1) { b.heelT = 0; hBeastRole(b, 'heel'); }")
    t.pg.evaluate(STAND, [mid + 30, 191, 0]); t.js(DAY); t.step(20)


def wayside(t):
    if ONLY and not ONLY & WAY: return
    s = t.js("""(() => { const mid = hMid(), L = HC.way.stones.filter(s => HC.regs[s.reg].ring === 1 && (HC.way.lamps[s.reg] || []).length > 2);
      L.sort((a, b) => Math.hypot(a.x - mid, a.y - 184) - Math.hypot(b.x - mid, b.y - 184)); return L.slice(0, 2).map(s => [s.x, s.y, s.reg]); })()""")
    if not s: return
    x, y, r = s[0]
    for q in s: t.js("(r => { HS.way.lit[r] = hTownDay(); HS.seen[r] = 1; hFogRegion(HC.regs[r]); })(%d)" % q[2])
    t.js("hWayKeptFix(); TOWN.bkey = ''; HS.nextRaid = 1e9")
    t.pg.evaluate(STAND, [x + 46, y + 40, math.pi]); t.js("(() => { G.clock = .62; for (let i = 0; i < 3; i++) tick(); })()"); t.pg.mouse.move(420, 260); t.step(40)
    t.js(CLEAR); t.js(QUIET); save(t, 'hearth_wayside.jpg'); t.pg.mouse.move(1118, 628)
    t.pg.evaluate(STAND, [x, y + 18, -math.pi / 2]); t.step(6); t.js(CLEAR)
    t.js("(() => { hTravelOpen({ k: 'stone', id: %d, x: %d, y: %d + 26 }); HWAY.sel = Math.min(1, (HWAY.dests || []).length - 1); })()" % (r, x, y)); t.step(2); save(t, 'hearth_travel.jpg')
    t.key('Escape'); t.step(3); t.js(DAY)
    t.pg.evaluate(STAND, [t.js("hMid()") + 30, 191, 0]); t.step(20)


def strongholds(t):
    pick = t.js(SEEDED + '(50)'); t.step(4); print('strongholds', pick, flush=True)
    # a great fortress, out in the far borderlands: the whole of it, from the command view, the warden well down the
    # track from its gate (that country has one: seed 50 is of the wider kind)
    g = t.js("(() => { const K = Object.values(HC.castles).find(K => K.lay === 'grand'); return K && { id: K.id, x: K.x, yN: K.yN, yS: K.yS, gx: K.gate.x }; })()")
    if g:
        t.js("(id => hFogRegion(HC.regs[HC.sites[id].reg]))(%d)" % g['id']); t.js(DAY)
        t.pg.evaluate(STAND, [g['gx'] + 24, g['yS'] + 170, -math.pi / 2]); t.step(20)
        t.key('Tab'); t.step(30); t.js("(() => { TOWN.camX = %f; TOWN.camY = %f; TOWN.snap = 1; HARMY.sel = 0; })()" % (g['x'], (g['yN'] + g['yS']) / 2 + 30)); t.step(4)
        t.js(CLEAR); t.js(QUIET); save(t, 'hearth_grand.jpg'); t.key('Tab'); t.step(20)
    # (the land round them already seen: the fog of the country before would lie over them)
    t.js("(ids => { for (const id of ids) hFogRegion(HC.regs[HC.sites[id].reg]); })(%s)" % list(pick.values()))
    t.js("(() => { HS.nextRaid = 1e9; for (const u of HU.list) if (u.boss) u.calm = 1; })()"); t.js(WHOLE); t.js(DAY)
    # the fortress: up the road to it in a line, its gate broken in, and in at the charge; the warden in its outer ward, the
    # inner wall and the keep beyond (the pointer at the top of the screen leans the view up onto them)
    f = pick.get('fortress')
    if f is not None:
        k = t.js("(K => ({ gx: K.gate.x, yS: K.yS, yN: K.yN }))(HC.castles[%d])" % f)
        t.pg.evaluate(PUT, [k['gx'], k['yS'] + 110, -math.pi / 2]); t.js("HARMY.sel = 15; hOrder('form', 'line'); HARMY.sel = 0"); t.step(50)
        t.js("(id => { const K = HC.castles[id]; hCastleGateHurt(K.gb, 1e6, HU.cmd); for (const a of HS.army) if (a.u) a.u.inv = 1e9; })(%d)" % f); t.step(6)
        t.js("HARMY.sel = 15; hOrder('charge', %d, %d); HARMY.sel = 0" % (k['gx'], k['yS'] - 70))
        t.until("(id => { const K = HC.castles[id], V = HSITE.live[id]; return !!V && V.units.filter(u => hAlive(u) && u.hurtT > HU.t - 40 && u.y < K.yS - 10).length >= 3 && HS.army.filter(a => a.u && hAlive(a.u) && a.u.y < K.yS - 8).length >= 5; })(%d)" % f, 2000, 5)
        t.pg.evaluate(STAND, [k['gx'], k['yS'] - 74, -math.pi / 2]); t.pg.mouse.move(560, 2); t.step(4); t.js(CLEAR); t.js(QUIET); save(t, 'hearth_fortress.jpg')
        t.pg.mouse.move(1118, 628)
    # the fort: its garrison gone, its stores broken open, the squads holding the ground before its gate, and the warden inside
    # at its armoury, about to break it open (the war table's TAKE, or a banner raised by its fire, would make it yours)
    o = pick.get('fort')
    if o is not None:
        t.js(WHOLE)
        k = t.js("(K => ({ gx: K.gate.x, yS: K.yS, fire: K.fire, loot: K.loot.map(p => [p.role, p.x, p.y]) }))(HC.castles[%d])" % o)
        t.pg.evaluate(PUT, [k['gx'], k['yS'] + 70, -math.pi / 2]); t.step(40)
        t.js("(id => { const V = HSITE.live[id]; if (V) { V.res.length = 0; for (const u of V.units) if (hAlive(u)) hFell(u, HU.cmd); } })(%d)" % o); t.step(80)
        t.js("(() => { for (const u of HU.list) if (u.team !== 0 && u.dead) u.gone = true; })()")
        t.js("(id => { const K = HC.castles[id], L = hLandOf(HC.sites[id]); for (const p of K.loot) if (p.role === 'store') L.lt = (L.lt | 0) | 1 << p.i; for (const r of HRES) HS.pack[r] = 0; G.clock = .5; })(%d)" % o)
        t.js("HARMY.sel = 15; hOrder('hold', %d, %d); HARMY.sel = 0" % (k['gx'], k['yS'] + 44)); t.step(160)
        arm = [p for p in k['loot'] if p[0] == 'armory'][0]
        t.pg.evaluate(STAND, [arm[1] - 16, arm[2] - 4, 0]); t.pg.mouse.move(560, 2); t.step(30); t.js(CLEAR); t.js(QUIET); save(t, 'hearth_fort.jpg')
        t.pg.mouse.move(1118, 628)
        # and taken: the warden by its fire, your banner most of the way up its pole, and the card of what it opened
        t.pg.evaluate(STAND, [k['fire'][0] - 16, k['fire'][1] + 6, 0]); t.step(10); t.js(CLEAR)
        t.js("(id => { const s = HC.sites[id], K = HC.castles[id], L = hLandOf(s); L.c = L.c || 1; hCastleRaise(s, K); })(%d)" % o)
        # (and a few steps up the yard, so the view stands over the pole and the card does not hide it)
        t.pg.evaluate(STAND, [k['fire'][0] - 16, k['fire'][1] - 72, 0])
        t.step(int(t.js('BALANCE_CONFIG.conquest.raise') * .7)); t.js("(() => { G.banner = null; G.says = []; G.sayCur = null; TOWN.feed = []; HUI.toasts.length = 0; TOWN.pops.length = 0; if (TOWN.report) TOWN.report.t = 40; })()")
        t.pg.mouse.move(560, 2); save(t, 'hearth_conquest.jpg'); t.pg.mouse.move(1118, 628); t.js(CLEAR)
    # a castle under siege: its gate broken, the horn up, one brazier at the gate out and the other lit for you, the barracks
    # burning, the squads in at the charge, and its captain, rallied, winding up its war cry (the ring on the ground);
    # the siege plate under the boss bar
    c = pick.get('castle')
    if c is not None:
        t.js(WHOLE); t.js(DAY)
        k = t.js("(K => ({ gx: K.gate.x, yS: K.yS }))(HC.castles[%d])" % c)
        t.pg.evaluate(PUT, [k['gx'], k['yS'] + 110, -math.pi / 2]); t.step(40)
        t.js("""(id => { const s = HC.sites[id], K = HC.castles[id], L = hLandOf(s), V = HSITE.live[id]; hCastleGateHurt(K.gb, 1e6, HU.cmd); hCastleAlarm(s, HU.cmd);
          L.bd = 1; L.by = 2; L.bf = 1; for (const a of HS.army) if (a.u) a.u.inv = 1e9; if (V) for (const u of V.units) if (u.capS) u.calm = 0; })(%d)""" % c); t.step(6)
        t.js("HARMY.sel = 15; hOrder('charge', %d, %d); HARMY.sel = 0" % (k['gx'], k['yS'] - 60))
        t.until("(id => { const K = HC.castles[id], V = HSITE.live[id]; return !!V && HS.army.filter(a => a.u && hAlive(a.u) && a.u.y < K.yS - 8).length >= 5; })(%d)" % c, 2000, 5)
        t.pg.evaluate(STAND, [k['gx'] - 20, k['yS'] - 40, -math.pi / 2])
        t.js("""(id => { const V = HSITE.live[id], u = V && V.units.find(o => o.capS && hAlive(o)), c = HU.cmd; if (!u) return 0;
          u.x = u.px = c.x + 34; u.y = u.py = c.y - 56; u.calm = 0; u.capS.st = 2; hCapSet(u, 'ring', Math.atan2(c.y - u.y, c.x - u.x), BALANCE_CONFIG.siege.captain.cry); return 1; })(%d)""" % c)
        t.pg.mouse.move(560, 2); t.step(28); t.js(CLEAR); t.js("TOWN.pops.length = 0"); save(t, 'hearth_siege.jpg')   # (the captain's bar kept, over the plate); t.pg.mouse.move(1118, 628)
        # out in front of it, three of theirs coming at the warden, each blow marked on the ground: an axe (a heavy blow: red, a
        # cone), a spear's thrust (a lane), and a charge (a lane to the one it is coming for)
        t.js(DAY); t.pg.evaluate(STAND, [k['gx'] + 30, k['yS'] + 170, -math.pi / 2]); t.step(4)
        t.js("""(() => { const c = HU.cmd, F = (cls, dx, dy) => { const u = hRaider(cls, c.x + dx, c.y + dy, 9, 3, 2, 1, { pk: cls, name: 'an outlaw' }); u.x = u.px = c.x + dx; u.y = u.py = c.y + dy; u.brain = null; u.ang = Math.atan2(c.y - u.y, c.x - u.x); return u; };
          const a = F('captain', 26, -16), s = F('spear', -30, -6), b = F('brute', -110, 46); b.charging = 1; b.tgt = c; window.__pic = [a, s, b]; hAttack(a, a.ang, c); return 1; })()""")
        t.step(9); t.js("(() => { const s = __pic[1]; hAttack(s, s.ang, HU.cmd); })()"); t.step(9)
        t.pg.mouse.move(560, 280); t.js(CLEAR); t.js(QUIET); save(t, 'hearth_marks.jpg'); t.pg.mouse.move(1118, 628)
        t.js("(() => { for (const u of __pic) u.gone = true; })()")


WORN = {'hearth_worn.jpg'}


# what an old thing still says (16-hearth/97-worn.js): a new town in a page of its own, the fire lit, the warden stopped at
# a milestone of the old road: one with something scratched under its number, if one stands near enough
def worn(t):
    if ONLY and not (ONLY & WORN):
        return
    pg0, q0 = t.pg, t.quests
    t.quests = False; t.pg = t.other(); t.quests = q0; t.pg.set_viewport_size({'width': 1120, 'height': 630}); t.pg.mouse.move(1118, 628)   # (as a player gets the game: QUEST POPUPS off)
    t.js("G.manual = true"); t.js("window.dispatchEvent(new Event('resize'))"); t.step(30)
    at = t.js("""(() => { HS.fire = 1; HS.fuel = 1; HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; const B = BALANCE_CONFIG.worn, mid = hMid();
      const M = hWornMiles().filter(m => Math.abs(m.x - mid) < 2200), m = M.find(q => hWornHash(q.id) % B.scratch === 0) || M[0]; if (!m) return 0;
      const c = HU.cmd; c.x = c.px = m.x + 22; c.y = c.py = m.y - 8; c.ang = Math.PI; c.path = null; TOWN.camX = c.x; TOWN.camY = c.y; TOWN.snap = 1;
      for (const u of HU.list) if (u.team !== 0) u.gone = true; G.clock = .32; return m.n; })()""")
    t.step(20); t.js(CLEAR); up = t.until("HWORN.cur && HWORN.a >= 1", 1500, 6); t.js(CLEAR)
    if not at or not up:
        raise SystemExit('hearth_worn.jpg: no milestone near the hearth, or its words never came up: %s' % [at, up])
    save(t, 'hearth_worn.jpg'); t.pg.context.close(); t.pg = pg0


# the title (2.1): what the game is, in a line, and the town to go back to
TITLE = {'hearth_title.jpg'}


def title(t):
    t.pg.goto(HEARTH_URL); t.pg.wait_for_function(ON_TITLE, timeout=60000); t.pg.mouse.move(1118, 628); t.js("for (let i = 0; i < 90; i++) render(1)"); save(t, 'hearth_title.jpg')


def main():
    t = Town((1120, 630))
    if ONLY and ONLY <= WORN | TITLE:   # (asked only for these: nothing else need be made)
        worn(t)
        if ONLY & TITLE: title(t)
        t.done(); return
    t.pg.mouse.move(1118, 628)   # (out of the way, in the far corner: one left at the top left would hold the fire's tip open on every picture)
    # the first minute: a cold hearth beside the road
    t.step(128); save(t, 'hearth_cold.jpg')
    # the first night (2.13): the fire lit, dusk come down, and the wolves that come no nearer than the edge of its light
    t.js("(() => { HS.fire = 1; HS.fuel = 1; const c = HU.cmd; c.x = c.px = hMid() + 30; c.y = c.py = HPLAN.walk + 2; c.path = null; c.mx = null; c.st = 'idle'; TOWN.snap = 1; G.clock = .72; updateSun(); })()")
    t.until("HS.told.night1 >= 1", 1500, 10); t.step(60)
    # (the warden a step toward the pack, so that fire and wolves are both in the picture; the wolves keep to the light's edge)
    t.js("(() => { const w = (HFH.n1 || []).filter(u => hAlive(u)); if (!w.length) return; const ax = w.reduce((s, u) => s + u.x, 0) / w.length, ay = w.reduce((s, u) => s + u.y, 0) / w.length, c = HU.cmd; c.x = c.px = hMid() + (ax - hMid()) * .45; c.y = c.py = HPLAN.walk + (ay - HPLAN.walk) * .3; c.path = null; c.mx = null; c.st = 'idle'; c.ang = Math.atan2(ay - c.y, ax - c.x); TOWN.snap = 1; })()")
    t.pg.mouse.move(560, 315); t.step(90); save(t, 'hearth_night.jpg'); t.pg.mouse.move(1118, 628)
    # (and the day again: the wolves leave at dawn, before the town below is grown)
    t.js("(() => { G.clock = .32; updateSun(); })()"); t.step(90); t.js(CLEAR)
    print('town', t.js(GROWN)); t.js(DAY); t.step(900); t.js(DAY); t.js(CLEAR)
    mid = t.js("hMid()")
    witchcraft(t)
    sanctuary(t)
    trails(t)
    space(t)
    wayside(t)
    brief1(t)
    brief3(t)
    if ONLY and ONLY <= SAVED | STRONG | SANCT | TRAILS | SPACE | WAY | B1 | B3 | B4:   # (asked only for these: the rest need not be taken)
        if ONLY & B4: brief4(t)
        if ONLY & STRONG: strongholds(t)
        t.done(); return

    # a town some way along: the whole of it, from the command view
    t.js("(() => { const c = HU.cmd; c.x = c.px = hMid() + 26; c.y = c.py = HPLAN.walk + 4; c.ang = 0; })()"); t.step(60); t.js(CLEAR)
    t.key('Tab'); t.step(40); t.js("(() => { TOWN.camX = hMid(); TOWN.camY = HPLAN.walk - 6; TOWN.snap = 1; HARMY.sel = 0; })()"); t.step(4); save(t, 'hearth_town.jpg')
    t.key('Tab'); t.step(30)
    # the keep behind the fire, and the walls behind it (the mouse at the top of the screen leans the view up onto it)
    t.js("(() => { const c = HU.cmd; c.x = c.px = hMid() + 40; c.y = c.py = HPLAN.fire + 26; c.ang = -Math.PI / 2; TOWN.snap = 1; })()")
    t.pg.mouse.move(560, 2); t.step(40); t.js(CLEAR); save(t, 'hearth_keep.jpg'); t.pg.mouse.move(1118, 628)
    village(t, mid)
    townlife(t, mid)
    tiers(t)
    layout(t)
    if ONLY and ONLY <= SAVED:   # (asked only for pictures taken by now)
        t.done(); return

    # the pack: a hound, a boar and a hawk, and a bear at heel, in front of the kennel
    t.js("(() => { const c = HU.cmd, x = hLotPx(1) - 30, y = HPLAN.s - 30; c.x = c.px = x; c.y = c.py = y; c.ang = Math.PI / 2; HARMY.sel = 8; hOrder('follow'); HARMY.sel = 0; TOWN.camX = x; TOWN.camY = y; TOWN.snap = 1; })()")
    t.step(260); t.js(CLEAR); t.js("TOWN.sel = '1s'"); t.step(6); save(t, 'hearth_beasts.jpg'); t.js("TOWN.sel = null; HARMY.sel = 8; hOrder('post'); HARMY.sel = 0")

    # out in the country: everyone at heel, on the way to the nearest outlaws' camp
    camp = t.js(CAMP)
    print('camp', camp)
    if camp:
        ang = camp['a']; sx, sy = camp['x'], camp['y']
        t.pg.evaluate(PUT, [sx, sy, ang]); t.js("hOrder('form', 'line')"); t.step(50); t.js(DAY); t.js(CLEAR)
        # the wheel: Q held, the mouse leaning toward an order
        t.pg.mouse.move(560, 300); t.pg.keyboard.down('KeyQ'); t.step(12); t.pg.mouse.move(650, 262); t.step(4); save(t, 'hearth_orders.jpg')
        t.pg.mouse.move(560, 300); t.step(2); t.pg.keyboard.up('KeyQ'); t.step(3)
        # the command view: squads chosen, and the bar of orders
        t.key('Tab'); t.step(40); t.js("(() => { HARMY.sel = 3; TOWN.camX = %f; TOWN.camY = %f; TOWN.snap = 1; })()" % ((sx + camp['sx']) / 2, (sy + camp['sy']) / 2)); t.step(4); t.js(CLEAR); save(t, 'hearth_plan.jpg')
        t.key('Tab'); t.step(20)
        # the fight: in at the charge
        t.pg.evaluate(PUT, [camp['sx'] - math.cos(ang) * (camp['r'] + 46), camp['sy'] - math.sin(ang) * (camp['r'] + 46), ang]); t.step(30); t.pg.mouse.move(560 + math.cos(ang) * 90, 315 + math.sin(ang) * 90)
        # (once it is joined, the pointer at the top of the screen leans the view up onto the camp behind its stakes)
        t.js("HARMY.sel = 15; hOrder('charge'); HARMY.sel = 0"); t.until("HU.list.filter(u => u.team !== 0 && !u.dead && !u.gone && u.onScreen && u.hurtT > HU.t - 60).length >= 2", 900, 10)
        t.pg.mouse.move(560 + math.cos(ang) * 300, 315 + math.sin(ang) * 313); t.step(50); t.js(CLEAR); t.js(QUIET); save(t, 'hearth_battle.jpg'); t.pg.mouse.move(1118, 628)
        # home again, whole
        t.js("(() => { for (const u of HU.list) if (u.team !== 0 && u.onScreen) u.gone = true; for (const a of HS.army) a.hp = 1; })()")
    t.pg.evaluate(PUT, [mid + 30, 191, 0]); t.js("HARMY.sel = 15; hOrder('post'); HARMY.sel = 0"); t.step(400); t.js(DAY); t.js(CLEAR)

    # the town book: the stores and their chains, and the army's page (the upgrade trees: tiers(), above)
    t.pg.mouse.move(1000, 600); t.js("hLedger('town', 'stores')"); t.step(3); save(t, 'hearth_book.jpg')
    t.js("hLedger('army', 'squads')"); t.step(2); save(t, 'hearth_army.jpg'); t.js('closeUI()'); t.step(3); t.js(CLEAR)

    # the realm: two of its days gone by, the town sworn to the Compact and a greeting called out; its talk, and one of its hearths
    t.js("(() => { const R = HS.realm; R.ag = 240; hSwear(1); for (let d = 0; d < 2; d++) { R.t = Math.floor(R.t) + .9999; tick(); } for (let k = 0; k < 6; k++) hRealmChat(); R.me.cd = 0; hRealmCall('hail'); })()")
    t.until("(() => { const T = HS.realm.talk, i = T.map(q => q[1]).lastIndexOf(-1); return i >= 0 && T.slice(i + 1).some(q => q[1] >= 0); })()", 2400, 60)
    t.pg.mouse.move(1118, 628); t.js(CLEAR); t.js("HS.realm.me.cd = 0"); t.key('KeyR'); t.step(3); save(t, 'hearth_realm.jpg')
    t.js("(() => { const R = HS.realm, i = hRealmOrder().find(i => R.w[i].h !== R.me.h); R.w[i].vis = 1; hRealmSee(i); })()"); t.step(2); save(t, 'hearth_realm_hearths.jpg')
    t.key('KeyR'); t.step(3); t.js(CLEAR)

    # the war table: what is known of the country, and a party on the road
    t.js("""(() => { const h = HC.regs.find(R => R.home); for (const R of HC.regs) if (Math.abs(R.i - h.i) <= 1 && Math.abs(R.j - h.j) <= 1) HS.seen[R.id] = 1;
      const s = HC.sites.filter(q => q.kind === 'camp' && HS.seen[q.reg] && hSiteHeld(q).length)[0]; if (s) hMissionSend('raid', s, HC.regs[s.reg], 2); })()""")
    t.step(700); t.js(CLEAR); t.key('KeyM'); t.step(3)
    t.js("(() => { const s = HC.sites.filter(q => q.kind === 'den' && HS.seen[q.reg])[0] || HC.sites.filter(q => HS.seen[q.reg])[0]; if (s) { HWT.sel = { site: s.id, reg: s.reg }; HWT.sq = 9; HWT.k = hMissionKinds(s, HC.regs[s.reg])[0]; } })()")
    t.step(2); save(t, 'hearth_table.jpg'); t.key('Escape'); t.step(3)
    t.js("(() => { for (const M of HS.missions.slice()) hMissionRecall(M); })()"); t.until("!HS.missions.length", 6000, 50); t.step(60); t.js(CLEAR)

    # a raid at the gate, toward evening: whichever gate they come to, once four of them are at it
    NEAR = "(() => { const R = HS.raid; if (!R) return 0; for (const s of [-1, 1]) { let n = 0; for (const u of R.units) if (!u.dead && !u.gone && Math.abs(u.x - hGateX(s)) < 100 && Math.abs(u.y - 184) < 90) n++; if (n >= 4) return s; } return 0; })()"
    side = 0
    for go in range(4):   # (a raid can be thrown back before it is ever at the gate: then the next one)
        kind = t.js("(() => { for (const r of HS.rivals) { r.cd = 0; r.truce = 0; } HS.raid = null; TOWN.report = null; TOWN.repq = []; for (const a of HS.army) a.hp = 1; const R = hRaidStart('assault') || hRaidStart(); return R ? R.k : null; })()")
        t.until("HS.raid && HS.raid.st === 'on'", 30000, 20); t.until("!HS.raid || " + NEAR, 12000, 10); side = t.js(NEAR)
        print('raid', kind, 'at gate', side, flush=True)
        if side: break
    t.js("(() => { const c = HU.cmd, s = %d || 1; c.x = c.px = hGateX(s) - s * 84; c.y = c.py = 203; c.ang = s > 0 ? 0 : Math.PI; TOWN.camX = c.x; TOWN.camY = c.y; TOWN.snap = 1; G.clock = .57; })()" % side)
    t.pg.mouse.move(560 + (side or 1) * 96, 283); t.step(12); t.js("G.clock = .57"); t.step(3)
    t.js("(() => { TOWN.feed = []; G.says = []; G.sayCur = null; G.banner = null; G.bannerQ.length = 0; G.nums.length = 0; })()"); save(t, 'hearth_raid.jpg')
    # the telling of it, afterwards
    t.js("(() => { const R = HS.raid; if (!R) return; let k = 0; for (const u of R.units) if (!u.dead && !u.gone) { if (k++ % 3 === 2) { u.gone = true; R.fled++; } else hHit(HU.cmd, u, 9999, {}); } })()")
    t.pg.mouse.move(700, 520); t.until("!HS.raid", 3000, 10); t.step(300); t.js("(() => { TOWN.feed = []; G.says = []; G.sayCur = null; G.banner = null; G.bannerQ.length = 0; G.nums.length = 0; })()"); save(t, 'hearth_report.jpg')
    brief4(t)
    strongholds(t)
    worn(t)
    title(t)
    t.done()


if __name__ == '__main__':
    main()
