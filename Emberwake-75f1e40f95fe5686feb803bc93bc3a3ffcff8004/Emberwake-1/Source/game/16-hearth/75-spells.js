// ============================================================
//  16-hearth/75-spells.js: spells explained (brief 3.7)
//  A spell that does not go says why, over the warden: it needs so much essence (and the bar flashes), it is ready in
//  so long, it is TOO FAR (and nothing is spent), there is no foe there. A bolt thrown at a foe flies on past where it
//  was aimed, out to its reach and a little more, and if it meets nobody it says MISS where it ends. A bolt a shield
//  takes says BLOCKED, and a shield struck by bolts often enough in a short while staggers and is open a moment (GUARD
//  BROKEN). While a spell's key is held (and for a moment after a cast, or one that did not go) a faint ring on the
//  ground shows how far it reaches, and a line runs to the pointer, red past the reach. On the strip, a spell the essence
//  will not pay for shows its cost in red, and every spell's cost is ticked on the essence bar. The first hard fight with
//  the bolt to hand says PRESS Z, once; the first time an ignition or a shatter could be made, it is said how, once.
//  Hooks: 28-witch.js (hCastSlot, hCast, hAimAt, HCAST.bolt, hBoltAt, hWitchFly), 12-units.js (hHit: the shield),
//  34-grimoire.js (the strip), 14-view.js (hMarksDraw: the ring), 69-first-hour.js (hHintsTick). Numbers:
//  BALANCE_CONFIG.spell.
// ============================================================
const HSPX = { said: {}, aimT: -99, aimK: '', strip: null };
const HSPELL_AIMED = { bolt: 1, hex: 1, leech: 1 };   // (the spells that go at one foe: past their reach, not cast at all)
function hSpellsBegin() { HSPX.said = {}; HSPX.aimT = -99; HSPX.aimK = ''; }

// a word over the warden, not said again within spell.say ticks (key: what kind of word it is)
function hCastSay(key, text, col) {
  const u = HU.cmd, t = HSPX.said[key]; if (!u || (t !== undefined && HU.t - t < BALANCE_CONFIG.spell.say)) return false;
  HSPX.said[key] = HU.t; hPopAt(u.x, u.y - 36, text, col || '#ff9a8a'); return true;
}
// why a cast did not go, said (28-witch.js hCast, hCastSlot); and the ring of its reach shown a moment
function hCastNo(k, why, i) {
  const D = HSPELL[k]; HSPX.aimT = HU.t; HSPX.aimK = k || '';
  if (why === 'empty') return hCastSay('empty', 'NOTHING ON ' + (mobileDevice ? 'THIS SLOT' : HSPELL_CAP[i]) + ': THE GRIMOIRE (' + hGrimKey() + ')', HUI.dim);
  if (!D) return false;
  if (why === 'not enough essence') return hCastSay('ess', 'NEEDS ' + hSpellCost(D) + ' ESSENCE', '#c58cf2');
  if (why === 'not ready yet') return hCastSay('cd', 'READY IN ' + r1(max(.1, (HWITCH.cd[k] | 0) / 60)) + 's', '#d8c8f0');
  if (why === 'too far') return hCastSay('far', 'TOO FAR', '#ff9a8a');
  if (why === 'no target') { const w = HSPELL_AIMED[k] ? 'NO FOE THERE' : k === 'raise' ? 'NO DEAD NEAR' : k === 'chant' ? 'NONE OF YOURS NEAR' : ''; return w ? hCastSay('none', w, '#ff9a8a') : false; }
  return false;
}
// a spell cast: the ring shows a moment, and it is known that the warden knows the keys
function hCastDone(k) { HSPX.aimT = HU.t; HSPX.aimK = k; HWD.swungT = HU.t; const T = HS.told; if (T && !T.castZ) T.castZ = 1; }   // (a spell is a blow struck, for the raid's leash: 64-waking.js, 77-answer.js)

// ---------------- the bolt in flight ----------------
// where a bolt thrown at a foe ends: the lead kept within its reach, then on past it, to its reach and spell.fly more
function hBoltEnd(u, x, y, R) {
  let d = hypot(x - u.x, y - u.y) || 1; if (d > R) { x = u.x + (x - u.x) / d * R; y = u.y + (y - u.y) / d * R; d = R; }
  const L = R + BALANCE_CONFIG.spell.fly; return [u.x + (x - u.x) / d * L, u.y + (y - u.y) / d * L];
}
// a bolt of the warden's, thrown at a foe, that met nobody: MISS where it ends
function hBoltMissed(p) { if (p.aimed && p.from === HU.cmd && hypot(p.x - HU.cmd.x, p.y - HU.cmd.y) < 400) hPopAt(p.x, p.y - 14, 'MISS', '#c9cdd8'); }
// a bolt of the warden's that a shield (or a guard) took: BLOCKED; enough of them in a short while break the guard
function hSpellBlocked(v) {
  const S = BALANCE_CONFIG.spell.guard, t = HU.t; if (v.onScreen) hPopAt(v.x, v.y - 30, 'BLOCKED', '#c9cdd8');
  const L = (v.boltB || []).filter(x => t - x < S.within); L.push(t); v.boltB = L;
  if (L.length < S.n || v.st === 'down' || !hAlive(v)) return;
  v.boltB = []; v.st = 'stun'; v.stT = S.stagger; v.shOff = t + S.open; v.guard = 0; v.brace = 0;
  if (v.onScreen) { hPopAt(v.x, v.y - 40, 'GUARD BROKEN', '#ffd35a', { big: 1 }); hFx('spark', v.x, v.y - 12, { life: 10 }); hFx('ring', v.x, v.y - 10, { life: 14, r: 14, col: '#ffd35a' }); sfx('clang', 60); }
}
// is this one's guard open (broken by bolts a moment ago)?
const hGuardOpen = v => v.shOff > HU.t;

// ---------------- the ring of the reach ----------------
// on the ground (14-view.js hMarksDraw): while a spell's key is held, or a moment after a cast or one that did not go
function hAimDraw(c, al) {
  const u = HU.cmd, W = HS.witch; if (!u || !W || u.st === 'down' || HWD.fall || TOWN.cmdv) return 0;
  let k = '', a = 0; if (!mobileDevice) for (let i = 0; i < 4; i++) if (keys[HSPELL_KEYS[i]] && W.slot[i]) { k = W.slot[i]; a = 1; break; }
  if (!k && HU.t - HSPX.aimT < BALANCE_CONFIG.spell.ring) { k = HSPX.aimK; a = 1 - (HU.t - HSPX.aimT) / BALANCE_CONFIG.spell.ring; }
  const D = k && HSPELL[k], R = D && D.rng; if (!R || a <= 0) return 0;
  const x = lerp(u.px, u.x, al), y = lerp(u.py, u.y, al), col = D.col;
  // a dashed ring, with a dark one under it so it reads on any ground (a dash of 4, a gap of 3)
  c.setLineDash([4, 3]); c.lineWidth = 1; c.beginPath(); c.arc(round(x), round(y) + 1, R, 0, TAU); c.globalAlpha = .35 * a; c.strokeStyle = '#1a1410'; c.stroke();
  c.beginPath(); c.arc(round(x), round(y), R, 0, TAU); c.globalAlpha = .8 * a; c.strokeStyle = col; c.stroke(); c.setLineDash([]);
  if (!mobileDevice) {
    const dx = TOWN.mx - x, dy = TOWN.my + 4 - y, d = hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
    for (let s = 10; s < min(d, R + 90); s += 4) { const far = s > R; c.globalAlpha = (far ? .85 : .6) * a; c.fillStyle = far ? '#ff4a3d' : col; c.fillRect(round(x + ux * s), round(y + uy * s), 1, 1); }
    if (d > R + BALANCE_CONFIG.spell.slack) { const ex = round(x + ux * R), ey = round(y + uy * R); c.globalAlpha = .8 * a; c.fillStyle = '#ff4a3d'; c.fillRect(ex - 2, ey, 5, 1); c.fillRect(ex, ey - 2, 1, 5); }
  }
  c.globalAlpha = 1; return R;
}

// ---------------- the strip: what a spell costs ----------------
// a spell the essence will not pay for: its cost, in red, on its slot (34-grimoire.js)
function hSlotCost(c, D, sx, sy) { const s = String(hSpellCost(D)); drawText(c, s, sx + 13, sy + 3, '#ff6b6b'); }
// each spell's cost ticked on the essence bar (x, y, w: the bar), red while there is not enough for it
function hEssTicks(c, x, y, w) {
  const W = HS.witch, top = hEssMax(), seen = {};
  for (let i = 0; i < 4; i++) { const k = W.slot[i], D = k && HSPELL[k]; if (!D) continue; const n = hSpellCost(D); if (n >= top || seen[n]) continue; seen[n] = 1; const tx = x + round(w * n / top); c.fillStyle = HUI.ink; c.fillRect(tx - 1, y - 2, 3, 6); c.fillStyle = W.ess < n ? '#ff6b6b' : '#f4efe6'; c.fillRect(tx, y - 1, 1, 4); }
}

// ---------------- what is said once ----------------
// a fight the odds call HARD (or worse), within the reach of danger, with foes awake in it
function hHardFight(u) {
  if (!HWD.danger) return false; const L = []; hNear(u.x, u.y, 170, o => { if (hAlive(o) && o.team !== 0 && !o.prey && !o.calm && !HU.truce[o.team] && hDist(o, u) < 170) L.push(o); });
  if (!L.length) return false; const tag = hFieldOdds(hBandPow(L), u.x, u.y, HODDS().near, false).tag; return tag === 'HARD' || tag === 'HOPELESS';
}
// (69-first-hour.js hHintsTick, every half second) PRESS Z in the first hard fight, with the bolt to hand and the essence
// for it, to a warden who has never cast; and how an ignition, or a shatter, is made, the first time one could be
function hSpellHints(u) {
  const S = HS, W = S.witch, T = S.told, mob = mobileDevice; if (!W || !W.known.length) return;
  const bi = W.slot.indexOf('bolt');
  if (!T.pressZ && !T.castZ && bi >= 0 && W.ess >= hSpellCost(HSPELL.bolt) && hHardFight(u)) {
    if (hHint('bolt', (mob ? 'Touch the bolt button' : 'PRESS ' + HSPELL_CAP[bi]) + ': an ember bolt, at ' + (mob ? 'the nearest foe' : 'the pointer') + '. A hard fight: throw it, then step back.', { ic: HUI_IC.bolt, col: '#ff9a3d' })) T.pressZ = 1; }
  if (!T.ignite || !T.shatter) {
    const t = HU.t, fire = W.known.includes('bolt') || W.known.includes('flame'); let ig = false, sh = false;
    hNear(u.x, u.y, 200, o => { if (!hAlive(o) || o.team === 0 || o.prey || !o.ws) return; if ((o.ws.hex > t || o.ws.pitch > t) && fire) ig = true; if (o.ws.chill > t) sh = true; });
    if (ig && !T.ignite && hHint('ignite', 'IGNITION: fire on a hexed or pitch-soaked foe bursts, and burns all about it. ' + (mob ? 'Throw a bolt' : 'Aim, ' + (bi >= 0 ? HSPELL_CAP[bi] : 'a fire spell')) + ' at it now.', { ic: HUI_IC.fire, col: '#ffb04a' })) T.ignite = 1;
    else if (sh && !T.shatter && hHint('shatter', 'SHATTER: a chilled foe breaks under a heavy blow (a heavy weapon, or a hard strike): stunned, and hurt far more. Hit it now.', { ic: HUI_IC.bolt, col: '#bfe8ff' })) T.shatter = 1;
  }
}
// the bolt's slot calls for a moment while PRESS Z is up (34-grimoire.js)
const hSlotCall = i => { const W = HS.witch, H = HFH.hint; return !!(H && H.key === 'bolt' && W && W.slot[i] === 'bolt' && H.t < 540); };
