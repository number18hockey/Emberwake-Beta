// ============================================================
//  THE HEARTH: the stranger things of the country.
//  Beyond the wolves and the husks, older things walk out here, each with a shape of its own, a way of fighting, a
//  weakness, and something it leaves behind (29-runes.js):
//    dire wolves     the misty pinewoods, after dark. They lie unseen in the trees until you are close, come all at
//                    once, and howl for more of their kind
//    bog wraiths     the cursed marsh, after dark: rags and marsh-light. Blades pass half through them; fire and the
//                    sun rune do not. They wail, and the ground where they wail sickens. Gone at dawn
//    forest spirits  the pinewoods by day. They leave you alone, and mend the wild about them, until struck
//    cultists        bands that keep their distance and curse; the first of them to fall, the rest blow a horn for more
//    coven witches   blight the ground, send crows, and are somewhere else when a blade comes close
//    corrupted knights   the ruined borderlands: black plate behind shields, in a line, at a charge
//    bone golems     slow, and terribly strong: the slam is plain to see coming, and lands hard
//  And three that rule their part of the country and roam it after dark: the Hollow Baron (a ruined vault in the
//  borderlands), Mother Gristle (her hut in the cursed marsh) and the Barrow King (a crypt in the highlands). Each
//  changes at half strength, and each keeps a spell.
//    HCRE        what each is as a fighter          hCre        one of them, made          HRIG   how the shapeless are drawn
//    hBestTick   the country's new life: night spawns, what is seen and killed (the bestiary), what a kill leaves
//    binding     with CALL THE FAMILIAR known, a dire wolf, a forest spirit or a bog wraith beaten nearly to death
//                yields instead of dying. Hold E beside it and it is bound: your familiar, called by that spell
// ============================================================
const HBESTS = { live: [], t: 0, seenT: 0, later: [] };   // (later: [tick, fn], what is to happen a moment after, in order)
// wk: what it is weak to (more than 1) and what glances off it (less), by kind of wound. dark: the sun rune bites it
const HCRE = {
  dire: { n: 'a dire wolf', hp: 74, spd: 1.62, kit: 'bite', dm: 1.5, nerve: 90, r: 5, mass: 1.35, team: 1, beast: 'dire', wk: { fire: 1.4, frost: .7 }, bind: 1, die: 'thud', drop: ['food', 3, .8] },
  wraith: { n: 'a bog wraith', hp: 64, spd: .98, kit: 'rime', dm: 1, nerve: 999, r: 4, team: 2, dark: 1, ghost: 1, rig: 'wraith', ht: 26, wk: { fire: 1.35, edge: .55, arrow: .4, blunt: .75, frost: .3, hex: .6 }, bind: 1, blood: '#8ff5c8', die: 'hexed' },
  spirit: { n: 'a forest spirit', hp: 130, spd: 1.28, kit: 'thorn', dm: 1, nerve: 999, r: 5, mass: 1.5, team: 1, rig: 'spirit', ht: 40, wk: { fire: 1.7, edge: 1.15, frost: .7, hex: .6 }, bind: 1, blood: '#9bcc68', die: 'brk' },
  cultist: { n: 'a cultist', hp: 46, spd: 1.08, kit: 'hex', dm: 1, nerve: 58, r: 4, team: 2, cast: 1, sk: 'cultist', lk: 'sword', wk: { edge: 1.15, hex: .5 }, skill: .55 },
  witch: { n: 'a coven witch', hp: 74, spd: 1.12, kit: 'hex', dm: 1.35, nerve: 999, r: 4, team: 2, cast: 1, sk: 'witch', lk: 'sword', wk: { fire: 1.3, hex: .5 }, skill: .7 },
  knight: { n: 'a corrupted knight', hp: 112, spd: 1.0, kit: 'sword', dm: 1.5, nerve: 999, r: 4, mass: 1.35, team: 2, dark: 1, arm: .32, sh: .5, sk: 'knight', lk: 'sword', wk: { blunt: 1.25, edge: .85, arrow: .7 }, skill: .66, drop: ['iron', 2, .6] },
  golem: { n: 'a bone golem', hp: 320, spd: .8, kit: 'maul', dm: 1.25, nerve: 999, r: 7, mass: 2.6, team: 2, dark: 1, rig: 'golem', ht: 40, wk: { blunt: 1.5, edge: .7, arrow: .4, frost: .8 }, blood: '#d8d0bc', die: 'brk' },
  baron: { n: 'the Hollow Baron', boss: 1, hp: 720, spd: 1.08, kit: 'axe', dm: 1.5, nerve: 999, r: 6, mass: 2.2, team: 2, dark: 1, arm: .3, sk: 'baron', lk: 'axe', k: 1.42, wk: { blunt: 1.2, edge: .85, arrow: .6 }, skill: .85, die: 'roar' },
  gristle: { n: 'Mother Gristle', boss: 1, hp: 540, spd: 1.08, kit: 'hex', dm: 1.7, nerve: 999, r: 5, mass: 1.6, team: 2, cast: 1, sk: 'gristle', lk: 'sword', k: 1.28, wk: { fire: 1.3, hex: .4 }, skill: .9, die: 'roar' },
  king: { n: 'the Barrow King', boss: 1, hp: 920, spd: .86, kit: 'maul', dm: 1.6, nerve: 999, r: 8, mass: 3.2, team: 2, dark: 1, rig: 'golem', crown: 1, k: 1.34, ht: 40, wk: { blunt: 1.4, edge: .75, arrow: .4, frost: .8 }, blood: '#d8d0bc', die: 'roar' }
};
// the bestiary's pages: what is known of each, and how it is beaten
const HBEST = {
  outlaw: { n: 'OUTLAW', d: 'Road outlaws in patched leather. Scouts with a spear or a bow wait where the road bends, three or four together; the camps keep brutes with clubs, a shield-bearer or two, and a chief.', how: "make them come to you one at a time. step out of a brute's swing. three bolts break a shield's guard" },
  raider: { n: 'RAIDER', d: "A rival warden's men, come for your stores and your fire: brutes and spears at the gate, archers behind them, thieves for the store, fire-raisers for the roofs, and in time a captain who keeps them at it.", how: "meet them at the gate with yours. kill the fire-raisers first. a captain's great blows can be read: step out, then strike" },
  wolf: { n: 'WOLF', d: 'Grey, quick, and never alone. A pack rings you and darts in from behind; it goes when half of it is dead.', how: 'keep your back to something. strike the leader' },
  dire: { n: 'DIRE WOLF', d: 'A wolf the size of a pony, black as a burnt stump. It lies in the pines unseen and howls the others in.', how: 'fire frightens it and bites deep. bound, it runs at your side' },
  boar: { n: 'BOAR', d: 'Left alone, it leaves you alone. Come close and the whole wallow comes at a run.', how: 'a set pike stops the charge' },
  bear: { n: 'BEAR', d: 'Slow to anger. Hurt it badly and it rages.', how: 'step out of the maul. many blades at once' },
  husk: { n: 'HUSK', d: 'Ash in the shape of a man, two coals for eyes. No fear and no plan.', how: 'anything kills it. the sun rune kills it faster' },
  gaunt: { n: 'GAUNT', d: "The dark's hound: all ribs and hunger.", how: 'the sun rune. it never runs' },
  wight: { n: 'BARROW-WIGHT', d: 'A crowned dead thing that keeps a barrow.', how: 'its great blade is slow: roll, then strike' },
  wraith: { n: 'BOG WRAITH', d: 'Rags and marsh-light over the black water. Where it wails the ground sickens. It is gone by dawn.', how: 'blades and arrows pass half through it; fire and the sun rune do not. bound, it drifts beside you' },
  spirit: { n: 'FOREST SPIRIT', d: 'Bark and moss on long legs, a deer skull for a face. It mends the wild about it and lets you pass, until you strike it.', how: 'fire, above all. bound, it walks with you' },
  cultist: { n: 'CULTIST', d: 'Hooded, and sworn to the Ash Choir. They curse from a distance, and when the first of them falls the rest blow a horn for more.', how: 'close on them fast. kill the one with the horn' },
  witch: { n: 'COVEN WITCH', d: 'She blights the ground, sends crows, and when a blade comes near she is somewhere else.', how: 'watch the ground she points at. fire. strike after she blinks' },
  knight: { n: 'CORRUPTED KNIGHT', d: 'Black plate with nothing inside but a coal. They come in a line, behind shields, and never break.', how: 'a heavy blow through the shield, or from the side. the sun rune' },
  golem: { n: 'BONE GOLEM', d: 'A heap of the barrow-dead stood up and made to walk. Slow, and terribly strong.', how: 'its slam is plain to see coming: be elsewhere. then a maul or a club' },
  crow: { n: 'CROW', d: 'A witch sends them. They do not live long.', how: 'a bolt, an arrow, or wait them out' },
  baron: { n: 'THE HOLLOW BARON', d: 'He held the borderlands once. He holds them still, in rusted plate, from a vault under his burnt hall; after dark he rides his old bounds.', how: 'his axe is slow and his slam is plain to see. he calls his knights at half strength' },
  gristle: { n: 'MOTHER GRISTLE', d: 'The eldest of the coven, in a hut on stilts over the cursed marsh. She has outlived three wardens.', how: 'she blinks from blades: corner her, or burn her. at half strength the dead get up for her' },
  king: { n: 'THE BARROW KING', d: 'The first of the barrow-dead, crowned in bronze, in a crypt in the highlands. Every grave in the hills is his.', how: 'his slam is plain to see. kill the dead he raises before they ring you' }
};
const HBEST_K = Object.keys(HBEST);
// the new ways to strike: a hex bolt (cultists, witches), a wraith's freezing touch, a spirit's thorned arm
Object.assign(HKIT, {
  hex: { range: 150, wind: 26, rec: 34, dmg: 6, shot: 3.8, min: 40, snd: 'tele', proj: 'hexbolt', spell: 'hexbolt', dt: 'hex', hex: 200 },
  rime: { reach: 12, arc: .9, wind: 16, rec: 22, dmg: 8, kb: .6, snd: 'swing2', chill: 150, dt: 'frost' },
  thorn: { reach: 16, arc: .8, wind: 14, rec: 22, dmg: 12, kb: 1.8, snd: 'swing' }
});
HBEAST.dire = { len: 21, ht: 9, leg: 7, hx: 5, hy: -3, hr: 4, sn: 5, ear: 2, tail: [8, 3, 2], col: ['#141218', '#2a2630', '#4a4452', '#8b8fa0'], eye: '#1d131b', ruff: 1, mane: 1 };
// (the dead's horn and a wraith's wail are voices, never notes: 71-danger.js hCry)
// the looks of the robed and the plated (hBestLooks fills these in at the start)
const HBSK = { cultist: 0, witch: 0, knight: 0, baron: 0, gristle: 0 };
let HWSTAFF = null;
function hCreLook(kind) {
  const D = HCRE[kind]; if (D.beast) return hLookBeast(D.beast, { k: D.k || 1 });
  if (D.rig) { const L = { rig: D.rig, k: D.k || 1, crown: D.crown || 0, ht: D.ht || 30, man: 0 }; L.key = 'r' + D.rig + ':' + L.k + ':' + L.crown + '|'; return L; }
  const w = D.lk === 'axe' ? hItem('steel_greatsword') || hItem('iron_sword') : kind === 'knight' ? hItem('iron_sword') : HWSTAFF;
  return hLookMan(SK[HBSK[D.sk]] || SK[0], w, kind === 'knight' ? IT.shield : null, { kit: D.lk, k: D.k || 1 });
}
// one of them. Somewhere it can stand: a step or two off if the spot itself is taken
// (13-figures.js asks, drawing them) a pack lying up in the trees is hard to see until you are nearly on it; a wraith is never quite there
function hVeil(u) { if (u.ghost) return .6 + sin((HU.t + u.id * 13) * .07) * .14; const c = HU.cmd; return c ? clamp(1.15 - hDist(u, c) / 140, .14, 1) : 1; }
function hCre(kind, x, y, o) {
  const D = HCRE[kind], team = o && o.team !== undefined ? o.team : D.team;
  if (hFree(x, y, D.r, team)) for (let k = 1; k < 10; k++) { const a = k * 2.4, X = x + cos(a) * k * 8, Y = y + sin(a) * k * 8; if (!hFree(X, Y, D.r, team)) { x = X; y = Y; break; } }
  return hNrScale(hUnit(Object.assign({ team, x, y, bk: kind, pk: kind, limp: D.beast && team !== 0 ? 1 : 0, name: D.n, kit: D.kit, hp: D.hp, maxhp: D.hp, spd: D.spd, dm: D.dm || 1, nerve: D.nerve, r: D.r, mass: D.mass || 1, arm: D.arm || 0, sh: D.sh || 0, skill: D.skill || .6,
    man: D.sk ? 1 : 0, wk: D.wk || null, dark: D.dark || 0, cast: D.cast || 0, ghost: D.ghost || 0, boss: D.boss || 0, cap: D.boss ? 1 : 0, blood: D.blood || '#c9423a', dieSnd: D.die || 'thud', look: hCreLook(kind), onDie: hWildDie, onHurt: D.bind ? hCreHurt : null, drop: D.drop || null, ang: PI / 2 }, o)));   // (hNrScale: harder in a realm made new, 62-endgame.js)
}

// ---------------- how the shapeless are drawn ----------------
// (13-figures.js asks for a look with a rig: drawn like a beast, feet at the origin, facing right, pose f, step k)
const HRIG = {
  wraith(c, f, k) {
    const C = ['#0b1517', '#1f3a3a', '#3d6a62', '#8ff5c8'], bob = f === 'i' ? (k ? -1 : 0) : f === 'w' ? [0, -1, -2, -1][k] : 0, lean = f === 'a' ? -.18 - k * .14 : f === 's' ? .32 : f === 'h' ? -.4 : 0;
    c.save(); if (f === 'd') { c.translate(0, -1); c.rotate(-1.4); } c.translate(0, -7 + bob); c.rotate(lean);
    c.fillStyle = C[1]; c.beginPath(); c.moveTo(-6, -8); c.lineTo(6, -8); c.lineTo(4, 3); c.lineTo(1, 0); c.lineTo(-1, 6); c.lineTo(-4, 1); c.lineTo(-7, 4); c.closePath(); c.fill();
    c.fillStyle = C[2]; c.beginPath(); c.ellipse(0, -11, 5.5, 8, 0, 0, TAU); c.fill(); c.fillStyle = C[1]; c.fillRect(-5, -7, 10, 1.5); c.fillRect(-4, -12, 1, 6);
    c.fillStyle = C[0]; c.beginPath(); c.ellipse(1, -19, 4.6, 5.2, 0, 0, TAU); c.fill(); c.fillStyle = C[1]; c.beginPath(); c.moveTo(-4, -24); c.lineTo(3, -25); c.lineTo(6, -17); c.lineTo(-4, -15); c.closePath(); c.fill();
    c.fillStyle = '#030606'; c.fillRect(1, -21, 4, 5); c.fillStyle = C[3]; c.fillRect(2, -20, 1, 1); c.fillRect(4, -20, 1, 1);
    const ra = f === 'a' ? -1.9 + k * .35 : f === 's' ? .15 : f === 'h' ? 2.2 : .95; seg(c, 2, -14, 2 + cos(ra) * 10, -14 + sin(ra) * 10, 1.8, C[2]); seg(c, -2, -14, -2 + cos(ra + .5) * 8, -14 + sin(ra + .5) * 8, 1.6, C[1]);
    c.fillStyle = C[3]; c.fillRect(2 + cos(ra) * 10, -14 + sin(ra) * 10, 1, 1); c.restore();
  },
  spirit(c, f, k) {
    const C = ['#1b2412', '#3d5a26', '#6b8f3a', '#c8f07c'], B = ['#3d2a1e', '#6b4a2f', '#8a6644'], ph = f === 'w' ? k / 4 * TAU : 0, sw = f === 'w' ? sin(ph) * .55 : 0;
    c.save(); if (f === 'd') { c.translate(14, -2); c.rotate(-1.45); }
    seg(c, -2, -15, -2 + sin(sw) * 7, 0, 2, B[0]); seg(c, 2, -15, 2 - sin(sw) * 7, 0, 2, B[1]);
    c.fillStyle = B[1]; c.beginPath(); c.ellipse(0, -22, 4.5, 9, 0, 0, TAU); c.fill(); c.fillStyle = C[1]; c.beginPath(); c.ellipse(-1, -24, 4, 6, 0, 0, TAU); c.fill(); c.fillStyle = C[2]; c.fillRect(-3, -28, 3, 2); c.fillRect(0, -23, 2, 2); c.fillRect(-2, -19, 2, 1);
    const ra = f === 'a' ? -2.1 + k * .4 : f === 's' ? .35 : f === 'h' ? 2.3 : 1.15; seg(c, 1, -27, 1 + cos(ra) * 12, -27 + sin(ra) * 12, 1.8, B[0]); seg(c, 1 + cos(ra) * 12, -27 + sin(ra) * 12, 3 + cos(ra) * 15, -29 + sin(ra) * 14, 1, B[2]); seg(c, -2, -27, -4 + cos(ra + .6) * 8, -27 + sin(ra + .6) * 8, 1.6, B[1]);
    c.fillStyle = B[0]; c.beginPath(); c.ellipse(2, -34, 3, 3.4, 0, 0, TAU); c.fill(); c.fillStyle = '#d8d0bc'; c.fillRect(2, -35, 5, 2.4); c.fillStyle = C[3]; c.fillRect(3, -35, 1, 1);
    seg(c, 1, -37, -2, -45, 1.2, B[2]); seg(c, -1, -41, -5, -44, 1, B[2]); seg(c, 3, -37, 6, -44, 1.2, B[2]); seg(c, 5, -41, 9, -43, 1, B[2]);
    c.fillStyle = C[3]; c.fillRect(-5, -45, 1, 1); c.fillRect(9, -44, 1, 1); c.restore();
  },
  golem(c, f, k, L) {
    const C = ['#4a423a', '#9a9282', '#cfc7b2', '#efe8d6'], st = f === 'w' ? sin(k / 4 * TAU) : 0, up = f === 'a', hit = f === 's';
    c.save(); if (f === 'd') { c.translate(16, -3); c.rotate(-1.5); }
    seg(c, -4, -14, -5 + st * 3, 0, 3.6, C[1]); seg(c, 4, -14, 5 - st * 3, 0, 3.6, C[2]); c.fillStyle = C[1]; c.fillRect(-6, -17, 12, 4);
    c.fillStyle = C[0]; c.fillRect(-1, -32, 3, 16); c.fillStyle = C[2]; for (let i = 0; i < 4; i++) c.fillRect(-7 + i * .6, -30 + i * 3.2, 14 - i * 1.2, 1.6); c.fillStyle = C[0]; c.fillRect(-6, -29, 1, 10);
    c.fillStyle = C[1]; c.beginPath(); c.ellipse(0, -32, 9.5, 4, 0, 0, TAU); c.fill(); c.fillStyle = C[2]; c.fillRect(-7, -34, 4, 2); c.fillRect(3, -34, 4, 2);
    const a = up ? -2.5 + k * .2 : hit ? (k ? .9 : .5) : f === 'h' ? 2.4 : 1.35, b = up ? -2.2 : hit ? .8 : 1.6;
    seg(c, 7, -32, 7 + cos(a) * 12, -32 + sin(a) * 12, 3.2, C[2]); c.fillStyle = C[3]; c.beginPath(); c.ellipse(7 + cos(a) * 13, -32 + sin(a) * 13, 3, 3, 0, 0, TAU); c.fill();
    seg(c, -7, -32, -7 + cos(b + .4) * 11, -32 + sin(b + .4) * 11, 2.8, C[1]);
    c.fillStyle = C[3]; c.beginPath(); c.ellipse(3, -37, 4, 3.6, 0, 0, TAU); c.fill(); c.fillStyle = C[0]; c.fillRect(1, -36, 6, 2); c.fillStyle = L.crown ? '#ffd35a' : '#8ff5c8'; c.fillRect(3, -36, 1, 1); c.fillRect(5, -36, 1, 1);
    seg(c, 0, -39, -3, -43, 1.4, C[2]); seg(c, 5, -39, 8, -43, 1.4, C[2]);
    if (L.crown) { c.fillStyle = '#b8860b'; c.fillRect(-1, -42, 9, 2); c.fillStyle = '#ffd35a'; c.fillRect(-1, -44, 1, 2); c.fillRect(3, -45, 1, 3); c.fillRect(7, -44, 1, 2); }
    c.restore();
  }
};

// ---------------- the minds ----------------
// dire wolves: unseen in the trees until you are close; then all at once, a snarl, and in a while more of them, howled in
function hDireMind(q) {
  const W = q.wb, t = HQ.t, U = q.units.filter(hAlive); if (!U.length) return; const was = W.st;
  hPackMind(q);
  if (W.st === 'calm') { for (const u of U) u.lurk = u.sneak = 1; return; }
  if (was === 'calm' && W.st === 'hunt') { for (const u of U) u.lurk = u.sneak = 0; W.amb = t + 140; if (!W.called) W.callT = t + 260; if (U[0].onScreen) hBark(U[0], 'AROOOO', '#c9cdd8'); }   // (and the snarl as they come: wb.snd, 17-sites.js hPackMind)
  if (W.amb > t && W.st === 'hunt') { q.ord = 'charge'; q.goal = null; }   // (the ambush: all of them at once, before the circling starts)
  if (W.callT && t >= W.callT && !W.called) {
    W.called = 1; const c = HU.cmd; if (!c || q.n < 2) return; const a = atan2(q.cy - c.y, q.cx - c.x) + (hh(q.id, t, 3) - .5) * 1.4, x = c.x + cos(a) * 300, y = c.y + sin(a) * 210;
    if (!hInCountry(x, y, 30) || hFree(x, y, 6, 1)) return; const n = W.call || 1;
    for (let i = 0; i < n; i++) { const u = hCre('dire', x + i * 14, y + (i & 1) * 10, { calm: 0 }); hJoin(q, u); if (HBESTS.live.indexOf(u) < 0) HBESTS.live.push(u); }
    if (U[0].onScreen) hBark(U[0], 'more of them answer', '#c9cdd8'); sfx('howl', 0);
  }
}
function hDirePack(x, y, n, list, call) {
  const q = hSquad({ team: 1, brain: hDireMind, ax: x, ay: y, dir: PI / 2, form: 'loose', see: 270, light: 1, pace: 1, wb: { st: 'calm', wake: 104, leash: 340, post: [x, y, 0], snd: 'snarl', noRun: 0, call: call || 1 } });
  for (let i = 0; i < n; i++) { const u = hCre('dire', x + ((i * 37) % 44) - 22, y + ((i * 53) % 28) - 14, { calm: 1, lurk: 1, sneak: 1 }); if (i === 0 && n > 2) { u.cap = 1; u.maxhp = u.hp = round(u.hp * 1.3); u.name = 'the dire pack leader'; q.cap = u; } hJoin(q, u); list.push(u); }
  q.cx = x; q.cy = y; return q;
}
// bog wraiths: drift where they rose; close in on the living, and wail; gone at dawn
function hWraithBrain(u) {
  if (G.dn > .32 && !u.fade && !u.famU) u.fade = HU.t + 60 + (u.id % 60);
  if (u.fade && HU.t > u.fade) { hFx('puff', u.x, u.y - 8, { life: 26, r: 10 }); hFx('ring', u.x, u.y - 2, { life: 18, r: 10, col: '#8ff5c8' }); u.gone = true; return; }
  if ((HU.t + u.id) % 12 === 0 || (u.tgt && !hAlive(u.tgt))) u.tgt = hFoeNear(u, 190);
  const t = u.tgt;
  if (t) {
    const d = hDist(u, t);
    if (u.st === 'idle' && HU.t >= (u.wailT | 0) && d < 120 && d > 18) { u.wailT = HU.t + 420 + ((hh(u.id, HU.t, 3) * 240) | 0); hZone({ k: 'blight', x: t.x, y: t.y, r: 26, t: 46, team: u.team, from: u, col: '#8ff5c8', dmg: 8 }); u.st = 'rec'; u.stT = 26; if (u.onScreen) sfx('wail', 300); return; }
    hFight(u, t, false); return;
  }
  if (!u.home) u.home = [u.x, u.y];
  if (HU.t >= (u.nextT | 0)) { u.nextT = HU.t + 140 + ((hh(u.id, HU.t, 5) * 200) | 0); u.go = [u.home[0] + (hh(u.id, HU.t, 6) - .5) * 100, u.home[1] + (hh(u.id, HU.t, 7) - .5) * 64]; }
  if (u.go && hWalkTo(u, u.go[0], u.go[1], .5)) u.go = null;
}
function hWraiths(x, y, n, list) { for (let i = 0; i < n; i++) list.push(hCre('wraith', x + ((i * 41) % 60) - 30, y + ((i * 29) % 30) - 15, { brain: hWraithBrain, light: 1 })); }
// forest spirits: no harm in them until they are struck; then the wood fights, and mends its own
function hSpiritMind(q) {
  const W = q.wb, U = q.units.filter(u => hAlive(u) && !u.yield); if (!U.length) return;
  if (W.st === 'calm') {
    if (U.some(u => !u.calm)) { W.st = 'mad'; W.t0 = HQ.t; for (const u of U) u.calm = 0; q.ord = 'charge'; q.goal = null; q.form = 'loose'; q.key = ''; q.idleT = 0; if (U[0].onScreen) { sfx('roar', 500); hBark(U[0], 'THE WOOD REMEMBERS', '#9bcc68'); } }
    else hWildIdle(q, U); return;
  }
  if ((HQ.t + q.id) % 60 < 15) hNear(q.cx, q.cy, 130, o => { if (hAlive(o) && o.team === 1 && !o.yield && o.hp < o.maxhp) { o.hp = min(o.maxhp, o.hp + 4); if (o.onScreen && Math.random() < .3) hFx('ring', o.x, o.y - 4, { life: 16, r: 8, col: '#9bcc68' }); } });
  if (!q.fn) { if (q.idleT > 300) hCalmDown(q); return; }
  if (q.ord !== 'charge') { q.ord = 'charge'; q.goal = null; }
}
function hSpirits(x, y, n, list) {
  const q = hSquad({ team: 1, brain: hSpiritMind, ax: x, ay: y, dir: PI / 2, form: 'loose', see: 240, pace: .7, wb: { st: 'calm', wake: 0, leash: 360, post: [x, y, 0] } });
  for (let i = 0; i < n; i++) { const u = hCre('spirit', x + i * 22, y + (i & 1) * 12, { calm: 1 }); hJoin(q, u); list.push(u); } q.cx = x; q.cy = y; return q;
}
// cultists: a band that keeps its distance and curses; the first of them down, and the horn is blown for more
function hCultMind(q) {
  hWarband(q); const W = q.wb, t = HQ.t, U = q.units.filter(hAlive); if (!U.length || !q.fn) return;
  if (!W.horn && q.n < q.n0) { W.horn = 1; W.hornT = t + 260; const h = U[0]; hBark(h, 'THE HORN! TO US!', '#c58cf2'); if (h.onScreen) sfx('choirhorn', 0); }
  if (W.hornT && t >= W.hornT && !W.came) {
    W.came = 1; const c = HU.cmd; if (c) { const a = atan2(q.cy - c.y, q.cx - c.x), x = c.x + cos(a) * 320, y = c.y + sin(a) * 220; if (hInCountry(x, y, 30) && !hFree(x, y, 5, 2)) for (let i = 0; i < (W.more || 2); i++) { const u = hCre('cultist', x + i * 12, y + (i & 1) * 10, { brain: null }); hJoin(q, u); HBESTS.live.push(u); } }
  }
  if (t >= (W.curseT | 0) && q.foe && q.fd < 180) {
    W.curseT = t + 560 + ((hh(q.id, t, 2) * 300) | 0); const f = q.foe, k = U.find(u => u.cast && u.st === 'idle' && hDist(u, f) < 200);
    if (k) { hZone({ k: 'blight', x: f.x, y: f.y, r: 30, t: 48, team: q.team, from: k, col: '#c58cf2', dmg: 12 }); k.st = 'rec'; k.stT = 30; hBark(k, fpick(['BE CURSED', 'THE CHOIR TAKES YOU', 'ROT WHERE YOU STAND']), '#c58cf2'); }
  }
}
function hCultBand(x, y, n, ring, list, more = 1 + ring) {
  const q = hSquad({ team: 2, dl: 3, brain: hCultMind, ax: x, ay: y, dir: 0, col: '#6a3d8a', wb: { trait: 'wary', st: 'idle', post: [x, y, 0], leash: 340, see: 230, more } });
  for (let i = 0; i < n; i++) { const u = hCre('cultist', x + ((i * 37) % 50) - 25, y + ((i * 53) % 30) - 15, { dm: 1 + .1 * ring }); if (i === 0) { u.cap = 1; u.name = 'a cult hierophant'; u.maxhp = u.hp = 70; q.cap = u; } hJoin(q, u); list.push(u); }
  q.cx = x; q.cy = y; return q;
}
// corrupted knights: a line behind shields, at a walk, then at a charge. They never break
function hKnights(x, y, n, ring, list) {
  const q = hSquad({ team: 2, dl: 3, brain: hWarband, ax: x, ay: y, dir: 0, col: '#3a3048', wb: { trait: 'bold', st: 'idle', post: [x, y, 0], leash: 320, see: 230, noRun: 1 } });
  for (let i = 0; i < n; i++) { const u = hCre('knight', x + i * 12 - n * 6, y + (i & 1) * 8, { dm: 1.5 + .12 * ring }); hJoin(q, u); list.push(u); }
  q.cx = x; q.cy = y; return q;
}
// a bone golem, and the Barrow King: towards whatever is nearest, and now and then the slam
function hGolemBrain(u) {
  if (u.boss && hBossTurn(u)) return;
  if ((HU.t + u.id) % 10 === 0 || (u.tgt && !hAlive(u.tgt))) { const f = hFoeNear(u, u.boss ? 260 : 190); u.tgt = f; if (f && !u.woke) { u.woke = 1; if (u.onScreen) sfx('groan', 300); } }
  const t = u.tgt; if (!t) { hRoam(u); return; }
  const d = hDist(u, t);
  if (u.st === 'idle' && HU.t >= (u.slamT | 0) && d < 74) {
    u.slamT = HU.t + (u.boss ? 320 : 430); const a = atan2(t.y - u.y, t.x - u.x), R = u.boss ? 52 : 40;
    hZone({ k: 'slam', x: u.x + cos(a) * R * .55, y: u.y + sin(a) * R * .55, r: R, t: 52, team: u.team, from: u, dmg: u.boss ? 36 : 26 }); u.fast = 52 / HKIT[u.kit].wind; u.onStrike = hSlamDone; hAttack(u, a, t); return;
  }
  hFight(u, t, false);
}
function hSlamDone(u) { u.fast = 0; u.onStrike = null; }
function hGolem(x, y, list) { const u = hCre('golem', x, y, { brain: hGolemBrain }); list.push(u); return u; }
// a coven witch, and Mother Gristle: hex bolts from a distance, blight on the ground, crows, and away from a blade
function hCovenBrain(u) {
  if (u.boss && hBossTurn(u)) return;
  if ((HU.t + u.id) % 10 === 0 || (u.tgt && !hAlive(u.tgt))) u.tgt = hFoeNear(u, u.boss ? 250 : 220);
  const t = u.tgt; if (!t) { hRoam(u); return; } const d = hDist(u, t);
  if (d < 28 && HU.t >= (u.blinkT | 0) && u.st !== 'stun') { u.blinkT = HU.t + (u.boss ? 280 : 420); hBlink(u, t); return; }
  if (u.st !== 'idle') return;
  if (HU.t >= (u.blightT | 0) && d < 200) {
    u.blightT = HU.t + (u.boss ? 360 : 520); const n = u.boss && u.hp < u.maxhp * .5 ? 2 : 1;
    for (let i = 0; i < n; i++) { const a = i * 2.1 + hh(u.id, HU.t, i) * 6, r = i ? 34 : 0; hZone({ k: 'blight', x: t.x + cos(a) * r, y: t.y + sin(a) * r * .7, r: 32, t: 46, team: u.team, from: u, col: '#9bcc68', dmg: u.boss ? 18 : 13 }); }
    u.st = 'rec'; u.stT = 24; hBark(u, fpick(['WITHER', 'ROT, CHILD', 'THE MARSH WANTS YOU']), '#9bcc68'); sfx('hexed', 120); return;
  }
  if (HU.t >= (u.crowT | 0) && d < 210) { u.crowT = HU.t + (u.boss ? 640 : 900); hCrows(u, t, u.boss ? 3 : 2); u.st = 'rec'; u.stT = 20; return; }
  hFight(u, t, false);
}
function hCoven(x, y, list) { const u = hCre('witch', x, y, { brain: hCovenBrain }); list.push(u); return u; }
// crows, sent: quick, weak, and not for long. Low enough over the ground to be struck
function hCrows(u, t, n) {
  for (let i = 0; i < n; i++) { const c = hUnit({ team: u.team, x: u.x + i * 6 - 4, y: u.y - 6, kit: 'stoop', hp: 10, maxhp: 10, spd: 2.1, fly: 1, low: 1, r: 3, nerve: 999, skill: .6, dm: 1, look: hLookBeast('crow'), brain: hCrowBrain, sum: HU.t + 900, name: 'a crow', bk: 'crow', dieSnd: 'thud', blood: '#3a3048', tgt: t }); HBESTS.live.push(c); }
  if (u.onScreen) sfx('swing2', 0); hFx('dust', u.x, u.y - 10, { life: 14 });
}
function hCrowBrain(u) { if ((HU.t + u.id) % 12 === 0 || !hAlive(u.tgt)) u.tgt = hFoeNear(u, 220); if (u.tgt) hFight(u, u.tgt, false); else if (u.sum - HU.t > 120) u.sum = HU.t + 120; }
// somewhere else, at once: a puff where she was, and where she is
function hBlink(u, t) {
  const a0 = atan2(u.y - t.y, u.x - t.x);
  for (let i = 0; i < 8; i++) { const a = a0 + (i & 1 ? 1 : -1) * (i >> 1) * .6, X = t.x + cos(a) * 92, Y = t.y + sin(a) * 66; if (!hInCountry(X, Y, 20) || hFree(X, Y, u.r, u.team)) continue;
    hFx('puff', u.x, u.y - 6, { life: 22, r: 10 }); hFx('ring', u.x, u.y - 4, { life: 16, r: 12, col: '#9bcc68' }); u.x = u.px = X; u.y = u.py = Y; u.st = 'idle'; u.mx = null; u.path = null; u.lp = null;
    hFx('puff', X, Y - 6, { life: 22, r: 10 }); if (u.onScreen) sfx('tele', 0); return true; }
  return false;
}
// with nobody to fight: a boss rides its bounds after dark and goes home by day; anything else drifts about where it is
function hRoam(u) {
  const h = u.lair || u.home || (u.home = [u.x, u.y]), night = G.dn <= .3, R = u.boss && night ? 420 : 70;
  if (HU.t >= (u.nextT | 0)) { u.nextT = HU.t + 200 + ((hh(u.id, HU.t, 5) * 300) | 0); const a = hh(u.id, HU.t, 6) * TAU, r = hh(u.id, HU.t, 7) * R; u.go = [h[0] + cos(a) * r, h[1] + sin(a) * r * .7]; }
  if (u.boss && !night && hypot(u.x - h[0], u.y - h[1]) > 90) u.go = [h[0], h[1]];
  if (u.go && (hWalkTo(u, u.go[0], u.go[1], u.boss ? .8 : .55) || u.stuck > 40)) u.go = null;
}

// ---------------- the three ----------------
// each changes at half strength. Returns true when that took its turn
function hBossTurn(u) {
  if (!u.half && u.hp < u.maxhp * .5) {
    u.half = 1; G.shake = max(G.shake, 6); G.flash = max(G.flash, .3); G.flashCol = '200,120,255'; sfx('groan', 0);
    const k = u.bk; G.banner = { text: u.name.toUpperCase(), sub: k === 'baron' ? 'he calls his knights out of the dark' : k === 'gristle' ? 'the dead get up for her' : 'every grave in the hills answers him', t: 0 };
    if (k === 'baron') { hStatus(u, 'chant', 99999, u); for (let i = 0; i < 2; i++) { const a = i * PI + u.id, kn = hCre('knight', u.x + cos(a) * 40, u.y + sin(a) * 30, { dm: 2 }); const q = hSquad({ team: 2, dl: 3, brain: hWarband, ax: kn.x, ay: kn.y, dir: 0, wb: { trait: 'bold', st: 'idle', noRun: 1, see: 260 } }); hJoin(q, kn); HBESTS.live.push(kn); } }
    else if (k === 'gristle') { hRaiseFor(u, 3); hZone({ k: 'bane', x: u.x, y: u.y, r: 60, t: 50, dur: 600, team: 2, from: u, col: '#9bcc68', dmg: 3 }); }
    else hRaiseFor(u, 3);
    return true;
  }
  // the King raises the dead every so often; at half strength he rots the ground under whoever fights him
  if (u.bk === 'king' && u.tgt && HU.t >= (u.raiseT | 0) && hDist(u, u.tgt) < 200) { u.raiseT = HU.t + 900; hRaiseFor(u, 2); return false; }
  if (u.bk === 'king' && u.half && u.tgt && HU.t >= (u.rotT | 0)) { u.rotT = HU.t + 600; hZone({ k: 'bane', x: u.tgt.x, y: u.tgt.y, r: 44, t: 40, dur: 420, team: 2, from: u, col: '#9bcc68', dmg: 3 }); }
  return false;
}
// husks out of the ground about a boss: ash first, then the shape of a man
function hRaiseFor(u, n) {
  for (let i = 0; i < n; i++) { const a = i / n * TAU + u.id, x = u.x + cos(a) * 34, y = u.y + sin(a) * 24, h = hHusk(x, y, 3, false); h.calm = 0; h.brain = hHuskBrain; h.sum = HU.t + 3600; hFx('puff', x, y - 2, { life: 24, r: 9 }); HBESTS.live.push(h); }
  if (u.onScreen) sfx('rite', 0);
}
function hHuskBrain(u) { if ((HU.t + u.id) % 12 === 0 || !hAlive(u.tgt)) u.tgt = hFoeNear(u, 260); if (u.tgt) hFight(u, u.tgt, false); }
// the Hollow Baron: a slam about him, dread on whoever stands off, and his great axe
function hBaronBrain(u) {
  if (hBossTurn(u)) return;
  if ((HU.t + u.id) % 10 === 0 || (u.tgt && !hAlive(u.tgt))) { const f = hFoeNear(u, 260); u.tgt = f; if (f && !u.woke) { u.woke = 1; sfx('groan', 0); hBark(u, 'WHO RIDES MY BOUNDS?', '#ff9a8a'); } }
  const t = u.tgt; if (!t) { hRoam(u); return; } const d = hDist(u, t);
  if (u.st === 'idle' && HU.t >= (u.slamT | 0) && d < 60) { u.slamT = HU.t + 360; hZone({ k: 'slam', x: u.x, y: u.y, r: 50, t: 44, team: 2, from: u, dmg: 32 }); u.fast = 44 / HKIT[u.kit].wind; u.onStrike = hSlamDone; hAttack(u, atan2(t.y - u.y, t.x - u.x), t); return; }
  if (u.st === 'idle' && HU.t >= (u.dreadT | 0) && d > 50 && d < 170) { u.dreadT = HU.t + 720; hZone({ k: 'dread', x: t.x, y: t.y, r: 40, t: 40, team: 2, from: u, col: '#a77ae0' }); hBark(u, 'KNEEL', '#a77ae0'); u.st = 'rec'; u.stT = 22; return; }
  hFight(u, t, false);
}
const HBOSS = { baron: { brain: hBaronBrain, spell: 'dread', rune: 'ehwaz', loot: { iron: 30, relics: 2, ember: 6 } }, gristle: { brain: hCovenBrain, spell: 'raise', rune: 'thurs', loot: { ember: 10, relics: 2, crystal: 1 } }, king: { brain: hGolemBrain, spell: 'bane', rune: 'uruz', loot: { iron: 20, relics: 3, ember: 8 } } };
// a boss at its lair (31-wild-places.js asks, as you come near): pid, the place it keeps
function hBossSpawn(kind, x, y, pid) {
  const u = hCre(kind, x, y, { brain: HBOSS[kind].brain, onDie: hBossDie, lair: [x, y], pid }); HBESTS.live.push(u); return u;
}
function hBossDie(u, by) {
  const B = HBOSS[u.bk], W = HS.witch; if (!B) return; W.wild[u.pid] = 2; G.dirty = true; sfx('quest', 0); sfx('boom', 0); G.shake = max(G.shake, 8);
  for (const r in B.loot) hAdd(r, B.loot[r]); for (const [k, n] of HDROP[u.bk] || []) hReagAdd(k, n, u.x, u.y - 22);
  G.banner = { text: u.name.toUpperCase() + ' IS DEAD', sub: 'its hoard goes home: ' + Object.keys(B.loot).map(r => B.loot[r] + ' ' + r).join(', '), t: 0 };   // (6.1: the banner says what came of it, and the line below is the chronicle's)
  // (what it knew comes a moment after, each with a banner of its own)
  HBESTS.later.push([HU.t + 170, () => hLearn(B.spell, 'taken from ' + u.name)], [HU.t + 360, () => hRuneLearn(B.rune, 'cut into what ' + u.name + ' wore')]);
  hLog(u.name[0].toUpperCase() + u.name.slice(1) + ' is dead. Its hoard goes home: ' + Object.keys(B.loot).map(r => hResN(B.loot[r], r)).join(', ') + '.', '#ffd35a');
}

// ---------------- binding ----------------
// beaten nearly to death by you, with the familiar's rite known: it yields instead of dying, and waits a while
function hCreHurt(v, a) {
  const W = HS.witch; if (v.yield || v.team === 0 || !a || a.team !== 0 || !W.known.includes('familiar')) return;
  if (v.hp > v.maxhp * .22) return; if (v.hp <= 0) v.hp = 1;
  v.yield = 1; v.yieldT = HU.t + 1200; v.calm = 1; v.tgt = null; v.st = 'idle'; v.flee = 0; v.brain = hYieldBrain; v.lurk = v.sneak = 0;
  if (v.sq) { const i = v.sq.units.indexOf(v); if (i >= 0) v.sq.units.splice(i, 1); v.sq.key = ''; v.sq = null; }
  for (const o of HU.list) if (o.tgt === v) o.tgt = null;
  hPopAt(v.x, v.y - 30, 'IT YIELDS', '#8fe07c'); sfx('chime', 0);
  if (!W.told.yield) { W.told.yield = 1; hSay('It yields. Stand beside it and hold ' + hKeyE() + ' to bind it: your familiar, called with CALL THE FAMILIAR.', '#8fe07c'); }
}
function hYieldBrain(u) { u.calm = 1; if (HU.t > u.yieldT) { hFx('puff', u.x, u.y - 6, { life: 24, r: 10 }); u.gone = true; } }
const HFAM = { crow: { n: 'raven' }, dire: { n: 'dire wolf' }, spirit: { n: 'forest spirit' }, wraith: { n: 'bog wraith' } };
function hBindNear(put) {
  const c = HU.cmd, W = HS.witch;
  for (const u of HU.list) { if (!u.yield || u.dead || u.gone || abs(u.x - c.x) > 30 || abs(u.y - c.y) > 30) continue;
    const old = W.fam && W.fam.k !== u.bk ? ' (your ' + HFAM[W.fam.k].n + ' goes free)' : ''; put(u.x, u.y, 28, { label: 'bind the ' + HFAM[u.bk].n + old, ref: u, hold: 70, h: 30, act: () => hBindBeast(u) }, -10); }
}
function hBindBeast(u) {
  const W = HS.witch; if (W.ess < 20) { sfx('deny'); hSay('Binding wants 20 essence. Yours is too low.', '#ff9a8a'); HWITCH.lowT = HU.t; return false; }
  W.ess -= 20; W.fam = { k: u.bk, n: HFAM[u.bk].n }; u.gone = true; G.dirty = true; sfx('rite', 0); sfx('chime', 0);
  hFx('ring', u.x, u.y - 4, { life: 30, r: 26, col: '#8fe07c' }); hFx('puff', u.x, u.y - 6, { life: 26, r: 12 });
  G.banner = { text: 'BOUND', sub: 'the ' + W.fam.n + ' is your familiar. CALL THE FAMILIAR brings it to your side', t: 0 }; hLog('The ' + W.fam.n + ' is bound to you: a familiar.', '#8fe07c'); return false;   // (6.1: one event, one message: the banner says it, the chronicle keeps it)
}
// the spell: your familiar at your side a while (a raven, with none bound). Called again while it is out, it is made whole
function hCallFamiliar(c) {
  const W = HS.witch, k = W.fam ? W.fam.k : 'crow', old = HU.list.find(u => u.famU && !u.dead && !u.gone);
  if (old) { old.sum = HU.t + 2400; old.hp = old.maxhp; hFx('ring', old.x, old.y - 4, { life: 20, r: 12, col: '#8fe07c' }); sfx('rite', 0); return true; }
  const a = c.ang + PI, x = c.x + cos(a) * 16, y = c.y + sin(a) * 10, lv = (1 + .1 * min(8, HS.fire)) * hTreeBindK();
  const u = k === 'crow' ? hUnit({ team: 0, x, y, kit: 'stoop', hp: 44, maxhp: 44, spd: 2.2, fly: 1, low: 1, r: 3, nerve: 999, skill: .8, dm: 1.8, look: hLookBeast('crow'), name: 'your raven', bk: 'crow', dieSnd: 'thud' })
    : hCre(k, x, y, { team: 0, calm: 0, name: 'your ' + HFAM[k].n, onDie: null, onHurt: null, drop: null, wk: null, light: 1, lurk: 0, sneak: 0 });
  u.maxhp = u.hp = round(u.maxhp * lv); u.dm *= lv; u.brain = hSumBrain; u.sum = HU.t + 2400; u.famU = 1; u.mor = u.nerve = 999;
  hFx('ring', x, y - 4, { life: 26, r: 16, col: '#8fe07c' }); hFx('puff', x, y - 4, { life: 20, r: 8 }); sfx('rite', 0); return true;
}

// ---------------- the country's new life ----------------
function hBestBegin() { HBESTS.live = []; HBESTS.t = 0; HBESTS.seenT = 0; HBESTS.later = []; }
function hBestTick() {
  const c = HU.cmd, B = HBESTS, W = HS.witch; if (!c) return; if (hCoGuest()) { if (HU.t % 30 === 0) hKnowSight(); return; }   // (in a friend's game nothing of the wild is put out, and no kill is counted twice: 99-abroad.js)
  if (B.later.length && HU.t >= B.later[0][0]) B.later.shift()[1]();
  // a kill of yours (anyone of yours): the bestiary counts it, and it leaves what it leaves (a boss sees to its own)
  for (const u of HU.list) {
    if (!u.dead || u.deadT !== 1) continue; const bk = hBestKey(u), by = u.hurtBy; if (!HBEST[bk] || u.team === 0 || !by || by.team !== 0) continue;
    const s = W.seen[bk] || (W.seen[bk] = [1, 0]); s[1]++; G.dirty = true; if (!u.boss) hCoBy(u.x, u.y, () => hReagDrop(u));
  }
  // seen: the first of a kind truly in view goes into the bestiary, its word naming the threat (76-know.js)
  if (HU.t % 30 === 0) hKnowSight();
  if (HU.t % 50) return;
  B.live = B.live.filter(u => { if (u.gone || u.dead) return false; if (!u.boss && hCoLeast(u.x, u.y) > 940 && !u.onScreen) { u.gone = true; return false; } return true; });
  if (HU.t < B.t || c.st === 'down' || B.live.filter(u => !u.boss).length >= 9) return; const wd = hCoAny(), of = hFarOften(wd.x, wd.y), few = n => hFarFew(n, of); B.t = HU.t + round((560 + Math.random() * 640) / of);   // (the further out they walk, the more often, and the fewer at a time: 17-sites.js hFarOften)
  const a = Math.random() * TAU, d = 420 + Math.random() * 120, x = wd.x + cos(a) * d, y = wd.y + sin(a) * d * .68;
  if (hCoLeast(x, y) < 250 || !hInCountry(x, y, 50) || hFree(x, y, 8, 2) || (hWallIn(x, 192) && y > min(0, HWALL.n) && y < max(370, HWALL.s)) || hInRing(x, y, -192) || HC.sites.some(s => hypot(s.x - x, s.y - y) < s.r + 80) || (HC.wild || []).some(s => hypot(s.x - x, s.y - y) < s.r + 70)) return;
  const R = hRegAt(x, y), night = G.dn <= .3, b = R.bio, r = Math.random(), ring = max(0, (R.ring | 0) - hConqRing(R)), L = B.live;
  if (hConqCalm(R)) return;   // (a region you have taken: most of the time nothing hunts there, and what does is gentler. 53-conquest.js)
  if (R.home) { if (!night && b !== 'ash' && r < .12 && hTownDay() > 2) hSpirits(x, y, 1, L); return; }   // (the home vale stays as gentle as it was)
  // (the near ring is gentler than the far one: fewer of them, and fewer called in)
  const dire = (n, call) => { const m = few(n); if (m) hDirePack(x, y, m, L, max(1, few(call))); }, cult = () => { const m = few(2 + ring); if (m) hCultBand(x, y, m, ring, L, max(1, few(1 + ring))); }, knights = n => { const m = few(n); if (m) hKnights(x, y, m, ring, L); }, one = f => { if (few(1)) f(x, y, L); };
  if (b === 'wood') { if (night && r < .5 && (ring > 1 || hTownDay() > 2)) dire(1 + ring, ring); else if (!night && r < .3) { if (few(1)) hSpirits(x, y, 1 + (r < .1 ? 1 : 0), L); } }
  else if (b === 'fen') { if (night && r < .65) hWraiths(x, y, few(1 + ring), L); else if (!night && r < .2) cult(); else if (night && r < .78) one(hCoven); }
  else if (b === 'moor') { if (night && r < .35) cult(); else if (night && r < .55 && ring > 1) dire(2, 1); else if (!night && r < .14) cult(); }
  else if (b === 'crag') { if (night && r < .28) one(hGolem); else if (r < .3 && (ring > 1 || night)) knights(ring); }
  else if (b === 'ash') { if (r < (night ? .45 : .25)) knights(2 + (night ? 1 : 0)); else if (r < (night ? .62 : .4)) cult(); else if (night && r < .74) one(hGolem); }
}

// ---------------- their looks ----------------
function hBestLooks() {
  HWSTAFF = { id: 'wstaff', held: spr(['...............kkk.', '...............kpk.', 'sssssssssssssssppP.', '...............kpk.', '...............kkk.'], { s: '#3d2a1e', k: '#231c2e', p: '#a77ae0', P: '#efd6ff' }), grip: [4, 2] };
  const sk = (k, v) => { HBSK[k] = SK.length; SK[SK.length] = v; };
  // a cultist: a deep hood, a face in its shadow, a robe the colour of old wine
  sk('cultist', folk(['..hhh..', '.hHHHh.', 'hHhhhHh', 'hHsesh.', '.hssss.', '..hhh..'], { h: '#3a1f3a', H: '#5a2f5a', s: '#1b1020', e: '#c58cf2' }, -3, -6, { C: '#4a2448', c: '#6a3466', d: '#2a1428', e: '#c58cf2', b: '#1b1020' }, LIMBS('#2a1428', '#1b1020', '#120a14', '#4a2448', '#3a1f3a', '#8a7060', '#6a5448'), ['#4a2448', '#2a1428']));
  // a coven witch: a tall hat, grey hair, a green eye
  sk('witch', folk(['...k...', '...kk..', '..kkk..', 'kkkkkkk', '.gGGGg.', 'gGffGg.', '.gfefg.', '.gffff.', '..fff..'], { k: '#16121c', g: '#8b8fa0', G: '#b8bcc8', f: '#a89078', e: '#9bf08a' }, -3, -9, { C: '#1f2a1c', c: '#2e3d28', d: '#141a12', e: '#9bcc68', b: '#3d2a1e' }, LIMBS('#141a12', '#0e120c', '#0a0c08', '#2e3d28', '#1f2a1c', '#a89078', '#8a7060'), ['#2e3d28', '#141a12']));
  // a corrupted knight: black plate, a slit of ember for eyes
  sk('knight', folk(['..aaa..', '.aAAAa.', 'aAAAAAa', 'aeeeeea', 'aAAAAAa', '.aaaaa.'], { a: '#1b1820', A: '#3a3444', e: '#ff6a2a' }, -3, -6, { C: '#2a2630', c: '#3a3444', d: '#141018', e: '#ff6a2a', b: '#5c2c24' }, LIMBS('#2a2630', '#1b1820', '#0e0b14', '#3a3444', '#2a2630', '#3a3444', '#2a2630'), ['#5c2c24', '#2a1418']));
  // the Hollow Baron: rusted plate, horns on the helm, a cloak gone to rags
  sk('baron', folk(['y.....y', 'yaaaaay', '.aAAAa.', 'aAeAeAa', 'aAAAAAa', '.aaaaa.'], { a: '#3d2418', A: '#6b3a22', e: '#ffd35a', y: '#c9b998' }, -3, -6, { C: '#4a2a1c', c: '#6b3a22', d: '#2a1810', e: '#ffd35a', b: '#1b1820' }, LIMBS('#3d2418', '#2a1810', '#140c08', '#6b3a22', '#4a2a1c', '#6b3a22', '#4a2a1c'), ['#3a1418', '#1b0a0c']));
  // Mother Gristle: the tallest hat, and a crooked one
  sk('gristle', folk(['....k..', '...kk..', '...kkk.', '..kkkk.', 'kkkkkkkk', '.gGGGg.', 'gGffGg.', '.gfefg.', '.gffff.', '..fff..'], { k: '#0e0b14', g: '#c9cdd8', G: '#e8e3d2', f: '#9a8268', e: '#ffd35a' }, -3, -10, { C: '#14201a', c: '#24342a', d: '#0a120e', e: '#ffd35a', b: '#3d2a1e' }, LIMBS('#0a120e', '#060a08', '#040604', '#24342a', '#14201a', '#9a8268', '#7a6450'), ['#24342a', '#0a120e']));
}
