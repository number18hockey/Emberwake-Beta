// ================================================================
//  Emberwake — the Hearth: blows you can read, and what works together
//
//  1. Telegraphs. A foe's blow is marked on the ground while it winds up: a cone for a cut, swept as wide and as far
//     as the blow will reach (hStrike's own reach and arc), a lane for a thrust or a lunge, filling as the moment
//     comes; a heavy blow winds up a little longer, so that it can be read and got out of. A charge is a lane from
//     the one charging to the one charged. Set pieces (a captain's sweep, a war cry: 51-siege.js) put down marks of
//     their own (HCOMBO.marks), and what is inside one when it fills takes it.
//  2. What works together (spell and weapon):
//       IGNITION  a foe cursed (hex) or soaked in pitch, set alight, goes up: a burst on them and fire on all about
//                 them (and the curse or the pitch is burnt off). Pitch: what WITCH-FIRE OIL leaves on what your
//                 blades strike (and a heavy blow of theirs sets it alight). Fire: an ember bolt, burning ground, a
//                 fire pot, a torch, a kaun-rune blade.
//       SHATTER   a foe chilled (Rime Nova, Bane, an isa-rune blade) and struck by a heavy blow (an axe, a maul, the
//                 third blow of your string) breaks: far more harm, and they reel.
//  3. A shield in your hand: your guard holds longer (it costs less breath), and an arrow from in front is often
//     taken on it even when you are not guarding.
//  Hooks: 12-units.js (hAttack: the wind-up; hHit: shatter, the shield), 28-witch.js (hStatus: ignition; the oil:
//  pitch; hStatusTick: hComboTick), 15-warden.js (hCmdGear: the shield), 14-view.js (the marks, and pitch on bodies).
//  Its numbers: BALANCE_CONFIG.combat.
// ================================================================
'use strict';

const HCOMBO = { ig: [], marks: [], mid: 0, n: { ignite: 0, shatter: 0 } };
function hComboBegin() { HCOMBO.ig.length = 0; HCOMBO.marks.length = 0; }

// ---------------- ignition ----------------
// (from hStatus, when something is newly set alight: what goes up is done on the next tick, not inside the blow)
function hComboFire(u, by) {
  const s = u.ws, t = HU.t; if (!s || !(s.hex > t || s.pitch > t) || (s.igT | 0) > t) return;
  s.igT = t + BALANCE_CONFIG.combat.ignite.again; HCOMBO.ig.push([u, by || null]);
}
function hIgnite(u, by) {
  const B = BALANCE_CONFIG.combat.ignite, s = u.ws || (u.ws = {}); if (!hAlive(u)) return;
  s.hex = 0; s.pitch = 0; HCOMBO.n.ignite++;
  if (u.onScreen) { hFx('burst', u.x, u.y - 4, { life: 24 }); hFx('ring', u.x, u.y - 8, { life: 20, r: B.r * .8, col: '#ff8a3d' }); sfx('boom', 60); sfx('fire', 60); G.shake = max(G.shake, 2.5); hPopAt(u.x, u.y - 34, 'IGNITED', '#ffb04a', { big: 1 }); }
  const team = by ? by.team : u.team === 0 ? 1 : 0;
  hNear(u.x, u.y, B.r + 10, o => { if (o === u || !hAlive(o) || o.team === team || hypot(o.x - u.x, o.y - u.y) > B.r) return; hStatus(o, 'burn', B.burn, by, { bd: 3 }); if (!o.calm) o.mor -= 8; });
  hStatus(u, 'burn', B.burn, by, { bd: 4 }); u.mor -= 14;
  hWound(u, B.dmg + u.maxhp * B.pct, by, 'fire');
}

// ---------------- shatter ----------------
// (from hHit, for a blow not blocked: the harm it does, made more)
function hShatter(a, v, dmg) {
  const B = BALANCE_CONFIG.combat.shatter, s = v.ws; s.chill = 0; v.lame = HU.t; HCOMBO.n.shatter++;
  if (v.st !== 'down') { v.st = 'stun'; v.stT = v.mass > 1.6 ? B.big : B.stun; }
  if (v.onScreen) { hFx('ring', v.x, v.y - 10, { life: 16, r: 18, col: '#bfe8ff' }); for (let i = 0; i < 5; i++) hFx('hit', v.x, v.y - 10, { life: 10, a: i * 1.26, col: '#cfeeff' }); sfx('shatter', 60); hPopAt(v.x, v.y - 34, 'SHATTER', '#bfe8ff', { big: 1 }); }
  return dmg * B.mul;
}

// ---------------- set-piece marks ----------------
// { k: 'cone' | 'lane' | 'ring', x, y, a, r, arc (cone), w (lane), t: ticks until it lands, T, team, col, on(m); by: whose it
// is (gone with them), keep(m): while it holds (broken off when it does not) }
function hMark(m) { m.id = ++HCOMBO.mid; m.T = m.t; HCOMBO.marks.push(m); return m; }
// whether a point is inside a mark
function hMarkIn(m, x, y, pad = 0) {
  const dx = x - m.x, dy = y - m.y, d = hypot(dx, dy);
  if (m.k === 'ring') return d < m.r + pad;
  let da = atan2(dy, dx) - m.a; da = atan2(sin(da), cos(da));
  if (m.k === 'cone') return d < m.r + pad && abs(da) < m.arc + (d < 10 ? .6 : 0);
  const f = d * cos(da), sd = abs(d * sin(da)); return f > -6 && f < m.r + pad && sd < m.w / 2 + pad;
}
// everyone not of its side who is inside it
function hMarkHits(m, fn) { hNear(m.x, m.y, m.r + 20, o => { if (!hAlive(o) || o.team === m.team || !hMarkIn(m, o.x, o.y, o.r || 0)) return; fn(o); }); }

function hComboTick() {
  const q = HCOMBO.ig; if (q.length) { const L = q.splice(0); for (const [u, by] of L) hIgnite(u, by); }
  const M = HCOMBO.marks; for (let i = M.length - 1; i >= 0; i--) { const m = M[i]; if ((m.by && !hAlive(m.by)) || (m.keep && !m.keep(m))) { M.splice(i, 1); continue; } if (--m.t <= 0) { M.splice(i, 1); if (m.on) m.on(m); } }
}

// ---------------- drawing ----------------
// on the ground, under everyone (14-view.js, after the witch's marks)
// a captain's great blow, drawn again over everything that lies or stands in the yard, so the bodies of a long fight do not
// hide it (3.5. 14-view.js calls it after the figures)
function hTeleOver(c, al) { const T = BALANCE_CONFIG.combat.tele; for (const m of HCOMBO.marks) if (m.by && m.by.boss) hTeleShape(c, m.k, m.x, m.y, m.a || 0, m.r, m.arc || 1, m.w || 16, clamp(1 - m.t / max(1, m.T), 0, 1), m.col || T.heavyCol, T.alpha * .7); c.globalAlpha = 1; }
function hTeleMarks(c, al) {
  const T = BALANCE_CONFIG.combat.tele, t = HU.t; HCOMBO.al = al;
  for (const u of HU.list) {
    if (!u.onScreen || u.team === 0 || !hAlive(u)) continue; const K = HKIT[u.kit]; if (!K || K.range) continue;
    const x = lerp(u.px, u.x, al), y = lerp(u.py, u.y, al);
    if (u.st === 'wind' && (u.windT | 0) >= T.min && !u.setp) {
      const k = clamp(1 - u.stT / max(1, u.windT), 0, 1), R = K.reach + (K.lunge ? K.lunge * 3 : 0) + (u.rch || 0) + 4;
      hTeleShape(c, K.lunge || K.arc < .5 ? 'lane' : 'cone', x, y, u.aa, R, K.arc, K.lunge ? 10 : 7, k, K.heavy ? T.heavyCol : T.col, T.alpha * (K.heavy ? 1 : .8));
    } else if (u.charging && u.tgt && hAlive(u.tgt) && u.tgt.team === 0) {
      const tx = lerp(u.tgt.px, u.tgt.x, al), ty = lerp(u.tgt.py, u.tgt.y, al), d = hypot(tx - x, ty - y); if (d < 12 || d > 190) continue;
      c.save(); c.translate(x, y); c.rotate(atan2(ty - y, tx - x)); c.globalAlpha = T.alpha * .55; c.fillStyle = T.heavyCol; c.fillRect(0, -5, d, 10);
      c.globalAlpha = .55; c.strokeStyle = T.heavyCol; c.lineWidth = 1; c.setLineDash([4, 4]); c.lineDashOffset = -t * .6; c.strokeRect(0, -5, d, 10); c.setLineDash([]); c.restore();
    }
  }
  for (const m of HCOMBO.marks) hTeleShape(c, m.k, m.x, m.y, m.a || 0, m.r, m.arc || 1, m.w || 16, clamp(1 - m.t / max(1, m.T), 0, 1), m.col || T.heavyCol, T.alpha * 1.2);
  c.globalAlpha = 1;
}
// a stronghold's yard is laid over the ground (41-castles.js), so inside its walls what is marked on the ground is drawn
// again over it, kept to the yard
function hMarksOver(c, x0, y0, x1, y1) {
  if (!HCOMBO.marks.length && !HWITCH.zones.length && !HU.list.some(u => u.st === 'wind' && u.team !== 0 && u.onScreen && u.x > x0 && u.x < x1 && u.y > y0 - 30 && u.y < y1 + 30)) return;
  c.save(); c.beginPath(); c.rect(x0, y0, x1 - x0, y1 - y0); c.clip(); hWitchMarks(c, HCOMBO.al || 1); hTeleMarks(c, HCOMBO.al || 1); c.restore(); c.globalAlpha = 1;
}
// a mark: its whole shape outlined, the part already filled (k of it) shaded; it flickers in its last moments
function hTeleShape(c, k, x, y, a, R, arc, w, f, col, al0) {
  const hot = f > .72 && ((HU.t >> 2) & 1), edge = hot ? 1 : .8; c.fillStyle = c.strokeStyle = col; c.lineWidth = hot ? 1.6 : 1.1;
  if (k === 'ring') {
    c.globalAlpha = al0 * (.3 + .7 * f); c.beginPath(); c.arc(x, y, max(2, R * f), 0, TAU); c.fill();
    c.globalAlpha = edge; c.beginPath(); c.arc(x, y, R, 0, TAU); c.stroke();
  } else if (k === 'lane') {
    c.save(); c.translate(x, y); c.rotate(a); c.globalAlpha = al0 * (.3 + .7 * f); c.fillRect(0, -w / 2, max(2, R * f), w);
    c.globalAlpha = edge; c.strokeRect(0, -w / 2, R, w); c.restore();
  } else {
    c.globalAlpha = al0 * (.3 + .7 * f); c.beginPath(); c.moveTo(x, y); c.arc(x, y, max(2, R * f), a - arc, a + arc); c.closePath(); c.fill();
    c.globalAlpha = edge; c.beginPath(); c.moveTo(x, y); c.arc(x, y, R, a - arc, a + arc); c.closePath(); c.stroke();
  }
}
// over bodies (14-view.js, with the witch's): pitch drips black from those soaked in it
function hComboOver(c, al) {
  const t = HU.t;
  for (const u of HU.list) {
    const s = u.ws; if (!s || !(s.pitch > t) || !u.onScreen || !hAlive(u)) continue; const x = lerp(u.px, u.x, al), y = lerp(u.py, u.y, al);
    c.globalAlpha = .55; c.fillStyle = '#1a1410'; c.beginPath(); c.ellipse(x, y + 1, 7, 2.5, 0, 0, TAU); c.fill();
    c.globalAlpha = .85; for (let i = 0; i < 3; i++) { const p = ((t + u.id * 7 + i * 13) % 26) / 26; c.fillRect(x - 4 + i * 4, y - 16 + p * 14, 1, 2); }
    c.globalAlpha = 1;
  }
}
