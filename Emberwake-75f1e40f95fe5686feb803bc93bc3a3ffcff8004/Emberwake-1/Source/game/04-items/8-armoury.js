// ============================================================
//  THE ARMOURY (v3, weapons): which weapons are made and which are found, what they cost, and the five relics.
//  Each metal makes three weapons, of three families, for about twice the ore; steel and the deep wait for Vesper,
//  ember for the Keeper. Every other weapon keeps its id, its numbers and its recipe's place in RECIPES (hidden in
//  story worlds, listed again in the arenas and Free Forge) and is found instead: on elders far out, in the chests
//  of old places, and the five relics, each once in a world.
//  armouryV3() runs once, right after regroupRecipes() (buildItems, 1-items.js). It adds and removes no recipe.
// ============================================================
// the weapons a story world makes, with their new cost (null: the recipe stands as it is)
const ARM_MADE = {
  flint_spear: null, flint_daggers: null, wood_club: null, wood_shortbow: null, bone_recurve: null, bow: null,
  copper_shortsword: { copper_bar: 3, leather: 1 }, copper_spear: { copper_bar: 3, stick: 2, twine: 1 }, fangs: { copper_bar: 3, leather: 1 },
  bronze_sword: { bronze_bar: 4, leather: 1 }, bronze_kama: { bronze_bar: 3, leather: 1, twine: 1 }, bronze_mace: { bronze_bar: 4, stick: 1, leather: 1 },
  rust_mace: { rust_plate: 4, leather: 1 }, chitin_daggers: { chitin: 4, venom: 2, copper_bar: 1 },
  iron_sword: { iron_bar: 5, leather: 1 }, iron_spear: { iron_bar: 5, plank: 1, twine: 1 }, iron_battleaxe: { iron_bar: 6, leather: 2 },
  steel_sword: { steel_bar: 4, hollow_ash: 1, leather: 1 }, steel_daggers: { steel_bar: 3, hollow_ash: 1, leather: 1 }, steel_nunchaku: { steel_bar: 3, chain: 2, hollow_ash: 1 },
  glass_spear: { skyglass: 4, plank: 1, rope: 1 }, glass_longbow: { skyglass: 4, plank: 1, rope: 1, glue: 1 },
  deep_warhammer: { deepstone: 8, hollow_ash: 3, steel_bar: 2, leather: 1 },
  ember_halberd: { ember_bar: 5, plank: 1, leather: 1 }, ember_flail: { ember_bar: 3, chain: 2, leather: 1 }, ember_longbow: { ember_bar: 3, plank: 1, rope: 1, glue: 1 },
  kblade: { sword: 1, shard: 3, ember_bar: 1 },
  cinder_greatsword: { cinder_bar: 6, leather: 1, charglass: 2 }, cinder_warhammer: { cinder_bar: 5, leather: 1, charglass: 2 }, cinder_spear: { cinder_bar: 4, stick: 2, charglass: 1 },
  gloom_sword: { gloom_bar: 4, rootwood: 1, spore_dust: 2 }, gloom_daggers: { gloom_bar: 3, rootwood: 1, spore_dust: 2 }, gloom_longbow: { gloom_bar: 3, plank: 1, rope: 1, spore_dust: 2 },
  prism_sabre: { prism_bar: 4, rootwood: 1, prism_dust: 2 }, prism_mace: { prism_bar: 4, rootwood: 1, prism_dust: 2 }, prism_spear: { prism_bar: 4, rootwood: 2, prism_dust: 2 },
  rime_flail: { chain: 2, rime_bar: 3, frost_pelt: 2 }, rime_daggers: { rime_bar: 3, rootwood: 1, frost_pelt: 2 }, rime_longbow: { rime_bar: 3, plank: 1, rope: 1, frost_pelt: 2 },
  hour_sword: { hour_bar: 4, rootwood: 1, ancient_gear: 2 }, hour_mace: { hour_bar: 4, rootwood: 1, ancient_gear: 2 }, hour_halberd: { hour_bar: 6, rootwood: 2, ancient_gear: 2 },
  storm_trident: { storm_bar: 5, skyiron_bar: 2, skyfeather: 2 }, storm_nunchaku: { chain: 2, storm_bar: 3, skyfeather: 2 }, storm_longbow: { storm_bar: 3, plank: 1, rope: 1, skyfeather: 2 },
  dawn_shortsword: { dawn_bar: 3, skyiron_bar: 1, last_ember: 2 }, dawn_daggers: { dawn_bar: 3, skyiron_bar: 1, last_ember: 2 }, dawn_warhammer: { dawn_bar: 5, leather: 1, last_ember: 2 },
  starsplitter: null, antlerbrand: null, second_hand: null, stormcaller: null, dawnbreaker: null
};
// station and rank changes, and the guardian each waits for
const ARM_AT = { chitin_daggers: { st: 'anvil', lvl: 1, q: 1 }, deep_warhammer: { st: 'anvil', lvl: 2, q: 1 } };
const ARM_FLAG = { kblade: 'vesperDone', steel_sword: 'vesperDone', steel_daggers: 'vesperDone', steel_nunchaku: 'vesperDone', deep_warhammer: 'vesperDone', ember_halberd: 'keeperDead', ember_flail: 'keeperDead', ember_longbow: 'keeperDead' };
// a guardian's gate is met once it is beaten here; a guest in a friend's world goes by what the host has beaten (the host
// sends it with the world's clock, worldState in 1-co-op.js, as bits: 1 Vesper, 2 the Keeper)
const ARM_GATE_BIT = { vesperDone: 1, keeperDead: 2 };
const armGates = () => (G.flags.vesperDone ? 1 : 0) | (G.flags.keeperDead ? 2 : 0);
const armGateMet = flag => !!G.flags[flag] || (netGuest() && !!((COOP.hostGates | 0) & (ARM_GATE_BIT[flag] | 0)));
// whose mark a waiting row shows (Vesper left no sigil: her Mirror Fangs stand for her)
const ARM_SEAL = { vesperDone: 'vfangs', keeperDead: 'keeper_sigil' };
// the guardians' own weapons: [base, times its damage, what else changes]. (The Second Hand is x.85, not the designed x.95:
// its two echoes measured 1.36 times the hourbrass median at x.95; the rest stand as designed, 1.1-1.25 times their metal)
const ARM_UNIQ = { starsplitter: ['prism_greatsword', 1.1, { crit: .05 }], antlerbrand: ['rime_greatsword', 1, { rime: 2 }], second_hand: ['hour_sabre', .85, { echo: 2 }], stormcaller: ['storm_trident', 1.1, { arc: 3 }], dawnbreaker: ['dawn_greatsword', 1.1, { radiance: 2 }] };
// what elders carry, by how far out they fell (DESIGN_weapons section 5's bands 1-3)
const ARM_POOL = [
  ['fangs', 'bronze_shortsword', 'bronze_spear', 'bronze_battleaxe', 'iron_shortsword', 'iron_daggers', 'copper_mace'],
  ['iron_sabre', 'iron_cleaver', 'iron_trident', 'iron_kama', 'iron_flail', 'steel_greatsword', 'steel_halberd', 'glass_sabre', 'glass_daggers', 'glass_nunchaku'],
  ['steel_spear', 'steel_greataxe', 'deep_greatsword', 'ember_sword', 'ember_greataxe']
];
// the metal each other world hides, and the relic an old (version 0) world keeps far from its rift
const ARM_DIMMAT = [null, 'cinder', 'gloom', 'prism', 'rime', 'hour', 'storm', 'dawn'], ARM_DIMRELIC = { 1: 'bellows_hook', 3: 'lensfang', 7: 'ringbreaker' };
const ARM_HIDDEN = {};   // metal -> its weapons that are found, not made (filled by armouryV3)
const ARM_RELICS = ['warden_oath', 'first_hammer', 'bellows_hook', 'lensfang', 'ringbreaker'];
// a story shot loosed on the glint (the spec's x1.4 left the longbows at .42-.45 of their metal's melee; x1.6 puts them at
// .48-.51, inside the design's .45-.6, on armoury.py's bench)
const BOW_GLINT = 1.6;

function armouryV3() {
  const madeIdx = new Set();
  // 1. what is made, and what it costs; every other weapon recipe is hidden where it stands
  for (let i = 0; i < RECIPES.length; i++) {
    const r = RECIPES[i], it = r.out && IT[r.out]; if (!it || it.type !== 'weapon' || r.wild) continue;
    if (!(r.out in ARM_MADE)) { r.hide = true; continue; }
    madeIdx.add(i); if (ARM_MADE[r.out]) r.need = Object.assign({}, ARM_MADE[r.out]);
    if (ARM_AT[r.out]) Object.assign(r, ARM_AT[r.out]); if (ARM_FLAG[r.out]) r.flag = ARM_FLAG[r.out];
  }
  // (the bone recurve and bone club have a second, tusk recipe; the club's goes with the club)
  // 2. the bars: bronze costs more copper than copper does; steel is eight iron ore either way
  RECIPES[109].n = 1; RECIPES[110].n = 3; RECIPES[114].need = { iron_ore: 8, coal: 3 };
  // 3. the guardians' weapons stand about a fifth over their metal
  for (const id in ARM_UNIQ) { const [b, k, o] = ARM_UNIQ[id], U = IT[id], B = IT[b]; if (!U || !B) continue; U.dmg = round(B.dmg * k); if (o.crit) U.crit = (B.crit || 0) + o.crit; for (const t of ['rime', 'echo', 'arc', 'radiance']) if (o[t]) U[t] = o[t]; }
  // 4. the five relics
  armRelics();
  // 5. found, not made: every weapon no shown recipe makes (the legendaries of the Wilds aside)
  const made = new Set(); for (const i of madeIdx) made.add(RECIPES[i].out);
  for (const id in IT) { const it = IT[id]; if (it.type !== 'weapon' || it.fist || it.legendary) continue; if (!made.has(id)) { it.found = true; if (it.tier && WMAT[it.tier]) (ARM_HIDDEN[it.tier] = ARM_HIDDEN[it.tier] || []).push(id); } }
  // 6. the chests of land 7's places and the other worlds' far ends (no table of lands 1-6 changes)
  Object.assign(LOOT_T, {
    arms_mid: ARM_POOL[0].map(id => [id, .05, 1, 1]),
    arms_far: ['iron_sabre', 'iron_flail', 'steel_greatsword', 'glass_sabre', 'steel_greataxe', 'ember_sword'].map(id => [id, .05, 1, 1]),
    skyarms7: [['glass_sabre', .12, 1, 1], ['glass_daggers', .12, 1, 1], ['glass_nunchaku', .12, 1, 1], ['skyglass', .6, 1, 3], ['arrow', .3, 6, 12], ['skysilk', .4, 1, 2]]
  });
  for (const id of ['bellows_hook', 'lensfang', 'ringbreaker']) LOOT_T['relic_' + id] = [[id, 1, 1, 1], ['sunstone', .5, 1, 2]];
  // 7. looks: the icon's tier pip, the found weapon's gold corner, the guardians' glint; the tooltip's pips
  armIcons(); armGlyphs();
}
// ---------------- the five relics ----------------
function armRelics() {
  const greys = { w: '#9a96a8', b: '#c8c4d4', B: '#5a566a', g: '#3a3646', h: '#8a7a6a', p: '#3a3646', x: '#c8c4d4' };
  const R0 = (id, o, rows, pal) => { const held = o.held || spr(rows, pal); defI(id, Object.assign({ type: 'weapon', stack: 1, held, relic: true, found: true, relicV3: true }, o, { held })); IT[id].icon = rotIcon(held); };
  R0('warden_oath', { name: "Warden's Oath", set: 'sword', wtype: 'sword', dmg: 17, len: 15, wsp: 1, grip: [2, 2], prop: 'oath', trl: 'oath', desc: 'Never drawn. It fits your hand.' },
    ['....g..............', '....gbbbb.bbbbbb...', 'phhhgwwwwwwwwwwwwb.', '....gBBBBBBBB.BBBb.', '....g..............'], greys);
  const D = IT.deep_warhammer, wr = WTYPE.warhammer;
  R0('first_hammer', { name: 'The First Hammer', set: 'maul', wtype: 'warhammer', dmg: round(D.dmg * 1.2), len: D.len, wsp: D.wsp, grip: wr.grip, steal: D.steal, stag: 1, burn: 1, glow: true, prop: 'hammer', trl: 'ember', desc: 'Its face is worn to the curve of a ring.' },
    wr.rows, { w: '#c9a44a', b: '#7a5218', B: '#ff8a3d', g: '#4a1e26', h: handleLit('#3a2a20'), p: '#4a1e26', x: '#ff8a3d' });
  R0('bellows_hook', { name: 'Bellows-Hook', set: 'spear', wtype: 'spear', dmg: 22, len: 22, wsp: 1, grip: [8, 2], prop: 'hook', trl: 'cinder', desc: 'Its shaft is a pipe. Swing it and it breathes.' },
    ['......................bbb..', '......................b..b.', 'hxhxhxhxhxhxhxhxhxhxhxwwwbb', '......................bw...', '.......................b...'], { w: '#ffe0b0', b: '#c94a2a', B: '#5a1a10', g: '#5a1a10', h: '#6a7080', p: '#5a1a10', x: '#ff8a3d' });
  R0('lensfang', { name: 'Lensfang', set: 'fangs', wtype: 'daggers', dmg: 14, len: 9, wsp: .9, grip: [2, 2], dual: false, frost: 1, cold: true, prop: 'lens', trl: 'prism', desc: 'Hold it up to the sky.' },
    ['..g......', '..gbbww..', 'hhgwwwwwb', '..gBBww..', '..g......'], { w: '#ffffff', b: '#ffd0f4', B: '#8a6ad0', g: '#4a3a8a', h: handleLit('#2a2440'), p: '#4a3a8a', x: '#9ad0ff' });
  R0('ringbreaker', { name: 'Ringbreaker', set: 'maul', wtype: 'warhammer', dmg: 38, len: 17, wsp: 1.15, grip: [3, 4], stag: 1, prop: 'ring', trl: 'dawn', desc: 'Not broken.' },
    ['..............bbb...', '.............b..wb..', '............b....wb.', 'hhhhhhhhhhhhxw....wb', 'phhhhhhhhhhhxw....wb', '............b....wb.', '.............b..wb..', '..............bbb...'], { w: '#fff1a8', b: '#c9a44a', B: '#7a5218', g: '#3a2a14', h: '#8a7a6a', p: '#3a2a14', x: '#ff9a3d' });
}
// (a relic is had once it has been picked up (onPickup sets the flag), or while it lies on the ground or sits in the bag: one
//  left to fade, or lost with the drops past the sixty an other world keeps, can come again from a later elder)
const relicHad = id => !!G.flags['relic_' + id] || countItem(id) > 0 || G.drops.some(d => d.id === id);
function relicTaken(id) { if (IT[id] && IT[id].relicV3 && !G.flags['relic_' + id]) { G.flags['relic_' + id] = true; G.dirty = true; } }
function relicGive(id, cx, cy) { spawnDrop(id, 1, cx, cy); burst(cx, cy - 6, 18, ['#ffd35a', '#ffffff'], 2.2, 40, { glow: 1, g: -.02 }); return id; }
// ---------------- what an elder leaves, by how far out it fell (elderDrops, 8-traits-and-moods.js) ----------------
// home ground: nothing at the Hearth or Near, then pools 1-3 at .2 / .3 / .4; an elder with a name draws one pool higher.
// another world: that world's hidden metal at .2 from dimK .1, .3 from .4. Returns the id it dropped, if any.
// (in co-op each player rolls their own, as each gets their own drops (onEdie): a guest rolls on the elder's death news, and
//  the host rolls only when near enough to have seen it fall, so a guest's kill far off leaves nothing where no one is)
const armNear = (cx, cy) => !netHost() || (G.p && abs(G.p.x - cx) < 70 * T && abs(G.p.y - cy) < 50 * T);
const armHas = id => countItem(id) > 0 || G.drops.some(d => d.id === id);
function armsDrop(e, cx, cy) {
  if (V3OFF() || !armNear(cx, cy)) return null; const tx = floor(cx / T); let pool = null, ch = 0;
  if (DIM) {
    const k = dimK(tx); let b = k < .1 ? 0 : k < .4 ? 1 : 2; if (e.ename) b = min(2, b + 1); ch = [0, .2, .3][b]; pool = b ? ARM_HIDDEN[ARM_DIMMAT[DIM]] : null;
    const rid = ARM_DIMRELIC[DIM]; if (rid && !DV1() && k >= .4 && !relicHad(rid) && Math.random() < .35) relicGive(rid, cx, cy);
  } else {
    const z = zoneOf(tx); let b = [0, 0, 1, 2, 3][z]; if (e.ename && z >= 1) b = min(3, b + 1); ch = [0, .2, .3, .4][b]; pool = b ? ARM_POOL[b - 1] : null;
    if (z === 4 && !LAND7() && !relicHad('warden_oath') && Math.random() < .35) relicGive('warden_oath', cx, cy);
  }
  if (!pool || !(Math.random() < ch)) return null;
  let n = 0; for (const id of pool) if (IT[id] && !armHas(id)) n++; if (!n) return null;
  let pick = floor(Math.random() * n); for (const id of pool) if (IT[id] && !armHas(id) && pick-- === 0) { spawnDrop(id, 1, cx, cy); return id; }
  return null;
}
// ---------------- a row that waits for a guardian: the guardian's mark, dimmed, and no words ----------------
function armSealRow(c, r, x, y, w, flag) {
  const label = IT[r.out].name; c.save(); c.beginPath(); c.rect(x + 21, y, max(0, w - 46), 9); c.clip(); drawText(c, label, x + 21, y + 1, '#8b8fa3'); c.restore();
  const S = IT[ARM_SEAL[flag]]; if (S && S.icon) { c.globalAlpha = .4; c.drawImage(S.icon, x + w - 20, y + 1); c.globalAlpha = 1; }
}
// ---------------- icons: a pip of the metal, a gold corner for what is found, a glint on the guardians' own ----------------
const ARM_TIERS = ['copper', 'bronze', 'rust', 'chitin', 'iron', 'steel', 'glass', 'deep', 'ember', 'cinder', 'gloom', 'prism', 'rime', 'hour', 'storm', 'dawn'];
function armIcon(it) {
  const src = it.icon; if (!src) return null;   // (drawn over the icon it has: its sprite is not read back again)
  const [c, x] = mk(16, 16); x.drawImage(src, 0, 0);
  if (it.tier && ARM_TIERS.includes(it.tier) && WMAT[it.tier]) { x.fillStyle = '#0e0b14'; x.fillRect(12, 12, 4, 4); x.fillStyle = WMAT[it.tier].x; x.fillRect(13, 13, 2, 2); }
  if (it.found) { x.fillStyle = '#ffd35a'; x.fillRect(0, 0, 3, 1); x.fillRect(0, 1, 1, 2); }
  return c;
}
function armIcons() {
  for (const id in IT) { const it = IT[id]; if (it.type !== 'weapon' || it.fist || it.legendary) continue;
    // (a halberd is so long its one-pixel haft fell between the icon's samples: the icon is taken from a copy one pixel thicker)
    if (it.wtype === 'halberd' && it.held) { const S = it.held, [c, x] = mk(S.width, S.height + 1); x.drawImage(S, 0, 1); x.drawImage(S, 0, 0); it.icon = rotIcon(c); }
    const ic = armIcon(it); if (ic) it.icon = ic; }
  // the guardians' weapons: a white glint runs across the icon every 90 ticks
  for (const id in ARM_UNIQ) { const it = IT[id]; if (!it || !it.icon) continue; const base = it.icon, fr = [];
    const d = base.getContext('2d').getImageData(0, 0, 16, 16).data;
    for (let k = 0; k < 12; k++) { const [c, x] = mk(16, 16); x.drawImage(base, 0, 0); x.fillStyle = '#ffffff'; const cc = -14 + k * 2.6;
      for (let Y = 0; Y < 16; Y++) for (let X = 0; X < 16; X++) { const i = (Y * 16 + X) * 4; if (d[i + 3] < 100 || d[i] + d[i + 1] + d[i + 2] < 160) continue; if (abs(X - Y - cc) < .8) x.fillRect(X, Y, 1, 1); }
      fr.push(c); }
    Object.defineProperty(it, 'icon', { configurable: true, enumerable: true, get() { const t = (G.time | 0) % 90; return t < 24 ? fr[t >> 1] : base; } });
  }
}
// the tooltip's pips: three small glyphs added to the font (a full pip, an empty one, a clock, a weight)
function armGlyphs() {
  if (Font.g['▪']) return; const b = Font.base, ex = b.width, [c, x] = mk(ex + 24, b.height); x.drawImage(b, 0, 0); x.fillStyle = '#fff';
  const put = (ch, ox, rows) => { rows.forEach((r, y) => { for (let k = 0; k < r.length; k++) if (r[k] === '#') x.fillRect(ex + ox + k, y, 1, 1); }); Font.g[ch] = { sx: ex + ox, w: rows[0].length }; };
  put('▪', 0, ['...', '...', '###', '###', '###', '...', '...']);
  put('▫', 4, ['...', '...', '...', '.#.', '...', '...', '...']);
  put('◔', 8, ['.###.', '#.#.#', '#.#.#', '#..##', '#...#', '.###.', '.....']);
  put('▲', 14, ['..#..', '.#.#.', '.###.', '#####', '#####', '.###.', '.....']);
  Font.base = c; Font.tint.clear(); TC.clear();
}
// a dark handle lightened 40% toward ash-brown, so it shows at night and on the dark menus
function handleLit(h) {
  const n = parseInt(h.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  if ((.2126 * r + .7152 * g + .0722 * b) / 255 >= .2) return h;
  const m = (a, t) => round(a + (t - a) * .4); return '#' + [m(r, 0x8a), m(g, 0x7a), m(b, 0x6a)].map(v => v.toString(16).padStart(2, '0')).join('');
}
