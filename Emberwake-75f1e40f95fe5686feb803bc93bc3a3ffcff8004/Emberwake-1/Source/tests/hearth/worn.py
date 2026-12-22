# Worn words (brief 6: small hints of lore, and few popups; game/16-hearth/97-worn.js, BALANCE_CONFIG.worn).
# The old things of the country say a few words to a warden who stands by them, and nothing else is told. Checked here,
# in a new town played as a player gets it:
# - by the cold hearth, standing still: nothing while the opening banner is up; then the words cut in the hearthstone
#   come up over it, drawn whole, clear of the prompt, inside the view;
# - they are never told: no fire's word, toast, card, news line or chronicle line is raised by them, and the town keeps
#   nothing of them;
# - they stand a while and go by themselves, and do not come again while the warden stays; walk away and back, and they
#   do; walking past without stopping shows nothing;
# - a book opened puts them away at once; a building in hand, a fight or a raid keeps them down (DEBUG: the flags set);
# - the ruins along the old street each carry a line of their own kind, and no two neighbours the same one;
# - the milestones of the old road: counted out from the hearth both ways, on open ground at the road's verge, the same
#   however far the town has grown, drawn where they stand, read as "mile I, counted from the hearth"; one that a
#   building is put down over makes way for it (DEBUG: a lot laid over it);
# - a villager at rest now and then says something they remember of the old road (one talk in worn.talk); one at work
#   never does; none of those lines is longer than the talk the town already had;
# - the home screen carries one saying of the old road at its foot, clear of the boards and the version, a different one
#   another day; a phone's title, with no room for it, leaves it out.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town, WALK, ON_TITLE
from where import HEARTH_URL

# (every word drawn in the next picture: [words, x, y])
DRAWN = """(() => { if (!window.__to) { window.__to = textO; textO = function (c, s, x, y, ...a) { if (window.__on) window.__got.push([String(s), x, y]); return window.__to.call(this, c, s, x, y, ...a); }; }
  window.__got = []; window.__on = 1; render(1); window.__on = 0; return window.__got; })()"""
# (everything the town can say, counted)
TOLD = """(() => { window.__told = []; for (const n of ['hSay', 'hNarrate', 'hToast', 'hTell', 'hLog', 'hTold', 'say']) { const f = window[n]; if (typeof f !== 'function') continue; window[n] = function (...a) { window.__told.push([n, String(a[0]).slice(0, 60)]); return f.apply(this, a); }; } return 1; })()"""
PROMPT = """(() => { const N = HWD.near; if (!N) return null; const label = hPromptWords(N.label, N.hold), k = hKeyLetter('use'), kw = k ? textW(k) + 9 : 0, w = textW(label) + 10 + kw;
  return [round(N.x - w / 2), round(hPromptY(N)), w, 13 + (hPromptSub(N) ? 13 : 0)]; })()"""
UP = "HWORN.cur && !HWORN.cur.gone && HWORN.a >= 1"
CUR = "HWORN.cur && [HWORN.cur.id, HWORN.cur.words]"


def hit(a, b):
    return a[0] < b[0] + b[2] and a[0] + a[2] > b[0] and a[1] < b[1] + b[3] and a[1] + a[3] > b[1]


def carried(told, W):
    """Those of the town's messages that carry any of the worn words (the town may well say other things meanwhile)."""
    keys = [w[:18] for pool in W.values() for w in pool] + ['counted from the hearth']
    return [x for x in told if any(k in x[1] for k in keys)]


t = Town(plans=True)
t.js("HBESTS.t = 1e12; HS.nextRaid = 1e12; HS.come = 1e12")
B = t.js("BALANCE_CONFIG.worn")
W = t.js("HWORN_W")

# ---------------- the cold hearth ----------------
early = 0
for i in range(60):
    t.step(6)
    if not t.js("!!G.banner"):
        break
    early += 1 if t.js("!!HWORN.cur") else 0
t.check('while the opening banner is up, nothing comes up over the hearthstone', i > 3 and early == 0, [i, early])
t.js(TOLD)
feed0 = t.js("[TOWN.feed.length, (HS.chron || []).length]")
ok = t.until(UP, 600, 6)
cur = t.js(CUR)
t.check('a warden standing by the cold hearth sees what is cut in the hearthstone', ok and cur and cur[0] == 'hearth' and cur[1] == W['hearth'][0], cur)
got = [g[0] for g in t.js(DRAWN)]
lines = t.js("wrapText(HWORN.cur.words, BALANCE_CONFIG.worn.wrap)")
t.check('the words are drawn whole, nothing of them cut', all(l in got for l in lines) and not any('..' in l for l in lines), [lines, [g for g in got if 'hearth' in g][:4]])
box = t.js("HWORN.at"); view = t.js("[TOWN.vl, TOWN.vt, TOWN.vw, TOWN.vh]"); pr = t.js(PROMPT); top = t.js("HPLAN.fire - 30")
t.check('they stand over the hearth, inside the view', box and box[0] >= view[0] and box[0] + box[2] <= view[0] + view[2] and box[1] >= view[1] and box[1] + box[3] <= top + 6, [box, view, top])
t.check('and clear of the prompt at the hearth', pr and not hit(box, pr), [box, pr])
t.shot('hearth_worn_hearth.png')
told = t.js("window.__told")
feed1 = t.js("[TOWN.feed.length, (HS.chron || []).length]")
t.check('nothing is told: no word of the fire, toast, card, news or chronicle line comes with them', carried(told, W) == [] and feed1 == feed0, [told, feed0, feed1])
t.check('and the town keeps nothing of them', t.js("!('worn' in HS) && !JSON.stringify(hearthSave()).includes('hearthstone')"), '')
# they go by themselves, and stay away while the warden stays
t.step(B['stay'] + B['fade'] + 12)
gone = t.js("[!!HWORN.cur, HWORN.read]")
t.step(300)
t.check('after a while they go by themselves, and do not come again while the warden stands there', gone == [False, 'hearth'] and not t.js("!!HWORN.cur"), [gone, t.js("!!HWORN.cur")])
t.check('nothing was drawn of them then', t.js("HWORN.at === null") and not any(l in [g[0] for g in t.js(DRAWN)] for l in lines), t.js("HWORN.at"))
H = t.js("[hMid(), HPLAN.fire + 16]")
t.pg.evaluate(WALK, [H[0] - 110, H[1] + 4, 900]); t.step(12)
away = t.js("[!!HWORN.cur, HWORN.read]")
t.pg.evaluate(WALK, [H[0] - 8, H[1], 900])
back = t.until(UP, 600, 6)
t.check('walk away and come back, and they are there again', away == [False, ''] and back and t.js(CUR)[0] == 'hearth', [away, back, t.js(CUR)])
# a book opened puts them away at once
t.key(t.js("hKeyCode('build')")); t.step(2)
shut = t.js("[UI.open || '', !!HWORN.at]")
t.step(B['fade'] + 14)
t.check('a book opened puts them away', shut[0] and not shut[1] and not t.js("!!HWORN.cur"), [shut, t.js("!!HWORN.cur")])
t.key('Escape'); t.step(3)
# walking past without stopping shows nothing (the wait before it is out on the green, clear of every old thing)
t.pg.evaluate(WALK, [H[0] - 110, H[1] + 44, 900]); t.step(B['gap'] + 12)
clear = t.js("[hWornNear(HU.cmd).length, !!HWORN.cur]")
t.js("(() => { window.__up = 0; const T = hWornTick; window.hWornTick = function () { T(); if (HWORN.cur) window.__up++; }; return 1; })()")
t.pg.evaluate(WALK, [H[0] - 50, H[1] + 4, 900]); near = t.js("hWornNear(HU.cmd).map(q => q.id)")
w = t.pg.evaluate(WALK, [H[0] + 110, H[1] + 4, 900])
t.check('walking past the hearth without stopping shows nothing', clear == [0, False] and t.js("window.__up") == 0 and abs(w[1] - (H[0] + 110)) < 12, [clear, near, t.js("window.__up"), w])
# what keeps them down (DEBUG: each flag set by hand, then put back)
t.pg.evaluate(WALK, [H[0] - 8, H[1], 900]); t.step(8)
q0 = t.js("hWornQuiet()")
q = t.js("""(() => { const out = []; const was = HWD.danger; HWD.danger = 1; out.push(hWornQuiet()); HWD.danger = was;
  TOWN.place = { k: 'tent' }; out.push(hWornQuiet()); TOWN.place = null;
  const r = HS.raid; HS.raid = { st: 'on', units: [], groups: [] }; out.push(hWornQuiet()); HS.raid = r;
  G.banner = { text: 'X', sub: '', t: 0 }; out.push(hWornQuiet()); G.banner = null; return out; })()""")
t.check('a fight, a building in hand, a raid or a banner keeps them down (DEBUG: the flags set by hand)', q0 is True and q == [False, False, False, False], [q0, q])

# ---------------- the ruins along the old street ----------------
R = t.js("Object.keys(HS.ruins).filter(k => !HS.lots[k]).map(k => [k, hLotAt(k), hWornWords('ruin', k, parseInt(k, 10) | 0)])")
nums = {int(r[0][:-1]): r[2] for r in R}
same = [(n, nums[n]) for n in nums if n + 1 in nums and nums[n + 1] == nums[n]]
t.check('each ruin of the old street carries a line of the ruins, and no two neighbours the same one (%d ruins)' % len(R), len(R) >= 3 and all(r[2] in W['ruin'] for r in R) and not same, [same, [r[2] for r in R][:4]])
r = min(R, key=lambda r: abs(r[1][0] - H[0]))
t.pg.evaluate(WALK, [r[1][0] + 6, r[1][1] + 12, 1500])
ok = t.until(UP, 600, 6); cur = t.js(CUR)
t.check('stand by one, and its words come up', ok and cur and cur[0] == 'ruin:' + r[0] and cur[1] == r[2], [cur, r])
t.shot('hearth_worn_ruin.png')

# ---------------- the milestones of the old road ----------------
M = t.js("hWornMiles().map(m => [m.x, m.y, m.n, m.sg, m.id])")
geo = t.js("""(() => { const C = HC, hw = Math.max(...C.roads.map(r => r.hw)), P = []; for (const r of C.roads) if (r.hw === hw) for (const p of r.pts) P.push(p);
  return hWornMiles().map(m => { let d = 1e9; for (const p of P) d = Math.min(d, Math.hypot(p[0] - m.x, p[1] - m.y)); return [Math.round(d), hWornOpen(m.x, m.y), hKindAt(m.x, m.y) !== HK.road]; }).concat([[hw]]); })()""")
hw = geo.pop()[0]
t.check('milestones stand along the old road, both ways from the hearth (%d of them)' % len(M), len(M) >= 4 and any(m[3] < 0 for m in M) and any(m[3] > 0 for m in M), M[:3])
t.check('each on open ground at the verge: off the road, never in water, rock or a place', all(hw <= g[0] <= hw + B['verge'] + 16 and g[1] and g[2] for g in geo), [hw, [g for g in geo if not (hw <= g[0] <= hw + B['verge'] + 16 and g[1] and g[2])][:4]])
order = all(a[2] < b[2] and abs(a[0] - H[0]) < abs(b[0] - H[0]) for s in (-1, 1) for a, b in zip([m for m in M if m[3] == s], [m for m in M if m[3] == s][1:]))
first = min(abs(m[0] - H[0]) for m in M)
t.check('counted outward: a higher number is further from the hearth, and the first a mile out', order and B['mile'] * .8 <= first <= B['mile'] * 1.2, [order, first])
again = t.js("""(() => { const was = [HS.fire, HS.tier]; HS.fire = 6; HS.tier = 4; HWORN.key = null; const A = hWornMiles().map(m => [m.x, m.y, m.n, m.sg, m.id]); HS.fire = was[0]; HS.tier = was[1]; HWORN.key = null; hWornMiles(); return A; })()""")
t.check('they stand in the same places however far the town has grown (DEBUG: the fire and the town raised, then put back)', again == M, [again[:2], M[:2]])
half = t.js("(() => { const C = HC; HWORN.key = null; C.lay = 1; const a = hWornMiles().length; C.lay = 0; const b = hWornMiles().length; return [a, b]; })()")
t.check('asked for while the country is still being laid out, none; and that answer is not kept (DEBUG: the mark of it set, then put back)', half == [0, len(M)], [half, len(M)])
m = min([q for q in M if q[3] > 0], key=lambda q: q[2])
# DEBUG: the warden set down by the first stone east (a long walk otherwise)
t.js("(() => { const u = HU.cmd; u.x = u.px = %d + 18; u.y = u.py = %d - 6; TOWN.snap = 1; return 1; })()" % (m[0], m[1]))
t.step(12)
seen = t.js("""(() => { const L = [], m = hWornMiles().find(q => q.id === %s); hWornList(L, TOWN.vl, TOWN.vl + TOWN.vw, TOWN.vt, TOWN.vt + TOWN.vh); const e = L.find(q => q[2][1] === m.x && q[2][0] === m.y), s = hearthSprite('mile', m.n & 1, 0);
  const px = s.cv.getContext('2d').getImageData(4, 6, 1, 1).data; return [L.length, !!e && e[1] === 0 && e[2][2] === 'mile', s.w, s.h, px[3], HSTRIP.one + HSTRIP.part + HSTRIP.on]; })()""" % json.dumps(m[4]))
t.check('a stone in view stands among the things of the country, with a picture of its own', seen[0] >= 1 and seen[1] and seen[2] >= 7 and seen[3] >= 10 and seen[4] == 255, seen)
ok = t.until(UP, 900, 6); cur = t.js(CUR)
t.check('and read by a warden who stops at it: "mile I, counted from the hearth"', ok and cur and cur[0] == m[4] and cur[1].startswith('mile I, counted from the hearth'), [cur, m])
t.shot('hearth_worn_mile.png')
told = t.js("window.__told")
t.check('still nothing told of them, after a ruin and a milestone', carried(told, W) == [], told[:4])
# a building over one (DEBUG: a lot laid over the stone)
under = t.js("""(() => { const m = hWornMiles().find(q => q.id === %s); HS.lots.b9001 = { k: 'tent', lv: 1, up: 0, b: 0, seed: 1, acc: 0, x: m.x, y: m.y + 6 }; hDirty(); HFREE.gen = (HFREE.gen | 0) + 1;
  const L = []; hWornList(L, m.x - 200, m.x + 200, m.y - 200, m.y + 200); const near = hWornNear(HU.cmd).map(q => q.id);
  const out = [hUnderLot(m.x, m.y), L.length, near.includes(m.id)]; delete HS.lots.b9001; hDirty(); HFREE.gen++; const L2 = []; hWornList(L2, m.x - 200, m.x + 200, m.y - 200, m.y + 200); out.push(L2.length); return out; })()""" % json.dumps(m[4]))
t.check('a stone that a building is put down over makes way for it, and says nothing (DEBUG: a lot laid over it)', under[0] is True and under[1] == 0 and under[2] is False and under[3] == 1, under)

# ---------------- what the villagers remember ----------------
t.grow(); t.js("G.clock = .3; if (typeof updateSun === 'function') updateSun()"); t.step(4)
talk = t.js("""(() => { const f = HS.folk.find(q => !q.out && !q.in), said = []; const S = window.say; window.say = (s, who) => said.push(String(s));
  const was = [f.job, f.st, f.act, f.seed], n0 = said.length; f.job = null; f.st = 'idle'; f.act = null;
  for (let i = 0; i < 60; i++) { f.seed = i; hFolkTalk(f); } const rest = said.splice(0).map(s => s.slice(s.indexOf(': ') + 2));
  f.act = 'build'; const key = 'build';   // (at work on a building: the builders' own talk)
  for (let i = 0; i < 60; i++) { f.seed = i; hFolkTalk(f); } const work = said.splice(0).map(s => s.slice(s.indexOf(': ') + 2));
  [f.job, f.st, f.act, f.seed] = was; window.say = S;
  const others = Object.keys(HTALK).filter(k => k !== 'old').flatMap(k => HTALK[k]);
  return { rest: rest.filter(s => HTALK.old.includes(s)).length, kinds: new Set(rest.filter(s => HTALK.old.includes(s))).size, n: rest.length, work: work.filter(s => HTALK.old.includes(s)).length, wn: work.filter(s => HTALK.build.includes(s)).length, key: key || '', dn: G.dn,
    longest: Math.max(...HTALK.old.map(s => s.length)), room: Math.max(...others.map(s => s.length)), pool: HTALK.old.length, dup: HTALK.old.filter(s => others.includes(s)).length }; })()""")
t.check('a villager at rest, by day, says something they remember of the old road one talk in %d' % B['talk'], talk['n'] == 60 and talk['rest'] == 60 // B['talk'] and talk['kinds'] >= min(talk['pool'], 6), talk)
t.check('one at work on a building never does', talk['key'] and talk['work'] == 0 and talk['wn'] == 60, talk)
t.check('none of those lines is longer than the talk the town already had, and none repeats it', talk['longest'] <= talk['room'] and talk['dup'] == 0 and talk['pool'] >= 8, talk)

# ---------------- the home screen ----------------
SAYS = t.js("TITLE_SAYS")
pg2 = t.b.new_context(viewport={'width': 1280, 'height': 720}).new_page()
pg2.on('pageerror', lambda e: t.errs.append('PAGEERROR ' + str(e)))
pg2.goto(HEARTH_URL); pg2.wait_for_function(ON_TITLE, timeout=60000); pg2.evaluate("render(1); render(1)")
ts = pg2.evaluate("""(() => { const got = []; const T = textS; textS = function (c, s, x, y, ...a) { got.push([String(s), x, y, textW(String(s))]); return T.call(this, c, s, x, y, ...a); }; render(1); textS = T;
  const say = got.find(g => g[0] === TITLE.say), ver = got.find(g => g[0].startsWith('version ')); return { say: TITLE.say, at: say || null, ver: ver || null, low: Math.max(...HITS.map(h => h.y + h.h)), uw: VS.uw, uh: VS.uh,
    days: [0, 1, 2, 3].map(d => { const N = Date.now; Date.now = () => 864e5 * (20000 + d); const s = titleSaying(); Date.now = N; return s; }) }; })()""")
t.check('the home screen carries one saying of the old road at its foot', ts['say'] in SAYS and ts['at'] and ts['at'][2] > ts['uh'] - 16, ts)
t.check('clear of the boards and of the version', ts['at'] and ts['ver'] and ts['at'][2] > ts['low'] + 2 and ts['at'][1] + ts['at'][3] + 4 < ts['ver'][1] and ts['at'][1] > 4, ts)
t.check('a different one another day, each of them one of the sayings', len(set(ts['days'])) == 4 and all(d in SAYS for d in ts['days']), ts['days'])
pg2.screenshot(path=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'screenshots', 'hearth_worn_title.png'))
pg3 = t.b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, device_scale_factor=2).new_page()
pg3.on('pageerror', lambda e: t.errs.append('PAGEERROR ' + str(e)))
pg3.goto(HEARTH_URL); pg3.wait_for_function(ON_TITLE, timeout=60000); pg3.evaluate("render(1); render(1)")
t.check('a phone held upright has no room for it, and leaves it out', pg3.evaluate("TITLE.say") == '', pg3.evaluate("[TITLE.say, VS.uw, VS.uh]"))
t.done()
