// ============================================================
//  THE HEARTH: squads. Nobody in the country fights alone.
//  Every armed body (yours, a warband, a wolf pack, the dark's things) is a squad: an anchor on the ground (ax, ay),
//  a facing (dir), a formation, and an order. The formation gives each of its people a place to stand by what they
//  carry: shields in front, pikes a step behind reaching past them, beasts on the wings, bows well back.
//    orders   follow  with the warden: behind them on the march, in front of them when something shows
//             hold    on the anchor (walking there first, if a goal is set): nobody leaves the line to chase
//             charge  at them: everyone picks their own, and goes
//             flank   round the side of whatever is in front, in column, then into its rear
//             back    out of it, bows first, to the goal; then hold there
//    forms    line  wedge  ring  loose  column
//  From their place each one picks whom to fight (hPick), by what they are good against, and fights (hSqBrain):
//  the badly hurt step behind the line and mend; pikes set themselves against whatever runs at them; shields go up
//  under arrows; bows shoot the ones without shields first and give ground to a blade.
//  How much of that a squad does is its drill, q.dl (1 to 4; 2 for anyone not told otherwise):
//    I    a rabble: each runs at whoever is nearest, leaves the line to chase them, fights on hurt; bows stand and shoot
//    II   drilled: they choose (the badly hurt, archers, the unshielded), spread their blows, hold the line, pikes set
//         against a charge, shields up under arrows
//    III  disciplined: a line stands shoulder to shoulder (u.line: it blocks better, and holds its nerve), bows keep their
//         distance and shoot as they go, the badly hurt step back to mend, and the shaken step back instead of running
//    IV   war-wise: the squad works as one (hSquadArts): a shield wall under arrows, volleys at one mark, pikes set
//         together against a charge, two to stand before anyone who steps back hurt, and the enemy's captain marked
//  Your squads learn it at the barracks; a warden's band has as much of it as the warden is strong (7-raids.js). And
//  whoever leads one of yours (96-leaders.js) sees that the badly hurt step back, whatever its drill.
//  A squad that thinks for itself has a brain. hWarband is the one that men use: march, form up, stand off and
//  shoot while it pays, walk in, charge the last stretch, send the quick ones round the side, and leave when it costs.
// ============================================================
const HQ = { list: [], t: 0 };
const HFORM = ['line', 'wedge', 'ring', 'loose', 'column'];
const hTurn = (a, b, k) => { const d = atan2(sin(b - a), cos(b - a)); return a + d * k; };
function hSquad(o) {
  const q = Object.assign({ id: ++HU.id, team: 0, units: [], ord: 'hold', form: 'line', ax: 0, ay: 0, dir: 0, goal: null, gdir: null, path: null, pi: 0, way: null, tgt: null, brain: null, home: null, cap: null, rally: 0, hurtT: -9999, arrT: -9999, wallT: 0, setT: 0, dl: 2, n: 0, n0: 0, cx: 0, cy: 0, mor: 60, slow: 1, off: 0, foe: null, fd: 1e9, fn: 0, fx: 0, fy: 0, fbows: 0, t: (Math.random() * 30) | 0, col: '', gone: false, keep: 0, key: '', plan: [], pace: .92, see: 300, idleT: 0 }, o);
  HQ.list.push(q); return q;
}
const hRankFor = u => HKIT[u.kit].range ? 3 : HKIT[u.kit].pike ? 1 : u.look && !u.look.man ? 2 : 0;
function hJoin(q, u) { if (u.sq && u.sq !== q) { const i = u.sq.units.indexOf(u); if (i >= 0) u.sq.units.splice(i, 1); u.sq.key = ''; } u.sq = q; if (!q.units.includes(u)) q.units.push(u); q.n0 = max(q.n0, q.units.length); q.key = ''; if (!u.brain) u.brain = hSqBrain; if (u.rank === undefined) u.rank = hRankFor(u); u.sx = u.x; u.sy = u.y; return u; }
function hSquadsTick() {
  HQ.t++; let gone = false;
  if (HQ.t % 9 === 0) { for (const u of HU.list) u.tn = 0; for (const u of HU.list) if (u.tgt && !u.dead) u.tgt.tn = (u.tgt.tn | 0) + 1; }
  for (const q of HQ.list) { if (q.gone) { gone = true; continue; } hSquadTick(q); }
  if (gone) HQ.list = HQ.list.filter(q => !q.gone);
}
function hSquadTick(q) {
  let n = 0, sx = 0, sy = 0, mor = 0, slow = 9, off = 0, m = 0;
  for (let i = q.units.length - 1; i >= 0; i--) { const u = q.units[i]; if (u.gone || u.dead || u.sq !== q) { q.units.splice(i, 1); q.key = ''; continue; } n++; sx += u.x; sy += u.y; mor += u.mor; if (u.spd < slow) slow = u.spd; if (!u.flee && !u.rest) { off += hypot(u.x - u.sx, u.y - u.sy); m++; } }
  q.n = n; if (!n) { if (!q.units.length && !q.keep) q.gone = true; q.fn = 0; q.foe = null; return; }
  q.cx = sx / n; q.cy = sy / n; q.mor = mor / n; q.slow = slow; q.off = m ? off / m : 0;
  if ((HQ.t + q.t) % 15 === 0) { hSquadLook(q); if (q.brain) q.brain(q); if (q.dl >= 4) hSquadArts(q); }
  hSquadMove(q); hSlots(q); hWaitSlots(q);
  // (war-wise: whoever was sent to stand before a friend stepping back hurt stands between them and the foe, whatever the
  // formation says, until they are fit again)
  if (q.dl >= 4) for (const u of q.units) { const f = u.cover; if (!f) continue; if (!hAlive(f) || !f.rest || f.sq !== q || u.rest || !q.fn) { u.cover = null; continue; } const a = atan2(q.fy - f.y, q.fx - f.x), s = u.id & 1 ? 7 : -7; u.sx = f.x + cos(a) * 13 - sin(a) * s; u.sy = f.y + sin(a) * 13 + cos(a) * s; u.sa = a; }
}
// what is in front of them: how many, where the middle of them is, and the nearest
function hSquadLook(q) {
  let fn = 0, k = 0, fx = 0, fy = 0, near = null, nd = 1e9, bows = 0; const me = q.units[0], R = q.see;
  // (q.field: a squad that has one minds only whoever is in it, as a garrison minds its own walls: 41-castles.js)
  hNear(q.cx, q.cy, R, o => { if (!hAlive(o) || o.team === q.team || o.calm || q.field && !q.field(o) || q.raid && !hAnswerSees(q, o)) return; const d = hypot(o.x - q.cx, o.y - q.cy); if (d > R || !hHostile(me, o, d)) return; if (o.flee > 0 && d > 60) return; fn += o.mass > 1.4 ? 2 : 1; k++; fx += o.x; fy += o.y; if (HKIT[o.kit].range) bows++; if (d < nd) { nd = d; near = o; } });
  q.fn = fn; q.foe = near; q.fd = nd; q.fbows = bows; if (k) { q.fx = fx / k; q.fy = fy / k; q.idleT = 0; } else q.idleT += 15;
  if (q.tgt && !hAlive(q.tgt)) q.tgt = null;
}
// the anchor: where the squad is, as a body
function hSquadMove(q) {
  const c = hSqFollows(q);   // (whoever it was told to follow: 99-members.js)
  if (q.ord === 'follow' && c) {
    const f = q.foe && q.fd < 200 && hDist(q.foe, c) < 230 ? q.foe : null, back = q.back || 28, fore = q.fore || 24; let tx, ty;
    if (f) { const a = atan2(f.y - c.y, f.x - c.x); q.dir = hTurn(q.dir, a, .12); tx = c.x + cos(q.dir) * fore; ty = c.y + sin(q.dir) * fore; }
    else { if (c.moving > .3) q.dir = hTurn(q.dir, atan2(c.y - c.py, c.x - c.px), .07); tx = c.x - cos(q.dir) * back; ty = c.y - sin(q.dir) * back; }
    const side = q.side || 0; tx += -sin(q.dir) * side; ty += cos(q.dir) * side;
    if (hFree(tx, ty, 3, q.team) || !hOpenLine(c.x, c.y, tx, ty, q.team)) { tx = c.x; ty = c.y; }   // (never on the far side of a wall from you)
    const d = hypot(tx - q.ax, ty - q.ay); if (d > 400) { q.ax = tx; q.ay = ty; } else if (d > 1) { const sp = min(d, max(c.spd * 1.25, d * .1)); q.ax += (tx - q.ax) / d * sp; q.ay += (ty - q.ay) / d * sp; }
    return;
  }
  if (q.ord === 'charge') {   // at them: the anchor goes with whoever is furthest forward
    const t = hAlive(q.tgt) ? q.tgt : q.foe; if (t) { q.dir = hTurn(q.dir, atan2(t.y - q.cy, t.x - q.cx), .2); q.ax = q.cx + cos(q.dir) * 14; q.ay = q.cy + sin(q.dir) * 14; q.goal = null; return; }
    if (!q.goal) { q.ax = q.cx; q.ay = q.cy; return; }
  }
  if (!q.goal) return;
  // (no way found at all: straight there if nothing stands between, and otherwise they stay where they are; but staying
  // counts as only part of the way, so that a band in a bay with no step from it nearer the goal takes the long look below)
  if (!q.path || !q.path.length) { const got = hPath(q.ax, q.ay, q.goal[0], q.goal[1], { team: q.team, light: q.light }); q.path = got && got.length ? got : hOpenLine(q.ax, q.ay, q.goal[0], q.goal[1], q.team) ? [[q.goal[0], q.goal[1]]] : Object.assign([[q.ax, q.ay]], { partial: true }); q.pi = 0; }
  if (q.off > 60) q.held = (q.held | 0) + 1; else if (q.off < 30) q.held = 0;   // (a band waits for whoever is held up behind a gate; but not for ever)
  const P = q.path, p = P[min(q.pi, P.length - 1)], d = hypot(p[0] - q.ax, p[1] - q.ay), sp = q.slow * q.pace * hTreeSqPaceK(q) * (q.ord === 'back' || q.ord === 'charge' ? 1.2 : 1) * (q.off > 60 ? (q.held > 420 ? .5 : 0) : q.off > 36 ? .3 : q.off > 20 ? .65 : 1) / hSlowAt(q.ax, q.ay, q.light);
  if (d <= sp + .5) {
    q.ax = p[0]; q.ay = p[1];
    if (++q.pi >= P.length) {
      // (only part of the way was found: on from here, for as long as each leg brings them nearer; and where one does not, as
      // where the short way is shut by water or rock and the way round leads off from the goal first, one long look for the
      // whole of the way before they give it up)
      if (P.partial) {
        if (q.legG !== q.goal) { q.legG = q.goal; q.legD = 1e9; q.legLong = 0; } const left = hypot(q.goal[0] - q.ax, q.goal[1] - q.ay), no = q.lookNo;
        if (left > 40 && left < q.legD - 24) { q.legD = left; q.path = null; return; }
        // (the long look is dear: one at a time across the land, any other band that wants one waiting its turn where it
        // stands; and a band whose long look found no way does not take it again from about there for a goal about there)
        // (and the long look itself may find nothing where a way is there: the legs can end deep in a bay, from which the
        // way leads back out and round, past more of the land than the long look takes in. Such a band stood half way
        // for good. So where the long look finds nothing, a last one, some ticks later like any other: the whole of the
        // land, twice over, for a tile is come to more than once. Only then is the way given up)
        if (left > 40 && (q.legLong | 0) < 2 && !(no && hypot(no[0] - q.goal[0], no[1] - q.goal[1]) < 96 && hypot(no[2] - q.ax, no[3] - q.ay) < 64)) {
          const since = HU.t - HPF.longT; if (since >= 0 && since < 20) { q.path = Object.assign([[q.ax, q.ay]], { partial: true }); q.pi = 0; return; }
          const last = q.legLong === 1; q.legLong = last ? 2 : 1; HPF.longT = HU.t; const W = hPath(q.ax, q.ay, q.goal[0], q.goal[1], { team: q.team, light: q.light, most: last ? HC.tw * HC.th * 2 : 90000 });
          if (W && W.length && !W.partial) { q.path = W; q.pi = 0; return; }
          if (!last) { q.path = Object.assign([[q.ax, q.ay]], { partial: true }); q.pi = 0; return; }
          q.lookNo = [q.goal[0], q.goal[1], q.ax, q.ay];
        }
      }
      q.path = null; if (q.way && q.way.length) { q.goal = q.way.shift(); return; }
      q.goal = null; q.way = null; if (q.gdir !== null) { q.dir = q.gdir; q.gdir = null; }
      if (q.ord === 'flank') { q.ord = 'charge'; q.form = 'wedge'; q.key = ''; } else if (q.ord === 'back' || q.ord === 'move') q.ord = 'hold';
      if (q.onArrive) q.onArrive(q);
    }
  } else { q.ax += (p[0] - q.ax) / d * sp; q.ay += (p[1] - q.ay) / d * sp; q.dir = hTurn(q.dir, atan2(p[1] - q.ay, p[0] - q.ax), q.ord === 'back' ? 0 : .1); }
}
// send a squad somewhere: it walks there (in the formation it has) and holds, facing dir (or the way it came)
function hSquadGo(q, x, y, dir, ord) { q.ord = ord || 'move'; q.goal = [x, y]; q.gdir = dir === undefined ? null : dir; q.path = null; q.way = null; q.tgt = null; if (hypot(x - q.ax, y - q.ay) > 700) { q.ax = q.cx; q.ay = q.cy; } }
// round the side of whatever is in front of them, and into its rear
function hFlank(q, side) {
  if (!q.fn && !hAlive(q.tgt)) return false; const fx = q.fn ? q.fx : q.tgt.x, fy = q.fn ? q.fy : q.tgt.y, a = atan2(fy - q.cy, fx - q.cx), px = -sin(a) * side, py = cos(a) * side;
  q.ord = 'flank'; q.form = 'column'; q.key = ''; q.ax = q.cx; q.ay = q.cy; q.way = [[fx + cos(a) * 64 + px * 34, fy + sin(a) * 64 + py * 34]]; q.goal = [fx + px * 118 - cos(a) * 14, fy + py * 118 - sin(a) * 14]; q.gdir = null; q.path = null; return true;
}
// ---------------- formations ----------------
// each one's place, measured from the anchor: [unit, forward, sideways, how far their facing is turned from the squad's]
// (a pack or a herd at rest stands about its place, some looking one way and some the other: seen from the side a beast is
// some 26 px long, and each is to be seen whole. No two are nearer than 24 px one way or 10 the other)
const hAtLair = q => !!(q.wb && q.wb.st === 'calm' && q.form === 'loose' && q.units.length > 1);
const HLAIR_AT = [[2, -20, .7], [8, 20, -.7], [13, -46, -.4], [0, 48, .4], [22, -3, .9], [-2, -72, .6], [12, 74, -.6], [30, -30, -.8], [28, 27, .3]];
function hSlotPlan(q) {
  const U = q.units.filter(u => !u.dead).sort((a, b) => a.rank - b.rank || a.id - b.id), out = [], sp = q.form === 'loose' ? 19 : 11;
  if (q.form === 'ring') {
    const fr = U.filter(u => u.rank < 3 && !u.rest), inn = U.filter(u => u.rank >= 3 || u.rest), R = q.ringR || max(12, fr.length * 11 / 6.283);
    fr.forEach((u, i) => { const a = i / fr.length * 6.283; out.push([u, cos(a) * R, sin(a) * R, q.ringIn ? a + PI : a]); }); inn.forEach((u, i) => { const a = i * 2.4, r = min(max(0, R - 9), 3 + i * 2.5); out.push([u, cos(a) * r, sin(a) * r, a]); });
  } else if (q.form === 'wedge') {
    let row = 0, k = 0; const B = [];
    for (const u of U) { if (u.rank >= 3 || u.rest) { B.push(u); continue; } out.push([u, -row * 10, (k - row / 2) * 12, 0]); if (++k > row) { k = 0; row++; } }
    B.forEach((u, i) => out.push([u, -(row + 1) * 10 - 10, (i - (B.length - 1) / 2) * 12, 0]));
  } else if (q.form === 'column') U.forEach((u, i) => out.push([u, -(i >> 1) * 12, i & 1 ? 6 : -6, 0]));
  else if (hAtLair(q)) U.forEach((u, i) => { const n = HLAIR_AT.length, P = HLAIR_AT[i % n]; out.push([u, P[0] + ((i / n) | 0) * 40, P[1], P[2]]); });
  else {
    const ranks = [[], [], [], []]; for (const u of U) ranks[u.rest ? 3 : min(3, u.rank)].push(u); let depth = 0;
    ranks.forEach((Rk, r) => { if (!Rk.length) return; if (r === 3 && depth) depth += 12; const per = r === 2 ? 99 : 9, rows = ceil(Rk.length / per); Rk.forEach((u, i) => { const row = (i / per) | 0, inRow = min(per, Rk.length - row * per), j = i - row * per; out.push([u, -depth - row * 11, r === 2 ? (j & 1 ? 1 : -1) * (((ranks[0].length || ranks[1].length || 2) * sp) / 2 + 10 + (j >> 1) * 12) : (j - (inRow - 1) / 2) * sp + (r === 1 ? sp / 2 : 0), 0]); }); depth += r === 2 ? 0 : rows * 11; });
  }
  q.plan = out;
}
function hSlots(q) {
  const key = q.form + ':' + q.units.length + ':' + q.n; if (key !== q.key) { q.key = key; hSlotPlan(q); }
  const c = cos(q.dir), s = sin(q.dir), shut = [], lair = hAtLair(q);
  for (const p of q.plan) {
    const u = p[0]; let x = q.ax + c * p[1] - s * p[2], y = q.ay + s * p[1] + c * p[2];
    if ((q.team === 0 || lair) && (!hOpenLine(q.ax, q.ay, x, y, q.team) || hFree(x, y, 3, q.team))) { shut.push([u, x, y]); u.sa = q.dir + p[3]; continue; }
    // (a place with a wall or water between it and the rest is no place: closer in, until there is none)
    if (!hOpenLine(q.ax, q.ay, x, y, q.team)) { x = (x + q.ax) / 2; y = (y + q.ay) / 2; if (!hOpenLine(q.ax, q.ay, x, y, q.team)) { x = q.ax; y = q.ay; } }
    u.sx = x; u.sy = y; u.sa = q.dir + p[3];
  }
  if (shut.length) hSlotsNear(q, shut, lair);
}
// your own soldiers whose places a house, a wall or water shuts off: each to the nearest open spot round the middle of
// the squad that none of the others has, so that nobody stands inside somebody else (a band of foes closes up on its
// middle, above). And so do beasts at rest (lair), who want more room
function hSlotsNear(q, shut, lair) {
  const o0 = hTileOf(q.ax, q.ay), took = q.plan.map(p => p[0]).filter(u => !shut.some(w => w[0] === u)).map(u => [u.sx, u.sy]);
  const open = (x, y) => { const n = ceil(hypot(x - q.ax, y - q.ay) / 6); for (let i = 1; i <= n; i++) { const o = hTileOf(q.ax + (x - q.ax) * i / n, q.ay + (y - q.ay) * i / n); if (o !== o0 && !hTileCost(o, true, q.team)) return false; } return !hFree(x, y, 3, q.team); };
  for (const [u, x, y] of shut) {
    const a = atan2(y - q.ay, x - q.ax); let at = null;
    for (const r of lair ? [hypot(x - q.ax, y - q.ay) / 2, 0, 24, 36, 48, 60] : [hypot(x - q.ax, y - q.ay) / 2, 0, 11, 22, 33]) for (let k = 0; k < (r ? 8 : 1) && !at; k++) {
      const b = a + (k & 1 ? -1 : 1) * ((k + 1) >> 1) * PI / 4, X = q.ax + cos(b) * r, Y = q.ay + sin(b) * r;
      if (!took.some(p => lair ? abs(p[0] - X) < 22 && abs(p[1] - Y) < 10 : hypot(p[0] - X, p[1] - Y) < 10) && open(X, Y)) at = [X, Y];
    }
    took.push(at = at || [q.ax, q.ay]); u.sx = at[0]; u.sy = at[1];
  }
}
// ---------------- one of a squad ----------------
// how far from their place each will go for someone
function hLeash(q, bow) { const o = q.ord, raw = q.dl < 2; return o === 'charge' ? 230 : o === 'follow' ? (bow ? 24 : raw ? 110 : 64) : o === 'hold' ? (bow ? 0 : raw ? 60 : q.leash || 20) : bow ? -999 : 12; }   // (a rabble leaves its line to chase)
function hPick(u, q, R) {
  const K = HKIT[u.kit], bow = !!K.range, sx = u.sx, sy = u.sy, fl = q.field;
  if (q.dl < 2) return hFoeNear(u, R + 40, (o, d) => hypot(o.x - sx, o.y - sy) > R + o.r || fl && !fl(o) || !hAnswerOk(u, o) ? 1e9 : d - (o === u.tgt ? 10 : 0) - hCasterPull(u, o));   // (a rabble: whoever is nearest)
  return hFoeNear(u, R + 40, (o, d) => {
    const ds = hypot(o.x - sx, o.y - sy); if (ds > R + o.r || fl && !fl(o) || !hAnswerOk(u, o)) return 1e9; let s = bow ? d * .45 : ds;
    if (bow) { if (d < K.min) s += 160; s += o.sh > 0 ? 34 : 0; s -= o.torch || o.burnKey ? 70 : 0; s -= HKIT[o.kit].range ? 22 : 0; s += o.hp / o.maxhp * 18; }
    else if (K.pike) s -= o.mass > 1.4 || o.charging ? 26 : 0; else if (K.heavy) s -= o.sh > 0 ? 18 : 0; else if (u.fastK) s -= (HKIT[o.kit].range ? 44 : 0) + (o.flee > 0 ? 30 : 0);
    if (!bow) s -= (1 - o.hp / o.maxhp) * 22;   // (the badly hurt are finished first)
    if (o.flee > 0 && !u.fastK) s += 70;
    return s + (o.tn | 0) * (bow ? 4 : 12) - (o === u.tgt ? 16 : 0) - hWitchPick(u, o) - hCasterPull(u, o);   // (the cursed, the stunned, whoever casts, whoever is on ours: 28-witch.js; a raid's bows: a warden who has just cast, first: 77-answer.js)
  });
}
function hSqBrain(u) {
  const q = u.sq; if (!q) return; const K = HKIT[u.kit], bow = !!K.range, ord = q.ord, dl = q.dl; let dart = u.dart > HU.t; u.line = 0;
  // a beast sent in from the ring: first a crouch, still and looking at you (the tell); then in, one bite, and back out (3.1)
  if (dart && u.crouch) {   // (struck while it crouches: no dart this time. It waits, crouched, while another of its pack is on its way in)
    const T = u.dartAt; if (u.st !== 'idle' || !hAlive(T)) { u.crouch = 0; u.dart = 0; dart = false; }
    else if (HU.t - u.crouch < BALANCE_CONFIG.beasts.dart.crouch || q.units.some(o => o !== u && hAlive(o) && o.dart > HU.t && !o.crouch)) { u.ang = atan2(T.y - u.y, T.x - u.x); u.tgt = T; return; } else { u.crouch = 0; u.dart = HU.t + BALANCE_CONFIG.beasts.dart.run; }
  }
  if (dart && u.struck >= u.dart - BALANCE_CONFIG.beasts.dart.run && u.st !== 'wind') { const T = u.dartAt, H = BALANCE_CONFIG.beasts.dart.hop; u.dart = 0; dart = false; u.tgt = null; if (T && H) { const a = atan2(u.y - T.y, u.x - T.x); u.dash = [cos(a) * H[0], sin(a) * H[0], H[1]]; } }   // (and a hop back out of reach: a blocked bite is not paid for by standing there)
  // the badly hurt step out of the line (a disciplined squad), and come back when they can stand and have their nerve again
  const led = !!hLedBy(q) && (ord !== 'charge' || q.sally > 0);   // (a leader, at any drill, and on a charge of their own: 96-leaders.js)
  if (u.rest) { if ((u.hp > u.maxhp * .58 && u.mor > 38) || ord === 'charge' && !led) { u.rest = 0; q.key = ''; if (u.onRest) u.onRest(u, 0); } else if ((HU.t + u.id) % 40 === 0 && HU.t - (u.hurtT | 0) > 150) u.hp = min(u.maxhp, u.hp + 1); }
  else if ((dl >= 3 && ord !== 'charge' || led) && u.man && !u.cap && u.hp < u.maxhp * .3 && q.n > 1 && !(q.rally > HU.t && u.hp > u.maxhp * .2)) { u.rest = 1; q.key = ''; u.tgt = null; if (u.onRest) u.onRest(u, 1); }   // (called up by a RALLY, all but the worst of them stay in the line while it lasts)
  // whom to fight: looked at afresh a few times a second
  let t = u.tgt;
  if ((HU.t + u.id) % 9 === 0 || (t && !hAlive(t))) {
    const lea = u.rest ? -6 : dart ? 260 : hLeash(q, bow), R = (bow ? K.range * (u.rng || 1) : K.reach + 6) + lea, c = HU.cmd; t = null;
    const ans = hAnswerTgt(u);   // (a raider answering a caster, a fire-raiser whoever strikes it: 77-answer.js)
    if (dart && (hAlive(u.dartAt) || hAlive(q.tgt))) t = hAlive(u.dartAt) ? u.dartAt : q.tgt;
    else if (ans) t = ans;
    else if (u.ward > HU.t && !u.rest && c && hAlive(c.hurtBy)) t = c.hurtBy;
    else if (hAlive(q.tgt) && !u.rest && lea > -100 && (ord === 'charge' || hypot(q.tgt.x - u.sx, q.tgt.y - u.sy) < R + (bow ? 0 : 36))) t = q.tgt;   // the one that was marked (never by one who has stepped back hurt: they strike only at what comes to them)
    else if (R > 3) t = hPick(u, q, R);
    if (t && t === c && !hAnswerOk(u, t)) t = null;   // (once a raid is in the town, few go after a warden out beyond the walls: 77-answer.js)
    u.tgt = t;
  }
  if (t && !bow && !dart && ord !== 'charge' && !(u.ward > HU.t) && !(u.answer > HU.t && t === u.answerTo) && hypot(t.x - u.sx, t.y - u.sy) > K.reach + t.r + max(0, hLeash(q, false)) + (t === q.tgt ? 44 : 8)) { u.tgt = t = null; }
  // something that can be broken stands in the way (a gate): it is remembered a moment, and broken before anyone behind it is fought
  if (u.blk && u.blk.hurt && u.team !== (u.blk.own | 0) && !u.blk.open) { u.hack = u.blk; u.hackT = HU.t + 50; } else { const gb = hGateBeside(u); if (gb) { u.hack = gb; u.hackT = HU.t + 50; } }   // (the wall beside a shut gate: the gate, 12-units.js)
  const hk = u.hackT > HU.t && u.hack && !u.hack.open && (!bow || q.raid && (!t || hDist(u, t) > K.range * (u.rng || 1))) && ord !== 'back' ? u.hack : null;   // (4.2: a raid's bowman with nobody to shoot, or nobody his arrows reach from where the gate keeps him, takes a hatchet to the gate, rather than stand at it)
  if (t && !(hk && hDist(u, t) > (bow ? K.range * (u.rng || 1) : K.reach + t.r + 2))) {
    u.atSlot = false; const dt = hDist(u, t);
    // a disciplined bow keeps its distance: a blade comes, it steps back through its own and shoots as it goes
    if (bow && dl >= 3 && ord !== 'charge' && !u.rest && u.st === 'idle') {
      const m = hFoeNear(u, 58, (o, d) => HKIT[o.kit].range || o.calm ? 1e9 : d);
      if (m) { const a = atan2(u.y - m.y, u.x - m.x), bx = u.x + cos(a) * 26, by = u.y + sin(a) * 26; if (hypot(bx - u.sx, by - u.sy) < 80 && !hFree(bx, by, 3, u.team)) { u.tgt = t; u.mx = bx; u.my = by; u.pace = 1.15; if (hDist(u, m) > 30 && u.cd <= 0 && dt <= K.range * (u.rng || 1)) hAttack(u, atan2(t.y - u.y, t.x - u.x), t); return; } }
    }
    // a run-up: beasts that gore, and anyone sent in at a charge, hit harder at the end of it (and a set pike is waiting)
    if (!bow && u.st === 'idle' && dt > 44 && dt < 170 && (K.charge || ord === 'charge' && !u.rest)) u.charging = 1; else if (dt > 190) u.charging = 0;
    hFight(u, t, bow && ord !== 'charge' && (dl < 2 || ord !== 'follow'));   // (a rabble's bows never give ground; but sent in at a charge, every bow closes to where its arrows reach what the squad is charging: 1.5)
    if (K.pike && u.st === 'idle' && (dl >= 2 && (t.charging || t.mass > 1.4) && dt < 70 || q.setT > HU.t)) u.brace = 1;
    if (dl >= 3 && ord !== 'charge' && hypot(u.x - u.sx, u.y - u.sy) < 14) u.line = 1;
    return;
  }
  u.charging = 0;
  // nobody: to their place; and whatever stands in the way and can be broken is broken
  const d = hypot(u.sx - u.x, u.sy - u.y); u.atSlot = d < 4;
  if (hk) { if (hBlockNear(u, hk, (K.reach || 10) + 2)) { if (u.st === 'idle' && u.cd <= 0) hAttack(u, atan2(clamp(u.y, hk.y0, hk.y1) - u.y, clamp(u.x, hk.x0, hk.x1) - u.x) || 0, null); } else hWalkTo(u, clamp(u.x, hk.x0, hk.x1), clamp(u.y, hk.y0, hk.y1), 1); return; }
  if (!u.atSlot) hWalkTo(u, u.sx, u.sy, (ord === 'back' ? (bow ? 1.3 : 1.05) : ord === 'follow' && u.team === 0 && d > HARMYK().follow.far ? HARMYK().follow.pace : d > 46 ? 1.3 : d > 16 ? 1.12 : .9) * (u.charging ? 1.25 : 1));   // (4.6: your own, strung out far behind you on the march, run to catch up: BALANCE_CONFIG.army.follow)
  if (u.atSlot && (ord === 'hold' || ord === 'follow')) { if (K.pike && dl >= 2 && (q.fd < 150 && ord === 'hold' || q.setT > HU.t)) u.brace = 1; else if (u.sh > 0 && (dl >= 2 && q.arrT > HU.t || q.wallT > HU.t)) u.brace = 1; }
  if (dl >= 3 && u.atSlot && ord !== 'charge' && !u.rest) u.line = 1;
}
// ---------------- a war-wise squad: what it does together ----------------
// a few times a second: each of these when it is called for, and then not again for a while (q.arts holds when)
function hSquadArts(q) {
  const t = HU.t, U = q.units.filter(u => hAlive(u) && !u.rest && !(u.flee > 0)), A = q.arts || (q.arts = {}); if (!U.length) return;
  const say = (u, s, col) => { if (u) hBark(u, s, col || '#ffd35a'); };
  // a shield wall: arrows are falling on them, and there are shields to make one. Everyone behind it takes a third of an arrow
  if (q.arrT > t && (A.wall | 0) < t && q.ord !== 'charge') { const S = U.filter(u => u.sh > 0); if (S.length >= 2) { q.wallT = t + 360; A.wall = t + 960; say(S[0], 'SHIELD WALL!'); hFx('ring', q.cx, q.cy - 4, { life: 26, r: 26, col: q.col || '#8ff5e6' }); } }
  // a volley: every bow at one mark at once (the marked one, or whoever matters most), and it lands harder for it
  if (q.fn && (A.vol | 0) < t) {
    const B = U.filter(u => HKIT[u.kit].range && u.st === 'idle'); if (B.length >= 2) {
      const R = HKIT[B[0].kit].range, m = hAlive(q.tgt) ? q.tgt : hFoeNear(B[0], R * 1.1, (o, d) => d - (o.cap ? 90 : 0) - (HKIT[o.kit].range ? 40 : 0) - (o.mass > 1.4 ? 30 : 0) + o.hp / o.maxhp * 20);
      const L = m ? B.filter(u => hDist(u, m) <= HKIT[u.kit].range * (u.rng || 1) && hDist(u, m) > HKIT[u.kit].min) : [];
      if (L.length >= 2) { A.vol = t + 600; for (const u of L) { u.tgt = m; u.cd = 0; u.hitMul = 1.3; hAttack(u, atan2(m.y - u.y, m.x - u.x), m); } say(L[0], 'LOOSE!'); }
    }
  }
  // pikes set together: something comes at them at a run, or something big. The points go deeper, and the shields are up
  if ((A.set | 0) < t && q.fn) { const P = U.filter(u => HKIT[u.kit].pike); if (P.length) { const c = hFoeNear(P[0], 120, (o, d) => o.charging || o.mass > 1.4 || (o.sq && o.sq.ord === 'charge') ? d : 1e9); if (c) { q.setT = t + 300; A.set = t + 720; say(P[0], 'SET PIKES!'); } } }
  // whoever leads them is marked: their captain (and, by a warden's band, you)
  if (q.team !== 0 && q.tgt === HU.cmd && t > (A.capT | 0)) q.tgt = null;
  if (!hAlive(q.tgt) && (A.cap | 0) < t && q.foe) {
    let cap = null; const me = U[0];
    if (q.team === 0) hNear(q.cx, q.cy, 230, o => { if (!cap && hAlive(o) && o.cap && o.team !== 0 && !o.calm && hHostile(me, o, hDist(me, o))) cap = o; });
    else { const c = HU.cmd; if (c && hAlive(c) && hypot(c.x - q.cx, c.y - q.cy) < 230 && hHostile(me, c, hDist(me, c)) && !(q.field && !q.field(c))) cap = c; }
    if (cap) { q.tgt = cap; A.cap = t + 1200; A.capT = t + 420; if (q.team === 0) { cap.mark = t + 600; say(me, 'Their captain! Bring them down!', '#ff9a8a'); } else say(me, 'The warden! Take the warden!', '#ff9a8a'); }
  }
  // two to stand before anyone of theirs who steps back badly hurt: nobody is got up again once they have fallen
  if (q.team === 0 && q.fn && q.ord !== 'charge') for (const f of q.units) {
    if (!hAlive(f) || !f.rest || !f.a) continue; const n = U.filter(u => u.cover === f).length; if (n >= 2) continue;
    const C = U.filter(u => u !== f && !u.cover && !HKIT[u.kit].range && !u.medic && hDist(u, f) < 160).sort((a, b) => hDist(a, f) - hDist(b, f)).slice(0, 2 - n);
    for (const u of C) u.cover = f; if (C.length) say(C[0], 'Cover ' + f.a.n + '!');
  }
}
// ---------------- the mind of a band of men ----------------
// q.wb: { trait (HRT), st, goal [x, y] where they are bound, post [x, y, dir] where they stand guard, leash, noRun }
function hWarband(q) {
  const W = q.wb, T = HRT[W.trait] || HRT.bold, t = HQ.t, lost = 1 - q.n / max(1, q.n0);
  if (q.ord === 'flank') return;
  // it has cost too much, or the heart has gone out of them: away, in what order they can keep
  if (W.st !== 'retreat' && !W.noRun && q.fn && (lost > 1 - T.flee * .85 || q.mor < 24 || (q.cap && !hAlive(q.cap) && lost > .3))) { W.st = 'retreat'; q.form = 'loose'; q.key = ''; q.tgt = null; if (q.home) hSquadGo(q, q.home[0], q.home[1], undefined, 'back'); else { q.ord = 'back'; q.goal = [q.cx - cos(q.dir) * 500, q.cy - sin(q.dir) * 500]; q.path = null; } if (q.onBreak) q.onBreak(q); return; }
  if (W.st === 'retreat') { if (!q.goal) { if (q.onHome) q.onHome(q); else if (!q.fn) { W.st = 'idle'; q.n0 = q.units.length; } } return; }
  if (q.raid) { hRaidCommit(q); if (W.st === 'retreat') return; }   // (4.2: a raid's band never stands about: 7-raids.js)
  // a garrison does not follow anyone far from what it guards
  if (W.post && W.leash && hypot(q.cx - W.post[0], q.cy - W.post[1]) > W.leash) { W.st = 'home'; W.t0 = t; q.form = 'column'; q.key = ''; hSquadGo(q, W.post[0], W.post[1], W.post[2]); return; }
  if (W.st === 'home') { if (q.goal && !(q.fd < 46)) return; W.st = 'idle'; }
  const f = q.foe, hy = q.raid && (W.st === 'form' || W.st === 'advance' || W.st === 'skirmish' || W.st === 'charge') ? BALANCE_CONFIG.raid.commit.hyst : 0;   // (4.2: a foe at the very edge of sight is not lost a step later)
  if (!f || q.fd > (W.see || 250) + hy) {   // nobody in sight: on with what they came for
    if (W.st !== 'march' && W.st !== 'guard') {
      if (W.goal) { W.st = 'march'; q.form = 'column'; q.key = ''; (W.go || hSquadGo)(q, W.goal[0], W.goal[1]); }
      else { W.st = 'guard'; q.form = W.form || 'line'; q.key = ''; if (W.post) hSquadGo(q, W.post[0], W.post[1], W.post[2]); else q.ord = 'hold'; }
    } else if (W.st === 'march' && !q.goal && q.ord === 'hold') { if (q.onThere) q.onThere(q); }
    return;
  }
  const a = atan2(q.fy - q.cy, q.fx - q.cx), bows = q.units.some(u => HKIT[u.kit].range && hAlive(u)), strong = q.n >= q.fn * (W.trait === 'bold' || W.trait === 'cruel' ? .75 : W.trait === 'wary' ? 1.4 : 1.05);
  if (W.st === 'march' || W.st === 'guard' || W.st === 'idle') {   // seen: stop where they are and make a line of it
    W.st = 'form'; W.t0 = t; q.goal = null; q.path = null; q.way = null; q.ord = 'hold'; q.form = 'line'; q.key = ''; q.ax = q.cx; q.ay = q.cy; q.dir = a;
    // the sly keep a hand behind their back: the quick ones go round while the line holds the eye
    if (W.trait === 'sly' && q.n >= 5 && !W.split) { W.split = 1; const fast = q.units.filter(u => hAlive(u) && !HKIT[u.kit].range && u !== q.cap).sort((p, o) => o.spd - p.spd).slice(0, max(2, (q.n * .4) | 0)); const q2 = hSquad({ team: q.team, dl: q.dl, brain: hWarband, home: q.home, col: q.col, wb: Object.assign({}, W, { st: 'charge', split: 1, post: null, goal: W.goal }), onBreak: q.onBreak, onHome: q.onHome, raid: q.raid }); for (const u of fast) hJoin(q2, u); q2.cx = q.cx; q2.cy = q.cy; q2.fx = q.fx; q2.fy = q.fy; q2.fn = q.fn; q2.dir = a; hFlank(q2, hh(q.id, 5, 7) < .5 ? -1 : 1); if (q.kids) q.kids.push(q2); }
    return;
  }
  if (q.ord === 'hold' && !q.goal) q.dir = hTurn(q.dir, a, .4);
  if (W.st === 'form') { if (t - W.t0 > 50 || q.fd < 90) { W.st = bows && q.fd > 100 && W.trait !== 'bold' ? 'skirmish' : 'advance'; W.t0 = t; } return; }
  if (W.st === 'skirmish') {   // stand off and shoot while it pays: until they come in, or it has gone on long enough, or their arrows are winning it
    if (q.raid && q.fd > 84 && !q.goal) { let br = 0; for (const u of q.units) if (hAlive(u) && HKIT[u.kit].range) br = max(br, HKIT[u.kit].range * (u.rng || 1)); if (br && q.fd > br * .92) { const d2 = q.fd - br * .8; (W.go || hSquadGo)(q, q.cx + cos(a) * d2, q.cy + sin(a) * d2); } }   // (4.2: a raid's bows walk in to where their arrows reach, and do not stand off out of it)
    if (q.fd < 84 || t - W.t0 > (q.raid ? BALANCE_CONFIG.raid.commit.skirmish : W.trait === 'wary' ? 840 : 400) || (q.fbows > 1 && HU.t - q.hurtT < 60 && t - W.t0 > 150)) { W.st = strong || q.fd < 84 || !W.post ? 'advance' : 'skirmish'; W.t0 = t; }   // (4.2: a raid's bows stand off for raid.commit.skirmish at the most)
    return;
  }
  if (W.st === 'advance') {   // walk in, in the line; the last stretch at a run
    if (q.fd < 80 || (q.raid && !q.goal && W.adv && hypot(q.cx - W.adv[0], q.cy - W.adv[1]) < 46)) { W.st = 'charge'; q.ord = 'charge'; q.goal = null; q.tgt = null; W.t0 = t; if (q.units[0].onScreen) sfx('drum', 240); return; }   // (4.2: a raid's band that has walked in as far as it meant to runs the last of it, wherever the foe stands)
    if (!q.goal || (!(q.way && q.way.length) && hypot(q.goal[0] - (q.fx - cos(a) * 50), q.goal[1] - (q.fy - sin(a) * 50)) > 34)) { W.adv = [q.fx - cos(a) * 50, q.fy - sin(a) * 50]; if (W.go) W.go(q, W.adv[0], W.adv[1]); else hSquadGo(q, W.adv[0], W.adv[1], a); q.dir = a; }   // (a raid's band goes in by the gate: 7-raids.js hRaidGo)
    return;
  }
  if (W.st === 'charge' && q.ord !== 'charge') { q.ord = 'charge'; q.goal = null; }
}
// ---------------- small things everyone here uses ----------------
// a shout over someone's head (not the same words twice at once: three squads that all see the same thing say it once)
function hBark(u, text, col) { if (!u || !u.onScreen || TOWN.pops.length >= 24 || TOWN.pops.some(p => p.text === text && p.t < 45)) return; TOWN.pops.push(hFeelStack({ x: u.x, y: u.y - 28, text, col: col || '#fff1a8', t: 0 })); }
// where a point is, in words
function hWhere(x, y) {
  const d = x - hMid(), h = hTownHalf();
  if (abs(d) < h + 60 && y > 80 && y < 290) return abs(d) < 50 && abs(y - 170) < 40 ? 'by the fire' : abs(d) < h - 30 ? 'in the street' : 'at the ' + (d < 0 ? 'west' : 'east') + ' gate';
  if (hOnClaim(x, y)) return 'in the town'; let s = null, sd = 150; for (const st of HC.sites) { const dd = hypot(st.x - x, st.y - y); if (dd < sd) { sd = dd; s = st; } }
  return s && typeof hSiteName === 'function' ? 'at ' + hSiteName(s) : 'in ' + hRegAt(x, y).name;
}
