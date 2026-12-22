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
//                       at a time ('htown'), and what was taken from the country ('Hn')
//   a friend tells      where their warden is ('Hme'), what their blows took from the host's foes ('Hraw'), what they
//                       put in the store or took out ('Hstk'), what they took from the country ('Hn'), and what they
//                       asked the town to do, by name ('Hrpc': build this here, raise that, train one)
//   blows               a friend's blow lands in the friend's own game, on the picture of the foe there, and the life
//                       it took is told to the host; a foe's blow on a friend is told to the friend, whose own game
//                       decides what the guard and the mail made of it. So each warden's fight feels as quick as alone
//   handing over        GIVE: what you carry, salves and fire pots, to a friend anywhere in the country; CALL: a mark
//                       and a horn where you stand; hold E by a fallen friend to raise them
//
// The game changes to suit (BALANCE_CONFIG.coop): the day runs at 1x and nothing stops it, raids come larger, a
// friend's hands count at a building, the country wakes round each warden, and a fall is not the end while a friend
// can reach you. Nothing here runs in a town played alone: every wrap below first asks hCoOn().

const HCO = { in: 0, pups: new Map(), blob: null, due: 0, appT: 0, seq: 0, pend: [], stk: {}, bag: {}, nsh: {}, rpcN: 0, rpcT: 0, inRpc: 0, give: null, calls: [], tosses: [], says: [], tickOn: 0, own: 0,
  callT: -9999, hudY: 0, wid: new Map(), meN: 0, meKey: '', hostW: 0, f0: {}, joining: 0, saidDown: {} };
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
const HCO_OWN = new Set(['pack', 'gear', 'drop', 'cmd', 'told', 'seen', 'orders', 'weary']);
const HCO_LIGHT = new Set(['stock', 'fuel', 'day', 'dayP', 'days', 'eat', 'come', 'born', 'hungry', 'nodes', 'wear', 'v']);
const HCO_CORE = new Set(['lots', 'queue', 'folk', 'fire', 'ruins', 'cv', 'cut', 'fell', 'gate', 'lid', 'tier', 'craft', 'tech', 'land', 'witch', 'way', 'sanct', 'endg', 'post', 'mat', 'camp', 'conq', 'arms']);
const HCO_TOWNK = ['sel', 'feed', 'pops', 'report', 'repq', 'speed', 'drag', 'razeAsk', 'hoverKey', 'hoverFolk', 'hoverUnit', 'cmdv', 'snap', 'ask', 'bkey', 'tip', 'zoomD', 'log', 'place', 'box', 'need', 'needN'];
const HCO_ST = ['idle', 'wind', 'rec', 'stun', 'roll', 'down', 'guard'];
// what of a unit is told again and again, or is this game's own business: never part of who it is
const HCO_SKIP = new Set(['id', 'x', 'y', 'px', 'py', 'hp', 'st', 'stT', 'ang', 'face', 'cd', 'aa', 'kx', 'ky', 'pi', 'pathT', 'gx', 'gy', 'stuck', 'sx', 'sy', 'sa', 'dead', 'gone', 'deadT', 'walk', 'moving', 'flash',
  'brace', 'calm', 'flee', 'guard', 'guardT', 'mx', 'my', 'pace', 'hurtT', 'struck', 'windT', 'onScreen', 'inv', 'stam', 'mor', 'aim', 'lung', 'hitMul', 'pup', 'partner', 'nx', 'ny', 'hpSeen', 'hpNet', 'hitT', 'holdT',
  'stunOut', 'cmd', 'hid', 'fly', 'atkT', 'tgt', 'charging', 'cleave', 'rch', 'shots', 'rest']);
// what the town can be asked to do by a friend, by name (each is a function of the game, and runs on the host as it does alone)
const HCO_RPC = ['hBuildAt', 'hBuild', 'hUpgrade', 'hRaze', 'hRaiseFire', 'hClearAt', 'hPaveAt', 'hGateLay', 'hGateRaise', 'hQueueMove', 'hTrain', 'hPutOut', 'hDrill', 'hKindle', 'hOrderArmy', 'hWorkMake', 'hRamBuild', 'hCraftStudy', 'hCraftUse'];
// what stays the host's to decide
const HCO_HOSTS = ['hResearch', 'hEvBread', 'hEvDeal', 'hEvFest', 'hEvLearn', 'hEvReag', 'hEvWell', 'hConMovePut', 'hOrder'];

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
  if (u.wk) o._wk = JSON.stringify(u.wk); if (u === HU.cmd) { o.name = o.onlineName = coopName(); o.coW = 1; } return o;
}
function hCoFields(u, f) {
  for (const k in f) { if (HCO_SKIP.has(k) || k === 'brain' || k === 'look') continue; const v = f[k];
    if (v === null) delete u[k]; else if (k === '_wk') { try { const w = JSON.parse(v); if (w && typeof w === 'object') u.wk = w; } catch (e) { } } else if (typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') u[k] = v; }
}
// where it is and what it is at: [id, x, y, life, what it is doing, how long of it is left, the way it faces, marks]
function hCoHot(u) { return [u.id, r1(u.x), r1(u.y), r1(u.hp), u.dead ? 7 : max(0, HCO_ST.indexOf(u.st)), u.stT | 0, r2(u.ang), (u.guard ? 1 : 0) | (u.brace ? 2 : 0) | (u.flee > 0 ? 4 : 0) | (u.calm ? 8 : 0) | (u.inv > 0 ? 16 : 0) | (u.hid ? 32 : 0) | (u.fly ? 64 : 0)]; }
function hCoHotIn(u, h) {
  u.nx = num(h[1], u.x); u.ny = num(h[2], u.y); u.ang = num(h[6], u.ang); const b = h[7] | 0;
  if (!(HU.t - (u.hitT | 0) < 24) && !u.partner) { u.hp = num(h[3], u.hp); u.hpSeen = u.hp; }   // (a blow of this game's own just landed on it: the host has not counted it yet)
  u.guard = b & 1; u.brace = b & 2 ? 1 : 0; u.flee = b & 4 ? 1 : 0; u.calm = b & 8 ? 1 : 0; if (b & 16) u.inv = max(u.inv | 0, 6); u.hid = b & 32 ? 1 : 0; u.fly = b & 64 ? 1 : 0;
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
  const c = HU.cmd, S = hearthSave(); P.hu = new Map(); P.tsh = {}; P.tshT = {}; P.ack = 0; P.fsh = [];
  for (const k in S) P.tsh[k] = hCoTownJson(k, S[k]);   // (the welcome carried the whole town: only what changes after it is told)
  if (!Object.keys(HCO.nsh).length) for (const id in HS.nodes) HCO.nsh[id] = JSON.stringify(HS.nodes[id]);
  if (P.cu) P.cu.gone = true;
  P.cu = hUnit({ team: 0, x: c ? c.x + 14 : hMid(), y: c ? c.y : HPLAN.fire + 16, r: 4, hp: 100, maxhp: 100, spd: 1.45, kit: 'club', nerve: 999, mass: 1.25, skill: 1, name: P.name, onlineName: P.name, pup: 1, partner: P.id, wid: P.id,
    coW: 1, light: 1, onFall: () => true, look: hLookMan(SK[P.skin] || SK[0], null, null, { kit: 'sword' }) });
  P.cu.hpNet = 100; P.cu.nx = P.cu.x; P.cu.ny = P.cu.y;
  hSay0(P.name + ' has come to stand with you. The store is shared; the day runs at 1x while they are here.', '#7ddc6f', { long: 1 });
}
const hostWelcome0 = hostWelcome;
hostWelcome = function (P) {
  if (WORLD.hearth && !COOP.defTouched) COOP.defaultPermission = 'partner';   // (a friend in a town is a partner unless the host chose otherwise: they build, bank and fight as you do)
  hostWelcome0(P); if (WORLD.hearth && HS && P.ok && !COOP.br) hCoPeerBegin(P);
};
const coopLost0 = coopLost;
coopLost = function (P) { const cu = P && P.cu; coopLost0(P); if (cu && !COOP.peers.has(P.id)) { cu.gone = true; P.cu = null; if (HCO.give && HCO.give.to === P.id) HCO.give = null; } };
const coopReset0 = coopReset;
coopReset = function () { for (const P of COOP.peers.values()) if (P.cu) { P.cu.gone = true; P.cu = null; } coopReset0(); HCO.in = 0; HCO.asked = null; HCO.as = null; HCO.deeds = {}; HCO.joining = 0; HCO.give = null; HCO.calls = []; HCO.tosses = []; for (const u of HCO.pups.values()) u.gone = true; HCO.pups.clear(); };

// ---------------- the host: what it tells ----------------
// a part of the town as one word, to see whether it has changed (never for the things told by their own road: how far
// along a building is, how much of a gate stands)
function hCoTownJson(k, v) {
  if (k === 'lots' && v) { const o = {}; for (const id in v) { const L = Object.assign({}, v[id]); delete L.b; delete L.acc; o[id] = L; } return JSON.stringify(o); }
  if (k === 'gate' && v) { const o = {}; for (const s in v) o[s] = { lv: v[s] && v[s].lv, up: v[s] && v[s].up }; return JSON.stringify(o); }
  if (k === 'witch' && v) return JSON.stringify([v.max, v.known, v.slot, v.runes, v.rune, v.arun, v.brews, v.mw, v.lore, v.fam, v.wild, v.wday]);
  return JSON.stringify(v === undefined ? null : v);
}
// (now: something has just been done with it, and everything that has changed is told, and read in at once)
function hCoSendTown(P, S, whole, now) {
  const K = HCOK(), d = {}; let n = 0, core = now ? 1 : 0;
  if (whole) { for (const k in S) P.tsh[k] = hCoTownJson(k, S[k]); sendTo(P, { t: 'htown', town: S }); return; }
  for (const k in S) {
    if (HCO_OWN.has(k) || HCO_LIGHT.has(k)) continue; const c = HCO_CORE.has(k); if (!c && !now && TOWN.t - (P.tshT[k] | 0) < K.noisy) continue;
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
  const out = [], F = HS.folk, sh = P.fsh;
  for (let i = 0; i < F.length; i++) { const f = F[i], q = [i, round(f.x), round(f.y), (f.out ? 1 : 0) | (f.in ? 2 : 0) | (f.face < 0 ? 4 : 0) | ((f.mv & 3) << 3), typeof f.act === 'string' ? f.act : '', typeof f.carry === 'string' ? f.carry : 0, typeof f.tool === 'string' ? f.tool : 0], s = q.join('|'); if (sh[i] !== s) { sh[i] = s; out.push(q); } }
  sh.length = F.length; if (out.length) sendTo(P, { t: 'Hf', f: out });
}
function hCoSendLight(P) {
  const S = HS, st = {}, b = {}, g = S.gate; for (const r of HRES) st[r] = r1(S.stock[r]); for (const k of S.queue) { const L = S.lots[k]; if (L && L.up) b[k] = r2(L.b); }
  const R = S.raid; let ra = 0;
  if (R) { let n = 0; for (const u of R.units) if (!u.dead && !u.gone && !u.rout) n++; for (const q of R.groups) if (q.st === 'march') n += q.comp.length; const cap = R.cap && hAlive(R.cap);
    ra = [R.k, R.ri | 0, R.side | 0, R.st, R.n0 | 0, n, round(hRaidEta1(R)), R.seen ? 1 : 0, R.routed ? 1 : 0, r2(R.hold || 0), R.two ? 1 : 0, R.sacked ? 1 : 0, String(R.road || hRaidRoad(R)).slice(0, 60), cap && R.capN ? String(R.capN).slice(0, 40) : '', cap && R.cap.lordU ? 1 : 0, R.night ? 1 : 0]; }
  sendTo(P, { t: 'Hs', ra, a: P.ack | 0, c: round(G.clock * 1e5) / 1e5, d: S.day | 0, p: S.dayP, s: st, g: S.witch ? S.witch.bag : null, fu: r2(S.fuel), lo: S.low ? 1 : 0, b, ga: g ? [g.w.hp, g.w.b, g.e.hp, g.e.b] : null, hu: HU.t, w: HU.cmd ? HU.cmd.id : 0,
    y: round(worldDays() * 1e4) / 1e4, m: [S.eat, S.come, S.hungry, S.born, S.days], n: coopName(), o: hOrders().filter(o => o.k === 'army').map(o => [o.ref, o.n, r2(o.b), round(o.secs), o.on ? 1 : 0]) }, 'Hs');   // (y: the year; m: when the town next eats, and who is on the way to it; o: the arms at the forge)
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
function hCoNodesIn(m) {
  const N = HS.nodes, sh = HCO.nsh; if (!m.n || typeof m.n !== 'object') return;
  for (const id in m.n) { if (id.length > 24 || id === '__proto__') continue; const v = m.n[id]; if (v === null) { delete N[id]; delete sh[id]; } else if (Array.isArray(v)) { N[id] = v[2] ? [v[0] | 0, num(v[1], 0), 1] : [v[0] | 0, num(v[1], 0)]; sh[id] = JSON.stringify(N[id]); } }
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
    if (t % (K.hot * slow) === 0) hCoSendUnits(P, t % (K.cold * slow) === 0);
    if (t % (K.light * slow) === 0) { hCoSendLight(P); if (P.heal > .5) { sendTo(P, { t: 'Hheal', r: r1(P.heal) }); P.heal = 0; } }
    if (t % (K.folk * slow) === 0) hCoSendFolk(P);
    if (t % K.town === 0) { if (!S) S = hearthSave(); hCoSendTown(P, S, false); hCoAbroadOut(P); }
  }
  if (t % 10 === 0) hCoNodesOut(); hCoProjOut();
  if (HCO.says.length) { sendAll({ t: 'Hsay', l: HCO.says.slice(0, 6) }); HCO.says.length = 0; }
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
const hCoKitKey = () => 'ew2.hguest.' + WORLD.id;
function hCoKitSave() {
  if (!HCO.in || !HS || !HU.cmd || !WORLD.id) return; const S = HS, u = HU.cmd;
  try { LS.set(hCoKitKey(), JSON.stringify({ v: 1, pack: S.pack, gear: S.gear, drop: S.drop ? { x: S.drop.x, y: S.drop.y, pack: S.drop.pack } : 0, told: S.told, seen: S.seen, orders: hOrdersSave(), weary: S.weary | 0, hp: r2(u.hp / u.maxhp) })); } catch (e) { }
}
const guestSave0 = guestSave;
guestSave = function () { if (WORLD.hearth) { hCoKitSave(); return; } guestSave0(); };
// the host's town is loaded and you stand in it: your own kit back in your hands, and nobody in it but who the host says
function hCoGuestBegin() {
  // (a friend's town has no save of this browser's behind it, and the old game took that for a world regrown: not said here)
  G.oldNote = false; G.regrewNote = false; if (G.banner && G.banner.text === 'THE LAND HAS CHANGED') G.banner = null; if (Array.isArray(G.bannerQ)) for (let i = G.bannerQ.length - 1; i >= 0; i--) if (G.bannerQ[i] && G.bannerQ[i].text === 'THE LAND HAS CHANGED') G.bannerQ.splice(i, 1);
  const S = HS, u = HU.cmd; let sv = null; try { sv = JSON.parse(LS.get(hCoKitKey()) || 'null'); } catch (e) { } if (!sv || typeof sv !== 'object') sv = null;
  S.pack = hPackBlank(); if (sv && sv.pack) for (const r of HRES) S.pack[r] = max(0, sv.pack[r] | 0);
  { const g = sv && sv.gear && typeof sv.gear === 'object' ? sv.gear : { salve: 2 }; S.gear = { w: clamp(g.w | 0, 0, HGEAR_W.length - 1), a: clamp(g.a | 0, 0, HGEAR_A.length - 1), sh: g.sh ? 1 : 0, salve: clamp(g.salve | 0, 0, 9), pots: clamp(g.pots | 0, 0, 9), t: clamp(g.t | 0, 0, HTOOL.length - 1), lad: clamp(g.lad | 0, 0, 9) }; }
  S.drop = null; if (sv && sv.drop && isFinite(sv.drop.x) && isFinite(sv.drop.y) && sv.drop.pack) { S.drop = { x: +sv.drop.x, y: +sv.drop.y, k: 'bundle', seed: 0, pack: hPackBlank() }; for (const r of HRES) S.drop.pack[r] = max(0, sv.drop.pack[r] | 0); }
  S.told = Object.assign({}, S.told, sv && sv.told && typeof sv.told === 'object' ? sv.told : null);   // (the hints the host has had are not said again to you)
  if (sv && sv.seen && typeof sv.seen === 'object') for (const k in sv.seen) S.seen[k] = 1;
  hOrdersLoad(S, sv && Array.isArray(sv.orders) ? sv.orders : []); S.weary = sv ? max(0, sv.weary | 0) : 0;   // (and how weary you are is your own)
  for (const q of HU.list) if (q !== u) q.gone = true; HU.list = [u]; HU.projs = []; HQ.list = []; u.id = 9000001; HU.id = max(HU.id, 1000000); HWD.gkey = ''; hCmdGear(); u.hp = max(1, round(u.maxhp * clamp(num(sv && sv.hp, 1), .1, 1)));
  Object.assign(HCO, { in: 1, due: 0, appT: 0, seq: 0, pend: [], rpcN: 0, rpcT: 0, give: null, calls: [], tosses: [], meN: 0, meKey: '', hostW: 0, saidDown: {} }); HCO.pups.clear();
  HCO.stk = {}; for (const r of HRES) HCO.stk[r] = S.stock[r]; HCO.bag = Object.assign({}, S.witch ? S.witch.bag : null); HCO.nsh = {}; for (const id in S.nodes) HCO.nsh[id] = JSON.stringify(S.nodes[id]);
  if (!HCO.blob) HCO.blob = hearthSave();
  hSay0('You stand in ' + (COOP.hostName || 'a friend') + "'s town. The store is shared; your pack, your arms and your salves are your own.", '#7ddc6f', { long: 1 });
}

// ---------------- a friend: the town as the host tells it ----------------
const hCoGroundKey = () => hBlockKey() + '|' + HS.cut.length + ':' + JSON.stringify(HS.fell) + ':' + (HS.lid | 0) + ':' + JSON.stringify(HS.life ? HS.life.pave : 0);
// what the host has told of the town since the last look is read in: the town is loaded again from it, and everything
// of your own, and everything this game alone knows (where each of the folk stands, what is on the screen), is kept
function hCoTownApply() {
  const K = HCOK(); if (!HCO.due || !HCO.blob) { HCO.dueT = TOWN.t; return; } if (HCO.rpcN > 0 && TOWN.t - HCO.rpcT < 180) return;   // (something asked of the town is not yet answered: wait for it)
  if (HCO.due < 2 && TOWN.t - HCO.appT < K.noisy) return; if (HWD.act && TOWN.t - (HCO.dueT | 0) < 240) return;   // (nor in the middle of something held, for a little while)
  HCO.due = 0; HCO.appT = TOWN.t;
  const cur = hearthSave(), d = Object.assign({}, HCO.blob), S0 = HS; for (const k of HCO_OWN) d[k] = cur[k]; for (const k of HCO_LIGHT) if (cur[k] !== undefined) d[k] = cur[k];
  if (d.lots) { const lots = {}; for (const k in d.lots) { const L = d.lots[k], c = cur.lots[k]; lots[k] = c && L && L.up && c.up ? Object.assign({}, L, { b: c.b }) : L; } d.lots = lots; }
  if (d.witch && cur.witch) d.witch = Object.assign({}, d.witch, { ess: cur.witch.ess, bag: cur.witch.bag, fog: cur.witch.fog, seen: Object.assign({}, cur.witch.seen, d.witch.seen), told: Object.assign({}, cur.witch.told, d.witch.told) });   // (the map you have walked is your own, and so is what you have met)
  const keep = {}; for (const k of HCO_TOWNK) keep[k] = TOWN[k]; const A = Object.assign({}, HARMY), key0 = hCoGroundKey(), folk = S0.folk, gate0 = S0.gate, low = S0.low;
  const ram = HTW.ram; hearthLoad(d); HTW.ram = ram; hCoRiftOn(); const S = HS; for (const o of S0.orders || []) if (o.net) hOrders().push(o);
  Object.assign(TOWN, keep); Object.assign(HARMY, A); S.low = low; if (S0.raid && S0.raid.net) S.raid = S0.raid; for (const a of S.army) a.u = null;
  for (let i = 0; i < S.folk.length; i++) { const f = S.folk[i], o = folk[i]; if (o && o.n === f.n) for (const k of ['x', 'px', 'y', 'py', 'nx', 'ny', 'face', 'ph', 'mv', 'mvN', 'out', 'in', 'act', 'carry', 'tool']) if (o[k] !== undefined) f[k] = o[k]; }
  if (gate0 && S.gate) for (const s of ['w', 'e']) if (gate0[s] && S.gate[s] && gate0[s].lv === S.gate[s].lv) { S.gate[s].hp = gate0[s].hp; if (gate0[s].b !== undefined) S.gate[s].b = gate0[s].b; }
  HWD.gkey = ''; if (HWD.act && HWD.act.hand && S.lots[HWD.act.hand]) HWD.act.n = S.lots[HWD.act.hand]; hNearScan();   // (what E was held at is still held, where it is still there)
  if (hCoGroundKey() !== key0) { hFreeBegin(); hBlocksBuild(); hDoorPaths(); TOWN.bkey = hBlockKey(); hVilReset(); }
}
function hCoLightIn(m) {
  const S = HS; G.clock = clamp(num(m.c, G.clock), 0, 1) % 1; if (m.d >= 1) S.day = m.d | 0; if (isFinite(m.p)) S.dayP = clamp(+m.p, 0, 1); S.fuel = clamp(num(m.fu, S.fuel), 0, 1); S.low = m.lo ? 1 : 0;
  hCoLedgerOut(); HCO.pend = HCO.pend.filter(q => q.q > (m.a | 0));
  for (const r of HRES) { let v = num(m.s && m.s[r], 0); for (const q of HCO.pend) v += q.d[r] || 0; S.stock[r] = max(0, v); HCO.stk[r] = S.stock[r]; }
  if (S.witch && m.g && typeof m.g === 'object') { const B = S.witch.bag, ks = new Set(Object.keys(B).concat(Object.keys(m.g))); for (const q of HCO.pend) for (const k in q.g) ks.add(k); for (const k of ks) { if (!hCoOwn(HREAG, k)) continue; let v = m.g[k] | 0; for (const q of HCO.pend) v += q.g[k] | 0; B[k] = clamp(v, 0, 999); HCO.bag[k] = B[k]; } }
  if (m.b && typeof m.b === 'object') for (const k in m.b) { const L = S.lots[k]; if (L && L.up) L.b = clamp(num(m.b[k], L.b), 0, 1); }
  if (Array.isArray(m.ga) && S.gate) { const g = S.gate; if (typeof m.ga[0] === 'number') g.w.hp = m.ga[0]; if (typeof m.ga[1] === 'number') g.w.b = m.ga[1]; if (typeof m.ga[2] === 'number') g.e.hp = m.ga[2]; if (typeof m.ga[3] === 'number') g.e.b = m.ga[3]; }
  HCO.hostW = m.w | 0; if (abs(HU.t - (m.hu | 0)) > 30) HU.t = m.hu | 0;
  // the year they are in (its seasons, and what waits so many days), when the town eats next, what the host is called now,
  // and the arms at their forge: shown here among your own orders, and worked there (net: 52-works.js)
  if (typeof m.y === 'number' && m.y >= 0) G.days = m.y; if (Array.isArray(m.m)) ['eat', 'come', 'hungry', 'born', 'days'].forEach((k, i) => { if (typeof m.m[i] === 'number') S[k] = m.m[i]; }); { const n = cleanName(m.n); if (n) COOP.hostName = n; }
  if (Array.isArray(m.o)) S.orders = hOrders().filter(o => !o.net).concat(m.o.slice(0, 4).filter(q => Array.isArray(q) && (q[0] === 'w' || q[0] === 'a')).map(q => ({ k: 'army', ref: q[0], n: String(q[1] || '').slice(0, 40), b: clamp(num(q[2], 0), 0, 1), secs: max(1, num(q[3], 10)), c: [], rg: null, m: 1, army: 0, at: null, x: 0, y: 0, on: q[4] ? 1 : 0, net: 1 })));
  hCoRaidIn(m.ra);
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
  if (!Array.isArray(m.f)) return; for (const q of m.f) { const f = Array.isArray(q) ? HS.folk[q[0] | 0] : null; if (!f) continue; const b = q[3] | 0; if (f.nx === undefined) { f.x = f.px = num(q[1], f.x); f.y = f.py = num(q[2], f.y); }
    f.nx = num(q[1], f.x); f.ny = num(q[2], f.y); f.out = b & 1; f.in = b & 2 ? 1 : 0; f.face = b & 4 ? -1 : 1; f.mvN = (b >> 3) & 3; f.act = typeof q[4] === 'string' ? q[4] : ''; f.carry = typeof q[5] === 'string' ? q[5] : null; f.tool = typeof q[6] === 'string' ? q[6] : null; }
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
  if (key !== HCO.meKey || ++HCO.meN % 40 === 0) { HCO.meKey = key; m.l = hCoLookOut(u.look); m.n = coopName(); } sendTo(hCoHP(), m, 'Hme');
}
// one tick of a friend's game: no town of its own to run, only its warden, the pictures of everyone else, and the telling
function hCoGuestTick() {
  const S = HS, K = HCOK(); if (!S || !HU.cmd) return; TOWN.t++; hCoTownApply(); hCoAbroadTick(); hCoFolkEase();
  hOrdersTick(); hUnitsTick(); hWardenTick(); hWitchTick(); hFeelTick(); hSeenTick(); hCoFxTick();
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
  if (hCoGuest()) { hCoGuestTick(); return; }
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
    const u = Array.isArray(h) ? by.get(h[0] | 0) : null; if (!u || u.dead || u.gone || u.team === 0 || u.pup) continue; const lost = clamp(num(h[1], 0), 0, K.hitMost), stun = clamp(h[4] | 0, 0, 60);
    u.kx += clamp(num(h[2], 0), -6, 6); u.ky += clamp(num(h[3], 0), -6, 6); if (stun && u.st !== 'down') { u.st = 'stun'; u.stT = stun; }
    if (lost > 0) hCoAs(P, () => { const cu = P.cu; u.hp -= lost; u.flash = 5; u.hurtBy = cu; u.hurtT = HU.t; u.calm = 0; u.mor -= lost / u.maxhp * 42; if (u.sq) u.sq.hurtT = HU.t; if (u.onHurt) u.onHurt(u, cu, lost, false); if (u.hp <= 0) hFell(u, cu); });
  }
}
function hCoHurtIn(m) {
  const u = HU.cmd; if (!u || u.st === 'down' || HWD.fall) return;
  if (m.r) { u.hp -= clamp(num(m.r, 0), 0, HCOK().hitMost); u.flash = 5; u.hurtT = HU.t; G.flash = max(G.flash, .22); G.flashCol = '190,40,40'; if (u.hp <= 0) hFell(u, null); return; }
  const o = m.o && typeof m.o === 'object' ? m.o : {}, K = typeof o.k === 'string' ? hCoOwn(HKIT, o.k) ? HKIT[o.k] : HKIT.fist : o.k && typeof o.k === 'object' ? flatObj(o.k) : HKIT.fist;
  hHit(HCO.pups.get(m.a | 0) || null, u, clamp(num(m.d, 0), 0, HCOK().hitMost), { kit: K, arrow: o.arrow ? 1 : 0, ang: num(o.ang, 0), pierce: o.pierce ? 1 : 0 });
}

// ---------------- asking the town to do something ----------------
for (const n of HCO_RPC) {
  const f0 = globalThis[n]; if (typeof f0 !== 'function') continue; HCO.f0[n] = f0;
  globalThis[n] = function (...a) {
    if (!hCoGuest() || HCO.inRpc) return f0.apply(this, a);
    if (COOP.permission !== 'partner') { sfx('deny'); hSay0('Only a partner can change the town. Ask the host to make you one.', '#ff9a8a'); return n === 'hBuildAt' ? null : false; }
    if (n === 'hBuildAt' && a[3] === undefined) a[3] = (Math.random() * 97) | 0;   // (the same seed in both games: the same building)
    if (n === 'hRaiseFire' && !HS.fire) hBank(true);   // (the first wood, from your own pack: into the store before the host is asked)
    if (n === 'hCraftStudy' && a[1] === undefined) a[1] = HS.craft.study !== a[0];   // (which way it is meant, or two games that differ would turn it two ways)
    hCoLedgerOut(); let r = true;
    if (n === 'hOrderArmy') { if (!hOrderOf(a[0]) && hArmsWhy(a[0])) { sfx('deny'); return false; } }   // (arms for every soldier are made at the one forge: nothing of it is begun here)
    else { HCO.inRpc = 1; try { r = f0.apply(this, a); } finally { HCO.inRpc = 0; } }
    if (r === false || r === null || r === 0) return r;
    const x = hCoLedgerDiff(), q = ++HCO.seq; HCO.pend.push({ q, d: x ? x.d : {}, g: x ? x.g : {}, rpc: 1 }); HCO.rpcN++; HCO.rpcT = TOWN.t;   // (what it cost is not told as yours: the host pays it when it does the same)
    sendTo(hCoHP(), { t: 'Hrpc', q, f: n, a: a.slice(0, 4).map(v => typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean' ? v : null) });
    return r;
  };
}
for (const n of HCO_HOSTS) {
  const f0 = globalThis[n]; if (typeof f0 !== 'function') continue;
  globalThis[n] = function (...a) { if (!hCoGuest()) return f0.apply(this, a); sfx('deny'); hSay0("That is the host's to decide: it is their town's council, visitors and squads.", '#ff9a8a'); return false; };
}
// what each of them may be asked with (null: nothing the game knows, and it is not done)
function hCoArgs(P, f, a) {
  const S = HS, N = v => typeof v === 'number' && isFinite(v), lot = k => hCoOwn(S.lots, k), side = v => v === 1 || v === -1;
  switch (f) {
    case 'hBuildAt': return hCoOwn(HB, a[0]) && N(a[1]) && N(a[2]) ? [a[0], a[1], a[2], N(a[3]) ? a[3] | 0 : undefined] : null;
    case 'hBuild': return typeof a[0] === 'string' && a[0].length < 12 && hCoOwn(HB, a[1]) ? [a[0], a[1]] : null;
    case 'hUpgrade': case 'hRaze': return lot(a[0]) ? [a[0]] : null;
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
  }
  return [];
}
function hCoRpcIn(P, m) {
  const q = m.q | 0, f = hCoOwn(HCO.f0, m.f) ? HCO.f0[m.f] : null, a = f && P.permission === 'partner' && Array.isArray(m.a) && m.a.length <= 4 ? hCoArgs(P, m.f, m.a) : null; P.ack = max(P.ack | 0, q);
  // (arms on order, pressed again, are stopped: done, though the game's own word for it is no)
  const run = m.f === 'hOrderArmy' ? () => { const had = !!hOrderOf(a[0]); f(a[0]); return !!hOrderOf(a[0]) !== had; } : () => f.apply(null, a), o = a ? hCoFor(P, null, run, 'rpc') : null;
  if (!o || o.r === false || o.r === null || o.r === 0) { hCoSendTown(P, hearthSave(), true); hCoSendLight(P); sendTo(P, { t: 'Hack', q, no: 1, w: o ? o.w.slice(0, 2) : [] }); return; }   // (it could not be done here: the friend's game is put right from the whole town)
  for (const l of o.w) { hSay0(l[0], l[1] || undefined); for (const Q of hCoPeers()) if (Q !== P) sendTo(Q, { t: 'Hsay', l: [[l[0], l[1], 0]] }); }
  hCoTellAll(); sendTo(P, { t: 'Hack', q, no: 0, w: m.f === 'hOrderArmy' ? o.w.slice(0, 2) : [] });
}
function hCoStkIn(P, m) {
  P.ack = max(P.ack | 0, m.q | 0); if (P.permission === 'spectator') return; const S = HS, cap = hCap();
  if (m.d && typeof m.d === 'object') for (const r of HRES) { const v = clamp(num(m.d[r], 0), -9999, 9999); if (!v) continue; const was = S.stock[r]; S.stock[r] = clamp(was + v, 0, max(cap, was)); if (v > 0) hEver(r, S.stock[r] - was); G.dirty = true; }
  if (m.g && typeof m.g === 'object' && S.witch) for (const k in m.g) if (hCoOwn(HREAG, k)) { S.witch.bag[k] = clamp((S.witch.bag[k] | 0) + (m.g[k] | 0), 0, 999); G.dirty = true; }
}

// ---------------- handing over, calling, raising ----------------
const hCoName = id => id === 'h' ? (netHost() ? coopName() : COOP.hostName || 'the host') : (COOP.peers.get(id) || {}).name || 'a friend';
function hCoUnitOf(id) { if (netHost()) { const P = COOP.peers.get(id); return P && P.cu; } for (const w of hCoWardens()) if (w.id === id) return w.u; return null; }
const hCoWhat = (k, n) => k === 'salve' ? n + (n === 1 ? ' salve' : ' salves') : k === 'pots' ? n + (n === 1 ? ' fire pot' : ' fire pots') : hResN(n, k);
const hCoHas = k => k === 'salve' ? HS.gear.salve | 0 : k === 'pots' ? HS.gear.pots | 0 : HS.pack[k] | 0;
function hCoTake(k, n) { if (k === 'salve') HS.gear.salve -= n; else if (k === 'pots') HS.gear.pots -= n; else HS.pack[k] -= n; G.dirty = true; }
// into your hands: as much as there is room for. Returns how much
function hCoPut(k, n) { const g = HS.gear; if (k === 'salve') { const f = min(n, 9 - (g.salve | 0)); g.salve = (g.salve | 0) + f; return f; } if (k === 'pots') { const f = min(n, 9 - (g.pots | 0)); g.pots = (g.pots | 0) + f; return f; } return hPackAdd(k, n); }
function hCoGive(to, k, n) {
  n = min(n | 0, hCoHas(k)); if (n <= 0 || !(k === 'salve' || k === 'pots' || HRES.includes(k))) { sfx('deny'); return; }
  hCoTake(k, n); const m = { t: 'Hgive', to, from: netHost() ? 'h' : COOP.me, fn: coopName(), k, n };
  if (netHost()) { const P = COOP.peers.get(to); if (!P) { hCoPut(k, n); return; } sendTo(P, m); } else sendTo(hCoHP(), m);
  const b = hCoUnitOf(to); if (b && HU.cmd) HCO.tosses.push({ a: HU.cmd, b, t: 0, col: HRES_COL[k] || '#9bcc68' });
  sfx('pickup', 0); hSay0('You hand ' + hCoName(to) + ' ' + hCoWhat(k, n) + '.', '#7ddc6f');
}
function hCoGiveIn(m) {
  const k = String(m.k), n = clamp(m.n | 0, 0, 999), u = HU.cmd; if (!u || !n || !(k === 'salve' || k === 'pots' || HRES.includes(k))) return; const fit = hCoPut(k, n), back = n - fit, from = String(m.from || 'h'), fn = cleanName(m.fn) || hCoName(from);
  const a = hCoUnitOf(from); if (a) HCO.tosses.push({ a, b: u, t: 0, col: HRES_COL[k] || '#9bcc68' });
  if (fit) { sfx('pickup', 0); hFx('ring', u.x, u.y - 4, { life: 20, r: 14, col: HRES_COL[k] || '#7ddc6f' }); hPopAt(u.x, u.y - 30, '+' + hCoWhat(k, fit), HRES_COL[k] || '#7ddc6f'); hSay0(fn + ' hands you ' + hCoWhat(k, fit) + '.', '#7ddc6f'); }
  if (back) hSay0('You have no room for ' + hCoWhat(k, back) + ' of it: it goes back to ' + fn + '.', '#ffd35a');
  const r = { t: 'Hgot', to: from, from: netHost() ? 'h' : COOP.me, k, n: fit, back }; if (netHost()) { const P = COOP.peers.get(from); if (P) sendTo(P, r); } else sendTo(hCoHP(), r);
}
function hCoGotIn(m) {
  const k = String(m.k), back = clamp(m.back | 0, 0, 999); if (!back || !(k === 'salve' || k === 'pots' || HRES.includes(k))) return; const fit = hCoPut(k, back);
  if (fit < back && HRES.includes(k)) HS.stock[k] += back - fit;   // (and what your own pack has no room for now: to the store)
  hSay0(hCoName(String(m.from || 'h')) + ' had no room for ' + hCoWhat(k, back) + ': you have it back.', '#ffd35a');
}
// which way, in a word, from where you stand
function hCoWhere(x, y) { const u = HU.cmd; if (!u) return ''; const d = hypot(x - u.x, y - u.y); if (d < 70) return 'right beside you'; const W = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'][((round(atan2(y - u.y, x - u.x) / (PI / 4)) % 8) + 8) % 8]; return (d < 300 ? 'close by, to the ' : d < 900 ? 'a short walk ' : 'a long walk ') + W; }
const hCoWhereShort = (x, y) => { const u = HU.cmd; if (!u) return ''; const d = hypot(x - u.x, y - u.y); if (d < 70) return 'beside you'; const W = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'][((round(atan2(y - u.y, x - u.x) / (PI / 4)) % 8) + 8) % 8]; return (d < 300 ? 'near, ' : d < 900 ? 'off ' : 'far ') + W; };
function hCoCall() {
  const u = HU.cmd, K = HCOK(); if (!u || !hCoOn()) return; if (TOWN.t - HCO.callT < K.callGap) { sfx('deny'); return; } HCO.callT = TOWN.t;
  const m = { t: 'Hping', x: round(u.x), y: round(u.y), n: coopName() }; if (netHost()) sendAll(m); else sendTo(hCoHP(), m);
  HCO.calls.push({ x: m.x, y: m.y, n: '', t: 0 }); sfx('quest', 0); hSay0('You call the others to you.', HUI.gold);
}
function hCoPingIn(m) { const x = num(m.x, 0), y = num(m.y, 0), n = cleanName(m.n) || 'A friend'; if (HCO.calls.length > 6) HCO.calls.shift(); HCO.calls.push({ x, y, n, t: 0 }); sfx('quest', 0); hSay0(n + ' calls you: ' + hCoWhere(x, y) + '.', HUI.gold, { long: 1 }); }
function hCoDownSaid(u) { const n = u.onlineName || 'A friend'; if (HCO.saidDown[u.id] > TOWN.t - 120) return; HCO.saidDown[u.id] = TOWN.t; sfx('die', 60); hSay0(n + ' is down, ' + hCoWhere(u.x, u.y) + ': hold ' + hKeyE() + ' by them to raise them.', '#ff6b6b', { long: 1 }); }
// on your feet again, by a friend's hands: where you fell, with what you carried
function hCoRise(by) {
  const u = HU.cmd, K = HCOK(); if (!u || u.st !== 'down') return; u.st = 'idle'; u.hp = max(1, round(u.maxhp * K.reviveHp)); u.stam = 100; u.kx = u.ky = 0; u.guard = 0;
  HWD.fall = -80; HWD.wait = 0; HWD.far = null; HWD.wantHome = 0; HWD.act = null; if (TOWN.ask && TOWN.ask.fall) TOWN.ask = null; hGrace(BALANCE_CONFIG.fall.grace);
  hFx('ring', u.x, u.y - 4, { life: 20, r: 14, col: '#7ddc6f' }); sfx('heal', 0); hSay0((cleanName(by) || 'A friend') + ' pulls you to your feet.', '#7ddc6f');
}
function hCoRevive(w) {
  if (!w || !w.u || w.u.st !== 'down') return false; sfx('heal', 0); hSay0('You pull ' + w.n + ' to their feet.', '#7ddc6f');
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
const hFallTick0 = hFallTick;
hFallTick = function () { if (hCoOn() && !HWD.wait && TOWN.t % HCOK().downK && hCoFriendNear(HCOK().near)) return; hFallTick0(); };
const hFallDone0 = hFallDone;
hFallDone = function () { if (hCoGuest()) { hCmdWake(HWD.wantHome ? { home: 1 } : {}); return; } hFallDone0(); };
const hCmdFall0 = hCmdFall;
hCmdFall = function (u, by) { const r = hCmdFall0(u, by); if (hCoOn() && hCoWardens().length) hSay0('A friend who reaches you can raise you where you lie.', '#ffd9c0'); return r; };

// ---------------- the game, changed to suit ----------------
const hearthSpeed0 = hearthSpeed;
hearthSpeed = function () { return hCoOn() ? 1 : hearthSpeed0(); };   // (one day for everyone: nothing stops it and nothing hurries it)
const hSpeedHeld0 = hSpeedHeld;
hSpeedHeld = function () { if (!hCoOn()) return hSpeedHeld0(); return TOWN.speed === 1 ? null : ['1x: TOGETHER', 'the day runs at 1x, and never stops, while a friend is with you']; };
const hRestStart0 = hRestStart;
hRestStart = function () { if (!hCoOn()) return hRestStart0(); sfx('deny'); hSay0('No resting until dawn while a friend is in the town: the night is the same night for both of you.', '#ff9a8a'); return false; };
const hRaidSizeK0 = hRaidSizeK;
hRaidSizeK = function () { return hRaidSizeK0() * (hCoHost() ? 1 + HCOK().raid * hCoPeers().length : 1); };   // (more wardens on the wall: more of them at the gate)
// a friend's hands at a building going up count as a warden's do
const hBldSitesTick0 = hBldSitesTick;
hBldSitesTick = function () {
  hBldSitesTick0(); if (!hCoHost() || !HS.queue.length) return; const W = BALANCE_CONFIG.build.work, P = hCoPeers().filter(Q => Q.cu.st !== 'down'); if (!P.length) return;
  for (const key of HS.queue.slice()) {
    const L = HS.lots[key]; if (!L || !L.up || hFellWait(key)) continue; const N = hNext(L); if (!N) continue; const r = hLotRect(key); let k = 0;
    for (const Q of P) { const u = Q.cu; if (max(r[0] - u.x, 0, u.x - r[0] - r[2]) <= W.near && max(r[1] - u.y, 0, u.y - r[1] - r[3]) <= W.near) k += W.warden * HCOK().hands * hTreeBuildK(); }
    if (k > 0) { L.b = min(1, L.b + k / (hCrewFull() * hWorkSecs(N.t) * 60)); if (L.b >= 1) hBuilt(key); }
  }
};
const hWardenTick0 = hWardenTick;
hWardenTick = function () { HCO.own++; try { hWardenTick0(); } finally { HCO.own--; } };
// a card that tells of something done (a raid's end, squads home, the dead) stands in every game
const hReport0 = hReport;
hReport = function (title, col, lines, wait) {
  hReport0(title, col, lines, wait); if (!hCoHost() || !HCO.tickOn || HCO.own) return;
  const L = []; for (const l of Array.isArray(lines) ? lines.slice(0, 14) : []) if (Array.isArray(l) && typeof l[0] === 'string') L.push([l[0].slice(0, 200), typeof l[1] === 'string' ? l[1].slice(0, 9) : '']);
  sendAll({ t: 'Hrep', ti: String(title).slice(0, 80), c: typeof col === 'string' ? col.slice(0, 9) : '', l: L, w: wait | 0 });
};
// what the town says is said in every game (what your own hands did is yours alone to hear)
const hSay0 = hSay;
hSay = function (text, col, o) { hSay0(text, col, o); if (HCO.tickOn && !HCO.own && HCO.says.length < 12) HCO.says.push([String(text).slice(0, 240), col || '', o && o.long ? 1 : 0]); };
const chatLine0 = chatLine;
chatLine = function (n, s, col) { chatLine0(n, s, col); if (WORLD.hearth && HS && G.state === 'play') hSay0((n ? n + ': ' : '') + s, n ? '#fff1a8' : col || '#8ff5e6'); };
const hearthKey0 = hearthKey;
hearthKey = function (k, e) {
  if (HS && !G.dialog && hCoOn()) {
    if (k === 'Escape' && HCO.give) { HCO.give = null; sfx('ui'); pressed[k] = false; return true; }
    if (!UI.open && (k === 'Enter' || k === 'NumpadEnter')) { chatKey(); pressed[k] = false; return true; }
    if (!UI.open && k === HKEY.call) { hCoCall(); pressed[k] = false; return true; }
    if (!UI.open && k === HKEY.give) { const w = hCoWardens()[0]; HCO.give = HCO.give ? null : w ? { to: w.id } : null; sfx('ui'); pressed[k] = false; return true; }
  }
  return hearthKey0(k, e);
};

// ---------------- what is seen ----------------
function hCoFxTick() { for (let i = HCO.tosses.length - 1; i >= 0; i--) if (++HCO.tosses[i].t > 26) HCO.tosses.splice(i, 1); for (let i = HCO.calls.length - 1; i >= 0; i--) if (++HCO.calls[i].t > HCOK().callLife) HCO.calls.splice(i, 1); }
const hOverDraw0 = hOverDraw;
hOverDraw = function (c, al, x0, x1, y0, y1) {
  hOverDraw0(c, al, x0, x1, y0, y1); if (!hCoOn()) return;
  // a friend down: a mark over them, and their name
  for (const w of hCoWardens()) { const u = w.u; if (u.st !== 'down' || !u.onScreen) continue; const x = round(lerp(u.px, u.x, al)), y = round(lerp(u.py, u.y, al)); hDownMark(c, x, y - 14, 1); c.save(); c.font = '6px monospace'; c.textAlign = 'center'; c.textBaseline = 'bottom'; c.fillStyle = '#120d1f'; c.fillText(w.n, x, y - 27); c.fillStyle = '#ff9a8a'; c.fillText(w.n, x, y - 28); c.restore(); }
  // something handed over, in the air between the two
  for (const q of HCO.tosses) { const k = q.t / 26, x = round(lerp(q.a.x, q.b.x, k)), y = round(lerp(q.a.y, q.b.y, k) - 12 - sin(k * PI) * 22); c.fillStyle = '#120d1f'; c.fillRect(x - 3, y - 3, 6, 6); c.fillStyle = q.col; c.fillRect(x - 2, y - 2, 4, 4); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x - 2, y - 2, 2, 1); }
  // a call: a ring that beats where they stood, and who
  for (const q of HCO.calls) { const b = (q.t >> 3) & 3, r = 8 + b * 3, x = round(q.x), y = round(q.y) - 4, a = clamp((HCOK().callLife - q.t) / 60, 0, 1); c.globalAlpha = a; c.fillStyle = '#120d1f'; for (const [dx, dy, w, h] of [[-r - 1, -r - 1, 6, 3], [-r - 1, -r - 1, 3, 6], [r - 4, -r - 1, 6, 3], [r - 1, -r - 1, 3, 6], [-r - 1, r - 1, 6, 3], [-r - 1, r - 4, 3, 6], [r - 4, r - 1, 6, 3], [r - 1, r - 4, 3, 6]]) c.fillRect(x + dx, y + dy, w, h);
    c.fillStyle = HUI.gold; for (const [dx, dy, w, h] of [[-r, -r, 4, 1], [-r, -r, 1, 4], [r - 3, -r, 4, 1], [r, -r, 1, 4], [-r, r, 4, 1], [-r, r - 3, 1, 4], [r - 3, r, 4, 1], [r, r - 3, 1, 4]]) c.fillRect(x + dx, y + dy, w, h);
    if (q.n) { c.font = '6px monospace'; c.textAlign = 'center'; c.textBaseline = 'bottom'; c.fillStyle = '#120d1f'; c.fillText(q.n, x, y - r - 2); c.fillStyle = HUI.gold; c.fillText(q.n, x, y - r - 3); c.textAlign = 'left'; } c.globalAlpha = 1; }
};
// under the corner map: who is with you (their life, where they are, GIVE and CALL), and the card that hands things over
const hOpenMark0 = hOpenMark;
hOpenMark = function (c, uw, y, box) { const h = hOpenMark0(c, uw, y, box); HCO.hudY = y + h + (h ? HUD_GAP : 0); return h; };
const drawTownHud0 = drawTownHud;
drawTownHud = function (c) {
  HCO.hudY = 0; drawTownHud0(c); if (!hCoOn() || UI.open || TOWN.cmdv || G.dialog || !HU.cmd || !HCO.hudY) return;
  const W = hCoWardens(), uw = VS.uw, uh = VS.uh, big = uw > 330, pw = (big ? 104 : 70) + 4, px = uw - pw - HUD_M, me = HU.cmd; let y = HCO.hudY + (G.savedNote ? 14 : 0);
  const own = (x, y, w, h) => { hit(x, y, w, h, () => { }); if (TOWN.hudR) TOWN.hudR.push([x, y, w, h]); if (inR(x, y, w, h)) TOWN.overUi = true; };
  for (const w of W) {
    const u = w.u, h = 42, d = hypot(u.x - me.x, u.y - me.y), down = u.st === 'down'; hPlate(c, px, y, pw, h, 'hud', down ? '#e2483b' : undefined); own(px, y, pw, h);
    textS(c, fitText(w.n + (w.id === 'h' ? ' (host)' : ''), pw - 8), px + 4, y + 3, down ? '#ff9a8a' : HUI.gold); bar(c, px + 4, y + 13, pw - 8, 3, clamp(u.hp / (u.maxhp || 100), 0, 1), '#e2483b', '#8f2233');
    textS(c, fitText(down ? 'DOWN: go to them' : hCoWhereShort(u.x, u.y), pw - 8), px + 4, y + 19, down ? '#ff6b6b' : HUI.dim);
    const bw = (pw - 8 - HUD_GAP) >> 1; hBtn(c, px + 4, y + 28, bw, 11, 'GIVE', () => { HCO.give = HCO.give && HCO.give.to === w.id ? null : { to: w.id }; sfx('ui'); }, { on: !!(HCO.give && HCO.give.to === w.id), flat: 1 });
    hBtn(c, px + 4 + bw + HUD_GAP, y + 28, bw, 11, 'CALL', hCoCall, { off: TOWN.t - HCO.callT < HCOK().callGap, flat: 1 });
    if (inR(px, y, pw, h) && !TOWN.tip) TOWN.tip = [[w.n.toUpperCase(), HUI.gold], ['GIVE' + hKeyAfter('give') + ': hand them what you carry, salves or fire pots', HUI.paper], ['CALL' + hKeyAfter('call') + ': a mark and a horn where you stand', HUI.paper], ...(mobileDevice ? [] : [['the Enter key: say something', HUI.mute]])];
    y += h + HUD_GAP;
    // out of sight: an arrow at the edge of the screen, toward them
    const k = (TOWN.z || 2) / VS.ui, sx = (u.x - TOWN.vl) * k, sy = (u.y - 12 - TOWN.vt) * k; if (!(sx > 10 && sx < uw - 10 && sy > 10 && sy < uh - 10)) hEdgeSign(c, uw, uh, sx, sy, down ? '#ff6b6b' : '#8ff5e6', [w.n + (down ? ' is down' : '')]);
  }
  for (const q of HCO.calls) { if (!q.n) continue; const k = (TOWN.z || 2) / VS.ui, sx = (q.x - TOWN.vl) * k, sy = (q.y - TOWN.vt) * k; if (!(sx > 10 && sx < uw - 10 && sy > 10 && sy < uh - 10)) hEdgeSign(c, uw, uh, sx, sy, HUI.gold, [q.n + ' calls']); }
  const Gv = HCO.give; if (!Gv) return; if (!W.some(w => w.id === Gv.to)) { HCO.give = null; return; }
  // the card: a row for each thing in your hands, and how many of it to hand over
  const K = HCOK(), rows = HRES.filter(r => (HS.pack[r] | 0) > 0).map(r => [r, HS.pack[r] | 0, HRES_COL[r]]); if (HS.gear.salve > 0) rows.push(['salve', HS.gear.salve | 0, '#9bcc68']); if (HS.gear.pots > 0) rows.push(['pots', HS.gear.pots | 0, '#ff9a3d']);
  const cw = 168, note = wrapText('The store is shared already. This hands over what you carry.', cw - 12), ch = 20 + max(1, rows.length) * 14 + note.length * 9 + 5, cx = max(HUD_M, px - cw - HUD_GAP), cy = min(HCO.hudY, uh - ch - HUD_M); hPlate(c, cx, cy, cw, ch, 'card'); own(cx, cy, cw, ch);
  textS(c, fitText('GIVE TO ' + hCoName(Gv.to).toUpperCase(), cw - 30), cx + 6, cy + 5, HUI.gold); hBtn(c, cx + cw - 18, cy + 3, 13, 11, 'X', () => { HCO.give = null; sfx('ui'); }, { flat: 1 });
  let ry = cy + 18; if (!rows.length) { textS(c, 'You carry nothing to hand over.', cx + 6, ry + 2, HUI.dim); ry += 14; }
  for (const [k, n, col] of rows) {
    c.fillStyle = col; c.fillRect(cx + 6, ry + 3, 4, 4); textS(c, fitText((k === 'salve' ? 'salves' : k === 'pots' ? 'fire pots' : k) + '  ' + n, 74), cx + 14, ry + 1, HUI.text); let bx = cx + cw - 6;
    for (const q of ['ALL'].concat(K.give.slice().reverse())) { const amt = q === 'ALL' ? n : q, lab = q === 'ALL' ? 'ALL' : String(q), bw = q === 'ALL' ? 24 : 16; bx -= bw; hBtn(c, bx, ry, bw, 11, lab, () => hCoGive(Gv.to, k, amt), { off: amt > n, flat: 1 }); bx -= 2; }
    ry += 14;
  }
  note.forEach((l, i) => textS(c, l, cx + 6, ry + 2 + i * 9, HUI.mute));
};

// ---------------- what each game hears of the other (12-playing-together/1-co-op.js onMsg asks) ----------------
function hCoMsg(P, m, H) {
  const t = m.t; if (t !== 'htown' && (typeof t !== 'string' || t[0] !== 'H')) return false; if (!HS) return true;
  if (H) {
    if (!P.cu) return true;
    switch (t) {
      case 'Hme': {
        const cu = P.cu, h = m.h; if (!Array.isArray(h)) return true; cu.maxhp = clamp(num(m.mx, 100), 1, 5000); cu.hpNet = clamp(num(h[3], 0), 0, cu.maxhp); cu.hp = cu.hpNet; if (hCoOwn(HKIT, m.k)) cu.kit = m.k; cu.fast = clamp(num(m.f, 1), .3, 3); P.hand = typeof m.a === 'string' ? m.a.slice(0, 16) : '';
        cu.nx = num(h[1], cu.x); cu.ny = num(h[2], cu.y); cu.ang = num(h[6], cu.ang); const b = h[7] | 0; cu.guard = b & 1; cu.hid = b & 32 ? 1 : 0; if (b & 16) cu.inv = max(cu.inv | 0, 6); hCoSetSt(cu, clamp(h[4] | 0, 0, 6), h[5] | 0);
        if (m.l) { const L = hCoLookIn(m.l); if (L) cu.look = L; } if (m.n) { const n = cleanName(m.n); if (n) { cu.name = cu.onlineName = n; P.name = n; } } return true;
      }
      case 'Hraw': hCoRawIn(P, m); return true;
      case 'Hstk': hCoStkIn(P, m); return true;
      case 'Hrpc': hCoRpcIn(P, m); return true;
      case 'Hn': if (P.permission !== 'spectator') { hCoNodesIn(m); sendAll(m, P); } return true;
      case 'Hproj': if (P.permission !== 'spectator') hCoProjIn(m); return true;
      case 'Hpot': if (P.permission !== 'spectator') hCoAs(P, () => hSiegeFire(num(m.x, 0), num(m.y, 0))); return true;
      case 'Hdo': hCoDoIn(P, m); return true;
      case 'Hgate': hCoGateIn(P, m); return true;
      case 'Hdeed': hCoDeedIn(P, m); return true;
      case 'Hgive': m.from = P.id; m.fn = P.name; if (m.to === 'h') hCoGiveIn(m); else { const Q = COOP.peers.get(String(m.to)); if (Q && Q !== P && Q.cu) sendTo(Q, m); else sendTo(P, { t: 'Hgot', to: P.id, from: String(m.to), k: m.k, n: 0, back: m.n | 0 }); } return true;
      case 'Hgot': m.from = P.id; if (m.to === 'h') hCoGotIn(m); else { const Q = COOP.peers.get(String(m.to)); if (Q && Q.cu) sendTo(Q, m); } return true;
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
    case 'Hsay': if (Array.isArray(m.l)) for (const q of m.l.slice(0, 6)) if (Array.isArray(q)) hSay0(String(q[0] || '').slice(0, 240), String(q[1] || '').slice(0, 9) || undefined, q[2] ? { long: 1 } : undefined); return true;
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
    case 'Hack': { HCO.rpcN = max(0, HCO.rpcN - 1); const L = Array.isArray(m.w) ? m.w.slice(0, 2).filter(q => Array.isArray(q) && q[0]).map(q => [String(q[0]).slice(0, 240), /^#[0-9a-f]{3,8}$/i.test(q[1]) ? q[1] : undefined]) : []; if (m.no && !L.length) L.push(['The town could not do that just now.', '#ff9a8a']);
      for (const q of L) hSay0(q[0], q[1]); if (m.no) { sfx('deny'); if (!hQuestOn()) hWhyShow(hWhyShort(L[0][0]), null); } return true; }
  }
  return true;
}
