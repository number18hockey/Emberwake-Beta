// ============================================================
//  FINDS OF THE OLD PLACES (v3, structures and lore): their items, loot and recipes 576-577.
//  loreItems() runs once, right after armouryV3() (buildItems, 1-items.js).
//  The chain: an arc's rivets make the compass; the compass finds a barrow, whose seal opens the forge, which holds the
//  key; the compass also finds the pit, whose coal is for the Outside.
//  (The relic weapons warden_oath and first_hammer belong to the weapons part: a table entry whose item does not exist
//  is passed over by fillLoot, so these tables work with or without them.)
// ============================================================
function loreItems() {
  const M = (id, name, ic, pal, desc, o) => defI(id, Object.assign({ name, icon: icon(ic, pal), desc }, o));
  M('cradle_ash', "Waker's Ash", 'pile', { a: '#e6e0f0', b: '#b8b2c0', c: '#8d8794', d: '#5f5a69', e: '#ffd35a' }, 'It was someone.');
  M('ring_rivet', 'Ring Rivet', 'nug', { a: '#fff1a8', b: '#ffd35a', c: '#a8702e', d: '#5a3e1a', e: '#ff8a3d' }, 'Warm on one side only.');
  M('warden_seal', "Warden's Seal", 'charm', { a: '#c0bac8', b: '#8a8498', c: '#3f3a4c', e: '#c9a44a' }, 'A ring, with a door in it.', { type: 'util', u: 'none', stack: 1 });
  M('arc_compass', 'Arc Compass', 'compass', { a: '#ffd35a', b: '#6a4a1e', c: '#2a1c10', e: '#ff8a3d', f: '#fff1a8' }, 'It does not point north.', { type: 'util', u: 'none', stack: 1 });
  // two that are worn: TRINK gives them their tags (boons(), 5-trinkets-and-meals.js)
  Object.assign(TRINK, { unmade_key: { n: 'The Unmade Key', tags: ['unmade'], d: '' }, cold_coal: { n: 'Cold Coal', tags: ['coldcoal'], d: '' } });
  defI('unmade_key', { name: 'The Unmade Key', type: 'trinket', stack: 1, desc: 'Too large for any lock. They do not look up when you pass.',
    icon: outlined(spr(['....aaa...', '...abbba..', '...ab.ba..', '...abbba..', '....aba...', '....aba...', '....aba...', '...aaba...', '....aba...', '..aaaba...', '....aaa...'], { a: '#5a3e1a', b: '#c9a44a' })) });
  M('cold_coal', 'Cold Coal', 'rock', { a: '#5a5468', b: '#2a2436', c: '#1a1626', d: '#0c0a12', e: '#8fd0d8' }, 'It will not light. It is not dead.', { type: 'trinket', stack: 1 });
  Object.assign(LOOT_T, {
    cradle_old: [['cradle_ash', 1, 2, 4], ['bone', .7, 2, 5], ['shard', .5, 1, 2], ['scroll', .3, 1, 1], ['hollow_ash', .4, 1, 3], ['sunstone', .15, 1, 1]],
    flue: [['coal', .8, 3, 6], ['charglass', .6, 1, 2], ['slagrock', .5, 1, 3], ['cinder_gland', .4, 1, 2], ['ember_bar', .1, 1, 1]],
    arc: [['ring_rivet', 1, 1, 2], ['sunstone', .4, 1, 2], ['skyiron_bar', .3, 1, 2], ['shard', .6, 2, 4], ['scroll', .2, 1, 1], ['salve', .4, 1, 2]],
    barrow: [['bone', .8, 2, 6], ['hollow_ash', .6, 2, 4], ['iron_bar', .5, 1, 3], ['steel_bar', .25, 1, 2], ['salve', .5, 1, 2], ['poultice', .3, 1, 2], ['scroll', .25, 1, 1], ['cradle_ash', .4, 1, 2]],
    barrowlord: [['warden_oath', 1, 1, 1], ['warden_seal', 1, 1, 1], ['steel_bar', .8, 2, 3], ['salve', .6, 1, 2], ['scroll', .5, 1, 1]],
    barrowlord2: [['warden_seal', 1, 1, 1], ['steel_bar', .8, 2, 3], ['salve', .6, 1, 2], ['scroll', .5, 1, 1]],
    coldforge: [['ember_bar', .5, 1, 3], ['ancient_gear', .6, 1, 3], ['fittings', .7, 3, 6], ['chain', .5, 1, 3], ['whetstone', .6, 1, 2], ['scroll', .3, 1, 1]],
    forgevault: [['unmade_key', 1, 1, 1], ['first_hammer', 1, 1, 1], ['sunstone', 1, 2, 3], ['ancient_gear', 1, 2, 3], ['ember_bar', 1, 2, 4]],
    forgevault2: [['unmade_key', 1, 1, 1], ['sunstone', 1, 2, 3], ['ancient_gear', 1, 2, 3], ['ember_bar', 1, 2, 4]],   // (every forge but the hammer's: hammerForgeX)
    pit: [['cold_coal', 1, 1, 1], ['hollow_ash', .9, 3, 6], ['bone', .7, 2, 5], ['cradle_ash', .6, 2, 4]]
  });
  // recipes 576 and 577 (appended; every earlier recipe keeps its number)
  R('hand', 'torch', 6, { stick: 2, cradle_ash: 1 });
  R('jewel', 'arc_compass', 1, { ring_rivet: 3, sunstone: 1, compass: 1 });
}
