// ============================================================
//  KINDS OF WEAPON (v3, weapons): the one thing each kind does that no other does, in story worlds (V3OFF() turns
//  every property off, so the arenas, the Wilds and Free Forge play as before), and how each metal looks: its motif,
//  its trail, its motes and the glint of the held blade.
//  Hooks: kindStart(a) at the end of startAttack, kindEdge/kindHit/kindAfter in applyHit, kindProj(pr, a) when a shot
//  or a thrown weapon leaves the hand (1-combat.js); trailSty in fadeTrail and liveTrail; kindMotes in liveTrail;
//  heldGlint in the rig (07-fighters/1-fighters.js); kindTip in the tooltip.
// ============================================================
// n: the property's name in the tooltip (a word or two, no sentences)
const KIND = {
  shortsword: { n: 'quickdraw' },      // the first blow within 20 ticks of a dodge counts as on the bright glint
  sword: { n: 'parry' },               // a CLASH won gives one more cadence step and 8 stamina
  sabre: { n: 'on the beat' },              // a light blow on the bright glint is a critical one time in five more (KKEEN)
  greatsword: { n: 'cleave' },         // heavies weigh x1.4 on guards and knock back x1.2
  cleaver: { n: 'deep cuts' },         // a foe already bleeding bleeds 50% longer
  spear: { n: 'long point' },          // CLEAN's bite and guard weight from 55% of reach (its damage still from 64%)
  trident: { n: 'returns' },           // a thrown trident strikes again on the way back, for 60%
  halberd: { n: 'holds' },             // heavies weigh x1.3 on guards; knockback never carries a foe past the tip
  daggers: { n: 'backstab' },          // blows from behind x1.25, on top of CLEAN
  kama: { n: 'reaps' },                // a heavy that lands hooks the foe for 40 ticks (Reel and Cut opens)
  club: { n: 'bonk' },                 // a heavy launches anything that is not a heavy foe
  mace: { n: 'breaks guards' },        // every blow weighs x1.6 on guards
  warhammer: { n: 'quake' },           // a grounded heavy also lets go a small shock
  battleaxe: { n: 'opens wounds' },    // a heavy on a bleeding foe closes the wound, dealing some of its rest at once (KOPEN)
  greataxe: { n: 'momentum' },         // a heavy landed within 90 ticks of the last +2%, up to +6% (KMOM); a hit taken resets
  shortbow: { n: 'snap shot' },        // draws 15% quicker
  recurve: { n: 'bleeding shot' },     // a shot on the glint bleeds
  longbow: { n: 'full draw' },         // a fully drawn shot pierces two foes and does x1.25
  nunchaku: { n: 'drumroll' },         // a blow on the glint in DRUMFIRE counts one stoke more (up to STOKE_MAX + 1)
  flail: { n: 'over shields' }         // warded foes never turn it
};
// the relics' own (W.prop): +30% on the Hollow's kind / a bright-glint heavy that weighs x2 and clears a ward /
// a charged throw that hooks instead / every blow from behind a critical / a SUNDER that lets go a ring
const KIND_PROP = { oath: 'unkindled', hammer: 'first blow', hook: 'hooks', lens: 'from behind', ring: 'not broken' };
// the old weapons of the story, by the kind they handle like
const STORY_KIND = { sword: 'sword', kblade: 'sword', spear: 'spear', fangs: 'daggers', maul: 'warhammer', bow: 'shortbow', vpike: 'spear', vfangs: 'daggers', nunchaku: 'nunchaku', kmaul: 'warhammer' };
const kindOf = W => W ? W.wtype || STORY_KIND[W.id] || null : null;
const KMOM = .02, KMOM_N = 3;   // momentum: per heavy, and how many it stacks (the spec's cap is +8% a heavy to +24%: that measured +15%
                                //  on the bench against its 6% cap, +3% measured +6.4%, so +2% to +6%)
const KREAP = 300;              // reap: a foe is hooked by it at most once in this many ticks (as burn links)
const KOPEN = .35;              // open wounds: the share of the wound's rest a heavy deals at once (all of it measured +12% on the bench)
const KKEEN = .2;               // keen: the extra chance of a critical on the bright glint (always, as designed, measured +18% on the bench)
// what kindHit found, read by applyHit just after (one object, reused: no allocation per blow)
const KH = { crit: false, launch: false, gb: false, kb: 1, ky: 0, edge: 0, edge0: 0, hook: false, quake: false, open: 0 };
const kindOn = f => f === G.p && !V3OFF();

function kindStart(a) {
  const f = a.f; if (!kindOn(f)) return; const W = a.W, K = kindOf(W);
  if (K === 'shortsword' && f.dodgeCd > 4 && !a.forced) { const mark = G.time + f.dodgeCd; if (f.kQd !== mark) { f.kQd = mark; a.beat = 2; } }
  else if (K === 'sword' && f.clashAt !== undefined && G.time - f.clashAt < 60 && f.kParry !== f.clashAt) { f.kParry = f.clashAt; quickStep(f, 1); f.stam = min(f.maxstam, f.stam + 8); }
  else if (K === 'greatsword' && a.btn === 'H') a.kbm = (a.kbm || 1) * 1.2;
  else if (K === 'shortbow' && a.m.kind === 'shot') a.tm = (a.tm || W.wsp || 1) * .85;
}
// where on the weapon the blow landed; a spear's point is CLEAN from 55% of its reach (for the blow itself: the two embers a
// clean point lights still want the old 64%, KH.edge0)
function kindEdge(a, e, hx, hy) {
  const ed = edgeOf(a, e, hx, hy); KH.edge = KH.edge0 = ed; if (ed !== 0 || a.setName !== 'spear' || !kindOn(a.f) || kindOf(a.W) !== 'spear') return ed;
  const f = a.f, m = a.m; if (m.style || (m.kind !== 'thrust' && m.kind !== 'swing')) return ed;
  const L = (ARM + a.W.len) * m.reach * (a.rm || 1), u = hypot(hx - (f.x + 3 + a.face), hy - (f.y + 6)) / L;
  return (KH.edge = u >= .55 ? 1 : ed);
}
// a blow is landing: returns a damage factor; may change TH.pz and ask for a critical, a launch, a guard broken through
function kindHit(a, e, TH, crit) {
  KH.crit = KH.launch = KH.gb = KH.hook = KH.quake = false; KH.kb = 1; KH.ky = 0; KH.open = 0;
  const f = a.f; if (!kindOn(f)) return 1; const W = a.W, H = a.btn === 'H', root = e.root || e, s = e.st; let k = 1;
  switch (kindOf(W)) {
    case 'spear': if (KH.edge > 0 && KH.edge0 === 0) k /= 1.15; break;   // (long point: CLEAN's bite and guard weight from 55%; its damage
                                                                          //  stays at 64%, as it measured +12% on the bench and broke the ladder)
    case 'sabre': if (!H && a.beat === 2 && !crit && Math.random() < KKEEN) KH.crit = true; break;
    case 'greatsword': if (H) TH.pz *= 1.4; break;
    case 'cleaver': if (s && s.bleed > 0) s.bleed = max(s.bleed, round((150 + 300 * (W.bleed || .35)) * 1.5)); break;
    case 'halberd': { if (H) TH.pz *= 1.3; const d = abs(e.x + e.w / 2 - (f.x + 3)), L = (ARM + W.len) * a.m.reach; KH.kb = clamp((L - d) / 14, .15, 1); break; }
    case 'daggers': if (KH.edge > 0) k *= 1.25; break;
    case 'kama': if (H && !heavyFoe(root) && !(root.reapT > G.time)) { KH.hook = true; root.reapT = G.time + KREAP; } break;
    case 'club': if (H && !heavyFoe(root)) { KH.launch = true; KH.ky = -4.2; } break;
    case 'mace': TH.pz *= 1.6; break;
    case 'warhammer': if (H && f.onGround && !a.quaked) { a.quaked = true; KH.quake = true; } break;
    case 'battleaxe': if (H && s && s.bleed > 0) KH.open = s.bleed; break;
    case 'greataxe': if (H) {
      if (a.kMom === undefined) { const dt = G.time - (f.kMomT === undefined ? -999 : f.kMomT), n = dt <= 90 && f.regenT >= dt ? min(KMOM_N, (f.kMomN | 0) + 1) : 0; f.kMomN = n; f.kMomT = G.time; a.kMom = 1 + KMOM * n; }
      k *= a.kMom; } break;
    case 'nunchaku': if (f.rollT > 0 && a.beat > 0) { const st = a.crash !== undefined ? a.crash : a.stk | 0; if (st < QK.STOKE_MAX + 1) { k *= (1 + QK.STOKE_DMG * (st + 1)) / (1 + QK.STOKE_DMG * st); TH.pz *= (1 + QK.STOKE_PZ * (st + 1)) / (1 + QK.STOKE_PZ * st); } } break;
    case 'flail': KH.gb = true; break;
  }
  switch (W.prop) {
    case 'oath': if (HOLLOWISH.has(root.type)) k *= 1.3; break;
    case 'hammer': if (H && a.beat === 2) { TH.pz *= 2; root.warded = false; } break;
    case 'lens': if (KH.edge > 0) KH.crit = true; break;
  }
  return k;
}
// after the blow has landed
function kindAfter(a, e, hx, hy, dmg) {
  if (e.dead && !KH.quake) return; const f = a.f;
  if (KH.hook && !e.dead && applyStatus(e, 'hook', f)) { const s = e.st; if (s) s.hook = 40; }
  // (the wound's rest at once, and the wound is closed: this blow does not open it again; through dotTick, so a fighter
  //  falls as a fighter (its drops, its yield) and one that has yielded is left be)
  if (KH.open > 0 && !e.dead && !e.noHit) { const n = max(1, round(ceil(KH.open / 30) * 3 * KOPEN)); e.st.bleed = 0; dotTick(e, n, '#ff5a5a'); }
  if (KH.quake) kindShock(a, e.x + e.w / 2, KQUAKE);
}
// a SUNDER with the Ringbreaker lets go a ring
function kindSunder(a, e, hx, hy) { if (a.W.prop === 'ring' && kindOn(a.f)) kindShock(a, hx, KRING); }
const KQUAKE = { r: 18, dmg: .4, kb: [1.5, -2], launch: 0 }, KRING = { r: 40, dmg: .6, kb: [3, -2.4], launch: 1 };
// a shock along the ground: like a landing slam, but it breaks no tile
function kindShock(a, cx, S) {
  const f = a.f, fy = f.y + f.h;
  for (const q of foesOf(f)) { if (q.dead || q.noHit || q.fighter) continue; const dx = q.x + q.w / 2 - cx; if (abs(dx) < S.r + q.w / 2 && q.y < fy + 8 && q.y + q.h > fy - 26) strike(f, q, max(1, round(a.W.dmg * S.dmg * a.stale)), (sign(dx) || 1) * S.kb[0], S.kb[1], { stop: 2, launch: S.launch, hx: q.x + q.w / 2, hy: q.y + q.h }); }
  if (near(f)) { addShake(S.r > 20 ? 4 : 2); sfx('boom', 40); }
  G.trails.push({ kind: 'ring', x: cx, y: fy, r: S.r, life: 10, max: 10 }); dust(cx, fy - 1, S.r > 20 ? 10 : 5);
}
// a shot or a thrown weapon leaves the hand
function kindProj(pr, a) {
  if (!pr || !a || !kindOn(a.f)) return; const K = kindOf(a.W);
  if (pr.type === 'arrow') {
    if (pr.beat > 0) { pr.dmg = max(1, round(pr.dmg * BOW_GLINT)); if (K === 'longbow') kPierce(pr, 1); else if (K === 'recurve') pr.wst = Object.assign({ bleed: 0, poison: 0, frost: 0, burn: 0 }, pr.wst, { bleed: max(.3, (pr.wst && pr.wst.bleed) || 0) }); }
    if (K === 'longbow' && a.charged) { pr.dmg = max(1, round(pr.dmg * 1.25)); kPierce(pr, 2); }
  } else if (pr.type === 'javelin' && pr.ret && K === 'trident') {
    // the way back: each foe it struck going out is struck again as it flies home
    const hits = pr.hits, add0 = hits.add;
    // (not a fighter: the echo strikes as a creature would be struck, and a hollowborn or Vesper must fall as a fighter)
    hits.add = function (v) { if (!pr.back && v && !v.dead && !v.fighter && !v.noHit) (G.wfx || (G.wfx = [])).push({ k: 'echo', e: v, f: pr.owner, dmg: max(1, round(pr.dmg * .6)), t: 18 }); return add0.call(this, v); };
  }
}
// a shot that goes through n foes and stops in the next
function kPierce(pr, n) {
  if (pr.pierce === true && !pr.pn) return; pr.pn = max(pr.pn || 0, n);
  Object.defineProperty(pr, 'pierce', { configurable: true, enumerable: true, get() { return this.hits.size <= this.pn; } });
}
// the Bellows-Hook: a charged throw hooks the foe in front instead, and pulls it in a little
function kindHookThrow(a) {
  const f = a.f; if (a.W.prop !== 'hook' || !kindOn(f)) return false; const reach = (ARM + a.W.len) * 2.2, cx = f.x + 3; let best = null, bd = 1e9;
  for (const e of foesOf(f)) { if (e.dead || e.noHit || e.fighter) continue; const dx = (e.x + e.w / 2 - cx) * a.face; if (dx < -4 || dx > reach || abs(e.y + e.h / 2 - (f.y + 8)) > 30) continue; if (dx < bd) { bd = dx; best = e; } }
  sparks(cx + a.face * 10, f.y + 8, 6, a.face, 2, ['#ff8a3d', '#ffd35a', '#5a5468']); fsx(f, 'thrust', 0);
  if (!best) return true;
  if (applyStatus(best, 'hook', f)) { const pull = -a.face * 24; let x = best.x; for (let i = 0; i < 24; i++) { const nx = x + sign(pull); if (boxHits(nx, best.y, best.w, best.h)) break; x = nx; } best.x = best.px = x; }
  G.trails.push({ kind: 'beam', x: cx + a.face * 6, y: f.y + 8, x2: best.x + best.w / 2, y2: best.y + best.h / 2, w: 1, life: 6, max: 6, col: '#ff8a3d' });
  return true;
}
// ---------------- the tooltip: reach, speed and weight in five pips each, and the property's name ----------------
// (the pips are worked out once per weapon; the name shows only where the properties work)
function kindTip(it) {
  if (!it.kPips) {
    const T0 = it.wtype && WTYPE[it.wtype], sz = T0 ? T0.sz : { fangs: 2, sword: 3, spear: 3, maul: 4, chuks: 3, bow: 3, brawl: 1 }[it.set] || 3, sp = it.wsp || (T0 ? T0.sp : 1);
    const reach = it.len <= 9 ? 1 : it.len <= 13 ? 2 : it.len <= 17 ? 3 : it.len <= 22 ? 4 : 5, speed = sp <= .86 ? 5 : sp <= .95 ? 4 : sp <= 1.05 ? 3 : sp <= 1.16 ? 2 : 1, weight = clamp(sz, 1, 5);
    const bar = n => '▪'.repeat(n) + '▫'.repeat(5 - n); it.kPips = '→' + bar(reach) + '  ◔' + bar(speed) + '  ▲' + bar(weight);
  }
  const K = kindOf(it); KTIP[0] = it.kPips; KTIP[1] = V3OFF() ? '' : it.prop ? KIND_PROP[it.prop] : K && KIND[K] ? KIND[K].n : ''; return KTIP;
}
const KTIP = ['', ''];
// ---------------- looks: a motif per metal, swapped into the kind's rows (sizes and grips hold) ----------------
function motif(rows, mt, set) {
  if (!rows) return rows; const R = rows.map(r => r.split('')), H = R.length, mid = H >> 1, at = (y, x) => y >= 0 && y < H && x >= 0 && x < R[y].length ? R[y][x] : null;
  const gcol = () => { for (let y = 0; y < H; y++) { const x = R[y].indexOf('g'); if (x >= 0) return x; } return -1; };
  const gends = () => { const x = gcol(); if (x < 0) return null; let y0 = -1, y1 = -1; for (let y = 0; y < H; y++) if (R[y][x] === 'g') { if (y0 < 0) y0 = y; y1 = y; } return [x, y0, y1]; };
  const topRow = ch => { for (let y = 0; y < H; y++) if (R[y].includes(ch)) return y; return -1; }, botRow = ch => { for (let y = H - 1; y >= 0; y--) if (R[y].includes(ch)) return y; return -1; };
  const every = (y, ch, n, to) => { if (y < 0) return; let c = 0; for (let x = 0; x < R[y].length; x++) if (R[y][x] === ch && ++c % n === 0) R[y][x] = to; };
  if (mt === 'copper' || mt === 'bronze') {          // crude: a blunt tip and a rivet in the guard
    const r = R[mid], t = r.lastIndexOf('b'); if (t >= 0) r[t] = '.'; const G0 = gends(); if (G0) { const y = (G0[1] + G0[2]) >> 1; if (R[y][G0[0]] === 'g') R[y][G0[0]] = 'x'; }
  } else if (mt === 'iron' || mt === 'steel' || mt === 'ember' || mt === 'deep') {   // forged: a fuller down the blade
    if (set === 'sword') { const r = R[mid], s0 = r.indexOf('w'), s1 = r.lastIndexOf('w'); if (s0 >= 0) for (let x = s0 + 3; x <= s0 + (s1 - s0) * .6; x++) if (r[x] === 'w') r[x] = 'B'; }
  } else if (mt === 'cinder') every(topRow('b'), 'b', 3, 'x');   // serrated
  else if (mt === 'gloom') {                                       // rooted: knots in the haft, the guard curling
    for (const r of R) { let c = 0; for (let x = 0; x < r.length; x++) if (r[x] === 'h' && ++c % 3 === 0) r[x] = 'x'; }
    const G0 = gends(); if (G0) { const [x, y0, y1] = G0; for (const [y, dx] of [[y0 - 1, -1], [y0 - 1, 1], [y1 + 1, -1], [y1 + 1, 1], [y0, 1], [y1, 1]]) if (at(y, x + dx) === '.') { R[y][x + dx] = 'g'; break; } for (const [y, dx] of [[y1 + 1, -1], [y1 + 1, 1], [y1, 1]]) if (at(y, x + dx) === '.') { R[y][x + dx] = 'g'; break; } }
  } else if (mt === 'prism') { for (let y = 0; y < H; y++) for (let x = 0; x < R[y].length; x++) if (R[y][x] === 'w' && (x + y) % 2) R[y][x] = 'b'; }   // faceted
  else if (mt === 'rime') { const y = botRow('B'); if (y >= 0 && y + 1 < H) { let c = 0; for (let x = 0; x < R[y].length; x++) if (R[y][x] === 'B' && ++c % 4 === 0 && at(y + 1, x) === '.') R[y + 1][x] = 'x'; } }   // icicled
  else if (mt === 'hour') { every(topRow('b'), 'b', 4, '.'); for (const r of R) for (let x = 0; x < r.length; x++) if (r[x] === 'p') r[x] = 'x'; }   // toothed
  else if (mt === 'storm') { for (let y = 0; y < H; y++) for (let x = 0; x < R[y].length; x++) if (R[y][x] === 'w' && (x + 2 * y) % 6 === 0) R[y][x] = 'x'; }   // forked
  else if (mt === 'dawn') { const G0 = gends(); if (G0) { const [x, y0, y1] = G0; for (const y of [y0, y1]) for (const dx of [-1, 1]) if (at(y, x + dx) === '.') R[y][x + dx] = 'x'; } }   // rayed
  return R.map(r => r.join(''));
}
// ---------------- trails: each metal's own outer and inner colour; the tempo tint colours the inner pass only ----------------
// (with the tint's own colour, its first: amber in time, cyan crisp, red in a crescendo, grey rushed; its white would vanish
//  into the white inner passes of steel, glass, rime and storm)
const KPRISM = '#prism', KPRISM_C = ['#ffd0f4', '#d0f0ff', '#fff0c0'];
const TRAIL = {
  copper: ['#c98a2b', '#fff1a8'], bronze: ['#a8702e', '#ffe0a0'], iron: ['#8f7fc0', '#efe8ff'], steel: ['#5a6a80', '#ffffff'], glass: ['#6fb9c9', '#ffffff'], deep: ['#8a3a44', '#ffb0a0'],
  ember: ['#e2542b', '#fff1a8'], cinder: ['#c94a2a', '#ffe0b0'], gloom: ['#2fb8a8', '#e0fff4'], prism: ['#a58ae0', KPRISM], rime: ['#8fd0d8', '#ffffff'], hour: ['#c9a44a', '#fff8d8'],
  storm: ['#7a8ad8', '#ffffff'], dawn: ['#ff9a3d', '#fff1a8'], oath: ['#5a566a', '#e8e4f4']
};
const TRAIL_C = {};   // [tier][inner] -> the pair handed to arcTrail and stabTrail (made once each)
function trailSty(a, sty) {
  const W = a.W, t = W.trl || W.tier, T0 = t && TRAIL[t]; if (!T0) return sty; const m = a.m; if (m && (m.style || m.pair)) return sty;
  const inner = sty ? sty[0] : T0[1], C = TRAIL_C[t] || (TRAIL_C[t] = {}); return C[inner] || (C[inner] = [T0[0], inner]);
}
const trailCol = c => c === KPRISM ? KPRISM_C[(G.time >> 3) % 3] : c;
// ---------------- motes: from cinder on, the player's swings shed one every 2 ticks at the tip ----------------
// (their own particles: a ring of KMOTE_N made once, lent to G.parts and the glow pass draws them with the sparks, so a swing
//  makes no garbage and no more than KMOTE_N are ever out; when all are out the oldest moves to the tip. None is made off screen.
//  The storm's sparks are short beams, lent to G.trails the same way.)
const KMOTE = { cinder: 1, gloom: 2, prism: 3, rime: 4, hour: 5, storm: 6, dawn: 7 }, KMOTE_N = 32, KMP = [], KMB = [];
let kmI = 0, kmB = 0;
function kMote(x, y, vx, vy, life, col, glow, g, fr) {
  if (G.parts.length > 1400) return; const i = kmI; kmI = (i + 1) % KMOTE_N; let q = KMP[i], push = true;
  if (!q) q = KMP[i] = { x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, col: '', sz: 1, g: 0, fr: 1, glow: 0, hit: 0 };
  else if (q.life > 0) push = !G.parts.includes(q);   // (still out, unless the list was emptied)
  q.x = x; q.y = y; q.vx = vx; q.vy = vy; q.life = q.max = life; q.col = col; q.glow = glow; q.g = g; q.fr = fr; if (push) G.parts.push(q);
}
function kBeam(x, y, x2, y2) {
  const i = kmB; kmB = (i + 1) % 4; let t = KMB[i], push = true;
  if (!t) t = KMB[i] = { kind: 'beam', x: 0, y: 0, x2: 0, y2: 0, w: 1, life: 0, max: 4, col: '#e8f0ff' };
  else if (t.life > 0) push = !G.trails.includes(t);
  t.x = x; t.y = y; t.x2 = x2; t.y2 = y2; t.life = 4; if (push) G.trails.push(t);
}
function kindMotes(fi, a, x, y) {
  if (fi !== G.p || a.pt === a.kMoteT || (a.pt | 0) % 2) return; a.kMoteT = a.pt;
  if (SETTINGS.fpsMode || (wildOn() ? wOffScreen(x, y) : x < G.cam.x - 8 || x > G.cam.x + VS.vw + 8 || y < G.cam.y - 8 || y > G.cam.y + VS.vh + 8)) return;
  const W = a.W, k = KMOTE[W.tier], j = ((G.time * 7919) % 97) / 97 - .5, life = 20 + ((G.time * 31) % 11);
  if (k === 1) kMote(x, y, j * .6, .2, life, j > 0 ? '#ff9a5a' : '#ffd35a', 1, .05, .985);
  else if (k === 2) kMote(x, y, j * .4, -.35, life, '#6ff0c0', 1, -.01, .97);
  else if (k === 3) kMote(x, y, j * .3, j * .3, life >> 1, '#ffffff', 1, 0, .985);
  else if (k === 4) kMote(x, y, j * .5, .15, life, '#ffffff', 0, .015, .96);
  else if (k === 5) { kMote(x, y, 0, -.2, life, '#ffd35a', 1, 0, .985); kMote(x + 1, y, 0, -.2, life, '#ffd35a', 1, 0, .985); kMote(x, y + 1, 0, -.2, life, '#fff1a8', 1, 0, .985); }
  else if (k === 6) kBeam(x, y, x + j * 12, y - 6 + j * 4);
  else if (k === 7) kMote(x, y, j * .5, -.3, life, j > 0 ? '#ff9a3d' : '#fff1a8', 1, -.01, .985);
  if (W.bleed && (a.pt | 0) % 6 === 0) kMote(x, y, 0, .3, 24, '#c93a2a', 0, .12, .985);
  else if (W.poison && (a.pt | 0) % 6 === 0) kMote(x, y, 0, .3, 24, '#7ddc6f', 0, .12, .985);
}
// ---------------- the held glint: a white pixel runs along the blade every 120 idle ticks ----------------
const KGLINT_T = { ember: 1, cinder: 1, gloom: 1, prism: 1, rime: 1, hour: 1, storm: 1, dawn: 1 }, KGLINT = new Map();
function heldGlint(it, f) {
  if (f !== G.p || f.atk || !it.held || !(KGLINT_T[it.tier] || it.relicV3 || it.id in ARM_UNIQ)) return it;
  let fr = KGLINT.get(it.id); if (!fr) { fr = glintFrames(it); KGLINT.set(it.id, fr); }
  const t = (G.time | 0) % 120; return t < fr.length * 2 ? fr[t >> 1] : it;
}
function glintFrames(it) {
  const src = it.held, w = src.width, h = src.height, y = h >> 1, [t0, tx0] = mk(w, h), out = []; tx0.drawImage(src, 0, 0); const d = tx0.getImageData(0, 0, w, h).data;   // (a copy is read, not the sprite)
  const x0 = max(0, (it.grip ? it.grip[0] : 0) + 2);
  for (let x = x0; x < w; x++) { if (d[(y * w + x) * 4 + 3] < 100) continue; const [c, cx] = mk(w, h); cx.drawImage(src, 0, 0); cx.fillStyle = '#ffffff'; cx.fillRect(x, y, 1, 1); const o = Object.create(it); o.held = c; out.push(o); }
  return out;
}
