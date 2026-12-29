// ============================================================
//  THE JOBS BOARD (brief 5.3, 5.4, 5.10, 5.13, 5.21). Who works where is the player's to say, from TOWN > PEOPLE.
//  Every yard in the order the town fills them (the player moves a yard up or down the list), with its hands and its
//  open places; each of the town's people a row that can be moved to another yard, freed, drafted or followed. One freed
//  stands with the free hands and stays there: the town never puts them to a yard or a post unasked. A newcomer goes
//  where the town needs hands, or to the free hands, as the player sets it. MORE HANDS takes an idle hand the builders
//  can spare, else one from the least needed trade: a workshop standing idle for want of stock, else the yard lowest on
//  the list. The last hands bringing in food or the fire's wood are never taken unasked. While something is going up
//  the builders borrow hands from the bottom of the list, say so, and give them back to their own yard after.
//  Also here: a mark over every building with no hands and a line on the stores page for goods nobody makes (5.4); the
//  town's buildings as a list that opens any card, an eye that follows one of the town, a press near a building's edge
//  that still finds it (5.13); the council's idle line and its time to go, said the same way everywhere (5.10).
//    HS.jobs (saved)  to: 'need' or 'free', where newcomers go; pri: the yards' order; free: who stands free; was: whose
//                     yard is kept for them while they build or wait at the drill yard ('-': the free hands)
//    hAssign          (1-hearth.js) fills the yards in this order, from hands that are neither free nor drafted
//  Numbers: BALANCE_CONFIG.hands
// ============================================================
const HJOB = { pick: null, follow: null, lean: null, leanK: null };   // (pick: whose row of yards to move to is open. follow: who the eye is on. lean: the pointer, held while it is on one building, leanK)
const hJobs = () => HS.jobs || (HS.jobs = { to: BALANCE_CONFIG.hands.to, pri: [] });
// (a town from before the board has no word of it: newcomers go where hands are wanted, as they always did)
function hJobsLoad(S, d) {
  const q = d && d.jobs && typeof d.jobs === 'object' ? d.jobs : null;
  S.jobs = { to: q && (q.to === 'free' || q.to === 'need') ? q.to : BALANCE_CONFIG.hands.to, pri: q && Array.isArray(q.pri) ? q.pri.filter(k => typeof k === 'string' && S.lots[k]).slice(0, 99) : [] };
  for (const f of S.folk) f.met = 1; if (!q) return; const by = new Map(S.folk.map(f => [f.n, f]));   // (those read back are known: only someone new is placed as a newcomer)
  if (Array.isArray(q.free)) for (const n of q.free) { const f = by.get(n); if (f && !f.job) { f.free = 1; f.post = null; } }
  if (q.was && typeof q.was === 'object') for (const n in q.was) { const f = by.get(n), k = q.was[n]; if (f && !f.job && (k === '-' || (typeof k === 'string' && S.lots[k]))) f.was = k; }
  if (Array.isArray(q.draft)) for (const r of q.draft) { const f = Array.isArray(r) && by.get(r[0]); if (f && !f.job) { f.draft = 1; f.draftDay = r[1] | 0; f.free = 0; f.post = null; } }   // (who waits at the drill yard, and since which day: over a reload, and in a friend's game)
}
function hJobsSave() { const S = HS, J = hJobs(), was = {}; for (const f of S.folk) if (f.was && !f.job) was[f.n] = f.was; return { jobs: { to: J.to, pri: J.pri.filter(k => S.lots[k]), free: S.folk.filter(f => f.free && !f.job).map(f => f.n), was, draft: S.folk.filter(f => f.draft && !f.job).map(f => [f.n, f.draftDay | 0]) } }; }

// ---------------- the order, and who can be spared ----------------
// the yards in the order the town fills them: as the player keeps it. A yard new to the list joins its foot (8.1), so
// hands freed from building go first to the yards that were waiting before it; yards new together come in their kind's
// order (food, then what is gathered, then what is made: hWorkKeys), as does a list not yet begun (a new town's, or one
// saved before the board)
function hJobOrder() {
  const J = hJobs(), keys = hWorkKeys(), pri = J.pri.filter(k => keys.includes(k));
  for (const k of keys) if (!pri.includes(k)) pri.push(k);
  J.pri = pri; return pri;
}
// where newcomers go: 'need', where hands are wanted, or 'free'
function hJobTo(id) { const J = hJobs(); if (J.to === id) return; J.to = id; hDirty(); sfx('ui'); hSay('New folk go ' + (id === 'free' ? 'to the free hands.' : 'where hands are wanted.'), '#8ff5e6'); }
// a yard up (d -1) or down the list
function hJobPri(key, d) { const P = hJobOrder(), i = P.indexOf(key), j = i + d; if (i < 0 || j < 0 || j >= P.length) return; P[i] = P[j]; P[j] = key; hAssign(); hDirty(); sfx('ui'); }
const hJobName = key => HS.lots[key] ? hFlowName(HS.lots[key]) : 'yard';
const hJobNames = a => a.length < 2 ? a[0] || '' : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
// the trades that feed the town (food, the fire's wood), and whether these are the last hands bringing one of them in
const hJobFeeds = key => BALANCE_CONFIG.hands.feed.includes(hLotRes(HS.lots[key]));
function hJobLast(key) { const L = HS.lots[key]; if (!L || !hJob(HB[L.k]) || !hJobFeeds(key)) return false; const r = hLotRes(HS.lots[key]); return hJobOrder().filter(k => hLotRes(HS.lots[k]) === r).reduce((a, k) => a + hWorkers(k), 0) <= 1; }
// one of a yard's hands to take: one in the town before one out past the lamps, the last placed first
function hJobHandAt(key) { const F = HS.folk.filter(f => f.job === key); return F.slice().reverse().find(f => !f.out) || F[F.length - 1] || null; }
// the hand the town needs least, from any yard but skip: a workshop standing idle for want of stock first (it makes
// nothing as it is), else the yard lowest on the list. Never the last hands bringing in food or wood
function hJobLeast(skip) {
  const S = HS, P = hJobOrder().filter(k => k !== skip && hWorkers(k) > 0 && !hJobLast(k)), key = P.find(k => S.lots[k].short) || P[P.length - 1];
  return key ? { f: hJobHandAt(key), from: key } : null;
}
// who a DRAFT with no name takes (6-army.js hDraftOne): the least needed hand, else anyone at other work but the last at
// food or wood. (8.2: the drill yard's card has no DRAFT now: TRAIN picks its own hand, 6-army.js hTrainPick, and DRAFT
// is on each person's row in TOWN, PEOPLE; hDraftOne is kept for what still calls it)
function hJobDraftPick() { const q = hJobLeast(null); if (q && q.f) return q.f; const S = HS; return S.folk.filter(f => f.job && !f.out && !f.in && S.lots[f.job] && !hJobLast(f.job)).sort((a, b) => hWorkOrder(S.lots[b.job]) - hWorkOrder(S.lots[a.job]))[0] || null; }
// an idle hand the builders can spare (not drafted): one with no trade before one standing free
function hJobSpare() { const idle = HS.folk.filter(f => !f.job && !f.out && !f.draft); if (idle.length <= hWorkKeep() + hOnCall()) return null; return idle.find(f => !f.free && !f.post && !f.was) || idle.find(f => !f.free && !f.was) || idle.find(f => !f.was) || null; }
// a yard at the most hands it can take, said as its card and the board say it
function hJobCapWord(L) {
  const n = hHands(L), N = hNext(L), m = N && N.slots ? N.slots + (hTech('guilds') ? 1 : 0) : 0;
  return n + ' of ' + n + ': the most ' + (N ? 'at this level' + (m > n ? ' (RAISE for ' + m + ')' : '') : 'there can be');
}
// who MORE HANDS would bring to a yard: { f, from } (from: the yard they leave, or null), or { why }
function hJobMoreFrom(key) {
  const L = HS.lots[key]; if (!L) return { why: 'it is gone' }; if (hWorkers(key) >= hHands(L)) return { why: hJobCapWord(L) };
  const f = hJobSpare(); if (f) return { f, from: null };
  const q = hJobLeast(key); if (q && q.f) return q;
  return { why: HS.folk.some(g => g.job && g.job !== key) ? 'nobody to spare: the last hands at food and wood are kept. MOVE one yourself' : 'nobody to take: raise a home, and more come' };
}
function hJobMoreTip(key) {
  const q = hJobMoreFrom(key); if (!q.f) return [[q.why, HUI.bad]];
  return [[q.from ? q.f.n + ' leaves the ' + hJobName(q.from) + ': the least needed now' : q.f.n + (q.f.free ? ' comes from the free hands' : ' comes: no trade yet'), HUI.paper]];
}
// why a yard's open places stand empty, in a few words (8.1: what the free hands are building, or whose hand + would take)
function hJobOpenWhy(key) {
  const L = HS.lots[key], n = hWorkers(key), keep = hWorkKeep(), idle = HS.folk.filter(f => !f.job && !f.out && !f.draft);
  if (hWant(L) <= n) return 'left empty: + fills it';
  const q = hJobMoreFrom(key), plus = q.f && q.from ? ' (+ takes one from the ' + hJobName(q.from) + ')' : '';
  if (keep && idle.length <= keep) return (idle.length > 1 ? 'the free hands are' : idle.length ? 'the free hand is' : 'the builders are') + ' building ' + hJobBuilding() + ' first' + plus;
  const oc = hOnCall(); if (oc && idle.length <= keep + oc) return (oc === 1 ? 'one hand is' : oc + ' hands are') + ' kept on call for the ' + hNm('barracks', 1).toLowerCase() + plus;   // (8.2: the call to arms, 6-army.js hOnCall)
  if (idle.some(f => f.free)) return 'the free hands wait for you: + or MOVE';
  if (!idle.length) return 'nobody is idle' + (plus || (q.f ? ' (+ brings one)' : ': ' + q.why));
  return hJobs().to === 'free' ? 'newcomers stand free: + takes one' : 'the next newcomer goes here';
}
// what the builders are at, named while it is two things or one ('the tent and the field'), else counted
function hJobBuilding() { const q = hSites(); return q.length && q.length <= 2 ? hNamesSaid(q) : q.length ? q.length + ' buildings' : 'what is laid out'; }
// the builders, as the board's head says them: 'building: 2 (the tent, the field)'
function hJobBuildWords(names) { const kp = hWorkKeep(), q = hSites(); return 'building: ' + kp + (names && q.length ? ' (' + [...new Set(q.map(k => 'the ' + hNext(HS.lots[k]).n.toLowerCase()))].join(', ') + ')' : ''); }

// ---------------- the town's own placing (1-hearth.js hAssign) ----------------
// someone new, or someone whose yard has gone: where the player sends newcomers
function hJobNew(f) { f.was = null; f.free = hJobs().to === 'free' ? 1 : 0; }
// anyone the town has not placed before (come in from the road, back from a raid, a soldier laid down arms): a newcomer
function hJobMeet(F) { for (const f of F) if (!f.met) { f.met = 1; if (!f.job && !f.post) hJobNew(f); } }
// fewer hands asked for at a yard, by the player: the one let go stands free
function hJobLetGo(f, said) { const k = f.job; if (k) hFolkFree(f); if (f.post) hPostFree(f); f.free = 1; f.draft = 0; f.was = null; if (said) hSay(f.n + ' leaves the ' + (k ? hJobName(k) : 'drill yard') + ' and stands free.', '#8ff5e6'); }
// those the builders borrowed, and a draft that lapsed, go back first: to their own yard while it has a place, else to
// the free hands they came from; one whose yard has gone, or been filled, goes where newcomers go
function hJobHome(keep) {
  const F = HS.folk, back = {};
  for (const f of F) {
    if (!f.was || f.job || f.out || f.draft) continue; if (f.was === '-') { f.was = null; f.free = 1; continue; }
    const L = HS.lots[f.was]; if (!L || L.lv < 1 || !hJob(HB[L.k]) || hWorkers(f.was) >= hWant(L)) { hJobNew(f); continue; }
    if (F.filter(q => !q.job && !q.out && !q.draft).length <= keep) continue;   // (still wanted where something is going up)
    if (f.post) hPostFree(f); f.job = f.was; f.was = null; f.free = 0; f.st = 'start'; f.t = 0; (back[f.job] = back[f.job] || []).push(f.n);
  }
  for (const k in back) hSay(hJobNames(back[k]) + (back[k].length > 1 ? ' go' : ' goes') + ' back to the ' + hJobName(k) + '.', '#8ff5e6');
}
// while something is going up, so many are kept from their trades to build it: the yards lowest on the list give theirs
// up first, never the last hands at food or wood, and each is told and goes back to their own yard after (5.4)
function hJobKeep(keep) {
  const F = HS.folk, idle = () => F.filter(q => !q.job && !q.out).length; if (idle() >= keep) return; const P = hJobOrder(), took = {};
  for (let i = P.length - 1; i >= 0 && idle() < keep; i--) { const key = P[i]; while (idle() < keep && !hJobLast(key)) { const f = HS.folk.find(q => q.job === key && !q.out); if (!f) break; hFolkFree(f); f.was = key; (took[key] = took[key] || []).push(f.n); } }
  for (const k in took) hSay(hJobNames(took[k]) + (took[k].length > 1 ? ' leave' : ' leaves') + ' the ' + hJobName(k) + ' to build, and ' + (took[k].length > 1 ? 'go' : 'goes') + ' back to it when the work is done.', '#ffd9a0');
}

// ---------------- what the player does ----------------
// someone to a yard, off whatever they were at, and the feed told who, and from where
function hJobPut(f, key, from) {
  const L = HS.lots[key], free = !!f.free; if (f.job) hFolkFree(f); if (f.post) hPostFree(f);
  f.free = 0; f.draft = 0; f.was = null; f.job = key; f.st = 'start'; f.t = 0; L.w = clamp(max(hWant(L), hWorkers(key)), 0, hHands(L));
  hSay(f.n + (from ? ' leaves the ' + hJobName(from) + ' for the ' : free ? ', a free hand, goes to the ' : ' goes to the ') + hJobName(key) + '.', '#8ff5e6');
}
// MORE HANDS: one more, at once
function hJobMore(key) {
  const q = hJobMoreFrom(key); if (!q.f) { sfx('deny'); return false; }
  hJobPut(q.f, key, q.from); hAssign(); hDirty(); sfx('ui'); return true;
}
// FEWER HANDS: one of them stands free, and the yard is not filled again unasked
function hJobFewer(key) {
  const L = HS.lots[key], f = hJobHandAt(key); if (!L) return; L.w = max(0, (f ? hWorkers(key) : hWant(L)) - 1);
  if (f) hJobLetGo(f, true); hAssign(); hDirty(); sfx('ui');
}
// this one to that yard
function hJobSend(f, key) {
  const L = HS.lots[key]; if (!L || f.job === key || hWorkers(key) >= hHands(L)) { sfx('deny'); return false; }
  HJOB.pick = null; hJobPut(f, key, f.job); hAssign(); hDirty(); sfx('ui'); return true;
}
// this one stands free (off a yard, a post, or the drill yard)
function hJobFreeOne(f) {
  const k = f.job; if (k && HS.lots[k]) HS.lots[k].w = max(0, hWorkers(k) - 1);
  if (!k && !f.post && !f.draft) { f.free = 1; f.was = null; hSay(f.n + ' stands with the free hands.', '#8ff5e6'); }
  else if (!k && f.post) { const p = HS.lots[f.post]; hJobLetGo(f, false); hSay(f.n + ' leaves the ' + (p ? hFlowName(p) : 'post') + ' and stands free.', '#8ff5e6'); }
  else hJobLetGo(f, true);
  HJOB.pick = null; hAssign(); hDirty(); sfx('ui');
}
// one standing free, given back to the town to place where hands are wanted
function hJobNeed(f) { f.free = 0; f.was = null; HJOB.pick = null; hAssign(); hDirty(); sfx('ui'); hSay(f.n + (f.job ? ' goes to the ' + hJobName(f.job) + '.' : ' waits for a place.'), '#8ff5e6'); }
// drafted: off their work to wait at the drill yard for TRAIN, and back to it the next day if not trained (2.13)
function hJobDraftWhy(f) {
  if (!hKindOn('barracks')) return 'no drill yard to wait at'; if (f && f.draft) return 'drafted already'; if (f && f.out) return 'out past the lamps';
  return HS.army.length + HS.folk.filter(q => q.draft).length >= hArmyCap() ? hArmyFull() : '';
}
function hJobDraft(f) {
  if (hJobDraftWhy(f)) { sfx('deny'); return false; } const from = f.job, free = !!f.free;
  if (from) hFolkFree(f); if (f.post) hPostFree(f); f.free = 0; f.was = from || (free ? '-' : null); f.draft = 1; f.draftDay = hTownDay(); HJOB.pick = null;
  hSay(f.n + (from ? ' leaves the ' + hJobName(from) + ' and' : '') + ' waits at the drill yard. TRAIN them there, or they go back ' + (from ? 'to the ' + hJobName(from) : free ? 'to the free hands' : 'to the town') + ' tomorrow.', '#8ff5e6');
  hAssign(); hDirty(); sfx('ui'); return true;
}
// a building's card, opened from a list (the ledger shuts so that it can be seen)
function hJobCard(key) { if (!key) return; closeUI(); TOWN.place = null; TOWN.sel = key; TOWN.razeAsk = null; HJOB.pick = null; sfx('ui'); }

// ---------------- the eye that follows one of the town ----------------
function hJobFollow(f) {
  const u = HU.cmd; if (HJOB.follow && HJOB.follow.n === f.n) { HJOB.follow = null; sfx('ui'); return; } if (!u || f.out || f.in) { sfx('deny'); return; }
  HJOB.follow = { n: f.n, ux: u.x, uy: u.y }; closeUI(); TOWN.sel = null; sfx('ui');
}
// (14-view.js hCamStep) the view on them instead of the warden, until the warden walks off, a foe comes near, or they go
// in or out past the lamps. Says whether it led the view
function hFollowCam() {
  const F = HJOB.follow, u = HU.cmd, C = BALANCE_CONFIG.hands.follow; if (!F || !u || !HS) return false; const f = HS.folk.find(q => q.n === F.n);
  if (!f || f.out || f.in || HWD.danger || HWD.fall > 0 || hypot(u.x - F.ux, u.y - F.uy) > C.stop) { HJOB.follow = null; return false; }
  TOWN.camX += (f.x - TOWN.camX) * C.ease; TOWN.camY += (f.y - 12 - TOWN.camY) * C.ease; return true;   // (6.2: a tick at a time, on the game's clock: 82-camera.js hCamTick)
}
// (8-panels.js) who the eye is on, at the top of the screen, and the way to let go
function hFollowHud(c, uw) {
  const F = HJOB.follow, f = F && HS.folk.find(q => q.n === F.n); if (!f) return; const d = hFolkDoing(f), s = 'FOLLOWING ' + f.n.toUpperCase() + ': ' + d[1], bw = 34, w = min(uw - 16, textW(s) + bw + 22), x = round((uw - w) / 2), y = 28;
  hPlate(c, x, y, w, 15, 'glass'); hit(x, y, w, 15, () => { }); c.drawImage(HUI_IC.eye, x + 4, y + 4); drawText(c, fitText(s, w - bw - 22), x + 14, y + 4, HUI.paper);
  hBtn(c, x + w - bw - 3, y + 2, bw, 11, 'STOP', () => { HJOB.follow = null; sfx('ui'); }, { tag: 'btn:stop following', tip: [['STOP FOLLOWING', HUI.gold, HUI_IC.eye], ['the view goes back to you. walking off does the same', HUI.dim]] });
}

// ---------------- buildings with nobody at them (5.4) ----------------
// over every yard and workshop with no hands: a mark at the top of it
function hJobMarks(c) {
  const S = HS; if (!S || TOWN.cmdv) return; const x0 = TOWN.vl - 40, x1 = TOWN.vl + TOWN.vw + 40, y0 = TOWN.vt - 20, y1 = TOWN.vt + TOWN.vh + 60;
  for (const key of hJobOrder()) {
    const L = S.lots[key]; if (L.fire || hWorkers(key)) continue; const r = hLotRect(key); if (r[0] > x1 || r[0] + r[2] < x0 || r[1] > y1 || r[1] + r[3] < y0) continue;
    const s = 'UNWORKED', w = textW(s) + 14, x = round(r[0] + r[2] / 2 - w / 2), y = round(r[1]) - 6, b = (TOWN.t >> 5) & 1;
    c.fillStyle = '#120d1f'; c.fillRect(x - 1, y - 1, w + 2, 11); c.fillStyle = b ? '#5a1f24' : '#4a1a1f'; c.fillRect(x, y, w, 9); c.fillStyle = 'rgba(255,154,138,.35)'; c.fillRect(x, y, w, 1);
    c.drawImage(HICON.folk, x + 2, y + 1); textS(c, s, x + 11, y + 1, '#ff9a8a');
  }
}
// the kinds of goods with yards that make them and nobody at any: [res, keys]
function hJobUnworked() { const by = {}; for (const k of hJobOrder()) { const r = hLotRes(HS.lots[k]); (by[r] = by[r] || []).push(k); } return Object.keys(by).filter(r => by[r].every(k => !hWorkers(k))).map(r => [r, by[r]]); }
// (21-economy.js hBookStores) under the stores: 'stone: no one at the stonecutters' yard', each a way to the board.
// Returns where the next line would go
function hJobStoreLines(c, x, y, w, bot) {
  let ly = y; for (const [r, keys] of hJobUnworked()) {
    const s = r + ': no one at the ' + hJobName(keys[0]) + (keys.length > 1 ? ' or the others' : ''), L = wrapText(s, w - 15), h = 2 + L.length * 9; if (ly + h - 1 > bot) break; const hv = inR(x, ly - 1, w, h);
    if (hv) { c.fillStyle = 'rgba(226,72,59,.12)'; c.fillRect(x, ly - 1, w, h); } c.drawImage(HICON[r], x + 2, ly); L.forEach((l, i) => drawText(c, l, x + 13, ly + 1 + i * 9, HUI.bad));
    if (hv) TOWN.tip = [[r.toUpperCase() + ': NOBODY AT WORK', HUI.bad, HICON[r]], ['no ' + r + ' comes in while nobody works the ' + hJobName(keys[0]), HUI.paper], [(mobileDevice ? 'touch' : 'click') + ': the jobs board, in TOWN > PEOPLE', HUI.mute]];
    hit(x, ly - 1, w, h, () => hLedger('town', 'people'), false, 'btn:unworked ' + r); ly += h;
  }
  return ly;
}

// ---------------- the board (35-ledger.js hTownPeople draws the town's line over it) ----------------
// the rows, top to bottom: a red line for each trade that feeds the town with nobody at it; each yard in the list's
// order, its people and its open places; then those drafted, the free hands, and the rest. Under one whose MOVE is
// open, the yards they could go to, as many rows of buttons as it takes in w
function hJobRows(w) {
  const S = HS, out = [], P = hJobOrder();
  const man = f => { out.push({ k: 'man', f }); if (HJOB.pick !== f.n) return; const D = hJobDests(f), room = w - 44; let row = [], rw = 0; for (const g of D) { const bw = hJobDestW(g); if (row.length && rw + bw > room) { out.push({ k: 'pick', f, g: row }); row = []; rw = 0; } row.push(g); rw += bw + 3; } out.push({ k: 'pick', f, g: row }); };
  for (const r of BALANCE_CONFIG.hands.feed) { const ks = P.filter(k => hLotRes(S.lots[k]) === r); if (ks.length && ks.every(k => !hWorkers(k))) out.push({ k: 'red', r, key: ks[0] }); }
  P.forEach((key, i) => { const F = S.folk.filter(f => f.job === key); out.push({ k: 'yard', key, i, of: P.length }); F.forEach(man); for (let j = F.length; j < hHands(S.lots[key]); j++) out.push({ k: 'open', key, j }); });
  const grp = (t, sub, F) => { if (!F.length) return; out.push({ k: 'head', t, sub, n: F.length }); F.forEach(man); };
  grp('AT THE DRILL YARD', 'drafted: TRAIN them there, or they go back tomorrow', S.folk.filter(f => !f.job && f.draft));
  grp('FREE HANDS', 'they stay free until you move them', S.folk.filter(f => !f.job && !f.draft && f.free));
  grp('NO YARD', 'at a post, building, or waiting for a place', S.folk.filter(f => !f.job && !f.draft && !f.free));
  return out;
}
// where someone could go: each yard with an open place, and, for one standing free, the town's own choosing
function hJobDests(f) { const out = hJobOrder().filter(k => k !== f.job && hWorkers(k) < hHands(HS.lots[k])).map(key => ({ key })); if (f.free) out.push({ need: 1 }); return out; }
const hJobDestW = g => g.need ? textW('WHERE NEEDED') + 12 : min(96, textW(hJobName(g.key)) + 22);
// up and down, as small marks on the list's buttons
function hJobArrow(d) { return hUiCache('jobArrow' + d, () => { const [cv, g] = mk(5, 3); g.fillStyle = HUI.paper; for (let j = 0; j < 3; j++) { const r = d < 0 ? j : 2 - j; g.fillRect(2 - r, j, 1 + r * 2, 1); } return cv; }); }
function hJobsBoard(c, x, y, w, h) {
  const S = HS, J = hJobs(); hPlate(c, x, y, w, h, 'inset');
  // (where newcomers go)
  { const lab = 'NEW FOLK GO TO', ty = y + 4; drawText(c, lab, x + 6, ty + 2, HUI.dim); let bx = x + 12 + textW(lab);
    for (const [id, n, d] of [['need', 'WHERE NEEDED', 'to the first yard on the list with an open place, as the town always did'], ['free', 'FREE HANDS', 'they stand with the free hands until you move them']]) { const bw = textW(n) + 12; hBtn(c, bx, ty, bw, 11, n, () => hJobTo(id), { on: J.to === id, tag: 'btn:job new ' + id, tip: [['NEW FOLK GO TO: ' + n, HUI.gold, HICON.folk], [d, HUI.dim]] }); bx += bw + 3; }
    // (8.1: who is building, and what; 8.2: and the hand kept on call for the drill yard, if there is room for it after the
    // names of what is building; a short card's reason says it too: hJobOpenWhy)
    const kp = hWorkKeep(), oc = hOnCall(), call = oc ? oc + ' on call for the ' + hNm('barracks', 1).toLowerCase() : '', fits = s => bx + 8 + textW(s) < x + w - 4;
    const s = (kp ? [hJobBuildWords(true) + (call ? ', ' + call : ''), hJobBuildWords(true), hJobBuildWords(false) + (call ? ', ' + call : ''), hJobBuildWords(false)] : [call || 'the top of the list is filled first']).find(fits);
    if (s) drawText(c, s, x + w - 6 - textW(s), ty + 2, kp || oc ? HUI.sky : HUI.mute); }
  const ly0 = y + 20, rh = 12, rows = hJobRows(w), fit = max(1, floor((y + h - 3 - ly0) / rh)), more = rows.length > fit, vis = more ? fit - 1 : fit;
  pscroller({ x, y: ly0 - 2, w, h: vis * rh }, rows.length, vis); const top = UI.scroll;
  if (!rows.length) wrapText('Nobody yet. Light the fire, raise a roof, keep a little food by: someone on the road will see it.', w - 24).forEach((l, i) => drawText(c, l, x + 8, ly0 + i * 10, HUI.paper));
  rows.slice(top, top + vis).forEach((R, i) => hJobRow(c, R, x + 2, ly0 + i * rh, w - 4));
  if (more) drawText(c, (top + 1) + ' to ' + min(rows.length, top + vis) + ' of ' + rows.length + '  (' + pwheel() + ')', x + 6, y + h - 11, HUI.mute);
}
function hJobRow(c, R, x, y, w) {
  const S = HS, rh = 12;
  if (R.k === 'red') {   // (a trade that feeds the town, with nobody at it)
    c.fillStyle = 'rgba(226,72,59,.2)'; c.fillRect(x, y - 2, w, rh); c.fillStyle = '#e2483b'; c.fillRect(x, y - 2, 2, rh); c.drawImage(HICON[R.r], x + 5, y - 1);
    const s = R.r === 'food' ? 'NOBODY BRINGS IN FOOD: the town will go hungry' : R.r === 'wood' ? 'NOBODY CUTS WOOD: the fire will burn down' : 'NOBODY BRINGS IN ' + R.r.toUpperCase();
    drawText(c, fitText(s, w - 20), x + 16, y, '#ff9a8a'); if (inR(x, y - 2, w, rh)) TOWN.tip = [[s.split(':')[0], HUI.bad, HICON[R.r]], ['no hands at the ' + hJobName(R.key) + ': + on its row, or MOVE someone to it', HUI.paper]]; return;
  }
  if (R.k === 'head') { c.fillStyle = 'rgba(143,245,230,.06)'; c.fillRect(x, y - 2, w, rh); const s = R.t + ' ' + R.n; textS(c, s, x + 4, y, '#8ff5e6'); drawText(c, fitText(R.sub, w - 14 - textW(s)), x + 12 + textW(s), y, HUI.mute); return; }
  if (R.k === 'yard') {
    const L = S.lots[R.key], n = hWorkers(R.key), hands = hHands(L), r = hLotRes(L), nm = hJobName(R.key).toUpperCase(), q = hJobMoreFrom(R.key), red = !n && hJobFeeds(R.key);
    c.fillStyle = red ? 'rgba(226,72,59,.14)' : 'rgba(255,211,90,.07)'; c.fillRect(x, y - 2, w, rh); c.fillStyle = HUI.br[2]; c.fillRect(x, y + rh - 3, w, 1);
    hBtn(c, x + 1, y - 1, 9, 9, '', () => hJobPri(R.key, -1), { off: R.i <= 0, icon: hJobArrow(-1), tag: 'btn:job up ' + R.key, tip: [['UP THE LIST', HUI.gold], ['the town fills the yards from the top down, and takes for building and MORE HANDS from the bottom up', HUI.dim]] });
    hBtn(c, x + 11, y - 1, 9, 9, '', () => hJobPri(R.key, 1), { off: R.i >= R.of - 1, icon: hJobArrow(1), tag: 'btn:job down ' + R.key, tip: [['DOWN THE LIST', HUI.gold], ['lower on the list: filled later, and the first to give a hand up', HUI.dim]] });
    c.drawImage(HICON[r], x + 24, y - 1); const nx = x + 35, room = w - 70; textS(c, fitText(nm, min(room * .55, 130)), nx, y, HUI.gold); let sx = nx + min(textW(nm), min(room * .55, 130)) + 6;
    sx += hPips(c, sx, y + 2, hands, n, HUI.sky, { s: 4, gap: 2 }) + 5; const st = n >= hands ? hJobCapWord(L) : n + ' of ' + hands + (n ? ' hands' : ' hands: UNWORKED'); drawText(c, fitText(st, x + w - 34 - sx), sx, y, n >= hands ? HUI.dim : n ? HUI.text : HUI.bad);
    hBtn(c, x + w - 30, y - 2, 13, 11, '-', () => hJobFewer(R.key), { off: !n && hWant(L) <= 0, why: 'nobody here to free', tag: 'btn:job less ' + R.key, tip: [['FEWER HANDS', HUI.gold], [n ? hJobHandAt(R.key).n + ' stands free, and stays free until you move them' : 'the town leaves its places empty', HUI.dim]] });
    hBtn(c, x + w - 15, y - 2, 13, 11, '+', () => hJobMore(R.key), { off: !q.f, why: q.why, tag: 'btn:job more ' + R.key, tip: [['MORE HANDS', HUI.gold], ...hJobMoreTip(R.key)] });
    return;
  }
  if (R.k === 'open') {
    const q = hJobMoreFrom(R.key), s = 'an open place: ' + hJobOpenWhy(R.key); c.fillStyle = 'rgba(255,236,200,.18)'; c.fillRect(x + 14, y + 3, 4, 1);
    drawText(c, fitText(s, w - 60), x + 23, y, HUI.mute); if (!q.f) return;
    hBtn(c, x + w - 32, y - 2, 30, 11, 'FILL', () => hJobMore(R.key), { tag: 'btn:job fill ' + R.key + ' ' + R.j, tip: [['FILL THIS PLACE', HUI.gold], ...hJobMoreTip(R.key)] }); return;
  }
  if (R.k === 'pick') {   // (the yards someone could go to: a press sends them)
    drawText(c, 'to', x + 24, y, HUI.mute); let bx = x + 30 + textW('to'); if (!R.g.length) { drawText(c, fitText('every yard is full: RAISE one, or build another', x + w - bx), bx, y, HUI.mute); return; }
    for (const g of R.g) {
      const bw = hJobDestW(g); if (g.need) hBtn(c, bx, y - 2, bw, 11, 'WHERE NEEDED', () => hJobNeed(R.f), { tag: 'btn:job to need ' + R.f.n, tip: [['WHERE NEEDED', HUI.gold], ['back to the town to place: the first yard on the list with an open place', HUI.dim]] });
      else { const L = S.lots[g.key]; hBtn(c, bx, y - 2, bw, 11, hJobName(g.key), () => hJobSend(R.f, g.key), { icon: HICON[hLotRes(L)], left: 1, tag: 'btn:job to ' + g.key + ' ' + R.f.n, tip: [['TO THE ' + hJobName(g.key).toUpperCase(), HUI.gold, HICON[hLotRes(L)]], [hWorkers(g.key) + ' of ' + hHands(L) + ' hands there now', HUI.dim]] }); }
      bx += bw + 3;
    }
    return;
  }
  // (one of the town: their name, what they are doing, and what can be done with them)
  const f = R.f, d = hFolkDoing(f), ix = x + (f.job ? 14 : 4), open = HJOB.pick === f.n, bar = !!hKindOn('barracks'); let bx = x + w;
  if (open) { c.fillStyle = 'rgba(255,211,90,.08)'; c.fillRect(x, y - 2, w, rh); }
  c.drawImage(HICON.folk, ix, y - 1); c.fillStyle = HMOOD_COL[hMoodOf(f)]; c.fillRect(ix + 7, y + 5, 2, 2); drawText(c, f.n, ix + 11, y, HUI.gold);   // (a pip in the colour of their mood)
  const btn = (lab, fn, o) => { const bw = lab ? textW(lab) + 10 : 13; bx -= bw; hBtn(c, bx, y - 2, bw, 11, lab, fn, o); bx -= 2; };
  btn('', () => hJobFollow(f), { icon: HUI_IC.eye, on: !!HJOB.follow && HJOB.follow.n === f.n, off: !!(f.out || f.in), why: f.out ? 'out past the lamps' : 'indoors', tag: 'btn:job follow ' + f.n, tip: [['FOLLOW ' + f.n.toUpperCase(), HUI.gold, HUI_IC.eye], ['the view goes with them until you walk off', HUI.dim]] });
  if (f.draft) btn('TRAIN', () => hJobCard(hKindOn('barracks')), { main: 1, tag: 'btn:job train ' + f.n, tip: [['TO THE DRILL YARD', HUI.gold, HUI_IC.sword], ['its card: TRAIN takes the drafted first', HUI.dim]] });
  else if (bar) { const why = hJobDraftWhy(f); btn('DRAFT', () => hJobDraft(f), { off: !!why, why, tag: 'btn:job draft ' + f.n, tip: [['DRAFT ' + f.n.toUpperCase(), HUI.gold, HUI_IC.sword], ['off their work to wait at the drill yard for TRAIN. not trained by tomorrow, they go back to it', HUI.dim]] }); }
  if (!f.free || f.draft) btn('FREE', () => hJobFreeOne(f), { tag: 'btn:job free ' + f.n, tip: [['FREE ' + f.n.toUpperCase(), HUI.gold], ['they stand with the free hands, and stay there until you move them', HUI.dim]] });
  btn('MOVE', () => { HJOB.pick = open ? null : f.n; sfx('ui'); }, { on: open, tag: 'btn:job move ' + f.n, tip: [['MOVE ' + f.n.toUpperCase(), HUI.gold], ['to another yard: choose it on the row below', HUI.dim]] });
  const tx = ix + 15 + max(48, textW(f.n)), say = f.job ? d[1] : d[0] + ': ' + d[1]; if (bx - 4 > tx + 12) drawText(c, fitText(say, bx - 4 - tx), tx, y, f.job || f.post ? HUI.dim : HUI.mute);
  if (inR(x, y - 2, bx - x, rh)) TOWN.tip = hFolkTip(f);
}

// ---------------- TOWN > BUILDINGS: every building, a row each, that opens its card (5.13) ----------------
function hJobHouses() { const ks = Object.keys(HB), S = HS; return ['0p', ...Object.keys(S.lots).filter(k => S.lots[k].lv > 0 || S.lots[k].up).sort((a, b) => ks.indexOf(S.lots[a].k) - ks.indexOf(S.lots[b].k) || hLotAt(a)[0] - hLotAt(b)[0])]; }
// what is to be said of one in a line, and in what colour
function hJobHouseWord(key) {
  const S = HS, L = S.lots[key]; if (key === '0p') return [S.fire ? hFireLad().toLowerCase() : 'cold: wood would wake it', S.fire ? HUI.dim : HUI.bad];
  if (L.fire) return ['ON FIRE', HUI.bad]; if (L.up) return [(L.lv ? 'raised to level ' + (L.lv + 1) : 'going up') + ': ' + round(L.b * 100) + '%', HUI.sky];
  const lv = 'level ' + L.lv + ' of ' + HB[L.k].lv.length; if (!hJob(HB[L.k])) return [lv, HUI.dim]; const n = hWorkers(key), m = hHands(L);
  return [lv + ', ' + n + ' of ' + m + ' hands' + (n ? '' : ': unworked'), n ? HUI.dim : HUI.bad, n ? '' : lv + ': unworked'];   // (the third: said shorter, where its row is too narrow for the whole of it)
}
function hLedBuildings(c, x, y, w, h) {
  const qh = hQuiet(c, (mobileDevice ? 'touch' : 'click') + ' one for its card: its hands, raising it, taking it down', x + 2, y, w - 4, HUI.dim, 11);
  const S = HS, keys = hJobHouses(), cols = w >= 420 ? 2 : 1, cw = floor((w - (cols - 1) * 4) / cols), rh = 18, rows = ceil(keys.length / cols), fit = max(1, floor((h - qh - 1) / rh)), more = rows > fit, vis = more ? fit - 1 : fit;
  pscroller({ x, y: y + qh, w, h: vis * rh }, rows, vis); const top = UI.scroll;
  keys.slice(top * cols, (top + vis) * cols).forEach((key, i) => {
    const bx = x + (i % cols) * (cw + 4), by = y + qh + floor(i / cols) * rh, L = S.lots[key], hv = inR(bx, by, cw, rh - 2), [s0, col, sh] = hJobHouseWord(key), s = sh && textW(s0) > cw - 34 ? sh : s0, nm = key === '0p' ? 'THE HEARTH' : L.up && !L.lv ? HB[L.k].lv[0].n : hDef(L).n;
    hRow(c, bx, by, cw, rh - 2, hv ? 1 : 0);
    hThumb(c, key === '0p' ? hHearthSpr() : hearthSprite(L.k, max(1, L.lv + (L.up ? 1 : 0)), L.seed), bx + 2, by + 1, 24, rh - 4);
    textS(c, fitText(nm, cw - 34), bx + 30, by + 1, HUI.gold); drawText(c, fitText(s, cw - 34), bx + 30, by + 9, col);
    if (hv) TOWN.tip = key === '0p' ? [['THE HEARTH', HUI.ember, HUI_IC.fire], [s, HUI.dim], ['its card: raising it, and what it needs', HUI.mute]] : [...hLotTip(key, L), ['its card: ' + (hJob(HB[L.k]) ? 'its hands, ' : '') + 'raising it, taking it down', HUI.mute]];
    hit(bx, by, cw, rh - 2, () => hJobCard(key), false, 'btn:card ' + key, nm);
  });
  if (more) drawText(c, (top + 1) + ' to ' + min(rows, top + vis) + ' of ' + rows + '  (' + pwheel() + ')', x + 4, y + h - 10, HUI.mute);
}

// (8-panels.js hCardLot) a building's picture on its card, standing on a strip of ground under the evening sky: a low one
// (a pit, a row of crops) is a scene in its frame rather than a small thing at the foot of an empty box (5.13). Twice
// its size where that fits
function hCardPic(c, s, x, y, w, h) {
  const g = 9, by = y + h - g, k = s.w * 2 <= w && s.h * 2 <= by - y ? 2 : 1, dw = s.w * k, dh = s.h * k, mid = y + round((by - y) * .55);
  c.fillStyle = '#1b1828'; c.fillRect(x, y, w, mid - y); c.fillStyle = '#272236'; c.fillRect(x, mid, w, by - mid);
  c.fillStyle = '#2f3b24'; c.fillRect(x, by, w, g); c.fillStyle = '#4a5a32'; c.fillRect(x, by, w, 1); c.fillStyle = '#243019'; c.fillRect(x, by + 4, w, g - 4);
  if (dw > w || dh > by - y + 3) hThumb(c, s, x, y, w, by - y + 3); else c.drawImage(s.cv, round(x + (w - dw) / 2), by + 3 - dh, dw, dh);
}

// ---------------- a press on the world that finds the building meant (5.13) ----------------
// the town is home while the warden stands anywhere on its ground (a field may lie well south of the road)
const hJobOnGround = u => !!u && (hAtHome(u.x) && u.y > HPLAN.top - 40 && u.y < HPLAN.bot + 40 || hOnClaim(u.x, u.y, 40));
// (8.8) where the pointer finds a building: on the town's ground, or within view.lots.land of its land (the trees at its
// edge, a building out by a border brazier)
const hJobOnLand = u => hJobOnGround(u) || (!!u && !!HS.fire && hOnClaim(u.x, u.y, BALANCE_CONFIG.view.lots.land));
// what is under the pointer: as hPlanAt has it, else a building a few pixels off, or whose ground in front is its own
// (the drill yard's straw men)
function hJobPlanAt(x, y) {
  const k = hPlanAt(x, y); if (k) return k; const C = BALANCE_CONFIG.hands, u = HU.cmd; let best = null, bd = 1e9;
  if (u && Math.hypot(x - u.x, y - (u.y - 8)) < C.self) return null;   // (a press on the warden is a blow, never a building's fringe)
  for (const key in HS.lots) { const r = hLotRect(key), fr = C.front[HS.lots[key].k] || 0, dx = max(r[0] - x, 0, x - (r[0] + r[2])), dy = max(r[1] - y, 0, y - (r[1] + r[3] + fr)), d = dx + dy; if (d <= C.pick && d < bd) { bd = d; best = key; } }
  return best;
}
// the pointer the view leans after: held still while it is on a building, so the building holds still under it (taken
// afresh on each building it comes to)
function hLeanPt() { const k = TOWN.hoverKey; if (!BALANCE_CONFIG.hands.lean || !k || !HJOB.lean || HJOB.leanK !== k) { HJOB.lean = [mouse.x, mouse.y]; HJOB.leanK = k; } return HJOB.lean; }

// ---------------- the council, said one way everywhere (5.10) ----------------
// the council's idle line, on its card and on UPGRADES alike: how many things it could learn now; or, when only the
// store stands in the way, the cheapest of them and what it lacks ('(30 wood, you have 7)'; of two, '(30 wood, 6 iron;
// you have 7, 2)'); or what else stands in the way. [line, colour, the line without the numbers: QUESTS has two short
// lines for it, and leads to UPGRADES]
function hCouncilIdle() {
  const can = HTECH.filter(T => !hResearchWhy(T)); if (can.length) { const s = can.length === 1 ? 'one thing it could learn now: ' + can[0].n : can.length + ' things it could learn now: choose one'; return [s, HUI.good, s]; }
  const sum = T => HCOST.reduce((a, r, k) => a + ((T.c && T.c[k]) | 0), 0), cost = HTECH.filter(T => /^not enough /.test(hResearchWhy(T))).sort((a, b) => sum(a) - sum(b));
  if (cost.length) {
    const T = cost[0], lack = HCOST.map((r, k) => [r, (T.c && T.c[k]) | 0]).filter(([r, n]) => n > HS.stock[r]), s = 'nothing you can afford: the cheapest is ' + T.n;
    const why = lack.length === 1 ? lack[0][1] + ' ' + lack[0][0] + ', you have ' + floor(HS.stock[lack[0][0]]) : lack.map(([r, n]) => hResN(n, r)).join(', ') + '; you have ' + lack.map(([r]) => floor(HS.stock[r])).join(', ');
    return [s + ' (' + why + ')', HUI.bad, s];
  }
  const T = HTECH.filter(q => !hTech(q.id)).sort((a, b) => a.tier - b.tier)[0], s = T ? 'nothing it can learn yet: ' + T.n + ' ' + hResearchWhy(T) : 'it has learned all there is'; return [s, HUI.mute, s];
}
// how long something has to go, as the day says it: 'done before dusk', 'done tomorrow', 'done in 3 days' (never in hours)
const hDoneWord = d => d < .02 ? 'nearly done' : 'done ' + hWhenWord(d);
