// ============================================================================
//  WOUNDS (brief 4.4).
//  A soldier who falls in front of you is dead (6-army.js hSoldierFall). One who comes home hurt from an errand of the
//  war table (18-wartable.js) lies abed with a wound (a.w, in ticks): a minute or two after a fight that was won,
//  longer after one that was lost, much less with a healer's hut, and longer in a harder country (73-difficulty.js).
//  While a raid is on nobody gets out of bed by themselves: the clock stands still. Only the warden calls them up
//  before that (CALL THE WOUNDED, a question that waits for its answer), and they stand up hurt. The strip says
//  WOUNDED 1:40; the save keeps every timer.
//  Numbers: BALANCE_CONFIG.army (00-balance/1-balance.js).
// ============================================================================
const HARMYK = () => BALANCE_CONFIG.army;
// a span of ticks as the strip says it: m:ss (seconds of the game's own clock)
const hClock = t => { const s = max(0, ceil(t / 60)); return floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
// names as a line says them: 'Jory', 'Jory and Lorne', 'Jory, Lorne and Hale'
const hNameList = L => L.length > 1 ? L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1] : L[0] || '';

// ---------------- wounds ----------------
// how long a wound keeps a soldier abed: after a fight lost, or won; the healer's hut, the country's hardness, and a little either way
function hWoundT(lost) { const W = HARMYK().wound; return max(60, hDiffWound((lost ? W.lost : W.won) * (hKindOn('healer') ? W.healer : 1) * (1 + (Math.random() * 2 - 1) * W.spread))); }
// what the strip and the report say of one who is out of it: 'WOUNDED 1:40', or '' while they can stand
const hWoundLabel = a => a && a.w > 0 ? 'WOUNDED ' + hClock(a.w) : '';
// (the clock of the wounded stands still while a raid is on: they are not got out of bed for it unless called)
const hWoundHold = () => !!HARMYK().wound.raid && hRaidOn();
// one tick of a wound: true while they are still abed
function hWoundTick(a) {
  if (!(a.w > 0)) return false; if (hWoundHold()) return true;
  if (--a.w <= 0) { a.w = 0; a.hp = HARMYK().wound.hp; hSay(a.n + ' is on their feet again.', '#7ddc6f'); G.dirty = true; return false; }
  return true;
}

// ---------------- the wounded called to arms ----------------
const hAbedList = () => HS.army.filter(a => a.w > 0 && !a.aw);
function hCallWounded() {
  const K = HARMYK().wound.call, L = hAbedList(); if (!L.length) { sfx('deny'); return false; }
  for (const a of L) { a.w = 0; a.hp = K.hp; }
  hSay(hNameList(L.map(a => a.n)) + (L.length > 1 ? ' get up from their beds and take up arms, hurt.' : ' gets up from bed and takes up arms, hurt.'), '#ff9a8a');
  sfx('horn', 0); G.dirty = true; return true;
}
// the question first: it waits for its answer, and the day with it
function hCallAsk() {
  const L = hAbedList(); if (!L.length || TOWN.ask) { sfx('deny'); return; }
  hAsk('CALL THE WOUNDED TO ARMS?', '#ff9a8a', [L.map(a => a.n + ': ' + hWoundLabel(a).toLowerCase()).join(', ') + (hWoundHold() ? '. Nobody gets out of bed for a raid unless you call them.' : '.'),
    'Called now, they fight at less than half their strength, and nobody who falls is got up again.'], [['CALL THEM', hCallWounded], ['LET THEM MEND', () => { }]], true);
}
// the button, by the squads (8-panels.js asks, bottom left: up from y; on a phone, down from it), its tip hidden while a
// question stands over it. Returns the height it took
function hCallDraw(c, x, y, up, box) {
  const L = hAbedList(); if (!L.length) return 0; const lab = 'CALL THE WOUNDED (' + L.length + ')', w = textW(lab) + 12, by = up ? y - 15 : y;
  box(x, by, w, 13); hBtn(c, x, by, w, 13, lab, hCallAsk, { danger: 1, tag: 'btn:call the wounded', tip: TOWN.ask ? null : [['CALL THE WOUNDED TO ARMS: RISKY', HUI.bad, HUI_IC.sword], ...L.slice(0, 6).map(a => [a.n + ', ' + HCLS[a.c].n.toLowerCase() + ' of Squad ' + HSQ[a.sq].n + ': ' + hWoundLabel(a).toLowerCase(), HUI.paper]),
    [hWoundHold() ? 'abed through the raid unless called' : 'they get up by themselves when the time is out', HUI.dim], ['called, they fight hurt, at less than half their strength', HUI.mute]] });
  return 15;
}
