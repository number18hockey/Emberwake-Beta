// ============================================================
//  THE HEARTH: its soldiers.
//  A soldier is one of the townsfolk who took up arms at the barracks: the same name, the same face. While you are near,
//  each one is a real fighter in the world (the same body and the same fighting as you and the Hollow Ones: 07-fighters),
//  and this file is what they think with:
//    a squad (I, II, III) has an order; the order gives every soldier a place to stand, by what they carry:
//        blades in front, pikes a step behind them reaching past, bows well back
//    from that place each picks whom to fight: blades spread over what comes, pikes help the blade in front of them,
//        bows all loose at the weakest (or the one you mark), and nobody leaves the line to chase
//    a soldier who is badly hurt steps behind the line, mends, and comes back; a squad that loses heart runs for the fire
//    shields go up when arrows come in; whoever is shot at from out of reach goes for the one shooting; when you are
//    badly hurt the nearest blades put themselves between you and what is on you; a squad told to fall back goes
//    bows first, with the blades covering
//  A soldier who goes down is not dead yet: they lie where they fell for a few breaths (a.dn). Hold that ground, or
//  get to them yourself and carry them out (F), and they live; leave them under the enemy's feet and most do not.
//  The orders (hold Z in the street; choose a squad on the plan from above):
//    post    at the lamps, each at their own place: the town's guard          follow  with you, in front of you when a foe shows
//    hold    a line where you point: nothing draws them off it                charge  forward the way you point until they meet something
//    back    out of the fight, to the fire
//  HS.army  [{ id, n name, sk look, c class, xp, hp 0..1, sq squad, tr training left (ticks), k kills, w wounded (ticks), dn down where they fell }]
//  HS.sq    [{ o order, x, dir }] x 3            HS.fallen  [[name, class, day, where]]
// ============================================================
const HCLS = {
  blade: { n: 'BLADE', d: 'Sword and shield: the front of the line. They take the blow so the others need not.', wid: ['copper_shortsword', 'bronze_sword', 'iron_sword', 'steel_sword'], off: 'shield', hp: 96, dm: .62, c: [8, 0, 5], t: 55, rank: 0 },
  pike: { n: 'PIKE', d: 'A long spear from the second rank: it reaches past the shields.', wid: ['flint_spear', 'bronze_spear', 'iron_spear', 'steel_halberd'], hp: 78, dm: .7, c: [12, 0, 3], t: 50, rank: 1 },
  bow: { n: 'BOW', d: 'An archer. Stands well back, looses at the weakest, and gives ground to a blade.', wid: ['wood_shortbow', 'wood_longbow', 'bone_recurve', 'glass_longbow'], hp: 58, dm: .8, c: [14, 0, 1], t: 50, rank: 3 }
};
const HCLS_K = ['blade', 'pike', 'bow'];
const HRANK = ['RECRUIT', 'SOLDIER', 'VETERAN', 'CHAMPION'], HRANK_XP = [0, 3, 10, 26];
const HSQ = [{ n: 'I', col: '#e2483b', dk: '#8f2f36' }, { n: 'II', col: '#5aa9e6', dk: '#2f5f8f' }, { n: 'III', col: '#ffd35a', dk: '#b8860b' }];
const HORD = { post: 'AT THEIR POSTS', follow: 'WITH YOU', hold: 'HOLDING', charge: 'CHARGING', back: 'FALLING BACK' };
const HBARK = {
  follow: ['With you.', 'On your heel.', 'Lead on.'], hold: ['Holding here.', 'Not one step back.', 'Shields set.'], charge: ['Forward!', 'At them!', 'For the fire!'],
  back: ['Falling back!', 'To the fire!'], post: ['To our posts.', 'Back to the lamps.'], focus: ['That one. Aye.', 'Marked.'], rally: ['For the fire!', 'Stand with the warden!', 'Hold fast!'],
  kill: ['Down!', 'One less.', 'Next!'], hit: ['I am hit!', 'Cover me!', 'Stepping back!'], rest: ['Back in the line.', 'I can stand.'], down: ['Close the gap!', 'Hold the line!'],
  guard: ['Shield the warden!', 'To the warden!', 'Stand over them!'], arrows: ['Shields!', 'Arrows!'], bound: ['Thank you, warden.', 'That will hold.', 'I can fight.'], cheer: ['Hearthhold!', 'The fire holds!', 'We held!']
};
const HDOWN_T = 540;   // how long a fallen soldier's fate hangs: nine seconds
// what is on screen and in the air now (never saved): the squads as they stand, the command wheel, who is on whom
const HARMY = { sq: [], sel: 7, wheel: null, psel: -1, place: -1, rally: 0, t: 0, tc: new Map(), tab: 0 };
const hNewRun = () => ({ n: 0, cx: 0, td: 0, fd: 1, foes: [], mor: .8, mark: null, broke: 0, ct: 0, guard: null, guardT: 0, backT: -999, arrT: 0 });
SFX.horn = () => { tone('sawtooth', 147, 196, .5, .07); tone('sawtooth', 196, 262, .8, .06, .22); };
SFX.drum = () => { noise(.12, .3, 90, 60, 1.2, 'lowpass'); noise(.1, .22, 90, 60, 1.2, 'lowpass', .18); };

// ---------------- kept with the town ----------------
function hArmyBlank() { return { army: [], fallen: [], sq: [0, 1, 2].map(() => ({ o: 'post', x: 0, dir: 1 })), aid: 0, kin: [], party: [], pid: 0 }; }
function hArmyLoad(S, d) {
  Object.assign(HARMY, { sq: [hNewRun(), hNewRun(), hNewRun()], sel: 7, wheel: null, psel: -1, place: -1, rally: 0, t: 0, tab: 0 }); HARMY.tc.clear();
  if (!S || !d) return;
  if (Array.isArray(d.army)) for (const q of d.army.slice(0, 40)) { if (!Array.isArray(q) || !HCLS[q[2]]) continue; S.army.push({ id: ++S.aid, n: String(q[0]).slice(0, 12), sk: q[1] | 0, c: q[2], xp: max(0, num(q[3], 0)), hp: clamp(num(q[4], 1), .05, 1), sq: clamp(q[5] | 0, 0, 2), tr: max(0, q[6] | 0), k: max(0, q[7] | 0), w: max(0, q[8] | 0), f: null, rest: 0 }); }
  if (Array.isArray(d.fallen)) S.fallen = d.fallen.filter(q => Array.isArray(q)).slice(-40).map(q => [String(q[0]).slice(0, 12), HCLS[q[1]] ? q[1] : 'blade', q[2] | 0, String(q[3] || '').slice(0, 40)]);
  if (Array.isArray(d.kin)) for (const q of d.kin.slice(0, 6)) if (Array.isArray(q) && typeof q[0] === 'string') S.kin.push({ id: ++S.aid, n: q[0].slice(0, 12), hp: clamp(num(q[1], 1), .05, 1), f: null });
  if (Array.isArray(d.sq)) d.sq.slice(0, 3).forEach((q, i) => { if (q && HORD[q.o]) S.sq[i] = { o: q.o === 'charge' ? 'hold' : q.o, x: num(q.x, 0), dir: q.dir < 0 ? -1 : 1 }; });
}
function hArmySave() { const S = HS; return { army: S.army.map(a => [a.n, a.sk, a.c, r1(a.xp), a.dn ? .1 : r2(a.f && !a.f.dead ? a.f.hp / a.f.maxhp : a.hp), a.sq, a.tr | 0, a.k | 0, a.dn ? 14000 : a.w | 0]), fallen: S.fallen, sq: S.sq.map(q => ({ o: q.o, x: round(q.x), dir: q.dir })), kin: S.kin.filter(k => !k.out).map(k => [k.n, r2(k.f && !k.f.dead ? k.f.hp / k.f.maxhp : k.hp)]) }; }

// ---------------- who they are ----------------
const hRankOf = a => { let r = 0; for (let i = 1; i < 4; i++) if (a.xp >= HRANK_XP[i]) r = i; return r; };
const hForgeLv = () => { const k = hKindOn('forge'); return k ? HS.lots[k].lv : 0; };
const hFit = a => a.tr <= 0 && !(a.w > 0) && !(a.aw > 0) && !a.dn;
const hAbed = a => a.w > 0 || !!a.dn;   // out of it: abed, or lying where they fell
function hArmyCap() { let n = 0; for (const k in HS.lots) { const L = HS.lots[k]; if (L.k === 'barracks' && L.lv > 0) n += hDef(L).troops; } return n; }
function hTrainWhy(cls) {
  const C = HCLS[cls]; if (!hKindOn('barracks')) return 'needs a drill yard'; if (HS.army.length >= hArmyCap()) return 'no room: a bigger barracks holds more';
  if (!HS.folk.some(f => !f.job && !f.out && !f.party)) return 'nobody is free: it takes someone with no trade'; const lack = hLack(C.c); return lack ? 'not enough ' + lack : '';
}
function hTrain(cls) {
  if (hTrainWhy(cls)) { sfx('deny'); return false; } const C = HCLS[cls], F = HS.folk, f = F.find(q => !q.job && !q.out && !q.party && !q.in) || F.find(q => !q.job && !q.out && !q.party);
  F.splice(F.indexOf(f), 1); hPay(C.c);
  HS.army.push({ id: HS.aid = (HS.aid | 0) + 1, n: f.n, sk: f.sk, c: cls, xp: 0, hp: 1, sq: 0, tr: C.t * 60, k: 0, w: 0, f: null, rest: 0 });
  hSay(f.n + ' takes up the ' + (cls === 'blade' ? 'sword' : cls === 'pike' ? 'pike' : 'bow') + '. Training at the yard.', '#8ff5e6'); hAssign(); hDirty(); sfx('craft', 0); return true;
}
// a soldier is let go: back to the town, with no trade
function hDismiss(a) {
  const S = HS, i = S.army.indexOf(a); if (i < 0) return; if (a.dn) { sfx('deny'); return; } S.army.splice(i, 1); if (a.f) a.f.gone = true;
  const f = hFolkNew(a.n, a.sk, null); if (a.f) { f.x = f.px = clamp(a.f.x, hMid() - hTownHalf(), hMid() + hTownHalf()); } S.folk.push(f); hSay(a.n + ' has laid down arms.'); hAssign(); hDirty(); sfx('ui');
}
function hSoldierStats(a, f) {
  const C = HCLS[a.c], r = hRankOf(a), wid = C.wid[min(3, hForgeLv())], mh = round(C.hp * (1 + .16 * r)), k = f.maxhp ? f.hp / f.maxhp : a.hp;
  f.wid = IT[wid] ? wid : 'copper_shortsword'; f.maxhp = mh; f.hp = max(1, round(mh * k)); f.dmgMul = C.dm * (1 + .09 * r) * (hKindOn('tavern') ? 1.05 : 1); f.ai.skill = min(.9, .46 + .12 * r); f.skin = 28 + HCLS_K.indexOf(a.c) * 3 + a.sq; f.hGear = hForgeLv() * 4 + r;
}
function hSoldierMake(a, x, y) {
  const f = newFighter(x, y === undefined ? hGround() - 21 : y, { name: a.n, team: 'p', ai: newBrain(.4), offhand: HCLS[a.c].off || null, arms: [], soldier: a, hp: 0, maxhp: 0, lastHp: 0, hQuiet: 1 });
  hSoldierStats(a, f); f.lastHp = f.hp; while (boxHits(f.x, f.y, f.w, f.h)) f.y -= T; f.py = f.y; f.ai.atkCd = 30; f.face = x < hMid() ? -1 : 1; G.fighters.push(f); a.f = f; a.rest = 0; return f;
}
// where each stands when the order is only to keep the town: blades and pikes at the two lamps, bows a little inside them
// a soldier's post: at one lamp or the other in turn; when the horn sounds, everyone to the road it sounded from
// (a watchtower that has seen both roads full keeps them split)
function hPostX(a) {
  const i = HS.army.indexOf(a), half = hTownHalf(), R = HS.raid, one = R && (R.k !== 'pincer' || !hKindOn('tower')) ? R.side : 0, sg = one || (i & 1 ? 1 : -1), k = one ? i : i >> 1;
  // (behind a standing gate they stand back from it, out of reach of what is hacking at the other side)
  const back = hGateOf(sg).lv && hGateOf(sg).hp > 0 ? 30 : 0;
  return hMid() + sg * max(26, a.c === 'bow' ? half - 46 - k * 6 : half - 16 - back - k * 6);
}
function hDrillX(a) { const k = hKindOn('barracks'), i = HS.army.indexOf(a); return k ? hLotPx(hKeyI(k)) - 20 + (i % 5) * 10 : hMid() + 40; }
const hWhere = x => { const d = x - hMid(), h = hTownHalf(); return abs(d) < 50 ? 'by the fire' : abs(d) < h - 30 ? 'in the street' : abs(d) < h + 60 ? 'at the ' + (d < 0 ? 'west' : 'east') + ' lamp' : 'out on the ' + (d < 0 ? 'west' : 'east') + ' road'; };
function hBark(f, text, col) { if (!f || !G.p) return; if (hearthOver()) { if (TOWN.pops.length < 24) TOWN.pops.push({ x: f.x + 3, y: HPLAN.walk - 34, text, col: col || '#fff1a8', t: 0 }); } else if (abs(f.x - G.p.x) < 420) numPop(f.x + 3, f.y - 10, text, col || '#fff1a8', .9); }
const hSquadMen = i => HS.army.filter(a => a.sq === i && a.f && !a.f.dead && a.tr <= 0);

// ---------------- one tick of the army ----------------
function hArmyTick() {
  const S = HS, p = G.p, A = HARMY; if (!S || !p) return; A.t++; if (A.rally > 0) A.rally--;
  if (A.wheel) { const W = A.wheel, shut = p.dead || UI.open || G.dialog || TOWN.view !== 'walk';
    if (W.tap) { if (shut || ++W.t > 900) A.wheel = null; else G.slowT = max(G.slowT, 2); }
    else if (!keys.KeyZ || shut) hWheelClose(!!keys.KeyZ); else { W.t++; G.slowT = max(G.slowT, 2); } }
  const tc = A.tc; tc.clear();
  for (const a of S.army.slice()) {
    if (a.dn) { hDownTick(a); continue; }
    if (a.w > 0) { if (a.f) { a.f.gone = true; a.f = null; } if (--a.w <= 0) { a.hp = .6; hSay(a.n + ' is on their feet again.', '#7ddc6f'); } continue; }
    if (a.aw > 0) { if (a.f) { a.hp = a.f.dead ? .3 : a.f.hp / a.f.maxhp; a.f.gone = true; a.f = null; } if (--a.aw <= 0) a.xp += .5; continue; }   // (out on the road with a party)
    if (a.tr > 0 && G.dn > .3 && --a.tr <= 0) { a.tr = 0; hSay(a.n + ' has finished training: a ' + HCLS[a.c].n.toLowerCase() + ' of squad ' + HSQ[a.sq].n + '.', '#ffd35a'); sfx('quest', 0); G.dirty = true; }
    let f = a.f; if (f && (f.gone || !G.fighters.includes(f))) f = a.f = null;
    const Q = S.sq[a.sq], follow = Q.o === 'follow' && a.tr <= 0 && !p.dead && !DIM;
    if (!f) {
      if (p.dead || DIM) continue; const x = follow ? p.x - (p.face || 1) * (18 + (a.id % 5) * 6) : a.tr > 0 ? hDrillX(a) : hPostX(a);
      if (!chunkReadyAt(floor(x / T)) || abs(x - p.x) > 900) continue;
      f = hSoldierMake(a, x, follow && !hAtHome(p.x + 3) ? p.y : undefined);
    }
    if (f.dead) { if (!f.downed) { f.downed = 1; hSoldierDown(a, f); } continue; }
    const dp = abs(f.x - p.x);
    if (follow && (dp > 440 || !chunkReadyAt(floor(f.x / T)) || f.y > p.y + 260)) hWhistle(f);
    else if (!follow && (dp > 1150 || !chunkReadyAt(floor(f.x / T)))) { a.hp = f.hp / f.maxhp; f.gone = true; a.f = null; continue; }
    if (f.hGear !== hForgeLv() * 4 + hRankOf(a) || f.skin !== 28 + HCLS_K.indexOf(a.c) * 3 + a.sq) hSoldierStats(a, f);
    // (in a raid a standing gate is shut to those posted behind it: whatever would carry one of them out, a lunge or a roll, stops at the bars)
    if ((Q.o === 'post' || Q.o === 'hold') && S.raid && S.raid.st === 'on') { const sd = f.x + 3 < hMid() ? -1 : 1, g = hGateOf(sd), gx = hGateX(sd), u = (f.x + 3 - gx) * sd; if (g.lv > 0 && g.hp > 0 && u > -9 && u < 16 && (Q.o === 'post' || (Q.x - gx) * sd < -10)) { f.x = gx - sd * 9 - 3; if (f.vx * sd > 0) f.vx = 0; } }
    // what they brought down
    const t = f.ai.tgt; if (t) { if (!t.dead) tc.set(t, (tc.get(t) | 0) + 1); else if (f.ai.cred !== t) { f.ai.cred = t; if (abs(t.x - f.x) < (a.c === 'bow' ? 340 : 110)) hCredit(a, f, t); } }
  }
  hKinTick();
  for (let i = 0; i < 3; i++) hSquadTick(i);
}
function hCredit(a, f, t) {
  const r0 = hRankOf(a); a.k++; a.xp += t.fighter ? 2 : t.maxhp > 60 ? 1.5 : 1; const r = hRankOf(a), R = HARMY.sq[a.sq]; R.mor = min(1, R.mor + .05);
  if (Math.random() < .4) hBark(f, fpick(HBARK.kill));
  if (r > r0) { hSoldierStats(a, f); f.hp = f.maxhp; hRaidNote('prom', a.n); hSay(a.n + ' has earned it: ' + HRANK[r].toLowerCase() + '.', '#ffd35a'); hBark(f, HRANK[r] + '!', '#ffd35a'); burst(f.x + 3, f.y + 6, 14, ['#ffd35a', '#fff1a8'], 1.6, 30, { glow: 1, g: -.02 }); sfx('newmove', 0); }
  G.dirty = true;
}
// down: not dead yet. They lie where they fell while the fight goes on over them; what happens next is yours to change
function hSoldierDown(a, f) {
  const R = HARMY.sq[a.sq], where = hWhere(f.x + 3); R.mor = max(0, R.mor - .16); a.dn = { x: f.x + 3, y: f.y + f.h, t: HDOWN_T, where }; a.rest = 0; hRaidNote('down', a.n);
  hSay(a.n + ' is down ' + where + '!', '#ff9a8a');
  for (const b of hSquadMen(a.sq)) if (b !== a && abs(b.f.x - f.x) < 120) { hBark(b.f, Math.random() < .5 ? a.n + ' is down!' : fpick(HBARK.down), '#ff9a8a'); break; }
  if (!HS.told.down) { HS.told.down = 1; say('A soldier down is not a soldier dead. Hold the ground they lie on, or reach them and carry them out (F), and they will live.'); }
  G.dirty = true;
}
// who stands over a fallen soldier: [friends, foes] within a few paces
function hDownOdds(D) {
  const p = G.p; let fr = !p.dead && abs(p.x + 3 - D.x) < 70 ? 1 : 0, fo = 0;
  for (const f of G.fighters) { if (f === p || f.dead || f.gone || f.noHit || abs(f.x + 3 - D.x) > 70) continue; if (f.team === 'p') fr++; else if (!f.flee) fo++; }
  for (const e of G.enemies) if (!e.dead && e.type !== 'dummy' && abs(e.x + e.w / 2 - D.x) < 60 && abs(e.y - D.y) < 60) fo++;
  return [fr, fo];
}
function hDownTick(a) {
  const D = a.dn, f = a.f; if (f && (f.gone || !G.fighters.includes(f))) a.f = null; else if (f && f.dead) { if (f.deadT > 50) f.deadT = 50; D.x = f.x + 3; D.y = f.y + f.h; }   // (the body stays where it comes to rest until this is settled, and the mark stays over it)
  if (--D.t > 0 && !(DIM || G.p.dead || abs(G.p.x + 3 - D.x) > 1200)) return;
  const [fr, fo] = hDownOdds(D), healer = !!hKindOn('healer');
  hDownEnd(a, Math.random() < clamp((healer ? .8 : .5) + (fr && !fo ? .25 : 0) - (fo && !fr ? .3 : 0) + (fr > fo ? .1 : 0), .08, .97), false);
}
// settled: carried home (to bed a good while), or a name on the hearth stones
function hDownEnd(a, saved, byYou) {
  const S = HS, D = a.dn; if (!D) return; a.dn = null; const healer = !!hKindOn('healer');
  if (a.f) { if (saved) { a.f.gone = true; if (!hearthOver() && abs(D.x - G.p.x) < 420) dust(D.x, D.y, 8); } a.f = null; }
  if (saved) { a.w = (healer ? 1 : 2) * 14000; a.hp = .1; hRaidNote('saved', a.n); hSay(byYou ? 'You carry ' + a.n + ' out of the fight. They will live.' : a.n + ' is carried home alive.', byYou ? '#7ddc6f' : '#ff9a8a'); }
  else { const i = S.army.indexOf(a); if (i >= 0) S.army.splice(i, 1); S.fallen.push([a.n, a.c, hTownDay(), D.where]); if (S.fallen.length > 40) S.fallen.shift(); hRaidNote('fell', a.n); hSay(a.n + ' died ' + D.where + '.', '#ff6b6b'); for (const q of HARMY.sq) q.mor = max(0, q.mor - .05); }
  G.dirty = true;
}
// you reach a fallen soldier and get them out
function hCarry(a) {
  if (!a.dn) return; const R = HARMY.sq[a.sq], D = a.dn; R.mor = min(1, R.mor + .12); sfx('heal', 0); numPop(D.x, D.y - 26, 'SAVED', '#7ddc6f', 1.1); burst(D.x, D.y - 8, 12, ['#7ddc6f', '#c9fff6'], 1.6, 30, { glow: 1, g: -.02 });
  for (const b of hSquadMen(a.sq)) if (abs(b.f.x + 3 - D.x) < 160) { hBark(b.f, 'The warden has ' + a.n + '!', '#7ddc6f'); break; }
  hDownEnd(a, true, true);
}
// you bind a hurt soldier's wounds: they are fit to stand in the line again (each needs a while before it helps twice)
const hBindable = a => a.f && !a.f.dead && !a.dn && a.tr <= 0 && a.f.hp < a.f.maxhp * .7 && G.time >= (a.bindT | 0);
function hBind(a) {
  const f = a.f; if (!hBindable(a)) { sfx('deny'); return false; } f.hp = min(f.maxhp, f.hp + round(f.maxhp * .45)); f.lastHp = f.hp; a.rest = 0; a.bindT = G.time + 1500;
  sfx('heal', 0); numPop(f.x + 3, f.y - 10, '+' + round(f.maxhp * .45), '#7ddc6f'); burst(f.x + 3, f.y + 8, 10, ['#7ddc6f', '#c9fff6'], 1.4, 28, { glow: 1, g: -.02 }); hBark(f, fpick(HBARK.bound), '#7ddc6f'); HARMY.sq[a.sq].mor = min(1, HARMY.sq[a.sq].mor + .04); return true;
}
function hWhistle(f) {
  const p = G.p; f.x = f.px = p.x - (p.face || 1) * (16 + ((f.soldier || f.kin).id % 4) * 7); f.y = f.py = p.y; f.vx = f.vy = 0; while (boxHits(f.x, f.y, f.w, f.h)) { f.y -= T; f.py = f.y; }
  for (const s of f.scarf) { s.x = s.ox = f.x + 3; s.y = s.oy = f.y + 5; } if (f.ai.nav) f.ai.nav.n = 0; dust(f.x + 3, f.y + f.h, 6);
}
// a squad, once a tick: where it is, what is in front of it, how its heart is, and a charge moving
function hSquadTick(i) {
  const S = HS, Q = S.sq[i], R = HARMY.sq[i], p = G.p, men = hSquadMen(i); R.n = men.length;
  if (!men.length) { R.foes.length = 0; R.td = 0; R.mark = null; if (Q.o === 'charge' || Q.o === 'back') Q.o = 'post'; return; }
  let cx = 0; const cnt = { blade: 0, pike: 0, bow: 0 }; for (const a of men) { cx += a.f.x + 3; a.slotK = cnt[a.c]++; } cx /= men.length; R.cx = cx;
  if (abs(p.vx) > .7 && p.hurtT <= 0 && p.state !== 'dodge') R.fd = sign(p.vx);
  const ax = Q.o === 'follow' ? p.x + 3 : Q.o === 'hold' || Q.o === 'charge' ? Q.x : Q.o === 'back' ? hMid() : cx;
  if ((HARMY.t + i * 2) % 5 === 0) {
    const out = R.foes; out.length = 0; let near = null, nd = 1e9; const y0 = men[0].f.y, wide = Q.o === 'post' ? 1e9 : 340;
    for (const e of foesOf(men[0].f)) { if (e.dead || e.noHit || e.root || e.type === 'dummy' || !(e.hp > 0)) continue; const ex = e.x + e.w / 2, d = abs(ex - ax); if (d > wide || abs(e.y - y0) > 170) continue; out.push(e); if (d < nd) { nd = d; near = e; } }
    R.td = near && Q.o !== 'post' ? sign(near.x + near.w / 2 - ax) || R.td || 1 : 0;
    if (R.mark && (R.mark.dead || R.mark.gone || !(R.mark.hp > 0))) R.mark = null;
    // you, badly hurt, with something on you: the nearest blades make it theirs
    R.guard = null; if (R.guardT > 0) R.guardT -= 5;
    if (!p.dead && p.hp < p.maxhp * .4 && abs(p.x + 3 - cx) < 230) { let gd = 74; for (const e of out) { const d = abs(e.x + e.w / 2 - (p.x + 3)); if (d < gd && abs(e.y - p.y) < 60) { gd = d; R.guard = e; } }
      if (R.guard && R.guardT <= 0) { R.guardT = 600; const b = men.find(a => a.c === 'blade') || men[0]; hBark(b.f, fpick(HBARK.guard), '#ffd35a'); } }
    // heart: it rises near you and with every foe that falls; it sinks when friends fall, and when they are badly outnumbered
    const cmd = !p.dead && abs(p.x + 3 - cx) < 180, odds = out.length > men.length * 2 + 1;
    R.mor = clamp(R.mor + (cmd ? .012 : .004) + (hKindOn('tavern') ? .003 : 0) - (odds ? .02 : 0), 0, 1);
    if (R.mor < .2 && !R.broke && out.length && Q.o !== 'back') { R.broke = 1; Q.o = 'back'; R.backT = HARMY.t; hSay('Squad ' + HSQ[i].n + ' has broken. They are running for the fire.', '#ff6b6b'); hBark(men[0].f, 'Fall back!', '#ff9a8a'); sfx('deny', 0); }
    if (R.broke && R.mor > .5) R.broke = 0;
  }
  if (Q.o === 'charge') {
    R.ct++; const front = R.foes.some(e => { const d = (e.x + e.w / 2 - Q.x) * Q.dir; return d > -30 && d < 54; });
    if (!front) Q.x += Q.dir * 1.15;
    if (abs(Q.x - Q.x0) > 560 || !chunkReadyAt(floor((Q.x + Q.dir * 40) / T)) || (R.ct > 240 && !R.foes.length)) { Q.o = 'hold'; hBark(men[0].f, 'Ground taken.'); }
  } else if (Q.o === 'back' && !R.foes.length && men.every(a => abs(a.f.x - hMid()) < 90)) { Q.o = 'post'; R.broke = 0; }
}

// ---------------- where a soldier stands, whom they fight, and the keys they press ----------------
function hSlot(a, f, Q, R) {
  const p = G.p, C = HCLS[a.c], k = a.slotK | 0, bow = a.c === 'bow';
  if (a.tr > 0) return { x: hDrillX(a), dir: 1, r: 60, eng: 40 };
  if (Q.o === 'post') { const x = hPostX(a); return { x, dir: x < hMid() ? -1 : 1, r: bow ? 60 : 120, eng: bow ? 280 : 170 }; }
  let ax, dir, r, eng;
  if (Q.o === 'follow') { dir = R.td || R.fd || 1; ax = p.x + 3 + (R.td ? R.td * 24 : -dir * 16); r = R.td ? 70 : 44; eng = 140; }
  else if (Q.o === 'hold') { ax = Q.x; dir = R.td || Q.dir; r = 28; eng = 90; }
  else if (Q.o === 'charge') { ax = Q.x; dir = Q.dir; r = 0; eng = 320; }
  else { dir = f.x < hMid() ? -1 : 1; ax = hMid() + dir * 20; r = 24; eng = 26; }
  return { x: ax - dir * (C.rank * 13 + k * 7), dir, r: bow && r ? max(18, r * .6) : r, eng: bow ? max(eng, 280) : eng };
}
function hPickFoe(f, a, Q, R, sl) {
  const cx = f.x + 3, bow = a.c === 'bow', list = R.foes, tc = HARMY.tc, cur = f.ai.tgt; let best = null, bs = 1e9;
  // (shot at from out of reach, they do not stand and take it: for a while, whoever is shooting is theirs too)
  const hot = Q.o !== 'hold' && G.time - (f.shotAt || -999) < 360 ? 170 : 0, guard = !bow && R.guard && abs(cx - (G.p.x + 3)) < 230 ? R.guard : null;
  for (const e of list) {
    if (e.dead || e.noHit || !(e.hp > 0)) continue; const ex = e.x + e.w / 2, d = abs(ex - cx), ds = abs(ex - sl.x);
    if (abs(e.y + e.h / 2 - (f.y + 10)) > (bow ? 140 : 70)) continue;
    if (ds > sl.eng + hot && d > 34 && e !== guard) continue;   // not theirs: too far from where they stand (unless it is on top of them, or on you)
    if (!bow && (Q.o === 'post' || Q.o === 'hold') && d > 30 && hGateBars(ex) && !hGateBars(cx)) continue;   // (a standing gate between them: blades wait behind it, bows shoot over)
    const n = (tc.get(e) | 0) - (e === cur ? 1 : 0); let s = d;
    if (bow) s = d * .25 + (e.hp / (e.maxhp || 100)) * 70 - (e.fighter && IT[e.wid] && IT[e.wid].set === 'bow' ? 60 : 0) + (d < 46 ? 80 : 0);
    else if (a.c === 'pike') s -= n > 0 ? 26 : 0;
    else s += max(0, n - 1) * 28;
    if (e === R.mark) s -= 240; if (e === cur) s -= 20; if (e === guard) s -= 150;
    if (s < bs) { bs = s; best = e; }
  }
  return best;
}
// walking, with nothing to fight: true once there
function hWalk(f, I, gx, face) {
  const cx = f.x + 3, dx = gx - cx; I.lp = I.rp = I.jumpP = I.dodgeP = I.armP = I.block = false; I.l = I.r = I.down = I.jumpH = false; I.faceAim = true;
  if (abs(dx) < 6) { I.md = 0; I.wx = cx + (face || f.face) * 30; I.wy = f.y + 8; return true; }
  const flat = h => abs(h - hMid()) < VIL_W * T - 30;
  if (flat(cx) && flat(gx) && abs(f.y + f.h - hGround()) < 4) I.md = sign(dx);
  else { const way = navTo(f, I, gx); if (way === 'stuck') { I.md = sign(dx); if (f.onGround && f.hitWall) I.jumpP = I.jumpH = true; } else if (way === 'arrived') I.md = abs(dx) > 3 ? sign(dx) : 0; }
  I.wx = cx + (I.md || face || f.face) * 30; I.wy = f.y + 8; return false;
}
// an enemy arrow about to arrive at this fighter: which way it comes from (-1, 1), or 0
function hArrowAt(f) {
  const cx = f.x + 3, cy = f.y + 9;
  for (const q of G.projs) { if (q.type !== 'arrow' || !q.owner || q.owner.team === f.team || q.life < 2) continue; const dx = cx - q.x; if (abs(dx) > 110 || dx * q.vx <= 0 || abs(q.y - cy) > 46) continue; return q.vx > 0 ? -1 : 1; }
  return 0;
}
function hSoldierThink(f) {
  const a = f.soldier, B = f.ai, I = B.I; if (f.dead || !HS || !a) return aiThink(f);
  const Q = HS.sq[a.sq], R = HARMY.sq[a.sq], sl = hSlot(a, f, Q, R), cx = f.x + 3;
  if (f.hp < f.lastHp) { f.hitAt = G.time; if (f.shotT > 0) f.shotAt = G.time; if (f.hp < f.maxhp * .34 && !a.rest && Q.o !== 'charge' && R.n > 1) { a.rest = 1; hBark(f, fpick(HBARK.hit), '#ff9a8a'); } } f.lastHp = f.hp;
  // an arrow coming in: a shield goes up to meet it (and they remember being shot at)
  const arrow = (G.time + a.id) % 3 === 0 ? (f.arrow = hArrowAt(f)) : f.arrow; if (arrow) f.shotT = 30; else if (f.shotT > 0) f.shotT--;
  // out of the fight a while, wounds close; by the fire they close faster
  if (f.hp < f.maxhp && G.time - (f.hitAt || 0) > 240 && G.time % (abs(cx - hMid()) < 70 ? 6 : 20) === 0) { f.hp = min(f.maxhp, f.hp + 1); f.lastHp = f.hp; }
  if (a.rest && f.hp > f.maxhp * .6) { a.rest = 0; hBark(f, fpick(HBARK.rest)); }
  if (a.tr > 0) {   // a recruit at the yard: stand, strike the air, again
    if (hWalk(f, I, sl.x, 1) && G.dn > .3 && f.state === 'normal') { I.wx = cx + 26; I.wy = f.y + 8 + sin(G.time * .05 + a.id) * 7; const u = (G.time + a.id * 23) % 84; if (u === 0) { if (((G.time / 84) | 0) % 4 === 3) I.rp = true; else I.lp = true; } }
    return I;
  }
  // (told to fall back, the blades go last: for a few breaths they still fight what follows, so the bows get away)
  const cover = Q.o === 'back' && a.c === 'blade' && !a.rest && HARMY.t - R.backT < 260 ? 66 : 30;
  const tgt = hPickFoe(f, a, Q, R, sl), td = tgt ? abs(tgt.x + tgt.w / 2 - cx) : 1e9, close = td < cover;
  if ((a.rest || Q.o === 'back') && !close) { B.tgt = null; B.retarget = 40; hWalk(f, I, a.rest ? sl.x - sl.dir * (54 + (a.id % 3) * 8) : sl.x, sl.dir); return I; }
  if (arrow && f.offhand === 'shield' && td > 40 && f.state === 'normal' && f.onGround) {   // shields up
    B.tgt = tgt; B.retarget = 40; I.lp = I.rp = I.jumpP = I.dodgeP = I.armP = false; I.l = I.r = I.down = I.jumpH = false; I.md = 0; I.faceAim = true; I.block = true; I.wx = cx + arrow * 30; I.wy = f.y + 6;
    if (R.arrT <= HARMY.t) { R.arrT = HARMY.t + 420; hBark(f, fpick(HBARK.arrows)); } return I;
  }
  if (tgt) {
    B.tgt = tgt; B.retarget = 40; B.home = sl.r ? { x: sl.x, r: sl.r } : null; const J = aiThink(f);
    // (at a post or on a line behind a standing gate, nobody goes out through it after a target: the bows shoot over it, the rest wait for what comes in)
    if (Q.o === 'post' || Q.o === 'hold') { const sd = cx < hMid() ? -1 : 1, g = hGateOf(sd), gx = hGateX(sd), u = (cx - gx) * sd; if (g.lv > 0 && g.hp > 0 && (sl.x - gx) * sd < -10 && u < 60) {
      if (J.dodgeP && J.md === sd && u > -70) J.md = -sd;   // (a roll that would carry them out through it goes the other way)
      if (u > -14) { J.md = -sd; J.dodgeP = false; } else if (u > -22 && J.md === sd) J.md = 0;   // (and one who has ended up at it, or outside, comes back in)
    } }
    return J;
  }
  B.tgt = null; B.retarget = 40; B.home = null; const there = hWalk(f, I, sl.x, sl.dir);
  if (a.cheer > 0) { a.cheer--; if (there) { I.wx = cx + sl.dir * 4; I.wy = f.y - 40; if (f.onGround && (a.cheer + a.id * 7) % 32 === 0) { I.jumpP = I.jumpH = true; if (HARMY.t >= (R.cheerT || 0)) { R.cheerT = HARMY.t + 90; hBark(f, fpick(HBARK.cheer), '#ffd35a'); } } } }   // (it is over, and they are alive: weapons up)
  return I;
}

// ---------------- orders ----------------
function hOrder(o, wx, foe) {
  const S = HS, p = G.p, A = HARMY; let n = 0, first = null;
  for (let i = 0; i < 3; i++) {
    if (!(A.sel >> i & 1) || !A.sq[i].n) continue; const Q = S.sq[i], R = A.sq[i], men = hSquadMen(i); n++; first = first || men[0].f;
    if (o === 'focus') { R.mark = foe; continue; }
    Q.o = o; R.broke = 0; R.ct = 0; R.mor = min(1, R.mor + .03); if (o === 'back') R.backT = HARMY.t;
    if (o === 'hold') { Q.x = wx; Q.dir = R.td || (wx >= R.cx ? 1 : -1); }
    else if (o === 'charge') { Q.dir = wx >= p.x + 3 ? 1 : -1; let fx = men[0].f.x + 3; for (const a of men) if ((a.f.x + 3 - fx) * Q.dir > 0) fx = a.f.x + 3; Q.x = Q.x0 = fx + Q.dir * 10; }
    for (const a of men) a.rest = o === 'charge' ? 0 : a.rest;
  }
  if (!n) { sfx('deny'); return false; }
  sfx(o === 'charge' ? 'horn' : 'drum', 200); hBark(first, fpick(HBARK[o] || HBARK.hold)); G.dirty = true; return true;
}
// the warden's own voice: every squad near takes heart, and the hurt stand up into the line again (it needs breath between)
function hRally() {
  const A = HARMY, p = G.p; if (A.rally > 0) { sfx('deny'); return false; } let n = 0;
  for (let i = 0; i < 3; i++) { const men = hSquadMen(i); if (!men.length || abs(A.sq[i].cx - (p.x + 3)) > 300) continue; n++; A.sq[i].mor = min(1, A.sq[i].mor + .4); A.sq[i].broke = 0; if (HS.sq[i].o === 'back') HS.sq[i].o = 'follow'; for (const a of men) { a.f.stam = a.f.maxstam; if (a.f.hp > a.f.maxhp * .2) a.rest = 0; if (Math.random() < .5) hBark(a.f, fpick(HBARK.rally), '#ffd35a'); } }
  if (!n) { sfx('deny'); return false; }
  A.rally = 1500; sfx('horn', 0); addShake(1.5); numPop(p.x + 3, p.y - 16, 'RALLY!', '#ffd35a', 1.3); burst(p.x + 3, p.y + 4, 26, ['#ffd35a', '#ff8a3d', '#fff1a8'], 2.6, 40, { glow: 1, g: -.02 }); return true;
}
// the wheel: hold Z, lean the mouse toward an order, let go
const HWHEEL = [['FOLLOW ME', 'follow'], ['CHARGE', 'charge'], ['HOLD HERE', 'hold'], ['FALL BACK', 'back'], ['STRIKE THAT ONE', 'focus'], ['RALLY', 'rally']];
function hWheelOpen(tap) {
  const A = HARMY, p = G.p; if (A.wheel || !HS.army.some(a => a.f && hFit(a))) return false;
  if (tap === true) {   // (no key to hold on a phone: the wheel stands in the middle of the screen until an order is touched, or anywhere else)
    let near = null, nd = 220; for (const e of foesOf(p)) { if (e.dead || e.noHit || e.type === 'dummy') continue; const d = hypot(e.x + e.w / 2 - (p.x + 3), e.y + e.h / 2 - (p.y + 8)); if (d < nd) { nd = d; near = e; } }
    A.wheel = { t: 0, tap: 1, ux: round(VS.uw / 2), uy: round(VS.uh / 2) - 14, wx: p.x + 3 + (p.face || 1) * 200, foe: near, pick: -1 }; sfx('ui'); return true;
  }
  const wx = G.rcx + mouse.x / VS.s, wy = G.rcy + mouse.y / VS.s; let foe = null, fd = 44;
  for (const e of foesOf(p)) { if (e.dead || e.noHit || e.type === 'dummy') continue; const d = hypot(e.x + e.w / 2 - wx, e.y + e.h / 2 - wy); if (d < fd) { fd = d; foe = e; } }
  A.wheel = { t: 0, ux: clamp(mouse.x / VS.ui, min(118, VS.uw / 2), max(VS.uw - 118, VS.uw / 2)), uy: clamp(mouse.y / VS.ui, 56, VS.uh - 56), wx, foe, pick: -1 }; sfx('ui'); return true;
}
function hWheelPick(W = HARMY.wheel) { if (W.tap) return -1; const dx = mouse.x / VS.ui - W.ux, dy = mouse.y / VS.ui - W.uy; if (hypot(dx, dy) < 10) return -1; return ((round((atan2(dy, dx) + PI / 2) / (PI / 3)) % 6) + 6) % 6; }
function hWheelClose(cancel) { const A = HARMY, W = A.wheel; A.wheel = null; if (!W || cancel) return; hWheelDo(W, hWheelPick(W)); }
function hWheelDo(W, k) {
  const A = HARMY, p = G.p, o = k < 0 ? (W.t < 14 && !W.tap ? (HS.sq.some((q, i) => A.sel >> i & 1 && A.sq[i].n && q.o !== 'follow') ? 'follow' : 'hold') : '') : HWHEEL[k][1];
  if (!o) return;
  if (o === 'rally') hRally(); else if (o === 'focus') { if (W.foe && !W.foe.dead) { hOrder('focus', 0, W.foe); numPop(W.foe.x + W.foe.w / 2, W.foe.y - 8, 'MARKED', '#ff6b6b'); } else sfx('deny'); }
  else hOrder(o, o === 'hold' ? (k < 0 || W.tap ? p.x + 3 : clamp(W.wx, p.x - 420, p.x + 420)) : W.wx);
}
function hArmyKey(k) {
  const A = HARMY; if (!HS || !HS.army.length) return false;
  if (A.wheel) { if (k.startsWith('Digit')) { const n = +k[5]; A.sel = n >= 1 && n <= 3 ? (A.sel === 1 << (n - 1) ? 7 : 1 << (n - 1)) : 7; pressed[k] = false; sfx('ui'); return true; } if (k === 'Escape') { A.wheel = null; pressed[k] = false; return true; } }
  if (k === 'KeyZ' && TOWN.view === 'walk' && !UI.open) { hWheelOpen(); return true; }
  return false;
}
const hWheelOn = () => !!HARMY.wheel;

// ---------------- what is drawn ----------------
function hBannerDraw(c, x, by, i) { const q = HSQ[i], w = sin(G.time * .12 + i * 2) > 0 ? 1 : 0; x = round(x); c.fillStyle = '#2a2019'; c.fillRect(x, by - 27, 1, 27); c.fillStyle = q.dk; c.fillRect(x + 1, by - 27, 7, 6); c.fillStyle = q.col; c.fillRect(x + 1, by - 27 + w, 6, 4); c.fillStyle = '#ffd35a'; c.fillRect(x, by - 28, 1, 1); }
// in the street: the banner where a squad was told to hold, the mark over the one to strike, a thin bar over a hurt soldier
function hArmyActors(al, cx, cy) {
  const S = HS, c = wctx; if (!S || !c || !S.army.length) return; const by = hGround();
  for (let i = 0; i < 3; i++) { const Q = S.sq[i], R = HARMY.sq[i]; if (!R.n) continue; if (Q.o === 'hold' || Q.o === 'charge') { const x = Q.x, y = (groundAt(clamp(floor(x / T), 2, WW - 3))) * T; if (x > cx - 20 && x < cx + VS.vw + 20) hBannerDraw(c, x, abs(x - hMid()) < VIL_W * T ? by : y, i); }
    const m = R.mark; if (m && !m.dead) { const x = round(lerp(m.px, m.x, al) + m.w / 2), y = round(lerp(m.py, m.y, al)) - 8 + round(sin(G.time * .2)); c.fillStyle = '#120d1f'; c.fillRect(x - 3, y - 4, 7, 3); c.fillRect(x - 2, y - 1, 5, 1); c.fillRect(x - 1, y, 3, 1); c.fillStyle = '#ff6b6b'; c.fillRect(x - 2, y - 3, 5, 1); c.fillRect(x - 1, y - 2, 3, 1); c.fillRect(x, y - 1, 1, 1); } }
  for (const a of S.army) { const D = a.dn; if (!D || D.x < cx - 20 || D.x > cx + VS.vw + 20) continue; hDownMark(c, round(D.x), round(D.y) - 24, D.t / HDOWN_T); }
  for (const a of S.army) { const f = a.f; if (!f || f.dead || f.x < cx - 30 || f.x > cx + VS.vw + 30) continue; const x = round(lerp(f.px, f.x, al)) + 3, y = round(lerp(f.py, f.y, al)) - 5;
    if (f.hp < f.maxhp) { c.fillStyle = '#120d1f'; c.fillRect(x - 6, y - 1, 12, 3); c.fillStyle = a.rest ? '#ff9a8a' : '#7ddc6f'; c.fillRect(x - 5, y, max(1, round(10 * f.hp / f.maxhp)), 1); }
    if (a.tr > 0) { c.fillStyle = '#120d1f'; c.fillRect(x - 6, y - 1, 12, 3); c.fillStyle = '#8ff5e6'; c.fillRect(x - 5, y, max(1, round(10 * (1 - a.tr / (HCLS[a.c].t * 60)))), 1); } }
}
// over a fallen soldier: a white cross that beats, and the time they have left running out under it
function hDownMark(c, x, y, k) {
  const b = (G.time >> 3) & 1; y += b; c.fillStyle = '#120d1f'; c.fillRect(x - 5, y - 5, 11, 11); c.fillStyle = '#e2483b'; c.fillRect(x - 4, y - 4, 9, 9); c.fillStyle = '#fff'; c.fillRect(x - 1, y - 3, 3, 7); c.fillRect(x - 3, y - 1, 7, 3);
  c.fillStyle = '#120d1f'; c.fillRect(x - 7, y + 8, 15, 3); c.fillStyle = k < .3 ? '#ff6b6b' : '#ffd35a'; c.fillRect(x - 6, y + 9, max(1, round(13 * clamp(k, 0, 1))), 1);
}
// from above: every fighter in the street (yours, and whoever came against you), feet on the road
function hArmyPlan(list, lights, x0, x1, al) {
  const by = hGround();
  for (const f of G.fighters) {
    if (f === G.p || f.gone || (f.dead && f.deadT > 60) || f.x < x0 || f.x > x1 || f.noDraw) continue; if (!(f.soldier || f.raider || f.hollow || f.kin || f.watch)) continue;
    const x = lerp(f.px, f.x, al) + 3, lane = f.watch ? HPLAN.n - 2 : HPLAN.walk + (((f.soldier ? f.soldier.id : f.rid | 0) * 5) % 13) - 6, lift = f.watch ? -f.watch : clamp(lerp(f.py, f.y, al) + f.h - by, -46, 4);
    list.push([lane, () => { const rx = lerp(f.px, f.x, al) + 3, ry = lerp(f.py, f.y, al) + f.h; drawEnt(96, 48, 70, c => drawFighterRig(c, f, al, rx, ry), x, lane + lift, { unlit: 1, flash: f.hurtT > 9 || f.flash > 3 });
      if (!f.dead && f.hp < f.maxhp && !f.watch) { ctx.fillStyle = '#120d1f'; ctx.fillRect(round(x) - 6, lane + lift - 27, 12, 3); ctx.fillStyle = f.team === 'p' ? '#7ddc6f' : '#ff6b6b'; ctx.fillRect(round(x) - 5, lane + lift - 26, max(1, round(10 * f.hp / f.maxhp)), 1); } }]);
    if (f.torch) lights.push([x, lane - 12, 26]);
  }
  for (let i = 0; i < 3; i++) { const Q = HS.sq[i]; if (HARMY.sq[i].n && (Q.o === 'hold' || Q.o === 'charge') && Q.x > x0 && Q.x < x1) list.push([HPLAN.walk + 8, () => hBannerDraw(ctx, Q.x, HPLAN.walk + 8, i)]); }
  for (const a of HS.army) { const D = a.dn; if (D && D.x > x0 && D.x < x1) list.push([HPLAN.walk + 9, () => hDownMark(ctx, round(D.x), HPLAN.walk - 30, D.t / HDOWN_T)]); }
  // things of the dark that have come into the street
  for (const e of G.enemies) { if (e.dead || e.x < x0 || e.x > x1 || e.type === 'dummy') continue; const x = round(lerp(e.px, e.x, al) + e.w / 2), y = HPLAN.walk + clamp(round(lerp(e.py, e.y, al) + e.h - by), -40, 4), w = clamp(round(e.w), 5, 16), h = clamp(round(e.h), 4, 18);
    list.push([HPLAN.walk + 1, () => { ctx.fillStyle = '#120d1f'; ctx.fillRect(x - (w >> 1) - 1, y - h - 1, w + 2, h + 1); ctx.fillStyle = e.flash > 0 ? '#fff' : '#3a2f4a'; ctx.fillRect(x - (w >> 1), y - h, w, h); ctx.fillStyle = '#ff7a2a'; ctx.fillRect(x - 2, y - h + 2, 1, 1); ctx.fillRect(x + 1, y - h + 2, 1, 1); }]); }
  for (const pr of G.projs) { if (pr.type !== 'arrow' || pr.x < x0 || pr.x > x1) continue; const x = round(pr.x), y = HPLAN.walk + clamp(round(pr.y - by), -60, 2); list.push([HPLAN.walk + 2, () => { ctx.fillStyle = '#fff1a8'; ctx.fillRect(x - (pr.vx > 0 ? 3 : 0), y, 4, 1); }]); }
}
// the squads, as a strip of the interface: banner, who is in it (each a pip: full, hurt, resting), the order, the heart. Returns its height
// (how wide the strip is: room for the fullest squad's pips and the longest order beside them, so neither is written over the other)
function hStripW() { let n = 0; for (let i = 0; i < 3; i++) n = max(n, HS.army.filter(a => a.sq === i).length); return max(132, 116 + 6 * n); }
function hArmyStrip(c, x, y, click) {
  const S = HS, A = HARMY; if (!S || !S.army.length) return 0; let yy = y; const w = hStripW();
  for (let i = 0; i < 3; i++) {
    const all = S.army.filter(a => a.sq === i), R = A.sq[i], Q = S.sq[i], q = HSQ[i]; if (!all.length) continue; const on = click ? A.psel === i : !!(A.sel >> i & 1);
    c.fillStyle = on ? 'rgba(18,13,31,.82)' : 'rgba(18,13,31,.55)'; c.fillRect(x, yy, w, 12); c.fillStyle = q.col; c.fillRect(x, yy, 2, 12); c.fillStyle = on ? '#ffd35a' : '#4a4460'; c.fillRect(x + 2, yy + 11, w - 2, 1);
    drawText(c, q.n, x + 5, yy + 3, q.col); let px = x + 22;
    for (const a of all) { const f = a.f, k = hAbed(a) ? -1 : f && !f.dead ? f.hp / f.maxhp : a.hp; c.fillStyle = INK; c.fillRect(px - 1, yy + 2, 5, 8); c.fillStyle = a.dn ? ((G.time >> 3) & 1 ? '#ff6b6b' : '#5a3040') : a.w > 0 ? '#5a3040' : a.tr > 0 ? '#3f6a78' : a.c === 'blade' ? '#bfc3d6' : a.c === 'pike' ? '#c9a06a' : '#8fcf7a'; c.fillRect(px, yy + 3, 3, 6); if (k >= 0 && k < 1) { c.fillStyle = '#120d1f'; c.fillRect(px, yy + 3, 3, round(6 * (1 - k))); } if (a.rest) { c.fillStyle = '#ff9a8a'; c.fillRect(px, yy + 8, 3, 1); } px += 6; }
    const word = R.broke ? 'BROKEN' : R.n ? HORD[Q.o] : all.some(a => a.tr > 0) ? 'TRAINING' : 'AWAY'; drawText(c, word, x + w - 4 - textW(word), yy + 3, R.broke ? '#ff6b6b' : on ? '#fff' : '#8b8fa3');
    if (R.n) { c.fillStyle = '#231f31'; c.fillRect(x + 22, yy + 11, 40, 1); c.fillStyle = R.mor < .35 ? '#ff6b6b' : '#ffd35a'; c.fillRect(x + 22, yy + 11, round(40 * R.mor), 1); }
    if (click) hit(x, yy, w, 12, () => { A.psel = A.psel === i ? -1 : i; A.place = -1; TOWN.sel = null; sfx('ui'); }, false, 'btn:squad ' + q.n);
    yy += 13;
  }
  return yy - y;
}
function hWheelDraw(c) {
  const A = HARMY, W = A.wheel; if (!W) return; const k = hWheelPick(), u = min(1, W.t / 5), R = (W.tap ? 58 : 40) * (.6 + .4 * u), p = G.p, bh = W.tap ? 10 : 6;   // (bh: half a label's height, taller where a finger must find it)
  c.globalAlpha = .55 * u; c.fillStyle = '#0e0b14'; c.beginPath(); c.arc(W.ux, W.uy, R + 16, 0, TAU); c.fill(); c.globalAlpha = u;
  if (W.tap) hit(0, 0, VS.uw, VS.uh, () => { A.wheel = null; sfx('ui'); }, false, 'btn:orders away');   // (a touch anywhere else puts it away)
  HWHEEL.forEach((w, i) => {
    const a = -PI / 2 + i * PI / 3, x = round(W.ux + cos(a) * R), y = round(W.uy + sin(a) * R), on = i === k, off = (w[1] === 'focus' && !W.foe) || (w[1] === 'rally' && A.rally > 0);
    const lab = w[1] === 'charge' ? (W.wx >= p.x + 3 ? 'CHARGE >' : '< CHARGE') : w[1] === 'rally' && A.rally > 0 ? 'RALLY ' + ceil(A.rally / 60) : w[0], tw = textW(lab) + 8;
    const cs = cos(a), bx = clamp(abs(cs) < .1 ? round(x - tw / 2) : cs > 0 ? x - 10 : x + 10 - tw, 2, max(2, VS.uw - tw - 2));   // (the side labels grow away from the middle, so a long one never lies over its neighbour; none leaves a narrow screen)
    c.fillStyle = INK; c.fillRect(bx - 1, y - bh - 1, tw + 2, bh * 2 + 2); c.fillStyle = on && !off ? '#ffd35a' : '#231f31'; c.fillRect(bx, y - bh, tw, bh * 2);
    if (W.tap && !off) { c.fillStyle = '#4a4460'; c.fillRect(bx, y - bh, tw, 1); c.fillRect(bx, y + bh - 1, tw, 1); }
    drawText(c, lab, bx + 4, y - 3, off ? '#6a6485' : on ? '#120d1f' : '#fff');
    if (W.tap) hit(bx - 2, y - bh - 2, tw + 4, bh * 2 + 4, () => { A.wheel = null; if (off) sfx('deny'); else hWheelDo(W, i); }, false, 'btn:order ' + w[1]);
  });
  // the squads the order is for (by touch: every squad that has anyone, to be chosen by a finger)
  const has = [0, 1, 2].filter(i => A.sq[i].n), sel = has.filter(i => A.sel >> i & 1), shown = W.tap ? has : sel; let sx = W.ux - shown.length * 7;
  for (const i of shown) { const on = sel.includes(i); c.globalAlpha = u * (on ? 1 : .4); c.fillStyle = INK; c.fillRect(sx, W.uy - 6, 12, 12); c.fillStyle = HSQ[i].col; c.fillRect(sx + 1, W.uy - 5, 10, 10); textC(c, HSQ[i].n, sx + 6, W.uy - 3, '#120d1f', 1, drawText);
    if (W.tap) hit(sx - 1, W.uy - 9, 14, 18, () => { A.sel = A.sel === 1 << i ? 7 : 1 << i; sfx('ui'); }, false, 'btn:orders squad ' + HSQ[i].n); sx += 14; }
  c.globalAlpha = u; if (!sel.length) textC(c, 'NO SQUAD', W.ux, W.uy - (W.tap ? 16 : 3), '#ff9a8a', 1, drawText);
  const tip = W.tap ? (has.length > 1 ? 'touch an order   (a squad first: that one alone)' : 'touch an order') : '1 2 3: one squad   0: all';
  if (W.tap) { const tw = textW(tip) + 10; c.globalAlpha = .6 * u; c.fillStyle = '#0e0b14'; c.fillRect(round(W.ux - tw / 2), round(W.uy + R + 17), tw, 13); c.globalAlpha = u; }
  textC(c, tip, W.ux, W.uy + R + 20, '#b9bdd0', 1, textS); c.globalAlpha = 1;
}
// the street's interface: the squads at the left, and the wheel
function hArmyHud(c, x = 4, y = 52) {
  const S = HS; if (!S || !S.army.length) return 0; const h = hArmyStrip(c, x, y, false);
  if (h && !HARMY.wheel && !S.told.z && !mobileDevice) textS(c, 'hold Z: orders', x + 1, y + 2 + h, '#8b8fa3');
  if (HARMY.wheel) S.told.z = 1;   // (the wheel itself is drawn by 8-panels.js, over everything else on the street)
  return h;
}

// ---------------- cards and the roll (called by 8-panels.js) ----------------
// the barracks: three ways to arm someone who has no trade
function hCardBarracks(c, tx, ly, tw, key, L) {
  const S = HS, n = S.army.length, cap = hArmyCap(), free = S.folk.filter(f => !f.job && !f.out).length;
  drawText(c, 'soldiers ' + n + ' of ' + cap + '    hands with no trade: ' + free, tx, ly, free && n < cap ? '#fff' : '#ff9a8a'); ly += 12; let bx = tx;
  for (const k of HCLS_K) { const C = HCLS[k], why = hTrainWhy(k), bw = 62; button(c, bx, ly, bw, 14, 'TRAIN ' + C.n, () => hTrain(k), { off: !!why }); hCostRow(c, C.c, bx + 2, ly + 17, false);
    if (inR(bx, ly, bw, 14)) TOWN.tip = [[C.n, '#ffd35a'], ...wrapText(C.d, 190).map(l => [l, '#e9dcc0']), [why || 'trains for ' + C.t + 's of daylight', why ? '#ff9a8a' : '#8b8fa3']]; bx += bw + 6; }
  return ly + 28;
}
// a squad chosen on the plan: who is in it, and its orders
function hCardSquad(c, x, y, w, h) {
  const S = HS, A = HARMY, i = A.psel, Q = S.sq[i], R = A.sq[i], q = HSQ[i], all = S.army.filter(a => a.sq === i);
  c.fillStyle = q.col; c.fillRect(x + 6, y + 6, 3, h - 12); textS(c, 'SQUAD ' + q.n + ': ' + (R.broke ? 'BROKEN' : R.n ? HORD[Q.o] : 'NOBODY FIT'), x + 14, y + 6, q.col);
  let lx = x + 14, ly = y + 19;
  for (const a of all.slice(0, 12)) { const f = a.f, k = hAbed(a) ? 0 : f && !f.dead ? f.hp / f.maxhp : a.hp, s = a.n; drawText(c, s, lx, ly, a.dn ? '#ff6b6b' : a.w > 0 ? '#8b6070' : a.tr > 0 ? '#8ff5e6' : '#fff'); bar(c, lx, ly + 8, 40, 2, k, k < .35 ? '#ff6b6b' : '#7ddc6f', '#3a6a35');
    if (inR(lx, ly - 1, 50, 12)) TOWN.tip = [[a.n, '#ffd35a'], [HRANK[hRankOf(a)].toLowerCase() + ' ' + HCLS[a.c].n.toLowerCase() + (a.k ? ', ' + a.k + (a.k === 1 ? ' kill' : ' kills') : ''), '#fff'], [a.dn ? 'down ' + a.dn.where + ': reach them, or hold that ground' : a.w > 0 ? 'wounded: abed ' + ceil(a.w / 3600) + ' min more' : a.tr > 0 ? 'in training' : a.rest ? 'behind the line, mending' : 'fit', '#b9bdd0']];
    lx += 54; if (lx > x + w - 60) { lx = x + 14; ly += 14; } }
  const by = y + h - 19, placing = A.place === i; let bx = x + 14;
  const B = (lab, fn, on) => { const bw = textW(lab) + 10; button(c, bx, by, bw, 14, lab, fn, { on, off: !R.n }); bx += bw + 4; };
  const ord = o => () => { A.sel = 1 << i; A.place = -1; if (o === 'charge-w' || o === 'charge-e') hOrder('charge', G.p.x + (o === 'charge-w' ? -100 : 100)); else hOrder(o, 0); A.sel = 7; };
  B('POSTS', ord('post'), Q.o === 'post'); B('WITH ME', ord('follow'), Q.o === 'follow'); B(placing ? 'CLICK THE ROAD' : 'HOLD AT...', () => { A.place = placing ? -1 : i; sfx('ui'); }, placing || Q.o === 'hold'); B('< CHARGE', ord('charge-w')); B('CHARGE >', ord('charge-e')); B('FALL BACK', ord('back'), Q.o === 'back');
}
// a press on the plan while a squad waits to be placed
function hPlacePick(wx) { const A = HARMY, i = A.place; if (i < 0) return false; A.place = -1; A.sel = 1 << i; hOrder('hold', clamp(wx, hMid() - VIL_W * T + 20, hMid() + VIL_W * T - 20)); A.sel = 7; return true; }
// the roll of soldiers, and the fallen (tabs of the people's ledger)
function hArmyRoll(c, x, y, w, h) {
  const S = HS, rows = max(1, floor((h - 12) / 12)), top = clamp(UI.scroll | 0, 0, max(0, S.army.length - rows)); UI.scroll = top;
  if (!S.army.length) { wrapText(hKindOn('barracks') ? 'Nobody under arms. At the drill yard, anyone with no trade can be trained: choose the yard on the plan.' : 'No soldiers, and nowhere to make them. A drill yard needs a campfire.', w - 20).forEach((l, i) => drawText(c, l, x + 10, y + 4 + i * 10, '#b9bdd0')); return; }
  S.army.slice(top, top + rows).forEach((a, i) => {
    const yy = y + i * 12, f = a.f, k = hAbed(a) ? 0 : f && !f.dead ? f.hp / f.maxhp : a.hp; if (i & 1) { c.fillStyle = 'rgba(255,255,255,.03)'; c.fillRect(x + 4, yy - 2, w - 8, 12); }
    drawText(c, a.n, x + 9, yy, '#ffd35a'); drawText(c, HRANK[hRankOf(a)].toLowerCase() + ' ' + HCLS[a.c].n.toLowerCase(), x + 62, yy, '#fff');
    drawText(c, a.dn ? 'DOWN' : a.w > 0 ? 'wounded' : a.tr > 0 ? 'training ' + ceil(a.tr / 60) + 's' : a.k + ' kills', x + 150, yy, hAbed(a) ? '#ff9a8a' : a.tr > 0 ? '#8ff5e6' : '#b9bdd0'); bar(c, x + 204, yy + 2, 26, 3, k, k < .35 ? '#ff6b6b' : '#7ddc6f', '#3a6a35');
    for (let s = 0; s < 3; s++) button(c, x + w - 76 + s * 16, yy - 2, 15, 11, HSQ[s].n, () => { a.sq = s; sfx('ui'); hDirty(); }, { on: a.sq === s });
    button(c, x + w - 26, yy - 2, 18, 11, 'OUT', () => hDismiss(a), { col: '#ff9a8a' });
  });
}
function hFallenRoll(c, x, y, w, h) {
  const F = HS.fallen, rows = max(1, floor((h - 12) / 11)), top = clamp(UI.scroll | 0, 0, max(0, F.length - rows)); UI.scroll = top;
  if (!F.length) { drawText(c, 'No names are cut into the hearth stones. Keep it so.', x + 10, y + 4, '#b9bdd0'); return; }
  F.slice().reverse().slice(top, top + rows).forEach((q, i) => { const yy = y + i * 11; drawText(c, q[0], x + 9, yy, '#e9dcc0'); drawText(c, HCLS[q[1]].n.toLowerCase(), x + 70, yy, '#8b8fa3'); drawText(c, 'day ' + q[2] + ', ' + q[3], x + 110, yy, '#b9bdd0'); });
}
// the looks of the three arms in the three squads' colours (SK 28 to 36): helm, coat, and the squad's colour at the throat
function hArmyLooks() {
  const skinT = ['#e9b999', '#c98a64', '#d9a682', '#a87050'];
  const heads = { blade: ['..mmm..', '.mmmmm.', 'mmMMMmm', '.msmys.', '.sssss.', '..sss..'], pike: ['..mmm..', '.mmmmm.', 'MMMMMMM', '.sssys.', '.sssss.', '..sss..'], bow: ['..ggg..', '.ggggg.', 'ggsssg.', 'gsssys.', 'ggssss.', '.g.ss..'] };
  HCLS_K.forEach((k, ci) => HSQ.forEach((q, si) => {
    const sk = skinT[(ci + si) % 4], pal = k === 'bow' ? { g: '#3f5a3a', s: sk, y: '#1d131b' } : { m: '#8b8fa5', M: '#bfc3d6', s: sk, y: '#1d131b' };
    const torso = k === 'blade' ? { C: '#7c8094', c: '#a4a8bc', d: '#565a6c', e: q.col, b: '#3d2a1e' } : k === 'pike' ? { C: '#7a5a3a', c: '#96724c', d: '#5a4028', e: q.col, b: '#2a2019' } : { C: '#4f6a45', c: '#688a5c', d: '#3a5033', e: q.col, b: '#4a3220' };
    const limbs = k === 'blade' ? LIMBS('#565a6c', '#3f4252', '#2a2019', '#8b8fa5', '#6a6e82', sk, '#a87050') : k === 'pike' ? LIMBS('#5a4a3a', '#42362a', '#231c16', '#96724c', '#7a5a3a', sk, '#a87050') : LIMBS('#4a4234', '#352f25', '#231c16', '#688a5c', '#4f6a45', sk, '#a87050');
    SK[28 + ci * 3 + si] = folk(heads[k], pal, -3, -6, torso, limbs, [q.col, q.dk]);
  }));
  // an emberkin: all flame, with two dark eyes
  HKSK = SK.length; SK[HKSK] = folk(['..y.y..', '.yyoy..', 'yoooooy', '.okoko.', '.ooooo.', '..ooo..'], { y: '#ffd35a', o: '#ff8a3d', k: '#3a1408' }, -3, -6, { C: '#c2501c', c: '#ff8a3d', d: '#7a2a10', e: '#ffd35a', b: '#3a1408' }, LIMBS('#c2501c', '#8a3212', '#3a1408', '#ff8a3d', '#c2501c', '#ffd35a', '#ff8a3d'), ['#ffd35a', '#ff7a2a']);
}

// ---------------- emberkin: companions kindled from the hearth ----------------
// A handful of the hearth's own fire, given a shape. It follows you anywhere, out on the road too; it fights beside you
// with knives of flame, lights the dark around it, and needs no bed and no bread. Put out, it is gone, and another can
// be kindled for ember. The fire keeps two alive at a CAMPFIRE, three at a BEACON, four once it is THE UNDYING FIRE.
const HKIN_N = ['Cinder', 'Flick', 'Soot', 'Glim', 'Brand', 'Wick', 'Smoulder', 'Kindle', 'Spark', 'Char'], HKIN_COST = [0, 0, 0, 6];
let HKSK = 37;
const hKinCap = () => HS.fire < 2 ? 0 : 1 + floor(HS.fire / 2);
function hKinWhy() { if (HS.fire < 2) return 'needs a CAMPFIRE'; if (HS.low) return 'the fire burns too low'; if (HS.kin.length >= hKinCap()) return 'this fire can keep ' + hKinCap() + ' alive'; const lack = hLack(HKIN_COST); return lack ? 'not enough ' + lack : ''; }
function hKindle() {
  if (hKinWhy()) { sfx('deny'); return false; } hPay(HKIN_COST); const used = HS.kin.map(k => k.n); let n = fpick(HKIN_N), t = 0; while (used.includes(n) && t++ < 40) n = fpick(HKIN_N);
  HS.kin.push({ id: ++HS.aid, n, hp: 1, f: null, born: 1 }); hSay(n + ' steps out of the fire.', '#ffb04a'); sfx('fire', 0); sfx('shrine', 0); G.flash = .3; G.flashCol = '255,170,80';
  if (!HS.told.kin) { HS.told.kin = 1; say('An emberkin: a little of your own fire, on two legs. It goes where you go, and fights what you fight.'); }
  hDirty(); return true;
}
function hKinStats(k, f) { const lv = HS.fire, r = f.maxhp ? f.hp / f.maxhp : k.hp, wid = ['flint_daggers', 'flint_daggers', 'iron_daggers', 'iron_daggers', 'steel_daggers', 'steel_daggers', 'steel_daggers'][lv]; f.wid = IT[wid] ? wid : 'copper_shortsword'; f.maxhp = 50 + 12 * lv; f.hp = max(1, round(f.maxhp * r)); f.dmgMul = .7 + .07 * lv; f.ai.skill = min(.85, .5 + .05 * lv); f.kLv = lv; }
function hKinMake(k) {
  const p = G.p, born = k.born && hAtHome(p.x + 3), x = born ? hMid() - 3 : p.x - (p.face || 1) * (18 + (k.id % 3) * 8), y = born ? hGround() - 21 : p.y;
  const f = newFighter(x, y, { name: k.n.toUpperCase(), team: 'p', ai: newBrain(.6), arms: [], kin: k, skin: HKSK, hp: 0, maxhp: 0, hQuiet: 1, hThink: hKinThink });
  hKinStats(k, f); while (boxHits(f.x, f.y, f.w, f.h)) f.y -= T; f.py = f.y; f.ai.atkCd = 30; G.fighters.push(f); k.f = f; k.born = 0;
  if (!hearthOver()) burst(f.x + 3, f.y + 10, 16, SPARK, 2, 34, { glow: 1, g: -.02 }); return f;
}
function hKinTick() {
  const S = HS, p = G.p;
  for (const k of S.kin.slice()) {
    let f = k.f; if (f && (f.gone || !G.fighters.includes(f))) f = k.f = null;
    if (DIM || p.dead) { if (f && !f.dead) { k.hp = f.hp / f.maxhp; f.gone = true; k.f = null; } continue; }
    if (!f) { if (!chunkReadyAt(floor(p.x / T))) continue; f = hKinMake(k); }
    if (f.dead) { if (!k.out) { k.out = 1; hSay(k.n + ' has gone out. The hearth can kindle another.', '#ff9a8a'); if (!hearthOver()) burst(f.x + 3, f.y + 10, 22, SPARK, 2.4, 44, { glow: 1, g: -.02 }); sfx('fire', 0); G.dirty = true; } if (f.deadT > 40) { f.gone = true; const i = S.kin.indexOf(k); if (i >= 0) S.kin.splice(i, 1); } continue; }
    if (abs(f.x - p.x) > 440 || !chunkReadyAt(floor(f.x / T)) || f.y > p.y + 260) hWhistle(f);
    if (f.kLv !== S.fire) hKinStats(k, f);
    if (f.hp < f.maxhp && HARMY.t % (abs(f.x + 3 - hMid()) < 90 ? 8 : 34) === 0) f.hp = min(f.maxhp, f.hp + 1);   // (it mends itself, a spark at a time; by the hearth much faster)
    if (!hearthOver() && HARMY.t % 5 === 0 && abs(f.x - p.x) < 420) P(f.x + 3 + frand(-2, 2), f.y + 3, frand(-.15, .15), frand(-.8, -.3), 18, fpick(SPARK), { glow: 1, g: -.01 });
  }
}
// it keeps to your heel, and goes for whatever comes near you
function hKinThink(f) {
  const B = f.ai, I = B.I, p = G.p, cx = f.x + 3, k = f.kin; if (f.dead || !k) return aiThink(f);
  let foe = null, fd = 170; for (const o of foesOf(f)) { if (o.dead || o.noHit || o.root || o.type === 'dummy' || !(o.hp > 0)) continue; const ox = o.x + o.w / 2; if (abs(ox - (p.x + 3)) > 200 || abs(o.y + o.h / 2 - (f.y + 10)) > 90) continue; const d = abs(ox - cx) - (o === B.tgt ? 20 : 0); if (d < fd) { fd = d; foe = o; } }
  if (foe) { B.tgt = foe; B.retarget = 40; B.home = { x: p.x + 3, r: 210 }; return aiThink(f); }
  B.tgt = null; B.retarget = 40; hWalk(f, I, p.x + 3 - (p.face || 1) * (18 + (k.id % 3) * 9), p.face || 1); return I;
}

// ---------------- the creatures of the dark and your soldiers ----------------
// A creature goes for whoever of yours is nearest: you, or a soldier. While it takes its turn the game sees that one as
// "the player" (the same turn-about the game does for friends playing together), and HMOB.me remembers who you really are.
const HMOB = { me: null };
function hearthPrey() { let L = null; for (const f of G.fighters) if ((f.soldier || f.kin) && !f.dead && !f.gone && !f.noHit) (L || (L = [])).push(f); return L; }
function hearthMobTarget(e, L, keep) {
  const ex = e.x + e.w / 2, ey = e.y + e.h / 2; let best = keep, bd = keep.dead ? 1e9 : abs(keep.x + 3 - ex) + abs(keep.y + 10 - ey) * 1.4 - (e.tgtF === keep ? 40 : 0);
  for (const f of L) { if (f.dead) continue; const d = abs(f.x + 3 - ex) + abs(f.y + 10 - ey) * 1.4 - (f === e.tgtF ? 40 : 0) + 18; if (d < bd) { bd = d; best = f; } }
  e.tgtF = best; return best;
}
function hearthHurtAs(f, dmg, fromX, o) { const sw = G.p, me = HMOB.me; G.p = me; HMOB.me = null; try { return hurtFighter(f, dmg, fromX, o); } finally { G.p = sw; HMOB.me = me; } }
