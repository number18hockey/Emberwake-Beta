// ============================================================
//  THE HEARTH: the fireside. What makes the fire home, and not only a light.
//  What you come back to. People sit down together about the fire; someone stirs the pot, and someone tells a story when
//  it is dark; those with no bed of their own sleep beside it in a bedroll; they wave when you come in from far off. A dog
//  came in along the road the day the fire was lit, and stayed: it runs out to meet you, and lies by you. And stay by the
//  fire a little yourself, and you sit down too.
//  None of it is saved, none of it can be hurt, and none of it changes anything. It is worked out afresh from the town, and
//  a friend's game has its own.
//    hSideTick     a tick of it (55-homes.js hLifeTick)          hSideList   what of it stands: the bedrolls, the dog (14-view.js)
//    hEveSpot      where the idle go late in the day, and what they do there (5-folk.js)
//    hSideNight    a night spent by the fire: some of it, or all (5-folk.js)      hSeatFree   a seat, for an idle hour by day
//    hSitting      whether the warden has sat down (13-figures.js)                hSleepRig   someone asleep under a blanket
//    hSideNear     what the warden can do here: pat the dog (55-homes.js)
//  Its numbers: BALANCE_CONFIG.fireside
// ============================================================
// key: the country it all belongs to. dog: the hearth's dog, once it has come; wait: how long until it does. away: whether
// the warden has been far from home since they were last met; metD, metF: when the dog, and the people, last made
// something of it; by: whether they were by the fire a moment ago. bare: the folk with no bed of their own; rolls: a place
// to lie for each. nt, n, spots: who is up by the fire tonight, counted anew each tick; up: how many there were. et, eve:
// the same of the idle, late in the day. spr: the dog's pictures, once made
const HSIDE = { key: '', dog: null, wait: -1, away: 0, metD: -1e9, metF: -1e9, by: 0, bare: [], rolls: [], nt: -1, n: 0, up: 0, spots: [], et: -1, eve: 0, spr: {} };
function hSideBegin() { Object.assign(HSIDE, { key: HC.key, dog: null, wait: -1, away: 0, metD: -1e9, metF: -1e9, by: 0, bare: [], rolls: [], nt: -1, n: 0, up: 0, spots: [] }); }
const hSideLit = () => !!HS && HS.fire > 0 && !HS.low;

// ---------------- the people about it ----------------
// Late in the day the idle go to the fire: to a seat first, then to a ring on the ground before it (25-village.js hVilSpots).
// Where there are three of them or more the first has something to do for the rest: stirs the pot while there is supper, and
// tells a story when there is not. [x, y, act, -, which way they face]
const hPotAt = () => HS.fire < 3 ? [hMid(), HPLAN.fire, 0] : hVilProps().some(p => p.fire) ? [hMid() - 72, 217, 1] : null;   // (the cookfire's, once there is one with a pot of its own; else over the hearth itself. The third: on which side of it to stand. None while a building stands on the cookfire's ground: 25-village.js)
const hTellAt = () => [hMid() + (HS.fire >= 3 ? 30 : 24), HPLAN.fire + 5, 'tell', 0, -1];
function hStirAt() { const p = hPotAt(); return p[2] ? [p[0] + 13, p[1] + 1, 'stir', 0, -1] : [p[0] + 20, p[1] + 4, 'stir', 0, -1]; }
function hEveSpot(k, spots) { const A = HSIDE; if (A.et !== TOWN.t) { A.et = TOWN.t; A.eve = HS.folk.filter(g => g.st === 'idle' && !g.job && !g.out).length; } const c = A.eve > 2 ? 1 : 0; return c && !k ? (hSupOn() && hPotAt() ? hStirAt() : hTellAt()) : spots[(k - c) % spots.length]; }
// by day: one of the seats, if nobody idle has it
function hSeatFree(f) {
  if (!hSideLit() || Math.random() > BALANCE_CONFIG.fireside.seat) return null;
  const L = hVilSpots().filter(q => q[3] && !HS.folk.some(g => g !== f && g.st === 'idle' && g.seat && g.seat[0] === q[0])); return L.length ? fpick(L) : null;
}
// After dark. Those with a bed go to it, but a few sit up a while first; those with none sit up too, and then lie down in a
// bedroll of their own. Nobody lies down, or sits, while there is something about; and someone spoken to is awake again a
// while (woke: 5-folk.js hFolkTalk). True while they are by the fire
const hSideCalm = () => hSideLit() && !hNightOneAt() && !hVilAlarm() && !HWD.danger;
const hSideUp = () => G.clock > .5 && G.clock < BALANCE_CONFIG.fireside.up;
function hLateFor(f) { return f.hk && !f.pub && f.seed % 3 === 0 && hSideUp() && hSideCalm() && HS.folk.filter(g => g.late).length < BALANCE_CONFIG.fireside.late ? 1 : 0; }
function hSideNight(f, i) {
  const A = HSIDE, calm = hSideCalm(), up = hSideUp(), mid = hMid(); if (f.hk && !(f.late && calm && up)) { if (f.late) { f.late = 0; hGoLot(f, f.hk); } return false; }
  if (A.nt !== TOWN.t) { A.nt = TOWN.t; A.up = A.n; A.n = 0; A.spots = hVilSpots(); }
  const j = calm && !up && !f.hk && !(f.woke > TOWN.t) ? A.bare.indexOf(f) : -1, bed = j >= 0 && A.rolls[j] || null, k = bed ? 0 : A.n++;   // (k: a place of its own among those who are up)
  const q = bed ? [bed[0], bed[1], 'sleep', 0, bed[2]] : !calm ? [mid + (i % 2 ? 1 : -1) * (15 + ((i * 7) % 5) * 6), HPLAN.fire + 3 + (i * 3) % 8, 'warm'] : up && !k && A.up > 2 ? hTellAt() : A.spots[(k - (up && A.up > 2 ? 1 : 0)) % A.spots.length];
  hGo(f, q[0], q[1]); if (hStep(f, hNightOneAt() ? .9 : .5)) { f.act = q[2]; f.sat = hSatAs(q[2]); f.face = q[4] || (mid >= f.x ? 1 : -1); }   // (at a run, the first night, once the wolves are heard: 69-first-hour.js)
  return true;
}
const hSatAs = a => a === 'sit' || a === 'rest' ? a : '';   // (sat down, and still sitting if they fall to talking: 5-folk.js hFolkDraw)
// what someone is at by the fire, in a few words (42-townlife.js hFolkNow)
function hSideNow(f) { return f.act === 'sleep' ? 'asleep by the fire' : f.act === 'stir' ? 'stirring the pot' : f.act === 'tell' ? 'telling a story by the fire' : f.st === 'home' && hSatAs(f.act) ? 'sitting by the fire' : null; }
Object.assign(HTALK, { tell: ['...and when they looked back, the light was still there. So they walked toward it. That is the end. Well, it is the start.', 'Shh. This is the good part.', 'My grandmother told it better. She did all the voices.'] });

// ---------------- the bedrolls ----------------
// One for each of the folk with no bed, so many at the most: beside the fire, out of the way of it, rolled up by day.
// [x, y, which way the feet lie (to the fire: their feet are warm)]
function hRolls() { const mid = hMid(); return [[-73, 161, 1], [73, 162, -1], [-80, 170, 1], [81, 171, -1], [-63, 146, 1], [54, 146, -1]].filter(r => !hUnderLot(mid + r[0], r[1])).slice(0, BALANCE_CONFIG.fireside.rolls).map(r => [round(mid + r[0]), r[1], r[2]]); }
const hRollOpen = () => G.clock > .6 || G.clock < .02;   // (spread out at dusk, rolled up again once the sun is up)
const HBLANKET = [['#2c3a56', '#3f5276', '#d9cfb4'], ['#2c5533', '#3f7443', '#e0d4b8'], ['#7a5c28', '#a07d38', '#eee0b8'], ['#46375e', '#624f80', '#d6cbe4'], ['#275558', '#3a7678', '#dfe6d6'], ['#5b4a38', '#7d674d', '#e6d8b8']];
Object.assign(HDRAW, {
  // a bedroll: lv is whose (its blanket's colour, by twos) and whether it is spread (the odd ones)
  bedroll(K, lv, o) {
    const { rc, px } = K, B = HBLANKET[(lv >> 1) % HBLANKET.length], C = HPAL.cloth;
    if (lv & 1) { K.begin(26, 8); const by = 7; rc(1, by - 2, 23, 3, C[1]); rc(1, by - 2, 23, 1, C[3]); rc(1, by - 4, 6, 3, C[4]); rc(1, by - 4, 6, 1, C[5]); rc(8, by - 4, 15, 4, B[0]); rc(8, by - 4, 15, 1, B[1]); rc(8, by - 4, 2, 4, B[2]); o.door = 12; return; }
    K.begin(14, 9); const by = 8; rc(1, by - 6, 11, 7, B[0]); rc(1, by - 6, 11, 2, B[1]); rc(3, by - 6, 1, 7, C[1]); rc(9, by - 6, 1, 7, C[1]); rc(11, by - 6, 2, 7, B[1]); px(11, by - 3, B[2]); px(12, by - 4, B[0]); px(12, by - 2, B[0]); rc(1, by, 11, 1, 'rgba(10,7,20,.35)'); o.door = 6;
  },
  // a log to sit on, drawn up to the first fire (lv 1: with a blanket thrown over it)
  logseat(K, lv, o) {
    const { rc, px } = K, W = HPAL.wood, B = HBLANKET[0]; K.begin(22, 9); const by = 8;
    rc(1, by - 5, 19, 6, W[2]); rc(1, by - 5, 19, 1, W[4]); rc(2, by - 4, 17, 1, W[3]); rc(1, by, 19, 1, W[0]); for (const x of [4, 8, 13]) { px(x, by - 3, W[1]); px(x + 1, by - 2, W[1]); }
    rc(17, by - 5, 4, 6, W[4]); rc(18, by - 4, 2, 4, W[5]); px(18, by - 3, W[3]); px(19, by - 2, W[3]); px(3, by - 6, W[3]);
    if (lv) { rc(4, by - 6, 7, 6, B[0]); rc(4, by - 6, 7, 2, B[1]); rc(4, by - 2, 7, 1, B[2]); rc(4, by, 1, 1, B[2]); rc(7, by, 1, 1, B[2]); rc(10, by, 1, 1, B[2]); }
    o.door = 10;
  }
});
// someone asleep, on their back, their head to the left of (0, 0), under a blanket that rises and falls (k: 0 or 1)
function hSleepRig(c, S, B, k) {
  c.fillStyle = HPAL.cloth[1]; c.fillRect(-12, -2, 23, 2); c.fillStyle = HPAL.cloth[4]; c.fillRect(-12, -4, 7, 3);
  c.save(); c.translate(-8, -5); c.rotate(-PI / 2); c.drawImage(S.head, -(S.head.width >> 1), -(S.head.height >> 1)); c.restore();
  c.fillStyle = B[0]; c.fillRect(-5, -5, 15, 5); c.fillRect(-4, -6 - k, 9, 2 + k); c.fillStyle = B[1]; c.fillRect(-4, -6 - k, 9, 1); c.fillRect(5, -5, 4, 1); c.fillRect(8, -6, 2, 2);
  c.fillStyle = B[2]; c.fillRect(-5, -5, 2, 5);
}
// (one of the folk: 5-folk.js hFolkDraw. The blanket is the one of the bedroll they lie on)
function hSleepDraw(f, S, x, y) { const j = max(0, HSIDE.rolls.findIndex(r => abs(r[0] - f.x) < 6 && abs(r[1] - f.y) < 4)), br = sin((TOWN.t + f.seed) * .035) > .1 ? 1 : 0; hPicKept('s' + f.n + '|' + f.seed, 1, 0, f.face + '|' + j + '|' + br + '|' + (TOWN.t >> 8), c => { c.save(); c.scale(f.face, 1); hSleepRig(c, S, HBLANKET[j % HBLANKET.length], br); c.restore(); }, x, y); }   // (9.1: their picture kept between frames, drawn again as they breathe: 13-figures.js hPicKept)

// ---------------- how they sit, stir and tell ----------------
Object.assign(HACT, {
  rest: { pose(P, t) { P.crouch = 6.2; P.lean = -.06; P.armA = .5; P.armB = .72; P.armExt = .82; P.armBext = .8; P.head = .04 + sin(t * .017) * .06; return null; } },   // (on the ground, arms about the knees)
  stir: { pose(P, t) { const a = t * .09; P.lean = .2; P.head = .16; P.armA = .8 + sin(a) * .2; P.armExt = .92 + cos(a) * .08; P.armB = 1.5; P.armBext = .6; return null; }, prop(c, P) { const h = hTLHand(P, true); c.fillStyle = HPAL.wood[4]; for (let i = 0; i < 7; i++) c.fillRect(round(h[0] + i * .75), round(h[1] + i * .7) - 1, 1, 1); c.fillStyle = HPAL.wood[2]; c.fillRect(round(h[0]) + 5, round(h[1]) + 4, 2, 2); } },
  tell: { pose(P, t) {   // (a story wants both hands: how big it was, where it went, and then very quietly)
    const k = ((t / 150) | 0) % 4, s = sin(t * .11); P.bob += sin(t * .13) * .5; P.head = sin(t * .05) * .1;
    if (k === 0) { P.armA = -.5 + s * .18; P.armB = -2.6 - s * .18; P.armExt = P.armBext = 1; } else if (k === 1) { P.armA = .1 + s * .12; P.armExt = 1; P.armB = 1.7; P.lean = .1; } else if (k === 2) { P.armA = .7 + s * .3; P.armB = .9 - s * .3; P.armExt = P.armBext = .8; P.lean = .16; P.crouch = 1.5; } else { P.armA = -1.7 + s * .25; P.armExt = .95; P.armB = 1.4; P.lean = -.06; }
    return null;
  } }
});

// ---------------- the warden sits down ----------------
// Stand still by the fire a few seconds, with nothing about, and you sit; move, or lift a hand, and you are up at once
// (sitT: the ticks a warden has stood still there. Yours; and that of whoever plays here with you, as each game sees it)
const hSatDown = u => (u.sitT | 0) > BALANCE_CONFIG.fireside.sit, hSitting = () => !!HU.cmd && hSatDown(HU.cmd);
function hSideStill(u, own) {
  const N = BALANCE_CONFIG.fireside.near, dx = u.x - hMid(), dy = u.y - HPLAN.fire;
  const ok = hSideLit() && u.st === 'idle' && !u.dead && !u.hid && !u.guard && !(u.moving > .05) && abs(dx) < N[0] && dy > -N[1] && dy < N[2] && !hRaidOn() && !(own && (HWD.act || HWD.fall > 0 || HWD.danger || TOWN.cmdv || HSWIM.in));
  u.sitT = ok ? (u.sitT | 0) + 1 : 0; if (own && abs(dx) > 5 && (hSatDown(u) || hResting())) { u.ang = dx < 0 ? 0 : PI; u.face = dx < 0 ? 1 : -1; }   // (facing the fire)
}

// ---------------- home again ----------------
// In out of the dark, or from a good way off: whoever is about the fire waves, one after another, the children jump, and the
// dog is already on its way
function hSideHail(u) {
  const A = HSIDE, F = BALANCE_CONFIG.fireside, mid = hMid(), D = A.dog; let n = 0;
  if (D && D.st !== 'come' && TOWN.t - A.metD > F.met[0]) { A.metD = TOWN.t; hDogTo(D, 'greet'); D.wag = 240; hDogSay(D, 'yip'); }
  if (TOWN.t - A.metF <= F.met[1]) return; A.metF = TOWN.t;
  for (const f of HS.folk) if (!f.out && !f.in && f.act !== 'sleep' && abs(f.x - mid) < 170 && f.y < 260) f.hail = 24 + 13 * n++;   // (5-folk.js hFolkWave)
  for (const e of HVIL.ppl) if (e.k === 'kid' && !e.gone && e.st === 'play') e.cheer = 60;
}

// ---------------- the hearth's dog ----------------
// Bigger than the dogs of the homes, and older. st: come (in along the road, the first time), place (to its place by the
// fire), lie, stroll (about, to someone sitting or for a sniff), sit, greet (out to meet you), joy, heel (at your side), see
// (sat at the last lamp, looking after you), by (beside you as you sit), guard (something is about)
const HDOG_ART = {
  stand: ['............bb..', '...........dbbb.', '.w.........dbkbn', '..w........dbbww', '..bbbbbbbbbbbww.', '..bbbbbbbbbbww..', '..bbbbbbbbbbww..', '..dbbbbbbbbbw...', '..db.db...bb.b..', '..b..b....b..b..', '..w..w....w..w..'],
  wag: ['............bb..', '...........dbbb.', '...........dbkbn', '.w.........dbbww', 'w.bbbbbbbbbbbww.', '..bbbbbbbbbbww..', '..bbbbbbbbbbww..', '..dbbbbbbbbbw...', '..db.db...bb.b..', '..b..b....b..b..', '..w..w....w..w..'],
  walk0: ['............bb..', '...........dbbb.', '.w.........dbkbn', '..w........dbbww', '..bbbbbbbbbbbww.', '..bbbbbbbbbbww..', '..bbbbbbbbbbww..', '..dbbbbbbbbbw...', '..db.db...bb.b..', '.b....b..b....b.', '.w....w..w....w.'],
  walk1: ['............bb..', '...........dbbb.', '.w.........dbkbn', '..w........dbbww', '..bbbbbbbbbbbww.', '..bbbbbbbbbbww..', '..bbbbbbbbbbww..', '..dbbbbbbbbbw...', '...ddb.....bdb..', '...bb......bb...', '...ww......ww...'],
  run0: ['..............bb..', '.............dbbb.', '.............dbkbn', 'ww...........dbbww', '..bbbbbbbbbbbbbww.', '..bbbbbbbbbbbbww..', '..bbbbbbbbbbbww...', '.dbb.......bbbb...', 'wb...........bbb..', 'w..............ww.'],
  run1: ['...........bb..', '..........dbbb.', 'ww........dbkbn', '..w.......dbbww', '..bbbbbbbbbbww.', '..bbbbbbbbbww..', '..bbbbbbbbbww..', '...dbbbbbbb....', '....ddbbdb.....', '.....wwww......'],
  sit: ['.......bb..', '......dbbb.', '......dbkbn', '......dbbww', '......bbww.', '.....bbbww.', '....bbbbww.', '...bbbbbbw.', '..dbbbbbbb.', '..dbbbb.bb.', 'wwdbbww.ww.'],
  sitw: ['.......bb..', '......dbbb.', '......dbkbn', '......dbbww', '......bbww.', '.....bbbww.', '....bbbbww.', 'w..bbbbbbw.', '.wdbbbbbbb.', '..dbbbb.bb.', '..dbbww.ww.'],
  lie: ['...........bb..', '..........dbbb.', '..........dbkbn', '...bbbbbbbdbbww', '..bbbbbbbbbbww.', '.wdbbbbbbbbbw..', 'wwdbbb.wbbbwww.'],
  nap: ['...bbbbbbb.dbb..', '..bbbbbbbbbdbbb.', '.wdbbbbbbbbbkbbn', 'wwdbbb.wwbbbwwww'],
  curl0: ['...bbbbbb....', '.bbbbbbbbbb..', 'bbbbbbbbdbbb.', 'bbbbbbbbdbkbn', 'dwwwbbbbbbbww', '.dwwwwwwwbb..'],
  curl1: ['....bbbb.....', '..bbbbbbbb...', '.bbbbbbbbbb..', 'bbbbbbbbdbbb.', 'bbbbbbbbdbkbn', 'dwwwbbbbbbbww', '.dwwwwwwwbb..']
};
const HDOG_PAL = { b: '#b57f45', d: '#77502e', w: '#efe0bf', k: '#1a1420', n: '#2c2028' };
const hDogSpr = f => HSIDE.spr[f] || (HSIDE.spr[f] = outlined(spr(HDOG_ART[f], HDOG_PAL)));
// its voice: a bark for a foe (56-livestock.js has the homes' dogs' own), a yip for a friend, and a low growl at what it
// hears out in the dark and you do not
SFX.yip = () => { const o = { dur: .13, f: 500, p: [[0, .85], [.35, 1.18], [1, .8]], jit: .06, jr: 24, air: 2.6, fm: [[780, 3, 1], [1650, 4, .7], [3100, 5, .3]], open: [.95, 1.05], rough: .4, rate: 70, vol: .045, a: .14, r: .55 }; hCry(o); hCry(Object.assign({}, o, { at: .2, f: 540 })); };
SFX.grr = () => hCry({ dur: .95, f: 92, p: [[0, 1], [.3, 1.1], [1, .9]], jit: .06, jr: 10, air: 4, fm: [[330, 3, 1], [930, 4, .45], [2300, 5, .15]], open: [.9, 1], rough: .85, rate: 84, vol: .07, a: .2, r: .35 });
function hDogSay(D, s) { const u = HU.cmd; if (u && abs(D.x - u.x) < 330 && abs(D.y - u.y) < 230 && HANIM.barkT <= TOWN.t) { HANIM.barkT = TOWN.t + 60; sfx(s, 60); } }
function hDogNew(x, y, st) { return { x, y, px: x, py: y, tx: x, ty: y, lane: HPLAN.walk, face: x < hMid() ? 1 : -1, mv: 0, ph: 0, v: 0, od: 0, st, t: 0, wait: 0, at: null, wag: 0, pat: 0, bark: 0, foe: null, paw: 1, seed: (Math.random() * 999) | 0 }; }
function hDogTo(D, st, wait = 0) { D.st = st; D.t = 0; D.wait = wait; D.at = null; }
// on its way: round what stands, over any distance; straight at it, close to (true: there)
function hDogGo(D, x, y, sp) { D.tx = x; D.ty = y; return hypot(x - D.x, y - D.y) > 34 ? hVilStep(D, sp) : hVilRun(D, sp); }
const hDogPlace = () => [hMid() - (HS.fire >= 3 ? 15 : 13), HPLAN.fire + 13];
function hDogTick() {
  const A = HSIDE, S = HS, F = BALANCE_CONFIG.fireside.dog, u = HU.cmd, mid = hMid(), day = G.dn > .3; let D = A.dog;
  if (!D) {   // (a fire found burning: it is there already. One lit now: in along the road, a little after)
    if (A.wait < 0) { if (!S.fire) { A.wait = F.after; return; } const p = hDogPlace(); A.dog = hDogNew(p[0], p[1], 'lie'); A.dog.wait = 600; return; }
    if (!hSideLit() || hVilAlarm() || --A.wait > 0) return; const sd = Math.random() < .5 ? -1 : 1; A.dog = hDogNew(mid + sd * F.from, HPLAN.walk, 'come'); return;
  }
  D.px = D.x; D.py = D.y; D.mv = 0; D.t++; for (const k of ['wag', 'pat', 'bark']) if (D[k] > 0) D[k]--;
  if (D.pat > 0) D.wag = max(D.wag, 20);
  const near = u && !u.dead && !u.hid && u.st !== 'down' ? hypot(u.x - D.x, u.y - D.y) : 1e9, out = u ? hypot(u.x - mid, u.y - HPLAN.fire) : 1e9, leash = hTownHalf() + F.leash;
  // something about: on its feet between it and the fire, and it says so. What is further off in the dark it only growls at
  if ((D.t + D.seed) % 40 === 0) {
    const foe = hFoeNear({ team: 0, x: D.x, y: D.y }, day ? F.bark : F.hear); D.foe = foe ? [foe.x, foe.y, foe] : null;
    if (foe) { if (D.st !== 'guard') hDogTo(D, 'guard'); D.t = 0; if (hypot(foe.x - D.x, foe.y - D.y) < F.bark) { D.bark = 34; hDogSay(D, 'bark'); } else if (Math.random() < .2) hDogSay(D, 'grr'); }
  }
  const go = (x, y, sp) => hDogGo(D, x, y, sp);
  switch (D.st) {
    case 'guard': { const sd = D.foe && D.foe[0] < mid ? -1 : 1, done = go(mid + sd * 30, HPLAN.fire + 24, F.run); if (done) D.face = sd; if (D.t > 200) hDogTo(D, 'place'); break; }
    case 'come': if (D.at || go(mid + (D.x < mid ? -1 : 1) * 54, HPLAN.walk, F.trot)) { if (!D.at) { D.at = 1; D.t = 0; } D.face = mid >= D.x ? 1 : -1; if (D.t === 60) D.wag = 90; if (D.t > 170) hDogTo(D, 'place'); } break;   // (it stops short of the light, and looks; and then it comes in)
    case 'place': { const p = hDogPlace(); if (go(p[0], p[1], F.walk)) { D.face = 1; hDogTo(D, 'lie', day ? frand(F.lie[0], F.lie[1]) : 1e9); } break; }
    case 'lie':
      if (hResting() || hSitting()) { hDogTo(D, 'by'); break; }
      if (near < 46 && u.moving > .1 && D.wag < 1 && D.t % 90 === 0) D.wag = 60;   // (you go by: the tail goes)
      if (A.by === 2 && day && !hVilAlarm()) { hDogTo(D, 'heel', F.walkOut); break; }   // (you set out: it sees you off)
      if (!day) D.wait = 1e9; else if (D.wait > 1e8) D.wait = frand(F.lie[0], F.lie[1]) * .3; if (D.t > D.wait) hDogTo(D, 'stroll'); break;
    case 'stroll':
      if (!day || hSitting()) { hDogTo(D, 'place'); break; }
      if (!D.at) { const L = S.folk.filter(f => !f.out && !f.in && abs(f.x - mid) < 120 && f.y > 140 && f.y < 215 && !f.mv && f.act), f = L.length && Math.random() < .7 ? fpick(L) : null; D.at = f ? [f.x + f.face * 13, f.y + 2, f.face * -1, f] : [mid + frand(-90, 90), frand(HPLAN.r0 + 2, HPLAN.r1 + 8), 0, null]; D.wait = 0; }   // (to someone who has stopped, in the hope of something; or for a sniff round)
      if (!D.wait) { if (go(D.at[0], D.at[1], F.walk)) { D.wait = D.t + frand(200, 460); if (D.at[2]) { D.face = D.at[2]; D.wag = 70; } } else if (D.t > 900) hDogTo(D, 'place'); }
      else if (D.t > D.wait) hDogTo(D, Math.random() < .35 ? 'stroll' : 'place'); break;
    case 'greet': if (!u || out > leash + 60 || D.t > 420) { hDogTo(D, 'place'); break; } if (go(u.x + (D.x < u.x ? -13 : 13), u.y + 2, F.run)) { hDogTo(D, 'joy'); D.wag = F.joy + 60; hDogSay(D, 'yip'); } break;
    case 'joy': { const a = D.t * .075 + (D.seed % 7); go(u.x + cos(a) * 17, u.y + 2 + sin(a) * 8, F.trot * 1.1); if (D.t > F.joy) hDogTo(D, 'heel', F.heel); break; }
    case 'heel': {
      if (!u || D.t > D.wait || near > 520) { hDogTo(D, 'place'); break; } if (hSitting() || hResting()) { hDogTo(D, 'by'); break; }
      if (out > leash) { hDogTo(D, 'see'); break; }
      const x = u.x - u.face * 17, y = u.y + 3, d = hypot(x - D.x, y - D.y); if (d > 9 || u.moving > .1) go(x, y, d > 70 ? F.run : d > 22 ? F.trot : F.walk); else D.face = u.face; break;
    }
    case 'see': if (u && D.t < 60) D.face = u.x >= D.x ? 1 : -1; if (out < leash * .6 || D.t > F.see) hDogTo(D, 'place'); break;   // (as far as the last lamp, and there it sits)
    case 'by': { if (!u || !(hSitting() || hResting())) { if (D.t > 40) hDogTo(D, out < 90 ? 'lie' : 'place', 700); break; } D.t = 0; const sd = u.x < mid ? -1 : 1; if (D.wait || go(u.x + sd * 15, u.y + 2, F.walk)) { D.wait = 1; D.face = -sd; if (hypot(u.x + sd * 15 - D.x, u.y + 2 - D.y) > 9) D.wait = 0; } break; }
    default: hDogTo(D, 'place');
  }
  D.v = hypot(D.x - D.px, D.y - D.py); D.mv = D.v > .04 ? 1 : 0; D.od += D.v; if (abs(D.x - D.px) > .12) D.face = D.x > D.px ? 1 : -1;
}
// which picture of it: moving, lying down, sat, or stood
function hDogFrame(D) {
  const t = TOWN.t + D.seed, w = D.wag > 0 && (t >> 2) & 1, day = G.dn > .3;
  if (D.mv) return D.v > 1.35 ? 'run' + (((D.od / 10) | 0) & 1) : 'walk' + (((D.od / 5) | 0) & 1);   // (od: how far it has gone, all told)
  if (D.bark > 0 || D.st === 'joy' || D.st === 'guard' || D.pat > 0) return w ? 'wag' : 'stand';
  if (D.st === 'see' || D.st === 'come' || D.st === 'heel' || (D.st === 'stroll' && D.at && D.at[3])) return w ? 'sitw' : 'sit';
  if (D.st === 'lie' || D.st === 'by') return D.wag > 0 ? 'lie' : !day || hResting() ? 'curl' + (sin(t * .032) > .1 ? 1 : 0) : (t % 700) < 210 || D.t < 90 ? 'lie' : 'nap';
  return w ? 'wag' : 'stand';
}
function hDogDraw(D, x, y) {
  const t = TOWN.t + D.seed, s = hDogSpr(hDogFrame(D)), hop = D.mv ? -abs(sin(D.od * PI / (D.v > 1.35 ? 20 : 10))) * (D.v > 1.35 ? 2 : .8) : D.st === 'joy' || D.pat > 0 ? -abs(sin(t * .26)) * 2.4 : D.bark > 0 ? -abs(sin(t * .5)) * 1.5 : 0, X = round(x), Y = round(y), w = (s.width >> 1) - 2;
  ctx.fillStyle = 'rgba(10,7,20,.24)'; ctx.fillRect(X - w, Y - 1, w * 2, 2); ctx.save(); ctx.translate(X, round(y + hop)); ctx.scale(D.face, 1); ctx.drawImage(s, -(s.width >> 1), -s.height + 1); ctx.restore();
}
// (not while it is on its way somewhere: it would come up under your hand every few steps)
function hSideNear(put) { const D = HSIDE.dog; if (D && !D.mv && !D.bark && D.st !== 'come') put(D.x, D.y, 16, { label: 'pat the dog', ref: 'hdog', h: 12, act: () => { D.pat = 80; D.wag = 130; if (HU.cmd) D.face = HU.cmd.x >= D.x ? 1 : -1; hDogSay(D, 'yip'); } }, 6); }

// ---------------- each tick, and what stands ----------------
function hSideTick() {
  const S = HS, A = HSIDE, F = BALANCE_CONFIG.fireside, u = HU.cmd; if (!S || !HC.k) return; if (A.key !== HC.key) hSideBegin();
  if (TOWN.t % 30 === 11 || !A.bare.length) { A.bare = S.fire ? S.folk.filter(f => f.home !== undefined && !(f.home && S.lots[f.home] && S.lots[f.home].lv > 0)) : []; A.rolls = A.bare.length ? hRolls().slice(0, A.bare.length) : []; }
  if (hSideLit() && TOWN.t % 27 === 4 && !fxPlain() && abs(hMid() - TOWN.camX) < 420) { const p = hPotAt(); if (p) hFx('steam', p[0] + (S.fire === 1 ? 11 : 0) + frand(-1, 1), p[1] - (S.fire === 1 ? 13 : p[2] ? 13 : 17), { life: 42, ph: frand(TAU) }); }   // (off the kettle, or the pot)
  if (u && !u.dead) {
    const far = hypot(u.x - hMid(), u.y - HPLAN.fire); A.by = far < 90 ? 1 : A.by === 1 ? (far > 120 ? 2 : 1) : A.by === 2 && far < 200 ? 2 : 0;   // (2: on the way out from it)
    if (S.fire && far > F.out) A.away = 1; else if (A.away && far < F.meet && u.st !== 'down' && !hVilAlarm()) { A.away = 0; hSideHail(u); }
    hSideStill(u, true);
  }
  for (const w of hCoWardens()) hSideStill(w.u, false);
  hDogTick();
}
function hSideList(list, x0, x1, y0, y1) {
  const S = HS, A = HSIDE, al = TOWN.al || 1; if (!S.fire || A.key !== HC.key) return; const open = hRollOpen() ? 1 : 0;
  for (let j = 0; j < A.rolls.length; j++) { const [x, y, fc] = A.rolls[j]; if (x < x0 || x > x1 || y < y0 || y > y1) continue; const s = hearthSprite('bedroll', j * 2 + open, 0); list.push([y - 1, 2, () => { ctx.save(); ctx.translate(x, 0); ctx.scale(fc, 1); ctx.drawImage(s.cv, -s.ax, y - s.h); ctx.restore(); }]); }
  const D = A.dog; if (D && D.x > x0 && D.x < x1 && D.y > y0 && D.y < y1) { const x = lerp(D.px, D.x, al), y = lerp(D.py, D.y, al); list.push([D.y, 2, () => hDogDraw(D, x, y)]); }
}
