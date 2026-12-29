// ============================================================
//  THE HEARTH: you, the warden, on foot in the country.
//  You are a unit like any other (12-units.js) whose brain is the keys and the mouse:
//    WASD            walk (SHIFT: run, while the breath lasts)      the mouse       where you look, and strike
//    left button     strike: the third blow of a run is the heavy one, and takes in whoever stands beside
//    right button    guard: what comes from in front is stopped; raised at the last moment it turns the blow and staggers them
//    SPACE           roll out from under it                         E (or F)        whatever can be done here: hold it to work
//    H               a salve                                        G               a fire pot, thrown where you look
//  What you gather goes into your pack (HS.pack) and is the town's once you carry it home to the fire or a store.
//  Fall, and that life is over (63-calm.js): a hardcore world is gone with it; in a normal one you wake somewhere safe,
//  weary until dawn (64-waking.js), and the pack lies where you fell until you go back for it. In deep water you swim
//  (66-lands.js).
//    HWD        the warden's moment (never saved)                    hWardenTick     a tick of all this
//    hNearScan what could be done from where you stand (HWD.near)    hWorldClick     a press on the world itself
// ============================================================
const HWD = { near: null, act: null, danger: 0, hot: 0, fade: 0, fall: 0, combo: 0, comboT: 0, hold: 0, abuf: -99, rbuf: -99, reg: -1, spent: 0, gkey: '', perk: { carry: 0, hp: 0, find: 0, see: 0 }, told: 0, bankT: 0, putT: -9999,
  in: null, road: null, wait: 0, far: null, wantHome: 0, offer: 0, alert: null, woke: null, wakeT: -9999, swungT: -9999, fellT: -9999, fellAt: null };   // (in the keep, on the road home, and what a fall left: 64-waking.js)
// what the forge can put in your hand and on your back: c, the cost (in HCOST's order, [wood, stone, iron, ember, ...], or hC by name); forge: the level of forge it needs
const HGEAR_W = [{ n: 'A CLUB', kit: 'club', it: 'wood_club', dm: 1 }, { n: 'COPPER SWORD', kit: 'sword', it: 'copper_shortsword', dm: 1.15, c: [0, 0, 6], forge: 1 }, { n: 'IRON SWORD', kit: 'sword', it: 'iron_sword', dm: 1.5, c: [0, 0, 18], forge: 2 }, { n: 'STEEL SWORD', kit: 'sword', it: 'steel_sword', dm: 1.9, c: hC({ iron: 10, steel: 14 }), forge: 3 }];
const HGEAR_A = [{ n: 'NO ARMOUR', arm: 0 }, { n: 'LEATHER', arm: .15, c: [10, 0, 2], forge: 1 }, { n: 'MAIL', arm: .3, c: [0, 0, 20], forge: 2 }, { n: 'PLATE', arm: .42, c: hC({ iron: 12, steel: 20 }), forge: 3 }];
const HGEAR_S = { n: 'A SHIELD', c: [10, 0, 4], forge: 1 }, HGEAR_SALVE = { n: 'SALVE', c: [1, 0, 0, 0], food: 4 }, HGEAR_POT = { n: 'FIRE POT', c: [2, 0, 0, 2], forge: BALANCE_CONFIG.siege.pot.forge };   // (4.7: the bloomery makes them)
// what is carried and worn, as a save has it, made safe (the town's own: 1-hearth.js; a friend's kit: 98-together.js). e: the edge on the blade, 1 sharp to 0 blunt (96-arms.js). r: the rare blade in hand, 0 none; ch: the old chests opened (95-loot.js)
const hGearLoad = g => ({ w: clamp(g.w | 0, 0, HGEAR_W.length - 1), a: clamp(g.a | 0, 0, HGEAR_A.length - 1), sh: g.sh ? 1 : 0, salve: clamp(g.salve | 0, 0, 9), pots: clamp(g.pots | 0, 0, 9), t: clamp(g.t | 0, 0, HTOOL.length - 1), lad: clamp(g.lad | 0, 0, 9), e: clamp(num(g.e, 1), 0, 1), r: clamp(g.r | 0, 0, HBLADES.length - 1), ch: hChestLoad(g.ch) });
// what lies about to be gathered: res, how much a load is, how many loads, ticks for a load, days until it is there again (0: never)
const HNODE = {
  log: { res: 'wood', per: 4, of: 3, t: 44, lab: 'cut wood', snd: 'chop', back: 3 }, stone: { res: 'stone', per: 3, of: 3, t: 52, lab: 'break stone', snd: 'mine', back: 4 },
  berry: { res: 'food', per: 3, of: 2, t: 30, lab: 'pick berries', snd: 'pickup', back: 2 }, wreck: { res: 'iron', per: 2, of: 2, t: 58, lab: 'search the wreck', snd: 'clink', back: 0, also: ['wood', 3] },
  ore: { res: 'ore', per: 3, of: 3, t: 66, lab: 'dig ore', snd: 'mine', back: 6, tool: 1 }, shard: { res: 'ember', per: 2, of: 2, t: 60, lab: 'take the ember', snd: 'ting', back: 8 },   // (tool: the tools ore wants at least, HTOOL: a pickaxe of iron)
  crystal: { res: 'crystal', per: 1, of: 2, t: 96, lab: 'cut the crystal', snd: 'ting', back: 12, hard: 1 }   // (hard: only steel tools cut it, or what the council knows of it)
};
const hCrystalOk = () => (HS.gear.t | 0) >= 2 || hTech('crystal');
function mobileStickOn() { return stickPointer !== null; }
const hPackBlank = () => { const p = {}; for (const r of HRES) p[r] = 0; return p; };
const hPackN = () => { let n = 0; for (const r of HRES) n += HS.pack[r]; return n; };
// (6.7) something on your back the store has room for: at the hearth, E puts it down. (8.12: room as hBank puts it in:
// all of it where it fits, else the whole ones there is room for; half a place left holds nothing)
const hPackBankable = () => HRES.some(r => { const n = HS.pack[r], room = hCap() - HS.stock[r]; return n > 0 && (n <= room || floor(room + 1e-6) > 0); });
function hPackCap() { return round((24 + 6 * min(4, HS.fire) + HWD.perk.carry) * (hTech('packs') ? 1.5 : 1)) + hExtraCarry(); }   // (+: a pack mule at heel, or the coven's wagon: 60-explore.js)
// into the pack: as much as it will hold. Returns how much went in
function hPackAdd(res, n) { const k = min(n, floor(hPackCap() - hPackN() + 1e-6)); if (k <= 0) return 0; HS.pack[res] += k; G.dirty = true; return k; }
// home: what you carry goes into the store (whatever the store has no room for stays on your back)
function hBank(quiet) {
  const S = HS, got = []; for (const r of HRES) { const n = S.pack[r]; if (!n) continue; const room = max(0, hCap() - S.stock[r]), k = n <= room ? n : floor(room + 1e-6); if (k <= 0) continue; S.stock[r] += k; S.pack[r] -= k; hEver(r, k); hOvnNote(r, k, 'you'); got.push(hResN(+hNum(k), r)); }   // (6.6: whole ones, never the crumb of room a store has left: the pack stays in whole units. 8.9: the night's count has it as yours: 87-morning.js)
  if (got.length) { G.dirty = true; sfx('pickup', 0); hSay('You brought home ' + hNameList(got) + '.', '#7ddc6f'); if (HU.cmd) hPopAt(HU.cmd.x, HU.cmd.y - 30, '+' + got[0], '#7ddc6f'); }   // (8.9: who brought it is said: yours, as the folk's own are named over them, 5-folk.js)
  else if (!quiet && hPackN() && HU.t - (HEC.fullT === undefined ? -1e9 : HEC.fullT) > BALANCE_CONFIG.flow.full) { HEC.fullT = HU.t; hSay('The store is full (' + hCap() + ' of each): ' + hCapNext() + '.', '#ff9a8a'); }   // (5.6: once in a while, and where more room comes from: 90-flow.js)
  return got.length > 0;
}
function hNodeLeft(n) {
  const D = HNODE[n.k]; if (!D) return 1; const q = HS.nodes[n.id];
  if (abs(n.x - hMid()) < hTownHalf() + 24 && n.y > 96 && n.y < 262) return 0;   // (the town has grown over it: cleared once, for the store, by hNodeGrownSweep)
  if (!q) return D.of; if (q[1] && worldDays() >= q[1]) { delete HS.nodes[n.id]; return D.of; } return D.of - q[0];
}
// a thing lying where the light now reaches: your folk clear it, and what was left in it goes to the store (once)
const HNODE_WHAT = { log: 'a fallen log', stone: 'a stone', berry: 'a berry bush', wreck: 'a wrecked cart', ore: 'a vein of ore', shard: 'a shard of ember', bundle: 'a bundle', crystal: 'a crystal' },
  HNODE_MANY = { log: 'fallen logs', stone: 'stones', berry: 'berry bushes', wreck: 'wrecked carts', ore: 'veins of ore', shard: 'shards of ember', bundle: 'bundles', crystal: 'crystals' };   // (more than one of a kind)
function hNodeGrown(n) {
  const D = HNODE[n.k], S = HS, q = S.nodes[n.id] || (S.nodes[n.id] = [0, 0]); if (q[2]) return; q[2] = 1; const left = q[1] && worldDays() >= q[1] ? D.of : max(0, D.of - q[0]), n0 = left * D.per;
  if (n0 > 0 && D.res && S.stock[D.res] !== undefined) { S.stock[D.res] = min(hCap(), S.stock[D.res] + n0); (HWD.grown || (HWD.grown = [])).push([n.k, n0, D.res]); }
  G.dirty = true;
}
// where the town's band has grown, whatever lay in it is cleared for the store: looked at in the tick when the band
// changes (and once a second besides, for things laid down since), never on a look at a thing, so that drawing the
// town, or saying what the goal wants, never changes what is in the store (1-hearth.js hearthStep)
function hNodeGrownSweep() {
  const h = hTownHalf(); if (HWD.grownHalf === h && TOWN.t % 60) return; HWD.grownHalf = h; const mid = hMid(), S = HS;
  for (const n of HC.nodes) { if (!HNODE[n.k] || !(abs(n.x - mid) < h + 24 && n.y > 96 && n.y < 262)) continue; const q = S.nodes[n.id]; if (!q || !q[2]) hNodeGrown(n); }
}
// (several reached at once, one line for all of them: said at the end of the tick, 1-hearth.js hearthStep)
function hNodeGrownSay() {
  const L = HWD.grown; if (!L || !L.length) return; HWD.grown = null; const of = {}, got = {}; for (const q of L) { of[q[0]] = (of[q[0]] | 0) + 1; got[q[2]] = (got[q[2]] | 0) + q[1]; }
  const names = hNameList(Object.keys(of).map(k => of[k] > 1 ? (['', '', 'two', 'three', 'four', 'five', 'six'][of[k]] || of[k]) + ' ' + (HNODE_MANY[k] || k) : HNODE_WHAT[k] || k)), sum = Object.keys(got).map(r => '+' + hResN(got[r], r)).join(', ');
  hSay('Your light reaches ' + names + ': cleared for the store. ' + sum + '.', HRES_COL[L[0][2]]);
}
function hNodeTake(n) {
  const D = HNODE[n.k], S = HS, u = HU.cmd; if (hNodeLeft(n) <= 0) return false;
  if (D.reag) return hMatTake(n, D);   // (a rare thing of a region: into the satchel, not the pack. 60-explore.js)
  const soft = n.k !== 'shard' && n.k !== 'crystal', per = max(1, round(hTraitK(n.k, D.per))) + (HWD.perk.find && soft ? 1 : 0) + (soft ? hToolOf().more : 0) + hGatherMore(), k = hPackAdd(D.res, per); if (!k) { hSay('Your pack is full. Carry it home.', '#ff9a8a'); sfx('deny'); HFEEL.packFull = G.time; return false; }   // (hGatherMore: a nomad lives off the land, 61-modes.js)
  if (D.also) hPackAdd(D.also[0], D.also[1]);
  if (D.res === 'stone' || D.res === 'ore') hCraftDid(D.res, k);   // (U.2: stone broken and ore dug with your own hands teach the yard and the pit: 98-craft.js)
  const q = S.nodes[n.id] || (S.nodes[n.id] = [0, 0]); q[0]++; if (q[0] >= D.of) q[1] = D.back ? r2(worldDays() + (n.k === 'log' && hypot(n.x - hMid(), n.y - 184) < BALANCE_CONFIG.gather.home ? min(D.back, BALANCE_CONFIG.gather.back) : D.back)) : 0;   // (fallen wood near home lies there again the sooner: 5.16)
  sfx(D.snd, 0); hPopAt(n.x + 20, n.y - 12, '+' + k + ' ' + D.res, HRES_COL[D.res]); hFx('dust', n.x, n.y - 4, { life: 16 }); hFeelStrike(n, true); G.dirty = true;   // (the pop beside the prompt, not through it)
  if (hPackN() >= hPackCap()) { hSay('Your pack is full. Carry it home.', '#ffd35a'); HFEEL.packFull = G.time; }
  return hNodeLeft(n) > 0;
}
// ---------------- the warden as a unit ----------------
function hCmdMake(x, y) {
  const u = hUnit({ team: 0, x, y, r: 4, hp: 100, maxhp: 100, spd: 1.45, kit: 'club', nerve: 999, mass: 1.25, skill: 1.45, name: 'you', brain: hCmdBrain, cmd: 1, stam: 100, light: 1, guard: 0, guardT: 0, inv: 0, onFall: hCmdFall, onHurt: hCmdHurt });
  HU.cmd = u; HWD.gkey = ''; hCmdGear(); u.hp = u.maxhp; return u;
}
// what you carry and wear, as the unit and its picture have it
function hCmdGear() {
  const u = HU.cmd, g = HS.gear, key = g.w + ':' + (g.r | 0) + ':' + g.a + ':' + g.sh + ':' + HS.fire + ':' + HWD.perk.hp + ':' + G.skin + ':' + hWardenKey(); if (!u || key === HWD.gkey) return; HWD.gkey = key;
  const W = hBlade(g), k = u.maxhp ? u.hp / u.maxhp : 1; u.kit = W.kit; u.dm = W.dm * (1 + BALANCE_CONFIG.econ.warden.dmFire * HS.fire) * hWardenDm(); u.arm = HGEAR_A[g.a].arm + hWardenArm(); u.maxhp = 100 + BALANCE_CONFIG.econ.warden.hpFire * HS.fire + HWD.perk.hp + hWardenHp(); u.hp = max(1, round(u.maxhp * k)); u.wsh = g.sh ? 1 : 0;   // (hWarden*: the rare works and the heirlooms. 60-explore.js, 62-endgame.js)   // (a shield: the guard holds longer, and it takes arrows. 50-combat.js)
  u.look = hLookMan(SK[G.skin] || SK[0], IT[W.it] && IT[W.it].held ? IT[W.it] : null, g.sh ? IT.shield : null, { kit: 'sword' });
}
// which way the keys (or the thumb) say to go
function hStickXY() {
  let x = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), y = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
  if (mobileDevice && stickPointer !== null && (TSTICK[0] || TSTICK[1])) { x = TSTICK[0]; y = TSTICK[1]; }
  const d = hypot(x, y); return d > 1 ? [x / d, y / d] : [x, y];
}
function hCmdBrain(u) {
  const open = !!UI.open || !!G.dialog || HWD.fall !== 0 || !!HWD.in || !!HWD.road, free = !open && !TOWN.cmdv, wheel = !!HARMY.wheel;   // (in the keep, or on the road home: 64-waking.js)
  const canBuild = onlineCanBuild(), canMove = onlineCanExplore(), canFight = onlineCanFight();
  u.ghost = coopWatches() || ONLINE.role === 'visitor' && ONLINE.permission === 'spectator'; u.calm = !canFight;
  // a press a moment early still counts: a blow asked for while the last is still going is kept long enough to
  // follow it as soon as it is done (a blow with the club takes 25 ticks: 11 to wind up, 14 to recover), and a roll the same
  if (free && !wheel && canFight) { if (pressed.Space) HWD.rbuf = HU.t; if (mouse.lp && !TOWN.hoverKey) HWD.abuf = HU.t; }
  if (u.st === 'roll') { if (--u.stT <= 0) { u.st = 'idle'; u.cd = 3; } return; }
  let [kx, ky] = free && canMove ? hStickXY() : [0, 0]; const mv = !!(kx || ky);
  if (free) { if (mobileDevice) { const f = HWD.danger ? hFoeNear(u, 70) : null; if (f) u.aim = atan2(f.y - u.y, f.x - u.x); else if (mv) u.aim = atan2(ky, kx); } else u.aim = atan2(TOWN.my - (u.y - 9), TOWN.mx - u.x); }
  // the guard: up while the button is held. Out of breath it still goes up, weak (3.2: it lets more through and parries
  // nothing, 12-units.js hHit), and nothing stuns you for it
  const g = canFight && free && !wheel && mouse.r && u.st !== 'wind' && u.st !== 'stun'; if (g) { if (!u.guard) sfx('guard', 200); u.guardT = u.guard ? u.guardT + 1 : 0; u.guard = 1; hBreathOut(u); } else u.guard = 0;
  if (mv && (keys.ShiftLeft || keys.ShiftRight) && u.stam <= 4) HFEEL.noBreath = G.time;   // (no breath left to run on: the bar says so)
  if (mv) { const run = (keys.ShiftLeft || keys.ShiftRight) && u.stam > 4 && !u.guard && !HSWIM.in; u.mx = u.x + kx * 24; u.my = u.y + ky * 24; u.pace = HSWIM.in ? (u.stam > 0 ? 1 : BALANCE_CONFIG.water.tired) : u.guard ? .42 : run ? 1.32 * hWearyK('run') : 1; if (run) { u.stam -= .34; HWD.spent = HU.t; } if (HWD.act && !(HWD.act.press && HWD.act.t < 12)) HWD.act = null; }   // (a tap counts on the move too, where E has one thing for a tap and another for a hold)
  if (HSWIM.in) { u.guard = 0; HWD.hold = 0; HWD.rbuf = HWD.abuf = -99; return; }   // (swimming: nothing in hand, nothing but keeping afloat; SPACE treads water. 66-lands.js)
  if (!free || wheel) { HWD.hold = 0; return; }
  if (!canFight) { HWD.hold = 0; HWD.rbuf = HWD.abuf = -99; return; }
  // the roll: the way you are going; standing, (9.2) toward where you look. It went the other way, a step back from the
  // pointer that nobody had asked for. Where nothing has been looked at yet (a phone, before the first step), the way
  // you face. (Asked for in the middle of a blow, it waits for
  // the blow to land, however long the wind-up, and comes the moment it does)
  if (u.st === 'wind' && HU.t - HWD.rbuf <= 12) HWD.rbuf = HU.t;
  const rollNow = pressed.Space || HU.t - HWD.rbuf <= 12;
  if (rollNow && u.stam < 20 && pressed.Space) hFeelNoBreath();
  if (rollNow && u.stam >= 20 && (u.st === 'idle' || u.st === 'rec')) { HWD.rbuf = -99; const a = mv ? atan2(ky, kx) : isFinite(u.aim) ? u.aim : u.face < 0 ? PI : 0; u.st = 'roll'; u.stT = 16; u.inv = 15; u.dash = [cos(a) * 3.1, sin(a) * 3.1, 15]; u.stam -= 20; HWD.spent = HU.t; u.guard = 0; HWD.act = null; sfx('dodge', 0); hFx('dust', u.x, u.y - 2, { life: 14 }); return; }
  // blows: one for each press; held, they keep coming
  if (mouse.l) HWD.hold++; else HWD.hold = 0;
  if ((mouse.lp || HU.t - HWD.abuf <= 18 || HWD.hold > 14) && u.st === 'idle' && u.cd <= 0 && !u.guard && !TOWN.hoverKey) {
    HWD.abuf = -99;
    if (HU.t - HWD.comboT > 48) HWD.combo = 0; const fin = HWD.combo === 2; HWD.combo = fin ? 0 : HWD.combo + 1; HWD.comboT = HU.t; HWD.act = null;
    u.hitMul = fin ? 1.8 : 1; u.cleave = fin ? 3 : 2; u.fast = fin ? 1.15 : .8; u.rch = fin ? 3 : 0; hAttack(u, u.aim === undefined ? u.ang : u.aim, null); if (fin) u.dash = [cos(u.aa) * 1.6, sin(u.aa) * 1.6, 6];
  }
  if (pressed[HKEY.salve]) hWhyTry(hUseSalve); if (canBuild && pressed[HKEY.pot]) hWhyTry(hThrowPot); if (pressed.Digit5) hThrowStone();   // (5: a stone, always to hand. 72-breath.js. 1 to 4 and 0 choose squads)
  // (there are no spells to cast: the witch's ways are gone from the game, 28-witch.js and 75-spells.js stand unused)
}
function hCmdHurt(u, a, dmg, blocked) { if (!blocked && dmg > 0) { G.flash = max(G.flash, .22); G.flashCol = '190,40,40'; const A = HWD.act; if (A && A.tough && !A.hits) A.hits = 1; else HWD.act = null; } }   // (2.11: a tough hold, the waystone's, takes one hit and goes on; the second breaks it)
function hCmdFall(u, by) { u.st = 'down'; u.hp = 0; u.guard = 0; HWD.fall = 1; HWD.act = null; hFallNote(u, by); sfx('die', 0); G.shake = 6; hSay('You are down.', '#ff6b6b'); return true; }
// (the waking: where, with what grace, at what cost. 64-waking.js)
// (6.10) what holds the day at 1x (HWD.hot: 1-hearth.js hearthSpeed): a foe within hud.danger.r that knows you are there,
// as the road's board reckons it (64-waking.js hFoeAware): one coming at you, one at your elbow, a band that has seen you,
// or a blow from a foe a moment ago. Game and calm beasts never: a deer, a hare, a forest spirit let be
function hDangerNear(u) {
  const D = BALANCE_CONFIG.hud.danger, by = u.hurtBy; if (HU.t - (u.hurtT | 0) < D.hurt && by && by.team !== u.team && !by.prey) return true; let hit = false;
  hNear(u.x, u.y, D.r, o => {
    if (hit || o === u || !hAlive(o) || o.prey || o.calm) return; const d = hDist(u, o); if (d > D.r || o.flee > 0 && d > D.near || !hHostile(u, o, d)) return; const q = o.sq;   // (nor one running away, once it is well off)
    if (o.tgt === u || o.atkT === u || d < D.near || (!q ? !o.slink : q.wb ? HAWARE.includes(q.wb.st) || q.ord === 'charge' : q.fn > 0)) hit = true;
  });
  return hit;
}
// (6.10) H with nothing to do: said over you, a while apart (hud.salve). With none left the feed says where one is made
function hSalveCue(u, g) {
  hWhyHeard(g.salve ? 'Not hurt: the salve is kept.' : 'No salve left. The hearth boils one.');   // (each time it is tried: 97-worn.js)
  if (!u || u.st === 'down' || HU.t - (HWD.salveT === undefined ? -1e9 : HWD.salveT) < BALANCE_CONFIG.hud.salve) return; HWD.salveT = HU.t;
  if (g.salve) { hPopAt(u.x, u.y - 34, 'NOT HURT', '#e9dcc0'); return; }
  hPopAt(u.x, u.y - 34, 'NO SALVE LEFT', '#ff9a8a'); hSay('No salve left. The hearth boils one: ' + hSalveFood() + ' food and ' + HGEAR_SALVE.c[0] + ' wood.', '#ff9a8a');
}
function hUseSalve() { const u = HU.cmd, g = HS.gear; if (!g.salve || u.hp >= u.maxhp || u.st === 'down') { sfx('deny'); hSalveCue(u, g); return; } g.salve--; const n = round(u.maxhp * hSalveMend()); u.hp = min(u.maxhp, u.hp + n); sfx('heal', 0); hPopAt(u.x, u.y - 28, '+' + n, '#7ddc6f'); hFx('ring', u.x, u.y - 4, { life: 20, r: 16, col: '#7ddc6f' }); G.dirty = true; }
function hThrowPot() {
  const u = HU.cmd, g = HS.gear; if (!g.pots || u.st !== 'idle') { sfx('deny'); if (!g.pots) hNarrate('No fire pots. ' + hPotWhere()[0].toUpperCase() + hPotWhere().slice(1) + '.', () => !HS.gear.pots); return; } g.pots--; const d = min(150, hypot(TOWN.mx - u.x, TOWN.my - u.y)), a = u.aim === undefined ? u.ang : u.aim;   // (4.7: with none, where they are made, by name)
  hShootAt(u, u.x + cos(a) * d, u.y + sin(a) * d, { shot: 3.2, dmg: 0, proj: 'pot', snd: 'swing2' }, null); u.st = 'rec'; u.stT = 18; u.struck = HU.t; G.dirty = true;
}
// ---------------- what can be done from here ----------------
// The nearest thing within reach: { x, y, label, ref, hold (ticks of E it takes; 0: at once), act() (true: do it again),
// no (it can't be done now, and the label says why: 97-worn.js hWhyTry) }
// (6.7: everything in reach is put down, and hNearPick chooses: see there)
function hNearScan() {
  const u = HU.cmd, S = HS, C = []; if (!u || u.st === 'down') { HWD.near = null; return; }
  if (HWD.in) { HWD.near = hIndoorsNear(); if (HWD.act && HWD.act.n !== HWD.near.ref) HWD.act = null; return; }   // (in the keep there is one thing to do: step out. 64-waking.js)
  const put = (x, y, R, o, bias = 0) => { const d = hypot(x - u.x, y - u.y); if (d < R) C.push(Object.assign({ x, y, hold: 0, ref: o.ref || o.label, sc: d + bias }, o)); };
  // one of yours, hurt and still standing; and a friend who is down, before anything else (6-army.js, 98-together.js)
  hDownNear(put);
  if (S.drop) put(S.drop.x, S.drop.y, 22, { label: 'take up your pack', ref: S.drop, act: () => { for (const r of HRES) hPackAdd(r, S.drop.pack[r] | 0); S.drop = null; sfx('pickup', 0); hSay('You have your pack again.', '#7ddc6f'); } }, -8);
  const GR = BALANCE_CONFIG.gather.reach; for (const n of HC.nodes) { if (n.cz || abs(n.x - u.x) > GR || abs(n.y - u.y) > GR) continue; const left = hNodeLeft(n); if (left <= 0) continue; if (HNODE[n.k].tool && (HS.gear.t | 0) < HNODE[n.k].tool) { put(n.x, n.y, GR, { label: 'it wants a pickaxe', no: 1, ref: n, w: 8, h: 16, act: () => { sfx('deny'); } }); continue; } if (HNODE[n.k].hard && !hCrystalOk()) { put(n.x, n.y, GR, { label: 'crystal: only steel tools cut it', no: 1, ref: n, w: 8, h: 16, act: () => { sfx('deny'); hSay('Your tools skid off it. Steel tools from an armoury would cut it, or the council could learn how.', '#c79bff'); } }); continue; } put(n.x, n.y, GR, { label: HNODE[n.k].lab, ref: n, hold: round(HNODE[n.k].t * hToolOf().k * hGatherK()), w: 8, h: 16, gather: true, act: () => hNodeTake(n) }, -4); }   // (hGatherK: bog-iron tools, 60-explore.js)
  if (hAtHome(u.x) && abs(u.y - 184) < 110) {
    for (const key in S.lots) { const L = S.lots[key]; if (!L.fire) continue; const r = hLotRect(key); put(r[0] + r[2] / 2, r[1] + r[3] + 4, 40, { label: 'beat out the fire', ref: L, hold: 70, h: 30, urgent: 1, act: () => { hPutOut(key, 'You'); } }, -20); }
    for (const f of S.folk) if (!f.out && !f.in) put(f.x, f.y, 15, { label: 'talk to ' + f.n, ref: f, h: 26, act: () => hFolkTalk(f) }, 6);
    for (const f of hCourtAbout()) put(f.x, f.y, 15, { label: 'talk to ' + f.n, ref: f, h: 26, act: () => hCourtTalk(f) }, 6);   // (a king and his guards: 96-throne.js)
    // (2.13: the drill yard's door opens its card, where soldiers are trained; after everything else here)
    for (const key in S.lots) { const L = S.lots[key]; if (L.k !== 'barracks' || L.lv <= 0 || L.up) continue; const [mx, by] = hLotAt(key); put(mx, by + 4, 30, { label: 'the ' + hDef(L).n.toLowerCase() + ': train soldiers', ref: L, h: 12, act: () => { TOWN.sel = TOWN.sel === key ? null : key; sfx('ui'); } }, 4); }
    // (the forge's door opens its card at ARMS, as the copper sword's task says: what your own hands can have made there)
    for (const key in S.lots) { const L = S.lots[key]; if (L.k !== 'forge' || L.lv <= 0 || L.up) continue; const [mx, by] = hLotAt(key); const open = () => { if (TOWN.sel === key) TOWN.sel = null; else { TOWN.sel = key; TOWN.razeAsk = null; HCARD.ftab = 1; } sfx('ui'); }; put(mx, by + 4, 30, Object.assign({ label: 'the ' + hDef(L).n.toLowerCase() + ': arms and tools', ref: 'forge:' + key, h: 12, act: open }, hWhetAt(open)), 4); }   // (held, E whets the blade in hand: 96-arms.js)
    hVilNear(put); hLifeNear(put);   // (a dog to pat, whoever has come up the road: 55-homes.js)
    if (!S.fire) put(hMid(), HPLAN.fire + 2, 26, { label: S.stock.wood + S.pack.wood >= 6 ? 'strike the spark' : 'the hearth is cold: it wants 6 wood', no: S.stock.wood + S.pack.wood < 6, ref: 'hearth', h: 30, act: () => { hBank(true); hRaiseFire(); } });
    else hHearthNear(put);   // (press: its card, or your load into the store. hold, at night: rest until dawn. Never the road: 8.12. 69-first-hour.js)
  }
  if (typeof hSiteNear === 'function') hSiteNear(put); if (typeof hBeastNear === 'function') hBeastNear(put); hChestNear(put);   // (an old chest: 95-loot.js)
  // (2.8: a building going up: hold E at it and your hands count for more. Above 'talk to': the work comes first. Any of
  // the queue, wherever it was laid out, inside the ring drawn round it; a little outside it, grey words say to come
  // closer. And a gate that wants mending: hold E at it. 91-builders.js)
  hBuildNear(put); hGateNear(put);
  if (typeof hWildNear === 'function') hWildNear(put); if (typeof hSanctNear === 'function') hSanctNear(put); if (typeof hWayNear === 'function') hWayNear(put); if (typeof hBindNear === 'function') hBindNear(put);   // (the wild places, and a beast that can be bound: 30, 31)
  hTwistNear(put);   /* (4.9: set a ram alight: 78-twists.js) */ hExploreNear(put);   // (the mule, an outpost to claim: 60-explore.js; the camp, 61-modes.js)
  const best = HWD.near = hNearPick(C); if (HWD.act && (!best || best.ref !== HWD.act.n)) HWD.act = null;
}
// (6.7) which of the things in reach E is for. The goal's own thing comes first (BALANCE_CONFIG.prompt.goal: its action
// beats the road); then everything as near as it counts (its bias); a word with someone, patting the dog, or the road from
// a place that is yours or quiet (an old chest may be waiting there), only where there is nothing else to do; a thing that can't be done now (grey) only where nothing can. Two that overlap share the
// key: a held thing takes a quick press of the other (tap), and a thing done at once takes a hold of the other (held),
// both said under the prompt; anything else that close is named there, so nothing in reach hides another
const HNEAR_IDLE = /^(talk to |pat the |take the road from (?!the waystone))/;
function hNearPick(C) {
  if (!C.length) return null; const P = BALANCE_CONFIG.prompt, at = hGoalAt();
  for (const o of C) o.pri = o.grey ? -2 : o.urgent ? 2 : (at && hypot(o.x - at[0], o.y - at[1]) < P.goal ? 1 : 0) - (HNEAR_IDLE.test(o.label) ? 1 : 0);   // (urgent: one of yours down, a building alight)
  C.sort((a, b) => b.pri - a.pri || a.sc - b.sc); const N = C[0]; if (N.grey) return N;
  const two = C.find(o => o !== N && o.ref !== N.ref && o.label !== N.label && o.sc - N.sc <= P.close && (o.grey ? !!o.why : !(o.gather && N.gather)));
  if (!two) return N;
  if (!two.grey && N.hold > 0 && !N.press && (!two.hold || two.held)) { N.press = two.act; N.tap = two.label; }   // (a held thing, and one done at once: a tap does the other)
  else if (!two.grey && !N.hold && two.hold > 0 && !two.press) { N.press = N.act; N.held = two.act; N.hold = two.hold; N.holdW = two.label; N.tough = two.tough; N.hand = two.hand; }   // (one done at once, and a held one: a hold does the other)
  else { N.also = two.label; N.alsoGrey = !!two.grey; }
  return N;
}
function hInteract() {
  const N = HWD.near; if (!N) return; if (!N.hold) { HWD.act = null; hWhyTry(N.act, N); hNearScan(); return; }
  if (!HWD.act) HWD.act = { n: N.ref, t: 0, by: 1, of: N.hold, press: N.press || null, hits: 0, tough: N.tough || 0, hand: N.hand || null };   // (press: what a short press does instead, when the key comes up early. hits: a hold that bears a blow, 49-wayside.js)
}
// a press on the world itself (the interface has had its turn first)
function hWorldClick(btn) {
  const u = HU.cmd; if (!u || HWD.fall !== 0) return; hPointAt(1);   // (what the press is on, not what the pointer was last seen over: 14-view.js)
  const canBuild = onlineCanBuild();
  if (TOWN.cmdv) { if (canBuild && typeof hCmdvClick === 'function') hCmdvClick(btn); return; }
  if (TOWN.place) { if (canBuild) hPlaceClick(btn); return; }   // (a building in hand: a press puts it down, or the right button puts it away)
  if (btn !== 0) { if (canBuild) { mouse.r = true; mouse.rp = true; } return; }
  if (TOWN.hoverKey) { if (canBuild) hPlanPick(); return; }
  if (TOWN.sel && !HWD.danger) { TOWN.sel = null; TOWN.razeAsk = null; sfx('ui'); return; }
  // (8.8: a press on a building while foes are near chooses nothing, and is a blow as ever: it is said why, once while they
  // are, over the building; not for a press on someone standing before it. The view lets it go when they are gone: 14-view.js)
  if (HWD.danger && !TOWN.pickSaid && !TOWN.overUi && !TOWN.hoverUnit && hJobOnLand(u)) { const k = hPlanAt(TOWN.mx, TOWN.my); if (k) { const r = hLotRect(k); TOWN.pickSaid = 1; hPopAt(TOWN.mx, r[1] + 6, 'not now: foes near', HUI.bad); hWhyShow('not now: foes near', { x: r[0] + r[2] / 2, y: r[1] + r[3], h: r[3], far: 1 }); } }
  if (mobileDevice) { const f = TOWN.hoverFolk; if (canBuild && f && hypot(f.x - u.x, f.y - u.y) < 60) hFolkTalk(f); return; }   // (under a thumb the buttons strike: a finger on the world chooses)
  mouse.l = true; mouse.lp = true;
}
// under a thumb: LIGHT and GUARD look to whoever of theirs is nearest
function hTouchAim() { const u = HU.cmd; if (!u) return; const f = hFoeNear(u, 80); if (f) u.aim = atan2(f.y - u.y, f.x - u.x); }
// ---------------- a tick of the warden ----------------
function hWardenTick() {
  const u = HU.cmd, S = HS; if (!u) return;
  if (HWD.fall > 0) { hFallTick(); return; }   // (lying there; then the waking, or first a choice: 64-waking.js)
  if (HWD.fall < 0) { HWD.fall++; HWD.fade = -HWD.fall / 80; } else HWD.fade = 0;
  if (hWakeTick(u)) return;   // (on the road home: nothing else is theirs to do)
  hCmdGear();
  { const Bb = BALANCE_CONFIG.combat.breath; if (u.guard) HWD.spent = HU.t; if (HU.t - HWD.spent > Bb.wait && u.stam < 100) u.stam = min(100, u.stam + (HWD.danger ? Bb.back : Bb.calm) * hWearyK('breath')); }   // (weary: the breath comes back slower. Out of a fight it comes back quickly: 3.2)
  const home = hAtHome(u.x) && abs(u.y - 184) < 120;
  { const Wm = BALANCE_CONFIG.night.warm; if (HU.t % Wm.every === 0) { const was = HWD.danger, Dg = BALANCE_CONFIG.hud.danger; HWD.danger = hFoeNear(u, Dg.r, (o, d) => o.flee > 0 && d > Dg.near ? 1e9 : d) ? 1 : 0; HWD.hot = HWD.danger && hDangerNear(u) ? 1 : 0; if (!HWD.danger && u.hp < u.maxhp && HU.t - (u.hurtT | 0) > 240) u.hp = min(u.maxhp, u.hp + (home && S.fire ? Wm.hp : u.hp < u.maxhp * .5 ? Wm.away : Wm.whole)); } }   // (3.3: away from the fire, on to full)
  if (HU.t % 6 === 0) hNearScan();
  hWornTick();   // (the words of the old things: 97-worn.js)
  // E (or F): at once, or held until the work is done; held on, it goes on to the next load
  const canBuild = onlineCanBuild(), canGather = onlineCanFight(), E = keys[HKEY.use] || keys.KeyF, free = !UI.open && !G.dialog && !TOWN.cmdv;
  const canInteract = canBuild || canGather && !!HWD.near?.gather;
  if (canInteract && free && (pressed[HKEY.use] || pressed.KeyF)) hInteract();
  if (!canInteract) HWD.act = null;
  const A = HWD.act; if (A) { if (!E || !free || u.st !== 'idle' || !HWD.near || HWD.near.ref !== A.n || !(canBuild || canGather && HWD.near.gather)) { if (!E && free && A.press && A.t < 12 && u.st === 'idle') hWhyTry(A.press, HWD.near); else if (!E && free && !A.press && A.t < A.of && u.st === 'idle') hHoldHint(A); HWD.act = null; } else if (++A.t >= A.of) { const again = hWhyTry(HWD.near.held || HWD.near.act, HWD.near); HWD.act = null; hNearScan(); if (again && HWD.near && HWD.near.hold) HWD.act = { n: HWD.near.ref, t: 0, of: HWD.near.hold }; } else if (A.t % 22 === 11 && u.onScreen) { sfx(HWD.near.snd || 'step', 30); u.flash = 0; if (A.n && A.n.k) hFeelStrike(A.n); } }
  // home: what is on your back goes into the store when you come by the fire or a store's door (6.7: putT, and for a
  // moment E at the hearth opens its card and nothing more: 69-first-hour.js hHearthNear)
  if (home && canGather && hPackN() && HU.t - HWD.bankT > 90) { const d = hStoreDoor(u.x); if (hypot(u.x - hMid(), u.y - (HPLAN.fire + 4)) < BALANCE_CONFIG.gather.drop || hypot(u.x - d[0], u.y - d[1]) < BALANCE_CONFIG.gather.door) { HWD.bankT = HU.t; if (hBank(false)) { HWD.putT = HU.t; hNearScan(); } } }
  // a new part of the country: its name, once
  if (HU.t % 30 === 0 && hMsgCalm()) { const R = hRegAt(u.x, u.y); if (R.id !== HWD.reg) { if (HWD.reg >= 0 && !home) { G.banner = { text: R.name.toUpperCase(), sub: R.home ? 'the vale your fire stands in' : HBIO_N[R.bio] + (typeof hRegWord === 'function' ? hRegWord(R) : ''), t: 0, reg: 1 }; } HWD.reg = R.id; if (S.seen && !S.seen[R.id]) { S.seen[R.id] = 1; G.dirty = true; } } }
  if (HU.t % 300 === 0) { S.cmd = { x: round(u.x), y: round(u.y), hp: r2(u.hp / u.maxhp) }; }
}
