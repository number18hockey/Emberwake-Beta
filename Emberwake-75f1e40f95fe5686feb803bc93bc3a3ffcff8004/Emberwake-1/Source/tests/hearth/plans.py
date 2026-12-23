# Plans (phase U, "make the game unlockable": game/16-hearth/98-craft.js; its hooks in 47-freeform.js, 35-ledger.js,
# 69-first-hour.js, 93-goals.js, 15-warden.js, 12-units.js, 17-sites.js, 8-panels.js, 60-explore.js and 62-endgame.js;
# its numbers in BALANCE_CONFIG.craft). Checked here, on a town that learns its plans as a player does:
#   a new town can lay out only the common craft, and BUILD on day 1 is one page of at most four groups, with a short
#   list of plans to learn (on a phone held upright too);
#   every other kind says how its plan is learned; stone broken by hand teaches the stonecutters' yard, told once, kept
#   with the town;
#   a plan is worked out by the clock from BUILD's own STUDY button (stopped, and taken up again, with what was got
#   kept), or learned at once with a LOST BLUEPRINT from its USE button; the first old place made quiet holds one, and
#   a stronghold's vault;
#   the goals never ask to build what is not known (they ask to learn it); every plan can be worked out;
#   an old save knows every plan, whatever stands is known, and an heir keeps what the line had learned;
#   the ledger shows the tabs the dock has, and a part of a tab only once there is something in it.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

HOLD = """(n) => { if (!HWD.near) return 0; const ref = HWD.near.ref; pressed.KeyE = true; keys.KeyE = true; tick(); pressed.KeyE = false;
  let i = 1; for (; i < n && HWD.act && HWD.act.n === ref; i++) tick(); keys.KeyE = false; tick(); render(1); return i; }"""
# stand the warden by the nearest stone with a load left in it: [found, the stone's own id]
BY_STONE = """(() => { const u = HU.cmd; let b = null, bd = 1e9; for (const n of HC.nodes) { if (n.k !== 'stone' || n.cz || hNodeLeft(n) <= 0) continue; const d = Math.hypot(n.x - u.x, n.y - u.y); if (d < bd) { bd = d; b = n; } }
  if (!b) return [false, -1]; u.x = u.px = b.x; u.y = u.py = b.y + 6; u.path = null; u.mx = null; hNearScan(); return [!!HWD.near && HWD.near.ref === b, b.id]; })()"""
COMMON = ['house', 'store', 'lumber', 'farm', 'lamp', 'campfire', 'clear']


def tags(pre):
    t.look()
    return [q for q in t.tags() if q[0].startswith(pre)]


def press(tag):
    """a click on the button of that name; says whether there was one"""
    b = tags(tag)
    b = [q for q in b if q[0] == tag]
    if b:
        t.click(b[0][1], b[0][2]); t.step(2)
    else:
        print('        (no button ' + tag + ' among: ' + json.dumps([q[0] for q in t.tags() if q[0].startswith('btn:plan') or q[0].startswith('btn:group') or q[0].startswith('btn:tab')]) + ')')
    return bool(b)


def letter(what):
    return 'Key' + t.js("hKeyLetter('%s')" % what)


t = Town(plans=True)
t.js("HBESTS.t = 1e12; HS.nextRaid = 1e12; HSITE.ambT = 1e15; 0")
CC = t.js("BALANCE_CONFIG.craft")
t.check('the plans\' numbers are in the config', all(k in CC for k in ('deed', 'days', 'show', 'showNarrow', 'ahead', 'first', 'hold')) and CC['deed']['stone'] >= 6 and len(CC['days']) >= 9 and CC['show'] <= 3, CC)

# ---------------- a new town: only the common craft ----------------
r = t.js("[Object.keys(HS.craft.known), HS.craft.study, HCRAFTS.all, Object.keys(HCRAFT)]")
PLANS = r[3]
t.check('a new town has learned no plan yet, and nothing is being worked out', r[0] == [] and r[1] == '' and r[2] is False and len(PLANS) >= 20, r[:3])
r = t.js("(() => { const f = HS.fire; HS.fire = 8; const out = %s.map(k => [k, hCraftKnown(k), hKindWhy(k, false)]); HS.fire = f; return out; })()" % json.dumps(COMMON))
t.check('the common craft is known from the first day: a tent, a stockpile, a woodcutters\' camp, a field, a lantern, a wayfire, clearing', all(q[1] and 'no plan' not in (q[2] or '') for q in r), r)
r = t.js("(() => { const f = HS.fire; HS.fire = 8; const out = Object.keys(HB).filter(k => !hCraftKnown(k)).map(k => [k, hKindWhy(k, false)]); HS.fire = f; return [out, hGateWhy(1)]; })()")
t.check('every other kind cannot be laid out, even with the highest fire, and says why: no plan yet, and how it is learned', len(r[0]) >= 25 and all(q[1].startswith('no plan yet: ') and len(q[1]) > 20 for q in r[0]), [q for q in r[0] if not q[1].startswith('no plan yet: ')] or len(r[0]))
t.check('a palisade and gate too', r[1].startswith('no plan yet: '), r[1])
r = t.js("Object.keys(HCRAFT).map(k => [k, hCraftWays(k).length, !!HCRAFT[k].lost, hCraftDays(k)])")
t.check('every plan has a way: a deed that can be done in this country, or it is a lost craft; and each can be worked out, in a day or two', all((q[1] > 0 or q[2]) and 1 <= q[3] <= 2 for q in r), [q for q in r if not ((q[1] > 0 or q[2]) and 1 <= q[3] <= 2)])

# ---------------- the ledger of a cold camp: QUESTS, and little in it ----------------
t.key(letter('quests')); t.step(3)
r = [q[0] for q in tags('btn:tab')] + [q[0] for q in tags('btn:sec')]
t.check('before the fire is lit the ledger has one tab, QUESTS, with NOW, the chronicle and the keys', r == ['btn:tab quests', 'btn:sec now', 'btn:sec log', 'btn:sec keys'], r)
t.key('Escape'); t.step(3)

# ---------------- day 1: a spark, three people ----------------
t.js("HS.fire = 1; HS.fuel = 1; Object.assign(HS.stock, { wood: 60, stone: 20, food: 30 }); for (let i = 0; i < 3; i++) hFolkCome(); hAssign(); G.says = []; G.sayCur = null; 0")
t.step(90)
lucky = t.js("Object.keys(HS.craft.known)")   # (a country with two wrecked carts in the light of the first fire has iron enough for the bloomery's plan at once)
t.key(letter('build')); t.step(3)
grp = [q[0] for q in tags('btn:group')]; rows = [q[0][10:] for q in tags('btn:build ')]; study = [q[0] for q in tags('btn:plan study')]
t.check('day 1, BUILD: at most four groups, the last of them PLANS', len(grp) <= 4 + len(lucky) and grp[-1] == 'btn:group PLANS' and grp[0] == 'btn:group HOMES', grp)
t.check('its rows are the common craft and nothing else', sorted(rows) == sorted(COMMON), rows)
t.check('PLANS names three to learn, each with a STUDY button, and how many more come later', len(study) == CC['show'] and study[0] == 'btn:plan study mason', study)
r = t.js("(() => { UI.scroll = 9; render(1); render(1); const s = UI.scroll; UI.scroll = 0; render(1); return [s, hCraftLeftN(), hCraftShown().map(k => [k, hCraftRowWords(k)])]; })()")
t.check('all of it on one page' + (' (or a row more, with the plan the carts gave at once)' if lucky else ''), r[0] <= (1 if lucky else 0), [r[0], lucky])
t.check('each plan says how it is learned, with its count', r[2][0][0] == 'mason' and 'break %d stone with your own hands: 0/%d' % (CC['deed']['stone'], CC['deed']['stone']) in r[2][0][1] and all(len(q[1]) > 12 for q in r[2]), r[2])
tabs = [q[0] for q in tags('btn:tab')]
t.check('the ledger\'s tabs are the dock\'s: BUILD, TOWN and QUESTS, no ARMY or UPGRADES yet', 'btn:tab build' in tabs and 'btn:tab town' in tabs and 'btn:tab quests' in tabs and 'btn:tab army' not in tabs and 'btn:tab upgrades' not in tabs, tabs)
t.shot('plans_build_day1.png')
t.key('Escape'); t.step(3)
t.key(letter('town')); t.step(3)
r = [q[0] for q in tags('btn:sec')]; un = [q[0] for q in tags('row:goods unfound')]
t.check('THE TOWN has STORES and PEOPLE; the parts with nothing in them yet (buildings, going up, finds, legacy) are not there', r == ['btn:sec stores', 'btn:sec people'], r)
t.check('the stores list what the town has found; the rest is one line, not a row of question marks each', len(un) == 1 and int(un[0].split(' ')[-1]) >= 4, un)
t.shot('plans_stores_day1.png')
t.key('Escape'); t.step(3)

# ---------------- the goal asks to learn before it asks to build ----------------
r = t.js("(() => { const g = HGOAL.find(q => q[0] === 'mason')[1](); return g && [g.t, g.s, g.hint, g.n, g.of, g.craft, !!g.at, g.build || '']; })()")
t.check('the goal for the stonecutters\' yard asks to learn it first, counting the stone, and points at stone', bool(r) and r[0].startswith('LEARN TO BUILD A') and r[3] == 0 and r[4] == CC['deed']['stone'] and r[5] == 'mason' and r[6] and not r[7] and 'BUILD' in r[1], r)

# ---------------- the deed, by hand: stone broken teaches the yard ----------------
need = CC['deed']['stone']; took = 0; first = None
for i in range(12):
    if t.js("!!HS.craft.known.mason"):
        break
    by = t.js(BY_STONE)
    if not by[0]:
        break
    before = t.js("HS.craft.did.stone || 0")
    t.pg.evaluate(HOLD, 500)
    now = t.js("HS.craft.did.stone || 0")
    if first is None and now > before:
        first = t.js("(() => { const g = HGOAL.find(q => q[0] === 'mason')[1](); return [HS.craft.did.stone, HS.pack.stone, g && g.n, hCraftRowWords('mason'), !!HS.craft.known.mason]; })()")
    took += 1
t.check('a load of stone broken with your own hands is counted, on the goal and on the plan\'s row', first is not None and first[0] == first[1] and first[0] > 0 and (first[4] or (first[2] == first[0] and '%d/%d' % (first[0], need) in first[3])), first)
r = t.js("[!!HS.craft.known.mason, HS.craft.did.stone, hKindWhy('mason', false), HUI.toasts.map(q => q.title + ' | ' + q.sub), TOWN.log.filter(e => e.text.includes('You know how to build') && /stonecutters/.test(e.text)).map(e => e.text)]")
t.check('%d stone broken: the stonecutters\' yard is learned' % need, r[0] and r[1] >= need and 'no plan' not in (r[2] or ''), r[:3])
t.check('and it is told: a toast that names it and says where it is now', any('A PLAN LEARNED' in s and "STONECUTTERS' YARD" in s and 'BUILD' in s for s in r[3]) or len(r[4]) == 1, r[3:])
t.check("...and the chronicle's line says it in one breath, and 'now' once: 'You know how to build ... now: look in BUILD (B).'", len(r[4]) == 1 and r[4][0].count(' now') == 1 and 'BUILD' in r[4][0], r[4])
t.step(30)
r2 = t.js("(() => { const n0 = TOWN.log.length, t0 = HUI.toasts.length; hCraftWatch(); hCraftDid('stone', 3); return [TOWN.log.length - n0, HUI.toasts.length - t0, hDockNew('build')]; })()")
t.check('told once: more stone says nothing more; BUILD wears its pip again, for there is something new in it', r2[0] == 0 and r2[1] <= 0 and r2[2] is True, r2)
t.js("HUI.toasts.length = 0; G.banner = null; G.bannerQ.length = 0; 0")
t.js("(() => { const u = HU.cmd; u.x = u.px = hMid() + 10; u.y = u.py = 176; u.path = null; u.mx = null; hBank(true); return 1; })()")   # (home again, the stone put down)
t.step(30)
t.key(letter('build')); t.step(3)
more = [q[0] for q in tags('btn:more')]
t.check('BUILD knows the yard now: it waits in its group for the campfire it needs (later: 1 more)', 'btn:more FOOD' in more, more)
t.key('Escape'); t.step(3)
t.js("HS.fire = 2; 0"); t.step(30)
t.key(letter('build')); t.step(3)
rows = [q[0][10:] for q in tags('btn:build ')]; study = [q[0] for q in tags('btn:plan study')]
t.check('with a campfire BUILD has the yard as a row, and PLANS has moved on to the next', 'mason' in rows and 'btn:plan study mason' not in study and len(study) == CC['show'], [rows, study])

# ---------------- worked out by the clock: STUDY, from BUILD ----------------
# (two of the plans BUILD names: which they are depends on the country, where a deed may already have taught one)
K1, K2 = study[1].split(' ')[-1], study[0].split(' ')[-1]
N1 = t.js("hCraftName('%s')" % K1)
t.check('STUDY on a plan\'s row (%s)' % K1, press('btn:plan study ' + K1))
r = t.js("[HS.craft.study, hCraftRowWords('%s'), hCraftDays('%s')]" % (K1, K1))
t.check('the town is working it out, and the row says so and how long', r[0] == K1 and 'working it out' in r[1] and r[2] >= 1, r)
D = r[2]
t.shot('plans_study.png')
t.key('Escape'); t.step(3)
p0 = t.js("HS.craft.prog['%s'] || 0" % K1)
t.step(3600)
p1 = t.js("[HS.craft.prog['%s'] || 0, HS.craft.study]" % K1)
want = p0 + 3600 / 36000 / D
t.check('with the day running it gets on by the clock: a tenth of a day is a tenth of a day\'s work on it', abs(p1[0] - want) < want * .25 and p1[1] == K1, [p1, want])
t.key(letter('build')); t.step(3)
t.check('STOP on its row (the same button)', press('btn:plan study ' + K1) and t.js("HS.craft.study") == '')
p1 = t.js("[HS.craft.prog['%s'] || 0, HS.craft.study]" % K1)
t.check('another can be taken up instead (%s)' % K2, press('btn:plan study ' + K2) and t.js("HS.craft.study") == K2)
t.key('Escape'); t.step(3)
t.step(1200)
r = t.js("[HS.craft.prog['%s'], HS.craft.prog['%s'] || 0]" % (K1, K2))
t.check('one at a time: the new one gets on, and what was got on the first is kept, no more', abs((r[0] or 0) - p1[0]) < 1e-6 and r[1] > 0, r)
t.key(letter('build')); t.step(3)
press('btn:plan study ' + K1); t.key('Escape'); t.step(3)
t.js("G.days += %f; 0" % (D * (1 - p1[0]) + .02))
t.step(60)
r = t.js("[!!HS.craft.known['%s'], HS.craft.study, G.banner && G.banner.text, TOWN.log.filter(e => e.text.includes('worked out how')).map(e => e.text), hKindWhy('%s', false)]" % (K1, 'pave' if K1 == 'village' else K1))
t.check('the day or so gone: it is worked out, with a banner and a line in the chronicle', r[0] and r[1] == '' and r[2] == N1 + ', WORKED OUT' and len(r[3]) == 1 and 'no plan' not in (r[4] or ''), r)
r = t.js("(() => { const f = HS.fire; HS.fire = 0; HS.craft.study = '%s'; const p = HS.craft.prog['%s']; G.days += .3; hCraftWatch(); const q = HS.craft.prog['%s']; HS.fire = f; return [p, q]; })()" % (K2, K2, K2))
t.check('nothing is worked out by a cold hearth', r[0] == r[1], r)
t.js("HS.craft.study = ''; G.banner = null; G.bannerQ.length = 0; HUI.toasts.length = 0; 0")

# ---------------- a lost blueprint: USE, from BUILD ----------------
SITE = "HC.sites.find(q => q.kind === 'ruin' || q.kind === 'barrow' || q.kind === 'mine')"
r = t.js("(() => { const s = %s; if (!s) return null; const a = hMatHave('blueprint'); hMatRuin(s); const b = hMatHave('blueprint'); const R = Math.random; Math.random = () => .999; hMatRuin(s); Math.random = R; return [a, b, hMatHave('blueprint'), !!HS.mat.got.blueprint]; })()" % SITE)
t.check('the first old place made quiet holds a lost blueprint, always; after it, only by its chance', r is not None and r[0] == 0 and r[1] == CC['first'] and r[2] == r[1] and r[3], r)
r = t.js("(() => { const got = [], a = hMatHave('blueprint'); hMatSpoils(1, got, HU.cmd.x, HU.cmd.y); return [hMatHave('blueprint') - a, got.map(q => q[0])]; })()")
t.check('a stronghold\'s vault holds one, and its spoils say so', r[0] == CC['hold'] and any('lost blueprint' in s and 'BUILD' in s for s in r[1]), r)
have = t.js("hMatHave('blueprint')")
t.key(letter('build')); t.step(3)
use = [q[0] for q in tags('btn:plan use')]
t.check('with one carried, every plan BUILD names offers USE', len(use) == CC['show'], use)
key = use[0].split(' ')[-1]
t.check('USE on a row', press(use[0]))
r = t.js("[!!HS.craft.known['%s'], hMatHave('blueprint'), HUI.toasts.map(q => q.title + ' | ' + q.sub), TOWN.log.filter(e => e.text.includes('lost blueprint is the plan')).length]" % key)
t.check('the plan is learned at once, the blueprint is spent, and it is told', r[0] and r[1] == have - 1 and (any('from a lost blueprint' in s for s in r[2]) or r[3] == 1), r)
t.key('Escape'); t.step(3)
t.key(letter('town')); t.step(3)
r = [q[0] for q in tags('btn:sec')]
t.check('THE TOWN has FINDS now that something has been found', 'btn:sec finds' in r and 'btn:sec legacy' not in r, r)
t.key('Escape'); t.step(3)

# ---------------- the goals never ask to build what is not known ----------------
bad = []
for fire in (1, 2, 3, 5):
    r = t.js("(() => { const f = HS.fire, ra = HS.raids; HS.fire = %d; HS.raids = 1; const out = HGOAL.map(q => { try { const g = q[1](); return [q[0], g ? g.t : '', g && g.build ? g.build : '', g && g.build ? hCraftKnown(g.build) : true]; } catch (e) { return [q[0], 'ERR ' + e.message, '', false]; } }); HS.fire = f; HS.raids = ra; return out; })()" % fire)
    bad += [[fire] + q for q in r if not q[3]]
t.check('at any fire, no step of the chain asks to build a kind whose plan is not known (it asks to learn it)', bad == [], bad)
r = t.js("(() => { const f = HS.fire, bp = HS.witch.bag.blueprint; HS.fire = 4; HS.witch.bag.blueprint = 0; const out = ['sawmill', 'council', 'stoneworks'].map(k => { const g = hGoalBuild(k, 'BUILD', 'x'); return g && [g.t, g.s, g.of, g.craft]; }); HS.witch.bag.blueprint = 1; const g = hGoalBuild('sawmill', 'BUILD', 'x'); HS.fire = f; HS.witch.bag.blueprint = bp; return [out, g && g.s]; })()")
t.check('a lost craft\'s goal says the two ways there are: the town works it out, or a lost blueprint', all(q and q[0].startswith('LEARN TO BUILD') and 'works it out' in q[1] and 'lost blueprint' in q[1] and q[2] == 100 for q in r[0]), r[0])
t.check('and with a blueprint carried it says to use it', 'you carry a lost blueprint' in (r[1] or '') and 'USE' in r[1], r[1])

# ---------------- kept with the town; an old save; an heir ----------------
r = t.js("""(() => { HS.craft.study = 'sawmill'; HS.craft.prog.sawmill = .4; const k0 = Object.keys(HS.craft.known).sort(), did = HS.craft.did.stone;
  const d = JSON.parse(JSON.stringify(hearthSave())); hearthLoad(d); hearthBegin(false); HBESTS.t = 1e12; HS.nextRaid = 1e12;
  return [k0, Object.keys(HS.craft.known).sort(), did, HS.craft.did.stone, HS.craft.study, HS.craft.prog.sawmill, !!d.craft]; })()""")
t.check('saved and opened again: the plans learned, the deeds counted, and the one being worked out with how far it had got', r[6] and r[0] == r[1] and 'mason' in r[1] and r[2] == r[3] and r[4] == 'sawmill' and abs(r[5] - .4) < .01, r)
r = t.js("""(() => { HS.lots['2n'] = { k: 'forge', lv: 1, up: 0, b: 0, seed: 3, acc: 0 }; const d = JSON.parse(JSON.stringify(hearthSave())); d.craft.known = {}; d.craft.study = 'forge'; d.craft.prog = { forge: .4 };
  hearthLoad(d); hearthBegin(false); HBESTS.t = 1e12; HS.nextRaid = 1e12; const out = [Object.keys(HS.craft.known), HS.craft.study, HS.craft.prog.forge || 0]; delete HS.lots['2n']; return out; })()""")
t.check('whatever stands, the town knows how to build (and it is no longer being worked out)', r[0] == ['forge'] and r[1] == '' and r[2] == 0, r)
r = t.js("""(() => { const d = JSON.parse(JSON.stringify(hearthSave())); delete d.craft; hearthLoad(d); hearthBegin(false); HBESTS.t = 1e12; HS.nextRaid = 1e12;
  const f = HS.fire; HS.fire = 8; const out = [Object.keys(HCRAFT).filter(k => !HS.craft.known[k]), Object.keys(HB).filter(k => (hKindWhy(k, false) || '').startsWith('no plan')), hCraftShown().length]; HS.fire = f; return out; })()""")
t.check('a town saved before there were plans knows every one: nothing it had is taken away, and BUILD has no PLANS list', r == [[], [], 0], r)
r = t.js("""(() => { hearthLoad(null); HC.key = null; hearthBegin(true); HBESTS.t = 1e12; HS.nextRaid = 1e12; const a = Object.keys(HS.craft.known).length;
  hEndFresh(HS, { embers: 0, nr: 1, gen: 1, lv: {}, plans: ['mason', 'sawmill', 'nonsense'] }); return [a, Object.keys(HS.craft.known).sort()]; })()""")
t.check('a new town has none again; an heir\'s town keeps the plans the line had learned', r == [0, ['mason', 'sawmill']], r)

# ---------------- one deed that teaches two plans ----------------
r = t.js("""(() => { const S = HS, C = S.craft; delete C.known.tower; delete C.known.gate; HUI.toasts.length = 0; TOWN.log.length = 0; S.raids = 1; hCraftWatch(true); S.raids = 0;
  const out = [!!C.known.tower && !!C.known.gate, TOWN.log.map(e => e.text), HUI.toasts.map(q => q.title + ' | ' + q.sub), ['tower', 'gate'].map(k => hCraftName(k).toLowerCase())]; HUI.toasts.length = 0; delete C.known.tower; delete C.known.gate; return out; })()""")
t.check('a deed that teaches two plans at once (a raid seen off: the watch platform and the gate) is told once: one line and one toast, and each names both', r[0] and len(r[1]) == 1 and len(r[2]) == 1 and all(w in q[0].lower() for q in r[1:3] for w in r[3] + ['build']), r)

# ---------------- every plan can be worked out, whatever the country ----------------
r = t.js("""(() => { HS.fire = 1; HS.fuel = 1; const out = []; for (const k of Object.keys(HCRAFT)) { if (HS.craft.known[k]) continue; hCraftStudy(k); const on = HS.craft.study === k; G.days += hCraftDays(k) + .02; hCraftWatch(); out.push([k, on, !!HS.craft.known[k]]); }
  G.banner = null; G.bannerQ.length = 0; return out; })()""")
t.check('every plan there is can be worked out by the fire, one after another', len(r) >= 20 and all(q[1] and q[2] for q in r), [q for q in r if not (q[1] and q[2])] or len(r))
r = t.js("(() => { const f = HS.fire; HS.fire = 8; const out = Object.keys(HB).filter(k => (hKindWhy(k, false) || '').startsWith('no plan')); HS.fire = f; return [out, hCraftShown().length, hCraftLeftN()]; })()")
t.check('and with them all learned nothing says "no plan", and PLANS is gone from BUILD', r == [[], 0, 0], r)
t.done()

# ---------------- a phone held upright: day 1 is one page there too ----------------
t = Town(size=(390, 844), phone=True, plans=True)
t.js("HBESTS.t = 1e12; HS.nextRaid = 1e12; HSITE.ambT = 1e15; 0")
t.js("HS.fire = 1; HS.fuel = 1; Object.assign(HS.stock, { wood: 60, stone: 20, food: 30 }); for (let i = 0; i < 3; i++) hFolkCome(); hAssign(); G.says = []; G.sayCur = null; 0")
t.step(90)
lucky = t.js("Object.keys(HS.craft.known)")
t.check('a phone: LEDGER opens the ledger at BUILD', t.tap('LEDGER') and t.js("UI.open === 'ledger' || !!UI.open") and len(tags('btn:group')) >= 3)
grp = [q[0] for q in tags('btn:group')]; rows = [q[0][10:] for q in tags('btn:build ')]; study = [q[0] for q in tags('btn:plan study')]
r = t.js("(() => { UI.scroll = 9; render(1); render(1); const s = UI.scroll; UI.scroll = 0; render(1); render(1); return s; })()")
t.check('a phone held upright: the same groups and rows, two plans named, and all of it on one page', len(grp) <= 4 + len(lucky) and sorted(rows) == sorted(COMMON) and len(study) == CC['showNarrow'] and (r == 0 or bool(lucky)), [grp, rows, study, r])
t.check('STUDY takes a finger', t.tap('plan study mason') and t.js("HS.craft.study") == 'mason')
t.shot('plans_phone_day1.png')
t.done()
