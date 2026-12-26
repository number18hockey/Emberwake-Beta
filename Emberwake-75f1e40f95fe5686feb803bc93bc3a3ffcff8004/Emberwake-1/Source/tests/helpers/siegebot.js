// A warden at a siege, played by script (tests/hearth/siegetools.py, brief 4.7): the careful warden of fightbot.js for
// the blows, and round it what a person does at a stronghold with the toolkit: fire pots over the wall onto their tents
// (no more waves out of them), ladders set at the towers that shoot and stood at till each falls silent, then to the
// gate beside the ram while a squad holds there (its crew), hacking at the gate between fights; once it is broken
// through (a salve first if it is below SB.inAt), in with the squads after it, at whoever is left clear of the captain
// first, and him last (a salve before going at him if it is below SB.capAt). It fights only what it can reach: nobody
// behind a shut gate, and while it is busy with a pot or a ladder only who comes at it. It goes round the walls, not
// into them, and in and out by the gate. A salve when it is down to SB.salveAt of its health.
// SB.reset() before a siege; SB.run(id, n): n ticks of it, and how it stands.
window.SB = window.SB || {};
SB.R = 130; SB.salveAt = .4; SB.capR = 110; SB.inAt = .7; SB.capAt = .75;
// the way to (x, y) round the walls of K: the point to make for next
SB.way = function (K, x, y) {
  const c = HU.cmd, m = 26, bx0 = K.x0 - m, bx1 = K.x1 + m, by0 = K.yN - m - 10, by1 = K.yS + m, inC = hCastleIn(K, c.x, c.y), inT = hCastleIn(K, x, y);
  if (inC !== inT) { const gx = K.gate.x, out = c.y > K.yS; if (Math.abs(c.x - gx) > 7 || Math.abs(c.y - K.yS) > 34) return inC ? [gx, K.yS - 26] : [gx, K.yS + 26]; return out ? [gx, K.yS - 30] : [gx, K.yS + 30]; }
  if (inC) return [x, y];
  const cross = (ax, ay, bx, by) => { for (let i = 1; i < 20; i++) { const t = i / 20, px = ax + (bx - ax) * t, py = ay + (by - ay) * t; if (px > bx0 + 8 && px < bx1 - 8 && py > by0 + 8 && py < by1 - 8) return true; } return false; };
  if (!cross(c.x, c.y, x, y)) return [x, y];
  let best = null, bl = 1e9; for (const [px, py] of [[bx0, by0], [bx1, by0], [bx0, by1], [bx1, by1]]) { if (cross(c.x, c.y, px, py)) continue; const l = Math.hypot(px - c.x, py - c.y) + Math.hypot(x - px, y - py) + (cross(px, py, x, y) ? 400 : 0); if (l < bl) { bl = l; best = [px, py]; } }
  return best || [x, y];
};
SB.go = function (K, x, y) {
  const c = HU.cmd; if (Math.hypot(x - c.x, y - c.y) < 4) return true; const [wx, wy] = SB.way(K, x, y), dx = wx - c.x, dy = wy - c.y, d = Math.hypot(dx, dy) || 1;
  if (SB.dodge > 0) { SB.dodge--; keys[SB.dk] = true; return false; }
  if (dx / d > .38) keys.KeyD = true; if (dx / d < -.38) keys.KeyA = true; if (dy / d > .38) keys.KeyS = true; if (dy / d < -.38) keys.KeyW = true;
  if (HU.t % 30 === 0) { if (SB.lx !== undefined && Math.hypot(c.x - SB.lx, c.y - SB.ly) < 3) { SB.side ^= 1; SB.dodge = 24; SB.dk = Math.abs(dy) > Math.abs(dx) ? (SB.side ? 'KeyD' : 'KeyA') : (SB.side ? 'KeyS' : 'KeyW'); } SB.lx = c.x; SB.ly = c.y; }   // (stuck: a step to one side, then the other)
  return false;
};
SB.next = function (p) { SB.log.push([p, HU.t - SB.t0]); SB.ph = p; SB.phT = HU.t; SB.lad = null; };
// the careful warden's blows, at those of them that ok() lets through
SB.fight = function (ok) {
  const c = HU.cmd; let any = false; hNear(c.x, c.y, 320, o => { if (!any && hAlive(o) && o.team !== 0 && !o.prey && !(o.calm && !o.sq) && ok(o)) any = true; }); if (!any) return false;
  const real = hNear; window.hNear = function (x, y, r, fn) { return real(x, y, r, o => { if (o.team !== 0 && !ok(o)) return; fn(o); }); }; try { FB.step('fight'); } finally { window.hNear = real; } return true;
};
// a great blow (a captain's) winding up with the warden in its mark, seen as fightbot.js sees one, whoever it comes from.
// SB.fight lets fightbot.js see only those the warden is at, so one of their captain's while it was at his men, or going
// about the walls, was never seen: it stood in the mark and took the blow, stunned as often as not, and fell at the last
SB.great = function () { const c = HU.cmd; let w = null; hNear(c.x, c.y, 320, o => { if (!w && hAlive(o) && o.team !== 0 && o.setp && o.st === 'wind' && (o.windT - o.stT) >= FB.react) { const M = HCOMBO.marks.find(m => m.id === o.setp); if (M && hMarkIn(M, c.x, c.y, 8)) w = o; } }); return w; };
SB.step = function (id) {
  const s = HC.sites[id], K = HC.castles[id], L = hLandOf(s), c = HU.cmd, V = HSITE.live[id];
  mouse.lp = mouse.r = mouse.l = false; keys.KeyW = keys.KeyA = keys.KeyS = keys.KeyD = keys.KeyE = false; pressed.Space = pressed.KeyH = pressed.KeyE = pressed.KeyG = false;
  if (!hAlive(c) || !V) return;
  const shut = hCastleGateHp(s, K, false) > 0, inC = hCastleIn(K, c.x, c.y), live = V.units.filter(hAlive);
  if (c.hp < c.maxhp * SB.salveAt && HS.gear.salve > 0 && HU.t - SB.salT > 60) { SB.salT = HU.t; SB.wantH = 1; }
  // who can be reached from here: nobody behind a shut gate; through an open one only who is at it
  const can = o => { const oin = hCastleIn(K, o.x, o.y); if (shut && oin) return false; return oin === inC || Math.hypot(o.x - c.x, o.y - c.y) < 40 || Math.hypot(o.x - K.gate.x, o.y - K.yS) < 30; };
  const by = (x, y, R) => o => can(o) && !(o.flee > 0) && (Math.hypot(o.x - c.x, o.y - c.y) < 45 || Math.hypot(o.x - x, o.y - y) < R);
  const fit = o => can(o) && !(o.flee > 0) && !o.desert;
  if (!shut && SB.ph !== 'in') { SB.next('in'); if (c.hp < c.maxhp * SB.inAt && HS.gear.salve > 0) SB.wantH = 1; }   // (broken through: a salve first, if it is low)
  const age = HU.t - SB.phT;
  const busy = SB.ph === 'pots' || SB.ph === 'ladder', great = SB.great();
  if (great && SB.fight(o => o === great)) {}   // (out of a great blow's mark first, whatever it was about)
  else if (busy && SB.fight(o => can(o) && !(o.flee > 0) && Math.hypot(o.x - c.x, o.y - c.y) < 40)) {}
  else if (SB.ph === 'pots') {
    const B = hSiegeBar(K); if (!B || L.bf || !(HS.gear.pots > 0) || age > 1500) SB.next('ladder');
    else if (SB.go(K, B.x, K.yS + 24)) { TOWN.mx = B.x; TOWN.my = B.y - 4; if (c.st === 'idle' && HU.t - SB.potT > 50) { pressed.KeyG = true; SB.potT = HU.t; } }
  } else if (SB.ph === 'ladder') {
    if (!SB.lad) { const bow = T => { const i = V.tw.indexOf(T); return i < 0 || !!K.towers[i].bow; }; const L2 = hLadSpots(K, V).filter(q => !q[0].down && bow(q[0]) && q[5] !== 'gatehouse' && (q[0].lad || HS.gear.lad > 0));
      SB.lad = L2.sort((a, b) => Math.hypot(a[1] - c.x, a[2] - c.y) - Math.hypot(b[1] - c.x, b[2] - c.y))[0] || 'none'; SB.ladT = HU.t; }
    if (SB.lad === 'none' || age > 2400) SB.next('gate');
    else { const [T, sx, sy] = SB.lad, n = HWD.near; if (T.down || HU.t - SB.ladT > 1200) SB.lad = null; else if (!T.lad && n && String(n.ref).indexOf('ls') === 0 && Math.hypot(c.x - sx, c.y - sy) < 14) { keys.KeyE = true; if (!SB.eDown) pressed.KeyE = true; SB.eDown = 1; } else { SB.eDown = 0; SB.go(K, sx, sy); } }
  } else if (SB.ph === 'gate') {
    const ax = K.gate.x + 18, ay = K.yS + 20; if (SB.fight(by(ax, ay, SB.R))) {} else if (SB.go(K, ax, ay)) { TOWN.mx = K.gate.x + 4; TOWN.my = K.yS - 6; if (c.st === 'idle' && c.cd <= 0) mouse.lp = true; }
  } else {
    // in: whoever is on it first; then their bows (they stand off and shoot through the open gate); then the rest; their
    // captain last, with the squads at him, unless he comes at it
    // (while any of his men are left, it keeps out of reach of the captain at his keep: they are drawn to it at the gate)
    const cap = live.find(u => u.capS), others = live.filter(u => !u.capS && !u.desert), d = o => Math.hypot(o.x - c.x, o.y - c.y);
    const clear = o => !cap || !others.length || Math.hypot(o.x - cap.x, o.y - cap.y) > SB.capR;
    if (SB.fight(o => fit(o) && d(o) < 34)) {}
    else if (SB.fight(o => fit(o) && o.kit === 'bow' && d(o) < 170 && clear(o))) {}
    else if (SB.fight(o => fit(o) && (!o.capS || !others.length) && d(o) < 150 && clear(o))) {}
    else { const P = others.filter(clear), pool = P.length ? P : live.filter(u => !u.desert); let f = null, bd = 1e9; for (const u of pool) if (d(u) < bd) { bd = d(u); f = u; }   // (none left clear of him: at them all, the captain with them)
      if (!P.length && cap && d(cap) > 60 && c.hp < c.maxhp * SB.capAt && HS.gear.salve > 0 && HU.t - SB.salT > 60) { SB.salT = HU.t; SB.wantH = 1; }   // (a salve before going at him)
      if (f) { SB.go(K, f.x, f.y); TOWN.mx = f.x; TOWN.my = f.y - 9; } else SB.go(K, K.gate.x, K.yS - 22); }
  }
  if (SB.wantH && c.st !== 'wind' && !great) { pressed.KeyH = true; SB.wantH = 0; }   // (the salve once it is out of the mark)
};
SB.reset = function () { Object.assign(SB, { t0: HU.t, ph: 'pots', phT: HU.t, log: [], lad: null, salT: -1e9, potT: -1e9, wantH: 0, eDown: 0, dodge: 0, side: 0, lx: undefined, tFirst: -1, tBroke: -1, tTaken: -1, down: 0, followed: 0, held: 0, onCap: 0, low: 1, salves0: HS.gear.salve }); };
// n ticks of it (the squads: to the gate as the ram goes at it, after the warden once it is broken through)
SB.run = function (id, n) {
  const s = HC.sites[id], K = HC.castles[id], L = hLandOf(s), c = HU.cmd;
  for (let i = 0; i < n; i++) {
    SB.step(id); tick(); pressed.KeyH = pressed.Space = pressed.KeyE = pressed.KeyG = false; SB.low = Math.min(SB.low, c.hp / c.maxhp);
    const g = L.g === undefined ? 1 : L.g; if (SB.tFirst < 0 && g < 1) SB.tFirst = HU.t; if (SB.tBroke < 0 && g <= 0) SB.tBroke = HU.t;
    // (the squads hold the gate as soon as the ram is at it, or the warden turns to the gate: a ram that gets there while
    // the warden is still at the ladders goes at it with a squad holding it all the same)
    if (!SB.held && g > 0 && (SB.ph === 'gate' || HSR.u && !HSR.u.dead && HSR.u.atGate)) { SB.held = 1; HARMY.sel = 15; hOrder('hold', K.gate.x, K.yS + 30); }
    if (SB.ph === 'in' && !SB.followed) { SB.followed = 1; HARMY.sel = 15; hOrder('follow'); }
    if (SB.tBroke >= 0 && !SB.onCap && HU.t % 30 === 0) { const V = HSITE.live[id], cap = V && V.units.find(u => u.capS && hAlive(u)); if (cap && Math.hypot(cap.x - c.x, cap.y - c.y) < 110) { SB.onCap = 1; HARMY.sel = 15; hOrder('focus', 0, 0, cap); } }   // (their captain at hand: every squad at him)
    if (L.c) { SB.tTaken = HU.t; break; } if (!hAlive(c) || HWD.fall) { SB.down = 1; break; }
  }
  mouse.lp = mouse.r = mouse.l = false; keys.KeyW = keys.KeyA = keys.KeyS = keys.KeyD = keys.KeyE = false;
  const V = HSITE.live[id], u = HSR.u;
  return { t: HU.t - SB.t0, ph: SB.ph, done: !!L.c || !!SB.down, taken: !!L.c, down: !!SB.down, g: +(L.g === undefined ? 1 : L.g).toFixed(2), hp: Math.round(c.hp), salves: SB.salves0 - HS.gear.salve, alive: V ? V.units.filter(hAlive).length + V.res.length : -1,
    army: HS.army.filter(a => a.u && hAlive(a.u)).length, ram: u && !u.dead ? [Math.round(u.hp), u.atGate | 0, u.crew | 0] : null, at: [Math.round(c.x - K.gate.x), Math.round(c.y - K.yS)], bf: L.bf | 0 };
};
0;
