// ============================================================================
//  KNOW WHAT YOU ARE FIGHTING (brief 3.9). Over a foe, a small plate: its name, its health, and a mark of how it would
//  go for you alone against it (●○○ GOOD, ●●○ FAIR, ●●● HARD, and ●●● in red, blinking, HOPELESS). It shows over
//  the foe under the pointer (in a fight too, where the tooltip does not), over the one you are locked with (the last
//  you struck, or that struck you, for a few seconds) and over the first of each kind you see.
//  A kind's page in the bestiary (kept, though the book has not been opened since the witchcraft went: 28-witch.js
//  HSPELL_ON; its word then goes by A FOE NOT MET BEFORE) is written the first time it is truly in view: its feet inside the screen, not a step
//  beyond the edge where the view still draws it out of sight; and its word names the threat of the fight it brings:
//  'outlaw scout: HARD for you (3 of them)'. Outlaws, and a rival warden's men, have pages of their own (they were
//  met and never written: the day-1 scouts brought a page for husks seen at a ruin beside them).
//  And the army panel's word for a raw squad, said where it matters: the first time in a raid that a soldier of a
//  RABBLE squad runs off after a foe who flees, what that is, and what drilling does about it, once.
//  Numbers: BALANCE_CONFIG.know (00-balance/1-balance.js). Hooks: 74-sight.js hSightHit (the lock), 30-bestiary.js
//  hBestTick (the pages and kills), 66-odds.js hOddsMarks (a band's tag moves up over a plate), 8-panels.js (the
//  plates are drawn), 69-first-hour.js hHintsTick (RABBLE).
// ============================================================================
const HKNOW = { lock: null, lockT: -1e9, first: [], tag: new Map() };
function hKnowBegin() { HKNOW.lock = null; HKNOW.lockT = -1e9; HKNOW.first = []; HKNOW.tag = new Map(); }
const HKNOW_DOTS = { GOOD: 1, FAIR: 2, HARD: 3, HOPELESS: 3 };
// a raider's or an outlaw's trade, in a word
const HRK_N = { shield: 'shield-bearer', brute: 'brute', spear: 'spearman', archer: 'archer', torch: 'fire-raiser', thief: 'thief', captain: 'captain' };
// one of a rival warden's hall (not an outlaw)
const hHeldMan = u => { const s = u.site >= 0 && HC.sites[u.site]; return !!(s && s.kind === 'hold'); };
// the page a unit is written on: its own kind's, or the outlaws', or a rival warden's men's ('' for none)
function hBestKey(u) {
  if (!u) return ''; const k = u.bk || u.pk; if (HBEST[k]) return k; if (!u.rcls) return '';
  return u.raid || hHeldMan(u) ? 'raider' : 'outlaw';
}
// what a foe is called on its plate: 'outlaw scout', "Dagny's archer", 'a fire-raiser', 'wolf, the leader', 'Hrolf'
function hFoeName(u) {
  const bare = s => String(s || '').replace(/^(a|an) /, '');
  if (u.boss || (u.cap && u.rcls)) return bare(u.name) || 'captain';
  if (u.rcls) {
    const w = HRK_N[u.rcls] || u.rcls;
    if (u.raid) { const rv = HS.rivals[u.raid.ri]; return u.rcls === 'thief' || u.rcls === 'torch' || !rv ? w : rv.n + "'s " + w; }
    if (hHeldMan(u)) { const s = String(u.name || ''), i = s.indexOf("'s "); return i > 0 ? s.slice(0, i) + "'s " + w : w; }
    return /scout/.test(u.name || '') ? 'outlaw scout' : 'outlaw ' + w;
  }
  const B = HBEST[hBestKey(u)]; if (B) return B.n.toLowerCase() + (u.cap ? ', the leader' : '');
  return bare(u.name) || 'foe';
}
// how it would go for you alone against it (the odds' own four words), kept a half second
function hFoeTag(u) {
  const c = HU.cmd, t = HU.t, m = HKNOW.tag.get(u); if (!c) return 'FAIR'; if (m && t - m[1] < 30) return m[0];
  const tag = hOddsTag(hOdds(hUnitPow(c) * HODDS().you / max(.01, hUnitPow(u)))); if (HKNOW.tag.size > 200) HKNOW.tag.clear(); HKNOW.tag.set(u, [tag, t]); return tag;
}
// the band a unit fights in: its squad's living, or itself alone
function hBandOf(u) { const q = u.sq; if (q && q.units) { const L = q.units.filter(o => hAlive(o) && o.team === u.team && !o.prey); if (L.length) return L; } return [u]; }

// ---------------- the lock ----------------
// (74-sight.js hSightHit, on every blow that lands) the last foe you struck; or, with none struck this past second,
// the last that struck you
function hKnowHit(a, v) {
  const c = HU.cmd; if (!c) return;
  if (a === c && v !== c && hFoeSide(v)) { HKNOW.lock = v; HKNOW.lockT = HU.t; }
  else if (v === c && hFoeSide(a) && (HKNOW.lock !== a) && (HU.t - HKNOW.lockT > 60 || !hAlive(HKNOW.lock))) { HKNOW.lock = a; HKNOW.lockT = HU.t; }
}

// ---------------- first sight ----------------
// its feet inside the screen by know.edge, and not lying hidden in the trees
function hInView(u) {
  const E = BALANCE_CONFIG.know.edge; if (!TOWN.vw || u.hid) return false; if (u.lurk && hVeil(u) < .5) return false;
  return u.x > TOWN.vl + E && u.x < TOWN.vl + TOWN.vw - E && u.y > TOWN.vt + E + 14 && u.y < TOWN.vt + TOWN.vh - E;
}
// (30-bestiary.js hBestTick, every half second) the first of a kind truly in view: its page, its word, and its plate
// over it a while
function hKnowSight() {
  const W = HS.witch, c = HU.cmd, t = HU.t, F = HKNOW.first; if (!W || !c) return;
  for (let i = F.length - 1; i >= 0; i--) if (t - F[i].t > BALANCE_CONFIG.know.first || !hAlive(F[i].u)) F.splice(i, 1);
  for (const u of HU.list) {
    if (!u.onScreen || u.dead || u.gone || u.team === 0) continue; const bk = hBestKey(u); if (!bk || W.seen[bk] || !hInView(u)) continue;
    W.seen[bk] = [1, 0]; G.dirty = true; F.push({ u, t });
    const L = hBandOf(u), n = L.length, tag = hFieldOdds(hBandPow(L), c.x, c.y, HODDS().near, false).tag;
    hToast(HSPELL_ON ? 'THE BESTIARY: A NEW PAGE' : 'A FOE NOT MET BEFORE', hFoeName(u) + ': ' + tag + ' for you' + (n > 1 ? ' (' + n + ' of them)' : ''), '#c58cf2', HWIC.best, { keep: 1 });
  }
}

// ---------------- the plates ----------------
// who wears one now, at most know.most: the one under the pointer, the one locked, the first seen
function hKnowWho() {
  const C = BALANCE_CONFIG.know, t = HU.t, out = [], add = u => { if (out.length < C.most && u && hAlive(u) && !u.gone && u.onScreen && hFoeSide(u) && !out.includes(u)) out.push(u); };
  if (!mobileDevice) add(TOWN.hoverUnit);
  if (t - HKNOW.lockT < C.lock) add(HKNOW.lock);
  for (const f of HKNOW.first) if (t - f.t < C.first) add(f.u);
  return out;
}
// (8-panels.js, over the world, under the panels) each plate over its foe's head. Returns how many were drawn
function hKnowPlates(c, uw, uh) {
  if (!HS || !HU.cmd || UI.open || G.dialog || hMsgDown() || !TOWN.vw) return 0; const L = hKnowWho(), k = TOWN.z / VS.ui;
  for (const u of L) hKnowPlate(c, u, k, uw, uh); return L.length;
}
// the box a body is drawn in, in the world's pixels: [left, top (the head, as 28-witch.js hWitchOver has it), right, feet]
function hBodyBox(u) {
  const L = u.look, kk = L ? L.k || 1 : 1, hgt = L && L.man ? 24 * kk : (L && L.ht || 14) * kk, hw = (L && L.man ? 8 : 13) * kk;
  return [u.x - hw, u.y - hgt - (u.fly ? 18 : 0), u.x + hw, u.y];
}
// where a foe's plate goes: [x, y, w] in the panels' pixels, over its head. It goes up over anyone whose body it would
// lie across (a wolf just behind the leader, the warden at its side): a fight's every body stays in sight (3.8)
function hKnowAt(u, k, uw, uh) {
  const nm = hFoeName(u), w = textW(nm) + 5 + textW('●●●') + 8, x = clamp(round((u.x - TOWN.vl) * k - w / 2), 2, uw - w - 2);
  let y = round((hBodyBox(u)[1] - TOWN.vt) * k) - 17;
  for (let n = 0; n < 3; n++) {
    let up = y; for (const o of HU.list) { if (o === u || !o.onScreen || o.dead || o.gone || o.hid) continue; const b = hBodyBox(o), x0 = (b[0] - TOWN.vl) * k, x1 = (b[2] - TOWN.vl) * k, y0 = (b[1] - TOWN.vt) * k, y1 = (b[3] - TOWN.vt) * k;
      if (x1 > x && x0 < x + w && y1 > y && y0 < y + 15) up = min(up, round(y0) - 17); }
    if (up === y) break; y = up;
  }
  return [x, clamp(y, 2, uh - 18), w, nm];
}
function hKnowPlate(c, u, k, uw, uh) {
  const [x, y, w, nm] = hKnowAt(u, k, uw, uh), tag = hFoeTag(u), n = HKNOW_DOTS[tag], nw = textW(nm), f = clamp(u.hp / max(1, u.maxhp), 0, 1), bw = w - 8;
  hPlate(c, x, y, w, 15, 'glass');
  textS(c, nm, x + 4, y + 2, u.cap || u.boss ? '#ffd35a' : '#ff9a8a');
  if (!(tag === 'HOPELESS' && (HU.t >> 4) & 1)) textS(c, '●'.repeat(n) + '○'.repeat(3 - n), x + 4 + nw + 5, y + 2, HODDS_COL[tag]);
  c.fillStyle = '#1a1014'; c.fillRect(x + 4, y + 10, bw, 3); c.fillStyle = f > .5 ? '#e2483b' : f > .25 ? '#ff9a3d' : '#ffd35a'; c.fillRect(x + 4, y + 10, round(bw * f), 3);
  c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x + 4, y + 10, round(bw * f), 1);
}

// ---------------- RABBLE, where it matters ----------------
// (69-first-hour.js hHintsTick) in a raid, the first soldier of a raw squad running after a foe who flees (a drilled
// squad lets the beaten go: 16-squads.js hPick), still know.rabble behind them
function hKnowHints(u) {
  const T = HS.told; if (T.rabble || !hRaidOn()) return; const R = BALANCE_CONFIG.know.rabble;
  for (const q of HARMY.q) {
    if (!q || !q.n || q.dl >= 2 || !q.units) continue;
    for (const o of q.units) {
      const f = o.tgt; if (!hAlive(o) || !hAlive(f) || f.team === 0 || !(f.flee > 0) || hypot(o.x - f.x, o.y - f.y) < R) continue;
      const who = o.a && o.a.n ? o.a.n : 'A soldier', sq = o.a && HSQ[o.a.sq] ? HSQ[o.a.sq].n : '';
      if (hHint('rabble', 'RABBLE: ' + who + ' ran off after one who fled. A raw squad' + (sq ? ' (' + sq + ')' : '') + ' chases whoever runs and breaks its line; drill it (' + hKey('army') + ') and it holds, and picks its foes.', { ic: HUI_IC.sword, col: '#ffd35a' })) T.rabble = 1;
      return;
    }
  }
}
