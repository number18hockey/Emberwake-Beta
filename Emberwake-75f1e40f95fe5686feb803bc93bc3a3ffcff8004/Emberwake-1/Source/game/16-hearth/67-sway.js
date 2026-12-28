// ============================================================
//  THE HEARTH: the wind in the leaves.
//    sway      every tree and plant of the country leans with the wind, in whole pixels of its own picture: its foot
//              stands and its top goes over. A light air moves only the tall; a breeze, the bushes too; in a storm the
//              flowers bend and the trees thrash, leaning downwind. It runs over the country in waves, the way the
//              wind is going.
//    shake     walked through, a bush, a fern, a flower or a young tree shakes and springs back (it is not trodden
//              flat, as the tall grass is: 67-nature.js), and whoever pushes past a tree sets its leaves going. Your
//              own are heard: a rustle, and the heavier stir of a tree's leaves. Among trees the wind is in the leaves.
//    stumble   a warden who runs straight on to a rock catches a foot on it: a lurch forward, still on their feet, a
//              moment to find their balance, and a knock that is the worse the more they carry (never the last of them)
//  The strips of the standing country (98-strips.js) are painted as the wind has them, band by band: each a few times a
//  second, no two at the same moment, and no more than perf.strip.sway of them in a frame. None of it with EFFECTS: PLAIN
//  or FPS MODE (the rustle and the stumble are there all the same). Nothing here is saved.
// ============================================================
// t: ticks. on: whether anything sways. wq, bq: how hard the wind blows (in sixteenths) and which way across (in
// quarters). pb: the wind as each band has it, this tick. cur: the wind of the strip beside what is being drawn one by
// one (14-view.js sets it; undefined: none). shake: what has just been pushed through, by where it stands:
// [since, which way, its band, its picture's left, its right]. rows: where pictures part. rT, lT: when a rustle, and a
// stir of leaves, may be heard again. wood: how far in among trees the warden is. tripT: when they may stumble again
const HSWAY = { t: 0, on: true, wq: 2, bq: 0, pb: new Map(), cur: undefined, shake: new Map(), rows: new Map(), rT: 0, lT: 0, wood: 0, tripT: 0 };
// how supple each kind is (none: it never moves. A rock, a stump, a snag, a fallen trunk, bones, a post, a waymark)
const HSWAY_K = { tree: { 0: 1, 1: 1.05, 2: .42 }, wild: { 0: .45, 2: 1, 3: 1.05, 4: 1.1, 5: 1.3, 8: .36, 10: .4, 11: .62, 12: 1.3, 13: 1.25, 14: 1.25, 15: .72, 16: .38 } };
const hSwayK = t => { const K = HSWAY_K[t[2]]; return K ? K[t[3]] || 0 : 0; };
const hSwayKey = (x, y) => (round(x) + 32768) * 65536 + round(y) + 32768;
// the wind as band b of the country has it now: [step, how hard, which way]. Each band steps perf.strip.step ticks
// after its last, and no two neighbours in the same tick. null: nothing sways
function hSwayOf(b) { const W = HSWAY; if (!W.on) return null; let P = W.pb.get(b); if (!P) W.pb.set(b, P = [floor((W.t + b * 5) / BALANCE_CONFIG.perf.strip.step), W.wq, W.bq]); return P; }
// how far the top of something leans in that wind, in whole pixels (k: how supple it is): a slow swing, a quicker
// flutter that comes with the wind, and in a hard wind a lean the way it blows
function hSwayLean(P, x, y, k) {
  const w = P[1] / 16, ph = P[0] * .42 + (P[2] < 0 ? x : -x) * .012 + y * .019;
  const s = (sin(ph) * (.5 + w * 2.3) + sin(ph * 2.63 + x * .05) * w * 1.2 + P[2] * .6 * w * w) * k;
  return s < -4 ? -4 : s > 4 ? 4 : round(s) || 0;
}
// where the rows of a picture h tall part when its top leans n pixels: for k = 1..n, the row above which it leans k or more
function hSwayRows(h, n) {
  const W = HSWAY, key = h * 8 + n; let R = W.rows.get(key); if (R) return R; R = [];
  for (let k = 1; k <= n; k++) R.push(max(1, floor(h * .78 * (1 - Math.pow((k - .5) / n, 1.3))))); W.rows.set(key, R); return R;
}
// a picture drawn with its top leaning L pixels over (to the right: more than 0): in level slices, each a whole pixel
// further over than the one below it, and the foot where it was
function hSwayPut(c, cv, X, Y, L) {
  if (!L) { c.drawImage(cv, X, Y); return; }
  const w = cv.width, h = cv.height, n = L < 0 ? -L : L, d = L < 0 ? -1 : 1, R = hSwayRows(h, n); let y0 = 0;
  for (let k = n; k >= 0; k--) { const y1 = k ? R[k - 1] : h; if (y1 > y0) { c.drawImage(cv, 0, y0, w, y1 - y0, X + d * k, Y + y0, w, y1 - y0); y0 = y1; } }
}
// how far something standing at (x, y) leans as it is drawn now, one by one: as the strip beside it was painted, if
// there is one, and shaken by whoever has just pushed through it
function hSwayAt(x, y, k) {
  const W = HSWAY; if (!k) return 0;
  const P = W.cur !== undefined ? W.cur : hSwayOf(floor((y - HC.y0) / BALANCE_CONFIG.perf.strip.h)); let L = P ? hSwayLean(P, x, y, k) : 0;
  if (W.shake.size) { const q = W.shake.get(hSwayKey(x, y)); if (q) { const a = W.t - q[0]; if (a >= 0 && a < 26) L += round(sin(a * 1.05) * (1 - a / 26) * (k > .9 ? 1.3 : 2.6)) * q[1]; } }
  return L < -4 ? -4 : L > 4 ? 4 : L;
}
const hSwayNow = t => hSwayAt(t[1], t[0], hSwayK(t));   // (t: a thing of the country, [y, x, kind, look, ...])
// someone goes through what grows: the bush, the fern, the flowers or the young tree at their feet shakes, and so does
// the tree they push past. (me: the warden of this game, who is heard, and by whom a leaf or two is knocked off)
function hSwayBrush(u, me) {
  const C = HC, W = HSWAY, N = HNAT, cx = floor((u.x - C.x0) / 256), cy = floor((u.y - C.y0) / 256), BH = BALANCE_CONFIG.perf.strip.h; if (cx < 0 || cy < 0 || cx >= C.W >> 8 || cy >= C.H >> 8) return;
  const go = (x, y, tall, x0, x1, kind) => {
    const key = hSwayKey(x, y), q = W.shake.get(key); if (q && W.t - q[0] < 22) return;
    if (W.on) W.shake.set(key, [W.t, x >= u.x ? 1 : -1, floor((y - C.y0) / BH), x0 - 5, x1 + 5]);
    if (!me) return;
    if (tall) { if (W.t >= W.lT) { W.lT = W.t + 44; sfx('leaves', 350); } } else if (W.t >= W.rT) { W.rT = W.t + 15; sfx('rustle', 150); }
    if (W.on && N.bits.length < 40) for (let k = 0; k < (tall ? 1 : 2); k++) N.bits.push([x + (Math.random() - .5) * 8, y - (tall ? 12 : 3), (Math.random() - .5) * .6, (Math.random() - .5) * .3, 3 + Math.random() * (tall ? 9 : 4), .4 + Math.random() * .5, kind, 40]);
  };
  for (const t of hThings(cx, cy)) {
    const dy = t[0] - u.y; if (dy < -3) continue; if (dy > 8) break; const k = hSwayK(t); if (!k) continue; const tall = k > .9; if (abs(t[1] - u.x) > (tall ? 7 : 8)) continue;
    const s = hearthSprite(t[2], t[3], t[4]); go(t[1], t[0], tall, t[1] - s.ax, t[1] - s.ax + s.cv.width, t[2] === 'wild' && t[3] === 16 ? 2 : 1);
  }
  if (me) for (const n of C.nodes) if (n.k === 'berry' && abs(n.x - u.x) < 8 && n.y - u.y > -3 && n.y - u.y < 8 && !n.cz) go(n.x, n.y, false, n.x - 8, n.x + 8, 1);
}
function hSwayTick() {
  const W = HSWAY, u = HU.cmd; W.t++; W.pb.clear(); W.on = !fxPlain();
  if (W.t % 6 === 1) { W.wq = round(hWindAmt() * 16); W.bq = round(cos(hWindAng()) * 4); }
  if (W.shake.size && W.t % 30 === 0) for (const [k, q] of W.shake) if (W.t - q[0] > 26) W.shake.delete(k);
  if (u && !u.dead && !u.hid && !HSWIM.in && u.moving > .2) hSwayBrush(u, true);
  if (W.on && W.t % 3 === 0) for (const q of HU.list) if (q !== u && q.onScreen && !q.dead && !q.fly && !q.hid && q.moving > .3) hSwayBrush(q, false);
  if (u && W.t % 20 === 0) W.wood += ((HC.k && hInCountry(u.x, u.y, 4) && HC.k[hTileOf(u.x, u.y)] === HK.wood ? 1 : 0) - W.wood) * .25;
  hTripTick();
}

// ---------------- the stumble ----------------
// a rock to catch a foot on: a boulder, a heap of stones, a crag
const hRockT = t => t[2] === 'tree' ? t[3] === 4 : t[2] === 'wild' && (t[3] === 6 || t[3] === 7);
// how heavily laden the warden is, 0 to 1: what they wear, what is in their hand and on their arm, what is on their back
function hTripLoad() { const g = HS.gear; return clamp((g.a | 0) / 3 * .4 + (g.w | 0) / 3 * .15 + (g.sh ? .1 : 0) + clamp(hPackN() / max(1, hPackCap()), 0, 1) * .35, 0, 1); }
// the warden, running, comes straight on to a rock (BALANCE_CONFIG.trip). Walking, they step over it; so does everyone else
function hTripTick() {
  const W = HSWAY, u = HU.cmd, B = BALANCE_CONFIG.trip, C = HC; if (!u || !C.k) return;
  if (u.trip && (HU.t - u.trip.t >= B.ticks || u.dead)) u.trip = null;
  if (u.trip || u.dead || u.hid || u.ghost || HSWIM.in || HSWIM.k > 0 || u.st !== 'idle' || u.dash || HU.t < W.tripT || !(u.pace > 1.1)) return;
  const vx = u.x - u.px, vy = u.y - u.py, sp = hypot(vx, vy); if (sp < u.spd * .9) return;   // (at a run, and getting somewhere)
  const cx = floor((u.x - C.x0) / 256), cy = floor((u.y - C.y0) / 256); if (cx < 0 || cy < 0 || cx >= C.W >> 8 || cy >= C.H >> 8) return;
  // (a rock lies on the ground from its foot back a little way: about as far as it is half wide)
  const on = (x, y, hw) => { const dx = x - u.x, dy = y - 2 - u.y; if (abs(dx) > hw || abs(dy) > 3.5) return false; const d = hypot(dx, dy); return d < 2.5 || (vx * dx + vy * dy) / (sp * d) >= B.aim; };
  for (const t of hThings(cx, cy)) { const dy = t[0] - u.y; if (dy < -3) continue; if (dy > 8) break; if (hRockT(t) && on(t[1], t[0], min(11, (hearthSprite(t[2], t[3], t[4]).cv.width >> 1) - 1))) { hTrip(u, vx / sp, vy / sp); return; } }
  for (const n of C.nodes) if ((n.k === 'stone' || n.k === 'ore') && !n.cz && abs(n.x - u.x) < 12 && abs(n.y - u.y) < 8 && hNodeLeft(n) > 0 && on(n.x, n.y, 9)) { hTrip(u, vx / sp, vy / sp); return; }
}
function hTrip(u, nx, ny) {
  const B = BALANCE_CONFIG.trip, dmg = min(round(B.dmg[0] + (B.dmg[1] - B.dmg[0]) * hTripLoad()), floor(u.hp - 1));
  u.trip = { t: HU.t, f: abs(nx) > .2 ? sign(nx) : u.face < 0 ? -1 : 1 }; HSWAY.tripT = HU.t + B.again;
  u.dash = [nx * B.lurch, ny * B.lurch, 7]; u.lame = max(u.lame | 0, HU.t + B.ticks); u.stam = max(0, u.stam - B.breath);
  if (dmg > 0 && !(u.inv > 0)) hWound(u, dmg, null, 'trip');
  sfx('stumble', 0); hFx('dust', u.x, u.y - 1, { life: 14 });
}
// how far over they are pitched as they are drawn (radians, the way they were going): over at once, and slowly upright again
function hTripTilt(u) { const B = BALANCE_CONFIG.trip, a = clamp((HU.t - u.trip.t + (TOWN.al || 0)) / B.ticks, 0, 1); return sin(Math.pow(a, .75) * PI) * B.tilt * u.trip.f; }

// (a tree's leaves stirred by someone pushing past: longer and lower than the rustle of grass; and a foot caught on a
// stone: the knock, the scuff, and the foot that comes down hard to save them)
Object.assign(SFX, {
  leaves() { const k = .85 + Math.random() * .3; noise(.42, .045, 3400 * k, 1500, .7); noise(.3, .03, 5400 * k, 2600, .8, 'bandpass', .07); noise(.26, .026, 2300, 1200, .8, 'bandpass', .19); },
  stumble() { noise(.05, .3, 520, 180, 1.1, 'lowpass'); noise(.13, .1, 2600, 900, .9, 'bandpass', .04); noise(.08, .2, 300, 110, .9, 'lowpass', .17); }
});
