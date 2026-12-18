// ============================================================
//  THE HEARTH: the builders, the night's work, and a gate mended (brief 5.1, 5.2, 5.20).
//    the sites     the first few of the queue go up at once (two; three with a builders' lodge), each with its share of
//                  the town's hands: the idle, and the builders kept from their trades (52-works.js hWorkKeep). Trees
//                  are felled only for a building being worked (47-freeform.js hFellNow). The warden's hands count at
//                  whichever building going up they stand by, inside the ring drawn round it while they are near
//    the queue     TOWN > GOING UP: everything laid out, in the order it goes up, with SOONER and LATER on each
//    the lodge     a carpenter's hut, a builders' lodge, a master builders' hall: more of the queue at once, more
//                  builders kept for it, and each of them worth more
//    the night     the builders work on at half pace by a lit lamp, and a blueprint in the dark says it waits for
//                  daylight; the forge's smiths work its orders (52-works.js); the council's scribe stays at the books
//                  (54-trades.js); recruits and beasts drill on by torchlight at half pace (6-army.js, 19-beasts.js,
//                  81-muster.js). At dusk the news says what works on
//    the gates     a gate being mended says so, on it and in its tip, and the news says the wood it took; it mends by
//                  night too while no foe is near (7-raids.js hGateTick); the warden mends it with E, as at a blueprint
//  The numbers: BALANCE_CONFIG.work.builders, .work.night and .gate
// ============================================================

// ---------------- the builders' lodge ----------------
// (a building that changes the rules, as the mill or the range does: 36-buildings.js hGiveLines says what it gives.
// Its prices, seconds and the hearth each level needs: BALANCE_CONFIG.work.builders.lodge)
HB.lodge = { n: "BUILDERS' LODGE", row: 'n', fire: BALANCE_CONFIG.work.builders.lodge.fire[0], one: 1, d: 'Where the builders keep their tools and their plans: more of what is laid out goes up at once, more hands are kept for it, and each of them works the better.',
  lv: ["CARPENTER'S HUT", "BUILDERS' LODGE", "MASTER BUILDERS' HALL"].map((n, i) => { const Lg = BALANCE_CONFIG.work.builders.lodge; return Object.assign({ n, c: hC(Lg.c[i]), t: Lg.t[i] }, i ? { fire: Lg.fire[i] } : {}); }) };
const hLodgeLv = () => { const k = HS && hKindOn('lodge'); return k ? HS.lots[k].lv : 0; };
// a list of BALANCE_CONFIG.work.builders, read at the lodge's level (none: the first)
const hBldOf = list => list[min(hLodgeLv(), list.length - 1)];
const hSitesN = () => hBldOf(BALANCE_CONFIG.work.builders.sites);
// what its card says it gives (36-buildings.js hGiveLines)
function hLodgeLines(L) {
  const B = BALANCE_CONFIG.work.builders, i = min(max(1, L.lv), B.sites.length - 1), pc = round((B.pace[i] - 1) * 100);
  return [[HUI_IC.hammer, B.sites[i] + ' buildings go up at once', HUI.text], [HICON.folk, (BALANCE_CONFIG.build.work.hands + B.keep[i]) + ' builders kept from their trades while they do', HUI.text], ...(pc ? [[HUI_IC.up, 'every builder works ' + pc + '% faster', HUI.text]] : [])];
}

// ---------------- the queue ----------------
// what is going up, in the order it goes up (a key left in the queue by a building finished or taken down is passed over)
const hQueue = () => HS.queue.filter(k => HS.lots[k] && HS.lots[k].up);
// the ones being worked now: the first so many of it
const hSites = () => hQueue().slice(0, hSitesN());
const hSiteOn = key => hSites().includes(key);
// one moved a place sooner (d -1) or later (d 1). The builders turn to whatever is now among the first
function hQueueMove(key, d) {
  const S = HS, q = hQueue(), i = q.indexOf(key), j = i + d; if (i < 0 || j < 0 || j >= q.length) { sfx('deny'); return false; }
  const was = hSites(); q.splice(i, 1); q.splice(j, 0, key); S.queue = q; sfx('ui'); hDirty();
  const now = hSites().filter(k => !was.includes(k)); if (now.length) hSay('The builders turn to ' + hNamesSaid(now) + '.', HUI.dim);
  return true;
}
// buildings going up, named for the news: 'the cottage and the smithy'; two alike, 'the cottage (two of them)'
function hNamesSaid(keys) {
  const ns = keys.map(k => hNext(HS.lots[k]).n.toLowerCase()), u = [...new Set(ns)];
  return u.map(n => { const c = ns.filter(q => q === n).length; return 'the ' + n + (c > 1 ? ' (' + (['', 'one', 'two', 'three', 'four', 'five'][c] || c) + ' of them)' : ''); }).join(' and ');
}

// ---------------- the town's hands at the sites ----------------
// once a tick, before anyone moves (5-folk.js hFolkTick): where the town's hands go. By day the sites being worked whose
// ground is clear; after dark only those a lamp lights (and none while a raid is on). Gives the first (null: none)
function hCrewPlan(day) {
  const S = HS, B = BALANCE_CONFIG.work.builders, sites = !day && hRaidOn() ? [] : hSites().filter(k => !hFellWait(k) && (day || hBldLit(k)));
  const idle = S.folk.filter(f => !f.job && !f.out && !f.chore).length, most = sites.length * B.crew;
  HWORK.plan = { sites, n: {}, most, share: sites.length ? max(1, ceil(min(most, idle) / sites.length)) : 0, night: 0 };
  return sites[0] || null;
}
// a builder's site for this tick: the one they were at while it has no more than its share, else the one with fewest
function hCrewSite(f) {
  const P = HWORK.plan, B = BALANCE_CONFIG.work.builders; if (!P || !P.sites.length) return null; const n = P.n;
  let s = P.sites.includes(f.bs) && (n[f.bs] | 0) < P.share ? f.bs : null;
  if (!s) for (const k of P.sites) if ((n[k] | 0) < B.crew && (!s || (n[k] | 0) < (n[s] | 0))) s = k;
  if (s) { n[s] = (n[s] | 0) + 1; f.bs = s; } return s;
}
// after dark: is this one of those who stay out to build by a lamp (as many as the lit sites take)? 5-folk.js asks it
// once a tick of each who would otherwise go home
function hNightCrew(f) {
  const P = HWORK.plan; if (!P || !P.sites.length || f.job || f.out || f.draft || f.st === 'come' || hRaidOn() || P.night >= P.most) return false;
  P.night++; return true;
}
// a pair of the town's hands at a building this tick (42-townlife.js hBuilder)
function hCrewAt(key) { HWORK.crewN++; HWORK.atN[key] = (HWORK.atN[key] | 0) + 1; }
// what the hands at a building add up to (52-works.js hWorkStep): the town's at the lodge's pace (and half that after
// dark), the warden's, the great works' half again on all of it (46-trees.js), and E held at it half again
const hCrewPace = () => hBldOf(BALANCE_CONFIG.work.builders.pace) * (G.dn <= .3 ? hSatNight('build') : 1);   // (9.11: more in fur cloaks: 88-satchel.js)
function hSiteK(key, n, wd) { const W = BALANCE_CONFIG.build.work; return (hCrewK(n, false) * hCrewPace() + (wd ? W.warden : 0)) * hTreeBuildK() * (wd && hHandAt(key) ? W.hand : 1); }

// ---------------- the warden's hands ----------------
// how far a point is from a building's ground (0: on it)
function hRectGap(key, x, y) { const r = hLotRect(key); return hypot(max(r[0] - x, 0, x - r[0] - r[2]), max(r[1] - y, 0, y - r[1] - r[3])); }
// the building going up the warden works at: the one E is held at, else the nearest whose ring they stand in (any of the
// queue, not only the head of it)
function hWardenSite() {
  const u = HU.cmd, A = HWD.act; if (!u) return null; if (A && A.hand && HS.lots[A.hand] && HS.lots[A.hand].up && hWardenAt(A.hand)) return A.hand;
  let best = null, bd = 1e9; for (const k of hQueue()) { if (!hWardenAt(k)) continue; const d = hRectGap(k, u.x, u.y); if (d < bd) { bd = d; best = k; } }
  return best;
}
// what E does by a building going up (15-warden.js hNearScan): inside its ring, lend a hand (held, the hands count half
// again); a little outside it, grey words that say to come closer
function hBuildNear(put) {
  const u = HU.cmd, W = BALANCE_CONFIG.build.work, R = W.near + BALANCE_CONFIG.work.builders.ring; if (!u) return;
  for (const key of hQueue()) {
    const L = HS.lots[key], N = hNext(L); if (!N) continue; const [mx, by] = hLotAt(key), r = hLotRect(key), dx = max(r[0] - u.x, 0, u.x - r[0] - r[2]), dy = max(r[1] - u.y, 0, u.y - r[1] - r[3]), d = hypot(mx - u.x, by + 2 - u.y), g = hypot(dx, dy);
    if (dx <= W.near && dy <= W.near) put(mx, by + 2, 1e9, { label: 'lend a hand: ' + N.n.toLowerCase(), ref: L, hold: 1e9, hand: key, prog: () => L.b, h: 12, act: () => {} }, g - d - 8);   // (ranked by the gap to its ground, as the ring is drawn)
    else if (dx <= R && dy <= R) put(mx, by + 2, 1e9, { label: 'come closer to help: ' + N.n.toLowerCase(), ref: 'closer:' + key, h: 12, grey: 1, act: () => sfx('deny') }, g - d + 30);   // (after anything else near)
  }
}
// round a building going up while the warden is near it: the ring their hands count inside (build.work.near past its
// ground), gold once they stand in it; outside it, 'come closer to help' on its edge. Over everything, so the night
// does not hide it (52-works.js hSiteBars)
function hHelpRing(c) {
  const u = HU.cmd, W = BALANCE_CONFIG.build.work, R = W.near + BALANCE_CONFIG.work.builders.ring; if (!u || u.dead || u.st === 'down' || TOWN.cmdv || HWD.fall) return;
  for (const key of hQueue()) {
    const r = hLotRect(key), n = W.near, dx = max(r[0] - u.x, 0, u.x - r[0] - r[2]), dy = max(r[1] - u.y, 0, u.y - r[1] - r[3]); if (dx > R || dy > R) continue;
    const inn = dx <= n && dy <= n, x0 = round(r[0] - n), y0 = round(r[1] - n), x1 = round(r[0] + r[2] + n), y1 = round(r[1] + r[3] + n), k = (TOWN.t >> 3) % 6;
    for (const [col, o] of [['rgba(18,13,31,.55)', 1], [inn ? 'rgba(255,211,90,.9)' : 'rgba(244,234,210,.75)', 0]]) {   // (a dark edge under the dashes: they read on grass and on stone)
      c.fillStyle = col;
      for (let x = x0 + k; x < x1 - 1; x += 6) { c.fillRect(x + o, y0 + o, 3, 1); c.fillRect(x + o, y1 + o, 3, 1); }
      for (let y = y0 + k; y < y1 - 1; y += 6) { c.fillRect(x0 + o, y + o, 1, 3); c.fillRect(x1 + o, y + o, 1, 3); }
    }
    if (!inn) { const tx = clamp(u.x, x0 + 44, x1 - 44), ty = u.y < y0 ? y0 - 10 : u.y > y1 ? y1 + 3 : clamp(u.y - 26, y0 + 2, y1 - 10); textC(c, 'come closer to help', round(tx), round(ty), '#f4ead2', 1, textS); }
  }
}

// ---------------- the sites, a tick ----------------
// (1-hearth.js hearthTick) each building being worked, and the one the warden stands by, goes up by what the hands at it
// raise (52-works.js hWorkStep); one whose ground still has trees on it waits for the axes. Then a gate under the
// warden's hands, and at dusk what works on through the night
function hBuildTick() { hBldSitesTick(); hGateHandTick(); hGateRaiseTick(); hNightTell(); }
function hBldSitesTick() {
  const S = HS; HWORK.wdAt = null; if (!S.queue.length) return; if (S.queue.some(k => !S.lots[k] || !S.lots[k].up)) S.queue = hQueue();
  const on = hSites(), wk = hWardenSite();
  for (const key of S.queue.slice()) {
    const L = S.lots[key]; if (!L || !L.up || hFellWait(key) || (!on.includes(key) && key !== wk)) continue;
    hWorkStep(key, L, on.includes(key) ? HWORK.at[key] | 0 : 0);
  }
  HWORK.key = on[0] || null; HWORK.wd = !!HWORK.wdAt;
}
// how a building going up stands, in a few words, and the colour to say them in
function hSiteWord(key) {
  const S = HS, L = S.lots[key]; if (!L || !L.up) return ['', HUI.dim]; const q = hQueue(), i = q.indexOf(key), N = hSitesN(), on = i >= 0 && i < N, wd = HWORK.wdAt === key, night = G.dn <= .3;
  const n = on ? min(HWORK.at[key] | 0, BALANCE_CONFIG.work.builders.crew) : 0;
  if (!on && !wd) return ['waiting its turn: ' + (i - N + 1) + ' ahead of it', HUI.mute];
  if (hFellWait(key)) return ['its trees are felled first', '#c9a46a'];
  if (n || wd) return ['at it: ' + (n ? n + ' of the town' : '') + (n && wd ? ' and ' : '') + (wd ? 'you' : '') + (n && night ? ', by lamplight' : ''), HUI.paper];
  if (night && !hBldLit(key)) return ['waits for daylight: no lamp near it', '#9fb0d8'];
  return ['nobody is at it', '#ffb070'];
}
// all of it, for a tip (TOWN > GOING UP, the plan)
// (6.2) a building's time left, with the night in it: by a lamp the builders work on at half pace, with none it waits for
// daylight (the warden's own hands count at any hour: at night, at an unlit building, the time is theirs alone)
function hBuildLeftWords(key, left) {
  const [w] = hReadyWords(left, hBldLit(key) ? hSatNight('build') : 0);
  return !w ? 'about ' + hSecsWord(left) + ' more while you work it' : w.startsWith('about') ? w + ' more at this pace' : w + ' at this pace';
}
function hSiteTip(key) {
  const L = HS.lots[key], N = hNext(L), [ws, wc] = hSiteWord(key), left = hWorkLeft(key);
  return [[N.n, HUI.gold, HUI_IC.hammer], ['going up: ' + round(L.b * 100) + '%', HUI.paper], [ws, wc], [left > 0 ? hBuildLeftWords(key, left) : 'a full crew raises it in ' + hSecsWord(hWorkFull(L.k, L.lv)), HUI.dim],
    [hBldLit(key) ? 'after dark a lamp lights it: the builders work on at ' + hSatPace(hSatNight('build')) : 'after dark it waits for daylight: a lantern by it would light it', HUI.mute]];
}

// ---------------- the night ----------------
// the lights a builder can work by, as they stand: the street's lamps that are lit, the two at the town's ends, every
// lantern, border brazier and wayfire put up. None while the hearth is cold or burns low (their lights go with it:
// 14-view.js, 25-village.js). Read once a tick
function hWorkLights() {
  const S = HS; if (HWORK.lightT === TOWN.t && HWORK.lights) return HWORK.lights; HWORK.lightT = TOWN.t; const out = HWORK.lights = [];
  if (!S.fire || S.low) return out; const mid = hMid();
  for (const l of hVilLamps()) if (HVIL.lit[l.id]) out.push([l.x, l.y]);
  for (const sg of [-1, 1]) out.push([round(mid + sg * hTownHalf()), HPLAN.n + 2]);
  for (const k in S.lots) { const L = S.lots[k]; if (L.lv > 0 && (L.k === 'lamp' || L.k === 'brazier' || L.k === 'campfire')) out.push(hLotAt(k)); }
  return out;
}
// is a building's ground lit enough to build by after dark: within the hearth's light (its reach as 14-view.js draws it,
// by night.hearth), or within night.lamp of a light
function hBldLit(key) {
  const S = HS, Nn = BALANCE_CONFIG.work.night; if (!S.fire || S.low || !S.lots[key]) return false;
  if (hRectGap(key, hMid(), HPLAN.fire - 6) <= (84 + 24 * S.fire) * Nn.hearth) return true;
  return hWorkLights().some(p => hRectGap(key, p[0], p[1]) <= Nn.lamp);
}
// how fast those in training drill now: by day in full; after dark by torchlight, while the hearth burns and no raid is
// on, at night.train (6-army.js, 19-beasts.js, 81-muster.js)
const hTrainK = () => G.dn > .3 ? 1 : HS.fire > 0 && !HS.low && !hRaidOn() ? hSatNight('train') : 0;   // (9.11: more in fur cloaks: 88-satchel.js)
// the forge has an order in its line: its smiths stay at it after dark (5-folk.js), and work it if the bloom runs out
const hForgeBusy = () => hOrders().some(o => hStation(o) === 'forge');
const hNightSmith = f => !!f.job && !f.out && !!HS.lots[f.job] && HS.lots[f.job].k === 'forge' && !hRaidOn() && hForgeBusy();
// dusk: what works on through the night is said once, when there is anything to say (and not on a town opened in the dark)
function hNightTell() {
  const S = HS, night = G.dn <= .3, was = HWORK.nightW === WORLD.id ? HWORK.night : undefined; HWORK.night = night; HWORK.nightW = WORLD.id; if (!night || was !== false || !S.fire) return;   // (another town opened: its first tick says nothing)
  const on = hSites().filter(k => !hFellWait(k)), lit = on.filter(hBldLit), dark = on.filter(k => !hBldLit(k));
  if (lit.length) hSay('Night: by lamplight the builders work on at ' + hNamesSaid(lit) + ', at ' + hSatPace(hSatNight('build')) + '.', '#ffd35a');
  if (dark.length) hSay(cap1(hNamesSaid(dark)) + (dark.length > 1 ? ' wait' : ' waits') + ' for daylight: no lamp near ' + (dark.length > 1 ? 'them' : 'it') + '. Your own hands count at any hour.', HUI.dim);
  const tr = hTrainK() > 0 && (S.army.some(a => a.tr > 0 && !a.aw) || S.beasts.some(b => b.tr > 0)), sm = hForgeBusy() && !!hKindOn('forge'), rs = !!S.res && hHallLv() > 0;
  const w = [tr ? 'the recruits drill on by torchlight, at ' + hSatPace(hSatNight('train')) : '', sm ? 'the smiths work on at the forge' : '', rs ? 'the council reads on' : ''].filter(s => s);
  if (w.length) hSay(cap1(w.join('; ')) + '.', '#8ff5e6');
}
// (6.10) what the town is doing now, after dark, as the HUD says it under the task at hand (8-panels.js): the same reckoning
// as hNightTell, read again every hud.night ticks. [the short line, the tip's lines]; by day or with the hearth cold, null
function hNightWords() {
  const S = HS, W = HWORK; if (!S || !S.fire || G.dn > .3) return null;
  if (W.nwW === WORLD.id && TOWN.t - W.nwT >= 0 && TOWN.t - W.nwT < BALANCE_CONFIG.hud.night) return W.nw; W.nwW = WORLD.id; W.nwT = TOWN.t;
  const on = hSites().filter(k => !hFellWait(k)), lit = on.filter(hBldLit), raid = hRaidOn();
  const tr = hTrainK() > 0 && (S.army.some(a => a.tr > 0 && !a.aw) || S.beasts.some(b => b.tr > 0)), sm = !raid && hForgeBusy() && !!hKindOn('forge'), rs = !!S.res && hHallLv() > 0;
  const bw = !on.length ? '' : lit.length === on.length ? 'builders work by lamplight' : lit.length ? 'some builders work by lamplight' : 'builders rest until dawn';
  const w = [raid ? 'a raid on the town' : '', bw, tr ? 'recruits drill by torchlight' : '', sm ? 'smiths at the forge' : '', rs ? 'the council reads' : ''].filter(Boolean);
  const tip = [lit.length ? 'by lamplight, at ' + hSatPace(hSatNight('build')) + ': ' + hNamesSaid(lit) : '', on.length > lit.length ? cap1(hNamesSaid(on.filter(k => !hBldLit(k)))) + ': no lamp near, waits for daylight' : '', tr ? 'the recruits drill on by torchlight, at ' + hSatPace(hSatNight('train')) : '', sm ? 'the smiths work on at the forge' : '', rs ? 'the council reads on' : ''].filter(Boolean);
  return W.nw = ['NIGHT: ' + (w.length ? w.join(', ') : 'the town sleeps'), tip.length ? tip : ['nothing is worked until dawn: your own hands count at any hour']];
}
// after dark, while anyone drills: torches on poles at the drill yard (14-view.js hTownList asks)
function hNightList(list, lights, x0, x1) {
  if (G.dn > .5 || !HS.fire || HS.low || !hYardOn() || !HS.army.some(a => a.tr > 0 && !a.aw && !a.dn && !(a.w > 0))) return; const [mx, by] = hLotAt(hKindOn('barracks'));
  for (const dx of [-52, 60]) {
    const x = round(mx + dx), y = by + 14; if (x < x0 - 20 || x > x1 + 20) continue;
    list.push([y, 2, () => { ctx.fillStyle = INK; ctx.fillRect(x - 1, y - 16, 3, 17); ctx.fillStyle = HPAL.wood[3]; ctx.fillRect(x, y - 15, 1, 15); ctx.fillStyle = HPAL.iron[2]; ctx.fillRect(x - 1, y - 17, 3, 2); hFlame(ctx, x, y - 17, 2, hFlameK()); }]);
    lights.push([x, y - 18, 38]);
  }
}

// ---------------- the gates ----------------
const HGM = { acc: 0, t: 0 };
// mends at night, while no foe is within gate.foeR of it. (The dead of an old place who stand guard at their own post, and
// never leave it unless someone comes to them, are no foe of the menders: or a gate with a ruin close by would never mend
// in the dark)
function hGateFoes(sg) {
  const x = hGateX(sg), R = BALANCE_CONFIG.gate.foeR; let n = 0;
  hNear(x, 184, R, o => { if (!hAlive(o) || o.calm || o.team === 0 || hypot(o.x - x, o.y - 184) > R) return; const q = o.sq; if (q && q.wb && q.wb.post && q.ord === 'hold' && !o.tgt) return; n++; });
  return n;
}
const hGateNightOk = sg => !!BALANCE_CONFIG.gate.mendNight && !hGateFoes(sg);
// the warden holding E at it
const hGateHand = s => { const u = HU.cmd, A = HWD.act; return !!(A && A.hand === 'gate:' + s && u && u.st === 'idle' && !HWD.fall); };
// how its mending stands: null when it is whole (or there is none); else how much of it stands, whether it is being mended
// now, and if not, what holds it (k: 'raid', 'wood', 'struck', 'foe')
function hGateMendNow(s) {
  const g = HS.gate[s]; if (!g || !g.lv || g.hp >= HGATE[g.lv].hp) return null; const sg = s === 'w' ? -1 : 1, hand = hGateHand(s);
  const k = hRaidOn() ? 'raid' : HS.stock.wood < 1 + hKeep('wood') && g.hp % 20 < 1 ? 'wood' : hand ? '' : HU.t - (g.hitT | 0) < BALANCE_CONFIG.gate.quiet ? 'struck' : G.dn < .3 && !hGateNightOk(sg) ? 'foe' : '';
  return { pct: floor(100 * g.hp / HGATE[g.lv].hp), on: !k, k, hand, down: !!g.down, mw: g.mw | 0 };
}
const HGATE_WHY = { raid: 'not while they are at it', wood: 'no wood to spare: the fire keeps its own', struck: 'struck: it mends once nobody is at it', foe: 'a foe is near: it mends in the dark once none is' };
// what E does at a gate that wants mending (15-warden.js hNearScan): held, the warden mends it, out of the same wood. At
// one going up (8.7), held, the warden builds it, as at a blueprint
function hGateNear(put) {
  const u = HU.cmd; if (!u || hRaidOn()) return;
  for (const sg of [-1, 1]) {
    const s = sg < 0 ? 'w' : 'e', g = HS.gate[s];
    if (g.up && !(g.lv && g.hp < HGATE[g.lv].hp)) { put(hGateX(sg), 186, BALANCE_CONFIG.gate.handR, { label: 'lend a hand: the ' + hSideW(sg) + ' gate', ref: 'raise:' + s, hold: 1e9, hand: 'raise:' + s, prog: () => g.b, h: 34, w: 8, act: () => {} }, -12); continue; }   // (before the road's lamp beside it)
    if (!g.lv || g.hp >= HGATE[g.lv].hp) continue; const M = HGATE[g.lv].hp, lack = HS.stock.wood < 1 + hKeep('wood') && g.hp % 20 < 1;
    put(hGateX(sg), 186, BALANCE_CONFIG.gate.handR, { label: 'mend the ' + hSideW(sg) + ' gate' + (lack ? ': no wood to spare' : ''), ref: g, hold: lack ? 0 : 1e9, hand: lack ? null : 'gate:' + s, prog: () => g.hp / M, h: 34, w: 8, grey: lack ? 1 : 0, why: 1, act: () => { if (lack) sfx('deny'); } }, -6);
  }
}
// once a tick: the warden's hands at a gate mend gate.handMend of it a second, a piece of wood for every twenty as ever
// (7-raids.js hGateMendStep, which notes the wood: 90-flow.js), with a knock and chips now and then
function hGateHandTick() {
  for (const s of ['w', 'e']) {
    if (!hGateHand(s) || hRaidOn()) continue; const g = HS.gate[s]; if (!g.lv || g.hp >= HGATE[g.lv].hp) continue;
    HGM.acc += HGATE[g.lv].hp * BALANCE_CONFIG.gate.handMend / 60;
    while (HGM.acc >= 1) { HGM.acc--; if (!hGateMendStep(s)) { HGM.acc = 0; break; } }
    if (++HGM.t % 30 === 0) { const sg = s === 'w' ? -1 : 1, x = hGateX(sg); hFeelChipsOf(x - sg * 3, 174 + (HGM.t % 4) * 6, 'wood', 3); sfx(HGM.t % 90 ? 'thud' : 'saw', 120); }
    return;
  }
  HGM.acc = 0;
}
// (8.7) a gate laid out goes up by hand (7-raids.js hGateLay): the folk at it (42-townlife.js hRaise, counted the tick
// before) at the builders' pace, and the warden by it on their feet, half again with E held, as at a blueprint. Never
// quicker than gate.least seconds, however many are at it; nothing while a raid is on. It stands at 1 (hGateDone)
const HGB = { at: { w: 0, e: 0 }, atN: { w: 0, e: 0 }, t: 0 };
const hGateGoing = () => !!HS && (HS.gate.w.up > 0 || HS.gate.e.up > 0);
const hGateRaiseHand = s => { const A = HWD.act, u = HU.cmd; return !!(A && A.hand === 'raise:' + s && u && u.st === 'idle' && !HWD.fall); };
function hGateWardenBy(sg) { const u = HU.cmd; return !!(u && !u.dead && u.st !== 'down' && !HWD.fall && hypot(u.x - hGateX(sg), u.y - 186) <= BALANCE_CONFIG.gate.handR); }
function hGateRaiseTick() {
  HGB.at = HGB.atN; HGB.atN = { w: 0, e: 0 }; if (!HS || hRaidOn()) return; const B = BALANCE_CONFIG.gate, W = BALANCE_CONFIG.build.work;
  for (const sg of [-1, 1]) {
    const s = sg < 0 ? 'w' : 'e', g = HS.gate[s]; if (!g.up || !B.build[g.up]) continue; const wd = hGateWardenBy(sg), k = (hCrewK(HGB.at[s], false) * hCrewPace() + (wd ? W.warden : 0)) * hTreeBuildK() * (wd && hGateRaiseHand(s) ? W.hand : 1); if (k <= 0) continue;
    g.b = min(1, g.b + min(k / (hCrewFull() * B.build[g.up] * 60), 1 / (B.least * 60)));
    if (wd && ++HGB.t % 34 === 0) { const u = HU.cmd; hFeelChipsOf(u.x + (u.x < hGateX(sg) ? 8 : -8), u.y - 8, 'wood', 2); sfx(HGB.t % 68 ? 'thud' : 'saw', 120); }
    if (g.b >= 1) hGateDone(sg);
  }
}
// over a gate being mended: MENDING and how much of it stands, or what holds the mending (not while it is being hacked
// at: its bar says enough then); over one going up, GOING UP and how far. Over everything, after the night (14-view.js hOverDraw)
function hGateMendDraw(c, x0, x1) {
  if (!HS || hRaidOn()) return;
  for (const sg of [-1, 1]) {   // (8.7)
    const s = sg < 0 ? 'w' : 'e', g = HS.gate[s], x = round(hGateX(sg)); if (!g.up || g.lv && g.hp < HGATE[g.lv].hp || x < x0 - 60 || x > x1 + 60) continue;
    const pr = !!HWD.near && HWD.near.ref === 'raise:' + s; if (!pr) { c.fillStyle = INK; c.fillRect(x - 11, 142, 22, 3); c.fillStyle = HUI.gold; c.fillRect(x - 10, 143, max(1, round(20 * g.b)), 1); }
    textC(c, 'GOING UP ' + floor(g.b * 100) + '%', x, pr ? 125 : 132, HUI.gold, 1, textS);
  }
  if (!hWallLv()) return;
  for (const sg of [-1, 1]) {
    const s = sg < 0 ? 'w' : 'e', M = hGateMendNow(s), x = round(hGateX(sg)); if (!M || M.k === 'struck' || x < x0 - 60 || x > x1 + 60) continue;
    const g = HS.gate[s], lab = M.on ? 'MENDING ' + M.pct + '%' : 'MENDING WAITS: ' + (M.k === 'wood' ? 'NO WOOD' : 'FOES NEAR'), pr = !!HWD.near && HWD.near.ref === g;   // (pr: the warden's prompt is over it, with its own bar: the words go above it)
    if (!pr) { c.fillStyle = INK; c.fillRect(x - 11, 142, 22, 3); c.fillStyle = M.on ? '#7ddc6f' : '#ffd35a'; c.fillRect(x - 10, 143, max(1, round(20 * g.hp / HGATE[g.lv].hp)), 1); }
    textC(c, lab, x, pr ? 125 : 132, M.on ? '#7ddc6f' : '#ff9a8a', 1, textS);
  }
}
// its tip's lines (8-panels.js, a gate under the pointer), and its card's (7-raids.js hCardGate)
function hGateTipLines(sg) {
  const M = hGateMendNow(sg < 0 ? 'w' : 'e'); if (!M) return [];
  return [['MENDING ' + M.pct + '%' + (M.down ? ': hung again at 25%' : ''), M.on ? '#7ddc6f' : '#ffb070'], [M.on ? (M.hand ? 'your own hands at it' : 'out of the wood store, a piece for every 20') : HGATE_WHY[M.k], M.on ? HUI.dim : '#ff9a8a'],
    ...(M.mw ? [[M.mw + ' wood taken for it so far', HUI.dim]] : []), ['hold ' + hKeyE() + ' at it to mend it faster', HUI.mute]];
}

// ---------------- TOWN > GOING UP ----------------
// everything laid out and not yet standing, in the order it goes up: the first few at once (the lodge says how many), the
// rest waiting their turn. SOONER and LATER move one along the line (35-ledger.js hLedTown)
function hTownQueue(c, x, y, w, h) {
  const S = HS, q = hQueue(), N = hSitesN(), lv = hLodgeLv(), B = BALANCE_CONFIG.work.builders;
  const hs = q.length ? q.length + ' going up, the first ' + min(N, q.length) + ' at once' : 'nothing going up'; drawText(c, hs, x + 2, y, HUI.dim);
  { const s = lv ? HB.lodge.lv[lv - 1].n.toLowerCase() + ': ' + N + ' at once, ' + hWorkKeep() + ' builders kept' : "a carpenter's hut would raise " + B.sites[1] + ' at once', room = w - textW(hs) - 16; if (room > 40) drawText(c, fitText(s, room), x + w - 2 - min(textW(s), room), y, lv ? HUI.gold : HUI.mute); }
  const iy = y + 12, ih = h - 12; hPlate(c, x, iy, w, ih, 'inset');
  if (!q.length) { wrapText('Nothing is going up. Lay a building out from BUILD' + hKeyAfter('build') + ': it joins the end of this line, and the first ' + N + ' of it go up at once.', w - 24).forEach((l, i) => drawText(c, l, x + 8, iy + 8 + i * 10, HUI.dim)); return; }
  const rh = 25, rows = max(1, floor((ih - 16) / rh)), top = clamp(UI.scroll | 0, 0, max(0, q.length - rows)), bw = 44; UI.scroll = top;
  q.slice(top, top + rows).forEach((key, j) => {
    const i = top + j, L = S.lots[key], Nx = hNext(L), yy = iy + 4 + j * rh, act = i < N, [ws, wc] = hSiteWord(key), nx = x + 42, room = w - 42 - bw * 2 - 18;
    if (act) { c.fillStyle = 'rgba(255,211,90,.06)'; c.fillRect(x + 1, yy - 2, w - 2, rh - 1); c.fillStyle = HUI.gold; c.fillRect(x + 1, yy - 2, 1, rh - 1); }
    else if (j & 1) { c.fillStyle = 'rgba(255,236,200,.035)'; c.fillRect(x + 1, yy - 2, w - 2, rh - 1); }
    drawText(c, String(i + 1), x + 5, yy + 7, act ? HUI.gold : HUI.mute); hThumb(c, hearthSprite(L.k, L.lv + 1, L.seed), x + 14, yy - 1, 24, rh - 4);
    const pc = round(L.b * 100) + '%', pw = textW(pc); textS(c, fitText(Nx.n, room - pw - 44), nx, yy + 1, act ? HUI.gold : HUI.text);
    hBar(c, nx + room - pw - 40, yy + 3, 34, 3, L.b, act ? HUI.gold : '#8a86a0'); drawText(c, pc, nx + room - pw, yy + 1, HUI.dim);
    drawText(c, fitText(ws, room), nx, yy + 11, wc);
    hBtn(c, x + w - bw * 2 - 8, yy + 2, bw, 15, 'SOONER', () => hQueueMove(key, -1), { off: i === 0, tag: 'btn:sooner ' + (i + 1), tip: [['SOONER', HUI.gold, HUI_IC.up], ['one place nearer the head of the line: the first ' + N + ' go up at once', HUI.dim]] });
    hBtn(c, x + w - bw - 4, yy + 2, bw, 15, 'LATER', () => hQueueMove(key, 1), { off: i === q.length - 1, tag: 'btn:later ' + (i + 1), tip: [['LATER', HUI.gold], ['one place further back: what is begun keeps what it has', HUI.dim]] });
    if (inR(x + 1, yy - 2, w - bw * 2 - 12, rh - 1)) TOWN.tip = hSiteTip(key);
  });
  drawText(c, q.length > rows ? (top + 1) + ' to ' + min(q.length, top + rows) + ' of ' + q.length + '  (' + pwheel() + ')' : 'the first ' + N + ' go up at once; the rest wait their turn. after dark, only where a lamp lights them', x + 4, iy + ih - 11, HUI.mute);
}
// on a building's card while it goes up: SOONER, and the whole line (8-panels.js hCardLot)
function hQueueBtns(c, x, y, room, key) {
  const q = hQueue(), i = q.indexOf(key), a = textW('SOONER') + 14, b = textW('GOING UP') + 26; if (room < a + b + 4 || q.length < 2) { if (room >= b) hBtn(c, x, y, b, 15, 'GOING UP', () => hLedger('town', 'queue'), { icon: HUI_IC.hammer, tag: 'btn:queue' }); return; }
  hBtn(c, x, y, a, 15, 'SOONER', () => hQueueMove(key, -1), { off: i <= 0, tag: 'btn:queue sooner', tip: [['SOONER', HUI.gold, HUI_IC.up], ['one place nearer the head of the line: the first ' + hSitesN() + ' go up at once', HUI.dim]] });
  hBtn(c, x + a + 4, y, b, 15, 'GOING UP', () => hLedger('town', 'queue'), { icon: HUI_IC.hammer, tag: 'btn:queue', tip: [['GOING UP', HUI.gold, HUI_IC.hammer], ['the whole line, in the order it goes up (TOWN)', HUI.dim]] });
}

// ---------------- the lodge's pictures ----------------
// a carpenter's hut of planks with a sawhorse and a stack of boards; a timber lodge with wide doors under a hoist, dressed
// stone and planks in its yard; a master builders' hall of stone and timber, a crane in its yard with a stone on its rope
HDRAW.lodge = function (K, lv, o) {
  const { rc, px } = K, Wd = HPAL.wood, I = HPAL.iron, Bk = ['#6f6650', '#9a8f78', '#c9bfa6', '#e6dcc4', '#f4ecd8', '#fff8e6'];
  const horse = (x, y) => { for (const [a, b] of [[0, 3], [6, 3], [10, 13], [16, 13]]) K.line(x + a, y, x + b, y - 6, Wd[a === 6 || a === 16 ? 2 : 3]); rc(x - 1, y - 9, 19, 3, Wd[3]); rc(x - 1, y - 9, 19, 1, Wd[5]); rc(x - 1, y - 7, 19, 1, Wd[1]); rc(x - 2, y - 9, 1, 3, Wd[4]); px(x - 2, y - 8, Wd[5]); };
  const boards = (x, y, n, w) => { for (let r = 0; r < n; r++) { const xx = x + (r & 1); rc(xx, y - r * 2 - 1, w, 2, Wd[3 + (r & 1)]); rc(xx, y - r * 2 - 1, w, 1, Wd[5]); px(xx + w - 1, y - r * 2, Wd[1]); } };
  const block = (x, y, w, h) => { rc(x, y - h + 1, w, h, Bk[3]); rc(x, y - h + 1, w, 1, Bk[5]); rc(x, y - h + 1, 1, h, Bk[4]); rc(x + w - 1, y - h + 2, 1, h - 1, Bk[1]); rc(x + 1, y, w - 1, 1, Bk[1]); };
  const ladder = (x, y, h) => { K.line(x, y, x - 3, y - h, Wd[4]); K.line(x + 4, y, x + 1, y - h, Wd[2]); for (let k = 3; k < h - 1; k += 4) rc(x - round(3 * k / h) + 1, y - k, 3, 1, Wd[3]); };
  const hammer = [[1, 0, I[4]], [2, 0, I[4]], [3, 0, I[4]], [4, 0, I[3]], [2, 1, I[4]], [3, 1, Wd[4]], [3, 2, Wd[4]], [3, 3, Wd[3]], [3, 4, Wd[3]]];
  if (lv <= 1) {
    K.begin(58, 34); const by = 33, x0 = 3, w = 24, wy = by - 16;
    K.plank(x0, wy, w, 17); rc(x0 + 7, by - 11, 9, 11, '#1d1622'); rc(x0 + 8, by - 5, 7, 2, Wd[2]); rc(x0 + 8, by - 5, 7, 1, Wd[4]); rc(x0 + 6, by - 12, 11, 1, Wd[1]); o.door = x0 + 11;
    K.lit(x0, wy, w, 17); K.roof(x0 - 3, wy - 8, w + 6, 9, 'wood', 3); K.sign(x0 + w - 7, wy + 1, hammer);
    ladder(x0 + w + 4, by, 19); horse(x0 + w + 13, by); boards(x0 + w + 10, by - 1, 2, 14);
    K.lantern(x0 + 2, by - 13); K.tuft(0, by); K.tuft(55, by); return;
  }
  if (lv === 2) {
    K.begin(66, 48); const by = 47, x0 = 3, w = 38, wallH = 18, wy = by - wallH - 3;
    K.stone(x0, by - 3, w, 4); K.daub(x0, wy, w, wallH); const xs = K.frame(x0, wy, w, wallH, 3);
    K.door(x0 + 13, by - 15, 11, 12, { two: true }); K.win(xs[2] + 4, wy + 5, 5, 5); K.win(x0 + 4, wy + 5, 4, 5);
    K.lit(x0, wy, w, wallH + 3); K.chim(x0 + 4, wy - 20, 4, 10); K.roof(x0 - 3, wy - 14, w + 6, 15, 'tile', 4);
    // the hoist over the doors: a beam out from under the eave, its block, the rope and its hook
    rc(x0 + 11, wy + 1, 16, 2, Wd[2]); rc(x0 + 11, wy + 1, 16, 1, Wd[4]); rc(x0 + 25, wy + 3, 3, 2, I[2]); px(x0 + 26, wy + 3, I[4]); rc(x0 + 26, wy + 5, 1, 3, HPAL.cloth[3]); rc(x0 + 26, wy + 8, 1, 2, I[3]); px(x0 + 27, wy + 9, I[3]);
    ladder(x0 + w + 3, by, 22); boards(x0 + w + 6, by, 4, 15); block(x0 + w + 8, by - 8, 6, 5); block(x0 + w + 14, by - 8, 6, 5); block(x0 + w + 11, by - 13, 6, 5);
    K.lantern(x0 + 9, by - 14); K.tuft(0, by); K.tuft(62, by); return;
  }
  K.begin(72, 64); const by = 63, x0 = 3, w = 42, gH = 18, uH = 15, gy = by - gH, uy = gy - uH;
  K.stone(x0 + 1, gy, w - 2, gH + 1, HPAL.stone, true); K.lit(x0 + 1, gy, w - 2, gH);
  K.door(x0 + 15, by - 14, 12, 14, { two: true }); K.win(x0 + 5, gy + 5, 5, 6); K.win(x0 + w - 11, gy + 5, 5, 6); K.sign(x0 + 18, gy - 1, hammer);
  K.daub(x0 - 1, uy, w + 2, uH); const xs = K.frame(x0 - 1, uy, w + 2, uH, 4); for (const i of [0, 1, 2, 3]) K.win(xs[i] + 4, uy + 4, 4, 5);
  K.lit(x0 - 1, uy, w + 2, uH); K.chim(x0 + w - 9, uy - 22, 5, 14, HPAL.brick, true); K.roof(x0 - 4, uy - 16, w + 8, 17, 'slate', 5);
  // the crane: a mast, a jib braced off it, the rope and a stone swinging on it; blocks at its foot
  const cx = x0 + w + 6; K.post(cx, by, 42, Wd, 3); K.line(cx + 1, by - 40, cx + 17, by - 44, Wd[3], 2); K.line(cx + 2, by - 28, cx + 12, by - 42, Wd[2]); rc(cx - 1, by - 43, 5, 2, I[2]);
  rc(cx + 16, by - 43, 1, 22, HPAL.cloth[3]); block(cx + 13, by - 16, 7, 5); block(cx + 2, by, 7, 5); block(cx + 9, by, 7, 5); block(cx + 5, by - 5, 7, 5);
  K.lantern(x0 + 11, by - 13); K.tuft(0, by); K.tuft(68, by);
};
