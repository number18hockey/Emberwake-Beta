// ============================================================
//  THE HEARTH: the small life that minds you, and the small sounds.
//  Nothing here does anything, but for one thing. It is there to be come upon: small birds that come down on open ground
//  by day, peck about, and go up when someone walks at them; crows that go up on the side a raid is coming from, as the
//  horn sounds; a butterfly or two over the grass on a fair day; rings on still water; fish under it, seen as shadows,
//  that leap now and then (the one thing: a fish that comes down on a swimmer costs them a little); the wind's strokes
//  across the water; on some nights, silver on it; hens that scatter from someone running. And the sounds of small
//  things: your own footfalls, by what is underfoot; a cock at dawn where hens are kept; your guard going up; a salve
//  on the boil.
//  None of it is saved and none of it told: a friend's game has its own. It is drawn from Math.random, never from the
//  world's own dice. EFFECTS: PLAIN and FPS MODE leave out what is seen of it, with the rest of the air.
//    hTinyTick      a tick of it (67-nature.js, at the end of its own)
//    hTinyGround    what of it is on the ground and the water (14-view.js, before all that stands)
//    hTinySky       what of it is on the wing, and the silver on the water (67-nature.js hNatSkyDraw: over the night,
//                   under the weather)
//    hTinyScatter   a hen with someone running at it (56-livestock.js)      hTinySteam   a pot on the boil (8-panels.js)
//  Its numbers: BALANCE_CONFIG.tiny
// ============================================================
// b, f, r: the birds, the butterflies, the rings. fi: the fish. wv: the wind's strokes on the water. sh, gl, shK: the
// patches of silver on it, their glints, and how silver tonight is. st: which stars are seen in the water. raid: whether
// a raid was known of a tick ago. day: the day it was then.
// cock, crows: when a cock is next to be heard, and how often still. foot: the last footfall, counted by the walk's own picture
const HTINY = { key: '', t: 0, b: [], f: [], r: [], fi: [], wv: [], sh: [], gl: [], shK: 0, st: [], si: 0, raid: false, day: 0, cock: 0, crows: 0, steam: 0, foot: 0, spr: {} };
// each small bird: its back, its wing, its breast, its beak; and which of them are met in each kind of country
const HTINY_BIRD = {
  sparrow: ['#7a5636', '#4e3522', '#c9ab80', '#2c2637'], robin: ['#6a523a', '#4a3828', '#d9653c', '#2c2637'], blackbird: ['#2a2634', '#191622', '#3a3648', '#f0a83c'], starling: ['#34324a', '#201f30', '#5e5a78', '#c9a24a'],
  wagtail: ['#7c8294', '#2c2a38', '#f4f0e6', '#1d1820'], jackdaw: ['#2c2a38', '#1a1824', '#6e6c80', '#16141f'], crow: ['#1f1d28', '#131119', '#2e2b3a', '#0e0b14']
};
const HTINY_OF = { vale: ['sparrow', 'robin', 'blackbird'], wood: ['robin', 'blackbird', 'sparrow'], moor: ['starling', 'sparrow'], fen: ['wagtail', 'starling'], crag: ['jackdaw', 'sparrow'], ash: ['sparrow', 'starling'], cold: ['robin'] };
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
function hTinyStill(x, y) { if (!hInCountry(x, y, 24) || hColdAt(x, y) > .3) return false; for (const [dx, dy] of [[0, 0], [-14, 0], [14, 0], [0, -10], [0, 10]]) if (hKindAt(x + dx, y + dy) !== HK.water || hDepthAt(x + dx, y + dy) <= 0) return false; return true; }   // (water by its depth too: a tile that counts as water has dry ground on it along the shore, 10-country.js hDepthAt)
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
function hTinyWho(x, y) { return fpick(hColdAt(x, y) > .5 ? HTINY_OF.cold : HTINY_OF[hRegAt(x, y).bio] || HTINY_OF.vale); }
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
// (whether one on the wing is still in the picture)
const hTinySeen = b => { const x = b.x, y = b.y - b.z; return x > TOWN.vl - 24 && x < TOWN.vl + TOWN.vw + 24 && y > TOWN.vt - 24 && y < TOWN.vt + TOWN.vh + 24; };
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
    // (it flies on until it is out of sight, and the faster the longer it is followed: it was there one moment and gone the next)
    b.x += b.vx; b.y += b.vy; b.z += b.vz; b.vz = max(.35, b.vz * .985); if (b.t > 96 && hypot(b.vx, b.vy) < 4) { b.vx *= 1.012; b.vy *= 1.012; }
    return b.t < 1500 && (b.t < 40 || hTinySeen(b));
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

// ---------------- the stars in still water ----------------
// In a STARLIT land (90-flow.js), by night, under a clear sky: the stars, where there is water still and wide enough to
// hold them. They are the sky's, not the water's: each keeps its place in the view, and slides over the lake as you
// walk. (The moon lay in the water too, a white disc that slid about the lake as you walked. It is gone: what the night
// does to water is further down, the silver on it)
function hTinyWater(A, L, T, vw, vh) {
  const nk = hNightK() > .5 && !(HWX.amt > .25 && HWX.k !== 'clear'), n = nk && wt('starlit') ? BALANCE_CONFIG.flow.trait.starlit.stars : 0; if (!n && !A.st.length) return; if (A.st.length !== n) A.st = Array(n).fill(0);
  for (let j = 0; j < 12; j++) { const i = A.si = (A.si + 1) % max(1, n), s = hTinyStar(i); if (n) A.st[i] = hTinyStill(round(L + vw * s[0]), round(T + vh * s[1])) ? 1 : 0; }   // (each looked at every seven ticks or so: less far than the bank is wide)
}
const hTinyStar = i => [hh(i, 7, 41), hh(i, 13, 43)];
function hTinyWaterDraw(c) {
  const A = HTINY, L = TOWN.vl, T = TOWN.vt, vw = TOWN.vw, vh = TOWN.vh;
  c.fillStyle = '#ffffff';
  for (let i = 0; i < A.st.length; i++) {
    if (!A.st[i]) continue; const s = hTinyStar(i), x = L + round(vw * s[0]), y = T + round(vh * s[1]), k = .7 + .3 * sin(A.t * (.03 + hh(i, 3, 5) * .05) + i); c.globalAlpha = k; c.fillRect(x, y, i % 3 ? 1 : 2, 1);
    if (i % 5 === 0) { c.globalAlpha = k * .5; c.fillRect(x - 1, y, 1, 1); c.fillRect(x + 2, y, 1, 1); c.fillRect(x, y - 1, 1, 1); c.fillRect(x, y + 1, 1, 1); }
  }
  c.globalAlpha = 1;
}

// ---------------- the fish ----------------
// how deep the water is at a point, for what lives on it: nothing off the country's edge, and nothing where it is frozen
const hTinyDeep = (x, y) => hInCountry(x, y, 24) && hColdAt(x, y) <= .3 ? hDepthAt(x, y) : 0;
// Shadows under the water, each going its own way: small ones wherever it is deep enough for them, bigger ones only out
// where it is deepest. Now and then one leaps: out, over, and in again with a splash as big as it is, more often out in
// the deep. None of them minds anyone: where one comes down is where its own way took it, and if that is a swimmer's
// head it costs them a little, and the fish bounces off. (m.sz: 0 the small ones, to 2. m.d: how deep it is where it is.
// m.bad: how long it has found no way on. m.j: a leap)
function hFishTick(A, F, u, L, T, vw, vh) {
  if (A.t % F.every === 0 && A.fi.length < F.most) for (let i = 0; i < 5; i++) {
    const x = round(L - 40 + frand(vw + 80)), y = round(T - 40 + frand(vh + 80)), d = hTinyDeep(x, y); if (d < F.kinds[0].deep) continue;
    let sz = 0; while (sz < 2 && d >= F.kinds[sz + 1].deep && Math.random() < .55) sz++;
    A.fi.push({ x, y, a: frand(TAU), va: 0, sz, t: floor(frand(200)), age: 0, ph: frand(TAU), bad: 0, d, j: null }); break;
  }
  A.fi = A.fi.filter(m => hFishSwim(m, F, u) && m.x > L - 140 && m.x < L + vw + 140 && m.y > T - 140 && m.y < T + vh + 140);
}
function hFishSwim(m, F, u) {
  const K = F.kinds[m.sz]; m.t++; m.age++; if (m.j) return hFishLeap(m, K, u);
  // its own way, turning a little all the time; and round again where the water ahead is too shallow for it
  m.va = clamp(m.va + frand(-.012, .012), -.05, .05); m.a += m.va;
  if (m.t % 3 === 0) {
    m.d = hTinyDeep(m.x, m.y); if (m.d <= 0) return false;
    if (hTinyDeep(m.x + cos(m.a) * 14, m.y + sin(m.a) * 10) < K.deep) { if (!m.tu) m.tu = m.va < 0 ? -1 : 1; m.a += m.tu * .5; m.va = 0; if (++m.bad > 60) return false; } else { m.tu = 0; m.bad = max(0, m.bad - 2); }   // (round the one way until the way ahead is clear: turning now left, now right took it straight up the shore)
  }
  const sp = K.sp * (.7 + .3 * sin(m.t * .05 + m.ph)) * (m.tu ? .35 : 1); m.x += cos(m.a) * sp; m.y += sin(m.a) * sp * .7;   // (hardly moving while it turns)
  // a leap: more often out in the deep than near the shore
  if (m.t % 10 === 0 && m.age > 60 && Math.random() < F.leap * 10 * (m.d >= F.deep[0] ? F.deep[1] : m.d < F.shy[0] ? F.shy[1] : 1)) hFishUp(m, K);
  return true;
}
function hFishUp(m, K) {
  const far = K.far * frand(.8, 1.2), ca = cos(m.a), sa = sin(m.a) * .7, x1 = m.x + ca * far, y1 = m.y + sa * far; if (hTinyDeep(x1, y1) < K.deep || hTinyDeep(x1 + ca * 10, y1 + sa * 10) < K.deep || (HMTN.k === HC.k && (hMtnHides(m.x, m.y) || hMtnHides(x1, y1)))) return;   // (it comes down in water deep enough for it, with room to swim on)
  hFishFly(m, x1, y1, round(18 + K.up * 1.2), K.up * frand(.85, 1.15), 0); hFishSplash(m.x, m.y, m.sz, .5);
}
// (through the air from where it is to (x1, y1), in T ticks, h high at the top of it. b: it has bounced off someone already.
// What is seen of it is an effect, HFXK.fish: over whoever is in the water, and under the night)
function hFishFly(m, x1, y1, T, h, b) { const len = BALANCE_CONFIG.tiny.fish.kinds[m.sz].len; m.j = { t: 0, T, x0: m.x, y0: m.y, x1, y1, h, b }; hFx('fish', m.x, m.y, { life: T + ceil(len * T / (hypot(x1 - m.x, y1 - m.y) + 2 * h + 1)), T, x1, y1, h, sz: m.sz, len }); }   // (its life: the leap, and its tail going in after its head)
function hFishLeap(m, K, u) {
  const J = m.j, p = min(1, ++J.t / J.T); m.x = lerp(J.x0, J.x1, p); m.y = lerp(J.y0, J.y1, p); if (p < 1) return true;
  m.j = null;
  // down on a swimmer: a knock, and off it bounces, the once, into the water beside them
  if (!J.b && u && !u.dead && u.st !== 'down' && HSWIM.k > .3 && hypot(m.x - u.x, m.y - u.y) < 5 + m.sz * 1.5) {
    const a = atan2(m.y - u.y, m.x - u.x) + frand(-.6, .6), far = 9 + m.sz * 2, bx = m.x + cos(a) * far, by = m.y + sin(a) * far * .7, wet = hTinyDeep(bx, by) >= K.deep * .6;
    hFishHit(u, K); m.a = a; hFishFly(m, wet ? bx : m.x, wet ? by : m.y, 14, 5 + m.sz, 1); return true;
  }
  hFishSplash(m.x, m.y, m.sz, 1); return true;
}
// (what it costs: a little, more from a bigger fish, and never the last of a life)
function hFishHit(u, K) { sfx('fishbump', 0); const n = min(K.dmg, u.hp - 1); if (n > 0 && hWxHarm(u)) hWound(u, n, null, 'fish'); }
// a fish through the water's skin: drops thrown up, a ring, and the sound of it if it is not far off, all of them as big
// as the fish (k: how much of it: going out, less than coming down)
function hFishSplash(x, y, sz, k) {
  const u = HU.cmd, n = round((3 + sz * 3) * k);
  for (let i = 0; i < n; i++) hFx('chip', x + frand(-1.5 - sz, 1.5 + sz), y, { life: 15 + sz * 4 + floor(frand(6)), vx: frand(-.5, .5) * (1 + sz * .4), vy: -frand(.8, 1.4) * (1 + sz * .25), fl: y + 1, col: '#e4f1f8', c2: '#a9d2de', sz: sz > 1 && i % 2 ? 2 : 1 });
  HTINY.r.push({ x: round(x), y: round(y), t: 0, life: 44 + sz * 16, big: round((4 + sz * 4) * (.6 + .4 * k)), fish: 1 });
  if (u && hypot(x - u.x, y - u.y) < BALANCE_CONFIG.tiny.fish.near) sfx(k < 1 ? 'plip' : 'splash' + sz, 90);
}
// under the water: its shadow, long and narrow, the tail going from side to side; fainter while it finds no way on
function hFishDraw(c) {
  const F = BALANCE_CONFIG.tiny.fish; c.fillStyle = '#060e1c';
  for (const m of HTINY.fi) {
    if (m.j) continue; const len = F.kinds[m.sz].len, ca = cos(m.a), sa = sin(m.a) * .7; c.globalAlpha = (.44 + m.sz * .06) * min(1, m.age / 50) * (1 - min(1, m.bad / 60)); c.beginPath();
    for (let i = 0; i < len; i++) { const p = i / (len - 1), wig = sin(m.t * .32 + m.ph - i * .8) * p * 1.1, th = m.sz && p > .12 && p < .62 ? 1 + m.sz : 1; c.rect(round(m.x - ca * i - sa * wig) - (th >> 1), round(m.y - sa * i + ca * wig * .7) - (th >> 1), th, max(1, th - 1)); }
    c.fill();   // (as one shape: where its parts lie over one another it is no darker)
  }
  c.globalAlpha = 1;
}
// out of the water: the fish itself, silver, along the arc it flies, head first and its tail after it, each part of it
// a pixel behind the last along that arc (so it is as long in the air as under the water); what is still under, or
// under again, is not seen
HFXK.fish = (c, f, k, t) => {
  const n = f.len, dx = f.x1 - f.x, dy = f.y1 - f.y; let q = t / f.T, x = f.x + dx * q, y = f.y + dy * q - sin(q * PI) * f.h;
  for (let i = 0; i < n && q > 0; i++) {
    if (q < 1) { const th = f.sz && i > 0 && i < n * .62 ? 1 + f.sz : 1, X = round(x) - (th >> 1), Y = round(y) - (th >> 1); c.fillStyle = i === n - 1 ? '#9fb3c6' : '#e9f0f6'; c.fillRect(X, Y, th, th); if (th > 1) { c.fillStyle = '#7f95ab'; c.fillRect(X, Y + th - 1, th, 1); } }
    for (let d = 0; d < 1 && q > 0;) { q -= .012; const nx = f.x + dx * q, ny = f.y + dy * q - sin(q * PI) * f.h; d += hypot(nx - x, ny - y); x = nx; y = ny; }   // (back along its way by a pixel)
  }
};
Object.assign(SFX, {
  splash0() { noise(.1, .03, 2600, 1400, 1); noise(.08, .016, 1200, 700, .8, 'lowpass', .03); },   // (a small fish back in the water)
  splash1() { noise(.16, .045, 1900, 800, .8); noise(.14, .03, 800, 400, .7, 'lowpass', .03); },
  splash2() { noise(.24, .065, 1400, 500, .7); noise(.22, .05, 600, 220, .7, 'lowpass', .04); noise(.1, .02, 3000, 1800, 1, 'bandpass', .14); },   // (a big one: heard across the lake)
  fishbump() { noise(.07, .05, 500, 200, .8, 'lowpass'); noise(.05, .03, 1800, 900, 1); }   // (a fish come down on a swimmer's head)
});

// ---------------- silver on the water ----------------
// On some days, by the day's own number, under a clear enough sky, the water is brighter: broad patches of it lie silver,
// the water under each a little lighter, with a scatter of glints that come and go; more of it after dark than by daylight.
// Other days, and the nights after them, have none of it
function hTinyShine() {
  const S = HS, Q = BALANCE_CONFIG.tiny.shine; if (!S || (HWX.amt > .25 && HWX.k !== 'clear')) return 0;
  const d = S.day | 0; return hh(d, 7, SEED ^ 21331) < Q.days ? (Q.least + (1 - Q.least) * hh(d, 9, SEED ^ 733)) * (Q.light + (1 - Q.light) * hNightK()) : 0;
}
function hShineTick(A, Q, L, T, vw, vh) {
  A.shK = clamp(A.shK + clamp(hTinyShine() - A.shK, -.008, .008), 0, 1); if (A.shK <= 0) { if (A.sh.length || A.gl.length) { A.sh = []; A.gl = []; } return; }
  if (A.t % 12 === 0 && A.sh.length < round(Q.patches * A.shK)) hShinePatch(A, Q, round(L + frand(vw)), round(T + frand(vh)));
  if (A.gl.length < Q.glints && Math.random() < Q.all * A.shK) { const x = round(L + frand(vw)), y = round(T + frand(vh)); if (hTinyDeep(x, y) > 1.5 && hShineOpen(x, y)) A.gl.push({ x, y, t: 0, life: 26 + floor(frand(46)), w: 1 + floor(frand(2)), k: A.shK * .7 }); }   // (and a thin scatter of it on all the water in sight)
  A.sh = A.sh.filter(p => ++p.t < p.life && p.x > L - 200 && p.x < L + vw + 200 && p.y > T - 200 && p.y < T + vh + 200);
  for (const p of A.sh) {
    p.k = clamp(min(p.t, p.life - p.t) / 150, 0, 1) * A.shK;
    if (A.gl.length < Q.glints && Math.random() < p.k * p.r * p.r * Q.rate) { const a = frand(TAU), d = Math.sqrt(Math.random()) * p.r, x = round(p.x + cos(a) * d), y = round(p.y + sin(a) * d * .62); if (hShineOpen(x, y)) A.gl.push({ x, y, t: 0, life: 26 + floor(frand(46)), w: 1 + floor(frand(3)), k: p.k }); }
  }
  A.gl = A.gl.filter(m => ++m.t < m.life);
}
// (a glint lies on open water: none on an island or a bank, and none where the trees of the near bank stand over it)
const hShineOpen = (x, y) => hTinyDeep(x, y) > 1 && hKindAt(x, y + 14) !== HK.wood && hKindAt(x, y + 30) !== HK.wood && !(HMTN.k === HC.k && hMtnHides(x, y));
// a patch of it about (x, y), as wide as the water there has room for: its rim lies on water, and so does all of its picture
function hShinePatch(A, Q, x, y) {
  if (hTinyDeep(x, y) < Q.deep || A.sh.some(p => hypot(p.x - x, p.y - y) < p.r + Q.r[0])) return;
  const fits = r => { for (let i = 0; i < 8; i++) if (hTinyDeep(x + cos(i / 8 * TAU) * r, y + sin(i / 8 * TAU) * r * .62) < 1) return false; return true; };
  let r = frand(Q.r[0], Q.r[1]); while (r >= Q.r[0] * .6 && !fits(r)) r *= .8; if (r < Q.r[0] * .6) return;
  const p = { x, y, r: round(r), t: 0, life: frand(Q.life[0], Q.life[1]), k: 0 }; hShinePic(p); A.sh.push(p);
}
// its picture, made the once: the glow, with all that is not water cut out of it (an island, a spit of the bank: a pixel
// is water here exactly where the painter has it so, 10-country.js hDepthAt), and whatever of the country stands in front
// of that water (the trees and the stones of its near bank). (p.x0, p.y0: where its corner lies)
function hShinePic(p) {
  const r = p.r, w = 2 * r, h = 2 * round(r * .62), x0 = p.x - r, y0 = p.y - (h >> 1), [cv, g] = mk(w, h);
  g.save(); g.translate(r, h / 2); g.scale(1, .62); const gr = g.createRadialGradient(0, 0, r * .1, 0, 0, r);
  gr.addColorStop(0, 'rgba(196,212,240,.28)'); gr.addColorStop(.6, 'rgba(196,212,240,.15)'); gr.addColorStop(1, 'rgba(196,212,240,0)'); g.fillStyle = gr; g.fillRect(-r, -r / .62, r * 2, r * 2 / .62); g.restore();
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
  for (let j = 0; j < h; j++) {   // (row by row, and only as far as the glow reaches)
    const q = (j + .5 - h / 2) / (r * .62), hw = q * q < 1 ? ceil(r * Math.sqrt(1 - q * q)) : 0, a = max(0, r - hw), b = min(w, r + hw);
    for (let i = a, run = -1; i <= b; i++) { const dry = i < b && hDepthAt(x0 + i, y0 + j) <= 0; if (dry) { if (run < 0) run = i; } else if (run >= 0) { g.fillRect(run, j, i - run, 1); run = -1; } }
  }
  const list = []; hThingsList(list, [], x0 - 60, x0 + w + 60, y0, y0 + h + 110); for (const e of list) if (e[1] === 0) { const t = e[2], s = hearthSprite(t[2], t[3], t[4]); g.drawImage(s.cv, t[1] - s.ax - x0, t[0] - s.h - y0); }
  { const C = HC; if (HMTN.k === C.k) for (let i = max(0, (x0 - C.x0) >> 4); i <= min(C.tw - 1, (x0 + w - C.x0) >> 4); i++) for (const r of HMTN.col[i]) if (r.cv) g.drawImage(r.cv, C.x0 + i * 16 - x0, C.y0 + r.top - y0); }   // (and the mountains: 66-mountains.js)
  g.globalCompositeOperation = 'source-over'; p.cv = cv; p.x0 = x0; p.y0 = y0;
}
// (over the night, so that it is as bright as it is: hTinySky. The water under each patch a little lighter, and its glints)
function hShineDraw(c) {
  const A = HTINY;
  for (const p of A.sh) { if (p.k < .02 || !p.cv) continue; c.globalAlpha = min(1, p.k); c.drawImage(p.cv, p.x0, p.y0); }
  c.fillStyle = '#eef3ff';
  for (const m of A.gl) { const e = clamp(min(m.t, m.life - m.t) / 8, 0, 1) * m.k; c.globalAlpha = e * (.6 + .4 * sin(m.t * .55 + m.x)); c.fillRect(m.x - (m.w >> 1), m.y, m.w, 1); if (m.w > 2 && m.t % 12 < 6) { c.globalAlpha = e * .5; c.fillRect(m.x, m.y - 1, 1, 3); } }
  c.globalAlpha = 1;
}

// ---------------- the wind on the water ----------------
// short pale strokes that run before the wind across any water in sight: a few in a light air, and more of them, longer
// and faster, the harder it blows (65-weather.js hWindAng, hWindAmt)
function hRippleTick(A, R, L, T, vw, vh) {
  const w = hWindAmt(), a = hWindAng(), n = round(R[0] + (R[1] - R[0]) * w), v = .05 + w * .55, vx = cos(a) * v, vy = sin(a) * v * .6;
  for (let i = 0, most = 3 + round(w * 9); i < most && A.wv.length < n; i++) { const x = L + frand(vw), y = T + frand(vh); if (hTinyDeep(x, y) > 1.5) A.wv.push({ x, y, t: 0, life: 50 + floor(frand(70)), w: 2 + floor(frand(2 + w * 4)), k: frand(.7, 1.3) }); }
  A.wv = A.wv.filter(m => { m.x += vx * m.k; m.y += vy * m.k; return ++m.t < m.life && (m.t % 6 !== 0 || hTinyDeep(m.x, m.y) > .8); });
}
function hRippleDraw(c) {
  const nk = hNightK(); c.fillStyle = '#cfe6f0';
  for (const m of HTINY.wv) { c.globalAlpha = clamp(min(m.t, m.life - m.t) / 14, 0, 1) * (.34 - nk * .16); c.fillRect(round(m.x) - (m.w >> 1), round(m.y), m.w, 1); }
  c.globalAlpha = 1;
}

// ---------------- a tick of it ----------------
function hTinyTick() {
  const A = HTINY, B = BALANCE_CONFIG.tiny, S = HS, u = HU.cmd; if (!S || !u || !HC.k) return; const R = !!(S.raid && S.raid.seen);
  if (A.key !== HC.key) Object.assign(A, { key: HC.key, b: [], f: [], r: [], fi: [], wv: [], sh: [], gl: [], shK: 0, st: [], si: 0, raid: R, day: S.day, cock: 0, crows: 0, steam: 0 });   // (come to a country: a raid already on, or a day already begun, is no news)
  A.t++; hTinyFeet(u); hTinyDawn(u);
  if (A.steam > 0 && --A.steam % 5 === 0) hFx('steam', hMid() + frand(-5, 5), HPLAN.fire - 12 + frand(-2, 2), { life: 34, ph: frand(TAU) });
  const horn = R && !A.raid; A.raid = R;
  if (fxPlain()) { if (A.b.length || A.f.length || A.r.length || A.fi.length || A.wv.length || A.sh.length || A.gl.length) { A.b = []; A.f = []; A.r = []; A.fi = []; A.wv = []; A.sh = []; A.gl = []; } A.shK = 0; A.st = []; return; }
  const vw = TOWN.vw || 480, vh = TOWN.vh || 270, L = TOWN.vw ? TOWN.vl : u.x - vw / 2, T = TOWN.vw ? TOWN.vt : u.y - vh / 2, fair = hTinyFair(), any = m => m.x > L - 220 && m.x < L + vw + 220 && m.y > T - 220 && m.y < T + vh + 220;
  hTinyWater(A, L, T, vw, vh);
  if (horn && hOnTown(u.x, u.y)) { const n = B.crows[0] + floor(frand(B.crows[1] - B.crows[0] + 1)), s = S.raid.side < 0 ? -1 : 1; if (S.raid.two) { hTinyCrows(ceil(n / 2), s, L, T, vw, vh); hTinyCrows(floor(n / 2), -s, L, T, vw, vh); } else hTinyCrows(n, s, L, T, vw, vh); }
  // a few more birds, where there is room and nobody about, as many far out as at home
  const down = A.b.filter(b => b.st !== 'over').length;
  if (fair && A.t % B.every === 0 && down < B.birds) for (let i = 0; i < 6; i++) {
    const x = L + 24 + frand(vw - 48), y = T + 30 + frand(vh - 60); if (!hTinyLand(x, y) || hTinyNear(x, y, B.room)) continue;
    for (let n = min(B.birds - down, B.flock[0] + floor(frand(B.flock[1] - B.flock[0] + 1))), who = hTinyWho(x, y); n > 0; n--) { const X = x + frand(-14, 14), Y = y + frand(-8, 8); if (hTinyLand(X, Y)) hTinyBird(X, Y, who); }
    break;
  }
  A.b = A.b.filter(b => hTinyFly(b, u) && (b.st === 'over' || any(b)));
  // a butterfly: over grass in any land, in the warm, wandering; gone with the day
  if (fair && A.t % 45 === 7 && A.f.length < B.flies) { const x = L + frand(vw), y = T + frand(vh); if (hTinyMeadow(x, y)) A.f.push({ x, y, vx: frand(-.2, .2), vy: frand(-.12, .12), t: 0, life: frand(600, 1200), c: floor(frand(HTINY_WING.length)), ph: frand(TAU) }); }
  A.f = A.f.filter(m => {
    m.t++; m.vx = clamp(m.vx + frand(-.04, .04), -.34, .34); m.vy = clamp(m.vy + frand(-.03, .03), -.22, .22); if (hTinyMeadow(m.x + m.vx * 20, m.y + m.vy * 20)) { m.x += m.vx; m.y += m.vy; } else { m.vx = -m.vx; m.vy = -m.vy; }
    if (!fair) m.life = min(m.life, m.t + 40); return m.t < m.life && any(m);
  });
  // rings on still water, many and small under rain; the fish; the silver; the wind's strokes
  const wet = HWX.rain > .15; if (A.t % (wet ? 3 : 24) === 0 && A.r.length < (wet ? B.rain : B.rings)) for (let i = 0; i < 2; i++) { const x = round(L + frand(vw)), y = round(T + frand(vh)); if (hTinyStill(x, y)) { A.r.push({ x, y, t: 0, life: wet ? 26 : 84, big: wet ? 3 : 7 }); break; } }
  A.r = A.r.filter(m => ++m.t < m.life);
  hFishTick(A, B.fish, u, L, T, vw, vh); hShineTick(A, B.shine, L, T, vw, vh); hRippleTick(A, B.ripples, L, T, vw, vh);
}
const hTinyMeadow = (x, y) => hInCountry(x, y, 20) && hKindAt(x, y) === HK.grass && hColdAt(x, y) <= .1;   // (open ground, with no snow on it)

// ---------------- its picture ----------------
// the wind's strokes, the fish, the rings, the birds that are down and the butterflies: on the ground and the water, behind whatever stands nearer than they do
function hTinyGround(c) {
  const A = HTINY; if (A.st.length) hTinyWaterDraw(c); if (A.wv.length) hRippleDraw(c); if (A.fi.length) hFishDraw(c);
  if (!A.b.length && !A.f.length && !A.r.length) return;
  for (const m of A.r) { const p = m.t / m.life, r = 1 + floor(p * m.big), s = hTinyRing(r); c.globalAlpha = (1 - p) * .6; c.drawImage(s, m.x - r, m.y - (s.height >> 1)); }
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
  if (HTINY.sh.length || HTINY.gl.length) hShineDraw(c);   // (the silver on the water)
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
  const o = hTileOf(x, y), k = HC.k[o], dx = abs(x - hMid()); if (hDepthAt(x, y) > 0) return 'footwade';   // (wading: 66-lands.js)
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
  SFX.cock = () => {   // (three short, one long that falls away at its end)
    const f = 500 + Math.random() * 60, o = { fm: [[1050, 3, 1], [2100, 4, .7], [3400, 5, .35]], vol: .034 };
    cry(.13, f * 1.1, [[0, .9], [.4, 1.05], [1, .95]], 0, o); cry(.1, f * 1.25, [[0, .95], [1, 1.05]], .17, o); cry(.2, f * 1.5, [[0, .92], [.4, 1.04], [1, 1]], .3, o); cry(.75, f * 1.45, [[0, .95], [.15, 1.08], [.6, 1.04], [1, .72]], .54, o);
  };
}
