// ============================================================
//  THE HEARTH: its soldiers.
//  A soldier is one of the townsfolk who took up arms at the barracks: the same name, the same face. Each is a unit
//  in the country like you (12-units.js) and stands in one of three squads (16-squads.js gives the squad its
//  formation and each of them their place in it). There are five arms, and each is good against something:
//    BLADE  sword and shield: the front of the line           PIKE   a long spear from the second rank: set, it stops a charge
//    BOW    stands well back and shoots the unshielded        AXE    slow and heavy: breaks shields, gates and big things
//    SCOUT  quick and quiet: runs down bows and the routed, and is not seen in a wood until close
//  What you can tell a squad (hold Q for the wheel, or TAB for the view from above, where the day slows):
//    post    home, each squad at its own place in the town      follow  with you: behind on the march, in front when a foe shows
//    hold    walk to where you point, form up facing them, and stand: nothing draws them off it
//    charge  at them                                             flank   round their side in column, then into their rear
//    back    out of it, bows first                               and a formation: line, wedge, ring or loose
//  A soldier who goes down is not dead yet: they lie where they fell for a few breaths (a.dn). Reach them and bind
//  them (E) and they stand again; hold the ground they lie on and they are carried home alive; leave it to the enemy
//  and most die.
//  HS.army  [{ id, n name, sk look, c class, xp, hp 0..1, sq squad, tr training left, k kills, w wounded (ticks abed), dn down, aw away (a mission's id) }]
//  HS.sq    [{ o order kept (post, follow, hold), x, y, dir, form }] x 4 (the fourth is the beasts' pack)
//  HS.fallen  [[name, class, day, where]]
// ============================================================
const HCLS = {
  blade: { n: 'BLADE', d: 'Sword and shield: the front of the line. They take the blow so the others need not.', wid: ['copper_shortsword', 'bronze_sword', 'iron_sword', 'steel_sword'], off: 1, kit: 'sword', lk: 'sword', hp: 96, dm: 1, sh: .62, arm: .14, spd: 1.22, c: [8, 0, 5], t: 55, pip: '#bfc3d6', w: 'sword' },
  pike: { n: 'PIKE', d: 'A long spear from the second rank: it reaches past the shields, and set against a charge it stops it dead.', wid: ['flint_spear', 'bronze_spear', 'iron_spear', 'steel_halberd'], kit: 'spear', lk: 'spear', hp: 78, dm: 1, arm: .08, spd: 1.2, c: [12, 0, 3], t: 50, pip: '#c9a06a', w: 'pike' },
  bow: { n: 'BOW', d: 'An archer. Stands well back, shoots those without shields first, and gives ground to a blade.', wid: ['wood_shortbow', 'wood_shortbow', 'bone_recurve', 'glass_longbow'], kit: 'bow', lk: 'bow', hp: 58, dm: 1, arm: .04, spd: 1.28, c: [14, 0, 1], t: 50, pip: '#8fcf7a', w: 'bow' },
  axe: { n: 'AXE', d: 'A two-handed axe: slow, and it goes through shields, gates and anything big. Needs a real barracks.', wid: ['bronze_battleaxe', 'bronze_battleaxe', 'iron_battleaxe', 'steel_greataxe'], kit: 'axe', lk: 'axe', hp: 88, dm: 1, arm: .1, spd: 1.18, c: [10, 0, 9], t: 65, need: 2, pip: '#e2946a', w: 'axe' },
  scout: { n: 'SCOUT', d: 'Light and quick. Runs down archers and the routed, sees further, and is not seen in a wood until close.', wid: ['flint_daggers', 'flint_daggers', 'iron_daggers', 'steel_daggers'], kit: 'knife', lk: 'sword', hp: 56, dm: 1.25, arm: .04, spd: 1.62, light: 1, c: [6, 0, 2], t: 40, pip: '#8fd0d8', w: 'knives' }
};
const HCLS_K = ['blade', 'pike', 'bow', 'axe', 'scout'];
const HRANK = ['RECRUIT', 'SOLDIER', 'VETERAN', 'CHAMPION'], HRANK_XP = [0, 3, 10, 26];
const HSQ = [{ n: 'I', col: '#e2483b', dk: '#8f2f36' }, { n: 'II', col: '#5aa9e6', dk: '#2f5f8f' }, { n: 'III', col: '#ffd35a', dk: '#b8860b' }, { n: 'PK', col: '#9bcc68', dk: '#4a6c34' }];
const HORD = { post: 'AT THEIR POSTS', follow: 'WITH YOU', hold: 'HOLDING', move: 'MOVING', charge: 'CHARGING', flank: 'FLANKING', back: 'FALLING BACK' };
const HBARK = {
  follow: ['With you.', 'On your heel.', 'Lead on.'], hold: ['Holding here.', 'Not one step back.', 'Shields set.'], charge: ['Forward!', 'At them!', 'For the fire!'], flank: ['Round the side!', 'Quietly now.', 'Into their backs!'],
  back: ['Falling back!', 'Give ground!'], post: ['To our posts.', 'Back to the gates.'], focus: ['That one. Aye.', 'Marked.'], rally: ['For the fire!', 'Stand with the warden!', 'Hold fast!'], form: ['Form up!', 'Dress the line!'],
  kill: ['Down!', 'One less.', 'Next!'], hit: ['I am hit!', 'Cover me!', 'Stepping back!'], rest: ['Back in the line.', 'I can stand.'], down: ['Close the gap!', 'Hold the line!'],
  guard: ['Shield the warden!', 'To the warden!', 'Stand over them!'], arrows: ['Shields!', 'Arrows!'], bound: ['Thank you, warden.', 'That will hold.', 'I can fight.'], cheer: ['Hearthhold!', 'The fire holds!', 'We held!']
};
const HDOWN_T = 540;   // how long a fallen soldier's fate hangs: nine seconds
// what is on screen and in the air now (never saved): the squads as they stand (q), which are chosen (sel, a bit each), the wheel
const HARMY = { q: [], sel: 15, wheel: null, rally: 0, t: 0, tab: 0, guardT: 0 };
SFX.horn = () => { tone('sawtooth', 147, 196, .5, .07); tone('sawtooth', 196, 262, .8, .06, .22); };
SFX.drum = () => { noise(.12, .3, 90, 60, 1.2, 'lowpass'); noise(.1, .22, 90, 60, 1.2, 'lowpass', .18); };
const hItem = id => IT[id] && IT[id].held ? IT[id] : null;

// ---------------- kept with the town ----------------
const hSqBlank = () => ({ o: 'post', x: 0, y: 0, dir: 0, form: 'line' });
function hArmyBlank() { return { army: [], fallen: [], sq: [0, 1, 2, 3].map(hSqBlank), aid: 0, kin: [] }; }
function hArmyLoad(S, d) {
  Object.assign(HARMY, { q: [], sel: 15, wheel: null, rally: 0, t: 0, tab: 0 });
  if (!S || !d) return;
  if (Array.isArray(d.army)) for (const q of d.army.slice(0, 40)) { if (!Array.isArray(q) || !HCLS[q[2]]) continue; S.army.push({ id: ++S.aid, n: String(q[0]).slice(0, 12), sk: q[1] | 0, c: q[2], xp: max(0, num(q[3], 0)), hp: clamp(num(q[4], 1), .05, 1), sq: clamp(q[5] | 0, 0, 2), tr: max(0, q[6] | 0), k: max(0, q[7] | 0), w: max(0, q[8] | 0), u: null, aw: 0 }); }
  if (Array.isArray(d.fallen)) S.fallen = d.fallen.filter(q => Array.isArray(q)).slice(-40).map(q => [String(q[0]).slice(0, 12), HCLS[q[1]] ? q[1] : 'blade', q[2] | 0, String(q[3] || '').slice(0, 40)]);
  if (Array.isArray(d.kin)) for (const q of d.kin.slice(0, 6)) if (Array.isArray(q) && typeof q[0] === 'string') S.kin.push({ id: ++S.aid, n: q[0].slice(0, 12), hp: clamp(num(q[1], 1), .05, 1), u: null });
  if (Array.isArray(d.sq)) d.sq.slice(0, 4).forEach((q, i) => { if (!q) return; const o = q.o === 'follow' ? 'follow' : q.o === 'post' || !isFinite(q.y) ? 'post' : 'hold'; S.sq[i] = { o, x: num(q.x, 0), y: num(q.y, 0), dir: num(q.dir, 0), form: HFORM.includes(q.form) && q.form !== 'column' ? q.form : 'line' }; });
}
function hArmySave() { const S = HS; return { army: S.army.map(a => [a.n, a.sk, a.c, r1(a.xp), a.dn ? .1 : r2(a.u && hAlive(a.u) ? a.u.hp / a.u.maxhp : a.hp), a.sq, a.tr | 0, a.k | 0, a.dn ? 14000 : a.w | 0]), fallen: S.fallen, sq: S.sq.map(q => ({ o: q.o, x: round(q.x), y: round(q.y), dir: r2(q.dir), form: q.form })), kin: S.kin.filter(k => !k.out).map(k => [k.n, r2(k.u && hAlive(k.u) ? k.u.hp / k.u.maxhp : k.hp)]) }; }

// ---------------- who they are ----------------
const hRankOf = a => { let r = 0; for (let i = 1; i < 4; i++) if (a.xp >= HRANK_XP[i]) r = i; return r; };
const hForgeLv = () => { const k = hKindOn('forge'); return k ? HS.lots[k].lv : 0; };
const hBarLv = () => { let l = 0; for (const k in HS.lots) { const L = HS.lots[k]; if (L.k === 'barracks') l = max(l, L.lv); } return l; };
const hFit = a => a.tr <= 0 && !(a.w > 0) && !a.aw && !a.dn;
const hAbed = a => a.w > 0 || !!a.dn;   // out of it: abed, or lying where they fell
function hArmyCap() { let n = 0; for (const k in HS.lots) { const L = HS.lots[k]; if (L.k === 'barracks' && L.lv > 0) n += hDef(L).troops; } return n; }
const hFreeHand = () => HS.folk.find(q => !q.job && !q.out && !q.in) || HS.folk.find(q => !q.job && !q.out);
function hTrainWhy(cls) {
  const C = HCLS[cls]; if (!hKindOn('barracks')) return 'needs a drill yard'; if (C.need && hBarLv() < C.need) return 'needs a BARRACKS, not a yard'; if (HS.army.length >= hArmyCap()) return 'no room: a bigger barracks holds more';
  if (!hFreeHand()) return 'nobody is free: it takes someone with no trade'; const lack = hLack(C.c); return lack ? 'not enough ' + lack : '';
}
function hTrain(cls) {
  if (hTrainWhy(cls)) { sfx('deny'); return false; } const C = HCLS[cls], F = HS.folk, f = hFreeHand(), cnt = [0, 0, 0]; for (const a of HS.army) cnt[a.sq]++;
  F.splice(F.indexOf(f), 1); hPay(C.c);
  HS.army.push({ id: HS.aid = (HS.aid | 0) + 1, n: f.n, sk: f.sk, c: cls, xp: 0, hp: 1, sq: cnt.indexOf(min(...cnt)), tr: C.t * 60, k: 0, w: 0, u: null, aw: 0 });
  hSay(f.n + ' takes up the ' + C.w + '. Training at the yard.', '#8ff5e6'); hAssign(); hDirty(); sfx('craft', 0); return true;
}
// a soldier is let go: back to the town, with no trade
function hDismiss(a) {
  const S = HS, i = S.army.indexOf(a); if (i < 0) return; if (a.dn || a.aw) { sfx('deny'); return; } S.army.splice(i, 1); const u = a.u; if (u) u.gone = true;
  const f = hFolkNew(a.n, a.sk, null); if (u && hAtHome(u.x) && abs(u.y - 184) < 60) { f.x = f.px = u.x; f.y = f.py = clamp(u.y, HPLAN.r0, HPLAN.r1); } S.folk.push(f); hSay(a.n + ' has laid down arms.'); hAssign(); hDirty(); sfx('ui');
}
function hSoldierStats(a, u) {
  const C = HCLS[a.c], r = hRankOf(a), fl = hForgeLv(), k = u.maxhp ? u.hp / u.maxhp : a.hp, tav = hKindOn('tavern');
  u.maxhp = round(C.hp * (1 + .16 * r)); u.hp = max(1, round(u.maxhp * k)); u.kit = C.kit; u.dm = C.dm * (1 + .09 * r) * (1 + .12 * fl) * (tav ? 1.05 : 1); u.sh = C.sh || 0; u.arm = (C.arm || 0) + .03 * fl;
  u.spd = C.spd; u.skill = min(.92, .5 + .12 * r); u.nerve = 58 + 9 * r + (tav ? 6 : 0); u.light = C.light || 0; u.fastK = C.light ? 1 : 0; u.sneak = a.c === 'scout' ? 1 : 0; u.name = a.n;
  u.look = hLookMan(SK[28 + HCLS_K.indexOf(a.c) * 3 + a.sq] || SK[28], hItem(C.wid[min(3, fl)]) || hItem('copper_shortsword'), C.off ? IT.shield : null, { kit: C.lk }); u.gkey = fl * 16 + r * 4 + a.sq; u.rank = hRankFor(u);
}
function hSoldierUnit(a) {
  const q = HARMY.q[a.sq]; let x = q.ax + ((a.id * 37) % 21) - 10, y = q.ay + ((a.id * 53) % 15) - 7; if (hFree(x, y, 4, 0)) { x = hMid() + ((a.id * 37) % 60) - 30; y = HPLAN.walk + ((a.id * 11) % 14); }
  const u = hUnit({ team: 0, x, y, man: 1, a, onFall: hSoldierFall, onKill: hSoldierKill, onRest: hSoldierRest, onRout: hSoldierRout }); hSoldierStats(a, u); u.hp = max(1, round(u.maxhp * a.hp)); u.mor = u.nerve; a.u = u; hJoin(q, u); return u;
}
function hSoldierKill(u, v) { if (u.a && v.team !== 0 && !v.prey) hCredit(u.a, u, v); }
function hSoldierRest(u, on) { hBark(u, fpick(on ? HBARK.hit : HBARK.rest), on ? '#ff9a8a' : '#fff1a8'); }
function hSoldierRout(u) { const q = u.sq; if (q && HU.t - (q.routT || -999) > 300) { q.routT = HU.t; hBark(u, 'Run!', '#ff9a8a'); if (u.a) hSay(u.a.n + ' has lost heart, and runs.', '#ff9a8a'); } }
function hCredit(a, u, v) {
  const r0 = hRankOf(a); a.k++; a.xp += v.cap ? 3 : v.mass > 1.4 ? 1.5 : 1; const r = hRankOf(a);
  if (Math.random() < .35) hBark(u, fpick(HBARK.kill));
  if (r > r0) { hSoldierStats(a, u); u.hp = u.maxhp; hRaidNote('prom', a.n); hSay(a.n + ' has earned it: ' + HRANK[r].toLowerCase() + '.', '#ffd35a'); hBark(u, HRANK[r] + '!', '#ffd35a'); hFx('ring', u.x, u.y - 4, { life: 26, r: 18, col: '#ffd35a' }); if (u.onScreen) sfx('newmove', 0); }
  G.dirty = true;
}
// where each squad stands when the order is only to keep the town: I at the west gate, II at the east, III and the pack by
// the fire. When a horn has sounded from one road, the first two both stand to it (a watchtower that has seen both keeps them split)
function hPostFor(i) {
  const S = HS, mid = hMid(), half = hTownHalf(), R = S.raid, one = R && R.st !== 'end' && R.side && !(R.two && hKindOn('tower')) ? R.side : 0;
  if (i === 2) return [mid + 42, HPLAN.walk + 16, one ? (one < 0 ? PI : 0) : PI / 2]; if (i === 3) return [mid - 46, HPLAN.walk + 20, one ? (one < 0 ? PI : 0) : PI / 2];
  const sg = one || (i === 0 ? -1 : 1), deep = one && (i === 0 ? -1 : 1) !== one ? 34 : 0;
  return [mid + sg * (half - 30 - deep), HPLAN.walk - 2, sg < 0 ? PI : 0];
}
// the squads themselves: made when the world opens, and kept whether anyone is in them or not
function hArmyBegin() {
  const S = HS, A = HARMY, c = HU.cmd; A.q = []; A.wheel = null; A.sel = 15;
  for (let i = 0; i < 4; i++) {
    const Q = S.sq[i] || (S.sq[i] = hSqBlank()), q = hSquad({ team: 0, slot: i, col: HSQ[i].col, keep: 1, home: [hMid(), HPLAN.walk], side: [-38, 38, 0, 0][i], back: i === 2 ? 46 : i === 3 ? 30 : 26, form: Q.form || 'line', see: 300 }); A.q.push(q);
    if (Q.o === 'follow' && c) { q.ord = 'follow'; q.ax = c.x; q.ay = c.y + 20; } else if (Q.o === 'hold' && hInCountry(Q.x, Q.y, 20)) { q.ax = Q.x; q.ay = Q.y; q.dir = Q.dir; } else { Q.o = 'post'; const P = hPostFor(i); q.ax = P[0]; q.ay = P[1]; q.dir = P[2]; }
  }
  for (const a of S.army) a.u = null; for (const k of S.kin) k.u = null;
}

// ---------------- one tick of the army ----------------
function hArmyTick() {
  const S = HS, A = HARMY, c = HU.cmd; if (!S || !A.q.length) return; A.t++; if (A.rally > 0) A.rally--;
  const W = A.wheel; if (W) { const shut = !c || c.st === 'down' || UI.open || G.dialog || TOWN.cmdv; if (shut || (W.tap && ++W.t > 900)) A.wheel = null; else { G.slowT = max(G.slowT, 2); if (!W.tap) { W.t++; if (!keys.KeyQ) hWheelClose(false); } } }
  const fire = [hMid(), HPLAN.fire];
  for (const a of S.army.slice()) {
    if (a.dn) { hDownTick(a); continue; }
    if (a.w > 0) { if (--a.w <= 0) { a.hp = .6; hSay(a.n + ' is on their feet again.', '#7ddc6f'); } continue; }
    if (a.aw) continue;   // (out on a mission: the war table brings them home)
    if (a.tr > 0) { if (G.dn > .3 && --a.tr <= 0) { a.tr = 0; hSay(a.n + ' has finished training: a ' + HCLS[a.c].n.toLowerCase() + ' of squad ' + HSQ[a.sq].n + '.', '#ffd35a'); sfx('quest', 0); G.dirty = true; } continue; }
    let u = a.u; if (u && (u.gone || u.dead)) u = a.u = null; if (!u) u = hSoldierUnit(a);
    if (u.gkey !== hForgeLv() * 16 + hRankOf(a) * 4 + a.sq) hSoldierStats(a, u);
    if (u.sq !== A.q[a.sq]) hJoin(A.q[a.sq], u);   // (moved to another squad in the ledger)
    if ((HU.t + a.id) % 30 === 0 && u.hp < u.maxhp && HU.t - (u.hurtT | 0) > 300) u.hp = min(u.maxhp, u.hp + (hypot(u.x - fire[0], u.y - fire[1]) < 130 && S.fire ? 3 : 1));
  }
  hKinTick();
  for (let i = 0; i < 4; i++) hSquadKeep(i);
  // you, badly hurt, with something on you: the two nearest blades make it theirs
  if (c && HU.t % 20 === 0 && c.hp < c.maxhp * .4 && hAlive(c.hurtBy) && HU.t - (c.hurtT | 0) < 200) {
    const L = []; for (const a of S.army) { const u = a.u; if (u && hAlive(u) && !u.rest && !u.flee && !HKIT[u.kit].range && hDist(u, c) < 150) L.push(u); } L.sort((p, o) => hDist(p, c) - hDist(o, c));
    for (const u of L.slice(0, 2)) u.ward = HU.t + 200; if (L.length && HU.t - A.guardT > 600) { A.guardT = HU.t; hBark(L[0], fpick(HBARK.guard), '#ffd35a'); }
  }
}
// a squad's standing order, kept true: at their posts they go back to them; a charge with nobody left to charge stands where it ended;
// and whatever comes inside the town brings out the squads posted in it
function hSquadKeep(i) {
  const S = HS, q = HARMY.q[i], Q = S.sq[i]; if (!q.n) { if (Q.o !== 'follow' && Q.o !== 'post') Q.o = 'post'; return; }
  if (HU.t % 20 !== i * 3) return; q.form0 = q.form0 || Q.form;
  if (q.ord === 'charge' && !q.fn && !q.goal && !hAlive(q.tgt) && q.idleT > 90) { q.ord = 'hold'; q.ax = q.cx; q.ay = q.cy; q.sally = 0; q.form = Q.form; q.key = ''; const u = q.units.find(hAlive); if (Q.o !== 'post') hBark(u, 'Ground taken.'); }
  if (q.ord !== 'flank' && q.ord !== 'charge' && q.form === 'column' && !q.goal) { q.form = Q.form; q.key = ''; }
  if (Q.o === 'post') {
    const P = hPostFor(i), mid = hMid(), half = hTownHalf(); let foe = null, fd = 1e9;
    for (const o of HU.list) { if (!hAlive(o) || o.team === 0 || o.calm || o.flee > 0 || abs(o.x - mid) > half + 4 || o.y < 104 || o.y > 276) continue; const d = hypot(o.x - q.cx, o.y - q.cy); if (d < fd && hHostile(q.units[0], o, d)) { fd = d; foe = o; } }
    if (foe) { if (q.ord !== 'charge') { q.ord = 'charge'; q.sally = 1; q.goal = null; hBark(q.units.find(hAlive), 'They are inside!', '#ff9a8a'); } q.tgt = hAlive(q.tgt) ? q.tgt : foe; }
    else if (q.ord === 'hold' && !q.goal && hypot(q.ax - P[0], q.ay - P[1]) > 8) hSquadGo(q, P[0], P[1], P[2]);
    else if (q.ord === 'follow') { hSquadGo(q, P[0], P[1], P[2]); }
    return;
  }
  if (q.ord === 'follow') Q.o = 'follow'; else { Q.o = 'hold'; Q.x = q.goal ? q.goal[0] : q.ax; Q.y = q.goal ? q.goal[1] : q.ay; Q.dir = q.gdir === null ? q.dir : q.gdir; }
}
// ---------------- down, and what becomes of them ----------------
function hSoldierFall(u, by) {
  const a = u.a; if (!a || a.dn) return false; u.st = 'down'; u.flee = 0; u.rest = 0; a.dn = { t: HDOWN_T, where: hWhere(u.x, u.y) }; hRaidNote('down', a.n);
  hSay(a.n + ' is down ' + a.dn.where + '!', '#ff9a8a'); if (u.sq) { u.sq.key = ''; const b = u.sq.units.find(o => o !== u && hAlive(o) && hDist(o, u) < 120); if (b) hBark(b, Math.random() < .5 ? a.n + ' is down!' : fpick(HBARK.down), '#ff9a8a'); }
  if (!HS.told.down) { HS.told.down = 1; say('A soldier down is not a soldier dead. Reach them and bind them (' + (mobileDevice ? 'USE' : 'E') + '), or hold the ground they lie on, and they will live.'); }
  G.dirty = true; return true;
}
function hDownTick(a) {
  const D = a.dn, u = a.u; if (!u || u.gone) { hDownEnd(a, Math.random() < .5, false); return; } if (--D.t > 0) return;
  const fr = hCount(u.x, u.y, 70, 0, false), fo = hCount(u.x, u.y, 70, 0, true), healer = !!hKindOn('healer');
  hDownEnd(a, Math.random() < clamp((healer ? .8 : .5) + (fr && !fo ? .25 : 0) - (fo && !fr ? .3 : 0) + (fr > fo ? .1 : 0), .08, .97), false);
}
// settled: on their feet (you bound them), carried home (to bed a good while), or a name on the hearth stones
function hDownEnd(a, saved, byYou) {
  const S = HS, D = a.dn, u = a.u; if (!D) return; a.dn = null; const healer = !!hKindOn('healer');
  if (saved && byYou && u && !u.gone) { u.st = 'idle'; u.hp = round(u.maxhp * .35); u.inv = 60; u.mor = max(u.mor, 62); u.rest = 0; if (u.sq) u.sq.key = ''; hRaidNote('saved', a.n); hSay('You get ' + a.n + ' back on their feet.', '#7ddc6f'); G.dirty = true; return; }
  if (u) { if (saved) u.gone = true; else { u.st = 'idle'; u.dead = true; u.deadT = 0; u.a = null; } a.u = null; }
  if (saved) { a.w = (healer ? 1 : 2) * 14000; a.hp = .1; hRaidNote('saved', a.n); hSay(a.n + ' is carried home alive.', '#ff9a8a'); }
  else { const i = S.army.indexOf(a); if (i >= 0) S.army.splice(i, 1); S.fallen.push([a.n, a.c, hTownDay(), D.where]); if (S.fallen.length > 40) S.fallen.shift(); hRaidNote('fell', a.n); hSay(a.n + ' died ' + D.where + '.', '#ff6b6b'); for (const o of HU.list) if (o.team === 0 && o.a && hAlive(o)) o.mor = max(0, o.mor - 4); }
  G.dirty = true;
}
// you reach a fallen soldier and bind them
function hCarry(a) {
  const u = a.u; if (!a.dn || !u) return; sfx('heal', 0); hPopAt(u.x, u.y - 26, 'SAVED', '#7ddc6f'); hFx('ring', u.x, u.y - 4, { life: 24, r: 16, col: '#7ddc6f' });
  if (u.sq) { for (const b of u.sq.units) if (hAlive(b)) b.mor = min(100, b.mor + 10); const b = u.sq.units.find(o => o !== u && hAlive(o) && hDist(o, u) < 160); if (b) hBark(b, 'The warden has ' + a.n + '!', '#7ddc6f'); }
  hDownEnd(a, true, true);
}
// you bind a hurt soldier's wounds: fit to stand in the line again (each needs a while before it helps twice)
const hBindable = a => a.u && hAlive(a.u) && a.u.hp < a.u.maxhp * .7 && HU.t >= (a.bindT | 0);
function hBind(a) {
  const u = a.u; if (!hBindable(a)) { sfx('deny'); return false; } u.hp = min(u.maxhp, u.hp + round(u.maxhp * .45)); u.rest = 0; a.bindT = HU.t + 1500; if (u.sq) u.sq.key = '';
  sfx('heal', 0); hPopAt(u.x, u.y - 24, '+' + round(u.maxhp * .45), '#7ddc6f'); hFx('ring', u.x, u.y - 4, { life: 20, r: 14, col: '#7ddc6f' }); hBark(u, fpick(HBARK.bound), '#7ddc6f'); u.mor = min(100, u.mor + 12); return false;
}
// what the warden can do for them from where they stand (15-warden.js asks)
function hDownNear(put) {
  for (const a of HS.army) { const u = a.u; if (!u || u.gone) continue; if (a.dn) put(u.x, u.y, 28, { label: 'bind ' + a.n + ': they are down', ref: a, hold: 50, h: 20, act: () => hCarry(a) }, -40); else if (!HWD.danger && hBindable(a)) put(u.x, u.y, 15, { label: "bind " + a.n + "'s wounds", ref: a, hold: 40, h: 28, act: () => hBind(a) }, 4); }
}
// you fell, and were carried home: whoever was with you came too
function hArmyRecall() {
  const A = HARMY; for (let i = 0; i < 4; i++) { const q = A.q[i], Q = HS.sq[i]; if (!q || Q.o !== 'follow') continue; Q.o = 'post'; const P = hPostFor(i); q.ord = 'hold'; q.goal = null; q.path = null; q.tgt = null; q.ax = P[0]; q.ay = P[1]; q.dir = P[2]; q.key = ''; hSlots(q); for (const u of q.units) if (u.st !== 'down') { u.x = u.px = u.sx; u.y = u.py = u.sy; u.flee = 0; u.tgt = null; u.path = null; } }
}

// ---------------- orders ----------------
const hSelList = () => { const out = []; for (let i = 0; i < 4; i++) if (HARMY.sel >> i & 1 && HARMY.q[i] && HARMY.q[i].n) out.push(i); return out; };
function hOrder(o, x, y, foe) {
  const S = HS, A = HARMY, c = HU.cmd, L = hSelList(); if (!L.length) { sfx('deny'); return false; } let first = null, done = 0;
  L.forEach((i, k) => {
    const q = A.q[i], Q = S.sq[i], off = (k - (L.length - 1) / 2) * 58, lead = q.units.find(hAlive); first = first || lead;
    if (o === 'focus') { q.tgt = foe; done++; return; }
    if (o === 'form') { const F = ['line', 'wedge', 'ring', 'loose'], f = x || F[(F.indexOf(Q.form) + 1) % 4]; Q.form = f; if (q.form !== 'column') { q.form = f; q.key = ''; } done++; return; }
    if (o === 'flank') { const fx = q.fn ? q.fx : foe ? foe.x : NaN, fy = q.fn ? q.fy : foe ? foe.y : NaN; if (!isFinite(fx)) return; if (!q.fn) { q.fx = fx; q.fy = fy; q.fn = 1; } const a = atan2(fy - q.cy, fx - q.cx), side = (-sin(a) * (x - fx) + cos(a) * (y - fy)) >= 0 ? 1 : -1; if (!hFlank(q, side)) return; Q.o = 'hold'; q.sally = 0; done++; return; }
    q.tgt = null; q.sally = 0; q.way = null; for (const u of q.units) { u.dart = 0; if (o === 'charge') { u.rest = 0; q.key = ''; } }
    if (q.form === 'column') { q.form = Q.form; q.key = ''; }
    if (o === 'follow') { q.ord = 'follow'; q.goal = null; q.path = null; Q.o = 'follow'; }
    else if (o === 'post') { Q.o = 'post'; const P = hPostFor(i); hSquadGo(q, P[0], P[1], P[2]); }
    else if (o === 'hold') { const dir = q.fn && q.fd < 320 ? atan2(q.fy - y, q.fx - x) : hypot(x - q.cx, y - q.cy) > 30 ? atan2(y - q.cy, x - q.cx) : c ? c.ang : q.dir; hSquadGo(q, x - sin(dir) * off, y + cos(dir) * off, dir); Q.o = 'hold'; }
    else if (o === 'charge') { q.ord = 'charge'; q.goal = foe ? null : [x - sin(q.dir) * off * .5, y + cos(q.dir) * off * .5]; q.path = null; q.idleT = 0; if (foe) q.tgt = foe; Q.o = 'hold'; }
    else if (o === 'back') { const a = q.fn ? atan2(q.cy - q.fy, q.cx - q.fx) : c ? atan2(c.y - q.cy, c.x - q.cx) : q.dir + PI; let bx = q.cx + cos(a) * 120, by = q.cy + sin(a) * 120; if (c && hypot(c.x - q.cx, c.y - q.cy) < 260 && (c.x - q.cx) * cos(a) + (c.y - q.cy) * sin(a) > 0) { bx = c.x + cos(a) * 30; by = c.y + sin(a) * 30; } hSquadGo(q, bx - sin(a) * off, by + cos(a) * off, a + PI, 'back'); q.backT = HU.t; Q.o = 'hold'; }
    done++;
  });
  if (!done) { sfx('deny'); return false; }
  sfx(o === 'charge' || o === 'flank' ? 'horn' : 'drum', 200); hBark(first, fpick(HBARK[o] || HBARK.hold)); G.dirty = true; return true;
}
// the warden's own voice: every squad near takes heart, the running turn, and the hurt stand up into the line (it needs breath between)
function hRally() {
  const A = HARMY, c = HU.cmd; if (A.rally > 0 || !c) { sfx('deny'); return false; } let n = 0;
  for (const q of A.q) { if (!q.n || hypot(q.cx - c.x, q.cy - c.y) > 300) continue; n++; q.rally = HU.t + 600; q.key = ''; for (const u of q.units) { if (u.st === 'down') continue; u.mor = max(u.mor, 74); u.flee = 0; if (u.hp > u.maxhp * .2) u.rest = 0; if (Math.random() < .4) hBark(u, fpick(HBARK.rally), '#ffd35a'); } }
  if (!n) { sfx('deny'); return false; }
  A.rally = 1500; sfx('horn', 0); G.shake = max(G.shake, 2); hPopAt(c.x, c.y - 30, 'RALLY!', '#ffd35a'); hFx('ring', c.x, c.y - 4, { life: 34, r: 60, col: '#ffd35a' }); return true;
}
// the wheel: hold Q, lean the mouse toward an order, let go
const HWHEEL = [['FOLLOW ME', 'follow'], ['CHARGE', 'charge'], ['HOLD THERE', 'hold'], ['FLANK', 'flank'], ['FALL BACK', 'back'], ['STRIKE THAT ONE', 'focus'], ['RALLY', 'rally'], ['FORMATION', 'form']];
function hFoeAt(x, y, R) { let best = null, bd = R; const c = HU.cmd; hNear(x, y, R + 8, o => { if (!hAlive(o) || o.team === 0 || o.calm && !o.prey) return; const d = hypot(o.x - x, o.y - 8 - y); if (d < bd && c && (o.prey || hHostile(c, o, 0))) { bd = d; best = o; } }); return best; }
function hWheelOpen(tap) {
  const A = HARMY, c = HU.cmd; if (A.wheel || !c || !A.q.some(q => q.n)) return false;
  if (tap === true) { A.wheel = { t: 0, tap: 1, ux: round(VS.uw / 2), uy: round(VS.uh / 2) - 14, wx: c.x + cos(c.ang) * 90, wy: c.y + sin(c.ang) * 90, foe: hFoeNear(c, 220), pick: -1 }; sfx('ui'); return true; }
  A.wheel = { t: 0, ux: clamp(mouse.x / VS.ui, min(118, VS.uw / 2), max(VS.uw - 118, VS.uw / 2)), uy: clamp(mouse.y / VS.ui, 60, VS.uh - 60), wx: TOWN.mx, wy: TOWN.my, foe: hFoeAt(TOWN.mx, TOWN.my, 30), pick: -1 }; sfx('ui'); return true;
}
function hWheelPick(W = HARMY.wheel) { if (W.tap) return -1; const dx = mouse.x / VS.ui - W.ux, dy = mouse.y / VS.ui - W.uy; if (hypot(dx, dy) < 10) return -1; return ((round((atan2(dy, dx) + PI / 2) / (PI / 4)) % 8) + 8) % 8; }
function hWheelClose(cancel) { const A = HARMY, W = A.wheel; A.wheel = null; if (!W || cancel) return; hWheelDo(W, hWheelPick(W)); }
function hWheelDo(W, k) {
  const A = HARMY, c = HU.cmd, o = k < 0 ? (W.t < 14 && !W.tap ? (hSelList().some(i => A.q[i].ord !== 'follow') ? 'follow' : 'hold') : '') : HWHEEL[k][1]; if (!o || !c) return;
  if (o === 'rally') hRally();
  else if (o === 'focus') { if (hAlive(W.foe)) { hOrder('focus', 0, 0, W.foe); W.foe.mark = HU.t + 600; W.foe.calm = 0; hPopAt(W.foe.x, W.foe.y - 28, 'MARKED', '#ff6b6b'); } else sfx('deny'); }
  else if (o === 'hold') { const here = k < 0 || W.tap; hOrder('hold', here ? c.x + cos(c.ang) * 26 : W.wx, here ? c.y + sin(c.ang) * 26 : W.wy); }
  else hOrder(o, W.wx, W.wy, o === 'charge' || o === 'flank' ? W.foe : null);
}
function hArmyKey(k) {
  const A = HARMY; if (!HS || !A.q.length) return false;
  if (k.startsWith('Digit') && !UI.open) { const n = +k[5]; if (n >= 1 && n <= 4 && A.q[n - 1].n) { A.sel = A.sel === 1 << (n - 1) ? 15 : 1 << (n - 1); sfx('ui'); } else if (n === 0 || n === 5) { A.sel = 15; sfx('ui'); } pressed[k] = false; return true; }
  if (A.wheel && k === 'Escape') { A.wheel = null; pressed[k] = false; return true; }
  if (k === 'KeyQ' && !UI.open && !TOWN.cmdv) { hWheelOpen(); return true; }
  return false;
}
const hWheelOn = () => !!HARMY.wheel;
// the view from above: a press on the world chooses a squad, or sends the chosen ones
function hCmdvClick(btn) {
  const A = HARMY, t = TOWN.hoverUnit, x = TOWN.mx, y = TOWN.my;
  if (btn !== 0) { TOWN.drag = { x: mouse.x, y: mouse.y, cx: TOWN.camX, cy: TOWN.camY }; mouse.r = true; return; }
  if (t && t.team === 0 && t.sq && t.sq.slot !== undefined && t !== HU.cmd) { A.sel = 1 << t.sq.slot; sfx('ui'); return; }
  const foe = t && t.team !== 0 && hAlive(t) && (!t.calm || t.prey) ? t : hFoeAt(x, y, 14);
  if (foe) { foe.calm = 0; foe.mark = HU.t + 600; hOrder('charge', foe.x, foe.y, foe); return; }
  if (hFree(x, y, 3, 0) === 1) { sfx('deny'); return; }
  hOrder('hold', x, y); hFx('ring', x, y, { life: 22, r: 14, col: '#fff1a8' });
}

// ---------------- what is drawn ----------------
function hBannerDraw(c, x, by, i) { const q = HSQ[i], w = sin(G.time * .12 + i * 2) > 0 ? 1 : 0; x = round(x); by = round(by); c.fillStyle = '#2a2019'; c.fillRect(x, by - 27, 1, 27); c.fillStyle = q.dk; c.fillRect(x + 1, by - 27, 7, 6); c.fillStyle = q.col; c.fillRect(x + 1, by - 27 + w, 6, 4); c.fillStyle = '#ffd35a'; c.fillRect(x, by - 28, 1, 1); }
// on the ground under everyone: where each squad is bound, the places of the chosen, the one they were told to strike
function hSquadMarks(c, al) {
  const A = HARMY, show = TOWN.cmdv || !!A.wheel;
  for (let i = 0; i < 4; i++) {
    const q = A.q[i]; if (!q || !q.n) continue; const on = !!(A.sel >> i & 1), col = HSQ[i].col;
    if (q.goal && (show || q.ord !== 'follow')) { const P = q.path, gx = q.goal[0], gy = q.goal[1]; c.fillStyle = col; c.globalAlpha = .5; let px = q.ax, py = q.ay; if (P) for (let k = q.pi; k < P.length; k++) { const d = hypot(P[k][0] - px, P[k][1] - py), n = floor(d / 9); for (let s = 1; s <= n; s++) c.fillRect(round(px + (P[k][0] - px) * s / n), round(py + (P[k][1] - py) * s / n), 1, 1); px = P[k][0]; py = P[k][1]; } c.globalAlpha = 1; c.fillRect(round(gx) - 3, round(gy), 7, 1); c.fillRect(round(gx), round(gy) - 2, 1, 5); }
    if (show && on) { c.fillStyle = col; c.globalAlpha = .55; for (const u of q.units) if (u.st !== 'down' && !u.atSlot) c.fillRect(round(u.sx) - 1, round(u.sy), 3, 1); c.globalAlpha = 1; }
    if (show && on && q.ord !== 'follow') { const a = q.gdir === null || q.gdir === undefined ? q.dir : q.gdir, x = q.goal ? q.goal[0] : q.ax, y = q.goal ? q.goal[1] : q.ay; c.fillStyle = '#fff1a8'; for (let s = 8; s < 15; s += 2) c.fillRect(round(x + cos(a) * s), round(y + sin(a) * s), 1, 1); }
    const m = q.tgt; if (hAlive(m) && m.team !== 0) { const x = round(lerp(m.px, m.x, al)), y = round(lerp(m.py, m.y, al)), b = (HU.t >> 3) & 1; c.fillStyle = col; c.fillRect(x - 6 - b, y, 3, 1); c.fillRect(x + 4 + b, y, 3, 1); c.fillRect(x - 1, y + 2 + b, 3, 1); }
  }
}
// what stands where a squad was told to hold: its banner (the renderer asks, with the rest of what stands)
function hArmyList(list, x0, x1, y0, y1) { const A = HARMY; for (let i = 0; i < 4; i++) { const q = A.q[i]; if (!q || !q.n || q.ord === 'follow' || HS.sq[i].o === 'post') continue; const x = q.goal ? q.goal[0] : q.ax, y = q.goal ? q.goal[1] : q.ay; if (x > x0 && x < x1 && y > y0 && y < y1) list.push([y + 1, 2, () => hBannerDraw(ctx, x, y + 1, i)]); } }
// over a fallen soldier: a white cross that beats, and the time they have left running out under it
function hDownMark(c, x, y, k) {
  const b = (G.time >> 3) & 1; y += b; c.fillStyle = '#120d1f'; c.fillRect(x - 5, y - 5, 11, 11); c.fillStyle = '#e2483b'; c.fillRect(x - 4, y - 4, 9, 9); c.fillStyle = '#fff'; c.fillRect(x - 1, y - 3, 3, 7); c.fillRect(x - 3, y - 1, 7, 3);
  c.fillStyle = '#120d1f'; c.fillRect(x - 7, y + 8, 15, 3); c.fillStyle = k < .3 ? '#ff6b6b' : '#ffd35a'; c.fillRect(x - 6, y + 9, max(1, round(13 * clamp(k, 0, 1))), 1);
}
// the squads, as a strip of the interface: banner, who is in it (each a pip: full, hurt, resting), the order, the heart. Returns its height
const hSquadRows = i => i < 3 ? HS.army.filter(a => a.sq === i) : (HS.beasts || []).filter(b => b.role === 'pack');
function hStripW() { let n = 0; for (let i = 0; i < 4; i++) n = max(n, hSquadRows(i).length); return max(132, 116 + 6 * n); }
function hStripRows() { let n = 0; for (let i = 0; i < 4; i++) if (hSquadRows(i).length) n++; return n; }
function hArmyStrip(c, x, y) {
  const S = HS, A = HARMY; if (!S || !A.q.length) return 0; let yy = y; const w = hStripW();
  for (let i = 0; i < 4; i++) {
    const all = hSquadRows(i), q = A.q[i], Q = S.sq[i], sq = HSQ[i]; if (!all.length) continue; const on = !!(A.sel >> i & 1);
    hPlate(c, x, yy, w, 12, 'glass'); if (on) { c.fillStyle = 'rgba(255,211,90,.1)'; c.fillRect(x, yy, w, 12); c.fillStyle = HUI.gold; c.fillRect(x + 2, yy + 11, w - 2, 1); }
    c.fillStyle = sq.dk || sq.col; c.fillRect(x, yy, 14, 12); c.fillStyle = sq.col; c.fillRect(x, yy, 2, 12); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(x + 2, yy, 12, 1);
    textC(c, sq.n, x + 8, yy + 2, '#fff', 1, textS); let px = x + 20;
    for (const a of all) { const u = a.u, k = hAbed(a) ? -1 : u && hAlive(u) ? u.hp / u.maxhp : a.hp; c.fillStyle = INK; c.fillRect(px - 1, yy + 2, 5, 8); c.fillStyle = a.dn ? ((G.time >> 3) & 1 ? '#ff6b6b' : '#5a3040') : a.w > 0 ? '#5a3040' : a.tr > 0 ? '#3f6a78' : a.aw ? '#4a4460' : i === 3 ? '#9bcc68' : HCLS[a.c].pip; c.fillRect(px, yy + 3, 3, 6); if (k >= 0 && k < 1) { c.fillStyle = '#120d1f'; c.fillRect(px, yy + 3, 3, round(6 * (1 - k))); } if (u && u.rest) { c.fillStyle = '#ff9a8a'; c.fillRect(px, yy + 8, 3, 1); } px += 6; }
    const word = q.n ? (Q.o === 'post' && q.ord !== 'charge' ? HORD.post : HORD[q.ord] || 'HOLDING') : all.some(a => a.tr > 0) ? 'TRAINING' : all.some(a => a.aw) ? 'AWAY' : 'ABED'; drawText(c, word, x + w - 4 - textW(word), yy + 3, on ? HUI.gold : HUI.dim);
    if (q.n) { c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(x + 20, yy + 10, 40, 1); c.fillStyle = q.mor < 35 ? '#ff6b6b' : '#ffd35a'; c.fillRect(x + 20, yy + 10, round(40 * clamp(q.mor / 100, 0, 1)), 1); }
    // (under a finger there is no Q to hold: a touch on a squad's row chooses it and opens the orders; from above the bar of orders is already there)
    hit(x, yy, w, 12, () => { if (mobileDevice && !TOWN.cmdv && q.n) { A.sel = 1 << i; if (!hWheelOpen(true)) sfx('ui'); } else { A.sel = A.sel === 1 << i ? 15 : 1 << i; sfx('ui'); } }, false, 'btn:squad ' + sq.n);
    if (inR(x, yy, w, 12)) TOWN.tip = [['SQUAD ' + sq.n + ': ' + word.toLowerCase(), sq.col, HUI_IC.sword], [all.length + (i === 3 ? ' beasts' : ' under arms') + (q.n < all.length ? ', ' + q.n + ' fit' : ''), HUI.paper], ...(q.n ? [['heart: ' + round(q.mor) + ' of 100', q.mor < 35 ? HUI.bad : HUI.dim]] : []), [mobileDevice ? 'touch: its orders' : 'click (or ' + (i + 1) + '): orders are for this squad alone', HUI.mute]];
    yy += 13;
  }
  return yy - y;
}
function hWheelDraw(c) {
  const A = HARMY, W = A.wheel; if (!W) return; const k = hWheelPick(), u = min(1, W.t / 5), R = (W.tap ? 64 : 46) * (.6 + .4 * u), bh = W.tap ? 10 : 6, N = HWHEEL.length;   // (bh: half a label's height, taller where a finger must find it)
  c.globalAlpha = .55 * u; c.fillStyle = '#0e0b14'; c.beginPath(); c.arc(W.ux, W.uy, R + 16, 0, TAU); c.fill(); c.globalAlpha = u;
  if (W.tap) hit(0, 0, VS.uw, VS.uh, () => { A.wheel = null; sfx('ui'); }, false, 'btn:orders away');   // (a touch anywhere else puts it away)
  const anyFoe = hAlive(W.foe) || hSelList().some(i => A.q[i].fn);
  HWHEEL.forEach((w, i) => {
    const a = -PI / 2 + i * TAU / N, x = round(W.ux + cos(a) * R), y = round(W.uy + sin(a) * R * (W.tap ? 1.15 : 1)), on = i === k, off = (w[1] === 'focus' && !hAlive(W.foe)) || (w[1] === 'rally' && A.rally > 0) || (w[1] === 'flank' && !anyFoe);
    const lab = w[1] === 'rally' && A.rally > 0 ? 'RALLY ' + ceil(A.rally / 60) : w[1] === 'form' ? 'FORM: ' + (HS.sq[hSelList()[0] | 0].form || 'line').toUpperCase() : w[0], tw = textW(lab) + 8;
    const cs = cos(a), bx = clamp(abs(cs) < .1 ? round(x - tw / 2) : cs > 0 ? x - 10 : x + 10 - tw, 2, max(2, VS.uw - tw - 2));   // (the side labels grow away from the middle, so a long one never lies over its neighbour; none leaves a narrow screen)
    c.fillStyle = HUI.ink; c.fillRect(bx - 1, y - bh - 1, tw + 2, bh * 2 + 2); c.fillStyle = on && !off ? HUI.gold : off ? '#2d2838' : HUI.br[3]; c.fillRect(bx, y - bh, tw, bh * 2);
    c.fillStyle = on && !off ? '#5a4724' : off ? HUI.ir[1] : HUI.ir[3]; c.fillRect(bx + 1, y - bh + 1, tw - 2, bh * 2 - 2); if (!off) { c.fillStyle = 'rgba(255,240,214,.16)'; c.fillRect(bx + 1, y - bh + 1, tw - 2, 1); }
    drawText(c, lab, bx + 4, y - 3, off ? HUI.mute : on ? HUI.gold : HUI.text);
    if (W.tap) hit(bx - 2, y - bh - 2, tw + 4, bh * 2 + 4, () => { if (off) { sfx('deny'); A.wheel = null; } else { if (w[1] !== 'form') A.wheel = null; hWheelDo(W, i); } }, false, 'btn:order ' + w[1]);
  });
  // the squads the order is for (by touch: every squad that has anyone, to be chosen by a finger)
  const has = [0, 1, 2, 3].filter(i => A.q[i].n), sel = has.filter(i => A.sel >> i & 1), shown = W.tap ? has : sel; let sx = W.ux - shown.length * 8;
  for (const i of shown) { const on = sel.includes(i); c.globalAlpha = u * (on ? 1 : .4); c.fillStyle = INK; c.fillRect(sx, W.uy - 6, 14, 12); c.fillStyle = HSQ[i].col; c.fillRect(sx + 1, W.uy - 5, 12, 10); textC(c, HSQ[i].n, sx + 7, W.uy - 3, '#120d1f', 1, drawText);
    if (W.tap) hit(sx - 1, W.uy - 9, 16, 18, () => { A.sel = A.sel === 1 << i ? 15 : 1 << i; sfx('ui'); }, false, 'btn:orders squad ' + HSQ[i].n); sx += 16; }
  c.globalAlpha = u; if (!sel.length) textC(c, 'NO SQUAD', W.ux, W.uy - (W.tap ? 16 : 3), '#ff9a8a', 1, drawText);
  const tip = W.tap ? (has.length > 1 ? 'touch an order   (a squad first: that one alone)' : 'touch an order') : '1 2 3 4: one squad   0: all';
  if (W.tap) { const tw = textW(tip) + 10; c.globalAlpha = .6 * u; c.fillStyle = '#0e0b14'; c.fillRect(round(W.ux - tw / 2), round(W.uy + R * 1.15 + 17), tw, 13); c.globalAlpha = u; }
  textC(c, tip, W.ux, W.uy + R * (W.tap ? 1.15 : 1) + 20, '#b9bdd0', 1, textS); c.globalAlpha = 1;
}
// the view from above: the orders as a row of buttons, for whichever squads are chosen. Returns [x, y, w, h] of the bar
function hCmdBar(c) {
  const A = HARMY, uw = VS.uw, uh = VS.uh, L = hSelList(), q0 = L.length ? A.q[L[0]] : null, Q0 = L.length ? HS.sq[L[0]] : null, any = !!L.length, foe = L.some(i => A.q[i].fn);
  const B = [['WITH ME', () => hOrder('follow'), q0 && q0.ord === 'follow', !any, 'they come with you: behind on the march, in front when a foe shows'], ['CHARGE', () => { const q = A.q[L.find(i => A.q[i].fn)]; hOrder('charge', q.fx, q.fy, q.foe); }, q0 && q0.ord === 'charge', !foe, 'at whoever is in front of them'],
    ['FLANK <', () => hFlankBtn(-1), false, !foe, 'round their left side in column, then into their rear'], ['FLANK >', () => hFlankBtn(1), false, !foe, 'round their right side in column, then into their rear'], ['FALL BACK', () => hOrder('back'), q0 && q0.ord === 'back', !any, 'out of it, bows first, the blades covering'],
    ['POSTS', () => hOrder('post'), Q0 && Q0.o === 'post', !any, 'home, each squad to its own place in the town'], ['RALLY' + (A.rally > 0 ? ' ' + ceil(A.rally / 60) : ''), hRally, false, A.rally > 0, 'your own voice: the running turn, and the hurt stand up']];
  const F = [['LINE', 'line'], ['WEDGE', 'wedge'], ['RING', 'ring'], ['LOOSE', 'loose']], FT = { line: 'shields in front, pikes behind them, bows well back', wedge: 'a point to break a line with', ring: 'facing out all round, the bows and the hurt inside', loose: 'spread wide: arrows find fewer' };
  // (the bar takes two rows where it must: a narrow window, or where one row would lie over your own vitals, bottom left)
  let w1 = 0; for (const b of B) w1 += textW(b[0]) + 13; let w2 = 0; for (const f of F) w2 += textW(f[0]) + 13; const two = w1 + w2 + 10 > uw - 8 || (!mobileDevice && (uw - w1 - w2 - 12) / 2 < 174), w = min(uw - 4, two ? max(w1, w2) + 4 : w1 + w2 + 12), h = two ? 37 : 21, xc = round((uw - w) / 2), x = !mobileDevice && xc < 174 && w + 176 <= uw ? 174 : xc, y = uh - h - 4;   // (174: clear of your own vitals, bottom left)
  hPlate(c, x, y, w, h, 'card', HUI.gold);
  let bx = x + 4; for (const b of B) { const bw = textW(b[0]) + 10; hBtn(c, bx, y + 4, bw, 14, b[0], b[1], { on: !!b[2], off: !!b[3], tip: [[b[0], HUI.gold], ...wrapText(b[4], 190).map(l => [l, HUI.dim])], why: !any ? 'choose a squad first' : 'there is no foe in front of them' }); bx += bw + 3; }
  if (!two) { c.fillStyle = HUI.br[2]; c.fillRect(bx + 2, y + 5, 1, 12); c.fillStyle = HUI.br[0]; c.fillRect(bx + 3, y + 5, 1, 12); }
  bx = two ? x + 4 : bx + 6; const fy = two ? y + 20 : y + 4;
  for (const f of F) { const bw = textW(f[0]) + 10; hBtn(c, bx, fy, bw, 14, f[0], () => hOrder('form', f[1]), { on: Q0 && Q0.form === f[1], off: !any, col: '#8ff5e6', tip: [['FORM ' + f[0], '#8ff5e6'], ...wrapText(FT[f[1]], 190).map(l => [l, HUI.dim])], why: 'choose a squad first' }); bx += bw + 3; }
  return [x, y, w, h];
}
function hFlankBtn(side) { const A = HARMY; let n = 0; for (const i of hSelList()) { const q = A.q[i]; if (q.fn && hFlank(q, side)) { HS.sq[i].o = 'hold'; q.sally = 0; n++; } } if (n) { sfx('horn', 200); hBark(A.q[hSelList()[0]].units.find(hAlive), fpick(HBARK.flank)); } else sfx('deny'); }

// ---------------- cards and the roll (called by 8-panels.js) ----------------
// the barracks: five ways to arm someone who has no trade
function hCardBarracks(c, tx, ly, tw, key, L) {
  const S = HS, n = S.army.length, cap = hArmyCap(), free = S.folk.filter(f => !f.job && !f.out).length;
  c.drawImage(HUI_IC.sword, tx, ly); drawText(c, 'soldiers ' + n + ' of ' + cap, tx + 11, ly, n < cap ? HUI.text : HUI.bad); { const s = 'idle hands: ' + free, sx = tx + 11 + textW('soldiers ' + n + ' of ' + cap) + 12; c.drawImage(HICON.folk, sx, ly); drawText(c, s, sx + 10, ly, free ? HUI.text : HUI.bad); } ly += 12; let bx = tx; const bw = min(52, floor((tw - 4) / 5) - 2);
  for (const k of HCLS_K) { const C = HCLS[k], why = hTrainWhy(k); c.fillStyle = C.pip; c.fillRect(bx + 2, ly + 15, bw - 4, 1);
    hBtn(c, bx, ly, bw, 14, C.n, () => hTrain(k), { off: !!why, why, tip: [['TRAIN A ' + C.n, HUI.gold, HUI_IC.sword], ...wrapText(C.d, 190).map(l => [l, HUI.paper]), [why || 'trains for ' + C.t + 's of daylight', why ? HUI.bad : HUI.mute]] }); hCostRow(c, C.c, bx + 1, ly + 18, false); bx += bw + 2; }
  return ly + 28;
}
// the roll of soldiers, and the fallen (tabs of the people's ledger)
function hArmyRoll(c, x, y, w, h) {
  const S = HS, rows = max(1, floor((h - 12) / 12)), top = clamp(UI.scroll | 0, 0, max(0, S.army.length - rows)); UI.scroll = top;
  if (!S.army.length) { wrapText(hKindOn('barracks') ? 'Nobody under arms. At the drill yard, anyone with no trade can be trained: walk up to the yard and choose it.' : 'No soldiers, and nowhere to make them. A drill yard needs a campfire.', w - 20).forEach((l, i) => drawText(c, l, x + 10, y + 4 + i * 10, '#b9bdd0')); return; }
  S.army.slice(top, top + rows).forEach((a, i) => {
    const yy = y + i * 12, u = a.u, k = hAbed(a) ? 0 : u && hAlive(u) ? u.hp / u.maxhp : a.hp; if (i & 1) { c.fillStyle = 'rgba(255,236,200,.035)'; c.fillRect(x + 6, yy - 2, w - 12, 12); }
    c.fillStyle = HCLS[a.c].pip; c.fillRect(x + 9, yy, 2, 7); drawText(c, a.n, x + 14, yy, HUI.gold); drawText(c, HRANK[hRankOf(a)].toLowerCase() + ' ' + HCLS[a.c].n.toLowerCase(), x + 66, yy, HCLS[a.c].pip);
    drawText(c, a.dn ? 'DOWN' : a.w > 0 ? 'wounded' : a.tr > 0 ? 'training ' + ceil(a.tr / 60) + 's' : a.aw ? 'away' : a.k + (a.k === 1 ? ' kill' : ' kills'), x + 150, yy, hAbed(a) ? HUI.bad : a.tr > 0 ? '#8ff5e6' : HUI.dim); hBar(c, x + 204, yy + 2, 26, 3, k, k < .35 ? '#ff6b6b' : '#7ddc6f', { dark: '#3a6a35' });
    for (let s = 0; s < 3; s++) hBtn(c, x + w - 78 + s * 16, yy - 2, 15, 11, HSQ[s].n, () => { if (a.aw) { sfx('deny'); return; } a.sq = s; sfx('ui'); hDirty(); }, { on: a.sq === s, col: HSQ[s].col, tag: 'btn:' + HSQ[s].n });
    hBtn(c, x + w - 28, yy - 2, 20, 11, 'OUT', () => hDismiss(a), { danger: 1, tip: [['SEND ' + a.n.toUpperCase() + ' HOME', HUI.bad], ['they lay down arms and go back to the work of the town', HUI.dim]] });
  });
}
function hFallenRoll(c, x, y, w, h) {
  const F = HS.fallen, rows = max(1, floor((h - 12) / 11)), top = clamp(UI.scroll | 0, 0, max(0, F.length - rows)); UI.scroll = top;
  if (!F.length) { drawText(c, 'No names are cut into the hearth stones. Keep it so.', x + 10, y + 4, '#b9bdd0'); return; }
  F.slice().reverse().slice(top, top + rows).forEach((q, i) => { const yy = y + i * 11; drawText(c, q[0], x + 9, yy, '#e9dcc0'); drawText(c, HCLS[q[1]].n.toLowerCase(), x + 70, yy, '#8b8fa3'); drawText(c, 'day ' + q[2] + ', ' + q[3], x + 110, yy, '#b9bdd0'); });
}
// the looks of the five arms in the three squads' colours (SK 28 to 42): helm or hood, coat, and the squad's colour at the throat
function hArmyLooks() {
  const skinT = ['#e9b999', '#c98a64', '#d9a682', '#a87050'];
  const heads = { blade: ['..mmm..', '.mmmmm.', 'mmMMMmm', '.msmys.', '.sssss.', '..sss..'], pike: ['..mmm..', '.mmmmm.', 'MMMMMMM', '.sssys.', '.sssss.', '..sss..'], bow: ['..ggg..', '.ggggg.', 'ggsssg.', 'gsssys.', 'ggssss.', '.g.ss..'], axe: ['.m...m.', '.mmmmm.', 'mmMmMmm', '.mssys.', '.sbbbs.', '..bbb..'], scout: ['..ggg..', '.ggggg.', 'gggggg.', 'ggssys.', '.gssss.', '..gss..'] };
  HCLS_K.forEach((k, ci) => HSQ.slice(0, 3).forEach((q, si) => {
    const sk = skinT[(ci + si) % 4], pal = k === 'bow' ? { g: '#3f5a3a', s: sk, y: '#1d131b' } : k === 'scout' ? { g: '#4a4a52', s: sk, y: '#1d131b' } : { m: '#8b8fa5', M: '#bfc3d6', s: sk, y: '#1d131b', b: '#5a3a22' };
    const torso = k === 'blade' ? { C: '#7c8094', c: '#a4a8bc', d: '#565a6c', e: q.col, b: '#3d2a1e' } : k === 'pike' ? { C: '#7a5a3a', c: '#96724c', d: '#5a4028', e: q.col, b: '#2a2019' } : k === 'bow' ? { C: '#4f6a45', c: '#688a5c', d: '#3a5033', e: q.col, b: '#4a3220' } : k === 'axe' ? { C: '#5a3a2a', c: '#7a5238', d: '#3a2418', e: q.col, b: '#8b8fa5' } : { C: '#4a4a52', c: '#62626c', d: '#33333a', e: q.col, b: '#2a2019' };
    const limbs = k === 'blade' ? LIMBS('#565a6c', '#3f4252', '#2a2019', '#8b8fa5', '#6a6e82', sk, '#a87050') : k === 'pike' ? LIMBS('#5a4a3a', '#42362a', '#231c16', '#96724c', '#7a5a3a', sk, '#a87050') : k === 'bow' ? LIMBS('#4a4234', '#352f25', '#231c16', '#688a5c', '#4f6a45', sk, '#a87050') : k === 'axe' ? LIMBS('#4a3a30', '#352a22', '#1d1612', sk, '#a87050', sk, '#a87050') : LIMBS('#3a3a42', '#2a2a30', '#17171c', '#62626c', '#4a4a52', sk, '#a87050');
    SK[28 + ci * 3 + si] = folk(heads[k], pal, -3, -6, torso, limbs, [q.col, q.dk]);
  }));
  // an emberkin: all flame, with two dark eyes
  HKSK = SK.length; SK[HKSK] = folk(['..y.y..', '.yyoy..', 'yoooooy', '.okoko.', '.ooooo.', '..ooo..'], { y: '#ffd35a', o: '#ff8a3d', k: '#3a1408' }, -3, -6, { C: '#c2501c', c: '#ff8a3d', d: '#7a2a10', e: '#ffd35a', b: '#3a1408' }, LIMBS('#c2501c', '#8a3212', '#3a1408', '#ff8a3d', '#c2501c', '#ffd35a', '#ff8a3d'), ['#ffd35a', '#ff7a2a']);
}

// ---------------- emberkin: companions kindled from the hearth ----------------
// A handful of the hearth's own fire, given a shape. It keeps to your heel anywhere in the country, fights beside you
// with knives of flame, lights the dark around it, and needs no bed and no bread. Put out, it is gone, and another can
// be kindled for ember. The fire keeps two alive at a CAMPFIRE, three at a BEACON, four once it is THE UNDYING FIRE.
const HKIN_N = ['Cinder', 'Flick', 'Soot', 'Glim', 'Brand', 'Wick', 'Smoulder', 'Kindle', 'Spark', 'Char'], HKIN_COST = [0, 0, 0, 6];
let HKSK = 43;
const hKinCap = () => HS.fire < 2 ? 0 : 1 + floor(HS.fire / 2);
function hKinWhy() { if (HS.fire < 2) return 'needs a CAMPFIRE'; if (HS.low) return 'the fire burns too low'; if (HS.kin.length >= hKinCap()) return 'this fire can keep ' + hKinCap() + ' alive'; const lack = hLack(HKIN_COST); return lack ? 'not enough ' + lack : ''; }
function hKindle() {
  if (hKinWhy()) { sfx('deny'); return false; } hPay(HKIN_COST); const used = HS.kin.map(k => k.n); let n = fpick(HKIN_N), t = 0; while (used.includes(n) && t++ < 40) n = fpick(HKIN_N);
  HS.kin.push({ id: ++HS.aid, n, hp: 1, u: null, born: 1 }); hSay(n + ' steps out of the fire.', '#ffb04a'); sfx('fire', 0); sfx('shrine', 0); G.flash = .3; G.flashCol = '255,170,80';
  if (!HS.told.kin) { HS.told.kin = 1; say('An emberkin: a little of your own fire, on two legs. It goes where you go, and fights what you fight.'); }
  hDirty(); return true;
}
function hKinTick() {
  const S = HS, c = HU.cmd, lv = S.fire; if (!c) return; let i = 0;
  for (const k of S.kin.slice()) {
    let u = k.u; i++; if (u && u.gone) u = k.u = null;
    if (u && u.dead) { if (!k.out) { k.out = 1; hSay(k.n + ' has gone out. The hearth can kindle another.', '#ff9a8a'); hFx('burst', u.x, u.y - 6, { life: 20 }); sfx('fire', 0); G.dirty = true; u.gone = true; const j = S.kin.indexOf(k); if (j >= 0) S.kin.splice(j, 1); } continue; }
    if (!u) { const born = k.born; k.born = 0; u = k.u = hUnit({ team: 0, x: born ? hMid() : c.x - 12 * i, y: born ? HPLAN.fire + 8 : c.y + 6, man: 1, kit: 'knife', spd: 1.56, nerve: 999, light: 1, torch: 34, brain: hHeelBrain, heel: i, kin: k, name: k.n, blood: '#ff8a3d', look: hLookMan(SK[HKSK], hItem('flint_daggers'), null, { kit: 'sword', k: .86 }) }); u.klv = -1; }
    if (u.klv !== lv) { const r = u.klv < 0 ? k.hp : u.hp / u.maxhp; u.klv = lv; u.maxhp = 50 + 12 * lv; u.hp = max(1, round(u.maxhp * r)); u.dm = 1.5 + .16 * lv; u.skill = min(.9, .55 + .05 * lv); }
    if (HU.t % 34 === 0 && u.hp < u.maxhp) u.hp = min(u.maxhp, u.hp + (hypot(u.x - hMid(), u.y - HPLAN.fire) < 100 ? 4 : 1));   // (it mends itself, a spark at a time; by the hearth much faster)
  }
}
// at the warden's heel: an emberkin, or a beast kept close. It goes for whatever comes near you, and comes back
function hHeelBrain(u) {
  const c = HU.cmd; if (!c || c.st === 'down') { u.tgt = null; return; } let t = u.tgt;
  if ((HU.t + u.id) % 10 === 0 || (t && !hAlive(t))) { t = hAlive(c.hurtBy) && HU.t - (c.hurtT | 0) < 240 ? c.hurtBy : hFoeNear(c, 130, (o, d) => d + hDist(u, o) * .5 - (o === u.tgt ? 20 : 0) + (o.flee > 0 ? 60 : 0)); if (t && (t.calm || hDist(c, t) > 200)) t = null; u.tgt = t; }
  if (t) { hFight(u, t, false); return; }
  const a = c.ang + PI + ((u.heel | 0) - 1.5) * .7, open = hOpenLine(c.x, c.y, c.x + cos(a) * 20, c.y + sin(a) * 15, 0), x = open ? c.x + cos(a) * 20 : c.x, y = open ? c.y + sin(a) * 15 : c.y, d = hypot(x - u.x, y - u.y);
  if (d > 460) { u.x = u.px = c.x - cos(c.ang) * 14; u.y = u.py = c.y - sin(c.ang) * 14; u.path = null; } else if (d > 6) hWalkTo(u, x, y, d > 70 ? 1.3 : d > 24 ? 1.1 : .8);
}
