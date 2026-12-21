// ============================================================
//  THE HEARTH: the trades of its people, their turns of mind, and the posts kept by those with no yard of their own.
//  A trade is the yard someone works (a woodcutter at the lodge, a smith at the forge) or the post they keep: the
//  innkeeper at the tavern, the herbalist in the herb beds, the scribe at the council hall's door, the watchman at a
//  tower's foot through the night, the beastkeeper at the pens. Each trade has its own coat and its own hat, so that the
//  street can be read at a glance. Each of the town's people has a turn of mind as well (diligent, hardy, nimble...), the
//  same for a name always, and what it does is in BALANCE_CONFIG.village.traits.
//  Posts are filled only from those the yards and the builders can spare (hPostAssign), in the order BALANCE_CONFIG.village.
//  posts gives; what a post gives is counted by who is posted there, not by who is standing at it this moment, so that it
//  holds steady through the night and the day.
// ============================================================
// the trade of each kind of yard, and of each post
const HTRADE = { lumber: 'woodcutter', mason: 'quarryman', farm: 'farmer', forge: 'blacksmith', mine: 'miner', sawmill: 'sawyer', stoneworks: 'mason', market: 'trader',
  tavern: 'innkeeper', apothecary: 'herbalist', council: 'scribe', tower: 'watchman', kennel: 'beastkeeper' };
// what someone's trade is: their yard's, or their post's (null: none yet)
function hTradeOf(f) {
  const L = f.job && HS.lots[f.job]; if (L) return HTRADE[L.k] || 'worker';
  const P = f.post && HS.lots[f.post]; return P ? HTRADE[P.k] || null : null;
}

// ---------------- the coats and the hats ----------------
// the cut of each kind of coat, as torsoSpr's rows: C the cloth, c its light side, d its shade, e a buckle or a badge, b
// the belt; a and A an apron, F and f a fur mantle, M and m mail. A robe hangs below the belt, over the top of the legs
const HTORSO = {
  plain: ['CCCCCC', 'CCCCCc', 'CCeCCc', 'CCCCCc', 'bbbbbb', 'dCCCCc', 'dCCCCd', '.dCCd.'],
  apron: ['CCCCCC', 'CCCCAc', 'CCCAAA', 'CCCaAA', 'bbbAAA', 'dCCaAA', 'dCCaAA', '.dCaA.'],
  mantle: ['FFFFFF', 'fFFFFf', 'CCeCCc', 'CCCCCc', 'bbbbbb', 'dCCCCc', 'dCCCCd', '.dCCd.'],
  tabard: ['MMMMMM', 'CCCCCm', 'CCeeCc', 'CCeeCc', 'bbbbbb', 'dCCCCc', 'dCCCCd', '.mCCm.'],
  robe: ['CCCCCC', 'CCCCCc', 'CCeCCc', 'CCeCCc', 'bbbbbb', 'dCCCCc', 'dCCCCc', 'dCCCCc', 'dCCCCc', 'dCCCCd', '.dCCd.']
};
// each trade's coat: its cut and its colours; arm: what the sleeves are ('skin': bare arms; else the cloth's light and
// shade), leg: hose to match a long coat
const HLOOK = {
  woodcutter: { cut: 'plain', C: '#4f6b3a', c: '#6a8a4e', d: '#3a5030', e: '#c9a44a', b: '#4a3220' },
  quarryman: { cut: 'plain', C: '#7a7468', c: '#958f82', d: '#5a554c', e: '#c9c0a8', b: '#3f332c' },
  farmer: { cut: 'plain', C: '#b8a57a', c: '#d0bf94', d: '#8f7f5a', e: '#6a8a4e', b: '#6e4d33' },
  blacksmith: { cut: 'apron', C: '#5a4a40', c: '#6e5c50', d: '#3f332c', e: '#8c8b97', b: '#2a1e18', a: '#5a3a24', A: '#7a5034', arm: 'skin' },
  miner: { cut: 'plain', C: '#4a4438', c: '#5e574a', d: '#332f26', e: '#c9a44a', b: '#2a1e18' },
  sawyer: { cut: 'plain', C: '#7a5a3a', c: '#94704a', d: '#5a4028', e: '#e0d4b8', b: '#3f2a1a' },
  mason: { cut: 'apron', C: '#8c8b97', c: '#a8a7b2', d: '#6d6c7a', e: '#e0d4b8', b: '#4a3220', a: '#c9c0a8', A: '#e0d8c0' },
  trader: { cut: 'plain', C: '#6a2e4a', c: '#86405f', d: '#4c2034', e: '#ffd35a', b: '#c9a44a' },
  innkeeper: { cut: 'apron', C: '#7a5a3a', c: '#94704a', d: '#5a4028', e: '#c9a44a', b: '#4a3220', a: '#d8d0bc', A: '#f0ead8' },
  herbalist: { cut: 'plain', C: '#6a7a4a', c: '#84955e', d: '#4c5834', e: '#c58cf2', b: '#6e4d33' },
  scribe: { cut: 'robe', C: '#35435c', c: '#475875', d: '#262f42', e: '#ffd35a', b: '#c9a44a', leg: ['#35435c', '#262f42'] },
  watchman: { cut: 'tabard', C: '#8c2c24', c: '#a93a2a', d: '#6b2018', e: '#ffd35a', b: '#2a1e18', M: '#8c8b97', m: '#6d6c7a', arm: ['#8c8b97', '#6d6c7a'] },
  beastkeeper: { cut: 'mantle', C: '#6e604b', c: '#86765e', d: '#544836', e: '#c9a44a', b: '#4a3220', F: '#a8885e', f: '#8a6a4a' }
};
const HTRADE_SK = new Map();
// someone's look in the coat of their trade: their own face, hair and hands (SK[sk]), the trade's clothes
function hTradeSk(sk, tr) {
  const B = SK[sk] || SK[20], W = tr && HLOOK[tr]; if (!W) return B;
  const id = sk + ':' + tr; let S = HTRADE_SK.get(id); if (S) return S;
  S = Object.assign({}, B, { torso: spr(HTORSO[W.cut], W) });
  if (W.arm === 'skin') { S.arm = B.hand; S.armB = B.handB; } else if (W.arm) { S.arm = W.arm[0]; S.armB = W.arm[1]; } else { S.arm = W.c; S.armB = W.d; }
  if (W.leg) { S.leg = W.leg[0]; S.legB = W.leg[1]; }
  HTRADE_SK.set(id, S); return S;
}
// each trade's hat, drawn on the head as it turns and nods (drawHat, 07-fighters): the top of the head at y -6, the
// face to the right
const HHAT = {
  woodcutter(c) { c.fillStyle = '#4f6b3a'; c.fillRect(-3, -8, 6, 2); c.fillRect(-4, -7, 2, 6); c.fillStyle = '#3a5030'; c.fillRect(-4, -2, 2, 1); c.fillRect(-5, -6, 1, 3); c.fillRect(-6, -3, 1, 3); c.fillStyle = '#6a8a4e'; c.fillRect(-2, -8, 4, 1); c.fillRect(3, -7, 1, 1); },
  quarryman(c) { c.fillStyle = '#5a554c'; c.fillRect(-3, -8, 6, 2); c.fillStyle = '#7a7468'; c.fillRect(-2, -9, 4, 1); c.fillStyle = '#3f3a33'; c.fillRect(2, -7, 3, 1); },
  farmer(c) { c.fillStyle = '#b8984a'; c.fillRect(-5, -7, 11, 1); c.fillStyle = '#e0c070'; c.fillRect(-3, -10, 6, 3); c.fillStyle = '#a93a2a'; c.fillRect(-3, -8, 6, 1); c.fillStyle = '#f0d890'; c.fillRect(-2, -10, 3, 1); },
  blacksmith(c) { c.fillStyle = '#a93a2a'; c.fillRect(-3, -5, 7, 1); c.fillStyle = '#8c2c24'; c.fillRect(-4, -5, 1, 1); c.fillRect(-5, -4, 1, 2); },
  miner(c) { c.fillStyle = '#4a4438'; c.fillRect(-3, -8, 7, 2); c.fillStyle = '#5e574a'; c.fillRect(-2, -9, 5, 1); c.fillStyle = '#e0d8c0'; c.fillRect(1, -11, 1, 2); c.fillStyle = (TOWN.t >> 3) & 1 ? '#ffd35a' : '#ff9a3d'; c.fillRect(1, -12, 1, 1); },
  sawyer(c) { c.fillStyle = '#7a5a3a'; c.fillRect(-3, -8, 6, 2); c.fillStyle = '#94704a'; c.fillRect(-2, -9, 4, 1); c.fillStyle = '#4a3220'; c.fillRect(3, -7, 3, 1); },
  mason(c) { c.fillStyle = '#e0d8c0'; c.fillRect(-3, -8, 6, 2); c.fillRect(-2, -10, 4, 2); c.fillRect(-1, -11, 2, 1); c.fillStyle = '#b8b09a'; c.fillRect(-3, -7, 6, 1); c.fillRect(0, -10, 1, 2); },
  trader(c) { c.fillStyle = '#a93a2a'; c.fillRect(-3, -8, 7, 2); c.fillStyle = '#c94a4e'; c.fillRect(-2, -9, 5, 1); c.fillStyle = '#e0d4b8'; c.fillRect(-4, -11, 1, 3); c.fillRect(-5, -12, 1, 2); c.fillStyle = '#ffd35a'; c.fillRect(-3, -8, 1, 1); },
  innkeeper(c) { c.fillStyle = '#f0ead8'; c.fillRect(-3, -7, 6, 2); c.fillRect(-4, -6, 2, 4); c.fillStyle = '#c9c0a8'; c.fillRect(-4, -3, 2, 1); c.fillRect(2, -6, 1, 1); },
  herbalist(c) { c.fillStyle = '#a8904a'; c.fillRect(-6, -6, 13, 1); c.fillStyle = '#d4ba6a'; c.fillRect(-3, -9, 6, 3); c.fillStyle = '#e8d08a'; c.fillRect(-2, -9, 3, 1); c.fillStyle = '#6a8a4e'; c.fillRect(-4, -10, 1, 3); c.fillStyle = '#c58cf2'; c.fillRect(-4, -11, 1, 1); },
  scribe(c) { c.fillStyle = '#262f42'; c.fillRect(-3, -7, 6, 2); c.fillRect(-4, -6, 2, 5); c.fillStyle = '#35435c'; c.fillRect(-2, -7, 3, 1); c.fillStyle = '#f4efe6'; c.fillRect(-5, -10, 1, 4); c.fillRect(-6, -12, 1, 2); c.fillStyle = '#c9c0a8'; c.fillRect(-5, -6, 1, 1); },
  watchman(c) { c.fillStyle = '#6d6c7a'; c.fillRect(-5, -6, 11, 1); c.fillStyle = '#8c8b97'; c.fillRect(-3, -9, 6, 3); c.fillStyle = '#a8a7b2'; c.fillRect(-2, -9, 3, 1); c.fillStyle = '#4b4a56'; c.fillRect(-3, -7, 6, 1); },
  beastkeeper(c) { c.fillStyle = '#8a6a4a'; c.fillRect(-4, -8, 7, 3); c.fillStyle = '#a8885e'; c.fillRect(-3, -9, 5, 1); c.fillRect(-4, -6, 7, 1); c.fillStyle = '#6e5034'; c.fillRect(-3, -8, 1, 1); c.fillRect(1, -8, 1, 1); }
};

// ---------------- their turns of mind ----------------
const HTRAIT_OF = new Map();
// someone's turn of mind: one of BALANCE_CONFIG.village.traits, from their name (so a name always has the same one, and it
// needs no saving)
function hTraitOf(f) {
  const n = (f && f.n) || ''; let k = HTRAIT_OF.get(n); if (k) return k;
  const K = Object.keys(BALANCE_CONFIG.village.traits); let h = 7; for (let i = 0; i < n.length; i++) h = (Math.imul(h, 31) + n.charCodeAt(i)) >>> 0;
  k = K[h % K.length]; HTRAIT_OF.set(n, k); return k;
}
const hTraitDef = f => BALANCE_CONFIG.village.traits[hTraitOf(f)] || {};
// how much harder someone works at a kind of yard for their turn of mind (0: no more than anyone)
function hTraitWork(f, kind) { const T = hTraitDef(f); return T.work && (!T.at || T.at.includes(kind)) ? T.work : 0; }
// how much quicker on their feet (1: as anyone)
const hFolkPace = f => 1 + (hTraitDef(f).walk || 0);
// a turn of mind said in a few words, from what BALANCE_CONFIG gives it
function hTraitLine(k) {
  const T = BALANCE_CONFIG.village.traits[k] || {}, pc = v => round(v * 100) + '%', or = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' or ' + a[a.length - 1] : a[0], out = [];
  if (T.work) out.push('works ' + pc(T.work) + ' harder' + (T.at ? ' as a ' + or(T.at.map(q => HTRADE[q] || q)) : ''));
  if (T.walk) out.push('is ' + pc(T.walk) + ' quicker on their feet');
  if (T.home) out.push((T.home > 0 ? 'cheers' : 'sours') + ' the home they share (' + (T.home > 0 ? '+' : '') + T.home + ' comfort)');
  if (T.watch) out.push('a tower they keep reaches ' + pc(T.watch) + ' further again');
  if (T.keep) out.push('beasts they keep train for ' + pc(T.keep) + ' less again');
  return out.join('; ');
}

// ---------------- the posts ----------------
// the posts there are now, in the order they are filled: [key, kind, how many hands it wants]
function hPostWant() {
  const P = BALANCE_CONFIG.village.posts, out = [];
  for (const kind of P.order) for (const key of Object.keys(HS.lots).sort()) { const L = HS.lots[key]; if (L.k !== kind || L.lv < 1) continue; const n = (P.staff[kind] || [])[L.lv - 1] | 0; if (n > 0) out.push([key, kind, n]); }
  return out;
}
// someone taken off their post: back among the idle
function hPostFree(f) { f.post = null; if (f.st === 'post') { f.st = 'idle'; f.in = 0; f.tool = null; f.t = 0; f.wait = 30; } }
// who of the idle goes to a post: a sharp eye for a tower, a gentle hand for the pens, else whoever is first (and one
// fetching for the builders last of all)
function hPostPick(kind) {
  const F = HS.folk.filter(f => !f.job && !f.out && !f.post && !f.chore && !f.free && !f.was && !f.draft && f.st !== 'come').sort((a, b) => (a.fetch ? 1 : 0) - (b.fetch ? 1 : 0));   // (never one the player keeps free, nor one whose yard waits for them: 92-people.js)
  const want = kind === 'tower' ? 'sharp' : kind === 'kennel' ? 'gentle' : null;
  return (want && F.find(f => hTraitOf(f) === want)) || F[0] || null;
}
// the posts filled from whoever the yards can spare: the yards come first (hAssign), then so many are kept free for the
// builders (build.work.hands while something is going up), spare more, and one more while trees are marked for felling.
// The posts take whoever is left in their order, so that the last of them go without first; whoever keeps a post keeps
// it while there is room for it
function hPostAssign() {
  const S = HS; if (!S) return; const P = BALANCE_CONFIG.village.posts, F = S.folk, want = hPostWant(), ok = new Set(want.map(w => w[0]));
  for (const f of F) if (f.post && (f.job || f.out || !ok.has(f.post))) hPostFree(f);
  const keep = hWorkKeep() + P.spare + (S.fell.length ? 1 : 0); let room = max(0, F.filter(f => !f.job && !f.out).length - keep);
  const take = want.map(w => { const k = min(w[2], room); room -= k; return k; });
  want.forEach(([key], i) => { const have = F.filter(f => f.post === key); while (have.length > take[i]) hPostFree(have.pop()); });
  want.forEach(([key, kind], i) => {
    let have = F.filter(f => f.post === key).length;
    while (have < take[i]) { const f = hPostPick(kind); if (!f) break; f.post = key; f.chat = null; f.shop = 0; if (f.st === 'idle') f.t = 0; have++; }
  });
}
// how many are posted at a kind of building (or at the one lot, given its key)
const hPostN = (kind, key) => HS ? HS.folk.filter(f => f.post && (key ? f.post === key : HS.lots[f.post] && HS.lots[f.post].k === kind)).length : 0;
// what the posts give (BALANCE_CONFIG.village.posts): the council learns faster for each scribe; wanderers come sooner for
// an innkeeper; a tower's bow reaches further with a watchman at its foot (a sharp one further again); training at the
// pens takes less food and less time with a beastkeeper (a gentle one less again)
const hScribeK = () => 1 + BALANCE_CONFIG.village.posts.scribe.k * hPostN('council');
const hInnK = () => hPostN('tavern') ? 1 - BALANCE_CONFIG.village.posts.inn.come : 1;
function hWatchK(key) { const f = HS.folk.find(q => q.post === key); return f ? 1 + BALANCE_CONFIG.village.posts.watch.range + (hTraitDef(f).watch || 0) : 1; }
function hKeepK(which) {
  const F = HS ? HS.folk.filter(q => q.post && HS.lots[q.post] && HS.lots[q.post].k === 'kennel') : []; if (!F.length) return 1;
  return max(.3, 1 - BALANCE_CONFIG.village.posts.keeper[which] - max(0, ...F.map(f => hTraitDef(f).keep || 0)));
}
// someone at their post, if they are on duty now (true: this tick is the post's). Off duty they live as the rest do: home
// at night, at their ease by day. The watchman keeps the night; the innkeeper the day and the evening, till the tavern
// shuts; the herbalist, the scribes and the beastkeeper the day (supper takes them, as it takes the yards: 55-homes.js)
function hPostTick(f, i, day) {
  const key = f.post, L = key && HS.lots[key]; if (!L || f.job) return false;
  const k = L.k, raid = hRaidOn() || !!HWD.danger || !!HDEF.on, on = !raid && L.lv > 0 && (k === 'tower' ? !day : k === 'tavern' ? G.clock >= .02 && G.clock < HPUB_LATE : k === 'council' && HS.res ? true : day);   // (the council at its books after dark while it learns: 5.2)
  if (!on) { if (f.st === 'post') { f.st = 'idle'; f.in = 0; f.tool = null; f.t = 0; f.wait = 20 + (i * 23) % 90; } return false; }
  if (f.st !== 'post') { f.st = 'post'; f.in = 0; f.pub = null; f.shop = 0; f.chat = null; f.carry = null; f.n8 = 0; f.t = 0; }
  const [mx, by] = hLotAt(key), s = hearthSprite(k, L.lv, L.seed), door = mx - s.ax + s.door, ph = TOWN.t + f.seed * 7;
  if (k === 'tavern') {   // (as the innkeeper of old: the step swept and the door kept by day, a tankard for whoever comes after dark: 42-townlife.js)
    if (G.dn <= .3 || hVilEve()) { hGo(f, door + 5, by + 2); if (hStep(f, .5)) { f.act = 'serve'; f.face = -1; } }
    else if (ph % 1220 < 520) { hGo(f, door + sin(ph * .012) * 16, by + 4); hStep(f, .3); f.act = 'sweep'; }
    else { hGo(f, door - 6, by + 2); if (hStep(f, .45)) { f.act = 'host'; f.face = 1; } }
  } else if (k === 'apothecary') {   // (from bed to bed: weeding, and now and then the water)
    const j = (ph / 420) | 0, p = hLotStand(key, f.seed + j * 3); hGo(f, p[0], p[1]);
    if (hStep(f, .4)) { f.act = j % 3 === 2 ? 'fill' : 'tend'; f.face = j & 1 ? 1 : -1; }
  } else if (k === 'council') {   // (inside at the books, and out at the door with one)
    hGo(f, door + ((f.seed % 3) - 1) * 5, by + 3);
    if (hStep(f, .45)) { if (ph % 2000 < 1100) f.in = 1; else { f.in = 0; f.act = 'read'; f.face = f.seed & 1 ? 1 : -1; } }
  } else if (k === 'tower') {   // (a turn about the tower's foot with the spear on the shoulder, then stood looking out, the spear grounded)
    const sd = door < hMid() ? -1 : 1;
    if (ph % 1000 < 420) { f.tool = 'flint_spear'; hGo(f, door + ((ph / 210) & 1 ? 14 : -14), by + 4); hStep(f, .35); }
    else { f.tool = null; hGo(f, door + sd * 9, by + 4); if (hStep(f, .4)) { f.act = 'keepwatch'; f.face = sd; } }
  } else if (k === 'kennel') {   // (from pen to pen with the bucket, and a hand to each beast)
    const j = (ph / 380) | 0, p = hLotStand(key, f.seed + j * 5); hGo(f, p[0], p[1]);
    if (hStep(f, .42)) { f.act = j % 3 === 1 ? 'tend' : 'feed'; f.face = j & 1 ? 1 : -1; }
  }
  return true;
}
// what someone at their post is doing, in a few words (null: not at it)
function hPostNow(f) {
  const L = f.post && HS.lots[f.post]; if (!L || f.st !== 'post') return null;
  if (L.k === 'tavern') return f.act === 'serve' ? 'pouring at the tavern door' : f.act === 'sweep' ? 'sweeping the tavern step' : 'keeping the tavern door';
  if (L.k === 'apothecary') return f.act === 'fill' ? 'watering the herb beds' : 'tending the herb beds';
  if (L.k === 'council') return f.in ? "at the council's books" : 'reading at the council hall door';
  if (L.k === 'tower') return f.act === 'keepwatch' ? 'keeping watch at the tower' : 'walking round the tower';
  if (L.k === 'kennel') return f.act === 'tend' ? 'seeing to the beasts in the pens' : 'feeding the beasts';
  return null;
}

// ---------------- how they look at it, and what they say ----------------
function hPropBook(c, P) {
  const a = hVilHand(P, true), b = hVilHand(P, false), x = round((a[0] + b[0]) / 2) - 2, y = round(min(a[1], b[1])) - 3;
  c.fillStyle = INK; c.fillRect(x - 1, y - 1, 7, 5); c.fillStyle = '#6b2b1d'; c.fillRect(x, y, 5, 3); c.fillStyle = '#f4efe6'; c.fillRect(x, y, 2, 2); c.fillRect(x + 3, y, 2, 2); c.fillStyle = '#8e7d62'; c.fillRect(x + 2, y, 1, 3);
}
Object.assign(HACT, {
  // the watchman stood at a tower's foot, the spear grounded beside them, looking out
  keepwatch: { pose(P, t) { P.wAng = -1.62; P.armA = .62; P.armExt = .72; P.head = -.1 + sin(t * .01) * .08; return IT.flint_spear; } },
  // a scribe at the council's door, a book open in both hands
  read: { pose(P, t) { P.armA = .55; P.armB = .7; P.armExt = .62; P.armBext = .62; P.head = .28 + sin(t * .02) * .03; return null; }, prop: hPropBook },
  // the beastkeeper at the pens: the bucket tipped into a trough
  feed: { pose(P, t) { const s = sin(t * .05); P.lean = .22; P.crouch = 1; P.armA = .75 + s * .15; P.armExt = 1; P.armB = 1.1; P.armBext = .8; return null; }, prop: hPropBucket }
});
Object.assign(HTALK, {
  innkeeper: ['Ale is poured and the fire is lit. Sit, if you have the time.', 'Everyone who comes up the road stops here first. I hear it all.', 'Wipe your boots. No, the other boot.'],
  herbalist: ['Yarrow for cuts, feverfew for the head. And that one you do not touch.', 'The beds want water every morning and weeding every evening.', 'Some roots scream when you pull them. I pull them anyway.'],
  scribe: ['Every load that comes in, I write down. Every load that goes out, twice.', 'The council argues; I write. It goes quicker when I write.', 'Ink from oak galls, a quill from the goose that bit me. A fair trade.'],
  watchman: ['Nothing past the lamps tonight. I will tell you when there is.', 'I count the trees at the edge of the light. Same as last night. Good.', 'The tower sees further than I do. I only have to stay awake on it.'],
  beastkeeper: ['They bite less if you feed them first. Mostly.', 'Every beast in the pens has a name. Some of them answer to it.', 'Fresh meat in the morning, fresh straw at night. Like anyone.']
});
