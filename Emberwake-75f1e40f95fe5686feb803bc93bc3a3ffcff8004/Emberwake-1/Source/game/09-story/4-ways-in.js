// ============================================================
//  THE WAYS IN (v3, the other worlds): the words, keys and leads that find them, recipes 584-585.
//  waysInItems() runs once, right after loreItems() (buildItems, 1-items.js). Every line a player reads is a hint that
//  could mean more than one thing: a few words, never a recipe or a direction.
// ============================================================
function waysInItems() {
  const Ico = (rows, p) => outlined(spr(rows, p));
  defI('pale_root', { name: 'Pale Root', icon: Ico(['..a.....', '..ab....', '...ab...', '...ab...', '..ab.a..', '..ab.ab.', '...a..b.', '...b....'], { a: '#d8e8d0', b: '#8a9a80' }), desc: 'It grew toward the heat.' });
  defI('fallen_glass', { name: 'Fallen Glass', icon: Ico(['...a....', '..aba...', '.abcba..', 'abcdcba.', '.abcba..', '..aba...', '...a....'], { a: '#7a4ad0', b: '#c58cf2', c: '#e0c8ff', d: '#ffffff' }), desc: 'Sky, in pieces.' });
  // the two keys of the floors are made from what lies at the far end of the world before, not from waiting on the sky
  for (const r of RECIPES) if ((r.out === 'rootkey' && r.need.moon_wax) || (r.out === 'prismkey' && r.need.starshard)) r.hide = true;
  R('altar', 'rootkey', 1, { tyrant_core: 1, cinder_bar: 5, pale_root: 3 }, { regrouped: true });
  R('altar', 'prismkey', 1, { heartseed: 1, gloom_bar: 5, fallen_glass: 4 }, { regrouped: true });
  const desc = { rootkey: 'It smells of wet earth.', prismkey: 'Light bends around it.', frost_key: 'Colder than your hand.', hour_key: 'It ticks.', storm_key: 'Your hair stands up.' };
  for (const k in desc) if (IT[k]) IT[k].desc = desc[k];
  if (IT.dawnring) IT.dawnring.desc = IT.dawnring.desc.split('. ')[0] + '.';
  // the gates say less
  Object.assign(GATE_HINT, { frost: 'Frost in the keyhole.', clock: 'Stopped at the hour it broke.', ring: 'A ring of stone, with nothing in it.' });
  // the chests at the far ends of the worlds: no weapons, the world's own binding and bar, and a mark of the next world
  const FAR = { kilnruin: ['slag_heart', 'cinder_bar', 'pale_root'], rootruin: ['moth_wax', 'gloom_bar', 'fallen_glass'], glassruin: ['void_silk', 'prism_bar', 'frost_pelt'],
    winterruin: ['frost_pelt', 'rime_bar', 'ancient_gear'], hourruin: ['mainspring_coil', 'hour_bar', 'storm_glass'], stormruin: ['charged_shard', 'storm_bar', 'last_ember'], outsideruin: ['last_ember', 'dawn_bar', 'scroll'] };
  for (const k in FAR) {
    const [bind, bar, next] = FAR[k], base = (LOOT_T[k] || []).filter(e => IT[e[0]] && IT[e[0]].type !== 'weapon' && e[0] !== bind && e[0] !== bar && e[0] !== next);
    LOOT_T[k + '_far'] = base.concat([[bind, .6, 2, 3], [bar, .5, 1, 3], [next, .25, 1, 2]], k === 'stormruin' ? [['storm_glass', 1, 2, 3], ['last_ember', .6, 1, 1]] : k === 'hourruin' ? [['storm_glass', .8, 1, 2]] : []);
  }
  // two new leads: the way on, learned when the world's guardian falls; the compass points there and says nothing
  Object.assign(LEADS, {
    rootfall: { title: 'The Rootfall', text: 'The Rootfall', dim: 1, at: () => ROOTFALL_X > 0 ? ROOTFALL_X : null, done: () => !!G.flags.dim2 },
    skyhole: { title: 'The Skyhole', text: 'The Skyhole', dim: 2, at: () => SKYHOLE_X > 0 ? SKYHOLE_X : null, done: () => !!G.flags.dim3 }
  });
  LEAD_ORDER.push('rootfall', 'skyhole');
}
// the leads keep their titles: no lists of what to bring (from fixLeadTexts, once a world is laid out)
const WAYS_QUIET = ['slagforge', 'tyrant', 'emoon', 'rootkey', 'rootmother', 'starfall', 'eclipse', 'prismkey', 'matriarch', 'shepherd', 'g_frost', 'rimeforge', 'winterstag', 'g_clock', 'hourkey', 'escapement', 'horologist', 'g_storm', 'stormkey', 'thunderanvil', 'stormwright', 'dawnring', 'g_ring', 'dawnforge', 'hollowking'];
function waysLeadTexts() {
  for (const id of WAYS_QUIET) if (LEADS[id]) LEADS[id].text = LEADS[id].title;
  if (SCRIPTS.wick_three) SCRIPTS.wick_three.lines[1][1] = 'The Furnace Gate. Past the mine, ' + sideOf(GATE_X) + '.';
}
// a creature has fallen (called from killEnemy right after the training dummy's line; a guardian calls it more than once)
function waysKill(e) {
  if (e.dead || e.wk) return;
  if (e.boss || e.type === 'keeper' || e.type === 'boss') {
    if (e.hp > 0 || V3OFF()) return; e.wk = 1;
    const id = e.type === 'slagtyrant' ? 'rootfall' : e.type === 'rootmother' ? 'skyhole' : null;
    if (id && LEADS[id].at() !== null) { learn(id, true); if (!G.pin || !LEADS[G.pin] || LEADS[G.pin].done()) G.pin = id; }
    return;
  }
  e.wk = 1; if (V3OFF()) return; const cx = e.x + e.w / 2, cy = e.y + e.h / 2;
  // a stray from the far side leaves its mark behind
  if (e.stray && STRAY[e.strayK]) { spawnDrop(STRAY[e.strayK][1], 1, cx, cy); return; }
  // far out, the creatures of the floors carry what the next key wants
  if (DIM && dimK(floor(cx / T)) >= .4 && Math.random() < .2) {
    if (e.type === 'basaltbrute' || e.type === 'ashwraith') spawnDrop('pale_root', 1, cx, cy);
    else if (e.type === 'lanternmoth' || e.type === 'mirestalker') spawnDrop('fallen_glass', 1, cx, cy);
  }
}
// ---------------- the doors at the far end of the floors ----------------
const WAY_DOOR = { [ROOTDOOR]: ['rootkey', 2, 'touch the roots'], [PRISMDOOR]: ['prismkey', 3, 'touch the glass'] };
function waysInteract(L) {
  const p = G.p, ptx = floor((p.x + 3) / T), pty = floor((p.y + 10) / T);
  for (const o of tileObjs.values()) {
    const W0 = WAY_DOOR[o.id]; if (!W0 || abs(o.x - ptx) > 5 || abs(o.y - pty) > 4) continue;
    L.push({ x: o.x * T + 4, y: (o.y + 1) * T, r: 18, label: G.flags['dim' + W0[1]] ? 'step through' : hasItem(W0[0]) ? 'use the ' + IT[W0[0]].name : W0[2], act: () => wayDoorAct(o), host: 1 });
  }
}
function wayDoorAct(o) {
  const W0 = WAY_DOOR[o.id], F = G.flags; if (!W0 || netGuest()) return; const [key, d] = W0;
  if (!F['dim' + d]) {
    if (!hasItem(key)) { burst(o.x * T + 4, o.y * T + 2, 14, o.id === ROOTDOOR ? ['#6a4a3a', '#6ff0c0', '#d8e8d0'] : ['#e0c8ff', '#c58cf2', '#ffffff'], 1.2, 40, { g: .02 }); sfx('deny'); return; }
    removeItem(key, 1); F['dim' + d] = true; G.dirty = true; unlock('dim' + d); sfx('quest', 0); G.flash = .7; G.flashCol = o.id === ROOTDOOR ? '110,240,190' : '220,200,255';
  }
  enterDim(d);
}
