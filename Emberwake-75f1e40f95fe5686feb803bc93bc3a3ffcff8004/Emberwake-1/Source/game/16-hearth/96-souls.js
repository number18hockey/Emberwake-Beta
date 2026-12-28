// ============================================================
//  THE HEARTH: the people's souls (wish list of 2026-12-27, batch G): what makes each of the town's people someone, and
//  the sense they have. Nothing of it is written on the screen: it is in how they move, what they do with an idle
//  moment, whom they seek out, and what they say when spoken to.
//    sense       an enemy near someone out of doors, and they run from it: straight from it, or along whatever stands
//                in the way, until it is well behind them (as they do from a whirlwind: 65-whirlwind.js). Bound for
//                somewhere it stands, they wait at a distance, turned to it, until it has gone.
//    their step  how each is in themselves (96-hearts.js: the number nothing shows) is seen in the street: the low
//                trudge with their heads down and stand about with their arms folded; the glad step out.
//    friends     each likes one of the others best (by their names, so it needs no saving). With nothing to do they go
//                and find them; a talk with them does both good; and when that one dies or leaves they take it hard,
//                and go and stand where it happened, for a day.
//    habits      a turn of mind (54-trades.js) is seen in an idle moment: the diligent sweep, the hardy stretch, the
//                steady whittle, the nimble toss a pebble, the cheerful whistle, the sharp look out over the land, the
//                gentle put crumbs down, the grumblers stand with folded arms. And it tells: the hardy are hurt less
//                often at their work, the nimble slip an enemy's blow, the sharp see harm done from further, the steady
//                seldom leave, and a talk with someone cheerful, or with a grumbler, rubs off.
//    their word  spoken to (E), they say how they are: of a hurt, of a friend, of the town risen, of what the town is
//                short of, and in the manner of their turn of mind.
//  Numbers: BALANCE_CONFIG.souls (on: 0 and there is none of it). None of it is kept in a save: it is worked out from
//  who is there. In a shared town it is the host's; a friend's game is told how they stand and move, as ever.
// ============================================================
const HSOUL = { w: null, sig: -1, fr: new Map() };
const HSK = () => BALANCE_CONFIG.souls;
const hSoulOn = () => HSK().on > 0;
// what a turn of mind does to a chance of 96-hearts.js (1: nothing): k is the turn of mind it is asked for
const hSoulK = (f, k) => hSoulOn() && hTraitOf(f) === k ? HSK()[k] : 1;

// ---------------- sense: keeping clear of an enemy ----------------
// the nearest within R that would do them harm: not the wild while it is calm, not game, not one there is a truce with
function hSoulFoe(f, R) {
  let best = null, bd = R;
  hNear(f.x, f.y, R, u => { if (u.team === 0 || u.calm || u.prey || u.fly || !hAlive(u) || HU.truce[u.team]) return; const d = hypot(u.x - f.x, u.y - f.y); if (d < bd) { bd = d; best = u; } });
  return best;
}
function hSoulCalm(f) { if (f.afraid) f.rt = null; f.afraid = 0; f.wary = 0; }
// asked for each of the town each tick, before anything else they would do (5-folk.js, by way of hShelter): true while
// they are running from an enemy, or waiting for one to be gone from where they are bound
function hSoulFolk(f) {
  const B = HSK().flee;
  if (!f.afraid && !f.wary && (TOWN.t + f.seed) % B.look) return false;
  if (!hSoulOn() || f.in || f.out || f.reel > 0 || f.ev || f === HDEF.ringer || (f.chore && f.chore[0] === 'f')) { hSoulCalm(f); return false; }
  const u = hSoulFoe(f, B.far); if (!u) { hSoulCalm(f); return false; }
  const dx = f.x - u.x, dy = f.y - u.y, d = hypot(dx, dy) || 1;
  if (f.afraid && d >= B.clear) { f.afraid = 0; f.rt = null; }
  if (!f.afraid && d >= B.r) {   // (at its edge: on with what they were at, unless that is nearer it. The bell's roof is made for all the same)
    if (HDEF.on || f.tx === undefined || hypot(f.tx - f.x, f.ty - f.y) < 3 || hypot(f.tx - u.x, f.ty - u.y) >= d - 4) { f.wary = 0; return false; }
    f.wary = 1; f.act = 'wary'; f.face = dx > 0 ? -1 : 1; return true;
  }
  f.afraid = 1; f.wary = 0; f.act = 'cower';   // (with nowhere to run they crouch where they are)
  const sp = B.pace * hFolkPace(f) * (hHurt(f) ? HHK().hurt.pace : 1), ux = dx / d, uy = dy / d, sd = f.seed & 1 ? 1 : -1;
  for (const [a, b] of [[1, 0], [.5, .87 * sd], [.5, -.87 * sd], [0, sd], [0, -sd]]) {
    const X = f.x + (ux * a - uy * b) * sp, Y = f.y + (uy * a + ux * b) * sp; if (hFree(X, Y, 3, 0)) continue;
    f.x = X; f.y = Y; if (abs(X - f.px) > .3) f.face = X > f.px ? 1 : -1; f.mv = 1; f.ph += sp * .42; f.act = 'flee'; break;
  }
  return true;
}
{ const f0 = hShelter; hShelter = function (f) { return hSoulFolk(f) || f0.apply(this, arguments); }; }

// ---------------- friends ----------------
// the roll as a number: when it changes, who likes whom best is worked out again
function hSoulSig() { const F = HS.folk; let h = F.length; for (const f of F) { const n = f.n; for (let i = 0; i < n.length; i++) h = (Math.imul(h, 31) + n.charCodeAt(i)) >>> 0; } return h; }
function hSoulPair(a, b) { const s = a.n < b.n ? a.n + '+' + b.n : b.n + '+' + a.n; let h = 11; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 37) + s.charCodeAt(i)) >>> 0; return h; }
// the one of the town someone likes best (null: there is nobody else)
function hFriendOf(f) {
  const H = HSOUL, S = HS; if (!S || !f) return null; const sig = hSoulSig(); if (H.w !== S || H.sig !== sig) { H.w = S; H.sig = sig; H.fr = new Map(); }
  let g = H.fr.get(f); if (g !== undefined) return g;
  g = null; let bs = Infinity; for (const o of S.folk) { if (o === f) continue; const s = hSoulPair(f, o); if (s < bs) { bs = s; g = o; } }
  H.fr.set(f, g); return g;
}
// two have fallen to talking (5-folk.js hFolkChat): what each takes from it, once a day
function hSoulTalk(a, b) {
  const B = HSK(), d = hTownDay();
  for (const [x, y] of [[a, b], [b, a]]) { if (x.talkD === d) continue; x.talkD = d; const m = (B.talk[hTraitOf(y)] || 0) + (hFriendOf(x) === y ? B.friend.talk : 0); if (m) hMor(x, m); }
}
{ const f0 = hFolkChat; hFolkChat = function (f) { const had = f.chat, r = f0.apply(this, arguments); if (!had && f.chat && hSoulOn() && !hCoGuest()) hSoulTalk(f, f.chat); return r; }; }
// one of the town is gone from it (96-hearts.js hFolkGone: dead, left or sent away): whoever liked them best takes it
// hard, and for a day goes and stands where it happened
{ const f0 = hFolkGone; hFolkGone = function (f) {
  const on = hSoulOn() && HS && HS.folk.includes(f), who = on ? HS.folk.filter(o => o !== f && hFriendOf(o) === f) : [], x = f.x, y = f.y, r = f0.apply(this, arguments);
  if (r && who.length) { const B = HSK().friend, mid = hMid(), half = hTownHalf() - 14, gx = clamp(x, mid - half, mid + half), gy = clamp(y, HPLAN.r0 + 2, HPLAN.r1 + 6); for (const o of who) { hMor(o, -B.lost); o.grief = { t: r2(hHeartNow() + B.grieve), n: f.n, x: gx + (o.seed % 13) - 6, y: gy + (o.seed % 5) }; } }   // (in the street, as near to it as the street comes)
  return r;
}; }

// ---------------- an idle moment ----------------
// what each turn of mind does with one
const HSOUL_HABIT = { diligent: 'sweep', hardy: 'stretch', steady: 'whittle', nimble: 'toss', cheerful: 'whistle', sharp: 'gaze', gentle: 'crumbs', grumbling: 'sulk' };
const hSoulSpan = a => a[0] + ((Math.random() * (a[1] - a[0])) | 0);
// an idle stroll has just been chosen (5-folk.js hFolkTick): to where they grieve; or to the one they like best; or on as
// chosen, with a habit of theirs at the end of it
function hSoulStroll(f) {
  f.habit = null; if (!hSoulOn() || hCoGuest()) return; const B = HSK();
  if (f.grief) { if (f.grief.t > hHeartNow()) { hGo(f, f.grief.x, f.grief.y); f.habit = { k: 'mourn', t: hSoulSpan(B.friend.stand), x: f.tx, y: f.ty, on: 0 }; return; } f.grief = null; }
  const g = hFriendOf(f);
  if (g && Math.random() < B.friend.seek && g.st === 'idle' && !g.job && !g.out && !g.in && !g.chat && !g.afraid && hInWalls(g) && hypot(g.x - f.x, g.y - f.y) > 24) { hGo(f, g.x + (f.x < g.x ? -13 : 13), g.y); return; }
  if (Math.random() < B.habit.p) { const k = HSOUL_HABIT[hTraitOf(f)]; if (k) f.habit = { k, t: hSoulSpan(B.habit.t), x: f.tx, y: f.ty, on: 0 }; }
}
// at it: what flies, and what is heard
function hSoulHabit(f, H) {
  const t = H.t;
  if (H.k === 'whistle') { if (t % 96 === 40) { hFolkSound(f, 'whistle'); if (!fxPlain()) for (let i = 0; i < 3; i++) hFx('note', f.x + f.face * 5, f.y - 21, { life: 46 + i * 16, ph: i * 2.1, dr: f.face * (.1 + i * .07) }); } }
  else if (H.k === 'whittle') { if (t % 22 === 0 && !fxPlain()) hFx('fleck', f.x + f.face * 6, f.y - 11, { life: 18, col: '#e0d4b8', vx: f.face * (.2 + Math.random() * .4), vy: -.2 }); }
  else if (H.k === 'crumbs') { if (t % 30 === 0 && !fxPlain()) hFx('fleck', f.x + f.face * 8, f.y - 6, { life: 14, col: '#e8d9a8', vx: f.face * (.15 + Math.random() * .3), vy: -.1 }); }
}
// after the folk's own tick (and after the limp of the hurt: 96-hearts.js): the habit of whoever has come to a stop
// where theirs was to be; and, of whoever has nothing else to show, how they are in themselves
{ const f0 = hFolkTick; hFolkTick = function () {
  const r = f0.apply(this, arguments), B = HSK(); if (!(B.on > 0) || !HS) return r; const W = B.gait;
  for (const f of HS.folk) {
    const H = f.habit;
    if (H) {
      if (f.st !== 'idle' || f.chat || f.afraid || f.shel || f.seat || f.shop || f.tx !== H.x || f.ty !== H.y) f.habit = null;   // (called to something else, or bound elsewhere)
      else if (!f.mv && !f.act && !f.out && !f.in && abs(f.x - H.x) < 4 && abs(f.y - H.y) < 4) {
        if (!H.on) { H.on = 1; f.wait = max(f.wait, f.t + H.t + 2); }   // (they stay for it, however long the walk was)
        f.act = H.k; hSoulHabit(f, H); if (--H.t <= 0) { f.habit = null; f.t = f.wait; }
      }
    }
    if (f.act || f.out || f.in || f.carry || f.tool) continue;
    const m = hMorOf(f);
    if (f.mv) f.act = m < W.low ? 'trudge' : m >= W.high ? 'spring' : '';
    else if (m < W.low && f.st === 'idle' && !f.chat && !f.sat && !f.seat && !f.wave) f.act = 'sulk';
  }
  return r;
}; }

// ---------------- their word ----------------
// how they are in themselves, said (low, well enough, glad); then in the manner of each turn of mind; then of a hurt, of
// a town risen, of one who is gone, of the one they like best. {n}: that one's name
const HSOUL_SAY = {
  low: ['I have had better days than these, warden.', 'Nobody asks us what we think. So I will not say.', 'It is the same every day. I am tired of the same.', 'I came here for something. I forget what.'],
  mid: ['It is a fair enough life. I have known worse.', 'We get by. Some days that is plenty.', 'The fire is warm and the roof holds. I will not complain.'],
  high: ['It is good here, warden. I mean that.', 'I would not live anywhere else now.', 'I woke up glad today. That is new for me.'],
  diligent: ['I like to be first at my work. It is quiet then.', 'There is always one more thing to do. Good.'],
  hardy: ['Rain? This is not rain. I have worked in rain.', 'A little cold never hurt anyone I know.'],
  steady: ['Slow and right beats quick and twice.', 'I do not startle. Ask anyone.'],
  nimble: ['I could race you to the gate. I would win.', 'Quick feet have kept me whole this long.'],
  cheerful: ['Listen: I learned a new tune. No? Later, then.', 'I cannot help it. I like it here, and it shows.'],
  sharp: ['I see more than people think. I say less.', 'Something moved by the far lamp. A fox, I think.'],
  gentle: ['The dog likes me. I like the dog. It is simple.', 'I put crumbs down for the birds. Do not tell the cook.'],
  grumbling: ['My back hurts. No, the other side. Both sides.', 'It will rain. It always does when I hang washing.'],
  hurt: ['It is my leg. I will be right again in a few days.', 'I can still work. Slowly. Do not look at me like that.'],
  risen: ['Not today, warden. Not until something changes here.', 'We have put our tools down. You know why.'],
  grief: ['I keep looking round for {n}. Foolish of me.', '{n} and I used to stand here of an evening.'],
  friend: ['{n} and I get on. It makes the days shorter.', 'If you see {n}, say I was asking after them.']
};
// what the town is shortest of, as one of them would put it (null: nothing worth the saying)
function hSoulNote(f) {
  const S = HS, M = HHK().mor, H = hHeartsOf(S);
  if (S.hungry > 6) return 'The store is empty, warden. We are hungry.';
  const o = S.folk.find(q => q !== f && hHurt(q)); if (o && !hHealHut() && !S.army.some(a => a.u && a.u.medic > 0)) return o.n + ' is hurt, and there is nobody here to mend them. A healer would.';
  if (S.folk.length + S.army.length >= hBeds()) return 'Every bed is taken. Nobody new will stay until there is another roof.';
  if (H.newD && hTownDay() - H.newD >= M.stale[0]) return 'Nothing new has gone up in days. People notice that.';
  if (hMorMean() < HSK().gait.low + 6) return 'People are not happy, warden. Something new built would help.';
  return null;
}
// low, well enough or glad. (A friend's game is not told the number: there it is read from how they walk and stand)
function hSoulBand(f) {
  if (hCoGuest()) return f.act === 'trudge' || f.act === 'sulk' ? 'low' : f.act === 'spring' ? 'high' : 'mid';
  const W = HSK().gait, m = hMorOf(f); return m < W.low ? 'low' : m >= W.high ? 'high' : 'mid';
}
// what one of them says for themselves, this third of a day (null: what their trade says, as before)
function hSoulWord(f) {
  const turn = f.seed + floor(worldDays() * 3), k = turn % 3, i = floor(turn / 3), band = hSoulBand(f), pick = (L, n) => L[i % L.length].replace('{n}', n || '');
  if (k === 0) return null;
  if (k === 1) {
    if (hHurt(f) || (hCoGuest() && f.act === 'limp')) return pick(HSOUL_SAY.hurt);
    if (hRevolt()) return pick(HSOUL_SAY.risen);
    if (f.grief && f.grief.t > hHeartNow()) return pick(HSOUL_SAY.grief, f.grief.n);
    return hSoulNote(f) || pick(HSOUL_SAY[band]);
  }
  if (band === 'low') return pick(HSOUL_SAY.low);
  const g = hFriendOf(f); if (g && i % 2) return pick(HSOUL_SAY.friend, g.n);
  return pick(HSOUL_SAY[hTraitOf(f)] || HSOUL_SAY[band]);
}
{ const f0 = hFolkTalk; hFolkTalk = function (f) {
  const w = hSoulOn() ? hSoulWord(f) : null; if (!w) return f0.apply(this, arguments);
  const said = f.n + ': ' + w; f.woke = TOWN.t + 700; say(said, 'wick'); hWornSpeak(f, said); sfx('ui'); hGoalMet(f);
}; }
{ const f0 = hFolkNow; hFolkNow = function (f) { return f.afraid ? 'keeping clear of danger' : f.wary ? 'waiting for it to be gone' : f0.apply(this, arguments); }; }

// ---------------- how it looks, and how it sounds ----------------
Object.assign(HACT, {
  // an enemy between them and where they are bound: stopped short, turned to it, hands half up
  wary: { pose(P, t) { P.crouch = 2; P.lean = -.1; P.head = -.06; P.armA = .15 + sin(t * .12) * .06; P.armB = .5; P.armExt = .7; P.armBext = .7; return null; } },
  // low in themselves, walking: the head down, the arms hanging, hardly a swing in them (gait: a way of walking, drawn from the pictures of a stride kept for all who walk alike: 5-folk.js hFolkDraw)
  trudge: { gait: 1, pose(P) { P.head = .34; P.lean = .16; P.armA = 1.5 + (P.armA - 1.3) * .3; P.armB = 1.56 + (P.armB - 1.6) * .3; P.bob *= .45; return null; } },
  // glad, walking: the chin up, a spring in the step, the arms swinging
  spring: { gait: 1, pose(P) { P.head = -.1; P.bob *= 1.7; P.armA = 1.3 + (P.armA - 1.3) * 2; P.armB = 1.6 + (P.armB - 1.6) * 1.6; return null; } },
  // low in themselves, standing about; and a grumbler with an idle moment: arms folded, eyes on the ground
  sulk: { pose(P) { P.armA = .92; P.armB = 1.02; P.armExt = .45; P.armBext = .45; P.head = .3; P.lean = .05; return null; } },
  // where someone they liked was lost: the head bowed, the hands together
  mourn: { pose(P) { P.head = .5; P.lean = .1; P.armA = 1; P.armB = 1.06; P.armExt = .5; P.armBext = .5; return null; } },
  // the hardy: both arms up and out, one before them and one behind, and slowly back
  stretch: { pose(P, t) { const s = sin(t * .05); P.armA = -1.05 + s * .2; P.armB = -2.15 - s * .2; P.armExt = 1; P.armBext = 1; P.lean = -.1 - s * .04; P.head = -.25; return null; } },
  // the steady: a stick in one hand, a knife drawn down it with the other
  whittle: { pose(P, t) { const u = (t % 22) / 22; P.armA = .72 + u * .22; P.armB = .95; P.armExt = .6; P.armBext = .58; P.head = .24; return null; }, prop: hPropWhittle },
  // the nimble: a pebble tossed up and caught
  toss: { pose(P, t) { const u = (t % 54) / 54, s = sin(min(1, u * 1.25) * PI); P.armA = -.2 - (u < .2 ? u * 5 : u > .8 ? (1 - u) * 5 : 1) * .5; P.armExt = .8; P.head = -.08 - s * .14; return null; }, prop: hPropPebble },
  // the cheerful: hands behind them, rocking on their heels, whistling
  whistle: { pose(P, t) { P.armA = 1.95; P.armB = 2.05; P.armExt = .55; P.armBext = .55; P.head = -.12 + sin(t * .1) * .05; P.bob += sin(t * .15) * .5; return null; } },
  // the sharp: a hand to the brow, looking out
  gaze: { pose(P, t) { P.armA = -1.3; P.armExt = .68; P.head = -.1 + sin(t * .02) * .1; P.lean = -.03; return null; } },
  // the gentle: down on their heels, a hand held out low
  crumbs: { pose(P, t) { P.crouch = 4.5; P.lean = .3; P.head = .22; P.armA = .6 + sin(t * .1) * .1; P.armExt = .9; P.armB = 1.2; P.armBext = .6; return null; } }
});
HSTILL.add('sulk'); HSTILL.add('mourn'); HLANTERN_ACT.push('trudge', 'spring');
// a stick and the knife on it, between the two hands; a pebble over the open hand
function hPropWhittle(c, P) { const a = hTLHand(P, true), b = hTLHand(P, false), x = round(b[0]), y = round(b[1]); c.fillStyle = '#c9a46a'; c.fillRect(x - 1, y - 4, 1, 6); c.fillStyle = '#e8e3d2'; c.fillRect(round(a[0]), round(a[1]) - 1, 2, 1); }
function hPropPebble(c, P, t) { const h = hTLHand(P, true), u = (t % 54) / 54, z = u > .2 && u < .8 ? sin((u - .2) / .6 * PI) * 11 : 0; c.fillStyle = '#6f6a62'; c.fillRect(round(h[0]), round(h[1] - 3 - z), 2, 2); c.fillStyle = '#c9c3b6'; c.fillRect(round(h[0]), round(h[1] - 3 - z), 1, 1); }
// a whistled note: a small mark that drifts up from them and is gone
HFXK.note = (c, f, k, t) => { c.globalAlpha = k > .6 ? (1 - k) / .4 : min(1, t / 6); const x = round(f.x + f.dr * t + sin(t * .11 + f.ph) * 2.5), y = round(f.y - t * .22); c.fillStyle = '#fff6d8'; c.fillRect(x, y, 2, 2); c.fillRect(x + 1, y - 3, 1, 3); c.fillRect(x + 2, y - 3, 1, 1); c.globalAlpha = 1; };
// (three notes, as someone with their hands behind them would whistle them: breath through pursed lips and nothing else, the
// rush of it kept to a narrow band that glides and swells in. There is no tone in it, as there is in no sound that is not
// something struck: tests/hearth/natural.py)
SFX.whistle = () => { noise(.18, .5, 1320, 1480, 38, 'bandpass', 0, .04); noise(.15, .42, 1570, 1570, 38, 'bandpass', .18, .04); noise(.28, .5, 1760, 1320, 38, 'bandpass', .33, .05); noise(.6, .008, 3200, 2600, .8, 'bandpass', 0, .08); };
