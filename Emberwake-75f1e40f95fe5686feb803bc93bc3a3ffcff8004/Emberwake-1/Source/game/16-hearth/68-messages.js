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
//    - a deed won while a banner is young is written under the banner; two deeds together share one toast
//    - a line of the fire's words that is no longer true when its turn comes (its ok() is false), or has waited too long,
//      is dropped, and one being spoken stops when it stops being true
//    - the banner that names a region never comes while the warden is down or in a fight (15-warden.js asks hMsgCalm)
//    - while the warden is down, YOU ARE DOWN is the one message: a banner up is taken down and comes again after, the
//      fire's words and the toasts wait, and the pops over heads are not drawn (3.5)
//    - a toast ages by the game's clock, not by the frames drawn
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
// each tick, before the banner's own clock (1-hearth.js: hearthStep)
function hMsgTick() {
  const C = hMsgCfg(), B = G.banner;
  // a banner held back: it comes `gap` ticks after the hold ends
  if (B && B.t <= 0 && hMsgBannerHold(B)) B.t = -C.gap - 1;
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
  // the toasts: the stale ones dropped, the first shown when it is calm and there is room, by the game's clock
  const T = HUI.toasts; HMSG.toastOn = 0;
  while (T.length && T[0].t === 0 && !T[0].keep && G.time - T[0].at > C.stale) T.shift();
  if (T.length) { const q = T[0], go = hMsgCalm() && !UI.open && (q.t > 0 || hMsgRoomFor('toast')); if (go) { q.t++; if (q.t > C.toast) T.shift(); else HMSG.toastOn = 1; } }
}
// word of something done. o.keep: never dropped as stale (a lesson); o.deed with o.rn: a deed, written under a young
// banner, or sharing a toast with another won just before it
function hToast(title, sub, col, ic, o) {
  const T = HUI.toasts, C = hMsgCfg(); if (T.some(q => q.title === title && q.sub === sub)) return;
  if (o && o.deed) {
    const B = G.banner; if (B && B.t >= -C.gap && B.t < C.deedFold && !B.deed) { B.deed = 'a deed: ' + o.deed.toLowerCase() + ', +' + o.rn + ' renown'; return; }
    const d = T.find(q => q.deed && q.t < C.deedMerge); if (d) { d.names.push(o.deed); d.title = 'DEEDS: ' + d.names.join(', '); d.sub = (d.sub ? d.sub + '  ' : '') + sub; return; }
    T.push({ title, sub: sub || '', col: col || HUI.gold, ic: ic || null, t: 0, at: G.time, deed: 1, names: [o.deed] }); return;
  }
  T.push({ title, sub: sub || '', col: col || HUI.gold, ic: ic || null, t: 0, at: G.time, keep: !!(o && o.keep) }); if (T.length > 6) T.splice(1, 1);
}
// the first toast, down the left column at (x, y), no wider than w: [left, top, right, bottom, how solid], or null
function hToastDraw(c, x, y, w) {
  const T = HUI.toasts; if (!T.length || !HMSG.toastOn) return null; const q = T[0], C = hMsgCfg();
  const a = clamp(min(q.t / 14, (C.toast - q.t) / 30), 0, 1), subs = q.sub ? wrapText(q.sub, w - 30) : [], tl = fitText(q.title, w - 30);
  const tw = max(textW(tl), ...subs.map(l => textW(l))), bw = min(w, tw + 32), h = max(19, 15 + subs.length * 9), ty = round(y + (1 - min(1, q.t / 14)) * -6);
  // (sealed, like a letter: its picture pressed into wax of its own colour)
  c.globalAlpha = a; hPlate(c, x, ty, bw, h, 'card', q.col); hSeal(c, x + 12, ty + round(h / 2), 7, q.ic, hWax(q.col));
  textS(c, tl, x + 24, ty + 5, q.col); subs.forEach((l, i) => drawText(c, l, x + 24, ty + 15 + i * 9, HUI.paper)); c.globalAlpha = 1;
  return [x, ty, x + bw, ty + h, a];
}
