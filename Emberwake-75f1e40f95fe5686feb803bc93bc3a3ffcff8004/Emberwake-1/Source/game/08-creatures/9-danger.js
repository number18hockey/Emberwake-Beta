// ============================================================
//  THE DARK (v3, danger): the farther from home, the fiercer.
//  One number, the danger of a place: 0 by the fire, 4 far out (and more with depth and with the days), and in
//  another world 1 by the rift to 3 far out. It sets how many creatures come, how strong they are, which kinds,
//  packs, ambushes, named elders, how dark the night is and what you hear. Dying out there leaves your
//  materials in a heap of ash. The guardians are real fights.
//  Every hook here returns on V3OFF() (the arenas, the Wilds, Free Forge), and nothing here moves a tile.
// ============================================================
// ---------------- the scale ----------------
// how far and how deep: 0 by the fire, 1 where the Edge starts, 2 the Far, 3 the Old, 4 at 12000 (4.5 at most)
function dangerZ(tx, ty) {
  if (V3OFF()) return 0;
  if (DIM) return 1 + 2 * dimK(tx);
  let z = dzDist(tx);
  if (ty !== undefined) { const r = realmAt(tx, ty); z += r === 'deep' ? 1.5 : r === 'under' ? clamp((ty - (heights[clamp(tx, 0, WW - 1)] || 0) - 24) / 100, 0, 1.5) : 0; }
  return min(4.5, z);
}
// the days wear on: from the third day to the thirtieth, a little more
const dayK = () => clamp((worldDays() - 3) / 27, 0, 1);
// what a creature born here is made of (stats only): nights and the days add to the place
function dangerS(tx, ty) { const z = dangerZ(tx, ty); return z + (G.dn < .3 && z >= 1 ? .3 : 0) + .4 * dayK() * clamp(z, 0, 1); }
// how far out it feels (the light, the air, the sound): 0 at home, 1 from the Old
function farK(tx, ty) { if (V3OFF()) return 0; return DIM ? dimK(tx) : clamp(dangerZ(tx, ty) / 3, 0, 1); }
// how far out it LOOKS (the night, your own light, the air, the sky, the stars, the mist, the narrowing view): on home ground the
// dark starts at the Edge (fk 1/3), not inside the Near, and is whole by the end of the Edge (fk 2/3); in another world as farK
const farV = fk => DIM ? fk : clamp((fk - 1 / 3) * 3, 0, 1);
// the zones' numbers, each reached at the far end of its zone: dz 0 the Hearth, 1 the Near, 2 the Edge, 3 the Far, 4 the Old
// (between, they run smoothly; whole numbers round down). DESIGN_danger §2
const DZT = {
  capD: [2, 3, 4, 5, 6], capN: [2, 5, 6, 7, 8], capU: [5, 5, 5, 6, 7], pace: [1.4, 1, .85, .7, .6], mix: [0, 0, .25, .4, .55],
  elder: [0, .03, .07, .12, .18], ward: [0, 1, 1.5, 2, 2.5], pack: [0, 0, .15, .3, .45], amb: [0, 0, .03, .06, .10]
};
function zv(k, z) { const A = DZT[k], u = clamp(z, 0, 4), i = min(3, floor(u)); return lerp(A[i], A[i + 1], u - i); }
const zvi = (k, z) => floor(zv(k, z) + 1e-9);
// the Hearth: home ground for 200 tiles round the fire, on the surface
const atHearth = (tx, under) => !DIM && !under && reachD(tx) < ZONE_D[0];
// how strong: hp and damage by dangerS 0-4
const DS_HP = [.75, 1, 1.5, 2.2, 2.8], DS_DMG = [.7, 1, 1.3, 1.6, 1.9];
const DIM_HP = { 1: 2.2, 2: 2.0, 3: 1.7, 4: 1.8, 5: 1.6, 6: 1.6, 7: 1.4 };
const tabAt = (A, s) => { const u = clamp(s, 0, 4), i = min(3, floor(u)); return lerp(A[i], A[i + 1], u - i); };
// a creature just born out there is made stronger (or, by the fire, a little weaker). Once each. Never a guardian,
// its brood, a tendril, or anything in the arenas, the Wilds or Free Forge. (mkEnemy itself keeps the base stats)
function dangerScale(e, tx, ty) {
  if (!e || e.dsc || e.boss || e.minion || e.root || e.isBoss || V3OFF()) return e;
  e.dsc = 1; const s = dangerS(tx, ty), D = DIFF();
  let hk = tabAt(DS_HP, s) * (D.foeHp || 1), dk = tabAt(DS_DMG, s) * (D.foeDmg || 1);
  if (DIM) { hk *= DIM_HP[DIM] || 1; dk *= 1.15; }
  e.hp = e.maxhp = max(1, round(e.maxhp * hk));
  if (e.fighter || e.hollow) e.dmgMul = (e.dmgMul || 1) * dk; else e.dmgK = dk;
  return e;
}
// ---------------- one hand for every blow a creature deals ----------------
// set around each creature's (and guardian's) tick: read by hurtFighter and by spawnProj for shots with no owner
let HURT_K = 1, HURT_E = null;
// cached each tick for the local player
function tickDanger() {
  const p = G.p;
  if (!p || V3OFF()) { G.dz = 0; G.fk = 0; G.fv = 0; G.seal = null; G.fireReg = false; return; }
  const ptx = floor((p.x + 3) / T), pty = floor((p.y + 10) / T);
  G.dz = dangerZ(ptx, pty); G.fk = farK(ptx, pty); G.fv = farV(G.fk);
  if (G.time % 20 === 0) G.fireReg = fireNear(ptx, pty, 6, 6);
  sealTick(); cairnTick(); ambTick();
  if (G.time % 30 === 0) for (const f of G.fighters) if (f.minion && (f.minion.dead || (G.boss !== f.minion && G.duel !== f.minion))) { f.dead = true; f.gone = true; }
}
// a co-op friend's own place in the dark, set into G.dz / G.fk / G.fv while a creature after that friend ticks (the caller puts
// the host's back). Worked out again every 8 ticks, kept on the friend
function peerDark(f) {
  const k = G.time >> 3; if (f.dkT !== k) { f.dkT = k; if (V3OFF()) f.dkz = f.dkf = 0; else { const tx = floor((f.x + 3) / T), ty = floor((f.y + 10) / T); f.dkz = dangerZ(tx, ty); f.dkf = farK(tx, ty); } }
  G.dz = f.dkz; G.fk = f.dkf; G.fv = farV(f.dkf);
}
// ---------------- light is safety ----------------
// a burning fire or furnace, or the camp, within rx columns and ry rows
function fireNear(tx, ty, rx = 10, ry = 6) {
  if (SPOTS.camp && abs(tx - SPOTS.camp.x) < rx && abs(ty - SPOTS.camp.y) < ry + 4) return true;
  for (const [i, s] of STN) if ((s.t === FIRE || s.t === FURNACE) && s.fuel > 0 && abs(i % WW - tx) < rx && abs(((i / WW) | 0) - ty) < ry) return true;
  return false;
}
// nothing is born where a lamp burns or a fire is lit
function lightSafe(tx, ty) { return lampSafe(tx) || fireNear(tx, ty, 10, 6); }
// how much likelier a ward is here: none by the fire, more far out; in another world a little more toward its far end
// (only for a creature born in the world, by spawnMob, which marks it e.zw: wardRoll alone keeps its old odds)
function wardZ(e) { if (V3OFF() || !e.zw) return 1; const tx = floor((e.x + (e.w || 0) / 2) / T), ty = floor((e.y + (e.h || 0)) / T); if (DIM) return 1 + .75 * dimK(tx); if (atHearth(tx, realmAt(tx, ty) !== 'surface')) return 0; return zv('ward', dangerZ(tx, ty)); }
// ---------------- the spawn tables of home ground ----------------
// the caps for where you stand (an ambush may go over them)
function dzCap(realm, under, night, z, home) {
  const D = DIFF(); let n;
  if (realm === 'drift') n = 3;
  else if (under) n = zvi('capU', z);
  else if (home) n = DZT.capN[0];
  else n = traitCap(zvi(night ? 'capN' : 'capD', z), night, false) + seasonCap(night);
  return max(1, n + (home ? 0 : D.cap || 0));
}
// passives: what does not hunt
const DZ_PASSIVE = new Map();
function isPassive(type) { let v = DZ_PASSIVE.get(type); if (v === undefined) { v = !(mkEnemy(type, 0, 0).dmg > 0); DZ_PASSIVE.set(type, v); } return v; }
// by the fire: by day only what does not hunt; at night a mote, a husk or a bat, and the land's own animals (in their room: PREY)
const HEARTH_NIGHT = [['mote', 3], ['husk', 2], ['bat', 2]], HEARTH_DAY = [['ashhare', 3], ['willowhen', 2]];
function hearthList(list, night) {
  if (night) return HEARTH_NIGHT.concat(list.filter(m => PREY.has(m[0])));
  const L = list.filter(m => isPassive(m[0])); return L.length ? L : HEARTH_DAY;
}
// the Near gives the gentle beasts a little more room
function nearList(list) { return list.map(m => isPassive(m[0]) ? [m[0], m[1] + 2, m[2], m[3]] : m); }
// [type, weight, night only, max about, pack size, extra]
const ZMOBS = {
  2: [['ashwolf', 5, 1, 0, 3], ['husk', 3], ['thornback', 2]],
  3: [['ashwolf', 5, 0, 0, 4, 'night2'], ['stalker', 2, 1, 1], ['golem', 1, 1, 1], ['hollow2', 2, 1], ['mistwraith', 2, 0, 0, 0, 'fog']],
  4: [['ashwolf', 5, 0, 0, 5], ['stalker', 3, 0, 2, 0, 'nightcave'], ['umbralknight', 1, 1, 1], ['moonwretch', 2, 1], ['warband', 2], ['golem', 1]]
};
const countType = type => { let n = 0; for (const e of G.enemies) if (!e.dead && e.type === type) n++; return n; };
function zonePick(zone, night, under) {
  const T0 = ZMOBS[zone]; if (!T0) return null; const L = [], hard = SETTINGS.diff === 'hard' ? 1 : 0;
  for (const m of T0) {
    if (m[2] && !night) continue; let w = m[1];
    if (m[5] === 'night2' && night) w *= 2; if (m[5] === 'fog' && !(wxFog() > .3)) continue; if (m[5] === 'nightcave' && !night && !under) continue;
    if (m[3] && countType(m[0] === 'hollow2' ? '' : m[0]) >= m[3] + (m[0] === 'stalker' ? hard : 0)) continue;
    L.push(m);
  }
  let s = 0; for (const m of L) s += m[1] * (m[5] === 'night2' && night ? 2 : 1); let r = Math.random() * s;
  for (const m of L) { r -= m[1] * (m[5] === 'night2' && night ? 2 : 1); if (r <= 0) return m; } return L[0] || null;
}
// the zone's own creatures, at the spot found: true when it made something
function zoneSpawn(m, tx, ty, ptx, pty, under) {
  const type = m[0];
  if (type === 'ashwolf') { spawnPack(m[4] || 3, tx, ty, ptx, pty, under); return true; }
  if (type === 'hollow2') { for (let k = 0; k < 2; k++) spawnHollow((tx + k * 2) * T + 1, (ty - 3) * T); return true; }
  if (type === 'warband') { for (let k = 0; k < 2; k++) spawnHollow((tx + k * 2) * T + 1, (ty - 3) * T); hollowCaptain(tx + 4, ty); return true; }
  // (each goes on its way after a while out of sight, as the land's creatures do: ROAM_T; not the stalker, which hunts)
  if (type === 'mistwraith' || type === 'umbralknight' || type === 'moonwretch' || type === 'golem' || type === 'stalker' || type === 'husk' || type === 'thornback') { const e = spawnMob(type, tx, ty); if (type !== 'stalker') e.roam = 1; return true; }
  return false;
}
// a pack: the first leads; half of them come from the other side of you
function spawnPack(n, tx, ty, ptx, pty, under) {
  const id = G.time * 7 + (Math.random() * 1e3 | 0), tx2 = 2 * ptx - tx, ty2 = inW(tx2, pty) ? groundSpot(tx2, pty, under) : -1; let lead = null;
  for (let k = 0; k < n; k++) {
    const far = k >= ceil(n / 2) && ty2 >= 0 && !lightSafe(tx2, ty2), x = far ? tx2 + (k - ceil(n / 2)) * 2 * sign(tx2 - ptx) : tx + k * 2 * sign(tx - ptx), y = far ? ty2 : ty;
    if (lead && lightSafe(x, y)) continue;   // (none of them is born by a lit lamp or a fire)
    const e = spawnMob('ashwolf', x, y); e.pack = id; e.roam = 1;   // (a pack that has not found you moves on; once it howls, it hunts: tickEnemy)
    if (!lead) { lead = e; e.lead = 1; e.hp = e.maxhp = round(e.maxhp * 1.6); }
  }
  return lead;
}
// a HOLLOW CAPTAIN, as a lair makes one, scaled for where it stands
function hollowCaptain(tx, ty) { const h = lairHollow('captain', tx, ty); if (h) h.lair = 0; return h; }   // (lairHollow carries spawnHollow's scale over: once only)
// ---------------- ambushes ----------------
// a cue, and a second later they come from both edges of the view at once
function ambushTry(p, ptx, pty, z, night, under) {
  if (!(night || (under && z >= 3)) || G.time < (G.ambT || 0) || G.amb) return false;
  const ch = zv('amb', z) * (DIFF().ambush || 1); if (!(ch > 0) || Math.random() >= ch || lightSafe(ptx, pty)) return false;
  const zone = z >= 3 ? 4 : z >= 2 ? 3 : 2, wolves = zone === 2 || Math.random() < .5, hard = SETTINGS.diff === 'hard', easy = SETTINGS.diff === 'easy' || !DIFFS[SETTINGS.diff];
  G.amb = { t: G.time + 60, zone, wolves, under, who: p }; G.ambT = G.time + (hard ? 3000 : easy ? 7000 : 4500);
  // (the cue is heard by the one it is for: here, or on a friend's own game)
  if (!p.remote) ambushCue(wolves); else if (p.coop && netHost()) { const P = COOP.peers.get(p.peer); if (P && P.ok) sendTo(P, { t: 'cue', w: wolves ? 1 : 0 }); }
  return true;
}
function ambushCue(wolves) { if (wolves) sfx('howl', 0); else ambSound(s => { for (let k = 0; k < 3; k++) noise(.08, .04, 300, 500, 1, 'bandpass', k * .33); }); }
// (with friends here the spawns take turns between you: an ambush waits for the turn of the one it is for; it is dropped only
//  if that one has died or gone, or its turn never comes)
function ambushTick() {
  const A = G.amb; if (G.time < A.t) return; const p = A.who;
  if (!p || p.dead || p.gone || G.time > A.t + 300) { G.amb = null; return; }
  if (p !== G.p) return; G.amb = null;
  const ptx = floor((p.x + 3) / T), pty = floor((p.y + 10) / T), edge = ceil(VS.vw / T / 2) + 1, Z = A.zone;
  const nW = Z === 2 ? 3 : Z === 3 ? 4 : 5, nH = Z === 3 ? 2 : 3;
  for (const s of [-1, 1]) {
    const tx = ptx + s * edge; if (!inW(tx, pty)) continue; const ty = groundSpot(tx, pty, A.under); if (ty < 0 || lightSafe(tx, ty)) continue;
    if (A.wolves) { const k = s < 0 ? floor(nW / 2) : nW - floor(nW / 2); const id = G.time * 7 + 3; for (let q = 0; q < k; q++) { const e = spawnMob('ashwolf', tx + s * q * 2, ty); e.pack = id; e.aggro = 1; if (q === 0 && s > 0) { e.lead = 1; e.howled = 1; e.hp = e.maxhp = round(e.maxhp * 1.6); } } }
    else { const k = s < 0 ? floor(nH / 2) : nH - floor(nH / 2); for (let q = 0; q < k; q++) spawnHollow((tx + s * q * 2) * T + 1, (ty - 3) * T); if (Z === 4 && s > 0) hollowCaptain(tx + s * 4, ty); }
  }
}
// ---------------- named elders ----------------
const ENAME_A = ['Grev', 'Ush', 'Morr', 'Kael', 'Vey', 'Thal', 'Brann', 'Sil', 'Odd', 'Rusk', 'Hesk', 'Ivo'];
const ENAME_B = ['the Ashen', 'Who Waits', 'the Unlit', 'Ninefang', 'the Last', 'Who Was Kept', 'the Kneeling', 'of No Hearth', 'the Cold', 'Twice-Woken'];
// an elder far out has a name (and from the Old, one more thing: a ward, or blows that burn). Other worlds: past 1500 tiles
function elderName(e, tx, z) {
  if (!e || !e.elder || V3OFF()) return e;
  if (DIM ? abs(tx - X0) < 1500 : z < 2.5) return e;
  const h = hh(tx, 8401, SEED); e.ename = ENAME_A[floor(h * 12)] + ' ' + ENAME_B[floor(h * 120) % 10];
  if (!DIM && z >= 3) { if (hh(tx, 8402, SEED) < .5) e.warded = true; else e.burnA = 1; }
  return e;
}
// ---------------- the Ashen Wolf ----------------
const WOLF_PAL = { a: '#5f5a69', b: '#3a3340', c: '#ff7a2a', d: '#2a2430' }, WOLF_T = ['..........aa.', '.........abba', '.aaaaaaaaabcb', 'abbbbbbbbbbb.', 'bbbbbbbbbbb..'];
let WOLF = null;
function wolfArt() { if (!WOLF) WOLF = [spr(WOLF_T.concat(['.dd.....dd...', '.d.d...d.d...', '.d..d..d..d..']), WOLF_PAL), spr(WOLF_T.concat(['..dd...dd....', '..dd...dd....', '.d..d.d..d...']), WOLF_PAL)]; return WOLF; }
mob('ashwolf', { w: 12, h: 7, hp: 60, dmg: 12, contact: false, canStep: true, kbRes: .3, name: 'Ashen Wolf' }, (e, p, dx, dy, dist) => {
  // the leader howls when it first sees you, and the whole pack comes
  if (e.lead && !e.howled && dist < 320 && !p.dead) { e.howled = 1; if (near(e)) sfx('howl', 0); for (const q of G.enemies) if (q.pack === e.pack) q.aggro = 1; }
  MOBX.gloamhound.ai(e, p, dx, dy, e.aggro && dist < 760 ? min(dist, 300) : dist);
}, (e, x, y, o) => {
  const a = MOBSPR.hound0, b = MOBSPR.hound1, W = wolfArt(); MOBSPR.hound0 = W[0]; MOBSPR.hound1 = W[1];
  try { MOBX.gloamhound.draw(e, x, y, o); } finally { MOBSPR.hound0 = a; MOBSPR.hound1 = b; }
});
DROPS.ashwolf = [['hide', .7, 1, 2], ['bone', .6, 1, 2], ['meat', .8, 1, 2]];
// ---------------- the Ashstalker: it moves only while your back is turned ----------------
const STALK_WIND = () => SETTINGS.diff === 'hard' ? 14 : SETTINGS.diff === 'normal' ? 18 : 22;
function stalkLit(e, p, dist) {
  const it = p.remote ? IT[p.wid] : heldItem(); if (it && it.id === 'torch' && dist < 110) return true;   // (a friend's torch is the one in their hand)
  const tx = floor((e.x + e.w / 2) / T), ty = floor((e.y + e.h) / T) - 1; return lampSafe(tx) || fireNear(tx, ty, 14, 8);
}
const twig = e => { if (near(e)) ambSound(() => noise(.03, .05, 900, 1400)); };
mob('stalker', { w: 7, h: 20, hp: 140, dmg: 22, contact: false, canStep: true, kbRes: .4, hunt: true, name: 'Ashstalker' }, (e, p, dx, dy, dist) => {
  grav(e); if (e.state === 'idle' || e.state === 'chase') e.state = 'shadow';
  const side = -sign(dx) || 1, seen = !p.dead && (p.face || 1) === side, adx = abs(dx);
  if (e.hp0 !== undefined && e.hp < e.hp0) e.hits = (e.hits || 0) + 1; e.hp0 = e.hp;
  if (e.state !== 'flee' && (e.hits >= 2 || stalkLit(e, p, dist))) { e.state = 'flee'; e.t = 0; e.hits = 0; }
  switch (e.state) {
    case 'shadow': {
      e.dir = sign(dx) || 1; const want = adx > 230 ? e.dir : adx < 150 ? -e.dir : 0, nx = floor((e.x + e.w / 2 + want * 10) / T), ny = floor((e.y + e.h) / T) - 1;
      if (!seen && !p.dead && want && dist < 700 && !lightSafe(nx, ny)) { e.vx = approach(e.vx, want * 1.3, .1); if (!e.mv || e.t % 50 === 0) twig(e); e.mv = 1; if (e.onGround && e.hitWall) e.vy = -3.6; }
      else { e.vx = approach(e.vx, 0, .3); e.mv = 0; }
      if (!p.dead && dist < 400 && abs(dy) < 60 && ((!seen && adx < 150) || p.hp < p.maxhp * .4 || (p.atk && adx > 40 && adx < 260))) { e.state = 'windup'; e.t = 0; e.vx = 0; }
      break;
    }
    case 'windup': e.vx *= .6; e.dir = sign(dx) || e.dir; if (e.t >= STALK_WIND()) { e.state = 'rush'; e.t = 0; e.hitP = false; if (near(e)) sfx('swing', 0); } break;
    case 'rush': e.vx = e.dir * 3.4; if (e.onGround && e.hitWall) e.vy = -3.6;
      if (!e.hitP && !p.dead && overlap(e, p)) { e.hitP = true; if (hitP(e, e.dmg, { kx: e.dir * 3, ky: -2 })) applyStatus(p, 'bleed', e, { d: 90 }); e.state = 'flee'; e.t = 0; }
      else if (e.t > 40) { e.state = 'flee'; e.t = 0; } break;
    case 'flee': e.dir = -(sign(dx) || 1); e.vx = approach(e.vx, e.dir * 2, .15); if (e.onGround && e.hitWall) e.vy = -3.8; if (e.t > 120 && !stalkLit(e, p, dist)) { e.state = 'shadow'; e.t = 0; } break;
    default: e.state = 'shadow';
  }
  e.ph += abs(e.vx) * .3; moveBody(e);
}, (e, x, y, o) => drawEnt(32, 16, 28, c => {
  c.scale(e.dir || 1, 1); const st = e.state, lean = st === 'rush' ? .35 : st === 'windup' ? -.15 : 0, wk = sin((e.ph || 0) * 1.4) * 1.5;
  c.rotate(lean);
  rc(c, '#17121f', -2, -20, 4, 4); rc(c, '#17121f', -2, -16, 4, 9); rc(c, '#17121f', -3 + round(wk), -7, 2, 7); rc(c, '#17121f', 1 - round(wk), -7, 2, 7);
  rc(c, '#17121f', st === 'windup' ? -5 : 1, -15, 2, st === 'windup' ? 3 : 8); rc(c, '#17121f', st === 'windup' ? 3 : 2, st === 'windup' ? -19 : -15, 2, st === 'windup' ? 6 : 8);
  rc(c, '#ffd35a', 0, -19, 1, 1); rc(c, '#ffd35a', 2, -19, 1, 1);
}, x + e.w / 2, y + e.h, { flash: o.flash || (e.state === 'windup' && (e.t >> 2) & 1), ly: -10, unlit: 1, alpha: e.state === 'shadow' && !e.mv ? .92 : 1 }));
DROPS.stalker = [['hollow_ash', 1, 1, 2], ['shard', .3, 1, 1]];
// ---------------- the cairn: dying out there leaves your materials in the ash ----------------
// (never the pieces of a way on: the ring's fragments, the guardians' sigils and hearts, the lore finds and the keys' own makings)
const CAIRN_KEEP = new Set(['warden_sigil', 'glass_sigil', 'keeper_sigil', 'storm_sigil', 'tyrant_core', 'heartseed', 'prism_heart', 'stag_antler', 'mainspring', 'thunder_heart', 'dawn_heart',
  'cradle_ash', 'ring_rivet', 'warden_seal', 'unmade_key', 'cold_coal', 'arc_compass', 'pale_root', 'fallen_glass']);
const CAIRN_MAT = it => it.type === 'mat' && !it.relic && !it.found && !it.key && !it.offering && !CAIRN_KEEP.has(it.id) && !FRAGS.includes(it.id);
function cairnDrop(f) {
  if (f !== G.p || V3OFF() || !DIFF().cairn || WORLD.guest) return;
  const dz = G.dz || 0; if (!(dz >= 1 || G.boss || DIM)) return;
  const all = dz >= 2, items = [];
  for (let i = 0; i < inv.length; i++) {
    const s = inv[i]; if (!s) continue; const it = IT[s.id]; if (!it) continue;
    const k = CAIRN_MAT(it) ? (all ? s.n : ceil(s.n / 2)) : it.type === 'food' && all ? ceil(s.n / 2) : 0;
    if (k > 0) { const q = items.find(a => a[0] === s.id); if (q) q[1] += k; else items.push([s.id, k]); s.n -= k; if (s.n <= 0) inv[i] = null; }
  }
  if (!items.length) return;
  G.cairn = { x: round(f.x + 3), y: round(f.y + f.h), dim: DIM | 0, items, w: WORLD.id }; G.dirty = true;
}
function cairnSave() { const c = G.cairn; return c ? { x: c.x, y: c.y, dim: c.dim, items: c.items.map(a => [a[0], a[1]]) } : 0; }
function cairnLoad(c) {
  if (!c || typeof c !== 'object' || !isFinite(c.x) || !isFinite(c.y) || !isFinite(c.dim) || !Array.isArray(c.items)) return null;
  const items = c.items.filter(a => Array.isArray(a) && typeof a[0] === 'string' && IT[a[0]] && isFinite(a[1]) && a[1] > 0).map(a => [a[0], min(9999, a[1] | 0)]);
  return items.length ? { x: +c.x, y: +c.y, dim: clamp(c.dim | 0, 0, 7), items, w: WORLD.id } : null;   // (w: the world it lies in, never saved: it is read from that world's own save)
}
// (your own world only: it does not follow you into a friend's)
const cairnHere = () => G.cairn && !WORLD.guest && G.cairn.w === WORLD.id && (G.cairn.dim | 0) === (DIM | 0) && !V3OFF();
function cairnInteract(L) { if (!cairnHere()) return; const c = G.cairn; L.push({ x: c.x, y: c.y - 4, r: 16, label: 'the ash you left', act: cairnTake }); }
function cairnTake() {
  const c = G.cairn; if (!c || !cairnHere()) return; G.cairn = null; G.dirty = true;
  for (const [id, n] of c.items) { const left = addItem(id, n); if (left > 0) spawnDrop(id, left, c.x, c.y - 6); }
  sfx('pickup', 0); burst(c.x, c.y - 3, 16, ['#5f5a69', '#8d8794', '#ff7a2a'], 1.6, 30, { g: .03 });
}
function cairnTick() { const c = G.cairn; if (!c || !cairnHere() || G.time % 9 || abs(c.x - G.p.x) > 400) return; P(c.x + frand(-3, 3), c.y - 4, frand(-.1, .1), -.35, 34, fpick(['#ff7a2a', '#ffd35a']), { glow: 1, g: -.005 }); }
// the heap: drawn in the world with the rest (lit), and its ember on the glowing layer
function drawCairn(al) {
  const c = G.cairn; if (!c || !cairnHere() || abs(c.x - G.cam.x - VS.vw / 2) > VS.vw) return;
  drawEnt(16, 8, 10, q => { rc(q, '#6f6a7a', -5, -2, 10, 2); rc(q, '#8d8794', -4, -4, 8, 2); rc(q, '#b4aec0', -3, -5, 6, 1); rc(q, '#d0cad8', -1, -6, 3, 1); rc(q, '#4d4856', -5, -1, 10, 1); rc(q, '#3a3440', -2, -3, 1, 1); rc(q, '#3a3440', 2, -2, 1, 1); }, c.x, c.y, { ly: -3 });
}
function drawCairnEmber(f) { const c = G.cairn; if (!c || !cairnHere()) return; f.globalAlpha = .6 + .4 * sin(G.time * .09); f.fillStyle = '#ff7a2a'; f.fillRect(c.x - 1, c.y - 5, 2, 1); f.fillStyle = '#ffd35a'; f.fillRect(c.x, c.y - 5, 1, 1); f.globalAlpha = 1; }
// ---------------- sealed arenas ----------------
function sealFor(b) {
  if (b.type === 'boss') return { x0: (SHRINE_X - 30) * T, x1: (SHRINE_X + 30) * T + 8 };
  if (b.type === 'keeper') { const F = SPOTS.forge; return F ? { x0: (F.x0 - 6) * T, x1: (F.x1 + 6) * T + 8 } : null; }
  if (b.type === 'shepherd' || !DIM || !DIMP[DIM]) return null;
  const R = DIMP[DIM].arenaR + 1; return { x0: (DARENA_X - R) * T, x1: (DARENA_X + R) * T + 8 };
}
function sealTick() {
  const b = G.boss;
  // (a guest's guardian is the host's, seen from afar: it never shuts a guest in)
  if (!b || b.dead || b.state === 'dying' || b.ghost || netGuest()) { G.seal = null; return; }
  // (it shuts only round one who already stands inside its ground: nobody is dragged in from outside)
  if (!G.seal && b.state !== 'intro' && !b.noSeal) { const S = sealFor(b), p = G.p; if (!S) b.noSeal = 1; else if (p && !p.dead && p.x >= S.x0 && p.x + p.w <= S.x1) G.seal = S; }
  const S = G.seal; if (S && G.time % 4 === 0) { const y = G.p.y + 20; for (const x of [S.x0, S.x1]) if (abs(x - G.p.x) < VS.vw) P(x + frand(-2, 2), y - frand(0, 40), frand(-.1, .1), -frand(.3, .8), 40, fpick(['#ff7a2a', '#ffd35a', '#ff9a3d']), { glow: 1, g: -.004 }); }
}
// the player's x is held inside, after it moves
function sealClamp(f) { const S = G.seal; if (!S || f !== G.p || f.dead) return; if (f.x < S.x0) { f.x = S.x0; if (f.vx < 0) f.vx = 0; } else if (f.x + f.w > S.x1) { f.x = S.x1 - f.w; if (f.vx > 0) f.vx = 0; } }
// ---------------- the guardians ----------------
// THE ONE TABLE TO TUNE. hp: each guardian's health on TRUE (normal), one player, before DIFF().bossHp; dmgK: how hard it hits
// (through HURT_K; moves in steps of .05); idle: how much of its waiting it skips (MOBX guardians only).
// Vesper fights on the fighter rig: dm1 / dm2 / dmE are her blows' weight in her two phases and her echoes' (dmgMul), and tellX
//   the frames her wind-ups show beyond the tell floor (rigTell: her fast art needs them to be read at all). With her poise and
//   the read clash (rigPoise, rigRead), tuned on TRUE with the iron sword and iron armour, six runs of each bot: fight.py's beat
//   bot (never dodges) lost 1.62 lives in 47 s, its masher 10.9, its read bot .34; trade.py's stand-and-swing 2.0; duel.py's bot
//   that dodges 12 frames into a tell 1.37 (one that stops swinging at the tell and dodges 16 frames in: .75).
// hp0 is SPEC 4.7's table; hp is the final tuning with part A's ladder merged (v3/int): fight.py's beat bot, every run pooled
//   (9 to 16 a guardian, each time scaled to the health it fought), hp = round50(hp * targetMid / measured) on DESIGN_danger 7.2's
//   bands; dmgK moved in steps of .05 where standing and swinging cost under 3 lives (the Matriarch, the Shepherd, the Horologist).
const BT = {
  boss: { hp0: 1950, hp: 1500, dmgK: 1.1, idle: 0 }, vesper: { hp0: 1000, hp: 1650, dmgK: 1, idle: 0, dm1: .6, dm2: .7, dmE: .55, tellX: 6 }, keeper: { hp0: 3600, hp: 7050, dmgK: 1.15, idle: 0 },
  slagtyrant: { hp0: 9000, hp: 9500, dmgK: 1.2, idle: .6 }, rootmother: { hp0: 8000, hp: 11600, dmgK: 1.25, idle: .6 }, matriarch: { hp0: 9500, hp: 7150, dmgK: 1.35, idle: .4 },
  shepherd: { hp0: 6000, hp: 14750, dmgK: 1.3, idle: .4 }, winterstag: { hp0: 10000, hp: 17300, dmgK: 1.3, idle: .3 }, horologist: { hp0: 6500, hp: 5850, dmgK: 1.6, idle: .3 },
  stormwright: { hp0: 5000, hp: 4800, dmgK: 1.2, idle: 0 }, hollowking: { hp0: 17500, hp: 25800, dmgK: 1.35, idle: .3 }
};
const VESPER_CAP = .3;   // the most of your health one blow of Vesper's takes (hurtFighter)
// a guardian's blow you read and dodged went wide: its chain is broken and it must set itself again before the next,
// so the dodge buys the answer it promises (a guardian on the fighter rig, Vesper; called from hurtFighter's dodge)
const READ_GAP = 30;
// and no blow of a guardian's lands on you again before you have had this long on your feet to read the next (a duel's blows
// otherwise leave the arena's 7 frames, so a long thrust struck twice while you still reeled)
const GUARD_INV = 12;
function blowRead(v) { const B = v.ai; if (!B || V3OFF()) return; B.chainN = 0; B.chainH = false; B.plan = null; B.atkCd = max(B.atkCd, READ_GAP); v.openT = G.time + READ_GAP + 20; }   // (and it lies open to light blows meanwhile: rigPoise)
// the Furnace Breath's flames stop at stone: how many frames a flame from (x, y), going at angle a with speed v (slowing x.985
// a frame), lives before it meets a solid tile (at most life); splash: a spark flies back off the stone where it struck
function breathLife(x, y, a, v, life, splash) {
  const c = cos(a), s = sin(a), far = v * (1 - pow(.985, life)) / .015; let r = 0;
  while (r < far && !solidAt(floor((x + c * r) / T), floor((y + s * r) / T))) r += 3;
  if (r >= far) return life;
  if (splash) P(x + c * (r - 2), y + s * (r - 2), -c * frand(.3, 1), frand(-1.2, -.3), 12, fpick(['#ffd35a', '#ff8a3d']), { glow: 1, g: .05 });
  const q = 1 - r * .015 / v; return q > 0 ? max(1, floor(Math.log(q) / Math.log(.985))) : life;
}
const btype = b => b.type === 'boss' ? 'boss' : b.name === 'VESPER' ? 'vesper' : b.type;
// a guardian wakes: its health for this difficulty and this many of you, and one more try counted
function bossTune(b) {
  if (!b || V3OFF()) return b; const k = btype(b), B = BT[k]; if (!B) return b;
  const n = netHost() && COOP.peers ? COOP.peers.size + 1 : 1;
  b.hp = b.maxhp = round(B.hp * (DIFF().bossHp || 1) * (1 + .5 * (n - 1))); b.dmgK = B.dmgK; b.bt = B;
  G.flags['try_' + k] = (G.flags['try_' + k] | 0) + 1; return b;
}
// a tendril of the Rootmother struck while it stands is cut, and falls; cut three of one volley and she recoils, open
function tendrilCut(e, b) {
  if (e.cut || !(e.up > .5) || V3OFF()) return; e.cut = 1; e.t = max(e.t, (b.RS || 45) + 70); burst(e.x + 3, e.y + 4, 10, ['#3a5a3a', '#a83a4a', '#6ff0c0'], 1.8, 22);
  if (b.cutV !== e.vol) { b.cutV = e.vol; b.cutN = 0; }
  if (++b.cutN >= 3 && b.state !== 'bloom' && b.state !== 'dying' && b.state !== 'intro' && b.state !== 'recoil') { b.state = 'recoil'; b.t = 0; b.cutN = 0; sfx('hit2', 0); addShake(4); }
}
// it falls: how many tries it took (the first time only)
function bossWon(k) { if (V3OFF()) return; if (!G.flags['won_' + k]) G.flags['won_' + k] = G.flags['try_' + k] | 0 || 1; }
// every damaging blow is announced for at least this many frames
const TELLF = () => max(10, 14 + (DIFF().tell || 0));
// a guardian on the fighter rig (Vesper and her echoes) shows each blow that long too: atkWind holds its wind-up to f.tellW,
// and while it winds up it is lit pale (drawFighter: TELL_TINT) and throws a glint of frost as it starts
const TELL_TINT = [205, 255, 250, .5];
function rigTell(f, x) { if (f && !V3OFF()) f.tellW = TELLF() + (x || 0); return f; }
function rigTellTick(f) {
  const a = f.atk; if (!f.tellW || !a || a.phase !== 0 || a.pt !== 1) return;
  const hx = f.x + 3 + (a.face || f.face || 1) * 7, hy = f.y + 8; sparks(hx, hy, 6, a.face || f.face || 1, 1.6, ['#ffffff', '#c9fff6', '#8ff5e6']); G.trails.push({ kind: 'ring', x: hx, y: hy, r: 9, life: 10, max: 10 });
  if (near(f)) sfx('tele', 0);
}
// POISE: a guardian on the fighter rig (Vesper, her echoes) is not stopped by light blows while it stands ready or shows its tell
// and strikes: they hurt it but neither stop it nor move it, so a hand that keeps swinging eats the blow that comes, and one
// that stops and reads the tell dodges, clashes or answers it. It reels as before when it lies open: in a blow's recovery, and
// while it still reels (from a blow taken open, or a clash), and for a while after you dodge one of its blows (blowRead). What breaks it even so: a heavy struck on the
// bright glint, a riposte after a perfect dodge, and a clash (tryClash, before this). (Free Forge and the arenas: no tellW)
function rigPoise(f, o) {
  if (!f.tellW || V3OFF() || o.env || o.dot || o.link || f.openT > G.time) return false; const a = f.atk;
  if (a ? a.phase > 1 || a.rushed : f.hurtT > 0 || f.state !== 'normal') return false;
  const b = o.by && o.by.atk; return !(b && ((b.btn === 'H' && b.beat === 2) || b.rip));
}
// a clash against such a guardian is a read: a blow begun in the second half of its tell, by a hand that had stopped swinging
// once the tell showed (you saw it, waited, and met it), turns its blow aside, whichever of the two lands first; any other blow
// (swung on in a chain, or blind) does not, and if it reaches the guardian late in its wind-up the guardian turns it aside
// instead (tryClash). rigMark (tickDuel) marks when each blow began (a.t0) and when its fighter last stood with no blow (a.free)
function rigMark(f) { const a = f.atk; if (!a) { f.freeT = G.time; return; } if (a.t0 === undefined) { a.t0 = G.time; a.free = f.freeT === undefined ? -1e9 : f.freeT; } }
const rigRead = (g, a) => !!(g && g.tellW && g.atk && g.atk.phase < 2 && a && !a.rushed && !V3OFF() && g.atk.t0 !== undefined && a.t0 !== undefined && a.t0 >= g.atk.t0 + (g.tellW >> 1) && a.free >= g.atk.t0);
function rigBlindClash(f, o) { const by = o.by; return !!(by && by.tellW && by.atk && f.atk && !V3OFF() && by.atk.t0 !== undefined && f.atk.t0 !== undefined && !rigRead(by, f.atk)); }
function rigReadClash(f, o) { const by = o.by; return !o.env && !o.link && !o.dot && !!by && by.fighter && rigRead(f, by.atk) && tryClash(by, 0, f.x + 3, { by: f }); }
function rigPoised(f) { f.flash = 4; fsx(f, 'hit2', 0); sparks(f.x + 3, f.y + 8, 4, 0, 1.4, ['#ffffff', '#c9fff6']); }
const tellish = s => TELL.has(s) || /Prep$|Tele$|^aim/.test(s);
TELL.add('descendTele'); TELL.add('breathPrep'); TELL.add('bellowsPrep');
// the states in which a guardian lies open (its stagger, a bloom, a fall): these pass x1.43 as fast
const OPEN_ST = new Set(['stagger', 'stunned', 'bloom', 'land', 'recoil']);
// what every guardian of the other worlds shares, each tick: waits cut short, open windows shorter and capped
function bossRules(e) {
  const B = e.bt; if (!B || e.state === 'dying' || e.state === 'intro') return;
  if (e.state === 'idle' && B.idle) { e.iA = (e.iA || 0) + B.idle; if (e.iA >= 1) { e.iA--; e.t++; } }
  if (e.vuln > 1) { e.vuln = min(e.vuln, 1.35); if (OPEN_ST.has(e.state)) { e.oA = (e.oA || 0) + .43; if (e.oA >= 1) { e.oA--; e.t++; } } }
}
// at a third of its health (CRUEL: two fifths) it rages: its waits come faster. Never its warnings
const rageAt = () => V3OFF() ? .3 : DIFF().rage || .3;
// a guardian's brood, brought in at the edges of its ground
function bossAdd(b, type, x, y, o) { const e = mkEnemy(type, x, y); e.minion = b; e.px = e.x; e.py = e.y; if (o) Object.assign(e, o); if (o && o.hp) e.maxhp = o.hp; G.enemies.push(e); burst(e.x + e.w / 2, e.y + e.h / 2, 12, ['#ff7a2a', '#ffd35a', '#3a3340'], 1.8, 24, { glow: 1 }); return e; }
// ---------------- the player's own light, far out ----------------
function dangerLightK() { return V3OFF() ? 1 : 1 - .35 * (G.fv || 0); }
// a torch held: its flame at the hand, and far out, where your own light shrinks, it lights the ground and whatever stands on it
// round you, about a dozen tiles each way, warmly (points to either side at body height and a row in the topsoil; the light map
// spreads each a tile or two), and no further: the dark closes in past it. It lights no sky: the sky and the far hills keep the
// dark of a night without one (skyDark, drawVig)
const TORCH_FAR = { a: .75, b: .3, pts: [-12, -9, -6, -3, 3, 6, 9, 12], fall: 16, up: .8, gs: .9, soil: [-12, -8, -4, 0, 4, 8, 12],
  A0: 11, A1: 17.5, B0: 4 };   // the dark mask round a torch: clear to A0 tiles each way and B0 up and down, all dark by A1 (and B0 x A1/A0)
function torchLight(f) {
  addLight(f.x + 3, f.y + 6, 1, .8, .46); const k = V3OFF() ? 0 : G.fv || 0; if (k < .05) return;
  const y = f.y + 14, a = TORCH_FAR.a + TORCH_FAR.b * k, fl = TORCH_FAR.fall;
  for (const d of TORCH_FAR.pts) { const q = a * (1 - abs(d) / fl); addLight(f.x + 3 + d * T, y, q, q * .8, q * .46); }
  const q = a * TORCH_FAR.up; addLight(f.x + 3, f.y - 2 * T, q, q * .8, q * .46);
  for (const d of TORCH_FAR.soil) { const q = a * TORCH_FAR.gs * (1 - abs(d) / fl); addLight(f.x + 3 + d * T, f.y + 20 + T, q, q * .8, q * .46); }   // (and the topsoil it stands on)
}

// the night darkens with distance (after the season has had its say)
function dangerSun() { const k = G.fv || 0; if (k <= 0 || G.state !== 'play' || V3OFF() || DIM) return; const m = 1 - .5 * k * (1 - G.dn); G.sun[0] *= m; G.sun[1] *= m; G.sun[2] *= m; }
// the view narrows far out at night: the vignette closes in, and past the reach of your own light the dark is darker.
// (A torch held widens what you can see.) DARKV: a soft round mask, clear in its middle, made once.
let DARKV = null;
function darkMask() {
  if (DARKV) return DARKV; const [c, x] = mk(96, 96), d = x.createImageData(96, 96);
  for (let Y = 0; Y < 96; Y++) for (let X = 0; X < 96; X++) { const q = hypot((X - 47.5) / 48, (Y - 47.5) / 48), i = (Y * 96 + X) * 4; d.data[i] = 6; d.data[i + 1] = 4; d.data[i + 2] = 14; d.data[i + 3] = 255 * clamp((q - .2) / .3, 0, 1); }
  x.putImageData(d, 0, 0); return DARKV = c;
}
// how strong the dark mask is (from the Edge on at home (dz 1, whole at 3.25); in another world from the rift on)
const darkNK = () => clamp(DIM ? ((G.dz || 0) - .5) / 3 : ((G.dz || 0) - 1) / 2.25, 0, 1) * (1 - G.dn);
// where the dark mask stands: round the player's middle, in screen pixels
const DKP = [0, 0];
function darkAt() { const p = G.p, S = VS.s; DKP[0] = (p.x + 3 - G.rcx) * S; DKP[1] = (p.y + 10 - G.rcy) * S; return DKP; }
// the round mask (radius R: clear inside it, all dark by 2.5 R) and all dark beyond it
function darkRound(c, W, H, R, nk) { darkPut(c, W, H, darkMask(), R * 5, R * 5, nk); }
function darkPut(c, W, H, M, hw, hh, nk) {
  const [px, py] = darkAt(), x0 = px - hw, y0 = py - hh, x1 = px + hw, y1 = py + hh;
  c.globalAlpha = nk; c.drawImage(M, round(x0), round(y0), round(hw * 2), round(hh * 2)); c.fillStyle = 'rgb(6,4,14)';
  if (x0 > 0) c.fillRect(0, 0, ceil(x0), H); if (x1 < W) c.fillRect(floor(x1), 0, W - floor(x1), H); if (y0 > 0) c.fillRect(0, 0, W, ceil(y0)); if (y1 < H) c.fillRect(0, floor(y1), W, H - floor(y1));
}
// a torch held far out at night: the round mask of a night without one, widened along the ground (clear TORCH_FAR.A0 tiles each
// way, B0 up and down, all dark by A1), made once for the screen's scale, in two layers: .cv over everything (drawVig), and .sky
// under the world (skyDark), which darkens the sky and the far hills where the torch's mask is clearer than the round one, so the
// two together leave the sky as dark as on a night without a torch, and only the ground near you, and what stands on it, is lit
let DARKT = null, DARKTK = -1;
function darkTorchMask() {
  const R = VS.H * .17, key = round(T * VS.s / R * 64), TF = TORCH_FAR; if (key === DARKTK) return DARKT;
  const uq = key / 64, ar = TF.A0 * uq, br = TF.B0 * uq, rr = TF.A1 / TF.A0 - 1, hw = max(2.5, TF.A1 * uq), PX = 40, w = ceil(hw * PX) * 2, h = 200;
  const [cv, x] = mk(w, h), d = x.createImageData(w, h), [sc, sx] = mk(w, h), e = sx.createImageData(w, h);
  for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) {
    const xr = (X + .5 - w / 2) / PX, yr = (Y + .5 - h / 2) / PX, ac = clamp((hypot(xr, yr) - 1) / 1.5, 0, 1), ae = clamp((hypot(xr / ar, yr / br) - 1) / rr, 0, 1), m = min(ac, ae), i = (Y * w + X) * 4;
    d.data[i] = e.data[i] = 6; d.data[i + 1] = e.data[i + 1] = 4; d.data[i + 2] = e.data[i + 2] = 14; d.data[i + 3] = 255 * m; e.data[i + 3] = m >= 1 ? 0 : 255 * clamp(1 - (1 - ac) / (1 - m), 0, 1);
  }
  x.putImageData(d, 0, 0); sx.putImageData(e, 0, 0); DARKTK = key; return DARKT = { cv, sky: sc, hw };
}
function darkTorch(c, W, H, nk) { const M = darkTorchMask(), R = H * .17; darkPut(c, W, H, M.cv, M.hw * R, 2.5 * R, nk); }
// far out at night with a torch: the sky's own darkening, drawn under the world (renderView, just after the sky)
function skyDark(c) {
  const p = G.p; if (!p || G.state !== 'play' || V3OFF() || (G.fv || 0) < .02) return; const it = heldItem(); if (!it || it.id !== 'torch') return;
  const nk = darkNK(); if (nk < .1) return; const M = darkTorchMask(), R = VS.H * .17, hw = M.hw * R, hh = 2.5 * R, [px, py] = darkAt();
  c.imageSmoothingEnabled = true; c.globalAlpha = nk; c.drawImage(M.sky, round(px - hw), round(py - hh), round(hw * 2), round(hh * 2)); c.globalAlpha = 1; c.imageSmoothingEnabled = false;
}
function drawVig(c, W, H) {
  const p = G.p, k = G.state === 'play' && !V3OFF() && p ? G.fv || 0 : 0; if (k < .02) { c.drawImage(vigFull(W, H), 0, 0); return; }
  // (the dark mask: from the Edge on at home (dz 1, whole at 3.25); in another world from the rift on)
  const nk = darkNK(), a = .55 * k * (.5 + .5 * (1 - G.dn)) * clamp(1 - nk * 2, 0, 1);
  // (each of these is a full-screen pass: one that would hardly show is not drawn, so at most two are, and far out at night the
  //  dark mask is the only one: it darkens the edges more than vig did)
  const va = nk < .1 ? 1 : clamp(1 - nk * 2, 0, 1); if (va >= .1 && !(a >= .1 && nk < .1)) { c.globalAlpha = va; c.drawImage(vigFull(W, H), 0, 0); c.globalAlpha = 1; }
  if (a >= .1 && nk < .1) { c.drawImage(vigNarrow(W, H, k, a), 0, 0); c.globalAlpha = 1; return; }   // the design's narrowing vignette (by day, and at dusk), with the vig under it: one blit
  if (nk >= .1) { const it = heldItem(), torch = it && it.id === 'torch', R = H * (torch || it && it.glow ? .36 : .17);
    if (torch) darkTorch(c, W, H, nk); else darkRound(c, W, H, R, nk);
    darkGlints(c, nk); }
  c.globalAlpha = 1;
}
// the vig and the narrowing over it, composed into one screen-sized layer, built again only when the screen's size or their
// (quantised) strength changes: far out by day this is one full-screen pass, not two and four bars
let VIGC = null, VIGK = '', VIGF = null;
// the vig itself, scaled once to the screen (a copy at 1:1 costs far less a frame than scaling the small one up every frame)
function vigFull(W, H) { if (!VIGF || VIGF[0].width !== W || VIGF[0].height !== H || VIGF.src !== vig) { VIGF = mk(W, H); VIGF.src = vig; VIGF[1].imageSmoothingEnabled = true; VIGF[1].drawImage(vig, 0, 0, W, H); } return VIGF[0]; }
function vigNarrow(W, H, k, a) {
  const kq = round(k * 32) / 32, aq = round(a * 32) / 32, key = W + 'x' + H + ':' + kq + ':' + aq; if (key === VIGK) return VIGC[0];
  if (!VIGC || VIGC[0].width !== W || VIGC[0].height !== H) VIGC = mk(W, H); const x = VIGC[1], ix = round(W * .1 * kq), iy = round(H * .1 * kq); VIGK = key;
  x.clearRect(0, 0, W, H); x.imageSmoothingEnabled = true; x.globalAlpha = 1; x.drawImage(vigFull(W, H), 0, 0); x.globalAlpha = aq; x.drawImage(vig, ix, iy, W - 2 * ix, H - 2 * iy);
  x.fillStyle = 'rgb(10,6,24)'; x.fillRect(0, 0, W, iy); x.fillRect(0, H - iy, W, iy); x.fillRect(0, iy, ix, H - 2 * iy); x.fillRect(W - ix, iy, ix, H - 2 * iy); x.globalAlpha = 1;
  return VIGC[0];
}
// far out, what stands in the dark (outside your light, a lamp's or a fire's) shows no name and no bar: the dark hides what it hides
const DLIT = [0, 0, 0];
function hidByDark(x, y) { if (V3OFF() || G.state !== 'play' || !((G.fv || 0) > .3)) return false; lightSample(x, y, DLIT); return DLIT[0] + DLIT[1] < .4; }
// what still shows in that dark: a stalker's two eyes (you see the eyes first), and the ember of your cairn
function darkGlints(c, nk) {
  const S = VS.s, ox = G.rcx, oy = G.rcy, on = .55 + .45 * nk; c.globalAlpha = on;
  for (const e of G.enemies) { if (e.type === 'ashwolf' && !e.dead) { const x = round((e.x + e.w / 2 + (e.dir || 1) * 5 - ox) * S), y = round((e.y + 2 - oy) * S); if (x > -9 && y > -9 && x < VS.W + 9 && y < VS.H + 9) { c.fillStyle = '#ff7a2a'; c.fillRect(x, y, S, S); } continue; }
    if (e.type !== 'stalker' || e.dead || e.state === 'rush') continue; const d = e.dir || 1, x = round((e.x + e.w / 2 - ox) * S), y = round((e.y + 1 - oy) * S); if (x < -9 || y < -9 || x > VS.W + 9 || y > VS.H + 9) continue; c.fillStyle = '#ffd35a'; c.fillRect(x + (d > 0 ? 0 : -S), y, S, S); c.fillRect(x + (d > 0 ? 2 * S : -3 * S), y, S, S); }
  const q = G.cairn; if (q && cairnHere()) { const x = round((q.x - ox) * S), y = round((q.y - 5 - oy) * S); c.globalAlpha = on * (.5 + .4 * sin(G.time * .09)); c.fillStyle = '#ff7a2a'; c.fillRect(x - S, y, 2 * S, S); }
  c.globalAlpha = 1;
}
// ---------------- what you hear ----------------
const AMB = { src: null, g: null, crack: 90, howl: 1800, drip: 200, beat: 0 };
function ambSound(fn) { if (AC && !muted && !sfxHush && G.state === 'play') try { fn(); } catch (e) { } }
function ambTick() {
  if (!AC) return; const A = AMB, now = AC.currentTime;
  if (!A.g) { try { A.g = AC.createGain(); A.g.gain.value = 0; const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 380; f.Q.value = .6; A.src = AC.createBufferSource(); A.src.buffer = noiseBuf; A.src.loop = true; A.src.connect(f); f.connect(A.g); A.g.connect(master); A.src.start(); } catch (e) { A.g = null; return; } }
  const p = G.p, fk = G.fk || 0, under = (G.underK || 0) > .5, night = G.dn < .3, play = G.state === 'play' && !muted && !V3OFF() && p && !p.dead;
  if (G.time % 30 === 0) A.g.gain.setTargetAtTime(play && !under && !DIM ? (.010 + .030 * fk) * (night ? 1.5 : 1) : 0, now, .8);
  if (!play) return;
  const ptx = floor((p.x + 3) / T), pty = floor((p.y + 10) / T);
  if (under) { if (--A.drip <= 0) { A.drip = 120 + frand(180); ambSound(() => noise(.4, .015, 80, 160)); } }
  else if (--A.crack <= 0) { A.crack = 60 + frand(90); if (abs(ptx - SPAWN_X) < VIL_W + 30 && !DIM || fireNear(ptx, pty, 30, 12)) ambSound(() => noise(.05, .02, 1800, 3000)); }
  if (night && fk > .3 && --A.howl <= 0) { A.howl = 1200 + frand(1400); sfx('howl', 0); }
  if (p.hp < p.maxhp * .35 && fk > .3 && ++A.beat >= 50) { A.beat = 0; ambSound(heartThump); }
}
// your heart when you are badly hurt: lub-dub, two soft thumps, and no note
function heartThump() { noise(.12, 1.4, 160, 60, 1.2, 'lowpass'); noise(.07, .34, 300, 150, 1.5); noise(.1, 1, 170, 70, 1.2, 'lowpass', .15); noise(.06, .22, 320, 160, 1.5, 'bandpass', .15); }
