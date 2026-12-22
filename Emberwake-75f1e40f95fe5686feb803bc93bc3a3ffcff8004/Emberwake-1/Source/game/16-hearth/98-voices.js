// ================= WHAT THE OTHERS SAY =================
// The game itself keeps quiet (63-calm.js: QUEST POPUPS off, nothing is told over the world). But a friend who speaks to
// you is not the game talking: what they say, who has come and who has gone, a hand held out to you, a call, a fall, what
// your role here lets you do. That has a few lines of its own at the left, over your life and your squads (on a phone,
// under them), for some seconds. While you type, the last of them stand by the box again, however old. Over an open book
// or map only the newest shows, at the foot of the screen. With QUEST POPUPS on, the news tells all of it, and nothing is
// drawn here (hSay0, 98-together.js, is where every one of them goes in any case: the chronicle keeps them).
const HCOV = { L: [], w: '', box: null };   // (the lines, the world they were said in, and where they stood when last drawn)
function hCoWord(text, col, o) {
  hSay0(text, col, o); if (HWORN.ear && HWORN.ear.no) return;   // (why a press came to nothing is already said over the thing itself: 97-worn.js)
  if (HCOV.w !== WORLD.id) { HCOV.w = WORLD.id; HCOV.L.length = 0; }
  const n = o && o.n || '', s = String(text).slice(n ? n.length + 2 : 0).slice(0, 240), Q = HCOV.L[HCOV.L.length - 1];
  if (Q && Q.s === s && Q.n === n && !n) { Q.t = 0; return; }   // (the same word again: it only stays a little longer)
  HCOV.L.push({ n, s, col: n ? HUI.paper : col || HUI.paper, t: 0 }); if (HCOV.L.length > 12) HCOV.L.shift();
}
function hCoVoiceTick() { for (const q of HCOV.L) q.t++; }

// ---------------- where ----------------
// the box you type in: [x, y, width]. Over what stands at the bottom left; on a phone high up, clear of its keyboard
function hCoChatAt() {
  const uw = VS.uw, B = TOWN.bnr; if (mobileDevice && B) return [B.x0, min(B.lb + 2, round(VS.uh * .36)), min(200, uw - B.x0 - HUD_M)];
  return [HUD_M, (TOWN.leftTop || VS.uh - 60) - 13 - HUD_GAP, min(240, uw - HUD_M * 2)];
}
// a line in its own letters. The game's own type has only plain English in it: a line with anything else in it is drawn
// in the browser's, so that a friend can say it as they write it
const HCOV_FONT = '8px sans-serif';
const hCoOwnType = s => { for (const ch of s) if (ch !== ' ' && !Font.g[ch]) return false; return true; };
// broken into lines no wider than w, the first of them no wider than `first` (the speaker's name stands before it); a word
// too long for any line, or a language that puts no spaces between its words, is broken where the room ends
function hCoWrap(s, w, first, meas) {
  const out = []; let line = '', room = first;
  for (const word of s.split(' ')) {
    const t = line ? line + ' ' + word : word; if (meas(t) <= room) { line = t; continue; }
    let q = Array.from(word); if (line) { out.push(line); line = ''; room = w; } else if (room < w && meas(word) <= w) { out.push(''); room = w; }
    while (q.length > 1 && meas(q.join('')) > room) { let k = q.length - 1; while (k > 1 && meas(q.slice(0, k).join('')) > room) k--; out.push(q.slice(0, k).join('')); q = q.slice(k); room = w; }
    line = q.join('');
  }
  out.push(line); return out;
}
function hCoLay(c, q, w) {
  if (q.w === w) return q; q.w = w; q.own = hCoOwnType(q.s); const nw = q.n ? textW(q.n + ':') + 4 : 0; let meas = textW;
  if (!q.own) { c.save(); c.font = HCOV_FONT; meas = s => ceil(c.measureText(s).width); }
  q.L = hCoWrap(q.s, w, w - nw, meas); q.nw = nw; q.wide = max(...q.L.map((l, i) => meas(l) + (i ? 0 : nw))); if (!q.own) c.restore(); return q;
}
// one of them, on a strip of dark glass
function hCoVoice(c, q, x, y, a) {
  const h = q.L.length * 9 + 3; c.globalAlpha = a; c.fillStyle = 'rgba(18,13,31,.74)'; c.fillRect(x, y, q.wide + 8, h); c.fillStyle = q.n ? HUI.gold : q.col; c.fillRect(x, y, 1, h);
  if (q.n) textS(c, q.n + ':', x + 4, y + 2, HUI.gold);
  q.L.forEach((l, i) => {
    const lx = x + 4 + (i ? 0 : q.nw), ly = y + 2 + i * 9; if (q.own) { textS(c, l, lx, ly, q.col); return; }
    c.save(); c.font = HCOV_FONT; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = '#0e0b14'; c.fillText(l, lx + .5, ly + 7.5); c.fillStyle = q.col; c.fillText(l, lx, ly + 7); c.restore();
  });
  c.globalAlpha = 1; return h;
}
function hCoVoices(c) {
  HCOV.box = null; if (!WORLD.hearth || !HS || G.state !== 'play' || G.dialog || hQuestOn() || HCOV.w !== WORLD.id || !HCOV.L.length) return;
  const B = HCOK().words, uw = VS.uw, uh = VS.uh, mob = mobileDevice, typing = !!COOP.chatOpen, open = !!UI.open, gap = 2;
  const L = HCOV.L.filter(q => typing || q.t < B[1]).slice(open ? -1 : -B[0]); if (!L.length) return; const fade = q => typing ? 1 : clamp((B[1] - q.t) / 60, 0, 1);
  if (open) { const q = hCoLay(c, L[0], min(300, uw - 40)), h = q.L.length * 9 + 3; hCoVoice(c, q, round((uw - q.wide - 8) / 2), uh - h - 2, fade(q)); return; }
  const at = hCoChatAt(), P = TOWN.bnr, x = mob && P ? P.x0 : HUD_M, w = mob ? max(90, min(200, (P ? P.r : uw) - x - 8)) : 220; let x1 = 0, y0 = 1e9, y1 = 0; const did = (q, y, h) => { x1 = max(x1, x + q.wide + 8); y0 = min(y0, y); y1 = max(y1, y + h); };
  if (mob) {   // (from the column's end down: the newest first where the stick leaves no room for all)
    let y = typing ? at[1] + 16 : (P ? P.lb : 60) + 2; const S = []; let yy = y;
    for (let i = L.length - 1; i >= 0; i--) { const q = hCoLay(c, L[i], w), h = q.L.length * 9 + 3; if (yy + h > uh - 4 || !touchClear(x, y, q.wide + 8, yy + h - y)) break; yy += h + gap; S.unshift(q); }
    for (const q of S) { const h = hCoVoice(c, q, x, y, fade(q)); did(q, y, h); y += h + gap; }
  } else {
    let y = (typing ? at[1] : TOWN.leftTop || uh - 60) - HUD_GAP;
    for (let i = L.length - 1; i >= 0; i--) { const q = hCoLay(c, L[i], w), h = q.L.length * 9 + 3; if (y - h < uh * .3) break; y -= h; hCoVoice(c, q, x, y, fade(q)); did(q, y, h); y -= gap; }
  }
  if (x1) HCOV.box = [x, y0, x1 - x, y1 - y0];
}
// drawn last, with the box that is typed in (10-interface/1-menus-and-hud.js: after the panels, so over an open book too)
const drawChatBox0 = drawChatBox;
drawChatBox = function (c) { hCoVoices(c); drawChatBox0(c); };
