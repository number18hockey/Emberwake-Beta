// ============================================================================
//  WHAT THE TOWN IS ASKED: a rider from another warden puts their question to the town, and in a shared town that is
//  everybody in it. The card stands in every game at once, in each as soon as its own screen is free for one, and whoever
//  answers first answers for the town. What comes of it is said in every game. A champion's challenge goes the same way, and
//  whoever takes it up is the one who meets them (78-twists.js).
//
//  The question lies where the town runs (HTQ.A: the card with what each answer does, which only that game knows). The
//  others are told its words and its buttons, and which of them can be pressed ('Htq'), anew whenever that changes. An
//  answer is told back by its place on the card ('Hta'), and weighed once more there: the store may have been emptied
//  since. Once it is answered, or taken back (the band is at the gate, a friend made that peace meanwhile), it is gone
//  from every screen. A friend's game too old to know of it goes on as before: whoever runs the town answers.
//
//  Riders come if anybody in the town has QUEST POPUPS on (7-raids.js hEnvoy), and are shown to those who have. The answer
//  to terms and a debt come due are put to everyone.
//
//  And the end of a Last Hearth is told to everyone in it (hLastAsk, below).
//
//  In a town played alone nothing of this is in the way: the card is put up as it always was, and holds the day.
// ============================================================================
// A: the card that stands (null: none). n: its number, the same in every game. S: the town it was put to. far: it is put
// by the game the town runs in, and only its words are here. done: the last one answered from here. pop: what was last told
// there of this player's QUEST POPUPS. cold: the Last Hearth whose end has been told here
const HTQ = { A: null, n: 0, S: null, far: 0, done: 0, pop: -1, cold: '' };
// is this game's screen free for a card? (as a rider waits for it in a town played alone: 63-director.js hEnvoyTick)
const hTqFree = () => !TOWN.ask && !G.dialog && !TOWN.report && !(TOWN.repq && TOWN.repq.length) && !HWD.in && !(HWD.fall > 0) && !UI.open && !TOWN.place && !hMsgBannerUp();
function hTqOff() { const A = HTQ.A; HTQ.A = null; if (A && TOWN.ask === A) TOWN.ask = null; }
// is there a friend in the town who has QUEST POPUPS on, and may answer?
const hTqPop = () => hCoHost() && hCoPeers().some(P => P.pop && P.permission === 'partner');

// ---------------- where the town runs ----------------
// a card becomes the town's to answer: once, by anyone
function hTqPut(A) {
  Object.assign(HTQ, { A, n: HTQ.n + 1, S: HS, far: 0 }); A.tq = 1; const once = f => P => hTqDo(A, f, P);
  for (const o of A.opts) o[1] = once(o[1]); for (const q of A.cols || []) q.go = once(q.go);
}
// an answer given, whoever gave it (P: the friend; nobody: yours): what comes of it is the town's own doing, and is said in every game
function hTqDo(A, f, P) {
  if (HTQ.A !== A) return; hTqOff(); if (!hCoHost()) { f(P); return; }
  const on = HCO.tickOn, own = HCO.own; HCO.tickOn = 1; HCO.own = 0; try { f(P); } finally { HCO.tickOn = on; HCO.own = own; } G.dirty = true; hTqOut(); hCoTellAll();
}
// a card about to be put up (run), of that kind (what), with more to be told of it (more). With friends in the town it comes
// whatever this game's own screen is at: it waits for that here alone, and nothing that is open here is shut for it
function hTqTake(run, what, more) {
  const co = hCoHost(), was = TOWN.ask, ui = UI.open, pop = SETTINGS.hQuest; if (co) { TOWN.ask = null; UI.open = null; if (hTqPop()) SETTINGS.hQuest = true; }
  try { return run(); } finally {
    SETTINGS.hQuest = pop; const A = TOWN.ask && TOWN.ask !== was ? TOWN.ask : null; if (A) { A.rider = what; A.must = 0; more(A); }
    if (co) { UI.open = ui; TOWN.ask = was; if (A) { hTqPut(A); hTqShow(); } }
  }
}
// a rider comes. (The day goes on while they wait, with friends in the town: an offer is let go once there is a new peace with
// them, or their hall is yours. hTermsCard says the same of terms)
{ const f0 = hEnvoy; hEnvoy = function (r, kind, R) { const t0 = r.truce | 0; return hTqTake(() => f0(r, kind, R), kind || 'tribute', A => {
  A.must = kind === 'terms' || kind === 'debt' ? 1 : 0; if (!A.ok) { A.ok = () => !r.out && !((r.truce | 0) > t0); A.gone = 'The rider from ' + r.hold + ' has gone home.'; } }); }; }
// put up on this screen, once it is free, for a player who is to be shown it
function hTqShow() { const A = HTQ.A; if (A && TOWN.ask !== A && hTqFree() && (A.must || hQuestOn())) { TOWN.ask = A; return true; } return false; }
// one that no longer holds is taken back from every screen, also while it still waits for this one
{ const f0 = hRidersCheck; hRidersCheck = function () { const A = HTQ.far ? null : HTQ.A; if (A && A.ok && !A.ok()) { hTqOff(); if (A.gone) hSay(A.gone, '#b9bdd0'); } f0(); }; }
// told to every friend, and anew whenever its words or what can be pressed on it have changed. (per: its words are each reader's
// own, by their warden: the odds against a champion)
const hTqTold = (A, P) => ({ t: 'Htq', n: HTQ.n, ti: String(A.title).slice(0, 80), c: A.col || '', l: (A.per ? A.per(P.cu) : A.lines).slice(0, 12).map(l => Array.isArray(l) ? [String(l[0]).slice(0, 600), l[1] || ''] : [String(l).slice(0, 600), '']),
  o: A.opts.slice(0, 8).map(o => [String(o[0]).slice(0, 120), (o[5] ? !o[5](P.cu) : o[2]) ? 1 : 0, o[3] || '', o[4] || '']), k: (A.cols || []).slice(0, 2).map(q => [q.title, q.col || '', q.text, q.btn, q.tag || '']), mu: A.must });
function hTqOut() {
  if (!hCoHost()) return; const A = HTQ.far ? null : HTQ.A, L = hCoPeers(); if (!A && !L.some(P => P.tqS)) return;
  for (const P of L) { const m = A && P.permission === 'partner' ? hTqTold(A, P) : { t: 'Htq', n: 0 }, w = m.n ? JSON.stringify(m) : ''; if ((P.tqS || '') === w) continue; P.tqS = w; sendTo(P, m); }
}
// a friend has answered: i, the button by its place, or 100 and more, a column's own
function hTqAns(P, m) {
  const Q = HTQ, A = Q.A, i = m.i | 0; if (!A || Q.far || (m.n | 0) !== Q.n || P.permission !== 'partner' || (A.ok && !A.ok())) return;   // (somebody was first; or it no longer holds, and the next tick takes it back)
  const c = i >= 100 ? (A.cols || [])[i - 100] : null, o = i >= 100 ? null : A.opts[i]; if (!c && !o) return;
  if (o && (o[5] ? !o[5](P.cu) : o[2])) { Q.n++; return; }   // (it cannot be paid any more: it is put to them again, as it stands now)
  (c ? c.go : o[1])(P);
}

// ---------------- in a friend's game ----------------
function hTqIn(m) {
  const Q = HTQ, n = m.n | 0; if (n <= 0 || hCoWatches()) { if (Q.far) hTqOff(); return; } if (n === Q.done) return;   // (done: your answer is on its way)
  const str = (v, k) => String(v === undefined || v === null ? '' : v).slice(0, k), col = v => /^#[0-9a-f]{3,8}$/i.test(v) ? v : undefined, arr = (v, k) => Array.isArray(v) ? v.slice(0, k).filter(Array.isArray) : [];
  const say = i => () => { if (!Q.A || !Q.far || Q.n !== n) return; hTqOff(); Q.done = n; sendTo(hCoHP(), { t: 'Hta', n, i }); };
  const B = { title: str(m.ti, 80), col: col(m.c) || HUI.gold, lines: arr(m.l, 12).map(q => [str(q[0], 600), col(q[1])]), opts: arr(m.o, 8).map((q, i) => [str(q[0], 120), say(i), q[1] ? 1 : 0, str(q[2], 120), str(q[3], 40) || undefined]), hold: 1, must: m.mu ? 1 : 0 };
  const K = arr(m.k, 2).map((q, j) => ({ title: str(q[0], 60), col: col(q[1]) || HUI.gold, text: str(q[2], 400), btn: str(q[3], 60), tag: str(q[4], 40) || undefined, go: say(100 + j) })); if (K.length === 2) B.cols = K;
  if (Q.A && Q.far && Q.n === n) { Object.assign(Q.A, B); return; }   // (the same question: what can be pressed on it has changed)
  hTqOff(); Object.assign(Q, { A: Object.assign(B, { t: 12 }), n, far: 1 });
}

// ---------------- in every game ----------------
function hTqTick() {
  const Q = HTQ, far = hCoGuest() ? 1 : 0; if (Q.A && (Q.far !== far || (!far && Q.S !== HS))) hTqOff();   // (another town, or this one has come to run here)
  if (!far && !Q.A && hCoHost() && TOWN.ask && TOWN.ask.rider && !TOWN.ask.tq) hTqPut(TOWN.ask);   // (it was put to you alone, and a friend has come in since)
  if (!far && Q.A && !Q.A.must && !hQuestOn() && !hTqPop()) hTqOff();   // (there is nobody left here who wants to be asked: the rider goes home. It would stand unseen, and keep every later one away)
  const A = Q.A; if (A) {
    if (!far) { for (const o of A.opts) if (o[5]) o[2] = !o[5](HU.cmd); if (A.per && TOWN.t % 30 === 0) A.lines = A.per(HU.cmd); }   // (with friends in it the day goes on while it stands: what the store can pay is looked at anew)
    if (hTqShow()) sfx('quest', 0);
  }
  if (far) { const p = hQuestOn() ? 1 : 0; if (p !== Q.pop || TOWN.t % 1200 === 0) { Q.pop = p; sendTo(hCoHP(), { t: 'Hta', p }); } if (HS.ended && TOWN.t % 90 === 0) hLastAsk(); }   // (told again now and then: a line that dropped may have lost it)
  if (TOWN.t % 6 === 0) hTqOut();
}
// ---------------- the end of a Last Hearth, in a town with others in it ----------------
// Every player is told once, on their own screen, and goes on as long as they like. (The card of a town played alone has one
// answer, to carry the ember on, which nobody can while others are there: it came back to whoever's game ran the town for
// ever, and nobody else was told.) Once you are alone in it, that card comes: 61-modes.js hModesTick
{ const f0 = hLastAsk; hLastAsk = function () {
  if (!hCoOn()) { f0(); return; } if (HTQ.cold === WORLD.id || !hTqFree()) return; HTQ.cold = WORLD.id; f0(); const A = TOWN.ask; if (!A) return;
  A.lines[2] = 'What is left is an ember. The town is kept by each of you: open it by yourself, and you can carry the ember on into a new realm.'; A.opts = [['STAY HERE FOR NOW', () => { }, 0, '', 'btn:STAY HERE']];
}; }
{ const f0 = hearthTick; hearthTick = function () { f0(); hTqTick(); }; }
{ const f0 = hCoMsg; hCoMsg = function (P, m, H) {
  if (m && m.t === 'Htq') { if (!H && HS && P === hCoHP()) hTqIn(m); return true; } if (m && m.t === 'Hta') { if (H && m.p !== undefined) P.pop = m.p ? 1 : 0; else if (H && HS && P.cu) hTqAns(P, m); return true; }
  return f0(P, m, H);
}; }
{ const f0 = coopReset; coopReset = function () { f0(); if (HTQ.far) hTqOff(); HTQ.done = 0; HTQ.pop = -1; }; }
