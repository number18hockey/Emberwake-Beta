// ============================================================
//  The FFA arcade: ten weapon-focused ring variants, local records,
//  and the shared private-match flow.
// ============================================================
const FFA_MODES = [
  { id: 'singularity', name: 'SINGULARITY PVP', desc: 'Place singularities. Pull in charged orbs and blast.', color: '#c77dff', weapons: ['steel_sword', 'iron_sword'], arms: ['charged_orb'], map: 'singularity' },
  { id: 'sword', name: 'SWORD FFA', desc: 'Combos, timing, and footwork.', color: '#ff8a3d', weapons: ['bronze_sword', 'iron_sword', 'steel_sword'], arms: ['shuriken'], map: 'sword' },
  { id: 'mace', name: 'MACE FFA', desc: 'Build momentum with Charged Dash, then land heavy.', color: '#ffd35a', weapons: ['copper_mace', 'rust_mace', 'deep_warhammer'], arms: ['charged_dash'], map: 'mace' },
  { id: 'spear', name: 'SPEAR FFA', desc: 'Own the lane. Strike at reach.', color: '#8ff5e6', weapons: ['spear', 'iron_spear', 'steel_halberd'], arms: ['javelin'], map: 'spear' },
  { id: 'grapple', name: 'GRAPPLE FFA', desc: 'Hook in, swing, reposition.', color: '#7ddc6f', weapons: ['sword', 'iron_sword'], arms: ['hook'], map: 'grapple' },
  { id: 'bow', name: 'BOW FFA', desc: 'Aim ahead. Make every shot count.', color: '#5aa8ff', weapons: ['bow', 'wood_shortbow', 'bone_recurve'], arms: ['shuriken'], map: 'bow' },
  { id: 'axe', name: 'AXE FFA', desc: 'Slow swings. Brutal close-range hits.', color: '#e2483b', weapons: ['bronze_battleaxe', 'iron_battleaxe', 'steel_greataxe'], arms: ['shuriken'], map: 'axe' },
  { id: 'shield', name: 'SWORD & SHIELD FFA', desc: 'Block, break guards with heavy blows, then counter.', color: '#b9bdd0', weapons: ['bronze_sword', 'iron_sword'], arms: [], map: 'shield' },
  { id: 'knockback', name: 'KNOCKBACK', desc: 'Send rivals off the floating ring.', color: '#ff6b6b', weapons: ['wood_club', 'maul', 'nunchaku'], arms: ['hook'], map: 'knockback' },
  { id: 'random', name: 'RANDOMKIT FFA', desc: 'Build, fight, and earn randomized weapon upgrades.', color: '#8ff5e6', weapons: ['bronze_sword', 'iron_sword', 'steel_sword', 'iron_spear', 'steel_halberd', 'copper_mace', 'deep_warhammer', 'iron_battleaxe', 'steel_greataxe', 'bone_recurve', 'cinder_sword', 'gloom_sword', 'prism_sabre', 'prism_greatsword', 'starsplitter', 'ember_sword'], arms: ['shuriken', 'hook', 'flask', 'smoke'], map: 'random' }
];
const FFA = { selected: 'singularity', mode: 'singularity', active: false, private: false, resetting: false, resetAt: 0, resetN: 0, resetWarned: false, streak: 0, builds: new Map(), peerBuilds: new Map(), baseTiles: null, syncingBuilds: false, winRound: -1, cloudTimer: 0 };
const SINGULARITIES = [];
const ffaMode = id => FFA_MODES.find(m => m.id === id) || FFA_MODES[0];
const ffaStatsKey = owner => 'ew2.ffa.' + owner;
const FFA_RESET_MS = 5 * 60 * 1000, FFA_SINGULARITY_RESET_MS = 3 * 60 * 1000, FFA_BUILD_LIMIT = 220;
const FFA_START_WEAPONS = ['bronze_sword', 'iron_sword', 'iron_spear', 'copper_mace', 'iron_battleaxe', 'bone_recurve'];
const FFA_TIER = { wood: 1, flint: 1, bone: 2, copper: 2, bronze: 3, iron: 4, steel: 5, ember: 6, cinder: 7, gloom: 8, prism: 9, rime: 10, hour: 11, storm: 12, dawn: 13, deep: 4 };
const FFA_SPECIAL_WEAPONS = ['ember_sword', 'cinder_sword', 'gloom_sword', 'prism_greatsword', 'starsplitter'];

function ffaStats() {
  const owner = typeof accountId === 'function' ? accountId() : 'guest';
  try {
    const raw = typeof LS === 'object' ? JSON.parse(LS.get(ffaStatsKey(owner)) || '{}') : {};
    const modes = {};
    for (const m of FFA_MODES) {
      const s = raw.modes && raw.modes[m.id] || {};
      modes[m.id] = { kills: max(0, num(s.kills) | 0), deaths: max(0, num(s.deaths) | 0), wins: max(0, num(s.wins) | 0), matches: max(0, num(s.matches) | 0), elo: clamp(num(s.elo, 1000) | 0, 0, 9999), currentStreak: max(0, num(s.currentStreak) | 0), highestStreak: max(0, num(s.highestStreak) | 0), upgrades: max(0, num(s.upgrades) | 0) };
    }
    return { modes, updatedAt: max(0, num(raw.updatedAt)) };
  } catch (e) {
    return { modes: Object.fromEntries(FFA_MODES.map(m => [m.id, { kills: 0, deaths: 0, wins: 0, matches: 0, elo: 1000, currentStreak: 0, highestStreak: 0, upgrades: 0 }])), updatedAt: 0 };
  }
}
function ffaSaveStats(data = ffaStats(), sync = true) {
  const owner = typeof accountId === 'function' ? accountId() : 'guest', key = ffaStatsKey(owner);
  data.updatedAt = Date.now();
  if (typeof LS === 'object' && !LS.set(key, JSON.stringify(data))) { console.warn('Could not save FFA progression in this browser.'); return false; }
  if (sync && SAVE.db && typeof dpath === 'function') {
    clearTimeout(FFA.cloudTimer);
    FFA.cloudTimer = setTimeout(() => {
      if (!SAVE.db || accountId() !== owner) return;
      SAVE.db.doc(dpath('ffa-profile', owner)).set(data).catch(e => console.warn('Could not sync FFA progression:', e));
    }, 800);
  }
  return true;
}
async function ffaSyncProfile(owner) {
  if (!SAVE.db || typeof dpath !== 'function') return;
  const db = SAVE.db, ref = db.doc(dpath('ffa-profile', owner));
  try {
    const snap = await withTimeout(ref.get(), 9000);
    if (accountId() !== owner || SAVE.db !== db) return;
    const local = ffaStats(), remote = snap && snap.exists ? snap.data() : null;
    if (remote && num(remote.updatedAt) > local.updatedAt && remote.modes && typeof remote.modes === 'object') ffaSaveStats(remote, false);
    else await withTimeout(ref.set(local), 9000);
  } catch (e) { console.warn('Could not load cloud FFA progression:', e); }
}
function ffaModeStats(id = FFA.mode) { return ffaStats().modes[id] || { kills: 0, deaths: 0, wins: 0, matches: 0, elo: 1000, currentStreak: 0, highestStreak: 0, upgrades: 0 }; }
function ffaRecord(type) {
  if (!FFA.active || !G.p) return;
  const data = ffaStats(), stat = data.modes[FFA.mode];
  if (type === 'kill') {
    stat.kills++; stat.elo = min(9999, stat.elo + 2);
    if (FFA.mode === 'random') { stat.currentStreak++; stat.highestStreak = max(stat.highestStreak, stat.currentStreak); FFA.streak = stat.currentStreak; }
    if (typeof brProfile === 'function' && typeof brSaveProfile === 'function') { const p = brProfile(); p.souls++; brSaveProfile(p); }
  } else if (type === 'death') {
    stat.deaths++; stat.elo = max(0, stat.elo - 1);
    if (FFA.mode === 'random') { stat.currentStreak = 0; FFA.streak = 0; }
  } else if (type === 'upgrade') {
    if (FFA.mode === 'random') stat.upgrades++;
  } else if (type === 'match') {
    stat.matches++;
    if (FFA.mode === 'random') stat.currentStreak = 0;
    if (typeof brProfile === 'function' && typeof brSaveProfile === 'function') { const p = brProfile(); p.coins++; brSaveProfile(p); }
  }
  else if (type === 'win') {
    stat.wins++; stat.elo = min(9999, stat.elo + 12);
    if (typeof brProfile === 'function' && typeof brSaveProfile === 'function') { const p = brProfile(); p.coins += 3; brSaveProfile(p); }
  } else return;
  ffaSaveStats(data);
}
function ffaWeaponIds(id = FFA.mode) {
  const mode = ffaMode(id);
  const available = mode.weapons.filter(item => IT[item] && IT[item].type === 'weapon');
  return available.length ? available : ['sword'];
}
function ffaUpgradeWeapon(streak, current) {
  const minTier = streak < 2 ? 5 : streak < 4 ? 6 : streak < 6 ? 7 : 8;
  const candidates = ffaWeaponIds('random').filter(id => {
    const item = IT[id], tier = item && (item.legendary ? 9 : FFA_TIER[item.tier]) || 0;
    return item && tier >= minTier && id !== current;
  });
  const special = streak >= 5 ? FFA_SPECIAL_WEAPONS.filter(id => IT[id] && id !== current && (IT[id].legendary ? 9 : FFA_TIER[IT[id].tier]) >= minTier) : [];
  const pool = special.length && Math.random() < .12 ? special : candidates;
  return fpick(pool.length ? pool : ffaWeaponIds('random').filter(id => id !== current));
}
function ffaGrantUpgrade(f) {
  if (!f || f.remote || FFA.mode !== 'random') return;
  f.ffaStreak = max(0, f.ffaStreak | 0) + 1;
  const current = f === G.p ? (heldItem() && heldItem().id) : f.wid;
  const next = ffaUpgradeWeapon(f.ffaStreak, current);
  if (!next) return;
  if (f === G.p) {
    inv[0] = { id: next, n: 1 };
    G.sel = 0; ffaRecord('upgrade');
  } else f.wid = next;
  G.banner = { text: 'RANDOMKIT UPGRADE', sub: `KILL ${f.ffaStreak} · ${IT[next].name}`, t: 0 };
  sfx('newmove', 0);
}
function ffaTrackTile(index, tile) {
  if (!FFA.active || FFA.mode !== 'random' || FFA.syncingBuilds || !FFA.baseTiles || index < 0 || index >= FFA.baseTiles.length) return;
  if (tile === FFA.baseTiles[index]) FFA.builds.delete(index);
  else FFA.builds.set(index, tile);
}
function ffaApplyPeerBuilds(peer, source) {
  if (!Array.isArray(source) || !FFA.baseTiles) return;
  const incoming = new Map();
  for (const pair of source.slice(0, FFA_BUILD_LIMIT)) {
    if (!Array.isArray(pair) || pair.length !== 2) continue;
    const i = num(pair[0], -1) | 0, tile = num(pair[1], -1) | 0, x = i % WW, y = floor(i / WW);
    if (i < 0 || i >= WW * WH || x < 5 || x >= WW - 5 || y < 8 || y >= WH - 5 || !TP[tile]) continue;
    incoming.set(i, tile);
  }
  const previous = FFA.peerBuilds.get(peer) || new Map(), affected = new Set([...previous.keys(), ...incoming.keys()]);
  FFA.peerBuilds.set(peer, incoming);
  FFA.syncingBuilds = true;
  for (const i of affected) {
    let value = FFA.builds.has(i) ? FFA.builds.get(i) : FFA.baseTiles[i];
    for (const changes of FFA.peerBuilds.values()) if (changes.has(i)) value = changes.get(i);
    if (tileAt(i % WW, floor(i / WW)) !== value) setTile(i % WW, floor(i / WW), value);
  }
  FFA.syncingBuilds = false;
}
function ffaResetBuildState() {
  FFA.builds.clear(); FFA.peerBuilds.clear(); FFA.baseTiles = tiles.slice();
}
function ffaArms(id = FFA.mode) {
  const mode = ffaMode(id);
  return mode.arms.filter(item => IT[item] && IT[item].type === 'arm');
}
function ffaEquip(f) {
  const randomKit = FFA.mode === 'random', weapons = ffaWeaponIds(), item = fpick(randomKit ? FFA_START_WEAPONS.filter(id => IT[id]) : weapons);
  if (f === G.p) {
    inv = new Array(INV_N).fill(null);
    const kit = randomKit ? [item, 'stone_hammer', 'brick'] : weapons.slice(0, 5);
    kit.forEach((id, i) => { if (i < hotN()) inv[i] = { id, n: 1 }; });
    if (FFA.mode === 'singularity' && hotN() > 2) inv[2] = { id: 'gravity_singularity', n: 1 };
    if (randomKit && inv[2]) inv[2].n = 100;
    G.sel = 0;
    f.arm = FFA.mode === 'singularity' ? 'charged_orb' : FFA.mode === 'mace' ? 'charged_dash' : ffaArms()[0] || null;
    G.gear.off = FFA.mode === 'singularity' ? { id: 'charged_orb', n: 1 } : ['axe', 'shield'].includes(FFA.mode) ? { id: 'shield', n: 1 } : null;
    if (FFA.mode === 'bow' && IT.arrow) inv[5] = { id: 'arrow', n: 40 };
    if (randomKit) {
      const mat = fpick(['bronze', 'iron', 'chitin']);
      G.gear = Object.fromEntries([...GEAR_SLOTS.map(slot => [slot, { id: `${mat}_${slot}`, n: 1 }]), ['off', null]]);
      GEAR_C = null; f.ffaStreak = 0;
    }
  } else {
    f.wid = item;
    f.arms = ffaArms();
    f.arm = FFA.mode === 'singularity' ? 'charged_orb' : FFA.mode === 'mace' ? 'charged_dash' : f.arm;
    f.offhand = ['axe', 'shield'].includes(FFA.mode) ? 'shield' : null;
    f.shieldBlocking = false;
    if (randomKit) { const mat = fpick(['bronze', 'iron', 'chitin']); f.gearObj = Object.fromEntries(GEAR_SLOTS.map(slot => [slot, { id: `${mat}_${slot}`, n: 1 }])); f.ffaStreak = 0; }
  }
}
function ffaStart(mode, via = 'solo') {
  const selected = ffaMode(mode).id;
  FFA.selected = selected; FFA.mode = selected; FFA.private = via === 'rtc'; FFA.active = true; FFA.resetN = 0; FFA.resetWarned = false; FFA.streak = 0; FFA.winRound = -1;
  FFA.resetAt = selected === 'random' ? Date.now() + FFA_RESET_MS : selected === 'singularity' ? Date.now() + FFA_SINGULARITY_RESET_MS : 0; SINGULARITIES.length = 0;
  FFA.builds.clear(); FFA.peerBuilds.clear(); FFA.baseTiles = null;
  ffaRecord('match');
}
function ffaResetArena() {
  FFA.resetting = true;
  SINGULARITIES.length = 0;
  genArena(FFA.mode);
  ffaResetBuildState();
  for (const key of ['drops', 'projs', 'smokes', 'parts', 'nums', 'trails', 'ghosts', 'fires', 'stuck', 'falling', 'felled', 'rubble']) G[key].length = 0;
  for (const f of G.fighters) {
    if (f.remote) continue;
    const preserve = FFA.mode === 'random' && !f.dead ? {
      streak: f.ffaStreak | 0,
      weapon: f.wid,
      gear: f === G.p ? null : f.gearObj,
      inv: f === G.p ? inv.map(q => q && Object.assign({}, q)) : null,
      playerGear: f === G.p ? Object.fromEntries(GEAR_SLOTS.map(slot => [slot, G.gear[slot] && Object.assign({}, G.gear[slot])])) : null,
      arm: f === G.p ? f.arm : null
    } : null;
    arenaRespawn(f);
    if (preserve) {
      f.ffaStreak = preserve.streak;
      if (f === G.p) { inv = preserve.inv; G.gear = Object.assign(preserve.playerGear, { off: G.gear.off }); f.arm = preserve.arm; GEAR_C = null; }
      else { f.wid = preserve.weapon; f.gearObj = preserve.gear; }
    }
  }
  FFA.resetN++; FFA.resetWarned = false; FFA.resetAt = Date.now() + (FFA.mode === 'random' ? FFA_RESET_MS : FFA.mode === 'singularity' ? FFA_SINGULARITY_RESET_MS : 0); FFA.resetting = false;
  G.banner = { text: FFA.mode === 'random' ? 'RANDOMKIT ARENA RESET' : 'SINGULARITY ARENA RESET', sub: 'arena restored · fighters returned to spawn', t: 0 };
  sfx('quest', 0);
}
function ffaTick() {
  if (!FFA.active || !FFA.resetAt) return;
  const left = FFA.resetAt - Date.now();
  if (['random', 'singularity'].includes(FFA.mode) && left <= 15000 && left > 0 && !FFA.resetWarned) { FFA.resetWarned = true; G.banner = { text: 'ARENA RESET SOON', sub: '15 seconds · return to the arena floor', t: 0 }; }
  if (left <= 0 && (NET.via !== 'rtc' || netHost())) ffaResetArena();
}
function placeGravitySingularity(x, y, owner, survive = false, synchronized = false) {
  if (!isFinite(x) || !isFinite(y)) return false;
  const left = x - 4, top = y - 4, right = x + 4, bottom = y + 4;
  if (left < 0 || top < 0 || right > WW * T || bottom > WH * T ||
      (!(FFA.active && FFA.mode === 'singularity') && SINGULARITIES.length >= 32) ||
      SINGULARITIES.some(s => abs(s.x - x) < 8 && abs(s.y - y) < 8)) return false;
  const tx0 = floor(left / T), tx1 = floor((right - .001) / T), ty0 = floor(top / T), ty1 = floor((bottom - .001) / T);
  for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
    const i = ty * WW + tx;
    if (solidAt(tx, ty) || walls[i] > 0) return false;
  }
  const box = { x: left, y: top, w: 8, h: 8 };
  if (!synchronized && (G.fighters.some(f => !f.dead && !f.gone && overlap(f, box)) ||
      G.enemies.some(e => !e.dead && !e.noHit && overlap(e, box)))) return false;
  SINGULARITIES.push({ x, y, owner, active: true, survive, life: survive ? 18000 : 0 });
  if (survive && typeof netSingularityOut === 'function') netSingularityOut(SINGULARITIES[SINGULARITIES.length - 1]);
  sparks(x, y, 12, 0, 1.6, ['#c9fff6', '#b49cff', '#ffffff']); sfx('place', 0); return true;
}
function detonateSingularity(s, source, visualOnly = false) {
  if (!s || !s.active) return false;
  s.active = false;
  const index = SINGULARITIES.indexOf(s); if (index >= 0) SINGULARITIES.splice(index, 1);
  if (s.survive && !visualOnly && typeof netSingularityRemove === 'function') netSingularityRemove(s, true);
  const by = source || s.owner, radius = 112;
  burst(s.x, s.y, 42, ['#c9fff6', '#b49cff', '#ffffff', '#ff9adf'], 3.2, 42, { glow: 1, g: -.025 });
  G.trails.push({ kind: 'ring', x: s.x, y: s.y, r: radius, life: 15, max: 15 });
  if (near(G.p)) { addShake(5); G.flash = max(G.flash, .18); G.flashCol = '150,110,255'; sfx('boom', 0); }
  if (visualOnly || !by) return true;
  for (const f of G.fighters) {
    if (f.dead || f.gone) continue;
    const dx = f.x + f.w / 2 - s.x, dy = f.y + f.h / 2 - s.y, d = hypot(dx, dy);
    if (d >= radius) continue;
    const falloff = 1 - d / radius, dmg = max(1, round(34 * falloff)), k = 1.2 + 5.2 * falloff, kx = (dx / (d || 1)) * k, ky = (dy / (d || 1)) * k - .8;
    if (f.remote) netHit(f, dmg, kx, ky, 1, null, by);
    else hurtFighter(f, dmg, s.x, { kx, ky, by, pvp: true, crit: true });
  }
  for (const e of foesOf(by)) {
    if (e.fighter || e.dead || e.noHit) continue;
    const dx = e.x + e.w / 2 - s.x, dy = e.y + e.h / 2 - s.y, d = hypot(dx, dy);
    if (d < radius) strike(by, e, max(1, round(34 * (1 - d / radius))), (dx / (d || 1)) * 5, (dy / (d || 1)) * 4 - 1, { stop: 4, shake: 3, hx: s.x, hy: s.y });
  }
  return true;
}
function tickSingularities() {
  for (let i = SINGULARITIES.length - 1; i >= 0; i--) {
    const s = SINGULARITIES[i];
    if (s.life > 0 && --s.life <= 0) { if (s.survive && typeof netSingularityRemove === 'function') netSingularityRemove(s); SINGULARITIES.splice(i, 1); }
  }
}
function ffaSyncPeerSingularities(f, source) {
  if (!FFA.active || FFA.mode !== 'singularity' || !Array.isArray(source)) return;
  const data = source.filter(q => Array.isArray(q) && q.length >= 2).map(q => [clamp(num(q[0]), 0, WW * T), clamp(num(q[1]), 0, WH * T)]);
  const key = JSON.stringify(data);
  if (f.ffaSingularityKey === key) return;
  SINGULARITIES.splice(0, SINGULARITIES.length, ...SINGULARITIES.filter(c => c.owner !== f.peer));
  for (const [x, y] of data) placeGravitySingularity(x, y, f.peer, false, true);
  f.ffaSingularityKey = key;
}
function ffaModeLabel(id = FFA.mode) { return ffaMode(id).name; }

function ffaEnter(mode, privateMatch = false) {
  const selected = ffaMode(mode).id;
  UI.focus = null;
  const nick = cleanName(FORM.nick) || 'WAKER'; FORM.nick = nick; G.nick = nick; G.skin = FORM.skin | 0;
  FFA.selected = selected;
  G.state = 'loading'; G.loadMsg = privateMatch ? 'Opening your private FFA...' : 'Entering the FFA arena...';
  setTimeout(() => {
    if (privateMatch) { coopReset(); COOP.ffaMode = selected; enterArena(nick, FORM.skin, 'friends', 'rtc', selected); }
    else enterArena(nick, FORM.skin, 'ffa-' + selected, 'room', selected);
  }, 30);
  sfx('quest', 0);
}
function ffaQuickPlay() {
  const mode = fpick(FFA_MODES);
  ffaEnter(mode.id);
}
// the arcade's screen, the arenas' hub (SAND AND BANNERS), is built with the menu kit: ffaArcade, 26-arena-menus.js
function drawFFAMenu(c) {
  menuBackdrop(c, 'ring'); kview('ring');
  ffaArcade(c);
}
