// ============================================================================
// ABROAD TOGETHER: what a friend does out in the country (98-together.js has the rest of playing together)
// ============================================================================
// Out past the town E opens, lights, claims and mends things that belong to the one true town: what a cleared camp kept,
// a waystone, a shrine, a brazier, a rift's heart. In a friend's game nothing of that is done. It is asked of the host
// ('Hdo'), whose game does it as the friend's own doing, with their warden and what they carry, and tells them what came
// of it ('Hdid'). So a thing is taken once, by whoever was first, and what is found is on the finder's back.
//
//   who is out there    the wild's beasts, the keepers of its places, those who wait by a road: the host's game puts them
//                       out, round every warden, and lets them go once no warden is near. A friend's game puts out nobody
//   what is found       a place of the wild, a thing by the road, a camp scouted: by whichever warden comes by it, for the
//                       whole town, and it is that warden who is told of it and has what was in it
//   strongholds         a friend's blow on a gate is told ('Hgate'); how its towers and ladders stand is told back
//   what no save has    the road's luck, who lies in wait where, a raid's ram, how a stronghold stands ('Hway')
//
// Every wrap below first asks hCoGuest() or hCoHost(): in a town played alone it is as if this file were not there.

Object.assign(HCO, { n0: {}, as: null, asked: null, deeds: {}, rift: null });
// the parts of what E finds that lie out in the country. Of these a friend's game asks the host for everything held, and
// for the few done at one press; a ladder already up is climbed on your own legs. (HCO_ON goes on for as long as E is held)
const HCO_DO = ['hSiteNear', 'hBeastNear', 'hWildNear', 'hSanctNear', 'hWayNear', 'hTwistNear', 'hExploreNear', 'hEndNear'];
const HCO_DO0 = new Set(['sanct:sign', 'ram', 'mule']), HCO_ON = 'sanct:smelt';
const hCoLegs = r => /^l[cb]\d/.test(r);
const hCoDoes = (r, o) => !!r && !o.no && !o.grey && !hCoLegs(r) && (o.hold > 0 || HCO_DO0.has(r));
// a thing by a name both games know it by ('': it has none, and is this game's own business)
function hCoRef(o) {
  const r = o.ref || o.label; if (typeof r === 'string') return r;
  if (r && HC.sites && HC.sites[r.id] === r) return 'site:' + r.id; return r && r === HTW.ram ? 'twist:ram' : '';
}

// ---------------- a friend asks ----------------
for (const f of HCO_DO) {
  const f0 = HCO.n0[f] = globalThis[f];
  globalThis[f] = function (put) { if (!hCoGuest()) return f0(put); f0((x, y, R, o, bias) => hCoPutAsk(put, f, x, y, R, o, bias)); };
}
// (until the answer is here nothing else is asked for, so nothing that would be asked for is offered)
function hCoPutAsk(put, f, x, y, R, o, bias) {
  const r = hCoRef(o); if (!hCoDoes(r, o)) { put(x, y, R, o, bias); return; } if (HCO.asked && r !== HCO_ON) return;
  const own = o.act, at = { x, y, h: o.h }; put(x, y, R, Object.assign({}, o, { act: () => hCoAsk(f, r, own, at) }), bias);
}
function hCoAsk(f, r, own, at) {
  if (HCO.asked) return r === HCO_ON; if (COOP.permission !== 'partner') { sfx('deny'); hCoWord('Only a partner can change the town. Ask the host to make you one.', '#ff9a8a'); return false; }
  hCoLedgerOut(); const u = HU.cmd, q = ++HCO.seq, pk = {}; for (const k of HRES) if (HS.pack[k] > 0) pk[k] = HS.pack[k] | 0;
  HCO.asked = { q, r, own, at, t: TOWN.t, got: 0 }; sendTo(hCoHP(), { t: 'Hdo', q, f, r, x: r1(u.x), y: r1(u.y), pk, gr: HCO_KIT.map(k => HS.gear[k] | 0), cap: hPackCap() }); return r === HCO_ON;
}
// what came of it
function hCoDidIn(m) {
  const A = HCO.asked && HCO.asked.q === (m.q | 0) ? HCO.asked : null; if (A) A.got = 1;
  if (m.ask) { if (A) { HCO.asked = null; if (A.own) A.own(); } return; }   // (it comes to a question first: that is put to you, here, and your answer is what is asked for)
  hCoShown(m); if (A && A.r === HCO_ON) { HCO.asked = null; if (m.no) HWD.act = null; }
  if (m.no) { const w = m.lab ? String(m.lab).slice(0, 200) : Array.isArray(m.w) && Array.isArray(m.w[0]) ? hWhyShort(String(m.w[0][0] || '').slice(0, 200)) : ''; sfx('deny'); if (w && (m.lab || !hQuestOn())) hWhyShow(w, A ? A.at : null); }
  hNearScan();
}
// what the host's game did as yours, or found for you: what it put in your hands and took out of them, and what there was
// to see and hear of it
const HCO_KIT = ['salve', 'pots', 'lad'];
function hCoShown(m) {
  const u = HU.cmd, S = HS; if (!u || !S) return; const arr = (v, n) => Array.isArray(v) ? v.slice(0, n).filter(Array.isArray) : [], col = c => /^#[0-9a-f]{3,8}$/i.test(c) ? c : undefined;
  if (m.p && typeof m.p === 'object') {
    for (const r of HRES) { const n = clamp(m.p[r] | 0, -999, 0); if (n) S.pack[r] = max(0, (S.pack[r] | 0) + n); }
    for (const r of HRES) { const n = clamp(m.p[r] | 0, 0, 999); if (n) { const k = hPackAdd(r, n); if (k < n) S.stock[r] += n - k; } }   // (what your pack has no room for goes to the store)
  }
  if (Array.isArray(m.g)) HCO_KIT.forEach((k, i) => { const n = clamp(m.g[i] | 0, -9, 9); if (n) S.gear[k] = clamp((S.gear[k] | 0) + n, 0, 9); });
  if (m.p || m.g) G.dirty = true;
  if (m.hp && u.st !== 'down') { if (m.hp > 0) u.hp = min(u.maxhp, u.hp + clamp(+m.hp || 0, 0, 5000)); else hCoHurtIn({ r: -m.hp }); }
  if (m.st > 0) u.stam = 100; if (m.ha > 0) u.haste = max(u.haste | 0, HU.t + clamp(m.ha | 0, 0, 36000));
  for (const q of arr(m.w, 6)) hSay0(String(q[0] || '').slice(0, 240), col(q[1]));
  for (const q of Array.isArray(m.s) ? m.s.slice(0, 8) : []) sfx(String(q).slice(0, 20), 0);
  for (const q of arr(m.fx, 24)) hFx(String(q[0]).slice(0, 12), num(q[1], u.x), num(q[2], u.y), q[3] && typeof q[3] === 'object' ? flatObj(q[3]) : {});
  for (const q of arr(m.pops, 8)) hPopAt(num(q[0], u.x), num(q[1], u.y - 20), String(q[2] || '').slice(0, 40), col(q[3]) || '#fff1a8');
  for (const q of arr(m.fo, 6)) hFogReveal(num(q[0], 0), num(q[1], 0), clamp(num(q[2], 0), 0, 1200));
  for (const k of Array.isArray(m.se) ? m.se.slice(0, 60) : []) if (HC.regs && HC.regs[k | 0]) S.seen[k | 0] = 1;
  if (Array.isArray(m.b)) G.banner = { text: String(m.b[0] || '').slice(0, 80), sub: String(m.b[1] || '').slice(0, 200), t: 0 };
  if (m.fl > 0) { G.flash = max(G.flash, clamp(+m.fl, 0, .5)); G.flashCol = String(m.flc || '255,255,255').replace(/[^0-9,]/g, '').slice(0, 12); } if (m.sh > 0) G.shake = max(G.shake, clamp(+m.sh, 0, 6));
}
function hCoLootIn(m) { hCoShown(m); }
// two answers to a question set something going in the town: asked for by name, and done only while it is there to be done
const HCO_ANSWER = {
  hRiftWake: P => { const R = HS.endg && HS.endg.rift; if (R && R.st === 'open' && hRiftIn(R, P.cu, 12)) hRiftWake(R); else sfx('deny'); },
  hCubLeave: (P, r) => { const s = HC.sites[/^\d{1,4}$/.test(r) ? +r : -1], k = s && hYoungAt(s); if (k && hypot(s.x - P.cu.x, s.y - P.cu.y) < s.r + 120) hCubLeave(s, k); else sfx('deny'); }
};
{ const f0 = hRiftWake; hRiftWake = function (R) { if (!hCoGuest()) return f0(R); hCoAsk('hRiftWake', 'rift', null, null); }; }
{ const f0 = hCubLeave; hCubLeave = function (s, kind) { if (!hCoGuest()) return f0(s, kind); hCoAsk('hCubLeave', String(s.id), null, null); }; }

// ---------------- the host does it, as theirs ----------------
// For as long as fn takes, a friend's warden is the one warden and what they carry is what is carried; what is said, shown,
// heard and learnt of it is caught, and told to them. m: { pk, gr, cap }, what they told of their hands (null: empty ones,
// with room for anything). how: 'do' E at a thing, and all there is to hear and see of it is theirs; 'find' come upon (the
// same, and its banner is theirs alone); 'blow' what one of their blows set going (everyone's news; what it leaves is
// theirs); 'rpc' asked of the town by name (its words go back to whoever asked: 98-together.js hCoRpcIn)
function hCoFor(P, m, fn, how = 'do') {
  const S = HS, W = HWD, T = TOWN, cu = P.cu, own = how === 'do' || how === 'find', has = m && m.pk && typeof m.pk === 'object' ? m.pk : {}, gr = m && Array.isArray(m.gr) ? m.gr : [], pk = hPackBlank(), pops = []; for (const r of HRES) pk[r] = clamp(has[r] | 0, 0, 999);
  const pk0 = Object.assign({}, pk), g = Object.assign({}, S.gear); HCO_KIT.forEach((k, i) => { g[k] = clamp(gr[i] | 0, 0, 9); }); const g0 = HCO_KIT.map(k => g[k]), seen = Object.assign({}, S.seen);
  const o = { w: [], s: [], fx: [], fo: [], se: [], b: null, ask: 0, no: 0, lab: '', r: undefined };
  const S0 = { pack: S.pack, gear: S.gear, seen: S.seen, told: S.told, drop: S.drop }, W0 = { fall: W.fall, near: W.near, act: W.act, danger: W.danger }, G0 = { flash: G.flash, flashCol: G.flashCol, shake: G.shake }, C0 = { tickOn: HCO.tickOn, own: HCO.own, as: HCO.as }, U0 = { hp: cu.hp, haste: cu.haste | 0, stam: cu.stam }, me = HU.cmd, ask = T.ask, sel = T.sel, pops0 = T.pops;
  // (what a friend was told of for the first time is kept for them alone: the host is told of it when their own turn comes)
  if (own && !P.told) P.told = Object.assign({}, S.told);
  HU.cmd = cu; cu.cmd = 1; cu.stam = 0; Object.assign(S, { pack: pk, gear: g, seen }); if (own) S.told = P.told; T.pops = pops; Object.assign(W, { fall: 0, act: null, danger: 0 }); G.flash = 0; G.shake = 0; if (how !== 'blow') T.ask = null;
  Object.assign(HCO, { tickOn: 1, own: 0, as: { P, o, how, me: C0.as ? C0.as.me : me, cap: m ? clamp(num(m.cap, 24), 0, 9999) : 9999 } });
  try { o.r = fn(); } catch (e) { o.no = 1; o.r = false; console.warn('coop', String(e && e.stack || e)); } finally {
    o.hp = r1(cu.hp - U0.hp); o.st = own && cu.stam > 0 ? 1 : 0; o.ha = (cu.haste | 0) > max(U0.haste, HU.t) ? cu.haste - HU.t : 0; if (own) { o.fl = r2(G.flash); o.flc = G.flashCol; o.sh = r1(G.shake); }
    HU.cmd = me; delete cu.cmd; Object.assign(cu, U0); Object.assign(S, S0); Object.assign(W, W0); Object.assign(HCO, C0); T.pops = pops0; T.sel = sel; if (how !== 'blow') T.ask = ask;
    if (own || !cu.onScreen) Object.assign(G, G0); else { if (G0.flash > G.flash) { G.flash = G0.flash; G.flashCol = G0.flashCol; } G.shake = max(G.shake, G0.shake); }
  }
  for (const r of HRES) if (pk[r] !== pk0[r]) (o.p || (o.p = {}))[r] = pk[r] - pk0[r]; const dg = HCO_KIT.map((k, i) => (g[k] | 0) - g0[i]); if (dg.some(v => v)) o.g = dg;
  for (const k of Object.keys(seen)) if (!S.seen[k]) { S.seen[k] = seen[k]; o.se.push(k); }   // (what one warden is shown of the country the others know of too)
  if (pops.length) o.pops = pops.slice(0, 8).map(q => [r1(q.x), r1(q.y === undefined ? cu.y - 20 : q.y), String(q.text).slice(0, 40), q.col || '']);
  if (how === 'find' && o.b) { const i = G.bannerQ.indexOf(o.b); if (i >= 0) G.bannerQ.splice(i, 1); else if (G.banner === o.b) G.banner = null; }
  return o;
}
// only what there is of it to tell (null: nothing at all)
function hCoTold(o) {
  const m = {}; let n = 0; const put = (k, v) => { m[k] = v; n++; };
  if (o.p) put('p', o.p); if (o.g) put('g', o.g); if (o.pops) put('pops', o.pops); if (o.b) put('b', [String(o.b.text || '').slice(0, 80), String(o.b.sub || '').slice(0, 200)]);
  for (const k of ['w', 's', 'fx', 'fo', 'se']) if (o[k].length) put(k, o[k]); for (const k of ['hp', 'st', 'ha', 'fl', 'sh', 'ask', 'no', 'lab']) if (o[k]) put(k, o[k]);
  if (o.fl) m.flc = o.flc; return n ? m : null;
}
// a friend's doing that nobody asked for by name: a blow that felled something, a place walked up to
function hCoAs(P, fn, how = 'blow') { const o = hCoFor(P, null, fn, how); o.no = 0; o.ask = 0; const m = hCoTold(o); if (m) sendTo(P, Object.assign({ t: 'Hloot' }, m)); }
// ---- what is caught of it while it is done ----
const hCoMine = () => HCO.as && HCO.as.how !== 'blow' ? HCO.as.o : null;
const hCoSayAs = (o, text, col) => { if (o.w.length < 6) o.w.push([String(text).slice(0, 240), typeof col === 'string' ? col.slice(0, 9) : '']); };
{ const f0 = sfx; sfx = function (n, cd) { const o = hCoMine(), A = HCO.as; if (!o) return f0(n, cd); if (n === 'deny') { o.no = 1; return; } if (A.how === 'rpc') return f0(n, cd); if (o.s.length < 8 && !o.s.includes(n)) o.s.push(n); if (A.P.cu.onScreen) return f0(n, cd); }; }
{ const f0 = hSay; hSay = function (text, col, q) { const o = hCoMine(); if (!o) return f0(text, col, q); hCoSayAs(o, text, col); if (q && q.imp && HCO.as.how !== 'rpc') hCoMum(() => hLog(text, col, 1)); }; }
// (a line of the town's own story is the whole town's, whoever's doing it was, and also where a banner tells it here: the
// other games write it in their chronicle. o.me: the doer's alone)
const hCoAll = (f, text, col) => { const n = HCO.says.length; hCoMum(f); if (HCO.says.length === n) hCoTellLine(text, col, 0); };
{ const f0 = hChron; hChron = function (text, col, o) {
  if (!hCoHost()) return f0(text, col, o); const A = HCO.as, mine = hCoMine(); if (mine && o && o.me) { hCoSayAs(mine, text, col); return; }
  HCO.as = null; try { if ((A || HCO.tickOn) && !(o && o.me)) hCoAll(() => f0(text, col, o), text, col); else hCoMum(() => f0(text, col, o)); } finally { HCO.as = A; }
}; }
{ const f0 = hTold; hTold = function (line, lcol, title, sub, col, ic, q) { const o = hCoMine(); if (o) { hCoSayAs(o, line, lcol); return; } if (hCoHost() && HCO.tickOn && !HCO.own) hCoAll(() => f0(line, lcol, title, sub, col, ic, q), line, lcol); else f0(line, lcol, title, sub, col, ic, q); }; }
{ const f0 = hToast; hToast = function (title, sub, col, ic, q) { const o = hCoMine(); if (!o) return f0(title, sub, col, ic, q); hCoSayAs(o, title + (sub ? ': ' + sub : ''), col); }; }
{ const f0 = hNarrate; hNarrate = function (text, ok, who) { const o = hCoMine(); if (!o || HCO.as.how === 'rpc') return f0(text, ok, who); hCoSayAs(o, text, '#ffb04a'); }; }
{ const f0 = hFx; hFx = function (k, x, y, q) { const r = f0(k, x, y, q), o = hCoMine(); if (o && HCO.as.how !== 'rpc' && o.fx.length < 24) o.fx.push([k, r1(x), r1(y), flatObj(q || {})]); return r; }; }
{ const f0 = hFogReveal; hFogReveal = function (x, y, R) { const n = f0(x, y, R), A = HCO.as; if (!A) return n; if (A.o.fo.length < 6) A.o.fo.push([round(x), round(y), round(R)]); return max(1, n); }; }   // (new to them, for all this game knows)
{ const f0 = hAsk; hAsk = function (...a) { const o = hCoMine(); if (!o) return f0.apply(this, a); o.ask = 1; TOWN.ask = { hold: 1 }; }; }   // (a question is for whoever it is put to: their own game asks it. hCoFor puts back what stood here)
{ const f0 = hPackCap; hPackCap = function () { return HCO.as ? HCO.as.cap : f0(); }; }
{ const f0 = hMsgBannerNew; hMsgBannerNew = function (B) { f0(B); const o = hCoMine(); if (o && HCO.as.how !== 'rpc' && !B.reg) o.b = B; }; }
// asked for by a friend
function hCoDoIn(P, m) {
  const cu = P.cu, q = m.q | 0, r = String(m.r || '').slice(0, 60), by = hCoOwn(HCO_ANSWER, m.f) ? HCO_ANSWER[m.f] : null, near = !by && hCoOwn(HCO.n0, m.f) ? HCO.n0[m.f] : null; P.ack = max(P.ack | 0, q);
  if (P.permission !== 'partner' || cu.st === 'down' || !(by || near)) { sendTo(P, { t: 'Hdid', q, no: 1, lab: P.permission !== 'partner' ? 'only a partner can change the town' : '' }); return; }
  const x0 = cu.x, y0 = cu.y, x = num(m.x, x0), y = num(m.y, y0); if (hypot(x - cu.nx, y - cu.ny) < 160) { cu.x = x; cu.y = y; }   // (where they say they stand, if it is about where they were last seen)
  const o = hCoFor(P, m, () => {
    if (by) return by(P, r); let b = null, bd = 1e9; near((X, Y, R, p) => { const d = hypot(X - cu.x, Y - cu.y); if (d < R + 24 && d < bd && hCoRef(p) === r) { b = p; bd = d; } });
    if (b && hCoDoes(r, b)) return b.act(); const A = HCO.as.o; A.no = 1; A.lab = b ? String(b.label).slice(0, 120) : 'somebody was here first'; return false;
  });
  cu.x = x0; cu.y = y0; hCoTellAll(); sendTo(P, Object.assign({ t: 'Hdid', q }, hCoTold(o)));
}
// the town told to every friend at once, as it stands now
function hCoTellAll() { const S = hearthSave(); for (const P of hCoPeers()) { hCoSendTown(P, S, false, true); hCoSendLight(P); hCoAbroadOut(P); } hCoNodesOut(); }

// ---------------- the country round every warden ----------------
// (a town played alone has the one, and all of these are about them)
// the wardens on their feet: the host's own, and each friend's
function hCoUs() { const c = HCO.as ? HCO.as.me : HU.cmd, L = c && c.st !== 'down' ? [c] : []; if (hCoHost()) for (const P of hCoPeers()) if (P.cu.st !== 'down') L.push(P.cu); return L; }
// how far a point is from the nearest warden, on their feet or not
function hCoLeast(x, y) { const c = HCO.as ? HCO.as.me : HU.cmd; let d = c ? hypot(x - c.x, y - c.y) : 1e9; if (hCoHost()) for (const P of hCoPeers()) d = min(d, hypot(x - P.cu.x, y - P.cu.y)); return d; }
// the name of a friend on their feet within r of a point ('': none is there)
function hCoThere(x, y, r) { if (hCoHost()) for (const P of hCoPeers()) if (P.cu.st !== 'down' && hypot(P.cu.x - x, P.cu.y - y) < r) return P.name || 'A friend'; return ''; }
// one of the wardens, by chance: whoever the wild takes an interest in this time
function hCoAny() { const L = hCoUs(); return L.length > 1 ? L[(Math.random() * L.length) | 0] : L[0] || HU.cmd; }
// done for each of them in turn, fn(the warden): the host's own, then each friend's in their stead (never one who is down)
function hCoEach(fn) { fn(HU.cmd); if (HCO.as || !hCoHost()) return; for (const P of hCoPeers()) if (P.cu.st !== 'down') hCoAs(P, () => fn(P.cu), 'find'); }
// done as the doing of whoever is nearest: what a beaten band leaves is theirs. (Whoever lies felled only if nobody on
// their feet is near enough: what falls as they go down is not lost, as it would not be playing alone)
function hCoBy(x, y, fn) {
  const c = HU.cmd; if (HCO.as || !c || !hCoHost()) { fn(); return; } const far = u => hypot(u.x - x, u.y - y) + (u.st === 'down' ? HCOK().lying : 0); let b = null, bd = far(c);
  for (const P of hCoPeers()) { const d = far(P.cu); if (d < bd) { bd = d; b = P; } } if (b) hCoAs(b, fn, 'find'); else fn();
}
// a friend's hands at one of the town's gates, E held (91-builders.js)
const hCoHand = h => hCoHost() && hCoPeers().some(P => P.hand === h && P.permission === 'partner' && P.cu.st === 'idle');

// ---------------- a stronghold's gate, and what hands have learnt ----------------
{ const f0 = hCastleGateHurt; hCastleGateHurt = function (b, dmg, u) { if (!hCoGuest()) return f0(b, dmg, u); b.flash = 5; b.hitT = HU.t; if (u === HU.cmd && dmg > 0) sendTo(hCoHP(), { t: 'Hgate', s: b.cz, i: b.inner ? 1 : 0, d: r1(min(dmg, HCOK().hitMost)) }); }; }
function hCoGateIn(P, m) {
  if (P.permission !== 'partner' || P.cu.st === 'down') return; const s = HC.sites[m.s | 0], K = s && hCastleOf(s), b = K && (m.i ? K.ib : K.gb), d = clamp(num(m.d, 0), 0, HCOK().hitMost);
  if (b && !b.open && (b.own | 0) && d && hBlockNear(P.cu, b, 70)) hCoAs(P, () => hCastleGateHurt(b, d, P.cu));
}
// (the deeds that teach the town its plans, 98-craft.js, are counted in the host's game, whoever's they were)
{ const f0 = hCraftDid; hCraftDid = function (id, n) { if (!hCoGuest()) return f0(id, n); if (n > 0) HCO.deeds[id] = (HCO.deeds[id] || 0) + n; }; }
function hCoDeedIn(P, m) { if (P.permission === 'spectator' || !m.d || typeof m.d !== 'object') return; for (const k of Object.keys(m.d).slice(0, 8)) if (hCoOwn(HCDEED, k)) hCoAs(P, () => hCraftDid(k, clamp(m.d[k] | 0, 0, 200))); }

// ---------------- what no save tells ----------------
// what the road's luck has put down, which places are being fought over, how the strongholds about a friend stand, the ram
// a raid has brought, and a rift that is awake: told to each of them whenever it has changed
function hCoAbroadOut(P) {
  if (!HC.way || !P.cu) return; const cu = P.cu, M = HTW.ram, R = HS.endg && HS.endg.rift, tw = T => [T.down ? 1 : 0, T.lad ? round(T.lad[0]) : 0, T.lad ? round(T.lad[1]) : 0], c = [];
  for (const id in HSITE.live) { const V = HSITE.live[id], s = HC.sites[id]; if (V.tw && hypot(s.x - cu.x, s.y - cu.y) < 1400) c.push([+id, V.alarm ? 1 : 0, V.sg ? 1 : 0, V.wv | 0, V.sd ? V.sd.team : 0, V.tw.map(tw), (V.gw || []).map(tw)]); }
  const m = { t: 'Hway', p: HWAY.tmp.map(q => [q.id, q.k, round(q.x), round(q.y), q.reg | 0, q.ring | 0, q.bio || '', q.seed | 0, r2(q.a || 0), q.st | 0]), l: Object.keys(HWAY.live).map(k => [k, HWAY.live[k].k]), c, r: M ? [round(M.x), round(M.y), M.sd, M.st, round(M.bx)] : 0, rf: R && R.st !== 'open' ? [R.st, R.wave | 0, R.held | 0, HEND.wave.some(hAlive) ? 0 : ceil(HEND.pause / 30) * 30] : 0 }, j = JSON.stringify(m);
  if (j !== P.wayJ) { P.wayJ = j; sendTo(P, m); }
}
// (a save has a rift open or waiting to be sealed, never awake: so this is said again each time the town has been read in)
function hCoRiftOn() { const R = HS && HS.endg && HS.endg.rift, q = HCO.rift; if (!R) return; if (q) [R.st, R.wave, R.held] = q; else if (R.st === 'on') { R.st = 'open'; R.wave = R.held | 0; } }
function hCoWayIn(m) {
  { const q = Array.isArray(m.rf) && /^(on|seal)$/.test(m.rf[0]) ? m.rf : null; HCO.rift = q && [q[0], clamp(q[1] | 0, 0, 99), clamp(q[2] | 0, 0, 99)]; if (q) HEND.pause = clamp(q[3] | 0, 0, 3600); hCoRiftOn(); }
  if (!HC.way) return; const has = new Set(), arr = (v, n) => Array.isArray(v) ? v.slice(0, n).filter(Array.isArray) : [];
  for (const q of arr(m.p, 24)) {
    if (!/^L\d{1,9}$/.test(q[0]) || !hCoOwn(HWAY_N, q[1])) continue; has.add(q[0]); let p = HWAY.tmp.find(k => k.id === q[0]);
    if (!p) { p = { id: q[0], k: q[1], x: num(q[2], 0), y: num(q[3], 0), r: 30, reg: q[4] | 0, ring: q[5] | 0, bio: String(q[6]).slice(0, 12), seed: q[7] | 0, a: num(q[8], 0), tmp: 1, st: 0, said: 1, met: 0, born: HU.t, arc: 0, due: 0 }; HWAY.tmp.push(p); if (HC.k[hTileOf(p.x, p.y)] !== HK.grass) hWayClear(p, true); } p.st = q[9] | 0;
  }
  HWAY.tmp = HWAY.tmp.filter(p => { if (has.has(p.id)) return true; hWayClear(p, false); return false; });
  HWAY.live = {}; for (const [k, kind] of arr(m.l, 40)) if (/^[sL]\d{1,9}$/.test(k)) { const p = k[0] === 'L' ? HWAY.tmp.find(q => q.id === k) : HC.way.spots.find(q => 's' + q.id === k); if (p) HWAY.live[k] = { p, k: String(kind).slice(0, 12), units: [], n0: 0 }; }
  // (a stronghold awake in the host's game, marked net: nobody of it is counted from here, 17-sites.js hSiteHeld)
  const on = {}, tw = L => arr(L, 12).map(t => ({ down: t[0] ? 1 : 0, dir: 1, shotT: -99, cdT: 0, storm: 0, lad: t[1] || t[2] ? [num(t[1], 0), num(t[2], 0)] : null }));
  for (const q of arr(m.c, 12)) {
    const s = HC.sites[q[0] | 0]; if (!s || !hCastleOf(s)) continue; on[s.id] = 1; const V0 = HSITE.live[s.id], V = V0 && V0.net ? V0 : (HSITE.live[s.id] = { net: 1, k: 1, units: [], sq: [], res: [], n0: 0, told: 1, blood: 1, alarm: 0 });
    V.alarm = q[1] ? V.alarm || HU.t || 1 : 0; V.sg = q[2] ? 1 : 0; V.wv = q[3] | 0; V.sd = { team: q[4] | 0 }; V.tw = tw(q[5]); V.gw = tw(q[6]);
  }
  for (const id in HSITE.live) if (HSITE.live[id].net && !on[id]) delete HSITE.live[id];
  const r = m.r; if (!Array.isArray(r)) { HTW.ram = null; return; } const M = HTW.ram && HTW.ram.net ? HTW.ram : (HTW.ram = { net: 1, R: {}, x: num(r[0], 0), px: num(r[0], 0), bt: 0, burnT: 0, hitT: -99, crew: [] });
  M.nx = num(r[0], M.x); M.y = num(r[1], 184); M.sd = r[2] < 0 ? -1 : 1; M.st = /^(roll|bash|still|burn|ash|left|through)$/.test(r[3]) ? r[3] : 'still'; M.bx = num(r[4], M.x);
}
// what only the one true town does: nothing of it is done in a friend's game
for (const f of ['hCastleAlarm', 'hSiegeFire', 'hRamTick', 'hNightOneTick', 'hCraftWatch']) { const f0 = globalThis[f]; globalThis[f] = function (...a) { if (!hCoGuest()) return f0.apply(this, a); }; }
{ const f0 = hCoGuestBegin; hCoGuestBegin = function () { for (const p of HWAY.tmp) hWayClear(p, false); HWAY.tmp = []; HWAY.live = {}; HSITE.live = {}; HWILD.live = {}; HTW.ram = null; HSR.u = null; HCO.asked = HCO.rift = null; HCO.deeds = {}; f0(); }; }
// each tick of a friend's game (98-together.js hCoGuestTick)
function hCoAbroadTick() {
  const u = HU.cmd, A = HCO.asked, t = TOWN.t, M = HTW.ram; if (!u) return;
  // the thing asked for is offered again once the answer is here and the town has been read in as it now stands (and in
  // any case after a while: a word lost with a line that dropped)
  if (A && (A.got && !HCO.due || t - A.t > HCOK().askWait)) { HCO.asked = null; hNearScan(); }
  if (t % 30 === 0) {
    if (Object.keys(HCO.deeds).length) { sendTo(hCoHP(), { t: 'Hdeed', d: HCO.deeds }); HCO.deeds = {}; }
    HSR.u = null; for (const p of HCO.pups.values()) if (p.ram === 1 && p.team === 0 && !p.gone && !p.dead) HSR.u = p;   // (the town's own ram: its body here is the picture the host tells of)
  }
  if (M && M.net) { M.px = M.x; M.x += clamp(M.nx - M.x, -1.5, 1.5); if (M.st === 'bash') M.bt = (M.bt + 1) % HTWC().ram.every; else if (M.st === 'burn') M.burnT++; }
  // a rift that is awake: who is out of it, the breath before the next of them, and what standing in it does to you
  const R = HS.endg && HS.endg.rift; if (R && R.st === 'on') { if (t % 10 === 0) HEND.wave = [...HCO.pups.values()].filter(p => p.rift && !p.gone && hAlive(p)); if (HEND.pause > 0 && !HEND.wave.length) HEND.pause--; hRiftEats(R); } else if (HEND.wave.length) HEND.wave = [];
  // the gates of the strongholds about you, and the one you stand at (41-castles.js hCastlesTick does as much for the host)
  if (!HC.castles || t % 5) return; let b = null;
  for (const id in HC.castles) {
    const K = HC.castles[id]; if (abs(K.x - u.x) > 1000 || abs((K.yN + K.yS) / 2 - u.y) > 1000) continue; const s = HC.sites[id];
    if (t % 10 === 0) hCastleGates(s, K, HSITE.live[id] || { alarm: 0 }, hLandOf(s), s.kind === 'hold' ? hRivalOf(s) : null);
    if (hAlive(u)) for (const g of [K.gb, K.ib]) if (g && !g.open && (g.own | 0) !== 0 && hBlockNear(u, g, 22)) b = g;
  }
  if (b) u.hack = b; else if (u.hack && u.hack.cz !== undefined) u.hack = null;
}
