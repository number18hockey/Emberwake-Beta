// ============================================================
//  THE HEARTH: the air of the country.
//  Mist lies on the cursed marsh, drifts through the pinewoods and lies wherever the land is dark (33-gloom.js); ash blows
//  across the ruined borderlands, and now and then a spark goes up out of it. After dark there are fireflies over the wood
//  and the vale, most of them near home, and out on the marsh there are wisps, which are not fireflies. One soldier in each squad carries a lantern after dark, and a rune cut into
//  the warden's blade or coat shows in the dark.
//    HAIR.m       the motes in view: 0 mist, 1 ash, 2 a firefly, 3 a wisp, 4 a spark      hGlowDot   a soft glow of a colour
//    hAirUnder    what the night darkens with the ground: the mist, the ash  (14-view.js asks, before the night)
//    hAirOver     what shines over the dark: the fireflies, the wisps, the sparks, the lanterns, the runes  (after it)
//    hAirLights   what of it opens the dark about it (28-witch.js asks)
// ============================================================
const HAIR = { m: [], t: -1, glow: new Map(), mist: null, n: [0, 0, 0, 0, 0] };
const HAIR_MAX = [12, 34, 22, 5, 10];
// a soft round glow of a colour ('r,g,b'), laid on as light is: it brightens what is under it and never darkens it
function hGlowSpr(rgb) {
  let s = HAIR.glow.get(rgb); if (s) return s; const [cv, g] = mk(32, 32), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(' + rgb + ',1)'); gr.addColorStop(.3, 'rgba(' + rgb + ',.5)'); gr.addColorStop(.65, 'rgba(' + rgb + ',.14)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)');
  g.fillStyle = gr; g.fillRect(0, 0, 32, 32); if (HAIR.glow.size > 60) HAIR.glow.clear(); HAIR.glow.set(rgb, cv); return cv;
}
function hGlowDot(c, x, y, r, rgb, a) {
  if (!(a > .01) || !(r > 0)) return; const s = hGlowSpr(rgb), op = c.globalCompositeOperation, ga = c.globalAlpha, sm = c.imageSmoothingEnabled;
  c.globalCompositeOperation = 'lighter'; c.globalAlpha = min(1, a); c.imageSmoothingEnabled = true; c.drawImage(s, x - r, y - r, r * 2, r * 2);
  c.imageSmoothingEnabled = sm; c.globalCompositeOperation = op; c.globalAlpha = ga;
}
// a bank of mist: a long soft cloud, pale
function hMistSpr() {
  if (HAIR.mist) return HAIR.mist; const [cv, g] = mk(96, 40); g.save(); g.scale(1, 40 / 96);
  const gr = g.createRadialGradient(48, 48, 0, 48, 48, 48); gr.addColorStop(0, 'rgba(214,222,232,1)'); gr.addColorStop(.5, 'rgba(206,214,226,.55)'); gr.addColorStop(1, 'rgba(200,210,224,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 96, 96); g.restore(); HAIR.mist = cv; return cv;
}

// ---------------- the motes ----------------
// made where the view is, of the land under them; moved a tick at a time; let go when they leave the view or end
function hAirMake(k, x, y) {
  const m = { k, x, y, vx: 0, vy: 0, t: 0, life: 600, ph: Math.random() * 6.3, r: 1, a: 1 }; HAIR.m.push(m); HAIR.n[k]++;
  if (k === 0) { m.vx = (Math.random() < .5 ? -1 : 1) * frand(.05, .14); m.vy = frand(-.02, .02); m.life = 900 + Math.random() * 900; m.r = frand(44, 80); m.a = frand(.07, .14); }
  else if (k === 1) { m.vx = frand(.22, .42); m.vy = frand(.1, .22); m.life = 220 + Math.random() * 260; m.a = frand(.35, .7); m.r = Math.random() < .25 ? 2 : 1; }
  else if (k === 2) { m.life = 500 + Math.random() * 600; m.vx = frand(-.15, .15); m.vy = frand(-.08, .08); }
  else if (k === 3) { m.life = 900 + Math.random() * 800; m.vx = frand(-.12, .12); m.vy = frand(-.06, .06); m.r = frand(8, 12); }
  else { m.vx = frand(-.08, .14); m.vy = frand(-.5, -.3); m.life = 70 + Math.random() * 80; }
  return m;
}
function hAirStep(L, T, Rt, B, t) {
  const A = HAIR, nk = hNightK(), C = HC;
  // something new, now and then, somewhere in view where the land would have it
  if (t % 3 === 0 && C.k) for (let n = 0; n < 2; n++) {
    const x = L - 40 + Math.random() * (Rt - L + 80), y = T - 20 + Math.random() * (B - T + 60); if (!hInCountry(x, y, 10) || hInTown(x - hMid(), y)) continue;
    const R = hRegAt(x, y), b = R.bio, k = hKindAt(x, y), r = Math.random(), g = hGloom(x, y);   // (g: how dark the land is there. Mist lies wherever it is dark, by day too, and the fireflies keep to the light: 33-gloom.js)
    if (k === HK.water || k === HK.road || k === HK.bridge) { if (b === 'fen' && k === HK.water && A.n[0] < HAIR_MAX[0] && r < .3) hAirMake(0, x, y); continue; }
    if (A.n[0] < HAIR_MAX[0] && !R.home && (b === 'fen' ? r < .35 : r < (g - .3) * .3 || ((k === HK.marsh || (k === HK.wood && b === 'wood')) && r < (nk > .3 ? .22 : .1)))) hAirMake(0, x, y);
    else if (b === 'ash' && A.n[1] < HAIR_MAX[1] && r < .9) hAirMake(1, x, y);
    else if (nk > .45 && A.n[2] < HAIR_MAX[2] * (1 - g * .75) && (b === 'wood' || b === 'vale' || b === 'moor') && k !== HK.rock && Math.random() < .6) hAirMake(2, x, y);
    if (nk > .4 && b === 'fen' && A.n[3] < HAIR_MAX[3] && (k === HK.marsh || k === HK.grass) && Math.random() < .03) hAirMake(3, x, y);
    if ((b === 'ash' || hDuskRed() > .06) && A.n[4] < HAIR_MAX[4] && Math.random() < .05) hAirMake(4, x, y);   // (and on the wind of a red dusk: 62-endgame.js)
  }
  const keep = [];
  for (const m of A.m) {
    m.t++;
    if (m.k === 2) { m.vx = clamp(m.vx + frand(-.03, .03), -.3, .3); m.vy = clamp(m.vy + frand(-.02, .02), -.16, .16); }
    else if (m.k === 3) { m.vx = clamp(m.vx + frand(-.01, .01), -.18, .18); m.vy = clamp(m.vy + frand(-.008, .008), -.1, .1); }
    else if (m.k === 4) m.vx += sin(m.t * .1 + m.ph) * .02;
    m.x += m.vx; m.y += m.vy;
    const gone = m.t > m.life || m.x < L - 200 || m.x > Rt + 200 || m.y < T - 140 || m.y > B + 140 || (m.k >= 2 && m.k <= 3 && nk < .3 && m.t > 30 && Math.random() < .02);
    if (gone) A.n[m.k]--; else keep.push(m);
  }
  A.m = keep;
}
// how solid a mote is over its life: in slowly, out slowly
const hAirFade = (m, a, b) => clamp(min(m.t / a, (m.life - m.t) / b), 0, 1);

// ---------------- the lanterns ----------------
// after dark, one in each of your squads carries a lantern (not a bowman: their hands are full): it lights the way, and
// it is what the enemy's archers see first. By day it is put out. (28-witch.js asks, every half second)
function hAirLanterns() {
  const night = G.dn <= .3;
  for (const u of HU.list) if (u.lantern && (!night || u.dead || u.gone || !u.sq || u.sq.team !== 0)) { u.lantern = 0; u.torch = 0; }
  if (!night) return;
  for (const q of HARMY.q) {
    if (!q || !q.n || q.units.some(u => u.lantern && hAlive(u))) continue;
    const can = q.units.filter(u => hAlive(u) && !(HKIT[u.kit] && HKIT[u.kit].range)), L = can.length ? can : q.units.filter(hAlive); if (!L.length) continue;
    let b = L[0], bd = 1e9; for (const u of L) { const d = hypot(u.x - q.cx, u.y - q.cy); if (d < bd) { bd = d; b = u; } }
    b.lantern = 1; b.torch = 42;
  }
}

// ---------------- drawing ----------------
// under the night: the mist and the ash
function hAirUnder(c, al) {
  const A = HAIR, L = TOWN.vl, T = TOWN.vt, Rt = L + TOWN.vw, B = T + TOWN.vh;
  if (A.t !== HU.t) {
    if (A.t < 0 || HU.t < A.t || HU.t - A.t > 60) { A.m = []; A.n = [0, 0, 0, 0, 0]; A.t = HU.t - 1; }   // (a new world, or a long while away: start again)
    const n = min(4, HU.t - A.t); for (let i = n - 1; i >= 0; i--) hAirStep(L, T, Rt, B, HU.t - i); A.t = HU.t;
  }
  const ms = hMistSpr(), sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = true;
  for (const m of A.m) if (m.k === 0) { c.globalAlpha = m.a * hAirFade(m, 160, 160); const w = m.r * 2, h = m.r * .84; c.drawImage(ms, m.x - w / 2, m.y - h / 2 - 6, w, h); }
  c.imageSmoothingEnabled = sm;
  for (const m of A.m) if (m.k === 1) { c.globalAlpha = m.a * hAirFade(m, 20, 40); c.fillStyle = (m.ph > 3.1 ? '#8b8794' : '#5e5760'); c.fillRect(round(m.x), round(m.y - 14 - sin(m.t * .05 + m.ph) * 4), m.r, m.r); }
  c.globalAlpha = 1;
}
// over the night: what shines in the dark
function hAirOver(c, al) {
  const A = HAIR, nk = hNightK(), t = HU.t;
  for (const m of A.m) {
    if (m.k === 2) { const on = sin(t * .07 + m.ph * 3) > .1, f = hAirFade(m, 30, 40) * nk; if (!on || f < .05) continue; const y = m.y - 10 + sin(t * .05 + m.ph) * 3; hGlowDot(c, m.x, y, 6, '200,255,120', .55 * f); c.globalAlpha = f; c.fillStyle = '#efffb0'; c.fillRect(round(m.x), round(y), 1, 1); }
    else if (m.k === 3) { const f = hAirFade(m, 90, 90) * nk, y = m.y - 14 + sin(t * .03 + m.ph) * 5; if (f < .05) continue; hGlowDot(c, m.x, y, m.r * (1 + .15 * sin(t * .11 + m.ph)), '143,245,200', .6 * f); c.globalAlpha = f; c.fillStyle = '#e6fff6'; c.fillRect(round(m.x), round(y), 2, 2); c.fillStyle = '#8ff5c8'; c.fillRect(round(m.x) - 1, round(y) + 2, 1, 1); c.fillRect(round(m.x) + 2, round(y) - 1, 1, 1); }
    else if (m.k === 4) { const f = hAirFade(m, 6, 30); hGlowDot(c, m.x, m.y - 6, 4, '255,150,60', .5 * f * (.4 + nk)); c.globalAlpha = f; c.fillStyle = m.t % 8 < 4 ? '#ffd35a' : '#ff8a3d'; c.fillRect(round(m.x), round(m.y - 6), 1, 1); }
  }
  c.globalAlpha = 1;
  // the lanterns carried, and the runes cut into the warden's own
  for (const u of HU.list) {
    if (!u.onScreen || u.dead || u.gone) continue; const x = lerp(u.px, u.x, al), y = lerp(u.py, u.y, al);
    if (u.lantern) {
      const s = u.face < 0 ? -1 : 1, bob = sin(t * .12 + u.id) * .8, lx = round(x + s * 5), ly = round(y - 12 + bob);
      c.fillStyle = '#2c2637'; c.fillRect(lx, ly - 2, 1, 2); c.fillStyle = '#3a3247'; c.fillRect(lx - 1, ly, 3, 4); c.fillStyle = '#ffd98a'; c.fillRect(lx, ly + 1, 1, 2);
      hGlowDot(c, lx + .5, ly + 2, 12 + sin(t * .3 + u.id) * .8, '255,196,110', .32 + .4 * nk);
    }
    if (u === HU.cmd && HS.witch && nk > .2) {
      const W = HS.witch, s = u.face < 0 ? -1 : 1;
      if (W.rune.w) { const R = HRUNE[W.rune.w]; hGlowDot(c, x + s * 6, y - 10, 5, hRgb(R.col).join(), (.3 + .2 * sin(t * .09)) * nk); }
      if (W.rune.a) { const R = HRUNE[W.rune.a], k = .5 + .5 * sin(t * .04); hGlowDot(c, x, y - 9, 13, hRgb(R.col).join(), (.1 + .08 * k) * nk); c.globalAlpha = (.3 + .3 * k) * nk; hGlyph(c, x, y + 5, R.g, R.col); c.globalAlpha = 1; }
    }
  }
}
// what opens the dark about it: the wisps (the lanterns open it themselves, as torches do)
function hAirLights(lights, x0, x1, y0, y1) { if (hNightK() < .2) return; for (const m of HAIR.m) if (m.k === 3 && m.x > x0 && m.x < x1 && m.y > y0 && m.y < y1) lights.push([m.x, m.y - 14, 24]); }
