// ============================================================
//  THE HEARTH: a fall, and the waking after it. Never into a fight.
//  A warden who goes down is carried off the field and wakes, half mended, at a place chosen for being safe:
//    away from home   by a lit waystone or at a place of theirs, but only one the fall was close to (inside the
//                     stone's own safe ground), nearer than the hearth, with nothing hostile still held beside it
//    at home          by the fire, if nothing that means harm is within fall.safeR of it; with raiders in the town,
//                     inside the keep (HWD.in: unseen and untouched until they step out, or it is over); with no keep,
//                     at the healer's door, a home's, the end of the street, or clear of the town on its far side
//  Before they wake, every wild thing in the town is driven off (a pack goes back to its den, a husk slinks away),
//  and for fall.grace ticks afterwards nothing can harm them and nothing may choose them (it ends if they strike).
//  A fall moves neither the clock nor the day (1-hearth.js: the one calendar). What it costs is one thing, once a
//  day: the warden is WEARY until the next dawn (fall.weary). The pack still lies where they fell.
//  In a raid, a second fall stops the day and asks: pay them off, hide and let them take what they want, or fight
//  on. After that a fall wakes them hidden in the trees, and the raid runs to its end without them.
//  The way home (hReturnHome): a few moments on the road and a little of the town's food, from anywhere, raid or
//  no raid, so long as nothing is at them. The pause menu's RETURN TO THE HEARTH, the raid's strip and the card
//  that follows a waking far from home all call it.
//    hCmdWake       the waking (15-warden.js calls hFallTick while the warden lies there)
//    hWakePick      where: { k, x, y, in }      hFoeDistAt   how near the nearest thing that means harm is to a point
//    hFoeAware      whether anything near knows the warden is there (an idle garrison behind its walls does not)
//    hWakeHud       what the HUD says of all this (8-panels.js)
// ============================================================

// ---------------- who is near ----------------
// how near the nearest thing that means harm stands to a point: R, if nothing is nearer than that. (what has been sent
// off but is still on its way out counts; a truce's people, the calm and the hunted do not)
function hFoeDistAt(x, y, R, raidOnly) {
  let bd = R;
  hNear(x, y, R, o => { if (!hAlive(o) || o.team === 0 || o.prey || o.onlineRemote || (o.calm && !o.slink) || HU.truce[o.team] || (raidOnly && !o.raid)) return; const d = hypot(o.x - x, o.y - y); if (d < bd) bd = d; });
  return bd;
}
// whether anything within R knows the warden is there, or is on its way to them: what has chosen them, what stands
// right beside them, a band that has seen someone of theirs, anything alone and hunting. A garrison idling behind its
// walls, which has seen nobody, is not that
const HAWARE = ['form', 'skirmish', 'advance', 'charge', 'hunt', 'mad'];   // (a band's states once it has seen someone and means to do something about it: 16-squads.js, 17-sites.js)
function hFoeAware(u, R) {
  if (HU.t - (u.hurtT === undefined ? -999 : u.hurtT) < 180) return true; let hit = false;   // (never hurt yet: not three seconds ago, as the first moments after loading would have it)
  hNear(u.x, u.y, R, o => {
    if (hit || o === u || !hAlive(o)) return; const d = hDist(u, o); if (d > R || o.flee > 0 && d > 70 || !hHostile(u, o, d) || hWayQuietSpare(o, u)) return; const q = o.sq;   // (one that would let you by on the quiet road is not aware of you: 49-wayside.js; and one running from you, well off, means you nothing)
    if (o.tgt === u || o.atkT === u || d < 70 || (!q ? !o.slink : q.wb ? HAWARE.includes(q.wb.st) || q.ord === 'charge' : q.fn > 0)) hit = true;
  });
  return hit;
}
const hDirWord = (dx, dy) => ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'][((round(atan2(dy, dx) / (PI / 4)) % 8) + 8) % 8];
const hPaces = d => { const n = round(d / 10) * 10; return n >= 1000 ? floor(n / 1000) + ',' + String(n % 1000).padStart(3, '0') : String(n); };
// how far the warden is from the fire
const hFromHome = u => hypot(u.x - hMid(), u.y - HPLAN.fire);

// ---------------- where to wake ----------------
// open ground round a point, between r0 and r1 of it, with nothing that means harm within fall.safeR: the best by `score`
// (the further from them and the nearer the middle, the better; want(p) adds to it). With `any`, the furthest from them
// there is, clear or not
function hWakeRing(cx, cy, r0, r1, want, any) {
  const F = BALANCE_CONFIG.fall; let best = null, bs = -1e9;
  for (let r = r0; r <= r1; r += 60) for (let k = 0; k < 16; k++) {
    const a = k * PI / 8 + r * .013, p = hWayFreeAt(cx + cos(a) * r, cy + sin(a) * r * .8, 6); if (!p) continue;
    const fd = hFoeDistAt(p[0], p[1], 640); if (!any && fd < F.safeR) continue;
    const s = any ? fd : fd - r * .5 + (want ? want(p) : 0); if (s > bs) { bs = s; best = p; }
  }
  return best;
}
// a place of yours near where you fell (an outpost, a hall you took): nearer than the hearth, and quiet
function hPostWakeAt(x, y, dHome) {
  const T = BALANCE_CONFIG.travel.stone, F = BALANCE_CONFIG.fall; let best = null, bd = min(T.safe, dHome);
  for (const s of HC.sites) { const L = HS.land[s.id]; if (!L || !L.own || abs(s.x - x) > bd || abs(s.y - y) > bd) continue; const d = hypot(s.x - x, s.y - y); if (d < bd) { bd = d; best = s; } }
  if (!best) return null; const a = hTravelSiteAt(best), p = hWayFreeAt(a[0], a[1]) || a;
  return hFoeDistAt(p[0], p[1], F.safeR) >= F.safeR ? { k: 'post', x: p[0], y: p[1], s: best } : null;
}
// away from home: the coven's camp (which is home, wherever it stands), a lit waystone, a place of yours. Or null: home
function hWakeFar(fx, fy) {
  const F = BALANCE_CONFIG.fall, dHome = hypot(fx - hMid(), fy - HPLAN.fire);
  const cp = hCampWakeAt(fx, fy); if (cp) { if (hFoeDistAt(cp[0], cp[1], F.safeR) >= F.safeR) return { k: 'camp', x: cp[0], y: cp[1] }; const p = hWakeRing(cp[0], cp[1], 120, 540) || hWakeRing(cp[0], cp[1], 120, 540, null, true) || cp; return { k: 'clear', x: p[0], y: p[1], camp: 1 }; }
  if (!HC.way) return null;
  const ws = hWayWakeAt(fx, fy, dHome); if (ws && hFoeDistAt(ws[0], ws[1], F.safeR) >= F.safeR) return { k: 'stone', x: ws[0], y: ws[1], s: ws.s };
  return hPostWakeAt(fx, fy, dHome);
}
// at home. o.hide: in the trees outside the town, unseen (a choice made, or a third fall in one raid)
function hWakeHome(o = {}) {
  const S = HS, F = BALANCE_CONFIG.fall, mid = hMid(), half = hTownHalf(), safe = (x, y) => hFoeDistAt(x, y, F.safeR) >= F.safeR;
  if (o.hide) { const p = hWakeRing(mid, 184, half + 240, half + 560, q => hKindAt(q[0], q[1]) === HK.wood ? 160 : 0); if (p) return { k: 'hide', x: p[0], y: p[1] }; }
  // with raiders in the town, or anything at all by the fire: inside the keep, where everyone else already is
  const hx = mid + 16, hy = HPLAN.fire + 14, hot = !safe(hx, hy);
  if (hKeepOpen() && (hot || hRaidOn())) { const d = hLotAt(HKEEP), p = hWayFreeAt(d[0], d[1] + 6) || [d[0], d[1] + 6]; return { k: 'keep', x: p[0], y: p[1], in: 1 }; }
  if (!hot) return { k: 'fire', x: hx, y: hy };
  // no keep to go into: the healer's door, a home's, the ends of the street: the first with nobody near it
  const doors = []; for (const key in S.lots) { const L = S.lots[key]; if (L.lv < 1 || L.fire || key === HKEEP || hKeyRow(key) !== 'n' || !(L.k === 'healer' || L.k === 'house')) continue; const d = hHomeDoor(key); doors.push({ k: L.k === 'healer' ? 'healer' : 'door', x: d[0], y: d[1] + 6, d: (L.k === 'healer' ? -1e4 : 0) + hypot(d[0] - hx, d[1] - hy) }); }
  doors.sort((a, b) => a.d - b.d);
  for (const sx of [-1, 1]) doors.push({ k: 'street', x: mid + sx * half * .8, y: HPLAN.walk });
  for (const D of doors) { const p = hWayFreeAt(D.x, D.y); if (p && safe(p[0], p[1])) return { k: D.k, x: p[0], y: p[1] }; }
  // nowhere in the town: clear of it, on whichever side they are not
  const p = hWakeRing(mid, 184, 140, half + 560); if (p) return { k: 'clear', x: p[0], y: p[1] };
  // nowhere at all is clear (it should not come to this): as far from them as there is, and they are moved back from it
  const q = hWakeRing(mid, 184, 140, half + 560, null, true) || [hx, hy]; return { k: 'clear', x: q[0], y: q[1], hot: 1 };
}
// where the warden wakes, having fallen at (fx, fy). o.home: at home whatever is nearer (the road home asks); o.hide
function hWakePick(fx, fy, o = {}) { return (!o.home && !o.hide && hWakeFar(fx, fy)) || hWakeHome(o); }

// ---------------- clearing the way ----------------
// one that came in out of the dark alone: it turns and goes, and is gone once nobody is looking (or soon enough anyway)
function hSlinkBrain(u) {
  const a = atan2(u.y - HPLAN.fire, u.x - hMid()); hWalkTo(u, u.x + cos(a) * 80, u.y + sin(a) * 80, 1.15);
  if (HU.t - u.slink > 240 && (!u.onScreen || HU.t - u.slink > 1500)) u.gone = true;
}
function hSlink(u) { if (u.slink) return; u.slink = HU.t; u.calm = 1; u.tgt = null; u.atkT = null; u.flee = 0; u.brain = hSlinkBrain; }
// a band of the wild: back to where it lives, or off into the trees for good
function hWildOff(q) {
  const W = q.wb, U = q.units.filter(hAlive);
  if (q.brain === hPackMind && !W.post) { W.st = 'gone'; W.t0 = HQ.t; q.home = null; for (const u of U) u.flee = 400; }
  else if (q.brain === hPackMind || q.brain === hHerdMind) hCalmDown(q);
  else if (q.brain === hWarband && W.post) { W.st = 'home'; W.t0 = HQ.t; q.form = 'column'; q.key = ''; q.tgt = null; hSquadGo(q, W.post[0], W.post[1], W.post[2]); }
  else for (const u of U) hSlink(u);
  for (const u of U) { u.tgt = null; u.atkT = null; }
}
// every wild thing in the town (at home), or within R of a point: driven off. Not a raid's people, nor a blood moon's:
// those have come for the town, and are not to be shooed. Returns how many were sent
function hWildOffNear(x, y, R, town) {
  const seen = new Set(); let n = 0;
  for (const o of HU.list) {
    if (!hAlive(o) || o.team === 0 || o.calm || o.prey || o.raid || o.moon || o.boss || o.onlineRemote || HU.truce[o.team]) continue;
    if (!(hypot(o.x - x, o.y - y) < R || (town && hClaimGap(o.x, o.y) < 70))) continue;
    n++; const q = o.sq; if (q && q.wb) { if (!seen.has(q)) { seen.add(q); hWildOff(q); } } else hSlink(o);
  }
  return n;
}
// whoever of a raid (or anything else that would not go) is still nearer than fall.clearR to where the warden wakes:
// moved back from it. Only where nowhere at all was clear (W.hot): hWakePick does not choose such a place while there is
// any other
function hWakeShove(W) {
  const F = BALANCE_CONFIG.fall, R = F.clearR + 40;
  for (const o of HU.list) {
    if (!hAlive(o) || o.team === 0 || o.calm || o.prey || o.onlineRemote) continue; const d = hypot(o.x - W.x, o.y - W.y); if (d >= F.clearR) continue;
    const a = d > 1 ? atan2(o.y - W.y, o.x - W.x) : o.id * 2.4, p = hWayFreeAt(W.x + cos(a) * R, W.y + sin(a) * R); if (!p) continue;
    o.x = o.px = p[0]; o.y = o.py = p[1]; o.tgt = null; o.atkT = null; o.path = null; if (o.st === 'wind') { o.st = 'idle'; o.cd = 20; }
  }
}
// nothing can harm the warden, and nothing may choose them, for n ticks (12-units.js: hHostile reads safeT, hHit reads inv)
function hGrace(n) { const u = HU.cmd; u.inv = max(u.inv | 0, n); u.safeT = max(u.safeT | 0, HU.t + n); for (const o of HU.list) { if (o.tgt === u) o.tgt = null; if (o.atkT === u) o.atkT = null; } }
// whoever follows the warden comes with them (the road, and the waking): squads set to FOLLOW, emberkin, the beast at heel
function hBring(x, y, kinOnly) {
  const S = HS, u = HU.cmd; let i = 0;
  const bring = w => { const a = ++i * 2.4, s = hWayFreeAt(x + cos(a) * (18 + i * 3), y + sin(a) * (12 + i * 2)) || [x, y]; w.x = w.px = w.sx = s[0]; w.y = w.py = w.sy = s[1]; w.path = null; w.tgt = null; w.flee = 0; };
  if (!kinOnly) for (let j = 0; j < 4; j++) { const q = HARMY.q[j]; if (!q || !S.sq[j] || S.sq[j].o !== 'follow' || !hSqMine(j)) continue; for (const w of q.units) if (hAlive(w)) bring(w); q.goal = null; q.path = null; q.ax = q.cx = x; q.ay = q.cy = y; q.key = ''; }
  for (const w of HU.list) if (w !== u && w.team === 0 && hAlive(w) && (w.kin || w.role === 'heel')) bring(w);
  return i;
}

// ---------------- weary: what a fall costs ----------------
const hWearyOn = () => !!HS && HS.weary >= hTownDay();
const hWearyK = k => hWearyOn() ? 1 - (1 - BALANCE_CONFIG.fall.weary[k]) * hDiffK('fall') : 1;   // (less lost on EASY, more on HARD: 73-difficulty.js)
// (once a day: a second fall before dawn adds nothing. Returns true if this fall is the one that laid it on)
function hWeary() { const S = HS, d = hTownDay(); if (S.weary >= d) return false; S.weary = d; G.dirty = true; return true; }
// the mark of it, in the plate of the warden's own wounds, at the right end of the row of the pack (8-panels.js: hVitals).
// It stood over that plate once, on whatever was there: the squads at a desk, the top bar on a phone. xr: where it ends
const hWearyW = () => hWearyOn() ? textW('WEARY') + 6 : 0;   // (the room it takes in that row: what is carried is listed short of it)
function hWearyTag(c, xr, y) {
  if (!hWearyOn()) return; const s = 'WEARY', w = textW(s);
  drawText(c, s, xr - w, y, '#ffb38a');
  if (inR(xr - w - 2, y - 2, w + 4, 11)) TOWN.tip = [['WEARY', '#ffb38a', HUI_IC.bolt], ['you fell today. until dawn your breath comes back slower, and you run a little slower', HUI.paper], ['a second fall before dawn costs nothing more', HUI.dim]];
}

// ---------------- the fall ----------------
// the warden has just gone down (15-warden.js: hCmdFall). What is kept of it: where, to what, and whether it was in a raid
function hFallNote(u, by) {
  const S = HS, R = S.raid; HWD.fellAt = [u.x, u.y]; HWD.wait = 0; HWD.wantHome = 0; HWD.fellT = HU.t; S.falls = (S.falls | 0) + 1;
  if (R && R.st === 'on' && ((by && by.raid === R) || hClaimGap(u.x, u.y) < 320)) R.falls = (R.falls | 0) + 1;
  HWD.far = S.fire > 0 && !(R && R.st === 'on') ? hWakeFar(u.x, u.y) : null;   // (they would wake away from home: the card under YOU ARE DOWN offers the hearth instead)
}
// a tick of lying there (15-warden.js: hWardenTick). At the end of it: the waking, or first a choice
// (once the dark has closed, the end of a life is a screen of its own, 63-calm.js hCalmDeath: a hardcore world is gone
// with it; in a normal one its WAKE UP comes back here, to hFallDone)
function hFallTick() {
  if (HWD.wait) { hFallWait(); return; }
  if (UI.open === 'hdead') return;
  HWD.fall++; HWD.fade = min(1, HWD.fall / 80); if (HWD.fall > BALANCE_CONFIG.fall.down) hCalmDeath();
}
function hFallDone() {
  const R = HS.raid;
  if (R && R.st === 'on' && !R.sacked && !R.paid && !R.leaving && R.falls >= 2) {
    if (!R.asked) { R.asked = 1; if (hQuestOn()) { hFallAsk(R); return; } hCmdWake(); return; }   // (with no cards asked, the second fall is FIGHT ON: on your feet again, and the next fall settles it their way. 63-calm.js)
    hRaidHide(R, 'You are dragged out of it and into the trees. They have the town: there is no more to be done for it today.'); return;
  }
  hCmdWake(HWD.wantHome ? { home: 1 } : {});
}
// the choice is on the screen, and the day stands still for it. (Where the day is turned by hand all the same, or the
// card is taken down by something else, or it is over before an answer: they are carried clear, as if they had hidden)
function hFallWait() {
  const A = TOWN.ask, R = HS.raid; if (A && A.fall && R && R.st === 'on' && !R.sacked && !R.paid) return;
  HWD.wait = 0; if (A && A.fall) TOWN.ask = null;
  if (R && R.st === 'on' && !R.sacked && !R.paid) hRaidHide(R); else hCmdWake();
}
const hRaidLeft = R => { let n = 0; for (const u of R.units) if (!u.dead && !u.gone) n++; for (const g of R.groups) if (g.st === 'march') n += g.comp.length; return n; };
const hPayoff = R => { const P = BALANCE_CONFIG.raid.payoff, n = round(P.base + P.per * hRaidLeft(R)); return { food: n, wood: n }; };
function hFallAsk(R) {
  const S = HS, rv = S.rivals[R.ri], P = hPayoff(R), can = hStockN('food') >= P.food && hStockN('wood') >= P.wood, n = hRaidLeft(R), fit = S.army.filter(a => hFit(a) && a.u && hAlive(a.u)).length;
  if (TOWN.ask && TOWN.ask.esc) { const f = TOWN.ask.esc; TOWN.ask = null; f(); }
  HWD.wait = 1;
  TOWN.ask = { title: 'DOWN A SECOND TIME', col: '#ff6b6b', hold: 1, fall: 1, t: 12, opts: [
    ['PAY THEM OFF (' + P.food + ' FOOD, ' + P.wood + ' WOOD)', () => hFallAnswer('pay'), !can, 'the store does not hold that much'],
    ['HIDE, AND LET THEM TAKE IT', () => hFallAnswer('hide')], ['FIGHT ON', () => hFallAnswer('fight')]],
    lines: [rv.n + ' of ' + rv.hold + ' has the better of this: ' + n + ' of them ' + (n === 1 ? 'is' : 'are') + ' still on their feet, and ' + (fit ? fit + ' of yours' + (fit === 1 ? ' is' : ' are') : 'nobody of yours is') + ' fit to fight.',
      'Pay them, and they go home with it and touch nothing else. Hide, and they take a third of the store and put the fire out. Fight on, and the next fall settles it their way.'] };
  sfx('quest', 0);
}
function hFallAnswer(k) {
  const R = HS.raid; HWD.wait = 0; if (!R || R.st !== 'on' || R.sacked) { hCmdWake(); return; }
  if (k === 'pay') hRaidPay(R); else if (k === 'hide') hRaidHide(R); else { hSay('You will not give it up. On your feet, then.', '#ffd9c0'); hCmdWake(); }
}
// they are paid, and go home with it: nothing is sacked, nothing burns
function hRaidPay(R) {
  const S = HS, rv = S.rivals[R.ri], P = hPayoff(R); S.stock.food = max(0, S.stock.food - P.food); S.stock.wood = max(0, S.stock.wood - P.wood); R.paid = P; R.leaving = 1; R.hide = 1;
  for (const g of R.groups) if (g.st === 'march') { g.st = 'out'; R.fled += g.comp.length; }
  for (const q of HQ.list) if (q.raid === R && q.wb) hRaidLeave(q);
  hSay(rv.n + "'s people take " + P.food + ' food and ' + P.wood + ' wood, and turn for the road. Nothing else is touched.', '#ffd35a'); sfx('craft', 0); G.dirty = true;
  hCmdWake({ paid: 1 });
}
// the warden lies low in the trees: the raid has the town, takes what it wants, and goes. It does not look for them
function hRaidHide(R, line) {
  R.hide = 1; hSay(line || 'You lie low in the trees and let them take what they want.', '#ff9a8a'); hCmdWake({ hide: 1 }); G.dirty = true;
}

// ---------------- the waking ----------------
function hCmdWake(o = {}) {
  const u = HU.cmd, S = HS, F = BALANCE_CONFIG.fall, fx = u.x, fy = u.y;
  // what was on your back lies where you fell
  if (hPackN()) { const at = hRiftDropAt(fx, fy) || [fx, fy]; S.drop = { x: round(at[0]), y: round(at[1]), k: 'bundle', seed: 0, pack: S.pack }; S.pack = hPackBlank(); }   // (9.2: a fall inside a rift's ring leaves it at the ring's edge: 84-rifts.js)
  // where: away from home if the fall was close to somewhere of yours out there; else home, with the wild driven out of it first
  let W = o.home || o.hide ? null : hWakeFar(fx, fy);
  if (W) hWildOffNear(W.x, W.y, F.clearR, false);
  else { const n = hWildOffNear(hMid(), HPLAN.fire, F.safeR, true); W = hWakeHome(o); W.off = n; }
  if (W.hot) hWakeShove(W);
  u.x = u.px = W.x; u.y = u.py = W.y; u.st = 'idle'; u.hp = round(u.maxhp * .5); u.stam = 100; u.kx = u.ky = 0; u.flee = 0; u.tgt = null; u.path = null; u.dash = null; u.guard = 0;
  HWD.in = W.in ? { key: HKEEP, calm: 0 } : null; u.hid = W.in ? 1 : 0;
  hGrace(F.grace); hBring(W.x, W.y, true);
  HWD.fall = -80; HWD.wait = 0; HWD.far = null; HWD.wantHome = 0; HWD.wakeT = HU.t; HWD.woke = W; HWD.act = null; TOWN.snap = 1; TOWN.cmdv = false;
  if (typeof hArmyRecall === 'function') hArmyRecall();   // (the squads come home after every fall, wherever you wake: 6-army.js)
  const weary = hWeary(), cost = weary ? 'you are weary until dawn' : '', pack = S.drop ? 'your pack lies ' + hDropWhere() : '', tail = [cost, pack].filter(Boolean).join('. ');
  const dH = hFromHome(u), way = hWay(W.x, W.y) + ' of the fire';
  let text, sub, line;
  if (W.k === 'keep') { text = 'YOU WAKE IN ' + hKeepNm().toUpperCase(); sub = 'they carried you in and barred the door'; line = 'You were carried into ' + hKeepNm() + ', and the door is barred. Nothing can reach you here: hold ' + hKeyE() + ' to step out when you are ready.'; }
  else if (W.k === 'fire') { text = 'YOU WAKE BY THE FIRE'; sub = 'someone carried you home'; line = W.off ? 'You were carried home. What was at you has been driven off with fire and noise.' : 'You were carried home.'; }
  else if (W.k === 'healer' || W.k === 'door') { text = W.k === 'healer' ? "YOU WAKE AT THE HEALER'S DOOR" : 'YOU WAKE IN A DOORWAY'; sub = 'out of their sight, ' + way; line = 'You were dragged into a doorway, ' + way + ', out of sight of them.'; }
  else if (W.k === 'hide') { text = 'YOU LIE LOW IN THE TREES'; sub = 'unseen, ' + way + '. they will not look for you'; line = ''; }
  else if (W.k === 'stone') { const nm = HC.regs[W.s.reg].name; text = 'YOU WAKE BY THE WAYSTONE'; sub = 'the waystone of ' + nm + ', ' + hPaces(dH) + ' paces from home'; line = 'Someone dragged you to the waystone of ' + nm + ' and kept its fire: ' + hPaces(dH) + ' paces from home.'; }
  else if (W.k === 'post') { const nm = hSiteName(W.s); text = 'YOU WAKE AT ' + nm.toUpperCase(); sub = hPaces(dH) + ' paces from home'; line = 'Your people at ' + nm + ' took you in: ' + hPaces(dH) + ' paces from home.'; }
  else if (W.k === 'camp') { text = 'YOU WAKE IN THE CAMP'; sub = 'someone kept its fire for you'; line = 'You were carried back to the camp.'; }
  else { text = 'YOU WAKE CLEAR OF THEM'; sub = 'dragged clear, ' + way; line = 'You were dragged clear of them: you are ' + way + '.'; }
  if (o.paid) line = '';
  G.banner = { text, sub: sub + (tail ? '. ' + tail : ''), t: 0 };
  if (line) hChron(line + (pack ? ' What you had on your back is still out there, ' + hDropWhere() + '.' : ''), '#ff9a8a');   // (6.1: the banner says where you woke and what it cost; the line below says what weariness does, which the banner does not)
  if (weary) hSay('The fall has left you weary: until dawn your breath comes back slower, and you run a little slower.', '#ffb38a');
  // far from home: the way back is offered, there and then
  if ((W.k === 'stone' || W.k === 'post') && S.fire > 0) { HWD.offer = HU.t + F.home.offer; hSay('RETURN TO THE HEARTH (' + hHomeCost() + ' food) takes you home from here: the button under the banner, or the pause menu.', '#ffd9c0'); }
  G.dirty = true;
}

// ---------------- in the keep ----------------
function hStepOut(why) {
  const u = HU.cmd, F = BALANCE_CONFIG.fall; if (!HWD.in) return; HWD.in = null; u.hid = 0; u.safeT = 0; u.inv = 0; hGrace(F.out); HWD.act = null; sfx('ui');
  hSay(why === 'over' ? 'It is quiet outside. You step out of ' + hKeepNm() + '.' : why === 'fire' ? cap1(hKeepNm()) + ' is alight: you are out of it, with everyone else.' : 'You unbar the door and step out.', why === 'fire' ? '#ff6b6b' : '#ffd9c0');
}
// (15-warden.js: hNearScan asks) what can be done from inside: only stepping out. It says who is by the door
function hIndoorsNear() {
  const u = HU.cmd, F = BALANCE_CONFIG.fall; let n = 0; hNear(u.x, u.y, F.safeR, o => { if (hAlive(o) && o.team !== 0 && !o.calm && !o.prey && !HU.truce[o.team] && hDist(u, o) < F.safeR) n++; });
  return { x: u.x, y: u.y, h: 30, label: n ? 'step out (' + n + (n === 1 ? ' of them is' : ' of them are') + ' near the door)' : 'step out of ' + hKeepNm(), ref: 'keepdoor', hold: 40, act: () => { hStepOut(); } };
}
function hIndoorsTick(u) {
  const I = HWD.in, F = BALANCE_CONFIG.fall; u.inv = max(u.inv, 3); u.safeT = max(u.safeT | 0, HU.t + 3); u.hid = 1; u.guard = 0;
  if (HU.t % 10 === 0 && u.hp < u.maxhp) u.hp = min(u.maxhp, u.hp + 1.5);   // (the keep's own fire: as by the hearth)
  if (!hKeepOpen()) { hStepOut('fire'); return; }
  if (HU.t % 30) return;
  if (!hRaidOn() && hFoeDistAt(u.x, u.y, F.safeR) >= F.safeR) { I.calm += 30; if (I.calm >= 180) hStepOut('over'); } else I.calm = 0;
}

// ---------------- the way home ----------------
const hHomeFood = () => max(1, round(BALANCE_CONFIG.fall.home.food * hDiffK('fall')));   // (what the road home takes: 73-difficulty.js)
const hHomeCost = () => { const H = BALANCE_CONFIG.fall.home, u = HU.cmd; return !u || hFromHome(u) <= H.free ? 0 : min(hHomeFood(), floor(HS.stock.food)); };
// why the way home cannot be taken now ('' if it can)
function hHomeBar() {
  const u = HU.cmd; if (!u || !HS) return 'Not now.';
  if (u.st === 'down' || HWD.fall > 0) return 'Not while you are down.';
  if (HWD.in) return 'You are in ' + hKeepNm() + ' already: hold ' + hKeyE() + ' to step out.';
  if (HWD.road) return 'You are on your way.';
  if (hFoeAware(u, 170)) return 'Not while something is at you: get clear of it first.';
  return '';
}
// (the pause menu's line under the button)
function hHomeHint() { const why = hHomeBar(); if (why) return why; const n = hHomeCost(); return n ? 'A few moments on the road home. It costs the store ' + n + ' food.' : hFromHome(HU.cmd) <= BALANCE_CONFIG.fall.home.free ? 'A few steps back to the fire. It costs nothing from here.' : 'A few moments on the road home.'; }
// RETURN TO THE HEARTH: from anywhere, raid or no raid, so long as nothing is at you. Returns '' if you are on your way, or why not
function hReturnHome() {
  const why = hHomeBar(), u = HU.cmd; if (why) { sfx('deny'); hSay(why, '#ff9a8a'); if (u) hPopAt(u.x, u.y - 30, 'not now', '#ff9a8a'); return why; }
  const H = BALANCE_CONFIG.fall.home; HWD.road = { t: 0, of: H.t, cost: hHomeCost() }; HWD.act = null; HWD.offer = 0; TOWN.cmdv = false; TOWN.place = null; TOWN.sel = null; HARMY.wheel = null; u.guard = 0;
  hGrace(H.t + 20); sfx('ui'); hSay(hFromHome(u) > H.free ? 'You turn for home.' : 'You make for the fire.', '#ffd9c0'); return '';
}
function hRoadTick(u) {
  const Rd = HWD.road, S = HS, F = BALANCE_CONFIG.fall; Rd.t++; HWD.fade = min(1, Rd.t / (Rd.of * .55)); u.mx = null; u.guard = 0; if (Rd.t < Rd.of) return;
  HWD.road = null; const raid = hRaidOn(), W = hWakeHome({});
  if (Rd.cost) { S.stock.food = max(0, S.stock.food - Rd.cost); hPopAt(W.x, W.y - 30, '-' + Rd.cost + ' food', HRES_COL.food); }
  u.x = u.px = W.x; u.y = u.py = W.y; u.kx = u.ky = 0; u.flee = 0; u.tgt = null; u.path = null; u.st = 'idle'; u.dash = null; u.stam = 100;
  HWD.in = W.in ? { key: HKEEP, calm: 0 } : null; u.hid = W.in ? 1 : 0; u.safeT = 0; u.inv = 0; hGrace(raid ? F.grace : F.out); hBring(W.x, W.y, false);
  HWD.fall = -60; HWD.act = null; HWD.woke = W; TOWN.snap = 1; G.dirty = true; sfx('quest', 0);
  const B = { text: W.k === 'keep' ? hKeepNm().toUpperCase() : W.k === 'fire' ? 'THE HEARTH' : 'HOME', sub: W.k === 'keep' ? 'you are in by the back way, and the door is barred. hold ' + hKeyE() + ' to step out' : W.k === 'fire' ? (Rd.cost ? 'home, for ' + Rd.cost + ' food' : 'home') : 'home, ' + hWay(W.x, W.y) + ' of the fire: clear of them', t: 0 };
  { const R = S.raid; if (R && (R.seen || R.st === 'on')) B.sub += '. ' + (R.st === 'on' ? S.rivals[R.ri].n + "'s people are at the town" : 'a raid is on ' + (R.road || hRaidRoad(R)) + ', ' + ceil(hRaidEta1(R)) + 's off'); }   // (4.1: a raid already on is never a surprise on waking)
  G.banner = B;
}
// far enough from the fire, with a raid called or on the town, that the way home is worth offering
const hRaidFar = () => { const S = HS, R = S && S.raid, u = HU.cmd; return !!(R && R.seen && !R.sacked && !R.paid && u && u.st !== 'down' && !HWD.in && !HWD.road && hFromHome(u) > BALANCE_CONFIG.fall.home.far); };
// (7-raids.js: the horn) the alert, wherever the warden is: how far home is and which way, added to the banner and said
function hRaidAlert(R, B) {
  const u = HU.cmd; B = B || G.banner; if (!u || !B || hFromHome(u) <= BALANCE_CONFIG.fall.home.far) return;
  const far = hPaces(hFromHome(u)), dir = hDirWord(hMid() - u.x, HPLAN.fire - u.y);
  B.sub += '. home lies ' + far + ' paces to the ' + dir; HWD.alert = { t: HU.t, dir, far: round(hFromHome(u)) };
  hSay('The town is ' + far + ' paces to the ' + dir + '. RETURN TO THE HEARTH (under the raid, top of the screen, or the pause menu) takes you there in moments.', '#ffd35a'); sfx('bell', 0);
}

// ---------------- a tick of it (15-warden.js: hWardenTick, once the warden is on their feet) ----------------
// Returns true while the warden is on the road home: nothing else is theirs to do
function hWakeTick(u) {
  const S = HS, R = S.raid;
  if (HWD.road) { hRoadTick(u); return true; }
  if (u.st === 'wind') { HWD.swungT = HU.t; if (u.safeT > HU.t && !HWD.in) { u.safeT = 0; u.inv = 0; } }   // (a blow of their own ends the grace)
  if (HWD.in) hIndoorsTick(u);
  if (HU.t % 10 === 0) {
    // a raid's people do not look for a warden who is hiding, nor follow one past the leash once they are in the town
    // (unless that warden has just struck at them)
    const on = !!(R && R.st === 'on') && HU.t - HWD.swungT > 300 && (!!R.hide || (!!R.town && hClaimGap(u.x, u.y) > BALANCE_CONFIG.raid.leash));
    if (on && !u.noRaid) for (const o of HU.list) if (o.raid && (o.tgt === u || o.atkT === u)) { o.tgt = null; o.atkT = null; }
    u.noRaid = on ? 1 : 0;
    if (S.weary && S.weary < hTownDay()) { S.weary = 0; hSay('The night has taken the weariness out of you.', '#7ddc6f'); G.dirty = true; }
  }
  return false;
}
function hWakeBegin() { Object.assign(HWD, { in: null, road: null, wait: 0, far: null, wantHome: 0, offer: 0, alert: null, woke: null, wakeT: -9999, swungT: -9999, fellT: -9999, fellAt: null }); }

// ---------------- what the HUD says of it (8-panels.js) ----------------
// an arrow at the edge of the screen, toward the fire, with how far
function hHomeArrow(c, uw, uh) {
  const u = HU.cmd, hx = hMid(), hy = HPLAN.fire; if (hx > TOWN.vl && hx < TOWN.vl + TOWN.vw && hy > TOWN.vt && hy < TOWN.vt + TOWN.vh) return;
  const a = atan2(hy - (TOWN.vt + TOWN.vh / 2), hx - (TOWN.vl + TOWN.vw / 2)), rx = uw / 2 - 26, ry = uh / 2 - 34, k = 1 / max(abs(cos(a)) / rx, abs(sin(a)) / ry), x = round(uw / 2 + cos(a) * k), y = round(uh / 2 + sin(a) * k), b = (G.time >> 4) & 1;
  c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = '#120d1f'; c.beginPath(); c.moveTo(12 + b, 0); c.lineTo(-4, -8); c.lineTo(-4, 8); c.closePath(); c.fill(); c.fillStyle = b ? '#ffd35a' : '#ff8a3d'; c.beginPath(); c.moveTo(9 + b, 0); c.lineTo(-2, -5); c.lineTo(-2, 5); c.closePath(); c.fill(); c.restore();
  const R = HS.raid, hold = R && R.hold > 0 && !R.sacked ? round(R.hold / BALANCE_CONFIG.raid.sack.hold * 100) : 0, s = (hold ? 'THE HEARTH ' + hold + '% THEIRS · ' : 'HOME ') + hPaces(hFromHome(u)), w = textW(s) + 8, tx = clamp(x - w / 2 - cos(a) * 22, 4, uw - w - 4), ty = clamp(y - 5 - sin(a) * 16, 30, uh - 16); hPlate(c, round(tx), round(ty), w, 11, 'glass', '#ff6b6b'); textS(c, s, round(tx) + 4, round(ty) + 2, '#ffd9c0');
}
function hWakeHud(c, uw, uh) {
  const u = HU.cmd, S = HS; if (!u || !S) return; const F = BALANCE_CONFIG.fall, E = hKeyE();
  if (HWD.fall > 0 && !(TOWN.ask && TOWN.ask.fall)) {
    textC(c, 'YOU ARE DOWN', uw / 2, round(uh * .42), '#e2483b', 2, textO);
    // they would wake far from home: the hearth instead, for the price of the road
    if (HWD.far) { const n = hHomeCostAt(HWD.fellAt), y = round(uh * .42) + 24;
      if (HWD.wantHome) textC(c, 'they will carry you home to the hearth', uw / 2, y + 3, '#ffd9c0', 1, textS);
      else { const s = 'WAKE AT THE HEARTH INSTEAD' + (n ? ' (' + n + ' FOOD)' : ''), w = textW(s) + 18; textC(c, 'you will wake ' + (HWD.far.k === 'stone' ? 'by the waystone of ' + HC.regs[HWD.far.s.reg].name : HWD.far.k === 'post' ? 'at ' + hSiteName(HWD.far.s) : 'in the camp'), uw / 2, y - 9, '#b9bdd0', 1, textS); if (HWD.far.k !== 'camp' && HWD.far.k !== 'clear') hBtn(c, round((uw - w) / 2), y + 2, w, 14, s, () => { HWD.wantHome = 1; if (n) { S.stock.food = max(0, S.stock.food - n); } sfx('ui'); }, { main: 1, tag: 'btn:WAKE AT THE HEARTH' }); } }
  }
  if (HWD.road) textC(c, 'THE ROAD HOME', uw / 2, round(uh * .42), '#ffd9c0', 2, textO);
  if (UI.open || TOWN.cmdv) return;
  if (HWD.in && HWD.fall <= 0) hStrip(c, uw / 2, round(uh * .6), 'IN ' + hKeepNm().toUpperCase() + ': nothing can reach you here. hold ' + E + ' to step out', '#ffd9c0');
  else if (u.safeT > HU.t && HWD.fall <= 0 && !HWD.road) hStrip(c, uw / 2, round(uh * .6), 'nothing can touch you for a moment: ' + ceil((u.safeT - HU.t) / 60) + 's', '#b9bdd0');
  // far from home with a raid called: which way it is
  if (hRaidFar() || (S.raid && S.raid.hold > 0 && !S.raid.sacked && u.st !== 'down' && !HWD.in && !HWD.road)) hHomeArrow(c, uw, uh);   // (4.12: and whenever they are at the fire)
  // woken far from home: the way back, while the offer stands
  if (HWD.offer > HU.t && !TOWN.ask && !HWD.road && HWD.fall <= 0 && !hRaidFar()) {
    if (hFromHome(u) <= F.home.far) HWD.offer = 0;
    else { const n = hHomeCost(), s = 'RETURN TO THE HEARTH' + (n ? ' (' + n + ' FOOD)' : ''), w = textW(s) + 18; hBtn(c, round((uw - w) / 2), round(uh * .6) + 16, w, 14, s, () => { hReturnHome(); }, { main: 1, tag: 'btn:RETURN TO THE HEARTH', tip: [['RETURN TO THE HEARTH', HUI.gold], [hHomeHint(), HUI.paper]] }); }
  }
}
// (the price of the road from where they fell, for the card under YOU ARE DOWN)
function hHomeCostAt(p) { const H = BALANCE_CONFIG.fall.home; return !p || hypot(p[0] - hMid(), p[1] - HPLAN.fire) <= H.free ? 0 : min(hHomeFood(), floor(HS.stock.food)); }
