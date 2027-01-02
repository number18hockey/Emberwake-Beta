// ============================================================================
// TOGETHER: a friend in your town (brief 5)
// ============================================================================
// Two (or more) wardens in one Hearth world, over the game codes of 12-playing-together. The host's game is the one
// true town: its day, its folk, its foes, its store. A friend's game shows that town and plays one warden in it:
//
//   what is shared      the store (what either banks or spends is the town's), the buildings and what is going up, the
//                       country's logs and stones, the day, the foes and whoever fights them
//   what is your own    your pack, your weapon and mail, your salves and fire pots, your tools, what the forge makes
//                       for you, the hints you have had
//
// How it is kept true:
//   the host tells      where everyone is and what they are at ('Hu', often and small), who they are ('Hc', once, then
//                       what changed), the townsfolk ('Hf'), the store and the clock ('Hs'), the town itself, a key
//                       at a time ('htown'), what was taken from the country ('Hn'), what is said ('Hsay'), and to one
//                       who comes in, what the chronicle holds ('Hlog')
//   a friend tells      where their warden is ('Hme'), what their blows took from the host's foes ('Hraw'), what they
//                       put in the store or took out ('Hstk'), what they took from the country ('Hn'), and what they
//                       asked the town to do, by name ('Hrpc': build this here, raise that, train one)
//   blows               a friend's blow lands in the friend's own game, on the picture of the foe there, and the life
//                       it took is told to the host; a foe's blow on a friend is told to the friend, whose own game
//                       decides what the guard and the mail made of it. So each warden's fight feels as quick as alone
//   handing over        GIVE: what you carry, salves and fire pots, to a friend anywhere in the country; CALL: a mark
//                       and a horn where you stand; hold E by a fallen friend to raise them. A gift is yours until it is
//                       answered for: cut off in between, you have it back
//   roles               a partner changes the town as the host does; a visitor gathers, fights and banks; a spectator
//                       walks about unseen by any foe, and only looks on
//   words               what the people say and do is shown with QUEST POPUPS off as well: 98-voices.js
//
// The game changes to suit (BALANCE_CONFIG.coop): the day runs at 1x and nothing stops it, raids come larger, a
// friend's hands count at a building, the country wakes round each warden, and a fall is not the end while a friend
// can reach you. Nothing here runs in a town played alone: every wrap below first asks hCoOn().

const HCO = { in: 0, pups: new Map(), blob: null, due: 0, appT: 0, seq: 0, pend: [], stk: {}, bag: {}, nsh: {}, rpcN: 0, rpcT: 0, inRpc: 0, give: null, open: null, openT: 0, form: 'tall', calls: [], tosses: [], says: [], tickOn: 0, own: 0, mum: 0,
  callT: -9999, hudY: 0, wid: new Map(), meN: 0, meKey: '', hostW: 0, f0: {}, joining: 0, saidDown: {},
  gifts: new Map(), gid: 0, fw: new Map(), leaving: 0,   // (what you have handed over and nobody has answered for yet; on the host, what is on its way through from one friend to another)
  tr: null,   // (in a friend's game: what wants a warden now, as the host's corner map marks it. 78-twists.js hTroubleAt)
  held: -999, heldBy: '', nid: null, nidOf: null, nidN: 0 };
const HCOK = () => BALANCE_CONFIG.coop;
const hCoOn = () => !!(WORLD.hearth && HS && !COOP.br && (netGuest() ? HCO.in : netLive()));
const hCoGuest = () => !!(HCO.in && netGuest() && WORLD.hearth && HS);
const hCoHost = () => !!(WORLD.hearth && HS && !COOP.br && netHost() && netLive());
const hCoHP = () => COOP.peers.get('h');
// (a name out of a message is only ever looked up among a table's own: '__proto__' and its like are no kind of anything)
const hCoOwn = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const hCoPeers = () => { const a = []; for (const P of COOP.peers.values()) if (P.ok && !P.ghostPeer && P.cu) a.push(P); return a; };
// the other wardens, as units of this game: [{ u, n, id }] (on the host: each friend's; in a friend's game: everyone else's)
function hCoWardens() {
  const a = []; if (!hCoOn()) return a;
  if (netHost()) { for (const P of hCoPeers()) a.push({ u: P.cu, n: P.name, id: P.id }); }
  else for (const u of HCO.pups.values()) if (u.coW && !u.gone) a.push({ u, n: u.onlineName || 'a friend', id: u.id === HCO.hostW ? 'h' : String(u.wid || '') });
  return a;
}
// what the town keeps apart for each warden; what goes by its own road; what must be told at once
const HCO_OWN = new Set(['pack', 'gear', 'drop', 'cmd', 'told', 'seen', 'orders', 'weary', 'stood']);
const HCO_LIGHT = new Set(['stock', 'fuel', 'day', 'dayP', 'days', 'eat', 'come', 'born', 'hungry', 'nodes', 'wear', 'v', 'kingT']);   // (kingT: how long the town has been left to itself is the host's own count, and is told to nobody: 96-throne.js)
const HCO_CORE = new Set(['lots', 'queue', 'folk', 'fire', 'deep', 'ruins', 'cv', 'cut', 'fell', 'gate', 'lid', 'tier', 'craft', 'tech', 'land', 'witch', 'way', 'sanct', 'endg', 'post', 'mat', 'camp', 'conq', 'arms', 'jobs', 'armyTo', 'kinT', 'kinSaw', 'tl', 'hearts', 'throne', 'fallen']);   // (fallen: a soldier who dies is dead in every game at once, and off the roll there too: hCoSendTown. kinT, kinSaw: what the fire has learned for its kin and seen of the beasts changes at a press, and is told at once: 19-emberkin.js. tl: a tree that comes down is seen to fall in every game as it does: 68-treelife.js. hearts: a town that rises, or is quiet again, is so in every game at once: it changes of a morning and when something happens to one of the people, not all the time: 96-hearts.js. throne: a town that has a king has one in every game at once: 96-throne.js)
const HCO_TOWNK = ['sel', 'feed', 'pops', 'report', 'repq', 'speed', 'drag', 'razeAsk', 'hoverKey', 'hoverFolk', 'hoverUnit', 'cmdv', 'snap', 'ask', 'bkey', 'tip', 'zoomD', 'log', 'place', 'box', 'need', 'needN'];
const HCO_ST = ['idle', 'wind', 'rec', 'stun', 'roll', 'down', 'guard'];
// what of a unit is told again and again, or is this game's own business: never part of who it is
const HCO_SKIP = new Set(['id', 'x', 'y', 'px', 'py', 'hp', 'st', 'stT', 'ang', 'face', 'cd', 'aa', 'kx', 'ky', 'pi', 'pathT', 'gx', 'gy', 'stuck', 'sx', 'sy', 'sa', 'dead', 'gone', 'deadT', 'walk', 'moving', 'flash',
  'brace', 'calm', 'flee', 'guard', 'guardT', 'mx', 'my', 'pace', 'hurtT', 'struck', 'windT', 'onScreen', 'inv', 'stam', 'mor', 'aim', 'lung', 'hitMul', 'pup', 'partner', 'nx', 'ny', 'hpSeen', 'hpNet', 'hitT', 'holdT',
  'stunOut', 'cmd', 'hid', 'fly', 'atkT', 'tgt', 'charging', 'cleave', 'rch', 'shots', 'rest', 'sitT']);
// what the town can be asked to do by a friend, by name (each is a function of the game, and runs on the host as it does alone)
const HCO_RPC = ['hBuildAt', 'hBuild', 'hUpgrade', 'hRaze', 'hRaiseFire', 'hClearAt', 'hPaveAt', 'hGateLay', 'hGateRaise', 'hQueueMove', 'hTrain', 'hPutOut', 'hDrill', 'hKindle', 'hOrderArmy', 'hWorkMake', 'hRamBuild', 'hCraftStudy', 'hCraftUse',
  'hRecipeSet', 'hJoinPick', 'hJobTo', 'hJobPri', 'hJobMore', 'hJobFewer', 'hJobSend', 'hJobFreeOne', 'hJobNeed', 'hJobDraft', 'hArmyTo', 'hBucketLine', 'hPartySend', 'hPartyHome', 'hBellHand', 'hHeartHit'];
// (nothing stays one member's alone to decide: what was the host's is asked of the town like the rest. 99-members.js HMEM_ASK)

// ---------------- telling a unit ----------------
function hCoWid(w) { if (!w) return 0; if (w === HWSTAFF) return 'wstaff'; let k = HCO.wid.get(w); if (k === undefined) { k = 0; for (const id in IT) if (IT[id] === w) { k = id; break; } HCO.wid.set(w, k); } return k; }
function hCoLookOut(L) { if (!L) return 0; if (L.man) return ['m', max(0, SK.indexOf(L.S)), hCoWid(L.w), L.off ? 1 : 0, L.kit, L.k, L.hat | 0]; if (L.rig) return ['r', L.rig, L.k, L.crown | 0, L.ht | 0]; return ['b', L.beast, L.k, L.tint || '']; }
function hCoLookIn(a) {
  if (!Array.isArray(a)) return null;
  if (a[0] === 'm') { const w = a[2] === 'wstaff' ? HWSTAFF : hCoOwn(IT, a[2]) && IT[a[2]].held ? IT[a[2]] : null; return hLookMan(SK[a[1] | 0] || SK[0], w, a[3] ? IT.shield : null, { kit: hCoOwn(HKIT, a[4]) ? a[4] : 'sword', k: clamp(num(a[5], 1), .3, 3), hat: a[6] | 0 }); }
  if (a[0] === 'r' && hCoOwn(HRIG, a[1])) { const L = { rig: a[1], k: clamp(num(a[2], 1), .3, 3), crown: a[3] | 0, ht: (a[4] | 0) || 30, man: 0 }; L.key = 'r' + L.rig + ':' + L.k + ':' + L.crown + '|'; return L; }
  if (a[0] === 'b' && (hCoOwn(HBEAST, a[1]) || hCoOwn(HBIRD, a[1]))) return hLookBeast(a[1], { k: clamp(num(a[2], 1), .3, 3), tint: String(a[3] || '').slice(0, 12) });
  return null;
}
// who a unit is: every plain thing about it but where it is and what it is at
function hCoCold(u) {
  const o = {}; for (const k in u) { if (HCO_SKIP.has(k)) continue; const v = u[k]; if (typeof v === 'number') { if (isFinite(v)) o[k] = round(v * 100) / 100; } else if (typeof v === 'string' || typeof v === 'boolean') o[k] = v; }
  if (u.wk) o._wk = JSON.stringify(u.wk); if (u.team === 0 && u.sq && u.sq.slot !== undefined) o.sqi = u.sq.slot; if (u === HU.cmd) { o.name = o.onlineName = coopName(); o.coW = 1; } return o;
}
function hCoFields(u, f) {
  for (const k in f) { if (HCO_SKIP.has(k) || k === 'brain' || k === 'look') continue; const v = f[k];
    if (v === null) delete u[k]; else if (k === '_wk') { try { const w = JSON.parse(v); if (w && typeof w === 'object') u.wk = w; } catch (e) { } } else if (typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') u[k] = v; }
}
// where it is and what it is at: [id, x, y, life, what it is doing, how long of it is left, the way it faces, marks]
function hCoHot(u) { return [u.id, r1(u.x), r1(u.y), r1(u.hp), u.dead ? 7 : max(0, HCO_ST.indexOf(u.st)), u.stT | 0, r2(u.ang), (u.guard ? 1 : 0) | (u.brace ? 2 : 0) | (u.flee > 0 ? 4 : 0) | (u.calm ? 8 : 0) | (u.inv > 0 ? 16 : 0) | (u.hid ? 32 : 0) | (u.fly ? 64 : 0) | ((u === HU.cmd ? HSWIM.tread : u.trd) ? 128 : 0)]; }   // (128: treading water, 66-lands.js)
function hCoHotIn(u, h) {
  u.nx = num(h[1], u.x); u.ny = num(h[2], u.y); u.ang = num(h[6], u.ang); const b = h[7] | 0;
  if (!(HU.t - (u.hitT | 0) < 24) && !u.partner) { u.hp = num(h[3], u.hp); u.hpSeen = u.hp; }   // (a blow of this game's own just landed on it: the host has not counted it yet)
  u.guard = b & 1; u.brace = b & 2 ? 1 : 0; u.flee = b & 4 ? 1 : 0; u.calm = b & 8 ? 1 : 0; if (b & 16) u.inv = max(u.inv | 0, 6); u.hid = b & 32 ? 1 : 0; u.fly = b & 64 ? 1 : 0; u.trd = b & 128 ? 1 : 0;
  hCoSetSt(u, h[4] | 0, h[5] | 0);
}
// what it is at has changed, by word from the other game: a blow begun is wound up, one landed leaves its arc in the air
function hCoSetSt(u, code, stT) {
  if (code === 7) { if (!u.dead) { u.dead = true; u.deadT = 0; u.hp = 0; u.st = 'idle'; if (u.onScreen) { hFx('puff', u.x, u.y - 3, { life: 24, r: 9 }); sfx(u.dieSnd || 'die', 80); } } return; }
  if (u.dead) { if (HU.t - (u.hitT | 0) < 40) return; u.dead = false; u.deadT = 0; }   // (felled here, and still standing there: it stands again)
  if (u.holdT > HU.t) return;
  const st = HCO_ST[code] || 'idle', was = u.st; if (st === was) { if (st === 'wind' && stT > u.stT + 3) { u.stT = stT; u.windT = stT; } return; }
  u.st = st; u.stT = max(0, stT | 0); const K = HKIT[u.kit];
  if (st === 'wind') { u.stT = max(1, u.stT); u.windT = max(3, u.stT); u.aa = u.ang; if (K && K.snd && u.onScreen) sfx(K.snd, 60); }
  else if (st === 'rec' && was === 'wind') { u.struck = HU.t; if (K && !K.range && K.reach) hFx('slash', u.x + cos(u.aa || 0) * 6, u.y + sin(u.aa || 0) * 6 - 9, { a: u.aa || 0, r: K.reach + (u.rch || 0), arc: K.arc, life: 8, team: u.team, col: null }); }
  else if (st === 'down' && u.coW) hCoDownSaid(u);
  else if (was === 'down' && u.coW) { hFx('ring', u.x, u.y - 4, { life: 20, r: 14, col: '#7ddc6f' }); if (u.onScreen) sfx('heal', 60); }
}
// a unit that another game moves: it glides to where it was last said to be, and its blows play out as they were told
function hCoPupTick(u) {
  if (u.flash > 0) u.flash--; if (u.inv > 0) u.inv--;
  if (u.nx !== undefined) { const dx = u.nx - u.x, dy = u.ny - u.y, d = hypot(dx, dy), E = HCOK().ease; if (d > 160) { u.x = u.px = u.nx; u.y = u.py = u.ny; } else { u.x += dx * E; u.y += dy * E; } }
  const step = hypot(u.x - u.px, u.y - u.py); u.moving = step > .08 ? min(1, step / max(.1, u.spd)) : 0; if (u.moving) u.walk += step * .2;
  if (abs(cos(u.ang)) > .2) u.face = cos(u.ang) < 0 ? -1 : 1;
  if (u.st === 'wind') { if (u.stT > 1) u.stT--; } else if (u.stT > 0) u.stT--;
}

// ---------------- the host: who is here ----------------
function hCoPeerBegin(P) {
  const c = HU.cmd, S = hearthSave(); P.hu = new Map(); P.tsh = {}; P.tshT = {}; P.ack = 0; P.fsh = []; P.fnow = [];
  for (const k in S) P.tsh[k] = hCoTownJson(k, S[k]);   // (the welcome carried the whole town: only what changes after it is told)
  if (!Object.keys(HCO.nsh).length) for (const id in HS.nodes) HCO.nsh[id] = JSON.stringify(HS.nodes[id]);
  if (P.cu) P.cu.gone = true;
  P.cu = hUnit({ team: 0, x: c ? c.x + 14 : hMid(), y: c ? c.y : HPLAN.fire + 16, r: 4, hp: 100, maxhp: 100, spd: 1.45, kit: 'club', nerve: 999, mass: 1.25, skill: 1, name: P.name, onlineName: P.name, pup: 1, partner: P.id, wid: P.id,
    coW: 1, light: 1, onFall: () => true, look: hLookMan(SK[P.skin] || SK[0], null, null, { kit: 'sword' }) });
  P.cu.hpNet = 100; P.cu.nx = P.cu.x; P.cu.ny = P.cu.y;
  // (what has happened here so far: as many lines of it as are saved with the town. What waits to be told the others is among them)
  while (HCO.says.length) sendAll({ t: 'Hsay', l: HCO.says.splice(0, 6) }, P); sendTo(P, { t: 'Hlog', l: hLogSave() });
  hCoWord(P.name + ' has come to stand with you' + (P.permission === 'spectator' ? ', to look on.' : '. The store is shared between you.'), '#7ddc6f', { long: 1 });
}
const hostWelcome0 = hostWelcome;
hostWelcome = function (P) {
  const here = WORLD.hearth && HS && !COOP.br; if (here) { P.name = hCoFreeName(P, P.name); P.permission = 'partner'; hMemKey(P); }   // (everyone who comes into a town is a member of it, with the same say as anyone in it: 99-members.js)
  HCO.hush = here ? 1 : 0; try { hostWelcome0(P); } finally { HCO.hush = 0; } if (here && P.ok) hCoPeerBegin(P);   // (hush: who has come is said once, below)
};
// two of one name in a town (WAKER is everyone's until they choose another): the later one is told apart by a number
function hCoFreeName(P, n) {
  n = cleanName(n) || 'WAKER'; const had = new Set([coopName()]); for (const Q of COOP.peers.values()) if (Q !== P && Q.ok) had.add(Q.name);
  if (!had.has(n)) return n; for (let i = 2; i < 10; i++) { const s = n.slice(0, 10).trim() + ' ' + i; if (!had.has(s)) return s; } return n;
}
const coopLost0 = coopLost;
coopLost = function (P) {
  const cu = P && P.cu; coopLost0(P); if (!cu || COOP.peers.has(P.id)) return; cu.gone = true; P.cu = null; if (HCO.give && HCO.give.to === P.id) HCO.give = null;
  // what was on its way to them comes back to whoever sent it; what they had sent on is where it is
  for (const [id, g] of HCO.gifts) if (g.to === P.id) { HCO.gifts.delete(id); hCoBack(g.k, g.n); hCoWord(hCoWhat(g.k, g.n) + ' had not reached ' + P.name + ': you have it back.', '#ffd35a'); }
  for (const [key, f] of HCO.fw) { const at = key.lastIndexOf(':'), from = COOP.peers.get(key.slice(0, at)); if (f.to === P.id) { HCO.fw.delete(key); if (from) sendTo(from, { t: 'Hgot', id: +key.slice(at + 1), to: from.id, from: P.id, n: 0, back: f.n }); } else if (!from) HCO.fw.delete(key); }
};
const coopReset0 = coopReset;
coopReset = function () { for (const P of COOP.peers.values()) if (P.cu) { P.cu.gone = true; P.cu = null; } coopReset0(); HCO.in = 0; HCO.asked = null; HCO.as = null; HCO.deeds = {}; HCO.joining = 0; HCO.give = null; HCO.calls = []; HCO.tosses = []; HCO.gifts.clear(); HCO.fw.clear(); HCO.held = -999; for (const u of HCO.pups.values()) u.gone = true; HCO.pups.clear(); };

// leaving by your own choice: what you last banked is sent ahead of the goodbye, and what you have given is given
const coopLeave0 = coopLeave;
coopLeave = function () { if (hCoGuest()) { hCoLedgerOut(); HCO.leaving = 1; } try { coopLeave0(); } finally { HCO.leaving = 0; } };
// what a friend may do has been changed (by the host, in PLAY TOGETHER): whatever was in hand is let go of, and it is said
const hCoRoleWords = p => p === 'partner' ? 'You are a partner: the town is yours to build and spend in, as it is theirs.' : p === 'spectator' ? 'You are a spectator: you walk about and look on, and nothing can touch you.' : 'You are a visitor: gather, fight and bank as you like. The town is theirs to change.';
const coopSetPermission0 = coopSetPermission;
coopSetPermission = function (p) {
  const was = COOP.permission; coopSetPermission0(p); if (!HCO.in || !WORLD.hearth || COOP.permission === was) return;
  for (const k in pressed) pressed[k] = false; HWD.act = null; HWD.hold = 0; HWD.abuf = HWD.rbuf = -99; TOWN.place = null;
  if (hCoWatches()) { closeUI(); TOWN.cmdv = false; HARMY.wheel = null; HCO.give = null; }
  hCoWord(hCoRoleWords(COOP.permission), HUI.gold, { long: 1 });
};
const hCoWatches = () => coopWatches();
// (a key or a press that is not a spectator's to use: said, not swallowed)
function hCoOnlyLook() { const t = TOWN.t - (HCO.lookT === undefined ? -999 : HCO.lookT); if (t >= 0 && t < 200) return; HCO.lookT = TOWN.t; sfx('deny'); hCoWord('You are a spectator here: you can only look on.', '#ff9a8a'); }

// ---------------- the host: what it tells ----------------
// a part of the town as one word, to see whether it has changed (never for the things told by their own road: how far
// along a building is, how much of a gate stands)
function hCoTownJson(k, v) {
  if (k === 'lots' && v) { const o = {}; for (const id in v) { const L = Object.assign({}, v[id]); delete L.b; delete L.acc; o[id] = L; } return JSON.stringify(o); }
  if (k === 'gate' && v) { const o = {}; for (const s in v) o[s] = { lv: v[s] && v[s].lv, up: v[s] && v[s].up }; return JSON.stringify(o); }
  if (k === 'post' && v) return JSON.stringify([v.list, (v.carts || []).map(q => [q.i, q.g, q.f])]);   // (nor how far a cart of an outpost has come: each game counts that for itself, 60-explore.js hCartsOn)
  if (k === 'witch' && v) return JSON.stringify([v.max, v.known, v.slot, v.runes, v.rune, v.arun, v.brews, v.mw, v.lore, v.fam, v.wild, v.wday]);
  return JSON.stringify(v === undefined ? null : v);
}
// (now: something has just been done with it, and everything that has changed is told, and read in at once)
function hCoSendTown(P, S, whole, now) {
  const K = HCOK(), d = {}, fell = !whole && hCoTownJson('fallen', S.fallen) !== P.tsh.fallen; let n = 0, core = now ? 1 : 0; if (S.post) S.post.at = HU.t;   // (when the outposts' carts were where they are told to be: hCoTownMerged)
  if (whole) { for (const k in S) P.tsh[k] = hCoTownJson(k, S[k]); sendTo(P, { t: 'htown', town: S }); return; }
  for (const k in S) {
    if (HCO_OWN.has(k) || HCO_LIGHT.has(k)) continue; const c = HCO_CORE.has(k); if (!c && !now && !(fell && k === 'army') && TOWN.t - (P.tshT[k] | 0) < K.noisy) continue;
    const j = hCoTownJson(k, S[k]); if (j === P.tsh[k]) continue; P.tsh[k] = j; P.tshT[k] = TOWN.t; d[k] = S[k] === undefined ? null : S[k]; n++; if (c) core = 1;
  }
  if (n) sendTo(P, { t: 'htown', k: d, c: core });
}
function hCoSendUnits(P, cold) {
  const K = HCOK(), cu = P.cu, known = P.hu, hot = [], cl = [], gone = [], R = K.near;
  for (const u of HU.list) {
    if (u === cu || u.gone) continue; const near = u === HU.cmd || !!u.partner || (abs(u.x - cu.x) < R && abs(u.y - cu.y) < R * .8); let q = known.get(u.id);
    if (!q) { if (!near || (u.dead && u.deadT > 300)) continue; q = { c: hCoCold(u), lk: u.look ? u.look.key : '', h: '', n: 0, u }; known.set(u.id, q); cl.push([u.id, q.c, hCoLookOut(u.look), r1(u.x), r1(u.y)]); }
    else if (!near && !(abs(u.x - cu.x) < R + 200 && abs(u.y - cu.y) < R * .8 + 160)) { known.delete(u.id); gone.push(u.id); continue; }
    else if (cold) {
      const c = hCoCold(u), d = {}; let n = 0; for (const k in c) if (c[k] !== q.c[k]) { d[k] = c[k]; n++; } for (const k in q.c) if (!(k in c)) { d[k] = null; n++; }
      const lk = u.look ? u.look.key : ''; if (n || lk !== q.lk) { cl.push(lk !== q.lk ? [u.id, d, hCoLookOut(u.look)] : [u.id, d]); q.c = c; q.lk = lk; }
    }
    const h = hCoHot(u), s = h.join(','); if (s !== q.h || ++q.n >= 5) { q.h = s; q.n = 0; hot.push(h); }   // (one that has not stirred is told again now and then all the same)
  }
  for (const [id, q] of known) if (q.u.gone) { known.delete(id); gone.push(id); }
  if (cl.length || gone.length) sendTo(P, { t: 'Hc', c: cl, g: gone });
  if (hot.length) sendTo(P, { t: 'Hu', hu: HU.t, h: hot }, 'Hu');
}
function hCoSendFolk(P) {
  const out = [], F = HS.folk, sh = P.fsh; if (abs(TOWN.t - (P.fnT | 0)) >= HCOK().noisy) { P.fnT = TOWN.t; P.fnow = []; }   // (what they are said to be at is told again now and then all the same)
  for (let i = 0; i < F.length; i++) { const f = F[i], q = [i, round(f.x), round(f.y), (f.out ? 1 : 0) | (f.in ? 2 : 0) | (f.face < 0 ? 4 : 0) | ((f.mv & 3) << 3) | (f.shel ? 32 : 0) | (hEating(f) ? 64 : 0) | (f.st === 'post' ? 128 : 0), typeof f.act === 'string' ? f.act : '', typeof f.carry === 'string' ? f.carry : 0, typeof f.tool === 'string' ? f.tool : 0], s = q.join('|'), w = [hFolkDoing(f)[1], hMarkOf(f) || '', f.home || ''], n = f.n + '|' + w.join('|');
    if (P.fnow[i] !== n) { P.fnow[i] = n; q.push(...w); } else if (sh[i] === s) continue; sh[i] = s; out.push(q); }
  sh.length = F.length; if (out.length) sendTo(P, { t: 'Hf', f: out, n: F.length });
}
function hCoSendLight(P) {
  const S = HS, st = {}, b = {}, g = S.gate; for (const r of HRES) st[r] = r1(S.stock[r]); for (const k of S.queue) { const L = S.lots[k]; if (L && L.up) b[k] = r2(L.b); }
  const R = S.raid; let ra = 0;
  if (R) { let n = 0; for (const u of R.units) if (!u.dead && !u.gone && !u.rout) n++; for (const q of R.groups) if (q.st === 'march') n += q.comp.length; const cap = R.cap && hAlive(R.cap);
    ra = [R.k, R.ri | 0, R.side | 0, R.st, R.n0 | 0, n, round(hRaidEta1(R)), R.seen ? 1 : 0, R.routed ? 1 : 0, r2(R.hold || 0), R.two ? 1 : 0, R.sacked ? 1 : 0, String(R.road || hRaidRoad(R)).slice(0, 60), cap && R.capN ? String(R.capN).slice(0, 40) : '', cap && R.cap.lordU ? 1 : 0, R.night ? 1 : 0]; }
  const tr = hTroubleAt();
  sendTo(P, { t: 'Hs', ra, tr: tr ? [round(tr.at[0]), round(tr.at[1]), tr.t] : 0, a: P.ack | 0, c: round(G.clock * 1e5) / 1e5, d: S.day | 0, p: S.dayP, s: st, g: S.witch ? S.witch.bag : null, fu: r2(S.fuel), lo: S.low ? 1 : 0, b, ga: g ? [g.w.hp, g.w.b, g.e.hp, g.e.b, g.w.down ? 1 : 0, g.e.down ? 1 : 0] : null, hu: HU.t, w: HU.cmd ? HU.cmd.id : 0,
    y: round(worldDays() * 1e4) / 1e4, m: [S.eat, S.come, S.hungry, S.born, S.days], n: coopName(), o: hOrders().filter(o => o.k === 'army').map(o => [o.ref, o.n, r2(o.b), round(o.secs), o.on ? 1 : 0]), l: hCoLifeOut() }, 'Hs');   // (y: the year; m: when the town next eats, and who is on the way to it; o: the arms at the forge; l: the sky, the street, the bell and the squads, 99-alive.js)
}
// what has been loosed since the last look: an arrow, a stone or a fire pot is shown in the other game, and does nothing there
function hCoProjOut() {
  const out = []; for (const p of HU.projs) { if (p.toldN || p.net) continue; p.toldN = 1; if (netGuest() && p.from !== HU.cmd) continue; if (p.k !== 'arrow' && p.k !== 'stone' && p.k !== 'pot') continue; out.push([r1(p.sx), r1(p.sy), r1(p.tx), r1(p.ty), p.n | 0, p.k, p.team | 0]); }
  if (!out.length) return; const m = { t: 'Hproj', p: out.slice(0, 40) }; if (netHost()) sendAll(m); else sendTo(hCoHP(), m);
}
function hCoProjIn(m) {
  if (!Array.isArray(m.p)) return; for (const q of m.p.slice(0, 40)) { if (!Array.isArray(q) || HU.projs.length > 300) continue; const sx = num(q[0]), sy = num(q[1]), tx = num(q[2]), ty = num(q[3]), k = q[5] === 'stone' || q[5] === 'pot' ? q[5] : 'arrow';
    HU.projs.push({ x: sx, y: sy, sx, sy, tx, ty, t: 0, n: clamp(q[4] | 0, 4, 400), team: q[6] | 0, dmg: 0, from: { net: 1, team: q[6] | 0, gone: true }, tgt: null, k, ang: atan2(ty - sy, tx - sx), K: null, dud: 1, net: 1, toldN: 1 }); }
}
function hCoNodesOut() {
  const N = HS.nodes, sh = HCO.nsh, d = {}; let n = 0; for (const id in N) { const j = JSON.stringify(N[id]); if (sh[id] !== j) { sh[id] = j; d[id] = N[id]; n++; } } for (const id in sh) if (!(id in N)) { delete sh[id]; d[id] = null; n++; }
  if (!n) return; if (netHost()) sendAll({ t: 'Hn', n: d }); else sendTo(hCoHP(), { t: 'Hn', n: d });
}
function hCoNodesIn(m, P) {
  const N = HS.nodes, sh = HCO.nsh, H = netHost(), day = worldDays(), d = {}, wrong = {}; let n = 0, w = 0; if (!m.n || typeof m.n !== 'object') return;
  // (on the host: the ids of what lies in this country, and nothing else is written down. What a friend's game says has
  // grown again is so only if it has here as well: if not, it is told how it stands)
  if (H && (HCO.nidOf !== HC.nodes || HCO.nidN !== HC.nodes.length)) { HCO.nidOf = HC.nodes; HCO.nidN = HC.nodes.length; HCO.nid = new Set(HC.nodes.map(q => String(q.id))); }
  for (const id of Object.keys(m.n).slice(0, H ? 200 : 1e9)) {
    if (id === '__proto__' || (H && !HCO.nid.has(id))) continue; const v = m.n[id];
    if (v === null) { if (H && N[id] && !(N[id][1] && day + .05 >= N[id][1])) { wrong[id] = N[id]; w++; continue; } delete N[id]; delete sh[id]; }
    else if (Array.isArray(v)) { const at = num(v[1], 0); N[id] = [H ? clamp(v[0] | 0, 0, 99) : v[0] | 0, H ? clamp(at, 0, day + 60) : at]; if (v[2]) N[id].push(1); sh[id] = JSON.stringify(N[id]); }
    else continue; d[id] = N[id] || null; n++;
  }
  if (!H) return; if (n) sendAll({ t: 'Hn', n: d }, P); if (w && P) sendTo(P, { t: 'Hn', n: wrong });
}
// one tick of the host's telling, after the town has had its tick
function hCoHostTick() {
  const K = HCOK(), t = TOWN.t, L = hCoPeers(); if (!L.length) return; let S = null;
  for (const P of L) {
    const cu = P.cu, slow = P.relay && !dcOpen(P) ? 3 : 1;   // (over the relay: a third as often)
    // something other than a blow took life from them here (a burning, a hex): their own game is told, and decides
    if (cu.hp < cu.hpNet - .01 && cu.st !== 'down') sendTo(P, { t: 'Hhurt', r: r1(cu.hpNet - cu.hp) });
    else if (cu.hp > cu.hpNet + .01 && cu.st !== 'down') P.heal = (P.heal || 0) + min(cu.hp, cu.maxhp) - cu.hpNet;   // (and what mends them here, a lit waystone or a healer's hands, is told as well)
    cu.hp = cu.hpNet; cu.dead = false;
    { const look = P.permission === 'spectator' ? 1 : 0; cu.calm = cu.ghost = look; if (look) cu.inv = max(cu.inv | 0, 6); }   // (who only looks on is no foe's quarry, and in nobody's way)
    if (P.raising) hCoHeld(P.raising, P.name, cu);
    if (t % (K.hot * slow) === 0) hCoSendUnits(P, t % (K.cold * slow) === 0);
    if (t % (K.light * slow) === 0) { hCoSendLight(P); if (P.heal > .5) { sendTo(P, { t: 'Hheal', r: r1(P.heal) }); P.heal = 0; } }
    if (t % (K.folk * slow) === 0) hCoSendFolk(P);
    if (t % K.town === 0) { if (!S) S = hearthSave(); hCoSendTown(P, S, false); hCoAbroadOut(P); }
  }
  { const r = hCoRaising(); if (r) hCoHeld(r, coopName(), HU.cmd); }
  if (t % 10 === 0) hCoNodesOut(); hCoProjOut();
  if (HCO.says.length) { sendAll({ t: 'Hsay', l: HCO.says.splice(0, 6) }); }   // (more than that at once: the rest a tick later)
  if (t % 60 === 0) { const now = performance.now(); for (const P of [...COOP.peers.values()]) if (P.open && P.heard && now - P.heard > 15000 && !P.ghostPeer) coopLost(P); }
}
// where the country must be awake: round every warden (17-sites.js asks)
function hCoPts(pts) { if (hCoHost()) for (const P of hCoPeers()) if (P.cu.st !== 'down') pts.push([P.cu.x, P.cu.y]); }
function hCoNearAny(u, R) { if (!hCoHost()) return false; for (const P of hCoPeers()) if (hDist(u, P.cu) < R) return true; return false; }

// ---------------- a friend: arriving ----------------
const guestEnter0 = guestEnter;
guestEnter = function (m) { const w = m && m.world; if (w && w.hearth) { HCO.blob = m.town && typeof m.town === 'object' ? m.town : null; HCO.joining = 1; HCO.in = 0; } guestEnter0(m); };
const backlogEnd0 = backlogEnd;
// (the town is still being laid out when the welcome has been read: what the host says meanwhile is kept, in order, until
// the friend's warden stands in it)
backlogEnd = function () {
  if (HCO.joining && netGuest()) { if (!(G.state === 'play' && WORLD.hearth && HS && HU.cmd)) { setTimeout(backlogEnd, 60); return; } HCO.joining = 0; try { hCoGuestBegin(); } catch (e) { console.warn('coop', e); } }
  HCO.joining = 0; backlogEnd0();
};
const hCoKitKey = () => profileKey('hguest.' + WORLD.id), hCoKitOld = () => 'ew2.hguest.' + WORLD.id;   // (each account on this computer its own, as each has its own worlds; the old one, everybody's, is read once more)
// your kit as it stands, and when (at). What has left your hands and is not yet known to have come anywhere is yours
// still, should the line be cut now: a gift nobody has answered for, and (banked) what was banked and is not yet in the
// host's count. (Not banked: for the town as it is kept here, whose store has that in it already: 99-members.js)
function hCoKit(banked) {
  const S = HS, u = HU.cmd, pack = Object.assign({}, S.pack), gear = Object.assign({}, S.gear);
  if (!HCO.leaving) {
    for (const g of HCO.gifts.values()) if (g.k === 'salve' || g.k === 'pots') gear[g.k] = min(9, (gear[g.k] | 0) + g.n); else pack[g.k] = (pack[g.k] | 0) + g.n;
    if (banked) for (const r of HRES) { let v = max(0, S.stock[r] - (HCO.stk[r] || 0)); for (const q of HCO.pend) if (!q.rpc) v += max(0, q.d[r] || 0); v = floor(v + .01); if (v > 0) pack[r] = (pack[r] | 0) + v; }
  }
  return { v: 1, at: Date.now(), pack, gear, drop: S.drop ? { x: S.drop.x, y: S.drop.y, pack: S.drop.pack } : 0, told: S.told, seen: S.seen, fog: hFogSave(), orders: hOrdersSave(), weary: S.weary | 0, hp: r2(u.hp / u.maxhp) };
}
function hCoKitSave() {
  if (!HCO.in || !HS || !HU.cmd || !WORLD.id) return;
  try { if (LS.set(hCoKitKey(), JSON.stringify(hCoKit(1))) !== false) LS.del(hCoKitOld()); } catch (e) { }
}
const guestSave0 = guestSave;
guestSave = function () { if (WORLD.hearth) { hCoKitSave(); return; } guestSave0(); };
// the host's town is loaded and you stand in it: your own kit back in your hands, and nobody in it but who the host says
function hCoGuestBegin() {
  // (a friend's town has no save of this browser's behind it, and the old game took that for a world regrown: not said here)
  G.oldNote = false; G.regrewNote = false; if (G.banner && G.banner.text === 'THE LAND HAS CHANGED') G.banner = null; if (Array.isArray(G.bannerQ)) for (let i = G.bannerQ.length - 1; i >= 0; i--) if (G.bannerQ[i] && G.bannerQ[i].text === 'THE LAND HAS CHANGED') G.bannerQ.splice(i, 1);
  const S = HS, u = HU.cmd; let sv = null; try { sv = JSON.parse(LS.get(hCoKitKey()) || LS.get(hCoKitOld()) || 'null'); } catch (e) { } if (!sv || typeof sv !== 'object') sv = null; sv = hMemKitPick(sv);   // (or what was yours in your own copy of the town, where that is the later: 99-members.js)
  S.pack = hPackBlank(); if (sv && sv.pack) for (const r of HRES) S.pack[r] = max(0, sv.pack[r] | 0);
  S.gear = hGearLoad(sv && sv.gear && typeof sv.gear === 'object' ? sv.gear : { salve: 2 });
  S.drop = null; if (sv && sv.drop && isFinite(sv.drop.x) && isFinite(sv.drop.y) && sv.drop.pack) { S.drop = { x: +sv.drop.x, y: +sv.drop.y, k: 'bundle', seed: 0, pack: hPackBlank() }; for (const r of HRES) S.drop.pack[r] = max(0, sv.drop.pack[r] | 0); }
  S.told = Object.assign({}, S.told, sv && sv.told && typeof sv.told === 'object' ? sv.told : null);   // (the hints the host has had are not said again to you)
  if (sv && sv.seen && typeof sv.seen === 'object') for (const k in sv.seen) S.seen[k] = 1;
  if (sv && sv.fog) hFogLoad(sv.fog);   // (and the ground you had seen yourself, laid over the town's: 32-fog.js)
  hOrdersLoad(S, sv && Array.isArray(sv.orders) ? sv.orders : []); S.weary = sv ? max(0, sv.weary | 0) : 0;   // (and how weary you are is your own)
  for (const q of HU.list) if (q !== u) q.gone = true; HU.list = [u]; HU.projs = []; HQ.list = []; u.id = 9000001; HU.id = max(HU.id, 1000000); HWD.gkey = ''; hCmdGear(); u.hp = max(1, round(u.maxhp * clamp(num(sv && sv.hp, 1), .1, 1)));
  Object.assign(HCO, { in: 1, due: 0, appT: 0, seq: 0, pend: [], rpcN: 0, rpcT: 0, give: null, open: null, openT: 0, form: 'tall', calls: [], tosses: [], meN: 0, meKey: '', hostW: 0, saidDown: {}, held: -999 }); HCO.pups.clear(); HCO.gifts.clear();
  HCO.stk = {}; for (const r of HRES) HCO.stk[r] = S.stock[r]; HCO.bag = Object.assign({}, S.witch ? S.witch.bag : null); HCO.nsh = {}; for (const id in S.nodes) HCO.nsh[id] = JSON.stringify(S.nodes[id]);
  if (!HCO.blob) HCO.blob = hearthSave();
  HMEM.hi = 1;   // (who you stand in the town with, and what is your own, is said once the town has said who is here: 99-members.js hMemHi)
  if (COOP.permission !== 'partner') hCoWord(hCoRoleWords(COOP.permission), HUI.gold, { long: 1 });
}

// ---------------- a friend: the town as the host tells it ----------------
const hCoGroundKey = () => hBlockKey() + '|' + HS.cut.length + ':' + (HS.burnt ? HS.burnt.length : 0) + ':' + JSON.stringify(HS.fell) + ':' + (HS.lid | 0) + ':' + JSON.stringify(HS.life ? HS.life.pave : 0);
// the town as the host last told it, with everything of your own, and what is told oftener than the town, as it stands here
function hCoTownMerged() {
  const cur = hearthSave(), d = Object.assign({}, HCO.blob); for (const k of HCO_OWN) d[k] = cur[k]; for (const k of HCO_LIGHT) if (cur[k] !== undefined) d[k] = cur[k]; if (d.tech && d.tech.maps) { d.seen = Object.assign({}, d.seen); for (const R of HC.regs) d.seen[R.id] = 1; }   // (cartography is the town's: every land has its name, in everybody's game)
  if (d.lots) { const lots = {}; for (const k in d.lots) { const L = d.lots[k], c = cur.lots[k]; lots[k] = c && L && L.up && c.up ? Object.assign({}, L, { b: c.b }) : L; } d.lots = lots; }
  if (d.post && isFinite(d.post.at) && Array.isArray(d.post.carts)) { const by = max(0, HU.t - d.post.at); d.post = Object.assign({}, d.post, { carts: d.post.carts.map(q => Object.assign({}, q, { t: (q.t | 0) + by })) }); }   // (the outposts' carts have come on since they were told of)
  if (d.witch && cur.witch) d.witch = Object.assign({}, d.witch, { ess: cur.witch.ess, bag: cur.witch.bag, fog: cur.witch.fog, seen: Object.assign({}, cur.witch.seen, d.witch.seen), told: Object.assign({}, cur.witch.told, d.witch.told) });   // (the map you have walked is your own, and so is what you have met)
  return d;
}
// what the host has told of the town since the last look is read in: the town is loaded again from it, and everything
// of your own, and everything this game alone knows (where each of the folk stands, what is on the screen), is kept
function hCoTownApply() {
  const K = HCOK(); if (!HCO.due || !HCO.blob) { HCO.dueT = TOWN.t; return; } if (HCO.rpcN > 0 && TOWN.t - HCO.rpcT < 180) return;   // (something asked of the town is not yet answered: wait for it)
  if (HCO.due < 2 && TOWN.t - HCO.appT < K.noisy) return; if (HWD.act && TOWN.t - (HCO.dueT | 0) < 240) return;   // (nor in the middle of something held, for a little while)
  HCO.due = 0; HCO.appT = TOWN.t;
  const d = hCoTownMerged(), S0 = HS;
  const keep = {}; for (const k of HCO_TOWNK) keep[k] = TOWN[k]; const A = Object.assign({}, HARMY), key0 = hCoGroundKey(), folk = S0.folk, gate0 = S0.gate, low = S0.low;
  const ram = HTW.ram; hearthLoad(d); HTW.ram = ram; const S = HS; HU.truce = {}; S.rivals.forEach((r, i) => { if (r.truce) HU.truce[3 + i] = 1; }); for (const o of S0.orders || []) if (o.net) hOrders().push(o);
  Object.assign(TOWN, keep); Object.assign(HARMY, A); S.low = low; if (S0.raid && S0.raid.net) S.raid = S0.raid; for (const a of S.army) a.u = null;
  for (let i = 0; i < S.folk.length; i++) { const f = S.folk[i], o = folk[i] && folk[i].n === f.n ? folk[i] : folk.find(q => q.n === f.n); if (o) for (const k of ['x', 'px', 'y', 'py', 'nx', 'ny', 'face', 'ph', 'mv', 'mvN', 'out', 'in', 'act', 'carry', 'tool', 't', 'seed', 'wave', 'wv', 'wo', 'cheer', 'sat', 'hail']) if (o[k] !== undefined) f[k] = o[k]; hCoFolkPut(i); }
  if (gate0 && S.gate) for (const s of ['w', 'e']) if (gate0[s] && S.gate[s] && gate0[s].lv === S.gate[s].lv) { S.gate[s].hp = gate0[s].hp; S.gate[s].down = gate0[s].down; if (gate0[s].b !== undefined) S.gate[s].b = gate0[s].b; }
  HWD.gkey = ''; if (HWD.act && HWD.act.hand && S.lots[HWD.act.hand]) HWD.act.n = S.lots[HWD.act.hand]; hNearScan();   // (what E was held at is still held, where it is still there)
  if (hCoGroundKey() !== key0) { hFreeBegin(); hBlocksBuild(); hDoorPaths(); TOWN.bkey = hBlockKey(); Object.assign(HVIL, { gk: '', lk: '', pk: '' }); }   // (the street is laid out afresh, and whoever is in it stays)
  hCoAliveSame(S0, S);
}
function hCoLightIn(m) {
  const S = HS; G.clock = clamp(num(m.c, G.clock), 0, 1) % 1; if (m.d >= 1) S.day = m.d | 0; if (isFinite(m.p)) S.dayP = clamp(+m.p, 0, 1); S.fuel = clamp(num(m.fu, S.fuel), 0, 1); S.low = m.lo ? 1 : 0;
  hCoLedgerOut(); HCO.pend = HCO.pend.filter(q => q.q > (m.a | 0));
  for (const r of HRES) { let v = num(m.s && m.s[r], 0); for (const q of HCO.pend) v += q.d[r] || 0; S.stock[r] = max(0, v); HCO.stk[r] = S.stock[r]; }
  if (S.witch && m.g && typeof m.g === 'object') { const B = S.witch.bag, ks = new Set(Object.keys(B).concat(Object.keys(m.g))); for (const q of HCO.pend) for (const k in q.g) ks.add(k); for (const k of ks) { if (!hCoOwn(HREAG, k)) continue; let v = m.g[k] | 0; for (const q of HCO.pend) v += q.g[k] | 0; B[k] = clamp(v, 0, 999); HCO.bag[k] = B[k]; } }
  if (m.b && typeof m.b === 'object') for (const k in m.b) { const L = S.lots[k]; if (L && L.up) L.b = clamp(num(m.b[k], L.b), 0, 1); }
  if (Array.isArray(m.ga) && S.gate) { const g = S.gate; if (typeof m.ga[0] === 'number') g.w.hp = m.ga[0]; if (typeof m.ga[1] === 'number') g.w.b = m.ga[1]; if (typeof m.ga[2] === 'number') g.e.hp = m.ga[2]; if (typeof m.ga[3] === 'number') g.e.b = m.ga[3];
    for (const [s, i, n] of [['w', 4, 1], ['e', 5, 2]]) if (typeof m.ga[i] === 'number') { g[s].down = g[s].lv && m.ga[i] ? 1 : 0; const q = HC.gates && HC.gates[n]; if (q) q.open = !!g[s].down; } }   // (and whether it is broken through, so that it lies in pieces here too, and only for as long as it does)
  HCO.hostW = m.w | 0; if (abs(HU.t - (m.hu | 0)) > 30) HU.t = m.hu | 0;
  // the year they are in (its seasons, and what waits so many days), when the town eats next, what the host is called now,
  // and the arms at their forge: shown here among your own orders, and worked there (net: 52-works.js)
  if (typeof m.y === 'number' && m.y >= 0) G.days = m.y; if (Array.isArray(m.m)) ['eat', 'come', 'hungry', 'born', 'days'].forEach((k, i) => { if (typeof m.m[i] === 'number') S[k] = m.m[i]; }); { const n = cleanName(m.n); if (n) COOP.hostName = n; }
  if (Array.isArray(m.o)) S.orders = hOrders().filter(o => !o.net).concat(m.o.slice(0, 4).filter(q => Array.isArray(q) && (q[0] === 'w' || q[0] === 'a')).map(q => ({ k: 'army', ref: q[0], n: String(q[1] || '').slice(0, 40), b: clamp(num(q[2], 0), 0, 1), secs: max(1, num(q[3], 10)), c: [], rg: null, m: 1, army: 0, at: null, x: 0, y: 0, on: q[4] ? 1 : 0, net: 1 })));
  HCO.tr = Array.isArray(m.tr) ? { at: [num(m.tr[0], 0), num(m.tr[1], 0)], t: String(m.tr[2] || '').slice(0, 60) } : null; hCoRaidIn(m.ra); hCoLifeIn(m.l);
}
// the raid, as the host says it stands: who, by which road, how many are left, how long until they are here. Nothing of
// it is run in a friend's game (its raiders are the host's, told like everyone else); this is what the card at the top,
// the horn and the map go by (7-raids.js hRaidHud reads nLeft and eta of a raid marked net)
function hCoRaidIn(a) {
  const S = HS, R0 = S.raid && S.raid.net ? S.raid : null;
  if (!Array.isArray(a) || !S.rivals || !S.rivals[a[1] | 0]) { if (R0) S.raid = null; return; }
  const st = a[3] === 'on' ? 'on' : 'march', R = R0 || { net: 1, units: [], groups: [], sq: [], cap: null, took: {}, t: 0, onT: 0, dead: 0, fled: 0, atT: -999, falls: 0 };
  if (!R0 || (R0.st !== 'on' && st === 'on')) { sfx('horn', 0); if (st === 'on') sfx('drum', 0); }
  Object.assign(R, { k: String(a[0]), ri: a[1] | 0, side: a[2] < 0 ? -1 : 1, st, n0: a[4] | 0, nLeft: max(0, a[5] | 0), eta: max(0, +a[6] || 0), seen: a[7] ? 1 : 0, routed: a[8] ? 1 : 0, hold: +a[9] || 0, two: a[10] ? 1 : 0, sacked: a[11] ? 1 : 0, road: String(a[12] || '').slice(0, 60), capNet: String(a[13] || '').slice(0, 40), leadNet: a[14] ? 1 : 0, night: a[15] ? 1 : 0 });
  S.raid = R;
}
function hCoColdIn(m) {
  for (const id of Array.isArray(m.g) ? m.g : []) { const u = HCO.pups.get(id); if (u) { u.gone = true; HCO.pups.delete(id); } }
  for (const q of Array.isArray(m.c) ? m.c : []) {
    if (!Array.isArray(q)) continue; const id = q[0] | 0, f = q[1] && typeof q[1] === 'object' ? q[1] : {}; let u = HCO.pups.get(id);
    if (!u) { if (HCO.pups.size > 600) continue; const o = { id, pup: 1, x: num(q[3], 0), y: num(q[4], 0) }; hCoFields(o, f); u = hUnit(o); hCoFields(u, f); u.nx = u.x; u.ny = u.y; u.hpSeen = u.hp; HCO.pups.set(id, u); }   // (told twice: making a foe scales it to how hard this game is set, and the host's numbers are the true ones)
    else hCoFields(u, f);
    if (q[2]) { const L = hCoLookIn(q[2]); if (L) u.look = L; }
  }
}
function hCoFolkIn(m) {
  if (!Array.isArray(m.f)) return; HCO.fqN = typeof m.n === 'number' ? m.n | 0 : HS.folk.length;
  for (const q of m.f) { const i = Array.isArray(q) ? q[0] | 0 : -1; if (i < 0 || i > 400) continue; const w = HCO.fq[i]; HCO.fq[i] = q.length < 8 && w ? q.slice(0, 7).concat(w.slice(7)) : q; hCoFolkPut(i); }
}
// the last that was told of the one who stands so far down the host's list, put on whoever stands there in this game's (not
// while the two are not the same: somebody has come or gone there, and the town is about to be read in again)
function hCoFolkPut(i) {
  const f = HS.folk[i], q = HCO.fq[i]; if (!f || !q || HCO.fqN !== HS.folk.length) return; const b = q[3] | 0, act = typeof q[4] === 'string' ? q[4] : ''; if (f.nx === undefined) { f.x = f.px = num(q[1], f.x); f.y = f.py = num(q[2], f.y); }
  f.nx = num(q[1], f.x); f.ny = num(q[2], f.y); f.out = b & 1; f.in = b & 2 ? 1 : 0; f.face = b & 4 ? -1 : 1; f.mvN = (b >> 3) & 3; if (act !== f.act) f.t = 0; f.act = act; f.sat = hSatAs(act) || (act === 'chat' && !f.mvN && f.sat) || ''; f.carry = typeof q[5] === 'string' ? q[5] : null; f.tool = typeof q[6] === 'string' ? q[6] : null; hCoFolkMore(f, b, q);
}
function hCoFolkEase() {
  for (const f of HS.folk) { f.px = f.x; f.py = f.y; if (f.nx === undefined) continue; const dx = f.nx - f.x, dy = f.ny - f.y, d = hypot(dx, dy); if (d > 90) { f.x = f.px = f.nx; f.y = f.py = f.ny; f.mv = 0; continue; }
    if (d > .4) { const s = min(d, max(.9, d * .2)); f.x += dx / d * s; f.y += dy / d * s; f.mv = f.mvN || 1; f.ph += .3; } else f.mv = 0; }
}
// what your own game put in the store or took out of it since the last look, told to the host (and kept until it answers)
function hCoLedgerDiff() {
  const S = HS, d = {}, g = {}; let n = 0; for (const r of HRES) { const v = S.stock[r] - (HCO.stk[r] || 0); if (abs(v) > 1e-6) { d[r] = round(v * 100) / 100; HCO.stk[r] = S.stock[r]; n++; } }
  const B = S.witch && S.witch.bag; if (B) { for (const k in B) { const v = (B[k] | 0) - (HCO.bag[k] | 0); if (v) { g[k] = v; HCO.bag[k] = B[k] | 0; n++; } } for (const k in HCO.bag) if (!(k in B) && HCO.bag[k]) { g[k] = -HCO.bag[k]; HCO.bag[k] = 0; n++; } }
  return n ? { d, g } : null;
}
function hCoLedgerOut() { const x = hCoLedgerDiff(); if (!x) return; const q = ++HCO.seq; HCO.pend.push({ q, d: x.d, g: x.g }); sendTo(hCoHP(), { t: 'Hstk', q, d: x.d, g: x.g }); }
function hCoRawOut() {
  const out = []; for (const u of HCO.pups.values()) { if (u.team === 0 || u.gone) continue; const lost = (u.hpSeen === undefined ? u.hp : u.hpSeen) - u.hp; if (lost > .01 || u.kx || u.ky || u.stunOut) { out.push([u.id, r1(max(0, lost)), r2(u.kx), r2(u.ky), u.stunOut | 0]); u.hpSeen = u.hp; u.kx = u.ky = 0; u.stunOut = 0; } }
  if (out.length) sendTo(hCoHP(), { t: 'Hraw', h: out.slice(0, 60) });
}
function hCoMeOut() {
  const u = HU.cmd, h = hCoHot(u), m = { t: 'Hme', h, mx: u.maxhp, k: u.kit, f: r2(u.fast || 1), a: HWD.act && typeof HWD.act.hand === 'string' ? HWD.act.hand : undefined }, key = (u.look ? u.look.key : '') + '|' + coopName();
  if (key !== HCO.meKey || ++HCO.meN % 40 === 0) { HCO.meKey = key; m.l = hCoLookOut(u.look); m.n = coopName(); m.pw = [r2(u.dm || 1), r2(u.arm || 0)]; } { const r = hCoRaising(); if (r) m.r = r; } sendTo(hCoHP(), m, 'Hme');
}
// one tick of a friend's game: no town of its own to run, only its warden, the pictures of everyone else, and the telling
function hCoGuestTick() {
  const S = HS, K = HCOK(); if (!S || !HU.cmd) return; TOWN.t++; hCoTownApply(); hCoAbroadTick(); hCoFolkEase();
  { const shut = hRaidOn() ? 1 : 0; for (const b of HWALL.posts) b.shut = shut; } hOrdersTick(); hUnitsTick(); hWardenTick(); hWallBump(); hWitchTick(); hFeelTick(); hSeenTick(); hCoFxTick(); hCoAliveTick();
  for (const u of HCO.pups.values()) if (u.gone && !u.dead && HCO.pups.get(u.id) === u) { u.gone = false; if (!HU.list.includes(u)) HU.list.push(u); }   // (nothing here may take the host's people off the field)
  hCoRawOut(); hCoProjOut(); if (TOWN.t % K.me === 0) hCoMeOut(); if (TOWN.t % 10 === 0) { hCoLedgerOut(); hCoNodesOut(); } if (TOWN.t % 600 === 0) hCoKitSave();
  if (TOWN.t % 6 === 0) { const k = hBlockKey(); if (k !== TOWN.bkey) { TOWN.bkey = k; hCountryTown(); hBlocksBuild(); hDoorPaths(); } }
  for (let i = TOWN.feed.length - 1; i >= 0; i--) if (++TOWN.feed[i].t > hFeedLife(TOWN.feed[i])) TOWN.feed.splice(i, 1);
  for (let i = TOWN.pops.length - 1; i >= 0; i--) if (++TOWN.pops[i].t > 70) TOWN.pops.splice(i, 1);
  if (TOWN.report && ++TOWN.report.t > (TOWN.repq.length ? 700 : 1300)) TOWN.report = null; if (!TOWN.report && TOWN.repq.length) TOWN.report = TOWN.repq.shift(); if (TOWN.ask) TOWN.ask.t++;
  if (TOWN.t % 60 === 0) { const P = hCoHP(), now = performance.now(); if (P && P.open && P.heard && now - P.heard > 15000) coopLost(P); }
}
const hearthTick0 = hearthTick;
hearthTick = function () {
  hCoVoiceTick(); if (hCoGuest()) { hCoGuestTick(); return; }
  if (!hCoHost()) { hearthTick0(); return; }
  HCO.tickOn = 1; try { hearthTick0(); } finally { HCO.tickOn = 0; } hCoFxTick(); hCoHostTick();
};
const hNodeGrownSweep0 = hNodeGrownSweep;
hNodeGrownSweep = function () { if (!hCoGuest()) hNodeGrownSweep0(); };   // (what the town's light clears for the store is the host's to count, once)

// ---------------- blows between two games ----------------
function hCoKitOut(K) { if (!K) return 'fist'; for (const k in HKIT) if (HKIT[k] === K) return k; return flatObj(K); }
const hHit0 = hHit;
hHit = function (a, v, dmg, o) {
  if (!v || !HCO.in && !netHost() || !hCoOn()) return hHit0(a, v, dmg, o);
  if (netHost()) {
    // a blow on a friend's warden: their own game is told of it, and makes of it what their guard and mail allow
    if (v.partner) { const P = COOP.peers.get(v.partner); if (P && v.st !== 'down' && !(v.inv > 0) && dmg > 0) { sendTo(P, { t: 'Hhurt', a: a ? a.id : 0, d: r1(min(dmg, HCOK().hitMost)), o: { k: hCoKitOut(o && o.kit), arrow: o && o.arrow ? 1 : 0, ang: r2(o && o.ang || 0), pierce: o && o.pierce ? 1 : 0 } }); v.flash = 5; v.hurtBy = a; v.hurtT = HU.t; } return 0; }
    return hHit0(a, v, dmg, o);
  }
  if (v.pup) {
    if (v.team === 0) return 0;   // (nobody of the town is hurt by a friend)
    const st0 = v.st; v.hitT = HU.t; const r = hHit0(a, v, dmg, o); if (v.st === 'stun' && st0 !== 'stun') { v.stunOut = v.stT; v.holdT = HU.t + 14; } return r;
  }
  const ast = a && a.pup ? a.st : null, r = hHit0(a, v, dmg, o);
  if (ast !== null && a.st === 'stun' && ast !== 'stun') { a.stunOut = a.stT; a.holdT = HU.t + 14; }   // (a parry of yours: the host's foe reels there too)
  return r;
};
const hFell0 = hFell;
hFell = function (u, by) {
  // (the whole of the blow is told, past what life was shown here: in the host's game it may have mended a little since)
  if (u && u.pup && hCoGuest()) { if (u.hp < 0) u.hpSeen = (u.hpSeen === undefined ? 0 : u.hpSeen) - u.hp; u.hp = 0; u.tgt = null; u.st = 'idle'; u.dead = true; u.deadT = 0; u.hitT = HU.t; if (u.onScreen) { hFx('puff', u.x, u.y - 3, { life: 24, r: 9 }); sfx(u.dieSnd || 'die', 80); } return; }   // (it falls here; what it leaves, and what follows, is the host's to say)
  return hFell0(u, by);
};
const hWound0 = hWound;
hWound = function (v, n, by, dt) { if (v && v.pup && hCoGuest()) { if (v.team === 0) return 0; v.hitT = HU.t; } return hWound0(v, n, by, dt); };
const hFireBurst0 = hFireBurst;
hFireBurst = function (x, y, from) {
  if (from && from.net) { hFx('burst', x, y, { life: 26 }); sfx('boom', 80); return; }   // (a pot thrown in the other game: seen and heard here, and that is all)
  hFireBurst0(x, y, from); if (hCoGuest() && from === HU.cmd) sendTo(hCoHP(), { t: 'Hpot', x: r1(x), y: r1(y) });
};
// (what the host's game does as a friend's own doing, hCoAs, and what comes of it in theirs: 99-abroad.js)
function hCoRawIn(P, m) {
  if (!Array.isArray(m.h) || P.permission === 'spectator' || !P.cu) return; const K = HCOK(), by = new Map(); for (const u of HU.list) by.set(u.id, u);
  for (const h of m.h.slice(0, 60)) {
    const u = Array.isArray(h) ? by.get(h[0] | 0) : null; if (!u || u.dead || u.gone || u.team === 0 || u.pup || (u.duel && hDuelShut(u, P.cu))) continue; const lost = clamp(num(h[1], 0), 0, K.hitMost), stun = clamp(h[4] | 0, 0, 60);
    u.kx += clamp(num(h[2], 0), -6, 6); u.ky += clamp(num(h[3], 0), -6, 6); if (stun && u.st !== 'down') { u.st = 'stun'; u.stT = stun; }
    if (lost > 0) hCoAs(P, () => { const cu = P.cu; u.hp -= lost; u.flash = 5; u.hurtBy = cu; u.hurtT = HU.t; u.calm = 0; u.mor -= lost / u.maxhp * 42; if (u.sq) u.sq.hurtT = HU.t; if (u.onHurt) u.onHurt(u, cu, lost, false); if (u.hp <= 0) hFell(u, cu); });
  }
}
function hCoHurtIn(m) {
  const u = HU.cmd; if (!u || u.st === 'down' || HWD.fall) return;
  if (m.r) { if (u.inv > 0) return; u.hp -= clamp(num(m.r, 0), 0, HCOK().hitMost); u.flash = 5; u.hurtT = HU.t; G.flash = max(G.flash, .22); G.flashCol = '190,40,40'; if (u.hp <= 0) hFell(u, null); return; }   // (inv: nothing may harm them now, and so no burning does either, as in a town of one's own: 28-witch.js hWound. Just come in, they are still behind the fire: 99-blaze.js)
  const o = m.o && typeof m.o === 'object' ? m.o : {}, K = typeof o.k === 'string' ? hCoOwn(HKIT, o.k) ? HKIT[o.k] : HKIT.fist : o.k && typeof o.k === 'object' ? flatObj(o.k) : HKIT.fist;
  hHit(HCO.pups.get(m.a | 0) || null, u, clamp(num(m.d, 0), 0, HCOK().hitMost), { kit: K, arrow: o.arrow ? 1 : 0, ang: num(o.ang, 0), pierce: o.pierce ? 1 : 0 });
}

// ---------------- asking the town to do something ----------------
for (const n of HCO_RPC) {
  const f0 = globalThis[n]; if (typeof f0 !== 'function') continue; HCO.f0[n] = f0;
  globalThis[n] = function (...a) {
    if (!hCoGuest() || HCO.inRpc) return f0.apply(this, a);
    if (COOP.permission !== 'partner') { sfx('deny'); hCoWord('Only a partner can change the town.', '#ff9a8a'); return n === 'hBuildAt' ? null : false; }
    if (n === 'hBuildAt' && a[3] === undefined) a[3] = (Math.random() * 97) | 0;   // (the same seed in both games: the same building)
    if (n === 'hRaiseFire' && !HS.fire) hBank(true);   // (the first wood, from your own pack: into the store before the host is asked)
    // (which way it is meant, or two games that differ would turn it two ways)
    if (n === 'hCraftStudy' && a[1] === undefined) a[1] = HS.craft.study !== a[0]; if (n === 'hJoinPick' && a[1] === undefined) a[1] = HARMY.to === a[0] ? -1 : a[0];
    hCoLedgerOut(); let r = true;
    if (n === 'hOrderArmy') { if (!hOrderOf(a[0]) && hArmsWhy(a[0])) { sfx('deny'); return false; } }   // (arms for every soldier are made at the one forge: nothing of it is begun here)
    else { HCO.inRpc = 1; try { r = f0.apply(this, a); } finally { HCO.inRpc = 0; } }
    if (r === false || r === null || r === 0) return r;
    const x = hCoLedgerDiff(), q = ++HCO.seq; HCO.pend.push({ q, d: x ? x.d : {}, g: x ? x.g : {}, rpc: 1 }); HCO.rpcN++; HCO.rpcT = TOWN.t;   // (what it cost is not told as yours: the host pays it when it does the same)
    sendTo(hCoHP(), { t: 'Hrpc', q, f: n, a: a.slice(0, 4).map(v => typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean' ? v : v && typeof v.n === 'string' ? v.n : null) });   // (one of the folk goes by their name)
    return r;
  };
}
// what each of them may be asked with (null: nothing the game knows, and it is not done)
function hCoArgs(P, f, a) {
  const S = HS, N = v => typeof v === 'number' && isFinite(v), lot = k => hCoOwn(S.lots, k), side = v => v === 1 || v === -1;
  if (hMemFar(f)) return HMEM_ASK[f].i(a, P);   // (what was the host's alone, asked now by any member: 99-members.js)
  switch (f) {
    case 'hBuildAt': return hCoOwn(HB, a[0]) && N(a[1]) && N(a[2]) ? [a[0], a[1], a[2], N(a[3]) ? a[3] | 0 : undefined] : null;
    case 'hBuild': return typeof a[0] === 'string' && a[0].length < 12 && hCoOwn(HB, a[1]) ? [a[0], a[1]] : null;
    case 'hUpgrade': case 'hRaze': case 'hBucketLine': return lot(a[0]) ? [a[0]] : null;
    case 'hPutOut': return lot(a[0]) ? [a[0], P.name] : null;
    case 'hClearAt': case 'hPaveAt': return N(a[0]) && N(a[1]) ? [a[0], a[1], !!a[2]] : null;
    case 'hGateLay': case 'hGateRaise': return side(a[0]) ? [a[0]] : null;
    case 'hQueueMove': return lot(a[0]) && side(a[1]) ? [a[0], a[1]] : null;
    case 'hTrain': return hCoOwn(HCLS, a[0]) ? [a[0]] : null;
    case 'hDrill': return a[0] === 0 || a[0] === 1 || a[0] === 2 ? [a[0]] : null;
    case 'hOrderArmy': return a[0] === 'w' || a[0] === 'a' ? [a[0]] : null;
    case 'hWorkMake': return hCoOwn(HEXP.works, a[0]) ? [a[0]] : null;
    case 'hCraftStudy': return hCoOwn(HCRAFT, a[0]) ? [a[0], !!a[1]] : null;
    case 'hCraftUse': return hCoOwn(HCRAFT, a[0]) ? [a[0]] : null;
    case 'hRecipeSet': return lot(a[0]) && N(a[1]) ? [a[0], a[1] | 0] : null;
    case 'hJoinPick': return [0, 1, 2].includes(a[0]) && [-1, 0, 1, 2].includes(a[1]) ? [a[0], a[1]] : null;
    case 'hArmyTo': { const w = S.army.find(q => q.n === a[0]); return w && [0, 1, 2].includes(a[1]) ? [w, a[1]] : null; }
    case 'hJobTo': return a[0] === 'need' || a[0] === 'free' ? [a[0]] : null;
    case 'hPartySend': return hCoOwn(HMIS, a[0]) && N(a[1]) && N(a[2]) && N(a[3]) && (a[1] < 0 || HC.sites[a[1]]) && HC.regs[a[1] < 0 ? a[2] : HC.sites[a[1]].reg] ? [a[0], a[1], a[2], a[3] & 31] : null;
    case 'hPartyHome': return N(a[0]) ? [a[0]] : null;
    case 'hJobPri': return lot(a[0]) && side(a[1]) ? [a[0], a[1]] : null;
    case 'hJobMore': case 'hJobFewer': return lot(a[0]) ? [a[0]] : null;
    case 'hJobSend': case 'hJobFreeOne': case 'hJobNeed': case 'hJobDraft': { const w = S.folk.find(q => q.n === a[0]); return w && (f !== 'hJobSend' || lot(a[1])) ? [w, a[1]] : null; }
    case 'hHeartHit': { const w = S.folk.find(q => q.n === a[0]); return w ? [w] : null; }   // (a blow on one of the town: 96-hearts.js)
  }
  return [];
}
function hCoRpcIn(P, m) {
  const q = m.q | 0, f = hCoOwn(HCO.f0, m.f) ? HCO.f0[m.f] : null, a = f && P.permission === 'partner' && Array.isArray(m.a) && m.a.length <= 6 ? hCoArgs(P, m.f, m.a) : null; P.ack = max(P.ack | 0, q);
  // (arms on order, pressed again, are stopped: done, though the game's own word for it is no)
  const run = m.f === 'hOrderArmy' ? () => { const had = !!hOrderOf(a[0]); f(a[0]); return !!hOrderOf(a[0]) !== had; } : () => { if (m.f === 'hPartySend' && a[1] < 0 && a[0] !== 'scout') HS.seen[a[2]] = 1; return f.apply(null, a); }, o = a ? hCoFor(P, null, run, 'rpc') : null;
  if (!o || o.r === false || o.r === null || o.r === 0) { hCoSendTown(P, hearthSave(), true); hCoSendLight(P); sendTo(P, { t: 'Hack', q, no: 1, w: o ? o.w.slice(0, 2) : [] }); return; }   // (it could not be done here: the friend's game is put right from the whole town)
  for (const l of o.w) { hSay0(l[0], l[1] || undefined); for (const Q of hCoPeers()) if (Q !== P) sendTo(Q, { t: 'Hsay', l: [[l[0], l[1], 0]] }); }
  hCoTellAll(); sendTo(P, { t: 'Hack', q, no: 0, w: m.f === 'hOrderArmy' || m.f === 'hHeartHit' || hMemFar(m.f) ? o.w.slice(0, 2) : [] });   // (hHeartHit: their own game did nothing of it, and said nothing: 96-hearts.js)
}
function hCoStkIn(P, m) {
  P.ack = max(P.ack | 0, m.q | 0); if (P.permission === 'spectator') return; const S = HS, cap = hCap(), D = m.d && typeof m.d === 'object' ? m.d : {}, B = m.g && typeof m.g === 'object' && S.witch ? m.g : {};
  for (const r of HRES) { const v = hCoOwn(D, r) ? clamp(num(D[r], 0), -999, 999) : 0; if (!v) continue; const was = S.stock[r]; S.stock[r] = clamp(was + v, 0, max(cap, was)); if (v > 0) hEver(r, S.stock[r] - was); G.dirty = true; }
  for (const k of Object.keys(B)) if (hCoOwn(HREAG, k)) { S.witch.bag[k] = clamp((S.witch.bag[k] | 0) + clamp(B[k] | 0, -99, 99), 0, 999); G.dirty = true; }
}

// ---------------- handing over, calling, raising ----------------
const hCoName = id => { if (id === 'h') return netHost() ? coopName() : COOP.hostName || 'a friend'; const w = hCoWardens().find(q => q.id === id); return w ? w.n : (COOP.peers.get(id) || {}).name || 'a friend'; };
function hCoUnitOf(id) { if (netHost()) { const P = COOP.peers.get(id); return P && P.cu; } for (const w of hCoWardens()) if (w.id === id) return w.u; return null; }
const hCoWhat = (k, n) => k === 'salve' ? n + (n === 1 ? ' salve' : ' salves') : k === 'pots' ? n + (n === 1 ? ' fire pot' : ' fire pots') : hResN(n, k);
const hCoHas = k => k === 'salve' ? HS.gear.salve | 0 : k === 'pots' ? HS.gear.pots | 0 : HS.pack[k] | 0;
function hCoTake(k, n) { if (k === 'salve') HS.gear.salve -= n; else if (k === 'pots') HS.gear.pots -= n; else HS.pack[k] -= n; G.dirty = true; }
// into your hands: as much as there is room for. Returns how much
function hCoPut(k, n) { const g = HS.gear; if (k === 'salve') { const f = min(n, 9 - (g.salve | 0)); g.salve = (g.salve | 0) + f; return f; } if (k === 'pots') { const f = min(n, 9 - (g.pots | 0)); g.pots = (g.pots | 0) + f; return f; } return hPackAdd(k, n); }
const hCoGift = k => k === 'salve' || k === 'pots' || HRES.includes(k);
function hCoGive(to, k, n) {
  n = min(n | 0, hCoHas(k)); const P = netHost() ? COOP.peers.get(to) : hCoHP(); if (n <= 0 || !hCoGift(k) || !P || (netHost() && !P.cu) || hCoWatches() || !hCoGiveNear(to)) { sfx('deny'); return; }   // (only to someone beside you: 99-members.js)
  const id = ++HCO.gid; hCoTake(k, n); HCO.gifts.set(id, { k, n, to }); sendTo(P, { t: 'Hgive', id, to, from: netHost() ? 'h' : COOP.me, fn: coopName(), k, n });   // (kept in mind until they answer: what does not reach them comes back)
  const b = hCoUnitOf(to); if (b && HU.cmd) HCO.tosses.push({ a: HU.cmd, b, t: 0, col: HRES_COL[k] || '#9bcc68' });
  sfx('pickup', 0); hCoWord('You hand ' + hCoName(to) + ' ' + hCoWhat(k, n) + '.', '#7ddc6f');
}
function hCoGiveIn(m) {
  const k = String(m.k), n = clamp(m.n | 0, 0, 999), u = HU.cmd, from = String(m.from || 'h'); if (!u || !n || !hCoGift(k)) return;
  const fit = hCoWatches() ? 0 : hCoPut(k, n), back = n - fit, fn = cleanName(m.fn) || hCoName(from);
  const a = hCoUnitOf(from); if (a) HCO.tosses.push({ a, b: u, t: 0, col: HRES_COL[k] || '#9bcc68' });
  if (fit) { sfx('pickup', 0); hFx('ring', u.x, u.y - 4, { life: 20, r: 14, col: HRES_COL[k] || '#7ddc6f' }); hPopAt(u.x, u.y - 30, '+' + hCoWhat(k, fit), HRES_COL[k] || '#7ddc6f'); hCoWord(fn + ' hands you ' + hCoWhat(k, fit) + '.', '#7ddc6f'); }
  if (back && !hCoWatches()) hCoWord('You have no room for ' + hCoWhat(k, back) + ' of it: it goes back to ' + fn + '.', '#ffd35a');
  const r = { t: 'Hgot', id: m.id | 0, to: from, from: netHost() ? 'h' : COOP.me, n: fit, back }; if (!netHost()) { sendTo(hCoHP(), r); return; }
  const P = COOP.peers.get(from); if (P && P.cu) sendTo(P, r); else hCoBack(k, back);   // (they have gone since: what there was no room for is put in the store)
}
// the answer to a gift of yours, and only to one of yours: what they had no room for is back in your hands
function hCoGotIn(m) {
  const id = m.id | 0, g = HCO.gifts.get(id); if (!g || g.to !== String(m.from || 'h')) return; HCO.gifts.delete(id);
  const back = clamp(m.back | 0, 0, g.n); if (!back) return; hCoBack(g.k, back); hCoWord(hCoName(g.to) + ' had no room for ' + hCoWhat(g.k, back) + ': you have it back.', '#ffd35a');
}
// into your hands again; and what your own pack has no room for by now, into the store
function hCoBack(k, n) { const fit = hCoPut(k, n); if (fit < n && HRES.includes(k)) hAdd(k, n - fit); }
// (on the host) a gift from one friend to another goes through here, and so does its answer
function hCoPassIn(P, m) {
  const id = m.id | 0, to = String(m.to), k = String(m.k), n = clamp(m.n | 0, 0, 999), no = () => sendTo(P, { t: 'Hgot', id, to: P.id, from: to, n: 0, back: n });
  if (!n || !hCoGift(k)) return; if (P.permission === 'spectator') { no(); return; }
  { const b = to === 'h' ? HU.cmd : (COOP.peers.get(to) || {}).cu; if (!b || !P.cu || hypot(b.x - P.cu.x, b.y - P.cu.y) > HCOK().giveR + 40) { no(); return; } }   // (only to someone beside them: a little is allowed for what the line is behind)
  if (to === 'h') { hCoGiveIn({ id, from: P.id, fn: P.name, k, n }); return; }
  const Q = COOP.peers.get(to); if (!Q || Q === P || !Q.cu || Q.permission === 'spectator') { no(); return; }
  HCO.fw.set(P.id + ':' + id, { to, k, n }); sendTo(Q, { t: 'Hgive', id, to, from: P.id, fn: P.name, k, n });
}
function hCoPassBack(P, m) {
  const id = m.id | 0, to = String(m.to); if (to === 'h') { m.from = P.id; hCoGotIn(m); return; } const key = to + ':' + id, f = HCO.fw.get(key); if (!f || f.to !== P.id) return; HCO.fw.delete(key);
  const back = clamp(m.back | 0, 0, f.n), Q = COOP.peers.get(to); if (Q && Q.cu) sendTo(Q, { t: 'Hgot', id, to, from: P.id, n: f.n - back, back }); else if (back) hCoBack(f.k, back);
}
// which way, in a word, from where you stand
function hCoWhere(x, y) { const u = HU.cmd; if (!u) return ''; const d = hypot(x - u.x, y - u.y); if (d < 70) return 'right beside you'; const W = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'][((round(atan2(y - u.y, x - u.x) / (PI / 4)) % 8) + 8) % 8]; return (d < 300 ? 'close by, to the ' : d < 900 ? 'a short walk ' : 'a long walk ') + W; }
const hCoWhereShort = (x, y) => { const u = HU.cmd; if (!u) return ''; const d = hypot(x - u.x, y - u.y); if (d < 70) return 'beside you'; const W = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'][((round(atan2(y - u.y, x - u.x) / (PI / 4)) % 8) + 8) % 8]; return (d < 300 ? 'near, ' : d < 900 ? 'off ' : 'far ') + W; };
function hCoCall() {
  const u = HU.cmd, K = HCOK(); if (!u || !hCoOn()) return; if (TOWN.t - HCO.callT < K.callGap) { sfx('deny'); return; } HCO.callT = TOWN.t;
  const m = { t: 'Hping', x: round(u.x), y: round(u.y), n: coopName() }; if (netHost()) sendAll(m); else sendTo(hCoHP(), m);
  hCoCallAt(m.x, m.y, ''); sfx('quest', 0); hCoWord('You call the others to you.', HUI.gold);
}
// (one mark for each who calls: whoever calls again is where they called last)
function hCoCallAt(x, y, n) { HCO.calls = HCO.calls.filter(q => q.n !== n); if (HCO.calls.length > 6) HCO.calls.shift(); HCO.calls.push({ x, y, n, t: 0 }); }
function hCoPingIn(m) { const x = num(m.x, 0), y = num(m.y, 0), n = cleanName(m.n) || 'A friend'; hCoCallAt(x, y, n); sfx('quest', 0); hCoWord(n + ' calls you: ' + hCoWhere(x, y) + '.', HUI.gold, { long: 1 }); }
function hCoDownSaid(u) { const n = u.onlineName || 'A friend'; if (HCO.saidDown[u.id] > TOWN.t - 120) return; HCO.saidDown[u.id] = TOWN.t; sfx('die', 60); hCoWord(n + ' is down, ' + hCoWhere(u.x, u.y) + ': hold ' + hKeyE() + ' by them to raise them.', '#ff6b6b', { long: 1 }); }
// on your feet again, by a friend's hands: where you fell, with what you carried
function hCoRise(by) {
  const u = HU.cmd, K = HCOK(); if (!u || u.st !== 'down') return;
  if (UI.open === 'hdead') { if (HCALM.dead && HCALM.dead.hard) return; closeUI(); HCALM.dead = null; }   // (the dark had closed over them already, but nobody had pressed WAKE UP)
  const held = hCoHeldNow(); HCO.held = -999; u.st = 'idle'; u.hp = max(1, round(u.maxhp * K.reviveHp)); u.stam = 100; u.kx = u.ky = 0; u.guard = 0;
  HWD.fall = -80; HWD.wait = 0; HWD.far = null; HWD.wantHome = 0; HWD.act = null; if (TOWN.ask && TOWN.ask.fall) TOWN.ask = null; hGrace(BALANCE_CONFIG.fall.grace);
  hFx('ring', u.x, u.y - 4, { life: 20, r: 14, col: '#7ddc6f' }); sfx('heal', 0); (held ? hSay0 : hCoWord)((cleanName(by) || 'A friend') + ' pulls you to your feet.', '#7ddc6f');   // (held: it was said as they began)
}
function hCoRevive(w) {
  if (!w || !w.u || w.u.st !== 'down') return false; sfx('heal', 0); hCoWord('You pull ' + w.n + ' to their feet.', '#7ddc6f');
  if (netHost()) { const P = COOP.peers.get(w.id); if (P) sendTo(P, { t: 'Hrev', by: coopName() }); } else sendTo(hCoHP(), { t: 'Hrev', id: w.id, by: coopName() });
  return false;
}
const hDownNear0 = hDownNear;
hDownNear = function (put) {
  hDownNear0(put); if (!hCoOn()) return; const K = HCOK();
  for (const w of hCoWardens()) if (w.u.st === 'down') put(w.u.x, w.u.y, K.reviveR + (HWD.act && HWD.act.n === w.u ? 8 : 0), { label: 'raise ' + w.n + ': they are down', ref: w.u, hold: K.revive, h: 20, tough: 1, urgent: 1, act: () => hCoRevive(w) }, -44);
};
// a fall, together: far slower to its end (coop.downK) while a friend is near enough to come, and never the raid's hard question in a
// friend's game (the town is the host's to give up)
const hCoFriendNear = R => { const u = HU.cmd; if (!u) return false; for (const w of hCoWardens()) if (w.u.st !== 'down' && hDist(w.u, u) < R) return true; return false; };
// (gone under in deep water, with no dry ground in reach of them for a friend to stand on: nobody can get them out, so nobody is waited for)
function hCoDeep() {
  const u = HU.cmd, R = HCOK().reviveR; if (!u || hKindAt(u.x, u.y) !== HK.water) return false;
  for (let i = 0; i < 12; i++) if (hKindAt(u.x + cos(i / 12 * TAU) * R, u.y + sin(i / 12 * TAU) * R) !== HK.water) return false; return true;
}
const hFallTick0 = hFallTick;
hFallTick = function () {
  if (!hCoOn() || HWD.wait) { hFallTick0(); return; } const K = HCOK(), held = hCoHeldNow(), near = hCoFriendNear(K.near) && !hCoDeep();
  if (!held && !(near && TOWN.t % K.downK)) hFallTick0();
  if ((held || near) && UI.open !== 'hdead') HWD.fade = min(HWD.fade, .45);   // (somebody may be on their way: the dark does not close over it while they are)
};
// somebody's hands are on one who lies there: whom yours are on (an id; '' for nobody), and on the host, the word of it to
// the one who lies there, whose own count of the fall waits for as long as it goes on
function hCoRaising() { const A = HWD.act; if (!A || !A.n || typeof A.n !== 'object') return ''; const w = hCoWardens().find(q => q.u === A.n); return w ? w.id : ''; }
function hCoHeld(id, by, u) {
  const P = id === 'h' ? null : COOP.peers.get(id), v = id === 'h' ? HU.cmd : P && P.cu; if (!v || !u || v === u || v.st !== 'down' || hDist(u, v) > 80) return;
  if (!P) { hCoHeldBy(by); return; } if (TOWN.t - (P.heldT === undefined ? -999 : P.heldT) < 15) return; P.heldT = TOWN.t; sendTo(P, { t: 'Hheld', by });
}
function hCoHeldBy(by) { const new1 = TOWN.t - HCO.held > 90 || HCO.held > TOWN.t; HCO.held = TOWN.t; HCO.heldBy = cleanName(by) || 'A friend'; if (new1) hCoWord(HCO.heldBy + ' has hold of you, and is pulling you to your feet.', '#7ddc6f'); }
const hCoHeldNow = () => TOWN.t >= HCO.held && TOWN.t - HCO.held < HCOK().held;
// (one life, and it is over: the town goes with its host, and the friends who stood in it are told)
const hCalmDeath0 = hCalmDeath;
hCalmDeath = function () { const last = hHardOn() && hCoHost(); hCalmDeath0(); if (last) sendAll({ t: 'Hword', s: coopName() + ' has fallen, and this town had one life. It ends with them.', c: '#ff6b6b' }); };
const hFallDone0 = hFallDone;
hFallDone = function () { if (hCoGuest()) { hCmdWake(HWD.wantHome ? { home: 1 } : {}); return; } hFallDone0(); };
const hCmdFall0 = hCmdFall;
hCmdFall = function (u, by) { const r = hCmdFall0(u, by); if (hCoOn() && u === HU.cmd && hCoFriendNear(HCOK().near) && !hCoDeep()) hCoWord('A friend who reaches you can raise you where you lie.', '#ffd9c0'); return r; };   // (and only where one is near enough to come)

// ---------------- the game, changed to suit ----------------
const hearthSpeed0 = hearthSpeed;
hearthSpeed = function () { return hCoOn() ? 1 : hearthSpeed0(); };   // (one day for everyone: nothing stops it and nothing hurries it)
const hSpeedHeld0 = hSpeedHeld;
hSpeedHeld = function () { if (!hCoOn()) return hSpeedHeld0(); return TOWN.speed === 1 ? null : ['1x: TOGETHER', 'the day runs at 1x, and never stops, while a friend is with you']; };
const hRestStart0 = hRestStart;
hRestStart = function () { if (!hCoOn()) return hRestStart0(); sfx('deny'); hCoWord('No resting until dawn while a friend is in the town: the night is the same night for both of you.', '#ff9a8a'); return false; };
const hRaidSizeK0 = hRaidSizeK;
hRaidSizeK = function () { return hRaidSizeK0() * (hCoHost() ? 1 + HCOK().raid * hCoPeers().filter(P => P.permission !== 'spectator').length : 1); };   // (more wardens on the wall: more of them at the gate)
// a friend's hands at a building going up count as a warden's do
const hBldSitesTick0 = hBldSitesTick;
hBldSitesTick = function () {
  hBldSitesTick0(); if (!hCoHost() || !HS.queue.length) return; const W = BALANCE_CONFIG.build.work, P = hCoPeers().filter(Q => Q.cu.st !== 'down' && Q.permission !== 'spectator'); if (!P.length) return;
  for (const key of HS.queue.slice()) {
    const L = HS.lots[key]; if (!L || !L.up || hFellWait(key)) continue; const N = hNext(L); if (!N) continue; const r = hLotRect(key); let k = 0;
    for (const Q of P) { const u = Q.cu; if (max(r[0] - u.x, 0, u.x - r[0] - r[2]) <= W.near && max(r[1] - u.y, 0, u.y - r[1] - r[3]) <= W.near) k += W.warden * HCOK().hands * hTreeBuildK(); }
    if (k > 0) { L.b = min(1, L.b + k / (hCrewFull() * hWorkSecs(N.t) * 60)); if (L.b >= 1) hBuilt(key); }
  }
};
const hWardenTick0 = hWardenTick;
hWardenTick = function () { if (hCoWatches() && !UI.open && HWD.near && (pressed[HKEY.use] || pressed.KeyF)) hCoOnlyLook(); HCO.own++; try { hWardenTick0(); } finally { HCO.own--; } };
// a card that tells of something done (a raid's end, squads home, the dead) stands in every game
const hReport0 = hReport;
hReport = function (title, col, lines, wait) {
  hReport0(title, col, lines, wait); if (!hCoHost() || !HCO.tickOn || HCO.own) return;
  const L = []; for (const l of Array.isArray(lines) ? lines.slice(0, 14) : []) if (Array.isArray(l) && typeof l[0] === 'string') L.push([l[0].slice(0, 200), typeof l[1] === 'string' ? l[1].slice(0, 9) : '']);
  sendAll({ t: 'Hrep', ti: String(title).slice(0, 80), c: typeof col === 'string' ? col.slice(0, 9) : '', l: L, w: wait | 0 });
};
// what the town says is said in every game (what your own hands did is yours alone to hear), and what is only written into
// its chronicle, a raid's end or a party home, is written into every one of them (a line's third: 0 said, 1 said for long,
// 2 written). Nothing is passed on of what is written while f runs in hCoMum(f)
const hCoTellLine = (text, col, k) => { if (HCO.says.length < 12) HCO.says.push([String(text).slice(0, k === 2 ? 600 : 240), typeof col === 'string' ? col.slice(0, 9) : '', k]); };
const hCoPass = (text, col, k) => { if (HCO.tickOn && !HCO.own) hCoTellLine(text, col, k); };
const hCoMum = f => { HCO.mum++; try { return f(); } finally { HCO.mum--; } };
// what everyone in the town should hear for themselves, on the screen of every game (from the game the town runs in). Each
// game writes it into its own chronicle as it hears it, so nothing of it is passed on besides
function hCoAloud(text, col) { hCoMum(() => hCoWord(text, col, { long: 1 })); if (netHost()) sendAll({ t: 'Hword', s: String(text).slice(0, 240), c: col }); }
const hSay0 = hSay, hLog0 = hLog;
hSay = function (text, col, o) { hCoMum(() => hSay0(text, col, o)); hCoPass(text, col, o && o.long ? 1 : 0); };
hLog = function (text, col, imp) { hLog0(text, col, imp); if (!HCO.mum) hCoPass(text, col, 2); };
{ const f0 = hHint; hHint = function (...a) { return hCoMum(() => f0.apply(this, a)); }; }   // (a hint is for whoever has the key under their hand)
const chatLine0 = chatLine;
chatLine = function (n, s, col) { chatLine0(n, s, col); if (WORLD.hearth && HS && G.state === 'play' && !HCO.hush) hCoWord((n ? n + ': ' : '') + s, n ? '#fff1a8' : col || '#8ff5e6', { n }); };
const hearthKey0 = hearthKey;
hearthKey = function (k, e) {
  if (HS && !G.dialog && hCoOn()) {
    if (hCoWatches() && !UI.open && (HLED_KEY[k] || k === HKEY.map || k === HKEY.realm || k === HKEY.view || k === HKEY.give)) { hCoOnlyLook(); pressed[k] = false; keys[k] = false; return true; }
    if (k === 'Escape' && HCO.give && !UI.open) { HCO.give = null; sfx('ui'); pressed[k] = false; return true; }
    if (!UI.open && (k === 'Enter' || k === 'NumpadEnter')) { chatKey(); pressed[k] = false; return true; }
    if (!UI.open && k === HKEY.call) { hCoCall(); pressed[k] = false; return true; }
    if (!UI.open && k === HKEY.give) { const w = hCoGiveNearest(); if (!HCO.give && !w) sfx('deny'); else hCoGiveTo(HCO.give ? null : w.id); pressed[k] = false; return true; }   // (to whoever stands beside you: with nobody near enough the key says no)
  }
  return hearthKey0(k, e);
};

// ---------------- what is seen ----------------
function hCoFxTick() { for (let i = HCO.tosses.length - 1; i >= 0; i--) if (++HCO.tosses[i].t > 26) HCO.tosses.splice(i, 1); for (let i = HCO.calls.length - 1; i >= 0; i--) if (++HCO.calls[i].t > HCOK().callLife) HCO.calls.splice(i, 1); }
// over a friend who is down, whom you can still reach: a big white cross on red that beats, never missed at night or under
// the trees
function hDownMark(c, x, y) {
  const r = 6 + round(2 * (.5 + .5 * sin(G.time * .25))), w = r * 2 + 1; y -= r - 4;
  c.fillStyle = 'rgba(255,74,61,.22)'; c.fillRect(x - r - 3, y - r - 3, w + 6, w + 6); c.fillStyle = '#120d1f'; c.fillRect(x - r - 1, y - r - 1, w + 2, w + 2); c.fillStyle = '#e2483b'; c.fillRect(x - r, y - r, w, w);
  c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(x - r, y - r, w, 1); c.fillStyle = '#fff'; c.fillRect(x - 1, y - r + 2, 3, w - 4); c.fillRect(x - r + 2, y - 1, w - 4, 3);
}
const hOverDraw0 = hOverDraw;
hOverDraw = function (c, al, x0, x1, y0, y1) {
  hOverDraw0(c, al, x0, x1, y0, y1); if (!hCoOn()) return;
  // a friend down: a mark over them, and their name
  for (const w of hCoWardens()) { const u = w.u; if (u.st !== 'down' || !u.onScreen) continue; const x = round(lerp(u.px, u.x, al)), y = round(lerp(u.py, u.y, al)); hDownMark(c, x, y - 14); c.save(); c.font = '6px monospace'; c.textAlign = 'center'; c.textBaseline = 'bottom'; c.fillStyle = '#120d1f'; c.fillText(w.n, x, y - 27); c.fillStyle = '#ff9a8a'; c.fillText(w.n, x, y - 28); c.restore(); }
  // something handed over, in the air between the two
  for (const q of HCO.tosses) { const k = q.t / 26, x = round(lerp(q.a.x, q.b.x, k)), y = round(lerp(q.a.y, q.b.y, k) - 12 - sin(k * PI) * 22); c.fillStyle = '#120d1f'; c.fillRect(x - 3, y - 3, 6, 6); c.fillStyle = q.col; c.fillRect(x - 2, y - 2, 4, 4); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x - 2, y - 2, 2, 1); }
  // a call: a ring that beats where they stood, and who
  for (const q of HCO.calls) { const b = (q.t >> 3) & 3, r = 8 + b * 3, x = round(q.x), y = round(q.y) - 4, a = clamp((HCOK().callLife - q.t) / 60, 0, 1); c.globalAlpha = a; c.fillStyle = '#120d1f'; for (const [dx, dy, w, h] of [[-r - 1, -r - 1, 6, 3], [-r - 1, -r - 1, 3, 6], [r - 4, -r - 1, 6, 3], [r - 1, -r - 1, 3, 6], [-r - 1, r - 1, 6, 3], [-r - 1, r - 4, 3, 6], [r - 4, r - 1, 6, 3], [r - 1, r - 4, 3, 6]]) c.fillRect(x + dx, y + dy, w, h);
    c.fillStyle = HUI.gold; for (const [dx, dy, w, h] of [[-r, -r, 4, 1], [-r, -r, 1, 4], [r - 3, -r, 4, 1], [r, -r, 1, 4], [-r, r, 4, 1], [-r, r - 3, 1, 4], [r - 3, r, 4, 1], [r, r - 3, 1, 4]]) c.fillRect(x + dx, y + dy, w, h);
    if (q.n) { c.font = '6px monospace'; c.textAlign = 'center'; c.textBaseline = 'bottom'; c.fillStyle = '#120d1f'; c.fillText(q.n, x, y - r - 2); c.fillStyle = HUI.gold; c.fillText(q.n, x, y - r - 3); c.textAlign = 'left'; } c.globalAlpha = 1; }
};
// under the corner map: who is with you (their life, where they are, GIVE and CALL), and the card that hands things over
// (a plate is as wide as the map's column on a phone, and at a desk it reaches 20 further in than the map, which is a
// square there and narrower. On a screen that has the small map it is 5 wider than that, 79: a name may be
// twelve letters, and twelve of the widest are 71 across; in 74 the last two were cut to dots)
const hCoPlateW = uw => (uw > 330 ? 104 : 75) + 4;
// (the name on a plate, in `room` across. Nobody's is marked: whose game the town runs on is not said)
function hCoPlateName(w, room) { return fitText(w.n, room); }
// ---------------- a friend's plate: tall, whole, or short ----------------
// Whole, a plate is a name, a life, GIVE and CALL (31 high), and a line more for one who is down (42). Under the map there
// is not always room for that: a low window; a phone, where the column ends at the thumbs' own buttons. A plate with no
// room there stood in the nearest clear place, each for itself: three friends on a small phone were scattered among the
// thumbs' buttons, and on one held sideways they stood in a block over the middle of the town. So, by the room under the
// map and how many friends there are (never by who is down: a plate does not change its shape in a fight):
//   tall: every plate would have room with its line more. As they always were.
//   whole: they have room without it. One who is down has a red plate and no line.
//   short: not even that. A plate is a name and a life (17), and a press on it opens it, to GIVE and CALL, until the next
//   press on it or for coop.plateOpen ticks. One open at a time.
// (the room: from the head of the column down to the first of the thumbs' buttons that reaches into it, or to the foot of
// the screen)
function hCoPlateRoom(uw, y0) { const pw = hCoPlateW(uw), x0 = uw - pw - HUD_M; let foot = VS.uh - HUD_M; for (const r of touchRects()) if (r[0] < x0 + pw && r[0] + r[2] > x0 && r[1] + r[3] > y0) foot = min(foot, r[1]); return foot - y0; }
function hCoPlateForm(n, room) { return n * 42 + (n - 1) * HUD_GAP <= room ? 'tall' : n * 31 + (n - 1) * HUD_GAP <= room ? 'whole' : 'short'; }
function hCoPlateOpen(id) { return HCO.open === id && (TOWN.t - HCO.openT < HCOK().plateOpen || !!(HCO.give && HCO.give.to === id)); }   // (it stays open while you give to them)
function hCoPlateH(w, form) { return form === 'short' ? (hCoPlateOpen(w.id) ? 31 : 17) : form === 'tall' && w.u.st === 'down' ? 42 : 31; }
const hOpenMark0 = hOpenMark;
// (where their plates stand is settled at once, HCO.spots, so that a card, a question or the big words, placed before the
// plates are drawn, keep clear of them: 8-panels.js hHudSpot. In the map's column, under the code. On a short phone that
// column runs in among the thumbs' own buttons, and in a narrow window something may stand in it: a plate that would be
// under one of those stands in the nearest place clear of it all, and the column goes on from there. One that an open
// card would cover waits until the card is closed: null)
// (the column starts under the code where the code heads it, and at the map's foot where the code found room somewhere
// else: it was under the code wherever that went, and with the code low on a small phone the plates ran off the foot of
// the screen with room for them over it. A plate keeps clear of the code as of the rest. Short plates with no room under
// the map even so stand in a row along the foot of the screen, where a phone held upright has a strip clear under the
// thumbs' own buttons: the one place there where they are together and on nothing. One with no room under the others,
// a third friend in a low window, stands beside them, as near the head of the column as there is room; and one with no
// place on the screen at all waits for one, null, and is not drawn half off it)
hOpenMark = function (c, uw, y, box) {
  const h = hOpenMark0(c, uw, y, box); HCO.hudY = h ? y + h + HUD_GAP : y; HCO.spots = null; HCO.memAt = null; HCO.form = 'tall';   // (under the code: its 17 and the gap)
  if (!TOWN.off || !hCoOn() || TOWN.cmdv || G.dialog || !HU.cmd) return h;
  const pw = hCoPlateW(uw), card = hCardOpen(), x0 = uw - pw - HUD_M, W = hCoWardens(), n = W.length, g = HUD_GAP, uh = VS.uh, yh = HCO.hudY + (G.savedNote ? 14 : 0), y0 = yh + (n ? 11 + g : 0); let px = x0, py = y0, i = 0; HCO.spots = [];
  // (the members' own panel: its name heads the column, and its mark folds the plates away under it. Folded, none has a place)
  if (n) { const at = hHudSpot(x0, yh, pw, 11); if (at) { TOWN.off.push([at[0], at[1], pw, 11, 1]); if (!hGivesWay(at[0], at[1], pw, 11)) { HCO.memAt = at; box(at[0], at[1], pw, 11); } if (hFoldOn('mem')) { HCO.spots = W.map(() => null); return h; } } }   // (it gives way as a plate does, its ground kept: hGivesWay)
  const room = hCoPlateRoom(uw, y0), form = HCO.form = hCoPlateForm(n, room), rowW = n * pw + (n - 1) * g, rx = round((uw - rowW) / 2); let row = false;
  if (form === 'short' && 31 + (n - 1) * (17 + g) > room && rowW <= uw - 2 * HUD_M) { let low = y0; for (const r of touchRects()) if (r[0] < rx + rowW && r[0] + r[2] > rx) low = max(low, r[1] + r[3]); row = uh - HUD_M - 31 >= low + g; }   // (room in the column for one of them open: 31, and the rest short)
  for (const w of W) { const ph = hCoPlateH(w, form); if (row) { px = rx + i * (pw + g); py = uh - HUD_M - ph; } i++;
    if (card && px < card[0] + card[2] && px + pw > card[0] && py < card[1] + card[3] && py + ph > card[1] - 5) HCO.spots.push(null);
    else { const whole = q => q && q[1] + ph <= VS.uh - HUD_M ? q : null, at = whole(hHudSpot(px, py, pw, ph)) || whole(hHudSpot(px, py, pw, ph, 1)) || whole(hHudSpot(x0, y0, pw, ph, 1)); if (!at) { HCO.spots.push(null); continue; }   // (whole: a place nothing stands in may still be off the foot of the screen)
      [px, py] = at; HCO.spots.push(hGivesWay(px, py, pw, ph) ? null : [px, py]); TOWN.off.push([px, py, pw, ph, 1]); if (HCO.spots[HCO.spots.length - 1]) box(px, py, pw, ph); }   // (a plate gives way to the big words, a MORNING card or a question that has no other place, its ground kept: 8-panels.js hGivesWay)
    py += ph + HUD_GAP; }
  return h;
};
// ---------------- the card you give from ----------------
// It is a card like a building's (8-panels.js hCardOpen): asking for it puts a building's card away, and a building chosen
// after puts it away. Up: a friend to give to is here, and nothing else has the screen. Its rows: each thing in your hands
function hCoGiveTo(id) { HCO.give = id ? { to: id } : null; if (id) { TOWN.sel = null; TOWN.razeAsk = null; } sfx('ui'); }
function hCoGiveOn() { const Gv = HCO.give; return !!Gv && !TOWN.sel && !!HS && hCoOn() && !UI.open && !TOWN.cmdv && !G.dialog && !!HU.cmd && !hCoWatches() && hCoWardens().some(w => w.id === Gv.to); }
function hCoGiveRows() { const rows = HRES.filter(r => (HS.pack[r] | 0) > 0).map(r => [r, HS.pack[r] | 0, HRES_COL[r]]); if (HS.gear.salve > 0) rows.push(['salve', HS.gear.salve | 0, '#9bcc68']); if (HS.gear.pots > 0) rows.push(['pots', HS.gear.pots | 0, '#ff9a3d']); return rows; }
function hCoGiveRect() { return hCoGiveOn() ? hCardRect(20 + max(1, hCoGiveRows().length) * 14 + 4, 168) : null; }
const drawTownHud0 = drawTownHud;
drawTownHud = function (c) {
  HCO.hudY = 0; HCO.signs = []; if (HCO.give && TOWN.sel) HCO.give = null; drawTownHud0(c); if (!hCoOn() || UI.open || TOWN.cmdv || G.dialog || !HU.cmd || !HCO.hudY) return;
  const W = hCoWardens(), uw = VS.uw, uh = VS.uh, big = uw > 330, pw = hCoPlateW(uw), watch = hCoWatches(); let y = HCO.hudY + (G.savedNote ? 14 : 0), tip = null;
  const own = (x, y, w, h) => { hit(x, y, w, h, () => { }); if (TOWN.hudR) TOWN.hudR.push([x, y, w, h]); if (inR(x, y, w, h)) TOWN.overUi = true; };
  let px = uw - pw - HUD_M, wi = 0;
  // (the members' panel: its name over the plates, how many of you there are, and the mark that folds the plates away)
  if (HCO.memAt && W.length) { const [hx, hy] = HCO.memAt; hPlate(c, hx, hy, pw, 11, 'hud'); own(hx, hy, pw, 11); textS(c, 'MEMBERS ' + (W.length + 1), hx + 4, hy + 2, HUI.dim); hFoldMark(c, hx + pw - 11, hy + 1, 'mem', 'btn:members fold'); }
  for (const w of W) {
    // (their name, their life, GIVE and CALL; where they are is the tip's to say, or an arrow's when they are down or call. A line more only when they are down)
    const u = w.u, down = u.st === 'down', form = HCO.form || 'tall', short = form === 'short', open = short && hCoPlateOpen(w.id), h = hCoPlateH(w, form);
    { const at = HCO.spots && HCO.spots[wi++]; if (HCO.spots && !at) { y += h + HUD_GAP; continue; } if (at) [px, y] = at; }   // (where it was settled it would stand, or waiting for an open card: hOpenMark above)
    hPlate(c, px, y, pw, h, 'hud', down ? '#e2483b' : undefined);
    // (a short plate is a button itself: a press opens it, the next shuts it, and the mark at the end of its life says
    // which way it goes. In WHICH? it goes by the friend's name. The button of an opened one is its name alone, with the
    // plate's own ground under the rest: a finger on a thing that smaller things are drawn on is taken for the nearest of
    // those, hitFind, so that with the whole plate the button no finger could shut it again. And the name ends five dots
    // over GIVE and CALL: any nearer, a finger on CALL would be asked which of the two it meant, touch.doubt)
    if (short) { if (open) hit(px, y, pw, h, () => { }); hit(px, y, pw, open ? 12 : 17, () => { if (hCoPlateOpen(w.id)) HCO.open = null; else { HCO.open = w.id; HCO.openT = TOWN.t; } sfx('ui'); }, false, 'btn:friend', w.n.toUpperCase()); if (TOWN.hudR) TOWN.hudR.push([px, y, pw, h]); if (inR(px, y, pw, h)) TOWN.overUi = true; } else own(px, y, pw, h);
    textS(c, hCoPlateName(w, pw - 8), px + 4, y + 3, down ? '#ff9a8a' : HUI.gold); bar(c, px + 4, y + 13, pw - 8 - (short ? 9 : 0), 3, clamp(u.hp / (u.maxhp || 100), 0, 1), '#e2483b', '#8f2233');
    if (short) { const mx = px + pw - 9, my = y + 13; c.fillStyle = down ? '#ff9a8a' : HUI.gold; for (let k = 0; k < 3; k++) c.fillRect(mx + (open ? 2 - k : k), my + k, open ? 1 + 2 * k : 5 - 2 * k, 1); }
    if (down && h === 42) textS(c, textW('DOWN: go to them') <= pw - 8 ? 'DOWN: go to them' : 'DOWN: go help', px + 4, y + 19, '#ff6b6b');   // (said whole: on the narrow plate of a small phone it was cut to 'DOWN: go to..')
    if (!short || open) { const bw = (pw - 8 - HUD_GAP) >> 1, by = y + h - 14; { const far = !hCoGiveNear(w.id); hBtn(c, px + 4, by, bw, 11, 'GIVE', () => hCoGiveTo(HCO.give && HCO.give.to === w.id ? null : w.id), { on: !!(HCO.give && HCO.give.to === w.id), off: watch || far, why: far && !watch ? 'stand beside them' : '', flat: 1 }); }
      hBtn(c, px + 4 + bw + HUD_GAP, by, bw, 11, 'CALL', hCoCall, { off: TOWN.t - HCO.callT < HCOK().callGap, flat: 1 }); }
    if (inR(px, y, pw, h) && !TOWN.tip) tip = [[w.n.toUpperCase(), HUI.gold], [hCoWhereShort(u.x, u.y), HUI.paper, null, 1]].concat(short && !open ? [[(mobileDevice ? 'touch' : 'click') + ': GIVE and CALL', HUI.mute]] : []);   // (their name is on the plate already: what is said is where they are)
    y += h + HUD_GAP;
  }
  // out of sight: an arrow at the edge of the screen toward each who is down, and toward a call. (Where the others are is
  // said under the pointer, on their plates.) Those that would stand by one another are one arrow with all their
  // names; and each is clear of those drawn before it, and of what is being said
  const off = HCOV.box ? [HCOV.box] : [], far = [], k = (TOWN.z || 2) / VS.ui; HCO.signs = [];
  const sign = (x, yy, col, s) => {
    const sx = (x - TOWN.vl) * k, sy = (yy - TOWN.vt) * k; if (sx > 10 && sx < uw - 10 && sy > 10 && sy < uh - 10) return;
    const ex = clamp(sx, 24, uw - 24), ey = clamp(sy, 48, uh - 68), q = far.find(q => abs(q.ex - ex) < 50 && abs(q.ey - ey) < 40); if (q) q.L.push(s); else far.push({ sx, sy, ex, ey, col, L: [s] });
  };
  for (const w of W) if (w.u.st === 'down') sign(w.u.x, w.u.y - 12, '#ff6b6b', w.n + ' is down');
  for (const q of HCO.calls) if (q.n) sign(q.x, q.y, HUI.gold, q.n + ' calls');
  for (const q of far) { const M = hEdgeSign(c, uw, uh, q.sx, q.sy, q.col, q.L, off); off.push([M.tip[0] - 8, M.tip[1] - 8, 16, 16]); if (M.lab) off.push(M.lab); HCO.signs.push({ s: q.L, tip: M.tip, lab: M.lab }); }
  // (what the pointer is on, said over all of it: the town's own tip was drawn before these plates were, 8-panels.js)
  const said = () => { if (tip && !HARMY.wheel && (!mobileDevice || mouse.held)) hTipDraw(c, TOWN.tip = tip); };
  const Gv = HCO.give; if (!Gv) return said(); if (watch || !W.some(w => w.id === Gv.to) || !hCoGiveNear(Gv.to)) { HCO.give = null; return said(); }   // (they have stepped away: the card is put down)
  // the card: a row for each thing in your hands, and how many of it to hand over. Where a building's card stands (hCoGiveRect)
  const R = hCoGiveRect(); if (!R) return said(); const K = HCOK(), rows = hCoGiveRows(), [cx, cy, cw, ch] = R; hPlate(c, cx, cy, cw, ch, 'card'); own(cx, cy, cw, ch);
  textS(c, fitText('GIVE TO ' + hCoName(Gv.to).toUpperCase(), cw - 30), cx + 6, cy + 5, HUI.gold); hBtn(c, cx + cw - 18, cy + 3, 13, 11, 'X', () => { HCO.give = null; sfx('ui'); }, { flat: 1 });
  let ry = cy + 18; if (!rows.length) { textS(c, 'Your hands are empty.', cx + 6, ry + 2, HUI.paper); ry += 14; }
  for (const [k, n, col] of rows) {
    c.fillStyle = col; c.fillRect(cx + 6, ry + 3, 4, 4); textS(c, fitText((k === 'salve' ? 'salves' : k === 'pots' ? 'fire pots' : k) + '  ' + n, 74), cx + 14, ry + 1, HUI.text); let bx = cx + cw - 6;
    for (const q of ['ALL'].concat(K.give.slice().reverse())) { const amt = q === 'ALL' ? n : q, lab = q === 'ALL' ? 'ALL' : String(q), bw = q === 'ALL' ? 24 : 16; bx -= bw; hBtn(c, bx, ry, bw, 11, lab, () => hCoGive(Gv.to, k, amt), { off: amt > n, flat: 1 }); bx -= 2; }
    ry += 14;
  }
  said();
};

// ---------------- what each game hears of the other (12-playing-together/1-co-op.js onMsg asks) ----------------
function hCoMsg(P, m, H) {
  const t = m.t; if (t !== 'htown' && (typeof t !== 'string' || t[0] !== 'H')) return false; if (!HS) return true;
  if (H) {
    if (!P.cu) return true;
    switch (t) {
      case 'Hme': {
        const cu = P.cu, h = m.h; if (!Array.isArray(h)) return true; cu.maxhp = clamp(num(m.mx, 100), 1, 5000); cu.hpNet = clamp(num(h[3], 0), 0, cu.maxhp); cu.hp = cu.hpNet; if (hCoOwn(HKIT, m.k)) cu.kit = m.k; cu.fast = clamp(num(m.f, 1), .3, 3); P.hand = typeof m.a === 'string' ? m.a.slice(0, 16) : '';
        cu.nx = num(h[1], cu.x); cu.ny = num(h[2], cu.y); cu.ang = num(h[6], cu.ang); const b = h[7] | 0; cu.guard = b & 1; cu.hid = b & 32 ? 1 : 0; cu.trd = b & 128 ? 1 : 0; if (b & 16) cu.inv = max(cu.inv | 0, 6); hCoSetSt(cu, clamp(h[4] | 0, 0, 6), h[5] | 0);
        if (m.l) { const L = hCoLookIn(m.l); if (L) cu.look = L; } P.raising = typeof m.r === 'string' ? m.r.slice(0, 24) : ''; if (m.n) cu.name = cu.onlineName = P.name = hCoFreeName(P, m.n); if (Array.isArray(m.pw)) P.pw = [clamp(num(m.pw[0], 1), .2, 12), clamp(num(m.pw[1], 0), 0, .9)]; return true;
      }
      case 'Hraw': hCoRawIn(P, m); return true;
      case 'Hstk': hCoStkIn(P, m); return true;
      case 'Hrpc': hCoRpcIn(P, m); return true;
      case 'Hn': if (P.permission !== 'spectator') hCoNodesIn(m, P); return true;
      case 'Hproj': if (P.permission !== 'spectator') hCoProjIn(m); return true;
      case 'Hpot': if (P.permission !== 'spectator') hCoAs(P, () => hSiegeFire(num(m.x, 0), num(m.y, 0))); return true;
      case 'Hdo': hCoDoIn(P, m); return true;
      case 'Hgate': hCoGateIn(P, m); return true;
      case 'Hdeed': hCoDeedIn(P, m); return true;
      case 'Hgive': hCoPassIn(P, m); return true;
      case 'Hgot': hCoPassBack(P, m); return true;
      case 'Hping': m.n = P.name; hCoPingIn(m); sendAll(m, P); return true;
      case 'Hrev': { const d = hDist(P.cu, m.id === 'h' ? HU.cmd : (COOP.peers.get(String(m.id)) || {}).cu || { x: 1e9, y: 1e9 }); if (d > 80) return true; if (m.id === 'h') hCoRise(P.name); else { const Q = COOP.peers.get(String(m.id)); if (Q && Q.cu) sendTo(Q, { t: 'Hrev', by: P.name }); } return true; }
    }
    return true;
  }
  if (!HCO.in) { if (t === 'htown' && m.town && typeof m.town === 'object' && WORLD.hearth) hearthLoad(m.town); return true; }
  switch (t) {
    case 'htown': if (m.town && typeof m.town === 'object') { HCO.blob = m.town; HCO.due = 2; } else if (m.k && typeof m.k === 'object' && HCO.blob) { for (const k in m.k) { if (m.k[k] === null) delete HCO.blob[k]; else HCO.blob[k] = m.k[k]; } HCO.due = max(HCO.due, m.c ? 2 : 1); } return true;
    case 'Hu': if (Array.isArray(m.h)) for (const h of m.h) { const u = Array.isArray(h) ? HCO.pups.get(h[0] | 0) : null; if (u) hCoHotIn(u, h); } return true;
    case 'Hc': hCoColdIn(m); return true;
    case 'Hf': hCoFolkIn(m); return true;
    case 'Hs': hCoLightIn(m); return true;
    case 'Hn': hCoNodesIn(m); return true;
    case 'Hbolt': hCoBoltIn(m); return true;
    case 'Htorn': hCoTornIn(m); return true;   // (what flies off a building a tornado has torn: 65-whirlwind.js)
    case 'Hcart': hVilCart0(HRES.includes(m.g) ? m.g : 'food', m.s < 0 ? -1 : 1); return true;
    case 'Hsay': if (Array.isArray(m.l)) for (const q of m.l.slice(0, 6)) if (Array.isArray(q)) { const s = String(q[0] || ''), col = String(q[1] || '').slice(0, 9) || undefined; if (q[2] === 2) hLog0(s.slice(0, 600), col); else hSay0(s.slice(0, 240), col, q[2] ? { long: 1 } : undefined); } return true;
    case 'Hlog': { const own = TOWN.log, k = e => e.d + '|' + e.text; hLogLoad(m.l); const had = new Set(TOWN.log.map(k)); TOWN.log = own.filter(e => !had.has(k(e))).concat(TOWN.log).slice(0, BALANCE_CONFIG.log.most); return true; }
    case 'Hhurt': hCoHurtIn(m); return true;
    case 'Hheal': { const u = HU.cmd; if (u && u.st !== 'down') u.hp = min(u.maxhp, u.hp + clamp(num(m.r, 0), 0, 200)); return true; }
    case 'Hloot': hCoLootIn(m); return true;
    case 'Hdid': hCoDidIn(m); return true;
    case 'Hway': hCoWayIn(m); return true;
    case 'Hproj': hCoProjIn(m); return true;
    case 'Hgive': hCoGiveIn(m); return true;
    case 'Hgot': hCoGotIn(m); return true;
    case 'Hping': hCoPingIn(m); return true;
    case 'Hrep': { const L = []; for (const l of Array.isArray(m.l) ? m.l.slice(0, 14) : []) if (Array.isArray(l) && typeof l[0] === 'string') L.push([l[0].slice(0, 200), /^#[0-9a-f]{3,8}$/i.test(l[1]) ? l[1] : HUI.paper]); if (typeof m.ti === 'string' && m.ti) hReport0(m.ti.slice(0, 80), /^#[0-9a-f]{3,8}$/i.test(m.c) ? m.c : HUI.gold, L, clamp(m.w | 0, 0, 600)); return true; }
    case 'Hrev': hCoRise(m.by); return true;
    case 'Hheld': hCoHeldBy(m.by); return true;
    case 'Hword': hCoWord(String(m.s || '').slice(0, 240), /^#[0-9a-f]{3,8}$/i.test(m.c) ? m.c : undefined, { long: 1 }); return true;
    case 'Hack': { HCO.rpcN = max(0, HCO.rpcN - 1); const L = Array.isArray(m.w) ? m.w.slice(0, 2).filter(q => Array.isArray(q) && q[0]).map(q => [String(q[0]).slice(0, 240), /^#[0-9a-f]{3,8}$/i.test(q[1]) ? q[1] : undefined]) : []; if (m.no && !L.length) L.push(['The town could not do that just now.', '#ff9a8a']);
      for (const q of L) hSay0(q[0], q[1]); if (m.no) { sfx('deny'); if (!hQuestOn()) hWhyShow(hWhyShort(L[0][0]), null); } return true; }
  }
  return true;
}
