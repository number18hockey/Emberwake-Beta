// ============================================================
//  THE HEARTH: its soldiers.
//  A soldier is one of the townsfolk who took up arms at the barracks: the same name, the same face. Each is a unit
//  in the country like you (12-units.js) and stands in one of three squads (16-squads.js gives the squad its
//  formation and each of them their place in it). There are six arms, and each is good for something:
//    BLADE  sword and shield: the front of the line           PIKE   a long spear from the second rank: set, it stops a charge
//    BOW    stands well back and shoots the unshielded        AXE    slow and heavy: breaks shields, gates and big things
//    SCOUT  quick and quiet: runs down bows and the routed, and is not seen in a wood until close
//    MEDIC  at the back with bandages: binds the hurt in the fight and gets the fallen up (a town with a healer)
//  How well a squad thinks is its DRILL, I to IV (HDRILL), raised at the barracks: a raw squad runs at whoever is nearest;
//  a war-wise one makes a shield wall, looses volleys and sets its pikes together. What they carry and wear is the
//  ARMOURY's (HARMS_W, HARMS_A), bought for everyone at once. And each soldier who lives long enough learns the art
//  of their arm: one at VETERAN, another at CHAMPION (HPERK).
//  What you can tell a squad (hold Q for the wheel, or TAB for the view from above, where the day slows):
//    post    home, each squad at its own place in the town      follow  with you: behind on the march, in front when a foe shows
//    hold    walk to where you point, form up facing them, and stand: nothing draws them off it
//    charge  at them                                             flank   round their side in column, then into their rear
//    back    out of it, bows first                               and a formation: line, wedge, ring or loose
//  A soldier who goes down is not dead yet: they lie where they fell for a few breaths (a.dn). Reach them and bind
//  them (E) and they stand again; hold the ground they lie on and they are carried home alive; leave it to the enemy
//  and most die.
//  HS.army  [{ id, n name, sk look, c class, xp, hp 0..1, sq squad, tr training left, k kills, w wounded (ticks abed), dn down, aw away (a mission's id) }]
//  HS.sq    [{ o order kept (post, follow, hold), x, y, dir, form, dl drill 1..4, dt the drill being learned (0: none), dp how far }] x 4 (the fourth is the beasts' pack)
//  HS.arms  { w, a }  the armoury: the tier of the weapons and of the armour every soldier has
//  HS.fallen  [[name, class, day, where]]
// ============================================================
const HCLS = {
  blade: { n: 'BLADE', d: 'Sword and shield: the front of the line. They take the blow so the others need not.', wid: ['copper_shortsword', 'bronze_sword', 'iron_sword', 'steel_sword', 'ember_sword'], off: 1, kit: 'sword', lk: 'sword', hp: 96, dm: 1, sh: .62, arm: .14, spd: 1.22, c: [8, 0, 5], t: 55, pip: '#bfc3d6', w: 'sword', r: 'front line' },
  pike: { n: 'PIKE', d: 'A long spear from the second rank: it reaches past the shields, and set against a charge it stops it dead.', wid: ['flint_spear', 'bronze_spear', 'iron_spear', 'steel_halberd', 'ember_halberd'], kit: 'spear', lk: 'spear', hp: 78, dm: 1, arm: .08, spd: 1.2, c: [12, 0, 3], t: 50, pip: '#c9a06a', w: 'pike', r: 'stops charges' },
  bow: { n: 'BOW', d: 'An archer. Stands well back, shoots those without shields first, and gives ground to a blade.', wid: ['wood_shortbow', 'wood_shortbow', 'bone_recurve', 'glass_longbow', 'ember_longbow'], kit: 'bow', lk: 'bow', hp: 58, dm: 1, arm: .04, spd: 1.28, c: [14, 0, 1], t: 50, pip: '#8fcf7a', w: 'bow', r: 'shoots far' },
  axe: { n: 'AXE', d: 'A two-handed axe: slow, and it goes through shields, gates and anything big. Needs a real barracks.', wid: ['bronze_battleaxe', 'bronze_battleaxe', 'iron_battleaxe', 'steel_greataxe', 'ember_axe'], kit: 'axe', lk: 'axe', hp: 88, dm: 1, arm: .1, spd: 1.18, c: [10, 0, 9], t: 65, need: 2, pip: '#e2946a', w: 'axe', r: 'breaks shields' },
  scout: { n: 'SCOUT', d: 'Light and quick. Runs down archers and the routed, sees further, and is not seen in a wood until close.', wid: ['flint_daggers', 'flint_daggers', 'iron_daggers', 'steel_daggers', 'dawn_daggers'], kit: 'knife', lk: 'sword', hp: 56, dm: 1.25, arm: .04, spd: 1.62, light: 1, c: [6, 0, 2], t: 40, pip: '#8fd0d8', w: 'knives', r: 'hunts archers' },
  medic: { n: 'MEDIC', d: 'Carries bandages more than a cudgel. Keeps to the back, binds whoever is worst hurt, and gets the fallen up before it is too late.', wid: ['wood_club', 'wood_club', 'wood_club', 'wood_club', 'wood_club'], kit: 'club', lk: 'sword', hp: 64, dm: .55, arm: .04, spd: 1.3, light: 1, c: hC({ wood: 6, food: 12 }), t: 45, need: 2, heal: 1, pip: '#f2e8d6', w: 'bandages', r: 'binds wounds' }
};
const HCLS_K = ['blade', 'pike', 'bow', 'axe', 'scout', 'medic'];
// what each arm learns of its own: the first art at VETERAN, the second at CHAMPION
const HPERK = {
  blade: [['SHIELD-WISE', 'the shield is up a tenth more often'], ['RIPOSTE', 'a blow caught on the shield staggers whoever struck it']],
  pike: [['LONG REACH', 'the point reaches a hand further'], ['IMPALE', 'set against a charge, the point goes half as deep again']],
  bow: [['KEEN EYE', 'shoots a sixth further'], ['TWO ARROWS', 'every third time, a second arrow follows the first']],
  axe: [['SUNDER', 'each blow that lands strips some of the armour it hit'], ['WHIRLWIND', 'a swing takes in five, not three']],
  scout: [['SLIPPERY', 'one blow in seven is simply not there when it lands'], ['THROAT-CUTTER', 'a stab from behind does a third more again']],
  medic: [['QUICK HANDS', 'binds a quarter of a wound, and sooner'], ['FIELD SURGEON', 'gets the fallen up twice as fast, and mends all near a little']]
};
// a squad's drill: how well it thinks. bar: the barracks it needs; days: how long it takes to learn
const HDRILL = [null,
  { n: 'RABBLE', d: 'runs at whoever is nearest and breaks the line to chase them; fights on hurt until it falls; bows stand and shoot what is closest', s: 'charges blindly' },
  { n: 'DRILLED', d: 'chooses its foes: finishes the badly hurt, goes for archers, spreads its blows; holds its line; pikes set against a charge; shields go up under arrows', s: 'chooses its foes', c: hC({ wood: 20, food: 30 }), days: .3, bar: 1 },
  { n: 'DISCIPLINED', d: 'stands shoulder to shoulder (a line blocks better); bows keep their distance and shoot as they go; the badly hurt step back to mend; the shaken fall back in order instead of running', s: 'keeps formation, kites, mends', c: hC({ iron: 20, planks: 10, food: 60 }), days: .6, bar: 2 },
  { n: 'WAR-WISE', d: 'fights as one: a shield wall when the arrows come, a volley at one mark, pikes set together against a charge, two to stand over anyone who falls, and their captain marked', s: 'shield wall, volleys, set pikes', c: hC({ steel: 10, relics: 1, food: 100 }), days: 1, bar: 4 }];
const HDRILL_RN = ['', 'I', 'II', 'III', 'IV'];
// the armoury: what every soldier carries (t: which of their arm's weapons it is) and wears. fire: the town level it needs
const HARMS_W = [
  { n: 'BRONZE ARMS', s: 'BRONZE', d: 'bronze and flint, what the yard had', e: 'what the yard had', dm: 1, t: 1 },
  { n: 'IRON ARMS', s: 'IRON', d: 'iron edges and heads: every blow a sixth harder', e: 'every blow a sixth harder', dm: 1.16, t: 2, c: hC({ wood: 20, iron: 40 }), forge: 2 },
  { n: 'STEEL ARMS', s: 'STEEL', d: 'tempered steel: every blow a third harder', e: 'every blow a third harder', dm: 1.33, t: 3, c: hC({ planks: 10, steel: 24 }), forge: 3 },
  { n: 'EMBER-FORGED ARMS', s: 'EMBER', d: 'steel quenched in the hearth: every blow half as hard again, and they shine', e: 'blows half as hard again', dm: 1.5, t: 4, c: hC({ ember: 20, steel: 30, crystal: 3 }), forge: 3, fire: 6 }];
const HARMS_A = [
  { n: 'PADDED COATS', s: 'PADDED', d: 'quilted cloth and leather', e: 'quilted cloth and leather', arm: 0 },
  { n: 'MAIL', s: 'MAIL', d: 'iron rings: blows hurt a twelfth less', e: 'blows hurt a twelfth less', arm: .08, c: hC({ iron: 50 }), forge: 2 },
  { n: 'PLATE', s: 'PLATE', d: 'steel plates over the mail: blows hurt a sixth less', e: 'blows hurt a sixth less', arm: .16, c: hC({ iron: 10, steel: 30 }), forge: 3 },
  { n: 'EMBER PLATE', s: 'EMBER', d: 'plate blackened in the hearth: blows hurt a quarter less', e: 'blows hurt a quarter less', arm: .24, c: hC({ ember: 20, steel: 40, relics: 2 }), forge: 3, fire: 6 }];
const HRANK = ['RECRUIT', 'SOLDIER', 'VETERAN', 'CHAMPION'], HRANK_XP = [0, 3, 10, 26];
const HSQ = [{ n: 'I', col: '#e2483b', dk: '#8f2f36' }, { n: 'II', col: '#5aa9e6', dk: '#2f5f8f' }, { n: 'III', col: '#ffd35a', dk: '#b8860b' }, { n: 'PK', col: '#9bcc68', dk: '#4a6c34' }];
const HORD = { post: 'AT THEIR POSTS', follow: 'WITH YOU', hold: 'HOLDING', move: 'MOVING', charge: 'CHARGING', flank: 'FLANKING', back: 'FALLING BACK' };
const HBARK = {
  follow: ['With you.', 'On your heel.', 'Lead on.'], hold: ['Holding here.', 'Not one step back.', 'Shields set.'], charge: ['Forward!', 'At them!', 'For the fire!'], flank: ['Round the side!', 'Quietly now.', 'Into their backs!'],
  back: ['Falling back!', 'Give ground!'], post: ['To our posts.', 'Back to the gates.'], focus: ['That one. Aye.', 'Marked.'], rally: ['For the fire!', 'Stand with the warden!', 'Hold fast!'], form: ['Form up!', 'Dress the line!'],
  kill: ['Down!', 'One less.', 'Next!'], hit: ['I am hit!', 'Cover me!', 'Stepping back!'], rest: ['Back in the line.', 'I can stand.'], down: ['Close the gap!', 'Hold the line!'],
  guard: ['Shield the warden!', 'To the warden!', 'Stand over them!'], arrows: ['Shields!', 'Arrows!'], bound: ['Thank you, warden.', 'That will hold.', 'I can fight.'], cheer: ['Hearthhold!', 'The fire holds!', 'We held!']
};
// what is on screen and in the air now (never saved): the squads as they stand (q), which are chosen (sel, a bit each), the wheel
const HARMY = { q: [], sel: 15, wheel: null, rally: 0, t: 0, guardT: 0, to: -1 };   // (to: the squad the yard's next recruits join, chosen on its card; -1: the yard chooses, 81-muster.js)
// (the horn is blown, a voice and never a note: 71-danger.js HCRY_OF)
SFX.drum = () => { for (const d of [0, .18]) { noise(.22, .5, 170, 55, 2.2, 'lowpass', d); noise(.045, .16, 700, 350, 1.2, 'bandpass', d); } };   // (a drum, struck twice: the skin, and the boom under it)
const hItem = id => IT[id] && IT[id].held ? IT[id] : null;

// ---------------- kept with the town ----------------
const hSqBlank = () => ({ o: 'post', x: 0, y: 0, dir: 0, form: 'line', dl: 1, dt: 0, dp: 0, ld: '', fw: '' });   // (ld: the member who leads it; fw: the member it follows on FOLLOW. 99-members.js)
function hArmyBlank() { return { army: [], fallen: [], sq: [0, 1, 2, 3].map(hSqBlank), aid: 0, kin: [], kinT: {}, kinSaw: hKinSawBlank(), arms: { w: 0, a: 0 } }; }   // (kinT: what the fire has learned for its kin; kinSaw: what it has seen of each beast. 19-emberkin.js)
function hArmyLoad(S, d) {
  Object.assign(HARMY, { q: [], sel: 15, wheel: null, rally: 0, t: 0, tab: 0, to: -1, wRaid: null });
  if (!S || !d) return; if (d.armyTo >= 0 && d.armyTo < 3) HARMY.to = d.armyTo | 0;   // (the squad the yard's recruits join, as chosen on its card: none in an old save)
  // (at: where they stood when the town was put down, and whether they waited in it: hSoldierUnit. An older save does not say)
  if (Array.isArray(d.army)) for (const [i, q] of d.army.slice(0, 40).entries()) { if (!Array.isArray(q) || !HCLS[q[2]]) continue; const at = Array.isArray(d.stood) ? d.stood[i] : null; S.army.push({ at: Array.isArray(at) && isFinite(at[0]) && isFinite(at[1]) ? at : null, id: ++S.aid, n: String(q[0]).slice(0, 12), sk: q[1] | 0, c: q[2], xp: max(0, num(q[3], 0)), hp: clamp(num(q[4], 1), .05, 1), sq: clamp(q[5] | 0, 0, 2), tr: max(0, q[6] | 0), k: max(0, q[7] | 0), w: max(0, q[8] | 0), day: max(0, q[9] | 0), raids: max(0, q[10] | 0), u: null, aw: 0 }); }
  if (Array.isArray(d.fallen)) S.fallen = d.fallen.filter(q => Array.isArray(q)).slice(-40).map(q => [String(q[0]).slice(0, 12), HCLS[q[1]] ? q[1] : 'blade', q[2] | 0, String(q[3] || '').slice(0, 40)]);
  if (Array.isArray(d.kin)) for (const q of d.kin.slice(0, 6)) if (Array.isArray(q) && typeof q[0] === 'string') S.kin.push({ id: ++S.aid, n: q[0].slice(0, 12), hp: clamp(num(q[1], 1), .05, 1), u: null, d: max(0, q[2] | 0), kl: max(0, q[3] | 0), zz: max(0, q[4] | 0) });   // (d: the day it was woken; kl: what it has put down; zz: asleep in the coals since that day. An older save says none of it)
  // (what the fire has learned for its kin, in the order it learned it, and what it has seen of each beast: 19-emberkin.js. A town from before the tree has learned nothing, and sees at its first look what there is to see)
  if (Array.isArray(d.kinT)) for (const id of d.kinT) if (typeof id === 'string' && hKinOf(id)) S.kinT[id] = 1;
  if (Array.isArray(d.kinSaw)) HKIN_LINES.forEach((L, i) => { S.kinSaw[L.k] = clamp(d.kinSaw[i] | 0, 0, 3); });
  HKIN.hush = 1; HKIN.roarT = 0;
  // (a town kept from before there were drills: its squads already knew what a drilled squad knows; and its soldiers carry what its forge gave them)
  if (Array.isArray(d.sq)) d.sq.slice(0, 4).forEach((q, i) => { if (!q) return; const o = q.o === 'follow' ? 'follow' : q.o === 'post' || !isFinite(q.y) ? 'post' : 'hold', dl = clamp(q.dl === undefined ? 2 : q.dl | 0, 1, 4), dt = (q.dt | 0) > dl && (q.dt | 0) <= 4 ? q.dt | 0 : 0; const fw = hMemKeyOk(q.fw), away = !WORLD.guest && !!fw && fw !== hMemMe(); S.sq[i] = { o: away && o === 'follow' ? 'post' : o, x: num(q.x, 0), y: num(q.y, 0), dir: num(q.dir, 0), form: HFORM.includes(q.form) && q.form !== 'column' ? q.form : 'line', dl, dt, dp: dt ? clamp(num(q.dp, 0), 0, 1) : 0, ld: hMemKeyOk(q.ld), fw: away ? '' : fw }; });   // (away: it followed a member who is not here as the town is opened, and goes to its post)
  S.arms = d.arms && typeof d.arms === 'object' ? { w: clamp(d.arms.w | 0, 0, HARMS_W.length - 1), a: clamp(d.arms.a | 0, 0, HARMS_A.length - 1) } : Array.isArray(d.army) ? { w: -1, a: -1 } : { w: 0, a: 0 };
}
function hArmySave() { const S = HS; return { stood: S.army.map(a => a.u && hAlive(a.u) ? [round(a.u.x), round(a.u.y), a.u.wait ? 1 : 0] : 0), army: S.army.map(a => [a.n, a.sk, a.c, r1(a.xp), a.dn ? .1 : r2(a.u && hAlive(a.u) ? a.u.hp / a.u.maxhp : a.hp), a.sq, a.tr | 0, a.k | 0, a.dn ? hWoundT(true) : a.w | 0, a.day | 0, a.raids | 0]), fallen: S.fallen, sq: S.sq.map(q => Object.assign({ o: q.o, x: round(q.x), y: round(q.y), dir: r2(q.dir), form: q.form, dl: q.dl || 1, dt: q.dt | 0, dp: round((q.dp || 0) * 1000) / 1000 }, q.ld ? { ld: q.ld } : null, q.fw ? { fw: q.fw } : null)), arms: S.arms, kin: S.kin.filter(k => !k.out).map(k => [k.n, r2(k.u && hAlive(k.u) ? k.u.hp / k.u.maxhp : k.hp), k.d | 0, k.kl | 0, k.zz | 0]), kinT: Object.keys(S.kinT), kinSaw: HKIN_LINES.map(L => S.kinSaw[L.k] | 0), armyTo: HARMY.to }; }

// ---------------- who they are ----------------
const hRankOf = a => { let r = 0; for (let i = 1; i < 4; i++) if (a.xp >= HRANK_XP[i]) r = i; return r; };
const hForgeLv = () => { const k = hKindOn('forge'); return k ? HS.lots[k].lv : 0; };
const hDrillOf = i => (HS.sq[i] && HS.sq[i].dl) || 1;
const hArmsW = () => clamp(HS.arms ? HS.arms.w : 0, 0, HARMS_W.length - 1), hArmsA = () => clamp(HS.arms ? HS.arms.a : 0, 0, HARMS_A.length - 1);
// (each look is drawn for every armour, every arm and every squad: SK 28 on)
const hSoldierSk = a => 28 + (hArmsA() * HCLS_K.length + HCLS_K.indexOf(a.c)) * 3 + a.sq;
const hGearKey = a => hLvOf('range') * 1e6 + hArmsW() * 1e5 + hArmsA() * 1e4 + hDrillOf(a.sq) * 100 + hRankOf(a) * 10 + a.sq + hTreeGearK() * 1e7;
const hPerkOf = a => { const r = hRankOf(a); return r >= 2 ? HPERK[a.c].slice(0, r - 1) : []; };
const hBarLv = () => { let l = 0; for (const k in HS.lots) { const L = HS.lots[k]; if (L.k === 'barracks') l = max(l, L.lv); } return l; };
const hFit = a => a.tr <= 0 && !(a.w > 0) && !a.aw && !a.dn;
const hAbed = a => a.w > 0 || !!a.dn;   // out of it: abed, or lying where they fell
function hArmyCap() { let n = 0, b = 0; for (const k in HS.lots) { const L = HS.lots[k]; if (L.k === 'barracks' && L.lv > 0) { n += hDef(L).troops; b++; } } return n + (n && hTierHas(4) ? 4 : 0) + hTreeArmy(b); }   // (muster rolls: 46-trees.js)   // (a walled town: room for four more, 45-tiers.js)
const hFreeHand = () => HS.folk.find(q => q.draft && !q.job && !q.out) || HS.folk.find(q => !q.job && !q.out && !q.in) || HS.folk.find(q => !q.job && !q.out);   // (the drafted first: they wait at the yard for it, 2.13)
// why nobody more can be taken on: the yard can be raised, or it is as big as it gets and every place in it is taken
const hArmyFull = () => 'no room: ' + (hBarLv() < HB.barracks.lv.length ? 'the ' + hNm('barracks', hBarLv()).toLowerCase() + ', raised, holds more' : 'all ' + hArmyCap() + ' places are taken');
function hTrainWhy(cls) {
  const C = HCLS[cls]; if (!hKindOn('barracks')) return hNmNeed('barracks', 1); /* (8.3: 'needs a DRILL YARD (BUILD: ...)') */ if (C.need && hBarLv() < C.need) return hNmNeed('barracks', C.need); /* (5.7: 'needs the drill yard raised to a BARRACKS') */ if (C.heal && !hKindOn('healer')) return hNmNeed('healer', 1); /* (8.3: "needs a HEALER'S HUT (BUILD: ...)") */ if (HS.army.length >= hArmyCap()) return hArmyFull();
  if (!hTrainPick()) return HTRN_NOBODY; return hLackSay(C.c);   // (8.2: nobody idle, a hand is taken from a yard: only with nobody at all is there no one. 8.3: short, with numbers: 'needs 6 iron, you have 5')
}
// (2.13: one of the town's people leaves their work and waits at the yard with no trade, so that TRAIN has someone to take.
// The one whose work matters least goes first: made goods before gathered, gathered before food. Not trained by the
// next day, they go back to work)
function hDraftOne() {
  const S = HS, F = S.folk, pick = hJobDraftPick();   // (the least needed hand, as the jobs board has it: never the last at food or wood unasked. 92-people.js)
  if (!pick) { sfx('deny'); hSay(F.some(f => f.job) ? 'Nobody can be spared without leaving the town short of food or wood: choose who in TOWN > PEOPLE.' : 'Nobody is at work to draft. More people come when there are beds for them: raise a tent.', '#ff9a8a'); return false; }
  const was = hDef(S.lots[pick.job]).n.toLowerCase(); pick.was = pick.job; hFolkFree(pick); pick.free = 0; pick.draft = 1; pick.draftDay = hTownDay(); hDirty(); sfx('ui');   // (was: their yard is kept for them, and they go back to it if not trained)
  hSay(pick.n + ' leaves the ' + was + ' and waits at the yard. TRAIN them now, or they go back to work tomorrow.', '#8ff5e6'); return true;
}
function hTrain(cls) {
  if (hTrainWhy(cls)) { sfx('deny'); return false; } const C = HCLS[cls], F = HS.folk, p = hTrainPick(), f = p.f, sq = hMemJoin(), wk = hTrainFar(f);   // (4.5: the chosen squad, or the first with room: 81-muster.js. 8.2: one idle, else a hand from the yard chosen; and from where they stood, they walk to the yard)
  F.splice(F.indexOf(f), 1); hPay(C.c, 'training a ' + C.n.toLowerCase());
  HS.army.push({ id: HS.aid = (HS.aid | 0) + 1, n: f.n, sk: f.sk, c: cls, xp: hTech('veteran') ? HRANK_XP[1] : 0, hp: 1, sq, tr: round(C.t * 60 * (hCreed('drill') ? .5 : 1)), k: 0, w: 0, u: null, aw: 0, day: hTownDay(), raids: 0, wk });   // (day: when they took up arms; raids: raids stood. 67-fallen.js tells them at the end. wk: where they set out for the yard from, not kept in a save)
  hSay(f.n + (p.from ? ' leaves the ' + p.from + ' and takes up the ' : ' takes up the ') + C.w + ', for Squad ' + HSQ[sq].n + '. ' + (wk ? 'Off to the yard to train.' : 'Training at the yard.') + (p.last ? ' Nobody brings in ' + p.last + ' now.' : ''), p.last ? '#ff9a8a' : '#8ff5e6'); hAssign(); hDirty(); sfx('craft', 0); return true;   // (8.2: the feed names who, and from where)
}
// a soldier is let go: back to the town, with no trade
// a soldier moved to another squad (their body goes over to it in hArmyTick)
function hArmyTo(a, s) { if (!a || a.aw || !HSQ[s] || s > 2) { sfx('deny'); return false; } if (a.sq === s) return false; if (!hSqOk(a.sq) || !hSqOk(s)) return false; const lone = !hSqCount(s); a.sq = s; if (lone) HS.sq[s].ld = hMemNow(); sfx('ui'); hDirty(); return true; }   // (between squads whoever asks may order; an empty one is theirs from then on: 99-members.js)
function hDismiss(a) {
  const S = HS, i = S.army.indexOf(a); if (i < 0) return; if (a.dn || a.aw) { sfx('deny'); return; } if (!hSqOk(a.sq)) return; S.army.splice(i, 1); const u = a.u; if (u) u.gone = true;
  const f = hFolkNew(a.n, a.sk, null); if (u && hAtHome(u.x) && abs(u.y - 184) < 60) { f.x = f.px = u.x; f.y = f.py = clamp(u.y, HPLAN.r0, HPLAN.r1); } S.folk.push(f); hSay(a.n + ' has laid down arms.'); hAssign(); hDirty(); sfx('ui');
}
// what a soldier is: their arm, their rank, their squad's drill, and what the armoury gives them (the light arms wear less of it)
function hSoldierStats(a, u) {
  const C = HCLS[a.c], r = hRankOf(a), W = HARMS_W[hArmsW()], A = HARMS_A[hArmsA()], dl = hDrillOf(a.sq), k = u.maxhp ? u.hp / u.maxhp : a.hp, tav = hKindOn('tavern'), P = r >= 2 ? a.c : '', P2 = r >= 3 ? a.c : '';
  u.maxhp = round(C.hp * (1 + BALANCE_CONFIG.econ.soldier.hpRank * r) * (hTech('elite') ? 1.2 : 1)); u.hp = max(1, round(u.maxhp * k)); u.kit = C.kit; u.dm = C.dm * (1 + BALANCE_CONFIG.econ.soldier.dmRank * r) * W.dm * (tav ? 1.05 : 1); u.sh = (C.sh || 0) + (P === 'blade' ? .1 : 0); u.arm = (C.arm || 0) + A.arm * (C.light || a.c === 'bow' ? .6 : 1);   // (bows, scouts and medics go lighter)
  if (a.c === 'bow') u.dm *= 1 + hBowK();   // (the archery range: 36-buildings.js)
  u.dm *= hVocK('army') * hRareK('sdm');   // (a great fire's soldiers hit the harder: 61-modes.js. 9.11: blacksteel heads, a rare work: 88-satchel.js)
  u.spd = C.spd; u.skill = min(.95, .5 + .12 * r + .03 * (dl - 1)); u.nerve = 58 + 9 * r + 4 * (dl - 1) + (tav ? 6 : 0) + hRealmNerve() + (hTech('banners') ? 12 : 0); u.light = C.light || 0; u.fastK = a.c === 'scout' ? 1 : 0; u.sneak = a.c === 'scout' ? 1 : 0; u.name = a.n;
  // the arts of the ranks (12-units.js asks for each where a blow is struck or taken)
  u.riposte = P2 === 'blade'; u.rch = P === 'pike' ? 4 : 0; u.impale = P2 === 'pike'; u.rng = (P === 'bow' ? 1.16 : 1) * (a.c === 'bow' ? (1 + hBowK() / 2) * (hTech('skirm') ? 1.2 : 1) : 1); u.twin = P2 === 'bow'; u.sunder = P === 'axe'; u.whirl = P2 === 'axe'; u.dodge = P === 'scout' ? .15 : 0; u.cutter = P2 === 'scout';
  u.medic = C.heal ? 1 + (r >= 2 ? 1 : 0) + (r >= 3 ? 1 : 0) : 0; u.ins = r >= 2 ? r - 1 : 0;
  u.look = hLookMan(SK[hSoldierSk(a)] || SK[28], hItem(C.wid[W.t]) || hItem(C.wid[3]) || hItem('copper_shortsword'), C.off ? IT.shield : null, { kit: C.lk }); u.gkey = hGearKey(a); u.rank = C.heal ? 3 : hRankFor(u);
}
function hSoldierUnit(a) {
  // (the game taken up again with the squad out in the wild: they stand where they stood, and are not back in the town. at: hArmyLoad)
  const q = HARMY.q[a.sq], at = a.at, out = hClaimGap(q.goal ? q.goal[0] : q.ax, q.goal ? q.goal[1] : q.ay) > BALANCE_CONFIG.orders.waitR, kept = out && at && !at[2] && hInCountry(at[0], at[1], 30) && !hFree(at[0], at[1], 4, 0), away = out && !kept; a.at = null;
  let x = kept ? at[0] : q.ax + ((a.id * 37) % 21) - 10, y = kept ? at[1] : q.ay + ((a.id * 53) % 15) - 7; if (away || hFree(x, y, 4, 0)) { x = hMid() + ((a.id * 37) % 60) - 30; y = HPLAN.walk + ((a.id * 11) % 14); }   // (out of bed with the squad away: to the town, to wait: 65-orders.js)
  const u = hUnit({ team: 0, x, y, man: 1, a, brain: HCLS[a.c].heal ? hMedicBrain : null, onFall: hSoldierFall, onKill: hSoldierKill, onRest: hSoldierRest, onRout: hSoldierRout }); hSoldierStats(a, u); u.hp = max(1, round(u.maxhp * a.hp)); u.mor = u.nerve; a.u = u; hJoin(q, u); if (away) u.wait = 1; return u;
}
function hSoldierKill(u, v) { if (u.a && v.team !== 0 && !v.prey) hCredit(u.a, u, v); }
function hSoldierRest(u, on) { hBark(u, fpick(on ? HBARK.hit : HBARK.rest), on ? '#ff9a8a' : '#fff1a8'); }
function hSoldierRout(u) { const q = u.sq; if (q && HU.t - (q.routT || -999) > 300) { q.routT = HU.t; hBark(u, 'Run!', '#ff9a8a'); if (u.a) hSay(u.a.n + ' has lost heart, and runs.', '#ff9a8a'); } }
function hCredit(a, u, v) { a.k++; if (Math.random() < .35) hBark(u, fpick(HBARK.kill)); hXp(a, u, v.cap ? 3 : v.mass > 1.4 ? 1.5 : 1); }
// a soldier learns by living through it: by kills, and a medic by those they bind. A new rank is told, with its art
function hXp(a, u, n) {
  const r0 = hRankOf(a); a.xp += n; const r = hRankOf(a); G.dirty = true; if (r <= r0) return;
  const P = r >= 2 ? HPERK[a.c][r - 2] : null; hRaidNote('prom', a.n); if (u && hAlive(u)) { hSoldierStats(a, u); u.hp = u.maxhp; }
  if (hRaidOn()) { (HARMY.promQ = HARMY.promQ || []).push([a, r, P, u]); return; }   // (1.6: in a raid the words wait for the report card, 67-fallen.js hFallenAfter; the rank itself is theirs at once)
  hPromSay(a, r, P, u);
}
// where each squad stands when the order is only to keep the town: I at the west gate, II at the east, III and the pack by
// the fire. When a horn has sounded from one road, the first two both stand to it (a watchtower that has seen both keeps them split)
function hPostFor(i) {
  const S = HS, mid = hMid(), half = hTownHalf(), R = S.raid, one = R && R.st !== 'end' && R.side && !(R.two && (hKindOn('tower') || hSanctWatch())) ? R.side : 0;
  if (i === 2) return [mid + 42, HPLAN.walk + 16, one ? (one < 0 ? PI : 0) : PI / 2]; if (i === 3) return [mid - 46, HPLAN.walk + 20, one ? (one < 0 ? PI : 0) : PI / 2];
  const sg = one || (i === 0 ? -1 : 1), deep = one && (i === 0 ? -1 : 1) !== one ? 34 : 0;
  return [mid + sg * (half - 30 - deep), HPLAN.walk - 2, sg < 0 ? PI : 0];
}
// the squads themselves: made when the world opens, and kept whether anyone is in them or not
function hArmyBegin() {
  const S = HS, A = HARMY, c = HU.cmd; A.q = []; A.wheel = null; A.sel = 15;
  for (let i = 0; i < 4; i++) {
    const Q = S.sq[i] || (S.sq[i] = hSqBlank()), q = hSquad({ team: 0, slot: i, dl: i < 3 ? Q.dl || 1 : 2, col: HSQ[i].col, keep: 1, home: [hMid(), HPLAN.walk], side: [-38, 38, 0, 0][i], back: i === 2 ? 46 : i === 3 ? 30 : 26, form: HFORM.includes(Q.form) ? Q.form : (Q.form = 'line'), see: 300 }); A.q.push(q);   // (1.9: a saved formation that is no name becomes LINE)
    if (Q.o === 'follow' && c) { q.ord = 'follow'; q.ax = c.x; q.ay = c.y + 20; q.leashOk = 1; }   // (leashOk: out past the leash with you, they were asked about it before the town was put down)
    else if (Q.o === 'hold' && hInCountry(Q.x, Q.y, 20)) { q.ax = Q.x; q.ay = Q.y; q.dir = Q.dir; } else { Q.o = 'post'; const P = hPostFor(i); q.ax = P[0]; q.ay = P[1]; q.dir = P[2]; }
  }
  for (const a of S.army) a.u = null; for (const k of S.kin) k.u = null;
}

// ---------------- one tick of the army ----------------
function hArmyTick() {
  const S = HS, A = HARMY, c = HU.cmd; if (!S || !A.q.length) return; A.t++; if (A.rally > 0) A.rally--;
  const W = A.wheel; if (W) { const shut = !c || c.st === 'down' || UI.open || G.dialog || TOWN.cmdv; if (shut || (W.tap && ++W.t > 900)) A.wheel = null; else { G.slowT = max(G.slowT, 2); if (!W.tap) { W.t++; if (!W.thumb && !keys[HKEY.orders]) hWheelClose(false); } } }   // (7.2: by the thumb, it closes when the thumb lifts: 14-main/3-touch.js)
  const fire = [hMid(), HPLAN.fire];
  if (!S.arms || S.arms.w < 0) { const t = clamp(hForgeLv() - 1, 0, 2); S.arms = { w: t, a: t }; }   // (a town from before the armoury: what its forge had made them)
  if (A.t % 30 === 0) hDrillTick(30);
  for (const a of S.army.slice()) {
    if (a.dn) { hDownTick(a); continue; }
    if (hWoundTick(a)) { if (a.u && !a.u.gone && !a.u.dead) { a.u.gone = true; a.u = null; } continue; }   // (abed: the clock stands still while a raid is on, 80-wounds.js; and abed is abed: one lying wounded has no figure in the field. One called to arms is no longer abed: a.cl)
    if (a.aw) continue;   // (out on a mission: the war table brings them home)
    if (a.tr > 0) { if ((a.tr -= hTrainK()) <= 0) { a.tr = 0; a.wk = null; hSay(a.n + ' has finished training: ' + hNmA(HCLS[a.c].n.toLowerCase()) + ' of Squad ' + HSQ[a.sq].n + '.', '#ffd35a'); sfx('quest', 0); G.dirty = true; } continue; }
    let u = a.u; if (u && (u.gone || u.dead)) u = a.u = null; if (!u) { u = hSoldierUnit(a); hYardOut(a, u); }   // (fresh from the yard: they step out from where they drilled, 81-muster.js)
    if (a.cl > 0) a.cl--;   // (called up from bed: the wound they fight with, 80-wounds.js)
    if (u.gkey !== hGearKey(a)) hSoldierStats(a, u);
    if (u.sq !== A.q[a.sq]) hJoin(A.q[a.sq], u);   // (moved to another squad in the ledger)
    if ((HU.t + a.id) % 30 === 0 && u.hp < u.maxhp && HU.t - (u.hurtT | 0) > 300) u.hp = min(u.maxhp, u.hp + (hypot(u.x - fire[0], u.y - fire[1]) < 130 && S.fire ? 3 : 1));
  }
  hKinTick(); hWoundsWatch(); hDragTick(); hYardTick();   // (a raid's end settles its wounds; the fallen dragged clear: 80-wounds.js; the trainees at the yard: 81-muster.js)
  for (let i = 0; i < 4; i++) hSquadKeep(i);
  // you are struck, with something on you: every soldier near makes it theirs, whatever their order (65-orders.js)
  if (HU.t % 10 === 0) hGuardWarden(c);
  hSqOrdersTick();
}
// a squad's standing order, kept true: at their posts they go back to them; a charge with nobody left to charge stands where it ended;
// and whatever comes inside the town brings out the squads posted in it
function hSquadKeep(i) {
  const S = HS, q = HARMY.q[i], Q = S.sq[i]; q.dl = i < 3 ? Q.dl || 1 : 2; if (!q.n) { if (Q.o !== 'follow' && Q.o !== 'post' && !HS.army.some(a => a.sq === i && hFit(a))) Q.o = 'post'; return; }   // (4.4: nobody of it able to stand. Not the first tick after a reload, before the squad has counted the soldiers just stood up: the order is kept)
  if (HU.t % 20 !== i * 3) return; q.form0 = q.form0 || Q.form;
  if (q.ord === 'charge' && !q.fn && !q.goal && !hAlive(q.tgt) && q.idleT > 90) { if (Q.o !== 'post') { hOrderEnd(i, 'won'); return; } q.ord = 'hold'; q.ax = q.cx; q.ay = q.cy; q.sally = 0; q.form = Q.form; q.key = ''; }   // (65-orders.js: the order ends)
  if (q.ord !== 'flank' && q.ord !== 'charge' && q.form === 'column' && !q.goal) { q.form = Q.form; q.key = ''; }
  if (Q.o === 'post') {
    const P = hBeatAt(i, q, hPostFor(i)), mid = hMid(), half = hTownHalf(); let foe = null, fd = 1e9, out = 0;   // (on a quiet day, the next stop of its beat: 43-defence.js)
    for (const o of HU.list) { if (!hAlive(o) || o.team === 0 || o.calm || o.flee > 0 || abs(o.x - mid) > half + 4 || o.y < 104 || o.y > 276) continue; const d = hypot(o.x - q.cx, o.y - q.cy); if (d < fd && hHostile(q.units[0], o, d)) { fd = d; foe = o; } }
    if (!foe && (foe = hInterceptFoe(q, i))) out = 1;   // (out of a raid, a gate squad goes out to whatever comes up the road to its gate)
    if (!foe && (foe = hPostFoe(q, i))) out = abs(foe.x - mid) > half + 4 || foe.y < 104 || foe.y > 276 ? 1 : 0;   // (4.6: and to any fight near its post, in a raid or out of one; back after it: 81-muster.js)
    if (hPostLeash(q, i)) return;   // (out on the road, no further from the post than its leash: 81-muster.js)
    if (foe) { if (q.ord !== 'charge') { q.ord = 'charge'; q.sally = out ? 2 : 1; q.goal = null; hBark(q.units.find(hAlive), out ? 'At the gate! With me!' : 'They are inside!', '#ff9a8a'); } q.tgt = hAlive(q.tgt) ? q.tgt : foe; }
    else if (q.ord === 'hold' && !q.goal && hypot(q.ax - P[0], q.ay - P[1]) > 8) hSquadGo(q, P[0], P[1], P[2]);
    else if (q.ord === 'follow') { hSquadGo(q, P[0], P[1], P[2]); }
    return;
  }
  if (q.ord === 'follow') Q.o = 'follow'; else { Q.o = 'hold'; Q.x = q.goal ? q.goal[0] : q.ax; Q.y = q.goal ? q.goal[1] : q.ay; Q.dir = q.gdir === null ? q.dir : q.gdir; }
}
// ---------------- drill: how well a squad thinks ----------------
// learned at the barracks, a squad at a time, while the squad goes on keeping the town; a war college teaches twice as fast
const hDrillDays = n => HDRILL[n].days / (hBarLv() >= 5 ? 2 : 1) / (hCreed('drill') ? 1.33 : 1) / hTreeDrillK();
function hDrillWhy(i) {
  const Q = HS.sq[i], D = HDRILL[(Q.dl || 1) + 1]; if (!D) return 'as well drilled as soldiers get'; if (Q.dt) return 'drilling now';
  if (hBarLv() < D.bar) return hNmNeed('barracks', D.bar);   // (8.3: named and priced, as its card's RAISE asks it; with no yard, 'needs a DRILL YARD (BUILD: ...)')
  if (!HS.army.some(a => a.sq === i)) return 'nobody in the squad to drill'; return hLackSay(D.c);
}
// (8.3: what a squad's next drill waits on beyond goods, for the page to say once: { n, s: its 'needs', kind })
function hDrillHard(i) { const Q = HS.sq[i], n = (Q.dl || 1) + 1, why = hDrillWhy(i); return HDRILL[n] && !Q.dt && why.startsWith('needs ') && !/ you have /.test(why) ? { n: 'DRILL ' + HDRILL_RN[n], s: why, kind: 'barracks' } : null; }
function hDrill(i) {
  if (hDrillWhy(i)) { sfx('deny'); return false; } const Q = HS.sq[i], n = (Q.dl || 1) + 1; hPay(HDRILL[n].c, 'the drill'); Q.dt = n; Q.dp = 0;
  hSay('Squad ' + HSQ[i].n + ' goes to the yard to drill: ' + HDRILL[n].n.toLowerCase() + '.', '#8ff5e6'); sfx('drum', 0); hDirty(); return true;
}
function hDrillTick(n) {
  const S = HS; if (hBarLv() < 1) return;   // (no yard: the drill waits)
  for (let i = 0; i < 3; i++) {
    const Q = S.sq[i]; if (!Q.dt) continue; Q.dp += n / (hDrillDays(Q.dt) * 36000); if (Q.dp < 1) continue;
    Q.dl = Q.dt; Q.dt = 0; Q.dp = 0; const D = HDRILL[Q.dl], q = HARMY.q[i]; if (q) { q.dl = Q.dl; q.key = ''; }
    hTold('Squad ' + HSQ[i].n + ' is ' + D.n.toLowerCase() + ' now: it ' + D.s + '.', '#8ff5e6', 'SQUAD ' + HSQ[i].n + ': DRILL ' + HDRILL_RN[Q.dl], D.n.toLowerCase() + ': ' + D.s, '#8ff5e6', HUI_IC.sword); sfx('quest', 0); hDirty();
  }
}
// the armoury: better arms and armour for every soldier at once
function hArmsWhy(k) {
  const L = k === 'w' ? HARMS_W : HARMS_A, T = L[(HS.arms[k] | 0) + 1]; if (!T) return 'the best there is';
  if (hForgeArms() < T.forge) return hNmNeed('forge', max(1, T.forge - hSpoilMetal())); /* (5.7: 'needs the bloomery raised to a BLACKSMITH'S FORGE') */ /* (with the craft of the smiths of strongholds taken: 53-conquest.js) */ const nf = hTreeArmsFire(T); if (nf && HS.fire < nf) return hNeedFire(nf);
  return hLackSay(T.c);   // (8.3: 'needs 40 iron, you have 9')
}
// (8.3: what the armoury's next waits on beyond goods (a bigger forge, or a bigger fire), for the page to say once)
function hArmsHard(k) { const L = k === 'w' ? HARMS_W : HARMS_A, T = L[(HS.arms[k] | 0) + 1], why = hArmsWhy(k); return T && why.startsWith('needs ') && !/ you have /.test(why) && !hOrders().some(o => o.k === 'army' && o.ref === k) ? { n: T.n, s: why, kind: hForgeArms() < T.forge ? 'forge' : 'fire' } : null; }
// (paid now, and made at the forge for a while before every soldier has it: 52-works.js. Pressed again, it is stopped)
function hArmsUp(k) { return hOrderArmy(k); }
// ---------------- the medic ----------------
// they look about them for whoever needs them most: anyone of theirs lying down first, then the worst hurt. They go to
// them (a foe at their own elbow is fought first), bind them, and otherwise keep to the back of the squad like a bow
function hCareFor(u) {
  let best = null, bs = 1e9; const R = 200;
  for (const a of HS.army) { const o = a.u; if (!a.dn || !o || o.gone || o.careBy && o.careBy !== u && hAlive(o.careBy)) continue; const d = hDist(u, o); if (d > R || hCount(o.x, o.y, 34, 0, true) > 1) continue; if (d - 120 < bs) { bs = d - 120; best = o; } }
  if (best) return best;
  hNear(u.x, u.y, 130, o => { if (!hAlive(o) || o.team !== 0 || o === u || o.kin || !o.man || o.hp >= o.maxhp * .62 || (o.healT | 0) > HU.t) return; const s = o.hp / o.maxhp * 100 + hDist(u, o) * .25 - (o === HU.cmd ? 12 : 0); if (s < bs) { bs = s; best = o; } });
  return best;
}
function hMedicBrain(u) {
  const q = u.sq, lv = u.medic | 0; if (!q || u.rest || q.ord === 'back') { u.care = null; hSqBrain(u); return; }
  if ((HU.t + u.id) % 15 === 0 || (u.care && !(u.care.st === 'down' ? u.care.a && u.care.a.dn : hAlive(u.care) && u.care.hp < u.care.maxhp * .9))) u.care = hCareFor(u);
  if (u.healCd > 0) u.healCd--;
  if (lv >= 3 && (HU.t + u.id) % 60 === 0) hNear(u.x, u.y, 44, o => { if (hAlive(o) && o.team === 0 && o.man && o.hp < o.maxhp) o.hp = min(o.maxhp, o.hp + 2); });
  const p = u.care, near = hFoeNear(u, 20);
  if (!p || (near && !(p.st === 'down' && hDist(u, p) < 12))) { u.bindN = 0; hSqBrain(u); return; }
  const d = hDist(u, p); u.atSlot = false; u.tgt = null;
  if (d > 10) { u.bindN = 0; hWalkTo(u, p.x - (p.x > u.x ? 7 : -7), p.y, d > 40 ? 1.25 : 1); return; }
  u.ang = atan2(p.y - u.y, p.x - u.x); u.face = p.x >= u.x ? 1 : -1; u.brace = 1;
  if (p.st === 'down') {   // the fallen: a few breaths of work, and they stand
    p.careBy = u; if ((u.bindN = (u.bindN | 0) + 1) % 20 === 0) hFx('ring', p.x, p.y - 4, { life: 14, r: 8, col: '#7ddc6f' });
    if (u.bindN >= (lv >= 3 ? 75 : 150)) { u.bindN = 0; u.care = null; hMedicRaise(p.a, u); }
    return;
  }
  if (u.healCd > 0) return;
  const n = round(p.maxhp * (lv >= 2 ? .25 : .18)); p.hp = min(p.maxhp, p.hp + n); p.healT = HU.t + 150; if (p.rest && p.hp > p.maxhp * .58) { p.rest = 0; if (p.sq) p.sq.key = ''; }
  u.healCd = lv >= 2 ? 170 : 240; u.care = null; hPopAt(p.x, p.y - 24, '+' + n, '#7ddc6f'); hFx('ring', p.x, p.y - 4, { life: 18, r: 12, col: '#7ddc6f' }); if (p.onScreen) sfx('heal', 120);
  if (Math.random() < .3) hBark(u, fpick(['Hold still.', 'There. Back in it.', 'Only a scratch.']), '#7ddc6f'); if (u.a) hXp(u.a, u, .34);
}
function hMedicRaise(a, m) {
  const u = a && a.u; if (!a || !a.dn || !u || u.gone) return; a.dn = null; u.careBy = null; u.st = 'idle'; u.hp = round(u.maxhp * .3); u.inv = 60; u.mor = max(u.mor, 55); u.rest = 1; u.flee = 0; if (u.sq) u.sq.key = '';
  hRaidNote('saved', a.n); hSay(m.name + ' gets ' + a.n + ' back on their feet.', '#7ddc6f'); hPopAt(u.x, u.y - 26, 'SAVED', '#7ddc6f'); hFx('ring', u.x, u.y - 4, { life: 24, r: 16, col: '#7ddc6f' }); if (u.onScreen) sfx('heal', 60);
  hBark(u, fpick(HBARK.bound), '#7ddc6f'); if (m.a) hXp(m.a, m, 1); G.dirty = true;
}
// ---------------- down, and what becomes of them ----------------
function hSoldierFall(u, by) {
  const a = u.a; if (!a || a.dn) return false; u.st = 'down'; u.flee = 0; u.rest = 0; u.dragDone = 0; a.dn = { t: hDownT(), where: hWhere(u.x, u.y) }; hRaidNote('down', a.n); sfx('downed', 0);   // (4.13: twenty seconds, and a call that is heard wherever you are: 80-wounds.js)
  hSay(a.n + ' is down ' + a.dn.where + (HU.cmd && hDist(u, HU.cmd) > 200 ? ', ' + hPaces(hDist(u, HU.cmd)) + ' paces ' + hDirWord(u.x - HU.cmd.x, u.y - HU.cmd.y) + ' of you' : '') + '!', '#ff9a8a'); if (u.sq) { u.sq.key = ''; const b = u.sq.units.find(o => o !== u && hAlive(o) && hDist(o, u) < 120); if (b) hBark(b, Math.random() < .5 ? a.n + ' is down!' : fpick(HBARK.down), '#ff9a8a'); }
  if (!HS.told.down) { HS.told.down = 1; hNarrate('A soldier down is not a soldier dead. Reach them and bind them (' + hKeyE() + '), or hold the ground they lie on, and they will live.', () => HS.army.some(q => q.dn)); }   /* (6.15: only while someone is still down) */
  G.dirty = true; return true;
}
function hDownTick(a) {
  const D = a.dn, u = a.u, K = HARMYK().down, c = HU.cmd; if (!u || u.gone) { hDownEnd(a, Math.random() < .5, false); return; }
  if (u.onScreen && HU.t % K.ring === 0) { hFx('ring', u.x, u.y - 3, { life: 30, r: 22, col: '#ff4a3d' }); HDOWNV.ring = G.time; }   // (red rings go out from where they lie)
  if (u.careBy && hAlive(u.careBy) && hDist(u.careBy, u) < 14) return;   // (a medic at their side: their time stands still)
  if (c && hAlive(c) && hDist(c, u) < K.pause) return;   // (and while the warden stands by them)
  if ((D.t -= hDownRate()) > 0) return;   // (several down at once: each one's time runs slower)
  const fr = hCount(u.x, u.y, 70, 0, false), fo = hCount(u.x, u.y, 70, 0, true), healer = !!hKindOn('healer');
  hDownEnd(a, Math.random() < clamp((healer ? .8 : .5) + (fr && !fo ? .25 : 0) - (fo && !fr ? .3 : 0) + (fr > fo ? .1 : 0) - (a.cl > 0 ? HARMYK().wound.call.worse : 0), .08, .97), false);   // (called up from bed and down again: worse)
}
// settled: on their feet (you bound them), carried home (to bed: how long, by how the fight went; lost, when the caller
// knows it: 80-wounds.js), or a name on the hearth stones
function hDownEnd(a, saved, byYou, lost) {
  const S = HS, D = a.dn, u = a.u; if (!D) return; a.dn = null; const healer = !!hKindOn('healer');
  if (saved && byYou && u && !u.gone) { u.st = 'idle'; u.hp = round(u.maxhp * .35); u.inv = 60; u.mor = max(u.mor, 62); u.rest = 0; if (u.sq) u.sq.key = ''; hRaidNote('saved', a.n); hSay('You get ' + a.n + ' back on their feet.', '#7ddc6f'); G.dirty = true; return; }
  if (u) { if (saved) u.gone = true; else { u.st = 'idle'; u.dead = true; u.deadT = 0; u.a = null; } a.u = null; }
  if (saved) { hWoundGive(a, lost); hRaidNote('saved', a.n); hSay(a.n + ' is carried home alive' + (hWoundHold() ? ', wounded: abed until the raid is over, and a while after.' : ', wounded: abed ' + hClock(a.w) + (healer ? ' (the healer has them).' : '.')), '#ff9a8a'); }
  else { const i = S.army.indexOf(a); if (i >= 0) S.army.splice(i, 1); S.fallen.push([a.n, a.c, hTownDay(), D.where]); if (S.fallen.length > 40) S.fallen.shift(); hRaidNote('fell', a.n); hSay(a.n + ' died ' + D.where + '.', '#ff6b6b', { imp: 1 }); hFallenCard(a, D.where); }   // (1.6: their card, a marker in the burial ground, the heart of their squad and the town: 67-fallen.js)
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
  const K = HARMYK().down; for (const a of HS.army) { const u = a.u; if (!u || u.gone) continue; if (a.dn) put(u.x, u.y, K.reach + (HWD.act && HWD.act.n === a ? K.keep : 0), { label: 'bind ' + a.n + ': they are down', ref: a, hold: K.hold, h: 20, tough: 1, urgent: 1, act: () => hCarry(a) }, -40); else if (!HWD.danger && hBindable(a)) put(u.x, u.y, 15, { label: "bind " + a.n + "'s wounds", ref: a, hold: 40, h: 28, act: () => hBind(a) }, 4); }   // (4.13: from a little way off, a shove while at it does not break it (keep), nor a blow taken on the way: 15-warden.js tough)
}
// you fell, and were carried home: whoever was with you came too
// (every squad, after every fall, wherever the warden wakes: a squad left out in the country with nobody to lead it is a
// squad lost. Only the ones out on the war table's errands are not here to be called: 64-waking.js asks)
function hArmyRecall() {
  const A = HARMY; for (let i = 0; i < 4; i++) { const q = A.q[i], Q = HS.sq[i]; if (!q || !Q) continue; Q.o = 'post'; const P = hPostFor(i); q.ord = 'hold'; q.goal = null; q.path = null; q.tgt = null; q.ax = P[0]; q.ay = P[1]; q.dir = P[2]; q.key = ''; hSlots(q); for (const u of q.units) if (u.st !== 'down') { u.x = u.px = u.sx; u.y = u.py = u.sy; u.flee = 0; u.tgt = null; u.path = null; } }
}

// ---------------- orders ----------------
const hSelList = () => { const out = []; for (let i = 0; i < 4; i++) if (HARMY.sel >> i & 1 && HARMY.q[i] && HARMY.q[i].n) out.push(i); return out; };
function hOrder(o, x, y, foe, bits) {
  const S = HS, A = HARMY, c = HU.cmd, L = hSqMay(bits === undefined ? hSelList() : [0, 1, 2, 3].filter(i => bits >> i & 1 && A.q[i] && A.q[i].n)); if (!L.length) { sfx('deny'); return false; } let first = null, done = 0;   // (bits: the squads a friend had chosen in their own game. Only those whoever orders may order take it: 99-members.js)
  L.forEach((i, k) => {
    const q = A.q[i], Q = S.sq[i], off = (k - (L.length - 1) / 2) * 58, lead = q.units.find(hAlive); first = first || lead;
    if (o === 'focus') { q.tgt = foe; done++; return; }
    if (o === 'form') { const F = ['line', 'wedge', 'ring', 'loose'], f = F.includes(x) ? x : F[(F.indexOf(Q.form) + 1) % 4]; Q.form = f; if (q.form !== 'column') { q.form = f; q.key = ''; } done++; return; }   // (a position is no formation: the wheel's slice cycles it)
    if (o === 'flank') { const fx = q.fn ? q.fx : foe ? foe.x : NaN, fy = q.fn ? q.fy : foe ? foe.y : NaN; if (!isFinite(fx)) return; if (!q.fn) { q.fx = fx; q.fy = fy; q.fn = 1; } const a = atan2(fy - q.cy, fx - q.cx), side = (-sin(a) * (x - fx) + cos(a) * (y - fy)) >= 0 ? 1 : -1; if (!hFlank(q, side)) return; Q.o = 'hold'; q.sally = 0; done++; return; }
    q.tgt = null; q.tgtWas = 0; q.sally = 0; q.way = null; q.quietT = 0; q.farT = 0; q.routEnd = 0; q.fought = 0; for (const u of q.units) { u.dart = 0; u.wait = 0; if (o === 'charge') { u.rest = 0; q.key = ''; } }
    if (q.form === 'column') { q.form = Q.form; q.key = ''; }
    if (o === 'follow') { q.ord = 'follow'; q.goal = null; q.path = null; Q.o = 'follow'; Q.fw = hCoOn() ? hMemNow() : ''; }
    else if (o === 'post') { Q.o = 'post'; const P = hPostFor(i); hSquadGo(q, P[0], P[1], P[2]); }
    else if (o === 'hold') { const dir = q.fn && q.fd < 320 ? atan2(q.fy - y, q.fx - x) : hypot(x - q.cx, y - q.cy) > 30 ? atan2(y - q.cy, x - q.cx) : c ? c.ang : q.dir; hSquadGo(q, x - sin(dir) * off, y + cos(dir) * off, dir); Q.o = 'hold'; }
    else if (o === 'charge') { q.ord = 'charge'; q.goal = foe ? null : [x - sin(q.dir) * off * .5, y + cos(q.dir) * off * .5]; q.path = null; q.idleT = 0; if (foe) { q.tgt = foe; q.tgtWas = 1; } Q.o = 'hold'; }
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
  for (const a of HS.army) if (a.dn && a.u && hDist(a.u, c) < 300) a.u.dragDone = 0;   // (and whoever lies near is gone in for again: 80-wounds.js hDragTick)
  A.rally = 1500; sfx('horn', 0); G.shake = max(G.shake, 2); hPopAt(c.x, c.y - 30, 'RALLY!', '#ffd35a'); hFx('ring', c.x, c.y - 4, { life: 34, r: 60, col: '#ffd35a' }); return true;
}
// the wheel: hold Q, lean the mouse toward an order, let go
const HWHEEL = [['FOLLOW ME', 'follow'], ['CHARGE', 'charge'], ['HOLD THERE', 'hold'], ['FLANK', 'flank'], ['FALL BACK', 'back'], ['STRIKE THAT ONE', 'focus'], ['RALLY', 'rally'], ['FORMATION', 'form']];
function hFoeAt(x, y, R) { let best = null, bd = R; const c = HU.cmd; hNear(x, y, R + 8, o => { if (!hAlive(o) || o.team === 0 || o.calm && !o.prey) return; const d = hypot(o.x - x, o.y - 8 - y); if (d < bd && c && (o.prey || hHostile(c, o, 0))) { bd = d; best = o; } }); return best; }
function hWheelOpen(tap) {
  const A = HARMY, c = HU.cmd; if (A.wheel || !c || !hCmdAny()) return false;
  // (7.2: under the thumb on the phone's ORDERS button: drawn as near it as the screen lets it be, read from where the
  // thumb came down; the order is for what lies ahead of the warden and the nearest foe, as a touched order is)
  if (tap === 'thumb') { const ux = mouse.x / VS.ui, uy = mouse.y / VS.ui; A.wheel = { t: 0, thumb: 1, ux: clamp(ux, min(118, VS.uw / 2), max(VS.uw - 118, VS.uw / 2)), uy: clamp(uy, 76, max(76, VS.uh - 76)), ox: ux, oy: uy, wx: c.x + cos(c.ang) * 90, wy: c.y + sin(c.ang) * 90, foe: hFoeNear(c, 220), pick: -1 }; sfx('ui'); return true; }
  if (tap === true) { A.wheel = { t: 0, tap: 1, ux: round(VS.uw / 2), uy: round(VS.uh / 2) - 14, wx: c.x + cos(c.ang) * 90, wy: c.y + sin(c.ang) * 90, foe: hFoeNear(c, 220), pick: -1 }; sfx('ui'); return true; }
  // (the wheel is drawn where the screen has room for it, which by the edge is not under the mouse: until the mouse has
  // moved from where it was when Q went down (ox, oy) nothing is picked, so opened by the edge and let go at once it is
  // still NO ORDER. Brief 5: a wider town puts the gates, and whoever is pointed at there, nearer the edge)
  A.wheel = { t: 0, ux: clamp(mouse.x / VS.ui, min(118, VS.uw / 2), max(VS.uw - 118, VS.uw / 2)), uy: clamp(mouse.y / VS.ui, 60, VS.uh - 60), ox: mouse.x / VS.ui, oy: mouse.y / VS.ui, wx: TOWN.mx, wy: TOWN.my, foe: hFoeAt(TOWN.mx, TOWN.my, 48), pick: -1 }; sfx('ui'); return true;
}
function hWheelPick(W = HARMY.wheel) { if (W.tap) return -1; if (!W.thumb && W.ox !== undefined && hypot(mouse.x / VS.ui - W.ox, mouse.y / VS.ui - W.oy) < 6) return -1; const dx = mouse.x / VS.ui - (W.thumb ? W.ox : W.ux), dy = mouse.y / VS.ui - (W.thumb ? W.oy : W.uy); if (hypot(dx, dy) < (W.thumb ? BALANCE_CONFIG.touch.thumbDead : 10)) return -1; return ((round((atan2(dy, dx) + PI / 2) / (PI / 4)) % 8) + 8) % 8; }
function hWheelClose(cancel) { const A = HARMY, W = A.wheel; A.wheel = null; if (!W || cancel) return; hWhyTry(() => hWheelDo(W, hWheelPick(W))); }
function hWheelDo(W, k) {
  const A = HARMY, c = HU.cmd, o = k < 0 ? '' : HWHEEL[k][1];
  if (W.thumb && k < 0) { if (W.t < BALANCE_CONFIG.touch.thumbTap) hWheelOpen(true); return; }   // (7.2: the thumb lifted where it came down: soon, a tap, and the orders open to be touched; later, nothing)
  if (W.t < 15 && !W.tap && !W.thumb) { A.hintT = HU.t + 90; return; }   // (1.11: Q let go within 250 ms is a tap, whatever the mouse did: it only shows the hint, 65-orders.js)
  if (!c) return;
  if (!o) { sfx('deny'); hPopAt(c.x, c.y - 34, 'NO ORDER', '#b9bdd0'); return; }   // (4.6: let go in the middle, it says so)
  if ((o === 'charge' || o === 'focus') && !hAlive(W.foe)) { sfx('deny'); hWhyHeard(W.tap || W.thumb ? 'no foe near enough' : 'no foe under the pointer'); hPopAt(c.x, c.y - 34, 'NO FOE POINTED AT', '#ff9a8a'); A.foeT = HU.t + 150; return; }   // (both want a foe under the mouse as Q goes down: the hint says so, 65-orders.js)
  if (o === 'rally') hRally();
  else if (o === 'focus') { if (hAlive(W.foe)) { hOrder('focus', 0, 0, W.foe); W.foe.mark = HU.t + 600; W.foe.calm = 0; hPopAt(W.foe.x, W.foe.y - 28, 'MARKED', '#ff6b6b'); } else sfx('deny'); }
  else if (o === 'hold') { const here = k < 0 || W.tap || W.thumb; hOrder('hold', here ? c.x + cos(c.ang) * 26 : W.wx, here ? c.y + sin(c.ang) * 26 : W.wy); }
  else hOrder(o, W.wx, W.wy, o === 'charge' || o === 'flank' ? W.foe : null);
}
function hArmyKey(k) {
  const A = HARMY; if (!HS || !A.q.length) return false;
  if (k.startsWith('Digit') && k !== 'Digit5' && !UI.open) { const n = +k[5]; if (n >= 1 && n <= 4 && A.q[n - 1].n) { if (hShiftOn()) hSelAdd(n - 1); else { A.sel = A.sel === 1 << (n - 1) ? 15 : 1 << (n - 1); sfx('ui'); } } else if (n === 0) { A.sel = 15; sfx('ui'); } pressed[k] = false; return true; }
  if (A.wheel && k === 'Escape') { A.wheel = null; pressed[k] = false; return true; }
  if (k === HKEY.orders && !UI.open && !TOWN.cmdv) { if (!hCmdNone()) hWheelOpen(); return true; }
  return false;
}
const hWheelOn = () => !!HARMY.wheel;
// the view from above: a press on the world chooses a squad, or sends the chosen ones
function hCmdvClick(btn) {
  const A = HARMY, t = TOWN.hoverUnit, x = TOWN.vl + mouse.x / TOWN.z, y = TOWN.vt + mouse.y / TOWN.z;   // (where the pointer is now, not where it was when the view was last drawn)
  if (btn !== 0) { TOWN.drag = { x: mouse.x, y: mouse.y, cx: TOWN.camX, cy: TOWN.camY }; mouse.r = true; return; }
  { const sl = t && t.team === 0 && t !== HU.cmd ? (t.sq && t.sq.slot !== undefined ? t.sq.slot : t.sqi) : undefined; if (sl >= 0 && sl < 4) { if (hShiftOn()) hSelAdd(sl); else { A.sel = 1 << sl; sfx('ui'); } return; } }   // (4.6: SHIFT or CTRL adds it to the chosen, 81-muster.js)
  const foe = t && t.team !== 0 && hAlive(t) && (!t.calm || t.prey) ? t : hFoeAt(x, y, 14);
  if (foe) { foe.calm = 0; foe.mark = HU.t + 600; hOrder('charge', foe.x, foe.y, foe); return; }
  // (on a computer the press waits to be let go: a drag first draws a box, and the squads in it are chosen; a press that
  // stays put sends the chosen there. Under a finger it sends them at once)
  if (!mobileDevice) { TOWN.box = { sx: mouse.x, sy: mouse.y, ux: mouse.ux, uy: mouse.uy, x, y, moved: 0 }; return; }
  hSendTo(x, y);
}
function hSendTo(x, y) { if (hFree(x, y, 3, 0) === 1) { sfx('deny'); return; } hOrder('hold', x, y); hFx('ring', x, y, { life: 22, r: 14, col: '#fff1a8' }); }
// each frame, from above: a press on the ground let go (send them there), or a box drawn round squads (choose them)
function hBoxTick() {
  const B = TOWN.box; if (!B) return; if (!TOWN.cmdv || UI.open) { TOWN.box = null; return; }
  if (abs(mouse.x - B.sx) + abs(mouse.y - B.sy) > 6 * VS.ui) B.moved = 1; if (mouse.held) return; TOWN.box = null;
  if (!B.moved) { hSendTo(B.x, B.y); return; }
  const mx = TOWN.vl + mouse.x / TOWN.z, my = TOWN.vt + mouse.y / TOWN.z, x0 = min(B.x, mx), x1 = max(B.x, mx), y0 = min(B.y, my) - 6, y1 = max(B.y, my) + 14; let m = 0;   // (a soldier's feet are at y: their body stands above)
  for (let i = 0; i < 4; i++) { const q = HARMY.q[i]; if (q && q.n && q.units.some(u => hAlive(u) && u.x >= x0 && u.x <= x1 && u.y >= y0 && u.y <= y1)) m |= 1 << i; }
  if (m) { HARMY.sel = hShiftOn() && HARMY.sel !== 15 ? HARMY.sel | m : m; sfx('ui'); } else sfx('deny');
}
// the box being drawn
function hBoxDraw(c) {
  const B = TOWN.box; if (!B || !B.moved) return; const x = round(min(B.ux, mouse.ux)), y = round(min(B.uy, mouse.uy)), w = round(abs(mouse.ux - B.ux)), h = round(abs(mouse.uy - B.uy));
  c.fillStyle = 'rgba(255,211,90,.08)'; c.fillRect(x, y, w, h); c.fillStyle = '#ffd35a'; for (let i = 0; i < w; i += 4) { c.fillRect(x + i, y, 2, 1); c.fillRect(x + i, y + h, 2, 1); } for (let j = 0; j < h; j += 4) { c.fillRect(x, y + j, 1, 2); c.fillRect(x + w, y + j, 1, 2); }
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
function hArmyList(list, x0, x1, y0, y1) { const A = HARMY; hYardList(list, x0, x1, y0, y1); for (let i = 0; i < 4; i++) { const q = A.q[i]; if (!q || !q.n || q.ord === 'follow' || HS.sq[i].o === 'post') continue; const x = q.goal ? q.goal[0] : q.ax, y = q.goal ? q.goal[1] : q.ay; if (x > x0 && x < x1 && y > y0 && y < y1) list.push([y + 1, 2, () => hBannerDraw(ctx, x, y + 1, i)]); } }
// over a fallen soldier: a big white cross on red that beats (4.13: never missed, at night or under the trees), and the
// time they have left running out under it
function hDownMark(c, x, y, k) {
  const r = 6 + round(2 * (.5 + .5 * sin(G.time * .25))), w = r * 2 + 1; y -= r - 4;
  c.fillStyle = 'rgba(255,74,61,.22)'; c.fillRect(x - r - 3, y - r - 3, w + 6, w + 6); c.fillStyle = '#120d1f'; c.fillRect(x - r - 1, y - r - 1, w + 2, w + 2); c.fillStyle = '#e2483b'; c.fillRect(x - r, y - r, w, w);
  c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(x - r, y - r, w, 1); c.fillStyle = '#fff'; c.fillRect(x - 1, y - r + 2, 3, w - 4); c.fillRect(x - r + 2, y - 1, w - 4, 3);
  c.fillStyle = '#120d1f'; c.fillRect(x - 8, y + r + 3, 17, 3); c.fillStyle = k < .3 ? '#ff6b6b' : '#ffd35a'; c.fillRect(x - 7, y + r + 4, max(1, round(15 * clamp(k, 0, 1))), 1);
  HDOWNV.cross = G.time;
}
// the squads, as a strip of the interface: banner, who is in it (each a pip: full, hurt, resting), the order, the heart. Returns its height
const hSquadRows = i => i < 3 ? HS.army.filter(a => a.sq === i) : (HS.beasts || []).filter(b => b.role === 'pack');
// (as wide as the column it stands in: 20-ui.js. A word too long for its row is set smaller, or shorter: hStripText)
function hStripW() { return HUD_COLW; }
// (orders go to every squad until some are chosen: only then is a chosen one marked, in gold)
function hSelSome() { for (let i = 0; i < 4; i++) if (hSquadRows(i).length && !(HARMY.sel >> i & 1)) return true; return false; }
function hStripRows() { let n = 0; for (let i = 0; i < 4; i++) if (hSquadRows(i).length) n++; return n && hFoldOn('sq') ? 1 : n; }
// (9.2) what is kept track of at the side of the screen can be folded away: the squads to one row of their banners, the
// task (35-ledger.js) to its name. k: which ('sq', 'quest'). Kept in SETTINGS, so it holds from one visit to the next
const hFoldOn = k => !!(SETTINGS.hFold && SETTINGS.hFold[k]);
function hFoldFlip(k) { const F = SETTINGS.hFold = SETTINGS.hFold || {}; F[k] = F[k] ? 0 : 1; saveSettings(); sfx('ui'); }
// the fold's own mark, nine pixels square: a small arrowhead, down where a press would open it, up where it would fold it
function hFoldMark(c, x, y, k, tag) { const on = hFoldOn(k), hv = inR(x, y, 9, 9); c.fillStyle = hv ? HUI.gold : 'rgba(233,220,192,.6)'; for (let i = 0; i < 3; i++) c.fillRect(x + 2 + i, y + (on ? 3 + i : 5 - i), 5 - i * 2, 1); hit(x, y, 9, 9, () => hFoldFlip(k), false, tag); }
// what the strip says of a squad, and in what colour: its fallen first, in red, with the time they have (4.13); with
// nobody of it on their feet, why (WOUNDED 1:40, TRAINING, AWAY: 4.4); else its order. [word, colour, a shorter word]
function hStripWord(i) {
  const all = hSquadRows(i), q = HARMY.q[i], on = !!(HARMY.sel >> i & 1); if (!q) return ['', HUI.dim, ''];
  if (i < 3) { const [f, n] = hSquadDown(all); if (f) return [f.n.toUpperCase() + ' DOWN ' + hClock(f.dn.t / hDownRate()) + (n > 1 ? ' +' + (n - 1) : ''), (G.time >> 3) & 1 ? '#ff6b6b' : '#ff9a8a', '']; }
  if (!q.n) { const w = all.filter(a => a.w > 0 && !a.aw).sort((a, b) => a.w - b.w)[0]; return w ? [hWoundLabel(w), '#ff9a8a', ''] : all.some(a => a.tr > 0) ? ['TRAINING', '#8ff5e6', ''] : all.some(a => a.aw) ? ['AWAY', HUI.dim, ''] : ['', HUI.dim, '']; }
  const ow = hOrderWord(i), s = ow[0], fight = s.endsWith(' (fighting)');
  return [s, ow[1].includes('alone') || ow[1].includes('past the lamps') ? '#ff9a8a' : fight ? '#ffb070' : !hSelSome() ? HUI.text : on ? HUI.gold : HUI.dim, fight ? s.replace('AT THE ', '').replace('BY THE ', '') : ''];
}
// a word set flush right in the room there is: smaller a little first, then the shorter word, then cut
function hStripText(c, W, xr, y, room) {
  let s = W[0]; if (textW(s) * .8 > room && W[2]) s = W[2]; const k = min(1, room / max(1, textW(s)));
  if (k >= .8) { drawText(c, s, xr - round(textW(s) * k), y + (k < 1 ? 1 : 0), W[1], k); return; } const t = touchFitLabel(s, room); drawText(c, t, xr - textW(t), y, W[1]);
}
function hArmyStrip(c, x, y) {
  const S = HS, A = HARMY; if (!S || !A.q.length) return 0; let yy = y + 1; const w = hStripW(), rows = hStripRows(), some = hSelSome();
  // (9.2: folded away, one row: a banner for each squad that has anyone, and the mark that opens it again)
  if (rows && hFoldOn('sq')) { hPlate(c, x, y, w, 13, 'hud'); let bx = x;
    for (let i = 0; i < 4; i++) { if (!hSquadRows(i).length) continue; const sq = HSQ[i]; c.fillStyle = sq.dk || sq.col; c.fillRect(bx, yy, 14, 12); c.fillStyle = sq.col; c.fillRect(bx, yy, 2, 12); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(bx + 2, yy, 12, 1); textC(c, sq.n, bx + 8, yy + 2, '#fff', 1, textS); bx += 16; }
    hit(x, y, w, 13, () => hFoldFlip('sq'), false, 'btn:squads open'); hFoldMark(c, x + w - 11, y + 2, 'sq', 'btn:squads fold'); return 13; }
  // (one plate, a row to each squad under its top line, a thin rule between rows)
  if (rows) hPlate(c, x, y, w, 13 * rows, 'hud');
  for (let i = 0; i < 4; i++) {
    const all = hSquadRows(i), q = A.q[i], sq = HSQ[i]; if (!all.length) continue; const on = !!(A.sel >> i & 1);
    if (yy > y + 1) { c.fillStyle = 'rgba(233,220,192,.1)'; c.fillRect(x + 14, yy - 1, w - 14, 1); } if (on && some) { c.fillStyle = 'rgba(255,211,90,.14)'; c.fillRect(x + 14, yy, w - 14, 12); c.fillStyle = HUI.gold; c.fillRect(x + w - 2, yy, 2, 12); }
    c.fillStyle = sq.dk || sq.col; c.fillRect(x, yy, 14, 12); c.fillStyle = sq.col; c.fillRect(x, yy, 2, 12); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(x + 2, yy, 12, 1);
    textC(c, sq.n, x + 8, yy + 2, '#fff', 1, textS); let px = x + 20;
    if (i < 3) { const dl = hDrillOf(i); for (let k = 0; k < 4; k++) { c.fillStyle = k < dl ? HUI.gold : 'rgba(0,0,0,.5)'; c.fillRect(x + 2 + k * 3, yy + 10, 2, 1); } }   // (its drill: four marks under the banner)
    for (const a of all) { const u = a.u, k = hAbed(a) ? -1 : u && hAlive(u) ? u.hp / u.maxhp : a.hp; c.fillStyle = INK; c.fillRect(px - 1, yy + 2, 5, 8); c.fillStyle = a.dn ? ((G.time >> 3) & 1 ? '#ff6b6b' : '#5a3040') : a.w > 0 ? '#5a3040' : a.tr > 0 ? '#3f6a78' : a.aw ? '#4a4460' : i === 3 ? '#9bcc68' : HCLS[a.c].pip; c.fillRect(px, yy + 3, 3, 6); if (k >= 0 && k < 1) { c.fillStyle = '#120d1f'; c.fillRect(px, yy + 3, 3, round(6 * (1 - k))); } if (u && u.rest) { c.fillStyle = '#ff9a8a'; c.fillRect(px, yy + 8, 3, 1); } px += 6; }
    const W = hStripWord(i);   // (its order is not written on the strip: the pips and the bar under them say how it stands. 63-calm.js)
    if (q.n) { c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(x + 20, yy + 10, 40, 1); c.fillStyle = q.mor < 35 ? '#ff6b6b' : '#ffd35a'; c.fillRect(x + 20, yy + 10, round(40 * clamp(q.mor / 100, 0, 1)), 1); }
    // (under a finger there is no Q to hold: a touch on a squad's row chooses it and opens the orders; from above the bar
    // of orders is already there. SHIFT or CTRL adds it to those chosen: 81-muster.js)
    hit(x, yy, w, 12, () => { if (mobileDevice && !TOWN.cmdv && q.n) { A.sel = 1 << i; if (!hWheelOpen(true)) sfx('ui'); } else if (hShiftOn()) hSelAdd(i); else { A.sel = A.sel === 1 << i ? 15 : 1 << i; sfx('ui'); } }, false, 'btn:squad ' + sq.n);
    if (inR(x, yy, w, 12)) { const ow = q.n ? hOrderWord(i) : null, hurt = all.filter(a => a.dn || a.w > 0);
      TOWN.tip = [['SQUAD ' + sq.n + ': ' + (q.n ? ow[1] : W[0].toLowerCase()), sq.col, HUI_IC.sword], [all.length + (i === 3 ? ' beasts' : ' under arms') + (q.n < all.length ? ', ' + q.n + ' fit' : ''), HUI.paper], ...hurt.slice(0, 4).map(a => [a.n + ': ' + hWoundLabel(a).toLowerCase(), '#ff9a8a']), ...(q.n ? [['heart: ' + round(q.mor) + ' of 100', q.mor < 35 ? HUI.bad : HUI.dim]] : []), ...(i < 3 ? [['drill ' + HDRILL_RN[hDrillOf(i)] + ', ' + HDRILL[hDrillOf(i)].n.toLowerCase() + ': ' + HDRILL[hDrillOf(i)].s, '#8ff5e6']] : []), ...(!hSqCan(i) ? [['their orders come from ' + hSqLeadN(i), HUI.mute]] : [[mobileDevice ? 'touch: its orders' : 'click (or ' + (i + 1) + '): orders are for this squad alone', HUI.mute], ...(mobileDevice ? [] : [['shift or ctrl and click: add it to the squads chosen', HUI.mute]])])]; }
    yy += 13;
  }
  if (rows) hFoldMark(c, x + w - 11, y + 2, 'sq', 'btn:squads fold');   // (9.2: at the right of its first row, drawn after the rows so that the press is its own)
  return yy - 1 - y;
}
// what the FORMATION slice does: the next formation, said as an order (4.6)
const HFORM_SAY = { line: 'FORM LINE', wedge: 'FORM WEDGE', ring: 'FORM RING', loose: 'SPREAD OUT' };
const hFormNext = f => { const F = ['line', 'wedge', 'ring', 'loose']; return F[(F.indexOf(f) + 1) % 4]; };
function hWheelDraw(c) {
  const A = HARMY, W = A.wheel; if (!W) return; const k = hWheelPick(), u = min(1, W.t / 5), R = (W.tap ? 64 : 46) * (.6 + .4 * u), bh = W.tap ? 10 : 6, N = HWHEEL.length;   // (bh: half a label's height, taller where a finger must find it)
  if (W.tap) hit(0, 0, VS.uw, VS.uh, () => { A.wheel = null; sfx('ui'); }, false, 'btn:orders away');   // (a touch anywhere else puts it away)
  // (4.6: the foe it was opened over stays in plain sight: no slice darkens it, a label over it is dimmed, the squads stand aside)
  const foe = hAlive(W.foe) ? W.foe : null, zk = (TOWN.z || 2) / VS.ui, fx = foe ? (foe.x - TOWN.vl) * zk : -1e9, fy = foe ? (foe.y - 10 - TOWN.vt) * zk : -1e9, fr = foe ? max(9, round(12 * zk)) : 0;
  const anyFoe = !!foe || hSelList().some(i => A.q[i].fn), Q0 = HS.sq[hSelList()[0] | 0];
  const offOf = w => ((w[1] === 'focus' || w[1] === 'charge') && !foe) || (w[1] === 'rally' && A.rally > 0) || (w[1] === 'flank' && !anyFoe);
  // eight slices, the one leant toward lit (4.6: bigger, so that the one under the pointer is plain)
  const r0 = W.tap ? 18 : 12, r1 = R + (W.tap ? 26 : 22), g = .025;
  c.save(); if (foe) { c.beginPath(); c.rect(0, 0, VS.uw, VS.uh); c.arc(fx, fy, fr, 0, TAU); c.clip('evenodd'); }
  for (let i = 0; i < N; i++) {
    const a = -PI / 2 + i * TAU / N, on = i === k, off = offOf(HWHEEL[i]); c.globalAlpha = (on ? .82 : .52) * u; c.fillStyle = on ? (off ? '#3a1d22' : '#4d3a17') : '#0e0b14';
    c.beginPath(); c.arc(W.ux, W.uy, r1, a - PI / N + g, a + PI / N - g); c.arc(W.ux, W.uy, r0, a + PI / N - g, a - PI / N + g, true); c.closePath(); c.fill();
    if (on) { c.globalAlpha = u; c.strokeStyle = off ? '#8a4a4a' : HUI.gold; c.lineWidth = 1; c.stroke(); }
  }
  c.restore(); c.globalAlpha = u;
  if (foe) { const b = (G.time >> 3) & 1, x0 = round(fx - fr - b), x1 = round(fx + fr + b), y0 = round(fy - fr - b), y1 = round(fy + fr + b); c.fillStyle = '#ff6b6b'; for (const [x, y, dx, dy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) { c.fillRect(min(x, x + dx * 4), y, 5, 1); c.fillRect(x, min(y, y + dy * 4), 1, 5); } }   // (the foe the order is about, bracketed)
  HWHEEL.forEach((w, i) => {
    const a = -PI / 2 + i * TAU / N, x = round(W.ux + cos(a) * R), y = round(W.uy + sin(a) * R * (W.tap ? 1.15 : 1)), on = i === k, off = offOf(w);
    const lab = w[1] === 'rally' && A.rally > 0 ? 'RALLY ' + ceil(A.rally / 60) : w[1] === 'form' ? HFORM_SAY[hFormNext(Q0 && Q0.form)] : w[0], tw = textW(lab) + 8;
    const cs = cos(a), bx = clamp(abs(cs) < .1 ? round(x - tw / 2) : cs > 0 ? x - 10 : x + 10 - tw, 2, max(2, VS.uw - tw - 2));   // (the side labels grow away from the middle, so a long one never lies over its neighbour; none leaves a narrow screen)
    if (foe && !on && bx - 1 < fx + fr && bx + tw + 1 > fx - fr && y - bh - 1 < fy + fr && y + bh + 1 > fy - fr) c.globalAlpha = u * .3;   // (a label over the foe: dimmed)
    c.fillStyle = HUI.ink; c.fillRect(bx - 1, y - bh - 1, tw + 2, bh * 2 + 2); c.fillStyle = on && !off ? HUI.gold : off ? '#2d2838' : HUI.br[3]; c.fillRect(bx, y - bh, tw, bh * 2);
    c.fillStyle = on && !off ? '#5a4724' : off ? HUI.ir[1] : HUI.ir[3]; c.fillRect(bx + 1, y - bh + 1, tw - 2, bh * 2 - 2); if (!off) { c.fillStyle = 'rgba(255,240,214,.16)'; c.fillRect(bx + 1, y - bh + 1, tw - 2, 1); }
    drawText(c, lab, bx + 4, y - 3, off ? HUI.mute : on ? HUI.gold : HUI.text); c.globalAlpha = u;
    if (W.tap) hit(bx - 2, y - bh - 2, tw + 4, bh * 2 + 4, () => { if (off) { sfx('deny'); A.wheel = null; } else { if (w[1] !== 'form') A.wheel = null; hWheelDo(W, i); } }, false, 'btn:order ' + w[1]);
  });
  // the squads the order is for (by touch: every squad that has anyone, to be chosen by a finger); off the foe, if it is under them
  const has = [0, 1, 2, 3].filter(i => A.q[i].n), sel = has.filter(i => A.sel >> i & 1), shown = W.tap ? has : sel, cy = foe && abs(fx - W.ux) < shown.length * 8 + fr + 4 && abs(fy - W.uy) < fr + 8 ? round(W.uy + (fy > W.uy ? -fr - 14 : fr + 14)) : W.uy; let sx = W.ux - shown.length * 8;
  for (const i of shown) { const on = sel.includes(i); c.globalAlpha = u * (on ? 1 : .4); c.fillStyle = INK; c.fillRect(sx, cy - 6, 14, 12); c.fillStyle = HSQ[i].col; c.fillRect(sx + 1, cy - 5, 12, 10); textC(c, HSQ[i].n, sx + 7, cy - 3, '#120d1f', 1, drawText);
    if (W.tap) hit(sx - 1, cy - 9, 16, 18, () => { A.sel = A.sel === 1 << i ? 15 : 1 << i; sfx('ui'); }, false, 'btn:orders squad ' + HSQ[i].n); sx += 16; }
  c.globalAlpha = u; if (!sel.length) textC(c, 'NO SQUAD', W.ux, cy - (W.tap ? 16 : 3), '#ff9a8a', 1, drawText);
  // (4.6: leaning toward CHARGE or STRIKE THAT ONE with no foe under the pointer: what to do instead)
  const kw = k >= 0 ? HWHEEL[k] : null, need = kw && offOf(kw) && kw[1] !== 'rally';
  const tip = W.tap ? (has.length > 1 ? 'touch an order   (a squad first: that one alone)' : 'touch an order') : W.thumb ? (need ? 'no foe is near enough' : 'slide to an order, and let go') : need ? 'point at the foe first, then hold ' + hKeyLetter('orders') : '1 2 3 4: one squad   0: all';
  const ry = R * (W.tap ? 1.15 : 1), hy = W.uy + ry + 30 <= VS.uh ? round(W.uy + ry + 17) : round(W.uy - ry - 31);   // (under the wheel, or over it where the screen ends first)
  c.globalAlpha = 1;   // (kept plain: no line of help under the wheel, 63-calm.js. tip and hy stay for the tests that read them)
}
// the view from above: the orders as a row of buttons, for whichever squads are chosen. Returns [x, y, w, h] of the bar
function hCmdBar(c) {
  const A = HARMY, uw = VS.uw, uh = VS.uh, L = hSelList(), q0 = L.length ? A.q[L[0]] : null, Q0 = L.length ? HS.sq[L[0]] : null, any = !!L.length, foe = L.some(i => A.q[i].fn);
  const B = [['WITH ME', () => hOrder('follow'), q0 && q0.ord === 'follow', !any, 'they come with you: behind on the march, in front when a foe shows'], ['CHARGE', () => { const q = A.q[L.find(i => A.q[i].fn)]; hOrder('charge', q.fx, q.fy, q.foe); }, q0 && q0.ord === 'charge', !foe, 'at whoever is in front of them'],
    ['FLANK <', () => hFlankBtn(-1), false, !foe, 'round their left side in column, then into their rear'], ['FLANK >', () => hFlankBtn(1), false, !foe, 'round their right side in column, then into their rear'], ['FALL BACK', () => hOrder('back'), q0 && q0.ord === 'back', !any, 'out of it, bows first, the blades covering'],
    ['POSTS', () => hOrder('post'), Q0 && Q0.o === 'post', !any, 'home, each squad to its own place in the town'], ['RALLY' + (A.rally > 0 ? ' ' + ceil(A.rally / 60) : ''), hRally, false, A.rally > 0, 'your own voice: the running turn, and the hurt stand up']];
  const F = [['LINE', 'line'], ['WEDGE', 'wedge'], ['RING', 'ring'], ['LOOSE', 'loose']], FT = { line: 'shields in front, pikes behind them, bows well back', wedge: 'a point to break a line with', ring: 'facing out all round, the bows and the hurt inside', loose: 'spread wide: arrows find fewer' };
  // (as few rows as will fit clear of your own vitals, bottom left (174 across), the rows as even as they can be and broken
  // where the orders fall into groups (between those that go at them and those that come away, or before the forms; never
  // between the two flanks); only where nothing fits beside the vitals, over the whole width)
  const bw = q => textW(q[0]) + 10, seq = B.concat([null], F), N = seq.length, sep = B.length, iw = q => q === null ? 8 : bw(q) + 3;
  const rw = (a, b) => { let t = 5; for (let i = a; i < b; i++) if (seq[i] !== null || (i > a && i < b - 1)) t += iw(seq[i]); return t; };
  const clear = mobileDevice ? 0 : 174; let rows = null, w = 0, x;
  for (const aw of clear && uw - clear - 6 >= 190 ? [uw - clear - 6, uw - 4] : [uw - 4]) {
    for (let n = 1; n <= 4 && !rows; n++) {
      let best = 1e9, bc = null; const go = (from, left, cuts) => { if (left === 1) { const ends = cuts.concat([N]); let m = 0; ends.forEach((e, k) => { m = max(m, rw(k ? ends[k - 1] : 0, e)); }); let sc = m; for (const e of cuts) sc -= e === 4 || e === sep || e === sep + 1 ? 12 : e === 3 ? -40 : 0; if (m <= aw && sc < best) { best = sc; bc = cuts; } return; } for (let e = from + 1; e < N; e++) go(e, left - 1, cuts.concat([e])); };
      go(0, n, []); if (!bc) continue;
      const ends = bc.concat([N]); rows = ends.map((e, k) => seq.slice(k ? ends[k - 1] : 0, e).filter((q, i, a) => q !== null || (i > 0 && i < a.length - 1))); ends.forEach((e, k) => { w = max(w, rw(k ? ends[k - 1] : 0, e)); });
    }
    if (rows) break;
  }
  if (!rows) { rows = [B, F]; w = max(rw(0, sep), rw(sep + 1, N)); }
  w = min(uw - 4, w); const h = rows.length * 17 + 4, xc = round((uw - w) / 2); x = xc < clear && w + clear + 2 <= uw ? clear : xc; const y = x < clear ? min(uh - h - 4, (TOWN.leftTop || uh) - HUD_GAP - h) : uh - h - 4;   // (across the whole width: over your wounds and the squads, not on them)
  hPlate(c, x, y, w, h, 'card', HUI.gold);
  rows.forEach((r, ri) => {
    let bx = x + 4; const by = y + 4 + ri * 17;
    for (const q of r) {
      if (q === null) { c.fillStyle = HUI.br[2]; c.fillRect(bx + 2, by + 1, 1, 12); c.fillStyle = HUI.br[0]; c.fillRect(bx + 3, by + 1, 1, 12); bx += 8; continue; }   // (between the orders and the forms)
      const W = bw(q), f = F.includes(q);
      if (f) hBtn(c, bx, by, W, 14, q[0], () => hOrder('form', q[1]), { on: Q0 && Q0.form === q[1], off: !any, col: '#8ff5e6', tip: [['FORM ' + q[0], '#8ff5e6'], ...wrapText(FT[q[1]], 190).map(l => [l, HUI.dim])], why: 'choose a squad first' });
      else hBtn(c, bx, by, W, 14, q[0], q[1], { on: !!q[2], off: !!q[3], tip: [[q[0], HUI.gold], ...wrapText(q[4], 190).map(l => [l, HUI.dim])], why: !any ? 'choose a squad first' : 'there is no foe in front of them' });
      bx += W + 3;
    }
  });
  return [x, y, w, h];
}
function hFlankBtn(side) { const A = HARMY; let n = 0; for (const i of hSelList()) { const q = A.q[i]; if (q.fn && hFlank(q, side)) { HS.sq[i].o = 'hold'; q.sally = 0; n++; } } if (n) { sfx('horn', 200); hBark(A.q[hSelList()[0]].units.find(hAlive), fpick(HBARK.flank)); } else sfx('deny'); }

// ---------------- cards and the roll (called by 8-panels.js) ----------------
// the barracks: six ways to arm someone, each with what it is for and its price in words beside what the store has (4.5,
// 8.2), and who goes (one idle, else a hand from the yard chosen: "take one from"); which squad the recruits join, with
// each squad's drill; and what the armoury gives them. (The card is taller for it: 81-muster.js hCardHh)
function hCardBarracks(c, tx, ly, tw, key, L) {
  const S = HS, n = S.army.length;
  { const lab = 'THE ARMY', bw = textW(lab) + 30, can = n && ([0, 1, 2].some(i => !hDrillWhy(i)) || ['w', 'a'].some(k => !hArmsWhy(k)));
    hBtn(c, tx + tw - 11 - bw, ly - 13, bw, 11, lab, hArmyPage, { icon: HUI_IC.sword, main: !!can, tag: 'btn:army', tip: [['THE ARMY', HUI.gold, HUI_IC.sword], ["each squad's drill, the armoury, and what every rank learns", HUI.dim], [can ? 'something can be done there now' : 'the ledger, at ARMY' + hKeyAfter('army'), can ? HUI.good : HUI.mute]] }); }
  ly = hTrainCard(c, tx, ly, tw, true);   // (8.2: the TRAIN row, as THE ARMY has it: end of this file)
  // which squad the recruits join, and each squad's drill at a glance (81-muster.js); and what everyone carries and wears
  ly = hJoinRow(c, tx, ly, tw); c.drawImage(HUI_IC.sword, tx, ly); drawText(c, HARMS_W[hArmsW()].n.toLowerCase() + ', ' + HARMS_A[hArmsA()].n.toLowerCase(), tx + 11, ly, HUI.paper);
  return ly + 10;
}
// RECRUITS JOIN: a chip for each squad (the one chosen lit; while the yard chooses, its choice marked), with its drill
function hJoinRow(c, tx, ly, tw) {
  const A = HARMY, next = hJoinSq(), lab = 'RECRUITS JOIN'; drawText(c, lab, tx, ly, HUI.dim); let px = tx + textW(lab) + 6;
  for (let i = 0; i < 3; i++) {
    const Q = HS.sq[i], m = hSqCount(i), D = HDRILL[Q.dl || 1], nm = HSQ[i].n, bw = textW(nm) + 10, mark = A.to < 0 && next === i;
    hBtn(c, px, ly - 2, bw, 11, nm, () => hJoinPick(i), { on: A.to === i, col: HSQ[i].col, tag: 'btn:join ' + nm, tip: [['RECRUITS JOIN SQUAD ' + nm, HSQ[i].col, HUI_IC.sword], [(m ? m + ' under arms' : 'nobody in it yet') + ', drill ' + HDRILL_RN[Q.dl || 1] + ': ' + D.n.toLowerCase(), HUI.paper],
      [A.to === i ? 'chosen: click again and the yard chooses' : 'click: the next recruits go to this squad', HUI.dim], ...(A.to < 0 ? [['now the yard chooses: Squad ' + HSQ[next].n + (hSqCount(next) ? ', the first with room' : ', the first empty one'), HUI.mute]] : [])] });
    if (mark) { c.fillStyle = HUI.gold; c.fillRect(px + 2, ly + 10, bw - 4, 1); c.fillRect(px + round(bw / 2) - 1, ly + 9, 3, 1); }   // (the yard's own choice, underlined)
    px += bw + 3; px += hPips(c, px, ly + 2, 4, Q.dl || 1, HSQ[i].col, { s: 3, gap: 1, next: !!Q.dt }) + 9;
  }
  return ly + 12;
}
const hArmyPage = () => hLedger('army', 'squads');
// text kept to a width: a little smaller first, then cut
function hTextIn(c, s, x, y, room, col) { const k = min(1, room / max(1, textW(s))); if (k >= .74) drawText(c, s, x, y + (k < 1 ? 1 : 0), col, k); else drawText(c, touchFitLabel(s, room), x, y, col); }
// ---------------- the army's page in the town book ----------------
// each squad's drill (and the next, with what it costs), the armoury (the same), and what each arm learns with rank
function hBookArmy(c, x, y, w, h) {
  // (side by side on a wide page, and on a low one, where the armoury under the squads would be off its foot)
  const two = w >= 400 || (w >= 340 && h < 232), lw = two ? floor(w * .57) : w, rx = two ? x + lw + 6 : x, rw = two ? w - lw - 6 : w, bl = hBarLv();
  if (!bl && !HS.army.length) return;   // (no yard and nobody under arms: no squads to drill or to arm yet. What is wanted first is said over this: hLedTrain)
  hHead(c, x, y, lw, 'THE SQUADS AND THEIR DRILL', HUI.gold, bl ? HB.barracks.lv[bl - 1].n.toLowerCase() : 'no barracks'); let ly = y + 12;
  // (8.3: what a drill or the armoury waits on beyond goods is said once, under its rows, and a press on it opens the card of the building it names)
  const dW = [0, 1, 2].map(hDrillHard).filter(Boolean), aW = ['w', 'a'].map(hArmsHard).filter(Boolean), dh = dW.length ? hNeedFoldH(dW, lw - 8) + 2 : 0;
  const sh = two ? min(72, floor((h - 12 - dh) / 3)) : 46; for (let i = 0; i < 3; i++) { hArmySquadRow(c, x, ly, lw, sh - 3, i); ly += sh; }
  if (dW.length) ly += hNeedFold(c, dW, x + 4, ly, lw - 8) + 2;
  let ry = two ? y : ly + 1; const fl = hForgeLv(); hHead(c, rx, ry, rw, 'THE ARMOURY', HUI.gold, fl ? HB.forge.lv[fl - 1].n.toLowerCase() : 'no forge'); ry += 12;
  // (beside the squads on a low page, what the armoury waits on is kept off the page's foot: its two rows give up their
  // second line first; then the note is said without its price, which a press on it shows; and where not even that goes
  // in, it is left to the tips of the two buttons)
  const room = y + h - ry, nh = s => aW.length ? hNeedFoldH(aW, rw - 8, s) + 2 : 0, low = two && 84 + nh(0) > room, short = low && 64 + nh(0) > room, none = short && 64 + nh(1) > room;
  const ah = two && !low ? 42 : 32; for (const k of ['w', 'a']) { hArmsRow(c, rx, ry, rw, ah - 3, k, two, low); ry += ah; }
  if (aW.length && !none) ry += hNeedFold(c, aW, rx + 4, ry, rw - 8, { short }) + 2;
  // what rank teaches: each arm's art at veteran (pale), and at champion (gold)
  if (ry + 22 > y + h) return;   // (8.2: on a narrow page under the TRAIN row, there may be no room left for it)
  const cols = two ? 1 : 2, cw = floor((rw - (cols - 1) * 6) / cols), rows = ceil(HCLS_K.length / cols);
  // (with no room for every arm's row it is left out: a head with nothing under it says nothing. A soldier's own row has
  // what their rank has taught them)
  if (ry + 13 + rows * (two ? 9 : 10) > y + h) return;
  if (two && HCLS_K.some(k => HPERK[k].slice(0, 2).some(p => textW(p[0].toLowerCase()) * .74 > floor((cw - 46) / 2)))) return;   // (nor where the column is too narrow for an art's name: it is not cut short)
  hHead(c, rx, ry + 1, rw, 'WHAT RANK TEACHES'); ry += 13;
  const rh = two ? max(9, min(12, floor((y + h - ry) / rows))) : 10;
  HCLS_K.forEach((k, j) => {
    const C = HCLS[k], P = HPERK[k], cx = rx + (j % cols) * (cw + 6), cy = ry + floor(j / cols) * rh, nw = two ? 40 : textW(C.n) + 10;
    if (cy + 8 > y + h) return; c.fillStyle = C.pip; c.fillRect(cx, cy + 1, 2, 6); drawText(c, C.n, cx + 4, cy, C.pip);
    if (two) { const aw = floor((cw - nw - 6) / 2); hTextIn(c, P[0][0].toLowerCase(), cx + nw, cy, aw, HUI.paper); hTextIn(c, P[1][0].toLowerCase(), cx + nw + aw + 6, cy, aw, HUI.gold); }
    else hTextIn(c, P[0][0].toLowerCase() + ', ' + P[1][0].toLowerCase(), cx + nw, cy, cw - nw, HUI.paper);
    if (inR(cx, cy - 1, cw, rh)) TOWN.tip = [[C.n + ': THE ARTS OF ITS RANKS', C.pip, HUI_IC.star], ['at veteran, ' + P[0][0].toLowerCase() + ':', HUI.gold], ...wrapText(P[0][1], 200).map(l => [l, HUI.paper]), ['at champion, ' + P[1][0].toLowerCase() + ':', HUI.gold], ...wrapText(P[1][1], 200).map(l => [l, HUI.paper])];
  });
}
// one squad: who is in it, how drilled it is and what that means, and the next drill (or how far it has got with it)
function hArmySquadRow(c, x, y, w, rh, i) {
  const S = HS, Q = S.sq[i], dl = Q.dl || 1, D = HDRILL[dl], N = HDRILL[dl + 1], why = hDrillWhy(i), all = S.army.filter(a => a.sq === i), col = HSQ[i].col;
  hPlate(c, x, y, w, rh, 'row'); c.fillStyle = HSQ[i].dk; c.fillRect(x + 1, y + 1, 3, rh - 2); c.fillStyle = col; c.fillRect(x + 1, y + 1, 1, rh - 2);
  if (inR(x, y, w, rh)) TOWN.tip = [['SQUAD ' + HSQ[i].n + ', DRILL ' + HDRILL_RN[dl] + ': ' + D.n, col, HUI_IC.sword], ...wrapText(D.d, 200).map(l => [l, HUI.paper]), ...(N ? [['next, ' + N.n.toLowerCase() + ': ' + N.s, HUI.dim]] : [['nothing more to teach them', HUI.gold]])];
  const nm = 'SQUAD ' + HSQ[i].n; textS(c, nm, x + 8, y + 3, col); let px = x + 8 + textW(nm) + 6;
  { const s = 'DRILL ' + HDRILL_RN[dl]; hPips(c, x + w - 27, y + 5, 4, dl, HUI.gold, { next: !!Q.dt }); drawText(c, s, x + w - 31 - textW(s), y + 3, HUI.gold); }
  const room = w - 40 - textW('DRILL IV') - (px - x); for (const a of all) { if (px + 5 > x + 8 + textW(nm) + 6 + room) break; c.fillStyle = HUI.ink; c.fillRect(px - 1, y + 3, 5, 8); c.fillStyle = a.tr > 0 ? '#3f6a78' : hAbed(a) ? '#5a3040' : HCLS[a.c].pip; c.fillRect(px, y + 4, 3, 6); px += 5; }
  if (!all.length) drawText(c, 'nobody in it', px, y + 3, HUI.mute);
  const tall = rh >= 56, nx = tall && N && !Q.dt, my = nx ? y + 39 : y + 27, by = y + rh - 14, who = all.length && my + 9 <= y + rh - 15;
  if (by >= y + 23) { const ly = min(y + 15, by - 10); drawText(c, D.n, x + 8, ly, '#8ff5e6'); hTextIn(c, D.s, x + 14 + textW(D.n), ly, w - 22 - textW(D.n), HUI.paper); }   // (a comma's tail and all, clear of the buttons. In a very low window they stand where this line would: the row's tip has its name)
  // (4.6: JOIN I, at the right: two squads put together, 81-muster.js. 8.3: on the line of who is in it, wherever that line
  // is drawn (the rows are shorter under THE ARMY's TRAIN row), so that the next drill's price, with what you have of each,
  // has the row under it to itself)
  const jw = hJoinBtns(c, x + w - 6, who ? my - 2 : by, i), jx = jw ? jw + 4 : 0, jb = who ? 0 : jx;
  if (who) { const n = {}; for (const a of all) n[a.c] = (n[a.c] | 0) + 1; const s = HCLS_K.filter(k => n[k]).map(k => n[k] + ' ' + HCLS[k].n.toLowerCase() + (n[k] > 1 ? 's' : '')).join(', '), fit = all.filter(hFit).length; hTextIn(c, s + (fit < all.length ? ', ' + fit + ' fit' : ''), x + 8, my, w - 16 - (jb ? 0 : jx), HUI.mute); }
  if (nx) { const s = 'next, ' + N.n.toLowerCase() + ': '; drawText(c, s, x + 8, y + 27, HUI.mute); hTextIn(c, N.s, x + 8 + textW(s), y + 27, w - 16 - textW(s), HUI.dim); }
  if (Q.dt) {
    const s = hDoneWord((1 - Q.dp) * hDrillDays(Q.dt)), lab = 'DRILLING: ' + HDRILL[Q.dt].n;   // (5.10: as the day says it, never in hours: 92-people.js)
    drawText(c, lab, x + 8, by + 1, '#8ff5e6'); drawText(c, s, x + w - 6 - jb - textW(s), by + 1, HUI.dim); hBar(c, x + 8, by + 10, w - 16 - jb, 2, Q.dp, '#8ff5e6');
  } else if (N) {
    // (8.3: the drill's name is on the line above where there is one, and gives way to its price where the two do not fit
    // before the JOIN buttons: the tip has it; its price says what you have of each, or the tip does where there is no room;
    // what it waits on beyond goods is said once, under the squads)
    const needs = why.startsWith('needs '), goods = needs && / you have /.test(why), no = 'DRILL ' + HDRILL_RN[dl + 1], long = nx ? 'DRILL' : no + ': ' + N.n, left = l => w - textW(l) - 32 - jb,
      said = !!why && !needs, lab = !nx && (said ? textW(why) * .74 > left(long) : (!why || goods) && hCostW(N.c) > left(long)) ? no : long, bw = textW(lab) + 12, room = left(lab), fit = hCostW(N.c, 1) <= room;   // (said: a reason in words beside the button, 'nobody in the squad to drill'. Like the price, it has the button's short name where the long one leaves it no room)
    hBtn(c, x + 8, by, bw, 12, lab, () => hDrill(i), { off: !!why, main: !why, why, tag: 'btn:drill ' + HSQ[i].n, cost: N.c, tip: [['DRILL ' + HDRILL_RN[dl + 1] + ': ' + N.n, '#8ff5e6', HUI_IC.sword], ...wrapText(N.d, 200).map(l => [l, HUI.paper]), ['takes ' + r1(hDrillDays(dl + 1)) + ' days at the yard; the squad keeps the town meanwhile', HUI.dim], ...(fit || (needs && !goods) ? [] : [['costs ' + hPriceWords(N.c), HUI.dim]])] });
    if (said) { if (textW(why) * .74 <= room) hTextIn(c, why, x + 14 + bw, by + 2, room, HUI.bad); } else if ((!needs || goods) && (fit || hCostW(N.c) <= room)) hCostRow(c, N.c, x + 14 + bw, by + 2, false, false, fit);   // (a price with no room before the JOIN buttons is not drawn across them: the tip has it. Nor is a reason cut short with dots: whole, a little smaller at most, or left to the tip)
  } else drawText(c, 'as well drilled as soldiers get', x + 8, by + 1, HUI.gold);
}
// one side of the armoury: what they have now, and the next (with what it costs, or what stands in the way)
function hArmsRow(c, x, y, w, rh, k, two, low) {   // (low: beside the squads, with no room for its second line)
  const L = k === 'w' ? HARMS_W : HARMS_A, t = k === 'w' ? hArmsW() : hArmsA(), T = L[t], N = L[t + 1], why = hArmsWhy(k);
  hPlate(c, x, y, w, rh, 'row'); c.drawImage(k === 'w' ? HUI_IC.sword : HUI_IC.heart, x + 4, y + 3);
  if (inR(x, y, w, rh)) TOWN.tip = [[T.n, HUI.gold, k === 'w' ? HUI_IC.sword : HUI_IC.heart], [T.d, HUI.paper], ['every soldier' + (k === 'a' ? ' (bows, scouts and medics wear lighter)' : ''), HUI.dim], ...(N ? [['next: ' + N.n.toLowerCase() + ', ' + N.d, HUI.dim]] : [])];
  hTextIn(c, T.n, x + 15, y + 3, w - 50, HUI.gold); hPips(c, x + w - 26, y + 5, L.length, t + 1, HUI.gold);
  if (two && !low) hTextIn(c, T.e || T.d, x + 15, y + 14, w - 20, HUI.dim);
  const by = y + rh - 14;
  if (N) {
    const lab = 'TO ' + N.s, bw = textW(lab) + 12, needs = why.startsWith('needs '), goods = needs && / you have /.test(why);
    const q = hOrders().find(o => o.k === 'army' && o.ref === k); if (q) { hBtn(c, x + (two ? 4 : 15), by, bw, 12, 'STOP', () => hArmsUp(k), { tag: 'btn:arms ' + k, say: 'STOP: ' + N.n, tip: [[N.n, HUI.gold, HUI_IC.up], [hOrderWords(q), HUI.paper]] }); hBar(c, x + (two ? 4 : 15) + bw + 5, by + 4, max(20, x + w - 10 - (x + (two ? 4 : 15) + bw + 5)), 4, q.b, '#ff9a3d', { shine: 1 }); return; }   // (at the forge now: 52-works.js)
    // (8.3: its price says what you have of each (the tip, where there is no room); what it waits on beyond goods is said once,
    // under the armoury's rows: hBookArmy)
    const cx = x + (two ? 4 : 15) + bw + 5, room = x + w - 4 - cx, fit = hCostW(N.c, 1) <= room;
    hBtn(c, x + (two ? 4 : 15), by, bw, 12, lab, () => hArmsUp(k), { off: !!why, main: !why, why, tag: 'btn:arms ' + k, say: N.n, cost: N.c, tip: [[N.n, HUI.gold, HUI_IC.up], [N.d, HUI.paper], ['for every soldier, at once', HUI.dim], ...(fit || (needs && !goods) ? [] : [['costs ' + hPriceWords(N.c), HUI.dim]])] });
    if (!needs || goods) hCostRow(c, N.c, cx, by + 2, false, false, fit);
  } else drawText(c, 'the best there is', x + (two ? 4 : 15), by + 2, HUI.gold);
}
// the roll of soldiers, and the fallen (tabs of the people's ledger)
function hArmyRoll(c, x, y, w, h) {
  const S = HS, rows = max(1, floor((h - 12) / 12)), top = clamp(UI.scroll | 0, 0, max(0, S.army.length - rows)); UI.scroll = top;
  if (!S.army.length) { wrapText('Nobody under arms yet.', w - 20).forEach((l, i) => drawText(c, l, x + 10, y + 4 + i * 10, '#b9bdd0')); return; }
  S.army.slice(top, top + rows).forEach((a, i) => {
    const yy = y + i * 12, u = a.u, k = hAbed(a) ? 0 : u && hAlive(u) ? u.hp / u.maxhp : a.hp; if (i & 1) { c.fillStyle = 'rgba(255,236,200,.035)'; c.fillRect(x + 6, yy - 2, w - 12, 12); }
    const r = hRankOf(a); c.fillStyle = HCLS[a.c].pip; c.fillRect(x + 9, yy, 2, 7); drawText(c, a.n, x + 14, yy, HUI.gold); drawText(c, HRANK[r].toLowerCase() + ' ' + HCLS[a.c].n.toLowerCase(), x + 66, yy, HCLS[a.c].pip);
    if (r >= 2) { c.fillStyle = r > 2 ? HUI.gold : '#d8dce8'; c.fillRect(x + 61, yy + 1, 3, 1); c.fillRect(x + 62, yy + 2, 1, 1); if (r > 2) { c.fillRect(x + 61, yy + 4, 3, 1); c.fillRect(x + 62, yy + 5, 1, 1); } }
    // (their name, rank and kills are on the row; the one line of its tip is what their rank has taught them: hTipDraw)
    if (inR(x + 6, yy - 2, w - 92, 12)) { const P = HPERK[a.c], nx = HRANK_XP[r + 1]; TOWN.tip = [[a.n.toUpperCase() + ', ' + HRANK[r].toLowerCase() + ' ' + HCLS[a.c].n.toLowerCase(), HCLS[a.c].pip, HUI_IC.sword], [a.k + (a.k === 1 ? ' kill' : ' kills') + ', Squad ' + HSQ[a.sq].n + ' (drill ' + HDRILL_RN[hDrillOf(a.sq)] + ')', HUI.paper], ...(r >= 2 ? [[hPerkOf(a).map(q => q[0].toLowerCase() + ': ' + q[1]).join('; '), HUI.gold, null, 1]] : []), ...(nx ? [[HRANK[r + 1].toLowerCase() + ' at ' + nx + ' (now ' + floor(a.xp) + ')' + (r + 1 >= 2 ? ': ' + P[r - 1][0].toLowerCase() : ''), HUI.dim]] : [])]; }
    drawText(c, a.dn ? 'DOWN' : a.w > 0 ? 'abed ' + hClock(a.w) : a.tr > 0 && a.wk ? 'on the way' : a.tr > 0 ? 'training ' + ceil(a.tr / 60) + 's' : a.aw ? 'away' : a.k + (a.k === 1 ? ' kill' : ' kills'), x + 150, yy, hAbed(a) ? HUI.bad : a.tr > 0 ? '#8ff5e6' : HUI.dim); hBar(c, x + 204, yy + 2, 26, 3, k, k < .35 ? '#ff6b6b' : '#7ddc6f', { dark: '#3a6a35' });
    for (let s = 0; s < 3; s++) hBtn(c, x + w - 78 + s * 16, yy - 2, 15, 11, HSQ[s].n, () => hArmyTo(a, s), { on: a.sq === s, col: HSQ[s].col, tag: 'btn:' + HSQ[s].n, say: a.n.toUpperCase() + ' TO SQUAD ' + HSQ[s].n });
    hBtn(c, x + w - 28, yy - 2, 20, 11, 'OUT', () => hDismiss(a), { danger: 1, say: 'SEND ' + a.n.toUpperCase() + ' HOME', tip: [['SEND ' + a.n.toUpperCase() + ' HOME', HUI.bad], ['they lay down arms and go back to the work of the town', HUI.dim]] });
  });
}
function hFallenRoll(c, x, y, w, h) {
  const F = HS.fallen, rows = max(1, floor((h - 12) / 11)), top = clamp(UI.scroll | 0, 0, max(0, F.length - rows)); UI.scroll = top;
  if (!F.length) { drawText(c, 'No names are cut into the hearth stones. Keep it so.', x + 10, y + 4, '#b9bdd0'); return; }
  F.slice().reverse().slice(top, top + rows).forEach((q, i) => { const yy = y + i * 11; drawText(c, q[0], x + 9, yy, '#e9dcc0'); drawText(c, HCLS[q[1]].n.toLowerCase(), x + 70, yy, '#8b8fa3'); drawText(c, 'day ' + q[2] + ', ' + q[3], x + 110, yy, '#b9bdd0'); });
}
// the looks of the six arms in the three squads' colours, in each of the four armours (SK 28 to 99): helm or hood, coat, and
// the squad's colour at the throat. Padded coats and leather caps; mail; bright plate; plate blackened in the hearth with ember at the edges.
// (the light arms, bows, scouts and medics, keep their hoods and coats and wear the armour under them: it shows at the skirt and the belt)
const HARMOUR_LOOK = [   // helm, helm's brow, body, its light edge, its shade, sleeve, sleeve's shade
  ['#6a4a30', '#8a6440', '#8a7a5a', '#a8966e', '#5a4a32', '#8a7a5a', '#5a4a32'], ['#8b8fa5', '#bfc3d6', '#7c8094', '#a4a8bc', '#565a6c', '#8b8fa5', '#6a6e82'],
  ['#a9b0c8', '#eef2fa', '#aab2c8', '#dfe4f0', '#6a7088', '#bfc6da', '#8a90a8'], ['#3a3440', '#ff8a3d', '#2e2a34', '#4a4452', '#17141c', '#3a3440', '#231f2a']];
function hArmyLooks() {
  const skinT = ['#e9b999', '#c98a64', '#d9a682', '#a87050'];
  const heads = { blade: ['..mmm..', '.mmmmm.', 'mmMMMmm', '.msmys.', '.sssss.', '..sss..'], pike: ['..mmm..', '.mmmmm.', 'MMMMMMM', '.sssys.', '.sssss.', '..sss..'], bow: ['..ggg..', '.ggggg.', 'ggsssg.', 'gsssys.', 'ggssss.', '.g.ss..'], axe: ['.m...m.', '.mmmmm.', 'mmMmMmm', '.mssys.', '.sbbbs.', '..bbb..'], scout: ['..ggg..', '.ggggg.', 'gggggg.', 'ggssys.', '.gssss.', '..gss..'], medic: ['..wrw..', '.wrrrw.', 'wwsssw.', 'wsssys.', 'wwssss.', '.w.ss..'] };
  const own = { pike: ['#7a5a3a', '#96724c', '#5a4028'], axe: ['#5a3a2a', '#7a5238', '#3a2418'] }, lite = { bow: ['#4f6a45', '#688a5c', '#3a5033', '#4a3220'], scout: ['#4a4a52', '#62626c', '#33333a', '#2a2019'], medic: ['#d8d0c0', '#f2ece0', '#a89e8c', '#5a3a22'] };
  for (let t = 0; t < HARMOUR_LOOK.length; t++) HCLS_K.forEach((k, ci) => HSQ.slice(0, 3).forEach((q, si) => {
    const sk = skinT[(ci + si) % 4], L = HARMOUR_LOOK[t], O = own[k], T = lite[k], ember = t === 3;
    const pal = k === 'bow' ? { g: '#3f5a3a', s: sk, y: '#1d131b' } : k === 'scout' ? { g: '#4a4a52', s: sk, y: '#1d131b' } : k === 'medic' ? { w: '#e8e0d0', r: '#c9423a', s: sk, y: '#1d131b' } : { m: L[0], M: L[1], s: sk, y: '#1d131b', b: '#5a3a22' };
    // (a pike or an axe keeps its own leather under padding, and a leather skirt under mail)
    const torso = T ? { C: T[0], c: T[1], d: t ? ['', '#6a6e82', '#8a90a8', '#231f2a'][t] : T[2], e: k === 'medic' ? '#c9423a' : q.col, b: ember ? '#ff8a3d' : t === 2 ? '#bfc6da' : T[3] }
      : { C: O && t === 0 ? O[0] : L[2], c: O && t === 0 ? O[1] : L[3], d: O && t < 2 ? O[2] : L[4], e: q.col, b: ember ? '#ff8a3d' : k === 'axe' ? '#8b8fa5' : '#3d2a1e' };
    const limbs = k === 'blade' ? LIMBS('#565a6c', '#3f4252', t >= 2 ? '#6a7088' : '#2a2019', L[5], L[6], sk, '#a87050') : k === 'pike' ? LIMBS('#5a4a3a', '#42362a', t >= 2 ? '#6a7088' : '#231c16', t ? L[5] : '#96724c', t ? L[6] : '#7a5a3a', sk, '#a87050')
      : k === 'bow' ? LIMBS('#4a4234', '#352f25', '#231c16', '#688a5c', '#4f6a45', sk, '#a87050') : k === 'axe' ? LIMBS('#4a3a30', '#352a22', t >= 2 ? '#6a7088' : '#1d1612', sk, '#a87050', sk, '#a87050')
      : k === 'scout' ? LIMBS('#3a3a42', '#2a2a30', '#17171c', '#62626c', '#4a4a52', sk, '#a87050') : LIMBS('#5a5048', '#423a34', '#231c16', '#e8e0d0', '#c8beac', sk, '#a87050');
    SK[28 + (t * HCLS_K.length + ci) * 3 + si] = folk(heads[k], pal, -3, -6, torso, limbs, [q.col, q.dk]);
  }));
  // an emberkin: all flame, with two dark eyes. And four more faces, for the fire's kin take after the beast the fire
  // knows best (19-emberkin.js hKinForm): the wolf's ears, the boar's tusks, the bear's round ears, the hawk's crest
  HKSK = SK.length;
  const kinT = { C: '#c2501c', c: '#ff8a3d', d: '#7a2a10', e: '#ffd35a', b: '#3a1408' }, kinL = () => LIMBS('#c2501c', '#8a3212', '#3a1408', '#ff8a3d', '#c2501c', '#ffd35a', '#ff8a3d');
  [[['..y.y..', '.yyoy..', 'yoooooy', '.okoko.', '.ooooo.', '..ooo..'], '#ffd35a', '#ff8a3d', '#ffd35a'],
    [['y.....y', 'yo...oy', 'yoooooy', '.okoko.', '.oowoo.', '..owo..'], '#ffe2a0', '#ff8a3d', '#fff0cc'],
    [['.y.y.y.', '.yoooy.', 'ooooooo', 'wokokow', 'wwooow.', '..ooo..'], '#ffb347', '#f47a2e', '#fff6e0'],   // (a bristled crown, and the tusks up beside the eyes, where they show)
    [['oo...oo', 'oyooyoo', 'ooooooo', 'ookokoo', '.oowoo.', '..ooo..'], '#ffc35a', '#ee7430', '#ffd9a0'],
    [['...y...', '..yyy..', '.yoooy.', '.okoko.', '.oowoo.', '...w...'], '#bfe8ff', '#ff8a3d', '#ffe9a0']]
    .forEach(([rows, y, o, w], i) => { SK[HKSK + i] = folk(rows, { y, o, w, k: '#3a1408' }, -3, -6, kinT, kinL(), [y, '#ff7a2a']); });
}

// ---------------- emberkin: companions kindled from the hearth ----------------
// A handful of the hearth's own fire, given a shape. It keeps to your heel anywhere in the country, fights beside you
// with knives of flame, lights the dark around it, and needs no bed and no bread. Put out, it is gone, and another can
// be kindled for ember. The fire keeps two alive at a CAMPFIRE, three at a BEACON, four once it is THE UNDYING FIRE.
const HKIN_N = ['Cinder', 'Flick', 'Soot', 'Glim', 'Brand', 'Wick', 'Smoulder', 'Kindle', 'Spark', 'Char'], HKIN_COST = [0, 0, 0, 6];
let HKSK = 43;
const hKinCap = () => HS.fire < 2 ? 0 : 1 + floor(HS.fire / 2) + (hKinHas('wild') ? BALANCE_CONFIG.kin.wild.cap : 0);   // (and one more once its kin are KIN OF THE WILD: 19-emberkin.js)
function hKinWhy() { if (HS.fire < 2) return 'needs a CAMPFIRE'; if (HS.low) return 'the fire burns too low'; if (HS.kin.length >= hKinCap()) return 'this fire can keep ' + hKinCap() + ' alive'; return hLackSay(HKIN_COST); }
function hKindle() {
  if (hKinWhy()) { sfx('deny'); return false; } hPay(HKIN_COST); const used = HS.kin.map(k => k.n); let n = fpick(HKIN_N), t = 0; while (used.includes(n) && t++ < 40) n = fpick(HKIN_N);
  HS.kin.push({ id: ++HS.aid, n, hp: 1, u: null, born: 1, d: hTownDay(), kl: 0, zz: 0 }); hSay(n + ' steps out of the fire.', '#ffb04a'); sfx('fire', 0); sfx('shrine', 0); G.flash = .3; G.flashCol = '255,170,80';
  if (!HS.told.kin) { HS.told.kin = 1; say('An emberkin: a little of your own fire, on two legs. It goes where you go, and fights what you fight.'); }
  hDirty(); return true;
}
function hKinTick() {
  const S = HS, c = HU.cmd, lv = S.fire; hKinSeeTick(); if (!c) return; let i = 0; const key = hKinKey(lv);
  for (const k of S.kin.slice()) {
    let u = k.u; i++; if (u && u.gone) u = k.u = null;
    if (k.zz) { hKinWake(k); continue; }   // (asleep in the coals till dawn: WINTER SLEEP, 19-emberkin.js)
    if (u && u.dead) { if (hKinSleep(k, u)) continue; if (!k.out) { k.out = 1; hSay(k.n + ' has gone out. The hearth can kindle another.', '#ff9a8a'); hRaidNote('fell', k.n + ' the emberkin'); hFx('burst', u.x, u.y - 6, { life: 20 }); sfx('fire', 0); G.dirty = true; u.gone = true; const j = S.kin.indexOf(k); if (j >= 0) S.kin.splice(j, 1); } continue; }
    if (!u) { const born = k.born; k.born = 0; u = k.u = hUnit({ team: 0, x: born ? hMid() : c.x - 12 * i, y: born ? HPLAN.fire + 8 : c.y + 6, man: 1, kit: 'knife', spd: 1.56, nerve: 999, light: 1, torch: 34, brain: hHeelBrain, heel: i, kin: k, name: k.n, blood: '#ff8a3d', onHit: hKinHit, onKill: hKinKill, look: null }); u.klv = -1; }
    if (u.klv !== key) { const r = u.klv < 0 ? k.hp : u.hp / u.maxhp; u.klv = key; hKinShape(u, lv); u.hp = max(1, round(u.maxhp * r)); }   // (what it is by its fire, and by what the fire has learned from the beasts: 19-emberkin.js)
    if (HU.t % 34 === 0 && u.hp < u.maxhp) u.hp = min(u.maxhp, u.hp + (hypot(u.x - hMid(), u.y - HPLAN.fire) < 100 ? 4 : 1));   // (it mends itself, a spark at a time; by the hearth much faster)
  }
}
// at the warden's heel: an emberkin, or a beast kept close. It goes for whatever comes near you, and comes back
function hHeelBrain(u) {
  const c = HU.cmd; if (!c || c.st === 'down') { u.tgt = null; return; } let t = u.tgt;
  if ((HU.t + u.id) % 10 === 0 || (t && !hAlive(t))) { t = hAlive(c.hurtBy) && HU.t - (c.hurtT | 0) < 240 ? c.hurtBy : hFoeNear(c, u.kSee || 130, (o, d) => d + hDist(u, o) * .5 - (o === u.tgt ? 20 : 0) + (o.flee > 0 ? (u.kChase ? -50 : 60) : 0)); if (t && (t.calm || hDist(c, t) > (u.kSee || 130) + 70)) t = null; u.tgt = t; }   // (kSee, kChase: an emberkin that has the hawk's eye sees further, and one that has learned the chase goes for whoever runs, where others let them go)
  if (t) { if (u.kin) hKinFight(u, t); hFight(u, t, false); return; }
  if (hHuntBrain(u, c)) return;   // (a hound runs down game: 90-flow.js)
  const a = c.ang + PI + ((u.heel | 0) - 1.5) * .7, open = hOpenLine(c.x, c.y, c.x + cos(a) * 20, c.y + sin(a) * 15, 0), x = open ? c.x + cos(a) * 20 : c.x, y = open ? c.y + sin(a) * 15 : c.y, d = hypot(x - u.x, y - u.y);
  if (d > 460) { u.x = u.px = c.x - cos(c.ang) * 14; u.y = u.py = c.y - sin(c.ang) * 14; u.path = null; } else if (d > 6) hWalkTo(u, x, y, d > 70 ? 1.3 : d > 24 ? 1.1 : .8);
}

// ---------------- TRAIN, from THE ARMY and from the yard's card (8.2) ----------------
// (playtest 4: TRAIN wanted a hand idle at the yard, and every yard grabs a freed hand first: to train one bow three
// cards were stripped, and THE ARMY sent you on a walk. Now THE ARMY (K) has the row the yard's card has: each arm with
// its price beside what the store has, and who goes: one idle, else a hand taken from a yard ("take one from"), the one
// the town needs least unless you pick another. They walk to the yard by themself. And a call to arms keeps a hand free)
const HTRN = { pick: '' };   // (the yard TRAIN takes from when nobody is idle, by its name: '' the one the town needs least)
const HTRN_NOBODY = 'nobody to train: more come when there are beds';
// call to arms: once a drill yard stands, the town keeps so many hands free for TRAIN while the army has room (the
// drafted wait at the yard already, and count). 1-hearth.js hAssign and the jobs board's MORE HANDS leave them be
function hOnCall() { const S = HS; if (!S || !S.army || !S.folk) return 0; const room = hArmyCap() - S.army.length; return room > 0 ? max(0, min(BALANCE_CONFIG.army.onCall | 0, room) - S.folk.filter(f => f.draft && !f.job).length) : 0; }
// the yards TRAIN can take a hand from, each once by its name (two fields are one 'field'): a workshop standing idle for
// want of stock first, then up from the bottom of the jobs board, then any other work (92-people.js); the last hands at
// food or wood only when there is no one else (last: what would stop coming in)
function hTrainFroms() {
  const S = HS, P = hJobOrder(), at = {}, out = [], add = (k, last) => { const n = hJobName(k); if (!at[n]) out.push(at[n] = { n, keys: [], last }); at[n].keys.push(k); };
  const keys = [...new Set(S.folk.filter(f => f.job && S.lots[f.job]).map(f => f.job))], ok = keys.filter(k => !hJobLast(k)), on = P.filter(k => ok.includes(k));
  for (const k of [...on.filter(k => S.lots[k].short), ...on.filter(k => !S.lots[k].short).reverse(), ...ok.filter(k => !P.includes(k))]) add(k, '');
  if (!out.length) for (const k of P.filter(k => keys.includes(k)).reverse()) add(k, hLotRes(S.lots[k]));
  return out;
}
const hTrainAt = o => { for (const k of o.keys) { const f = hJobHandAt(k); if (f) return f; } return null; };   // (the hand a yard gives up: 92-people.js)
// who TRAIN takes: one drafted, else one with no trade (hFreeHand), else a hand from the yard picked, or from the one the
// town needs least: { f, from: the yard's name ('' for one with no trade), last }
function hTrainPick() {
  const f = hFreeHand(); if (f) return { f, from: '', last: '' };
  const L = hTrainFroms(), q = L.find(o => o.n === HTRN.pick && hTrainAt(o)) || L.find(hTrainAt); return q ? { f: hTrainAt(q), from: q.n, last: q.last } : null;
}
const hTrainWho = p => p.f.n + ', ' + (p.from ? 'from the ' + p.from : p.f.draft ? 'drafted' : 'idle');
// what shuts the whole row ('' when it can be used): no drill yard standing (and what to build), no room, nobody to take
function hTrainShut() {
  const S = HS, B = HB.barracks, nm = hNm('barracks', 1);
  if (!hKindOn('barracks')) return Object.values(S.lots).some(L => L.k === 'barracks') ? 'the ' + nm.toLowerCase() + ' is going up: soldiers are trained there once it stands' : 'soldiers are trained at ' + hNmA(nm) + (S.fire >= B.fire ? ': build one' + hKeyAfter('build') : ', built once the hearth is ' + hNmA(HFIRE[B.fire].n));
  if (S.army.length >= hArmyCap()) return hArmyFull();
  return hTrainPick() ? '' : HTRN_NOBODY;
}
// one taken walks to the yard from where they stand, if that is any way off and the yard is at its drill (81-muster.js)
const hTrainFar = f => { const k = hKindOn('barracks'), at = k && hLotAt(k); return at && hYardOn() && hypot(f.x - at[0], f.y - at[1]) > 24 ? [f.x, f.y] : null; };
// who TRAIN takes, in the room there is: 'Mirel, from the quarry' (where that is too long, the name alone: the lit chip
// says where from). The pointer on it: why them. Returns where the words end
function hTrainWhoAt(c, x, y, x1, p) {
  let s = hTrainWho(p); if (textW(s) + 10 > x1 - x) s = p.f.n; const w = textW(s) + 10; if (w > x1 - x) return x;
  c.drawImage(HICON.folk, x, y); drawText(c, s, x + 10, y, p.last ? HUI.bad : HUI.text);
  if (inR(x - 1, y - 2, w + 2, 12)) TOWN.tip = [['TRAIN TAKES ' + p.f.n.toUpperCase(), HUI.gold, HICON.folk], [p.from ? 'from the ' + p.from + (p.from === HTRN.pick ? ', as you chose' : ': the hand the town needs least') : 'who has no trade: before anyone at work', HUI.paper], ...(p.last ? [['the last bringing in ' + p.last, HUI.bad]] : []), ['and they walk to the yard by themself', HUI.dim]];
  return x + w;
}
// the six arms: a button each, and its price under it in pictures, as prices are everywhere: red where short, and there
// (with room for it) what the store has, '5 (3)'. On the card what each is for as well, and there, where the buttons are
// narrow, each good on a line of its own. Returns its height
function hTrainArms(c, x, y, w, roles) {
  const bw = min(roles ? 52 : 90, floor((w - 4) / HCLS_K.length) - 2), p = hTrainPick(), who = p ? hTrainWho(p) : ''; let bx = x;
  for (const k of HCLS_K) {
    const C = HCLS[k], why = hTrainWhy(k), need = why && why.startsWith('needs'), mid = bx + round(bw / 2), cy = y + 18; c.fillStyle = C.pip; c.fillRect(bx + 2, y + 15, bw - 4, 1);
    hBtn(c, bx, y, bw, 14, C.n, () => hTrain(k), { off: !!why, why, cost: C.c, fit: .78, tag: 'btn:train ' + k, tip: [['TRAIN ' + hNmA(C.n).toUpperCase() + ': ' + C.r.toUpperCase(), HUI.gold, HUI_IC.sword], ...wrapText(C.d, 190).map(l => [l, HUI.paper]), ...(who && !why ? [['takes ' + who, p.last ? HUI.bad : HUI.text]] : []), ['trains for ' + C.t + 's of daylight, then joins Squad ' + HSQ[hJoinSq()].n, HUI.mute]] });
    if (roles) { hWordWrap(C.r, bw - 1).slice(0, 2).forEach((l, j) => textC(c, l, mid, cy + j * 9, need ? HUI.mute : HUI.paper, min(1, (bw - 1) / textW(l)), drawText)); }
    const P = roles ? C.c.map((n, j) => C.c.map((_, i) => i === j ? n : 0)).filter(q => q.some(n => n)) : [C.c];
    P.forEach((q, j) => hCostRow(c, q, mid, cy + (roles ? 19 : 0) + j * 9, true, false, hCostW(q, 1) <= bw, 2)); bx += bw + 2;   // (the numbers of one price close together, or it would be anybody's guess whose is whose)
  }
  return roles ? 57 : 29;
}
// "take one from: [field] [quarry] ...": as many of the yards TRAIN can take from as fit in room, the one it takes from
// always among them. Returns them, and the width they take
function hTrainFromFit(room, pick) {
  const L = hTrainFroms(), cw = o => textW(o.n) + 13; let sh = [], used = textW('take one from:') + 5;
  for (const o of L) { if (used + cw(o) > room) break; sh.push(o); used += cw(o); }
  const o = L.find(q => q.n === pick); if (o && !sh.includes(o)) { while (sh.length && used + cw(o) > room) used -= cw(sh.pop()); if (used + cw(o) <= room) { sh.push(o); used += cw(o); } }
  return [sh, sh.length ? used - 3 : 0];
}
// the chips: the one TRAIN takes from lit; a press picks another (red: the last hands bringing in food or wood)
function hTrainFromRow(c, x, y, sh, p) {
  const lab = 'take one from:'; drawText(c, lab, x, y + 2, HUI.dim); let px = x + textW(lab) + 5;
  for (const o of sh) {
    const bw = textW(o.n) + 10, f = hTrainAt(o), n = o.keys.reduce((a, k) => a + hWorkers(k), 0);
    hBtn(c, px, y, bw, 11, o.n, () => { HTRN.pick = o.n; sfx('ui'); }, { on: o.n === p.from, danger: !!o.last, tag: 'btn:train from ' + o.n, tip: [['TAKE ONE FROM THE ' + o.n.toUpperCase(), HUI.gold, HICON.folk], [(f ? f.n : 'one of them') + ' goes to the yard to train', HUI.paper], [n + ' at work there now', HUI.dim], ...(o.last ? [['the last bringing in ' + o.last + ': none comes in after', HUI.bad]] : [])] });
    px += bw + 3;
  }
}
// the yard card's TRAIN part: the soldiers' count and who goes; the arms; under them the yards to take one from, or (red)
// why the row is shut. Returns the line under it
function hTrainCard(c, tx, ly, tw, roles) {
  const n = HS.army.length, cap = hArmyCap(), s = 'soldiers ' + n + ' of ' + cap, why = hTrainShut(), p = !why && hTrainPick();
  c.drawImage(HUI_IC.sword, tx, ly); drawText(c, s, tx + 11, ly, n < cap ? HUI.text : HUI.bad); if (p) hTrainWhoAt(c, tx + 23 + textW(s), ly, tx + tw, p);
  ly += 12; ly += hTrainArms(c, tx, ly, tw, roles);
  if (why) hTextIn(c, why, tx, ly, tw, HUI.bad); else if (p.from) hTrainFromRow(c, tx, ly - 2, hTrainFromFit(tw, p.from)[0], p);
  return ly + 12;
}
// THE ARMY's TRAIN row, over its squads and its roll (35-ledger.js): TRAIN and who goes, the six arms with their prices,
// and under them the yards to take one from (the line kept while someone is idle, so that nothing moves under the
// pointer). Before a drill yard stands, or with no room or nobody to take, one line says why. Returns its height
function hLedTrain(c, x, y, w) {
  const why = hTrainShut(); if (why) { const L = wrapText(cap1(why) + '.', w - 4); L.forEach((l, i) => drawText(c, l, x + 2, y + i * 10, HUI.paper)); return L.length * 10 + 3; }
  const p = hTrainPick(), lab = 'TRAIN', lx = x + 16 + textW(lab), B = HUI.br; hHead(c, x, y, lx - x - 4, lab);
  const ex = hTrainWhoAt(c, lx, y, x + w, p) + 6; if (x + w - ex > 6) { c.fillStyle = B[2]; c.fillRect(ex, y + 3, x + w - ex, 1); c.fillStyle = B[0]; c.fillRect(ex, y + 4, x + w - ex, 1); }   // (the heading's rule)
  const ly = y + 12 + hTrainArms(c, x, y + 12, w, false); if (p.from) hTrainFromRow(c, x, ly - 2, hTrainFromFit(w, p.from)[0], p);
  return ly - y + 13;
}
// the yard's card while it goes up (8-panels.js): raised from a drill yard it trains on, so its row stays (without the
// roles: the work takes their room); going up the first time, one line says when it will
function hCardYardUp(c, tx, ly, tw, L) { if (L.lv > 0) hTrainCard(c, tx, ly, tw, false); else hTextIn(c, 'soldiers are trained here once it stands', tx, ly, tw, HUI.dim); }
// on the way to the yard (81-muster.js hYardTick): the recruit's figure walks from where they set out, round what stands,
// at the town's pace; true while on the way. One not there in so long is there
function hTrainWalk(a, f, x, y) {
  const u = f.u, W = BALANCE_CONFIG.army.toYard; if (!f.wt) { u.x = a.wk[0]; u.y = a.wk[1]; u.seed = a.id; u.rt = null; f.wt = 0; }
  u.px = u.x; u.py = u.y; u.tx = x; u.ty = y; let r = ++f.wt > W.most || hRoute(u, W.pace);
  if (r === null) { const dx = x - u.x, dy = y - u.y, d = hypot(dx, dy), s = min(d, W.pace); if (d > .01) { u.x += dx / d * s; u.y += dy / d * s; if (abs(dx) > .3) u.face = dx > 0 ? 1 : -1; } r = d <= 1.5; }   // (no country to walk round: straight there)
  const sp = hypot(u.x - u.px, u.y - u.py); u.moving = sp > .1 ? 1 : 0; u.walk += sp * .2;
  if (!r) return true; f.wt = 0; u.moving = 0; u.face = 1; return false;
}
