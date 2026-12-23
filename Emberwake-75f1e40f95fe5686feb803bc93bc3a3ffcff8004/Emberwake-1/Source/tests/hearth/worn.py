# Worn words (brief 6: small hints of lore, and few popups; game/16-hearth/97-worn.js, BALANCE_CONFIG.worn).
# The old things of the country say a few words to a warden who stands by them, and nothing else is told. Checked here,
# in a new town played as a player gets it:
# - by the cold hearth, standing still: nothing while the opening banner is up; then the words cut in the hearthstone
#   come up over it, drawn whole, clear of the warden's own head, inside the view;
# - they are never told: no fire's word, toast, card, news line or chronicle line is raised by them, and the town keeps
#   nothing of them;
# - they stand a while and go by themselves, and do not come again while the warden stays; walk away and back, and they
#   do; walking past without stopping shows nothing;
# - a book opened puts them away at once; a building in hand, a fight or a raid keeps them down (DEBUG: the flags set);
# - the ruins along the old street each carry a line of their own kind, and no two neighbours the same one;
# - the milestones of the old road: counted out from the hearth both ways, on open ground at the road's verge, the same
#   however far the town has grown, drawn where they stand, read as "mile I, counted from the hearth"; one that a
#   building is put down over makes way for it (DEBUG: a lot laid over it);
# - a waymark, where a trail leaves the road, is read in the same way: where its trail leads, and nothing of what to do;
#   one that is built over says nothing (DEBUG: the warden set down beside it, a lot laid over it);
# - a marker in the burial ground says whose it is to a warden who stops by it, the nearest one only (DEBUG: two names put
#   on the roll of the fallen);
# - a villager at rest now and then says something they remember of the old road (one talk in worn.talk); one at work
#   never does; none of those lines is longer than the talk the town already had;
# - as a new player finds the game (QUEST POPUPS off, nothing else written over the world): the hearthstone's words are
#   the only words over the world as the game opens, and none of them says what to do; somebody spoken to (E) answers
#   over their own head, the words going with them and away again by themselves, or when the warden walks off or a foe
#   comes; and with QUEST POPUPS on they have the plate at the foot of the screen instead, and nothing over their head.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town, WALK

# (every word drawn in the next picture: [words, x, y])
DRAWN = """(() => { if (!window.__to) { window.__to = textO; textO = function (c, s, x, y, ...a) { if (window.__on) window.__got.push([String(s), x, y]); return window.__to.call(this, c, s, x, y, ...a); }; }
  window.__got = []; window.__on = 1; render(1); window.__on = 0; return window.__got; })()"""
# (everything the town can say, counted)
TOLD = """(() => { window.__told = []; for (const n of ['hSay', 'hNarrate', 'hToast', 'hTell', 'hLog', 'hTold', 'say']) { const f = window[n]; if (typeof f !== 'function') continue; window[n] = function (...a) { window.__told.push([n, String(a[0]).slice(0, 60)]); return f.apply(this, a); }; } return 1; })()"""
HEAD = "[round(HU.cmd.x) - 6, round(HU.cmd.y) - 28, 12, 14]"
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
box = t.js("HWORN.at"); view = t.js("[TOWN.vl, TOWN.vt, TOWN.vw, TOWN.vh]"); head = t.js(HEAD); top = t.js("HPLAN.fire - 30")
t.check('they stand over the hearth, inside the view', box and box[0] >= view[0] and box[0] + box[2] <= view[0] + view[2] and box[1] >= view[1] and box[1] + box[3] <= top + 6, [box, view, top])
t.check("and clear of the warden's own head", not hit(box, head), [box, head])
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
# (in some worlds rock or water leaves no room for the first one on that side: then the nearest there is mile II)
no = 'mile %s, counted from the hearth' % ['', 'I', 'II', 'III', 'IV', 'V'][m[2]]
t.check('and read by a warden who stops at it: "%s"' % no, ok and cur and cur[0] == m[4] and cur[1].startswith(no), [cur, m])
t.shot('hearth_worn_mile.png')
told = t.js("window.__told")
t.check('still nothing told of them, after a ruin and a milestone', carried(told, W) == [], told[:4])
# a building over one (DEBUG: a lot laid over the stone)
under = t.js("""(() => { const m = hWornMiles().find(q => q.id === %s); HS.lots.b9001 = { k: 'tent', lv: 1, up: 0, b: 0, seed: 1, acc: 0, x: m.x, y: m.y + 6 }; hDirty(); HFREE.gen = (HFREE.gen | 0) + 1;
  const L = []; hWornList(L, m.x - 200, m.x + 200, m.y - 200, m.y + 200); const near = hWornNear(HU.cmd).map(q => q.id);
  const out = [hUnderLot(m.x, m.y), L.length, near.includes(m.id)]; delete HS.lots.b9001; hDirty(); HFREE.gen++; const L2 = []; hWornList(L2, m.x - 200, m.x + 200, m.y - 200, m.y + 200); out.push(L2.length); return out; })()""" % json.dumps(m[4]))
t.check('a stone that a building is put down over makes way for it, and says nothing (DEBUG: a lot laid over it)', under[0] is True and under[1] == 0 and under[2] is False and under[3] == 1, under)

# ---------------- the waymarks ----------------
# DEBUG: the warden set down by one that no other old thing is near
w = t.js("""(() => { const C = HC, u = HU.cmd, was = [u.x, u.y]; let out = null;
  C.wmarks.forEach((b, i) => { if (out || hUnderLot(b[1], b[0])) return; u.x = b[1] + 14; u.y = b[0] + 4; const near = hWornNear(u).filter(q => !q.id.startsWith('wmark')); if (!near.length) out = [i, b[1], b[0], C.wmarkTo[i].map(k => C.trails[k].to)]; });
  u.x = was[0]; u.y = was[1]; return out; })()""")
t.js("(() => { const u = HU.cmd; u.x = u.px = %d + 14; u.y = u.py = %d + 4; TOWN.snap = 1; return 1; })()" % (w[1], w[2])); t.step(12)
ok = t.until(UP, 900, 6); cur = t.js(CUR)
t.check('a waymark is read by a warden who stops at it: where its trail leads', ok and cur and cur[1].startswith('to ') and all(q in cur[1] for q in w[3]), [cur, w])
t.shot('hearth_worn_waymark.png')
t.check('and it is not told either', carried(t.js("window.__told"), {'way': [cur[1]] if cur else ['']}) == [] if cur else False, t.js("window.__told")[:4])
under = t.js("""(() => { const [i, x, y] = %s; HS.lots.b9002 = { k: 'tent', lv: 1, up: 0, b: 0, seed: 1, acc: 0, x, y: y + 6 }; hDirty(); HFREE.gen = (HFREE.gen | 0) + 1; const n = hWornNear(HU.cmd).filter(q => abs(q.x - x) < 2 && abs(q.y - y) < 2).length; delete HS.lots.b9002; hDirty(); HFREE.gen++; return [n, hWornNear(HU.cmd).filter(q => abs(q.x - x) < 2 && abs(q.y - y) < 2).length]; })()""" % json.dumps(w[:3]))
t.check('one that a building is put down over says nothing (DEBUG: a lot laid over it)', under == [0, 1], under)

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

# ---------------- the burial ground ----------------
# DEBUG: two names on the roll, and the warden set down by the second one's marker
t.js("""(() => { HS.fallen = [['Hale', 'blade', 4, 'at the east gate'], ['Wren', 'bow', 6, 'out on the moor']]; const g = hGraveAt(1), u = HU.cmd; u.x = u.px = g[0] + 3; u.y = u.py = g[1] - 9; u.vx = u.vy = 0; TOWN.snap = 1; HVIL.fest = 0; HS.come = HS.nextRaid = 1e12; HBESTS.t = 1e12; return 1; })()"""); t.step(12)
ok = t.until(UP, 900, 6); cur = t.js(CUR)
t.check('a marker in the burial ground says whose it is', ok and cur and cur[1] == 'Wren, bow. day 6, out on the moor', cur)
t.shot('hearth_worn_grave.png'); t.js("HS.fallen = []; HWORN.cur = null; 0")

# ---------------- the game as a new player finds it: QUEST POPUPS off ----------------
# (every word drawn over the world in the next picture: those drawn while the view's own transform is on, before the HUD)
OVER = """(() => { const got = [], F = { textO, textS, drawText }, D = drawUI; let on = 1;
  for (const k in F) window[k] = function (c, s, ...a) { if (on && String(s).trim()) got.push(String(s)); return F[k].call(this, c, s, ...a); };
  window.drawUI = function () { on = 0; try { return D.apply(this, arguments); } finally { on = 1; } };
  try { render(1); } finally { for (const k in F) window[k] = F[k]; window.drawUI = D; } return got; })()"""
t.quests = False; t.pg = t.other(); t.js("G.manual = true")   # (a second visitor, with nothing kept from the first)
t.js("HBESTS.t = 1e12; HS.nextRaid = 1e12; HS.come = 1e12")
ok = t.until(UP, 600, 6); cur = t.js(CUR); over = t.js(OVER); lines = t.js("wrapText(HWORN.cur.words, BALANCE_CONFIG.worn.wrap)")
t.check("as the game opens, the hearthstone's words are the only words over the world", ok and cur and cur[0] == 'hearth' and sorted(over) == sorted(lines), [cur, over])
t.shot('hearth_worn_first.png')
tips = [w for pool in W.values() for w in pool if any(k in w.lower().split() for k in ('press', 'hold', 'click', 'touch', 'gather', 'build', 'open', 'e'))]
t.check('none of the old words says what to do with the game', tips == [], tips)
t.step(B['stay'] + B['fade'] + 12)
t.check('and once they have gone, nothing is written over the world', t.js(OVER) == [], t.js(OVER))
# somebody spoken to: E, as a player presses it, with one of the town's people beside the warden and nothing else in reach
t.grow(); t.step(30)
FOLK = """(() => { const u = HU.cmd, f = HS.folk.find(q => !q.out && !q.in); if (!f) return null; let at = null;
  for (let r = 60; r < 260 && !at; r += 20) for (let i = 0; i < 16; i++) { const x = hMid() + Math.cos(i / 16 * 6.283) * r, y = HPLAN.fire + 40 + Math.abs(Math.sin(i / 16 * 6.283)) * r * .5; if (hFree(x, y, 8, 0) || hFree(x + 12, y, 8, 0)) continue; u.x = u.px = x; u.y = u.py = y; f.x = f.px = x + 12; f.y = f.py = y; f.path = null; f.st = 'idle'; f.wait = 600; f.mv = 0; hNearScan(); if (HWD.near && HWD.near.ref === f) { at = [x, y]; break; } }
  TOWN.snap = 1; return at && [HWD.near.label, f.n, HS.folk.indexOf(f)]; })()"""
near = t.js(FOLK)
t.check('one of the town\'s people stands by the warden, with nothing else in reach (DEBUG: set down there)', bool(near) and near[0].startswith('talk to '), near)
t.key(t.js("hKeyCode('use')")); t.step(2)
cur = t.js("HWORN.cur && [HWORN.cur.id, HWORN.cur.words, HWORN.cur.who === HS.folk[%d]]" % near[2])
ok = t.until(UP, 90, 3); over = t.js(OVER); lines = t.js("HWORN.cur ? wrapText(HWORN.cur.words, BALANCE_CONFIG.worn.wrap) : []")
t.check('spoken to (E), they answer: their words come up over their own head', ok and cur and cur[0] == 'says' and cur[2] and cur[1].startswith(near[1] + ': ') and all(l in over for l in lines), [cur, over])
box = t.js("HWORN.at"); at = t.js("(() => { const f = HWORN.cur.who; return [Math.round(f.x), Math.round(f.y)]; })()"); head = t.js(HEAD)
t.check("over them, and clear of the warden's head", box and box[0] <= at[0] <= box[0] + box[2] and box[1] + box[3] <= at[1] - 26 and not hit(box, head), [box, at, head])
t.shot('hearth_worn_talk.png')
moved = t.js("(() => { const f = HWORN.cur.who; f.x += 14; f.px = f.x; hWornTick(); render(1); return [HWORN.cur.x === f.x, HWORN.at && HWORN.at[0]]; })()")
t.check('the words go with them as they walk', moved[0] and moved[1] is not None and abs(moved[1] - box[0] - 14) <= 3, [moved, box])
t.step(B['say'] + B['fade'] * 2 + 12)
t.check('and are gone again by themselves', not t.js("HWORN.cur && HWORN.cur.id === 'says'"), t.js(CUR))
again = t.js("(() => { const f = HS.folk[%d]; hFolkTalk(f); HWORN.a = 1; const a = HWORN.cur.id; hWornTick(); HU.cmd.x += BALANCE_CONFIG.worn.hear + 40; hWornTick(); const g = !!HWORN.cur.gone; HU.cmd.x -= BALANCE_CONFIG.worn.hear + 40; hFolkTalk(f); HWORN.a = 1; hWornTick(); const h = !!HWORN.cur.gone; const was = HWD.danger; HWD.danger = 1; hWornTick(); const d = !!HWORN.cur.gone; HWD.danger = was; return [a, g, h, d]; })()" % near[2])
t.check('they go sooner when the warden walks out of hearing, or a foe comes (DEBUG: the warden moved, the flag set)', again == ['says', True, False, True], again)
# (G.saidAt: the same words are not said on the plate twice within a minute and a half, 09-story/1-story.js; these were just said)
on = t.js("(() => { HWORN.cur = null; G.saidAt = null; SETTINGS.hQuest = true; hFolkTalk(HS.folk[%d]); const r = [HWORN.cur, G.says.length + (G.sayCur ? 1 : 0)]; SETTINGS.hQuest = false; return r; })()" % near[2])
t.check('with QUEST POPUPS on their words have the plate at the foot of the screen, and nothing over their head', on[0] is None and on[1] >= 1, on)
t.done()
