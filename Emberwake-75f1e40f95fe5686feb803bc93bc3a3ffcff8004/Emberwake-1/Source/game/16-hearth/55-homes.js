// ============================================================
//  THE HEARTH: where each of the town's people sleeps and how content they are there; supper together at the end of the
//  working day; a lantern in the hand after dark. (And the village's own life, each tick: hLifeTick.)
//    home     a bed of their own under a roof (a home's, or the keep's), the nearest free one to where they work, and
//             kept; with none free they sleep by the fire, and are the less content for it
//    comfort  what a home is worth to whoever lives in it (BALANCE_CONFIG.village.comfort): a well, the tavern and the
//             hearth near its door, a track, a path or paving up to the door, a better roof, the decorations about it
//             (58-decor.js), good company under the roof; less for the noise of a yard near it, a grumbler at the table, an
//             empty store. A festival lifts it for a few days. It makes their mood (glum, settled, content, happy), and at
//             their trade they work so much harder for it (L.vk, the yard's: hWorkK, 21-economy.js)
//    supper   late in the day, while there is food in the store, the yards and the posts stop and the town eats together:
//             round the hearth, or at the tavern's door if that is nearer home. (The idle are already at the fire: they eat
//             where they sit.) What the yards make is counted by who works them, not by who is at them this moment
// ============================================================
const HLIFE = { supT: -1, supN: 0, tavN: 0 };
const HMOOD = ['glum', 'settled', 'content', 'happy'], HMOOD_COL = ['#ff9a8a', '#c9b998', '#8ff5e6', '#ffd35a'];

// ---------------- a bed for each ----------------
// the door of a home (or the keep's step): what is near it is near the home
function hHomeDoor(key) {
  const L = HS.lots[key], [mx, by] = hLotAt(key); if (key === HKEEP || !L || L.lv < 1) return [mx, by + 1];
  const s = hearthSprite(L.k, L.lv, L.seed); return [mx - s.ax + s.door, by + 1];
}
// each keeps the bed they have while it stands; whoever has none is given the free one nearest their yard or their post
function hHomesAssign() {
  const S = HS, more = hTech('charter') ? 2 : 0, cap = {}, used = {}, rest = [];
  for (const k in S.lots) { const L = S.lots[k]; if (L.lv < 1 || (L.k !== 'house' && L.k !== 'keep')) continue; const d = hDef(L); if (d.beds) { cap[k] = d.beds + (L.k === 'house' ? more : 0); used[k] = 0; } }
  for (const f of S.folk) { if (f.home && cap[f.home] !== undefined && used[f.home] < cap[f.home]) used[f.home]++; else rest.push(f); }
  for (const f of rest) {
    const at = f.job && S.lots[f.job] ? hLotAt(f.job)[0] : f.post && S.lots[f.post] ? hLotAt(f.post)[0] : hMid(); let best = null, bd = 1e9;
    for (const k in cap) if (used[k] < cap[k]) { const d = abs(hLotAt(k)[0] - at); if (d < bd) { bd = d; best = k; } }
    f.home = best; if (best) used[best]++;
  }
}

// ---------------- how content they are ----------------
// [points, what makes them: [words, points]...] for whoever lives at key (f: the one asking; their own turn of mind is
// not company to themselves)
function hComfort(key, f) {
  const S = HS, C = BALANCE_CONFIG.village.comfort, parts = [], add = (n, v) => { if (v) parts.push([n, round(v * 100) / 100]); }, L = key && S.lots[key];
  if (!L || L.lv < 1) add('no bed under a roof', C.rough);
  else {
    const [dx, dy] = hHomeDoor(key), near = kind => Object.keys(S.lots).some(k => { const M = S.lots[k]; if (M.k !== kind || M.lv < 1) return false; const p = hLotAt(k); return hypot(p[0] - dx, p[1] - dy) < C.r; });
    if (L.lv > 1) add('a ' + hDef(L).n.toLowerCase() + ' to live in', (L.lv - 1) * C.level);
    if (near('well')) add('a well near', C.well);
    if (near('tavern')) add('the tavern near', C.tavern);
    if (S.fire > 0 && hypot(hMid() - dx, HPLAN.fire - dy) < C.r) add('the hearth near', C.hearth);
    const o = HC.k ? hTileOf(dx, dy + 6) : -1, q = o >= 0 ? hWearQ(o) : -1;
    if (q >= 0 && HFREE.pave && HFREE.pave.has(q)) add('paving to the door', C.paved); else if (o >= 0) { const l = hWearLv(o); if (l) add(l > 1 ? 'a path to the door' : 'a track to the door', C.path[l]); }
    let noise = 0; for (const k in S.lots) { const M = S.lots[k]; if (M.lv > 0 && C.noisy.includes(M.k)) { const p = hLotAt(k); if (hypot(p[0] - dx, p[1] - dy) < C.noiseR) noise += C.noise; } }
    if (noise) add('the noise of a yard', -min(C.noiseMost, noise));
    const dec = hDecorNear(dx, dy, C.r); if (dec) add('flowers and such about it', min(C.decorMost, dec));
    let mates = 0; for (const g of S.folk) if (g !== f && g.home === key) mates += hTraitDef(g).home || 0;
    if (mates) add(mates > 0 ? 'good company under the roof' : 'a grumbler at the table', mates);
  }
  if (S.life && S.life.fest && hTownDay() - S.life.fest < C.festDays) add('the festival still talked of', C.fest);
  if (S.hungry > 6) add('an empty store', C.hungry);
  return [round(parts.reduce((a, p) => a + p[1], 0) * 100) / 100, parts];
}
// someone's mood: 0 glum, 1 settled, 2 content, 3 happy
function hMoodOf(f) { const c = hComfort(f.home, f)[0], M = BALANCE_CONFIG.village.comfort.mood; return c < M[0] ? 0 : c < M[1] ? 1 : c < M[2] ? 2 : 3; }
// how much harder they work at their trade for it (1: as anyone)
function hHomeK(f) { const C = BALANCE_CONFIG.village.comfort; return clamp(1 + hComfort(f.home, f)[0] * C.work, C.workMin, C.workMost); }
// each yard's own: how hard its hands work, for their homes and their turns of mind together (L.vk: hWorkK)
function hVkTick() {
  const S = HS;
  for (const key in S.lots) {
    const L = S.lots[key]; if (L.lv < 1 || !hJob(HB[L.k])) continue; const F = S.folk.filter(f => f.job === key); if (!F.length) { delete L.vk; continue; }
    L.vk = round(F.reduce((a, f) => a + (1 + hTraitWork(f, L.k)) * hHomeK(f), 0) / F.length * 1000) / 1000;
  }
}
// the town's mood, all told: the mean of everyone's, as a word (and its colour)
function hTownMood() { const F = HS.folk; if (!F.length) return null; const m = round(F.reduce((a, f) => a + hMoodOf(f), 0) / F.length); return [HMOOD[m], HMOOD_COL[m]]; }

// ---------------- supper ----------------
const hSupOn = () => { const S = HS; return !!S && S.fire > 0 && G.clock >= BALANCE_CONFIG.village.supper.from && G.clock < .7 && G.dn > .3 && S.stock.food >= 1 && !hVilFestOn() && !hVilAlarm(); };
// where someone sits down to it: at the tavern's door if that is nearer home than the hearth (so many places there), else
// in a ring before the hearth, outside the idle's own (25-village.js: hVilSpots). [x, y, act, which way they face]
function hSupSpot(f, i) {
  const mid = hMid(), tk = hKindOn('tavern'), hx = f.home && HS.lots[f.home] ? hHomeDoor(f.home)[0] : f.x;
  if (tk && HLIFE.tavN < BALANCE_CONFIG.village.supper.tavern) {
    const L = HS.lots[tk], s = hearthSprite('tavern', L.lv, L.seed), [mx, by] = hLotAt(tk), door = mx - s.ax + s.door;
    if (abs(door - hx) < abs(mid - hx)) { const k = HLIFE.tavN++, sd = k & 1 ? 1 : -1; f.sw = 1; return [door + sd * (10 + (k >> 1) * 7), by + 5 + (k % 3) * 2, 'warm', -sd]; }
  }
  f.sw = 0; const n = 14, k = i % 42, a = PI * (.06 + .88 * ((k % n) / (n - 1))), r = 62 + ((k / n) | 0) * 12, x = round(mid + cos(a) * r);
  return [x, round(170 + sin(a) * 15), 'warm', x < mid ? 1 : -1];
}
// someone at supper (true: this tick is supper's): the yards' hands, and the posts kept by day (the herb beds, the council,
// the pens). Not those out past the gate or carrying, not the builders, not at a chore
function hSupper(f, i, day) {
  const P = f.post && HS.lots[f.post];
  const at = day && hSupOn() && !f.out && !f.carry && !f.shel && !f.chore && !f.fetch && !f.pub && ((f.job && (f.st === 'start' || f.st === 'field')) || (P && f.st === 'post' && (P.k === 'apothecary' || P.k === 'council' || P.k === 'kennel')));
  if (!at) { if (f.sup) { f.sup = 0; f.sw = 0; f.t = 0; } return false; }
  if (HLIFE.supT !== TOWN.t) { HLIFE.supT = TOWN.t; HLIFE.supN = 0; HLIFE.tavN = 0; }
  const q = hSupSpot(f, i); f.sup = 1; f.in = 0; f.tool = null; f.chat = null; hGo(f, q[0], q[1]);
  if (hStep(f, .5)) { f.act = q[2]; f.face = q[3]; }
  return true;
}
// eating now: at supper, or one of the idle at the fire while it is supper time (not whoever was called from it: the bell,
// a chore)
const hSupBy = f => !!f.sup && !f.shel && !f.chore && !f.fetch && !f.pub && hSupOn();
const hEating = f => hCoGuest() ? !!f.eatN : !f.carry && !f.in && !f.out && !f.shel && (f.sup ? hSupBy(f) && !!f.act : f.st === 'idle' && !f.job && (f.act === 'sit' || f.act === 'warm' || f.act === 'rest') && hSupOn());
function hSupNow(f) {
  if (hSupBy(f)) return f.act ? 'at supper ' + (f.sw ? 'by the tavern' : 'by the hearth') : 'going to supper';
  return hEating(f) ? 'at supper by the hearth' : null;
}
Object.assign(HTALK, { sup: ['Pass the bread. Not that bread, the good bread.', 'Best part of the day, this.', 'Stew again. I am not complaining. I am noting it.'] });
// a bowl in the off hand
function hPropBowl(c, P) { const h = hVilHand(P, false), x = round(h[0]) - 2, y = round(h[1]) - 2; c.fillStyle = INK; c.fillRect(x - 1, y, 6, 3); c.fillStyle = HPAL.wood[3]; c.fillRect(x, y + 1, 4, 1); c.fillStyle = '#c98a3a'; c.fillRect(x, y, 4, 1); }

// ---------------- after dark ----------------
// a lantern in the off hand: whoever is about after dark, walking or at their post (not at the fire, not at work with both hands)
const HLANTERN_ACT = ['', 'keepwatch', 'host', 'serve', 'chat', 'drink', 'toast'];
const hLanternOn = f => !!HS && HS.fire > 0 && G.dn < BALANCE_CONFIG.village.lantern.dark && !f.in && !f.out && !f.carry && !f.shel && HLANTERN_ACT.includes(f.act);
function hPropLantern(c, P) { const h = hVilHand(P, false); c.fillStyle = HPAL.iron[1]; c.fillRect(round(h[0]) - 1, round(h[1]), 3, 4); c.fillStyle = '#ffd98a'; c.fillRect(round(h[0]), round(h[1]) + 1, 1, 2); return [h[0], h[1] + 2]; }
// (over the dark: each lantern's flame, and the visitors' own: 57-visitors.js)
function hLifeOver(c) {
  const nk = clamp(1.2 - G.dn * 1.35, 0, .7);
  for (const f of HS.folk) { if (f.lx === null || f.lx === undefined || f.in || f.out) continue; c.globalAlpha = .25 + nk; c.fillStyle = '#ffd98a'; c.fillRect(round(f.lx) - 1, round(f.ly) - 1, 2, 3); c.globalAlpha = 1; }
  hEvOver(c);
}
// what the warden can do among the village's own: pat a dog, speak with whoever has come up the road
function hLifeNear(put) { hAnimNear(put); hEvNear(put); hSideNear(put); }   // (hSideNear: the hearth's own dog, 56-fireside.js)

// ---------------- what is said of someone ----------------
// the lines of the tip over one of the town's people: who, their trade and turn of mind, how they are at home, and what
// they are doing now (with its sign, last). The one that is shown (1: hTipDraw) is what their row does not say: what they
// are like, and how content they are and for what most of all (what is worst, for the glum; the best of it, for the rest)
function hFolkTip(f) {
  const d = hFolkDoing(f), tr = hTraitOf(f), m = hMoodOf(f), home = f.home && HS.lots[f.home] ? (f.home === HKEEP ? 'beds in ' + hKeepNm() : 'lives in a ' + hDef(HS.lots[f.home]).n.toLowerCase()) : 'sleeps by the fire';
  const sg = m ? 1 : -1, why = hComfort(f.home, f)[1].filter(p => p[1] * sg > 0).sort((a, b) => (b[1] - a[1]) * sg)[0];
  return [[f.n, HUI.gold, HICON.folk], [cap1(d[0]) + ', ' + tr, HUI.text], [hTraitLine(tr), HUI.mute], [tr + ' by nature, and ' + HMOOD[m].toLowerCase() + ': ' + (why ? why[0] : home), HMOOD_COL[m], null, 1], [home, HUI.dim], [d[1], HUI.dim, hMarkIc(hMarkOf(f))]];
}

// ---------------- each tick ----------------
function hLifeTick() {
  const S = HS; if (!S) return; if (!S.life) S.life = hLifeBlank();
  if (!netGuest()) {   // (who lives where, and who keeps which post, are the host's to say in a friend's town: 99-alive.js)
    if (TOWN.t % 120 === 7 || S.folk.some(f => f.home === undefined)) hHomesAssign();
    if (TOWN.t % 120 === 37) hPostAssign();
  }
  if (TOWN.t % 60 === 17) hVkTick();
  hAnimTick();   // (the beasts about the town, the forge's sparks: 56-livestock.js)
  hEvTick();   // (who comes up the road: 57-visitors.js)
  hSideTick();   // (the fireside, and the hearth's dog: 56-fireside.js)
}
