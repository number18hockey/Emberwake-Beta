// ============================================================
//  THE HEARTH: who comes up the road. Once the hearth is a campfire, every two or three days someone comes
//  (BALANCE_CONFIG.village.events), one at a time, and waits in the street for the warden to speak with them until the
//  day is out (the stranger until dawn):
//    peddler   a peddler with a handcart: three bargains from what they carry, each once
//    refugees  a family off the burned farms: take them in (as many as there are beds for), give them bread for the road,
//              or send them on
//    festival  the town crier asks for a Hearth Festival: food and wood for a day of bunting, dancing and sparks off the
//              fire (25-village.js), renown, and every home the more content for days after (55-homes.js)
//    stranger  at dusk, by the well, a hooded stranger for those with the craft: a spell not yet known, a deeper well of
//              essence, two reagents, each at its price
//  Nobody comes while the town is fighting, and whoever is here goes when it starts. Kept with the town (HS.life): who is
//  here and what is left of their dealing, when the next is due and who, the day of the last festival, and the paving
//  (58-decor.js).
// ============================================================
const HEV_K = ['peddler', 'refugees', 'festival', 'stranger'];
const HEV_WHO = { peddler: 'the peddler', refugees: 'the refugees', festival: 'the crier', stranger: 'the hooded stranger' };
const HEV_COL = { peddler: '#ffd35a', refugees: '#d8c8a0', festival: '#ff9a3d', stranger: '#c58cf2' };
const HEV_GONE = { peddler: 'The peddler has packed the cart and gone on down the road.', refugees: 'The refugees have gone on down the road.', festival: 'The crier has given up waiting and gone home.', stranger: 'The hooded stranger is gone with the dark. Nobody saw them go.' };
const HEV_NEWS = { peddler: 'A peddler came up the road.', refugees: 'Refugees came in off the road.', festival: 'The town asked for a festival.', stranger: 'A hooded stranger came at dusk.' };
const HEV_FLEE = { peddler: 'The peddler heard the horns and is gone, cart and all.', refugees: 'The refugees have fled from the fighting.', festival: 'The crier has run indoors.', stranger: 'The hooded stranger is gone. The fighting did not seem to frighten them.' };
// how each looks: the coat of their calling (54-trades.js), and a hat or a hood
Object.assign(HLOOK, {
  peddler: { cut: 'plain', C: '#2e6a6a', c: '#3f8585', d: '#1f4a4a', e: '#ffd35a', b: '#6e4d33' },
  refugee: { cut: 'mantle', C: '#6e604b', c: '#86765e', d: '#544836', e: '#6e604b', b: '#4a3220', F: '#8a7f6a', f: '#6e6452' },
  crier: { cut: 'tabard', C: '#c9a44a', c: '#e0c070', d: '#8f7432', e: '#8c2c24', b: '#2a1e18', M: '#8c2c24', m: '#6b2018' },
  stranger: { cut: 'robe', C: '#2a2238', c: '#3a3050', d: '#1a1424', e: '#8ff5e6', b: '#1a1424', leg: ['#2a2238', '#1a1424'], arm: ['#2a2238', '#1a1424'] }
});
Object.assign(HHAT, {
  // a broad soft hat with a feather in it
  peddler(c) { c.fillStyle = '#4a3a5a'; c.fillRect(-6, -6, 12, 1); c.fillRect(-3, -9, 6, 3); c.fillStyle = '#5e4a72'; c.fillRect(-2, -9, 4, 1); c.fillStyle = '#e8d08a'; c.fillRect(-3, -7, 6, 1); c.fillStyle = '#d9532f'; c.fillRect(-5, -11, 1, 3); c.fillRect(-6, -12, 1, 2); },
  // a shawl over the head and down the back
  refugee(c) { c.fillStyle = '#7a6e5a'; c.fillRect(-3, -8, 6, 2); c.fillRect(-4, -7, 2, 7); c.fillStyle = '#8f846e'; c.fillRect(-2, -8, 4, 1); c.fillStyle = '#5e5444'; c.fillRect(-4, -1, 2, 1); },
  // a feathered cap
  crier(c) { c.fillStyle = '#8c2c24'; c.fillRect(-3, -8, 7, 2); c.fillStyle = '#a93a2a'; c.fillRect(-2, -9, 5, 1); c.fillStyle = '#f4efe6'; c.fillRect(-4, -12, 1, 4); c.fillRect(-5, -13, 1, 2); },
  // a deep hood, and nothing of the face in it but the dark
  stranger(c) { c.fillStyle = '#1a1424'; c.fillRect(-4, -9, 8, 3); c.fillRect(-5, -7, 3, 8); c.fillRect(2, -7, 2, 3); c.fillStyle = '#2a2238'; c.fillRect(-3, -10, 6, 1); c.fillRect(-4, -9, 7, 1); c.fillStyle = '#0d0a14'; c.fillRect(-1, -6, 4, 3); }
});

// ---------------- kept with the town ----------------
function hLifeBlank() { return { pave: [], fest: 0, next: 0, nk: '', ev: null }; }
function hLifeLoad(S, d) {
  const L = S.life = hLifeBlank(); if (!d || typeof d !== 'object') return;
  if (Array.isArray(d.pave)) L.pave = [...new Set(d.pave.filter(r => Number.isInteger(r) && r > 0))].slice(0, BALANCE_CONFIG.village.pave.most);
  L.fest = max(0, d.fest | 0); L.next = max(0, d.next | 0); L.nk = HEV_K.includes(d.nk) ? d.nk : '';
  if (d.ev && typeof d.ev === 'object' && HEV_K.includes(d.ev.k)) L.ev = hEvRead(d.ev);
}
function hEvRead(e) {
  const E = BALANCE_CONFIG.village.events, ev = { k: e.k, end: num(e.end, 0), seed: e.seed | 0 };
  if (e.k === 'peddler') { ev.deals = (Array.isArray(e.deals) ? e.deals : []).map(i => i | 0).filter(i => i >= 0 && i < E.peddler.length).slice(0, 3); ev.done = ev.deals.map((_, j) => Array.isArray(e.done) && e.done[j] ? 1 : 0); if (!ev.deals.length) return null; }
  if (e.k === 'refugees') { ev.n = clamp(e.n | 0, 1, 6); ev.side = e.side < 0 ? -1 : 1; }
  if (e.k === 'stranger') { ev.used = {}; if (e.used && typeof e.used === 'object') for (const q of ['spell', 'well', 'reag']) if (e.used[q]) ev.used[q] = 1; }
  ev.told = e.told === undefined || e.told ? 1 : 0;   // (8.9: told on arriving where they wait. A save from before was told as they set out)
  return ev;
}
function hLifeSave() { const L = HS.life || hLifeBlank(); return { pave: L.pave, fest: L.fest, next: L.next, nk: L.nk, ev: L.ev }; }
// a town opened: the beasts are worked out again, whoever was in the street comes back into it (hEvTick)
function hLifeBegin() { if (!HS.life) HS.life = hLifeBlank(); Object.assign(HANIM, { key: '', list: [], barkT: 0 }); HLIFE.supT = -1; hSideBegin(); }

// ---------------- when someone comes, and who ----------------
// who could come now: the stranger once a spell is known; a festival once the store can pay for it and there are three to
// dance
function hEvCan(k) {
  const S = HS, E = BALANCE_CONFIG.village.events;
  if (k === 'stranger') return hWitchOn();
  if (k === 'festival') return S.fire >= 2 && S.folk.length >= 3 && HVIL.fest <= 0 && !hLack(hC(E.festival.cost));
  return true;
}
// when in the day they come: in the morning, the stranger at dusk
const hEvWin = k => G.dn > .3 && (k === 'stranger' ? G.clock >= .52 && G.clock < .6 : G.clock >= .08 && G.clock < .4);
function hEvRoll() { const W = BALANCE_CONFIG.village.events.weight, ok = HEV_K.filter(k => W[k] > 0 && hEvCan(k)); let r = Math.random() * ok.reduce((a, k) => a + W[k], 0); for (const k of ok) if ((r -= W[k]) < 0) return k; return ok[0] || ''; }
// each tick: whoever is here goes at the day's end, or when the fighting starts; else, once it is time, the next comes
function hEvTick() {
  const S = HS, L = S.life, E = BALANCE_CONFIG.village.events, ev = L.ev, raid = hVilAlarm();
  if (netGuest()) { if (ev && !raid && !HVIL.ppl.some(e => e.k === 'visit' && !e.gone && e.ev === ev.k && e.st !== 'home')) hEvSpawn(); return; }   // (in a friend's town they come and go as the host says, and what is said of them is said there)
  if (ev) {
    if (!S.fire || raid || worldDays() >= ev.end) { hEvEnd(!S.fire ? '' : raid ? HEV_FLEE[ev.k] : HEV_GONE[ev.k]); return; }
    if (!HVIL.ppl.some(e => e.k === 'visit' && !e.gone && e.ev === ev.k && e.st !== 'home')) hEvSpawn();   // (a town opened with someone in the street)
    return;
  }
  if (TOWN.t % 30 !== 11 || S.fire < 2 || S.low || raid || hTownDay() < max(E.first, L.next)) return;
  if (!L.nk || !hEvCan(L.nk)) L.nk = hEvRoll(); if (L.nk && hEvWin(L.nk)) hEvStart(L.nk);
}
// someone comes now (and the next is set for so many days on). Gives who it is
function hEvStart(k) {
  const S = HS, L = S.life || (S.life = hLifeBlank()), E = BALANCE_CONFIG.village.events; if (!HEV_K.includes(k)) return null; hEvClear();
  const ev = L.ev = { k, end: r2(worldDays() + (k === 'stranger' ? .42 : .6)), seed: (Math.random() * 9999) | 0, told: 0 };
  if (k === 'peddler') { const ok = E.peddler.map((_, i) => i).filter(i => !E.peddler[i].reag || hWitchOn()); for (let j = ok.length - 1; j > 0; j--) { const q = (Math.random() * (j + 1)) | 0; [ok[j], ok[q]] = [ok[q], ok[j]]; } ev.deals = ok.slice(0, 3).sort((a, b) => a - b); ev.done = ev.deals.map(() => 0); }
  if (k === 'refugees') { const n = E.refugees.n; ev.n = n[0] + ((Math.random() * (n[1] - n[0] + 1)) | 0); ev.side = Math.random() < .5 ? -1 : 1; }
  if (k === 'stranger') ev.used = {};
  L.nk = ''; L.next = hTownDay() + E.gap[0] + ((Math.random() * (E.gap[1] - E.gap[0] + 1)) | 0);
  hEvSpawn(); G.dirty = true;
  return ev;   // (8.9: they are told of, and the chime rings, once they stand where they wait: hEvArrive)
}
// (8.9) the first of them stands where they wait: where that is, and what they bring, said once (ev.told). The mark over
// them, on the land and the corner map, from now until they go (hEvMark, hEvMini)
function hEvArrive(ev) {
  const k = ev.k, col = HEV_COL[k], at = hEvWhere(ev), w = hEvBrings(ev); ev.told = 1; sfx('chime', 0); G.dirty = true;
  if (k === 'peddler') hTold('A peddler stands ' + at + ', with ' + w + '.', col, 'A PEDDLER', at.replace('in the street ', '') + ', with ' + w, col);
  if (k === 'refugees') hTold(ev.n + ' refugees wait ' + at + ', off the burned farms with what they could carry.', col, 'REFUGEES ON THE ROAD', ev.n + ' of them, ' + at.replace('in the street ', '') + ': go and speak with them', col);
  if (k === 'festival') hTold('The crier stands ' + at + ', ringing a hand-bell: the town wants a festival.', col, 'THE TOWN WANTS A FESTIVAL', 'the crier, ' + at + ': go and speak with them', col);
  if (k === 'stranger') hTold('As the light goes, a hooded stranger waits ' + at + ', with ' + w + '. They are asking for the witch.', col, 'A HOODED STRANGER', at + ', with ' + w + ', and asking for you', col);
  hNews(k === 'peddler' ? 'A peddler came up the road with ' + w + '.' : HEV_NEWS[k], col);
}
// (where they wait, as hEvSpot puts them; and what they bring: the peddler's wares, the stranger's craft)
const hEvWhere = ev => ev.k === 'stranger' ? (hKindOn('well') ? 'by the well' : 'at the edge of the light') : ev.k === 'festival' ? 'by the hearth' : 'in the street ' + (ev.k === 'refugees' && ev.side < 0 ? 'west' : 'east') + ' of the hearth';
function hEvBrings(ev) {
  if (ev.k === 'stranger') return 'spells and reagents to trade'; if (ev.k !== 'peddler') return '';
  const E = BALANCE_CONFIG.village.events, w = []; for (const i of ev.deals || []) { const D = E.peddler[i]; if (!D) continue; if (D.reag) w.push('a ' + HREAG[D.reag].n.toLowerCase()); else for (const r in D.get) if (!w.includes(r)) w.push(r); }
  return w.length ? hNameList(w) : 'a handcart of wares';
}
// whoever is here goes (what is said of it, if anything)
function hEvEnd(said) { const L = HS.life; if (said) hSay(said, '#b9bdd0'); if (L) L.ev = null; hEvClear(); G.dirty = true; }
function hEvClear() { for (const e of HVIL.ppl) if (e.k === 'visit') e.st = 'home'; }

// ---------------- in the street ----------------
// where each waits [x, y, the way they face]: the peddler's cart east of the square, the refugees on the side they came
// in by, the crier by the hearth, the stranger by the well (or at the edge of the lamplight)
function hEvSpot(k, i, ev) {
  const mid = hMid(), y = HPLAN.walk + 3;
  if (k === 'peddler') return [mid + 104, y, -1];
  if (k === 'refugees') { const sd = ev && ev.side < 0 ? -1 : 1; return [mid + sd * (96 + i * 10), y + (i & 1) * 4, -sd]; }
  if (k === 'festival') return [mid + 30, HPLAN.walk - 2, -1];
  const w = hKindOn('well'); if (w) { const d = hHomeDoor(w); return [d[0] + 14, d[1] + 4, -1]; }
  return [mid - hTownHalf() + 46, y, 1];
}
// (whoever was told of already had come: when the town is opened again they stand where they stood, and do not walk in anew)
function hEvSpawn() {
  const ev = HS.life.ev; if (!ev) return; const here = !!ev.told, k = ev.k, mid = hMid(), n = k === 'refugees' ? ev.n : 1, look = k === 'refugees' ? 'refugee' : k === 'festival' ? 'crier' : k;
  for (const e of HVIL.ppl) if (e.k === 'visit' && e.ev === k && !e.gone) e.gone = 1;   // (any left from before go at once)
  for (let i = 0; i < n; i++) {
    const p = hEvSpot(k, i, ev), sd = p[0] < mid ? -1 : 1, d = k === 'festival' ? hVilDoor(p[0], true) : [mid + sd * (hTownHalf() + 110 + i * 12), HPLAN.walk + 2];
    const sk = k === 'stranger' ? 27 : 20 + ((hh(i, ev.seed, 5) * 8) | 0);
    const e = hVilNew('visit', here ? p[0] : d[0], here ? p[1] : d[1], { ev: k, i, hx: d[0], hy: d[1], sx: p[0], sy: p[1], sf: p[2], st: here ? 'wait' : 'go', sk, skin: hTradeSk(sk, look), hat: HHAT[look], lane: HPLAN.walk + 2 + (i % 3) * 2 });
    if (k === 'peddler') Object.assign(e, { cart: 1, load: 1, gd: 2 });
    e.face = here ? p[2] : d[0] < p[0] ? 1 : -1;
  }
}
// a tick of one of them: up the street to their place, and there till they are spoken with, or the day is out
function hEvOne(e, raid, home) {
  const ev = HS.life && HS.life.ev;
  if (e.st === 'home' || !ev || ev.k !== e.ev || raid) { e.st = 'home'; if (e.cart) e.act = 'push'; home(); return; }
  if (e.st === 'go') { e.tx = e.sx; e.ty = e.sy; if (e.cart) e.act = 'push'; if (hVilStep(e, .5)) { e.st = 'wait'; e.t = 0; if (!e.i && !ev.told && !netGuest()) hEvArrive(ev); } return; }
  e.face = e.sf; const t = e.t + e.seed;
  if (e.ev === 'peddler') e.act = t % 600 < 80 ? 'call' : 'sell';
  else if (e.ev === 'festival') e.act = t % 300 < 120 ? 'call' : '';
  else if (e.ev === 'refugees') e.act = e.i ? '' : t % 500 < 60 ? 'look' : '';
}
// (the stranger's eyes, in the dark of the hood)
function hEvOver(c) {
  hEvMark(c);   // (8.9: and the mark over whoever has come, by day or night)
  if (G.dn > .75) return; const al = TOWN.al || 1;
  for (const e of HVIL.ppl) {
    if (e.k !== 'visit' || e.ev !== 'stranger' || e.gone || e.mv) continue; const x = lerp(e.px, e.x, al), y = lerp(e.py, e.y, al);
    c.globalAlpha = clamp(1.1 - G.dn, .3, 1); c.fillStyle = (TOWN.t + e.seed) % 300 < 8 ? '#1a1424' : '#9ff8e8'; c.fillRect(round(x + e.face * 2), round(y) - 18, 1, 1); c.globalAlpha = 1;
  }
}
// (8.9) a small mark of their colour over the one who speaks for them, while they wait: bobbing (told.visit), and gone
// while the warden stands by them (the prompt says who they are then). The one sign over their head: the town's sign
// of work gives way to it (44-marks.js hMarkVil)
const hEvMarked = e => { const ev = HS && HS.life && HS.life.ev; return !!ev && e.k === 'visit' && !e.gone && e.ev === ev.k && e.st === 'wait' && !e.i; };
function hEvMark(c) {
  const ev = HS.life && HS.life.ev; if (!ev) return; const V = BALANCE_CONFIG.told.visit, al = TOWN.al || 1, N = HWD.near;
  for (const e of HVIL.ppl) {
    if (!hEvMarked(e) || (N && N.ref === 'ev' + e.id)) continue;
    const x = round(lerp(e.px, e.x, al)), y = round(lerp(e.py, e.y, al)) - 34 - ((TOWN.t + (e.seed | 0)) % V.period < V.period / 2 ? 0 : V.bob);
    c.fillStyle = INK; c.fillRect(x - 3, y - 1, 7, 3); c.fillRect(x - 2, y + 2, 5, 1); c.fillRect(x - 1, y + 3, 3, 1);
    c.fillStyle = HEV_COL[ev.k]; c.fillRect(x - 2, y, 5, 1); c.fillRect(x - 1, y + 1, 3, 1); c.fillRect(x, y + 2, 1, 1);
  }
}
// (and on the corner map: 8-panels.js hMiniDraw)
function hEvMini(dot, P) { const ev = HS.life && HS.life.ev, e = ev && HVIL.ppl.find(hEvMarked); if (e) dot(P(e.x, e.y), HEV_COL[ev.k], 3); }
// what the warden can do: speak with them (the first of the refugees speaks for them all)
function hEvNear(put) {
  const ev = HS.life && HS.life.ev; if (!ev) return;
  for (const e of HVIL.ppl) if (e.k === 'visit' && !e.gone && e.ev === ev.k && e.st === 'wait' && !e.i) put(e.x, e.y, 16, { label: 'speak with ' + HEV_WHO[ev.k], ref: 'ev' + e.id, h: 26, act: () => hEvAsk() }, 7);
}
const hEvWho = () => HVIL.ppl.find(e => e.k === 'visit' && !e.gone && e.st !== 'home' && !e.i) || null;

// ---------------- what they ask, and what they give ----------------
// (again: the same talk, opened afresh after a bargain, without the chime)
function hEvDialog(title, col, lines, opts, again) { if (again) TOWN.ask = { title, col, lines, opts, t: 12, hold: 1 }; else hAsk(title, col, lines, opts); }   // (6.12: a question holds the day, again too: 7-raids.js hAsk)
const hEvGets = D => D.reag ? 'a ' + HREAG[D.reag].n.toLowerCase() : hGoods(D.get);
const hEvGoods = g => hGoods(g).replace(/\b1 relics\b/, 'a relic');   // (said as it is spoken)
function hEvAsk(again) {
  const S = HS, ev = S.life && S.life.ev, E = BALANCE_CONFIG.village.events; if (!ev) return; const col = HEV_COL[ev.k];
  if (hCoGuest()) { sfx('ui'); hCoWord((ev.k === 'refugees' ? 'They have' : cap1(HEV_WHO[ev.k]) + ' has') + ' come to speak with ' + hCoName('h') + ', whose fire it is.'); return; }   // (what is agreed with them binds the town)
  if (ev.k === 'peddler') {
    const opts = ev.deals.map((i, j) => {
      const D = E.peddler[i], lack = hLack(hC(D.give)), full = Object.keys(D.get).find(r => hCap() - S.stock[r] < D.get[r]);
      return [D.reag ? 'A ' + HREAG[D.reag].n : Object.keys(D.get).map(r => D.get[r] + ' ' + r.toUpperCase()).join(' '), () => hEvDeal(j), !!(ev.done[j] || lack || full), ev.done[j] ? 'already traded' : lack ? 'not enough ' + lack : 'no room in the store for it'];
    });
    hEvDialog('A PEDDLER', col, ['"Pots, nails, salt, a little of everything. Three bargains today, and each of them once."', ...ev.deals.map((i, j) => (ev.done[j] ? 'traded: ' : '') + hGoods(E.peddler[i].give) + ' for ' + hEvGets(E.peddler[i]) + '.')], [...opts, ['LEAVE', () => { }]], again);
  } else if (ev.k === 'refugees') {
    const R = E.refugees, room = max(0, hBeds() - S.folk.length - S.army.length), take = min(ev.n, room), bread = R.bread * ev.n, lack = hStockN('food') < bread;
    hEvDialog('REFUGEES', col, ['A family off the burned farms to the ' + (ev.side < 0 ? 'west' : 'east') + ', ' + ev.n + ' of them. "We can work. All we need is a roof."', room ? (take < ev.n ? 'There are beds for ' + take + ' of them; the rest would go on.' : 'There are beds for all of them.') : 'There is no bed free for them.', 'Bread for the road takes ' + bread + ' food, and the realm will hear of it.'],
      [['TAKE THEM IN', () => hEvTakeIn(take), !take, 'no bed free: build homes'], ['BREAD', () => hEvBread(bread), lack, 'not enough food'], ['SEND THEM ON', () => hEvEnd('The refugees thank you anyway, and go on down the road.')]], again);
  } else if (ev.k === 'festival') {
    const F = E.festival, lack = hLack(hC(F.cost));
    hEvDialog('A HEARTH FESTIVAL', col, ['"The town asks for a festival, warden! A day to eat and dance round the fire, and to forget the dark for a night."', 'It takes ' + hGoods(F.cost) + '. Every home is the happier for it for ' + BALANCE_CONFIG.village.comfort.festDays + ' days, and the realm hears of it.'],
      [['HOLD IT', () => hEvFest(), !!lack, 'not enough ' + lack], ['NOT NOW', () => hEvEnd('"Another time, then." The crier goes home.')]], again);
  } else {
    const T = E.stranger, W = S.witch, u = ev.used || (ev.used = {}), sp = hEvSpell(), ls = hLack(hC(T.spell)), lw = hLack(hC({ relics: T.well.relics })), lr = hLack(hC({ food: T.reag.food, ember: T.reag.ember }));
    hEvDialog('A HOODED STRANGER', col, ['"You have the craft. I can smell it on you. I know a little myself; I will part with some of it, for a price."',
      (sp ? 'The spell of ' + HSPELL[sp].n.toLowerCase() + ', for ' + hEvGoods(T.spell) : 'No spell they know that you do not') + '. Essence ' + T.well.ess + ' deeper, for ' + hEvGoods({ relics: T.well.relics }) + '. ' + T.reag.n + ' reagents, for ' + hEvGoods({ food: T.reag.food, ember: T.reag.ember }) + '.'],
      [['LEARN', () => hEvLearn(), !!(u.spell || !sp || ls), u.spell ? 'one spell a visit' : !sp ? 'you know all they can teach' : 'not enough ' + ls],
        ['DEEPEN', () => hEvWell(), !!(u.well || W.max >= T.well.max || lw), u.well ? 'once a visit' : W.max >= T.well.max ? 'your well is as deep as they can make it' : 'not enough ' + lw],
        ['REAGENTS', () => hEvReag(), !!(u.reag || lr), u.reag ? 'once a visit' : 'not enough ' + lr], ['LEAVE', () => { }]], again);
  }
}
// the peddler: one bargain, and the talk again for the rest
function hEvDeal(j) {
  const S = HS, ev = S.life.ev, D = ev && ev.k === 'peddler' && BALANCE_CONFIG.village.events.peddler[ev.deals[j]], e = hEvWho(); if (!D || ev.done[j]) return; const c = hC(D.give); if (hLack(c)) { sfx('deny'); return; }
  hPay(c); for (const r in D.get) hAdd(r, D.get[r], e ? e.x : undefined); if (D.reag) hReagAdd(D.reag, 1, e ? e.x : hMid(), e ? e.y - 30 : HPLAN.walk); ev.done[j] = 1; sfx('pickup', 0);
  hSay('A bargain with the peddler: ' + hGoods(D.give) + ' for ' + hEvGets(D) + '.', HEV_COL.peddler); hDirty();
  if (ev.done.some(q => !q)) hEvAsk(true); else hEvEnd('"That is the cart empty of anything you would want. Good trading!" The peddler sets off down the road.');
}
// the refugees: so many come in to stay (the rest go on)
function hEvTakeIn(n) {
  const S = HS, E = HVIL.ppl.filter(e => e.k === 'visit' && e.ev === 'refugees' && !e.gone).sort((a, b) => a.i - b.i), took = [];
  for (const e of E.slice(0, n)) {
    const name = hNameNew(), f = hFolkNew(name, e.sk, null); f.x = f.px = e.x; f.y = f.py = e.y; f.st = 'come'; hGo(f, hMid() + frand(-40, 40), HPLAN.fire + 6); S.folk.push(f); e.gone = 1; took.push(name);
  }
  const rest = E.length - took.length; hEvEnd(''); hAssign(); sfx('quest', 0); G.dirty = true;
  if (took.length) hSay(took.join(', ').replace(/, ([^,]*)$/, ' and $1') + (took.length > 1 ? ' have' : ' has') + ' come in to stay: you took them in (' + (S.folk.length + S.army.length) + ' of ' + hBeds() + ' beds).', '#8ff5e6');   // (8.11: an arrival gives its reason)
  if (rest > 0) hSay('The other' + (rest > 1 ? 's go' : ' goes') + ' on down the road: there was no bed for them.', '#b9bdd0');
}
function hEvBread(food) {
  const S = HS, rn = round(BALANCE_CONFIG.village.events.refugees.renown * hRenownK()); if (hStockN('food') < food) { sfx('deny'); return; }
  hPay(hC({ food })); S.renown += rn; sfx('pickup', 0); hEvEnd(''); hSay('The refugees take the bread and bless the town, and go on down the road. Word of it goes with them: +' + rn + ' renown.', '#ffd35a');
}
// the festival: paid for, and held
function hEvFest() {
  const S = HS, F = BALANCE_CONFIG.village.events.festival, c = hC(F.cost), rn = round(F.renown * hRenownK()); if (hLack(c)) { sfx('deny'); return; }
  hPay(c); hVilFest(); S.renown += rn; sfx('horn', 0); hEvEnd('');
  hToast('A HEARTH FESTIVAL', 'bunting in the street, dancing round the fire, and every home the happier for days. +' + rn + ' renown', HEV_COL.festival); hNews('The town held a Hearth Festival.', HEV_COL.festival);
}
// the stranger: a spell (the first of theirs you lack), a deeper well, two reagents
const hEvSpell = () => { const W = HS.witch; return W ? BALANCE_CONFIG.village.events.stranger.teach.find(k => HSPELL[k] && !W.known.includes(k)) || null : null; };
function hEvLearn() {
  const ev = HS.life.ev, T = BALANCE_CONFIG.village.events.stranger, k = hEvSpell(), c = hC(T.spell); if (!ev || !k || ev.used.spell || hLack(c)) { sfx('deny'); return; }
  hPay(c); ev.used.spell = 1; hLearn(k, 'a bargain with a stranger at dusk'); hDirty();
}
function hEvWell() {
  const ev = HS.life.ev, W = HS.witch, T = BALANCE_CONFIG.village.events.stranger.well, c = hC({ relics: T.relics }); if (!ev || ev.used.well || W.max >= T.max || hLack(c)) { sfx('deny'); return; }
  hPay(c); ev.used.well = 1; W.max = min(T.max, W.max + T.ess); W.ess = min(hEssMax(), W.ess + T.ess); sfx('rite', 0); G.banner = { text: 'A DEEPER WELL', sub: 'the stranger lays a cold hand on your brow. your essence runs ' + T.ess + ' deeper', t: 0 };
  const e = hEvWho(); if (e) hFx('ring', e.x, e.y - 10, { life: 30, r: 34, col: '#c58cf2' }); hDirty(); hEvAsk(true);
}
function hEvReag() {
  const ev = HS.life.ev, T = BALANCE_CONFIG.village.events.stranger.reag, c = hC({ food: T.food, ember: T.ember }), e = hEvWho(); if (!ev || ev.used.reag || hLack(c)) { sfx('deny'); return; }
  hPay(c); ev.used.reag = 1; for (let i = 0; i < T.n; i++) hReagAdd(HREAG_K[(Math.random() * HREAG_K.length) | 0], 1, e ? e.x : hMid(), (e ? e.y : HPLAN.walk) - 30 - i * 8); sfx('pickup', 0); hDirty(); hEvAsk(true);
}
