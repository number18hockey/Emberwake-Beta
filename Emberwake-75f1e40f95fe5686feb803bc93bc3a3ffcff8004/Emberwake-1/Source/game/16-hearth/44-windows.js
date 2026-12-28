// ============================================================
//  THE HEARTH: windows that glow, and who is indoors (wish list of 2026-12-27, batch G).
//    the light     a window after dark was one flat amber rectangle laid over the whole of it. Now its panes are lit from
//                  the middle of the room outward (pale at the heart, gold, then the orange of the corners), the bars
//                  across it stay dark against the light, the wall about it takes a soft glow and the ground under a
//                  low window a pool of it; each window wavers a little, as a room lit by fire does, and now and then
//                  someone inside walks across it (hWinGlow: 4-street.js hGlowOf asks, for every picture that has windows)
//    who is home   a home's windows are lit only while someone is in it: they come up as its people come in at dusk
//                  and go down when the last is out of the door. In the dead of the night the candles are put out and
//                  only the hearth's own glow is left in the room (each home at its own hour: windows.bed, windows.rise);
//                  the bell wakes them, and every home with someone in it is bright again. The keep, the workshops and
//                  the old places out in the country are lit as they always were (hWinK)
//    indoors       who is under which roof is read from where they stand when they go in (the door they went in by, or
//                  the keep's side doors), so a friend's game knows it as well as the town's own (hIndoors). Whatever
//                  is chosen with a click shows the count in the corner of its frame: a home and the keep always, any
//                  other building while there is someone in it (hInsideMark: 14-view.js asks)
//  Numbers: BALANCE_CONFIG.windows. None of it is saved. With EFFECTS: PLAIN nothing shines, as before (14-view.js).
// ============================================================
const HWIN = { w: null, t: -1e9, n: {}, lit: {}, pic: new Map(), still: 0 };   // (still: nobody crosses a room, for a picture that is to be measured)

// ---------------- who is indoors ----------------
// how many of the town are inside each building: { key: count }. (Counted afresh every few ticks)
function hIndoors() {
  const W = HWIN, S = HS; if (!S) return {};
  if (W.w === S && TOWN.t >= W.t && TOWN.t - W.t < 6) return W.n;
  if (W.w !== S) { W.w = S; W.lit = {}; }
  W.t = TOWN.t; const n = W.n = {}, D = [];
  for (const key in S.lots) {
    const L = S.lots[key]; if (L.lv < 1 || hKeyRow(key) !== 'n') continue; const p = hLotAt(key);
    if (key === HKEEP) { D.push([key, p[0], p[1], 1]); continue; }
    const s = hearthSprite(L.k, L.lv, L.seed); D.push([key, p[0] - s.ax + s.door, p[1], 0]);
  }
  for (const f of S.folk) {
    if (!f.in || f.out) continue; let best = null, bd = 9;
    for (const d of D) {
      // (the keep's are at either side of the fire: 1-hearth.js hLotStand. Everything else: at its door)
      const far = d[3] ? (abs(abs(f.x - d[1]) - 44.5) <= 10 && f.y >= d[2] + 2.5 && f.y <= d[2] + 9.5 ? 0 : 99) : abs(f.y - d[2] - 2) <= 3 ? abs(f.x - d[1]) : 99;
      if (far < bd) { bd = far; best = d[0]; }
    }
    if (best !== null) n[best] = (n[best] | 0) + 1;
  }
  return n;
}
const hInsideN = key => hIndoors()[key] | 0;

// ---------------- how brightly a building's windows are lit ----------------
// a number of its own for each building, from its name: 0 to 1
function hWinHash(key) { let h = 7; for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) % 9973; return hh(h, 5, 11); }
// 0 dark to 1 bright (no key: something that is not one of the town's buildings, lit as it always was)
function hWinK(key) {
  const W = HWIN, S = HS, B = BALANCE_CONFIG.windows, L = key !== undefined && S ? S.lots[key] : null; if (!L) return 1;
  const n = hIndoors()[key] | 0; let want = 1;
  if (L.k === 'house') {
    want = n > 0 ? 1 : 0;
    if (want && !HDEF.on) { const c = G.clock, h = hWinHash(key), a = B.bed[0] + h * B.bed[1], b = B.rise[0] + h * B.rise[1]; if (c > a && c < b) want = B.low; }
  }
  const o = W.lit[key]; if (!o) { W.lit[key] = { k: want, t: TOWN.t }; return want; }
  const dt = TOWN.t - o.t; o.t = TOWN.t; if (dt < 0 || dt > 240) o.k = want; else o.k += clamp(want - o.k, -dt * B.ease, dt * B.ease);
  return o.k;
}

// ---------------- the light itself ----------------
// the lit panes of a window so wide and so high, kept: pale at the heart of the room, the corners deep orange, and nothing
// at all where the bars cross it (2-art.js K.win puts an upright one in a window five wide, a level one in one six high)
function hWinPic(w, h) {
  const k = w + 'x' + h; let p = HWIN.pic.get(k); if (p) return p;
  const [cv, g] = mk(w, h), mu = w >= 5 ? w >> 1 : -1, tr = h >= 6 ? h >> 1 : -1;
  for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
    if (px === mu || py === tr) continue;
    const d = 1.1 * hypot((px + .5 - w / 2) / (w / 2), (py + .5 - h * .56) / (h * .62));
    g.fillStyle = d < .56 ? '#fff2c0' : d < .86 ? '#ffd47a' : d < 1.14 ? '#f9ad48' : '#e0872e'; g.fillRect(px, py, 1, 1);
  }
  HWIN.pic.set(k, cv); return cv;
}
// how a window wavers: slowly, and never two alike
const hWinFlick = (T, ph) => .9 + .06 * sin(T * .043 + ph) + .04 * sin(T * .117 + ph * 2.3);
// someone crossing the room: where their shadow lies over a window so wide at tick T, as [from, to) of its panes across,
// or null (most of the time). ph: the window's own number, so that no two are crossed together
function hWinShade(T, ph, w) {
  if (w < 3) return null; const per = 900 + (floor(abs(ph) * 37) % 700), u = (T + floor(abs(ph) * 91)) % per; if (u >= 44) return null;
  const sx = round(lerp(-2, w, u / 44)), x0 = max(0, sx), x1 = min(w, sx + 2); return x1 > x0 ? [x0, x1] : null;
}
// a picture's windows after dark, at (x, y) (nk: 0 by day to 1 at night; key: the town's building it is, if it is one)
function hWinGlow(c, s, x, y, nk, key) {
  if (!(nk > .02) || !s.win.length) return; const lit = hWinK(key), k = nk * lit; if (k < .02) return;
  const B = BALANCE_CONFIG.windows, T = TOWN.t, foot = y + s.h;
  for (const q of s.win) {
    const ph = (x + q[0]) * 3.1 + q[1] * 1.7, fl = hWinFlick(T, ph);
    c.globalAlpha = min(1, k * fl); c.drawImage(hWinPic(q[2], q[3]), x + q[0], y + q[1]);
    // someone crosses the room: their shadow over the panes, now and then (not while the house sleeps)
    if (lit > .7 && !HWIN.still) { const sh = hWinShade(T, ph, q[2]); if (sh) { c.globalAlpha = .5 * k; c.fillStyle = '#3a1c0a'; c.fillRect(x + q[0] + sh[0], y + q[1], sh[1] - sh[0], q[3]); } }
  }
  // what it throws: a soft glow on the wall about each window, and a pool on the ground under the low ones
  const op = c.globalCompositeOperation, sm = c.imageSmoothingEnabled, gl = hGlowSpr(B.rgb); c.globalCompositeOperation = 'lighter'; c.imageSmoothingEnabled = true;
  for (const q of s.win) {
    const fl = hWinFlick(T, (x + q[0]) * 3.1 + q[1] * 1.7), cx = x + q[0] + q[2] / 2, cy = y + q[1] + q[3] / 2, r = max(q[2], q[3]) * B.halo[0] + B.halo[1];
    c.globalAlpha = min(1, B.halo[2] * k * fl); c.drawImage(gl, cx - r, cy - r, r * 2, r * 2);
    if (foot - (y + q[1] + q[3]) < B.pool[3]) { const rx = q[2] * B.pool[0] + 5, ry = B.pool[1]; c.globalAlpha = min(1, B.pool[2] * k * fl); c.drawImage(gl, cx - rx, foot + 1 - ry, rx * 2, ry * 2); }
  }
  c.globalCompositeOperation = op; c.imageSmoothingEnabled = sm; c.globalAlpha = 1;
}

// ---------------- the count on what is chosen ----------------
// in the corner of the frame about a chosen building (r: its frame, 3-overhead.js hLotRect): a small figure, and how many
// are inside. A home and the keep say it always (none is 0); anything else only while someone is in it
function hInsideMark(c, key, r) {
  const S = HS, L = S && S.lots[key]; if (!L || L.lv < 1 || hKeyRow(key) !== 'n') return;
  const n = hInsideN(key); if (!n && L.k !== 'house' && L.k !== 'keep') return;
  const s = String(n), w = textW(s) + 11, x = r[0] + r[2] - w - 1, y = r[1] + 1;
  c.fillStyle = 'rgba(18,13,31,.84)'; c.fillRect(x, y, w, 10);
  c.fillStyle = '#ffd98a'; c.fillRect(x + 3, y + 2, 2, 2); c.fillRect(x + 2, y + 5, 4, 3);   // (a head and shoulders)
  drawText(c, s, x + 8, y + 1, '#fff1a8');
}
