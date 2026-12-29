// ============================================================
//  THE HEARTH: the fire while a world is made or opened.
//  From the press of PLAY until you stand in the world there is one thing on the screen: a fire coming to life in the dark.
//  It begins as a spark that all but dies, catches, grows with the work, draws one breath and goes up with a soft poof: the
//  view opens where it was, and you are there. How it comes to life is another every time: twelve ways that differ in kind
//  (WAY, in hBlazeEngine), and no two of one kind alike, for the wind, the wood, the number and the places of its first
//  flames and its temper are all left to chance.
//  Making a world holds the page still for a second or two, and a page that stands still can draw nothing. So the fire burns
//  in a thread of its own, on a canvas laid over the game's, and never stops for the work.
//    hBlazeLight    lights it                          hBlazeWait    the work begins once the fire is seen to burn
//    hBlazeAt       how far the work has come          hBlazeFrame   each frame until you stand in the world
//    hBlazeEngine   the fire itself: air, heat, wood, sparks, smoke        hBlazeWork    what runs it, in its own thread
//  Its numbers: BALANCE_CONFIG.blaze. Tests open towns by the hundred: a browser driven by a program gets no fire, and opens
//  as quickly as ever (tests/hearth/blaze.py asks for one: window.EW_BLAZE = 1, or the name of a way, set before the page)
// ============================================================
const HBLAZE = { on: 0, me: null, el: null, tell: null, end: null, t0: 0, up: 0, seen: 0, p: 0, play: 0, n: 0, quick: 0, last: 0, done: 0, iw: 0, ih: 0, page: 0, way: '', past: null, snd: null, log: [] };   // (on: 1 it burns and covers the game, 2 the view opens and the game goes on; play: when the world was there, and then when it went up; page: no thread may be had here, so it burns on the page)

// ---------------- the page's part ----------------
// is there to be one? (not in a browser driven by a program, unless it asks; nor on a page nobody is looking at)
function hBlazeWanted() { const t = window.EW_BLAZE; return !document.hidden && (t === undefined ? !navigator.webdriver : !!t); }
// which way this one comes to life: by chance, but never one of the last few (they are kept on the device)
function hBlazePick() {
  const H = HBLAZE, B = BALANCE_CONFIG.blaze, all = Object.keys(B.ways).filter(k => B.ways[k] > 0); if (!H.past) { try { H.past = JSON.parse(LS.get('ew2.blaze') || '[]'); } catch (e) { } if (!Array.isArray(H.past)) H.past = []; }
  const late = H.past.slice(0, max(0, min(B.rest, all.length - 1))), free = all.filter(k => !late.includes(k)); let q = 0, way = free[0]; for (const k of free) q += B.ways[k]; q *= Math.random(); for (const k of free) { way = k; if ((q -= B.ways[k]) < 0) break; }
  H.past = [way, ...H.past].slice(0, 12); LS.set('ew2.blaze', JSON.stringify(H.past)); return way;
}
// lit: a small canvas over the whole of the game's, and a thread that draws on it. Nothing happens if one burns already.
// back: this page had the same town open a moment ago (the line to a friend broke, say, and is found again): it burns hurried
function hBlazeLight(back) {
  const H = HBLAZE, B = BALANCE_CONFIG.blaze; if (H.on || !hBlazeWanted()) return;
  const Z = max(1, round(min(VS.H / 216, VS.W / 124))), w = ceil(VS.W / Z), h = ceil(VS.H / Z), z = Z * (VS.css || 1), el = document.createElement('canvas'), me = {}, hear = m => { if (H.me === me) hBlazeHear(m); };
  const page = () => { if (H.me !== me) return; const none = !H.up && !H.page; hBlazeOut(1); if (none) { H.page = 1; if (G.state === 'loading') hBlazeLight(back); } };   // (the thread would not start, or may not draw: from now on it burns on the page)
  const way = typeof window.EW_BLAZE === 'string' ? window.EW_BLAZE : hBlazePick(), o = { w, h, way, seed: Math.random() * 4e9 >>> 0, grow: B.grow, open: B.open * (calmOn() ? 2 : 1), calm: calmOn(), few: fxPlain() || mobileDevice, hurry: B.hurry, late: B.late };
  el.id = 'blaze'; el.width = w; el.height = h; el.style.cssText = 'position:fixed;left:0;top:0;z-index:6;pointer-events:none;width:' + w * z + 'px;height:' + h * z + 'px'; document.body.appendChild(el);   // (over the game's own boxes for a code too: they are at 5, 12-playing-together/1-co-op.js domBox)
  Object.assign(H, { on: 1, me, el, tell: null, end: null, t0: performance.now(), up: 0, seen: 0, p: 0, play: 0, n: 0, quick: 0, last: 0, done: 0, iw: innerWidth, ih: innerHeight, way, log: [] });
  let wk = null, url = ''; try { if (typeof Worker === 'function' && typeof OffscreenCanvas === 'function' && el.transferControlToOffscreen && !H.page && !window.EW_BLAZE_PAGE) { url = URL.createObjectURL(new Blob(["'use strict';const hBlazeEngine=" + hBlazeEngine + ';(' + hBlazeWork + ')(self,hBlazeEngine)'], { type: 'text/javascript' })); wk = new Worker(url); } } catch (e) { wk = null; }
  try {
    if (wk) { H.end = () => { wk.terminate(); URL.revokeObjectURL(url); }; H.tell = m => wk.postMessage(m); wk.onerror = page; wk.onmessage = ev => ev.data[0] === 'no' ? page() : hear(ev.data); const off = el.transferControlToOffscreen(); wk.postMessage({ cv: off, o }, [off]); }
    else { const pg = { postMessage: hear, requestAnimationFrame: f => requestAnimationFrame(f), onmessage: null }; hBlazeWork(pg, hBlazeEngine); H.tell = m => pg.onmessage({ data: m }); H.end = () => pg.onmessage({ data: { out: 1 } }); H.tell({ cv: el, o }); }   // (a browser too old for it: the same fire on the page itself, which stands still while the page does)
  } catch (e) { hBlazeOut(1); return; }
  if (H.on) hBlazeVoice(); if (back && H.tell) H.tell({ hurry: 1 });   // (on: a page that may not draw either has put it out by now, and no sound is begun that nothing would end)
}
// what the fire says: it is up; it draws breath (the poof is half a second off); it goes up; it is over
function hBlazeHear(m) {
  const H = HBLAZE, k = m[0]; if (!H.on) return; H.log.push(m); if (H.log.length > 80) H.log.shift();
  if (k === 'up') H.up = performance.now(); else if (k === 'breath') hBlazePoof(); else if (k === 'puff') { if (Date.now() - m[1] < 150) hBlazePuff(m[2]); }
  else if (k === 'burst') { H.on = 2; H.play = performance.now(); endTick(); }   // (the game goes on from here; nothing pressed meanwhile counts, 14-main/1-main.js)
  else if (k === 'gone' || k === 'no') hBlazeOut(1);
}
// put out: at once, or faded over a moment (the line to a friend is gone, a save that cannot be read)
function hBlazeOut(now) {
  const H = HBLAZE, { el, end } = H; if (!H.on) return; Object.assign(H, { on: 0, me: null, el: null, tell: null, end: null }); hBlazeHush();
  if (el) { if (now) el.remove(); else { el.style.transition = 'opacity .25s'; el.style.opacity = 0; setTimeout(() => el.remove(), 300); } } if (end) setTimeout(end, now ? 0 : 320);
}
// the work that holds the page still begins once the fire is seen to burn: a canvas a thread draws on shows only when the page
// has had a few frames of its own to put it up, and after that it needs the page no more. Without a fire: after so many ms, as
// it always was
function hBlazeWait(fn, ms) {
  if (HBLAZE.on !== 1) { setTimeout(fn, ms); return; } const t0 = performance.now(), [least, most] = BALANCE_CONFIG.blaze.wait;
  const look = () => { const H = HBLAZE, now = performance.now(); if (H.on === 1 && now - t0 < most * 1000 && !(H.seen > 3 && now - H.up > least * 1000)) { setTimeout(look, 15); return; } try { fn(); } catch (e) { hBlazeOut(1); throw e; } }; setTimeout(look, 15);
}
// the work has come so far (0 to 1). Said from the middle of it too: the thread hears it while the page stands still
function hBlazeAt(p) { const H = HBLAZE; if (H.on !== 1 || p <= H.p) return; H.p = p; H.tell({ p }); hBlazeVoice(); }
// each frame of the game's while it burns: true, and the game waits. Once the world is made it is drawn behind the fire until
// two frames running come quickly, so that what a first look at a town costs is paid before the view opens on it
function hBlazeFrame() {
  const H = HBLAZE, now = performance.now(), dt = now - H.last; H.last = now; if (H.on !== 1) { if (now - H.play > 5000) hBlazeOut(1); return false; }   // (gone up: the thread takes it away itself. Should it die in the middle of that, nothing is left lying over the game)
  if (H.iw !== innerWidth || H.ih !== innerHeight) { H.iw = innerWidth; H.ih = innerHeight; Object.assign(H.el.style, { width: '100vw', height: '100%', objectFit: 'cover' }); }   // (a phone turned round: the same picture, made to cover it)
  if (G.state === 'loading') { if (H.up) H.seen++; rainSound(); hNatSound(); domSweep(); syncMobileControls(); hBlazeVoice(); return true; }   // (the wind of the home page dies away meanwhile, and a box for a code or a phone's buttons are put away, as at the end of any frame)
  if (G.state !== 'play' || (H.play && now - H.play > (H.up ? 9000 : 1500))) { hBlazeOut(); return false; }   // (nor is one waited for that never came up, or that says no more)
  if (!H.play) { H.play = now; if (netGuest() && HU.cmd) hGrace(BALANCE_CONFIG.blaze.grace); }   // (a friend's warden stands already in a town that goes on: nothing there can hurt them until they see it, nor for a moment after. The moment is counted in ticks, and those begin when the view opens. 64-waking.js, 98-together.js)
  hBlazeVoice(); if (H.done) return true;
  if (++H.n === 2) safeTick(); hearthRenderOver(1); H.quick = dt < max(34, 1500 / (hFpsCap() || 60)) ? H.quick + 1 : 0; if ((H.n > 3 && H.quick > 1) || (H.n > 1 && performance.now() - H.play > BALANCE_CONFIG.blaze.settle * 1000)) { H.done = 1; hBlazeAt(1); } return true;
}
// what is pressed meanwhile goes no further: a key, a click or a touch only hurries the fire, once there is a world behind it
function hBlazeEar(e) {
  const H = HBLAZE; if (H.on !== 1) return; e.stopImmediatePropagation(); if (e.type === 'wheel') { e.preventDefault(); return; }   // (as the game's own wheel does, which is not asked now: or Ctrl and the wheel, or two fingers, would make the whole page larger)
  if (e.type === 'keydown') { if (e.ctrlKey || e.metaKey || e.altKey || /^F\d/.test(e.code)) return; e.preventDefault(); if (e.repeat) return; keys[e.code] = true; }   // (a key still held when the view opens counts from then on)
  if (performance.now() - H.t0 > 600 && H.tell) H.tell({ hurry: 1 });
}
for (const k of ['keydown', 'pointerdown', 'mousedown', 'touchstart', 'wheel']) addEventListener(k, hBlazeEar, { capture: true, passive: k !== 'keydown' && k !== 'wheel' });

// ---------------- its voice ----------------
// All of it noise, as every fire's here: a low breath that swells as it grows, and the crackle, thicker and louder. It is laid
// out ahead on the sound card's own clock, for while the world is made nothing on the page can ask for a sound
function hBlazeHeard() { return !!(AC && master && noiseBuf && !muted && AC.state === 'running' && BALANCE_CONFIG.blaze.loud > 0); }
function hBlazeVoice(ahead = 1.8) {
  const H = HBLAZE, B = BALANCE_CONFIG.blaze, rn = Math.random; if (!hBlazeHeard()) return; const now = AC.currentTime; let S = H.snd;
  if (!S) { const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(), out = AC.createGain(); s.buffer = noiseBuf; s.loop = true; f.type = 'lowpass'; f.Q.value = .5; f.frequency.value = 150; g.gain.value = 0; f.frequency.setValueAtTime(150, now); g.gain.setValueAtTime(0, now); s.connect(f); f.connect(g); g.connect(out); out.connect(master); s.start(0, rn()); S = H.snd = { s, f, g, out, t0: now, to: now + .05 }; }
  if (S.end) return; const m = master; master = S.out;   // (through a gain of its own, shut when it goes out: as 99-members.js does)
  try {
    let t = max(S.to, now + .02); for (; t < now + ahead; t += .07 + rn() * .09) {
      const a = min((t - S.t0) / B.grow, .4 + .6 * H.p, 1), v = B.loud * (.25 + .75 * a), d = t - now; S.g.gain.linearRampToValueAtTime(B.loud * .05 * a * (.6 + rn() * .8), t); S.f.frequency.linearRampToValueAtTime(150 + 260 * a * (.7 + rn() * .6), t);
      if (rn() < .12 + .5 * a) for (let i = 0, n = 1 + ((rn() * (1 + 3 * a)) | 0), q = d; i < n; i++, q += .02 + rn() * .07) noise(.008 + rn() * .022, v * (.025 + rn() * .05), 2300 + rn() * 2600, 1300, 2.2, 'bandpass', q);
      if (rn() < .05 * a) noise(.11, v * .08, 430, 170, 1, 'lowpass', d);
    } S.to = t;
  } finally { master = m; }
}
// it draws in its breath, swells and goes up: a hush, a soft rush of air, a thump without an edge, the last sparks snapping
function hBlazePoof() {
  const S = HBLAZE.snd, L = BALANCE_CONFIG.blaze.loud, rn = Math.random; if (!S || !hBlazeHeard()) return; const now = AC.currentTime, g = S.g.gain, f = S.f.frequency, a = S.out.gain; S.end = 1; a.setTargetAtTime(.2, now, .06); a.setTargetAtTime(1, now + .3, .08);
  g.cancelScheduledValues(now); f.cancelScheduledValues(now); g.setTargetAtTime(.012 * L, now, .07); f.setTargetAtTime(160, now, .08); g.setTargetAtTime(.1 * L, now + .26, .1); f.setTargetAtTime(800, now + .26, .13); g.setTargetAtTime(0, now + .62, .15);
  noise(.8, .1 * L, 260, 1400, .6, 'bandpass', .4, .18); noise(.4, .2 * L, 150, 46, .8, 'lowpass', .55); noise(1, .03 * L, 1800, 500, .5, 'bandpass', .6, .08);
  for (let i = 0; i < 7; i++) noise(.01 + rn() * .02, L * (.02 + rn() * .04), 2300 + rn() * 2600, 1300, 2.2, 'bandpass', .58 + rn() * .55);
}
function hBlazePuff(v) { if (hBlazeHeard()) noise(.28, .07 * v * BALANCE_CONFIG.blaze.loud, 220, 900, .7, 'bandpass', 0, .1); }   // (a gust, a smoulder that takes, dry leaves going up)
function hBlazeHush() { const S = HBLAZE.snd; HBLAZE.snd = null; if (S && AC) try { const t = AC.currentTime; S.out.gain.cancelScheduledValues(t); S.out.gain.setTargetAtTime(0, t, .1); S.s.stop(t + .8); } catch (e) { } }

// ---------------- what runs it ----------------
// In the thread of its own (or on the page, where a browser has no such thread: g is then a stand-in for one). It hears { cv, o }
// to begin, { p } how far the work is, { hurry } and { out }; it says [what, when, how much, frames drawn so far, how far grown]
function hBlazeWork(g, engine) {
  let c = null, I = null, D = null, e = null, last = 0, acc = 0, gone = 0, was = 0, n = 0, cost = 2, slow = 0; const say = (k, v) => g.postMessage([k, Date.now(), v, n, e ? e.F.g : 0]);
  // (on the screen's own beat; and should that beat stop with the page, by the clock, so that the fire never does)
  const next = () => { let did = 0; const go = () => { if (!did) { did = 1; frame(); } }, raf = g.requestAnimationFrame; if (raf) g.requestAnimationFrame(go); setTimeout(go, raf ? 45 : 16); };
  // (acc: how many steps of a sixtieth of a second are due, so that the air moves as fast on any screen; gone: how long it is since the last of them, which growing goes by)
  function frame() {
    if (!e) return; const now = performance.now(), d = (now - last) * .06; acc += d; gone = Math.min(12, gone + d); if (d > 12) e.F.due += (d - 12) * slow; last = now; const k = Math.min(cost > 9 ? 1 : 3, Math.round(acc)); if (!k) { next(); return; }
    for (let i = 0; i < k; i++) e.step(gone / k); gone = 0; acc = Math.min(.4, acc - k); e.draw(D); c.putImageData(I, 0, 0); cost += ((performance.now() - now) / k - cost) * .1; if (++n === 1) say('up');
    if (e.F.ph !== was) { was = e.F.ph; if (was !== 2) say(was === 1 ? 'breath' : was === 3 ? 'burst' : 'gone'); if (was === 4) { e = null; return; } } if (e.F.say) { say('puff', e.F.say); e.F.say = 0; } next();
  }
  g.onmessage = ev => {
    const m = ev.data; if (m.cv) { c = m.cv.getContext('2d'); if (!c) { say('no'); return; } e = engine(m.o.w, m.o.h, m.o); I = c.createImageData(m.o.w, m.o.h); D = new Uint32Array(I.data.buffer); slow = 1 / (60 * m.o.grow); last = performance.now(); acc = gone = 1; frame(); }
    else if (e) { if (m.p) { e.F.p = Math.max(e.F.p, m.p); say('p', m.p); } if (m.hurry) e.F.hurry = 1; if (m.out) e = null; }
  };
}

// ---------------- the fire itself ----------------
// A small box of air (112 by 136 cells, a cell a pixel of the picture) in which heat rises, whirls and cools, fed from below
// by whatever burns: the flames are not drawn but come of that. Everything it needs is in it and it touches nothing of the
// game or the page, because its text is handed to a thread that has neither. w by h: the picture, o: what is asked of it
function hBlazeEngine(w, h, o) {
  const { abs, min, max, floor, round, ceil, sin, cos, sqrt, exp, PI } = Math, TAU = PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
  const sm = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, f32 = n => new Float32Array(n), u8 = n => new Uint8Array(n);
  let sd = o.seed | 0; const R = () => { sd = sd + 0x6D2B79F5 | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, rr = (a, b) => a + R() * (b - a), pick = L => L[floor(R() * L.length)];
  // (the box, its ground line GY, its floor FL and its middle CX; the air moves on a net half as fine: CW by CH, floor CG)
  const BW = 112, BH = 136, GY = 118, FL = 127, CX = 56, CW = 56, CH = 68, CG = 63, NB = BW * BH, NC = CW * CH;
  let T = f32(NB), T2 = f32(NB), U = f32(NC), V = f32(NC), S = f32(NC), U2 = f32(NC), V2 = f32(NC), S2 = f32(NC);   // (heat; the wind across and down; smoke)
  const P = f32(NC), Q = f32(NC), C = f32(NC), ru = f32(CW), rv = f32(CW), E = f32(NB), H = f32(NB), BK = u8(NB), FR = u8(NB);   // (E: how a bit of wood glows, H: how it ever did; the wood behind the flames, and before them)
  // (a cloudy noise, 64 by 64 and without a seam: what makes every tongue, ember and puff uneven)
  const NT = f32(4096); { const net = n => { const g = f32(n * n); for (let i = 0; i < n * n; i++) g[i] = R(); return (x, y) => { const X = x * n / 64, Y = y * n / 64, i = floor(X), j = floor(Y), u = X - i, v = Y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), q = (p, r) => g[(r % n) * n + p % n]; return lerp(lerp(q(i, j), q(i + 1, j), a), lerp(q(i, j + 1), q(i + 1, j + 1), a), b); }; }, A = net(8), B = net(16), D = net(32); let lo = 9, hi = -9; for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const v = A(x, y) * .5 + B(x, y) * .32 + D(x, y) * .18; NT[y * 64 + x] = v; lo = min(lo, v); hi = max(hi, v); } for (let i = 0; i < 4096; i++) NT[i] = (NT[i] - lo) / (hi - lo); }
  const nz = (x, y) => NT[((y & 63) << 6) + (x & 63)], n1 = (t, row) => { const i = floor(t); return lerp(nz(i, row), nz(i + 1, row), t - i); }, n2 = (x, y) => { const j = floor(y); return lerp(n1(x, j), n1(x, j + 1), y - j); };
  const side = R() < .5 ? -1 : 1, N = [], SP = [];   // (N: what burns; SP: sparks. All in cells from the middle of the ground line)
  // (g: how far grown, p: how far the work is, a: the way's own clock; ph: 0 growing, 1 drawing breath, 2 swelling, 3 gone up, 4 over; the way sets tk, how tall for its size, s, how strong, wind, held, twist, smoke, bite, how torn its tongues are)
  const F = { t: 0, g: 0, a: 0, p: o.p || 0, ph: 0, pt: 0, tk: 1, s: 1, wind: 0, held: 1, twist: 0, smoke: .5, bite: 1.35, light: 0, flash: 0, sum: 0, high: 0, hurry: 0, due: 0, say: 0, g0: 0, veil: 0, curve: rr(1, 1.5), air: rr(-.25, .25), puff: rr(.1, .5), hue: rr(-.08, .06), rows: [floor(R() * 64), floor(R() * 64)] };
  // ---- the wood ----
  const put = (L, x, y, c) => { x = CX + round(x); y = GY + round(y); if (x >= 0 && y >= 0 && x < BW && y < BH) L[y * BW + x] = c; };
  const stick = (x0, y0, x1, y1, r, front) => { const L = front ? FR : BK, dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1, a = floor(R() * 64); for (let y = floor(min(y0, y1) - r - 1); y <= max(y0, y1) + r + 1; y++) for (let x = floor(min(x0, x1) - r - 1); x <= max(x0, x1) + r + 1; x++) { const t = clamp(((x - x0) * dx + (y - y0) * dy) / l2, 0, 1), nx = x - x0 - dx * t, ny = y - y0 - dy * t; if (nx * nx + ny * ny < (r + .35) * (r + .35)) put(L, x, y, clamp(round(3.6 - ny / (r + .5) * 1.7 + nz(x * 2 + a, y * 5 + a) * 1.5), 1, 6)); } };
  const stone = (x, y, r, front) => { for (let j = -ceil(r); j <= r * .8; j++) for (let i = -ceil(r * 1.3); i <= r * 1.3; i++) if (i * i / (r * r * 1.7) + j * j / (r * r * .8) < 1) put(front ? FR : BK, x + i, y + j, 7 + clamp(round(3.2 - (j / r + .3) * 1.9 - i / r * .5 + nz(i + round(x) * 7, j + round(y)) * .8), 0, 5)); };
  const PILE = {
    cross() { for (let i = 0, n = 4 + floor(R() * 2); i < n; i++) { const a = (i + rr(.2, .8)) / n * PI, l = rr(15, 21); stick(cos(a) * l, 3 - sin(a) * 5, -cos(a) * l * .8, 2 + sin(a) * 4, rr(1.6, 2.5), i > n / 2); } },
    tepee() { for (let i = 0, m = 4 + floor(R() * 3); i < m; i++) { const u = i / (m - 1) * 2 - 1; stick(u * rr(13, 18), 3 - abs(u) * 2, -u * rr(1, 4), -rr(22, 30), rr(1.1, 1.8), abs(u) < .5); } },
    cabin() { const l = rr(15, 19); stick(-l, -3, l, -3 + rr(-1, 1), 2.4, 0); stick(-l * .9, 4, l * .9, 4 + rr(-1, 1), 2.6, 1); for (const u of [-1, 1]) stick(u * l * .6, -7, u * l * .72, 2, 1.8, u > 0); stick(-9, -8, 10, -7, 1.8, 0); },
    heap() { for (let i = 0; i < 17; i++) { const x = rr(-13, 13), a = rr(-.9, .9), l = rr(5, 10), y = 3 - rr(0, 9) * (1 - abs(x) / 17); stick(x - cos(a) * l, y + sin(a) * l * .6, x + cos(a) * l, y - sin(a) * l * .6, rr(.5, 1.2), i > 10); } }
  };
  // ---- what burns: a place that takes at `at` on the way's clock (and goes out at `out`), r wide, s strong ----
  const node = (x, y, r, at, q) => { const n = Object.assign({ x, y, r, at, k: 0, up: .04, s: 1, out: 9, t: 0, ph: R() * 64, row: floor(R() * 64) }, q); N.push(n); return n; };
  const bed = (n, f, y = 1) => { for (let i = 0; i < n; i++) { const x = ((i + .5) / n * 2 - 1) * 17 + rr(-1.5, 1.5); node(x, y + rr(-3, 3), rr(3.6, 5.6), clamp(f(x), 0, .93)); } };
  const spark = (x, y, u, v, m, q) => { if (SP.length < (o.few ? 40 : 90)) SP.push(Object.assign({ x, y, u, v, l: 0, m }, q)); }, spit = (n, x, y, wd, v) => { for (let i = 0; i < n; i++) spark(x + rr(-wd, wd), y, rr(-.6, .6) * v, -rr(.7, 2) * v, rr(26, 70)); };
  const glow = (x, y, r, v) => { x = round(x) + CX; y = round(y) + GY; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const k = (y + j) * BW + x + i; if (i * i + j * j <= r * r && (BK[k] || FR[k])) E[k] = max(E[k], min(1, v * (.6 + .6 * nz(i + x, j + y)))); } };
  const along = (L, u) => { const m = L.length - 1, i = min(m - 1, floor(u * m)), f = u * m - i; return [lerp(L[i][0], L[i + 1][0], f), lerp(L[i][1], L[i + 1][1], f)]; };
  // ---- the ways: how the wood lies, and what happens from the first spark (a = 0) to the full fire (a = 1) ----
  const WAY = {
    // a spark runs in along a twig, and the pile takes from that end to the other
    run: { lay() { let x = 50, y = 4; F.fuse = [[side * x, y]]; for (const q of [40, 29, 16]) { const Y = rr(0, 6); stick(side * x, y, side * q, Y, .8, 1); x = q; y = Y; F.fuse.push([side * x, y]); } PILE[pick(['cross', 'heap', 'cabin'])](); F.head = node(side * 50, 4, 4, 0, { first: 1, s: 1.4, out: .34 }); for (let i = 1; i < 10; i++) { const [X, Y] = along(F.fuse, i / 10); node(X, Y - 1, 3.4, i / 10 * .3, { out: i / 10 * .3 + .14, s: 1.25, up: .3 }); } bed(9, x => lerp(.26, .72, (17 - side * x) / 34)); },
      act(a) { const [X, Y] = along(F.fuse, clamp(a / .3, 0, 1)); F.head.x = X; F.head.y = Y - 1; if (a > .02 && a < .33 && F.t % 3 === 0) spark(X, Y - 2, rr(-.5, .5) + side * .3, -rr(.3, 1.1), rr(12, 26)); F.wind = -side * .8 * (1 - sm(.4, 1, a)); } },
    // three small flames a good way apart lean to each other, creep together and join
    three: { lay() { const at = [0, .06, .12].sort(() => R() - .5), X = [-29, rr(-5, 5), 29]; X.forEach((x, i) => { stick(x * 1.25, 4, x * .1, rr(-2, 1), 1.4, i !== 1); for (let k = 0; k < 4; k++) stick(x + rr(-6, -1), rr(0, 4), x + rr(1, 6), rr(-3, 3), .7, 1); node(x, 1, rr(4.4, 5.4), at[i], { x0: x, s: rr(1, 1.15), first: at[i] === 0 }); }); bed(6, x => .68 + abs(x) * .01); },
      act(a) { for (const n of N) if (n.x0 !== undefined) n.x = lerp(n.x0, n.x0 * .2, sm(.3, .8, a)); } },
    // no flame at all: a glow that eats through the heap under thick smoke, until the smoke itself takes, all at once
    smoulder: { lay() { PILE.heap(); stick(-15, -5, 13, -7, 2.6, 0); bed(9, () => rr(.46, .5), -2); for (const n of N) n.up = .3; F.kin = 'coal'; },
      act(a) { F.smoke = a < .46 ? 5 * sm(0, .3, a) : lerp(5, .5, sm(.46, .6, a)); if (a < .5) for (let i = 0; i < 6; i++) { const d = lerp(2, 15, a / .45); glow(rr(-d, d), rr(-8, 4), 2, sm(0, .45, a) * (.45 + .5 * n1(F.t * .05, 3))); } F.fume = a < .47 ? sm(.02, .3, a) : 0; if (a > .47 && !F.took) { F.took = 1; for (let k = 0; k < NB; k++) { const y = floor(k / BW), s = S[(y >> 1) * CW + ((k % BW) >> 1)]; if (s > .2 && y > 50 && y < FL) T[k] = max(T[k], min(1, s * 1.6) * nz(k % BW, y) * 1.2); } spit(16, 0, -8, 10, 1.2); F.say = .8; } } },
    // one thin flame, tall and still as a candle's, inside standing sticks; then it spreads outward from its foot
    spire: { lay() { PILE.tepee(); node(0, 0, 4.6, 0, { s: 1.2, first: 1 }); for (let i = 0; i < 10; i++) { const x = (i - 4.5) * 3.6 + rr(-1, 1); node(x, rr(-1, 4), rr(3.2, 5), .46 + abs(x) / 18 * .42); } },
      act(a) { F.tk = lerp(2.6, 1, sm(.45, .9, a)); F.bite = lerp(.6, 1.35, sm(.4, .8, a)); } },
    // it runs both ways round a ring of stones until the ends meet, and the ring closes in
    ring: { lay() { for (let i = 0; i < 13; i++) { const a = i / 13 * TAU + rr(-.1, .1); stone(cos(a) * 34, 1 + sin(a) * 8, 4.4 * rr(.8, 1.2), sin(a) > .1); } const a0 = R() * TAU, m = 16; for (let i = 0; i < m; i++) node(0, 0, 3.4, min(i, m - i) / (m / 2) * .4, { a: a0 + i / m * TAU, s: .95, up: .1, first: !i }); PILE.cross(); bed(7, x => .76 + abs(x) * .008); },
      act(a) { const q = lerp(1, .2, sm(.45, .85, a)); for (const n of N) if (n.a !== undefined) { n.x = cos(n.a + a * side) * 29 * q; n.y = 1 + sin(n.a + a * side) * 7 * q; } } },
    // it is well alight when a gust lays it flat and all but puts it out; the embers brighten, and it comes back stronger
    gust: { lay() { PILE.cabin(); bed(9, x => abs(x) * .014); N[4].first = 1; N[4].at = 0; },
      act(a, q) { if (a > .4 && !F.blow) { F.blow = 1; F.say = .5; } if (!F.blow) { F.tk = 1 + .7 * sm(.05, .3, a); return; } const t = F.blow; F.blow += q; F.wind = side * 5 * sm(0, 14, t) * (1 - sm(44, 74, t)); F.s = lerp(1, .2, sm(4, 18, t)) + sm(50, 96, t) * .85; F.held = t < 50 ? .2 : 1.15; F.tk = lerp(1.7, .5, sm(4, 18, t)) + .55 * sm(54, 94, t); if (t < 46) { glow(rr(-14, 14), rr(-6, 5), 2, .75); if (t & 1) spark(rr(-10, 10), rr(-8, 2), side * rr(1, 2.6), -rr(.2, .9), rr(20, 44)); } } },
    // an old bed of ash: its coals wake here and there, some only to go out again; then they draw together
    wake: { lay() { for (let i = 0; i < 300; i++) { const a = R() * TAU, d = sqrt(R()); put(R() < .5 ? BK : FR, cos(a) * d * 40, 2 + sin(a) * d * 7, 17 + floor(R() * 3)); } for (let i = 0; i < 6; i++) stick(rr(-34, 28), rr(-3, 5), rr(-28, 34), rr(-3, 5), rr(1, 1.8), i > 2); const m = 11; for (let i = 0; i < m; i++) { const x = ((i * 5 + 2) % m / (m - 1) * 2 - 1) * 34 + rr(-2, 2), at = (i / m) ** .8 * .6; node(x, rr(-3, 5), rr(3, 4.2), at, { s: rr(.85, 1.05), up: .08, first: !i }); if (i && R() < .35) { N[N.length - 1].out = at + .09; node(x, 0, 3.4, at + .2); } } F.kin = 'coal'; },
      act(a) { const q = sm(.5, .95, a); for (const n of N) { if (a > n.at - .08) glow(n.x, n.y, 3, .7 * sm(n.at - .08, n.at, a)); n.x -= n.x * .007 * q; n.r += (lerp(4, 6, q) - n.r) * .01; } } },
    // two flames circle each other in a wreath, nearer and faster, and wind up into one
    twins: { lay() { const m = 18; for (let i = 0; i < m; i++) { const a = i / m * TAU, b = (i + 1.15) / m * TAU; stick(cos(a) * 27, 1 + sin(a) * 6, cos(b) * 27, 1 + sin(b) * 6, .9, sin(a) > 0); } PILE.cross(); for (const q of [0, PI]) node(0, 0, 4.6, q ? .06 : 0, { q, s: 1.15, first: !q }); bed(7, () => .84); F.b = R() * TAU; },
      act(a) { F.b += lerp(.03, .24, sm(.05, .85, a)) * side; const d = lerp(26, 1.5, sm(.3, .84, a)); for (const n of N) if (n.q !== undefined) { n.x = cos(F.b + n.q) * d; n.y = 1 + sin(F.b + n.q) * d * .23; n.r = lerp(4.6, 6.4, a) + sin(F.b + n.q) * .9; } F.twist = sm(.5, .85, a); } },
    // a heap of dry leaves goes up in a flash, throws burning leaves about and falls back; the wood under it takes slowly
    leaves: { lay() { for (let i = 0; i < 700; i++) { const x = (R() + R() - 1) * 25, y = 4 - R() * 14 * (1 - (x / 25) ** 2) - rr(0, 2), L = i > 350 ? FR : BK, c = 13 + floor(R() * 4); put(L, x, y, c); if (R() < .6) put(L, x + 1, y, c); } stick(-14, -6, 15, -9, 1.7, 0); stick(12, -5, -13, -10, 1.5, 0); node(side * 18, 1, 2.8, 0, { first: 1, out: .4 }); for (let i = 0; i < 8; i++) node(side * (15 - i * 4.3), rr(-6, 2), rr(4.6, 6.2), .11 + i * .014, { out: rr(.28, .34), s: 1.15, up: .16 }); bed(9, () => .44 + R() * .28); },
      act(a) { F.tk = 1 + 1.7 * sm(.12, .18, a) * (1 - sm(.26, .36, a)); if (a > .13 && a < .31 && F.t % 2) spark(rr(-14, 14), -rr(4, 14), rr(-.5, .5), -rr(.8, 1.9), rr(30, 70), { hot: 1 }); if (a > .15 && !F.took) { F.took = 1; F.say = .7; } if (a > .14) for (let i = 0; i < 90; i++) { const k = floor(R() * NB); if (E[k] > .4) { if (BK[k] > 12 && BK[k] < 17) BK[k] = 0; if (FR[k] > 12 && FR[k] < 17) FR[k] = 0; } } } },
    // it winds up a crooked branch and burns at the top like a torch; burning bits fall, and light the pile below
    climb: { lay() { F.pole = [[-side * 4, 4], [-side, -14], [side * 3, -30], [side * 5, -46]]; for (let i = 0; i < 3; i++) stick(...F.pole[i], ...F.pole[i + 1], 1.7 - i * .25, 0); PILE.cross(); F.head = node(0, 0, 3, 0, { first: 1, s: 1.15 }); for (let i = 1; i < 9; i++) { const [x, y] = along(F.pole, i / 8); node(x, y, 2.6, i * .05, { s: .9, up: .08 }); } F.low = N.length; F.fell = 0; bed(9, () => .9); },
      act(a) { const u = sm(.03, .44, a), [x, y] = along(F.pole, u); F.head.x = x + sin(F.t * .23) * 2.2; F.head.y = y; F.head.r = lerp(3.6, 6.4, u); if (a > .3 && a < .8 && F.t % 6 === 0) spark(x, y, rr(-.35, .35), rr(-.5, .1), 120, { hot: 1, drop: 1, fall: .06 }); for (let i = 0; i < 9; i++) if (F.fell > i * 1.1) N[F.low + i].at = 0; } },
    // a hollow log lit from inside: fire breathes out of its ends and its knot holes, until it burns through
    hollow: { lay() { stick(-30, 0, 30, -1, 6.4, 0); stick(-30, 0, 30, -1, 6.4, 1); for (let j = -5; j < 5; j++) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) put(FR, s * 34 - i + 1, j, 1); F.knot = [rr(-20, -8), rr(-3, 4), rr(9, 20)]; for (const x of F.knot) for (let j = -7; j < -3; j++) for (let i = -2; i < 3; i++) { put(FR, x + i, j, 0); put(BK, x + i, j, 1); } stick(-22, 7, 20, 6, 1.8, 1); for (const s of [-1, 1]) node(s * 35, -1, 3.4, s === side ? 0 : .13, { u: s * 1.1, first: s === side, s: 1.1, out: .75 }); F.knot.forEach((x, i) => node(x, -7, 2.7, .2 + i * .07, { v: -.8, s: 1.1 })); bed(9, x => .56 + abs(x) * .014, -4); },
      act(a) { for (let i = 0; i < 4; i++) glow(rr(-32, 32), rr(-5, 5), 2, .62 * sm(.15, .6, a)); if (a > .56 && !F.took) { F.took = 1; F.say = .7; spit(20, 0, -6, 22, 1.2); } if (a > .56) for (let i = 0; i < 26; i++) { const k = (GY + floor(rr(-8, 2))) * BW + CX + floor(rr(-22, 22)); if (R() < .4) FR[k] = 0; } } },
    // sparks drift in out of the dark like fireflies, circle down and settle, each lighting one small place, until there are enough
    gather: { lay() { PILE[pick(['tepee', 'cross', 'heap'])](); for (let i = 0; i < 13; i++) node(rr(-16, 16), rr(-6, 3), rr(3.4, 5), .05 + i * .05, { fly: 1, b: R() * TAU, z: rr(36, 78), s: 1, up: .07, first: !i }); bed(6, () => .74 + R() * .15); F.kin = 'none'; },
      act(a) { for (const n of N) if (n.fly) { const u = (a - n.at + .2) / .2; if (u <= 0 || u >= 1) continue; const d = (1 - u) ** .8, b = n.b + u * 5 * side; spark(n.x + cos(b) * 50 * d, n.y - n.z * d + sin(b) * 9 * d, 0, 0, 7, { still: 1 }); } } }
  };
  const W = WAY[o.way] || WAY[pick(Object.keys(WAY))]; W.lay();
  if (!F.fuse && !F.pole && !F.knot && N[0].a === undefined && F.kin !== 'coal' && R() < .6) for (let i = 0, n = 5 + floor(R() * 5); i < n; i++) { const a = (i + rr(.1, .9)) / n * PI; stone(cos(a) * rr(34, 40), 3 + sin(a) * 6, rr(2.6, 4.4), 1); }   // (a few stones about it, as often as not)
  // ---- how the first spark comes: struck in a shower or three, of which the last takes; adrift out of the dark; or a coal waking ----
  const first = N.find(n => n.first) || N[0], KIN = F.kin || pick(['struck', 'struck', 'drift', 'coal']); F.kin = KIN; F.g0 = KIN === 'none' ? 0 : KIN === 'struck' ? .03 + (1 + floor(R() * 3)) * .035 : .1; F.dx = side * rr(8, 26);
  function kindle(u) { const x = first.x, y = first.y; if (KIN === 'struck') { if (F.t % 9 === 3 && u < 1) for (let i = 0; i < 9; i++) spark(x - side * rr(5, 9), y - rr(9, 13), side * rr(.2, 1), rr(.1, 1), rr(8, 17), { fall: .09 }); } else if (KIN === 'drift' && u < 1) spark(x + F.dx * (1 - u) + sin(u * 9) * 5 * (1 - u), y - 58 * (1 - u), 0, 0, 9, { still: 1 }); else if (KIN === 'coal' && u < 1.6) glow(x, y, 2, (.35 + .5 * sm(.2, 1, u)) * (.7 + .5 * sin(F.t * .3))); }
  const birth = t => t < 8 ? t / 8 : t < 24 ? lerp(1, .25, (t - 8) / 16) : t < 34 ? .25 : lerp(.25, 1, sm(34, 56, t));   // (the first flame flares, all but dies, and catches)
  function feed(n) {
    const s = n.s * (.72 + .56 * n1(F.t * .13 + n.ph, n.row)) * F.s * n.k * (n.first ? birth(n.t) : 1); if (s < .08) return; const x0 = CX + n.x, y0 = GY + n.y, r = max(2, n.r * (.5 + .5 * F.g) * (.6 + .4 * n.k)), r2 = r * r;
    for (let y = floor(y0 - r); y <= y0 + r * .7; y++) for (let x = floor(x0 - r); x <= x0 + r + 1; x++) { const dx = x - x0, dy = (y - y0) * 1.3, q = (dx * dx + dy * dy) / r2; if (q >= 1 || x < 1 || x >= BW - 1 || y >= FL || y < 1) continue; const v = s * (1.25 - q * .7) * (.62 + .66 * nz(x * 2 + n.row, y + F.t)), k = y * BW + x; if (v > T[k]) T[k] += (v - T[k]) * .5; }
    if (n.u || n.v) { const i = clamp(x0 >> 1, 2, CW - 3), j = clamp(y0 >> 1, 2, CG - 2); for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) { const k = (j + b) * CW + i + c; U[k] += ((n.u || 0) - U[k]) * .4 * n.k; if (n.v) V[k] += (n.v - V[k]) * .4 * n.k; } }   // (a jet: out of the end of a log)
  }
  // ---- the air: heat lifts it, it whirls, nothing is squeezed or torn, and it carries the heat and the smoke along ----
  function flow(cool) {
    const wind = F.wind + F.air + (n1(F.t * .021, F.rows[0]) - .5) * F.puff * 2.4;
    for (let j = 1; j < CG; j++) { const wy = wind * min(1, (CG - j) / 22 + .25), tw = F.twist * sin(j * .42 + F.t * .2 * side) * .16; for (let i = 1; i < CW - 1; i++) { const k = j * CW + i, f = j * 2 * BW + i * 2, t = (T[f] + T[f + 1] + T[f + BW] + T[f + BW + 1]) * .25; V[k] -= t * .15; U[k] += (wy - U[k]) * .045 + t * tw; S[k] = (S[k] + (t > .02 && t < .3 ? t * .05 * F.smoke : 0)) * .985; } }
    if (F.fume) for (let i = 0; i < 9; i++) { const k = ((GY - 8) >> 1) * CW + ((CX + round(rr(-12, 12) * F.fume)) >> 1); S[k] = min(1.2, S[k] + .28 * F.fume); V[k] -= .12; }
    for (let j = 1; j < CG - 1; j++) for (let i = 1; i < CW - 1; i++) { const k = j * CW + i; C[k] = (V[k + 1] - V[k - 1] - U[k + CW] + U[k - CW]) * .5; }
    for (let j = 2; j < CG - 2; j++) for (let i = 2; i < CW - 2; i++) { const k = j * CW + i, a = abs(C[k + 1]) - abs(C[k - 1]), b = abs(C[k + CW]) - abs(C[k - CW]), l = .32 * C[k] / (sqrt(a * a + b * b) + 1e-3); U[k] += b * l; V[k] -= a * l; }
    for (let j = 1; j < CG; j++) for (let i = 1; i < CW - 1; i++) { const k = j * CW + i; Q[k] = -(U[k + 1] - U[k - 1] + V[k + CW] - V[k - CW]) * .5; }
    for (let n = 0; n < 8; n++) { for (let c = 0; c < 2; c++) for (let j = 1; j < CG; j++) for (let i = 1 + ((j + c) & 1), k = j * CW + i; i < CW - 1; i += 2, k += 2) P[k] += ((Q[k] + P[k - 1] + P[k + 1] + P[k - CW] + P[k + CW]) * .25 - P[k]) * 1.7; for (let i = 0; i < CW; i++) P[CG * CW + i] = P[(CG - 1) * CW + i]; }
    for (let j = 1; j < CG; j++) for (let i = 1; i < CW - 1; i++) { const k = j * CW + i; U[k] -= (P[k + 1] - P[k - 1]) * .5; V[k] -= (P[k + CW] - P[k - CW]) * .5; }
    for (let j = 1; j < CG; j++) for (let i = 1; i < CW - 1; i++) { const k = j * CW + i, x = clamp(i - U[k] * .5, .01, CW - 1.01), y = clamp(j - V[k] * .5, .01, CG - .01), ys = clamp(j - (V[k] - .7) * .5, .01, CG - .01), a = x | 0, b = y | 0, d = ys | 0, fx = x - a, fy = y - b, gy = ys - d, q = b * CW + a, r = d * CW + a, w0 = (1 - fx) * (1 - fy), w1 = fx * (1 - fy), w2 = (1 - fx) * fy, w3 = fx * fy; U2[k] = (U[q] * w0 + U[q + 1] * w1 + U[q + CW] * w2 + U[q + CW + 1] * w3) * .965; V2[k] = (V[q] * w0 + V[q + 1] * w1 + V[q + CW] * w2 + V[q + CW + 1] * w3) * .965; S2[k] = (S[r] * (1 - fx) + S[r + 1] * fx) * (1 - gy) + (S[r + CW] * (1 - fx) + S[r + CW + 1] * fx) * gy; }
    for (let j = 1; j < CG; j++) { const a = j * CW; U2[a] = U2[a + 1]; V2[a] = V2[a + 1]; U2[a + CW - 1] = U2[a + CW - 2]; V2[a + CW - 1] = V2[a + CW - 2]; }
    for (let i = 0; i < CW; i++) { U2[i] = U2[i + CW]; V2[i] = V2[i + CW]; S2[i] = 0; U2[CG * CW + i] = V2[CG * CW + i] = 0; }
    let q = U; U = U2; U2 = q; q = V; V = V2; V2 = q; q = S; S = S2; S2 = q;
    // (the heat itself, on the fine net: from where the air came, less what it lost on the way, here more and there less: that tears the tongues)
    const no = (F.t * 1.45) | 0, nx = (F.t * .13) | 0, base = cool * (1 - F.bite * .5), bt = cool * F.bite; let sum = 0, high = 0;
    for (let y = 1; y < FL; y++) {
      const j0 = (y - 1) >> 1, fy = y & 1 ? .25 : .75, a = j0 * CW, b = a + CW, nr = ((((y * .6) | 0) + no) & 63) << 6; for (let i = 0; i < CW; i++) { ru[i] = U[a + i] * (1 - fy) + U[b + i] * fy; rv[i] = V[a + i] * (1 - fy) + V[b + i] * fy - 1.05; } const b0 = base + max(0, 22 - y) * .005; let row = 0;
      for (let x = 1; x < BW - 1; x++) {
        const i0 = (x - 1) >> 1, fx = x & 1 ? .25 : .75, sx = clamp(x - ru[i0] * (1 - fx) - ru[i0 + 1] * fx, 0, BW - 1.01), sy = clamp(y - rv[i0] * (1 - fx) - rv[i0 + 1] * fx, 0, FL - .01), ix = sx | 0, iy = sy | 0, gx = sx - ix, gy = sy - iy, k = iy * BW + ix;
        const t = (T[k] * (1 - gx) + T[k + 1] * gx) * (1 - gy) + (T[k + BW] * (1 - gx) + T[k + BW + 1] * gx) * gy - b0 - bt * NT[nr + ((x + nx) & 63)]; if (t > 0) { T2[y * BW + x] = t; row += t; } else T2[y * BW + x] = 0;
      }
      for (let i = 1; i < 7; i++) { T2[y * BW + i] *= .8; T2[y * BW + BW - 1 - i] *= .8; }   // (nor is a flame cut off straight at the edge of the box: it dies away there, and at the top)
      sum += row; if (!high && row > .4) high = GY - y;
    }
    q = T; T = T2; T2 = q; F.sum = sum; F.high = high;
  }
  // (it goes up: all it holds is flung outward)
  function burst() {
    for (let j = 1; j < CG; j++) for (let i = 1; i < CW - 1; i++) { const dx = i * 2 - CX, dy = j * 2 - GY + 26, d = sqrt(dx * dx + dy * dy) + 4, k = j * CW + i, f = (o.calm ? 2 : 4.5) * exp(-d / 32); U[k] += dx / d * f; V[k] += dy / d * f; S[k] = min(1, S[k] + .5 * exp(-d * d / 900)); }
    for (let i = 0, n = o.few ? 34 : 80; i < n; i++) { const a = R() * TAU, v = rr(1, 4.6) * (o.calm ? .5 : 1); SP.push({ x: cos(a) * 6, y: -26 + sin(a) * 14, u: cos(a) * v, v: sin(a) * v * .8 - .5, l: 0, m: rr(18, 44), free: 1 }); }
  }
  // ---- one sixtieth of a second (q: how many of them it stands for, so that growing keeps to the clock on a slow machine) ----
  function step(q = 1) {
    F.t++; F.veil = min(1, F.veil + q / 15); const hot = F.p >= 1, cap = hot ? 2 : .24 + .72 * F.p, d = q / (60 * o.grow) * F.held;   // (due: how far it would have come had it never waited for the work. Behind that, it makes good the time)
    if (F.ph === 0) { F.due = min(1, F.due + d); F.g = min(1, F.g + d * (hot && F.hurry ? o.hurry : F.due > F.g + .02 ? o.late : 1) * clamp((cap - F.g) / .08, hot ? 1 : .04, 1)); if (F.g >= 1 && hot) { F.ph = 1; F.pt = 0; } }
    const a = F.a = clamp((F.g - F.g0) / (1 - F.g0), 0, 1), lit = F.g >= F.g0; F.tk = F.s = F.held = 1; F.wind = 0; if (F.g0) kindle(F.g / F.g0); if (lit) W.act(a, q); let tk = F.tk * (.86 + .3 * n1(F.t * .035, F.rows[1]));
    if (F.ph) { F.pt += q; if (F.ph === 1) { tk *= lerp(1, .5, sm(0, 14, F.pt)); if (F.pt >= 17) { F.ph = 2; F.pt = 0; } } else if (F.ph === 2) { tk *= lerp(.5, o.calm ? 1.5 : 2.4, sm(0, 15, F.pt)); F.s = 1.25; F.flash = o.calm ? 0 : .4 * sm(4, 17, F.pt); if (F.pt >= 17) { F.ph = 3; F.pt = 0; burst(); } } else if (F.ph === 3) { F.flash = o.calm ? 0 : .8 * (1 - F.pt / (60 * o.open)) ** 2; if (F.pt >= 60 * o.open) F.ph = 4; } }
    if (F.ph < 3) for (const n of N) { if (lit && a >= n.at && a < n.out) { n.t++; n.k += (1 - n.k) * n.up; } else n.k *= .92; if (n.k > .02) feed(n); }
    flow(clamp(1.75 / ((13 + 80 * a ** F.curve) * tk), .011, .135)); let em = 0;
    for (let k = 0; k < NB; k++) if (BK[k] || FR[k]) { const t = min(1, T[k] * 1.1), e = E[k]; em += E[k] = e + (t - e) * (t > e ? .05 : .008); if (e > H[k]) H[k] = e; }
    if (F.ph < 3 && F.high > 8 && R() < a * (o.few ? .3 : .55)) spit(1, rr(-10, 10) * a, -rr(2, 14), 3, .7 + a * .5);
    for (let i = SP.length - 1; i >= 0; i--) {
      const q = SP[i]; if (++q.l > q.m) { SP.splice(i, 1); continue; } if (q.still) continue; const X = (CX + q.x) | 0, Y = (GY + q.y) | 0;
      const box = X > 1 && X < BW - 2 && Y > 1 && Y < FL; if (q.hot && box && q.l < q.m * .8) for (const d of [0, 1, BW, BW + 1]) T[Y * BW + X + d] = max(T[Y * BW + X + d], .85);
      if (q.free) { q.u *= .95; q.v = q.v * .95 + .03; } else if (q.fall) q.v += q.fall; else if (box) { const c = (Y >> 1) * CW + (X >> 1); q.u += (U[c] - q.u) * .08; q.v += (V[c] - .55 - q.v) * .08; }
      q.u += rr(-.1, .1); q.x += q.u; q.y += q.v; if (q.y > 4 && q.v > 0 && !q.free) { if (q.drop) { F.fell++; spit(2, q.x, 2, 2, .8); } q.l = 999; }
    }
    F.light += (((F.sum + em * .12 + SP.length * .3) / 1500) ** .42 - F.light) * (o.calm ? .05 : .3);
  }
  // ---- the picture ----
  const X0 = round(w / 2) - CX, Y0 = round(h * .7) - GY, MX = X0 + CX, MY = Y0 + GY, MA = u8(w * h), LF = u8(w * h), BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];   // (MA: what a place is, LF: how well the fire lights it; BY: the order in which a shade gives way to the next)
  const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), rgb = (r, g, b) => (255 << 24 | min(255, b) << 16 | min(255, g) << 8 | min(255, r)) >>> 0, cols = L => L.map(s => rgb(...hex(s)));
  const MATS = ['#000000', '#2b1d16', '#3d2a1e', '#553a27', '#6e4d33', '#8a6644', '#a8845c', '#262530', '#3a3945', '#52515e', '#6d6c7a', '#8c8b97', '#a9a8b3', '#6b3a18', '#8a5220', '#a8742c', '#7a3018', '#2a2630', '#3d3844', '#544e5c', '#3b2e22', '#4f3e2d', '#66523b', '#234a26', '#4f8c3c'], LT = new Uint32Array(1024);   // (1 to 6 wood, 7 to 12 stone, 13 to 16 dry leaves, 17 to 19 ash, 20 to 22 the ground, 23 and 24 grass; and each in thirty-two lights)
  MATS.forEach((s, m) => { const [r, g, b] = hex(s); for (let q = 0; q < 32; q++) { const l = q / 16; LT[m << 5 | q] = m ? rgb(r * (.26 + .95 * l), g * (.2 + .72 * l), b * (.2 + .5 * l)) : rgb(15 + 118 * l ** 1.4, 11 + 50 * l ** 1.5, 13 + 13 * l ** 1.6); } });
  const FC = new Uint32Array(64), EM = cols(['#5c1a10', '#7a2a14', '#8c2f22', '#a83a24', '#c9452c', '#e2542b', '#ff7a2a', '#ff9a3c', '#ffb347', '#ffd35a']), SC = cols(['#fff1a8', '#ffd35a', '#ffb347', '#ff7a2a', '#c9452c', '#7a2a14']), SM = cols(['#1f181a', '#2e2423', '#42312b', '#5c4232']), RIM = cols(o.calm ? ['#8c2f22', '#8c2f22', '#5c1a10', '#4a2a22', '#42312b', '#352826', '#2e2423', '#1f181a'] : ['#fff1a8', '#ffd35a', '#ffb347', '#ff9a3c', '#ff7a2a', '#e2542b', '#8c2f22', '#42312b']);
  { const L = [[.09, '#5c1a10'], [.14, '#8c2f22'], [.24, '#c9452c'], [.35, '#e2542b'], [.48, '#ff7a2a'], [.63, '#ff9a3c'], [.82, '#ffd35a'], [1.04, '#fff1a8']]; for (let i = 0; i < 64; i++) for (const [t, s] of L) if ((i + .5) / 45 >= t) FC[i] = rgb(...hex(s)); }
  for (let y = 0, k = 0; y < h; y++) for (let x = 0; x < w; x++, k++) { const dx = x - MX, dy = y - MY; if (dy > -13 + nz(x, 5) * 5) { const d = sqrt(dx * dx + dy * dy * (dy < 0 ? 10 : 7)); MA[k] = 20 + min(2, floor(nz(x * 3, y * 7) * 3)); LF[k] = 255 / (1 + (d / 62) ** 2.2) * (dy < 0 ? .35 + .65 * sm(-13, -3, dy) : 1); } else { const e = dy + 30, d = sqrt(dx * dx + e * e); LF[k] = 200 / (1 + (d / 52) ** 2) * (.9 + .2 * nz(x, y)); } }
  for (let i = 0; i < w * .5; i++) { const x = floor(R() * w), y = MY - 12 + floor(R() ** .7 * (h - MY + 12)), n = 2 + floor(R() * 3), m = R() < .22 ? 8 + floor(R() * 3) : 23 + floor(R() * 1.6); if (abs(x - MX) < 44 && y > MY - 11 && y < MY + 13) continue; for (let j = 0; j < (m < 20 ? 1 : n); j++) { const k = (y - j) * w + x + (j > 1 && i & 1 ? 1 : 0); if (y < h && k > 0 && MA[k]) MA[k] = m; } }   // (tufts of grass and pebbles, and none where the wood lies)
  let HD = null, far = 0; const opening = () => { HD = new Uint16Array(w * h); far = sqrt(max(MX, w - MX) ** 2 + max(MY - 26, h - MY + 26) ** 2); for (let y = 0, k = 0; y < h; y++) for (let x = 0; x < w; x++, k++) HD[k] = sqrt((x - MX) ** 2 + (y - MY + 26) ** 2) + 34 * n2(x * .21, y * .21 + 9) + 9 * nz(x * 2, y * 2); };   // (how soon each place is reached by the opening: its edge is a ring of puffs)
  function draw(D) {
    const L8 = min(2, .05 + F.light * 1.35 + F.flash) * 256 | 0, wood = (m, k, q) => { const e = E[k] * (.55 + .7 * nz((k % BW) * 3, floor(k / BW) * 3)); if (e > .2 && (m < 7 || m > 12)) return EM[min(9, (e - .2) * 13 | 0)]; return LT[(m < 7 && H[k] > .55 ? max(1, m - 2) : m) << 5 | q]; };
    for (let y = 0, k = 0; y < h; y++) { const by = (y & 3) << 2; for (let x = 0; x < w; x++, k++) { const q = ((LF[k] * L8 >> 8) + BY[by | x & 3]) >> 4; D[k] = LT[MA[k] << 5 | (q > 31 ? 31 : q)]; } }
    for (let y = max(0, -Y0); y < BH && Y0 + y < h; y++) { const by = (y & 3) << 2, top = sm(0, 22, y) * 20; for (let x = max(0, -X0); x < BW && X0 + x < w; x++) {
      const k = y * BW + x, p = (Y0 + y) * w + X0 + x, t = T[k], b = BY[by | x & 3], m = FR[k] || (t > .09 ? 0 : BK[k]); if (m) D[p] = wood(m, k, min(31, (LF[p] * L8 >> 8) + b >> 4)); if (FR[k]) continue;
      if (t > .09) { const c = FC[min(63, t * (45 + 45 * F.hue) | 0)]; if (c) D[p] = c; continue; } if (y >= FL - 1) continue; const s = S[(y >> 1) * CW + (x >> 1)]; if (s > .06 && s * top * min(1, x / 14, (BW - x) / 14) > b + 1.5) D[p] = SM[min(3, LF[p] * L8 >> 14)];
    } }
    if (F.ph > 2) { if (!HD) opening(); const b = min(1, F.pt / (60 * o.open)), rw = lerp(9, 44, b), r = (far + 90) * (1 - (1 - b) ** 1.35); for (let y = 0, k = 0; y < h; y++) { const by = (y & 3) << 2; for (let x = 0; x < w; x++, k++) { const f = r - HD[k]; if (f > 0) { const u = f / rw; D[k] = u < 1 && (u < .5 || (u - .5) * 32 < BY[by | x & 3]) ? RIM[u * 8 | 0] : 0; } } } if (F.ph > 3) D.fill(0); }
    if (F.ph < 4) for (const q of SP) { const x = X0 + CX + round(q.x), y = Y0 + GY + round(q.y); if (x >= 0 && y >= 0 && x < w && y < h) D[y * w + x] = SC[min(5, q.l / q.m * 6 | 0)]; }
    if (F.veil < 1) { const a = F.veil * 255 << 24; for (let k = 0; k < D.length; k++) D[k] = D[k] & 0xffffff | a; }   // (it comes up over what was on the screen before)
  }
  return { F, step, draw, N, SP, T: () => T, S: () => S, BW, BH, ways: Object.keys(WAY) };
}
