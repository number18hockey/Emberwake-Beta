# The people's souls (game/16-hearth/96-souls.js; its numbers in BALANCE_CONFIG.souls): the sense the town's people have,
# and what makes each of them someone. The tests' helpers leave all of it out of every other test (helpers/hearth.py
# NO_SOULS: nobody runs, goes to find a friend or stops for a habit there); here it is on, and the dice are held (RND)
# where a chance is what is tested. Checked a part at a time (each named on the command line runs alone):
#   sense   an enemy near someone out of doors: they run from it until it is well behind them; bound for where it stands
#           they wait, turned to it, and go on when it has gone; walking away from it they walk on; cornered they crouch;
#           not from a calm beast, not from one there is a truce with, not indoors
#   step    how each is in themselves is seen: the low trudge and stand about with folded arms, the glad step out; not
#           with a load in their arms, and a limp comes first
#   friend  whom each likes best (by their names); an idle stroll to that one; what a talk gives, once a day, and what a
#           talk with the cheerful or a grumbler gives; one of them gone: who liked them best takes it hard, and goes and
#           stands where it happened, for a day
#   habit   each turn of mind has something it does with an idle moment, at the end of a stroll, for its time
#   mind    the hardy are hurt at work half as often, the nimble slip half the blows, the sharp see harm done from half
#           as far again, the steady leave half as readily
#   word    spoken to: the old word a third of the time; how they are (hurt, risen, grieving, what the town is short
#           of, low or glad); a word of their friend or in the manner of their turn of mind
#   look    each of these is drawn, and not as someone merely standing or walking
#   live    a town left to itself: habits are seen, friends are sought
#   off     with souls.on at nought there is none of it
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town
from sky import QUIET, TOOLS
PARTS = ['sense', 'step', 'friend', 'habit', 'mind', 'word', 'look', 'live', 'off']
want = [a for a in sys.argv[1:] if a in PARTS] or PARTS

t = Town()
t.step(30); t.grow()
t.js(QUIET); t.js(TOOLS)
t.step(240)   # (a town that has just become what it is makes a feast of it a few seconds in: 53-conquest.js hTierSurge. That is behind it now)
K = t.js("BALANCE_CONFIG.souls")
FL, GA, FR, HA = K['flee'], K['gait'], K['friend'], K['habit']
# TOLD: what has been said aloud (a villager's word among it). NOBELL(1): the town's bell is not rung for what comes near.
# SOULS(on): the souls on or off. NOON(): the clock back to the morning. MIND(f, k): that one's turn of mind is k (it is
# kept by name: 54-trades.js). LANE(): the longest clear stretch of the street, [its west end, its height, its length].
# PUT(f, x, y): one of them stands there and stays, and falls to talking with nobody. RESET(n): n people, all with
# nothing to do, nobody hurt, risen or grieving, everyone at 60, stood in a row at the west end of the lane; no raid, no
# newcomer, no enemy left; the souls on. FOE(x, y): a raider who does nothing of himself, and whom nobody goes for.
# RND(v, fn): fn with the dice held (one number for every throw, or a list of them in turn, its last for all after)
t.js("""(() => {
  window.TOLD = []; const s0 = say; say = function (q) { TOLD.push(String(q)); return s0.apply(this, arguments); };
  window.BELLEVERY0 = BALANCE_CONFIG.bell.every; window.NOBELL = off => { BALANCE_CONFIG.bell.every = off ? 1e9 : BELLEVERY0; return 1; };
  window.SOULS = on => { BALANCE_CONFIG.souls.on = on ? 1 : 0; return 1; };
  window.NOON = () => { G.clock = .3; updateSun(); HS.dayP = hDayPhase(); TOWN.report = null; TOWN.repq = []; HVIL.fest = 0; return 1; };
  window.MIND = (f, k) => { HTRAIT_OF.set(f.n, k); return k; };
  window.LANE = () => { if (window.__lane) return window.__lane; const m = hMid(), h = hTownHalf() - 12; let best = [0, 0, 0];
    for (let y = HPLAN.r0 + 4; y <= HPLAN.r1 + 6; y += 2) { let run = 0; for (let x = Math.round(m - h); x <= m + h; x += 4) { const ok = !hFree(x, y, 5, 0); run = ok ? run + 4 : 0; if (run > best[2]) best = [x - run + 4, y, run]; } }
    return window.__lane = best; };
  window.PUT = (f, x, y) => Object.assign(f, { st: 'idle', t: 0, wait: 1e9, x, px: x, y, py: y, tx: x, ty: y, in: 0, out: 0, rt: null, chat: null, cc: 1e9, seat: null, shop: 0, sat: '', habit: null, afraid: 0, wary: 0, mv: 0, act: '' });
  window.RESET = n => { const S = HS; NOBELL(0); SOULS(1); S.raid = null; Object.assign(S.endg, { moon: 0, moonRaid: 0 }); HEND.horde.length = 0;
    for (const u of HU.list) if (u.team !== 0 && !u.dead && !u.gone) u.gone = true; HDEF.hand = 0; HDEF.foeT = -9999; for (let i = 1; i < 10; i++) delete HU.truce[i];
    S.queue = []; S.fire = 3; S.fuel = 1; S.hungry = 0; Object.assign(S.stock, { wood: 250, stone: 250, food: 400, iron: 90, ember: 20 });
    if (S.folk.length > n) S.folk.length = n; while (S.folk.length < n) hFolkCome();
    S.hearts = hHeartsBlank().hearts; S.hearts.newD = S.day; S.hearts.dawn = S.day; HHEART.gone.length = 0; BALANCE_CONFIG.hearts.dice = 0; S.nextRaid = 1e12; S.come = 1e12; S.life.next = 1e9;
    HTRAIT_OF.clear(); const [x0, y0] = LANE();
    S.folk.forEach((f, i) => { if (f.chore) hChoreEnd(f); if (f.post) hPostFree(f); f.free = 1; f.home = undefined;
      Object.assign(f, { mor: 60, hurt: 0, hurtBy: null, heal: 0, evil: 0, evD: 0, ev: null, loot: null, hgo: 0, riot: 0, reel: 0, day0: 1, hitT: 0, hitF: 0, grief: null, talkD: 0, shel: 0, shk: null, carry: null, n8: 0, fetch: 0, tool: null, ws: null, wave: 0, wv: 1e9, cheer: 0, job: null });
      PUT(f, x0 + 4 + i * 7, y0); });
    hAssign(); hDirty(); NOON(); go(x0 + 150, y0 + 40); for (let i = 0; i < 20; i++) tick(); NOON();
    return [S.folk.length, x0, y0, S.folk.filter(f => f.job || f.post).length]; };
  window.FOE = (x, y) => { const u = hRaider('brute', x, y, 3, 0, 2, 1, { name: 'Grim' }); u.brain = null; u.x = u.px = x; u.y = u.py = y; u.maxhp = u.hp = 1e6; u.cd = 0; u.safeT = HU.t + 1e9; hGridBuild(); return u; };
  window.RND = (v, fn) => { const r0 = Math.random; let i = 0; Math.random = () => Array.isArray(v) ? v[Math.min(i++, v.length - 1)] : v; try { return fn(); } finally { Math.random = r0; } };
  return 1; })()""")
L = t.js("RESET(6)")
print('    the lane:', t.js("LANE()"), ' the roll:', L, flush=True)
LN = t.js("LANE()")
x0, y0 = LN[0], LN[1]
AT = '(' + json.dumps([x0, y0]) + ')'   # (what each scene is called with: where the lane begins)
t.check('a clear stretch of the street to try it on (300 px wanted)', LN[2] >= 300 and L[3] == 0, [LN, L])


# ---------------------------------------------------------------- sense
if 'sense' in want:
    t.js("RESET(6)")
    # (one of them stands 40 px from an enemy who has just come: they run, and are counted as keeping clear)
    a = t.js("""(([x0, y0]) => { NOBELL(1); const f = window.F1 = HS.folk[0]; PUT(f, x0 + 190, y0); const u = window.U1 = FOE(x0 + 150, y0); const tr = []; let n = 0, now = '';
      while (n < 400) { tick(); n++; tr.push([Math.round(f.x - x0), f.act, f.afraid | 0]); if (n === 20) now = hFolkDoing(f)[1]; if (!f.afraid && n > 20) break; }
      return { n, tr: tr.filter((q, i) => i % 12 === 0 || i === tr.length - 1), d: Math.hypot(f.x - u.x, f.y - u.y), bell: HDEF.on, ran: tr.filter(q => q[1] === 'flee').length, now, others: HS.folk.filter(q => q !== f && (q.afraid || q.wary)).length }; })""" + AT)
    print('    running:', json.dumps(a), flush=True)
    t.check('an enemy 40 px from one of them: they run from it (at a run, and said to be keeping clear of danger) until it is %d px behind them' % FL['clear'],
            FL['clear'] <= a['d'] < FL['clear'] + 6 and a['ran'] > 30 and a['now'] == 'keeping clear of danger' and not a['bell'] and a['n'] < 200, a)
    b = t.js("""(() => { const f = F1, u = U1, acts = []; for (let i = 0; i < 60; i++) { tick(); acts.push(f.act); } const at = [f.x, f.y]; for (let i = 0; i < 30; i++) tick();
      return { acts: [...new Set(acts.slice(6))], wary: f.wary | 0, moved: Math.hypot(f.x - at[0], f.y - at[1]), face: f.face, now: hFolkDoing(f)[1], d: Math.hypot(f.x - u.x, f.y - u.y) }; })()""")
    t.check('it stands where they were bound: they wait where they are, turned to it', b['acts'] == ['wary'] and b['wary'] == 1 and b['moved'] < .5 and b['face'] == -1 and b['now'] == 'waiting for it to be gone', b)
    c = t.js("""(([x0, y0]) => { const f = F1; U1.gone = true; let n = 0; while (n < 600 && Math.hypot(f.x - (x0 + 190), f.y - y0) > 2) { tick(); n++; } return { n, afraid: f.afraid | 0, wary: f.wary | 0, act: f.act }; })""" + AT)
    t.check('it is gone: they walk back to where they were', 60 < c['n'] < 400 and not c['afraid'] and not c['wary'], c)
    # (walking toward a place an enemy stands by: they stop short of it)
    d = t.js("""(([x0, y0]) => { const f = F1; PUT(f, x0 + 290, y0); const u = window.U1 = FOE(x0 + 110, y0); hGo(f, x0 + 120, y0); let n = 0, afraid = 0; while (n < 600 && !f.wary) { tick(); n++; if (f.afraid) afraid++; } const at = Math.hypot(f.x - u.x, f.y - u.y); for (let i = 0; i < 40; i++) { tick(); if (f.afraid) afraid++; }
      return { n, at, later: Math.hypot(f.x - u.x, f.y - u.y), act: f.act, face: f.face, afraid }; })""" + AT)
    t.check('bound for a place an enemy stands by, they stop %d px short of it and wait (and were never running)' % FL['far'], FL['far'] - 6 < d['at'] <= FL['far'] and abs(d['later'] - d['at']) < .5 and d['act'] == 'wary' and d['face'] == -1 and d['afraid'] == 0, d)
    e = t.js("""(([x0, y0]) => { const f = F1; PUT(f, x0 + 200, y0); hGo(f, x0 + 290, y0); let n = 0, w = 0, a = 0; while (n < 600 && Math.hypot(f.x - (x0 + 290), f.y - y0) > 2) { tick(); n++; if (f.wary) w++; if (f.afraid) a++; } return { n, w, a }; })""" + AT)
    t.check('walking away from one that is 90 px off, they walk on', e['w'] == 0 and e['a'] == 0 and e['n'] < 500, e)
    g = t.js("""(([x0, y0]) => { const f = F1, u = U1, out = {}, at = () => [f.afraid | 0, Math.round(Math.hypot(f.x - (x0 + 150), f.y - y0))], tryit = () => { PUT(f, x0 + 150, y0); for (let i = 0; i < 12; i++) tick(); return at(); };
      u.calm = 1; out.calm = tryit(); u.calm = 0; HU.truce[3] = 1; out.truce = tryit(); delete HU.truce[3];
      PUT(f, x0 + 150, y0); f.in = 1; for (let i = 0; i < 12; i++) tick(); out.indoors = at(); f.in = 0;
      SOULS(0); out.off = tryit(); SOULS(1); out.on = tryit(); return out; })""" + AT)
    t.check('not from a calm one, not from one there is a truce with, not indoors, not with the souls off; from that same one otherwise',
            g['calm'] == [0, 0] and g['truce'] == [0, 0] and g['indoors'] == [0, 0] and g['off'] == [0, 0] and g['on'][0] == 1 and g['on'][1] > 3, g)
    # (nowhere to run: hFree answers that no step can be taken)
    h = t.js("""(([x0, y0]) => { const f = F1; PUT(f, x0 + 150, y0); const f0 = hFree; hFree = function (x, y, r, team) { return team === 0 && r === 3 ? 1 : f0.apply(this, arguments); }; const acts = []; try { for (let i = 0; i < 20; i++) { tick(); acts.push(f.act); } } finally { hFree = f0; }
      const r = { acts: [...new Set(acts.slice(6))], moved: Math.hypot(f.x - (x0 + 150), f.y - y0), afraid: f.afraid | 0 }; U1.gone = true; NOBELL(0); return r; })""" + AT)
    t.check('with nowhere to run they crouch where they are', h['acts'] == ['cower'] and h['moved'] < .5 and h['afraid'] == 1, h)


# ---------------------------------------------------------------- step
if 'step' in want:
    t.js("RESET(6)")
    s = t.js("""(([x0, y0]) => { const f = HS.folk[0], out = {}, W = BALANCE_CONFIG.souls.gait, seen = n => { const acts = []; for (let i = 0; i < n; i++) { tick(); if (i > 2) acts.push(f.act); } return [...new Set(acts)]; };
      const walk = m => { PUT(f, x0 + 150, y0); f.mor = m; hGo(f, x0 + 230, y0); return seen(40); }, stand = m => { PUT(f, x0 + 150, y0); f.mor = m; return seen(20); };
      out.low = walk(W.low - 1); out.mid = walk(W.low); out.mid2 = walk(W.high - 1); out.high = walk(W.high); out.sLow = stand(W.low - 1); out.sMid = stand(W.low); out.sHigh = stand(95);
      PUT(f, x0 + 150, y0); f.mor = 10; f.carry = 'wood'; hGo(f, x0 + 230, y0); out.load = seen(20); f.carry = null;
      PUT(f, x0 + 150, y0); hHurtSet(f, 'work'); f.mor = 10; hGo(f, x0 + 230, y0); out.hurt = seen(20); hHealed(f);
      SOULS(0); out.off = [walk(10), stand(10), walk(95)]; SOULS(1); return out; })""" + AT)
    t.check('below %d they trudge, from %d they step out, between the two they walk as anyone' % (GA['low'], GA['high']), s['low'] == ['trudge'] and s['mid'] == [''] and s['mid2'] == [''] and s['high'] == ['spring'], s)
    t.check('standing idle, the low have their arms folded; the others stand as anyone', s['sLow'] == ['sulk'] and s['sMid'] == [''] and s['sHigh'] == [''], s)
    t.check('a load in their arms is carried as ever, and someone hurt limps, however low', s['load'] == [''] and s['hurt'] == ['limp'], s)
    t.check('with the souls off nobody walks or stands by their heart', s['off'] == [[''], [''], ['']], s)


# ---------------------------------------------------------------- friend
if 'friend' in want:
    t.js("RESET(8)")
    fr = t.js("""(() => { const F = HS.folk, out = { names: F.map(f => f.n), of: F.map(f => { const g = hFriendOf(f); return g ? g.n : null; }) };
      out.want = F.map(f => { let b = null, bs = Infinity; for (const o of F) if (o !== f) { const s = hSoulPair(f, o); if (s < bs) { bs = s; b = o; } } return b.n; });
      out.again = F.map(f => hFriendOf(f).n); let lo = null, ls = Infinity; for (const a of F) for (const b of F) if (a !== b && hSoulPair(a, b) < ls) { ls = hSoulPair(a, b); lo = [a, b]; }
      out.mutual = [hFriendOf(lo[0]) === lo[1], hFriendOf(lo[1]) === lo[0]]; out.sym = F.every(a => F.every(b => a === b || hSoulPair(a, b) === hSoulPair(b, a))); return out; })()""")
    print('    who likes whom best:', dict(zip(fr['names'], fr['of'])), flush=True)
    t.check('each of them likes one of the others best, the same one every time it is asked', fr['of'] == fr['want'] == fr['again'] and all(a != b for a, b in zip(fr['names'], fr['of'])) and len(set(fr['names'])) == 8, fr)
    t.check('it goes by the two names together, so the pair that is closest like each other best', fr['mutual'] == [True, True] and fr['sym'], fr)
    st = t.js("""(([x0, y0]) => { const F = HS.folk, f = window.F1 = F[0], g = window.G1 = hFriendOf(f), out = {}, far = [x0 + 140, y0 + 2], off = () => [f.tx - far[0], f.ty - far[1]];
      PUT(f, x0 + 120, y0); PUT(g, x0 + 250, y0);
      hGo(f, far[0], far[1]); RND(0, () => hSoulStroll(f)); out.to = [f.tx - g.x, f.ty - g.y, f.habit];
      PUT(f, x0 + 290, y0); hGo(f, far[0], far[1]); RND(0, () => hSoulStroll(f)); out.east = [f.tx - g.x, f.ty - g.y];
      PUT(f, x0 + 120, y0); hGo(f, far[0], far[1]); RND(.99, () => hSoulStroll(f)); out.not = [off(), f.habit];
      PUT(f, x0 + 240, y0); hGo(f, far[0], far[1]); RND([0, .99], () => hSoulStroll(f)); out.near = off();
      PUT(f, x0 + 120, y0); g.job = 'x'; hGo(f, far[0], far[1]); RND([0, .99], () => hSoulStroll(f)); out.busy = off(); g.job = null;
      PUT(f, x0 + 120, y0); hGo(f, far[0], far[1]); RND(0, () => hSoulStroll(f)); let n = 0; while (n < 900 && Math.hypot(f.x - f.tx, f.y - f.ty) > 2) { tick(); n++; } out.walked = [n, Math.round(Math.abs(f.x - g.x)), Math.round(Math.abs(f.y - g.y))]; return out; })""" + AT)
    t.check('an idle stroll, when the dice say so, is to a step beside the one they like best, on the side they come from', st['to'] == [-13, 0, None] and st['east'] == [13, 0] and 11 <= st['walked'][1] <= 15 and st['walked'][2] <= 1 and st['walked'][0] < 600, st)
    t.check('not when the dice say otherwise, nor to one already beside them, nor to one who is at work', st['not'] == [[0, 0], None] and st['near'] == [0, 0] and st['busy'] == [0, 0], st)
    tk = t.js("""(() => { const f = F1, g = G1, S = HS, out = {}, o = S.folk.find(q => q !== f && q !== g && hFriendOf(q) !== f && hFriendOf(f) !== q), fresh = () => { for (const q of S.folk) { q.mor = 60; q.talkD = 0; } };
      MIND(f, 'steady'); MIND(g, 'steady'); MIND(o, 'steady'); fresh();
      hSoulTalk(f, g); out.friend = [f.mor - 60, g.mor - 60, hFriendOf(g) === f ? 1 : 0]; hSoulTalk(f, g); out.again = [f.mor - 60, g.mor - 60]; S.day++; hSoulTalk(f, g); out.next = [f.mor - 60, g.mor - 60]; S.day--;
      fresh(); hSoulTalk(f, o); out.plain = [f.mor - 60, o.mor - 60];
      fresh(); MIND(o, 'cheerful'); hSoulTalk(f, o); out.cheer = [f.mor - 60, o.mor - 60];
      fresh(); MIND(o, 'grumbling'); hSoulTalk(f, o); out.grum = [f.mor - 60, o.mor - 60];
      fresh(); MIND(g, 'cheerful'); hSoulTalk(f, g); out.both = f.mor - 60; MIND(g, 'steady'); MIND(o, 'steady'); fresh(); return out; })()""")
    gf = tk['friend'][2]
    t.check('a talk with the one they like best gives %d, once a day' % FR['talk'], tk['friend'] == [FR['talk'], gf * FR['talk'], gf] and tk['again'] == tk['friend'][:2] and tk['next'] == [2 * FR['talk'], 2 * gf * FR['talk']], tk)
    t.check('a talk with anyone else gives nothing; with someone cheerful %d, with a grumbler %d; and both count together' % (K['talk']['cheerful'], K['talk']['grumbling']),
            tk['plain'] == [0, 0] and tk['cheer'] == [K['talk']['cheerful'], 0] and tk['grum'] == [K['talk']['grumbling'], 0] and tk['both'] == FR['talk'] + K['talk']['cheerful'], tk)
    # (two of them side by side fall to talking, as the game has it: 5-folk.js hFolkChat, asked at a tick it looks on)
    ch = t.js("""(([x0, y0]) => { const f = F1, g = G1, S = HS, t0 = TOWN.t, fresh = () => { for (const q of S.folk) { q.mor = 60; q.talkD = 0; } f.chat = g.chat = null; f.cc = g.cc = 0; }, talk = () => { TOWN.t = t0 + (50 - (t0 + f.seed) % 50) % 50; try { RND(0, () => hFolkChat(f, S)); } finally { TOWN.t = t0; } };
      PUT(f, x0 + 150, y0); PUT(g, x0 + 163, y0); fresh(); talk(); const out = { chat: [f.chat === g, g.chat === f], mor: [f.mor - 60, g.mor - 60] };
      SOULS(0); fresh(); talk(); out.off = [f.chat === g, f.mor - 60, g.mor - 60]; SOULS(1); fresh(); f.cc = g.cc = 1e9; return out; })""" + AT)
    t.check('two who fall to talking in the street take it from the talk; with the souls off they talk and take nothing', ch['chat'] == [True, True] and ch['mor'] == [FR['talk'], gf * FR['talk']] and ch['off'] == [True, 0, 0], ch)
    lo = t.js("""(([x0, y0]) => { const S = HS, f = F1, g = G1, M = BALANCE_CONFIG.hearts.mor; for (const q of S.folk) { q.mor = 60; q.grief = null; } PUT(g, x0 + 200, y0); const likers = S.folk.filter(q => q !== g && hFriendOf(q) === g).map(q => q.n), all = S.folk.filter(q => q !== g);
      hFolkDie(g, g.n + ' has died.'); return { likers, n: S.folk.length, mor: all.map(q => [q.n, Math.round((q.mor - 60) * 100) / 100]), grief: all.filter(q => q.grief).map(q => [q.n, q.grief.n, Math.round(q.grief.x - (x0 + 200)), Math.round(q.grief.y - y0), +(q.grief.t - hHeartNow()).toFixed(2)]), death: M.death, gone: g.n, f: f.n, newf: hFriendOf(f) ? hFriendOf(f).n : null }; })""" + AT)
    print('    one of them dies:', json.dumps(lo), flush=True)
    t.check('one of them dies: everyone feels it, and whoever liked them best %d more' % FR['lost'],
            lo['f'] in lo['likers'] and lo['n'] == 7 and all(m == -lo['death'] - (FR['lost'] if n in lo['likers'] else 0) for n, m in lo['mor']), lo)
    t.check('those who liked them best grieve for a day, by the place it happened, in the street; and like another best now',
            sorted(q[0] for q in lo['grief']) == sorted(lo['likers']) and all(q[1] == lo['gone'] and abs(q[2]) <= 6 and -3 <= q[3] <= 4 and abs(q[4] - FR['grieve']) < .01 for q in lo['grief']) and lo['newf'] not in (None, lo['gone'], lo['f']), lo)
    mo = t.js("""(([x0, y0]) => { const f = F1, out = {}; PUT(f, x0 + 150, y0); hGo(f, x0 + 120, y0); RND(0, () => hSoulStroll(f)); out.to = [f.tx === f.grief.x, f.ty === f.grief.y, f.habit && f.habit.k, f.habit && f.habit.t];
      let n = 0, m = 0, first = -1; while (n < 1500 && f.habit) { tick(); n++; if (f.act === 'mourn') { m++; if (first < 0) first = n; } } out.stood = [n, m, first, Math.round(Math.hypot(f.x - f.grief.x, f.y - f.grief.y))];
      HS.day += 2; hGo(f, x0 + 120, y0); RND(.99, () => hSoulStroll(f)); out.after = [f.grief, f.tx - (x0 + 120)]; HS.day -= 2; return out; })""" + AT)
    t.check('with a moment to spare they go there, and stand a while with their head bowed (%d ticks at the least)' % FR['stand'][0], mo['to'] == [True, True, 'mourn', FR['stand'][0]] and mo['stood'][1] == FR['stand'][0] and mo['stood'][2] > 20 and mo['stood'][3] <= 2, mo)
    t.check('a day on it is behind them: a stroll is a stroll again', mo['after'] == [None, 0], mo)


# ---------------------------------------------------------------- habit
if 'habit' in want:
    t.js("RESET(6)")
    HAB = t.js("HSOUL_HABIT")
    res = t.js("""(([x0, y0]) => { const f = HS.folk[0], out = {}; go(x0 + 150, y0 + 40);
      for (const k in HSOUL_HABIT) { MIND(f, k); PUT(f, x0 + 150, y0); hGo(f, x0 + 180, y0); RND([.99, 0, 0], () => hSoulStroll(f)); const h0 = f.habit ? [f.habit.k, f.habit.t] : null, kinds = new Set(), acts = new Set(); heard.length = 0; HU.fx.length = 0; let n = 0, m = 0, moved = 0;
        while (n < 1200 && f.habit) { const x = f.x; tick(); n++; if (f.act === HSOUL_HABIT[k]) { m++; moved += Math.abs(f.x - x); } else acts.add(f.act); for (const q of HU.fx) kinds.add(q.k); }
        tick(); tick(); out[k] = { h0, n, m, moved, acts: [...acts], fx: [...kinds].filter(q => q === 'note' || q === 'fleck'), snd: heard.filter(q => q === 'whistle').length, next: [f.t, f.wait < 2000] }; }
      return out; })""" + AT)
    for k in HAB:
        print('    %-10s' % k, json.dumps(res[k]), flush=True)
    t.check('eight turns of mind, and something each does with an idle moment', len(HAB) == 8 and len(set(HAB.values())) == 8 and sorted(HAB) == sorted(t.js("Object.keys(BALANCE_CONFIG.village.traits)")), HAB)
    t.check('at the end of a stroll, when the dice say so, each is at theirs for its time (%d ticks at the least), standing where the stroll ended' % HA['t'][0],
            all(res[k]['h0'] == [HAB[k], HA['t'][0]] and res[k]['m'] == HA['t'][0] and res[k]['moved'] == 0 and res[k]['acts'] == [''] and 40 < res[k]['n'] - res[k]['m'] < 200 for k in HAB), res)
    t.check('and then strolls on', all(res[k]['next'][0] <= 2 and res[k]['next'][1] for k in HAB), res)
    t.check('the cheerful are heard to whistle, and the notes are seen; shavings fall from a whittled stick, and crumbs from a hand', res['cheerful']['snd'] == 2 and res['cheerful']['fx'] == ['note'] and res['steady']['fx'] == ['fleck'] and res['gentle']['fx'] == ['fleck'] and res['hardy']['fx'] == [] and res['hardy']['snd'] == 0, res)
    dr = t.js("""(([x0, y0]) => { const f = HS.folk[0]; MIND(f, 'hardy'); PUT(f, x0 + 150, y0); hGo(f, x0 + 150, y0); RND([.99, 0, 0], () => hSoulStroll(f)); for (let i = 0; i < 20; i++) tick(); const a = [f.act, !!f.habit]; hGo(f, x0 + 220, y0); tick(); tick(); const b = [f.act, !!f.habit];
      PUT(f, x0 + 150, y0); hGo(f, x0 + 150, y0); RND([.99, .99], () => hSoulStroll(f)); for (let i = 0; i < 20; i++) tick(); return { a, b, none: [f.act, !!f.habit] }; })""" + AT)
    t.check('called elsewhere they leave it at once; and when the dice say no, there is none', dr['a'] == ['stretch', True] and dr['b'] == ['', False] and dr['none'] == ['', False], dr)


# ---------------------------------------------------------------- mind
if 'mind' in want:
    t.js("RESET(8)")
    o = t.js("OPEN()")
    m = t.js("""(([ox, oy]) => { const S = HS, F = S.folk, f = F[0], g = F[1], H = BALANCE_CONFIG.hearts, B = BALANCE_CONFIG.souls, out = {}, dice = fn => { const d0 = H.dice; H.dice = 1; try { return fn(); } finally { H.dice = d0; } }, well = q => { q.hurt = 0; q.hurtBy = null; q.heal = 0; q.hitF = 0; q.act = ''; };
      MIND(f, 'hardy'); MIND(g, 'gentle'); out.k = [hSoulK(f, 'hardy'), hSoulK(f, 'nimble'), hSoulK(g, 'hardy')]; SOULS(0); out.kOff = hSoulK(f, 'hardy'); SOULS(1);
      const rough = (G.dn < .5 ? 1 : 0) + (HWX.amt > .3 && (HWX.k === 'storm' || HWX.k === 'gale' || HWX.k === 'hail') ? 1 : 0) + (S.hungry > 6 ? 1 : 0), p = H.hurt.work.build * Math.pow(H.hurt.rough, rough) * H.hurt.every / H.hurt.day;
      const work = (who, v) => { for (const q of F) well(q); who.act = 'build'; dice(() => RND(v, () => hHurtAtWork())); const r = hHurt(who); well(who); return r; };
      out.rough = rough; out.hardy = [work(f, p * .75), work(f, p * .25), work(g, p * .75), work(g, p * 1.1)];
      const u = FOE(ox, oy), blow = (who, v) => { well(who); RND(v, () => hFoeBlow(who, u)); const r = hHurt(who); well(who); return r; };
      MIND(f, 'nimble'); out.nimble = [blow(f, .6), blow(f, .4), blow(g, .6), blow(g, .99)]; u.gone = true; hGridBuild();
      const c = HU.cmd, c0 = [c.x, c.y], E = H.evil.seen, g0 = [g.x, g.y]; c.x = c.px = ox - 900; c.y = c.py = oy; g.in = 0; g.out = 0; g.act = ''; g.y = oy;
      const see = (k, d) => { MIND(g, k); g.x = ox + d; return hEvilSeenAt(ox, oy, f); };
      out.sharp = [see('sharp', E.folk * B.sharp - 4), see('sharp', E.folk * B.sharp + 4), see('gentle', E.folk * B.sharp - 4), see('gentle', E.folk - 4), see('gentle', E.folk + 4)]; [g.x, g.y] = g0; c.x = c.px = c0[0]; c.y = c.py = c0[1];
      const V = H.leave, leave = (k, frac) => { const q = S.folk[0]; MIND(q, k); q.day0 = S.day; const pq = V.p * V.mood[hMoodOf(q)], n0 = S.folk.length; dice(() => RND([0, pq * frac, .999], () => hLeaveAsk())); return S.folk.length < n0 && S.folk[0] !== q; };
      out.steady = [leave('steady', .75), leave('gentle', 1.1), leave('gentle', .75), leave('steady', .25)]; out.left = S.folk.length; return out; })""" + '(' + json.dumps(o) + ')')
    print('    the turns of mind:', json.dumps(m), flush=True)
    t.check('a turn of mind tells only for the one who has it, and not with the souls off', m['k'] == [K['hardy'], 1, 1] and m['kOff'] == 1, m)
    t.check('the hardy are hurt at their work half as often (the dice that hurt anyone else leave them whole)', m['hardy'] == [False, True, True, False] and m['rough'] == 0, m)
    t.check('the nimble slip half the blows an enemy strikes at them', m['nimble'] == [False, True, True, True], m)
    t.check('the sharp see harm done from half as far again', m['sharp'] == [True, False, False, True, False], m)
    t.check('the steady take to the road half as readily', m['steady'] == [False, False, True, True] and m['left'] == 6, m)


# ---------------------------------------------------------------- word
if 'word' in want:
    t.js("RESET(6)")
    w = t.js("""(() => { const S = HS, f = S.folk[0], g = hFriendOf(f), W = BALANCE_CONFIG.souls.gait, out = {}, d3 = Math.floor(worldDays() * 3), base = Math.ceil(d3 / 3) + 2, s0 = f.seed, b0 = hBeds, old = Object.values(HTALK).flat();
      const ask = (k, j) => { f.seed = 3 * (base + j) + k - d3; TOLD.length = 0; hFolkTalk(f); const said = TOLD.length === 1 ? TOLD[0] : '?' + TOLD.length; return said.startsWith(f.n + ': ') ? said.slice(f.n.length + 2) : '!' + said; };
      const of = (L, j, n) => L[(base + j) % L.length].replace('{n}', n || ''), fair = () => { hBeds = () => 99; S.hungry = 0; S.hearts.newD = S.day; S.hearts.rev = 0; f.grief = null; for (const q of S.folk) { q.mor = 60; q.hurt = 0; q.hurtBy = null; } };
      try { MIND(f, 'sharp'); fair();
        out.old = [0, 1, 2].map(j => old.includes(ask(0, j)));
        hHurtSet(f, 'work'); f.mor = 60; out.hurt = [ask(1, 0), of(HSOUL_SAY.hurt, 0), ask(1, 1), of(HSOUL_SAY.hurt, 1)]; fair();
        S.hearts.rev = r2(hHeartNow() + 1); out.risen = [hRevolt(), ask(1, 0), of(HSOUL_SAY.risen, 0)]; fair();
        f.grief = { t: hHeartNow() + 1, n: 'Maud', x: f.x, y: f.y }; out.grief = [ask(1, 0), of(HSOUL_SAY.grief, 0, 'Maud'), ask(1, 1), of(HSOUL_SAY.grief, 1, 'Maud')]; fair();
        S.hungry = 7; out.hungry = ask(1, 0); fair();
        hHurtSet(g, 'work'); f.mor = 60; out.mend = [ask(1, 0), g.n]; fair();
        hBeds = () => 0; out.beds = ask(1, 0); fair();
        S.hearts.newD = S.day - BALANCE_CONFIG.hearts.mor.stale[0]; out.stale = ask(1, 0); fair();
        for (const q of S.folk) q.mor = W.low; f.mor = 60; out.unhappy = ask(1, 0); fair();
        f.mor = W.low - 1; out.low = [ask(1, 0), of(HSOUL_SAY.low, 0), ask(2, 0), ask(2, 1), of(HSOUL_SAY.low, 1)]; f.mor = 60; out.mid = [ask(1, 0), of(HSOUL_SAY.mid, 0)]; f.mor = W.high; out.high = [ask(1, 1), of(HSOUL_SAY.high, 1)]; fair();
        const odd = (base & 1) ? 0 : 1, even = 1 - odd; out.friend = [ask(2, odd), of(HSOUL_SAY.friend, odd, g.n), g.n]; out.mind = [ask(2, even), of(HSOUL_SAY.sharp, even)]; MIND(f, 'gentle'); out.mind2 = [ask(2, even), of(HSOUL_SAY.gentle, even)];
        SOULS(0); out.off = [1, 2].map(k => old.includes(ask(k, 0))); SOULS(1);
        out.lists = Object.keys(HSOUL_SAY).sort(); out.short = Object.values(HSOUL_SAY).flat().every(q => q.length < 60); out.traits = Object.keys(BALANCE_CONFIG.village.traits).every(k => (HSOUL_SAY[k] || []).length >= 2);
      } finally { hBeds = b0; f.seed = s0; fair(); hBeds = b0; }
      return out; })()""")
    print('    their word:', json.dumps(w), flush=True)
    t.check('a third of the time they say what they always said', w['old'] == [True, True, True], w)
    t.check('hurt, they say so; in a town that has risen they say that; grieving, they name the one who is gone', w['hurt'][0] == w['hurt'][1] and w['hurt'][2] == w['hurt'][3] and w['hurt'][0] != w['hurt'][2] and w['risen'][0] and w['risen'][1] == w['risen'][2] and w['grief'][0] == w['grief'][1] and w['grief'][2] == w['grief'][3] and 'Maud' in w['grief'][0] and 'Maud' in w['grief'][2], w)
    t.check('else what the town is short of: food; someone to mend the hurt; a bed; anything new; a reason to be glad',
            w['hungry'] == 'The store is empty, warden. We are hungry.' and w['mend'][0] == w['mend'][1] + ' is hurt, and there is nobody here to mend them. A healer would.' and w['beds'].startswith('Every bed is taken.') and w['stale'].startswith('Nothing new has gone up in days.') and w['unhappy'].startswith('People are not happy, warden.'), w)
    t.check('and with nothing short, how they are in themselves: low, well enough, glad', w['low'][0] == w['low'][1] and w['low'][2] == w['low'][1] and w['low'][3] == w['low'][4] and w['mid'][0] == w['mid'][1] and w['high'][0] == w['high'][1] and len({w['low'][0], w['mid'][0], w['high'][0]}) == 3, w)
    t.check('the other third: a word of the one they like best, or one in the manner of their turn of mind', w['friend'][0] == w['friend'][1] and w['friend'][2] in w['friend'][0] and w['mind'][0] == w['mind'][1] and w['mind2'][0] == w['mind2'][1] and w['mind'][0] != w['mind2'][0], w)
    t.check('with the souls off, the old word every time; every turn of mind has words of its own, and all of them are short', w['off'] == [True, True] and w['traits'] and w['short'], w)


# ---------------------------------------------------------------- look
if 'look' in want:
    t.js("RESET(8)")
    px = t.js("""(([x0, y0]) => STILL(shot => { const f = HS.folk[0], out = {}; PUT(f, x0 + 150, y0); go(x0 + 150, y0 + 34); f.face = 1;
      const pic = (act, mv) => { f.act = act; f.mv = mv; f.ph = 1.1; return shot(); }, base = pic('', 0), walk = pic('', 1);
      for (const a of ['sulk', 'mourn', 'stretch', 'whittle', 'toss', 'whistle', 'gaze', 'crumbs', 'wary']) out[a] = BOX(base, pic(a, 0), f.x, f.y); for (const a of ['trudge', 'spring']) out[a] = BOX(walk, pic(a, 1), f.x, f.y);
      out.same = BOX(base, pic('', 0), f.x, f.y); out.walk = BOX(base, walk, f.x, f.y); f.act = ''; f.mv = 0; return out; }))""" + AT)
    print('    how far each picture is from someone standing (or walking):', json.dumps(px), flush=True)
    t.check('each is drawn as itself: not as someone standing, nor (the two ways of walking) as someone walking', px['same'] == 0 and all(px[a] > 600 for a in px if a not in ('same', 'walk')), px)
    t.js("""(([x0, y0]) => { const F = HS.folk, Q = Object.keys(HSOUL_HABIT); go(x0 + 180, y0 + 36); F.forEach((f, i) => { MIND(f, Q[i % Q.length]); PUT(f, x0 + 100 + i * 23, y0); f.face = 1; f.habit = { k: HSOUL_HABIT[Q[i % Q.length]], t: 5000, x: f.x, y: f.y, on: 0 }; }); return 1; })""" + AT)
    t.step(97); t.shot('souls_habits.png')
    t.js("""(([x0, y0]) => { const F = HS.folk; for (const f of F) { f.habit = null; PUT(f, x0 + 20, y0); } [20, 60, 95].forEach((m, i) => { const f = F[i]; PUT(f, x0 + 130 + i * 6, y0 - 8 + i * 9); f.mor = m; hGo(f, x0 + 290, y0 - 8 + i * 9); }); F[3].mor = 10; PUT(F[3], x0 + 215, y0 + 16); return 1; })""" + AT)
    t.step(70); t.shot('souls_gaits.png')
    t.js("""(([x0, y0]) => { const F = HS.folk; NOBELL(1); F.forEach((f, i) => { f.mor = 60; PUT(f, x0 + 150 + i * 13, y0 - 6 + (i % 3) * 6); }); window.U1 = FOE(x0 + 120, y0); PUT(F[7], x0 + 290, y0); hGo(F[7], x0 + 130, y0); return 1; })""" + AT)
    t.step(30); t.shot('souls_flee.png')
    t.js("U1.gone = true; NOBELL(0); 0")


# ---------------------------------------------------------------- live
if 'live' in want:
    t.js("RESET(8)")
    lv = t.js("""(() => { const S = HS, seen = {}, s0 = hSoulStroll; let calls = 0, hab = 0, fr = 0; hSoulStroll = function (f) { const tx = f.tx, ty = f.ty, r = s0.apply(this, arguments); calls++; if (f.habit) hab++; else if (f.tx !== tx || f.ty !== ty) fr++; return r; };
      for (const f of S.folk) { f.wait = 20 + (f.seed % 60); f.t = 0; f.cc = 0; }
      try { for (let i = 0; i < 4000; i++) { tick(); if (i % 500 === 499) NOON(); for (const f of S.folk) if (f.act) seen[f.act] = (seen[f.act] || 0) + 1; } } finally { hSoulStroll = s0; }
      return { calls, hab, fr, seen, minds: S.folk.map(f => hTraitOf(f)) }; })()""")
    print('    a town left to itself, 4000 ticks:', json.dumps(lv), flush=True)
    habits = [a for a in lv['seen'] if a in ('sweep', 'stretch', 'whittle', 'toss', 'whistle', 'gaze', 'crumbs', 'sulk')]
    t.check('left to themselves they stroll, some strolls end in a habit, and some are to a friend', lv['calls'] > 20 and lv['hab'] > 3 and lv['fr'] >= 1 and len(habits) >= 2, [lv, habits])
    t.step(3); t.shot('souls_live.png')


# ---------------------------------------------------------------- off
if 'off' in want:
    t.js("RESET(8)")
    of = t.js("""(() => { SOULS(0); NOBELL(1); const S = HS, seen = {}, [x0, y0] = LANE(), u = FOE(x0 + 30, y0); let n = 0; for (const f of S.folk) { f.wait = 20 + (f.seed % 60); f.t = 0; f.cc = 0; f.mor = 10; }
      for (let i = 0; i < 1500; i++) { tick(); for (const f of S.folk) { if (f.act) seen[f.act] = (seen[f.act] || 0) + 1; if (f.afraid || f.wary || f.habit) n++; } } u.gone = true; NOBELL(0); SOULS(1); return { seen, n }; })()""")
    print('    with the souls off, 1500 ticks:', json.dumps(of), flush=True)
    t.check('with the souls off: nobody runs from an enemy in the street, nobody has a habit, nobody walks by their heart',
            of['n'] == 0 and not any(a in of['seen'] for a in ('wary', 'trudge', 'spring', 'sulk', 'mourn', 'stretch', 'whittle', 'toss', 'whistle', 'gaze', 'crumbs')), of)

t.done()
