// ============================================================
//  THE HEARTH: beasts. What lived in a den you cleared need not all die.
//  A young one left alone in a cleared den can be carried home (it wants meat from your pack, and a pen to go to),
//  and a hawk can be called down at a spring. Each is one of four kinds, and each is kept in one of three ways:
//    in its PEN    at the kennel: it mends fastest there, and can be trained (food, and daylight)
//    in the PACK   the fourth squad (PK): it takes orders like any other, and can be sent out from the war table
//    at your HEEL  one only: it goes where you go, fights what comes at you, and lends you something of its own
//    HOUND  quick: runs down bowmen and the routed       at heel: one more of whatever you gather
//    BOAR   thick-skinned, and it charges                at heel: your pack holds more
//    BEAR   slow, vast, hard to stop                     at heel: you have more life
//    HAWK   nothing on the ground can reach it           at heel: the land round you is on your map
//  They grow by what they kill and by training, to level 5; at level 3 each learns a thing of its own
//  (hamstring, trample, roar, blind). A beast that goes down drags itself home hurt, more often than it dies.
//  HS.beasts  [{ id, n name, k kind, xp, hp 0..1, role (pen, pack, heel), tr training left, w hurt (ticks abed), aw away }]
// ============================================================
// (young, yk, look: what the young one is called, how big it is of one full grown, and what it counts as while it is wild)
const HBK = {
  hound: { n: 'HOUND', a: 'a hound', young: 'a wolf cub', yk: .6, look: 'wolf', food: 4, pen: 1, perk: ['find', 1], col: '#e0d4b8', pw: 'it noses out one more of whatever you gather', trait: 'HAMSTRING', tw: 'what it bites is lamed, and cannot run', learn: 'hamstring what it bites', d: 'Quick and loyal. It runs down bowmen, and whoever breaks and runs.' },
  boar: { n: 'BOAR', a: 'a boar', young: 'a piglet', yk: .6, look: 'boar', food: 6, pen: 1, perk: ['carry', 12], col: '#c9a06a', pw: 'it carries for you: your pack holds 12 more', trait: 'TRAMPLE', tw: 'its charge goes through three at once', learn: 'trample through three at once', d: 'Thick-skinned, and it charges: men go down in front of it.' },
  bear: { n: 'BEAR', a: 'a bear', young: 'a bear cub', yk: .5, look: 'bear', food: 10, pen: 2, perk: ['hp', 30], col: '#d9a066', pw: 'you stand taller beside it: 30 more life', trait: 'ROAR', tw: 'it roars, and the heart goes out of them', learn: 'roar the heart out of them', d: 'Slow, vast and very hard to stop. It wants a real yard.' },
  hawk: { n: 'HAWK', a: 'a hawk', young: 'a hawk', yk: .9, look: 'hawk', food: 5, pen: 2, perk: ['see', 1], col: '#8fd8ff', pw: 'it sees the country for you: the land round you is on your map', trait: 'BLIND', tw: 'it goes for the eyes: its mark cannot strike for a while', learn: 'go for the eyes', d: 'Nothing on the ground can reach it, and it stoops on bowmen. It wants a real yard.' }
};
const HBLV = [0, 0, 3, 8, 16, 28];   // what a beast must have earned to be of each level
const HBCOLLAR = '#e2483b';   // the collar on a hound of the town's
// how big one is at a level: a little over the young one it was, to full grown at the last
const hBeastK = (kind, lv) => r2(lerp(HBK[kind].yk + .08, 1.1, (lv - 1) / 4));
const HBN = ['Fang', 'Ash', 'Bracken', 'Thorn', 'Smoke', 'Burr', 'Flint', 'Rook', 'Moss', 'Grit', 'Sorrel', 'Nettle', 'Hob', 'Tusk', 'Bramble', 'Yarrow', 'Storm', 'Wren', 'Sedge', 'Ragged', 'Dusk', 'Knot'];
// what is alive now (never saved): the young ones waiting at their dens, by place
const HBEASTS = { cubs: {}, page: 0, t: 0 };

// ---------------- kept with the town ----------------
function hBeastBlank() { return { beasts: [], bid: 0 }; }
function hBeastLoad(S, d) {
  S.beasts = []; S.bid = 0; if (!d || !Array.isArray(d.beasts)) return; let heel = false;
  for (const q of d.beasts.slice(0, 12)) {
    if (!Array.isArray(q) || !HBK[q[1]]) continue; let role = q[4] === 'pack' || q[4] === 'heel' ? q[4] : 'pen'; if (role === 'heel') { if (heel) role = 'pen'; heel = true; }
    S.beasts.push({ id: ++S.bid, n: String(q[0]).slice(0, 12), k: q[1], xp: max(0, num(q[2], 0)), hp: clamp(num(q[3], 1), .05, 1), role, tr: max(0, q[5] | 0), w: max(0, q[6] | 0), kl: max(0, q[7] | 0), u: null, aw: 0 });
  }
}
function hBeastSave() { return { beasts: HS.beasts.map(b => [b.n, b.k, r1(b.xp), r2(b.u && hAlive(b.u) ? b.u.hp / b.u.maxhp : b.hp), b.role, b.tr | 0, b.w | 0, b.kl | 0]) }; }
function hBeastBegin() { HBEASTS.cubs = {}; HBEASTS.page = 0; for (const b of HS.beasts) b.u = null; const P = HWD.perk; for (const k in P) P[k] = 0; }

// ---------------- what they are ----------------
const hBeastLv = b => { let l = 1; for (let i = 2; i <= 5; i++) if (b.xp >= HBLV[i]) l = i; return l; };
const hKenLv = () => { const k = hKindOn('kennel'); return k ? HS.lots[k].lv : 0; };
const hPens = () => { const k = hKindOn('kennel'); return k ? hDef(HS.lots[k]).pens : 0; };
// (less of both with a beastkeeper at the pens: 54-trades.js)
const hTrainFood = lv => max(1, round((3 + 3 * lv) * hKeepK('food'))), hTrainT = lv => round((20 + 15 * lv) * 60 * hKeepK('time'));
// where one of them stands when it is at home: in front of the kennel (by the fire, if there is no kennel)
function hPenSpot(b) { const k = hKindOn('kennel'), o = ((b.id * 37) % 44) - 22; return k ? [hLotAt(k)[0] + o, hLotAt(k)[1] + 5 + (b.id * 5) % 7] : [hMid() - 34 + o * .5, HPLAN.walk + 22]; }
function hBeastStats(b, u) {
  const B = HBST[b.k], lv = hBeastLv(b), k = u.gkey ? u.hp / u.maxhp : b.hp;
  u.maxhp = round(B.hp * (b.k === 'hound' ? 1.3 : 1) * (1 + .15 * (lv - 1)) * hTreeBindK()); u.hp = max(1, round(u.maxhp * k)); u.collar = hRareK('bite'); u.dm = (B.dm || 1) * (1 + .1 * (lv - 1)) * hTreeBindK() * u.collar;   // (9.11: fang collars, a rare work: 88-satchel.js)
  u.skill = min(.9, .5 + .08 * lv); u.nerve = B.nerve > 900 ? 999 : B.nerve + 5 * lv; u.cleave = b.k === 'boar' && lv >= 3 ? 3 : 0; u.fastK = b.k === 'hound' || b.k === 'hawk' ? 1 : 0;
  u.look = hLookBeast(b.k, { k: hBeastK(b.k, lv), tint: b.k === 'hound' ? HBCOLLAR : '' }); u.name = b.n; u.gkey = lv; u.bind = hTech('bind');
}
function hBeastSpawn(b, role, at) {
  const c = HU.cmd, q = HARMY.q[3], p = at || (role === 'heel' ? [c.x - 10, c.y + 6] : role === 'pack' ? [q.ax + ((b.id * 37) % 21) - 10, q.ay + ((b.id * 53) % 15) - 7] : hPenSpot(b));
  const u = hBeastUnit(b.k, p[0], p[1], 0, { b, onKill: hBeastKill, onFall: hBeastFall, onHit: hBeastHit }); hBeastStats(b, u); u.mor = u.nerve; b.u = u; hBeastSet(b, u, role); return u;
}
// how it is kept decides whose mind it has: the pack's, your heel's, or its own in the pen
function hBeastSet(b, u, role) {
  u.role = role; u.tgt = null; u.path = null; u.heel = 0; u.wp = null;
  if (role === 'pack') { u.brain = null; hJoin(HARMY.q[3], u); } else { u.sq = null; u.atSlot = false; u.brain = role === 'heel' ? (u.fly ? hHawkHeel : hHeelBrain) : hPenBrain; }
}
function hBeastXp(b, n) {
  const l0 = hBeastLv(b); b.xp += n; const l = hBeastLv(b), u = b.u, K = HBK[b.k]; G.dirty = true; if (l <= l0) return;
  hSay(b.n + ' has grown: ' + K.a + ' of level ' + l + '.' + (l0 < 3 && l >= 3 ? ' It has learned to ' + K.learn + '.' : ''), '#ffd35a');
  if (u && hAlive(u)) { hBeastStats(b, u); u.hp = u.maxhp; hPopAt(u.x, u.y - 26, 'LEVEL ' + l, '#ffd35a'); hFx('ring', u.x, u.y - 4, { life: 26, r: 18, col: '#9bcc68' }); if (u.onScreen) sfx('newmove', 0); }
}
function hBeastKill(u, v) { const b = u.b; if (!b || v.team === 0) return; if (!v.prey) b.kl = (b.kl | 0) + 1; else hSay(b.n + ' runs down a ' + v.kind + '.', '#8ff5e6'); hBeastXp(b, v.prey ? .25 : v.cap ? 3 : v.mass > 1.4 ? 1.5 : 1); }
// what each has learned by level 3 to do with a blow that lands
function hBeastHit(a, v) {
  const b = a.b; if (!b || hBeastLv(b) < 3 || !hAlive(v)) return;
  if (b.k === 'hound') { if (!(v.lame > HU.t)) hPopAt(v.x, v.y - 24, 'LAMED', '#9bcc68'); v.lame = HU.t + 240; }
  else if (b.k === 'hawk') { if (v.cd < 60) hPopAt(v.x, v.y - 24, 'BLINDED', '#9bcc68'); v.cd = max(v.cd, 150); if (v.st === 'wind') { v.st = 'stun'; v.stT = 12; } }
}
// a bear that knows how: when it closes with something, everyone near hears about it
function hRoar(u) {
  const t = u.tgt; if (!hAlive(t) || HU.t < (u.roarT | 0) || hDist(u, t) > 56) return; u.roarT = HU.t + 900;
  hNear(u.x, u.y, 100, o => { if (!hAlive(o) || o === u || hDist(o, u) > 100) return; if (o.team === 0) o.mor = min(100, o.mor + 8); else if (hHostile(u, o, 0)) o.mor -= 20; });
  hPopAt(u.x, u.y - 34, 'ROAR', '#ffd35a'); hFx('ring', u.x, u.y - 4, { life: 30, r: 70, col: '#ffd35a' }); if (u.onScreen) { sfx('roar', 0); G.shake = max(G.shake, 2); }
}
// down: it drags itself home, unless it was left to them
function hBeastFall(u, by) {
  const b = u.b, S = HS; if (!b) return false; const me = u.mass > 1.4 ? 2 : 1, fr = hCount(u.x, u.y, 70, 0, false) - me, fo = hCount(u.x, u.y, 70, 0, true);
  const die = (u.role === 'heel' ? .1 : fo && fr <= 0 ? .5 : fo > fr ? .3 : .12) * (hKindOn('healer') ? .5 : 1);
  if (Math.random() < die) { const i = S.beasts.indexOf(b); if (i >= 0) S.beasts.splice(i, 1); b.u = null; u.b = null; hSay(b.n + ' the ' + b.k + ' is dead ' + hWhere(u.x, u.y) + '.', '#ff6b6b', { imp: 1 }); hRaidNote('fell', b.n); G.dirty = true; return false; }
  b.w = hDiffWound(9000); b.hp = .15; b.u = null; u.st = 'idle'; u.gone = true; hPopAt(u.x, u.y - 20, b.n + ' limps home', '#ff9a8a'); hSay(b.n + ' is hurt, and drags itself home.', '#ff9a8a'); G.dirty = true; return true;
}

// ---------------- minds ----------------
// a bird keeps to the air above a place, going round it
function hHawkLoop(u, x, y, R) { const a = HU.t * .025 + u.id * 1.7; u.mx = x + cos(a) * R; u.my = y + sin(a) * R * .62; u.pace = .6; if (hypot(u.mx - u.x, u.my - u.y) < R) u.ang = a + PI / 2; }
function hHawkHeel(u) {
  const c = HU.cmd; if (!c || c.st === 'down') { u.tgt = null; return; } let t = u.tgt;
  if ((HU.t + u.id) % 10 === 0 || (t && !hAlive(t))) { t = hAlive(c.hurtBy) && HU.t - (c.hurtT | 0) < 240 ? c.hurtBy : hFoeNear(c, 150, (o, d) => d - (HKIT[o.kit].range ? 60 : 0) - (o === u.tgt ? 20 : 0)); if (t && (t.calm || hDist(c, t) > 220)) t = null; u.tgt = t; }
  if (t) { hFight(u, t, false); return; }
  if (hypot(c.x - u.x, c.y - u.y) > 460) { u.x = u.px = c.x; u.y = u.py = c.y; }
  hHawkLoop(u, c.x, c.y - 4, 24);
}
// at home: about the yard in front of the kennel, and at whatever comes too near it
function hPenBrain(u) {
  const b = u.b; if (!b) return; if ((HU.t + u.id) % 10 === 0 || (u.tgt && !hAlive(u.tgt))) u.tgt = hFoeNear(u, 84);
  if (u.tgt) { hFight(u, u.tgt, false); return; } const P = hPenSpot(b);
  if (u.fly) { hHawkLoop(u, P[0], P[1] - 12, 15); return; }
  const d = hypot(P[0] - u.x, P[1] - u.y); if (d > 560) { u.x = u.px = P[0]; u.y = u.py = P[1]; u.path = null; return; }
  if (d > 44) { hWalkTo(u, P[0], P[1], 1.1); return; }
  if (!u.wp || HU.t > u.wpT) { u.wpT = HU.t + 120 + ((hh(u.id, HU.t, 5) * 260) | 0); u.wp = hh(u.id, HU.t, 9) < .4 ? [u.x, u.y] : [P[0] + (hh(u.id, HU.t, 2) - .5) * 40, P[1] + (hh(u.id, HU.t, 3) - .5) * 9]; }
  if (hypot(u.wp[0] - u.x, u.wp[1] - u.y) > 3) hWalkTo(u, u.wp[0], u.wp[1], .5);
}
// a young one, waiting where the others were: it does not go far
function hCubBrain(u) {
  if (u.fly) { hHawkLoop(u, u.hx, u.hy - 10, 26); return; }
  if (!u.wp || HU.t > u.wpT) { u.wpT = HU.t + 90 + ((hh(u.id, HU.t, 5) * 200) | 0); u.wp = hh(u.id, HU.t, 9) < .5 ? [u.x, u.y] : [u.hx + (hh(u.id, HU.t, 2) - .5) * 22, u.hy + (hh(u.id, HU.t, 3) - .5) * 12]; }
  if (hypot(u.wp[0] - u.x, u.wp[1] - u.y) > 3) hWalkTo(u, u.wp[0], u.wp[1], .45); else { const c = HU.cmd; if (c && hDist(c, u) < 50) u.ang = atan2(c.y - u.y, c.x - u.x); }
}

// ---------------- the young: where one can be had, and taking it ----------------
// what could be carried home from a place now: a kind (of HBK), or nothing
function hYoungAt(s) {
  const L = HS.land[s.id];
  if (s.kind === 'den') { if (!L || !L.c || L.own || L.y === L.c || worldDays() >= L.c + HSITE_BACK.den) return null; return { wolf: 'hound', boar: 'boar', bear: 'bear' }[hDenKind(s)]; }
  if (s.kind === 'grove') return L && L.y && hTownDay() < L.y + 5 ? null : 'hawk';
  return null;
}
function hTameWhy(kind) {
  const K = HBK[kind], kl = hKenLv(); if (!kl) return 'it wants a kennel to go home to'; if (kl < K.pen) return 'it wants a BEAST YARD, not a kennel';
  if (HS.beasts.length >= hPens()) return 'every pen is full'; return HS.pack.food < K.food ? 'it wants ' + K.food + ' food from your pack: hunt something' : '';
}
function hTame(s, kind) {
  const S = HS, K = HBK[kind], why = hTameWhy(kind), L = hLandOf(s), cub = HBEASTS.cubs[s.id]; if (why) { sfx('deny'); hSay(K.young[0].toUpperCase() + K.young.slice(1) + ': ' + why + '.', '#ff9a8a'); return false; }
  S.pack.food -= K.food; L.y = s.kind === 'den' ? L.c : hTownDay();
  const used = S.beasts.map(b => b.n); let n = fpick(HBN), t = 0; while (used.includes(n) && t++ < 60) n = fpick(HBN);
  const heel = !S.beasts.some(b => b.role === 'heel'), b = { id: ++S.bid, n, k: kind, xp: 0, hp: 1, role: heel ? 'heel' : 'pen', tr: 0, w: 0, kl: 0, u: null, aw: 0 }; S.beasts.push(b);
  if (cub) { if (heel) hBeastSpawn(b, 'heel', [cub.x, cub.y]); hFx('ring', cub.x, cub.y - 4, { life: 26, r: 16, col: '#9bcc68' }); cub.gone = true; delete HBEASTS.cubs[s.id]; }
  sfx('quest', 0); G.banner = { text: n.toUpperCase() + ' IS YOURS', sub: K.a + ' in the making. ' + (heel ? 'at your heel ' + K.pw : 'it waits in its pen'), t: 0 };
  hChron(heel ? n + ', ' + K.young + ', takes the meat from your hand, and follows you.' : n + ', ' + K.young + ', is carried home to the kennel.', '#9bcc68');   // (6.1: the banner tells it)
  if (!S.told.beast) { S.told.beast = 1; say('A young one, yours to raise. At your heel it lends you something of its own; in the pack it fights where you send it; in its pen it can be trained. The kennel decides.'); }
  G.dirty = true; return false;
}
// what the warden can do about them from where they stand (15-warden.js asks)
function hBeastNear(put) {
  const c = HU.cmd;
  for (const s of HC.sites) {
    if (s.kind !== 'den' && s.kind !== 'grove' || abs(s.x - c.x) > s.r + 40 || abs(s.y - c.y) > s.r + 40) continue; const kind = hYoungAt(s); if (!kind) continue;
    const K = HBK[kind], u = HBEASTS.cubs[s.id], sp = hSiteParts(s).spot, x = u && !u.fly ? u.x : sp[0] + 14, y = u && !u.fly ? u.y : sp[1] + 8, why = hTameWhy(kind);
    put(x, y, 26, { label: why ? K.young + ': ' + why : (s.kind === 'grove' ? 'call the hawk down' : 'take ' + K.young + ' home') + ' (' + K.food + ' food)', ref: 'young' + s.id, hold: why ? 0 : 80, h: 18, act: () => hCubAct(s, kind) }, 5);   // (5.11: with no kennel, a choice: 95-dens.js)
  }
}
// the young ones are there to be seen while you are near enough to see them
function hCubsTick() {
  const c = HU.cmd, C = HBEASTS.cubs;
  for (const s of HC.sites) {
    if (s.kind !== 'den' && s.kind !== 'grove') continue; let u = C[s.id]; if (u && (u.gone || u.dead)) { delete C[s.id]; u = null; }
    const far = hypot(s.x - c.x, s.y - c.y), kind = far < 560 ? hYoungAt(s) : null; if (!kind) { if (u) { u.gone = true; delete C[s.id]; } continue; }
    if (u) { if (kind === 'hawk' && far < BALANCE_CONFIG.kin.hawk) hKinSee('hawk', 1); continue; }   // (near enough to watch it circle: the fire has seen a hawk, 19-emberkin.js)
    const K = HBK[kind], sp = hSiteParts(s).spot, x = sp[0] + 14, y = sp[1] + 8;
    C[s.id] = hBeastUnit(K.look, x, y, 0, { calm: 1, inv: 1e9, nerve: 999, brain: hCubBrain, hx: x, hy: y, name: K.young, look: hLookBeast(kind, { k: K.yk }) });   // (in the coat it will follow you home in)
  }
}

// ---------------- one tick of them ----------------
function hBeastTick() {
  const S = HS, c = HU.cmd, P = HWD.perk; if (!S || !c || !HARMY.q.length) return; let heel = null; HBEASTS.t++;
  for (const b of S.beasts.slice()) {
    let u = b.u; if (u && (u.gone || u.dead)) u = b.u = null;
    if (b.aw) { if (u) { b.hp = u.hp / u.maxhp; u.gone = true; b.u = null; } continue; }
    if (b.w > 0) { if (u) { u.gone = true; b.u = null; } if (--b.w <= 0) { b.hp = .6; hSay(b.n + ' is on its feet again.', '#7ddc6f'); G.dirty = true; } continue; }
    if (b.tr > 0 && (b.tr -= hTrainK()) <= 0) { b.tr = 0; hBeastXp(b, max(0, HBLV[min(5, hBeastLv(b) + 1)] - b.xp)); sfx('quest', 0); }
    const role = b.tr > 0 ? 'pen' : b.role; if (!u) u = hBeastSpawn(b, role);
    if (u.gkey !== hBeastLv(b) || u.bind !== hTech('bind') || u.collar !== hRareK('bite')) hBeastStats(b, u); if (u.role !== role) hBeastSet(b, u, role);
    if ((HU.t + u.id) % 30 === 0 && u.hp < u.maxhp && HU.t - (u.hurtT | 0) > 300) u.hp = min(u.maxhp, u.hp + (role === 'pen' ? 3 : hKinWarm(u)));   // (beside an emberkin as in its pen, once the fire's kin are KIN OF THE WILD: 19-emberkin.js)
    if (b.k === 'bear' && u.gkey >= 3) hRoar(u);
    if (role === 'heel' && hAlive(u)) heel = b;
  }
  // the one at your heel lends you what is its own
  const pk = heel ? HBK[heel.k].perk : null; for (const k in P) P[k] = pk && pk[0] === k ? pk[1] : 0;
  if (P.see && HU.t % 60 === 0) { const R = hRegAt(c.x, c.y); for (const o of HC.regs) if (abs(o.i - R.i) <= 1 && abs(o.j - R.j) <= 1 && !S.seen[o.id]) { S.seen[o.id] = 1; G.dirty = true; } }
  if (HU.t % 30 === 7) hCubsTick();
}

// ---------------- keeping them: the pen, the pack, your heel; and the yard's teaching ----------------
function hBeastRole(b, r) {
  const S = HS; if (b.role === r) return; if (b.w > 0 || b.aw) { sfx('deny'); return; }
  if (r === 'heel') for (const o of S.beasts) if (o !== b && o.role === 'heel') o.role = 'pen';
  b.role = r; sfx('ui'); hSay(b.n + (r === 'pen' ? ' goes to its pen.' : r === 'pack' ? ' runs with the pack: squad PK.' : ' comes to your heel.'), '#9bcc68'); G.dirty = true;
}
function hBeastTrainWhy(b) {
  const lv = hBeastLv(b), kl = hKenLv(); if (!kl) return 'needs a kennel'; if (b.tr > 0) return 'already at it'; if (b.w > 0) return 'it is hurt'; if (b.aw) return 'it is away';
  if (lv >= 5) return 'full grown: there is no more to teach it'; if (lv >= [0, 2, 4, 5][kl]) return kl < 2 ? 'a kennel can teach no more: it wants a BEAST YARD' : 'a yard can teach no more: it wants a MENAGERIE';
  return hStockN('food') < hTrainFood(lv) ? 'not enough food' : '';   // (6.6: what the top bar shows is what pays)
}
function hBeastTrain(b) { const lv = hBeastLv(b); if (hBeastTrainWhy(b)) { sfx('deny'); return; } HS.stock.food = max(0, HS.stock.food - hTrainFood(lv)); b.tr = hTrainT(lv); sfx('craft', 0); hSay(b.n + ' is put to work in the yard.', '#8ff5e6'); G.dirty = true; }
function hBeastTip(b) {
  const K = HBK[b.k], lv = hBeastLv(b);
  return [[b.n + ', ' + K.a, K.col], ['level ' + lv + (lv < 5 ? ': ' + floor(b.xp) + ' of ' + HBLV[lv + 1] + ' to the next' : ': full grown') + ((b.kl | 0) ? ', ' + b.kl + (b.kl === 1 ? ' kill' : ' kills') : ''), '#e9dcc0'], ...wrapText(K.d, 200).map(l => [l, '#b9bdd0']),
    ['at heel: ' + K.pw, '#8ff5e6'], [(lv >= 3 ? K.trait + ': ' : 'at level 3, ' + K.trait.toLowerCase() + ': ') + K.tw, lv >= 3 ? '#ffd35a' : '#8b8fa3']];
}
// one beast as a line: who, what, how it is, how it is kept, and the yard's teaching
function hBeastRow(c, b, x, yy, w) {
  const K = HBK[b.k], lv = hBeastLv(b), u = b.u, k = b.w > 0 ? .15 : u && hAlive(u) ? u.hp / u.maxhp : b.hp, why = hBeastTrainWhy(b);
  drawText(c, b.n, x, yy, K.col); drawText(c, K.n.toLowerCase() + ' ' + lv, x + 46, yy, HUI.paper); hBar(c, x + 90, yy + 2, 20, 3, k, k < .35 ? '#ff6b6b' : '#7ddc6f', { dark: '#3a6a35' });
  if (inR(x, yy - 2, 112, 11)) TOWN.tip = hBeastTip(b);
  let bx = x + 116; if (b.w > 0 || b.aw) { drawText(c, b.aw ? 'away, with a squad' : 'hurt: mending in its pen', bx, yy, HUI.bad); return; }
  // (each button as wide as its word wants: the kit's buttons cut a word short rather than squeeze it)
  for (const [r, lab, tip] of [['pen', 'PEN', 'at the kennel: it mends fastest there'], ['pack', 'PACK', 'squad PK: it takes orders like the others'], ['heel', 'HEEL', 'with you, one only: ' + K.pw]]) {
    const bw = textW(lab) + 10; hBtn(c, bx, yy - 2, bw, 11, lab, () => hBeastRole(b, r), { on: b.role === r, say: b.n.toUpperCase() + ': ' + lab, tip: [[lab, '#9bcc68'], [tip, HUI.dim]] }); bx += bw + 2;
  }
  if (b.tr > 0) { drawText(c, 'training ' + ceil(b.tr / 60) + 's', bx + 3, yy, '#8ff5e6'); return; }
  const tw2 = textW('TRAIN') + 10; if (bx + 2 + tw2 > x + w) return; hBtn(c, bx + 2, yy - 2, tw2, 11, 'TRAIN', () => hBeastTrain(b), { off: !!why, why, col: '#8ff5e6', say: 'TRAIN ' + b.n.toUpperCase() });
  if (inR(bx + 2, yy - 2, tw2, 11)) TOWN.tip = [['TRAIN ' + b.n.toUpperCase(), '#8ff5e6'], lv < 5 ? [hTrainFood(lv) + ' food and ' + round(hTrainT(lv) / 60) + 's of daylight: to level ' + (lv + 1), HUI.paper] : ['level 5', HUI.paper], ...(lv === 2 ? [['it learns to ' + K.learn, HUI.gold]] : []), ...(why ? [[why, HUI.bad]] : [])];
}
// the kennel's own card (8-panels.js draws the frame)
function hCardKennel(c, tx, ly, tw, key, L) {
  const B = HS.beasts, pens = hPens(), per = 4, pages = max(1, ceil(B.length / per)), pg = HBEASTS.page = clamp(HBEASTS.page | 0, 0, pages - 1), s = 'pens ' + B.length + ' of ' + pens;
  drawText(c, s, tx, ly, B.length < pens ? HUI.text : HUI.bad);
  if (!B.length) { wrapText('Empty pens. Clear a den, and a young one left alone in it can be carried home: it wants meat from your pack. A beast yard can keep a bear, or a hawk from a spring.', tw).slice(0, 4).forEach((l, i) => drawText(c, l, tx, ly + 12 + i * 9, HUI.dim)); return; }
  if (pages > 1) { const px = tx + textW(s) + 10; hBtn(c, px, ly - 2, 12, 10, '<', () => { HBEASTS.page = (pg + pages - 1) % pages; sfx('ui'); }); drawText(c, (pg + 1) + '/' + pages, px + 15, ly, HUI.dim); hBtn(c, px + 32, ly - 2, 12, 10, '>', () => { HBEASTS.page = (pg + 1) % pages; sfx('ui'); }); }
  B.slice(pg * per, pg * per + per).forEach((b, i) => hBeastRow(c, b, tx, ly + 12 + i * 12, tw));
}
// the roll of them (a tab of the people's ledger)
function hBeastRoll(c, x, y, w, h) {
  const B = HS.beasts, rows = max(1, floor((h - 12) / 12)), top = clamp(UI.scroll | 0, 0, max(0, B.length - rows)), t0 = TOWN.tip; UI.scroll = top; TOWN.tip = null;
  if (!B.length) wrapText(hKindOn('kennel') ? 'The pens are empty. Clear a den and a young one is left alone in it: bring meat in your pack, and it will come home with you. A hawk can be called down at a spring, with a beast yard to keep it.' : 'No beasts, and nowhere to keep one. A kennel is built from BUILD' + hKeyAfter('build') + ', once the fire is a campfire.', w - 20).forEach((l, i) => drawText(c, l, x + 10, y + 4 + i * 10, '#b9bdd0'));
  B.slice(top, top + rows).forEach((b, i) => { const yy = y + 2 + i * 12; if (i & 1) { c.fillStyle = 'rgba(255,255,255,.03)'; c.fillRect(x + 4, yy - 3, w - 8, 12); } hBeastRow(c, b, x + 9, yy, w - 18); });
  if (TOWN.tip) hTipDraw(c, TOWN.tip); TOWN.tip = t0;
}

// ---------------- the kennel itself: a low hut, a fenced yard each side of it, a trough ----------------
HDRAW.kennel = function (K, lv, o) {
  const { rc, px, ri } = K, Wd = HPAL.wood, I = HPAL.iron, St = HPAL.stone, H = lv >= 3 ? 40 : lv >= 2 ? 35 : 30; K.begin(66, H); const by = H - 1, fh = lv >= 3 ? 15 : lv >= 2 ? 12 : 9;
  // the yard: trodden earth, straw
  rc(1, by - 2, 64, 3, HPAL.dirt[2]); for (let i = 0; i < 46; i++) px(1 + ri(0, 63), by - ri(0, 2), HPAL.dirt[ri(1, 4)]); for (let i = 0; i < 22; i++) px(2 + ri(0, 61), by - ri(0, 2), HPAL.hay[ri(1, 3)]);
  // the fence behind it: posts and rails (stone footings and iron bars, once it is a menagerie)
  for (const [x0, x1] of [[1, 21], [44, 64]]) {
    if (lv >= 3) { K.stone(x0, by - 5, x1 - x0 + 1, 4); for (let x = x0 + 1; x < x1; x += 2) rc(x, by - fh, 1, fh - 5, I[3]); rc(x0, by - fh, x1 - x0 + 1, 1, I[4]); rc(x0, by - fh + 4, x1 - x0 + 1, 1, I[2]); }
    else { rc(x0, by - fh + 2, x1 - x0 + 1, 1, Wd[4]); rc(x0, by - fh + 3, x1 - x0 + 1, 1, Wd[2]); rc(x0, by - 5, x1 - x0 + 1, 1, Wd[4]); rc(x0, by - 4, x1 - x0 + 1, 1, Wd[1]); if (lv >= 2) { rc(x0, by - 8, x1 - x0 + 1, 1, Wd[3]); } }
    for (let x = x0; x <= x1; x += 5) { rc(x, by - fh, 2, fh - 1, lv >= 3 ? St[3] : Wd[3]); rc(x, by - fh, 1, fh - 1, lv >= 3 ? St[5] : Wd[5]); px(x, by - fh - 1, lv >= 3 ? St[4] : Wd[4]); }
  }
  // the hut
  const hw = lv >= 2 ? 24 : 20, hx = 33 - (hw >> 1), wh = lv >= 3 ? 15 : lv >= 2 ? 13 : 11, wy = by - wh;
  if (lv >= 3) K.stone(hx, wy, hw, wh + 1, St, true); else if (lv >= 2) { K.logs(hx, wy, hw, wh - 2); K.stone(hx, by - 3, hw, 4); } else K.plank(hx, wy, hw, wh + 1);
  K.lit(hx, wy, hw, wh); K.door(31 - (lv >= 2 ? 1 : 0), by - (lv >= 2 ? 10 : 8), lv >= 2 ? 7 : 5, lv >= 2 ? 10 : 8, { dark: true });
  K.roof(hx - 3, wy - (lv >= 3 ? 10 : 8), hw + 6, lv >= 3 ? 10 : 8, lv >= 3 ? 'slate' : lv >= 2 ? 'wood' : 'thatch', 4);
  // a trough, a bone, a bowl; a perch for a bird once there is a yard to keep one
  rc(5, by - 3, 11, 3, Wd[2]); rc(5, by - 3, 11, 1, Wd[4]); rc(6, by - 3, 9, 1, '#5f8fb0'); px(8, by - 3, '#b9d8ee'); rc(4, by - 1, 1, 2, Wd[1]); rc(16, by - 1, 1, 2, Wd[1]);
  rc(49, by - 1, 5, 1, '#e8e3d2'); px(48, by - 2, '#e8e3d2'); px(54, by - 2, '#e8e3d2'); px(48, by, '#c9c3b0'); px(54, by, '#c9c3b0'); rc(58, by - 2, 4, 2, I[3]); rc(58, by - 2, 4, 1, I[5]);
  if (lv >= 2) { K.post(61, by - fh + 1, 12, Wd, 1); rc(57, by - fh - 10, 8, 1, Wd[4]); rc(57, by - fh - 9, 8, 1, Wd[1]); }
  if (lv >= 3) { K.post(3, by - fh + 1, 16, Wd, 1); o.flag.push([3, by - fh - 14]); K.lantern(hx - 2, wy + 3); }
  K.tuft(0, by); K.tuft(62, by); o.door = 33;
};
