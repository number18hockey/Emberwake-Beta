// ============================================================================
//  THE FALLEN (brief 1.6). A soldier's death is a moment: a card of their own (name, days served, deeds, where they
//  fell), a marker in the burial ground by the healer (or the Keep), a blow to their squad's heart and the town's, and
//  their name on the roll in ARMY. Banners name the cost in red on a line of their own; companions (emberkin, the pack)
//  count in every summary and the summary never says everyone stands while someone lies abed; names stay unique among
//  the living and the recent dead; a promotion won in a raid waits for the report card. Numbers: BALANCE_CONFIG.death.
// ============================================================================
const HDEATH = () => BALANCE_CONFIG.death;
// the burial ground: by the healer if there is one, else by the Keep; small markers in rows just north of its lot
function hGraveAt(i) {
  const key = hKindOn('healer') || HKEEP, B = hLotBox(key, (HS.lots[key] || {}).lv || 1), row = (i / 6) | 0, col = i % 6;
  return [round(B[0] + 5 + col * 8), round(B[1] - 7 - row * 8)];
}
function hGravesDraw(c, al) {
  const S = HS; if (!S || !S.fallen || !S.fallen.length) return; const n = min(S.fallen.length, 30), vl = TOWN.vl - 10, vt = TOWN.vt - 10, vr = TOWN.vl + TOWN.vw + 10, vb = TOWN.vt + TOWN.vh + 10;
  c.globalAlpha = .9;   // (not al: that is the step between two ticks, and the stones flickered with it)
  for (let i = 0; i < n; i++) { const [x, y] = hGraveAt(i); if (x < vl || x > vr || y < vt || y > vb) continue; c.fillStyle = '#4a4650'; c.fillRect(x - 1, y - 6, 2, 7); c.fillRect(x - 3, y - 4, 6, 1); c.fillStyle = '#9a9cae'; c.fillRect(x - 1, y - 6, 1, 1); c.fillRect(x - 3, y - 4, 1, 1); if (i === n - 1 && S.fallen.length) { c.fillStyle = '#6b5a3a'; c.fillRect(x - 4, y + 1, 8, 1); } }
  c.globalAlpha = 1;
}
// the words on a marker: whose it is, and where and when they fell (read by a warden who stops beside it: 97-worn.js; the
// ledger has the roll)
const hGraveWords = f => f[0] + ', ' + f[1] + '. day ' + f[2] + ', ' + f[3];
function hGraveTip(x, y) { const S = HS; for (let i = 0; i < min(S.fallen.length, 30); i++) { const g = hGraveAt(i); if (hypot(g[0] - x, g[1] - y) < 6) return hGraveWords(S.fallen[i]); } return ''; }
// a soldier's death, told: their card (in a raid it waits for the report), and the heart of their squad and the town
function hFallenCard(a, where) {
  const S = HS, D = HDEATH(), d = hTownDay(), days = a.day ? max(0, d - a.day) : -1, deeds = [], r = hRankOf(a);
  if (a.k) deeds.push(a.k + (a.k === 1 ? ' foe put down' : ' foes put down')); if (r) deeds.push(HRANK[r].toLowerCase()); if (a.raids) deeds.push(a.raids + (a.raids === 1 ? ' raid stood' : ' raids stood'));
  const lines = [[HCLS[a.c].n.toLowerCase() + ' of Squad ' + HSQ[a.sq].n + (days < 0 ? '' : days ? ', ' + days + (days === 1 ? ' day' : ' days') + ' under arms' : ', new from the yard'), '#e9dcc0'], [deeds.length ? deeds.join(', ') : 'no deeds yet, and no more to come', '#b9bdd0'], ['fell ' + where + ', day ' + d, '#ff9a8a'], ['a marker stands in the burial ground; the name is cut on the roll in ARMY' + hKeyAfter('army'), '#8b8fa3']];
  if (hRaidOn()) { const R = S.raid; R.cards = R.cards || []; R.cards.push([a.n.toUpperCase() + ' IS DEAD', lines]); } else hReport(a.n.toUpperCase() + ' IS DEAD', '#ff6b6b', lines, 60);
  const q = HARMY.q[a.sq]; for (const o of HU.list) if (o.team === 0 && o.a && hAlive(o)) o.mor = max(0, o.mor - (o.sq === q ? D.squad : D.town));
  S.grief = d; if (!hRaidOn()) sfx('deny', 0);
}
// the raid is told (7-raids.js hRaidEnd): the cards that waited, and the promotions
function hFallenAfter(R) {
  const C = R.cards; R.cards = null;
  if (C && C.length > 2) {   // (many dead in one raid: one card with every name on it, not a pile of them that pushes the raid's own card away)
    const L = C.map(k => [k[0].replace(/ IS DEAD$/, '').toLowerCase().replace(/(^|\s)\S/g, m => m.toUpperCase()) + ', ' + k[1][0][0] + ': ' + k[1][1][0], '#e9dcc0']);
    const W = ['', '', '', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN'][C.length] || String(C.length);
    hReport(W + ' OF YOURS ARE DEAD', '#ff6b6b', L.concat([['markers stand in the burial ground; the names are cut on the roll', '#b9bdd0']]), 60);
  } else if (C) for (const k of C) hReport(k[0], '#ff6b6b', k[1], 60);
  const Q = HARMY.promQ; if (Q && Q.length) { for (const p of Q) hPromSay(p[0], p[1], p[2], p[3]); HARMY.promQ = []; }
}
// a promotion said (6-army.js hXp: at once out of a fight, else here, with the report)
function hPromSay(a, r, P, u) {
  // (6.1: told once: a rank with a perk by its toast, if a toast can come now; else, and a rank alone, by the line)
  const line = a.n + ' has earned it: ' + HRANK[r].toLowerCase() + '.' + (P ? ' ' + P[0] + ': ' + P[1] + '.' : '');
  if (P) hTold(line, '#ffd35a', a.n.toUpperCase() + ': ' + HRANK[r], P[0].toLowerCase() + ': ' + P[1], '#ffd35a', HUI_IC.star); else hSay(line, '#ffd35a');
  if (u && hAlive(u)) { hBark(u, HRANK[r] + '!', '#ffd35a'); hFx('ring', u.x, u.y - 4, { life: 26, r: 18, col: '#ffd35a' }); if (u.onScreen) sfx('newmove', 0); }
}
// the summary's line about the living: never 'every one of yours is on their feet' while someone lies abed, or a
// companion is gone. L: the raid's log (down, saved, fell)
function hFeetLine(L) {
  const S = HS, hurt = S.beasts.filter(b => b.w > 0).length, kin = S.kin.length, pack = S.beasts.filter(b => b.role === 'pack' || b.role === 'heel').length;
  if (!S.army.length && !kin && !pack) return null;
  // (4.12: every soldier's real state, by name, whatever happened in this raid: down where they fell, abed and for how
  //  long, away with a squad, in training, on their feet)
  const st = a => a.dn ? 'down' : a.w > 0 ? 'abed' : a.aw ? 'away' : a.tr > 0 ? 'train' : 'up', by = { down: [], abed: [], away: [], train: [], up: [] }; for (const a of S.army) by[st(a)].push(a);
  if (by.down.length || by.abed.length || by.away.length || by.train.length || hurt) {
    const P = [], nm = L => L.map(a => a.n).join(', ');
    if (by.down.length) P.push('down where they fell: ' + nm(by.down)); if (by.abed.length) P.push('abed: ' + by.abed.map(a => a.n + ' (' + hAbedFor(a) + ')').join(', '));
    if (by.away.length) P.push('away: ' + nm(by.away)); if (by.train.length) P.push('in training: ' + nm(by.train)); if (by.up.length) P.push('on their feet: ' + nm(by.up));
    if (hurt) P.push(hurt + ' of the beasts ' + (hurt === 1 ? 'mends' : 'mend') + ' in the pens'); return [P.join('; '), '#ff9a8a'];
  }
  if (L && (L.fell.length || L.saved.length)) return S.army.length ? ['on their feet: ' + S.army.map(a => a.n).join(', '), '#7ddc6f'] : null;
  const who = []; if (S.army.length) who.push(S.army.length + (S.army.length === 1 ? ' soldier' : ' soldiers')); if (kin) who.push(kin + ' emberkin'); if (pack) who.push(pack + (pack === 1 ? ' beast' : ' beasts'));
  return ['every one of yours is on their feet: ' + who.join(', '), '#7ddc6f'];
}
// how long one of yours is out of it, in words (the wounds give their own label: 80-wounds.js)
const hAbedFor = a => typeof hWoundLabel === 'function' ? hWoundLabel(a).toLowerCase() : a.dn ? 'down where they fell' : 'about ' + hSecsWord(a.w / 60);   // ('wounded 1:40')
// the red line under a banner: who fell
function hFellLine(names) { return names && names.length ? names.length + ' of yours fell: ' + names.join(', ') : ''; }
// a name for someone new (off the road, a refugee, a sellsword): one that none of those below has, while there is one
function hNameNew() { const u = hNamesUsed(), free = HNAMES.filter(n => !u.has(n)), q = free.length ? free : HNAMES; return q[(Math.random() * q.length) | 0]; }
// names in use: the living (people and soldiers), the emberkin and the recent dead
function hNamesUsed() { const S = HS, u = new Set(S.folk.map(f => f.n)); for (const a of S.army) u.add(a.n); for (const k of S.kin) u.add(k.n); for (const f of S.fallen.slice(-HDEATH().recent)) u.add(f[0]); for (const M of S.missions) if (M.fk) u.add(M.fk.n); for (const h of hTies().held) u.add(h[1]); return u; }   // (4.10, 4.11: and whoever of yours is out scouting, or held in a rival's hall)
