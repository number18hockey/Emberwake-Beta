// ---------------- the emberkin's tree ----------------
// An emberkin is a little of the hearth's own fire on two legs (6-army.js), and a fire can only shape what it has seen.
// What its kin can become, it learns from the beasts of the country: four lines, one to each beast that can be kept
// (19-beasts.js), three steps to a line, and one thing at the crown. A step wants the step before it, ember, and
// something of that beast the fire has seen:
//   1  one met in the wild        a den of that kind made quiet (the hawk: one seen over a spring)
//   2  one kept                   one of that kind in your pens
//   3  one that knows its trick   one of yours at level 3 (it hamstrings, tramples, roars, blinds)
// What has once been seen stays seen. Every emberkin has what the fire has learned: there is no choosing for each one.
// The numbers are in BALANCE_CONFIG.kin. The page of it is the forge's EMBERKIN part (46-kin-page.js).
const HKIN_LINES = [
  { k: 'hound', n: 'THE WOLVES', pl: 'wolves', den: 'wolf', look: 'wolf', col: '#e0d4b8', does: 'hamstrings' },
  { k: 'boar', n: 'THE BOARS', pl: 'boars', den: 'boar', look: 'boar', col: '#c9a06a', does: 'tramples' },
  { k: 'bear', n: 'THE BEARS', pl: 'bears', den: 'bear', look: 'bear', col: '#d9a066', does: 'roars' },
  { k: 'hawk', n: 'THE HAWKS', pl: 'hawks', den: '', look: 'hawk', col: '#8fd8ff', does: 'blinds' }];
// a share or a factor of BALANCE_CONFIG.kin in words, so that what a card says stays what the number does
function hKinPart(x) { const W = { 10: 'a tenth', 16: 'a sixth', 20: 'a fifth', 25: 'a quarter', 33: 'a third', 50: 'half', 66: 'two thirds', 100: 'as much again' }, p = round(abs(x) * 100); return W[p] || W[p - 1] || W[p + 1] || p + ' in a hundred'; }
const hKinMore = k => k === 1.5 ? 'half again' : hKinPart(k - 1);   // (1.5: 'half again as far'; 1.2: 'a fifth')
const HKINT = (() => {
  const B = BALANCE_CONFIG.kin, T = [], add = (id, ln, st, n, ds, d, say) => T.push({ id, ln, st, n, ds, d, say, need: ln < 0 ? null : [HKIN_LINES[ln].k, st] });
  add('pace', 0, 1, "WOLF'S PACE", 'runs ' + hKinPart(B.pace - 1) + ' faster', 'The fire has watched wolves run. Its kin go ' + hKinPart(B.pace - 1) + ' faster, and keep at your heel when you run.', 'The fire has watched the wolves run. Its kin run as they do.');
  add('chase', 0, 2, 'THE CHASE', 'runs down who flees', 'They go first for whoever has broken and runs, and strike them ' + hKinMore(B.chase) + ' as hard. With nobody to fight they run down game, as a hound at heel does, and it is meat for the town.', 'The fire has seen your hound at its work. Its kin go after whoever runs.');
  add('lame', 0, 3, 'HAMSTRING', 'its mark cannot run', 'What an emberkin strikes is lamed for a while. It cannot run from you, nor after you.', 'The fire\'s kin strike low now, as your hound does.');
  add('hide', 1, 1, "BOAR'S HIDE", 'turns ' + hKinPart(B.hide) + ' of a blow', 'A hide of cinders. Of every blow struck at an emberkin, ' + hKinPart(B.hide) + ' does not get through.', 'The fire has seen the boar\'s hide. Its kin wear cinders as thick.');
  add('rush', 1, 2, 'THE RUSH', 'charges its mark', 'With a run-up they charge. That first blow lands half again as hard, and staggers whoever it meets.', 'The fire\'s kin put their heads down and charge, as your boar does.');
  add('tramp', 1, 3, 'TRAMPLE', 'strikes ' + ['', 'one', 'two', 'three', 'four'][B.tramp] + ' at once', 'Every blow of an emberkin goes through ' + ['', 'one', 'two', 'three', 'four'][B.tramp] + ' who stand together.', 'Nothing stands in a row before the fire\'s kin now.');
  add('bulk', 2, 1, "BEAR'S BULK", hKinPart(B.bulk - 1) + ' more life', 'They stand broader, and have ' + hKinPart(B.bulk - 1) + ' more life.', 'The fire has seen the bear. Its kin stand broader.');
  add('sleep', 2, 2, 'WINTER SLEEP', 'put out, wakes at dawn', 'An emberkin that is put out is not lost. It sleeps in the coals, and steps out again at the next dawn with ' + hKinPart(B.sleep) + ' its life. It keeps its place by the fire meanwhile.', 'The fire\'s kin will sleep in the coals now, as your bear sleeps the winter out.');
  add('roar', 2, 3, 'ROAR', 'foes near lose heart', 'Closing with a foe, one of them roars. The heart goes out of every foe near, and into yours. Once in a while, among all of them.', 'The fire\'s kin have found a voice. It is the bear\'s.');
  add('eye', 3, 1, "HAWK'S EYE", 'sees and lights further', 'They see a foe from ' + hKinMore(B.eye) + ' as far, and throw their light ' + hKinMore(B.eye) + ' as far into the dark.', 'The fire has seen the hawk look down. Its kin see further, and light more of the dark.');
  add('wing', 3, 2, 'ON THE WING', 'some blows pass through', 'Of the blows struck at an emberkin, ' + hKinPart(B.wing) + ' pass through it as through flame.', 'The fire\'s kin have learned from your hawk not to be where the blow lands.');
  add('blind', 3, 3, 'BLIND', 'its mark cannot strike', 'What an emberkin strikes is dazzled. For a moment it cannot strike back.', 'The fire\'s kin strike at the eyes now, in a flare.');
  add('wild', -1, 4, 'KIN OF THE WILD', 'one more, and beasts mend', 'The fire keeps ' + ['', 'one', 'two'][B.wild.cap] + ' more emberkin alive. And a beast of yours beside an emberkin mends as fast as in its pen.', 'The fire knows the wild now, and the wild knows the fire.');
  // (sh: what a card says of it where it is too narrow and too low for the line above, with the same number in it: 46-kin-page.js)
  const sh = { hide: hKinPart(B.hide) + ' less harm', sleep: 'back at dawn', roar: 'foes lose heart', eye: 'sees further', wing: 'some blows miss it', blind: 'dazzles its mark' };
  for (const q of T) q.sh = sh[q.id] || '';
  return T;
})();
const HKIN = { roarT: 0, hush: 1 };   // (roarT: when one of them may roar again. hush: the first look after a town is opened says nothing of what it finds)
const hKinOf = id => HKINT.find(q => q.id === id);
const hKinHas = id => !!(HS && HS.kinT && HS.kinT[id]);
const hKinSaw = k => (HS && HS.kinSaw && HS.kinSaw[k]) | 0;
const hKinSawBlank = () => ({ hound: 0, boar: 0, bear: 0, hawk: 0 });
const hKinCost = q => hC({ ember: q.ln < 0 ? BALANCE_CONFIG.kin.crown : BALANCE_CONFIG.kin.step[q.st - 1] });
const hKinPrev = q => q.ln < 0 || q.st < 2 ? null : HKINT.find(p => p.ln === q.ln && p.st === q.st - 1);
const hKinLinesDone = () => HKINT.filter(q => q.ln >= 0 && q.st === 3 && hKinHas(q.id)).length;
// what the fire has yet to see before a step: in a few words ('needs a wolf den cleared'), and in a sentence for the tip
function hKinNeedSay(q, long) {
  const L = HKIN_LINES[q.ln], a = L.k === 'hound' ? 'a hound' : 'a ' + L.k;
  if (q.st === 1) return L.den ? (long ? 'The fire must first see one in the wild: make a ' + L.den + ' den quiet.' : 'needs a ' + L.den + ' den cleared') : (long ? 'The fire must first see one in the wild: come to a spring where a hawk circles.' : 'needs a hawk seen');
  if (q.st === 2) return long ? 'The fire must watch one that is yours: keep ' + a + ' in your pens.' : 'needs ' + a + ' kept';
  return long ? 'The fire must watch one of yours that has learned its trick: ' + a + ' of level 3, that ' + L.does + '.' : 'needs ' + a + ' that ' + L.does;
}
// why a step cannot be learned now ('' when it can)
function hKinNodeWhy(q) {
  if (HS.fire < 2) return 'needs a CAMPFIRE'; if (HS.low) return 'the fire burns too low'; if (hKinHas(q.id)) return 'learned';
  const p = hKinPrev(q); if (p && !hKinHas(p.id)) return 'needs ' + p.n + ' first';
  if (q.ln < 0) { if (hKinLinesDone() < 2) return 'needs the last step of two lines'; } else if (hKinSaw(q.need[0]) < q.need[1]) return hKinNeedSay(q);
  return hLackSay(hKinCost(q));
}
// the fire sees something of a beast: one in the wild (1), one kept (2), one that knows its trick (3). It never unsees.
// When that opens a step, the chronicle has a line of it (never at the first look into a town just opened)
function hKinSee(k, n, quiet) {
  const W = HS.kinSaw; if (!W || !(k in W) || (W[k] | 0) >= n) return false; W[k] = n; hDirty();
  if (!quiet && !HKIN.hush && HS.fire >= 2) { const q = HKINT.find(p => p.need && p.need[0] === k && p.need[1] === n), p = q && hKinPrev(q); if (q && !hKinHas(q.id) && (!p || hKinHas(p.id))) hSay('The fire has watched the ' + HKIN_LINES[q.ln].pl + '. Its kin could learn ' + q.n + '.', '#ffb04a'); }
  return true;
}
const hKinSeeDen = s => { const k = { wolf: 'hound', boar: 'boar', bear: 'bear' }[hDenKind(s)]; if (k) hKinSee(k, 1); };   // (a den made quiet: 17-sites.js)
// a look at what there is to see, now and then: who is in the pens and what they have learned, and the dens that lie
// quiet (which is also how a town from before the tree comes by what it has seen, and a den a squad cleared far off)
function hKinSeeTick() {
  if (HU.t % BALANCE_CONFIG.kin.seen) return;
  for (const b of HS.beasts) hKinSee(b.k, hBeastLv(b) >= 3 ? 3 : 2);
  for (const s of HC.sites) if (s.kind === 'den') { const L = HS.land[s.id]; if (L && L.c) hKinSeeDen(s); }
  HKIN.hush = 0;
}
function hKinLearn(id) {
  const q = hKinOf(id); if (!q || hKinNodeWhy(q)) { sfx('deny'); return false; }
  hPay(hKinCost(q)); HS.kinT[id] = 1; hSay(q.say, '#ffb04a'); sfx('fire', 0); sfx('shrine', 0); G.flash = .3; G.flashCol = '255,170,80';
  for (const k of HS.kin) if (k.u && hAlive(k.u)) hFx('burst', k.u.x, k.u.y - 6, { life: 20 });   // (every one of them flares with the fire)
  hDirty(); return true;
}
// the line the fire knows best, which its kin take after in the face (0: none yet; 1 to 4: the wolves, the boars, the
// bears, the hawks). Among lines known equally well, the one a step was learned of last
function hKinForm() { const n = [0, 0, 0, 0]; let f = 0, best = 0; for (const id in HS.kinT) { const q = hKinOf(id); if (!q || q.ln < 0) continue; if (++n[q.ln] >= best) { best = n[q.ln]; f = q.ln + 1; } } return f; }
// what an emberkin is, by the fire it came from (lv) and by what the fire has learned
function hKinNumbers(lv) {
  const B = BALANCE_CONFIG.kin, H = hKinHas;
  return { hp: round((50 + 12 * lv) * (H('bulk') ? B.bulk : 1)), dm: 1.5 + .16 * lv, skill: min(.9, .55 + .05 * lv), spd: 1.56 * (H('pace') ? B.pace : 1), torch: round(34 * (H('eye') ? B.eye : 1)), see: round(130 * (H('eye') ? B.eye : 1)), arm: H('hide') ? B.hide : 0, dodge: H('wing') ? B.wing : 0, cleave: H('tramp') ? B.tramp : 0, rch: H('tramp') ? B.reach : 0, k: H('bulk') ? r2(.86 * B.big) : .86, mend: 1 };
}
function hKinShape(u, lv) {
  const N = hKinNumbers(lv), S = SK[HKSK + hKinForm()] || SK[HKSK];
  u.maxhp = N.hp; u.dm = N.dm; u.skill = N.skill; u.spd = N.spd; u.torch = N.torch; u.kSee = N.see; u.arm = N.arm; u.dodge = N.dodge; u.cleave = N.cleave; u.rch = u.kRch = N.rch; u.kChase = hKinHas('chase') ? 1 : 0;
  if (!u.look || u.look.S !== S || u.look.k !== N.k) u.look = hLookMan(S, hItem('flint_daggers'), null, { kit: 'sword', k: N.k });
}
const hKinKey = lv => lv + ':' + Object.keys(HS.kinT).join();   // (an emberkin is shaped again when the fire grows, or learns)
// a blow of an emberkin's that lands: what the hound and the hawk taught
function hKinHit(a, v) {
  const B = BALANCE_CONFIG.kin; if (!hAlive(v)) return;
  if (hKinHas('lame')) { if (!(v.lame > HU.t)) hPopAt(v.x, v.y - 24, 'LAMED', '#ffb04a'); v.lame = max(v.lame | 0, HU.t + B.lame); }
  if (hKinHas('blind')) { if (v.cd < 60) hPopAt(v.x, v.y - (hKinHas('lame') ? 32 : 24), 'BLINDED', '#ffb04a'); v.cd = max(v.cd | 0, B.blind); }
}
function hKinKill(a, v) { const k = a.kin; if (k && v.team !== 0 && !v.prey) { k.kl = (k.kl | 0) + 1; hDirty(); } }   // (what each has put down is kept with it)
// going for its mark (asked by the brain at heel before every step of a fight: 6-army.js): the boar's run-up, the
// hound's way with whoever runs, the bear's voice
function hKinFight(u, t) {
  const B = BALANCE_CONFIG.kin, d = hDist(u, t);
  if (hKinHas('rush')) { if (u.st === 'idle' && d > B.rush[0] && d < B.rush[1]) u.charging = 1; else if (d > B.rush[1] + 20) u.charging = 0; }
  if (u.kChase) { const run = t.flee > 0 || !!t.prey; u.hitMul = run ? B.chase : 0; u.rch = (u.kRch | 0) + (run ? B.leap : 0); }   // (at one who runs it leaps in with the blow)
  if (hKinHas('roar') && !t.prey && d <= B.roar.near && HU.t >= HKIN.roarT) hKinRoar(u);
}
function hKinRoar(u) {
  const R = BALANCE_CONFIG.kin.roar; HKIN.roarT = HU.t + R.every;
  hNear(u.x, u.y, R.r, o => { if (!hAlive(o) || o === u || hDist(o, u) > R.r) return; if (o.team === 0) o.mor = min(100, o.mor + R.own); else if (hHostile(u, o, 0)) o.mor -= R.mor; });
  hPopAt(u.x, u.y - 30, 'ROAR', '#ffb04a'); hFx('ring', u.x, u.y - 4, { life: 30, r: R.r * .7, col: '#ffb04a' }); if (u.onScreen) { sfx('roar', 0); G.shake = max(G.shake, 2); }
}
// WINTER SLEEP. Put out, it is not gone: it lies in the coals (k.zz: the day it went out) and keeps its place by the fire
function hKinSleep(k, u) {
  if (!hKinHas('sleep')) return false; k.zz = hTownDay(); k.hp = BALANCE_CONFIG.kin.sleep; k.u = null; u.gone = true;
  hSay(k.n + ' has gone out, and sleeps in the coals till dawn.', '#ffb04a'); hFx('burst', u.x, u.y - 6, { life: 20 }); sfx('fire', 0); hDirty(); return true;
}
function hKinWake(k) { if (hTownDay() <= k.zz) return; k.zz = 0; k.born = 1; hSay(k.n + ' steps out of the coals again.', '#ffb04a'); sfx('fire', 0); hDirty(); }
// KIN OF THE WILD: how much a beast of yours mends at a time where it stands (3 in its pen: 19-beasts.js)
function hKinWarm(u) { const W = BALANCE_CONFIG.kin.wild; if (!hKinHas('wild')) return 1; for (const k of HS.kin) if (k.u && hAlive(k.u) && hDist(k.u, u) < W.r) return W.mend; return 1; }
