// ============================================================
//  THE HEARTH: the town keeps itself (7-raids.js has who comes against it; 6-army.js the squads at their posts; 5-folk.js
//  and 42-townlife.js the townsfolk and their day).
//    the bell      a belfry on the green beside the keep (a warden may pull its rope: hBellHand). When raiders reach the town, or something that goes for
//                  people (or a pack) is inside the walls, or a tornado comes near, it is rung (hDefTick; what counts: 94-threats.js, 65-whirlwind.js): one of the folk runs to its rope, and everyone else drops
//                  what they are doing and makes for the keep (or indoors, while there is no keep), those out past the
//                  lamps hurrying home first. When it is over it rings the all clear, and they go back to what they were at
//    the watch     a bowman of the town up on every watchtower, on a stone keep's roof and on a gatehouse's tall tower,
//                  turned to whatever he last shot at (the bows that hTowerTick looses); and once the ring is of stone and
//                  there is a garrison, two sentries walking the north wall
//    the squads    at their posts on a quiet day they walk a beat (hBeatAt): the gate squads in toward the square and back,
//                  the third the length of the street. Out of a raid, a gate squad goes out to meet whatever comes up the
//                  road at its gate (hInterceptFoe), and back to its post when that is done
//  None of it is saved: a town opened again is a quiet one.
// ============================================================
const HDEF = { w: null, on: 0, raid: 0, toll: 0, tt: 0, clear: 0, swing: 0, sw0: 36, ringer: null, foeT: -9999, wind: -9999, beat: [], looks: {}, hand: 0, rooms: null };   // (wind: when a tornado was last near the town. 65-whirlwind.js)
// the bell rings as a bell does: the hum under it, the strike note, the minor third above that makes it a bell, and the
// rest, each a pair a breath apart so that it wavers (01-core/1-core.js strikeRing); the clapper's knock; and each stroke
// a little harder or softer than the last. The all clear is a smaller bell
SFX.bell = () => { const v = .63 + Math.random() * .14; noise(.03, .22 * v, 2800, 1600, 1.5); noise(.09, .07 * v, 900, 500, 2, 'bandpass'); strikeRing(311, [[.5, .05, 3.2], [.503, .03, 3], [1, .07, 2.6], [1.004, .04, 2.4], [1.19, .06, 2.2], [1.194, .03, 2], [1.5, .025, 1.4], [2, .07, 1.8], [2.006, .04, 1.6], [2.51, .03, 1.1], [2.66, .025, .9], [3.01, .02, .8], [4.07, .015, .5], [5.3, .01, .3]], v); };
SFX.bellhi = () => { const v = .6 + Math.random() * .13; noise(.025, .16 * v, 3400, 2200, 1.5); noise(.07, .05 * v, 1200, 700, 2, 'bandpass'); strikeRing(494, [[.5, .02, 2], [1, .06, 1.8], [1.004, .03, 1.6], [1.19, .045, 1.4], [1.5, .018, 1], [2, .05, 1.2], [2.006, .025, 1.1], [2.51, .02, .8], [3.01, .012, .55], [4.07, .008, .35]], v); };

// ---------------- the bell ----------------
// the keep, while it stands and is not alight: everyone fits in its hall
function hKeepOpen() { const K = HS.lots[HKEEP]; return K && K.k === 'keep' && K.lv > 0 && !K.fire ? K : null; }
function hDefTick() {
  const S = HS, D = HDEF; if (!S) return;
  if (D.w !== S) { D.w = S; D.on = 0; D.raid = 0; D.toll = 0; D.clear = 0; D.swing = 0; D.ringer = null; D.foeT = -9999; D.wind = -9999; D.beat = []; D.hand = 0; D.rooms = null; }
  const raid = hRaidOn() || hRaidBellDue();   // (4.1: the bell rings once a raid is called and raid.warn.bell seconds off, wherever the warden is: 7-raids.js)
  if (!raid && TOWN.t % BALANCE_CONFIG.bell.every === 0 && hBellWant(D.on)) D.foeT = TOWN.t;   // (5.19: what goes for people on sight, or a pack; never a lone beast, nor one thing twice in a minute. 94-threats.js)
  if (D.hand > 0 && (raid || TOWN.t >= D.hand)) D.hand = 0;   // (rung by hand: for bell.hand ticks, or until it is rung again. A raid's bell is its own)
  const on = raid || TOWN.t - D.foeT < BALANCE_CONFIG.bell.clear || D.hand > 0;   // (rung, until it has been gone a while)
  if (on && !D.on) hAlarm(raid); else if (!on && D.on) hAllClear();
  hBellTick();
}
// the bell called for (a raid's is rung for longer), or the all clear
function hBellCall(on, raid) {
  Object.assign(HDEF, on ? { on: 1, raid: raid ? 1 : 0, toll: raid ? 7 : 4, tt: 1, clear: 0, rung: 0, wait: 0, ringer: null } : { on: 0, raid: 0, toll: 2, tt: 40, clear: 1, ringer: null });
}
// its strokes, one after another, and its swing (in a friend's town as well, once the host says it has been called for: 99-alive.js)
function hBellTick() {
  const D = HDEF;
  if (D.toll > 0 && --D.tt <= 0) {
    const r = D.ringer;
    if (D.rung && !D.clear && r && r.act !== 'ring' && ++D.wait < 300) D.tt = 1;   // (after the first stroke it waits for whoever runs to the rope: a while, and no longer)
    else {
      D.rung = 1; D.toll--; D.tt = D.clear ? 100 : 46; D.swing = D.sw0 = D.clear ? 50 : 36; sfx(D.clear ? 'bellhi' : 'bell', 0);
      const p = hBelfry(); if (p) hFx('ring', p.x, p.y - 31, { r: D.clear ? 14 : 20, life: 30, col: '#ffd98a' });
      if (!D.toll) D.clear = 0;
    }
  }
  if (D.swing > 0) D.swing--;
}
// (2026-12-27) the rope pulled by a warden: the alarm for bell.hand ticks (everyone is woken and takes cover), or,
// pulled again while it rings, the all clear. A raid's bell is not to be stopped by hand. (In a friend's game it is
// asked of the town: 98-together.js HCO_RPC)
function hBellHand() {
  const D = HDEF; if (!HS || !hBelfry() || hRaidOn() || hRaidBellDue()) return false;
  if (D.on) { D.hand = 0; D.foeT = -9999; } else D.hand = TOWN.t + BALANCE_CONFIG.bell.hand;
  return true;
}
function hAlarm(raid) {
  const S = HS, D = HDEF; hBellCall(1, raid); D.rooms = null; for (const f of S.folk) if (!f.shel) f.shk = null;
  // whoever is out past the lamps hurries back (not those down the mine: they are as safe there as anywhere)
  for (const f of S.folk) if (f.out > 0 && f.st !== 'shaft') f.out = min(f.out, 40 + f.seed % 80);
  // and someone runs for the rope: whoever is nearest the belfry, and free to (not when a warden's own hand is on it)
  const b = hBellAt();
  if (b && !(D.hand > 0)) { let bd = 440; for (const f of S.folk) { if (f.out || f.st === 'come' || (f.chore && f.chore[0] === 'f')) continue; const d = abs(f.x - b[0]) + abs(f.y - b[1]) * 2; if (d < bd) { bd = d; D.ringer = f; } } }
  // whoever is asleep under a roof keeps their place there, before anyone who is up is sent to it
  for (const f of S.folk) if (f.in && !f.shel && f.st === 'home' && f.hk && f !== D.ringer) hShelterStay(f, f.hk);
  if (S.folk.length) hSay(raid ? 'The bell! Everyone under a roof' + (hKeepOpen() ? ': ' + hKeepNm() + ' first, then the houses.' : '.') : (D.hand > 0 ? 'The rope is pulled.' : TOWN.t - D.wind < 120 ? 'A tornado is coming for the town.' : 'Something is inside the walls.') + ' The bell rings, and the town takes cover' + (hKeepOpen() ? ': ' + hKeepNm() + ' first, then the houses.' : '.'), '#ff9a8a');
}
function hAllClear() {
  const out = HS.folk.some(f => f.shel); hBellCall(0); HDEF.rooms = null;
  if (out) hSay('The all clear: the town comes out, and goes back to what it was doing.', '#7ddc6f');
}
// the belfry, and where its ringer stands: a step out from its left post (the side away from the store's corner)
function hBelfry() { return hVilProps().find(q => q.bell) || null; }
function hBellAt() { const p = hBelfry(); return p ? [p.x - 15, p.y + 1] : null; }
// the belfry: two posts on a footing of stone, the headstock across them and a little roof of boards (the bell is drawn
// on its own, as it swings: hBellDraw)
HDRAW.belfry = function (K, lv, o) {
  const { rc, px } = K, Wd = HPAL.wood, S = HPAL.stone; K.begin(26, 48); const by = 47;
  K.stone(2, by - 3, 22, 4, S, true);
  K.post(4, by - 3, 34, Wd, 3); K.post(19, by - 3, 34, Wd, 3);
  rc(2, by - 38, 22, 3, Wd[2]); rc(2, by - 38, 22, 1, Wd[5]); rc(2, by - 35, 22, 1, Wd[0]);
  for (const x of [7, 18]) { px(x, by - 34, Wd[3]); px(x + (x < 10 ? 1 : -1), by - 34, Wd[2]); }
  rc(7, by - 12, 12, 1, Wd[3]); rc(7, by - 11, 12, 1, Wd[1]);   // (a rail low down, for the rope's cleat)
  rc(2, by - 14, 2, 2, HPAL.iron[3]);   // (the cleat the rope is tied off to, on the left post)
  K.roof(0, by - 47, 26, 10, 'wood', 6);
  K.tuft(0, by); K.tuft(22, by); o.bell = [13, by - 35]; o.door = 13;
};
// the bell, hung at (x, y) and swung by a (a pixel bell: each row slides a little further over as it swings), its clapper
// lagging, and its rope
function hBellDraw(c, x, y, a, rx, ry) {
  const B = ['#3c2412', '#6e4520', '#a0692a', '#d39a44', '#f2d27a'], W = [1, 2, 2, 3, 3, 3, 4, 4], s = sin(a);
  c.fillStyle = HPAL.wood[4]; c.fillRect(x - 1, y - 1, 3, 1);
  for (let r = 0; r < 8; r++) { const dx = round(s * r * .8), hw = W[r]; c.fillStyle = INK; c.fillRect(x + dx - hw - 1, y + r, hw * 2 + 3, 1); }
  c.fillStyle = INK; c.fillRect(x + round(s * 6.4) - 4, y + 8, 9, 1);
  for (let r = 0; r < 8; r++) {
    const dx = round(s * r * .8), hw = W[r], l = x + dx - hw;
    c.fillStyle = r === 7 ? B[2] : B[3]; c.fillRect(l, y + r, hw * 2 + 1, 1);
    c.fillStyle = B[4]; c.fillRect(l, y + r, 1, 1); c.fillStyle = B[1]; c.fillRect(l + hw * 2, y + r, 1, 1);
    if (r === 4) { c.fillStyle = B[2]; c.fillRect(l + 1, y + r, hw * 2 - 1, 1); }
  }
  c.fillStyle = B[0]; c.fillRect(x + round(s * 9) - 1 + round(-s * 2), y + 8, 2, 2);   // (the clapper)
  // the rope, from the wheel down to the cleat (or to a hand on it)
  c.fillStyle = '#c9b48a'; const x0 = x + 4 + round(s * 2), y0 = y + 1, n = max(1, ry - y0);
  for (let i = 0; i < n; i++) { const k = i / n; c.fillRect(round(lerp(x0, rx, k * k)), y0 + i, 1, 1); }
}
// the town keeps a belfry once it has a fire worth raiding (25-village.js puts it among the village's things)
function hBelfryList(list, p) {
  const s = hearthSprite('belfry', 0, 0), D = HDEF;
  list.push([p.y, 2, () => {
    const tx = p.x - s.ax, ty = p.y - s.h; ctx.drawImage(s.cv, tx, ty);
    const k = D.swing / D.sw0, a = sin((1 - k) * PI * 2) * k * .75, f = D.ringer, hand = f && f.act === 'ring' && !f.in;
    hBellDraw(ctx, tx + s.bell[0], ty + s.bell[1], a, hand ? round(f.x) + 2 : tx + 3, hand ? round(f.y) - 19 + round(k * 4) : ty + s.h - 15);
  }]);
}

// ---------------- the townsfolk take cover ----------------
// (2026-12-27) No longer everyone into the one hall. The keep and every house take in so many each: one more than twice
// their beds (shelter.per, shelter.more). The keep fills first (in by the side doors, round the fire); then the houses,
// the biggest first of those away from the side the raiders come from, and after them the ones on the raiders' side,
// the farthest from them first. Nothing that is alight takes anyone. Past all of it: down by the fire.
// The rooms there are, in the order they fill: [{ key, cap, n: how many have been sent there }]
function hShelterRooms() {
  const S = HS, K = BALANCE_CONFIG.shelter, R = S.raid, sd = R && !R.two ? (R.side | 0) : 0, mid = hMid(), more = hTech('charter') ? 2 : 0, out = [];
  for (const key in S.lots) {
    const L = S.lots[key]; if (L.lv < 1 || L.fire || (L.k !== 'house' && L.k !== 'keep')) continue; const d = hDef(L); if (!d.beds) continue;
    const far = sd ? (hLotAt(key)[0] - mid) * -sd : 0;
    out.push({ key, cap: (d.beds + (L.k === 'house' ? more : 0)) * K.per + K.more, n: 0, far, safe: key === HKEEP ? 2 : !sd || far >= -K.near ? 1 : 0 });
  }
  out.sort((a, b) => b.safe - a.safe || (a.safe ? b.cap - a.cap : 0) || b.far - a.far || (a.key < b.key ? -1 : 1));
  return out;
}
const hShelterOpen = o => { const L = HS.lots[o.key]; return !!L && L.lv > 0 && !L.fire; };
// whoever is already under one of those roofs when the bell rings stays there, while it has room (true: they do)
function hShelterStay(f, key) {
  const D = HDEF; if (!D.rooms) D.rooms = hShelterRooms(); const o = D.rooms.find(q => q.key === key);
  if (!o || o.n >= o.cap || !hShelterOpen(o)) return false; o.n++; f.shk = key; return true;
}
// where one of them is to go: [x, y, 1 under a roof or 0 by the fire] (f.shk: the roof they were sent to, kept while it stands)
function hShelterAt(f, i, houses) {
  const D = HDEF; if (!D.rooms) D.rooms = hShelterRooms();
  let o = f.shk ? D.rooms.find(q => q.key === f.shk) : null;
  if (o && !hShelterOpen(o)) { o.cap = 0; o = null; f.shk = null; }   // (alight, or gone: to another)
  if (!o) { o = D.rooms.find(q => q.n < q.cap && hShelterOpen(q)) || null; if (o) { o.n++; f.shk = o.key; } }
  if (o) { const p = hLotStand(o.key, f.seed, true); return [p[0], p[1], 1]; }
  return [hMid() + (i % 2 ? 1 : -1) * (15 + ((i * 7) % 5) * 6), HPLAN.fire + 3 + (i * 3) % 8, 0];
}
// while the bell has rung: true for anyone it has sent for cover (5-folk.js asks it before anything else they would do).
// A bucket line ordered in a raid still wants its hands, and whoever is walking in off the road comes on in
function hShelter(f, i, houses, T) {
  const D = HDEF;
  if (!D.on) { if (f.shel) hShelterEnd(f); return false; }
  if (f.st === 'come' || (f.chore && f.chore[0] === 'f') || (!f.job && T.C.some(q => q.k === 'fire' && (T.ch[q.id] | 0) < q.n))) {   // (hChore takes them to the fire)
    if (f.shel) { f.shel = 0; f.in = 0; f.shk = null; } return false;
  }
  if (!f.shel) {
    const stay = !!f.in && f.st === 'home' && !!f.hk && f !== D.ringer && (f.shk === f.hk || hShelterStay(f, f.hk));   // (asleep under a roof that kept their place when the bell rang, hAlarm: woken, and they stay where they are)
    f.shel = 1; if (!stay) { f.in = 0; f.shk = null; } f.pub = null; f.tool = null; f.wave = 0; f.cheer = 0; f.act = '';
    if (f.chore) hChoreEnd(f);
    if (f.chat) { if (f.chat.chat === f) f.chat.chat = null; f.chat = null; }
  }
  if (f === D.ringer) {   // (to the rope first, and pull until the bell has said it)
    const b = hBellAt();
    if (b && D.toll > 0 && !D.clear) { f.in = 0; hGo(f, b[0], b[1]); if (hStep(f, 1.25)) { f.act = 'ring'; f.face = 1; } else f.act = 'flee'; return true; }   // (at a run)
    D.ringer = null;
  }
  if (f.in) { const M = f.shk && HS.lots[f.shk]; if (!f.shk || (M && M.lv > 0 && !M.fire)) return true; f.in = 0; }   // (the roof over them is alight: out, and to another)
  const p = hShelterAt(f, i, houses); hGo(f, p[0], p[1]);
  if (hStep(f, .82)) { if (p[2]) f.in = 1; else { f.act = 'cower'; f.face = hMid() >= f.x ? 1 : -1; } }
  else f.act = 'flee';
  return true;
}
// the all clear: out again, and back to it (a load still in hand goes on to the store)
function hShelterEnd(f) {
  f.shel = 0; f.in = 0; f.act = ''; f.shk = null;
  if (f.st === 'haul') { const d = hStoreDoor(f.x); hGo(f, d[0], d[1]); return; }
  if (f.st === 'back' || f.st === 'chore' || f.st === 'come') return;
  f.st = f.job ? 'start' : 'idle'; f.t = 0; f.wait = 20 + f.seed % 120; f.ws = null; f.tool = null;
}
// how they look: running with an arm up, crouched by the fire with their arms over their heads, hauling on the rope
Object.assign(HACT, {
  flee: { pose(P, t) { P.armA = -2 + sin(t * .4) * .4; P.armExt = .95; P.armB = -1.6 - sin(t * .4) * .3; P.armBext = .8; P.lean = .14; return null; } },
  cower: { pose(P, t) { P.crouch = 5; P.lean = .3; P.head = .3; P.armA = -2.5 + sin(t * .3) * .08; P.armB = -2.3; P.armExt = .55; P.armBext = .55; return null; } },
  ring: { pose(P) { const k = HDEF.swing / HDEF.sw0, u = sin(min(1, k) * PI); P.armA = -2.7 + u * 1.5; P.armB = -2.5 + u * 1.5; P.armExt = 1; P.armBext = 1; P.crouch = u * 2.5; P.lean = -.06 + u * .12; return null; } }
});

// ---------------- the watch ----------------
// the town's bowmen and sentries: soldiers' coats in the first squad's colours, armed as the armoury has them
function hWatchLook(kind) {
  const a = hArmsA(), w = hArmsW(), key = kind + a + ':' + w, Lk = HDEF.looks;
  if (!Lk[key]) { const C = HCLS[kind]; Lk[key] = hLookMan(SK[hSoldierSk({ c: kind, sq: 0 })] || SK[28], hItem(C.wid[w]) || hItem(C.wid[0]), null, { kit: C.lk, k: .86 }); }
  return Lk[key];
}
function hFigAt(c, s, x, y, dir) { const X = round(x), Y = round(y); if (dir < 0) { c.save(); c.translate(X, Y); c.scale(-1, 1); c.drawImage(s.cv, -s.ox, -s.oy); c.restore(); } else c.drawImage(s.cv, X - s.ox, Y - s.oy); }
// a bowman up on a tower (x, y: where his feet are), with the shot hTowerTick keeps for him (W): drawing, loosing, or
// looking one way and the other while there is nothing to shoot at
function hWatchman(c, x, y, W) {
  const L = hWatchLook('bow'), since = W && W.shotT !== undefined ? HU.t - W.shotT : 1e9, gap = W && W.gap || 60;
  const s = since < 10 ? hFigure(L, 's', 0) : since < 220 && since > gap - 28 ? hFigure(L, 'a', 2) : hFigure(L, 'i', ((TOWN.t + round(x)) >> 5) & 1);
  hFigAt(c, s, x, y, since < 1500 ? W.dir || 1 : (((TOWN.t + round(x) * 13) / 520) | 0) & 1 ? 1 : -1);
}
// a picture with a place for one (s.man: [x, his feet, and the rows of it that stand in front of him]) and the one in it
function hManOn(c, s, sx, sy, W) {
  const m = s.man; if (!m) return; hWatchman(c, sx + m[0], sy + m[1], W);
  if (m[2] !== undefined) c.drawImage(s.cv, 0, m[2], s.w, m[3] - m[2] + 1, sx, sy + m[2], s.w, m[3] - m[2] + 1);   // (the rail, or the parapet, in front of him)
}
// two sentries on the walk of the north wall, each up and down its own stretch of it, a while at each end. The wall's
// picture (cv, drawn at wx: 40-walls.js) is drawn again over his legs, from the tops of the merlons to the coping, so he
// walks behind the parapet and shows through the gaps in it
function hSentryList(list, x0, x1, lv, cv, wx) {
  if (lv < 2 || !hKindOn('barracks') || !cv) return;
  const mid = hMid(), top = cv.height - 1 - (lv > 2 ? 17 : 13), r0 = top - 7, rh = 9, L = hWatchLook('pike');
  for (const sg of [-1, 1]) {
    // (on either side of the fire, the longest stretch of the north wall that runs without a step: 47-land.js)
    let a = 0, b = 0, wy = 0; for (const r of hWallLine().h) { if (r.sg > 0) continue; const p = sg < 0 ? min(r.x1 - 42, mid - 76) : max(r.x0 + 42, mid + 76), q = sg < 0 ? r.x0 + 42 : r.x1 - 42; if ((q - p) * sg > (b - a) * sg) { a = p; b = q; wy = r.y; } }
    if (abs(b - a) < 40) continue; const oy = wy + 3 - cv.height, y = oy + top + 1;
    const walk = abs(b - a) / .26, rest = 300, per = 2 * (walk + rest), t = (TOWN.t + (sg > 0 ? round(per * .37) : 0)) % per;
    let x, dir, mv = 1;
    if (t < walk) { x = a + (b - a) * t / walk; dir = sg; } else if (t < walk + rest) { x = b; dir = -sg; mv = 0; }
    else if (t < 2 * walk + rest) { x = b + (a - b) * (t - walk - rest) / walk; dir = -sg; } else { x = a; dir = sg; mv = 0; }
    if (x < x0 - 20 || x > x1 + 20) continue;
    const k = ((t / 7) | 0) % 6, sx = clamp(round(x) - 10 - wx, 0, cv.width - 20);
    list.push([wy + 2.5, 2, () => { hFigAt(ctx, hFigure(L, mv ? 'w' : 'i', mv ? k : (TOWN.t >> 5) & 1), x, y, dir); ctx.drawImage(cv, sx, r0, 20, rh, wx + sx, oy + r0, 20, rh); }]);
  }
}

// ---------------- the squads at their posts ----------------
const HBEAT_K = [[-.5], [.5], [-.84, .84]];   // (each squad's far turn, as a share of the half street out from the middle)
const hBeatCalm = (q, i) => i < 3 && q.n > 0 && !(HS.raid && HS.raid.seen) && !HDEF.on && G.dn > .3 && (q.ord === 'hold' || q.ord === 'move') && HU.t - (q.hurtT | 0) > 900;   // (move: on its way along the beat)
// where a posted squad should be now (P: its post): its post, or on a quiet day the next stop of its beat. A squad that
// went out after something at its gate is called back once it is a long way down the road (outside the walls: one that
// comes from the fire, or from the other gate, is on its way there)
function hBeatAt(i, q, P) {
  const D = HDEF, B = D.beat[i] || (D.beat[i] = { k: 0, at: 0, on: 0 });
  if (q.sally === 2 && q.ord === 'charge' && i < 2 && abs(q.cx - hGateX(P[0] < hMid() ? -1 : 1)) > 300 && !hInWalls({ x: q.cx, y: q.cy })) { q.ord = 'hold'; q.tgt = null; q.sally = 0; q.goal = null; q.ax = q.cx; q.ay = q.cy; q.form = HS.sq[i].form; q.key = ''; hBark(q.units.find(hAlive), 'Back to the gate.'); }
  if (!hBeatCalm(q, i)) { if (B.on) { B.on = 0; B.k = 0; B.at = 0; if (q.ord === 'hold' || q.ord === 'move') hSquadGo(q, P[0], P[1], P[2]); } return P; }
  const mid = hMid(), half = hTownHalf(), way = k => [mid + k * half, HPLAN.walk + (i === 2 ? 12 : -2), k < 0 ? PI : 0], K = HBEAT_K[i];
  const sd = i ? 1 : -1, pts = K.length > 1 ? [P, way(K[0]), P, way(K[1])] : hLedBy(q) ? [P, way(K[0]), P, [hGateX(sd) + sd * HLEAD().round, HPLAN.walk, sd < 0 ? PI : 0]] : [P, way(K[0])], n = pts.length, W = pts[B.k % n];   // (a leader's round goes some way down the road as well: 96-leaders.js)
  B.on = 1; if (q.goal || hypot(q.ax - W[0], q.ay - W[1]) > 10) return W;   // (on the way there)
  if (!B.at) { B.at = HU.t; return W; }
  if (HU.t - B.at < (B.k % n ? 240 : 840) + (i * 131) % 240) return W;   // (a while at each stop, longest at the post)
  B.k++; B.at = 0; q.form = 'column'; q.key = ''; return pts[B.k % n];
}
// out of a raid: whatever means harm and comes up the road to within a long bowshot of a gate squad's own gate
function hInterceptFoe(q, i) {
  if (i > 1 || !q.n || HS.raid) return null;
  const u0 = q.units.find(hAlive); if (!u0) return null; const sg = i ? 1 : -1, gx = hGateX(sg), mid = hMid(), half = hTownHalf(); let foe = null, fd = 170;
  for (const o of HU.list) { if (!hAlive(o) || o.team === 0 || o.calm || o.flee > 0 || o.prey || o.onlineRemote || (o.x - mid) * sg < half + 4 || abs(o.y - 184) > 110) continue; const d = hypot(o.x - gx, o.y - 184); if (d < fd && hHostile(u0, o, d)) { fd = d; foe = o; } }
  return foe;
}
