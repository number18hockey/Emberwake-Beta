// ============================================================
//  THE HEARTH: how it answers you.
//  The small things that make a blow land and a load feel heavy: the view leaning ahead of the way you go, what flies
//  off a tool or a fall, embers off the hearth, a moment's stop when a big blow lands, numbers that jump up and then
//  drift (kept clear of one another), the stores along the top lit for a moment when they change, a life bar that shows
//  what a wound took before it drains, a breath bar that says no, and the edge of the screen reddening when you are
//  badly hurt. None of it is saved.
//    hFeelLead     the view's lead: where the warden is going, eased in and out (82-camera.js hCamAim adds it)
//    hFeelTick     a tick of it: embers off the hearth, dust at a run or a roll, dust and knocks at a building going up
//    hFeelChips    bits of wood, stone or ore off a stroke of a tool (hFeelStrike: off the side you work at)
//    hFeelBuilt    dust round a building finished
//    HFXK          how the new kinds of effect are drawn (hFxDraw asks it for any kind it does not know)
//    hFeelLit      what glows: drawn after the dark is laid on, so it shows at night
//    hFeelStack    a word or number kept clear of those already rising        hFeelPops   all of them, drawn
//    hFeelChip     a store along the top, lit green or red for a moment when it changes, and by how much
//    hFeelLife     the life bar's wound and mending        hFeelBreath   the breath bar's no        hFeelEdge   the red edge
// ============================================================
const HFEEL = { lx: 0, ly: 0, chip: {}, hp: -1, hpG: 0, hpT: 0, heal: -99, noBreath: -99, packFull: -99, bK: {} };
function hFeelReset() { Object.assign(HFEEL, { lx: 0, ly: 0, chip: {}, hp: -1, hpG: 0, hpT: 0, heal: -99, noBreath: -99, packFull: -99, bK: {} }); }

// ---------------- the view ----------------
// The way you are going: the view runs a little ahead of you (further the faster you go), and comes back quickly when
// you stop (6.9: it drifted on for a second). A tick at a time (82-camera.js hCamTick); BALANCE_CONFIG.cam.lead
function hFeelLead(u, vw, vh, free) {
  const F = HFEEL, vx = u.x - u.px, vy = u.y - u.py, go = free && hypot(vx, vy) > .15 && u.st !== 'down', K = BALANCE_CONFIG.cam.lead, k = go ? K.in : K.out;
  const tx = go ? clamp(vx * 24, -vw * .11, vw * .11) : 0, ty = go ? clamp(vy * 18, -vh * .09, vh * .09) : 0;
  F.lx += (tx - F.lx) * k; F.ly += (ty - F.ly) * k; if (!go && hypot(F.lx, F.ly) < K.rest) F.lx = F.ly = 0;   // (6.9: and then none at all, not a hair a tick for a second more)
  return [F.lx, F.ly];
}

// ---------------- a tick ----------------
function hFeelTick() {
  const S = HS, u = HU.cmd; if (!S || !u) return; const mid = hMid(), room = HU.fx.length < 110;
  // embers off the hearth while it burns (more of them the bigger it is)
  if (S.fire && !S.low && room && HU.t % max(5, 17 - S.fire * 1.5 | 0) === 0) {
    const s = hHearthSpr(), q = s.fire.length ? s.fire[(Math.random() * s.fire.length) | 0] : [s.ax, 6, 4];
    hFx('ember', mid - s.ax + q[0] + frand(-2, 2), HPLAN.fire - s.h + q[1] - 3, { life: 44 + ((Math.random() * 40) | 0), ph: Math.random() * 6.3, dr: frand(-.12, .12) });
  }
  // your feet: dust at a run, and behind a roll
  if (u.onScreen && !u.dead && u.st !== 'down') {
    const vx = u.x - u.px, vy = u.y - u.py, sp = hypot(vx, vy);
    if (u.st === 'roll' ? HU.t % 3 === 0 : sp > 1.6 && HU.t % 7 === 0) hFx('dust', u.x - vx * 2 + frand(-2, 2), u.y + frand(-1, 1), { life: 12 + ((Math.random() * 6) | 0) });
  }
  // a building going up: knocks and dust while it grows
  if (HU.t % 9 === 0) for (const key of S.queue) {
    const L = S.lots[key]; if (!L || !L.up) continue; const was = HFEEL.bK[key]; HFEEL.bK[key] = L.b; if (was === undefined || L.b <= was) continue;
    const r = hLotRect(key), x = r[0] + 6 + Math.random() * max(4, r[2] - 12), y = r[1] + r[3] - 2 - Math.random() * 6;
    if (Math.random() < .5) hFx('dust', x, y, { life: 16 }); else hFx('spark', x, y - 8 - Math.random() * 10, { life: 7 });
  }
}

// ---------------- what flies ----------------
// a stroke of a tool: chips in the colour of what it is cut from, thrown up and falling back
function hFeelChips(x, y, col, n, c2) {
  for (let i = 0; i < (n || 5); i++) { const a = -PI / 2 + frand(-1.25, 1.25), v = frand(.6, 1.5); hFx('chip', x + frand(-3, 3), y + frand(-2, 1), { life: 20 + ((Math.random() * 12) | 0), vx: cos(a) * v, vy: sin(a) * v * 1.05, col, c2: c2 || col, sz: Math.random() < .5 ? 2 : 1, fl: y + 4 + Math.random() * 3 }); }
}
// (light and dark of each: fresh-cut wood and bark, the stone's face and its shadow, and so on, so they read on grass)
const HCHIP = { wood: ['#f0d9a4', '#9a7148'], stone: ['#eeeaf6', '#8b8fa5'], food: ['#ff6a4a', '#8ee07a'], ore: ['#d8c8b0', '#f0a850'], crystal: ['#c4fff6', '#ffffff'], iron: ['#e2e6f0', '#7a8094'] };
function hFeelChipsOf(x, y, res, n) { const P = HCHIP[res] || HCHIP.stone; hFeelChips(x, y, P[0], n, P[1]); }
// a stroke on something lying about: chips off the side you are working at (and a spark off anything hard)
function hFeelStrike(n, many) {
  const u = HU.cmd, D = n && HNODE[n.k]; if (!D) return; const sx = u ? clamp(u.x - n.x, -5, 5) : 0;
  hFeelChipsOf(n.x + sx, n.y - 5, D.res, many ? 9 : 5);
  if (D.res !== 'wood' && D.res !== 'food') hFx('spark', n.x + sx, n.y - 6, { life: 6 });
}
// a building finished: dust thrown out from all along its foot
function hFeelBuilt(key) {
  const r = hLotRect(key); if (!r) return;
  for (let i = 0; i < 10; i++) hFx('dust', r[0] + 2 + (r[2] - 4) * (i / 9) + frand(-2, 2), r[1] + r[3] - 1 + frand(-2, 2), { life: 16 + ((Math.random() * 10) | 0) });
  hFx('puff', r[0] + r[2] / 2, r[1] + r[3] - 3, { life: 26, r: min(30, r[2] / 2) });
}
// the new kinds: (c, f, k, t) with k how far through its life it is, and t its age in ticks (between ticks too)
const HFXK = {
  chip: (c, f, k, t) => {
    let x = f.x + f.vx * t, y = f.y + f.vy * t + .085 * t * t; if (y > f.fl) { y = f.fl; x = f.x + f.vx * min(t, f.land || (f.land = t)); }
    c.globalAlpha = k > .7 ? (1 - k) / .3 : 1; c.fillStyle = (f.t & 2) ? f.c2 : f.col; c.fillRect(round(x), round(y), f.sz || 1, f.sz === 2 && y < f.fl ? 1 + (f.t & 1) : 1); c.globalAlpha = 1;   // (turning over as it flies)
  },
  puff: (c, f, k) => {
    const R = f.r || 10; c.fillStyle = '#c9b998';
    for (let i = 0; i < 5; i++) { const a = i * 1.257 + .4, d = R * (.25 + k * .75), s = max(1, round((1 - k) * 4 + 1)); c.globalAlpha = (1 - k) * .42; c.fillRect(round(f.x + cos(a) * d) - (s >> 1), round(f.y + sin(a) * d * .45 - k * 5) - (s >> 1), s, s); }
    c.globalAlpha = 1;
  },
  ember: null   // (drawn by hFeelLit, over the dark)
};
// what glows, over the night: embers rising off the hearth, flickering as they go
function hFeelLit(c, al) {
  for (const f of HU.fx) {
    if (f.k !== 'ember') continue; const t = f.t + al, k = t / f.life;
    const x = f.x + sin(t * .11 + f.ph) * 2.2 + f.dr * t, y = f.y - t * .42; c.globalAlpha = (1 - k) * (.55 + .45 * sin(t * .5 + f.ph * 3));
    c.fillStyle = k < .3 ? '#fff1a8' : k < .65 ? '#ffd35a' : '#ff8a3d'; c.fillRect(round(x), round(y), 1, 1);
  }
  c.globalAlpha = 1;
}

// ---------------- words that rise ----------------
// a new one is lifted clear of any still rising from the same place, so two blows in a row read as two numbers
const hPopRise = t => t < 7 ? t * 1.3 : 9.1 + (t - 7) * .26;
function hFeelStack(q) {
  const y0 = v => (v.y === undefined ? HPLAN.n - 44 : v.y) - hPopRise(v.t);
  for (let n = 0; n < 4; n++) { const hit = TOWN.pops.some(p => p.t < 24 && abs(p.x - q.x) < 18 && abs(y0(p) - y0(q)) < 8); if (!hit) break; q.y = (q.y === undefined ? HPLAN.n - 44 : q.y) - 8; }
  return q;
}
// (kept plain, 63-calm.js) a pop that is only a number: a blow ('12', '12!'), a gain ('+10'). Words ('hold E', a shout)
// are still kept in TOWN.pops, for what reads them, but none is drawn
const hPopNumber = s => /^[\d\s\/+\-.,:%x!]*$/.test(String(s));
// up quickly, then drifting, a little to one side; a hard blow's number big for a moment, a wound's white for one
function hFeelPops(c, al) {
  if (hMsgDown()) return;   // (the warden down: YOU ARE DOWN alone. 68-messages.js, 3.5)
  for (const q of TOWN.pops) {
    if (!hPopNumber(q.text)) continue;   // (kept plain: a blow's or a gain's number rises, no word does. 63-calm.js)
    const t = q.t + al, y0 = q.y === undefined ? HPLAN.n - 44 : q.y, x = q.x + (q.vx || 0) * t;
    c.globalAlpha = clamp((70 - t) / 20, 0, 1);
    textC(c, q.text, round(x), round(y0 - hPopRise(t)), q.dmg && q.t < 3 ? '#ffffff' : q.col, q.big && q.t < 5 ? 2 : 1, textO);
  }
  c.globalAlpha = 1;
}

// ---------------- the bars ----------------
// a store along the top: lit for a moment when it changes by more than a crumb (the fire's wood going one by one is not
// worth a flash; people, silver and renown are, by one), and the change shown under it
function hFeelChip(c, key, n, x, y, w, under, least = 2) {
  const F = HFEEL.chip, now = G.time; let q = F[key];
  if (!q || now - q.seen > 30) { F[key] = { n, t: -999, d: 0, seen: now }; return; }   // (first seen, or seen again after a while: nothing to light)
  q.seen = now; if (n !== q.n) { const d = n - q.n; q.d = now - q.t < 45 ? q.d + d : d; q.t = now; q.n = n; }
  const age = now - q.t; if (age >= 45 || abs(q.d) < least) return;
  const k = 1 - age / 45, up = q.d > 0, s = (up ? '+' : '') + q.d;
  c.globalAlpha = .34 * k; c.fillStyle = up ? '#7ddc6f' : '#e2483b'; c.fillRect(x - 1, y - 2, w + 3, 13);
  c.globalAlpha = 1;   // (kept plain: the lit chip says enough, and no number rises under it. 63-calm.js)
}
// the life bar: a wound leaves what it took lit pale for a moment, then drains away; mending flashes green
function hFeelLife(c, x, y, w, h, k) {
  const F = HFEEL, now = G.time;
  if (F.hp < 0) { F.hp = F.hpG = k; return; }
  if (k < F.hp - .002) { F.hpG = max(F.hpG, F.hp); F.hpT = now; }
  else if (k > F.hp + .025) F.heal = now;
  F.hp = k; if (F.hpG < k) F.hpG = k; else if (now - F.hpT > 28) F.hpG = max(k, F.hpG - .014);
  if (F.hpG > k + .003) { c.fillStyle = '#ffd9c0'; c.fillRect(x + round(w * k), y, max(1, round(w * (F.hpG - k))), h); }
  const ha = now - F.heal; if (ha < 24) { c.globalAlpha = .55 * (1 - ha / 24); c.fillStyle = '#b6ff9e'; c.fillRect(x, y, round(w * k), h); c.globalAlpha = 1; }
}
// the breath bar says no: a roll or a guard asked for with too little breath
function hFeelBreath(c, x, y, w, h) {
  const a = G.time - HFEEL.noBreath; if (a > 36 || ((a >> 2) & 1)) return;
  c.fillStyle = '#ff6b6b'; c.fillRect(x - 1, y - 1, w + 2, 1); c.fillRect(x - 1, y + h, w + 2, 1); c.fillRect(x - 1, y, 1, h); c.fillRect(x + w, y, 1, h);
}
const hFeelNoBreath = () => { if (G.time - HFEEL.noBreath > 20) { HFEEL.noBreath = G.time; sfx('deny'); } };
const hFeelPackLit = () => G.time - HFEEL.packFull < 48 && !((G.time >> 2) & 1);
// badly hurt: the edge of the screen reddens, beating slowly (softer, and still, in the calm setting)
function hFeelEdge(c, W, H, k) {
  if (k >= .3 || k <= 0) return; const calm = typeof calmOn === 'function' && calmOn(), deep = 1 - k / .3;
  const a = (calm ? .34 : .42 + .18 * sin(G.time * .11)) * (.55 + .45 * deep), g = c.createRadialGradient(W / 2, H / 2, min(W, H) * .3, W / 2, H / 2, hypot(W, H) / 2);
  g.addColorStop(0, 'rgba(196,24,30,0)'); g.addColorStop(.55, 'rgba(196,24,30,' + (a * .4).toFixed(3) + ')'); g.addColorStop(1, 'rgba(196,24,30,' + a.toFixed(3) + ')'); c.fillStyle = g; c.fillRect(0, 0, W, H);
}
