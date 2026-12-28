// ============================================================================
//  ARMS, AND WHAT THEY WEIGH. The edge on the blade in the warden's hand, and the weight of all they have on them.
//  Neither is ever said or shown in the game, and nothing looks different for it: the manual tells of both.
//    the edge    every blow of a blade that lands takes a little off it, and hacking at a gate or a wall takes more; the
//                harder the metal, the less. The harm it does falls slowly at first and faster toward the end; blunt, it
//                does arms.edge.blunt of what it did sharp. E held at the door of a forge whets it (a press there opens the forge's card: 15-warden.js). A club has no edge to lose; new
//                from the forge a blade is sharp. HS.gear.e: 1 sharp, 0 blunt
//    the weight  all that is in the pack, worn or in hand weighs something, and what of it is past arms.load.free takes a
//                little off the warden's pace (12-units.js hMove), down to a least; and the more of it, the worse a foot
//                caught on a rock (67-sway.js). What a mule at heel carries is not on their back
//  Each player's blade and load are their own (98-together.js keeps their kit). Numbers: BALANCE_CONFIG.arms.
// ============================================================================
const HARMK = () => BALANCE_CONFIG.arms;
// how much of its harm the blade in hand does, as it is now
function hEdgeK() { const E = HARMK().edge, g = HS.gear, d = 1 - g.e; return E.blows[g.w] ? 1 - (1 - E.blunt) * d * d : 1; }
// a blow of it has landed (worth n of them)
function hEdgeWear(n) { const g = HS.gear, of = HARMK().edge.blows[g.w]; if (!of || g.e <= 0) return; g.e = max(0, round((g.e - n / of) * 1e4) / 1e4); G.dirty = true; }
// whetted, at a forge's door
function hWhet() { HS.gear.e = 1; sfx('whet', 0); G.dirty = true; return false; }
// what E is for at a forge's door besides its card, with a blade in hand: held, it whets it
const hWhetAt = open => HARMK().edge.blows[HS.gear.w] ? { press: open, held: hWhet, hold: HARMK().edge.hold, holdW: 'sharpen your blade', snd: 'whet' } : null;

// how heavy all that they have on them is
function hWeight() {
  const L = HARMK().load, g = HS.gear, ex = hExtraCarry(); let w = 0, n = 0; for (const r of HRES) { const k = HS.pack[r]; if (k > 0) { n += k; w += k * L.res[r]; } }
  if (ex > 0 && n > 0) w *= max(0, n - ex) / n;
  return w + L.w[g.w] + L.a[g.a] + (g.sh ? L.sh : 0) + L.t[g.t | 0] + (g.salve | 0) * L.salve + (g.pots | 0) * L.pot + (g.lad | 0) * L.lad;
}
const hWeightFelt = () => max(0, hWeight() - HARMK().load.free);
const hWeightK = () => max(HARMK().load.least, 1 - HARMK().load.slow * hWeightFelt());   // (so much of their pace is left them)

// (one stroke of a whetstone along a blade: grit on steel, running up as it nears the point. Heard at each stroke while E is held)
Object.assign(SFX, {
  whet() { const k = .92 + Math.random() * .16; noise(.3, .085, 2300 * k, 5600 * k, 2.4, 'bandpass', 0, .07); noise(.24, .04, 900 * k, 1700 * k, 1.1, 'bandpass', .02, .06); }
});
