// ============================================================
// THE HEARTH: the warden's own (brief phase 3: 3.2, 3.3). Breath that never takes the fight out of your hands, a stone
// always to hand for whatever stands off out of reach, wounds that mend where you can see how fast and why, and the
// salves counted beside your health, flashing when a fight starts with none.
// The numbers are BALANCE_CONFIG.combat.breath, combat.stone, combat.shield and night.warm
// ============================================================

SFX.toss = () => { noise(.13, .12, 700, 1500, 1.4); noise(.08, .065, 1100, 600, 2.5, 'bandpass', .04); };   // (a stone thrown: the swish of the arm, and the stone through the air)

// ---------------- breath ----------------
// out of breath with the guard up: it still goes up, weakly (12-units.js hHit lets combat.breath.weak of a blow through
// it, and it parries nothing). Said once a while, over you, and the breath bar flashes
function hBreathOut(u) {
  if (!u.guard || u.stam > 1) return; HFEEL.noBreath = G.time;
  if (HWD.weakT === undefined || HU.t - HWD.weakT > 150) { HWD.weakT = HU.t; hPopAt(u.x, u.y - 28, 'NO BREATH: A WEAK GUARD', '#ff9a8a'); }
}
// what a blow taken on the guard costs in breath: a heavy one on a shield never takes the last of it, if there was more
// than combat.shield.heavy (the first never empties the bar)
function hGuardCost(v, K) {
  const B = BALANCE_CONFIG.combat, had = v.stam; let s = max(0, had - (K.heavy ? 34 : 16) * (v.wsh ? B.shield.guard : 1));
  if (v.wsh && K.heavy && had > B.shield.heavy) s = max(s, B.shield.heavy);
  v.stam = s; if (v === HU.cmd && s <= 1 && had > 1) HFEEL.noBreath = G.time;
}

// ---------------- a stone to hand ----------------
// key 5 (STONE on a phone; 1 to 4 and 0 choose squads): thrown at the foe nearest where you look, or, with nobody there, at the nearest in front
// of you, within combat.stone.range. One every combat.stone.cd ticks. It does little, but it reaches: a bowman
// drawing on you is put off his shot (12-units.js hHit, K.stone), and a runner can be finished
const HSTONE = { t: -1e9, deny: -1e9 };
const hStoneCd = () => max(0, BALANCE_CONFIG.combat.stone.cd - (HU.t - HSTONE.t));
function hStoneKit() { const S = BALANCE_CONFIG.combat.stone; return { shot: S.shot, dmg: S.dmg, kb: S.kb, proj: 'stone', snd: 'toss', stone: 1 }; }
function hStoneAt(u) {
  const S = BALANCE_CONFIG.combat.stone, look = !mobileDevice, aim = u.aim === undefined ? u.ang : u.aim; let best = null, bs = 1e9;
  hNear(u.x, u.y, S.range, o => {
    if (!hAlive(o) || o.team === u.team || o.prey || o.hid) return; const d = hDist(u, o); if (d > S.range || !hHostile(u, o, d)) return;
    const m = look ? hypot(o.x - TOWN.mx, o.y - TOWN.my) : 1e9, da = abs(atan2(sin(atan2(o.y - u.y, o.x - u.x) - aim), cos(atan2(o.y - u.y, o.x - u.x) - aim)));
    const s = m < S.pick ? m : 1000 + d * (1 + da * 1.5); if (s < bs) { bs = s; best = o; }
  });
  return best;
}
function hThrowStone() {
  const u = HU.cmd, S = BALANCE_CONFIG.combat.stone; if (!u || !hAlive(u) || u.st === 'down') return false;
  if (hStoneCd() > 0) { if (HU.t - HSTONE.deny > 20) { HSTONE.deny = HU.t; sfx('deny'); } return false; }
  if (u.st !== 'idle' && u.st !== 'rec') return false;   // (in the middle of a blow, or a roll: not now)
  const t = hStoneAt(u), K = hStoneKit(), n = HU.projs.length;
  if (t) { u.ang = atan2(t.y - u.y, t.x - u.x); if (mobileDevice) u.aim = u.ang; hShoot(u, t, K); }
  else { const a = u.aim === undefined ? u.ang : u.aim, d = mobileDevice ? S.range * .55 : clamp(hypot(TOWN.mx - u.x, TOWN.my - u.y), 30, S.range); hShootAt(u, u.x + cos(a) * d, u.y + sin(a) * d, K, null); }
  for (let i = n; i < HU.projs.length; i++) HU.projs[i].dmg = S.dmg;   // (a stone is a stone, whatever is in your other hand)
  HSTONE.t = HU.t; u.st = 'rec'; u.stT = S.rec; HWD.act = null; return true;
}

// ---------------- wounds that mend where you can see it ----------------
// how fast the warden mends now, in health a second, and why: the same rules that mend (15-warden.js, the fire and
// away from it; 49-wayside.js hWayRest, a lit waystone; 47-freeform.js, a wayfire). Null at full health
function hMendNow() {
  const u = HU.cmd, S = HS; if (!u || !S || u.hp >= u.maxhp || u.st === 'down') return null;
  if (HWD.danger) return { r: 0, why: 'in a fight: no mending', col: '#ff9a8a' };
  const Wm = BALANCE_CONFIG.night.warm, T = BALANCE_CONFIG.travel.stone, since = HU.t - (u.hurtT | 0); let r = 0, why = '', best = 0;
  const add = (v, w) => { r += v; if (v > best) { best = v; why = w; } };
  if (since > 120 && HWAY.kept && HC.way && HC.way.stones.some(s => HS.way.lit[s.reg] && hypot(s.x - u.x, s.y + 12 - u.y) <= T.rest)) add(T.heal, 'by the waystone');
  { const k = BALANCE_CONFIG.build.wayfire.heal; for (const key in S.lots) { const L = S.lots[key]; if (L.k === 'campfire' && L.lv >= 1 && L.x !== undefined && abs(u.x - L.x) < 40 && abs(u.y - L.y) < 28) { add(k, 'by the wayfire'); break; } } }
  if (since > 240) { const home = hAtHome(u.x) && abs(u.y - 184) < 120 && S.fire, k = home ? Wm.hp : u.hp < u.maxhp * .5 ? Wm.away : Wm.whole; add(k * 60 / Wm.every, home ? 'resting by the fire' : 'out of a fight'); }
  else if (!r) return { r: 0, why: 'struck: mending in ' + ceil((241 - since) / 60) + 's', col: '#b9bdd0' };
  return { r, why, col: '#7ddc6f' };
}
// the line under the health bar: how you mend, or that you are out of salves just as a fight starts
function hMendLine() {
  const g = HS.gear; if (HWD.noSalveT !== undefined && HU.t - HWD.noSalveT < BALANCE_CONFIG.combat.breath.flash) return { s: 'no salves left', col: '#ff6b6b', blink: 1 };
  const M = hMendNow(); if (!M) return null; return { s: M.why + (M.r > 0 ? ' +' + (M.r >= 10 ? round(M.r) : r1(M.r)) + '/s' : ''), col: M.col };
}
// a fight has just started, and there is no salve left to take into it (the warden's tick asks, as the danger begins)
function hFightStarts() { const g = HS.gear; if (HS.fire && !g.salve) { HWD.noSalveT = HU.t; sfx('deny'); } }
