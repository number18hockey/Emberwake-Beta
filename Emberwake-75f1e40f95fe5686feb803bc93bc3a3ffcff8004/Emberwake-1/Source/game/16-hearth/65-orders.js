// ============================================================================
//  ORDERS THAT END (brief 1.2 and 1.11). A squad's fighting order (CHARGE, FLANK, HOLD THERE, FALL BACK, a move)
//  ends when its fight does: no foe near the squad for a while, the warden gone far from it for a while, the thing it
//  was charging dead or fled, or the squad broken. Then the squad falls back: to the warden if near, else to its posts;
//  the strip says FALLING BACK, then WITH YOU or AT THEIR POSTS. FOLLOW has a leash past the land, asked once. A
//  soldier out of bed reports to the town and waits there while their squad is away. Soldiers near the warden defend
//  them when struck, whatever their order. A squad far away says so on the strip. A squad that fights, or loses
//  someone, out of your sight while it follows says so in the feed, with a direction.
//  Numbers: BALANCE_CONFIG.orders (00-balance/1-balance.js).
// ============================================================================
const HORDK = () => BALANCE_CONFIG.orders;
const hOrderActive = Q => Q && Q.o !== 'post' && Q.o !== 'follow';   // (an order the player gave, with a place or a foe in it)
// where this squad stands as a body, from the warden: paces and a direction
function hSquadFrom(q, c) { const dx = q.cx - c.x, dy = q.cy - c.y, d = hypot(dx, dy); return { d, word: hPaces(d) + ' paces ' + hDirWord(dx, dy) }; }
// the order ends: back to the warden if near, else back to their posts (FALLING BACK on the way)
function hOrderEnd(i, why) {
  const q = HARMY.q[i], Q = HS.sq[i], c = hSqLeadU(i), O = HORDK(); if (!q || !Q || !q.n) return;   // (c: its leader, while they are here. 99-members.js)
  const near = c && hAlive(c) && !(c === HU.cmd ? HWD.fall : c.st === 'down') && hypot(c.x - q.cx, c.y - q.cy) < O.farR, u = q.units.find(hAlive);
  q.tgt = null; q.tgtWas = 0; q.sally = 0; q.way = null; q.quietT = 0; q.farT = 0; q.fought = 0; if (q.form === 'column') { q.form = Q.form; q.key = ''; }
  if (near) { Q.o = 'follow'; Q.fw = hSqLeadK(i); q.ord = 'follow'; q.goal = null; q.path = null; }
  else { Q.o = 'post'; const P = hPostFor(i); hSquadGo(q, P[0], P[1], P[2], 'back'); }
  const what = why === 'quiet' ? 'the fight is over' : why === 'far' ? 'you are far from them' : why === 'rout' ? 'they break' : 'nothing is left to charge';
  hSqSay(i, 'Squad ' + HSQ[i].n + ': ' + what + '; they fall back ' + (near ? 'to you.' : 'to their posts.'), why === 'rout' ? '#ff9a8a' : '#b9bdd0');
  if (u) hBark(u, why === 'rout' ? 'Back! Back!' : near ? 'Back to you.' : 'Home.', why === 'rout' ? '#ff9a8a' : '#fff1a8');
  G.dirty = true;
}
// a squad sent home to its posts (from the war table, or by the leash)
function hSquadHome(i) { const q = HARMY.q[i], Q = HS.sq[i]; if (!q || !Q) return; Q.o = 'post'; q.tgt = null; q.sally = 0; q.leashOk = 0; const P = hPostFor(i); if (q.n) hSquadGo(q, P[0], P[1], P[2], 'back'); else { q.ord = 'hold'; q.ax = P[0]; q.ay = P[1]; q.dir = P[2]; } }
// each tick of the army
function hSqOrdersTick() {
  const S = HS, A = HARMY, c0 = HU.cmd, O = HORDK(); if (!S || !A.q.length || !c0) return;
  for (let i = 0; i < 4; i++) {
    const q = A.q[i], Q = S.sq[i]; if (!q || !Q || !q.n) { if (q) { q.quietT = 0; q.farT = 0; } continue; }
    const c = hSqLeadU(i) || c0, mine = c === c0, far = hypot(c.x - q.cx, c.y - q.cy);   // (how far its leader is from it: yourself, for a squad of your own or of nobody here)
    if (hOrderActive(Q)) {
      // a foe near the squad (or the one it was sent at, alive): the fight goes on
      const foe = (q.fn && q.fd < O.quietR) || (hAlive(q.tgt) && hypot(q.tgt.x - q.cx, q.tgt.y - q.cy) < O.quietR), out = hClaimGap(q.cx, q.cy) > 0;
      if (foe) q.fought = 1;
      // a squad told to HOLD at the gate before a fight holds it: the quiet rule needs a fight under this order, or a
      // squad out past the land; the far rule, a squad out past the land (in the town, a far warden is no reason to move)
      q.quietT = foe || !(q.fought || out) ? 0 : (q.quietT | 0) + 1; q.farT = far > O.farR && out ? (q.farT | 0) + 1 : 0;
      const fit = q.units.filter(hAlive), run = fit.filter(u => u.flee > 0).length;
      if (fit.length && run * 2 > fit.length && HU.t - (q.routT || -9999) < 60 && !q.routEnd) { q.routEnd = HU.t; hOrderEnd(i, 'rout'); continue; }
      if (q.quietT >= O.quietT) { hOrderEnd(i, 'quiet'); continue; }
      if (q.farT >= O.farT && (mine ? !HWD.fall && !HWD.road : c.st !== 'down')) { hOrderEnd(i, 'far'); continue; }
      // the thing it was sent at is dead or fled, and nothing else fights it: the charge is over
      if ((q.ord === 'charge' || q.ord === 'flank') && q.tgtWas && !hAlive(q.tgt) && !(q.fn && q.fd < O.quietR)) { hOrderEnd(i, 'won'); continue; }
    } else { q.quietT = 0; q.farT = 0; q.routEnd = 0; }
    if (Q.o === 'follow' && mine && hSqMine(i)) {
      // the leash: past the land by more than the leash, a squad on FOLLOW asks once (or goes home)
      const gap = hClaimGap(c.x, c.y); if (gap < 100) q.leashOk = 0;
      else if (gap > O.leash && !q.leashOk && !S.told.leash && !TOWN.ask && !HWD.danger && !HWD.fall && !HWD.road && !hRaidOn()) hLeashAsk(i);
      // a fight out of your sight, said once; and someone lost, said where (6-army.js says the fall itself)
      if (q.fn && far > 150) { if (!q.saidFight) { q.saidFight = 1; hSay('Squad ' + HSQ[i].n + ' is fighting, ' + hSquadFrom(q, c).word + ' of you.', '#ff9a8a'); } } else if (!q.fn && q.saidFight && (q.saidFightT = (q.saidFightT | 0) + 1) > 300) { q.saidFight = 0; q.saidFightT = 0; }
    }
  }
}
// the leash card: it pauses the game until answered
function hLeashAsk(i) {
  const A = HARMY, c = HU.cmd, L = []; for (let k = 0; k < 4; k++) { const q = A.q[k], Q = HS.sq[k]; if (q && Q && q.n && Q.o === 'follow' && q.ord === 'follow') L.push(k); }
  if (!L.includes(i)) L.unshift(i); if (!L.length) return;
  const names = L.map(k => HSQ[k].n), who = (L.length > 1 ? 'SQUADS ' : 'SQUAD ') + (names.length > 1 ? names.slice(0, -1).join(', ') + ' AND ' + names[names.length - 1] : names[0]), n = L.reduce((t, k) => t + A.q[k].n, 0);
  TOWN.ask = { title: who + ': FOLLOW YOU OUT?', col: HSQ[L[0]].col, hold: 1, t: 12,
    lines: [['You are ' + hPaces(hClaimGap(c.x, c.y)) + ' paces past the lamps, and ' + hMissionSqName(L.reduce((b, k) => b | 1 << k, 0)) + ' (' + n + ' under arms) ' + (L.length > 1 ? 'follow' : 'follows') + ' you still.', '#e9dcc0'], ['Out here nobody holds the town, and a squad that fights where you cannot see it fights alone.', '#b9bdd0']],
    opts: [['WITH ME', () => { for (const k of L) A.q[k].leashOk = 1; TOWN.ask = null; }],
      ['THEY GO HOME', () => { for (const k of L) hSquadHome(k); hSay(hMissionSqName(L.reduce((b, k) => b | 1 << k, 0)) + (L.length > 1 ? ' turn' : ' turns') + ' for home.', '#b9bdd0');   /* (4.14: "Squads II and III" everywhere: 18-wartable.js) */ TOWN.ask = null; }],
      ['ALWAYS WITH ME: DON\'T ASK AGAIN', () => { HS.told.leash = 1; for (const k of L) A.q[k].leashOk = 1; TOWN.ask = null; G.dirty = true; }]] };
  sfx('quest', 0);
}
// a soldier out of bed while their squad is away: they wait at the town's posts (their slot is there) until the squad
// is back near the land, or a fresh order comes: then they set out after it (6-army.js hOrder; wait: 1 here, 2 on the way),
// and are one of it again once they have come up. (So is one moved to it from another squad: hArmyTick)
function hWaitSlots(q) {
  const O = HORDK(); let any = false; for (const u of q.units) if (u.wait) { any = true; break; } if (!any) return;
  const back = hClaimGap(q.ax, q.ay) <= O.waitR; for (const u of q.units) { if (!u.wait) continue; if (back && u.wait < 2 || hypot(u.x - q.ax, u.y - q.ay) < 120) { u.wait = 0; continue; } if (u.wait > 1) continue; const P = hPostFor(q.slot | 0); u.sx = P[0] + ((u.id * 7) % 21) - 10; u.sy = P[1] + ((u.id * 5) % 9) - 4; u.sa = P[2]; }
}
// you are struck: every soldier near you, whatever their order, makes whoever struck you theirs
function hGuardWarden(c) {
  const S = HS, A = HARMY, O = HORDK(), f = c.hurtBy; if (!hAlive(f) || f.team === 0 || HU.t - (c.hurtT | 0) > 90) return;
  const L = []; for (const a of S.army) { const u = a.u; if (u && hAlive(u) && !u.rest && !(u.flee > 0) && hDist(u, c) < O.guardR) { u.ward = HU.t + 200; L.push(u); } }
  if (L.length && HU.t - A.guardT > 600) { A.guardT = HU.t; L.sort((p, o) => hDist(p, c) - hDist(o, c)); hBark(L[0], fpick(HBARK.guard), '#ffd35a'); }
}
// the word on the strip for a squad, and the longer line under it: where a far squad stands
function hOrderWord(i) {
  const q = HARMY.q[i], Q = HS.sq[i], c = HU.cmd; if (!q || !q.n) return ['', ''];
  const post = Q.o === 'post' && q.ord !== 'back', M = post && hLedBy(q) && q.mind, base = M && M.st === 'fire' ? 'BY THE FIRE' : M && M.st === 'help' ? 'HELPING ANOTHER SQUAD' : post ? hPostWord(i) + (q.ord === 'charge' ? ' (fighting)' : '') : HORD[q.ord] || 'HOLDING';   // (4.6: where the post is, and whether they are out at a fight near it: 81-muster.js)
  if (!c) return [base, base.toLowerCase()];
  if (hCoOn() && Q.o === 'follow' && q.ord === 'follow') { const w = hSqWithN(i); if (w) return ['WITH ' + w, 'with ' + w]; } else if (hCoGuest()) return [base, base.toLowerCase()];   // (they go with whoever told them to, said by name where that is not you: 99-members.js)
  const gap = hClaimGap(q.cx, q.cy), r = hSquadFrom(q, c), alone = r.d > HORDK().farR;
  if (Q.o === 'follow' && q.ord === 'follow') { const out = hClaimGap(c.x, c.y), far = r.d > BALANCE_CONFIG.hud.trail; return out > 200 ? [base + ', ' + hPaces(out) + ' OUT', 'with you, ' + hPaces(out) + ' paces past the lamps; ' + r.word + ' of you'] : far ? ['FOLLOWING, ' + hPaces(r.d) + ' BACK', 'following you: ' + r.word + ' of you'] : [base, 'with you: ' + r.word + ' of you']; }   // (6.10: how far, always in the tip; on the strip once they trail)
  if (gap > 200 && !post) { const dw = hDirWord(q.cx - hMid(), q.cy - HPLAN.fire), short = dw.split('-').map(s => s[0].toUpperCase()).join(''); return [base + ' ' + hPaces(gap) + ' ' + short, base.toLowerCase() + ', ' + hPaces(gap) + ' paces ' + dw + ' of the lamps' + (alone ? ', alone' : '')]; }
  return [base, base.toLowerCase()];
}
// the wheel's hint when Q is only tapped (1.11): shown a moment under the warden
// (4.6: or, after a CHARGE or STRIKE THAT ONE with no foe under the pointer, how it is done; not while the wheel is open
// again, which says it under itself when it is needed)
function hWheelHint(c, uw, uh) { const A = HARMY, foe = A.foeT > HU.t && !(A.hintT > HU.t) && !A.wheel, end = foe ? A.foeT : A.hintT; if (!(end > HU.t)) return; const q = hKeyLetter('orders'), s = foe ? 'point at the foe first, then hold ' + q : 'hold ' + q + ' and lean toward an order   (' + hKeyLetter('quests') + ': quests)'; const tw = textW(s) + 10; c.globalAlpha = min(1, (end - HU.t) / 30); c.fillStyle = '#0e0b14'; c.fillRect(round(uw / 2 - tw / 2), round(uh / 2) + 14, tw, 13); textC(c, s, round(uw / 2), round(uh / 2) + 17, foe ? '#ff9a8a' : '#ffd35a', 1, textS); c.globalAlpha = 1; }
