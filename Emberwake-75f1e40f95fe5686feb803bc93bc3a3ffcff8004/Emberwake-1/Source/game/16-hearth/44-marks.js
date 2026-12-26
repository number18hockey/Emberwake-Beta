// ============================================================
//  THE HEARTH: what your people are doing, at a glance. A small sign over a head (hMarkOf), inked round so it reads on
//  grass, stone and snow alike, and drawn over the night (14-view.js: hOverDraw):
//    work   a hammer     at their trade, on the way to it, at a building, mending a gate
//    haul   a sack       carrying: to the store, to the builders, in with a load, water to a fire
//    rest   a moon       home for the night, by the fire, at the tavern, on a bench, in talk, at the stalls
//    idle   a question   no trade yet, and nothing to do
//    flee   a red badge  the bell has rung and they are running for cover (it blinks); none once they are in
//    bell   a bell       running to ring it, and ringing it
//    watch  a shield     over the first man of a squad walking its beat (43-defence.js), and over the night watch
//  The village's own people (the lamplighter, the innkeeper, the stallkeepers, the watch, the carters: 25-village.js)
//  show the same signs (hMarkVil).
//  Who shows one is a setting (TOWN MARKS, 10-interface/8-settings.js): OFF, nobody (as the game starts: it is kept
//  plain, 63-calm.js); NEAR, those a few steps from you, and everyone while the whole field is in view (TAB) or the bell
//  has rung; ALL, everyone in sight. The tip over
//  someone under the mouse carries the same sign beside what they are doing.
// ============================================================
const HMARK = { cv: null, ic: null };
const HMARK_ART = {
  work: [['.aaaaa.', '.accca.', '.aaaaa.', '...b...', '...b...', '...b...', '...b...'], { a: '#d9dde6', c: '#9aa0b4', b: '#c08a4a' }],
  haul: [['..b.b..', '...b...', '..aaa..', '.aaaaa.', 'aaaaaaa', 'aacaaaa', '.aaaaa.'], { a: '#d1aa6c', b: '#8a6236', c: '#a8834e' }],
  rest: [['..aaa..', '.aa..b.', 'aa.....', 'aa...b.', 'aa.....', '.aa....', '..aaa..'], { a: '#bcd0ff', b: '#ffffff' }],
  idle: [['..aaa..', '.a...a.', '.....a.', '....a..', '...a...', '.......', '...a...'], { a: '#e6dcc4' }],
  flee: [['.aaaaa.', 'aabbbaa', 'aabbbaa', 'aaabaaa', 'aaaaaaa', 'aaabaaa', '.aaaaa.'], { a: '#d8402e', b: '#fff4e6' }],
  bell: [['...b...', '..aaa..', '.aaaaa.', '.aaaaa.', '.aaaaa.', 'aaaaaaa', '...b...'], { a: '#ffd35a', b: '#a0692a' }],
  watch: [['aaaaaaa', 'abbbbba', 'abbcbba', 'abcccba', '.abcba.', '..aba..', '...a...'], { a: '#e8e2d0', b: '#4a78c0', c: '#9cc3ff' }]
};
// the signs, made the first time one is wanted: as they are (for the tip) and inked round (for over a head)
function hMarkIc(k, inked) {
  if (!HMARK.ic) { HMARK.ic = {}; HMARK.cv = {}; for (const key in HMARK_ART) { const s = spr(HMARK_ART[key][0], HMARK_ART[key][1]); HMARK.ic[key] = s; HMARK.cv[key] = outlined(s, '#120d1f'); } }
  return k ? (inked ? HMARK.cv : HMARK.ic)[k] || null : null;
}
const hMarkMode = () => SETTINGS.marks === 'all' || SETTINGS.marks === 'near' ? SETTINGS.marks : 'off';
// which sign someone of the town wears now, or none (out of sight, indoors, or walking in off the road)
function hMarkOf(f) {
  const D = HDEF; if (f.markN !== undefined && hCoGuest()) return f.markN;   // (in a friend's town, as the host's game has it: 99-alive.js)
  if (f === D.ringer && D.toll > 0 && !D.clear) return 'bell';
  if (f.shel) return f.in ? null : 'flee';
  if (f.out || f.in || f.st === 'come') return null;
  if (f.carry || f.st === 'haul' || f.st === 'back' || f.fetch === 2) return 'haul';
  if (f.st === 'home' || f.pub || f.shop || f.act === 'warm' || f.act === 'sit' || f.act === 'rest' || f.act === 'tell' || f.act === 'chat' || f.act === 'dance' || f.act === 'shop' || hSupBy(f)) return 'rest';
  if (f.st === 'post' && f.post && HS.lots[f.post] && HS.lots[f.post].k === 'tower') return 'watch';   // (at a post: 54-trades.js)
  if (f.chore || f.fetch || f.act === 'build' || f.job || f.st === 'post') return 'work';
  return 'idle';
}
// how strongly a sign at (x, y) shows: 0 for not at all
function hMarkA(x, y, loud) {
  const m = hMarkMode(); if (m === 'off') return 0; if (m === 'all' || TOWN.cmdv || (loud && HDEF.on)) return 1;
  const u = HU.cmd; if (!u || u.dead) return 0; return clamp((150 - hypot(x - u.x, (y - u.y) * 1.4)) / 40, 0, 1);
}
function hMarkAt(c, k, x, y, a) { const s = hMarkIc(k, true); if (!s || a <= 0) return; c.globalAlpha = a; c.drawImage(s, round(x - s.width / 2), round(y - s.height)); c.globalAlpha = 1; }
// a posted squad's first man on its feet, and whether the squad is walking its beat
function hMarkSquad(i) { const q = HARMY.q[i], B = HDEF.beat[i]; if (!q || !q.n || !B || !B.on) return null; return q.units.find(hAlive) || null; }
// every sign in sight (14-view.js calls it last of the things over heads)
// the sign over one of the village's own people (25-village.js): the lamplighter, the innkeeper and the stallkeepers at
// work, the night watch on his round, the carter with his load; going home, they rest, or in a raid run (the children at
// play show none, until they run)
function hMarkVil(e, raid) {
  if (e.gone || hEvMarked(e)) return null;   // (8.9: whoever has come up the road wears the visit's own mark while they wait: 57-visitors.js hEvMark)
  if (e.k === 'cart') return e.st === 'out' ? (raid ? 'flee' : null) : 'haul';
  if (e.st === 'home') return raid ? 'flee' : e.k === 'kid' ? null : 'rest';
  return e.k === 'kid' ? null : e.k === 'watch' ? 'watch' : 'work';
}
function hFolkMarks(c, al, x0, x1, y0, y1) {
  const S = HS; if (!S || hMarkMode() === 'off') return;
  const put = [], raid = hVilAlarm(), blink = (TOWN.t >> 4) & 1, seen = (x, y) => x >= x0 - 10 && x <= x1 + 10 && y >= y0 && y <= y1 + 40;
  const one = (k, x, y, a) => {   // (a knot of people at the same thing shows the one sign)
    if (a <= 0 || put.some(p => p[0] === k && abs(p[1] - x) < 9 && abs(p[2] - y) < 14)) return; put.push([k, x, y]);
    const loud = k === 'flee' || k === 'bell';
    hMarkAt(c, k, x, y + (loud ? round(sin(TOWN.t * .2)) : 0), a * (k === 'flee' && blink ? .62 : .92));
  };
  for (const f of S.folk) {
    if (f.out || f.in || !seen(f.x, f.y)) continue;
    const k = hMarkOf(f); if (!k) continue;
    const x = lerp(f.px, f.x, al), y = lerp(f.py, f.y, al);
    one(k, x, y - 25, hMarkA(x, y, k === 'flee' || k === 'bell'));
  }
  for (const e of HVIL.ppl) {
    if (!seen(e.x, e.y)) continue; const k = hMarkVil(e, raid); if (!k) continue;
    const x = lerp(e.px, e.x, al), y = lerp(e.py, e.y, al);
    one(k, x, y - (e.k === 'kid' ? 19 : 25), hMarkA(x, y, k === 'flee'));
  }
  for (let i = 0; i < 3; i++) {
    const u = hMarkSquad(i); if (!u || !u.onScreen) continue; const x = lerp(u.px, u.x, al), y = lerp(u.py, u.y, al);
    one('watch', x, y - (u.look && u.look.man ? 27 * (u.look.k || 1) : 16) - 6, hMarkA(x, y));
  }
}
// what a soldier of a posted squad is about, for the tip over him (8-panels.js: hUnitTip)
function hSquadDoing(q) {
  const i = HARMY.q.indexOf(q), Q = HS.sq[i]; if (i < 0 || i > 2 || !Q || Q.o !== 'post') return null;
  if (q.ord === 'charge') return q.sally === 2 ? ['out to meet what came up the road', 'flee'] : ['after what got inside the walls', 'flee'];
  const B = HDEF.beat[i]; if (B && B.on) return ['on watch: walking the ' + (i === 2 ? 'street' : 'way in from the gate'), 'watch'];
  return [HDEF.on || (HS.raid && HS.raid.seen) ? 'standing to, at the post' : 'at the post', null];
}
