// ================================================================
//  Emberwake — the Hearth: a siege. A stronghold is not taken in a rush; it is taken a piece at a time.
//    the gate      what each gate takes to break: BALANCE_CONFIG.siege.gate (41-castles.js HCT reads it). Axes and mauls
//                  break it, a torch burns a gate of logs, and your soldiers hack at it of their own accord
//    the towers    their bows shoot at whoever comes up, the quicker once the horn is up (siege.tower.alarm), until a
//                  tower is stormed: siege.tower.storm ticks at its foot inside the wall with none of theirs by
//    the braziers  iron bowls of fire in the yard (siege.brazier). Lit for them, the bows on the towers see further by
//                  them, and theirs who stand by one hold their nerve and have their wounds closed. Put out (E held at
//                  one with none of theirs by, or a frost spell over it), the bows see less, the less still at night;
//                  lit again for your own (E again), it closes your people's wounds instead. Lit for them again each
//                  morning while they hold the place
//    the barracks  while the horn is up and anyone of theirs still stands, a wave turns out of the barracks (an outlaws'
//                  camp: its tents) every so often (siege.wave), until they are set alight: E held at their door with
//                  none of theirs by, a fire pot, or the flame spell on them. Burnt, they stay burnt until the place is
//                  lived in again
//    the captain   in front of the keep, a fight in three stages (siege.captain), each of its great blows marked on the
//                  ground before it lands (50-combat.js hMark), and each of them broken off if the captain is stunned
//                  as it winds up (a parry, a shatter):
//                    I    a sweeping cleave: a cone in front of it
//                    II   (from stages[0] of its health) a charge down a lane, and a war cry: a ring about it that
//                         throws down whoever of yours is in it and puts heart into its own. The last of the reserve
//                         turns out at once
//                    III  (from stages[1]) enraged: quicker and harder, all of it more often, and the barracks send
//                         what they have left
//  A plate under the boss bar says how the siege stands: the gate, the bows, the barracks, the braziers, the captain.
//  Kept with the place (HS.land[id], 17-sites.js): bf, the barracks burnt; bd, the braziers out; by, those lit for you
//  (a bit each). Hooks: 41-castles.js (gate HP, towers, the tick, the E actions, the picture, the captain), 12-units.js
//  (hStrike: a set piece is its own blow; hFireBurst), 28-witch.js (the flame and frost spells), 17-sites.js (saving),
//  8-panels.js (the plate).
// ================================================================
'use strict';

// ---------------- the braziers ----------------
// where they stand: either side of the way in, inside the gate, and in a castle or a fortress two more, before the keep
// or at the inner gate; none where something is built (a little aside, further in or nearer the way, if that is)
function hSiegeBraz(K) {
  if (K.braz) return K.braz; const n = BALANCE_CONFIG.siege.brazier.n[K.lay] || 0, out = [], gx = K.gate.x;
  const gw = (K.gate.w >> 1) + 10, want = [[gx - gw, K.yS - 18], [gx + gw, K.yS - 18]];
  if (K.inner) { const iw = (K.inner.w >> 1) + 10; want.push([K.inner.x - iw, K.inner.y + 16], [K.inner.x + iw, K.inner.y + 16]); }
  else { const k = K.blds.find(b => b.role === 'keep'); if (k) want.push([k.x - k.b[0] + 6, k.y + 14], [k.x + k.b[0] - 6, k.y + 14]); }
  const ok = (x, y) => hCastleIn(K, x, y) && !K.blds.some(b => x > b.x - b.b[0] - 6 && x < b.x + b.b[0] + 6 && y > b.y - b.b[1] - 6 && y < b.y + 8)
    && !K.loot.some(p => hypot(p.x - x, p.y - y) < 14) && !(K.fire && hypot(K.fire[0] - x, K.fire[1] - y) < 14) && !out.some(p => hypot(p.x - x, p.y - y) < 16);
  for (const [x0, y0] of want) {
    if (out.length >= n) break; const s = x0 < gx ? 1 : -1;   // (s: toward the way in)
    for (const [dx, dy] of [[0, 0], [0, -14], [s * 10, 0], [s * 10, -14], [-s * 10, 0], [-s * 10, -14], [0, -26]]) { const x = x0 + dx, y = y0 + dy; if (ok(x, y)) { out.push({ x, y, i: out.length }); break; } }
  }
  return K.braz = out;
}
// how one stands: 0 lit for them, 1 out, 2 lit for you (a place that is yours: yours; a fallen one: out)
function hBrazSt(L, p) { if (L.own) return 2; if (L.c) return 1; return ((L.by | 0) >> p.i & 1) ? 2 : ((L.bd | 0) >> p.i & 1) ? 1 : 0; }
// how far the bows on its towers see, by its braziers (and the hour)
function hSiegeSight(K, L) {
  const B = BALANCE_CONFIG.siege.brazier, P = hSiegeBraz(K); if (!P.length || L.own) return 1; let lit = 0; for (const p of P) if (hBrazSt(L, p) === 0) lit++;
  const k = lit / P.length; return 1 + (B.range - 1) * k - (G.dn <= .3 ? (1 - k) * (1 - B.dark) : 0);
}
// none of theirs within R of a point (a brazier, a door)
function hSiegeClear(s, x, y, R) { const V = HSITE.live[s.id]; if (!V || !V.sd) return true; let w = false; hNear(x, y, R, o => { if (!w && hAlive(o) && o.team === V.sd.team && !o.tower && hypot(o.x - x, o.y - y) < R) w = true; }); return !w; }
function hBrazSet(s, K, p, st) {
  const L = hLandOf(s), b = 1 << p.i; L.bd = (L.bd | 0) & ~b; L.by = (L.by | 0) & ~b; if (st === 1) L.bd |= b; if (st === 2) L.by |= b; G.dirty = true;
  if (st === 1) { sfx('splash', 0); hFx('puff', p.x, p.y - 10, { life: 30, r: 10 }); hPopAt(p.x, p.y - 26, 'BRAZIER OUT', '#bfe8ff'); hCastleAlarm(s, HU.cmd, 1); }
  else { sfx('fire', 0); hFx('ring', p.x, p.y - 8, { life: 20, r: 16, col: '#ffd35a' }); hPopAt(p.x, p.y - 26, st === 2 ? 'LIT FOR YOU' : 'LIT', '#ffd35a'); }
  const P = hSiegeBraz(K); if (st === 1 && P.every(q => hBrazSt(L, q) !== 0)) hSay('Every brazier in ' + hSiteName(s) + ' is out: their bows are half blind' + (G.dn <= .3 ? ' in the dark.' : '.'), '#bfe8ff');
  return false;
}
// a frost spell over a brazier of theirs puts it out (28-witch.js)
function hSiegeQuench(x, y, R) {
  for (const id in HSITE.live) { const s = HC.sites[id], K = hCastleOf(s); if (!K || hypot(K.x - x, (K.yN + K.yS) / 2 - y) > K.H + 200) continue; const L = hLandOf(s); if (L.c || L.own) continue;
    for (const p of hSiegeBraz(K)) if (hBrazSt(L, p) === 0 && hypot(p.x - x, p.y - y) < R) hBrazSet(s, K, p, 1); }
}

// ---------------- the barracks ----------------
// (an outlaws' camp keeps no barracks: its men sleep in its tents)
const hSiegeBar = K => K.blds.find(b => b.role === 'barracks') || K.blds.find(b => b.lv === 'c14') || null;
const hSiegeBarN = K => { const B = hSiegeBar(K); return B && B.role !== 'barracks' ? 'tents' : 'barracks'; };
const hSiegeDoor = B => [B.x, B.y + 6];
function hSiegeBurn(s, K) {
  const L = hLandOf(s), B = hSiegeBar(K); if (!B || L.bf) return false; L.bf = 1; G.dirty = true;
  sfx('boom', 0); sfx('fire', 0); G.shake = max(G.shake, 3); hFx('burst', B.x, B.y - 12, { life: 26 }); hPopAt(B.x, B.y - 34, hSiegeBarN(K).toUpperCase() + ' ALIGHT', '#ffb04a', { big: 1 });
  hSay('The ' + hSiegeBarN(K) + ' of ' + hSiteName(s) + ' are burning: nobody more will come out of them.', '#ffb04a'); hCastleAlarm(s, HU.cmd, 1); return false;
}
// fire on them: a fire pot, the flame spell (12-units.js hFireBurst, 28-witch.js)
function hSiegeFire(x, y) {
  for (const id in HSITE.live) { const s = HC.sites[id], K = hCastleOf(s); if (!K) continue; const L = hLandOf(s), B = hSiegeBar(K); if (!B || L.bf || L.c || L.own) continue;
    if (x > B.x - B.b[0] - 12 && x < B.x + B.b[0] + 12 && y > B.y - B.b[1] - 14 && y < B.y + 14) hSiegeBurn(s, K); }
}
// a wave out of the barracks: to stand behind the gate with the rest
function hSiegeWave(s, K, V, rv) {
  const W = BALANCE_CONFIG.siege.wave, B = hSiegeBar(K), n = W.n[K.lay] || 0; if (!B || !n) return;
  const q = hCastleSquad(s, K, 'res', rv, V.sd), [dx, dy] = hSiegeDoor(B); V.sq.push(q); V.wv = (V.wv | 0) + 1;
  for (let i = 0; i < n; i++) { const cls = W.kinds[(V.wv * 3 + i) % W.kinds.length], u = hCastleMan(s, K, cls, undefined, dx + (i - (n - 1) / 2) * 12, dy + 4 + (i & 1) * 5, rv, V.sd); u.wave = 1; hJoin(q, u); V.units.push(u); }
  q.cx = dx; q.cy = dy + 6; hFx('puff', dx, dy - 4, { life: 20, r: 10 });
  const c = HU.cmd; if (c && hypot(c.x - K.x, c.y - K.y) < 600) { sfx('wardrum', 0); hSay('More of them out of the ' + hSiegeBarN(K) + ' of ' + hSiteName(s) + '! Set the ' + hSiegeBarN(K) + ' alight and no more will come.', '#ff9a8a', { long: 1 }); }   // (6.11: a great hint: it stands longer)
}

// ---------------- a tick of a stronghold under siege (41-castles.js hCastlesTick) ----------------
function hSiegeTick(s, K, V, L, rv) {
  const t = HU.t, S = BALANCE_CONFIG.siege;
  // the barracks: a wave every so often while the horn is up, the first reserve out, and some of theirs still standing
  if (V.alarm && !L.bf && !V.res.length && hSiegeBar(K) && (V.wv | 0) < (S.wave.most[K.lay] || 0)) {
    if (!V.wvT) V.wvT = max(t, V.alarm) + S.wave.first;
    if (t >= V.wvT && V.units.some(u => hAlive(u) && !u.calm)) { V.wvT = t + S.wave.every; hSiegeWave(s, K, V, rv); }
  }
  // the braziers: whoever stands by a lit one holds their nerve and has their wounds closed (theirs by theirs, yours by yours)
  if (t % 30 === 0) {
    const B = S.brazier; for (const p of hSiegeBraz(K)) {
      const st = hBrazSt(L, p); if (st === 1) continue; const team = st === 2 ? 0 : V.sd.team;
      hNear(p.x, p.y, B.r, o => { if (!hAlive(o) || o.team !== team || o.tower || hypot(o.x - p.x, o.y - p.y) > B.r) return; if (o.hp < o.maxhp) o.hp = min(o.maxhp, o.hp + B.heal / 2); if (!o.calm) o.mor = min(100, o.mor + B.nerve); });
    }
  }
}

// ---------------- what the warden can do (41-castles.js hCastleNear) ----------------
function hSiegeNear(s, K, L, put) {
  if (L.c || L.own) return; const c = HU.cmd, R = BALANCE_CONFIG.siege;
  for (const p of hSiegeBraz(K)) {
    if (hypot(c.x - p.x, c.y - p.y) > 40) continue; const st = hBrazSt(L, p);
    if (st === 0 && hSiegeClear(s, p.x, p.y, R.brazier.watch)) put(p.x, p.y, 22, { label: 'put out the brazier', ref: 'zb' + s.id + ':' + p.i, hold: R.brazier.hold, h: 22, act: () => hBrazSet(s, K, p, 1) });
    else if (st === 1) put(p.x, p.y, 22, { label: 'light the brazier for your own', ref: 'zl' + s.id + ':' + p.i, hold: R.brazier.hold, h: 22, act: () => hBrazSet(s, K, p, 2) });
  }
  const B = hSiegeBar(K); if (B && !L.bf) { const [dx, dy] = hSiegeDoor(B); if (hypot(c.x - dx, c.y - dy) < 44 && hSiegeClear(s, dx, dy, R.wave.watch)) put(dx, dy, 26, { label: 'set the ' + hSiegeBarN(K) + ' alight', ref: 'zf' + s.id, hold: R.wave.hold, h: 30, act: () => hSiegeBurn(s, K) }); }
}

// ---------------- the picture (41-castles.js hCastleList) ----------------
function hSiegeList(s, K, list, lights) {
  const L = hLandOf(s), V = HSITE.live[s.id];
  for (const p of hSiegeBraz(K)) {
    const st = hBrazSt(L, p); list.push([p.y, 2, () => hBrazDraw(ctx, p.x, p.y, st)]); if (st !== 1) lights.push([p.x, p.y - 11, st === 2 ? 40 : 46, 1, BALANCE_CONFIG.gloom.fire.lamp]);
  }
  const B = hSiegeBar(K); if (B && L.bf) {
    list.push([B.y + .6, 2, () => { const t = HU.t; for (let i = 0; i < 3; i++) { const x = B.x + (i - 1) * B.b[0] * .55, k = .6 + .4 * Math.sin(t * .2 + i * 2); if (V) hFlame(ctx, x, B.y - B.b[1] - 6 - i % 2 * 4, 3 + k * 1.5, .9);
      ctx.fillStyle = '#2a2430'; ctx.globalAlpha = .45; for (let j = 0; j < 3; j++) { const p = ((t + i * 23 + j * 17) % 90) / 90; ctx.fillRect(round(x + Math.sin(p * 6 + i) * 3), round(B.y - B.b[1] - 14 - p * 34), 2, 2); } ctx.globalAlpha = 1; } }]);
    if (V) lights.push([B.x, B.y - B.b[1] - 8, 60, 1, BALANCE_CONFIG.gloom.fire.lamp]);
  }
}
// an iron bowl on a post: lit for them (orange), out (a curl of smoke), lit for you (gold, a ring of your colour at its foot)
function hBrazDraw(c, x, y, st) {
  x = round(x); y = round(y); const t = HU.t;
  c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(x - 4, y, 9, 2);
  c.fillStyle = '#2a2630'; c.fillRect(x - 3, y - 1, 7, 1); c.fillRect(x, y - 8, 1, 7); c.fillRect(x - 2, y - 5, 5, 1);
  c.fillStyle = '#4a4552'; c.fillRect(x - 4, y - 11, 9, 2); c.fillStyle = '#6b6575'; c.fillRect(x - 4, y - 11, 9, 1); c.fillStyle = '#1a1620'; c.fillRect(x - 3, y - 9, 7, 1);
  if (st === 1) { c.fillStyle = '#5a4a40'; c.fillRect(x - 2, y - 12, 5, 1); c.globalAlpha = .5; c.fillStyle = '#8a8590'; for (let j = 0; j < 3; j++) { const p = ((t + j * 21) % 60) / 60; c.fillRect(round(x + Math.sin(p * 5 + j) * 2), round(y - 13 - p * 14), 1, 1); } c.globalAlpha = 1; return; }
  hFlame(c, x + .5, y - 12, 3.2, .95);
  if (st === 2) { c.fillStyle = '#ffd35a'; c.fillRect(x - 4, y + 1, 9, 1); }
}

// ---------------- the captain ----------------
// (41-castles.js hCastleMan: every stronghold's captain is one)
function hCapMake(u, K) {
  const C = BALANCE_CONFIG.siege.captain; u.boss = 1; u.maxhp = u.hp = round(u.hp * (C.hp[K.tier] || 2) * hDiffK('capHp')); u.mass = max(u.mass, 1.7); u.brain = hCapBrain;   // (how hard the country is: 73-difficulty.js)
  u.capS = { st: 1, cl: 0, ch: 0, cr: 0, set: 0, K: K.id };
}
function hCapStage(u, n) {
  const S = u.capS, C = BALANCE_CONFIG.siege.captain, s = HC.sites[u.site], V = s && HSITE.live[s.id], K = s && hCastleOf(s); S.st = n;
  if (u.onScreen) { sfx('roar', 0); G.shake = max(G.shake, 3); hFx('ring', u.x, u.y - 8, { life: 26, r: 40, col: n === 3 ? '#ff5a3d' : '#ffd35a' }); }
  hPopAt(u.x, u.y - 40, n === 3 ? 'ENRAGED' : 'RALLIES', n === 3 ? '#ff6b6b' : '#ffd35a', { big: 1 });
  if (n === 2) { hBark(u, 'To me! All of you, to me!', '#ff9a8a'); if (V && K) while (V.res.length) hCastleTurnOut(s, K, V, s.kind === 'hold' ? hRivalOf(s) : null); S.ch = HU.t + 60; S.cr = HU.t + 140; }
  if (n === 3) { hBark(u, 'You will not have it!', '#ff6b6b'); u.fast = C.rage.fast; u.dm *= C.rage.dm; u.spd *= C.rage.spd; u.mor = 100; u.nerve = 999;
    if (V && K && !hLandOf(s).bf && hSiegeBar(K) && (V.wv | 0) < (BALANCE_CONFIG.siege.wave.most[K.lay] || 0)) hSiegeWave(s, K, V, s.kind === 'hold' ? hRivalOf(s) : null); }
}
// what it does: its stage first; then, while it has someone of yours in front of it, one of its great blows when each
// is due; otherwise it fights as any of its squad does (16-squads.js hSqBrain)
function hCapBrain(u) {
  const S = u.capS, C = BALANCE_CONFIG.siege.captain, t = HU.t, k = u.hp / u.maxhp;
  if (S.st === 1 && k < C.stages[0]) hCapStage(u, 2); if (S.st === 2 && k < C.stages[1]) hCapStage(u, 3);
  if (u.setp && u.st !== 'wind') u.setp = 0;   // (stunned in the wind-up: the blow is broken off)
  if (u.setp) { u.mx = null; return; }
  const f = u.tgt; if (u.st === 'idle' && f && hAlive(f) && f.team === 0) {
    const d = hDist(u, f), m = S.st === 3 ? C.rage.often : 1, a = atan2(f.y - u.y, f.x - u.x);
    if (S.st >= 2 && t >= S.cr) { let n = 0; hNear(u.x, u.y, C.cry.r, o => { if (hAlive(o) && o.team === 0 && hypot(o.x - u.x, o.y - u.y) < C.cry.r) n++; }); if (n >= 2 || (n && d < 30)) { S.cr = t + round(C.cry.every * m); return hCapSet(u, 'ring', a, C.cry); } }
    if (S.st >= 2 && t >= S.ch && d > 46 && d < C.charge.len) { S.ch = t + round(C.charge.every * m); return hCapSet(u, 'lane', a, C.charge, min(C.charge.len, d + 34)); }
    if (t >= S.cl && d < C.cleave.r - 6) { S.cl = t + round(C.cleave.every * m); return hCapSet(u, 'cone', a, C.cleave); }
  }
  hSqBrain(u);
}
// a great blow wound up: the mark on the ground, the captain standing in its wind-up (its own blow, not a common one:
// 12-units.js hStrike lets it be); broken off if it is stunned before it lands
function hCapSet(u, k, a, D, len) {
  const w = max(12, round(D.wind * (u.fast || 1))), id = HCOMBO.mid + 1;
  u.st = 'wind'; u.stT = w + 2; u.windT = w + 2; u.aa = a; u.ang = a; u.atkT = null; u.setp = id; u.mx = null;
  hMark({ k, x: u.x, y: u.y, a, r: k === 'lane' ? len : D.r, arc: D.arc || 1, w: D.w || 20, t: w, team: u.team, by: u, col: k === 'ring' ? '#ffcf5a' : '#ff5a3d',
    keep: m => hAlive(u) && u.st === 'wind' && u.setp === m.id, on: m => hCapLand(u, m, D) });
  if (u.onScreen) { sfx(k === 'ring' ? 'horn' : 'heavy', 0); hBark(u, k === 'ring' ? 'HOLD THE KEEP!' : k === 'lane' ? 'OUT OF MY WAY!' : '', '#ff9a8a'); }
}
function hCapLand(u, m, D) {
  const big = o => o.mass > 1.6, dmg = D.dmg * u.dm, kit = { kb: D.kb || 3, heavy: 1, dmg: 0 }; u.setp = 0; if (u.st === 'wind') { u.st = 'rec'; u.stT = BALANCE_CONFIG.siege.captain.spent[m.k] || 18; }   // (spent after it: the opening. 3.5)
  if (m.k === 'ring') {
    if (u.onScreen) { G.shake = max(G.shake, 4); hFx('ring', u.x, u.y - 4, { life: 26, r: m.r * 1.2, col: '#ffcf5a' }); hPopAt(u.x, u.y - 40, 'WAR CRY', '#ffcf5a', { big: 1 }); }
    hMarkHits(m, o => { if (o.calm || o.tower) return; const a = atan2(o.y - u.y, o.x - u.x); o.kx += cos(a) * 3 / o.mass; o.ky += sin(a) * 3 / o.mass; if (!big(o) && !(o.inv > 0)) { o.st = 'stun'; o.stT = D.stun; } if (o.nerve < 900) o.mor = max(0, o.mor - D.mor); hWound(o, D.dmg * .3, u, 'blunt'); });
    hNear(u.x, u.y, m.r * 1.6, o => { if (hAlive(o) && o.team === u.team && o !== u) { o.mor = 100; hStatus(o, 'chant', D.rally, u); } });
    return;
  }
  if (m.k === 'lane') { u.dash = [cos(m.a) * D.spd, sin(m.a) * D.spd, max(4, round(m.r / D.spd))]; if (u.onScreen) hFx('slash', u.x, u.y - 9, { a: m.a, r: m.r * .5, arc: .3, life: 10, team: u.team }); }
  else if (u.onScreen) hFx('slash', u.x + cos(m.a) * 6, u.y + sin(m.a) * 6 - 9, { a: m.a, r: m.r, arc: m.arc, life: 10, team: u.team });
  if (u.onScreen) { sfx('heavy', 0); G.shake = max(G.shake, 2.5); }
  hMarkHits(m, o => { if (o.calm || o.tower) return; hHit(u, o, dmg, { kit }); if (m.k === 'lane' && hAlive(o) && !big(o) && !(o.inv > 0)) { o.st = 'stun'; o.stT = D.stun; } });
}

// ---------------- how the siege stands: a plate under the boss bar (8-panels.js) ----------------
// (hSiegeAt(false): a stronghold whose horn has gone, with you at its walls, whether or not the siege itself has begun: what
// the view leans toward, 82-camera.js)
function hSiegeNow() { return hSiegeAt(true); }
function hSiegeAt(begun) {
  const c = HU.cmd; if (!c) return null;
  for (const id in HSITE.live) { const V = HSITE.live[id], s = HC.sites[id], K = hCastleOf(s); if (!K || !V.k || !V.alarm || (begun && !V.sg)) continue; const L = hLandOf(s); if (L.c || L.own) continue;   // (6.10: the plate, only once the siege itself has begun: 41-castles.js hCastleAlarm)
    if (c.x > K.x0 - 220 && c.x < K.x1 + 220 && c.y > K.yN - 200 && c.y < K.yS + 260) return [s, K, V, L]; }
  return null;
}
// (x0, x1: the room between the column on the left and the corner map; where its parts will not go in one row, two)
function hSiegeHud(c, y, x0, x1) {
  const N = hSiegeNow(); if (!N) return 0; const [s, K, V, L] = N, uw = VS.uw, W = BALANCE_CONFIG.siege.wave;
  const bows = (V.tw || []).concat(V.gw || []), down = bows.filter(T => T.down).length, P = hSiegeBraz(K), lit = P.filter(p => hBrazSt(L, p) === 0).length;
  const cap = V.units.find(u => u.capS && hAlive(u)), B = hSiegeBar(K), left = B ? max(0, (W.most[K.lay] || 0) - (V.wv | 0)) : 0, g = hCastleGateHp(s, K, false), gi = K.inner ? hCastleGateHp(s, K, true) : 0;
  const parts = [];
  parts.push([g > 0 ? 'GATE ' + round(g * 100) + '%' : K.inner && gi > 0 ? 'INNER GATE ' + round(gi * 100) + '%' : 'GATE BROKEN', g > 0 || gi > 0 ? '#ffd35a' : '#7ddc6f']);
  if (bows.length) parts.push(['BOWS ' + (bows.length - down) + '/' + bows.length, down === bows.length ? '#7ddc6f' : '#ff9a8a']);
  if (B) { const bn = hSiegeBarN(K).toUpperCase(); parts.push([L.bf ? bn + ' BURNT' : bn + ': ' + left + (left === 1 ? ' WAVE' : ' WAVES'), L.bf || !left ? '#7ddc6f' : '#ff9a8a']); }
  if (P.length) parts.push(['FIRES ' + lit + '/' + P.length, lit ? '#ffb04a' : '#7ddc6f']);
  if (cap) parts.push(['CAPTAIN ' + ['', 'I', 'II', 'III'][cap.capS.st], cap.capS.st === 3 ? '#ff6b6b' : '#ffd35a']);
  if (!(x1 - x0 >= 150)) { x0 = 10; x1 = uw - 10; }
  const title = 'THE SIEGE OF ' + hSiteName(s).toUpperCase(), room = x1 - x0 - 16, rows = [[]]; let rw = -10;
  for (const p of parts) { const pw = textW(p[0]) + 10; if (rows[rows.length - 1].length && rw + pw > room) { rows.push([]); rw = -10; } rows[rows.length - 1].push(p); rw += pw; }
  const hint = hSiegeKitHint(s, K, V, L);   // (4.7: the next thing of the toolkit that would help here: 86-siege-tools.js)
  const ws = rows.map(r => r.reduce((n, p) => n + textW(p[0]) + 10, -10)), Wd = min(x1 - x0, max(min(300, x1 - x0), textW(title) + 16, hint ? textW(hint[0]) + 16 : 0, ...ws.map(q => q + 16))), X = clamp(round((uw - Wd) / 2), x0, x1 - Wd), hl0 = hint ? wrapC(hint[0], Wd - 10) : [];   // (the hint in as many lines as it takes)
  // (on a phone, at the foot of a column that a captain's bar has pushed down, the plate would reach in among the thumbs'
  // own buttons: there it goes without its hint, and where that is not enough without its name, and ends over them. foot:
  // the top of the highest such button under it)
  const foot = mobileDevice ? touchRects().reduce((m, q) => q[0] < X + Wd && q[0] + q[2] > X && q[1] + q[3] > y ? min(m, q[1]) : m, 1e9) - 2 : 1e9;
  const hl = y + 14 + 10 * rows.length + 10 * hl0.length > foot ? [] : hl0, bare = !hl.length && y + 14 + 10 * rows.length > foot, ry = bare ? 3 : 13, H = ry + 1 + 10 * rows.length + 10 * hl.length;
  hPlate(c, X, y, Wd, H, 'glass'); if (!bare) textC(c, title, X + Wd / 2, y + 3, HUI.dim);
  rows.forEach((r, i) => { let px = round(X + Wd / 2 - ws[i] / 2); for (const [txt, col] of r) { drawText(c, txt, px, y + ry + i * 10, col); px += textW(txt) + 10; } });
  if (hl.length) { HSR.hint = hint[0]; hl.forEach((ln, i) => textC(c, ln, X + Wd / 2, y + ry + (rows.length + i) * 10, hint[1])); } else HSR.hint = '';
  return H + 4;
}
