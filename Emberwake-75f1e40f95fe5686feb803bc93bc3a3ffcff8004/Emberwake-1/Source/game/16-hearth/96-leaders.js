// ============================================================================
//  LEADERS. A squad of two or more has someone who leads it: whoever of them has lived through the most. A plume in the
//  squad's colour on their helm, and a gold cap on their bar on the strip, say who. They lead until they die, lay down
//  arms or are sent to another squad (where the one who has lived through more leads); then, after a moment with nobody at
//  their head, the next takes it up.
//  What you order is done as you order it. A squad you have left to keep the town (AT THEIR POSTS) is its leader's to
//  command, and they weigh what comes against whoever stands with them, by the numbers the odds are reckoned from:
//    out   the better of it: out at the gate, in a wedge, before anything is broken
//    gate  the worse of it: inside the gate in line, where few can come at them at once; further in when arrows are all
//          they are getting there. Too far out as it turns, they fall back to it
//    fire  half of them gone, or far too many inside: back to the fire in good order, and a ring there with whoever else
//          is there
//    help  nothing comes their own way, and another squad is hard pressed: they run to it
//  Bowmen that stand off and shoot at them are gone for first, then whoever leads the others; else each picks their own.
//  On a quiet day their round goes out at the gate and some way down the road (43-defence.js hBeatAt).
//  Where you lead them or have put them, a leader only sees to how they stand (if you have not chosen a formation), and
//  to whom they strike first. And with one at their head the badly hurt step back whatever their drill (16-squads.js),
//  hearts hold better (12-units.js: q.cap), and an errand of the war table goes a little better (18-wartable.js).
//  In the save a mark on the soldier's row (a.ld: 6-army.js). Numbers: BALANCE_CONFIG.army.lead.
// ============================================================================
const HLEAD = () => BALANCE_CONFIG.army.lead;
const HLEAD_SAY = {
  out: ['With me! At them!', 'Out at them, all together!', 'Wedge! On me!'], gate: ['Hold the gate! Let them come to us!', 'In line! Nobody goes out!'], back: ['Back to the gate! Keep together!'],
  fire: ['Back to the fire! Keep together!', 'To the fire! Shoulder to shoulder!'], ring: ['A ring! Backs together!'], bows: ['Their bowmen first!'], cap: ['Bring down the one who leads them!'], lead: ['On me!', 'I have them. On me!'], deep: ['Out of their arrows! Further in!']
};
const hLeadOf = i => HS.army.find(a => a.ld && a.sq === i) || null;   // (who leads squad i, wherever they are now)
const hLedBy = q => q && q.led && hAlive(q.led) && !(q.led.flee > 0) && q.led.sq === q ? q.led : null;   // (the leader's figure, while they stand with it)
const hLeadSay = (u, k, s) => hBark(u, s || fpick(HLEAD_SAY[k]), '#ffd35a');
// who of these would lead: whoever has lived through the most, then the longest under arms, then the first who came
const hLeadNext = L => L.slice().sort((a, b) => b.xp - a.xp || a.day - b.day || a.id - b.id)[0];
// a few times a second: who leads each squad (6-army.js hArmyTick). On the squad, none of it kept: led, their figure; ldN,
// the name of whoever led last; ldT, since when nobody does
function hLeadTick() {
  if (HU.t % 10) return; const S = HS, K = HLEAD();
  for (let i = 0; i < 3; i++) {
    const q = HARMY.q[i], L = S.army.filter(a => a.sq === i && !(a.tr > 0)), on = L.filter(a => a.ld); let l = on[0] || null;
    if (on.length > 1 || l && L.length > 1 && l.n !== q.ldN && HARMY.t >= 60) { l = hLeadNext(on.length > 1 ? on : L.filter(a => a === l || a.u && hAlive(a.u))); l.ld = 1; for (const a of on) if (a !== l) a.ld = 0; }   // (two squads put together, or a leader sent to another: to one who stood there alone too. Not in a town just opened: whoever led leads)
    if (l) { q.ldN = l.n; q.ldT = 0; }
    else if (q.ldN && !q.ldT) {   // (gone this moment: dead, home, or in another squad)
      q.ldT = HU.t; if (S.fallen.some(f => f[0] === q.ldN)) for (const u of q.units) u.mor = max(0, u.mor - K.loss);
    } else if (L.length > 1 && (!q.ldT || HU.t - q.ldT >= K.gap) && !S.missions.some(M => M.res && M.res.lost && M.res.lost.includes(q.ldN))) {   // (one lost on an errand: not before the party is home to tell it, 18-wartable.js)
      const F = L.filter(a => a.u && hAlive(a.u)); l = hLeadNext(F.length ? F : L); l.ld = 1; const was = q.ldN && S.fallen.some(f => f[0] === q.ldN) ? q.ldN : ''; q.ldN = l.n; q.ldT = 0;
      (HARMY.t < 60 ? hLog : hSay)(l.n + (was ? ' takes up the lead of Squad ' + HSQ[i].n + ' in place of ' + was + '.' : ' leads Squad ' + HSQ[i].n + '.'), '#ffd35a'); if (l.u && hAlive(l.u)) hLeadSay(l.u, 'lead'); G.dirty = true;   // (whoever stands on the field first; those abed or away only if nobody does. A town just opened has no news in it)
    }
    q.led = q.cap = l && l.u && hAlive(l.u) ? l.u : null;
  }
}
// what is about a point and means them harm, and what stands with them, as the odds weigh both (66-odds.js). r: how many
// times theirs ours is; round: no way out of it is wider than a half turn. but: a squad of yours left out of the count
function hLeadWeigh(q, x, y, R, but) {
  const me = q.units.find(hAlive), W = { us: 0, foe: 0, n: 0, r: 9, bow: null, cap: null, round: 0 }, A = []; let bd = 1e9; if (!me) return W;
  hNear(x, y, R, o => {
    if (!hAlive(o) || o.flee > 0 || o.rout) return; const d = hypot(o.x - x, o.y - y); if (d > R) return;   // (rout: one who runs for good harms nobody any more: 7-raids.js hRout)
    if (o.team === 0) { if (but && o.sq === but) return; W.us += hUnitPow(o) * (o === HU.cmd ? HODDS().you : 1); return; } if (o.calm || o.prey || o.onlineRemote || !hHostile(me, o, d)) return;
    W.foe += hUnitPow(o); W.n++; if (d < 100) A.push(atan2(o.y - y, o.x - x)); if (HKIT[o.kit].range && d < bd) { bd = d; W.bow = o; } if (o.cap && d < 220) W.cap = o;
  });
  if (W.foe > 0) W.r = W.us / W.foe;
  if (A.length > 2) { A.sort((a, b) => a - b); let g = A[0] + TAU - A[A.length - 1]; for (let k = 1; k < A.length; k++) g = max(g, A[k] - A[k - 1]); W.round = g < 3.5 ? 1 : 0; }
  return W;
}
const hLeadForm = (q, f) => { if (q.form !== f) { q.form = f; q.key = ''; } };
// whom to strike first, looked at now and then: a bowman who stands off and shoots at them, then whoever leads the others
function hLeadMark(q, u, M, W) {
  if (HU.t < (M.mk | 0)) return; if (M.mkU && q.tgt === M.mkU) { q.tgt = null; M.mkU = null; }   // (long enough at that one)
  if (hAlive(q.tgt)) return; const b = q.arrT > HU.t && W.bow && hypot(W.bow.x - q.cx, W.bow.y - q.cy) < HLEAD().bows ? W.bow : null, o = b || (W.r >= 1 ? W.cap : null); if (!o) return;
  q.tgt = M.mkU = o; M.mk = HU.t + 300; if (M.mkS !== o) { M.mkS = o; hLeadSay(u, b ? 'bows' : 'cap'); }
}
// is anything of a raid still bound for this squad's own gate: a band on its way there, or anyone of it still about on that side
const hLeadBound = i => { const R = HS.raid, sd = i ? 1 : -1; return !!(i < 2 && R && R.st !== 'end' && !R.leaving && !R.routed && R.groups && (R.groups.some(g => g.side === sd && g.st === 'march') || (R.units || []).some(u => hAlive(u) && !u.rout && (u.x - hMid()) * sd > 0))); };
// another squad of the town in a fight it is losing without this one: where [x, y, which]
function hLeadTrouble(i) {
  for (let j = 0; j < 3; j++) { const o = HARMY.q[j]; if (j === i || !o || !o.n || !o.fn || o.fd > 130 || hClaimGap(o.cx, o.cy) > 160) continue; if (hLeadWeigh(o, o.cx, o.cy, 190, HARMY.q[i]).r < HLEAD().help) return [o.cx, o.cy, j]; }
  return null;
}
// a squad at its post, a few times a second (6-army.js hSquadKeep, which found the foe, and whether it is out past the
// walls). Returns 1 when it has been seen to, 0 for the old way of a squad with nobody at its head: at whatever comes near
function hLeadMind(q, i, foe, out) {
  const u = hLedBy(q); if (i > 2 || !u) { if (foe && q.mind) q.mind.seen = HU.t; return 0; }   // (what the squad was about is kept for whoever leads it next: how many they were when it began)
  const K = HLEAD(), S = HS, t = HU.t, mid = hMid(), own = S.sq[i].form, M = q.mind || (q.mind = { st: 'post', seen: -9999, n0: q.n, deep: 0, mk: 0 }), P = hPostFor(i), sg = P[0] < mid ? -1 : 1;
  if (t - M.seen > K.calm) M.n0 = max(1, q.n); if (foe) M.seen = t; M.n0 = max(M.n0, q.n);
  if (q.cry) { if (hAlive(q.cry) && q.tgt === q.cry && q.ord === 'charge') return 1; q.cry = null; }   // (a cry under a blood moon is gone to, whatever the odds: 85-moon.js hMoonCry)
  if (!foe || i === 2 && out) {
    // nothing comes at them (or only out past the walls, and they are the ones by the fire): to whoever is hard pressed, unless
    // their own gate is still to be kept
    if (M.st === 'help' && q.fn && q.fd < 170) { if (q.ord !== 'charge') { q.ord = 'charge'; q.sally = 1; q.goal = null; hLeadForm(q, own); } hLeadMark(q, u, M, hLeadWeigh(q, q.cx, q.cy, K.see)); return 1; }
    const H = hLeadBound(i) ? null : hLeadTrouble(i);
    if (H) { if (M.st !== 'help') { M.st = 'help'; hLeadSay(u, '', 'To Squad ' + HSQ[H[2]].n + '! Run!'); } if (!q.goal || hypot(q.goal[0] - H[0], q.goal[1] - H[1]) > 40) { hLeadForm(q, 'column'); hSquadGo(q, H[0], H[1], undefined, 'move'); } return 1; }
    if (!foe) {
      if (M.st === 'fire' && hRaidOn() && t - M.seen < K.calm) return 1;
      if (M.st !== 'post') { M.st = 'post'; M.deep = 0; q.tgt = null; q.sally = 0; if (q.ord !== 'move') q.ord = 'hold'; hLeadForm(q, own); } return 0;
    }
  }
  let W = hLeadWeigh(q, q.cx, q.cy, K.see); const few = q.n <= M.n0 * (1 - K.lost) + .01 && M.n0 > 1;
  if (hypot(foe.x - q.cx, foe.y - q.cy) > K.see * .8) { W = hLeadWeigh(q, foe.x, foe.y, K.see * .6, q); for (const o of q.units) if (hAlive(o)) W.us += hUnitPow(o); W.r = W.foe > 0 ? W.us / W.foe : 9; W.round = 0; }   // (a long way off: what is there, against whoever is there already and these)
  // half of them gone and the worse of it, or far too many of them inside: to the fire, and there they stand
  if (!(S.raid && S.raid.hold > 0) && (M.st === 'fire' ? W.r < K.out : W.r < (few ? K.worse : out ? 0 : K.worst))) {   // (not once it is the fire itself they hold: then at them, whatever the odds)
    const F = [mid + [-32, 32, 0][i], HPLAN.walk + [2, 2, 16][i]], a = atan2(foe.y - F[1], foe.x - F[0]);
    if (M.st !== 'fire') { M.st = 'fire'; q.tgt = null; q.sally = 0; hLeadSay(u, 'fire'); hLeadForm(q, own); hSquadGo(q, F[0], F[1], a, 'back'); }
    else if (q.ord === 'charge' || !q.goal && hypot(q.ax - F[0], q.ay - F[1]) > 30) hSquadGo(q, F[0], F[1], a, 'back'); else if (!q.goal) hLeadForm(q, 'ring');
    return 1;
  }
  // out past the walls, and not enough of them to go to it: the gate is held from inside
  if (out && W.r < K.out * (M.st === 'out' ? K.stay : 1)) {
    const arr = q.arrT > t && W.bow && !q.units.some(o => hAlive(o) && HKIT[o.kit].range); if (arr && M.st === 'gate' && !M.deep) { M.deep = K.deep; hLeadSay(u, 'deep'); }
    const x = P[0] - sg * (i < 2 ? M.deep : 0), far = hypot(q.cx - x, q.cy - P[1]);
    if (M.st !== 'gate') { hLeadSay(u, M.st === 'out' ? 'back' : 'gate'); M.st = 'gate'; q.tgt = null; q.sally = 0; hLeadForm(q, own); hSquadGo(q, x, P[1], P[2], far > 40 ? 'back' : 'move'); }
    else if (q.ord === 'charge' || !q.goal && hypot(q.ax - x, q.ay - P[1]) > 10) hSquadGo(q, x, P[1], P[2], 'move');
    if (W.round) hLeadForm(q, 'ring'); return 1;
  }
  // at them
  if (q.ord !== 'charge') { q.ord = 'charge'; q.sally = out ? 2 : 1; q.goal = null; q.path = null; q.way = null; if (out) hLeadSay(u, 'out'); else hBark(u, 'They are inside! With me!', '#ff9a8a'); hLeadForm(q, own === 'line' && q.n > 2 && q.fd > 70 ? 'wedge' : own); }
  M.st = out ? 'out' : 'in'; q.sally = out ? 2 : 1; if (!q.fn && !hAlive(q.tgt)) q.tgt = M.go = foe; else if (q.fn && M.go) { if (q.tgt === M.go) q.tgt = null; M.go = null; }   // (too far off yet to pick from: at the first of them, until they are there. One you have marked stays marked)
  hLeadMark(q, u, M, W); return 1;
}
// a squad with you, or where you put it: how it stands, unless you have chosen, and whom it strikes first
function hLeadServe(q, i) {
  const u = hLedBy(q); if (i > 2 || !u) return; const M = q.mind || (q.mind = { st: 'post', seen: -9999, n0: q.n, deep: 0, mk: 0 }); M.st = 'post';
  if (!q.fn) { if (M.mkU) { if (q.tgt === M.mkU) q.tgt = null; M.mkU = null; } if (M.own) { M.own = 0; if (q.form !== 'column') hLeadForm(q, HS.sq[i].form); } return; }
  const W = hLeadWeigh(q, q.cx, q.cy, 230); hLeadMark(q, u, M, W);
  if (HS.sq[i].form !== 'line' || q.form === 'column' || q.ord === 'flank') return;
  const sh = q.units.filter(o => o.sh > 0).length, f = W.round ? 'ring' : q.arrT > HU.t && q.fd > 110 && sh * 2 < q.n && q.ord !== 'charge' ? 'loose' : 'line'; if (f !== q.form) { if (f === 'ring') hLeadSay(u, 'ring'); hLeadForm(q, f); M.own = f === 'line' ? 0 : 1; }
}
// the plume on a leader's helm or hood, in the squad's colour (drawn in the head's frame: 1-fighters.js drawHat; the look
// says it as a number, 11 on, so that a friend's game is told it with the rest: 98-together.js)
function hPlumeHat(c, i) {
  const Q = HSQ[clamp(i | 0, 0, 2)]; c.fillStyle = Q.dk; c.fillRect(-3, -7, 5, 1); c.fillRect(-5, -8, 2, 4); c.fillStyle = Q.col; c.fillRect(-3, -9, 5, 2); c.fillRect(-4, -8, 1, 3); c.fillRect(-1, -10, 3, 1); c.fillStyle = '#fff1a8'; c.fillRect(1, -9, 1, 1);
}
