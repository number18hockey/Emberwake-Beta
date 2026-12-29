// ============================================================
//  THE HEARTH: a king (wish list of 2026-12-27, batch G).
//  A town left to itself long enough stops waiting. While every warden of it is away (further past the edge of its land
//  than BALANCE_CONFIG.king.near), a clock runs: two minutes for each of its people, the soldiers counted. Coming home
//  sets it back to nothing. When it runs out, by day and with no raid on, the one who has been in the town longest is
//  crowned: he leaves the roll, puts on a crown and a red robe, and two men-at-arms take their place at his shoulders
//  (the court: HKING.c, three who are drawn and walk as the town's people do, and are none of its hands).
//
//  From then on the town is his, for good (S.throne.on). Nothing in it is hostile to you: you may walk its streets, sit
//  at its fire, bring what you carry to its store, mend, ring the bell, beat out a fire and fight for it. But whatever would
//  change it is refused, to every member alike (HKING_NO: every way there is of building, raising, pulling down, giving
//  work, training and ordering soldiers, and answering for the town at its gate), with one line that says why. The
//  squads go to their posts and keep them. And the town goes on by itself (hKingRule): each morning everyone is put to
//  work, the town is set to work out a plan it lacks (98-craft.js), and one thing is decided, in this order: a bed for
//  whoever comes next, what a town should have (its own hall and a gate across each road among it), yards enough for
//  its mouths, the fire, a soldier, and then whatever standing thing can be raised, the cheapest first. The fire is
//  never left short of wood for it. Whoever waits in the street for the town's answer has it from the king (hKingGuests).
//  A town under a king does not rise against anyone (96-hearts.js hRevoltAsk).
//
//  By day the king walks his town at his own pace, from one building to the next and back to the fire, and stands a
//  while at each; at night, and while the street is cleared, he is in the keep (or the largest home) and his guards
//  keep its door. Spoken to (E), each has a few words.
//
//  The game the town runs on decides all of it. A friend's game is told the kingdom with the town (S.throne is of
//  HCO_CORE, 98-together.js) and where the three are with the rest of what lives (99-alive.js hCoLifeOut); the clock is
//  the host's alone (kingT, of HCO_LIGHT). What a friend asks of the town is refused where the town runs, and the line
//  comes back to them.
// ============================================================
const HKING = { c: [], key: '', act: 0, noT: -1e9, in: new WeakSet(), full: [] };
const HKK = () => BALANCE_CONFIG.king;
// k: the king, [name, look]; g: his guards; d: the day he was crowned; did: the day of his last decision; half: the town
// has said it wonders; away: ticks the town has been left to itself (not told to a friend's game)
function hThroneBlank() { return { on: 0, k: null, g: [], d: 0, did: 0, half: 0, away: 0 }; }
function hThroneSave() { const T = HS.throne || hThroneBlank(); return { throne: T.on ? { on: 1, k: T.k, g: T.g, d: T.d, did: T.did, half: T.half } : { on: 0, half: T.half }, kingT: round(T.away / 60) }; }
function hThroneLoad(S, d) {
  const q = d && d.throne && typeof d.throne === 'object' ? d.throne : null, T = S.throne = hThroneBlank(), who = v => Array.isArray(v) && typeof v[0] === 'string' && v[0] ? [v[0].slice(0, 12), SK[v[1] | 0] ? v[1] | 0 : 20] : null;
  if (q && q.on && who(q.k)) { T.on = 1; T.k = who(q.k); T.g = (Array.isArray(q.g) ? q.g : []).map(who).filter(Boolean).slice(0, 2); T.d = max(1, q.d | 0); T.did = q.did | 0; }
  T.half = q && q.half ? 1 : 0; T.away = max(0, num(d && d.kingT, 0)) * 60;
}
{ const f0 = hearthNew; hearthNew = function () { const S = f0.apply(this, arguments); S.throne = hThroneBlank(); return S; }; }
{ const f0 = hearthLoad; hearthLoad = function (d) { const r = f0.apply(this, arguments); if (HS) hThroneLoad(HS, d); return r; }; }
{ const f0 = hearthSave; hearthSave = function () { const o = f0.apply(this, arguments); if (o && HS) Object.assign(o, hThroneSave()); return o; }; }
// is the town a king's
const hKingdom = () => !!(HS && HS.throne && HS.throne.on);

// ---------------- left to itself ----------------
// is any warden of the town at home: on its land, or within king.near of it
function hKingNear() {
  const R = HKK().near, at = u => !!u && hClaimGap(u.x, u.y) < R; if (at(HU.cmd)) return true;
  if (hCoHost()) for (const P of hCoPeers()) if (at(P.cu)) return true;
  return false;
}
// how long the town must be left for a king: so many minutes for each of its people (in ticks)
const hKingNeed = () => (HS.folk.length + HS.army.length) * HKK().mins * 3600;
function hKingAway() {
  const S = HS, T = S.throne, B = HKK(), n = S.folk.length + S.army.length;
  if (!(B.on > 0) || !S.fire || n < B.people || S.folk.length < 2 || hKingNear()) { T.away = 0; if (T.half) { T.half = 0; hDirty(); } return; }
  const need = hKingNeed(); T.away++;
  if (!T.half && T.away >= need * B.warn) { T.half = 1; hSay('The town has begun to ask whether its warden is coming back.', '#b9bdd0'); }
  if (T.away >= need && G.dn > .3 && !S.raid && !hVilAlarm() && !hRevolt()) hCrown();
}
// the one who has been in the town longest is crowned, and two men-at-arms stand by him
function hCrown() {
  const S = HS, T = S.throne, d = hTownDay(), L = S.folk.filter(f => !f.evil && !f.ev && !f.riot); if (T.on || !L.length) return false;
  let f = L[0]; for (const o of L) if ((o.day0 || d) < (f.day0 || d)) f = o;
  const x = f.out ? hMid() + 18 : f.x, y = f.out ? HPLAN.fire + 10 : f.y, k = [f.n, f.sk]; if (!hFolkGone(f)) return false;
  T.on = 1; T.k = k; T.g = []; T.d = d; T.did = d; T.half = 0; T.away = 0;
  for (let i = 0; i < 2; i++) T.g.push([hNameNew(), 20 + ((Math.random() * 8) | 0)]);   // (hNameNew asks hNamesUsed, which has the king's name and the first guard's by now: below)
  const C = hCourt(); if (C[0]) { C[0].x = C[0].px = C[0].tx = x; C[0].y = C[0].py = C[0].ty = y; C.slice(1).forEach((q, i) => { q.x = q.px = q.tx = x + (i ? 9 : -9); q.y = q.py = q.ty = y + 4; }); }
  if (S.jobs) S.jobs.to = 'need'; hArmyStandDown(); hKingWork();
  hSay('While its warden was away, the town crowned ' + k[0] + ' its king. The ruling of it is the king\'s now.', '#ffd35a', { imp: 1 }); hDirty(); return true;
}
// (67-fallen.js: the names in use. Nobody who comes later is given one of theirs)
{ const f0 = hNamesUsed; hNamesUsed = function () { const u = f0.apply(this, arguments), T = HS && HS.throne; if (T && T.on && T.k) { u.add(T.k[0]); for (const q of T.g) u.add(q[0]); } return u; }; }

// ---------------- the court ----------------
// the king and his guards as they stand in this game: made from the town's record, and kept while the record names them
function hCourt() {
  const T = HS && HS.throne; if (!T || !T.on || !T.k) { if (HKING.c.length) { HKING.c = []; HKING.key = ''; } return HKING.c; }
  const key = SEED + '|' + T.k.join(':') + '|' + T.g.map(q => q.join(':')).join('|'); if (key === HKING.key) return HKING.c;
  const old = HKING.key.split('|')[0] === String(SEED) ? HKING.c : [], x = hMid() + 18, y = HPLAN.fire + 10; HKING.key = key;
  HKING.c = [T.k, ...T.g].map((q, i) => {
    const o = old.find(f => f.n === q[0]), f = o || hFolkNew(q[0], q[1], null); f.sk = q[1]; f.court = i ? 2 : 1; f.side = i === 1 ? -1 : 1;
    if (!o) { f.x = f.px = f.tx = x + (i ? f.side * 9 : 0); f.y = f.py = f.ty = y + (i ? 4 : 0); f.st = 'idle'; f.go = 0; f.wt = 60; }
    return f;
  });
  return HKING.c;
}
// where the king sleeps, and goes when the street is cleared: the keep, else the home with the most beds (null: none stands)
function hCourtHome() {
  const S = HS; if (S.lots[HKEEP] && S.lots[HKEEP].lv > 0 && !S.lots[HKEEP].fire) return HKEEP; let best = null, bb = 0;
  for (const k in S.lots) { const L = S.lots[k]; if (L.k !== 'house' || L.lv < 1 || L.fire) continue; const b = hDef(L).beds | 0; if (b > bb) { bb = b; best = k; } }
  return best;
}
// where he walks to next: a building of his town (one going up as soon as one that stands), or the fire
function hCourtNext(K) {
  const S = HS, B = HKK().walk, keys = Object.keys(S.lots).filter(k => (S.lots[k].lv > 0 || S.lots[k].up) && !S.lots[k].fire), mid = hMid();
  if (hVilEve() || !keys.length || Math.random() < B.fire) { const sd = Math.random() < .5 ? -1 : 1; hGo(K, mid + sd * frand(16, 30), HPLAN.fire + frand(8, 13)); K.lk = -sd; return; }
  hGoLot(K, keys[(Math.random() * keys.length) | 0]); K.lk = 0;
}
// one tick of the three, where the town runs
function hCourtTick() {
  const C = hCourt(); if (!C.length) return;
  const B = HKK().walk, K = C[0], night = G.dn <= .3, hide = night || hVilAlarm(), home = hCourtHome(), door = home ? hHomeDoor(home) : [hMid() + 18, HPLAN.fire + 10];
  for (const f of C) { f.px = f.x; f.py = f.y; f.t++; f.mv = 0; f.act = f.court === 1 ? 'reign' : 'ward'; }
  const out = d => { K.in = 0; K.x = K.px = d[0]; K.y = K.py = d[1]; K.rt = null; K.go = 0; };
  if (K.in && K.at !== home) out(HS.lots[K.at] ? hHomeDoor(K.at) : door);   // (his roof alight, or the town's hall finished in the night: out by the door he went in at, and on to the other)
  if (hide) { K.go = 0; K.wt = 0; if (!K.in) { hGo(K, door[0], door[1]); if (hStep(K, B.pace * (night ? 1 : B.run)) && home) { K.in = 1; K.at = home; } } }
  else {
    if (K.in) { out(door); K.wt = 40; }
    if (K.wt > 0) { K.wt--; if (K.lk) K.face = K.lk; }
    else if (K.go) { if (hStep(K, B.pace) || ++K.go > B.most) { K.go = 0; K.wt = B.stand[0] + ((Math.random() * (B.stand[1] - B.stand[0])) | 0); } }   // (most: a place he cannot get to is given up)
    else { hCourtNext(K); K.go = 1; }
  }
  // his guards: a step behind him as he walks, one at each shoulder; beside him where he stands; at the door while he is within.
  // Where a wall or a house close by his way leaves no room there, in his own footsteps (a place inside a house would be looked
  // for on the far side of it, and the guard gone round the back)
  const atDoor = K.in || (hide && hypot(K.x - door[0], K.y - door[1]) < 24);
  for (let i = 1; i < C.length; i++) {
    const g = C[i], sd = g.side, by = atDoor ? [[door[0] + sd * 10, door[1] + 3], [door[0], door[1] + 5 * i]] : K.mv ? [[K.x - K.face * 8, K.y + sd * 5], [K.x - K.face * 8 * i, K.y]] : [[K.x + sd * 10, K.y + 3], [K.x + sd * 8, K.y + 8], [K.x, K.y + 5 * i]];
    const o = atDoor ? door : [K.x, K.y], [tx, ty] = by.find(p => hOpenLine(o[0], o[1], p[0], p[1], 0)) || o;
    if (hypot(tx - g.tx, ty - g.ty) > 3) hGo(g, tx, ty);
    const d = hypot(g.x - g.tx, g.y - g.ty); if (d > 16 && (g.t + i * 20) % 40 === 0) g.rt = null;   // (fallen behind: the way to him is looked for afresh, not walked out to where he was)
    if (d > 2) hStep(g, B.pace * (d > 36 ? B.run : B.keep)); if (!g.mv) g.face = atDoor ? sd : K.face;
  }
}
// (44-windows.js: who is indoors. The king in his house is one of them: its windows are lit, and its count has him)
{ const f0 = hIndoors; hIndoors = function () { const n = f0.apply(this, arguments), K = HKING.c[0]; if (K && K.in && hKingdom() && !HKING.in.has(n)) { const k = K.at || hCourtHome(); if (k) { HKING.in.add(n); n[k] = (n[k] | 0) + 1; } } return n; }; }
// what a friend's game is told of them, and what it makes of it (99-alive.js hCoLifeOut, hCoLifeIn)
function hCourtOut() { return hCourt().map(f => [round(f.x), round(f.y), (f.face > 0 ? 1 : 0) | ((f.mv & 3) << 1) | (f.in ? 8 : 0)]); }
function hCourtIn(v) {
  const C = hCourt(), L = Array.isArray(v) ? v : [];
  for (let i = 0; i < C.length; i++) { const q = L[i], f = C[i]; if (!Array.isArray(q)) continue; const b = q[2] | 0; f.nx = hCoLand(q[0], HC.x0, HC.W); f.ny = hCoLand(q[1], HC.y0, HC.H); f.face = b & 1 ? 1 : -1; f.mvN = (b >> 1) & 3; f.in = b & 8 ? 1 : 0; }
}
function hCourtEase() {
  for (const f of hCourt()) {
    f.px = f.x; f.py = f.y; f.t++; f.act = f.court === 1 ? 'reign' : 'ward'; if (f.nx === undefined) continue; const dx = f.nx - f.x, dy = f.ny - f.y, d = hypot(dx, dy); if (d > 90) { f.x = f.px = f.nx; f.y = f.py = f.ny; f.mv = 0; continue; }
    if (d > .4) { const s = min(d, max(.5, d * .2)); f.x += dx / d * s; f.y += dy / d * s; f.mv = f.mvN || 1; f.ph += .3; } else f.mv = 0;
  }
}
// drawn among everything else that stands (14-view.js), with a lantern's light after dark
function hCourtList(list, lights, x0, x1, y0, y1, al) {
  for (const f of hCourt()) {
    if (f.in || f.x < x0 || f.x > x1 || f.y < y0 || f.y > y1) continue; const fx = lerp(f.px, f.x, al), fy = lerp(f.py, f.y, al);
    list.push([f.y, 2, () => hFolkDraw(f, fx, fy, true)]);
    if (hLanternOn(f)) lights.push([fx + f.face * 4, fy - 12, BALANCE_CONFIG.village.lantern.r, BALANCE_CONFIG.firelight.lamp]);
  }
}
// those of them out of doors, to be spoken to (15-warden.js hNearScan), and what each says
const hCourtAbout = () => hCourt().filter(f => !f.in);
const HCOURT_SAY = {
  king: ['The town keeps itself now, warden. You are welcome at its fire.', 'You were long on the road. Somebody had to see to things.', 'Walk where you like. Only the deciding is mine now.', 'It is a good town. I mean to leave it a better one.'],
  alarm: ['Not now, warden.'],
  guard: ['We go where the king goes.', 'Mind the king\'s way, warden.', 'A quiet day. I like a quiet day.', 'Nothing gets to the king but through us.']
};
function hCourtTalk(f) {
  const L = HCOURT_SAY[hVilAlarm() ? 'alarm' : f.court === 1 ? 'king' : 'guard'], turn = f.seed + floor(worldDays() * 3) + (f.said = (f.said | 0) + 1);
  const said = (f.court === 1 ? 'King ' : '') + f.n + ': ' + L[turn % L.length]; say(said, 'wick'); hWornSpeak(f, said); sfx('ui');
}
// how they look: the king's crown and red robe, a guard's helm and the king's colours over mail; and what each is called
{ const f0 = hTradeOf; hTradeOf = function (f) { return f.court ? (f.court === 1 ? 'king' : 'guard') : f0.apply(this, arguments); }; }
Object.assign(HLOOK, {
  king: { cut: 'robe', C: '#8c2030', c: '#ab3040', d: '#641624', e: '#ffd35a', b: '#c9a44a', leg: ['#8c2030', '#641624'] },
  guard: { cut: 'tabard', C: '#8c2030', c: '#ab3040', d: '#641624', e: '#ffd35a', b: '#2a1e18', M: '#8c8b97', m: '#6d6c7a', arm: ['#8c8b97', '#6d6c7a'] }
});
Object.assign(HHAT, {
  king(c) { c.fillStyle = '#c9a44a'; c.fillRect(-4, -8, 8, 2); c.fillStyle = '#ffd35a'; c.fillRect(-4, -9, 8, 1); c.fillRect(-4, -11, 1, 2); c.fillRect(-1, -12, 2, 3); c.fillRect(3, -11, 1, 2); c.fillStyle = '#fff1a8'; c.fillRect(-3, -9, 2, 1); c.fillStyle = '#d94a5a'; c.fillRect(0, -8, 1, 1); },
  guard(c) { c.fillStyle = '#6d6c7a'; c.fillRect(-4, -7, 9, 1); c.fillStyle = '#8c8b97'; c.fillRect(-3, -9, 7, 2); c.fillStyle = '#a8a7b2'; c.fillRect(-2, -10, 5, 1); c.fillStyle = '#4b4a56'; c.fillRect(-4, -6, 1, 3); }
});
Object.assign(HACT, {
  // the king: his hands behind his back, looking about him as he goes
  reign: { gait: 1, pose(P, t) { P.armA = 2.05; P.armB = 2.25; P.armExt = .62; P.armBext = .62; P.lean = -.05; P.head = -.06 + sin(t * .017) * .1; return null; } },
  // a guard: his spear upright in his hand
  ward: { gait: 1, pose(P) { P.wAng = -1.62; P.armA = .62; P.armExt = .72; P.head = -.05; return IT.halberd && IT.halberd.held ? IT.halberd : IT.flint_spear; } }
});
HSTILL.add('reign'); HSTILL.add('ward'); HLANTERN_ACT.push('reign', 'ward');

// ---------------- it is his to rule ----------------
// every way a member has of changing the town: each is refused while it is a king's, with the reason, unless it is the
// king's own doing (HKING.act). What a warden does with their own hands, for themselves, or in an hour of need is not
// here: bringing what they carry to the store, their gear, their beasts and emberkin, a fire beaten out, a bucket line,
// the bell, a blow, the peddler's bargains; nor what they bring the town from the wild, a lost blueprint for it to
// build from (hCraftUse) and the rare things it makes something of once (hWorkMake). Nor is anything the game does of
// itself (an offer nobody took comes back from the realm's market by hRealmTakeBack, a warden's press or none:
// 23-realm.js hRealmMarketDay)
const HKING_NO = ['hBuildAt', 'hBuild', 'hUpgrade', 'hRaze', 'hRaiseFire', 'hClearAt', 'hPaveAt', 'hGateLay', 'hGateRaise', 'hQueueMove', 'hTrain', 'hDrill', 'hOrderArmy', 'hRamBuild', 'hCraftStudy', 'hRecipeSet', 'hJoinPick',
  'hJobTo', 'hJobPri', 'hJobMore', 'hJobFewer', 'hJobSend', 'hJobFreeOne', 'hJobNeed', 'hJobDraft', 'hArmyTo', 'hPartySend', 'hPartyHome', 'hResearch', 'hDismiss', 'hSquadMerge', 'hOrder', 'hRally', 'hRealmBuy', 'hRealmSell', 'hRealmPost',
  'hRealmBid', 'hRealmCall', 'hRealmEnvoy', 'hRealmRaid', 'hWares', 'hSwear', 'hLeaveHouse', 'hTithe', 'hRivalEnvoy', 'hTermsSue', 'hTermsSend', 'hEvTakeIn', 'hEvBread', 'hEvFest', 'hEvSend', 'hConMoveTo'];
const HKING_WORD = 'The town has a king now: the ruling of it is no longer yours.';
// (said once in a while to whoever presses on; where the town runs for a friend, each time: it is what they are answered with)
function hKingNo(n) { if (HCO.as || TOWN.t - HKING.noT > 90) { HKING.noT = TOWN.t; sfx('deny'); hSqNo(HKING_WORD); } return n === 'hBuildAt' ? null : false; }
for (const n of HKING_NO) {
  const f0 = globalThis[n]; if (typeof f0 !== 'function') { console.warn('throne: nothing called ' + n); continue; }
  globalThis[n] = function () { return hKingdom() && !HKING.act ? hKingNo(n) : f0.apply(this, arguments); };
}
// a town with a king does not rise (96-hearts.js)
{ const f0 = hRevoltAsk; hRevoltAsk = function () { if (hKingdom()) return; return f0.apply(this, arguments); }; }
// (52-works.js: a building that waits for hands tells the warden what to do about it. It is not theirs to do any more)
{ const f0 = hWorkWait; hWorkWait = function () { if (hKingdom()) return; return f0.apply(this, arguments); }; }
// the fire raised by the king is seen at the fire and nowhere else: no banner, and the screen is left alone
{ const f0 = hFireSurge; hFireSurge = function () { if (!hKingdom()) return f0.apply(this, arguments); hFx('burst', hMid(), HPLAN.fire - 8, { life: 26 }); hFx('ring', hMid(), HPLAN.fire - 4, { life: 34, r: 60, col: '#ffb04a' }); if (HU.cmd && hAtHome(HU.cmd.x)) sfx('fire', 0); }; }

// ---------------- how he rules ----------------
// everyone to work: nobody stands free or waits to be trained, and every yard asks for all the hands it can take
function hKingWork() {
  const S = HS; let ch = 0; for (const f of S.folk) if (f.free || f.draft) { f.free = 0; f.draft = 0; ch = 1; }
  for (const k in S.lots) if (S.lots[k].w !== undefined) { delete S.lots[k].w; ch = 1; }
  if (ch) { hAssign(); hDirty(); }
}
// whether a cost leaves the fire its wood till morning (more: and so much wood besides)
const hKingSpare = (c, more) => !c || (!hLack(c) && (c[0] | 0) + (more || 0) <= max(0, hWoodSpare()));
const hKingCount = kind => { let c = 0; for (const k in HS.lots) if (HS.lots[k].k === kind) c++; return c; };
// ground that will take a kind: a home and what the town gathers about as near the fire as there is room, a yard some
// way out (rule.outer, rule.out); trees in the way count against a place: [x, y], or null. (full: the sizes that found no
// ground anywhere this morning. Nothing as large is looked for again till the next: a town built full, and still short of a
// dozen kinds, would be searched from end to end for each of them in the one tick)
function hKingSpot(kind, seed) {
  const F = hFoot(kind, 1, seed); if (HKING.act && HKING.full.some(q => F[0] >= q[0] && F[1] >= q[1])) return null;
  const A = hClaim(), c = BALANCE_CONFIG.build.cell, R = HKK().rule, want = R.outer.includes(kind) ? R.out : 0, L = []; let best = null, bs = 1e9;
  for (let y = A.cy - A.ry; y <= A.cy + A.ry; y += c) for (let x = A.cx - A.rx; x <= A.cx + A.rx; x += c) L.push([abs(hypot((x - A.cx) / A.rx, (y - A.cy) / A.ry) - want) * A.rx, x, y]);
  L.sort((a, b) => a[0] - b[0]);
  for (const [d, x, y] of L) {
    if (d >= bs) break; const at = hGridAt(kind, x, y, seed); if (hFreeWhy(kind, at[0], at[1], { seed })) continue;
    const s = d + HFREE.chk.fell.length * R.fell; if (s < bs) { bs = s; best = at; }
  }
  if (!best && HKING.act) HKING.full.push(F);
  return best;
}
// whether nothing has been put down on the hall's own ground behind the fire, as wide as the hall will ever be (the old
// street's plots were laid out beside it, and are not in its way)
function hKingHallClear() {
  const c = BALANCE_CONFIG.build.cell, [fw, fd] = hFoot('keep', HB.keep.lv.length, 0), x = hMid(), y = HPLAN.keep, b = [x - fw * c / 2, y - fd * c, x + fw * c / 2, y];
  for (const k in HS.lots) if (HS.lots[k].x !== undefined && hBoxHit(b, hLotBox(k))) return false; return true;
}
function hKingPut(kind) {
  const D = HB[kind]; if (!D || !hKingSpare(D.lv[0].c)) return false;
  if (kind === 'keep' && hKingHallClear()) { if (HS.lots[HKEEP] || hKindWhy('keep') || hWhyNot(HKEEP, 'keep')) return false; hBuild(HKEEP, 'keep'); if (!HS.lots[HKEEP]) return false; }   // (the town's own hall has its place behind the fire: his, once it stands. With another building on that ground it goes where any other may, by the next line)
  else { if (hKindWhy(kind)) return false; const seed = (Math.random() * 97) | 0, at = hKingSpot(kind, seed); if (!at || !hBuildAt(kind, at[0], at[1], seed)) return false; }
  hKingSay('By the king\'s order a ' + D.lv[0].n.toLowerCase() + ' is going up.'); return true;
}
// the cheapest of what stands and can be raised (ok: which lots are asked)
function hKingRaise(ok) {
  const S = HS; let best = null, bc = 1e9;
  for (const k in S.lots) { const L = S.lots[k], N = hNext(L); if (L.up || L.lv < 1 || !N || !ok(L) || hUpgradeWhy(k) || !hKingSpare(N.c)) continue; const c = N.c.reduce((a, b) => a + (b | 0), 0); if (c < bc) { bc = c; best = k; } }
  if (!best) return false; const n = hDef(S.lots[best]).n.toLowerCase(); if (!hUpgrade(best)) return false;
  hKingSay('By the king\'s order the ' + n + ' is being raised.'); return true;
}
// the fire a step greater, when it can be and a day of the greater fire's wood is left over besides
function hKingFire() {
  const S = HS, N = HFIRE[S.fire + 1]; if (!N || hFireWhy() || !hKingSpare(N.c, (1 + .5 * (S.fire + 1)) * (3 + S.fire) * hFuelK())) return false;
  const u = UI.open, sel = TOWN.sel; if (u === 'town') UI.open = ''; TOWN.sel = null;   // (whatever a warden has open stays open: 1-hearth.js hRaiseFire shuts the town's book for a fire they raised themselves)
  let ok = false; try { ok = hRaiseFire(); } finally { if (u === 'town' && !UI.open) UI.open = u; TOWN.sel = sel; }
  if (ok) hKingSay('By the king\'s order the fire is raised: ' + N.n.toLowerCase() + '.'); return ok;
}
// a gate laid out across a road of the town, for its people to build (7-raids.js hGateLay): the road whose gate is the
// lesser, while that is less than most (1: a road with none. The walls come with the first)
function hKingGate(most) {
  let sd = 0, lv = most;
  for (const s of [-1, 1]) { const g = hGateOf(s); if (!g.up && g.lv < lv && !hGateWhy(s) && hKingSpare(HGATE[g.lv + 1].c)) { lv = g.lv; sd = s; } }
  if (!sd || !hGateLay(sd)) return false;
  hKingSay(lv ? 'By the king\'s order the ' + hSideW(sd) + ' gate is being made stronger.' : 'By the king\'s order a gate is going up across the ' + hSideW(sd) + ' road.'); return true;
}
// (told as the town's news while a warden is there to hear it; else it is in the chronicle)
function hKingSay(text) { (hKingNear() ? hSay : hLog)(text, '#b9bdd0'); }
// (and what he has done is not heard by a warden who is not there)
{ const f0 = sfx; sfx = function () { if (HKING.act && !hKingNear()) return; return f0.apply(this, arguments); }; }
// one thing decided: what it was ('' when there was nothing to do, or nothing to do it with)
function hKingDecide() {
  const S = HS, R = HKK().rule, n = S.folk.length + S.army.length;
  if (n + R.beds > hBeds() && (hKingRaise(L => L.k === 'house') || hKingPut('house'))) return 'beds';
  for (const k of R.want) if (k === 'gate' ? hKingGate(1) : !hKingCount(k) && hKingPut(k)) return k;
  for (const k in R.per) if (hKingCount(k) * R.per[k] < n && hKingPut(k)) return k;
  if (hKingFire()) return 'fire';
  if (S.army.length < min(hArmyCap(), floor(n * R.army))) for (const c of R.arms) if (HCLS[c] && !hTrainWhy(c) && hKingSpare(HCLS[c].c) && hTrain(c)) return 'train';
  if (hKingRaise(() => true) || hKingGate(HGATE.length - 1)) return 'raise';
  return '';
}
// a plan for the town to work out by the fire (98-craft.js), while it is at none: the first thing on his list that it does
// not know how to build, and that its fire could soon carry
function hKingStudy() {
  const S = HS, C = S.craft; if (!C || C.study || HCRAFTS.all) return false;
  for (const k of HKK().rule.want) { const key = hCraftKey(k); if (HCRAFT[key] && !C.known[key] && hCraftFire(key) <= S.fire + 1) return hCraftStudy(key, true); }
  return false;
}
// (a plan worked out under a king is his town's news, in its chronicle: no banner across a warden's screen)
{ const f0 = hCraftLearn; hCraftLearn = function (keys, how) { if (!hKingdom() || how !== 'study') return f0.apply(this, arguments); const b = G.banner, a = HKING.act; HKING.act = 1; try { return f0.apply(this, arguments); } finally { HKING.act = a; G.banner = b; } }; }
// whoever waits in the street for the town's answer has it from the king (57-visitors.js): a family off the burned farms is
// given what beds there are, and the town its festival when the store can bear one. (A peddler's bargains, and a
// stranger's, are a warden's own to strike or leave)
function hKingGuests() {
  const S = HS, ev = S.life && S.life.ev; if (!ev || !ev.told) return false;
  if (ev.k === 'refugees') { const n = min(ev.n, max(0, hBeds() - S.folk.length - S.army.length)); if (n > 0) { hEvTakeIn(n); return true; } }
  else if (ev.k === 'festival' && hKingSpare(hC(BALANCE_CONFIG.village.events.festival.cost))) { hEvFest(); return true; }
  return false;
}
// (57-visitors.js says "you took them in" of whoever answered. Here it was not you)
{ const f0 = hSay; hSay = function (t) { if (HKING.act && typeof t === 'string' && t.includes(': you took them in')) arguments[0] = t.replace(': you took them in', ': the king took them in'); return f0.apply(this, arguments); }; }
// each morning: everyone to work, a plan to work out, and one thing decided while nothing else is going up
function hKingRule() {
  const S = HS, T = S.throne; T.did = hTownDay(); HKING.full.length = 0; hKingWork(); hDirty();
  HKING.act = 1; try {
    hKingStudy();
    if (S.queue.filter(k => S.lots[k] && S.lots[k].up).length + (S.gate.w.up ? 1 : 0) + (S.gate.e.up ? 1 : 0) >= HKK().rule.sites) return '';
    return hKingDecide();
  } finally { HKING.act = 0; }
}

// ---------------- each tick ----------------
function hKingTick() {
  const S = HS, T = S.throne || (S.throne = hThroneBlank()), R = HKK().rule;
  if (!T.on) { hKingAway(); return; }
  hCourtTick();
  if (G.dn <= .3 || S.raid || hVilAlarm()) return;
  if (T.did !== hTownDay() && G.clock > R.from && G.clock < R.to) hKingRule();
  if (TOWN.t % 120 === 7 && S.life && S.life.ev) { HKING.act = 1; try { hKingGuests(); } finally { HKING.act = 0; } }
}
function hKingGuestTick() { hCourtEase(); }
{ const f0 = hLifeTick; hLifeTick = function () { f0.apply(this, arguments); if (!HS) return; if (hCoGuest()) hKingGuestTick(); else hKingTick(); }; }
