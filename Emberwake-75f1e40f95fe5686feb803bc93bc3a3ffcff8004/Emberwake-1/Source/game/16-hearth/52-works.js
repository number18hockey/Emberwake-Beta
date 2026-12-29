// ================================================================
//  Emberwake — the Hearth: work that takes its time.
//    raising      a building goes up only while hands are at it: the town's people walk out to the blueprint by day
//                 (a few are kept from their trades for it) and the warden lends theirs at any hour, standing by it.
//                 How long a level takes, and what each pair of hands adds: BALANCE_CONFIG.build.work. The first few
//                 of the queue are worked at once, the warden's hands at whichever they stand by (91-builders.js
//                 hBldSitesTick); the builders at each are counted as they swing (42-townlife.js hBuilder)
//    the plan     a building going up shows what it will be, faintly, over its ground, with a bar over it, the
//                 hands at it, and the cord and stakes it was laid out with
// ================================================================
// (crew: all the town's hands at the sites the tick before; at: so many at each; wdAt: the site the warden's hands went to;
// plan: where the hands go this tick, 91-builders.js hCrewPlan; waitK: ticks each has stood with nobody at it by day;
// night, nightW: whether it was night the tick before, and in which world's town, for the word at dusk)
const HWORK = { crewN: 0, crew: 0, wd: false, key: null, busy: false, waitT: 0, told: {}, hamT: 0, ghost: new Map(), atN: {}, at: {}, wdAt: null, plan: null, waitK: {}, night: undefined, nightW: null, lights: null, lightT: -1 };

// ---------------- raising ----------------
// how long one level takes with a full crew at it, in seconds, from what the building table measures (t)
function hWorkSecs(t) { const W = BALANCE_CONFIG.build.work; return max(W.min, W.base * Math.pow(max(1, t) / W.ref, W.curve)); }
const hCrewFull = () => BALANCE_CONFIG.build.work.crew.reduce((a, b) => a + b, 0);
// what so many of the town's people at it, and the warden (or not), add up to
function hCrewK(n, wd) { const W = BALANCE_CONFIG.build.work; let k = wd ? W.warden : 0; for (let i = 0; i < min(n | 0, W.crew.length); i++) k += W.crew[i]; return k; }
// is the warden standing by the building going up, on their feet?
const hHandAt = key => !!(HWD.act && HWD.act.hand === key && HU.cmd && HU.cmd.st === 'idle');   // (E held at this blueprint: 15-warden.js hNearScan)
function hWardenAt(key) {
  const u = HU.cmd; if (!u || u.dead || u.st === 'down' || HWD.fall || !HS.lots[key]) return false;
  const r = hLotRect(key), n = BALANCE_CONFIG.build.work.near, dx = max(r[0] - u.x, 0, u.x - r[0] - r[2]), dy = max(r[1] - u.y, 0, u.y - r[1] - r[3]);
  return dx <= n && dy <= n;
}
// so many of the town's people kept from their trades while something is going up (1-hearth.js hAssign): more with a
// builders' lodge (BALANCE_CONFIG.work.builders.keep)
function hWorkKeep() { const S = HS; return S.queue.some(k => S.lots[k] && S.lots[k].up) || hGateGoing() ? min(BALANCE_CONFIG.build.work.hands + hBldOf(BALANCE_CONFIG.work.builders.keep), S.folk.length) : 0; }
// once a tick, before the building at the head of the queue is worked at: who was at it the tick before
function hWorkCount() {
  const S = HS; HWORK.crew = HWORK.crewN; HWORK.crewN = 0; HWORK.at = HWORK.atN; HWORK.atN = {};
  const busy = S.queue.some(k => S.lots[k] && S.lots[k].up) || hGateGoing(); if (busy !== HWORK.busy) { HWORK.busy = busy; hAssign(); }   // (hands kept back for it, or given back to their trades. 8.7: a gate going up keeps them too: 91-builders.js)
  if (!busy) { HWORK.key = null; HWORK.wd = false; HWORK.waitT = 0; HWORK.waitK = {}; HWORK.wdAt = null; }
}
// a building going up, for one tick: as much of it goes up as the hands at it raise (n of the town's: those counted at
// it the tick before; the warden's only at the one they work at, 91-builders.js hWardenSite; hand: E held at it, 2.8)
function hWorkStep(key, L, n = HWORK.crew) {
  const wd = hWardenAt(key) && hWardenSite() === key, k = hSiteK(key, n, wd), N = hNext(L); HWORK.key = key; HWORK.wd = wd; if (wd) HWORK.wdAt = key; if (!N) return;
  if (k <= 0) { hWorkWait(key, L); return; } HWORK.waitT = 0; HWORK.waitK[key] = 0;
  L.b = min(1, L.b + k / (hCrewFull() * hWorkSecs(N.t) * 60));
  if (wd) hWardenHammer(key);
  if (L.b >= 1) hBuilt(key);
}
// seconds left on it at the pace it goes now (-1: nobody is at it)
function hWorkLeft(key) {
  const L = HS.lots[key], N = L && hNext(L); if (!N || !L.up) return 0; const on = hSiteOn(key), wd = HWORK.wdAt === key, k = on || wd ? hSiteK(key, on ? HWORK.at[key] | 0 : 0, wd) : 0;
  return k > 0 ? (1 - L.b) * hCrewFull() * hWorkSecs(N.t) / k : -1;
}
// so many seconds, as words: '12 s', '1 min 40 s'
function hSecsWord(s) { s = max(1, round(s)); return s < 60 ? s + ' s' : floor(s / 60) + ' min' + (s % 60 ? ' ' + (s % 60) + ' s' : ''); }
// (6.2) the time of day by the clock, as a time something will be ready by: 'mid-morning', 'dusk'
function hClockWord(c) { c = ((c % 1) + 1) % 1; const W = BALANCE_CONFIG.work.ready.words; for (const [to, w] of W) if (c < to) return w; return W[W.length - 1][1]; }
// (6.2) a time shown for work that the dark slows or stops: secs is the work left at the pace it goes now, night the share of
// the day's pace it keeps in the dark (0: it waits for daylight). Done before the light changes: 'about 40 s'. Else it is
// walked forward by the clock (a long night is slow to pass: 90-flow.js hPace) and said by the clock: 'ready by mid-morning',
// 'ready by midday tomorrow', or in days. Returns [words, ticks until done]
function hReadyWords(secs, night) {
  if (!(secs > 0)) return ['about 1 s', 60]; const R = BALANCE_CONFIG.work.ready, c0 = ((G.clock % 1) + 1) % 1, lit = c => hDnAt(c) > .3, k0 = lit(c0) ? 1 : night;
  if (!(k0 > 0)) return ['', -1]; let need = secs * 60 * k0, c = c0, t = 0, wraps = 0, turned = false;
  for (let i = 0; i < R.steps && need > 0; i++) { const k = lit(c) ? 1 : night; if (k !== k0) turned = true; need -= R.step * k; t += R.step; const nc = c + R.step * max(.05, hPace(c)) / 36000; if (nc >= 1) wraps++; c = nc % 1; }
  if (!turned) return ['about ' + hSecsWord(secs), round(secs * 60)];
  if (need > 0 || t > 36000 * 1.5) return ['about ' + max(2, round(t / 36000)) + ' days', t];
  const today = lit(c0) && c0 < .54;   // (begun in the day: ready the next day is 'tomorrow'. Begun at night, the next morning is plain 'by mid-morning')
  return ['ready by ' + hClockWord(c) + (wraps && today ? ' tomorrow' : ''), t];
}
// seconds it would take a full crew, from the start
const hWorkFull = (kind, lv) => { const N = HB[kind] && HB[kind].lv[lv | 0]; return N ? hWorkSecs(N.t) / hTreeBuildK() : 0; };
// nobody at it by day for a while: the town is told why, once for each building
function hWorkWait(key, L) {
  if (G.dn <= .3 || hRaidOn() || HWORK.told[key]) return; HWORK.waitT++; if ((HWORK.waitK[key] = (HWORK.waitK[key] | 0) + 1) < 600) return; HWORK.told[key] = 1;
  const nm = hDef(L) && L.lv > 0 ? hNext(L).n.toLowerCase() : HB[L.k].lv[0].n.toLowerCase();
  hSay('The ' + nm + ' waits for hands. Stand by it and build, or let some of the town off their trades (fewer hands at a workplace).', '#ffd35a');
}
// the warden at work: a knock and chips every so often, toward the building
function hWardenHammer(key) {
  const u = HU.cmd; if (!u || ++HWORK.hamT % 34) return; const r = hLotRect(key), sx = u.x < r[0] + r[2] / 2 ? 1 : -1;
  hFeelChipsOf(u.x + sx * 8, u.y - 8, 'wood', 2); if (Math.random() < .4) hFx('spark', u.x + sx * 9, u.y - 10, { life: 7 });
  sfx(HWORK.hamT % 68 ? 'thud' : 'saw', 120);
}

// ---------------- the plan over the ground ----------------
// a building's picture in the blue of a plan (kept, one for each kind, level and seed)
function hGhostOf(kind, lv, seed) {
  const k = kind + lv + ':' + seed; let g = HWORK.ghost.get(k); if (g) return g;
  const s = hearthSprite(kind, lv, seed); if (!s || !s.cv) return null; const [cv, x] = mk(s.w, s.h);
  x.drawImage(s.cv, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#9fd0ff'; x.fillRect(0, 0, s.w, s.h);
  x.globalCompositeOperation = 'source-over'; x.fillStyle = 'rgba(18,32,64,.55)'; for (let y = 1; y < s.h; y += 3) x.fillRect(0, y, s.w, 1);   // (ruled, as a plan is)
  g = { cv, w: s.w, h: s.h, ax: s.ax }; if (HWORK.ghost.size > 60) HWORK.ghost.clear(); HWORK.ghost.set(k, g); return g;
}
// on the ground, under everyone: the cord and stakes a new building was laid out with
function hBlueprints(c) {
  const S = HS; if (!S) return; const tk = (TOWN.t >> 4) & 1;
  for (const key of S.queue) {
    const L = S.lots[key]; if (!L || !L.up || L.lv > 0) continue; const b = L.x !== undefined ? hLotBox(key) : null, r = b ? [b[0], b[1], b[2] - b[0], b[3] - b[1]] : hLotRect(key);
    const x0 = round(r[0]), y0 = round(r[1] + (b ? 0 : r[3] - 22)), x1 = round(r[0] + r[2]) - 1, y1 = round(r[1] + r[3]) - 1;
    c.fillStyle = 'rgba(244,234,210,' + (tk ? .55 : .4) + ')';
    for (let x = x0 + 2; x < x1 - 1; x += 4) { c.fillRect(x, y0, 2, 1); c.fillRect(x, y1, 2, 1); }
    for (let y = y0 + 2; y < y1 - 1; y += 4) { c.fillRect(x0, y, 1, 2); c.fillRect(x1, y, 1, 2); }
    for (const [sx, sy] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) { c.fillStyle = HPAL.wood[1]; c.fillRect(sx - 1, sy - 3, 2, 4); c.fillStyle = HPAL.wood[4]; c.fillRect(sx - 1, sy - 3, 2, 1); }
  }
}
// over heads: what it will be, faintly, and a bar with the hands at it, over every building going up
function hSiteBars(c, al, x0, x1, y0, y1) {
  const S = HS; if (!S || !S.queue.length) return;
  const on = hSites(); hHelpRing(c);   // (the ring the warden's hands count inside, while they are near: 91-builders.js)
  hQueue().forEach(key => {
    const L = S.lots[key], qi = on.includes(key) ? 0 : 1, r = hLotRect(key); if (r[0] > x1 || r[0] + r[2] < x0 || r[1] > y1 || r[1] + r[3] < y0) return;
    const [mx, by] = hLotAt(key), lv = L.lv + 1, g = hGhostOf(L.k, lv, L.seed);
    if (g && L.b < .995) { c.globalAlpha = (qi ? .16 : .26) * (1 - L.b * .7); c.drawImage(g.cv, round(mx - g.ax), round(by - g.h)); c.globalAlpha = 1; }
    const top = round(r[1] + r[3]) + 4, w = 28, x = round(mx - w / 2), n = qi ? 0 : min(HWORK.at[key] | 0, 4), wd = HWORK.wdAt === key, idle = !qi && !n && !wd;   // (2.8: at the blueprint's foot, where the canopy never hides it)
    c.fillStyle = '#120d1f'; c.fillRect(x - 1, top - 1, w + 2, 5);
    c.fillStyle = qi ? '#3a3350' : '#4a3a24'; c.fillRect(x, top, w, 3);
    c.fillStyle = qi ? '#8a86a0' : idle && (TOWN.t >> 4) & 1 ? '#b08a3a' : HUI.gold; c.fillRect(x, top, max(1, round(w * clamp(L.b, 0, 1))), 3);
    if (!qi) { c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x, top, max(1, round(w * clamp(L.b, 0, 1))), 1); }
    // the hands at it: a pip for each of the town's people, a bright one for the warden
    let px = x + w + 3; for (let i = 0; i < n; i++, px += 3) { c.fillStyle = '#120d1f'; c.fillRect(px - 1, top - 1, 4, 4); c.fillStyle = HUI.paper; c.fillRect(px, top, 2, 2); }
    if (wd) { c.fillStyle = '#120d1f'; c.fillRect(px - 1, top - 1, 4, 4); c.fillStyle = '#ff8a3d'; c.fillRect(px, top, 2, 2); }   // (the warden's own hands: no words. 63-calm.js)
    if (qi) { c.fillStyle = '#120d1f'; c.fillRect(x - 6, top - 1, 4, 5); c.fillStyle = HUI.mute; c.fillRect(x - 5, top, 2, 3); }   // (waiting its turn)
  });
}

// ================================================================
//  ORDERS: what the forge makes (arms, armour, tools, fire pots, masterworks, the army's arms), the runes cut and the
//  brews stirred. Paid for when given (the goods, the ember, what the wild gave), then worked at their place, one at a
//  time at each, and given back in full if stopped. The numbers: BALANCE_CONFIG.work.
//    the forge  its smiths work it (as many as work there), by day and, while it has an order, after dark; the warden
//               standing at it lends a hand at any hour. With no forge in the town, the warden works it at the hearth
//    a rune     cut at the forge by the warden's own hand: it goes on only while they stand there
//    a brew     stirred at the cauldron it was begun at (the hearth, or a witch's), the same
//  HS.orders: [{ k: gear | army | rune | brew, ref, n, b (0..1), secs, c (goods paid, HCOST's order), rg (what the wild
//  gave), m (how many times it), army (a rune for every soldier), at (a lot, or '0p': the hearth), x, y }]
// ================================================================
const hOrders = () => HS.orders || (HS.orders = []);
const hStation = o => o.k === 'gear' || o.k === 'army' ? 'forge' : o.k;
const hOrderOf = ref => hOrders().find(o => o.ref === ref) || null;
function hOrdersLoad(S, d) {
  S.orders = Array.isArray(d) ? d.filter(o => o && typeof o.k === 'string' && typeof o.ref === 'string' && /^(gear|army|rune|brew)$/.test(o.k)).map(o => ({ k: o.k, ref: o.ref, n: String(o.n || o.ref), b: clamp(num(o.b, 0), 0, .99), secs: max(1, num(o.secs, 10)),
    c: Array.isArray(o.c) ? o.c.map(n => max(0, n | 0)) : [], rg: o.rg && typeof o.rg === 'object' ? o.rg : null, m: max(1, o.m | 0), army: o.army ? 1 : 0, at: typeof o.at === 'string' ? o.at : null, x: num(o.x, 0), y: num(o.y, 0) })) : [];
}
function hOrdersSave() { return hOrders().filter(o => !o.net).map(o => Object.assign({}, o, { b: r2(o.b), on: undefined })); }
// where it is worked: a lot's key (the forge, or the hearth: '0p'), or a spot out in the country (a witch's cauldron)
function hOrderKey(o) { if (hStation(o) !== 'brew') return hKindOn('forge') || '0p'; return o.at; }
function hOrderRect(o) { const key = hOrderKey(o); return key ? hLotRect(key) : [o.x - 12, o.y - 26, 24, 26]; }
const hOrderPlace = o => { const key = hOrderKey(o); return key === '0p' ? (hStation(o) === 'brew' ? 'the cauldron at the hearth' : 'the hearth') : key ? 'the forge' : "the witch's cauldron"; };
// is the warden standing at it?
function hOrderWarden(o) {
  const u = HU.cmd; if (!u || u.dead || u.st === 'down' || HWD.fall) return false; const r = hOrderRect(o), n = BALANCE_CONFIG.work.near;
  return max(r[0] - u.x, 0, u.x - r[0] - r[2]) <= n && max(r[1] - u.y, 0, u.y - r[1] - r[3]) <= n;
}
// the forge's smiths at work: those whose trade it is, by day and night alike while it has an order (5-folk.js keeps
// them at it after dark: 91-builders.js hNightSmith), with no raid on and the town not risen
// (6.2) the smiths whose trade the forge is, wherever they are now: those who will be at an order given now
function hOrderCrew(o) { const key = hOrderKey(o); if (!key || key === '0p' || hStation(o) !== 'forge') return 0; return HS.folk.filter(f => f.job === key && !f.out).length; }
function hOrderSmiths(o) { const key = hOrderKey(o); if (!key || key === '0p' || hStation(o) !== 'forge' || hRaidOn() || hRevolt()) return 0; return HS.folk.filter(f => f.job === key && !f.out && f.st !== 'home').length; }
// what the hands at it add up to, as a share of all its hands (the forge: three smiths; a rune or a brew: the warden)
function hOrderPace(o) {
  const W = BALANCE_CONFIG.work, wd = hOrderWarden(o); if (hStation(o) !== 'forge') return wd ? 1 : 0;
  const n = hOrderSmiths(o); let k = wd ? W.warden : 0; for (let i = 0; i < min(n, W.crew.length); i++) k += W.crew[i]; return k / W.crew.reduce((a, b) => a + b, 0);
}
// seconds left at the pace it goes now (-1: nobody is at it)
function hOrderLeft(o) { const k = hOrderPace(o); return k > 0 ? (1 - o.b) * o.secs / k : -1; }
// the head of each place's line, worked for one tick (1-hearth.js hearthTick)
function hOrdersTick() {
  const L = hOrders(); if (!L.length) return; const seen = {};
  for (const o of L.slice()) {
    if (o.net) continue; const st = hStation(o); if (seen[st]) { o.on = 0; continue; } seen[st] = 1;   // (net: the host's forge has it in hand, 98-together.js)
    const k = hOrderPace(o); o.on = k > 0 ? 1 : 0; if (!k) continue;
    o.b += k / (o.secs * 60); if ((TOWN.t + o.secs) % BALANCE_CONFIG.work.spark === 0) hOrderKnock(o);
    if (o.b >= 1) hOrderDone(o);
  }
}
// a knock of the hammer at the anvil (sparks), or a stir of the pot (steam)
function hOrderKnock(o) {
  const r = hOrderRect(o), x = r[0] + r[2] / 2 + frand(-6, 6), y = r[1] + r[3] - 6;
  if (hStation(o) === 'brew') { for (let i = 0; i < 3; i++) hFx('dust', x + frand(-4, 4), y - 4 - i * 3, { life: 18 }); if (hOrderWarden(o)) sfx('stir', 400); return; }
  hFeelChips(x, y - 4, '#ffd35a', 3, '#fff6d8'); hFx('spark', x, y - 6, { life: 7 }); if (hOrderWarden(o) || abs((HU.cmd || { x: 1e9 }).x - x) < 260) sfx('anvil', 300);
}
// the order is given: what it costs is taken now, and it goes into its place's line
function hOrderGive(o) {
  const L = hOrders(); L.push(Object.assign({ b: 0, m: 1, army: 0, c: [], rg: null, at: null, x: 0, y: 0 }, o));
  const q = L[L.length - 1], ahead = L.filter(p => p !== q && hStation(p) === hStation(q)).length, sm = hStation(q) === 'forge' && hKindOn('forge');
  // (6.2: the time is the smiths' own: as many as the forge has, at their pace, day or night (they get up for an order:
  // 5-folk.js); none, and it is said so; a raid on, and they start after it)
  const n = sm ? hOrderCrew(q) : 0, W = BALANCE_CONFIG.work, all = W.crew.reduce((a, b) => a + b, 0); let k = 0; for (let i = 0; i < min(n, W.crew.length); i++) k += W.crew[i];
  const you = hSecsWord(q.secs * all / W.warden), at = ahead ? 'in line at ' + hOrderPlace(q) + ': ' + ahead + ' ahead of it' : !sm ? 'at ' + hOrderPlace(q) + ': stand by it and work it, about ' + hSecsWord(q.secs)
    : !n ? 'at the forge: no smith works it. stand at it yourself (about ' + you + '), or give it hands' : 'at the forge: about ' + hSecsWord(q.secs * all / k) + ' with ' + n + ' smith' + (n > 1 ? 's' : '') + (hRaidOn() ? ', once the raid is over' : hRevolt() ? ', once the town is quiet' : '') + '. stand by to help';
  hToast(q.n, at, HUI.gold, HUI_IC.hammer || null);
  sfx('place', 0); G.dirty = true; return true;
}
// stopped: everything it took is given back
function hOrderBack(o, quiet) {
  const L = hOrders(), i = L.indexOf(o); if (i >= 0) L.splice(i, 1);
  HCOST.forEach((r, k) => { if (o.c[k]) HS.stock[r] += o.c[k]; }); if (o.rg) for (const r in o.rg) hReagAdd(r, o.rg[r] * o.m);
  if (!quiet) { hSay('Stopped: ' + o.n.toLowerCase() + '. What it took is back in the store.', HUI.dim); sfx('ui', 0); } G.dirty = true;
}
// done: what it makes is yours (and the anvil throws its sparks)
function hOrderDone(o) {
  const S = HS, L = hOrders(), i = L.indexOf(o); if (i >= 0) L.splice(i, 1); let msg = null, col = '#ffd35a', ic = HUI_IC.hammer || null;
  if (o.k === 'gear') { const it = hArmsList().find(q => q.n === o.ref); if (!it) { hOrderBack(o, true); return; } it.go(); HWD.gkey = ''; ic = it.ic; msg = ['From the forge: ' + o.n.toLowerCase() + '.', 'from the forge']; }
  else if (o.k === 'army') { const T = (o.ref === 'w' ? HARMS_W : HARMS_A)[(S.arms[o.ref] | 0) + 1]; if (!T) { hOrderBack(o, true); return; } S.arms[o.ref]++; ic = o.ref === 'w' ? HUI_IC.sword : HUI_IC.shield || HUI_IC.sword;
    msg = ['The armoury gives out ' + T.n.toLowerCase() + '. ' + T.d[0].toUpperCase() + T.d.slice(1) + '.', 'every soldier: ' + T.d]; }
  else if (o.k === 'rune') { const W = S.witch, R = HRUNE[o.ref]; if (!R) { hOrderBack(o, true); return; } (o.army ? W.arun : W.rune)[R.on] = o.ref; col = R.col; ic = HWIC['r' + R.g];
    msg = ['The rune ' + R.n.toLowerCase() + ' is cut into ' + (o.army ? "every soldier's " : 'your ') + (R.on === 'w' ? 'blade' : 'coat') + ': ' + R.d + '.', (o.army ? "cut into every soldier's " : 'cut into your ') + (R.on === 'w' ? 'blade' : 'coat')]; sfx('chime', 0); }
  else if (o.k === 'brew') { const W = S.witch, B = HBREW[o.ref]; if (!B) { hOrderBack(o, true); return; } sfx('fire', 0);
    if (B.ink) hLearn(B.ink, 'the ink is written into the grimoire'); else { W.brews[o.ref] = min(HBREW_MAX, (W.brews[o.ref] | 0) + 1); col = B.col; ic = HWIC.brew; msg = ['Brewed: ' + B.n.toLowerCase() + '. Drink it from the grimoire.', 'brewed: drink it from the grimoire']; } }
  if (msg) { const u = HU.cmd, r = hOrderRect(o), far = u && hypot(u.x - r[0] - r[2] / 2, u.y - r[1] - r[3] / 2) > 320; hTold(msg[0] + (far && o.k === 'gear' ? ' It is in your hands already.' : ''), col, o.n, (far ? 'ready: ' : '') + msg[1], col, ic); }   // (2.12: done while you are away: the word reaches you)
  hOrderBurst(o); G.dirty = true;
}
// what is made comes off the anvil in a shower of sparks (or up out of the pot in a cloud)
function hOrderBurst(o) {
  const r = hOrderRect(o), x = r[0] + r[2] / 2, y = r[1] + r[3] - 8;
  if (hStation(o) === 'brew') { for (let i = 0; i < 10; i++) hFx('dust', x + frand(-10, 10), y - frand(0, 14), { life: 26 }); hFx('ring', x, y + 4, { life: 26, r: 26, col: '#c8f07c' }); sfx('stir', 0); return; }
  hFeelChips(x, y, '#ffd35a', 14, '#fff6d8'); for (let i = 0; i < 6; i++) hFx('spark', x + frand(-12, 12), y - frand(2, 16), { life: 8 + i }); hFx('burst', x, y - 4, { life: 22 }); hFx('ring', x, y + 2, { life: 26, r: 30, col: '#ffd35a' });
  sfx('anvil', 0); sfx('craft', 0); G.shake = max(G.shake, 1.5);
}
// ---------------- what gives them ----------------
// the forge's MAKE (8-panels.js hCardArms, 35-ledger.js hForgeRow): an item from hArmsList, by its name
function hOrderGear(o) {
  if (hOrderOf(o.n)) { hOrderBack(hOrderOf(o.n)); return false; }   // (a second press stops it)
  if (o.why) { sfx('deny'); return false; } hPay(o.c, 'making the ' + o.n.toLowerCase()); if (o.pay) o.pay();
  return hOrderGive({ k: 'gear', ref: o.n, n: o.n, secs: o.secs || 15, c: (o.c || []).slice(), rg: o.rg || null });
}
// the armoury's arms for every soldier (6-army.js hArmsUp)
function hOrderArmy(k) {
  const q = hOrderOf(k); if (q && q.k === 'army') { hOrderBack(q); return false; }
  if (hArmsWhy(k)) { sfx('deny'); return false; } const L = k === 'w' ? HARMS_W : HARMS_A, i = (HS.arms[k] | 0) + 1, T = L[i], S = BALANCE_CONFIG.work.secs;
  hPay(T.c, 'arming the soldiers with ' + T.n.toLowerCase()); return hOrderGive({ k: 'army', ref: k, n: T.n, secs: S.army[min(i - 1, S.army.length - 1)], c: T.c.slice() });
}
// the order's bar and what holds it up, for a row in a panel
function hOrderWords(o) {
  const L = hOrders(), first = L.find(p => hStation(p) === hStation(o)) === o; if (!first) return 'in line at ' + hOrderPlace(o);
  const left = hOrderLeft(o), sm = hOrderSmiths(o), wd = hOrderWarden(o);
  if (left > 0) return (sm ? sm + ' smith' + (sm > 1 ? 's' : '') + (wd ? ' and you' : '') : 'you') + ': about ' + hSecsWord(left);
  const W = BALANCE_CONFIG.work, you = hSecsWord((1 - o.b) * o.secs / (W.warden / W.crew.reduce((a, b) => a + b, 0)));   // (2.12: how long it takes if you work it yourself)
  if (hOrderCrew(o)) return (hRevolt() ? 'the town has risen' : 'nobody is at it') + ': stand at ' + hOrderPlace(o) + ' yourself (about ' + you + ')';   // (its smiths are there, and not at it: a rising, or raiders in the town. More hands would not be)
  return hStation(o) === 'forge' && hKindOn('forge') ? ('no smith: stand at ' + hOrderPlace(o) + ' yourself (about ' + you + '), or give it hands') : 'stand at ' + hOrderPlace(o) + ' to work it: about ' + you;
}
// over the place where the head of each line is worked: a bar, and whether anyone is at it
function hOrderBars(c, x0, x1, y0, y1) {
  const L = hOrders(); if (!L.length) return; const seen = {}, row = {};
  for (const o of L) {
    const st = hStation(o); if (seen[st]) continue; seen[st] = 1; const r = hOrderRect(o); if (r[0] > x1 || r[0] + r[2] < x0 || r[1] > y1 || r[1] + r[3] < y0) continue;
    const key = hOrderKey(o) || o.x + ',' + o.y, n = row[key] = (row[key] | 0) + 1, w = 26, x = round(r[0] + r[2] / 2 - w / 2), top = round(r[1] + r[3]) + 1 + (n - 1) * 7;   // (2.12: at the forge's foot, by the anvil, clear of the roof)
    c.fillStyle = '#120d1f'; c.fillRect(x - 1, top - 1, w + 2, 5); c.fillStyle = '#2b2236'; c.fillRect(x, top, w, 3);
    c.fillStyle = st === 'brew' ? '#c8f07c' : st === 'rune' ? '#9fd0ff' : '#ff9a3d'; if (!o.on && (TOWN.t >> 4) & 1) c.fillStyle = '#6a5a4a'; c.fillRect(x, top, max(1, round(w * clamp(o.b, 0, 1))), 3);
    c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x, top, max(1, round(w * clamp(o.b, 0, 1))), 1);
  }
}
// on the screen, where the boss bar and the siege plate go (8-panels.js): what is being made, and how far along
function hOrdersHud(c, y, x0, x1) {
  const L = hOrders(); if (!L.length || hRaidOn() || (typeof HWITCH !== 'undefined' && HWITCH.boss && hAlive(HWITCH.boss))) return 0;
  const uw = VS.uw; if (x1 - x0 < 150) { x0 = 10; x1 = uw - 10; } const Wd = min(220, x1 - x0), X = clamp(round((uw - Wd) / 2), x0, x1 - Wd);
  let n = min(3, L.length); while (n > 0 && !touchClear(X, y, Wd, 6 + n * 13)) n--; if (!n) return 0;   // (on a low phone: only as many of them as end over a thumb's button, the first first)
  const show = L.slice(0, n), H = 6 + show.length * 13;
  hPlate(c, X, y, Wd, H, 'glass');
  show.forEach((o, i) => {
    const ry = y + 4 + i * 13, st = hStation(o), col = st === 'brew' ? '#c8f07c' : st === 'rune' ? '#9fd0ff' : '#ff9a3d', bw = 46;
    drawText(c, fitText(o.n, Wd - bw - 18), X + 6, ry, o.on ? HUI.paper : HUI.dim); hBar(c, X + Wd - bw - 6, ry + 2, bw, 4, clamp(o.b, 0, 1), col, { shine: 1 });
    if (inR(X, ry - 1, Wd, 12)) TOWN.tip = [[o.n, col], [hOrderWords(o), HUI.paper], ['at ' + hOrderPlace(o) + '. press its button again to stop it: all it took comes back', HUI.dim]];
  });
  return H + 4;
}
