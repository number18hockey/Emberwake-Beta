// ============================================================
// THE HEARTH: danger you can read (brief phase 3). Beasts that warn before they bite and break when their leader falls,
// a den that is quiet when its pack runs, and eyes in the dark. The numbers are BALANCE_CONFIG.beasts
// ============================================================

SFX.growl = () => { tone('sawtooth', 86, 64, .8, .08); noise(.8, .14, 240, 120, 1.4, 'lowpass'); tone('square', 58, 52, .6, .03, .1); };
SFX.moan = () => { tone('sine', 172, 118, 1.4, .09); tone('triangle', 230, 160, 1.2, .04, .2); noise(1.2, .05, 400, 200, 2, 'bandpass', .1); };

// ---------------- the pack ----------------
// a calm pack you come near growls before it wakes: once each time you come, from the one nearest you
function hPackGrowl(q, U) {
  const c = HU.cmd, W = q.wb; if (!c || !hAlive(c) || W.dark || c.hid || U.some(u => u.lurk)) return;   /* (not a pack lying hidden in the pines: that one wants you close) */ const d = hypot(c.x - q.cx, c.y - q.cy), R = BALANCE_CONFIG.beasts.growl;
  if (d > R + 120) { W.growled = 0; return; } if (W.growled || d > R) return; W.growled = 1;
  let n = U[0], bd = 1e9; for (const u of U) { const e = hDist(u, c); if (e < bd) { bd = e; n = u; } }
  n.ang = atan2(c.y - n.y, c.x - n.x); n.growlT = HU.t; if (n.onScreen || d < 260) { sfx('growl', 300); hBark(n, 'GRRR', '#c9cdd8'); }
  if (!W.toldGrowl) { W.toldGrowl = 1; const w = hKindWord(n, U.length); hSay('A growl, low: ' + (U.length > 1 ? 'a pack of ' + U.length + ' ' + w + ' has' : 'a ' + w + ' has') + ' seen you. Come no nearer, or come ready.', '#c9cdd8'); }
}
// the leader down, or half of them: the rest run, all at once, and a den they kept is quiet (hSitesTick counts them as gone)
function hPackBreak(q, U) {
  const W = q.wb; W.st = 'gone'; W.t0 = HQ.t; q.home = null; q.broke = 1;
  for (const u of U) { u.flee = 400; u.crouch = 0; u.dart = 0; u.tgt = null; }
  const on = U.find(u => u.onScreen); if (on && q.cap && !hAlive(q.cap)) hBark(on, 'the pack breaks', '#c9cdd8');
}
// how far into its crouch a beast is (0 to 1), for the picture: low and wide, and still (13-figures.js)
function hCrouchK(u) { const k = (HU.t - u.crouch) / 5; return u.dart > HU.t && u.st === 'idle' ? clamp(k, 0, 1) : 0; }

// ---------------- a place and its people ----------------
// one of its own is hurt, or running, or in a fight: a place is not let go of while that is so (3.1)
function hSiteBusy(V) { const t = HU.t; for (const u of V.units) if (hAlive(u) && !u.prey && (t - (u.hurtT | 0) < 900 || u.flee > 0 || (u.sq && u.sq.fn && u.sq.fd < 420))) return true; return false; }
// what they are called, one or more
function hKindWord(u, n) { const k = u.pk || u.kind || 'foe', w = u.rcls ? 'outlaw' : k; return n > 1 ? (w === 'wolf' ? 'wolves' : w + 's') : w; }
// left with some of them still alive: say so, once, and say where they are (run off, or still at it): the place is not
// quiet, and it will not say it is
function hSiteFled(s, V, n, ran) { const u = V.units.find(o => !o.dead && !o.prey); if (!u) return; const w = n + ' ' + hKindWord(u, n);
  hSay(ran ? w + ' fled: ' + hSiteName(s) + " isn't quiet yet." : w + (n > 1 ? ' are' : ' is') + ' still at ' + hSiteName(s) + ": it isn't quiet yet.", '#b9bdd0'); }
// the place is quiet; the last of them, still running, are named going. (6.1: one event, one message: the words go into
// the chronicle here, and are handed back for the banner that tells of the place to say them: 17-sites.js hSiteCleared)
function hSiteRan(V) {
  if (!V) return ''; const L = V.units.filter(u => hAlive(u) && !u.prey && u.sq && u.sq.broke); if (!L.length) return ''; const n = L.length, w = hKindWord(L[0], n);
  const s = n > 1 ? 'The last ' + n + ' ' + w + ' flee into the trees.' : 'The last ' + w + ' flees into the trees.'; hLog(s, '#b9bdd0'); return s;
}

// ---------------- what you see of them ----------------
// eyes in the dark: a wolf's, a gaunt's, a dire wolf's, caught by whatever light there is (after the night is laid over all)
const HEYE = { wolf: 1, gaunt: 1, hound: 0 };
function hBeastEyes(c, al, nk) {
  if (nk < BALANCE_CONFIG.beasts.eyes) return; const a = clamp((nk - BALANCE_CONFIG.beasts.eyes) * 3, 0, 1);
  for (const u of HU.list) {
    if (!u.onScreen || u.team === 0 || !hAlive(u) || u.prey || !u.look) continue; const k = u.look.beast; if (!HEYE[k] && u.bk !== 'dire') continue;
    const B = HBEAST[k] || HBEAST.wolf, K = (u.look.k || 1), x = lerp(u.px, u.x, al), y = lerp(u.py, u.y, al), cr = u.crouch ? hCrouchK(u) : 0;
    const ex = x + u.face * (B.len / 2 - 2 + B.hx + B.hr * .25) * K, ey = y + (-(B.leg + B.ht) + 3 + B.hy - B.hr * .45) * K * (1 - cr * .26), w = (HU.t + u.id * 37) % 260 < 6 ? 0 : 1;   // (and now and then a blink)
    if (!w) continue; const col = k === 'gaunt' ? '255,138,61' : '255,211,90'; hGlowDot(c, ex, ey, 4, col, .55 * a * (u.lurk ? hVeil(u) : 1));
    c.globalAlpha = a; c.fillStyle = k === 'gaunt' ? '#ffb070' : '#fff1a8'; c.fillRect(round(ex), round(ey), 1, 1); c.globalAlpha = 1;
  }
}

// ---------------- the night roads (3.4) ----------------
// At night the dark's own come by the road: one band for every travel.night.every pixels the warden walks in the
// country (never on a lit stretch, never near home, never on the quiet road of the first days), heard first (a howl, a
// moan) from the side it will come from, travel.night.warn ticks before it comes out of the dark there, 420 to 500 px
// off. Fewer than before, and worse: travel.night.more more in each. A lit stretch (a burning waystone's safe ground, or
// a road of its region) is truly safe: nothing is counted on it, nothing comes there, what was heard keeps off, and a
// band already out turns back from the light. Small game still comes at night (17-sites.js hAmbTick)
const HNIGHT = { d: 0, lx: null, ly: null, due: null, bands: [], told: 0 };
const hCompass = a => ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'][((round(a / (PI / 4)) % 8) + 8) % 8];
// a lit stretch: the safe ground of a burning waystone, or a road (or bridge) in a region whose waystone burns, with its
// shoulders (a step either side of it is still in its lamps' light)
function hNightLit(x, y) {
  if (hWaySafe(x, y)) return true; if (!HWAY.kept || !HC.way || !HS.way) return false; const R = hRegAt(x, y); if (!R || !HS.way.lit[R.id]) return false;
  for (const [dx, dy] of [[0, 0], [12, 0], [-12, 0], [0, 12], [0, -12]]) { const k = hKindAt(x + dx, y + dy); if (k === HK.road || k === HK.bridge) return true; } return false;
}
// what comes, by the region you walk in, as the dark sent them before (wolves only past the home valley, or after the
// third day; the dead, and gaunts, where the dark is deep); or nothing
function hNightKind(R) {
  if (!R || hConqReg(R.id)) return null; const b = R.bio, deep = R.ring >= 2 || b === 'ash', L = [];
  if ((R.ring || hTownDay() > 3) && b !== 'ash') L.push(['wolf', .32]); if (deep || R.ring) L.push(['husk', deep ? .28 : .13]); if (deep) L.push(['gaunt', .12]);
  if (!L.length) return null; let r = Math.random() * L.reduce((s, q) => s + q[1], 0); for (const q of L) { r -= q[1]; if (r <= 0) return q[0]; } return L[0][0];
}
// where it comes out of the dark: on that side of you, out of the way of everything, never in the light
function hNightSpot(c, a) {
  const N = BALANCE_CONFIG.travel.night, mid = hMid(), half = hTownHalf();
  for (const da of [0, .3, -.3, .6, -.6, .9, -.9]) for (const d of [N.near[0], (N.near[0] + N.near[1]) / 2, N.near[1]]) {
    const b = a + da, x = c.x + cos(b) * d, y = c.y + sin(b) * d * .68;
    if (!hInCountry(x, y, 50) || hFree(x, y, 6, 1) || (abs(x - mid) < half + 170 && y > 30 && y < 340) || HC.sites.some(s => hypot(s.x - x, s.y - y) < s.r + 60) || hInCastle(x, y, 90) || hNightLit(x, y) || hOnClaim(x, y, N.home)) continue;
    return [x, y];
  }
  return null;
}
// heard: a howl, a thin cry, a moan, off to one side; and a line that says which way
function hNightWarn(k, a) {
  const w = hCompass(a); sfx(k === 'husk' ? 'moan' : 'howl', 0);
  hSay(k === 'wolf' ? 'A howl, off to the ' + w + '. Wolves have your scent.' : k === 'gaunt' ? 'A thin cry in the dark to the ' + w + ': gaunts, and they have seen your light.' : 'A moan from the ' + w + '. Something dead is walking this way.', '#ff9a8a');
}
// out of the dark: the band itself, into the country's own list (which lets it go once it is far behind you)
function hNightBand(k, R, x, y) {
  const L = HSITE.amb, m = BALANCE_CONFIG.travel.night.more; let q;
  if (k === 'wolf') q = hWildBand('wolf', 2 + R.ring + m, x, y, 1, { stalk: 1 }, L);
  else if (k === 'gaunt') q = hWildBand('gaunt', 2 + m, x, y, 2, { dark: 1, noRun: 1, bold: 1, stalk: 1, wake: 160 }, L);
  else q = hHuskBand(2 + R.ring + m, x, y, R.ring, L);
  q.night = 1; return q;
}
// the light: a band out of the dark turns back from it, and does not come again
function hNightTurn(q) {
  const U = q.units.filter(u => hAlive(u)); if (!U.length) return false; const W = q.wb;
  if (q.brain === hPackMind) { W.st = 'gone'; W.t0 = HQ.t; q.home = null; } else { W.seek = 0; W.wake = 0; q.ord = 'hold'; q.goal = null; q.path = null; }
  for (const u of U) { u.flee = 300; u.tgt = null; u.crouch = 0; u.dart = 0; u.calm = 0; if (u.st === 'wind') u.st = 'idle'; } return true;
}
function hNightTick() {
  const c = HU.cmd, N = BALANCE_CONFIG.travel.night, H = HNIGHT; if (!c || !HC.k || HU.t % 15) return;
  const night = G.dn <= .3, lit = hNightLit(c.x, c.y), off = c.st === 'down' || HSITE.ambT - HU.t > 600 || hOnClaim(c.x, c.y, N.home) || hWayQuietAt(c.x, c.y) || !hInCountry(c.x, c.y);   // (ambT held far off: a breather after a raid, 63-director.js; the spawner's own pace is never more than 580)
  if (H.lx !== null) { const s = hypot(c.x - H.lx, c.y - H.ly); if (night && !lit && !off && s < 300) H.d += s; } H.lx = c.x; H.ly = c.y;   // (a step of more than 300: the road taken, a fall: not walked)
  H.bands = H.bands.filter(q => q.units.some(u => hAlive(u)));
  if (lit) {   // (the light: what was heard keeps off, and what is out turns back)
    let n = 0; for (const q of H.bands) if (hNightTurn(q)) n++; H.bands = [];
    if (H.due || n) { hSay(n ? 'They will not come into the light: they turn back at its edge.' : 'Whatever it was keeps to the dark, off the lit road.', '#ffb347'); H.due = null; }
    return;
  }
  if (!night || off) { if (!night) H.due = null; return; }
  if (H.due) {
    if (HU.t < H.due.t) return; const p = hNightSpot(c, H.due.a);
    if (!p) { if (++H.due.n > 6) H.due = null; else H.due.t = HU.t + 30; return; }
    H.bands.push(hNightBand(H.due.k, HC.regs[H.due.reg], p[0], p[1])); H.d = 0; H.due = null; return;
  }
  if (H.d < N.every || HSITE.amb.length >= 13) return;
  const R = hRegAt(c.x, c.y), k = hNightKind(R); if (!k) return; const a = Math.random() * TAU; if (!hNightSpot(c, a)) return;
  H.due = { t: HU.t + N.warn, k, a, reg: R.id, n: 0 }; hNightWarn(k, a);
}
