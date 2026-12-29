// what lies on what, on the screen as it is drawn now (and which words of it are broken in two): every line of words, every button and every plate of one frame is
// noted with its box, and __tidy() says which of them are in each other's way. (tidy.py)
//   __tidy()        -> [[what is wrong, the words, what they lie on, box, box], ...]
//   __tidyPlates()  -> the plates of the screen on foot that lie across each other or across a thumb's button
//   __tidyEdge()    -> words whose foot a button covers, or whose head stands in one: letters are 7 high, and __tidy lets a line
//                      and a button share a pixel or two. (Not where a card lies over the words.) [[the words, the button, box, box], ...]
//   __tidyCut()     -> sentences that stop short: their first lines stand on the screen, and their last words nowhere on it.
//                      [[the last line said, the words left out, the whole of it], ...]
//   __tidyBits()    -> what is left of a sentence the plain style leaves unsaid: a line of it with no small letters in it (a
//                      number, a word in capitals) is said, and the rest of it is not. [[the line said, the whole of it], ...]
//   __tidyOver()    -> on foot, what stands over the world on something else that does: every plate of any kind (the task's
//                      parchment, a card, a panel, the big words' scroll) across another that is not part of it, words under or
//                      over a plate that is not theirs, a plate off the screen or under a thumb's button, a loose button on a
//                      plate. [[what is wrong, the one (its kind: its first words), the other, box, box], ...] (narrow.py)
//   __tidyBox(x, y, w, h) -> what of the frame last looked at a box lies on, one the page itself lays over the picture (the
//                      line that is typed in to a friend): a plate, words, a button, a thumb's button. [[what, which, box], ...]
//   __tidySaid(lines) -> how many of those lines of words stand on the screen now (it looks afresh)
(() => {
  const R = window.__T = { on: false, T: [], B: [], P: [], S: [], H: [], C: [], L: [], W: new Map(), X: new Map(), own: 0, n: 0, c: null, k: 1 };
  const box = (c, x, y, w, h) => { const m = c.getTransform(), k = R.k; return [(m.a * x + m.e) / k, (m.d * y + m.f) / k, w * m.a / k, h * m.d / k]; };
  const txt = (c, s, x, y, col, sc) => { s = String(s); if (!s.trim() || c.globalAlpha < .06) return; if (HIT_CLIP && c === R.c) { const q = box(c, x, y, 1, 7); if (q[1] + q[3] <= HIT_CLIP.y0 || q[1] >= HIT_CLIP.y1) { R.C.push(s); return; } } if (textHushed(s, col)) { R.H.push(s); return; } R.T.push({ s, q: box(c, x, y, textW(s) * (sc || 1) - 1, 7 * (sc || 1)), own: R.own, n: R.n++, c: !!HIT_CLIP, col }); };
  for (const n of ['drawText', 'textS', 'textO']) { const f0 = window[n]; window[n] = function (...a) { if (R.on && a[0] === R.c) txt(a[0], a[1], a[2], a[3], a[4], a[5]); return f0.apply(this, a); }; }
  const w0 = wrapText; window.wrapText = function (...a) { const L = w0.apply(this, a); if (L.length > 1) for (const l of L) R.W.set(l, L); if (R.on && L.length > 1) R.L.push(L); if (R.on && L.join(' ') !== String(a[0]).split('\n').join(' ')) for (const l of L) R.X.set(l, String(a[0])); return L; };
  const p0 = hPlate; window.hPlate = function (c, x, y, w, h, st, ...r) { if (R.on && c === R.c) R.P.push({ q: box(c, x, y, w, h), st: st || 'card', n: R.n++, a: c.globalAlpha }); return p0.call(this, c, x, y, w, h, st, ...r); };
  // (the big words' scroll, with its two rolls: a plate of its own kind, for __tidyOver alone)
  const s0 = hScroll; window.hScroll = function (c, cx, y, w, h, ...r) { if (R.on && c === R.c) R.S.push({ q: box(c, cx - w / 2 - 8, y - 6, w + 16, h + 12), st: 'scroll', n: R.n++, a: c.globalAlpha }); return s0.call(this, c, cx, y, w, h, ...r); };
  // (what a friend said, on foot: the dark strip under it is a plate of its own kind, 'say'. The game draws it as a plain
  // bar, not through hPlate, and its words under a card read as that card's own, run out over its foot)
  if (typeof hCoVoice === 'function') { const v0 = hCoVoice; window.hCoVoice = function (c, q, x, y, a) { if (R.on && c === R.c) R.P.push({ q: box(c, x, y, q.wide + 8, q.L.length * 9 + 3), st: 'say', n: R.n++, a }); return v0.call(this, c, q, x, y, a); }; }
  const b0 = hBtn; window.hBtn = function (c, x, y, w, h, lab, ...r) { if (!R.on || c !== R.c) return b0.call(this, c, x, y, w, h, lab, ...r); const was = R.own; R.own = ++R.n; R.B.push({ q: box(c, x, y, w, h), lab, own: R.own, n: R.n }); try { return b0.call(this, c, x, y, w, h, lab, ...r); } finally { R.own = was; } };
  const cut = (a, b, m) => min(a[0] + a[2], b[0] + b[2]) - max(a[0], b[0]) > m && min(a[1] + a[3], b[1] + b[3]) - max(a[1], b[1]) > m, inn = (a, b) => a[0] >= b[0] - 1 && a[1] >= b[1] - 1 && a[0] + a[2] <= b[0] + b[2] + 1 && a[1] + a[3] <= b[1] + b[3] + 1, r = q => q.map(v => round(v));
  const frame = () => { R.X.clear(); R.C = []; R.L = []; R.T = []; R.H = []; R.B = []; R.P = []; R.S = []; R.n = 1; R.own = 0; R.k = VS.ui; const d0 = drawUI; window.drawUI = function (c) { R.c = c; R.on = true; try { return d0.apply(this, arguments); } finally { R.on = false; } }; try { render(1); } finally { window.drawUI = d0; } };
  // the box of whatever a press reaches a little outside what is drawn; and a list that scrolls is cut at its frame: words
  // past the foot of the screen are such a list's next lines, not a fault. (Words over the foot of a page are that page's
  // own: not the words of a plate drawn after it that stands lower down the screen, as the fire's words do under a question)
  window.__tidy = () => {
    frame(); const uw = VS.uw, uh = VS.uh, out = [], float = UI.open === 'wartable' && HWT.tab === 'table' && HWT.sel ? R.P.filter(p => p.st === 'card').slice(-1) : [], late = R.P.filter(p => p.st === 'panel' || p.st === 'tip' || float.includes(p)), thumbs = touchRects(), under = (a, b) => late.some(p => p.n > a.n && p.n < b.n && cut(p.q, a.q, 0));
    let T = R.T.filter(t => { for (const p of late) if (p.n > t.n && cut(t.q, p.q, .5)) { if (!inn(t.q, p.q) && p.st === 'panel') out.push(['cut by a panel', t.s, '', r(t.q), r(p.q)]); return false; } return true; }).filter(t => t.q[1] < uh && !/^\d$/.test(t.s));   // (one digit: a count on a button's corner)
    for (const t of T) if (t.q[0] < 0 || t.q[0] + t.q[2] > uw + .5 || t.q[1] < 0) out.push(['words off the screen', t.s, '', r(t.q)]);
    for (const t of T) if (/[^.]\.\.$/.test(t.s)) out.push(['words cut short', t.s, '', r(t.q)]);
    for (const t of T) if (R.X.has(t.s)) out.push(['a word broken in two', t.s, R.X.get(t.s), r(t.q)]);
    for (const t of T) if (t.q[3] * VS.ui * VS.css < 4) out.push(['words too small to read', t.s, '', r(t.q)]);   // (under four of the screen's own dots high)
    // (and never smaller than the game's own floor: a line that will not fit is drawn smaller only down to readable.shrink of
    // its size, or readable.shrinkCard on a card of the upgrade trees. A long name on the war table's map was squeezed to six
    // tenths in a thin window, and could not be read; so was III on a button of a phone's soldiers page)
    const lo = Math.min(BALANCE_CONFIG.readable.shrink, BALANCE_CONFIG.readable.shrinkCard || 1);
    for (const t of T) if (t.q[3] < 7 * lo - .05) out.push(['words squeezed too small', t.s, String(Math.round(t.q[3] / 7 * 100) / 100), r(t.q)]);
    for (const b of R.B) if (b.q[0] < 0 || b.q[0] + b.q[2] > uw + .5) out.push(['a button off the screen', b.lab, '', r(b.q)]);
    for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) { const a = T[i], b = T[j]; if (!(a.s === b.s && abs(a.q[0] - b.q[0]) < 2) && cut(a.q, b.q, 1.2)) out.push(['words on words', a.s, b.s, r(a.q), r(b.q)]); }
    for (const t of T) for (const b of R.B) if (t.own !== b.own && cut(t.q, b.q, 1.2) && !under(b, t) && !under(t, b)) out.push(['words on a button', t.s, b.lab, r(t.q), r(b.q)]);
    for (let i = 0; i < R.B.length; i++) for (let j = i + 1; j < R.B.length; j++) if (cut(R.B[i].q, R.B[j].q, 1.2) && !under(R.B[i], R.B[j])) out.push(['a button on a button', R.B[i].lab, R.B[j].lab, r(R.B[i].q), r(R.B[j].q)]);
    for (const t of T) { let m = null; for (const p of R.P) if (p.n < t.n && !under(p, t) && t.q[0] >= p.q[0] - .5 && t.q[0] < p.q[0] + p.q[2] && t.q[1] >= p.q[1] - 4 && t.q[1] < p.q[1] + p.q[3] && (!m || p.q[2] * p.q[3] < m.q[2] * m.q[3])) m = p; if (m && t.q[0] + t.q[2] > m.q[0] + m.q[2] + .5) out.push(['words past their plate', t.s, m.st, r(t.q), r(m.q)]); }
    for (const p of late) if (p.st === 'panel') for (const t of T) if (t.n > p.n && t.q[0] >= p.q[0] && t.q[0] + t.q[2] <= p.q[0] + p.q[2] && t.q[1] >= p.q[1] && t.q[1] + t.q[3] > p.q[1] + p.q[3] - 1 && !t.c && !under(p, t) && !R.P.some(m => m.n > p.n && m.n < t.n && inn(t.q, m.q))) out.push(['words over the foot of the page', t.s, '', r(t.q), r(p.q)]);
    for (const q of thumbs) { for (const t of T) if (cut(t.q, q, 2)) out.push(["words under a thumb's button", t.s, '', r(t.q), r(q)]); for (const b of R.B) if (cut(b.q, q, 2)) out.push(["a button under a thumb's button", b.lab, '', r(b.q), r(q)]); }
    const seen = new Set(); return out.filter(o => { const k = o.slice(0, 3).join('|'); if (seen.has(k)) return false; seen.add(k); return true; });
  };
  window.__tidyEdge = () => { frame(); const out = []; for (const t of R.T) for (const b of R.B) if (t.own !== b.own && min(t.q[0] + t.q[2], b.q[0] + b.q[2]) - max(t.q[0], b.q[0]) > 1.2 && min(t.q[1] + t.q[3], b.q[1] + b.q[3]) - max(t.q[1], b.q[1]) > .4 && !cut(t.q, b.q, 1.2) && !R.P.some(p => p.n > t.n && p.n < b.n && cut(p.q, t.q, 0))) out.push([t.s, b.lab, r(t.q), r(b.q)]); return out; };
  window.__tidyBits = () => { frame(); const H = new Set(R.H), out = []; for (const t of R.T) { const L = R.W.get(t.s); if (L && L.some(l => l !== t.s && H.has(l))) out.push([t.s, L.join(' / ')]); } return out; };
  // (its last words, as they are said: a sentence measured at one width and drawn at another has other lines, and the same
  // words. One at the foot of a list that scrolls goes on under it. And one said without the price in brackets at its end,
  // where a page has no room for all of it (6-army.js hBookArmy), is not cut off: that shorter sentence is on the page
  // whole, every line of it, or as one line. Nor is one that begins as another does, when every copy of the line they share
  // goes on as that other one: this one is further down its list, and not on the page at all)
  window.__tidyCut = () => {
    frame(); const all = ' ' + [...R.T.map(t => t.s), ...R.H, ...R.C].join(' ') + ' ', said = new Map(R.T.map(t => [t.s, t])), out = [];
    const lists = [...KIT.scrollers.map(b => [b.x, b.y, b.w, b.h]), ...R.P.filter(p => p.st === 'inset').map(p => p.q)], under = q => lists.some(b => cut(q, [b[0], b[1] + b[3] - 26, b[2], 30], 0));   // (the chronicle's last line leaves room for its count)
    const whole = new Set(R.L.filter(L => L.every(l => said.has(l))).map(L => L.join(' '))), short = L => { const s = L.join(' '), q = s.replace(/ \([^()]*\)$/, ''); return q !== s && (whole.has(q) || said.has(q)); };
    const times = s => R.T.filter(t => t.s === s).length, other = (L, n) => { const on = new Set(); for (const K of R.L) if (K.length > n && said.has(K[n]) && L.slice(0, n).every((l, i) => K[i] === l)) on.add(K[n]); let k = 0; for (const s of on) k += times(s); return k > 0 && k >= times(L[n - 1]); };
    for (const L of R.L) { const n = L.findIndex(l => !said.has(l)), end = L.join(' ').split(' ').slice(-2).join(' '); if (n > 0 && !all.includes(' ' + end) && !R.H.includes(L[n]) && !under(said.get(L[n - 1]).q) && !short(L) && !other(L, n)) out.push([L[n - 1], L.slice(n).join(' '), L.join(' '), r(said.get(L[n - 1]).q)]); }
    return out;
  };
  window.__tidyPlates = () => {
    frame(); const L = R.P.filter(p => p.st === 'hud' || p.st === 'glass' || p.st === 'panel'), out = []; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (cut(L[i].q, L[j].q, 1.2) && !inn(L[j].q, L[i].q)) out.push([r(L[i].q), r(L[j].q)]);
    for (const q of touchRects()) for (const p of L) if (cut(p.q, q, 2)) out.push(['thumb', r(q), r(p.q)]);
    return { n: L.length, out };
  };
  // (a plate is part of another when it lies inside one drawn before it; words are a plate's own when they begin on it. One
  // that is fading in or out, under a third solid, is not looked at; nor the tip under the pointer. hides: a plate of the HUD
  // that covers words written on an earlier one is no part of it, though it lies inside it: it was laid on them. The
  // squads' rows inside a tall plate of word of a thing done were taken for a part of it, and never measured)
  window.__tidyOver = () => {
    frame(); const uw = VS.uw, uh = VS.uh, out = [], P = R.P.concat(R.S).filter(p => p.a > .3 && p.q[2] > 3 && p.q[3] > 3 && p.st !== 'tip').sort((a, b) => a.n - b.n), HUDK = { hud: 1, glass: 1, parch: 1 };
    const hides = (q, p) => HUDK[q.st] && HUDK[p.st] && R.T.some(t => t.n > q.n && t.n < p.n && t.q[0] >= q.q[0] - 1 && t.q[0] < q.q[0] + q.q[2] && t.q[1] >= q.q[1] - 4 && t.q[1] < q.q[1] + q.q[3] && cut(t.q, p.q, 1)), top = P.filter((p, i) => !P.some((q, j) => j < i && inn(p.q, [q.q[0] - 1, q.q[1] - 1, q.q[2] + 2, q.q[3] + 2]) && !hides(q, p)));
    const T = R.T.filter(t => t.q[1] < uh), own = t => { let m = null; for (const p of top) if (p.n < t.n && t.q[0] >= p.q[0] - 1 && t.q[0] < p.q[0] + p.q[2] && t.q[1] >= p.q[1] - 4 && t.q[1] < p.q[1] + p.q[3]) m = p; return m; }; for (const t of T) t.o = own(t);
    const name = p => { const t = T.find(t => t.o === p); return p.st + ': ' + (t ? t.s.slice(0, 28) : ''); };
    for (let i = 0; i < top.length; i++) for (let j = i + 1; j < top.length; j++) if (cut(top[i].q, top[j].q, 1.5)) out.push(['a plate on a plate', name(top[i]), name(top[j]), r(top[i].q), r(top[j].q)]);
    for (const t of T) for (const p of top) if (p !== t.o && cut(t.q, p.q, 1) && !(t.o && cut(t.o.q, p.q, 1.5))) out.push([p.n > t.n ? 'words under a plate' : 'words over a plate', t.s.slice(0, 40), name(p), r(t.q), r(p.q)]);
    for (const p of top) if (p.q[0] < -.5 || p.q[1] < -.5 || p.q[0] + p.q[2] > uw + .5 || p.q[1] + p.q[3] > uh + .5) out.push(['a plate off the screen', name(p), '', r(p.q)]);
    for (const q of touchRects()) for (const p of top) if (cut(p.q, q, 2)) out.push(["a plate under a thumb's button", name(p), '', r(p.q), r(q)]);
    for (const b of R.B) if (!top.some(p => p.n < b.n && inn(b.q, [p.q[0] - 2, p.q[1] - 2, p.q[2] + 4, p.q[3] + 4]))) for (const p of top) if (cut(b.q, p.q, 1.5)) out.push(['a button on a plate', String(b.lab || ''), name(p), r(b.q), r(p.q)]);
    return out;
  };
  // (__tidyBox takes no new look: it answers for the frame __tidy or __tidyOver looked at)
  window.__tidyBox = (x, y, w, h) => { const q = [x, y, w, h], out = []; for (const p of R.P.concat(R.S)) if (p.a > .3 && p.st !== 'tip' && cut(p.q, q, 1)) out.push(['a plate', p.st, r(p.q)]); for (const t of R.T) if (cut(t.q, q, 1)) out.push(['words', t.s.slice(0, 40), r(t.q)]); for (const b of R.B) if (cut(b.q, q, 1)) out.push(['a button', String(b.lab || ''), r(b.q)]); for (const b of touchRects()) if (cut(b, q, 2)) out.push(["a thumb's button", '', r(b)]); return out; };
  window.__tidySaid = L => { frame(); const W = new Set(R.T.map(t => t.s)); return (L || []).filter(l => l && W.has(l)).length; };
  return 1;
})()
