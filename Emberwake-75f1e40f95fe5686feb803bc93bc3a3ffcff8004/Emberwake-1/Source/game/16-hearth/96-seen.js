// ============================================================
//  THE HEARTH: upgrades you can see (brief 5.9)
//    before the hall  two cheap things the elders can learn round the fire before there is a moot hall: LAMPLIGHTERS
//                     and PACK FRAMES (seen.early: their prices, with no iron in them; seen.fire: the hearth they need).
//                     The council's box says so (46-trees.js hTreeCouncil asks hEarlyCouncil)
//    what each looks like
//      IRON AXES        woodcutters carry two logs home on the shoulder, not a bundle of sticks (5-folk.js asks hCarryOf)
//      THE IRON PLOUGH  the fields are ploughed in straight furrows, and the plough is left at the end of the rows
//      LAMPLIGHTERS     lamps along the road past each end of the street (seen.lamps each way, seen.gap apart), lit at
//                       dusk by the lamplighter with the rest (25-village.js hVilLamps, hVilRoute)
//      PACK FRAMES      a frame of ash poles on your back, with what you carry lashed to it (13-figures.js asks)
//    and a number     each card's tip says what it does here, in this town: now, and once it is learned (hSeenTip)
//  Numbers: BALANCE_CONFIG.seen. Nothing here is saved: what is learned is (HS.tech).
// ============================================================
const HSEEN = { pl: -1, logs: null };
for (const id in BALANCE_CONFIG.seen.early) { const T = hTechOf(id); if (T) T.c = hC(BALANCE_CONFIG.seen.early[id]); }   // (their prices before the hall, and after it: the same)

// ---------------- before the moot hall ----------------
const hEarlyIs = T => !!BALANCE_CONFIG.seen.early[T.id];
// (21-economy.js hResearchWhy, hResearchTick; 46-trees.js: an early thing with the fire it needs wants no hall, nor tier)
const hEarlyOk = T => hEarlyIs(T) && !!HS && HS.fire >= BALANCE_CONFIG.seen.fire;
const hEarlyWhy = T => hEarlyIs(T) ? hNeedFire(BALANCE_CONFIG.seen.fire).toLowerCase() + ', or a moot hall' : '';
// the council's box, while there is no hall and something can still be learned without one: drawn, and true
function hEarlyCouncil(c, x, y, w) {
  const L = HTECH.filter(T => hEarlyIs(T) && !hTech(T.id)); if (!L.length) return false; const ok = HS.fire >= BALANCE_CONFIG.seen.fire;
  textS(c, 'THE ELDERS SIT AT THE FIRE', x + 16, y + 3, ok ? '#8ff5e6' : HUI.mute);
  // (what they can learn, by the names on the cards; the longer way of saying it where there is room)
  const N = hNameList(L.map(T => T.n)), one = ok ? 'They can learn ' + N + '.' : 'Raise the fire to a ' + HFIRE[BALANCE_CONFIG.seen.fire].n + ': then they can learn ' + N + '.', more = one + ' The rest wants a moot hall.';
  hTextFit(c, textW(more) <= w - 22 ? more : textW(one) <= w - 22 || ok ? one : 'A ' + HFIRE[BALANCE_CONFIG.seen.fire].n + ' first: then ' + N + '.', x + 16, y + 12, w - 22, HUI.paper);
  return true;
}

// ---------------- IRON AXES: two logs on the shoulder ----------------
function hCarryOf(f) {
  const L = f.carry === 'wood' && f.job && HS.lots[f.job]; if (!L || L.k !== 'lumber' || !hTech('axes')) return HCARRY[f.carry];
  return HSEEN.logs || (HSEEN.logs = { icon: spr(['........', 'oWWWWWWd', 'OwwwwwWd', '.dddddd.', 'oWWWWWWd', 'OwwwwwWd', '.dddddd.', '........'], { o: '#e0bc8a', O: '#b48a5c', W: '#8a6644', w: '#a8845c', d: '#3d2a1e' }) });
}

// ---------------- THE IRON PLOUGH: furrows, and the plough at the end of the rows ----------------
{
  const farm1 = HDRAW.farm; HDRAW.farm = function (K, lv, o) {
    farm1(K, lv, o); if (!hTech('plough')) return; const { rc, px } = K, D = HPAL.dirt, I = HPAL.iron, Wd = HPAL.wood, by = 19;
    for (let x = 1; x < 58; x++) { px(x, by, x % 4 < 2 ? D[0] : D[3]); if (x % 4 === 0) px(x, by - 1, D[4]); }   // (the furrows, straight)
    K.line(1, by - 8, 6, by - 2, Wd[3]); px(1, by - 8, Wd[5]); rc(5, by - 2, 5, 2, Wd[2]); rc(8, by - 1, 3, 1, I[3]); px(10, by - 2, I[4]);   // (the plough: its handle, its beam, its share)
  };
}

// ---------------- PACK FRAMES: on your back ----------------
// (13-figures.js hUnitDraw: over the warden, the frame on the side away from where they face; the load on it as it fills)
function hPackFrameDraw(c, u, X, Y) {
  if (!HS || !hTech('packs') || u.st === 'down') return; const f = u.face < 0 ? 1 : -1, x = X + f * 5, n = hPackN(), k = n ? min(1, n / max(1, hPackCap())) : 0;
  c.fillStyle = HPAL.wood[2]; c.fillRect(x - 2, Y - 25, 1, 16); c.fillRect(x + 2, Y - 25, 1, 16); c.fillStyle = HPAL.wood[4]; c.fillRect(x - 2, Y - 25, 5, 1); c.fillRect(x - 2, Y - 13, 5, 1);
  if (k > 0) { const h = 3 + round(k * 7); c.fillStyle = HPAL.cloth ? HPAL.cloth[2] : '#8a6644'; c.fillRect(x - 3, Y - 13 - h, 7, h); c.fillStyle = HPAL.wood[1]; c.fillRect(x - 3, Y - 13 - round(h / 2), 7, 1); }
}

// ---------------- each card's number, for this town ----------------
// (46-trees.js hTreeCard's tip: what it does here, before and after; and what you will see)
const HSEEN_SAW = { axes: 'woodcutters carry two logs home on the shoulder', plough: 'the fields ploughed in straight furrows, the plough left at the end of the rows', lamps: 'lamps along the road past each end of the street, lit at dusk', packs: 'a frame of ash poles on your back, the load lashed to it' };
function hYardDay(kind) { const lit = hDayTicks().lit / 21600; let n = 0; for (const k in HS.lots) { const L = HS.lots[k]; if (L.k === kind && L.lv > 0) n += hLotRate(L, hWorkers(k)) * lit; } return n; }
function hSeenTip(T) {
  const S = HS, on = hTech(T.id), out = [], ar = (a, b, w) => out.push(['here: ' + (on ? round(b) + ' ' + w + ' (it was ' + round(a) + ')' : round(a) + ' ' + w + ' now, ' + round(b) + ' once learned'), HUI.gold]);
  if (!S) return out;
  if (T.id === 'axes' || T.id === 'saws') { const k = T.id === 'axes' ? 1.2 : 1.33, n = hYardDay(T.id === 'axes' ? 'lumber' : 'sawmill'), w = T.id === 'axes' ? 'wood a day from the woodcutters' : 'planks a day from the sawmills'; if (n > 0) ar(on ? n / k : n, on ? n : n * k, w); else out.push(['here: no ' + (T.id === 'axes' ? 'woodcutters' : 'sawmill') + ' at work yet', HUI.dim]); }
  else if (T.id === 'plough') { const n = hYardDay('farm'), f = 1 + hFieldK(), k = (f + .2) / f; if (n > 0) ar(on ? n / k : n, on ? n : n * k, 'food a day from the fields'); else out.push(['here: no field at work yet', HUI.dim]); }
  else if (T.id === 'lamps') { const h = hComeK() * 2.4, a = on ? h / .67 : h, b = on ? h : h * .67; out.push(['here: a wanderer about every ' + r1(on ? b : a) + ' hours' + (on ? ' (it was ' + r1(a) + ')' : ' now, ' + r1(b) + ' once learned'), HUI.gold], ['and ' + BALANCE_CONFIG.seen.lamps * 2 + ' more lamps, out along the road', HUI.gold]); }   // (wanderers come every 2,400 to 4,800 ticks times hComeK: 1-hearth.js)
  else if (T.id === 'packs') { const c = hPackCap() - hExtraCarry(); ar(on ? c / 1.5 : c, on ? c : c * 1.5, 'in your pack'); }
  else if (T.id === 'granary') { const c = hCap(); ar(on ? 40 + (c - 40) / 1.25 : c, on ? c : 40 + (c - 40) * 1.25, 'of each in the store'); }   // (the store's own 40, and a quarter more of what its buildings hold: 1-hearth.js hCap)
  if (HSEEN_SAW[T.id]) out.push(['you will see it: ' + HSEEN_SAW[T.id], '#8ff5e6']);
  return out.flatMap(l => wrapText(l[0], 200).map(s => [s, l[1]]));
}

// ---------------- each tick (1-hearth.js) ----------------
// the fields' pictures are kept made (2-art.js HART): drawn again once the plough is learned, or the world changes
function hSeenTick() {
  if (!HS || TOWN.t % 30 !== 17) return; const k = hTech('plough') ? 1 : 0; if (HSEEN.pl === k) return; HSEEN.pl = k;
  for (const key of [...HART.keys()]) if (key.startsWith('farm|')) HART.delete(key);
}
