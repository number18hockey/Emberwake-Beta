// =====================================================================
//  THE BLOOD MOON'S NIGHT, AND ONE SCHEDULE FOR RAIDS, MOONS AND RIFTS (brief 9.4, 9.5, 9.9)
//
//  62-endgame.js raises the moon and sets it; this is the night between, and what is said before it and of it.
//  THE NIGHT     the dark comes in howls (BALANCE_CONFIG.moon.waves), each bigger than the last, spaced across the night
//                and sooner if the field stands empty (lull); after the last, stragglers until it sets. Each howl splits:
//                some for the hearth (they tear at its fire), some for the houses (their blows tear one down a level),
//                some for the store (each blow spoils goods), and a bog wraith that makes straight for the fire and puts it
//                out if it is let stand there ('A wraith is at the fire!', and an arrow to it). The last howl brings the
//                hollow warden, a champion with a boss bar. How many: by the fire, and by what the town can hold (soldiers
//                fit to fight, towers, the wall)
//  HOW IT WENT   what the dark took of the fire, the roofs it tore down, the champion fallen or not: the reward says it
//  THE WARNING   the evening before, 'Tomorrow night the moon rises red' (the feed, and the HUD); on its day the HUD says
//                when it rises; while it is up, how far through the night it is (where the raids' strip stands:
//                63-director.js hQuietHud)
//  THE SCHEDULE  a rift's opening keeps the wardens at home for half a day (BALANCE_CONFIG.raid.riftQuiet, 63-director.js
//                hRaidWhy), and the war table's 'next' line says when the next raid could come, and the moon, and the rift
//  The night's state (HMOON) is not kept in the save: a moon loaded in the middle of its night takes it up from the clock.
// =====================================================================
// S: the town it is for. k: howls sent. plan: how many in each. at: the world's day it rose. empty: ticks the field has
// stood empty. took: the fire's fuel the dark took. out: the wraith put the fire out. lost: the roofs torn down. spoilt:
// goods spoiled in the store. champ, fell: the hollow warden, and whether it fell. said: what was said tonight. wear: blows
// at each house. arrow: when the arrow to the wraith was last drawn (the tests read it). rw: a rift was open last tick
const HMOON = { S: null, k: 0, plan: [], at: 0, empty: 0, took: 0, out: 0, lost: [], spoilt: 0, champ: null, fell: 0, said: {}, wear: {}, arrow: -1, rw: undefined };
const hMoonFresh = () => ({ k: 0, plan: [], at: worldDays(), empty: 0, took: 0, out: 0, lost: [], spoilt: 0, champ: null, fell: 0, said: {}, wear: {} });
// (a new town, or one loaded: the night's count starts afresh. A moon loaded in the middle of its night takes it up from
// the clock: its warden's raid has had its chance, and the howl due now comes again. A rift open in a town saved before
// the schedule knew of rifts brings no quiet now)
function hMoonState(S) {
  const H = HMOON; if (H.S === S) return H; H.S = S; Object.assign(H, hMoonFresh()); H.rw = undefined; const E = S.endg, T = S.told, M = BALANCE_CONFIG.moon;
  if (E && E.rift && T && T.riftQK === undefined) { T.riftQK = hRiftKey(E.rift); T.riftQAt = -9; }
  if (E && E.moon) { E.moonRaid = 1; H.plan = hMoonPlan(S); const p = min(1, hMoonPart()); H.at = worldDays() - p * hMoonSpan(); let n = 0; while (n < M.waves && p >= M.at[n]) n++; H.k = max(0, n - 1); }
  return H;
}

// ---------------- its hours ----------------
// (the moon's night: from moon.from to moon.until on the clock, as a share of a day; and how far through it the clock stands,
// 1 and more once it is over)
const hMoonSpan = () => { const M = BALANCE_CONFIG.moon; return (((M.until - M.from) % 1) + 1) % 1 || 1; };
const hMoonPart = () => { const ck = ((G.clock % 1) + 1) % 1; return ((((ck - BALANCE_CONFIG.moon.from) % 1) + 1) % 1) / hMoonSpan(); };
// (the HUD's word for an hour of the clock: 8-panels.js hHourWord, the one table of them)
const hMoonHourAt = c => { const k = G.clock; G.clock = c; const w = hHourWord(); G.clock = k; return w; };
// (9.4) when it ends, and when it comes, in the HUD's own words: 'until dawn' only while moon.until is dawn
const hMoonEndWord = () => hMoonHourAt(BALANCE_CONFIG.moon.until) === 'DAWN' ? 'until dawn' : 'until the moon sets';
const hMoonAtWord = () => { const w = hMoonHourAt(BALANCE_CONFIG.moon.from); return w === 'DUSK' ? 'at dusk' : w === 'NIGHT' ? 'at nightfall' : 'at ' + w.toLowerCase(); };
// (an hour of the clock as how far past the day's turning it stands, the calendar's way: 1-hearth.js hDayPhase)
const hMoonPh = h => (((h - BALANCE_CONFIG.calendar.dawn) % 1) + 1) % 1;

// ---------------- the night ----------------
// how many come, and in which howl: by the fire, and by what the town can hold (9.5: a town that can hold more draws more)
function hMoonPlan(S) {
  const M = BALANCE_CONFIG.moon, H = M.horde, D = M.def; let tw = 0; for (const k in S.lots) if (S.lots[k].k === 'tower' && S.lots[k].lv >= 1) tw++;
  const n = clamp(round(H[0] + H[1] * S.fire + D.soldier * hFitN() + D.tower * tw + D.wall * hWallLv()), M.waves * 2, max(M.waves * 2, H[2]));
  return Array.from({ length: M.waves }, (_, i) => max(2, round(n * (M.share[i] || 1 / M.waves))));
}
// (62-endgame.js hMoonRise) the count for a new night
function hMoonBegin(S) { const H = hMoonState(S); Object.assign(H, hMoonFresh()); H.plan = hMoonPlan(S); return H; }
// the houses still standing, and the one nearest a place along the street
const hMoonHomes = () => Object.keys(HS.lots).filter(k => { const L = HS.lots[k]; return L.k === 'house' && L.lv >= 1 && !L.up; });
function hMoonLot(x) { let b = null, bd = 1e9; for (const k of hMoonHomes()) { const d = abs(hLotAt(k)[0] - x); if (d < bd) { bd = d; b = k; } } return b; }
// one of the dark, down a road (sd: -1 the west, 1 the east), sent for the hearth, a house, the store or the fire. Under a
// blood moon none of them runs (a beaten wolf would lead the soldiers off down the road after it for the rest of the night)
function hMoonSpawn(S, kind, role, sd) {
  const x = hMid() + sd * (hTownHalf() + 260 + Math.random() * 220), y = 184 + frand(-90, 90), u = hCre(kind, x, y, { team: 2, brain: hMoonBrain, moon: 1, mrole: role, nerve: 999 });
  if (role === 'house') u.mlot = hMoonLot(x); HEND.horde.push(u); return u;
}
// the hollow warden: a corrupted knight, taller and far harder to bring down (moon.champ), with a boss bar (34-grimoire.js hBossBar)
function hMoonChamp(S, sd) {
  const C = BALANCE_CONFIG.moon.champ, u = hMoonSpawn(S, 'knight', 'champ', sd);
  u.name = 'the hollow warden'; u.boss = 1; u.maxhp = u.hp = round(u.hp * C.hp); u.dm *= C.dm; u.mass = max(u.mass, 1.7);
  u.look = hLookMan(SK[HBSK.knight] || SK[0], hItem('iron_sword'), IT.shield, { kit: 'sword', k: C.k }); return u;
}
// (62-endgame.js hMoonBrain) the hollow warden comes for the warden, past the soldiers in its way (they are left to the
// rest of the howl); with the warden down, in the keep or far off, it makes for the hearth as the rest do. False then
function hMoonChampGo(u) {
  const c = HU.cmd; if (!hAlive(c) || HWD.in || hypot(c.x - u.x, c.y - u.y) > BALANCE_CONFIG.moon.champ.seek) return false;
  hFight(u, c); return true;
}
const HMOON_ORD = ['FIRST', 'SECOND', 'THIRD', 'FOURTH', 'FIFTH', 'SIXTH', 'SEVENTH'];
// the next howl: down both roads, a share each for the houses and the store and the rest for the hearth, a bog wraith for
// the fire, and with the last the hollow warden. From the second on its banner names it (the first is the rising's own:
// 62-endgame.js). Returns how many came
function hMoonHowl(S) {
  const H = HMOON, M = BALANCE_CONFIG.moon, i = H.k++, n = H.plan[i] || 2, last = H.k >= M.waves, pool = S.fire >= M.knight ? M.kinds.concat('knight') : M.kinds;
  const rest = n - 1, nh = hMoonHomes().length ? round(rest * M.split[1]) : 0, ns = hKindOn('store') ? round(rest * M.split[2]) : 0, sd = Math.random() < .5 ? -1 : 1;
  hMoonSpawn(S, 'wraith', 'douser', sd);
  for (let j = 0; j < rest; j++) hMoonSpawn(S, pool[(i + j) % pool.length], j < nh ? 'house' : j < nh + ns ? 'store' : 'hearth', j & 1 ? sd : -sd);   // (an even mix of the kinds, howl by howl)
  if (last) H.champ = hMoonChamp(S, -sd); H.empty = 0;
  if (i > 0) { G.banner = { keep: 1, text: last && M.waves > 2 ? 'THE LAST HOWL' : 'THE ' + (HMOON_ORD[i] || i + 1 + 'TH') + ' HOWL', sub: n + ' more come down the roads' + (last ? ', and the hollow warden at their head' : '') + '. a wraith among them makes for the fire', t: 0 }; sfx('drum', 0); G.shake = max(G.shake, 3); }
  G.dirty = true; return n + (last ? 1 : 0);
}
// each tick of the town (62-endgame.js hMoonTick, which counts what it does to the store as the moon's: 87-morning.js).
// Before it: the evening's warning, and the rising on its day. While it is up: the dead cleared away, the champion's fall
// said, the next howl (on its hour, or sooner on an empty field) or stragglers after the last, the wraith at the fire; and
// at moon.until it sets, never on a day's turning, and at once if a jump of the clock (THE ROAD) carried past it
function hMoonGo(S) {
  const E = S.endg, M = BALANCE_CONFIG.moon, H = hMoonState(S); hRiftSeen(S);
  if (!E.moon) { hMoonEve(S); const d = hTownDay(); if (S.fire >= 1 && E.moonDay !== d && hMoonDue(d) && hMoonPart() < M.at[M.waves - 1]) hMoonRise(S, d); return; }
  for (let i = HEND.horde.length - 1; i >= 0; i--) if (!hAlive(HEND.horde[i])) HEND.horde.splice(i, 1);
  if (H.champ && !H.fell && H.champ.dead) { H.fell = 1; hSay('The hollow warden falls!', '#ffd35a', { imp: 1 }); sfx('quest', 0); }
  if (hMoonPart() >= 1 || worldDays() - H.at >= hMoonSpan() + .01) { hMoonSet(S); return; }
  H.empty = HEND.horde.length ? 0 : H.empty + 1;
  if (H.k < M.waves && (hMoonPart() >= M.at[H.k] || H.empty >= M.lull)) hMoonHowl(S);
  else if (H.k >= M.waves && H.empty >= M.lull) { for (let i = 0; i < M.straggle; i++) hMoonSpawn(S, Math.random() < .5 ? 'dire' : 'cultist', 'hearth', i & 1 ? 1 : -1); H.empty = 0; }
  hMoonDousers(S);
}
// (9.4) the evening before, once: said in the feed (the HUD says it too, hMoonHudLine)
function hMoonEve(S) {
  const d = hTownDay(); if (S.fire < 1 || !hMoonDue(d + 1) || hDayPhase() < hMoonPh(BALANCE_CONFIG.moon.warn[0]) || S.told.moonEve === d + 1) return;
  S.told.moonEve = d + 1; hSay('Tomorrow night the moon rises red.', '#ff6b6b', { imp: 1, long: 1 });
}
// (62-endgame.js hMoonBrain) each at the hearth tears at its fire, every 30 ticks
function hMoonDouse(u) {
  const S = HS; if ((HU.t + u.id) % 30 || !S.fire || S.doused > 0 || S.fuel <= 0) return;
  const k = min(S.fuel, BALANCE_CONFIG.moon.douse); S.fuel -= k; HMOON.took += k; hFx('spark', hMid() + frand(-6, 6), HPLAN.fire - 6, { life: 14 });
}
// the bog wraith sent for the fire: straight there, past whatever of yours is in its way, and there it stands and smothers it
function hMoonDouserGo(u) {
  const S = HS, hx = hMid(), hy = HPLAN.fire + 10; if (!S.fire || S.doused > 0 || S.low) { u.mrole = 'hearth'; u.atFire = 0; return; }
  if (hypot(u.x - hx, u.y - hy) > 18) { hWalkTo(u, hx, hy, 1); u.atFire = 0; return; }
  if (!u.atFire) { u.atFire = 1; if (!HMOON.said['fire' + u.id]) { HMOON.said['fire' + u.id] = 1; hSay('A wraith is at the fire!', '#ff6b6b', { imp: 1 }); sfx('hexed', 0); } }
  hMoonDouse(u);
}
// (each tick) the wraith let stand at the fire, idle, douser.out ticks: it puts the fire out, as a sacked town's is put out
// (hold E at it with wood to light it again: 69-first-hour.js hRelight), and stays to fight. Once it has stood there a
// while unstopped (douser.cry), every squad posted in the town hears the cry and turns for it (a warden alone has nobody)
function hMoonDousers(S) {
  const M = BALANCE_CONFIG.moon;
  for (const u of HEND.horde) {
    if (u.mrole !== 'douser' || !u.atFire || !hAlive(u)) continue; if ((u.dz | 0) >= M.douser.out * M.douser.cry && (HU.t + u.id) % 30 === 0) hMoonCry(u, 'The fire! Stop the wraith!');
    if (u.st !== 'idle') continue; u.dz = (u.dz | 0) + 1; if (u.dz >= M.douser.out) hMoonOut(S, u);
  }
}
// (the squads' own way of marking one to bring down: 16-squads.js, a raid's captain) each squad posted, with anyone in it
// fit to stand, leaves what it is at for the one crying out against, until it falls (6-army.js hSquadKeep keeps a marked
// one): the wraith at the fire before one at a house, and one at a house before the rest
const hMoonPri = u => u.mrole === 'douser' ? 2 : u.mrole === 'house' ? 1 : 0;
function hMoonCry(u, cry) {
  for (let i = 0; i < HARMY.q.length; i++) {
    const q = HARMY.q[i], Q = HS.sq[i]; if (!q || !q.n || !Q || Q.o !== 'post' || q.tgt === u || hAlive(q.tgt) && q.tgt.moon && hMoonPri(q.tgt) >= hMoonPri(u)) continue;
    q.ord = 'charge'; q.sally = 1; q.goal = null; q.tgt = u; hBark(q.units.find(hAlive), cry, '#ff9a8a');
  }
}
function hMoonOut(S, u) {
  const M = BALANCE_CONFIG.moon, H = HMOON; H.took += S.fuel; H.out = 1; S.fuel = 0; S.low = 1; S.doused = M.douser.dark; u.mrole = 'hearth'; u.atFire = 0;
  hSay('The wraith has put out the fire! Hold ' + hKeyE() + ' at it with ' + BALANCE_CONFIG.raid.sack.relight + ' wood to light it again.', '#ff6b6b', { imp: 1, long: 1 });
  hFx('puff', hMid(), HPLAN.fire - 8, { life: 30, r: 14 }); sfx('hexed', 0); G.shake = max(G.shake, 3); G.dirty = true;
}
// (62-endgame.js hMoonBrain) one sent for a house: to its door, and there blows at it until it comes down a level; then
// the next house. Once a house has taken its share of blows (moon.rally), the squads posted in the town turn for the one
// at it. False once there is no house left to go for (it goes for the hearth)
function hMoonHouse(u) {
  const S = HS, M = BALANCE_CONFIG.moon; let key = u.mlot, L = key && S.lots[key];
  if (!L || L.k !== 'house' || L.lv < 1) { key = u.mlot = hMoonLot(u.x); L = key && S.lots[key]; if (!L) { u.mrole = 'hearth'; return false; } }
  const [gx, gy] = hBurnSpot(key); if (hypot(u.x - gx, u.y - gy) > 12) { hWalkTo(u, gx + ((u.id % 3) - 1) * 6, gy, 1); return true; }
  if (u.cd > 0 || (u.hitT | 0) > HU.t) return true; u.hitT = HU.t + M.hit;
  hAttack(u, -PI / 2, null); hFx('spark', gx + frand(-8, 8), gy - 16 - frand(0, 10), { life: 12 });
  if (!HMOON.said.house) { HMOON.said.house = 1; hSay('The dark is at the houses!', '#ff9a8a'); }
  const W = HMOON.wear; W[key] = (W[key] | 0) + 1; if (W[key] >= M.wear * M.rally) hMoonCry(u, 'To the houses!'); if (W[key] >= M.wear) { W[key] = 0; hMoonTear(S, key); }
  return true;
}
// a house torn down a level by the dark (at the first level, to its ruin), as a fire left burning takes one (7-raids.js hFireTick)
function hMoonTear(S, key) {
  const L = S.lots[key]; if (!L) return; const nm = hDef(L).n.toLowerCase(); L.lv--; L.wu = null; L.fire = 0; HMOON.lost.push(nm);
  if (L.lv < 1) { delete S.lots[key]; S.queue = S.queue.filter(k => k !== key); S.ruins[key] = 1 + (L.seed % 90); for (const f of S.folk) if (f.job === key) hFolkFree(f); if (TOWN.sel === key) TOWN.sel = null; hSay('The dark has torn the ' + nm + ' down.', '#ff6b6b', { imp: 1 }); }
  else hSay('The dark has torn the ' + nm + ' apart: what stands is a ' + hDef(L).n.toLowerCase() + '.', '#ff6b6b', { imp: 1 });
  hAssign(); hNews('Under the blood moon the dark tore down a ' + nm + ' at Hearthhold.', '#ff9a8a'); sfx('boom', 0); G.shake = max(G.shake, 3); G.dirty = true;
}
// (62-endgame.js hMoonBrain) one sent for the store: to its door, and every blow there spoils one of food or wood, whichever
// there is more of (counted as the moon's for the morning's card: 87-morning.js), moon.spoil of them, and then it turns for
// the hearth. False once it turns (or there is no store)
function hMoonStore(u) {
  const S = HS, M = BALANCE_CONFIG.moon; if (!hKindOn('store') || (u.spoilt | 0) >= M.spoil) { u.mrole = 'hearth'; return false; }
  const d = hStoreDoor(u.x), gx = d[0], gy = d[1] + 6; if (hypot(u.x - gx, u.y - gy) > 12) { hWalkTo(u, gx + ((u.id % 3) - 1) * 6, gy, 1); return true; }
  if (u.cd > 0 || (u.hitT | 0) > HU.t) return true; u.hitT = HU.t + M.hit; hAttack(u, -PI / 2, null);
  const r = S.stock.food >= S.stock.wood ? 'food' : 'wood'; u.spoilt = (u.spoilt | 0) + 1; if (S.stock[r] >= 1) { S.stock[r] -= 1; hOvnNote(r, -1, 'the blood moon'); HMOON.spoilt++; hFx('puff', gx + frand(-6, 6), gy - 10, { life: 16 }); G.dirty = true; }
  if (!HMOON.said.store) { HMOON.said.store = 1; hSay('The dark is at the store, spoiling what is in it!', '#ff9a8a'); }
  return true;
}
// (9.5) how the night went, for the reward and its card (62-endgame.js hMoonSet): what was done well, each [words, goods,
// how many], and a line for each thing lost
const hMoonFrac = f => f <= .1 ? 'a tenth' : f <= .2 ? 'a fifth' : f <= .25 ? 'a quarter' : f <= 1 / 3 ? 'a third' : f <= .5 ? 'half' : 'all';
function hMoonHow() {
  const H = HMOON, B = BALANCE_CONFIG.moon.bonus, good = [], bad = [];
  if (H.out) bad.push('the wraith put the fire out'); else if (H.took < B.fire) good.push(['the dark never took ' + hMoonFrac(B.fire) + ' of the fire', 'relics', B.relics]);
  if (H.lost.length) bad.push('torn down: ' + H.lost.join(', ')); else good.push(['not a roof was lost', 'ember', B.ember]);
  if (H.fell) good.push(['the hollow warden fell', 'emberheart', B.heart]);
  if (H.spoilt) bad.push(H.spoilt + ' spoiled in the store');
  return { good, bad };
}
// (9.4) every rival who could ride against you is at peace: the moon comes without a warden, and its banner says so
const hMoonPeace = S => { const L = S.rivals.filter(r => !r.out); return L.length > 0 && L.every(r => r.truce > 0); };
// the warden who rides with the moon, said once their raid is on the road (or the one on the field already, which counts as
// the moon's: 62-endgame.js hMoonCalls); and with every rival at peace, that none does
function hMoonWho(S) {
  const R = S.raid, rv = R && S.rivals[R.ri]; if (rv) return ', and ' + (hLordUp(rv) ? rv.n + ' rides' : rv.n + "'s men ride") + ' with them';
  return hModeK('raids') && S.fire >= 2 && hMoonPeace(S) ? ', and no warden rides with them: your peace holds' : '';
}

// ---------------- on the HUD ----------------
// (9.4, 9.5) the blood moon where the raids' strip stands (63-director.js hQuietHud, while no raid is on): the evening
// before, on its day, and while it is up (a wraith at the fire, and how near it is to putting it out). Its height, or 0
function hMoonHud(c, y) {
  const L = hMoonHudLine(); if (!L) return 0; const [s, col, tip, bar] = L, w = textW(s) + 16, x = hTopMid(w + 8) + 4, h = bar === undefined ? 13 : 18;   // (clear of the task at hand on a narrow screen: 8-panels.js hTopMid)
  hPlate(c, x - 4, y, w + 8, h, 'hud', col); if (bar !== undefined && (G.time >> 3) & 1) { c.fillStyle = 'rgba(255,90,70,.16)'; c.fillRect(x - 4, y, w + 8, h); }
  textC(c, s, x + w / 2, y + 3, '#ffd9c0', 1, textS); if (bar !== undefined) hBar(c, x + 4, y + 12, w - 8, 3, bar, '#ff4a3a', { dark: '#5c1e1a' });
  if (inR(x, y, w, h)) TOWN.tip = tip; return h + 3;
}
// [words, colour, tip, how near the fire is to going out (only while a wraith stands at it)], or null
function hMoonHudLine() {
  const S = HS, E = S && S.endg, M = BALANCE_CONFIG.moon; if (!E || S.fire < 1) return null; const d = hTownDay(), ic = HUI_IC.moon, red = '#c0505a';
  if (E.moon) {
    const H = HMOON, D = HEND.horde.find(u => u.mrole === 'douser' && u.atFire && hAlive(u)), n = HEND.horde.filter(hAlive).length;
    if (D) return ['A WRAITH IS AT THE FIRE', '#ff6b6b', [['A WRAITH IS AT THE FIRE', '#ff6b6b', HUI_IC.skull], ['kill it before it puts the fire out', HUI.paper]], clamp((D.dz | 0) / M.douser.out, 0, 1)];
    return ['THE BLOOD MOON: HOWL ' + max(1, H.k) + ' OF ' + M.waves + ', ' + hMoonEndWord().toUpperCase(), red, [['THE BLOOD MOON', '#ff6b6b', ic], [n + ' of the dark on the field' + (H.k < M.waves ? ', and more to come' : ''), HUI.paper], ['keep the fire burning ' + hMoonEndWord(), HUI.dim]]];
  }
  if (!hMoonEvery()) return null; const ph = hDayPhase(), tip = [['A BLOOD MOON', '#ff6b6b', ic], ['the dark comes down both roads, in ' + M.waves + ' howls, ' + hMoonEndWord() + ': for the fire, the houses and the store', HUI.paper], ['keep the fire burning through it', HUI.dim]];
  if (hMoonDue(d + 1) && ph >= hMoonPh(M.warn[0])) return ['TOMORROW NIGHT THE MOON RISES RED', red, BALANCE_CONFIG.raid.pace.moonQuiet ? tip.concat([['no warden rides the night before', HUI.dim]]) : tip];
  if (hMoonDue(d) && E.moonDay !== d && ph < hMoonPh(M.from)) return [ph >= hMoonPh(M.warn[1]) ? 'THE BLOOD MOON: ' + hMoonAtWord().toUpperCase() : 'TONIGHT THE MOON RISES RED', red, tip];
  return null;
}
// (9.5) the wraith in the town, making for the fire or at it: off the screen, an arrow at the edge toward it (as a soldier
// down is marked: 80-wounds.js hDownHud), drawn in the goal's arrow's place, the thing to act on before the task
// (8-panels.js); on the screen, a mark over it drawn with the world (hMoonMark). True when the arrow is drawn
const hMoonDouser = () => { const mid = hMid(), half = hTownHalf(); let b = null, bd = 1e9; for (const u of HEND.horde) { if (u.mrole !== 'douser' || !hAlive(u)) continue; const d = abs(u.x - mid); if (d <= half + 40 && d < bd) { bd = d; b = u; } } return b; };
function hMoonArrow(c, uw, uh) {
  const S = HS; if (!S || !S.endg || !S.endg.moon || !TOWN.vw || HWD.in || UI.open) return false; const u = hMoonDouser(); if (!u) return false;
  const Z = TOWN.z || 2, k = Z / VS.ui, sx = (u.x - TOWN.vl) * k, sy = (u.y - 14 - TOWN.vt) * k; if (sx > 4 && sx < uw - 4 && sy > 4 && sy < uh - 4) return false;
  const cx = uw / 2, cy = uh / 2, ang = atan2(sy - cy, sx - cx), m = 18, ey = round(clamp(sy, m + 22, uh - m - 50)), beat = .5 + .5 * sin(G.time * .25); let ex = round(clamp(sx, m, uw - m)), e0 = 0, e1 = uw;
  // (as a fallen soldier's arrow, 80-wounds.js hDownHud: not over the panels down the sides of the screen, just past them)
  for (let j = 0; j < 4; j++) { const b = HITS_NEXT.find(h => h.w < uw / 2 && h.h < uh / 2 && (h.x < 40 || h.x + h.w > uw - 40) && ex + 13 > h.x && ex - 13 < h.x + h.w && ey + 13 > h.y && ey - 13 < h.y + h.h); if (!b) break; if (ex < cx) { e0 = b.x + b.w + 2; ex = e0 + 13; } else { e1 = b.x - 2; ex = e1 - 13; } }
  c.save(); c.translate(ex, ey); c.rotate(ang); c.fillStyle = HUI.ink; c.beginPath(); c.moveTo(13 + 2 * beat, 0); c.lineTo(3, -8); c.lineTo(3, 8); c.closePath(); c.fill();
  c.fillStyle = '#ff4a3d'; c.beginPath(); c.moveTo(11 + 2 * beat, 0); c.lineTo(4, -6); c.lineTo(4, 6); c.closePath(); c.fill(); c.restore();
  const lab = u.atFire ? 'THE WRAITH AT THE FIRE' : 'THE WRAITH', w = textW(lab) + 6, lx = clamp(round(ex - w / 2), max(2, e0), min(uw - w - 2, e1 - w)); let ly = ey + (sy > cy ? -20 : 11);
  // (on a touch screen, its words clear of the stick and the buttons: to the arrow's other side, or the arrow points alone)
  if (!touchClear(lx, ly, w, 11)) ly = ey + (sy > cy ? 11 : -20); HMOON.arrow = G.time; if (!touchClear(lx, ly, w, 11)) return true;
  c.fillStyle = 'rgba(13,10,20,.8)'; c.fillRect(lx, ly, w, 11); drawText(c, lab, lx + 3, ly + 2, (G.time >> 3) & 1 ? '#ff6b6b' : '#ffb0a6'); return true;
}
// (14-view.js, through 62-endgame.js hEndTint: in the world's own place) a red mark bobbing over the wraith in the town
function hMoonMark() {
  const u = hMoonDouser(); if (!u) return; const x = round(u.x), y = round(u.y - 36 + sin(G.time * .2) * 2);
  ctx.fillStyle = HUI.ink; ctx.beginPath(); ctx.moveTo(x - 5, y - 1); ctx.lineTo(x + 5, y - 1); ctx.lineTo(x, y + 6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ff4a3d'; ctx.beginPath(); ctx.moveTo(x - 3.5, y); ctx.lineTo(x + 3.5, y); ctx.lineTo(x, y + 4.5); ctx.closePath(); ctx.fill();
}

// ---------------- one schedule (9.9) ----------------
// a rift's opening is noted the tick it is first seen (one there now where none was the tick before, or one not known by
// its seed and depth), and kept with the town (HS.told): a town loaded with one open takes it as known
const hRiftKey = R => R.seed + '/' + R.depth;
function hRiftSeen(S) {
  const R = S && S.endg && S.endg.rift, H = HMOON; if (!S || !S.told) return; const was = H.rw; H.rw = R ? 1 : 0; if (!R) return;
  const k = hRiftKey(R); if (S.told.riftQK !== k || was === 0) { S.told.riftQK = k; S.told.riftQAt = worldDays(); }
}
// (63-director.js hRaidWhy) half a day after a rift opens, no warden's raid starts: the dark is busy elsewhere
function hRiftQuiet() { const S = HS; if (!S || !S.told) return false; hMoonState(S); hRiftSeen(S); const at = S.told.riftQAt; return at !== undefined && worldDays() - at < BALANCE_CONFIG.raid.riftQuiet; }
// ticks of the town from now, as days of the clock (it runs slower or faster through the night, by the season and the world;
// past some days of it, at the pace it kept until then: a count held off for ever is not walked through)
function hNextDays(ticks) {
  if (!(ticks > 0)) return 0; let c = ((G.clock % 1) + 1) % 1, n = ticks, t = 0, k = 0;
  while (n > 0 && k++ < 400) { const s = min(n, 600), dc = traitClock(c) * seasonClock(c) / 36000 * s; t += dc; c = (c + dc) % 1; n -= s; }
  return n > 0 ? t + n * t / (ticks - n) : t;
}
// when the next raid could start at the earliest, and whose: { t: days of the clock from now, r: the rival, moon: it rides
// with the blood moon, on: one is on now }, or null if none can come. By the rules the director keeps (63-director.js): its
// count to the next raid (or to the first), a sack's rest, each rival's rest, peace and cowing, the quiet eve before a moon,
// the moon's own night (whose raid rides with it, if a rival is free by its rising), and a rift's quiet half day
function hNextRaid(only) {
  const S = HS, E = S.endg, P = HPACE(), M = BALANCE_CONFIG.moon; if (!hModeK('raids') || S.fire < 2) return null; if (S.raid) return { on: 1, r: S.rivals[S.raid.ri] };
  const d = hTownDay(), ph = hDayPhase(), toDawn = D => max(0, D - d - ph), rise = hMoonPh(M.from), set = hMoonPh(M.until) || 1;
  // (each rival's own time, but for one who may not come yet again: 63-director.js. Then the name: whoever the director would
  // choose of those free by the raid's time)
  const bar = only ? null : hRaidBarred(), A = []; for (const r of only ? [only] : S.rivals) if (!r.out && r !== bar) A.push({ r, t: max(hNextDays(r.cd), r.truce ? toDawn(r.truce) : 0, r.cowed > d ? toDawn(r.cowed) : 0) });
  if (!A.length) return null; const best = A.reduce((a, q) => q.t < a.t ? q : a), who = t => only || hRaidFrom(A.filter(q => q.t <= t + 1e-4).map(q => q.r)) || best.r, rest = hNextDays(S.rest), qa = S.told && S.told.riftQAt, qEnd = qa !== undefined ? qa + BALANCE_CONFIG.raid.riftQuiet - worldDays() : 0;
  const lit = S.lit ? hNextDays(S.nextRaid) : hNextDays(P.first[0] / max(.1, hModeK('raids'))) + (S.army.some(a => a.tr <= 0) ? 0 : toDawn(P.firstDay));
  let t = max(best.t, rest, lit);
  for (let i = 0; i < 9; i++) {
    const at = ph + t, D = d + floor(at), p = at - floor(at);
    if (qEnd > t) { t = qEnd; continue; }
    if (E.moon && t < (1 - hMoonPart()) * hMoonSpan()) { t = (1 - hMoonPart()) * hMoonSpan(); continue; }
    if (P.moonQuiet && hMoonDue(D + 1)) { t = toDawn(D + 1); continue; }
    if (hMoonDue(D) && D !== E.moonDay && p >= rise && p < set) { t = D - d + set - ph; continue; }
    break;
  }
  // (a moon to rise before then brings its raid with it, if a rival is free by its rising)
  const md = hMoonEvery() && !E.moon && S.fire >= 2 ? hMoonNext() : 0, mt = md ? md - d + rise - ph : -1;
  if (mt >= 0 && mt < t && best.t <= mt && rest <= mt && !(qEnd > mt)) return { t: mt, r: who(mt), moon: 1 };
  return { t, r: who(t) };
}
// (63-director.js hRivalRest) when one rival could come, by the same rules as the 'next' line (its rest, and the director's
// count, a sack's rest, a rift's quiet, a moon's eve), so that the war table never says 'could come any time' of a rival
// while its line under the tabs says 'not before midday'; nor of anyone before the campfire, or in a Realm Builder's country
function hRivalWhen(r) { if (!hModeK('raids')) return 'they never ride here'; if (HS.fire < 2) return 'not before your fire is ' + hFireA(2); const N = hNextRaid(r); return !N || N.on || N.t < .01 ? 'could come any time' : N.moon ? 'with the blood moon' : hNextWhen(N.t); }
const HNEXT_H = { DAWN: 'dawn', MORNING: 'morning', MIDDAY: 'midday', AFTERNOON: 'afternoon', DUSK: 'evening', NIGHT: 'night' };
// (t days of the clock from now) the earliest a thing could be, in the day's words: 'not before tomorrow evening'
function hNextWhen(t) {
  if (t < .01) return 'could come any time'; const d = hTownDay(), D = d + floor(hDayPhase() + t), w = hMoonHourAt(G.clock + t);
  if (D === d) return 'not before ' + (w === 'NIGHT' ? 'tonight' : w === 'DUSK' ? 'this evening' : w === 'AFTERNOON' ? 'the afternoon' : w === 'DAWN' ? 'morning' : HNEXT_H[w]);
  if (D === d + 1) return 'not before ' + (w === 'DAWN' ? 'dawn' : 'tomorrow ' + HNEXT_H[w]);
  return 'not before day ' + D;
}
// the war table's 'next' line: the next raid, the next blood moon and the rift, each while it can come at all
function hNextLine() {
  const S = HS, E = S.endg, d = hTownDay(), out = [], R = hNextRaid(), Q = BALANCE_CONFIG.rift, F = E.rift;
  if (R) out.push('next raid: ' + (R.on ? 'on now' : R.moon ? 'with the blood moon' : hNextWhen(R.t)) + (R.r ? ' (' + R.r.n + ')' : ''));
  if (E.moon) out.push('blood moon: now, ' + hMoonEndWord()); else if (hMoonEvery() && S.fire >= 1) { const m = hMoonNext(); out.push('blood moon: ' + (m === d ? 'tonight' : m === d + 1 ? 'tomorrow night' : 'day ' + m)); }
  if (F) { const g = HC.regs[F.reg]; out.push('rift: ' + (F.st === 'on' ? 'awake, ' : 'open, ') + (g ? g.name : 'the far country')); }
  else if (S.fire >= Q.fire || E.riftCall) out.push('rift: ' + ((E.riftNext | 0) > d ? 'day ' + E.riftNext : 'soon'));
  return out;
}
// (18-wartable.js) drawn under the board's tabs: one line where it fits, else as many as it takes, a part whole on each
// where it can be (clear of a phone's CLOSE in the corner). Returns its height
function hNextDraw(c, x, y, uw) {
  const P = hNextLine(); if (!P.length) return 0; const cl = touchCloseLeft(y, y + 28), w = min(uw - x - 8, (isFinite(cl) ? cl : uw) - x - 6), L = [];
  for (const p of P) { const q = L.length ? L[L.length - 1] + '; ' + p : ''; if (q && textW(q) <= w) L[L.length - 1] = q; else L.push(...wrapText(p, w)); }
  L.forEach((l, i) => drawText(c, l, x, y + i * 9, '#b9bdd0')); return L.length * 9 + 1;
}
