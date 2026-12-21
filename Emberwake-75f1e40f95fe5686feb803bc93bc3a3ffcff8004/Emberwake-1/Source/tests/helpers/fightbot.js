// A careful warden, played by script, for the scripted fights (brief phase 3). It sees what a person would see, after
// FB.react ticks (a person's reaction, about a quarter of a second): a blow winding up, a beast crouched to dart, a beast
// on its dart. It meets a beast coming in with a blow timed to land as it arrives (FB.meet), or raises its guard late
// enough to parry (FB.late ticks out); it strikes what is open (in its recovery, stunned, not coming at it), keeps its
// breath, gets out of the way of great and heavy blows, and in 'retreat' backs off toward home. FB.read: how many of the
// darts it reads in time (a person is not a machine; the rest it swings into). FB.rash: strikes whenever it can.
// FB.careless: stands its ground: never steps out of a great blow's mark or back from a heavy blow (it guards them).
// Call FB.step once a tick before tick(), or FB.run for a whole fight.
window.FB = window.FB || {};
FB.react = 12; FB.rash = 0; FB.meet = 1; FB.late = 8; FB.read = 1; FB.careless = 0;
FB.step = function (mode, home) {
  const c = HU.cmd; mouse.lp = false; mouse.r = false; mouse.l = false; keys.KeyW = keys.KeyA = keys.KeyS = keys.KeyD = false; keys.ShiftLeft = false; pressed.Space = false;
  if (!hAlive(c)) return;
  const foes = []; hNear(c.x, c.y, 320, o => { if (hAlive(o) && o.team !== 0 && !o.prey && !(o.calm && o.team !== 0 && !o.sq)) foes.push(o); });
  let f = null, bd = 1e9; for (const o of foes) { const d = hDist(c, o); if (d < bd) { bd = d; f = o; } }
  if (!f) return;
  const aimAt = o => { TOWN.mx = o.x; TOWN.my = o.y - 9; };
  const go = (x, y) => { const dx = x - c.x, dy = y - c.y, d = Math.hypot(dx, dy) || 1; if (dx / d > .38) keys.KeyD = true; if (dx / d < -.38) keys.KeyA = true; if (dy / d > .38) keys.KeyS = true; if (dy / d < -.38) keys.KeyW = true; };
  const seen = o => o.st === 'wind' && (o.windT - o.stT) >= FB.react;
  const tell = o => (o.crouch | 0) > 0 && HU.t - o.crouch >= FB.react;   // (a crouch before a dart)
  const reachOf = o => { const K = HKIT[o.kit]; return K.range ? 0 : K.reach + (K.lunge ? K.lunge * 3 : 0) + o.r + 10; };
  const reads = o => ((o.id * 7919 + ((o.dart | 0) >> 3) * 104729) % 1000) / 1000 < FB.read;   // (this dart is read in time, or not: FB.read of them)
  const B = BALANCE_CONFIG.beasts, coming = o => o.dart > HU.t && !o.crouch && o.st !== 'rec' && o.st !== 'stun' && HU.t - (o.dart - B.dart.run) >= FB.react && reads(o);   // (a beast in its dart, seen coming)
  const open = o => o.st === 'rec' || o.st === 'stun' || !(o.dart > HU.t) && !(o.st === 'wind');
  const MK = HKIT[c.kit], myR = MK.reach + 4 - 1, myW = Math.round(MK.wind * .8);   // (the warden's own swing: its reach, and its wind-up at the quick first blow)
  // a great blow (a captain's), seen winding up: its mark is on the ground. Out of it the shortest way (straight back
  // from a cone or a ring, to the side of a lane), with a roll if there is breath for it; outside it, stand and wait
  for (const o of FB.careless ? [] : foes) {
    const M = o.setp && seen(o) && HCOMBO.marks.find(m => m.id === o.setp); if (!M) continue;
    aimAt(o); if (!hMarkIn(M, c.x, c.y, 8)) return;
    let a = Math.atan2(c.y - M.y, c.x - M.x); if (M.k === 'lane') { const s = Math.sin(a - M.a) >= 0 ? 1 : -1; a = M.a + s * Math.PI / 2; }
    const ax = Math.cos(a), ay = Math.sin(a); if (ax > .38) keys.KeyD = true; if (ax < -.38) keys.KeyA = true; if (ay > .38) keys.KeyS = true; if (ay < -.38) keys.KeyW = true;
    if (c.stam >= 20 && (c.st === 'idle' || c.st === 'rec')) pressed.Space = true; return;
  }
  // a beast coming in on its dart: meet it with a blow timed to land as it arrives, if the swing can be started now
  const meet = foes.find(o => coming(o) && o.st === 'idle' && hDist(c, o) > myR && hDist(c, o) - o.spd * myW <= myR + 2);
  if (meet && c.st === 'idle' && c.cd <= 0 && FB.meet) { aimAt(meet); mouse.lp = true; return; }
  // otherwise the guard, raised late (a parry, if the timing is good): when it is a few ticks out
  const late = o => coming(o) && hDist(c, o) - o.spd * FB.late <= reachOf(o) - 10;
  const threat = foes.filter(o => (seen(o) || tell(o) && !o.dart || (FB.meet ? late(o) : coming(o))) && hDist(c, o) < reachOf(o) + 8 + (FB.meet && late(o) ? 30 : 0)).sort((a, b) => hDist(c, a) - hDist(c, b))[0];
  if (threat) {
    aimAt(threat);
    // a heavy blow: a step back out of its reach, if there is time for it (then in again while it recovers); else on the
    // shield, if there is one and breath to hold it (no stun, and less of it gets through: the rolls are kept for the great
    // blows); else out of the way, a roll if there is breath for it, else a step back
    if (HKIT[threat.kit].heavy && !threat.setp && !FB.careless) {
      const need = HKIT[threat.kit].reach + c.r + 3 - hDist(c, threat), a = Math.atan2(c.y - threat.y, c.x - threat.x);
      if (need <= 0 && c.st !== 'wind') return;
      if (threat.st === 'wind' && need / (c.spd || 1.4) < threat.stT - 2 && (c.st === 'idle' || c.st === 'rec')) { go(c.x + Math.cos(a) * 40, c.y + Math.sin(a) * 40); return; }
      if (c.wsh && c.stam > 14 && c.st !== 'wind') { mouse.r = true; return; }
    }
    if (threat.setp || HKIT[threat.kit].heavy) { const a = Math.atan2(c.y - threat.y, c.x - threat.x); if (c.stam >= 20 && (c.st === 'idle' || c.st === 'rec')) { keys[Math.cos(a) > 0 ? 'KeyD' : 'KeyA'] = true; pressed.Space = true; return; } go(c.x + Math.cos(a) * 40, c.y + Math.sin(a) * 40); return; }
    if (c.st !== 'wind' && c.stam > 1) { mouse.r = true; return; }
  }
  const K = HKIT[c.kit], reach = K.reach + f.r - 1;
  if (mode === 'retreat' && home) {
    // back off toward home; turn and strike only at one that is in reach and open
    if (bd <= reach + 2 && (f.st === 'rec' || f.st === 'stun') && c.st === 'idle') { aimAt(f); mouse.lp = true; return; }
    go(home[0], home[1]); aimAt(f); return;
  }
  aimAt(f);
  if (bd > reach) { if (!(f.st === 'wind' && bd < reachOf(f) + 14)) go(f.x, f.y); return; }
  // in reach: strike when it is open (in its recovery, stunned, or not coming at you); else wait for it with the guard up
  if (c.st === 'idle' && c.cd <= 0 && (FB.rash || open(f) || !reads(f))) mouse.lp = true; else if (!open(f) && reads(f) && c.stam > 1 && c.st !== 'wind') mouse.r = true;   // (a dart misread: a swing into it, not the guard)
};
// a fight: up to most ticks; returns what happened
FB.run = function (mode, most, home, done) {
  const c = HU.cmd, hp0 = c.hp; let t = 0, low = c.hp;
  for (; t < most; t++) { FB.step(mode, home); tick(); pressed.Space = false; low = Math.min(low, c.hp); if (!hAlive(c) || (done && done())) break; }
  mouse.lp = mouse.r = mouse.l = false; keys.KeyW = keys.KeyA = keys.KeyS = keys.KeyD = false;
  return { t, hp: Math.round(c.hp), maxhp: c.maxhp, left: +(c.hp / c.maxhp).toFixed(2), low: Math.round(low), down: !hAlive(c) || HWD.fall !== 0 };
};
