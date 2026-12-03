// ============================================================
//  THE REACH OF HOME: how far out a place is, the one ruler every part of the game measures by.
//  Home is warm; the farther from the fire, the colder, the darker and the older the land (and in the other worlds,
//  the farther from the rift). Functions only: nothing here runs when the game loads.
//
//  Numbers kept for the v3 update ("Further Out"), so no two parts take the same one:
//    salts        structures and lore 8200-8299; the other worlds 8300-8399; danger 8400-8449
//    tiles        structures 97-99 (RINGSTONE, RIVETSTONE, SEALSTONE); the other worlds 220-224 (PALEROOT, FALLENGLASS,
//                 ROOTDOOR, PRISMDOOR, FROZENSUN); nobody takes 55, 71, 126-129, 218-219 or 225 and up
//    save fields  WORLD.dimv (the other worlds), cairn (danger); everything else rides in G.flags and G.curios
//    item ids     weapons: warden_oath, first_hammer, bellows_hook, lensfang, ringbreaker
//                 structures: cradle_ash, ring_rivet, warden_seal, arc_compass, unmade_key, cold_coal
//                 the other worlds: pale_root, fallen_glass
//    loot keys    weapons: arms_mid, arms_far, skyarms7, relic_bellows_hook, relic_lensfang, relic_ringbreaker
//                 structures: cradle_old, flue, arc, barrow, barrowlord, barrowlord2, coldforge, forgevault, pit
//                 the other worlds: the seven *_far tables
//    recipes      RECIPES.length is 582 before the update and 586 after; 0-581 keep their 'out' for ever (saves point at
//                 them by number); appended: 582-583 structures (torch, arc_compass), 584-585 the other worlds (rootkey,
//                 prismkey). A recipe to retire gets hide: true where it stands
//    the land     a world made today is land 7 (LAND7(), 3-endless.js); lands 1-6 stay tile for tile and chest for chest
//                 (tests/world/old_lands_hold.py). New generation only in land 7, or in the other worlds behind DV1()
// ============================================================
// the bands of home ground, in tiles from the fire: Hearth, Near, Edge, Far, Old (and 12000, where the scale tops out)
const ZONE_D = [200, 900, 2500, 6000, 12000];
// tiles from the fire; a finite world narrower than the endless one is stretched so its edge is 3000 out
function reachD(tx) { const d = abs(tx - SPAWN_X); return !WORLD.endless && WW < EW ? d * 3000 / (WW / 2) : d; }
// 0 Hearth, 1 Near, 2 Edge, 3 Far, 4 Old
function zoneOf(tx) { const d = reachD(tx); let z = 0; while (z < 4 && d >= ZONE_D[z]) z++; return z; }
// the distance as a smooth 0-4: 0 at the Hearth's edge, 1 at the Edge's start, 2 at the Far's, 3 at the Old's, 4 at 12000
function dzDist(tx) {
  const d = reachD(tx); if (d <= ZONE_D[0]) return 0; if (d >= ZONE_D[4]) return 4;
  let z = 0; while (d >= ZONE_D[z + 1]) z++; return z + (d - ZONE_D[z]) / (ZONE_D[z + 1] - ZONE_D[z]);
}
// in another world: 0 by the rift, 1 from 1560 tiles out
function dimK(tx) { return clamp((abs(tx - X0) - 60) / 1500, 0, 1); }
// story-only behaviour is off in the arenas, the Wilds and Free Forge
function V3OFF() { return !!(WORLD.arena || wildOn() || WORLD.mode === 1); }
// whether another world (this one by default) is made as version 1: WORLD.dimv holds one digit per world
function DV1(d = DIM) { return !!d && String(WORLD.dimv || '')[d] === '1'; }
// how much of your own glow you keep: the dark of far places, the hole that breathes, a guardian's hazard
function v3LightK() { return dangerLightK() * loreLightK() * hazLightK(); }
