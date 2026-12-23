# The first iron, without a deadlock (brief 5.14). On five countries (five seeds), a player who only follows the task at
# hand reaches a GREAT FIRE by the third day, with no raid fought and nothing taken from one: the warden walks (W A S D)
# to where the task points and holds E there (logs, stones, berries, the wreck, the brazier, the shrine, the cairn, the
# hearth), raises the fire and boils the salve from the hearth's card, trains at the drill yard from its card, and lends
# a hand at each blueprint. Only the placing of a building (put down on the nearest free ground, as BUILD would, and paid
# for) is set up by the test, and a talk where the one named kept walking off. Raids and roaming beasts are off, and the first
# night's wolves (hold the light: goals2.py) are counted as held. Also checked: a wrecked cart lies within reach of every
# hearth, the tasks that want iron say where it is, and where a building fits nowhere the task says the ways out (the
# fire raised, a border brazier just past the land, with its price, or something taken down).
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town, WALK

HOLD = """(n) => { if (!HWD.near) return 0; const ref = HWD.near.ref; pressed.KeyE = true; keys.KeyE = true; tick(); pressed.KeyE = false;
  let i = 1; for (; i < n && HWD.act && HWD.act.n === ref; i++) tick(); keys.KeyE = false; tick(); render(1); return i; }"""
SEEDS = [7, 31, 777, 4242, 99][:int(os.environ.get("NSEED", "5"))]
KINDS = {'house': 'house', 'store': 'store', 'lumber': 'lumber', 'farm': 'farm', 'mason': 'mason', 'drill': 'barracks'}

t = Town()
# (no raid in these runs: the iron has to be shown to come from the wreck and the land, not from loot. Putting the next raid far off is
#  not enough: the moment the first soldier stands, the director switches the first raid on and sets its time afresh (63-director.js),
#  and in a season of long days, with the soldier trained on the first day, a raid then came before the Great Fire: about one run in
#  four, by the season the page's own first town happened to wake in. So the first raid is counted as switched on already: HS.lit)
NEW = """(seed => { SEED = seed; hearthLoad(null); HC.key = null; hearthBegin(true); G.clock = .27; HS.dayP = undefined;
  HBESTS.t = 1e12; HS.nextRaid = 1e12; HS.lit = 1; HSITE.ambT = 1e15; HS.told.night1 = 2; HS.witch.told.bolt = 1; G.banner = null; G.bannerQ.length = 0;
  if (!window.__take) { window.__take = hSiteTake; window.hSiteTake = s => { __took.push(s.kind); return __take(s); }; } window.__took = [];
  return [HS.fire, HS.day, HS.stock.iron, Math.round(hMid())]; })"""
# (where iron comes into the town from, while the run goes: every rise in what the store and the pack hold, and why)
IRON = "(() => { const n = (HS.stock.iron || 0) + (HS.pack.iron || 0); return n; })()"

def walk(x, y, most=2500):
    return t.pg.evaluate(WALK, [x, y, most])
def hold(n):
    t.js("hNearScan()")
    return t.pg.evaluate(HOLD, n)
def home():
    walk(mid + 10, 176)
def press_at(x, y):
    """walk to a thing and press E at it: its card opens"""
    walk(x, y)
    t.js("hNearScan()"); t.pg.evaluate(HOLD, 3); t.js("render(1); render(1)")
def click(tag):
    t.js("render(1); render(1)")
    b = [q for q in t.tags() if q[0] == tag]
    if b: t.click(b[0][1], b[0][2]); t.step(3)
    return bool(b)
def shut():
    """a card left open is shut, as Esc shuts it (and only then: Esc on nothing opens the menu)"""
    t.step(2)
    if t.js("!!TOWN.sel"): t.key('Escape'); t.step(2)
def gather(r):
    """the nearest thing out there that gives r: walk to it, hold E while something is left in it, and home to the fire with it"""
    n = t.js("(r => { const k = hNodeFor(r), n = k && hNodeNearest(k); return n && hypot(n.x - hMid(), n.y - 184) < 1500 ? [n.x, n.y] : null; })('%s')" % r)
    if not n: return False
    walk(n[0], n[1] + 10)
    for _ in range(3):
        if not t.js("hNearScan(), HWD.near && HWD.near.gather"): break
        hold(200)
    home(); return True
def lacking(g):
    for p in g.get('parts') or []:
        if p[1] < p[2]: return p[0]
    return None
def want(r):
    """short of r: fetch it, or (where nothing out there gives it, or the town brings it) wait by the fire"""
    if r in ('wood', 'stone', 'food', 'iron') and gather(r): return
    home(); t.step(900)

results = []
for seed in SEEDS:
    if seed != SEEDS[0]: t.reload()
    st = t.js(NEW + "(%d)" % seed); mid = st[3]
    # (a wrecked cart within reach of the hearth, whatever the country)
    wreck = t.js("(() => { const w = hIronWreck(); return w && [Math.round(Math.hypot(w.x - hMid(), w.y - HPLAN.fire)), hNodeLeft(w)]; })()")
    t.check('seed %d: a wrecked cart with iron in it lies within %d of the hearth' % (seed, t.js("BALANCE_CONFIG.goals.wreck.near")), bool(wreck) and wreck[0] <= t.js("BALANCE_CONFIG.goals.wreck.near") and wreck[1] > 0, wreck)
    log, iron_from, n, stuck, fell = [], [], 0, 0, 0
    last = None
    while t.js("HS.fire") < 3 and t.js("hTownDay()") <= 3 and n < 400:
        n += 1
        g = t.js("hGoal()")
        if not g: break
        step = g['id'].split(':')[0]
        if g['t'] != last: log.append([g['t'], t.js("hTownDay()"), round(t.js("G.clock % 1"), 2)]); last = g['t']
        i0 = t.js(IRON)
        r = lacking(g)
        if step == 'wood0': gather('wood')
        elif step == 'spark':
            walk(g['at'][0] + 10, g['at'][1] + 14); hold(10)
        elif step in KINDS:
            kind = KINDS[step]
            if g.get('up'):
                key = t.js("Object.keys(HS.lots).find(k => HS.lots[k].k === '%s' && HS.lots[k].up)" % kind)
                at = t.js("hLotAt('%s')" % key)
                walk(at[0], at[1] + 8, 1500)
                for _ in range(6):
                    if t.js("!HS.lots['%s'] || HS.lots['%s'].lv > 0" % (key, key)): break
                    if t.js("hNearScan(), HWD.near && HWD.near.label && HWD.near.label.startsWith('lend a hand')"): hold(400)
                    else: t.step(400)
            elif r: want(r)
            else:
                key = t.js("""(kind => { const R = hKindRoom(kind, 1); if (!R || !R.n) return null; const m = hMid(), sp = R.spots.slice().sort((a, b) => Math.hypot(a[0] - m, a[1] - 184) - Math.hypot(b[0] - m, b[1] - 184));
                  for (const [x, y] of sp.slice(0, 40)) { const k = hBuildAt(kind, x, y, (Math.random() * 97) | 0); if (k) return k; } return null; })('%s')""" % kind)
                if not key: stuck += 1; t.step(600)
        elif step in ('camp', 'great'):
            if r: want(r)
            else:
                press_at(mid + 10, 176)
                if not click('btn:raise fire'): stuck += 1; t.step(200)
                shut()
        elif step == 'brazier':
            if r: want(r)
            else:
                walk(g['at'][0], g['at'][1] + 10); hold(400)
                if not t.js("hSanctLitGoal()"): stuck += 1; t.step(200)
        elif step == 'palisade':
            walk(g['at'][0], g['at'][1] + 8, 4000); hold(200)
            if not t.js("HS.sanct.scout"): stuck += 1
        elif step == 'home': home(); t.step(30)
        elif step == 'wreck':
            walk(g['at'][0], g['at'][1] + 10)
            for _ in range(3):
                if not t.js("hNearScan(), HWD.near && HWD.near.gather"): break
                hold(200)
            home()
        elif step == 'meet':
            nm = g['t'][5:].lower()
            for _ in range(6):   # (they walk about: after them, and E once 'talk to' them is offered)
                f = t.js("(() => { const f = HS.folk.find(q => q.n.toLowerCase() === %s); return f && [f.x, f.y]; })()" % json.dumps(nm))
                if not f: break
                walk(f[0], f[1], 600)
                if t.js("hNearScan(), !!HWD.near && HWD.near.label.startsWith('talk to ')"): t.pg.evaluate(HOLD, 3); break   # (whoever of them stands nearest: a word with any of them will do)
            if not t.js("HS.told.met"): fell += 1; t.js("hFolkTalk(HS.folk.find(q => q.n.toLowerCase() === %s) || HS.folk[0])" % json.dumps(nm))   # (they walked on: the talk is set up)
            shut()
        elif step == 'salve':
            if r: want(r)
            else:
                press_at(mid + 10, 176)
                if not click('btn:SALVE'): stuck += 1; t.step(200)
                shut()
        elif step == 'shrine':
            walk(g['at'][0], g['at'][1] + 8, 4000); hold(200); home()
            if not t.js("HS.sanct.runes"): stuck += 1
        elif step == 'train':
            at = t.js("hLotAt(hKindOn('barracks'))")
            if r: want(r)
            elif not t.js("hFreeHand()") and not t.js("HS.folk.some(f => f.job)"): home(); t.step(900)
            else:
                press_at(at[0], at[1] + 6)
                if not t.js("hFreeHand()"): click('btn:draft')
                if not click('btn:train bow'): stuck += 1; t.step(300)
                shut()
        else: home(); t.step(600)
        i1 = t.js(IRON)
        if i1 > i0: iron_from.append([g['t'].lower(), i1 - i0])
        t.js("G.banner = null; G.bannerQ.length = 0; TOWN.report = null")
    fire, day, raids, took, cleared = t.js("[HS.fire, hTownDay(), HS.raids, __took, HC.sites.filter(s => hLandOf(s).c && hGoalIsMine(s)).map(s => s.kind)]")
    deeds = t.js("Object.keys(HS.deeds)")
    results.append([seed, fire, day, n, stuck, fell])
    print('seed', seed, ':', log)
    print('   iron came in at:', iron_from, ' deeds:', deeds)
    t.check('seed %d: following the tasks, a GREAT FIRE by day 3 (day %d, %d tasks done, %d set up)' % (seed, day, n, fell), fire >= 3 and day <= 3, [fire, day, n, stuck, log[-3:]])
    # (whoever keeps a place by the road, wolves or the dead of a barrow, may come upon them and fall; what they kept is left where it lies)
    t.check('seed %d: and no raid fought, and nothing carried off from any place: no loot in it' % seed, raids == 0 and took == [] and not t.js("HS.raid"), [raids, took, cleared])
    if seed == SEEDS[0]: t.shot('hearth_iron_great.png')

# ---------------- where a building fits nowhere: the ways out (5.14) ----------------
t.js(NEW + "(%d)" % SEEDS[0])
t.js("HS.fire = 2; HS.fuel = 1; HS.stock.wood = 5; hDirty(); hKindRoom('mine', true)")
g = t.js("""(() => { HFH.room.mine = { key: hRoomKey(), t: TOWN.t, n: 0, spots: [], tried: 80, fix: '', why: {} }; return hGoB('mine', 'DIG', 'ore'); })()""")
bc = t.js("hGoalCost(HB.brazier.lv[0].c).map(p => p[2] + ' ' + p[0]).join(', ')")
want_txt = "the land is too small for a prospect pit: raise the GREAT FIRE first, or light a BORDER BRAZIER just past the land (%s)" % bc   # (8.5: what comes first, in the brief's words)
t.check('a prospect pit that fits nowhere: the task is the great fire, and says it comes first, and the brazier with its price', g and g['t'].startswith('RAISE THE HEARTH TO A GREAT FIRE') and g['s'].startswith(want_txt), [g and g['t'], g and g['s'], want_txt])
g = t.js("""(() => { HS.fire = 7; hDirty(); HFH.room.mine = { key: hRoomKey(), t: TOWN.t, n: 0, spots: [], tried: 80, fix: '', why: {} }; return hGoB('mine', 'DIG', 'ore'); })()""")
t.check('and with the fire as high as it goes: the brazier, or something taken down, on the card', g and g['hint'].startswith('no room for a prospect pit on the land: light a BORDER BRAZIER just past the land') and g['hint'].endswith('or take something down'), g and [g['t'], g['hint']])
# (the tasks that want iron say where it is)
t.js(NEW + "(%d)" % SEEDS[1])
w = t.js("(() => { HS.fire = 2; HS.fuel = 1; HS.stock.iron = 0; hDirty(); const g = hGoF('RAISE A GREAT FIRE', 's'), w = hIronWreck(); return [g.why, hWay(w.x, w.y), hGoalTrain('').s]; })()")
t.check('short of iron, the great fire says: search the wreck, and which way', w[0] == 'iron: search the wreck ' + w[1], w)
t.check('and so does the soldier', ('search the wreck ' + w[1]) in w[2], w)
# (with iron in the store nobody is sent for it; short of it, it is said once; and a sword on the anvil is to be stood by)
w = t.js("""(() => { const way = hIronWay(), out = {}, gw = HS.gear.w; HS.gear.w = 0; HS.fire = 2;
  for (const n of [0, 200]) { HS.stock.iron = n; hDirty(); const f = hGoalShow(HGOAL.find(q => q[0] === 'great')[1](), 'great'); out[n] = [(f.s + ' | ' + f.note).split(way).length - 1, hGoalTrain('').s.split(way).length - 1, hGoalSword().s.split(way).length - 1]; }
  out.sword = hGoalSword().s; hOrders().push({ k: 'gear', ref: HGEAR_W[1].n, n: HGEAR_W[1].n, secs: 14, b: .4, m: 1, c: [], at: null, x: 0, y: 0 }); out.on = hGoalSword().s; hOrders().length = 0; HS.gear.w = gw; HS.stock.iron = 0; hDirty(); return out; })()""")
t.check('short of iron, the great fire, the soldier and the sword each say once where it is; with enough of it in the store, none of them does', w['0'] == [1, 1, 1] and w['200'] == [0, 0, 0], w)
t.check('the sword once ordered: the task says it is on the anvil and to stand by it, no longer what it costs', 'on the anvil' in w['on'] and 'iron' not in w['on'] and 'then stand at the anvil' in w['sword'], [w['sword'], w['on']])
w = t.js("(() => { const wk = hIronWreck(); HC.nodes.filter(n => n.k === 'wreck').forEach(n => { HS.nodes[n.id] = [HNODE.wreck.of, 0]; }); const a = hIronWay(); return [a, !!hIronWreck()]; })()")
t.check('with every wreck searched: a bloomery smelts ore into iron', w[0] == 'a bloomery smelts ore into iron' and not w[1], w)
print('seed, fire, day, tasks, stuck, set up:', results)
t.done()
