// ============================================================
//  THE HEARTH: the right tool in every hand (wish list of 2026-12-27, batch G).
//  The yards' people worked with what the old game had lying about: a farmer swung a stone spade over the head (a club,
//  to look at), a sawyer sawed with an axe, and the smith, the mason and the builders shared one stone maul. Each trade
//  has its own now, drawn here and held as any tool is (07-fighters drawRig: a picture lying along its handle, the grip
//  at its left end):
//    the farmer      a hoe: a long handle and a blade set across its end, brought down into the row and drawn back
//    the sawyer      a handsaw, pushed and pulled (the log is the mill's own, on its trestles)
//    the smith       a short iron hammer over the anvil
//    the mason       a wooden mallet, and a chisel held to the block with the other hand
//    the builders    a carpenter's hammer (and whoever mends a gate)
//  The woodcutters keep their axes and the quarrymen and miners their picks. 5-folk.js asks HACT for an act before its
//  own older ways of drawing one, so the entries below are what is drawn; in a friend's game too, since what someone is
//  at is told by its name (98-together.js). Nothing here is saved, and nothing is a thing that can be owned or carried.
// ============================================================
const HHELD = {};
function hToolLooks() {
  const W = HPAL.wood, I = HPAL.iron;
  HHELD.hoe = { held: spr(['hhhhhhhhhhhhM', '...........MM', '..........mMM', '..........mMM', '..........mm.'], { h: W[4], m: I[4], M: I[2] }), grip: [1, 0] };
  HHELD.saw = { held: spr(['hh..........', 'hHmmmmmmmmm.', 'hHmmmmmmmmmm', 'hh.M.M.M.M.M'], { h: W[2], H: W[4], m: I[5], M: I[3] }), grip: [1, 2] };
  HHELD.sledge = { held: spr(['......MMM', '......MMm', 'hhhhhhMMm', '......MMm', '......MMM'], { h: W[4], m: I[4], M: I[2] }), grip: [1, 2] };
  HHELD.mallet = { held: spr(['.....WWWW', '.....WwwW', 'hhhhhWwwW', '.....WwwW', '.....WWWW'], { h: W[3], w: W[5], W: W[2] }), grip: [1, 2] };
  HHELD.hammer = { held: spr(['......mM.', '......MMM', 'hhhhhhMMM', '......M..'], { h: W[4], m: I[5], M: I[3] }), grip: [1, 2] };
}
// the mason's block, and the chisel held to it with the off hand (the mallet comes down on its head)
function hPropChisel(c, P) {
  hPropBlock(c); const h = hTLHand(P, false), x = round(h[0]), y = round(h[1]);
  c.fillStyle = HPAL.iron[4]; c.fillRect(x, y - 1, 1, 1); c.fillRect(x + 1, y, 1, 1); c.fillStyle = HPAL.iron[2]; c.fillRect(x + 2, y + 1, 1, 1);
}
Object.assign(HACT, {
  // down into the row, and drawn back toward the feet: the blade is set across the handle's end, on the side of whoever holds it
  hoe: { pose(P, t) { const u = (t % 56) / 56, d = ease.out3(min(1, u * 1.6)); P.wAng = lerp(-1.7, 1.2, d); P.armA = P.wAng * .78; P.armExt = u > .62 ? lerp(1, .78, (u - .62) / .38) : 1; P.armB = P.armA + .3; P.armBext = .85; P.lean = .22 + d * .1; P.crouch = d * 1.5; return HHELD.hoe; } },
  // the saw goes away and comes back along its own length, the shoulder behind it
  saw: { pose(P, t) { const s = sin(t * .22); P.wAng = .34; P.wOff = s * 2; P.armA = .62; P.armExt = .72 + s * .2; P.armB = 1.05; P.armBext = .7; P.lean = .2 + s * .05; P.crouch = 1; return HHELD.saw; } },
  smith: { pose(P, t) { const u = (t % 52) / 52; P.wAng = lerp(-2.4, .7, ease.out3(u)); P.armA = P.wAng; P.armExt = .9; P.armB = .9; P.armBext = .7; P.lean = .2; return HHELD.sledge; }, prop: HPROP.smith },
  chisel: { pose(P, t) { const u = (t % 26) / 26; P.wAng = lerp(-1.4, .7, ease.out3(u)); P.armA = P.wAng; P.armExt = .9; P.armB = .95; P.armBext = .78; P.lean = .2; P.crouch = 3; return HHELD.mallet; }, prop: hPropChisel },
  build: { pose(P, t) { const u = (t % 40) / 40; P.wAng = lerp(-2.6, .9, ease.out3(u)); P.armA = P.wAng; P.armExt = 1; P.lean = .12; return HHELD.hammer; } },
  mend: { pose(P, t) { const u = (t % 34) / 34; P.wAng = lerp(-2.5, .3, ease.out3(u)); P.armA = P.wAng; P.armExt = 1; P.lean = .1; return HHELD.hammer; } }
});
