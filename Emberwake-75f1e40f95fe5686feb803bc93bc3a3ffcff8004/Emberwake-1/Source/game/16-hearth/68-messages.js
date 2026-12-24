// ============================================================
//  THE HEARTH: the message director. One place decides what is said over the world, and when.
//  The channels: the banner (G.banner: 05-physics keeps one at a time, and a queue of three behind it), the fire's
//  words (G.says, typed out as G.sayCur), the toasts (HUI.toasts: one at a time, down the left under the task at hand),
//  the news (TOWN.feed, down the left under those), the prompt over the thing at hand (HWD.near) and the barks over heads.
//  The rules, their numbers in BALANCE_CONFIG.msg:
//    - in a town's first minutes no more than `layers` layers of words stand at once: the banner, the fire's words,
//      a toast, the news. The news gives way first, then a toast waits, then the fire's words wait
//    - no banner starts over a building in hand, or while a question waits, or over an open card where the screen has no
//      room for both (one marked now: 1, a horn on the road, does not wait)
//    - no toast starts, or goes on, while a foe is near; one whose turn comes late (stale) is dropped: the chronicle has it
//    - (5.10) a toast of something as it happens (o.now: the council has learned a thing) goes ahead of the rest and is
//      dropped if it cannot start within `now`, whatever holds it: never told late. The feed had it at once
//    - a deed won while a banner is young is written under the banner; two deeds together share one toast
//    - a line of the fire's words that is no longer true when its turn comes (its ok() is false), or has waited too long,
//      is dropped, and one being spoken stops when it stops being true
//    - the banner that names a region never comes while the warden is down or in a fight (15-warden.js asks hMsgCalm)
//    - while the warden is down, YOU ARE DOWN is the one message: a banner up is taken down and comes again after, the
//      fire's words and the toasts wait, and the pops over heads are not drawn (3.5)
//    - a toast ages by the game's clock, not by the frames drawn
//    - (6.1) no toast is told more than `stale` (about 10 s) after it happened: its clock runs on whatever holds the
//      screen (a foe near, a banner, a card, a question, an open book), and one too old when its turn comes is dropped:
//      the chronicle had it at once. One cut short for longer than `stale` does not come back to finish late. Only a
//      lesson (o.keep: it teaches, it is not news; the trophy of a siege is kept too, as the third part of its telling
//      after the banner and the card) waits for its turn however long that takes
//    - (6.1) one event, one message. Something done is told once over the world. A great thing by its banner: the
//      line of news written with it (hChron) goes to the chronicle only, and a deed won with it is written under it in
//      gold. A small thing by its line of news; and where it has a toast too (hTold), by the toast if that can come up
//      now (the line goes to the chronicle only), else by the line, at once (and no toast is raised: it would only say
//      the same thing late). A lesson's toast always comes, in its turn. A line that says more than its banner is news
//      of its own, and stays (a spell learned: what it does). The chronicle (QUESTS) has every line, whatever was shown.
//      (The pairs are named where they are raised, not guessed: two unlike things that happen in one tick, a raid
//      broken and a soldier's rank earned in it, are each told)
//    - (4.8) one thing at a time over the world, whatever comes together: the banner, a card (TOWN.report, its queue
//      TOWN.repq: 7-raids.js hReport), a question (TOWN.ask) and a toast. A question comes first (a banner marked now
//      alone goes over it: a horn on the road; never over a question that holds the game); then a banner; then a card; then a toast. A card waits while a banner is
//      up or about to be, and a banner that has stood `bannerMin` gives way to a card waiting behind it. A card or a
//      banner up when a question comes steps aside, and comes again after it. A toast waits for all of them, and its
//      stale clock runs on meanwhile (6.1: one too old when its turn comes is dropped, unless it is a lesson). A card marked stay (hTell) stands until it is closed. hMsgStage says who has the
//      screen, and only that one is drawn (8-panels.js). A region's name gives way to a banner of something done, and
//      a trophy goes ahead of the other toasts (o.first): a stronghold taken is its banner, its card, then its trophy
// ============================================================
const HMSG = { dockT: -1e9, feedOn: 0, toastOn: 0, ev: { at: -1, open: 0, ban: null, deed: null } };   // (ev: this moment's banner whose own line is still to come, and a deed's toast, for one event to be told once)
const hMsgCfg = () => BALANCE_CONFIG.msg;
// the first minutes of a town
const hMsgEarly = () => !!HS && (G.played || 0) < hMsgCfg().early;
// a banner's words stand on the screen
const hMsgBannerUp = () => !!(G.banner && G.banner.t >= 0);
// how many layers of words stand now
function hMsgLayers() { return (hMsgBannerUp() ? 1 : 0) + (G.sayCur ? 1 : 0) + (HMSG.toastOn ? 1 : 0) + (HMSG.feedOn ? 1 : 0); }
// is there room for a channel to come up: in the first minutes, only while fewer than `layers` of the others stand
// (the news is not counted against anyone: it is what gives way)
function hMsgRoomFor(ch) {
  if (hMsgDown() || hMsgCardUp(ch)) return false;   // (the warden down: the fire's words and the toasts wait. 3.5; and so with a card open that has their place)
  if (hMsgTight() && (ch === 'say' ? HMSG.toastOn : ch === 'toast' && G.sayCur)) return false;
  if (!hMsgEarly()) return true; let n = 0;
  if (ch !== 'banner' && hMsgBannerUp()) n++; if (ch !== 'say' && G.sayCur) n++; if (ch !== 'toast' && HMSG.toastOn) n++;
  return n < hMsgCfg().layers;
}
// a window at a desk both narrow and low: the fire's words stand over your wounds and the squads there (8-panels.js), word
// of a thing done under the task, and between the two there is not the room for both (110: a toast, three lines of the
// fire's, and the gaps). The one waits for the other
const hMsgTight = () => !mobileDevice && VS.uw - 304 - HUD_M < HUD_M + HUD_COLW + HUD_GAP && !!TOWN.colB && (TOWN.leftTop || VS.uh) - TOWN.colB[0] < 110;
// a phone with a building's card open: the card has the screen, and the column the fire's words and the toasts stand in
// is under it or beside it with no room to spare. They wait until it is closed (one being said begins again). At a desk
// the toasts alone wait, and only in a window so low that the card comes up to the foot of their column (TOWN.colB,
// 8-panels.js: 60 is as tall as a toast gets)
const hMsgCardUp = ch => { if (!TOWN.sel || TOWN.cmdv || UI.open) return false; if (mobileDevice) return true; if (ch !== 'toast' || !TOWN.colB) return false;
  const r = hCardRect(hCardHh(TOWN.sel)); return r[0] < TOWN.colB[1] && r[1] - 5 < TOWN.colB[0] + HUD_GAP + 60; };
// the warden is down, or being carried: nothing else is said over the world until they are up (3.5)
const hMsgDown = () => HWD.fall > 0 || !!(HU.cmd && HU.cmd.st === 'down');
// nothing of the warden's own is happening that words would spoil: not down, no foe near
const hMsgCalm = () => !HWD.danger && !(HWD.fall > 0) && !(HU.cmd && HU.cmd.st === 'down');
// a banner not yet shown waits while a building is in hand or a question is up (unless it cannot wait)
const hMsgBannerHold = B => (!!TOWN.place || !!TOWN.ask || hBannerShut(B)) && !(B && B.now);   // (or over an open card it has no room beside: 8-panels.js)
// the dock has gained a button: its names are kept a while even where they are cramped (35-ledger.js)
const hMsgDockChanged = () => { HMSG.dockT = G.time; };
const hMsgDockNames = () => G.time - HMSG.dockT < hMsgCfg().dockNames;
// ---------------- (6.1) one event, one message ----------------
// what this moment has raised: the banner whose own line of news has not been written yet (ban), and a deed's toast
// (deed). A moment is one tick of the game, or one press or click between ticks: it ends when the tick does, or when
// the work that began it is done (so a click's words are never taken for part of the tick before it)
const hMsgAfter = typeof queueMicrotask === 'function' ? f => queueMicrotask(f) : f => Promise.resolve().then(f);
const hMsgEv = () => { const E = HMSG.ev; if (E.at !== G.time || !E.open) { E.at = G.time; E.open = 1; E.ban = E.deed = null; hMsgAfter(() => { E.open = 0; }); } return E; };
// could a toast raised now come up within a moment: nothing bigger up or waiting, calm, no book open, room in the
// first minutes, and no more than one toast ahead of it (ahead: how many stand before it)
const hMsgToastSoon = ahead => !hMsgBusy() && hMsgCalm() && !UI.open && ahead < 2 && hMsgRoomFor('toast');
// a line of plain news has been written (1-hearth.js hSay): a banner raised before it is no longer waiting for its own
const hMsgSaid = () => { hMsgEv().ban = null; };
// a banner's own line of news, written straight after the banner is raised: the banner tells it, so the line goes to
// the chronicle only. Where no banner was taken (it is not raised this time, or three already wait and it was let
// go), or other news has been written since, the line is news like any other
function hChron(text, col, o) { const E = hMsgEv(), B = E.ban; E.ban = null; if (B && (G.banner === B || G.bannerQ.includes(B))) hLog(text, col, o && o.imp); else hSay(text, col, o); }   // (o: as hSay's. imp, one of the lines that matter most, is kept in QUESTS > IMPORTANT whichever way it is told. 6.11)
// something small that has a toast and a line of news: told by the toast if it is a lesson or can come up now (the line
// goes to the chronicle only), else by the line, at once, with no toast (it would only say the same thing late)
function hTold(line, lcol, title, sub, col, ic, o) {
  if ((o && o.keep) || hMsgToastSoon(o && o.first ? 0 : HUI.toasts.length)) { hLog(line, lcol, o && o.imp); hToast(title, sub, col, ic, o); } else hSay(line, lcol, o);   // (o.imp and o.long go with the line: 1-hearth.js hSay)
}
// a deed's line under a banner, in gold: one deed, or several won together
const hMsgDeedLine = (names, rn) => (names.length > 1 ? 'deeds: ' : 'a deed: ') + names.map(n => n.toLowerCase()).join(', ') + ', +' + rn + ' renown';
// a banner has been raised and taken (the setter below tells of it; not a region's name, which is no event): its own
// line of news may follow (hChron), and a deed won just before it, in the same moment, is written under it
function hMsgBannerNew(B) {
  if (B.reg) return; const E = hMsgEv(), T = HUI.toasts; E.ban = B;
  if (E.deed && E.deed.t === 0 && !B.deed && G.banner === B) { const i = T.indexOf(E.deed); if (i >= 0) { T.splice(i, 1); B.deed = hMsgDeedLine(E.deed.names, E.deed.rn); } } E.deed = null;
}
// (the banner is kept by 05-physics/1-bodies.js, one at a time with three waiting; the director hears of each one that
// is taken, shown or waiting, in a Hearth. One that is let go, three waiting already, leaves no banner for its line to
// stand under: the line that follows is news)
{ const d = Object.getOwnPropertyDescriptor(G, 'banner');
  Object.defineProperty(G, 'banner', { configurable: true, enumerable: true, get: d.get, set(v) { d.set(v); if (v && typeof v === 'object' && WORLD.hearth && HS) { if (G.banner === v || G.bannerQ.includes(v)) hMsgBannerNew(v); else hMsgEv().ban = null; } } }); }
// the fire's words, with a question that must still be true when their turn comes (and while they are spoken)
function hNarrate(text, ok, who = 'ember') {
  hWhyHeard(text);
  if (G.says.some(s => s.text === text) || (G.sayCur && G.sayCur.text === text)) return;
  const said = G.saidAt || (G.saidAt = new Map()), now = G.time | 0, last = said.get(text); if (last !== undefined && now - last < 5400 && now >= last) return;
  said.set(text, now); if (said.size > 200) said.clear(); if (G.says.length >= 3) G.says.shift(); G.says.push({ text, who, ok, at: now });
}
// (4.8) who has the screen now: 'ask', 'banner', 'card', 'toast' or null. Only that one is drawn
function hMsgStage() {
  const B = G.banner, up = !!(B && B.t >= 0), Rp = TOWN.report, A = TOWN.ask;
  // (a banner marked now goes over a question, but never over one that holds the game: nothing ticks while it stands, so
  // the banner would never end and the question would never be seen. The banner waits under it, and goes on after)
  if (up && B.now && !(A && A.hold)) return 'banner'; if (A) return 'ask'; if (up) return 'banner';
  if (Rp && Rp.t >= 0 && !UI.open) return 'card'; return HMSG.toastOn ? 'toast' : null;
}
// (4.8) a question or a card is up, or waiting its turn (a stronghold's card waits under its banner: the rift waits for both, 62-endgame.js)
const hMsgCards = () => !!TOWN.ask || !!TOWN.report || !!(TOWN.repq && TOWN.repq.length);
// (4.8) something bigger than a toast is up, or waiting its turn: a banner, a question, a card
const hMsgBusy = () => !!G.banner || hMsgCards();
// a card told through the one queue (7-raids.js hReport), with what it may carry: o.stay, it stands until it is closed
// (its clock held at `stay`); its lines may carry a picture and a button: [text, colour, picture, { lab, fn, tag }]
function hTell(title, col, lines, wait, o) {
  hReport(title, col, lines, wait); const Q = TOWN.repq, Rp = Q && Q.length && Q[Q.length - 1].title === title ? Q[Q.length - 1] : TOWN.report;
  if (Rp && Rp.title === title && o) Object.assign(Rp, o); return Rp;
}
// each tick, before the banner's own clock (1-hearth.js: hearthStep)
function hMsgTick() {
  if (!hQuestOn()) { G.banner = null; if (Array.isArray(G.bannerQ)) G.bannerQ.length = 0; TOWN.report = null; if (Array.isArray(TOWN.repq)) TOWN.repq.length = 0; HUI.toasts.length = 0; HMSG.toastOn = 0; G.says.length = 0; G.sayCur = null; return; }   // (QUEST POPUPS off: none of it is shown, so none of it waits to be. The chronicle keeps every line: 63-calm.js)
  const C = hMsgCfg(), B = G.banner;
  // a banner held back: it comes `gap` ticks after the hold ends
  if (B && B.t <= 0 && hMsgBannerHold(B)) B.t = -C.gap - 1;
  // (4.8) a banner already up when a question comes steps aside for it, and comes again from its start after (8.14: and
  // when a building is taken in hand, since nothing is proclaimed over one: it comes again once it is put down)
  if (B && B.t > 0 && (TOWN.ask || TOWN.place || hBannerShut(B)) && !B.now) B.t = -C.gap - 1;
  // (4.8) the card: it waits (held at -2: hearthTick's count brings it to -1, never to 0) while a banner is up or about
  // to be, or a question is up; one up steps aside for them and comes again after. A banner that has stood bannerMin
  // gives way to a card waiting behind it: it fades. A card marked stay stands until it is closed. One with no room
  // beside an open building's card (TOWN.repShut: 8-panels.js hReportDraw) waits for that to be closed
  const Rp = TOWN.report;
  if (Rp) {
    if ((B || TOWN.ask || TOWN.repShut) && Rp.t >= -1) { Rp.t = -2; if (B && !TOWN.ask && !B.now && B.t >= C.bannerMin && B.t < 200) B.t = 200; }
    if (Rp.stay && Rp.t > C.stay) Rp.t = C.stay;
  }
  // the warden down: YOU ARE DOWN is the one thing said over the world. A banner already up is taken down, to come again
  // from its start once they are up (3.5; the pops wait too: 27-feel.js hFeelPops)
  if (B && hMsgDown()) B.t = -C.gap - 1;
  // the fire's next words: dropped when no longer true or too old, else spoken when there is room
  if (!G.sayCur && G.says.length) {
    const s = G.says[0];
    if ((s.ok && !s.ok()) || (s.at !== undefined && G.time - s.at > C.sayStale)) G.says.shift();
    else if (hMsgRoomFor('say')) { G.says.shift(); G.sayCur = { text: s.text, who: s.who, t: 0, ok: s.ok }; }
  }
  if (G.sayCur && G.sayCur.ok && !G.sayCur.ok()) G.sayCur = null;
  if (G.sayCur && hMsgCardUp()) G.sayCur.t = 0;
  // the toasts: the stale ones dropped, the first shown when it is calm and there is room, by the game's clock. (4.8)
  // While a banner, a card or a question is up or waiting, they wait (one being shown, too). (6.1) Nothing holds a
  // toast's stale clock: it is told within `stale` of when it happened (`now`, for one of something as it happens:
  // 5.10), or not at all; only a lesson waits however long. One cut short for longer than `stale` is let go
  const T = HUI.toasts, busy = hMsgBusy(); HMSG.toastOn = 0;
  for (let i = T.length - 1; i >= 0; i--) if (T[i].ok && !T[i].ok()) T.splice(i, 1);   // (8.10: word of something no longer so is never said, nor finished)
  while (T.length && T[0].t === 0 && !T[0].keep && G.time - T[0].at > (T[0].now ? C.now : C.stale)) T.shift();
  for (let i = T.length - 1; i > 0; i--) if (!T[i].keep && G.time - T[i].at > (T[i].now ? C.now : C.stale)) T.splice(i, 1);
  // (and while the screen has no place for it at all, in a low window whose column a raid's count, a boss's bar or a
  // siege has pushed down to the squads: TOWN.toastFull, 8-panels.js)
  if (T.length) { const q = T[0], go = !busy && hMsgCalm() && !UI.open && !hMsgCardUp('toast') && !TOWN.toastFull && (q.t > 0 || hMsgRoomFor('toast'));
    if (go) { q.t++; if (q.t > C.toast) T.shift(); else HMSG.toastOn = 1; }
    else if (q.t > 0 && !q.keep && (q.cut = (q.cut | 0) + 1) > C.stale) T.shift(); }
  // (4.8) a region's name (15-warden.js marks it reg) gives way to a banner of something done: one waiting behind such a
  // banner is let go (you are there, and the map has its name); one up when such a banner comes behind it is let go too
  // if it has hardly come up (regGo ticks), and else fades now
  const Q = G.bannerQ, R = G.banner;
  if (Q && R) { if (!R.reg) { for (let i = Q.length - 1; i >= 0; i--) if (Q[i].reg) Q.splice(i, 1); } else if (Q.some(b => !b.reg)) { if (R.t < C.regGo) G.banner = null; else if (R.t < 200) R.t = 200; } }
}
// word of something done. o.keep: never dropped as stale (a lesson); o.deed with o.rn: a deed, written under a young
// banner, or sharing a toast with another won just before it; o.first (4.8): ahead of all the rest (a trophy, straight
// after the banner and the card of its siege); one on the screen steps back for it, to come again from its start if it
// is still news by then. Six at most wait: past that the oldest not kept is dropped. (at: when it happened, which is
// what it goes stale by; nothing moves it)
function hToast(title, sub, col, ic, o) {
  const T = HUI.toasts, C = hMsgCfg(), E = hMsgEv(); if (T.some(q => q.title === title && q.sub === sub)) return;
  if (o && o.deed) {
    const B = G.banner; if (B && B.t >= -C.gap && B.t < C.deedFold && !B.deed) { B.deed = hMsgDeedLine([o.deed], o.rn); return; }
    const d = T.find(q => q.deed && q.t < C.deedMerge); if (d) { d.names.push(o.deed); d.rn += o.rn; d.title = 'DEEDS: ' + d.names.join(', '); d.sub = (d.sub ? d.sub + '  ' : '') + sub; return; }
    const q = { title, sub: sub || '', col: col || HUI.gold, ic: ic || null, t: 0, at: G.time, deed: 1, names: [o.deed], rn: o.rn }; T.push(q); E.deed = q; return;   // (a banner raised later in this moment takes it under itself: hMsgBannerNew)
  }
  const q = { title, sub: sub || '', col: col || HUI.gold, ic: ic || null, t: 0, at: G.time, keep: !!(o && o.keep), now: !!(o && o.now), ok: (o && o.ok) || null };   // (o.now: told as it happens or dropped: BALANCE_CONFIG.msg.now. o.ok: while it is still so, else dropped)
  if (o && o.first) { if (T.length) T[0].t = 0; T.unshift(q); } else T.push(q);
  if (T.length > 6) { const i = T.findIndex((x, j) => j > 0 && !x.keep); T.splice(i > 0 ? i : 1, 1); }
}
// the first toast, down the left column at (x, y), no wider than w: [left, top, right, bottom, how solid], or null
// how high word of a thing done stands, told w wide (hToastH0: the first of them, shown or still waiting; hToastH: the one
// that has the screen now, 0 while none has). 8-panels.js makes room for it with these, or has it wait
const hToastH0 = (q, w) => max(19, 15 + (wrapText(hNumTidy(q.title), w - 30).length - 1) * 9 + (q.sub ? wrapText(hNumTidy(q.sub), w - 30).length : 0) * 9);
const hToastH = w => HUI.toasts.length && HMSG.toastOn && hMsgStage() === 'toast' ? hToastH0(HUI.toasts[0], w) : 0;
function hToastDraw(c, x, y, w) {
  const T = HUI.toasts; if (!T.length || !HMSG.toastOn || hMsgStage() !== 'toast') return null; const q = T[0], C = hMsgCfg();
  const a = clamp(min(q.t / 14, (C.toast - q.t) / 30), 0, 1), subs = q.sub ? wrapText(hNumTidy(q.sub), w - 30) : [], tls = wrapText(hNumTidy(q.title), w - 30), tn = tls.length - 1;   // (6.3: the title whole, on two lines if it must; 6.6: no raw number)
  const tw = max(...tls.map(l => textW(l)), ...subs.map(l => textW(l))), bw = mobileDevice ? min(w, tw + 32) : w, h = max(19, 15 + tn * 9 + subs.length * 9), ty = round(y + (1 - min(1, q.t / 14)) * -6);
  // (a plate of the column, as wide as it at a desk, under a line of its own colour; its picture beside its words)
  c.globalAlpha = a; hPlate(c, x, ty, bw, h, 'hud', q.col); if (q.ic) c.drawImage(q.ic, x + 12 - (q.ic.width >> 1), ty + round((h - q.ic.height) / 2));
  tls.forEach((l, i) => textS(c, l, x + 24, ty + 5 + i * 9, q.col)); subs.forEach((l, i) => drawText(c, l, x + 24, ty + 15 + tn * 9 + i * 9, HUI.paper)); c.globalAlpha = 1;
  return [x, ty, x + bw, ty + h, a];
}
