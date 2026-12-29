// =====================================================================
//  THE LONG GAME: blood moons, and rekindling the ember in a new realm
//
//  BLOOD MOON   every so many days (by how the hearth is played: BALANCE_CONFIG.modes, moon) a red moon rises at dusk.
//               The dark's own come down both roads in howls through the night, for the hearth, the houses and the store,
//               and a wraith for the fire itself (85-moon.js); a warden's raid comes with them, bigger than any other, if
//               a warden can ride. See it out with the fire still burning and the town has relics, ember and an
//               ember-heart crystal for it at dawn, and more for how well the night went
//  REKINDLE     at a high beacon's fire (V) that has burned three days, or once a second blood moon is weathered with the fire at IV,
//               or every warden's hall taken, or a Last Hearth gone cold (9.8: BALANCE_CONFIG.rekindle.fire
//               and .or, 89-peace.js hEmberRoad), the ember can be carried on: a new world, a New Realm+ where the dark is
//               10% stronger, with the embers this town earned banked (its level, its tier, the strongholds taken, the
//               blood moons, its days; more, rekindled at THE UNDYING FIRE, VI: rekindle.wait). Embers
//               buy HEIRLOOMS, which every realm after keeps. The old town stays in the list, its ember passed on
//
//  All of it from BALANCE_CONFIG.moon and .rekindle; kept in HS.endg (the moons) and HS.heir.
// =====================================================================
const HEND = { horde: [] };

// ---------------- the blood moon ----------------
const hMoonEvery = () => BALANCE_CONFIG.modes[hModeOf()].moon | 0;
function hMoonDue(d) { const M = BALANCE_CONFIG.moon, e = hMoonEvery(); return e > 0 && d >= M.first && (d - M.first) % e === 0; }
function hMoonNext() { const M = BALANCE_CONFIG.moon; if (!hMoonEvery()) return 0; let d = max(M.first, hTownDay()); while (!hMoonDue(d) || d === HS.endg.moonDay) d++; return d; }
function hMoonNight() { return HS && HS.endg && HS.endg.moon ? 1.15 : 1; }
// each tick of the town: the night itself is in 85-moon.js (its howls, the wraith at the fire, the warnings before it);
// what it does to the store is counted as the moon's own (8.9: 87-morning.js)
function hMoonTick(S) { hOvnRun('the blood moon', () => hMoonGo(S)); }
// (9.4) it rises with its first howl, and its warden's raid (or the one already on the field, which counts as its own);
// the banner is said from what has come, once it has: the warden who rides with them by name, or with every rival at
// peace, that none does; and it says until when, in the HUD's own words (85-moon.js hMoonEndWord)
function hMoonRise(S, d) {
  const E = S.endg, M = BALANCE_CONFIG.moon; E.moon = 1; E.moonDay = d; E.moonRaid = 0; HEND.horde.length = 0; hMoonBegin(S);
  const n = hMoonHowl(S); hMoonCalls(); const sub = () => n + ' of the dark come for the town' + hMoonWho(S) + '. ' + (M.waves > 1 ? 'more will follow: ' : '') + 'keep the fire burning ' + hMoonEndWord();
  G.banner = { keep: 1, text: 'A BLOOD MOON RISES', sub: sub(), t: 0, re: b => { if (!E.moon) return false; b.sub = sub(); } };   // (one that waits its turn says what is so when it is shown, or is let go once the moon has set)
  hNews('A blood moon rose over Hearthhold.', '#ff6b6b'); hLog('A blood moon rose. The dark came down both roads for the town.', '#ff6b6b'); sfx('drum', 0); G.shake = max(G.shake, 4); G.dirty = true;
}
// (9.5) it sets at moon.until: a town whose fire still burns has the moon's reward, and more for how well the night went
// (85-moon.js hMoonHow), each said on the card with what was lost
function hMoonSet(S) {
  const E = S.endg, M = BALANCE_CONFIG.moon, held = S.fire > 0 && !S.low, H = hMoonHow(); E.moon = 0; E.moonRaid = 0;
  for (const u of HEND.horde) if (hAlive(u)) { u.gone = true; hFx('puff', u.x, u.y - 8, { life: 18 }); } HEND.horde.length = 0;
  if (held) {
    E.moons++; const got = [], more = []; for (const r in M.reward) { const k = hAdd(r, M.reward[r]); if (k) got.push(hResN(k, r)); } if (M.heart && hMatAdd('emberheart', M.heart)) got.push(M.heart + ' ember-heart crystal');
    for (const [w, r, n] of H.good) { const k = r === 'emberheart' ? (hMatAdd(r, n) ? n : 0) : hAdd(r, n); if (k) more.push([w + ': +' + (r === 'emberheart' ? k + ' ember-heart crystal' + (k > 1 ? 's' : '') : hResN(k, r)), '#7ddc6f']); }
    G.banner = { keep: 1, text: 'THE BLOOD MOON SETS', sub: 'the hearth burned through it. ' + (got.length ? got.join(', ') : 'the store had no room for what was given') + (more.length ? ', and more for how it went' : ''), t: 0 }; sfx('quest', 0);
    hReport('THE BLOOD MOON SETS', '#ffd35a', [['Hearthhold saw out the blood moon with its fire burning.', '#e9dcc0'], got.length ? ['for it: ' + got.join(', '), '#ffb347'] : null, ...more, ...H.bad.map(b => [b, '#ff9a8a']), ['blood moons weathered: ' + E.moons, HUI.dim]]);
    hLog(['Hearthhold saw out the blood moon with its fire burning', got.length ? 'for it: ' + got.join(', ') : '', ...more.map(q => q[0]), ...H.bad].filter(Boolean).map(s => cap1(s) + '.').join(' '), '#ffd35a', 1);   // (the card's own words, kept: with no cards coming up, only the chronicle says what the night gave)
  } else { G.banner = { text: 'THE BLOOD MOON SETS', sub: 'on a cold hearth. nothing is given for that', t: 0 }; hChron('The blood moon set over a cold hearth.', '#ff9a8a'); }
  hNews(held ? 'Hearthhold saw out the blood moon.' : 'The blood moon set over a cold hearth.', held ? '#7ddc6f' : '#ff9a8a'); G.dirty = true;
}
// the dark's own under a blood moon (9.5): each goes for what it was sent for (the hearth, a house, the store; the wraith
// for the fire itself: 85-moon.js), fighting whatever of yours comes near on the way (and giving no ground, or a cultist
// backing off would lead the soldiers down the road after it all night), and a shut gate in its way is broken first, as a
// raider breaks one (16-squads.js). At the hearth they tear at its fire
function hMoonBrain(u) {
  if (u.st !== 'idle') return;
  if (u.blk && u.blk.hurt && u.team !== (u.blk.own | 0) && !u.blk.open) { u.hack = u.blk; u.hackT = HU.t + 50; } else { const gb = hGateBeside(u); if (gb) { u.hack = gb; u.hackT = HU.t + 50; } }   // (the wall beside a shut gate: the gate, 12-units.js)
  const hk = u.hackT > HU.t && u.hack && !u.hack.open ? u.hack : null;
  if (hk) { if (hBlockNear(u, hk, (HKIT[u.kit].reach || 10) + 2)) { if (u.cd <= 0) hAttack(u, atan2(clamp(u.y, hk.y0, hk.y1) - u.y, clamp(u.x, hk.x0, hk.x1) - u.x) || 0, null); } else hWalkTo(u, clamp(u.x, hk.x0, hk.x1), clamp(u.y, hk.y0, hk.y1), 1); return; }
  if (u.mrole === 'douser') { hMoonDouserGo(u); return; } if (u.mrole === 'champ' && hMoonChampGo(u)) return;
  const t = hFoeNear(u, u.mrole === 'champ' ? 160 : u.mrole === 'house' || u.mrole === 'store' ? 70 : 120), K = HKIT[u.kit]; if (t) { hFight(u, t, K.range && hDist(u, t) < K.min + 10); return; }   // (none of them gives ground: a cultist at bay casts where it stands)
  if (u.mrole === 'house' && hMoonHouse(u)) return; if (u.mrole === 'store' && hMoonStore(u)) return;
  const hx = hMid(), hy = HPLAN.fire + 12, d = hypot(u.x - hx, u.y - hy);
  if (d > 28) { hWalkTo(u, hx + ((u.id % 5) - 2) * 7, hy, 1.1); return; }
  hMoonDouse(u);
}
// (63-director.js hDirectorTick asks, while no raid is on; and the moon as it rises): a blood moon brings a warden's raid
// with it, once. 9.9: a raid already on the field when it rises is its raid (no second comes after it), and none rides
// while the winners of a sack are home with your stores
function hMoonCalls() {
  const S = HS, E = S && S.endg; if (!E || !E.moon || E.moonRaid) return false;
  E.moonRaid = 1; if (S.raid || S.fire < 2 || !hModeK('raids') || S.rest > 0) return false;
  return !!hRaidStart();
}
function hRaidSizeK() { return hModeK('size') * (HS && HS.endg && HS.endg.moon ? BALANCE_CONFIG.moon.size : 1) * hNrK() * hDiffK('raid'); }   // (and how hard the country is: 73-difficulty.js)

// ---------------- the frame, each tick ----------------
// red under a blood moon (14-view.js asks, over the night); and in a land of EMBER SKIES a red
// light over everything as the day comes and goes, deepest with the sun low, none by noon or in the dead of night (90-flow.js)
const hDuskRed = () => wt('embersky') ? BALANCE_CONFIG.flow.trait.embersky.red * clamp(1 - abs(G.dn - .6) / .4, 0, 1) : 0;
function hEndTint(left, top, vw, vh) {
  const S = HS; if (!S || !S.endg) return; const red = hDuskRed();
  if (red > .004) { ctx.fillStyle = 'rgba(255,84,38,' + red.toFixed(3) + ')'; ctx.fillRect(left, top, vw, vh); }
  if (S.endg.moon) { ctx.fillStyle = 'rgba(150,16,28,' + (G.dn <= .3 ? .2 : .1) + ')'; ctx.fillRect(left, top, vw, vh); hMoonMark(); }   // (9.5: and a mark over the wraith that makes for the fire: 85-moon.js)
}
function hEndTick() { const S = HS; if (!S || !S.endg || S.ended) return; hMoonTick(S); }

// ---------------- rekindling the ember ----------------
function hNrK() { return 1 + ((HS && HS.heir && HS.heir.nr) | 0) * BALANCE_CONFIG.rekindle.nr; }
function hNrScale(u) { const k = hNrK(); if (k !== 1 && u && u.team !== 0) { u.maxhp = round(u.maxhp * k); u.hp = u.maxhp; u.dm *= k; } return u; }
function hHeirLv(k) { return HS && HS.heir && HS.heir.lv ? HS.heir.lv[k] | 0 : 0; }
function hHeirAdd(f) { let n = 0; const H = BALANCE_CONFIG.rekindle.heir; for (const k in H) if (typeof H[k][f] === 'number') n += H[k][f] * hHeirLv(k); return n; }
function hHeirK(f) { let m = 1; const H = BALANCE_CONFIG.rekindle.heir; for (const k in H) if (typeof H[k][f] === 'number') m *= Math.pow(H[k][f], hHeirLv(k)); return m; }
function hHeirKey() { const H = BALANCE_CONFIG.rekindle.heir; return Object.keys(H).map(k => hHeirLv(k)).join(''); }
const HHEIR_N = { stores: ["THE FOUNDERS' STORES", D => D.stock + ' wood, stone and food for every new town'], pack: ["A WAYFARER'S PACK", D => D.carry + ' more in your pack'], blade: ['THE OLD BLADE', D => round(D.dm * 100) + '% harder blows'], hearth: ['THE FIRST HEARTHSTONE', D => 'the fire eats ' + round((1 - D.fuel) * 100) + '% less wood'] };
// (9.8: f, the fire to count it at: LEGACY says what it would be at VI, where the ember is worth the more: rekindle.wait)
function hLegacyNow(f) {
  const S = HS, K = BALANCE_CONFIG.rekindle, L = K.legacy, E = S.endg, taken = S.conq && S.conq.sites ? Object.keys(S.conq.sites).length : 0, fire = f === undefined ? S.fire : f;
  return round((L.fire * fire + L.tier * hTierLv() + L.taken * taken + L.moon * (E.moons | 0) + L.days * hTownDay()) * (fire >= K.wait.fire ? K.wait.k : 1) * (1 + ((S.heir.nr | 0) * K.nrLegacy)));
}
function hRekindleWhy() {
  const S = HS; if (S.heir.done) return 'this town has passed its ember on'; if (WORLD.guest || !onlineCanBuild() || hCoOn()) return 'not while others are in the town with you';   // (one rule for every member: the ember is carried on from a town played alone)
  return hEmberRoad() ? '' : hEmberNeed();   // (9.8: the fire at V, a second blood moon at IV, every hall taken, or the Last Hearth cold: 89-peace.js)
}
function hRekindleAsk() {
  const why = hRekindleWhy(); if (why) { sfx('deny'); hSay('The ember cannot be rekindled yet: ' + why + '.', '#ff9a8a'); return; } const S = HS, e = hLegacyNow(), W = BALANCE_CONFIG.rekindle.wait;
  hAsk('REKINDLE THE EMBER?', '#ffb347', ['Hearthhold passes into legend, and its ember is carried into a new realm: a new world. ' + hNrWord() + '.', 'This town is worth ' + e + ' embers, banked with the ' + (S.heir.embers | 0) + ' you have, to buy heirlooms that every realm after keeps.' + (S.fire < W.fire ? ' At ' + HROMAN[W.fire] + ' it would be worth ' + hLegacyNow(W.fire) + '.' : ''), 'This world stays in your list as it is.'],
    [['REKINDLE', () => hRekindleGo()], ['NOT YET', () => { }]]);
}
function hRekindleGo() {
  const S = HS; if (!S || hRekindleWhy()) { sfx('deny'); return false; }
  const H = S.heir, carry = { embers: (H.embers | 0) + hLegacyNow(), nr: (H.nr | 0) + 1, gen: (H.gen | 0) + 1, lv: Object.assign({}, H.lv), mode: S.mode, plans: Object.keys(S.craft.known) };   /* (U: the plans the line has learned go with the heir: 98-craft.js) */
  H.done = 1; G.dirty = true; hLog('The ember of Hearthhold was carried on, into a new realm.', '#ffb347'); saveWorld(true);
  HPEND.mode = carry.mode; HPEND.carry = carry; HPEND.hard = hHardOn() ? 1 : 0; sfx('quest', 0);   // (the heir's world has as many lives as this one: 63-calm.js)
  createWorld({ name: hRekindleName(carry.gen), seed: '', size: WORLD.size, shape: WORLD.shape, mode: WORLD.mode, skin: G.skin, hearth: 1 });
  return true;
}
function hRekindleName(gen) { const R = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]; let n = gen + 1, s = ''; for (const [v, l] of R) while (n >= v) { s += l; n -= v; } return (WORLD.name || 'World').replace(/ [IVXL]+$/, '').slice(0, 20) + ' ' + s; }
// a new town with an ember carried into it (61-modes.js hModeFresh asks)
function hEndFresh(S, carry) {
  if (!carry) return; const H = S.heir; H.embers = max(0, carry.embers | 0); H.nr = max(0, carry.nr | 0); H.gen = max(0, carry.gen | 0); H.done = 0;
  for (const k in BALANCE_CONFIG.rekindle.heir) H.lv[k] = clamp((carry.lv && carry.lv[k]) | 0, 0, BALANCE_CONFIG.rekindle.heir[k].cost.length);
  const st = hHeirAdd('stock'); if (st) for (const r of ['wood', 'stone', 'food']) S.stock[r] += st;
  if (Array.isArray(carry.plans)) for (const k of carry.plans) if (HCRAFT[k]) S.craft.known[k] = 1;   // (what the line knew how to build, the heir knows)
}
function hHeirBuy(k) {
  const S = HS, D = BALANCE_CONFIG.rekindle.heir[k], lv = hHeirLv(k), cost = D && D.cost[lv]; if (!D || cost === undefined) { sfx('deny'); return; }
  if ((S.heir.embers | 0) < cost) { sfx('deny'); hSay('That wants ' + cost + ' embers of legacy, and ' + (S.heir.embers | 0) + ' are banked.', '#ff9a8a'); return; }
  S.heir.embers -= cost; S.heir.lv[k] = lv + 1; if (D.stock) for (const r of ['wood', 'stone', 'food']) hAdd(r, D.stock); HWD.gkey = ''; G.dirty = true; sfx('quest', 0);
  hToast(HHEIR_N[k][0] + ' ' + HROMAN[lv + 1], HHEIR_N[k][1](D), '#ffb347', HICON.ember);
}

// ---------------- THE TOWN, LEGACY ----------------
function hLedLegacy(c, x, y, w, h) {
  const S = HS, E = S.endg, two = w >= 380, lw = two ? floor(w * .5) : w, rx = two ? x + lw + 8 : x, rw = two ? w - lw - 8 : w, mk = hModeOf(); let ly = y;
  const para = (s, col, ww, xx, yy) => hQuiet(c, hStop(hSentence(s)), xx + 3, yy, ww - 6, col);   // (6.3: whole, never cut; and no room kept for what goes unsaid)
  hHead(c, x, ly, lw, 'HOW IT IS PLAYED', HUI.gold, HMODE_N[HMODE_K.indexOf(mk)].toLowerCase()); ly += 12; ly += para(HMODE_D[mk], HUI.paper, lw, x, ly) + 4;
  hHead(c, x, ly, lw, 'TRIALS', '#ff9a8a'); ly += 12;
  const nx = hMoonNext(); ly += para('blood moons weathered: ' + (E.moons | 0) + (E.moon ? ' (one is up now)' : nx ? ', the next on day ' + nx : ', none in this way of play'), E.moon ? HUI.bad : HUI.text, lw, x, ly) + 3;
  // the ember, and what it buys
  let ry = two ? y : ly + 2; const H = S.heir, why = hRekindleWhy(), step = hEmberStep();
  hHead(c, rx, ry, rw, 'THE EMBER', HUI.ember, (H.gen | 0) ? 'realm ' + ((H.gen | 0) + 1) : 'the first realm'); ry += 12;
  if (H.nr) ry += para('New Realm+' + H.nr + ': the dark is ' + round((hNrK() - 1) * 100) + '% stronger', '#ff9a8a', rw, rx, ry) + 1;
  ry += para('embers banked: ' + (H.embers | 0) + '.  ' + hEmberWorth(), HUI.gold, rw, rx, ry) + 2;   // (9.8: once it can be done, what it is worth now, and at VI: 89-peace.js)
  if (step) ry += para(step, '#ff9a8a', rw, rx, ry) + 2;   // (9.8: the next step, only while no road to it is open)
  hBtn(c, rx + 2, ry, min(rw - 4, 140), 15, H.done ? 'PASSED ON' : 'REKINDLE THE EMBER', hRekindleAsk, { off: !!why, danger: !why, why, tag: 'btn:rekindle', tip: [['REKINDLE THE EMBER', HUI.ember, HICON.ember], ['carry this town\'s ember into a new realm, its embers banked to buy heirlooms', HUI.paper], ...(H.done ? [] : [[hNrWord(), '#ff9a8a']]), [why || 'this world stays in your list', why ? HUI.bad : HUI.dim]] }); ry += 20;   // (9.8: the requirement once: 20-ui.js hBtn adds a why only where the tip has none)
  hHead(c, rx, ry, rw, 'HEIRLOOMS', HUI.gold, 'kept in every realm'); ry += 12;
  for (const k in BALANCE_CONFIG.rekindle.heir) {
    // (6.3: what an heirloom does, whole: the row as tall as its lines. 9.8: its name wraps too, never cut; its price in embers, spelled out on its tip)
    const D = BALANCE_CONFIG.rekindle.heir[k], lv = hHeirLv(k), cost = D.cost[lv], N = HHEIR_N[k], bw = 46, tw = rw - bw - 10, nl = wrapText(N[0] + (lv ? ' ' + HROMAN[lv] : ''), tw), said = N[1](D) + (lv ? ' (x' + lv + ')' : ''), dl = textHushed(said, HUI.mute) ? [] : wrapText(said, tw), rh = max(17, 8 + (nl.length - 1 + dl.length) * 9); if (ry + rh > y + h) break;
    hPlate(c, rx, ry, rw, rh, 'row'); nl.forEach((l, j) => textS(c, l, rx + 4, ry + 1 + j * 9, lv ? HUI.gold : HUI.dim)); dl.forEach((l, j) => drawText(c, l, rx + 4, ry + 9 + (nl.length - 1 + j) * 9, HUI.mute));
    if (!dl.length && inR(rx, ry, tw + 4, rh)) TOWN.tip = [[N[0], HUI.gold], [said, HUI.paper, null, 1]];   // (kept plain, what it does is under the pointer)
    if (cost === undefined) drawText(c, 'ALL', rx + rw - 22, ry + 5, HUI.good); else { const lack = (H.embers | 0) < cost, say = cost + ' embers, of the ' + (H.embers | 0) + ' banked' + (lack ? ': not enough' : ''); hBtn(c, rx + rw - bw - 2, ry + 2, bw, 13, String(cost), () => hHeirBuy(k), { icon: HICON.ember, off: lack, main: !lack, why: lack ? say : '', tag: 'btn:heir ' + k, say: N[0].toUpperCase(), tip: [[N[0], HUI.gold], ...(dl.length || lack ? [] : [[said, HUI.paper, null, 1]]), [say, lack ? HUI.bad : HUI.paper]] }); }
    ry += rh + 2;
  }
}

// ---------------- kept with the town ----------------
function hEndBlank() { return { endg: { moon: 0, moonDay: 0, moonRaid: 0, moons: 0 }, heir: { embers: 0, nr: 0, gen: 0, done: 0, lv: {} } }; }
function hEndLoad(S, d) {
  HEND.horde.length = 0;
  const e = d.endg; if (e && typeof e === 'object') {
    const E = S.endg; E.moon = e.moon ? 1 : 0; E.moonDay = e.moonDay | 0; E.moons = max(0, e.moons | 0);
  }
  const h = d.heir; if (h && typeof h === 'object') { const H = S.heir; H.embers = max(0, h.embers | 0); H.nr = max(0, h.nr | 0); H.gen = max(0, h.gen | 0); H.done = h.done ? 1 : 0; if (h.lv && typeof h.lv === 'object') for (const k in BALANCE_CONFIG.rekindle.heir) H.lv[k] = clamp(h.lv[k] | 0, 0, BALANCE_CONFIG.rekindle.heir[k].cost.length); if (isFinite(h.m4) && h.m4 !== null) H.m4 = max(0, h.m4 | 0); if (isFinite(h.v5) && h.v5 !== null) H.v5 = max(0, h.v5 | 0); }   // (9.8: m4, the moons weathered before the fire stood at IV; v5, the day it first stood at V; an older save counts each from its first tick there: 89-peace.js hEmberMoons)
  // (a town from before the shadow rifts were taken out: what its deepest was worth to the ember is banked, this once, for
  // hEndSave keeps none of it; one that has passed its ember on had it counted then. Whatever else the town still kept of a
  // rift or of a young one that waited is let go)
  if (e && e.best > 0 && !S.heir.done) S.heir.embers += min(99, e.best | 0); if (S.told) for (const k of ['riftQK', 'riftQAt', 'cubWait']) delete S.told[k];
}
function hEndSave() { const S = HS, E = S.endg; return { endg: { moon: E.moon, moonDay: E.moonDay, moons: E.moons }, heir: S.heir }; }
const hSaysRift = s => /\brift\b|Clear its waves, then seal its heart|; then come back for a |can come home now \(|bring a young one home|^A (wolf cub|piglet|bear cub): /i.test(s);   // (a line about a shadow rift, or a young one that waited in a den, in an old town's news or chronicle: it is not read in any more. 18-wartable.js, 35-ledger.js)
