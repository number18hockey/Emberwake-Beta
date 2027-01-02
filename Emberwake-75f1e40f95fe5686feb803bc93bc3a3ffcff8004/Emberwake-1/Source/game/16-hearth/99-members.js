// ============================================================================
//  MEMBERS: everyone in a shared town is a member of it, with the same say. Whose game the town happens to run on is
//  nobody's concern: it is not shown, and it gives nothing the others do not have.
//
//  Who is who. A browser keeps a mark of its own (SETTINGS.mid: 12-playing-together/1-co-op.js coopMid) and tells it
//  when it comes in. In a town that mark is the member's key; two games with one mark (two windows of one browser) are
//  told apart by a key made up for the visit. The running game tells every other game who is here: 'Hm'.
//
//  Squads. Whoever recruits a soldier leads them: a recruit joins a squad its recruiter leads, else an empty one, which
//  is theirs from then on (HS.sq[i].ld). A squad takes its orders from its leader; one with no leader, or whose leader
//  is not in the town, from anyone; the pack from anyone. FOLLOW ME follows whoever said it (HS.sq[i].fw), and when
//  they go the squad holds where it stands. In a town played alone none of this shows: every squad is yours.
//
//  What was the host's alone to decide (the council, the market and the realm, visitors, envoys and terms, the kennel,
//  moving a building, the squads' orders) every member asks of the town. It is done where the town runs, as theirs
//  (99-abroad.js hCoFor), and what is said of it comes back to whoever asked: 98-together.js hCoRpcIn. HMEM_ASK. What a
//  rival's rider asks the town is put to everyone, and whoever answers first answers for it: 99-questions.js.
//
//  GIVE reaches only someone standing beside you: a circle one longhouse wide about you, BALANCE_CONFIG.coop.giveR.
//
//  The town is kept by every member who came in with its code: it opens by the code with nobody else in it, and goes on
//  when the game it ran on leaves. The last part of this file.
// ============================================================================
// in a friend's game: your own key, the running game's, and who is here: [key, name, their warden's number there]. And of the
// town as it is kept (the last part of this file): back, a way into the town begun for you, with your own copy to open
// should it come to nothing; next, what is done at the next frame; stayT, no giving way before then; shut, the town whose
// STOP HOSTING was pressed; openId, openAt, openN, the town last opened by itself, when, and how often with no board answering;
// hi, the first word in this town is still to be said
const HMEM = { mk: '', hk: '', mb: [], hi: 0, back: null, next: null, stayT: 0, shut: '', openId: '', openAt: 0, openN: 0, whoT: -1 };
const HMEM_RE = /^(?:[A-HJ-NP-Z2-9]{8}|#[A-Z]{7})$/;
const hMemKeyOk = k => typeof k === 'string' && HMEM_RE.test(k) ? k : '';
// your own key in this town: this browser's mark, or in a friend's game the key the running game gave you
const hMemMe = () => HCO.in && netGuest() && HMEM.mk ? HMEM.mk : coopMid();
// whoever is acting now: where the town runs, what a friend asked for is done as theirs
const hMemNow = () => HCO.as && HCO.as.P && HCO.as.P.mk ? HCO.as.P.mk : hMemMe();
// a friend who comes in is given their key: their browser's mark, or one made up for the visit where that mark is
// missing or is already somebody's here
function hMemKey(P) {
  const used = new Set([coopMid()]); for (const Q of COOP.peers.values()) if (Q !== P && Q.mk) used.add(Q.mk);
  let k = typeof P.mid === 'string' && COOP_MID_RE.test(P.mid) ? P.mid : '';
  while (!k || used.has(k)) { k = '#'; for (let i = 0; i < 7; i++) k += String.fromCharCode(65 + ((Math.random() * 26) | 0)); }
  P.mk = k; return k;
}
// everyone here: [key, name, their warden's number where the town runs]. Yourself first where the town runs
function hMemList() {
  if (!HS || !hCoOn()) return [[hMemMe(), coopName(), HU.cmd ? HU.cmd.id : 0]];
  if (!netHost()) return HMEM.mb;
  const me = HCO.as ? HCO.as.me : HU.cmd, L = [[coopMid(), coopName(), me ? me.id : 0]]; for (const P of hCoPeers()) L.push([P.mk || '', P.name, P.cu.id]); return L;
}
const hMemHere = k => !!k && hMemList().some(q => q[0] === k);
const hMemName = k => { if (k && k === hMemMe()) return coopName(); const q = hMemList().find(q => q[0] === k); return q ? q[1] : ''; };
// a member's warden, as a unit of this game (null: not here)
function hMemUnit(k) {
  if (!k) return null; if (k === hMemMe()) return HCO.as ? HCO.as.me : HU.cmd;
  if (netHost()) { for (const P of hCoPeers()) if (P.mk === k) return P.cu; return null; }
  const q = HMEM.mb.find(q => q[0] === k); return q ? HCO.pups.get(q[2]) || null : null;
}
// ---------------- told by the running game, and heard ----------------
{ const f0 = hCoSendLight; hCoSendLight = function (P) { f0(P); const l = hMemList(), s = (P.mk || '') + JSON.stringify(l); if (s === P.mbS) return; P.mbS = s; sendTo(P, { t: 'Hm', k: P.mk || '', h: coopMid(), l }); }; }
function hMemIn(m) {
  HMEM.mk = hMemKeyOk(m.k); HMEM.hk = hMemKeyOk(m.h);
  HMEM.mb = (Array.isArray(m.l) ? m.l.slice(0, 8) : []).filter(q => Array.isArray(q) && hMemKeyOk(q[0])).map(q => [q[0], cleanName(q[1]) || 'A FRIEND', q[2] | 0]);
  hMemHi();
}
// the first word in a town: who you stand in it with, everyone there named alike, and what is your own. (It named whoever's
// game the town ran on, and nobody else)
function hMemHi() {
  if (!HMEM.hi || !HMEM.mb.length || !HCO.in) return; HMEM.hi = 0;
  const L = HMEM.mb.filter(q => q[0] !== HMEM.mk).map(q => q[1]), who = L.length > 1 ? L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1] : L[0] || '';
  hCoWord('You stand in the town' + (who ? ' with ' + who : '') + '. The store is shared; your pack, your arms and your salves are your own.', '#7ddc6f', { long: 1 });
}
{ const f0 = hCoMsg; hCoMsg = function (P, m, H) {
  if (m && m.t === 'Hm') { if (!H && HS && P === hCoHP()) hMemIn(m); return true; } if (m && m.t === 'Hsnd') { if (HS) hHearIn(P, m, H); return true; }
  if (m && m.t === 'bye' && !H && !COOP.br && COOP.joined && HCO.in && HS && P === hCoHP()) { hMemBye(); return true; }   // (the game the town ran on has left: the town goes on, below)
  return f0(P, m, H);
}; }
{ const f0 = coopReset; coopReset = function () { f0(); HMEM.mk = ''; HMEM.hk = ''; HMEM.mb = []; HMEM.hi = 0; }; }

// ---------------- the squads: whose they are ----------------
// may whoever is acting now give squad i its orders?
function hSqCan(i, who) {
  const Q = HS && HS.sq[i]; if (!Q || i > 2 || !Q.ld || !hCoOn()) return true; const w = who || hMemNow();
  return Q.ld === w || !hMemHere(Q.ld);
}
// (the name of a squad's leader, for those it will not take orders from)
const hSqLeadN = i => { const Q = HS.sq[i]; return (Q && Q.ld && hMemName(Q.ld)) || 'a friend'; };
// of the squads chosen, those that whoever is acting may order. With none of them theirs, whose they are is said
function hSqMay(L) {
  const out = L.filter(i => hSqCan(i));
  if (L.length && !out.length) hSqNo((L.length > 1 ? 'Those squads take their orders from ' : 'Squad ' + HSQ[L[0]].n + ' takes its orders from ') + hSqLeadN(L[0]) + '.');
  return out;
}
// (said to whoever asked: here among what the others say; where the town runs for a friend, it goes back to them with the answer)
function hSqNo(text) { if (HCO.as) hSay(text, '#ff9a8a'); else hCoWord(text, '#ff9a8a'); }
// one squad: may whoever is acting order it? If not, the sound of no, and whose it is
function hSqOk(i) { if (i > 2 || hSqMay([i]).length) return true; sfx('deny'); return false; }
// of the squads chosen (bits), one that whoever is acting may not send, as a reason ('': all of them are theirs to send)
function hSqBitsWhy(bits) { const no = [0, 1, 2].find(i => bits >> i & 1 && !hSqCan(i)); return no === undefined ? '' : 'Squad ' + HSQ[no].n + ' takes its orders from ' + hSqLeadN(no); }
// whom a squad on FOLLOW follows, as a unit of this game: whoever told it to, while they are here
function hSqFollows(q) { const Q = HS && q.team === 0 && q.slot !== undefined && HARMY.q[q.slot] === q ? HS.sq[q.slot] : null, u = Q && Q.fw ? hMemUnit(Q.fw) : null; return u && !u.gone ? u : HU.cmd; }
// does squad j follow whoever is acting now? (their own journeys take it with them: 49-wayside.js, 64-waking.js)
function hSqMine(j) { const Q = HS.sq[j]; if (!Q) return false; return Q.fw && hCoOn() ? Q.fw === hMemNow() : !HCO.as; }
// a squad's leader while they are here: their key, and their warden as a unit of this game (else this game's own)
const hSqLeadK = i => { const Q = HS.sq[i]; return Q && Q.ld && hCoOn() && hMemHere(Q.ld) ? Q.ld : ''; };
function hSqLeadU(i) { const k = hSqLeadK(i), u = k ? hMemUnit(k) : null; return u && !u.gone ? u : HU.cmd; }
// (what is said of a squad is said to its leader)
function hSqSay(i, text, col) { const k = netHost() ? hSqLeadK(i) : '', P = k && k !== hMemMe() ? hCoPeers().find(P => P.mk === k) : null; if (P) sendTo(P, { t: 'Hsay', l: [[text, col || '', 0]] }); else hSay(text, col); }
// in a friend's game: whom squad i goes with, by name ('': with you)
function hSqWithN(i) { const Q = HS.sq[i], k = Q.fw && hMemHere(Q.fw) ? Q.fw : netGuest() ? HMEM.hk : ''; if (!k) return netGuest() ? hCoName('h') : ''; return k === hMemMe() ? '' : hMemName(k) || 'a friend'; }
// a member has gone: whoever followed them holds where they stand
function hMemGone(k) {
  for (let i = 0; i < 4; i++) {
    const Q = HS.sq[i], q = HARMY.q[i]; if (!Q || Q.fw !== k) continue; Q.fw = ''; if (Q.o !== 'follow' || !q) continue;
    if (q.n) hSquadGo(q, q.cx, q.cy, q.dir); else { q.ord = 'hold'; q.ax = q.cx; q.ay = q.cy; } Q.o = 'hold'; Q.x = q.cx; Q.y = q.cy; G.dirty = true;
  }
}
{ const f0 = coopLost; coopLost = function (P) {
  const k = P && P.mk, g = P && netGuest() && !COOP.br && COOP.joined && HCO.in && HS && COOP.peers.has(P.id) ? hMemLeaving() : null;   // (g: in a friend's game, the line to the town is gone)
  f0(P); if (g) hMemCarryOn(g, 0); if (k && HS && WORLD.hearth && netHost() && !COOP.peers.has(P.id)) hMemGone(k);
}; }
// the squad a recruit joins, and whose it is: one its recruiter leads, with room; else an empty one, or one nobody
// leads, theirs from now on; else one of their own all the same; else one whose leader is away; and only with every
// squad somebody else's who is here, one of those, as the yard would have it (81-muster.js hJoinSq): there are three
// squads, and the recruit then takes that leader's orders. The card's choice (RECRUITS JOIN) is kept where it is theirs
function hMemJoin() {
  const S = HS, me = hMemNow(), K = [0, 1, 2], n = K.map(hSqCount), room = hSqRoom(), to = HARMY.to; let i = -1;
  if (hCoOn()) {
    const theirs = k => !!S.sq[k].ld && S.sq[k].ld !== me && hMemHere(S.sq[k].ld), mine = K.filter(k => S.sq[k].ld === me), free = K.filter(k => !n[k] && !theirs(k)), loose = K.filter(k => n[k] && !S.sq[k].ld);
    if (to >= 0 && to < 3 && (mine.includes(to) || free.includes(to) || loose.includes(to))) i = to;
    else { const k = [mine.find(k => n[k] && n[k] < room), free[0], loose.find(k => n[k] < room), mine[0], loose[0], K.find(k => !theirs(k) && n[k] < room)].find(k => k !== undefined); i = k === undefined ? -1 : k; }
  }
  if (i < 0) i = hJoinSq();
  const Q = S.sq[i]; if (Q && (!Q.ld || !n[i])) Q.ld = me;   // (an empty squad, or one nobody leads: its recruiter's from now on)
  return i;
}

// ---------------- GIVE: only to someone beside you ----------------
function hCoGiveNear(id) { const u = hCoUnitOf(id), c = HU.cmd; return !!u && !!c && hypot(u.x - c.x, u.y - c.y) <= HCOK().giveR; }
function hCoGiveNearest() { const c = HU.cmd; let b = null, bd = HCOK().giveR; if (c) for (const w of hCoWardens()) { const d = hypot(w.u.x - c.x, w.u.y - c.y); if (d <= bd) { bd = d; b = w; } } return b; }

// ---------------- what every member may ask of the town ----------------
// terms with a rival: the two answers of the card, by the rival's number, weighed again where they are done (63-director.js hTermsAsk)
function hTermsSue(ri) {
  const S = HS, r = S.rivals[ri], T = HTERMS(); if (!r || r.out || r.truce) { sfx('deny'); return false; } const full = hTermsRefuse(r) ? hTermsCounter(r) : hTermsPrice(r); if (!hTermsCan(full)) { sfx('deny'); return false; }
  hTermsPay(full); hTruce(r, T.days); r.termsT = 0; hSay('Your rider rides for ' + r.hold + ' with ' + hTermsWord(full) + '. Peace with ' + r.n + ', for ' + T.days + ' days.', '#7ddc6f'); hNews('Hearthhold bought peace with ' + r.n + ' of ' + r.hold + '.', '#7ddc6f'); return true;
}
function hTermsSend(ri) {
  const S = HS, r = S.rivals[ri], T = HTERMS(); if (!r || r.out || r.truce || r.termsT > 0) { sfx('deny'); return false; } const half = hTermsPrice(r, 1); if (!hTermsCan(half)) { sfx('deny'); return false; } half.co = hCoOn() ? 1 : 0;   // (co: asked with friends in the town, when a yes is paid for as it comes: 63-director.js hTermsAnswer)
  const left = max(600, round((1 - (S.dayP || 0)) * HDAY) - 300); r.termsT = HU.t + min(round(T.answer * HDAY), left); r.termsP = half;
  hSay('Your rider goes to ' + r.hold + ' to ask for terms: ' + hTermsWord(half) + ' for ' + T.days + ' days of peace. An answer comes within the day.', '#ffd35a'); return true;
}
// whoever came is sent on their way (57-visitors.js hEvAsk: SEND THEM ON, NOT NOW)
function hEvSend() { const ev = HS.life && HS.life.ev; if (!ev) return false; hEvEnd(ev.k === 'refugees' ? 'The refugees thank you anyway, and go on down the road.' : ev.k === 'festival' ? '"Another time, then." The crier goes home.' : ''); return true; }
// a building taken up is put down at (x, y): what stands in the way is looked at where the town runs (59-construct.js)
function hConMoveTo(key, x, y, seed) {
  const L = HS.lots[key], place = TOWN.place; if (!L) { sfx('deny'); return false; } const P = { k: L.k, move: key, lv: L.lv, seed }, why = hConMoveWhy(P, x, y);
  const r = hConMovePut(P, { x, y, why, chk: HFREE.chk }); if (HCO.as) TOWN.place = place; return r;
}
const hMemPrim = v => typeof v === 'number' ? (isFinite(v) ? v : 0) : typeof v === 'string' ? v.slice(0, 40) : typeof v === 'boolean' ? v : null;
const hMemPupId = u => { if (u) for (const [id, p] of HCO.pups) if (p === u) return id; return 0; };
const HMEM_ORD = ['follow', 'charge', 'hold', 'flank', 'back', 'focus', 'form', 'post'];
// name: { o: what is sent, from what it was called with (null: nothing is asked); i: what it is done with where the town
// runs (null: it is not done); run: done so there, in place of the game's own way (f0); snd: heard here as it is asked }
const HMEM_ASK = (() => {
  const N = v => typeof v === 'number' && isFinite(v), I = (v, n) => N(v) && v >= 0 && v < n && v === (v | 0), ev = k => { const e = HS.life && HS.life.ev; return e && e.k === k ? e : null; };
  const beast = { o: a => [HS.beasts.indexOf(a[0]), a[0] ? a[0].n : '', a[1]], i: a => { const b = HS.beasts[a[0] | 0]; return b && b.n === a[1] ? [b, a[2]] : null; } };
  const lot = (L, a) => L.find(q => q.id === a[0] && q.g === a[1]) || L.find(q => q.g === a[1] && q.n === a[2] && q.p === a[3] && (a[4] === undefined || a[4] === null || q.k === a[4]));
  const mk = k => ({ o: a => a[0] ? [a[0].id, a[0].g, a[0].n, a[0].p, k] : null, i: a => { const q = lot(HS.realm.mk.l, a); return q && q.k === k ? [q] : null; }, snd: 'craft' });
  return {
    hResearch: { o: a => a[0] ? [a[0].id] : null, i: a => { const T = typeof a[0] === 'string' ? hTechOf(a[0]) : null; return T ? [T] : null; }, snd: 'quest' },
    hKinLearn: { i: a => typeof a[0] === 'string' && hKinOf(a[0]) ? [a[0]] : null, snd: 'fire' },
    hBeastRole: { o: beast.o, i: a => { const q = beast.i(a); return q && ['pen', 'pack', 'heel'].includes(q[1]) ? q : null; }, snd: 'ui' },
    hBeastTrain: { o: beast.o, i: a => { const q = beast.i(a); return q ? [q[0]] : null; }, snd: 'craft' },
    hBeastBring: { i: a => HKENNEL.includes(a[0]) ? [a[0]] : null, snd: 'craft' },
    hDismiss: { o: a => a[0] && hSqOk(a[0].sq) ? [a[0].n] : null, i: a => { const w = HS.army.find(q => q.n === a[0]); return w ? [w] : null; }, snd: 'ui' },
    hSquadMerge: { o: a => hSqOk(a[0]) && hSqOk(a[1]) ? [a[0], a[1]] : null, i: a => I(a[0], 3) && I(a[1], 3) ? [a[0], a[1]] : null, snd: 'drum' },
    hOrder: {
      o: a => { const L = hSqMay(hSelList()); if (!L.length) { sfx('deny'); return null; } return [a[0], typeof a[1] === 'string' ? a[1] : r1(+a[1] || 0), r1(+a[2] || 0), hMemPupId(a[3]), L.reduce((b, i) => b | 1 << i, 0)]; },
      i: a => { const o = a[0], foe = a[3] ? HU.list.find(u => u.id === a[3] && hAlive(u) && u.team !== 0) || null : null; return HMEM_ORD.includes(o) && N(a[2]) && (N(a[1]) || (o === 'form' && typeof a[1] === 'string')) && N(a[4]) ? [o, a[1], a[2], foe, a[4] & 15] : null; },
      run: (f0, o, x, y, foe, bits) => { if (foe && (o === 'charge' || o === 'focus')) { foe.calm = 0; foe.mark = HU.t + 600; } return f0(o, x, y, foe, bits); }, snd: 'drum'
    },
    hRally: { i: () => [], snd: 'horn' },
    hRealmBuy: mk('s'), hRealmSell: mk('b'),
    hRealmPost: { i: a => (a[0] === 's' || a[0] === 'b') && hCoOwn(HRP, a[1]) && N(a[2]) && a[2] >= 1 && a[2] <= 9999 && N(a[3]) && a[3] >= .2 && a[3] <= 5 ? [a[0], a[1], round(a[2]), a[3]] : null, snd: 'ui' },
    hRealmTakeBack: { o: a => a[0] ? [a[0].id, a[0].g, a[0].n, a[0].p, a[0].k] : null, i: a => { const q = lot(HS.realm.mk.my, a); return q ? [q] : null; }, snd: 'ui' },
    hRealmBid: { o: a => a[0] ? [a[0].id, a[0].k] : null, i: a => { const L = HS.realm.mk.a, q = L.find(q => q.id === a[0] && q.k === a[1]) || L.find(q => q.k === a[1]); return q ? [q] : null; }, snd: 'ui' },
    hRealmCall: { o: a => [a[0], a[1] === undefined ? HRUI.g : a[1]], i: a => HRCALL.some(q => q[1] === a[0]) && hCoOwn(HRP, a[1]) ? [a[0], a[1]] : null, snd: 'ui' },
    hRealmEnvoy: { i: a => I(a[0], HS.realm.w.length) ? [a[0]] : null, snd: 'horn' },
    hRealmRaid: { o: a => { const lead = hSqBitsWhy(a[1] | 0); if (lead) { sfx('deny'); hSqNo(lead + '.'); return null; } return [a[0], a[1]]; }, i: a => I(a[0], HS.realm.w.length) && N(a[1]) ? [a[0], a[1] & 15] : null, snd: 'horn', here: () => { HRUI.sq = 0; } },
    hWares: { i: a => I(a[0], HS.realm.w.length) ? [a[0]] : null, snd: 'craft' },
    hSwear: { i: a => I(a[0], HHOUSE.length) ? [a[0]] : null, snd: 'quest' },
    hLeaveHouse: { i: () => [], run: f0 => { if (HS.realm.me.h < 0) return false; f0(); return true; }, snd: 'ui' },
    hTithe: { i: a => [a[0] === 'ag' ? 'ag' : 'g'], snd: 'craft' },
    hRivalEnvoy: { i: a => I(a[0], HS.rivals.length) ? [a[0]] : null, snd: 'horn' },
    hTermsSue: { i: a => I(a[0], HS.rivals.length) ? [a[0]] : null, snd: 'horn' },
    hTermsSend: { i: a => I(a[0], HS.rivals.length) ? [a[0]] : null, snd: 'horn' },
    hHeirBuy: { i: a => hCoOwn(BALANCE_CONFIG.rekindle.heir, a[0]) ? [a[0]] : null, snd: 'ui' },
    hEvDeal: { i: a => ev('peddler') && I(a[0], 8) ? [a[0]] : null, snd: 'pickup' },
    hEvTakeIn: { o: () => [], i: () => ev('refugees') ? [] : null, run: f0 => { const e = ev('refugees'), take = e ? min(e.n, max(0, hBeds() - HS.folk.length - HS.army.length)) : 0; if (!take) return false; f0(take); return true; }, snd: 'quest' },
    hEvBread: { o: () => [], i: () => ev('refugees') ? [] : null, run: f0 => { const e = ev('refugees'), food = e ? BALANCE_CONFIG.village.events.refugees.bread * e.n : 0; if (!e || hStockN('food') < food) return false; f0(food); return true; }, snd: 'pickup' },
    hEvFest: { i: () => ev('festival') ? [] : null, snd: 'horn' },
    hEvLearn: { i: () => ev('stranger') ? [] : null, snd: 'ui' }, hEvWell: { i: () => ev('stranger') ? [] : null, snd: 'ui' }, hEvReag: { i: () => ev('stranger') ? [] : null, snd: 'pickup' },
    hEvSend: { i: () => [], snd: 'ui' },
    hConMoveTo: { i: a => typeof a[0] === 'string' && hCoOwn(HS.lots, a[0]) && N(a[1]) && N(a[2]) ? [a[0], a[1], a[2], a[3] | 0] : null, snd: 'place' }
  };
})();
const hMemFar = f => hCoOwn(HMEM_ASK, f);
for (const n in HMEM_ASK) {
  const K = HMEM_ASK[n], f0 = globalThis[n]; if (typeof f0 !== 'function') { console.warn('members: nothing called ' + n); continue; }
  // where the town runs: done as the game does it. A refusal that answers nothing (the deny sound alone) is a no all the same
  HCO.f0[n] = function (...a) { const r = K.run ? K.run(f0, ...a) : f0.apply(null, a); return r === undefined && HCO.as && HCO.as.o.no ? false : r === undefined ? true : r; };
  // in a friend's game: asked of the town, and done there. Nothing is done here first: the town as it is told back is what happened
  globalThis[n] = function (...a) {
    if (!hCoGuest() || HCO.inRpc) return f0.apply(this, a);
    if (COOP.permission !== 'partner') { sfx('deny'); hCoWord('Only a partner can change the town.', '#ff9a8a'); return false; }
    const out = K.o ? K.o(a) : a.slice(0, 6); if (!out) return false;
    hCoLedgerOut(); const q = ++HCO.seq; HCO.pend.push({ q, d: {}, g: {}, rpc: 1 }); HCO.rpcN++; HCO.rpcT = TOWN.t;
    sendTo(hCoHP(), { t: 'Hrpc', q, f: n, a: out.slice(0, 6).map(hMemPrim) }); if (K.snd) sfx(K.snd, 0); if (K.here) K.here(a); return true;
  };
}
// ---------------- hearing one another ----------------
// What another member's warden does that makes a sound (their steps, on grass, stone or snow, a roll, a blow turned on the
// shield, a salve, the strokes of their work, a thing picked up) is heard in your game as it would come across that much
// ground: whole beside you, fainter with every step between, and nothing past HEAR.far. Each game says what its own
// warden sounded, by name ('Hsnd': only the names of HEAR_N, and only while somebody stands near enough to hear it), and
// the game the town runs on passes it on to whoever else is in earshot. OTHERS' SOUNDS in the settings (63-calm.js) is
// each game's own: off, the others go about without a sound, as they did. (Their blows, their swimming and their falls
// were heard already, where they are on the screen: 98-together.js hCoSetSt, 66-lands.js hSwimSee)
const HEAR = { near: 40, far: 320, gap: 90, own: 0, last: {} };   // (gap: a foot comes down every 130 ms at a run)
const HEAR_N = new Set(['rustle', 'step', 'dodge', 'guard', 'heal', 'pickup', 'footgrass', 'footearth', 'footleaf', 'footsnow', 'footstone', 'footwood', 'footmud', 'footwade']);   // (foot...: 97-small.js hTinyFoot)
function hHearOn() { return SETTINGS.hHear !== false; }
// how loud a thing at (x, y) comes to your own ears: 1 beside you, 0 out of earshot
function hHearK(x, y) { const c = HU.cmd; if (!c) return 0; const d = hypot(x - c.x, y - c.y); if (d <= HEAR.near) return 1; if (d >= HEAR.far) return 0; const k = 1 - (d - HEAR.near) / (HEAR.far - HEAR.near); return k * k; }
// a sound of the game from somewhere else, as loud as k says: through a tap of its own on the way to the speakers (who:
// whose it is. The same sound of somebody else is not held back by it)
function sfxFar(n, k, who = '', cd = 60) {
  if (!AC || muted || sfxHush || !(k > .03)) return false; if (typeof hSfxSwap === 'function') { n = hSfxSwap(n); if (!n) return false; }
  const key = n + '~' + who, now = performance.now(); if (sfxLast[key] && now - sfxLast[key] < cd) return false; sfxLast[key] = now;
  const m = master; try { const g = AC.createGain(); g.gain.value = min(1, k); g.connect(m); master = g; if (SFX[n]) SFX[n](); } catch (e) { } finally { master = m; } return true;
}
// what is sounded while your own warden's tick runs, while its body does what a fight asks of it (a roll, a blow turned),
// at a thing it works or picks up, with a salve taken, or as the grass goes down under its own feet, is your warden's doing
const hHearOwn = f => function () { HEAR.own++; try { return f.apply(this, arguments); } finally { HEAR.own--; } };
hWardenTick = hHearOwn(hWardenTick); hCmdBrain = hHearOwn(hCmdBrain); hInteract = hHearOwn(hInteract); hUseSalve = hHearOwn(hUseSalve); hTinyFeet = hHearOwn(hTinyFeet);
{ const f0 = hNatTread; hNatTread = function (u, me) { if (!me) return f0(u, me); HEAR.own++; try { return f0(u, me); } finally { HEAR.own--; } }; }
{ const f0 = sfx; sfx = function (n, cd) { if (HEAR.own > 0 && HEAR_N.has(n)) hHearTell(n); return f0.apply(this, arguments); }; }
// your own warden sounded n: said to whoever stands in earshot (a name at most once in HEAR.gap of a second's thousandths)
function hHearTell(n) {
  const c = HU.cmd; if (!c || !HS || !hCoOn()) return; const t = performance.now(); if (t - (HEAR.last[n] || 0) < HEAR.gap) return; const R = HEAR.far + 60;
  if (netHost()) { let any = 0; for (const P of hCoPeers()) if (hypot(P.cu.x - c.x, P.cu.y - c.y) < R) { sendTo(P, { t: 'Hsnd', n, id: c.id }); any = 1; } if (any) HEAR.last[n] = t; }
  else if (hCoWardens().some(w => hypot(w.u.x - c.x, w.u.y - c.y) < R)) { sendTo(hCoHP(), { t: 'Hsnd', n }); HEAR.last[n] = t; }
}
// heard from another game. Where the town runs: from a friend, heard here by where their warden stands, and passed on to
// the others in earshot of them. In a friend's game: from the running game, of the warden it names
function hHearIn(P, m, H) {
  const n = m.n; if (typeof n !== 'string' || !HEAR_N.has(n)) return;
  if (H) {
    const u = P.cu; if (!u) return; const t = performance.now(), K = P.sndT || (P.sndT = {}); if (t - (K[n] || 0) < 50) return; K[n] = t; hHeard(n, u);
    for (const Q of hCoPeers()) if (Q !== P && hypot(Q.cu.x - u.x, Q.cu.y - u.y) < HEAR.far + 60) sendTo(Q, { t: 'Hsnd', n, id: u.id });
  } else if (P === hCoHP()) { const u = HCO.pups.get(m.id | 0); if (u && u.coW) hHeard(n, u); }
}
function hHeard(n, u) { if (!hHearOn() || !u || u.gone) return false; return sfxFar(n, hHearK(u.x, u.y), u.id); }

// a building being moved is put down: in a friend's game that is asked of the town by where, not by what this game saw there
{ const f0 = hConMovePut; hConMovePut = function (P, g) { if (!hCoGuest() || HCO.inRpc) return f0(P, g); if (!HS.lots[P.move] || g.why) { sfx('deny'); return false; } TOWN.place = null; return hConMoveTo(P.move, round(g.x), round(g.y), P.seed | 0); }; }

// ---------------- the town, kept by every member ----------------
// A town somebody has come into with its code is everyone's who was in it. Each of their computers keeps it (the town as
// the running game last told it, with your own things as they are in your hands): once a minute, and as you leave or
// the line goes. It is a town of yours like any other (CONTINUE, YOUR TOWNS). Played, it is open under its code by
// itself, with no need of PLAY TOGETHER, so whoever else has the code comes into it; and the code typed into JOIN A
// FRIEND while nobody has the town open opens your own copy of it.
//   Two games with the town open at once hear each other on the boards (a hello says how far on its town is, by its
// days, and how many are in it), and the one less far on closes and comes into the other; as far on as each other, the
// one with fewer in it, and then the one whose key is the greater. Someone coming in whose own copy is further on than
// the town they find opens theirs instead, and the other comes over. So what one member did alone in the town is the
// town when they meet again, and what was done meanwhile in a copy less far on is let go: copies are never merged.
//   When the game the town runs on leaves, or is lost, the town goes on: the member with the least key opens their own
// copy (at once on a goodbye; after one look for the town where the line was only lost), and the others come into it
// by the code. Nobody has to know whose game that is.
//   (Two windows of one browser share one shelf: the window the town runs in saves it, and the other keeps only its kit.)
const HMEMK = () => BALANCE_CONFIG.together;
const hMemCopy = id => SAVE.list.find(m => m && m.hearth && m.id === id) || null;
const hMemCopyByCode = code => SIG_WORLD_RE.test(code || '') ? SAVE.list.find(m => m && m.hearth && m.gcode === code) || null : null;
const hMemRankOf = m => m ? (m.rk > 0 ? +m.rk : m.day | 0) : 0;   // (how far on a kept town is, by its days. One kept before that was written down: its day)
const hMemRankNow = () => HS ? (HS.day | 0) + clamp(+HS.dayP || 0, 0, .999) : 0;
// the running game is in this very browser (another window of it), or is not yet known: its own save is the town's
const hMemShelf = () => !HMEM.hk || HMEM.hk === coopMid();
// you came in with the town's code, into a game that is not this browser's own: the town is kept here too
const hMemKeeps = () => !!HCO.in && netGuest() && !!COOP.lastCode && COOP.lastCode === WORLD.gcode && SIG_WORLD_RE.test(COOP.lastCode) && !hMemShelf();
// a town is played here, by the game it runs on
const hMemRuns = () => !!WORLD.hearth && !WORLD.guest && !WORLD.arena && G.state === 'play' && !!HS && !netGuest() && !COOP.br;
// the town is kept: a save of this world like any other, with what is yours in it as your own
function hMemCopySave() {
  if (!hMemKeeps() || !HS || !HU.cmd || !G.p || !WORLD.id || !HCO.blob) return false; const was = WORLD.sh;
  try {
    const d = hCoTownMerged(), kit = hCoKit(0); d.pack = kit.pack; d.gear = kit.gear; WORLD.sh = 1;
    const data = Object.assign(snapshotWorld(), { town: d }), meta = worldMeta(); if (LS.set(profileKey('w.' + WORLD.id), JSON.stringify(data)) === false) return false;
    const i = SAVE.list.findIndex(m => m.id === WORLD.id); if (i < 0) SAVE.list.unshift(meta); else SAVE.list[i] = Object.assign(SAVE.list[i], meta);
    sortWorlds(); writeLocalIndex(); return true;
  } catch (e) { console.warn('members: the town was not kept', e); return false; } finally { WORLD.sh = was; }
}
{ const f0 = guestSave; guestSave = function () { f0(); if (WORLD.hearth) hMemCopySave(); }; }   // (as you leave, as the line goes, as the window is put away)
{ const f0 = hCoGuestTick; hCoGuestTick = function () { f0(); if (HS && TOWN.t % 3600 === 1800) hMemCopySave(); }; }   // (and once a minute)
// your own things as you come into the town: the kit kept at your last visit (98-together.js hCoGuestBegin), or what was
// yours in your own copy of the town, where that was played or kept since
function hMemKitPick(sv) {
  try {
    if (hMemShelf() || !WORLD.id) return sv; const raw = LS.get(profileKey('w.' + WORLD.id)); if (!raw) return sv;
    const d = JSON.parse(raw), t = d && d.town; if (!t || typeof t !== 'object' || !d.hearth || !((+d.savedAt || 0) > ((sv && +sv.at) || 0))) return sv;
    return { v: 1, at: +d.savedAt, pack: t.pack, gear: t.gear, drop: t.drop || 0, told: t.told, seen: t.seen, fog: t.witch && t.witch.fog, orders: t.orders, weary: t.weary | 0, hp: t.cmd && isFinite(t.cmd.hp) ? +t.cmd.hp : 1 };
  } catch (e) { return sv; }
}
// where the town runs: someone has come in with its code, and from now on it is a town its members keep
{ const f0 = hostWelcome; hostWelcome = function (P) { f0(P); if (P.ok && P.sig && WORLD.hearth && HS && !COOP.br && !WORLD.sh) { WORLD.sh = 1; G.dirty = true; } }; }
// a kept town, opened by itself a moment ago: the boards have their time to answer (2-game-codes.js sigTick)
const hMemOpening = now => !!WORLD.hearth && !!WORLD.sh && !WORLD.guest && now - SIG.startT < HMEMK().giveUp;
{ const f0 = coopStopHosting; coopStopHosting = function () { HMEM.shut = WORLD.id || ''; f0(); }; }   // (STOP HOSTING: closed until PLAY TOGETHER is opened again)

// ---- on the boards: how far on this town is, and who else has it open ----
// [how many are in it with you, how far on it is, this browser's key, the world]
function hMemRank() { let n = 0; for (const P of COOP.peers.values()) if (P.ok) n++; return [n, round(hMemRankNow() * 1000) / 1000, coopMid(), WORLD.id]; }
{ const f0 = sigSend; sigSend = function (o) { if (o && o.t === 'host' && o.mode === 'world' && hMemRuns()) o.q = hMemRank(); return f0(o); }; }
// (who: a game that has just opened a town asks who else has it open, and they say so at once rather than at their next hello)
{ const f0 = sigHostMsg; sigHostMsg = function (m) { if (m && m.t === 'who') { SIG.sayT = 0; return; } if (m && m.t === 'host') { hMemRival(m); return; } return f0(m); }; }
// another game has this town open. It is the town, and this one gives way to it, when it is further on; or as far on, and
// has more in it; or as far on with as many, and its key is the lesser. (Nothing is done from inside a note being read:
// at the next frame)
function hMemRival(m) {
  const q = m.q, now = performance.now(); if (!Array.isArray(q) || !hMemRuns() || SIG.mode !== 'world' || m.mode !== 'world' || (m.v | 0) !== NETV || m.full || HMEM.next || now < HMEM.stayT) return;
  const mid = typeof q[2] === 'string' && COOP_MID_RE.test(q[2]) ? q[2] : ''; if (!mid || mid === coopMid() || q[3] !== WORLD.id) return;
  if ([...SIG.guests.values()].some(P => !P.ok && now - P.connT < 30000)) return;   // (someone is on their way in here: not from under their feet)
  const me = hMemRank(), n = q[0] | 0, r = +q[1] || 0, e = HMEMK().ahead;
  if (r > me[1] + e || (r >= me[1] - e && (n > me[0] || (n === me[0] && mid < me[2])))) HMEM.next = hMemYield;
}
// this game gives way: the town as it stands here is kept, and you go into the town where it is open
function hMemYield() {
  const code = WORLD.gcode, id = WORLD.id; if (!hMemRuns() || !SIG_WORLD_RE.test(code || '')) return;
  quitToTitle(); HMEM.back = { id, code, y: 1 }; G.state = 'join'; FORM.gcode = code; COOP.err = ''; sigJoin(code);
}
{ const f0 = hCoGuestBegin; hCoGuestBegin = function () { const B = HMEM.back; HMEM.back = null; f0(); hMemHi(); if (B && B.y) hCoWord('A friend has this town open: you stand in it with them, as it is there.', HUI.gold, { long: 1 }); }; }
// someone lets you in, and your own copy of the town is further on than theirs: yours is the town, so you leave them and
// open it, and their game comes over to you (hMemRival, there). The kept town to open, or null
function hMemAhead(m) {
  const w = m.world, t = m.town, code = typeof w.gc === 'string' ? w.gc : '', hk = hMemKeyOk(w.hm); if (!t || typeof t !== 'object' || !SIG_WORLD_RE.test(code) || COOP.lastCode !== code || !hk || hk === coopMid()) return null;
  const c = hMemCopy(String(w.id)); if (!c || c.gcode !== code) return null;
  return hMemRankOf(c) > (t.day | 0) + clamp(+t.dayP || 0, 0, .999) + HMEMK().ahead ? c : null;
}
{ const f0 = guestEnter; guestEnter = function (m) {
  const w = m && m.world, c = w && w.hearth ? hMemAhead(m) : null; if (c) { coopLeave(); HMEM.next = () => hMemOpenMine(c); return; }
  f0(m); if (w && w.hearth) HMEM.hk = hMemKeyOk(w.hm);   // (whose browser the town runs in is known before your kit is taken up: hMemKitPick)
}; }
// your own copy of the town is opened, from the JOIN screen
function hMemOpenMine(c) {
  SIG.tok = (SIG.tok | 0) + 1; COOP.retry = null; if (COOP.role) coopLeave(); coopReset(); sigStop(); COOP.busy = false; COOP.err = ''; COOP.note = ''; HMEM.back = null; UI.open = null; UI.focus = null; G.dialog = null;
  hearthOpen(c); sfx('quest', 0);
}

// ---- the town goes on ----
// in a friend's game, as the town is lost: the code you came in by, whether the town is kept here, and whether yours is
// the least key of those left (the keys made up for a visit, of a second window of somebody's browser, do not count)
function hMemLeaving() {
  const code = COOP.lastCode || '', mine = hMemKeeps() && !!HMEM.mk && HMEM.mk[0] !== '#', rest = HMEM.mb.map(q => q[0]).filter(k => k !== HMEM.hk && k[0] !== '#').sort();
  return { code, id: WORLD.id, mine, first: mine && rest[0] === HMEM.mk };
}
// ...and after: the first of those left opens their copy (now, on a goodbye; after a look for the town, where the line
// was only lost: the town may be where it was), and the others look for it by the code, a little later
function hMemCarryOn(g, bye) {
  const c = g.mine ? hMemCopy(g.id) : null; if (!c) return;   // (nothing of the town is kept here: as it was, the way back in by its code alone)
  COOP.err = ''; HMEM.back = { id: g.id, code: g.code };
  if (g.first) { COOP.retry = null; HMEM.next = bye ? () => hMemOpenMine(c) : () => { if (HMEM.back && G.state === 'join' && !COOP.role && !COOP.busy) sigJoin(g.code); }; return; }
  COOP.retry = { code: g.code, n: 0, at: performance.now() + (bye ? 2500 : 1500), town: 1 };
}
function hMemBye() {
  const g = hMemLeaving(); guestSave(); coopReset(); G.state = 'join'; UI.open = null; G.dialog = null;
  COOP.err = 'The town was closed where it ran. Your pack is kept for next time.'; hMemCarryOn(g, 1);
}
// a look for the town that found nobody. One begun for you (back): no more tries, your own copy is opened (hMemWatch),
// and where somebody was there after all and would not have you (full, another version, no way through), this game does
// not give way to them again for a while. One you typed the code for: this computer's own copy of that town is opened
{ const f0 = sigGuestFail; sigGuestFail = function (msg) {
  const code = SIG.code, none = /^(No game is open|Can't reach the internet)/.test(String(msg)); f0(msg);
  if (HMEM.back) { COOP.retry = null; if (!none) HMEM.back.stay = 1; return; }
  const c = none && G.state === 'join' ? hMemCopyByCode(code) : null; if (c) HMEM.back = { id: c.id, code };
}; }
{ const f0 = joinCancel; joinCancel = function () { f0(); if (HMEM.back) HMEM.back.stay = 1; }; }   // (CANCEL on the way into a town open elsewhere: your own copy, then)
// a way into the town begun for you has come to nothing: your own copy is opened
function hMemWatch(now) {
  const B = HMEM.back; if (!B) return; if (HCO.in && netGuest()) { HMEM.back = null; return; }
  if (G.state === 'loading' || COOP.joined || COOP.entering) return; if (G.state !== 'join') { HMEM.back = null; return; }   // (being let in; or gone elsewhere: BACK, the home page)
  if (COOP.role || COOP.busy || SIG.code || COOP.retry) return;   // (a try is going, or another is due)
  const c = hMemCopy(B.id); HMEM.back = null; if (!c) return; if (B.stay) HMEM.stayT = now + HMEMK().stay; hMemOpenMine(c);
}
// every frame (the boards' own tick: 14-main/1-main.js frameStep)
function hMemTick(now) {
  const N = HMEM.next; if (N) { HMEM.next = null; N(); return; }
  hMemWatch(now); if (HMEM.shut && UI.open === 'coop') HMEM.shut = '';
  if (!SIG.code) {
    // a kept town is open under its code whenever it is played. Boards that do not answer are tried again later, and later
    if (!hMemRuns() || !WORLD.sh || HMEM.shut === WORLD.id || !netOK() || !togetherOn() || ONLINE.role || !SIG_WORLD_RE.test(WORLD.gcode || '')) return;
    if (HMEM.openId !== WORLD.id) { HMEM.openId = WORLD.id; HMEM.openN = 0; HMEM.openAt = -1e9; }
    if (now - HMEM.openAt < min(HMEMK().retry, HMEMK().reopen * 2 ** max(0, HMEM.openN - 1))) return;
    HMEM.openAt = now; HMEM.openN++; sigHost('world'); return;
  }
  if (SIG.role !== 'host' || SIG.mode !== 'world') return; if (SIG.everOk) HMEM.openN = 0;
  if (HMEM.whoT !== SIG.startT && sigReady()) { HMEM.whoT = SIG.startT; if (hMemRuns()) sigSend({ t: 'who' }); }
}
{ const f0 = sigTick; sigTick = function () { f0(); try { hMemTick(performance.now()); } catch (e) { console.warn('members', e); } }; }
