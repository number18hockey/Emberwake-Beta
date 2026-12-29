// ============================================================
//  THE HEARTH: what the night did to the store, said in the morning (brief 8.9).
//  From dusk to dawn every change to the store is counted by where it came from: the town's new tier and a deed, each by
//  its name; the fire's wood; what was eaten; the folk's work; what the light reached (a fire raised clears what lay in
//  its new reach); a raid; squads sent out, home with what they took; the realm's carts; the outposts; the town's other
//  doings; and what you did yourself. At the first look after dawn, if the night brought more than the usual (a tier, a
//  deed, the light's reach, a raid, squads home, the realm's carts), one card through the one queue (68-messages.js
//  hTell) says it, a line for each kind of goods that changed, its parts adding up to the change the store shows:
//  "Overnight: +45 wood (hamlet +40, five souls +20, the fire -15)". The count is not kept in the save: a night begun
//  before a load is counted from the load.
//    hOvnNote   a change to the store, and where it came from     hOvnRun   a piece of the tick, counted as one source
//    hOvnTick   a tick: the count opened at dusk, shut at dawn; the card at the first look after
//    hOvnLines  the card's lines, [words, colour] (null: nothing but the usual)
//  The numbers: BALANCE_CONFIG.told.morning
// ============================================================
// on: the night is being counted. s0: the store at dusk. by: for each kind of goods, how much each source changed it.
// noted: how much of each the sources have so far (a piece of the tick counts only what is left over: hOvnRun).
// card: the lines waiting for the first look after dawn, at: when that look began
const HOVN = { on: 0, s0: {}, by: {}, noted: {}, card: null, at: -1 };
// (what every night brings: no card for these alone)
const HOVN_USUAL = ['the fire', 'meals', "the folk's work", 'you', 'the town', 'the outposts'];
function hOvnNote(r, n, src) { const O = HOVN; if (!O.on || !n || !O.by[r]) return; const B = O.by[r]; B[src] = (B[src] || 0) + n; O.noted[r] += n; }
// (what fn does to the store, less what was noted inside it under its own name, is src's)
function hOvnRun(src, fn) {
  const O = HOVN, S = HS; if (!O.on || !S) return fn();
  const a = HRES.map(r => S.stock[r] - O.noted[r]), v = fn(); if (HS !== S || !O.on) return v;
  HRES.forEach((r, i) => { const d = S.stock[r] - O.noted[r] - a[i]; if (abs(d) > 1e-9) hOvnNote(r, d, src); });
  return v;
}
// each tick, before the town's (1-hearth.js hearthStep)
function hOvnTick() {
  const S = HS, O = HOVN, M = BALANCE_CONFIG.told.morning; if (O.w !== WORLD.id) { O.w = WORLD.id; O.on = 0; O.card = null; O.at = -1; }   // (w: the town it was counted in. The store of another says nothing of this one's night)
  if (!S || !S.fire) { O.on = 0; O.card = null; return; }
  const night = G.dn <= M.dusk;
  if (night && !O.on) { O.on = 1; O.card = null; O.at = -1; for (const r of HRES) { O.s0[r] = S.stock[r]; O.by[r] = {}; O.noted[r] = 0; } }
  else if (!night && O.on) { O.card = hOvnLines(); O.on = 0; O.at = -1; }
  if (!O.card || night) return;
  // (the first look after dawn: not resting, no page or question open, nothing of the warden's own going on; then a moment)
  if (hResting() || UI.open || G.dialog || TOWN.ask || !hMsgCalm() || !HU.cmd) { O.at = -1; return; }
  if (O.at < 0) O.at = TOWN.t; else if (TOWN.t - O.at >= M.wait) { hTell('MORNING', '#ffd35a', O.card, 0, { ic: HUI_IC.sun }); O.card = null; }
}
// the card's lines: a kind of goods to a line, what the store shows it gained or lost overnight, and each source's part,
// in whole numbers that add up to it (each part rounded, and what that leaves over put on the parts nearest the next
// whole one); a new tier, a deed, a raid first. Whatever changed the store that no source counted was your own doing
// (between the ticks: what you paid for, traded or put in)
function hOvnLines() {
  const S = HS, O = HOVN, U = HOVN_USUAL, out = []; let odd = false;
  for (const r of HRES) {
    const B = O.by[r]; if (!B) continue; const rest = S.stock[r] - O.s0[r] - O.noted[r]; if (abs(rest) > 1e-6) B.you = (B.you || 0) + rest;
    const P = Object.keys(B).map(k => [k, B[k]]), tot = floor(S.stock[r] + 1e-6) - floor(O.s0[r] + 1e-6); if (!P.length) continue;
    const q = P.map(p => round(p[1])); let left = tot - q.reduce((a, b) => a + b, 0);
    const ord = P.map((p, i) => i).sort((i, j) => left > 0 ? (P[j][1] - q[j]) - (P[i][1] - q[i]) : (P[i][1] - q[i]) - (P[j][1] - q[j]));
    for (let k = 0; left; k = (k + 1) % ord.length) { const s = left > 0 ? 1 : -1; q[ord[k]] += s; left -= s; }
    const parts = P.map((p, i) => [p[0], q[i]]).filter(p => p[1]); if (!parts.length) continue;
    if (parts.some(p => !U.includes(p[0]))) odd = true;
    parts.sort((a, b) => (U.includes(a[0]) ? 1 : 0) - (U.includes(b[0]) ? 1 : 0) || abs(b[1]) - abs(a[1]));
    const sg = n => (n < 0 ? '-' : '+') + abs(n);
    out.push([(out.length ? '' : 'Overnight: ') + (tot < 0 ? '-' : '+') + hResN(abs(tot), r) + ' (' + parts.map(p => p[0] + ' ' + sg(p[1])).join(', ') + ')', '#e9dcc0']);
  }
  return odd && out.length ? out : null;
}
