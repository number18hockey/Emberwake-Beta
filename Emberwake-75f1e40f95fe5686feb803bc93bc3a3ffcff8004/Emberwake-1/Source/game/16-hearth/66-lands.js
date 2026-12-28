// ============================================================
//  THE HEARTH: the lie of the land.
//    mountains   where the country is bare rock, mountains stand. Along the rock's southern edge a range rises, as tall
//                as the rock behind it is deep, so that whatever lies behind a mountain is hidden by it; and they stand
//                among everything else, nearer things in front of them. Rock is still never walked on
//    the cold    the northernmost regions lie under snow: white ground, frosted water, snowy pines in place of the
//                broadleaf, snow for rain (65-weather.js), polar bears where brown bears would be
//    lakes       a town begun from now on (HS.v27) has lakes in its country as well as its rivers
//    water       is as deep as it is painted: who walks in stands lower the further in they go, and where it is deep the
//                warden swims, slowly, with nothing in hand, for a little breath. Still, a swimmer sinks, and once the
//                water has closed over their head they drown; SPACE treads water
//  An older town's country is laid out exactly as it was (lakes come only with a new one); the mountains, the snow and
//  the swimming are how any country is shown and walked, and move nothing in it.
// ============================================================
const HSNOWY = 65536;   // (a thing out in the country whose seed is past this is its own picture under snow)
const HSWIM = { in: false, sink: 0, me: false, dr: 0, k: 0, d: 0, tread: 0, t: 0, wet: 0 };
const HMT = { key: '', ch: new Map(), spr: new Map(), made: 0 };

// ---------------- the cold north ----------------
// how cold a point is (0 to 1), in the country's own pixels: the regions of the top row are, their southern edge wandering
function hColdPx(lx, ly) {
  const e = HREG.h + 40; if (ly > e + 170) return 0;
  return clamp((e + sin(lx * .0031 + 1.3) * 90 + sin(lx * .0087 + 4.1) * 50 + sin(lx * .021 + .7) * 18 - ly) / 140, 0, 1);
}
function hColdAt(x, y) { return HC.k ? hColdPx(x - HC.x0, y - HC.y0) : 0; }
// the ground under snow, for the painter (10-country.js): c is what it would be; what comes back is used at once
const HSNOW = { o: [0, 0, 0], SN: null, SL: [124, 118, 116] };
function hSnowCol(c, k, water, rk, road, sp, n) {
  const o = HSNOW.o, SN = HSNOW.SN || (HSNOW.SN = ['#9aa8bd', '#b3c0d2', '#c9d4e2', '#dce4ee', '#ecf1f7', '#f8fbfd'].map(hRgb));
  if (water) { const t = .4 * k; o[0] = c[0] + (196 - c[0]) * t; o[1] = c[1] + (218 - c[1]) * t; o[2] = c[2] + (236 - c[2]) * t; return o; }
  if (k + (sp - .5) * .35 + (n - .5) * .5 < .45) return c;   // (thin and patchy where the cold gives out)
  if (road) { const q = sp < .6 ? SN[1] : HSNOW.SL; o[0] = (c[0] + q[0]) / 2; o[1] = (c[1] + q[1]) / 2; o[2] = (c[2] + q[2]) / 2; return o; }
  if (rk) return sp > .4 ? SN[sp > .8 ? 4 : 2] : c;
  const t = n + (sp - .5) * .3; return SN[t < .3 ? 1 : t < .45 ? 2 : t < .62 ? 3 : t < .8 ? 4 : 5];
}
// a picture of something that grows, with snow lying along its tops and the rest of it frosted
function hSnowyOf(s) {
  const w = s.cv.width, h = s.cv.height, m = mk(w, h), g = m[1]; g.drawImage(s.cv, 0, 0); const img = g.getImageData(0, 0, w, h), a = img.data, W4 = w * 4;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const o = y * W4 + x * 4; if (a[o + 3] < 128) continue; const u1 = y > 0 ? a[o - W4 + 3] : 0, u2 = y > 1 ? a[o - 2 * W4 + 3] : 0, u3 = y > 2 ? a[o - 3 * W4 + 3] : 0;
    if (u1 < 128) continue;   // (the outline along the top is kept)
    if (u2 < 128) { a[o] = 244; a[o + 1] = 247; a[o + 2] = 252; } else if (u3 < 128 && hh(x, y, 5) < .6) { a[o] = 206; a[o + 1] = 218; a[o + 2] = 232; } else { a[o] = a[o] * .82 + 34; a[o + 1] = a[o + 1] * .82 + 38; a[o + 2] = a[o + 2] * .82 + 48; }
  }
  g.putImageData(img, 0, 0); return Object.assign({}, s, { cv: m[0] });
}
// in the cold, what grows is pine and fir, under snow (10-country.js hThings asks of each square of the country)
function hThingsCold(list) {
  for (const t of list) {
    if (t[2] !== 'wild' || t[4] >= HSNOWY) continue; const k = hColdAt(t[1], t[0]); if (k <= 0 || k < .35 + hh(t[1], t[0], 7) * .4) continue;
    const v = t[3]; if (v === 2 || v === 4 || v === 5) t[3] = 3; else if (v === 13 || v === 14) t[3] = 12; t[4] += HSNOWY;
  }
}

// ---------------- mountains ----------------
// the mountains of the whole country, each kept with the square of ground its foot is in: [foot y, x, width, height,
// seed, cold]. Along each stretch of the rock's southern edge stands a range, a broad peak to every three or four tiles
// of it, overlapping, reaching only a little past the stretch's ends, each about as tall as the rock behind it is deep
// (so that the rock is hidden), and never much taller than it is wide
function hMountMake() {
  const C = HC; if (HMT.key === C.key) return; HMT.key = C.key; HMT.ch.clear();
  const tw = C.tw, th = C.th, up = new Uint16Array(tw * th), rk = o => C.k[o] === HK.rock, face = o => rk(o) && (o + tw >= tw * th || !rk(o + tw));
  for (let j = 0; j < th; j++) for (let i = 0; i < tw; i++) { const o = j * tw + i; if (rk(o)) up[o] = 1 + (j ? up[o - tw] : 0); }
  const r16 = v => round(v / 16) * 16;
  for (let j = 0; j < th; j++) for (let i = 0; i < tw; i++) {
    if (!face(j * tw + i) || (i && face(j * tw + i - 1))) continue; let e = i; while (e + 1 < tw && face(j * tw + e + 1)) e++;
    const n = e - i + 1, x0 = i * 16, span = n * 16, k = max(1, round(n / 3.5));
    for (let p = 0; p < k; p++) {
      const cx = x0 + span * (p + .5) / k + (k > 1 ? (hh(i + p, j, 84) - .5) * 12 : 0), h1 = hh(i + p, j, 82), h2 = hh(i + p, j, 83), room = min(p === 0 ? cx - x0 + 16 : 1e9, p === k - 1 ? x0 + span - cx + 16 : 1e9) * 2;
      let w = clamp(r16(span / k * 2), 48, 192), D = 1; for (let tx = max(0, floor((cx - w / 2) / 16)); tx <= min(tw - 1, floor((cx + w / 2) / 16)); tx++) { const o = j * tw + tx; if (rk(o)) D = max(D, up[o]); }
      const want = (min(D, 18) * 16 + 14) * (.85 + h2 * .3); w = clamp(max(w, r16(want / 1.2)), 32, min(192, max(32, floor(room / 16) * 16)));
      const H = clamp(round(min(want, w * 1.35) / 8) * 8, 24, 320), fy = C.y0 + j * 16 + 16, key = floor((j * 16 + 16) / 256) * 64 + floor(cx / 256);
      let L = HMT.ch.get(key); if (!L) HMT.ch.set(key, L = []); L.push([fy, round(C.x0 + cx), w, H, ((h1 * 997) | 0) % 6, hColdPx(cx, j * 16) > .5 ? 1 : 0]);
    }
  }
}
function hMountChunk(cx, cy) { hMountMake(); return HMT.ch.get(cy * 64 + cx) || []; }
// those in view, each among everything else by where its foot is (14-view.js). A mountain's top can be far above its
// foot, so those whose feet are well below the view are looked at too
function hMountList(list, x0, x1, y0, y1) {
  const C = HC; if (!C.k) return; HMT.made = 0;
  const i0 = max(0, floor((x0 - 60 - C.x0) / 256)), i1 = min((C.W >> 8) - 1, floor((x1 + 60 - C.x0) / 256)), j0 = max(0, floor((y0 - C.y0) / 256)), j1 = min((C.H >> 8) - 1, floor((y1 + 330 - C.y0) / 256));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) for (const m of hMountChunk(i, j)) {
    const hw = m[2] >> 1; if (m[1] + hw < x0 || m[1] - hw > x1 || m[0] < y0 || m[0] - m[3] > y1) continue;
    list.push([m[0], 2, () => { const s = hMountSpr(m[2], m[3], m[4], m[5]); if (s) ctx.drawImage(s, m[1] - hw, m[0] - m[3]); }]);
  }
}
const HMT_RK = ['#1c1922', '#29252f', '#37323d', '#46404c', '#57505d', '#6a626e', '#7f7682'].map(hRgb), HMT_SN = ['#8d9cb2', '#aebbcf', '#cad5e3', '#e2e9f2', '#f6f9fc'].map(hRgb);
// the picture of one: a main peak and two or three lower shoulders, each a sharp ridge, the skyline jagged and falling
// away to nothing at either side (where the next takes over, or the land). Each ridge's west face is lit and its east
// face in shadow, the crest between them catching the light; gullies run down both faces; scree and shadow at its foot;
// snow on its heights (on all but its foot, in the cold). A few are made a frame at most: until then the rock under it shows
function hMountSpr(w, H, sd, cold) {
  const key = w + ':' + H + ':' + sd + ':' + cold; let s = HMT.spr.get(key); if (s) return s; if (HMT.made++ > 3) return null; if (HMT.spr.size > 150) HMT.spr.clear();
  const R = mulberry32(sd * 7919 + H * 131 + w * 17 + cold), m = mk(w, H), g = m[1], img = g.createImageData(w, H), a = img.data, top = new Float32Array(w), who = new Int8Array(w);
  const rid = [{ c: .36 + R() * .28, h: 1, s: .46 + R() * .1, sl: (R() - .5) * .7 }]; for (let k = 0, n = 2 + ((R() * 2) | 0); k < n; k++) rid.push({ c: .12 + R() * .76, h: .42 + R() * .36, s: .2 + R() * .18, sl: (R() - .5) * .7 });   // (sl: how the crest runs down from the peak)
  const f1 = R() * 6, f2 = R() * 6;
  for (let x = 0; x < w; x++) {
    const u = (x + .5) / w; let best = 0, bi = 0; for (let k = 0; k < rid.length; k++) { const r = rid[k], v = r.h * (1 - abs(u - r.c) / r.s); if (v > best) { best = v; bi = k; } }
    const edge = min(1, min(u, 1 - u) * 5), jag = sin(x * .9 + f1) * .6 + sin(x * 2.3 + f2) * .4;
    top[x] = clamp(H - best * edge * (H - 3) - jag * min(3, best * 8), 1, H - 1); who[x] = bi;
  }
  // (the gullies: lines down each face from near its crest, leaning away from it)
  const gul = new Uint8Array(w * H); for (const r of rid) for (let q = 0, nq = 2 + ((R() * 3) | 0); q < nq; q++) {
    const side = R() < .5 ? -1 : 1; let x = r.c * w + side * (2 + R() * r.s * w * .5), y = H - r.h * (H - 3) * (1 - abs(x / w - r.c) / r.s) + 3, lean = side * (.25 + R() * .35);
    for (let st = 0, len = H * (.25 + R() * .4); st < len; st++) { const X = round(x), Y = round(y); if (X >= 0 && X < w && Y >= 0 && Y < H) gul[Y * w + X] = side > 0 ? 1 : 2; x += lean + (R() - .5) * .6; y += 1; }
  }
  const snow = cold ? H * .3 : H >= 140 ? H * .58 : 1e9;
  for (let x = 0; x < w; x++) {
    const tp = top[x], r = rid[who[x]], pkY = H - r.h * (H - 3), sn = snow + 6 * sin(x * .31 + f1) + 4 * hh(x, sd, 9);
    for (let y = ceil(tp); y < H; y++) {
      const o = (y * w + x) * 4, d = y - tp, ht = H - y, gq = gul[y * w + x], cx = r.c * w + (y - pkY) * r.sl + sin(y * .13 + f1) * 1.4, lit = x < cx - .5, crest = lit && x > cx - 2; let c;
      if (d < 1) c = HMT_RK[0];   // (its outline against the sky, and against the next)
      else if (ht > sn || (gq && ht > sn - 14 && hh(x, y, 21) < .7)) c = HMT_SN[clamp((lit ? 4 : 2) - (gq ? 1 : 0) - (d > 30 && !lit ? 1 : 0), 0, 4)];   // (snow, and down the gullies a little way)
      else {
        let i = lit ? 4 : 2; if (crest) i = 5; if (d < 3 && lit) i++; if (gq) i -= lit ? 2 : 1; else if (x > 0 && gul[y * w + x - 1] && lit) i++;
        if (ht < 26 && hh(x, y, 23) < (26 - ht) / 30) i--; if (ht < 7) i--; if (hh(x, y, 17) > .96) i += lit ? 1 : -1; if (ht < 12 && hh(x, y, 19) > .88) i = 5;   // (darker toward its foot, unevenly, and the scree there)
        c = HMT_RK[clamp(i, 1, 6)];
      }
      a[o] = c[0]; a[o + 1] = c[1]; a[o + 2] = c[2]; a[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0); s = m[0]; HMT.spr.set(key, s); return s;
}

// ---------------- lakes ----------------
// (a new town's country: a lake or two in most regions, more in the fens, none over a road, a place or the town. Its own
// hand, so that everything laid out before it is as it would have been; 10-country.js hCountryMake asks, before the tiles are read)
function hLakesMake(LW, th) {
  const C = HC, R = mulberry32((SEED ^ 0x4c414b45) | 0), fm = C.fm, P = { vale: .5, wood: .6, moor: .55, fen: .9, crag: .35, ash: .2 };
  for (const reg of C.regs) {
    if (reg.home) continue; const n = R() < (P[reg.bio] || .4) ? (R() < .35 ? 2 : 1) : 0;
    for (let k = 0; k < n; k++) {
      const r = 60 + R() * 90, x = reg.x - C.x0 + 200 + R() * (HREG.w - 400), y = reg.y - C.y0 + 180 + R() * (HREG.h - 360), sq = .7 + R() * .6, ph = R() * 6;
      if (C.sites.some(s => hypot(s.x - C.x0 - x, s.y - C.y0 - y) < s.r + r * 1.3 + 50) || hInTown(x - C.W / 2, y + C.y0)) continue;
      let road = false; for (let q = 0; q < 16 && !road; q++) { const an = q / 16 * TAU, rr = q & 1 ? r * 1.3 : r * .6; if (hMapAt(C.rd, clamp(x + cos(an) * rr, 0, C.W - 1), clamp(y + sin(an) * rr * sq, 0, C.H - 1)) < 250) road = true; } if (road || hMapAt(C.rd, x, y) < 250) continue;
      const i0 = max(0, floor((x - r * 1.6) / 16)), i1 = min(LW - 1, ceil((x + r * 1.6) / 16)), j0 = max(0, floor((y - r * 1.6) / 16)), j1 = min(th, ceil((y + r * 1.6) / 16));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = i * 16 - x, dy = (j * 16 - y) / sq, d = hypot(dx, dy) / (1 + .18 * sin(atan2(dy, dx) * 3 + ph)), o = j * LW + i; fm[o] = max(fm[o], lerp(HPOOL + 1.4, fm[o], hSm(r * .62, r * 1.2, d))); }
    }
  }
}

// ---------------- water: wading and swimming ----------------
// Water is as deep as it is painted (10-country.js hDepthAt): nothing at its edge, and more with every step in. Whoever
// walks into it stands lower in it the further in they go: anyone at its margins, and the warden, who alone goes on to
// where it is deep. From there (BALANCE_CONFIG.water.deep) they swim: slowly, with nothing in hand, for a little breath,
// less than running takes; with none left, slower still. A swimmer who stops sinks, and once the water has closed over
// their head they drown; SPACE held keeps them where they are, treading water, for a little more breath than swimming,
// while they have any.
// (HSWIM, your own warden: in, swimming; k, how far in they stand, 0 dry to 1 swimming; d, the depth under them; sink,
// how far under a swimmer has gone; tread, treading water; t, ticks swum)
const hWetK = d => d > 0 ? min(1, d / BALANCE_CONFIG.water.deep) : 0;
// who is in the water, and how (null: on dry ground). Your own warden and those you share a town with as the last tick
// found them, by the same rule in every game (whether they drown is for their own game to say); anyone else by where they
// stand, and never past the waist: they do not swim, and the deep holds them back
const HWADE = { in: false, sink: 0, k: 0, tread: 0 };
function hSwimOf(u) {
  if (u === HU.cmd) return HSWIM.k > 0 ? HSWIM : null; if (u.coW) return u.sw && u.sw.k > 0 ? u.sw : null;
  if (u.fly || u.dead || u.st === 'down') return null; const k = hWetK(hDepthAt(u.x, u.y)); if (k <= 0) return null; HWADE.k = min(k, BALANCE_CONFIG.water.waist); return HWADE;
}
// (where they stand now: W.k; whether they have just walked in, far enough to be heard to; whether they swim. Once
// swimming, they swim until the water is a little shallower than where it began: nobody is in and out of it along a line)
function hSwimStep(W, k) { const K = BALANCE_CONFIG.water; let in0 = 0; W.k = k; if (k <= 0) W.wet = 0; else if (!W.wet && k > K.wet) { W.wet = 1; in0 = 1; } return [W.in ? k >= K.out : k >= 1, in0]; }
function hSwimSee(u) {
  const W = u.sw || (u.sw = { in: false, sink: 0, k: 0, tread: 0, wet: 0 }), [sw, in0] = hSwimStep(W, u.st !== 'down' && !u.dead ? hWetK(hDepthAt(u.x, u.y)) : 0), mv = u.moving > .15 * BALANCE_CONFIG.arms.load.least, on = u.onScreen;
  if (!sw) { if (on) { if (W.in) sfx('swimout', 0); else if (in0) sfx('wadein', 400); } W.in = false; W.sink = 0; W.tread = 0; return; }
  if (!W.in) { W.in = true; W.sink = .1; if (on) sfx('swim', 0); }
  W.tread = u.trd && !mv ? 1 : 0; W.sink = clamp(W.sink + (mv ? -.012 : W.tread ? -.02 : 1 / BALANCE_CONFIG.water.sink), 0, .95); if (on && HU.t % 40 === 20) { if (mv) sfx('stroke', 0); else if (W.tread) sfx('tread', 0); }
}
// (water thrown up about someone going in or coming out)
function hSwimDrops(u, n) { for (let i = 0; i < n; i++) hFx('chip', u.x + frand(-5, 5), u.y - 1, { life: 14 + floor(frand(8)), vx: frand(-.45, .45), vy: -frand(.7, 1.3), fl: u.y, col: '#e4f1f8', c2: '#a9d2de' }); }
// (a tick: on dry ground, wading, or swimming. A swimmer: moving, afloat; treading water, afloat; still, sinking; under, drowned)
function hLandsTick() {
  for (const w of hCoWardens()) hSwimSee(w.u);
  const u = HU.cmd, W = HSWIM, K = BALANCE_CONFIG.water; if (!u || u.dead || u.st === 'down' || HWD.fall) { W.in = false; W.sink = 0; W.k = 0; W.d = 0; W.tread = 0; W.wet = 0; return; }
  const d = W.d = hDepthAt(u.x, u.y), [sw, in0] = hSwimStep(W, hWetK(d));
  if (!sw) {   // (dry, or wading: on their feet)
    if (W.in) { sfx('swimout', 0); hSwimDrops(u, 5); } else if (in0) { sfx('wadein', 400); hSwimDrops(u, 3); }
    W.in = false; W.sink = 0; W.tread = 0; return;
  }
  if (!W.in) { W.in = true; W.sink = .1; W.t = 0; sfx('swim', 0); hSwimDrops(u, 7); }
  const mv = u.moving > .15 * hWeightK(), tread = !mv && !!keys.Space && u.stam > 0 && !UI.open; W.t++; W.tread = tread ? 1 : 0; HWD.spent = HU.t;   // (no breath comes back in the water. Whoever carries a lot gets on more slowly, and is a swimmer all the same: 96-arms.js)
  if (!mv && keys.Space && u.stam <= 0) HFEEL.noBreath = G.time;   // (no breath left to tread water on: the bar says so)
  if (mv) { W.sink = max(0, W.sink - .012); u.stam = max(0, u.stam - K.swim); if (W.t % 34 === 0) sfx(W.t % 68 ? 'stroke' : 'stroke2', 0); }
  else if (tread) { W.sink = max(0, W.sink - .02); u.stam = max(0, u.stam - K.tread); u.walk += .09; if (W.t % 44 === 0) sfx('tread', 0); }
  else W.sink += 1 / K.sink;
  if (W.sink >= 1) { W.sink = 1; if (hWxHarm(u)) hWound(u, u.hp + 999, null, 'drown'); }
}
// someone in the water: only what is above it is seen, lower the further in they stand and the deeper a swimmer has
// sunk, with rings round them; treading water, they rise and fall (13-figures.js hUnitDraw asks)
function hSwimDraw(c, u, x, y, ghost, W) {
  if (!W) W = hSwimOf(u) || HSWIM; const k = W.k, bob = W.tread ? sin(HU.t * .17) * 1.5 : 0, dip = round(8 * k + W.sink * 20 + bob), X = round(x), wl = round(y) - round(5 * k);
  c.save(); c.beginPath(); c.rect(X - 48, wl - 96, 96, 96); c.clip(); HSWIM.dr = W.tread ? 2 : 1; try { hUnitDraw(c, u, x, y + dip, ghost); } finally { HSWIM.dr = 0; } c.restore();   // (dr 2: treading water, 13-figures.js hFrameOf)
  if (ghost || k < .2) return; const q = .5 + .5 * sin(HU.t * (W.tread ? .24 : .15)), a = min(1, (k - .2) * 2.5), w = round(7 * (.5 + .5 * k));
  c.fillStyle = 'rgba(205,228,242,' + (.6 * a).toFixed(2) + ')'; c.fillRect(X - w - round(q * 2), wl, w * 2 + round(q * 4), 1); c.fillStyle = 'rgba(205,228,242,' + (.28 * a).toFixed(2) + ')'; c.fillRect(X - w - 4 - round(q * 3), wl + 2, w * 2 + 8 + round(q * 6), 1);
}
Object.assign(SFX, {
  swim() { noise(.22, .07, 900, 300, .6, 'lowpass'); noise(.12, .04, 2400, 1200, .9, 'bandpass', .05); },   // (in to the neck: a plunge)
  wadein() { noise(.16, .035, 1500, 700, .7); noise(.1, .02, 2600, 1500, .9, 'bandpass', .06); },   // (a foot into the shallows)
  footwade() { const k = 1 + (Math.random() - .5) * .3; noise(.13, .03, 1300 * k, 600, .8); noise(.08, .016, 2800 * k, 1700, 1, 'bandpass', .05); },   // (wading: each step through the water)
  stroke() { noise(.2, .04, 700, 320, .7, 'lowpass'); noise(.14, .022, 2000, 1100, .9, 'bandpass', .09); },   // (an arm through the water...)
  stroke2() { noise(.22, .036, 600, 280, .7, 'lowpass'); noise(.12, .024, 2300, 1300, .9, 'bandpass', .11); },   // (...and the other)
  tread() { noise(.26, .026, 520, 300, .8, 'lowpass', 0, .08); noise(.1, .014, 1900, 1200, 1, 'bandpass', .12); },   // (treading water: a soft paddling)
  swimout() { noise(.2, .04, 1100, 500, .7); for (let i = 0; i < 4; i++) noise(.05, .016, 3000 + i * 300, 2000, 2, 'bandpass', .12 + i * .07); }   // (out of it, and the water running off)
});

// ---------------- the polar bear ----------------
HBEAST.pbear = Object.assign({}, HBEAST.bear, { len: 23, col: ['#8e99a8', '#c6d0db', '#e4ebf1', '#fbfdff'] });
HBST.pbear = Object.assign({}, HBST.bear, { hp: 230, mass: 2.8 });   // (bigger than the brown bear, and harder to put down)
HPOW.pbear = 4;
