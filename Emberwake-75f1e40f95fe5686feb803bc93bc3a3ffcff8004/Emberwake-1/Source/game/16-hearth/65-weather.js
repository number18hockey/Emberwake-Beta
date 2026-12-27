// ============================================================
//  THE HEARTH: the weather.
//  Every few minutes the sky changes, by the land you stand in: clear, rain, fog, a thunderstorm, and in the cold north
//  snow. Each comes on slowly and goes slowly: nothing arrives out of nowhere.
//    rain     streaks, and the world a little soft behind them
//    fog      a grey over everything, the warden too, thicker in the marshes, and the world blurred behind it
//    storm    heavy rain, a dark sky, lightning. A strike is seen coming (the ground glows where it will land for a
//             second) and hurts whatever is under it. From the third day a storm may raise a tornado: it forms far off
//             and grows before it moves, wanders, pulls at whoever is near it, and can kill
//    snow     flakes drifting down, where the land is cold (66-lands.js hColdAt); rain there falls as snow
//  HWX is the weather of the moment (never saved: a world opens under a clear sky). hWeatherTick: a tick of it (1-hearth.js);
//  hWeatherDraw: over the world and under the HUD (14-view.js). The blur can be turned off (UI SETTINGS, 63-calm.js)
// ============================================================
const HWX = { s: null, k: 'clear', nk: '', amt: 0, t: 0, end: 0, flash: 0, hits: [], said: 0, tor: null, torAsk: false, boltT: 0, rumble: 0, drops: [], flakes: [], lt: 0, cx: 0, cy: 0, small: null, fog: null, wind: 0, rain: 0, most: 1, clock: 1 };   // (most: how thick this one may get, a morning's mist less than a fog; clock: the hour at the last tick)
// how likely each weather is, by the land: [clear, rain, storm, fog]. In the cold: [clear, snow, (no storm), fog]
const HWX_W = { vale: [6, 3, 1, 2], wood: [5, 3, 1, 3], moor: [4, 2, 2, 3], fen: [3, 2, 1, 5], crag: [5, 1, 2, 2], ash: [5, 1, 2, 2], cold: [4, 5, 0, 2] };
// how long each lasts, in ticks (60 a second)
const HWX_LONG = { clear: [10800, 21600], rain: [7200, 14400], storm: [5400, 10800], fog: [7200, 14400], snow: [7200, 18000] };
// (whom the weather may hurt in this game: in your own country everyone but a friend's warden, in a friend's nobody but your
// own. So each of those who share a town is hurt in their own game, and once; who only looks on is not touched)
const hWxHarm = o => onlineCanBuild() && (netGuest() ? o === HU.cmd : !o.partner);
// the wind: which way it blows (an angle) and how hard (0 to 1). It turns, rises and falls slowly by the world's own
// clock, so that everyone in a shared town has the same wind: a light air even under a clear sky, and the weather's own
// on top of it (HWX.wind, below)
const hWindN = (t, s) => { const i = floor(t), f = t - i, e = f * f * (3 - 2 * f); return hh(i, s, 91) * (1 - e) + hh(i + 1, s, 91) * e; };
const hWindAng = () => hWindN(worldDays() * 2.3, 3) * TAU * 2;
const hWindAmt = () => clamp(.06 + .2 * hWindN(worldDays() * 6.1, 5) + HWX.wind, 0, 1);

// whether what falls about here falls as snow: in the cold north, and all over a land of LONG WINTER (90-flow.js)
const hWxSnows = (x, y) => wt('frozen') || hColdAt(x, y) > .5;
function hWxPick() {
  const W = HWX, u = HU.cmd; if (W.k !== 'clear') return 'clear';
  const x = u ? u.x : hMid(), y = u ? u.y : 184, cold = hWxSnows(x, y), w = (cold ? HWX_W.cold : HWX_W[hRegAt(x, y).bio] || HWX_W.vale).slice();
  if (!cold) w[1] *= hTraitK('rain'); w[2] *= hTraitK('storm'); w[3] *= hTraitK('fog');   // (and as the land is: BALANCE_CONFIG.flow.trait)
  if (hTownDay() < 2) w[2] = 0;   // (no storm on the first day)
  const K = ['clear', cold ? 'snow' : 'rain', 'storm', 'fog']; let r = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < 4; i++) if ((r -= w[i]) < 0) return K[i]; return 'clear';
}
// a land that is MISTBOUND: at first light, under a clear sky, a thin mist comes up; the morning burns it off
function hWxMist() {
  const W = HWX, at = BALANCE_CONFIG.calendar.dawn, c0 = W.clock, c = W.clock = G.clock; if (!wt('mist') || !(c0 < at && c >= at) || W.k !== 'clear' || W.nk) return;
  const M = BALANCE_CONFIG.flow.trait.mist; W.k = 'fog'; W.amt = 0; W.most = M.mist; W.t = 0; W.end = M.t;
}
// lightning on its way down at (x, y): the ground glows for a second, and then it lands
function hWxBolt(x, y) { if (HWX.hits.length < 12) HWX.hits.push({ x, y, t: 0, at: 66, pts: null }); }
// this game's own warden was under it: their chronicle says what it was and how the next is seen coming, once a storm
function hWxStruck() { if (HWX.said) return; HWX.said = 1; hCoMum(() => hLog('Lightning finds you. The ground glows where it means to land: step off it.', '#c9cdd8')); }
// (mine: the sky is this game's to change. In a friend's town it is as the host tells it: 99-alive.js hCoSky)
function hWeatherTick() {
  const S = HS, W = HWX, u = HU.cmd, mine = !netGuest(); if (!S) return;
  if (W.s !== S) { W.s = S; W.k = 'clear'; W.nk = ''; W.amt = 0; W.most = 1; W.clock = 1; W.t = 0; W.end = 7200 + ((Math.random() * 7200) | 0); W.hits.length = 0; W.tor = null; W.flash = 0; W.rumble = 0; }
  W.t++; if (mine) hWxMist();
  if (mine && !W.nk && W.t >= W.end) W.nk = hWxPick();
  if (!mine) hCoSky();
  else if (W.nk) { W.amt = max(0, W.amt - 1 / 900); if (W.amt <= 0 || W.k === 'clear') { W.k = W.nk; W.nk = ''; W.t = 0; W.most = 1; const L = HWX_LONG[W.k]; W.end = L[0] + ((Math.random() * (L[1] - L[0])) | 0); W.torAsk = W.k === 'storm' && hTownDay() >= 3 && Math.random() < .45; W.boltT = 600; } }
  else if (W.k !== 'clear') W.amt = min(W.most || 1, W.amt + 1 / 900);
  const storm = W.k === 'storm' ? W.amt : 0; if (!storm) W.said = 0;
  W.rain = (W.k === 'rain' || W.k === 'storm' || W.k === 'snow') && !(u && hWxSnows(u.x, u.y)) ? W.amt : 0;   // (what is heard of it: rain wherever it falls as rain, and nothing where it falls as snow)
  // lightning: far off now and then, the sky lit and the thunder after it; and near, where it is seen coming
  if (storm > .6) {
    if (Math.random() < 1 / 420) { W.flash = max(W.flash, .35 + Math.random() * .3); W.rumble = 30 + ((Math.random() * 90) | 0); }
    if (mine && u && --W.boltT <= 0) {   // (about any of the wardens who are out in it)
      W.boltT = 300 + ((Math.random() * 600) | 0); const v = hCoAny(), at = Math.random() < .4, a = Math.random() * TAU, d = at ? 0 : 60 + Math.random() * 170, x = v.x + cos(a) * d, y = v.y + sin(a) * d * .7;
      if (hInCountry(x, y, 20)) hWxBolt(x, y);
    }
  }
  if (W.rumble > 0 && --W.rumble === 0) sfx('thunderFar', 0);
  for (let i = W.hits.length - 1; i >= 0; i--) {
    const h = W.hits[i]; h.t++;
    if (h.t === h.at) {
      if (!u || hypot(h.x - u.x, h.y - u.y) < 600) { W.flash = 1; sfx('thunder', 0); G.shake = max(G.shake, 3); } else { W.flash = max(W.flash, .35); W.rumble = 50; }   // (about a friend a long way off: a light in the sky, and the thunder after it)
      const p = [[h.x + (Math.random() - .5) * 30, h.y - 340]]; for (let k = 1; k < 12; k++) p.push([lerp(p[0][0], h.x, k / 12) + (Math.random() - .5) * 14, lerp(p[0][1], h.y, k / 12)]); p.push([h.x, h.y]); h.pts = p;
      for (let k = 0; k < 8; k++) hFx('spark', h.x + (Math.random() - .5) * 16, h.y - Math.random() * 10, { life: 12 });
      hNear(h.x, h.y, 20, o => { if (!hWxHarm(o) || !hAlive(o) || o.fly || hypot(o.x - h.x, o.y - h.y) > 16 + o.r) return; hWound(o, o === u ? 36 : 60, null, 'storm'); if (o === u) hWxStruck(); if (o.st !== 'down' && !o.dead) { o.st = 'stun'; o.stT = 20; } });
    }
    if (h.t > h.at + 14) W.hits.splice(i, 1);
  }
  // a tornado: formed far off, grown before it moves; it wanders, drawn a little toward you, and fades with the storm
  if (mine && W.torAsk && !W.tor && storm > .85 && u) {
    W.torAsk = false; const a = Math.random() * TAU, v = hCoAny(); let x = v.x + cos(a) * 340, y = v.y + sin(a) * 230; x = clamp(x, HC.x0 + 60, HC.x0 + HC.W - 60); y = clamp(y, HC.y0 + 60, HC.y0 + HC.H - 60);
    if (!hInTown(x - hMid(), y)) W.tor = { x, y, s: 0, t: 0, life: 3600 + ((Math.random() * 1800) | 0), a: atan2(v.y - y, v.x - x) };
  }
  const T = W.tor;
  if (T && mine) {
    T.t++; if (W.k !== 'storm' && T.life > T.t + 300) T.life = T.t + 300;
    T.s = T.t < 600 ? T.t / 600 : T.t > T.life - 300 ? max(0, (T.life - T.t) / 300) : 1;
    if (T.t > 480) {
      let v = null, vd = 1e9; for (const q of hCoUs()) { const d = hypot(q.x - T.x, q.y - T.y); if (d < vd) { vd = d; v = q; } }   // (whoever of the wardens is nearest)
      T.a += (Math.random() - .5) * .09; if (v) { const da = atan2(v.y - T.y, v.x - T.x); T.a += atan2(sin(da - T.a), cos(da - T.a)) * .006; }
      T.x += cos(T.a) * .5; T.y += sin(T.a) * .36; if (!hInCountry(T.x, T.y, 60)) T.a += PI;
      if (hInTown(T.x - hMid(), T.y)) T.a += .05;   // (it does not come down on the town itself)
    }
    if (T.t >= T.life) W.tor = null;
  }
  if (T) {
    if (T.s > .3) hNear(T.x, T.y, 96, o => {
      if (!hWxHarm(o) || !hAlive(o) || o.fly) return; const dx = T.x - o.x, dy = T.y - o.y, d = hypot(dx, dy) || 1, R = 96 * T.s; if (d > R) return;
      const p = .12 * (1 - d / R) * T.s; o.kx += (dx * .9 - dy * .7) / d * p; o.ky += (dy * .9 + dx * .7) / d * p;
      if (d < 22 * T.s) hWound(o, .42 * T.s, null, 'wind');
    });
  }
  // how hard the wind blows where you are (the sound of it: 67-nature.js)
  const td = T && u ? hypot(T.x - u.x, T.y - u.y) : 1e9;
  W.wind = clamp((W.k === 'storm' ? .55 : W.k === 'snow' ? .3 : W.k === 'rain' ? .18 : 0) * W.amt + (T ? T.s * clamp(1 - (td - 60) / 520, 0, 1) : 0), 0, 1);
}

// ---------------- on the screen ----------------
// the screen, softened: drawn small and back again over itself (k: how much; down: how small)
function hWxBlur(c, k, down) {
  if (!hBlurOn() || k <= .01) return; const cv = c.canvas, w = max(1, round(cv.width / down)), h = max(1, round(cv.height / down));
  let s = HWX.small; if (!s || s[0].width !== w || s[0].height !== h) s = HWX.small = mk(w, h, LIVE);
  const x = s[1]; x.imageSmoothingEnabled = true; x.globalCompositeOperation = 'copy'; x.drawImage(cv, 0, 0, w, h); x.globalCompositeOperation = 'source-over';
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = true; c.globalAlpha = k; c.drawImage(s[0], 0, 0, cv.width, cv.height); c.restore();
}
// banks of fog: soft blotches that tile, made once
function hWxFogTex() {
  if (HWX.fog) return HWX.fog; const N = 96, m = mk(N, N), g = m[1], img = g.createImageData(N, N), a = img.data, C = 8, cell = N / C;
  const v = (i, j) => hh(((i % C) + C) % C, ((j % C) + C) % C, 91);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const fx = x / cell, fy = y / cell, i = floor(fx), j = floor(fy), sx = fx - i, sy = fy - j, ux = sx * sx * (3 - 2 * sx), uy = sy * sy * (3 - 2 * sy);
    const n = lerp(lerp(v(i, j), v(i + 1, j), ux), lerp(v(i, j + 1), v(i + 1, j + 1), ux), uy), o = (y * N + x) * 4;
    a[o] = 226; a[o + 1] = 230; a[o + 2] = 236; a[o + 3] = round(clamp((n - .35) * 1.9, 0, 1) * 255);
  }
  g.putImageData(img, 0, 0); return HWX.fog = m[0];
}
// where lightning is about to land, and the bolt when it does (in the world's own pixels)
function hWxWorldDraw(c, now) {
  const W = HWX;
  for (const h of W.hits) {
    if (h.t < h.at) { const k = h.t / h.at, r = 5 + k * 11, fl = ((h.t >> 2) & 1) ? 1 : .7; c.fillStyle = `rgba(200,225,255,${(.12 + k * .4) * fl})`; c.beginPath(); c.ellipse(h.x, h.y, r, r * .45, 0, 0, TAU); c.fill(); c.fillStyle = `rgba(255,255,255,${k * .5 * fl})`; c.beginPath(); c.ellipse(h.x, h.y, r * .4, r * .18, 0, 0, TAU); c.fill(); }
    else if (h.pts) { const k = 1 - (h.t - h.at) / 14; c.strokeStyle = `rgba(235,242,255,${k})`; c.lineWidth = 2; c.beginPath(); c.moveTo(h.pts[0][0], h.pts[0][1]); for (const p of h.pts) c.lineTo(p[0], p[1]); c.stroke(); c.fillStyle = `rgba(30,26,34,${.5 * k})`; c.beginPath(); c.ellipse(h.x, h.y, 9, 4, 0, 0, TAU); c.fill(); }
  }
}
// a tornado: the dust it throws up; the funnel, narrow at the ground and wide into the cloud, dark at its edges and banded
// as it turns; what it has picked up going round it; the cloud it hangs from. Drawn over the storm's gloom, so that it is
// seen from far off, coming
function hWxTornadoDraw(c, now) {
  const T = HWX.tor; if (!T || T.s <= .02) return;
  const s = T.s, x = T.x, y = T.y, H = 240 * s, ph = now / 110, n = 48, sway = t => sin(ph * .7 + t * 4.2) * (4 + t * 20) * s;
  c.fillStyle = `rgba(92,78,60,${(.5 * s).toFixed(3)})`; c.beginPath(); c.ellipse(x, y, 52 * s, 17 * s, 0, 0, TAU); c.fill();
  c.fillStyle = `rgba(118,102,80,${(.42 * s).toFixed(3)})`; c.beginPath(); c.ellipse(x + sin(ph) * 5, y - 7 * s, 38 * s, 13 * s, 0, 0, TAU); c.fill();
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), w = round((9 + t * t * 92) * s), band = .5 + .5 * sin(ph * 2.4 - t * 22), g = (44 + t * 40 + band * 26) | 0, X = round(x + sway(t) - w / 2), Y = round(y - t * H), h = ceil(H / n) + 1, a = ((.97 - t * .22) * s).toFixed(3);
    c.fillStyle = `rgba(${g},${g + 2},${g + 9},${a})`; c.fillRect(X, Y, w, h); c.fillStyle = `rgba(22,22,30,${a})`; c.fillRect(X, Y, 2, h); c.fillRect(X + w - 2, Y, 2, h);
  }
  for (let k = 0; k < 34; k++) { const a = ph * 1.8 + k * 2.4, t = (k * .37 + now / 1800) % 1, r = (12 + t * 62) * s, px = x + cos(a) * r + sway(t), py = y - t * H * .8 + sin(a) * r * .22; c.fillStyle = k % 3 === 0 ? '#5a4a36' : k % 3 === 1 ? '#3d4a2e' : '#6e5a40'; c.fillRect(round(px), round(py), k % 4 === 0 ? 3 : 2, 2); }
  c.fillStyle = `rgba(30,30,42,${(.7 * s).toFixed(3)})`; c.beginPath(); c.ellipse(x + sway(1), y - H, 130 * s, 28 * s, 0, 0, TAU); c.fill();
}
function hWeatherDraw(c, left, top, vw, vh, al) {
  const W = HWX, Z = TOWN.z || 2, SW = VS.W, SH = VS.H, now = performance.now(), dt = clamp((now - (W.lt || now)) / 16.67, 0, 3); W.lt = now;
  hNatSkyDraw(c); hWxWorldDraw(c, now);   // (bits of grass in the air, a flock going over: 67-nature.js)
  c.setTransform(1, 0, 0, 1, 0, 0);
  // (how far the view has moved since the last frame: what drifts in the air keeps its place in the world)
  let mx = (left - W.cx) * Z, my = (top - W.cy) * Z; W.cx = left; W.cy = top; if (abs(mx) > SW / 2 || abs(my) > SH / 2) mx = my = 0;
  if (W.flash > .01) W.flash *= Math.pow(.84, dt);
  if (W.amt <= .01 && W.flash <= .01 && !W.tor) { W.drops.length = 0; W.flakes.length = 0; return; }
  const u = HU.cmd, cold = u ? hWxSnows(u.x, u.y) : false, a = W.amt, day = clamp(G.dn, 0, 1), storm = W.k === 'storm' ? a : 0;
  const falls = W.k === 'rain' || W.k === 'storm' || W.k === 'snow' ? a : 0, snowing = cold, mob = mobileDevice ? .6 : 1;
  const fogA = W.k === 'fog' ? a * (u && hRegAt(u.x, u.y).bio === 'fen' ? 1 : .78) : storm * .12;
  // the world softened behind the weather
  if (fogA > .01) hWxBlur(c, min(.8, fogA * .9), 4); else if (falls > .01 && !snowing) hWxBlur(c, .2 * falls, 2);
  if (storm > .01) { c.fillStyle = `rgba(14,16,30,${(.4 * storm).toFixed(3)})`; c.fillRect(0, 0, SW, SH); }
  // fog: the grey over everything, and banks of it drifting
  if (fogA > .01) {
    const col = day > .4 ? '205,209,216' : '44,48,62'; c.fillStyle = `rgba(${col},${(fogA * .44).toFixed(3)})`; c.fillRect(0, 0, SW, SH);
    const F = hWxFogTex(), tw = F.width * Z * 4, ox = (((-left * Z - now * .01 * Z) % tw) + tw) % tw - tw, oy = (((-top * Z) % tw) + tw) % tw - tw;
    c.save(); c.imageSmoothingEnabled = true; c.globalAlpha = fogA * (.35 + .35 * day); for (let y = oy; y < SH; y += tw) for (let x = ox; x < SW; x += tw) c.drawImage(F, x, y, tw, tw); c.restore();
  }
  if (W.tor) { c.setTransform(Z, 0, 0, Z, -left * Z, -top * Z); hWxTornadoDraw(c, now); c.setTransform(1, 0, 0, 1, 0, 0); }
  // rain: streaks, leaning with the wind (harder, and leaning more, in a storm)
  if (falls > .01 && !snowing) {
    const n = round(SW * SH / 7000 * falls * (storm ? 1.8 : 1) * mob), D = W.drops, sl = storm ? 3.4 : 1.4, L = Z * 5;
    while (D.length < n) D.push([Math.random() * SW, Math.random() * SH, 9 + Math.random() * 7, .6 + Math.random() * .8]); if (D.length > n) D.length = n;
    c.beginPath();
    for (const d of D) {
      d[0] += sl * dt - mx; d[1] += d[2] * dt * (Z / 2) - my;
      if (d[1] > SH) { d[1] -= SH + L; d[0] = Math.random() * SW; } else if (d[1] < -L) d[1] += SH + L; if (d[0] < 0) d[0] += SW; else if (d[0] > SW) d[0] -= SW;
      const l = L * d[3]; c.moveTo(d[0], d[1]); c.lineTo(d[0] - sl * l / d[2], d[1] - l);
    }
    c.strokeStyle = `rgba(${day > .4 ? '185,200,222' : '110,125,155'},${(.28 + .22 * falls).toFixed(2)})`; c.lineWidth = max(1, round(Z / 2)); c.stroke();
  }
  // snow: flakes, drifting as they fall
  if (falls > .01 && snowing) {
    const n = round(SW * SH / 5200 * falls * (storm ? 1.7 : 1) * mob), F = W.flakes, sz = max(1, round(Z / 2));
    while (F.length < n) F.push([Math.random() * SW, Math.random() * SH, .5 + Math.random() * 1.1, Math.random() * TAU, Math.random() < .3 ? 2 : 1]); if (F.length > n) F.length = n;
    c.fillStyle = 'rgba(242,246,255,.9)';
    for (const f of F) {
      f[3] += .03 * dt; f[0] += (sin(f[3]) * .5 + (storm ? 2.4 : .35)) * dt - mx; f[1] += f[2] * dt * (Z / 2) - my;
      if (f[1] > SH) { f[1] -= SH + 4; f[0] = Math.random() * SW; } else if (f[1] < -4) f[1] += SH + 4; if (f[0] < 0) f[0] += SW; else if (f[0] > SW) f[0] -= SW;
      c.fillRect(round(f[0]), round(f[1]), sz * f[4], sz * f[4]);
    }
    c.fillStyle = `rgba(235,240,250,${(.07 * falls).toFixed(3)})`; c.fillRect(0, 0, SW, SH);
  }
  if (W.flash > .01) { c.fillStyle = `rgba(235,240,255,${min(.7, W.flash * .7).toFixed(3)})`; c.fillRect(0, 0, SW, SH); }
}
Object.assign(SFX, { thunderFar() { noise(2.6, .6, 220, 40, .6, 'lowpass', 0, .5); noise(1.8, .42, 160, 35, .8, 'lowpass', 1, .4); } });   // (thunder far off: a rumble rolling in, and on)
