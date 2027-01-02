// ============================================================
//  THE HEARTH: everyone who walks the country, and how they fight.
//  Seen from above, every body is a unit: you, your soldiers, the beasts, the dark's things, other wardens' men.
//  A unit stands at x, y, looks along ang, and is moved each tick toward wherever its brain last pointed it (mx, my).
//    hUnit            makes one                         hUnitsTick      a tick of all of them, their arrows and their dead
//    hAttack/hStrike  a blow: wound up, landed, got over (HKIT says how long each kind of weapon takes)
//    hHit             what a blow does: shields stop what comes from the front, a blow from the side or behind
//                     bites deeper, a set pike stops a charge, and every wound is felt in the nerve. A soldier's rank
//                     arts (6-army.js) come in here too: riposte, impale, sunder, a dodge, the throat-cutter
//    hMorale          nerve: outnumbered and bleeding they break and run; near friends and the warden they hold
//    hFight / hFoeNear / hWalkTo    what brains are built from: close and strike (or stand off and shoot), choose, walk
//  Teams: 0 yours, 1 the wild, 2 the dark, 3 and up the other wardens.
// ============================================================
const HU = { list: [], grid: null, used: [], gw: 0, gh: 0, cmd: null, projs: [], fx: [], id: 0, t: 0, spr: new Map(), kills: 0, truce: {} };
// reach and arc (half-width, radians) of a blow; wind: ticks before it lands; rec: ticks after; dmg; kb: how hard it shoves
const HKIT = {
  sword: { reach: 15, arc: .95, wind: 11, rec: 15, dmg: 10, kb: 1.6, snd: 'swing' },
  spear: { reach: 27, arc: .36, wind: 15, rec: 19, dmg: 11, kb: 1.2, snd: 'thrust', pike: 1 },
  bow: { range: 180, wind: 30, rec: 22, dmg: 9, shot: 4.6, min: 30, snd: 'bolt' },
  axe: { reach: 18, arc: 1.25, wind: 25, rec: 27, dmg: 21, kb: 3.4, snd: 'heavy', cleave: 1, heavy: 1 },
  club: { reach: 14, arc: .9, wind: 14, rec: 18, dmg: 8, kb: 2, snd: 'swing' },
  torch: { reach: 13, arc: .8, wind: 13, rec: 17, dmg: 6, kb: 1, snd: 'swing2', burn: 1 },
  knife: { reach: 11, arc: .7, wind: 7, rec: 11, dmg: 6, kb: .6, snd: 'swing2', stab: 1 },
  bite: { reach: 11, arc: .8, wind: BALANCE_CONFIG.beasts.bite.wind, rec: BALANCE_CONFIG.beasts.bite.rec, dmg: 8, kb: 1, lunge: 2.4 },   // (a bite long enough to read: BALANCE_CONFIG.beasts)
  gore: { reach: 13, arc: .6, wind: 11, rec: 28, dmg: 13, kb: 4.2, lunge: 3.2, charge: 1 },
  maul: { reach: 17, arc: 1.2, wind: 21, rec: 25, dmg: 22, kb: 3.6, snd: 'heavy', cleave: 1, heavy: 1 },
  claw: { reach: 12, arc: .85, wind: 15, rec: 21, dmg: 9, kb: 1, snd: 'swing2' },
  stoop: { reach: 12, arc: 1.4, wind: 5, rec: 46, dmg: 6, kb: .4 },
  fist: { reach: 10, arc: .8, wind: 10, rec: 16, dmg: 4, kb: 1 }
};
function hUnit(o) {
  const u = Object.assign({
    id: ++HU.id, team: 0, x: 0, y: 0, px: 0, py: 0, r: 4, ang: 0, face: 1, hp: 50, maxhp: 50, spd: 1.1, pace: 1, kit: 'fist', dm: 1, sh: 0, arm: 0, light: 0, mass: 1, skill: .5,
    nerve: 60, mor: 60, st: 'idle', stT: 0, cd: 0, aa: 0, tgt: null, mx: null, my: null, kx: 0, ky: 0, path: null, pi: 0, pathT: 0, gx: 0, gy: 0, stuck: 0,
    sq: null, sx: 0, sy: 0, sa: 0, flee: 0, dead: false, gone: false, deadT: 0, walk: 0, moving: 0, flash: 0, blk: null, brace: 0, calm: 0, fly: 0, look: null, brain: null, name: ''
  }, o);
  u.px = u.x; u.py = u.y; if (!o.mor) u.mor = u.nerve; hDiffFoe(u); HU.list.push(u); return u;   // (how hard the country is: 73-difficulty.js)
}
const hAlive = u => !!u && !u.dead && !u.gone && u.st !== 'down';
const hDist = (a, b) => hypot(a.x - b.x, a.y - b.y);
// who is whose enemy. The wild is nobody's until it is roused (calm); someone creeping through a wood is not seen until close;
// and a warden you have a truce with is not your enemy, nor you theirs (HU.truce, by team). Nobody may choose a warden
// just woken, in the keep or on the road home (safeT), and a raid's people do not look for one who hides or has left the
// town behind (noRaid): 64-waking.js
function hHostile(u, o, d) { return o.team !== u.team && !o.calm && !u.calm && !(o.safeT > HU.t) && !(o.noRaid && u.raid) && !(HU.truce[o.team] && u.team === 0) && !(HU.truce[u.team] && o.team === 0) && !(o.sneak && d > 46 && hKindAt(o.x, o.y) === HK.wood) && !hWayQuietSpare(u, o); }   // (the quiet road's walkers: 49-wayside.js)
// ---------------- who is near whom ----------------
function hGridBuild() {
  const U = HU; if (!U.grid) { U.gw = HC.W >> 5; U.gh = HC.H >> 5; U.grid = new Array(U.gw * U.gh); } for (const i of U.used) U.grid[i].length = 0; U.used.length = 0;
  for (const u of U.list) { if (u.dead || u.gone) continue; const i = clamp((u.y - HC.y0) >> 5, 0, U.gh - 1) * U.gw + clamp((u.x - HC.x0) >> 5, 0, U.gw - 1); let a = U.grid[i]; if (!a) a = U.grid[i] = []; if (!a.length) U.used.push(i); a.push(u); }
}
// (fn is called for everyone in the squares a circle touches: it must measure for itself)
function hNear(x, y, r, fn) {
  const U = HU; if (!U.grid) return; const i0 = max(0, (x - r - HC.x0) >> 5), i1 = min(U.gw - 1, (x + r - HC.x0) >> 5), j0 = max(0, (y - r - HC.y0) >> 5), j1 = min(U.gh - 1, (y + r - HC.y0) >> 5);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const a = U.grid[j * U.gw + i]; if (a) for (let k = 0; k < a.length; k++) fn(a[k]); }
}
// the best enemy within R: the nearest, unless score(o, d) says otherwise (lower is better)
function hFoeNear(u, R, score) {
  let best = null, bs = 1e9;
  hNear(u.x, u.y, R, o => { if (o === u || !hAlive(o)) return; const d = hDist(u, o); if (d > R || !hHostile(u, o, d)) return; const s = score ? score(o, d) : d; if (s < bs) { bs = s; best = o; } });
  return best;
}
function hCount(x, y, R, team, foes) { let n = 0; hNear(x, y, R, o => { if (hAlive(o) && !o.calm && (foes ? o.team !== team : o.team === team) && hypot(o.x - x, o.y - y) <= R) n += o.mass > 1.4 ? 2 : 1; }); return n; }

// ---------------- a tick of everyone ----------------
// a world has opened: nobody is anywhere yet
function hUnitsBegin() { const U = HU; hClocksBegin(U.t); U.list = []; U.projs = []; U.fx = []; U.cmd = null; U.t = 0; U.kills = 0; U.truce = {}; U.grid = null; U.used = []; HQ.list = []; HQ.t = 0; }
// (was: HU.t as it stood. That clock starts at nothing with each town, and so does the game's own, G.time, though the page is
// the same: what was done "at such a time" in the town before would else lie in the future of this one, and be waited for
// as long as that town was played. Whatever is kept by either of them outside a save and outside the units is named here,
// and so is what was still going on there: a rest until dawn, the light held on a first night, lines not yet said)
function hClocksBegin(was) {
  if (HS) for (const r of HS.rivals || []) if (r.termsT > 0) r.termsT = max(1, r.termsT - was);   // (an answer to terms on the road: read out of the save by the clock as it stood, 7-raids.js hRaidLoad)
  HGAME.fox = null; HGAME.henOf = 0; HGAME.tramp = {}; HGAME.trod.clear(); HGAME.gone.clear();   // (68-wildlife.js: the fox, and what it was at)
  HSWAY.tripT = 0; HDEN.hintT = HSTONE.t = HSTONE.deny = -1e9; HMUD.stepT = 0;   // (67-sway.js, 95-dens.js, 72-throw.js, 65-wet-ground.js)
  HWD.abuf = HWD.rbuf = -99; HWD.combo = HWD.comboT = HWD.spent = HWD.bankT = 0; HWD.putT = -9999; HWD.salveT = HWD.weakT = undefined;   // (15-warden.js, 72-breath.js)
  HFH.n1 = null; HREST.on = 0; HARMY.guardT = -1e9; HYARD.f = {}; HWORN.gapT = -1e9; HRUI.leave = 0;   // (69-first-hour.js, 65-orders.js, 81-muster.js, 97-worn.js, 24-realm-ui.js)
  HMSG.dockT = -1e9; HFH.dockN = -1; HUI.toasts.length = 0; if (Array.isArray(G.bannerQ)) G.bannerQ.length = 0; G.banner = null;   // (68-messages.js: the queue before the banner, or the next of it would come up)
  HEC.said = HEC.saidW = HEC.warn = HEC.away = HEC.gw = null; HEC.eveDay = HEC.fullT = undefined;   // (90-flow.js: when the store was last said to run short, or to be too bare for the fire's night, or full; what came in while the warden was away; the wood the gates took)
  HARMY.t = HARMY.rally = HARMY.foeT = HARMY.hintT = 0; HARMY.promQ = [];   // (6-army.js. t: whoever led a squad leads it when the town opens, 96-leaders.js)
  HFH.hint = null; HJOB.pick = HJOB.follow = null; HHEART.festD = 0; HWORK.told = {}; HWORK.waitK = {}; HWORK.waitT = 0;   // (69-first-hour.js, 92-people.js, 96-hearts.js; 52-works.js: a building waits for hands, said once for each)
  HGL.out.length = 0; HKIN.roarT = 0; HWORN.cur = null; if (G.saidAt) G.saidAt.clear();   // (93-goals.js: what goods last went on; 19-emberkin.js: the roar; 97-worn.js: the words over somebody; 68-messages.js: when each line was last said)
  HCONQ.tal = {}; HCONQ.raise = []; HCONQ.surge = 0;   // (53-conquest.js: who stood at a siege's horn, a banner going up. HCONQ.old is the load's to say)
}
function hUnitsTick() {
  const U = HU; U.t++; hGridBuild(); let gone = false;
  for (const u of U.list) {
    u.px = u.x; u.py = u.y; if (u.gone) { gone = true; continue; } if (u.dead) { if (++u.deadT > 1500) u.gone = true; continue; }
    if (u.pup) { hCoPupTick(u); continue; }   // (moved by another game: a friend's warden here, or the host's people in a friend's game. 98-together.js)
    if (u.onlineRemote) {
      const dx = u.netX - u.x, dy = u.netY - u.y;
      u.x += dx * .35; u.y += dy * .35;
      const step = hypot(u.x - u.px, u.y - u.py);
      u.moving = step > .08 ? min(1, step / max(.1, u.spd)) : 0;
      if (u.moving) u.walk += step * .2;
      continue;
    }
    hUnitTick(u);
  }
  hProjTick(); for (let i = U.fx.length - 1; i >= 0; i--) if (++U.fx[i].t >= U.fx[i].life) U.fx.splice(i, 1);
  if (gone) U.list = U.list.filter(u => !u.gone);
}
function hUnitTick(u) {
  if (u.flash > 0) u.flash--; if (u.cd > 0) u.cd--; if (u.inv > 0) u.inv--; if (u.st === 'down') return;
  if (u.tgt && !hAlive(u.tgt)) u.tgt = null;
  if (u.st === 'stun') { if (--u.stT <= 0) u.st = 'idle'; }
  else if (u.st === 'wind') { if (--u.stT <= 0) hStrike(u); }
  else if (u.st === 'rec') { if (--u.stT <= 0) { u.st = 'idle'; u.cd = max(u.cd, round((2 + Math.random() * 12) * (1.5 - u.skill))); } }
  u.mx = null; u.pace = 1; u.brace = 0;
  if (u.rout) hRoutStep(u); else if (u.flee > 0) hFleeStep(u); else if (u.brain) u.brain(u);   // (4.15: routed, off the map: 7-raids.js)
  if (HWITCH.zones.length) hWitchDodge(u);   // (something about to land where they stand: out of it, if they see it in time)
  if (u.nerve < 900 && (HU.t + u.id) % 20 === 0) hMorale(u);
  hMove(u);
}
// two of one side both at close quarters with their foes stand a little further apart, so that each is seen as a shape of
// its own (3.8, view.crowd); marching or standing in rank they keep their places (16-squads.js: 11 px)
function hCrowded(u, o) { const C = BALANCE_CONFIG.view.crowd, a = u.tgt, b = o.tgt; return !!(a && b && !a.dead && !b.dead && hypot(u.x - a.x, u.y - a.y) < C.near && hypot(o.x - b.x, o.y - b.y) < C.near); }
function hMove(u) {
  let vx = 0, vy = 0, want = 0; const K = u.st === 'stun' ? 0 : u.st === 'wind' ? (u.lung ? 0 : .25) : u.st === 'rec' ? .45 : u.st === 'roll' || u.st === 'guard' ? 0 : 1;
  if (u.mx !== null && K) { const dx = u.mx - u.x, dy = u.my - u.y, d = hypot(dx, dy); if (d > .6) { const sp = min(d, u.spd * u.pace * hTreePaceK(u) * K * (u.lame > HU.t ? .55 : 1) * (u.limp && u.hp < u.maxhp * BALANCE_CONFIG.beasts.limp.at ? BALANCE_CONFIG.beasts.limp.pace : 1) * (u.haste > HU.t ? 1.22 : 1) * (u.team === 0 && HWAY.kept ? hWayPace(u) : 1) * (u === HU.cmd ? hWeightK() : 1) * (u.fly ? 1 : hWxPaceOf(u) / hSlowOf(u))); vx = dx / d * sp; vy = dy / d * sp; want = sp; } }
  if (u.dash) { vx += u.dash[0]; vy += u.dash[1]; if (--u.dash[2] <= 0) u.dash = null; }
  // bodies do not pass through one another
  if (!u.ghost) hNear(u.x, u.y, 14, o => {
    if (o === u || o.dead || o.st === 'down' || o.fly !== u.fly || o.ghost) return; const dx = u.x - o.x, dy = u.y - o.y, d = hypot(dx, dy), m = u.r + o.r + (o.team === u.team ? (hCrowded(u, o) ? BALANCE_CONFIG.view.crowd.gap : 1.5) : (o.tgt === u || u.tgt === o) && !u.cap && !o.cap ? BALANCE_CONFIG.view.crowd.foe : 0);
    if (d < m && d > .01) { const k = (m - d) * (o.team === u.team ? .2 : .42) * min(2, o.mass / u.mass); vx += dx / d * k; vy += dy / d * k; } else if (d <= .01) { vx += hh(u.id, o.id, 3) - .5; vy += hh(o.id, u.id, 4) - .5; }
  });
  vx += u.kx; vy += u.ky; u.kx *= .78; u.ky *= .78; if (abs(u.kx) < .05) u.kx = 0; if (abs(u.ky) < .05) u.ky = 0;
  u.blk = null; u.blkT = 0;
  if (vx || vy) {
    HSWIM.me = u === HU.cmd;   // (the warden alone may go into deep water: 66-lands.js)
    if (u.fly || hFree(u.x, u.y, u.r, u.team)) { u.x += vx; u.y += vy; }   // (in the air, or already inside something: nothing holds them)
    else {
      let mv = 0, b = hFree(u.x + vx, u.y, u.r, u.team); if (!b) { u.x += vx; if (abs(vx) >= .05) mv = 1; } else if (b !== 1) u.blk = b; else u.blkT = 1; b = hFree(u.x, u.y + vy, u.r, u.team); if (!b) { u.y += vy; if (abs(vy) >= .05) mv = 1; } else if (b !== 1) u.blk = b; else u.blkT = 1;   // (what held them: a thing that stands there, or the ground itself)
      // (2.14: held on one axis with nothing asked on the other, they slide along the thing: toward whichever side of it
      // is nearer open ground. And held for a while with a direction pressed, a nudge sets them free)
      if (u === HU.cmd && (u.blk || u.blkT) && want) { const M = BALANCE_CONFIG.move, sp = max(.6, want * .7);
        if (abs(vy) < .05 && abs(vx) >= .05) { const up = !hFree(u.x, u.y - sp, u.r, u.team), dn = !hFree(u.x, u.y + sp, u.r, u.team); if (up && (!dn || (u.blk && u.y - u.blk.y0 < u.blk.y1 - u.y))) u.y -= sp; else if (dn) u.y += sp; }
        else if (abs(vx) < .05 && abs(vy) >= .05) { const lf = !hFree(u.x - sp, u.y, u.r, u.team), rt = !hFree(u.x + sp, u.y, u.r, u.team); if (lf && (!rt || (u.blk && u.x - u.blk.x0 < u.blk.x1 - u.x))) u.x -= sp; else if (rt) u.x += sp; }
        // (held on both: the corner of a thing, met aslant. They step clear of it by the shortest way, and the next step slides)
        else if (!mv && u.blk && u.blk.x1 !== undefined) { const b = u.blk, es = [[-(u.x + u.r - b.x0), 0], [b.x1 - (u.x - u.r), 0], [0, -(u.y + u.r - b.y0)], [0, b.y1 - (u.y - u.r)]].sort((p, q) => (abs(p[0]) + abs(p[1])) - (abs(q[0]) + abs(q[1])));
          for (const [ex, ey] of es) { const X = u.x + sign(ex) * min(sp, abs(ex) + .5), Y = u.y + sign(ey) * min(sp, abs(ey) + .5); if (!hFree(X, Y, u.r, u.team)) { u.x = X; u.y = Y; break; } } }
        if (u.stuck >= M.unstick) { for (const [ox, oy] of [[0, -1], [0, 1], [-1, 0], [1, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]]) { const X = u.x + ox * M.nudge, Y = u.y + oy * M.nudge; if (!hFree(X, Y, u.r, u.team) && !hFree(X + vx, Y + vy, u.r, u.team)) { u.x = X; u.y = Y; u.stuck = 0; break; } } } }
    }
    if (!hInCountry(u.x, u.y, 4)) { u.x = clamp(u.x, HC.x0 + 5, HC.x0 + HC.W - 5); u.y = clamp(u.y, HC.y0 + 5, HC.y0 + HC.H - 5); }
    HSWIM.me = false;
  }
  const sp = hypot(u.x - u.px, u.y - u.py); u.moving = sp > .12 ? min(1, sp / u.spd) : 0; if (u.moving) u.walk += sp * .2;
  // (held up: going at less than a third of what they would. Creeping along the side of a thing is being held up too)
  if (u.mx !== null && K && sp < max(.1, want * .3) && hypot(u.mx - u.x, u.my - u.y) > 6) u.stuck++; else u.stuck = 0;
  // (and so is going to and fro at the corner of a thing and getting nowhere: where they stood a while ago is looked at)
  if (u.mx === null || !K || u.lp || u.fly) u.wT = 0;
  else {
    if (u.blk && !u.blk.g || u.blkT) u.wB = (u.wB | 0) + 1;
    if (!u.wT) { u.wT = HU.t + 24; u.wx = u.x; u.wy = u.y; u.wB = 0; }
    else if (HU.t >= u.wT) { if (u.wB > 5 && hypot(u.x - u.wx, u.y - u.wy) < 4 * u.spd * u.pace && hypot(u.mx - u.x, u.my - u.y) > 6) u.lpAsk = HU.t + 2; u.wT = HU.t + 24; u.wx = u.x; u.wy = u.y; u.wB = 0; }
  }
  if (u.st === 'idle' || u.st === 'rec') { if (u.aim !== undefined) u.ang = u.aim; else if (u.tgt) u.ang = atan2(u.tgt.y - u.y, u.tgt.x - u.x); else if (u.moving > .3 && u.mx !== null) u.ang = atan2(u.my - u.y, u.mx - u.x); else if (u.sq && u.atSlot) u.ang = u.sa; }
  const c = cos(u.ang); if (c > .25) u.face = 1; else if (c < -.25) u.face = -1;
}
// ---------------- walking somewhere ----------------
// Point a unit at a place: straight at it when the way is open, else along a path (found again when the place has moved)
// Something small stands in the way that the map of the ground does not know (a trunk, a stone, a low wall, the rim
// of a pool). The way round it is looked for close by, on a fine grid that knows every box: steps of 4, 112 each way.
// Gives the turns of it as [x, y] pairs, ending as near the place as can be got to; or null if that is no nearer than here.
const HLP = { n: 57, seen: new Uint16Array(57 * 57), from: new Int16Array(57 * 57), q: new Int16Array(57 * 57), run: 0 };
function hLocalPath(u, x, y) {
  const N = HLP.n, h = N >> 1, S = 4, ox = u.x - h * S, oy = u.y - h * S, seen = HLP.seen, from = HLP.from, Q = HLP.q; if (++HLP.run > 65000) { HLP.run = 1; seen.fill(0); }
  const run = HLP.run, tx = clamp(round((x - ox) / S), 0, N - 1), ty = clamp(round((y - oy) / S), 0, N - 1), start = h * N + h, d0 = hypot(h - tx, h - ty); let a = 0, b = 0, best = start, bd = d0;
  Q[b++] = start; seen[start] = run; from[start] = -1;
  while (a < b) {
    const o = Q[a++], cx = o % N, cy = (o / N) | 0, d = hypot(cx - tx, cy - ty); if (d < bd) { bd = d; best = o; if (d < 1) break; }
    for (let k = 0; k < 8; k++) {
      const ex = HPF_DX[k], ey = HPF_DY[k], X = cx + ex, Y = cy + ey; if (X < 0 || Y < 0 || X >= N || Y >= N) continue; const p = Y * N + X; if (seen[p] === run) continue;
      if (hFree(ox + X * S, oy + Y * S, u.r, u.team)) { seen[p] = run; continue; }
      if (ex && ey && (hFree(ox + X * S, oy + cy * S, u.r, u.team) || hFree(ox + cx * S, oy + Y * S, u.r, u.team))) continue;   // (no cutting a corner)
      seen[p] = run; from[p] = o; Q[b++] = p;
    }
  }
  if (best === start || bd > d0 - 2) return null; const pts = []; for (let o = best; o !== start && o >= 0; o = from[o]) pts.push([ox + (o % N) * S, oy + ((o / N) | 0) * S]); pts.reverse();
  // (of its steps, only the turns are kept: and a turn is left out only where the straight walk past it is clear for a body of this size)
  const clear = (ax, ay, bx, by) => { const n = ceil(hypot(bx - ax, by - ay) / 2); for (let i = 1; i < n; i++) if (hFree(ax + (bx - ax) * i / n, ay + (by - ay) * i / n, u.r, u.team)) return false; return true; };
  const out = []; let ax = u.x, ay = u.y, i = 0;
  while (i < pts.length) { let j = min(pts.length - 1, i + 6); while (j > i && !clear(ax, ay, pts[j][0], pts[j][1])) j--; out.push(pts[j]); ax = pts[j][0]; ay = pts[j][1]; i = j + 1; }
  return out.length ? out : null;
}
function hWalkTo(u, x, y, pace) {
  u.pace = pace || 1; const d = hypot(x - u.x, y - u.y), ask = u.lpAsk >= HU.t; u.lpAsk = 0; if (d < 2) { u.mx = null; u.lp = null; return true; }
  if (u.lp) {   // (on the way round something: each turn of it in order)
    const L = u.lp; if (HU.t > L.t || u.stuck > 24 || hypot(L.gx - x, L.gy - y) > 40) { u.lp = null; if (u.stuck > 24) u.lpWait = HU.t + 50; }
    // (a turn is taken on the spot, not a step short of it: the way round a corner has no room to spare)
    else { const p = L.pts[L.i]; if (hypot(p[0] - u.x, p[1] - u.y) < 1 && ++L.i >= L.pts.length) u.lp = null; else { u.mx = L.pts[L.i][0]; u.my = L.pts[L.i][1]; return false; } }
  }
  if ((u.stuck > 20 && (u.blk && !u.blk.g || u.blkT) || ask) && !u.fly && HU.t > (u.lpWait | 0)) {   // (the corner of a pool can be clipped as a stone can: the map of the ground is coarse there too)
    // (on a found way it is the next turn of that way that is to be got to, not the far end of it: the two would pull against each other)
    const P = u.path && hypot(u.gx - x, u.gy - y) <= 28 ? u.path : null, p = P ? P[min(u.pi, P.length - 1)] : null, pts = hLocalPath(u, p ? p[0] : x, p ? p[1] : y); u.stuck = 0;
    if (pts) { u.lp = { pts, i: 0, t: HU.t + 60 + pts.length * 30, gx: x, gy: y }; u.mx = pts[0][0]; u.my = pts[0][1]; return false; }
    if (p && u.pi < P.length - 1) u.pi++;   // (that turn cannot be got to from here: the one after it, then)
    else u.lpWait = HU.t + 150;
  }
  if (u.fly || d < 26 || hWalkLine(u.x, u.y, x, y, u.light, u.team)) { u.mx = x; u.my = y; u.path = null; u.noWay = 0; return false; }
  if (!u.path || hypot(u.gx - x, u.gy - y) > 28 || u.stuck > 40) {
    // (asked not long ago, or the map has been asked enough this tick: the old way a moment longer, or with none, straight at it)
    if (u.pathT > HU.t && (u.path || u.noWay) || HPF.fullT === G.time && HPF.full > 1) { if (!u.path) { u.mx = x; u.my = y; return false; } }
    else {
      const P = u.path = hPath(u.x, u.y, x, y, { light: u.light, team: u.team }); u.pi = 0; u.gx = x; u.gy = y; u.stuck = 0;
      // (no way, or only part of one: the longer that goes on, the longer between askings. A search that finds nothing is the dearest kind)
      u.noWay = !P || P.partial ? min(6, (u.noWay | 0) + 1) : 0; u.pathT = HU.t + 45 + (u.id % 20) + u.noWay * 60;
      if (!P) { u.mx = x; u.my = y; return false; }
    }
  }
  const P = u.path; while (u.pi < P.length - 1 && hypot(P[u.pi][0] - u.x, P[u.pi][1] - u.y) < 9) u.pi++;
  u.mx = P[u.pi][0]; u.my = P[u.pi][1]; if (u.pi >= P.length - 1 && P.partial && hypot(u.mx - u.x, u.my - u.y) < 12) u.path = null;
  return false;
}
// ---------------- blows ----------------
function hAttack(u, ang, tgt) {
  // (a foe's heavy blow winds up longer, to be read and got out of; not a set piece, which keeps its own time: 50-combat.js)
  const K = HKIT[u.kit]; u.st = 'wind'; u.stT = max(3, round(K.wind * (u.fast || 1) * (u.team !== 0 && K.heavy && !u.onStrike ? BALANCE_CONFIG.combat.tele.heavy : 1))); u.windT = u.stT; u.aa = ang; u.ang = ang; u.atkT = tgt || null; u.lung = 0;
  if (K.snd && u.onScreen) sfx(K.snd, 60);
}
function hStrike(u) {
  const K = HKIT[u.kit], a = u.aa; u.st = 'rec'; u.stT = round(K.rec * (u.fast || 1)); u.struck = HU.t;
  if (u.setp) { u.setp = 0; u.hitMul = 0; return; }   // (a captain's great blow is its own, and lands with its mark: 51-siege.js)
  const canDamageTarget = o => onlineCanBuild() || !!o && o.team === 1 && !!(o.kind || o.beast);
  if (K.range) { const t = u.atkT; if (hAlive(t) && canDamageTarget(t)) { hShoot(u, t, K); if (u.twin && (u.shots = (u.shots | 0) + 1) % 3 === 0) hShoot(u, t, K); } else if (u.hack && u.hackT > HU.t && onlineCanBuild() && hBlockNear(u, u.hack, 14)) hHackBlock(u, u.hack, K.dmg * u.dm * BALANCE_CONFIG.raid.commit.bowHack); else if (u.aimAt && onlineCanBuild()) hShootAt(u, u.aimAt[0], u.aimAt[1], K, null); u.hitMul = 0; return; }   // (a bow at a gate with nobody to shoot: 16-squads.js)
  if (K.lunge) { u.dash = [cos(a) * K.lunge, sin(a) * K.lunge, 5]; }
  const reach = K.reach + (K.lunge ? K.lunge * 3 : 0) + (u.rch || 0), hits = []; hFx('slash', u.x + cos(a) * 6, u.y + sin(a) * 6 - 9, { a, r: reach, arc: K.arc, life: 8, team: u.team, col: hRuneSlash(u) });
  hNear(u.x, u.y, reach + 10, o => {
    if (o === u || !hAlive(o) || o.team === u.team || !canDamageTarget(o) || o.fly && !o.low && !u.fly && u.kit !== 'spear') return; const d = hDist(u, o); if (d > reach + o.r) return;   // (low: a crow come down to peck, in reach of a blade)
    if (o !== u.atkT && !hHostile(u, o, d) && !(u === HU.cmd && o.team !== 0)) return;
    let da = atan2(o.y - u.y, o.x - u.x) - a; da = atan2(sin(da), cos(da)); if (abs(da) > K.arc + (d < 8 ? .6 : 0)) return; hits.push([abs(da) + d * .02 - (o === u.atkT ? 2 : 0), o]);
  });
  hits.sort((p, q) => p[0] - q[0]); const n = K.cleave ? (u.whirl ? 5 : 3) : u.cleave || 1, me = u === HU.cmd, dm = K.dmg * u.dm * (me ? hEdgeK() : 1); let any = false;   // (the edge on the warden's blade: 96-arms.js)
  for (let i = 0; i < min(n, hits.length); i++) { hHit(u, hits[i][1], dm * (u.hitMul || 1), { kit: K }); any = true; } if (any && me) hEdgeWear(1);
  // a gate, a wall, a door: whatever stands in the way can be hacked at
  if (onlineCanBuild() && !any && u.hack && hBlockNear(u, u.hack, reach + 4)) { hHackBlock(u, u.hack, dm * (K.heavy ? 1.6 : 1)); any = true; if (me) hEdgeWear(BALANCE_CONFIG.arms.edge.wall); }
  if (onlineCanBuild() && K.burn && u.burnKey && typeof hSetFire === 'function') { const r = hLotRect(u.burnKey); if (r && u.x > r[0] - 14 && u.x < r[0] + r[2] + 14 && abs(u.y - (r[1] + r[3])) < 26) hSetFire(u.burnKey); }
  u.hitMul = 0; u.charging = 0; if (u.onStrike) u.onStrike(u, any);
}
const hBlockNear = (u, b, R) => u.x > b.x0 - R && u.x < b.x1 + R && u.y > b.y0 - R && u.y < b.y1 + R;
// (held by the wall right beside a shut gate, it is the gate that is in their way: the ground names the first thing it meets,
// and at a gate's edge that is the wall. Without this one who came up to the gate's corner stood pressed on the wall while
// the others broke the gate, the more often the wider the town: brief 5, room to breathe)
function hGateBeside(u) { const b = u.blk; if (!b || b.hurt || !HC.gates) return null; for (const k in HC.gates) { const g = HC.gates[k]; if (g && g.hurt && !g.open && (g.own | 0) !== u.team && hBlockNear(u, g, u.r + 2)) return g; } return null; }
function hHackBlock(u, b, dmg) { hFx('spark', clamp(u.x, b.x0, b.x1), clamp(u.y, b.y0, b.y1) - 8, { life: 8 }); if (u.onScreen) sfx('chop', 90); if (b.hurt) b.hurt(b, dmg, u); }
// what a blow does to the one it lands on. o.arrow: it came through the air (from the angle o.ang)
function hHit(a, v, dmg, o) {
  if (v === HU.cmd && !onlineCanFight()) return 0;
  if (a === HU.cmd && !onlineCanBuild() && !(onlineCanFight() && v.team === 1 && (v.kind || v.beast))) return 0;
  o = o || {}; const K = o.kit || HKIT.fist, from = o.arrow ? o.ang + PI : atan2((a ? a.y : v.y) - v.y, (a ? a.x : v.x + 1) - v.x);
  let rel = from - v.ang; rel = abs(atan2(sin(rel), cos(rel)));   // 0: the blow comes from where they are looking
  const rear = rel > 2.1, side = !rear && rel > 1.15, big = v.mass > 1.6; let blocked = false, word = '';
  if (v.inv > 0 || (a && a.rout) || (v.duel && hDuelShut(v, a))) return 0;   // (a raider who has run deals nothing more: 4.15. A champion who has called someone out: 78-twists.js)
  hAnswerHit(a, v, K);   // (a raider counts the warden's spells on him; a fire-raiser turns on whoever strikes it: 77-answer.js)
  // a set pike stops a charge, and the charger takes the point
  if (v.sq && o.arrow) v.sq.arrT = HU.t + 150;   // (arrows are falling on them: shields up)
  // a set pike stops a charge, and the charger takes the point (deeper from a champion, and from pikes set together)
  if (a && a.charging && !o.arrow && v.brace && HKIT[v.kit].pike && rel < .95) { hHit(v, a, HKIT[v.kit].dmg * v.dm * (v.impale ? 2.4 : 1.7) * (v.sq && v.sq.setT > HU.t ? 1.3 : 1), { kit: HKIT[v.kit] }); a.charging = 0; hFx('spark', v.x + cos(v.ang) * 10, v.y + sin(v.ang) * 10 - 8, { life: 8 }); return 0; }
  if (v.guard && rel < 1.25 && !o.pierce && !hGuardOpen(v)) { blocked = true; word = v.guardT < 9 && !(v.stam <= 1) ? 'PARRY' : ''; if (word && a && !o.arrow) { a.st = 'stun'; a.stT = 46; } }   // (out of breath, the guard parries nothing: 3.2)
  else if (v.wsh && o.arrow && rel < 1.1 && !o.pierce && v.st !== 'stun' && Math.random() < BALANCE_CONFIG.combat.shield.arrow) blocked = true;   // (the warden's shield takes an arrow from in front: 50-combat.js)
  else if (v.sh > 0 && !rear && v.st !== 'stun' && v.st !== 'wind' && !o.pierce && !hGuardOpen(v)) { let c = v.sh * (side ? .45 : 1) * (v.brace ? 1.4 : 1) * (o.arrow ? 1.35 : 1) * (K.heavy ? .55 : 1) * (v.line ? 1.15 : 1); if (Math.random() < min(.92, c)) blocked = true; if (blocked && v.riposte && a && !o.arrow && !K.heavy && a.st !== 'stun' && Math.random() < .5) { a.st = 'stun'; a.stT = 30; word = 'RIPOSTE'; } }
  if (blocked) { dmg *= max(v.guard && v.stam <= 1 ? BALANCE_CONFIG.combat.breath.weak : 0, o.arrow ? 0 : K.heavy ? .4 : K === HKIT.bite && v.guard && !word ? BALANCE_CONFIG.beasts.guard : .12); hFx('spark', v.x + cos(from) * 5, v.y + sin(from) * 5 - 10, { life: 7 }); if (v.onScreen) sfx(o.arrow ? 'thud' : 'clang', 70); if (word && v.onScreen) hPopAt(v.x, v.y - 26, word, '#8ff5e6'); if (v.guard) hGuardCost(v, K); if (o.arrow && K.spell && a === HU.cmd) hSpellBlocked(v); }   // (a bolt of the warden's taken on a shield: BLOCKED, and enough of them break the guard. 75-spells.js)   // (a weak guard, out of breath; what a blow on the guard costs: 72-breath.js)
  else {
    if (v.dodge && v.st !== 'stun' && v.st !== 'wind' && Math.random() < v.dodge) { if (v.onScreen) hPopAt(v.x, v.y - 26, 'DODGE', '#8fd0d8'); return 0; }   // (a scout who is not there when it lands)
    if (o.arrow && v.sq && v.sq.wallT > HU.t) dmg *= .35;   // (behind a shield wall)
    if (rear) dmg *= K.stab ? (a && a.cutter ? 3.2 : 2.4) : 1.6; else if (side) dmg *= 1.25;
    if (a && a.charging) { dmg *= 1.5; a.charging = 0; if (!big) { v.st = 'stun'; v.stT = 22; } }
    if (o.arrow && !K.spell && hKindAt(v.x, v.y) === HK.wood && Math.random() < .35) { hFx('spark', v.x, v.y - 12, { life: 5 }); return 0; }
    dmg *= 1 - v.arm; if (a && a.sunder && v.arm > 0) v.arm = max(0, v.arm - .04);   // (an axe that knows how: each blow strips some of it)
    if (a && a.team === 0 && v.team !== 0 && !o.arrow && v.ws && v.ws.chill > HU.t && (K.heavy || a.hitMul > 1.5)) dmg = hShatter(a, v, dmg);   // (chilled, and a heavy blow: it breaks. 50-combat.js)
  }
  dmg *= hTreeHitK(a, v);   // (a shield wall; mantlets under a stronghold's bows: 46-trees.js)
  dmg = max(0, hWitchDmg(a, v, dmg, o, blocked)); v.hp -= dmg; v.flash = 5; v.hurtBy = a; v.hurtT = HU.t; if (a && a.team !== v.team) v.calm = 0;   // (hWitchDmg: hexes, chants, wards, runes, what it is weak to: 28-witch.js)
  hSightHit(a, v);   // (who struck last; a fight of yours, out of view; a blow on the warden from the edge of the screen: 74-sight.js)
  if (!blocked) {
    const kb = (K.kb || 1) / v.mass; v.kx += -cos(from) * kb; v.ky += -sin(from) * kb;
    if (K.heavy && !big && v.st !== 'down') { v.st = 'stun'; v.stT = 16; } else if (K.stone && v.st === 'wind' && !big && v.hp > 0) { v.st = 'stun'; v.stT = BALANCE_CONFIG.combat.stone.flinch; } else if (v.st === 'wind' && dmg > v.maxhp * .16 && !big && !(v.dart > HU.t && BALANCE_CONFIG.beasts.commit)) { v.st = 'stun'; v.stT = 9; }   // (a beast on its dart bites through a light blow: 3.1. A stone in the face puts a drawn bow off its shot: 3.2)
    v.mor -= dmg / v.maxhp * 42 + (rear ? 7 : side ? 3 : 0);
    hFx('hit', v.x, v.y - 10, { life: 9, a: from + PI, col: v.blood || '#c9423a' }); if (v.onScreen) sfx(dmg > 14 ? 'hit2' : 'hit', 45);
    const hard = a === HU.cmd && (a.hitMul > 1.5 || rear || v.hp <= 0);   // (a finishing blow, one from behind, or the last: big, and a moment's stop)
    if (a === HU.cmd || v === HU.cmd) hDmgPop(v, max(1, round(dmg)), v === HU.cmd ? '#ff9a8a' : rear ? '#ffd35a' : '#fff1a8', { big: hard, rear });   // (spread about them, the same number counted, the warden's own to its side: 74-sight.js)
    if (a === HU.cmd && G.shake < 2) G.shake = min(3, G.shake + (K.heavy ? 2 : .8));
    if (hard && !(typeof calmOn === 'function' && calmOn())) G.hitstop = max(G.hitstop | 0, v.hp <= 0 ? 4 : 3);
  }
  if (v.sq) v.sq.hurtT = HU.t; if (v.onHurt) v.onHurt(v, a, dmg, blocked); if (a && a.onHit && !blocked) a.onHit(a, v, dmg);
  if (v.hp <= 0) hFell(v, a);
  return dmg;
}
function hFell(u, by) {
  u.hp = 0; u.tgt = null; u.mx = null; u.st = 'idle'; if (u.onScreen) hFx('puff', u.x, u.y - 3, { life: 24, r: 9 });
  // those who stood near feel it; those who did it take heart
  hNear(u.x, u.y, 90, o => { if (!hAlive(o) || o === u || hDist(o, u) > 90) return; if (o.team === u.team) o.mor -= u.cap ? 22 : 8; else if (!o.calm) o.mor = min(100, o.mor + 4); });
  if (by && by.onKill) by.onKill(by, u);
  if (u.onFall && u.onFall(u, by)) return;   // (some do not die of it: the warden goes down, a beast of yours drags itself home. A soldier does: 6-army.js)
  u.dead = true; u.deadT = 0; if (u.onScreen) sfx(u.dieSnd || 'die', 80); if (u.onDie) u.onDie(u, by); if (by && by.team === 0) HU.kills++; hCraftFell(u, by);   /* (U.2: a foe felled by your own hand: 98-craft.js) */
}
// ---------------- arrows, and whatever else is thrown ----------------
function hShoot(u, t, K) {
  const d = hDist(u, t), tt = d / K.shot, lead = min(1, tt / 30), tx = t.x + (t.x - t.px) * tt * lead, ty = t.y + (t.y - t.py) * tt * lead, err = d * (.105 - .05 * u.skill);
  hShootAt(u, tx + (Math.random() + Math.random() - 1) * err, ty + (Math.random() + Math.random() - 1) * err, K, t);
}
function hShootAt(u, tx, ty, K, t) {
  const d = hypot(tx - u.x, ty - u.y) || 1, n = max(4, round(d / K.shot)); if (u.onScreen) sfx(K.snd || 'bolt', 50);
  const p = { x: u.x, y: u.y, sx: u.x, sy: u.y, tx, ty, t: 0, n, team: u.team, dmg: K.dmg * u.dm * (u.hitMul || 1), from: u, tgt: t, k: K.proj || 'arrow', ang: atan2(ty - u.y, tx - u.x), K };
  // shot from outside at someone behind the town's wall: as often as not the wall takes it
  if (u.team !== 0 && p.k === 'arrow' && typeof hWallCross === 'function') { const w = hWallCross(u.x, u.y, tx, ty); if (w && Math.random() < .55) { p.tx = w[0]; p.ty = w[1]; p.n = max(4, round(hypot(w[0] - u.x, w[1] - u.y) / K.shot)); p.dud = 1; } }
  // (and across a stronghold's wall, either way, unless it is shot from up on it: more often than not the wall takes it)
  if (!p.dud && !u.tower && p.k === 'arrow' && HC.castles) { const w = hCastleCross(u.x, u.y, tx, ty); if (w && Math.random() < .6) { p.tx = w[0]; p.ty = w[1]; p.n = max(4, round(hypot(w[0] - u.x, w[1] - u.y) / K.shot)); p.dud = 1; } }
  HU.projs.push(p);
}
function hProjTick() {
  const P = HU.projs;
  for (let i = P.length - 1; i >= 0; i--) {
    const p = P[i]; p.t++; const k = p.t / p.n; p.x = lerp(p.sx, p.tx, k); p.y = lerp(p.sy, p.ty, k);
    if (p.K && p.K.spell) { if (hWitchFly(p, p.t >= p.n)) P.splice(i, 1); continue; }   // (a spell flies straight, and strikes the first it meets: 28-witch.js)
    if (p.t < p.n) continue; P.splice(i, 1);
    if (p.k === 'pot') { hFireBurst(p.tx, p.ty, p.from); continue; }
    if (p.dud) { hFx(p.k === 'stone' ? 'dust' : 'stuck', p.tx, p.ty - 8, { life: p.k === 'stone' ? 12 : 240, a: p.ang }); continue; }
    // it comes down: on the one it was meant for if they are still about there, or on whoever of theirs is
    let hit = null, bd = 7.5; hNear(p.tx, p.ty, 12, o => { if (!hAlive(o) || o.team === p.team || o.calm && o !== p.tgt) return; const d = hypot(o.x - p.tx, o.y - p.ty) - (o === p.tgt ? 2.5 : 0) - (o.r - 4); if (d < bd) { bd = d; hit = o; } });
    if (hit) hHit(p.from && !p.from.gone ? p.from : null, hit, p.dmg, { arrow: 1, ang: p.ang, kit: p.K }); else if (p.k === 'stone') hFx('dust', p.tx, p.ty, { life: 12 }); else hFx('stuck', p.tx, p.ty, { life: 240, a: p.ang });
  }
}
// a fire pot bursts: everyone near is burned, and the ground burns a while
function hFireBurst(x, y, from) {
  const w = hTreePot(from, 'runes', 'wide'), R = 34 * w, dmg = 26 * hTreePot(from, 'hexes', 'hard'), burn = round(120 * hTreePot(from, 'runes', 'long'));   // (what the council has learned of them: 46-trees.js)
  if (w > 1) hFx('ring', x, y, { life: 18, r: R, col: '#ff8a3d' });
  hFx('burst', x, y, { life: 26 }); sfx('boom', 80); G.shake = max(G.shake, 3); hSiegeFire(x, y);   // (on a stronghold's barracks: they burn. 51-siege.js)
  hNear(x, y, R + 6, o => { if (!hAlive(o) || o.team === (from ? from.team : -1)) return; const d = hypot(o.x - x, o.y - y); if (d < R) { hHit(null, o, dmg * (1 - d / (60 * w)), { kit: { kb: 2.5, heavy: 1 }, arrow: 1, ang: atan2(o.y - y, o.x - x) }); o.mor -= 12; hStatus(o, 'burn', burn, from, { bd: 3 }); } });   // (and they burn: a cursed foe, or one in pitch, goes up)
}
// ---------------- nerve ----------------
function hMorale(u) {
  const mine = hCount(u.x, u.y, 84, u.team, false), theirs = u.calm ? 0 : hCount(u.x, u.y, 84, u.team, true); let d = (u.nerve - u.mor) * .04;   // (a beast at rest is in no fight: nobody standing by costs it its heart)
  if (theirs) { d += theirs > mine * 2 ? -3.2 : theirs > mine * 1.4 ? -1.2 : mine > theirs * 1.5 ? 1.6 : .3; if (u.hp < u.maxhp * .35) d -= 1.4; }
  else d += 2.5;
  const c = HU.cmd; if (u.team === 0 && c && hAlive(c) && hDist(u, c) < 120) d += 1.8;
  if (u.sq && u.sq.cap && hAlive(u.sq.cap) && u.sq.cap !== u) d += 1; if (u.sq && u.sq.rally > HU.t) d += 4; if (u.line) d += .5;   // (a friend's shoulder against yours)
  u.mor = clamp(u.mor + d, 0, 100);
  // they break: a better drilled squad breaks later; and a disciplined one first steps back behind its own line, and runs only if it gets worse there
  const Q = u.sq, dl = Q ? Q.dl || 2 : 2, low = dl >= 4 ? 7 : dl >= 3 ? 11 : 16;
  if (u.mor < low && theirs && !u.flee && u.st !== 'down') {
    if (dl >= 3 && u.man && !u.rest && !u.cap && Q.n > 1 && Q.ord !== 'charge') { u.rest = 1; Q.key = ''; u.tgt = null; u.mor = low + 8; if (u.onRest) u.onRest(u, 1); return; }
    u.flee = 200 + ((Math.random() * 160) | 0); u.tgt = null; if (u.st === 'wind') u.st = 'idle'; if (u.onRout) u.onRout(u);
  }
}
// a pack that has broken, or has let you go, runs from the nearest warden however far off they are: straight away, and
// where there is nowhere to stand that way (a brook, a cliff) by the way out of there, which it keeps to
function hFleeOff(u) {
  let c = HU.cmd, bd = c ? hDist(u, c) : 1e9; if (hCoHost()) for (const P of hCoPeers()) { const d = hDist(u, P.cu); if (d < bd) { bd = d; c = P.cu; } }
  if (!c) return null; const W = u.fleeW; if (W && HU.t < W[2] && hypot(W[0] - u.x, W[1] - u.y) > 12 && hypot(W[3] - c.x, W[4] - c.y) < 90) return W;   // (still on it, and you about where you were when it was found)
  const a = atan2(u.y - c.y, u.x - c.x), off = [u.x + cos(a) * 90, u.y + sin(a) * 90, HU.t + 60, c.x, c.y], open = r => !hFree(u.x + cos(a) * r, u.y + sin(a) * r, 6, u.team);
  u.fleeW = open(45) && open(90) ? null : hFleeWay(u, c) || off; return u.fleeW || off;
}
// the way out of a place for one who runs from c: to the nearest ground well off from c that can be got to without going
// close by c, or past c if there is no other. As [x, y, the tick it holds to, where c was], with its turns in u.path for
// hWalkTo to follow; or null
function hFleeWay(u, c) {
  const C = HC, tw = C.tw, s = hTileOf(u.x, u.y), far = max(420, hDist(u, c) + 160), px = o => C.x0 + (o % tw) * 16 + 8, py = o => C.y0 + ((o / tw) | 0) * 16 + 8;
  for (const r of [64, 0]) {
    const seen = new Set([s]), Q = [s];
    for (let i = 0; i < Q.length && i < 4000; i++) {
      const o = Q[i], x = px(o), y = py(o), d = hypot(x - c.x, y - c.y);
      if (d > far && !hFree(x, y, 6, u.team)) {
        const P = hPath(u.x, u.y, x, y, { light: u.light, team: u.team, out: r ? { cx: c.x, cy: c.y, rx: r, ry: r, n: 2 } : null }); if (!P || P.partial) break;
        u.path = P; u.pi = 0; u.gx = x; u.gy = y; u.stuck = 0; u.lp = null; return [x, y, HU.t + 600, c.x, c.y];
      }
      for (let k = 0; k < 4; k++) {
        const X = o % tw + HPF_DX[k], Y = ((o / tw) | 0) + HPF_DY[k], n = Y * tw + X; if (X < 0 || Y < 0 || X >= tw || Y >= C.th || seen.has(n)) continue;
        const q = hTileCost(n, u.light, u.team), e = hypot(px(n) - c.x, py(n) - c.y); if (!q || q > 20 || (e < r && e < d)) continue; seen.add(n); Q.push(n);   // (a shut gate is no way out)
      }
    }
  }
  return null;
}
// running: away from whoever is nearest, toward where their own are (the squad's home), until the nerve comes back
function hFleeStep(u) {
  u.flee--; u.pace = 1.12; const S = u.sq, now = (HU.t + u.id) % 10 === 0 || !u.fleeTo, off = now && S && S.wb && (S.broke || S.wb.st === 'gone') ? hFleeOff(u) : null, f = now && !off ? hFoeNear(u, 130) : null;
  if (off) { u.fleeTo = off; u.fleeFoe = false; }
  else if (now) { const hx = S && S.home ? S.home[0] : u.x, hy = S && S.home ? S.home[1] : u.y; let ax = hx - u.x, ay = hy - u.y; const hd = hypot(ax, ay) || 1; ax /= hd; ay /= hd; if (f) { const d = hDist(u, f) || 1; ax += (u.x - f.x) / d * 1.4; ay += (u.y - f.y) / d * 1.4; } const n = hypot(ax, ay) || 1; u.fleeTo = [u.x + ax / n * 90, u.y + ay / n * 90]; u.fleeFoe = !!f; }
  hWalkTo(u, u.fleeTo[0], u.fleeTo[1], 1.12);
  if (u.flee <= 0) { if (u.fleeFoe && hFoeNear(u, 110)) u.flee = 90; else { u.mor = max(u.mor, 46); u.fleeTo = null; if (u.onRally) u.onRally(u); } }
}
// ---------------- what brains are built from ----------------
// Close with one enemy and strike; or, with a bow, stand off and shoot. hold: do not leave the spot for it.
function hFight(u, t, hold) {
  const K = HKIT[u.kit], d = hDist(u, t), ang = atan2(t.y - u.y, t.x - u.x); u.tgt = t;
  if (K.range) {
    const R = K.range * (u.rng || 1);
    if (!hold && d < K.min + 10 && !t.calm) { u.mx = u.x - cos(ang) * 30; u.my = u.y - sin(ang) * 30; u.pace = 1; }   // give ground to a blade
    else if (d > R) { if (!hold) hWalkTo(u, t.x, t.y, 1); }
    else if (u.st === 'idle' && u.cd <= 0) hAttack(u, ang, t);
    return;
  }
  const reach = K.reach + t.r + (u.rch || 0) - 1;
  // (someone winding up something heavy at them: the quick step out of its reach)
  if (t.st === 'wind' && t.atkT === u && HKIT[t.kit].heavy && u.st === 'idle' && t.stT > 5 && !hold && hh(u.id, t.struck | 0, HU.t >> 6) < u.skill) { u.mx = u.x - cos(ang) * 16; u.my = u.y - sin(ang) * 16; u.pace = 1.15; return; }
  if (d > reach) { if (!hold) { if (d < 40) { u.mx = t.x - cos(ang) * (reach - 3); u.my = t.y - sin(ang) * (reach - 3); } else hWalkTo(u, t.x, t.y, 1); } }
  else if (d < reach * .5 && !hold && K.reach > 20) { u.mx = u.x - cos(ang) * 8; u.my = u.y - sin(ang) * 8; }   // (a long weapon wants room)
  if (d <= reach + 1.5 && u.st === 'idle' && u.cd <= 0) hAttack(u, ang, t);
}
// ---------------- small things seen for a moment: the sweep of a blow, sparks, words ----------------
function hFx(k, x, y, o) { if (HU.fx.length < BALANCE_CONFIG.perf.fx && !SETTINGS.fpsMode) HU.fx.push(Object.assign({ k, x, y, t: 0, life: 10 }, o)); }
function hPopAt(x, y, text, col, o) { if (TOWN.pops.length < 28 && !hPopSmall(text)) TOWN.pops.push(hFeelStack(Object.assign({ x, y, text: hNumTidy(text), col, t: 0, vx: frand(-.12, .12) }, o))); }
function hFxDraw(c, al) {
  for (const f of HU.fx) {
    const k = f.t / f.life, K = HFXK[f.k]; if (K !== undefined) { if (K) K(c, f, k, f.t + al); continue; }   // (the newer kinds: 27-feel.js)
    if (f.k === 'slash') { if (f.t > 7) continue; c.globalAlpha = (1 - k) * .85; c.fillStyle = f.col || (f.team === 0 ? '#fff6d8' : '#ffd0c4'); const n = max(4, round(f.arc * f.r * .55)); for (let i = 0; i <= n; i++) { const a = f.a - f.arc + (f.arc * 2) * (i / n) * min(1, (f.t + 2) / 4), r = f.r - 1; c.fillRect(round(f.x + cos(a) * r), round(f.y + sin(a) * r * .8), 2, 2); if (i % 2 === 0) c.fillRect(round(f.x + cos(a) * (r - 3)), round(f.y + sin(a) * (r - 3) * .8), 1, 1); } c.globalAlpha = 1; }
    else if (f.k === 'hit') { c.fillStyle = f.col; for (let i = 0; i < 5; i++) { const a = f.a + (hh(i, f.t0 || (f.t0 = (Math.random() * 999) | 0), 1) - .5) * 1.8, r = 2 + k * (7 + i * 2); c.fillRect(round(f.x + cos(a) * r), round(f.y + sin(a) * r + k * k * 8), 1 + (i & 1), 1 + (i & 1)); } }
    else if (f.k === 'spark') { c.fillStyle = k < .5 ? '#fff6d8' : '#ffd35a'; for (let i = 0; i < 4; i++) { const a = i * 1.57 + .6, r = 1 + k * 6; c.fillRect(round(f.x + cos(a) * r), round(f.y + sin(a) * r), 1, 1); } if (f.t < 3) c.fillRect(round(f.x) - 1, round(f.y) - 1, 3, 3); }
    else if (f.k === 'stuck') { c.globalAlpha = min(1, (1 - k) * 4); c.fillStyle = '#8a6644'; c.fillRect(round(f.x), round(f.y) - 5, 1, 5); c.fillStyle = '#e8e3d2'; c.fillRect(round(f.x) - 1, round(f.y) - 6, 3, 1); c.globalAlpha = 1; }
    else if (f.k === 'burst') { c.globalAlpha = 1 - k; for (let i = 0; i < 14; i++) { const a = i * .449, r = 4 + k * 30 * (.6 + hh(i, 3, 7) * .6); c.fillStyle = i % 3 ? '#ff8a3d' : '#ffd35a'; c.fillRect(round(f.x + cos(a) * r), round(f.y + sin(a) * r * .7 - k * 6), 3, 3); } c.globalAlpha = 1; }
    else if (f.k === 'ring') { c.globalAlpha = (1 - k) * .8; c.strokeStyle = f.col || '#fff1a8'; c.lineWidth = 1; c.beginPath(); c.ellipse(f.x, f.y, (f.r || 20) * (.3 + k * .7), (f.r || 20) * (.3 + k * .7) * .6, 0, 0, 6.283); c.stroke(); c.globalAlpha = 1; }
    else if (f.k === 'dust') { c.globalAlpha = (1 - k) * .5; c.fillStyle = '#c9b998'; c.fillRect(round(f.x + (hh(f.life, 2, 3) - .5) * 6), round(f.y - k * 5), 2, 2); c.globalAlpha = 1; }
  }
  // what is in the air: an arrow rises and comes down
  for (const p of HU.projs) {
    const k = (p.t + al) / p.n, x = lerp(p.sx, p.tx, k), y = lerp(p.sy, p.ty, k), d = hypot(p.tx - p.sx, p.ty - p.sy), z = sin(min(1, k) * PI) * min(34, d * .16) + 10 * (1 - k);
    if (p.K && p.K.spell) { hWitchProjDraw(c, p, x, y, k); continue; }
    if (p.k === 'pot') { c.fillStyle = '#3d2a1e'; c.fillRect(round(x) - 2, round(y - z) - 2, 4, 4); c.fillStyle = '#ff8a3d'; c.fillRect(round(x) - 1, round(y - z) - 4, 2, 2); continue; }
    if (p.k === 'stone') { c.fillStyle = 'rgba(10,7,20,.25)'; c.fillRect(round(x) - 1, round(y), 2, 1); c.fillStyle = '#6f6a62'; c.fillRect(round(x) - 1, round(y - z) - 1, 2, 2); c.fillStyle = '#b9b2a4'; c.fillRect(round(x) - 1, round(y - z) - 1, 1, 1); continue; }   // (a stone: 72-breath.js)
    const a = atan2((p.ty - p.sy) - cos(min(1, k) * PI) * min(34, d * .16) * 2.4, p.tx - p.sx); c.fillStyle = 'rgba(10,7,20,.25)'; c.fillRect(round(x) - 1, round(y), 3, 1);
    c.fillStyle = '#e8e3d2'; for (let i = 0; i < 6; i++) c.fillRect(round(x - cos(a) * i), round(y - z - sin(a) * i), 1, 1); c.fillStyle = '#8b8fa5'; c.fillRect(round(x + cos(a)), round(y - z + sin(a)), 1, 1);
  }
}
