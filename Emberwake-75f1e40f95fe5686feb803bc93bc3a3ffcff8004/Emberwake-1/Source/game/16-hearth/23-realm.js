// ============================================================
//  THE HEARTH: the realm.
//  Beyond your country lies the rest of the realm: twenty-two hearths, each with its warden, most of them sworn to one
//  of four great houses. NONE OF IT IS PEOPLE. Every warden of the realm is played by the game, for your town alone,
//  and the realm says so wherever it is shown (and the guide says it too). It goes on while you play, and catches up a
//  little on the time you were away: a day of the realm for every four hours, at most a week of it.
//    the roll      every hearth with yours: renown, might, fire, silver, raids won; and a season every seven days,
//                  whose best three (by renown gained in it) are named, and paid when one of them is you
//    the houses    four, each with a creed that helps its sworn; swear to one, give to its chest, rise in it. Houses go
//                  to war with each other, and a war is won by raids
//    the talk      what the realm's wardens say: trade calls, boasts, word of wars, what they make of you. You can call
//                  out too (a handful of things a warden says), and somebody answers
//    the market    the realm's prices (they move with what is short and what is plenty), wardens' offers to sell and to
//                  buy, offers of your own that are taken (or not) by how fair they are, and an auction block
//    the hearths   an envoy to see them (and after that, their wares at their own prices), or squads sent to raid them:
//                  the road takes hours, and nobody watches the fight (it is weighed like the war table's)
//  Paid for in silver (HS.realm.ag). Kept with the town as HS.realm, made from the town's seed the first time.
//  It opens when the town's fire is a campfire.
// ============================================================
const HHOUSE = [
  { n: 'THE ASHEN CROWN', s: 'the Crown', col: '#e0574f', dk: '#4a1c1c', motto: 'what is taken is kept', creed: 'war', cd: 'raids in the realm carry off a quarter more, and its soldiers hold a little longer', want: 'iron' },
  { n: 'THE SALTMARCH COMPACT', s: 'the Compact', col: '#4fc0c8', dk: '#183c42', motto: 'every road a market', creed: 'trade', cd: 'its sworn buy a tenth cheaper and sell a tenth dearer', want: 'planks' },
  { n: 'THE EMBER OATH', s: 'the Oath', col: '#ffb04a', dk: '#4a2c0c', motto: 'the fire before all', creed: 'fire', cd: 'every deed is told further: a fifth more renown', want: 'food' },
  { n: 'THE IRON MOOT', s: 'the Moot', col: '#a8b4d8', dk: '#262c40', motto: 'drilled, armed, ready', creed: 'drill', cd: 'squads drill a third faster, and recruits train in half the time', want: 'steel' }];
const HHRANK = [['SWORN', 0], ['BANNER-BEARER', 60], ['KNIGHT OF THE HOUSE', 200], ['HOUSE CAPTAIN', 500]];
const HHRANK_GIFT = ['', '40 silver and a relic', 'a sellsword at veteran rank', '200 silver and three relics'];
const HRP = { wood: 1, stone: 1, food: 1, ore: 2, iron: 5, planks: 3, blocks: 3, ember: 9, steel: 14, crystal: 40, relics: 90 };   // a thing's worth in silver, neither short nor plenty
const HRP_K = Object.keys(HRP), HRLV = [0, 0, 30, 90, 180, 320, 520, 800, 1150, 1e9];
const HRW_F = ['Aldric', 'Berthe', 'Cassia', 'Dunstan', 'Elsbeth', 'Falko', 'Gunnar', 'Hilde', 'Ivo', 'Jorund', 'Kestra', 'Leofric', 'Mathild', 'Nyle', 'Osric', 'Perrin', 'Quenby', 'Rolf', 'Sigrun', 'Tamsin', 'Ulf', 'Vesna', 'Wystan', 'Yrsa', 'Anselm', 'Brenna', 'Cuthbert', 'Dagmar', 'Eamon', 'Frida', 'Godric', 'Helka'];
const HRW_L = ['Crowe', 'Vale', 'Ashby', 'Holt', 'Marsh', 'Fenwick', 'Stroud', 'Blackwood', 'Harrow', 'Kettle', 'Lark', 'Rook', 'Pike', 'Moss', 'Wolfe', 'Greaves', 'Brack', 'Coppice', 'Dunn', 'Ferrow', 'Gale', 'Hollis'];
const HRW_A = ['Ash', 'Black', 'Cold', 'Elder', 'Fern', 'Glass', 'Hollow', 'Long', 'Mill', 'North', 'Oak', 'Red', 'Salt', 'Thorn', 'Wolf', 'High', 'Raven', 'Bright', 'Dun', 'Fox'];
const HRW_B = ['mere', 'wick', 'stead', 'fell', 'barrow', 'gate', 'haven', 'combe', 'ridge', 'watch', 'ton', 'marsh', 'ley', 'brook', 'hithe', 'cliff'];
const HRW_SP = ['wood', 'wood', 'stone', 'food', 'food', 'ore', 'iron', 'iron', 'planks', 'blocks', 'steel', 'ember', 'crystal'];
const HTOWN_N = 'Hearthhold';
// what kind of warden: how ready they are to ride, and what they say when nothing much is happening
const HRTMP = {
  bold: { raid: .5, idle: ['Who wants a fight? My blades are bored.', 'Rode out at dawn, rode back by noon. A good day.', 'Any band on the north road: come and find me.', 'I will take on any two hearths in the realm. Any two.'] },
  wary: { raid: .2, idle: ['Wolves on the east road again. Go in company.', 'Doubled the watch tonight. Something in the woods.', 'The gate held. That is all I ask of a day.', 'Anyone seen riders without banners? Twice this week.'] },
  sly: { raid: .35, idle: ['Interesting, who buys iron this week, and who sells it.', 'I hear a great deal. I say very little.', 'Some gates are thinner than they look.', 'A word to the wise: count your carts.'] },
  cruel: { raid: .55, idle: ['The weak feed the strong. They always have.', 'Burned out a camp of outlaws. Slept well after.', 'I remember every slight. Every one.', 'Mercy is a thing you can afford until you cannot.'] },
  kind: { raid: .1, idle: ['A good harvest here. Anyone short of food, say so.', 'Lit the lamps early tonight. Safe roads, all.', 'Our healer wants herbs, if anyone passes the fens.', 'New faces at the fire again. The realm is growing.'] },
  proud: { raid: .3, idle: ['Raised another tower. The finest stonework in the realm.', 'My hall will stand when yours are ash.', 'Those who doubt us can count our banners.', 'A hearth is judged by its walls. Mine are judged well.'] }
};
// the auction block: what comes up on it, and roughly what it goes for
const HAUC = [
  { k: 'relics', n: 'A CHEST OF RELICS', d: 'three relics, out of a barrow in the north', v: 230, g: ['relics', 3] },
  { k: 'crystal', n: 'CUT CRYSTAL', d: 'six crystals, cut and sound', v: 210, g: ['crystal', 6] },
  { k: 'steel', n: 'A CARTLOAD OF STEEL', d: 'thirty bars, tempered', v: 330, g: ['steel', 30] },
  { k: 'ember', n: 'A JAR OF EMBERS', d: 'twenty embers that will not go out', v: 170, g: ['ember', 20] },
  { k: 'sword', n: 'A SELLSWORD', d: 'a veteran of three houses\' wars, who will fight in yours', v: 260, need: 'barracks' },
  { k: 'banner', n: 'AN OLD WAR BANNER', d: 'carried at the Ford of Ash: every soldier of yours holds a little longer under it', v: 300, once: 1 }];
const HAUC_K = Object.fromEntries(HAUC.map(q => [q.k, q]));

// ---------------- made, kept, read back ----------------
function hRealmMake() {
  const R0 = mulberry32((SEED ^ 0x5245414c) | 0), pick = a => a[(R0() * a.length) | 0], used = new Set([...HRH, ...HRN]), T = Object.keys(HRTMP);
  const F = hShuffle(HRW_F.filter(n => !HNAMES.includes(n) && !used.has(n)), R0), L = hShuffle(HRW_L.filter(n => !HNAMES.includes(n)), R0), w = [];
  for (let i = 0; i < 22; i++) w.push(hRealmWarden(R0, pick, used, F[i % F.length] + ' ' + L[i % L.length], i < 20 ? i % 4 : -1, T));
  const m = {}; for (const g of HRP_K) m[g] = r2(.85 + R0() * .3);
  return { v: 1, on: 0, t: 0, at: 0, w, war: [], me: { h: -1, st: 0, got: 0, r0: 0, won: 0, left: 0, banner: 0, cd: 0 }, ag: 60, sn: 1, se: 7, mk: { m, tr: {}, l: [], my: [], a: [], id: 0 }, talk: [], rq: [], env: [], cart: [], hire: [], away: null, seen: null, un: 0 };
}
function hRealmWarden(R0, pick, used, n, h, T) {
  // (no doubled letter where the two halves meet: Millmere, not Millley)
  let hn = ''; for (let k = 0; k < 40 && (!hn || used.has(hn)); k++) { const a = pick(HRW_A), b = pick(HRW_B); hn = a.slice(-1).toLowerCase() === b[0] ? '' : a + b; } if (!hn) hn = 'Farmere'; used.add(hn);
  const lv = clamp(1 + floor(R0() * R0() * 7), 1, 7), rn = round(HRLV[lv] + R0() * (HRLV[lv + 1] - HRLV[lv]) * .8);
  return { n, hn, h, tr: pick(T), lv, rn, r0: rn, mt: r1(lv * 1.6 * (.8 + R0() * .4)), ag: round(40 + lv * 30 * (.6 + R0() * .8)), sp: pick(HRW_SP), op: round((R0() - .5) * 30), rw: 0, vis: 0, d: r2(.12 + R0() * .33), dir: R0() < .5 ? -1 : 1, fall: 0, wq: 0 };
}
function hRealmLoad(S, d) {
  S.realm = null; if (!d || typeof d !== 'object' || !Array.isArray(d.w) || d.w.length < 4) return;
  const R = hRealmMake(), n0 = (v, a, b, def) => clamp(num(v, def), a, b);
  R.w = d.w.slice(0, 30).filter(q => q && typeof q.n === 'string' && typeof q.hn === 'string').map(q => ({ n: q.n.slice(0, 24), hn: q.hn.slice(0, 20), h: clamp(isFinite(q.h) ? q.h | 0 : -1, -1, 3), tr: HRTMP[q.tr] ? q.tr : 'wary', lv: n0(q.lv, 1, 8, 1) | 0, rn: max(0, q.rn | 0), r0: max(0, q.r0 | 0), mt: n0(q.mt, 1, 20, 2), ag: max(0, q.ag | 0), sp: HRP[q.sp] ? q.sp : 'wood', op: n0(q.op, -100, 100, 0) | 0, rw: max(0, q.rw | 0), vis: q.vis ? 1 : 0, d: n0(q.d, .05, 1, .3), dir: q.dir < 0 ? -1 : 1, fall: 0, wq: max(0, q.wq | 0), hit: isFinite(q.hit) ? +q.hit : undefined }));   // (hit: 6.14, when its gate last broke; older saves have none)
  if (R.w.length < 4) return;
  const I = i => isFinite(i) && i >= 0 && i < R.w.length;
  R.on = d.on ? 1 : 0; R.t = max(0, num(d.t, 0)); R.at = max(0, num(d.at, 0)); R.ag = max(0, d.ag | 0); R.sn = max(1, d.sn | 0); R.se = max(R.t, num(d.se, R.t + 7));
  if (Array.isArray(d.war)) R.war = d.war.slice(0, 2).filter(q => q && q.a >= 0 && q.a < 4 && q.b >= 0 && q.b < 4 && q.a !== q.b).map(q => ({ a: q.a | 0, b: q.b | 0, end: num(q.end, R.t + 3), sa: max(0, q.sa | 0), sb: max(0, q.sb | 0) }));
  if (d.me && typeof d.me === 'object') { const m = d.me; R.me = { h: clamp(isFinite(m.h) ? m.h | 0 : -1, -1, 3), st: max(0, m.st | 0), got: m.got & 15, r0: max(0, m.r0 | 0), won: max(0, m.won | 0), left: max(0, num(m.left, 0)), banner: m.banner ? 1 : 0, cd: 0 }; }
  const M = d.mk && typeof d.mk === 'object' ? d.mk : {}, K = R.mk; K.id = max(0, M.id | 0);
  if (M.m) for (const g of HRP_K) K.m[g] = clamp(num(M.m[g], 1), .55, 2.2);
  const G = q => q && HRP[q.g] && q.n > 0;
  if (Array.isArray(M.l)) K.l = M.l.slice(0, 20).filter(q => G(q) && I(q.w)).map(q => Object.assign({ id: q.id | 0, w: q.w | 0, k: q.k === 'b' ? 'b' : 's', g: q.g, n: q.n | 0, p: max(1, q.p | 0), e: num(q.e, R.t + 1) }, q.st ? { st: 1 } : {}));
  if (isFinite(M.sd) && Array.isArray(M.sg)) { K.sd = M.sd | 0; K.sg = M.sg.filter(g => HRP[g]); }   // (the day's staples: 90-flow.js hMarketStaples)
  if (Array.isArray(M.my)) K.my = M.my.slice(0, 3).filter(G).map(q => ({ id: q.id | 0, k: q.k === 'b' ? 'b' : 's', g: q.g, n: q.n | 0, p: max(1, q.p | 0), e: num(q.e, R.t + 3) }));
  if (Array.isArray(M.a)) K.a = M.a.slice(0, 3).filter(q => q && HAUC_K[q.k]).map(q => ({ id: q.id | 0, k: q.k, cur: max(1, q.cur | 0), by: isFinite(q.by) && (q.by === -1 || q.by === -9 || I(q.by)) ? q.by | 0 : -9, end: num(q.end, R.t + .5), mine: max(0, q.mine | 0), bid: Array.isArray(q.bid) ? q.bid.filter(b => Array.isArray(b) && I(b[0])).map(b => [b[0] | 0, max(1, b[1] | 0)]) : [] }));
  if (Array.isArray(d.talk)) R.talk = d.talk.slice(-60).filter(q => Array.isArray(q) && typeof q[3] === 'string').map(q => [num(q[0], 0), isFinite(q[1]) ? q[1] | 0 : -2, ['realm', 'trade', 'house'].includes(q[2]) ? q[2] : 'realm', q[3].slice(0, 160), typeof q[4] === 'string' ? q[4].slice(0, 24) : '']);
  if (Array.isArray(d.env)) R.env = d.env.slice(0, 2).filter(q => q && I(q.w)).map(q => ({ w: q.w | 0, t: num(q.t, R.t) }));
  if (Array.isArray(d.cart)) R.cart = d.cart.slice(0, 12).filter(q => Array.isArray(q) && HRP[q[0]]).map(q => [q[0], max(0, q[1] | 0), num(q[2], R.t), String(q[3] || '').slice(0, 20)]);
  if (Array.isArray(d.hire)) R.hire = d.hire.slice(0, 3).filter(q => q && I(q.w)).map(q => ({ w: q.w | 0, at: num(q.at, R.t), h: isFinite(q.h) ? q.h | 0 : -1 }));
  S.realm = R;
}
function hRealmSave() {
  const R = HS && HS.realm; if (!R) return null; const K = R.mk;
  return { v: 1, on: R.on, t: r2(R.t), at: Date.now(), ag: R.ag | 0, sn: R.sn, se: r2(R.se), w: R.w.map(W => ({ n: W.n, hn: W.hn, h: W.h, tr: W.tr, lv: W.lv, rn: W.rn | 0, r0: W.r0 | 0, mt: r1(W.mt), ag: W.ag | 0, sp: W.sp, op: W.op | 0, rw: W.rw, vis: W.vis, d: W.d, dir: W.dir, wq: W.wq | 0, hit: W.hit })),
    war: R.war, me: R.me, mk: { id: K.id, m: K.m, l: K.l, my: K.my, a: K.a, sd: K.sd, sg: K.sg }, talk: R.talk.slice(-60), env: R.env, cart: R.cart, hire: R.hire };
}
// the world has opened: the realm is made if it is not, and it catches up on the time the page was shut
function hRealmBegin() {
  const S = HS; if (!S.realm) S.realm = hRealmMake(); const R = S.realm;
  HRUI.sel = -1; HRUI.sq = 0; R.seen = null; R.rq = [];
  if (R.on && R.at > 0) { const h = (Date.now() - R.at) / 3.6e6; if (h > .25) hRealmAway(h); }
  R.at = Date.now(); if (!R.mk.l.length) for (let i = 0; i < 9; i++) hRealmList(); hMarketStaples(); while (R.mk.a.length < 2 && hRealmAucNew());   // (the staples from the first day: 90-flow.js)
}
// while the page was shut: offers of yours that were taken, and (for every four hours) a day of the realm
function hRealmAway(h) {
  const R = HS.realm, n = min(7, floor(h / 4)), lines = [], ag = R.ag;
  for (let i = 0; i < min(48, round(h * 6)); i++) hRealmFill(lines);
  for (let i = 0; i < n; i++) { R.t = floor(R.t) + 1; hRealmDay(lines); }
  if (R.ag > ag) lines.unshift('your silver: ' + ag + ' then, ' + R.ag + ' now');
  R.away = { h: r1(h), n, lines: lines.slice(0, 10) };
  if (n || lines.length) hToast('THE REALM MOVED ON', n ? n + (n === 1 ? ' day' : ' days') + ' of it while you were away' : 'while you were away', '#8ff5e6', HUI_IC.map);
}

// ---------------- small things ----------------
const hRealmOn = () => !!(HS && HS.realm && HS.realm.on);
const hFireA = lv => { const s = HFIRE[lv].n.toLowerCase(); return s.startsWith('the ') ? s : 'a ' + s; };
const hCreed = k => { const R = HS && HS.realm; return !!R && R.me.h >= 0 && HHOUSE[R.me.h].creed === k; };
const hRealmNerve = () => { const R = HS && HS.realm; return R ? (R.me.banner ? 5 : 0) + (hCreed('war') ? 4 : 0) : 0; };
const hRealmPrice = g => max(1, round(HRP[g] * HS.realm.mk.m[g]));
const hRealmLive = () => HS.realm.w.map((W, i) => i).filter(i => !HS.realm.w[i].fall);
const hHouseRank = () => { const s = HS.realm.me.st; let r = 0; for (let i = 1; i < HHRANK.length; i++) if (s >= HHRANK[i][1]) r = i; return r; };
const hOpWord = op => op >= 40 ? 'friendly' : op >= 10 ? 'cordial' : op > -10 ? 'wary of you' : op > -40 ? 'cold' : 'hostile';
const hOpCol = op => op >= 10 ? '#7ddc6f' : op > -10 ? '#b9bdd0' : op > -40 ? '#ffb04a' : '#ff6b6b';
const hRealmMight = () => r1(hMissionPow(HS.army.filter(a => !a.aw), HS.beasts.filter(b => !b.aw), 'men') * 10);
const hRealmWarOf = (a, b) => a < 0 || b < 0 ? null : HS.realm.war.find(q => q.a === a && q.b === b || q.a === b && q.b === a) || null;
const hRealmLot = g => { const v = HRP[g]; return v <= 1.2 ? 20 + 10 * ((Math.random() * 5) | 0) : v <= 5 ? 10 + 5 * ((Math.random() * 5) | 0) : v <= 14 ? 5 + 5 * ((Math.random() * 3) | 0) : 1 + ((Math.random() * (v < 60 ? 5 : 2)) | 0); };
// a buyer's price and a seller's: the Compact's sworn do a tenth better either way
const hRealmCost = (n, p) => ceil(n * p * (hCreed('trade') ? .9 : 1)), hRealmGet = (n, p) => floor(n * p * (hCreed('trade') ? 1.1 : 1));
function hRealmSay(who, ch, s) {
  const R = HS.realm; R.talk.push([r2(R.t), who, ch, s, who >= 0 && R.w[who] ? R.w[who].n : '']); if (R.talk.length > 60) R.talk.shift();
  // (unread: only what touches you. News of the realm, your house's talk, and anything said of your town)
  if (who !== -1 && !(UI.open === 'realm' && HRUI.tab === 0) && (who === -2 || ch === 'house' || s.includes(HTOWN_N))) R.un = min(99, (R.un | 0) + 1); HRUI.lastT = G.time;
}
const hRealmReply = (w, ch, s, dt) => HS.realm.rq.push({ at: HS.realm.t + (dt || .01 + Math.random() * .02), w, ch, s });
function hRealmStanding(n) {
  const R = HS.realm; if (R.me.h < 0) return; const r0 = hHouseRank(); R.me.st = max(0, R.me.st + n); const r = hHouseRank();
  for (let k = r0 + 1; k <= r; k++) if (!(R.me.got >> k & 1)) {
    R.me.got |= 1 << k; const H = HHOUSE[R.me.h];
    if (k === 1) { R.ag += 40; hAdd('relics', 1); } else if (k === 2) hRealmSellsword(); else { R.ag += 200; hAdd('relics', 3); }
    hTold('In ' + H.n.toLowerCase() + ' you are ' + HHRANK[k][0].toLowerCase() + ' now. The house gives ' + HHRANK_GIFT[k] + '.', H.col, H.n + ': ' + HHRANK[k][0], 'the house gives ' + HHRANK_GIFT[k], H.col, HUI_IC.star); sfx('quest', 0);
  }
  G.dirty = true;
}
// a sellsword: a veteran who rides in to join the smallest squad
function hRealmSellsword() {
  const S = HS, used = new Set([...S.folk.map(f => f.n), ...S.army.map(a => a.n)]), free = HNAMES.filter(n => !used.has(n)), cnt = [0, 0, 0]; for (const a of S.army) cnt[a.sq]++;
  const c = hCreed('war') ? 'axe' : hCreed('drill') ? 'pike' : fpick(['blade', 'pike', 'bow']), n = free.length ? fpick(free) : fpick(HNAMES), sq = cnt.indexOf(min(...cnt));
  S.army.push({ id: S.aid = (S.aid | 0) + 1, n, sk: 20 + ((Math.random() * 8) | 0), c, xp: HRANK_XP[2], hp: 1, sq, tr: 0, k: 3, w: 0, u: null, aw: 0 });
  hSay(n + ', a sellsword, rides in and joins Squad ' + HSQ[sq].n + ': a veteran ' + HCLS[c].n.toLowerCase() + '.', '#ffd35a'); hAssign(); G.dirty = true;
}

// ---------------- each tick ----------------
const HRUI = { tab: 0, ch: 'all', back: 0, g: 'planks', mk: 0, pk: 's', ai: 1, fi: 3, sel: -1, rv: -1, sq: 0, roll: 'rn', leave: 0, n: 1, lastT: 0, lastQ: 0 };   // (n: time to the next idle word)
function hRealmTick() {
  const S = HS, R = S.realm; if (!R) return;
  if (!R.on) { if (S.fire >= 2) { R.on = 1; R.t = max(R.t, 0); R.se = R.t + 7; R.me.r0 = S.renown | 0; for (const W of R.w) W.r0 = W.rn; hTold('Riders on the road speak of the realm beyond the hills: other hearths, four great houses, a market at the crossroads. (The realm is played by the game.)', '#8ff5e6', 'THE REALM', 'other hearths beyond the hills, all played by the game. ' + hKey('realm') + ': the realm', '#8ff5e6', HUI_IC.map, { keep: 1 }); hRealmSay(-2, 'realm', 'A new fire is seen in the west: ' + HTOWN_N + '. The realm takes note.'); } return; }
  const d0 = floor(R.t); R.t += 1 / 36000; if (floor(R.t) > d0) hRealmDay(null);
  const t = HU.t;
  if (t % 60 === 0) { while (R.rq.length && R.rq[0].at <= R.t) { const q = R.rq.shift(); hRealmSay(q.w, q.ch, q.s); } }
  if (t % 120 === 0) hRealmWatch();
  if (t % 300 === 0) hRealmAucTick();
  if (t % 600 === 0) { hRealmFill(null); hRealmRoads(); }
  if (--HRUI.n <= 0) { HRUI.n = 900 + ((Math.random() * 1500) | 0); hRealmChat(); }
}
// the roads: carts that come in, envoys that come back, and those the realm has paid to ride against you
function hRealmRoads() {
  const S = HS, R = S.realm;
  for (const q of R.cart.slice()) if (R.t >= q[2]) { R.cart.splice(R.cart.indexOf(q), 1); const k = hAdd(q[0], q[1]); hVilCart(q[0]); hSay('Carts in from ' + (q[3] || 'the realm') + ': ' + k + ' ' + q[0] + (k < q[1] ? ' (the store had no room for the rest)' : '') + '.', '#7ddc6f'); sfx('craft', 0); }
  for (const e of R.env.slice()) if (R.t >= e.t) { R.env.splice(R.env.indexOf(e), 1); hRealmEnvoyBack(e.w); }
  for (const h of R.hire.slice()) {
    if (R.t < h.at) continue; if (R.t > h.at + 2) { R.hire.splice(R.hire.indexOf(h), 1); continue; } if (S.raid || S.fire < 2) continue;
    const ok = S.rivals.map((r, i) => i).filter(i => !S.rivals[i].out && !S.rivals[i].truce && S.rivals[i].cd <= 0); if (!ok.length) continue;
    const ri = fpick(ok), Rd = hRaidStart(undefined, ri); R.hire.splice(R.hire.indexOf(h), 1); if (!Rd) continue;
    const W = R.w[h.w], rv = S.rivals[ri], by = h.h >= 0 ? HHOUSE[h.h].n.toLowerCase() : W.n + ' of ' + W.hn;
    hSay(rv.n + ' of ' + rv.hold + ' rides against you, and it is ' + by + ' paying for it.', '#ff9a8a'); hNews(rv.n + ' rode against you in the pay of ' + by + '.', '#ff9a8a'); hRealmReply(h.w, 'realm', fpick(['Let ' + HTOWN_N + ' see how it likes it.', 'Silver well spent.', 'Somebody had to answer ' + HTOWN_N + '.']), .005);
  }
}
// what the realm notices about you: your fire, raids broken at your gate, a hall taken, a name growing
function hRealmWatch() {
  const S = HS, R = S.realm, out = S.rivals.filter(r => r.out).length, s = R.seen || (R.seen = { fire: S.fire, won: S.won, rn: S.renown, out });
  const react = T => { const L = hRealmLive(), w = fpick(L); hRealmReply(w, 'realm', fpick(T), .005 + Math.random() * .02); };
  if (S.fire > s.fire) react(['Seen the new light at ' + HTOWN_N + '? ' + cap1(hFireA(S.fire)) + ' now, they say.', HTOWN_N + ' has raised its fire. Somebody is busy out west.', cap1(hFireA(S.fire)) + ' at ' + HTOWN_N + '. That place is coming up.']);
  if (S.won > s.won) react(['Heard ' + HTOWN_N + ' broke a raid at its gate.', 'Another band dead on ' + HTOWN_N + '\'s road. A hard place to rob.', 'Whoever rode at ' + HTOWN_N + ' came home short.']);
  if (out > s.out) react([HTOWN_N + ' has taken a warden\'s hall. The west has a new master.', 'One fewer warden in the west. ' + HTOWN_N + ' put out their fire.']);
  if (S.renown >= s.rn + 40) { react(['Everyone is talking about ' + HTOWN_N + ' this week.', HTOWN_N + '\'s name keeps coming up at my fire.', 'Who is this warden of ' + HTOWN_N + '?']); s.rn = S.renown; }
  s.fire = S.fire; s.won = S.won; s.out = out;
}
// what somebody says when nothing in particular has happened: a trade call, the auction, the house, the wars, the weather
function hRealmChat() {
  const R = HS.realm, L = hRealmLive(), r = Math.random(), W = i => R.w[i];
  if (r < .4 && R.mk.l.length) {
    const C = R.mk.l.filter(q => q.id !== HRUI.lastQ), q = fpick(C.length ? C : R.mk.l), w = W(q.w), g = q.g; HRUI.lastQ = q.id;   // (not the same offer twice running)
    hRealmSay(q.w, 'trade', q.k === 's' ? fpick(['Selling ' + q.n + ' ' + g + ' at ' + w.hn + ', ' + q.p + ' silver each.', q.n + ' ' + g + ' for sale. ' + q.p + ' a piece, and no haggling.', 'Who needs ' + g + '? ' + q.n + ' of it here, ' + q.p + ' each.'])
      : fpick(['Buying ' + g + ': ' + q.n + ' of it, ' + q.p + ' silver each.', 'Wanted at ' + w.hn + ': ' + g + ', ' + q.n + ' of it. Paying ' + q.p + ' a piece.', 'Short of ' + g + '. ' + q.p + ' each for ' + q.n + '.'])); return;
  }
  if (r < .52 && R.mk.a.length) { const a = fpick(R.mk.a), Q = HAUC_K[a.k]; if (a.by >= 0) hRealmSay(a.by, 'trade', fpick(['My bid stands on ' + Q.n.toLowerCase() + ': ' + a.cur + '.', a.cur + ' for ' + Q.n.toLowerCase() + '. Anyone braver?'])); else hRealmSay(fpick(L), 'trade', Q.n.toLowerCase().replace(/^a /, 'The ') + ' on the block. Anyone bidding?'); return; }
  if (r < .66 && R.me.h >= 0) { const M = L.filter(i => W(i).h === R.me.h); if (M.length) { const i = fpick(M), war = R.war.find(q => q.a === R.me.h || q.b === R.me.h), foe = war ? HHOUSE[war.a === R.me.h ? war.b : war.a] : null;
    hRealmSay(i, 'house', foe ? fpick(['Every raid on ' + foe.s + ' counts. Ride while it lasts.', foe.s + ' will break before we do.', 'Keep your gates shut: ' + foe.s + ' is hiring riders.']) : fpick(['The house stands well this season.', 'Remember the chest: what we give, we all get back.', HHOUSE[R.me.h].motto[0].toUpperCase() + HHOUSE[R.me.h].motto.slice(1) + '.'])); return; } }
  if (r < .76 && R.war.length) { const q = fpick(R.war), i = fpick(L.filter(i => W(i).h === q.a || W(i).h === q.b).concat(L)), me = W(i).h, foe = HHOUSE[me === q.a ? q.b : q.a]; hRealmSay(i, 'realm', me === q.a || me === q.b ? fpick(['Burn ' + foe.s + ' out of the realm.', 'Three of ' + foe.s + '\'s carts on fire this morning. Good work.', 'This war ends when ' + foe.s + ' says it does. Not before.']) : fpick(['The war between ' + HHOUSE[q.a].s + ' and ' + HHOUSE[q.b].s + ' is good for the price of iron.', 'Keeping out of the houses\' war. Wise, I think.'])); return; }
  const i = fpick(L); hRealmSay(i, 'realm', fpick(HRTMP[W(i).tr].idle));
}

// ---------------- a day of the realm ----------------
function hRealmDay(lines) {
  const S = HS, R = S.realm, L = () => hRealmLive(), note = s => { if (lines) lines.push(s); };
  // the wardens grow
  for (const W of R.w) {
    W.rn += round(3 + W.lv * 2.5 + Math.random() * 5); W.ag += round(W.lv * 6 + Math.random() * 10); W.mt = r1(min(20, W.mt + .04 + W.lv * .02)); W.wq = 0;
    while (W.lv < 8 && W.rn >= HRLV[W.lv + 1]) { W.lv++; W.mt = r1(min(20, W.mt + 1)); hRealmSay(-2, 'realm', W.n + ' of ' + W.hn + ' has raised their fire: ' + hFireA(W.lv) + ' now.'); note(W.hn + ' raised its fire'); }
    if (R.me.h >= 0 && hRealmWarOf(R.me.h, W.h)) W.op = max(-100, W.op - 6); else if (W.op < 0) W.op = min(0, W.op + 2);
  }
  // raids between hearths: one to three a day, the houses at war first
  for (let k = 1 + ((Math.random() * 3) | 0); k > 0; k--) {
    const war = R.war.length && Math.random() < .6 ? fpick(R.war) : null, A = L().filter(i => !war || R.w[i].h === war.a || R.w[i].h === war.b); if (A.length < 2) continue;
    let ai = A[0], best = -1; for (const i of A) { const s = Math.random() * (HRTMP[R.w[i].tr].raid + .2); if (s > best) { best = s; ai = i; } }
    const a = R.w[ai], foes = A.filter(i => i !== ai && (war ? R.w[i].h !== a.h : R.w[i].h !== a.h || a.h < 0)); if (!foes.length) continue;
    const bi = fpick(foes), b = R.w[bi], win = Math.random() < a.mt / (a.mt + b.mt), wn = win ? a : b, ls = win ? b : a, wi = win ? ai : bi, li = win ? bi : ai, loot = min(ls.ag, round(15 + ls.ag * .2));
    wn.ag += loot; ls.ag -= loot; wn.rn += 10; wn.rw++; ls.mt = max(1, r1(ls.mt - .3)); ls.hit = R.t; if (war) { if (wn.h === war.a) war.sa++; else war.sb++; }   // (hit: its gate broke today. 6.14: THE REALM's talk leads with it, 24-realm-ui.js hRealmLead)
    hRealmSay(wi, 'realm', win ? fpick([b.hn + '\'s gate is splinters. Who is next?', 'Rode on ' + b.hn + ' last night. Came home heavy.', b.n + ' will need a new gate.']) : fpick([a.n + ' tried my gate. It held.', a.n + ' came at ' + wn.hn + ' and went home lighter.', 'Ask ' + a.n + ' how my walls are.']));
    if (Math.random() < .5) hRealmReply(li, 'realm', fpick(['This is not over.', 'We will remember it.', 'Next time it is my turn.', 'Lucky. Once.']));
    note(wn.hn + ' had the better of ' + ls.hn);
  }
  // wars end, and begin
  for (const q of R.war.slice()) if (R.t >= q.end) {
    R.war.splice(R.war.indexOf(q), 1); const wh = q.sa >= q.sb ? q.a : q.b, lh = wh === q.a ? q.b : q.a, hi = max(q.sa, q.sb), lo = min(q.sa, q.sb);
    hRealmSay(-2, 'realm', 'The war is over: ' + HHOUSE[wh].n + ' had the better of ' + HHOUSE[lh].n + ', ' + hi + ' raids to ' + lo + '.'); note(HHOUSE[wh].s + ' won its war with ' + HHOUSE[lh].s);
    if (R.me.h === wh) { R.ag += 40; hRealmStanding(20); hToast('YOUR HOUSE WON ITS WAR', HHOUSE[lh].n.toLowerCase() + ' is beaten. the house pays 40 silver', HHOUSE[wh].col, HUI_IC.crown); }
    else if (R.me.h === lh) hToast('YOUR HOUSE LOST ITS WAR', HHOUSE[wh].n.toLowerCase() + ' had the better of it', '#ff9a8a', HUI_IC.skull);
  }
  if (R.war.length < 2 && Math.random() < .16) {
    const a = (Math.random() * 4) | 0, b = (a + 1 + ((Math.random() * 3) | 0)) % 4;
    if (!hRealmWarOf(a, b) && !R.war.some(q => q.a === a || q.b === a) ) {
      R.war.push({ a, b, end: r2(R.t + 3 + Math.random() * 3), sa: 0, sb: 0 }); hRealmSay(-2, 'realm', 'WAR: ' + HHOUSE[a].n + ' against ' + HHOUSE[b].n + '.'); note(HHOUSE[a].s + ' went to war with ' + HHOUSE[b].s);
      if (R.me.h === a || R.me.h === b) { const foe = HHOUSE[R.me.h === a ? b : a]; hToast('YOUR HOUSE IS AT WAR', 'with ' + foe.n.toLowerCase() + ': raids on its hearths count for yours', foe.col, HUI_IC.sword); }
    }
  }
  // a house at war with yours pays riders against you
  if (R.me.h >= 0 && Math.random() < .22) { const q = R.war.find(q => q.a === R.me.h || q.b === R.me.h); if (q) { const fh = q.a === R.me.h ? q.b : q.a, M = L().filter(i => R.w[i].h === fh); if (M.length && R.hire.length < 2) R.hire.push({ w: fpick(M), at: r2(R.t + .2 + Math.random() * .6), h: fh }); } }
  // a hearth goes cold now and then, and somebody else lights one
  if (Math.random() < .05) {
    const weak = L().filter(i => R.w[i].lv <= 2 && R.w[i].mt < 3.2); if (weak.length) {
      const i = fpick(weak), W = R.w[i], used = new Set([...R.w.map(q => q.hn), ...HRH]), names = new Set(R.w.map(q => q.n)), F = HRW_F.filter(n => !HNAMES.includes(n)), Lr = HRW_L.filter(n => !HNAMES.includes(n));
      let n = ''; for (let k = 0; k < 30 && (!n || names.has(n)); k++) n = fpick(F) + ' ' + fpick(Lr);
      hRealmSay(-2, 'realm', W.hn + '\'s fire has gone cold. ' + W.n + ' is gone from the realm.'); note(W.hn + '\'s fire went cold');
      const N = hRealmWarden(Math.random, fpick, used, n, W.h, Object.keys(HRTMP)); N.lv = 1; N.rn = N.r0 = 0; N.mt = 1.5; N.ag = 50; R.w[i] = N;
      R.mk.l = R.mk.l.filter(q => q.w !== i || q.st); for (const a of R.mk.a) a.bid = a.bid.filter(b => b[0] !== i); hRealmReply(-2, 'realm', 'A new fire is lit at ' + N.hn + ': ' + N.n + ' keeps it.', .01);
    }
  }
  hRealmMarketDay(lines);
  if (R.t >= R.se) hRealmSeason(lines);
  G.dirty = true;
}
// the season: seven days, and the three who gained the most renown in them
function hRealmSeason(lines) {
  const S = HS, R = S.realm, rows = R.w.map((W, i) => ({ i, g: W.rn - W.r0, n: W.n + ' of ' + W.hn })).concat([{ i: -1, g: (S.renown | 0) - R.me.r0, n: 'you, at ' + HTOWN_N }]).sort((a, b) => b.g - a.g), me = rows.findIndex(q => q.i === -1);
  hRealmSay(-2, 'realm', 'SEASON ' + R.sn + ' IS OVER. First: ' + rows[0].n + ' (+' + rows[0].g + '). Second: ' + rows[1].n + '. Third: ' + rows[2].n + '.');
  if (lines) lines.push('season ' + R.sn + ' ended: you were ' + (me + 1) + hNth(me + 1));
  if (me < 3) { const P = [[3, 150], [2, 90], [1, 50]][me]; hAdd('relics', P[0]); R.ag += P[1]; hTold('The realm names ' + HTOWN_N + ' ' + ['first', 'second', 'third'][me] + ' of the season: ' + P[0] + (P[0] > 1 ? ' relics' : ' relic') + ' and ' + P[1] + ' silver.', '#ffd35a', 'SEASON ' + R.sn + ': ' + ['FIRST', 'SECOND', 'THIRD'][me] + ' IN THE REALM', P[0] + (P[0] > 1 ? ' relics' : ' relic') + ' and ' + P[1] + ' silver', '#ffd35a', HUI_IC.crown); sfx('quest', 0); }
  else hSay('The season in the realm is over: ' + HTOWN_N + ' was ' + (me + 1) + hNth(me + 1) + '.', '#b9bdd0');
  R.sn++; R.se = floor(R.t) + 7; R.me.r0 = S.renown | 0; for (const W of R.w) W.r0 = W.rn;
}
const hNth = n => n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th';

// ---------------- the market ----------------
function hRealmMarketDay(lines) {
  const R = HS.realm, M = R.mk;
  for (const g of HRP_K) { const o = M.m[g], m = clamp(o * (1 + (Math.random() - .5) * .14) + (1 - o) * .1, .55, 2.2); M.m[g] = r2(m); M.tr[g] = m > o + .02 ? 1 : m < o - .02 ? -1 : 0; }
  if (Math.random() < .35) { const g = fpick(HRP_K.slice(0, 9)), up = Math.random() < .55; M.m[g] = r2(clamp(M.m[g] * (up ? 1.35 : .7), .55, 2.2)); M.tr[g] = up ? 1 : -1; hRealmSay(-2, 'trade', up ? cap1(g) + ' is short across the realm: the price is up.' : 'There is ' + g + ' to spare everywhere: it sells cheap this week.'); }
  M.l = M.l.filter(q => q.e > R.t); while (M.l.length < 10) hRealmList(); hMarketStaples();   // (wood, food and stone always: 90-flow.js)
  for (const o of M.my.slice()) if (o.e <= R.t) { hRealmTakeBack(o); if (lines) lines.push('nobody took your offer of ' + o.n + ' ' + o.g); }
  while (M.a.length < 2 && hRealmAucNew());
}
const cap1 = s => s[0].toUpperCase() + s.slice(1);
function hRealmList(wi) {
  const R = HS.realm, M = R.mk, sell = Math.random() < .6; let i = wi === undefined ? fpick(hRealmLive()) : wi;
  for (let k = 0; k < 6 && wi === undefined && sell && M.l.some(q => q.w === i && q.k === 's'); k++) i = fpick(hRealmLive());   // (a warden has one cart of their own goods out at a time)
  const W = R.w[i], g = sell ? W.sp : fpick(HRP_K.filter(q => q !== W.sp && q !== 'relics')), p0 = hRealmPrice(g);
  const q = { id: ++M.id, w: i, k: sell ? 's' : 'b', g, n: hRealmLot(g), p: max(1, round(p0 * (sell ? .85 + Math.random() * .2 : .98 + Math.random() * .27))), e: r2(R.t + 1 + Math.random() * 1.5) }; M.l.push(q); return q;
}
// buying a warden's offer: paid now, the goods come by cart (the further the hearth, the longer)
function hRealmBuyWhy(q) { const R = HS.realm; if (R.ag < hRealmCost(q.n, q.p)) return 'not enough silver'; if (hCap() - HS.stock[q.g] < q.n) return 'no room in the store for it'; return ''; }
function hRealmBuy(q) {
  const R = HS.realm, M = R.mk; if (!M.l.includes(q) || q.k !== 's' || hRealmBuyWhy(q)) { sfx('deny'); return false; } const W = R.w[q.w], cost = hRealmCost(q.n, q.p);
  R.ag -= cost; W.ag += cost; W.op = min(100, W.op + 2); M.l.splice(M.l.indexOf(q), 1); R.cart.push([q.g, q.n, r2(R.t + .03 + W.d * .25), W.hn]); M.m[q.g] = r2(clamp(M.m[q.g] * (1 + min(.12, q.n * HRP[q.g] / 2500)), .55, 2.2));
  hRealmSay(-1, 'trade', 'I will take your ' + q.g + ', ' + W.n + '.'); hRealmReply(q.w, 'trade', fpick(['Done. The carts leave today.', 'A fair deal. Good roads to them.', 'Sold, ' + HTOWN_N + '. Pleasure.']), .004);
  hSay('Bought ' + q.n + ' ' + q.g + ' from ' + W.hn + ' for ' + cost + ' silver. The carts are on the road.', '#ffd35a'); sfx('craft', 0); G.dirty = true; return true;
}
// selling into a warden's call: out of the store now, silver now
function hRealmSellWhy(q) { return hStockN(q.g) < q.n ? 'not that much ' + q.g + ' in the store' : ''; }   // (6.6: what the top bar shows is what can be sold)
function hRealmSell(q) {
  const R = HS.realm, M = R.mk; if (!M.l.includes(q) || q.k !== 'b' || hRealmSellWhy(q)) { sfx('deny'); return false; } const W = R.w[q.w], got = hRealmGet(q.n, q.p);
  HS.stock[q.g] = max(0, HS.stock[q.g] - q.n); R.ag += got; W.ag = max(0, W.ag - got); W.op = min(100, W.op + 2); M.l.splice(M.l.indexOf(q), 1); M.m[q.g] = r2(clamp(M.m[q.g] * (1 - min(.12, q.n * HRP[q.g] / 2500)), .55, 2.2));
  hRealmSay(-1, 'trade', q.n + ' ' + q.g + ' on its way to ' + W.hn + '.'); hRealmReply(q.w, 'trade', fpick(['Good ' + q.g + ', ' + HTOWN_N + '.', 'Received with thanks.', 'Just what we needed.']), .004);
  hSay('Sold ' + q.n + ' ' + q.g + ' to ' + W.hn + ' for ' + got + ' silver.', '#ffd35a'); sfx('craft', 0); G.dirty = true; return true;
}
// an offer of your own: what you sell goes out of the store until it is taken (or comes back), what you buy is paid for now
function hRealmPostWhy(k, g, n, f) {
  const R = HS.realm, p = max(1, round(hRealmPrice(g) * f)); if (R.mk.my.length >= 3) return 'three offers of yours stand already';
  return k === 's' ? (hStockN(g) < n ? 'not that much ' + g + ' in the store' : '') : R.ag < n * p ? 'not enough silver' : '';
}
function hRealmPost(k, g, n, f) {
  const R = HS.realm; if (!HRP[g] || hRealmPostWhy(k, g, n, f)) { sfx('deny'); return false; } const p = max(1, round(hRealmPrice(g) * f));
  if (k === 's') HS.stock[g] = max(0, HS.stock[g] - n); else R.ag -= n * p; R.mk.my.push({ id: ++R.mk.id, k, g, n, p, e: r2(R.t + 3) });
  hRealmSay(-1, 'trade', k === 's' ? 'Selling ' + n + ' ' + g + ' at ' + HTOWN_N + ', ' + p + ' each.' : 'Buying ' + g + ': ' + n + ' of it, ' + p + ' each.'); sfx('ui'); G.dirty = true; return true;
}
function hRealmTakeBack(o) { const R = HS.realm, i = R.mk.my.indexOf(o); if (i < 0) return; R.mk.my.splice(i, 1); if (o.k === 's') hAdd(o.g, o.n); else R.ag += o.n * o.p; G.dirty = true; }
// now and then somebody takes an offer of yours: soon if it is fair, seldom if it is greedy (looked at every 0.4 hours of the realm)
const hFillP = r => clamp(.09 * Math.pow(r, 6), .002, .6);
function hRealmFill(lines) {
  const R = HS.realm, M = R.mk;
  for (const o of M.my.slice()) {
    const fair = hRealmPrice(o.g), ratio = o.k === 's' ? fair / o.p : o.p / fair; if (Math.random() > hFillP(ratio)) continue;
    const i = fpick(hRealmLive().filter(i => R.w[i].op > -40)), W = R.w[i]; if (!W) continue; M.my.splice(M.my.indexOf(o), 1);
    if (o.k === 's') { const got = hRealmGet(o.n, o.p); R.ag += got; hToast('SOLD: ' + o.n + ' ' + o.g.toUpperCase(), 'to ' + W.n + ' of ' + W.hn + ', for ' + got + ' silver', '#ffd35a', HUI_IC.coin); if (lines) lines.push(W.hn + ' bought your ' + o.n + ' ' + o.g + ' (' + got + ' silver)'); }
    else { R.cart.push([o.g, o.n, r2(R.t + .03 + W.d * .25), W.hn]); hToast('BOUGHT: ' + o.n + ' ' + o.g.toUpperCase(), W.n + ' of ' + W.hn + ' sells: the carts are on the road', '#ffd35a', HUI_IC.coin); if (lines) lines.push(W.hn + ' sold you ' + o.n + ' ' + o.g); }
    hRealmSay(i, 'trade', o.k === 's' ? 'Took ' + HTOWN_N + '\'s ' + o.g + '. Fair price.' : 'Sent ' + HTOWN_N + ' the ' + o.g + ' it wanted.'); sfx('craft', 0); G.dirty = true;
  }
}
// ---------------- the auction block ----------------
function hRealmAucNew() {
  const R = HS.realm, M = R.mk, have = new Set(M.a.map(a => a.k)), C = HAUC.filter(q => !have.has(q.k) && !(q.once && R.me.banner) && (!q.need || hKindOn(q.need))); if (!C.length) return false;
  const q = fpick(C), bid = hShuffle(hRealmLive(), Math.random).slice(0, 2 + ((Math.random() * 3) | 0)).map(i => [i, round(q.v * (.7 + Math.random() * .9))]);
  M.a.push({ id: ++M.id, k: q.k, cur: round(q.v * .45), by: -9, end: r2(R.t + .45 + Math.random() * .5), mine: 0, bid }); return true;
}
const hAucInc = a => max(5, round(a.cur * .08));
const hAucNeed = a => a.by === -9 ? a.cur : a.cur + hAucInc(a);
function hRealmBidWhy(a) { const R = HS.realm; if (a.by === -1) return 'the top bid is yours'; if (R.ag < hAucNeed(a)) return 'not enough silver'; if (a.k === 'sword' && !hKindOn('barracks')) return hNmNeed('barracks', 1); return ''; }
function hRealmBid(a) {
  const R = HS.realm; if (!R.mk.a.includes(a) || hRealmBidWhy(a)) { sfx('deny'); return false; } const need = hAucNeed(a);
  R.ag -= need; a.cur = need; a.by = -1; a.mine = need; if (a.end - R.t < .02) a.end = r2(R.t + .02);   // (a bid at the last moment holds the block open a little)
  hRealmSay(-1, 'trade', need + ' for ' + HAUC_K[a.k].n.toLowerCase() + '.'); sfx('ui'); G.dirty = true; return true;
}
function hRealmAucTick() {
  const R = HS.realm, M = R.mk;
  for (const a of M.a.slice()) {
    const Q = HAUC_K[a.k];
    if (R.t >= a.end) {
      M.a.splice(M.a.indexOf(a), 1);
      if (a.by === -1) { hRealmGive(Q); hTold('The block is yours: ' + Q.n.toLowerCase() + ', for ' + a.cur + ' silver.', '#ffd35a', 'WON: ' + Q.n, 'for ' + a.cur + ' silver', '#ffd35a', HUI_IC.star); const o = a.bid.find(b => R.w[b[0]] && !R.w[b[0]].fall); if (o) hRealmReply(o[0], 'trade', 'Well bid, ' + HTOWN_N + '.', .004); sfx('quest', 0); }
      else if (a.by >= 0) { const W = R.w[a.by]; W.ag = max(0, W.ag - a.cur); hRealmSay(-2, 'trade', W.n + ' of ' + W.hn + ' takes ' + Q.n.toLowerCase() + ' for ' + a.cur + ' silver.'); }
      G.dirty = true; continue;
    }
    const late = a.end - R.t < .06; if (Math.random() > (late ? .6 : .3)) continue;
    const need = hAucNeed(a), C = a.bid.filter(b => b[0] !== a.by && b[1] >= need && R.w[b[0]] && !R.w[b[0]].fall && R.w[b[0]].ag >= need); if (!C.length) continue;
    const b = fpick(C); if (a.by === -1) { R.ag += a.mine; a.mine = 0; hToast('OUTBID: ' + Q.n, R.w[b[0]].n + ' bids ' + need, '#ff9a8a', HUI_IC.coin); }
    a.cur = need; a.by = b[0]; if (Math.random() < .4) hRealmSay(b[0], 'trade', fpick([need + ' for ' + Q.n.toLowerCase() + '.', need + '. Your move.', 'I say ' + need + '.']));
  }
  while (M.a.length < 2 && R.t % 1 > .1 && hRealmAucNew());
}
function hRealmGive(Q) { const R = HS.realm; if (Q.g) hAdd(Q.g[0], Q.g[1]); else if (Q.k === 'sword') hRealmSellsword(); else if (Q.k === 'banner') { R.me.banner = 1; for (const a of HS.army) if (a.u) hSoldierStats(a, a.u); } }

// ---------------- the houses ----------------
function hSwearWhy(h) {
  const R = HS.realm; if (R.me.h === h) return 'you are sworn to it'; if (R.me.h >= 0) return 'you are sworn to ' + HHOUSE[R.me.h].s; if (HS.fire < 3) return hNeedFire(3);
  if (R.t < R.me.left) return 'not so soon after leaving a house'; return '';
}
function hSwear(h) {
  const R = HS.realm; if (hSwearWhy(h)) { sfx('deny'); return false; } const H = HHOUSE[h]; R.me.h = h; R.me.st = 0; R.me.got = 1;
  for (const W of R.w) if (W.h === h) W.op = min(100, W.op + 15); else if (hRealmWarOf(h, W.h)) W.op = max(-100, W.op - 20);
  hTold('You swear yourself and ' + HTOWN_N + ' to ' + H.n.toLowerCase() + ': "' + H.motto + '".', H.col, 'SWORN TO ' + H.n, H.cd, H.col, HUI_IC.star); sfx('quest', 0);
  const M = hRealmLive().filter(i => R.w[i].h === h); for (const i of M.slice(0, 3)) hRealmReply(i, 'house', fpick(['Welcome to the house, ' + HTOWN_N + '.', 'Good. We could use another fire in the west.', 'Swear well and ride hard.']));
  for (const a of HS.army) if (a.u) hSoldierStats(a, a.u); G.dirty = true; return true;
}
function hLeaveHouse() {
  const R = HS.realm; if (R.me.h < 0) return; const H = HHOUSE[R.me.h]; for (const W of R.w) if (W.h === R.me.h) W.op = max(-100, W.op - 25);
  hSay('You leave ' + H.n.toLowerCase() + '. Its wardens will not forget it.', '#ff9a8a'); R.me.h = -1; R.me.st = 0; R.me.got = 0; R.me.left = r2(R.t + 3); sfx('deny'); for (const a of HS.army) if (a.u) hSoldierStats(a, a.u); G.dirty = true;
}
// giving to the house's chest: silver, or what the house wants most
const hTitheG = () => HHOUSE[HS.realm.me.h].want, hTitheN = g => g === 'steel' ? 5 : 20;
function hTitheWhy(k) { const R = HS.realm; if (R.me.h < 0) return 'sworn to no house'; if (k === 'ag') return R.ag < 25 ? 'not enough silver' : ''; const g = hTitheG(); return hStockN(g) < hTitheN(g) ? 'not enough ' + g : ''; }
function hTithe(k) {
  const R = HS.realm; if (hTitheWhy(k)) { sfx('deny'); return false; } const H = HHOUSE[R.me.h];
  if (k === 'ag') R.ag -= 25; else HS.stock[hTitheG()] = max(0, HS.stock[hTitheG()] - hTitheN(hTitheG()));
  hSay('To the chest of ' + H.n.toLowerCase() + ': ' + (k === 'ag' ? '25 silver' : hTitheN(hTitheG()) + ' ' + hTitheG()) + '.', H.col); hRealmStanding(k === 'ag' ? 12 : 15); sfx('craft', 0); return true;
}

// ---------------- the hearths: envoys, wares and raids ----------------
function hRealmEnvoyWhy(i) { const R = HS.realm, W = R.w[i]; if (!W || W.fall) return 'nobody there'; if (R.env.some(e => e.w === i)) return 'an envoy is on the road to them'; if (R.env.length >= 2) return 'two envoys are out already'; if (R.ag < 10) return 'not enough silver'; return ''; }
function hRealmEnvoy(i) { const R = HS.realm, W = R.w[i]; if (hRealmEnvoyWhy(i)) { sfx('deny'); return false; } R.ag -= 10; R.env.push({ w: i, t: r2(R.t + W.d * 2) }); hSay('An envoy rides for ' + W.hn + ', ' + hRoadWord(W) + ' on the road each way.', '#8ff5e6'); sfx('horn', 0); G.dirty = true; return true; }
const hRoadWord = W => { const h = round(W.d * 24 * (hTech('roads') ? .67 : 1)); return 'about ' + h + (h === 1 ? ' hour' : ' hours'); };
// (4.10: the card says what they said, and what changed, before what the envoy saw; and the chronicle keeps both, for
// whoever plays with no cards coming up)
const HENVOY_SAID = { bold: 'My gate is open to anyone who can get through it. Tell your warden that.', wary: 'We keep to ourselves here. But a friend on the road is worth having.', sly: 'Interesting, what your town has, and what it lacks. We should talk again.', cruel: 'Your envoy goes home with their tongue. Tell your warden that was a kindness.', kind: 'Come and trade, and welcome. The roads are safer with more fires on them.', proud: 'You will have heard of our walls. Now you have seen them.' };
function hRealmEnvoyBack(i) {
  const R = HS.realm, W = R.w[i]; if (!W) return; const same = W.h >= 0 && W.h === R.me.h, H = W.h >= 0 ? HHOUSE[W.h] : null, first = !W.vis, op0 = W.op;
  W.vis = 1; W.op = min(100, W.op + 12 + (same ? 10 : 0)); const ppl = round(4 + W.lv * 5 + W.mt), gift = (W.tr === 'kind' || W.tr === 'proud') && W.op > 15;
  const changed = [hOpWord(op0) !== hOpWord(W.op) ? 'they were ' + hOpWord(op0).replace(' of you', '') + ', and are ' + hOpWord(W.op) + ' now' : 'they think a little better of you (' + hOpWord(W.op) + ')'];
  if (first) changed.push('their ' + W.sp + ' is yours to buy, a little under the realm\'s price');
  if (gift) { const g = W.sp === 'crystal' ? 'crystal' : W.sp, n = g === 'crystal' ? 1 : round(hRealmLot(g) / 2); R.cart.push([g, n, r2(R.t + .01), W.hn]); changed.push('a gift comes back with your envoy: ' + n + ' ' + g); }
  const said = HENVOY_SAID[W.tr] || 'We have heard of your town.', lines = [['They said: "' + said + '"', '#e9dcc0'], ['What changed: ' + changed.join('; ') + '.', '#7ddc6f'],
    [W.n + ' keeps ' + hFireA(W.lv) + ' at ' + W.hn + (H ? ', sworn to ' + hHouseN(H) : ', sworn to no house') + ': about ' + ppl + ' people, and ' + (W.mt < 4 ? 'a few spears' : W.mt < 8 ? 'a warband' : W.mt < 13 ? 'a host' : 'an army') + ' at the gate. A ' + W.tr + ' warden, who makes ' + W.sp + '.', '#b9bdd0']];
  hReport('YOUR ENVOY IS BACK FROM ' + W.hn.toUpperCase(), '#8ff5e6', lines, 20); hLog('Your envoy is back from ' + W.hn + ': "' + said + '" ' + cap1(changed.join('; ')) + '.', '#8ff5e6'); sfx('quest', 0); G.dirty = true;
}
// a visited hearth's own wares: what it makes, a little under the realm's price, so much a day
const hWaresP = i => max(1, round(hRealmPrice(HS.realm.w[i].sp) * (HS.realm.w[i].op >= 40 ? .8 : .88)));
const hWaresN = i => { const g = HS.realm.w[i].sp; return HRP[g] <= 1.2 ? 30 : HRP[g] <= 5 ? 15 : HRP[g] <= 14 ? 5 : 1; };
function hWaresWhy(i) { const R = HS.realm, W = R.w[i]; if (!W.vis) return 'send an envoy first'; if (W.op < 0) return 'they will not trade with you'; if (W.wq >= 3) return 'nothing more today'; if (R.ag < hRealmCost(hWaresN(i), hWaresP(i))) return 'not enough silver'; if (hCap() - HS.stock[W.sp] < hWaresN(i)) return 'no room in the store'; return ''; }
function hWares(i) {
  const R = HS.realm, W = R.w[i]; if (hWaresWhy(i)) { sfx('deny'); return false; } const n = hWaresN(i), cost = hRealmCost(n, hWaresP(i));
  R.ag -= cost; W.ag += cost; W.wq++; R.cart.push([W.sp, n, r2(R.t + .02 + W.d * .2), W.hn]); hSay('Bought ' + n + ' ' + W.sp + ' from ' + W.hn + ' for ' + cost + ' silver.', '#ffd35a'); sfx('craft', 0); G.dirty = true; return true;
}
// a raid on a hearth of the realm: sent from here like a war table party, and weighed the same way when it gets there
const hRealmFoe = W => W.mt * 1.4;
function hRealmRaidWhy(i, bits) {
  const S = HS, R = S.realm, W = R.w[i]; if (!W || W.fall) return 'nobody there'; if (W.h >= 0 && W.h === R.me.h) return 'they are of your own house'; if (S.missions.some(M => M.rw === i)) return 'your people are on the road to them';
  if (!bits) return 'choose who goes'; const Wh = hMissionWho(bits); if (!Wh[0].length && !Wh[1].length) return 'nobody in it is fit to go'; if (S.missions.length >= 3) return 'three parties are out already'; return HWD.fall ? 'not now' : '';
}
function hRealmRaid(i, bits) {
  const S = HS, R = S.realm, W = R.w[i]; if (hRealmRaidWhy(i, bits)) { sfx('deny'); return false; }
  const Wh = hMissionWho(bits), who = Wh[0], pk = Wh[1], from = hMissionFrom(bits), road = round(W.d * 36000 * (hTech('roads') ? .67 : 1)), p = hOdds(hMissionPow(who, pk, 'men') / hRealmFoe(W)); let sq = 0; for (const a of who) sq |= 1 << a.sq; if (pk.length) sq |= 8;
  const M = { id: ++S.mid, k: 'raid', site: -1, reg: 0, rw: i, sq, who, pk, p, st: 'out', t: 0, t0: road, tw: 500, tb: road, x0: from[0], y0: from[1], x1: W.dir < 0 ? HC.x0 + 6 : HC.x0 + HC.W - 6, y1: 184, res: null };
  for (const a of who) { a.aw = M.id; const u = a.u; if (u) { a.hp = clamp(u.hp / u.maxhp, .05, 1); u.gone = true; a.u = null; } }
  for (const b of pk) { b.aw = M.id; const u = b.u; if (u) { b.hp = clamp(u.hp / u.maxhp, .05, 1); u.gone = true; b.u = null; } }
  S.missions.push(M); HRUI.sq = 0; sfx('horn', 0); hSay(hMissionSqName(sq) + (hManyOf(sq) ? ' ride' : ' rides') + ' for ' + W.hn + ', in the realm: ' + hRoadWord(W) + ' on the road. Weighed: ' + hPctWord(p) + '.', '#8ff5e6');
  if (W.h >= 0) hRealmReply(i, 'realm', fpick(['Riders from ' + HTOWN_N + ' on the road. Coming here, are they?', 'My scouts see banners from the west.']), .02); G.dirty = true; return true;
}
// (called by the war table when they get there: the fight is weighed, and the realm hears of it)
// (4.14: told as at the war table, who rode and what happened at the gate, and the chance they went at; thrown back,
// they still cost the hearth some of the people at its gate)
function hRealmSack(M, W, res, add, say) {
  const R = HS.realm, i = R.w.indexOf(W), went = [...M.who, ...M.pk];
  hMissionFight(M, hRealmFoe(W), 'men', res, 0);
  const gone = new Set(res.lost), hurt = new Set(res.hn), up = went.filter(a => !gone.has(a.n) && !hurt.has(a.n)), A = up[0] || went[0], B = up.find(a => a !== A), H = went.find(a => a !== A && (gone.has(a.n) || hurt.has(a.n)));
  const rode = cap1(hTaleList(went.map(hTaleWho))) + ' rode on the gate of ' + W.hn + '; ', odds = () => say('Weighed as they went in: ' + hPctWord(res.p) + '.', '#8b8fa3');
  const lost = () => { say(rode + hTaleArm(A) + ' held the first rush, but there were more at the gate than anyone thought' + (H ? ', and ' + hTaleWho(H) + ' was cut.' : '.'), '#ff9a8a'); hRealmWear(W, say); odds(); };
  if (!M.who.length && !M.pk.length) { res.win = 0; say('Nobody came away from ' + W.hn + '.', '#ff6b6b'); lost(); W.rn += 8; hRealmReply(i, 'realm', fpick([HTOWN_N + ' sent us its soldiers. We sent back none.', 'Tell ' + HTOWN_N + ' to send more next time.']), .004); return 'Nobody you sent against ' + W.hn + ' came home.'; }
  if (res.win) {
    const k = hCreed('war') ? 1.25 : 1, ag = round(min(W.ag * .4, 30 + W.ag * .25) * k), rn = 8 + W.lv * 3; W.ag = max(0, W.ag - ag); res.ag = ag;
    add(W.sp, hRealmLot(W.sp) * k); add('food', (10 + W.lv * 4) * k); W.op = max(-100, W.op - 35); W.mt = max(1, r1(W.mt - .6)); R.me.won++; HS.renown += rn;
    say('They fell on ' + W.hn + ' and carried off what they could.', '#7ddc6f'); say(rode + hTaleArm(A) + ' held it' + (B ? ' while ' + hTaleWho(B) + ' got in among the stores.' : ', and the rest got in among the stores.'), '#b9bdd0'); odds(); say('the realm talks of it: +' + rn + ' renown', '#ffd35a'); res.bn = W.hn.toUpperCase() + ' IS SACKED';
    const war = hRealmWarOf(R.me.h, W.h); if (war) { if (war.a === R.me.h) war.sa++; else war.sb++; hRealmStanding(12); say('It counts for ' + HHOUSE[R.me.h].n.toLowerCase() + ' in its war.', HHOUSE[R.me.h].col); }
    hRealmSay(-2, 'realm', HTOWN_N + ' sacked ' + W.hn + '.'); hRealmReply(i, 'realm', fpick(['We will remember ' + HTOWN_N + '.', 'They caught us asleep. It will not happen twice.', HTOWN_N + ' has made an enemy today.']), .004);
    if (Math.random() < HRTMP[W.tr].raid + .15) R.hire.push({ w: i, at: r2(R.t + .3 + Math.random() * .8), h: -1 });
    return 'Your people sacked ' + W.hn + ', in the realm. ' + W.n + ' will not forget it.';
  }
  W.op = max(-100, W.op - 15); W.rn += 6; say('They were thrown back from the gate of ' + W.hn + '.', '#ff9a8a'); lost(); hRealmReply(i, 'realm', fpick(['Somebody from ' + HTOWN_N + ' tried my gate. Ask them how it went.', 'Sent ' + HTOWN_N + '\'s riders home with nothing.']), .004);
  return 'Your people were thrown back from ' + W.hn + '.';
}

// a raid thrown back still costs the hearth some of the people at its gate (4.14)
function hRealmWear(W, say) { const m0 = round(hRealmFoe(W) * 10); W.mt = max(1, r1(W.mt - HWARC().wear.str)); const m1 = round(hRealmFoe(W) * 10); say(m1 < m0 ? W.hn + ' lost people at its gate too: its might is ' + m1 + ' now, from ' + m0 + '.' : W.hn + ' lost people at its gate too, but it has them to lose.', m1 < m0 ? '#ffd35a' : '#b9bdd0'); }

// ---------------- calling out ----------------
const HRCALL = [['HAIL', 'hail'], ['SELLING', 'sell'], ['BUYING', 'buy'], ['A BOAST', 'boast']];
function hRealmCallWhy() { const R = HS.realm; return R.me.cd > R.t ? 'give them a moment to answer' : ''; }
function hRealmCall(k) {
  const R = HS.realm, L = hRealmLive(), g = HRUI.g; if (hRealmCallWhy()) { sfx('deny'); return false; } R.me.cd = R.t + .012; const by = op => L.filter(i => op ? R.w[i].op >= op : true);
  if (k === 'hail') {
    hRealmSay(-1, 'realm', fpick(['Hail, the realm. ' + HTOWN_N + '\'s fire is lit.', 'Good roads to all from ' + HTOWN_N + '.', 'Hail. Any news on the roads?']));
    hShuffle(L.slice(), Math.random).slice(0, 1 + ((Math.random() * 3) | 0)).forEach((i, n) => { const W = R.w[i]; hRealmReply(i, 'realm', W.op >= 10 ? fpick(['Hail, ' + HTOWN_N + '.', 'Well met, west.', 'Good roads to you too.', 'Quiet here. Long may it last.']) : W.op > -40 ? fpick(['Hail.', 'We hear you.', 'Keep to your own roads.']) : fpick(['We know who you are, ' + HTOWN_N + '.', 'Hail yourself.']), .004 + n * .006); });
  } else if (k === 'sell') {
    hRealmSay(-1, 'trade', 'Selling ' + g + ' at ' + HTOWN_N + '. Who wants it?'); const C = by(-39).filter(i => R.w[i].sp !== g); if (C.length && Math.random() < .85) { const i = fpick(C), q = hRealmList(i); q.k = 'b'; q.g = g; q.n = hRealmLot(g); q.p = max(1, round(hRealmPrice(g) * (1 + Math.random() * .12))); q.e = r2(R.t + 1); hRealmReply(i, 'trade', 'I will take ' + q.n + ' of it at ' + q.p + ' each, ' + HTOWN_N + '. The offer stands a day.', .006); }
  } else if (k === 'buy') {
    hRealmSay(-1, 'trade', 'Buying ' + g + '. Who has it?'); const C = by(-39), S = C.filter(i => R.w[i].sp === g), i = S.length ? fpick(S) : C.length && Math.random() < .5 ? fpick(C) : -1;
    if (i >= 0 && g !== 'relics') { const q = hRealmList(i); q.k = 's'; q.g = g; q.n = hRealmLot(g); q.p = max(1, round(hRealmPrice(g) * (.92 + Math.random() * .14))); q.e = r2(R.t + 1); hRealmReply(i, 'trade', q.n + ' ' + g + ' here, ' + q.p + ' each. Yours if you want it.', .006); }
    else hRealmReply(fpick(L), 'trade', 'Nobody has ' + g + ' to spare this week, I think.', .008);
  } else {
    hRealmSay(-1, 'realm', fpick([HTOWN_N + '\'s walls have never fallen.', 'The best-drilled squads in the realm are at ' + HTOWN_N + '.', 'Come and see our fire, any of you, if you dare the road.']));
    for (const i of hShuffle(L.slice(), Math.random).slice(0, 2)) { const W = R.w[i]; hRealmReply(i, 'realm', W.tr === 'proud' || W.tr === 'cruel' ? fpick(['Words are cheap in the west.', 'We will see how long that lasts.', 'Bold talk for a young fire.']) : W.tr === 'bold' ? fpick(['I like you, ' + HTOWN_N + '. Maybe I will visit.', 'Is that a challenge?']) : fpick(['Good for you, ' + HTOWN_N + '.', 'May it stay so.', 'Fair enough.']), .005 + Math.random() * .01); }
  }
  sfx('ui'); return true;
}
