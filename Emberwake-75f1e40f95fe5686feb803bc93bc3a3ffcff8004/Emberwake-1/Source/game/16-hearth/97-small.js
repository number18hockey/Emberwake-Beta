// ============================================================
//  THE HEARTH: the small life that minds you, and the small sounds.
//  Nothing here does anything. It is there to be come upon: small birds that come down on open ground by day, peck about,
//  and go up when someone walks at them; crows that go up on the side a raid is coming from, as the horn sounds; a
//  butterfly or two over the grass on a fair day; rings on still water, and now and then a fish; the moon in it by night;
//  hens that scatter from someone running. And the sounds of small things: your own footfalls, by what is underfoot; a cock at dawn where hens
//  are kept; your guard going up; a salve on the boil.
//  None of it is saved and none of it told: a friend's game has its own. It is drawn from Math.random, never from the
//  world's own dice. EFFECTS: PLAIN and FPS MODE leave out what is seen of it, with the rest of the air.
//    hTinyTick      a tick of it (67-nature.js, at the end of its own)
//    hTinyGround    what of it is on the ground and the water (14-view.js, before all that stands)      hTinyLights   the moon's light on the water
//    hTinySky       what of it is on the wing (67-nature.js hNatSkyDraw: over the night, under the weather)
//    hTinyScatter   a hen with someone running at it (56-livestock.js)      hTinySteam   a pot on the boil (8-panels.js)
//  Its numbers: BALANCE_CONFIG.tiny
// ============================================================
// b, f, r: the birds, the butterflies, the rings. mn, st: how far the moons are seen in the water, and which stars. raid: whether a raid was known of a tick ago. day: the day it was then.
// cock, crows: when a cock is next to be heard, and how often still. foot: the last footfall, counted by the walk's own picture
const HTINY = { key: '', t: 0, b: [], f: [], r: [], mn: [0, 0], st: [], si: 0, raid: false, day: 0, cock: 0, crows: 0, steam: 0, foot: 0, spr: {} };
// each small bird: its back, its wing, its breast, its beak; and which of them are met in each kind of country
const HTINY_BIRD = {
  sparrow: ['#7a5636', '#4e3522', '#c9ab80', '#2c2637'], robin: ['#6a523a', '#4a3828', '#d9653c', '#2c2637'], blackbird: ['#2a2634', '#191622', '#3a3648', '#f0a83c'], starling: ['#34324a', '#201f30', '#5e5a78', '#c9a24a'],
  wagtail: ['#7c8294', '#2c2a38', '#f4f0e6', '#1d1820'], jackdaw: ['#2c2a38', '#1a1824', '#6e6c80', '#16141f'], crow: ['#1f1d28', '#131119', '#2e2b3a', '#0e0b14']
};
const HTINY_OF = { vale: ['sparrow', 'robin', 'blackbird'], wood: ['robin', 'blackbird', 'sparrow'], moor: ['starling', 'sparrow'], fen: ['wagtail', 'starling'], crag: ['jackdaw', 'sparrow'], ash: ['crow'], cold: ['robin'] };
// standing, at the ground, and on the wing: up, and down (facing right)
const HTINY_ART = [['..bb.', '..bbk', 'wwsb.', '.ss..'], ['.....', 'w....', '.wbb.', '.ssbk'], ['..w...', '..ww..', '.bbbbk', 'w.ss..'], ['......', '.bbbbk', 'wwws..', '..w...']];
const HTINY_WING = ['#f6f1df', '#ffd86a', '#a8d2ff', '#ffa860'];   // (the butterflies)
// a ring on the water r wide, seen aslant
function hTinyRing(r) {
  const S = HTINY.spr, id = 'ring' + r; if (S[id]) return S[id]; const h = max(1, round(r * .5)), [v, g] = mk(r * 2 + 1, h * 2 + 1); g.fillStyle = '#d5e6f7';
  for (let i = 0, n = r * 8; i < n; i++) g.fillRect(round(r + cos(i / n * TAU) * r), round(h + sin(i / n * TAU) * h), 1, 1); return S[id] = v;
}
function hTinySpr(who, f) { const id = who + f, P = HTINY_BIRD[who]; return HTINY.spr[id] || (HTINY.spr[id] = spr(HTINY_ART[f], { b: P[0], w: P[1], s: P[2], k: P[3] })); }

// ---------------- where, and who is about ----------------
// open ground a small bird would come down on: grass or a road, with nothing standing on it
function hTinyLand(x, y) { if (!hInCountry(x, y, 20)) return false; const k = hKindAt(x, y); return (k === HK.grass || k === HK.road) && hFree(x, y, 5, 0) === 0; }
// still water, clear of its banks, and not frozen
function hTinyStill(x, y) { if (!hInCountry(x, y, 24) || hColdAt(x, y) > .3) return false; for (const [dx, dy] of [[0, 0], [-14, 0], [14, 0], [0, -10], [0, 10]]) if (hKindAt(x + dx, y + dy) !== HK.water) return false; return true; }
// a day for being out in: light, and no rain, snow, storm or thick fog
const hTinyFair = () => G.dn > .4 && HWX.rain < .15 && !HWX.tor && !(HWX.amt > .3 && HWX.k !== 'clear' && HWX.k !== 'rain');
const hTinyRuns = u => u.st === 'roll' || hypot(u.x - u.px, u.y - u.py) > 1.6;   // (27-feel.js raises dust at the same pace)
// which way whoever is nearest a place stands from it, if anyone is within r of it. Someone running is minded from half
// as far again; the town's own people and their dogs, about their business, from half as near
function hTinyNear(x, y, r) {
  let best = 1, at = null; const see = (u, k) => { const dx = u.x - x, dy = u.y - y, R = r * k; if (abs(dx) >= R || abs(dy) >= R) return; const d = hypot(dx, dy) / R; if (d < best) { best = d; at = [dx, dy]; } };
  for (const u of HU.list) if (!u.dead && !u.gone && !u.fly && !u.hid) see(u, hTinyRuns(u) ? 1.5 : 1);
  for (const f of HS.folk) if (!f.out && !f.in) see(f, .5);
  for (const a of HANIM.list) if (a.k === 'dog') see(a, .5); if (HSIDE.dog) see(HSIDE.dog, .5);
  return at;
}

// ---------------- the birds ----------------
function hTinyWho(x, y) { return hGloom(x, y) > .5 ? 'crow' : fpick(hColdAt(x, y) > .5 ? HTINY_OF.cold : HTINY_OF[hRegAt(x, y).bio] || HTINY_OF.vale); }   // (where the land is dark, crows: 33-gloom.js)
// a bird on its way down to (x, y), from the air a little way off; or there already
function hTinyBird(x, y, who, down) {
  const a = frand(TAU), far = frand(90, 150), b = { who: who || hTinyWho(x, y), st: 'in', t: 0, x: x + cos(a) * far, y: y + sin(a) * far * .5, z: frand(34, 52), a: 1, face: cos(a) > 0 ? -1 : 1, vx: 0, vy: 0, vz: 0, ph: floor(frand(60)), hop: 0, hopT: 0, wait: 0, away: null, life: 0, again: 0, x0: x, y0: y };
  hTinyTo(b, x, y); if (down) { b.x = x; b.y = y; b.z = 0; hTinySit(b); } HTINY.b.push(b); return b;
}
function hTinyTo(b, x, y) { b.st = 'in'; b.t = 0; b.sx = b.x; b.sy = b.y; b.sz = b.z; b.tx = x; b.ty = y; b.a = 1; b.face = x < b.x ? -1 : 1; }
function hTinySit(b) { const L = BALANCE_CONFIG.tiny.stay; b.st = 'sit'; b.t = 0; b.z = 0; b.hop = frand(20, 90); b.hopT = 0; b.wait = 0; b.life = frand(L[0], L[1]); }
// up, and away from whoever is dx, dy off. Some come down again further on; the rest are gone
function hTinyUp(b, dx, dy, put) {
  const d = hypot(dx, dy) || 1, sp = frand(1.3, 1.9); b.st = 'up'; b.t = 0; b.x0 = b.x; b.y0 = b.y; b.again = put && Math.random() < BALANCE_CONFIG.tiny.again ? 1 : 0;
  b.vx = -dx / d * sp + frand(-.3, .3); b.vy = -dy / d * sp * .5 - frand(.1, .4); b.vz = frand(1, 1.4); b.face = b.vx < 0 ? -1 : 1;
}
// somewhere further on for one put up: on the way it is going, clear of everyone, in sight
function hTinyOn(b) {
  const B = BALANCE_CONFIG.tiny, a = atan2(b.vy, b.vx);
  for (let i = 0; i < 8; i++) { const q = a + frand(-.9, .9), far = frand(110, 190), x = b.x0 + cos(q) * far, y = b.y0 + sin(q) * far * .7; if (hTinyLand(x, y) && !hTinyNear(x, y, B.room * .7)) { hTinyTo(b, x, y); return true; } }
  return false;
}
function hTinyFly(b, u) {
  const B = BALANCE_CONFIG.tiny; b.t++;
  if (b.st === 'in') { const p = min(1, b.t / 70), e = 1 - (1 - p) * (1 - p); b.x = lerp(b.sx, b.tx, e); b.y = lerp(b.sy, b.ty, e); b.z = b.sz * (1 - e); if (p >= 1) hTinySit(b); return true; }
  if (b.st === 'over') {   // (a crow, crossing)
    if (b.t <= 0) return true; b.x += b.vx; b.y += b.vy + sin(b.t * .05 + b.ph) * .12; b.z += b.vz; b.vz *= .98;
    if (b.caw && b.t >= b.caw) { b.caw = 0; sfx('caw', 300); } return b.vx > 0 ? b.x < b.end : b.x > b.end;
  }
  if (b.st === 'up') {
    if (b.again && b.t === 26 && hTinyOn(b)) return true;
    b.x += b.vx; b.y += b.vy; b.z += b.vz; b.vz = max(.35, b.vz * .985); b.a = clamp((96 - b.t) / 30, 0, 1); return b.t < 96;
  }
  // down: a hop now and then, a peck between (hTinyGround), and an eye on everyone
  if (b.hopT) { const p = 1 - --b.hopT / 6; b.x = lerp(b.sx, b.tx, p); b.y = lerp(b.sy, b.ty, p); b.z = sin(p * PI) * 2; }
  else if (b.t >= b.hop) { const x = b.x + frand(-7, 7), y = b.y + frand(-3, 3); if (hTinyLand(x, y)) { b.sx = b.x; b.sy = b.y; b.tx = x; b.ty = y; b.hopT = 6; b.face = x < b.x ? -1 : 1; } b.hop = b.t + frand(30, 130); }
  if (b.wait && --b.wait <= 0) { hTinyUp(b, b.away[0], b.away[1], true); return true; }
  if (b.t % 4 || b.wait) return true;
  const q = hTinyNear(b.x, b.y, B.scare);
  if (q) {   // (the first to see goes, and the others by it a moment after)
    hTinyUp(b, q[0], q[1], true); if (hypot(b.x - u.x, b.y - u.y) < 180) sfx('flutter', 160);
    for (const o of HTINY.b) if (o.st === 'sit' && !o.wait && abs(o.x - b.x) < 50 && abs(o.y - b.y) < 50) { o.wait = 2 + floor(frand(9)); o.away = [q[0] + b.x - o.x, q[1] + b.y - o.y]; }
  } else if (b.t > b.life || !hTinyFair()) hTinyUp(b, frand(-1, 1), frand(.2, 1), false);
  return true;
}
// the horn: crows go up out of the trees on the side they are coming from (-1 west, 1 east), and over the town away from it
function hTinyCrows(n, side, L, T, vw, vh) {
  for (let i = 0; i < n; i++) {
    const v = frand(1.6, 2.2); HTINY.b.push({ who: 'crow', st: 'over', t: -floor(frand(30)), x: side < 0 ? L - frand(16, 80) : L + vw + frand(16, 80), y: T + vh * frand(.3, .85), z: frand(30, 60), a: 1, face: -side, vx: -side * v, vy: frand(-.25, .25), vz: .5, ph: frand(TAU), caw: i < 2 ? 14 + i * 34 : 0, end: side < 0 ? L + vw + 30 : L - 30 });
  }
}

// ---------------- the sky in still water ----------------
// By night, under a clear sky: the moon, where there is water still and wide enough to hold it, broken a little by the
// ripples; two of them in a land of TWIN MOONS, red on the night of a blood moon; and in a STARLIT one the stars too
// (90-flow.js). They are the sky's, not the water's: each keeps its place in the view, and slides over the lake as you walk
function hTinyWater(A, L, T, vw, vh) {
  const B = BALANCE_CONFIG.tiny, nk = hNightK() > .5 && !(HWX.amt > .25 && HWX.k !== 'clear'), to = (k, on) => k + clamp((on ? 1 : 0) - k, -.06, .06);
  for (let i = 0; i < 2; i++) { const m = B.moon[i], on = nk && (!i || wt('twomoons')); A.mn[i] = on || A.mn[i] > 0 ? to(A.mn[i], on && hTinyStill(round(L + vw * m[0]), round(T + vh * m[1]))) : 0; }
  const n = nk && wt('starlit') ? BALANCE_CONFIG.flow.trait.starlit.stars : 0; if (!n && !A.st.length) return; if (A.st.length !== n) A.st = Array(n).fill(0);
  for (let j = 0; j < 12; j++) { const i = A.si = (A.si + 1) % max(1, n), s = hTinyStar(i); if (n) A.st[i] = hTinyStill(round(L + vw * s[0]), round(T + vh * s[1])) ? 1 : 0; }   // (each looked at every seven ticks or so: less far than the bank is wide)
}
const hTinyStar = i => [hh(i, 7, 41), hh(i, 13, 43)];
const hTinyMoonAt = i => { const m = BALANCE_CONFIG.tiny.moon[i]; return [TOWN.vl + round(TOWN.vw * m[0]), TOWN.vt + round(TOWN.vh * m[1]), m[2]]; };   // (a whole number of pixels into the view, so that it lies still there as you walk)
// (and the light of a moon on the water about it: 14-view.js)
function hTinyLights(lights) { for (let i = 0; i < 2; i++) if (HTINY.mn[i] > .1) { const [x, y, r] = hTinyMoonAt(i); lights.push([x, y, r * 4 * HTINY.mn[i]]); } }
function hTinyWaterDraw(c) {
  const A = HTINY, L = TOWN.vl, T = TOWN.vt, vw = TOWN.vw, vh = TOWN.vh, red = HS.endg && HS.endg.moon;
  for (let i = 0; i < 2; i++) {
    const k = A.mn[i]; if (!(k > 0)) continue; const [x, y, r] = hTinyMoonAt(i), h = round(r * .86); c.fillStyle = red ? '#ff9a80' : '#f4f6ff';
    // (round above; toward its foot each row slides a little with the ripples; and under it a few broken strokes of its light)
    for (let j = -h; j <= h; j++) { const w = round(r * Math.sqrt(1 - (j / (h + .5)) ** 2)), low = clamp(j / h, 0, 1); c.globalAlpha = k * (1 - low * .25); c.fillRect(x - w + round(sin(A.t * .05 + j * 1.7 + i) * low * 1.6), y + j, w * 2 + 1, 1); }
    for (let j = 0; j < 3; j++) { const q = sin(A.t * .04 + j * 2.3 + i), w = round(r * (.62 - j * .17) * (.75 + q * .25)); if (w < 1) continue; c.globalAlpha = k * (.6 - j * .16); c.fillRect(x - w + round(q * 1.4), y + h + 2 + j * 2, w * 2 + 1, 1); }
    if (r > 5) { c.fillStyle = red ? '#d9705c' : '#c9d0e4'; c.globalAlpha = k * .8; c.fillRect(x - 3, y - 3, 3, 2); c.fillRect(x + 1, y - 1, 3, 2); c.fillRect(x - 2, y + 1, 2, 1); }
  }
  c.fillStyle = '#ffffff';
  for (let i = 0; i < A.st.length; i++) {
    if (!A.st[i]) continue; const s = hTinyStar(i), x = L + round(vw * s[0]), y = T + round(vh * s[1]), k = .7 + .3 * sin(A.t * (.03 + hh(i, 3, 5) * .05) + i); c.globalAlpha = k; c.fillRect(x, y, i % 3 ? 1 : 2, 1);
    if (i % 5 === 0) { c.globalAlpha = k * .5; c.fillRect(x - 1, y, 1, 1); c.fillRect(x + 2, y, 1, 1); c.fillRect(x, y - 1, 1, 1); c.fillRect(x, y + 1, 1, 1); }
  }
  c.globalAlpha = 1;
}

// ---------------- a tick of it ----------------
function hTinyTick() {
  const A = HTINY, B = BALANCE_CONFIG.tiny, S = HS, u = HU.cmd; if (!S || !u || !HC.k) return; const R = !!(S.raid && S.raid.seen);
  if (A.key !== HC.key) Object.assign(A, { key: HC.key, b: [], f: [], r: [], mn: [0, 0], st: [], si: 0, raid: R, day: S.day, cock: 0, crows: 0, steam: 0 });   // (come to a country: a raid already on, or a day already begun, is no news)
  A.t++; hTinyFeet(u); hTinyDawn(u);
  if (A.steam > 0 && --A.steam % 5 === 0) hFx('steam', hMid() + frand(-5, 5), HPLAN.fire - 12 + frand(-2, 2), { life: 34, ph: frand(TAU) });
  const horn = R && !A.raid; A.raid = R;
  if (fxPlain()) { if (A.b.length || A.f.length || A.r.length) { A.b = []; A.f = []; A.r = []; } A.mn = [0, 0]; A.st = []; return; }
  const vw = TOWN.vw || 480, vh = TOWN.vh || 270, L = TOWN.vw ? TOWN.vl : u.x - vw / 2, T = TOWN.vw ? TOWN.vt : u.y - vh / 2, fair = hTinyFair(), any = m => m.x > L - 220 && m.x < L + vw + 220 && m.y > T - 220 && m.y < T + vh + 220;
  hTinyWater(A, L, T, vw, vh);
  if (horn && hInTown(u.x - hMid(), u.y)) { const n = B.crows[0] + floor(frand(B.crows[1] - B.crows[0] + 1)), s = S.raid.side < 0 ? -1 : 1; if (S.raid.two) { hTinyCrows(ceil(n / 2), s, L, T, vw, vh); hTinyCrows(floor(n / 2), -s, L, T, vw, vh); } else hTinyCrows(n, s, L, T, vw, vh); }
  // a few more birds, where there is room and nobody about
  // (the lighter the land, the more of them: a hedge full of birds about the hearth, a crow or two out in the dark. 33-gloom.js)
  const down = A.b.filter(b => b.st !== 'over').length, light = 1 - HGLOOM.eye, most = round(B.birds * lerp(.3, 1, light));
  if (fair && A.t % round(B.every * lerp(1.7, .8, light)) === 0 && down < most) for (let i = 0; i < 6; i++) {
    const x = L + 24 + frand(vw - 48), y = T + 30 + frand(vh - 60); if (!hTinyLand(x, y) || hTinyNear(x, y, B.room)) continue;
    for (let n = min(most - down, B.flock[0] + floor(frand(B.flock[1] - B.flock[0] + 1))), who = hTinyWho(x, y); n > 0; n--) { const X = x + frand(-14, 14), Y = y + frand(-8, 8); if (hTinyLand(X, Y)) hTinyBird(X, Y, who); }
    break;
  }
  A.b = A.b.filter(b => hTinyFly(b, u) && (b.st === 'over' || any(b)));
  // a butterfly: over grass, in the warm, wandering; gone with the light
  if (fair && A.t % 45 === 7 && A.f.length < round(B.flies * light)) { const x = L + frand(vw), y = T + frand(vh); if (hTinyMeadow(x, y)) A.f.push({ x, y, vx: frand(-.2, .2), vy: frand(-.12, .12), t: 0, life: frand(600, 1200), c: floor(frand(HTINY_WING.length)), ph: frand(TAU) }); }
  A.f = A.f.filter(m => {
    m.t++; m.vx = clamp(m.vx + frand(-.04, .04), -.34, .34); m.vy = clamp(m.vy + frand(-.03, .03), -.22, .22); if (hTinyMeadow(m.x + m.vx * 20, m.y + m.vy * 20)) { m.x += m.vx; m.y += m.vy; } else { m.vx = -m.vx; m.vy = -m.vy; }
    if (!fair) m.life = min(m.life, m.t + 40); return m.t < m.life && any(m);
  });
  // rings on still water, many and small under rain; and the fish that makes one
  const wet = HWX.rain > .15; if (A.t % (wet ? 3 : 24) === 0 && A.r.length < (wet ? B.rain : B.rings)) for (let i = 0; i < 2; i++) { const x = round(L + frand(vw)), y = round(T + frand(vh)); if (hTinyStill(x, y)) { A.r.push({ x, y, t: 0, life: wet ? 26 : 84, big: wet ? 3 : 7, fish: !wet && Math.random() < B.fish ? 1 : 0 }); break; } }
  A.r = A.r.filter(m => { if (++m.t === 18 && m.fish && hypot(m.x - u.x, m.y - u.y) < 280) sfx('plip', 200); return m.t < m.life; });
}
const hTinyMeadow = (x, y) => { if (!hInCountry(x, y, 20) || hKindAt(x, y) !== HK.grass || hColdAt(x, y) > .1) return false; const b = hRegAt(x, y).bio; return b !== 'ash' && b !== 'fen'; };

// ---------------- its picture ----------------
// the rings, the birds that are down and the butterflies: on the ground, behind whatever stands nearer than they do
function hTinyGround(c) {
  const A = HTINY; if (A.st.length || A.mn[0] > 0 || A.mn[1] > 0) hTinyWaterDraw(c);
  if (!A.b.length && !A.f.length && !A.r.length) return;
  for (const m of A.r) {
    const x = m.x, y = m.y, t0 = m.fish ? 18 : 0;
    if (m.t < t0) { const p = m.t / t0, X = round(x + (p - .5) * 7), Y = round(y - sin(p * PI) * 6), up = p < .5; c.globalAlpha = 1; c.fillStyle = '#e4edf5'; c.fillRect(X, Y, 2, 1); c.fillRect(X + (up ? 1 : -1), Y + (up ? -1 : 1), 2, 1); c.fillStyle = '#7f95ab'; c.fillRect(X - 1, Y + (up ? 1 : -1), 1, 1); continue; }   // (the fish: a flick of silver)
    const p = (m.t - t0) / (m.life - t0), r = 1 + floor(p * m.big), s = hTinyRing(r); c.globalAlpha = (1 - p) * .6; c.drawImage(s, x - r, y - (s.height >> 1));
  }
  for (const b of A.b) {
    if (b.st !== 'sit') continue; const x = round(b.x), y = round(b.y); c.globalAlpha = .24; c.fillStyle = '#0e0b14'; c.fillRect(x - 2, y, 5, 1); c.globalAlpha = 1; hTinyDraw(c, b, !b.hopT && (b.t + b.ph) % 60 < 9 ? 1 : 0);
  }
  for (const m of A.f) {
    const x = round(m.x), y = round(m.y - 7 - sin(m.t * .09 + m.ph) * 3), open = (m.t >> 2) & 1; c.globalAlpha = clamp(min(m.t / 30, (m.life - m.t) / 30), 0, 1); c.fillStyle = HTINY_WING[m.c];
    if (open) { c.fillRect(x - 2, y - 1, 2, 2); c.fillRect(x + 1, y - 1, 2, 2); } else { c.fillRect(x - 1, y - 2, 1, 2); c.fillRect(x + 1, y - 2, 1, 2); } c.fillStyle = '#2c2637'; c.fillRect(x, y - 1, 1, 2);
  }
  c.globalAlpha = 1;
}
function hTinyDraw(c, b, f) { const s = hTinySpr(b.who, f), x = round(b.x), y = round(b.y - b.z); if (b.face < 0) { c.save(); c.translate(x, 0); c.scale(-1, 1); c.drawImage(s, -3, y - s.height + 1); c.restore(); } else c.drawImage(s, x - 2, y - s.height + 1); }
// the birds on the wing, and the crows (seen from above, as the flocks that cross the sky are: 67-nature.js hBirdSpr)
function hTinySky(c) {
  for (const b of HTINY.b) {
    if (b.st === 'sit' || b.t <= 0) continue; const x = round(b.x), y = round(b.y);
    c.globalAlpha = b.a * .18; c.fillStyle = '#0e0b14'; c.fillRect(x - 2, y, 5, 1); if (b.st === 'over') c.fillRect(x - 4, y - 1, 9, 1); c.globalAlpha = b.a;
    if (b.st === 'over') { const d = ((round(atan2(b.vy, b.vx) / TAU * 16) % 16) + 16) % 16, w = sin(b.t * .33 + b.ph), s = hBirdSpr(d, sin(b.t * .03 + b.ph) > .6 ? 0 : w > .4 ? 0 : w < -.4 ? 2 : 1, false, true); c.drawImage(s, x - 11, round(b.y - b.z) - 11); }
    else hTinyDraw(c, b, b.st === 'in' && b.z > 14 ? (b.t >> 3) % 3 ? 3 : 2 : (b.t >> 2) & 1 ? 3 : 2);
  }
  c.globalAlpha = 1;
}

// ---------------- a hen ----------------
// someone running at it: off it goes, the other way, with a squawk and a feather, a little past its yard if need be; it
// wanders back when it has its breath again (56-livestock.js hAnimTick)
function hTinyScatter(a, u) {
  const r = BALANCE_CONFIG.tiny.hens, at = q => !!q && !q.dead && !q.hid && abs(q.x - a.x) < r && abs(q.y - a.y) < r && hTinyRuns(q), f = at(u) ? null : hCoWardens().find(q => at(q.u)), w = f ? f.u : u; if (!f && !at(u)) return;   // (a friend's warden too)
  const dx = a.x - w.x, dy = a.y - w.y, d = hypot(dx, dy) || 1, b = a.box, go = frand(26, 40);
  a.tx = clamp(a.x + dx / d * go + frand(-8, 8), b[0] - 30, b[2] + 30); a.ty = clamp(a.y + dy / d * go * .5 + frand(-5, 5), b[1] - 1, b[3] + 14); a.run = 26; a.t = 0; a.wait = 70 + floor(frand(80));
  if (abs(a.x - u.x) < 240) { sfx('cluck', 110); if (!fxPlain() && Math.random() < .7) hFx('feather', a.x, a.y - 6, { life: 46, ph: frand(TAU), dr: frand(-.25, .25) }); }
}
HFXK.feather = (c, f, k, t) => { c.globalAlpha = k > .7 ? (1 - k) / .3 : 1; c.fillStyle = '#f4efe6'; const x = round(f.x + f.dr * t + sin(t * .16 + f.ph) * 3), y = round(min(f.y + 6, f.y - 5 + t * .3)); c.fillRect(x, y, 2, 1); c.globalAlpha = 1; };
HFXK.steam = (c, f, k, t) => { c.globalAlpha = (1 - k) * .42; c.fillStyle = '#ece8f2'; const s = 1 + round(k * 3), e = s > 2 ? 1 : 0, x = round(f.x + sin(t * .12 + f.ph) * 2) - (s >> 1), y = round(f.y - t * .55) - (s >> 1); c.fillRect(x + e, y, s - e * 2, s); if (e) { c.fillRect(x, y + 1, 1, s - 2); c.fillRect(x + s - 1, y + 1, 1, s - 2); } c.globalAlpha = 1; };
function hTinySteam() { HTINY.steam = 60; }

// ---------------- what is heard ----------------
// your own footfalls, each as the foot comes down in the picture (13-figures.js: two to every six steps of it)
function hTinyFeet(u) {
  const A = HTINY, n = floor((u.walk + 1) / 3); if (n === A.foot) return; A.foot = n;
  if (u.dead || u.hid || u.st === 'roll' || u.st === 'down' || HSWIM.in) return; sfx(hTinyFoot(u.x, u.y), 70);
}
function hTinyFoot(x, y) {
  const o = hTileOf(x, y), k = HC.k[o], dx = abs(x - hMid());
  if (k === HK.bridge) return hBridgePosts().tb.some(b => x > b[0] && x < b[2] && y > b[1] && y < b[3]) ? 'footwood' : 'footstone';
  if (k === HK.marsh) return 'footmud'; if (hColdAt(x, y) > .5) return 'footsnow'; if (k === HK.rock || hPaved(o) || hTinyCobbled(dx, x, y)) return 'footstone';
  if (k === HK.road || hWearLv(o) > 1 || (HC.tk && HC.tk[o] === 2) || (hInTown(dx, y) && y > HPLAN.r0 && y < HPLAN.r1)) return 'footearth';
  return k === HK.wood ? 'footleaf' : 'footgrass';
}
// the street and the square, where they have been laid (25-village.js hVilPaint)
function hTinyCobbled(dx, x, y) { const f = HS.fire, E = hTech('cobbles') || f >= 7 ? hTownHalf() + 24 : f >= 6 ? 470 : f >= 5 ? 330 : f >= 4 ? 196 : 0; return dx < E && y > HPLAN.r0 && y < HPLAN.r1; }
// dawn, where hens are kept: a cock, and now and then another after it
function hTinyDawn(u) {
  const A = HTINY, S = HS; if (S.day !== A.day) { if (S.day === A.day + 1 && hDayPhase() < .05) { A.cock = A.t + 40 + floor(frand(120)); A.crows = Math.random() < .5 ? 2 : 1; } A.day = S.day; }
  if (!A.crows || A.t < A.cock) return; A.crows--; A.cock = A.t + 190 + floor(frand(120));
  if (!hRaidOn() && HANIM.list.some(a => a.k === 'hen' && hypot(a.x - u.x, a.y - u.y) < BALANCE_CONFIG.tiny.cock)) sfx('cock', 0);
}
{
  const by = k => 1 + (Math.random() - .5) * k;   // (no two footfalls quite alike)
  Object.assign(SFX, {
    footgrass() { const k = by(.3); noise(.06, .026, 1500 * k, 800, .8); noise(.04, .015, 420 * k, 260, .9, 'lowpass'); },
    footearth() { const k = by(.3); noise(.045, .04, 420 * k, 200, .9, 'lowpass'); noise(.03, .013, 1900 * k, 1000, 1); },
    footleaf() { for (let i = 0; i < 3; i++) noise(.022, .03, 3600 * by(.4), 2400, 1.3, 'bandpass', i * .02 + Math.random() * .008); noise(.04, .012, 420, 260, .9, 'lowpass'); },   // (dry leaves)
    footsnow() { const k = by(.2); noise(.09, .032, 2300 * k, 1300, 1.8); noise(.06, .02, 700 * k, 380, 1.2, 'bandpass', .012); },
    footmud() { const k = by(.3); noise(.1, .056, 340 * k, 700, 3); noise(.05, .024, 1100 * k, 420, 1.4, 'bandpass', .05); },
    footwood() { const k = by(.2); noise(.05, .16, 330 * k, 230, 4); noise(.02, .022, 1500 * k, 900, 1.4); },   // (planks, hollow under)
    footstone() { const k = by(.2); noise(.018, .026, 2500 * k, 1700, 1.5); noise(.035, .03, 760 * k, 420, 1.4); },
    flutter() { for (let i = 0; i < 6; i++) noise(.045, .045 - i * .005, 1500 * by(.3), 850, .8, 'bandpass', i * .052); },   // (small wings, going away)
    plip() { noise(.05, .09, 700, 1250, 7); noise(.09, .02, 1700, 900, 1, 'bandpass', .03); },   // (a fish going back in)
    guard() { noise(.07, .06, 1200, 560, .9); noise(.05, .05, 420, 220, 1, 'lowpass', .03); },   // (leather, and a haft shifted in the hand)
    boil() { for (let i = 0; i < 8; i++) noise(.05, .1, 260 + Math.random() * 240, 620, 6, 'bandpass', i * .1 + Math.random() * .05); noise(.9, .012, 3600, 5200, .8, 'bandpass', .1, .35); }   // (a small pot, and its steam)
  });
  const cry = (dur, f, p, at, o) => hCry(Object.assign({ dur, f, p, at, jit: .035, jr: 22, air: 2.5, open: [.9, 1.05], rough: .45, rate: 85, a: .14, r: .4 }, o));
  SFX.cluck = () => { const f = 400 + Math.random() * 90; for (let i = 0; i < 3; i++) cry(.085, f * (1 + i * .05), [[0, .85], [.3, 1.15], [1, .8]], i * .12, { fm: [[900, 3, 1], [1900, 4, .6], [3300, 5, .3]], vol: .03, r: .55 }); };
  SFX.caw = () => { const f = 310 + Math.random() * 40; for (let i = 0; i < 2; i++) cry(.32, f * (1 - i * .06), [[0, .9], [.25, 1.08], [1, .82]], i * .46, { fm: [[1100, 3, 1], [1750, 4, .7], [3000, 5, .3]], air: 5, rough: .75, vol: .03 }); };
  SFX.cawfar = () => cry(.36, 290 + Math.random() * 40, [[0, .92], [.25, 1.06], [1, .8]], 0, { fm: [[900, 3, 1], [1500, 4, .4]], air: 5, rough: .7, vol: .016 });   // (one, a long way off: 67-nature.js, by day where the land is dark)
  SFX.owl = () => { const f = 370 + Math.random() * 30, o = { fm: [[400, 6, 1], [800, 7, .14]], air: 1.4, rough: .08, rate: 12, jit: .012, jr: 7, open: [.96, 1], vol: .034, a: .28, r: .5 }; cry(.5, f, [[0, .96], [.35, 1.03], [1, .94]], 0, o); cry(.13, f, [[0, .97], [1, 1]], 1.15, o); cry(.72, f, [[0, 1], [.3, 1.03], [1, .9]], 1.4, o); };   // (one long, one short, one long that dies away)
  SFX.creak = () => { noise(.55, .05, 210, 300, 15, 'bandpass', 0, .3); noise(.4, .03, 520, 610, 17, 'bandpass', .12, .22); };   // (a tree leaning on another in the wind)
  SFX.cock = () => {   // (three short, one long that falls away at its end)
    const f = 500 + Math.random() * 60, o = { fm: [[1050, 3, 1], [2100, 4, .7], [3400, 5, .35]], vol: .034 };
    cry(.13, f * 1.1, [[0, .9], [.4, 1.05], [1, .95]], 0, o); cry(.1, f * 1.25, [[0, .95], [1, 1.05]], .17, o); cry(.2, f * 1.5, [[0, .92], [.4, 1.04], [1, 1]], .3, o); cry(.75, f * 1.45, [[0, .95], [.15, 1.08], [.6, 1.04], [1, .72]], .54, o);
  };
}
