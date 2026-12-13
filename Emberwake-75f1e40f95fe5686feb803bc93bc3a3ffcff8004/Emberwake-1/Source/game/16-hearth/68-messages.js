// ============================================================
//  THE HEARTH: the message director. One place decides what is said over the world, and when.
//  The channels: the banner (G.banner: 05-physics keeps one at a time, and a queue of three behind it), the fire's
//  words (G.says, typed out as G.sayCur), the toasts (HUI.toasts: one at a time, down the left under the task at hand),
//  the news (TOWN.feed, down the left under those), the prompt over the thing at hand (HWD.near) and the barks over heads.
//  The rules, their numbers in BALANCE_CONFIG.msg:
//    - in a town's first minutes no more than `layers` layers of words stand at once: the banner, the fire's words,
//      a toast, the news. The news gives way first, then a toast waits, then the fire's words wait
//    - no banner starts over a building in hand, or while a question waits (one marked now: 1, a horn on the road, does not wait)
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
//    - (4.8) one thing at a time over the world, whatever comes together: the banner, a card (TOWN.report, its queue
//      TOWN.repq: 7-raids.js hReport), a question (TOWN.ask) and a toast. A question comes first (a banner marked now
//      alone goes over it: a horn on the road; never over a question that holds the game); then a banner; then a card; then a toast. A card waits while a banner is
//      up or about to be, and a banner that has stood `bannerMin` gives way to a card waiting behind it. A card or a
//      banner up when a question comes steps aside, and comes again after it. A toast waits for all of them, and its
//      stale clock waits with it. A card marked stay (hTell) stands until it is closed. hMsgStage says who has the
//      screen, and only that one is drawn (8-panels.js). A region's name gives way to a banner of something done, and
//      a trophy goes ahead of the other toasts (o.first): a stronghold taken is its banner, its card, then its trophy
// ============================================================
const HMSG = { dockT: -1e9, feedOn: 0, toastOn: 0 };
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
  if (hMsgDown()) return false;   // (the warden down: the fire's words and the toasts wait. 3.5)
  if (!hMsgEarly()) return true; let n = 0;
  if (ch !== 'banner' && hMsgBannerUp()) n++; if (ch !== 'say' && G.sayCur) n++; if (ch !== 'toast' && HMSG.toastOn) n++;
  return n < hMsgCfg().layers;
}
// the warden is down, or being carried: nothing else is said over the world until they are up (3.5)
const hMsgDown = () => HWD.fall > 0 || !!(HU.cmd && HU.cmd.st === 'down');
// nothing of the warden's own is happening that words would spoil: not down, no foe near
const hMsgCalm = () => !HWD.danger && !(HWD.fall > 0) && !(HU.cmd && HU.cmd.st === 'down');
// a banner not yet shown waits while a building is in hand or a question is up (unless it cannot wait)
const hMsgBannerHold = B => (!!TOWN.place || !!TOWN.ask) && !(B && B.now);
// the dock has gained a button: its names are kept a while even where they are cramped (35-ledger.js)
const hMsgDockChanged = () => { HMSG.dockT = G.time; };
const hMsgDockNames = () => G.time - HMSG.dockT < hMsgCfg().dockNames;
// the fire's words, with a question that must still be true when their turn comes (and while they are spoken)
function hNarrate(text, ok, who = 'ember') {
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
  const C = hMsgCfg(), B = G.banner;
  // a banner held back: it comes `gap` ticks after the hold ends
  if (B && B.t <= 0 && hMsgBannerHold(B)) B.t = -C.gap - 1;
  // (4.8) a banner already up when a question comes steps aside for it, and comes again from its start after
  if (B && B.t > 0 && TOWN.ask && !B.now) B.t = -C.gap - 1;
  // (4.8) the card: it waits (held at -2: hearthTick's count brings it to -1, never to 0) while a banner is up or about
  // to be, or a question is up; one up steps aside for them and comes again after. A banner that has stood bannerMin
  // gives way to a card waiting behind it: it fades. A card marked stay stands until it is closed
  const Rp = TOWN.report;
  if (Rp) {
    if ((B || TOWN.ask) && Rp.t >= -1) { Rp.t = -2; if (B && !TOWN.ask && !B.now && B.t >= C.bannerMin && B.t < 200) B.t = 200; }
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
  // the toasts: the stale ones dropped, the first shown when it is calm and there is room, by the game's clock. (4.8)
  // While a banner, a card or a question is up or waiting, they wait (one being shown, too), and so does their stale clock
  const T = HUI.toasts, busy = hMsgBusy(); HMSG.toastOn = 0;
  if (busy) for (const q of T) if (!q.now) q.at = min(G.time, q.at + 1);
  while (T.length && T[0].t === 0 && !T[0].keep && G.time - T[0].at > (T[0].now ? C.now : C.stale)) T.shift();
  for (let i = T.length - 1; i > 0; i--) if (T[i].now && G.time - T[i].at > C.now) T.splice(i, 1);   // (5.10: one of something as it happens is told then, or not at all: the feed had it at once)
  if (T.length && !busy) { const q = T[0], go = hMsgCalm() && !UI.open && (q.t > 0 || hMsgRoomFor('toast')); if (go) { q.t++; if (q.t > C.toast) T.shift(); else HMSG.toastOn = 1; } }
  // (4.8) a region's name (15-warden.js marks it reg) gives way to a banner of something done: one waiting behind such a
  // banner is let go (you are there, and the map has its name); one up when such a banner comes behind it is let go too
  // if it has hardly come up (regGo ticks), and else fades now
  const Q = G.bannerQ, R = G.banner;
  if (Q && R) { if (!R.reg) { for (let i = Q.length - 1; i >= 0; i--) if (Q[i].reg) Q.splice(i, 1); } else if (Q.some(b => !b.reg)) { if (R.t < C.regGo) G.banner = null; else if (R.t < 200) R.t = 200; } }
}
// word of something done. o.keep: never dropped as stale (a lesson); o.deed with o.rn: a deed, written under a young
// banner, or sharing a toast with another won just before it; o.first (4.8): ahead of all the rest (a trophy, straight
// after the banner and the card of its siege); one on the screen steps back for it, to come again from its start. Six
// at most wait: past that the oldest not kept is dropped
function hToast(title, sub, col, ic, o) {
  const T = HUI.toasts, C = hMsgCfg(); if (T.some(q => q.title === title && q.sub === sub)) return;
  if (o && o.deed) {
    const B = G.banner; if (B && B.t >= -C.gap && B.t < C.deedFold && !B.deed) { B.deed = 'a deed: ' + o.deed.toLowerCase() + ', +' + o.rn + ' renown'; return; }
    const d = T.find(q => q.deed && q.t < C.deedMerge); if (d) { d.names.push(o.deed); d.title = 'DEEDS: ' + d.names.join(', '); d.sub = (d.sub ? d.sub + '  ' : '') + sub; return; }
    T.push({ title, sub: sub || '', col: col || HUI.gold, ic: ic || null, t: 0, at: G.time, deed: 1, names: [o.deed] }); return;
  }
  const q = { title, sub: sub || '', col: col || HUI.gold, ic: ic || null, t: 0, at: G.time, keep: !!(o && o.keep), now: !!(o && o.now) };   // (o.now: told as it happens or dropped, its clock never held: BALANCE_CONFIG.msg.now)
  if (o && o.first) { if (T.length) T[0].t = 0; T.unshift(q); } else T.push(q);
  if (T.length > 6) { const i = T.findIndex((x, j) => j > 0 && !x.keep); T.splice(i > 0 ? i : 1, 1); }
}
// the first toast, down the left column at (x, y), no wider than w: [left, top, right, bottom, how solid], or null
function hToastDraw(c, x, y, w) {
  const T = HUI.toasts; if (!T.length || !HMSG.toastOn || hMsgStage() !== 'toast') return null; const q = T[0], C = hMsgCfg();
  const a = clamp(min(q.t / 14, (C.toast - q.t) / 30), 0, 1), subs = q.sub ? wrapText(q.sub, w - 30) : [], tl = fitText(q.title, w - 30);
  const tw = max(textW(tl), ...subs.map(l => textW(l))), bw = min(w, tw + 32), h = max(19, 15 + subs.length * 9), ty = round(y + (1 - min(1, q.t / 14)) * -6);
  // (sealed, like a letter: its picture pressed into wax of its own colour)
  c.globalAlpha = a; hPlate(c, x, ty, bw, h, 'card', q.col); hSeal(c, x + 12, ty + round(h / 2), 7, q.ic, hWax(q.col));
  textS(c, tl, x + 24, ty + 5, q.col); subs.forEach((l, i) => drawText(c, l, x + 24, ty + 15 + i * 9, HUI.paper)); c.globalAlpha = 1;
  return [x, ty, x + bw, ty + h, a];
}
