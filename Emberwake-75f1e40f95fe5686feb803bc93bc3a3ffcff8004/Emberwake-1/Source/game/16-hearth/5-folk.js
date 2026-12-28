// ============================================================
//  THE HEARTH: its people.
//  Everyone who comes to the fire is one of these: a name, a look, a place along the street (x) and across it (y),
//  and what they are doing. They keep to the town: its street, its yards and doors, and the road out past the lamps.
//    st      'come' walking in from the road    'idle' no work: wanders, or goes to whatever is being built
//            'start' to the yard                'leave' off past the lamps, tool on the shoulder (then out: away)
//            'wood' out of the gate to a tree   'fell' at it with an axe     'shaft' to the mine's mouth (then out: down it)
//            'back' home with a load            'haul' carrying what the yard has made to the store
//            'field' working the rows or the quarry's face, or at the bench of a workshop (a sawmill, a stoneworks, the forge)
//            'chore' no trade, and wanted: mending a gate, or carrying water to a fire
//            'home' night: to a door (in: inside), or the fire if there is no roof; some by way of the tavern (pub)
//    shel    over all of these: the bell has rung, and they make for the keep (in: inside), or indoors, or the fire if
//            there is no roof; one of them runs to ring it. At the all clear they pick up where they left off (43-defence.js)
//    The yard makes its goods by itself while it has workers (hearthTick); these walks are what carries them in.
//    Where the work is and how it looks, the builders' trips to the store, the chores and the tavern: 42-townlife.js.
//    Those with nothing to do have a life of their own (25-village.js has the places): late in the day they drift to the
//    fire and the benches, two who meet stop to talk, some go to the stalls, they wave as the warden goes by, cheer what
//    is finished, and dance round the fire when it is raised.
// ============================================================
const HNAMES = ['Maren', 'Tobin', 'Isolde', 'Garrick', 'Wren', 'Odo', 'Sabine', 'Corvin', 'Hale', 'Linnet', 'Bryn', 'Edda', 'Fenn', 'Rosa', 'Aldous', 'Mirel', 'Jory', 'Thessa', 'Brannoc', 'Ysolt', 'Kester', 'Nell', 'Osric', 'Pia', 'Rurik', 'Senna', 'Tamsin', 'Ulf', 'Vesna', 'Wystan', 'Anwen', 'Calder', 'Dara', 'Emrys', 'Faye', 'Gwil', 'Hesper', 'Ivo', 'Lorne', 'Moss'];
const HTALK = {
  idle: ['No work for me yet. Give me a yard and I will fill your store.', 'I can swing a hammer. Lay a building out and watch.', 'I saw your light from the ridge. First light I had seen in nine days.'],
  build: ['Hold that beam. No, higher.', 'It goes up faster with more of us on it.', 'Good timber, this. It will stand.'],
  lumber: ['The trees past the east lamp are thick as a wall. We take the edge of them.', 'Wood for the fire, wood for the walls. It never stops.', 'Things move in the trees at dusk. We come in before then.'],
  mason: ['There is good stone in the hill, under all that ash.', 'A wall of this will still be here when we are not.', 'Stone is slow. Stone is always slow.'],
  farm: ['The ground here was a field once. It remembers.', 'Rain would help. Rain always helps.', 'Feed them and they stay. That is the whole of it.'],
  mine: ['The hill gives ore if you ask it right. And if you hit it hard.', 'Red in the rock means iron. Black means you dug too deep.', 'It is warm down there. Nobody likes to say why.'],
  sawmill: ['Two logs in, one good plank out. The rest is the fire\'s.', 'Mind your fingers. I mind mine.', 'Planks make a house that does not lean.'],
  stoneworks: ['Rough stone is a promise. A dressed block keeps it.', 'Square, plumb, and true. Again.', 'You can hear a bad block. It rings wrong.'],
  forge: ['Ore in, iron out. Some days I think the fire does the work and I just watch.', 'Bring me ore and wood, and I will give you iron.', 'Steel wants patience. And ember. Mostly ember.'],
  short: ['Nothing to work with. Bring the store something and I will turn it into something better.', 'The bench is idle. Not my doing.'],
  night: ['Keep the fire fed. I sleep better.', 'Quiet tonight. I do not trust it.', 'Sit a while. The dark is on the other side of the lamps.'],
  // what they remember of the road before your fire (97-worn.js): said now and then by someone at rest, never told otherwise
  old: [
    'My gran said the road had a fire at every mile. I thought she made it up.',
    'We walked past six cold hearths to get to yours.',
    'Nobody put those fires out. They just stopped being fed. That is worse.',
    'There was a town here before. You can tell by where the nettles grow.',
    'The last warden walked out one night. Nobody would say the name after.',
    'Forty-one nights, the old watch held. We counted them as a rhyme.',
    'Whoever sweeps the waystones, I have never seen them. But they are swept.',
    'The old stones hum when the light goes. I do not go near them.',
    'Fed by whoever passes: the old law of the road. I like that it is back.',
    'My father kept the old tower once. He would not say what he saw.'
  ]
};
// when someone at rest remembers instead (one talk in worn.talk of those by the fire at night, at supper, or with no trade yet)
const HTALK_REST = ['night', 'sup', 'idle'];
const HCARRY = {};
function hFolkNew(name, sk, job) {
  const i = HS ? HS.folk.length : 0, x = hMid() + ((i * 37) % 90) - 45, lane = HPLAN.r0 + 4 + (i * 5) % 17;
  return { n: name, sk: SK[sk] && sk >= 20 ? sk : 20 + (i % 8), job: job || null, x, px: x, y: lane, py: lane, lane, tx: x, ty: lane, face: i & 1 ? 1 : -1, ph: 0, st: job ? 'start' : 'idle', t: 0, wait: 40, carry: null, n8: 0, out: 0, in: 0, mv: 0, act: '', tool: null, hk: null, seed: (Math.random() * 1000) | 0 };
}
function hFolkFree(f) { f.job = null; f.carry = null; f.n8 = 0; f.tool = null; f.t = 0; f.wait = 30; if (f.out) { f.out = 0; f.st = 'come'; hGo(f, hMid() + (f.x < hMid() ? -1 : 1) * 30, f.lane); } else if (f.st !== 'home' && f.st !== 'come') f.st = 'idle'; }
// someone new walks in from the dark
// (1.6: the living, the soldiers, the emberkin and the recent dead keep their names: 67-fallen.js hNameNew)
function hFolkCome(why) {
  const name = hNameNew(), f = hFolkNew(name, 20 + ((Math.random() * 8) | 0), null), sg = Math.random() < .5 ? -1 : 1;
  f.x = f.px = hMid() + sg * (hTownHalf() + 150); f.st = 'come'; hGo(f, hMid() + sg * frand(16, 40), HPLAN.fire + 6);
  HS.folk.push(f); hSay(name + ' has come in from the road: ' + (why || hFolkWhy()) + '.', '#8ff5e6'); sfx('quest', 0); hAssign(); G.dirty = true;
  if (HS.folk.length === 1) hNarrate('Someone has come to your light. Idle hands build with you; give them a yard and they work it.', () => HS.folk.some(q => !q.job));   /* (6.15: not once everyone has a yard) */
}
// (8.11) why someone came in, said with them: the fire's light drew them and a bed kept them, the beds counted once
// they have taken theirs. And a wanderer turned away for want of a bed is said once a day, so a full town knows why
// nobody new comes
function hFolkWhy() { const n = HS.folk.length + HS.army.length, b = hBeds(); return n <= b ? 'there was a bed for them (' + n + ' of ' + b + ' beds)' : 'they sleep by the fire: every bed is taken'; }
function hFolkTurned() { const S = HS, d = hTownDay(); if (S.turned === d) return; S.turned = d; hSay('No bed for the wanderer at the gate: build a home.', '#b9bdd0'); }
const hGo = (f, x, y) => { f.tx = x; f.ty = y; };
// to a lot: a building's door on the far side of the street, or into a yard on the near side
function hGoLot(f, key) {
  const L = HS.lots[key]; if (!L) return;
  if (hKeyRow(key) === 's') { const [mx, by] = hLotAt(key); hGo(f, mx + ((f.seed * 7) % 40) - 20, by - 5 - (f.seed % 9)); }
  else { const p = hLotStand(key, f.seed, true); hGo(f, p[0], p[1]); }
}
// the nearest place that takes goods in: a store's door, or the pile by the fire
function hStoreDoor(x) {
  let best = [hMid() - 30, HPLAN.fire + 5], bd = abs(x - best[0]);
  for (const key in HS.lots) { const L = HS.lots[key]; if (L.k !== 'store' || L.lv < 1) continue; const s = hearthSprite('store', L.lv, L.seed), [mx, by] = hLotAt(key), dx = mx - s.ax + s.door, d = abs(x - dx); if (d < bd) { bd = d; best = [dx, by + 1]; } }
  return best;
}
// one step toward where they are going, round whatever stands in the way (47-freeform.js). True once there. (Where there is
// no country to walk, the old street walk: out to the road, along it, then across to the door)
function hStep(f, sp) {
  if (hTech('cobbles')) sp *= 1.33;   // (cobbled streets)
  sp *= hFolkPace(f);   // (the nimble are quicker on their feet: 54-trades.js)
  const r = hRoute(f, sp); if (r !== null) return r;
  const dx = f.tx - f.x;
  if (abs(dx) > 1.5) {
    if (abs(f.y - f.lane) > 1.2 && abs(dx) > 12) { f.y += clamp(f.lane - f.y, -sp * 1.3, sp * 1.3); f.mv = 2; f.ph += sp * .42; }
    else { f.x += clamp(dx, -sp, sp); f.face = dx > 0 ? 1 : -1; f.mv = 1; f.ph += sp * .42; }
    return false;
  }
  if (abs(f.ty - f.y) > 1) { f.y += clamp(f.ty - f.y, -sp * 1.3, sp * 1.3); f.mv = 2; f.ph += sp * .42; return false; }
  return true;
}
// take up what the yard has made and set off for the store with it
function hFolkLoad(f, L, D) {
  // (5.5: what the yard has made is shared among its hands still to come in with a load, so that each brings a bundle of
  // its own rather than the first all of it and the next a stick)
  const a = L.acc || 0, mates = HS.folk.filter(g => g !== f && g.job === f.job && (g.st === 'wood' || g.st === 'fell' || g.st === 'back' || g.st === 'field')).length;
  const n = min(BALANCE_CONFIG.flow.haul.most, floor(a), max(1, round(a / (1 + mates)))); if (n < 1) { f.carry = null; f.st = 'start'; f.t = 0; return; }
  L.acc -= n; f.n8 = n; f.carry = hLotRes(L); f.st = 'haul'; const d = hStoreDoor(f.x); hGo(f, d[0], d[1]);
}
function hFolkSound(f, name) { const u = HU.cmd; if (u && abs(f.x - u.x) < 260 && abs(f.y - u.y) < 180) sfx(name, 14); }
// the warden going by gets a wave (once in a while from each)
function hFolkWave(f, u, calm) {
  if (f.hail > 0 && --f.hail === 0) { f.wave = 70; f.wv = TOWN.t + 2400; }   // (you are home again: 56-fireside.js)
  if (f.wave > 0) f.wave--;
  else if (calm && u && !u.dead && !f.out && !f.in && (f.wv | 0) < TOWN.t && abs(u.x - f.x) < 30 && abs(u.y - f.y) < 16 && abs(u.x - u.px) + abs(u.y - u.py) > .3) { f.wave = 54; f.wv = TOWN.t + 2400 + ((Math.random() * 2400) | 0); }
}
function hFolkTick(day) {
  const S = HS, mid = hMid(), half = hTownHalf(), site = hCrewPlan(day), fell = day ? HFREE.fspot : null, fellM = BALANCE_CONFIG.build.clear.hands; let bN = 0, gi = 0, fN = 0;
  const houses = Object.keys(S.lots).filter(k => (S.lots[k].k === 'house' || S.lots[k].k === 'keep') && S.lots[k].lv > 0);   // (the keep has beds too)
  const fest = hVilFestOn(), eve = hVilEve() && day, spots = eve ? hVilSpots() : null, u = HU.cmd, calm = !hRaidOn() && !HWD.danger, idleN = fest ? S.folk.filter(f => !f.job && !f.out).length : 0;
  const T = hTLTally(S);   // (the chores that want hands, and who is at them: 42-townlife.js)
  for (let i = 0; i < S.folk.length; i++) {
    const f = S.folk[i]; f.px = f.x; f.py = f.y; f.t++; f.mv = 0; f.act = ''; if (f.cheer > 0) f.cheer--; if (f.st !== 'idle') f.sat = '';
    hFolkWave(f, u, calm);
    const L = f.job ? S.lots[f.job] : null, D = L ? HB[L.k] : null;
    if (f.job && !L) { hFolkFree(f); continue; }
    if (f.fetch && (f.job || f.st !== 'idle' || !site)) { f.fetch = 0; f.carry = null; f.n8 = 0; }   // (a builder no longer at the building puts down what they were fetching)
    if (f.out) {   // away past the last lamp, or down the mine; back when the load is cut
      if (--f.out > 0) continue; f.out = 0; if (!D) { f.st = 'idle'; continue; } f.carry = hLotRes(L);
      if (f.st === 'shaft') { hFolkLoad(f, L, D); continue; }   // (up out of the mine, and the ore straight to the store)
      f.st = 'back'; hGoLot(f, f.job); continue;
    }
    if (hShelter(f, i, houses, T)) continue;   // (the bell has rung: into the keep, or indoors: 43-defence.js)
    if (hChore(f, T, site)) continue;   // (a gate to mend, a fire to carry water to)
    if (hSupper(f, i, day)) continue;   // (supper together at the end of the working day: 55-homes.js)
    if (hPostTick(f, i, day)) continue;   // (at a post: the tavern, the herb beds, the council's door, a tower, the pens: 54-trades.js)
    // night: whoever has a load in hand brings it in, then everyone goes home (some by way of the tavern): to a bed of their
    // own, or by the fire with none (55-homes.js). Not those who build on by a lamp, nor the smiths with an order at the
    // forge (91-builders.js)
    const nb = !day && (hNightCrew(f) || hNightSmith(f));
    if (!day && !nb && !(fest && !f.job) && f.st !== 'home' && f.st !== 'back' && f.st !== 'haul' && f.st !== 'come') {
      f.st = 'home'; f.in = 0; f.tool = null; f.chat = null;
      const hk = f.home === undefined ? (houses.length ? houses[i % houses.length] : null) : f.home && S.lots[f.home] && S.lots[f.home].lv > 0 ? f.home : null;
      if (hk) { f.hk = hk; hGoLot(f, hk); } else f.hk = null;
      f.pub = hPubFor(f); f.late = hLateFor(f);   // (a few of them sit up by the fire a while first: 56-fireside.js)
    }
    switch (f.st) {
      case 'come': if (hStep(f, .5)) { f.st = f.job ? 'start' : 'idle'; f.t = 0; f.wait = 60; } break;
      case 'home':
        if (day || nb || (fest && !f.job)) { f.in = 0; f.pub = null; f.late = 0; f.st = f.job ? 'start' : 'idle'; f.t = 0; f.wait = 20 + (i * 23) % 110; break; }
        if (f.pub && hPub(f, i)) break;
        if (f.hk && !(S.lots[f.hk] && S.lots[f.hk].lv > 0)) { f.hk = null; f.in = 0; }
        if (hSideNight(f, i)) break;   // (sitting up by the fire, and then asleep beside it if they have no bed: 56-fireside.js)
        if (!f.in && hStep(f, hNightOneAt() ? .9 : .5)) f.in = 1;   // (at a run, the first night, once the wolves are heard: 69-first-hour.js)
        break;
      case 'idle': {   // (gk: a place of its own among the idle, kept from tick to tick whatever the others are doing)
        const gk = gi++;
        if (f.cheer > 0) { f.act = 'cheer'; break; }
        if (f.chat) {   // (two talking: until one of them has had enough, or is called away)
          const g = f.chat;
          if (--f.ct <= 0 || g.chat !== f || g.st !== 'idle' || g.out || g.in || abs(g.x - f.x) > 30 || fest || (site && bN < HWORK.plan.most)) { const cc = TOWN.t + 360 + ((Math.random() * 480) | 0); if (g.chat === f) { g.chat = null; g.cc = cc; } f.chat = null; f.cc = cc; f.t = f.wait; }
          else { f.face = g.x >= f.x ? 1 : -1; f.act = 'chat'; break; }
        }
        if (fell && fN < fellM && !fest) { hFeller(f, fell, fN++); break; }   // (trees marked for felling: the first few idle pairs of hands at them, axes out: 47-freeform.js)
        if (f.fellT) { f.fellT = 0; f.tool = null; }
        if (site && bN < HWORK.plan.most) { bN++; hBuilder(f, hCrewSite(f) || site, i, T); break; }   // (so many idle pairs of hands at each building being worked: 91-builders.js. At it, and to the store for more: 42-townlife.js)
        if (fest) {   // (round the fire, hand to hand)
          const a = gk / max(1, idleN) * TAU + TOWN.t * .006, tx = mid + cos(a) * 56, ty = 172 + sin(a) * 13, dx = clamp(tx - f.x, -.7, .7), dy = clamp(ty - f.y, -.7, .7);
          f.x += dx; f.y += dy; if (abs(dx) + abs(dy) > .15) { f.mv = 1; f.ph += .3; if (abs(dx) > .05) f.face = dx > 0 ? 1 : -1; } f.act = 'dance'; break;
        }
        if (eve) {   // (late in the day: to the fire, and a seat by it: 56-fireside.js)
          const q = hEveSpot(gk, spots); hGo(f, q[0], q[1]); f.shop = 0; f.seat = null;
          if (hStep(f, .42)) { f.act = q[2]; f.sat = hSatAs(q[2]); f.face = q[4] || (mid >= f.x ? 1 : -1); if (q[4] === undefined) hFolkChat(f, S); }
          break;
        }
        if (f.t > f.wait) {
          f.t = 0; f.wait = 140 + ((Math.random() * 300) | 0); f.shop = 0; f.sat = ''; f.seat = hSeatFree(f); const near = Math.random() < .55, stalls = hVilMarket() ? hVilProps().filter(p => p.stall !== undefined && hVilStallOpen(p)) : [];
          if (f.seat) { f.wait += 420; hGo(f, f.seat[0], f.seat[1]); }   // (a while on a seat by the fire: 56-fireside.js)
          else if (stalls.length && Math.random() < .3) { const p = fpick(stalls); f.shop = p.x; hGo(f, p.x + frand(-9, 9), p.y + 3); }
          else { hGo(f, mid + (near ? frand(-70, 70) : frand(-half + 10, half - 10)), near && Math.random() < .5 ? frand(HPLAN.fire - 4, HPLAN.n + 2) : f.lane); hSoulStroll(f); }   // (to the one they like best, or with a habit of theirs at its end: 96-souls.js)
        }
        if (hStep(f, .42)) { if (f.shop) { f.act = 'shop'; f.face = f.shop >= f.x ? 1 : -1; } else { if (f.seat) { f.act = f.sat = 'sit'; f.face = mid >= f.x ? 1 : -1; } hFolkChat(f, S); } }
        break;
      }
      case 'start':
        hGoLot(f, f.job); f.tool = null;
        if (hStep(f, .55)) { f.t = 0; if (hWorkGo(f, L, D)) break; if (D.res === 'food' || D.make) f.st = 'field'; else { f.st = 'leave'; f.tool = D.tool; hGo(f, mid + hLotSide(f.job) * (half + 90), f.lane); } }
        break;
      case 'leave': if (hStep(f, .6)) { const H = BALANCE_CONFIG.flow.haul.out; f.out = H[0] + ((Math.random() * H[1]) | 0); } break;
      case 'wood': case 'fell': case 'shaft': hWorkOut(f, L); break;   // (out to the trees, or down the mine: 42-townlife.js)
      case 'back': f.tool = null; hGoLot(f, f.job); if (hStep(f, .5)) hFolkLoad(f, L, D); break;
      case 'haul':
        if (hStep(f, .5)) { const k = hAdd(f.carry, f.n8); if (k >= BALANCE_CONFIG.readable.popMin) hPopAt(f.x, f.y - 26, f.n + ' +' + hNum(k) + ' ' + f.carry + (L ? ' from the ' + hFlowName(L) : ''), HRES_COL[f.carry]); hAwayGot(L, f.carry, k);   /* (8.9: who brought it in, and from where, over them) */ if (L && k < f.n8) L.acc = min(60, (L.acc || 0) + f.n8 - k); f.carry = null; f.n8 = 0; f.st = f.job ? 'start' : 'idle'; f.t = 0; }
        break;
      case 'field':
        if (f.t > 560 && (L.acc || 0) >= 3) { hFolkLoad(f, L, D); break; }
        if (f.t % 170 === 1) { const p = hFieldSpot(f, L, D); hGo(f, p[0], p[1]); }   // (where in the yard, and what they do there: 42-townlife.js)
        if (hStep(f, .4)) hFieldWork(f, L, D);
        break;
      default: f.st = 'idle';
    }
  }
}
// one who has stopped, and another idle beside them: now and then the two fall to talking
function hFolkChat(f, S) {
  if (f.chat || (f.cc | 0) > TOWN.t || (TOWN.t + f.seed) % 50 || Math.random() > .45) return;   // (cc: a while after a talk before the next)
  const g = S.folk.find(q => q !== f && !q.chat && (q.cc | 0) <= TOWN.t && !q.job && q.st === 'idle' && !q.out && !q.in && !q.shop && abs(q.x - f.x) < 22 && abs(q.y - f.y) < 10);
  if (g) { f.chat = g; g.chat = f; f.ct = g.ct = 180 + ((Math.random() * 220) | 0); f.face = g.x >= f.x ? 1 : -1; }
}
function hFolkTalk(f) {
  const L = f.job && HS.lots[f.job], post = f.st === 'post' && hTradeOf(f), k = hEating(f) ? 'sup' : f.act === 'tell' ? 'tell' : post ? post : G.dn < .3 ? 'night' : L ? (L.short ? 'short' : L.k) : f.act === 'build' ? 'build' : 'idle', lines = HTALK[k] || HTALK.idle;
  const turn = f.seed + floor(worldDays() * 3), T = BALANCE_CONFIG.worn.talk, old = HTALK_REST.includes(k) && turn % T === 0, P = old ? HTALK.old : lines;   // (a third of a day apart, someone says something else)
  const said = f.n + ': ' + P[(old ? floor(turn / T) : turn) % P.length]; f.woke = TOWN.t + 700; say(said, 'wick'); hWornSpeak(f, said); sfx('ui'); hGoalMet(f);   // (5.15: the first word with one of your own is a goal: 93-goals.js)
}
// what someone is doing, in a few words (for the plan's tooltip and the ledger): [their trade, what they are at]
function hFolkDoing(f) {
  const L = f.job && HS.lots[f.job], trade = hTradeOf(f) || 'no trade yet';   // (the trades: 54-trades.js)
  const now = hCoGuest() && f.nowN || hFolkNow(f, L) || (f.out ? 'out past the lamps' : f.in ? 'asleep' : f.st === 'home' ? (f.act === 'warm' ? 'by the fire' : 'going home') : f.st === 'haul' ? 'carrying ' + f.n8 + ' ' + f.carry + ' to the store' : f.st === 'back' ? 'coming in with a load' : f.st === 'leave' ? 'setting out' : f.st === 'field' ? (L && HB[L.k].make ? (L.short ? 'waiting: nothing to work' : 'making ' + hLotRes(L)) : 'in the field') : f.st === 'come' ? 'walking in' : f.act === 'build' ? 'building' : f.st === 'start' ? 'going to work' : 'idle');
  return [trade, now];
}
// one person, feet at (x, y)
// (in the coat and the hat of their trade; a bowl in hand at supper; a lantern after dark: 54-trades.js, 55-homes.js)
function hFolkDraw(f, x, y, plan) {
  const tr = hTradeOf(f), S = hTradeSk(SK[f.sk] ? f.sk : 9, tr), t = TOWN.t + f.seed, moving = f.mv === 1 || (plan && f.mv === 2), eat = hEating(f), lan = !eat && hLanternOn(f);
  if (f.act === 'sleep') { hSleepDraw(f, S, x, y); f.lx = null; return; }   // (in a bedroll by the fire: 56-fireside.js)
  // (9.1: their picture is kept between frames, 13-figures.js hPicKept. Only walking, with or without a load: one of the
  // twelve pictures of a stride, kept for all who are dressed and laden alike. Else their own, held a few ticks)
  const KK = BALANCE_CONFIG.perf.kept, wave = f.wave > 0, load = f.carry ? hCarryOf(f) || null : null, gait = !f.carry && !f.tool && !!f.act && !!HACT[f.act] && !!HACT[f.act].gait, stride = plan && moving && !eat && !wave && (f.carry || !f.act || gait);   // (gait: a way of walking, which goes by the stride alone: 96-souls.js)
  const slot = stride ? ((round(f.ph / TAU * KK.stride) % KK.stride) + KK.stride) % KK.stride : 0, phw = stride ? slot * TAU / KK.stride : f.ph;
  const rig = c => {
    const P = basePose(); let wp = null, off = null, held = null; P.bob = sin(t * .05) * .4; P.armA = 1.25; P.armB = 1.7;
    if (moving) { const ph = phw, A = .7; P.l1a = sin(ph) * .8 * A; P.l1b = P.l1a - (.2 + .8 * max(0, cos(ph))) * A; P.l2a = sin(ph + PI) * .8 * A; P.l2b = P.l2a - (.2 + .8 * max(0, cos(ph + PI))) * A; P.bob = -abs(sin(ph)) * .9; P.armB = 1.6 - sin(ph) * .6; P.armA = 1.3 + sin(ph) * .3; }
    if (f.carry) { off = load; P.armB = .35; P.armBext = .9; P.armA = .55; P.armExt = .75; P.lean = .06; }
    else if (f.tool && IT[f.tool] && IT[f.tool].held) { wp = IT[f.tool]; P.armA = -.45; P.armExt = .7; P.wAng = -2.25; }
    else if (HACT[f.act]) wp = HACT[f.act].pose(P, t, f);   // (the newer work: 42-townlife.js)
    else if (f.act === 'build') { wp = IT.stone_hammer; const u = (t % 40) / 40; P.wAng = lerp(-2.6, .9, ease.out3(u)); P.armA = P.wAng; P.armExt = 1; P.lean = .12; }
    else if (f.act === 'saw') { wp = IT.flint_axe; const u = (t % 30) / 30; P.wAng = -1.2 + sin(u * PI * 2) * .5; P.armA = P.wAng; P.armExt = .85 + sin(u * PI * 2) * .12; P.lean = .18; }
    else if (f.act === 'smith' || f.act === 'chisel') { wp = IT.stone_hammer; const s = f.act === 'smith' ? 52 : 26, u = (t % s) / s; P.wAng = lerp(f.act === 'smith' ? -2.4 : -1.4, .7, ease.out3(u)); P.armA = P.wAng; P.armExt = .9; P.lean = .2; P.crouch = f.act === 'chisel' ? 3 : 0; }
    else if (f.act === 'hoe') { wp = IT.stone_shovel; const u = (t % 56) / 56; P.wAng = lerp(-1.9, 1.25, ease.out3(u)); P.armA = P.wAng * .8; P.armExt = 1; P.lean = .25; }
    else if (f.act === 'tend') { P.crouch = 4; P.lean = .35; P.head = .3; P.armA = 1.4 + sin(t * .2) * .2; P.armB = 1.3; }
    else if (f.act === 'warm') { P.armA = .25 + sin(t * .04) * .06; P.armB = .45; P.armExt = .85; P.armBext = .85; P.lean = .06; }
    else if (f.act === 'cheer') { const s = sin(t * .3); P.armA = -2.2 + s * .3; P.armB = -1.9 - s * .3; P.armExt = 1; P.armBext = 1; P.bob = -abs(sin(t * .22)) * 2.2; }
    else if (f.act === 'dance') { const s = sin(t * .14); P.bob = -abs(s) * 2.2; P.armA = -.7 + s * .9; P.armB = 2.3 - s * .9; P.armExt = .95; }
    else if (f.act === 'sit') { P.crouch = 4; P.armA = .85; P.armB = 1.05; P.armExt = .7; P.armBext = .7; P.lean = -.04; }
    else if (f.act === 'chat') { P.armA = .8 + sin(t * .09) * .4; P.armExt = .9; P.head = sin(t * .03) * .06; if (f.sat && !moving) P.crouch = f.sat === 'rest' ? 6.2 : 4; }
    else if (f.act === 'shop') { P.armA = .55 + sin(t * .05) * .25; P.armExt = .95; P.lean = .08; }
    if (eat) { const up = ((t + f.seed) % 150) < 34; P.armA = up ? -1.35 : .95; P.armExt = up ? .55 : .62; P.armB = 1.0; P.armBext = .55; }   // (a spoon to the mouth, now and then)
    if (lan) { P.armB = .95; P.armBext = .8; }
    if (f.wave > 0 && !f.carry && !wp && f.act !== 'cheer') { P.armA = -2.1 + sin(t * .45) * .4; P.armExt = 1; }
    P.hat = HHAT[tr] || 0;
    c.save(); c.scale(f.face, 1); drawRig(c, P, S, wp && wp.held ? wp : null, null, off);
    if (!f.carry) { const A = HACT[f.act], pr = A ? A.prop : HPROP[f.act]; if (pr) pr(c, P, t, f); }   // (an anvil, a stone being broken, a tankard)
    if (eat) hPropBowl(c, P); else if (lan) held = hPropLantern(c, P);
    c.restore(); return held;
  };
  let held = null;
  if (!plan) drawEnt(48, 24, 40, c => { held = rig(c); }, x, y, { ly: -10 });
  else if (stride) held = hPicKept('w' + f.sk + '|' + tr + '|' + f.face + '|' + f.carry + (load && load === HSEEN.logs ? '2' : '') + '|' + f.tool + '|' + (lan ? 1 : 0) + (tr === 'miner' ? (TOWN.t >> 3) & 1 : '') + (gait ? '|' + f.act : ''), KK.stride, slot, 1, rig, x, y);   // (a miner's lamp flickers on his hat: 54-trades.js)
  else { const slow = !moving && !eat && !wave && (!f.act || HSTILL.has(f.act)); held = hPicKept('f' + f.n + '|' + f.seed + '|' + f.sk, 1, 0, f.act + '|' + f.face + '|' + (moving ? 1 : 0) + '|' + f.carry + '|' + (eat ? 1 : 0) + (lan ? 1 : 0) + (wave ? 1 : 0) + '|' + ((t / (slow ? KK.slow : KK.fast)) | 0), rig, x, y); }
  f.lx = held ? x + f.face * held[0] : null; f.ly = held ? y + held[1] : null;
}
