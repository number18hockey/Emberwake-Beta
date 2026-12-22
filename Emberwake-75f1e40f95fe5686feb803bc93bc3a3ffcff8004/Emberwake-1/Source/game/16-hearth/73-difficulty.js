// =====================================================================
//  HOW HARD THE COUNTRY IS (3.6): EASY, NORMAL or HARD. Chosen when a town is forged, on FORGE A NEW WORLD, which the
//  title's NEW TOWN opens (9.7: 10-interface/7-places.js forgeDark; kept in SETTINGS.hdiff for the next time); kept with
//  the town (HS.diff, 61-modes.js); shown and changed in the pause menu's
//  settings (10-interface/8-settings.js). Every number is BALANCE_CONFIG.difficulty, read where it bites: the health and
//  harm of all that is not yours, when it is born (12-units.js hUnit); how many come to a raid (62-endgame.js hRaidSizeK);
//  how far off the horn is heard (7-raids.js hRaidMarch); how long the hurt lie abed (6-army.js, 18-wartable.js,
//  19-beasts.js); what going down costs (64-waking.js); a captain's health (51-siege.js hCapMake).
//  The old side-view game keeps its own (SETTINGS.diff, 06-combat/1-combat.js), as it was.
// =====================================================================
const HDIFF_K = ['easy', 'normal', 'hard'], HDIFF_N = { easy: 'EASY', normal: 'NORMAL', hard: 'HARD' };
const HDIFF_COL = { easy: '#7ddc6f', normal: '#ffd35a', hard: '#ff9a8a' };
const HDIFF_D = {
  easy: 'foes have less health and hit softer, raids are smaller and heard sooner, wounds mend faster and a fall costs less',
  normal: 'the country as it was made',
  hard: 'foes have more health and hit harder, raids are bigger and heard later, wounds are slower and a fall costs more'
};
// this town's (a town begun before there was a choice is NORMAL)
const hDiffOf = () => typeof HS !== 'undefined' && HS && HDIFF_K.includes(HS.diff) ? HS.diff : 'normal';
function hDiffK(k) { const D = BALANCE_CONFIG.difficulty[hDiffOf()], v = D && D[k]; return typeof v === 'number' ? v : 1; }
// the next new town's: the title's choice
const hDiffNext = () => HDIFF_K.includes(SETTINGS.hdiff) ? SETTINGS.hdiff : 'normal';
const hDiffAfter = k => HDIFF_K[(HDIFF_K.indexOf(k) + 1) % HDIFF_K.length];
// EASY, NORMAL, HARD and round again: the settings' row outside a town (the title's button beside NEW TOWN, until 9.7)
function hDiffNextCycle() { SETTINGS.hdiff = hDiffAfter(hDiffNext()); saveSettings(); }
// the pause menu: this town's from now on (whoever is already about keeps what they were born with), and the next new town's
function hDiffSet(k) {
  if (!HDIFF_K.includes(k) || typeof HS === 'undefined' || !HS || netGuest()) return; HS.diff = k; SETTINGS.hdiff = k; saveSettings(); hDirty();
  hSay('The country is ' + HDIFF_N[k] + ' from now on: ' + HDIFF_D[k] + '.', HDIFF_COL[k]);
}
// a foe is born: its health and its harm. Never the warden, a soldier, a beast of yours, or a friend come to visit
function hDiffFoe(u) {
  if (u.team === 0 || u.onlineRemote) return; const h = hDiffK('foeHp'), d = hDiffK('foeDm');
  if (h !== 1) { u.maxhp = max(1, round(u.maxhp * h)); u.hp = min(u.maxhp, max(1, round(u.hp * h))); }
  if (d !== 1) u.dm *= d;
}
// how long the hurt lie abed
const hDiffWound = t => round(t * hDiffK('wound'));
// the settings' row: this town's in a town, the next new town's anywhere else
function hDiffRow() {
  const town = G.state === 'play' && WORLD.hearth && typeof HS !== 'undefined' && !!HS, k = town ? hDiffOf() : hDiffNext();
  return { l: 'DIFFICULTY: ' + HDIFF_N[k], fn: () => { if (town) hDiffSet(hDiffAfter(hDiffOf())); else hDiffNextCycle(); sfx('ui'); },
    hint: (town ? 'This town is ' : 'A new town is ') + HDIFF_N[k] + ': ' + HDIFF_D[k] + '.' + (town ? ' A change holds from now on.' : ' A town kept keeps its own.') };
}
