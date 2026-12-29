// ============================================================
//  THE HEARTH: more of the wild.
//  More beasts, by the land: in the snow a moose and its cows, the white fox and the white hare; in a wood the squirrel
//  (up a tree, once it has got clear of you); on the crags and the moors the wild goat; in the fens the otter; at night
//  the badger. They are game, as the deer are: they run, and can be brought down. (17-sites.js hAmbTick asks hGameKind
//  which of them it is, here and now.)
//  What a kill leaves: the beast lies where it fell with its meat on it, more of it the bigger the beast, and holding E
//  at it takes the meat. (A kill with no warden by goes straight to the store, as it always did.)
//  The fox at the hen-yard: now and then, while someone is at home, a fox comes in to one of the town's fields. It runs
//  through the crop, takes a hen, and makes off with it in its mouth; from the moment it is at it, it runs if anyone
//  comes near. Brought down, it leaves its meat, and the hen's.
//    hGameKind   which beast, by the land      hCarcTake   the meat off a kill      hFoxCome, hFoxBrain   the fox's visit
//  The beasts are moved by the game the town runs in, and a friend's game is told of them as of everyone; the hens, the
//  flattened crop and what flies up are each game's own. Numbers: BALANCE_CONFIG.wildlife.
// ============================================================
const HGAME = { carc: [], had: new WeakSet(), fox: null, henOf: 0, gone: new Map(), tramp: {}, trod: new Set(), draw: 0 };
// ---------------- the new beasts: how each looks (13-figures.js), and what each is (17-sites.js) ----------------
Object.assign(HBEAST, {
  moose: { len: 21, ht: 10, leg: 11, hx: 4, hy: -6, hr: 3.6, sn: 5, ear: 1, tail: [1, 0, 1], col: ['#2a1c14', '#4a3323', '#6a4c34', '#d8ccb0'], eye: '#1d131b', palm: 1, neck: 1, hump: 1 },
  squirrel: { len: 6, ht: 3.4, leg: 1.6, hx: 1.6, hy: -1.2, hr: 1.7, sn: 1, ear: 1, tail: [3.5, -6, 2.6], col: ['#5c2c14', '#b0541c', '#d87a34', '#f4dcc0'], eye: '#1d131b' },
  goat: { len: 13, ht: 6, leg: 6, hx: 3, hy: -4, hr: 2.5, sn: 3, ear: 1, tail: [2, -2, 1], col: ['#4a4038', '#8a7c6c', '#b0a290', '#e8e0d0'], eye: '#1d131b', horn: 1, neck: 1, beard: 1 },
  otter: { len: 13, ht: 4, leg: 2, hx: 2.5, hy: -.5, hr: 2.2, sn: 2, ear: 0, tail: [8, 3, 2.4], col: ['#2e2018', '#5a4030', '#7a5a44', '#c8b49a'], eye: '#1d131b' },
  badger: { len: 12, ht: 5.5, leg: 2.4, hx: 3, hy: 0, hr: 2.6, sn: 3.4, ear: 1, tail: [2.5, 1, 1.6], col: ['#1c1c20', '#5e5e66', '#8c8c94', '#f0f0f0'], eye: '#1d131b', stripe: 1 }
});
HBEAST.moosec = Object.assign({}, HBEAST.moose, { palm: 0, len: 19, ht: 9 });   // (the cow: no antlers)
HBEAST.sfox = Object.assign({}, HBEAST.fox, { col: ['#7d8894', '#d5dde2', '#eef2f4', '#ffffff'] });
HBEAST.share = Object.assign({}, HBEAST.hare, { col: ['#8a8f96', '#d9dee2', '#eef1f3', '#ffffff'] });
HBEAST.foxhen = Object.assign({}, HBEAST.fox, { hold: 1 }); HBEAST.sfoxhen = Object.assign({}, HBEAST.sfox, { hold: 1 });   // (with a hen in its mouth)
Object.assign(HBST, {
  moose: { hp: 64, spd: 1.4, kit: 'fist', nerve: 999, mass: 2.2, r: 6, prey: 1, food: 8, shy: 84 }, moosec: { hp: 54, spd: 1.42, kit: 'fist', nerve: 999, mass: 2, r: 6, prey: 1, food: 7, shy: 92 },
  sfox: Object.assign({}, HBST.fox), share: Object.assign({}, HBST.hare),
  squirrel: { hp: 3, spd: 1.6, kit: 'fist', nerve: 999, r: 2, prey: 1, food: 1, shy: 60, light: 1 }, goat: { hp: 14, spd: 1.44, kit: 'fist', nerve: 999, r: 3, prey: 1, food: 3, shy: 90 },
  otter: { hp: 8, spd: 1.4, kit: 'fist', nerve: 999, r: 3, prey: 1, food: 1, shy: 64, light: 1 }, badger: { hp: 14, spd: 1.2, kit: 'fist', nerve: 999, r: 3, prey: 1, food: 2, shy: 50 }
});
const HGAME_NAME = { moose: 'a moose', moosec: 'a moose', sfox: 'a snow fox', share: 'a snow hare', squirrel: 'a squirrel', goat: 'a wild goat', otter: 'an otter', badger: 'a badger' };
// which beast it is, where one of the old ones (a stag, a doe, a hare, a fox) was to come: by the cold, the land, the ground
// underfoot and the hour. r: the die that was thrown for what comes; one answer out of it for all that come together
function hGameKind(k, x, y, b, cold, day, r) {
  const q = (r * 997) % 1, wood = hKindAt(x, y) === HK.wood;
  if (cold) return k === 'stag' ? (q < .7 ? 'moose' : k) : k === 'doe' ? (q < .7 ? 'moosec' : k) : k === 'fox' ? 'sfox' : k === 'hare' ? 'share' : k;
  if (!day && k === 'fox' && (b === 'vale' || b === 'wood' || wood) && q < .5) return 'badger';
  if (k === 'hare' && (b === 'wood' ? q < .7 : wood)) return 'squirrel';
  if ((k === 'stag' || k === 'doe') && (b === 'crag' ? q < .75 : b === 'moor' && q < .4)) return 'goat';
  if ((k === 'hare' || k === 'fox') && b === 'fen' && q < .6) return 'otter';
  return k;
}
// leaves shaken down where something went up a trunk
function hGameUp(x, y) {
  const c = HU.cmd; if (!c || abs(c.x - x) > 320 || abs(c.y - y) > 220) return; sfx('leaves', 200);
  if (!fxPlain()) for (let k = 0; k < 4 && HNAT.bits.length < 60; k++) HNAT.bits.push([x + (Math.random() - .5) * 10, y - 4, (Math.random() - .5) * .8, (Math.random() - .5) * .3, 10 + Math.random() * 10, .2 + Math.random() * .4, 2, 50]);
}
// a squirrel: as the rest of the game, but once it has got clear of whatever it ran from, it is up the nearest trunk and gone
function hSquirrelBrain(u) {
  hPreyBrain(u); if (!(u.runT > HU.t) || u.runT - HU.t > 22 || (HU.t + u.id) % 4) return;
  const t = hBoleStands(hTileOf(u.x, u.y)); if (!t || abs(t[1] - u.x) > 10 || abs(t[0] - u.y) > 8) return;
  u.gone = true; hGameUp(t[1], t[0]);
}
const HGAME_BRAIN = { squirrel: hSquirrelBrain };

// ---------------- what a kill leaves ----------------
// brought down by one of yours with a warden by: its meat stays on it, to be taken (else as it was: straight home)
{ const f0 = hWildDie; hWildDie = function (u, by) {
  const D = u.drop, B = D ? D[0] === 'food' ? { food: D[1] } : null : HBST[u.kind], M = BALANCE_CONFIG.wildlife.meat;   // (a dire wolf has its own: 30-bestiary.js HCRE. What leaves something else, an ember or iron, has no meat)
  if (!by || by.team !== 0 || !B || !B.food || hCoGuest() || hCoLeast(u.x, u.y) > M.far) return f0(u, by);
  u.meat = max(1, round(hTraitK('meat', B.food))) + (u.hen ? 1 : 0); u.meatT = HU.t + M.keep;
}; }
// the kills that still have their meat on them: they lie there until it is taken, or it has lain too long
function hCarcTick() {
  const G0 = HGAME, own = !hCoGuest(); G0.carc.length = 0;
  for (const u of HU.list) {
    if (!u.dead || u.gone) continue;
    if (u.meat > 0) { if (own && HU.t > u.meatT) { u.meat = 0; continue; } if (u.deadT > 280) u.deadT = 280; G0.had.add(u); G0.carc.push(u); }
    else if (G0.had.has(u)) { G0.had.delete(u); if (u.deadT < 1300) u.deadT = 1300; }   // (taken: it goes, as any that has lain its time)
  }
}
function hCarcTake(u) {
  const n = u.meat | 0; if (n <= 0 || hCoGuest()) return false; let k = hPackAdd('food', n); if (k < n) k += hAdd('food', n - k);
  u.meat = 0; if (k) hPopAt(u.x, u.y - 16, '+' + k + ' food', HRES_COL.food); sfx('pickup', 0); G.dirty = true; return false;
}
// (what E finds: 15-warden.js. A friend's hold is asked of the town's game, which does it as theirs: 99-abroad.js)
{ const f0 = hBeastNear; hBeastNear = function (put) {
  f0(put); const c = HU.cmd, M = BALANCE_CONFIG.wildlife.meat; if (!c) return;
  for (const u of HGAME.carc) if (u.meat > 0 && u.dead && !u.gone && abs(u.x - c.x) < 40 && abs(u.y - c.y) < 40) put(u.x, u.y - 3, M.reach, { label: 'take the meat', ref: 'carc' + u.id, hold: M.hold, h: 10, act: () => hCarcTake(u) }, -2);
}; }

// ---------------- the fox at the hen-yard ----------------
const hFoxCrop = L => L.lv % 3 === 1 ? HPAL.hay[2] : HPAL.leaf[3];
// the town's fields that nobody is at just now: none of the folk at the crop, no warden near
function hFoxFarms() {
  const S = HS, out = [];
  for (const key in S.lots) {
    const L = S.lots[key]; if (L.k !== 'farm' || !(L.lv > 0) || L.up || L.fire) continue; const [mx, by] = hLotAt(key);
    if (hCoLeast(mx, by) < 110 || S.folk.some(f => !f.out && !f.in && abs(f.x - mx) < 44 && abs(f.y - by) < 30)) continue; out.push(key);
  }
  return out;
}
// the hen of a yard nearest it
function hFoxHen(key, u) { let best = null, bd = 1e9; for (const a of HANIM.list) { if (a.k !== 'hen' || a.home !== key) continue; const d = hypot(a.x - u.x, a.y - u.y); if (d < bd) { bd = d; best = a; } } return best; }
// is anyone near it: a warden, one of the army, one of the folk (who must come nearer: they have their own work), a dog
function hFoxSeenBy(u, r) {
  if (hCoLeast(u.x, u.y) < r) return true; let hit = false;
  hNear(u.x, u.y, r, o => { if (!hit && o !== u && o.team === 0 && hAlive(o) && hDist(u, o) < r) hit = true; }); if (hit) return true;
  for (const f of HS.folk) if (!f.out && !f.in && abs(f.x - u.x) < r * .5 && abs(f.y - u.y) < r * .4) return true;
  for (const a of HANIM.list) if (a.k === 'dog' && abs(a.x - u.x) < r * .8 && abs(a.y - u.y) < r * .6) return true;
  return false;
}
// one comes for a field: from a little way off, by whichever way has least in it. Null: there is no way in now
function hFoxCome(key) {
  const S = HS, B = BALANCE_CONFIG.wildlife.fox, [mx, by] = hLotAt(key), tx = mx + (Math.random() - .5) * 30, ty = by + 6; let best = null, bn = 1e9;
  for (let k = 0; k < 12; k++) {
    const a = k / 12 * TAU + Math.random() * .4, d = 300 + Math.random() * 60, x = tx + cos(a) * d, y = ty + sin(a) * d * .75; if (!hInCountry(x, y, 30) || hFree(x, y, 4, 1) || hCoLeast(x, y) < 150) continue;
    let n = 0; for (let i = 1; i < 30; i++) if (hFree(x + (tx - x) * i / 30, y + (ty - y) * i / 30, 3, 1)) n++;
    if (n < bn) { bn = n; best = [x, y]; }
  }
  if (!best) return null;
  const u = hBeastUnit(hColdAt(tx, ty) > .5 ? 'sfox' : 'fox', best[0], best[1], 1, { calm: 1, brain: hFoxBrain, onDie: hWildDie, name: 'a fox', thief: 1, farm: key, fs: 'in', fx0: r1(best[0]), fy0: r1(best[1]), ftx: r1(tx), fty: r1(ty), fn: 0, hen: 0 });
  HGAME.fox = u; S.foxD = r2(worldDays() + B.rest); return u;
}
// the crop it has been through: some of it lies flat for a while, and a little of the field's food is lost
function hFoxTrod(key) { const S = HS, B = BALANCE_CONFIG.wildlife.fox; S.stock.food = max(0, S.stock.food - B.food); G.dirty = true; }
// each game's own: the hen is gone from its yard for a while, with a squawk and feathers
function hFoxHenGone(a) {
  const B = BALANCE_CONFIG.wildlife.fox, c = HU.cmd; HGAME.gone.set(a.id, TOWN.t + B.back); HANIM.list = HANIM.list.filter(q => q !== a);
  if (c && abs(c.x - a.x) < 360 && abs(c.y - a.y) < 240) sfx('cluck', 0);
  if (!fxPlain()) for (let k = 0; k < 5; k++) hFx('feather', a.x + frand(-3, 3), a.y - 5, { life: 40 + ((Math.random() * 24) | 0), ph: frand(TAU), dr: frand(-.4, .4) });
}
function hFoxTake(u, a) {
  const P = HANIM_ART.hen.pal, v = a.v % P.length; u.hen = 1 + v; u.look = hLookBeast(u.kind + 'hen', { k: u.look.k, tint: P[v].w }); u.fs = 'out'; HGAME.henOf = u.id; hFoxHenGone(a);
}
// its visit, a tick at a time. It goes where it means to by the straight way (a fox finds its way in under anything)
function hFoxBrain(u) {
  const S = HS, B = BALANCE_CONFIG.wildlife.fox, key = u.farm, L = S.lots[key]; u.calm = u.mark > HU.t ? 0 : 1;
  const go = (x, y, pace) => { if (u.st === 'stun') return false; const dx = x - u.x, dy = y - u.y, d = hypot(dx, dy), sp = u.spd * pace * (u.lame > HU.t ? .55 : 1); if (d <= sp) { u.x = x; u.y = y; return true; } u.x += dx / d * sp; u.y += dy / d * sp; u.aim = atan2(dy, dx); return false; };
  if (!L || L.k !== 'farm' || hRaidOn()) u.fs = 'out';
  if (u.fs !== 'out' && (HU.t + u.id) % 5 === 0 && hFoxSeenBy(u, u.fs === 'in' ? B.scare * .6 : B.scare)) u.fs = 'out';
  if (u.fs === 'in') { if (go(u.ftx, u.fty, B.pace[0])) { u.fs = 'tramp'; u.fn = 0; } return; }
  if (u.fs === 'tramp') { const [mx, by] = hLotAt(key); if (go(mx + (u.fn & 1 ? -24 : 24), by + 1, B.pace[1] * .8)) { if (!u.fn) hFoxTrod(key); if (++u.fn >= B.passes) u.fs = 'hen'; } return; }
  if (u.fs === 'hen') { const a = hFoxHen(key, u); if (!a) u.fs = 'out'; else if (go(a.x, a.y, B.pace[1])) hFoxTake(u, a); return; }
  // away, the way it came; out there it is a fox like any other, that keeps clear of people
  if (go(u.fx0, u.fy0, B.pace[1])) { u.brain = hPreyBrain; u.aim = undefined; u.home = null; u.fs = 'off'; HSITE.amb.push(u); if (HGAME.fox === u) HGAME.fox = null; }
}
// what there is to see and hear of it, in every game: the crop flying and lying flat after, the hen gone, a dog barking
function hFoxShow(u) {
  const G0 = HGAME, B = BALANCE_CONFIG.wildlife.fox, key = u.farm, L = HS.lots[key], c = HU.cmd; if (!L || u.dead) return;
  if (u.fs === 'tramp') {
    G0.tramp[key] = TOWN.t + B.marks; G0.trod.add(L.seed | 0);
    if (HU.t % 3 === 0 && !fxPlain()) hFx('fleck', u.x - u.face * 3, u.y - 3, { life: 22 + ((Math.random() * 14) | 0), col: hFoxCrop(L), vx: frand(-.7, .7) - u.face * .3, vy: -.6 - Math.random() * .8 });
    if (c && HU.t % 14 === 0 && abs(c.x - u.x) < 320 && abs(c.y - u.y) < 220) sfx('rustle', 120);
  }
  if (u.hen && G0.henOf !== u.id) { G0.henOf = u.id; const a = hFoxHen(key, u); if (a) hFoxHenGone(a); }   // (in a friend's game: their own hen of that yard)
  if (HU.t % 20 === 0 && u.fs !== 'off') for (const a of HANIM.list) if (a.k === 'dog' && !a.bark && abs(a.x - u.x) < 90 && abs(a.y - u.y) < 60) { a.bark = 34; a.face = u.x >= a.x ? 1 : -1; if (HANIM.barkT <= TOWN.t && c && abs(a.x - c.x) < 320 && abs(a.y - c.y) < 220) { HANIM.barkT = TOWN.t + 70; sfx('bark', 14); } }
}
HFXK.fleck = (c, f, k, t) => { c.globalAlpha = k > .7 ? (1 - k) / .3 : 1; c.fillStyle = f.col; c.fillRect(round(f.x + f.vx * t), round(f.y + f.vy * t + .03 * t * t), t & 4 ? 2 : 1, t & 4 ? 1 : 2); c.globalAlpha = 1; };
// is it time for one: while a warden is at home, nothing is wrong, and none has been for a while
function hFoxTime() {
  const S = HS, B = BALANCE_CONFIG.wildlife.fox; if (!S.fire || hRaidOn() || HWD.danger || worldDays() < (S.foxD || 0) || (HGAME.fox && !HGAME.fox.gone && !HGAME.fox.dead)) return false;
  return hCoUs().some(c => hOnTown(c.x, c.y));
}
const hFoxChance = () => BALANCE_CONFIG.wildlife.fox.chance * (G.dn > .3 ? 1 : BALANCE_CONFIG.wildlife.fox.night);   // (how likely, each time it is looked for: more so after dark)
function hWildlifeTick() {
  const G0 = HGAME, S = HS, B = BALANCE_CONFIG.wildlife.fox; if (!S || !HU.cmd) return;
  if (HU.t % 20 === 0) hCarcTick();
  if (!hCoGuest()) { if (HU.t % B.every === 0 && hFoxTime() && Math.random() < hFoxChance()) { const F = hFoxFarms(); if (F.length) hFoxCome(F[(Math.random() * F.length) | 0]); } }
  else if (HU.t % 10 === 0) G0.fox = HU.list.find(u => u.thief && !u.gone && !u.dead) || null;   // (a friend's game: the one it has been told of)
  if (G0.fox && (G0.fox.gone || G0.fox.dead)) G0.fox = null; if (G0.fox) hFoxShow(G0.fox);
  if (TOWN.t % 30 === 11) {   // (the flattened crop stands again, and a hen is back in the yard, when their time is up)
    for (const key in G0.tramp) if (TOWN.t > G0.tramp[key] || !S.lots[key]) delete G0.tramp[key];
    G0.trod.clear(); for (const key in G0.tramp) G0.trod.add(S.lots[key].seed | 0);
    for (const [id, t] of G0.gone) if (TOWN.t > t) { G0.gone.delete(id); HANIM.key = ''; }
  }
}
{ const f0 = hNatureTick; hNatureTick = function () { f0(); hWildlifeTick(); }; }
// a hen that was taken is not in its yard again until its time is up, whatever is built meanwhile
{ const f0 = hAnimBuild; hAnimBuild = function () { f0(); const G0 = HGAME; if (G0.gone.size) HANIM.list = HANIM.list.filter(a => !(G0.gone.get(a.id) > TOWN.t)); }; }
// a field the fox has been through is drawn with some of its crop flat (2-art.js HDRAW.farm looks at HGAME.draw)
{ const f0 = hearthSprite; hearthSprite = function (kind, lv, seed) {
  if (kind !== 'farm' || !HGAME.trod.size || !HGAME.trod.has(seed | 0)) return f0(kind, lv, seed);
  const key = 'farm|' + (lv | 0) + '|' + (seed | 0) + '|t'; let s = HART.get(key); if (!s) { HGAME.draw = 1; try { s = hearthDraw('farm', lv | 0, seed | 0); } finally { HGAME.draw = 0; } HART.set(key, s); }
  return s;
}; }
