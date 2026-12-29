// ============================================================
//  THE HEARTH: a tornado (65-weather.js has the rest of the sky, and asks for one in a heavy storm: HWX.torAsk).
//  A pillar of wind standing from the ground up into the sky, and turning: thin or thick, short or taller than the screen,
//  by its power, 1 to 5, drawn when it forms. Most are small; the great ones are rare, and none comes in a town's first
//  days. It forms far off and grows before it moves; then it wanders where it will for five minutes to twenty (the
//  stronger, the longer), and may go off the screen and come back. The storm that raised it blows itself out, and the wind
//  stays up for as long as it lives.
//    about it   dust at its foot; what it has picked up going round it, behind it and before it; the wind seen in broken
//               rings about it; and round a strong one, smaller whirls that circle it as it goes
//    near it    whoever is near is drawn in and round. A weak one can be walked out of; close in to a strong one nobody
//               walks out; and in its core it tears at whoever it holds: townsfolk, raiders, beasts and wardens alike
//    the town   the bell is rung when one comes near, and the folk go in. One of power 3 takes a level off a building its
//               core crosses (never the last one); 4 and 5 take the last too, and what stood there is a ruin. What it
//               tears off is flung up, and rains down about it, and hurts a little where it lands. It never takes the
//               keep. Whoever of the folk is caught out of doors in its core is taken, while more than a few are left
//    the folk   keep clear of it: whoever is out of doors within its reach runs from it, and nobody walks into its reach.
//               It draws them in as it draws anyone, so a weak one is run from, and close in to a strong one nobody
//               gets away: those turned out of a house it has torn down are in the middle of it
//  HWX.tor is the tornado: { x, y, s (how much of it there is, 0 to 1), t, life, a (its heading), p (its power) }. A
//  friend's game is told where it is and how strong (99-alive.js), and hurts its own warden and nobody else (hWxHarm).
//  Its numbers: BALANCE_CONFIG.weather.tor
// ============================================================
const HTOR = { s: null, deb: [] };   // (deb: what flies off a building it has torn, until it comes down; s: the world it flies in)
const HTOR_BITS = ['#6f8f3c', '#8a6a3c', '#c9bfa4', '#5a4a36', '#a8a04a'];   // (what it picks up off the land: leaves, twigs, dust)
// how strong the next one is: mostly small, and no stronger than the town's days allow
function hTorPower() {
  const B = BALANCE_CONFIG.weather.tor, most = hWxStep(B.cap, hTownDay()) || 3; let r = Math.random() * B.p.reduce((a, b) => a + b, 0);
  for (let i = 0; i < B.p.length; i++) if ((r -= B.p[i]) < 0) return min(most, i + 1);
  return 1;
}
// one of that power, there, not yet grown (a: the way it will set off)
function hTorMake(x, y, p, a) {
  const B = BALANCE_CONFIG.weather.tor;
  return { x, y, s: 0, t: 0, p, a: a || 0, life: round(lerp(B.life[0], B.life[1], (p - 1) / 4 * .7 + Math.random() * .3)), hitT: -1e9, torn: {} };
}
// its measures, by its power and by how much of it there is: how far it reaches and how fast it draws in at its middle,
// how wide its core is and what that does a tick; how wide the pillar stands at its foot, and how tall
function hTorSize(T) {
  const B = BALANCE_CONFIG.weather.tor, p = T.p || (T.p = 2), s = T.s;
  return { p, reach: (B.reach[0] + B.reach[1] * p) * s, pull: (B.pull[0] + B.pull[1] * p) * s, core: (B.core[0] + B.core[1] * p) * s, dmg: (B.dmg[0] + B.dmg[1] * p) * s, w: (B.w[0] + B.w[1] * p) * s, h: (B.h[0] + B.h[1] * p) * s };
}
// a tick of it (65-weather.js hWeatherTick asks. mine: the sky is this game's to change; storm: how heavy the storm is)
function hWxTornadoTick(mine, storm) {
  const W = HWX, u = HU.cmd, B = BALANCE_CONFIG.weather.tor;
  if (HTOR.s !== HS) { HTOR.s = HS; HTOR.deb.length = 0; }
  if (mine && W.torAsk && !W.tor && storm > B.at && u) {
    const a = Math.random() * TAU, v = hCoAny(); let x, y, k = 1;
    do { x = clamp(v.x + cos(a) * 340 * k, HC.x0 + 60, HC.x0 + HC.W - 60); y = clamp(v.y + sin(a) * 230 * k, HC.y0 + 60, HC.y0 + HC.H - 60); k += .25; } while (k <= 5 && (hOnTown(x, y) || hOnClaim(x, y, B.off)));   // (a grown town's land reaches further than that ring, every way from its fire: further out, then, until it is well past it)
    if (!hOnTown(x, y)) { W.torAsk = false; W.tor = hTorMake(x, y, hTorPower(), Math.random() * TAU); }   // (never on the town itself: some other way from there, a tick later)
  }
  const T = W.tor;
  if (T) {
    const Z = hTorSize(T); if (!T.torn) T.torn = {};
    if (mine) {
      T.t++; T.s = T.t < B.grow ? T.t / B.grow : T.t > T.life - B.fade ? max(0, (T.life - T.t) / B.fade) : 1;
      if (T.t > B.still) {   // (grown, it sets off: where it will, turning a little all the time, and back from the edge of the country)
        const sp = B.spd[0] + B.spd[1] * Z.p; T.a += (Math.random() - .5) * .09; T.x += cos(T.a) * sp; T.y += sin(T.a) * sp * .72;
        if (!hInCountry(T.x, T.y, 60)) { T.a += PI; T.x = clamp(T.x, HC.x0 + 60, HC.x0 + HC.W - 60); T.y = clamp(T.y, HC.y0 + 60, HC.y0 + HC.H - 60); }
      }
      // (the storm that raised it is over: the wind stays up while it lives, and no longer)
      if (W.k === 'storm' && W.nk === 'clear') W.nk = 'gale'; else if (W.k === 'gale' && !W.nk) { W.most = clamp(W.most, B.gale * .6, B.gale); W.end = max(W.end, W.t + 600); }
      if (T.t >= T.life) W.tor = null; else if (T.s > .5) hTorTown(T, Z);
    }
    if (W.tor && T.s > .3) hTorPull(T, Z);
  }
  if (HTOR.deb.length) hTorDebTick();
}
// whoever is near it is drawn in and round, the harder the nearer; and in its core it tears at them. (What is added to
// their knock each tick settles at the speed meant: 12-units.js hMove lets a knock die away by .78 a tick)
function hTorPull(T, Z) {
  hNear(T.x, T.y, Z.reach, o => {
    if (!hWxHarm(o) || !hAlive(o) || o.fly || o.hid) return; const dx = T.x - o.x, dy = T.y - o.y, d = hypot(dx, dy) || 1; if (d > Z.reach) return;
    const v = Z.pull * Math.pow(1 - d / Z.reach, 1.5) * .22; o.kx += (dx * .85 - dy * .52) / d * v; o.ky += (dy * .85 + dx * .52) / d * v;
    if (d < Z.core) hWound(o, Z.dmg, null, 'wind');
  });
}
// the town, in the game that keeps it: whoever of the folk is out of doors in its core for half a second is taken; the
// bell is rung while it is near (43-defence.js); and a building its core crosses is torn
function hTorTown(T, Z) {
  const S = HS, B = BALANCE_CONFIG.weather.tor, D = HDEF;
  if (S.folk.length > B.least) for (const f of S.folk) {
    if (f.in || f.out || hypot(f.x - T.x, f.y - T.y) > Z.core) { f.wz = 0; continue; }
    if ((f.wz = (f.wz | 0) + 1) >= B.folk) { hTorTake(f); break; }
  }
  if (!hInWalls(T, B.near)) return;
  D.wind = TOWN.t; D.foeT = TOWN.t;
  if (Z.p >= B.tear && T.t - T.hitT >= B.tearT) for (const key in S.lots) {
    const L = S.lots[key], was = T.torn[key]; if (key === HKEEP || L.lv < 1 || L.up || HB[L.k].decor || (L.lv < 2 && Z.p < B.raze) || (was !== undefined && T.t - was < B.again)) continue;
    const r = hLotRect(key); if (hypot(T.x - clamp(T.x, r[0], r[0] + r[2]), T.y - clamp(T.y, r[1], r[1] + r[3])) > Z.core * .5) continue;
    T.hitT = T.t; T.torn[key] = T.t; hTorTear(key, T); break;
  }
}
// the folk keep clear of it (5-folk.js asks, of each of them, before anything else they would do: true while this is what
// they are doing). Out of doors within its reach they run from it: straight from it, or along whatever stands in the
// way (each keeps to one side of their own), while it draws them in and round as it draws anyone. They run until they
// are well clear. At its edge, bound for somewhere nearer it, they wait until it has gone by. (f.fl: running from it)
function hTorFolk(f) {
  const T = HWX.tor; if (!T || T.s <= .3 || f.in || f.out) { f.fl = 0; return false; }
  const Z = hTorSize(T), B = BALANCE_CONFIG.weather.tor, dx = f.x - T.x, dy = f.y - T.y, d = hypot(dx, dy) || 1;
  if (d > Z.reach + B.shy) { f.fl = 0; return false; }
  if (d > Z.reach && !f.fl) {
    if (f.tx === undefined || hypot(f.tx - T.x, f.ty - T.y) >= d) return false;
    f.act = 'cower'; f.face = dx > 0 ? -1 : 1; return true;
  }
  f.fl = 1; f.act = 'flee'; const sp = B.run * hFolkPace(f), ux = dx / d, uy = dy / d, sd = f.seed & 1 ? 1 : -1;
  for (const [a, b] of [[1, 0], [.5, .87 * sd], [.5, -.87 * sd], [0, sd], [0, -sd]]) {
    const X = f.x + (ux * a - uy * b) * sp, Y = f.y + (uy * a + ux * b) * sp; if (hFree(X, Y, 3, 0)) continue;
    f.x = X; f.y = Y; if (abs(X - f.px) > .3) f.face = X > f.px ? 1 : -1; f.mv = 1; f.ph += sp * .42; break;
  }
  if (d < Z.reach) { const v = Z.pull * Math.pow(1 - d / Z.reach, 1.5); f.x += (dy * .52 - dx * .85) / d * v; f.y -= (dy * .85 + dx * .52) / d * v; }
  return true;
}
{ const f0 = hShelter; hShelter = function (f) { return hTorFolk(f) || f0.apply(this, arguments); }; }
// a building its core has crossed: a level torn off it (at its first level all of it: what stands there is a ruin, or
// rubble), as a fire left to burn takes one (7-raids.js hFireTick). Whoever was in it is out of doors. And what it was
// made of is flung up, here and in a friend's game
function hTorTear(key, T) {
  const S = HS, L = S.lots[key], nm = hDef(L).n.toLowerCase(), r = hLotRect(key), cx = r[0] + r[2] / 2, by = r[1] + r[3];
  L.lv--; L.wu = null; L.fire = 0; L.out = 0; L.bucket = 0;
  if (L.lv < 1) {
    if (L.wf) L.wf.gone = true; hConRubble(key); delete S.lots[key]; S.queue = S.queue.filter(k => k !== key); if (/^-?[1-7]n$/.test(key)) S.ruins[key] = 1 + (L.seed % 90);
    for (const f of S.folk) { if (f.job === key) hFolkFree(f); if (f.in && f.x > r[0] - 8 && f.x < r[0] + r[2] + 8 && f.y > r[1] && f.y < by + 14) f.in = 0; }
    for (const e of S.fell || []) if (e[1] === key) e[1] = 0; hFellWaitSet(); if (TOWN.sel === key) TOWN.sel = null;
    hSay('The tornado has torn the ' + nm + ' down.', '#ff6b6b', { imp: 1 });
  } else hSay('The tornado has torn the ' + nm + ' apart: what stands is a ' + hDef(L).n.toLowerCase() + '.', '#ff6b6b', { imp: 1 });
  hAssign(); sfx('brk', 0); G.shake = max(G.shake, 3); hDirty();
  hTorDebris(cx, by - r[3] * .4, r[2]); if (hCoHost()) sendAll({ t: 'Htorn', x: round(cx), y: round(by - r[3] * .4), w: round(r[2]) });
}
// one of the folk, caught out of doors in its core: taken up, and gone from the town
function hTorTake(f) {
  const S = HS, i = S.folk.indexOf(f); if (i < 0) return; if (f.chore) hChoreEnd(f); if (f.post) hPostFree(f); S.folk.splice(i, 1);
  for (const o of S.folk) if (o.chat === f) o.chat = null; if (HDEF.ringer === f) HDEF.ringer = null; if (TOWN.hoverFolk === f) TOWN.hoverFolk = null;
  hFx('puff', f.x, f.y - 8, { life: 24, r: 10 }); hSay('The tornado has taken ' + f.n + '.', '#ff6b6b', { imp: 1 }); hAssign(); hDirty();
}
// what a torn building was made of, flung up from where it stood (w: how wide it stood): boards, thatch and a stone or
// two, each going its own way and turning as it goes
function hTorDebris(x, y, w) {
  const B = BALANCE_CONFIG.weather.tor, n = round(lerp(B.deb[0], B.deb[1], clamp((w - 40) / 60, 0, 1))), D = HTOR.deb;
  for (let i = 0; i < n && D.length < 90; i++) {
    const a = Math.random() * TAU, sp = .5 + Math.random() * 1.3, k = Math.random();
    D.push({ x: x + (Math.random() - .5) * w * .7, y: y + 8 + (Math.random() - .5) * 10, z: 4 + Math.random() * 14, vx: cos(a) * sp, vy: sin(a) * sp * .7, vz: 1.6 + Math.random() * 2.2, t: 0, sp: Math.random() * TAU, col: k < .5 ? '#8a6644' : k < .75 ? '#6b4a2e' : k < .9 ? '#c9b27a' : '#8f8a80', len: k < .75 ? 3 + ((Math.random() * 3) | 0) : 2 });
  }
}
// (a friend's game is told a building was torn: 98-together.js)
function hCoTornIn(m) { const x = num(m.x, NaN), y = num(m.y, NaN); if (hInCountry(x, y)) hTorDebris(x, y, clamp(num(m.w, 60), 20, 200)); }
// what flies comes down: dust where it lands, and a knock for whoever stands just there
function hTorDebTick() {
  const D = HTOR.deb, B = BALANCE_CONFIG.weather.tor;
  for (let i = D.length - 1; i >= 0; i--) {
    const d = D[i]; d.t++; d.x += d.vx; d.y += d.vy; d.z += d.vz; d.vz -= .035; if (d.z > 0) continue;
    D.splice(i, 1); if (!hInCountry(d.x, d.y, 4) || hKindAt(d.x, d.y) === HK.water) continue;
    hFx('dust', d.x, d.y, { life: 14 }); if (hWxNearMe(d.x, d.y, 220)) sfx('thud', 140);
    hNear(d.x, d.y, 9, o => { if (hWxHarm(o) && hAlive(o) && !o.fly && !o.hid && hypot(o.x - d.x, o.y - d.y) < 9) hWound(o, B.debDmg, null, 'wind'); });
  }
}
function hTorDebDraw(c) {
  for (const d of HTOR.deb) {
    const X = round(d.x), Y = round(d.y - d.z); c.fillStyle = 'rgba(14,12,18,.25)'; c.fillRect(X - 1, round(d.y), 2, 1);
    c.fillStyle = d.col; if (cos(d.sp + d.t * .3) > 0) c.fillRect(X - (d.len >> 1), Y, d.len, 1); else c.fillRect(X, Y - (d.len >> 1), 1, d.len);
  }
}

// ---------------- on the screen ----------------
// the pillar: its shadow and the dust it stands in; then what goes round it behind, the pillar itself, and what goes round
// it before. The pillar is drawn a thin band at a time, from the ground up: lit from one side as a round thing is, bending
// a little as it stands, and with two dark streaks winding up it that cross from one side to the other, so that it is
// seen to turn. It thins away into the sky at its head: there is no cloud on it. (In the world's own pixels, over the
// storm's gloom: it is seen from far off. 65-weather.js hWeatherDraw)
function hWxTornadoDraw(c, now) {
  const T = HWX.tor; if (HTOR.deb.length) hTorDebDraw(c); if (!T || T.s <= .02) return;
  const Z = hTorSize(T), p = Z.p, s = T.s, x0 = T.x, y0 = T.y, H = Z.h, w0 = Z.w, ph = now / 1000, om = 6, dk = 1 - .5 * hDarkK();
  const cx = t => x0 + (sin(ph * .9 + t * 3.3) * (1.5 + 2.5 * t) + sin(ph * .37 + t * 1.7) * 3 * t) * (.6 + .2 * p) * s;
  const wd = t => w0 * (.82 + .1 * sin(t * 9 - ph * 2) + .4 * t * sqrt(t));
  const rgb = (r, g, b, a) => 'rgba(' + round(min(255, r) * dk) + ',' + round(min(255, g) * dk) + ',' + round(min(255, b) * dk) + ',' + a.toFixed(3) + ')';
  const fw = w0 * .9 + 8; c.fillStyle = 'rgba(18,18,24,' + (.26 * s).toFixed(3) + ')'; c.beginPath(); c.ellipse(x0, y0, fw, fw * .3, 0, 0, TAU); c.fill();
  c.fillStyle = rgb(126, 108, 84, .46 * s); c.beginPath(); c.ellipse(x0, y0 - 1, fw * .85, fw * .27, 0, 0, TAU); c.fill();
  hTorAbout(c, T, Z, ph, cx, wd, rgb, false);
  const bh = H > 250 ? 4 : 3, n = ceil(H / bh);
  for (let i = 0; i < n; i++) {
    const t = i / n, a = (.9 - .25 * t) * s * (t < .72 ? 1 : max(0, 1 - Math.pow((t - .72) / .28, 1.2))); if (a <= .01) continue;
    const w = max(2, round(wd(t))), mx = cx(t), X = round(mx - w / 2), Y = round(y0 - (i + 1) * bh), cr = lerp(116, 94, t), cg = lerp(104, 100, t), cb = lerp(90, 114, t), e1 = max(1, round(w * .16)), e2 = max(1, round(w * .22));
    c.fillStyle = rgb(cr, cg, cb, a); c.fillRect(X, Y, w, bh);
    c.fillStyle = rgb(cr * .76, cg * .76, cb * .78, a); c.fillRect(X, Y, e1, bh);
    c.fillStyle = rgb(cr * .58, cg * .58, cb * .62, a); c.fillRect(X + w - e2, Y, e2, bh);
    if (w >= 6) { c.fillStyle = rgb(cr * 1.14, cg * 1.14, cb * 1.14, a * .8); c.fillRect(X + round(w * .28), Y, e1, bh); }
    for (let j = 0; j < 2; j++) { const q = om * ph + t * 14 + j * PI, co = cos(q); if (co <= .1) continue; const sw = max(1, round(co * w * .16)); c.fillStyle = rgb(cr * .5, cg * .5, cb * .54, a * .85); c.fillRect(round(mx + sin(q) * w * .46 - sw / 2), Y, sw, bh); }
  }
  hTorAbout(c, T, Z, ph, cx, wd, rgb, true);
}
// what goes round it, drawn in two goes (front: what is before the pillar; else what is behind it): the smaller whirls
// that circle a strong one; the wind, seen as broken rings about it at several heights; what it has picked up (leaves and
// dust, and round a strong one boards); and the dust at its foot. EFFECTS: PLAIN and FPS MODE leave out all but the whirls
function hTorAbout(c, T, Z, ph, cx, wd, rgb, front) {
  const p = Z.p, s = T.s, x0 = T.x, y0 = T.y, H = Z.h, w0 = Z.w, om = 6, side = a => (sin(a) > 0) === front;
  for (let j = 0, n = p - 1; j < n; j++) {
    const q = ph * (.9 - .1 * j) + j * TAU / n; if (!side(q)) continue;
    const ro = (22 + 13 * p) * s * (1 + .12 * sin(ph * .8 + j * 2)), sx = x0 + cos(q) * ro, sy = y0 + sin(q) * ro * .45, h = (38 + 12 * p + 10 * sin(ph * .6 + j * 3)) * s, w = max(2, round((2.5 + .9 * p) * s));
    c.fillStyle = rgb(126, 108, 84, .4 * s); c.beginPath(); c.ellipse(sx, sy, w + 4, (w + 4) * .35, 0, 0, TAU); c.fill();
    for (let i = 0, m = ceil(h / 3); i < m; i++) {
      const t = i / m, X = round(sx + sin(ph * 2.2 + t * 5 + j) * (1 + 3 * t) - w / 2), Y = round(sy - (i + 1) * 3), a = (.72 - .5 * t) * s, k = om * 1.4 * ph + t * 9 + j;
      c.fillStyle = rgb(122, 116, 108, a); c.fillRect(X, Y, w, 3); c.fillStyle = rgb(74, 72, 72, a); c.fillRect(X + w - 1, Y, 1, 3);
      if (cos(k) > .2) { c.fillStyle = rgb(60, 58, 60, a); c.fillRect(round(X + w / 2 + sin(k) * w * .4), Y, 1, 3); }
    }
  }
  if (fxPlain()) return;
  c.fillStyle = 'rgba(228,232,238,' + (.5 * s).toFixed(3) + ')';
  for (let k = 0, n = 2 + p; k < n; k++) {
    const t = (k + .5 + .3 * sin(ph * .7 + k)) / n * .8, rx = wd(t) / 2 + (6 + 3 * p + 4 * sin(ph * 1.3 + k * 2)) * s, X = cx(t), Y = y0 - t * H;
    for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) { const a = om * .55 * ph + k * 1.7 + j * 2.094 + i * .11; if (side(a)) c.fillRect(round(X + cos(a) * rx), round(Y + sin(a) * rx * .28), i > 5 ? 2 : 1, 1); }
  }
  for (let k = 0, n = round((10 + 12 * p) * s); k < n; k++) {
    const t = ((k * .618 + ph * (.05 + .02 * (k % 5))) % 1) * .85, a = om * (.45 + .3 * ((k * 13) % 7) / 7) * ph + k * 2.4; if (!side(a)) continue;
    const r = wd(t) / 2 + (3 + ((k * 37) % (14 + 6 * p))) * s, X = round(cx(t) + cos(a) * r), Y = round(y0 - t * H + sin(a) * r * .28), board = p >= 3 && k % 4 === 0;
    c.fillStyle = board ? (k % 8 ? '#8a6644' : '#6b4a2e') : HTOR_BITS[k % HTOR_BITS.length];
    if (board) { if (cos(a * 2.3) > 0) c.fillRect(X - 2, Y, 4, 1); else c.fillRect(X, Y - 1, 1, 3); } else c.fillRect(X, Y, k % 3 === 0 ? 2 : 1, k % 3 === 0 && p > 1 ? 2 : 1);
  }
  c.fillStyle = rgb(150, 132, 104, .5 * s);
  for (let k = 0, n = 6 + 2 * p; k < n; k++) { const a = om * .7 * ph + k * (TAU / n) + sin(k * 7.1) * .4; if (!side(a)) continue; const r = w0 / 2 + (4 + (k * 5) % 14) * s; c.fillRect(round(x0 + cos(a) * r) - 1, round(y0 + sin(a) * r * .3 - (k % 3) * 2) - 1, 2 + (k & 1), 2); }
}
