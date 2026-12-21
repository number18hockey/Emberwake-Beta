# One message director (brief 6.1, 6.2, 6.15: game/16-hearth/68-messages.js, its numbers in BALANCE_CONFIG.msg), checked
# every frame drawn through the opening, a raid, a fall in it and the raid broken: what is drawn over the world in each
# frame (the banner, a card, a question, a toast, YOU ARE DOWN), and that it is never more than one of them; how late
# each toast is when it first shows (from when it happened); that a toast too old when its turn comes is dropped, not
# told late (only a lesson and a trophy wait their turn); that no line of the fire's words asks for what is already done;
# and, in the opening's first minutes, never more than two layers of words at once.
# The fire is lit as a player lights it (W A S D to the wood, E held, E at the hearth); the raid is set down at the gate,
# the warden felled where they stand and the raiders cut down, as waking.py and victory.py do: what is said over the
# world is what is checked, not how the fight goes.
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(HERE), 'helpers'))
from hearth import Town, WALK

# what is drawn over the world in each frame, and when each toast first shows. FRAMES(n, each): n frames, each a tick of
# the game and a picture drawn (each: run before every tick, for what the test does as time goes)
OVL = """(() => { window.OVL = { set: null, late: [], seen: new WeakSet(), says: [], layers: 0, sB: new WeakSet(), sT: new WeakSet(), sF: new WeakSet(), said: [], shown: [], raised: [], card: {}, gaps: [] };
  // (every line of news as it is written, shown or not: what the chronicle gets)
  { const real = window.hSay; window.hSay = function (text) { OVL.said.push(String(text).slice(0, 60)); return real.apply(this, arguments); }; }
  const wrap = (name, pre, post) => { const real = window[name]; window[name] = function () { const p = pre ? pre() : null, r = real.apply(this, arguments), k = post(r, p); if (OVL.set && k) OVL.set.add(k); return r; }; };
  wrap('hBigWords', () => G.banner ? G.banner.text : '?', (r, p) => 'banner: ' + p);
  wrap('hReportDraw', () => { const Rp = TOWN.report; if (Rp) OVL.card[Rp.title] = Rp.lines.map(l => String(l[0])); return Rp ? Rp.title : '?'; }, (r, p) => r ? 'card: ' + p : null);
  wrap('hAskDraw', () => TOWN.ask && hMsgStage() === 'ask' ? TOWN.ask.title : null, (r, p) => p ? 'question: ' + p : null);
  wrap('hWakeHud', () => HWD.fall > 0 && !(TOWN.ask && TOWN.ask.fall) ? 'YOU ARE DOWN' : null, (r, p) => p ? 'down' : null);
  wrap('hToastDraw', () => HUI.toasts.length ? HUI.toasts[0] : null, (r, q) => { if (!r || !q) return null; if (!OVL.seen.has(q)) { OVL.seen.add(q); OVL.late.push([q.title, Math.round((G.time - q.at) / 6) / 10, q.keep ? 1 : 0, OVL.tag || '']); }
    if (q.seenAt !== undefined && G.time - q.seenAt > BALANCE_CONFIG.msg.stale + 30 && !q.keep) OVL.gaps.push([q.title, G.time - q.seenAt]); q.seenAt = G.time; return 'toast: ' + q.title; });
  window.FRAMES = (n, each) => { const seq = []; let most = 0, both = null;
    for (let i = 0; i < n; i++) { if (each) each(i); if (OVL.always) OVL.always();
      // (what stood before this tick, or was raised between ticks by a click or by the test itself, is not of this tick)
      for (const b of [G.banner, ...G.bannerQ]) if (b) OVL.sB.add(b); for (const q of HUI.toasts) OVL.sT.add(q); for (const f of TOWN.feed) OVL.sF.add(f);
      OVL.said = []; tick();
      // (6.1) what this tick raised: banners (a region's name is no event) and toasts, and the lines of news it showed
      { const nb = [G.banner, ...G.bannerQ].filter(b => b && !b.reg && !OVL.sB.has(b)), nt = HUI.toasts.filter(q => !OVL.sT.has(q)), nf = TOWN.feed.filter(f => !OVL.sF.has(f)); nb.forEach(b => OVL.sB.add(b)); nt.forEach(q => OVL.sT.add(q)); nf.forEach(f => OVL.sF.add(f));
        for (const b of nb) OVL.raised.push('banner: ' + b.text); for (const q of nt) OVL.raised.push('toast: ' + q.title); for (const f of nf) OVL.shown.push(f.text); }
      OVL.set = new Set(); render(1); const a = [...OVL.set].sort(); OVL.set = null; if (a.length > most) { most = a.length; if (a.length > 1) both = a; }
      if (hMsgEarly()) OVL.layers = Math.max(OVL.layers, hMsgLayers());
      if (G.sayCur && G.sayCur.t <= 1) OVL.says.push([G.sayCur.text.slice(0, 60), HS.fire, HS.folk.length, Object.keys(HS.lots).length, UI.open || '', !!TOWN.place]);
      const k = a.join(' + ') || '-'; if (seq.length && seq[seq.length - 1][0] === k) seq[seq.length - 1][1]++; else seq.push([k, 1]); }
    return { seq: seq.filter(s => s[0] !== '-').map(s => s[0] + ' x' + s[1]).slice(0, 14), most, both }; };
  return 1; })()"""
RAID = """(k => { const S = HS; S.raid = null; for (const r of S.rivals) { r.cd = 0; r.truce = 0; r.out = 0; } for (let i = 3; i < 9; i++) delete HU.truce[i]; const R = hRaidStart(k, 0); if (!R) return null;
  for (const g of R.groups) { g.wait = 0; g.x = hGateX(g.side) + g.side * 300; g.y = 184; g.pi = g.pts.length; } return [R.k, R.n0, R.st]; })"""

t = Town()
t.js(OVL)

# ---------------- the opening: wood, the spark, the first words and the first to come in ----------------
log = t.js("(() => { const u = HU.cmd; let b = null, bd = 1e9; for (const n of HC.nodes) if (n.k === 'log') { const d = Math.hypot(n.x - u.x, n.y - u.y); if (d < bd) { bd = d; b = n; } } return [b.x, b.y]; })()")
t.pg.evaluate(WALK, [log[0], log[1] + 6, 1500]); t.step(8)
got = t.pg.evaluate("() => { keys.KeyE = true; pressed.KeyE = true; let n = 0; while (n < 900 && HS.pack.wood < 6) { tick(); n++; } keys.KeyE = false; render(1); return HS.pack.wood; }")
t.pg.evaluate(WALK, [t.js("hMid()") + 10, 176, 4000]); t.step(10)
# (the first wanderer comes soon after the spark, while the fire's words about it may still be waiting their turn)
o1 = t.js("(() => { keys.KeyE = true; pressed.KeyE = true; let n = 0; while (n < 140 && !HS.fire) { tick(); n++; } keys.KeyE = false; if (HS.fire) HS.come = 90; return FRAMES(2400); })()")
op = t.js("[HS.fire, HS.folk.length, OVL.layers, OVL.says, OVL.late]")
t.check('the fire is lit by E at the hearth, with wood walked out for, and someone comes in', got >= 6 and op[0] == 1 and op[1] >= 1, [got, op[:2]])
t.check('the opening: never two banners, cards or toasts at once over the world', o1['most'] <= 1, o1)
t.check('in the first minutes, never more than two layers of words at once (6.1)', op[2] <= 2, op[2])
stale = [s for s in op[3] if (s[0].startswith('A fire needs wood') and s[1]) or (s[0].startswith('There. Now it can be seen') and s[2]) or (s[0].startswith('Open BUILD') and (s[3] or s[4] == 'town' or s[5]))]
t.check('no line of the fire\'s words asks for what is already done: not the wood once it is lit, not "someone will come" once someone has (6.15)', not stale, [stale, [s[0] for s in op[3]]])
t.check('"Someone will come" is not said once the wanderer is on the way in', not any(s[0].startswith('There. Now') and s[2] for s in op[3]), op[3])

# ---------------- a raid: its banner, a fall in it, the raid broken and its card ----------------
t.grow(); t.step(200)
t.js("HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; HS.witch.told.bolt = 1; HS.told.leash = 1; for (const a of HS.army) a.tr = 0; HUI.toasts.length = 0; G.bannerQ.length = 0; G.banner = null; TOWN.report = null; TOWN.repq = []; OVL.late = []; for (let i = 0; i < 60; i++) tick(); 0")
r = t.js("(%s)('assault')" % RAID)
t.check('a raid sets out, and is set down at the gate', bool(r), r)
# while its banner stands, word of four things comes: three of them news, one a lesson (it teaches: it waits its turn);
# a little later, with the raid on, the warden is felled where they stand
# (as the raid's card first comes up, whenever it does, word of three more things: the card holds the screen longer than
# a toast may wait, so they are told within 10 s or not at all)
t.js("OVL.always = () => { if (!OVL.cardNews && TOWN.report && TOWN.report.t >= 1 && /RAID IS BROKEN/.test(TOWN.report.title)) { OVL.cardNews = 1; OVL.tag = 'card'; for (let k = 0; k < 3; k++) hToast('LATE ' + k, 'something done while the card stands', HUI.gold); } }; 0")
o2 = t.js("""FRAMES(1500, i => { if (i === 30) { OVL.tag = 'raid'; for (let k = 0; k < 3; k++) hToast('NEWS ' + k, 'something done, said while the raid holds the screen', HUI.gold); hToast('A LESSON', 'how a thing is done: it waits', HUI.gold, null, { keep: 1 }); }
  if (i === 360 && HS.raid) { const u = HU.cmd; u.inv = 0; u.safeT = 0; hCmdFall(u, null); OVL.fellIn = HS.raid.st; } })""")
fell = t.js("OVL.fellIn || null")
t.check('the raid and the fall in it: never two of the banner, a card, a question or a toast at once (the fall goes to its own screen, and WAKE UP is pressed at once: 63-calm.js)', o2['most'] <= 1 and fell is not None, [fell, o2])
o3 = t.js("FRAMES(900)")
t.check('until the warden is up, YOU ARE DOWN alone (never with a banner, a card or a toast)', o3['most'] <= 1, o3)
# the raiders cut down (if the army has not done it already): the raid is broken, and told by its card (8.14: no banner of the same words before it)
o4 = t.js("""FRAMES(3600, i => { if (i % 30 === 0 && HS.raid) for (const o of HU.list) if (hAlive(o) && o.raid) o.hp = 0; })""")
end = t.js("[!!HS.raid, !!OVL.cardNews]")
t.check('the victory: the raid is broken, and its card came, alone', not end[0] and end[1] and any('card: THE RAID IS BROKEN' in s for s in o2['seq'] + o3['seq'] + o4['seq']) and max(o2['most'], o3['most'], o4['most']) <= 1, [end, o2['seq'][-3:], o3['seq'][:3], o4['seq'][:3]])
# a card that stays is closed by its x, as a player would; the toasts that waited for it may show then
t.look(); x = [q for q in t.tags() if q[0] == 'btn:close card']
if x and t.js("!!(TOWN.report && TOWN.report.stay)"):
    t.click(x[-1][1], x[-1][2])
o5 = t.js("FRAMES(1500)")
t.check('after it, still one thing at a time', o5['most'] <= 1, o5)

# ---------------- how late each toast was ----------------
late = t.js("OVL.late")
plain = [q for q in late if not q[2]]
worst = max([q[1] for q in plain] or [0])
t.check('no toast plays more than about 10 s after it happened (a lesson alone waits its turn)', worst <= 10.5, [worst, late])
gaps = t.js("OVL.gaps")
t.check('and none cut short comes back to finish more than 10 s later', not gaps, gaps)
news = [q for q in late if q[0].startswith('NEWS ') or q[0].startswith('LATE ')]
gone = t.js("HUI.toasts.filter(q => /^(NEWS|LATE) /.test(q.title)).map(q => [q.title, Math.round((G.time - q.at) / 60)])")
t.check('the news said while the raid or its card held the screen is told within 10 s, or dropped: never told late', all(q[1] <= 10.5 for q in news) and not gone, [news, gone])
t.check('the lesson that came with it waited, and was shown once the screen was free', any(q[0] == 'A LESSON' for q in late) or t.js("HUI.toasts.some(q => q.title === 'A LESSON')"), late)
# ---------------- (6.1) one event, one message ----------------
# the raid of this run, broken: told by its card alone (8.14: the card replaces its banner, rather than sitting under
# it). The line written with it ("... is beaten back") is in the chronicle and was never shown as news; what that line
# used to add (whether their hall can be answered) is on the card
rb = t.js("""(() => { const beat = t => /is beaten back/.test(t), log = TOWN.log.find(e => beat(e.text)), card = OVL.card['THE RAID IS BROKEN'] || [], rv = HS.rivals[0], hall = hHallWord(rv).trim();
  return { banner: OVL.raised.includes('banner: THE RAID IS BROKEN'), log: log ? log.text : '', shown: OVL.shown.filter(beat), card, hall: hall.slice(0, 24), onCard: !hall || card.some(l => l.slice(0, 24) === hall.slice(0, 24)) }; })()""")
t.check('the raid broken is told by its card alone, with no banner of the same words: the line written with it is in the chronicle and was not shown as news beside it', not rb['banner'] and bool(rb['card']) and bool(rb['log']) and not rb['shown'], rb)
t.check('what that line added, whether their hall can be answered, is on the card', rb['onCard'] and (not rb['hall'] or rb['hall'] in rb['log']), rb)
# the rule itself, at a calm moment (nothing up or waiting). hTold: a small thing with a toast and a line of news
if t.js("!!(TOWN.report)"):
    t.look(); x = [q for q in t.tags() if q[0] == 'btn:close card']
    if x:
        t.click(x[-1][1], x[-1][2])
t.js("(() => { if (TOWN.ask) { const o = TOWN.ask.opts[0]; TOWN.ask = null; o[1](); } TOWN.report = null; TOWN.repq = []; G.bannerQ.length = 0; G.banner = null; HUI.toasts.length = 0; TOWN.feed.length = 0; for (let i = 0; i < 400; i++) tick(); return 1; })()")
t.js("""window.PAIR = (tag, danger, o) => { tick(); HUI.toasts.length = 0; TOWN.feed.length = 0; const d0 = HWD.danger, n = 'A THING ' + tag, line = 'Word of ' + n.toLowerCase() + '.';
  if (danger) HWD.danger = 1; hTold(line, '#fff', n, 'it is done', HUI.gold, null, o); HWD.danger = d0;
  return { calm: hMsgCalm() && !hMsgBusy() && !UI.open, toast: HUI.toasts.some(q => q.title === n), feed: TOWN.feed.some(f => f.text === line), log: TOWN.log.some(e => e.text === line) }; }; 0""")
pc = t.js("PAIR('CALM', 0)")
t.check('at a calm moment a small thing with a toast and a line of news is told by its toast: the line goes to the chronicle only', pc['calm'] and pc['toast'] and not pc['feed'] and pc['log'], pc)
pd = t.js("PAIR('FOE NEAR', 1)")
t.check('with a foe near, when no toast may come up, it is told by its line of news at once, and no toast is kept to say it again late', not pd['toast'] and pd['feed'] and pd['log'], pd)
pk = t.js("PAIR('LESSON', 1, { keep: 1 })")
t.check('a lesson is kept for its turn whatever holds the screen, and its line is not said beside it', pk['toast'] and not pk['feed'] and pk['log'], pk)
pb = t.js("(() => { G.banner = { text: 'SOMETHING GREAT', sub: 'it holds the screen', t: 0 }; const r = PAIR('BANNER UP', 0); G.banner = null; G.bannerQ.length = 0; return r; })()")
t.check('and while a banner holds the screen: by its line of news, not by a toast after it', not pb['toast'] and pb['feed'] and pb['log'], pb)
# a banner, its own line of news and a deed won with it (a den cleared, as it was seen: "banner, deed toast and log line
# all at once"): the banner alone, the deed written under it in gold; whichever of the deed and the banner came first
bn = t.js("""['deed after', 'deed before'].map(order => { tick(); HUI.toasts.length = 0; TOWN.feed.length = 0; G.bannerQ.length = 0; G.banner = null; const B = { text: 'A PLACE IS QUIET, ' + order.toUpperCase(), sub: 'what is in it is yours', t: 0 }, line = 'A place is cleared, ' + order + '.';
  const deed = () => hToast('DEED: FIRST DEN', 'a den cleared.  +5 renown', HUI.gold, null, { deed: 'FIRST DEN', rn: 5 });
  if (order === 'deed before') deed(); G.banner = B; hChron(line, '#fff'); if (order === 'deed after') deed();
  return { up: G.banner === B, deed: B.deed || '', toasts: HUI.toasts.map(q => q.title), feed: TOWN.feed.map(f => f.text), log: TOWN.log.some(e => e.text === line) }; })""")
t.check('a den cleared is one message: its banner, with the deed won there written under it ("a deed: first den, +5 renown"); no toast, no line of news beside it', all(b['up'] and b['deed'] == 'a deed: first den, +5 renown' and not b['toasts'] and not b['feed'] and b['log'] for b in bn), bn)
# a banner takes its own line and no other: news of something else in the same tick is still told (a soldier's rank
# earned in the raid that was just broken); and a line whose banner was not taken is news like any other
two = t.js("""(() => { tick(); HUI.toasts.length = 0; TOWN.feed.length = 0; G.bannerQ.length = 0; G.banner = null; G.banner = { text: 'A RAID IS BROKEN HERE', sub: 'they lie where they fell', t: 0 };
  hChron('They are beaten back, here.', '#fff'); hSay('Somebody has earned a rank, here.'); hChron('A second thing with no banner of its own.', '#fff'); const feed = TOWN.feed.map(f => f.text);
  TOWN.feed.length = 0; for (let i = 0; i < 4; i++) G.banner = { text: 'WAITING ' + i, sub: '', t: 0 }; const lost = { text: 'ONE TOO MANY', sub: '', t: 0 }; G.banner = lost; hChron('Its line is news, since its banner was let go.', '#fff');
  const r = { feed, taken: G.banner === lost || G.bannerQ.includes(lost), feed2: TOWN.feed.map(f => f.text) }; G.banner = null; G.bannerQ.length = 0; G.banner = null; return r; })()""")
t.check('a banner takes its own line only: other news of the same tick is still shown', two['feed'] == ['A second thing with no banner of its own.', 'Somebody has earned a rank, here.'], two)
t.check('a banner that could not be taken (three wait already) leaves its line to be told as news', (not two['taken']) and two['feed2'] == ['Its line is news, since its banner was let go.'], two)
rg = t.js("""(() => { tick(); TOWN.feed.length = 0; G.bannerQ.length = 0; G.banner = null; G.banner = { text: 'THE ASHWOOD', sub: 'a region', reg: 1, t: 0 }; hChron('Something done, as you cross the border.', '#fff'); const r = TOWN.feed.map(f => f.text); G.banner = null; return r; })()""")
t.check('a region\'s name is no event: a line written as you cross into it is still shown', rg == ['Something done, as you cross the border.'], rg)
t.js("HUI.toasts.length = 0; TOWN.feed.length = 0; G.bannerQ.length = 0; G.banner = null; for (let i = 0; i < 60; i++) tick(); 0")

# ---------------- (6.2) times shown with the night in them ----------------
# (the clock set by hand: what each time of day says, for work that the dark stops and for work a lamp keeps going)
rw = t.js("""(() => { const c0 = G.clock, at = (c, s, n) => { G.clock = Math.floor(c0) + c; return hReadyWords(s, n)[0]; };
  const r = { morn: at(.25, 30, 0), eve: at(.5, 200, 0), lamp: at(.8, 60, .5), dark: at(.8, 60, 0), night: at(.85, 600, .5), long: at(.3, 3000, 0) }; G.clock = c0; return r; })()""")
t.check('work done before the light changes is said in seconds ("about 30 s")', rw['morn'] == 'about 30 s', rw)
t.check('work the dark stops, begun late in the day, is said by the clock: "ready by ... tomorrow"', rw['eve'].startswith('ready by ') and rw['eve'].endswith(' tomorrow'), rw)
t.check('by a lamp at night it goes on at half pace, and work that runs into the day is said by the clock ("ready by early afternoon", the next day being plain); with no lamp nothing is promised', rw['night'].startswith('ready by ') and 'tomorrow' not in rw['night'] and rw['lamp'] == 'about 1 min' and rw['dark'] == '', rw)
t.check('work that runs past more than a night is said in days', rw['long'].startswith('about ') and rw['long'].endswith(' days'), rw)

# ---------------- (6.2, 6.15) an order at the forge: its time as its smiths make it, and not asked for again ----------------
# (the rider's question that came after the raid, answered as its first button does; a forge and the iron for it)
t.js("(() => { if (TOWN.ask) { const o = TOWN.ask.opts[0]; TOWN.ask = null; o[1](); } HS.lots['4n'] = { k: 'forge', lv: 1, up: 0, b: 0, seed: 5, acc: 0 }; delete HS.ruins['4n']; Object.assign(HS.stock, { iron: 90, planks: 60, wood: 250, stone: 250 }); hDirty(); hAssign(); HUI.toasts.length = 0; G.banner = null; G.bannerQ.length = 0; TOWN.report = null; TOWN.repq = []; for (let i = 0; i < 30; i++) tick(); return 1; })()")
if t.js("UI.open"):
    t.key('Escape'); t.step(2)
t.key('f'); t.step(2); t.look()
mk = [q for q in t.tags() if q[0].startswith('btn:make ') and t.js("(() => { const o = hArmsList().find(o => 'btn:make ' + o.n === %r); return !!o && !o.why; })()" % q[0])]
if mk:
    t.click(mk[0][1], mk[0][2])
fo = t.js("(() => { const q = HS.orders && HS.orders[HS.orders.length - 1], T = HUI.toasts.find(x => q && x.title === q.n); return q ? [q.n, T ? T.sub : null, hOrderCrew(q), hAdviceAll().filter(a => a.id === 'arms').map(a => a.t)] : null; })()")
t.check('an order given at the forge is told with its smiths\' own time: as many as it has ("with 2 smiths"), or "no smith works it"', bool(mk) and fo is not None and fo[1] is not None and ((fo[2] and ('with %d smith' % fo[2]) in fo[1]) or (not fo[2] and 'no smith works it' in fo[1])), [bool(mk), fo])
t.check('WORTH DOING NOW does not ask for what is already at the forge (6.15)', fo is not None and not any(fo[0].lower() in a.lower() for a in fo[3]), fo)
if t.js("UI.open"):
    t.key('Escape'); t.step(2)
# (6.1) and when the smiths have made it: one message (it was seen as "a log line and a toast for one sword"). The toast
# tells it; its line is in the chronicle and is not said beside it
if fo:
    t.js("OVL.shown = []; OVL.raised = []; HUI.toasts.length = 0; TOWN.feed.length = 0; 0")
    od = t.js("(n => { let made = -1; const o = FRAMES(4200, i => { if (made < 0 && !hOrderOf(n)) made = i; }), line = 'From the forge: ' + n.toLowerCase(); return { made, seq: o.seq, most: o.most, toast: OVL.raised.includes('toast: ' + n), shown: OVL.shown.filter(x => x.indexOf(line) === 0), log: TOWN.log.some(e => e.text.indexOf(line) === 0) }; })(%r)" % fo[0])
    t.check('the %s made at the forge is told once: by its toast, with its line in the chronicle and not beside it' % fo[0].lower(), od['made'] >= 0 and od['toast'] and any(q.startswith('toast: ' + fo[0]) for q in od['seq']) and not od['shown'] and od['log'] and od['most'] <= 1, od)

# ---------------- (6.15) those trained are not "with no trade", and the drafted wait to be trained ----------------
# (a bigger barracks, so that there is room at the yard for everyone with no trade and one more; then the town's people
# with no trade are trained at the yard's card, as a player clicks TRAIN; then, with nobody idle, DRAFT on the jobs board
# (L): the card has no DRAFT now, its TRAIN takes a hand from a yard by itself (8.2))
bk = t.js("hKindOn('barracks')")
n0 = t.js("(() => { HS.lots[%r].lv = 3; Object.assign(HS.stock, { wood: 400, stone: 400, iron: 200, food: 300 }); hDirty(); hAssign(); return [hIdle(), hArmyCap() - HS.army.length, hAdviceAll().filter(a => a.id === 'idle').map(a => a.t)]; })()" % bk)
t.check('with people who have no trade and room at the yard, WORTH DOING NOW says how many ("%d have no trade")' % n0[0], n0[0] >= 2 and n0[1] > n0[0] and len(n0[2]) == 1 and n0[2][0].startswith('%d have no trade' % n0[0]), n0)
t.js("TOWN.sel = %r; render(1); render(1)" % bk)
for k in range(n0[0] + 1):
    if not t.js("hIdle()"):
        break
    t.look(); tr = [q for q in t.tags() if q[0] == 'btn:train blade']
    if tr:
        t.click(tr[-1][1], tr[-1][2])
ad0 = t.js("[hIdle(), hAdviceAll().filter(a => a.id === 'idle').map(a => a.t)]")
t.check('once they are trained (TRAIN clicked for each), it no longer says they have none', ad0[0] == 0 and not ad0[1], [n0, ad0])
t.js("TOWN.sel = null; 0"); t.step(2); t.key('l'); t.look(); d = [q for q in t.tags() if q[0].startswith('btn:job draft ')]
if d:
    t.click(d[0][1], d[0][2])
ad = t.js("(() => { const A = hAdviceAll(); return [HS.folk.filter(f => f.draft && !f.job).length, A.filter(a => a.id === 'drafted' || a.id === 'idle').map(a => [a.id, a.t])]; })()")
t.check('one drafted (DRAFT clicked) is a line of their own: they wait at the yard to be trained, not "with no trade"', bool(d) and ad[0] == 1 and any(a[0] == 'drafted' for a in ad[1]) and not any(a[0] == 'idle' for a in ad[1]), [bool(d), ad])
t.js("TOWN.sel = null; 0")

# ---------------- (6.14) THE REALM leads with the market, and with news that touches you ----------------
t.js("HS.realm.un = 0; closeUI(); 0"); t.step(2); t.key('r'); t.step(2); t.look()
tg = t.tags(); xs = {q[0]: q[1] for q in tg if q[0] in ('btn:realm market', 'btn:realm talk')}
t.check('R with nothing unread opens the realm at its MARKET, and MARKET stands first of its tabs', t.js("[UI.open, HRUI.tab]") == ['realm', 3] and len(xs) == 2 and xs['btn:realm market'] < xs['btn:realm talk'], [t.js("[UI.open, HRUI.tab]"), xs])
hi = t.js("(() => { const R = HS.realm; const i = R.w.findIndex((W, k) => hRealmRaidWhy(k) === 'choose who goes'); if (i >= 0) R.w[i].hit = R.t - .1; return i; })()")
at = [q for q in t.tags() if q[0] == 'btn:realm talk']
if at:
    t.click(at[-1][1], at[-1][2])
t.look(); ld = [q for q in t.tags() if q[0] == 'btn:realm lead see %d' % hi]
t.check('the talk leads with a hearth whose gate was just broken: it is weaker now, with a button to see it', hi >= 0 and bool(ld), [hi, [q[0] for q in t.tags() if 'lead' in q[0]]])
if ld:
    t.click(ld[-1][1], ld[-1][2])
t.check('and that button opens it on HEARTHS, where it can be raided or sent an envoy', t.js("[HRUI.tab, HRUI.sel]") == [4, hi], t.js("[HRUI.tab, HRUI.sel]"))
t.shot('hearth_realm_lead.png')
t.key('r'); t.step(2)
t.done()
