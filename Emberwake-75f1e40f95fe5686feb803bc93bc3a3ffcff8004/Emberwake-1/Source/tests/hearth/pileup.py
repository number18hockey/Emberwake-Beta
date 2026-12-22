# Banners and panels that don't pile up (brief 8.14). What is told over the world goes through one queue: the banner
# (game/05-physics/1-bodies.js: one at a time and three waiting; in the Hearth one that waited its turn longer than
# msg.bannerStale is let go, unless it is marked keep), who has the screen (16-hearth/68-messages.js hMsgStage: a
# question, then a banner, then a card, then a toast), the raid's card in place of a banner of the same words
# (7-raids.js hRaidEnd), and the news, which starts below whatever stands over it (8-panels.js hFeedDraw).
# Every frame here is the real loop's: the game ticks only when hearthSpeed() lets it (a question holds the day), then
# the picture is drawn; what each frame drew over the world is kept with the box it stood in.
#   A. a raid broken at the gate, the town a step greater than it was (a tier-up) and the beaten warden's rider owed, in
#      the same second: told one at a time, in turn, each alone long enough to read, and nothing drawn over anything
#      else; the rider's question is answered by its own button once it has stood a while
#   B. a question asked while a banner stands (the warden presses E by refugees in the street): the banner steps aside,
#      the question is drawn alone, and the banner comes back after it, from its start
#   C. a building in hand (taken from BUILD) while three banners come: the first waits for it, the second, waiting more
#      than msg.bannerStale, is let go when its turn comes, and the third (marked keep) is shown; the news written
#      meanwhile stands below the plate of its buttons (TURN: 35-ledger.js hPlaceBtns)
#   D. a banner up and news written beside it, and a second banner behind it: the news stands below the banner, and the
#      second, which waited less than msg.bannerStale, is shown in its turn
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(HERE), 'helpers'))
from hearth import Town

# what is told over the world in each frame, with the box it stood in: [kind, name, left, top, right, bottom, how
# solid, order drawn]. The kinds: banner, card, ask (a question), toast, place (the plate of a building in hand), feed
# (a line of news). PFR(n, each, stop): n frames of the real loop (each: run before every frame, for what happens as
# time goes; stop: asked after every frame, with what has been seen so far)
PILE = """(() => { if (window.PILE) return 1; const P = window.PILE = { f: null, ctx: null, plate: null, cur: null, len: 0 };
  const put = (kind, name, l, t, r, b, a) => { if (P.f && r > l && b > t) P.f.push([kind, String(name).slice(0, 48), Math.round(l), Math.round(t), Math.round(r), Math.round(b), a === undefined ? 1 : Math.round(a * 100) / 100, P.f.length]); };
  const wrap = (fn, kind, after) => { const real = window[fn]; window[fn] = function () { const was = P.ctx; P.ctx = kind; P.plate = null; let r; try { r = real.apply(this, arguments); } finally { P.ctx = was; } if (P.f) after(r); return r; }; };
  { const real = window.hPlate; window.hPlate = function (c, x, y, w, h) { if (P.f && P.ctx === 'feed') put('feed', 'news', x, y, x + w, y + h, c.globalAlpha); else if (P.ctx && !P.plate) P.plate = [x, y, x + w, y + h]; return real.apply(this, arguments); }; }
  wrap('hBigWords', 'banner', () => { const B = G.banner, b = B && hBannerBox(VS.uw, VS.uh); if (b) { put('banner', B.text, b[0], b[1], b[2], b[3], b[4]); P.bt = B.t; } });
  wrap('hReportDraw', 'card', r => { if (r && TOWN.report) put('card', TOWN.report.title, r[0], r[1], r[2], r[3], r[4]); });
  wrap('hAskDraw', 'ask', () => { if (P.plate && TOWN.ask) put('ask', TOWN.ask.title, P.plate[0], P.plate[1], P.plate[2], P.plate[3], 1); });
  wrap('hToastDraw', 'toast', r => { if (r && HUI.toasts.length) put('toast', HUI.toasts[0].title, r[0], r[1], r[2], r[3], 1); });
  wrap('hPlaceBtns', 'place', r => { if (r) put('place', 'in hand', r[0], r[1], r[2], r[3], 1); });
  wrap('hFeedDraw', 'feed', () => { });
  window.PFR = (n, each, stop) => { const o = { seq: [], most: 0, both: null, over: [], overN: 0, alone: {}, t0: {}, drawn: {}, pairs: {}, frames: 0 };
    for (let i = 0; i < n; i++) {
      if (each) each(i);
      if (hearthSpeed() > 0) tick();
      P.f = []; P.bt = null; render(1); const F = P.f; P.f = null; o.frames++;
      const told = [...new Set(F.filter(b => b[0] !== 'feed' && b[0] !== 'place' && b[6] > .05).map(b => b[0] + ': ' + b[1]))].sort();
      for (const k of told) { o.drawn[k] = (o.drawn[k] || 0) + 1; if (!(k in o.t0) && k.startsWith('banner: ')) o.t0[k] = P.bt; }
      { const kinds = [...new Set(F.filter(b => b[6] > .05).map(b => b[0]))].sort().join('+'); o.pairs[kinds] = (o.pairs[kinds] || 0) + 1; }
      o.most = Math.max(o.most, told.length); if (told.length > 1 && !o.both) o.both = [i, told];
      // (alone: the longest run of frames each was drawn with nothing else told beside it; a run goes on from one call to the next)
      const one = told.length === 1 ? told[0] : null; if (one && one === P.cur) P.len++; else { P.cur = one; P.len = one ? 1 : 0; } if (one) o.alone[one] = Math.max(o.alone[one] || 0, P.len);
      // (two boxes that cross, both more than a glimmer: words drawn on words. The question stands on the darkened
      // screen, on its own plate, over whatever was drawn before it: only what is drawn over it counts)
      for (let a = 0; a < F.length; a++) for (let b = a + 1; b < F.length; b++) { const A = F[a], B = F[b];
        if (A[0] === 'feed' && B[0] === 'feed') continue; if (A[6] <= .05 || B[6] <= .05) continue;
        if ((A[0] === 'ask' && A[7] > B[7]) || (B[0] === 'ask' && B[7] > A[7])) continue;
        if (A[2] < B[4] && B[2] < A[4] && A[3] < B[5] && B[3] < A[5]) { o.overN++; if (o.over.length < 4) o.over.push([i, A, B]); } }
      const k = told.join(' + ') || '-'; if (o.seq.length && o.seq[o.seq.length - 1][0] === k) o.seq[o.seq.length - 1][1]++; else o.seq.push([k, 1]);
      if (stop && stop(o)) break; }
    o.seq = o.seq.filter(s => s[0] !== '-').map(s => s[0] + ' x' + s[1]); return o; };
  return 1; })()"""
RAID = """(k => { const S = HS; S.raid = null; for (const r of S.rivals) { r.cd = 0; r.truce = 0; r.out = 0; r.owe = null; } for (let i = 3; i < 9; i++) delete HU.truce[i]; const R = hRaidStart(k, 0); if (!R) return null;
  S.rivals[R.ri].beat = 1;   // (beaten once before: this second beating owes their rider, whether it is a crushing one (they pay you) or not (they offer peace))
  for (const g of R.groups) { g.wait = 0; g.x = hGateX(g.side) + g.side * 300; g.y = 184; g.pi = g.pts.length; } return [R.k, R.n0, R.st, S.rivals[R.ri].n]; })"""
# (every line of news written, shown or not)
SAID = "(() => { if (!window.OVLSAID) { window.OVLSAID = []; const real = window.hSay; window.hSay = function (text) { window.OVLSAID.push(String(text).slice(0, 80)); return real.apply(this, arguments); }; } return 1; })()"
CLEAR = "(() => { HUI.toasts.length = 0; G.bannerQ.length = 0; G.banner = null; TOWN.report = null; TOWN.repq = []; TOWN.ask = null; TOWN.feed.length = 0; for (const r of HS.rivals) r.owe = null; window.PILE.cur = null; window.PILE.len = 0; return 1; })()"

t = Town()
t.grow(); t.step(200)
t.js(PILE); t.js(SAID)
t.js("HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; HS.witch.told.bolt = 1; HS.told.leash = 1; for (const a of HS.army) a.tr = 0; for (let i = 0; i < 60; i++) tick(); 0")
t.js(CLEAR)


def runs(*parts):
    """What several calls of PFR saw, as one."""
    o = {'seq': [], 'most': 0, 'over': [], 'overN': 0, 'alone': {}, 'drawn': {}, 'pairs': {}, 'frames': 0, 'both': None}
    for p in parts:
        o['seq'] += p['seq']; o['most'] = max(o['most'], p['most']); o['over'] += p['over']; o['overN'] += p['overN']; o['frames'] += p['frames']
        o['both'] = o['both'] or p['both']
        for k, v in p['alone'].items():
            o['alone'][k] = max(o['alone'].get(k, 0), v)
        for k, v in p['drawn'].items():
            o['drawn'][k] = o['drawn'].get(k, 0) + v
        for k, v in p['pairs'].items():
            o['pairs'][k] = o['pairs'].get(k, 0) + v
    return o


def first(seq, start):
    return next((i for i, s in enumerate(seq) if s.startswith(start)), None)


def press(name):
    t.look(); at = [q for q in t.tags() if q[0] == name]
    if at:
        t.click(at[-1][1], at[-1][2])
    return bool(at)


# ---------------- A. a raid's end, a tier-up and a rider, in the same second ----------------
r = t.js("(%s)('assault')" % RAID)
t.check('a raid is set down at the gate', bool(r), r)
# the raiders cut down (the raid is broken, a second time: their rider is owed at once, to pay you or to offer peace);
# in the same moment the town is found a step greater than it was last told, and counted then (the count comes once a
# second, 21-economy.js, and a card waits less than that: left to the count, the order would be the second's luck)
EACH = """i => { if (HS.raid) { for (const o of HU.list) if (hAlive(o) && o.raid) o.hp = 0; return; }
  if (window.ENDAT === undefined) { window.ENDAT = TOWN.t; HS.tier = hTierNow() - 1; window.TIERN = 'HEARTHHOLD IS A ' + HTIER[hTierNow()].n; hTierTick(); }
  if (window.TIERAT === undefined && [G.banner, ...G.bannerQ].some(b => b && b.text === window.TIERN)) window.TIERAT = TOWN.t;
  if (window.OWEAT === undefined && HS.rivals.some(r => r.owe === 'cowed' || r.owe === 'peace')) window.OWEAT = TOWN.t; }"""
t.pg.mouse.move(900, 470)   # (the pointer over the world, away from anything with a tip of its own)
a1 = t.js("PFR(4000, %s, o => TOWN.report && TOWN.report.title === 'THE RAID IS BROKEN' && (o.alone['card: THE RAID IS BROKEN'] || 0) >= 90)" % EACH)
t.shot('hearth_pileup_card.png')
a2 = t.js("PFR(4000, %s, o => TOWN.ask && /^A RIDER FROM/.test(TOWN.ask.title) && (o.alone['ask: ' + TOWN.ask.title] || 0) >= 180)" % EACH)
t.shot('hearth_pileup_rider.png')
when = t.js("[window.ENDAT, window.TIERAT, window.OWEAT, window.TIERN, TOWN.ask && TOWN.ask.title, hearthSpeed()]")
A = runs(a1, a2)
t.check('all three come in the same second: the raid broken, the tier-up raised and their rider owed within 60 ticks of each other',
        None not in when[:3] and max(when[:3]) - min(when[:3]) <= 60, when)
seq = A['seq']
ib, ic, ia = first(seq, 'banner: ' + str(when[3])), first(seq, 'card: THE RAID IS BROKEN'), first(seq, 'ask: A RIDER FROM')
t.check('each is told in turn: the tier-up\'s banner, then the raid\'s card, then the rider\'s question', None not in (ib, ic, ia) and ib < ic < ia, seq[:12])
t.check('never two of them (or a toast) at once', A['most'] <= 1, [A['both'], seq[:12]])
t.check('the raid broken is told by its card alone: no banner of the same words', not any(s.startswith('banner: THE RAID IS BROKEN') for s in seq), seq[:12])
al = A['alone']
t.check('each stands alone long enough to read it: the banner 2 s or more, the card 1.5 s or more, the question 3 s, by then', al.get('banner: ' + str(when[3]), 0) >= 120 and al.get('card: THE RAID IS BROKEN', 0) >= 90 and al.get('ask: ' + str(when[4]), 0) >= 180, al)
t.check('the day waits while the rider asks', when[5] == 0, when)
t.check('nothing is drawn over anything else: no words on words, the news included', A['overN'] == 0, A['over'])
said = t.js("OVLSAID")
t.check('what the card says (the raid broken, their warden cowed) is not news beside it too: the chronicle has it', not any(('is cowed' in s or 'beaten back' in s) for s in said), said)
rv = t.js("(() => { const r = HS.rivals.find(r => TOWN.ask && TOWN.ask.title === 'A RIDER FROM ' + r.hold.toUpperCase()); return r ? HS.rivals.indexOf(r) : -1; })()")
took = press('btn:TAKE IT') or press('btn:TAKE THE PEACE')
a3 = t.js("PFR(900)")
after = t.js("[%d >= 0 && HS.rivals[%d].truce > 0, !!TOWN.ask, hearthSpeed()]" % (rv, rv))
t.check('the question is answered by its own button (TAKE IT, or TAKE THE PEACE): their peace is sealed, and the day runs again', took and after[0] and not after[1] and after[2] > 0, [took, after])
t.check('and after it, still one thing at a time, nothing drawn over anything else', a3['most'] <= 1 and a3['overN'] == 0, [a3['seq'][:6], a3['over']])

# ---------------- B. a question asked while a banner stands ----------------
t.js(CLEAR)
t.js("""(() => { const S = HS; S.lots['-7n'] = { k: 'house', lv: 4, up: 0, b: 0, seed: 5, acc: 0 }; delete S.ruins['-7n'];
  S.life.ev = null; G.clock = Math.floor(G.clock) + .2; const ev = hEvStart('refugees'); ev.n = 2; hEvSpawn(); return 1; })()""")
came = t.until("HVIL.ppl.some(e => e.k === 'visit' && e.ev === 'refugees' && e.st === 'wait')", most=2400, by=20)
t.js("(() => { const e = HVIL.ppl.find(e => e.k === 'visit' && e.ev === 'refugees' && e.st === 'wait'), u = HU.cmd; u.x = u.px = e.x + 10; u.y = u.py = e.y; u.path = null; u.mx = null; return 1; })()")
t.js(CLEAR)
t.js("HS.tier = hTierNow() - 1; window.TIERN = 'HEARTHHOLD IS A ' + HTIER[hTierNow()].n; 0")
tn = t.js("window.TIERN")
b1 = t.js("PFR(600, null, o => (o.alone['banner: ' + window.TIERN] || 0) >= 60)")
t.step(1); t.key('e'); t.step(1)
if not t.js("!!TOWN.ask"):
    t.pg.keyboard.down('e'); t.step(30); t.pg.keyboard.up('e'); t.step(1)
asked = t.js("TOWN.ask && TOWN.ask.title")
b2 = t.js("PFR(240)")
aside = t.js("G.banner ? [G.banner.text, G.banner.t] : null")
t.check('the warden presses E by the refugees while the tier-up\'s banner stands: their question comes up', came and asked == 'REFUGEES' and b1['alone'].get('banner: ' + str(tn), 0) >= 60, [came, asked, b1['seq'][:4]])
t.check('the banner steps aside: the question is drawn alone, and the banner waits behind it, not drawn', b2['seq'] == ['ask: REFUGEES x%d' % b2['frames']] and aside and aside[0] == tn and aside[1] < 0, [b2['seq'][:4], aside])
took = press('btn:TAKE THEM IN')
b3 = t.js("PFR(600, null, o => (o.alone['banner: ' + window.TIERN] || 0) >= 150)")
t.check('answered by its own button (TAKE THEM IN), the banner comes back after it, from its start, and stands alone', took and b3['alone'].get('banner: ' + str(tn), 0) >= 150 and b3['t0'].get('banner: ' + str(tn), 99) <= 2, [took, b3['seq'][:4], b3['t0']])
t.check('a question and a banner: never both drawn, nothing drawn over anything else', max(b1['most'], b2['most'], b3['most']) <= 1 and b1['overN'] + b2['overN'] + b3['overN'] == 0, [b1['over'], b2['over'], b3['over']])

# ---------------- C. a building in hand while three banners come ----------------
t.js(CLEAR)
t.js("(() => { for (const k of HCOST) HS.stock[k] = 999; TOWN.log.length = 0; return 1; })()")
t.open_build()   # (BUILD by its key, B: there is no dock. 63-calm.js)
rows = [q[0] for q in t.tags() if q[0].startswith('btn:build ')]
pick = 'btn:build house' if 'btn:build house' in rows else (rows[0] if rows else None)
inhand = bool(pick) and press(pick) and t.js("!!TOWN.place")
t.pg.mouse.move(900, 420)
t.js("""(() => { G.banner = { text: 'A FIRST THING', sub: 'it waits for the building in hand', t: 0 }; G.banner = { text: 'A SECOND THING', sub: 'it waits too long, and is let go', t: 0 };
  G.banner = { text: 'A THIRD THING', sub: 'the town has become something for good: it is kept', keep: 1, t: 0 }; return 1; })()""")
# (720 ticks of the town's clock with it in hand: longer than msg.bannerStale)
c1 = t.js("""PFR(720, i => { if (i % 150 === 10) hSay('Word of something done while a building is in hand, number ' + (i / 150 + 1 | 0) + '.', '#e9dcc0'); })""")
t.shot('hearth_pileup_inhand.png')
held = t.js("[!!TOWN.place, G.banner && G.banner.text, G.banner && G.banner.t, G.bannerQ.map(b => [b.text, TOWN.t - b.at]), BALANCE_CONFIG.msg.bannerStale]")
t.check('a building in hand from BUILD: the banners wait for it (none is drawn)', inhand and held[0] and not any(s.startswith('banner: ') for s in c1['seq']), [pick, held, c1['seq'][:4]])
t.check('the news written meanwhile is drawn below the plate of the building in hand, never on it', c1['pairs'].get('feed+place', 0) > 0 and c1['overN'] == 0, [c1['pairs'], c1['over']])
t.key('Escape'); t.step(1)
c2 = t.js("PFR(1500, null, o => (o.alone['banner: A THIRD THING'] || 0) >= 150)")
t.check('put away: the first is shown; the second, waiting longer than msg.bannerStale, is let go; the third, marked keep, is shown in its turn',
        not t.js("!!TOWN.place") and c2['alone'].get('banner: A FIRST THING', 0) >= 120 and 'banner: A SECOND THING' not in c2['drawn'] and c2['alone'].get('banner: A THIRD THING', 0) >= 150 and held[3] and held[3][0][1] > held[4],
        [c2['seq'][:6], held[3]])

# ---------------- D. a banner, the news beside it, and a second banner behind it ----------------
t.js(CLEAR)
t.js("(() => { G.banner = { text: 'A THING DONE', sub: 'the news stands below it', t: 0 }; G.banner = { text: 'A NEXT THING', sub: 'it waits its turn, and is shown', t: 0 }; return 1; })()")
d1 = t.js("""PFR(800, i => { if (i % 30 === 3 && i < 100) hSay('A line of news written while the banner stands, a long one that runs across the column, number ' + (i / 30 + 1 | 0) + '.', '#e9dcc0'); },
  o => (o.alone['banner: A NEXT THING'] || 0) >= 150)""")
t.check('a banner and the news beside it: both drawn, the news below the banner, never under it', d1['pairs'].get('banner+feed', 0) > 0 and d1['overN'] == 0, [d1['pairs'], d1['over']])
t.check('the banner behind it waited less than msg.bannerStale, and is shown in its turn', d1['alone'].get('banner: A THING DONE', 0) >= 120 and d1['alone'].get('banner: A NEXT THING', 0) >= 150 and d1['most'] <= 1, d1['seq'][:6])
t.done()
