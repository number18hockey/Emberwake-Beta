// ============================================================
// THE HEARTH: danger you can read (brief phase 3). Beasts that warn before they bite and break when their leader falls,
// a den that is quiet when its pack runs, and eyes in the dark. The numbers are BALANCE_CONFIG.beasts
// ============================================================

// what the beasts and the dead sound like: a voice, never a note (hCry). A throat's buzz whose pitch never holds still,
// breath through it, a mouth that shapes the two into a vowel, and in a growl a rattle that never beats steady; it swells
// in and dies away, with nothing struck in it. A growl is low and rough, a snarl short and sharp, a roar deep and long, a
// howl one long cry that rises, holds and falls; the dead moan, the great dead groan, and a wraith wails like the wind; a
// dog barks twice. A horn is blown the same way: lips buzz in it as a throat does, and it shapes the buzz as a mouth
// does. It swells in, leaps up to its second note and holds; the dead's is low, wavers, and sinks at the end.
// (They were buzzing notes, struck or sliding: 01-core/1-core.js, the horn 6-army.js, the bark 56-livestock.js. A body
// that falls is a thud, and the blows of a fight are knocks and the ring of steel: 63-calm.js)
const HCRY = { w: null };
// a slow wander from -1 to 1, made once: 32 fresh values a second, eased from each to the next (played quicker or slower
// for a quicker or slower wander), its end meeting its start
function hCryWander() {
  if (HCRY.w && HCRY.w.sampleRate === AC.sampleRate) return HCRY.w;
  const sr = AC.sampleRate, step = Math.round(sr / 32), n = step * 128, b = AC.createBuffer(1, n, sr), d = b.getChannelData(0), P = [];
  for (let i = 0; i < 128; i++) P.push(Math.random() * 2 - 1); P.push(P[0]);
  for (let i = 0; i < n; i++) { const j = Math.floor(i / step), k = (1 - Math.cos((i - j * step) / step * Math.PI)) / 2; d[i] = P[j] * (1 - k) + P[j + 1] * k; }
  return (HCRY.w = b);
}
// o: dur, in seconds. f, p: the throat's pitch, and where it goes ([share of the way through, times f], ...). jit, jr: how
// far the pitch wanders off that (a share of f), and how many fresh turns it takes a second. air: breath, against the
// buzz. fm, open: the mouth, its resonances ([Hz, Q, gain], ...), all of them times open[0] at the start and open[1] at the
// end. rough, rate: how deep the rattle, and how many fresh turns a second. vol, a, r: how loud, and the share of it
// spent swelling in and dying away. at: how long from now it starts (now, if not given)
function hCry(o) {
  const t = AC.currentTime + (o.at || 0), d = o.dur, end = t + d, f = o.f, W = hCryWander(), go = [], op = o.open || [1, 1];
  const gain = v => { const g = AC.createGain(); g.gain.value = v; return g; };
  const loop = (b, rate) => { const s = AC.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = rate; go.push(s); return s; };
  const v = AC.createOscillator(); v.type = 'sawtooth'; go.push(v);
  o.p.forEach(([k, m], i) => i ? v.frequency.linearRampToValueAtTime(f * m, t + d * k) : v.frequency.setValueAtTime(f * m, t));
  const jg = gain(f * o.jit); loop(W, o.jr / 32).connect(jg); jg.connect(v.frequency);
  const am = gain(1 - (o.rough || 0) / 2), bg = gain(o.air); v.connect(am); loop(noiseBuf, 1).connect(bg); bg.connect(am);
  if (o.rough) { const rg = gain(o.rough / 2); loop(W, o.rate / 32).connect(rg); rg.connect(am.gain); }
  const g = AC.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(o.vol, t + d * o.a); g.gain.setValueAtTime(o.vol, end - d * o.r); g.gain.exponentialRampToValueAtTime(.0005, end); g.connect(master);
  for (const [hz, q, k] of o.fm) { const bp = AC.createBiquadFilter(), kg = gain(k); bp.type = 'bandpass'; bp.Q.value = q; bp.frequency.setValueAtTime(hz * op[0], t); bp.frequency.linearRampToValueAtTime(hz * op[1], end); am.connect(bp); bp.connect(kg); kg.connect(g); }
  for (const s of go) { if (s.buffer) s.start(t, Math.random() * (s.buffer === W ? 1 : .5)); else s.start(t); s.stop(end + .05); }
}
// each voice. (The dead: a husk moans as it comes for you, and at night from the dark, 17-sites.js hMobMind; a bone golem
// and the great ones groan, 30-bestiary.js; a bog wraith wails.) again: a second cry that long after the first, a
// little lower (a dog's two barks)
const HCRY_OF = {
  growl: { dur: 1.1, f: 80, p: [[0, 1], [.3, 1.12], [1, .85]], jit: .06, jr: 10, air: 4, fm: [[320, 3, 1], [900, 4, .45], [2300, 5, .15]], open: [.9, 1], rough: .85, rate: 84, vol: .16, a: .18, r: .35 },
  snarl: { dur: .6, f: 120, p: [[0, 1], [.25, 1.2], [1, .9]], jit: .08, jr: 14, air: 6, fm: [[500, 2.5, 1], [1400, 3.5, .7], [3000, 4, .35]], open: [.8, 1.1], rough: .7, rate: 100, vol: .18, a: .12, r: .4 },
  roar: { dur: 1.4, f: 58, p: [[0, .9], [.35, 1.1], [1, .8]], jit: .05, jr: 8, air: 3.5, fm: [[260, 2.5, 1], [700, 3, .6], [1900, 4, .25]], open: [.8, 1.15], rough: .6, rate: 50, vol: .32, a: .2, r: .4 },
  howl: { dur: 2.2, f: 320, p: [[0, 1], [.3, 1.55], [.6, 1.55], [1, 1.1]], jit: .02, jr: 12, air: 1, fm: [[700, 3, 1], [1150, 4, .5], [2600, 6, .12]], open: [.75, 1], vol: .14, a: .25, r: .3 },
  moan: { dur: 1.6, f: 100, p: [[0, .95], [.35, 1.06], [1, .78]], jit: .05, jr: 9, air: 3, fm: [[420, 5, 1], [760, 6, .6], [2500, 8, .12]], open: [1, .85], rough: .35, rate: 20, vol: .16, a: .3, r: .4 },
  groan: { dur: 1.8, f: 62, p: [[0, .9], [.4, 1.05], [1, .75]], jit: .05, jr: 8, air: 6, fm: [[300, 2, 1], [620, 2.5, .6], [2100, 4, .25]], open: [1, .85], rough: .45, rate: 30, vol: .24, a: .25, r: .4 },
  wail: { dur: 1.5, f: 400, p: [[0, .9], [.35, 1.4], [1, .8]], jit: .04, jr: 10, air: 7, fm: [[900, 6, 1], [1500, 7, .5], [3200, 8, .2]], open: [.7, 1], rough: .25, rate: 15, vol: .08, a: .3, r: .45 },
  bark: { dur: .2, f: 400, p: [[0, .8], [.3, 1.1], [1, .7]], jit: .06, jr: 24, air: 3, fm: [[650, 3, 1], [1400, 4, .7], [2900, 5, .3]], open: [.95, 1.05], rough: .5, rate: 70, vol: .07, a: .12, r: .55, again: .26 },   // (a dog in the town, at a foe: 56-livestock.js)
  horn: { dur: 1.5, f: 147, p: [[0, .9], [.07, 1], [.4, 1], [.44, 1.5], [.85, 1.49], [1, 1.42]], jit: .006, jr: 6, air: .35, fm: [[520, 1.4, 1], [1150, 1.8, .6], [2300, 2.5, .3]], open: [.9, 1.05], vol: .11, a: .14, r: .25 },   // (ours: a squad sent out, a raid, a rally, a hold taken)
  choirhorn: { dur: 1.9, f: 98, p: [[0, .88], [.1, 1], [.6, 1.02], [1, .86]], jit: .012, jr: 5, air: .7, fm: [[400, 1.6, 1], [850, 2, .5], [1900, 3, .18]], open: [.9, .85], rough: .25, rate: 9, vol: .23, a: .2, r: .35 }   // (the dead's, when their host is hurt: 30-bestiary.js)
};
for (const k in HCRY_OF) { const o = HCRY_OF[k]; SFX[k] = () => { hCry(o); if (o.again) hCry(Object.assign({}, o, { at: o.again, f: o.f * .92 })); }; }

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
// out of the dark: the band itself, into the country's own list (which lets it go once it is far behind you). Where the land
// is darkest a band comes for a shorter walk (hNightTick), and as many times fewer are in it: 33-gloom.js
function hNightBand(k, R, x, y) {
  const L = HSITE.amb, m = BALANCE_CONFIG.travel.night.more, of = hGloomOften(hGloom(x, y)), few = n => max(1, hGloomFew(n, of)); let q;
  if (k === 'wolf') q = hWildBand('wolf', few(2 + R.ring + m + (R.home ? 0 : hTraitK('pack', 0))), x, y, 1, { stalk: 1 }, L);
  else if (k === 'gaunt') q = hWildBand('gaunt', few(2 + m), x, y, 2, { dark: 1, noRun: 1, bold: 1, stalk: 1, wake: 160 }, L);
  else q = hHuskBand(few(2 + R.ring + m), x, y, R.ring, L);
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
  if (H.lx !== null) { const s = hypot(c.x - H.lx, c.y - H.ly); if (night && !lit && !off && s < 300) H.d += s * hGloomOften(hGloom(c.x, c.y)); } H.lx = c.x; H.ly = c.y;   // (a step of more than 300: the road taken, a fall: not walked)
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
  if (H.d < N.every * hTraitK('walk') || HSITE.amb.length >= 13) return;   // (QUIET DAYS, and the nights that make up for them: 90-flow.js)
  const R = hRegAt(c.x, c.y), k = hNightKind(R); if (!k) return; const a = Math.random() * TAU; if (!hNightSpot(c, a)) return;
  H.due = { t: HU.t + N.warn, k, a, reg: R.id, n: 0 }; hNightWarn(k, a);
}
